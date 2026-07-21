/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionTraceabilityManager.js
 *
 * Responsibility:
 * Technical traceability of deterministic decision-support outputs generated
 * from already selected Knowledge Objects.
 *
 * Boundaries:
 * - No AI / LLM / Prompt / RAG / Embedding / NLP
 * - No semantic search
 * - No scoring / ranking / primary selection
 * - No schema validation
 * - No mapping / transformation
 * - No substantive decision-support logic
 * - No business logic
 */

'use strict';

const DEFAULT_MANAGER_VERSION = '1.0.0';

const TRACE_STATUS = Object.freeze({
  CREATED: 'CREATED',
  ACTIVE: 'ACTIVE',
  SEALED: 'SEALED',
  ARCHIVED: 'ARCHIVED',
  REVOKED: 'REVOKED',
});

const TRACE_EVENT = Object.freeze({
  TRACE_CREATED: 'knowledge.decision.trace.created',
  TRACE_UPDATED: 'knowledge.decision.trace.updated',
  TRACE_SEALED: 'knowledge.decision.trace.sealed',
  TRACE_ARCHIVED: 'knowledge.decision.trace.archived',
  TRACE_REVOKED: 'knowledge.decision.trace.revoked',
  TRACE_REFERENCE_ADDED: 'knowledge.decision.trace.reference.added',
  TRACE_LINEAGE_UPDATED: 'knowledge.decision.trace.lineage.updated',
});

class AIKnowledgeDecisionTraceabilityManager {
  constructor({
    registry,
    eventBus,
    metrics,
    logger,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock,
    idGenerator,
    config = {},
  } = {}) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.metrics = metrics;
    this.logger = logger;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock || { now: () => new Date() };
    this.idGenerator = idGenerator || (() => `decision-trace-${Date.now()}-${Math.random().toString(36).slice(2)}`);

    this.config = Object.freeze({
      managerVersion: DEFAULT_MANAGER_VERSION,
      maxHistoryEntries: 1000,
      sealImmutableRecords: true,
      ...config,
    });

    this.traceRecords = new Map();
    this.history = [];
    this.initialized = false;
  }

  initialize() {
    if (this.initialized) return this.snapshot();

    this.initialized = true;
    this.#emitMetric('knowledge_decision_traceability_manager_initialized', 1);
    this.#log('info', 'AIKnowledgeDecisionTraceabilityManager initialized');

    return this.snapshot();
  }

  createTraceRecord({
    tenantId,
    context = {},
    profile = {},
    policy = {},
    correlationId,
    knowledgeObjectReferences = [],
    decisionSupportOutputReferences = [],
    lineage = {},
    metadata = {},
  }) {
    this.#assertInitialized();
    this.#assertTenant(tenantId);

    const now = this.#now();
    const traceId = this.idGenerator();

    const record = Object.freeze({
      id: traceId,
      tenantId,
      status: TRACE_STATUS.CREATED,
      correlationId: correlationId || traceId,
      context: this.#clone(context),
      profile: this.#clone(profile),
      policy: this.#clone(policy),
      knowledgeObjectReferences: this.#clone(knowledgeObjectReferences),
      decisionSupportOutputReferences: this.#clone(decisionSupportOutputReferences),
      lineage: this.#clone(lineage),
      metadata: this.#clone(metadata),
      version: 1,
      createdAt: now,
      updatedAt: now,
      sealedAt: null,
      archivedAt: null,
      revokedAt: null,
    });

    this.#security('createTraceRecord', record);
    this.#privacy('createTraceRecord', record);
    this.#governance('createTraceRecord', record);
    this.#compliance('createTraceRecord', record);
    this.#audit('createTraceRecord', record);

    this.traceRecords.set(traceId, record);
    this.#recordHistory(TRACE_EVENT.TRACE_CREATED, record);
    this.#publish(TRACE_EVENT.TRACE_CREATED, record);
    this.#emitMetric('knowledge_decision_trace_record_created', 1);

    return record;
  }

  getTraceRecord(traceId) {
    this.#assertInitialized();
    return this.traceRecords.get(traceId) || null;
  }

  listTraceRecords({ tenantId, correlationId, status } = {}) {
    this.#assertInitialized();

    return Array.from(this.traceRecords.values()).filter((record) => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (correlationId && record.correlationId !== correlationId) return false;
      if (status && record.status !== status) return false;
      return true;
    });
  }

  addKnowledgeObjectReference(traceId, reference) {
    return this.#updateTrace(traceId, TRACE_EVENT.TRACE_REFERENCE_ADDED, (record) => ({
      ...record,
      knowledgeObjectReferences: [
        ...record.knowledgeObjectReferences,
        this.#clone(reference),
      ],
    }));
  }

  addDecisionSupportOutputReference(traceId, reference) {
    return this.#updateTrace(traceId, TRACE_EVENT.TRACE_REFERENCE_ADDED, (record) => ({
      ...record,
      decisionSupportOutputReferences: [
        ...record.decisionSupportOutputReferences,
        this.#clone(reference),
      ],
    }));
  }

  updateLineage(traceId, lineagePatch = {}) {
    return this.#updateTrace(traceId, TRACE_EVENT.TRACE_LINEAGE_UPDATED, (record) => ({
      ...record,
      lineage: {
        ...record.lineage,
        ...this.#clone(lineagePatch),
      },
    }));
  }

  activateTrace(traceId) {
    return this.#setStatus(traceId, TRACE_STATUS.ACTIVE, TRACE_EVENT.TRACE_UPDATED);
  }

  sealTrace(traceId) {
    return this.#updateTrace(traceId, TRACE_EVENT.TRACE_SEALED, (record) => ({
      ...record,
      status: TRACE_STATUS.SEALED,
      sealedAt: this.#now(),
    }));
  }

  archiveTrace(traceId) {
    return this.#updateTrace(traceId, TRACE_EVENT.TRACE_ARCHIVED, (record) => ({
      ...record,
      status: TRACE_STATUS.ARCHIVED,
      archivedAt: this.#now(),
    }));
  }

  revokeTrace(traceId, reason) {
    return this.#updateTrace(traceId, TRACE_EVENT.TRACE_REVOKED, (record) => ({
      ...record,
      status: TRACE_STATUS.REVOKED,
      revokedAt: this.#now(),
      metadata: {
        ...record.metadata,
        revokeReason: reason || null,
      },
    }));
  }

  getHistory({ traceId, tenantId } = {}) {
    return this.history.filter((entry) => {
      if (traceId && entry.traceId !== traceId) return false;
      if (tenantId && entry.tenantId !== tenantId) return false;
      return true;
    });
  }

  snapshot() {
    return Object.freeze({
      manager: 'AIKnowledgeDecisionTraceabilityManager',
      version: this.config.managerVersion,
      initialized: this.initialized,
      records: this.traceRecords.size,
      historyEntries: this.history.length,
      statuses: Object.freeze({ ...TRACE_STATUS }),
      events: Object.freeze({ ...TRACE_EVENT }),
    });
  }

  serialize() {
    return JSON.stringify({
      snapshot: this.snapshot(),
      traceRecords: Array.from(this.traceRecords.values()),
      history: this.history,
    });
  }

  #setStatus(traceId, status, eventName) {
    return this.#updateTrace(traceId, eventName, (record) => ({
      ...record,
      status,
    }));
  }

  #updateTrace(traceId, eventName, updater) {
    this.#assertInitialized();

    const current = this.traceRecords.get(traceId);
    if (!current) {
      throw new Error(`Decision trace record not found: ${traceId}`);
    }

    if (this.config.sealImmutableRecords && current.status === TRACE_STATUS.SEALED) {
      throw new Error(`Decision trace record is sealed and immutable: ${traceId}`);
    }

    const now = this.#now();
    const updated = Object.freeze({
      ...updater(current),
      version: current.version + 1,
      updatedAt: now,
    });

    this.#security(eventName, updated);
    this.#privacy(eventName, updated);
    this.#governance(eventName, updated);
    this.#compliance(eventName, updated);
    this.#audit(eventName, updated);

    this.traceRecords.set(traceId, updated);
    this.#recordHistory(eventName, updated);
    this.#publish(eventName, updated);
    this.#emitMetric('knowledge_decision_trace_record_updated', 1);

    return updated;
  }

  #recordHistory(eventName, record) {
    const entry = Object.freeze({
      id: this.idGenerator(),
      eventName,
      traceId: record.id,
      tenantId: record.tenantId,
      correlationId: record.correlationId,
      status: record.status,
      version: record.version,
      timestamp: this.#now(),
    });

    this.history.push(entry);

    if (this.history.length > this.config.maxHistoryEntries) {
      this.history.shift();
    }
  }

  #publish(eventName, payload) {
    if (this.eventBus?.publish) {
      this.eventBus.publish(eventName, this.#clone(payload));
    }
  }

  #audit(action, payload) {
    if (this.auditHook?.record) {
      this.auditHook.record(action, this.#clone(payload));
    }
  }

  #governance(action, payload) {
    if (this.governanceHook?.evaluate) {
      this.governanceHook.evaluate(action, this.#clone(payload));
    }
  }

  #compliance(action, payload) {
    if (this.complianceHook?.check) {
      this.complianceHook.check(action, this.#clone(payload));
    }
  }

  #security(action, payload) {
    if (this.securityHook?.authorize) {
      this.securityHook.authorize(action, this.#clone(payload));
    }
  }

  #privacy(action, payload) {
    if (this.privacyHook?.inspect) {
      this.privacyHook.inspect(action, this.#clone(payload));
    }
  }

  #emitMetric(name, value) {
    if (this.metrics?.increment) {
      this.metrics.increment(name, value);
    }
  }

  #log(level, message, data = {}) {
    if (this.logger?.[level]) {
      this.logger[level](message, data);
    }
  }

  #assertInitialized() {
    if (!this.initialized) {
      throw new Error('AIKnowledgeDecisionTraceabilityManager is not initialized');
    }
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('tenantId is required');
    }
  }

  #now() {
    return this.clock.now().toISOString();
  }

  #clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }
}

module.exports = {
  AIKnowledgeDecisionTraceabilityManager,
  TRACE_STATUS,
  TRACE_EVENT,
};