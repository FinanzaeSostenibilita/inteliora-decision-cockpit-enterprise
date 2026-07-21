/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer - AIKnowledgeDeploymentManager
 *
 * Centralized manager for Knowledge Deployment Metadata.
 * This component does not execute deployments, rollbacks, AI calls,
 * retrieval, inference, embeddings, RAG, provider calls, or environment changes.
 */

class AIKnowledgeDeploymentManager {
  static DEFAULT_STATUSES = Object.freeze({
    DRAFT: "draft",
    PLANNED: "planned",
    APPROVED: "approved",
    SCHEDULED: "scheduled",
    READY: "ready",
    DEPLOYMENT_METADATA_LOCKED: "deployment_metadata_locked",
    COMPLETED_METADATA: "completed_metadata",
    CANCELLED: "cancelled",
    ARCHIVED: "archived"
  });

  static DEFAULT_SEVERITIES = Object.freeze({
    LOW: "low",
    MEDIUM: "medium",
    HIGH: "high",
    CRITICAL: "critical"
  });

  constructor({
    tenantId = "default",
    clock = () => new Date(),
    eventBus = null,
    auditLogger = null,
    governanceHooks = [],
    complianceHooks = [],
    securityHooks = [],
    privacyHooks = [],
    idGenerator = null,
    config = {}
  } = {}) {
    this.tenantId = tenantId;
    this.clock = clock;
    this.eventBus = eventBus;
    this.auditLogger = auditLogger;
    this.governanceHooks = governanceHooks;
    this.complianceHooks = complianceHooks;
    this.securityHooks = securityHooks;
    this.privacyHooks = privacyHooks;
    this.idGenerator = idGenerator || this.#defaultIdGenerator;

    this.config = Object.freeze({
      maxHistoryEntries: config.maxHistoryEntries ?? 500,
      strictValidation: config.strictValidation ?? true,
      allowStatusRegression: config.allowStatusRegression ?? false,
      defaultDomain: config.defaultDomain ?? "knowledge-layer",
      defaultCategory: config.defaultCategory ?? "metadata-deployment",
      defaultStrategy: config.defaultStrategy ?? "metadata-only",
      schemaVersion: config.schemaVersion ?? "1.0.0"
    });

    this.deployments = new Map();
    this.indexes = {
      byStatus: new Map(),
      byDomain: new Map(),
      byCategory: new Map(),
      byEnvironment: new Map(),
      byOwner: new Map(),
      byVersion: new Map(),
      byTarget: new Map()
    };

    this.timeline = [];
    this.metrics = {
      created: 0,
      updated: 0,
      archived: 0,
      cancelled: 0,
      validationFailures: 0,
      queries: 0
    };
  }

  registerDeployment(metadata = {}, context = {}) {
    const now = this.#timestamp();
    const deploymentId = metadata.id || this.idGenerator("deployment");

    if (this.deployments.has(deploymentId)) {
      throw new Error(`Deployment metadata already exists: ${deploymentId}`);
    }

    const normalized = this.#normalizeDeployment({
      ...metadata,
      id: deploymentId,
      tenantId: metadata.tenantId || context.tenantId || this.tenantId,
      status: metadata.status || AIKnowledgeDeploymentManager.DEFAULT_STATUSES.DRAFT,
      createdAt: now,
      updatedAt: now,
      schemaVersion: this.config.schemaVersion
    });

    this.#validateDeployment(normalized);
    this.#runHooks("register", normalized, context);

    this.deployments.set(deploymentId, normalized);
    this.#reindex(normalized);

    this.metrics.created += 1;
    this.#recordTimeline("deployment.registered", deploymentId, normalized, context);
    this.#emit("knowledge.deployment.metadata.registered", normalized, context);

    return this.#clone(normalized);
  }

  updateDeployment(deploymentId, patch = {}, context = {}) {
    const current = this.#getRequired(deploymentId);
    const now = this.#timestamp();

    const updated = this.#normalizeDeployment({
      ...current,
      ...patch,
      id: current.id,
      tenantId: current.tenantId,
      createdAt: current.createdAt,
      updatedAt: now,
      history: this.#appendHistory(current, {
        type: "metadata.updated",
        at: now,
        actor: context.actor || "system",
        patch: this.#sanitizePatch(patch)
      })
    });

    this.#validateStatusTransition(current.status, updated.status);
    this.#validateDeployment(updated);
    this.#runHooks("update", updated, context);

    this.#removeFromIndexes(current);
    this.deployments.set(deploymentId, updated);
    this.#reindex(updated);

    this.metrics.updated += 1;
    this.#recordTimeline("deployment.updated", deploymentId, updated, context);
    this.#emit("knowledge.deployment.metadata.updated", updated, context);

    return this.#clone(updated);
  }

  setStatus(deploymentId, status, context = {}) {
    return this.updateDeployment(
      deploymentId,
      {
        status,
        lifecycle: {
          ...this.#getRequired(deploymentId).lifecycle,
          lastStatusChangeAt: this.#timestamp(),
          lastStatusChangedBy: context.actor || "system"
        }
      },
      context
    );
  }

  lockDeploymentMetadata(deploymentId, context = {}) {
    return this.setStatus(
      deploymentId,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.DEPLOYMENT_METADATA_LOCKED,
      context
    );
  }

  approveDeploymentMetadata(deploymentId, approval = {}, context = {}) {
    const current = this.#getRequired(deploymentId);

    return this.updateDeployment(
      deploymentId,
      {
        status: AIKnowledgeDeploymentManager.DEFAULT_STATUSES.APPROVED,
        approval: {
          ...current.approval,
          approved: true,
          approver: approval.approver || context.actor || "system",
          approvedAt: this.#timestamp(),
          approvalRef: approval.approvalRef || null,
          notes: approval.notes || null
        }
      },
      context
    );
  }

  cancelDeploymentMetadata(deploymentId, reason, context = {}) {
    if (!reason) {
      throw new Error("Cancellation reason is required.");
    }

    const cancelled = this.updateDeployment(
      deploymentId,
      {
        status: AIKnowledgeDeploymentManager.DEFAULT_STATUSES.CANCELLED,
        lifecycle: {
          ...this.#getRequired(deploymentId).lifecycle,
          cancelledAt: this.#timestamp(),
          cancellationReason: reason
        }
      },
      context
    );

    this.metrics.cancelled += 1;
    return cancelled;
  }

  archiveDeploymentMetadata(deploymentId, context = {}) {
    const archived = this.updateDeployment(
      deploymentId,
      {
        status: AIKnowledgeDeploymentManager.DEFAULT_STATUSES.ARCHIVED,
        lifecycle: {
          ...this.#getRequired(deploymentId).lifecycle,
          archivedAt: this.#timestamp()
        }
      },
      context
    );

    this.metrics.archived += 1;
    return archived;
  }

  getDeployment(deploymentId) {
    return this.#clone(this.#getRequired(deploymentId));
  }

  hasDeployment(deploymentId) {
    return this.deployments.has(deploymentId);
  }

  listDeployments(filter = {}) {
    this.metrics.queries += 1;

    const results = [...this.deployments.values()].filter((item) =>
      this.#matchesFilter(item, filter)
    );

    return this.#sortResults(results, filter.sortBy, filter.sortDirection).map((item) =>
      this.#clone(item)
    );
  }

  queryDeployments(query = {}) {
    return this.listDeployments(query);
  }

  searchDeployments(term, options = {}) {
    if (!term || typeof term !== "string") {
      return [];
    }

    const needle = term.toLowerCase();

    return this.listDeployments(options).filter((deployment) => {
      const searchable = [
        deployment.id,
        deployment.name,
        deployment.description,
        deployment.domain,
        deployment.category,
        deployment.type,
        deployment.scope,
        deployment.status,
        deployment.strategy?.name,
        deployment.version?.targetVersion,
        ...(deployment.tags || [])
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(needle);
    });
  }

  validateDeploymentMetadata(deploymentId) {
    const deployment = this.#getRequired(deploymentId);
    this.#validateDeployment(deployment);

    return {
      valid: true,
      deploymentId,
      checkedAt: this.#timestamp(),
      schemaVersion: deployment.schemaVersion
    };
  }

  getDeploymentInventory() {
    return {
      tenantId: this.tenantId,
      generatedAt: this.#timestamp(),
      total: this.deployments.size,
      deployments: [...this.deployments.values()].map((item) => ({
        id: item.id,
        name: item.name,
        status: item.status,
        domain: item.domain,
        category: item.category,
        environment: item.environment?.name,
        targetVersion: item.version?.targetVersion,
        owner: item.ownership?.owner
      }))
    };
  }

  getDeploymentCatalog() {
    return {
      tenantId: this.tenantId,
      schemaVersion: this.config.schemaVersion,
      generatedAt: this.#timestamp(),
      domains: this.#indexSummary(this.indexes.byDomain),
      categories: this.#indexSummary(this.indexes.byCategory),
      environments: this.#indexSummary(this.indexes.byEnvironment),
      statuses: this.#indexSummary(this.indexes.byStatus),
      versions: this.#indexSummary(this.indexes.byVersion)
    };
  }

  getDeploymentStatistics() {
    return {
      tenantId: this.tenantId,
      generatedAt: this.#timestamp(),
      total: this.deployments.size,
      metrics: { ...this.metrics },
      byStatus: this.#indexSummary(this.indexes.byStatus),
      byDomain: this.#indexSummary(this.indexes.byDomain),
      byCategory: this.#indexSummary(this.indexes.byCategory),
      byEnvironment: this.#indexSummary(this.indexes.byEnvironment),
      byOwner: this.#indexSummary(this.indexes.byOwner)
    };
  }

  getDeploymentTimeline(filter = {}) {
    return this.timeline
      .filter((entry) => {
        if (filter.deploymentId && entry.deploymentId !== filter.deploymentId) return false;
        if (filter.type && entry.type !== filter.type) return false;
        if (filter.after && entry.at < filter.after) return false;
        if (filter.before && entry.at > filter.before) return false;
        return true;
      })
      .map((entry) => this.#clone(entry));
  }

  getDeploymentReport(filter = {}) {
    const deployments = this.listDeployments(filter);

    return {
      tenantId: this.tenantId,
      generatedAt: this.#timestamp(),
      filter: this.#clone(filter),
      count: deployments.length,
      statistics: this.getDeploymentStatistics(),
      deployments
    };
  }

  serializeDeployment(deploymentId) {
    return JSON.stringify(this.getDeployment(deploymentId));
  }

  serializeRegistry() {
    return JSON.stringify({
      tenantId: this.tenantId,
      schemaVersion: this.config.schemaVersion,
      exportedAt: this.#timestamp(),
      deployments: [...this.deployments.values()]
    });
  }

  importRegistry(serialized, context = {}) {
    const payload = typeof serialized === "string" ? JSON.parse(serialized) : serialized;

    if (!payload || !Array.isArray(payload.deployments)) {
      throw new Error("Invalid deployment registry payload.");
    }

    const imported = [];

    for (const deployment of payload.deployments) {
      if (this.deployments.has(deployment.id)) {
        imported.push(this.updateDeployment(deployment.id, deployment, context));
      } else {
        imported.push(this.registerDeployment(deployment, context));
      }
    }

    return imported;
  }

  createSDK() {
    return Object.freeze({
      register: this.registerDeployment.bind(this),
      update: this.updateDeployment.bind(this),
      get: this.getDeployment.bind(this),
      list: this.listDeployments.bind(this),
      query: this.queryDeployments.bind(this),
      search: this.searchDeployments.bind(this),
      validate: this.validateDeploymentMetadata.bind(this),
      inventory: this.getDeploymentInventory.bind(this),
      catalog: this.getDeploymentCatalog.bind(this),
      statistics: this.getDeploymentStatistics.bind(this),
      report: this.getDeploymentReport.bind(this),
      timeline: this.getDeploymentTimeline.bind(this),
      serializeDeployment: this.serializeDeployment.bind(this),
      serializeRegistry: this.serializeRegistry.bind(this)
    });
  }

  #normalizeDeployment(input) {
    return Object.freeze({
      id: input.id,
      tenantId: input.tenantId,
      schemaVersion: input.schemaVersion,
      name: input.name || input.id,
      description: input.description || "",
      domain: input.domain || this.config.defaultDomain,
      category: input.category || this.config.defaultCategory,
      classification: input.classification || "internal",
      taxonomy: Object.freeze(input.taxonomy || {}),
      type: input.type || "knowledge-metadata-deployment",
      scope: input.scope || "knowledge-layer",
      context: Object.freeze(input.context || {}),
      status: input.status,
      lifecycle: Object.freeze(input.lifecycle || {}),
      workflow: Object.freeze(input.workflow || {}),
      scheduling: Object.freeze(input.scheduling || {}),
      windows: Object.freeze(input.windows || {}),
      freeze: Object.freeze(input.freeze || {}),
      calendar: Object.freeze(input.calendar || {}),
      ownership: Object.freeze(input.ownership || {}),
      assignment: Object.freeze(input.assignment || {}),
      approval: Object.freeze(input.approval || {}),
      review: Object.freeze(input.review || {}),
      validation: Object.freeze(input.validation || {}),
      verification: Object.freeze(input.verification || {}),
      integrity: Object.freeze(input.integrity || {}),
      consistency: Object.freeze(input.consistency || {}),
      compatibility: Object.freeze(input.compatibility || {}),
      impact: Object.freeze(input.impact || {}),
      risk: Object.freeze(input.risk || {}),
      dependencies: Object.freeze(input.dependencies || []),
      relationships: Object.freeze(input.relationships || []),
      source: Object.freeze(input.source || {}),
      target: Object.freeze(input.target || {}),
      environment: Object.freeze(input.environment || {}),
      strategy: Object.freeze(input.strategy || { name: this.config.defaultStrategy }),
      version: Object.freeze(input.version || {}),
      sessions: Object.freeze(input.sessions || []),
      ordering: Object.freeze(input.ordering || {}),
      serialization: Object.freeze(input.serialization || {}),
      packages: Object.freeze(input.packages || []),
      artifacts: Object.freeze(input.artifacts || []),
      monitoring: Object.freeze(input.monitoring || {}),
      audit: Object.freeze(input.audit || {}),
      metrics: Object.freeze(input.metrics || {}),
      trends: Object.freeze(input.trends || {}),
      policies: Object.freeze(input.policies || []),
      rules: Object.freeze(input.rules || []),
      tags: Object.freeze(input.tags || []),
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
      history: Object.freeze(input.history || [])
    });
  }

  #validateDeployment(deployment) {
    const required = ["id", "tenantId", "name", "domain", "category", "type", "scope", "status"];

    for (const field of required) {
      if (!deployment[field]) {
        this.metrics.validationFailures += 1;
        throw new Error(`Deployment metadata validation failed: missing ${field}.`);
      }
    }

    if (!Object.values(AIKnowledgeDeploymentManager.DEFAULT_STATUSES).includes(deployment.status)) {
      this.metrics.validationFailures += 1;
      throw new Error(`Invalid deployment metadata status: ${deployment.status}`);
    }

    if (deployment.version?.targetVersion && typeof deployment.version.targetVersion !== "string") {
      this.metrics.validationFailures += 1;
      throw new Error("Deployment target version must be a string.");
    }

    if (deployment.dependencies && !Array.isArray(deployment.dependencies)) {
      this.metrics.validationFailures += 1;
      throw new Error("Deployment dependencies metadata must be an array.");
    }

    if (deployment.artifacts && !Array.isArray(deployment.artifacts)) {
      this.metrics.validationFailures += 1;
      throw new Error("Deployment artifacts metadata must be an array.");
    }

    if (deployment.packages && !Array.isArray(deployment.packages)) {
      this.metrics.validationFailures += 1;
      throw new Error("Deployment packages metadata must be an array.");
    }

    return true;
  }

  #validateStatusTransition(from, to) {
    if (from === to) return true;
    if (this.config.allowStatusRegression) return true;

    const order = [
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.DRAFT,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.PLANNED,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.APPROVED,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.SCHEDULED,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.READY,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.DEPLOYMENT_METADATA_LOCKED,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.COMPLETED_METADATA,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.ARCHIVED
    ];

    const terminal = [
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.CANCELLED,
      AIKnowledgeDeploymentManager.DEFAULT_STATUSES.ARCHIVED
    ];

    if (terminal.includes(from)) {
      throw new Error(`Cannot transition deployment metadata from terminal status: ${from}`);
    }

    if (to === AIKnowledgeDeploymentManager.DEFAULT_STATUSES.CANCELLED) {
      return true;
    }

    if (order.indexOf(to) < order.indexOf(from)) {
      throw new Error(`Invalid deployment metadata status regression: ${from} -> ${to}`);
    }

    return true;
  }

  #matchesFilter(item, filter) {
    const checks = {
      id: item.id,
      tenantId: item.tenantId,
      status: item.status,
      domain: item.domain,
      category: item.category,
      type: item.type,
      scope: item.scope,
      owner: item.ownership?.owner,
      environment: item.environment?.name,
      target: item.target?.name,
      targetVersion: item.version?.targetVersion
    };

    for (const [key, value] of Object.entries(checks)) {
      if (filter[key] && value !== filter[key]) return false;
    }

    if (filter.tags?.length) {
      const tags = new Set(item.tags || []);
      if (!filter.tags.every((tag) => tags.has(tag))) return false;
    }

    return true;
  }

  #sortResults(results, sortBy = "updatedAt", direction = "desc") {
    const multiplier = direction === "asc" ? 1 : -1;

    return [...results].sort((a, b) => {
      const left = this.#readPath(a, sortBy);
      const right = this.#readPath(b, sortBy);

      if (left === right) return 0;
      return left > right ? multiplier : -multiplier;
    });
  }

  #readPath(object, path) {
    return String(path)
      .split(".")
      .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), object);
  }

  #appendHistory(current, entry) {
    return [...(current.history || []), entry].slice(-this.config.maxHistoryEntries);
  }

  #sanitizePatch(patch) {
    const sanitized = { ...patch };
    delete sanitized.history;
    return sanitized;
  }

  #runHooks(action, deployment, context) {
    const groups = [
      ...this.governanceHooks,
      ...this.complianceHooks,
      ...this.securityHooks,
      ...this.privacyHooks
    ];

    for (const hook of groups) {
      if (typeof hook === "function") {
        hook({ action, deployment: this.#clone(deployment), context: this.#clone(context) });
      }
    }
  }

  #recordTimeline(type, deploymentId, deployment, context) {
    const entry = Object.freeze({
      id: this.idGenerator("timeline"),
      type,
      deploymentId,
      tenantId: deployment.tenantId,
      at: this.#timestamp(),
      actor: context.actor || "system",
      status: deployment.status,
      version: deployment.version?.targetVersion || null
    });

    this.timeline.push(entry);

    if (this.auditLogger && typeof this.auditLogger.log === "function") {
      this.auditLogger.log(entry);
    }
  }

  #emit(eventName, deployment, context) {
    const payload = {
      eventName,
      tenantId: deployment.tenantId,
      deploymentId: deployment.id,
      at: this.#timestamp(),
      metadata: this.#clone(deployment),
      context: this.#clone(context)
    };

    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }
  }

  #reindex(deployment) {
    this.#addIndex(this.indexes.byStatus, deployment.status, deployment.id);
    this.#addIndex(this.indexes.byDomain, deployment.domain, deployment.id);
    this.#addIndex(this.indexes.byCategory, deployment.category, deployment.id);
    this.#addIndex(this.indexes.byEnvironment, deployment.environment?.name, deployment.id);
    this.#addIndex(this.indexes.byOwner, deployment.ownership?.owner, deployment.id);
    this.#addIndex(this.indexes.byVersion, deployment.version?.targetVersion, deployment.id);
    this.#addIndex(this.indexes.byTarget, deployment.target?.name, deployment.id);
  }

  #removeFromIndexes(deployment) {
    for (const index of Object.values(this.indexes)) {
      for (const [key, values] of index.entries()) {
        values.delete(deployment.id);
        if (values.size === 0) index.delete(key);
      }
    }
  }

  #addIndex(index, key, id) {
    if (!key) return;
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(id);
  }

  #indexSummary(index) {
    return [...index.entries()].reduce((acc, [key, values]) => {
      acc[key] = values.size;
      return acc;
    }, {});
  }

  #getRequired(deploymentId) {
    const deployment = this.deployments.get(deploymentId);

    if (!deployment) {
      throw new Error(`Deployment metadata not found: ${deploymentId}`);
    }

    return deployment;
  }

  #timestamp() {
    return this.clock().toISOString();
  }

  #defaultIdGenerator(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }
}

export default AIKnowledgeDeploymentManager;
export { AIKnowledgeDeploymentManager };