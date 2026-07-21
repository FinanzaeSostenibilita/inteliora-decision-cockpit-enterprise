/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer - Backup Manager
 *
 * Centralized enterprise manager for Knowledge Layer backup governance,
 * metadata, policies, sessions, packages, archives, validation, import/export
 * and backup lifecycle orchestration.
 *
 * No AI inference, no RAG, no retrieval, no embeddings, no provider execution.
 */

class AIKnowledgeBackupManager {
  static DEFAULT_VERSION = "1.0.0";

  constructor(dependencies = {}, options = {}) {
    this.eventBus = dependencies.eventBus || null;
    this.logger = dependencies.logger || console;
    this.clock = dependencies.clock || { now: () => new Date() };
    this.cryptoProvider = dependencies.cryptoProvider || null;
    this.compressionProvider = dependencies.compressionProvider || null;
    this.storageProvider = dependencies.storageProvider || null;

    this.tenantId = options.tenantId || "default";
    this.managerId = options.managerId || this.#createId("backup-manager");

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.domains = new Map();
    this.categories = new Map();
    this.classifications = new Map();
    this.taxonomy = new Map();
    this.levels = new Map();
    this.lifecycle = new Map();
    this.versions = new Map();
    this.scopes = new Map();
    this.sessions = new Map();
    this.contexts = new Map();
    this.sources = new Map();
    this.targets = new Map();
    this.components = new Map();
    this.services = new Map();
    this.resources = new Map();
    this.plans = new Map();
    this.schedules = new Map();
    this.strategies = new Map();
    this.catalog = new Map();
    this.inventory = new Map();
    this.archives = new Map();
    this.packages = new Map();
    this.reports = new Map();
    this.statistics = new Map();
    this.hooks = {
      governance: [],
      compliance: [],
      security: [],
      privacy: []
    };

    this.state = {
      initialized: false,
      locked: false,
      createdAt: this.#timestamp(),
      updatedAt: this.#timestamp()
    };

    this.#initializeDefaults();
  }

  initialize() {
    this.#assertUnlocked();
    this.state.initialized = true;
    this.state.updatedAt = this.#timestamp();
    this.#emit("knowledge.backup.initialized", this.#managerMetadata());
    return this.#managerMetadata();
  }

  registerBackup(definition) {
    this.#assertInitialized();
    this.#assertObject(definition, "Backup definition");

    const backup = this.#normalizeRecord(definition, "backup");
    backup.metadata = this.#buildBackupMetadata(backup);
    backup.status = backup.status || "registered";
    backup.lifecycleState = backup.lifecycleState || "created";

    this.#validateBackupRecord(backup);
    this.#runHooks("governance", "registerBackup", backup);
    this.#runHooks("compliance", "registerBackup", backup);
    this.#runHooks("security", "registerBackup", backup);
    this.#runHooks("privacy", "registerBackup", backup);

    this.registry.set(backup.id, backup);
    this.#touch();

    this.#emit("knowledge.backup.registered", backup);
    return backup;
  }

  definePolicy(policy) {
    return this.#defineEntity(this.policies, policy, "backup-policy", "knowledge.backup.policy.defined");
  }

  defineRule(rule) {
    return this.#defineEntity(this.rules, rule, "backup-rule", "knowledge.backup.rule.defined");
  }

  defineDomain(domain) {
    return this.#defineEntity(this.domains, domain, "backup-domain", "knowledge.backup.domain.defined");
  }

  defineCategory(category) {
    return this.#defineEntity(this.categories, category, "backup-category", "knowledge.backup.category.defined");
  }

  defineClassification(classification) {
    return this.#defineEntity(this.classifications, classification, "backup-classification", "knowledge.backup.classification.defined");
  }

  defineTaxonomyNode(node) {
    return this.#defineEntity(this.taxonomy, node, "backup-taxonomy", "knowledge.backup.taxonomy.defined");
  }

  defineLevel(level) {
    return this.#defineEntity(this.levels, level, "backup-level", "knowledge.backup.level.defined");
  }

  defineLifecycleState(state) {
    return this.#defineEntity(this.lifecycle, state, "backup-lifecycle", "knowledge.backup.lifecycle.defined");
  }

  defineScope(scope) {
    return this.#defineEntity(this.scopes, scope, "backup-scope", "knowledge.backup.scope.defined");
  }

  registerSource(source) {
    return this.#defineEntity(this.sources, source, "backup-source", "knowledge.backup.source.registered");
  }

  registerTarget(target) {
    return this.#defineEntity(this.targets, target, "backup-target", "knowledge.backup.target.registered");
  }

  registerComponent(component) {
    return this.#defineEntity(this.components, component, "backup-component", "knowledge.backup.component.registered");
  }

  registerService(service) {
    return this.#defineEntity(this.services, service, "backup-service", "knowledge.backup.service.registered");
  }

  registerResource(resource) {
    return this.#defineEntity(this.resources, resource, "backup-resource", "knowledge.backup.resource.registered");
  }

  definePlan(plan) {
    const normalized = this.#defineEntity(this.plans, plan, "backup-plan", "knowledge.backup.plan.defined");
    this.#validatePlan(normalized);
    return normalized;
  }

  defineSchedule(schedule) {
    const normalized = this.#defineEntity(this.schedules, schedule, "backup-schedule", "knowledge.backup.schedule.defined");
    this.#validateSchedule(normalized);
    return normalized;
  }

  defineStrategy(strategy) {
    const normalized = this.#defineEntity(this.strategies, strategy, "backup-strategy", "knowledge.backup.strategy.defined");
    this.#validateStrategy(normalized);
    return normalized;
  }

  createSession(input) {
    this.#assertInitialized();
    this.#assertObject(input, "Backup session input");

    const session = this.#normalizeRecord(input, "backup-session");
    session.status = "created";
    session.startedAt = null;
    session.completedAt = null;
    session.failedAt = null;
    session.execution = {
      type: input.type || "full",
      planId: input.planId || null,
      strategyId: input.strategyId || null,
      sourceIds: Array.isArray(input.sourceIds) ? [...input.sourceIds] : [],
      targetIds: Array.isArray(input.targetIds) ? [...input.targetIds] : [],
      componentIds: Array.isArray(input.componentIds) ? [...input.componentIds] : [],
      resourceIds: Array.isArray(input.resourceIds) ? [...input.resourceIds] : []
    };
    session.metadata = this.#buildExecutionMetadata(session);

    this.#validateSession(session);
    this.sessions.set(session.id, session);
    this.#touch();

    this.#emit("knowledge.backup.session.created", session);
    return session;
  }

  startSession(sessionId, context = {}) {
    const session = this.#getRequired(this.sessions, sessionId, "Backup session");
    this.#assertStatus(session.status, ["created", "scheduled"], "Backup session");

    session.status = "running";
    session.startedAt = this.#timestamp();
    session.context = this.#normalizeContext(context);
    session.metadata = this.#buildExecutionMetadata(session);

    this.#touch();
    this.#emit("knowledge.backup.session.started", session);
    return session;
  }

  completeSession(sessionId, result = {}) {
    const session = this.#getRequired(this.sessions, sessionId, "Backup session");
    this.#assertStatus(session.status, ["running"], "Backup session");

    const backupPackage = this.createPackage({
      name: result.name || `${session.name || session.id}-package`,
      sessionId: session.id,
      backupType: session.execution.type,
      sourceIds: session.execution.sourceIds,
      targetIds: session.execution.targetIds,
      componentIds: session.execution.componentIds,
      resourceIds: session.execution.resourceIds,
      metadata: result.metadata || {},
      integrity: result.integrity || {},
      encryption: result.encryption || {},
      compression: result.compression || {},
      storage: result.storage || {}
    });

    session.status = "completed";
    session.completedAt = this.#timestamp();
    session.result = {
      packageId: backupPackage.id,
      reportId: this.createReport(session.id).id
    };
    session.metadata = this.#buildExecutionMetadata(session);

    this.#touch();
    this.#emit("knowledge.backup.session.completed", session);
    return session;
  }

  failSession(sessionId, error) {
    const session = this.#getRequired(this.sessions, sessionId, "Backup session");

    session.status = "failed";
    session.failedAt = this.#timestamp();
    session.error = this.#normalizeError(error);
    session.metadata = {
      ...this.#buildExecutionMetadata(session),
      failure: this.#buildFailureMetadata(session.error)
    };

    this.#touch();
    this.#emit("knowledge.backup.session.failed", session);
    return session;
  }

  createPackage(input) {
    this.#assertInitialized();
    this.#assertObject(input, "Backup package input");

    const record = this.#normalizeRecord(input, "backup-package");
    record.sessionId = input.sessionId || null;
    record.backupType = input.backupType || "full";
    record.sourceIds = Array.isArray(input.sourceIds) ? [...input.sourceIds] : [];
    record.targetIds = Array.isArray(input.targetIds) ? [...input.targetIds] : [];
    record.componentIds = Array.isArray(input.componentIds) ? [...input.componentIds] : [];
    record.resourceIds = Array.isArray(input.resourceIds) ? [...input.resourceIds] : [];
    record.integrity = this.#buildIntegrityMetadata(input.integrity || {});
    record.verification = this.#buildVerificationMetadata(input.verification || {});
    record.encryption = this.#buildEncryptionMetadata(input.encryption || {});
    record.compression = this.#buildCompressionMetadata(input.compression || {});
    record.storage = this.#buildStorageMetadata(input.storage || {});
    record.status = "packaged";

    this.packages.set(record.id, record);
    this.catalog.set(record.id, this.#toCatalogEntry(record));
    this.#updateInventory(record);
    this.#touch();

    this.#emit("knowledge.backup.package.created", record);
    return record;
  }

  archivePackage(packageId, archiveInput = {}) {
    const pkg = this.#getRequired(this.packages, packageId, "Backup package");

    const archive = this.#normalizeRecord({
      ...archiveInput,
      packageId,
      name: archiveInput.name || `${pkg.name || pkg.id}-archive`
    }, "backup-archive");

    archive.status = "archived";
    archive.retentionPolicyId = archiveInput.retentionPolicyId || null;
    archive.rotationPolicyId = archiveInput.rotationPolicyId || null;
    archive.packageMetadata = pkg.metadata;
    archive.storage = this.#buildStorageMetadata(archiveInput.storage || pkg.storage || {});

    this.archives.set(archive.id, archive);
    pkg.status = "archived";
    pkg.archiveId = archive.id;

    this.#touch();
    this.#emit("knowledge.backup.package.archived", archive);
    return archive;
  }

  validateBackup(backupId) {
    const backup = this.#getRequired(this.registry, backupId, "Backup");
    const validation = {
      id: this.#createId("backup-validation"),
      backupId,
      valid: true,
      errors: [],
      warnings: [],
      checkedAt: this.#timestamp()
    };

    try {
      this.#validateBackupRecord(backup);
    } catch (error) {
      validation.valid = false;
      validation.errors.push(this.#normalizeError(error));
    }

    backup.validation = validation;
    backup.metadata.validation = this.#buildValidationMetadata(validation);

    this.#touch();
    this.#emit("knowledge.backup.validated", validation);
    return validation;
  }

  verifyPackage(packageId, verification = {}) {
    const pkg = this.#getRequired(this.packages, packageId, "Backup package");

    pkg.verification = this.#buildVerificationMetadata({
      ...verification,
      verifiedAt: this.#timestamp(),
      status: verification.status || "verified"
    });

    this.#touch();
    this.#emit("knowledge.backup.package.verified", pkg);
    return pkg.verification;
  }

  createReport(sessionId) {
    const session = this.#getRequired(this.sessions, sessionId, "Backup session");

    const report = {
      id: this.#createId("backup-report"),
      tenantId: this.tenantId,
      sessionId,
      status: session.status,
      backupType: session.execution.type,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      failedAt: session.failedAt,
      sourceCount: session.execution.sourceIds.length,
      targetCount: session.execution.targetIds.length,
      componentCount: session.execution.componentIds.length,
      resourceCount: session.execution.resourceIds.length,
      error: session.error || null,
      generatedAt: this.#timestamp()
    };

    this.reports.set(report.id, report);
    this.#updateStatistics(report);

    this.#emit("knowledge.backup.report.created", report);
    return report;
  }

  searchBackups(criteria = {}) {
    return this.#searchMap(this.registry, criteria);
  }

  queryBackups(predicate) {
    if (typeof predicate !== "function") {
      throw new TypeError("Backup query predicate must be a function.");
    }
    return [...this.registry.values()].filter(predicate);
  }

  searchPackages(criteria = {}) {
    return this.#searchMap(this.packages, criteria);
  }

  searchArchives(criteria = {}) {
    return this.#searchMap(this.archives, criteria);
  }

  getCatalog() {
    return [...this.catalog.values()];
  }

  getInventory() {
    return [...this.inventory.values()];
  }

  getStatistics() {
    return [...this.statistics.values()];
  }

  registerHook(type, handler) {
    if (!this.hooks[type]) {
      throw new Error(`Unsupported backup hook type: ${type}`);
    }
    if (typeof handler !== "function") {
      throw new TypeError("Backup hook handler must be a function.");
    }

    this.hooks[type].push(handler);
    this.#touch();

    return {
      type,
      index: this.hooks[type].length - 1,
      registeredAt: this.#timestamp()
    };
  }

  exportState(options = {}) {
    const payload = {
      manager: this.#managerMetadata(),
      exportedAt: this.#timestamp(),
      includeOperationalState: options.includeOperationalState !== false,
      data: {
        registry: this.#serializeMap(this.registry),
        policies: this.#serializeMap(this.policies),
        rules: this.#serializeMap(this.rules),
        domains: this.#serializeMap(this.domains),
        categories: this.#serializeMap(this.categories),
        classifications: this.#serializeMap(this.classifications),
        taxonomy: this.#serializeMap(this.taxonomy),
        levels: this.#serializeMap(this.levels),
        lifecycle: this.#serializeMap(this.lifecycle),
        versions: this.#serializeMap(this.versions),
        scopes: this.#serializeMap(this.scopes),
        contexts: this.#serializeMap(this.contexts),
        sources: this.#serializeMap(this.sources),
        targets: this.#serializeMap(this.targets),
        components: this.#serializeMap(this.components),
        services: this.#serializeMap(this.services),
        resources: this.#serializeMap(this.resources),
        plans: this.#serializeMap(this.plans),
        schedules: this.#serializeMap(this.schedules),
        strategies: this.#serializeMap(this.strategies),
        catalog: this.#serializeMap(this.catalog),
        inventory: this.#serializeMap(this.inventory),
        archives: this.#serializeMap(this.archives),
        packages: this.#serializeMap(this.packages),
        reports: this.#serializeMap(this.reports),
        statistics: this.#serializeMap(this.statistics)
      }
    };

    if (payload.includeOperationalState) {
      payload.data.sessions = this.#serializeMap(this.sessions);
    }

    this.#emit("knowledge.backup.exported", {
      exportedAt: payload.exportedAt,
      registrySize: this.registry.size
    });

    return JSON.stringify(payload);
  }

  importState(serializedState, options = {}) {
    this.#assertUnlocked();

    const payload = typeof serializedState === "string"
      ? JSON.parse(serializedState)
      : serializedState;

    this.#assertObject(payload, "Backup import payload");
    this.#assertObject(payload.data, "Backup import data");

    const replace = options.replace === true;

    this.#importMap(this.registry, payload.data.registry, replace);
    this.#importMap(this.policies, payload.data.policies, replace);
    this.#importMap(this.rules, payload.data.rules, replace);
    this.#importMap(this.domains, payload.data.domains, replace);
    this.#importMap(this.categories, payload.data.categories, replace);
    this.#importMap(this.classifications, payload.data.classifications, replace);
    this.#importMap(this.taxonomy, payload.data.taxonomy, replace);
    this.#importMap(this.levels, payload.data.levels, replace);
    this.#importMap(this.lifecycle, payload.data.lifecycle, replace);
    this.#importMap(this.versions, payload.data.versions, replace);
    this.#importMap(this.scopes, payload.data.scopes, replace);
    this.#importMap(this.contexts, payload.data.contexts, replace);
    this.#importMap(this.sources, payload.data.sources, replace);
    this.#importMap(this.targets, payload.data.targets, replace);
    this.#importMap(this.components, payload.data.components, replace);
    this.#importMap(this.services, payload.data.services, replace);
    this.#importMap(this.resources, payload.data.resources, replace);
    this.#importMap(this.plans, payload.data.plans, replace);
    this.#importMap(this.schedules, payload.data.schedules, replace);
    this.#importMap(this.strategies, payload.data.strategies, replace);
    this.#importMap(this.catalog, payload.data.catalog, replace);
    this.#importMap(this.inventory, payload.data.inventory, replace);
    this.#importMap(this.archives, payload.data.archives, replace);
    this.#importMap(this.packages, payload.data.packages, replace);
    this.#importMap(this.reports, payload.data.reports, replace);
    this.#importMap(this.statistics, payload.data.statistics, replace);

    if (payload.data.sessions) {
      this.#importMap(this.sessions, payload.data.sessions, replace);
    }

    this.#touch();
    this.#emit("knowledge.backup.imported", {
      importedAt: this.#timestamp(),
      replace
    });

    return this.#managerMetadata();
  }

  lock() {
    this.state.locked = true;
    this.#touch();
    return this.#managerMetadata();
  }

  unlock() {
    this.state.locked = false;
    this.#touch();
    return this.#managerMetadata();
  }

  getHealth() {
    return {
      managerId: this.managerId,
      tenantId: this.tenantId,
      initialized: this.state.initialized,
      locked: this.state.locked,
      registrySize: this.registry.size,
      policyCount: this.policies.size,
      sessionCount: this.sessions.size,
      packageCount: this.packages.size,
      archiveCount: this.archives.size,
      reportCount: this.reports.size,
      generatedAt: this.#timestamp()
    };
  }

  #initializeDefaults() {
    ["full", "incremental", "differential", "snapshot"].forEach(type => {
      this.strategies.set(type, {
        id: type,
        tenantId: this.tenantId,
        name: `${type} backup strategy`,
        type,
        enabled: true,
        createdAt: this.#timestamp(),
        updatedAt: this.#timestamp(),
        metadata: {}
      });
    });

    ["created", "scheduled", "running", "completed", "failed", "archived", "expired"].forEach(state => {
      this.lifecycle.set(state, {
        id: state,
        tenantId: this.tenantId,
        name: state,
        enabled: true,
        createdAt: this.#timestamp(),
        updatedAt: this.#timestamp(),
        metadata: {}
      });
    });
  }

  #defineEntity(map, input, prefix, eventName) {
    this.#assertInitialized();
    this.#assertObject(input, prefix);

    const record = this.#normalizeRecord(input, prefix);
    map.set(record.id, record);

    this.#touch();
    this.#emit(eventName, record);
    return record;
  }

  #normalizeRecord(input, prefix) {
    const now = this.#timestamp();
    return {
      id: input.id || this.#createId(prefix),
      tenantId: input.tenantId || this.tenantId,
      name: input.name || input.id || this.#createId(`${prefix}-name`),
      description: input.description || "",
      enabled: input.enabled !== false,
      version: input.version || AIKnowledgeBackupManager.DEFAULT_VERSION,
      tags: Array.isArray(input.tags) ? [...input.tags] : [],
      metadata: this.#clone(input.metadata || {}),
      createdAt: input.createdAt || now,
      updatedAt: now
    };
  }

  #normalizeContext(context) {
    const normalized = this.#normalizeRecord({
      ...context,
      name: context.name || "backup-context"
    }, "backup-context");

    this.contexts.set(normalized.id, normalized);
    return normalized;
  }

  #buildBackupMetadata(backup) {
    return {
      classification: backup.classification || null,
      category: backup.category || null,
      domain: backup.domain || null,
      level: backup.level || null,
      scope: backup.scope || null,
      lifecycle: backup.lifecycleState || "created",
      health: this.#buildHealthMetadata(backup),
      status: this.#buildStatusMetadata(backup),
      integrity: this.#buildIntegrityMetadata(backup.integrity || {}),
      verification: this.#buildVerificationMetadata(backup.verification || {}),
      encryption: this.#buildEncryptionMetadata(backup.encryption || {}),
      compression: this.#buildCompressionMetadata(backup.compression || {}),
      storage: this.#buildStorageMetadata(backup.storage || {}),
      execution: backup.execution || {},
      trends: backup.trends || {},
      updatedAt: this.#timestamp()
    };
  }

  #buildExecutionMetadata(session) {
    return {
      status: session.status,
      type: session.execution.type,
      planId: session.execution.planId,
      strategyId: session.execution.strategyId,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      failedAt: session.failedAt,
      updatedAt: this.#timestamp()
    };
  }

  #buildHealthMetadata(record) {
    return {
      status: record.enabled === false ? "disabled" : "healthy",
      checkedAt: this.#timestamp()
    };
  }

  #buildStatusMetadata(record) {
    return {
      status: record.status || "unknown",
      lifecycleState: record.lifecycleState || null,
      updatedAt: this.#timestamp()
    };
  }

  #buildIntegrityMetadata(input) {
    return {
      checksum: input.checksum || null,
      checksumAlgorithm: input.checksumAlgorithm || null,
      immutable: input.immutable === true,
      validatedAt: input.validatedAt || null
    };
  }

  #buildVerificationMetadata(input) {
    return {
      status: input.status || "not_verified",
      verifiedAt: input.verifiedAt || null,
      verifier: input.verifier || null,
      evidence: input.evidence || null
    };
  }

  #buildEncryptionMetadata(input) {
    return {
      enabled: input.enabled === true,
      algorithm: input.algorithm || null,
      keyReference: input.keyReference || null,
      encryptedAt: input.encryptedAt || null
    };
  }

  #buildCompressionMetadata(input) {
    return {
      enabled: input.enabled === true,
      algorithm: input.algorithm || null,
      ratio: typeof input.ratio === "number" ? input.ratio : null,
      compressedAt: input.compressedAt || null
    };
  }

  #buildStorageMetadata(input) {
    return {
      provider: input.provider || null,
      region: input.region || null,
      bucket: input.bucket || null,
      path: input.path || null,
      sizeBytes: Number.isFinite(input.sizeBytes) ? input.sizeBytes : null,
      storedAt: input.storedAt || null
    };
  }

  #buildValidationMetadata(validation) {
    return {
      valid: validation.valid,
      errorCount: validation.errors.length,
      warningCount: validation.warnings.length,
      checkedAt: validation.checkedAt
    };
  }

  #buildFailureMetadata(error) {
    return {
      code: error.code,
      message: error.message,
      failedAt: this.#timestamp()
    };
  }

  #validateBackupRecord(backup) {
    if (!backup.id) throw new Error("Backup id is required.");
    if (!backup.tenantId) throw new Error("Backup tenantId is required.");
    if (!backup.name) throw new Error("Backup name is required.");
    return true;
  }

  #validatePlan(plan) {
    if (plan.scheduleId && !this.schedules.has(plan.scheduleId)) {
      throw new Error(`Backup plan references unknown schedule: ${plan.scheduleId}`);
    }
  }

  #validateSchedule(schedule) {
    if (schedule.enabled && !schedule.metadata) {
      throw new Error("Backup schedule metadata is required.");
    }
  }

  #validateStrategy(strategy) {
    const allowed = ["full", "incremental", "differential", "snapshot", "custom"];
    if (strategy.type && !allowed.includes(strategy.type)) {
      throw new Error(`Unsupported backup strategy type: ${strategy.type}`);
    }
  }

  #validateSession(session) {
    const allowed = ["full", "incremental", "differential", "snapshot"];
    if (!allowed.includes(session.execution.type)) {
      throw new Error(`Unsupported backup session type: ${session.execution.type}`);
    }
  }

  #toCatalogEntry(pkg) {
    return {
      id: pkg.id,
      tenantId: pkg.tenantId,
      name: pkg.name,
      backupType: pkg.backupType,
      sessionId: pkg.sessionId,
      status: pkg.status,
      createdAt: pkg.createdAt,
      updatedAt: pkg.updatedAt,
      storage: pkg.storage,
      integrity: pkg.integrity,
      verification: pkg.verification
    };
  }

  #updateInventory(pkg) {
    pkg.componentIds.forEach(componentId => {
      this.inventory.set(`${pkg.id}:${componentId}`, {
        id: `${pkg.id}:${componentId}`,
        packageId: pkg.id,
        componentId,
        tenantId: pkg.tenantId,
        backupType: pkg.backupType,
        indexedAt: this.#timestamp()
      });
    });
  }

  #updateStatistics(report) {
    const key = `${report.backupType}:${report.status}`;
    const current = this.statistics.get(key) || {
      id: key,
      backupType: report.backupType,
      status: report.status,
      count: 0,
      lastUpdatedAt: null
    };

    current.count += 1;
    current.lastUpdatedAt = this.#timestamp();
    this.statistics.set(key, current);
  }

  #searchMap(map, criteria) {
    const entries = [...map.values()];
    const keys = Object.keys(criteria || {});
    if (keys.length === 0) return entries;

    return entries.filter(entry => keys.every(key => {
      const expected = criteria[key];
      const actual = entry[key];

      if (Array.isArray(expected)) return expected.includes(actual);
      if (typeof expected === "function") return expected(actual, entry);
      return actual === expected;
    }));
  }

  #serializeMap(map) {
    return [...map.entries()];
  }

  #importMap(map, entries, replace) {
    if (!entries) return;
    if (!Array.isArray(entries)) {
      throw new TypeError("Imported backup map entries must be an array.");
    }

    if (replace) map.clear();

    entries.forEach(([key, value]) => {
      map.set(key, value);
    });
  }

  #runHooks(type, operation, payload) {
    this.hooks[type].forEach(handler => {
      const result = handler({
        operation,
        payload: this.#clone(payload),
        tenantId: this.tenantId,
        managerId: this.managerId,
        timestamp: this.#timestamp()
      });

      if (result && result.allowed === false) {
        throw new Error(`${type} hook rejected backup operation: ${operation}`);
      }
    });
  }

  #getRequired(map, id, label) {
    if (!map.has(id)) {
      throw new Error(`${label} not found: ${id}`);
    }
    return map.get(id);
  }

  #assertInitialized() {
    if (!this.state.initialized) {
      throw new Error("AIKnowledgeBackupManager must be initialized before use.");
    }
    this.#assertUnlocked();
  }

  #assertUnlocked() {
    if (this.state.locked) {
      throw new Error("AIKnowledgeBackupManager is locked.");
    }
  }

  #assertObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object.`);
    }
  }

  #assertStatus(actual, allowed, label) {
    if (!allowed.includes(actual)) {
      throw new Error(`${label} status '${actual}' is not allowed. Expected: ${allowed.join(", ")}.`);
    }
  }

  #normalizeError(error) {
    if (error instanceof Error) {
      return {
        code: error.code || "BACKUP_ERROR",
        message: error.message,
        name: error.name
      };
    }

    if (typeof error === "string") {
      return {
        code: "BACKUP_ERROR",
        message: error,
        name: "Error"
      };
    }

    return {
      code: error?.code || "BACKUP_ERROR",
      message: error?.message || "Unknown backup error",
      name: error?.name || "Error"
    };
  }

  #managerMetadata() {
    return {
      managerId: this.managerId,
      tenantId: this.tenantId,
      initialized: this.state.initialized,
      locked: this.state.locked,
      createdAt: this.state.createdAt,
      updatedAt: this.state.updatedAt,
      version: AIKnowledgeBackupManager.DEFAULT_VERSION
    };
  }

  #touch() {
    this.state.updatedAt = this.#timestamp();
  }

  #timestamp() {
    return this.clock.now().toISOString();
  }

  #createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, payload);
    }
  }
}

export default AIKnowledgeBackupManager;