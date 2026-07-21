/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 * File: AIDecisionRegistry.js
 *
 * Enterprise Decision Registry
 * Central catalog, discovery, indexing and metadata registry for Decision Objects.
 */

class AIDecisionRegistry {
  constructor(options = {}) {
    this.registryId = options.registryId || "inteliora-enterprise-decision-registry";
    this.tenantId = options.tenantId || "default";
    this.version = options.version || "1.0.0";

    this.decisions = new Map();
    this.indexes = {
      byTenant: new Map(),
      byType: new Map(),
      byCategory: new Map(),
      byStatus: new Map(),
      byOwner: new Map(),
      byTag: new Map(),
      byLabel: new Map(),
      byVersion: new Map(),
      byLifecycle: new Map(),
      byContext: new Map()
    };

    this.relationships = new Map();
    this.dependencies = new Map();
    this.references = new Map();
    this.snapshots = new Map();
    this.history = new Map();
    this.statistics = {
      totalRegistered: 0,
      totalUpdated: 0,
      totalRemoved: 0,
      lastMutationAt: null
    };

    this.cache = new Map();
    this.extensions = new Map();
    this.locked = false;
  }

  register(decisionObject) {
    this.#assertUnlocked();
    const normalized = this.#normalizeDecision(decisionObject);

    if (this.decisions.has(normalized.id)) {
      throw new Error(`Decision Object already registered: ${normalized.id}`);
    }

    this.decisions.set(normalized.id, normalized);
    this.#indexDecision(normalized);
    this.#recordHistory(normalized.id, "REGISTERED", normalized);
    this.#createSnapshot(normalized.id, "REGISTERED");

    this.statistics.totalRegistered += 1;
    this.statistics.lastMutationAt = new Date().toISOString();

    return normalized;
  }

  upsert(decisionObject) {
    const normalized = this.#normalizeDecision(decisionObject);
    return this.decisions.has(normalized.id)
      ? this.update(normalized.id, normalized)
      : this.register(normalized);
  }

  update(decisionId, patch) {
    this.#assertUnlocked();

    const current = this.get(decisionId);
    const next = this.#normalizeDecision({
      ...current,
      ...patch,
      metadata: {
        ...current.metadata,
        ...(patch.metadata || {})
      },
      updatedAt: new Date().toISOString()
    });

    this.#removeIndexes(current);
    this.decisions.set(decisionId, next);
    this.#indexDecision(next);
    this.#recordHistory(decisionId, "UPDATED", next);
    this.#createSnapshot(decisionId, "UPDATED");

    this.cache.clear();
    this.statistics.totalUpdated += 1;
    this.statistics.lastMutationAt = new Date().toISOString();

    return next;
  }

  remove(decisionId) {
    this.#assertUnlocked();

    const current = this.get(decisionId);

    this.#removeIndexes(current);
    this.decisions.delete(decisionId);
    this.relationships.delete(decisionId);
    this.dependencies.delete(decisionId);
    this.references.delete(decisionId);
    this.cache.clear();

    this.#recordHistory(decisionId, "REMOVED", current);

    this.statistics.totalRemoved += 1;
    this.statistics.lastMutationAt = new Date().toISOString();

    return true;
  }

  get(decisionId) {
    const decision = this.decisions.get(decisionId);

    if (!decision) {
      throw new Error(`Decision Object not found: ${decisionId}`);
    }

    return this.#clone(decision);
  }

  has(decisionId) {
    return this.decisions.has(decisionId);
  }

  list(filters = {}) {
    const cacheKey = JSON.stringify(filters);

    if (this.cache.has(cacheKey)) {
      return this.#clone(this.cache.get(cacheKey));
    }

    let results = Array.from(this.decisions.values());

    results = results.filter((decision) => this.#matchesFilters(decision, filters));

    const cloned = this.#clone(results);
    this.cache.set(cacheKey, cloned);

    return cloned;
  }

  search(query = "") {
    const normalizedQuery = String(query).toLowerCase().trim();

    if (!normalizedQuery) {
      return this.list();
    }

    return this.list().filter((decision) => {
      const searchable = [
        decision.id,
        decision.name,
        decision.description,
        decision.type,
        decision.category,
        decision.status,
        decision.owner,
        ...(decision.tags || []),
        ...(decision.labels || [])
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(normalizedQuery);
    });
  }

  query(predicate) {
    if (typeof predicate !== "function") {
      throw new Error("Registry query requires a predicate function.");
    }

    return this.list().filter(predicate);
  }

  classify(decisionId, classification = {}) {
    return this.update(decisionId, {
      type: classification.type,
      category: classification.category,
      tags: classification.tags,
      labels: classification.labels,
      metadata: {
        classification: {
          ...classification,
          classifiedAt: new Date().toISOString()
        }
      }
    });
  }

  addRelationship(sourceId, targetId, relationshipType = "related") {
    this.#assertDecisionExists(sourceId);
    this.#assertDecisionExists(targetId);

    const items = this.relationships.get(sourceId) || [];

    items.push({
      targetId,
      relationshipType,
      createdAt: new Date().toISOString()
    });

    this.relationships.set(sourceId, items);
    return this.#clone(items);
  }

  getRelationships(decisionId) {
    this.#assertDecisionExists(decisionId);
    return this.#clone(this.relationships.get(decisionId) || []);
  }

  addDependency(sourceId, dependencyId, dependencyType = "requires") {
    this.#assertDecisionExists(sourceId);
    this.#assertDecisionExists(dependencyId);

    const items = this.dependencies.get(sourceId) || [];

    items.push({
      dependencyId,
      dependencyType,
      createdAt: new Date().toISOString()
    });

    this.dependencies.set(sourceId, items);
    return this.#clone(items);
  }

  getDependencies(decisionId) {
    this.#assertDecisionExists(decisionId);
    return this.#clone(this.dependencies.get(decisionId) || []);
  }

  addReference(decisionId, reference = {}) {
    this.#assertDecisionExists(decisionId);

    const items = this.references.get(decisionId) || [];

    items.push({
      id: reference.id || this.#generateId("ref"),
      type: reference.type || "generic",
      uri: reference.uri || null,
      label: reference.label || null,
      metadata: reference.metadata || {},
      createdAt: new Date().toISOString()
    });

    this.references.set(decisionId, items);
    return this.#clone(items);
  }

  getReferences(decisionId) {
    this.#assertDecisionExists(decisionId);
    return this.#clone(this.references.get(decisionId) || []);
  }

  getHistory(decisionId) {
    this.#assertDecisionExistsOrHistorical(decisionId);
    return this.#clone(this.history.get(decisionId) || []);
  }

  getSnapshots(decisionId) {
    this.#assertDecisionExistsOrHistorical(decisionId);
    return this.#clone(this.snapshots.get(decisionId) || []);
  }

  getStatistics() {
    return {
      ...this.statistics,
      activeDecisions: this.decisions.size,
      indexSizes: Object.fromEntries(
        Object.entries(this.indexes).map(([key, value]) => [key, value.size])
      )
    };
  }

  exportRegistry() {
    return {
      registryId: this.registryId,
      tenantId: this.tenantId,
      version: this.version,
      exportedAt: new Date().toISOString(),
      decisions: this.list(),
      relationships: this.#mapToObject(this.relationships),
      dependencies: this.#mapToObject(this.dependencies),
      references: this.#mapToObject(this.references),
      history: this.#mapToObject(this.history),
      snapshots: this.#mapToObject(this.snapshots),
      statistics: this.getStatistics()
    };
  }

  importRegistry(payload = {}) {
    this.#assertUnlocked();

    if (!Array.isArray(payload.decisions)) {
      throw new Error("Invalid registry import payload.");
    }

    payload.decisions.forEach((decision) => this.upsert(decision));

    return this.getStatistics();
  }

  registerExtension(name, extension) {
    if (!name || typeof name !== "string") {
      throw new Error("Extension name is required.");
    }

    if (!extension || typeof extension !== "object") {
      throw new Error("Extension must be an object.");
    }

    this.extensions.set(name, {
      name,
      extension,
      registeredAt: new Date().toISOString()
    });

    return true;
  }

  getExtension(name) {
    return this.extensions.get(name) || null;
  }

  lock() {
    this.locked = true;
    return true;
  }

  unlock() {
    this.locked = false;
    return true;
  }

  clearCache() {
    this.cache.clear();
    return true;
  }

  #normalizeDecision(decisionObject = {}) {
    if (!decisionObject || typeof decisionObject !== "object") {
      throw new Error("Decision Object must be an object.");
    }

    const id = decisionObject.id || this.#generateId("decision");

    return {
      id,
      name: decisionObject.name || id,
      description: decisionObject.description || "",
      type: decisionObject.type || "generic",
      category: decisionObject.category || "uncategorized",
      status: decisionObject.status || "draft",
      lifecycle: decisionObject.lifecycle || "created",
      version: decisionObject.version || "1.0.0",
      tenantId: decisionObject.tenantId || this.tenantId,
      owner: decisionObject.owner || "system",
      context: decisionObject.context || {},
      tags: Array.isArray(decisionObject.tags) ? decisionObject.tags : [],
      labels: Array.isArray(decisionObject.labels) ? decisionObject.labels : [],
      metadata: decisionObject.metadata || {},
      createdAt: decisionObject.createdAt || new Date().toISOString(),
      updatedAt: decisionObject.updatedAt || new Date().toISOString()
    };
  }

  #indexDecision(decision) {
    this.#addToIndex("byTenant", decision.tenantId, decision.id);
    this.#addToIndex("byType", decision.type, decision.id);
    this.#addToIndex("byCategory", decision.category, decision.id);
    this.#addToIndex("byStatus", decision.status, decision.id);
    this.#addToIndex("byOwner", decision.owner, decision.id);
    this.#addToIndex("byVersion", decision.version, decision.id);
    this.#addToIndex("byLifecycle", decision.lifecycle, decision.id);

    decision.tags.forEach((tag) => this.#addToIndex("byTag", tag, decision.id));
    decision.labels.forEach((label) => this.#addToIndex("byLabel", label, decision.id));

    Object.keys(decision.context || {}).forEach((key) => {
      this.#addToIndex("byContext", key, decision.id);
    });
  }

  #removeIndexes(decision) {
    Object.values(this.indexes).forEach((index) => {
      index.forEach((set, key) => {
        set.delete(decision.id);
        if (set.size === 0) {
          index.delete(key);
        }
      });
    });
  }

  #addToIndex(indexName, key, decisionId) {
    if (!key) return;

    const index = this.indexes[indexName];

    if (!index.has(key)) {
      index.set(key, new Set());
    }

    index.get(key).add(decisionId);
  }

  #matchesFilters(decision, filters) {
    return Object.entries(filters).every(([key, value]) => {
      if (value === undefined || value === null) return true;

      if (Array.isArray(value)) {
        return value.includes(decision[key]);
      }

      if (key === "tag") {
        return decision.tags.includes(value);
      }

      if (key === "label") {
        return decision.labels.includes(value);
      }

      if (key === "context") {
        return Object.prototype.hasOwnProperty.call(decision.context, value);
      }

      return decision[key] === value;
    });
  }

  #createSnapshot(decisionId, reason) {
    const decision = this.decisions.get(decisionId);

    if (!decision) return;

    const items = this.snapshots.get(decisionId) || [];

    items.push({
      snapshotId: this.#generateId("snapshot"),
      reason,
      createdAt: new Date().toISOString(),
      decision: this.#clone(decision)
    });

    this.snapshots.set(decisionId, items);
  }

  #recordHistory(decisionId, action, payload) {
    const items = this.history.get(decisionId) || [];

    items.push({
      action,
      timestamp: new Date().toISOString(),
      payload: this.#clone(payload)
    });

    this.history.set(decisionId, items);
  }

  #assertDecisionExists(decisionId) {
    if (!this.decisions.has(decisionId)) {
      throw new Error(`Decision Object not found: ${decisionId}`);
    }
  }

  #assertDecisionExistsOrHistorical(decisionId) {
    if (!this.decisions.has(decisionId) && !this.history.has(decisionId)) {
      throw new Error(`Decision Object not found: ${decisionId}`);
    }
  }

  #assertUnlocked() {
    if (this.locked) {
      throw new Error("Decision Registry is locked.");
    }
  }

  #generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #mapToObject(map) {
    return Object.fromEntries(
      Array.from(map.entries()).map(([key, value]) => [key, this.#clone(value)])
    );
  }
}

export default AIDecisionRegistry;