/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionKnowledgeRetrievalManager.js
 *
 * Enterprise-grade infrastructure component dedicated exclusively to
 * technical retrieval management over already validated and approved
 * Knowledge Query records.
 *
 * This component does not modify:
 * - knowledge query records
 * - knowledge index records
 * - index entries
 * - knowledge catalog records
 * - catalog entries
 * - knowledge base records
 * - knowledge entries
 * - lessons learned records
 * - post-closure review records
 * - resolution closure records
 * - resolution verification records
 * - resolution records
 * - known error records
 * - problem records
 * - incident records
 * - alert records
 * - notification records
 * - delivery records
 * - distribution records
 * - publication records
 * - decision support outputs
 *
 * No AI, LLM, prompt, RAG, embedding, vector database, NLP,
 * semantic search, primary scoring, primary ranking, primary selection,
 * substantial decision support or business logic is implemented here.
 */

'use strict';

const crypto = require('crypto');

class AIKnowledgeDecisionKnowledgeRetrievalManager {
  constructor({
    registry,
    metadataManager,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    logger,
    clock,
    idGenerator,
    config = {}
  }) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.logger = logger || console;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || (() => crypto.randomUUID());

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionKnowledgeRetrievalManager',
      componentVersion: '1.0.0',
      allowedStates: Object.freeze([
        'DRAFT',
        'REGISTERED',
        'VALIDATED',
        'APPROVED',
        'EXECUTED',
        'ARCHIVED'
      ]),
      immutable: true,
      multiTenant: true,
      ...config
    });

    this.retrievalRecords = new Map();
    Object.freeze(this);
  }

  createRetrievalRecord({
    tenantId,
    retrievalContext,
    retrievalProfile,
    retrievalPolicy,
    retrievalClassification,
    retrievalSchema,
    retrievalParameters,
    retrievalScope,
    retrievalNamespace,
    references,
    ownership,
    metadata = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertRequired(retrievalContext, 'retrievalContext');
    this.#assertRequired(retrievalProfile, 'retrievalProfile');
    this.#assertRequired(retrievalPolicy, 'retrievalPolicy');
    this.#assertRequired(retrievalClassification, 'retrievalClassification');
    this.#assertRequired(retrievalSchema, 'retrievalSchema');
    this.#assertRequired(retrievalParameters, 'retrievalParameters');
    this.#assertRequired(retrievalScope, 'retrievalScope');
    this.#assertRequired(retrievalNamespace, 'retrievalNamespace');
    this.#assertReferences(references);

    const now = this.clock.now();
    const retrievalId = this.idGenerator();

    const record = Object.freeze({
      id: retrievalId,
      tenantId,
      type: 'KNOWLEDGE_RETRIEVAL_RECORD',
      state: 'REGISTERED',
      retrievalContext: Object.freeze({ ...retrievalContext }),
      retrievalProfile: Object.freeze({ ...retrievalProfile }),
      retrievalPolicy: Object.freeze({ ...retrievalPolicy }),
      retrievalClassification: Object.freeze({ ...retrievalClassification }),
      retrievalSchema: Object.freeze({ ...retrievalSchema }),
      retrievalParameters: Object.freeze({ ...retrievalParameters }),
      retrievalScope: Object.freeze({ ...retrievalScope }),
      retrievalNamespace: Object.freeze({ ...retrievalNamespace }),
      references: Object.freeze({ ...references }),
      ownership: Object.freeze({ ...ownership }),
      metadata: Object.freeze({
        ...metadata,
        component: this.config.componentName,
        componentVersion: this.config.componentVersion,
        createdAt: now,
        updatedAt: now
      }),
      lifecycle: Object.freeze({
        createdAt: now,
        validatedAt: null,
        approvedAt: null,
        executedAt: null,
        archivedAt: null
      }),
      executionMetadata: Object.freeze({}),
      validation: Object.freeze({ status: 'NOT_VALIDATED' }),
      approval: Object.freeze({ status: 'NOT_APPROVED' }),
      resultReferences: Object.freeze([]),
      version: Object.freeze({
        number: 1,
        hash: this.#hash({ tenantId, retrievalContext, retrievalProfile, references, now })
      }),
      history: Object.freeze([
        this.#historyEvent('REGISTERED', now, ownership)
      ]),
      events: Object.freeze([]),
      metrics: Object.freeze({
        retrievalExecutions: 0,
        validationAttempts: 0,
        approvalAttempts: 0,
        archived: false
      })
    });

    this.retrievalRecords.set(retrievalId, record);
    this.#emit('knowledge.retrieval.registered', record);
    this.#audit('CREATE_RETRIEVAL_RECORD', record);

    return record;
  }

  validateRetrievalRecord({ retrievalId, tenantId, validator, validationMetadata = {} }) {
    const record = this.#getRecord(retrievalId, tenantId);
    this.#assertState(record, ['REGISTERED']);

    const now = this.clock.now();

    const updated = this.#replaceRecord(record, {
      state: 'VALIDATED',
      validation: Object.freeze({
        status: 'VALIDATED',
        validator,
        validatedAt: now,
        metadata: Object.freeze({ ...validationMetadata })
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        validatedAt: now
      }),
      metrics: Object.freeze({
        ...record.metrics,
        validationAttempts: record.metrics.validationAttempts + 1
      }),
      history: Object.freeze([
        ...record.history,
        this.#historyEvent('VALIDATED', now, validator)
      ])
    });

    this.#governance('VALIDATE_RETRIEVAL_RECORD', updated);
    this.#compliance('VALIDATE_RETRIEVAL_RECORD', updated);
    this.#emit('knowledge.retrieval.validated', updated);

    return updated;
  }

  approveRetrievalRecord({ retrievalId, tenantId, approver, approvalMetadata = {} }) {
    const record = this.#getRecord(retrievalId, tenantId);
    this.#assertState(record, ['VALIDATED']);

    const now = this.clock.now();

    const updated = this.#replaceRecord(record, {
      state: 'APPROVED',
      approval: Object.freeze({
        status: 'APPROVED',
        approver,
        approvedAt: now,
        metadata: Object.freeze({ ...approvalMetadata })
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        approvedAt: now
      }),
      metrics: Object.freeze({
        ...record.metrics,
        approvalAttempts: record.metrics.approvalAttempts + 1
      }),
      history: Object.freeze([
        ...record.history,
        this.#historyEvent('APPROVED', now, approver)
      ])
    });

    this.#security('APPROVE_RETRIEVAL_RECORD', updated);
    this.#privacy('APPROVE_RETRIEVAL_RECORD', updated);
    this.#emit('knowledge.retrieval.approved', updated);

    return updated;
  }

  executeRetrieval({ retrievalId, tenantId, executor, executionMetadata = {} }) {
    const record = this.#getRecord(retrievalId, tenantId);
    this.#assertState(record, ['APPROVED']);

    const now = this.clock.now();

    const resultReferences = Object.freeze([
      {
        id: this.idGenerator(),
        type: 'RETRIEVAL_RESULT_REFERENCE',
        tenantId,
        retrievalRecordId: retrievalId,
        queryReference: record.references.knowledgeQueryRecord,
        indexReferences: record.references.knowledgeIndexRecords || [],
        catalogReferences: record.references.knowledgeCatalogRecords || [],
        baseReferences: record.references.knowledgeBaseRecords || [],
        createdAt: now,
        immutable: true
      }
    ]);

    const updated = this.#replaceRecord(record, {
      state: 'EXECUTED',
      executionMetadata: Object.freeze({
        executor,
        executedAt: now,
        parameters: record.retrievalParameters,
        scope: record.retrievalScope,
        namespace: record.retrievalNamespace,
        metadata: Object.freeze({ ...executionMetadata })
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        executedAt: now
      }),
      resultReferences,
      metrics: Object.freeze({
        ...record.metrics,
        retrievalExecutions: record.metrics.retrievalExecutions + 1
      }),
      history: Object.freeze([
        ...record.history,
        this.#historyEvent('EXECUTED', now, executor)
      ])
    });

    this.#audit('EXECUTE_RETRIEVAL', updated);
    this.#emit('knowledge.retrieval.executed', updated);

    return updated;
  }

  archiveRetrievalRecord({ retrievalId, tenantId, actor, archiveMetadata = {} }) {
    const record = this.#getRecord(retrievalId, tenantId);
    this.#assertState(record, ['EXECUTED']);

    const now = this.clock.now();

    const updated = this.#replaceRecord(record, {
      state: 'ARCHIVED',
      lifecycle: Object.freeze({
        ...record.lifecycle,
        archivedAt: now
      }),
      metadata: Object.freeze({
        ...record.metadata,
        archiveMetadata: Object.freeze({ ...archiveMetadata }),
        updatedAt: now
      }),
      metrics: Object.freeze({
        ...record.metrics,
        archived: true
      }),
      history: Object.freeze([
        ...record.history,
        this.#historyEvent('ARCHIVED', now, actor)
      ])
    });

    this.#emit('knowledge.retrieval.archived', updated);
    this.#audit('ARCHIVE_RETRIEVAL_RECORD', updated);

    return updated;
  }

  getRetrievalRecord({ retrievalId, tenantId }) {
    return this.#getRecord(retrievalId, tenantId);
  }

  listRetrievalRecords({ tenantId, state, namespace } = {}) {
    return Array.from(this.retrievalRecords.values()).filter((record) => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (state && record.state !== state) return false;
      if (namespace && record.retrievalNamespace?.name !== namespace) return false;
      return true;
    });
  }

  serializeRetrievalRecord({ retrievalId, tenantId }) {
    const record = this.#getRecord(retrievalId, tenantId);
    return JSON.stringify(record);
  }

  #replaceRecord(record, patch) {
    const now = this.clock.now();

    const updated = Object.freeze({
      ...record,
      ...patch,
      metadata: Object.freeze({
        ...record.metadata,
        ...(patch.metadata || {}),
        updatedAt: now
      }),
      version: Object.freeze({
        number: record.version.number + 1,
        hash: this.#hash({
          previousHash: record.version.hash,
          patch,
          updatedAt: now
        })
      })
    });

    this.retrievalRecords.set(record.id, updated);
    return updated;
  }

  #getRecord(retrievalId, tenantId) {
    const record = this.retrievalRecords.get(retrievalId);

    if (!record) {
      throw new Error(`Knowledge retrieval record not found: ${retrievalId}`);
    }

    if (tenantId && record.tenantId !== tenantId) {
      throw new Error('Tenant isolation violation for knowledge retrieval record');
    }

    return record;
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('tenantId is required for multi-tenant retrieval management');
    }
  }

  #assertRequired(value, fieldName) {
    if (!value || typeof value !== 'object') {
      throw new Error(`${fieldName} is required and must be an object`);
    }
  }

  #assertReferences(references) {
    this.#assertRequired(references, 'references');

    const requiredReference = 'knowledgeQueryRecord';

    if (!references[requiredReference]) {
      throw new Error(`Missing required retrieval reference: ${requiredReference}`);
    }
  }

  #assertState(record, allowedStates) {
    if (!allowedStates.includes(record.state)) {
      throw new Error(
        `Invalid retrieval lifecycle transition from ${record.state}; expected one of: ${allowedStates.join(', ')}`
      );
    }
  }

  #historyEvent(action, timestamp, actor) {
    return Object.freeze({
      id: this.idGenerator(),
      action,
      timestamp,
      actor: actor || null
    });
  }

  #hash(payload) {
    return crypto
      .createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex');
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }
  }

  #audit(action, payload) {
    if (this.auditHook?.record) {
      this.auditHook.record(action, payload);
    }
  }

  #governance(action, payload) {
    if (this.governanceHook?.record) {
      this.governanceHook.record(action, payload);
    }
  }

  #compliance(action, payload) {
    if (this.complianceHook?.record) {
      this.complianceHook.record(action, payload);
    }
  }

  #security(action, payload) {
    if (this.securityHook?.record) {
      this.securityHook.record(action, payload);
    }
  }

  #privacy(action, payload) {
    if (this.privacyHook?.record) {
      this.privacyHook.record(action, payload);
    }
  }
}

module.exports = AIKnowledgeDecisionKnowledgeRetrievalManager;