'use strict';

/**
 * AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewClosureManager
 *
 * Enterprise infrastructural manager dedicated exclusively to the technical
 * closure of grant resume lessons learned review records.
 *
 * No AI, LLM, prompt, RAG, embeddings, NLP, semantic search, ranking,
 * scoring, business decision logic or application functional rules.
 */

const COMPONENT_NAME =
  'AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewClosureManager';

const COMPONENT_VERSION = '1.0.0';

const CLOSURE_STATES = Object.freeze({
  INITIALIZED: 'INITIALIZED',
  VALIDATED: 'VALIDATED',
  REGISTERED: 'REGISTERED',
  CONFIRMED: 'CONFIRMED',
  FAILED: 'FAILED',
  ROLLED_BACK: 'ROLLED_BACK',
  CLOSED: 'CLOSED',
});

const REQUIRED_REFERENCE_KEYS = Object.freeze([
  'grantReference',
  'grantActivationReference',
  'grantRevocationReference',
  'grantExpirationReference',
  'grantRenewalReference',
  'grantSuspensionReference',
  'grantResumeReference',
  'grantResumeVerificationReference',
  'grantResumeClosureReference',
  'grantResumePostClosureReviewReference',
  'grantResumeLessonsLearnedReference',
  'grantResumeLessonsLearnedReviewReference',
]);

class AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewClosureManager {
  constructor({
    registry,
    configuration,
    metadataProvider,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock,
    idGenerator,
    logger,
  } = {}) {
    this.registry = registry;
    this.configuration = Object.freeze(configuration || {});
    this.metadataProvider = metadataProvider;
    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator =
      idGenerator || { create: () => `${COMPONENT_NAME}-${Date.now()}` };
    this.logger = logger || console;

    Object.freeze(this);
  }

  createClosureRecord({
    tenantId,
    context,
    profile,
    policy,
    classification,
    references,
    parameters,
    scope,
    namespace,
    metadata,
  }) {
    this.#validateTenant(tenantId);
    this.#validateReferences(references);

    const timestamp = this.clock.now();

    const record = Object.freeze({
      id: this.idGenerator.create(),
      component: COMPONENT_NAME,
      version: COMPONENT_VERSION,
      tenantId,
      state: CLOSURE_STATES.INITIALIZED,
      context: Object.freeze(context || {}),
      profile: Object.freeze(profile || {}),
      policy: Object.freeze(policy || {}),
      classification: Object.freeze(classification || {}),
      references: Object.freeze({ ...references }),
      parameters: Object.freeze(parameters || {}),
      scope: Object.freeze(scope || {}),
      namespace: Object.freeze(namespace || {}),
      metadata: Object.freeze({
        ...(metadata || {}),
        createdAt: timestamp,
        updatedAt: timestamp,
        immutable: true,
        upstreamManager:
          'AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewManager',
      }),
      lifecycle: Object.freeze([
        Object.freeze({
          state: CLOSURE_STATES.INITIALIZED,
          at: timestamp,
          by: COMPONENT_NAME,
        }),
      ]),
      history: Object.freeze([]),
      events: Object.freeze([]),
      metrics: Object.freeze({
        validationCount: 0,
        registrationCount: 0,
        confirmationCount: 0,
        failureCount: 0,
        rollbackCount: 0,
      }),
    });

    this.#emit('closure.initialized', record);
    return record;
  }

  validateClosure(record) {
    this.#assertRecord(record);
    this.#validateReferences(record.references);

    const nextRecord = this.#transition(record, CLOSURE_STATES.VALIDATED, {
      metricKey: 'validationCount',
      eventType: 'closure.validated',
    });

    this.#runHook(this.securityHook, nextRecord);
    this.#runHook(this.privacyHook, nextRecord);
    this.#runHook(this.complianceHook, nextRecord);
    this.#runHook(this.governanceHook, nextRecord);
    this.#runHook(this.auditHook, nextRecord);

    return nextRecord;
  }

  registerClosure(record) {
    this.#assertRecord(record);

    const nextRecord = this.#transition(record, CLOSURE_STATES.REGISTERED, {
      metricKey: 'registrationCount',
      eventType: 'closure.registered',
    });

    if (this.registry?.register) {
      this.registry.register(nextRecord.id, nextRecord);
    }

    return nextRecord;
  }

  confirmClosure(record) {
    this.#assertRecord(record);

    return this.#transition(record, CLOSURE_STATES.CONFIRMED, {
      metricKey: 'confirmationCount',
      eventType: 'closure.confirmed',
    });
  }

  close(record) {
    this.#assertRecord(record);

    return this.#transition(record, CLOSURE_STATES.CLOSED, {
      eventType: 'closure.closed',
    });
  }

  failClosure(record, reason) {
    this.#assertRecord(record);

    return this.#transition(record, CLOSURE_STATES.FAILED, {
      metricKey: 'failureCount',
      eventType: 'closure.failed',
      details: Object.freeze({ reason: reason || 'UNSPECIFIED_TECHNICAL_FAILURE' }),
    });
  }

  rollbackClosure(record, reason) {
    this.#assertRecord(record);

    return this.#transition(record, CLOSURE_STATES.ROLLED_BACK, {
      metricKey: 'rollbackCount',
      eventType: 'closure.rolled_back',
      details: Object.freeze({ reason: reason || 'UNSPECIFIED_TECHNICAL_ROLLBACK' }),
    });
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

  getComponentMetadata() {
    return Object.freeze({
      name: COMPONENT_NAME,
      version: COMPONENT_VERSION,
      type: 'ENTERPRISE_INFRASTRUCTURE_MANAGER',
      layer: 'AI_KNOWLEDGE_LAYER',
      responsibility:
        'Technical closure of knowledge grant resume lessons learned review records',
      immutableArchitecture: true,
      aiFree: true,
      businessLogicFree: true,
    });
  }

  #transition(record, state, { metricKey, eventType, details } = {}) {
    const timestamp = this.clock.now();

    const lifecycleEntry = Object.freeze({
      state,
      at: timestamp,
      by: COMPONENT_NAME,
      details: details || Object.freeze({}),
    });

    const eventEntry = Object.freeze({
      type: eventType,
      at: timestamp,
      recordId: record.id,
      tenantId: record.tenantId,
    });

    const nextMetrics = {
      ...record.metrics,
    };

    if (metricKey) {
      nextMetrics[metricKey] = (nextMetrics[metricKey] || 0) + 1;
    }

    const nextRecord = Object.freeze({
      ...record,
      state,
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: timestamp,
        versionMetadata: Object.freeze({
          componentVersion: COMPONENT_VERSION,
          state,
          changedAt: timestamp,
        }),
      }),
      lifecycle: Object.freeze([...record.lifecycle, lifecycleEntry]),
      history: Object.freeze([
        ...record.history,
        Object.freeze({
          from: record.state,
          to: state,
          at: timestamp,
        }),
      ]),
      events: Object.freeze([...record.events, eventEntry]),
      metrics: Object.freeze(nextMetrics),
    });

    this.#emit(eventType, nextRecord);
    return nextRecord;
  }

  #validateTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error(`${COMPONENT_NAME}: tenantId is required`);
    }
  }

  #validateReferences(references) {
    if (!references || typeof references !== 'object') {
      throw new Error(`${COMPONENT_NAME}: immutable references are required`);
    }

    for (const key of REQUIRED_REFERENCE_KEYS) {
      if (!references[key]) {
        throw new Error(`${COMPONENT_NAME}: missing required reference ${key}`);
      }
    }
  }

  #assertRecord(record) {
    if (!record || record.component !== COMPONENT_NAME) {
      throw new Error(`${COMPONENT_NAME}: invalid closure record`);
    }
  }

  #emit(type, record) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(type, {
        component: COMPONENT_NAME,
        recordId: record.id,
        tenantId: record.tenantId,
        state: record.state,
        at: this.clock.now(),
      });
    }
  }

  #runHook(hook, record) {
    if (typeof hook === 'function') {
      hook(Object.freeze(record));
    }
  }
}

module.exports = Object.freeze({
  AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewClosureManager,
  CLOSURE_STATES,
  COMPONENT_NAME,
  COMPONENT_VERSION,
});