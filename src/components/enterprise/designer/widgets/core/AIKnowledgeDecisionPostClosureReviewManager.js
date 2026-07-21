/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionPostClosureReviewManager.js
 *
 * Enterprise technical manager for post-closure review records
 * related to already closed resolution records.
 *
 * Scope:
 * - Infrastructure-only
 * - Registry-driven
 * - Metadata-driven
 * - Configuration-driven
 * - Event-driven
 * - Immutable records
 * - Multi-tenant
 * - Observable
 * - Governance / Compliance / Security / Privacy ready
 *
 * Exclusions:
 * - No AI
 * - No LLM
 * - No prompt logic
 * - No RAG
 * - No embeddings
 * - No vector database
 * - No NLP
 * - No semantic search
 * - No primary scoring
 * - No primary ranking
 * - No business logic
 * - No functional application rules
 */

class AIKnowledgeDecisionPostClosureReviewManager {
  constructor({
    registry,
    eventBus,
    metadataManager,
    policyManager,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    monitoringManager,
    observabilityManager,
    configuration = {},
    clock = () => new Date()
  } = {}) {
    this.registry = registry || null;
    this.eventBus = eventBus || null;
    this.metadataManager = metadataManager || null;
    this.policyManager = policyManager || null;
    this.auditManager = auditManager || null;
    this.governanceManager = governanceManager || null;
    this.complianceManager = complianceManager || null;
    this.securityManager = securityManager || null;
    this.privacyManager = privacyManager || null;
    this.monitoringManager = monitoringManager || null;
    this.observabilityManager = observabilityManager || null;
    this.clock = clock;

    this.configuration = Object.freeze({
      componentName: 'AIKnowledgeDecisionPostClosureReviewManager',
      componentVersion: '1.0.0',
      immutableRecords: true,
      multiTenant: true,
      requireClosureReference: true,
      requireVerificationReference: true,
      requireResolutionReference: true,
      requireKnownErrorReference: false,
      requireProblemReference: false,
      requireIncidentReference: false,
      requireTechnicalOwner: true,
      allowRecordMutation: false,
      allowedStates: Object.freeze([
        'DRAFT',
        'REGISTERED',
        'UNDER_REVIEW',
        'VALIDATED',
        'COMPLETED',
        'ARCHIVED',
        'REJECTED'
      ]),
      allowedClassifications: Object.freeze([
        'TECHNICAL_COMPLETION_REVIEW',
        'INFRASTRUCTURE_CONSISTENCY_REVIEW',
        'LIFECYCLE_FINALIZATION_REVIEW',
        'EVIDENCE_COMPLETENESS_REVIEW',
        'CONTROL_CHECKPOINT_REVIEW',
        'POST_CLOSURE_OBSERVATION_REVIEW'
      ]),
      ...configuration
    });

    this.reviewRecords = new Map();
    this.reviewHistory = new Map();
    this.reviewMetrics = new Map();

    Object.freeze(this);
  }

  createPostClosureReviewRecord({
    tenantId,
    reviewId,
    closureRecordRef,
    verificationRecordRef,
    resolutionRecordRef,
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
    classification = 'TECHNICAL_COMPLETION_REVIEW',
    owner,
    metadata = {},
    evidenceReferences = [],
    checkpoints = [],
    criteria = [],
    correlations = []
  }) {
    this.#assertTenant(tenantId);
    this.#assertRequired(reviewId, 'reviewId');
    this.#assertRequired(owner, 'owner');

    if (this.reviewRecords.has(reviewId)) {
      throw new Error(`Post-closure review record already exists: ${reviewId}`);
    }

    this.#assertAllowedClassification(classification);
    this.#assertRequiredReferences({
      closureRecordRef,
      verificationRecordRef,
      resolutionRecordRef
    });

    const timestamp = this.#timestamp();

    const record = this.#freeze({
      id: reviewId,
      tenantId,
      type: 'POST_CLOSURE_REVIEW_RECORD',
      state: 'REGISTERED',
      classification,
      context: this.#clone(context),
      profile: this.#clone(profile),
      policy: this.#clone(policy),
      owner: this.#clone(owner),
      metadata: this.#mergeMetadata(metadata, timestamp),
      references: this.#freeze({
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
        decisionSupportOutputRef
      }),
      procedures: this.#freeze([]),
      criteria: this.#freeze(criteria),
      validations: this.#freeze([]),
      observations: this.#freeze([]),
      findings: this.#freeze([]),
      recommendations: this.#freeze([]),
      evidenceReferences: this.#freeze(evidenceReferences),
      checkpoints: this.#freeze(checkpoints),
      outcomes: this.#freeze([]),
      summaries: this.#freeze([]),
      correlations: this.#freeze(correlations),
      lifecycle: this.#freeze({
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null,
        archivedAt: null
      }),
      version: 1
    });

    this.reviewRecords.set(reviewId, record);
    this.reviewHistory.set(reviewId, this.#freeze([
      this.#historyEvent('POST_CLOSURE_REVIEW_REGISTERED', timestamp, owner)
    ]));

    this.#emit('postClosureReview.registered', record);
    this.#audit('POST_CLOSURE_REVIEW_REGISTERED', record);
    this.#observe('post_closure_review_registered', record);

    return record;
  }

  startReview({ reviewId, actor, procedure = {} }) {
    return this.#transition({
      reviewId,
      actor,
      nextState: 'UNDER_REVIEW',
      eventType: 'POST_CLOSURE_REVIEW_STARTED',
      patch: {
        procedures: previous => [...previous, this.#withTimestamp(procedure)]
      }
    });
  }

  addValidation({ reviewId, actor, validation }) {
    this.#assertRequired(validation, 'validation');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'validations',
      item: validation,
      eventType: 'POST_CLOSURE_REVIEW_VALIDATION_ADDED'
    });
  }

  addObservation({ reviewId, actor, observation }) {
    this.#assertRequired(observation, 'observation');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'observations',
      item: observation,
      eventType: 'POST_CLOSURE_REVIEW_OBSERVATION_ADDED'
    });
  }

  addFinding({ reviewId, actor, finding }) {
    this.#assertRequired(finding, 'finding');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'findings',
      item: finding,
      eventType: 'POST_CLOSURE_REVIEW_FINDING_ADDED'
    });
  }

  addInfrastructureRecommendation({ reviewId, actor, recommendation }) {
    this.#assertRequired(recommendation, 'recommendation');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'recommendations',
      item: recommendation,
      eventType: 'POST_CLOSURE_REVIEW_RECOMMENDATION_ADDED'
    });
  }

  addEvidenceReference({ reviewId, actor, evidenceReference }) {
    this.#assertRequired(evidenceReference, 'evidenceReference');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'evidenceReferences',
      item: evidenceReference,
      eventType: 'POST_CLOSURE_REVIEW_EVIDENCE_REFERENCE_ADDED'
    });
  }

  addCheckpoint({ reviewId, actor, checkpoint }) {
    this.#assertRequired(checkpoint, 'checkpoint');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'checkpoints',
      item: checkpoint,
      eventType: 'POST_CLOSURE_REVIEW_CHECKPOINT_ADDED'
    });
  }

  addOutcome({ reviewId, actor, outcome }) {
    this.#assertRequired(outcome, 'outcome');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'outcomes',
      item: outcome,
      eventType: 'POST_CLOSURE_REVIEW_OUTCOME_ADDED'
    });
  }

  addSummary({ reviewId, actor, summary }) {
    this.#assertRequired(summary, 'summary');

    return this.#appendTechnicalItem({
      reviewId,
      actor,
      field: 'summaries',
      item: summary,
      eventType: 'POST_CLOSURE_REVIEW_SUMMARY_ADDED'
    });
  }

  validateReview({ reviewId, actor, validationSummary = {} }) {
    return this.#transition({
      reviewId,
      actor,
      nextState: 'VALIDATED',
      eventType: 'POST_CLOSURE_REVIEW_VALIDATED',
      patch: {
        validations: previous => [
          ...previous,
          this.#withTimestamp({
            type: 'TECHNICAL_POST_CLOSURE_VALIDATION',
            ...validationSummary
          })
        ]
      }
    });
  }

  completeReview({ reviewId, actor, completionSummary = {} }) {
    return this.#transition({
      reviewId,
      actor,
      nextState: 'COMPLETED',
      eventType: 'POST_CLOSURE_REVIEW_COMPLETED',
      patch: {
        summaries: previous => [
          ...previous,
          this.#withTimestamp({
            type: 'TECHNICAL_POST_CLOSURE_COMPLETION_SUMMARY',
            ...completionSummary
          })
        ],
        lifecycle: previous => ({
          ...previous,
          completedAt: this.#timestamp()
        })
      }
    });
  }

  archiveReview({ reviewId, actor, archiveMetadata = {} }) {
    return this.#transition({
      reviewId,
      actor,
      nextState: 'ARCHIVED',
      eventType: 'POST_CLOSURE_REVIEW_ARCHIVED',
      patch: {
        metadata: previous => ({
          ...previous,
          archive: this.#withTimestamp(archiveMetadata)
        }),
        lifecycle: previous => ({
          ...previous,
          archivedAt: this.#timestamp()
        })
      }
    });
  }

  rejectReview({ reviewId, actor, reason = {} }) {
    return this.#transition({
      reviewId,
      actor,
      nextState: 'REJECTED',
      eventType: 'POST_CLOSURE_REVIEW_REJECTED',
      patch: {
        outcomes: previous => [
          ...previous,
          this.#withTimestamp({
            type: 'TECHNICAL_REVIEW_REJECTION',
            ...reason
          })
        ]
      }
    });
  }

  getReviewRecord(reviewId) {
    this.#assertRequired(reviewId, 'reviewId');
    return this.reviewRecords.get(reviewId) || null;
  }

  getReviewHistory(reviewId) {
    this.#assertRequired(reviewId, 'reviewId');
    return this.reviewHistory.get(reviewId) || this.#freeze([]);
  }

  listReviewRecords({ tenantId, state = null, classification = null } = {}) {
    const records = Array.from(this.reviewRecords.values());

    return records.filter(record => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (state && record.state !== state) return false;
      if (classification && record.classification !== classification) return false;
      return true;
    });
  }

  getMetrics({ tenantId = null } = {}) {
    const records = this.listReviewRecords({ tenantId });

    const metrics = {
      total: records.length,
      byState: {},
      byClassification: {},
      completed: 0,
      archived: 0,
      rejected: 0
    };

    for (const record of records) {
      metrics.byState[record.state] = (metrics.byState[record.state] || 0) + 1;
      metrics.byClassification[record.classification] =
        (metrics.byClassification[record.classification] || 0) + 1;

      if (record.state === 'COMPLETED') metrics.completed += 1;
      if (record.state === 'ARCHIVED') metrics.archived += 1;
      if (record.state === 'REJECTED') metrics.rejected += 1;
    }

    return this.#freeze(metrics);
  }

  serializeReview(reviewId) {
    const record = this.getReviewRecord(reviewId);

    if (!record) {
      throw new Error(`Post-closure review record not found: ${reviewId}`);
    }

    return JSON.stringify(record);
  }

  hydrateReview(serializedRecord) {
    const parsed = JSON.parse(serializedRecord);

    this.#assertRequired(parsed.id, 'serializedRecord.id');
    this.#assertTenant(parsed.tenantId);

    if (this.reviewRecords.has(parsed.id)) {
      throw new Error(`Cannot hydrate duplicate post-closure review record: ${parsed.id}`);
    }

    const hydrated = this.#freeze(parsed);

    this.reviewRecords.set(hydrated.id, hydrated);
    this.reviewHistory.set(
      hydrated.id,
      this.#freeze([
        this.#historyEvent('POST_CLOSURE_REVIEW_HYDRATED', this.#timestamp(), {
          type: 'SYSTEM'
        })
      ])
    );

    this.#emit('postClosureReview.hydrated', hydrated);
    this.#observe('post_closure_review_hydrated', hydrated);

    return hydrated;
  }

  #appendTechnicalItem({ reviewId, actor, field, item, eventType }) {
    return this.#transition({
      reviewId,
      actor,
      nextState: null,
      eventType,
      patch: {
        [field]: previous => [
          ...previous,
          this.#withTimestamp(item)
        ]
      }
    });
  }

  #transition({ reviewId, actor, nextState, eventType, patch = {} }) {
    this.#assertRequired(reviewId, 'reviewId');
    this.#assertRequired(actor, 'actor');

    const current = this.reviewRecords.get(reviewId);

    if (!current) {
      throw new Error(`Post-closure review record not found: ${reviewId}`);
    }

    if (nextState) {
      this.#assertAllowedState(nextState);
    }

    const timestamp = this.#timestamp();

    const updated = {
      ...current,
      state: nextState || current.state,
      lifecycle: {
        ...current.lifecycle,
        updatedAt: timestamp
      },
      version: current.version + 1
    };

    for (const [key, transformer] of Object.entries(patch)) {
      updated[key] = transformer(current[key]);
    }

    const immutableUpdated = this.#freeze(updated);

    this.reviewRecords.set(reviewId, immutableUpdated);

    const history = this.reviewHistory.get(reviewId) || [];
    this.reviewHistory.set(
      reviewId,
      this.#freeze([
        ...history,
        this.#historyEvent(eventType, timestamp, actor)
      ])
    );

    this.#emit(eventType, immutableUpdated);
    this.#audit(eventType, immutableUpdated);
    this.#observe(eventType, immutableUpdated);

    return immutableUpdated;
  }

  #assertRequired(value, name) {
    if (value === undefined || value === null || value === '') {
      throw new Error(`Missing required field: ${name}`);
    }
  }

  #assertTenant(tenantId) {
    this.#assertRequired(tenantId, 'tenantId');
  }

  #assertAllowedState(state) {
    if (!this.configuration.allowedStates.includes(state)) {
      throw new Error(`Unsupported post-closure review state: ${state}`);
    }
  }

  #assertAllowedClassification(classification) {
    if (!this.configuration.allowedClassifications.includes(classification)) {
      throw new Error(`Unsupported post-closure review classification: ${classification}`);
    }
  }

  #assertRequiredReferences({
    closureRecordRef,
    verificationRecordRef,
    resolutionRecordRef
  }) {
    if (this.configuration.requireClosureReference) {
      this.#assertRequired(closureRecordRef, 'closureRecordRef');
    }

    if (this.configuration.requireVerificationReference) {
      this.#assertRequired(verificationRecordRef, 'verificationRecordRef');
    }

    if (this.configuration.requireResolutionReference) {
      this.#assertRequired(resolutionRecordRef, 'resolutionRecordRef');
    }
  }

  #mergeMetadata(metadata, timestamp) {
    return this.#freeze({
      ...metadata,
      component: this.configuration.componentName,
      componentVersion: this.configuration.componentVersion,
      createdAt: timestamp,
      technicalOnly: true,
      immutable: true
    });
  }

  #historyEvent(type, timestamp, actor) {
    return this.#freeze({
      type,
      timestamp,
      actor: this.#clone(actor)
    });
  }

  #withTimestamp(payload) {
    return this.#freeze({
      ...this.#clone(payload),
      timestamp: this.#timestamp()
    });
  }

  #timestamp() {
    return this.clock().toISOString();
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, payload);
    }
  }

  #audit(action, record) {
    if (this.auditManager && typeof this.auditManager.record === 'function') {
      this.auditManager.record({
        action,
        component: this.configuration.componentName,
        recordId: record.id,
        tenantId: record.tenantId,
        timestamp: this.#timestamp()
      });
    }
  }

  #observe(eventName, record) {
    if (this.observabilityManager && typeof this.observabilityManager.observe === 'function') {
      this.observabilityManager.observe({
        eventName,
        component: this.configuration.componentName,
        recordId: record.id,
        tenantId: record.tenantId,
        state: record.state,
        timestamp: this.#timestamp()
      });
    }

    if (this.monitoringManager && typeof this.monitoringManager.increment === 'function') {
      this.monitoringManager.increment(eventName);
    }
  }

  #clone(value) {
    if (value === undefined || value === null) return value;
    return JSON.parse(JSON.stringify(value));
  }

  #freeze(value) {
    if (Array.isArray(value)) {
      return Object.freeze(value.map(item => this.#freeze(item)));
    }

    if (value && typeof value === 'object') {
      const frozen = {};

      for (const [key, item] of Object.entries(value)) {
        frozen[key] = this.#freeze(item);
      }

      return Object.freeze(frozen);
    }

    return value;
  }
}

export default AIKnowledgeDecisionPostClosureReviewManager;