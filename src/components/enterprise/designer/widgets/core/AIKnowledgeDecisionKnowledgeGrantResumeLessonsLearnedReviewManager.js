/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * Component:
 * AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewManager
 *
 * Scope:
 * Technical infrastructure-only review manager for grant resume lessons learned records.
 */

export default class AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewManager {
  constructor({
    registry,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    metadataManager,
    configurationManager,
    versionManager,
    logger
  }) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.metadataManager = metadataManager;
    this.configurationManager = configurationManager;
    this.versionManager = versionManager;
    this.logger = logger;

    Object.freeze(this);
  }

  async createLessonsLearnedReviewRecord(input) {
    await this.validateInput(input);

    const record = Object.freeze({
      id: input.id,
      tenantId: input.tenantId,
      context: Object.freeze(input.context || {}),
      profile: Object.freeze(input.profile || {}),
      policy: Object.freeze(input.policy || {}),
      classification: Object.freeze(input.classification || {}),
      state: Object.freeze({
        status: 'REGISTERED',
        lifecycle: 'GRANT_RESUME_LESSONS_LEARNED_REVIEW'
      }),
      metadata: Object.freeze({
        ...input.metadata,
        version: this.versionManager?.getCurrentVersion?.(),
        createdAt: new Date().toISOString()
      }),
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
      history: Object.freeze([]),
      events: Object.freeze([]),
      metrics: Object.freeze(input.metrics || {})
    });

    await this.registry.register(record.id, record);

    await this.emitTechnicalHooks(record, 'GRANT_RESUME_LESSONS_LEARNED_REVIEW_REGISTERED');

    return record;
  }

  async validateInput(input) {
    if (!input?.id) throw new Error('Missing lessons learned review record id');
    if (!input?.tenantId) throw new Error('Missing tenant id');
    if (!input?.references?.grantResumeLessonsLearned) {
      throw new Error('Missing upstream grant resume lessons learned reference');
    }

    await this.securityManager?.validateTenantAccess?.(input.tenantId);
    await this.privacyManager?.validateMetadataBoundary?.(input.metadata);
    await this.complianceManager?.validateTechnicalRegistration?.(input);
    await this.governanceManager?.validateImmutableReferences?.(input.references);
  }

  async extractTechnicalReview(recordId) {
    const record = await this.registry.get(recordId);
    if (!record) throw new Error('Lessons learned review record not found');

    const extracted = Object.freeze({
      recordId,
      tenantId: record.tenantId,
      extractedAt: new Date().toISOString(),
      references: record.references,
      metadata: record.metadata,
      classification: record.classification
    });

    await this.emitTechnicalHooks(record, 'GRANT_RESUME_LESSONS_LEARNED_REVIEW_EXTRACTED');

    return extracted;
  }

  async confirmTechnicalReview(recordId) {
    const record = await this.registry.get(recordId);
    if (!record) throw new Error('Lessons learned review record not found');

    const confirmation = Object.freeze({
      recordId,
      tenantId: record.tenantId,
      status: 'CONFIRMED',
      confirmedAt: new Date().toISOString(),
      version: this.versionManager?.getCurrentVersion?.()
    });

    await this.emitTechnicalHooks(record, 'GRANT_RESUME_LESSONS_LEARNED_REVIEW_CONFIRMED');

    return confirmation;
  }

  async registerFailure(recordId, failureMetadata = {}) {
    const record = await this.registry.get(recordId);
    if (!record) throw new Error('Lessons learned review record not found');

    const failure = Object.freeze({
      recordId,
      tenantId: record.tenantId,
      status: 'FAILED',
      failureMetadata: Object.freeze(failureMetadata),
      failedAt: new Date().toISOString()
    });

    await this.emitTechnicalHooks(record, 'GRANT_RESUME_LESSONS_LEARNED_REVIEW_FAILED');

    return failure;
  }

  async rollbackTechnicalReview(recordId, rollbackMetadata = {}) {
    const record = await this.registry.get(recordId);
    if (!record) throw new Error('Lessons learned review record not found');

    const rollback = Object.freeze({
      recordId,
      tenantId: record.tenantId,
      status: 'ROLLED_BACK',
      rollbackMetadata: Object.freeze(rollbackMetadata),
      rolledBackAt: new Date().toISOString()
    });

    await this.emitTechnicalHooks(record, 'GRANT_RESUME_LESSONS_LEARNED_REVIEW_ROLLED_BACK');

    return rollback;
  }

  async emitTechnicalHooks(record, eventType) {
    await this.auditManager?.record?.(eventType, record);
    await this.governanceManager?.record?.(eventType, record);
    await this.complianceManager?.record?.(eventType, record);
    await this.securityManager?.record?.(eventType, record);
    await this.privacyManager?.record?.(eventType, record);

    await this.eventBus?.publish?.(eventType, {
      id: record.id,
      tenantId: record.tenantId,
      metadata: record.metadata,
      references: record.references
    });

    this.logger?.info?.(eventType, { id: record.id, tenantId: record.tenantId });
  }

  serialize(record) {
    return JSON.stringify(record);
  }

  deserialize(payload) {
    return Object.freeze(JSON.parse(payload));
  }
}