/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File: AIKnowledgeMetadataManager.js
 * Path: src/components/enterprise/ai/core/
 *
 * Responsibility:
 * Centralized enterprise metadata management for AI Knowledge Layer objects.
 *
 * This component does not perform AI inference, retrieval, embedding, RAG,
 * prompt management, reasoning, provider calls, or business logic.
 */

class AIKnowledgeMetadataManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'ai-knowledge-metadata-manager';
    this.version = options.version || '1.0.0';

    this.schemas = new Map();
    this.definitions = new Map();
    this.metadata = new Map();
    this.indexes = new Map();
    this.relationships = new Map();
    this.snapshots = new Map();
    this.auditLog = [];

    this.config = Object.freeze({
      strictValidation: options.strictValidation ?? true,
      normalizeKeys: options.normalizeKeys ?? true,
      enableAudit: options.enableAudit ?? true,
      enableVersioning: options.enableVersioning ?? true,
      maxAuditEntries: options.maxAuditEntries ?? 10000,
      defaultTenantId: options.defaultTenantId || 'default',
      defaultClassification: options.defaultClassification || 'internal',
      allowedClassifications: options.allowedClassifications || [
        'public',
        'internal',
        'confidential',
        'restricted'
      ]
    });

    this.eventBus = options.eventBus || null;
    this.clock = options.clock || (() => new Date().toISOString());
    this.idFactory = options.idFactory || (() => crypto.randomUUID());

    this.registerDefaultSchema();
  }

  registerDefaultSchema() {
    this.registerSchema({
      schemaId: 'knowledge.metadata.default',
      version: '1.0.0',
      required: ['objectId', 'objectType', 'title'],
      properties: {
        objectId: { type: 'string' },
        objectType: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string', optional: true },
        tags: { type: 'array', optional: true },
        labels: { type: 'object', optional: true },
        attributes: { type: 'object', optional: true },
        properties: { type: 'object', optional: true },
        classification: { type: 'string', optional: true },
        tenantId: { type: 'string', optional: true },
        owner: { type: 'string', optional: true },
        lifecycleState: { type: 'string', optional: true },
        source: { type: 'string', optional: true },
        lineage: { type: 'array', optional: true },
        compliance: { type: 'object', optional: true },
        governance: { type: 'object', optional: true }
      }
    });
  }

  registerSchema(schema) {
    this.assertObject(schema, 'schema');
    this.assertString(schema.schemaId, 'schema.schemaId');

    const normalized = this.normalizeSchema(schema);
    this.schemas.set(normalized.schemaId, normalized);

    this.audit('SCHEMA_REGISTERED', normalized.schemaId, { version: normalized.version });
    this.emit('knowledge.metadata.schema.registered', normalized);

    return normalized;
  }

  getSchema(schemaId) {
    return this.schemas.get(schemaId) || null;
  }

  listSchemas() {
    return Array.from(this.schemas.values());
  }

  registerDefinition(definition) {
    this.assertObject(definition, 'definition');
    this.assertString(definition.definitionId, 'definition.definitionId');

    const normalized = this.deepFreeze({
      definitionId: definition.definitionId,
      name: definition.name || definition.definitionId,
      description: definition.description || '',
      type: definition.type || 'generic',
      appliesTo: Array.isArray(definition.appliesTo) ? definition.appliesTo : [],
      schemaId: definition.schemaId || 'knowledge.metadata.default',
      createdAt: definition.createdAt || this.clock(),
      updatedAt: this.clock(),
      status: definition.status || 'active'
    });

    this.definitions.set(normalized.definitionId, normalized);

    this.audit('DEFINITION_REGISTERED', normalized.definitionId);
    this.emit('knowledge.metadata.definition.registered', normalized);

    return normalized;
  }

  upsertMetadata(input, context = {}) {
    this.assertObject(input, 'metadata');

    const normalized = this.normalizeMetadata(input, context);
    const schema = this.getSchema(normalized.schemaId);

    if (!schema) {
      throw new Error(`Metadata schema not found: ${normalized.schemaId}`);
    }

    const validation = this.validateMetadata(normalized, schema);

    if (!validation.valid && this.config.strictValidation) {
      throw new Error(`Metadata validation failed: ${validation.errors.join('; ')}`);
    }

    const existing = this.metadata.get(normalized.metadataId);
    const nextVersion = this.resolveNextVersion(existing);

    const record = this.deepFreeze({
      ...normalized,
      version: nextVersion,
      validation,
      createdAt: existing?.createdAt || this.clock(),
      updatedAt: this.clock(),
      createdBy: existing?.createdBy || context.actor || 'system',
      updatedBy: context.actor || 'system',
      context: this.normalizeContext(context),
      history: this.buildHistory(existing, normalized, context)
    });

    this.metadata.set(record.metadataId, record);
    this.rebuildIndexesFor(record);

    this.audit(existing ? 'METADATA_UPDATED' : 'METADATA_CREATED', record.metadataId, {
      objectId: record.objectId,
      version: record.version
    });

    this.emit(existing ? 'knowledge.metadata.updated' : 'knowledge.metadata.created', record);

    return record;
  }

  getMetadata(metadataId) {
    return this.metadata.get(metadataId) || null;
  }

  getMetadataByObjectId(objectId, tenantId = this.config.defaultTenantId) {
    return Array.from(this.metadata.values()).filter(
      item => item.objectId === objectId && item.tenantId === tenantId
    );
  }

  removeMetadata(metadataId, context = {}) {
    const existing = this.metadata.get(metadataId);

    if (!existing) {
      return false;
    }

    this.metadata.delete(metadataId);
    this.removeFromIndexes(existing);

    this.audit('METADATA_REMOVED', metadataId, {
      actor: context.actor || 'system'
    });

    this.emit('knowledge.metadata.removed', existing);

    return true;
  }

  validateMetadata(metadata, schemaOrId = metadata.schemaId) {
    const schema = typeof schemaOrId === 'string' ? this.getSchema(schemaOrId) : schemaOrId;

    if (!schema) {
      return {
        valid: false,
        errors: [`Schema not found: ${schemaOrId}`],
        warnings: []
      };
    }

    const errors = [];
    const warnings = [];

    for (const field of schema.required || []) {
      if (
        metadata[field] === undefined ||
        metadata[field] === null ||
        metadata[field] === ''
      ) {
        errors.push(`Missing required field: ${field}`);
      }
    }

    for (const [key, rule] of Object.entries(schema.properties || {})) {
      const value = metadata[key];

      if (value === undefined || value === null) {
        if (!rule.optional && !schema.required?.includes(key)) {
          warnings.push(`Field not provided: ${key}`);
        }
        continue;
      }

      if (!this.matchesType(value, rule.type)) {
        errors.push(`Invalid type for ${key}: expected ${rule.type}`);
      }
    }

    if (!this.config.allowedClassifications.includes(metadata.classification)) {
      errors.push(`Invalid classification: ${metadata.classification}`);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      checkedAt: this.clock()
    };
  }

  classifyMetadata(metadataId, classification, context = {}) {
    if (!this.config.allowedClassifications.includes(classification)) {
      throw new Error(`Unsupported classification: ${classification}`);
    }

    const existing = this.requireMetadata(metadataId);

    return this.upsertMetadata(
      {
        ...existing,
        classification
      },
      context
    );
  }

  addTags(metadataId, tags, context = {}) {
    const existing = this.requireMetadata(metadataId);
    const merged = Array.from(new Set([...(existing.tags || []), ...this.normalizeTags(tags)]));

    return this.upsertMetadata(
      {
        ...existing,
        tags: merged
      },
      context
    );
  }

  removeTags(metadataId, tags, context = {}) {
    const existing = this.requireMetadata(metadataId);
    const removeSet = new Set(this.normalizeTags(tags));

    return this.upsertMetadata(
      {
        ...existing,
        tags: (existing.tags || []).filter(tag => !removeSet.has(tag))
      },
      context
    );
  }

  setLabels(metadataId, labels, context = {}) {
    const existing = this.requireMetadata(metadataId);

    return this.upsertMetadata(
      {
        ...existing,
        labels: this.normalizeObject(labels)
      },
      context
    );
  }

  setAttributes(metadataId, attributes, context = {}) {
    const existing = this.requireMetadata(metadataId);

    return this.upsertMetadata(
      {
        ...existing,
        attributes: this.normalizeObject(attributes)
      },
      context
    );
  }

  setProperties(metadataId, properties, context = {}) {
    const existing = this.requireMetadata(metadataId);

    return this.upsertMetadata(
      {
        ...existing,
        properties: this.normalizeObject(properties)
      },
      context
    );
  }

  linkMetadata(sourceMetadataId, targetMetadataId, relationshipType, context = {}) {
    const source = this.requireMetadata(sourceMetadataId);
    const target = this.requireMetadata(targetMetadataId);

    const relationshipId = this.idFactory();

    const relationship = this.deepFreeze({
      relationshipId,
      sourceMetadataId: source.metadataId,
      targetMetadataId: target.metadataId,
      relationshipType,
      tenantId: source.tenantId,
      createdAt: this.clock(),
      createdBy: context.actor || 'system'
    });

    this.relationships.set(relationshipId, relationship);

    this.audit('RELATIONSHIP_CREATED', relationshipId, {
      sourceMetadataId,
      targetMetadataId,
      relationshipType
    });

    this.emit('knowledge.metadata.relationship.created', relationship);

    return relationship;
  }

  query(criteria = {}) {
    return Array.from(this.metadata.values()).filter(item => {
      if (criteria.tenantId && item.tenantId !== criteria.tenantId) return false;
      if (criteria.objectId && item.objectId !== criteria.objectId) return false;
      if (criteria.objectType && item.objectType !== criteria.objectType) return false;
      if (criteria.classification && item.classification !== criteria.classification) return false;
      if (criteria.lifecycleState && item.lifecycleState !== criteria.lifecycleState) return false;

      if (criteria.tags?.length) {
        const tagSet = new Set(item.tags || []);
        if (!criteria.tags.every(tag => tagSet.has(String(tag).toLowerCase()))) return false;
      }

      if (criteria.labels) {
        for (const [key, value] of Object.entries(criteria.labels)) {
          if (item.labels?.[key] !== value) return false;
        }
      }

      return true;
    });
  }

  search(text, criteria = {}) {
    const needle = String(text || '').toLowerCase();

    return this.query(criteria).filter(item => {
      const searchable = [
        item.metadataId,
        item.objectId,
        item.objectType,
        item.title,
        item.description,
        ...(item.tags || []),
        ...Object.keys(item.labels || {}),
        ...Object.values(item.labels || {})
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(needle);
    });
  }

  createSnapshot(name, context = {}) {
    this.assertString(name, 'snapshot name');

    const snapshotId = this.idFactory();

    const snapshot = this.deepFreeze({
      snapshotId,
      name,
      createdAt: this.clock(),
      createdBy: context.actor || 'system',
      schemas: this.serializeMap(this.schemas),
      definitions: this.serializeMap(this.definitions),
      metadata: this.serializeMap(this.metadata),
      relationships: this.serializeMap(this.relationships)
    });

    this.snapshots.set(snapshotId, snapshot);

    this.audit('SNAPSHOT_CREATED', snapshotId, { name });
    this.emit('knowledge.metadata.snapshot.created', snapshot);

    return snapshot;
  }

  restoreSnapshot(snapshotId, context = {}) {
    const snapshot = this.snapshots.get(snapshotId);

    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    this.schemas = this.deserializeMap(snapshot.schemas);
    this.definitions = this.deserializeMap(snapshot.definitions);
    this.metadata = this.deserializeMap(snapshot.metadata);
    this.relationships = this.deserializeMap(snapshot.relationships);
    this.rebuildAllIndexes();

    this.audit('SNAPSHOT_RESTORED', snapshotId, {
      actor: context.actor || 'system'
    });

    this.emit('knowledge.metadata.snapshot.restored', snapshot);

    return true;
  }

  exportMetadata() {
    return JSON.stringify(
      {
        managerId: this.managerId,
        version: this.version,
        exportedAt: this.clock(),
        schemas: this.serializeMap(this.schemas),
        definitions: this.serializeMap(this.definitions),
        metadata: this.serializeMap(this.metadata),
        relationships: this.serializeMap(this.relationships)
      },
      null,
      2
    );
  }

  importMetadata(serialized, context = {}) {
    const payload = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;

    this.assertObject(payload, 'import payload');

    if (payload.schemas) this.schemas = this.deserializeMap(payload.schemas);
    if (payload.definitions) this.definitions = this.deserializeMap(payload.definitions);
    if (payload.metadata) this.metadata = this.deserializeMap(payload.metadata);
    if (payload.relationships) this.relationships = this.deserializeMap(payload.relationships);

    this.rebuildAllIndexes();

    this.audit('METADATA_IMPORTED', this.managerId, {
      actor: context.actor || 'system'
    });

    this.emit('knowledge.metadata.imported', {
      importedAt: this.clock(),
      actor: context.actor || 'system'
    });

    return this.getStatistics();
  }

  getStatistics() {
    const byClassification = {};
    const byObjectType = {};
    const byTenant = {};

    for (const item of this.metadata.values()) {
      byClassification[item.classification] = (byClassification[item.classification] || 0) + 1;
      byObjectType[item.objectType] = (byObjectType[item.objectType] || 0) + 1;
      byTenant[item.tenantId] = (byTenant[item.tenantId] || 0) + 1;
    }

    return {
      managerId: this.managerId,
      version: this.version,
      schemas: this.schemas.size,
      definitions: this.definitions.size,
      metadataRecords: this.metadata.size,
      relationships: this.relationships.size,
      snapshots: this.snapshots.size,
      auditEntries: this.auditLog.length,
      byClassification,
      byObjectType,
      byTenant,
      generatedAt: this.clock()
    };
  }

  getAuditLog(criteria = {}) {
    return this.auditLog.filter(entry => {
      if (criteria.action && entry.action !== criteria.action) return false;
      if (criteria.entityId && entry.entityId !== criteria.entityId) return false;
      if (criteria.actor && entry.actor !== criteria.actor) return false;
      return true;
    });
  }

  normalizeMetadata(input, context = {}) {
    const objectId = String(input.objectId || '').trim();

    if (!objectId) {
      throw new Error('metadata.objectId is required');
    }

    const tenantId = input.tenantId || context.tenantId || this.config.defaultTenantId;
    const metadataId = input.metadataId || `${tenantId}:${objectId}`;

    return {
      metadataId,
      schemaId: input.schemaId || 'knowledge.metadata.default',
      objectId,
      objectType: String(input.objectType || 'knowledge-object').trim(),
      title: String(input.title || objectId).trim(),
      description: input.description ? String(input.description).trim() : '',
      tags: this.normalizeTags(input.tags || []),
      labels: this.normalizeObject(input.labels || {}),
      attributes: this.normalizeObject(input.attributes || {}),
      properties: this.normalizeObject(input.properties || {}),
      classification: input.classification || this.config.defaultClassification,
      tenantId,
      owner: input.owner || context.actor || 'system',
      lifecycleState: input.lifecycleState || 'active',
      source: input.source || 'internal',
      lineage: Array.isArray(input.lineage) ? input.lineage : [],
      compliance: this.normalizeObject(input.compliance || {}),
      governance: this.normalizeObject(input.governance || {})
    };
  }

  normalizeSchema(schema) {
    return this.deepFreeze({
      schemaId: schema.schemaId,
      version: schema.version || '1.0.0',
      required: Array.isArray(schema.required) ? schema.required : [],
      properties: this.normalizeObject(schema.properties || {}),
      createdAt: schema.createdAt || this.clock(),
      updatedAt: this.clock()
    });
  }

  normalizeTags(tags) {
    if (!Array.isArray(tags)) return [];

    return Array.from(
      new Set(
        tags
          .map(tag => String(tag).trim().toLowerCase())
          .filter(Boolean)
      )
    );
  }

  normalizeObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    const output = {};

    for (const [key, val] of Object.entries(value)) {
      const normalizedKey = this.config.normalizeKeys
        ? String(key).trim()
        : key;

      output[normalizedKey] = val;
    }

    return output;
  }

  normalizeContext(context = {}) {
    return {
      tenantId: context.tenantId || this.config.defaultTenantId,
      actor: context.actor || 'system',
      executionContextId: context.executionContextId || null,
      decisionContextId: context.decisionContextId || null,
      correlationId: context.correlationId || null
    };
  }

  resolveNextVersion(existing) {
    if (!this.config.enableVersioning) {
      return existing?.version || 1;
    }

    return existing ? existing.version + 1 : 1;
  }

  buildHistory(existing, normalized, context) {
    const previousHistory = existing?.history || [];

    return [
      ...previousHistory,
      {
        version: existing ? existing.version + 1 : 1,
        changedAt: this.clock(),
        changedBy: context.actor || 'system',
        lifecycleState: normalized.lifecycleState,
        classification: normalized.classification
      }
    ];
  }

  rebuildIndexesFor(record) {
    this.removeFromIndexes(record);

    this.addToIndex('tenantId', record.tenantId, record.metadataId);
    this.addToIndex('objectType', record.objectType, record.metadataId);
    this.addToIndex('classification', record.classification, record.metadataId);
    this.addToIndex('lifecycleState', record.lifecycleState, record.metadataId);

    for (const tag of record.tags || []) {
      this.addToIndex('tag', tag, record.metadataId);
    }
  }

  rebuildAllIndexes() {
    this.indexes.clear();

    for (const record of this.metadata.values()) {
      this.rebuildIndexesFor(record);
    }
  }

  addToIndex(indexName, value, metadataId) {
    const key = `${indexName}:${value}`;

    if (!this.indexes.has(key)) {
      this.indexes.set(key, new Set());
    }

    this.indexes.get(key).add(metadataId);
  }

  removeFromIndexes(record) {
    for (const index of this.indexes.values()) {
      index.delete(record.metadataId);
    }
  }

  requireMetadata(metadataId) {
    const record = this.getMetadata(metadataId);

    if (!record) {
      throw new Error(`Metadata not found: ${metadataId}`);
    }

    return record;
  }

  matchesType(value, expectedType) {
    if (expectedType === 'array') return Array.isArray(value);
    if (expectedType === 'object') return value !== null && typeof value === 'object' && !Array.isArray(value);
    return typeof value === expectedType;
  }

  serializeMap(map) {
    return Array.from(map.entries());
  }

  deserializeMap(entries) {
    return new Map(entries);
  }

  audit(action, entityId, details = {}) {
    if (!this.config.enableAudit) return;

    this.auditLog.push(
      Object.freeze({
        action,
        entityId,
        details,
        timestamp: this.clock(),
        actor: details.actor || 'system'
      })
    );

    if (this.auditLog.length > this.config.maxAuditEntries) {
      this.auditLog.shift();
    }
  }

  emit(eventName, payload) {
    if (!this.eventBus || typeof this.eventBus.emit !== 'function') {
      return;
    }

    this.eventBus.emit(eventName, {
      managerId: this.managerId,
      timestamp: this.clock(),
      payload
    });
  }

  assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${name} must be an object`);
    }
  }

  assertString(value, name) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`${name} must be a non-empty string`);
    }
  }

  deepFreeze(value) {
    if (!value || typeof value !== 'object') {
      return value;
    }

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      if (
        value[key] &&
        typeof value[key] === 'object' &&
        !Object.isFrozen(value[key])
      ) {
        this.deepFreeze(value[key]);
      }
    }

    return value;
  }
}

export default AIKnowledgeMetadataManager;