/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * File:
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureManager.js
 *
 * Scope:
 * Chiusura tecnica infrastrutturale della revisione tecnica infrastrutturale
 * della chiusura della revisione tecnica delle lesson learned.
 */

export default class AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureManager {
  constructor({
    registry,
    metadataManager,
    configurationManager,
    eventBus,
    governanceManager,
    complianceManager,
    observabilityManager,
    auditManager,
    previousManager
  } = {}) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.configurationManager = configurationManager;
    this.eventBus = eventBus;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.observabilityManager = observabilityManager;
    this.auditManager = auditManager;
    this.previousManager = previousManager;

    this.componentName =
      'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureManager';

    this.previousComponentName =
      'AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevManager';

    this.lifecycleState = 'initialized';

    Object.freeze(this);
  }

  getMetadata() {
    return {
      component: this.componentName,
      layer: 'AI Knowledge Layer',
      type: 'EnterpriseInfrastructureManager',
      responsibility:
        'Technical infrastructure closure of the infrastructure review closure for lesson learned review closure',
      operatesAfter: this.previousComponentName,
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
      complianceReady: true
    };
  }

  async closeRevClosureInfrastructure(context = {}) {
    const executionContext = this.#buildExecutionContext(context);

    await this.#assertPreviousManagerCompleted(executionContext);
    await this.#validateGovernance(executionContext);
    await this.#validateCompliance(executionContext);
    await this.#registerClosure(executionContext);
    await this.#emitClosureEvent(executionContext);
    await this.#auditClosure(executionContext);
    await this.#observeClosure(executionContext);

    return Object.freeze({
      status: 'closed',
      component: this.componentName,
      previousComponent: this.previousComponentName,
      lifecycleState: 'closed',
      context: executionContext,
      metadata: this.getMetadata()
    });
  }

  #buildExecutionContext(context) {
    return Object.freeze({
      tenantId: context.tenantId ?? null,
      correlationId: context.correlationId ?? null,
      version: context.version ?? '1.0.0',
      timestamp: new Date().toISOString(),
      source: this.previousComponentName,
      target: this.componentName,
      payload: context.payload ?? {}
    });
  }

  async #assertPreviousManagerCompleted(context) {
    if (!this.previousManager) return true;

    if (
      typeof this.previousManager.getMetadata === 'function' &&
      this.previousManager.getMetadata().component !== this.previousComponentName
    ) {
      throw new Error(
        `${this.componentName} can operate only after ${this.previousComponentName}`
      );
    }

    return true;
  }

  async #validateGovernance(context) {
    if (this.governanceManager?.validate) {
      return this.governanceManager.validate({
        component: this.componentName,
        context
      });
    }

    return true;
  }

  async #validateCompliance(context) {
    if (this.complianceManager?.validate) {
      return this.complianceManager.validate({
        component: this.componentName,
        context
      });
    }

    return true;
  }

  async #registerClosure(context) {
    if (this.registry?.register) {
      return this.registry.register({
        component: this.componentName,
        metadata: this.getMetadata(),
        context
      });
    }

    return true;
  }

  async #emitClosureEvent(context) {
    if (this.eventBus?.emit) {
      return this.eventBus.emit('ai.knowledge.lessonLearned.revClosure.closed', {
        component: this.componentName,
        previousComponent: this.previousComponentName,
        context
      });
    }

    return true;
  }

  async #auditClosure(context) {
    if (this.auditManager?.record) {
      return this.auditManager.record({
        action: 'REV_CLOSURE_INFRASTRUCTURE_CLOSED',
        component: this.componentName,
        context
      });
    }

    return true;
  }

  async #observeClosure(context) {
    if (this.observabilityManager?.track) {
      return this.observabilityManager.track({
        component: this.componentName,
        state: 'closed',
        context
      });
    }

    return true;
  }

  serialize() {
    return Object.freeze({
      component: this.componentName,
      previousComponent: this.previousComponentName,
      lifecycleState: this.lifecycleState,
      metadata: this.getMetadata()
    });
  }
}