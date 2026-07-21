/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionKnowledgeGrantRenewalManager.js
 *
 * Infrastructure-only manager for technical renewal of Knowledge Base grant records.
 */

'use strict';

const DEFAULT_VERSION = '1.0.0';

class AIKnowledgeDecisionKnowledgeGrantRenewalManager {
  constructor({
    registry,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    telemetry,
    clock,
    idGenerator,
    config = {}
  } = {}) {
    if (!registry) {
      throw new Error('AIKnowledgeDecisionKnowledgeGrantRenewalManager requires a registry dependency.');
    }

    this.registry = registry;
    this.eventBus = eventBus || null;
    this.auditHook = auditHook || null;
    this.governanceHook = governanceHook || null;
    this.complianceHook = complianceHook || null;
    this.securityHook = securityHook || null;
    this.privacyHook = privacyHook || null;
    this.telemetry = telemetry || null;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator =
      idGenerator ||
      (() => `knowledge-grant-renewal-${Date.now()}-${Math.random().toString(36).slice(2)}`);

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionKnowledgeGrantRenewalManager',
      componentVersion: DEFAULT_VERSION,
      layer: 'AI_KNOWLEDGE_LAYER',
      domain: 'KNOWLEDGE_GRANT_RENEWAL',
      immutable: true,
      multiTenant: true,
      observable: true,
      ...config
    });
  }

  createGrantRenewalRecord({
    tenantId,
    namespace,
    scope,
    renewalContext = {},
    renewalProfile = {},
    renewalPolicy = {},
    renewalClassification = {},
    renewalState = {},
    renewalMetadata = {},
    renewalLifecycle = {},
    renewalOwnership = {},
    renewalCorrelations = {},
    renewalSchema = {},
    renewalParameters = {},
    references = {}
  }) {
    this.#assertRequired(tenantId, 'tenantId');
    this.#assertRequired(namespace, 'namespace');
    this.#assertRequired(scope, 'scope');

    const timestamp = this.clock.now();
    const renewalId = this.idGenerator();

    const record = Object.freeze({
      id: renewalId,
      type: 'KNOWLEDGE_GRANT_RENEWAL_RECORD',
      version: this.config.componentVersion,
      tenantId,
      namespace,
      scope,

      context: Object.freeze({ ...renewalContext }),
      profile: Object.freeze({ ...renewalProfile }),
      policy: Object.freeze({ ...renewalPolicy }),
      classification: Object.freeze({ ...renewalClassification }),
      state: Object.freeze({
        status: 'RENEWAL_REGISTERED',
        ...renewalState
      }),

      metadata: Object.freeze({
        createdAt: timestamp,
        updatedAt: timestamp,
        component: this.config.componentName,
        versionMetadata: Object.freeze({
          schemaVersion: DEFAULT_VERSION,
          recordVersion: 1,
          immutable: true
        }),
        ...renewalMetadata
      }),

      lifecycle: Object.freeze({
        registeredAt: timestamp,
        detectedAt: null,
        validatedAt: null,
        executedAt: null,
        confirmedAt: null,
        failedAt: null,
        rolledBackAt: null,
        ...renewalLifecycle
      }),

      ownership: Object.freeze({ ...renewalOwnership }),
      correlations: Object.freeze({ ...renewalCorrelations }),
      schema: Object.freeze({ ...renewalSchema }),
      parameters: Object.freeze({ ...renewalParameters }),

      references: Object.freeze({
        grantReference: references.grantReference || null,
        grantActivationReference: references.grantActivationReference || null,
        grantRevocationReference: references.grantRevocationReference || null,
        grantExpirationReference: references.grantExpirationReference || null,
        grantEntitlementReference: references.grantEntitlementReference || null,
        grantAuthorizationReference: references.grantAuthorizationReference || null,
        grantPermissionReference: references.grantPermissionReference || null,
        grantAccessReference: references.grantAccessReference || null,
        grantRetrievalReference: references.grantRetrievalReference || null,
        grantQueryReference: references.grantQueryReference || null,
        grantIndexReference: references.grantIndexReference || null,
        grantCatalogReference: references.grantCatalogReference || null,
        grantBaseReference: references.grantBaseReference || null,
        grantResultReference: references.grantResultReference || null
      }),

      history: Object.freeze([
        Object.freeze({
          event: 'GRANT_RENEWAL_RECORD_CREATED',
          at: timestamp,
          component: this.config.componentName
        })
      ]),

      metrics: Object.freeze({
        detectionCount: 0,
        validationCount: 0,
        executionCount: 0,
        confirmationCount: 0,
        failureCount: 0,
        rollbackCount: 0
      })
    });

    this.registry.register?.(renewalId, record);
    this.#emit('knowledge.grant.renewal.created', record);
    this.#invokeHooks('created', record);

    return record;
  }

  detectGrantRenewal(record, detectionMetadata = {}) {
    return this.#transition(record, {
      status: 'RENEWAL_DETECTED',
      lifecycleField: 'detectedAt',
      event: 'GRANT_RENEWAL_DETECTED',
      metric: 'detectionCount',
      metadata: detectionMetadata
    });
  }

  validateGrantRenewal(record, validationMetadata = {}) {
    return this.#transition(record, {
      status: 'RENEWAL_VALIDATED',
      lifecycleField: 'validatedAt',
      event: 'GRANT_RENEWAL_VALIDATED',
      metric: 'validationCount',
      metadata: validationMetadata
    });
  }

  executeGrantRenewal(record, executionMetadata = {}) {
    return this.#transition(record, {
      status: 'RENEWAL_EXECUTED',
      lifecycleField: 'executedAt',
      event: 'GRANT_RENEWAL_EXECUTED',
      metric: 'executionCount',
      metadata: executionMetadata
    });
  }

  confirmGrantRenewal(record, confirmationMetadata = {}) {
    return this.#transition(record, {
      status: 'RENEWAL_CONFIRMED',
      lifecycleField: 'confirmedAt',
      event: 'GRANT_RENEWAL_CONFIRMED',
      metric: 'confirmationCount',
      metadata: confirmationMetadata
    });
  }

  failGrantRenewal(record, failureMetadata = {}) {
    return this.#transition(record, {
      status: 'RENEWAL_FAILED',
      lifecycleField: 'failedAt',
      event: 'GRANT_RENEWAL_FAILED',
      metric: 'failureCount',
      metadata: failureMetadata
    });
  }

  rollbackGrantRenewal(record, rollbackMetadata = {}) {
    return this.#transition(record, {
      status: 'RENEWAL_ROLLED_BACK',
      lifecycleField: 'rolledBackAt',
      event: 'GRANT_RENEWAL_ROLLED_BACK',
      metric: 'rollbackCount',
      metadata: rollbackMetadata
    });
  }

  serialize(record) {
    return JSON.stringify(record);
  }

  deserialize(payload) {
    const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
    return Object.freeze(parsed);
  }

  #transition(record, { status, lifecycleField, event, metric, metadata }) {
    this.#assertRecord(record);

    const timestamp = this.clock.now();

    const nextRecord = Object.freeze({
      ...record,
      state: Object.freeze({
        ...record.state,
        status
      }),
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: timestamp,
        versionMetadata: Object.freeze({
          ...record.metadata.versionMetadata,
          recordVersion: (record.metadata.versionMetadata?.recordVersion || 1) + 1
        }),
        transitionMetadata: Object.freeze({ ...metadata })
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        [lifecycleField]: timestamp
      }),
      history: Object.freeze([
        ...(record.history || []),
        Object.freeze({
          event,
          at: timestamp,
          component: this.config.componentName,
          metadata: Object.freeze({ ...metadata })
        })
      ]),
      metrics: Object.freeze({
        ...record.metrics,
        [metric]: (record.metrics?.[metric] || 0) + 1
      })
    });

    this.registry.register?.(nextRecord.id, nextRecord);
    this.#emit(`knowledge.grant.renewal.${status.toLowerCase()}`, nextRecord);
    this.#invokeHooks(status.toLowerCase(), nextRecord);

    return nextRecord;
  }

  #invokeHooks(action, record) {
    const payload = Object.freeze({
      action,
      component: this.config.componentName,
      tenantId: record.tenantId,
      recordId: record.id,
      timestamp: this.clock.now(),
      record
    });

    this.auditHook?.capture?.(payload);
    this.governanceHook?.capture?.(payload);
    this.complianceHook?.capture?.(payload);
    this.securityHook?.capture?.(payload);
    this.privacyHook?.capture?.(payload);
    this.telemetry?.capture?.(payload);
  }

  #emit(eventName, record) {
    this.eventBus?.publish?.(eventName, Object.freeze({
      eventName,
      component: this.config.componentName,
      tenantId: record.tenantId,
      recordId: record.id,
      timestamp: this.clock.now()
    }));
  }

  #assertRequired(value, fieldName) {
    if (value === undefined || value === null || value === '') {
      throw new Error(`${fieldName} is required.`);
    }
  }

  #assertRecord(record) {
    if (!record || record.type !== 'KNOWLEDGE_GRANT_RENEWAL_RECORD') {
      throw new Error('Invalid knowledge grant renewal record.');
    }
  }
}

module.exports = AIKnowledgeDecisionKnowledgeGrantRenewalManager;