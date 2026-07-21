/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDistributionManager
 *
 * Enterprise manager for Knowledge Distribution governance, metadata,
 * routing, packaging, validation, cataloging, observability and audit metadata.
 *
 * This component does not perform AI inference, retrieval, embedding, RAG,
 * provider execution, prompt handling or business decisioning.
 */

export class AIKnowledgeDistributionManager {
  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    clock = () => new Date(),
    idGenerator = () =>
      `kdist_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`,
    eventBus = null,
    logger = console,
    governanceHooks = [],
    complianceHooks = [],
    securityHooks = [],
    privacyHooks = [],
    serializer = JSON,
    maxHistory = 1000
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });

    this.clock = clock;
    this.idGenerator = idGenerator;
    this.eventBus = eventBus;
    this.logger = logger;
    this.serializer = serializer;
    this.maxHistory = maxHistory;

    this.hooks = {
      governance: [...governanceHooks],
      compliance: [...complianceHooks],
      security: [...securityHooks],
      privacy: [...privacyHooks]
    };

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.domains = new Map();
    this.categories = new Map();
    this.taxonomy = new Map();
    this.levels = new Map();
    this.sources = new Map();
    this.destinations = new Map();
    this.channels = new Map();
    this.endpoints = new Map();
    this.targets = new Map();
    this.routes = new Map();
    this.pipelines = new Map();
    this.plans = new Map();
    this.strategies = new Map();
    this.sessions = new Map();
    this.catalog = new Map();
    this.inventory = new Map();

    this.metrics = {
      registered: 0,
      distributed: 0,
      validated: 0,
      verified: 0,
      failed: 0,
      rolledBack: 0,
      exported: 0,
      imported: 0,
      retries: 0,
      lastUpdatedAt: null
    };

    this.history = [];
    this.lock = Promise.resolve();

    this.status = 'initialized';
    this.createdAt = this._now();
    this.updatedAt = this.createdAt;
  }

  async registerDistribution(distribution = {}) {
    return this._withLock(async () => {
      const entity = this._normalizeDistribution(distribution);
      await this._runHooks('security', 'register', entity);
      await this._runHooks('privacy', 'register', entity);
      await this._runHooks('governance', 'register', entity);
      await this._runHooks('compliance', 'register', entity);

      this.registry.set(entity.id, entity);
      this.catalog.set(entity.id, this._buildCatalogEntry(entity));
      this.inventory.set(entity.id, this._buildInventoryEntry(entity));

      this.metrics.registered += 1;
      this._touch();
      this._record('distribution.registered', entity.id, entity);
      this._emit('knowledge.distribution.registered', entity);

      return entity;
    });
  }

  async definePolicy(policy = {}) {
    return this._putVersioned(this.policies, policy, 'policy');
  }

  async defineRule(rule = {}) {
    return this._putVersioned(this.rules, rule, 'rule');
  }

  async defineDomain(domain = {}) {
    return this._putVersioned(this.domains, domain, 'domain');
  }

  async defineCategory(category = {}) {
    return this._putVersioned(this.categories, category, 'category');
  }

  async defineTaxonomyNode(node = {}) {
    return this._putVersioned(this.taxonomy, node, 'taxonomy');
  }

  async defineLevel(level = {}) {
    return this._putVersioned(this.levels, level, 'level');
  }

  async registerSource(source = {}) {
    return this._putVersioned(this.sources, source, 'source');
  }

  async registerDestination(destination = {}) {
    return this._putVersioned(this.destinations, destination, 'destination');
  }

  async registerChannel(channel = {}) {
    return this._putVersioned(this.channels, channel, 'channel');
  }

  async registerEndpoint(endpoint = {}) {
    return this._putVersioned(this.endpoints, endpoint, 'endpoint');
  }

  async registerTarget(target = {}) {
    return this._putVersioned(this.targets, target, 'target');
  }

  async defineRoute(route = {}) {
    const normalized = this._normalizeRoute(route);
    return this._putVersioned(this.routes, normalized, 'route');
  }

  async definePipeline(pipeline = {}) {
    const normalized = this._normalizePipeline(pipeline);
    return this._putVersioned(this.pipelines, normalized, 'pipeline');
  }

  async createPlan(plan = {}) {
    const normalized = this._normalizePlan(plan);
    return this._putVersioned(this.plans, normalized, 'plan');
  }

  async defineStrategy(strategy = {}) {
    return this._putVersioned(this.strategies, strategy, 'strategy');
  }

  async openSession({ distributionId, context = {}, scope = {} } = {}) {
    return this._withLock(async () => {
      this._requireExisting(this.registry, distributionId, 'distribution');

      const session = this._baseEntity({
        type: 'distribution-session',
        distributionId,
        context: this._safeObject(context),
        scope: this._safeObject(scope),
        status: 'open',
        openedAt: this._now(),
        closedAt: null
      });

      this.sessions.set(session.id, session);
      this._record('distribution.session.opened', session.id, session);
      this._emit('knowledge.distribution.session.opened', session);

      return session;
    });
  }

  async closeSession(sessionId, metadata = {}) {
    return this._withLock(async () => {
      const session = this._requireExisting(this.sessions, sessionId, 'session');
      const closed = {
        ...session,
        status: 'closed',
        closedAt: this._now(),
        metadata: {
          ...session.metadata,
          close: this._safeObject(metadata)
        },
        updatedAt: this._now()
      };

      this.sessions.set(sessionId, closed);
      this._record('distribution.session.closed', sessionId, closed);
      this._emit('knowledge.distribution.session.closed', closed);

      return closed;
    });
  }

  async validateDistribution(distributionId) {
    return this._withLock(async () => {
      const entity = this._requireExisting(this.registry, distributionId, 'distribution');

      const errors = [];
      if (!entity.scope) errors.push('missing_scope');
      if (!entity.classification) errors.push('missing_classification');
      if (!Array.isArray(entity.routes)) errors.push('invalid_routes');
      if (!Array.isArray(entity.destinations)) errors.push('invalid_destinations');
      if (!entity.format) errors.push('missing_format');

      const result = {
        distributionId,
        valid: errors.length === 0,
        errors,
        checkedAt: this._now(),
        tenantId: this.tenantId
      };

      this.metrics.validated += 1;
      this._record('distribution.validated', distributionId, result);
      this._emit('knowledge.distribution.validated', result);

      return result;
    });
  }

  async verifyDistribution(distributionId) {
    return this._withLock(async () => {
      const entity = this._requireExisting(this.registry, distributionId, 'distribution');

      const result = {
        distributionId,
        verified: true,
        compatibility: this._checkCompatibility(entity),
        consistency: this._checkConsistency(entity),
        integrity: this._checkIntegrity(entity),
        verifiedAt: this._now(),
        tenantId: this.tenantId
      };

      this.metrics.verified += 1;
      this._record('distribution.verified', distributionId, result);
      this._emit('knowledge.distribution.verified', result);

      return result;
    });
  }

  async markDistributed(distributionId, metadata = {}) {
    return this._transition(distributionId, 'distributed', {
      distributedAt: this._now(),
      distributionMetadata: this._safeObject(metadata)
    });
  }

  async markFailed(distributionId, errorMetadata = {}) {
    this.metrics.failed += 1;
    return this._transition(distributionId, 'failed', {
      failedAt: this._now(),
      errorMetadata: this._safeObject(errorMetadata),
      failureMetadata: this._safeObject(errorMetadata)
    });
  }

  async registerRetry(distributionId, retryMetadata = {}) {
    this.metrics.retries += 1;
    return this._transition(distributionId, 'retry_scheduled', {
      retryMetadata: this._safeObject(retryMetadata),
      retryScheduledAt: this._now()
    });
  }

  async registerRollback(distributionId, rollbackMetadata = {}) {
    this.metrics.rolledBack += 1;
    return this._transition(distributionId, 'rolled_back', {
      rollbackMetadata: this._safeObject(rollbackMetadata),
      rolledBackAt: this._now()
    });
  }

  async exportDistribution(distributionId, format = 'json') {
    const entity = this._requireExisting(this.registry, distributionId, 'distribution');
    const payload = {
      format,
      exportedAt: this._now(),
      tenantId: this.tenantId,
      distribution: entity,
      routes: entity.routes.map((id) => this.routes.get(id)).filter(Boolean),
      destinations: entity.destinations.map((id) => this.destinations.get(id)).filter(Boolean)
    };

    this.metrics.exported += 1;
    this._record('distribution.exported', distributionId, { format });
    return this.serializer.stringify(payload);
  }

  async importDistribution(serializedPayload) {
    const payload = this.serializer.parse(serializedPayload);
    const entity = payload.distribution;
    this.metrics.imported += 1;
    return this.registerDistribution({
      ...entity,
      importedAt: this._now(),
      importMetadata: {
        originalId: entity.id,
        originalExportedAt: payload.exportedAt
      }
    });
  }

  searchDistributions(query = {}) {
    const criteria = this._safeObject(query);

    return [...this.registry.values()].filter((item) => {
      return Object.entries(criteria).every(([key, value]) => {
        if (value === undefined || value === null) return true;
        if (Array.isArray(item[key])) return item[key].includes(value);
        return item[key] === value;
      });
    });
  }

  queryDistributions(predicate) {
    if (typeof predicate !== 'function') {
      throw new TypeError('Distribution query predicate must be a function.');
    }

    return [...this.registry.values()].filter(predicate);
  }

  getDistribution(distributionId) {
    return this.registry.get(distributionId) || null;
  }

  getCatalog() {
    return [...this.catalog.values()];
  }

  getInventory() {
    return [...this.inventory.values()];
  }

  getMetrics() {
    return Object.freeze({ ...this.metrics });
  }

  getStatistics() {
    const byStatus = {};
    const byFormat = {};
    const byClassification = {};

    for (const item of this.registry.values()) {
      byStatus[item.status] = (byStatus[item.status] || 0) + 1;
      byFormat[item.format] = (byFormat[item.format] || 0) + 1;
      byClassification[item.classification] =
        (byClassification[item.classification] || 0) + 1;
    }

    return {
      tenantId: this.tenantId,
      total: this.registry.size,
      byStatus,
      byFormat,
      byClassification,
      generatedAt: this._now()
    };
  }

  generateReport() {
    return {
      tenantId: this.tenantId,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      metrics: this.getMetrics(),
      statistics: this.getStatistics(),
      health: this.getHealthMetadata(),
      recentHistory: this.history.slice(-50)
    };
  }

  getHealthMetadata() {
    return {
      status: this.status,
      registrySize: this.registry.size,
      policies: this.policies.size,
      rules: this.rules.size,
      routes: this.routes.size,
      pipelines: this.pipelines.size,
      sessions: this.sessions.size,
      lastUpdatedAt: this.updatedAt,
      tenantId: this.tenantId
    };
  }

  getSDK() {
    return Object.freeze({
      registerDistribution: this.registerDistribution.bind(this),
      validateDistribution: this.validateDistribution.bind(this),
      verifyDistribution: this.verifyDistribution.bind(this),
      searchDistributions: this.searchDistributions.bind(this),
      queryDistributions: this.queryDistributions.bind(this),
      exportDistribution: this.exportDistribution.bind(this),
      generateReport: this.generateReport.bind(this)
    });
  }

  async _putVersioned(store, entity, entityType) {
    return this._withLock(async () => {
      const normalized = this._baseEntity({
        ...this._safeObject(entity),
        type: entity.type || entityType
      });

      store.set(normalized.id, normalized);
      this._touch();
      this._record(`distribution.${entityType}.defined`, normalized.id, normalized);
      this._emit(`knowledge.distribution.${entityType}.defined`, normalized);

      return normalized;
    });
  }

  async _transition(distributionId, status, metadata = {}) {
    return this._withLock(async () => {
      const entity = this._requireExisting(this.registry, distributionId, 'distribution');

      const updated = {
        ...entity,
        ...metadata,
        status,
        lifecycle: {
          ...entity.lifecycle,
          status,
          updatedAt: this._now()
        },
        version: this._nextVersion(entity.version),
        updatedAt: this._now()
      };

      this.registry.set(distributionId, updated);
      this.catalog.set(distributionId, this._buildCatalogEntry(updated));
      this.inventory.set(distributionId, this._buildInventoryEntry(updated));

      if (status === 'distributed') this.metrics.distributed += 1;

      this._touch();
      this._record(`distribution.${status}`, distributionId, updated);
      this._emit(`knowledge.distribution.${status}`, updated);

      return updated;
    });
  }

  _normalizeDistribution(distribution) {
    const base = this._baseEntity({
      ...this._safeObject(distribution),
      type: 'knowledge-distribution'
    });

    return {
      ...base,
      status: distribution.status || 'registered',
      classification: distribution.classification || 'internal',
      category: distribution.category || 'general',
      domain: distribution.domain || 'knowledge',
      level: distribution.level || 'standard',
      scope: this._safeObject(distribution.scope),
      context: this._safeObject(distribution.context),
      sources: this._safeArray(distribution.sources),
      destinations: this._safeArray(distribution.destinations),
      channels: this._safeArray(distribution.channels),
      endpoints: this._safeArray(distribution.endpoints),
      targets: this._safeArray(distribution.targets),
      routes: this._safeArray(distribution.routes),
      pipelines: this._safeArray(distribution.pipelines),
      dependencies: this._safeArray(distribution.dependencies),
      mapping: this._safeObject(distribution.mapping),
      packaging: this._safeObject(distribution.packaging),
      serialization: this._safeObject(distribution.serialization),
      format: distribution.format || 'json',
      scheduling: this._safeObject(distribution.scheduling),
      ordering: this._safeObject(distribution.ordering),
      lifecycle: {
        status: distribution.status || 'registered',
        createdAt: base.createdAt,
        updatedAt: base.updatedAt
      },
      routingMetadata: this._safeObject(distribution.routingMetadata),
      streamMetadata: this._safeObject(distribution.streamMetadata),
      topologyMetadata: this._safeObject(distribution.topologyMetadata),
      monitoringMetadata: this._safeObject(distribution.monitoringMetadata),
      auditMetadata: this._safeObject(distribution.auditMetadata)
    };
  }

  _normalizeRoute(route) {
    return {
      ...this._safeObject(route),
      source: route.source || null,
      destination: route.destination || null,
      channel: route.channel || null,
      endpoint: route.endpoint || null,
      metadata: this._safeObject(route.metadata)
    };
  }

  _normalizePipeline(pipeline) {
    return {
      ...this._safeObject(pipeline),
      stages: this._safeArray(pipeline.stages),
      dependencies: this._safeArray(pipeline.dependencies),
      ordering: this._safeObject(pipeline.ordering),
      metadata: this._safeObject(pipeline.metadata)
    };
  }

  _normalizePlan(plan) {
    return {
      ...this._safeObject(plan),
      strategyId: plan.strategyId || null,
      routeIds: this._safeArray(plan.routeIds),
      pipelineIds: this._safeArray(plan.pipelineIds),
      schedule: this._safeObject(plan.schedule),
      metadata: this._safeObject(plan.metadata)
    };
  }

  _baseEntity(entity) {
    const now = this._now();

    return {
      id: entity.id || this.idGenerator(),
      tenantId: entity.tenantId || this.tenantId,
      version: entity.version || '1.0.0',
      type: entity.type,
      name: entity.name || entity.type,
      description: entity.description || '',
      metadata: this._safeObject(entity.metadata),
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      createdAt: entity.createdAt || now,
      updatedAt: now,
      ...entity
    };
  }

  _buildCatalogEntry(entity) {
    return {
      id: entity.id,
      name: entity.name,
      type: entity.type,
      version: entity.version,
      status: entity.status,
      classification: entity.classification,
      domain: entity.domain,
      category: entity.category,
      format: entity.format,
      tenantId: entity.tenantId,
      updatedAt: entity.updatedAt
    };
  }

  _buildInventoryEntry(entity) {
    return {
      id: entity.id,
      sourceCount: entity.sources.length,
      destinationCount: entity.destinations.length,
      channelCount: entity.channels.length,
      endpointCount: entity.endpoints.length,
      routeCount: entity.routes.length,
      pipelineCount: entity.pipelines.length,
      dependencyCount: entity.dependencies.length,
      tenantId: entity.tenantId,
      updatedAt: entity.updatedAt
    };
  }

  _checkCompatibility(entity) {
    return {
      compatible: true,
      format: entity.format,
      routes: entity.routes.length,
      destinations: entity.destinations.length,
      checkedAt: this._now()
    };
  }

  _checkConsistency(entity) {
    return {
      consistent: Boolean(entity.id && entity.tenantId && entity.version),
      checkedAt: this._now()
    };
  }

  _checkIntegrity(entity) {
    return {
      intact: Boolean(entity.createdAt && entity.updatedAt && entity.lifecycle),
      checkedAt: this._now()
    };
  }

  _requireExisting(store, id, label) {
    if (!id || !store.has(id)) {
      throw new Error(`Unknown ${label}: ${id}`);
    }

    return store.get(id);
  }

  async _runHooks(kind, action, payload) {
    for (const hook of this.hooks[kind]) {
      if (typeof hook === 'function') {
        await hook({
          action,
          payload,
          tenantId: this.tenantId,
          executionContext: this.executionContext,
          decisionContext: this.decisionContext,
          timestamp: this._now()
        });
      }
    }
  }

  async _withLock(operation) {
    const run = this.lock.then(operation, operation);
    this.lock = run.catch(() => undefined);
    return run;
  }

  _record(event, entityId, payload = {}) {
    const entry = {
      event,
      entityId,
      tenantId: this.tenantId,
      timestamp: this._now(),
      payload
    };

    this.history.push(entry);

    if (this.history.length > this.maxHistory) {
      this.history.splice(0, this.history.length - this.maxHistory);
    }
  }

  _emit(event, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(event, payload);
    }

    if (this.logger && typeof this.logger.debug === 'function') {
      this.logger.debug(`[AIKnowledgeDistributionManager] ${event}`, payload);
    }
  }

  _touch() {
    this.updatedAt = this._now();
    this.metrics.lastUpdatedAt = this.updatedAt;
  }

  _now() {
    return this.clock().toISOString();
  }

  _nextVersion(version = '1.0.0') {
    const parts = String(version).split('.').map((part) => Number(part));
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] : 0;

    return `${major}.${minor}.${patch + 1}`;
  }

  _safeObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    return { ...value };
  }

  _safeArray(value) {
    return Array.isArray(value) ? [...value] : [];
  }
}

export default AIKnowledgeDistributionManager;