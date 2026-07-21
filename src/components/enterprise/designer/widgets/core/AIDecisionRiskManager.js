/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIDecisionRiskManager.js
 *
 * Enterprise Risk Metadata Repository.
 *
 * Scope:
 * - Metadata-only Risk Manager
 * - No risk scoring
 * - No risk assessment
 * - No simulations
 * - No predictions
 * - No business logic
 */

class AIDecisionRiskManager {
  constructor(options = {}) {
    this.managerId = options.managerId || "inteliora.ai.decision.risk.manager";
    this.version = options.version || "2.0.0";
    this.tenantId = options.tenantId || "default";
    this.createdAt = new Date().toISOString();
    this.updatedAt = this.createdAt;

    this._registries = new Map();
    this._catalogs = new Map();
    this._metadata = new Map();
    this._frameworks = new Map();
    this._models = new Map();
    this._domains = new Map();
    this._scopes = new Map();
    this._contexts = new Map();
    this._taxonomies = new Map();
    this._categories = new Map();
    this._levels = new Map();
    this._appetites = new Map();
    this._tolerances = new Map();
    this._thresholds = new Map();
    this._standards = new Map();
    this._regulations = new Map();
    this._controls = new Map();
    this._events = new Map();
    this._scenarios = new Map();
    this._sessions = new Map();
    this._records = new Map();
    this._reports = new Map();
    this._templates = new Map();
    this._packages = new Map();
    this._bundles = new Map();
    this._labels = new Map();
    this._tags = new Map();
    this._ownership = new Map();
    this._responsibilities = new Map();
    this._authorities = new Map();
    this._roles = new Map();
    this._committees = new Map();
    this._lifecycles = new Map();
    this._versions = new Map();
    this._statuses = new Map();
    this._activations = new Map();
    this._deactivations = new Map();
    this._dependencies = new Map();
    this._relationships = new Map();
    this._observability = new Map();
    this._logging = new Map();
    this._monitoring = new Map();
    this._metrics = new Map();
    this._telemetry = new Map();

    this._indexes = new Map();
    this._eventsQueue = [];
  }

  static get COLLECTIONS() {
    return Object.freeze({
      registries: "_registries",
      catalogs: "_catalogs",
      metadata: "_metadata",
      frameworks: "_frameworks",
      models: "_models",
      domains: "_domains",
      scopes: "_scopes",
      contexts: "_contexts",
      taxonomies: "_taxonomies",
      categories: "_categories",
      levels: "_levels",
      appetites: "_appetites",
      tolerances: "_tolerances",
      thresholds: "_thresholds",
      standards: "_standards",
      regulations: "_regulations",
      controls: "_controls",
      events: "_events",
      scenarios: "_scenarios",
      sessions: "_sessions",
      records: "_records",
      reports: "_reports",
      templates: "_templates",
      packages: "_packages",
      bundles: "_bundles",
      labels: "_labels",
      tags: "_tags",
      ownership: "_ownership",
      responsibilities: "_responsibilities",
      authorities: "_authorities",
      roles: "_roles",
      committees: "_committees",
      lifecycles: "_lifecycles",
      versions: "_versions",
      statuses: "_statuses",
      activations: "_activations",
      deactivations: "_deactivations",
      dependencies: "_dependencies",
      relationships: "_relationships",
      observability: "_observability",
      logging: "_logging",
      monitoring: "_monitoring",
      metrics: "_metrics",
      telemetry: "_telemetry"
    });
  }

  create(collection, payload) {
    const store = this._resolveCollection(collection);
    const record = this._normalizeRecord(collection, payload);

    if (store.has(record.id)) {
      throw new Error(`Risk metadata already exists: ${collection}/${record.id}`);
    }

    store.set(record.id, Object.freeze(record));
    this._indexRecord(collection, record);
    this._touch("create", collection, record.id);

    return this.get(collection, record.id);
  }

  upsert(collection, payload) {
    const store = this._resolveCollection(collection);
    const record = this._normalizeRecord(collection, payload);

    store.set(record.id, Object.freeze(record));
    this._indexRecord(collection, record);
    this._touch("upsert", collection, record.id);

    return this.get(collection, record.id);
  }

  update(collection, id, patch = {}) {
    const store = this._resolveCollection(collection);

    if (!store.has(id)) {
      throw new Error(`Risk metadata not found: ${collection}/${id}`);
    }

    const current = store.get(id);
    const updated = this._normalizeRecord(collection, {
      ...current,
      ...patch,
      id,
      version: patch.version || this._nextVersion(current.version),
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString()
    });

    store.set(id, Object.freeze(updated));
    this._indexRecord(collection, updated);
    this._touch("update", collection, id);

    return this.get(collection, id);
  }

  get(collection, id) {
    const store = this._resolveCollection(collection);
    const record = store.get(id);
    return record ? this._clone(record) : null;
  }

  list(collection, filters = {}) {
    const store = this._resolveCollection(collection);
    return Array.from(store.values())
      .filter((record) => this._matchesFilters(record, filters))
      .map((record) => this._clone(record));
  }

  search(collection, query = "") {
    const store = this._resolveCollection(collection);
    const normalizedQuery = String(query).toLowerCase().trim();

    if (!normalizedQuery) {
      return this.list(collection);
    }

    return Array.from(store.values())
      .filter((record) => {
        const searchable = [
          record.id,
          record.name,
          record.type,
          record.status,
          ...(record.labels || []),
          ...(record.tags || [])
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedQuery);
      })
      .map((record) => this._clone(record));
  }

  query(collection, predicate) {
    if (typeof predicate !== "function") {
      throw new Error("Query predicate must be a function.");
    }

    const store = this._resolveCollection(collection);

    return Array.from(store.values())
      .filter((record) => predicate(this._clone(record)) === true)
      .map((record) => this._clone(record));
  }

  remove(collection, id) {
    const store = this._resolveCollection(collection);

    if (!store.has(id)) {
      return false;
    }

    store.delete(id);
    this._removeFromIndexes(collection, id);
    this._touch("remove", collection, id);

    return true;
  }

  activate(collection, id, metadata = {}) {
    return this.update(collection, id, {
      status: "active",
      activation: {
        activatedAt: new Date().toISOString(),
        ...metadata
      }
    });
  }

  deactivate(collection, id, metadata = {}) {
    return this.update(collection, id, {
      status: "inactive",
      deactivation: {
        deactivatedAt: new Date().toISOString(),
        ...metadata
      }
    });
  }

  validateRecord(collection, payload) {
    const record = this._normalizeRecord(collection, payload);

    return {
      valid: true,
      collection,
      id: record.id,
      checkedAt: new Date().toISOString()
    };
  }

  validateRepository() {
    const collections = Object.keys(AIDecisionRiskManager.COLLECTIONS);
    const result = {
      valid: true,
      checkedAt: new Date().toISOString(),
      collections: {}
    };

    for (const collection of collections) {
      const store = this._resolveCollection(collection);
      result.collections[collection] = {
        count: store.size,
        valid: true
      };
    }

    return result;
  }

  export() {
    const collections = {};

    for (const [name, property] of Object.entries(AIDecisionRiskManager.COLLECTIONS)) {
      collections[name] = Array.from(this[property].values()).map((record) =>
        this._clone(record)
      );
    }

    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      exportedAt: new Date().toISOString(),
      collections
    };
  }

  import(snapshot = {}) {
    if (!snapshot.collections || typeof snapshot.collections !== "object") {
      throw new Error("Invalid Risk Manager snapshot.");
    }

    for (const [collection, records] of Object.entries(snapshot.collections)) {
      if (!Array.isArray(records)) {
        throw new Error(`Invalid collection payload: ${collection}`);
      }

      this._resolveCollection(collection);

      for (const record of records) {
        this.upsert(collection, record);
      }
    }

    this._touch("import", "repository", this.managerId);

    return this.export();
  }

  serialize() {
    return JSON.stringify(this.export());
  }

  static deserialize(serialized, options = {}) {
    const manager = new AIDecisionRiskManager(options);
    manager.import(JSON.parse(serialized));
    return manager;
  }

  getSdk() {
    return Object.freeze({
      create: this.create.bind(this),
      upsert: this.upsert.bind(this),
      update: this.update.bind(this),
      get: this.get.bind(this),
      list: this.list.bind(this),
      search: this.search.bind(this),
      query: this.query.bind(this),
      remove: this.remove.bind(this),
      activate: this.activate.bind(this),
      deactivate: this.deactivate.bind(this),
      validateRecord: this.validateRecord.bind(this),
      validateRepository: this.validateRepository.bind(this),
      export: this.export.bind(this),
      serialize: this.serialize.bind(this)
    });
  }

  getObservabilityMetadata() {
    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      updatedAt: this.updatedAt,
      collections: this._collectionSizes(),
      events: this._eventsQueue.slice(-100)
    };
  }

  _normalizeRecord(collection, payload = {}) {
    if (!payload || typeof payload !== "object") {
      throw new Error(`Invalid Risk metadata payload for collection: ${collection}`);
    }

    const now = new Date().toISOString();

    const id = payload.id || this._createId(collection, payload.name || payload.type || "risk");

    const record = {
      id,
      collection,
      tenantId: payload.tenantId || this.tenantId,
      name: payload.name || id,
      type: payload.type || collection,
      description: payload.description || "",
      status: payload.status || "draft",
      version: payload.version || "1.0.0",
      scope: payload.scope || null,
      context: payload.context || null,
      classification: payload.classification || null,
      labels: Array.isArray(payload.labels) ? [...payload.labels] : [],
      tags: Array.isArray(payload.tags) ? [...payload.tags] : [],
      ownership: payload.ownership || null,
      responsibilities: payload.responsibilities || [],
      authorities: payload.authorities || [],
      dependencies: payload.dependencies || [],
      relationships: payload.relationships || [],
      metadata: payload.metadata || {},
      observability: payload.observability || {},
      createdAt: payload.createdAt || now,
      updatedAt: payload.updatedAt || now
    };

    this._assertRecord(record);

    return record;
  }

  _assertRecord(record) {
    if (!record.id || typeof record.id !== "string") {
      throw new Error("Risk metadata record requires a string id.");
    }

    if (!record.collection || typeof record.collection !== "string") {
      throw new Error("Risk metadata record requires a collection.");
    }

    if (!record.tenantId || typeof record.tenantId !== "string") {
      throw new Error("Risk metadata record requires a tenantId.");
    }

    if (!Array.isArray(record.labels)) {
      throw new Error("Risk metadata labels must be an array.");
    }

    if (!Array.isArray(record.tags)) {
      throw new Error("Risk metadata tags must be an array.");
    }
  }

  _resolveCollection(collection) {
    const property = AIDecisionRiskManager.COLLECTIONS[collection];

    if (!property || !this[property]) {
      throw new Error(`Unknown Risk metadata collection: ${collection}`);
    }

    return this[property];
  }

  _createId(collection, seed) {
    const normalizedSeed = String(seed)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    return `${collection}.${normalizedSeed}.${Date.now()}.${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }

  _nextVersion(version = "1.0.0") {
    const parts = String(version).split(".").map((part) => Number(part) || 0);
    while (parts.length < 3) parts.push(0);
    parts[2] += 1;
    return parts.join(".");
  }

  _matchesFilters(record, filters) {
    return Object.entries(filters).every(([key, value]) => {
      if (Array.isArray(record[key])) {
        return record[key].includes(value);
      }

      return record[key] === value;
    });
  }

  _indexRecord(collection, record) {
    this._removeFromIndexes(collection, record.id);

    const terms = [
      record.id,
      record.name,
      record.type,
      record.status,
      ...(record.labels || []),
      ...(record.tags || [])
    ];

    for (const term of terms) {
      const key = `${collection}:${String(term).toLowerCase()}`;

      if (!this._indexes.has(key)) {
        this._indexes.set(key, new Set());
      }

      this._indexes.get(key).add(record.id);
    }
  }

  _removeFromIndexes(collection, id) {
    for (const [key, ids] of this._indexes.entries()) {
      if (key.startsWith(`${collection}:`)) {
        ids.delete(id);

        if (ids.size === 0) {
          this._indexes.delete(key);
        }
      }
    }
  }

  _collectionSizes() {
    const sizes = {};

    for (const [name, property] of Object.entries(AIDecisionRiskManager.COLLECTIONS)) {
      sizes[name] = this[property].size;
    }

    return sizes;
  }

  _touch(action, collection, id) {
    this.updatedAt = new Date().toISOString();

    this._eventsQueue.push(
      Object.freeze({
        action,
        collection,
        id,
        tenantId: this.tenantId,
        timestamp: this.updatedAt
      })
    );

    if (this._eventsQueue.length > 1000) {
      this._eventsQueue.shift();
    }
  }

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIDecisionRiskManager;