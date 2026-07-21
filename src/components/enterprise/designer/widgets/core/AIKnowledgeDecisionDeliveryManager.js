/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionDeliveryManager.js
 *
 * Enterprise manager dedicated exclusively to the controlled technical delivery
 * of decision support outputs already distributed by AIKnowledgeDecisionDistributionManager.
 *
 * No AI, no LLM, no Prompt, no RAG, no embeddings, no NLP, no semantic search.
 * No business logic, no primary scoring, no ranking, no selection, no mapping,
 * no data transformation, no approval, no publication, no primary distribution.
 */

export class AIKnowledgeDecisionDeliveryManager {
  constructor({
    registry,
    metadataManager,
    policyManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    auditManager,
    monitoringManager,
    observabilityManager,
    lifecycleManager,
    versionManager,
    eventBus,
    logger,
    clock,
    idGenerator,
    config = {}
  } = {}) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.policyManager = policyManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.auditManager = auditManager;
    this.monitoringManager = monitoringManager;
    this.observabilityManager = observabilityManager;
    this.lifecycleManager = lifecycleManager;
    this.versionManager = versionManager;
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || (() => `delivery_${crypto.randomUUID()}`);

    this.config = Object.freeze({
      managerName: 'AIKnowledgeDecisionDeliveryManager',
      layer: 'AI_KNOWLEDGE_LAYER',
      allowedPreviousStage: 'DISTRIBUTED',
      defaultMaxAttempts: 3,
      defaultRetryDelayMs: 5000,
      ...config
    });

    this.deliveryRecords = new Map();
    this.deliveryAttempts = new Map();
    this.deliveryReceipts = new Map();
    this.deliveryConfirmations = new Map();
    this.deliveryAcknowledgements = new Map();
    this.deliveryFailures = new Map();
    this.history = new Map();
  }

  createDeliveryRecord({
    tenantId,
    deliveryContext,
    deliveryProfile,
    deliveryPolicy,
    endpoint,
    channel,
    references,
    metadata = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertReferences(references);
    this.#assertDistributionReferences(references);

    const deliveryId = this.idGenerator();

    const record = Object.freeze({
      id: deliveryId,
      tenantId,
      state: 'CREATED',
      deliveryContext: Object.freeze({ ...deliveryContext }),
      deliveryProfile: Object.freeze({ ...deliveryProfile }),
      deliveryPolicy: Object.freeze({
        maxAttempts: this.config.defaultMaxAttempts,
        retryDelayMs: this.config.defaultRetryDelayMs,
        retryEnabled: true,
        ...deliveryPolicy
      }),
      endpoint: Object.freeze({ ...endpoint }),
      channel: Object.freeze({ ...channel }),
      references: Object.freeze({ ...references }),
      metadata: Object.freeze({
        ...metadata,
        createdAt: this.clock.now(),
        manager: this.config.managerName,
        immutable: true
      }),
      version: 1
    });

    this.deliveryRecords.set(deliveryId, record);
    this.history.set(deliveryId, [this.#historyEntry('CREATED', record)]);

    this.#emit('delivery.created', record);
    this.#audit('DELIVERY_RECORD_CREATED', record);
    this.#metric('delivery.records.created', 1, record);

    return record;
  }

  registerDeliveryAttempt({ tenantId, deliveryId, attemptMetadata = {} }) {
    const record = this.#getRecord(tenantId, deliveryId);
    const attemptNumber = this.#getAttemptsForDelivery(deliveryId).length + 1;

    if (attemptNumber > record.deliveryPolicy.maxAttempts) {
      return this.registerDeliveryFailure({
        tenantId,
        deliveryId,
        failureReason: 'MAX_ATTEMPTS_EXCEEDED',
        failureMetadata: { attemptNumber }
      });
    }

    const attempt = Object.freeze({
      id: this.idGenerator(),
      deliveryId,
      tenantId,
      attemptNumber,
      state: 'ATTEMPTED',
      metadata: Object.freeze({
        ...attemptMetadata,
        attemptedAt: this.clock.now()
      })
    });

    this.deliveryAttempts.set(attempt.id, attempt);
    this.#transition(deliveryId, 'ATTEMPTED', { attemptId: attempt.id, attemptNumber });

    this.#emit('delivery.attempted', attempt);
    this.#audit('DELIVERY_ATTEMPT_REGISTERED', attempt);
    this.#metric('delivery.attempts.registered', 1, record);

    return attempt;
  }

  registerDeliveryReceipt({ tenantId, deliveryId, receiptMetadata = {} }) {
    const record = this.#getRecord(tenantId, deliveryId);

    const receipt = Object.freeze({
      id: this.idGenerator(),
      deliveryId,
      tenantId,
      state: 'RECEIVED',
      metadata: Object.freeze({
        ...receiptMetadata,
        receivedAt: this.clock.now()
      })
    });

    this.deliveryReceipts.set(receipt.id, receipt);
    this.#transition(deliveryId, 'RECEIVED', { receiptId: receipt.id });

    this.#emit('delivery.received', receipt);
    this.#audit('DELIVERY_RECEIPT_REGISTERED', receipt);
    this.#metric('delivery.receipts.registered', 1, record);

    return receipt;
  }

  registerDeliveryConfirmation({ tenantId, deliveryId, confirmationMetadata = {} }) {
    const record = this.#getRecord(tenantId, deliveryId);

    const confirmation = Object.freeze({
      id: this.idGenerator(),
      deliveryId,
      tenantId,
      state: 'CONFIRMED',
      metadata: Object.freeze({
        ...confirmationMetadata,
        confirmedAt: this.clock.now()
      })
    });

    this.deliveryConfirmations.set(confirmation.id, confirmation);
    this.#transition(deliveryId, 'CONFIRMED', { confirmationId: confirmation.id });

    this.#emit('delivery.confirmed', confirmation);
    this.#audit('DELIVERY_CONFIRMATION_REGISTERED', confirmation);
    this.#metric('delivery.confirmations.registered', 1, record);

    return confirmation;
  }

  registerDeliveryAcknowledgement({ tenantId, deliveryId, acknowledgementMetadata = {} }) {
    const record = this.#getRecord(tenantId, deliveryId);

    const acknowledgement = Object.freeze({
      id: this.idGenerator(),
      deliveryId,
      tenantId,
      state: 'ACKNOWLEDGED',
      metadata: Object.freeze({
        ...acknowledgementMetadata,
        acknowledgedAt: this.clock.now()
      })
    });

    this.deliveryAcknowledgements.set(acknowledgement.id, acknowledgement);
    this.#transition(deliveryId, 'ACKNOWLEDGED', { acknowledgementId: acknowledgement.id });

    this.#emit('delivery.acknowledged', acknowledgement);
    this.#audit('DELIVERY_ACKNOWLEDGEMENT_REGISTERED', acknowledgement);
    this.#metric('delivery.acknowledgements.registered', 1, record);

    return acknowledgement;
  }

  registerDeliveryFailure({ tenantId, deliveryId, failureReason, failureMetadata = {} }) {
    const record = this.#getRecord(tenantId, deliveryId);

    const failure = Object.freeze({
      id: this.idGenerator(),
      deliveryId,
      tenantId,
      state: 'FAILED',
      reason: failureReason,
      metadata: Object.freeze({
        ...failureMetadata,
        failedAt: this.clock.now()
      })
    });

    this.deliveryFailures.set(failure.id, failure);
    this.#transition(deliveryId, 'FAILED', { failureId: failure.id, reason: failureReason });

    this.#emit('delivery.failed', failure);
    this.#audit('DELIVERY_FAILURE_REGISTERED', failure);
    this.#metric('delivery.failures.registered', 1, record);

    return failure;
  }

  markDeliveryCompleted({ tenantId, deliveryId, completionMetadata = {} }) {
    const record = this.#getRecord(tenantId, deliveryId);

    this.#transition(deliveryId, 'COMPLETED', {
      completedAt: this.clock.now(),
      ...completionMetadata
    });

    const completed = this.deliveryRecords.get(deliveryId);

    this.#emit('delivery.completed', completed);
    this.#audit('DELIVERY_COMPLETED', completed);
    this.#metric('delivery.completed', 1, record);

    return completed;
  }

  getDeliveryRecord({ tenantId, deliveryId }) {
    return this.#getRecord(tenantId, deliveryId);
  }

  getDeliveryHistory({ tenantId, deliveryId }) {
    this.#getRecord(tenantId, deliveryId);
    return Object.freeze([...(this.history.get(deliveryId) || [])]);
  }

  serializeDeliveryRecord({ tenantId, deliveryId }) {
    const record = this.#getRecord(tenantId, deliveryId);

    return Object.freeze({
      schemaVersion: '1.0.0',
      serializedAt: this.clock.now(),
      manager: this.config.managerName,
      record
    });
  }

  #transition(deliveryId, nextState, transitionMetadata = {}) {
    const current = this.deliveryRecords.get(deliveryId);

    const updated = Object.freeze({
      ...current,
      state: nextState,
      metadata: Object.freeze({
        ...current.metadata,
        updatedAt: this.clock.now(),
        lastTransition: nextState,
        lastTransitionMetadata: Object.freeze({ ...transitionMetadata })
      }),
      version: current.version + 1
    });

    this.deliveryRecords.set(deliveryId, updated);

    const entries = this.history.get(deliveryId) || [];
    entries.push(this.#historyEntry(nextState, updated, transitionMetadata));
    this.history.set(deliveryId, entries);

    return updated;
  }

  #historyEntry(state, record, metadata = {}) {
    return Object.freeze({
      state,
      deliveryId: record.id,
      tenantId: record.tenantId,
      timestamp: this.clock.now(),
      metadata: Object.freeze({ ...metadata })
    });
  }

  #getRecord(tenantId, deliveryId) {
    const record = this.deliveryRecords.get(deliveryId);

    if (!record) {
      throw new Error(`Delivery record not found: ${deliveryId}`);
    }

    if (record.tenantId !== tenantId) {
      throw new Error('Tenant isolation violation while accessing delivery record.');
    }

    return record;
  }

  #getAttemptsForDelivery(deliveryId) {
    return [...this.deliveryAttempts.values()].filter(
      attempt => attempt.deliveryId === deliveryId
    );
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('A valid tenantId is required.');
    }
  }

  #assertReferences(references) {
    const required = [
      'knowledgeObjectRefs',
      'decisionSupportOutputRefs',
      'traceRecordRefs',
      'explainabilityRecordRefs',
      'feedbackRecordRefs',
      'reviewRecordRefs',
      'approvalRecordRefs',
      'publicationRecordRefs',
      'distributionRecordRefs',
      'distributionJobRefs',
      'distributionBatchRefs'
    ];

    for (const key of required) {
      if (!references || !Array.isArray(references[key])) {
        throw new Error(`Missing required immutable reference set: ${key}`);
      }
    }
  }

  #assertDistributionReferences(references) {
    if (
      references.distributionRecordRefs.length === 0 &&
      references.distributionJobRefs.length === 0 &&
      references.distributionBatchRefs.length === 0
    ) {
      throw new Error(
        'AIKnowledgeDecisionDeliveryManager requires existing distribution references.'
      );
    }
  }

  #emit(eventName, payload) {
    this.eventBus?.emit?.(eventName, Object.freeze({
      manager: this.config.managerName,
      emittedAt: this.clock.now(),
      payload
    }));
  }

  #audit(action, payload) {
    this.auditManager?.record?.({
      action,
      manager: this.config.managerName,
      timestamp: this.clock.now(),
      payload
    });
  }

  #metric(name, value, record) {
    this.monitoringManager?.increment?.(name, value, {
      tenantId: record.tenantId,
      manager: this.config.managerName
    });

    this.observabilityManager?.observe?.({
      metric: name,
      value,
      tenantId: record.tenantId,
      manager: this.config.managerName,
      timestamp: this.clock.now()
    });
  }
}

export default AIKnowledgeDecisionDeliveryManager;