/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Infrastructure Lifecycle Successor Stage Manager
 *
 * File:
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureLLRevClosureRevClsManager.js
 *
 * Scope:
 * Pure enterprise infrastructure orchestration for the lifecycle stage
 * immediately following:
 * AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureLLRevClosureRevManager
 */

export const AIK_DEC_GR_RES_LL_REV_PCR_CLS_LL_ARCHIVE_REV_CLOSURE_PCR_CLS_LL_REV_CLOSURE_REV_CLOSURE_LL_REV_CLOSURE_REV_CLS_MANAGER_VERSION =
  "1.0.0";

export const AIK_DEC_GR_RES_LL_REV_PCR_CLS_LL_ARCHIVE_REV_CLOSURE_PCR_CLS_LL_REV_CLOSURE_REV_CLOSURE_LL_REV_CLOSURE_REV_CLS_MANAGER_STAGE =
  "INFRASTRUCTURE_SUCCESSOR_LIFECYCLE_STAGE";

export const AIK_DEC_GR_RES_LL_REV_PCR_CLS_LL_ARCHIVE_REV_CLOSURE_PCR_CLS_LL_REV_CLOSURE_REV_CLOSURE_LL_REV_CLOSURE_REV_CLS_MANAGER_PREVIOUS =
  "AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureLLRevClosureRevManager";

const freeze = (value) => Object.freeze(value);

const createTimestamp = () => new Date().toISOString();

const createInfrastructureEvent = ({
  type,
  tenantId,
  correlationId,
  payload = {},
}) =>
  freeze({
    type,
    tenantId,
    correlationId,
    payload: freeze({ ...payload }),
    emittedAt: createTimestamp(),
    source:
      "AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureLLRevClosureRevClsManager",
    version:
      AIK_DEC_GR_RES_LL_REV_PCR_CLS_LL_ARCHIVE_REV_CLOSURE_PCR_CLS_LL_REV_CLOSURE_REV_CLOSURE_LL_REV_CLOSURE_REV_CLS_MANAGER_VERSION,
  });

const createImmutableSnapshot = ({
  tenantId,
  correlationId,
  metadata,
  registry,
  configuration,
  policies,
  governance,
}) =>
  freeze({
    tenantId,
    correlationId,
    metadata: freeze({ ...metadata }),
    registry: freeze({ ...registry }),
    configuration: freeze({ ...configuration }),
    policies: freeze({ ...policies }),
    governance: freeze({ ...governance }),
    stage:
      AIK_DEC_GR_RES_LL_REV_PCR_CLS_LL_ARCHIVE_REV_CLOSURE_PCR_CLS_LL_REV_CLOSURE_REV_CLOSURE_LL_REV_CLOSURE_REV_CLS_MANAGER_STAGE,
    previousStage:
      AIK_DEC_GR_RES_LL_REV_PCR_CLS_LL_ARCHIVE_REV_CLOSURE_PCR_CLS_LL_REV_CLOSURE_REV_CLOSURE_LL_REV_CLOSURE_REV_CLS_MANAGER_PREVIOUS,
    createdAt: createTimestamp(),
  });

export class AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureLLRevClosureRevClsManager {
  constructor({
    metadataRegistry,
    lifecycleRegistry,
    configurationRegistry,
    policyRegistry,
    governanceRegistry,
    complianceRegistry,
    auditRegistry,
    telemetryRegistry,
    eventBus,
    serializer,
  } = {}) {
    this.metadataRegistry = metadataRegistry;
    this.lifecycleRegistry = lifecycleRegistry;
    this.configurationRegistry = configurationRegistry;
    this.policyRegistry = policyRegistry;
    this.governanceRegistry = governanceRegistry;
    this.complianceRegistry = complianceRegistry;
    this.auditRegistry = auditRegistry;
    this.telemetryRegistry = telemetryRegistry;
    this.eventBus = eventBus;
    this.serializer = serializer;

    freeze(this);
  }

  async execute({
    tenantId,
    correlationId,
    previousLifecycleSnapshot,
    metadata = {},
    registry = {},
    configuration = {},
    policies = {},
    governance = {},
  } = {}) {
    this.#assertInfrastructureContext({
      tenantId,
      correlationId,
      previousLifecycleSnapshot,
    });

    const snapshot = createImmutableSnapshot({
      tenantId,
      correlationId,
      metadata,
      registry,
      configuration,
      policies,
      governance,
    });

    await this.#validateLifecycleContinuity(snapshot, previousLifecycleSnapshot);
    await this.#validateInfrastructureIntegrity(snapshot);
    await this.#enforcePolicies(snapshot);
    await this.#applyGovernanceControls(snapshot);
    await this.#validateCompliance(snapshot);
    await this.#audit(snapshot);
    await this.#emitTelemetry(snapshot);
    await this.#emitLifecycleEvent(snapshot);

    return this.#serialize(snapshot);
  }

  #assertInfrastructureContext({
    tenantId,
    correlationId,
    previousLifecycleSnapshot,
  }) {
    if (!tenantId) {
      throw new Error("Missing required enterprise tenantId.");
    }

    if (!correlationId) {
      throw new Error("Missing required enterprise correlationId.");
    }

    if (!previousLifecycleSnapshot) {
      throw new Error(
        "Missing previous lifecycle snapshot. This manager must operate only after the previous manager."
      );
    }
  }

  async #validateLifecycleContinuity(snapshot, previousLifecycleSnapshot) {
    if (this.lifecycleRegistry?.validateContinuity) {
      await this.lifecycleRegistry.validateContinuity({
        snapshot,
        previousLifecycleSnapshot,
        expectedPreviousStage:
          AIK_DEC_GR_RES_LL_REV_PCR_CLS_LL_ARCHIVE_REV_CLOSURE_PCR_CLS_LL_REV_CLOSURE_REV_CLOSURE_LL_REV_CLOSURE_REV_CLS_MANAGER_PREVIOUS,
      });
    }
  }

  async #validateInfrastructureIntegrity(snapshot) {
    if (this.metadataRegistry?.validate) {
      await this.metadataRegistry.validate(snapshot.metadata);
    }

    if (this.configurationRegistry?.validate) {
      await this.configurationRegistry.validate(snapshot.configuration);
    }

    if (this.lifecycleRegistry?.validateIntegrity) {
      await this.lifecycleRegistry.validateIntegrity(snapshot);
    }
  }

  async #enforcePolicies(snapshot) {
    if (this.policyRegistry?.enforce) {
      await this.policyRegistry.enforce(snapshot);
    }
  }

  async #applyGovernanceControls(snapshot) {
    if (this.governanceRegistry?.applyControls) {
      await this.governanceRegistry.applyControls(snapshot);
    }
  }

  async #validateCompliance(snapshot) {
    if (this.complianceRegistry?.validate) {
      await this.complianceRegistry.validate(snapshot);
    }
  }

  async #audit(snapshot) {
    if (this.auditRegistry?.record) {
      await this.auditRegistry.record({
        action: "INFRASTRUCTURE_SUCCESSOR_STAGE_EXECUTED",
        snapshot,
        recordedAt: createTimestamp(),
      });
    }
  }

  async #emitTelemetry(snapshot) {
    if (this.telemetryRegistry?.record) {
      await this.telemetryRegistry.record({
        metric: "infrastructure.successor.lifecycle.stage.executed",
        tenantId: snapshot.tenantId,
        correlationId: snapshot.correlationId,
        stage: snapshot.stage,
        recordedAt: createTimestamp(),
      });
    }
  }

  async #emitLifecycleEvent(snapshot) {
    const event = createInfrastructureEvent({
      type: "INFRASTRUCTURE_SUCCESSOR_LIFECYCLE_STAGE_COMPLETED",
      tenantId: snapshot.tenantId,
      correlationId: snapshot.correlationId,
      payload: {
        stage: snapshot.stage,
        previousStage: snapshot.previousStage,
        version: snapshot.version,
      },
    });

    if (this.eventBus?.emit) {
      await this.eventBus.emit(event);
    }
  }

  #serialize(snapshot) {
    if (this.serializer?.serialize) {
      return this.serializer.serialize(snapshot);
    }

    return JSON.stringify(snapshot);
  }
}

export default AIKDecGrResLLRevPCRClsLLArchiveRevClosurePCRClsLLRevClosureRevClosureLLRevClosureRevClsManager;