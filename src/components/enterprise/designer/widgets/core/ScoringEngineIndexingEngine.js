/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * ScoringEngineIndexingEngine.js
 *
 * Enterprise Indexing Engine centrale degli Scoring Engines.
 */

export default class ScoringEngineIndexingEngine {
  constructor({
    registry,
    metadataEngine,
    lineageEngine,
    dependencyGraphEngine,
    catalogEngine,
    searchEngine,
    queryEngine,
    telemetry,
    audit,
    monitoring,
    governance,
    compliance,
    cache,
    storage,
    logger
  } = {}) {
    this.registry = registry;
    this.metadataEngine = metadataEngine;
    this.lineageEngine = lineageEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.catalogEngine = catalogEngine;
    this.searchEngine = searchEngine;
    this.queryEngine = queryEngine;
    this.telemetry = telemetry;
    this.audit = audit;
    this.monitoring = monitoring;
    this.governance = governance;
    this.compliance = compliance;
    this.cache = cache;
    this.storage = storage;
    this.logger = logger;

    this.indexes = new Map();
    this.indexSchemas = new Map();
    this.indexVersions = new Map();
    this.indexProviders = new Map();
    this.indexStatistics = new Map();
    this.indexHealth = new Map();
    this.indexLocks = new Map();
    this.extensions = new Map();
  }

  registerProvider(providerName, provider) {
    this.#assertString(providerName, "providerName");
    this.#assertObject(provider, "provider");

    if (this.indexProviders.has(providerName)) {
      throw new Error(`Index provider already registered: ${providerName}`);
    }

    this.indexProviders.set(providerName, provider);
    this.#emitAudit("INDEX_PROVIDER_REGISTERED", { providerName });

    return true;
  }

  registerExtension(extensionName, extension) {
    this.#assertString(extensionName, "extensionName");
    this.#assertObject(extension, "extension");

    if (this.extensions.has(extensionName)) {
      throw new Error(`Indexing extension already registered: ${extensionName}`);
    }

    this.extensions.set(extensionName, extension);
    this.#emitAudit("INDEX_EXTENSION_REGISTERED", { extensionName });

    return true;
  }

  defineIndex(indexDefinition) {
    this.#assertObject(indexDefinition, "indexDefinition");

    const normalized = this.#normalizeIndexDefinition(indexDefinition);
    this.#validateIndexDefinition(normalized);

    if (this.indexes.has(normalized.id)) {
      throw new Error(`Index already exists: ${normalized.id}`);
    }

    this.indexes.set(normalized.id, {
      ...normalized,
      status: "DEFINED",
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.indexSchemas.set(normalized.id, normalized.schema);
    this.indexVersions.set(normalized.id, [
      {
        version: normalized.version,
        definition: structuredClone(normalized),
        createdAt: this.#now()
      }
    ]);

    this.indexStatistics.set(normalized.id, this.#initialStatistics());
    this.indexHealth.set(normalized.id, this.#initialHealth());

    this.#syncCatalog(normalized.id);
    this.#emitAudit("INDEX_DEFINED", { indexId: normalized.id });

    return this.getIndex(normalized.id);
  }

  async createIndex(indexId, options = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireIndex(indexId);

      this.#validateLifecycle(index.status, ["DEFINED", "DELETED"], "create");

      const provider = this.#resolveProvider(index.provider);
      const payload = this.#buildProviderPayload(index, options);

      if (provider.createIndex) {
        await provider.createIndex(payload);
      }

      index.status = "ACTIVE";
      index.updatedAt = this.#now();

      this.#recordHealth(indexId, "HEALTHY", "Index created successfully");
      this.#invalidateCache(indexId);
      this.#emitAudit("INDEX_CREATED", { indexId });

      return this.getIndex(indexId);
    });
  }

  async updateIndex(indexId, patch = {}, options = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireIndex(indexId);

      this.#validateLifecycle(index.status, ["DEFINED", "ACTIVE", "DEGRADED"], "update");

      const updated = this.#normalizeIndexDefinition({
        ...index,
        ...patch,
        id: index.id,
        version: this.#nextVersion(index.version)
      });

      this.#validateIndexDefinition(updated);

      const provider = this.#resolveProvider(updated.provider);

      if (provider.updateIndex) {
        await provider.updateIndex(this.#buildProviderPayload(updated, options));
      }

      this.indexes.set(indexId, {
        ...updated,
        status: index.status,
        createdAt: index.createdAt,
        updatedAt: this.#now()
      });

      this.indexSchemas.set(indexId, updated.schema);
      this.#appendVersion(indexId, updated);

      this.#syncCatalog(indexId);
      this.#invalidateCache(indexId);
      this.#emitAudit("INDEX_UPDATED", { indexId, version: updated.version });

      return this.getIndex(indexId);
    });
  }

  async deleteIndex(indexId, options = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireIndex(indexId);

      this.#validateLifecycle(index.status, ["DEFINED", "ACTIVE", "DEGRADED", "SUSPENDED"], "delete");

      const provider = this.#resolveProvider(index.provider);

      if (provider.deleteIndex) {
        await provider.deleteIndex(this.#buildProviderPayload(index, options));
      }

      index.status = "DELETED";
      index.deletedAt = this.#now();
      index.updatedAt = this.#now();

      this.#invalidateCache(indexId);
      this.#emitAudit("INDEX_DELETED", { indexId });

      return true;
    });
  }

  async migrateIndex(indexId, migrationPlan = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireIndex(indexId);
      this.#assertObject(migrationPlan, "migrationPlan");

      const provider = this.#resolveProvider(index.provider);

      const nextDefinition = this.#normalizeIndexDefinition({
        ...index,
        ...migrationPlan.definition,
        id: index.id,
        version: this.#nextVersion(index.version)
      });

      this.#validateIndexDefinition(nextDefinition);

      if (provider.migrateIndex) {
        await provider.migrateIndex({
          from: this.#buildProviderPayload(index, migrationPlan),
          to: this.#buildProviderPayload(nextDefinition, migrationPlan),
          plan: migrationPlan
        });
      }

      this.indexes.set(indexId, {
        ...nextDefinition,
        status: "ACTIVE",
        createdAt: index.createdAt,
        updatedAt: this.#now()
      });

      this.indexSchemas.set(indexId, nextDefinition.schema);
      this.#appendVersion(indexId, nextDefinition);

      this.#invalidateCache(indexId);
      this.#emitAudit("INDEX_MIGRATED", {
        indexId,
        version: nextDefinition.version
      });

      return this.getIndex(indexId);
    });
  }

  async indexDocuments(indexId, documents, options = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireActiveIndex(indexId);
      const normalizedDocuments = this.#normalizeDocuments(documents, index);

      this.#validateDocuments(normalizedDocuments, index);

      const provider = this.#resolveProvider(index.provider);

      const mode = options.mode || "incremental";
      const payload = {
        index: this.#buildProviderPayload(index, options),
        documents: normalizedDocuments,
        mode,
        options
      };

      let result = { indexed: normalizedDocuments.length };

      if (provider.indexDocuments) {
        result = await provider.indexDocuments(payload);
      }

      this.#updateStatistics(indexId, {
        indexedDocuments: normalizedDocuments.length,
        lastIndexingMode: mode,
        lastIndexedAt: this.#now()
      });

      await this.#postIndexingIntegrations(indexId, normalizedDocuments, options);

      this.#emitAudit("DOCUMENTS_INDEXED", {
        indexId,
        count: normalizedDocuments.length,
        mode
      });

      return result;
    });
  }

  async reindex(indexId, options = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireActiveIndex(indexId);
      const provider = this.#resolveProvider(index.provider);

      if (provider.reindex) {
        await provider.reindex(this.#buildProviderPayload(index, options));
      }

      this.#updateStatistics(indexId, {
        reindexCount: 1,
        lastReindexedAt: this.#now()
      });

      this.#invalidateCache(indexId);
      this.#emitAudit("INDEX_REINDEXED", { indexId });

      return true;
    });
  }

  async partialReindex(indexId, selector, options = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireActiveIndex(indexId);
      this.#assertObject(selector, "selector");

      const provider = this.#resolveProvider(index.provider);

      if (provider.partialReindex) {
        await provider.partialReindex({
          index: this.#buildProviderPayload(index, options),
          selector,
          options
        });
      }

      this.#updateStatistics(indexId, {
        partialReindexCount: 1,
        lastPartialReindexedAt: this.#now()
      });

      this.#invalidateCache(indexId);
      this.#emitAudit("INDEX_PARTIAL_REINDEXED", { indexId, selector });

      return true;
    });
  }

  async synchronizeIndex(indexId, options = {}) {
    const index = this.#requireActiveIndex(indexId);
    const provider = this.#resolveProvider(index.provider);

    if (provider.synchronizeIndex) {
      await provider.synchronizeIndex(this.#buildProviderPayload(index, options));
    }

    this.#recordHealth(indexId, "HEALTHY", "Index synchronized");
    this.#emitAudit("INDEX_SYNCHRONIZED", { indexId });

    return true;
  }

  async optimizeIndex(indexId, options = {}) {
    const index = this.#requireActiveIndex(indexId);
    const provider = this.#resolveProvider(index.provider);

    if (provider.optimizeIndex) {
      await provider.optimizeIndex(this.#buildProviderPayload(index, options));
    }

    this.#updateStatistics(indexId, {
      optimizationCount: 1,
      lastOptimizedAt: this.#now()
    });

    this.#emitAudit("INDEX_OPTIMIZED", { indexId });

    return true;
  }

  async validateIndex(indexId) {
    const index = this.#requireIndex(indexId);

    const diagnostics = {
      indexId,
      valid: true,
      errors: [],
      warnings: [],
      checkedAt: this.#now()
    };

    try {
      this.#validateIndexDefinition(index);
    } catch (error) {
      diagnostics.valid = false;
      diagnostics.errors.push(error.message);
    }

    const provider = this.#resolveProvider(index.provider);

    if (provider.validateIndex) {
      const providerDiagnostics = await provider.validateIndex(this.#buildProviderPayload(index));
      diagnostics.errors.push(...(providerDiagnostics.errors || []));
      diagnostics.warnings.push(...(providerDiagnostics.warnings || []));
      diagnostics.valid = diagnostics.valid && providerDiagnostics.valid !== false;
    }

    this.#recordHealth(
      indexId,
      diagnostics.valid ? "HEALTHY" : "INVALID",
      diagnostics.valid ? "Index validation passed" : "Index validation failed"
    );

    this.#emitAudit("INDEX_VALIDATED", { indexId, valid: diagnostics.valid });

    return diagnostics;
  }

  async diagnoseIndex(indexId) {
    const index = this.#requireIndex(indexId);
    const provider = this.#resolveProvider(index.provider);

    const diagnostics = {
      indexId,
      status: index.status,
      schema: this.indexSchemas.get(indexId),
      statistics: this.indexStatistics.get(indexId),
      health: this.indexHealth.get(indexId),
      versions: this.indexVersions.get(indexId) || [],
      checkedAt: this.#now()
    };

    if (provider.diagnoseIndex) {
      diagnostics.provider = await provider.diagnoseIndex(this.#buildProviderPayload(index));
    }

    this.#emitTelemetry("INDEX_DIAGNOSED", diagnostics);

    return diagnostics;
  }

  async backupIndex(indexId, options = {}) {
    const index = this.#requireActiveIndex(indexId);
    const provider = this.#resolveProvider(index.provider);

    let result = {
      indexId,
      backupId: `${indexId}:${Date.now()}`,
      createdAt: this.#now()
    };

    if (provider.backupIndex) {
      result = await provider.backupIndex(this.#buildProviderPayload(index, options));
    }

    this.#emitAudit("INDEX_BACKED_UP", { indexId, backupId: result.backupId });

    return result;
  }

  async restoreIndex(indexId, backupDescriptor, options = {}) {
    return this.#withIndexLock(indexId, async () => {
      const index = this.#requireIndex(indexId);
      this.#assertObject(backupDescriptor, "backupDescriptor");

      const provider = this.#resolveProvider(index.provider);

      if (provider.restoreIndex) {
        await provider.restoreIndex({
          index: this.#buildProviderPayload(index, options),
          backup: backupDescriptor,
          options
        });
      }

      index.status = "ACTIVE";
      index.updatedAt = this.#now();

      this.#invalidateCache(indexId);
      this.#emitAudit("INDEX_RESTORED", { indexId });

      return true;
    });
  }

  getIndex(indexId) {
    this.#assertString(indexId, "indexId");

    const index = this.indexes.get(indexId);
    if (!index) return null;

    return structuredClone(index);
  }

  listIndexes(filter = {}) {
    const indexes = Array.from(this.indexes.values());

    return indexes
      .filter((index) => {
        if (filter.type && index.type !== filter.type) return false;
        if (filter.domain && index.domain !== filter.domain) return false;
        if (filter.status && index.status !== filter.status) return false;
        if (filter.provider && index.provider !== filter.provider) return false;
        return true;
      })
      .map((index) => structuredClone(index));
  }

  getIndexStatistics(indexId) {
    this.#requireIndex(indexId);
    return structuredClone(this.indexStatistics.get(indexId));
  }

  getIndexHealth(indexId) {
    this.#requireIndex(indexId);
    return structuredClone(this.indexHealth.get(indexId));
  }

  getIndexVersions(indexId) {
    this.#requireIndex(indexId);
    return structuredClone(this.indexVersions.get(indexId) || []);
  }

  resolveQueryOptimizationHints(indexId, queryContext = {}) {
    const index = this.#requireActiveIndex(indexId);

    return {
      indexId,
      type: index.type,
      fields: index.schema.fields,
      partitioning: index.partitioning,
      sharding: index.sharding,
      replication: index.replication,
      ranking: index.ranking,
      semantic: index.semantic,
      vector: index.vector,
      fullText: index.fullText,
      metadata: index.metadata,
      provider: index.provider,
      queryContext
    };
  }

  async executeExtension(extensionName, payload = {}) {
    this.#assertString(extensionName, "extensionName");

    const extension = this.extensions.get(extensionName);
    if (!extension || typeof extension.execute !== "function") {
      throw new Error(`Indexing extension not executable: ${extensionName}`);
    }

    const result = await extension.execute({
      payload,
      engine: this.#extensionApi()
    });

    this.#emitAudit("INDEX_EXTENSION_EXECUTED", { extensionName });

    return result;
  }

  #normalizeIndexDefinition(definition) {
    return {
      id: definition.id,
      name: definition.name || definition.id,
      version: definition.version || "1.0.0",
      type: definition.type || "metadata",
      domain: definition.domain || "scoring",
      provider: definition.provider || "default",
      schema: this.#normalizeSchema(definition.schema),
      metadata: definition.metadata || {},
      lifecycle: definition.lifecycle || {},
      partitioning: definition.partitioning || { enabled: false },
      sharding: definition.sharding || { enabled: false },
      replication: definition.replication || { enabled: false },
      distributed: Boolean(definition.distributed),
      federated: Boolean(definition.federated),
      hierarchical: Boolean(definition.hierarchical),
      graph: definition.graph || { enabled: definition.type === "graph" },
      vector: definition.vector || { enabled: definition.type === "vector" },
      semantic: definition.semantic || { enabled: definition.type === "semantic" },
      fullText: definition.fullText || { enabled: definition.type === "full-text" },
      compression: definition.compression || { enabled: false },
      serialization: definition.serialization || { format: "json" },
      ranking: definition.ranking || {},
      consistency: definition.consistency || { level: "strong" },
      governance: definition.governance || {},
      compliance: definition.compliance || {},
      audit: definition.audit || { enabled: true },
      telemetry: definition.telemetry || { enabled: true },
      scheduling: definition.scheduling || {},
      sources: Array.isArray(definition.sources) ? definition.sources : [],
      tags: Array.isArray(definition.tags) ? definition.tags : []
    };
  }

  #normalizeSchema(schema = {}) {
    return {
      fields: Array.isArray(schema.fields) ? schema.fields : [],
      primaryKey: schema.primaryKey || "id",
      indexes: Array.isArray(schema.indexes) ? schema.indexes : [],
      analyzers: schema.analyzers || {},
      normalizers: schema.normalizers || {},
      validators: schema.validators || {},
      mappings: schema.mappings || {}
    };
  }

  #validateIndexDefinition(index) {
    this.#assertString(index.id, "index.id");
    this.#assertString(index.name, "index.name");
    this.#assertString(index.version, "index.version");
    this.#assertString(index.type, "index.type");
    this.#assertString(index.provider, "index.provider");

    if (!index.schema || !Array.isArray(index.schema.fields)) {
      throw new Error(`Invalid index schema for index: ${index.id}`);
    }

    if (!index.schema.primaryKey) {
      throw new Error(`Missing primary key for index: ${index.id}`);
    }

    if (!this.indexProviders.has(index.provider) && index.provider !== "default") {
      throw new Error(`Unknown index provider: ${index.provider}`);
    }

    return true;
  }

  #normalizeDocuments(documents, index) {
    if (!Array.isArray(documents)) {
      throw new Error("documents must be an array");
    }

    return documents.map((document) => {
      const normalized = { ...document };

      for (const field of index.schema.fields) {
        if (field.name && field.defaultValue !== undefined && normalized[field.name] === undefined) {
          normalized[field.name] = field.defaultValue;
        }

        if (field.name && field.normalizer && typeof field.normalizer === "function") {
          normalized[field.name] = field.normalizer(normalized[field.name]);
        }
      }

      return normalized;
    });
  }

  #validateDocuments(documents, index) {
    for (const document of documents) {
      if (document[index.schema.primaryKey] === undefined || document[index.schema.primaryKey] === null) {
        throw new Error(`Document missing primary key: ${index.schema.primaryKey}`);
      }

      for (const field of index.schema.fields) {
        if (field.required && document[field.name] === undefined) {
          throw new Error(`Document missing required field: ${field.name}`);
        }

        if (field.validate && typeof field.validate === "function") {
          const valid = field.validate(document[field.name], document);
          if (!valid) {
            throw new Error(`Document validation failed for field: ${field.name}`);
          }
        }
      }
    }

    return true;
  }

  #resolveProvider(providerName) {
    if (this.indexProviders.has(providerName)) {
      return this.indexProviders.get(providerName);
    }

    if (providerName === "default") {
      return {};
    }

    throw new Error(`Index provider not found: ${providerName}`);
  }

  #requireIndex(indexId) {
    this.#assertString(indexId, "indexId");

    const index = this.indexes.get(indexId);
    if (!index) {
      throw new Error(`Index not found: ${indexId}`);
    }

    return index;
  }

  #requireActiveIndex(indexId) {
    const index = this.#requireIndex(indexId);

    if (index.status !== "ACTIVE" && index.status !== "DEGRADED") {
      throw new Error(`Index is not active: ${indexId}`);
    }

    return index;
  }

  #validateLifecycle(currentStatus, allowedStatuses, action) {
    if (!allowedStatuses.includes(currentStatus)) {
      throw new Error(`Cannot ${action} index from status: ${currentStatus}`);
    }
  }

  async #withIndexLock(indexId, operation) {
    while (this.indexLocks.get(indexId)) {
      await this.indexLocks.get(indexId);
    }

    let release;
    const lock = new Promise((resolve) => {
      release = resolve;
    });

    this.indexLocks.set(indexId, lock);

    try {
      return await operation();
    } finally {
      this.indexLocks.delete(indexId);
      release();
    }
  }

  #buildProviderPayload(index, options = {}) {
    return {
      id: index.id,
      name: index.name,
      version: index.version,
      type: index.type,
      domain: index.domain,
      schema: index.schema,
      metadata: index.metadata,
      partitioning: index.partitioning,
      sharding: index.sharding,
      replication: index.replication,
      distributed: index.distributed,
      federated: index.federated,
      hierarchical: index.hierarchical,
      graph: index.graph,
      vector: index.vector,
      semantic: index.semantic,
      fullText: index.fullText,
      compression: index.compression,
      serialization: index.serialization,
      consistency: index.consistency,
      sources: index.sources,
      options
    };
  }

  async #postIndexingIntegrations(indexId, documents, options) {
    if (this.searchEngine?.refreshIndex) {
      await this.searchEngine.refreshIndex(indexId, documents, options);
    }

    if (this.queryEngine?.invalidatePlans) {
      await this.queryEngine.invalidatePlans({ indexId });
    }

    if (this.lineageEngine?.recordIndexingLineage) {
      await this.lineageEngine.recordIndexingLineage({
        indexId,
        documentCount: documents.length,
        timestamp: this.#now()
      });
    }

    if (this.dependencyGraphEngine?.refreshDependencies) {
      await this.dependencyGraphEngine.refreshDependencies({ indexId });
    }

    this.#invalidateCache(indexId);
  }

  #syncCatalog(indexId) {
    const index = this.indexes.get(indexId);

    if (this.catalogEngine?.registerIndex) {
      this.catalogEngine.registerIndex(structuredClone(index));
    }

    if (this.metadataEngine?.setMetadata) {
      this.metadataEngine.setMetadata(indexId, {
        type: "scoring-index",
        indexType: index.type,
        domain: index.domain,
        provider: index.provider,
        version: index.version,
        updatedAt: this.#now()
      });
    }
  }

  #appendVersion(indexId, definition) {
    const versions = this.indexVersions.get(indexId) || [];
    versions.push({
      version: definition.version,
      definition: structuredClone(definition),
      createdAt: this.#now()
    });

    this.indexVersions.set(indexId, versions);
  }

  #updateStatistics(indexId, patch) {
    const current = this.indexStatistics.get(indexId) || this.#initialStatistics();

    const next = {
      ...current,
      totalIndexedDocuments:
        current.totalIndexedDocuments + (patch.indexedDocuments || 0),
      reindexCount:
        current.reindexCount + (patch.reindexCount || 0),
      partialReindexCount:
        current.partialReindexCount + (patch.partialReindexCount || 0),
      optimizationCount:
        current.optimizationCount + (patch.optimizationCount || 0),
      lastIndexingMode: patch.lastIndexingMode || current.lastIndexingMode,
      lastIndexedAt: patch.lastIndexedAt || current.lastIndexedAt,
      lastReindexedAt: patch.lastReindexedAt || current.lastReindexedAt,
      lastPartialReindexedAt:
        patch.lastPartialReindexedAt || current.lastPartialReindexedAt,
      lastOptimizedAt: patch.lastOptimizedAt || current.lastOptimizedAt,
      updatedAt: this.#now()
    };

    this.indexStatistics.set(indexId, next);
    this.#emitTelemetry("INDEX_STATISTICS_UPDATED", { indexId, statistics: next });
  }

  #recordHealth(indexId, status, message) {
    this.indexHealth.set(indexId, {
      status,
      message,
      checkedAt: this.#now()
    });

    if (this.monitoring?.recordHealth) {
      this.monitoring.recordHealth({
        component: "ScoringEngineIndexingEngine",
        indexId,
        status,
        message
      });
    }
  }

  #invalidateCache(indexId) {
    if (this.cache?.invalidate) {
      this.cache.invalidate(`scoring:index:${indexId}`);
      this.cache.invalidate(`scoring:index:${indexId}:queries`);
      this.cache.invalidate(`scoring:index:${indexId}:statistics`);
    }
  }

  #initialStatistics() {
    return {
      totalIndexedDocuments: 0,
      reindexCount: 0,
      partialReindexCount: 0,
      optimizationCount: 0,
      lastIndexingMode: null,
      lastIndexedAt: null,
      lastReindexedAt: null,
      lastPartialReindexedAt: null,
      lastOptimizedAt: null,
      createdAt: this.#now(),
      updatedAt: this.#now()
    };
  }

  #initialHealth() {
    return {
      status: "UNKNOWN",
      message: "Index defined but not yet checked",
      checkedAt: this.#now()
    };
  }

  #nextVersion(version) {
    const parts = String(version).split(".").map((part) => Number(part));
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;

    return `${major}.${minor}.${patch}`;
  }

  #extensionApi() {
    return Object.freeze({
      defineIndex: this.defineIndex.bind(this),
      createIndex: this.createIndex.bind(this),
      updateIndex: this.updateIndex.bind(this),
      deleteIndex: this.deleteIndex.bind(this),
      indexDocuments: this.indexDocuments.bind(this),
      reindex: this.reindex.bind(this),
      partialReindex: this.partialReindex.bind(this),
      synchronizeIndex: this.synchronizeIndex.bind(this),
      optimizeIndex: this.optimizeIndex.bind(this),
      validateIndex: this.validateIndex.bind(this),
      diagnoseIndex: this.diagnoseIndex.bind(this),
      getIndex: this.getIndex.bind(this),
      listIndexes: this.listIndexes.bind(this),
      getIndexStatistics: this.getIndexStatistics.bind(this),
      getIndexHealth: this.getIndexHealth.bind(this),
      getIndexVersions: this.getIndexVersions.bind(this)
    });
  }

  #emitAudit(event, payload) {
    if (this.audit?.record) {
      this.audit.record({
        component: "ScoringEngineIndexingEngine",
        event,
        payload,
        timestamp: this.#now()
      });
    }

    if (this.logger?.info) {
      this.logger.info(`[ScoringEngineIndexingEngine] ${event}`, payload);
    }
  }

  #emitTelemetry(event, payload) {
    if (this.telemetry?.emit) {
      this.telemetry.emit({
        component: "ScoringEngineIndexingEngine",
        event,
        payload,
        timestamp: this.#now()
      });
    }
  }

  #assertString(value, name) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`${name} must be a non-empty string`);
    }
  }

  #assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${name} must be an object`);
    }
  }

  #now() {
    return new Date().toISOString();
  }
}