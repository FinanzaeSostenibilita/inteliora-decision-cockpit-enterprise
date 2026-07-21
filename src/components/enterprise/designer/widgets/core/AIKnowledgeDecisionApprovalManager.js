/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionApprovalManager.js
 *
 * Responsabilità:
 * gestione tecnica dell’approvazione degli output di supporto decisionale
 * già generati, tracciati, spiegati, sottoposti a feedback e revisionati.
 *
 * Esclusioni:
 * nessuna AI, LLM, prompt, RAG, embedding, NLP, semantic search,
 * scoring/ranking/selezione primaria, validazione schema, mapping,
 * trasformazione dati, modifica output decisionali o logica di business.
 */

export class AIKnowledgeDecisionApprovalManager {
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
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID(),
    config = {}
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
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionApprovalManager',
      version: '1.0.0',
      allowReopen: false,
      allowWithdrawAfterApproval: false,
      retainHistory: true,
      ...config
    });

    this.approvalRecords = new Map();
    this.approvalPolicies = new Map();
    this.approvalProfiles = new Map();
    this.approvalWorkflows = new Map();
    this.approvalHistory = new Map();

    this._lock = Promise.resolve();
  }

  async registerApprovalPolicy(policy) {
    return this._synchronized(async () => {
      this._assertObject(policy, 'approvalPolicy');
      const policyId = policy.policyId || this.idGenerator();

      const record = Object.freeze({
        ...policy,
        policyId,
        status: policy.status || 'active',
        createdAt: this._now(),
        updatedAt: this._now(),
        version: policy.version || 1
      });

      this.approvalPolicies.set(policyId, record);
      await this._emit('approval.policy.registered', { policyId });

      return this._clone(record);
    });
  }

  async registerApprovalProfile(profile) {
    return this._synchronized(async () => {
      this._assertObject(profile, 'approvalProfile');
      const profileId = profile.profileId || this.idGenerator();

      const record = Object.freeze({
        ...profile,
        profileId,
        status: profile.status || 'active',
        createdAt: this._now(),
        updatedAt: this._now(),
        version: profile.version || 1
      });

      this.approvalProfiles.set(profileId, record);
      await this._emit('approval.profile.registered', { profileId });

      return this._clone(record);
    });
  }

  async registerApprovalWorkflow(workflow) {
    return this._synchronized(async () => {
      this._assertObject(workflow, 'approvalWorkflow');
      const workflowId = workflow.workflowId || this.idGenerator();

      const record = Object.freeze({
        workflowId,
        name: workflow.name || workflowId,
        description: workflow.description || null,
        states: Array.isArray(workflow.states) ? [...workflow.states] : [],
        transitions: Array.isArray(workflow.transitions) ? [...workflow.transitions] : [],
        metadata: this._clone(workflow.metadata || {}),
        status: workflow.status || 'active',
        createdAt: this._now(),
        updatedAt: this._now(),
        version: workflow.version || 1
      });

      this.approvalWorkflows.set(workflowId, record);
      await this._emit('approval.workflow.registered', { workflowId });

      return this._clone(record);
    });
  }

  async createApprovalRecord(context) {
    return this._synchronized(async () => {
      this._assertObject(context, 'approvalContext');

      await this._runSecurityHook('createApprovalRecord', context);
      await this._runPrivacyHook('createApprovalRecord', context);
      await this._runGovernanceHook('createApprovalRecord', context);
      await this._runComplianceHook('createApprovalRecord', context);

      const approvalId = context.approvalId || this.idGenerator();
      const now = this._now();

      const record = Object.freeze({
        approvalId,
        tenantId: context.tenantId,
        knowledgeObjectRefs: this._array(context.knowledgeObjectRefs),
        decisionSupportOutputRefs: this._array(context.decisionSupportOutputRefs),
        traceRecordRefs: this._array(context.traceRecordRefs),
        explainabilityRecordRefs: this._array(context.explainabilityRecordRefs),
        feedbackRecordRefs: this._array(context.feedbackRecordRefs),
        reviewRecordRefs: this._array(context.reviewRecordRefs),
        policyId: context.policyId || null,
        profileId: context.profileId || null,
        workflowId: context.workflowId || null,
        state: context.initialState || 'pending_approval',
        status: 'open',
        approvers: this._array(context.approvers),
        metadata: this._clone(context.metadata || {}),
        lifecycle: {
          createdAt: now,
          updatedAt: now,
          approvedAt: null,
          rejectedAt: null,
          withdrawnAt: null,
          closedAt: null
        },
        version: 1
      });

      this.approvalRecords.set(approvalId, record);
      this._appendHistory(approvalId, 'created', record);

      await this._runAuditHook('approval.created', record);
      await this._metric('approval.records.created', 1);
      await this._emit('approval.record.created', { approvalId, tenantId: record.tenantId });

      return this._clone(record);
    });
  }

  async transitionApprovalState(approvalId, transition) {
    return this._synchronized(async () => {
      this._assertString(approvalId, 'approvalId');
      this._assertObject(transition, 'transition');

      const current = this._getApprovalRecordOrThrow(approvalId);

      await this._runSecurityHook('transitionApprovalState', { approvalId, transition });
      await this._runGovernanceHook('transitionApprovalState', { approvalId, transition });
      await this._runComplianceHook('transitionApprovalState', { approvalId, transition });

      const nextState = transition.toState;
      this._assertString(nextState, 'transition.toState');

      const now = this._now();
      const nextStatus = this._deriveStatus(nextState, current.status);

      const updated = Object.freeze({
        ...current,
        state: nextState,
        status: nextStatus,
        metadata: {
          ...current.metadata,
          ...(transition.metadata || {})
        },
        lifecycle: {
          ...current.lifecycle,
          updatedAt: now,
          approvedAt: nextState === 'approved' ? now : current.lifecycle.approvedAt,
          rejectedAt: nextState === 'rejected' ? now : current.lifecycle.rejectedAt,
          withdrawnAt: nextState === 'withdrawn' ? now : current.lifecycle.withdrawnAt,
          closedAt: ['approved', 'rejected', 'withdrawn'].includes(nextState)
            ? now
            : current.lifecycle.closedAt
        },
        version: current.version + 1
      });

      this.approvalRecords.set(approvalId, updated);
      this._appendHistory(approvalId, 'state.transitioned', {
        fromState: current.state,
        toState: nextState,
        transition
      });

      await this._runAuditHook('approval.state.transitioned', updated);
      await this._metric('approval.state.transitions', 1);
      await this._emit('approval.record.state.transitioned', {
        approvalId,
        fromState: current.state,
        toState: nextState,
        tenantId: updated.tenantId
      });

      return this._clone(updated);
    });
  }

  async approve(approvalId, approvalMetadata = {}) {
    return this.transitionApprovalState(approvalId, {
      toState: 'approved',
      metadata: approvalMetadata
    });
  }

  async reject(approvalId, rejectionMetadata = {}) {
    return this.transitionApprovalState(approvalId, {
      toState: 'rejected',
      metadata: rejectionMetadata
    });
  }

  async withdraw(approvalId, withdrawalMetadata = {}) {
    const current = this._getApprovalRecordOrThrow(approvalId);

    if (
      current.state === 'approved' &&
      this.config.allowWithdrawAfterApproval !== true
    ) {
      throw new Error('Withdrawal after approval is disabled by configuration.');
    }

    return this.transitionApprovalState(approvalId, {
      toState: 'withdrawn',
      metadata: withdrawalMetadata
    });
  }

  async reopen(approvalId, reopenMetadata = {}) {
    if (this.config.allowReopen !== true) {
      throw new Error('Reopen is disabled by configuration.');
    }

    return this.transitionApprovalState(approvalId, {
      toState: 'pending_approval',
      metadata: reopenMetadata
    });
  }

  getApprovalRecord(approvalId) {
    this._assertString(approvalId, 'approvalId');
    const record = this.approvalRecords.get(approvalId);
    return record ? this._clone(record) : null;
  }

  listApprovalRecords({ tenantId, status, state, policyId, profileId, workflowId } = {}) {
    return [...this.approvalRecords.values()]
      .filter((record) => !tenantId || record.tenantId === tenantId)
      .filter((record) => !status || record.status === status)
      .filter((record) => !state || record.state === state)
      .filter((record) => !policyId || record.policyId === policyId)
      .filter((record) => !profileId || record.profileId === profileId)
      .filter((record) => !workflowId || record.workflowId === workflowId)
      .map((record) => this._clone(record));
  }

  getApprovalHistory(approvalId) {
    this._assertString(approvalId, 'approvalId');
    return this._clone(this.approvalHistory.get(approvalId) || []);
  }

  exportSerializableState() {
    return this._clone({
      component: this.config.componentName,
      version: this.config.version,
      approvalRecords: [...this.approvalRecords.values()],
      approvalPolicies: [...this.approvalPolicies.values()],
      approvalProfiles: [...this.approvalProfiles.values()],
      approvalWorkflows: [...this.approvalWorkflows.values()],
      approvalHistory: [...this.approvalHistory.entries()]
    });
  }

  importSerializableState(state) {
    this._assertObject(state, 'state');

    this.approvalRecords = new Map(
      this._array(state.approvalRecords).map((record) => [record.approvalId, Object.freeze(record)])
    );

    this.approvalPolicies = new Map(
      this._array(state.approvalPolicies).map((policy) => [policy.policyId, Object.freeze(policy)])
    );

    this.approvalProfiles = new Map(
      this._array(state.approvalProfiles).map((profile) => [profile.profileId, Object.freeze(profile)])
    );

    this.approvalWorkflows = new Map(
      this._array(state.approvalWorkflows).map((workflow) => [workflow.workflowId, Object.freeze(workflow)])
    );

    this.approvalHistory = new Map(this._array(state.approvalHistory));

    return this.exportSerializableState();
  }

  _deriveStatus(state, fallbackStatus) {
    if (state === 'approved') return 'approved';
    if (state === 'rejected') return 'rejected';
    if (state === 'withdrawn') return 'withdrawn';
    if (state === 'pending_approval') return 'open';
    if (state === 'in_review') return 'open';
    return fallbackStatus || 'open';
  }

  _appendHistory(approvalId, action, payload) {
    if (!this.config.retainHistory) return;

    const entry = Object.freeze({
      historyId: this.idGenerator(),
      approvalId,
      action,
      payload: this._clone(payload),
      occurredAt: this._now()
    });

    const current = this.approvalHistory.get(approvalId) || [];
    this.approvalHistory.set(approvalId, Object.freeze([...current, entry]));
  }

  _getApprovalRecordOrThrow(approvalId) {
    const record = this.approvalRecords.get(approvalId);
    if (!record) {
      throw new Error(`Approval record not found: ${approvalId}`);
    }
    return record;
  }

  async _synchronized(operation) {
    const run = this._lock.then(operation, operation);
    this._lock = run.catch(() => undefined);
    return run;
  }

  async _emit(eventName, payload) {
    if (this.eventBus?.emit) {
      await this.eventBus.emit(eventName, {
        ...payload,
        component: this.config.componentName,
        emittedAt: this._now()
      });
    }
  }

  async _metric(name, value) {
    if (this.metrics?.increment) {
      await this.metrics.increment(name, value, {
        component: this.config.componentName
      });
    }
  }

  async _runAuditHook(action, payload) {
    if (this.auditHook) {
      await this.auditHook({
        action,
        component: this.config.componentName,
        payload: this._clone(payload),
        occurredAt: this._now()
      });
    }
  }

  async _runGovernanceHook(action, payload) {
    if (this.governanceHook) {
      await this.governanceHook({
        action,
        component: this.config.componentName,
        payload: this._clone(payload)
      });
    }
  }

  async _runComplianceHook(action, payload) {
    if (this.complianceHook) {
      await this.complianceHook({
        action,
        component: this.config.componentName,
        payload: this._clone(payload)
      });
    }
  }

  async _runSecurityHook(action, payload) {
    if (this.securityHook) {
      await this.securityHook({
        action,
        component: this.config.componentName,
        payload: this._clone(payload)
      });
    }
  }

  async _runPrivacyHook(action, payload) {
    if (this.privacyHook) {
      await this.privacyHook({
        action,
        component: this.config.componentName,
        payload: this._clone(payload)
      });
    }
  }

  _now() {
    return this.clock().toISOString();
  }

  _array(value) {
    return Array.isArray(value) ? [...value] : [];
  }

  _clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  _assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object.`);
    }
  }

  _assertString(value, name) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new TypeError(`${name} must be a non-empty string.`);
    }
  }
}

export default AIKnowledgeDecisionApprovalManager;