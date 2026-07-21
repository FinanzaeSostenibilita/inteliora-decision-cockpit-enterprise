/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionResolutionClosureManager.js
 *
 * Technical scope:
 * Immutable, registry-driven, metadata-driven, event-driven technical closure
 * management for verified resolution records.
 */

export default class AIKnowledgeDecisionResolutionClosureManager {
  constructor({
    registry,
    metadataManager,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    monitoringManager,
    observabilityManager,
    lifecycleManager,
    policyManager,
    configuration = {},
    logger = console
  } = {}) {
    if (!registry) throw new Error('AIKnowledgeDecisionResolutionClosureManager requires registry');
    if (!metadataManager) throw new Error('AIKnowledgeDecisionResolutionClosureManager requires metadataManager');

    this.registry = registry;
    this.metadataManager = metadataManager;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.monitoringManager = monitoringManager;
    this.observabilityManager = observabilityManager;
    this.lifecycleManager = lifecycleManager;
    this.policyManager = policyManager;
    this.configuration = Object.freeze({ ...configuration });
    this.logger = logger;

    this.closureRecords = new Map();
    this.closureHistory = new Map();
    this.lockedClosures = new Set();

    Object.freeze(this);
  }

  createClosureRecord({
    closureId,
    tenantId,
    resolutionRecordRef,
    resolutionVerificationRecordRef,
    knownErrorRecordRef = null,
    problemRecordRef = null,
    incidentRecordRef = null,
    alertRecordRef = null,
    notificationRecordRef = null,
    deliveryRecordRef = null,
    distributionRecordRef = null,
    publicationRecordRef = null,
    decisionSupportOutputRef = null,
    context = {},
    profile = {},
    policy = {},
    classification = {},
    ownership = {},
    correlations = [],
    procedures = [],
    criteria = [],
    validations = [],
    evidenceReferences = [],
    closureApprovals = [],
    checkpoints = [],
    outcomes = [],
    summaries = [],
    metadata = {}
  }) {
    this.#assertRequired(closureId, 'closureId');
    this.#assertRequired(tenantId, 'tenantId');
    this.#assertRequired(resolutionRecordRef, 'resolutionRecordRef');
    this.#assertRequired(resolutionVerificationRecordRef, 'resolutionVerificationRecordRef');
    this.#assertNotLocked(closureId);

    const now = new Date().toISOString();

    const record = Object.freeze({
      id: closureId,
      type: 'RESOLUTION_CLOSURE_RECORD',
      tenantId,
      state: 'CLOSURE_CREATED',
      resolutionRecordRef,
      resolutionVerificationRecordRef,
      knownErrorRecordRef,
      problemRecordRef,
      incidentRecordRef,
      alertRecordRef,
      notificationRecordRef,
      deliveryRecordRef,
      distributionRecordRef,
      publicationRecordRef,
      decisionSupportOutputRef,
      context: Object.freeze({ ...context }),
      profile: Object.freeze({ ...profile }),
      policy: Object.freeze({ ...policy }),
      classification: Object.freeze({ ...classification }),
      ownership: Object.freeze({ ...ownership }),
      correlations: Object.freeze([...correlations]),
      procedures: Object.freeze([...procedures]),
      criteria: Object.freeze([...criteria]),
      validations: Object.freeze([...validations]),
      evidenceReferences: Object.freeze([...evidenceReferences]),
      closureApprovals: Object.freeze([...closureApprovals]),
      checkpoints: Object.freeze([...checkpoints]),
      outcomes: Object.freeze([...outcomes]),
      summaries: Object.freeze([...summaries]),
      metrics: Object.freeze({
        criteriaCount: criteria.length,
        validationCount: validations.length,
        evidenceCount: evidenceReferences.length,
        approvalCount: closureApprovals.length,
        checkpointCount: checkpoints.length,
        outcomeCount: outcomes.length
      }),
      metadata: Object.freeze({
        ...metadata,
        version: metadata.version || '1.0.0',
        createdAt: now,
        updatedAt: now,
        immutable: true,
        manager: 'AIKnowledgeDecisionResolutionClosureManager'
      })
    });

    this.closureRecords.set(closureId, record);
    this.#appendHistory(closureId, 'CLOSURE_CREATED', record);
    this.#register(record);
    this.#emit('resolutionClosure.created', record);
    this.#audit('CREATE_RESOLUTION_CLOSURE', record);

    return record;
  }

  advanceClosureState({ closureId, nextState, metadata = {} }) {
    this.#assertRequired(closureId, 'closureId');
    this.#assertRequired(nextState, 'nextState');
    this.#assertNotLocked(closureId);

    const current = this.getClosureRecord(closureId);
    const now = new Date().toISOString();

    const updated = Object.freeze({
      ...current,
      state: nextState,
      metadata: Object.freeze({
        ...current.metadata,
        ...metadata,
        updatedAt: now
      })
    });

    this.closureRecords.set(closureId, updated);
    this.#appendHistory(closureId, `STATE_${nextState}`, updated);
    this.#register(updated);
    this.#emit('resolutionClosure.stateChanged', updated);
    this.#audit('ADVANCE_RESOLUTION_CLOSURE_STATE', updated);

    return updated;
  }

  finalizeClosure({ closureId, finalSummary = {}, finalOutcome = {}, metadata = {} }) {
    this.#assertRequired(closureId, 'closureId');
    this.#assertNotLocked(closureId);

    const current = this.getClosureRecord(closureId);
    const now = new Date().toISOString();

    const finalized = Object.freeze({
      ...current,
      state: 'CLOSURE_FINALIZED',
      summaries: Object.freeze([...current.summaries, Object.freeze({ ...finalSummary, finalizedAt: now })]),
      outcomes: Object.freeze([...current.outcomes, Object.freeze({ ...finalOutcome, finalizedAt: now })]),
      metadata: Object.freeze({
        ...current.metadata,
        ...metadata,
        finalizedAt: now,
        updatedAt: now
      })
    });

    this.closureRecords.set(closureId, finalized);
    this.lockedClosures.add(closureId);

    this.#appendHistory(closureId, 'CLOSURE_FINALIZED', finalized);
    this.#register(finalized);
    this.#emit('resolutionClosure.finalized', finalized);
    this.#audit('FINALIZE_RESOLUTION_CLOSURE', finalized);

    return finalized;
  }

  getClosureRecord(closureId) {
    this.#assertRequired(closureId, 'closureId');

    const record = this.closureRecords.get(closureId);
    if (!record) throw new Error(`Resolution closure record not found: ${closureId}`);

    return record;
  }

  listClosureRecords({ tenantId } = {}) {
    return Object.freeze(
      Array.from(this.closureRecords.values()).filter(record => !tenantId || record.tenantId === tenantId)
    );
  }

  getClosureHistory(closureId) {
    this.#assertRequired(closureId, 'closureId');
    return Object.freeze([...(this.closureHistory.get(closureId) || [])]);
  }

  serializeClosureRecord(closureId) {
    return JSON.stringify(this.getClosureRecord(closureId));
  }

  #appendHistory(closureId, eventType, snapshot) {
    const history = this.closureHistory.get(closureId) || [];

    history.push(Object.freeze({
      eventType,
      timestamp: new Date().toISOString(),
      snapshot
    }));

    this.closureHistory.set(closureId, Object.freeze(history));
  }

  #register(record) {
    this.registry?.register?.({
      id: record.id,
      type: record.type,
      tenantId: record.tenantId,
      payload: record
    });

    this.metadataManager?.attachMetadata?.(record.id, record.metadata);
  }

  #emit(eventName, payload) {
    this.eventBus?.emit?.(eventName, payload);
    this.monitoringManager?.recordEvent?.(eventName, payload);
    this.observabilityManager?.trace?.(eventName, payload);
  }

  #audit(action, payload) {
    this.auditManager?.record?.({ action, payload });
    this.governanceManager?.evaluate?.({ action, payload });
    this.complianceManager?.verify?.({ action, payload });
    this.securityManager?.inspect?.({ action, payload });
    this.privacyManager?.review?.({ action, payload });
  }

  #assertRequired(value, name) {
    if (value === undefined || value === null || value === '') {
      throw new Error(`${name} is required`);
    }
  }

  #assertNotLocked(closureId) {
    if (this.lockedClosures.has(closureId)) {
      throw new Error(`Resolution closure record is finalized and immutable: ${closureId}`);
    }
  }
}