/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeObservabilityManager
 *
 * Centralized Enterprise Observability Manager for the Knowledge Layer.
 *
 * Scope:
 * - Observability registry
 * - Observability policies, rules, metadata, lifecycle, taxonomy
 * - Observability signals, telemetry metadata, logs metadata, traces metadata
 * - Observability sessions, context, sources, targets, services, resources
 * - Observability statistics, snapshots, restore, import/export, serialization
 * - Governance, compliance, security and privacy hooks
 *
 * Explicitly excluded:
 * - AI inference
 * - Retrieval
 * - Embeddings
 * - RAG
 * - Vector store
 * - Prompt management
 * - Provider execution
 * - Reasoning
 */

export default class AIKnowledgeObservabilityManager {
  static DEFAULT_VERSION = '1.0.0';

  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    policies = [],
    rules = [],
    hooks = {},
    clock = () => new Date(),
    idGenerator = null,
    eventBus = null,
    logger = null
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });

    this.clock = clock;
    this.idGenerator = idGenerator || (() => crypto.randomUUID());
    this.eventBus = eventBus;
    this.logger = logger;

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.sessions = new Map();
    this.snapshots = new Map();
    this.statistics = new Map();
    this.trends = new Map();

    this.hooks = {
      governance: hooks.governance || null,
      compliance: hooks.compliance || null,
      security: hooks.security || null,
      privacy: hooks.privacy || null
    };

    this.lifecycleState = 'initialized';
    this.version = AIKnowledgeObservabilityManager.DEFAULT_VERSION;
    this.createdAt = this.#now();
    this.updatedAt = this.createdAt;

    policies.forEach(policy => this.registerPolicy(policy));
    rules.forEach(rule => this.registerRule(rule));
  }

  registerObservabilityRecord(record) {
    const normalized = this.#normalizeRecord(record);
    this.#validateRecord(normalized);
    this.#executeHooks('beforeRegister', normalized);

    this.registry.set(normalized.id, normalized);
    this.#updateStatistics(normalized);
    this.#touch();

    this.#emit('observability.record.registered', normalized);
    this.#executeHooks('afterRegister', normalized);

    return normalized;
  }

  updateObservabilityRecord(id, patch = {}) {
    const existing = this.getObservabilityRecord(id);

    const updated = Object.freeze({
      ...existing,
      ...patch,
      id: existing.id,
      tenantId: existing.tenantId,
      version: this.#incrementVersion(existing.version),
      updatedAt: this.#now()
    });

    this.#validateRecord(updated);
    this.#executeHooks('beforeUpdate', updated);

    this.registry.set(id, updated);
    this.#updateStatistics(updated);
    this.#touch();

    this.#emit('observability.record.updated', updated);
    this.#executeHooks('afterUpdate', updated);

    return updated;
  }

  removeObservabilityRecord(id) {
    const existing = this.getObservabilityRecord(id);

    this.#executeHooks('beforeRemove', existing);
    this.registry.delete(id);
    this.#touch();

    this.#emit('observability.record.removed', existing);
    this.#executeHooks('afterRemove', existing);

    return existing;
  }

  getObservabilityRecord(id) {
    if (!this.registry.has(id)) {
      throw new Error(`Observability record not found: ${id}`);
    }

    return this.registry.get(id);
  }

  listObservabilityRecords(filters = {}) {
    return [...this.registry.values()].filter(record =>
      this.#matchesFilters(record, filters)
    );
  }

  searchObservabilityRecords(query = {}) {
    const {
      text,
      domain,
      category,
      classification,
      level,
      component,
      service,
      source,
      target,
      status,
      lifecycleState,
      from,
      to,
      limit = 100,
      offset = 0
    } = query;

    let results = this.listObservabilityRecords({
      domain,
      category,
      classification,
      level,
      component,
      service,
      source,
      target,
      status,
      lifecycleState
    });

    if (text) {
      const needle = String(text).toLowerCase();
      results = results.filter(record =>
        JSON.stringify(record).toLowerCase().includes(needle)
      );
    }

    if (from) {
      results = results.filter(record => new Date(record.createdAt) >= new Date(from));
    }

    if (to) {
      results = results.filter(record => new Date(record.createdAt) <= new Date(to));
    }

    return results.slice(offset, offset + limit);
  }

  queryObservabilityRecords(predicate) {
    if (typeof predicate !== 'function') {
      throw new TypeError('Observability query predicate must be a function');
    }

    return [...this.registry.values()].filter(predicate);
  }

  registerPolicy(policy) {
    const normalized = this.#normalizePolicy(policy);
    this.policies.set(normalized.id, normalized);
    this.#touch();
    this.#emit('observability.policy.registered', normalized);
    return normalized;
  }

  registerRule(rule) {
    const normalized = this.#normalizeRule(rule);
    this.rules.set(normalized.id, normalized);
    this.#touch();
    this.#emit('observability.rule.registered', normalized);
    return normalized;
  }

  validateRecord(record) {
    const normalized = this.#normalizeRecord(record);
    this.#validateRecord(normalized);
    return true;
  }

  startSession(context = {}) {
    const session = Object.freeze({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      context: Object.freeze({ ...context }),
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      status: 'active',
      startedAt: this.#now(),
      endedAt: null,
      version: this.version
    });

    this.sessions.set(session.id, session);
    this.#touch();
    this.#emit('observability.session.started', session);

    return session;
  }

  endSession(sessionId, status = 'completed') {
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Observability session not found: ${sessionId}`);
    }

    const existing = this.sessions.get(sessionId);
    const ended = Object.freeze({
      ...existing,
      status,
      endedAt: this.#now()
    });

    this.sessions.set(sessionId, ended);
    this.#touch();
    this.#emit('observability.session.ended', ended);

    return ended;
  }

  createSnapshot(label = 'snapshot') {
    const snapshot = Object.freeze({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      label,
      version: this.version,
      lifecycleState: this.lifecycleState,
      createdAt: this.#now(),
      registry: this.serializeRegistry(),
      policies: this.serializePolicies(),
      rules: this.serializeRules(),
      statistics: this.serializeStatistics()
    });

    this.snapshots.set(snapshot.id, snapshot);
    this.#emit('observability.snapshot.created', snapshot);

    return snapshot;
  }

  restoreSnapshot(snapshotId) {
    if (!this.snapshots.has(snapshotId)) {
      throw new Error(`Observability snapshot not found: ${snapshotId}`);
    }

    const snapshot = this.snapshots.get(snapshotId);

    this.registry = new Map(snapshot.registry.map(item => [item.id, Object.freeze(item)]));
    this.policies = new Map(snapshot.policies.map(item => [item.id, Object.freeze(item)]));
    this.rules = new Map(snapshot.rules.map(item => [item.id, Object.freeze(item)]));
    this.statistics = new Map(snapshot.statistics.map(item => [item.key, item.value]));

    this.lifecycleState = 'restored';
    this.#touch();

    this.#emit('observability.snapshot.restored', snapshot);

    return snapshot;
  }

  exportState() {
    return Object.freeze({
      tenantId: this.tenantId,
      version: this.version,
      lifecycleState: this.lifecycleState,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      registry: this.serializeRegistry(),
      policies: this.serializePolicies(),
      rules: this.serializeRules(),
      sessions: [...this.sessions.values()],
      snapshots: [...this.snapshots.values()],
      statistics: this.serializeStatistics(),
      trends: [...this.trends.entries()]
    });
  }

  importState(state) {
    if (!state || typeof state !== 'object') {
      throw new TypeError('Invalid observability state');
    }

    this.registry = new Map((state.registry || []).map(item => [item.id, Object.freeze(item)]));
    this.policies = new Map((state.policies || []).map(item => [item.id, Object.freeze(item)]));
    this.rules = new Map((state.rules || []).map(item => [item.id, Object.freeze(item)]));
    this.sessions = new Map((state.sessions || []).map(item => [item.id, Object.freeze(item)]));
    this.snapshots = new Map((state.snapshots || []).map(item => [item.id, Object.freeze(item)]));
    this.statistics = new Map((state.statistics || []).map(item => [item.key, item.value]));
    this.trends = new Map(state.trends || []);

    this.lifecycleState = 'imported';
    this.#touch();

    this.#emit('observability.state.imported', this.exportState());

    return this.exportState();
  }

  serialize() {
    return JSON.stringify(this.exportState());
  }

  deserialize(serialized) {
    if (typeof serialized !== 'string') {
      throw new TypeError('Serialized observability state must be a string');
    }

    return this.importState(JSON.parse(serialized));
  }

  serializeRegistry() {
    return [...this.registry.values()];
  }

  serializePolicies() {
    return [...this.policies.values()];
  }

  serializeRules() {
    return [...this.rules.values()];
  }

  serializeStatistics() {
    return [...this.statistics.entries()].map(([key, value]) => ({ key, value }));
  }

  getStatistics() {
    return Object.freeze(Object.fromEntries(this.statistics));
  }

  getHealthMetadata() {
    return Object.freeze({
      tenantId: this.tenantId,
      lifecycleState: this.lifecycleState,
      registrySize: this.registry.size,
      policyCount: this.policies.size,
      ruleCount: this.rules.size,
      sessionCount: this.sessions.size,
      snapshotCount: this.snapshots.size,
      updatedAt: this.updatedAt,
      version: this.version
    });
  }

  getSDK() {
    return Object.freeze({
      register: record => this.registerObservabilityRecord(record),
      update: (id, patch) => this.updateObservabilityRecord(id, patch),
      remove: id => this.removeObservabilityRecord(id),
      get: id => this.getObservabilityRecord(id),
      list: filters => this.listObservabilityRecords(filters),
      search: query => this.searchObservabilityRecords(query),
      query: predicate => this.queryObservabilityRecords(predicate),
      snapshot: label => this.createSnapshot(label),
      restore: id => this.restoreSnapshot(id),
      export: () => this.exportState(),
      import: state => this.importState(state),
      health: () => this.getHealthMetadata(),
      statistics: () => this.getStatistics()
    });
  }

  #normalizeRecord(record) {
    if (!record || typeof record !== 'object') {
      throw new TypeError('Observability record must be an object');
    }

    const now = this.#now();

    return Object.freeze({
      id: record.id || this.idGenerator(),
      tenantId: record.tenantId || this.tenantId,
      domain: record.domain || 'knowledge',
      category: record.category || 'general',
      classification: record.classification || 'internal',
      taxonomy: Object.freeze(record.taxonomy || {}),
      level: record.level || 'info',
      lifecycleState: record.lifecycleState || 'active',
      version: record.version || this.version,
      scope: Object.freeze(record.scope || {}),
      sessionId: record.sessionId || null,
      context: Object.freeze(record.context || {}),
      source: record.source || null,
      target: record.target || null,
      component: record.component || null,
      service: record.service || null,
      resource: record.resource || null,
      signal: record.signal || null,
      telemetry: Object.freeze(record.telemetry || {}),
      logs: Object.freeze(record.logs || {}),
      trace: Object.freeze(record.trace || {}),
      span: Object.freeze(record.span || {}),
      correlation: Object.freeze(record.correlation || {}),
      diagnostics: Object.freeze(record.diagnostics || {}),
      profiling: Object.freeze(record.profiling || {}),
      instrumentation: Object.freeze(record.instrumentation || {}),
      health: Object.freeze(record.health || {}),
      availability: Object.freeze(record.availability || {}),
      reliability: Object.freeze(record.reliability || {}),
      performance: Object.freeze(record.performance || {}),
      capacity: Object.freeze(record.capacity || {}),
      load: Object.freeze(record.load || {}),
      status: record.status || 'registered',
      events: Object.freeze(record.events || []),
      alerts: Object.freeze(record.alerts || {}),
      notifications: Object.freeze(record.notifications || {}),
      metadata: Object.freeze(record.metadata || {}),
      createdAt: record.createdAt || now,
      updatedAt: record.updatedAt || now
    });
  }

  #normalizePolicy(policy) {
    if (!policy || typeof policy !== 'object') {
      throw new TypeError('Observability policy must be an object');
    }

    return Object.freeze({
      id: policy.id || this.idGenerator(),
      tenantId: policy.tenantId || this.tenantId,
      name: policy.name,
      description: policy.description || '',
      enabled: policy.enabled !== false,
      scope: Object.freeze(policy.scope || {}),
      metadata: Object.freeze(policy.metadata || {}),
      version: policy.version || this.version,
      createdAt: policy.createdAt || this.#now(),
      updatedAt: policy.updatedAt || this.#now()
    });
  }

  #normalizeRule(rule) {
    if (!rule || typeof rule !== 'object') {
      throw new TypeError('Observability rule must be an object');
    }

    return Object.freeze({
      id: rule.id || this.idGenerator(),
      tenantId: rule.tenantId || this.tenantId,
      name: rule.name,
      enabled: rule.enabled !== false,
      level: rule.level || 'info',
      domain: rule.domain || 'knowledge',
      category: rule.category || 'general',
      condition: rule.condition || null,
      metadata: Object.freeze(rule.metadata || {}),
      version: rule.version || this.version,
      createdAt: rule.createdAt || this.#now(),
      updatedAt: rule.updatedAt || this.#now()
    });
  }

  #validateRecord(record) {
    const required = ['id', 'tenantId', 'domain', 'category', 'classification', 'level', 'lifecycleState', 'version'];

    for (const field of required) {
      if (!record[field]) {
        throw new Error(`Invalid observability record: missing ${field}`);
      }
    }

    return true;
  }

  #matchesFilters(record, filters) {
    return Object.entries(filters).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      return record[key] === value;
    });
  }

  #updateStatistics(record) {
    this.#incrementStatistic('records.total');
    this.#incrementStatistic(`domain.${record.domain}`);
    this.#incrementStatistic(`category.${record.category}`);
    this.#incrementStatistic(`level.${record.level}`);
    this.#incrementStatistic(`status.${record.status}`);
  }

  #incrementStatistic(key) {
    this.statistics.set(key, (this.statistics.get(key) || 0) + 1);
  }

  #incrementVersion(version) {
    const parts = String(version || this.version).split('.').map(Number);
    const major = parts[0] || 1;
    const minor = parts[1] || 0;
    const patch = (parts[2] || 0) + 1;
    return `${major}.${minor}.${patch}`;
  }

  #executeHooks(stage, payload) {
    for (const hook of Object.values(this.hooks)) {
      if (hook && typeof hook[stage] === 'function') {
        hook[stage](payload);
      }
    }
  }

  #emit(type, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, payload);
    }

    if (this.logger && typeof this.logger.debug === 'function') {
      this.logger.debug(type, payload);
    }
  }

  #touch() {
    this.updatedAt = this.#now();
  }

  #now() {
    return this.clock().toISOString();
  }
}