/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AIKnowledgeDecisionKnowledgeGrantExpirationManager
 *
 * Enterprise technical infrastructure component for immutable management
 * of Knowledge Grant Expiration records.
 *
 * Scope:
 * - Technical expiration lifecycle only
 * - Immutable references only
 * - No AI / LLM / Prompt / RAG / NLP / business logic
 */

const DEFAULT_VERSION = '1.0.0';

const EXPIRATION_STATES = Object.freeze({
  REGISTERED: 'REGISTERED',
  DETECTED: 'DETECTED',
  VALIDATED: 'VALIDATED',
  EXECUTED: 'EXECUTED',
  CONFIRMED: 'CONFIRMED',
  FAILED: 'FAILED',
  ROLLED_BACK: 'ROLLED_BACK'
});

const EXPIRATION_EVENTS = Object.freeze({
  REGISTERED: 'knowledge.grant.expiration.registered',
  DETECTED: 'knowledge.grant.expiration.detected',
  VALIDATED: 'knowledge.grant.expiration.validated',
  EXECUTED: 'knowledge.grant.expiration.executed',
  CONFIRMED: 'knowledge.grant.expiration.confirmed',
  FAILED: 'knowledge.grant.expiration.failed',
  ROLLED_BACK: 'knowledge.grant.expiration.rolled_back'
});

class AIKnowledgeDecisionKnowledgeGrantExpirationManager {
  constructor({
    registry,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    metricsHook,
    clock = () => new Date().toISOString(),
    idGenerator = () => crypto.randomUUID()
  } = {}) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.metricsHook = metricsHook;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.records = new Map();
    this.history = new Map();

    Object.freeze(this);
  }

  registerExpiration({
    tenantId,
    context = {},
    profile = {},
    policy = {},
    classification = {},
    metadata = {},
    ownership = {},
    correlations = {},
    schema = {},
    parameters = {},
    scope = {},
    namespace = {},
    references = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertReferences(references);

    const timestamp = this.clock();
    const record = this.#freezeRecord({
      id: this.idGenerator(),
      tenantId,
      state: EXPIRATION_STATES.REGISTERED,
      context,
      profile,
      policy,
      classification,
      metadata,
      ownership,
      correlations,
      schema,
      parameters,
      scope,
      namespace,
      references: this.#freezeReferences(references),
      lifecycle: {
        registeredAt: timestamp,
        detectedAt: null,
        validatedAt: null,
        executedAt: null,
        confirmedAt: null,
        failedAt: null,
        rolledBackAt: null
      },
      version: {
        version: DEFAULT_VERSION,
        revision: 1,
        createdAt: timestamp,
        updatedAt: timestamp
      },
      failure: null,
      rollback: null
    });

    this.records.set(record.id, record);
    this.history.set(record.id, [record]);

    this.#emit(EXPIRATION_EVENTS.REGISTERED, record);
    return record;
  }

  detectExpiration(recordId, detectionMetadata = {}) {
    return this.#transition(recordId, EXPIRATION_STATES.DETECTED, {
      lifecycleKey: 'detectedAt',
      eventName: EXPIRATION_EVENTS.DETECTED,
      metadataPatch: { expirationDetection: detectionMetadata }
    });
  }

  validateExpiration(recordId, validationMetadata = {}) {
    return this.#transition(recordId, EXPIRATION_STATES.VALIDATED, {
      allowedFrom: [EXPIRATION_STATES.DETECTED],
      lifecycleKey: 'validatedAt',
      eventName: EXPIRATION_EVENTS.VALIDATED,
      metadataPatch: { expirationValidation: validationMetadata }
    });
  }

  executeExpiration(recordId, executionMetadata = {}) {
    return this.#transition(recordId, EXPIRATION_STATES.EXECUTED, {
      allowedFrom: [EXPIRATION_STATES.VALIDATED],
      lifecycleKey: 'executedAt',
      eventName: EXPIRATION_EVENTS.EXECUTED,
      metadataPatch: { expirationExecution: executionMetadata }
    });
  }

  confirmExpiration(recordId, confirmationMetadata = {}) {
    return this.#transition(recordId, EXPIRATION_STATES.CONFIRMED, {
      allowedFrom: [EXPIRATION_STATES.EXECUTED],
      lifecycleKey: 'confirmedAt',
      eventName: EXPIRATION_EVENTS.CONFIRMED,
      metadataPatch: { expirationConfirmation: confirmationMetadata }
    });
  }

  failExpiration(recordId, failure) {
    const record = this.#get(recordId);
    const timestamp = this.clock();

    const next = this.#freezeRecord({
      ...record,
      state: EXPIRATION_STATES.FAILED,
      lifecycle: { ...record.lifecycle, failedAt: timestamp },
      failure: Object.freeze({ ...failure, failedAt: timestamp }),
      version: this.#nextVersion(record, timestamp)
    });

    this.#save(next);
    this.#emit(EXPIRATION_EVENTS.FAILED, next);
    return next;
  }

  rollbackExpiration(recordId, rollbackMetadata = {}) {
    const record = this.#get(recordId);
    const timestamp = this.clock();

    const next = this.#freezeRecord({
      ...record,
      state: EXPIRATION_STATES.ROLLED_BACK,
      lifecycle: { ...record.lifecycle, rolledBackAt: timestamp },
      rollback: Object.freeze({ ...rollbackMetadata, rolledBackAt: timestamp }),
      version: this.#nextVersion(record, timestamp)
    });

    this.#save(next);
    this.#emit(EXPIRATION_EVENTS.ROLLED_BACK, next);
    return next;
  }

  getExpiration(recordId) {
    return this.#get(recordId);
  }

  listExpirationsByTenant(tenantId) {
    this.#assertTenant(tenantId);
    return Object.freeze(
      [...this.records.values()].filter(record => record.tenantId === tenantId)
    );
  }

  getExpirationHistory(recordId) {
    return Object.freeze([...(this.history.get(recordId) || [])]);
  }

  serialize(recordId) {
    return JSON.stringify(this.#get(recordId));
  }

  #transition(recordId, nextState, {
    allowedFrom,
    lifecycleKey,
    eventName,
    metadataPatch = {}
  }) {
    const record = this.#get(recordId);

    if (allowedFrom && !allowedFrom.includes(record.state)) {
      throw new Error(`Invalid expiration lifecycle transition: ${record.state} -> ${nextState}`);
    }

    const timestamp = this.clock();

    const next = this.#freezeRecord({
      ...record,
      state: nextState,
      metadata: Object.freeze({
        ...record.metadata,
        ...metadataPatch
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        [lifecycleKey]: timestamp
      }),
      version: this.#nextVersion(record, timestamp)
    });

    this.#save(next);
    this.#emit(eventName, next);
    return next;
  }

  #save(record) {
    this.records.set(record.id, record);
    const previous = this.history.get(record.id) || [];
    this.history.set(record.id, Object.freeze([...previous, record]));
  }

  #get(recordId) {
    const record = this.records.get(recordId);
    if (!record) {
      throw new Error(`Knowledge grant expiration record not found: ${recordId}`);
    }
    return record;
  }

  #emit(eventName, record) {
    const payload = Object.freeze({
      eventName,
      tenantId: record.tenantId,
      recordId: record.id,
      state: record.state,
      timestamp: this.clock(),
      version: record.version,
      references: record.references
    });

    this.eventBus?.publish?.(eventName, payload);
    this.auditHook?.capture?.(payload);
    this.governanceHook?.capture?.(payload);
    this.complianceHook?.capture?.(payload);
    this.securityHook?.capture?.(payload);
    this.privacyHook?.capture?.(payload);
    this.metricsHook?.capture?.(payload);
  }

  #nextVersion(record, timestamp) {
    return Object.freeze({
      ...record.version,
      revision: record.version.revision + 1,
      updatedAt: timestamp
    });
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('A valid tenantId is required.');
    }
  }

  #assertReferences(references) {
    if (!references.grantReference) {
      throw new Error('grantReference is required.');
    }
    if (!references.grantActivationReference) {
      throw new Error('grantActivationReference is required.');
    }
    if (!references.grantRevocationReference) {
      throw new Error('grantRevocationReference is required.');
    }
  }

  #freezeReferences(references) {
    return Object.freeze({
      grantReference: references.grantReference,
      grantActivationReference: references.grantActivationReference,
      grantRevocationReference: references.grantRevocationReference,
      grantEntitlementReference: references.grantEntitlementReference,
      grantAuthorizationReference: references.grantAuthorizationReference,
      grantPermissionReference: references.grantPermissionReference,
      grantAccessReference: references.grantAccessReference,
      grantRetrievalReference: references.grantRetrievalReference,
      grantQueryReference: references.grantQueryReference,
      grantIndexReference: references.grantIndexReference,
      grantCatalogReference: references.grantCatalogReference,
      grantBaseReference: references.grantBaseReference,
      grantResultReference: references.grantResultReference,
      upstreamReferences: Object.freeze({ ...(references.upstreamReferences || {}) }),
      downstreamReferences: Object.freeze({ ...(references.downstreamReferences || {}) })
    });
  }

  #freezeRecord(record) {
    return Object.freeze({
      ...record,
      context: Object.freeze({ ...record.context }),
      profile: Object.freeze({ ...record.profile }),
      policy: Object.freeze({ ...record.policy }),
      classification: Object.freeze({ ...record.classification }),
      metadata: Object.freeze({ ...record.metadata }),
      ownership: Object.freeze({ ...record.ownership }),
      correlations: Object.freeze({ ...record.correlations }),
      schema: Object.freeze({ ...record.schema }),
      parameters: Object.freeze({ ...record.parameters }),
      scope: Object.freeze({ ...record.scope }),
      namespace: Object.freeze({ ...record.namespace }),
      lifecycle: Object.freeze({ ...record.lifecycle }),
      version: Object.freeze({ ...record.version })
    });
  }
}

export {
  AIKnowledgeDecisionKnowledgeGrantExpirationManager,
  EXPIRATION_STATES,
  EXPIRATION_EVENTS
};

export default AIKnowledgeDecisionKnowledgeGrantExpirationManager;