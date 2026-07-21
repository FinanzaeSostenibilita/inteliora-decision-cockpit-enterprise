'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionKnowledgeIndexManager
 *
 * Enterprise-grade infrastructure component dedicated exclusively to
 * technical Knowledge Base index management.
 *
 * Scope:
 * - technical index records
 * - index entries
 * - schemas, keys, mappings, partitions, namespaces
 * - refresh metadata
 * - validation / approval metadata
 * - versioning, lifecycle, history, events, metrics
 * - audit, governance, compliance, security, privacy hooks
 *
 * Out of scope:
 * - AI / LLM / Prompt / RAG / Embedding / Vector DB
 * - NLP / semantic search
 * - primary scoring / primary ranking / primary selection
 * - business decision logic
 * - mutation of upstream records
 */

class AIKnowledgeDecisionKnowledgeIndexManager {
  constructor({
    registry,
    eventBus,
    metadataProvider,
    configurationProvider,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    metricsCollector,
    logger
  } = {}) {
    this.registry = registry || null;
    this.eventBus = eventBus || null;
    this.metadataProvider = metadataProvider || null;
    this.configurationProvider = configurationProvider || null;
    this.auditHook = auditHook || null;
    this.governanceHook = governanceHook || null;
    this.complianceHook = complianceHook || null;
    this.securityHook = securityHook || null;
    this.privacyHook = privacyHook || null;
    this.metricsCollector = metricsCollector || null;
    this.logger = logger || console;

    this.componentName = 'AIKnowledgeDecisionKnowledgeIndexManager';
    this.componentVersion = '1.0.0';
    this.layer = 'AI_KNOWLEDGE_LAYER';
    this.scope = 'KNOWLEDGE_INDEX_INFRASTRUCTURE';

    this.indexRecords = new Map();

    Object.freeze(this);
  }

  createKnowledgeIndexRecord(payload = {}) {
    this.#assertObject(payload, 'payload');

    const now = this.#now();

    const record = Object.freeze({
      id: this.#requireString(payload.id, 'id'),
      tenantId: this.#requireString(payload.tenantId, 'tenantId'),

      catalogRecordRef: this.#clone(payload.catalogRecordRef || null),
      catalogEntryRefs: this.#cloneArray(payload.catalogEntryRefs),
      knowledgeBaseRecordRefs: this.#cloneArray(payload.knowledgeBaseRecordRefs),
      knowledgeEntryRefs: this.#cloneArray(payload.knowledgeEntryRefs),

      upstreamRefs: Object.freeze({
        lessonsLearnedRecords: this.#cloneArray(payload.lessonsLearnedRecordRefs),
        postClosureReviewRecords: this.#cloneArray(payload.postClosureReviewRecordRefs),
        resolutionClosureRecords: this.#cloneArray(payload.resolutionClosureRecordRefs),
        resolutionVerificationRecords: this.#cloneArray(payload.resolutionVerificationRecordRefs),
        resolutionRecords: this.#cloneArray(payload.resolutionRecordRefs),
        knownErrorRecords: this.#cloneArray(payload.knownErrorRecordRefs),
        problemRecords: this.#cloneArray(payload.problemRecordRefs),
        incidentRecords: this.#cloneArray(payload.incidentRecordRefs),
        alertRecords: this.#cloneArray(payload.alertRecordRefs),
        notificationRecords: this.#cloneArray(payload.notificationRecordRefs),
        deliveryRecords: this.#cloneArray(payload.deliveryRecordRefs),
        distributionRecords: this.#cloneArray(payload.distributionRecordRefs),
        publicationRecords: this.#cloneArray(payload.publicationRecordRefs),
        decisionSupportOutputs: this.#cloneArray(payload.decisionSupportOutputRefs)
      }),

      indexEntries: this.#cloneArray(payload.indexEntries),
      indexContext: this.#clone(payload.indexContext || {}),
      indexProfile: this.#clone(payload.indexProfile || {}),
      indexPolicies: this.#cloneArray(payload.indexPolicies),
      indexClassifications: this.#cloneArray(payload.indexClassifications),

      indexSchema: this.#clone(payload.indexSchema || {}),
      indexKeys: this.#cloneArray(payload.indexKeys),
      indexMappings: this.#cloneArray(payload.indexMappings),
      indexPartitions: this.#cloneArray(payload.indexPartitions),
      indexNamespaces: this.#cloneArray(payload.indexNamespaces),
      indexReferences: this.#cloneArray(payload.indexReferences),

      state: 'DRAFT',
      lifecycle: Object.freeze({
        createdAt: now,
        updatedAt: now,
        refreshedAt: null,
        validatedAt: null,
        approvedAt: null,
        retiredAt: null
      }),

      ownership: this.#clone(payload.ownership || {}),
      correlations: this.#cloneArray(payload.correlations),
      refreshMetadata: this.#clone(payload.refreshMetadata || {}),
      validationMetadata: Object.freeze({ status: 'NOT_VALIDATED', issues: [] }),
      approvalMetadata: Object.freeze({ status: 'NOT_APPROVED', approver: null }),

      versionMetadata: Object.freeze({
        version: 1,
        previousVersion: null,
        createdAt: now
      }),

      metadata: this.#clone(payload.metadata || {}),
      history: Object.freeze([]),
      events: Object.freeze([]),
      metrics: Object.freeze({
        entryCount: this.#cloneArray(payload.indexEntries).length,
        keyCount: this.#cloneArray(payload.indexKeys).length,
        mappingCount: this.#cloneArray(payload.indexMappings).length,
        partitionCount: this.#cloneArray(payload.indexPartitions).length,
        namespaceCount: this.#cloneArray(payload.indexNamespaces).length
      })
    });

    this.indexRecords.set(record.id, record);
    this.#emit('knowledge-index.created', record);
    this.#audit('CREATE_KNOWLEDGE_INDEX_RECORD', record);

    return record;
  }

  getKnowledgeIndexRecord(indexId) {
    const record = this.indexRecords.get(this.#requireString(indexId, 'indexId'));
    return record ? this.#clone(record) : null;
  }

  listKnowledgeIndexRecords({ tenantId } = {}) {
    return Array.from(this.indexRecords.values())
      .filter(record => !tenantId || record.tenantId === tenantId)
      .map(record => this.#clone(record));
  }

  refreshKnowledgeIndex(indexId, refreshMetadata = {}) {
    const record = this.#getExisting(indexId);
    const now = this.#now();

    const updated = this.#replaceRecord(record, {
      state: 'REFRESHED',
      refreshMetadata: this.#clone(refreshMetadata),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        updatedAt: now,
        refreshedAt: now
      })
    }, 'REFRESH_INDEX');

    this.#emit('knowledge-index.refreshed', updated);
    return updated;
  }

  validateKnowledgeIndex(indexId, validationMetadata = {}) {
    const record = this.#getExisting(indexId);
    const now = this.#now();

    const issues = this.#technicalValidate(record);

    const updated = this.#replaceRecord(record, {
      state: issues.length === 0 ? 'VALIDATED' : 'VALIDATION_FAILED',
      validationMetadata: Object.freeze({
        status: issues.length === 0 ? 'VALIDATED' : 'FAILED',
        issues,
        details: this.#clone(validationMetadata),
        validatedAt: now
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        updatedAt: now,
        validatedAt: now
      })
    }, 'VALIDATE_INDEX');

    this.#emit('knowledge-index.validated', updated);
    return updated;
  }

  approveKnowledgeIndex(indexId, approvalMetadata = {}) {
    const record = this.#getExisting(indexId);

    if (record.validationMetadata.status !== 'VALIDATED') {
      throw new Error('Knowledge index must be technically validated before approval.');
    }

    const now = this.#now();

    const updated = this.#replaceRecord(record, {
      state: 'APPROVED',
      approvalMetadata: Object.freeze({
        status: 'APPROVED',
        approver: approvalMetadata.approver || 'technical-owner',
        details: this.#clone(approvalMetadata),
        approvedAt: now
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        updatedAt: now,
        approvedAt: now
      })
    }, 'APPROVE_INDEX');

    this.#emit('knowledge-index.approved', updated);
    return updated;
  }

  createNextVersion(indexId, versionMetadata = {}) {
    const record = this.#getExisting(indexId);
    const now = this.#now();

    const updated = this.#replaceRecord(record, {
      state: 'VERSIONED',
      versionMetadata: Object.freeze({
        version: record.versionMetadata.version + 1,
        previousVersion: record.versionMetadata.version,
        createdAt: now,
        details: this.#clone(versionMetadata)
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        updatedAt: now
      })
    }, 'CREATE_INDEX_VERSION');

    this.#emit('knowledge-index.versioned', updated);
    return updated;
  }

  retireKnowledgeIndex(indexId, retirementMetadata = {}) {
    const record = this.#getExisting(indexId);
    const now = this.#now();

    const updated = this.#replaceRecord(record, {
      state: 'RETIRED',
      metadata: Object.freeze({
        ...record.metadata,
        retirement: this.#clone(retirementMetadata)
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        updatedAt: now,
        retiredAt: now
      })
    }, 'RETIRE_INDEX');

    this.#emit('knowledge-index.retired', updated);
    return updated;
  }

  #replaceRecord(record, patch, action) {
    const now = this.#now();

    const historyEntry = Object.freeze({
      action,
      timestamp: now,
      version: record.versionMetadata.version
    });

    const updated = Object.freeze({
      ...record,
      ...patch,
      history: Object.freeze([...record.history, historyEntry]),
      events: Object.freeze([
        ...record.events,
        Object.freeze({
          type: action,
          timestamp: now
        })
      ])
    });

    this.indexRecords.set(record.id, updated);
    this.#audit(action, updated);
    this.#collectMetrics(updated);

    return this.#clone(updated);
  }

  #technicalValidate(record) {
    const issues = [];

    if (!record.catalogRecordRef) issues.push('Missing catalogRecordRef.');
    if (!Array.isArray(record.indexEntries)) issues.push('indexEntries must be an array.');
    if (!Array.isArray(record.indexKeys)) issues.push('indexKeys must be an array.');
    if (!Array.isArray(record.indexMappings)) issues.push('indexMappings must be an array.');
    if (!Array.isArray(record.indexPartitions)) issues.push('indexPartitions must be an array.');
    if (!Array.isArray(record.indexNamespaces)) issues.push('indexNamespaces must be an array.');

    return Object.freeze(issues);
  }

  #getExisting(indexId) {
    const id = this.#requireString(indexId, 'indexId');
    const record = this.indexRecords.get(id);

    if (!record) {
      throw new Error(`Knowledge index record not found: ${id}`);
    }

    return record;
  }

  #emit(type, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, this.#clone(payload));
    }
  }

  #audit(action, payload) {
    if (this.auditHook && typeof this.auditHook.record === 'function') {
      this.auditHook.record({
        component: this.componentName,
        action,
        payload: this.#clone(payload),
        timestamp: this.#now()
      });
    }
  }

  #collectMetrics(record) {
    if (this.metricsCollector && typeof this.metricsCollector.collect === 'function') {
      this.metricsCollector.collect({
        component: this.componentName,
        recordId: record.id,
        tenantId: record.tenantId,
        metrics: this.#clone(record.metrics),
        timestamp: this.#now()
      });
    }
  }

  #requireString(value, fieldName) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`${fieldName} is required and must be a non-empty string.`);
    }

    return value.trim();
  }

  #assertObject(value, fieldName) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${fieldName} must be an object.`);
    }
  }

  #clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  #cloneArray(value) {
    return Array.isArray(value) ? this.#clone(value) : [];
  }

  #now() {
    return new Date().toISOString();
  }
}

module.exports = AIKnowledgeDecisionKnowledgeIndexManager;