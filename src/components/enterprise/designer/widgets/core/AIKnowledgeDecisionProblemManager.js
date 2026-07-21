/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionProblemManager.js
 *
 * Enterprise-grade technical problem management manager.
 * Operates strictly after AIKnowledgeDecisionIncidentManager.
 */

export class AIKnowledgeDecisionProblemManager {
  constructor({
    registry,
    config = {},
    metadataManager,
    eventBus,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    metricsManager,
    logger
  } = {}) {
    if (!registry) {
      throw new Error("AIKnowledgeDecisionProblemManager requires a registry.");
    }

    this.registry = registry;
    this.config = Object.freeze({
      componentName: "AIKnowledgeDecisionProblemManager",
      version: "1.0.0",
      immutableRecords: true,
      multiTenant: true,
      eventPrefix: "aiKnowledge.decision.problem",
      ...config
    });

    this.metadataManager = metadataManager;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.metricsManager = metricsManager;
    this.logger = logger;

    this.problemRecords = new Map();
    this.problemHistory = new Map();
    this.problemEvents = new Map();

    Object.freeze(this);
  }

  createProblemRecord({
    tenantId,
    problemId,
    incidentRef,
    alertRef,
    notificationRef,
    deliveryRef,
    distributionRef,
    publicationRef,
    decisionSupportOutputRef,
    context = {},
    profile = {},
    policy = {},
    classification = "TECHNICAL_PROBLEM",
    priority = "MEDIUM",
    severity = "MODERATE",
    metadata = {},
    ownership = {},
    assignments = [],
    correlations = [],
    rootCauseReferences = [],
    workarounds = [],
    resolutions = []
  }) {
    this.#assertTenant(tenantId);
    this.#assertId(problemId, "problemId");
    this.#assertReference(incidentRef, "incidentRef");

    if (this.problemRecords.has(problemId)) {
      throw new Error(`Problem record already exists: ${problemId}`);
    }

    const now = this.#now();

    const record = Object.freeze({
      id: problemId,
      tenantId,
      type: "AI_KNOWLEDGE_DECISION_PROBLEM_RECORD",
      state: "OPEN",
      classification,
      priority,
      severity,
      context: Object.freeze({ ...context }),
      profile: Object.freeze({ ...profile }),
      policy: Object.freeze({ ...policy }),
      metadata: Object.freeze({
        ...metadata,
        createdAt: now,
        updatedAt: now,
        version: 1
      }),
      ownership: Object.freeze({ ...ownership }),
      assignments: Object.freeze([...assignments]),
      correlations: Object.freeze([...correlations]),
      rootCauseReferences: Object.freeze([...rootCauseReferences]),
      workarounds: Object.freeze([...workarounds]),
      resolutions: Object.freeze([...resolutions]),
      closure: null,
      references: Object.freeze({
        incidentRef,
        alertRef,
        notificationRef,
        deliveryRef,
        distributionRef,
        publicationRef,
        decisionSupportOutputRef
      })
    });

    this.problemRecords.set(problemId, record);
    this.problemHistory.set(problemId, Object.freeze([this.#historyEntry("CREATED", record)]));
    this.problemEvents.set(problemId, Object.freeze([]));

    this.#emit("created", record);
    this.#audit("CREATE_PROBLEM_RECORD", record);
    this.#metric("problem.created", tenantId);

    return record;
  }

  updateProblemState({ tenantId, problemId, state, reason, metadata = {} }) {
    const current = this.#getOwnedRecord(tenantId, problemId);

    const allowedStates = [
      "OPEN",
      "UNDER_INVESTIGATION",
      "ROOT_CAUSE_IDENTIFIED",
      "WORKAROUND_DEFINED",
      "RESOLUTION_DEFINED",
      "RESOLVED",
      "CLOSED",
      "REOPENED"
    ];

    if (!allowedStates.includes(state)) {
      throw new Error(`Unsupported problem state: ${state}`);
    }

    const updated = this.#nextVersion(current, {
      state,
      metadata: {
        ...current.metadata,
        ...metadata,
        updatedAt: this.#now()
      }
    });

    this.#storeUpdated(problemId, updated, "STATE_UPDATED", { state, reason });
    return updated;
  }

  assignProblem({ tenantId, problemId, assignment }) {
    const current = this.#getOwnedRecord(tenantId, problemId);

    const updated = this.#nextVersion(current, {
      assignments: Object.freeze([
        ...current.assignments,
        Object.freeze({
          ...assignment,
          assignedAt: this.#now()
        })
      ])
    });

    this.#storeUpdated(problemId, updated, "ASSIGNED", assignment);
    return updated;
  }

  addCorrelation({ tenantId, problemId, correlation }) {
    const current = this.#getOwnedRecord(tenantId, problemId);

    const updated = this.#nextVersion(current, {
      correlations: Object.freeze([
        ...current.correlations,
        Object.freeze({
          ...correlation,
          correlatedAt: this.#now()
        })
      ])
    });

    this.#storeUpdated(problemId, updated, "CORRELATION_ADDED", correlation);
    return updated;
  }

  addRootCauseReference({ tenantId, problemId, rootCauseReference }) {
    const current = this.#getOwnedRecord(tenantId, problemId);

    const updated = this.#nextVersion(current, {
      rootCauseReferences: Object.freeze([
        ...current.rootCauseReferences,
        Object.freeze({
          ...rootCauseReference,
          referencedAt: this.#now()
        })
      ])
    });

    this.#storeUpdated(problemId, updated, "ROOT_CAUSE_REFERENCE_ADDED", rootCauseReference);
    return updated;
  }

  addWorkaround({ tenantId, problemId, workaround }) {
    const current = this.#getOwnedRecord(tenantId, problemId);

    const updated = this.#nextVersion(current, {
      workarounds: Object.freeze([
        ...current.workarounds,
        Object.freeze({
          ...workaround,
          registeredAt: this.#now()
        })
      ])
    });

    this.#storeUpdated(problemId, updated, "WORKAROUND_ADDED", workaround);
    return updated;
  }

  addResolution({ tenantId, problemId, resolution }) {
    const current = this.#getOwnedRecord(tenantId, problemId);

    const updated = this.#nextVersion(current, {
      resolutions: Object.freeze([
        ...current.resolutions,
        Object.freeze({
          ...resolution,
          registeredAt: this.#now()
        })
      ])
    });

    this.#storeUpdated(problemId, updated, "RESOLUTION_ADDED", resolution);
    return updated;
  }

  closeProblem({ tenantId, problemId, closure = {} }) {
    const current = this.#getOwnedRecord(tenantId, problemId);

    const updated = this.#nextVersion(current, {
      state: "CLOSED",
      closure: Object.freeze({
        ...closure,
        closedAt: this.#now()
      })
    });

    this.#storeUpdated(problemId, updated, "CLOSED", closure);
    return updated;
  }

  getProblemRecord({ tenantId, problemId }) {
    return this.#getOwnedRecord(tenantId, problemId);
  }

  listProblemRecords({ tenantId, state, severity, priority } = {}) {
    this.#assertTenant(tenantId);

    return Object.freeze(
      [...this.problemRecords.values()].filter((record) => {
        return (
          record.tenantId === tenantId &&
          (!state || record.state === state) &&
          (!severity || record.severity === severity) &&
          (!priority || record.priority === priority)
        );
      })
    );
  }

  getProblemHistory({ tenantId, problemId }) {
    this.#getOwnedRecord(tenantId, problemId);
    return this.problemHistory.get(problemId) || Object.freeze([]);
  }

  serializeProblemRecord({ tenantId, problemId }) {
    const record = this.#getOwnedRecord(tenantId, problemId);
    return JSON.stringify(record);
  }

  #storeUpdated(problemId, updated, action, details = {}) {
    this.problemRecords.set(problemId, updated);

    const history = this.problemHistory.get(problemId) || [];
    this.problemHistory.set(
      problemId,
      Object.freeze([...history, this.#historyEntry(action, updated, details)])
    );

    this.#emit(action.toLowerCase(), updated, details);
    this.#audit(action, updated, details);
    this.#metric(`problem.${action.toLowerCase()}`, updated.tenantId);
  }

  #nextVersion(record, patch) {
    return Object.freeze({
      ...record,
      ...patch,
      metadata: Object.freeze({
        ...record.metadata,
        ...(patch.metadata || {}),
        version: record.metadata.version + 1,
        updatedAt: this.#now()
      })
    });
  }

  #getOwnedRecord(tenantId, problemId) {
    this.#assertTenant(tenantId);
    this.#assertId(problemId, "problemId");

    const record = this.problemRecords.get(problemId);

    if (!record || record.tenantId !== tenantId) {
      throw new Error(`Problem record not found for tenant: ${problemId}`);
    }

    return record;
  }

  #historyEntry(action, record, details = {}) {
    return Object.freeze({
      action,
      problemId: record.id,
      tenantId: record.tenantId,
      state: record.state,
      version: record.metadata.version,
      details: Object.freeze({ ...details }),
      timestamp: this.#now()
    });
  }

  #emit(eventName, record, payload = {}) {
    const event = Object.freeze({
      eventName: `${this.config.eventPrefix}.${eventName}`,
      component: this.config.componentName,
      tenantId: record.tenantId,
      problemId: record.id,
      payload: Object.freeze({ ...payload }),
      timestamp: this.#now()
    });

    const events = this.problemEvents.get(record.id) || [];
    this.problemEvents.set(record.id, Object.freeze([...events, event]));

    this.eventBus?.publish?.(event.eventName, event);
  }

  #audit(action, record, details = {}) {
    this.auditManager?.record?.({
      component: this.config.componentName,
      action,
      tenantId: record.tenantId,
      entityId: record.id,
      entityType: "AI_KNOWLEDGE_DECISION_PROBLEM_RECORD",
      details,
      timestamp: this.#now()
    });

    this.governanceManager?.evaluate?.({ component: this.config.componentName, record });
    this.complianceManager?.check?.({ component: this.config.componentName, record });
    this.securityManager?.inspect?.({ component: this.config.componentName, record });
    this.privacyManager?.review?.({ component: this.config.componentName, record });
  }

  #metric(name, tenantId) {
    this.metricsManager?.increment?.({
      name,
      tenantId,
      component: this.config.componentName
    });
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== "string") {
      throw new Error("A valid tenantId is required.");
    }
  }

  #assertId(value, fieldName) {
    if (!value || typeof value !== "string") {
      throw new Error(`A valid ${fieldName} is required.`);
    }
  }

  #assertReference(value, fieldName) {
    if (!value || typeof value !== "object") {
      throw new Error(`A valid ${fieldName} reference is required.`);
    }
  }

  #now() {
    return new Date().toISOString();
  }
}

export default AIKnowledgeDecisionProblemManager;