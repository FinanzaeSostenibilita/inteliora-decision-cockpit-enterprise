/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * ScoringEngineCatalogEngine.js
 */

export default class ScoringEngineCatalogEngine {
  constructor({
    metadataEngine,
    lineageEngine,
    dependencyGraphEngine,
    executionGraphEngine,
    orchestrationEngine,
    pipelineEngine,
    telemetryEngine = null,
    auditEngine = null,
    monitoringEngine = null,
    cacheEngine = null,
    governanceEngine = null,
    complianceEngine = null
  } = {}) {
    this.metadataEngine = metadataEngine;
    this.lineageEngine = lineageEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.orchestrationEngine = orchestrationEngine;
    this.pipelineEngine = pipelineEngine;
    this.telemetryEngine = telemetryEngine;
    this.auditEngine = auditEngine;
    this.monitoringEngine = monitoringEngine;
    this.cacheEngine = cacheEngine;
    this.governanceEngine = governanceEngine;
    this.complianceEngine = complianceEngine;

    this.catalogs = new Map();
    this.entries = new Map();
    this.indexes = new Map();
    this.snapshots = new Map();
    this.history = new Map();
    this.taxonomies = new Map();
    this.ontologies = new Map();
    this.collections = new Map();
    this.extensions = new Map();

    this.lifecycleStates = Object.freeze({
      CREATED: "created",
      ACTIVE: "active",
      SUSPENDED: "suspended",
      ARCHIVED: "archived",
      DELETED: "deleted"
    });

    Object.seal(this);
  }

  createCatalog(catalogId, definition = {}) {
    this.#assertId(catalogId, "catalogId");

    if (this.catalogs.has(catalogId)) {
      throw new Error(`Catalog already exists: ${catalogId}`);
    }

    const catalog = Object.freeze({
      id: catalogId,
      name: definition.name || catalogId,
      description: definition.description || "",
      version: definition.version || "1.0.0",
      state: this.lifecycleStates.CREATED,
      owner: definition.owner || null,
      domain: definition.domain || "scoring",
      classification: definition.classification || "internal",
      tags: new Set(definition.tags || []),
      createdAt: this.#now(),
      updatedAt: this.#now(),
      provenance: definition.provenance || {},
      quality: {
        score: 1,
        issues: [],
        lastCheckedAt: null
      }
    });

    this.catalogs.set(catalogId, catalog);
    this.entries.set(catalogId, new Map());
    this.indexes.set(catalogId, this.#createEmptyIndex());
    this.history.set(catalogId, []);
    this.collections.set(catalogId, new Map());

    this.#recordHistory(catalogId, "CATALOG_CREATED", catalog);
    this.#audit("catalog.created", { catalogId });

    return catalog;
  }

  activateCatalog(catalogId) {
    return this.#transitionCatalog(catalogId, this.lifecycleStates.ACTIVE, "CATALOG_ACTIVATED");
  }

  suspendCatalog(catalogId) {
    return this.#transitionCatalog(catalogId, this.lifecycleStates.SUSPENDED, "CATALOG_SUSPENDED");
  }

  archiveCatalog(catalogId) {
    return this.#transitionCatalog(catalogId, this.lifecycleStates.ARCHIVED, "CATALOG_ARCHIVED");
  }

  registerEntry(catalogId, entryDefinition = {}) {
    this.#assertCatalog(catalogId);
    this.#assertId(entryDefinition.id, "entry.id");

    const catalogEntries = this.entries.get(catalogId);

    if (catalogEntries.has(entryDefinition.id)) {
      throw new Error(`Catalog entry already exists: ${entryDefinition.id}`);
    }

    const now = this.#now();

    const entry = Object.freeze({
      id: entryDefinition.id,
      catalogId,
      name: entryDefinition.name || entryDefinition.id,
      type: entryDefinition.type || "scoring-engine",
      category: entryDefinition.category || "core",
      group: entryDefinition.group || null,
      collection: entryDefinition.collection || null,
      hierarchyPath: entryDefinition.hierarchyPath || [],
      taxonomy: entryDefinition.taxonomy || {},
      ontology: entryDefinition.ontology || {},
      tags: new Set(entryDefinition.tags || []),
      owner: entryDefinition.owner || null,
      classification: entryDefinition.classification || "internal",
      metadata: entryDefinition.metadata || {},
      lineage: entryDefinition.lineage || {},
      dependencies: entryDefinition.dependencies || [],
      execution: entryDefinition.execution || {},
      orchestration: entryDefinition.orchestration || {},
      pipeline: entryDefinition.pipeline || {},
      provenance: entryDefinition.provenance || {},
      quality: {
        score: entryDefinition.quality?.score ?? 1,
        issues: entryDefinition.quality?.issues || [],
        lastCheckedAt: now
      },
      version: entryDefinition.version || "1.0.0",
      state: this.lifecycleStates.ACTIVE,
      createdAt: now,
      updatedAt: now
    });

    catalogEntries.set(entry.id, entry);
    this.#indexEntry(catalogId, entry);
    this.#recordHistory(catalogId, "ENTRY_REGISTERED", entry);
    this.#audit("catalog.entry.registered", { catalogId, entryId: entry.id });

    return entry;
  }

  updateEntry(catalogId, entryId, patch = {}) {
    this.#assertCatalog(catalogId);
    this.#assertEntry(catalogId, entryId);

    const catalogEntries = this.entries.get(catalogId);
    const current = catalogEntries.get(entryId);

    this.#removeFromIndex(catalogId, current);

    const updated = Object.freeze({
      ...current,
      ...patch,
      id: current.id,
      catalogId,
      tags: new Set(patch.tags || Array.from(current.tags)),
      updatedAt: this.#now()
    });

    catalogEntries.set(entryId, updated);
    this.#indexEntry(catalogId, updated);
    this.#recordHistory(catalogId, "ENTRY_UPDATED", updated);
    this.#audit("catalog.entry.updated", { catalogId, entryId });

    return updated;
  }

  removeEntry(catalogId, entryId) {
    this.#assertCatalog(catalogId);
    this.#assertEntry(catalogId, entryId);

    const catalogEntries = this.entries.get(catalogId);
    const entry = catalogEntries.get(entryId);

    this.#removeFromIndex(catalogId, entry);
    catalogEntries.delete(entryId);

    this.#recordHistory(catalogId, "ENTRY_REMOVED", entry);
    this.#audit("catalog.entry.removed", { catalogId, entryId });

    return true;
  }

  search(catalogId, query = {}) {
    this.#assertCatalog(catalogId);

    const entries = Array.from(this.entries.get(catalogId).values());

    return entries.filter(entry => {
      if (query.text) {
        const text = `${entry.id} ${entry.name} ${entry.type} ${entry.category}`.toLowerCase();
        if (!text.includes(String(query.text).toLowerCase())) return false;
      }

      if (query.type && entry.type !== query.type) return false;
      if (query.category && entry.category !== query.category) return false;
      if (query.owner && entry.owner !== query.owner) return false;
      if (query.classification && entry.classification !== query.classification) return false;

      if (query.tags?.length) {
        for (const tag of query.tags) {
          if (!entry.tags.has(tag)) return false;
        }
      }

      return true;
    });
  }

  query(catalogId, predicate) {
    this.#assertCatalog(catalogId);

    if (typeof predicate !== "function") {
      throw new TypeError("Catalog query predicate must be a function");
    }

    return Array.from(this.entries.get(catalogId).values()).filter(predicate);
  }

  discover(catalogId, strategy = {}) {
    this.#assertCatalog(catalogId);

    return {
      catalog: this.catalogs.get(catalogId),
      entries: this.search(catalogId, strategy),
      hierarchy: this.getHierarchy(catalogId),
      collections: this.getCollections(catalogId),
      taxonomy: this.taxonomies.get(catalogId) || null,
      ontology: this.ontologies.get(catalogId) || null
    };
  }

  getHierarchy(catalogId) {
    this.#assertCatalog(catalogId);

    const root = {};

    for (const entry of this.entries.get(catalogId).values()) {
      let node = root;

      for (const segment of entry.hierarchyPath || []) {
        node[segment] ||= {};
        node = node[segment];
      }

      node.__entries ||= [];
      node.__entries.push(entry.id);
    }

    return root;
  }

  createCollection(catalogId, collectionId, definition = {}) {
    this.#assertCatalog(catalogId);
    this.#assertId(collectionId, "collectionId");

    const collections = this.collections.get(catalogId);

    if (collections.has(collectionId)) {
      throw new Error(`Collection already exists: ${collectionId}`);
    }

    const collection = Object.freeze({
      id: collectionId,
      name: definition.name || collectionId,
      description: definition.description || "",
      entries: new Set(definition.entries || []),
      tags: new Set(definition.tags || []),
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    collections.set(collectionId, collection);
    this.#recordHistory(catalogId, "COLLECTION_CREATED", collection);

    return collection;
  }

  getCollections(catalogId) {
    this.#assertCatalog(catalogId);
    return Array.from(this.collections.get(catalogId).values());
  }

  setTaxonomy(catalogId, taxonomy) {
    this.#assertCatalog(catalogId);

    const value = Object.freeze({
      catalogId,
      taxonomy,
      updatedAt: this.#now()
    });

    this.taxonomies.set(catalogId, value);
    this.#recordHistory(catalogId, "TAXONOMY_UPDATED", value);

    return value;
  }

  setOntology(catalogId, ontology) {
    this.#assertCatalog(catalogId);

    const value = Object.freeze({
      catalogId,
      ontology,
      updatedAt: this.#now()
    });

    this.ontologies.set(catalogId, value);
    this.#recordHistory(catalogId, "ONTOLOGY_UPDATED", value);

    return value;
  }

  synchronize(catalogId) {
    this.#assertCatalog(catalogId);

    const entries = Array.from(this.entries.get(catalogId).values());

    const synchronized = entries.map(entry => {
      const enriched = {
        ...entry,
        metadata: this.#resolveMetadata(entry),
        lineage: this.#resolveLineage(entry),
        dependencies: this.#resolveDependencies(entry),
        execution: this.#resolveExecution(entry),
        orchestration: this.#resolveOrchestration(entry),
        pipeline: this.#resolvePipeline(entry),
        updatedAt: this.#now()
      };

      this.entries.get(catalogId).set(entry.id, Object.freeze(enriched));
      return enriched;
    });

    this.rebuildIndex(catalogId);
    this.#recordHistory(catalogId, "CATALOG_SYNCHRONIZED", { count: synchronized.length });
    this.#audit("catalog.synchronized", { catalogId, count: synchronized.length });

    return synchronized;
  }

  refresh(catalogId) {
    this.#assertCatalog(catalogId);
    this.rebuildIndex(catalogId);

    const diagnostics = this.diagnose(catalogId);

    this.#recordHistory(catalogId, "CATALOG_REFRESHED", diagnostics);
    return diagnostics;
  }

  rebuildIndex(catalogId) {
    this.#assertCatalog(catalogId);

    this.indexes.set(catalogId, this.#createEmptyIndex());

    for (const entry of this.entries.get(catalogId).values()) {
      this.#indexEntry(catalogId, entry);
    }

    return this.indexes.get(catalogId);
  }

  createSnapshot(catalogId, label = null) {
    this.#assertCatalog(catalogId);

    const snapshotId = `${catalogId}:${Date.now()}`;

    const snapshot = Object.freeze({
      id: snapshotId,
      catalogId,
      label,
      catalog: this.catalogs.get(catalogId),
      entries: Array.from(this.entries.get(catalogId).values()),
      indexes: this.indexes.get(catalogId),
      taxonomy: this.taxonomies.get(catalogId) || null,
      ontology: this.ontologies.get(catalogId) || null,
      createdAt: this.#now()
    });

    if (!this.snapshots.has(catalogId)) {
      this.snapshots.set(catalogId, []);
    }

    this.snapshots.get(catalogId).push(snapshot);
    this.#recordHistory(catalogId, "SNAPSHOT_CREATED", snapshot);

    return snapshot;
  }

  reconstruct(catalogId, snapshotId) {
    this.#assertCatalog(catalogId);

    const snapshot = (this.snapshots.get(catalogId) || []).find(item => item.id === snapshotId);

    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    this.catalogs.set(catalogId, snapshot.catalog);
    this.entries.set(catalogId, new Map(snapshot.entries.map(entry => [entry.id, entry])));
    this.indexes.set(catalogId, snapshot.indexes);

    if (snapshot.taxonomy) this.taxonomies.set(catalogId, snapshot.taxonomy);
    if (snapshot.ontology) this.ontologies.set(catalogId, snapshot.ontology);

    this.#recordHistory(catalogId, "CATALOG_RECONSTRUCTED", { snapshotId });

    return this.catalogs.get(catalogId);
  }

  getHistory(catalogId) {
    this.#assertCatalog(catalogId);
    return [...this.history.get(catalogId)];
  }

  getTimeline(catalogId) {
    return this.getHistory(catalogId).map(event => ({
      timestamp: event.timestamp,
      action: event.action,
      entity: event.payload?.id || null
    }));
  }

  diagnose(catalogId) {
    this.#assertCatalog(catalogId);

    const entries = Array.from(this.entries.get(catalogId).values());
    const duplicateNames = this.#findDuplicates(entries.map(entry => entry.name));
    const orphanDependencies = [];

    const entryIds = new Set(entries.map(entry => entry.id));

    for (const entry of entries) {
      for (const dependency of entry.dependencies || []) {
        if (!entryIds.has(dependency)) {
          orphanDependencies.push({
            entryId: entry.id,
            missingDependency: dependency
          });
        }
      }
    }

    const diagnostics = Object.freeze({
      catalogId,
      entries: entries.length,
      duplicateNames,
      orphanDependencies,
      healthy: duplicateNames.length === 0 && orphanDependencies.length === 0,
      checkedAt: this.#now()
    });

    this.#telemetry("catalog.diagnostics", diagnostics);
    return diagnostics;
  }

  analyzeHealth(catalogId) {
    const diagnostics = this.diagnose(catalogId);

    return Object.freeze({
      catalogId,
      status: diagnostics.healthy ? "healthy" : "degraded",
      diagnostics,
      recommendations: diagnostics.healthy
        ? []
        : [
            ...diagnostics.duplicateNames.map(name => `Resolve duplicate catalog entry name: ${name}`),
            ...diagnostics.orphanDependencies.map(item => `Resolve missing dependency ${item.missingDependency} for ${item.entryId}`)
          ],
      analyzedAt: this.#now()
    });
  }

  registerExtension(extensionName, extensionHandler) {
    this.#assertId(extensionName, "extensionName");

    if (typeof extensionHandler !== "object" || extensionHandler === null) {
      throw new TypeError("Extension handler must be an object");
    }

    this.extensions.set(extensionName, Object.freeze(extensionHandler));
    return true;
  }

  executeExtension(extensionName, context = {}) {
    if (!this.extensions.has(extensionName)) {
      throw new Error(`Catalog extension not registered: ${extensionName}`);
    }

    const extension = this.extensions.get(extensionName);

    if (typeof extension.execute !== "function") {
      throw new Error(`Catalog extension does not expose execute(): ${extensionName}`);
    }

    return extension.execute(Object.freeze({ ...context }));
  }

  #transitionCatalog(catalogId, state, action) {
    this.#assertCatalog(catalogId);

    const current = this.catalogs.get(catalogId);

    const updated = Object.freeze({
      ...current,
      state,
      updatedAt: this.#now()
    });

    this.catalogs.set(catalogId, updated);
    this.#recordHistory(catalogId, action, updated);
    this.#audit(`catalog.${state}`, { catalogId });

    return updated;
  }

  #createEmptyIndex() {
    return {
      byType: new Map(),
      byCategory: new Map(),
      byOwner: new Map(),
      byTag: new Map(),
      byClassification: new Map()
    };
  }

  #indexEntry(catalogId, entry) {
    const index = this.indexes.get(catalogId);

    this.#addIndex(index.byType, entry.type, entry.id);
    this.#addIndex(index.byCategory, entry.category, entry.id);
    this.#addIndex(index.byOwner, entry.owner, entry.id);
    this.#addIndex(index.byClassification, entry.classification, entry.id);

    for (const tag of entry.tags || []) {
      this.#addIndex(index.byTag, tag, entry.id);
    }
  }

  #removeFromIndex(catalogId, entry) {
    const index = this.indexes.get(catalogId);

    this.#removeIndex(index.byType, entry.type, entry.id);
    this.#removeIndex(index.byCategory, entry.category, entry.id);
    this.#removeIndex(index.byOwner, entry.owner, entry.id);
    this.#removeIndex(index.byClassification, entry.classification, entry.id);

    for (const tag of entry.tags || []) {
      this.#removeIndex(index.byTag, tag, entry.id);
    }
  }

  #addIndex(index, key, value) {
    if (key === null || key === undefined) return;
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(value);
  }

  #removeIndex(index, key, value) {
    if (!index.has(key)) return;
    index.get(key).delete(value);
    if (index.get(key).size === 0) index.delete(key);
  }

  #resolveMetadata(entry) {
    return this.metadataEngine?.getMetadata?.(entry.id) || entry.metadata;
  }

  #resolveLineage(entry) {
    return this.lineageEngine?.getLineage?.(entry.id) || entry.lineage;
  }

  #resolveDependencies(entry) {
    return this.dependencyGraphEngine?.getDependencies?.(entry.id) || entry.dependencies;
  }

  #resolveExecution(entry) {
    return this.executionGraphEngine?.getExecutionNode?.(entry.id) || entry.execution;
  }

  #resolveOrchestration(entry) {
    return this.orchestrationEngine?.getPlan?.(entry.id) || entry.orchestration;
  }

  #resolvePipeline(entry) {
    return this.pipelineEngine?.getPipeline?.(entry.id) || entry.pipeline;
  }

  #recordHistory(catalogId, action, payload) {
    const event = Object.freeze({
      catalogId,
      action,
      payload,
      timestamp: this.#now()
    });

    this.history.get(catalogId)?.push(event);
  }

  #audit(event, payload) {
    this.auditEngine?.record?.(event, payload);
  }

  #telemetry(event, payload) {
    this.telemetryEngine?.track?.(event, payload);
  }

  #findDuplicates(values) {
    const seen = new Set();
    const duplicates = new Set();

    for (const value of values) {
      if (seen.has(value)) duplicates.add(value);
      seen.add(value);
    }

    return Array.from(duplicates);
  }

  #assertCatalog(catalogId) {
    this.#assertId(catalogId, "catalogId");

    if (!this.catalogs.has(catalogId)) {
      throw new Error(`Catalog not found: ${catalogId}`);
    }
  }

  #assertEntry(catalogId, entryId) {
    this.#assertId(entryId, "entryId");

    if (!this.entries.get(catalogId)?.has(entryId)) {
      throw new Error(`Catalog entry not found: ${entryId}`);
    }
  }

  #assertId(value, name) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  #now() {
    return new Date().toISOString();
  }
}