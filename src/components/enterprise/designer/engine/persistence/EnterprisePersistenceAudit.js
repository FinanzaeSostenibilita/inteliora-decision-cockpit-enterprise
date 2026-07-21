/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceAudit.js
 *
 * Enterprise-grade audit subsystem for persistence lifecycle, CRUD,
 * import/export, backup/restore, snapshots, transactions, checksum,
 * integrity, security, policy and compliance events.
 */

const AUDIT_SEVERITY = Object.freeze({
  DEBUG: 'debug',
  INFO: 'info',
  NOTICE: 'notice',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
  SECURITY: 'security',
  COMPLIANCE: 'compliance',
});

const AUDIT_CATEGORY = Object.freeze({
  LIFECYCLE: 'lifecycle',
  CRUD: 'crud',
  IMPORT: 'import',
  EXPORT: 'export',
  BACKUP: 'backup',
  RESTORE: 'restore',
  SNAPSHOT: 'snapshot',
  TRANSACTION: 'transaction',
  CHECKSUM: 'checksum',
  INTEGRITY: 'integrity',
  SECURITY: 'security',
  POLICY: 'policy',
  SYSTEM: 'system',
  USER: 'user',
});

const AUDIT_ACTION = Object.freeze({
  START: 'start',
  COMPLETE: 'complete',
  FAIL: 'fail',
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  VALIDATE: 'validate',
  MIGRATE: 'migrate',
  IMPORT: 'import',
  EXPORT: 'export',
  BACKUP: 'backup',
  RESTORE: 'restore',
  SNAPSHOT: 'snapshot',
  COMMIT: 'commit',
  ROLLBACK: 'rollback',
  VERIFY: 'verify',
  ARCHIVE: 'archive',
  RETAIN: 'retain',
  PURGE: 'purge',
  ACCESS: 'access',
  DENY: 'deny',
});

const DEFAULT_AUDIT_OPTIONS = Object.freeze({
  enabled: true,
  immutable: true,
  maxInMemoryEvents: 10000,
  maxPayloadDepth: 8,
  maxPayloadSize: 250000,
  retentionDays: 365,
  archiveEnabled: true,
  streamEnabled: true,
  persistenceKey: 'inteliora.persistence.audit',
  archiveKey: 'inteliora.persistence.audit.archive',
  redactKeys: [
    'password',
    'secret',
    'token',
    'accessToken',
    'refreshToken',
    'authorization',
    'apiKey',
    'privateKey',
    'encryptionKey',
    'salt',
    'iv',
  ],
  logger: null,
  adapter: null,
  store: null,
  serializer: null,
  checksum: null,
  integrity: null,
  encryption: null,
  compression: null,
  recovery: null,
  versionManager: null,
  migration: null,
  backup: null,
  exporter: null,
  importer: null,
});

class EnterprisePersistenceAuditError extends Error {
  constructor(message, code = 'AUDIT_ERROR', details = {}) {
    super(message);
    this.name = 'EnterprisePersistenceAuditError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

class EnterpriseAuditEvent {
  constructor(input = {}, previousHash = null, options = {}) {
    const now = new Date().toISOString();

    this.id = input.id || EnterprisePersistenceAudit.generateId('aud');
    this.timestamp = input.timestamp || now;
    this.sequence = Number.isFinite(input.sequence) ? input.sequence : 0;

    this.category = input.category || AUDIT_CATEGORY.SYSTEM;
    this.action = input.action || AUDIT_ACTION.COMPLETE;
    this.severity = input.severity || AUDIT_SEVERITY.INFO;

    this.entity = input.entity || null;
    this.entityId = input.entityId || null;

    this.operationId = input.operationId || EnterprisePersistenceAudit.generateId('op');
    this.correlationId = input.correlationId || input.operationId || EnterprisePersistenceAudit.generateId('corr');
    this.sessionId = input.sessionId || null;

    this.user = EnterprisePersistenceAudit.sanitizeContext(input.user || null, options);
    this.context = EnterprisePersistenceAudit.sanitizeContext(input.context || {}, options);
    this.metadata = EnterprisePersistenceAudit.sanitizeContext(input.metadata || {}, options);
    this.payload = EnterprisePersistenceAudit.sanitizePayload(input.payload || null, options);

    this.status = input.status || 'recorded';
    this.durationMs = Number.isFinite(input.durationMs) ? input.durationMs : null;

    this.previousHash = previousHash || input.previousHash || null;
    this.hash = input.hash || null;

    this.tags = Array.isArray(input.tags) ? [...new Set(input.tags.filter(Boolean))] : [];
    this.source = input.source || 'EnterprisePersistenceAudit';
    this.schemaVersion = input.schemaVersion || '1.0.0';

    this.frozen = false;
  }

  toJSON() {
    return {
      id: this.id,
      timestamp: this.timestamp,
      sequence: this.sequence,
      category: this.category,
      action: this.action,
      severity: this.severity,
      entity: this.entity,
      entityId: this.entityId,
      operationId: this.operationId,
      correlationId: this.correlationId,
      sessionId: this.sessionId,
      user: this.user,
      context: this.context,
      metadata: this.metadata,
      payload: this.payload,
      status: this.status,
      durationMs: this.durationMs,
      previousHash: this.previousHash,
      hash: this.hash,
      tags: this.tags,
      source: this.source,
      schemaVersion: this.schemaVersion,
      frozen: this.frozen,
    };
  }
}

class EnterpriseAuditRegistry {
  constructor() {
    this.eventsById = new Map();
    this.eventsByOperation = new Map();
    this.eventsByCorrelation = new Map();
    this.eventsByCategory = new Map();
    this.eventsByEntity = new Map();
  }

  register(event) {
    this.eventsById.set(event.id, event);

    this.#push(this.eventsByOperation, event.operationId, event.id);
    this.#push(this.eventsByCorrelation, event.correlationId, event.id);
    this.#push(this.eventsByCategory, event.category, event.id);

    if (event.entity || event.entityId) {
      this.#push(this.eventsByEntity, `${event.entity || '*'}:${event.entityId || '*'}`, event.id);
    }

    return event;
  }

  unregister(eventId) {
    const event = this.eventsById.get(eventId);
    if (!event) return false;

    this.eventsById.delete(eventId);
    this.#remove(this.eventsByOperation, event.operationId, eventId);
    this.#remove(this.eventsByCorrelation, event.correlationId, eventId);
    this.#remove(this.eventsByCategory, event.category, eventId);

    if (event.entity || event.entityId) {
      this.#remove(this.eventsByEntity, `${event.entity || '*'}:${event.entityId || '*'}`, eventId);
    }

    return true;
  }

  get(id) {
    return this.eventsById.get(id) || null;
  }

  list() {
    return Array.from(this.eventsById.values());
  }

  byOperation(operationId) {
    return this.#resolve(this.eventsByOperation.get(operationId));
  }

  byCorrelation(correlationId) {
    return this.#resolve(this.eventsByCorrelation.get(correlationId));
  }

  byCategory(category) {
    return this.#resolve(this.eventsByCategory.get(category));
  }

  #push(map, key, value) {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  }

  #remove(map, key, value) {
    if (!key || !map.has(key)) return;
    const filtered = map.get(key).filter((id) => id !== value);
    if (filtered.length) map.set(key, filtered);
    else map.delete(key);
  }

  #resolve(ids = []) {
    return ids.map((id) => this.eventsById.get(id)).filter(Boolean);
  }
}

class EnterpriseAuditCatalog {
  constructor() {
    this.definitions = new Map();
    this.#bootstrap();
  }

  register(definition) {
    if (!definition || !definition.name) {
      throw new EnterprisePersistenceAuditError(
        'Invalid audit definition.',
        'AUDIT_INVALID_DEFINITION'
      );
    }

    const key = this.key(definition.category, definition.action, definition.name);
    this.definitions.set(key, {
      category: definition.category || AUDIT_CATEGORY.SYSTEM,
      action: definition.action || AUDIT_ACTION.COMPLETE,
      name: definition.name,
      severity: definition.severity || AUDIT_SEVERITY.INFO,
      compliance: Boolean(definition.compliance),
      description: definition.description || '',
      createdAt: definition.createdAt || new Date().toISOString(),
    });

    return this.definitions.get(key);
  }

  get(category, action, name = '*') {
    return this.definitions.get(this.key(category, action, name)) || null;
  }

  list() {
    return Array.from(this.definitions.values());
  }

  key(category, action, name = '*') {
    return `${category || '*'}:${action || '*'}:${name || '*'}`;
  }

  #bootstrap() {
    [
      [AUDIT_CATEGORY.LIFECYCLE, AUDIT_ACTION.START, 'persistence.lifecycle.start'],
      [AUDIT_CATEGORY.LIFECYCLE, AUDIT_ACTION.COMPLETE, 'persistence.lifecycle.complete'],
      [AUDIT_CATEGORY.CRUD, AUDIT_ACTION.CREATE, 'persistence.crud.create'],
      [AUDIT_CATEGORY.CRUD, AUDIT_ACTION.READ, 'persistence.crud.read'],
      [AUDIT_CATEGORY.CRUD, AUDIT_ACTION.UPDATE, 'persistence.crud.update'],
      [AUDIT_CATEGORY.CRUD, AUDIT_ACTION.DELETE, 'persistence.crud.delete'],
      [AUDIT_CATEGORY.IMPORT, AUDIT_ACTION.IMPORT, 'persistence.import'],
      [AUDIT_CATEGORY.EXPORT, AUDIT_ACTION.EXPORT, 'persistence.export'],
      [AUDIT_CATEGORY.BACKUP, AUDIT_ACTION.BACKUP, 'persistence.backup'],
      [AUDIT_CATEGORY.RESTORE, AUDIT_ACTION.RESTORE, 'persistence.restore'],
      [AUDIT_CATEGORY.SNAPSHOT, AUDIT_ACTION.SNAPSHOT, 'persistence.snapshot'],
      [AUDIT_CATEGORY.TRANSACTION, AUDIT_ACTION.COMMIT, 'persistence.transaction.commit'],
      [AUDIT_CATEGORY.TRANSACTION, AUDIT_ACTION.ROLLBACK, 'persistence.transaction.rollback'],
      [AUDIT_CATEGORY.CHECKSUM, AUDIT_ACTION.VERIFY, 'persistence.checksum.verify'],
      [AUDIT_CATEGORY.INTEGRITY, AUDIT_ACTION.VERIFY, 'persistence.integrity.verify'],
      [AUDIT_CATEGORY.SECURITY, AUDIT_ACTION.ACCESS, 'persistence.security.access'],
      [AUDIT_CATEGORY.POLICY, AUDIT_ACTION.VALIDATE, 'persistence.policy.validate'],
    ].forEach(([category, action, name]) =>
      this.register({
        category,
        action,
        name,
        compliance: true,
        severity:
          category === AUDIT_CATEGORY.SECURITY
            ? AUDIT_SEVERITY.SECURITY
            : AUDIT_SEVERITY.INFO,
      })
    );
  }
}

class EnterpriseAuditStream {
  constructor() {
    this.subscribers = new Map();
  }

  subscribe(handler, options = {}) {
    if (typeof handler !== 'function') {
      throw new EnterprisePersistenceAuditError(
        'Audit stream handler must be a function.',
        'AUDIT_INVALID_STREAM_HANDLER'
      );
    }

    const id = EnterprisePersistenceAudit.generateId('sub');
    this.subscribers.set(id, {
      id,
      handler,
      filter: options.filter || null,
      once: Boolean(options.once),
      createdAt: new Date().toISOString(),
    });

    return () => this.unsubscribe(id);
  }

  unsubscribe(id) {
    return this.subscribers.delete(id);
  }

  publish(event) {
    for (const subscriber of this.subscribers.values()) {
      try {
        if (subscriber.filter && !EnterprisePersistenceAudit.matches(event, subscriber.filter)) {
          continue;
        }

        subscriber.handler(event);

        if (subscriber.once) {
          this.unsubscribe(subscriber.id);
        }
      } catch (_) {
        // Stream consumers must never break audit recording.
      }
    }
  }
}

class EnterprisePersistenceAudit {
  constructor(options = {}) {
    this.options = {
      ...DEFAULT_AUDIT_OPTIONS,
      ...options,
      redactKeys: [
        ...DEFAULT_AUDIT_OPTIONS.redactKeys,
        ...(Array.isArray(options.redactKeys) ? options.redactKeys : []),
      ],
    };

    this.registry = new EnterpriseAuditRegistry();
    this.catalog = new EnterpriseAuditCatalog();
    this.stream = new EnterpriseAuditStream();

    this.timeline = [];
    this.archives = [];
    this.sequence = 0;
    this.lastHash = null;
    this.startedAt = new Date().toISOString();

    this.contextProvider = null;
    this.hooks = new Map();

    this.initialized = false;
  }

  async initialize(context = {}) {
    if (this.initialized) return this;

    await this.#loadPersisted();

    this.initialized = true;

    await this.record({
      category: AUDIT_CATEGORY.LIFECYCLE,
      action: AUDIT_ACTION.START,
      severity: AUDIT_SEVERITY.INFO,
      metadata: { message: 'Enterprise audit initialized.' },
      context,
    });

    return this;
  }

  async shutdown(context = {}) {
    await this.record({
      category: AUDIT_CATEGORY.LIFECYCLE,
      action: AUDIT_ACTION.COMPLETE,
      severity: AUDIT_SEVERITY.INFO,
      metadata: { message: 'Enterprise audit shutdown.' },
      context,
    });

    await this.persist();
    this.initialized = false;
  }

  setContextProvider(provider) {
    if (provider !== null && typeof provider !== 'function') {
      throw new EnterprisePersistenceAuditError(
        'Context provider must be a function or null.',
        'AUDIT_INVALID_CONTEXT_PROVIDER'
      );
    }

    this.contextProvider = provider;
    return this;
  }

  registerHook(name, handler) {
    if (!name || typeof handler !== 'function') {
      throw new EnterprisePersistenceAuditError(
        'Invalid audit hook registration.',
        'AUDIT_INVALID_HOOK'
      );
    }

    if (!this.hooks.has(name)) this.hooks.set(name, []);
    this.hooks.get(name).push(handler);

    return () => {
      const handlers = this.hooks.get(name) || [];
      this.hooks.set(
        name,
        handlers.filter((item) => item !== handler)
      );
    };
  }

  subscribe(handler, options = {}) {
    return this.stream.subscribe(handler, options);
  }

  async record(input = {}) {
    if (!this.options.enabled) return null;

    const enriched = await this.#enrichInput(input);

    const event = new EnterpriseAuditEvent(
      {
        ...enriched,
        sequence: ++this.sequence,
      },
      this.lastHash,
      this.options
    );

    event.hash = await this.#hashEvent(event);
    event.frozen = Boolean(this.options.immutable);

    if (this.options.immutable) {
      EnterprisePersistenceAudit.deepFreeze(event);
    }

    this.registry.register(event);
    this.timeline.push(event);

    this.lastHash = event.hash;

    await this.#emitHooks('record', event);
    this.#log(event);

    if (this.options.streamEnabled) {
      this.stream.publish(event);
    }

    this.#trimMemory();

    return event;
  }

  async auditLifecycle(action, metadata = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.LIFECYCLE,
      action,
      severity: AUDIT_SEVERITY.INFO,
      metadata,
      context,
    });
  }

  async auditCRUD(action, entity, entityId, payload = null, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.CRUD,
      action,
      entity,
      entityId,
      payload,
      context,
      severity: action === AUDIT_ACTION.DELETE ? AUDIT_SEVERITY.WARNING : AUDIT_SEVERITY.INFO,
    });
  }

  async auditImport(payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.IMPORT,
      action: AUDIT_ACTION.IMPORT,
      payload,
      context,
      severity: AUDIT_SEVERITY.NOTICE,
    });
  }

  async auditExport(payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.EXPORT,
      action: AUDIT_ACTION.EXPORT,
      payload,
      context,
      severity: AUDIT_SEVERITY.NOTICE,
    });
  }

  async auditBackup(payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.BACKUP,
      action: AUDIT_ACTION.BACKUP,
      payload,
      context,
      severity: AUDIT_SEVERITY.NOTICE,
    });
  }

  async auditRestore(payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.RESTORE,
      action: AUDIT_ACTION.RESTORE,
      payload,
      context,
      severity: AUDIT_SEVERITY.WARNING,
    });
  }

  async auditSnapshot(payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.SNAPSHOT,
      action: AUDIT_ACTION.SNAPSHOT,
      payload,
      context,
      severity: AUDIT_SEVERITY.INFO,
    });
  }

  async auditTransaction(action, payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.TRANSACTION,
      action,
      payload,
      context,
      severity: action === AUDIT_ACTION.ROLLBACK ? AUDIT_SEVERITY.WARNING : AUDIT_SEVERITY.INFO,
    });
  }

  async auditChecksum(payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.CHECKSUM,
      action: AUDIT_ACTION.VERIFY,
      payload,
      context,
      severity: payload.valid === false ? AUDIT_SEVERITY.ERROR : AUDIT_SEVERITY.INFO,
    });
  }

  async auditIntegrity(payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.INTEGRITY,
      action: AUDIT_ACTION.VERIFY,
      payload,
      context,
      severity: payload.valid === false ? AUDIT_SEVERITY.CRITICAL : AUDIT_SEVERITY.INFO,
    });
  }

  async auditSecurity(action, payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.SECURITY,
      action,
      payload,
      context,
      severity: action === AUDIT_ACTION.DENY ? AUDIT_SEVERITY.SECURITY : AUDIT_SEVERITY.INFO,
    });
  }

  async auditPolicy(action, payload = {}, context = {}) {
    return this.record({
      category: AUDIT_CATEGORY.POLICY,
      action,
      payload,
      context,
      severity: payload.allowed === false ? AUDIT_SEVERITY.COMPLIANCE : AUDIT_SEVERITY.INFO,
    });
  }

  async wrapOperation(name, operation, metadata = {}, context = {}) {
    if (typeof operation !== 'function') {
      throw new EnterprisePersistenceAuditError(
        'Wrapped operation must be a function.',
        'AUDIT_INVALID_OPERATION'
      );
    }

    const operationId = context.operationId || EnterprisePersistenceAudit.generateId('op');
    const correlationId = context.correlationId || operationId;
    const startedAt = Date.now();

    await this.record({
      category: metadata.category || AUDIT_CATEGORY.SYSTEM,
      action: AUDIT_ACTION.START,
      operationId,
      correlationId,
      metadata: { name, ...metadata },
      context,
    });

    try {
      const result = await operation({ operationId, correlationId });

      await this.record({
        category: metadata.category || AUDIT_CATEGORY.SYSTEM,
        action: AUDIT_ACTION.COMPLETE,
        operationId,
        correlationId,
        metadata: { name, ...metadata },
        durationMs: Date.now() - startedAt,
        context,
      });

      return result;
    } catch (error) {
      await this.record({
        category: metadata.category || AUDIT_CATEGORY.SYSTEM,
        action: AUDIT_ACTION.FAIL,
        operationId,
        correlationId,
        severity: AUDIT_SEVERITY.ERROR,
        metadata: {
          name,
          ...metadata,
          error: EnterprisePersistenceAudit.serializeError(error),
        },
        durationMs: Date.now() - startedAt,
        context,
      });

      throw error;
    }
  }

  search(criteria = {}) {
    return this.timeline.filter((event) => EnterprisePersistenceAudit.matches(event, criteria));
  }

  filter(criteria = {}) {
    return this.search(criteria);
  }

  getTimeline(criteria = {}) {
    const events = Object.keys(criteria).length ? this.search(criteria) : [...this.timeline];
    return events.sort((a, b) => a.sequence - b.sequence);
  }

  getById(id) {
    return this.registry.get(id);
  }

  getByOperation(operationId) {
    return this.registry.byOperation(operationId);
  }

  getByCorrelation(correlationId) {
    return this.registry.byCorrelation(correlationId);
  }

  statistics(criteria = {}) {
    const events = this.search(criteria);
    const byCategory = {};
    const bySeverity = {};
    const byAction = {};
    const byUser = {};

    for (const event of events) {
      byCategory[event.category] = (byCategory[event.category] || 0) + 1;
      bySeverity[event.severity] = (bySeverity[event.severity] || 0) + 1;
      byAction[event.action] = (byAction[event.action] || 0) + 1;

      const userKey = event.user?.id || event.user?.email || event.user?.name || 'anonymous';
      byUser[userKey] = (byUser[userKey] || 0) + 1;
    }

    return {
      total: events.length,
      firstEventAt: events[0]?.timestamp || null,
      lastEventAt: events[events.length - 1]?.timestamp || null,
      byCategory,
      bySeverity,
      byAction,
      byUser,
      lastHash: this.lastHash,
      sequence: this.sequence,
      generatedAt: new Date().toISOString(),
    };
  }

  report(criteria = {}) {
    const events = this.search(criteria);
    return {
      title: 'Inteliora Enterprise Persistence Audit Report',
      generatedAt: new Date().toISOString(),
      criteria,
      statistics: this.statistics(criteria),
      events: events.map((event) => event.toJSON()),
      compliance: {
        immutableLog: Boolean(this.options.immutable),
        hashChaining: true,
        retentionDays: this.options.retentionDays,
        archiveEnabled: this.options.archiveEnabled,
        redactionEnabled: true,
      },
    };
  }

  async verifyChain() {
    let previousHash = null;

    for (const event of this.timeline) {
      const snapshot = new EnterpriseAuditEvent(
        {
          ...event.toJSON(),
          hash: null,
          previousHash,
          frozen: false,
        },
        previousHash,
        this.options
      );

      const expected = await this.#hashEvent(snapshot);

      if (event.previousHash !== previousHash || event.hash !== expected) {
        return {
          valid: false,
          failedAt: event.id,
          sequence: event.sequence,
          expectedHash: expected,
          actualHash: event.hash,
          expectedPreviousHash: previousHash,
          actualPreviousHash: event.previousHash,
        };
      }

      previousHash = event.hash;
    }

    return {
      valid: true,
      events: this.timeline.length,
      lastHash: previousHash,
      verifiedAt: new Date().toISOString(),
    };
  }

  async applyRetention() {
    const cutoff = Date.now() - Number(this.options.retentionDays || 365) * 86400000;
    const retained = [];
    const archived = [];

    for (const event of this.timeline) {
      const time = new Date(event.timestamp).getTime();
      if (Number.isFinite(time) && time < cutoff) archived.push(event);
      else retained.push(event);
    }

    if (archived.length && this.options.archiveEnabled) {
      this.archives.push({
        id: EnterprisePersistenceAudit.generateId('arc'),
        createdAt: new Date().toISOString(),
        count: archived.length,
        events: archived.map((event) => event.toJSON()),
      });
    }

    this.timeline = retained;
    this.registry = new EnterpriseAuditRegistry();
    this.timeline.forEach((event) => this.registry.register(event));

    await this.record({
      category: AUDIT_CATEGORY.POLICY,
      action: AUDIT_ACTION.RETAIN,
      severity: AUDIT_SEVERITY.COMPLIANCE,
      metadata: {
        retained: retained.length,
        archived: archived.length,
        retentionDays: this.options.retentionDays,
      },
    });

    await this.persist();

    return {
      retained: retained.length,
      archived: archived.length,
    };
  }

  async archive(criteria = {}) {
    const matched = this.search(criteria);
    const matchedIds = new Set(matched.map((event) => event.id));

    this.archives.push({
      id: EnterprisePersistenceAudit.generateId('arc'),
      createdAt: new Date().toISOString(),
      criteria,
      count: matched.length,
      events: matched.map((event) => event.toJSON()),
    });

    this.timeline = this.timeline.filter((event) => !matchedIds.has(event.id));
    this.registry = new EnterpriseAuditRegistry();
    this.timeline.forEach((event) => this.registry.register(event));

    await this.record({
      category: AUDIT_CATEGORY.POLICY,
      action: AUDIT_ACTION.ARCHIVE,
      severity: AUDIT_SEVERITY.COMPLIANCE,
      metadata: { count: matched.length, criteria },
    });

    await this.persist();

    return matched.length;
  }

  async persist() {
    const payload = {
      version: '1.0.0',
      generatedAt: new Date().toISOString(),
      sequence: this.sequence,
      lastHash: this.lastHash,
      events: this.timeline.map((event) => event.toJSON()),
      archives: this.archives,
    };

    const serialized = await this.#serialize(payload);

    if (this.options.store?.set) {
      await this.options.store.set(this.options.persistenceKey, serialized);
      return true;
    }

    if (this.options.adapter?.set) {
      await this.options.adapter.set(this.options.persistenceKey, serialized);
      return true;
    }

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.options.persistenceKey, serialized);
      return true;
    }

    return false;
  }

  async clear() {
    this.registry = new EnterpriseAuditRegistry();
    this.timeline = [];
    this.archives = [];
    this.sequence = 0;
    this.lastHash = null;

    await this.persist();

    return true;
  }

  createOperationContext(input = {}) {
    const operationId = input.operationId || EnterprisePersistenceAudit.generateId('op');
    return {
      operationId,
      correlationId: input.correlationId || operationId,
      sessionId: input.sessionId || null,
      user: input.user || null,
      source: input.source || 'persistence',
      startedAt: new Date().toISOString(),
    };
  }

  async #enrichInput(input) {
    let providedContext = {};

    if (this.contextProvider) {
      try {
        providedContext = (await this.contextProvider()) || {};
      } catch (_) {
        providedContext = {};
      }
    }

    return {
      ...input,
      context: {
        ...providedContext,
        ...(input.context || {}),
      },
      user: input.user || input.context?.user || providedContext.user || null,
      sessionId: input.sessionId || input.context?.sessionId || providedContext.sessionId || null,
      source: input.source || providedContext.source || 'EnterprisePersistenceAudit',
    };
  }

  async #emitHooks(name, event) {
    const handlers = this.hooks.get(name) || [];
    for (const handler of handlers) {
      try {
        await handler(event);
      } catch (_) {
        // Hooks are observational and must not break audit trail creation.
      }
    }
  }

  async #hashEvent(event) {
    const json = EnterprisePersistenceAudit.stableStringify({
      ...event.toJSON(),
      hash: null,
      frozen: false,
    });

    if (this.options.checksum?.hash) {
      try {
        return await this.options.checksum.hash(json);
      } catch (_) {
        return EnterprisePersistenceAudit.fallbackHash(json);
      }
    }

    return EnterprisePersistenceAudit.fallbackHash(json);
  }

  async #serialize(payload) {
    if (this.options.serializer?.serialize) {
      return this.options.serializer.serialize(payload);
    }

    return JSON.stringify(payload);
  }

  async #deserialize(value) {
    if (!value) return null;

    if (this.options.serializer?.deserialize) {
      return this.options.serializer.deserialize(value);
    }

    return typeof value === 'string' ? JSON.parse(value) : value;
  }

  async #loadPersisted() {
    let raw = null;

    try {
      if (this.options.store?.get) {
        raw = await this.options.store.get(this.options.persistenceKey);
      } else if (this.options.adapter?.get) {
        raw = await this.options.adapter.get(this.options.persistenceKey);
      } else if (typeof localStorage !== 'undefined') {
        raw = localStorage.getItem(this.options.persistenceKey);
      }

      const parsed = await this.#deserialize(raw);

      if (!parsed || !Array.isArray(parsed.events)) return;

      this.timeline = [];
      this.registry = new EnterpriseAuditRegistry();

      for (const rawEvent of parsed.events) {
        const event = new EnterpriseAuditEvent(rawEvent, rawEvent.previousHash, this.options);
        event.hash = rawEvent.hash;
        event.frozen = Boolean(rawEvent.frozen);

        if (this.options.immutable) EnterprisePersistenceAudit.deepFreeze(event);

        this.timeline.push(event);
        this.registry.register(event);
      }

      this.sequence = Number.isFinite(parsed.sequence)
        ? parsed.sequence
        : this.timeline.length;

      this.lastHash = parsed.lastHash || this.timeline[this.timeline.length - 1]?.hash || null;
      this.archives = Array.isArray(parsed.archives) ? parsed.archives : [];
    } catch (error) {
      if (this.options.recovery?.handle) {
        await this.options.recovery.handle(error, {
          module: 'EnterprisePersistenceAudit',
          action: 'loadPersisted',
        });
      }
    }
  }

  #trimMemory() {
    const max = Number(this.options.maxInMemoryEvents || 10000);
    if (this.timeline.length <= max) return;

    const overflow = this.timeline.length - max;
    const removed = this.timeline.splice(0, overflow);

    if (this.options.archiveEnabled) {
      this.archives.push({
        id: EnterprisePersistenceAudit.generateId('arc'),
        createdAt: new Date().toISOString(),
        reason: 'memory-limit',
        count: removed.length,
        events: removed.map((event) => event.toJSON()),
      });
    }

    this.registry = new EnterpriseAuditRegistry();
    this.timeline.forEach((event) => this.registry.register(event));
  }

  #log(event) {
    const logger = this.options.logger;
    if (!logger) return;

    const method =
      event.severity === AUDIT_SEVERITY.ERROR ||
      event.severity === AUDIT_SEVERITY.CRITICAL ||
      event.severity === AUDIT_SEVERITY.SECURITY
        ? 'error'
        : event.severity === AUDIT_SEVERITY.WARNING
          ? 'warn'
          : 'info';

    try {
      if (typeof logger[method] === 'function') {
        logger[method]('[PersistenceAudit]', event.toJSON());
      } else if (typeof logger.log === 'function') {
        logger.log('[PersistenceAudit]', event.toJSON());
      }
    } catch (_) {
      // Logging must not affect audit recording.
    }
  }

  static matches(event, criteria = {}) {
    if (!criteria || !Object.keys(criteria).length) return true;

    const json = event.toJSON ? event.toJSON() : event;

    if (criteria.id && json.id !== criteria.id) return false;
    if (criteria.category && json.category !== criteria.category) return false;
    if (criteria.action && json.action !== criteria.action) return false;
    if (criteria.severity && json.severity !== criteria.severity) return false;
    if (criteria.entity && json.entity !== criteria.entity) return false;
    if (criteria.entityId && json.entityId !== criteria.entityId) return false;
    if (criteria.operationId && json.operationId !== criteria.operationId) return false;
    if (criteria.correlationId && json.correlationId !== criteria.correlationId) return false;
    if (criteria.sessionId && json.sessionId !== criteria.sessionId) return false;

    if (criteria.from && new Date(json.timestamp).getTime() < new Date(criteria.from).getTime()) {
      return false;
    }

    if (criteria.to && new Date(json.timestamp).getTime() > new Date(criteria.to).getTime()) {
      return false;
    }

    if (criteria.tags?.length) {
      const eventTags = new Set(json.tags || []);
      if (!criteria.tags.every((tag) => eventTags.has(tag))) return false;
    }

    if (criteria.query) {
      const haystack = EnterprisePersistenceAudit.stableStringify(json).toLowerCase();
      if (!haystack.includes(String(criteria.query).toLowerCase())) return false;
    }

    if (typeof criteria.predicate === 'function') {
      return Boolean(criteria.predicate(json));
    }

    return true;
  }

  static sanitizePayload(payload, options = {}) {
    return EnterprisePersistenceAudit.sanitizeContext(payload, options);
  }

  static sanitizeContext(value, options = {}, depth = 0, seen = new WeakSet()) {
    const maxDepth = Number(options.maxPayloadDepth || DEFAULT_AUDIT_OPTIONS.maxPayloadDepth);
    const redactKeys = new Set(
      (options.redactKeys || DEFAULT_AUDIT_OPTIONS.redactKeys).map((key) =>
        String(key).toLowerCase()
      )
    );

    if (value === null || value === undefined) return value;
    if (typeof value === 'string') {
      const maxSize = Number(options.maxPayloadSize || DEFAULT_AUDIT_OPTIONS.maxPayloadSize);
      return value.length > maxSize ? `${value.slice(0, maxSize)}...[truncated]` : value;
    }
    if (typeof value !== 'object') return value;
    if (depth >= maxDepth) return '[max-depth]';
    if (seen.has(value)) return '[circular]';

    seen.add(value);

    if (Array.isArray(value)) {
      return value.map((item) =>
        EnterprisePersistenceAudit.sanitizeContext(item, options, depth + 1, seen)
      );
    }

    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (redactKeys.has(String(key).toLowerCase())) {
        result[key] = '[redacted]';
      } else {
        result[key] = EnterprisePersistenceAudit.sanitizeContext(
          item,
          options,
          depth + 1,
          seen
        );
      }
    }

    return result;
  }

  static serializeError(error) {
    if (!error) return null;

    return {
      name: error.name || 'Error',
      message: error.message || String(error),
      code: error.code || null,
      stack: error.stack || null,
      details: error.details || null,
    };
  }

  static stableStringify(value) {
    const seen = new WeakSet();

    const normalize = (input) => {
      if (input === null || typeof input !== 'object') return input;
      if (seen.has(input)) return '[circular]';

      seen.add(input);

      if (Array.isArray(input)) return input.map(normalize);

      return Object.keys(input)
        .sort()
        .reduce((acc, key) => {
          acc[key] = normalize(input[key]);
          return acc;
        }, {});
    };

    return JSON.stringify(normalize(value));
  }

  static fallbackHash(input) {
    const str = String(input);
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;

    for (let i = 0; i < str.length; i += 1) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }

    h1 =
      Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
      Math.imul(h2 ^ (h2 >>> 13), 3266489909);

    h2 =
      Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
      Math.imul(h1 ^ (h1 >>> 13), 3266489909);

    const value = 4294967296 * (2097151 & h2) + (h1 >>> 0);
    return `sha-lite-${value.toString(16)}`;
  }

  static deepFreeze(object) {
    if (!object || typeof object !== 'object' || Object.isFrozen(object)) return object;

    Object.freeze(object);

    for (const key of Object.keys(object)) {
      EnterprisePersistenceAudit.deepFreeze(object[key]);
    }

    return object;
  }

  static generateId(prefix = 'id') {
    const random =
      typeof crypto !== 'undefined' && crypto.getRandomValues
        ? Array.from(crypto.getRandomValues(new Uint32Array(2)))
            .map((part) => part.toString(36))
            .join('')
        : Math.random().toString(36).slice(2);

    return `${prefix}_${Date.now().toString(36)}_${random}`;
  }
}

export {
  EnterprisePersistenceAudit,
  EnterpriseAuditEvent,
  EnterpriseAuditRegistry,
  EnterpriseAuditCatalog,
  EnterpriseAuditStream,
  EnterprisePersistenceAuditError,
  AUDIT_SEVERITY,
  AUDIT_CATEGORY,
  AUDIT_ACTION,
};

export default EnterprisePersistenceAudit;