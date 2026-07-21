/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AIKnowledgeDecisionPublicationManager
 *
 * Enterprise technical manager for publication lifecycle of already generated,
 * traced, explained, feedbacked, reviewed and approved decision-support outputs.
 *
 * No AI, no LLM, no prompt, no RAG, no embeddings, no NLP, no semantic search,
 * no primary scoring, no ranking, no primary selection, no schema validation,
 * no data mapping, no data transformation, no substantive decision logic,
 * no modification of decision outputs and no business logic.
 */

export class AIKnowledgeDecisionPublicationManager {
  constructor({
    registry,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    metricsCollector,
    logger,
    clock,
    idGenerator,
    config = {}
  } = {}) {
    this.registry = registry || null;
    this.eventBus = eventBus || null;
    this.auditHook = auditHook || null;
    this.governanceHook = governanceHook || null;
    this.complianceHook = complianceHook || null;
    this.securityHook = securityHook || null;
    this.privacyHook = privacyHook || null;
    this.metricsCollector = metricsCollector || null;
    this.logger = logger || console;
    this.clock = clock || { now: () => new Date() };
    this.idGenerator = idGenerator || (() => cryptoLikeId());

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionPublicationManager',
      componentVersion: '1.0.0',
      defaultTenantId: 'default',
      immutableDecisionOutputs: true,
      requireApprovalReference: true,
      requirePublicationProfile: true,
      requirePublicationPolicy: true,
      allowRepublish: false,
      ...config
    });

    this.publicationRecords = new Map();
    this.publicationProfiles = new Map();
    this.publicationPolicies = new Map();
    this.publicationChannels = new Map();
    this.publicationHistory = new Map();
    this.publicationMetrics = new Map();

    this.locks = new Map();

    this.publicationStates = Object.freeze({
      CREATED: 'CREATED',
      POLICY_CHECKED: 'POLICY_CHECKED',
      READY_FOR_PUBLICATION: 'READY_FOR_PUBLICATION',
      PUBLISHED: 'PUBLISHED',
      FAILED: 'FAILED',
      REVOKED: 'REVOKED',
      ARCHIVED: 'ARCHIVED'
    });
  }

  async registerPublicationProfile(profile) {
    const normalized = this.#normalizeProfile(profile);
    this.publicationProfiles.set(normalized.profileId, Object.freeze(normalized));

    await this.#emit('publication.profile.registered', normalized);
    return normalized;
  }

  async registerPublicationPolicy(policy) {
    const normalized = this.#normalizePolicy(policy);
    this.publicationPolicies.set(normalized.policyId, Object.freeze(normalized));

    await this.#emit('publication.policy.registered', normalized);
    return normalized;
  }

  async registerPublicationChannel(channel) {
    const normalized = this.#normalizeChannel(channel);
    this.publicationChannels.set(normalized.channelId, Object.freeze(normalized));

    await this.#emit('publication.channel.registered', normalized);
    return normalized;
  }

  async createPublicationRecord(context) {
    return this.#withTenantLock(context?.tenantId, async () => {
      const publicationContext = this.#normalizeContext(context);
      await this.#runSecurityHook('beforeCreatePublication', publicationContext);
      await this.#runPrivacyHook('beforeCreatePublication', publicationContext);
      await this.#runGovernanceHook('beforeCreatePublication', publicationContext);
      await this.#runComplianceHook('beforeCreatePublication', publicationContext);

      const profile = this.#getProfile(publicationContext.profileId);
      const policy = this.#getPolicy(publicationContext.policyId);
      const channel = this.#getChannel(publicationContext.channelId);

      const now = this.#now();

      const record = Object.freeze({
        publicationId: this.idGenerator('publication'),
        tenantId: publicationContext.tenantId,
        state: this.publicationStates.CREATED,
        version: 1,
        profileId: profile.profileId,
        policyId: policy.policyId,
        channelId: channel.channelId,
        references: Object.freeze({
          knowledgeObjectIds: [...publicationContext.references.knowledgeObjectIds],
          decisionSupportOutputIds: [...publicationContext.references.decisionSupportOutputIds],
          traceRecordIds: [...publicationContext.references.traceRecordIds],
          explainabilityRecordIds: [...publicationContext.references.explainabilityRecordIds],
          feedbackRecordIds: [...publicationContext.references.feedbackRecordIds],
          reviewRecordIds: [...publicationContext.references.reviewRecordIds],
          approvalRecordIds: [...publicationContext.references.approvalRecordIds]
        }),
        metadata: Object.freeze({
          ...publicationContext.metadata,
          createdAt: now,
          updatedAt: now,
          componentName: this.config.componentName,
          componentVersion: this.config.componentVersion
        }),
        publication: Object.freeze({
          technicalChannel: channel.type,
          target: channel.target,
          format: publicationContext.format,
          deliveryMode: publicationContext.deliveryMode,
          immutableOutputReferenceOnly: true
        }),
        history: Object.freeze([
          this.#historyEntry('CREATED', 'Publication record created', now)
        ])
      });

      this.publicationRecords.set(record.publicationId, record);
      this.#appendHistory(record.publicationId, record.history[0]);
      this.#incrementMetric(record.tenantId, 'publication.records.created');

      await this.#audit('publication.record.created', record);
      await this.#emit('publication.record.created', record);

      return record;
    });
  }

  async checkPublicationPolicy(publicationId, metadata = {}) {
    return this.#withRecordLock(publicationId, async () => {
      const record = this.#getRecord(publicationId);
      this.#assertState(record, [this.publicationStates.CREATED]);

      const policy = this.#getPolicy(record.policyId);
      const result = this.#evaluateTechnicalPolicy(record, policy, metadata);

      const nextState = result.allowed
        ? this.publicationStates.POLICY_CHECKED
        : this.publicationStates.FAILED;

      const updated = this.#transition(record, nextState, {
        policyCheck: result,
        metadata
      });

      this.publicationRecords.set(publicationId, updated);
      this.#incrementMetric(record.tenantId, result.allowed
        ? 'publication.policy.allowed'
        : 'publication.policy.denied'
      );

      await this.#audit('publication.policy.checked', updated);
      await this.#emit('publication.policy.checked', updated);

      return updated;
    });
  }

  async markReadyForPublication(publicationId, metadata = {}) {
    return this.#withRecordLock(publicationId, async () => {
      const record = this.#getRecord(publicationId);
      this.#assertState(record, [this.publicationStates.POLICY_CHECKED]);

      await this.#runGovernanceHook('beforeReadyForPublication', record);
      await this.#runComplianceHook('beforeReadyForPublication', record);
      await this.#runSecurityHook('beforeReadyForPublication', record);
      await this.#runPrivacyHook('beforeReadyForPublication', record);

      const updated = this.#transition(record, this.publicationStates.READY_FOR_PUBLICATION, {
        metadata
      });

      this.publicationRecords.set(publicationId, updated);
      this.#incrementMetric(record.tenantId, 'publication.records.ready');

      await this.#audit('publication.record.ready', updated);
      await this.#emit('publication.record.ready', updated);

      return updated;
    });
  }

  async publish(publicationId, metadata = {}) {
    return this.#withRecordLock(publicationId, async () => {
      const record = this.#getRecord(publicationId);
      this.#assertState(record, [this.publicationStates.READY_FOR_PUBLICATION]);

      await this.#runGovernanceHook('beforePublish', record);
      await this.#runComplianceHook('beforePublish', record);
      await this.#runSecurityHook('beforePublish', record);
      await this.#runPrivacyHook('beforePublish', record);

      const channel = this.#getChannel(record.channelId);

      const publicationReceipt = Object.freeze({
        receiptId: this.idGenerator('publication-receipt'),
        publicationId,
        tenantId: record.tenantId,
        channelId: channel.channelId,
        channelType: channel.type,
        target: channel.target,
        publishedAt: this.#now(),
        metadata: Object.freeze({ ...metadata })
      });

      const updated = this.#transition(record, this.publicationStates.PUBLISHED, {
        publicationReceipt
      });

      this.publicationRecords.set(publicationId, updated);
      this.#incrementMetric(record.tenantId, 'publication.records.published');

      await this.#audit('publication.record.published', updated);
      await this.#emit('publication.record.published', updated);

      return updated;
    });
  }

  async revokePublication(publicationId, reason, metadata = {}) {
    return this.#withRecordLock(publicationId, async () => {
      const record = this.#getRecord(publicationId);
      this.#assertState(record, [this.publicationStates.PUBLISHED]);

      await this.#runGovernanceHook('beforeRevokePublication', record);
      await this.#runComplianceHook('beforeRevokePublication', record);

      const updated = this.#transition(record, this.publicationStates.REVOKED, {
        reason: reason || 'Technical revocation',
        metadata
      });

      this.publicationRecords.set(publicationId, updated);
      this.#incrementMetric(record.tenantId, 'publication.records.revoked');

      await this.#audit('publication.record.revoked', updated);
      await this.#emit('publication.record.revoked', updated);

      return updated;
    });
  }

  async archivePublication(publicationId, metadata = {}) {
    return this.#withRecordLock(publicationId, async () => {
      const record = this.#getRecord(publicationId);
      this.#assertState(record, [
        this.publicationStates.PUBLISHED,
        this.publicationStates.REVOKED,
        this.publicationStates.FAILED
      ]);

      const updated = this.#transition(record, this.publicationStates.ARCHIVED, {
        metadata
      });

      this.publicationRecords.set(publicationId, updated);
      this.#incrementMetric(record.tenantId, 'publication.records.archived');

      await this.#audit('publication.record.archived', updated);
      await this.#emit('publication.record.archived', updated);

      return updated;
    });
  }

  getPublicationRecord(publicationId) {
    return this.#getRecord(publicationId);
  }

  listPublicationRecords({ tenantId, state, channelId, profileId, policyId } = {}) {
    return [...this.publicationRecords.values()].filter((record) => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (state && record.state !== state) return false;
      if (channelId && record.channelId !== channelId) return false;
      if (profileId && record.profileId !== profileId) return false;
      if (policyId && record.policyId !== policyId) return false;
      return true;
    });
  }

  getPublicationHistory(publicationId) {
    return [...(this.publicationHistory.get(publicationId) || [])];
  }

  getPublicationMetrics(tenantId = this.config.defaultTenantId) {
    return Object.freeze({
      tenantId,
      ...(this.publicationMetrics.get(tenantId) || {})
    });
  }

  serialize() {
    return JSON.stringify({
      config: this.config,
      publicationRecords: [...this.publicationRecords.entries()],
      publicationProfiles: [...this.publicationProfiles.entries()],
      publicationPolicies: [...this.publicationPolicies.entries()],
      publicationChannels: [...this.publicationChannels.entries()],
      publicationHistory: [...this.publicationHistory.entries()],
      publicationMetrics: [...this.publicationMetrics.entries()]
    });
  }

  static deserialize(payload, dependencies = {}) {
    const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
    const manager = new AIKnowledgeDecisionPublicationManager({
      ...dependencies,
      config: data.config
    });

    manager.publicationRecords = new Map(data.publicationRecords || []);
    manager.publicationProfiles = new Map(data.publicationProfiles || []);
    manager.publicationPolicies = new Map(data.publicationPolicies || []);
    manager.publicationChannels = new Map(data.publicationChannels || []);
    manager.publicationHistory = new Map(data.publicationHistory || []);
    manager.publicationMetrics = new Map(data.publicationMetrics || []);

    return manager;
  }

  #normalizeContext(context = {}) {
    if (!context.profileId && this.config.requirePublicationProfile) {
      throw new Error('Publication profile reference is required.');
    }

    if (!context.policyId && this.config.requirePublicationPolicy) {
      throw new Error('Publication policy reference is required.');
    }

    if (!context.channelId) {
      throw new Error('Publication channel reference is required.');
    }

    const references = context.references || {};

    if (
      this.config.requireApprovalReference &&
      (!Array.isArray(references.approvalRecordIds) || references.approvalRecordIds.length === 0)
    ) {
      throw new Error('At least one approval record reference is required.');
    }

    return Object.freeze({
      tenantId: context.tenantId || this.config.defaultTenantId,
      profileId: context.profileId,
      policyId: context.policyId,
      channelId: context.channelId,
      format: context.format || 'REFERENCE_ONLY',
      deliveryMode: context.deliveryMode || 'TECHNICAL_PUBLICATION',
      references: Object.freeze({
        knowledgeObjectIds: safeArray(references.knowledgeObjectIds),
        decisionSupportOutputIds: safeArray(references.decisionSupportOutputIds),
        traceRecordIds: safeArray(references.traceRecordIds),
        explainabilityRecordIds: safeArray(references.explainabilityRecordIds),
        feedbackRecordIds: safeArray(references.feedbackRecordIds),
        reviewRecordIds: safeArray(references.reviewRecordIds),
        approvalRecordIds: safeArray(references.approvalRecordIds)
      }),
      metadata: Object.freeze({ ...(context.metadata || {}) })
    });
  }

  #normalizeProfile(profile = {}) {
    if (!profile.profileId) throw new Error('profileId is required.');

    return {
      profileId: profile.profileId,
      tenantId: profile.tenantId || this.config.defaultTenantId,
      name: profile.name || profile.profileId,
      description: profile.description || '',
      enabled: profile.enabled !== false,
      metadata: Object.freeze({ ...(profile.metadata || {}) }),
      version: profile.version || 1
    };
  }

  #normalizePolicy(policy = {}) {
    if (!policy.policyId) throw new Error('policyId is required.');

    return {
      policyId: policy.policyId,
      tenantId: policy.tenantId || this.config.defaultTenantId,
      name: policy.name || policy.policyId,
      enabled: policy.enabled !== false,
      allowedStates: safeArray(policy.allowedStates),
      requiredReferences: safeArray(policy.requiredReferences),
      metadata: Object.freeze({ ...(policy.metadata || {}) }),
      version: policy.version || 1
    };
  }

  #normalizeChannel(channel = {}) {
    if (!channel.channelId) throw new Error('channelId is required.');

    return {
      channelId: channel.channelId,
      tenantId: channel.tenantId || this.config.defaultTenantId,
      type: channel.type || 'TECHNICAL_CHANNEL',
      target: channel.target || 'INTERNAL_REFERENCE',
      enabled: channel.enabled !== false,
      metadata: Object.freeze({ ...(channel.metadata || {}) }),
      version: channel.version || 1
    };
  }

  #evaluateTechnicalPolicy(record, policy, metadata) {
    if (!policy.enabled) {
      return Object.freeze({
        allowed: false,
        reason: 'Publication policy is disabled.',
        metadata
      });
    }

    for (const refName of policy.requiredReferences || []) {
      const value = record.references?.[refName];
      if (!Array.isArray(value) || value.length === 0) {
        return Object.freeze({
          allowed: false,
          reason: `Missing required technical reference: ${refName}`,
          metadata
        });
      }
    }

    return Object.freeze({
      allowed: true,
      reason: 'Technical publication policy satisfied.',
      metadata
    });
  }

  #transition(record, nextState, details = {}) {
    const now = this.#now();
    const historyEntry = this.#historyEntry(nextState, `State changed to ${nextState}`, now, details);

    const updatedHistory = Object.freeze([
      ...(record.history || []),
      historyEntry
    ]);

    this.#appendHistory(record.publicationId, historyEntry);

    return Object.freeze({
      ...record,
      state: nextState,
      version: record.version + 1,
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: now
      }),
      lifecycle: Object.freeze({
        previousState: record.state,
        currentState: nextState,
        transitionedAt: now
      }),
      history: updatedHistory
    });
  }

  #historyEntry(type, message, timestamp, details = {}) {
    return Object.freeze({
      historyId: this.idGenerator('publication-history'),
      type,
      message,
      timestamp,
      details: Object.freeze({ ...details })
    });
  }

  #appendHistory(publicationId, entry) {
    const current = this.publicationHistory.get(publicationId) || [];
    this.publicationHistory.set(publicationId, Object.freeze([...current, entry]));
  }

  #getRecord(publicationId) {
    const record = this.publicationRecords.get(publicationId);
    if (!record) throw new Error(`Publication record not found: ${publicationId}`);
    return record;
  }

  #getProfile(profileId) {
    const profile = this.publicationProfiles.get(profileId);
    if (!profile) throw new Error(`Publication profile not found: ${profileId}`);
    if (!profile.enabled) throw new Error(`Publication profile is disabled: ${profileId}`);
    return profile;
  }

  #getPolicy(policyId) {
    const policy = this.publicationPolicies.get(policyId);
    if (!policy) throw new Error(`Publication policy not found: ${policyId}`);
    return policy;
  }

  #getChannel(channelId) {
    const channel = this.publicationChannels.get(channelId);
    if (!channel) throw new Error(`Publication channel not found: ${channelId}`);
    if (!channel.enabled) throw new Error(`Publication channel is disabled: ${channelId}`);
    return channel;
  }

  #assertState(record, allowedStates) {
    if (!allowedStates.includes(record.state)) {
      throw new Error(
        `Invalid publication state transition from ${record.state}. Allowed: ${allowedStates.join(', ')}`
      );
    }
  }

  async #withTenantLock(tenantId, operation) {
    return this.#withLock(`tenant:${tenantId || this.config.defaultTenantId}`, operation);
  }

  async #withRecordLock(publicationId, operation) {
    return this.#withLock(`publication:${publicationId}`, operation);
  }

  async #withLock(key, operation) {
    const previous = this.locks.get(key) || Promise.resolve();

    let release;
    const current = new Promise((resolve) => {
      release = resolve;
    });

    this.locks.set(key, previous.then(() => current));

    await previous;

    try {
      return await operation();
    } finally {
      release();
      if (this.locks.get(key) === current) {
        this.locks.delete(key);
      }
    }
  }

  async #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      await this.eventBus.emit(eventName, payload);
    }
  }

  async #audit(eventName, payload) {
    if (this.auditHook?.record) {
      await this.auditHook.record(eventName, payload);
    }
  }

  async #runGovernanceHook(action, payload) {
    if (this.governanceHook?.execute) {
      await this.governanceHook.execute(action, payload);
    }
  }

  async #runComplianceHook(action, payload) {
    if (this.complianceHook?.execute) {
      await this.complianceHook.execute(action, payload);
    }
  }

  async #runSecurityHook(action, payload) {
    if (this.securityHook?.execute) {
      await this.securityHook.execute(action, payload);
    }
  }

  async #runPrivacyHook(action, payload) {
    if (this.privacyHook?.execute) {
      await this.privacyHook.execute(action, payload);
    }
  }

  #incrementMetric(tenantId, metricName) {
    const key = tenantId || this.config.defaultTenantId;
    const current = this.publicationMetrics.get(key) || {};
    const next = {
      ...current,
      [metricName]: (current[metricName] || 0) + 1
    };

    this.publicationMetrics.set(key, Object.freeze(next));

    if (this.metricsCollector?.increment) {
      this.metricsCollector.increment(metricName, {
        tenantId: key,
        component: this.config.componentName
      });
    }
  }

  #now() {
    return this.clock.now().toISOString();
  }
}

function safeArray(value) {
  return Array.isArray(value) ? [...value] : [];
}

function cryptoLikeId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export default AIKnowledgeDecisionPublicationManager;