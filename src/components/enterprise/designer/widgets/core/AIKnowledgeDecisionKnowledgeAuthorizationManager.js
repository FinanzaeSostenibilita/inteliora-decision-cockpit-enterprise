/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionKnowledgeAuthorizationManager.js
 *
 * Enterprise-grade infrastructure component dedicated exclusively to
 * technical authorization management over Knowledge Base permissions.
 */

export default class AIKnowledgeDecisionKnowledgeAuthorizationManager {
  constructor({
    registry,
    configuration,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    logger
  } = {}) {
    this.registry = registry;
    this.configuration = configuration;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.logger = logger;

    this.authorizationRecords = new Map();

    Object.freeze(this);
  }

  createAuthorizationRecord({
    authorizationId,
    tenantId,
    permissionReference,
    accessReference,
    retrievalReference,
    queryReference,
    indexReference,
    catalogReference,
    baseReference,
    scope,
    namespace,
    parameters = {},
    metadata = {}
  }) {
    this.#assertRequired(authorizationId, 'authorizationId');
    this.#assertRequired(tenantId, 'tenantId');
    this.#assertRequired(permissionReference, 'permissionReference');

    if (this.authorizationRecords.has(authorizationId)) {
      throw new Error(`Authorization record already exists: ${authorizationId}`);
    }

    const now = new Date().toISOString();

    const record = Object.freeze({
      authorizationId,
      tenantId,
      permissionReference: Object.freeze({ ...permissionReference }),
      accessReference: accessReference ? Object.freeze({ ...accessReference }) : null,
      retrievalReference: retrievalReference ? Object.freeze({ ...retrievalReference }) : null,
      queryReference: queryReference ? Object.freeze({ ...queryReference }) : null,
      indexReference: indexReference ? Object.freeze({ ...indexReference }) : null,
      catalogReference: catalogReference ? Object.freeze({ ...catalogReference }) : null,
      baseReference: baseReference ? Object.freeze({ ...baseReference }) : null,

      scope,
      namespace,
      parameters: Object.freeze({ ...parameters }),

      classification: 'TECHNICAL_KNOWLEDGE_AUTHORIZATION',
      state: 'CREATED',
      version: 1,

      ownership: Object.freeze({
        owner: 'AI_KNOWLEDGE_LAYER',
        manager: 'AIKnowledgeDecisionKnowledgeAuthorizationManager'
      }),

      metadata: Object.freeze({
        ...metadata,
        createdAt: now,
        updatedAt: now
      }),

      history: Object.freeze([
        Object.freeze({
          state: 'CREATED',
          timestamp: now,
          reason: 'Authorization record created'
        })
      ]),

      metrics: Object.freeze({
        validationCount: 0,
        approvalCount: 0,
        grantCount: 0,
        denialCount: 0,
        revocationCount: 0
      })
    });

    this.authorizationRecords.set(authorizationId, record);
    this.#emit('knowledge.authorization.created', record);

    return record;
  }

  validateAuthorization(authorizationId, validationMetadata = {}) {
    return this.#transition(
      authorizationId,
      'VALIDATED',
      'Authorization technically validated',
      validationMetadata,
      { validationCount: 1 }
    );
  }

  approveAuthorization(authorizationId, approvalMetadata = {}) {
    return this.#transition(
      authorizationId,
      'APPROVED',
      'Authorization technically approved',
      approvalMetadata,
      { approvalCount: 1 }
    );
  }

  grantAuthorization(authorizationId, grantMetadata = {}) {
    return this.#transition(
      authorizationId,
      'GRANTED',
      'Authorization technically granted',
      grantMetadata,
      { grantCount: 1 }
    );
  }

  denyAuthorization(authorizationId, denialMetadata = {}) {
    return this.#transition(
      authorizationId,
      'DENIED',
      'Authorization technically denied',
      denialMetadata,
      { denialCount: 1 }
    );
  }

  revokeAuthorization(authorizationId, revocationMetadata = {}) {
    return this.#transition(
      authorizationId,
      'REVOKED',
      'Authorization technically revoked',
      revocationMetadata,
      { revocationCount: 1 }
    );
  }

  getAuthorizationRecord(authorizationId) {
    return this.authorizationRecords.get(authorizationId) || null;
  }

  listAuthorizationsByTenant(tenantId) {
    return Array.from(this.authorizationRecords.values()).filter(
      record => record.tenantId === tenantId
    );
  }

  listAuthorizationsByPermission(permissionId) {
    return Array.from(this.authorizationRecords.values()).filter(
      record => record.permissionReference?.permissionId === permissionId
    );
  }

  serialize() {
    return Object.freeze({
      component: 'AIKnowledgeDecisionKnowledgeAuthorizationManager',
      records: Array.from(this.authorizationRecords.values())
    });
  }

  #transition(authorizationId, nextState, reason, transitionMetadata, metricIncrement) {
    const current = this.authorizationRecords.get(authorizationId);

    if (!current) {
      throw new Error(`Authorization record not found: ${authorizationId}`);
    }

    const now = new Date().toISOString();

    const updated = Object.freeze({
      ...current,
      state: nextState,
      version: current.version + 1,
      metadata: Object.freeze({
        ...current.metadata,
        ...transitionMetadata,
        updatedAt: now
      }),
      history: Object.freeze([
        ...current.history,
        Object.freeze({
          state: nextState,
          timestamp: now,
          reason
        })
      ]),
      metrics: Object.freeze({
        ...current.metrics,
        validationCount:
          current.metrics.validationCount + (metricIncrement.validationCount || 0),
        approvalCount:
          current.metrics.approvalCount + (metricIncrement.approvalCount || 0),
        grantCount:
          current.metrics.grantCount + (metricIncrement.grantCount || 0),
        denialCount:
          current.metrics.denialCount + (metricIncrement.denialCount || 0),
        revocationCount:
          current.metrics.revocationCount + (metricIncrement.revocationCount || 0)
      })
    });

    this.authorizationRecords.set(authorizationId, updated);
    this.#emit(`knowledge.authorization.${nextState.toLowerCase()}`, updated);

    return updated;
  }

  #emit(eventName, payload) {
    this.eventBus?.emit?.(eventName, payload);
    this.auditManager?.record?.(eventName, payload);
    this.governanceManager?.record?.(eventName, payload);
    this.complianceManager?.record?.(eventName, payload);
    this.securityManager?.record?.(eventName, payload);
    this.privacyManager?.record?.(eventName, payload);
    this.logger?.info?.(eventName, payload);
  }

  #assertRequired(value, fieldName) {
    if (value === undefined || value === null || value === '') {
      throw new Error(`${fieldName} is required`);
    }
  }
}