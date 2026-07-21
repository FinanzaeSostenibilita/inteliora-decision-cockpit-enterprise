// src/components/enterprise/scoring/core/ScoringEngineRootCauseEngine.js

export class ScoringEngineRootCauseEngine {
  constructor({
    incidentEngine,
    alertingEngine,
    monitoringEngine,
    telemetryEngine,
    loggingEngine,
    executionGraphEngine,
    dependencyGraphEngine,
    lineageEngine,
    pipelineEngine,
    configurationManager,
    providerManager,
    adapterManager,
    connectorManager,
    normalizationEngine,
    metadataEngine,
    queryEngine,
    searchEngine,
    indexingEngine,
    optimizationEngine,
    historyEngine,
    auditEngine,
    governanceEngine,
    complianceEngine,
    notificationEngine,
    reportingEngine,
    dashboardEngine,
    clock = () => new Date()
  } = {}) {
    this.incidentEngine = incidentEngine;
    this.alertingEngine = alertingEngine;
    this.monitoringEngine = monitoringEngine;
    this.telemetryEngine = telemetryEngine;
    this.loggingEngine = loggingEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.lineageEngine = lineageEngine;
    this.pipelineEngine = pipelineEngine;
    this.configurationManager = configurationManager;
    this.providerManager = providerManager;
    this.adapterManager = adapterManager;
    this.connectorManager = connectorManager;
    this.normalizationEngine = normalizationEngine;
    this.metadataEngine = metadataEngine;
    this.queryEngine = queryEngine;
    this.searchEngine = searchEngine;
    this.indexingEngine = indexingEngine;
    this.optimizationEngine = optimizationEngine;
    this.historyEngine = historyEngine;
    this.auditEngine = auditEngine;
    this.governanceEngine = governanceEngine;
    this.complianceEngine = complianceEngine;
    this.notificationEngine = notificationEngine;
    this.reportingEngine = reportingEngine;
    this.dashboardEngine = dashboardEngine;
    this.clock = clock;

    this.rootCauseDefinitions = new Map();
    this.rootCauseTemplates = new Map();
    this.rootCauseInstances = new Map();
    this.knownCauses = new Map();
    this.knownSolutions = new Map();
    this.hypotheses = new Map();
    this.evidenceStore = new Map();
    this.causalGraphs = new Map();
    this.lifecycleState = new Map();
    this.extensions = new Map();

    Object.seal(this);
  }

  registerDefinition(definition) {
    const normalized = this.#validateDefinition(definition);
    this.rootCauseDefinitions.set(normalized.id, Object.freeze(normalized));
    this.#audit("ROOT_CAUSE_DEFINITION_REGISTERED", normalized);
    return normalized;
  }

  registerTemplate(template) {
    const normalized = this.#validateTemplate(template);
    this.rootCauseTemplates.set(normalized.id, Object.freeze(normalized));
    this.#audit("ROOT_CAUSE_TEMPLATE_REGISTERED", normalized);
    return normalized;
  }

  registerKnownCause(cause) {
    const normalized = this.#validateKnownCause(cause);
    this.knownCauses.set(normalized.id, Object.freeze(normalized));
    return normalized;
  }

  registerKnownSolution(solution) {
    const normalized = this.#validateKnownSolution(solution);
    this.knownSolutions.set(normalized.id, Object.freeze(normalized));
    return normalized;
  }

  registerExtension(name, extension) {
    if (!name || typeof name !== "string") {
      throw new Error("Extension name must be a non-empty string.");
    }

    if (!extension || typeof extension.execute !== "function") {
      throw new Error("Root Cause extension must expose an execute(context) function.");
    }

    this.extensions.set(name, extension);
    return { name, registeredAt: this.#now() };
  }

  async analyze(input = {}) {
    const context = this.#createAnalysisContext(input);

    const evidence = await this.#collectEvidence(context);
    const validatedEvidence = this.#validateEvidence(evidence);
    const scoredEvidence = this.#scoreEvidence(validatedEvidence);

    const timeline = this.#reconstructTimeline(scoredEvidence);
    const correlations = this.#correlateEvents(scoredEvidence, context);
    const causalGraph = this.#buildCausalGraph(scoredEvidence, correlations, timeline);
    const candidates = this.#identifyCandidates(scoredEvidence, causalGraph, context);
    const hypotheses = this.#generateHypotheses(candidates, scoredEvidence, context);
    const validatedHypotheses = this.#validateHypotheses(hypotheses, scoredEvidence, causalGraph);
    const recommendations = this.#buildRecommendations(validatedHypotheses, context);

    const result = this.#createRootCauseInstance({
      context,
      evidence: scoredEvidence,
      timeline,
      correlations,
      causalGraph,
      candidates,
      hypotheses: validatedHypotheses,
      recommendations
    });

    await this.#integrate(result);

    return result;
  }

  getInstance(instanceId) {
    return this.rootCauseInstances.get(instanceId) || null;
  }

  listInstances(filter = {}) {
    return Array.from(this.rootCauseInstances.values()).filter(instance => {
      if (filter.status && instance.status !== filter.status) return false;
      if (filter.incidentId && instance.links.incidentId !== filter.incidentId) return false;
      if (filter.alertId && instance.links.alertId !== filter.alertId) return false;
      if (filter.severity && instance.severity !== filter.severity) return false;
      return true;
    });
  }

  transitionLifecycle(instanceId, nextState, metadata = {}) {
    const instance = this.rootCauseInstances.get(instanceId);

    if (!instance) {
      throw new Error(`Root cause instance not found: ${instanceId}`);
    }

    const allowed = this.#allowedTransitions(instance.status);

    if (!allowed.includes(nextState)) {
      throw new Error(`Invalid lifecycle transition from ${instance.status} to ${nextState}.`);
    }

    const updated = Object.freeze({
      ...instance,
      status: nextState,
      lifecycle: [
        ...instance.lifecycle,
        {
          from: instance.status,
          to: nextState,
          metadata,
          at: this.#now()
        }
      ],
      updatedAt: this.#now()
    });

    this.rootCauseInstances.set(instanceId, updated);
    this.lifecycleState.set(instanceId, nextState);
    this.#audit("ROOT_CAUSE_LIFECYCLE_TRANSITION", updated);

    return updated;
  }

  async executeExtension(name, context) {
    const extension = this.extensions.get(name);

    if (!extension) {
      throw new Error(`Root Cause extension not registered: ${name}`);
    }

    return extension.execute(Object.freeze({ ...context, executedAt: this.#now() }));
  }

  #createAnalysisContext(input) {
    const id = input.id || this.#id("rca");

    return Object.freeze({
      id,
      incidentId: input.incidentId || null,
      alertId: input.alertId || null,
      scoringEngineId: input.scoringEngineId || null,
      tenantId: input.tenantId || "default",
      domain: input.domain || "technical",
      severity: input.severity || "medium",
      scope: Object.freeze(input.scope || {}),
      signals: Object.freeze(input.signals || {}),
      requestedBy: input.requestedBy || "system",
      startedAt: this.#now()
    });
  }

  async #collectEvidence(context) {
    const collectors = [
      ["incident", this.incidentEngine, "getIncident", context.incidentId],
      ["alert", this.alertingEngine, "getAlert", context.alertId],
      ["monitoring", this.monitoringEngine, "snapshot", context],
      ["telemetry", this.telemetryEngine, "snapshot", context],
      ["logging", this.loggingEngine, "query", context],
      ["executionGraph", this.executionGraphEngine, "analyze", context],
      ["dependencyGraph", this.dependencyGraphEngine, "analyze", context],
      ["lineage", this.lineageEngine, "trace", context],
      ["pipeline", this.pipelineEngine, "inspect", context],
      ["configuration", this.configurationManager, "resolve", context],
      ["provider", this.providerManager, "diagnose", context],
      ["adapter", this.adapterManager, "diagnose", context],
      ["connector", this.connectorManager, "diagnose", context],
      ["normalization", this.normalizationEngine, "diagnose", context],
      ["metadata", this.metadataEngine, "inspect", context],
      ["query", this.queryEngine, "diagnose", context],
      ["search", this.searchEngine, "diagnose", context],
      ["index", this.indexingEngine, "diagnose", context],
      ["optimization", this.optimizationEngine, "diagnose", context]
    ];

    const evidence = [];

    for (const [source, engine, method, payload] of collectors) {
      if (!engine || typeof engine[method] !== "function") continue;

      try {
        const value = await engine[method](payload);
        evidence.push(this.#evidence(source, value, 1));
      } catch (error) {
        evidence.push(this.#evidence(source, { error: error.message }, 0.4));
      }
    }

    if (Object.keys(context.signals).length > 0) {
      evidence.push(this.#evidence("inputSignals", context.signals, 0.9));
    }

    return evidence;
  }

  #validateEvidence(evidence) {
    return evidence.filter(item => item && item.source && item.collectedAt);
  }

  #scoreEvidence(evidence) {
    return evidence.map(item => {
      const completeness = item.payload ? 1 : 0.25;
      const reliability = item.reliability;
      const freshness = this.#freshnessScore(item.collectedAt);
      const score = Number(((completeness + reliability + freshness) / 3).toFixed(4));

      const enriched = Object.freeze({
        ...item,
        validation: Object.freeze({
          completeness,
          reliability,
          freshness,
          score,
          valid: score >= 0.35
        })
      });

      this.evidenceStore.set(enriched.id, enriched);
      return enriched;
    });
  }

  #reconstructTimeline(evidence) {
    return evidence
      .map(item => ({
        evidenceId: item.id,
        source: item.source,
        timestamp: item.collectedAt,
        weight: item.validation.score
      }))
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  #correlateEvents(evidence, context) {
    const groups = {
      technical: [],
      business: [],
      dependency: [],
      failure: [],
      configuration: [],
      performance: []
    };

    for (const item of evidence) {
      const source = item.source.toLowerCase();

      if (source.includes("dependency")) groups.dependency.push(item.id);
      if (source.includes("configuration")) groups.configuration.push(item.id);
      if (source.includes("optimization") || source.includes("monitoring") || source.includes("telemetry")) groups.performance.push(item.id);
      if (item.payload?.error) groups.failure.push(item.id);
      if (context.domain !== "technical") groups.business.push(item.id);
      groups.technical.push(item.id);
    }

    return Object.freeze(groups);
  }

  #buildCausalGraph(evidence, correlations, timeline) {
    const nodes = evidence.map(item => ({
      id: item.id,
      type: "evidence",
      source: item.source,
      score: item.validation.score
    }));

    const edges = [];

    for (let i = 1; i < timeline.length; i += 1) {
      edges.push({
        from: timeline[i - 1].evidenceId,
        to: timeline[i].evidenceId,
        type: "temporal_precedence",
        weight: Number(((timeline[i - 1].weight + timeline[i].weight) / 2).toFixed(4))
      });
    }

    for (const [type, ids] of Object.entries(correlations)) {
      for (let i = 1; i < ids.length; i += 1) {
        edges.push({
          from: ids[i - 1],
          to: ids[i],
          type: `${type}_correlation`,
          weight: 0.75
        });
      }
    }

    const graph = Object.freeze({
      id: this.#id("causal_graph"),
      nodes: Object.freeze(nodes),
      edges: Object.freeze(edges),
      createdAt: this.#now()
    });

    this.causalGraphs.set(graph.id, graph);
    return graph;
  }

  #identifyCandidates(evidence, causalGraph, context) {
    const known = Array.from(this.knownCauses.values());

    const candidates = known.map(cause => {
      const matchedEvidence = evidence.filter(item =>
        cause.signatures.some(signature =>
          JSON.stringify(item.payload || {}).toLowerCase().includes(signature.toLowerCase()) ||
          item.source.toLowerCase().includes(signature.toLowerCase())
        )
      );

      const evidenceScore = matchedEvidence.reduce((sum, item) => sum + item.validation.score, 0);
      const probability = matchedEvidence.length
        ? Math.min(0.99, evidenceScore / Math.max(1, cause.signatures.length))
        : 0.05;

      return Object.freeze({
        id: this.#id("candidate"),
        causeId: cause.id,
        title: cause.title,
        category: cause.category,
        domain: cause.domain || context.domain,
        matchedEvidenceIds: matchedEvidence.map(item => item.id),
        probability: Number(probability.toFixed(4)),
        confidence: Number((probability * 0.9).toFixed(4))
      });
    });

    if (candidates.length === 0) {
      candidates.push(Object.freeze({
        id: this.#id("candidate"),
        causeId: "emergent-unknown-cause",
        title: "Emergent Unknown Cause",
        category: "unknown",
        domain: context.domain,
        matchedEvidenceIds: evidence.map(item => item.id),
        probability: 0.5,
        confidence: 0.45
      }));
    }

    return candidates.sort((a, b) => b.probability - a.probability);
  }

  #generateHypotheses(candidates, evidence, context) {
    return candidates.map(candidate => {
      const hypothesis = Object.freeze({
        id: this.#id("hypothesis"),
        contextId: context.id,
        candidateId: candidate.id,
        statement: `${candidate.title} may be the primary root cause.`,
        evidenceIds: candidate.matchedEvidenceIds,
        probability: candidate.probability,
        confidence: candidate.confidence,
        status: "generated",
        createdAt: this.#now()
      });

      this.hypotheses.set(hypothesis.id, hypothesis);
      return hypothesis;
    });
  }

  #validateHypotheses(hypotheses, evidence, causalGraph) {
    return hypotheses.map(hypothesis => {
      const evidenceWeight = hypothesis.evidenceIds
        .map(id => evidence.find(item => item.id === id))
        .filter(Boolean)
        .reduce((sum, item) => sum + item.validation.score, 0);

      const graphSupport = causalGraph.edges.some(edge =>
        hypothesis.evidenceIds.includes(edge.from) || hypothesis.evidenceIds.includes(edge.to)
      ) ? 0.15 : 0;

      const confidence = Math.min(0.99, hypothesis.confidence + evidenceWeight * 0.05 + graphSupport);

      return Object.freeze({
        ...hypothesis,
        confidence: Number(confidence.toFixed(4)),
        status: confidence >= 0.65 ? "validated" : "weakly_supported",
        validatedAt: this.#now()
      });
    });
  }

  #buildRecommendations(hypotheses, context) {
    return hypotheses.map(hypothesis => {
      const solution = Array.from(this.knownSolutions.values())
        .find(item => item.causeId === hypothesis.candidateId || item.domain === context.domain);

      return Object.freeze({
        id: this.#id("recommendation"),
        hypothesisId: hypothesis.id,
        type: hypothesis.status === "validated" ? "corrective_action" : "preventive_action",
        priority: hypothesis.confidence >= 0.8 ? "high" : "medium",
        action: solution?.action || "Perform targeted remediation on the validated causal path.",
        expectedOutcome: solution?.expectedOutcome || "Reduce recurrence probability and restore scoring engine stability.",
        createdAt: this.#now()
      });
    });
  }

  #createRootCauseInstance(payload) {
    const instance = Object.freeze({
      id: payload.context.id,
      type: "root_cause_analysis",
      status: "completed",
      severity: payload.context.severity,
      domain: payload.context.domain,
      tenantId: payload.context.tenantId,
      links: Object.freeze({
        incidentId: payload.context.incidentId,
        alertId: payload.context.alertId,
        scoringEngineId: payload.context.scoringEngineId
      }),
      evidence: Object.freeze(payload.evidence),
      timeline: Object.freeze(payload.timeline),
      correlations: payload.correlations,
      causalGraph: payload.causalGraph,
      candidates: Object.freeze(payload.candidates),
      hypotheses: Object.freeze(payload.hypotheses),
      recommendations: Object.freeze(payload.recommendations),
      readiness: Object.freeze({
        knowledgeBase: true,
        postmortem: true,
        impactAnalysis: true,
        serviceImpact: true,
        businessImpact: true,
        aiRca: true,
        mlDiscovery: true,
        predictiveRca: true,
        autonomousRca: true,
        selfHealing: true,
        creditRca: true,
        esgRca: true,
        riskRca: true,
        supplierRca: true,
        customerRca: true
      }),
      lifecycle: Object.freeze([
        {
          from: null,
          to: "completed",
          at: this.#now()
        }
      ]),
      createdAt: this.#now(),
      updatedAt: this.#now()
    });

    this.rootCauseInstances.set(instance.id, instance);
    this.lifecycleState.set(instance.id, instance.status);

    return instance;
  }

  async #integrate(instance) {
    await this.#safeCall(this.historyEngine, "record", instance);
    await this.#safeCall(this.auditEngine, "record", {
      type: "ROOT_CAUSE_ANALYSIS_COMPLETED",
      payload: instance
    });
    await this.#safeCall(this.governanceEngine, "evaluate", instance);
    await this.#safeCall(this.complianceEngine, "evaluate", instance);
    await this.#safeCall(this.reportingEngine, "publish", instance);
    await this.#safeCall(this.dashboardEngine, "publish", instance);
    await this.#safeCall(this.notificationEngine, "notify", {
      type: "root_cause_completed",
      severity: instance.severity,
      instanceId: instance.id
    });
  }

  async #safeCall(engine, method, payload) {
    if (!engine || typeof engine[method] !== "function") return null;
    return engine[method](payload);
  }

  #validateDefinition(definition) {
    if (!definition || !definition.id || !definition.name) {
      throw new Error("Root cause definition requires id and name.");
    }

    return {
      id: definition.id,
      name: definition.name,
      description: definition.description || "",
      domain: definition.domain || "technical",
      version: definition.version || "1.0.0",
      enabled: definition.enabled !== false,
      createdAt: definition.createdAt || this.#now()
    };
  }

  #validateTemplate(template) {
    if (!template || !template.id || !template.name || !Array.isArray(template.sections)) {
      throw new Error("Root cause template requires id, name and sections array.");
    }

    return {
      id: template.id,
      name: template.name,
      sections: template.sections,
      domain: template.domain || "technical",
      version: template.version || "1.0.0",
      createdAt: template.createdAt || this.#now()
    };
  }

  #validateKnownCause(cause) {
    if (!cause || !cause.id || !cause.title || !Array.isArray(cause.signatures)) {
      throw new Error("Known cause requires id, title and signatures array.");
    }

    return {
      id: cause.id,
      title: cause.title,
      category: cause.category || "generic",
      domain: cause.domain || "technical",
      signatures: cause.signatures,
      severity: cause.severity || "medium",
      createdAt: cause.createdAt || this.#now()
    };
  }

  #validateKnownSolution(solution) {
    if (!solution || !solution.id || !solution.action) {
      throw new Error("Known solution requires id and action.");
    }

    return {
      id: solution.id,
      causeId: solution.causeId || null,
      domain: solution.domain || "technical",
      action: solution.action,
      expectedOutcome: solution.expectedOutcome || "",
      createdAt: solution.createdAt || this.#now()
    };
  }

  #evidence(source, payload, reliability) {
    return Object.freeze({
      id: this.#id("evidence"),
      source,
      payload,
      reliability,
      collectedAt: this.#now()
    });
  }

  #freshnessScore(timestamp) {
    const ageMs = Math.max(0, new Date(this.#now()) - new Date(timestamp));
    const minute = 60 * 1000;
    if (ageMs <= minute) return 1;
    if (ageMs <= 15 * minute) return 0.9;
    if (ageMs <= 60 * minute) return 0.75;
    return 0.5;
  }

  #allowedTransitions(state) {
    const transitions = {
      completed: ["reviewed", "reopened", "archived"],
      reviewed: ["approved", "reopened", "archived"],
      approved: ["archived", "reopened"],
      reopened: ["completed", "archived"],
      archived: []
    };

    return transitions[state] || [];
  }

  #audit(type, payload) {
    if (this.auditEngine && typeof this.auditEngine.record === "function") {
      this.auditEngine.record({
        type,
        payload,
        at: this.#now()
      });
    }
  }

  #id(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return this.clock().toISOString();
  }
}

export default ScoringEngineRootCauseEngine;