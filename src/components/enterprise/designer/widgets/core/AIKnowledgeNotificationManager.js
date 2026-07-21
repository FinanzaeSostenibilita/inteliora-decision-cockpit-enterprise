'use strict';

/**
 * AIKnowledgeNotificationManager
 *
 * Enterprise manager dedicated exclusively to Knowledge Layer Notification Metadata.
 * No AI logic, no retrieval, no embeddings, no RAG, no provider calls.
 */
class AIKnowledgeNotificationManager {
  constructor({
    tenantId = 'default',
    context = {},
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null,
    governanceHooks = [],
    complianceHooks = [],
    securityHooks = [],
    privacyHooks = [],
    initialNotifications = []
  } = {}) {
    this.tenantId = tenantId;
    this.context = Object.freeze({ ...context });
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => `kn-${Date.now()}-${Math.random().toString(36).slice(2)}`);

    this.governanceHooks = governanceHooks;
    this.complianceHooks = complianceHooks;
    this.securityHooks = securityHooks;
    this.privacyHooks = privacyHooks;

    this.registry = new Map();
    this.catalog = new Map();
    this.inventory = new Map();
    this.sessions = new Map();
    this.metrics = {
      created: 0,
      updated: 0,
      validated: 0,
      verified: 0,
      exported: 0,
      imported: 0,
      errors: 0
    };

    initialNotifications.forEach((notification) => this.register(notification));
  }

  register(notificationMetadata) {
    const metadata = this.#normalize(notificationMetadata);
    this.#validate(metadata);
    this.#runHooks('register', metadata);

    this.registry.set(metadata.id, metadata);
    this.#index(metadata);

    this.metrics.created += 1;
    this.#emit('knowledge.notification.registered', metadata);

    return metadata;
  }

  update(notificationId, patch = {}) {
    const current = this.get(notificationId);
    const next = this.#normalize({
      ...current,
      ...patch,
      id: current.id,
      version: this.#nextVersion(current.version),
      updatedAt: this.clock().toISOString()
    });

    this.#validate(next);
    this.#runHooks('update', next);

    this.registry.set(next.id, next);
    this.#index(next);

    this.metrics.updated += 1;
    this.#emit('knowledge.notification.updated', next);

    return next;
  }

  get(notificationId) {
    if (!this.registry.has(notificationId)) {
      throw this.#error(`Notification metadata not found: ${notificationId}`, 'NOTIFICATION_NOT_FOUND');
    }
    return this.registry.get(notificationId);
  }

  exists(notificationId) {
    return this.registry.has(notificationId);
  }

  remove(notificationId) {
    const metadata = this.get(notificationId);
    this.#runHooks('remove', metadata);

    this.registry.delete(notificationId);
    this.catalog.delete(notificationId);
    this.inventory.delete(notificationId);

    this.#emit('knowledge.notification.removed', metadata);
    return metadata;
  }

  list({ domain, category, level, channel, status, tenantId } = {}) {
    return [...this.registry.values()].filter((item) => {
      return (!domain || item.domain === domain)
        && (!category || item.category === category)
        && (!level || item.level === level)
        && (!channel || item.channels.includes(channel))
        && (!status || item.status === status)
        && (!tenantId || item.tenantId === tenantId);
    });
  }

  query(predicate) {
    if (typeof predicate !== 'function') {
      throw this.#error('Query predicate must be a function.', 'INVALID_QUERY');
    }
    return [...this.registry.values()].filter(predicate);
  }

  search(text) {
    const needle = String(text || '').toLowerCase();
    return this.query((item) => JSON.stringify(item).toLowerCase().includes(needle));
  }

  validate(notificationId) {
    const metadata = this.get(notificationId);
    this.#validate(metadata);
    this.metrics.validated += 1;
    this.#emit('knowledge.notification.validated', metadata);
    return true;
  }

  verify(notificationId) {
    const metadata = this.get(notificationId);

    const verified = Boolean(
      metadata.id &&
      metadata.domain &&
      metadata.category &&
      metadata.level &&
      metadata.status &&
      Array.isArray(metadata.channels) &&
      Array.isArray(metadata.recipients)
    );

    if (!verified) {
      throw this.#error(`Notification metadata verification failed: ${notificationId}`, 'VERIFICATION_FAILED');
    }

    this.metrics.verified += 1;
    this.#emit('knowledge.notification.verified', metadata);
    return true;
  }

  createSession({ sessionId = this.idGenerator(), scope = {}, context = {} } = {}) {
    const session = Object.freeze({
      sessionId,
      tenantId: this.tenantId,
      scope: Object.freeze({ ...scope }),
      context: Object.freeze({ ...this.context, ...context }),
      createdAt: this.clock().toISOString(),
      status: 'active'
    });

    this.sessions.set(sessionId, session);
    this.#emit('knowledge.notification.session.created', session);

    return session;
  }

  closeSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw this.#error(`Notification session not found: ${sessionId}`, 'SESSION_NOT_FOUND');
    }

    const closed = Object.freeze({
      ...session,
      status: 'closed',
      closedAt: this.clock().toISOString()
    });

    this.sessions.set(sessionId, closed);
    this.#emit('knowledge.notification.session.closed', closed);

    return closed;
  }

  export() {
    const payload = Object.freeze({
      tenantId: this.tenantId,
      exportedAt: this.clock().toISOString(),
      notifications: [...this.registry.values()],
      metrics: { ...this.metrics }
    });

    this.metrics.exported += 1;
    this.#emit('knowledge.notification.exported', payload);

    return JSON.stringify(payload);
  }

  import(serializedPayload) {
    const payload = typeof serializedPayload === 'string'
      ? JSON.parse(serializedPayload)
      : serializedPayload;

    if (!payload || !Array.isArray(payload.notifications)) {
      throw this.#error('Invalid notification import payload.', 'INVALID_IMPORT_PAYLOAD');
    }

    const imported = payload.notifications.map((item) => this.register(item));
    this.metrics.imported += imported.length;

    this.#emit('knowledge.notification.imported', {
      tenantId: this.tenantId,
      count: imported.length
    });

    return imported;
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
    const all = [...this.registry.values()];

    return Object.freeze({
      total: all.length,
      byDomain: this.#groupBy(all, 'domain'),
      byCategory: this.#groupBy(all, 'category'),
      byLevel: this.#groupBy(all, 'level'),
      byStatus: this.#groupBy(all, 'status'),
      byTenant: this.#groupBy(all, 'tenantId')
    });
  }

  getHealthMetadata() {
    return Object.freeze({
      tenantId: this.tenantId,
      registrySize: this.registry.size,
      sessionCount: this.sessions.size,
      metrics: this.getMetrics(),
      checkedAt: this.clock().toISOString(),
      status: 'healthy'
    });
  }

  #normalize(input = {}) {
    const now = this.clock().toISOString();

    return Object.freeze({
      id: input.id || this.idGenerator(),
      tenantId: input.tenantId || this.tenantId,
      version: input.version || '1.0.0',
      name: input.name || 'Knowledge Notification Metadata',
      description: input.description || '',
      domain: input.domain || 'knowledge',
      category: input.category || 'general',
      classification: input.classification || 'internal',
      taxonomy: Object.freeze({ ...(input.taxonomy || {}) }),
      level: input.level || 'info',
      lifecycle: input.lifecycle || 'active',
      status: input.status || 'registered',
      scope: Object.freeze({ ...(input.scope || {}) }),
      context: Object.freeze({ ...this.context, ...(input.context || {}) }),
      source: Object.freeze({ ...(input.source || {}) }),
      destination: Object.freeze({ ...(input.destination || {}) }),
      channels: Object.freeze([...(input.channels || [])]),
      endpoints: Object.freeze([...(input.endpoints || [])]),
      recipients: Object.freeze([...(input.recipients || [])]),
      targets: Object.freeze([...(input.targets || [])]),
      templateMetadata: Object.freeze({ ...(input.templateMetadata || {}) }),
      payloadMetadata: Object.freeze({ ...(input.payloadMetadata || {}) }),
      queueMetadata: Object.freeze({ ...(input.queueMetadata || {}) }),
      dispatchMetadata: Object.freeze({ ...(input.dispatchMetadata || {}) }),
      acknowledgementMetadata: Object.freeze({ ...(input.acknowledgementMetadata || {}) }),
      confirmationMetadata: Object.freeze({ ...(input.confirmationMetadata || {}) }),
      receiptMetadata: Object.freeze({ ...(input.receiptMetadata || {}) }),
      attempts: Number.isInteger(input.attempts) ? input.attempts : 0,
      scheduling: Object.freeze({ ...(input.scheduling || {}) }),
      ordering: Object.freeze({ ...(input.ordering || {}) }),
      dependencies: Object.freeze([...(input.dependencies || [])]),
      packagingMetadata: Object.freeze({ ...(input.packagingMetadata || {}) }),
      serializationMetadata: Object.freeze({ ...(input.serializationMetadata || {}) }),
      formats: Object.freeze([...(input.formats || ['json'])]),
      monitoringMetadata: Object.freeze({ ...(input.monitoringMetadata || {}) }),
      errorMetadata: Object.freeze({ ...(input.errorMetadata || {}) }),
      failureMetadata: Object.freeze({ ...(input.failureMetadata || {}) }),
      retryMetadata: Object.freeze({ ...(input.retryMetadata || {}) }),
      rollbackMetadata: Object.freeze({ ...(input.rollbackMetadata || {}) }),
      auditMetadata: Object.freeze({ ...(input.auditMetadata || {}) }),
      createdAt: input.createdAt || now,
      updatedAt: input.updatedAt || now
    });
  }

  #validate(metadata) {
    const required = ['id', 'tenantId', 'version', 'domain', 'category', 'level', 'status'];

    for (const field of required) {
      if (!metadata[field]) {
        this.metrics.errors += 1;
        throw this.#error(`Missing required notification metadata field: ${field}`, 'VALIDATION_ERROR');
      }
    }

    if (!Array.isArray(metadata.channels)) {
      throw this.#error('Notification channels must be an array.', 'VALIDATION_ERROR');
    }

    if (!Array.isArray(metadata.recipients)) {
      throw this.#error('Notification recipients must be an array.', 'VALIDATION_ERROR');
    }

    return true;
  }

  #index(metadata) {
    this.catalog.set(metadata.id, Object.freeze({
      id: metadata.id,
      tenantId: metadata.tenantId,
      name: metadata.name,
      domain: metadata.domain,
      category: metadata.category,
      level: metadata.level,
      version: metadata.version,
      status: metadata.status
    }));

    this.inventory.set(metadata.id, Object.freeze({
      id: metadata.id,
      channels: metadata.channels,
      endpoints: metadata.endpoints,
      recipients: metadata.recipients,
      targets: metadata.targets,
      formats: metadata.formats,
      updatedAt: metadata.updatedAt
    }));
  }

  #runHooks(action, metadata) {
    const hooks = [
      ...this.governanceHooks,
      ...this.complianceHooks,
      ...this.securityHooks,
      ...this.privacyHooks
    ];

    for (const hook of hooks) {
      if (typeof hook === 'function') {
        hook({ action, metadata, tenantId: this.tenantId, context: this.context });
      }
    }
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, payload);
    }
  }

  #groupBy(items, key) {
    return items.reduce((acc, item) => {
      const value = item[key] || 'undefined';
      acc[value] = (acc[value] || 0) + 1;
      return acc;
    }, {});
  }

  #nextVersion(version) {
    const parts = String(version).split('.').map((part) => Number.parseInt(part, 10));
    const major = Number.isInteger(parts[0]) ? parts[0] : 1;
    const minor = Number.isInteger(parts[1]) ? parts[1] : 0;
    const patch = Number.isInteger(parts[2]) ? parts[2] + 1 : 1;
    return `${major}.${minor}.${patch}`;
  }

  #error(message, code) {
    const error = new Error(message);
    error.code = code;
    error.tenantId = this.tenantId;
    return error;
  }
}

module.exports = AIKnowledgeNotificationManager;