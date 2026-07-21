// src/components/enterprise/scoring/core/ScoringEngineGovernanceEngine.js

export default class ScoringEngineGovernanceEngine {
  constructor({
    registry,
    configurationManager,
    metadataEngine,
    lineageEngine,
    monitoringEngine,
    alertingEngine,
    incidentEngine,
    impactAnalysisEngine,
    remediationEngine,
    historyEngine,
    auditEngine,
    notificationEngine,
    dashboardEngine,
    reportEngine,
    logger
  } = {}) {
    this.registry = registry;
    this.configurationManager = configurationManager;
    this.metadataEngine = metadataEngine;
    this.lineageEngine = lineageEngine;
    this.monitoringEngine = monitoringEngine;
    this.alertingEngine = alertingEngine;
    this.incidentEngine = incidentEngine;
    this.impactAnalysisEngine = impactAnalysisEngine;
    this.remediationEngine = remediationEngine;
    this.historyEngine = historyEngine;
    this.auditEngine = auditEngine;
    this.notificationEngine = notificationEngine;
    this.dashboardEngine = dashboardEngine;
    this.reportEngine = reportEngine;
    this.logger = logger || console;

    this.governanceRegistry = new Map();
    this.policyRegistry = new Map();
    this.domainRegistry = new Map();
    this.ruleRegistry = new Map();
    this.decisionRegistry = new Map();
    this.kpiRegistry = new Map();
    this.extensionRegistry = new Map();

    this.lifecycleStates = Object.freeze({
      DRAFT: "DRAFT",
      ACTIVE: "ACTIVE",
      SUSPENDED: "SUSPENDED",
      RETIRED: "RETIRED",
      ARCHIVED: "ARCHIVED"
    });

    this.policyEffects = Object.freeze({
      ALLOW: "ALLOW",
      DENY: "DENY",
      REVIEW: "REVIEW",
      ESCALATE: "ESCALATE"
    });

    this.governanceDomains = Object.freeze([
      "DATA",
      "METADATA",
      "SCORING",
      "PIPELINE",
      "WORKFLOW",
      "DASHBOARD",
      "REPORT",
      "CATALOG",
      "QUERY",
      "SEARCH",
      "INDEX",
      "OPTIMIZATION",
      "MONITORING",
      "TELEMETRY",
      "LOGGING",
      "PROVIDER",
      "ADAPTER",
      "CONNECTOR",
      "NORMALIZATION",
      "EXECUTION",
      "DEPENDENCY",
      "CHANGE",
      "CONFIGURATION",
      "RELEASE",
      "VERSION",
      "ROLLBACK",
      "INCIDENT",
      "ALERT",
      "ROOT_CAUSE",
      "IMPACT",
      "REMEDIATION",
      "CREDIT",
      "ESG",
      "CUSTOMER",
      "SUPPLIER",
      "PORTFOLIO",
      "SECURITY",
      "COMPLIANCE",
      "AUDIT",
      "QUALITY",
      "RISK"
    ]);

    Object.freeze(this);
  }

  registerGovernanceDomain(domain) {
    this.#assertString(domain?.id, "Governance domain id is required");

    const normalized = {
      id: domain.id,
      name: domain.name || domain.id,
      description: domain.description || "",
      owner: domain.owner || "enterprise-governance",
      status: domain.status || this.lifecycleStates.ACTIVE,
      createdAt: this.#now(),
      updatedAt: this.#now(),
      metadata: Object.freeze({ ...(domain.metadata || {}) })
    };

    this.domainRegistry.set(normalized.id, Object.freeze(normalized));
    this.#emitHistory("GOVERNANCE_DOMAIN_REGISTERED", normalized);
    return normalized;
  }

  registerPolicy(policy) {
    this.#assertString(policy?.id, "Governance policy id is required");
    this.#assertString(policy?.domain, "Governance policy domain is required");

    if (!this.domainRegistry.has(policy.domain)) {
      this.registerGovernanceDomain({ id: policy.domain });
    }

    const normalized = {
      id: policy.id,
      name: policy.name || policy.id,
      domain: policy.domain,
      type: policy.type || "GENERAL",
      severity: policy.severity || "MEDIUM",
      status: policy.status || this.lifecycleStates.ACTIVE,
      effect: policy.effect || this.policyEffects.REVIEW,
      priority: Number.isFinite(policy.priority) ? policy.priority : 100,
      conditions: Array.isArray(policy.conditions) ? [...policy.conditions] : [],
      rules: Array.isArray(policy.rules) ? [...policy.rules] : [],
      approvals: Array.isArray(policy.approvals) ? [...policy.approvals] : [],
      checkpoints: Array.isArray(policy.checkpoints) ? [...policy.checkpoints] : [],
      sla: Object.freeze({ ...(policy.sla || {}) }),
      metadata: Object.freeze({ ...(policy.metadata || {}) }),
      createdAt: this.#now(),
      updatedAt: this.#now()
    };

    this.policyRegistry.set(normalized.id, Object.freeze(normalized));
    this.#emitHistory("GOVERNANCE_POLICY_REGISTERED", normalized);
    return normalized;
  }

  registerRule(rule) {
    this.#assertString(rule?.id, "Governance rule id is required");
    this.#assertString(rule?.policyId, "Governance rule policyId is required");

    if (!this.policyRegistry.has(rule.policyId)) {
      throw new Error(`Policy not found for rule: ${rule.policyId}`);
    }

    const normalized = {
      id: rule.id,
      policyId: rule.policyId,
      category: rule.category || "BUSINESS",
      description: rule.description || "",
      evaluator: rule.evaluator,
      severity: rule.severity || "MEDIUM",
      effect: rule.effect || this.policyEffects.REVIEW,
      status: rule.status || this.lifecycleStates.ACTIVE,
      metadata: Object.freeze({ ...(rule.metadata || {}) }),
      createdAt: this.#now(),
      updatedAt: this.#now()
    };

    this.ruleRegistry.set(normalized.id, Object.freeze(normalized));
    this.#emitHistory("GOVERNANCE_RULE_REGISTERED", normalized);
    return normalized;
  }

  evaluateGovernance(context = {}) {
    const evaluationId = this.#createId("gov_eval");
    const startedAt = this.#now();

    const activePolicies = [...this.policyRegistry.values()]
      .filter(policy => policy.status === this.lifecycleStates.ACTIVE)
      .sort((a, b) => a.priority - b.priority);

    const results = activePolicies.map(policy => this.#evaluatePolicy(policy, context));

    const denied = results.filter(result => result.effect === this.policyEffects.DENY);
    const escalated = results.filter(result => result.effect === this.policyEffects.ESCALATE);
    const reviews = results.filter(result => result.effect === this.policyEffects.REVIEW);

    const finalDecision =
      denied.length > 0 ? this.policyEffects.DENY :
      escalated.length > 0 ? this.policyEffects.ESCALATE :
      reviews.length > 0 ? this.policyEffects.REVIEW :
      this.policyEffects.ALLOW;

    const decision = Object.freeze({
      id: evaluationId,
      context,
      finalDecision,
      policyResults: Object.freeze(results),
      deniedPolicies: Object.freeze(denied.map(item => item.policyId)),
      escalatedPolicies: Object.freeze(escalated.map(item => item.policyId)),
      reviewPolicies: Object.freeze(reviews.map(item => item.policyId)),
      startedAt,
      completedAt: this.#now(),
      traceability: this.#buildDecisionTrace(context, results)
    });

    this.decisionRegistry.set(evaluationId, decision);
    this.#emitAudit("GOVERNANCE_EVALUATED", decision);
    this.#emitHistory("GOVERNANCE_DECISION_CREATED", decision);
    this.#updateGovernanceKPIs(decision);

    if (finalDecision !== this.policyEffects.ALLOW) {
      this.#notifyGovernanceException(decision);
    }

    return decision;
  }

  enforceGovernance(context = {}) {
    const decision = this.evaluateGovernance(context);

    if (decision.finalDecision === this.policyEffects.DENY) {
      throw new Error(`Governance enforcement denied execution: ${decision.id}`);
    }

    if (decision.finalDecision === this.policyEffects.ESCALATE) {
      this.#createGovernanceIncident(decision);
    }

    return decision;
  }

  validatePolicy(policyId, context = {}) {
    const policy = this.policyRegistry.get(policyId);

    if (!policy) {
      throw new Error(`Governance policy not found: ${policyId}`);
    }

    return this.#evaluatePolicy(policy, context);
  }

  registerExtension(extension) {
    this.#assertString(extension?.id, "Governance extension id is required");

    const normalized = {
      id: extension.id,
      name: extension.name || extension.id,
      capability: extension.capability || "ENTERPRISE_EXTENSION",
      version: extension.version || "1.0.0",
      handler: extension.handler,
      status: extension.status || this.lifecycleStates.ACTIVE,
      metadata: Object.freeze({ ...(extension.metadata || {}) }),
      createdAt: this.#now(),
      updatedAt: this.#now()
    };

    this.extensionRegistry.set(normalized.id, Object.freeze(normalized));
    this.#emitHistory("GOVERNANCE_EXTENSION_REGISTERED", normalized);
    return normalized;
  }

  getDecision(decisionId) {
    return this.decisionRegistry.get(decisionId) || null;
  }

  getPolicy(policyId) {
    return this.policyRegistry.get(policyId) || null;
  }

  getGovernanceSnapshot() {
    return Object.freeze({
      domains: Object.freeze([...this.domainRegistry.values()]),
      policies: Object.freeze([...this.policyRegistry.values()]),
      rules: Object.freeze([...this.ruleRegistry.values()]),
      decisions: Object.freeze([...this.decisionRegistry.values()]),
      kpis: Object.freeze([...this.kpiRegistry.entries()].map(([key, value]) => ({ key, value }))),
      extensions: Object.freeze([...this.extensionRegistry.values()]),
      generatedAt: this.#now()
    });
  }

  #evaluatePolicy(policy, context) {
    const rules = [...this.ruleRegistry.values()]
      .filter(rule => rule.policyId === policy.id)
      .filter(rule => rule.status === this.lifecycleStates.ACTIVE);

    const ruleResults = rules.map(rule => this.#evaluateRule(rule, context));

    const failed = ruleResults.filter(result => result.passed === false);
    const effect = failed.length > 0 ? policy.effect : this.policyEffects.ALLOW;

    return Object.freeze({
      policyId: policy.id,
      domain: policy.domain,
      type: policy.type,
      severity: policy.severity,
      effect,
      passed: failed.length === 0,
      failedRules: Object.freeze(failed.map(rule => rule.ruleId)),
      ruleResults: Object.freeze(ruleResults),
      evaluatedAt: this.#now()
    });
  }

  #evaluateRule(rule, context) {
    let passed = true;
    let details = null;

    if (typeof rule.evaluator === "function") {
      const result = rule.evaluator(context);

      if (typeof result === "boolean") {
        passed = result;
      } else if (result && typeof result === "object") {
        passed = result.passed !== false;
        details = result.details || null;
      }
    }

    return Object.freeze({
      ruleId: rule.id,
      category: rule.category,
      severity: rule.severity,
      effect: rule.effect,
      passed,
      details,
      evaluatedAt: this.#now()
    });
  }

  #buildDecisionTrace(context, results) {
    return Object.freeze({
      scoringEngineId: context.scoringEngineId || null,
      pipelineId: context.pipelineId || null,
      workflowId: context.workflowId || null,
      executionId: context.executionId || null,
      actor: context.actor || "system",
      source: context.source || "governance-engine",
      evaluatedPolicies: Object.freeze(results.map(result => result.policyId)),
      timestamp: this.#now()
    });
  }

  #updateGovernanceKPIs(decision) {
    const key = decision.finalDecision;
    const current = this.kpiRegistry.get(key) || 0;
    this.kpiRegistry.set(key, current + 1);

    if (this.monitoringEngine?.recordMetric) {
      this.monitoringEngine.recordMetric("scoring.governance.decisions", 1, {
        decision: decision.finalDecision
      });
    }
  }

  #notifyGovernanceException(decision) {
    if (this.alertingEngine?.raiseAlert) {
      this.alertingEngine.raiseAlert({
        type: "GOVERNANCE_EXCEPTION",
        severity: "HIGH",
        decisionId: decision.id,
        decision: decision.finalDecision,
        traceability: decision.traceability
      });
    }

    if (this.notificationEngine?.notify) {
      this.notificationEngine.notify({
        channel: "GOVERNANCE",
        subject: "Governance decision requires attention",
        payload: decision
      });
    }
  }

  #createGovernanceIncident(decision) {
    if (this.incidentEngine?.createIncident) {
      this.incidentEngine.createIncident({
        type: "GOVERNANCE_ESCALATION",
        severity: "HIGH",
        source: "ScoringEngineGovernanceEngine",
        decisionId: decision.id,
        payload: decision
      });
    }
  }

  #emitAudit(eventType, payload) {
    if (this.auditEngine?.record) {
      this.auditEngine.record({
        eventType,
        payload,
        timestamp: this.#now()
      });
    }
  }

  #emitHistory(eventType, payload) {
    if (this.historyEngine?.append) {
      this.historyEngine.append({
        eventType,
        payload,
        timestamp: this.#now()
      });
    }
  }

  #assertString(value, message) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(message);
    }
  }

  #createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return new Date().toISOString();
  }
}