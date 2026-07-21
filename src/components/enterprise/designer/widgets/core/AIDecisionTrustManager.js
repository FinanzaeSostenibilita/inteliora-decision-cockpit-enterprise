/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File: AIDecisionTrustManager.js
 *
 * Enterprise Trust Metadata Repository Manager.
 * This manager does not calculate, validate, evaluate or produce trust.
 * It only manages trust metadata, catalogues, registries and structural configuration.
 */

export class AIDecisionTrustManager {
  constructor({
    tenantId = "default",
    context = {},
    clock = () => new Date(),
    idGenerator = () =>
      `trust_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
  } = {}) {
    this.tenantId = tenantId;
    this.context = Object.freeze({ ...context });
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.registry = new Map();
    this.catalog = new Map();
    this.models = new Map();
    this.domains = new Map();
    this.templates = new Map();
    this.packages = new Map();
    this.bundles = new Map();
    this.relationships = new Map();
    this.events = new Map();
    this.sessions = new Map();
    this.records = new Map();
    this.reports = new Map();

    this.metadata = Object.freeze({
      manager: "AIDecisionTrustManager",
      layer: "AI_DECISION_LAYER",
      scope: "TRUST_METADATA_REPOSITORY",
      tenantId: this.tenantId,
      createdAt: this.clock().toISOString(),
      capabilities: Object.freeze([
        "TRUST_REGISTRY_MANAGEMENT",
        "TRUST_CATALOG_MANAGEMENT",
        "TRUST_METADATA_MANAGEMENT",
        "TRUST_MODEL_METADATA_MANAGEMENT",
        "TRUST_DOMAIN_METADATA_MANAGEMENT",
        "TRUST_TEMPLATE_MANAGEMENT",
        "TRUST_PACKAGE_MANAGEMENT",
        "TRUST_BUNDLE_MANAGEMENT",
        "TRUST_RELATIONSHIP_MANAGEMENT",
        "TRUST_IMPORT_EXPORT",
        "TRUST_SERIALIZATION",
        "TRUST_STRUCTURAL_VALIDATION",
        "TRUST_SEARCH",
        "TRUST_QUERY",
        "TRUST_OBSERVABILITY_METADATA"
      ])
    });
  }

  createTrustDefinition(definition = {}) {
    const normalized = this.#normalizeDefinition(definition);
    this.#assertRequired(normalized, ["name", "category", "scope"]);

    const id = normalized.id || this.idGenerator();
    const now = this.clock().toISOString();

    const entry = Object.freeze({
      id,
      tenantId: this.tenantId,
      name: normalized.name,
      description: normalized.description || "",
      category: normalized.category,
      classification: normalized.classification || "UNCLASSIFIED",
      scope: normalized.scope,
      domains: Object.freeze([...(normalized.domains || [])]),
      labels: Object.freeze([...(normalized.labels || [])]),
      tags: Object.freeze([...(normalized.tags || [])]),
      status: normalized.status || "DRAFT",
      version: normalized.version || "1.0.0",
      ownership: Object.freeze({ ...(normalized.ownership || {}) }),
      responsibilities: Object.freeze({ ...(normalized.responsibilities || {}) }),
      authorities: Object.freeze({ ...(normalized.authorities || {}) }),
      roles: Object.freeze([...(normalized.roles || [])]),
      committees: Object.freeze([...(normalized.committees || [])]),
      standards: Object.freeze([...(normalized.standards || [])]),
      regulations: Object.freeze([...(normalized.regulations || [])]),
      controls: Object.freeze([...(normalized.controls || [])]),
      dependencies: Object.freeze([...(normalized.dependencies || [])]),
      context: Object.freeze({ ...(normalized.context || {}) }),
      observability: Object.freeze({ ...(normalized.observability || {}) }),
      telemetry: Object.freeze({ ...(normalized.telemetry || {}) }),
      lifecycle: Object.freeze({
        createdAt: now,
        updatedAt: now,
        activatedAt: null,
        deactivatedAt: null
      }),
      extension: Object.freeze({ ...(normalized.extension || {}) })
    });

    this.registry.set(id, entry);
    this.catalog.set(entry.name, id);

    return entry;
  }

  updateTrustDefinition(id, patch = {}) {
    const existing = this.getTrustDefinition(id);
    const now = this.clock().toISOString();

    const updated = Object.freeze({
      ...existing,
      ...patch,
      id: existing.id,
      tenantId: existing.tenantId,
      lifecycle: Object.freeze({
        ...existing.lifecycle,
        ...(patch.lifecycle || {}),
        updatedAt: now
      })
    });

    this.#validateStructure(updated);

    this.registry.set(id, updated);
    this.catalog.set(updated.name, id);

    return updated;
  }

  getTrustDefinition(id) {
    if (!this.registry.has(id)) {
      throw new Error(`Trust definition not found: ${id}`);
    }

    return this.registry.get(id);
  }

  getTrustDefinitionByName(name) {
    const id = this.catalog.get(name);

    if (!id) {
      throw new Error(`Trust definition not found by name: ${name}`);
    }

    return this.getTrustDefinition(id);
  }

  removeTrustDefinition(id) {
    const existing = this.getTrustDefinition(id);

    this.registry.delete(id);
    this.catalog.delete(existing.name);
    this.relationships.delete(id);

    return existing;
  }

  activateTrustDefinition(id, activationMetadata = {}) {
    const existing = this.getTrustDefinition(id);

    return this.updateTrustDefinition(id, {
      status: "ACTIVE",
      activation: Object.freeze({ ...activationMetadata }),
      lifecycle: {
        ...existing.lifecycle,
        activatedAt: this.clock().toISOString()
      }
    });
  }

  deactivateTrustDefinition(id, deactivationMetadata = {}) {
    const existing = this.getTrustDefinition(id);

    return this.updateTrustDefinition(id, {
      status: "INACTIVE",
      deactivation: Object.freeze({ ...deactivationMetadata }),
      lifecycle: {
        ...existing.lifecycle,
        deactivatedAt: this.clock().toISOString()
      }
    });
  }

  registerModel(model = {}) {
    return this.#registerEntity(this.models, model, ["name", "scope"]);
  }

  registerDomain(domain = {}) {
    return this.#registerEntity(this.domains, domain, ["name"]);
  }

  registerTemplate(template = {}) {
    return this.#registerEntity(this.templates, template, ["name", "category"]);
  }

  registerPackage(pkg = {}) {
    return this.#registerEntity(this.packages, pkg, ["name"]);
  }

  registerBundle(bundle = {}) {
    return this.#registerEntity(this.bundles, bundle, ["name"]);
  }

  registerEventMetadata(event = {}) {
    return this.#registerEntity(this.events, event, ["name", "type"]);
  }

  registerSessionMetadata(session = {}) {
    return this.#registerEntity(this.sessions, session, ["name"]);
  }

  registerRecordMetadata(record = {}) {
    return this.#registerEntity(this.records, record, ["name"]);
  }

  registerReportMetadata(report = {}) {
    return this.#registerEntity(this.reports, report, ["name", "format"]);
  }

  linkTrustDefinitions(sourceId, targetId, relationship = {}) {
    this.getTrustDefinition(sourceId);
    this.getTrustDefinition(targetId);

    const current = this.relationships.get(sourceId) || [];

    const link = Object.freeze({
      id: this.idGenerator(),
      sourceId,
      targetId,
      type: relationship.type || "RELATED_TO",
      metadata: Object.freeze({ ...(relationship.metadata || {}) }),
      createdAt: this.clock().toISOString()
    });

    this.relationships.set(sourceId, Object.freeze([...current, link]));

    return link;
  }

  listTrustDefinitions() {
    return Object.freeze([...this.registry.values()]);
  }

  searchTrustDefinitions(criteria = {}) {
    return Object.freeze(
      [...this.registry.values()].filter((entry) => {
        return Object.entries(criteria).every(([key, value]) => {
          if (Array.isArray(entry[key])) {
            return entry[key].includes(value);
          }

          return entry[key] === value;
        });
      })
    );
  }

  queryTrustDefinitions(predicate) {
    if (typeof predicate !== "function") {
      throw new Error("Query predicate must be a function.");
    }

    return Object.freeze([...this.registry.values()].filter(predicate));
  }

  validateTrustDefinition(id) {
    const entry = this.getTrustDefinition(id);
    this.#validateStructure(entry);

    return Object.freeze({
      id,
      valid: true,
      checkedAt: this.clock().toISOString(),
      scope: "STRUCTURAL_METADATA_VALIDATION"
    });
  }

  exportState() {
    return Object.freeze({
      metadata: this.metadata,
      registry: [...this.registry.values()],
      models: [...this.models.values()],
      domains: [...this.domains.values()],
      templates: [...this.templates.values()],
      packages: [...this.packages.values()],
      bundles: [...this.bundles.values()],
      relationships: [...this.relationships.entries()],
      events: [...this.events.values()],
      sessions: [...this.sessions.values()],
      records: [...this.records.values()],
      reports: [...this.reports.values()],
      exportedAt: this.clock().toISOString()
    });
  }

  importState(state = {}) {
    if (!state || typeof state !== "object") {
      throw new Error("Invalid trust metadata state.");
    }

    this.#importCollection(this.registry, state.registry);
    this.#importCollection(this.models, state.models);
    this.#importCollection(this.domains, state.domains);
    this.#importCollection(this.templates, state.templates);
    this.#importCollection(this.packages, state.packages);
    this.#importCollection(this.bundles, state.bundles);
    this.#importCollection(this.events, state.events);
    this.#importCollection(this.sessions, state.sessions);
    this.#importCollection(this.records, state.records);
    this.#importCollection(this.reports, state.reports);

    this.catalog.clear();

    for (const entry of this.registry.values()) {
      this.#validateStructure(entry);
      this.catalog.set(entry.name, entry.id);
    }

    this.relationships.clear();

    for (const [sourceId, links] of state.relationships || []) {
      this.relationships.set(sourceId, Object.freeze([...(links || [])]));
    }

    return this.exportState();
  }

  serialize() {
    return JSON.stringify(this.exportState());
  }

  deserialize(payload) {
    if (typeof payload !== "string") {
      throw new Error("Serialized payload must be a string.");
    }

    return this.importState(JSON.parse(payload));
  }

  getObservabilityMetadata() {
    return Object.freeze({
      tenantId: this.tenantId,
      manager: "AIDecisionTrustManager",
      registrySize: this.registry.size,
      modelsSize: this.models.size,
      domainsSize: this.domains.size,
      templatesSize: this.templates.size,
      packagesSize: this.packages.size,
      bundlesSize: this.bundles.size,
      eventsSize: this.events.size,
      sessionsSize: this.sessions.size,
      recordsSize: this.records.size,
      reportsSize: this.reports.size,
      generatedAt: this.clock().toISOString()
    });
  }

  #registerEntity(store, entity, requiredFields = []) {
    const normalized = this.#normalizeDefinition(entity);
    this.#assertRequired(normalized, requiredFields);

    const id = normalized.id || this.idGenerator();
    const now = this.clock().toISOString();

    const entry = Object.freeze({
      id,
      tenantId: this.tenantId,
      ...normalized,
      lifecycle: Object.freeze({
        createdAt: normalized.createdAt || now,
        updatedAt: now
      })
    });

    store.set(id, entry);

    return entry;
  }

  #normalizeDefinition(definition) {
    if (!definition || typeof definition !== "object") {
      throw new Error("Trust metadata definition must be an object.");
    }

    return { ...definition };
  }

  #assertRequired(target, fields) {
    for (const field of fields) {
      if (
        target[field] === undefined ||
        target[field] === null ||
        target[field] === ""
      ) {
        throw new Error(`Missing required trust metadata field: ${field}`);
      }
    }
  }

  #validateStructure(entry) {
    this.#assertRequired(entry, ["id", "tenantId", "name", "category", "scope"]);

    if (!entry.lifecycle || typeof entry.lifecycle !== "object") {
      throw new Error("Trust metadata lifecycle is required.");
    }

    return true;
  }

  #importCollection(store, collection = []) {
    store.clear();

    for (const item of collection || []) {
      if (!item.id) {
        throw new Error("Imported trust metadata entity requires an id.");
      }

      store.set(item.id, Object.freeze({ ...item }));
    }
  }
}

export default AIDecisionTrustManager;