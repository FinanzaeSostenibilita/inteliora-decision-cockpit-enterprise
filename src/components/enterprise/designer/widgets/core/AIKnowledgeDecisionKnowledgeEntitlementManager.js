/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionKnowledgeEntitlementManager
 *
 * Enterprise-grade infrastructural manager for technical knowledge entitlement records.
 * Operates exclusively after AIKnowledgeDecisionKnowledgeAuthorizationManager.
 */

export class AIKnowledgeDecisionKnowledgeEntitlementManager {
  constructor({
    registry,
    configuration,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock,
    idGenerator,
    logger
  }) {
    this.registry = registry;
    this.configuration = configuration;
    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock;
    this.idGenerator = idGenerator;
    this.logger = logger;

    this.entitlements = new Map();
    this.entitlementHistory = new Map();

    Object.freeze(this);
  }

  createEntitlementRecord({
    tenantId,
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
    schema = {},
    parameters = {},
    scope = {},
    namespace = {},
    ownership = {},
    metadata = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertReference(authorizationReference, 'authorizationReference');

    const entitlementId = this.idGenerator.generate('knowledge-entitlement');

    const record = Object.freeze({
      id: entitlementId,
      type: 'KNOWLEDGE_ENTITLEMENT_RECORD',
      tenantId,

      authorizationReference: Object.freeze({ ...authorizationReference }),
      permissionReference: this.#freezeOptionalReference(permissionReference),
      accessReference: this.#freezeOptionalReference(accessReference),
      retrievalReference: this.#freezeOptionalReference(retrievalReference),
      queryReference: this.#freezeOptionalReference(queryReference),
      indexReference: this.#freezeOptionalReference(indexReference),
      catalogReference: this.#freezeOptionalReference(catalogReference),
      baseReference: this.#freezeOptionalReference(baseReference),
      resultReference: this.#freezeOptionalReference(resultReference),

      context: Object.freeze({ ...context }),
      profile: Object.freeze({ ...profile }),
      policy: Object.freeze({ ...policy }),
      classification: Object.freeze({ ...classification }),
      schema: Object.freeze({ ...schema }),
      parameters: Object.freeze({ ...parameters }),
      scope: Object.freeze({ ...scope }),
      namespace: Object.freeze({ ...namespace }),
      ownership: Object.freeze({ ...ownership }),

      state: 'CREATED',
      lifecycle: Object.freeze({
        createdAt: this.clock.now(),
        activatedAt: null,
        suspendedAt: null,
        expiredAt: null,
        revokedAt: null
      }),

      metadata: Object.freeze({
        ...metadata,
        version: 1,
        immutable: true,
        manager: 'AIKnowledgeDecisionKnowledgeEntitlementManager'
      }),

      correlations: Object.freeze({
        authorizationId: authorizationReference?.id ?? null,
        permissionId: permissionReference?.id ?? null,
        accessId: accessReference?.id ?? null,
        retrievalId: retrievalReference?.id ?? null,
        queryId: queryReference?.id ?? null,
        indexId: indexReference?.id ?? null,
        catalogId: catalogReference?.id ?? null,
        baseId: baseReference?.id ?? null,
        resultId: resultReference?.id ?? null
      }),

      metrics: Object.freeze({
        activationCount: 0,
        suspensionCount: 0,
        expirationCount: 0,
        revocationCount: 0,
        validationCount: 0
      })
    });

    this.entitlements.set(entitlementId, record);
    this.entitlementHistory.set(entitlementId, [this.#historyEvent('CREATED', record)]);

    this.#emit('knowledge.entitlement.created', record);
    this.#runHooks('create', record);

    return record;
  }

  validateEntitlement(entitlementId) {
    const record = this.#get(entitlementId);

    const validated = this.#nextVersion(record, {
      state: 'VALIDATED',
      metrics: {
        ...record.metrics,
        validationCount: record.metrics.validationCount + 1
      }
    });

    return this.#commit(record.id, validated, 'VALIDATED');
  }

  activateEntitlement(entitlementId) {
    const record = this.#get(entitlementId);

    const activated = this.#nextVersion(record, {
      state: 'ACTIVE',
      lifecycle: {
        ...record.lifecycle,
        activatedAt: this.clock.now()
      },
      metrics: {
        ...record.metrics,
        activationCount: record.metrics.activationCount + 1
      }
    });

    return this.#commit(record.id, activated, 'ACTIVATED');
  }

  suspendEntitlement(entitlementId, reason = null) {
    const record = this.#get(entitlementId);

    const suspended = this.#nextVersion(record, {
      state: 'SUSPENDED',
      lifecycle: {
        ...record.lifecycle,
        suspendedAt: this.clock.now()
      },
      metadata: {
        ...record.metadata,
        suspensionReason: reason
      },
      metrics: {
        ...record.metrics,
        suspensionCount: record.metrics.suspensionCount + 1
      }
    });

    return this.#commit(record.id, suspended, 'SUSPENDED');
  }

  expireEntitlement(entitlementId, reason = null) {
    const record = this.#get(entitlementId);

    const expired = this.#nextVersion(record, {
      state: 'EXPIRED',
      lifecycle: {
        ...record.lifecycle,
        expiredAt: this.clock.now()
      },
      metadata: {
        ...record.metadata,
        expirationReason: reason
      },
      metrics: {
        ...record.metrics,
        expirationCount: record.metrics.expirationCount + 1
      }
    });

    return this.#commit(record.id, expired, 'EXPIRED');
  }

  revokeEntitlement(entitlementId, reason = null) {
    const record = this.#get(entitlementId);

    const revoked = this.#nextVersion(record, {
      state: 'REVOKED',
      lifecycle: {
        ...record.lifecycle,
        revokedAt: this.clock.now()
      },
      metadata: {
        ...record.metadata,
        revocationReason: reason
      },
      metrics: {
        ...record.metrics,
        revocationCount: record.metrics.revocationCount + 1
      }
    });

    return this.#commit(record.id, revoked, 'REVOKED');
  }

  getEntitlement(entitlementId) {
    return this.#get(entitlementId);
  }

  listEntitlementsByTenant(tenantId) {
    this.#assertTenant(tenantId);

    return Object.freeze(
      [...this.entitlements.values()].filter(record => record.tenantId === tenantId)
    );
  }

  getEntitlementHistory(entitlementId) {
    this.#get(entitlementId);
    return Object.freeze([...(this.entitlementHistory.get(entitlementId) || [])]);
  }

  serializeEntitlement(entitlementId) {
    return JSON.stringify(this.#get(entitlementId));
  }

  #commit(entitlementId, nextRecord, eventType) {
    this.entitlements.set(entitlementId, nextRecord);

    const history = this.entitlementHistory.get(entitlementId) || [];
    this.entitlementHistory.set(entitlementId, [
      ...history,
      this.#historyEvent(eventType, nextRecord)
    ]);

    this.#emit(`knowledge.entitlement.${eventType.toLowerCase()}`, nextRecord);
    this.#runHooks(eventType.toLowerCase(), nextRecord);

    return nextRecord;
  }

  #nextVersion(record, patch) {
    return Object.freeze({
      ...record,
      ...patch,
      lifecycle: Object.freeze({
        ...record.lifecycle,
        ...(patch.lifecycle || {})
      }),
      metadata: Object.freeze({
        ...record.metadata,
        ...(patch.metadata || {}),
        version: record.metadata.version + 1,
        updatedAt: this.clock.now()
      }),
      metrics: Object.freeze({
        ...record.metrics,
        ...(patch.metrics || {})
      })
    });
  }

  #historyEvent(type, record) {
    return Object.freeze({
      type,
      entitlementId: record.id,
      tenantId: record.tenantId,
      state: record.state,
      version: record.metadata.version,
      timestamp: this.clock.now()
    });
  }

  #get(entitlementId) {
    const record = this.entitlements.get(entitlementId);

    if (!record) {
      throw new Error(`Knowledge entitlement record not found: ${entitlementId}`);
    }

    return record;
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('A valid tenantId is required.');
    }
  }

  #assertReference(reference, name) {
    if (!reference || typeof reference !== 'object' || !reference.id) {
      throw new Error(`A valid ${name} is required.`);
    }
  }

  #freezeOptionalReference(reference) {
    return reference ? Object.freeze({ ...reference }) : null;
  }

  #emit(eventName, payload) {
    this.eventBus?.publish?.(eventName, Object.freeze({
      payload,
      emittedAt: this.clock.now()
    }));
  }

  #runHooks(action, record) {
    this.auditHook?.capture?.(action, record);
    this.governanceHook?.evaluate?.(action, record);
    this.complianceHook?.verify?.(action, record);
    this.securityHook?.inspect?.(action, record);
    this.privacyHook?.review?.(action, record);
  }
}

export default AIKnowledgeDecisionKnowledgeEntitlementManager;