/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevManager
 *
 * Enterprise infrastructure manager dedicated exclusively to the technical
 * infrastructure review of lesson learned already managed by:
 *
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLManager
 */

export default class AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevManager {
  constructor({
    registry,
    metadataManager,
    configurationManager,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    observabilityManager,
    versionManager,
    tenantContext,
  } = {}) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.configurationManager = configurationManager;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.observabilityManager = observabilityManager;
    this.versionManager = versionManager;
    this.tenantContext = tenantContext;

    this.managerId =
      'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevManager';

    this.previousManagerId =
      'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLManager';

    Object.freeze(this);
  }

  getManagerMetadata() {
    return Object.freeze({
      id: this.managerId,
      type: 'enterprise-ai-knowledge-decision-grant-resume-lessons-learned-review-post-closure-review-closure-archive-review-closure-pcr-closure-lessons-learned-review-manager',
      layer: 'AI_KNOWLEDGE_LAYER',
      role: 'TECHNICAL_INFRASTRUCTURE_REVIEW',
      operatesAfter: this.previousManagerId,
      businessLogic: false,
      mutable: false,
      metadataDriven: true,
      registryDriven: true,
      configurationDriven: true,
      eventDriven: true,
      multiTenant: true,
      observable: true,
      serializable: true,
      versionable: true,
      governanceReady: true,
      complianceReady: true,
    });
  }

  async review(payload = {}) {
    const context = this.#buildExecutionContext(payload);

    await this.#emit('review.started', context);

    this.#assertPreviousManagerCompletion(payload);
    await this.#runGovernanceChecks(context);
    await this.#runComplianceChecks(context);

    const reviewResult = Object.freeze({
      managerId: this.managerId,
      previousManagerId: this.previousManagerId,
      tenantId: context.tenantId,
      correlationId: context.correlationId,
      reviewed: true,
      reviewScope: 'TECHNICAL_INFRASTRUCTURE_ONLY',
      businessDecisionProduced: false,
      businessDataMutated: false,
      timestamp: context.timestamp,
      metadata: this.getManagerMetadata(),
      inputReference: payload?.reference ?? null,
    });

    await this.#registerReview(reviewResult);
    await this.#audit(reviewResult);
    await this.#observe(reviewResult);
    await this.#version(reviewResult);

    await this.#emit('review.completed', reviewResult);

    return reviewResult;
  }

  #buildExecutionContext(payload) {
    return Object.freeze({
      managerId: this.managerId,
      previousManagerId: this.previousManagerId,
      tenantId:
        payload?.tenantId ??
        this.tenantContext?.tenantId ??
        'default-enterprise-tenant',
      correlationId:
        payload?.correlationId ??
        `corr_${this.managerId}_${Date.now()}`,
      timestamp: new Date().toISOString(),
    });
  }

  #assertPreviousManagerCompletion(payload) {
    const completedBy = payload?.completedBy ?? payload?.previousManagerId;

    if (completedBy !== this.previousManagerId) {
      throw new Error(
        `${this.managerId} can operate only after ${this.previousManagerId}`
      );
    }
  }

  async #runGovernanceChecks(context) {
    if (this.governanceManager?.validateExecution) {
      await this.governanceManager.validateExecution({
        managerId: this.managerId,
        context,
      });
    }
  }

  async #runComplianceChecks(context) {
    if (this.complianceManager?.validateExecution) {
      await this.complianceManager.validateExecution({
        managerId: this.managerId,
        context,
      });
    }
  }

  async #registerReview(reviewResult) {
    if (this.registry?.register) {
      await this.registry.register(this.managerId, reviewResult);
    }

    if (this.metadataManager?.registerMetadata) {
      await this.metadataManager.registerMetadata(
        this.managerId,
        reviewResult.metadata
      );
    }
  }

  async #audit(reviewResult) {
    if (this.auditManager?.record) {
      await this.auditManager.record({
        action: 'LESSONS_LEARNED_INFRASTRUCTURE_REVIEW_COMPLETED',
        managerId: this.managerId,
        payload: reviewResult,
      });
    }
  }

  async #observe(reviewResult) {
    if (this.observabilityManager?.recordMetric) {
      await this.observabilityManager.recordMetric({
        name: 'lessons_learned_infrastructure_review_completed',
        managerId: this.managerId,
        tenantId: reviewResult.tenantId,
        value: 1,
      });
    }
  }

  async #version(reviewResult) {
    if (this.versionManager?.recordVersion) {
      await this.versionManager.recordVersion({
        managerId: this.managerId,
        entity: 'LESSONS_LEARNED_INFRASTRUCTURE_REVIEW',
        payload: reviewResult,
      });
    }
  }

  async #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      await this.eventBus.emit(`${this.managerId}.${eventName}`, payload);
    }
  }

  serialize() {
    return Object.freeze({
      managerId: this.managerId,
      previousManagerId: this.previousManagerId,
      metadata: this.getManagerMetadata(),
    });
  }
}