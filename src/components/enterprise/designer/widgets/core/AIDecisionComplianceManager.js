/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIDecisionComplianceManager.js
 *
 * Role:
 * Enterprise Compliance Repository for the AI Decision Layer.
 *
 * This manager stores, catalogs, versions, serializes and exposes compliance
 * metadata only. It does not execute compliance checks, validate decisions,
 * approve decisions, block decisions, audit decisions, apply policies or
 * calculate scores.
 */

class AIDecisionComplianceManager {
  constructor(options = {}) {
    this.managerId = options.managerId || "ai-decision-compliance-manager";
    this.name = "AIDecisionComplianceManager";
    this.version = options.version || "2.0.0";
    this.environment = options.environment || "enterprise";

    this.tenantId = options.tenantId || "default";
    this.executionContext = Object.freeze({
      tenantId: this.tenantId,
      environment: this.environment,
      createdAt: new Date().toISOString(),
      metadataDriven: true,
      decisionExecution: false,
      complianceExecution: false,
    });

    this.registries = {
      enterpriseCompliance: new Map(),
      decisionCompliance: new Map(),
      repositories: new Map(),
      catalogs: new Map(),
      frameworks: new Map(),
      models: new Map(),
      domains: new Map(),
      scopes: new Map(),
      standards: new Map(),
      regulations: new Map(),
      controls: new Map(),
      requirements: new Map(),
      obligations: new Map(),
      policyReferences: new Map(),
      ruleMetadata: new Map(),
      classifications: new Map(),
      categories: new Map(),
      labels: new Map(),
      tags: new Map(),
      ownership: new Map(),
      responsibilities: new Map(),
      authorities: new Map(),
      roles: new Map(),
      committees: new Map(),
      lifecycle: new Map(),
      versions: new Map(),
      statuses: new Map(),
      activation: new Map(),
      deactivation: new Map(),
      dependencies: new Map(),
      relationships: new Map(),
      templates: new Map(),
      packages: new Map(),
      bundles: new Map(),
      observability: new Map(),
      logging: new Map(),
      monitoring: new Map(),
      metrics: new Map(),
      telemetry: new Map(),
    };

    this.indexes = {
      byTenant: new Map(),
      byType: new Map(),
      byStatus: new Map(),
      byDomain: new Map(),
      byOwner: new Map(),
      byVersion: new Map(),
      byTag: new Map(),
      byLabel: new Map(),
      byRegulation: new Map(),
      byStandard: new Map(),
    };

    this.events = [];
    this.sequence = 0;

    Object.seal(this);
  }

  createComplianceItem(type, id, metadata = {}) {
    this.#assertRegistry(type);
    this.#assertId(id);

    const now = new Date().toISOString();

    const item = Object.freeze({
      id,
      type,
      tenantId: metadata.tenantId || this.tenantId,
      name: metadata.name || id,
      description: metadata.description || "",
      status: metadata.status || "draft",
      version: metadata.version || "1.0.0",
      domain: metadata.domain || "general",
      scope: metadata.scope || "enterprise",
      owner: metadata.owner || "unassigned",
      labels: Array.isArray(metadata.labels) ? [...metadata.labels] : [],
      tags: Array.isArray(metadata.tags) ? [...metadata.tags] : [],
      standards: Array.isArray(metadata.standards) ? [...metadata.standards] : [],
      regulations: Array.isArray(metadata.regulations) ? [...metadata.regulations] : [],
      dependencies: Array.isArray(metadata.dependencies) ? [...metadata.dependencies] : [],
      relationships: Array.isArray(metadata.relationships) ? [...metadata.relationships] : [],
      attributes: Object.freeze({ ...(metadata.attributes || {}) }),
      lifecycle: Object.freeze({
        createdAt: now,
        updatedAt: now,
        activatedAt: metadata.activatedAt || null,
        deactivatedAt: metadata.deactivatedAt || null,
      }),
      observability: Object.freeze({
        loggable: metadata.loggable !== false,
        monitorable: metadata.monitorable !== false,
        metricEnabled: metadata.metricEnabled !== false,
        telemetryEnabled: metadata.telemetryEnabled !== false,
      }),
    });

    this.registries[type].set(id, item);
    this.#indexItem(item);
    this.#recordEvent("compliance.item.created", { type, id });

    return item;
  }

  updateComplianceItem(type, id, patch = {}) {
    this.#assertRegistry(type);
    this.#assertId(id);

    const current = this.getComplianceItem(type, id);
    const now = new Date().toISOString();

    const updated = Object.freeze({
      ...current,
      ...patch,
      id,
      type,
      tenantId: patch.tenantId || current.tenantId,
      labels: Array.isArray(patch.labels) ? [...patch.labels] : current.labels,
      tags: Array.isArray(patch.tags) ? [...patch.tags] : current.tags,
      standards: Array.isArray(patch.standards) ? [...patch.standards] : current.standards,
      regulations: Array.isArray(patch.regulations) ? [...patch.regulations] : current.regulations,
      dependencies: Array.isArray(patch.dependencies) ? [...patch.dependencies] : current.dependencies,
      relationships: Array.isArray(patch.relationships) ? [...patch.relationships] : current.relationships,
      attributes: Object.freeze({
        ...(current.attributes || {}),
        ...(patch.attributes || {}),
      }),
      lifecycle: Object.freeze({
        ...(current.lifecycle || {}),
        ...(patch.lifecycle || {}),
        updatedAt: now,
      }),
    });

    this.registries[type].set(id, updated);
    this.#rebuildIndexes();
    this.#recordEvent("compliance.item.updated", { type, id });

    return updated;
  }

  getComplianceItem(type, id) {
    this.#assertRegistry(type);
    this.#assertId(id);

    const item = this.registries[type].get(id);

    if (!item) {
      throw new Error(`Compliance item not found: ${type}/${id}`);
    }

    return item;
  }

  hasComplianceItem(type, id) {
    this.#assertRegistry(type);
    this.#assertId(id);

    return this.registries[type].has(id);
  }

  removeComplianceItem(type, id) {
    this.#assertRegistry(type);
    this.#assertId(id);

    const removed = this.registries[type].delete(id);

    if (removed) {
      this.#rebuildIndexes();
      this.#recordEvent("compliance.item.removed", { type, id });
    }

    return removed;
  }

  listComplianceItems(type) {
    this.#assertRegistry(type);
    return Array.from(this.registries[type].values());
  }

  searchComplianceItems(criteria = {}) {
    const allItems = Object.values(this.registries).flatMap((registry) =>
      Array.from(registry.values())
    );

    return allItems.filter((item) => {
      return Object.entries(criteria).every(([key, value]) => {
        if (value === undefined || value === null) return true;

        if (Array.isArray(item[key])) {
          return item[key].includes(value);
        }

        return item[key] === value;
      });
    });
  }

  queryComplianceItems(predicate) {
    if (typeof predicate !== "function") {
      throw new TypeError("Query predicate must be a function.");
    }

    const allItems = Object.values(this.registries).flatMap((registry) =>
      Array.from(registry.values())
    );

    return allItems.filter(predicate);
  }

  createTemplate(id, metadata = {}) {
    return this.createComplianceItem("templates", id, metadata);
  }

  createPackage(id, metadata = {}) {
    return this.createComplianceItem("packages", id, metadata);
  }

  createBundle(id, metadata = {}) {
    return this.createComplianceItem("bundles", id, metadata);
  }

  createFramework(id, metadata = {}) {
    return this.createComplianceItem("frameworks", id, metadata);
  }

  createRegulation(id, metadata = {}) {
    return this.createComplianceItem("regulations", id, metadata);
  }

  createStandard(id, metadata = {}) {
    return this.createComplianceItem("standards", id, metadata);
  }

  createControlMetadata(id, metadata = {}) {
    return this.createComplianceItem("controls", id, metadata);
  }

  createRequirementMetadata(id, metadata = {}) {
    return this.createComplianceItem("requirements", id, metadata);
  }

  createObligationMetadata(id, metadata = {}) {
    return this.createComplianceItem("obligations", id, metadata);
  }

  registerPolicyReference(id, metadata = {}) {
    return this.createComplianceItem("policyReferences", id, metadata);
  }

  registerRuleMetadata(id, metadata = {}) {
    return this.createComplianceItem("ruleMetadata", id, metadata);
  }

  setStatus(type, id, status) {
    if (typeof status !== "string" || status.trim() === "") {
      throw new TypeError("Status must be a non-empty string.");
    }

    return this.updateComplianceItem(type, id, { status });
  }

  activateMetadata(type, id, activationMetadata = {}) {
    const item = this.getComplianceItem(type, id);

    const activation = {
      activatedAt: activationMetadata.activatedAt || new Date().toISOString(),
      activatedBy: activationMetadata.activatedBy || "system",
      reason: activationMetadata.reason || "",
      metadata: activationMetadata.metadata || {},
    };

    this.registries.activation.set(`${type}:${id}`, Object.freeze(activation));

    return this.updateComplianceItem(type, id, {
      status: activationMetadata.status || item.status,
      lifecycle: {
        ...item.lifecycle,
        activatedAt: activation.activatedAt,
      },
    });
  }

  deactivateMetadata(type, id, deactivationMetadata = {}) {
    const item = this.getComplianceItem(type, id);

    const deactivation = {
      deactivatedAt:
        deactivationMetadata.deactivatedAt || new Date().toISOString(),
      deactivatedBy: deactivationMetadata.deactivatedBy || "system",
      reason: deactivationMetadata.reason || "",
      metadata: deactivationMetadata.metadata || {},
    };

    this.registries.deactivation.set(
      `${type}:${id}`,
      Object.freeze(deactivation)
    );

    return this.updateComplianceItem(type, id, {
      status: deactivationMetadata.status || item.status,
      lifecycle: {
        ...item.lifecycle,
        deactivatedAt: deactivation.deactivatedAt,
      },
    });
  }

  getIndex(indexName, key) {
    const index = this.indexes[indexName];

    if (!index) {
      throw new Error(`Unknown compliance index: ${indexName}`);
    }

    return Array.from(index.get(key) || []);
  }

  validateStructure(payload) {
    const errors = [];

    if (!payload || typeof payload !== "object") {
      errors.push("Payload must be an object.");
    }

    if (payload && !payload.registries) {
      errors.push("Payload must contain registries.");
    }

    if (payload?.registries && typeof payload.registries !== "object") {
      errors.push("Registries must be an object.");
    }

    return Object.freeze({
      valid: errors.length === 0,
      errors: Object.freeze(errors),
    });
  }

  exportState() {
    const registries = {};

    Object.entries(this.registries).forEach(([name, registry]) => {
      registries[name] = Array.from(registry.entries());
    });

    return Object.freeze({
      managerId: this.managerId,
      name: this.name,
      version: this.version,
      environment: this.environment,
      tenantId: this.tenantId,
      executionContext: this.executionContext,
      registries,
      events: [...this.events],
      exportedAt: new Date().toISOString(),
    });
  }

  importState(state) {
    const validation = this.validateStructure(state);

    if (!validation.valid) {
      throw new Error(`Invalid compliance state: ${validation.errors.join("; ")}`);
    }

    Object.entries(state.registries).forEach(([name, entries]) => {
      if (!this.registries[name]) return;

      this.registries[name].clear();

      entries.forEach(([id, item]) => {
        this.registries[name].set(id, Object.freeze({ ...item }));
      });
    });

    this.#rebuildIndexes();
    this.#recordEvent("compliance.state.imported", {
      importedAt: new Date().toISOString(),
    });

    return this.exportState();
  }

  serialize() {
    return JSON.stringify(this.exportState());
  }

  deserialize(serializedState) {
    if (typeof serializedState !== "string") {
      throw new TypeError("Serialized state must be a string.");
    }

    return this.importState(JSON.parse(serializedState));
  }

  getObservabilityMetadata() {
    return Object.freeze({
      managerId: this.managerId,
      name: this.name,
      version: this.version,
      tenantId: this.tenantId,
      eventsCount: this.events.length,
      registrySizes: Object.freeze(
        Object.fromEntries(
          Object.entries(this.registries).map(([key, registry]) => [
            key,
            registry.size,
          ])
        )
      ),
      generatedAt: new Date().toISOString(),
    });
  }

  getEvents() {
    return [...this.events];
  }

  clearEvents() {
    this.events = [];
    return true;
  }

  getSDK() {
    return Object.freeze({
      create: this.createComplianceItem.bind(this),
      update: this.updateComplianceItem.bind(this),
      get: this.getComplianceItem.bind(this),
      has: this.hasComplianceItem.bind(this),
      remove: this.removeComplianceItem.bind(this),
      list: this.listComplianceItems.bind(this),
      search: this.searchComplianceItems.bind(this),
      query: this.queryComplianceItems.bind(this),
      exportState: this.exportState.bind(this),
      importState: this.importState.bind(this),
      serialize: this.serialize.bind(this),
      deserialize: this.deserialize.bind(this),
      observability: this.getObservabilityMetadata.bind(this),
    });
  }

  #assertRegistry(type) {
    if (!this.registries[type]) {
      throw new Error(`Unknown compliance registry: ${type}`);
    }
  }

  #assertId(id) {
    if (typeof id !== "string" || id.trim() === "") {
      throw new TypeError("Compliance item id must be a non-empty string.");
    }
  }

  #indexItem(item) {
    this.#addToIndex("byTenant", item.tenantId, item.id);
    this.#addToIndex("byType", item.type, item.id);
    this.#addToIndex("byStatus", item.status, item.id);
    this.#addToIndex("byDomain", item.domain, item.id);
    this.#addToIndex("byOwner", item.owner, item.id);
    this.#addToIndex("byVersion", item.version, item.id);

    item.tags.forEach((tag) => this.#addToIndex("byTag", tag, item.id));
    item.labels.forEach((label) => this.#addToIndex("byLabel", label, item.id));
    item.regulations.forEach((regulation) =>
      this.#addToIndex("byRegulation", regulation, item.id)
    );
    item.standards.forEach((standard) =>
      this.#addToIndex("byStandard", standard, item.id)
    );
  }

  #addToIndex(indexName, key, id) {
    if (!this.indexes[indexName].has(key)) {
      this.indexes[indexName].set(key, new Set());
    }

    this.indexes[indexName].get(key).add(id);
  }

  #rebuildIndexes() {
    Object.values(this.indexes).forEach((index) => index.clear());

    Object.values(this.registries).forEach((registry) => {
      registry.forEach((item) => {
        if (item && item.id && item.type) {
          this.#indexItem(item);
        }
      });
    });
  }

  #recordEvent(eventType, payload = {}) {
    this.sequence += 1;

    this.events.push(
      Object.freeze({
        sequence: this.sequence,
        eventType,
        managerId: this.managerId,
        tenantId: this.tenantId,
        payload: Object.freeze({ ...payload }),
        createdAt: new Date().toISOString(),
      })
    );
  }
}

export default AIDecisionComplianceManager;
export { AIDecisionComplianceManager };