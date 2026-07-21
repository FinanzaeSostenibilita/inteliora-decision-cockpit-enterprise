/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeSynchronizationManager.js
 *
 * Enterprise manager dedicato esclusivamente alla gestione centralizzata
 * della Synchronization del Knowledge Layer.
 *
 * Nessuna logica AI, Retrieval, Embedding, RAG, Prompt, LLM o provider AI.
 */

export default class AIKnowledgeSynchronizationManager {
  constructor({
    tenantId = 'default',
    environment = 'production',
    registry = null,
    metadataManager = null,
    policyManager = null,
    governanceManager = null,
    complianceManager = null,
    securityManager = null,
    privacyManager = null,
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = () =>
      `sync_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
  } = {}) {
    this.tenantId = tenantId;
    this.environment = environment;

    this.registry = registry;
    this.metadataManager = metadataManager;
    this.policyManager = policyManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;

    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.synchronizations = new Map();
    this.sessions = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.sources = new Map();
    this.targets = new Map();
    this.plans = new Map();
    this.reports = new Map();
    this.statistics = new Map();

    this.locked = false;
  }

  createSynchronization(definition = {}, context = {}) {
    this.#assertWritable();

    const id = definition.id || this.idGenerator();
    const now = this.#now();

    const sync = {
      id,
      tenantId: definition.tenantId || this.tenantId,
      environment: definition.environment || this.environment,
      name: definition.name || id,
      description: definition.description || '',
      domain: definition.domain || 'knowledge',
      category: definition.category || 'general',
      classification: definition.classification || 'internal',
      taxonomy: definition.taxonomy || {},
      level: definition.level || 'standard',
      lifecycle: definition.lifecycle || 'draft',
      version: definition.version || '1.0.0',
      scope: definition.scope || {},
      sources: Array.isArray(definition.sources) ? [...definition.sources] : [],
      targets: Array.isArray(definition.targets) ? [...definition.targets] : [],
      rules: Array.isArray(definition.rules) ? [...definition.rules] : [],
      policies: Array.isArray(definition.policies) ? [...definition.policies] : [],
      dependencies: Array.isArray(definition.dependencies)
        ? [...definition.dependencies]
        : [],
      ordering: definition.ordering || 'dependency-first',
      strategy: definition.strategy || 'incremental',
      schedule: definition.schedule || null,
      mapping: definition.mapping || {},
      compatibility: definition.compatibility || {},
      consistency: definition.consistency || {},
      integrity: definition.integrity || {},
      conflictMetadata: {
        detectionEnabled: true,
        resolutionMode: definition.conflictResolutionMode || 'metadata-only',
        conflicts: []
      },
      reconciliationMetadata: {
        enabled: Boolean(definition.reconciliationEnabled),
        records: []
      },
      driftMetadata: {
        detectionEnabled: Boolean(definition.driftDetectionEnabled),
        drifts: []
      },
      executionMetadata: {
        status: 'registered',
        lastExecutionAt: null,
        lastCompletedAt: null,
        lastFailedAt: null,
        attempts: 0
      },
      healthMetadata: {
        status: 'unknown',
        checkedAt: null,
        indicators: {}
      },
      errorMetadata: {
        errors: [],
        failures: [],
        rollback: null
      },
      reportIds: [],
      tags: Array.isArray(definition.tags) ? [...definition.tags] : [],
      metadata: {
        ...(definition.metadata || {}),
        createdAt: now,
        updatedAt: now,
        createdBy: context.actor || 'system'
      }
    };

    this.#validateSynchronization(sync);
    this.synchronizations.set(id, sync);
    this.#publish('knowledge.synchronization.registered', { id, sync });

    return this.#clone(sync);
  }

  registerPolicy(policy = {}) {
    this.#assertWritable();

    const id = policy.id || this.idGenerator();
    const payload = {
      id,
      name: policy.name || id,
      enabled: policy.enabled !== false,
      priority: Number.isFinite(policy.priority) ? policy.priority : 100,
      scope: policy.scope || {},
      constraints: policy.constraints || {},
      metadata: {
        ...(policy.metadata || {}),
        createdAt: this.#now(),
        updatedAt: this.#now()
      }
    };

    this.policies.set(id, payload);
    this.#publish('knowledge.synchronization.policy.registered', { id });

    return this.#clone(payload);
  }

  registerRule(rule = {}) {
    this.#assertWritable();

    const id = rule.id || this.idGenerator();
    const payload = {
      id,
      name: rule.name || id,
      enabled: rule.enabled !== false,
      type: rule.type || 'validation',
      severity: rule.severity || 'medium',
      criteria: rule.criteria || {},
      metadata: {
        ...(rule.metadata || {}),
        createdAt: this.#now(),
        updatedAt: this.#now()
      }
    };

    this.rules.set(id, payload);
    this.#publish('knowledge.synchronization.rule.registered', { id });

    return this.#clone(payload);
  }

  registerSource(source = {}) {
    this.#assertWritable();

    const id = source.id || this.idGenerator();
    const payload = {
      id,
      name: source.name || id,
      type: source.type || 'registry',
      tenantId: source.tenantId || this.tenantId,
      environment: source.environment || this.environment,
      domain: source.domain || 'knowledge',
      metadata: {
        ...(source.metadata || {}),
        createdAt: this.#now(),
        updatedAt: this.#now()
      }
    };

    this.sources.set(id, payload);
    this.#publish('knowledge.synchronization.source.registered', { id });

    return this.#clone(payload);
  }

  registerTarget(target = {}) {
    this.#assertWritable();

    const id = target.id || this.idGenerator();
    const payload = {
      id,
      name: target.name || id,
      type: target.type || 'registry',
      tenantId: target.tenantId || this.tenantId,
      environment: target.environment || this.environment,
      domain: target.domain || 'knowledge',
      metadata: {
        ...(target.metadata || {}),
        createdAt: this.#now(),
        updatedAt: this.#now()
      }
    };

    this.targets.set(id, payload);
    this.#publish('knowledge.synchronization.target.registered', { id });

    return this.#clone(payload);
  }

  createPlan(syncId, options = {}, context = {}) {
    this.#assertSynchronization(syncId);

    const sync = this.synchronizations.get(syncId);
    const id = options.id || this.idGenerator();

    const plan = {
      id,
      synchronizationId: syncId,
      tenantId: sync.tenantId,
      environment: sync.environment,
      strategy: options.strategy || sync.strategy,
      ordering: options.ordering || sync.ordering,
      scope: options.scope || sync.scope,
      sources: options.sources || sync.sources,
      targets: options.targets || sync.targets,
      dependencies: options.dependencies || sync.dependencies,
      mapping: options.mapping || sync.mapping,
      validation: {
        enabled: options.validationEnabled !== false,
        results: []
      },
      verification: {
        enabled: options.verificationEnabled !== false,
        results: []
      },
      compatibility: sync.compatibility,
      consistency: sync.consistency,
      integrity: sync.integrity,
      status: 'planned',
      metadata: {
        createdAt: this.#now(),
        updatedAt: this.#now(),
        createdBy: context.actor || 'system'
      }
    };

    this.plans.set(id, plan);
    this.#publish('knowledge.synchronization.plan.created', { id, syncId });

    return this.#clone(plan);
  }

  startSession(syncId, planId = null, context = {}) {
    this.#assertWritable();
    this.#assertSynchronization(syncId);

    if (planId && !this.plans.has(planId)) {
      throw new Error(`Synchronization plan not found: ${planId}`);
    }

    const id = this.idGenerator();
    const now = this.#now();

    const session = {
      id,
      synchronizationId: syncId,
      planId,
      tenantId: context.tenantId || this.tenantId,
      environment: context.environment || this.environment,
      status: 'running',
      startedAt: now,
      completedAt: null,
      failedAt: null,
      context: {
        actor: context.actor || 'system',
        decisionContext: context.decisionContext || null,
        executionContext: context.executionContext || {}
      },
      executionMetadata: {
        processed: 0,
        skipped: 0,
        failed: 0,
        conflicts: 0,
        reconciliations: 0,
        drifts: 0
      },
      errors: []
    };

    this.sessions.set(id, session);
    this.#updateSyncExecution(syncId, 'running');
    this.#publish('knowledge.synchronization.session.started', { id, syncId });

    return this.#clone(session);
  }

  completeSession(sessionId, result = {}) {
    this.#assertWritable();

    const session = this.#getSession(sessionId);
    const now = this.#now();

    session.status = 'completed';
    session.completedAt = now;
    session.executionMetadata = {
      ...session.executionMetadata,
      ...(result.executionMetadata || {})
    };

    this.#updateSyncExecution(session.synchronizationId, 'completed');
    this.#createReport(session, result);
    this.#publish('knowledge.synchronization.session.completed', {
      id: sessionId,
      synchronizationId: session.synchronizationId
    });

    return this.#clone(session);
  }

  failSession(sessionId, error = {}) {
    this.#assertWritable();

    const session = this.#getSession(sessionId);
    const now = this.#now();

    session.status = 'failed';
    session.failedAt = now;
    session.errors.push({
      code: error.code || 'SYNCHRONIZATION_FAILURE',
      message: error.message || 'Synchronization session failed',
      details: error.details || {},
      occurredAt: now
    });

    this.#updateSyncExecution(session.synchronizationId, 'failed');
    this.#publish('knowledge.synchronization.session.failed', {
      id: sessionId,
      synchronizationId: session.synchronizationId
    });

    return this.#clone(session);
  }

  detectConflict(syncId, conflict = {}) {
    this.#assertSynchronization(syncId);

    const sync = this.synchronizations.get(syncId);
    const payload = {
      id: conflict.id || this.idGenerator(),
      type: conflict.type || 'metadata-conflict',
      severity: conflict.severity || 'medium',
      source: conflict.source || null,
      target: conflict.target || null,
      field: conflict.field || null,
      description: conflict.description || '',
      detectedAt: this.#now(),
      metadata: conflict.metadata || {}
    };

    sync.conflictMetadata.conflicts.push(payload);
    sync.executionMetadata.status = 'conflict-detected';
    this.#publish('knowledge.synchronization.conflict.detected', {
      synchronizationId: syncId,
      conflictId: payload.id
    });

    return this.#clone(payload);
  }

  recordReconciliation(syncId, reconciliation = {}) {
    this.#assertSynchronization(syncId);

    const sync = this.synchronizations.get(syncId);
    const payload = {
      id: reconciliation.id || this.idGenerator(),
      type: reconciliation.type || 'metadata-reconciliation',
      status: reconciliation.status || 'recorded',
      description: reconciliation.description || '',
      recordedAt: this.#now(),
      metadata: reconciliation.metadata || {}
    };

    sync.reconciliationMetadata.records.push(payload);
    this.#publish('knowledge.synchronization.reconciliation.recorded', {
      synchronizationId: syncId,
      reconciliationId: payload.id
    });

    return this.#clone(payload);
  }

  recordDrift(syncId, drift = {}) {
    this.#assertSynchronization(syncId);

    const sync = this.synchronizations.get(syncId);
    const payload = {
      id: drift.id || this.idGenerator(),
      type: drift.type || 'metadata-drift',
      severity: drift.severity || 'medium',
      description: drift.description || '',
      detectedAt: this.#now(),
      metadata: drift.metadata || {}
    };

    sync.driftMetadata.drifts.push(payload);
    this.#publish('knowledge.synchronization.drift.recorded', {
      synchronizationId: syncId,
      driftId: payload.id
    });

    return this.#clone(payload);
  }

  validate(syncId) {
    this.#assertSynchronization(syncId);

    const sync = this.synchronizations.get(syncId);
    const errors = [];

    if (!sync.sources.length) errors.push('At least one synchronization source is required');
    if (!sync.targets.length) errors.push('At least one synchronization target is required');
    if (!sync.domain) errors.push('Synchronization domain is required');
    if (!sync.version) errors.push('Synchronization version is required');

    return {
      synchronizationId: syncId,
      valid: errors.length === 0,
      errors,
      checkedAt: this.#now()
    };
  }

  verify(syncId) {
    this.#assertSynchronization(syncId);

    const validation = this.validate(syncId);

    return {
      synchronizationId: syncId,
      verified: validation.valid,
      validation,
      checkedAt: this.#now()
    };
  }

  checkCompatibility(syncId, environment = this.environment) {
    this.#assertSynchronization(syncId);

    const sync = this.synchronizations.get(syncId);

    return {
      synchronizationId: syncId,
      compatible: !sync.compatibility?.blockedEnvironments?.includes(environment),
      environment,
      compatibility: sync.compatibility,
      checkedAt: this.#now()
    };
  }

  updateHealth(syncId, indicators = {}) {
    this.#assertSynchronization(syncId);

    const sync = this.synchronizations.get(syncId);
    sync.healthMetadata = {
      status: indicators.status || 'healthy',
      checkedAt: this.#now(),
      indicators: {
        ...sync.healthMetadata.indicators,
        ...indicators
      }
    };

    this.#publish('knowledge.synchronization.health.updated', {
      synchronizationId: syncId
    });

    return this.#clone(sync.healthMetadata);
  }

  search(query = {}) {
    const results = [];

    for (const sync of this.synchronizations.values()) {
      if (query.tenantId && sync.tenantId !== query.tenantId) continue;
      if (query.environment && sync.environment !== query.environment) continue;
      if (query.domain && sync.domain !== query.domain) continue;
      if (query.category && sync.category !== query.category) continue;
      if (query.classification && sync.classification !== query.classification) continue;
      if (query.lifecycle && sync.lifecycle !== query.lifecycle) continue;
      if (query.status && sync.executionMetadata.status !== query.status) continue;

      results.push(this.#clone(sync));
    }

    return results;
  }

  getSynchronization(id) {
    this.#assertSynchronization(id);
    return this.#clone(this.synchronizations.get(id));
  }

  getSession(id) {
    return this.#clone(this.#getSession(id));
  }

  listSynchronizations() {
    return [...this.synchronizations.values()].map((item) => this.#clone(item));
  }

  listPlans() {
    return [...this.plans.values()].map((item) => this.#clone(item));
  }

  listSessions() {
    return [...this.sessions.values()].map((item) => this.#clone(item));
  }

  exportState() {
    return {
      tenantId: this.tenantId,
      environment: this.environment,
      exportedAt: this.#now(),
      synchronizations: this.listSynchronizations(),
      sessions: this.listSessions(),
      policies: [...this.policies.values()].map((item) => this.#clone(item)),
      rules: [...this.rules.values()].map((item) => this.#clone(item)),
      sources: [...this.sources.values()].map((item) => this.#clone(item)),
      targets: [...this.targets.values()].map((item) => this.#clone(item)),
      plans: this.listPlans(),
      reports: [...this.reports.values()].map((item) => this.#clone(item)),
      statistics: [...this.statistics.values()].map((item) => this.#clone(item))
    };
  }

  importState(state = {}) {
    this.#assertWritable();

    this.#importCollection(this.synchronizations, state.synchronizations);
    this.#importCollection(this.sessions, state.sessions);
    this.#importCollection(this.policies, state.policies);
    this.#importCollection(this.rules, state.rules);
    this.#importCollection(this.sources, state.sources);
    this.#importCollection(this.targets, state.targets);
    this.#importCollection(this.plans, state.plans);
    this.#importCollection(this.reports, state.reports);
    this.#importCollection(this.statistics, state.statistics);

    this.#publish('knowledge.synchronization.state.imported', {
      importedAt: this.#now()
    });

    return this.exportState();
  }

  freeze() {
    this.locked = true;
    this.#publish('knowledge.synchronization.manager.frozen', {
      frozenAt: this.#now()
    });
  }

  unfreeze() {
    this.locked = false;
    this.#publish('knowledge.synchronization.manager.unfrozen', {
      unfrozenAt: this.#now()
    });
  }

  #validateSynchronization(sync) {
    if (!sync.id) throw new Error('Synchronization id is required');
    if (!sync.tenantId) throw new Error('Synchronization tenantId is required');
    if (!sync.environment) throw new Error('Synchronization environment is required');
    if (!sync.domain) throw new Error('Synchronization domain is required');
    if (!Array.isArray(sync.sources)) throw new Error('Synchronization sources must be an array');
    if (!Array.isArray(sync.targets)) throw new Error('Synchronization targets must be an array');
  }

  #assertSynchronization(id) {
    if (!this.synchronizations.has(id)) {
      throw new Error(`Synchronization not found: ${id}`);
    }
  }

  #getSession(id) {
    if (!this.sessions.has(id)) {
      throw new Error(`Synchronization session not found: ${id}`);
    }

    return this.sessions.get(id);
  }

  #updateSyncExecution(syncId, status) {
    const sync = this.synchronizations.get(syncId);
    const now = this.#now();

    sync.executionMetadata.status = status;
    sync.executionMetadata.attempts += status === 'running' ? 1 : 0;

    if (status === 'running') sync.executionMetadata.lastExecutionAt = now;
    if (status === 'completed') sync.executionMetadata.lastCompletedAt = now;
    if (status === 'failed') sync.executionMetadata.lastFailedAt = now;

    sync.metadata.updatedAt = now;
  }

  #createReport(session, result) {
    const id = this.idGenerator();

    const report = {
      id,
      synchronizationId: session.synchronizationId,
      sessionId: session.id,
      tenantId: session.tenantId,
      environment: session.environment,
      status: session.status,
      executionMetadata: session.executionMetadata,
      resultMetadata: result.metadata || {},
      generatedAt: this.#now()
    };

    this.reports.set(id, report);

    const sync = this.synchronizations.get(session.synchronizationId);
    sync.reportIds.push(id);

    return report;
  }

  #importCollection(target, items = []) {
    if (!Array.isArray(items)) return;

    for (const item of items) {
      if (item && item.id) {
        target.set(item.id, this.#clone(item));
      }
    }
  }

  #assertWritable() {
    if (this.locked) {
      throw new Error('AIKnowledgeSynchronizationManager is frozen');
    }
  }

  #publish(eventName, payload = {}) {
    const event = {
      eventName,
      payload,
      tenantId: this.tenantId,
      environment: this.environment,
      emittedAt: this.#now()
    };

    if (this.eventBus?.publish) {
      this.eventBus.publish(eventName, event);
    }

    if (this.logger?.debug) {
      this.logger.debug(`[AIKnowledgeSynchronizationManager] ${eventName}`, event);
    }
  }

  #now() {
    return this.clock().toISOString();
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}