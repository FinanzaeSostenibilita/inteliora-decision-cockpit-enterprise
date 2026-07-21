/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * AIDecisionModelVersionManager
 *
 * Enterprise manager dedicated exclusively to AI model versioning lifecycle,
 * metadata governance, compatibility, relationships, registry, catalog,
 * import/export, serialization, validation, search and SDK access.
 *
 * This manager does not execute models, invoke providers, run inference,
 * orchestrate runtime, generate AI output, score, simulate, optimize or learn.
 */

class AIDecisionModelVersionManager {
  static RELEASE_CHANNELS = Object.freeze({
    STABLE: "stable",
    BETA: "beta",
    PREVIEW: "preview",
    EXPERIMENTAL: "experimental",
    DEPRECATED: "deprecated",
    ARCHIVED: "archived"
  });

  static VERSION_STATUS = Object.freeze({
    DRAFT: "draft",
    ACTIVE: "active",
    INACTIVE: "inactive",
    DEPRECATED: "deprecated",
    RETIRED: "retired",
    ARCHIVED: "archived",
    ROLLED_BACK: "rolled_back"
  });

  constructor({
    tenantId = "default",
    contextProvider = null,
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null,
    initialVersions = []
  } = {}) {
    this.tenantId = tenantId;
    this.contextProvider = contextProvider;
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => crypto.randomUUID());

    this.registry = new Map();
    this.catalog = new Map();
    this.history = new Map();
    this.timeline = [];
    this.graph = new Map();
    this.locks = new Set();

    initialVersions.forEach((version) => this.registerVersion(version));
  }

  registerVersion(payload) {
    const version = this.#normalizeVersion(payload);
    this.#validateVersion(version);

    this.#withLock(version.modelId, () => {
      const key = this.#key(version.modelId, version.version);

      if (this.registry.has(key)) {
        throw new Error(`Model version already registered: ${key}`);
      }

      this.registry.set(key, version);
      this.#indexCatalog(version);
      this.#appendHistory(version.modelId, {
        action: "registered",
        version: version.version,
        metadata: version
      });
      this.#updateGraph(version);
      this.#appendTimeline(version, "registered");
      this.#emit("modelVersion.registered", version);
    });

    return this.getVersion(version.modelId, version.version);
  }

  updateVersionMetadata(modelId, versionNumber, metadata = {}) {
    return this.#mutateVersion(modelId, versionNumber, "metadata_updated", (version) => ({
      ...version,
      ...metadata,
      updatedAt: this.#now()
    }));
  }

  activateVersion(modelId, versionNumber, activationMetadata = {}) {
    return this.#transition(modelId, versionNumber, AIDecisionModelVersionManager.VERSION_STATUS.ACTIVE, {
      activationMetadata,
      activatedAt: this.#now()
    });
  }

  deactivateVersion(modelId, versionNumber, deactivationMetadata = {}) {
    return this.#transition(modelId, versionNumber, AIDecisionModelVersionManager.VERSION_STATUS.INACTIVE, {
      deactivationMetadata,
      deactivatedAt: this.#now()
    });
  }

  deprecateVersion(modelId, versionNumber, deprecationMetadata = {}) {
    return this.#transition(modelId, versionNumber, AIDecisionModelVersionManager.VERSION_STATUS.DEPRECATED, {
      releaseChannel: AIDecisionModelVersionManager.RELEASE_CHANNELS.DEPRECATED,
      deprecationMetadata,
      deprecatedAt: this.#now()
    });
  }

  retireVersion(modelId, versionNumber, retirementMetadata = {}) {
    return this.#transition(modelId, versionNumber, AIDecisionModelVersionManager.VERSION_STATUS.RETIRED, {
      retirementMetadata,
      retiredAt: this.#now()
    });
  }

  archiveVersion(modelId, versionNumber, archiveMetadata = {}) {
    return this.#transition(modelId, versionNumber, AIDecisionModelVersionManager.VERSION_STATUS.ARCHIVED, {
      releaseChannel: AIDecisionModelVersionManager.RELEASE_CHANNELS.ARCHIVED,
      archiveMetadata,
      archivedAt: this.#now()
    });
  }

  rollbackVersion(modelId, fromVersion, toVersion, rollbackMetadata = {}) {
    const target = this.getVersion(modelId, toVersion);
    if (!target) throw new Error(`Rollback target not found: ${modelId}@${toVersion}`);

    return this.#mutateVersion(modelId, fromVersion, "rolled_back", (version) => ({
      ...version,
      status: AIDecisionModelVersionManager.VERSION_STATUS.ROLLED_BACK,
      rollbackMetadata: {
        fromVersion,
        toVersion,
        ...rollbackMetadata
      },
      rolledBackAt: this.#now(),
      updatedAt: this.#now()
    }));
  }

  addRelationship(modelId, versionNumber, relationship) {
    return this.#mutateVersion(modelId, versionNumber, "relationship_added", (version) => ({
      ...version,
      relationships: [...version.relationships, this.#normalizeRelationship(relationship)],
      updatedAt: this.#now()
    }));
  }

  getVersion(modelId, versionNumber) {
    const version = this.registry.get(this.#key(modelId, versionNumber));
    return version ? this.#clone(version) : null;
  }

  listVersions(modelId) {
    return [...this.registry.values()]
      .filter((version) => version.modelId === modelId)
      .sort((a, b) => this.#compareSemver(a.version, b.version))
      .map((version) => this.#clone(version));
  }

  getCatalog() {
    return this.#clone([...this.catalog.values()]);
  }

  getHistory(modelId) {
    return this.#clone(this.history.get(modelId) || []);
  }

  getTimeline(modelId = null) {
    return this.#clone(
      modelId ? this.timeline.filter((entry) => entry.modelId === modelId) : this.timeline
    );
  }

  getVersionGraph(modelId = null) {
    const graph = modelId
      ? [...this.graph.entries()].filter(([key]) => key.startsWith(`${modelId}@`))
      : [...this.graph.entries()];

    return this.#clone(Object.fromEntries(graph));
  }

  searchVersions(criteria = {}) {
    return [...this.registry.values()]
      .filter((version) => this.#matchesCriteria(version, criteria))
      .map((version) => this.#clone(version));
  }

  queryVersions(predicate) {
    if (typeof predicate !== "function") {
      throw new TypeError("queryVersions requires a predicate function.");
    }

    return [...this.registry.values()]
      .filter(predicate)
      .map((version) => this.#clone(version));
  }

  validateVersion(payload) {
    const version = this.#normalizeVersion(payload);
    this.#validateVersion(version);
    return true;
  }

  exportVersions({ modelId = null, format = "json" } = {}) {
    const versions = modelId ? this.listVersions(modelId) : [...this.registry.values()];

    const payload = {
      tenantId: this.tenantId,
      exportedAt: this.#now(),
      schema: "inteliora.ai.decision.model.version.registry.v1",
      versions
    };

    if (format === "object") return this.#clone(payload);
    if (format === "json") return JSON.stringify(payload, null, 2);

    throw new Error(`Unsupported export format: ${format}`);
  }

  importVersions(serializedPayload, { overwrite = false } = {}) {
    const payload =
      typeof serializedPayload === "string" ? JSON.parse(serializedPayload) : serializedPayload;

    if (!payload || !Array.isArray(payload.versions)) {
      throw new Error("Invalid import payload: versions array is required.");
    }

    const imported = [];

    payload.versions.forEach((version) => {
      const normalized = this.#normalizeVersion(version);
      const key = this.#key(normalized.modelId, normalized.version);

      if (this.registry.has(key) && !overwrite) {
        throw new Error(`Version already exists during import: ${key}`);
      }

      if (overwrite && this.registry.has(key)) {
        this.registry.delete(key);
      }

      imported.push(this.registerVersion(normalized));
    });

    this.#emit("modelVersion.imported", { count: imported.length });
    return imported;
  }

  serialize() {
    return this.exportVersions({ format: "json" });
  }

  static deserialize(payload, dependencies = {}) {
    const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
    return new AIDecisionModelVersionManager({
      ...dependencies,
      tenantId: parsed.tenantId,
      initialVersions: parsed.versions || []
    });
  }

  getSDK() {
    return Object.freeze({
      registerVersion: this.registerVersion.bind(this),
      updateVersionMetadata: this.updateVersionMetadata.bind(this),
      activateVersion: this.activateVersion.bind(this),
      deactivateVersion: this.deactivateVersion.bind(this),
      deprecateVersion: this.deprecateVersion.bind(this),
      retireVersion: this.retireVersion.bind(this),
      archiveVersion: this.archiveVersion.bind(this),
      rollbackVersion: this.rollbackVersion.bind(this),
      addRelationship: this.addRelationship.bind(this),
      getVersion: this.getVersion.bind(this),
      listVersions: this.listVersions.bind(this),
      searchVersions: this.searchVersions.bind(this),
      queryVersions: this.queryVersions.bind(this),
      getCatalog: this.getCatalog.bind(this),
      getHistory: this.getHistory.bind(this),
      getTimeline: this.getTimeline.bind(this),
      getVersionGraph: this.getVersionGraph.bind(this),
      exportVersions: this.exportVersions.bind(this),
      importVersions: this.importVersions.bind(this),
      serialize: this.serialize.bind(this)
    });
  }

  #normalizeVersion(payload) {
    const now = this.#now();

    return {
      id: payload.id || this.idGenerator(),
      tenantId: payload.tenantId || this.tenantId,
      modelId: payload.modelId,
      modelName: payload.modelName || payload.modelId,
      version: payload.version,
      semanticVersion: this.#parseSemver(payload.version),
      releaseChannel:
        payload.releaseChannel || AIDecisionModelVersionManager.RELEASE_CHANNELS.EXPERIMENTAL,
      status: payload.status || AIDecisionModelVersionManager.VERSION_STATUS.DRAFT,

      parentVersion: payload.parentVersion || null,
      childVersions: Array.isArray(payload.childVersions) ? payload.childVersions : [],
      branch: payload.branch || "main",

      releaseMetadata: payload.releaseMetadata || {},
      buildMetadata: payload.buildMetadata || {},
      lifecycleMetadata: payload.lifecycleMetadata || {},
      activationMetadata: payload.activationMetadata || {},
      deactivationMetadata: payload.deactivationMetadata || {},
      deprecationMetadata: payload.deprecationMetadata || {},
      retirementMetadata: payload.retirementMetadata || {},
      rollbackMetadata: payload.rollbackMetadata || {},
      upgradeMetadata: payload.upgradeMetadata || {},
      migrationMetadata: payload.migrationMetadata || {},

      compatibilityMatrix: payload.compatibilityMatrix || {},
      backwardCompatibility: payload.backwardCompatibility || {},
      forwardCompatibility: payload.forwardCompatibility || {},
      versionConstraints: payload.versionConstraints || {},
      dependencyVersions: payload.dependencyVersions || {},

      relationships: Array.isArray(payload.relationships)
        ? payload.relationships.map((relationship) => this.#normalizeRelationship(relationship))
        : [],

      tags: Array.isArray(payload.tags) ? payload.tags : [],
      labels: payload.labels || {},

      ownershipMetadata: payload.ownershipMetadata || {},
      governanceMetadata: payload.governanceMetadata || {},
      complianceMetadata: payload.complianceMetadata || {},
      securityMetadata: payload.securityMetadata || {},
      privacyMetadata: payload.privacyMetadata || {},
      explainabilityMetadata: payload.explainabilityMetadata || {},
      transparencyMetadata: payload.transparencyMetadata || {},
      trustMetadata: payload.trustMetadata || {},
      riskMetadata: payload.riskMetadata || {},
      costMetadata: payload.costMetadata || {},
      licensingMetadata: payload.licensingMetadata || {},
      auditMetadata: payload.auditMetadata || {},
      observabilityMetadata: payload.observabilityMetadata || {},
      loggingMetadata: payload.loggingMetadata || {},
      monitoringMetadata: payload.monitoringMetadata || {},
      metricsMetadata: payload.metricsMetadata || {},
      telemetryMetadata: payload.telemetryMetadata || {},

      context: this.#resolveContext(payload.context),
      createdAt: payload.createdAt || now,
      updatedAt: payload.updatedAt || now
    };
  }

  #validateVersion(version) {
    if (!version.modelId) throw new Error("modelId is required.");
    if (!version.version) throw new Error("version is required.");
    if (!this.#isValidSemver(version.version)) {
      throw new Error(`Invalid semantic version: ${version.version}`);
    }

    if (!Object.values(AIDecisionModelVersionManager.RELEASE_CHANNELS).includes(version.releaseChannel)) {
      throw new Error(`Invalid release channel: ${version.releaseChannel}`);
    }

    if (!Object.values(AIDecisionModelVersionManager.VERSION_STATUS).includes(version.status)) {
      throw new Error(`Invalid version status: ${version.status}`);
    }
  }

  #transition(modelId, versionNumber, status, extraMetadata) {
    return this.#mutateVersion(modelId, versionNumber, `status_${status}`, (version) => ({
      ...version,
      ...extraMetadata,
      status,
      updatedAt: this.#now()
    }));
  }

  #mutateVersion(modelId, versionNumber, action, mutator) {
    let result;

    this.#withLock(modelId, () => {
      const key = this.#key(modelId, versionNumber);
      const current = this.registry.get(key);

      if (!current) throw new Error(`Model version not found: ${key}`);

      const next = mutator(this.#clone(current));
      this.#validateVersion(next);

      this.registry.set(key, next);
      this.#indexCatalog(next);
      this.#appendHistory(modelId, { action, version: versionNumber, metadata: next });
      this.#updateGraph(next);
      this.#appendTimeline(next, action);
      this.#emit(`modelVersion.${action}`, next);

      result = this.#clone(next);
    });

    return result;
  }

  #normalizeRelationship(relationship) {
    if (!relationship || !relationship.type || !relationship.targetVersion) {
      throw new Error("Version relationship requires type and targetVersion.");
    }

    return {
      id: relationship.id || this.idGenerator(),
      type: relationship.type,
      targetModelId: relationship.targetModelId || null,
      targetVersion: relationship.targetVersion,
      metadata: relationship.metadata || {},
      createdAt: relationship.createdAt || this.#now()
    };
  }

  #indexCatalog(version) {
    this.catalog.set(this.#key(version.modelId, version.version), {
      id: version.id,
      tenantId: version.tenantId,
      modelId: version.modelId,
      modelName: version.modelName,
      version: version.version,
      releaseChannel: version.releaseChannel,
      status: version.status,
      branch: version.branch,
      tags: version.tags,
      labels: version.labels,
      createdAt: version.createdAt,
      updatedAt: version.updatedAt
    });
  }

  #updateGraph(version) {
    this.graph.set(this.#key(version.modelId, version.version), {
      parentVersion: version.parentVersion,
      childVersions: version.childVersions,
      branch: version.branch,
      relationships: version.relationships
    });
  }

  #appendHistory(modelId, entry) {
    const history = this.history.get(modelId) || [];

    history.push({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      timestamp: this.#now(),
      ...entry
    });

    this.history.set(modelId, history);
  }

  #appendTimeline(version, action) {
    this.timeline.push({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      modelId: version.modelId,
      version: version.version,
      action,
      status: version.status,
      releaseChannel: version.releaseChannel,
      timestamp: this.#now()
    });
  }

  #matchesCriteria(version, criteria) {
    return Object.entries(criteria).every(([key, expected]) => {
      if (expected === undefined || expected === null) return true;

      const actual = version[key];

      if (Array.isArray(expected)) return expected.includes(actual);
      if (typeof expected === "function") return expected(actual, version);

      return actual === expected;
    });
  }

  #withLock(scope, operation) {
    const lockKey = `${this.tenantId}:${scope}`;

    if (this.locks.has(lockKey)) {
      throw new Error(`Concurrent mutation rejected for scope: ${scope}`);
    }

    this.locks.add(lockKey);

    try {
      return operation();
    } finally {
      this.locks.delete(lockKey);
    }
  }

  #resolveContext(context = {}) {
    const providedContext =
      this.contextProvider && typeof this.contextProvider.getContext === "function"
        ? this.contextProvider.getContext()
        : {};

    return {
      tenantId: this.tenantId,
      ...providedContext,
      ...context
    };
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, this.#clone(payload));
    }
  }

  #parseSemver(version) {
    const match = String(version).match(
      /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/
    );

    if (!match) return null;

    return {
      major: Number(match[1]),
      minor: Number(match[2]),
      patch: Number(match[3]),
      prerelease: match[4] || null,
      build: match[5] || null
    };
  }

  #isValidSemver(version) {
    return this.#parseSemver(version) !== null;
  }

  #compareSemver(a, b) {
    const left = this.#parseSemver(a);
    const right = this.#parseSemver(b);

    if (left.major !== right.major) return left.major - right.major;
    if (left.minor !== right.minor) return left.minor - right.minor;
    if (left.patch !== right.patch) return left.patch - right.patch;

    return String(a).localeCompare(String(b));
  }

  #key(modelId, version) {
    return `${modelId}@${version}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIDecisionModelVersionManager;
export { AIDecisionModelVersionManager };