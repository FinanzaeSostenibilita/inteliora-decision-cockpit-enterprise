'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionKnowledgeGrantResumeVerificationManager
 *
 * Technical-only manager for immutable infrastructure verification of
 * Knowledge Base Enterprise grant resume lifecycle records.
 *
 * No AI, LLM, prompt, RAG, embedding, semantic search, ranking,
 * primary scoring, functional business rules or decision support logic.
 */

class AIKnowledgeDecisionKnowledgeGrantResumeVerificationManager {
  constructor({
    registry,
    eventBus,
    auditLogger,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock,
    idGenerator,
    config = {}
  }) {
    if (!registry) throw new Error('registry is required');
    if (!eventBus) throw new Error('eventBus is required');
    if (!clock) throw new Error('clock is required');
    if (!idGenerator) throw new Error('idGenerator is required');

    this.registry = registry;
    this.eventBus = eventBus;
    this.auditLogger = auditLogger;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionKnowledgeGrantResumeVerificationManager',
      componentVersion: '1.0.0',
      layer: 'AI_KNOWLEDGE_LAYER',
      domain: 'KNOWLEDGE_GRANT_RESUME_VERIFICATION',
      immutable: true,
      multiTenant: true,
      observable: true,
      ...config
    });
  }

  createResumeVerificationRecord(input) {
    this.#validateInput(input);

    const timestamp = this.clock.now();

    const record = Object.freeze({
      id: this.idGenerator.generate(),
      type: 'KNOWLEDGE_GRANT_RESUME_VERIFICATION_RECORD',
      tenantId: input.tenantId,
      state: 'RESUME_VERIFICATION_CREATED',

      context: Object.freeze({
        resumeVerificationContextId: input.resumeVerificationContextId,
        resumeVerificationProfileId: input.resumeVerificationProfileId,
        resumeVerificationPolicyId: input.resumeVerificationPolicyId,
        resumeVerificationClassification: input.resumeVerificationClassification || 'TECHNICAL'
      }),

      references: Object.freeze({
        grantReference: input.grantReference,
        grantActivationReference: input.grantActivationReference,
        grantRevocationReference: input.grantRevocationReference,
        grantExpirationReference: input.grantExpirationReference,
        grantRenewalReference: input.grantRenewalReference,
        grantSuspensionReference: input.grantSuspensionReference,
        grantResumeReference: input.grantResumeReference,
        grantEntitlementReference: input.grantEntitlementReference,
        grantAuthorizationReference: input.grantAuthorizationReference,
        grantPermissionReference: input.grantPermissionReference,
        grantAccessReference: input.grantAccessReference,
        grantRetrievalReference: input.grantRetrievalReference,
        grantQueryReference: input.grantQueryReference,
        grantIndexReference: input.grantIndexReference,
        grantCatalogReference: input.grantCatalogReference,
        grantBaseReference: input.grantBaseReference,
        grantResultReference: input.grantResultReference
      }),

      technicalVerification: Object.freeze({
        validation: input.validation || null,
        detection: input.detection || null,
        execution: input.execution || null,
        confirmation: input.confirmation || null,
        failure: input.failure || null,
        rollback: input.rollback || null
      }),

      metadata: Object.freeze({
        namespace: input.namespace,
        scope: input.scope,
        parameters: Object.freeze(input.parameters || {}),
        schemaVersion: input.schemaVersion || '1.0.0',
        version: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdBy: input.createdBy || 'system',
        ownership: Object.freeze(input.ownership || {}),
        correlations: Object.freeze(input.correlations || {}),
        versionMetadata: Object.freeze(input.versionMetadata || {})
      }),

      lifecycle: Object.freeze({
        createdAt: timestamp,
        verifiedAt: null,
        failedAt: null,
        rolledBackAt: null,
        closedAt: null
      }),

      history: Object.freeze([
        Object.freeze({
          state: 'RESUME_VERIFICATION_CREATED',
          timestamp,
          reason: 'Technical resume verification record created'
        })
      ]),

      events: Object.freeze([]),
      metrics: Object.freeze({
        validationCount: 0,
        detectionCount: 0,
        executionCount: 0,
        confirmationCount: 0,
        failureCount: 0,
        rollbackCount: 0
      })
    });

    this.#runHooks(record, 'CREATE');
    this.registry.register(record.id, record);
    this.#emit('knowledge.grant.resume.verification.created', record);
    this.#audit(record, 'CREATE');

    return record;
  }

  validateResumeVerification(record) {
    this.#assertRecord(record);

    const next = this.#transition(record, {
      state: 'RESUME_VERIFICATION_VALIDATED',
      lifecyclePatch: {},
      metricsPatch: { validationCount: record.metrics.validationCount + 1 },
      reason: 'Technical resume verification validation completed'
    });

    this.#runHooks(next, 'VALIDATE');
    this.#emit('knowledge.grant.resume.verification.validated', next);
    this.#audit(next, 'VALIDATE');

    return next;
  }

  detectResumeVerification(record) {
    this.#assertRecord(record);

    const next = this.#transition(record, {
      state: 'RESUME_VERIFICATION_DETECTED',
      lifecyclePatch: {},
      metricsPatch: { detectionCount: record.metrics.detectionCount + 1 },
      reason: 'Technical resume verification detection completed'
    });

    this.#runHooks(next, 'DETECT');
    this.#emit('knowledge.grant.resume.verification.detected', next);
    this.#audit(next, 'DETECT');

    return next;
  }

  executeResumeVerification(record) {
    this.#assertRecord(record);

    const next = this.#transition(record, {
      state: 'RESUME_VERIFICATION_EXECUTED',
      lifecyclePatch: {},
      metricsPatch: { executionCount: record.metrics.executionCount + 1 },
      reason: 'Technical resume verification execution completed'
    });

    this.#runHooks(next, 'EXECUTE');
    this.#emit('knowledge.grant.resume.verification.executed', next);
    this.#audit(next, 'EXECUTE');

    return next;
  }

  confirmResumeVerification(record) {
    this.#assertRecord(record);

    const timestamp = this.clock.now();

    const next = this.#transition(record, {
      state: 'RESUME_VERIFICATION_CONFIRMED',
      lifecyclePatch: {
        verifiedAt: timestamp,
        closedAt: timestamp
      },
      metricsPatch: { confirmationCount: record.metrics.confirmationCount + 1 },
      reason: 'Technical resume verification confirmed'
    });

    this.#runHooks(next, 'CONFIRM');
    this.#emit('knowledge.grant.resume.verification.confirmed', next);
    this.#audit(next, 'CONFIRM');

    return next;
  }

  failResumeVerification(record, failureMetadata = {}) {
    this.#assertRecord(record);

    const timestamp = this.clock.now();

    const next = this.#transition(record, {
      state: 'RESUME_VERIFICATION_FAILED',
      lifecyclePatch: { failedAt: timestamp },
      metricsPatch: { failureCount: record.metrics.failureCount + 1 },
      reason: 'Technical resume verification failed',
      eventPayload: Object.freeze({ failureMetadata: Object.freeze(failureMetadata) })
    });

    this.#runHooks(next, 'FAIL');
    this.#emit('knowledge.grant.resume.verification.failed', next);
    this.#audit(next, 'FAIL');

    return next;
  }

  rollbackResumeVerification(record, rollbackMetadata = {}) {
    this.#assertRecord(record);

    const timestamp = this.clock.now();

    const next = this.#transition(record, {
      state: 'RESUME_VERIFICATION_ROLLED_BACK',
      lifecyclePatch: { rolledBackAt: timestamp },
      metricsPatch: { rollbackCount: record.metrics.rollbackCount + 1 },
      reason: 'Technical resume verification rollback completed',
      eventPayload: Object.freeze({ rollbackMetadata: Object.freeze(rollbackMetadata) })
    });

    this.#runHooks(next, 'ROLLBACK');
    this.#emit('knowledge.grant.resume.verification.rolledBack', next);
    this.#audit(next, 'ROLLBACK');

    return next;
  }

  serialize(record) {
    this.#assertRecord(record);
    return JSON.stringify(record);
  }

  deserialize(payload) {
    const parsed = JSON.parse(payload);
    this.#assertRecord(parsed);
    return Object.freeze(parsed);
  }

  #transition(record, { state, lifecyclePatch, metricsPatch, reason, eventPayload = {} }) {
    const timestamp = this.clock.now();

    return Object.freeze({
      ...record,
      state,
      metadata: Object.freeze({
        ...record.metadata,
        version: record.metadata.version + 1,
        updatedAt: timestamp
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        ...lifecyclePatch
      }),
      metrics: Object.freeze({
        ...record.metrics,
        ...metricsPatch
      }),
      history: Object.freeze([
        ...record.history,
        Object.freeze({ state, timestamp, reason })
      ]),
      events: Object.freeze([
        ...record.events,
        Object.freeze({
          type: state,
          timestamp,
          payload: eventPayload
        })
      ])
    });
  }

  #validateInput(input) {
    if (!input) throw new Error('input is required');
    if (!input.tenantId) throw new Error('tenantId is required');
    if (!input.grantReference) throw new Error('grantReference is required');
    if (!input.grantResumeReference) throw new Error('grantResumeReference is required');
    if (!input.namespace) throw new Error('namespace is required');
    if (!input.scope) throw new Error('scope is required');
  }

  #assertRecord(record) {
    if (!record) throw new Error('record is required');
    if (record.type !== 'KNOWLEDGE_GRANT_RESUME_VERIFICATION_RECORD') {
      throw new Error('invalid resume verification record type');
    }
    if (!record.tenantId) throw new Error('tenantId is required');
    if (!record.references?.grantResumeReference) {
      throw new Error('grantResumeReference is required');
    }
  }

  #runHooks(record, action) {
    this.securityHook?.execute?.(record, action);
    this.privacyHook?.execute?.(record, action);
    this.governanceHook?.execute?.(record, action);
    this.complianceHook?.execute?.(record, action);
  }

  #emit(eventName, record) {
    this.eventBus.publish(eventName, {
      component: this.config.componentName,
      version: this.config.componentVersion,
      tenantId: record.tenantId,
      recordId: record.id,
      state: record.state,
      timestamp: this.clock.now()
    });
  }

  #audit(record, action) {
    this.auditLogger?.log?.({
      component: this.config.componentName,
      action,
      tenantId: record.tenantId,
      recordId: record.id,
      state: record.state,
      timestamp: this.clock.now()
    });
  }
}

module.exports = AIKnowledgeDecisionKnowledgeGrantResumeVerificationManager;