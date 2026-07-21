/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeGovernanceManager.js
 *
 * Enterprise manager for centralized Knowledge Governance.
 * No AI logic, no inference, no retrieval, no embeddings, no RAG, no provider execution.
 */

export class AIKnowledgeGovernanceManager {
  static DEFAULT_CONFIG = Object.freeze({
    managerName: "AIKnowledgeGovernanceManager",
    version: "1.0.0",
    maxAuditEntries: 10000,
    maxSnapshots: 250,
    enableStrictValidation: true,
    enableImmutableSnapshots: true,
    enableLifecycleValidation: true,
    defaultTenantId: "default",
    defaultStatus: "draft",
    allowedStatuses: [
      "draft",
      "active",
      "under_review",
      "approved",
      "deprecated",
      "archived",
      "suspended"
    ],
    allowedLifecycleStages: [
      "created",
      "defined",
      "validated",
      "approved",
      "published",
      "reviewed",
      "deprecated",
      "retired",
      "restored"
    ]
  });

  constructor(dependencies = {}, config = {}) {
    this.config = Object.freeze({
      ...AIKnowledgeGovernanceManager.DEFAULT_CONFIG,
      ...config
    });

    this.logger = dependencies.logger || console;
    this.eventBus = dependencies.eventBus || null;
    this.clock = dependencies.clock || (() => new Date());
    this.idGenerator =
      dependencies.idGenerator ||
      (() =>
        `kgov_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 12)}`);

    this.tenantResolver =
      dependencies.tenantResolver ||
      (() => this.config.defaultTenantId);

    this.executionContextProvider =
      dependencies.executionContextProvider ||
      (() => ({}));

    this.registry = new Map();
    this.versionRegistry = new Map();
    this.domainRegistry = new Map();
    this.policyRegistry = new Map();
    this.ruleRegistry = new Map();
    this.snapshotRegistry = new Map();
    this.auditTrail = [];
    this.statistics = this.#createEmptyStatistics();

    this.operationQueue = Promise.resolve();
    this.initialized = false;
  }

  async initialize(context = {}) {
    return this.#runExclusive(async () => {
      if (this.initialized) {
        return this.getStatus();
      }

      this.initialized = true;

      this.#audit("manager.initialized", {
        context: this.#normalizeContext(context)
      });

      this.#emit("knowledge.governance.manager.initialized", this.getStatus());

      return this.getStatus();
    });
  }

  getStatus() {
    return {
      manager: this.config.managerName,
      version: this.config.version,
      initialized: this.initialized,
      records: this.registry.size,
      domains: this.domainRegistry.size,
      policies: this.policyRegistry.size,
      rules: this.ruleRegistry.size,
      snapshots: this.snapshotRegistry.size,
      statistics: this.getStatistics()
    };
  }

  async registerGovernanceRecord(input, context = {}) {
    return this.#runExclusive(async () => {
      this.#ensureInitialized();

      const normalized = this.#normalizeGovernanceRecord(input, context);
      this.#validateGovernanceRecord(normalized);

      if (this.registry.has(normalized.id)) {
        throw new Error(`Governance record already exists: ${normalized.id}`);
      }

      this.registry.set(normalized.id, normalized);
      this.#indexRecord(normalized);
      this.#registerVersion(normalized, "created");

      this.statistics.recordsCreated += 1;
      this.statistics.recordsTotal = this.registry.size;

      this.#audit("governance.record.registered", {
        recordId: normalized.id,
        key: normalized.key,
        tenantId: normalized.tenantId
      });

      this.#emit("knowledge.governance.record.registered", {
        record: this.#safeClone(normalized)
      });

      return this.#safeClone(normalized);
    });
  }

  async updateGovernanceRecord(recordId, patch, context = {}) {
    return this.#runExclusive(async () => {
      this.#ensureInitialized();

      const existing = this.registry.get(recordId);
      if (!existing) {
        throw new Error(`Governance record not found: ${recordId}`);
      }

      const updated = this.#mergeGovernanceRecord(existing, patch, context);
      this.#validateGovernanceRecord(updated);

      this.#deindexRecord(existing);
      this.registry.set(recordId, updated);
      this.#indexRecord(updated);
      this.#registerVersion(updated, "updated");

      this.statistics.recordsUpdated += 1;

      this.#audit("governance.record.updated", {
        recordId,
        tenantId: updated.tenantId
      });

      this.#emit("knowledge.governance.record.updated", {
        previous: this.#safeClone(existing),
        current: this.#safeClone(updated)
      });

      return this.#safeClone(updated);
    });
  }

  async changeLifecycle(recordId, lifecycleStage, context = {}) {
    return this.updateGovernanceRecord(
      recordId,
      {
        lifecycle: {
          stage: lifecycleStage,
          changedAt: this.#now(),
          changedBy: context.actor || context.userId || "system",
          context: this.#normalizeContext(context)
        }
      },
      context
    );
  }

  async changeStatus(recordId, status, context = {}) {
    if (!this.config.allowedStatuses.includes(status)) {
      throw new Error(`Invalid governance status: ${status}`);
    }

    return this.updateGovernanceRecord(
      recordId,
      {
        status,
        statusChangedAt: this.#now(),
        statusChangedBy: context.actor || context.userId || "system"
      },
      context
    );
  }

  async removeGovernanceRecord(recordId, context = {}) {
    return this.#runExclusive(async () => {
      this.#ensureInitialized();

      const existing = this.registry.get(recordId);
      if (!existing) {
        throw new Error(`Governance record not found: ${recordId}`);
      }

      this.#deindexRecord(existing);
      this.registry.delete(recordId);

      this.statistics.recordsRemoved += 1;
      this.statistics.recordsTotal = this.registry.size;

      this.#audit("governance.record.removed", {
        recordId,
        tenantId: existing.tenantId,
        context: this.#normalizeContext(context)
      });

      this.#emit("knowledge.governance.record.removed", {
        record: this.#safeClone(existing)
      });

      return true;
    });
  }

  getGovernanceRecord(recordId) {
    const record = this.registry.get(recordId);
    return record ? this.#safeClone(record) : null;
  }

  listGovernanceRecords(filter = {}) {
    return Array.from(this.registry.values())
      .filter((record) => this.#matchesFilter(record, filter))
      .map((record) => this.#safeClone(record));
  }

  searchGovernanceRecords(criteria = {}) {
    const query = String(criteria.query || "").toLowerCase().trim();

    return this.listGovernanceRecords(criteria).filter((record) => {
      if (!query) return true;

      const searchable = [
        record.id,
        record.key,
        record.name,
        record.description,
        record.domain,
        record.scope?.name,
        record.owner?.id,
        record.owner?.name,
        ...(record.tags || [])
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }

  queryGovernanceRecords(query = {}) {
    const results = this.listGovernanceRecords(query.where || {});

    const sorted = this.#sortResults(results, query.orderBy);

    if (Number.isInteger(query.limit)) {
      return sorted.slice(query.offset || 0, (query.offset || 0) + query.limit);
    }

    return sorted;
  }

  validateGovernanceRecord(record) {
    const normalized = this.#normalizeGovernanceRecord(record, {});
    this.#validateGovernanceRecord(normalized);
    return {
      valid: true,
      record: this.#safeClone(normalized)
    };
  }

  async createSnapshot(name, context = {}) {
    return this.#runExclusive(async () => {
      this.#ensureInitialized();

      const snapshot = {
        id: this.idGenerator(),
        name: name || `Governance Snapshot ${this.#now()}`,
        createdAt: this.#now(),
        createdBy: context.actor || context.userId || "system",
        tenantId: this.#resolveTenant(context),
        registry: Array.from(this.registry.values()).map((item) =>
          this.#safeClone(item)
        ),
        statistics: this.getStatistics(),
        auditTrail: this.getAuditTrail()
      };

      this.snapshotRegistry.set(snapshot.id, this.#safeClone(snapshot));
      this.#trimSnapshots();

      this.statistics.snapshotsCreated += 1;

      this.#audit("governance.snapshot.created", {
        snapshotId: snapshot.id,
        name: snapshot.name
      });

      this.#emit("knowledge.governance.snapshot.created", {
        snapshot: this.#safeClone(snapshot)
      });

      return this.#safeClone(snapshot);
    });
  }

  async restoreSnapshot(snapshotId, context = {}) {
    return this.#runExclusive(async () => {
      this.#ensureInitialized();

      const snapshot = this.snapshotRegistry.get(snapshotId);
      if (!snapshot) {
        throw new Error(`Governance snapshot not found: ${snapshotId}`);
      }

      this.registry.clear();
      this.versionRegistry.clear();
      this.domainRegistry.clear();
      this.policyRegistry.clear();
      this.ruleRegistry.clear();

      for (const record of snapshot.registry) {
        const restored = {
          ...this.#safeClone(record),
          restoredAt: this.#now(),
          restoredBy: context.actor || context.userId || "system"
        };

        this.registry.set(restored.id, restored);
        this.#indexRecord(restored);
        this.#registerVersion(restored, "restored");
      }

      this.statistics.recordsTotal = this.registry.size;
      this.statistics.snapshotsRestored += 1;

      this.#audit("governance.snapshot.restored", {
        snapshotId,
        context: this.#normalizeContext(context)
      });

      this.#emit("knowledge.governance.snapshot.restored", {
        snapshotId,
        records: this.registry.size
      });

      return this.getStatus();
    });
  }

  exportGovernance(format = "json") {
    const payload = {
      exportedAt: this.#now(),
      manager: this.config.managerName,
      version: this.config.version,
      records: Array.from(this.registry.values()),
      statistics: this.getStatistics()
    };

    if (format === "object") {
      return this.#safeClone(payload);
    }

    if (format === "json") {
      return JSON.stringify(payload, null, 2);
    }

    throw new Error(`Unsupported export format: ${format}`);
  }

  async importGovernance(payload, context = {}) {
    return this.#runExclusive(async () => {
      this.#ensureInitialized();

      const parsed =
        typeof payload === "string" ? JSON.parse(payload) : this.#safeClone(payload);

      if (!parsed || !Array.isArray(parsed.records)) {
        throw new Error("Invalid governance import payload");
      }

      let imported = 0;

      for (const record of parsed.records) {
        const normalized = this.#normalizeGovernanceRecord(record, context);
        this.#validateGovernanceRecord(normalized);

        const existing = this.registry.get(normalized.id);
        if (existing) {
          this.#deindexRecord(existing);
        }

        this.registry.set(normalized.id, normalized);
        this.#indexRecord(normalized);
        this.#registerVersion(normalized, existing ? "import.updated" : "import.created");

        imported += 1;
      }

      this.statistics.recordsImported += imported;
      this.statistics.recordsTotal = this.registry.size;

      this.#audit("governance.import.completed", {
        imported,
        context: this.#normalizeContext(context)
      });

      this.#emit("knowledge.governance.import.completed", {
        imported
      });

      return {
        imported,
        recordsTotal: this.registry.size
      };
    });
  }

  getVersions(recordId) {
    return this.#safeClone(this.versionRegistry.get(recordId) || []);
  }

  getAuditTrail(filter = {}) {
    return this.auditTrail
      .filter((entry) => this.#matchesFilter(entry, filter))
      .map((entry) => this.#safeClone(entry));
  }

  getStatistics() {
    return this.#safeClone({
      ...this.statistics,
      recordsTotal: this.registry.size,
      domainsTotal: this.domainRegistry.size,
      policiesTotal: this.policyRegistry.size,
      rulesTotal: this.ruleRegistry.size,
      snapshotsTotal: this.snapshotRegistry.size,
      auditEntriesTotal: this.auditTrail.length
    });
  }

  getSDK() {
    return Object.freeze({
      register: this.registerGovernanceRecord.bind(this),
      update: this.updateGovernanceRecord.bind(this),
      remove: this.removeGovernanceRecord.bind(this),
      get: this.getGovernanceRecord.bind(this),
      list: this.listGovernanceRecords.bind(this),
      search: this.searchGovernanceRecords.bind(this),
      query: this.queryGovernanceRecords.bind(this),
      validate: this.validateGovernanceRecord.bind(this),
      snapshot: this.createSnapshot.bind(this),
      restore: this.restoreSnapshot.bind(this),
      export: this.exportGovernance.bind(this),
      import: this.importGovernance.bind(this),
      versions: this.getVersions.bind(this),
      audit: this.getAuditTrail.bind(this),
      statistics: this.getStatistics.bind(this),
      status: this.getStatus.bind(this)
    });
  }

  #normalizeGovernanceRecord(input, context) {
    if (!input || typeof input !== "object") {
      throw new Error("Governance record must be an object");
    }

    const now = this.#now();
    const id = input.id || this.idGenerator();
    const tenantId = input.tenantId || this.#resolveTenant(context);

    return {
      id,
      key: input.key || id,
      name: input.name || input.key || id,
      description: input.description || "",
      tenantId,
      domain: input.domain || "general",
      status: input.status || this.config.defaultStatus,
      type: input.type || "knowledge_governance_record",

      scope: {
        name: input.scope?.name || "global",
        boundaries: Array.isArray(input.scope?.boundaries)
          ? input.scope.boundaries
          : [],
        exclusions: Array.isArray(input.scope?.exclusions)
          ? input.scope.exclusions
          : []
      },

      context: {
        execution: this.executionContextProvider(),
        decision: input.context?.decision || {},
        operational: input.context?.operational || {},
        custom: input.context?.custom || {}
      },

      owner: {
        id: input.owner?.id || "system",
        name: input.owner?.name || input.owner?.id || "System",
        role: input.owner?.role || "governance_owner"
      },

      responsibilities: Array.isArray(input.responsibilities)
        ? input.responsibilities
        : [],

      delegation: {
        enabled: Boolean(input.delegation?.enabled),
        delegates: Array.isArray(input.delegation?.delegates)
          ? input.delegation.delegates
          : []
      },

      policies: Array.isArray(input.policies) ? input.policies : [],
      rules: Array.isArray(input.rules) ? input.rules : [],

      approval: {
        required: Boolean(input.approval?.required),
        approvedBy: input.approval?.approvedBy || null,
        approvedAt: input.approval?.approvedAt || null,
        metadata: input.approval?.metadata || {}
      },

      review: {
        required: Boolean(input.review?.required),
        frequency: input.review?.frequency || null,
        lastReviewedAt: input.review?.lastReviewedAt || null,
        nextReviewAt: input.review?.nextReviewAt || null,
        reviewedBy: input.review?.reviewedBy || null,
        metadata: input.review?.metadata || {}
      },

      controls: Array.isArray(input.controls) ? input.controls : [],
      risks: Array.isArray(input.risks) ? input.risks : [],

      complianceHooks: Array.isArray(input.complianceHooks)
        ? input.complianceHooks
        : [],

      auditHooks: Array.isArray(input.auditHooks) ? input.auditHooks : [],

      monitoring: {
        enabled: Boolean(input.monitoring?.enabled),
        indicators: Array.isArray(input.monitoring?.indicators)
          ? input.monitoring.indicators
          : [],
        metadata: input.monitoring?.metadata || {}
      },

      lifecycle: {
        stage: input.lifecycle?.stage || "created",
        changedAt: input.lifecycle?.changedAt || now,
        changedBy: input.lifecycle?.changedBy || context.actor || "system",
        context: input.lifecycle?.context || this.#normalizeContext(context)
      },

      version: Number.isInteger(input.version) ? input.version : 1,
      metadata: input.metadata || {},
      tags: Array.isArray(input.tags) ? input.tags : [],

      createdAt: input.createdAt || now,
      createdBy: input.createdBy || context.actor || context.userId || "system",
      updatedAt: now,
      updatedBy: context.actor || context.userId || "system"
    };
  }

  #mergeGovernanceRecord(existing, patch, context) {
    const merged = {
      ...existing,
      ...patch,
      scope: { ...existing.scope, ...(patch.scope || {}) },
      context: { ...existing.context, ...(patch.context || {}) },
      owner: { ...existing.owner, ...(patch.owner || {}) },
      delegation: { ...existing.delegation, ...(patch.delegation || {}) },
      approval: { ...existing.approval, ...(patch.approval || {}) },
      review: { ...existing.review, ...(patch.review || {}) },
      monitoring: { ...existing.monitoring, ...(patch.monitoring || {}) },
      lifecycle: { ...existing.lifecycle, ...(patch.lifecycle || {}) },
      metadata: { ...existing.metadata, ...(patch.metadata || {}) },
      version: existing.version + 1,
      updatedAt: this.#now(),
      updatedBy: context.actor || context.userId || "system"
    };

    return this.#normalizeGovernanceRecord(merged, context);
  }

  #validateGovernanceRecord(record) {
    const errors = [];

    if (!record.id) errors.push("id is required");
    if (!record.key) errors.push("key is required");
    if (!record.tenantId) errors.push("tenantId is required");
    if (!record.domain) errors.push("domain is required");
    if (!record.owner?.id) errors.push("owner.id is required");

    if (!this.config.allowedStatuses.includes(record.status)) {
      errors.push(`invalid status: ${record.status}`);
    }

    if (
      this.config.enableLifecycleValidation &&
      !this.config.allowedLifecycleStages.includes(record.lifecycle?.stage)
    ) {
      errors.push(`invalid lifecycle stage: ${record.lifecycle?.stage}`);
    }

    if (errors.length > 0) {
      throw new Error(`Governance validation failed: ${errors.join("; ")}`);
    }
  }

  #indexRecord(record) {
    this.#addToIndex(this.domainRegistry, record.domain, record.id);

    for (const policy of record.policies) {
      this.#addToIndex(this.policyRegistry, policy.key || policy.id || policy, record.id);
    }

    for (const rule of record.rules) {
      this.#addToIndex(this.ruleRegistry, rule.key || rule.id || rule, record.id);
    }
  }

  #deindexRecord(record) {
    this.#removeFromIndex(this.domainRegistry, record.domain, record.id);

    for (const policy of record.policies) {
      this.#removeFromIndex(
        this.policyRegistry,
        policy.key || policy.id || policy,
        record.id
      );
    }

    for (const rule of record.rules) {
      this.#removeFromIndex(
        this.ruleRegistry,
        rule.key || rule.id || rule,
        record.id
      );
    }
  }

  #registerVersion(record, reason) {
    const versions = this.versionRegistry.get(record.id) || [];

    versions.push({
      version: record.version,
      reason,
      createdAt: this.#now(),
      record: this.#safeClone(record)
    });

    this.versionRegistry.set(record.id, versions);
  }

  #addToIndex(index, key, recordId) {
    const normalizedKey = String(key || "undefined");
    const set = index.get(normalizedKey) || new Set();
    set.add(recordId);
    index.set(normalizedKey, set);
  }

  #removeFromIndex(index, key, recordId) {
    const normalizedKey = String(key || "undefined");
    const set = index.get(normalizedKey);

    if (!set) return;

    set.delete(recordId);

    if (set.size === 0) {
      index.delete(normalizedKey);
    }
  }

  #matchesFilter(item, filter = {}) {
    return Object.entries(filter).every(([key, value]) => {
      if (key === "query" || key === "orderBy" || key === "limit" || key === "offset") {
        return true;
      }

      const current = this.#getPath(item, key);

      if (Array.isArray(value)) {
        return value.includes(current);
      }

      return current === value;
    });
  }

  #sortResults(results, orderBy) {
    if (!orderBy) return results;

    const direction = orderBy.startsWith("-") ? -1 : 1;
    const key = orderBy.replace(/^-/, "");

    return [...results].sort((a, b) => {
      const av = this.#getPath(a, key);
      const bv = this.#getPath(b, key);

      if (av === bv) return 0;
      return av > bv ? direction : -direction;
    });
  }

  #getPath(object, path) {
    return String(path)
      .split(".")
      .reduce((current, key) => current?.[key], object);
  }

  #audit(action, payload = {}) {
    const entry = {
      id: this.idGenerator(),
      action,
      payload: this.#safeClone(payload),
      timestamp: this.#now()
    };

    this.auditTrail.push(entry);

    if (this.auditTrail.length > this.config.maxAuditEntries) {
      this.auditTrail.splice(
        0,
        this.auditTrail.length - this.config.maxAuditEntries
      );
    }

    this.statistics.auditEvents += 1;
  }

  #emit(eventName, payload) {
    if (!this.eventBus) return;

    if (typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, payload);
      return;
    }

    if (typeof this.eventBus.publish === "function") {
      this.eventBus.publish(eventName, payload);
    }
  }

  #trimSnapshots() {
    const snapshots = Array.from(this.snapshotRegistry.entries());

    if (snapshots.length <= this.config.maxSnapshots) return;

    snapshots
      .sort((a, b) => new Date(a[1].createdAt) - new Date(b[1].createdAt))
      .slice(0, snapshots.length - this.config.maxSnapshots)
      .forEach(([snapshotId]) => this.snapshotRegistry.delete(snapshotId));
  }

  #createEmptyStatistics() {
    return {
      recordsTotal: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsRemoved: 0,
      recordsImported: 0,
      snapshotsCreated: 0,
      snapshotsRestored: 0,
      auditEvents: 0
    };
  }

  #normalizeContext(context = {}) {
    return {
      tenantId: this.#resolveTenant(context),
      actor: context.actor || context.userId || "system",
      correlationId: context.correlationId || null,
      executionId: context.executionId || null,
      decisionContextId: context.decisionContextId || null,
      source: context.source || this.config.managerName
    };
  }

  #resolveTenant(context = {}) {
    return context.tenantId || this.tenantResolver(context) || this.config.defaultTenantId;
  }

  #ensureInitialized() {
    if (!this.initialized) {
      throw new Error("AIKnowledgeGovernanceManager is not initialized");
    }
  }

  #now() {
    return this.clock().toISOString();
  }

  #safeClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #runExclusive(operation) {
    const run = this.operationQueue.then(operation, operation);
    this.operationQueue = run.catch(() => undefined);
    return run;
  }
}

export default AIKnowledgeGovernanceManager;