/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeEngine.js
 *
 * Role:
 * Enterprise Knowledge Layer orchestration engine.
 *
 * This component manages knowledge structures, metadata, registries,
 * catalogs, lifecycle, versioning, governance, compliance, events,
 * validation, serialization, import/export and SDK APIs.
 *
 * It does not perform AI inference, retrieval, RAG, embeddings,
 * prompt handling, vector storage, reasoning or provider interaction.
 */

class AIKnowledgeEngine {
  constructor(options = {}) {
    this.engineId = options.engineId || "inteliora-ai-knowledge-engine";
    this.version = options.version || "1.0.0";
    this.environment = options.environment || "enterprise";

    this.clock = options.clock || (() => new Date().toISOString());
    this.idGenerator =
      options.idGenerator ||
      (() =>
        `kg_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 12)}`);

    this.logger = options.logger || console;

    this.defaultTenantId = options.defaultTenantId || "default";
    this.strictValidation = options.strictValidation !== false;

    this.tenants = new Map();
    this.eventSubscribers = new Map();
    this.auditTrail = [];
    this.history = [];
    this.locks = new Map();

    this._initializeTenant(this.defaultTenantId);

    this._emit("knowledge.engine.initialized", {
      engineId: this.engineId,
      version: this.version,
      environment: this.environment
    });
  }

  _initializeTenant(tenantId) {
    if (this.tenants.has(tenantId)) return this.tenants.get(tenantId);

    const tenantState = {
      registry: new Map(),
      catalog: new Map(),
      sources: new Map(),
      domains: new Map(),
      spaces: new Map(),
      collections: new Map(),
      assets: new Map(),
      objects: new Map(),
      relationships: new Map(),
      tags: new Map(),
      classifications: new Map(),
      versions: new Map(),
      lifecycle: new Map(),
      metadataIndex: new Map(),
      createdAt: this.clock(),
      updatedAt: this.clock()
    };

    this.tenants.set(tenantId, tenantState);
    return tenantState;
  }

  _getTenant(tenantId) {
    return this._initializeTenant(tenantId || this.defaultTenantId);
  }

  async _withLock(key, operation) {
    const previous = this.locks.get(key) || Promise.resolve();

    let release;
    const current = new Promise(resolve => {
      release = resolve;
    });

    this.locks.set(key, previous.then(() => current));

    await previous;

    try {
      return await operation();
    } finally {
      release();
      if (this.locks.get(key) === current) {
        this.locks.delete(key);
      }
    }
  }

  _now() {
    return this.clock();
  }

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  _assertObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${label} must be a valid object`);
    }
  }

  _validateRequired(payload, fields, label) {
    for (const field of fields) {
      if (
        payload[field] === undefined ||
        payload[field] === null ||
        payload[field] === ""
      ) {
        throw new Error(`${label}.${field} is required`);
      }
    }
  }

  _normalizeContext(context = {}) {
    return {
      tenantId: context.tenantId || this.defaultTenantId,
      userId: context.userId || "system",
      executionContextId: context.executionContextId || null,
      decisionContextId: context.decisionContextId || null,
      correlationId: context.correlationId || this.idGenerator(),
      timestamp: this._now()
    };
  }

  _baseMetadata(input = {}, context = {}) {
    return {
      id: input.id || this.idGenerator(),
      name: input.name,
      description: input.description || "",
      type: input.type || "knowledge",
      status: input.status || "active",
      owner: input.owner || context.userId || "system",
      tenantId: context.tenantId,
      createdAt: input.createdAt || this._now(),
      updatedAt: this._now(),
      version: input.version || 1,
      tags: Array.isArray(input.tags) ? [...new Set(input.tags)] : [],
      classification: input.classification || "internal",
      domain: input.domain || null,
      space: input.space || null,
      collection: input.collection || null,
      sourceId: input.sourceId || null,
      provenance: input.provenance || {},
      trust: input.trust || {},
      confidence: input.confidence || {},
      freshness: input.freshness || {},
      validation: input.validation || {},
      governance: input.governance || {},
      compliance: input.compliance || {},
      security: input.security || {},
      privacy: input.privacy || {},
      retention: input.retention || {},
      audit: input.audit || {}
    };
  }

  _recordHistory(action, entityType, entityId, context, details = {}) {
    const record = {
      id: this.idGenerator(),
      action,
      entityType,
      entityId,
      tenantId: context.tenantId,
      userId: context.userId,
      executionContextId: context.executionContextId,
      decisionContextId: context.decisionContextId,
      correlationId: context.correlationId,
      timestamp: this._now(),
      details: this._clone(details)
    };

    this.history.push(record);
    this.auditTrail.push(record);
    return record;
  }

  _emit(eventType, payload = {}) {
    const event = {
      id: this.idGenerator(),
      type: eventType,
      timestamp: this._now(),
      payload: this._clone(payload)
    };

    const subscribers = this.eventSubscribers.get(eventType) || [];
    const wildcardSubscribers = this.eventSubscribers.get("*") || [];

    for (const subscriber of [...subscribers, ...wildcardSubscribers]) {
      try {
        subscriber(event);
      } catch (error) {
        this.logger.error("AIKnowledgeEngine event subscriber error", {
          eventType,
          error: error.message
        });
      }
    }

    return event;
  }

  subscribe(eventType, handler) {
    if (typeof handler !== "function") {
      throw new TypeError("handler must be a function");
    }

    if (!this.eventSubscribers.has(eventType)) {
      this.eventSubscribers.set(eventType, []);
    }

    this.eventSubscribers.get(eventType).push(handler);

    return () => {
      const handlers = this.eventSubscribers.get(eventType) || [];
      this.eventSubscribers.set(
        eventType,
        handlers.filter(item => item !== handler)
      );
    };
  }

  async registerKnowledgeAsset(payload, context = {}) {
    this._assertObject(payload, "knowledgeAsset");
    this._validateRequired(payload, ["name"], "knowledgeAsset");

    const ctx = this._normalizeContext(context);

    return this._withLock(`asset:${ctx.tenantId}`, async () => {
      const tenant = this._getTenant(ctx.tenantId);
      const asset = this._baseMetadata(payload, ctx);

      asset.kind = "asset";
      asset.schema = payload.schema || {};
      asset.attributes = payload.attributes || {};
      asset.semanticMetadata = payload.semanticMetadata || {};
      asset.ontologyMetadata = payload.ontologyMetadata || {};
      asset.taxonomyMetadata = payload.taxonomyMetadata || {};
      asset.knowledgeGraphMetadata = payload.knowledgeGraphMetadata || {};
      asset.relationships = Array.isArray(payload.relationships)
        ? payload.relationships
        : [];

      this._validateKnowledgeStructure(asset);

      tenant.assets.set(asset.id, asset);
      tenant.registry.set(asset.id, asset);
      tenant.catalog.set(asset.id, {
        id: asset.id,
        name: asset.name,
        type: asset.type,
        kind: asset.kind,
        domain: asset.domain,
        space: asset.space,
        collection: asset.collection,
        tags: asset.tags,
        classification: asset.classification,
        status: asset.status,
        updatedAt: asset.updatedAt
      });

      this._createVersion(tenant, asset, ctx);
      this._indexMetadata(tenant, asset);

      this._recordHistory("register", "knowledgeAsset", asset.id, ctx, asset);
      this._emit("knowledge.asset.registered", { asset, context: ctx });

      return this._clone(asset);
    });
  }

  async registerKnowledgeObject(payload, context = {}) {
    this._assertObject(payload, "knowledgeObject");
    this._validateRequired(payload, ["name"], "knowledgeObject");

    const ctx = this._normalizeContext(context);

    return this._withLock(`object:${ctx.tenantId}`, async () => {
      const tenant = this._getTenant(ctx.tenantId);
      const object = this._baseMetadata(payload, ctx);

      object.kind = "object";
      object.attributes = payload.attributes || {};
      object.structure = payload.structure || {};
      object.semanticMetadata = payload.semanticMetadata || {};
      object.relationships = Array.isArray(payload.relationships)
        ? payload.relationships
        : [];

      this._validateKnowledgeStructure(object);

      tenant.objects.set(object.id, object);
      tenant.registry.set(object.id, object);

      this._createVersion(tenant, object, ctx);
      this._indexMetadata(tenant, object);

      this._recordHistory("register", "knowledgeObject", object.id, ctx, object);
      this._emit("knowledge.object.registered", { object, context: ctx });

      return this._clone(object);
    });
  }

  async registerSource(payload, context = {}) {
    this._assertObject(payload, "knowledgeSource");
    this._validateRequired(payload, ["name", "sourceType"], "knowledgeSource");

    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    const source = {
      id: payload.id || this.idGenerator(),
      name: payload.name,
      sourceType: payload.sourceType,
      status: payload.status || "active",
      owner: payload.owner || ctx.userId,
      metadata: payload.metadata || {},
      provenance: payload.provenance || {},
      trust: payload.trust || {},
      security: payload.security || {},
      compliance: payload.compliance || {},
      privacy: payload.privacy || {},
      createdAt: payload.createdAt || this._now(),
      updatedAt: this._now(),
      tenantId: ctx.tenantId
    };

    tenant.sources.set(source.id, source);
    this._recordHistory("register", "knowledgeSource", source.id, ctx, source);
    this._emit("knowledge.source.registered", { source, context: ctx });

    return this._clone(source);
  }

  async createDomain(payload, context = {}) {
    return this._createNamedEntity("domains", "knowledge.domain.created", payload, context);
  }

  async createSpace(payload, context = {}) {
    return this._createNamedEntity("spaces", "knowledge.space.created", payload, context);
  }

  async createCollection(payload, context = {}) {
    return this._createNamedEntity(
      "collections",
      "knowledge.collection.created",
      payload,
      context
    );
  }

  async createTag(payload, context = {}) {
    return this._createNamedEntity("tags", "knowledge.tag.created", payload, context);
  }

  async createClassification(payload, context = {}) {
    return this._createNamedEntity(
      "classifications",
      "knowledge.classification.created",
      payload,
      context
    );
  }

  async _createNamedEntity(storeName, eventType, payload, context = {}) {
    this._assertObject(payload, storeName);
    this._validateRequired(payload, ["name"], storeName);

    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    const entity = {
      id: payload.id || this.idGenerator(),
      name: payload.name,
      description: payload.description || "",
      metadata: payload.metadata || {},
      status: payload.status || "active",
      owner: payload.owner || ctx.userId,
      tenantId: ctx.tenantId,
      createdAt: payload.createdAt || this._now(),
      updatedAt: this._now()
    };

    tenant[storeName].set(entity.id, entity);
    this._recordHistory("create", storeName, entity.id, ctx, entity);
    this._emit(eventType, { entity, context: ctx });

    return this._clone(entity);
  }

  async createRelationship(payload, context = {}) {
    this._assertObject(payload, "knowledgeRelationship");
    this._validateRequired(
      payload,
      ["fromId", "toId", "relationshipType"],
      "knowledgeRelationship"
    );

    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    const relationship = {
      id: payload.id || this.idGenerator(),
      fromId: payload.fromId,
      toId: payload.toId,
      relationshipType: payload.relationshipType,
      direction: payload.direction || "directed",
      metadata: payload.metadata || {},
      confidence: payload.confidence || {},
      provenance: payload.provenance || {},
      status: payload.status || "active",
      tenantId: ctx.tenantId,
      createdAt: payload.createdAt || this._now(),
      updatedAt: this._now()
    };

    tenant.relationships.set(relationship.id, relationship);
    this._recordHistory("create", "knowledgeRelationship", relationship.id, ctx, relationship);
    this._emit("knowledge.relationship.created", { relationship, context: ctx });

    return this._clone(relationship);
  }

  async updateKnowledge(id, patch, context = {}) {
    this._assertObject(patch, "knowledgePatch");

    const ctx = this._normalizeContext(context);

    return this._withLock(`knowledge:${ctx.tenantId}:${id}`, async () => {
      const tenant = this._getTenant(ctx.tenantId);
      const existing = tenant.registry.get(id);

      if (!existing) {
        throw new Error(`Knowledge entity not found: ${id}`);
      }

      const updated = {
        ...existing,
        ...patch,
        id: existing.id,
        tenantId: existing.tenantId,
        createdAt: existing.createdAt,
        updatedAt: this._now(),
        version: Number(existing.version || 1) + 1
      };

      this._validateKnowledgeStructure(updated);

      tenant.registry.set(id, updated);

      if (updated.kind === "asset") tenant.assets.set(id, updated);
      if (updated.kind === "object") tenant.objects.set(id, updated);

      tenant.catalog.set(id, {
        id: updated.id,
        name: updated.name,
        type: updated.type,
        kind: updated.kind,
        domain: updated.domain,
        space: updated.space,
        collection: updated.collection,
        tags: updated.tags,
        classification: updated.classification,
        status: updated.status,
        updatedAt: updated.updatedAt
      });

      this._createVersion(tenant, updated, ctx);
      this._indexMetadata(tenant, updated);

      this._recordHistory("update", "knowledge", id, ctx, { before: existing, after: updated });
      this._emit("knowledge.updated", { knowledge: updated, context: ctx });

      return this._clone(updated);
    });
  }

  async transitionLifecycle(id, status, context = {}) {
    if (!status || typeof status !== "string") {
      throw new Error("status must be a valid string");
    }

    return this.updateKnowledge(
      id,
      {
        status,
        lifecycle: {
          status,
          changedAt: this._now()
        }
      },
      context
    );
  }

  getKnowledge(id, context = {}) {
    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);
    const entity = tenant.registry.get(id);

    return entity ? this._clone(entity) : null;
  }

  listCatalog(context = {}) {
    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    return Array.from(tenant.catalog.values()).map(item => this._clone(item));
  }

  searchKnowledge(criteria = {}, context = {}) {
    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    const results = Array.from(tenant.registry.values()).filter(entity => {
      if (criteria.kind && entity.kind !== criteria.kind) return false;
      if (criteria.type && entity.type !== criteria.type) return false;
      if (criteria.status && entity.status !== criteria.status) return false;
      if (criteria.domain && entity.domain !== criteria.domain) return false;
      if (criteria.space && entity.space !== criteria.space) return false;
      if (criteria.collection && entity.collection !== criteria.collection) return false;
      if (criteria.classification && entity.classification !== criteria.classification) return false;

      if (criteria.tag && !entity.tags.includes(criteria.tag)) return false;

      if (criteria.text) {
        const text = String(criteria.text).toLowerCase();
        const searchable = [
          entity.name,
          entity.description,
          entity.type,
          entity.kind,
          entity.domain,
          entity.space,
          entity.collection,
          ...(entity.tags || [])
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchable.includes(text)) return false;
      }

      return true;
    });

    return results.map(item => this._clone(item));
  }

  queryKnowledge(query = {}, context = {}) {
    return this.searchKnowledge(query, context);
  }

  getVersions(id, context = {}) {
    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    return this._clone(tenant.versions.get(id) || []);
  }

  getHistory(context = {}) {
    const ctx = this._normalizeContext(context);

    return this.history
      .filter(item => item.tenantId === ctx.tenantId)
      .map(item => this._clone(item));
  }

  getAuditTrail(context = {}) {
    const ctx = this._normalizeContext(context);

    return this.auditTrail
      .filter(item => item.tenantId === ctx.tenantId)
      .map(item => this._clone(item));
  }

  validateStructure(entity) {
    this._validateKnowledgeStructure(entity);
    return {
      valid: true,
      validatedAt: this._now()
    };
  }

  _validateKnowledgeStructure(entity) {
    this._assertObject(entity, "knowledgeEntity");
    this._validateRequired(entity, ["id", "name", "kind", "tenantId"], "knowledgeEntity");

    const allowedKinds = new Set(["asset", "object"]);
    if (!allowedKinds.has(entity.kind)) {
      throw new Error(`Unsupported knowledge kind: ${entity.kind}`);
    }

    if (!Array.isArray(entity.tags)) {
      throw new Error("knowledgeEntity.tags must be an array");
    }

    return true;
  }

  _createVersion(tenant, entity, context) {
    const versions = tenant.versions.get(entity.id) || [];

    versions.push({
      version: entity.version,
      entityId: entity.id,
      snapshot: this._clone(entity),
      createdAt: this._now(),
      createdBy: context.userId,
      correlationId: context.correlationId
    });

    tenant.versions.set(entity.id, versions);
  }

  _indexMetadata(tenant, entity) {
    const indexEntry = {
      id: entity.id,
      kind: entity.kind,
      name: entity.name,
      tags: entity.tags,
      domain: entity.domain,
      space: entity.space,
      collection: entity.collection,
      classification: entity.classification,
      sourceId: entity.sourceId,
      updatedAt: entity.updatedAt
    };

    tenant.metadataIndex.set(entity.id, indexEntry);
  }

  exportTenant(context = {}) {
    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    return this._clone({
      engineId: this.engineId,
      version: this.version,
      tenantId: ctx.tenantId,
      exportedAt: this._now(),
      registry: Array.from(tenant.registry.values()),
      catalog: Array.from(tenant.catalog.values()),
      sources: Array.from(tenant.sources.values()),
      domains: Array.from(tenant.domains.values()),
      spaces: Array.from(tenant.spaces.values()),
      collections: Array.from(tenant.collections.values()),
      assets: Array.from(tenant.assets.values()),
      objects: Array.from(tenant.objects.values()),
      relationships: Array.from(tenant.relationships.values()),
      tags: Array.from(tenant.tags.values()),
      classifications: Array.from(tenant.classifications.values()),
      versions: Array.from(tenant.versions.entries()),
      metadataIndex: Array.from(tenant.metadataIndex.values())
    });
  }

  importTenant(snapshot, context = {}) {
    this._assertObject(snapshot, "knowledgeSnapshot");

    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    const importArray = (storeName, values = []) => {
      tenant[storeName].clear();
      for (const item of values) {
        tenant[storeName].set(item.id, item);
      }
    };

    importArray("registry", snapshot.registry);
    importArray("catalog", snapshot.catalog);
    importArray("sources", snapshot.sources);
    importArray("domains", snapshot.domains);
    importArray("spaces", snapshot.spaces);
    importArray("collections", snapshot.collections);
    importArray("assets", snapshot.assets);
    importArray("objects", snapshot.objects);
    importArray("relationships", snapshot.relationships);
    importArray("tags", snapshot.tags);
    importArray("classifications", snapshot.classifications);

    tenant.versions.clear();
    for (const [id, versions] of snapshot.versions || []) {
      tenant.versions.set(id, versions);
    }

    tenant.metadataIndex.clear();
    for (const item of snapshot.metadataIndex || []) {
      tenant.metadataIndex.set(item.id, item);
    }

    tenant.updatedAt = this._now();

    this._recordHistory("import", "tenantKnowledgeSnapshot", ctx.tenantId, ctx, {
      importedAt: tenant.updatedAt
    });

    this._emit("knowledge.tenant.imported", {
      tenantId: ctx.tenantId,
      context: ctx
    });

    return {
      imported: true,
      tenantId: ctx.tenantId,
      importedAt: tenant.updatedAt
    };
  }

  serialize(context = {}) {
    return JSON.stringify(this.exportTenant(context));
  }

  deserialize(serializedSnapshot, context = {}) {
    if (typeof serializedSnapshot !== "string") {
      throw new TypeError("serializedSnapshot must be a string");
    }

    return this.importTenant(JSON.parse(serializedSnapshot), context);
  }

  getSDK(context = {}) {
    const ctx = this._normalizeContext(context);

    return Object.freeze({
      registerAsset: payload => this.registerKnowledgeAsset(payload, ctx),
      registerObject: payload => this.registerKnowledgeObject(payload, ctx),
      registerSource: payload => this.registerSource(payload, ctx),
      createDomain: payload => this.createDomain(payload, ctx),
      createSpace: payload => this.createSpace(payload, ctx),
      createCollection: payload => this.createCollection(payload, ctx),
      createTag: payload => this.createTag(payload, ctx),
      createClassification: payload => this.createClassification(payload, ctx),
      createRelationship: payload => this.createRelationship(payload, ctx),
      updateKnowledge: (id, patch) => this.updateKnowledge(id, patch, ctx),
      transitionLifecycle: (id, status) =>
        this.transitionLifecycle(id, status, ctx),
      getKnowledge: id => this.getKnowledge(id, ctx),
      listCatalog: () => this.listCatalog(ctx),
      searchKnowledge: criteria => this.searchKnowledge(criteria, ctx),
      queryKnowledge: query => this.queryKnowledge(query, ctx),
      getVersions: id => this.getVersions(id, ctx),
      getHistory: () => this.getHistory(ctx),
      getAuditTrail: () => this.getAuditTrail(ctx),
      exportTenant: () => this.exportTenant(ctx),
      serialize: () => this.serialize(ctx)
    });
  }

  getEngineStatus(context = {}) {
    const ctx = this._normalizeContext(context);
    const tenant = this._getTenant(ctx.tenantId);

    return {
      engineId: this.engineId,
      version: this.version,
      environment: this.environment,
      tenantId: ctx.tenantId,
      registrySize: tenant.registry.size,
      catalogSize: tenant.catalog.size,
      sources: tenant.sources.size,
      domains: tenant.domains.size,
      spaces: tenant.spaces.size,
      collections: tenant.collections.size,
      assets: tenant.assets.size,
      objects: tenant.objects.size,
      relationships: tenant.relationships.size,
      tags: tenant.tags.size,
      classifications: tenant.classifications.size,
      historyEvents: this.history.filter(item => item.tenantId === ctx.tenantId).length,
      auditEvents: this.auditTrail.filter(item => item.tenantId === ctx.tenantId).length,
      updatedAt: tenant.updatedAt
    };
  }
}

export default AIKnowledgeEngine;
export { AIKnowledgeEngine };