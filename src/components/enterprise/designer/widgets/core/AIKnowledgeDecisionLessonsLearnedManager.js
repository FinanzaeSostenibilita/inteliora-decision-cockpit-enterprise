// src/components/enterprise/ai/core/AIKnowledgeDecisionLessonsLearnedManager.js

export default class AIKnowledgeDecisionLessonsLearnedManager {
  constructor({
    registry,
    metadataManager,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    logger,
    clock,
    idGenerator,
    config = {}
  }) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator;
    this.config = Object.freeze({
      component: 'AIKnowledgeDecisionLessonsLearnedManager',
      version: '1.0.0',
      immutable: true,
      multiTenant: true,
      allowedStates: Object.freeze([
        'DRAFT',
        'VALIDATED',
        'APPROVED',
        'PUBLISHED',
        'RETAINED',
        'ARCHIVED'
      ]),
      ...config
    });

    this.lessonStore = new Map();
    Object.freeze(this);
  }

  createLessonRecord({
    tenantId,
    reviewRecordRef,
    closureRecordRef,
    verificationRecordRef,
    resolutionRecordRef,
    knownErrorRecordRef,
    problemRecordRef,
    incidentRecordRef,
    alertRecordRef,
    notificationRecordRef,
    deliveryRecordRef,
    distributionRecordRef,
    publicationRecordRef,
    decisionSupportOutputRef,
    context = {},
    profile = {},
    policy = {},
    classification = {},
    category = {},
    observations = [],
    findings = [],
    recommendations = [],
    evidenceReferences = [],
    owner = {},
    metadata = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertRequiredReference(reviewRecordRef, 'reviewRecordRef');

    const now = this.#now();
    const lessonId = this.#id();

    const record = Object.freeze({
      id: lessonId,
      type: 'LESSONS_LEARNED_RECORD',
      tenantId,
      state: 'DRAFT',
      version: 1,

      references: Object.freeze({
        postClosureReviewRecord: reviewRecordRef,
        resolutionClosureRecord: closureRecordRef || null,
        resolutionVerificationRecord: verificationRecordRef || null,
        resolutionRecord: resolutionRecordRef || null,
        knownErrorRecord: knownErrorRecordRef || null,
        problemRecord: problemRecordRef || null,
        incidentRecord: incidentRecordRef || null,
        alertRecord: alertRecordRef || null,
        notificationRecord: notificationRecordRef || null,
        deliveryRecord: deliveryRecordRef || null,
        distributionRecord: distributionRecordRef || null,
        publicationRecord: publicationRecordRef || null,
        decisionSupportOutput: decisionSupportOutputRef || null
      }),

      context: Object.freeze({ ...context }),
      profile: Object.freeze({ ...profile }),
      policy: Object.freeze({ ...policy }),
      classification: Object.freeze({ ...classification }),
      category: Object.freeze({ ...category }),

      observations: Object.freeze([...observations]),
      findings: Object.freeze([...findings]),
      recommendations: Object.freeze([...recommendations]),
      evidenceReferences: Object.freeze([...evidenceReferences]),

      traceability: Object.freeze({
        sourceComponent: 'AIKnowledgeDecisionPostClosureReviewManager',
        derivedAfterClosure: true,
        nonMutatingReferences: true,
        createdAt: now,
        createdBy: owner?.id || 'system'
      }),

      validation: Object.freeze({
        validated: false,
        validatedAt: null,
        validatedBy: null,
        notes: null
      }),

      approval: Object.freeze({
        approved: false,
        approvedAt: null,
        approvedBy: null,
        notes: null
      }),

      publication: Object.freeze({
        published: false,
        publishedAt: null,
        publishedBy: null,
        channel: null
      }),

      retention: Object.freeze({
        retentionClass: metadata.retentionClass || 'STANDARD_TECHNICAL_KNOWLEDGE',
        retentionUntil: metadata.retentionUntil || null,
        archivalEligible: Boolean(metadata.archivalEligible)
      }),

      summary: Object.freeze({
        title: metadata.title || `Lessons learned ${lessonId}`,
        description: metadata.description || null,
        technicalScope: metadata.technicalScope || null
      }),

      ownership: Object.freeze({ ...owner }),

      metrics: Object.freeze({
        observationCount: observations.length,
        findingCount: findings.length,
        recommendationCount: recommendations.length,
        evidenceReferenceCount: evidenceReferences.length
      }),

      history: Object.freeze([
        Object.freeze({
          event: 'LESSON_CREATED',
          at: now,
          by: owner?.id || 'system',
          state: 'DRAFT'
        })
      ]),

      events: Object.freeze([]),

      metadata: Object.freeze({
        ...metadata,
        component: this.config.component,
        componentVersion: this.config.version,
        createdAt: now,
        updatedAt: now
      })
    });

    this.#runHooks('create', record);
    this.lessonStore.set(this.#key(tenantId, lessonId), record);
    this.#emit('LESSON_LEARNED_CREATED', record);

    return record;
  }

  validateLessonRecord({ tenantId, lessonId, validator = {}, notes = null }) {
    const record = this.#get(tenantId, lessonId);
    this.#assertState(record, ['DRAFT']);

    return this.#transition(record, 'VALIDATED', {
      validation: Object.freeze({
        validated: true,
        validatedAt: this.#now(),
        validatedBy: validator?.id || 'system',
        notes
      })
    }, 'LESSON_VALIDATED');
  }

  approveLessonRecord({ tenantId, lessonId, approver = {}, notes = null }) {
    const record = this.#get(tenantId, lessonId);
    this.#assertState(record, ['VALIDATED']);

    return this.#transition(record, 'APPROVED', {
      approval: Object.freeze({
        approved: true,
        approvedAt: this.#now(),
        approvedBy: approver?.id || 'system',
        notes
      })
    }, 'LESSON_APPROVED');
  }

  publishLessonRecord({ tenantId, lessonId, publisher = {}, channel = 'TECHNICAL_KNOWLEDGE_REPOSITORY' }) {
    const record = this.#get(tenantId, lessonId);
    this.#assertState(record, ['APPROVED']);

    return this.#transition(record, 'PUBLISHED', {
      publication: Object.freeze({
        published: true,
        publishedAt: this.#now(),
        publishedBy: publisher?.id || 'system',
        channel
      })
    }, 'LESSON_PUBLISHED');
  }

  retainLessonRecord({ tenantId, lessonId, retentionMetadata = {} }) {
    const record = this.#get(tenantId, lessonId);
    this.#assertState(record, ['PUBLISHED']);

    return this.#transition(record, 'RETAINED', {
      retention: Object.freeze({
        ...record.retention,
        ...retentionMetadata,
        retainedAt: this.#now()
      })
    }, 'LESSON_RETAINED');
  }

  archiveLessonRecord({ tenantId, lessonId, actor = {} }) {
    const record = this.#get(tenantId, lessonId);
    this.#assertState(record, ['RETAINED', 'PUBLISHED']);

    return this.#transition(record, 'ARCHIVED', {
      metadata: Object.freeze({
        ...record.metadata,
        archivedAt: this.#now(),
        archivedBy: actor?.id || 'system'
      })
    }, 'LESSON_ARCHIVED');
  }

  getLessonRecord({ tenantId, lessonId }) {
    return this.#get(tenantId, lessonId);
  }

  listLessonsByTenant({ tenantId }) {
    this.#assertTenant(tenantId);
    return Object.freeze(
      [...this.lessonStore.values()].filter(record => record.tenantId === tenantId)
    );
  }

  serializeLessonRecord({ tenantId, lessonId }) {
    return JSON.stringify(this.#get(tenantId, lessonId));
  }

  #transition(record, nextState, patch, eventName) {
    const now = this.#now();

    const updated = Object.freeze({
      ...record,
      ...patch,
      state: nextState,
      version: record.version + 1,
      history: Object.freeze([
        ...record.history,
        Object.freeze({
          event: eventName,
          at: now,
          state: nextState
        })
      ]),
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: now
      })
    });

    this.#runHooks(eventName, updated);
    this.lessonStore.set(this.#key(record.tenantId, record.id), updated);
    this.#emit(eventName, updated);

    return updated;
  }

  #runHooks(action, record) {
    this.securityManager?.authorize?.({ action, record });
    this.privacyManager?.inspect?.({ action, record });
    this.complianceManager?.check?.({ action, record });
    this.governanceManager?.evaluate?.({ action, record });
    this.auditManager?.record?.({ action, record });
  }

  #emit(type, record) {
    this.eventBus?.publish?.({
      type,
      component: this.config.component,
      tenantId: record.tenantId,
      recordId: record.id,
      timestamp: this.#now(),
      payload: record
    });
  }

  #get(tenantId, lessonId) {
    this.#assertTenant(tenantId);
    const record = this.lessonStore.get(this.#key(tenantId, lessonId));
    if (!record) {
      throw new Error(`Lesson learned record not found: ${lessonId}`);
    }
    return record;
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('tenantId is required');
    }
  }

  #assertRequiredReference(ref, name) {
    if (!ref) {
      throw new Error(`${name} is required`);
    }
  }

  #assertState(record, allowedStates) {
    if (!allowedStates.includes(record.state)) {
      throw new Error(`Invalid lesson state transition from ${record.state}`);
    }
  }

  #key(tenantId, id) {
    return `${tenantId}:${id}`;
  }

  #now() {
    return this.clock?.now?.() || new Date().toISOString();
  }

  #id() {
    return this.idGenerator?.generate?.() || `lesson_${crypto.randomUUID()}`;
  }
}