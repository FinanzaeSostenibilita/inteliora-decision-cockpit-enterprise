/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionKnowledgeGrantActivationManager
 *
 * Componente infrastrutturale dedicato esclusivamente alla gestione tecnica
 * dell’attivazione dei knowledge grant derivati da AIKnowledgeDecisionKnowledgeGrantManager.
 */

export default class AIKnowledgeDecisionKnowledgeGrantActivationManager {
  constructor({
    registry,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock,
    idGenerator,
    logger,
    configuration = {}
  } = {}) {
    if (!registry) {
      throw new Error('AIKnowledgeDecisionKnowledgeGrantActivationManager requires a registry.');
    }

    this.registry = registry;
    this.eventBus = eventBus || null;
    this.auditHook = auditHook || null;
    this.governanceHook = governanceHook || null;
    this.complianceHook = complianceHook || null;
    this.securityHook = securityHook || null;
    this.privacyHook = privacyHook || null;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || (() => crypto.randomUUID());
    this.logger = logger || console;

    this.configuration = Object.freeze({
      component: 'AIKnowledgeDecisionKnowledgeGrantActivationManager',
      version: '1.0.0',
      layer: 'AI_KNOWLEDGE_LAYER',
      scope: 'KNOWLEDGE_GRANT_ACTIVATION_TECHNICAL_INFRASTRUCTURE',
      immutable: true,
      multiTenant: true,
      eventDriven: true,
      ...configuration
    });

    this.activationStore = new Map();

    Object.freeze(this);
  }

  createGrantActivationRecord({
    tenantId,
    grantReference,
    entitlementReference,
    authorizationReference,
    permissionReference,
    accessReference,
    retrievalReference,
    queryReference,
    indexReference,
    catalogReference,
    baseReference,
    resultReference,
    context = {},
    profile = {},
    policy = {},
    classification = {},
    metadata = {},
    parameters = {},
    scope = {},
    namespace = {},
    ownership = {},
    correlations = {},
    schemas = {},
    references = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertReference(grantReference, 'grantReference');

    const now = this.clock.now();
    const activationId = this.idGenerator();

    const record = this.#freezeDeep({
      id: activationId,
      type: 'KNOWLEDGE_GRANT_ACTIVATION_RECORD',
      tenantId,

      state: 'CREATED',
      lifecycle: {
        createdAt: now,
        validatedAt: null,
        executedAt: null,
        confirmedAt: null,
        failedAt: null,
        rolledBackAt: null,
        closedAt: null
      },

      context,
      profile,
      policy,
      classification,
      metadata,
      parameters,
      scope,
      namespace,
      ownership,
      correlations,
      schemas,

      references: {
        grantReference,
        entitlementReference,
        authorizationReference,
        permissionReference,
        accessReference,
        retrievalReference,
        queryReference,
        indexReference,
        catalogReference,
        baseReference,
        resultReference,
        ...references
      },

      validation: null,
      execution: null,
      confirmation: null,
      failure: null,
      rollback: null,

      version: {
        number: 1,
        createdAt: now,
        updatedAt: now
      },

      history: [
        {
          event: 'GRANT_ACTIVATION_CREATED',
          timestamp: now,
          state: 'CREATED'
        }
      ],

      metrics: {
        validationCount: 0,
        executionCount: 0,
        confirmationCount: 0,
        failureCount: 0,
        rollbackCount: 0
      }
    });

    this.activationStore.set(this.#key(tenantId, activationId), record);
    this.#emit('knowledge.grant.activation.created', record);
    this.#runHooks('created', record);

    return record;
  }

  validateGrantActivation({ tenantId, activationId, validationMetadata = {} }) {
    const record = this.#getRecord(tenantId, activationId);
    this.#assertState(record, ['CREATED']);

    const updated = this.#transition(record, {
      state: 'VALIDATED',
      lifecyclePatch: { validatedAt: this.clock.now() },
      patch: {
        validation: {
          status: 'VALIDATED',
          metadata: validationMetadata,
          timestamp: this.clock.now()
        },
        metrics: {
          ...record.metrics,
          validationCount: record.metrics.validationCount + 1
        }
      },
      event: 'GRANT_ACTIVATION_VALIDATED'
    });

    return this.#save(updated, 'knowledge.grant.activation.validated', 'validated');
  }

  executeGrantActivation({ tenantId, activationId, executionMetadata = {} }) {
    const record = this.#getRecord(tenantId, activationId);
    this.#assertState(record, ['VALIDATED']);

    const updated = this.#transition(record, {
      state: 'EXECUTED',
      lifecyclePatch: { executedAt: this.clock.now() },
      patch: {
        execution: {
          status: 'EXECUTED',
          metadata: executionMetadata,
          timestamp: this.clock.now()
        },
        metrics: {
          ...record.metrics,
          executionCount: record.metrics.executionCount + 1
        }
      },
      event: 'GRANT_ACTIVATION_EXECUTED'
    });

    return this.#save(updated, 'knowledge.grant.activation.executed', 'executed');
  }

  confirmGrantActivation({ tenantId, activationId, confirmationMetadata = {} }) {
    const record = this.#getRecord(tenantId, activationId);
    this.#assertState(record, ['EXECUTED']);

    const updated = this.#transition(record, {
      state: 'CONFIRMED',
      lifecyclePatch: {
        confirmedAt: this.clock.now(),
        closedAt: this.clock.now()
      },
      patch: {
        confirmation: {
          status: 'CONFIRMED',
          metadata: confirmationMetadata,
          timestamp: this.clock.now()
        },
        metrics: {
          ...record.metrics,
          confirmationCount: record.metrics.confirmationCount + 1
        }
      },
      event: 'GRANT_ACTIVATION_CONFIRMED'
    });

    return this.#save(updated, 'knowledge.grant.activation.confirmed', 'confirmed');
  }

  failGrantActivation({ tenantId, activationId, failureMetadata = {} }) {
    const record = this.#getRecord(tenantId, activationId);
    this.#assertState(record, ['CREATED', 'VALIDATED', 'EXECUTED']);

    const updated = this.#transition(record, {
      state: 'FAILED',
      lifecyclePatch: { failedAt: this.clock.now() },
      patch: {
        failure: {
          status: 'FAILED',
          metadata: failureMetadata,
          timestamp: this.clock.now()
        },
        metrics: {
          ...record.metrics,
          failureCount: record.metrics.failureCount + 1
        }
      },
      event: 'GRANT_ACTIVATION_FAILED'
    });

    return this.#save(updated, 'knowledge.grant.activation.failed', 'failed');
  }

  rollbackGrantActivation({ tenantId, activationId, rollbackMetadata = {} }) {
    const record = this.#getRecord(tenantId, activationId);
    this.#assertState(record, ['FAILED', 'EXECUTED']);

    const updated = this.#transition(record, {
      state: 'ROLLED_BACK',
      lifecyclePatch: {
        rolledBackAt: this.clock.now(),
        closedAt: this.clock.now()
      },
      patch: {
        rollback: {
          status: 'ROLLED_BACK',
          metadata: rollbackMetadata,
          timestamp: this.clock.now()
        },
        metrics: {
          ...record.metrics,
          rollbackCount: record.metrics.rollbackCount + 1
        }
      },
      event: 'GRANT_ACTIVATION_ROLLED_BACK'
    });

    return this.#save(updated, 'knowledge.grant.activation.rolledBack', 'rolledBack');
  }

  getGrantActivationRecord({ tenantId, activationId }) {
    return this.#getRecord(tenantId, activationId);
  }

  listGrantActivationRecords({ tenantId }) {
    this.#assertTenant(tenantId);

    return Object.freeze(
      Array.from(this.activationStore.values()).filter(
        record => record.tenantId === tenantId
      )
    );
  }

  serialize() {
    return JSON.stringify({
      configuration: this.configuration,
      records: Array.from(this.activationStore.values())
    });
  }

  #transition(record, { state, lifecyclePatch, patch, event }) {
    const now = this.clock.now();

    return this.#freezeDeep({
      ...record,
      state,
      lifecycle: {
        ...record.lifecycle,
        ...lifecyclePatch
      },
      ...patch,
      version: {
        number: record.version.number + 1,
        createdAt: record.version.createdAt,
        updatedAt: now
      },
      history: [
        ...record.history,
        {
          event,
          timestamp: now,
          state
        }
      ]
    });
  }

  #save(record, eventName, hookName) {
    this.activationStore.set(this.#key(record.tenantId, record.id), record);
    this.#emit(eventName, record);
    this.#runHooks(hookName, record);
    return record;
  }

  #getRecord(tenantId, activationId) {
    this.#assertTenant(tenantId);
    this.#assertReference(activationId, 'activationId');

    const record = this.activationStore.get(this.#key(tenantId, activationId));

    if (!record) {
      throw new Error(`Grant activation record not found: ${activationId}`);
    }

    return record;
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('A valid tenantId is required.');
    }
  }

  #assertReference(reference, name) {
    if (!reference) {
      throw new Error(`A valid ${name} is required.`);
    }
  }

  #assertState(record, allowedStates) {
    if (!allowedStates.includes(record.state)) {
      throw new Error(
        `Invalid grant activation state transition from ${record.state}. Allowed states: ${allowedStates.join(', ')}`
      );
    }
  }

  #key(tenantId, activationId) {
    return `${tenantId}:${activationId}`;
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }
  }

  #runHooks(stage, record) {
    const hookPayload = Object.freeze({
      stage,
      component: this.configuration.component,
      tenantId: record.tenantId,
      recordId: record.id,
      state: record.state,
      timestamp: this.clock.now(),
      references: record.references,
      metadata: record.metadata
    });

    this.auditHook?.execute?.(hookPayload);
    this.governanceHook?.execute?.(hookPayload);
    this.complianceHook?.execute?.(hookPayload);
    this.securityHook?.execute?.(hookPayload);
    this.privacyHook?.execute?.(hookPayload);
  }

  #freezeDeep(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      Object.values(value).forEach(child => this.#freezeDeep(child));
    }

    return value;
  }
}