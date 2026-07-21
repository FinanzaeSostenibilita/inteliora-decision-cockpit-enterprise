/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * AIDecisionTransparencyManager
 *
 * Enterprise repository for Decision Transparency metadata structures.
 * It does not implement transparency, disclosure, explainability, reasoning,
 * compliance, governance, audit, trust, risk or decision logic.
 */

export class AIDecisionTransparencyManager {
  constructor(options = {}) {
    this.managerId = options.managerId || "aidm-transparency-manager";
    this.tenantId = options.tenantId || "default";
    this.version = options.version || "1.0.0";

    this.registries = new Map();
    this.catalogs = new Map();
    this.models = new Map();
    this.domains = new Map();
    this.scopes = new Map();
    this.contexts = new Map();
    this.standards = new Map();
    this.regulations = new Map();
    this.controls = new Map();
    this.events = new Map();
    this.sessions = new Map();
    this.records = new Map();
    this.reports = new Map();
    this.templates = new Map();
    this.packages = new Map();
    this.bundles = new Map();
    this.classifications = new Map();
    this.categories = new Map();
    this.labels = new Map();
    this.tags = new Map();
    this.ownership = new Map();
    this.responsibilities = new Map();
    this.authorities = new Map();
    this.roles = new Map();
    this.committees = new Map();
    this.lifecycle = new Map();
    this.dependencies = new Map();
    this.relationships = new Map();

    this.observability = {
      logging: [],
      monitoring: new Map(),
      metrics: new Map(),
      telemetry: []
    };

    this.status = {
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  createEntry(collectionName, payload = {}) {
    const collection = this.#getCollection(collectionName);
    const normalized = this.#normalizeEntry(payload);

    if (collection.has(normalized.id)) {
      throw new Error(`Transparency metadata entry already exists: ${normalized.id}`);
    }

    collection.set(normalized.id, normalized);
    this.#touch();
    this.#recordTelemetry("create", collectionName, normalized.id);

    return normalized;
  }

  updateEntry(collectionName, id, patch = {}) {
    const collection = this.#getCollection(collectionName);

    if (!collection.has(id)) {
      throw new Error(`Transparency metadata entry not found: ${id}`);
    }

    const current = collection.get(id);
    const updated = this.#normalizeEntry({
      ...current,
      ...patch,
      id,
      version: patch.version || this.#nextVersion(current.version),
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString()
    });

    collection.set(id, updated);
    this.#touch();
    this.#recordTelemetry("update", collectionName, id);

    return updated;
  }

  getEntry(collectionName, id) {
    const collection = this.#getCollection(collectionName);
    return collection.get(id) || null;
  }

  removeEntry(collectionName, id) {
    const collection = this.#getCollection(collectionName);
    const removed = collection.delete(id);

    if (removed) {
      this.#touch();
      this.#recordTelemetry("remove", collectionName, id);
    }

    return removed;
  }

  listEntries(collectionName) {
    return Array.from(this.#getCollection(collectionName).values());
  }

  search(collectionName, criteria = {}) {
    return this.listEntries(collectionName).filter((entry) =>
      Object.entries(criteria).every(([key, value]) => entry[key] === value)
    );
  }

  query(collectionName, predicate) {
    if (typeof predicate !== "function") {
      throw new Error("Query predicate must be a function.");
    }

    return this.listEntries(collectionName).filter(predicate);
  }

  registerRelationship(sourceId, targetId, type, metadata = {}) {
    return this.createEntry("relationships", {
      id: `${sourceId}:${type}:${targetId}`,
      sourceId,
      targetId,
      type,
      metadata
    });
  }

  registerDependency(sourceId, dependsOn, metadata = {}) {
    return this.createEntry("dependencies", {
      id: `${sourceId}:depends-on:${dependsOn}`,
      sourceId,
      dependsOn,
      metadata
    });
  }

  validateStructure() {
    const collections = this.#collectionNames();
    const issues = [];

    for (const name of collections) {
      for (const entry of this.#getCollection(name).values()) {
        if (!entry.id) issues.push(`${name}: missing id`);
        if (!entry.type) issues.push(`${name}:${entry.id}: missing type`);
        if (!entry.version) issues.push(`${name}:${entry.id}: missing version`);
        if (!entry.createdAt) issues.push(`${name}:${entry.id}: missing createdAt`);
      }
    }

    return {
      valid: issues.length === 0,
      issues
    };
  }

  exportState() {
    const output = {
      managerId: this.managerId,
      tenantId: this.tenantId,
      version: this.version,
      status: this.status,
      collections: {}
    };

    for (const name of this.#collectionNames()) {
      output.collections[name] = this.listEntries(name);
    }

    output.observability = {
      logging: this.observability.logging,
      monitoring: Object.fromEntries(this.observability.monitoring),
      metrics: Object.fromEntries(this.observability.metrics),
      telemetry: this.observability.telemetry
    };

    return JSON.stringify(output, null, 2);
  }

  importState(serializedState) {
    const parsed =
      typeof serializedState === "string"
        ? JSON.parse(serializedState)
        : serializedState;

    if (!parsed || typeof parsed !== "object") {
      throw new Error("Invalid transparency manager state.");
    }

    if (!parsed.collections || typeof parsed.collections !== "object") {
      throw new Error("Missing transparency metadata collections.");
    }

    for (const name of this.#collectionNames()) {
      this.#getCollection(name).clear();

      const entries = parsed.collections[name] || [];
      for (const entry of entries) {
        this.#getCollection(name).set(entry.id, this.#normalizeEntry(entry));
      }
    }

    this.status = {
      ...this.status,
      ...(parsed.status || {}),
      updatedAt: new Date().toISOString()
    };

    this.#recordTelemetry("import", "state", this.managerId);

    return this.validateStructure();
  }

  getSDK() {
    return Object.freeze({
      create: this.createEntry.bind(this),
      update: this.updateEntry.bind(this),
      get: this.getEntry.bind(this),
      remove: this.removeEntry.bind(this),
      list: this.listEntries.bind(this),
      search: this.search.bind(this),
      query: this.query.bind(this),
      exportState: this.exportState.bind(this),
      validateStructure: this.validateStructure.bind(this)
    });
  }

  getMetrics() {
    const metrics = {};

    for (const name of this.#collectionNames()) {
      metrics[name] = this.#getCollection(name).size;
    }

    metrics.telemetryEvents = this.observability.telemetry.length;
    metrics.logEvents = this.observability.logging.length;

    return metrics;
  }

  logMetadataEvent(event = {}) {
    const normalized = {
      id: event.id || this.#createId("log"),
      type: event.type || "transparency.metadata.event",
      tenantId: this.tenantId,
      timestamp: new Date().toISOString(),
      metadata: event.metadata || {}
    };

    this.observability.logging.push(normalized);
    this.#touch();

    return normalized;
  }

  #normalizeEntry(entry) {
    const now = new Date().toISOString();

    return {
      id: entry.id || this.#createId("transparency"),
      type: entry.type || "transparency.metadata",
      tenantId: entry.tenantId || this.tenantId,
      name: entry.name || null,
      description: entry.description || null,
      status: entry.status || "active",
      version: entry.version || "1.0.0",
      scope: entry.scope || null,
      domain: entry.domain || null,
      category: entry.category || null,
      labels: Array.isArray(entry.labels) ? entry.labels : [],
      tags: Array.isArray(entry.tags) ? entry.tags : [],
      metadata: entry.metadata || {},
      createdAt: entry.createdAt || now,
      updatedAt: entry.updatedAt || now
    };
  }

  #getCollection(name) {
    if (!this.#collectionNames().includes(name)) {
      throw new Error(`Unknown transparency metadata collection: ${name}`);
    }

    return this[name];
  }

  #collectionNames() {
    return [
      "registries",
      "catalogs",
      "models",
      "domains",
      "scopes",
      "contexts",
      "standards",
      "regulations",
      "controls",
      "events",
      "sessions",
      "records",
      "reports",
      "templates",
      "packages",
      "bundles",
      "classifications",
      "categories",
      "labels",
      "tags",
      "ownership",
      "responsibilities",
      "authorities",
      "roles",
      "committees",
      "lifecycle",
      "dependencies",
      "relationships"
    ];
  }

  #nextVersion(version = "1.0.0") {
    const parts = String(version).split(".").map(Number);
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;

    return `${major}.${minor}.${patch}`;
  }

  #createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #touch() {
    this.status.updatedAt = new Date().toISOString();
  }

  #recordTelemetry(action, collection, id) {
    this.observability.telemetry.push({
      action,
      collection,
      id,
      tenantId: this.tenantId,
      timestamp: new Date().toISOString()
    });
  }
}

export default AIDecisionTransparencyManager;