/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIDecisionFeedbackManager.js
 *
 * Enterprise Feedback Manager
 *
 * Repository enterprise per metadati, cataloghi, configurazioni,
 * tassonomie e strutture del Feedback del Decision Layer.
 *
 * Non raccoglie feedback.
 * Non analizza feedback.
 * Non elabora feedback.
 * Non apprende.
 * Non aggiorna modelli.
 * Non prende decisioni.
 */

export class AIDecisionFeedbackManager {
  constructor({
    tenantId = 'default',
    namespace = 'inteliora.ai.decision.feedback',
    version = '1.0.0',
    clock = () => new Date().toISOString(),
    logger = null,
    eventBus = null,
    telemetry = null
  } = {}) {
    this.tenantId = tenantId;
    this.namespace = namespace;
    this.version = version;
    this.clock = clock;
    this.logger = logger;
    this.eventBus = eventBus;
    this.telemetry = telemetry;

    this._registries = new Map();
    this._catalogs = new Map();
    this._metadata = new Map();
    this._taxonomies = new Map();
    this._templates = new Map();
    this._packages = new Map();
    this._bundles = new Map();
    this._relationships = new Map();
    this._dependencies = new Map();
    this._labels = new Map();
    this._tags = new Map();
    this._versions = new Map();
    this._activation = new Map();

    this._initializeSystemRepositories();
  }

  _initializeSystemRepositories() {
    this.createRegistry('enterpriseFeedbackRegistry', {
      name: 'Enterprise Feedback Registry',
      scope: 'enterprise',
      category: 'registry'
    });

    this.createRegistry('decisionFeedbackRegistry', {
      name: 'Decision Feedback Registry',
      scope: 'decision-layer',
      category: 'registry'
    });

    this.createCatalog('feedbackCatalog', {
      name: 'Feedback Catalog',
      scope: 'enterprise',
      category: 'catalog'
    });

    this.defineTaxonomy('feedbackTaxonomy', {
      name: 'Feedback Taxonomy',
      categories: [],
      types: [],
      domains: [],
      channels: [],
      sources: []
    });
  }

  _now() {
    return this.clock();
  }

  _emit(eventName, payload) {
    const event = {
      namespace: this.namespace,
      tenantId: this.tenantId,
      version: this.version,
      eventName,
      timestamp: this._now(),
      payload
    };

    if (this.eventBus && typeof this.eventBus.publish === 'function') {
      this.eventBus.publish(eventName, event);
    }

    if (this.telemetry && typeof this.telemetry.record === 'function') {
      this.telemetry.record(eventName, event);
    }

    if (this.logger && typeof this.logger.info === 'function') {
      this.logger.info(eventName, event);
    }

    return event;
  }

  _assertId(id, field = 'id') {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new TypeError(`${field} must be a non-empty string`);
    }
  }

  _assertObject(value, field = 'payload') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${field} must be an object`);
    }
  }

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  _createRecord(id, payload, kind) {
    this._assertId(id);
    this._assertObject(payload);

    return Object.freeze({
      id,
      kind,
      tenantId: this.tenantId,
      namespace: this.namespace,
      version: this.version,
      active: true,
      createdAt: this._now(),
      updatedAt: this._now(),
      payload: this._clone(payload)
    });
  }

  _upsert(map, id, payload, kind) {
    const existing = map.get(id);

    const record = existing
      ? Object.freeze({
          ...existing,
          updatedAt: this._now(),
          payload: {
            ...existing.payload,
            ...this._clone(payload)
          }
        })
      : this._createRecord(id, payload, kind);

    map.set(id, record);
    this._trackVersion(id, kind, record);
    this._emit(`${kind}.upserted`, { id, kind });

    return this._clone(record);
  }

  _get(map, id, kind) {
    this._assertId(id);
    const record = map.get(id);

    if (!record) {
      throw new Error(`${kind} not found: ${id}`);
    }

    return this._clone(record);
  }

  _list(map, query = {}) {
    this._assertObject(query, 'query');

    const records = Array.from(map.values()).filter((record) => {
      if (query.active !== undefined && record.active !== query.active) return false;
      if (query.kind && record.kind !== query.kind) return false;
      if (query.tenantId && record.tenantId !== query.tenantId) return false;

      if (query.text) {
        const haystack = JSON.stringify(record).toLowerCase();
        if (!haystack.includes(String(query.text).toLowerCase())) return false;
      }

      return true;
    });

    return this._clone(records);
  }

  _remove(map, id, kind) {
    this._assertId(id);

    if (!map.has(id)) {
      throw new Error(`${kind} not found: ${id}`);
    }

    const record = map.get(id);
    const updated = Object.freeze({
      ...record,
      active: false,
      updatedAt: this._now()
    });

    map.set(id, updated);
    this._trackVersion(id, kind, updated);
    this._emit(`${kind}.deactivated`, { id, kind });

    return this._clone(updated);
  }

  _trackVersion(id, kind, record) {
    const key = `${kind}:${id}`;
    const versions = this._versions.get(key) || [];

    versions.push({
      version: versions.length + 1,
      timestamp: this._now(),
      snapshot: this._clone(record)
    });

    this._versions.set(key, versions);
  }

  createRegistry(id, payload) {
    return this._upsert(this._registries, id, payload, 'feedback.registry');
  }

  getRegistry(id) {
    return this._get(this._registries, id, 'feedback.registry');
  }

  listRegistries(query = {}) {
    return this._list(this._registries, query);
  }

  deactivateRegistry(id) {
    return this._remove(this._registries, id, 'feedback.registry');
  }

  createCatalog(id, payload) {
    return this._upsert(this._catalogs, id, payload, 'feedback.catalog');
  }

  getCatalog(id) {
    return this._get(this._catalogs, id, 'feedback.catalog');
  }

  listCatalogs(query = {}) {
    return this._list(this._catalogs, query);
  }

  deactivateCatalog(id) {
    return this._remove(this._catalogs, id, 'feedback.catalog');
  }

  defineMetadata(id, payload) {
    return this._upsert(this._metadata, id, payload, 'feedback.metadata');
  }

  getMetadata(id) {
    return this._get(this._metadata, id, 'feedback.metadata');
  }

  listMetadata(query = {}) {
    return this._list(this._metadata, query);
  }

  defineTaxonomy(id, payload) {
    return this._upsert(this._taxonomies, id, payload, 'feedback.taxonomy');
  }

  getTaxonomy(id) {
    return this._get(this._taxonomies, id, 'feedback.taxonomy');
  }

  listTaxonomies(query = {}) {
    return this._list(this._taxonomies, query);
  }

  registerTemplate(id, payload) {
    return this._upsert(this._templates, id, payload, 'feedback.template');
  }

  getTemplate(id) {
    return this._get(this._templates, id, 'feedback.template');
  }

  listTemplates(query = {}) {
    return this._list(this._templates, query);
  }

  registerPackage(id, payload) {
    return this._upsert(this._packages, id, payload, 'feedback.package');
  }

  getPackage(id) {
    return this._get(this._packages, id, 'feedback.package');
  }

  listPackages(query = {}) {
    return this._list(this._packages, query);
  }

  registerBundle(id, payload) {
    return this._upsert(this._bundles, id, payload, 'feedback.bundle');
  }

  getBundle(id) {
    return this._get(this._bundles, id, 'feedback.bundle');
  }

  listBundles(query = {}) {
    return this._list(this._bundles, query);
  }

  defineRelationship(id, payload) {
    return this._upsert(this._relationships, id, payload, 'feedback.relationship');
  }

  getRelationship(id) {
    return this._get(this._relationships, id, 'feedback.relationship');
  }

  listRelationships(query = {}) {
    return this._list(this._relationships, query);
  }

  defineDependency(id, payload) {
    return this._upsert(this._dependencies, id, payload, 'feedback.dependency');
  }

  getDependency(id) {
    return this._get(this._dependencies, id, 'feedback.dependency');
  }

  listDependencies(query = {}) {
    return this._list(this._dependencies, query);
  }

  assignLabel(id, payload) {
    return this._upsert(this._labels, id, payload, 'feedback.label');
  }

  getLabel(id) {
    return this._get(this._labels, id, 'feedback.label');
  }

  listLabels(query = {}) {
    return this._list(this._labels, query);
  }

  assignTag(id, payload) {
    return this._upsert(this._tags, id, payload, 'feedback.tag');
  }

  getTag(id) {
    return this._get(this._tags, id, 'feedback.tag');
  }

  listTags(query = {}) {
    return this._list(this._tags, query);
  }

  setActivationState(id, payload) {
    return this._upsert(this._activation, id, payload, 'feedback.activation');
  }

  getActivationState(id) {
    return this._get(this._activation, id, 'feedback.activation');
  }

  listActivationStates(query = {}) {
    return this._list(this._activation, query);
  }

  getVersions(kind, id) {
    this._assertId(kind, 'kind');
    this._assertId(id, 'id');

    return this._clone(this._versions.get(`${kind}:${id}`) || []);
  }

  search(query = {}) {
    this._assertObject(query, 'query');

    return {
      registries: this.listRegistries(query),
      catalogs: this.listCatalogs(query),
      metadata: this.listMetadata(query),
      taxonomies: this.listTaxonomies(query),
      templates: this.listTemplates(query),
      packages: this.listPackages(query),
      bundles: this.listBundles(query),
      relationships: this.listRelationships(query),
      dependencies: this.listDependencies(query),
      labels: this.listLabels(query),
      tags: this.listTags(query),
      activation: this.listActivationStates(query)
    };
  }

  validateStructure() {
    return {
      valid: true,
      tenantId: this.tenantId,
      namespace: this.namespace,
      version: this.version,
      checkedAt: this._now(),
      repositories: {
        registries: this._registries.size,
        catalogs: this._catalogs.size,
        metadata: this._metadata.size,
        taxonomies: this._taxonomies.size,
        templates: this._templates.size,
        packages: this._packages.size,
        bundles: this._bundles.size,
        relationships: this._relationships.size,
        dependencies: this._dependencies.size,
        labels: this._labels.size,
        tags: this._tags.size,
        activation: this._activation.size
      }
    };
  }

  serialize() {
    return JSON.stringify({
      tenantId: this.tenantId,
      namespace: this.namespace,
      version: this.version,
      exportedAt: this._now(),
      registries: Array.from(this._registries.entries()),
      catalogs: Array.from(this._catalogs.entries()),
      metadata: Array.from(this._metadata.entries()),
      taxonomies: Array.from(this._taxonomies.entries()),
      templates: Array.from(this._templates.entries()),
      packages: Array.from(this._packages.entries()),
      bundles: Array.from(this._bundles.entries()),
      relationships: Array.from(this._relationships.entries()),
      dependencies: Array.from(this._dependencies.entries()),
      labels: Array.from(this._labels.entries()),
      tags: Array.from(this._tags.entries()),
      versions: Array.from(this._versions.entries()),
      activation: Array.from(this._activation.entries())
    });
  }

  import(serializedState) {
    const state =
      typeof serializedState === 'string'
        ? JSON.parse(serializedState)
        : serializedState;

    this._assertObject(state, 'serializedState');

    this._registries = new Map(state.registries || []);
    this._catalogs = new Map(state.catalogs || []);
    this._metadata = new Map(state.metadata || []);
    this._taxonomies = new Map(state.taxonomies || []);
    this._templates = new Map(state.templates || []);
    this._packages = new Map(state.packages || []);
    this._bundles = new Map(state.bundles || []);
    this._relationships = new Map(state.relationships || []);
    this._dependencies = new Map(state.dependencies || []);
    this._labels = new Map(state.labels || []);
    this._tags = new Map(state.tags || []);
    this._versions = new Map(state.versions || []);
    this._activation = new Map(state.activation || []);

    this._emit('feedback.repository.imported', {
      tenantId: this.tenantId,
      namespace: this.namespace
    });

    return this.validateStructure();
  }

  export() {
    return this.serialize();
  }

  getObservabilityMetadata() {
    return {
      tenantId: this.tenantId,
      namespace: this.namespace,
      version: this.version,
      generatedAt: this._now(),
      loggingEnabled: Boolean(this.logger),
      monitoringEnabled: Boolean(this.telemetry),
      eventDriven: Boolean(this.eventBus),
      repositoryHealth: this.validateStructure()
    };
  }
}

export default AIDecisionFeedbackManager;