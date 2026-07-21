/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * FILE:
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureManager.js
 *
 * RESPONSABILITÀ:
 * Chiusura tecnica infrastrutturale della revisione tecnica delle lesson learned
 * già gestita da:
 *
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevManager
 *
 * Il componente opera esclusivamente dopo il manager precedente.
 */

const COMPONENT_NAME =
  'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureManager';

const COMPONENT_VERSION = '1.0.0';

const COMPONENT_SCOPE =
  'enterprise.ai.core.knowledge.decision.grant.resume.lessons-learned.review.post-closure-review.closure.archive-review.closure.post-closure-review.closure.lessons-learned-review.closure';

const COMPONENT_STAGE =
  'LL_REV_TECHNICAL_INFRASTRUCTURAL_CLOSURE';

const REQUIRED_PREVIOUS_MANAGER =
  'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevManager';

const DEFAULT_STATUS = Object.freeze({
  initialized: 'INITIALIZED',
  validated: 'VALIDATED',
  closed: 'CLOSED',
  rejected: 'REJECTED',
  failed: 'FAILED',
});

class AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureManager {
  constructor({
    registry,
    metadataManager,
    configurationManager,
    eventBus,
    logger,
    tenantContext,
    governanceContext,
    complianceContext,
    observabilityManager,
  } = {}) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.configurationManager = configurationManager;
    this.eventBus = eventBus;
    this.logger = logger;
    this.tenantContext = tenantContext;
    this.governanceContext = governanceContext;
    this.complianceContext = complianceContext;
    this.observabilityManager = observabilityManager;

    this.componentName = COMPONENT_NAME;
    this.componentVersion = COMPONENT_VERSION;
    this.componentScope = COMPONENT_SCOPE;
    this.componentStage = COMPONENT_STAGE;
    this.requiredPreviousManager = REQUIRED_PREVIOUS_MANAGER;

    Object.freeze(this);
  }

  getMetadata() {
    return Object.freeze({
      name: this.componentName,
      version: this.componentVersion,
      scope: this.componentScope,
      stage: this.componentStage,
      requiredPreviousManager: this.requiredPreviousManager,
      immutable: true,
      infrastructureOnly: true,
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

  validateInput(payload = {}) {
    const errors = [];

    if (!payload || typeof payload !== 'object') {
      errors.push('Payload non valido.');
    }

    if (!payload.previousManager || payload.previousManager !== this.requiredPreviousManager) {
      errors.push(
        `Il componente deve operare esclusivamente dopo ${this.requiredPreviousManager}.`
      );
    }

    if (!payload.lessonLearnedReviewTechnicalRecord) {
      errors.push('Record tecnico della revisione lesson learned mancante.');
    }

    if (!payload.tenantId) {
      errors.push('tenantId mancante.');
    }

    if (!payload.correlationId) {
      errors.push('correlationId mancante.');
    }

    return Object.freeze({
      valid: errors.length === 0,
      errors,
    });
  }

  buildClosureRecord(payload = {}) {
    const timestamp = new Date().toISOString();

    return Object.freeze({
      id: payload.closureId || `${COMPONENT_NAME}:${payload.correlationId}`,
      component: this.getMetadata(),
      status: DEFAULT_STATUS.closed,
      tenantId: payload.tenantId,
      correlationId: payload.correlationId,
      previousManager: payload.previousManager,
      closedAt: timestamp,
      closureType: 'TECHNICAL_INFRASTRUCTURAL_LESSON_LEARNED_REVIEW_CLOSURE',
      sourceRecord: payload.lessonLearnedReviewTechnicalRecord,
      governanceContext: payload.governanceContext || this.governanceContext || null,
      complianceContext: payload.complianceContext || this.complianceContext || null,
      metadata: Object.freeze({
        immutable: true,
        archived: false,
        closureValidated: true,
        technicalClosureOnly: true,
        businessMutationAllowed: false,
        downstreamEligible: true,
      }),
    });
  }

  registerClosure(closureRecord) {
    if (this.registry && typeof this.registry.register === 'function') {
      this.registry.register({
        key: closureRecord.id,
        type: COMPONENT_STAGE,
        value: closureRecord,
      });
    }

    return closureRecord;
  }

  emitClosureEvent(closureRecord) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit('inteliora.ai.ll-review.technical-closure.completed', {
        component: COMPONENT_NAME,
        tenantId: closureRecord.tenantId,
        correlationId: closureRecord.correlationId,
        closureId: closureRecord.id,
        status: closureRecord.status,
        timestamp: closureRecord.closedAt,
      });
    }

    return closureRecord;
  }

  observeClosure(closureRecord) {
    if (
      this.observabilityManager &&
      typeof this.observabilityManager.record === 'function'
    ) {
      this.observabilityManager.record({
        component: COMPONENT_NAME,
        stage: COMPONENT_STAGE,
        tenantId: closureRecord.tenantId,
        correlationId: closureRecord.correlationId,
        status: closureRecord.status,
        timestamp: closureRecord.closedAt,
      });
    }

    return closureRecord;
  }

  close(payload = {}) {
    const validation = this.validateInput(payload);

    if (!validation.valid) {
      const rejectedRecord = Object.freeze({
        component: this.getMetadata(),
        status: DEFAULT_STATUS.rejected,
        tenantId: payload.tenantId || null,
        correlationId: payload.correlationId || null,
        errors: validation.errors,
        rejectedAt: new Date().toISOString(),
      });

      if (this.logger && typeof this.logger.warn === 'function') {
        this.logger.warn(`${COMPONENT_NAME} rejected payload`, rejectedRecord);
      }

      return rejectedRecord;
    }

    try {
      const closureRecord = this.buildClosureRecord(payload);

      this.registerClosure(closureRecord);
      this.emitClosureEvent(closureRecord);
      this.observeClosure(closureRecord);

      return closureRecord;
    } catch (error) {
      const failedRecord = Object.freeze({
        component: this.getMetadata(),
        status: DEFAULT_STATUS.failed,
        tenantId: payload.tenantId || null,
        correlationId: payload.correlationId || null,
        error: error.message,
        failedAt: new Date().toISOString(),
      });

      if (this.logger && typeof this.logger.error === 'function') {
        this.logger.error(`${COMPONENT_NAME} failed`, failedRecord);
      }

      return failedRecord;
    }
  }

  serialize(record) {
    return JSON.stringify({
      component: this.getMetadata(),
      record,
    });
  }

  static get componentName() {
    return COMPONENT_NAME;
  }

  static get componentVersion() {
    return COMPONENT_VERSION;
  }

  static get requiredPreviousManager() {
    return REQUIRED_PREVIOUS_MANAGER;
  }
}

export default AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureManager;