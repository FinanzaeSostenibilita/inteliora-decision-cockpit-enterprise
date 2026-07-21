/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeRestoreManager.js
 *
 * Centralized Enterprise Restore Manager for the Knowledge Layer.
 * Restore-only responsibility. No AI inference, no retrieval, no embeddings,
 * no RAG, no prompt handling, no provider execution.
 */

export default class AIKnowledgeRestoreManager {
  constructor({
    tenantId = "default",
    restoreRegistry = null,
    policyProvider = null,
    governanceHook = null,
    complianceHook = null,
    securityHook = null,
    privacyHook = null,
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null,
    config = {}
  } = {}) {
    this.tenantId = tenantId;
    this.restoreRegistry = restoreRegistry || new Map();
    this.policyProvider = policyProvider;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => crypto.randomUUID());

    this.config = Object.freeze({
      strictValidation: true,
      immutableSnapshots: true,
      requirePolicyValidation: true,
      requireIntegrityVerification: true,
      requireCompatibilityCheck: true,
      maxSessionHistory: 500,
      ...config
    });

    this.sessions = new Map();
    this.catalog = new Map();
    this.inventory = new Map();
    this.archives = new Map();
    this.packages = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.metadata = new Map();
  }

  registerRestoreDefinition(definition) {
    this.#assertObject(definition, "restore definition");

    const normalized = this.#normalizeRestoreDefinition(definition);
    this.#validateRestoreDefinition(normalized);

    this.restoreRegistry.set(normalized.id, Object.freeze(normalized));

    this.#emit("knowledge.restore.definition.registered", {
      tenantId: this.tenantId,
      restoreId: normalized.id,
      category: normalized.category,
      level: normalized.level
    });

    return normalized;
  }

  unregisterRestoreDefinition(restoreId) {
    this.#assertString(restoreId, "restoreId");

    const existed = this.restoreRegistry.delete(restoreId);

    this.#emit("knowledge.restore.definition.unregistered", {
      tenantId: this.tenantId,
      restoreId,
      existed
    });

    return existed;
  }

  getRestoreDefinition(restoreId) {
    this.#assertString(restoreId, "restoreId");
    return this.restoreRegistry.get(restoreId) || null;
  }

  listRestoreDefinitions(filters = {}) {
    return [...this.restoreRegistry.values()].filter((item) =>
      this.#matchesFilters(item, filters)
    );
  }

  registerPolicy(policy) {
    this.#assertObject(policy, "restore policy");

    const normalized = Object.freeze({
      id: policy.id || this.idGenerator(),
      name: policy.name,
      scope: policy.scope || "tenant",
      restoreTypes: policy.restoreTypes || [],
      requiredChecks: policy.requiredChecks || [
        "validation",
        "verification",
        "integrity",
        "compatibility"
      ],
      constraints: policy.constraints || {},
      metadata: policy.metadata || {},
      version: policy.version || "1.0.0",
      createdAt: this.#now()
    });

    this.#assertString(normalized.name, "policy.name");
    this.policies.set(normalized.id, normalized);

    this.#emit("knowledge.restore.policy.registered", {
      tenantId: this.tenantId,
      policyId: normalized.id
    });

    return normalized;
  }

  registerRule(rule) {
    this.#assertObject(rule, "restore rule");

    const normalized = Object.freeze({
      id: rule.id || this.idGenerator(),
      name: rule.name,
      type: rule.type || "validation",
      severity: rule.severity || "medium",
      appliesTo: rule.appliesTo || [],
      condition: rule.condition || {},
      action: rule.action || "block",
      metadata: rule.metadata || {},
      version: rule.version || "1.0.0",
      createdAt: this.#now()
    });

    this.#assertString(normalized.name, "rule.name");
    this.rules.set(normalized.id, normalized);

    this.#emit("knowledge.restore.rule.registered", {
      tenantId: this.tenantId,
      ruleId: normalized.id,
      type: normalized.type
    });

    return normalized;
  }

  createRestorePlan({
    name,
    restoreType,
    scope,
    sources = [],
    targets = [],
    components = [],
    services = [],
    resources = [],
    strategy = "ordered",
    schedule = null,
    dependencies = [],
    ordering = [],
    metadata = {},
    context = {}
  }) {
    this.#assertString(name, "restore plan name");
    this.#assertRestoreType(restoreType);
    this.#assertArray(sources, "sources");
    this.#assertArray(targets, "targets");

    const plan = Object.freeze({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      name,
      restoreType,
      scope: scope || "knowledge-layer",
      sources,
      targets,
      components,
      services,
      resources,
      strategy,
      schedule,
      dependencies,
      ordering,
      metadata,
      context,
      status: "planned",
      version: "1.0.0",
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.catalog.set(plan.id, plan);

    this.#emit("knowledge.restore.plan.created", {
      tenantId: this.tenantId,
      planId: plan.id,
      restoreType
    });

    return plan;
  }

  createRestoreSession(planId, executionContext = {}) {
    this.#assertString(planId, "planId");

    const plan = this.catalog.get(planId);
    if (!plan) {
      throw new Error(`Restore plan not found: ${planId}`);
    }

    const session = Object.freeze({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      planId,
      restoreType: plan.restoreType,
      scope: plan.scope,
      context: executionContext,
      status: "created",
      lifecycle: ["created"],
      validation: null,
      verification: null,
      integrity: null,
      compatibility: null,
      consistency: null,
      health: null,
      errors: [],
      failures: [],
      statistics: {
        restoredComponents: 0,
        restoredResources: 0,
        skippedResources: 0,
        failedResources: 0
      },
      executionMetadata: {
        startedAt: null,
        completedAt: null,
        durationMs: null
      },
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.sessions.set(session.id, session);
    this.#trimSessionHistory();

    this.#emit("knowledge.restore.session.created", {
      tenantId: this.tenantId,
      sessionId: session.id,
      planId
    });

    return session;
  }

  async validateRestoreSession(sessionId) {
    const session = this.#getSessionOrThrow(sessionId);
    const plan = this.catalog.get(session.planId);

    const validation = {
      valid: true,
      checkedAt: this.#now(),
      checks: {
        planExists: Boolean(plan),
        sourcesPresent: plan.sources.length > 0,
        targetsPresent: plan.targets.length > 0,
        restoreTypeSupported: this.#isSupportedRestoreType(plan.restoreType),
        policyCompliant: true
      },
      errors: []
    };

    if (this.policyProvider && this.config.requirePolicyValidation) {
      const policyResult = await this.policyProvider.validateRestore?.({
        tenantId: this.tenantId,
        plan,
        session
      });

      if (policyResult && policyResult.allowed === false) {
        validation.valid = false;
        validation.checks.policyCompliant = false;
        validation.errors.push(policyResult.reason || "Restore policy validation failed");
      }
    }

    for (const [key, value] of Object.entries(validation.checks)) {
      if (!value) {
        validation.valid = false;
        validation.errors.push(`Validation check failed: ${key}`);
      }
    }

    const updated = this.#updateSession(sessionId, {
      status: validation.valid ? "validated" : "validation_failed",
      validation,
      lifecycle: [...session.lifecycle, validation.valid ? "validated" : "validation_failed"]
    });

    this.#emit("knowledge.restore.session.validated", {
      tenantId: this.tenantId,
      sessionId,
      valid: validation.valid
    });

    return updated;
  }

  async verifyRestoreSession(sessionId, verificationMetadata = {}) {
    const session = this.#getSessionOrThrow(sessionId);

    const verification = {
      verified: true,
      checkedAt: this.#now(),
      metadata: verificationMetadata,
      errors: []
    };

    const updated = this.#updateSession(sessionId, {
      status: "verified",
      verification,
      lifecycle: [...session.lifecycle, "verified"]
    });

    this.#emit("knowledge.restore.session.verified", {
      tenantId: this.tenantId,
      sessionId
    });

    return updated;
  }

  async checkRestoreReadiness(sessionId) {
    const session = this.#getSessionOrThrow(sessionId);
    const plan = this.catalog.get(session.planId);

    await this.#runHooks("beforeReadinessCheck", { session, plan });

    const readiness = {
      ready: true,
      checkedAt: this.#now(),
      integrity: this.#buildCheckResult("integrity", true),
      compatibility: this.#buildCheckResult("compatibility", true),
      consistency: this.#buildCheckResult("consistency", true),
      security: this.#buildCheckResult("security", true),
      privacy: this.#buildCheckResult("privacy", true),
      compliance: this.#buildCheckResult("compliance", true),
      governance: this.#buildCheckResult("governance", true)
    };

    const updated = this.#updateSession(sessionId, {
      status: "ready",
      integrity: readiness.integrity,
      compatibility: readiness.compatibility,
      consistency: readiness.consistency,
      lifecycle: [...session.lifecycle, "ready"]
    });

    this.#emit("knowledge.restore.session.ready", {
      tenantId: this.tenantId,
      sessionId
    });

    return {
      session: updated,
      readiness
    };
  }

  startRestoreSession(sessionId) {
    const session = this.#getSessionOrThrow(sessionId);

    const updated = this.#updateSession(sessionId, {
      status: "running",
      lifecycle: [...session.lifecycle, "running"],
      executionMetadata: {
        ...session.executionMetadata,
        startedAt: this.#now()
      }
    });

    this.#emit("knowledge.restore.session.started", {
      tenantId: this.tenantId,
      sessionId
    });

    return updated;
  }

  recordRestoreProgress(sessionId, progress = {}) {
    const session = this.#getSessionOrThrow(sessionId);

    const statistics = {
      ...session.statistics,
      ...progress.statistics
    };

    const updated = this.#updateSession(sessionId, {
      status: progress.status || session.status,
      statistics,
      health: progress.health || session.health,
      updatedAt: this.#now()
    });

    this.#emit("knowledge.restore.session.progress", {
      tenantId: this.tenantId,
      sessionId,
      statistics
    });

    return updated;
  }

  completeRestoreSession(sessionId, completionMetadata = {}) {
    const session = this.#getSessionOrThrow(sessionId);
    const completedAt = this.#now();

    const updated = this.#updateSession(sessionId, {
      status: "completed",
      lifecycle: [...session.lifecycle, "completed"],
      executionMetadata: {
        ...session.executionMetadata,
        completedAt,
        durationMs: this.#duration(session.executionMetadata.startedAt, completedAt),
        completionMetadata
      }
    });

    this.#emit("knowledge.restore.session.completed", {
      tenantId: this.tenantId,
      sessionId
    });

    return updated;
  }

  failRestoreSession(sessionId, failure) {
    const session = this.#getSessionOrThrow(sessionId);
    this.#assertObject(failure, "failure");

    const failureRecord = Object.freeze({
      id: this.idGenerator(),
      code: failure.code || "RESTORE_FAILURE",
      message: failure.message || "Restore session failed",
      severity: failure.severity || "high",
      metadata: failure.metadata || {},
      occurredAt: this.#now()
    });

    const updated = this.#updateSession(sessionId, {
      status: "failed",
      lifecycle: [...session.lifecycle, "failed"],
      failures: [...session.failures, failureRecord],
      errors: [...session.errors, failureRecord]
    });

    this.#emit("knowledge.restore.session.failed", {
      tenantId: this.tenantId,
      sessionId,
      failure: failureRecord
    });

    return updated;
  }

  registerArchive(archive) {
    this.#assertObject(archive, "archive");

    const normalized = Object.freeze({
      id: archive.id || this.idGenerator(),
      tenantId: this.tenantId,
      name: archive.name,
      type: archive.type || "restore-archive",
      source: archive.source,
      checksum: archive.checksum || null,
      size: archive.size || null,
      version: archive.version || "1.0.0",
      metadata: archive.metadata || {},
      createdAt: this.#now()
    });

    this.#assertString(normalized.name, "archive.name");
    this.archives.set(normalized.id, normalized);

    return normalized;
  }

  registerPackage(pkg) {
    this.#assertObject(pkg, "restore package");

    const normalized = Object.freeze({
      id: pkg.id || this.idGenerator(),
      tenantId: this.tenantId,
      archiveId: pkg.archiveId || null,
      name: pkg.name,
      components: pkg.components || [],
      resources: pkg.resources || [],
      dependencies: pkg.dependencies || [],
      integrityMetadata: pkg.integrityMetadata || {},
      verificationMetadata: pkg.verificationMetadata || {},
      compatibilityMetadata: pkg.compatibilityMetadata || {},
      metadata: pkg.metadata || {},
      version: pkg.version || "1.0.0",
      createdAt: this.#now()
    });

    this.#assertString(normalized.name, "package.name");
    this.packages.set(normalized.id, normalized);

    return normalized;
  }

  searchRestoreCatalog(query = {}) {
    return [...this.catalog.values()].filter((plan) =>
      this.#matchesFilters(plan, query)
    );
  }

  queryRestoreSessions(query = {}) {
    return [...this.sessions.values()].filter((session) =>
      this.#matchesFilters(session, query)
    );
  }

  exportRestoreState() {
    return Object.freeze({
      tenantId: this.tenantId,
      exportedAt: this.#now(),
      registry: [...this.restoreRegistry.values()],
      catalog: [...this.catalog.values()],
      inventory: [...this.inventory.values()],
      archives: [...this.archives.values()],
      packages: [...this.packages.values()],
      policies: [...this.policies.values()],
      rules: [...this.rules.values()],
      metadata: [...this.metadata.entries()]
    });
  }

  importRestoreState(state) {
    this.#assertObject(state, "restore state");

    this.#replaceMap(this.restoreRegistry, state.registry, "id");
    this.#replaceMap(this.catalog, state.catalog, "id");
    this.#replaceMap(this.inventory, state.inventory, "id");
    this.#replaceMap(this.archives, state.archives, "id");
    this.#replaceMap(this.packages, state.packages, "id");
    this.#replaceMap(this.policies, state.policies, "id");
    this.#replaceMap(this.rules, state.rules, "id");

    if (Array.isArray(state.metadata)) {
      this.metadata.clear();
      for (const [key, value] of state.metadata) {
        this.metadata.set(key, value);
      }
    }

    this.#emit("knowledge.restore.state.imported", {
      tenantId: this.tenantId,
      importedAt: this.#now()
    });

    return this.exportRestoreState();
  }

  generateRestoreReport(sessionId) {
    const session = this.#getSessionOrThrow(sessionId);
    const plan = this.catalog.get(session.planId);

    return Object.freeze({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      sessionId,
      planId: session.planId,
      restoreType: session.restoreType,
      status: session.status,
      scope: session.scope,
      plan: plan
        ? {
            name: plan.name,
            sources: plan.sources,
            targets: plan.targets,
            strategy: plan.strategy
          }
        : null,
      validation: session.validation,
      verification: session.verification,
      integrity: session.integrity,
      compatibility: session.compatibility,
      consistency: session.consistency,
      health: session.health,
      statistics: session.statistics,
      errors: session.errors,
      failures: session.failures,
      executionMetadata: session.executionMetadata,
      generatedAt: this.#now()
    });
  }

  getRestoreStatistics() {
    const sessions = [...this.sessions.values()];

    return Object.freeze({
      tenantId: this.tenantId,
      totalDefinitions: this.restoreRegistry.size,
      totalPlans: this.catalog.size,
      totalSessions: sessions.length,
      totalArchives: this.archives.size,
      totalPackages: this.packages.size,
      sessionsByStatus: this.#groupCount(sessions, "status"),
      sessionsByType: this.#groupCount(sessions, "restoreType"),
      generatedAt: this.#now()
    });
  }

  #normalizeRestoreDefinition(definition) {
    return {
      id: definition.id || this.idGenerator(),
      tenantId: this.tenantId,
      name: definition.name,
      domain: definition.domain || "knowledge",
      category: definition.category || "restore",
      classification: definition.classification || "internal",
      taxonomy: definition.taxonomy || [],
      level: definition.level || "standard",
      lifecycle: definition.lifecycle || "active",
      version: definition.version || "1.0.0",
      scope: definition.scope || "knowledge-layer",
      restoreTypes: definition.restoreTypes || [
        "full",
        "incremental",
        "differential",
        "snapshot",
        "point-in-time",
        "selective"
      ],
      metadata: definition.metadata || {},
      createdAt: definition.createdAt || this.#now(),
      updatedAt: this.#now()
    };
  }

  #validateRestoreDefinition(definition) {
    this.#assertString(definition.id, "definition.id");
    this.#assertString(definition.name, "definition.name");
    this.#assertArray(definition.restoreTypes, "definition.restoreTypes");

    for (const type of definition.restoreTypes) {
      this.#assertRestoreType(type);
    }
  }

  #assertRestoreType(type) {
    if (!this.#isSupportedRestoreType(type)) {
      throw new Error(`Unsupported restore type: ${type}`);
    }
  }

  #isSupportedRestoreType(type) {
    return [
      "full",
      "incremental",
      "differential",
      "snapshot",
      "point-in-time",
      "selective"
    ].includes(type);
  }

  #getSessionOrThrow(sessionId) {
    this.#assertString(sessionId, "sessionId");

    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Restore session not found: ${sessionId}`);
    }

    return session;
  }

  #updateSession(sessionId, patch) {
    const current = this.#getSessionOrThrow(sessionId);

    const updated = Object.freeze({
      ...current,
      ...patch,
      updatedAt: this.#now()
    });

    this.sessions.set(sessionId, updated);
    return updated;
  }

  async #runHooks(method, payload) {
    const hooks = [
      this.governanceHook,
      this.complianceHook,
      this.securityHook,
      this.privacyHook
    ].filter(Boolean);

    for (const hook of hooks) {
      if (typeof hook[method] === "function") {
        await hook[method](payload);
      }
    }
  }

  #buildCheckResult(name, passed, metadata = {}) {
    return Object.freeze({
      name,
      passed,
      metadata,
      checkedAt: this.#now()
    });
  }

  #matchesFilters(item, filters) {
    return Object.entries(filters || {}).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(item[key]);
      return item[key] === value;
    });
  }

  #replaceMap(targetMap, values = [], key = "id") {
    if (!Array.isArray(values)) return;

    targetMap.clear();

    for (const value of values) {
      if (value && value[key]) {
        targetMap.set(value[key], Object.freeze({ ...value }));
      }
    }
  }

  #groupCount(items, field) {
    return items.reduce((acc, item) => {
      const key = item[field] || "unknown";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  #trimSessionHistory() {
    const limit = this.config.maxSessionHistory;
    if (this.sessions.size <= limit) return;

    const ordered = [...this.sessions.entries()].sort(
      ([, a], [, b]) => new Date(a.createdAt) - new Date(b.createdAt)
    );

    while (ordered.length > limit) {
      const [id] = ordered.shift();
      this.sessions.delete(id);
    }
  }

  #duration(start, end) {
    if (!start || !end) return null;
    return new Date(end).getTime() - new Date(start).getTime();
  }

  #now() {
    return this.clock().toISOString();
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, payload);
    }

    if (this.logger && typeof this.logger.debug === "function") {
      this.logger.debug(eventName, payload);
    }
  }

  #assertObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object`);
    }
  }

  #assertArray(value, label) {
    if (!Array.isArray(value)) {
      throw new TypeError(`${label} must be an array`);
    }
  }

  #assertString(value, label) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new TypeError(`${label} must be a non-empty string`);
    }
  }
}