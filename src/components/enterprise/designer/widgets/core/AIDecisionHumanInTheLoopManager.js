/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * AIDecisionHumanInTheLoopManager.js
 *
 * Scope:
 * Enterprise Human-in-the-Loop metadata repository manager.
 *
 * This manager does not perform human review, approval, escalation,
 * reviewer assignment, governance, compliance, audit, risk, trust,
 * explainability, transparency, orchestration, or decision execution.
 */

export class AIDecisionHumanInTheLoopManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'inteliora-ai-decision-hitl-manager';
    this.version = options.version || '1.0.0';
    this.tenantId = options.tenantId || 'default';

    this.registry = new Map();
    this.catalog = new Map();
    this.templates = new Map();
    this.packages = new Map();
    this.bundles = new Map();
    this.sessions = new Map();
    this.requests = new Map();
    this.records = new Map();

    this.indexes = {
      byDomain: new Map(),
      byCategory: new Map(),
      byStatus: new Map(),
      byTag: new Map(),
      byLabel: new Map(),
      byRole: new Map(),
      byOwner: new Map(),
      byVersion: new Map()
    };

    this.observability = {
      createdAt: new Date().toISOString(),
      updatedAt: null,
      events: [],
      metrics: {
        registeredItems: 0,
        templates: 0,
        packages: 0,
        bundles: 0,
        sessions: 0,
        requests: 0,
        records: 0
      }
    };

    Object.freeze(this.managerId);
  }

  registerHumanReviewDefinition(definition) {
    const normalized = this.#normalizeDefinition(definition);
    this.#assertValidDefinition(normalized);

    this.registry.set(normalized.id, normalized);
    this.#indexDefinition(normalized);
    this.#touch('definition.registered', normalized.id);

    return normalized;
  }

  getHumanReviewDefinition(id) {
    return this.registry.get(id) || null;
  }

  listHumanReviewDefinitions() {
    return Array.from(this.registry.values());
  }

  removeHumanReviewDefinition(id) {
    const existing = this.registry.get(id);
    if (!existing) return false;

    this.registry.delete(id);
    this.#rebuildIndexes();
    this.#touch('definition.removed', id);

    return true;
  }

  registerCatalogEntry(entry) {
    const normalized = this.#normalizeCatalogEntry(entry);
    this.#assertBaseEntity(normalized, 'catalog entry');

    this.catalog.set(normalized.id, normalized);
    this.#touch('catalog.registered', normalized.id);

    return normalized;
  }

  getCatalogEntry(id) {
    return this.catalog.get(id) || null;
  }

  listCatalogEntries() {
    return Array.from(this.catalog.values());
  }

  registerTemplate(template) {
    const normalized = this.#normalizeTemplate(template);
    this.#assertBaseEntity(normalized, 'template');

    this.templates.set(normalized.id, normalized);
    this.observability.metrics.templates = this.templates.size;
    this.#touch('template.registered', normalized.id);

    return normalized;
  }

  getTemplate(id) {
    return this.templates.get(id) || null;
  }

  listTemplates() {
    return Array.from(this.templates.values());
  }

  registerPackage(pkg) {
    const normalized = this.#normalizePackage(pkg);
    this.#assertBaseEntity(normalized, 'package');

    this.packages.set(normalized.id, normalized);
    this.observability.metrics.packages = this.packages.size;
    this.#touch('package.registered', normalized.id);

    return normalized;
  }

  getPackage(id) {
    return this.packages.get(id) || null;
  }

  listPackages() {
    return Array.from(this.packages.values());
  }

  registerBundle(bundle) {
    const normalized = this.#normalizeBundle(bundle);
    this.#assertBaseEntity(normalized, 'bundle');

    this.bundles.set(normalized.id, normalized);
    this.observability.metrics.bundles = this.bundles.size;
    this.#touch('bundle.registered', normalized.id);

    return normalized;
  }

  getBundle(id) {
    return this.bundles.get(id) || null;
  }

  listBundles() {
    return Array.from(this.bundles.values());
  }

  registerSessionMetadata(session) {
    const normalized = this.#normalizeMetadataEntity(session, 'session');
    this.#assertBaseEntity(normalized, 'session metadata');

    this.sessions.set(normalized.id, normalized);
    this.observability.metrics.sessions = this.sessions.size;
    this.#touch('session.metadata.registered', normalized.id);

    return normalized;
  }

  registerRequestMetadata(request) {
    const normalized = this.#normalizeMetadataEntity(request, 'request');
    this.#assertBaseEntity(normalized, 'request metadata');

    this.requests.set(normalized.id, normalized);
    this.observability.metrics.requests = this.requests.size;
    this.#touch('request.metadata.registered', normalized.id);

    return normalized;
  }

  registerRecordMetadata(record) {
    const normalized = this.#normalizeMetadataEntity(record, 'record');
    this.#assertBaseEntity(normalized, 'record metadata');

    this.records.set(normalized.id, normalized);
    this.observability.metrics.records = this.records.size;
    this.#touch('record.metadata.registered', normalized.id);

    return normalized;
  }

  query(criteria = {}) {
    const source = criteria.source || 'registry';
    const collection = this.#resolveCollection(source);

    return Array.from(collection.values()).filter((item) => {
      return Object.entries(criteria)
        .filter(([key]) => key !== 'source')
        .every(([key, value]) => this.#matches(item, key, value));
    });
  }

  search(term, source = 'registry') {
    if (!term || typeof term !== 'string') {
      return [];
    }

    const collection = this.#resolveCollection(source);
    const needle = term.toLowerCase();

    return Array.from(collection.values()).filter((item) => {
      const haystack = JSON.stringify(item).toLowerCase();
      return haystack.includes(needle);
    });
  }

  exportState() {
    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      registry: Array.from(this.registry.values()),
      catalog: Array.from(this.catalog.values()),
      templates: Array.from(this.templates.values()),
      packages: Array.from(this.packages.values()),
      bundles: Array.from(this.bundles.values()),
      sessions: Array.from(this.sessions.values()),
      requests: Array.from(this.requests.values()),
      records: Array.from(this.records.values()),
      observability: structuredClone(this.observability)
    };
  }

  importState(state) {
    if (!state || typeof state !== 'object') {
      throw new TypeError('Invalid Human-in-the-Loop manager state.');
    }

    this.registry.clear();
    this.catalog.clear();
    this.templates.clear();
    this.packages.clear();
    this.bundles.clear();
    this.sessions.clear();
    this.requests.clear();
    this.records.clear();

    for (const item of state.registry || []) this.registerHumanReviewDefinition(item);
    for (const item of state.catalog || []) this.registerCatalogEntry(item);
    for (const item of state.templates || []) this.registerTemplate(item);
    for (const item of state.packages || []) this.registerPackage(item);
    for (const item of state.bundles || []) this.registerBundle(item);
    for (const item of state.sessions || []) this.registerSessionMetadata(item);
    for (const item of state.requests || []) this.registerRequestMetadata(item);
    for (const item of state.records || []) this.registerRecordMetadata(item);

    this.#touch('state.imported', this.managerId);

    return this.exportState();
  }

  serialize() {
    return JSON.stringify(this.exportState());
  }

  static deserialize(payload) {
    const state = typeof payload === 'string' ? JSON.parse(payload) : payload;
    const manager = new AIDecisionHumanInTheLoopManager({
      managerId: state.managerId,
      version: state.version,
      tenantId: state.tenantId
    });

    manager.importState(state);
    return manager;
  }

  getObservabilityMetadata() {
    return structuredClone(this.observability);
  }

  validateStructure() {
    return {
      valid: true,
      managerId: this.managerId,
      tenantId: this.tenantId,
      registrySize: this.registry.size,
      catalogSize: this.catalog.size,
      templateSize: this.templates.size,
      packageSize: this.packages.size,
      bundleSize: this.bundles.size,
      sessionMetadataSize: this.sessions.size,
      requestMetadataSize: this.requests.size,
      recordMetadataSize: this.records.size
    };
  }

  #normalizeDefinition(definition) {
    return {
      id: definition?.id,
      name: definition?.name,
      description: definition?.description || '',
      version: definition?.version || '1.0.0',
      domain: definition?.domain || 'general',
      scope: definition?.scope || 'decision-human-review-metadata',
      category: definition?.category || 'human-review',
      status: definition?.status || 'active',
      roles: definition?.roles || [],
      participants: definition?.participants || {},
      taxonomy: definition?.taxonomy || {},
      context: definition?.context || {},
      ownership: definition?.ownership || {},
      responsibilities: definition?.responsibilities || {},
      authorities: definition?.authorities || {},
      committees: definition?.committees || [],
      labels: definition?.labels || [],
      tags: definition?.tags || [],
      dependencies: definition?.dependencies || [],
      relationships: definition?.relationships || [],
      activation: definition?.activation || {},
      deactivation: definition?.deactivation || {},
      metadata: definition?.metadata || {},
      createdAt: definition?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  #normalizeCatalogEntry(entry) {
    return {
      id: entry?.id,
      name: entry?.name,
      type: entry?.type || 'human-review-catalog-entry',
      description: entry?.description || '',
      version: entry?.version || '1.0.0',
      domain: entry?.domain || 'general',
      metadata: entry?.metadata || {},
      labels: entry?.labels || [],
      tags: entry?.tags || [],
      createdAt: entry?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  #normalizeTemplate(template) {
    return {
      id: template?.id,
      name: template?.name,
      version: template?.version || '1.0.0',
      description: template?.description || '',
      structure: template?.structure || {},
      metadata: template?.metadata || {},
      labels: template?.labels || [],
      tags: template?.tags || [],
      createdAt: template?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  #normalizePackage(pkg) {
    return {
      id: pkg?.id,
      name: pkg?.name,
      version: pkg?.version || '1.0.0',
      description: pkg?.description || '',
      definitions: pkg?.definitions || [],
      templates: pkg?.templates || [],
      metadata: pkg?.metadata || {},
      labels: pkg?.labels || [],
      tags: pkg?.tags || [],
      createdAt: pkg?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  #normalizeBundle(bundle) {
    return {
      id: bundle?.id,
      name: bundle?.name,
      version: bundle?.version || '1.0.0',
      description: bundle?.description || '',
      packages: bundle?.packages || [],
      metadata: bundle?.metadata || {},
      labels: bundle?.labels || [],
      tags: bundle?.tags || [],
      createdAt: bundle?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  #normalizeMetadataEntity(entity, type) {
    return {
      id: entity?.id,
      type,
      name: entity?.name || `${type}-metadata`,
      status: entity?.status || 'metadata-only',
      lifecycle: entity?.lifecycle || {},
      version: entity?.version || '1.0.0',
      ownership: entity?.ownership || {},
      metadata: entity?.metadata || {},
      labels: entity?.labels || [],
      tags: entity?.tags || [],
      createdAt: entity?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  #assertValidDefinition(definition) {
    this.#assertBaseEntity(definition, 'human review definition');

    if (!Array.isArray(definition.roles)) {
      throw new TypeError('Human review definition roles must be an array.');
    }

    if (!Array.isArray(definition.labels)) {
      throw new TypeError('Human review definition labels must be an array.');
    }

    if (!Array.isArray(definition.tags)) {
      throw new TypeError('Human review definition tags must be an array.');
    }
  }

  #assertBaseEntity(entity, label) {
    if (!entity || typeof entity !== 'object') {
      throw new TypeError(`Invalid ${label}.`);
    }

    if (!entity.id || typeof entity.id !== 'string') {
      throw new TypeError(`Invalid ${label}: missing string id.`);
    }

    if (!entity.name || typeof entity.name !== 'string') {
      throw new TypeError(`Invalid ${label}: missing string name.`);
    }
  }

  #resolveCollection(source) {
    const collections = {
      registry: this.registry,
      catalog: this.catalog,
      templates: this.templates,
      packages: this.packages,
      bundles: this.bundles,
      sessions: this.sessions,
      requests: this.requests,
      records: this.records
    };

    if (!collections[source]) {
      throw new Error(`Unknown Human-in-the-Loop metadata source: ${source}`);
    }

    return collections[source];
  }

  #matches(item, key, value) {
    const current = item[key];

    if (Array.isArray(current)) {
      return current.includes(value);
    }

    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(current) === JSON.stringify(value);
    }

    return current === value;
  }

  #indexDefinition(definition) {
    this.#addToIndex(this.indexes.byDomain, definition.domain, definition.id);
    this.#addToIndex(this.indexes.byCategory, definition.category, definition.id);
    this.#addToIndex(this.indexes.byStatus, definition.status, definition.id);
    this.#addToIndex(this.indexes.byOwner, definition.ownership?.owner, definition.id);
    this.#addToIndex(this.indexes.byVersion, definition.version, definition.id);

    for (const role of definition.roles || []) {
      this.#addToIndex(this.indexes.byRole, role, definition.id);
    }

    for (const tag of definition.tags || []) {
      this.#addToIndex(this.indexes.byTag, tag, definition.id);
    }

    for (const label of definition.labels || []) {
      this.#addToIndex(this.indexes.byLabel, label, definition.id);
    }

    this.observability.metrics.registeredItems = this.registry.size;
  }

  #addToIndex(index, key, id) {
    if (!key) return;

    if (!index.has(key)) {
      index.set(key, new Set());
    }

    index.get(key).add(id);
  }

  #rebuildIndexes() {
    for (const index of Object.values(this.indexes)) {
      index.clear();
    }

    for (const definition of this.registry.values()) {
      this.#indexDefinition(definition);
    }
  }

  #touch(eventType, entityId) {
    const timestamp = new Date().toISOString();

    this.observability.updatedAt = timestamp;
    this.observability.events.push({
      type: eventType,
      entityId,
      timestamp,
      managerId: this.managerId,
      tenantId: this.tenantId
    });
  }
}

export default AIDecisionHumanInTheLoopManager;