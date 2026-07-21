'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeAuditManager
 *
 * Gestore Enterprise centralizzato dell'Audit del Knowledge Layer.
 *
 * Nessuna logica AI.
 * Nessuna inferenza.
 * Nessun retrieval.
 * Nessun embedding.
 * Nessun RAG.
 * Nessuna chiamata a provider esterni.
 */

class AIKnowledgeAuditManager {
  constructor(dependencies = {}, options = {}) {
    this.dependencies = Object.freeze({
      eventBus: dependencies.eventBus || null,
      logger: dependencies.logger || console,
      governanceManager: dependencies.governanceManager || null,
      complianceManager: dependencies.complianceManager || null,
      securityManager: dependencies.securityManager || null,
      privacyManager: dependencies.privacyManager || null
    });

    this.config = Object.freeze({
      managerName: 'AIKnowledgeAuditManager',
      version: options.version || '1.0.0',
      defaultTenantId: options.defaultTenantId || 'default',
      maxEntriesPerSession: Number.isInteger(options.maxEntriesPerSession)
        ? options.maxEntriesPerSession
        : 10000,
      strictValidation: options.strictValidation !== false,
      enableIntegrityChain: options.enableIntegrityChain !== false,
      enableEventEmission: options.enableEventEmission !== false,
      timestampProvider: options.timestampProvider || (() => new Date().toISOString())
    });

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.sessions = new Map();
    this.entries = new Map();
    this.records = new Map();
    this.events = new Map();
    this.snapshots = new Map();

    this.statistics = {
      sessionsCreated: 0,
      entriesCreated: 0,
      recordsCreated: 0,
      findingsCreated: 0,
      exceptionsCreated: 0,
      snapshotsCreated: 0,
      importsCompleted: 0,
      exportsCompleted: 0,
      validationErrors: 0
    };

    this.lifecycleStates = Object.freeze([
      'draft',
      'active',
      'suspended',
      'closed',
      'archived',
      'restored'
    ]);

    this.auditLevels = Object.freeze([
      'trace',
      'debug',
      'info',
      'notice',
      'warning',
      'error',
      'critical'
    ]);

    this.operationTypes = Object.freeze([
      'create',
      'read',
      'update',
      'delete',
      'validate',
      'classify',
      'serialize',
      'import',
      'export',
      'snapshot',
      'restore',
      'governance_hook',
      'compliance_hook',
      'security_hook',
      'privacy_hook'
    ]);

    this.classifications = Object.freeze([
      'public',
      'internal',
      'confidential',
      'restricted',
      'regulated'
    ]);
  }

  createAuditDomain(domainDefinition = {}, context = {}) {
    const domain = this.#normalizeEntity({
      type: 'audit_domain',
      input: domainDefinition,
      context
    });

    this.#assertRequired(domain, ['id', 'name']);

    this.registry.set(domain.id, {
      ...domain,
      categories: domain.categories || [],
      taxonomy: domain.taxonomy || {},
      policies: domain.policies || [],
      metadata: domain.metadata || {},
      lifecycle: domain.lifecycle || 'active'
    });

    this.#emit('audit.domain.created', domain, context);
    return this.registry.get(domain.id);
  }

  registerPolicy(policyDefinition = {}, context = {}) {
    const policy = this.#normalizeEntity({
      type: 'audit_policy',
      input: policyDefinition,
      context
    });

    this.#assertRequired(policy, ['id', 'name', 'scope']);

    this.policies.set(policy.id, {
      ...policy,
      enabled: policy.enabled !== false,
      rules: policy.rules || [],
      classification: policy.classification || 'internal',
      lifecycle: policy.lifecycle || 'active'
    });

    this.#emit('audit.policy.registered', policy, context);
    return this.policies.get(policy.id);
  }

  registerRule(ruleDefinition = {}, context = {}) {
    const rule = this.#normalizeEntity({
      type: 'audit_rule',
      input: ruleDefinition,
      context
    });

    this.#assertRequired(rule, ['id', 'name', 'operation']);

    if (!this.operationTypes.includes(rule.operation)) {
      throw new Error(`Unsupported audit operation: ${rule.operation}`);
    }

    this.rules.set(rule.id, {
      ...rule,
      enabled: rule.enabled !== false,
      level: rule.level || 'info',
      classification: rule.classification || 'internal',
      lifecycle: rule.lifecycle || 'active',
      metadata: rule.metadata || {}
    });

    this.#emit('audit.rule.registered', rule, context);
    return this.rules.get(rule.id);
  }

  createSession(sessionDefinition = {}, context = {}) {
    const session = this.#normalizeEntity({
      type: 'audit_session',
      input: sessionDefinition,
      context
    });

    this.#assertRequired(session, ['id', 'scope']);

    const normalizedSession = {
      ...session,
      tenantId: session.tenantId || context.tenantId || this.config.defaultTenantId,
      actor: session.actor || context.actor || null,
      source: session.source || null,
      target: session.target || null,
      status: 'active',
      lifecycle: 'active',
      startedAt: this.#now(),
      closedAt: null,
      entries: [],
      findings: [],
      observations: [],
      exceptions: [],
      recommendations: [],
      timeline: [],
      metadata: session.metadata || {},
      integrity: this.#createIntegrityMetadata(null, session)
    };

    this.sessions.set(normalizedSession.id, normalizedSession);
    this.statistics.sessionsCreated += 1;

    this.#appendTimeline(normalizedSession.id, {
      event: 'session.created',
      level: 'info',
      payload: this.#safeSummary(normalizedSession)
    });

    this.#emit('audit.session.created', normalizedSession, context);
    return normalizedSession;
  }

  closeSession(sessionId, result = {}, context = {}) {
    const session = this.#getSession(sessionId);

    const closed = {
      ...session,
      status: 'closed',
      lifecycle: 'closed',
      closedAt: this.#now(),
      result: {
        status: result.status || 'completed',
        metadata: result.metadata || {},
        summary: result.summary || null
      },
      integrity: this.#createIntegrityMetadata(session.integrity?.hash || null, result)
    };

    this.sessions.set(sessionId, closed);

    this.#appendTimeline(sessionId, {
      event: 'session.closed',
      level: 'notice',
      payload: closed.result
    });

    this.#emit('audit.session.closed', closed, context);
    return closed;
  }

  appendEntry(sessionId, entryDefinition = {}, context = {}) {
    const session = this.#getSession(sessionId);

    if (session.status !== 'active') {
      throw new Error(`Audit session is not active: ${sessionId}`);
    }

    if (session.entries.length >= this.config.maxEntriesPerSession) {
      throw new Error(`Maximum audit entries exceeded for session: ${sessionId}`);
    }

    const entry = this.#normalizeEntity({
      type: 'audit_entry',
      input: entryDefinition,
      context
    });

    this.#assertRequired(entry, ['id', 'operation', 'action']);

    if (!this.operationTypes.includes(entry.operation)) {
      throw new Error(`Unsupported audit operation: ${entry.operation}`);
    }

    const previousHash = this.#getLastEntryHash(session);

    const normalizedEntry = {
      ...entry,
      sessionId,
      tenantId: session.tenantId,
      actor: entry.actor || context.actor || session.actor || null,
      source: entry.source || session.source || null,
      target: entry.target || session.target || null,
      level: entry.level || 'info',
      category: entry.category || 'general',
      classification: entry.classification || 'internal',
      result: entry.result || { status: 'recorded' },
      evidence: entry.evidence || {},
      correlation: entry.correlation || {},
      context: entry.context || this.#extractExecutionContext(context),
      metadata: entry.metadata || {},
      createdAt: this.#now(),
      integrity: this.#createIntegrityMetadata(previousHash, entry)
    };

    this.entries.set(normalizedEntry.id, normalizedEntry);

    const updatedSession = {
      ...session,
      entries: [...session.entries, normalizedEntry.id],
      integrity: this.#createIntegrityMetadata(
        session.integrity?.hash || null,
        normalizedEntry
      )
    };

    this.sessions.set(sessionId, updatedSession);
    this.statistics.entriesCreated += 1;

    this.#appendTimeline(sessionId, {
      event: 'entry.appended',
      level: normalizedEntry.level,
      payload: this.#safeSummary(normalizedEntry)
    });

    this.#emit('audit.entry.appended', normalizedEntry, context);
    return normalizedEntry;
  }

  createRecord(recordDefinition = {}, context = {}) {
    const record = this.#normalizeEntity({
      type: 'audit_record',
      input: recordDefinition,
      context
    });

    this.#assertRequired(record, ['id', 'sessionId', 'entryId']);

    if (!this.sessions.has(record.sessionId)) {
      throw new Error(`Unknown audit session: ${record.sessionId}`);
    }

    if (!this.entries.has(record.entryId)) {
      throw new Error(`Unknown audit entry: ${record.entryId}`);
    }

    const normalizedRecord = {
      ...record,
      tenantId: record.tenantId || context.tenantId || this.config.defaultTenantId,
      metadata: record.metadata || {},
      evidenceMetadata: record.evidenceMetadata || {},
      chainMetadata: record.chainMetadata || {},
      contextMetadata: record.contextMetadata || {},
      createdAt: this.#now(),
      integrity: this.#createIntegrityMetadata(null, record)
    };

    this.records.set(normalizedRecord.id, normalizedRecord);
    this.statistics.recordsCreated += 1;

    this.#emit('audit.record.created', normalizedRecord, context);
    return normalizedRecord;
  }

  addFinding(sessionId, finding = {}, context = {}) {
    const session = this.#getSession(sessionId);

    const normalizedFinding = this.#normalizeEntity({
      type: 'audit_finding',
      input: finding,
      context
    });

    this.#assertRequired(normalizedFinding, ['id', 'title', 'severity']);

    const updatedSession = {
      ...session,
      findings: [...session.findings, normalizedFinding]
    };

    this.sessions.set(sessionId, updatedSession);
    this.statistics.findingsCreated += 1;

    this.#appendTimeline(sessionId, {
      event: 'finding.created',
      level: this.#severityToLevel(normalizedFinding.severity),
      payload: normalizedFinding
    });

    this.#emit('audit.finding.created', normalizedFinding, context);
    return normalizedFinding;
  }

  addObservation(sessionId, observation = {}, context = {}) {
    const session = this.#getSession(sessionId);

    const normalizedObservation = this.#normalizeEntity({
      type: 'audit_observation',
      input: observation,
      context
    });

    this.#assertRequired(normalizedObservation, ['id', 'description']);

    const updatedSession = {
      ...session,
      observations: [...session.observations, normalizedObservation]
    };

    this.sessions.set(sessionId, updatedSession);

    this.#appendTimeline(sessionId, {
      event: 'observation.created',
      level: 'info',
      payload: normalizedObservation
    });

    this.#emit('audit.observation.created', normalizedObservation, context);
    return normalizedObservation;
  }

  addException(sessionId, exception = {}, context = {}) {
    const session = this.#getSession(sessionId);

    const normalizedException = this.#normalizeEntity({
      type: 'audit_exception',
      input: exception,
      context
    });

    this.#assertRequired(normalizedException, ['id', 'reason']);

    const updatedSession = {
      ...session,
      exceptions: [...session.exceptions, normalizedException]
    };

    this.sessions.set(sessionId, updatedSession);
    this.statistics.exceptionsCreated += 1;

    this.#appendTimeline(sessionId, {
      event: 'exception.created',
      level: 'warning',
      payload: normalizedException
    });

    this.#emit('audit.exception.created', normalizedException, context);
    return normalizedException;
  }

  addRecommendation(sessionId, recommendation = {}, context = {}) {
    const session = this.#getSession(sessionId);

    const normalizedRecommendation = this.#normalizeEntity({
      type: 'audit_recommendation',
      input: recommendation,
      context
    });

    this.#assertRequired(normalizedRecommendation, ['id', 'description']);

    const updatedSession = {
      ...session,
      recommendations: [...session.recommendations, normalizedRecommendation]
    };

    this.sessions.set(sessionId, updatedSession);

    this.#appendTimeline(sessionId, {
      event: 'recommendation.created',
      level: 'notice',
      payload: normalizedRecommendation
    });

    this.#emit('audit.recommendation.created', normalizedRecommendation, context);
    return normalizedRecommendation;
  }

  validateSession(sessionId) {
    const session = this.#getSession(sessionId);
    const errors = [];

    if (!this.lifecycleStates.includes(session.lifecycle)) {
      errors.push(`Invalid lifecycle state: ${session.lifecycle}`);
    }

    for (const entryId of session.entries) {
      const entry = this.entries.get(entryId);

      if (!entry) {
        errors.push(`Missing entry: ${entryId}`);
        continue;
      }

      if (!this.auditLevels.includes(entry.level)) {
        errors.push(`Invalid level for entry ${entryId}: ${entry.level}`);
      }

      if (!this.operationTypes.includes(entry.operation)) {
        errors.push(`Invalid operation for entry ${entryId}: ${entry.operation}`);
      }

      if (!this.classifications.includes(entry.classification)) {
        errors.push(`Invalid classification for entry ${entryId}: ${entry.classification}`);
      }
    }

    if (errors.length > 0) {
      this.statistics.validationErrors += errors.length;
    }

    return {
      valid: errors.length === 0,
      errors,
      checkedAt: this.#now(),
      sessionId
    };
  }

  searchEntries(query = {}) {
    const filters = {
      tenantId: query.tenantId || null,
      sessionId: query.sessionId || null,
      actorId: query.actorId || null,
      operation: query.operation || null,
      action: query.action || null,
      level: query.level || null,
      category: query.category || null,
      classification: query.classification || null,
      sourceType: query.sourceType || null,
      targetType: query.targetType || null,
      from: query.from || null,
      to: query.to || null
    };

    return Array.from(this.entries.values()).filter((entry) => {
      if (filters.tenantId && entry.tenantId !== filters.tenantId) return false;
      if (filters.sessionId && entry.sessionId !== filters.sessionId) return false;
      if (filters.actorId && entry.actor?.id !== filters.actorId) return false;
      if (filters.operation && entry.operation !== filters.operation) return false;
      if (filters.action && entry.action !== filters.action) return false;
      if (filters.level && entry.level !== filters.level) return false;
      if (filters.category && entry.category !== filters.category) return false;
      if (filters.classification && entry.classification !== filters.classification) return false;
      if (filters.sourceType && entry.source?.type !== filters.sourceType) return false;
      if (filters.targetType && entry.target?.type !== filters.targetType) return false;
      if (filters.from && entry.createdAt < filters.from) return false;
      if (filters.to && entry.createdAt > filters.to) return false;
      return true;
    });
  }

  querySessions(query = {}) {
    return Array.from(this.sessions.values()).filter((session) => {
      if (query.tenantId && session.tenantId !== query.tenantId) return false;
      if (query.status && session.status !== query.status) return false;
      if (query.lifecycle && session.lifecycle !== query.lifecycle) return false;
      if (query.scope && session.scope !== query.scope) return false;
      if (query.actorId && session.actor?.id !== query.actorId) return false;
      return true;
    });
  }

  createSnapshot(snapshotId, context = {}) {
    if (!snapshotId) {
      throw new Error('Snapshot id is required');
    }

    const snapshot = {
      id: snapshotId,
      type: 'audit_snapshot',
      version: this.config.version,
      createdAt: this.#now(),
      context: this.#extractExecutionContext(context),
      payload: this.serialize(),
      integrity: this.#createIntegrityMetadata(null, {
        snapshotId,
        createdAt: this.#now()
      })
    };

    this.snapshots.set(snapshotId, snapshot);
    this.statistics.snapshotsCreated += 1;

    this.#emit('audit.snapshot.created', snapshot, context);
    return snapshot;
  }

  restoreSnapshot(snapshotId, context = {}) {
    const snapshot = this.snapshots.get(snapshotId);

    if (!snapshot) {
      throw new Error(`Unknown audit snapshot: ${snapshotId}`);
    }

    this.import(snapshot.payload, context);

    this.#emit('audit.snapshot.restored', snapshot, context);
    return {
      restored: true,
      snapshotId,
      restoredAt: this.#now()
    };
  }

  serialize() {
    this.statistics.exportsCompleted += 1;

    return {
      manager: this.config.managerName,
      version: this.config.version,
      exportedAt: this.#now(),
      registry: Array.from(this.registry.entries()),
      policies: Array.from(this.policies.entries()),
      rules: Array.from(this.rules.entries()),
      sessions: Array.from(this.sessions.entries()),
      entries: Array.from(this.entries.entries()),
      records: Array.from(this.records.entries()),
      events: Array.from(this.events.entries()),
      statistics: { ...this.statistics }
    };
  }

  export(context = {}) {
    const payload = this.serialize();

    this.#emit('audit.export.completed', {
      exportedAt: payload.exportedAt,
      statistics: payload.statistics
    }, context);

    return payload;
  }

  import(payload = {}, context = {}) {
    this.#assertImportPayload(payload);

    this.registry = new Map(payload.registry || []);
    this.policies = new Map(payload.policies || []);
    this.rules = new Map(payload.rules || []);
    this.sessions = new Map(payload.sessions || []);
    this.entries = new Map(payload.entries || []);
    this.records = new Map(payload.records || []);
    this.events = new Map(payload.events || []);
    this.statistics = {
      ...this.statistics,
      ...(payload.statistics || {}),
      importsCompleted: (this.statistics.importsCompleted || 0) + 1
    };

    this.#emit('audit.import.completed', {
      importedAt: this.#now(),
      manager: payload.manager,
      version: payload.version
    }, context);

    return {
      imported: true,
      importedAt: this.#now()
    };
  }

  executeGovernanceHook(hookPayload = {}, context = {}) {
    const payload = this.#normalizeHookPayload('governance', hookPayload, context);

    if (this.dependencies.governanceManager?.handleKnowledgeAuditHook) {
      return this.dependencies.governanceManager.handleKnowledgeAuditHook(payload);
    }

    this.#emit('audit.governance.hook', payload, context);
    return payload;
  }

  executeComplianceHook(hookPayload = {}, context = {}) {
    const payload = this.#normalizeHookPayload('compliance', hookPayload, context);

    if (this.dependencies.complianceManager?.handleKnowledgeAuditHook) {
      return this.dependencies.complianceManager.handleKnowledgeAuditHook(payload);
    }

    this.#emit('audit.compliance.hook', payload, context);
    return payload;
  }

  executeSecurityHook(hookPayload = {}, context = {}) {
    const payload = this.#normalizeHookPayload('security', hookPayload, context);

    if (this.dependencies.securityManager?.handleKnowledgeAuditHook) {
      return this.dependencies.securityManager.handleKnowledgeAuditHook(payload);
    }

    this.#emit('audit.security.hook', payload, context);
    return payload;
  }

  executePrivacyHook(hookPayload = {}, context = {}) {
    const payload = this.#normalizeHookPayload('privacy', hookPayload, context);

    if (this.dependencies.privacyManager?.handleKnowledgeAuditHook) {
      return this.dependencies.privacyManager.handleKnowledgeAuditHook(payload);
    }

    this.#emit('audit.privacy.hook', payload, context);
    return payload;
  }

  getSession(sessionId) {
    return this.#getSession(sessionId);
  }

  getEntry(entryId) {
    return this.entries.get(entryId) || null;
  }

  getRecord(recordId) {
    return this.records.get(recordId) || null;
  }

  getStatistics() {
    return {
      ...this.statistics,
      registrySize: this.registry.size,
      policyCount: this.policies.size,
      ruleCount: this.rules.size,
      sessionCount: this.sessions.size,
      entryCount: this.entries.size,
      recordCount: this.records.size,
      eventCount: this.events.size,
      snapshotCount: this.snapshots.size
    };
  }

  getSDK() {
    return Object.freeze({
      createSession: this.createSession.bind(this),
      closeSession: this.closeSession.bind(this),
      appendEntry: this.appendEntry.bind(this),
      createRecord: this.createRecord.bind(this),
      searchEntries: this.searchEntries.bind(this),
      querySessions: this.querySessions.bind(this),
      validateSession: this.validateSession.bind(this),
      export: this.export.bind(this),
      import: this.import.bind(this),
      createSnapshot: this.createSnapshot.bind(this),
      restoreSnapshot: this.restoreSnapshot.bind(this)
    });
  }

  #normalizeEntity({ type, input, context }) {
    const timestamp = this.#now();

    return {
      ...input,
      id: input.id || this.#createId(type),
      type,
      version: input.version || '1.0.0',
      tenantId: input.tenantId || context.tenantId || this.config.defaultTenantId,
      createdAt: input.createdAt || timestamp,
      updatedAt: timestamp,
      metadata: input.metadata || {}
    };
  }

  #normalizeHookPayload(hookType, payload, context) {
    return {
      id: payload.id || this.#createId(`audit_${hookType}_hook`),
      type: `audit_${hookType}_hook`,
      tenantId: payload.tenantId || context.tenantId || this.config.defaultTenantId,
      payload,
      context: this.#extractExecutionContext(context),
      createdAt: this.#now(),
      metadata: payload.metadata || {}
    };
  }

  #appendTimeline(sessionId, timelineEvent) {
    const session = this.#getSession(sessionId);

    const event = {
      id: this.#createId('audit_timeline_event'),
      sessionId,
      event: timelineEvent.event,
      level: timelineEvent.level || 'info',
      payload: timelineEvent.payload || {},
      createdAt: this.#now()
    };

    const updatedSession = {
      ...session,
      timeline: [...session.timeline, event]
    };

    this.sessions.set(sessionId, updatedSession);
    this.events.set(event.id, event);
  }

  #getSession(sessionId) {
    const session = this.sessions.get(sessionId);

    if (!session) {
      throw new Error(`Unknown audit session: ${sessionId}`);
    }

    return session;
  }

  #assertRequired(entity, fields) {
    for (const field of fields) {
      if (
        entity[field] === undefined ||
        entity[field] === null ||
        entity[field] === ''
      ) {
        this.statistics.validationErrors += 1;
        throw new Error(`Missing required audit field: ${field}`);
      }
    }
  }

  #assertImportPayload(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid audit import payload');
    }

    if (payload.manager && payload.manager !== this.config.managerName) {
      throw new Error(`Invalid audit manager payload: ${payload.manager}`);
    }
  }

  #createIntegrityMetadata(previousHash, payload) {
    const serialized = JSON.stringify({
      previousHash,
      payload,
      createdAt: this.#now()
    });

    return {
      enabled: this.config.enableIntegrityChain,
      algorithm: 'deterministic-string-hash',
      previousHash,
      hash: this.#hash(serialized),
      createdAt: this.#now()
    };
  }

  #getLastEntryHash(session) {
    if (!session.entries.length) {
      return session.integrity?.hash || null;
    }

    const lastEntryId = session.entries[session.entries.length - 1];
    const lastEntry = this.entries.get(lastEntryId);

    return lastEntry?.integrity?.hash || null;
  }

  #hash(value) {
    let hash = 0;

    for (let index = 0; index < value.length; index += 1) {
      hash = ((hash << 5) - hash) + value.charCodeAt(index);
      hash |= 0;
    }

    return `h_${Math.abs(hash).toString(16)}`;
  }

  #extractExecutionContext(context = {}) {
    return {
      tenantId: context.tenantId || this.config.defaultTenantId,
      executionId: context.executionId || null,
      decisionContextId: context.decisionContextId || null,
      correlationId: context.correlationId || null,
      actor: context.actor || null,
      source: context.source || null,
      timestamp: this.#now()
    };
  }

  #safeSummary(entity) {
    return {
      id: entity.id,
      type: entity.type,
      tenantId: entity.tenantId,
      version: entity.version,
      createdAt: entity.createdAt
    };
  }

  #severityToLevel(severity) {
    const normalized = String(severity || '').toLowerCase();

    if (normalized === 'critical') return 'critical';
    if (normalized === 'high') return 'error';
    if (normalized === 'medium') return 'warning';
    if (normalized === 'low') return 'notice';

    return 'info';
  }

  #createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return this.config.timestampProvider();
  }

  #emit(eventName, payload, context = {}) {
    if (!this.config.enableEventEmission) {
      return;
    }

    const event = {
      id: this.#createId('audit_event'),
      name: eventName,
      payload,
      context: this.#extractExecutionContext(context),
      createdAt: this.#now()
    };

    this.events.set(event.id, event);

    if (this.dependencies.eventBus?.emit) {
      this.dependencies.eventBus.emit(eventName, event);
    }

    if (this.dependencies.logger?.debug) {
      this.dependencies.logger.debug(`[${this.config.managerName}] ${eventName}`, {
        eventId: event.id
      });
    }
  }
}

module.exports = AIKnowledgeAuditManager;