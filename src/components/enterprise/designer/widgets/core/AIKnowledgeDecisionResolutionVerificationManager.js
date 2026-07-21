/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionResolutionVerificationManager.js
 *
 * Technical scope:
 * Enterprise-grade technical verification manager for already registered
 * resolution records in the Knowledge Layer.
 */

'use strict';

const crypto = require('crypto');

class AIKnowledgeDecisionResolutionVerificationManager {
  constructor({
    registry,
    eventBus,
    metadataManager,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    metricsManager,
    logger,
    config = {}
  } = {}) {
    if (!registry) {
      throw new Error('AIKnowledgeDecisionResolutionVerificationManager requires a registry dependency.');
    }

    this.registry = registry;
    this.eventBus = eventBus || null;
    this.metadataManager = metadataManager || null;
    this.auditManager = auditManager || null;
    this.governanceManager = governanceManager || null;
    this.complianceManager = complianceManager || null;
    this.securityManager = securityManager || null;
    this.privacyManager = privacyManager || null;
    this.metricsManager = metricsManager || null;
    this.logger = logger || console;

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionResolutionVerificationManager',
      componentVersion: '1.0.0',
      recordType: 'resolution_verification_record',
      immutable: true,
      multiTenant: true,
      verificationModes: Object.freeze([
        'technical_consistency',
        'technical_integrity',
        'technical_completeness',
        'technical_traceability',
        'technical_evidence',
        'technical_checkpoint'
      ]),
      defaultState: 'registered',
      allowedStates: Object.freeze([
        'registered',
        'prepared',
        'in_verification',
        'verified',
        'partially_verified',
        'rejected',
        'suspended',
        'archived'
      ]),
      ...config
    });

    this._records = new Map();
    this._lock = false;
  }

  async registerVerification({
    tenantId,
    resolutionRecordRef,
    knownErrorRecordRef = null,
    problemRecordRef = null,
    incidentRecordRef = null,
    alertRecordRef = null,
    notificationRecordRef = null,
    deliveryRecordRef = null,
    distributionRecordRef = null,
    publicationRecordRef = null,
    decisionSupportOutputRef = null,
    context = {},
    profile = {},
    policy = {},
    classification = {},
    ownership = {},
    evidenceReferences = [],
    criteria = [],
    checkpoints = [],
    metadata = {}
  }) {
    this._assertTenant(tenantId);
    this._assertReference(resolutionRecordRef, 'resolutionRecordRef');

    const recordId = this._createId('res-ver');

    const now = this._now();

    const verificationRecord = Object.freeze({
      id: recordId,
      type: this.config.recordType,
      tenantId,
      state: this.config.defaultState,

      references: Object.freeze({
        resolutionRecordRef: this._freezeReference(resolutionRecordRef),
        knownErrorRecordRef: this._freezeReference(knownErrorRecordRef),
        problemRecordRef: this._freezeReference(problemRecordRef),
        incidentRecordRef: this._freezeReference(incidentRecordRef),
        alertRecordRef: this._freezeReference(alertRecordRef),
        notificationRecordRef: this._freezeReference(notificationRecordRef),
        deliveryRecordRef: this._freezeReference(deliveryRecordRef),
        distributionRecordRef: this._freezeReference(distributionRecordRef),
        publicationRecordRef: this._freezeReference(publicationRecordRef),
        decisionSupportOutputRef: this._freezeReference(decisionSupportOutputRef)
      }),

      context: Object.freeze({ ...context }),
      profile: Object.freeze({ ...profile }),
      policy: Object.freeze({ ...policy }),
      classification: Object.freeze({ ...classification }),
      ownership: Object.freeze({ ...ownership }),

      evidenceReferences: Object.freeze(evidenceReferences.map((item) => this._freezeReference(item))),
      criteria: Object.freeze(criteria.map((item) => Object.freeze({ ...item }))),
      checkpoints: Object.freeze(checkpoints.map((item) => Object.freeze({ ...item }))),

      metadata: Object.freeze({
        ...metadata,
        component: this.config.componentName,
        componentVersion: this.config.componentVersion,
        createdAt: now,
        updatedAt: now,
        immutable: true,
        nonFunctionalVerificationOnly: true
      }),

      lifecycle: Object.freeze([
        Object.freeze({
          state: this.config.defaultState,
          timestamp: now,
          reason: 'Resolution verification record registered.'
        })
      ]),

      history: Object.freeze([]),
      events: Object.freeze([]),
      metrics: Object.freeze({
        totalChecks: 0,
        passedChecks: 0,
        failedChecks: 0,
        warningChecks: 0,
        completenessRatio: 0,
        integrityRatio: 0,
        consistencyRatio: 0
      })
    });

    await this._withLock(async () => {
      this._records.set(recordId, verificationRecord);
      await this._safeRegistrySet(recordId, verificationRecord);
    });

    await this._emit('resolution.verification.registered', verificationRecord);
    await this._audit('register', verificationRecord);

    return verificationRecord;
  }

  async prepareVerification(recordId, preparationMetadata = {}) {
    const record = this._getRecord(recordId);
    return this._transition(record, 'prepared', 'Verification preparation completed.', preparationMetadata);
  }

  async startVerification(recordId, executionMetadata = {}) {
    const record = this._getRecord(recordId);
    return this._transition(record, 'in_verification', 'Technical verification started.', executionMetadata);
  }

  async runTechnicalVerification(recordId, verificationInput = {}) {
    const record = this._getRecord(recordId);

    if (record.state !== 'in_verification') {
      throw new Error(`Verification record ${recordId} must be in_verification before running checks.`);
    }

    const checks = [
      this._checkResolutionReference(record),
      this._checkEvidenceReferences(record),
      this._checkCriteria(record),
      this._checkCheckpoints(record),
      this._checkReferenceConsistency(record),
      this._checkMetadataIntegrity(record),
      this._checkLifecycleIntegrity(record),
      this._checkTenantIsolation(record),
      this._checkPolicyPresence(record),
      this._checkOwnershipPresence(record)
    ];

    const metrics = this._calculateMetrics(checks);
    const outcome = this._calculateOutcome(checks);

    const updated = this._cloneWith(record, {
      state: outcome.state,
      history: Object.freeze([
        ...record.history,
        Object.freeze({
          timestamp: this._now(),
          action: 'technical_verification_executed',
          outcome: outcome.code,
          checks: checks.map((check) => Object.freeze({ ...check })),
          inputMetadata: Object.freeze({ ...verificationInput })
        })
      ]),
      metrics: Object.freeze(metrics),
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: this._now(),
        lastOutcome: outcome.code,
        lastOutcomeReason: outcome.reason
      }),
      lifecycle: Object.freeze([
        ...record.lifecycle,
        Object.freeze({
          state: outcome.state,
          timestamp: this._now(),
          reason: outcome.reason
        })
      ])
    });

    await this._replaceRecord(updated);
    await this._emit('resolution.verification.completed', updated);
    await this._audit('technical_verification', updated);

    return Object.freeze({
      record: updated,
      outcome: Object.freeze(outcome),
      checks: Object.freeze(checks)
    });
  }

  async suspendVerification(recordId, reason = 'Verification suspended.') {
    const record = this._getRecord(recordId);
    return this._transition(record, 'suspended', reason);
  }

  async archiveVerification(recordId, reason = 'Verification archived.') {
    const record = this._getRecord(recordId);
    return this._transition(record, 'archived', reason);
  }

  getVerification(recordId) {
    return this._getRecord(recordId);
  }

  listVerifications({ tenantId, state = null, resolutionRecordRef = null } = {}) {
    this._assertTenant(tenantId);

    return Object.freeze(
      Array.from(this._records.values()).filter((record) => {
        const tenantMatch = record.tenantId === tenantId;
        const stateMatch = state ? record.state === state : true;
        const resolutionMatch = resolutionRecordRef
          ? record.references.resolutionRecordRef?.id === resolutionRecordRef.id
          : true;

        return tenantMatch && stateMatch && resolutionMatch;
      })
    );
  }

  serialize(recordId) {
    const record = this._getRecord(recordId);
    return JSON.stringify(record);
  }

  deserialize(serializedRecord) {
    const parsed = JSON.parse(serializedRecord);
    this._assertTenant(parsed.tenantId);
    this._assertReference(parsed.references?.resolutionRecordRef, 'resolutionRecordRef');

    return Object.freeze(parsed);
  }

  _checkResolutionReference(record) {
    return this._technicalCheck(
      'resolution_reference_presence',
      Boolean(record.references.resolutionRecordRef),
      'Resolution reference must be present.'
    );
  }

  _checkEvidenceReferences(record) {
    return this._technicalCheck(
      'evidence_reference_structure',
      Array.isArray(record.evidenceReferences),
      'Evidence references must be structurally valid.'
    );
  }

  _checkCriteria(record) {
    return this._technicalCheck(
      'verification_criteria_structure',
      Array.isArray(record.criteria),
      'Verification criteria must be structurally valid.'
    );
  }

  _checkCheckpoints(record) {
    return this._technicalCheck(
      'verification_checkpoint_structure',
      Array.isArray(record.checkpoints),
      'Verification checkpoints must be structurally valid.'
    );
  }

  _checkReferenceConsistency(record) {
    const refs = record.references || {};
    const invalidRefs = Object.values(refs).filter((ref) => ref && !ref.id);

    return this._technicalCheck(
      'reference_consistency',
      invalidRefs.length === 0,
      'All populated references must contain stable identifiers.'
    );
  }

  _checkMetadataIntegrity(record) {
    return this._technicalCheck(
      'metadata_integrity',
      Boolean(record.metadata?.createdAt && record.metadata?.component),
      'Metadata must contain creation timestamp and component identity.'
    );
  }

  _checkLifecycleIntegrity(record) {
    return this._technicalCheck(
      'lifecycle_integrity',
      Array.isArray(record.lifecycle) && record.lifecycle.length > 0,
      'Lifecycle must contain at least one immutable state transition.'
    );
  }

  _checkTenantIsolation(record) {
    return this._technicalCheck(
      'tenant_isolation',
      Boolean(record.tenantId),
      'Tenant identifier must be present.'
    );
  }

  _checkPolicyPresence(record) {
    return this._technicalCheck(
      'verification_policy_presence',
      Boolean(record.policy),
      'Verification policy container must be present.'
    );
  }

  _checkOwnershipPresence(record) {
    return this._technicalCheck(
      'technical_ownership_presence',
      Boolean(record.ownership),
      'Technical ownership container must be present.'
    );
  }

  _technicalCheck(name, passed, description) {
    return Object.freeze({
      name,
      category: 'non_functional_technical_verification',
      passed: Boolean(passed),
      severity: passed ? 'info' : 'warning',
      description,
      timestamp: this._now()
    });
  }

  _calculateMetrics(checks) {
    const total = checks.length;
    const passed = checks.filter((check) => check.passed).length;
    const failed = total - passed;

    const ratio = total === 0 ? 0 : Number((passed / total).toFixed(4));

    return {
      totalChecks: total,
      passedChecks: passed,
      failedChecks: failed,
      warningChecks: failed,
      completenessRatio: ratio,
      integrityRatio: ratio,
      consistencyRatio: ratio
    };
  }

  _calculateOutcome(checks) {
    const failed = checks.filter((check) => !check.passed);

    if (failed.length === 0) {
      return {
        code: 'verified',
        state: 'verified',
        reason: 'All technical verification checks passed.'
      };
    }

    if (failed.length < checks.length) {
      return {
        code: 'partially_verified',
        state: 'partially_verified',
        reason: 'Technical verification completed with warnings.'
      };
    }

    return {
      code: 'rejected',
      state: 'rejected',
      reason: 'Technical verification failed.'
    };
  }

  async _transition(record, nextState, reason, metadata = {}) {
    if (!this.config.allowedStates.includes(nextState)) {
      throw new Error(`Invalid verification state: ${nextState}`);
    }

    const now = this._now();

    const updated = this._cloneWith(record, {
      state: nextState,
      metadata: Object.freeze({
        ...record.metadata,
        ...metadata,
        updatedAt: now
      }),
      lifecycle: Object.freeze([
        ...record.lifecycle,
        Object.freeze({
          state: nextState,
          timestamp: now,
          reason
        })
      ])
    });

    await this._replaceRecord(updated);
    await this._emit(`resolution.verification.${nextState}`, updated);
    await this._audit(`transition:${nextState}`, updated);

    return updated;
  }

  async _replaceRecord(record) {
    await this._withLock(async () => {
      this._records.set(record.id, Object.freeze(record));
      await this._safeRegistrySet(record.id, record);
    });
  }

  _cloneWith(record, patch) {
    return Object.freeze({
      ...record,
      ...patch
    });
  }

  _getRecord(recordId) {
    const record = this._records.get(recordId);

    if (!record) {
      throw new Error(`Resolution verification record not found: ${recordId}`);
    }

    return record;
  }

  async _safeRegistrySet(recordId, record) {
    if (typeof this.registry.set === 'function') {
      await this.registry.set(recordId, record);
      return;
    }

    if (typeof this.registry.register === 'function') {
      await this.registry.register(recordId, record);
    }
  }

  async _emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      await this.eventBus.emit(eventName, payload);
    }
  }

  async _audit(action, record) {
    if (this.auditManager && typeof this.auditManager.record === 'function') {
      await this.auditManager.record({
        action,
        component: this.config.componentName,
        recordId: record.id,
        tenantId: record.tenantId,
        timestamp: this._now()
      });
    }
  }

  async _withLock(fn) {
    if (this._lock) {
      throw new Error('Concurrent mutation rejected for thread-safety.');
    }

    this._lock = true;

    try {
      return await fn();
    } finally {
      this._lock = false;
    }
  }

  _assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('A valid tenantId is required.');
    }
  }

  _assertReference(reference, name) {
    if (!reference || typeof reference !== 'object' || !reference.id) {
      throw new Error(`A valid ${name} with id is required.`);
    }
  }

  _freezeReference(reference) {
    if (!reference) {
      return null;
    }

    return Object.freeze({
      id: reference.id,
      type: reference.type || null,
      version: reference.version || null,
      tenantId: reference.tenantId || null,
      uri: reference.uri || null
    });
  }

  _createId(prefix) {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  _now() {
    return new Date().toISOString();
  }
}

module.exports = AIKnowledgeDecisionResolutionVerificationManager;