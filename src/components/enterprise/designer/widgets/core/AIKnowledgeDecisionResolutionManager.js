/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionResolutionManager.js
 *
 * Enterprise technical manager for resolution records derived from
 * already registered known error records.
 *
 * No AI, LLM, prompt, RAG, embedding, vector database, NLP,
 * semantic search, primary scoring, ranking, business decision logic,
 * or functional application rules are implemented here.
 */

'use strict';

class AIKnowledgeDecisionResolutionManager {
  constructor({
    registry,
    metadataManager,
    policyManager,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    eventBus,
    metricsManager,
    logger,
    clock,
    idGenerator,
    config = {}
  } = {}) {
    if (!registry) throw new Error('AIKnowledgeDecisionResolutionManager requires registry');

    this.registry = registry;
    this.metadataManager = metadataManager || null;
    this.policyManager = policyManager || null;
    this.auditManager = auditManager || null;
    this.governanceManager = governanceManager || null;
    this.complianceManager = complianceManager || null;
    this.securityManager = securityManager || null;
    this.privacyManager = privacyManager || null;
    this.eventBus = eventBus || null;
    this.metricsManager = metricsManager || null;
    this.logger = logger || console;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || (() => `resolution_${Date.now()}_${Math.random().toString(36).slice(2)}`);

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionResolutionManager',
      componentVersion: '1.0.0',
      immutableRecords: true,
      requireTenantId: true,
      requireKnownErrorReference: true,
      requireProblemReference: false,
      requireOwnership: true,
      enableAuditHooks: true,
      enableGovernanceHooks: true,
      enableComplianceHooks: true,
      enableSecurityHooks: true,
      enablePrivacyHooks: true,
      enableMetrics: true,
      ...config
    });

    this.resolutionStates = Object.freeze({
      DRAFT: 'draft',
      REGISTERED: 'registered',
      ACTION_DEFINED: 'action_defined',
      VALIDATION_PENDING: 'validation_pending',
      VALIDATED: 'validated',
      EFFECTIVENESS_TRACKING: 'effectiveness_tracking',
      EFFECTIVE: 'effective',
      INEFFECTIVE: 'ineffective',
      CLOSED: 'closed',
      REJECTED: 'rejected',
      ARCHIVED: 'archived'
    });

    this.resolutionClassifications = Object.freeze({
      TECHNICAL_FIX: 'technical_fix',
      CONFIGURATION_UPDATE: 'configuration_update',
      OPERATIONAL_REMEDIATION: 'operational_remediation',
      CONTROL_ADJUSTMENT: 'control_adjustment',
      PROCESS_TECHNICAL_ALIGNMENT: 'process_technical_alignment',
      INFRASTRUCTURE_REMEDIATION: 'infrastructure_remediation',
      SECURITY_REMEDIATION: 'security_remediation',
      PRIVACY_REMEDIATION: 'privacy_remediation',
      COMPLIANCE_REMEDIATION: 'compliance_remediation',
      GOVERNANCE_REMEDIATION: 'governance_remediation',
      OTHER_TECHNICAL: 'other_technical'
    });

    Object.freeze(this);
  }

  createResolutionRecord(input = {}) {
    this.#assertTenant(input.tenantId);
    this.#assertKnownErrorReference(input.references);

    const timestamp = this.clock.now();

    const record = this.#deepFreeze({
      id: input.id || this.idGenerator(),
      tenantId: input.tenantId,
      type: 'decision_resolution_record',
      version: 1,
      state: input.state || this.resolutionStates.REGISTERED,
      classification: input.classification || this.resolutionClassifications.OTHER_TECHNICAL,

      context: this.#normalizeContext(input.context),
      profile: this.#normalizeProfile(input.profile),
      policy: this.#normalizePolicy(input.policy),
      ownership: this.#normalizeOwnership(input.ownership),
      metadata: this.#normalizeMetadata(input.metadata, timestamp),

      references: this.#normalizeReferences(input.references),
      correlations: this.#normalizeCorrelations(input.correlations),
      actions: this.#normalizeActions(input.actions),
      validation: this.#normalizeValidation(input.validation),
      effectiveness: this.#normalizeEffectiveness(input.effectiveness),

      lifecycle: this.#createLifecycle(timestamp, input.actor),
      history: [
        this.#createHistoryEntry({
          action: 'resolution_record_created',
          state: input.state || this.resolutionStates.REGISTERED,
          actor: input.actor,
          timestamp
        })
      ],

      events: [],
      metrics: this.#normalizeMetrics(input.metrics),

      audit: this.#createHookEnvelope('audit', timestamp),
      governance: this.#createHookEnvelope('governance', timestamp),
      compliance: this.#createHookEnvelope('compliance', timestamp),
      security: this.#createHookEnvelope('security', timestamp),
      privacy: this.#createHookEnvelope('privacy', timestamp)
    });

    this.#runCreateHooks(record);
    this.#register(record);
    this.#emit('resolution.record.created', record);
    this.#incrementMetric('resolution_records_created_total', record);

    return record;
  }

  defineResolutionActions(record, actions = [], actor = null) {
    this.#assertRecord(record);
    this.#assertNotClosed(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.ACTION_DEFINED,
      actor,
      timestamp,
      changes: {
        actions: this.#normalizeActions(actions)
      },
      eventType: 'resolution.actions.defined',
      historyAction: 'resolution_actions_defined'
    });
  }

  markValidationPending(record, validation = {}, actor = null) {
    this.#assertRecord(record);
    this.#assertNotClosed(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.VALIDATION_PENDING,
      actor,
      timestamp,
      changes: {
        validation: {
          ...record.validation,
          ...this.#normalizeValidation(validation),
          requestedAt: timestamp
        }
      },
      eventType: 'resolution.validation.pending',
      historyAction: 'resolution_validation_pending'
    });
  }

  validateResolution(record, validation = {}, actor = null) {
    this.#assertRecord(record);
    this.#assertNotClosed(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.VALIDATED,
      actor,
      timestamp,
      changes: {
        validation: {
          ...record.validation,
          ...this.#normalizeValidation(validation),
          validated: true,
          validatedAt: timestamp,
          validatedBy: actor || null
        }
      },
      eventType: 'resolution.validated',
      historyAction: 'resolution_validated'
    });
  }

  startEffectivenessTracking(record, effectiveness = {}, actor = null) {
    this.#assertRecord(record);
    this.#assertNotClosed(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.EFFECTIVENESS_TRACKING,
      actor,
      timestamp,
      changes: {
        effectiveness: {
          ...record.effectiveness,
          ...this.#normalizeEffectiveness(effectiveness),
          trackingStartedAt: timestamp
        }
      },
      eventType: 'resolution.effectiveness.tracking.started',
      historyAction: 'resolution_effectiveness_tracking_started'
    });
  }

  markEffective(record, effectiveness = {}, actor = null) {
    this.#assertRecord(record);
    this.#assertNotClosed(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.EFFECTIVE,
      actor,
      timestamp,
      changes: {
        effectiveness: {
          ...record.effectiveness,
          ...this.#normalizeEffectiveness(effectiveness),
          effective: true,
          assessedAt: timestamp,
          assessedBy: actor || null
        }
      },
      eventType: 'resolution.effective',
      historyAction: 'resolution_marked_effective'
    });
  }

  markIneffective(record, effectiveness = {}, actor = null) {
    this.#assertRecord(record);
    this.#assertNotClosed(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.INEFFECTIVE,
      actor,
      timestamp,
      changes: {
        effectiveness: {
          ...record.effectiveness,
          ...this.#normalizeEffectiveness(effectiveness),
          effective: false,
          assessedAt: timestamp,
          assessedBy: actor || null
        }
      },
      eventType: 'resolution.ineffective',
      historyAction: 'resolution_marked_ineffective'
    });
  }

  closeResolution(record, closure = {}, actor = null) {
    this.#assertRecord(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.CLOSED,
      actor,
      timestamp,
      changes: {
        closure: this.#deepFreeze({
          closedAt: timestamp,
          closedBy: actor || null,
          reason: closure.reason || null,
          notes: closure.notes || null,
          metadata: closure.metadata || {}
        }),
        lifecycle: {
          ...record.lifecycle,
          closedAt: timestamp,
          closedBy: actor || null
        }
      },
      eventType: 'resolution.closed',
      historyAction: 'resolution_closed'
    });
  }

  archiveResolution(record, actor = null) {
    this.#assertRecord(record);

    const timestamp = this.clock.now();

    return this.#transition(record, {
      state: this.resolutionStates.ARCHIVED,
      actor,
      timestamp,
      changes: {
        lifecycle: {
          ...record.lifecycle,
          archivedAt: timestamp,
          archivedBy: actor || null
        }
      },
      eventType: 'resolution.archived',
      historyAction: 'resolution_archived'
    });
  }

  getResolutionRecord(id, tenantId) {
    if (!id) throw new Error('Resolution id is required');
    this.#assertTenant(tenantId);

    const record = this.registry.get?.(this.#registryKey(id, tenantId));
    this.#emit('resolution.record.read', { id, tenantId });
    this.#incrementMetric('resolution_records_read_total', { tenantId });

    return record || null;
  }

  listResolutionRecords({ tenantId, state, classification, knownErrorRecordId } = {}) {
    this.#assertTenant(tenantId);

    const records = this.registry.list?.({
      type: 'decision_resolution_record',
      tenantId
    }) || [];

    return records.filter((record) => {
      if (state && record.state !== state) return false;
      if (classification && record.classification !== classification) return false;
      if (knownErrorRecordId && record.references?.knownErrorRecordId !== knownErrorRecordId) return false;
      return true;
    });
  }

  serialize(record) {
    this.#assertRecord(record);
    return JSON.stringify(record);
  }

  deserialize(serialized) {
    if (!serialized) throw new Error('Serialized resolution record is required');
    const parsed = JSON.parse(serialized);
    this.#assertRecord(parsed);
    return this.#deepFreeze(parsed);
  }

  #transition(record, { state, actor, timestamp, changes, eventType, historyAction }) {
    const nextVersion = record.version + 1;

    const event = this.#deepFreeze({
      id: this.idGenerator(),
      type: eventType,
      tenantId: record.tenantId,
      resolutionRecordId: record.id,
      state,
      actor: actor || null,
      timestamp
    });

    const updated = this.#deepFreeze({
      ...record,
      ...changes,
      state,
      version: nextVersion,
      lifecycle: {
        ...record.lifecycle,
        updatedAt: timestamp,
        updatedBy: actor || null
      },
      history: [
        ...record.history,
        this.#createHistoryEntry({
          action: historyAction,
          state,
          actor,
          timestamp
        })
      ],
      events: [
        ...record.events,
        event
      ]
    });

    this.#runUpdateHooks(updated, record);
    this.#register(updated);
    this.#emit(eventType, updated);
    this.#incrementMetric(`${eventType.replaceAll('.', '_')}_total`, updated);

    return updated;
  }

  #register(record) {
    const key = this.#registryKey(record.id, record.tenantId);

    if (this.registry.set) {
      this.registry.set(key, record);
      return;
    }

    if (this.registry.register) {
      this.registry.register(key, record);
      return;
    }

    throw new Error('Registry must expose set or register method');
  }

  #registryKey(id, tenantId) {
    return `ai.knowledge.decision.resolution.${tenantId}.${id}`;
  }

  #assertTenant(tenantId) {
    if (this.config.requireTenantId && !tenantId) {
      throw new Error('tenantId is required');
    }
  }

  #assertKnownErrorReference(references = {}) {
    if (this.config.requireKnownErrorReference && !references.knownErrorRecordId) {
      throw new Error('knownErrorRecordId reference is required');
    }
  }

  #assertRecord(record) {
    if (!record || record.type !== 'decision_resolution_record') {
      throw new Error('Invalid resolution record');
    }
  }

  #assertNotClosed(record) {
    if ([this.resolutionStates.CLOSED, this.resolutionStates.ARCHIVED].includes(record.state)) {
      throw new Error(`Resolution record ${record.id} is already ${record.state}`);
    }
  }

  #normalizeContext(context = {}) {
    return this.#deepFreeze({
      environment: context.environment || null,
      source: context.source || null,
      scope: context.scope || null,
      tenantScope: context.tenantScope || null,
      technicalContext: context.technicalContext || {},
      tags: Array.isArray(context.tags) ? [...context.tags] : []
    });
  }

  #normalizeProfile(profile = {}) {
    return this.#deepFreeze({
      name: profile.name || 'default_resolution_profile',
      category: profile.category || 'technical_resolution',
      priority: profile.priority || 'normal',
      technicalOwnerGroup: profile.technicalOwnerGroup || null,
      attributes: profile.attributes || {}
    });
  }

  #normalizePolicy(policy = {}) {
    return this.#deepFreeze({
      policyId: policy.policyId || null,
      policyVersion: policy.policyVersion || null,
      retentionClass: policy.retentionClass || null,
      validationRequired: policy.validationRequired !== false,
      effectivenessTrackingRequired: policy.effectivenessTrackingRequired !== false,
      closureRequired: policy.closureRequired !== false,
      attributes: policy.attributes || {}
    });
  }

  #normalizeOwnership(ownership = {}) {
    if (this.config.requireOwnership && !ownership.owner) {
      throw new Error('Resolution technical owner is required');
    }

    return this.#deepFreeze({
      owner: ownership.owner || null,
      ownerGroup: ownership.ownerGroup || null,
      accountableUnit: ownership.accountableUnit || null,
      escalationOwner: ownership.escalationOwner || null,
      assignmentDate: ownership.assignmentDate || this.clock.now()
    });
  }

  #normalizeMetadata(metadata = {}, timestamp) {
    return this.#deepFreeze({
      createdAt: metadata.createdAt || timestamp,
      updatedAt: metadata.updatedAt || timestamp,
      sourceSystem: metadata.sourceSystem || 'AIKnowledgeDecisionResolutionManager',
      schemaVersion: metadata.schemaVersion || '1.0.0',
      labels: Array.isArray(metadata.labels) ? [...metadata.labels] : [],
      attributes: metadata.attributes || {}
    });
  }

  #normalizeReferences(references = {}) {
    return this.#deepFreeze({
      knownErrorRecordId: references.knownErrorRecordId || null,
      problemRecordId: references.problemRecordId || null,
      incidentRecordIds: Array.isArray(references.incidentRecordIds) ? [...references.incidentRecordIds] : [],
      alertRecordIds: Array.isArray(references.alertRecordIds) ? [...references.alertRecordIds] : [],
      notificationRecordIds: Array.isArray(references.notificationRecordIds) ? [...references.notificationRecordIds] : [],
      deliveryRecordIds: Array.isArray(references.deliveryRecordIds) ? [...references.deliveryRecordIds] : [],
      distributionRecordIds: Array.isArray(references.distributionRecordIds) ? [...references.distributionRecordIds] : [],
      publicationRecordIds: Array.isArray(references.publicationRecordIds) ? [...references.publicationRecordIds] : [],
      decisionSupportOutputIds: Array.isArray(references.decisionSupportOutputIds) ? [...references.decisionSupportOutputIds] : []
    });
  }

  #normalizeCorrelations(correlations = {}) {
    return this.#deepFreeze({
      correlationId: correlations.correlationId || null,
      causalityGroupId: correlations.causalityGroupId || null,
      relatedResolutionRecordIds: Array.isArray(correlations.relatedResolutionRecordIds)
        ? [...correlations.relatedResolutionRecordIds]
        : [],
      technicalLinks: Array.isArray(correlations.technicalLinks) ? [...correlations.technicalLinks] : []
    });
  }

  #normalizeActions(actions = []) {
    const list = Array.isArray(actions) ? actions : [];

    return this.#deepFreeze(list.map((action, index) => ({
      id: action.id || `resolution_action_${index + 1}`,
      type: action.type || 'technical_action',
      description: action.description || null,
      owner: action.owner || null,
      state: action.state || 'defined',
      plannedAt: action.plannedAt || null,
      executedAt: action.executedAt || null,
      evidenceReferenceIds: Array.isArray(action.evidenceReferenceIds) ? [...action.evidenceReferenceIds] : [],
      metadata: action.metadata || {}
    })));
  }

  #normalizeValidation(validation = {}) {
    return this.#deepFreeze({
      validated: validation.validated || false,
      validationType: validation.validationType || 'non_functional_technical_validation',
      validator: validation.validator || null,
      validationReferenceIds: Array.isArray(validation.validationReferenceIds)
        ? [...validation.validationReferenceIds]
        : [],
      result: validation.result || null,
      notes: validation.notes || null,
      metadata: validation.metadata || {}
    });
  }

  #normalizeEffectiveness(effectiveness = {}) {
    return this.#deepFreeze({
      effective: effectiveness.effective ?? null,
      trackingWindow: effectiveness.trackingWindow || null,
      indicators: Array.isArray(effectiveness.indicators) ? [...effectiveness.indicators] : [],
      evidenceReferenceIds: Array.isArray(effectiveness.evidenceReferenceIds)
        ? [...effectiveness.evidenceReferenceIds]
        : [],
      result: effectiveness.result || null,
      notes: effectiveness.notes || null,
      metadata: effectiveness.metadata || {}
    });
  }

  #normalizeMetrics(metrics = {}) {
    return this.#deepFreeze({
      actionCount: metrics.actionCount || 0,
      validationCount: metrics.validationCount || 0,
      effectivenessAssessmentCount: metrics.effectivenessAssessmentCount || 0,
      closureCount: metrics.closureCount || 0,
      custom: metrics.custom || {}
    });
  }

  #createLifecycle(timestamp, actor) {
    return this.#deepFreeze({
      createdAt: timestamp,
      createdBy: actor || null,
      updatedAt: timestamp,
      updatedBy: actor || null,
      closedAt: null,
      closedBy: null,
      archivedAt: null,
      archivedBy: null
    });
  }

  #createHistoryEntry({ action, state, actor, timestamp }) {
    return this.#deepFreeze({
      id: this.idGenerator(),
      action,
      state,
      actor: actor || null,
      timestamp
    });
  }

  #createHookEnvelope(type, timestamp) {
    return this.#deepFreeze({
      type,
      enabled: Boolean(this.config[`enable${type[0].toUpperCase()}${type.slice(1)}Hooks`]),
      checkedAt: timestamp,
      status: 'pending',
      references: []
    });
  }

  #runCreateHooks(record) {
    this.securityManager?.checkCreate?.(record);
    this.privacyManager?.checkCreate?.(record);
    this.policyManager?.evaluateCreate?.(record);
    this.governanceManager?.evaluateCreate?.(record);
    this.complianceManager?.evaluateCreate?.(record);
    this.auditManager?.recordCreate?.(record);
  }

  #runUpdateHooks(nextRecord, previousRecord) {
    this.securityManager?.checkUpdate?.(nextRecord, previousRecord);
    this.privacyManager?.checkUpdate?.(nextRecord, previousRecord);
    this.policyManager?.evaluateUpdate?.(nextRecord, previousRecord);
    this.governanceManager?.evaluateUpdate?.(nextRecord, previousRecord);
    this.complianceManager?.evaluateUpdate?.(nextRecord, previousRecord);
    this.auditManager?.recordUpdate?.(nextRecord, previousRecord);
  }

  #emit(type, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(type, this.#deepFreeze({
        type,
        component: this.config.componentName,
        timestamp: this.clock.now(),
        payload
      }));
    }
  }

  #incrementMetric(name, record) {
    if (this.config.enableMetrics && this.metricsManager?.increment) {
      this.metricsManager.increment(name, {
        component: this.config.componentName,
        tenantId: record?.tenantId || null
      });
    }
  }

  #deepFreeze(value) {
    if (!value || typeof value !== 'object') return value;

    Object.getOwnPropertyNames(value).forEach((property) => {
      const nested = value[property];
      if (nested && typeof nested === 'object' && !Object.isFrozen(nested)) {
        this.#deepFreeze(nested);
      }
    });

    return Object.freeze(value);
  }
}

module.exports = AIKnowledgeDecisionResolutionManager;