/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeProblemManager.js
 *
 * Centralized Enterprise manager for Knowledge Problem Metadata.
 * No AI logic, no inference, no retrieval, no embeddings, no RAG, no provider calls.
 */

export default class AIKnowledgeProblemManager {
  constructor({
    tenantId = "default",
    executionContext = {},
    decisionContext = {},
    governanceHooks = {},
    complianceHooks = {},
    securityHooks = {},
    privacyHooks = {},
    eventBus = null,
    clock = () => new Date()
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });

    this.governanceHooks = governanceHooks;
    this.complianceHooks = complianceHooks;
    this.securityHooks = securityHooks;
    this.privacyHooks = privacyHooks;
    this.eventBus = eventBus;
    this.clock = clock;

    this.problemRegistry = new Map();
    this.problemPolicies = new Map();
    this.problemRules = new Map();
    this.problemCatalog = new Map();
    this.problemInventory = new Map();
    this.problemHistory = new Map();
    this.problemSessions = new Map();

    this.allowedStatuses = Object.freeze([
      "registered",
      "classified",
      "validated",
      "verified",
      "investigating",
      "workaround_defined",
      "resolution_defined",
      "resolved",
      "closed",
      "archived"
    ]);

    this.allowedSeverities = Object.freeze([
      "informational",
      "low",
      "medium",
      "high",
      "critical",
      "blocker"
    ]);

    this.allowedPriorities = Object.freeze([
      "p5",
      "p4",
      "p3",
      "p2",
      "p1",
      "p0"
    ]);

    this.allowedCriticalities = Object.freeze([
      "none",
      "minor",
      "major",
      "severe",
      "mission_critical"
    ]);

    this.managerMetadata = Object.freeze({
      name: "AIKnowledgeProblemManager",
      layer: "AIKnowledgeLayer",
      responsibility: "Knowledge Problem Metadata Management",
      aiFree: true,
      retrievalFree: true,
      ragFree: true,
      providerAgnostic: true,
      policyAgnostic: true,
      version: "1.0.0"
    });
  }

  registerProblem(problemDefinition = {}) {
    this.#assertObject(problemDefinition, "problemDefinition");

    const now = this.#now();
    const problemId = this.#requireString(problemDefinition.problemId, "problemId");

    if (this.problemRegistry.has(problemId)) {
      throw new Error(`Problem already registered: ${problemId}`);
    }

    const problem = this.#normalizeProblem({
      ...problemDefinition,
      tenantId: problemDefinition.tenantId || this.tenantId,
      status: problemDefinition.status || "registered",
      version: problemDefinition.version || "1.0.0",
      createdAt: now,
      updatedAt: now,
      lifecycle: {
        currentStatus: problemDefinition.status || "registered",
        createdAt: now,
        updatedAt: now,
        closedAt: null,
        archivedAt: null
      }
    });

    this.#runHooks("beforeRegisterProblem", problem);
    this.#validateProblem(problem);

    this.problemRegistry.set(problemId, Object.freeze(problem));
    this.problemCatalog.set(problemId, this.#buildCatalogEntry(problem));
    this.problemInventory.set(problemId, this.#buildInventoryEntry(problem));
    this.problemHistory.set(problemId, [this.#historyEntry("registered", problem)]);

    this.#emit("knowledge.problem.registered", problem);
    this.#runHooks("afterRegisterProblem", problem);

    return problem;
  }

  updateProblem(problemId, updates = {}) {
    const current = this.getProblem(problemId);
    this.#assertObject(updates, "updates");

    const now = this.#now();
    const next = this.#normalizeProblem({
      ...current,
      ...updates,
      problemId,
      tenantId: current.tenantId,
      createdAt: current.createdAt,
      updatedAt: now,
      lifecycle: {
        ...current.lifecycle,
        ...(updates.lifecycle || {}),
        updatedAt: now
      },
      version: this.#nextVersion(current.version)
    });

    this.#runHooks("beforeUpdateProblem", next);
    this.#validateProblem(next);
    this.#verifyConsistency(next);

    this.problemRegistry.set(problemId, Object.freeze(next));
    this.problemCatalog.set(problemId, this.#buildCatalogEntry(next));
    this.problemInventory.set(problemId, this.#buildInventoryEntry(next));
    this.#appendHistory(problemId, "updated", next);

    this.#emit("knowledge.problem.updated", next);
    this.#runHooks("afterUpdateProblem", next);

    return next;
  }

  transitionProblem(problemId, nextStatus, metadata = {}) {
    const current = this.getProblem(problemId);
    this.#requireAllowed(nextStatus, this.allowedStatuses, "status");

    const transition = {
      from: current.status,
      to: nextStatus,
      at: this.#now(),
      metadata: this.#safeClone(metadata)
    };

    const lifecycle = {
      ...current.lifecycle,
      currentStatus: nextStatus,
      updatedAt: transition.at,
      closedAt: nextStatus === "closed" ? transition.at : current.lifecycle.closedAt,
      archivedAt: nextStatus === "archived" ? transition.at : current.lifecycle.archivedAt,
      transitions: [...(current.lifecycle.transitions || []), transition]
    };

    return this.updateProblem(problemId, {
      status: nextStatus,
      lifecycle
    });
  }

  classifyProblem(problemId, classification = {}) {
    const current = this.getProblem(problemId);

    const updatedClassification = {
      domain: classification.domain || current.classification.domain,
      category: classification.category || current.classification.category,
      taxonomy: classification.taxonomy || current.classification.taxonomy,
      severity: classification.severity || current.classification.severity,
      priority: classification.priority || current.classification.priority,
      criticality: classification.criticality || current.classification.criticality
    };

    this.#requireAllowed(updatedClassification.severity, this.allowedSeverities, "severity");
    this.#requireAllowed(updatedClassification.priority, this.allowedPriorities, "priority");
    this.#requireAllowed(updatedClassification.criticality, this.allowedCriticalities, "criticality");

    return this.updateProblem(problemId, {
      classification: updatedClassification,
      status: current.status === "registered" ? "classified" : current.status
    });
  }

  validateProblem(problemId) {
    const problem = this.getProblem(problemId);
    this.#validateProblem(problem);
    this.#appendHistory(problemId, "validated", problem);
    this.#emit("knowledge.problem.validated", problem);
    return true;
  }

  verifyProblem(problemId) {
    const problem = this.getProblem(problemId);
    this.#verifyConsistency(problem);
    this.#verifyIntegrity(problem);
    this.#appendHistory(problemId, "verified", problem);
    this.#emit("knowledge.problem.verified", problem);
    return true;
  }

  registerPolicy(policyId, policy = {}) {
    const id = this.#requireString(policyId, "policyId");
    this.#assertObject(policy, "policy");

    const record = Object.freeze({
      policyId: id,
      tenantId: policy.tenantId || this.tenantId,
      name: policy.name || id,
      scope: policy.scope || "problem_metadata",
      rules: Array.isArray(policy.rules) ? policy.rules : [],
      enabled: policy.enabled !== false,
      version: policy.version || "1.0.0",
      createdAt: this.#now()
    });

    this.problemPolicies.set(id, record);
    this.#emit("knowledge.problem.policy.registered", record);
    return record;
  }

  registerRule(ruleId, rule = {}) {
    const id = this.#requireString(ruleId, "ruleId");
    this.#assertObject(rule, "rule");

    const record = Object.freeze({
      ruleId: id,
      tenantId: rule.tenantId || this.tenantId,
      name: rule.name || id,
      domain: rule.domain || "general",
      category: rule.category || "metadata",
      enabled: rule.enabled !== false,
      metadata: this.#safeClone(rule.metadata || {}),
      version: rule.version || "1.0.0",
      createdAt: this.#now()
    });

    this.problemRules.set(id, record);
    this.#emit("knowledge.problem.rule.registered", record);
    return record;
  }

  createSession(session = {}) {
    this.#assertObject(session, "session");

    const sessionId = session.sessionId || this.#createId("problem-session");
    const record = Object.freeze({
      sessionId,
      tenantId: session.tenantId || this.tenantId,
      problemIds: Array.isArray(session.problemIds) ? [...new Set(session.problemIds)] : [],
      context: this.#safeClone(session.context || {}),
      owner: session.owner || null,
      status: session.status || "active",
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.problemSessions.set(sessionId, record);
    this.#emit("knowledge.problem.session.created", record);
    return record;
  }

  addProblemToSession(sessionId, problemId) {
    const session = this.getSession(sessionId);
    this.getProblem(problemId);

    const next = Object.freeze({
      ...session,
      problemIds: [...new Set([...session.problemIds, problemId])],
      updatedAt: this.#now()
    });

    this.problemSessions.set(sessionId, next);
    this.#emit("knowledge.problem.session.updated", next);
    return next;
  }

  getProblem(problemId) {
    const id = this.#requireString(problemId, "problemId");
    const problem = this.problemRegistry.get(id);

    if (!problem) {
      throw new Error(`Problem not found: ${id}`);
    }

    return problem;
  }

  getSession(sessionId) {
    const id = this.#requireString(sessionId, "sessionId");
    const session = this.problemSessions.get(id);

    if (!session) {
      throw new Error(`Problem session not found: ${id}`);
    }

    return session;
  }

  listProblems({ tenantId = this.tenantId, status, domain, category, severity, priority } = {}) {
    return Array.from(this.problemRegistry.values()).filter((problem) => {
      return (
        problem.tenantId === tenantId &&
        (!status || problem.status === status) &&
        (!domain || problem.classification.domain === domain) &&
        (!category || problem.classification.category === category) &&
        (!severity || problem.classification.severity === severity) &&
        (!priority || problem.classification.priority === priority)
      );
    });
  }

  searchProblems(query = {}) {
    this.#assertObject(query, "query");

    const text = String(query.text || "").toLowerCase();
    const filters = query.filters || {};

    return this.listProblems(filters).filter((problem) => {
      if (!text) return true;

      const searchable = [
        problem.problemId,
        problem.name,
        problem.description,
        problem.classification.domain,
        problem.classification.category,
        problem.classification.taxonomy,
        problem.metadata?.source,
        problem.metadata?.target,
        problem.ownership?.owner,
        problem.assignment?.assignee
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(text);
    });
  }

  queryProblems(predicate) {
    if (typeof predicate !== "function") {
      throw new Error("predicate must be a function");
    }

    return Array.from(this.problemRegistry.values()).filter(predicate);
  }

  getHistory(problemId) {
    this.#requireString(problemId, "problemId");
    return Object.freeze([...(this.problemHistory.get(problemId) || [])]);
  }

  getCatalog() {
    return Object.freeze(Array.from(this.problemCatalog.values()));
  }

  getInventory() {
    return Object.freeze(Array.from(this.problemInventory.values()));
  }

  getMetrics() {
    const problems = Array.from(this.problemRegistry.values());

    const byStatus = this.#groupCount(problems, (item) => item.status);
    const bySeverity = this.#groupCount(problems, (item) => item.classification.severity);
    const byPriority = this.#groupCount(problems, (item) => item.classification.priority);
    const byDomain = this.#groupCount(problems, (item) => item.classification.domain);

    return Object.freeze({
      tenantId: this.tenantId,
      totalProblems: problems.length,
      byStatus,
      bySeverity,
      byPriority,
      byDomain,
      generatedAt: this.#now()
    });
  }

  getStatistics() {
    const metrics = this.getMetrics();

    return Object.freeze({
      ...metrics,
      openProblems: this.listProblems().filter((p) => !["closed", "archived"].includes(p.status)).length,
      closedProblems: this.listProblems({ status: "closed" }).length,
      archivedProblems: this.listProblems({ status: "archived" }).length
    });
  }

  getReport() {
    return Object.freeze({
      manager: this.managerMetadata,
      tenantId: this.tenantId,
      metrics: this.getMetrics(),
      statistics: this.getStatistics(),
      catalogSize: this.problemCatalog.size,
      inventorySize: this.problemInventory.size,
      policyCount: this.problemPolicies.size,
      ruleCount: this.problemRules.size,
      sessionCount: this.problemSessions.size,
      generatedAt: this.#now()
    });
  }

  exportProblems(format = "json") {
    if (format !== "json") {
      throw new Error(`Unsupported problem export format: ${format}`);
    }

    return JSON.stringify({
      manager: this.managerMetadata,
      tenantId: this.tenantId,
      exportedAt: this.#now(),
      problems: Array.from(this.problemRegistry.values()),
      policies: Array.from(this.problemPolicies.values()),
      rules: Array.from(this.problemRules.values()),
      sessions: Array.from(this.problemSessions.values())
    });
  }

  importProblems(payload, format = "json") {
    if (format !== "json") {
      throw new Error(`Unsupported problem import format: ${format}`);
    }

    const data = typeof payload === "string" ? JSON.parse(payload) : payload;
    this.#assertObject(data, "payload");

    const imported = [];

    for (const problem of data.problems || []) {
      if (!this.problemRegistry.has(problem.problemId)) {
        imported.push(this.registerProblem(problem));
      }
    }

    for (const policy of data.policies || []) {
      if (!this.problemPolicies.has(policy.policyId)) {
        this.registerPolicy(policy.policyId, policy);
      }
    }

    for (const rule of data.rules || []) {
      if (!this.problemRules.has(rule.ruleId)) {
        this.registerRule(rule.ruleId, rule);
      }
    }

    return Object.freeze({
      importedProblems: imported.length,
      importedAt: this.#now()
    });
  }

  serializeProblem(problemId) {
    return JSON.stringify(this.getProblem(problemId));
  }

  packageProblem(problemId) {
    const problem = this.getProblem(problemId);

    return Object.freeze({
      packageType: "knowledge_problem_metadata",
      packageVersion: "1.0.0",
      tenantId: problem.tenantId,
      problem,
      history: this.getHistory(problemId),
      catalog: this.problemCatalog.get(problemId),
      inventory: this.problemInventory.get(problemId),
      packagedAt: this.#now()
    });
  }

  getSDK() {
    return Object.freeze({
      registerProblem: this.registerProblem.bind(this),
      updateProblem: this.updateProblem.bind(this),
      transitionProblem: this.transitionProblem.bind(this),
      classifyProblem: this.classifyProblem.bind(this),
      validateProblem: this.validateProblem.bind(this),
      verifyProblem: this.verifyProblem.bind(this),
      getProblem: this.getProblem.bind(this),
      listProblems: this.listProblems.bind(this),
      searchProblems: this.searchProblems.bind(this),
      queryProblems: this.queryProblems.bind(this),
      getMetrics: this.getMetrics.bind(this),
      getReport: this.getReport.bind(this),
      exportProblems: this.exportProblems.bind(this),
      importProblems: this.importProblems.bind(this)
    });
  }

  #normalizeProblem(problem) {
    return {
      problemId: this.#requireString(problem.problemId, "problemId"),
      tenantId: this.#requireString(problem.tenantId, "tenantId"),
      name: this.#requireString(problem.name || problem.problemId, "name"),
      description: problem.description || "",
      status: problem.status || "registered",
      version: problem.version || "1.0.0",

      classification: {
        domain: problem.classification?.domain || problem.domain || "general",
        category: problem.classification?.category || problem.category || "uncategorized",
        taxonomy: problem.classification?.taxonomy || problem.taxonomy || "knowledge.problem.general",
        severity: problem.classification?.severity || problem.severity || "medium",
        priority: problem.classification?.priority || problem.priority || "p3",
        criticality: problem.classification?.criticality || problem.criticality || "major"
      },

      impact: this.#safeClone(problem.impact || {}),
      urgency: this.#safeClone(problem.urgency || {}),
      scope: this.#safeClone(problem.scope || {}),
      context: this.#safeClone(problem.context || {}),
      sources: Array.isArray(problem.sources) ? [...problem.sources] : [],
      targets: Array.isArray(problem.targets) ? [...problem.targets] : [],

      rootCause: this.#safeClone(problem.rootCause || {}),
      analysis: this.#safeClone(problem.analysis || {}),
      correlation: this.#safeClone(problem.correlation || {}),
      dependencies: Array.isArray(problem.dependencies) ? [...problem.dependencies] : [],
      relationships: Array.isArray(problem.relationships) ? [...problem.relationships] : [],

      ownership: this.#safeClone(problem.ownership || {}),
      assignment: this.#safeClone(problem.assignment || {}),
      investigation: this.#safeClone(problem.investigation || {}),
      workaround: this.#safeClone(problem.workaround || {}),
      resolution: this.#safeClone(problem.resolution || {}),
      closure: this.#safeClone(problem.closure || {}),

      health: this.#safeClone(problem.health || {}),
      monitoring: this.#safeClone(problem.monitoring || {}),
      audit: this.#safeClone(problem.audit || {}),
      scheduling: this.#safeClone(problem.scheduling || {}),
      ordering: this.#safeClone(problem.ordering || {}),
      formats: Array.isArray(problem.formats) ? [...problem.formats] : ["json"],

      metadata: this.#safeClone(problem.metadata || {}),
      executionContext: this.#safeClone(problem.executionContext || this.executionContext),
      decisionContext: this.#safeClone(problem.decisionContext || this.decisionContext),
      lifecycle: this.#safeClone(problem.lifecycle || {}),
      createdAt: problem.createdAt || this.#now(),
      updatedAt: problem.updatedAt || this.#now()
    };
  }

  #validateProblem(problem) {
    this.#requireString(problem.problemId, "problemId");
    this.#requireString(problem.tenantId, "tenantId");
    this.#requireString(problem.name, "name");
    this.#requireAllowed(problem.status, this.allowedStatuses, "status");
    this.#requireAllowed(problem.classification.severity, this.allowedSeverities, "severity");
    this.#requireAllowed(problem.classification.priority, this.allowedPriorities, "priority");
    this.#requireAllowed(problem.classification.criticality, this.allowedCriticalities, "criticality");

    this.#assertObject(problem.classification, "classification");
    this.#assertObject(problem.lifecycle, "lifecycle");
    this.#assertObject(problem.metadata, "metadata");

    return true;
  }

  #verifyConsistency(problem) {
    if (problem.lifecycle.currentStatus && problem.lifecycle.currentStatus !== problem.status) {
      throw new Error(`Problem lifecycle/status mismatch for ${problem.problemId}`);
    }

    if (problem.tenantId !== this.tenantId) {
      throw new Error(`Problem tenant mismatch for ${problem.problemId}`);
    }

    return true;
  }

  #verifyIntegrity(problem) {
    const serialized = JSON.stringify(problem);

    if (!serialized || serialized.length < 2) {
      throw new Error(`Problem integrity check failed for ${problem.problemId}`);
    }

    return true;
  }

  #buildCatalogEntry(problem) {
    return Object.freeze({
      problemId: problem.problemId,
      tenantId: problem.tenantId,
      name: problem.name,
      domain: problem.classification.domain,
      category: problem.classification.category,
      taxonomy: problem.classification.taxonomy,
      status: problem.status,
      severity: problem.classification.severity,
      priority: problem.classification.priority,
      criticality: problem.classification.criticality,
      version: problem.version,
      updatedAt: problem.updatedAt
    });
  }

  #buildInventoryEntry(problem) {
    return Object.freeze({
      problemId: problem.problemId,
      tenantId: problem.tenantId,
      sourceCount: problem.sources.length,
      targetCount: problem.targets.length,
      dependencyCount: problem.dependencies.length,
      relationshipCount: problem.relationships.length,
      formatCount: problem.formats.length,
      lastUpdatedAt: problem.updatedAt
    });
  }

  #historyEntry(action, problem) {
    return Object.freeze({
      action,
      problemId: problem.problemId,
      tenantId: problem.tenantId,
      status: problem.status,
      version: problem.version,
      at: this.#now()
    });
  }

  #appendHistory(problemId, action, problem) {
    const history = this.problemHistory.get(problemId) || [];
    this.problemHistory.set(problemId, [...history, this.#historyEntry(action, problem)]);
  }

  #runHooks(hookName, payload) {
    for (const hooks of [
      this.governanceHooks,
      this.complianceHooks,
      this.securityHooks,
      this.privacyHooks
    ]) {
      const hook = hooks?.[hookName];
      if (typeof hook === "function") {
        hook(Object.freeze(this.#safeClone(payload)));
      }
    }
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, Object.freeze(this.#safeClone(payload)));
    }
  }

  #groupCount(items, selector) {
    return Object.freeze(
      items.reduce((acc, item) => {
        const key = selector(item) || "unknown";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})
    );
  }

  #nextVersion(version) {
    const parts = String(version || "1.0.0").split(".").map((part) => Number(part));
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] : 0;

    return `${major}.${minor}.${patch + 1}`;
  }

  #createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #safeClone(value) {
    return JSON.parse(JSON.stringify(value ?? {}));
  }

  #assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${name} must be an object`);
    }
  }

  #requireString(value, name) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`${name} must be a non-empty string`);
    }

    return value.trim();
  }

  #requireAllowed(value, allowedValues, name) {
    if (!allowedValues.includes(value)) {
      throw new Error(`${name} must be one of: ${allowedValues.join(", ")}`);
    }
  }
}