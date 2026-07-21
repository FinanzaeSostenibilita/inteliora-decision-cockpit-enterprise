'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionKnowledgeGrantManager
 *
 * Technical infrastructure component dedicated exclusively to immutable,
 * metadata-driven management of Knowledge Grant records derived from
 * Knowledge Entitlement records.
 */
class AIKnowledgeDecisionKnowledgeGrantManager {
  constructor({
    registry,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID(),
    config = {},
  } = {}) {
    if (!registry) {
      throw new Error('AIKnowledgeDecisionKnowledgeGrantManager requires a registry');
    }

    this.registry = registry;
    this.eventBus = eventBus || null;
    this.auditHook = auditHook || null;
    this.governanceHook = governanceHook || null;
    this.complianceHook = complianceHook || null;
    this.securityHook = securityHook || null;
    this.privacyHook = privacyHook || null;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionKnowledgeGrantManager',
      version: '1.0.0',
      immutable: true,
      multiTenant: true,
      eventDriven: true,
      registryDriven: true,
      metadataDriven: true,
      ...config,
    });

    this.store = new Map();
  }

  createGrant({
    tenantId,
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
    schema = {},
    parameters = {},
    scope = {},
    namespace = {},
    metadata = {},
    ownership = {},
    correlations = [],
  }) {
    this.#assertTenant(tenantId);
    this.#assertReference(entitlementReference, 'entitlementReference');

    const now = this.clock().toISOString();
    const grantId = this.idGenerator();

    const record = this.#freeze({
      id: grantId,
      type: 'knowledge-grant-record',
      tenantId,

      state: 'CREATED',
      lifecycle: {
        createdAt: now,
        activatedAt: null,
        suspendedAt: null,
        expiredAt: null,
        revokedAt: null,
      },

      context,
      profile,
      policy,
      classification,
      schema,
      parameters,
      scope,
      namespace,
      metadata,

      ownership,
      correlations,

      references: {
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
      },

      validation: {
        status: 'TECHNICALLY_VALIDATED',
        validatedAt: now,
      },

      version: {
        number: 1,
        createdAt: now,
        supersedes: null,
      },

      history: [
        {
          event: 'GRANT_CREATED',
          timestamp: now,
          state: 'CREATED',
        },
      ],

      events: [],
      metrics: {
        activations: 0,
        suspensions: 0,
        expirations: 0,
        revocations: 0,
      },
    });

    this.store.set(this.#key(tenantId, grantId), record);
    this.#emit('knowledge.grant.created', record);
    this.#runHooks('create', record);

    return record;
  }

  activateGrant({ tenantId, grantId }) {
    return this.#transition({
      tenantId,
      grantId,
      nextState: 'ACTIVE',
      eventName: 'GRANT_ACTIVATED',
      lifecycleField: 'activatedAt',
      metricField: 'activations',
      topic: 'knowledge.grant.activated',
    });
  }

  suspendGrant({ tenantId, grantId }) {
    return this.#transition({
      tenantId,
      grantId,
      nextState: 'SUSPENDED',
      eventName: 'GRANT_SUSPENDED',
      lifecycleField: 'suspendedAt',
      metricField: 'suspensions',
      topic: 'knowledge.grant.suspended',
    });
  }

  expireGrant({ tenantId, grantId }) {
    return this.#transition({
      tenantId,
      grantId,
      nextState: 'EXPIRED',
      eventName: 'GRANT_EXPIRED',
      lifecycleField: 'expiredAt',
      metricField: 'expirations',
      topic: 'knowledge.grant.expired',
    });
  }

  revokeGrant({ tenantId, grantId }) {
    return this.#transition({
      tenantId,
      grantId,
      nextState: 'REVOKED',
      eventName: 'GRANT_REVOKED',
      lifecycleField: 'revokedAt',
      metricField: 'revocations',
      topic: 'knowledge.grant.revoked',
    });
  }

  getGrant({ tenantId, grantId }) {
    this.#assertTenant(tenantId);
    return this.store.get(this.#key(tenantId, grantId)) || null;
  }

  listGrants({ tenantId }) {
    this.#assertTenant(tenantId);

    return Array.from(this.store.values()).filter(
      record => record.tenantId === tenantId
    );
  }

  serialize({ tenantId, grantId }) {
    const record = this.getGrant({ tenantId, grantId });

    if (!record) {
      return null;
    }

    return JSON.stringify(record);
  }

  #transition({
    tenantId,
    grantId,
    nextState,
    eventName,
    lifecycleField,
    metricField,
    topic,
  }) {
    const current = this.getGrant({ tenantId, grantId });

    if (!current) {
      throw new Error(`Knowledge grant not found: ${grantId}`);
    }

    const now = this.clock().toISOString();

    const updated = this.#freeze({
      ...current,
      state: nextState,
      lifecycle: {
        ...current.lifecycle,
        [lifecycleField]: now,
      },
      version: {
        number: current.version.number + 1,
        createdAt: now,
        supersedes: current.version.number,
      },
      history: [
        ...current.history,
        {
          event: eventName,
          timestamp: now,
          state: nextState,
        },
      ],
      metrics: {
        ...current.metrics,
        [metricField]: current.metrics[metricField] + 1,
      },
    });

    this.store.set(this.#key(tenantId, grantId), updated);
    this.#emit(topic, updated);
    this.#runHooks(eventName.toLowerCase(), updated);

    return updated;
  }

  #runHooks(action, record) {
    const payload = this.#freeze({
      component: this.config.componentName,
      action,
      tenantId: record.tenantId,
      recordId: record.id,
      timestamp: this.clock().toISOString(),
      metadata: record.metadata,
      references: record.references,
    });

    [
      this.auditHook,
      this.governanceHook,
      this.complianceHook,
      this.securityHook,
      this.privacyHook,
    ]
      .filter(Boolean)
      .forEach(hook => hook(payload));
  }

  #emit(topic, record) {
    if (this.eventBus && typeof this.eventBus.publish === 'function') {
      this.eventBus.publish(topic, {
        component: this.config.componentName,
        tenantId: record.tenantId,
        recordId: record.id,
        state: record.state,
        version: record.version,
      });
    }
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('A valid tenantId is required');
    }
  }

  #assertReference(reference, name) {
    if (!reference || typeof reference !== 'object') {
      throw new Error(`A valid ${name} is required`);
    }
  }

  #key(tenantId, grantId) {
    return `${tenantId}:${grantId}`;
  }

  #freeze(value) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(child => this.#freeze(child));
      return Object.freeze(value);
    }

    return value;
  }
}

export default AIKnowledgeDecisionKnowledgeGrantManager;