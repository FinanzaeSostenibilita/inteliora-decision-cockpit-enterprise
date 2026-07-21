/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeRegistry.js
 *
 * Central Enterprise Knowledge Registry.
 * Single source of truth for registered knowledge objects.
 *
 * Scope:
 * - registry only
 * - no AI inference
 * - no retrieval
 * - no embedding
 * - no RAG
 * - no provider interaction
 */

export class AIKnowledgeRegistry {
  static DEFAULT_TENANT_ID = "default";
  static DEFAULT_SPACE_ID = "global";
  static CURRENT_SCHEMA_VERSION = "1.0.0";

  constructor(options = {}) {
    this.registryId = options.registryId || "inteliora-ai-knowledge-registry";
    this.schemaVersion = options.schemaVersion || AIKnowledgeRegistry.CURRENT_SCHEMA_VERSION;

    this.clock = options.clock || (() => new Date().toISOString());
    this.idGenerator =
      options.idGenerator ||
      (() =>
        `kn_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 12)}`);

    this.logger = options.logger || null;

    this.entities = new Map();
    this.indexes = {
      byTenant: new Map(),
      bySpace: new Map(),
      byDomain: new Map(),
      byType: new Map(),
      bySource: new Map(),
      byStatus: new Map(),
      byTag: new Map(),
      byExternalRef: new Map(),
      byCollection: new Map()
    };

    this.relationships = new Map();
    this.history = [];
    this.events = [];
    this.listeners = new Map();
    this.snapshots = new Map();

    this.version = 1;
    this.operationQueue = Promise.resolve();

    this.config = Object.freeze({
      maxHistoryEntries: options.maxHistoryEntries || 10000,
      maxEvents: options.maxEvents || 5000,
      strictValidation: options.strictValidation !== false,
      enableHistory: options.enableHistory !== false,
      enableEvents: options.enableEvents !== false,
      allowOverwrite: options.allowOverwrite === true
    });
  }

  async register(entityInput, context = {}) {
    return this.#exclusive(async () => {
      const entity = this.#normalizeEntity(entityInput, context);
      this.#validateEntity(entity);

      if (this.entities.has(entity.id) && !this.config.allowOverwrite) {
        throw this.#error("REGISTRY_ENTITY_ALREADY_EXISTS", `Entity already exists: ${entity.id}`);
      }

      const previous = this.entities.get(entity.id) || null;

      if (previous) {
        this.#removeFromIndexes(previous);
      }

      this.entities.set(entity.id, Object.freeze(entity));
      this.#addToIndexes(entity);

      this.version += 1;

      this.#recordHistory("REGISTER_ENTITY", entity.id, previous, entity, context);
      this.#emit("knowledge.registry.entity.registered", {
        entityId: entity.id,
        tenantId: entity.tenantId,
        spaceId: entity.spaceId,
        type: entity.type
      });

      return this.#clone(entity);
    });
  }

  async update(entityId, patch = {}, context = {}) {
    return this.#exclusive(async () => {
      const current = this.entities.get(entityId);

      if (!current) {
        throw this.#error("REGISTRY_ENTITY_NOT_FOUND", `Entity not found: ${entityId}`);
      }

      const updated = Object.freeze({
        ...current,
        ...patch,
        id: current.id,
        tenantId: patch.tenantId || current.tenantId,
        spaceId: patch.spaceId || current.spaceId,
        metadata: {
          ...current.metadata,
          ...(patch.metadata || {})
        },
        lifecycle: {
          ...current.lifecycle,
          ...(patch.lifecycle || {}),
          updatedAt: this.clock(),
          updatedBy: context.actor || current.lifecycle.updatedBy || "system"
        },
        registry: {
          ...current.registry,
          version: current.registry.version + 1,
          registryUpdatedAt: this.clock()
        }
      });

      this.#validateEntity(updated);

      this.#removeFromIndexes(current);
      this.entities.set(entityId, updated);
      this.#addToIndexes(updated);

      this.version += 1;

      this.#recordHistory("UPDATE_ENTITY", entityId, current, updated, context);
      this.#emit("knowledge.registry.entity.updated", {
        entityId,
        tenantId: updated.tenantId,
        spaceId: updated.spaceId,
        version: updated.registry.version
      });

      return this.#clone(updated);
    });
  }

  async unregister(entityId, context = {}) {
    return this.#exclusive(async () => {
      const current = this.entities.get(entityId);

      if (!current) {
        throw this.#error("REGISTRY_ENTITY_NOT_FOUND", `Entity not found: ${entityId}`);
      }

      this.#removeFromIndexes(current);
      this.entities.delete(entityId);
      this.relationships.delete(entityId);

      for (const [sourceId, links] of this.relationships.entries()) {
        this.relationships.set(
          sourceId,
          links.filter((link) => link.targetId !== entityId)
        );
      }

      this.version += 1;

      this.#recordHistory("UNREGISTER_ENTITY", entityId, current, null, context);
      this.#emit("knowledge.registry.entity.unregistered", {
        entityId,
        tenantId: current.tenantId,
        spaceId: current.spaceId
      });

      return true;
    });
  }

  get(entityId) {
    const entity = this.entities.get(entityId);
    return entity ? this.#clone(entity) : null;
  }

  exists(entityId) {
    return this.entities.has(entityId);
  }

  resolve(criteria = {}) {
    if (criteria.id) {
      return this.get(criteria.id);
    }

    if (criteria.externalRef) {
      const ids = this.indexes.byExternalRef.get(criteria.externalRef);
      if (!ids || ids.size === 0) return null;
      return this.get([...ids][0]);
    }

    const results = this.query({ ...criteria, limit: 1 });
    return results.items[0] || null;
  }

  discover(criteria = {}) {
    return this.query(criteria);
  }

  query(criteria = {}) {
    let candidateIds = new Set(this.entities.keys());

    const filters = [
      ["tenantId", this.indexes.byTenant],
      ["spaceId", this.indexes.bySpace],
      ["domain", this.indexes.byDomain],
      ["type", this.indexes.byType],
      ["sourceId", this.indexes.bySource],
      ["status", this.indexes.byStatus],
      ["collectionId", this.indexes.byCollection]
    ];

    for (const [key, index] of filters) {
      if (criteria[key]) {
        candidateIds = this.#intersect(candidateIds, index.get(criteria[key]) || new Set());
      }
    }

    if (criteria.tag) {
      candidateIds = this.#intersect(candidateIds, this.indexes.byTag.get(criteria.tag) || new Set());
    }

    let items = [...candidateIds]
      .map((id) => this.entities.get(id))
      .filter(Boolean);

    if (criteria.search) {
      const term = String(criteria.search).toLowerCase();
      items = items.filter((entity) => {
        const searchable = [
          entity.name,
          entity.description,
          entity.type,
          entity.domain,
          ...(entity.tags || [])
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchable.includes(term);
      });
    }

    const offset = Number.isInteger(criteria.offset) ? criteria.offset : 0;
    const limit = Number.isInteger(criteria.limit) ? criteria.limit : items.length;

    return {
      total: items.length,
      offset,
      limit,
      items: items.slice(offset, offset + limit).map((item) => this.#clone(item))
    };
  }

  async addRelationship(sourceId, targetId, relationshipType, metadata = {}, context = {}) {
    return this.#exclusive(async () => {
      if (!this.entities.has(sourceId)) {
        throw this.#error("REGISTRY_SOURCE_ENTITY_NOT_FOUND", `Source entity not found: ${sourceId}`);
      }

      if (!this.entities.has(targetId)) {
        throw this.#error("REGISTRY_TARGET_ENTITY_NOT_FOUND", `Target entity not found: ${targetId}`);
      }

      if (!relationshipType || typeof relationshipType !== "string") {
        throw this.#error("REGISTRY_INVALID_RELATIONSHIP_TYPE", "Relationship type must be a non-empty string");
      }

      const link = Object.freeze({
        id: this.idGenerator(),
        sourceId,
        targetId,
        type: relationshipType,
        metadata: Object.freeze({ ...metadata }),
        createdAt: this.clock(),
        createdBy: context.actor || "system"
      });

      const current = this.relationships.get(sourceId) || [];
      this.relationships.set(sourceId, Object.freeze([...current, link]));

      this.version += 1;

      this.#recordHistory("ADD_RELATIONSHIP", sourceId, null, link, context);
      this.#emit("knowledge.registry.relationship.added", {
        sourceId,
        targetId,
        relationshipType
      });

      return this.#clone(link);
    });
  }

  getRelationships(entityId) {
    return this.#clone(this.relationships.get(entityId) || []);
  }

  getStatistics() {
    return {
      registryId: this.registryId,
      schemaVersion: this.schemaVersion,
      version: this.version,
      entities: this.entities.size,
      relationships: [...this.relationships.values()].reduce((sum, list) => sum + list.length, 0),
      tenants: this.indexes.byTenant.size,
      spaces: this.indexes.bySpace.size,
      domains: this.indexes.byDomain.size,
      types: this.indexes.byType.size,
      sources: this.indexes.bySource.size,
      collections: this.indexes.byCollection.size,
      historyEntries: this.history.length,
      events: this.events.length,
      generatedAt: this.clock()
    };
  }

  createSnapshot(snapshotId = null) {
    const id = snapshotId || `snapshot_${this.version}_${Date.now()}`;

    const snapshot = Object.freeze({
      id,
      registryId: this.registryId,
      schemaVersion: this.schemaVersion,
      version: this.version,
      createdAt: this.clock(),
      entities: [...this.entities.values()].map((entity) => this.#clone(entity)),
      relationships: [...this.relationships.entries()].map(([sourceId, links]) => ({
        sourceId,
        links: this.#clone(links)
      }))
    });

    this.snapshots.set(id, snapshot);

    this.#emit("knowledge.registry.snapshot.created", { snapshotId: id });

    return this.#clone(snapshot);
  }

  async restoreSnapshot(snapshotId, context = {}) {
    return this.#exclusive(async () => {
      const snapshot = this.snapshots.get(snapshotId);

      if (!snapshot) {
        throw this.#error("REGISTRY_SNAPSHOT_NOT_FOUND", `Snapshot not found: ${snapshotId}`);
      }

      this.entities.clear();
      this.relationships.clear();
      this.#resetIndexes();

      for (const entity of snapshot.entities) {
        const frozen = Object.freeze(this.#clone(entity));
        this.entities.set(frozen.id, frozen);
        this.#addToIndexes(frozen);
      }

      for (const entry of snapshot.relationships) {
        this.relationships.set(entry.sourceId, Object.freeze(this.#clone(entry.links)));
      }

      this.version += 1;

      this.#recordHistory("RESTORE_SNAPSHOT", snapshotId, null, snapshot, context);
      this.#emit("knowledge.registry.snapshot.restored", { snapshotId });

      return true;
    });
  }

  export() {
    return JSON.stringify(
      {
        registryId: this.registryId,
        schemaVersion: this.schemaVersion,
        version: this.version,
        exportedAt: this.clock(),
        entities: [...this.entities.values()],
        relationships: [...this.relationships.entries()],
        history: this.history
      },
      null,
      2
    );
  }

  async import(serializedRegistry, context = {}) {
    return this.#exclusive(async () => {
      const parsed =
        typeof serializedRegistry === "string"
          ? JSON.parse(serializedRegistry)
          : serializedRegistry;

      if (!parsed || !Array.isArray(parsed.entities)) {
        throw this.#error("REGISTRY_IMPORT_INVALID_PAYLOAD", "Invalid registry import payload");
      }

      this.entities.clear();
      this.relationships.clear();
      this.#resetIndexes();

      for (const rawEntity of parsed.entities) {
        const entity = Object.freeze(this.#normalizeEntity(rawEntity, context));
        this.#validateEntity(entity);
        this.entities.set(entity.id, entity);
        this.#addToIndexes(entity);
      }

      if (Array.isArray(parsed.relationships)) {
        for (const [sourceId, links] of parsed.relationships) {
          this.relationships.set(sourceId, Object.freeze(this.#clone(links || [])));
        }
      }

      this.version += 1;

      this.#recordHistory("IMPORT_REGISTRY", this.registryId, null, parsed, context);
      this.#emit("knowledge.registry.imported", {
        entities: this.entities.size
      });

      return this.getStatistics();
    });
  }

  on(eventName, handler) {
    if (typeof handler !== "function") {
      throw this.#error("REGISTRY_INVALID_EVENT_HANDLER", "Event handler must be a function");
    }

    const handlers = this.listeners.get(eventName) || new Set();
    handlers.add(handler);
    this.listeners.set(eventName, handlers);

    return () => handlers.delete(handler);
  }

  clear() {
    this.entities.clear();
    this.relationships.clear();
    this.history = [];
    this.events = [];
    this.snapshots.clear();
    this.#resetIndexes();
    this.version += 1;
  }

  #normalizeEntity(input, context) {
    if (!input || typeof input !== "object") {
      throw this.#error("REGISTRY_INVALID_ENTITY", "Entity must be an object");
    }

    const now = this.clock();

    return {
      id: input.id || this.idGenerator(),
      tenantId: input.tenantId || context.tenantId || AIKnowledgeRegistry.DEFAULT_TENANT_ID,
      spaceId: input.spaceId || context.spaceId || AIKnowledgeRegistry.DEFAULT_SPACE_ID,
      collectionId: input.collectionId || null,
      sourceId: input.sourceId || null,
      externalRef: input.externalRef || null,
      type: input.type,
      name: input.name,
      description: input.description || "",
      domain: input.domain || "general",
      status: input.status || "active",
      tags: Array.isArray(input.tags) ? [...new Set(input.tags)] : [],
      metadata: Object.freeze({
        ...(input.metadata || {})
      }),
      lifecycle: Object.freeze({
        createdAt: input.lifecycle?.createdAt || now,
        createdBy: input.lifecycle?.createdBy || context.actor || "system",
        updatedAt: input.lifecycle?.updatedAt || now,
        updatedBy: input.lifecycle?.updatedBy || context.actor || "system",
        archivedAt: input.lifecycle?.archivedAt || null,
        archivedBy: input.lifecycle?.archivedBy || null
      }),
      registry: Object.freeze({
        registryId: this.registryId,
        schemaVersion: this.schemaVersion,
        version: input.registry?.version || 1,
        registryCreatedAt: input.registry?.registryCreatedAt || now,
        registryUpdatedAt: now
      })
    };
  }

  #validateEntity(entity) {
    const required = ["id", "tenantId", "spaceId", "type", "name", "domain", "status"];

    for (const field of required) {
      if (!entity[field] || typeof entity[field] !== "string") {
        throw this.#error("REGISTRY_ENTITY_VALIDATION_FAILED", `Invalid or missing field: ${field}`);
      }
    }

    if (!Array.isArray(entity.tags)) {
      throw this.#error("REGISTRY_ENTITY_VALIDATION_FAILED", "Entity tags must be an array");
    }

    return true;
  }

  #addToIndexes(entity) {
    this.#index(this.indexes.byTenant, entity.tenantId, entity.id);
    this.#index(this.indexes.bySpace, entity.spaceId, entity.id);
    this.#index(this.indexes.byDomain, entity.domain, entity.id);
    this.#index(this.indexes.byType, entity.type, entity.id);
    this.#index(this.indexes.byStatus, entity.status, entity.id);

    if (entity.sourceId) this.#index(this.indexes.bySource, entity.sourceId, entity.id);
    if (entity.externalRef) this.#index(this.indexes.byExternalRef, entity.externalRef, entity.id);
    if (entity.collectionId) this.#index(this.indexes.byCollection, entity.collectionId, entity.id);

    for (const tag of entity.tags) {
      this.#index(this.indexes.byTag, tag, entity.id);
    }
  }

  #removeFromIndexes(entity) {
    for (const index of Object.values(this.indexes)) {
      for (const [key, ids] of index.entries()) {
        ids.delete(entity.id);
        if (ids.size === 0) index.delete(key);
      }
    }
  }

  #index(index, key, id) {
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(id);
  }

  #resetIndexes() {
    this.indexes = {
      byTenant: new Map(),
      bySpace: new Map(),
      byDomain: new Map(),
      byType: new Map(),
      bySource: new Map(),
      byStatus: new Map(),
      byTag: new Map(),
      byExternalRef: new Map(),
      byCollection: new Map()
    };
  }

  #intersect(left, right) {
    return new Set([...left].filter((item) => right.has(item)));
  }

  #recordHistory(action, entityId, before, after, context) {
    if (!this.config.enableHistory) return;

    this.history.push(
      Object.freeze({
        id: this.idGenerator(),
        action,
        entityId,
        before: this.#clone(before),
        after: this.#clone(after),
        context: this.#clone(context),
        registryVersion: this.version,
        timestamp: this.clock()
      })
    );

    if (this.history.length > this.config.maxHistoryEntries) {
      this.history.shift();
    }
  }

  #emit(eventName, payload) {
    if (!this.config.enableEvents) return;

    const event = Object.freeze({
      id: this.idGenerator(),
      name: eventName,
      payload: this.#clone(payload),
      registryVersion: this.version,
      timestamp: this.clock()
    });

    this.events.push(event);

    if (this.events.length > this.config.maxEvents) {
      this.events.shift();
    }

    const handlers = this.listeners.get(eventName) || new Set();

    for (const handler of handlers) {
      try {
        handler(this.#clone(event));
      } catch (error) {
        this.#log("error", "Registry event handler failed", {
          eventName,
          error: error.message
        });
      }
    }
  }

  #exclusive(operation) {
    const next = this.operationQueue.then(operation, operation);
    this.operationQueue = next.catch(() => undefined);
    return next;
  }

  #clone(value) {
    if (value === null || value === undefined) return value;
    return JSON.parse(JSON.stringify(value));
  }

  #error(code, message) {
    const error = new Error(message);
    error.code = code;
    error.registryId = this.registryId;
    return error;
  }

  #log(level, message, metadata = {}) {
    if (this.logger && typeof this.logger[level] === "function") {
      this.logger[level](message, metadata);
    }
  }
}

export default AIKnowledgeRegistry;