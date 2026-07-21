// src/components/enterprise/ai/core/AIDecisionEngine.js

export class AIDecisionEngine {
  constructor({
    tenantId = "default",
    engineId = "inteliora-ai-decision-engine",
    version = "1.0.0",
    policyEvaluator = null,
    governanceEvaluator = null,
    complianceEvaluator = null,
    auditLogger = null,
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID()
  } = {}) {
    this.tenantId = tenantId;
    this.engineId = engineId;
    this.version = version;
    this.policyEvaluator = policyEvaluator;
    this.governanceEvaluator = governanceEvaluator;
    this.complianceEvaluator = complianceEvaluator;
    this.auditLogger = auditLogger;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.decisions = new Map();
    this.history = new Map();
    this.snapshots = new Map();

    Object.freeze(this);
  }

  createDecisionFromInsight(insight, context = {}, options = {}) {
    this.#assertInsight(insight);

    const now = this.clock().toISOString();
    const decisionId = options.id || this.idGenerator();

    const decision = Object.freeze({
      id: decisionId,
      tenantId: this.tenantId,
      sourceInsightId: insight.id,
      type: options.type || "INSIGHT_DRIVEN_DECISION",
      category: options.category || insight.category || "GENERAL",
      priority: options.priority || "NORMAL",
      status: "CREATED",
      state: "INITIALIZED",
      confidence: this.#normalizeScore(options.confidence ?? insight.confidence),
      reliability: this.#normalizeScore(options.reliability ?? insight.reliability),
      quality: this.#normalizeScore(options.quality ?? insight.quality),
      impact: options.impact || {},
      context: this.#clone(context),
      constraints: options.constraints || [],
      preconditions: options.preconditions || [],
      dependencies: options.dependencies || [],
      recommendations: options.recommendations || insight.recommendations || [],
      alternatives: options.alternatives || [],
      scenarios: options.scenarios || [],
      outcomes: [],
      metadata: {
        engineId: this.engineId,
        engineVersion: this.version,
        createdAt: now,
        updatedAt: now,
        execution: {},
        simulation: options.simulation || {},
        optimization: options.optimization || {},
        analytics: options.analytics || {},
        registry: options.registry || {},
        extensions: options.extensions || {}
      },
      version: 1
    });

    this.decisions.set(decisionId, decision);
    this.#appendHistory(decisionId, "CREATED", decision, now);
    this.#audit("decision.created", decision);

    return decision;
  }

  evaluateDecision(decisionId) {
    const decision = this.#getDecision(decisionId);

    this.#evaluatePreconditions(decision);
    this.#evaluateConstraints(decision);

    this.#runExternalEvaluator(this.policyEvaluator, decision, "policy");
    this.#runExternalEvaluator(this.governanceEvaluator, decision, "governance");
    this.#runExternalEvaluator(this.complianceEvaluator, decision, "compliance");

    return this.transitionDecision(decisionId, "EVALUATED", {
      status: "READY",
      state: "EVALUATED"
    });
  }

  executeDecision(decisionId, executorMetadata = {}) {
    const decision = this.#getDecision(decisionId);

    if (!["READY", "APPROVED"].includes(decision.status)) {
      throw new Error(`Decision ${decisionId} cannot be executed from status ${decision.status}`);
    }

    return this.transitionDecision(decisionId, "EXECUTED", {
      status: "EXECUTED",
      state: "COMPLETED",
      metadataPatch: {
        execution: {
          ...decision.metadata.execution,
          ...executorMetadata,
          executedAt: this.clock().toISOString()
        }
      }
    });
  }

  rejectDecision(decisionId, reason) {
    if (!reason) throw new Error("Decision rejection requires a reason");

    return this.transitionDecision(decisionId, "REJECTED", {
      status: "REJECTED",
      state: "TERMINATED",
      metadataPatch: { rejectionReason: reason }
    });
  }

  approveDecision(decisionId, approvalMetadata = {}) {
    return this.transitionDecision(decisionId, "APPROVED", {
      status: "APPROVED",
      state: "APPROVED",
      metadataPatch: { approval: approvalMetadata }
    });
  }

  transitionDecision(decisionId, event, patch = {}) {
    const current = this.#getDecision(decisionId);
    const now = this.clock().toISOString();

    const next = Object.freeze({
      ...current,
      status: patch.status || current.status,
      state: patch.state || current.state,
      outcomes: patch.outcomes || current.outcomes,
      metadata: {
        ...current.metadata,
        ...(patch.metadataPatch || {}),
        updatedAt: now
      },
      version: current.version + 1
    });

    this.decisions.set(decisionId, next);
    this.#appendHistory(decisionId, event, next, now);
    this.#audit(`decision.${event.toLowerCase()}`, next);

    return next;
  }

  createSnapshot(decisionId, label = "snapshot") {
    const decision = this.#getDecision(decisionId);
    const snapshot = Object.freeze({
      id: this.idGenerator(),
      decisionId,
      label,
      createdAt: this.clock().toISOString(),
      version: decision.version,
      payload: this.#clone(decision)
    });

    const list = this.snapshots.get(decisionId) || [];
    this.snapshots.set(decisionId, Object.freeze([...list, snapshot]));

    this.#audit("decision.snapshot.created", snapshot);

    return snapshot;
  }

  getDecision(decisionId) {
    return this.#clone(this.#getDecision(decisionId));
  }

  listDecisions(filter = {}) {
    return [...this.decisions.values()]
      .filter((decision) => {
        return Object.entries(filter).every(([key, value]) => decision[key] === value);
      })
      .map((decision) => this.#clone(decision));
  }

  getDecisionHistory(decisionId) {
    return this.#clone(this.history.get(decisionId) || []);
  }

  getDecisionSnapshots(decisionId) {
    return this.#clone(this.snapshots.get(decisionId) || []);
  }

  serializeDecision(decisionId) {
    return JSON.stringify(this.#getDecision(decisionId));
  }

  hydrateDecision(serializedDecision) {
    const parsed = JSON.parse(serializedDecision);

    if (!parsed.id || !parsed.tenantId || !parsed.version) {
      throw new Error("Invalid serialized decision payload");
    }

    const decision = Object.freeze(parsed);
    this.decisions.set(decision.id, decision);
    this.#appendHistory(decision.id, "HYDRATED", decision, this.clock().toISOString());

    return this.#clone(decision);
  }

  getEngineMetadata() {
    return Object.freeze({
      engineId: this.engineId,
      version: this.version,
      tenantId: this.tenantId,
      decisionCount: this.decisions.size,
      capabilities: Object.freeze([
        "decision-object-creation",
        "decision-lifecycle",
        "decision-versioning",
        "decision-history",
        "decision-snapshots",
        "decision-execution-metadata",
        "decision-policy-hooks",
        "decision-governance-hooks",
        "decision-compliance-hooks",
        "decision-audit-hooks",
        "decision-sdk-ready"
      ])
    });
  }

  #getDecision(decisionId) {
    const decision = this.decisions.get(decisionId);
    if (!decision) throw new Error(`Decision ${decisionId} not found`);
    return decision;
  }

  #assertInsight(insight) {
    if (!insight || typeof insight !== "object") {
      throw new Error("A valid AI Insight object is required");
    }

    if (!insight.id) {
      throw new Error("AI Insight must contain an id");
    }
  }

  #evaluatePreconditions(decision) {
    const failed = decision.preconditions.filter((item) => item?.passed === false);
    if (failed.length > 0) {
      throw new Error(`Decision ${decision.id} failed preconditions`);
    }
  }

  #evaluateConstraints(decision) {
    const violated = decision.constraints.filter((item) => item?.violated === true);
    if (violated.length > 0) {
      throw new Error(`Decision ${decision.id} violates constraints`);
    }
  }

  #runExternalEvaluator(evaluator, decision, name) {
    if (!evaluator) return;

    const result = evaluator.evaluate(decision);

    if (result?.allowed === false) {
      throw new Error(`Decision ${decision.id} blocked by ${name} evaluator`);
    }
  }

  #appendHistory(decisionId, event, decision, timestamp) {
    const previous = this.history.get(decisionId) || [];
    const entry = Object.freeze({
      event,
      timestamp,
      version: decision.version,
      status: decision.status,
      state: decision.state
    });

    this.history.set(decisionId, Object.freeze([...previous, entry]));
  }

  #audit(event, payload) {
    if (this.auditLogger?.log) {
      this.auditLogger.log({
        event,
        tenantId: this.tenantId,
        engineId: this.engineId,
        timestamp: this.clock().toISOString(),
        payload: this.#clone(payload)
      });
    }
  }

  #normalizeScore(value) {
    if (value === undefined || value === null) return null;
    const number = Number(value);
    if (Number.isNaN(number)) return null;
    return Math.max(0, Math.min(1, number));
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIDecisionEngine;