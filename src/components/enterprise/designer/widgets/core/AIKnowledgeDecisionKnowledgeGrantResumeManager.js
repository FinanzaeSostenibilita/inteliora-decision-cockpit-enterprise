'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * Technical infrastructure manager for Knowledge Grant Resume records.
 *
 * Scope:
 * - manages only technical resume records for suspended knowledge grants
 * - preserves immutable references to upstream/downstream records
 * - does not mutate grants, activations, revocations, expirations, renewals or suspensions
 * - contains no AI, LLM, prompt, RAG, embedding, semantic, ranking, scoring or business decision logic
 */

const DEFAULT_MANAGER_VERSION = '1.0.0';
const DEFAULT_RECORD_TYPE = 'knowledge-grant-resume-record';

const RESUME_STATES = Object.freeze({
  DRAFT: 'draft',
  DETECTED: 'detected',
  VALIDATED: 'validated',
  EXECUTED: 'executed',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
  ROLLED_BACK: 'rolled_back'
});

const RESUME_EVENT_TYPES = Object.freeze({
  CREATED: 'knowledge.grant.resume.created',
  DETECTED: 'knowledge.grant.resume.detected',
  VALIDATED: 'knowledge.grant.resume.validated',
  EXECUTED: 'knowledge.grant.resume.executed',
  CONFIRMED: 'knowledge.grant.resume.confirmed',
  FAILED: 'knowledge.grant.resume.failed',
  ROLLED_BACK: 'knowledge.grant.resume.rolled_back'
});

class AIKnowledgeDecisionKnowledgeGrantResumeManager {
  constructor({
    registry,
    config = {},
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock = () => new Date(),
    idGenerator = () => `kgr_${Date.now()}_${Math.random().toString(36).slice(2)}`
  } = {}) {
    if (!registry) {
      throw new Error('AIKnowledgeDecisionKnowledgeGrantResumeManager requires a registry dependency.');
    }

    this.registry = registry;
    this.config = Object.freeze({
      managerVersion: DEFAULT_MANAGER_VERSION,
      recordType: DEFAULT_RECORD_TYPE,
      tenantRequired: true,
      immutableReferences: true,
      ...config
    });

    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.records = new Map();

    Object.freeze(this);
  }

  createResumeRecord(input = {}) {
    this.#validateBaseInput(input);

    const now = this.clock().toISOString();
    const recordId = this.idGenerator();

    const record = this.#deepFreeze({
      id: recordId,
      type: this.config.recordType,
      version: this.config.managerVersion,
      tenantId: input.tenantId,
      state: RESUME_STATES.DRAFT,

      context: this.#clone(input.context),
      profile: this.#clone(input.profile),
      policy: this.#clone(input.policy),
      classification: this.#clone(input.classification),
      metadata: this.#clone(input.metadata),
      lifecycle: {
        createdAt: now,
        updatedAt: now,
        createdBy: input.owner?.createdBy || null
      },
      ownership: this.#clone(input.owner),
      correlations: this.#clone(input.correlations),
      schemas: this.#clone(input.schemas),
      parameters: this.#clone(input.parameters),
      scopes: this.#clone(input.scopes),
      namespaces: this.#clone(input.namespaces),

      references: this.#immutableReferences(input.references),

      validation: null,
      detection: null,
      execution: null,
      confirmation: null,
      failure: null,
      rollback: null,

      versionMetadata: {
        recordVersion: 1,
        managerVersion: this.config.managerVersion,
        schemaVersion: input.schemaVersion || '1.0.0'
      },
      history: [],
      events: [],
      metrics: this.#clone(input.metrics) || {}
    });

    this.records.set(recordId, record);
    this.#register(record);
    this.#emit(RESUME_EVENT_TYPES.CREATED, record);
    this.#runHooks('created', record);

    return record;
  }

  detectResume(recordId, detection = {}) {
    return this.#transition(recordId, RESUME_STATES.DETECTED, RESUME_EVENT_TYPES.DETECTED, {
      detection
    });
  }

  validateResume(recordId, validation = {}) {
    return this.#transition(recordId, RESUME_STATES.VALIDATED, RESUME_EVENT_TYPES.VALIDATED, {
      validation
    });
  }

  executeResume(recordId, execution = {}) {
    return this.#transition(recordId, RESUME_STATES.EXECUTED, RESUME_EVENT_TYPES.EXECUTED, {
      execution
    });
  }

  confirmResume(recordId, confirmation = {}) {
    return this.#transition(recordId, RESUME_STATES.CONFIRMED, RESUME_EVENT_TYPES.CONFIRMED, {
      confirmation
    });
  }

  failResume(recordId, failure = {}) {
    return this.#transition(recordId, RESUME_STATES.FAILED, RESUME_EVENT_TYPES.FAILED, {
      failure
    });
  }

  rollbackResume(recordId, rollback = {}) {
    return this.#transition(recordId, RESUME_STATES.ROLLED_BACK, RESUME_EVENT_TYPES.ROLLED_BACK, {
      rollback
    });
  }

  getResumeRecord(recordId) {
    return this.records.get(recordId) || null;
  }

  listResumeRecords({ tenantId } = {}) {
    return Array.from(this.records.values()).filter((record) => {
      return tenantId ? record.tenantId === tenantId : true;
    });
  }

  serialize(recordId) {
    const record = this.getResumeRecord(recordId);
    if (!record) {
      throw new Error(`Resume record not found: ${recordId}`);
    }

    return JSON.stringify(record);
  }

  #transition(recordId, nextState, eventType, patch) {
    const current = this.getResumeRecord(recordId);
    if (!current) {
      throw new Error(`Resume record not found: ${recordId}`);
    }

    const now = this.clock().toISOString();

    const historyEntry = this.#deepFreeze({
      from: current.state,
      to: nextState,
      at: now
    });

    const eventEntry = this.#deepFreeze({
      type: eventType,
      at: now,
      recordId,
      tenantId: current.tenantId
    });

    const updated = this.#deepFreeze({
      ...current,
      ...this.#clone(patch),
      state: nextState,
      lifecycle: {
        ...current.lifecycle,
        updatedAt: now
      },
      versionMetadata: {
        ...current.versionMetadata,
        recordVersion: current.versionMetadata.recordVersion + 1
      },
      history: [...current.history, historyEntry],
      events: [...current.events, eventEntry]
    });

    this.records.set(recordId, updated);
    this.#register(updated);
    this.#emit(eventType, updated);
    this.#runHooks(nextState, updated);

    return updated;
  }

  #validateBaseInput(input) {
    if (this.config.tenantRequired && !input.tenantId) {
      throw new Error('tenantId is required for grant resume records.');
    }

    if (!input.references || !input.references.grantReference || !input.references.grantSuspensionReference) {
      throw new Error('grantReference and grantSuspensionReference are required immutable upstream references.');
    }
  }

  #immutableReferences(references = {}) {
    return this.#deepFreeze({
      grantReference: references.grantReference,
      grantActivationReference: references.grantActivationReference || null,
      grantRevocationReference: references.grantRevocationReference || null,
      grantExpirationReference: references.grantExpirationReference || null,
      grantRenewalReference: references.grantRenewalReference || null,
      grantSuspensionReference: references.grantSuspensionReference,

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
    });
  }

  #register(record) {
    if (typeof this.registry.register === 'function') {
      this.registry.register(record.id, record);
    }
  }

  #emit(type, record) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, record);
    }
  }

  #runHooks(stage, record) {
    const payload = Object.freeze({ stage, record });

    [
      this.auditHook,
      this.governanceHook,
      this.complianceHook,
      this.securityHook,
      this.privacyHook
    ].forEach((hook) => {
      if (typeof hook === 'function') {
        hook(payload);
      }
    });
  }

  #clone(value) {
    if (value === undefined || value === null) {
      return null;
    }

    return JSON.parse(JSON.stringify(value));
  }

  #deepFreeze(value) {
    if (!value || typeof value !== 'object') {
      return value;
    }

    Object.freeze(value);

    Object.getOwnPropertyNames(value).forEach((property) => {
      const nested = value[property];
      if (nested && typeof nested === 'object' && !Object.isFrozen(nested)) {
        this.#deepFreeze(nested);
      }
    });

    return value;
  }
}

module.exports = {
  AIKnowledgeDecisionKnowledgeGrantResumeManager,
  RESUME_STATES,
  RESUME_EVENT_TYPES
};