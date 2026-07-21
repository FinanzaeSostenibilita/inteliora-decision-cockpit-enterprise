/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionKnowledgeGrantRevocationManager.js
 *
 * Responsibility:
 * Technical infrastructure management of Knowledge Grant Revocation records.
 *
 * This component operates exclusively after:
 * AIKnowledgeDecisionKnowledgeGrantActivationManager
 *
 * It does not mutate grants, activations, entitlements, permissions, access,
 * retrieval, query, index, catalog, knowledge base, lessons learned,
 * resolution, incident, alert, publication, delivery, distribution,
 * notification, or decision-support records.
 */

'use strict';

class AIKnowledgeDecisionKnowledgeGrantRevocationManager {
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
    if (!registry) throw new Error('AIKnowledgeDecisionKnowledgeGrantRevocationManager requires registry');
    if (!eventBus) throw new Error('AIKnowledgeDecisionKnowledgeGrantRevocationManager requires eventBus');
    if (!clock) throw new Error('AIKnowledgeDecisionKnowledgeGrantRevocationManager requires clock');
    if (!idGenerator) throw new Error('AIKnowledgeDecisionKnowledgeGrantRevocationManager requires idGenerator');

    this.registry = registry;
    this.eventBus = eventBus;
    this.auditHook = auditHook || null;
    this.governanceHook = governanceHook || null;
    this.complianceHook = complianceHook || null;
    this.securityHook = securityHook || null;
    this.privacyHook = privacyHook || null;
    this.clock = clock;
    this.idGenerator = idGenerator;
    this.logger = logger || console;

    this.configuration = Object.freeze({
      componentName: 'AIKnowledgeDecisionKnowledgeGrantRevocationManager',
      componentVersion: '1.0.0',
      layer: 'AI_KNOWLEDGE_LAYER',
      immutable: true,
      multiTenant: true,
      serializable: true,
      versionable: true,
      observable: true,
      ...configuration
    });

    this.revocationStates = Object.freeze({
      DRAFT: 'DRAFT',
      VALIDATED: 'VALIDATED',
      EXECUTION_READY: 'EXECUTION_READY',
      EXECUTED: 'EXECUTED',
      CONFIRMED: 'CONFIRMED',
      FAILED: 'FAILED',
      ROLLED_BACK: 'ROLLED_BACK',
      ARCHIVED: 'ARCHIVED'
    });

    this.revocationEventTypes = Object.freeze({
      CREATED: 'KNOWLEDGE_GRANT_REVOCATION_CREATED',
      VALIDATED: 'KNOWLEDGE_GRANT_REVOCATION_VALIDATED',
      EXECUTION_READY: 'KNOWLEDGE_GRANT_REVOCATION_EXECUTION_READY',
      EXECUTED: 'KNOWLEDGE_GRANT_REVOCATION_EXECUTED',
      CONFIRMED: 'KNOWLEDGE_GRANT_REVOCATION_CONFIRMED',
      FAILED: 'KNOWLEDGE_GRANT_REVOCATION_FAILED',
      ROLLED_BACK: 'KNOWLEDGE_GRANT_REVOCATION_ROLLED_BACK',
      ARCHIVED: 'KNOWLEDGE_GRANT_REVOCATION_ARCHIVED'
    });

    Object.freeze(this);
  }

  createGrantRevocationRecord(input = {}) {
    this.#assertTenant(input.tenantId);
    this.#assertGrantActivationReference(input.grantActivationReference);
    this.#assertGrantReference(input.grantReference);

    const now = this.clock.now();

    const record = Object.freeze({
      id: this.idGenerator.generate('kgrr'),
      tenantId: input.tenantId,

      type: 'KNOWLEDGE_GRANT_REVOCATION_RECORD',
      state: this.revocationStates.DRAFT,

      context: Object.freeze(input.context || {}),
      profile: Object.freeze(input.profile || {}),
      policy: Object.freeze(input.policy || {}),
      classification: Object.freeze(input.classification || {}),

      metadata: Object.freeze({
        createdAt: now,
        createdBy: input.createdBy || 'system',
        sourceComponent: 'AIKnowledgeDecisionKnowledgeGrantActivationManager',
        owningComponent: this.configuration.componentName,
        immutable: true,
        version: 1,
        ...input.metadata
      }),

      ownership: Object.freeze({
        technicalOwner: input.technicalOwner || null,
        namespaceOwner: input.namespaceOwner || null,
        tenantOwner: input.tenantOwner || input.tenantId
      }),

      correlations: Object.freeze(input.correlations || {}),
      schemas: Object.freeze(input.schemas || {}),
      parameters: Object.freeze(input.parameters || {}),
      scopes: Object.freeze(input.scopes || {}),
      namespaces: Object.freeze(input.namespaces || {}),

      references: Object.freeze({
        grantReference: Object.freeze(input.grantReference),
        grantActivationReference: Object.freeze(input.grantActivationReference),
        grantEntitlementReference: Object.freeze(input.grantEntitlementReference || {}),
        grantAuthorizationReference: Object.freeze(input.grantAuthorizationReference || {}),
        grantPermissionReference: Object.freeze(input.grantPermissionReference || {}),
        grantAccessReference: Object.freeze(input.grantAccessReference || {}),
        grantRetrievalReference: Object.freeze(input.grantRetrievalReference || {}),
        grantQueryReference: Object.freeze(input.grantQueryReference || {}),
        grantIndexReference: Object.freeze(input.grantIndexReference || {}),
        grantCatalogReference: Object.freeze(input.grantCatalogReference || {}),
        grantBaseReference: Object.freeze(input.grantBaseReference || {}),
        grantResultReference: Object.freeze(input.grantResultReference || {}),

        knowledgeGrantRecords: Object.freeze(input.knowledgeGrantRecords || []),
        knowledgeGrantActivationRecords: Object.freeze(input.knowledgeGrantActivationRecords || []),
        knowledgeEntitlementRecords: Object.freeze(input.knowledgeEntitlementRecords || []),
        knowledgeAuthorizationRecords: Object.freeze(input.knowledgeAuthorizationRecords || []),
        knowledgePermissionRecords: Object.freeze(input.knowledgePermissionRecords || []),
        knowledgeAccessRecords: Object.freeze(input.knowledgeAccessRecords || []),
        knowledgeRetrievalRecords: Object.freeze(input.knowledgeRetrievalRecords || []),
        retrievalResultReferences: Object.freeze(input.retrievalResultReferences || []),
        knowledgeQueryRecords: Object.freeze(input.knowledgeQueryRecords || []),
        knowledgeIndexRecords: Object.freeze(input.knowledgeIndexRecords || []),
        indexEntries: Object.freeze(input.indexEntries || []),
        knowledgeCatalogRecords: Object.freeze(input.knowledgeCatalogRecords || []),
        catalogEntries: Object.freeze(input.catalogEntries || []),
        knowledgeBaseRecords: Object.freeze(input.knowledgeBaseRecords || []),
        knowledgeEntries: Object.freeze(input.knowledgeEntries || []),
        lessonsLearnedRecords: Object.freeze(input.lessonsLearnedRecords || []),
        postClosureReviewRecords: Object.freeze(input.postClosureReviewRecords || []),
        resolutionClosureRecords: Object.freeze(input.resolutionClosureRecords || []),
        resolutionVerificationRecords: Object.freeze(input.resolutionVerificationRecords || []),
        resolutionRecords: Object.freeze(input.resolutionRecords || []),
        knownErrorRecords: Object.freeze(input.knownErrorRecords || []),
        problemRecords: Object.freeze(input.problemRecords || []),
        incidentRecords: Object.freeze(input.incidentRecords || []),
        alertRecords: Object.freeze(input.alertRecords || []),
        notificationRecords: Object.freeze(input.notificationRecords || []),
        deliveryRecords: Object.freeze(input.deliveryRecords || []),
        distributionRecords: Object.freeze(input.distributionRecords || []),
        publicationRecords: Object.freeze(input.publicationRecords || []),
        decisionSupportOutputs: Object.freeze(input.decisionSupportOutputs || [])
      }),

      validation: Object.freeze({
        validated: false,
        validatedAt: null,
        validationErrors: Object.freeze([])
      }),

      execution: Object.freeze({
        executed: false,
        executedAt: null,
        executor: null
      }),

      confirmation: Object.freeze({
        confirmed: false,
        confirmedAt: null,
        confirmer: null
      }),

      failure: Object.freeze({
        failed: false,
        failedAt: null,
        reason: null
      }),

      rollback: Object.freeze({
        rolledBack: false,
        rolledBackAt: null,
        reason: null
      }),

      history: Object.freeze([
        Object.freeze({
          state: this.revocationStates.DRAFT,
          event: this.revocationEventTypes.CREATED,
          timestamp: now
        })
      ]),

      events: Object.freeze([]),

      metrics: Object.freeze({
        validationCount: 0,
        executionCount: 0,
        confirmationCount: 0,
        failureCount: 0,
        rollbackCount: 0
      })
    });

    this.registry.register(record.id, record);
    this.#emit(this.revocationEventTypes.CREATED, record);
    this.#runHooks(record, this.revocationEventTypes.CREATED);

    return record;
  }

  validateGrantRevocation(recordId, validationResult = {}) {
    const record = this.#getRecord(recordId);
    const now = this.clock.now();

    const errors = Object.freeze(validationResult.errors || []);
    const validated = errors.length === 0;

    const updated = this.#nextVersion(record, {
      state: validated ? this.revocationStates.VALIDATED : this.revocationStates.FAILED,
      validation: Object.freeze({
        validated,
        validatedAt: now,
        validationErrors: errors
      }),
      failure: validated
        ? record.failure
        : Object.freeze({
            failed: true,
            failedAt: now,
            reason: 'TECHNICAL_REVOCATION_VALIDATION_FAILURE'
          }),
      metrics: Object.freeze({
        ...record.metrics,
        validationCount: record.metrics.validationCount + 1,
        failureCount: validated ? record.metrics.failureCount : record.metrics.failureCount + 1
      })
    }, validated ? this.revocationEventTypes.VALIDATED : this.revocationEventTypes.FAILED);

    return this.#persistAndEmit(updated, validated ? this.revocationEventTypes.VALIDATED : this.revocationEventTypes.FAILED);
  }

  markExecutionReady(recordId, parameters = {}) {
    const record = this.#getRecord(recordId);
    this.#assertState(record, this.revocationStates.VALIDATED);

    const updated = this.#nextVersion(record, {
      state: this.revocationStates.EXECUTION_READY,
      parameters: Object.freeze({
        ...record.parameters,
        executionParameters: Object.freeze(parameters)
      })
    }, this.revocationEventTypes.EXECUTION_READY);

    return this.#persistAndEmit(updated, this.revocationEventTypes.EXECUTION_READY);
  }

  executeGrantRevocation(recordId, executor = 'system') {
    const record = this.#getRecord(recordId);
    this.#assertState(record, this.revocationStates.EXECUTION_READY);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: this.revocationStates.EXECUTED,
      execution: Object.freeze({
        executed: true,
        executedAt: now,
        executor
      }),
      metrics: Object.freeze({
        ...record.metrics,
        executionCount: record.metrics.executionCount + 1
      })
    }, this.revocationEventTypes.EXECUTED);

    return this.#persistAndEmit(updated, this.revocationEventTypes.EXECUTED);
  }

  confirmGrantRevocation(recordId, confirmer = 'system') {
    const record = this.#getRecord(recordId);
    this.#assertState(record, this.revocationStates.EXECUTED);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: this.revocationStates.CONFIRMED,
      confirmation: Object.freeze({
        confirmed: true,
        confirmedAt: now,
        confirmer
      }),
      metrics: Object.freeze({
        ...record.metrics,
        confirmationCount: record.metrics.confirmationCount + 1
      })
    }, this.revocationEventTypes.CONFIRMED);

    return this.#persistAndEmit(updated, this.revocationEventTypes.CONFIRMED);
  }

  failGrantRevocation(recordId, reason = 'TECHNICAL_REVOCATION_FAILURE') {
    const record = this.#getRecord(recordId);
    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: this.revocationStates.FAILED,
      failure: Object.freeze({
        failed: true,
        failedAt: now,
        reason
      }),
      metrics: Object.freeze({
        ...record.metrics,
        failureCount: record.metrics.failureCount + 1
      })
    }, this.revocationEventTypes.FAILED);

    return this.#persistAndEmit(updated, this.revocationEventTypes.FAILED);
  }

  rollbackGrantRevocation(recordId, reason = 'TECHNICAL_REVOCATION_ROLLBACK') {
    const record = this.#getRecord(recordId);
    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: this.revocationStates.ROLLED_BACK,
      rollback: Object.freeze({
        rolledBack: true,
        rolledBackAt: now,
        reason
      }),
      metrics: Object.freeze({
        ...record.metrics,
        rollbackCount: record.metrics.rollbackCount + 1
      })
    }, this.revocationEventTypes.ROLLED_BACK);

    return this.#persistAndEmit(updated, this.revocationEventTypes.ROLLED_BACK);
  }

  archiveGrantRevocation(recordId) {
    const record = this.#getRecord(recordId);

    const updated = this.#nextVersion(record, {
      state: this.revocationStates.ARCHIVED
    }, this.revocationEventTypes.ARCHIVED);

    return this.#persistAndEmit(updated, this.revocationEventTypes.ARCHIVED);
  }

  serialize(recordId) {
    const record = this.#getRecord(recordId);
    return JSON.stringify(record);
  }

  getGrantRevocationRecord(recordId) {
    return this.#getRecord(recordId);
  }

  #getRecord(recordId) {
    const record = this.registry.get(recordId);
    if (!record) throw new Error(`Knowledge grant revocation record not found: ${recordId}`);
    return record;
  }

  #persistAndEmit(record, eventType) {
    this.registry.register(record.id, record);
    this.#emit(eventType, record);
    this.#runHooks(record, eventType);
    return record;
  }

  #nextVersion(record, patch, eventType) {
    const now = this.clock.now();

    return Object.freeze({
      ...record,
      ...patch,
      metadata: Object.freeze({
        ...record.metadata,
        version: record.metadata.version + 1,
        updatedAt: now,
        updatedBy: this.configuration.componentName
      }),
      history: Object.freeze([
        ...record.history,
        Object.freeze({
          state: patch.state || record.state,
          event: eventType,
          timestamp: now
        })
      ]),
      events: Object.freeze([
        ...record.events,
        Object.freeze({
          type: eventType,
          timestamp: now,
          component: this.configuration.componentName
        })
      ])
    });
  }

  #emit(eventType, record) {
    this.eventBus.publish(eventType, {
      id: record.id,
      tenantId: record.tenantId,
      state: record.state,
      version: record.metadata.version,
      timestamp: this.clock.now(),
      component: this.configuration.componentName
    });
  }

  #runHooks(record, eventType) {
    const payload = Object.freeze({
      eventType,
      recordId: record.id,
      tenantId: record.tenantId,
      state: record.state,
      version: record.metadata.version,
      component: this.configuration.componentName
    });

    this.auditHook?.handle?.(payload);
    this.governanceHook?.handle?.(payload);
    this.complianceHook?.handle?.(payload);
    this.securityHook?.handle?.(payload);
    this.privacyHook?.handle?.(payload);
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('tenantId is required for knowledge grant revocation records');
    }
  }

  #assertGrantReference(reference) {
    if (!reference || typeof reference !== 'object') {
      throw new Error('grantReference is required');
    }
  }

  #assertGrantActivationReference(reference) {
    if (!reference || typeof reference !== 'object') {
      throw new Error('grantActivationReference is required');
    }
  }

  #assertState(record, expectedState) {
    if (record.state !== expectedState) {
      throw new Error(
        `Invalid grant revocation state transition. Expected ${expectedState}, received ${record.state}`
      );
    }
  }
}

module.exports = AIKnowledgeDecisionKnowledgeGrantRevocationManager;