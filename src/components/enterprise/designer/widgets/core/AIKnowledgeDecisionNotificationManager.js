/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionNotificationManager.js
 *
 * Technical notification manager for delivery-state events.
 * Operates only after delivery phase.
 */

class AIKnowledgeDecisionNotificationManager {
  constructor({
    registry,
    metadataManager,
    lifecycleManager,
    versionManager,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    monitoringManager,
    observabilityManager,
    eventBus,
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID(),
    config = {},
  } = {}) {
    if (!registry) throw new Error('registry is required');

    this.registry = registry;
    this.metadataManager = metadataManager;
    this.lifecycleManager = lifecycleManager;
    this.versionManager = versionManager;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.monitoringManager = monitoringManager;
    this.observabilityManager = observabilityManager;
    this.eventBus = eventBus;

    this.clock = clock;
    this.idGenerator = idGenerator;

    this.config = Object.freeze({
      managerName: 'AIKnowledgeDecisionNotificationManager',
      version: '1.0.0',
      defaultRetryLimit: 3,
      immutableRecords: true,
      ...config,
    });

    this.notificationRecords = new Map();
    this.notificationAttempts = new Map();
    this.notificationReceipts = new Map();
    this.notificationAcknowledgements = new Map();
    this.notificationFailures = new Map();
    this.history = new Map();
    this.metrics = {
      created: 0,
      attempted: 0,
      received: 0,
      acknowledged: 0,
      failed: 0,
      retried: 0,
    };
  }

  createNotificationRecord({
    tenantId,
    context = {},
    profile = {},
    policy = {},
    endpoint = {},
    channel = {},
    template = {},
    references = {},
    metadata = {},
  }) {
    this.#assertTenant(tenantId);
    this.#assertDeliveryReferences(references);

    const id = this.idGenerator();
    const timestamp = this.clock().toISOString();

    const record = this.#freeze({
      id,
      tenantId,
      type: 'decision-delivery-notification',
      state: 'CREATED',
      context: this.#clone(context),
      profile: this.#clone(profile),
      policy: {
        retryLimit: this.config.defaultRetryLimit,
        ...this.#clone(policy),
      },
      endpoint: this.#clone(endpoint),
      channel: this.#clone(channel),
      template: {
        technicalTemplateId: template.technicalTemplateId || null,
        templateVersion: template.templateVersion || '1.0.0',
        placeholders: this.#clone(template.placeholders || {}),
      },
      references: this.#clone(references),
      metadata: {
        ...this.#clone(metadata),
        createdAt: timestamp,
        version: this.config.version,
      },
      lifecycle: {
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    });

    this.notificationRecords.set(id, record);
    this.history.set(id, [this.#historyEntry('CREATED', record)]);

    this.metrics.created += 1;
    this.#emit('notification.created', record);
    this.#audit('created', record);

    return record;
  }

  registerNotificationAttempt(notificationId, attempt = {}) {
    const record = this.#getRecord(notificationId);
    const attemptId = this.idGenerator();
    const timestamp = this.clock().toISOString();

    const nextAttempt = this.#freeze({
      id: attemptId,
      notificationId,
      tenantId: record.tenantId,
      state: 'ATTEMPTED',
      attemptNumber: this.#countAttempts(notificationId) + 1,
      endpoint: this.#clone(attempt.endpoint || record.endpoint),
      channel: this.#clone(attempt.channel || record.channel),
      technicalStatus: attempt.technicalStatus || 'DISPATCHED',
      metadata: {
        ...this.#clone(attempt.metadata || {}),
        createdAt: timestamp,
      },
    });

    this.notificationAttempts.set(attemptId, nextAttempt);
    this.#transition(notificationId, 'ATTEMPTED', { attemptId });

    this.metrics.attempted += 1;
    this.#emit('notification.attempted', nextAttempt);
    this.#audit('attempted', nextAttempt);

    return nextAttempt;
  }

  recordNotificationReceipt(notificationId, receipt = {}) {
    const record = this.#getRecord(notificationId);
    const receiptId = this.idGenerator();
    const timestamp = this.clock().toISOString();

    const nextReceipt = this.#freeze({
      id: receiptId,
      notificationId,
      tenantId: record.tenantId,
      state: 'RECEIVED',
      technicalReceiptCode: receipt.technicalReceiptCode || null,
      receivedAt: receipt.receivedAt || timestamp,
      metadata: {
        ...this.#clone(receipt.metadata || {}),
        createdAt: timestamp,
      },
    });

    this.notificationReceipts.set(receiptId, nextReceipt);
    this.#transition(notificationId, 'RECEIVED', { receiptId });

    this.metrics.received += 1;
    this.#emit('notification.received', nextReceipt);
    this.#audit('received', nextReceipt);

    return nextReceipt;
  }

  acknowledgeNotification(notificationId, acknowledgement = {}) {
    const record = this.#getRecord(notificationId);
    const acknowledgementId = this.idGenerator();
    const timestamp = this.clock().toISOString();

    const nextAcknowledgement = this.#freeze({
      id: acknowledgementId,
      notificationId,
      tenantId: record.tenantId,
      state: 'ACKNOWLEDGED',
      acknowledgementCode: acknowledgement.acknowledgementCode || null,
      acknowledgedAt: acknowledgement.acknowledgedAt || timestamp,
      metadata: {
        ...this.#clone(acknowledgement.metadata || {}),
        createdAt: timestamp,
      },
    });

    this.notificationAcknowledgements.set(acknowledgementId, nextAcknowledgement);
    this.#transition(notificationId, 'ACKNOWLEDGED', { acknowledgementId });

    this.metrics.acknowledged += 1;
    this.#emit('notification.acknowledged', nextAcknowledgement);
    this.#audit('acknowledged', nextAcknowledgement);

    return nextAcknowledgement;
  }

  failNotification(notificationId, failure = {}) {
    const record = this.#getRecord(notificationId);
    const failureId = this.idGenerator();
    const timestamp = this.clock().toISOString();

    const nextFailure = this.#freeze({
      id: failureId,
      notificationId,
      tenantId: record.tenantId,
      state: 'FAILED',
      technicalFailureCode: failure.technicalFailureCode || 'NOTIFICATION_FAILURE',
      retryable: failure.retryable !== false,
      failedAt: failure.failedAt || timestamp,
      metadata: {
        ...this.#clone(failure.metadata || {}),
        createdAt: timestamp,
      },
    });

    this.notificationFailures.set(failureId, nextFailure);
    this.#transition(notificationId, 'FAILED', { failureId });

    this.metrics.failed += 1;
    this.#emit('notification.failed', nextFailure);
    this.#audit('failed', nextFailure);

    return nextFailure;
  }

  retryNotification(notificationId, retry = {}) {
    const record = this.#getRecord(notificationId);
    const attempts = this.#countAttempts(notificationId);
    const retryLimit = record.policy.retryLimit ?? this.config.defaultRetryLimit;

    if (attempts >= retryLimit) {
      return this.failNotification(notificationId, {
        technicalFailureCode: 'RETRY_LIMIT_REACHED',
        retryable: false,
        metadata: retry.metadata || {},
      });
    }

    this.metrics.retried += 1;
    this.#transition(notificationId, 'RETRY_SCHEDULED', {
      retryNumber: attempts + 1,
      scheduledAt: retry.scheduledAt || this.clock().toISOString(),
    });

    this.#emit('notification.retryScheduled', {
      notificationId,
      tenantId: record.tenantId,
      retryNumber: attempts + 1,
    });

    return this.registerNotificationAttempt(notificationId, retry);
  }

  getNotificationRecord(notificationId) {
    return this.#getRecord(notificationId);
  }

  getNotificationHistory(notificationId) {
    return this.#clone(this.history.get(notificationId) || []);
  }

  getMetrics() {
    return this.#clone(this.metrics);
  }

  serialize() {
    return this.#freeze({
      manager: this.config.managerName,
      version: this.config.version,
      records: Array.from(this.notificationRecords.values()),
      attempts: Array.from(this.notificationAttempts.values()),
      receipts: Array.from(this.notificationReceipts.values()),
      acknowledgements: Array.from(this.notificationAcknowledgements.values()),
      failures: Array.from(this.notificationFailures.values()),
      metrics: this.getMetrics(),
      serializedAt: this.clock().toISOString(),
    });
  }

  #transition(notificationId, nextState, detail = {}) {
    const current = this.#getRecord(notificationId);
    const timestamp = this.clock().toISOString();

    const next = this.#freeze({
      ...current,
      state: nextState,
      lifecycle: {
        ...current.lifecycle,
        updatedAt: timestamp,
      },
      metadata: {
        ...current.metadata,
        lastTransitionAt: timestamp,
      },
    });

    this.notificationRecords.set(notificationId, next);

    const entries = this.history.get(notificationId) || [];
    entries.push(this.#historyEntry(nextState, { notificationId, detail }));
    this.history.set(notificationId, entries);

    this.#emit('notification.stateChanged', {
      notificationId,
      tenantId: current.tenantId,
      previousState: current.state,
      nextState,
      detail,
    });

    return next;
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('tenantId is required');
    }
  }

  #assertDeliveryReferences(references) {
    const required = [
      'knowledgeObjectIds',
      'decisionSupportOutputIds',
      'traceRecordIds',
      'explainabilityRecordIds',
      'feedbackRecordIds',
      'reviewRecordIds',
      'approvalRecordIds',
      'publicationRecordIds',
      'distributionRecordIds',
      'distributionJobIds',
      'distributionBatchIds',
      'deliveryRecordIds',
      'deliveryAttemptIds',
      'deliveryReceiptIds',
      'deliveryConfirmationIds',
      'deliveryAcknowledgementIds',
      'deliveryFailureIds',
    ];

    for (const key of required) {
      if (!Array.isArray(references[key])) {
        throw new Error(`references.${key} must be an array`);
      }
    }
  }

  #getRecord(notificationId) {
    const record = this.notificationRecords.get(notificationId);
    if (!record) throw new Error(`Notification record not found: ${notificationId}`);
    return record;
  }

  #countAttempts(notificationId) {
    return Array.from(this.notificationAttempts.values()).filter(
      attempt => attempt.notificationId === notificationId
    ).length;
  }

  #historyEntry(action, payload) {
    return this.#freeze({
      action,
      payload: this.#clone(payload),
      timestamp: this.clock().toISOString(),
    });
  }

  #emit(eventName, payload) {
    this.eventBus?.emit?.(eventName, payload);
    this.monitoringManager?.recordMetric?.(eventName, payload);
    this.observabilityManager?.trace?.(eventName, payload);
  }

  #audit(action, payload) {
    this.auditManager?.record?.({
      manager: this.config.managerName,
      action,
      payload,
      timestamp: this.clock().toISOString(),
    });

    this.governanceManager?.observe?.(action, payload);
    this.complianceManager?.observe?.(action, payload);
    this.securityManager?.observe?.(action, payload);
    this.privacyManager?.observe?.(action, payload);
  }

  #clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  #freeze(value) {
    if (!value || typeof value !== 'object') return value;

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      const child = value[key];
      if (child && typeof child === 'object' && !Object.isFrozen(child)) {
        this.#freeze(child);
      }
    }

    return value;
  }
}

export default AIKnowledgeDecisionNotificationManager;