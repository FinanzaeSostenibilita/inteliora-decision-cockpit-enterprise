'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionReviewManager
 *
 * Enterprise component dedicated exclusively to the technical review of decision
 * support outputs that have already been generated, traced, explained and
 * submitted to feedback inside the Knowledge Layer.
 *
 * This module does not perform AI, LLM, prompting, RAG, embeddings, semantic
 * search, primary scoring, primary ranking, primary selection, schema validation,
 * data mapping, data transformation, substantive decision support, decision
 * output mutation or business logic.
 */

class AIKnowledgeDecisionReviewManager {
  constructor({
    registry = null,
    eventBus = null,
    auditManager = null,
    governanceManager = null,
    complianceManager = null,
    securityManager = null,
    privacyManager = null,
    monitoringManager = null,
    observabilityManager = null,
    clock = () => new Date(),
    idGenerator = null,
    configuration = {}
  } = {}) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.monitoringManager = monitoringManager;
    this.observabilityManager = observabilityManager;
    this.clock = clock;
    this.idGenerator = idGenerator || this.#defaultIdGenerator;

    this.configuration = Object.freeze({
      componentName: 'AIKnowledgeDecisionReviewManager',
      componentVersion: '1.0.0',
      defaultTenantId: 'default',
      enableAuditHooks: true,
      enableGovernanceHooks: true,
      enableComplianceHooks: true,
      enableSecurityHooks: true,
      enablePrivacyHooks: true,
      enableMetrics: true,
      enableHistory: true,
      immutableDecisionOutputs: true,
      ...configuration
    });

    this.reviewRecords = new Map();
    this.reviewContexts = new Map();
    this.reviewProfiles = new Map();
    this.reviewPolicies = new Map();
    this.reviewHistory = new Map();

    this.metrics = {
      reviewRecordsCreated: 0,
      reviewRecordsUpdated: 0,
      reviewRecordsClosed: 0,
      reviewRecordsArchived: 0,
      reviewEventsEmitted: 0,
      reviewPolicyExecutions: 0,
      reviewHookExecutions: 0,
      reviewErrors: 0,
      lastActivityAt: null
    };

    this.lifecycleState = 'initialized';
    this.componentInstanceId = this.idGenerator('akdrm');
  }

  async start() {
    this.lifecycleState = 'started';
    await this.#emitEvent('decisionReview.manager.started', {
      componentInstanceId: this.componentInstanceId
    });
    return this.#snapshotLifecycle();
  }

  async stop() {
    this.lifecycleState = 'stopped';
    await this.#emitEvent('decisionReview.manager.stopped', {
      componentInstanceId: this.componentInstanceId
    });
    return this.#snapshotLifecycle();
  }

  registerReviewProfile(profile = {}) {
    const profileId = profile.profileId || this.idGenerator('review_profile');

    const record = Object.freeze({
      profileId,
      tenantId: profile.tenantId || this.configuration.defaultTenantId,
      name: profile.name || profileId,
      description: profile.description || null,
      reviewDimensions: Array.isArray(profile.reviewDimensions)
        ? [...profile.reviewDimensions]
        : [],
      metadata: Object.freeze({ ...(profile.metadata || {}) }),
      version: profile.version || '1.0.0',
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.reviewProfiles.set(this.#tenantKey(record.tenantId, profileId), record);
    return record;
  }

  registerReviewPolicy(policy = {}) {
    const policyId = policy.policyId || this.idGenerator('review_policy');

    const record = Object.freeze({
      policyId,
      tenantId: policy.tenantId || this.configuration.defaultTenantId,
      name: policy.name || policyId,
      description: policy.description || null,
      enabled: policy.enabled !== false,
      lifecycleRules: Object.freeze({ ...(policy.lifecycleRules || {}) }),
      reviewRules: Object.freeze({ ...(policy.reviewRules || {}) }),
      metadata: Object.freeze({ ...(policy.metadata || {}) }),
      version: policy.version || '1.0.0',
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.reviewPolicies.set(this.#tenantKey(record.tenantId, policyId), record);
    return record;
  }

  createReviewContext(context = {}) {
    const contextId = context.contextId || this.idGenerator('review_context');
    const tenantId = context.tenantId || this.configuration.defaultTenantId;

    const record = Object.freeze({
      contextId,
      tenantId,
      correlationId: context.correlationId || this.idGenerator('corr'),
      profileId: context.profileId || null,
      policyId: context.policyId || null,
      actor: Object.freeze({ ...(context.actor || {}) }),
      metadata: Object.freeze({ ...(context.metadata || {}) }),
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.reviewContexts.set(this.#tenantKey(tenantId, contextId), record);
    return record;
  }

  async createReviewRecord(input = {}) {
    const tenantId = input.tenantId || this.configuration.defaultTenantId;
    const reviewId = input.reviewId || this.idGenerator('decision_review');

    this.#assertReference(input.knowledgeObjectRef, 'knowledgeObjectRef');
    this.#assertReference(input.decisionSupportOutputRef, 'decisionSupportOutputRef');
    this.#assertReference(input.traceRecordRef, 'traceRecordRef');
    this.#assertReference(input.explainabilityRecordRef, 'explainabilityRecordRef');
    this.#assertReference(input.feedbackRecordRef, 'feedbackRecordRef');

    const now = this.#now();

    const reviewRecord = Object.freeze({
      reviewId,
      tenantId,
      contextId: input.contextId || null,
      profileId: input.profileId || null,
      policyId: input.policyId || null,

      knowledgeObjectRef: Object.freeze({ ...input.knowledgeObjectRef }),
      decisionSupportOutputRef: Object.freeze({ ...input.decisionSupportOutputRef }),
      traceRecordRef: Object.freeze({ ...input.traceRecordRef }),
      explainabilityRecordRef: Object.freeze({ ...input.explainabilityRecordRef }),
      feedbackRecordRef: Object.freeze({ ...input.feedbackRecordRef }),

      reviewMetadata: Object.freeze({ ...(input.reviewMetadata || {}) }),
      technicalFindings: Array.isArray(input.technicalFindings)
        ? Object.freeze([...input.technicalFindings])
        : Object.freeze([]),

      status: input.status || 'open',
      lifecycle: Object.freeze({
        state: input.lifecycleState || 'created',
        createdAt: now,
        updatedAt: now,
        closedAt: null,
        archivedAt: null
      }),

      version: 1,
      createdAt: now,
      updatedAt: now
    });

    await this.#executeHooks('beforeCreateReviewRecord', reviewRecord);

    this.reviewRecords.set(this.#tenantKey(tenantId, reviewId), reviewRecord);
    this.#appendHistory(tenantId, reviewId, 'created', reviewRecord);

    this.metrics.reviewRecordsCreated += 1;
    this.#touchMetrics();

    await this.#executeHooks('afterCreateReviewRecord', reviewRecord);
    await this.#emitEvent('decisionReview.record.created', reviewRecord);

    return reviewRecord;
  }

  async updateReviewRecord({ tenantId, reviewId, patch = {}, actor = null } = {}) {
    const resolvedTenantId = tenantId || this.configuration.defaultTenantId;
    const key = this.#tenantKey(resolvedTenantId, reviewId);
    const existing = this.reviewRecords.get(key);

    if (!existing) {
      this.#recordError();
      throw new Error(`Review record not found: ${reviewId}`);
    }

    if (patch.decisionSupportOutputRef) {
      throw new Error('Decision support output references are immutable in review records.');
    }

    const now = this.#now();

    const updated = Object.freeze({
      ...existing,
      reviewMetadata: Object.freeze({
        ...existing.reviewMetadata,
        ...(patch.reviewMetadata || {})
      }),
      technicalFindings: Object.freeze(
        Array.isArray(patch.technicalFindings)
          ? [...patch.technicalFindings]
          : [...existing.technicalFindings]
      ),
      status: patch.status || existing.status,
      lifecycle: Object.freeze({
        ...existing.lifecycle,
        state: patch.lifecycleState || existing.lifecycle.state,
        updatedAt: now
      }),
      version: existing.version + 1,
      updatedAt: now,
      lastActor: actor ? Object.freeze({ ...actor }) : existing.lastActor || null
    });

    await this.#executeHooks('beforeUpdateReviewRecord', updated);

    this.reviewRecords.set(key, updated);
    this.#appendHistory(resolvedTenantId, reviewId, 'updated', updated);

    this.metrics.reviewRecordsUpdated += 1;
    this.#touchMetrics();

    await this.#executeHooks('afterUpdateReviewRecord', updated);
    await this.#emitEvent('decisionReview.record.updated', updated);

    return updated;
  }

  async closeReviewRecord({ tenantId, reviewId, closureMetadata = {}, actor = null } = {}) {
    const resolvedTenantId = tenantId || this.configuration.defaultTenantId;
    const key = this.#tenantKey(resolvedTenantId, reviewId);
    const existing = this.reviewRecords.get(key);

    if (!existing) {
      this.#recordError();
      throw new Error(`Review record not found: ${reviewId}`);
    }

    const now = this.#now();

    const closed = Object.freeze({
      ...existing,
      status: 'closed',
      reviewMetadata: Object.freeze({
        ...existing.reviewMetadata,
        closure: Object.freeze({ ...closureMetadata })
      }),
      lifecycle: Object.freeze({
        ...existing.lifecycle,
        state: 'closed',
        updatedAt: now,
        closedAt: now
      }),
      version: existing.version + 1,
      updatedAt: now,
      lastActor: actor ? Object.freeze({ ...actor }) : existing.lastActor || null
    });

    await this.#executeHooks('beforeCloseReviewRecord', closed);

    this.reviewRecords.set(key, closed);
    this.#appendHistory(resolvedTenantId, reviewId, 'closed', closed);

    this.metrics.reviewRecordsClosed += 1;
    this.#touchMetrics();

    await this.#executeHooks('afterCloseReviewRecord', closed);
    await this.#emitEvent('decisionReview.record.closed', closed);

    return closed;
  }

  async archiveReviewRecord({ tenantId, reviewId, archiveMetadata = {}, actor = null } = {}) {
    const resolvedTenantId = tenantId || this.configuration.defaultTenantId;
    const key = this.#tenantKey(resolvedTenantId, reviewId);
    const existing = this.reviewRecords.get(key);

    if (!existing) {
      this.#recordError();
      throw new Error(`Review record not found: ${reviewId}`);
    }

    const now = this.#now();

    const archived = Object.freeze({
      ...existing,
      status: 'archived',
      reviewMetadata: Object.freeze({
        ...existing.reviewMetadata,
        archive: Object.freeze({ ...archiveMetadata })
      }),
      lifecycle: Object.freeze({
        ...existing.lifecycle,
        state: 'archived',
        updatedAt: now,
        archivedAt: now
      }),
      version: existing.version + 1,
      updatedAt: now,
      lastActor: actor ? Object.freeze({ ...actor }) : existing.lastActor || null
    });

    await this.#executeHooks('beforeArchiveReviewRecord', archived);

    this.reviewRecords.set(key, archived);
    this.#appendHistory(resolvedTenantId, reviewId, 'archived', archived);

    this.metrics.reviewRecordsArchived += 1;
    this.#touchMetrics();

    await this.#executeHooks('afterArchiveReviewRecord', archived);
    await this.#emitEvent('decisionReview.record.archived', archived);

    return archived;
  }

  getReviewRecord({ tenantId, reviewId } = {}) {
    return this.reviewRecords.get(
      this.#tenantKey(tenantId || this.configuration.defaultTenantId, reviewId)
    ) || null;
  }

  listReviewRecords({ tenantId, status = null, contextId = null, profileId = null } = {}) {
    const resolvedTenantId = tenantId || this.configuration.defaultTenantId;

    return [...this.reviewRecords.values()].filter((record) => {
      if (record.tenantId !== resolvedTenantId) return false;
      if (status && record.status !== status) return false;
      if (contextId && record.contextId !== contextId) return false;
      if (profileId && record.profileId !== profileId) return false;
      return true;
    });
  }

  getReviewHistory({ tenantId, reviewId } = {}) {
    return this.reviewHistory.get(
      this.#tenantKey(tenantId || this.configuration.defaultTenantId, reviewId)
    ) || [];
  }

  getMetrics() {
    return Object.freeze({ ...this.metrics });
  }

  serialize() {
    return JSON.stringify({
      component: this.configuration.componentName,
      version: this.configuration.componentVersion,
      lifecycleState: this.lifecycleState,
      componentInstanceId: this.componentInstanceId,
      configuration: this.configuration,
      reviewRecords: [...this.reviewRecords.entries()],
      reviewContexts: [...this.reviewContexts.entries()],
      reviewProfiles: [...this.reviewProfiles.entries()],
      reviewPolicies: [...this.reviewPolicies.entries()],
      reviewHistory: [...this.reviewHistory.entries()],
      metrics: this.metrics
    });
  }

  static deserialize(serialized, dependencies = {}) {
    const payload = typeof serialized === 'string'
      ? JSON.parse(serialized)
      : serialized;

    const manager = new AIKnowledgeDecisionReviewManager({
      ...dependencies,
      configuration: payload.configuration || {}
    });

    manager.lifecycleState = payload.lifecycleState || 'initialized';
    manager.componentInstanceId = payload.componentInstanceId || manager.componentInstanceId;
    manager.reviewRecords = new Map(payload.reviewRecords || []);
    manager.reviewContexts = new Map(payload.reviewContexts || []);
    manager.reviewProfiles = new Map(payload.reviewProfiles || []);
    manager.reviewPolicies = new Map(payload.reviewPolicies || []);
    manager.reviewHistory = new Map(payload.reviewHistory || []);
    manager.metrics = payload.metrics || manager.metrics;

    return manager;
  }

  #appendHistory(tenantId, reviewId, action, snapshot) {
    if (!this.configuration.enableHistory) return;

    const key = this.#tenantKey(tenantId, reviewId);
    const history = this.reviewHistory.get(key) || [];

    history.push(Object.freeze({
      historyId: this.idGenerator('review_history'),
      action,
      snapshot,
      recordedAt: this.#now()
    }));

    this.reviewHistory.set(key, Object.freeze([...history]));
  }

  async #executeHooks(hookName, payload) {
    const hooks = [
      ['auditManager', this.configuration.enableAuditHooks],
      ['governanceManager', this.configuration.enableGovernanceHooks],
      ['complianceManager', this.configuration.enableComplianceHooks],
      ['securityManager', this.configuration.enableSecurityHooks],
      ['privacyManager', this.configuration.enablePrivacyHooks]
    ];

    for (const [managerName, enabled] of hooks) {
      if (!enabled || !this[managerName]) continue;

      const manager = this[managerName];
      if (typeof manager.handleKnowledgeDecisionReviewHook === 'function') {
        await manager.handleKnowledgeDecisionReviewHook(hookName, payload);
        this.metrics.reviewHookExecutions += 1;
      }
    }
  }

  async #emitEvent(type, payload) {
    const event = Object.freeze({
      eventId: this.idGenerator('review_event'),
      type,
      source: this.configuration.componentName,
      componentInstanceId: this.componentInstanceId,
      payload,
      emittedAt: this.#now()
    });

    if (this.eventBus && typeof this.eventBus.publish === 'function') {
      await this.eventBus.publish(event);
    }

    if (this.monitoringManager && typeof this.monitoringManager.recordEvent === 'function') {
      await this.monitoringManager.recordEvent(event);
    }

    if (this.observabilityManager && typeof this.observabilityManager.observe === 'function') {
      await this.observabilityManager.observe(event);
    }

    this.metrics.reviewEventsEmitted += 1;
    this.#touchMetrics();

    return event;
  }

  #assertReference(ref, name) {
    if (!ref || typeof ref !== 'object') {
      throw new Error(`${name} is required and must be an object reference.`);
    }

    if (!ref.id && !ref.refId && !ref.uri) {
      throw new Error(`${name} must contain at least id, refId or uri.`);
    }
  }

  #snapshotLifecycle() {
    return Object.freeze({
      component: this.configuration.componentName,
      componentInstanceId: this.componentInstanceId,
      lifecycleState: this.lifecycleState,
      recordedAt: this.#now()
    });
  }

  #tenantKey(tenantId, id) {
    return `${tenantId || this.configuration.defaultTenantId}::${id}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #touchMetrics() {
    this.metrics.lastActivityAt = this.#now();
  }

  #recordError() {
    this.metrics.reviewErrors += 1;
    this.#touchMetrics();
  }

  #defaultIdGenerator(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

module.exports = AIKnowledgeDecisionReviewManager;