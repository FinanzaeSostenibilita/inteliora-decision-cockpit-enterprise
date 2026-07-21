/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * Component:
 * AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureManager
 *
 * Scope:
 * Technical closure of post-closure review for grant resume lessons learned review closure lifecycle.
 *
 * Strictly infrastructural.
 * No AI, LLM, Prompt, RAG, Embedding, NLP, Semantic Search, scoring, ranking,
 * primary selection, business decisioning or application business logic.
 */

export default class AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureManager {
  constructor({
    registry,
    metadataManager,
    configurationManager,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    clock,
    idGenerator,
    logger
  }) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.configurationManager = configurationManager;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.clock = clock;
    this.idGenerator = idGenerator;
    this.logger = logger;

    Object.freeze(this);
  }

  async closePostClosureReview({
    tenantId,
    operatorId,
    closureContext,
    upstreamReferences = {},
    downstreamReferences = {},
    technicalParameters = {},
    correlationId
  }) {
    await this.#validateTenant(tenantId);
    await this.#validateSecurity({ tenantId, operatorId });
    await this.#validatePrivacy({ tenantId, closureContext });

    const immutableUpstreamReferences = this.#freezeDeep({
      grantReferences: upstreamReferences.grantReferences || [],
      grantActivationReferences: upstreamReferences.grantActivationReferences || [],
      grantRevocationReferences: upstreamReferences.grantRevocationReferences || [],
      grantExpirationReferences: upstreamReferences.grantExpirationReferences || [],
      grantRenewalReferences: upstreamReferences.grantRenewalReferences || [],
      grantSuspensionReferences: upstreamReferences.grantSuspensionReferences || [],
      grantResumeReferences: upstreamReferences.grantResumeReferences || [],
      grantResumeVerificationReferences: upstreamReferences.grantResumeVerificationReferences || [],
      grantResumeClosureReferences: upstreamReferences.grantResumeClosureReferences || [],
      grantResumePostClosureReviewReferences: upstreamReferences.grantResumePostClosureReviewReferences || [],
      grantResumeLessonsLearnedReferences: upstreamReferences.grantResumeLessonsLearnedReferences || [],
      grantResumeLessonsLearnedReviewReferences: upstreamReferences.grantResumeLessonsLearnedReviewReferences || [],
      grantResumeLessonsLearnedReviewClosureReferences:
        upstreamReferences.grantResumeLessonsLearnedReviewClosureReferences || [],
      grantResumeLessonsLearnedReviewPostClosureReviewReferences:
        upstreamReferences.grantResumeLessonsLearnedReviewPostClosureReviewReferences || []
    });

    const immutableDownstreamReferences = this.#freezeDeep({
      grantEntitlementReferences: downstreamReferences.grantEntitlementReferences || [],
      grantAuthorizationReferences: downstreamReferences.grantAuthorizationReferences || [],
      grantPermissionReferences: downstreamReferences.grantPermissionReferences || [],
      grantAccessReferences: downstreamReferences.grantAccessReferences || [],
      grantRetrievalReferences: downstreamReferences.grantRetrievalReferences || [],
      grantQueryReferences: downstreamReferences.grantQueryReferences || [],
      grantIndexReferences: downstreamReferences.grantIndexReferences || [],
      grantCatalogReferences: downstreamReferences.grantCatalogReferences || [],
      grantBaseReferences: downstreamReferences.grantBaseReferences || [],
      grantResultReferences: downstreamReferences.grantResultReferences || []
    });

    const timestamp = this.clock.now();
    const closureId = this.idGenerator.generate();

    const metadata = this.#freezeDeep({
      component:
        'AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureManager',
      version: '1.0.0',
      tenantId,
      operatorId,
      correlationId,
      createdAt: timestamp,
      lifecycleState: 'TECHNICALLY_CLOSED',
      immutable: true,
      serializable: true,
      versionable: true
    });

    const closureRecord = this.#freezeDeep({
      id: closureId,
      type: 'KNOWLEDGE_GRANT_RESUME_LESSONS_LEARNED_REVIEW_POST_CLOSURE_REVIEW_CLOSURE_RECORD',
      tenantId,
      context: closureContext,
      profile: {
        closureMode: 'TECHNICAL_INFRASTRUCTURE_CLOSURE',
        mutability: 'IMMUTABLE_REFERENCES_ONLY',
        executionBoundary:
          'AFTER_AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewManager'
      },
      policies: await this.#loadPolicies(tenantId),
      classifications: {
        domain: 'AI_KNOWLEDGE_LAYER',
        category: 'GRANT_RESUME_LESSONS_LEARNED_REVIEW_POST_CLOSURE_REVIEW_CLOSURE',
        responsibility: 'INFRASTRUCTURE_TECHNICAL_CLOSURE'
      },
      state: {
        status: 'CLOSED',
        closedAt: timestamp,
        closedBy: operatorId
      },
      metadata,
      lifecycle: {
        validation: 'COMPLETED',
        extraction: 'COMPLETED',
        registration: 'COMPLETED',
        confirmation: 'COMPLETED',
        failure: null,
        rollback: null
      },
      ownership: {
        tenantId,
        operatorId,
        technicalOwner: 'AI_KNOWLEDGE_LAYER_INFRASTRUCTURE'
      },
      correlations: {
        correlationId
      },
      schemas: {
        recordSchema:
          'knowledge.grant.resume.lessons.learned.review.postClosureReview.closure.record.v1',
        contextSchema:
          'knowledge.grant.resume.lessons.learned.review.postClosureReview.closure.context.v1'
      },
      parameters: technicalParameters,
      scopes: {
        allowed: ['REFERENCE_CLOSURE', 'TECHNICAL_REGISTRATION', 'AUDIT_EVENT_EMISSION'],
        forbidden: ['AI_EXECUTION', 'BUSINESS_DECISIONING', 'PRIMARY_SCORING', 'PRIMARY_RANKING']
      },
      namespaces: {
        registry:
          'enterprise.ai.knowledge.grant.resume.lessonsLearned.review.postClosureReview.closure',
        events:
          'enterprise.ai.knowledge.events.grant.resume.lessonsLearned.review.postClosureReview.closure'
      },
      upstreamReferences: immutableUpstreamReferences,
      downstreamReferences: immutableDownstreamReferences,
      history: [
        {
          event: 'TECHNICAL_CLOSURE_CREATED',
          timestamp,
          operatorId
        }
      ],
      metrics: {
        upstreamReferenceGroups: Object.keys(immutableUpstreamReferences).length,
        downstreamReferenceGroups: Object.keys(immutableDownstreamReferences).length,
        closureLatencyMs: 0
      }
    });

    await this.#registerClosureRecord(closureRecord);
    await this.#emitClosureEvents(closureRecord);
    await this.#runHooks(closureRecord);

    this.logger?.info?.('Grant resume lessons learned review post-closure review closure completed', {
      tenantId,
      closureId,
      correlationId
    });

    return closureRecord;
  }

  async #validateTenant(tenantId) {
    if (!tenantId) {
      throw new Error('TENANT_ID_REQUIRED');
    }
  }

  async #validateSecurity({ tenantId, operatorId }) {
    if (!operatorId) {
      throw new Error('OPERATOR_ID_REQUIRED');
    }

    await this.securityManager?.assertTechnicalPermission?.({
      tenantId,
      operatorId,
      permission:
        'aiKnowledge.grantResume.lessonsLearned.review.postClosureReview.closure.close'
    });
  }

  async #validatePrivacy({ tenantId, closureContext }) {
    await this.privacyManager?.validateTechnicalContext?.({
      tenantId,
      context: closureContext,
      purpose: 'TECHNICAL_CLOSURE'
    });
  }

  async #loadPolicies(tenantId) {
    return this.#freezeDeep(
      (await this.configurationManager?.getPolicies?.({
        tenantId,
        namespace:
          'enterprise.ai.knowledge.grant.resume.lessonsLearned.review.postClosureReview.closure'
      })) || {}
    );
  }

  async #registerClosureRecord(record) {
    await this.registry.registerImmutableRecord({
      namespace:
        'enterprise.ai.knowledge.grant.resume.lessonsLearned.review.postClosureReview.closure',
      record
    });

    await this.metadataManager?.registerVersionMetadata?.({
      recordId: record.id,
      tenantId: record.tenantId,
      metadata: record.metadata
    });
  }

  async #emitClosureEvents(record) {
    await this.eventBus?.publish?.({
      topic:
        'enterprise.ai.knowledge.events.grant.resume.lessonsLearned.review.postClosureReview.closure.completed',
      payload: {
        recordId: record.id,
        tenantId: record.tenantId,
        correlationId: record.metadata.correlationId,
        timestamp: record.metadata.createdAt
      }
    });
  }

  async #runHooks(record) {
    await this.auditManager?.record?.({
      action: 'TECHNICAL_CLOSURE_COMPLETED',
      record
    });

    await this.governanceManager?.evaluateTechnicalClosure?.({ record });
    await this.complianceManager?.confirmTechnicalClosure?.({ record });
    await this.securityManager?.recordTechnicalClosure?.({ record });
    await this.privacyManager?.recordTechnicalClosure?.({ record });
  }

  #freezeDeep(value) {
    if (value === null || typeof value !== 'object') {
      return value;
    }

    Object.getOwnPropertyNames(value).forEach((property) => {
      const child = value[property];
      if (child && typeof child === 'object' && !Object.isFrozen(child)) {
        this.#freezeDeep(child);
      }
    });

    return Object.freeze(value);
  }
}