'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * AIKnowledgeDecisionKnowledgeBaseManager.js
 *
 * Scope:
 * Enterprise infrastructure manager dedicated exclusively to the technical
 * management of the centralized Knowledge Base derived from validated and
 * published lessons learned records.
 *
 * This component is infrastructure-only.
 * It does not perform AI, LLM, prompt, RAG, embedding, semantic search,
 * primary scoring, ranking, business logic or functional decision support.
 */

class AIKnowledgeDecisionKnowledgeBaseManager {
  constructor({
    registry,
    config = {},
    metadataManager,
    policyManager,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    eventBus,
    logger,
    clock,
    idGenerator
  } = {}) {
    if (!registry) {
      throw new Error('AIKnowledgeDecisionKnowledgeBaseManager requires a registry');
    }

    this.registry = registry;
    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionKnowledgeBaseManager',
      layer: 'AI_KNOWLEDGE_LAYER',
      domain: 'DECISION_KNOWLEDGE_BASE',
      immutableRecords: true,
      multiTenant: true,
      versionable: true,
      observable: true,
      ...config
    });

    this.metadataManager = metadataManager || null;
    this.policyManager = policyManager || null;
    this.auditManager = auditManager || null;
    this.governanceManager = governanceManager || null;
    this.complianceManager = complianceManager || null;
    this.securityManager = securityManager || null;
    this.privacyManager = privacyManager || null;
    this.eventBus = eventBus || null;
    this.logger = logger || console;
    this.clock = clock || { now: () => new Date() };
    this.idGenerator = idGenerator || (() => `kb_${Date.now()}_${Math.random().toString(36).slice(2)}`);

    this.records = new Map();
    this.entries = new Map();
    this.history = new Map();
    this.events = new Map();
    this.metrics = new Map();

    Object.freeze(this);
  }

  createKnowledgeBaseRecord(payload = {}, context = {}) {
    this.#assertObject(payload, 'payload');
    this.#assertObject(context, 'context');

    const tenantId = this.#resolveTenantId(context);
    const now = this.clock.now().toISOString();
    const recordId = this.idGenerator();

    const sourceReferences = this.#normalizeSourceReferences(payload.sourceReferences);

    this.#validateAllowedReferencesOnly(sourceReferences);

    const record = Object.freeze({
      id: recordId,
      tenantId,
      type: 'KNOWLEDGE_BASE_RECORD',
      state: payload.state || 'REGISTERED',
      classification: Object.freeze(payload.classification || {}),
      category: payload.category || 'INFRASTRUCTURAL_KNOWLEDGE',
      profile: Object.freeze(payload.profile || {}),
      policy: Object.freeze(payload.policy || {}),
      context: Object.freeze(payload.context || {}),
      metadata: Object.freeze({
        createdAt: now,
        createdBy: context.actor || 'system',
        updatedAt: now,
        updatedBy: context.actor || 'system',
        version: 1,
        immutable: true,
        source: 'AIKnowledgeDecisionLessonsLearnedManager',
        ...payload.metadata
      }),
      lifecycle: Object.freeze({
        registeredAt: now,
        validatedAt: payload.lifecycle?.validatedAt || null,
        approvedAt: payload.lifecycle?.approvedAt || null,
        publishedAt: payload.lifecycle?.publishedAt || null,
        archivedAt: null
      }),
      ownership: Object.freeze(payload.ownership || {}),
      correlations: Object.freeze(payload.correlations || []),
      procedures: Object.freeze(payload.procedures || []),
      references: Object.freeze(sourceReferences),
      artifacts: Object.freeze(payload.artifacts || []),
      documentationMetadata: Object.freeze(payload.documentationMetadata || {}),
      publicationMetadata: Object.freeze(payload.publicationMetadata || {}),
      retentionMetadata: Object.freeze(payload.retentionMetadata || {}),
      archivalMetadata: Object.freeze(payload.archivalMetadata || {}),
      indexingMetadata: Object.freeze(payload.indexingMetadata || {}),
      versionMetadata: Object.freeze({
        currentVersion: 1,
        previousVersionId: null,
        versionReason: payload.versionReason || 'INITIAL_REGISTRATION'
      }),
      traceability: Object.freeze({
        upstreamComponent: 'AIKnowledgeDecisionLessonsLearnedManager',
        downstreamUsage: 'INFRASTRUCTURAL_CONSULTATION_ONLY',
        sourceReferencesCount: sourceReferences.length
      }),
      validation: Object.freeze(payload.validation || {}),
      approval: Object.freeze(payload.approval || {}),
      metrics: Object.freeze(payload.metrics || {})
    });

    this.records.set(recordId, record);
    this.#appendHistory(recordId, 'CREATED', record, context);
    this.#emitEvent('knowledgeBase.record.created', record, context);
    this.#audit('CREATE_KNOWLEDGE_BASE_RECORD', record, context);

    return record;
  }

  createKnowledgeEntry(recordId, payload = {}, context = {}) {
    const record = this.#getRecordOrThrow(recordId);
    const now = this.clock.now().toISOString();
    const entryId = this.idGenerator();

    const entry = Object.freeze({
      id: entryId,
      recordId,
      tenantId: record.tenantId,
      type: 'KNOWLEDGE_ENTRY',
      title: payload.title || null,
      technicalDescription: payload.technicalDescription || null,
      state: payload.state || 'REGISTERED',
      category: payload.category || record.category,
      classification: Object.freeze(payload.classification || record.classification),
      metadata: Object.freeze({
        createdAt: now,
        createdBy: context.actor || 'system',
        version: 1,
        immutable: true,
        ...payload.metadata
      }),
      references: Object.freeze(this.#normalizeSourceReferences(payload.references || record.references)),
      artifacts: Object.freeze(payload.artifacts || []),
      documentationMetadata: Object.freeze(payload.documentationMetadata || {}),
      publicationMetadata: Object.freeze(payload.publicationMetadata || {}),
      retentionMetadata: Object.freeze(payload.retentionMetadata || {}),
      archivalMetadata: Object.freeze(payload.archivalMetadata || {}),
      indexingMetadata: Object.freeze(payload.indexingMetadata || {}),
      versionMetadata: Object.freeze({
        currentVersion: 1,
        parentRecordVersion: record.metadata.version,
        previousVersionId: null
      })
    });

    this.entries.set(entryId, entry);
    this.#appendHistory(recordId, 'ENTRY_CREATED', entry, context);
    this.#emitEvent('knowledgeBase.entry.created', entry, context);
    this.#audit('CREATE_KNOWLEDGE_ENTRY', entry, context);

    return entry;
  }

  versionKnowledgeBaseRecord(recordId, patch = {}, context = {}) {
    const current = this.#getRecordOrThrow(recordId);
    const now = this.clock.now().toISOString();

    const nextVersion = Object.freeze({
      ...current,
      id: this.idGenerator(),
      metadata: Object.freeze({
        ...current.metadata,
        updatedAt: now,
        updatedBy: context.actor || 'system',
        version: current.metadata.version + 1
      }),
      versionMetadata: Object.freeze({
        currentVersion: current.metadata.version + 1,
        previousVersionId: current.id,
        versionReason: patch.versionReason || 'TECHNICAL_VERSION_UPDATE'
      }),
      state: patch.state || current.state,
      classification: Object.freeze(patch.classification || current.classification),
      category: patch.category || current.category,
      documentationMetadata: Object.freeze(patch.documentationMetadata || current.documentationMetadata),
      publicationMetadata: Object.freeze(patch.publicationMetadata || current.publicationMetadata),
      retentionMetadata: Object.freeze(patch.retentionMetadata || current.retentionMetadata),
      archivalMetadata: Object.freeze(patch.archivalMetadata || current.archivalMetadata),
      indexingMetadata: Object.freeze(patch.indexingMetadata || current.indexingMetadata)
    });

    this.records.set(nextVersion.id, nextVersion);
    this.#appendHistory(current.id, 'VERSION_CREATED', nextVersion, context);
    this.#emitEvent('knowledgeBase.record.versioned', nextVersion, context);
    this.#audit('VERSION_KNOWLEDGE_BASE_RECORD', nextVersion, context);

    return nextVersion;
  }

  archiveKnowledgeBaseRecord(recordId, archivalMetadata = {}, context = {}) {
    const current = this.#getRecordOrThrow(recordId);
    const now = this.clock.now().toISOString();

    const archived = Object.freeze({
      ...current,
      state: 'ARCHIVED',
      lifecycle: Object.freeze({
        ...current.lifecycle,
        archivedAt: now
      }),
      archivalMetadata: Object.freeze({
        archivedAt: now,
        archivedBy: context.actor || 'system',
        reason: archivalMetadata.reason || 'TECHNICAL_ARCHIVAL',
        ...archivalMetadata
      }),
      metadata: Object.freeze({
        ...current.metadata,
        updatedAt: now,
        updatedBy: context.actor || 'system',
        version: current.metadata.version + 1
      }),
      versionMetadata: Object.freeze({
        currentVersion: current.metadata.version + 1,
        previousVersionId: current.id,
        versionReason: 'TECHNICAL_ARCHIVAL'
      })
    });

    this.records.set(archived.id, archived);
    this.#appendHistory(recordId, 'ARCHIVED', archived, context);
    this.#emitEvent('knowledgeBase.record.archived', archived, context);
    this.#audit('ARCHIVE_KNOWLEDGE_BASE_RECORD', archived, context);

    return archived;
  }

  getKnowledgeBaseRecord(recordId) {
    return this.records.get(recordId) || null;
  }

  getKnowledgeEntry(entryId) {
    return this.entries.get(entryId) || null;
  }

  listKnowledgeBaseRecords({ tenantId, state, category } = {}) {
    return Array.from(this.records.values()).filter((record) => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (state && record.state !== state) return false;
      if (category && record.category !== category) return false;
      return true;
    });
  }

  listKnowledgeEntries({ tenantId, recordId, state, category } = {}) {
    return Array.from(this.entries.values()).filter((entry) => {
      if (tenantId && entry.tenantId !== tenantId) return false;
      if (recordId && entry.recordId !== recordId) return false;
      if (state && entry.state !== state) return false;
      if (category && entry.category !== category) return false;
      return true;
    });
  }

  getKnowledgeHistory(recordId) {
    return Object.freeze([...(this.history.get(recordId) || [])]);
  }

  getKnowledgeEvents(recordId) {
    return Object.freeze([...(this.events.get(recordId) || [])]);
  }

  getMetrics() {
    return Object.freeze({
      records: this.records.size,
      entries: this.entries.size,
      historyItems: Array.from(this.history.values()).reduce((sum, items) => sum + items.length, 0),
      events: Array.from(this.events.values()).reduce((sum, items) => sum + items.length, 0)
    });
  }

  serialize() {
    return Object.freeze({
      component: this.config.componentName,
      config: this.config,
      records: Array.from(this.records.values()),
      entries: Array.from(this.entries.values()),
      metrics: this.getMetrics()
    });
  }

  #getRecordOrThrow(recordId) {
    const record = this.records.get(recordId);

    if (!record) {
      throw new Error(`Knowledge base record not found: ${recordId}`);
    }

    return record;
  }

  #resolveTenantId(context) {
    if (!context.tenantId && this.config.multiTenant) {
      throw new Error('tenantId is required for multi-tenant knowledge base operations');
    }

    return context.tenantId || 'default';
  }

  #normalizeSourceReferences(references = []) {
    if (!Array.isArray(references)) {
      throw new Error('sourceReferences must be an array');
    }

    return references.map((reference) =>
      Object.freeze({
        type: reference.type,
        id: reference.id,
        component: reference.component || null,
        immutable: true,
        metadata: Object.freeze(reference.metadata || {})
      })
    );
  }

  #validateAllowedReferencesOnly(references) {
    const allowedTypes = new Set([
      'LESSONS_LEARNED_RECORD',
      'POST_CLOSURE_REVIEW_RECORD',
      'RESOLUTION_CLOSURE_RECORD',
      'RESOLUTION_VERIFICATION_RECORD',
      'RESOLUTION_RECORD',
      'KNOWN_ERROR_RECORD',
      'PROBLEM_RECORD',
      'INCIDENT_RECORD',
      'ALERT_RECORD',
      'NOTIFICATION_RECORD',
      'DELIVERY_RECORD',
      'DISTRIBUTION_RECORD',
      'PUBLICATION_RECORD',
      'DECISION_SUPPORT_OUTPUT'
    ]);

    for (const reference of references) {
      if (!allowedTypes.has(reference.type)) {
        throw new Error(`Unsupported knowledge base reference type: ${reference.type}`);
      }
    }
  }

  #appendHistory(recordId, action, snapshot, context) {
    const items = this.history.get(recordId) || [];

    items.push(
      Object.freeze({
        id: this.idGenerator(),
        recordId,
        action,
        timestamp: this.clock.now().toISOString(),
        actor: context.actor || 'system',
        snapshot
      })
    );

    this.history.set(recordId, Object.freeze(items));
  }

  #emitEvent(name, payload, context) {
    const event = Object.freeze({
      id: this.idGenerator(),
      name,
      timestamp: this.clock.now().toISOString(),
      tenantId: payload.tenantId,
      payload,
      context: Object.freeze(context)
    });

    const items = this.events.get(payload.id) || [];
    items.push(event);
    this.events.set(payload.id, Object.freeze(items));

    if (this.eventBus && typeof this.eventBus.publish === 'function') {
      this.eventBus.publish(name, event);
    }
  }

  #audit(action, payload, context) {
    if (this.auditManager && typeof this.auditManager.record === 'function') {
      this.auditManager.record({
        component: this.config.componentName,
        action,
        tenantId: payload.tenantId,
        recordId: payload.id,
        timestamp: this.clock.now().toISOString(),
        actor: context.actor || 'system',
        metadata: payload.metadata || {}
      });
    }
  }

  #assertObject(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${label} must be an object`);
    }
  }
}

module.exports = AIKnowledgeDecisionKnowledgeBaseManager;