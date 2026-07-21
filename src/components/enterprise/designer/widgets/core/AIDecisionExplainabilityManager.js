/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIDecisionExplainabilityManager.js
 *
 * Enterprise Explainability Manager
 *
 * Repository enterprise per metadati, cataloghi, strutture,
 * configurazioni e asset di Explainability del Decision Layer.
 *
 * Questo componente NON esegue Explainability.
 */

class AIDecisionExplainabilityManager {
  constructor(config = {}) {
    this.config = Object.freeze({
      tenantId: config.tenantId || 'default',
      namespace: config.namespace || 'inteliora.ai.decision.explainability',
      strictMode: config.strictMode !== false,
      enableVersioning: config.enableVersioning !== false,
      enableObservability: config.enableObservability !== false,
      defaultStatus: config.defaultStatus || 'draft',
      ...config
    });

    this.registry = new Map();
    this.catalog = new Map();
    this.metadata = new Map();
    this.frameworks = new Map();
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
    this.observability = new Map();

    this.versions = new Map();
    this.statuses = new Map();
    this.activation = new Map();
    this.deactivation = new Map();

    this.createdAt = new Date().toISOString();
    this.updatedAt = this.createdAt;
  }

  createId(prefix = 'explainability') {
    return `${this.config.tenantId}:${prefix}:${Date.now()}:${Math.random()
      .toString(36)
      .slice(2, 12)}`;
  }

  timestamp() {
    return new Date().toISOString();
  }

  touch() {
    this.updatedAt = this.timestamp();
  }

  assertObject(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${label} must be a valid object`);
    }
  }

  normalizeEntity(entity, type) {
    this.assertObject(entity, type);

    const id = entity.id || this.createId(type);

    return Object.freeze({
      id,
      type,
      tenantId: entity.tenantId || this.config.tenantId,
      namespace: entity.namespace || this.config.namespace,
      name: entity.name || id,
      description: entity.description || '',
      status: entity.status || this.config.defaultStatus,
      version: entity.version || '1.0.0',
      tags: Array.isArray(entity.tags) ? [...entity.tags] : [],
      labels: Array.isArray(entity.labels) ? [...entity.labels] : [],
      metadata: entity.metadata ? Object.freeze({ ...entity.metadata }) : Object.freeze({}),
      createdAt: entity.createdAt || this.timestamp(),
      updatedAt: this.timestamp(),
      payload: entity.payload ? Object.freeze({ ...entity.payload }) : Object.freeze({})
    });
  }

  upsert(store, entity, type) {
    const normalized = this.normalizeEntity(entity, type);
    store.set(normalized.id, normalized);

    if (this.config.enableVersioning) {
      this.registerVersion(normalized.id, normalized.version, normalized);
    }

    this.statuses.set(normalized.id, normalized.status);
    this.touch();

    return normalized;
  }

  get(store, id) {
    return store.get(id) || null;
  }

  remove(store, id) {
    const existed = store.delete(id);
    if (existed) this.touch();
    return existed;
  }

  list(store, filters = {}) {
    return [...store.values()].filter((item) => {
      return Object.entries(filters).every(([key, value]) => {
        if (value === undefined || value === null) return true;
        if (Array.isArray(item[key])) return item[key].includes(value);
        return item[key] === value;
      });
    });
  }

  search(store, query = '') {
    const q = String(query).toLowerCase();

    return [...store.values()].filter((item) => {
      return (
        item.id.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((tag) => String(tag).toLowerCase().includes(q)) ||
        item.labels.some((label) => String(label).toLowerCase().includes(q))
      );
    });
  }

  registerVersion(entityId, version, snapshot) {
    if (!this.versions.has(entityId)) {
      this.versions.set(entityId, []);
    }

    this.versions.get(entityId).push(
      Object.freeze({
        entityId,
        version,
        snapshot,
        registeredAt: this.timestamp()
      })
    );
  }

  getVersions(entityId) {
    return this.versions.get(entityId) || [];
  }

  activate(entityId, metadata = {}) {
    const record = Object.freeze({
      entityId,
      status: 'active',
      metadata: Object.freeze({ ...metadata }),
      activatedAt: this.timestamp()
    });

    this.activation.set(entityId, record);
    this.statuses.set(entityId, 'active');
    this.touch();

    return record;
  }

  deactivate(entityId, metadata = {}) {
    const record = Object.freeze({
      entityId,
      status: 'inactive',
      metadata: Object.freeze({ ...metadata }),
      deactivatedAt: this.timestamp()
    });

    this.deactivation.set(entityId, record);
    this.statuses.set(entityId, 'inactive');
    this.touch();

    return record;
  }

  getStatus(entityId) {
    return this.statuses.get(entityId) || null;
  }

  validateStructure(entity) {
    this.assertObject(entity, 'Explainability entity');

    return Object.freeze({
      valid: Boolean(entity.id || entity.name),
      checkedAt: this.timestamp(),
      errors: entity.id || entity.name ? [] : ['Entity requires id or name']
    });
  }

  serialize() {
    return JSON.stringify(this.export(), null, 2);
  }

  import(data = {}) {
    this.assertObject(data, 'Import payload');

    Object.entries(data).forEach(([key, entries]) => {
      if (this[key] instanceof Map && Array.isArray(entries)) {
        this[key] = new Map(entries.map((item) => [item.id, Object.freeze(item)]));
      }
    });

    this.touch();
    return this.export();
  }

  export() {
    const mapToArray = (map) => [...map.values()];

    return Object.freeze({
      config: this.config,
      registry: mapToArray(this.registry),
      catalog: mapToArray(this.catalog),
      metadata: mapToArray(this.metadata),
      frameworks: mapToArray(this.frameworks),
      models: mapToArray(this.models),
      domains: mapToArray(this.domains),
      scopes: mapToArray(this.scopes),
      contexts: mapToArray(this.contexts),
      standards: mapToArray(this.standards),
      regulations: mapToArray(this.regulations),
      controls: mapToArray(this.controls),
      events: mapToArray(this.events),
      sessions: mapToArray(this.sessions),
      records: mapToArray(this.records),
      reports: mapToArray(this.reports),
      templates: mapToArray(this.templates),
      packages: mapToArray(this.packages),
      bundles: mapToArray(this.bundles),
      classifications: mapToArray(this.classifications),
      categories: mapToArray(this.categories),
      labels: mapToArray(this.labels),
      tags: mapToArray(this.tags),
      ownership: mapToArray(this.ownership),
      responsibilities: mapToArray(this.responsibilities),
      authorities: mapToArray(this.authorities),
      roles: mapToArray(this.roles),
      committees: mapToArray(this.committees),
      lifecycle: mapToArray(this.lifecycle),
      dependencies: mapToArray(this.dependencies),
      relationships: mapToArray(this.relationships),
      observability: mapToArray(this.observability),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    });
  }

  registerRegistryEntry(entity) { return this.upsert(this.registry, entity, 'registry'); }
  registerCatalogEntry(entity) { return this.upsert(this.catalog, entity, 'catalog'); }
  registerMetadata(entity) { return this.upsert(this.metadata, entity, 'metadata'); }
  registerFramework(entity) { return this.upsert(this.frameworks, entity, 'framework'); }
  registerModel(entity) { return this.upsert(this.models, entity, 'model'); }
  registerDomain(entity) { return this.upsert(this.domains, entity, 'domain'); }
  registerScope(entity) { return this.upsert(this.scopes, entity, 'scope'); }
  registerContext(entity) { return this.upsert(this.contexts, entity, 'context'); }
  registerStandard(entity) { return this.upsert(this.standards, entity, 'standard'); }
  registerRegulation(entity) { return this.upsert(this.regulations, entity, 'regulation'); }
  registerControl(entity) { return this.upsert(this.controls, entity, 'control'); }
  registerEventMetadata(entity) { return this.upsert(this.events, entity, 'eventMetadata'); }
  registerSessionMetadata(entity) { return this.upsert(this.sessions, entity, 'sessionMetadata'); }
  registerRecordMetadata(entity) { return this.upsert(this.records, entity, 'recordMetadata'); }
  registerReportMetadata(entity) { return this.upsert(this.reports, entity, 'reportMetadata'); }
  registerTemplate(entity) { return this.upsert(this.templates, entity, 'template'); }
  registerPackage(entity) { return this.upsert(this.packages, entity, 'package'); }
  registerBundle(entity) { return this.upsert(this.bundles, entity, 'bundle'); }
  registerClassification(entity) { return this.upsert(this.classifications, entity, 'classification'); }
  registerCategory(entity) { return this.upsert(this.categories, entity, 'category'); }
  registerLabel(entity) { return this.upsert(this.labels, entity, 'label'); }
  registerTag(entity) { return this.upsert(this.tags, entity, 'tag'); }
  registerOwnership(entity) { return this.upsert(this.ownership, entity, 'ownership'); }
  registerResponsibility(entity) { return this.upsert(this.responsibilities, entity, 'responsibility'); }
  registerAuthority(entity) { return this.upsert(this.authorities, entity, 'authority'); }
  registerRole(entity) { return this.upsert(this.roles, entity, 'role'); }
  registerCommittee(entity) { return this.upsert(this.committees, entity, 'committee'); }
  registerLifecycle(entity) { return this.upsert(this.lifecycle, entity, 'lifecycle'); }
  registerDependency(entity) { return this.upsert(this.dependencies, entity, 'dependency'); }
  registerRelationship(entity) { return this.upsert(this.relationships, entity, 'relationship'); }
  registerObservabilityMetadata(entity) { return this.upsert(this.observability, entity, 'observability'); }

  getRegistryEntry(id) { return this.get(this.registry, id); }
  getCatalogEntry(id) { return this.get(this.catalog, id); }
  getMetadata(id) { return this.get(this.metadata, id); }
  getFramework(id) { return this.get(this.frameworks, id); }
  getModel(id) { return this.get(this.models, id); }
  getDomain(id) { return this.get(this.domains, id); }
  getScope(id) { return this.get(this.scopes, id); }
  getContext(id) { return this.get(this.contexts, id); }

  listRegistry(filters) { return this.list(this.registry, filters); }
  listCatalog(filters) { return this.list(this.catalog, filters); }
  listMetadata(filters) { return this.list(this.metadata, filters); }
  listFrameworks(filters) { return this.list(this.frameworks, filters); }
  listModels(filters) { return this.list(this.models, filters); }
  listDomains(filters) { return this.list(this.domains, filters); }
  listScopes(filters) { return this.list(this.scopes, filters); }
  listContexts(filters) { return this.list(this.contexts, filters); }

  searchRegistry(query) { return this.search(this.registry, query); }
  searchCatalog(query) { return this.search(this.catalog, query); }
  searchMetadata(query) { return this.search(this.metadata, query); }
  searchFrameworks(query) { return this.search(this.frameworks, query); }
  searchModels(query) { return this.search(this.models, query); }
  searchDomains(query) { return this.search(this.domains, query); }
  searchScopes(query) { return this.search(this.scopes, query); }
  searchContexts(query) { return this.search(this.contexts, query); }

  getEnterpriseSDK() {
    return Object.freeze({
      register: this.registerMetadata.bind(this),
      get: this.getMetadata.bind(this),
      list: this.listMetadata.bind(this),
      search: this.searchMetadata.bind(this),
      activate: this.activate.bind(this),
      deactivate: this.deactivate.bind(this),
      export: this.export.bind(this),
      serialize: this.serialize.bind(this),
      validateStructure: this.validateStructure.bind(this)
    });
  }
}

export default AIDecisionExplainabilityManager;