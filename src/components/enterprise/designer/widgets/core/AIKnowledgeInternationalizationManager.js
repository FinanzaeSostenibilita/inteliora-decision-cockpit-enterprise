'use strict';

class AIKnowledgeInternationalizationManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'ai-knowledge-internationalization-manager';
    this.version = options.version || '1.0.0';

    this.registry = new Map();
    this.catalogs = new Map();
    this.namespaces = new Map();
    this.languages = new Map();
    this.locales = new Map();
    this.resources = new Map();
    this.messages = new Map();
    this.keys = new Map();
    this.profiles = new Map();
    this.templates = new Map();
    this.presets = new Map();
    this.defaults = new Map();

    this.history = [];
    this.auditTrail = [];
    this.metrics = {
      registeredItems: 0,
      updatedItems: 0,
      removedItems: 0,
      validationRuns: 0,
      queryRuns: 0,
      hookExecutions: 0,
      errors: 0
    };

    this.hooks = {
      governance: [],
      compliance: [],
      security: [],
      privacy: []
    };

    this.subscribers = new Map();
    this.revision = 0;
    this.createdAt = this.#now();
    this.updatedAt = this.createdAt;
    this.status = 'active';
  }

  registerLanguage(definition, context = {}) {
    return this.#registerEntity('language', this.languages, definition, context);
  }

  registerLocale(definition, context = {}) {
    return this.#registerEntity('locale', this.locales, definition, context);
  }

  registerNamespace(definition, context = {}) {
    return this.#registerEntity('namespace', this.namespaces, definition, context);
  }

  registerCatalog(definition, context = {}) {
    return this.#registerEntity('catalog', this.catalogs, definition, context);
  }

  registerResource(definition, context = {}) {
    return this.#registerEntity('resource', this.resources, definition, context);
  }

  registerMessage(definition, context = {}) {
    return this.#registerEntity('message', this.messages, definition, context);
  }

  registerKey(definition, context = {}) {
    return this.#registerEntity('key', this.keys, definition, context);
  }

  registerProfile(definition, context = {}) {
    return this.#registerEntity('profile', this.profiles, definition, context);
  }

  registerTemplate(definition, context = {}) {
    return this.#registerEntity('template', this.templates, definition, context);
  }

  registerPreset(definition, context = {}) {
    return this.#registerEntity('preset', this.presets, definition, context);
  }

  setDefaults(definition, context = {}) {
    return this.#registerEntity('default', this.defaults, definition, context);
  }

  updateEntity(type, id, patch, context = {}) {
    const store = this.#storeFor(type);
    const current = store.get(id);

    if (!current) {
      throw this.#error(`Cannot update missing ${type}: ${id}`);
    }

    const updated = this.#freeze({
      ...current,
      ...this.#clone(patch),
      id,
      type,
      revision: current.revision + 1,
      updatedAt: this.#now(),
      updatedBy: context.actor || 'system'
    });

    this.#validateEntity(updated);
    store.set(id, updated);
    this.registry.set(`${type}:${id}`, updated);

    this.metrics.updatedItems += 1;
    this.#commit('entity.updated', { type, id, entity: updated }, context);

    return updated;
  }

  removeEntity(type, id, context = {}) {
    const store = this.#storeFor(type);
    const current = store.get(id);

    if (!current) {
      throw this.#error(`Cannot remove missing ${type}: ${id}`);
    }

    store.delete(id);
    this.registry.delete(`${type}:${id}`);

    this.metrics.removedItems += 1;
    this.#commit('entity.removed', { type, id, entity: current }, context);

    return this.#freeze({
      removed: true,
      type,
      id,
      removedAt: this.#now(),
      removedBy: context.actor || 'system'
    });
  }

  getEntity(type, id) {
    const store = this.#storeFor(type);
    return this.#clone(store.get(id) || null);
  }

  listEntities(type, criteria = {}) {
    this.metrics.queryRuns += 1;

    const store = this.#storeFor(type);
    return Array.from(store.values())
      .filter((entity) => this.#matches(entity, criteria))
      .map((entity) => this.#clone(entity));
  }

  search(criteria = {}) {
    this.metrics.queryRuns += 1;

    return Array.from(this.registry.values())
      .filter((entity) => this.#matches(entity, criteria))
      .map((entity) => this.#clone(entity));
  }

  validateRegistry() {
    this.metrics.validationRuns += 1;

    const issues = [];

    for (const entity of this.registry.values()) {
      try {
        this.#validateEntity(entity);
      } catch (error) {
        issues.push({
          entity: `${entity.type}:${entity.id}`,
          message: error.message
        });
      }
    }

    const report = this.#freeze({
      valid: issues.length === 0,
      issues,
      checkedEntities: this.registry.size,
      generatedAt: this.#now(),
      revision: this.revision
    });

    this.#commit('registry.validated', report, { actor: 'system' });

    return report;
  }

  getInventory() {
    return this.#freeze({
      managerId: this.managerId,
      version: this.version,
      revision: this.revision,
      status: this.status,
      counts: {
        registry: this.registry.size,
        catalogs: this.catalogs.size,
        namespaces: this.namespaces.size,
        languages: this.languages.size,
        locales: this.locales.size,
        resources: this.resources.size,
        messages: this.messages.size,
        keys: this.keys.size,
        profiles: this.profiles.size,
        templates: this.templates.size,
        presets: this.presets.size,
        defaults: this.defaults.size
      },
      updatedAt: this.updatedAt
    });
  }

  getStatistics() {
    return this.#freeze({
      metrics: this.#clone(this.metrics),
      inventory: this.getInventory(),
      historyEntries: this.history.length,
      auditEntries: this.auditTrail.length
    });
  }

  getReport() {
    return this.#freeze({
      inventory: this.getInventory(),
      statistics: this.getStatistics(),
      validation: this.validateRegistry(),
      generatedAt: this.#now()
    });
  }

  serialize() {
    return JSON.stringify(this.toJSON());
  }

  toJSON() {
    return this.#freeze({
      managerId: this.managerId,
      version: this.version,
      revision: this.revision,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      registry: Array.from(this.registry.entries()),
      history: this.history,
      auditTrail: this.auditTrail,
      metrics: this.metrics
    });
  }

  static deserialize(payload) {
    const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
    const manager = new AIKnowledgeInternationalizationManager({
      managerId: data.managerId,
      version: data.version
    });

    manager.revision = data.revision || 0;
    manager.status = data.status || 'active';
    manager.createdAt = data.createdAt || manager.createdAt;
    manager.updatedAt = data.updatedAt || manager.updatedAt;
    manager.history = data.history || [];
    manager.auditTrail = data.auditTrail || [];
    manager.metrics = data.metrics || manager.metrics;

    for (const [registryKey, entity] of data.registry || []) {
      manager.registry.set(registryKey, Object.freeze(entity));
      manager.#storeFor(entity.type).set(entity.id, Object.freeze(entity));
    }

    return manager;
  }

  subscribe(eventName, handler) {
    if (typeof handler !== 'function') {
      throw this.#error('Subscriber must be a function');
    }

    if (!this.subscribers.has(eventName)) {
      this.subscribers.set(eventName, new Set());
    }

    this.subscribers.get(eventName).add(handler);

    return () => this.subscribers.get(eventName).delete(handler);
  }

  registerHook(kind, handler) {
    if (!this.hooks[kind]) {
      throw this.#error(`Unsupported hook kind: ${kind}`);
    }

    if (typeof handler !== 'function') {
      throw this.#error('Hook must be a function');
    }

    this.hooks[kind].push(handler);

    return this.#freeze({
      registered: true,
      kind,
      count: this.hooks[kind].length
    });
  }

  executeHooks(kind, payload, context = {}) {
    if (!this.hooks[kind]) {
      throw this.#error(`Unsupported hook kind: ${kind}`);
    }

    const results = this.hooks[kind].map((hook) => {
      this.metrics.hookExecutions += 1;
      return hook(this.#clone(payload), this.#clone(context));
    });

    this.#commit(`hook.${kind}.executed`, { kind, results }, context);

    return this.#freeze(results);
  }

  #registerEntity(type, store, definition, context) {
    const normalized = this.#normalizeEntity(type, definition, context);

    this.#validateEntity(normalized);

    if (store.has(normalized.id)) {
      throw this.#error(`${type} already exists: ${normalized.id}`);
    }

    store.set(normalized.id, normalized);
    this.registry.set(`${type}:${normalized.id}`, normalized);

    this.metrics.registeredItems += 1;
    this.#commit('entity.registered', { type, id: normalized.id, entity: normalized }, context);

    return normalized;
  }

  #normalizeEntity(type, definition, context) {
    if (!definition || typeof definition !== 'object') {
      throw this.#error(`${type} definition must be an object`);
    }

    const id = definition.id || definition.code || definition.name;

    if (!id || typeof id !== 'string') {
      throw this.#error(`${type} requires a string id, code or name`);
    }

    return this.#freeze({
      id,
      type,
      code: definition.code || id,
      name: definition.name || id,
      description: definition.description || '',
      namespace: definition.namespace || null,
      language: definition.language || null,
      locale: definition.locale || null,
      resource: definition.resource || null,
      key: definition.key || null,
      message: definition.message || null,
      placeholders: this.#array(definition.placeholders),
      parameters: this.#array(definition.parameters),
      variables: this.#array(definition.variables),
      formatting: this.#object(definition.formatting),
      unicode: this.#object(definition.unicode),
      encoding: this.#object(definition.encoding),
      charset: this.#object(definition.charset),
      direction: definition.direction || null,
      pluralization: this.#object(definition.pluralization),
      dateFormats: this.#object(definition.dateFormats),
      timeFormats: this.#object(definition.timeFormats),
      dateTimeFormats: this.#object(definition.dateTimeFormats),
      numberFormats: this.#object(definition.numberFormats),
      currencyFormats: this.#object(definition.currencyFormats),
      measurementUnits: this.#object(definition.measurementUnits),
      calendars: this.#object(definition.calendars),
      fallback: this.#object(definition.fallback),
      defaults: this.#object(definition.defaults),
      constraints: this.#object(definition.constraints),
      visibility: this.#object(definition.visibility),
      overrides: this.#object(definition.overrides),
      inheritance: this.#object(definition.inheritance),
      layering: this.#object(definition.layering),
      environment: definition.environment || context.environment || 'default',
      tenant: definition.tenant || context.tenant || 'global',
      workspace: definition.workspace || context.workspace || 'default',
      user: definition.user || null,
      role: definition.role || null,
      persona: definition.persona || null,
      lifecycle: definition.lifecycle || 'active',
      status: definition.status || 'enabled',
      version: definition.version || '1.0.0',
      revision: 1,
      dependencies: this.#array(definition.dependencies),
      relationships: this.#array(definition.relationships),
      ownership: this.#object(definition.ownership),
      assignment: this.#object(definition.assignment),
      approval: this.#object(definition.approval),
      review: this.#object(definition.review),
      audit: this.#object(definition.audit),
      governance: this.#object(definition.governance),
      compliance: this.#object(definition.compliance),
      security: this.#object(definition.security),
      privacy: this.#object(definition.privacy),
      monitoring: this.#object(definition.monitoring),
      metadata: this.#object(definition.metadata),
      properties: this.#object(definition.properties),
      sections: this.#array(definition.sections),
      groups: this.#array(definition.groups),
      createdAt: this.#now(),
      updatedAt: this.#now(),
      createdBy: context.actor || 'system',
      updatedBy: context.actor || 'system',
      decisionContext: this.#object(context.decisionContext),
      executionContext: this.#object(context.executionContext)
    });
  }

  #validateEntity(entity) {
    if (!entity.id || !entity.type) {
      throw this.#error('Entity requires id and type');
    }

    if (entity.direction && !['ltr', 'rtl', 'auto'].includes(entity.direction)) {
      throw this.#error(`Invalid text direction for ${entity.type}:${entity.id}`);
    }

    if (!['active', 'enabled', 'disabled', 'deprecated', 'draft'].includes(entity.status)) {
      throw this.#error(`Invalid status for ${entity.type}:${entity.id}`);
    }

    return true;
  }

  #storeFor(type) {
    const stores = {
      catalog: this.catalogs,
      namespace: this.namespaces,
      language: this.languages,
      locale: this.locales,
      resource: this.resources,
      message: this.messages,
      key: this.keys,
      profile: this.profiles,
      template: this.templates,
      preset: this.presets,
      default: this.defaults
    };

    if (!stores[type]) {
      throw this.#error(`Unsupported internationalization entity type: ${type}`);
    }

    return stores[type];
  }

  #matches(entity, criteria) {
    return Object.entries(criteria).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(entity[key]);
      return entity[key] === value;
    });
  }

  #commit(eventName, payload, context) {
    this.revision += 1;
    this.updatedAt = this.#now();

    const entry = this.#freeze({
      eventName,
      payload: this.#clone(payload),
      context: this.#clone(context),
      revision: this.revision,
      timestamp: this.updatedAt
    });

    this.history.push(entry);
    this.auditTrail.push({
      eventName,
      actor: context.actor || 'system',
      tenant: context.tenant || 'global',
      workspace: context.workspace || 'default',
      revision: this.revision,
      timestamp: this.updatedAt
    });

    this.#emit(eventName, entry);
  }

  #emit(eventName, entry) {
    const listeners = this.subscribers.get(eventName);
    const wildcard = this.subscribers.get('*');
    const handlers = [...(listeners || []), ...(wildcard || [])];

    for (const handler of handlers) {
      try {
        handler(this.#clone(entry));
      } catch (error) {
        this.metrics.errors += 1;
      }
    }
  }

  #error(message) {
    this.metrics.errors += 1;
    return new Error(`[AIKnowledgeInternationalizationManager] ${message}`);
  }

  #array(value) {
    return Array.isArray(value) ? this.#clone(value) : [];
  }

  #object(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? this.#clone(value) : {};
  }

  #clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  #freeze(value) {
    return Object.freeze(value);
  }

  #now() {
    return new Date().toISOString();
  }
}

module.exports = AIKnowledgeInternationalizationManager;