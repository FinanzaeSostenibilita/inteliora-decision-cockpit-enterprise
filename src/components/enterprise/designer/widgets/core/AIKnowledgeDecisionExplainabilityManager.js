/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionExplainabilityManager.js
 *
 * Responsibility:
 * Technical explainability management for already generated and already traced
 * decision-support outputs in the Knowledge Layer.
 *
 * Exclusions:
 * No AI, no LLM, no prompt handling, no RAG, no embeddings, no vector database,
 * no NLP, no semantic search, no primary scoring, no primary ranking,
 * no primary selection, no schema validation, no mapping, no data transformation,
 * no substantive decision support, no business logic.
 */

'use strict';

const DEFAULT_MANAGER_VERSION = '2.0.0';
const DEFAULT_TENANT_ID = 'default';
const DEFAULT_MAX_HISTORY = 500;
const DEFAULT_MAX_RECORDS = 10000;

const EXPLAINABILITY_RECORD_STATUS = Object.freeze({
  DRAFT: 'draft',
  ACTIVE: 'active',
  ARCHIVED: 'archived',
  REVOKED: 'revoked',
});

const EXPLANATION_CONTEXT_STATUS = Object.freeze({
  OPEN: 'open',
  CLOSED: 'closed',
  ARCHIVED: 'archived',
});

const EXPLANATION_PROFILE_STATUS = Object.freeze({
  ACTIVE: 'active',
  DISABLED: 'disabled',
  ARCHIVED: 'archived',
});

const EXPLANATION_POLICY_STATUS = Object.freeze({
  ACTIVE: 'active',
  DISABLED: 'disabled',
  ARCHIVED: 'archived',
});

const EXPLAINABILITY_EVENT_TYPE = Object.freeze({
  RECORD_REGISTERED: 'explainability.record.registered',
  RECORD_UPDATED: 'explainability.record.updated',
  RECORD_ARCHIVED: 'explainability.record.archived',
  RECORD_REVOKED: 'explainability.record.revoked',
  CONTEXT_REGISTERED: 'explainability.context.registered',
  PROFILE_REGISTERED: 'explainability.profile.registered',
  POLICY_REGISTERED: 'explainability.policy.registered',
  HOOK_EXECUTED: 'explainability.hook.executed',
  METRIC_RECORDED: 'explainability.metric.recorded',
});

class AIKnowledgeDecisionExplainabilityManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'ai-knowledge-decision-explainability-manager';
    this.version = options.version || DEFAULT_MANAGER_VERSION;
    this.tenantId = options.tenantId || DEFAULT_TENANT_ID;

    this.clock = options.clock || (() => new Date().toISOString());
    this.idGenerator = options.idGenerator || this.#defaultIdGenerator;

    this.eventBus = options.eventBus || null;
    this.logger = options.logger || console;
    this.auditHook = options.auditHook || null;
    this.governanceHook = options.governanceHook || null;
    this.complianceHook = options.complianceHook || null;
    this.securityHook = options.securityHook || null;
    this.privacyHook = options.privacyHook || null;

    this.maxHistory = Number.isInteger(options.maxHistory)
      ? options.maxHistory
      : DEFAULT_MAX_HISTORY;

    this.maxRecords = Number.isInteger(options.maxRecords)
      ? options.maxRecords
      : DEFAULT_MAX_RECORDS;

    this.records = new Map();
    this.contexts = new Map();
    this.profiles = new Map();
    this.policies = new Map();
    this.history = [];
    this.metrics = new Map();
    this.events = [];

    this.lifecycle = {
      initialized: true,
      initializedAt: this.clock(),
      disposed: false,
    };

    Object.seal(this);
  }

  registerExplanationContext(context = {}) {
    this.#assertActive();

    const now = this.clock();
    const contextId = context.contextId || this.idGenerator('explanation-context');

    const normalized = Object.freeze({
      contextId,
      tenantId: context.tenantId || this.tenantId,
      status: context.status || EXPLANATION_CONTEXT_STATUS.OPEN,
      correlationId: context.correlationId || this.idGenerator('correlation'),
      traceRecordIds: this.#asFrozenArray(context.traceRecordIds),
      decisionSupportOutputIds: this.#asFrozenArray(context.decisionSupportOutputIds),
      knowledgeObjectIds: this.#asFrozenArray(context.knowledgeObjectIds),
      metadata: this.#clone(context.metadata || {}),
      createdAt: now,
      updatedAt: now,
      version: 1,
    });

    this.contexts.set(contextId, normalized);
    this.#recordHistory(EXPLAINABILITY_EVENT_TYPE.CONTEXT_REGISTERED, normalized);
    this.#emit(EXPLAINABILITY_EVENT_TYPE.CONTEXT_REGISTERED, normalized);

    return normalized;
  }

  registerExplanationProfile(profile = {}) {
    this.#assertActive();

    const now = this.clock();
    const profileId = profile.profileId || this.idGenerator('explanation-profile');

    const normalized = Object.freeze({
      profileId,
      tenantId: profile.tenantId || this.tenantId,
      name: profile.name || profileId,
      status: profile.status || EXPLANATION_PROFILE_STATUS.ACTIVE,
      technicalRationaleMode: profile.technicalRationaleMode || 'metadata-only',
      allowedMetadataKeys: this.#asFrozenArray(profile.allowedMetadataKeys),
      deniedMetadataKeys: this.#asFrozenArray(profile.deniedMetadataKeys),
      policyIds: this.#asFrozenArray(profile.policyIds),
      metadata: this.#clone(profile.metadata || {}),
      createdAt: now,
      updatedAt: now,
      version: 1,
    });

    this.profiles.set(profileId, normalized);
    this.#recordHistory(EXPLAINABILITY_EVENT_TYPE.PROFILE_REGISTERED, normalized);
    this.#emit(EXPLAINABILITY_EVENT_TYPE.PROFILE_REGISTERED, normalized);

    return normalized;
  }

  registerExplanationPolicy(policy = {}) {
    this.#assertActive();

    const now = this.clock();
    const policyId = policy.policyId || this.idGenerator('explanation-policy');

    const normalized = Object.freeze({
      policyId,
      tenantId: policy.tenantId || this.tenantId,
      name: policy.name || policyId,
      status: policy.status || EXPLANATION_POLICY_STATUS.ACTIVE,
      requiredReferences: this.#asFrozenArray(policy.requiredReferences),
      retentionClass: policy.retentionClass || 'standard',
      visibility: policy.visibility || 'internal',
      metadata: this.#clone(policy.metadata || {}),
      createdAt: now,
      updatedAt: now,
      version: 1,
    });

    this.policies.set(policyId, normalized);
    this.#recordHistory(EXPLAINABILITY_EVENT_TYPE.POLICY_REGISTERED, normalized);
    this.#emit(EXPLAINABILITY_EVENT_TYPE.POLICY_REGISTERED, normalized);

    return normalized;
  }

  registerExplainabilityRecord(record = {}) {
    this.#assertActive();
    this.#assertCapacity();

    const now = this.clock();
    const recordId = record.recordId || this.idGenerator('explainability-record');

    const normalized = Object.freeze({
      recordId,
      tenantId: record.tenantId || this.tenantId,
      status: record.status || EXPLAINABILITY_RECORD_STATUS.ACTIVE,
      correlationId: record.correlationId || this.idGenerator('correlation'),

      explanationContextId: record.explanationContextId || null,
      explanationProfileId: record.explanationProfileId || null,
      explanationPolicyIds: this.#asFrozenArray(record.explanationPolicyIds),

      knowledgeObjectIds: this.#asFrozenArray(record.knowledgeObjectIds),
      decisionSupportOutputIds: this.#asFrozenArray(record.decisionSupportOutputIds),
      traceRecordIds: this.#asFrozenArray(record.traceRecordIds),

      rationale: Object.freeze({
        type: 'technical-non-substantive',
        summary: record.rationale?.summary || null,
        factors: this.#asFrozenArray(record.rationale?.factors),
        constraints: this.#asFrozenArray(record.rationale?.constraints),
        exclusions: this.#asFrozenArray(record.rationale?.exclusions),
        notes: record.rationale?.notes || null,
      }),

      explainabilityMetadata: this.#clone(record.explainabilityMetadata || {}),
      securityMetadata: this.#clone(record.securityMetadata || {}),
      privacyMetadata: this.#clone(record.privacyMetadata || {}),
      governanceMetadata: this.#clone(record.governanceMetadata || {}),
      complianceMetadata: this.#clone(record.complianceMetadata || {}),

      createdAt: now,
      updatedAt: now,
      version: 1,
    });

    this.records.set(recordId, normalized);
    this.#recordMetric('records.registered', 1);
    this.#recordHistory(EXPLAINABILITY_EVENT_TYPE.RECORD_REGISTERED, normalized);
    this.#emit(EXPLAINABILITY_EVENT_TYPE.RECORD_REGISTERED, normalized);
    this.#runHooks(EXPLAINABILITY_EVENT_TYPE.RECORD_REGISTERED, normalized);

    return normalized;
  }

  updateExplainabilityRecord(recordId, patch = {}) {
    this.#assertActive();

    const existing = this.records.get(recordId);
    if (!existing) {
      throw new Error(`Explainability record not found: ${recordId}`);
    }

    const now = this.clock();

    const updated = Object.freeze({
      ...existing,
      status: patch.status || existing.status,
      explanationContextId:
        patch.explanationContextId !== undefined
          ? patch.explanationContextId
          : existing.explanationContextId,
      explanationProfileId:
        patch.explanationProfileId !== undefined
          ? patch.explanationProfileId
          : existing.explanationProfileId,
      explanationPolicyIds:
        patch.explanationPolicyIds !== undefined
          ? this.#asFrozenArray(patch.explanationPolicyIds)
          : existing.explanationPolicyIds,
      rationale:
        patch.rationale !== undefined
          ? Object.freeze({
              type: 'technical-non-substantive',
              summary: patch.rationale?.summary || existing.rationale.summary,
              factors: this.#asFrozenArray(
                patch.rationale?.factors || existing.rationale.factors
              ),
              constraints: this.#asFrozenArray(
                patch.rationale?.constraints || existing.rationale.constraints
              ),
              exclusions: this.#asFrozenArray(
                patch.rationale?.exclusions || existing.rationale.exclusions
              ),
              notes: patch.rationale?.notes || existing.rationale.notes,
            })
          : existing.rationale,
      explainabilityMetadata:
        patch.explainabilityMetadata !== undefined
          ? this.#clone(patch.explainabilityMetadata)
          : existing.explainabilityMetadata,
      updatedAt: now,
      version: existing.version + 1,
    });

    this.records.set(recordId, updated);
    this.#recordMetric('records.updated', 1);
    this.#recordHistory(EXPLAINABILITY_EVENT_TYPE.RECORD_UPDATED, updated);
    this.#emit(EXPLAINABILITY_EVENT_TYPE.RECORD_UPDATED, updated);
    this.#runHooks(EXPLAINABILITY_EVENT_TYPE.RECORD_UPDATED, updated);

    return updated;
  }

  archiveExplainabilityRecord(recordId, metadata = {}) {
    return this.updateExplainabilityRecord(recordId, {
      status: EXPLAINABILITY_RECORD_STATUS.ARCHIVED,
      explainabilityMetadata: {
        ...this.getExplainabilityRecord(recordId).explainabilityMetadata,
        archivedAt: this.clock(),
        archiveMetadata: this.#clone(metadata),
      },
    });
  }

  revokeExplainabilityRecord(recordId, reason = null) {
    const updated = this.updateExplainabilityRecord(recordId, {
      status: EXPLAINABILITY_RECORD_STATUS.REVOKED,
      explainabilityMetadata: {
        ...this.getExplainabilityRecord(recordId).explainabilityMetadata,
        revokedAt: this.clock(),
        revokeReason: reason,
      },
    });

    this.#recordHistory(EXPLAINABILITY_EVENT_TYPE.RECORD_REVOKED, updated);
    this.#emit(EXPLAINABILITY_EVENT_TYPE.RECORD_REVOKED, updated);

    return updated;
  }

  getExplainabilityRecord(recordId) {
    const record = this.records.get(recordId);
    if (!record) {
      throw new Error(`Explainability record not found: ${recordId}`);
    }

    return record;
  }

  listExplainabilityRecords(filter = {}) {
    return Array.from(this.records.values()).filter((record) => {
      if (filter.tenantId && record.tenantId !== filter.tenantId) return false;
      if (filter.status && record.status !== filter.status) return false;
      if (
        filter.correlationId &&
        record.correlationId !== filter.correlationId
      ) {
        return false;
      }
      if (
        filter.traceRecordId &&
        !record.traceRecordIds.includes(filter.traceRecordId)
      ) {
        return false;
      }
      if (
        filter.decisionSupportOutputId &&
        !record.decisionSupportOutputIds.includes(filter.decisionSupportOutputId)
      ) {
        return false;
      }
      if (
        filter.knowledgeObjectId &&
        !record.knowledgeObjectIds.includes(filter.knowledgeObjectId)
      ) {
        return false;
      }

      return true;
    });
  }

  getExplanationContext(contextId) {
    const context = this.contexts.get(contextId);
    if (!context) {
      throw new Error(`Explanation context not found: ${contextId}`);
    }

    return context;
  }

  getExplanationProfile(profileId) {
    const profile = this.profiles.get(profileId);
    if (!profile) {
      throw new Error(`Explanation profile not found: ${profileId}`);
    }

    return profile;
  }

  getExplanationPolicy(policyId) {
    const policy = this.policies.get(policyId);
    if (!policy) {
      throw new Error(`Explanation policy not found: ${policyId}`);
    }

    return policy;
  }

  getMetrics() {
    return Object.freeze(Object.fromEntries(this.metrics.entries()));
  }

  getHistory(limit = this.maxHistory) {
    return Object.freeze(this.history.slice(-limit));
  }

  serialize() {
    return JSON.stringify({
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      lifecycle: this.lifecycle,
      records: Array.from(this.records.entries()),
      contexts: Array.from(this.contexts.entries()),
      profiles: Array.from(this.profiles.entries()),
      policies: Array.from(this.policies.entries()),
      history: this.history,
      metrics: Array.from(this.metrics.entries()),
      events: this.events,
    });
  }

  static deserialize(serialized, options = {}) {
    const payload =
      typeof serialized === 'string' ? JSON.parse(serialized) : serialized;

    const manager = new AIKnowledgeDecisionExplainabilityManager({
      ...options,
      managerId: payload.managerId,
      version: payload.version,
      tenantId: payload.tenantId,
    });

    manager.lifecycle = payload.lifecycle;
    manager.records = new Map(payload.records || []);
    manager.contexts = new Map(payload.contexts || []);
    manager.profiles = new Map(payload.profiles || []);
    manager.policies = new Map(payload.policies || []);
    manager.history = payload.history || [];
    manager.metrics = new Map(payload.metrics || []);
    manager.events = payload.events || [];

    return manager;
  }

  dispose() {
    this.lifecycle = Object.freeze({
      ...this.lifecycle,
      disposed: true,
      disposedAt: this.clock(),
    });
  }

  #assertActive() {
    if (this.lifecycle.disposed) {
      throw new Error('AIKnowledgeDecisionExplainabilityManager is disposed');
    }
  }

  #assertCapacity() {
    if (this.records.size >= this.maxRecords) {
      throw new Error(
        `Explainability record capacity exceeded: ${this.maxRecords}`
      );
    }
  }

  #recordMetric(name, value) {
    const current = this.metrics.get(name) || 0;
    this.metrics.set(name, current + value);

    this.#emit(EXPLAINABILITY_EVENT_TYPE.METRIC_RECORDED, {
      name,
      value,
      total: current + value,
      recordedAt: this.clock(),
    });
  }

  #recordHistory(type, payload) {
    this.history.push(
      Object.freeze({
        type,
        payload,
        recordedAt: this.clock(),
      })
    );

    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  #emit(type, payload) {
    const event = Object.freeze({
      type,
      managerId: this.managerId,
      tenantId: this.tenantId,
      payload,
      emittedAt: this.clock(),
    });

    this.events.push(event);

    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, event);
    }

    return event;
  }

  #runHooks(type, payload) {
    const hooks = [
      ['audit', this.auditHook],
      ['governance', this.governanceHook],
      ['compliance', this.complianceHook],
      ['security', this.securityHook],
      ['privacy', this.privacyHook],
    ];

    for (const [hookName, hook] of hooks) {
      if (typeof hook === 'function') {
        hook({
          type,
          hookName,
          managerId: this.managerId,
          tenantId: this.tenantId,
          payload,
          executedAt: this.clock(),
        });

        this.#emit(EXPLAINABILITY_EVENT_TYPE.HOOK_EXECUTED, {
          hookName,
          sourceEventType: type,
          recordId: payload.recordId || null,
        });
      }
    }
  }

  #asFrozenArray(value) {
    if (!value) return Object.freeze([]);
    return Object.freeze(Array.isArray(value) ? [...value] : [value]);
  }

  #clone(value) {
    return Object.freeze(JSON.parse(JSON.stringify(value || {})));
  }

  #defaultIdGenerator(prefix) {
    return `${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }
}

module.exports = {
  AIKnowledgeDecisionExplainabilityManager,
  EXPLAINABILITY_RECORD_STATUS,
  EXPLANATION_CONTEXT_STATUS,
  EXPLANATION_PROFILE_STATUS,
  EXPLANATION_POLICY_STATUS,
  EXPLAINABILITY_EVENT_TYPE,
};