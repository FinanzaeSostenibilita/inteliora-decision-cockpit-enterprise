'use strict';

const { EventEmitter } = require('events');
const crypto = require('crypto');

class AsyncLock {
  constructor() {
    this.queue = Promise.resolve();
  }

  async run(fn) {
    const previous = this.queue;
    let release;
    this.queue = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await fn();
    } finally {
      release();
    }
  }
}

class AIKnowledgeSchemaManager extends EventEmitter {
  constructor(options = {}) {
    super();

    this.options = Object.freeze({
      defaultTenantId: options.defaultTenantId || 'default',
      defaultStatus: options.defaultStatus || 'draft',
      enableHistory: options.enableHistory !== false,
      enableAudit: options.enableAudit !== false,
      enableMetrics: options.enableMetrics !== false,
      maxHistoryEntries: Number.isInteger(options.maxHistoryEntries)
        ? options.maxHistoryEntries
        : 250
    });

    this.schemas = new Map();
    this.catalog = new Map();
    this.history = new Map();
    this.metrics = new Map();
    this.hooks = {
      governance: options.governanceHooks || null,
      compliance: options.complianceHooks || null,
      security: options.securityHooks || null,
      privacy: options.privacyHooks || null
    };

    this.lock = new AsyncLock();
  }

  async registerSchema(schemaDefinition, context = {}) {
    return this.lock.run(async () => {
      const tenantId = this.resolveTenantId(context);
      const normalized = this.normalizeSchema(schemaDefinition, tenantId, context);
      const key = this.keyOf(tenantId, normalized.id);

      if (this.schemas.has(key)) {
        throw new Error(`Schema already registered: ${normalized.id}`);
      }

      await this.executeHooks('beforeRegister', normalized, context);

      this.schemas.set(key, normalized);
      this.indexSchema(normalized);
      this.appendHistory(normalized, 'registered', context);
      this.updateMetrics(tenantId, 'registered');

      this.emit('schema.registered', this.publicView(normalized));
      await this.executeHooks('afterRegister', normalized, context);

      return this.publicView(normalized);
    });
  }

  async updateSchema(schemaId, patch, context = {}) {
    return this.lock.run(async () => {
      const tenantId = this.resolveTenantId(context);
      const key = this.keyOf(tenantId, schemaId);
      const current = this.schemas.get(key);

      if (!current) {
        throw new Error(`Schema not found: ${schemaId}`);
      }

      const updated = this.normalizeSchema(
        {
          ...current,
          ...patch,
          id: current.id,
          tenantId,
          revision: current.revision + 1,
          updatedAt: this.now(),
          updatedBy: context.actor || current.updatedBy || current.createdBy
        },
        tenantId,
        context
      );

      await this.executeHooks('beforeUpdate', updated, context);

      this.removeIndex(current);
      this.schemas.set(key, updated);
      this.indexSchema(updated);
      this.appendHistory(updated, 'updated', context);
      this.updateMetrics(tenantId, 'updated');

      this.emit('schema.updated', this.publicView(updated));
      await this.executeHooks('afterUpdate', updated, context);

      return this.publicView(updated);
    });
  }

  async createRevision(schemaId, revisionPatch = {}, context = {}) {
    return this.updateSchema(
      schemaId,
      {
        ...revisionPatch,
        revisionNote: revisionPatch.revisionNote || context.reason || 'Schema revision'
      },
      context
    );
  }

  async setStatus(schemaId, status, context = {}) {
    const allowed = new Set([
      'draft',
      'review',
      'approved',
      'active',
      'deprecated',
      'archived',
      'retired'
    ]);

    if (!allowed.has(status)) {
      throw new Error(`Unsupported schema status: ${status}`);
    }

    return this.updateSchema(schemaId, { status }, context);
  }

  async approveSchema(schemaId, context = {}) {
    return this.updateSchema(
      schemaId,
      {
        status: 'approved',
        approval: {
          approved: true,
          approvedAt: this.now(),
          approvedBy: context.actor || 'system',
          note: context.reason || null
        }
      },
      context
    );
  }

  async activateSchema(schemaId, context = {}) {
    return this.setStatus(schemaId, 'active', context);
  }

  async deprecateSchema(schemaId, context = {}) {
    return this.setStatus(schemaId, 'deprecated', context);
  }

  async archiveSchema(schemaId, context = {}) {
    return this.setStatus(schemaId, 'archived', context);
  }

  getSchema(schemaId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const schema = this.schemas.get(this.keyOf(tenantId, schemaId));
    return schema ? this.publicView(schema) : null;
  }

  hasSchema(schemaId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    return this.schemas.has(this.keyOf(tenantId, schemaId));
  }

  listSchemas(context = {}) {
    const tenantId = this.resolveTenantId(context);
    return [...this.schemas.values()]
      .filter(schema => schema.tenantId === tenantId)
      .map(schema => this.publicView(schema));
  }

  searchSchemas(query = {}, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const term = String(query.term || '').toLowerCase();

    return [...this.schemas.values()]
      .filter(schema => schema.tenantId === tenantId)
      .filter(schema => {
        if (query.status && schema.status !== query.status) return false;
        if (query.domain && schema.domain !== query.domain) return false;
        if (query.type && schema.type !== query.type) return false;
        if (query.owner && schema.ownership.owner !== query.owner) return false;
        if (query.tag && !schema.tags.includes(query.tag)) return false;

        if (term) {
          const haystack = [
            schema.id,
            schema.name,
            schema.description,
            schema.domain,
            schema.type,
            ...schema.tags
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

          return haystack.includes(term);
        }

        return true;
      })
      .map(schema => this.publicView(schema));
  }

  querySchemas(predicate, context = {}) {
    if (typeof predicate !== 'function') {
      throw new Error('Schema query predicate must be a function');
    }

    const tenantId = this.resolveTenantId(context);

    return [...this.schemas.values()]
      .filter(schema => schema.tenantId === tenantId)
      .filter(schema => predicate(this.publicView(schema)))
      .map(schema => this.publicView(schema));
  }

  getCatalog(context = {}) {
    const tenantId = this.resolveTenantId(context);
    const catalog = this.catalog.get(tenantId);

    if (!catalog) {
      return {
        tenantId,
        domains: {},
        types: {},
        statuses: {},
        owners: {}
      };
    }

    return this.clone(catalog);
  }

  getHistory(schemaId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    return this.clone(this.history.get(this.keyOf(tenantId, schemaId)) || []);
  }

  getMetrics(context = {}) {
    const tenantId = this.resolveTenantId(context);

    return this.clone(
      this.metrics.get(tenantId) || {
        registered: 0,
        updated: 0,
        byStatus: {},
        byDomain: {},
        byType: {},
        lastActivityAt: null
      }
    );
  }

  exportSchemas(context = {}) {
    const tenantId = this.resolveTenantId(context);

    return {
      exportedAt: this.now(),
      tenantId,
      schemas: this.listSchemas({ ...context, tenantId }),
      catalog: this.getCatalog({ ...context, tenantId }),
      metrics: this.getMetrics({ ...context, tenantId })
    };
  }

  async importSchemas(payload, context = {}) {
    if (!payload || !Array.isArray(payload.schemas)) {
      throw new Error('Invalid schema import payload');
    }

    const results = [];

    for (const schema of payload.schemas) {
      const exists = this.hasSchema(schema.id, context);

      if (exists) {
        results.push(await this.updateSchema(schema.id, schema, context));
      } else {
        results.push(await this.registerSchema(schema, context));
      }
    }

    return results;
  }

  serialize(context = {}) {
    return JSON.stringify(this.exportSchemas(context));
  }

  async deserialize(serialized, context = {}) {
    const payload = JSON.parse(serialized);
    return this.importSchemas(payload, context);
  }

  normalizeSchema(input, tenantId, context) {
    if (!input || typeof input !== 'object') {
      throw new Error('Schema definition must be an object');
    }

    const now = this.now();
    const id = input.id || this.generateId(input.name || input.type || 'schema');

    if (!id || typeof id !== 'string') {
      throw new Error('Schema id must be a non-empty string');
    }

    const normalized = {
      id,
      tenantId,
      name: input.name || id,
      description: input.description || '',
      type: input.type || 'knowledge-schema',
      domain: input.domain || 'general',
      version: input.version || '1.0.0',
      revision: Number.isInteger(input.revision) ? input.revision : 1,
      status: input.status || this.options.defaultStatus,
      tags: Array.isArray(input.tags) ? [...new Set(input.tags)] : [],
      definitions: this.clone(input.definitions || {}),
      fields: this.normalizeFields(input.fields || []),
      properties: this.clone(input.properties || {}),
      attributes: this.clone(input.attributes || {}),
      parameters: this.clone(input.parameters || {}),
      variables: this.clone(input.variables || {}),
      profiles: this.clone(input.profiles || []),
      templates: this.clone(input.templates || []),
      presets: this.clone(input.presets || []),
      defaults: this.clone(input.defaults || {}),
      overrides: this.clone(input.overrides || {}),
      inheritance: this.clone(input.inheritance || {}),
      extensions: this.clone(input.extensions || {}),
      dependencies: this.clone(input.dependencies || []),
      references: this.clone(input.references || []),
      compatibility: this.clone(input.compatibility || {}),
      lifecycle: this.clone(input.lifecycle || {}),
      ownership: {
        owner: input.ownership?.owner || input.owner || context.actor || 'system',
        team: input.ownership?.team || null,
        steward: input.ownership?.steward || null
      },
      assignment: this.clone(input.assignment || {}),
      approval: this.clone(input.approval || {}),
      review: this.clone(input.review || {}),
      audit: this.clone(input.audit || {}),
      governance: this.clone(input.governance || {}),
      compliance: this.clone(input.compliance || {}),
      security: this.clone(input.security || {}),
      privacy: this.clone(input.privacy || {}),
      monitoring: this.clone(input.monitoring || {}),
      importMetadata: this.clone(input.importMetadata || {}),
      exportMetadata: this.clone(input.exportMetadata || {}),
      serialization: this.clone(input.serialization || {}),
      customMetadata: this.clone(input.customMetadata || {}),
      createdAt: input.createdAt || now,
      updatedAt: input.updatedAt || now,
      createdBy: input.createdBy || context.actor || 'system',
      updatedBy: input.updatedBy || context.actor || 'system',
      checksum: null
    };

    normalized.checksum = this.checksum(normalized);

    return Object.freeze(normalized);
  }

  normalizeFields(fields) {
    if (!Array.isArray(fields)) {
      throw new Error('Schema fields metadata must be an array');
    }

    return fields.map(field => {
      if (!field || typeof field !== 'object') {
        throw new Error('Each schema field metadata entry must be an object');
      }

      if (!field.name) {
        throw new Error('Schema field metadata requires a name');
      }

      return Object.freeze({
        name: field.name,
        label: field.label || field.name,
        description: field.description || '',
        dataType: field.dataType || field.type || 'string',
        required: Boolean(field.required),
        optional: field.optional !== undefined ? Boolean(field.optional) : !Boolean(field.required),
        defaultValue: field.defaultValue,
        cardinality: this.clone(field.cardinality || {}),
        constraints: this.clone(field.constraints || {}),
        annotations: this.clone(field.annotations || {}),
        metadata: this.clone(field.metadata || {})
      });
    });
  }

  indexSchema(schema) {
    const catalog = this.ensureCatalog(schema.tenantId);

    this.addToCatalog(catalog.domains, schema.domain, schema.id);
    this.addToCatalog(catalog.types, schema.type, schema.id);
    this.addToCatalog(catalog.statuses, schema.status, schema.id);
    this.addToCatalog(catalog.owners, schema.ownership.owner, schema.id);
  }

  removeIndex(schema) {
    const catalog = this.ensureCatalog(schema.tenantId);

    this.removeFromCatalog(catalog.domains, schema.domain, schema.id);
    this.removeFromCatalog(catalog.types, schema.type, schema.id);
    this.removeFromCatalog(catalog.statuses, schema.status, schema.id);
    this.removeFromCatalog(catalog.owners, schema.ownership.owner, schema.id);
  }

  ensureCatalog(tenantId) {
    if (!this.catalog.has(tenantId)) {
      this.catalog.set(tenantId, {
        tenantId,
        domains: {},
        types: {},
        statuses: {},
        owners: {}
      });
    }

    return this.catalog.get(tenantId);
  }

  addToCatalog(bucket, key, schemaId) {
    const safeKey = key || 'unassigned';

    if (!bucket[safeKey]) {
      bucket[safeKey] = [];
    }

    if (!bucket[safeKey].includes(schemaId)) {
      bucket[safeKey].push(schemaId);
    }
  }

  removeFromCatalog(bucket, key, schemaId) {
    const safeKey = key || 'unassigned';

    if (!bucket[safeKey]) return;

    bucket[safeKey] = bucket[safeKey].filter(id => id !== schemaId);

    if (bucket[safeKey].length === 0) {
      delete bucket[safeKey];
    }
  }

  appendHistory(schema, action, context) {
    if (!this.options.enableHistory) return;

    const key = this.keyOf(schema.tenantId, schema.id);
    const entries = this.history.get(key) || [];

    entries.push({
      action,
      schemaId: schema.id,
      tenantId: schema.tenantId,
      version: schema.version,
      revision: schema.revision,
      status: schema.status,
      actor: context.actor || 'system',
      reason: context.reason || null,
      timestamp: this.now(),
      checksum: schema.checksum
    });

    if (entries.length > this.options.maxHistoryEntries) {
      entries.splice(0, entries.length - this.options.maxHistoryEntries);
    }

    this.history.set(key, entries);
  }

  updateMetrics(tenantId, action) {
    if (!this.options.enableMetrics) return;

    const metrics =
      this.metrics.get(tenantId) || {
        registered: 0,
        updated: 0,
        byStatus: {},
        byDomain: {},
        byType: {},
        lastActivityAt: null
      };

    if (action === 'registered') metrics.registered += 1;
    if (action === 'updated') metrics.updated += 1;

    metrics.byStatus = {};
    metrics.byDomain = {};
    metrics.byType = {};

    for (const schema of this.schemas.values()) {
      if (schema.tenantId !== tenantId) continue;

      metrics.byStatus[schema.status] = (metrics.byStatus[schema.status] || 0) + 1;
      metrics.byDomain[schema.domain] = (metrics.byDomain[schema.domain] || 0) + 1;
      metrics.byType[schema.type] = (metrics.byType[schema.type] || 0) + 1;
    }

    metrics.lastActivityAt = this.now();
    this.metrics.set(tenantId, metrics);
  }

  async executeHooks(stage, schema, context) {
    const hookPayload = this.publicView(schema);

    for (const hookGroup of Object.values(this.hooks)) {
      if (!hookGroup) continue;

      const hook = hookGroup[stage];

      if (typeof hook === 'function') {
        await hook(hookPayload, this.clone(context));
      }
    }
  }

  publicView(schema) {
    return this.clone(schema);
  }

  resolveTenantId(context = {}) {
    return context.tenantId || this.options.defaultTenantId;
  }

  keyOf(tenantId, schemaId) {
    return `${tenantId}:${schemaId}`;
  }

  now() {
    return new Date().toISOString();
  }

  generateId(seed) {
    const normalized = String(seed)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return `${normalized || 'schema'}-${crypto.randomUUID()}`;
  }

  checksum(schema) {
    const clone = this.clone(schema);
    delete clone.checksum;

    return crypto
      .createHash('sha256')
      .update(JSON.stringify(clone))
      .digest('hex');
  }

  clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }
}

module.exports = AIKnowledgeSchemaManager;