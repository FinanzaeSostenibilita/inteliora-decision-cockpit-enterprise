/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionKnowledgeQueryManager.js
 *
 * Enterprise technical manager for infrastructure-level knowledge queries.
 * No AI, no LLM, no RAG, no embeddings, no semantic search, no business logic.
 */

export default class AIKnowledgeDecisionKnowledgeQueryManager {
  constructor({
    registry,
    eventBus,
    metadataManager,
    policyManager,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    observabilityManager,
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID(),
    config = {}
  } = {}) {
    if (!registry) throw new Error("AIKnowledgeDecisionKnowledgeQueryManager requires registry");

    this.registry = registry;
    this.eventBus = eventBus;
    this.metadataManager = metadataManager;
    this.policyManager = policyManager;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.observabilityManager = observabilityManager;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.config = Object.freeze({
      componentName: "AIKnowledgeDecisionKnowledgeQueryManager",
      componentVersion: "1.0.0",
      maxQueryParameters: 250,
      maxQueryFilters: 250,
      allowedStates: Object.freeze([
        "DRAFT",
        "VALIDATED",
        "APPROVED",
        "EXECUTION_READY",
        "EXECUTED",
        "REJECTED",
        "ARCHIVED"
      ]),
      ...config
    });

    this.queryRecords = new Map();
    this.queryHistory = new Map();

    Object.freeze(this);
  }

  createQueryRecord({
    tenantId,
    owner,
    context = {},
    profile = {},
    policy = {},
    classification = {},
    schema = {},
    parameters = {},
    filters = {},
    scopes = [],
    namespaces = [],
    indexReferences = [],
    correlations = {},
    metadata = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertOwner(owner);
    this.#assertArray(scopes, "scopes");
    this.#assertArray(namespaces, "namespaces");
    this.#assertArray(indexReferences, "indexReferences");

    const now = this.clock().toISOString();
    const queryId = this.idGenerator();

    const record = Object.freeze({
      id: queryId,
      type: "KNOWLEDGE_QUERY_RECORD",
      tenantId,
      state: "DRAFT",
      version: 1,

      context: Object.freeze({ ...context }),
      profile: Object.freeze({ ...profile }),
      policy: Object.freeze({ ...policy }),
      classification: Object.freeze({ ...classification }),

      schema: Object.freeze({ ...schema }),
      parameters: Object.freeze({ ...parameters }),
      filters: Object.freeze({ ...filters }),
      scopes: Object.freeze([...scopes]),
      namespaces: Object.freeze([...namespaces]),

      indexReferences: Object.freeze([...indexReferences]),
      correlations: Object.freeze({ ...correlations }),

      executionMetadata: Object.freeze({}),
      resultReferences: Object.freeze([]),

      ownership: Object.freeze({
        technicalOwner: owner,
        createdBy: owner,
        updatedBy: owner
      }),

      metadata: Object.freeze({
        ...metadata,
        createdAt: now,
        updatedAt: now,
        component: this.config.componentName,
        componentVersion: this.config.componentVersion
      })
    });

    this.#validateTechnicalBoundaries(record);
    this.queryRecords.set(queryId, record);
    this.#appendHistory(queryId, "QUERY_CREATED", record, owner);
    this.#emit("knowledge.query.created", record);

    return record;
  }

  validateQuery(queryId, actor) {
    const record = this.#getRecord(queryId);
    this.#assertActor(actor);
    this.#assertState(record, ["DRAFT"]);

    this.#validateTechnicalBoundaries(record);
    this.#runHook("securityManager", "validateAccess", record, actor);
    this.#runHook("privacyManager", "validatePrivacy", record, actor);
    this.#runHook("complianceManager", "validateCompliance", record, actor);
    this.#runHook("governanceManager", "validateGovernance", record, actor);

    return this.#transition(queryId, "VALIDATED", actor, "QUERY_VALIDATED");
  }

  approveQuery(queryId, actor) {
    const record = this.#getRecord(queryId);
    this.#assertActor(actor);
    this.#assertState(record, ["VALIDATED"]);

    this.#runHook("policyManager", "approve", record, actor);
    this.#runHook("auditManager", "recordApproval", record, actor);

    return this.#transition(queryId, "APPROVED", actor, "QUERY_APPROVED");
  }

  markExecutionReady(queryId, actor) {
    const record = this.#getRecord(queryId);
    this.#assertActor(actor);
    this.#assertState(record, ["APPROVED"]);

    return this.#transition(queryId, "EXECUTION_READY", actor, "QUERY_EXECUTION_READY");
  }

  registerExecutionMetadata(queryId, executionMetadata = {}, actor) {
    const record = this.#getRecord(queryId);
    this.#assertActor(actor);
    this.#assertState(record, ["EXECUTION_READY"]);

    const updated = this.#replaceRecord(queryId, {
      executionMetadata: Object.freeze({
        ...executionMetadata,
        executedAt: this.clock().toISOString(),
        executedBy: actor
      }),
      state: "EXECUTED"
    }, actor);

    this.#appendHistory(queryId, "QUERY_EXECUTED", updated, actor);
    this.#emit("knowledge.query.executed", updated);

    return updated;
  }

  attachResultReferences(queryId, resultReferences = [], actor) {
    const record = this.#getRecord(queryId);
    this.#assertActor(actor);
    this.#assertArray(resultReferences, "resultReferences");
    this.#assertState(record, ["EXECUTED"]);

    const updated = this.#replaceRecord(queryId, {
      resultReferences: Object.freeze([...resultReferences])
    }, actor);

    this.#appendHistory(queryId, "QUERY_RESULT_REFERENCES_ATTACHED", updated, actor);
    this.#emit("knowledge.query.results.attached", updated);

    return updated;
  }

  rejectQuery(queryId, actor, reason = "TECHNICAL_REJECTION") {
    const record = this.#getRecord(queryId);
    this.#assertActor(actor);
    this.#assertState(record, ["DRAFT", "VALIDATED", "APPROVED"]);

    const updated = this.#replaceRecord(queryId, {
      state: "REJECTED",
      metadata: Object.freeze({
        ...record.metadata,
        rejectionReason: reason
      })
    }, actor);

    this.#appendHistory(queryId, "QUERY_REJECTED", updated, actor);
    this.#emit("knowledge.query.rejected", updated);

    return updated;
  }

  archiveQuery(queryId, actor) {
    const record = this.#getRecord(queryId);
    this.#assertActor(actor);
    this.#assertState(record, ["EXECUTED", "REJECTED"]);

    return this.#transition(queryId, "ARCHIVED", actor, "QUERY_ARCHIVED");
  }

  getQueryRecord(queryId) {
    return this.#getRecord(queryId);
  }

  listQueryRecords({ tenantId, state, namespace, scope } = {}) {
    return [...this.queryRecords.values()].filter((record) => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (state && record.state !== state) return false;
      if (namespace && !record.namespaces.includes(namespace)) return false;
      if (scope && !record.scopes.includes(scope)) return false;
      return true;
    });
  }

  getQueryHistory(queryId) {
    this.#getRecord(queryId);
    return Object.freeze([...(this.queryHistory.get(queryId) || [])]);
  }

  consultReferences(queryId) {
    const record = this.#getRecord(queryId);

    return Object.freeze({
      queryId: record.id,
      indexReferences: record.indexReferences,
      correlations: record.correlations,
      resultReferences: record.resultReferences
    });
  }

  #transition(queryId, nextState, actor, eventType) {
    const updated = this.#replaceRecord(queryId, { state: nextState }, actor);
    this.#appendHistory(queryId, eventType, updated, actor);
    this.#emit(`knowledge.query.${nextState.toLowerCase()}`, updated);
    return updated;
  }

  #replaceRecord(queryId, patch, actor) {
    const current = this.#getRecord(queryId);
    const now = this.clock().toISOString();

    const updated = Object.freeze({
      ...current,
      ...patch,
      version: current.version + 1,
      metadata: Object.freeze({
        ...current.metadata,
        ...(patch.metadata || {}),
        updatedAt: now
      }),
      ownership: Object.freeze({
        ...current.ownership,
        updatedBy: actor
      })
    });

    this.#validateTechnicalBoundaries(updated);
    this.queryRecords.set(queryId, updated);

    return updated;
  }

  #validateTechnicalBoundaries(record) {
    if (!this.config.allowedStates.includes(record.state)) {
      throw new Error(`Invalid query state: ${record.state}`);
    }

    if (Object.keys(record.parameters || {}).length > this.config.maxQueryParameters) {
      throw new Error("Query parameters exceed configured technical limit");
    }

    if (Object.keys(record.filters || {}).length > this.config.maxQueryFilters) {
      throw new Error("Query filters exceed configured technical limit");
    }

    const forbiddenKeys = [
      "prompt",
      "llm",
      "rag",
      "embedding",
      "vectorDatabase",
      "semanticSearch",
      "nlp",
      "primaryScoring",
      "primaryRanking",
      "businessLogic"
    ];

    const serialized = JSON.stringify(record).toLowerCase();

    for (const key of forbiddenKeys) {
      if (serialized.includes(key.toLowerCase())) {
        throw new Error(`Forbidden non-infrastructural capability detected: ${key}`);
      }
    }
  }

  #appendHistory(queryId, eventType, record, actor) {
    const history = this.queryHistory.get(queryId) || [];
    const event = Object.freeze({
      id: this.idGenerator(),
      queryId,
      eventType,
      actor,
      state: record.state,
      version: record.version,
      timestamp: this.clock().toISOString(),
      metadata: Object.freeze({
        component: this.config.componentName
      })
    });

    this.queryHistory.set(queryId, Object.freeze([...history, event]));
    this.#runHook("auditManager", "recordEvent", event, actor);
    this.#runHook("observabilityManager", "recordEvent", event, actor);
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, Object.freeze({
        eventName,
        payload,
        emittedAt: this.clock().toISOString()
      }));
    }
  }

  #runHook(managerName, methodName, ...args) {
    const manager = this[managerName];
    if (manager && typeof manager[methodName] === "function") {
      return manager[methodName](...args);
    }
    return undefined;
  }

  #getRecord(queryId) {
    if (!queryId || !this.queryRecords.has(queryId)) {
      throw new Error(`Knowledge query record not found: ${queryId}`);
    }
    return this.queryRecords.get(queryId);
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== "string") {
      throw new Error("tenantId is required");
    }
  }

  #assertOwner(owner) {
    if (!owner || typeof owner !== "string") {
      throw new Error("technical owner is required");
    }
  }

  #assertActor(actor) {
    if (!actor || typeof actor !== "string") {
      throw new Error("actor is required");
    }
  }

  #assertArray(value, name) {
    if (!Array.isArray(value)) {
      throw new Error(`${name} must be an array`);
    }
  }

  #assertState(record, allowedStates) {
    if (!allowedStates.includes(record.state)) {
      throw new Error(
        `Invalid state transition from ${record.state}. Allowed: ${allowedStates.join(", ")}`
      );
    }
  }
}