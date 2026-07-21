'use strict';

const COMPONENT_ID =
  'AIKDecGrResLLRevPCRClsLLArchiveRevClosureManager';

const COMPONENT_VERSION = '1.0.0';

const COMPONENT_SCOPE =
  'knowledge-grant-resume-lessons-learned-review-post-closure-review-closure-lessons-learned-archive-review-closure';

const DEFAULT_STATE = Object.freeze({
  initialized: false,
  closed: false,
  tenantId: null,
  metadata: null,
  configuration: null,
  registryRef: null,
  createdAt: null,
  closedAt: null
});

class AIKDecGrResLLRevPCRClsLLArchiveRevClosureManager {
  constructor({
    tenantId,
    registry,
    metadataManager,
    configurationManager,
    eventBus,
    logger,
    auditTrail,
    clock = () => new Date().toISOString()
  } = {}) {
    this.componentId = COMPONENT_ID;
    this.version = COMPONENT_VERSION;
    this.scope = COMPONENT_SCOPE;

    this.registry = registry || null;
    this.metadataManager = metadataManager || null;
    this.configurationManager = configurationManager || null;
    this.eventBus = eventBus || null;
    this.logger = logger || null;
    this.auditTrail = auditTrail || null;
    this.clock = clock;

    this.state = Object.freeze({
      ...DEFAULT_STATE,
      tenantId: tenantId || null,
      createdAt: this.clock()
    });
  }

  initialize() {
    this.#assertNotInitialized();

    const metadata = this.#buildMetadata();
    const configuration = this.#loadConfiguration();
    const registryRef = this.#registerComponent(metadata);

    this.state = Object.freeze({
      ...this.state,
      initialized: true,
      metadata,
      configuration,
      registryRef
    });

    this.#emit('initialized', {
      componentId: this.componentId,
      scope: this.scope,
      tenantId: this.state.tenantId
    });

    return this.snapshot();
  }

  closeArchiveReview({
    archiveReviewRef,
    closureMetadata = {},
    previousManagerRef = 'AIKDecGrResLLRevPCRClsLLArchiveRevManager'
  } = {}) {
    this.#assertInitialized();
    this.#assertNotClosed();

    if (!archiveReviewRef) {
      throw new Error(
        `${COMPONENT_ID}: archiveReviewRef is required for archive review closure.`
      );
    }

    const closureRecord = Object.freeze({
      id: `${COMPONENT_ID}:${this.state.tenantId || 'global'}:${this.clock()}`,
      componentId: this.componentId,
      version: this.version,
      scope: this.scope,
      tenantId: this.state.tenantId,
      archiveReviewRef,
      previousManagerRef,
      closureMetadata: Object.freeze({ ...closureMetadata }),
      immutable: true,
      infrastructureOnly: true,
      createdAt: this.clock()
    });

    this.state = Object.freeze({
      ...this.state,
      closed: true,
      closedAt: closureRecord.createdAt
    });

    this.#audit('archive-review-closure-created', closureRecord);

    this.#emit('archive-review-closure-created', closureRecord);

    return closureRecord;
  }

  snapshot() {
    return Object.freeze({
      componentId: this.componentId,
      version: this.version,
      scope: this.scope,
      state: this.state
    });
  }

  serialize() {
    return JSON.stringify(this.snapshot());
  }

  #buildMetadata() {
    const metadata = Object.freeze({
      componentId: this.componentId,
      version: this.version,
      scope: this.scope,
      layer: 'AI Knowledge Layer',
      role: 'Technical infrastructure closure of lesson learned archive review',
      executionOrder: 'after:AIKDecGrResLLRevPCRClsLLArchiveRevManager',
      immutable: true,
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
      securityReady: true,
      privacyReady: true,
      forbiddenCapabilities: Object.freeze([
        'AI',
        'LLM',
        'Prompt',
        'RAG',
        'Embedding',
        'VectorDatabase',
        'NLP',
        'SemanticSearch',
        'PrimaryScoring',
        'PrimaryRanking',
        'PrimarySelection',
        'DecisionSupport',
        'BusinessLogic',
        'FunctionalApplicationRules'
      ])
    });

    if (this.metadataManager?.register) {
      this.metadataManager.register(metadata);
    }

    return metadata;
  }

  #loadConfiguration() {
    const configuration =
      this.configurationManager?.get?.(COMPONENT_ID) || {};

    return Object.freeze({
      ...configuration,
      componentId: this.componentId,
      version: this.version,
      readOnly: true,
      mutable: false
    });
  }

  #registerComponent(metadata) {
    if (!this.registry?.register) {
      return null;
    }

    return this.registry.register({
      componentId: this.componentId,
      version: this.version,
      scope: this.scope,
      metadata
    });
  }

  #emit(type, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(`${COMPONENT_ID}.${type}`, Object.freeze(payload));
    }

    if (this.logger?.info) {
      this.logger.info(`${COMPONENT_ID}.${type}`, payload);
    }
  }

  #audit(type, payload) {
    if (this.auditTrail?.record) {
      this.auditTrail.record({
        type,
        componentId: this.componentId,
        tenantId: this.state.tenantId,
        payload,
        createdAt: this.clock()
      });
    }
  }

  #assertInitialized() {
    if (!this.state.initialized) {
      throw new Error(`${COMPONENT_ID}: component is not initialized.`);
    }
  }

  #assertNotInitialized() {
    if (this.state.initialized) {
      throw new Error(`${COMPONENT_ID}: component is already initialized.`);
    }
  }

  #assertNotClosed() {
    if (this.state.closed) {
      throw new Error(`${COMPONENT_ID}: archive review closure is already closed.`);
    }
  }
}

module.exports = AIKDecGrResLLRevPCRClsLLArchiveRevClosureManager;