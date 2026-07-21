'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeReplicationManager
 *
 * Centralized Enterprise manager for Knowledge Layer Replication.
 * No AI logic, no inference, no retrieval, no embeddings, no RAG, no provider execution.
 */

class AIKnowledgeReplicationManager {
  constructor(dependencies = {}) {
    this.managerId = dependencies.managerId || 'AIKnowledgeReplicationManager';
    this.version = dependencies.version || '2.0.0';
    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.sessions = new Map();
    this.sources = new Map();
    this.targets = new Map();
    this.plans = new Map();
    this.reports = new Map();
    this.hooks = {
      governance: [],
      compliance: [],
      security: [],
      privacy: []
    };

    this.eventBus = dependencies.eventBus || null;
    this.logger = dependencies.logger || console;
    this.clock = dependencies.clock || (() => new Date().toISOString());
    this.idGenerator =
      dependencies.idGenerator ||
      ((prefix = 'replication') =>
        `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`);

    this.defaultTenant = dependencies.defaultTenant || 'default';
    this.initialized = false;
    this.locked = false;
  }

  initialize(configuration = {}) {
    this.assertUnlocked();

    this.configuration = Object.freeze({
      strictValidation: configuration.strictValidation !== false,
      allowCrossTenantReplication: configuration.allowCrossTenantReplication === true,
      defaultReplicationMode: configuration.defaultReplicationMode || 'metadata-driven',
      defaultConsistencyLevel: configuration.defaultConsistencyLevel || 'strong',
      defaultSerializationFormat: configuration.defaultSerializationFormat || 'json',
      maxConcurrentSessions: Number.isInteger(configuration.maxConcurrentSessions)
        ? configuration.maxConcurrentSessions
        : 10
    });

    this.initialized = true;
    this.emit('replication.manager.initialized', {
      managerId: this.managerId,
      version: this.version,
      configuration: this.configuration
    });

    return this.snapshot();
  }

  registerReplicationDefinition(definition) {
    this.ensureInitialized();
    this.assertObject(definition, 'definition');

    const normalized = this.normalizeDefinition(definition);
    this.validateDefinition(normalized);

    this.registry.set(normalized.id, normalized);

    this.emit('replication.definition.registered', {
      replicationId: normalized.id,
      tenantId: normalized.tenantId,
      domain: normalized.domain,
      category: normalized.category
    });

    return normalized;
  }

  unregisterReplicationDefinition(replicationId) {
    this.ensureInitialized();
    this.assertNonEmptyString(replicationId, 'replicationId');

    const existing = this.registry.get(replicationId);
    if (!existing) {
      throw new Error(`Replication definition not found: ${replicationId}`);
    }

    this.registry.delete(replicationId);

    this.emit('replication.definition.unregistered', {
      replicationId,
      tenantId: existing.tenantId
    });

    return existing;
  }

  definePolicy(policy) {
    this.ensureInitialized();
    this.assertObject(policy, 'policy');

    const normalized = Object.freeze({
      id: policy.id || this.idGenerator('replication_policy'),
      name: policy.name || policy.id || 'Replication Policy',
      tenantId: policy.tenantId || this.defaultTenant,
      scope: policy.scope || 'knowledge-layer',
      mode: policy.mode || this.configuration.defaultReplicationMode,
      consistencyLevel: policy.consistencyLevel || this.configuration.defaultConsistencyLevel,
      classification: policy.classification || 'internal',
      lifecycle: policy.lifecycle || 'active',
      constraints: Object.freeze({ ...(policy.constraints || {}) }),
      metadata: Object.freeze({ ...(policy.metadata || {}) }),
      createdAt: policy.createdAt || this.clock(),
      updatedAt: this.clock(),
      version: policy.version || 1
    });

    this.validatePolicy(normalized);
    this.policies.set(normalized.id, normalized);

    this.emit('replication.policy.defined', {
      policyId: normalized.id,
      tenantId: normalized.tenantId
    });

    return normalized;
  }

  defineRule(rule) {
    this.ensureInitialized();
    this.assertObject(rule, 'rule');

    const normalized = Object.freeze({
      id: rule.id || this.idGenerator('replication_rule'),
      name: rule.name || rule.id || 'Replication Rule',
      tenantId: rule.tenantId || this.defaultTenant,
      priority: Number.isInteger(rule.priority) ? rule.priority : 100,
      sourceSelector: Object.freeze({ ...(rule.sourceSelector || {}) }),
      targetSelector: Object.freeze({ ...(rule.targetSelector || {}) }),
      mapping: Object.freeze({ ...(rule.mapping || {}) }),
      ordering: Array.isArray(rule.ordering) ? Object.freeze([...rule.ordering]) : Object.freeze([]),
      dependencies: Array.isArray(rule.dependencies)
        ? Object.freeze([...rule.dependencies])
        : Object.freeze([]),
      conflictDetection: Object.freeze({ ...(rule.conflictDetection || {}) }),
      conflictResolution: Object.freeze({ ...(rule.conflictResolution || {}) }),
      metadata: Object.freeze({ ...(rule.metadata || {}) }),
      lifecycle: rule.lifecycle || 'active',
      createdAt: rule.createdAt || this.clock(),
      updatedAt: this.clock(),
      version: rule.version || 1
    });

    this.validateRule(normalized);
    this.rules.set(normalized.id, normalized);

    this.emit('replication.rule.defined', {
      ruleId: normalized.id,
      tenantId: normalized.tenantId
    });

    return normalized;
  }

  registerSource(source) {
    this.ensureInitialized();
    this.assertObject(source, 'source');

    const normalized = Object.freeze({
      id: source.id || this.idGenerator('replication_source'),
      tenantId: source.tenantId || this.defaultTenant,
      environment: source.environment || 'default',
      registry: source.registry || 'knowledge',
      domain: source.domain || 'general',
      type: source.type || 'metadata',
      endpoint: source.endpoint || null,
      capabilities: Object.freeze({ ...(source.capabilities || {}) }),
      metadata: Object.freeze({ ...(source.metadata || {}) }),
      health: Object.freeze({
        status: source.health?.status || 'unknown',
        checkedAt: source.health?.checkedAt || this.clock(),
        details: source.health?.details || null
      }),
      createdAt: source.createdAt || this.clock(),
      updatedAt: this.clock()
    });

    this.sources.set(normalized.id, normalized);

    this.emit('replication.source.registered', {
      sourceId: normalized.id,
      tenantId: normalized.tenantId
    });

    return normalized;
  }

  registerTarget(target) {
    this.ensureInitialized();
    this.assertObject(target, 'target');

    const normalized = Object.freeze({
      id: target.id || this.idGenerator('replication_target'),
      tenantId: target.tenantId || this.defaultTenant,
      environment: target.environment || 'default',
      registry: target.registry || 'knowledge',
      domain: target.domain || 'general',
      type: target.type || 'metadata',
      endpoint: target.endpoint || null,
      capabilities: Object.freeze({ ...(target.capabilities || {}) }),
      metadata: Object.freeze({ ...(target.metadata || {}) }),
      health: Object.freeze({
        status: target.health?.status || 'unknown',
        checkedAt: target.health?.checkedAt || this.clock(),
        details: target.health?.details || null
      }),
      createdAt: target.createdAt || this.clock(),
      updatedAt: this.clock()
    });

    this.targets.set(normalized.id, normalized);

    this.emit('replication.target.registered', {
      targetId: normalized.id,
      tenantId: normalized.tenantId
    });

    return normalized;
  }

  createPlan(plan) {
    this.ensureInitialized();
    this.assertObject(plan, 'plan');

    const source = this.sources.get(plan.sourceId);
    const target = this.targets.get(plan.targetId);

    if (!source) throw new Error(`Replication source not found: ${plan.sourceId}`);
    if (!target) throw new Error(`Replication target not found: ${plan.targetId}`);

    this.validateTenantCompatibility(source, target);

    const normalized = Object.freeze({
      id: plan.id || this.idGenerator('replication_plan'),
      tenantId: plan.tenantId || source.tenantId || this.defaultTenant,
      sourceId: source.id,
      targetId: target.id,
      policyId: plan.policyId || null,
      ruleIds: Array.isArray(plan.ruleIds) ? Object.freeze([...plan.ruleIds]) : Object.freeze([]),
      strategy: plan.strategy || 'incremental',
      mode: plan.mode || this.configuration.defaultReplicationMode,
      channel: plan.channel || 'controlled',
      scope: Object.freeze({ ...(plan.scope || {}) }),
      topology: Object.freeze({ ...(plan.topology || {}) }),
      schedule: Object.freeze({ ...(plan.schedule || {}) }),
      dependencies: Array.isArray(plan.dependencies)
        ? Object.freeze([...plan.dependencies])
        : Object.freeze([]),
      ordering: Array.isArray(plan.ordering) ? Object.freeze([...plan.ordering]) : Object.freeze([]),
      validation: Object.freeze({ ...(plan.validation || {}) }),
      verification: Object.freeze({ ...(plan.verification || {}) }),
      rollback: Object.freeze({ ...(plan.rollback || {}) }),
      metadata: Object.freeze({ ...(plan.metadata || {}) }),
      lifecycle: plan.lifecycle || 'planned',
      createdAt: plan.createdAt || this.clock(),
      updatedAt: this.clock(),
      version: plan.version || 1
    });

    this.validatePlan(normalized);
    this.plans.set(normalized.id, normalized);

    this.emit('replication.plan.created', {
      planId: normalized.id,
      tenantId: normalized.tenantId,
      sourceId: normalized.sourceId,
      targetId: normalized.targetId
    });

    return normalized;
  }

  openSession(planId, context = {}) {
    this.ensureInitialized();
    this.assertNonEmptyString(planId, 'planId');

    if (this.sessions.size >= this.configuration.maxConcurrentSessions) {
      throw new Error('Maximum concurrent replication sessions reached');
    }

    const plan = this.plans.get(planId);
    if (!plan) throw new Error(`Replication plan not found: ${planId}`);

    const session = Object.freeze({
      id: this.idGenerator('replication_session'),
      planId,
      tenantId: plan.tenantId,
      status: 'opened',
      context: Object.freeze({
        executionContext: context.executionContext || null,
        decisionContext: context.decisionContext || null,
        correlationId: context.correlationId || this.idGenerator('correlation'),
        initiatedBy: context.initiatedBy || 'system',
        metadata: Object.freeze({ ...(context.metadata || {}) })
      }),
      startedAt: this.clock(),
      completedAt: null,
      statistics: Object.freeze({
        replicatedItems: 0,
        skippedItems: 0,
        failedItems: 0,
        verifiedItems: 0
      }),
      errors: Object.freeze([]),
      version: 1
    });

    this.sessions.set(session.id, session);

    this.emit('replication.session.opened', {
      sessionId: session.id,
      planId,
      tenantId: session.tenantId
    });

    return session;
  }

  closeSession(sessionId, result = {}) {
    this.ensureInitialized();
    this.assertNonEmptyString(sessionId, 'sessionId');

    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Replication session not found: ${sessionId}`);

    const closed = Object.freeze({
      ...session,
      status: result.status || 'closed',
      completedAt: this.clock(),
      statistics: Object.freeze({
        ...session.statistics,
        ...(result.statistics || {})
      }),
      errors: Object.freeze([...(session.errors || []), ...(result.errors || [])]),
      reportId: result.reportId || null,
      version: session.version + 1
    });

    this.sessions.set(sessionId, closed);

    this.emit('replication.session.closed', {
      sessionId,
      planId: closed.planId,
      tenantId: closed.tenantId,
      status: closed.status
    });

    return closed;
  }

  validateReplication(planId) {
    this.ensureInitialized();
    this.assertNonEmptyString(planId, 'planId');

    const plan = this.plans.get(planId);
    if (!plan) throw new Error(`Replication plan not found: ${planId}`);

    const source = this.sources.get(plan.sourceId);
    const target = this.targets.get(plan.targetId);

    const result = Object.freeze({
      valid: Boolean(source && target),
      planId,
      sourceId: plan.sourceId,
      targetId: plan.targetId,
      compatibility: this.checkCompatibility(source, target),
      consistencyLevel: plan.verification.consistencyLevel || this.configuration.defaultConsistencyLevel,
      checkedAt: this.clock(),
      errors: Object.freeze(
        [
          !source ? `Missing source: ${plan.sourceId}` : null,
          !target ? `Missing target: ${plan.targetId}` : null
        ].filter(Boolean)
      )
    });

    this.emit('replication.validation.completed', result);
    return result;
  }

  verifyConsistency(planId, evidence = {}) {
    this.ensureInitialized();
    this.assertNonEmptyString(planId, 'planId');

    const plan = this.plans.get(planId);
    if (!plan) throw new Error(`Replication plan not found: ${planId}`);

    const result = Object.freeze({
      planId,
      tenantId: plan.tenantId,
      consistent: evidence.consistent !== false,
      integrityStatus: evidence.integrityStatus || 'not-measured',
      driftStatus: evidence.driftStatus || 'not-measured',
      verificationMetadata: Object.freeze({ ...(evidence.verificationMetadata || {}) }),
      checkedAt: this.clock()
    });

    this.emit('replication.consistency.verified', result);
    return result;
  }

  createReport(sessionId, payload = {}) {
    this.ensureInitialized();
    this.assertNonEmptyString(sessionId, 'sessionId');

    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Replication session not found: ${sessionId}`);

    const report = Object.freeze({
      id: this.idGenerator('replication_report'),
      sessionId,
      planId: session.planId,
      tenantId: session.tenantId,
      status: payload.status || session.status,
      statistics: Object.freeze({ ...session.statistics, ...(payload.statistics || {}) }),
      health: Object.freeze({ ...(payload.health || {}) }),
      errors: Object.freeze([...(session.errors || []), ...(payload.errors || [])]),
      trends: Object.freeze({ ...(payload.trends || {}) }),
      metadata: Object.freeze({ ...(payload.metadata || {}) }),
      generatedAt: this.clock(),
      version: 1
    });

    this.reports.set(report.id, report);

    this.emit('replication.report.created', {
      reportId: report.id,
      sessionId,
      planId: report.planId
    });

    return report;
  }

  exportReplicationState(format = this.configuration.defaultSerializationFormat) {
    this.ensureInitialized();

    const state = {
      managerId: this.managerId,
      version: this.version,
      exportedAt: this.clock(),
      configuration: this.configuration,
      registry: [...this.registry.values()],
      policies: [...this.policies.values()],
      rules: [...this.rules.values()],
      sources: [...this.sources.values()],
      targets: [...this.targets.values()],
      plans: [...this.plans.values()],
      sessions: [...this.sessions.values()],
      reports: [...this.reports.values()]
    };

    if (format !== 'json') {
      throw new Error(`Unsupported replication serialization format: ${format}`);
    }

    return JSON.stringify(state, null, 2);
  }

  importReplicationState(serializedState) {
    this.ensureInitialized();
    this.assertNonEmptyString(serializedState, 'serializedState');

    const parsed = JSON.parse(serializedState);

    [
      ['registry', this.registry],
      ['policies', this.policies],
      ['rules', this.rules],
      ['sources', this.sources],
      ['targets', this.targets],
      ['plans', this.plans],
      ['sessions', this.sessions],
      ['reports', this.reports]
    ].forEach(([key, store]) => {
      if (Array.isArray(parsed[key])) {
        parsed[key].forEach((item) => {
          if (item && item.id) store.set(item.id, Object.freeze(item));
        });
      }
    });

    this.emit('replication.state.imported', {
      importedAt: this.clock(),
      registrySize: this.registry.size,
      policySize: this.policies.size,
      ruleSize: this.rules.size
    });

    return this.snapshot();
  }

  search(criteria = {}) {
    this.ensureInitialized();

    return [...this.registry.values()].filter((item) => {
      return Object.entries(criteria).every(([key, value]) => {
        if (value === undefined || value === null) return true;
        return item[key] === value;
      });
    });
  }

  query(selector = {}) {
    this.ensureInitialized();

    return {
      definitions: this.search(selector.definition || {}),
      policies: this.filterStore(this.policies, selector.policy || {}),
      rules: this.filterStore(this.rules, selector.rule || {}),
      sources: this.filterStore(this.sources, selector.source || {}),
      targets: this.filterStore(this.targets, selector.target || {}),
      plans: this.filterStore(this.plans, selector.plan || {}),
      sessions: this.filterStore(this.sessions, selector.session || {}),
      reports: this.filterStore(this.reports, selector.report || {})
    };
  }

  registerHook(type, handler) {
    this.ensureInitialized();

    if (!this.hooks[type]) {
      throw new Error(`Unsupported replication hook type: ${type}`);
    }

    if (typeof handler !== 'function') {
      throw new Error(`Replication hook handler must be a function for type: ${type}`);
    }

    this.hooks[type].push(handler);

    this.emit('replication.hook.registered', {
      type,
      count: this.hooks[type].length
    });

    return Object.freeze({
      type,
      count: this.hooks[type].length
    });
  }

  async executeHooks(type, payload) {
    this.ensureInitialized();

    if (!this.hooks[type]) {
      throw new Error(`Unsupported replication hook type: ${type}`);
    }

    const results = [];
    for (const handler of this.hooks[type]) {
      results.push(await handler(Object.freeze({ ...payload })));
    }

    this.emit('replication.hooks.executed', {
      type,
      count: results.length
    });

    return Object.freeze(results);
  }

  snapshot() {
    return Object.freeze({
      managerId: this.managerId,
      version: this.version,
      initialized: this.initialized,
      registrySize: this.registry.size,
      policySize: this.policies.size,
      ruleSize: this.rules.size,
      sourceSize: this.sources.size,
      targetSize: this.targets.size,
      planSize: this.plans.size,
      sessionSize: this.sessions.size,
      reportSize: this.reports.size,
      generatedAt: this.clock()
    });
  }

  normalizeDefinition(definition) {
    return Object.freeze({
      id: definition.id || this.idGenerator('replication_definition'),
      tenantId: definition.tenantId || this.defaultTenant,
      name: definition.name || definition.id || 'Knowledge Replication Definition',
      domain: definition.domain || 'knowledge',
      category: definition.category || 'replication',
      classification: definition.classification || 'internal',
      taxonomy: Object.freeze({ ...(definition.taxonomy || {}) }),
      level: definition.level || 'manager',
      lifecycle: definition.lifecycle || 'active',
      scope: Object.freeze({ ...(definition.scope || {}) }),
      metadata: Object.freeze({ ...(definition.metadata || {}) }),
      versioning: Object.freeze({
        version: definition.versioning?.version || 1,
        previousVersion: definition.versioning?.previousVersion || null,
        compatibility: definition.versioning?.compatibility || 'backward-compatible'
      }),
      integrity: Object.freeze({ ...(definition.integrity || {}) }),
      consistency: Object.freeze({ ...(definition.consistency || {}) }),
      createdAt: definition.createdAt || this.clock(),
      updatedAt: this.clock()
    });
  }

  validateDefinition(definition) {
    this.assertNonEmptyString(definition.id, 'definition.id');
    this.assertNonEmptyString(definition.tenantId, 'definition.tenantId');
    this.assertNonEmptyString(definition.domain, 'definition.domain');
    this.assertNonEmptyString(definition.category, 'definition.category');
  }

  validatePolicy(policy) {
    this.assertNonEmptyString(policy.id, 'policy.id');
    this.assertNonEmptyString(policy.tenantId, 'policy.tenantId');
    this.assertNonEmptyString(policy.scope, 'policy.scope');
  }

  validateRule(rule) {
    this.assertNonEmptyString(rule.id, 'rule.id');
    this.assertNonEmptyString(rule.tenantId, 'rule.tenantId');
  }

  validatePlan(plan) {
    this.assertNonEmptyString(plan.id, 'plan.id');
    this.assertNonEmptyString(plan.tenantId, 'plan.tenantId');
    this.assertNonEmptyString(plan.sourceId, 'plan.sourceId');
    this.assertNonEmptyString(plan.targetId, 'plan.targetId');
  }

  validateTenantCompatibility(source, target) {
    if (
      source.tenantId !== target.tenantId &&
      this.configuration.allowCrossTenantReplication !== true
    ) {
      throw new Error(
        `Cross-tenant replication is disabled: ${source.tenantId} -> ${target.tenantId}`
      );
    }
  }

  checkCompatibility(source, target) {
    if (!source || !target) return 'incomplete';

    if (source.type !== target.type) return 'type-mismatch';
    if (source.registry !== target.registry) return 'registry-mismatch';
    if (source.domain !== target.domain) return 'domain-mismatch';

    return 'compatible';
  }

  filterStore(store, criteria) {
    return [...store.values()].filter((item) =>
      Object.entries(criteria).every(([key, value]) => {
        if (value === undefined || value === null) return true;
        return item[key] === value;
      })
    );
  }

  ensureInitialized() {
    if (!this.initialized) {
      throw new Error(`${this.managerId} is not initialized`);
    }
  }

  assertUnlocked() {
    if (this.locked) {
      throw new Error(`${this.managerId} is locked`);
    }
  }

  assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${name} must be an object`);
    }
  }

  assertNonEmptyString(value, name) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${name} must be a non-empty string`);
    }
  }

  emit(eventName, payload) {
    const event = Object.freeze({
      eventName,
      managerId: this.managerId,
      occurredAt: this.clock(),
      payload: Object.freeze({ ...(payload || {}) })
    });

    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, event);
    }

    if (this.logger && typeof this.logger.debug === 'function') {
      this.logger.debug(eventName, event);
    }

    return event;
  }
}

module.exports = AIKnowledgeReplicationManager;