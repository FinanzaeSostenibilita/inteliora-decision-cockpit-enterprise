/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * File:
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsManager.js
 *
 * Responsibility:
 * Enterprise infrastructure manager dedicated exclusively to the technical
 * closure of the post-closure review of the closure of the archive review
 * of lesson learned records.
 *
 * This manager must run strictly after:
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRManager
 */

const COMPONENT_ID =
  'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsManager';

const COMPONENT_VERSION = '1.0.0';

const COMPONENT_PHASE =
  'knowledge.decision.grant.resume.lessons-learned.review.post-closure-review.closure.lessons-learned.archive.review.closure.post-closure-review.closure';

const REQUIRED_PREVIOUS_MANAGER =
  'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRManager';

const DEFAULT_STATUS = Object.freeze({
  PENDING: 'PENDING',
  READY: 'READY',
  CLOSED: 'CLOSED',
  SKIPPED: 'SKIPPED',
  FAILED: 'FAILED',
});

class AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsManager {
  constructor({
    registry,
    metadataManager,
    configurationManager,
    eventBus,
    auditManager,
    complianceManager,
    governanceManager,
    observabilityManager,
    tenantManager,
    serializationManager,
    versionManager,
    clock,
  } = {}) {
    this.registry = registry || null;
    this.metadataManager = metadataManager || null;
    this.configurationManager = configurationManager || null;
    this.eventBus = eventBus || null;
    this.auditManager = auditManager || null;
    this.complianceManager = complianceManager || null;
    this.governanceManager = governanceManager || null;
    this.observabilityManager = observabilityManager || null;
    this.tenantManager = tenantManager || null;
    this.serializationManager = serializationManager || null;
    this.versionManager = versionManager || null;
    this.clock = clock || (() => new Date().toISOString());

    this.componentId = COMPONENT_ID;
    this.componentVersion = COMPONENT_VERSION;
    this.componentPhase = COMPONENT_PHASE;
    this.requiredPreviousManager = REQUIRED_PREVIOUS_MANAGER;

    this.status = DEFAULT_STATUS.PENDING;
    this.closedRecords = Object.freeze([]);
  }

  getMetadata() {
    return Object.freeze({
      componentId: this.componentId,
      componentVersion: this.componentVersion,
      componentPhase: this.componentPhase,
      requiredPreviousManager: this.requiredPreviousManager,
      responsibility:
        'Technical infrastructure closure of the post-closure review phase managed by the previous archive review closure post-closure review manager.',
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
    });
  }

  async initialize(context = {}) {
    const initializedAt = this.clock();

    await this.#emit('manager.initializing', {
      context,
      initializedAt,
    });

    await this.#assertPreviousManagerCompleted(context);
    await this.#registerComponent(context);
    await this.#applyGovernance(context);
    await this.#applyCompliance(context);

    this.status = DEFAULT_STATUS.READY;

    await this.#observe('initialized', {
      status: this.status,
      initializedAt,
    });

    await this.#emit('manager.initialized', {
      status: this.status,
      initializedAt,
    });

    return this.#snapshot();
  }

  async closePostClosureReviewClosure(input = {}) {
    const startedAt = this.clock();

    await this.#assertReady();
    await this.#assertPreviousManagerCompleted(input);

    await this.#emit('closure.started', {
      startedAt,
      input,
    });

    const tenantContext = await this.#resolveTenant(input);
    const configuration = await this.#resolveConfiguration(input);
    const records = this.#normalizeRecords(input.records);

    const closedRecords = records.map((record, index) =>
      Object.freeze({
        id: record.id || `${this.componentId}.${index}`,
        sourceManager: this.requiredPreviousManager,
        closureManager: this.componentId,
        phase: this.componentPhase,
        tenantId: tenantContext.tenantId,
        status: DEFAULT_STATUS.CLOSED,
        closedAt: this.clock(),
        metadata: Object.freeze({
          ...record.metadata,
          closureSequence: index + 1,
          configurationVersion: configuration.version || null,
          componentVersion: this.componentVersion,
        }),
        payload: Object.freeze({
          ...record.payload,
        }),
      })
    );

    this.closedRecords = Object.freeze(closedRecords);
    this.status = DEFAULT_STATUS.CLOSED;

    await this.#audit('closure.completed', {
      recordsCount: closedRecords.length,
      tenantId: tenantContext.tenantId,
      startedAt,
      completedAt: this.clock(),
    });

    await this.#observe('closed', {
      recordsCount: closedRecords.length,
      status: this.status,
    });

    await this.#emit('closure.completed', {
      status: this.status,
      records: closedRecords,
    });

    return this.#snapshot();
  }

  serialize() {
    const payload = {
      metadata: this.getMetadata(),
      status: this.status,
      closedRecords: this.closedRecords,
      serializedAt: this.clock(),
    };

    if (this.serializationManager?.serialize) {
      return this.serializationManager.serialize(payload);
    }

    return Object.freeze(payload);
  }

  getStatus() {
    return Object.freeze({
      componentId: this.componentId,
      status: this.status,
      recordsCount: this.closedRecords.length,
      phase: this.componentPhase,
      requiredPreviousManager: this.requiredPreviousManager,
    });
  }

  async #assertReady() {
    if (this.status !== DEFAULT_STATUS.READY) {
      throw new Error(
        `${this.componentId} is not ready. Current status: ${this.status}`
      );
    }
  }

  async #assertPreviousManagerCompleted(context = {}) {
    const previous =
      context.previousManager ||
      context.previousManagerStatus ||
      context[this.requiredPreviousManager];

    const completed =
      previous?.status === DEFAULT_STATUS.CLOSED ||
      previous?.completed === true ||
      previous?.closed === true;

    if (!completed) {
      throw new Error(
        `${this.componentId} requires completed execution of ${this.requiredPreviousManager}`
      );
    }
  }

  async #registerComponent(context) {
    if (this.registry?.register) {
      await this.registry.register(this.componentId, {
        metadata: this.getMetadata(),
        context,
      });
    }

    if (this.metadataManager?.registerMetadata) {
      await this.metadataManager.registerMetadata(
        this.componentId,
        this.getMetadata()
      );
    }
  }

  async #resolveTenant(input) {
    if (this.tenantManager?.resolveTenant) {
      return this.tenantManager.resolveTenant(input);
    }

    return Object.freeze({
      tenantId: input.tenantId || 'default',
    });
  }

  async #resolveConfiguration(input) {
    if (this.configurationManager?.resolve) {
      return this.configurationManager.resolve(this.componentId, input);
    }

    return Object.freeze({
      version: COMPONENT_VERSION,
    });
  }

  #normalizeRecords(records) {
    if (!records) return Object.freeze([]);

    if (!Array.isArray(records)) {
      throw new Error(`${this.componentId} expects records to be an array`);
    }

    return records.map((record) =>
      Object.freeze({
        id: record.id || null,
        metadata: Object.freeze(record.metadata || {}),
        payload: Object.freeze(record.payload || {}),
      })
    );
  }

  async #applyGovernance(context) {
    if (this.governanceManager?.validate) {
      await this.governanceManager.validate(this.componentId, context);
    }
  }

  async #applyCompliance(context) {
    if (this.complianceManager?.validate) {
      await this.complianceManager.validate(this.componentId, context);
    }
  }

  async #audit(eventName, payload) {
    if (this.auditManager?.record) {
      await this.auditManager.record({
        componentId: this.componentId,
        eventName,
        payload,
        recordedAt: this.clock(),
      });
    }
  }

  async #observe(eventName, payload) {
    if (this.observabilityManager?.track) {
      await this.observabilityManager.track({
        componentId: this.componentId,
        eventName,
        payload,
        observedAt: this.clock(),
      });
    }
  }

  async #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      await this.eventBus.emit(`${this.componentId}.${eventName}`, {
        componentId: this.componentId,
        phase: this.componentPhase,
        payload,
        emittedAt: this.clock(),
      });
    }
  }

  #snapshot() {
    return Object.freeze({
      componentId: this.componentId,
      componentVersion: this.componentVersion,
      componentPhase: this.componentPhase,
      requiredPreviousManager: this.requiredPreviousManager,
      status: this.status,
      recordsCount: this.closedRecords.length,
      closedRecords: this.closedRecords,
      metadata: this.getMetadata(),
      generatedAt: this.clock(),
    });
  }
}

export default AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsManager;
export {
  COMPONENT_ID,
  COMPONENT_VERSION,
  COMPONENT_PHASE,
  REQUIRED_PREVIOUS_MANAGER,
};