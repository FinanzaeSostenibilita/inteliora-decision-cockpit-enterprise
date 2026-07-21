'use strict';

const COMPONENT_NAME =
  'AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewManager';

const COMPONENT_VERSION = '1.0.0';

const DEFAULT_POST_CLOSURE_REVIEW_STATE = Object.freeze({
  INITIALIZED: 'initialized',
  VALIDATED: 'validated',
  REGISTERED: 'registered',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
  ROLLED_BACK: 'rolled_back'
});

class AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewManager {
  constructor({
    registry,
    metadataManager,
    configurationProvider,
    eventBus,
    auditHooks,
    governanceHooks,
    complianceHooks,
    securityHooks,
    privacyHooks,
    clock,
    idGenerator,
    logger
  } = {}) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.configurationProvider = configurationProvider;
    this.eventBus = eventBus;
    this.auditHooks = auditHooks;
    this.governanceHooks = governanceHooks;
    this.complianceHooks = complianceHooks;
    this.securityHooks = securityHooks;
    this.privacyHooks = privacyHooks;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || { generate: () => `${COMPONENT_NAME}-${Date.now()}` };
    this.logger = logger || console;

    Object.freeze(this);
  }

  createPostClosureReviewRecord(input = {}) {
    this.#validateInput(input);

    const timestamp = this.clock.now();

    const record = Object.freeze({
      id: this.idGenerator.generate(),
      component: COMPONENT_NAME,
      version: COMPONENT_VERSION,
      state: DEFAULT_POST_CLOSURE_REVIEW_STATE.INITIALIZED,

      tenantId: input.tenantId,
      namespace: input.namespace,
      scope: input.scope,

      context: Object.freeze({ ...(input.context || {}) }),
      profile: Object.freeze({ ...(input.profile || {}) }),
      policy: Object.freeze({ ...(input.policy || {}) }),
      classification: Object.freeze({ ...(input.classification || {}) }),

      references: Object.freeze({
        grant: input.references?.grant,
        grantActivation: input.references?.grantActivation,
        grantRevocation: input.references?.grantRevocation,
        grantExpiration: input.references?.grantExpiration,
        grantRenewal: input.references?.grantRenewal,
        grantSuspension: input.references?.grantSuspension,
        grantResume: input.references?.grantResume,
        grantResumeVerification: input.references?.grantResumeVerification,
        grantResumeClosure: input.references?.grantResumeClosure,
        grantResumePostClosureReview: input.references?.grantResumePostClosureReview,
        grantResumeLessonsLearned: input.references?.grantResumeLessonsLearned,
        grantResumeLessonsLearnedReview: input.references?.grantResumeLessonsLearnedReview,
        grantResumeLessonsLearnedReviewClosure:
          input.references?.grantResumeLessonsLearnedReviewClosure,
        grantEntitlement: input.references?.grantEntitlement,
        grantAuthorization: input.references?.grantAuthorization,
        grantPermission: input.references?.grantPermission,
        grantAccess: input.references?.grantAccess,
        grantRetrieval: input.references?.grantRetrieval,
        grantQuery: input.references?.grantQuery,
        grantIndex: input.references?.grantIndex,
        grantCatalog: input.references?.grantCatalog,
        grantBase: input.references?.grantBase,
        grantResult: input.references?.grantResult
      }),

      metadata: Object.freeze({
        ...(input.metadata || {}),
        createdAt: timestamp,
        updatedAt: timestamp,
        immutable: true,
        serializable: true,
        versionable: true,
        upstreamMutable: false,
        downstreamMutable: false
      }),

      lifecycle: Object.freeze({
        createdAt: timestamp,
        validatedAt: null,
        registeredAt: null,
        confirmedAt: null,
        failedAt: null,
        rolledBackAt: null
      }),

      history: Object.freeze([
        Object.freeze({
          state: DEFAULT_POST_CLOSURE_REVIEW_STATE.INITIALIZED,
          timestamp,
          component: COMPONENT_NAME
        })
      ]),

      metrics: Object.freeze({
        validationCount: 0,
        registrationCount: 0,
        confirmationCount: 0,
        failureCount: 0,
        rollbackCount: 0
      })
    });

    this.#emit('created', record);
    return record;
  }

  validatePostClosureReviewRecord(record) {
    this.#validateRecord(record);
    this.#runHook(this.securityHooks, 'validate', record);
    this.#runHook(this.privacyHooks, 'validate', record);
    this.#runHook(this.complianceHooks, 'validate', record);
    this.#runHook(this.governanceHooks, 'validate', record);
    this.#runHook(this.auditHooks, 'validate', record);

    const validated = this.#transition(record, DEFAULT_POST_CLOSURE_REVIEW_STATE.VALIDATED, {
      validatedAt: this.clock.now(),
      validationCount: record.metrics.validationCount + 1
    });

    this.#emit('validated', validated);
    return validated;
  }

  registerPostClosureReviewRecord(record) {
    this.#validateRecord(record);

    if (this.registry?.register) {
      this.registry.register(record.id, record);
    }

    const registered = this.#transition(record, DEFAULT_POST_CLOSURE_REVIEW_STATE.REGISTERED, {
      registeredAt: this.clock.now(),
      registrationCount: record.metrics.registrationCount + 1
    });

    this.#emit('registered', registered);
    return registered;
  }

  confirmPostClosureReviewRecord(record) {
    this.#validateRecord(record);

    const confirmed = this.#transition(record, DEFAULT_POST_CLOSURE_REVIEW_STATE.CONFIRMED, {
      confirmedAt: this.clock.now(),
      confirmationCount: record.metrics.confirmationCount + 1
    });

    this.#emit('confirmed', confirmed);
    return confirmed;
  }

  failPostClosureReviewRecord(record, reason) {
    this.#validateRecord(record);

    const failed = this.#transition(record, DEFAULT_POST_CLOSURE_REVIEW_STATE.FAILED, {
      failedAt: this.clock.now(),
      failureCount: record.metrics.failureCount + 1,
      failureReason: reason || 'technical_failure'
    });

    this.#emit('failed', failed);
    return failed;
  }

  rollbackPostClosureReviewRecord(record, reason) {
    this.#validateRecord(record);

    const rolledBack = this.#transition(record, DEFAULT_POST_CLOSURE_REVIEW_STATE.ROLLED_BACK, {
      rolledBackAt: this.clock.now(),
      rollbackCount: record.metrics.rollbackCount + 1,
      rollbackReason: reason || 'technical_rollback'
    });

    this.#emit('rolled_back', rolledBack);
    return rolledBack;
  }

  serialize(record) {
    this.#validateRecord(record);
    return JSON.stringify(record);
  }

  deserialize(payload) {
    const parsed = JSON.parse(payload);
    this.#validateRecord(parsed);
    return Object.freeze(parsed);
  }

  #transition(record, nextState, patch = {}) {
    const timestamp = this.clock.now();

    return Object.freeze({
      ...record,
      state: nextState,
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: timestamp,
        failureReason: patch.failureReason,
        rollbackReason: patch.rollbackReason
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        validatedAt: patch.validatedAt || record.lifecycle.validatedAt,
        registeredAt: patch.registeredAt || record.lifecycle.registeredAt,
        confirmedAt: patch.confirmedAt || record.lifecycle.confirmedAt,
        failedAt: patch.failedAt || record.lifecycle.failedAt,
        rolledBackAt: patch.rolledBackAt || record.lifecycle.rolledBackAt
      }),
      history: Object.freeze([
        ...record.history,
        Object.freeze({
          state: nextState,
          timestamp,
          component: COMPONENT_NAME
        })
      ]),
      metrics: Object.freeze({
        validationCount: patch.validationCount ?? record.metrics.validationCount,
        registrationCount: patch.registrationCount ?? record.metrics.registrationCount,
        confirmationCount: patch.confirmationCount ?? record.metrics.confirmationCount,
        failureCount: patch.failureCount ?? record.metrics.failureCount,
        rollbackCount: patch.rollbackCount ?? record.metrics.rollbackCount
      })
    });
  }

  #validateInput(input) {
    if (!input.tenantId) throw new Error('tenantId is required');
    if (!input.namespace) throw new Error('namespace is required');
    if (!input.references?.grantResumeLessonsLearnedReviewClosure) {
      throw new Error('grantResumeLessonsLearnedReviewClosure reference is required');
    }
  }

  #validateRecord(record) {
    if (!record || record.component !== COMPONENT_NAME) {
      throw new Error(`Invalid ${COMPONENT_NAME} record`);
    }
    if (!record.references?.grantResumeLessonsLearnedReviewClosure) {
      throw new Error('Missing immutable upstream closure reference');
    }
  }

  #runHook(hooks, method, record) {
    if (hooks && typeof hooks[method] === 'function') {
      hooks[method](record);
    }
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(`${COMPONENT_NAME}.${eventName}`, payload);
    }
  }
}

module.exports = {
  AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewManager,
  COMPONENT_NAME,
  COMPONENT_VERSION,
  DEFAULT_POST_CLOSURE_REVIEW_STATE
};