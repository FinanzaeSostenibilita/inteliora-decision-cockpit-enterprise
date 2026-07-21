'use strict';

/**
 * AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedManager
 *
 * Enterprise infrastructure component dedicated exclusively to the technical
 * management of immutable lesson learned records derived from post-closure
 * review of Knowledge Base Enterprise grant resume flows.
 *
 * This component operates strictly after:
 * AIKnowledgeDecisionKnowledgeGrantResumePostClosureReviewManager
 */

const DEFAULT_MANAGER_VERSION = '1.0.0';

class AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedManager {
  constructor({
    registry,
    eventBus,
    auditLogger,
    governanceHooks,
    complianceHooks,
    securityHooks,
    privacyHooks,
    clock,
    idGenerator,
    config = {}
  } = {}) {
    if (!registry) throw new Error('registry is required');

    this.registry = registry;
    this.eventBus = eventBus || null;
    this.auditLogger = auditLogger || null;
    this.governanceHooks = governanceHooks || null;
    this.complianceHooks = complianceHooks || null;
    this.securityHooks = securityHooks || null;
    this.privacyHooks = privacyHooks || null;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || (() => crypto.randomUUID());

    this.config = Object.freeze({
      managerName: 'AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedManager',
      managerVersion: DEFAULT_MANAGER_VERSION,
      recordType: 'knowledge-grant-resume-lessons-learned-record',
      upstreamManager: 'AIKnowledgeDecisionKnowledgeGrantResumePostClosureReviewManager',
      immutable: true,
      multiTenant: true,
      observable: true,
      ...config
    });

    Object.freeze(this);
  }

  createLessonsLearnedRecord(input = {}) {
    this.#validateInput(input);

    const timestamp = this.clock.now();

    const record = Object.freeze({
      id: this.idGenerator(),
      type: this.config.recordType,
      managerName: this.config.managerName,
      managerVersion: this.config.managerVersion,

      tenantId: input.tenantId,
      context: Object.freeze({ ...(input.context || {}) }),
      profile: Object.freeze({ ...(input.profile || {}) }),
      policy: Object.freeze({ ...(input.policy || {}) }),
      classification: Object.freeze({ ...(input.classification || {}) }),
      state: Object.freeze({
        status: 'registered',
        lifecyclePhase: 'grant-resume-lessons-learned',
        createdAt: timestamp,
        updatedAt: timestamp
      }),

      metadata: Object.freeze({
        ...(input.metadata || {}),
        version: input.version || '1.0.0',
        createdAt: timestamp,
        source: this.config.upstreamManager
      }),

      ownership: Object.freeze({ ...(input.ownership || {}) }),
      correlations: Object.freeze({ ...(input.correlations || {}) }),
      schema: Object.freeze({ ...(input.schema || {}) }),
      parameters: Object.freeze({ ...(input.parameters || {}) }),
      scopes: Object.freeze([...(input.scopes || [])]),
      namespaces: Object.freeze([...(input.namespaces || [])]),

      references: Object.freeze({
        grant: input.references?.grant || null,
        grantActivation: input.references?.grantActivation || null,
        grantRevocation: input.references?.grantRevocation || null,
        grantExpiration: input.references?.grantExpiration || null,
        grantRenewal: input.references?.grantRenewal || null,
        grantSuspension: input.references?.grantSuspension || null,
        grantResume: input.references?.grantResume || null,
        grantResumeVerification: input.references?.grantResumeVerification || null,
        grantResumeClosure: input.references?.grantResumeClosure || null,
        grantResumePostClosureReview: input.references?.grantResumePostClosureReview || null,
        grantEntitlement: input.references?.grantEntitlement || null,
        grantAuthorization: input.references?.grantAuthorization || null,
        grantPermission: input.references?.grantPermission || null,
        grantAccess: input.references?.grantAccess || null,
        grantRetrieval: input.references?.grantRetrieval || null,
        grantQuery: input.references?.grantQuery || null,
        grantIndex: input.references?.grantIndex || null,
        grantCatalog: input.references?.grantCatalog || null,
        grantBase: input.references?.grantBase || null,
        grantResult: input.references?.grantResult || null
      }),

      lessonsLearned: Object.freeze({
        validation: Object.freeze({ ...(input.lessonsLearned?.validation || {}) }),
        extraction: Object.freeze({ ...(input.lessonsLearned?.extraction || {}) }),
        registration: Object.freeze({ ...(input.lessonsLearned?.registration || {}) }),
        confirmation: Object.freeze({ ...(input.lessonsLearned?.confirmation || {}) }),
        failure: Object.freeze({ ...(input.lessonsLearned?.failure || {}) }),
        rollback: Object.freeze({ ...(input.lessonsLearned?.rollback || {}) })
      }),

      history: Object.freeze([...(input.history || [])]),
      events: Object.freeze([...(input.events || [])]),
      metrics: Object.freeze({ ...(input.metrics || {}) })
    });

    this.#register(record);
    this.#emit('knowledge.grant.resume.lessonsLearned.registered', record);
    this.#audit('REGISTER_GRANT_RESUME_LESSONS_LEARNED', record);

    return record;
  }

  confirmLessonsLearnedRecord(record) {
    this.#validateRecord(record);

    const confirmed = Object.freeze({
      ...record,
      state: Object.freeze({
        ...record.state,
        status: 'confirmed',
        updatedAt: this.clock.now()
      })
    });

    this.#register(confirmed);
    this.#emit('knowledge.grant.resume.lessonsLearned.confirmed', confirmed);
    this.#audit('CONFIRM_GRANT_RESUME_LESSONS_LEARNED', confirmed);

    return confirmed;
  }

  failLessonsLearnedRecord(record, reason = {}) {
    this.#validateRecord(record);

    const failed = Object.freeze({
      ...record,
      state: Object.freeze({
        ...record.state,
        status: 'failed',
        updatedAt: this.clock.now()
      }),
      failure: Object.freeze({ ...reason })
    });

    this.#register(failed);
    this.#emit('knowledge.grant.resume.lessonsLearned.failed', failed);
    this.#audit('FAIL_GRANT_RESUME_LESSONS_LEARNED', failed);

    return failed;
  }

  rollbackLessonsLearnedRecord(record, rollbackMetadata = {}) {
    this.#validateRecord(record);

    const rollback = Object.freeze({
      ...record,
      state: Object.freeze({
        ...record.state,
        status: 'rollback-registered',
        updatedAt: this.clock.now()
      }),
      rollback: Object.freeze({ ...rollbackMetadata })
    });

    this.#register(rollback);
    this.#emit('knowledge.grant.resume.lessonsLearned.rollbackRegistered', rollback);
    this.#audit('ROLLBACK_GRANT_RESUME_LESSONS_LEARNED', rollback);

    return rollback;
  }

  serialize(record) {
    this.#validateRecord(record);
    return JSON.stringify(record);
  }

  deserialize(payload) {
    if (!payload || typeof payload !== 'string') {
      throw new Error('payload must be a serialized string');
    }

    const parsed = JSON.parse(payload);
    this.#validateRecord(parsed);

    return Object.freeze(parsed);
  }

  #validateInput(input) {
    if (!input.tenantId) throw new Error('tenantId is required');
    if (!input.references?.grantResumePostClosureReview) {
      throw new Error('grantResumePostClosureReview reference is required');
    }
  }

  #validateRecord(record) {
    if (!record || record.type !== this.config.recordType) {
      throw new Error('invalid grant resume lessons learned record');
    }
  }

  #register(record) {
    if (typeof this.registry.register === 'function') {
      this.registry.register(record.id, record);
    }
  }

  #emit(eventName, record) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, Object.freeze({
        recordId: record.id,
        tenantId: record.tenantId,
        type: record.type,
        timestamp: this.clock.now()
      }));
    }
  }

  #audit(action, record) {
    if (this.auditLogger && typeof this.auditLogger.log === 'function') {
      this.auditLogger.log(Object.freeze({
        action,
        recordId: record.id,
        tenantId: record.tenantId,
        managerName: this.config.managerName,
        timestamp: this.clock.now()
      }));
    }
  }
}

module.exports = AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedManager;