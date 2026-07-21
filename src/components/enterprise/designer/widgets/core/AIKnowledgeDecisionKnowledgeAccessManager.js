'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionKnowledgeAccessManager
 *
 * Technical infrastructure manager for controlled access to already retrieved,
 * validated and approved Enterprise Knowledge Base references.
 *
 * Scope:
 * - Access records
 * - Access contexts
 * - Access profiles
 * - Access policies
 * - Access classifications
 * - Access states
 * - Access metadata
 * - Access lifecycle
 * - Technical ownership
 * - Technical correlations
 * - Technical schemas
 * - Technical parameters
 * - Technical scopes
 * - Technical namespaces
 * - Retrieval/query/index/catalog/base/result references
 * - Authorization metadata
 * - Technical validation
 * - Technical approval
 * - Version metadata
 * - History
 * - Events
 * - Metrics
 * - Audit, governance, compliance, security, privacy hooks
 *
 * This component does not modify any upstream record or reference.
 */

const DEFAULT_ACCESS_STATES = Object.freeze({
  DRAFT: 'draft',
  REGISTERED: 'registered',
  VALIDATED: 'validated',
  APPROVED: 'approved',
  AUTHORIZED: 'authorized',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  REVOKED: 'revoked',
  EXPIRED: 'expired',
  ARCHIVED: 'archived'
});

const DEFAULT_ACCESS_EVENTS = Object.freeze({
  REGISTERED: 'knowledge.access.registered',
  VALIDATED: 'knowledge.access.validated',
  APPROVED: 'knowledge.access.approved',
  AUTHORIZED: 'knowledge.access.authorized',
  ACTIVATED: 'knowledge.access.activated',
  SUSPENDED: 'knowledge.access.suspended',
  REVOKED: 'knowledge.access.revoked',
  EXPIRED: 'knowledge.access.expired',
  ARCHIVED: 'knowledge.access.archived',
  READ: 'knowledge.access.read'
});

const DEFAULT_ACCESS_CLASSIFICATIONS = Object.freeze({
  INFRASTRUCTURE: 'infrastructure',
  TECHNICAL: 'technical',
  CONTROLLED: 'controlled',
  RESTRICTED: 'restricted',
  INTERNAL: 'internal',
  CONFIDENTIAL: 'confidential'
});

class AIKnowledgeDecisionKnowledgeAccessManager {
  constructor({
    registry,
    config = {},
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    metricsHook,
    logger,
    clock,
    idGenerator
  } = {}) {
    if (!registry) {
      throw new Error('AIKnowledgeDecisionKnowledgeAccessManager requires a registry instance.');
    }

    this.registry = registry;
    this.config = Object.freeze({
      tenantRequired: true,
      immutableRecords: true,
      versioningEnabled: true,
      eventEmissionEnabled: true,
      metricsEnabled: true,
      allowedStates: Object.values(DEFAULT_ACCESS_STATES),
      allowedClassifications: Object.values(DEFAULT_ACCESS_CLASSIFICATIONS),
      ...config
    });

    this.eventBus = eventBus || null;
    this.auditHook = auditHook || null;
    this.governanceHook = governanceHook || null;
    this.complianceHook = complianceHook || null;
    this.securityHook = securityHook || null;
    this.privacyHook = privacyHook || null;
    this.metricsHook = metricsHook || null;
    this.logger = logger || console;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || (() => `knowledge_access_${Date.now()}_${Math.random().toString(36).slice(2)}`);

    this.records = new Map();
    this.history = new Map();
    this.events = new Map();
    this.metrics = new Map();

    Object.freeze(this);
  }

  registerAccessRecord(payload = {}) {
    const normalized = this.#normalizeAccessPayload(payload);
    this.#assertTenant(normalized);
    this.#assertRequiredReferences(normalized);

    const accessId = normalized.id || this.idGenerator();

    if (this.records.has(accessId)) {
      throw new Error(`Knowledge access record already exists: ${accessId}`);
    }

    const now = this.clock.now();

    const record = this.#freezeDeep({
      id: accessId,
      tenantId: normalized.tenantId,
      state: DEFAULT_ACCESS_STATES.REGISTERED,
      classification: normalized.classification || DEFAULT_ACCESS_CLASSIFICATIONS.CONTROLLED,
      context: normalized.context || {},
      profile: normalized.profile || {},
      policy: normalized.policy || {},
      metadata: {
        ...(normalized.metadata || {}),
        createdAt: now,
        updatedAt: now
      },
      lifecycle: {
        registeredAt: now,
        validatedAt: null,
        approvedAt: null,
        authorizedAt: null,
        activatedAt: null,
        suspendedAt: null,
        revokedAt: null,
        expiredAt: null,
        archivedAt: null
      },
      ownership: normalized.ownership || {},
      correlations: normalized.correlations || {},
      schemas: normalized.schemas || {},
      parameters: normalized.parameters || {},
      scopes: normalized.scopes || {},
      namespaces: normalized.namespaces || {},
      references: this.#normalizeReferences(normalized.references),
      authorization: normalized.authorization || {},
      validation: {
        status: 'pending',
        evidence: [],
        validatedBy: null,
        validatedAt: null
      },
      approval: {
        status: 'pending',
        evidence: [],
        approvedBy: null,
        approvedAt: null
      },
      version: {
        number: 1,
        previousVersionId: null,
        createdAt: now
      }
    });

    this.records.set(accessId, record);
    this.#appendHistory(accessId, 'registered', record);
    this.#emit(DEFAULT_ACCESS_EVENTS.REGISTERED, record);
    this.#runHooks('registered', record);
    this.#incrementMetric(record.tenantId, 'registered');

    return record;
  }

  validateAccess(accessId, validation = {}) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [DEFAULT_ACCESS_STATES.REGISTERED]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.VALIDATED,
      metadata: {
        ...record.metadata,
        updatedAt: now
      },
      lifecycle: {
        ...record.lifecycle,
        validatedAt: now
      },
      validation: {
        status: 'validated',
        evidence: validation.evidence || [],
        validatedBy: validation.validatedBy || 'system',
        validatedAt: now,
        notes: validation.notes || null
      }
    });

    this.#replaceRecord(accessId, updated, 'validated', DEFAULT_ACCESS_EVENTS.VALIDATED);
    return updated;
  }

  approveAccess(accessId, approval = {}) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [DEFAULT_ACCESS_STATES.VALIDATED]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.APPROVED,
      metadata: {
        ...record.metadata,
        updatedAt: now
      },
      lifecycle: {
        ...record.lifecycle,
        approvedAt: now
      },
      approval: {
        status: 'approved',
        evidence: approval.evidence || [],
        approvedBy: approval.approvedBy || 'system',
        approvedAt: now,
        notes: approval.notes || null
      }
    });

    this.#replaceRecord(accessId, updated, 'approved', DEFAULT_ACCESS_EVENTS.APPROVED);
    return updated;
  }

  authorizeAccess(accessId, authorization = {}) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [DEFAULT_ACCESS_STATES.APPROVED]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.AUTHORIZED,
      metadata: {
        ...record.metadata,
        updatedAt: now
      },
      lifecycle: {
        ...record.lifecycle,
        authorizedAt: now
      },
      authorization: {
        ...record.authorization,
        ...authorization,
        status: 'authorized',
        authorizedAt: now
      }
    });

    this.#replaceRecord(accessId, updated, 'authorized', DEFAULT_ACCESS_EVENTS.AUTHORIZED);
    return updated;
  }

  activateAccess(accessId) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [DEFAULT_ACCESS_STATES.AUTHORIZED]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.ACTIVE,
      metadata: {
        ...record.metadata,
        updatedAt: now
      },
      lifecycle: {
        ...record.lifecycle,
        activatedAt: now
      }
    });

    this.#replaceRecord(accessId, updated, 'activated', DEFAULT_ACCESS_EVENTS.ACTIVATED);
    return updated;
  }

  suspendAccess(accessId, reason = {}) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [DEFAULT_ACCESS_STATES.ACTIVE]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.SUSPENDED,
      metadata: {
        ...record.metadata,
        updatedAt: now,
        suspensionReason: reason
      },
      lifecycle: {
        ...record.lifecycle,
        suspendedAt: now
      }
    });

    this.#replaceRecord(accessId, updated, 'suspended', DEFAULT_ACCESS_EVENTS.SUSPENDED);
    return updated;
  }

  revokeAccess(accessId, reason = {}) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [
      DEFAULT_ACCESS_STATES.AUTHORIZED,
      DEFAULT_ACCESS_STATES.ACTIVE,
      DEFAULT_ACCESS_STATES.SUSPENDED
    ]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.REVOKED,
      metadata: {
        ...record.metadata,
        updatedAt: now,
        revocationReason: reason
      },
      lifecycle: {
        ...record.lifecycle,
        revokedAt: now
      }
    });

    this.#replaceRecord(accessId, updated, 'revoked', DEFAULT_ACCESS_EVENTS.REVOKED);
    return updated;
  }

  expireAccess(accessId, reason = {}) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [
      DEFAULT_ACCESS_STATES.AUTHORIZED,
      DEFAULT_ACCESS_STATES.ACTIVE,
      DEFAULT_ACCESS_STATES.SUSPENDED
    ]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.EXPIRED,
      metadata: {
        ...record.metadata,
        updatedAt: now,
        expirationReason: reason
      },
      lifecycle: {
        ...record.lifecycle,
        expiredAt: now
      }
    });

    this.#replaceRecord(accessId, updated, 'expired', DEFAULT_ACCESS_EVENTS.EXPIRED);
    return updated;
  }

  archiveAccess(accessId) {
    const record = this.#getRecord(accessId);
    this.#assertState(record, [
      DEFAULT_ACCESS_STATES.REVOKED,
      DEFAULT_ACCESS_STATES.EXPIRED,
      DEFAULT_ACCESS_STATES.SUSPENDED
    ]);

    const now = this.clock.now();

    const updated = this.#nextVersion(record, {
      state: DEFAULT_ACCESS_STATES.ARCHIVED,
      metadata: {
        ...record.metadata,
        updatedAt: now
      },
      lifecycle: {
        ...record.lifecycle,
        archivedAt: now
      }
    });

    this.#replaceRecord(accessId, updated, 'archived', DEFAULT_ACCESS_EVENTS.ARCHIVED);
    return updated;
  }

  getAccessRecord(accessId) {
    const record = this.#getRecord(accessId);
    this.#emit(DEFAULT_ACCESS_EVENTS.READ, record);
    this.#incrementMetric(record.tenantId, 'read');
    return record;
  }

  listAccessRecords({ tenantId, state, classification, namespace, scope } = {}) {
    return Array.from(this.records.values()).filter((record) => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (state && record.state !== state) return false;
      if (classification && record.classification !== classification) return false;
      if (namespace && !Object.values(record.namespaces || {}).includes(namespace)) return false;
      if (scope && !Object.values(record.scopes || {}).includes(scope)) return false;
      return true;
    });
  }

  getAccessHistory(accessId) {
    this.#getRecord(accessId);
    return this.history.get(accessId) || [];
  }

  getAccessEvents(accessId) {
    this.#getRecord(accessId);
    return this.events.get(accessId) || [];
  }

  getAccessMetrics(tenantId) {
    return this.metrics.get(tenantId) || {};
  }

  serializeAccessRecord(accessId) {
    return JSON.stringify(this.#getRecord(accessId));
  }

  exportSnapshot() {
    return this.#freezeDeep({
      records: Array.from(this.records.values()),
      metrics: Array.from(this.metrics.entries()),
      exportedAt: this.clock.now()
    });
  }

  #normalizeAccessPayload(payload) {
    return {
      id: payload.id || null,
      tenantId: payload.tenantId,
      classification: payload.classification,
      context: payload.context,
      profile: payload.profile,
      policy: payload.policy,
      metadata: payload.metadata,
      ownership: payload.ownership,
      correlations: payload.correlations,
      schemas: payload.schemas,
      parameters: payload.parameters,
      scopes: payload.scopes,
      namespaces: payload.namespaces,
      references: payload.references,
      authorization: payload.authorization
    };
  }

  #normalizeReferences(references = {}) {
    return this.#freezeDeep({
      knowledgeRetrievalRecords: references.knowledgeRetrievalRecords || [],
      retrievalResultReferences: references.retrievalResultReferences || [],
      knowledgeQueryRecords: references.knowledgeQueryRecords || [],
      knowledgeIndexRecords: references.knowledgeIndexRecords || [],
      indexEntries: references.indexEntries || [],
      knowledgeCatalogRecords: references.knowledgeCatalogRecords || [],
      catalogEntries: references.catalogEntries || [],
      knowledgeBaseRecords: references.knowledgeBaseRecords || [],
      knowledgeEntries: references.knowledgeEntries || [],
      lessonsLearnedRecords: references.lessonsLearnedRecords || [],
      postClosureReviewRecords: references.postClosureReviewRecords || [],
      resolutionClosureRecords: references.resolutionClosureRecords || [],
      resolutionVerificationRecords: references.resolutionVerificationRecords || [],
      resolutionRecords: references.resolutionRecords || [],
      knownErrorRecords: references.knownErrorRecords || [],
      problemRecords: references.problemRecords || [],
      incidentRecords: references.incidentRecords || [],
      alertRecords: references.alertRecords || [],
      notificationRecords: references.notificationRecords || [],
      deliveryRecords: references.deliveryRecords || [],
      distributionRecords: references.distributionRecords || [],
      publicationRecords: references.publicationRecords || [],
      decisionSupportOutputs: references.decisionSupportOutputs || []
    });
  }

  #assertTenant(payload) {
    if (this.config.tenantRequired && !payload.tenantId) {
      throw new Error('tenantId is required for knowledge access records.');
    }
  }

  #assertRequiredReferences(payload) {
    if (!payload.references || !payload.references.knowledgeRetrievalRecords) {
      throw new Error('knowledgeRetrievalRecords references are required.');
    }
  }

  #assertState(record, allowedStates) {
    if (!allowedStates.includes(record.state)) {
      throw new Error(`Invalid access state transition from ${record.state}.`);
    }
  }

  #getRecord(accessId) {
    const record = this.records.get(accessId);
    if (!record) {
      throw new Error(`Knowledge access record not found: ${accessId}`);
    }
    return record;
  }

  #nextVersion(record, patch) {
    const now = this.clock.now();

    return this.#freezeDeep({
      ...record,
      ...patch,
      version: {
        number: record.version.number + 1,
        previousVersionId: `${record.id}:v${record.version.number}`,
        createdAt: now
      }
    });
  }

  #replaceRecord(accessId, record, action, eventName) {
    this.records.set(accessId, record);
    this.#appendHistory(accessId, action, record);
    this.#emit(eventName, record);
    this.#runHooks(action, record);
    this.#incrementMetric(record.tenantId, action);
  }

  #appendHistory(accessId, action, record) {
    const history = this.history.get(accessId) || [];
    const entry = this.#freezeDeep({
      action,
      state: record.state,
      version: record.version.number,
      timestamp: this.clock.now()
    });

    this.history.set(accessId, Object.freeze([...history, entry]));
  }

  #emit(eventName, record) {
    const event = this.#freezeDeep({
      name: eventName,
      accessId: record.id,
      tenantId: record.tenantId,
      state: record.state,
      version: record.version.number,
      timestamp: this.clock.now()
    });

    const existing = this.events.get(record.id) || [];
    this.events.set(record.id, Object.freeze([...existing, event]));

    if (this.config.eventEmissionEnabled && this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, event);
    }
  }

  #runHooks(action, record) {
    const payload = this.#freezeDeep({
      action,
      accessId: record.id,
      tenantId: record.tenantId,
      state: record.state,
      classification: record.classification,
      version: record.version.number,
      timestamp: this.clock.now()
    });

    const hooks = [
      this.auditHook,
      this.governanceHook,
      this.complianceHook,
      this.securityHook,
      this.privacyHook
    ];

    hooks.forEach((hook) => {
      if (hook && typeof hook.handle === 'function') {
        hook.handle(payload);
      }
    });
  }

  #incrementMetric(tenantId, metricName) {
    if (!this.config.metricsEnabled) return;

    const current = this.metrics.get(tenantId) || {};
    const next = {
      ...current,
      [metricName]: (current[metricName] || 0) + 1
    };

    this.metrics.set(tenantId, Object.freeze(next));

    if (this.metricsHook && typeof this.metricsHook.increment === 'function') {
      this.metricsHook.increment(`knowledge_access.${metricName}`, {
        tenantId
      });
    }
  }

  #freezeDeep(value) {
    if (value === null || typeof value !== 'object') {
      return value;
    }

    if (Array.isArray(value)) {
      return Object.freeze(value.map((item) => this.#freezeDeep(item)));
    }

    return Object.freeze(
      Object.keys(value).reduce((acc, key) => {
        acc[key] = this.#freezeDeep(value[key]);
        return acc;
      }, {})
    );
  }
}

module.exports = {
  AIKnowledgeDecisionKnowledgeAccessManager,
  DEFAULT_ACCESS_STATES,
  DEFAULT_ACCESS_EVENTS,
  DEFAULT_ACCESS_CLASSIFICATIONS
};