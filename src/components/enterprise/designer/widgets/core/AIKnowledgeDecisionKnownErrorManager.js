/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionKnownErrorManager
 *
 * Enterprise component dedicated exclusively to technical management of
 * known error records derived from already registered problem records.
 */

export class AIKnowledgeDecisionKnownErrorManager {
  constructor({
    registry,
    metadataManager,
    policyManager,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    metricsManager,
    logger,
    clock,
    idGenerator,
    tenantResolver,
    configuration = {}
  } = {}) {
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.policyManager = policyManager;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.metricsManager = metricsManager;
    this.logger = logger;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || { generate: () => crypto.randomUUID() };
    this.tenantResolver = tenantResolver;
    this.configuration = Object.freeze({ ...configuration });

    this.knownErrors = new Map();
    this.history = new Map();
    this.locks = new Set();
  }

  async createKnownErrorRecord(input = {}, context = {}) {
    const tenantId = this.#resolveTenant(context);
    const lockKey = this.#lockKey(tenantId, input.problemRecordRef);

    return this.#withLock(lockKey, async () => {
      await this.#runPreHooks("create", input, context);

      this.#assertProblemReference(input.problemRecordRef);

      const now = this.clock.now();
      const record = Object.freeze({
        id: this.idGenerator.generate(),
        type: "AI_KNOWLEDGE_DECISION_KNOWN_ERROR_RECORD",
        tenantId,
        problemRecordRef: this.#immutableRef(input.problemRecordRef),
        incidentRecordRefs: this.#immutableRefs(input.incidentRecordRefs),
        alertRecordRefs: this.#immutableRefs(input.alertRecordRefs),
        notificationRecordRefs: this.#immutableRefs(input.notificationRecordRefs),
        deliveryRecordRefs: this.#immutableRefs(input.deliveryRecordRefs),
        distributionRecordRefs: this.#immutableRefs(input.distributionRecordRefs),
        publicationRecordRefs: this.#immutableRefs(input.publicationRecordRefs),
        decisionSupportOutputRefs: this.#immutableRefs(input.decisionSupportOutputRefs),

        context: Object.freeze({ ...(input.knownErrorContext || {}) }),
        profile: Object.freeze({ ...(input.knownErrorProfile || {}) }),
        policy: Object.freeze({ ...(input.knownErrorPolicy || {}) }),
        classification: Object.freeze({ ...(input.knownErrorClassification || {}) }),

        state: "REGISTERED",
        ownership: Object.freeze({ ...(input.knownErrorOwnership || {}) }),
        correlations: Object.freeze([...(input.knownErrorCorrelations || [])]),
        rootCauseReferences: Object.freeze([...(input.rootCauseReferences || [])]),
        workaroundReferences: Object.freeze([...(input.workaroundReferences || [])]),
        resolutionReferences: Object.freeze([...(input.resolutionReferences || [])]),

        metadata: Object.freeze({
          ...(input.metadata || {}),
          createdAt: now,
          updatedAt: now,
          version: 1
        }),

        lifecycle: Object.freeze({
          createdAt: now,
          updatedAt: now,
          closedAt: null,
          closureReason: null
        })
      });

      this.knownErrors.set(record.id, record);
      this.#appendHistory(record.id, "KNOWN_ERROR_CREATED", record, context);

      await this.#publish("knownError.created", record, context);
      await this.#runPostHooks("create", record, context);

      return record;
    });
  }

  async transitionKnownErrorState(recordId, nextState, context = {}) {
    const existing = this.#getRecord(recordId);
    const lockKey = this.#lockKey(existing.tenantId, recordId);

    return this.#withLock(lockKey, async () => {
      await this.#runPreHooks("transition", existing, context);

      const allowed = this.#allowedTransitions()[existing.state] || [];
      if (!allowed.includes(nextState)) {
        throw new Error(`Invalid known error state transition: ${existing.state} -> ${nextState}`);
      }

      const now = this.clock.now();
      const updated = Object.freeze({
        ...existing,
        state: nextState,
        metadata: Object.freeze({
          ...existing.metadata,
          updatedAt: now,
          version: existing.metadata.version + 1
        }),
        lifecycle: Object.freeze({
          ...existing.lifecycle,
          updatedAt: now,
          closedAt: nextState === "CLOSED" ? now : existing.lifecycle.closedAt
        })
      });

      this.knownErrors.set(recordId, updated);
      this.#appendHistory(recordId, "KNOWN_ERROR_STATE_TRANSITIONED", updated, context);

      await this.#publish("knownError.stateTransitioned", updated, context);
      await this.#runPostHooks("transition", updated, context);

      return updated;
    });
  }

  async closeKnownErrorRecord(recordId, closure = {}, context = {}) {
    const existing = this.#getRecord(recordId);
    const lockKey = this.#lockKey(existing.tenantId, recordId);

    return this.#withLock(lockKey, async () => {
      await this.#runPreHooks("close", existing, context);

      const now = this.clock.now();
      const closed = Object.freeze({
        ...existing,
        state: "CLOSED",
        lifecycle: Object.freeze({
          ...existing.lifecycle,
          updatedAt: now,
          closedAt: now,
          closureReason: closure.reason || "TECHNICAL_CLOSURE"
        }),
        metadata: Object.freeze({
          ...existing.metadata,
          updatedAt: now,
          version: existing.metadata.version + 1
        })
      });

      this.knownErrors.set(recordId, closed);
      this.#appendHistory(recordId, "KNOWN_ERROR_CLOSED", closed, context);

      await this.#publish("knownError.closed", closed, context);
      await this.#runPostHooks("close", closed, context);

      return closed;
    });
  }

  getKnownErrorRecord(recordId) {
    return this.#getRecord(recordId);
  }

  listKnownErrors({ tenantId, state, problemRecordRef } = {}) {
    return [...this.knownErrors.values()].filter(record => {
      return (!tenantId || record.tenantId === tenantId)
        && (!state || record.state === state)
        && (!problemRecordRef || record.problemRecordRef.id === problemRecordRef.id);
    });
  }

  getKnownErrorHistory(recordId) {
    return Object.freeze([...(this.history.get(recordId) || [])]);
  }

  getKnownErrorMetrics({ tenantId } = {}) {
    const records = this.listKnownErrors({ tenantId });

    const metrics = records.reduce((acc, record) => {
      acc.total += 1;
      acc.byState[record.state] = (acc.byState[record.state] || 0) + 1;
      return acc;
    }, { total: 0, byState: {} });

    return Object.freeze(metrics);
  }

  serialize(recordId) {
    return JSON.stringify(this.#getRecord(recordId));
  }

  deserialize(serialized) {
    const parsed = JSON.parse(serialized);
    return Object.freeze(parsed);
  }

  #resolveTenant(context) {
    return context.tenantId
      || this.tenantResolver?.resolve?.(context)
      || "default";
  }

  #assertProblemReference(problemRecordRef) {
    if (!problemRecordRef || !problemRecordRef.id) {
      throw new Error("Known error record requires an immutable problemRecordRef.");
    }
  }

  #immutableRef(ref) {
    return Object.freeze({ ...ref });
  }

  #immutableRefs(refs = []) {
    return Object.freeze(refs.map(ref => this.#immutableRef(ref)));
  }

  #getRecord(recordId) {
    const record = this.knownErrors.get(recordId);
    if (!record) {
      throw new Error(`Known error record not found: ${recordId}`);
    }
    return record;
  }

  #allowedTransitions() {
    return Object.freeze({
      REGISTERED: ["CLASSIFIED", "UNDER_REVIEW", "CLOSED"],
      CLASSIFIED: ["CORRELATED", "UNDER_REVIEW", "CLOSED"],
      CORRELATED: ["WORKAROUND_REFERENCED", "RESOLUTION_REFERENCED", "CLOSED"],
      WORKAROUND_REFERENCED: ["RESOLUTION_REFERENCED", "CLOSED"],
      RESOLUTION_REFERENCED: ["CLOSURE_PENDING", "CLOSED"],
      UNDER_REVIEW: ["CLASSIFIED", "CORRELATED", "CLOSED"],
      CLOSURE_PENDING: ["CLOSED"],
      CLOSED: []
    });
  }

  async #withLock(key, operation) {
    if (this.locks.has(key)) {
      throw new Error(`Concurrent known error operation rejected for lock: ${key}`);
    }

    this.locks.add(key);
    try {
      return await operation();
    } finally {
      this.locks.delete(key);
    }
  }

  #lockKey(tenantId, id) {
    return `${tenantId}:${id || "known-error"}`;
  }

  #appendHistory(recordId, eventType, snapshot, context) {
    const entry = Object.freeze({
      id: this.idGenerator.generate(),
      eventType,
      timestamp: this.clock.now(),
      actor: context.actor || null,
      snapshot
    });

    const current = this.history.get(recordId) || [];
    this.history.set(recordId, Object.freeze([...current, entry]));
  }

  async #publish(eventName, payload, context) {
    await this.eventBus?.publish?.(eventName, Object.freeze({ payload, context }));

    this.metricsManager?.increment?.(`aiKnowledge.knownError.${eventName}`);
    this.logger?.info?.(eventName, { knownErrorId: payload.id, tenantId: payload.tenantId });
  }

  async #runPreHooks(action, payload, context) {
    await this.securityManager?.authorize?.(`knownError.${action}`, payload, context);
    await this.privacyManager?.validate?.(`knownError.${action}`, payload, context);
    await this.complianceManager?.validate?.(`knownError.${action}`, payload, context);
    await this.governanceManager?.validate?.(`knownError.${action}`, payload, context);
    await this.auditManager?.record?.(`knownError.${action}.requested`, payload, context);
  }

  async #runPostHooks(action, payload, context) {
    await this.auditManager?.record?.(`knownError.${action}.completed`, payload, context);
    await this.registry?.register?.("AIKnowledgeDecisionKnownErrorManager", payload);
    await this.metadataManager?.index?.(payload);
    await this.policyManager?.evaluate?.(`knownError.${action}`, payload, context);
  }
}

export default AIKnowledgeDecisionKnownErrorManager;