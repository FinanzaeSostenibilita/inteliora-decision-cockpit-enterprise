export class ScoringEngineImpactAnalysisEngine {
  constructor({
    dependencyGraphEngine,
    lineageEngine,
    metadataEngine,
    catalogEngine,
    monitoringEngine,
    alertingEngine,
    incidentEngine,
    rootCauseEngine,
    configurationManager,
    historyEngine,
    auditEngine,
    governanceEngine,
    complianceEngine,
    notificationEngine,
    dashboardEngine,
    reportingEngine,
    logger = console,
    clock = () => new Date()
  } = {}) {
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.lineageEngine = lineageEngine;
    this.metadataEngine = metadataEngine;
    this.catalogEngine = catalogEngine;
    this.monitoringEngine = monitoringEngine;
    this.alertingEngine = alertingEngine;
    this.incidentEngine = incidentEngine;
    this.rootCauseEngine = rootCauseEngine;
    this.configurationManager = configurationManager;
    this.historyEngine = historyEngine;
    this.auditEngine = auditEngine;
    this.governanceEngine = governanceEngine;
    this.complianceEngine = complianceEngine;
    this.notificationEngine = notificationEngine;
    this.dashboardEngine = dashboardEngine;
    this.reportingEngine = reportingEngine;
    this.logger = logger;
    this.clock = clock;

    this._definitions = new Map();
    this._templates = new Map();
    this._instances = new Map();
    this._extensionHandlers = new Map();
    this._analysisHistory = [];
    this._mutex = Promise.resolve();

    this.impactTypes = Object.freeze([
      "service",
      "business",
      "technical",
      "operational",
      "financial",
      "credit",
      "risk",
      "esg",
      "customer",
      "supplier",
      "portfolio",
      "workflow",
      "pipeline",
      "execution",
      "dependency",
      "lineage",
      "configuration",
      "provider",
      "adapter",
      "connector",
      "normalization",
      "metadata",
      "query",
      "search",
      "index",
      "optimization",
      "monitoring",
      "telemetry",
      "logging",
      "dashboard",
      "report",
      "asset",
      "resource",
      "capacity",
      "availability",
      "performance",
      "reliability",
      "resilience"
    ]);

    this._registerDefaultTemplates();
  }

  async _runExclusive(operation) {
    const previous = this._mutex;
    let release;
    this._mutex = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }

  _now() {
    return this.clock().toISOString();
  }

  _clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  _assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${name} must be a non-null object`);
    }
  }

  _assertString(value, name) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  _normalizeId(value) {
    return String(value).trim();
  }

  _normalizeWeight(value, fallback = 1) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(Math.max(number, 0), 1);
  }

  _registerDefaultTemplates() {
    const baseTemplate = {
      id: "enterprise-default-impact-template",
      name: "Enterprise Default Impact Template",
      version: "1.0.0",
      active: true,
      scoring: {
        businessCriticalityWeight: 0.24,
        technicalCriticalityWeight: 0.2,
        severityWeight: 0.18,
        propagationWeight: 0.14,
        dependencyWeight: 0.1,
        recoveryWeight: 0.08,
        confidenceWeight: 0.06
      },
      thresholds: {
        critical: 85,
        high: 70,
        medium: 45,
        low: 20
      },
      createdAt: this._now()
    };

    this._templates.set(baseTemplate.id, Object.freeze(this._clone(baseTemplate)));
  }

  registerImpactDefinition(definition) {
    this._assertObject(definition, "definition");
    this._assertString(definition.id, "definition.id");

    const normalized = Object.freeze({
      id: this._normalizeId(definition.id),
      name: definition.name || definition.id,
      type: definition.type || "technical",
      scope: definition.scope || "enterprise",
      criticality: this._normalizeWeight(definition.criticality, 0.5),
      businessWeight: this._normalizeWeight(definition.businessWeight, 0.5),
      technicalWeight: this._normalizeWeight(definition.technicalWeight, 0.5),
      recoveryWeight: this._normalizeWeight(definition.recoveryWeight, 0.5),
      metadata: this._clone(definition.metadata || {}),
      createdAt: definition.createdAt || this._now(),
      updatedAt: this._now()
    });

    this._definitions.set(normalized.id, normalized);
    return this._clone(normalized);
  }

  registerImpactTemplate(template) {
    this._assertObject(template, "template");
    this._assertString(template.id, "template.id");

    const normalized = Object.freeze({
      id: this._normalizeId(template.id),
      name: template.name || template.id,
      version: template.version || "1.0.0",
      active: template.active !== false,
      scoring: {
        businessCriticalityWeight: this._normalizeWeight(template.scoring?.businessCriticalityWeight, 0.24),
        technicalCriticalityWeight: this._normalizeWeight(template.scoring?.technicalCriticalityWeight, 0.2),
        severityWeight: this._normalizeWeight(template.scoring?.severityWeight, 0.18),
        propagationWeight: this._normalizeWeight(template.scoring?.propagationWeight, 0.14),
        dependencyWeight: this._normalizeWeight(template.scoring?.dependencyWeight, 0.1),
        recoveryWeight: this._normalizeWeight(template.scoring?.recoveryWeight, 0.08),
        confidenceWeight: this._normalizeWeight(template.scoring?.confidenceWeight, 0.06)
      },
      thresholds: {
        critical: Number(template.thresholds?.critical ?? 85),
        high: Number(template.thresholds?.high ?? 70),
        medium: Number(template.thresholds?.medium ?? 45),
        low: Number(template.thresholds?.low ?? 20)
      },
      metadata: this._clone(template.metadata || {}),
      createdAt: template.createdAt || this._now(),
      updatedAt: this._now()
    });

    this._templates.set(normalized.id, normalized);
    return this._clone(normalized);
  }

  createImpactInstance(instance) {
    this._assertObject(instance, "instance");
    this._assertString(instance.id, "instance.id");

    const normalized = Object.freeze({
      id: this._normalizeId(instance.id),
      sourceType: instance.sourceType || "manual",
      sourceId: instance.sourceId || null,
      status: instance.status || "created",
      severity: instance.severity || "medium",
      priority: instance.priority || "normal",
      affectedEntities: Array.isArray(instance.affectedEntities) ? this._clone(instance.affectedEntities) : [],
      context: this._clone(instance.context || {}),
      createdAt: instance.createdAt || this._now(),
      updatedAt: this._now()
    });

    this._instances.set(normalized.id, normalized);
    return this._clone(normalized);
  }

  registerExtensionHandler(name, handler) {
    this._assertString(name, "name");
    if (typeof handler !== "function") {
      throw new TypeError("handler must be a function");
    }

    this._extensionHandlers.set(name, handler);
    return { name, registered: true };
  }

  async analyzeImpact(request) {
    this._assertObject(request, "request");

    return this._runExclusive(async () => {
      const analysisId = request.analysisId || `impact-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const template = this._templates.get(request.templateId || "enterprise-default-impact-template");

      if (!template) {
        throw new Error(`Impact template not found: ${request.templateId}`);
      }

      const seedEntities = this._normalizeAffectedEntities(request);
      const dependencyGraph = await this._buildDependencyGraph(seedEntities, request);
      const lineageGraph = await this._buildLineageGraph(seedEntities, request);
      const propagation = this._analyzePropagation(seedEntities, dependencyGraph, lineageGraph);
      const blastRadius = this._calculateBlastRadius(seedEntities, propagation);
      const criticalPath = this._calculateCriticalPath(seedEntities, dependencyGraph, lineageGraph);
      const affected = this._classifyAffectedEntities(seedEntities, propagation);
      const scores = this._calculateScores({
        request,
        template,
        affected,
        propagation,
        blastRadius,
        criticalPath
      });

      const recovery = this._calculateRecoveryPriorities(affected, scores);
      const readiness = this._calculateReadiness(scores, affected);
      const governance = await this._integrateGovernance(analysisId, request, scores);
      const extensions = await this._executeExtensions(request, {
        analysisId,
        affected,
        scores,
        propagation,
        blastRadius,
        criticalPath,
        recovery,
        readiness
      });

      const result = Object.freeze({
        analysisId,
        status: "completed",
        sourceType: request.sourceType || "manual",
        sourceId: request.sourceId || null,
        templateId: template.id,
        generatedAt: this._now(),
        affected,
        propagation,
        blastRadius,
        criticalPath,
        scores,
        recovery,
        readiness,
        governance,
        extensions,
        recommendations: this._buildRecommendations(scores, recovery, readiness),
        audit: {
          immutable: true,
          engine: "ScoringEngineImpactAnalysisEngine",
          version: "1.0.0"
        }
      });

      this._analysisHistory.push(result);
      await this._publishAnalysis(result, request);

      return this._clone(result);
    });
  }

  async analyzeIncidentImpact(incident) {
    this._assertObject(incident, "incident");
    return this.analyzeImpact({
      sourceType: "incident",
      sourceId: incident.id,
      severity: incident.severity,
      priority: incident.priority,
      affectedEntities: incident.affectedEntities || incident.services || [],
      context: incident
    });
  }

  async analyzeAlertImpact(alert) {
    this._assertObject(alert, "alert");
    return this.analyzeImpact({
      sourceType: "alert",
      sourceId: alert.id,
      severity: alert.severity,
      priority: alert.priority,
      affectedEntities: alert.affectedEntities || alert.targets || [],
      context: alert
    });
  }

  async analyzeRootCauseImpact(rootCause) {
    this._assertObject(rootCause, "rootCause");
    return this.analyzeImpact({
      sourceType: "root_cause",
      sourceId: rootCause.id,
      severity: rootCause.severity,
      priority: rootCause.priority,
      affectedEntities: rootCause.affectedEntities || rootCause.causes || [],
      context: rootCause
    });
  }

  _normalizeAffectedEntities(request) {
    const entities = Array.isArray(request.affectedEntities) ? request.affectedEntities : [];

    return entities.map((entity, index) => {
      if (typeof entity === "string") {
        return {
          id: entity,
          type: "unknown",
          name: entity,
          criticality: 0.5,
          confidence: 0.7,
          depth: 0,
          source: "request"
        };
      }

      this._assertObject(entity, `affectedEntities[${index}]`);

      return {
        id: this._normalizeId(entity.id || entity.name || `entity-${index}`),
        type: entity.type || "unknown",
        name: entity.name || entity.id || `entity-${index}`,
        domain: entity.domain || "enterprise",
        tenantId: entity.tenantId || null,
        businessUnit: entity.businessUnit || null,
        criticality: this._normalizeWeight(entity.criticality, 0.5),
        confidence: this._normalizeWeight(entity.confidence, 0.75),
        depth: Number(entity.depth || 0),
        metadata: this._clone(entity.metadata || {}),
        source: entity.source || "request"
      };
    });
  }

  async _buildDependencyGraph(seedEntities, request) {
    if (this.dependencyGraphEngine?.traverseDependencies) {
      return this.dependencyGraphEngine.traverseDependencies({
        entities: seedEntities,
        direction: request.dependencyDirection || "both",
        maxDepth: request.maxDepth || 5
      });
    }

    return {
      nodes: seedEntities,
      edges: []
    };
  }

  async _buildLineageGraph(seedEntities, request) {
    if (this.lineageEngine?.traceLineage) {
      return this.lineageEngine.traceLineage({
        entities: seedEntities,
        direction: request.lineageDirection || "both",
        maxDepth: request.maxDepth || 5
      });
    }

    return {
      nodes: seedEntities,
      edges: []
    };
  }

  _analyzePropagation(seedEntities, dependencyGraph, lineageGraph) {
    const nodes = new Map();

    for (const entity of seedEntities) {
      nodes.set(entity.id, { ...entity, depth: 0, propagationSource: "seed" });
    }

    for (const graph of [dependencyGraph, lineageGraph]) {
      for (const node of graph.nodes || []) {
        const id = this._normalizeId(node.id || node.name);
        const previous = nodes.get(id);
        nodes.set(id, {
          ...previous,
          ...node,
          id,
          depth: Math.min(previous?.depth ?? Number.MAX_SAFE_INTEGER, Number(node.depth ?? 1)),
          propagationSource: previous?.propagationSource || "graph"
        });
      }
    }

    const edges = [
      ...(dependencyGraph.edges || []).map(edge => ({ ...edge, graphType: "dependency" })),
      ...(lineageGraph.edges || []).map(edge => ({ ...edge, graphType: "lineage" }))
    ];

    return {
      nodes: [...nodes.values()],
      edges,
      cascadeDepth: [...nodes.values()].reduce((max, node) => Math.max(max, Number(node.depth || 0)), 0),
      propagationFactor: nodes.size === 0 ? 0 : Math.min(1, edges.length / Math.max(nodes.size, 1)),
      affectedCount: nodes.size
    };
  }

  _calculateBlastRadius(seedEntities, propagation) {
    const grouped = {};

    for (const node of propagation.nodes) {
      const type = node.type || "unknown";
      grouped[type] = grouped[type] || [];
      grouped[type].push(node);
    }

    return {
      seedCount: seedEntities.length,
      affectedCount: propagation.affectedCount,
      affectedTypes: Object.keys(grouped),
      affectedByType: grouped,
      radiusScore: Math.min(100, propagation.affectedCount * 8 + propagation.cascadeDepth * 12)
    };
  }

  _calculateCriticalPath(seedEntities, dependencyGraph, lineageGraph) {
    const edges = [...(dependencyGraph.edges || []), ...(lineageGraph.edges || [])];

    const weightedEdges = edges.map(edge => ({
      from: edge.from || edge.source,
      to: edge.to || edge.target,
      weight: Number(edge.weight ?? edge.criticality ?? 0.5),
      type: edge.type || edge.graphType || "dependency"
    }));

    weightedEdges.sort((a, b) => b.weight - a.weight);

    return {
      seedEntities: seedEntities.map(entity => entity.id),
      path: weightedEdges.slice(0, 20),
      criticalityScore: Math.min(
        100,
        weightedEdges.reduce((sum, edge) => sum + edge.weight * 10, 0)
      )
    };
  }

  _classifyAffectedEntities(seedEntities, propagation) {
    const buckets = {
      services: [],
      businessUnits: [],
      datasets: [],
      scoringModels: [],
      providers: [],
      connectors: [],
      dashboards: [],
      reports: [],
      users: [],
      tenants: [],
      apis: [],
      workflows: [],
      assets: [],
      resources: [],
      generic: []
    };

    const map = {
      service: "services",
      business_unit: "businessUnits",
      dataset: "datasets",
      scoring_model: "scoringModels",
      provider: "providers",
      connector: "connectors",
      dashboard: "dashboards",
      report: "reports",
      user: "users",
      tenant: "tenants",
      api: "apis",
      workflow: "workflows",
      asset: "assets",
      resource: "resources"
    };

    for (const node of propagation.nodes) {
      const bucket = map[node.type] || "generic";
      buckets[bucket].push(node);
    }

    return {
      seed: seedEntities,
      ...buckets
    };
  }

  _calculateScores({ request, template, affected, propagation, blastRadius, criticalPath }) {
    const severityMap = {
      informational: 10,
      low: 25,
      medium: 50,
      high: 75,
      critical: 95
    };

    const priorityMap = {
      low: 25,
      normal: 50,
      high: 75,
      urgent: 90,
      critical: 95
    };

    const affectedNodes = Object.values(affected)
      .flat()
      .filter(item => item && typeof item === "object");

    const avgCriticality = affectedNodes.length
      ? affectedNodes.reduce((sum, node) => sum + this._normalizeWeight(node.criticality, 0.5), 0) / affectedNodes.length
      : 0.5;

    const avgConfidence = affectedNodes.length
      ? affectedNodes.reduce((sum, node) => sum + this._normalizeWeight(node.confidence, 0.75), 0) / affectedNodes.length
      : 0.75;

    const businessCriticality = Math.min(100, avgCriticality * 100 + affected.businessUnits.length * 5);
    const technicalCriticality = Math.min(100, criticalPath.criticalityScore + affected.services.length * 4);
    const severity = severityMap[request.severity] ?? severityMap.medium;
    const priority = priorityMap[request.priority] ?? priorityMap.normal;
    const propagationScore = Math.min(100, propagation.propagationFactor * 100 + propagation.cascadeDepth * 8);
    const dependencyScore = Math.min(100, blastRadius.radiusScore);
    const recoveryComplexity = Math.min(100, affected.services.length * 8 + affected.connectors.length * 7 + affected.datasets.length * 6);
    const confidence = Math.round(avgConfidence * 100);

    const weighted =
      businessCriticality * template.scoring.businessCriticalityWeight +
      technicalCriticality * template.scoring.technicalCriticalityWeight +
      severity * template.scoring.severityWeight +
      propagationScore * template.scoring.propagationWeight +
      dependencyScore * template.scoring.dependencyWeight +
      recoveryComplexity * template.scoring.recoveryWeight +
      confidence * template.scoring.confidenceWeight;

    return {
      impactScore: Math.round(Math.min(100, weighted)),
      businessCriticalityScore: Math.round(businessCriticality),
      technicalCriticalityScore: Math.round(technicalCriticality),
      priorityScore: Math.round(priority),
      severityScore: Math.round(severity),
      confidenceScore: confidence,
      propagationScore: Math.round(propagationScore),
      dependencyScore: Math.round(dependencyScore),
      recoveryComplexityScore: Math.round(recoveryComplexity),
      classification: this._classifyScore(weighted, template.thresholds)
    };
  }

  _classifyScore(score, thresholds) {
    if (score >= thresholds.critical) return "critical";
    if (score >= thresholds.high) return "high";
    if (score >= thresholds.medium) return "medium";
    if (score >= thresholds.low) return "low";
    return "informational";
  }

  _calculateRecoveryPriorities(affected, scores) {
    const candidates = [
      ...affected.services,
      ...affected.apis,
      ...affected.connectors,
      ...affected.providers,
      ...affected.datasets,
      ...affected.scoringModels,
      ...affected.workflows,
      ...affected.dashboards,
      ...affected.reports
    ];

    const ordered = candidates
      .map(entity => ({
        id: entity.id,
        type: entity.type,
        name: entity.name,
        recoveryPriorityScore: Math.round(
          this._normalizeWeight(entity.criticality, 0.5) * 60 +
          scores.severityScore * 0.25 +
          scores.businessCriticalityScore * 0.15
        )
      }))
      .sort((a, b) => b.recoveryPriorityScore - a.recoveryPriorityScore);

    return {
      recoveryPriority: ordered,
      serviceRestorationPriority: ordered.filter(entity => entity.type === "service"),
      recommendedMode: scores.classification === "critical" ? "business-continuity-first" : "standard-controlled-restoration"
    };
  }

  _calculateReadiness(scores, affected) {
    const complexityPenalty = Math.min(50, affected.services.length * 3 + affected.datasets.length * 2 + affected.connectors.length * 2);
    const base = Math.max(0, 100 - scores.recoveryComplexityScore * 0.5 - complexityPenalty);

    return {
      businessContinuityReadiness: Math.round(base),
      disasterRecoveryReadiness: Math.round(Math.max(0, base - scores.dependencyScore * 0.2)),
      resilienceReadiness: Math.round(Math.max(0, base - scores.propagationScore * 0.25))
    };
  }

  async _integrateGovernance(analysisId, request, scores) {
    const payload = {
      analysisId,
      sourceType: request.sourceType || "manual",
      sourceId: request.sourceId || null,
      scores,
      generatedAt: this._now()
    };

    const result = {
      auditRecorded: false,
      historyRecorded: false,
      governanceRecorded: false,
      complianceRecorded: false
    };

    if (this.auditEngine?.record) {
      await this.auditEngine.record("impact.analysis.completed", payload);
      result.auditRecorded = true;
    }

    if (this.historyEngine?.append) {
      await this.historyEngine.append("scoring-impact-analysis", payload);
      result.historyRecorded = true;
    }

    if (this.governanceEngine?.registerImpactAnalysis) {
      await this.governanceEngine.registerImpactAnalysis(payload);
      result.governanceRecorded = true;
    }

    if (this.complianceEngine?.evaluateImpact) {
      result.compliance = await this.complianceEngine.evaluateImpact(payload);
      result.complianceRecorded = true;
    }

    return result;
  }

  async _executeExtensions(request, context) {
    const output = {};

    for (const [name, handler] of this._extensionHandlers.entries()) {
      output[name] = await handler({
        request: this._clone(request),
        context: this._clone(context),
        generatedAt: this._now()
      });
    }

    return output;
  }

  _buildRecommendations(scores, recovery, readiness) {
    const recommendations = [];

    if (scores.classification === "critical") {
      recommendations.push("Activate executive incident governance and business continuity procedures.");
    }

    if (scores.propagationScore >= 70) {
      recommendations.push("Prioritize cascade containment and dependency isolation.");
    }

    if (scores.recoveryComplexityScore >= 70) {
      recommendations.push("Execute staged restoration using service restoration priority order.");
    }

    if (readiness.disasterRecoveryReadiness < 50) {
      recommendations.push("Review disaster recovery posture for affected services and datasets.");
    }

    if (recovery.serviceRestorationPriority.length > 0) {
      recommendations.push("Restore highest-criticality services before downstream dashboards, reports, and workflows.");
    }

    return recommendations;
  }

  async _publishAnalysis(result, request) {
    if (this.notificationEngine?.notifyImpactAnalysisCompleted) {
      await this.notificationEngine.notifyImpactAnalysisCompleted(result);
    }

    if (this.dashboardEngine?.publishImpactAnalysis) {
      await this.dashboardEngine.publishImpactAnalysis(result);
    }

    if (this.reportingEngine?.publishImpactAnalysis) {
      await this.reportingEngine.publishImpactAnalysis(result);
    }

    this.logger?.info?.("Scoring impact analysis completed", {
      analysisId: result.analysisId,
      classification: result.scores.classification,
      impactScore: result.scores.impactScore,
      sourceType: request.sourceType || "manual"
    });
  }

  getImpactDefinition(id) {
    this._assertString(id, "id");
    return this._clone(this._definitions.get(id));
  }

  getImpactTemplate(id) {
    this._assertString(id, "id");
    return this._clone(this._templates.get(id));
  }

  getImpactInstance(id) {
    this._assertString(id, "id");
    return this._clone(this._instances.get(id));
  }

  listImpactDefinitions() {
    return [...this._definitions.values()].map(item => this._clone(item));
  }

  listImpactTemplates() {
    return [...this._templates.values()].map(item => this._clone(item));
  }

  listImpactInstances() {
    return [...this._instances.values()].map(item => this._clone(item));
  }

  getAnalysisHistory() {
    return this._analysisHistory.map(item => this._clone(item));
  }

  clearAnalysisHistory() {
    return this._runExclusive(async () => {
      const cleared = this._analysisHistory.length;
      this._analysisHistory = [];
      return { cleared };
    });
  }
}

export default ScoringEngineImpactAnalysisEngine;