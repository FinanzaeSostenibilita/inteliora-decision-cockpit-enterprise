/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceLineageEngine.js
 */

export class DataSourceLineageEngine {
  constructor({
    executionGraphEngine = null,
    dependencyGraphEngine = null,
    pipelineEngine = null,
    auditProvider = null,
    telemetryProvider = null,
    eventBus = null,
    plugins = [],
    clock = () => new Date()
  } = {}) {
    this.executionGraphEngine = executionGraphEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.pipelineEngine = pipelineEngine;
    this.auditProvider = auditProvider;
    this.telemetryProvider = telemetryProvider;
    this.eventBus = eventBus;
    this.clock = clock;

    this.plugins = new Map();
    this.lineageRecords = new Map();
    this.lineageVersions = new Map();
    this.sourceTargetMappings = new Map();
    this.executionLineage = new Map();
    this.metrics = this.#createMetrics();

    plugins.forEach(plugin => this.registerPlugin(plugin));
  }

  registerPlugin(plugin) {
    if (!plugin || !plugin.name) {
      throw new Error("Invalid lineage plugin: missing name.");
    }

    this.plugins.set(plugin.name, plugin);
    return this;
  }

  createLineage(lineageDefinition, executionContext = {}) {
    const context = this.#freezeContext(executionContext);
    const lineage = this.#normalizeLineage(lineageDefinition, context);

    this.#validateLineage(lineage);
    this.#applyPlugins("beforeCreate", lineage, context);

    const immutableLineage = Object.freeze({
      ...lineage,
      createdAt: this.clock().toISOString(),
      updatedAt: this.clock().toISOString()
    });

    this.lineageRecords.set(immutableLineage.id, immutableLineage);
    this.#registerVersion(immutableLineage);
    this.#registerMappings(immutableLineage);
    this.#registerExecutionLineage(immutableLineage, context);

    this.#audit("LINEAGE_CREATED", immutableLineage, context);
    this.#emit("datasource.lineage.created", immutableLineage);
    this.#track("lineage.created", immutableLineage);

    this.metrics.totalLineageRecords += 1;

    this.#applyPlugins("afterCreate", immutableLineage, context);

    return immutableLineage;
  }

  getLineage(lineageId) {
    return this.lineageRecords.get(lineageId) || null;
  }

  getLineageGraph(lineageId) {
    const lineage = this.#requireLineage(lineageId);

    return Object.freeze({
      lineageId,
      nodes: Object.freeze(this.#buildGraphNodes(lineage)),
      edges: Object.freeze(this.#buildGraphEdges(lineage)),
      generatedAt: this.clock().toISOString()
    });
  }

  getColumnLineage(lineageId, columnName) {
    const lineage = this.#requireLineage(lineageId);

    return Object.freeze(
      lineage.columns.filter(column => column.name === columnName)
    );
  }

  getFieldLineage(lineageId, fieldName) {
    const lineage = this.#requireLineage(lineageId);

    return Object.freeze(
      lineage.fields.filter(field => field.name === fieldName)
    );
  }

  getDatasetLineage(datasetId) {
    return Object.freeze(
      [...this.lineageRecords.values()].filter(lineage =>
        lineage.datasets.some(dataset => dataset.id === datasetId)
      )
    );
  }

  getPipelineLineage(pipelineId) {
    return Object.freeze(
      [...this.lineageRecords.values()].filter(
        lineage => lineage.pipeline?.id === pipelineId
      )
    );
  }

  getExecutionLineage(executionId) {
    return Object.freeze(this.executionLineage.get(executionId) || []);
  }

  getVersionLineage(lineageId) {
    return Object.freeze(this.lineageVersions.get(lineageId) || []);
  }

  traceDependencies(lineageId) {
    const lineage = this.#requireLineage(lineageId);

    const dependencies = lineage.dependencies.map(dependency => ({
      from: dependency.from,
      to: dependency.to,
      type: dependency.type,
      strength: dependency.strength || "normal"
    }));

    if (this.dependencyGraphEngine?.trace) {
      return Object.freeze({
        lineageId,
        dependencies,
        externalTrace: this.dependencyGraphEngine.trace(lineageId)
      });
    }

    return Object.freeze({ lineageId, dependencies });
  }

  analyzeImpact(sourceId) {
    const impacted = [];

    for (const lineage of this.lineageRecords.values()) {
      const hasSource = lineage.sources.some(source => source.id === sourceId);
      const hasMapping = lineage.mappings.some(mapping => mapping.source === sourceId);

      if (hasSource || hasMapping) {
        impacted.push({
          lineageId: lineage.id,
          targets: lineage.targets,
          datasets: lineage.datasets,
          pipeline: lineage.pipeline,
          severity: this.#calculateImpactSeverity(lineage)
        });
      }
    }

    this.metrics.totalImpactAnalyses += 1;

    return Object.freeze({
      sourceId,
      impacted: Object.freeze(impacted),
      analyzedAt: this.clock().toISOString()
    });
  }

  analyzeRootCause(targetId) {
    const causes = [];

    for (const lineage of this.lineageRecords.values()) {
      const targetMatched = lineage.targets.some(target => target.id === targetId);

      if (targetMatched) {
        causes.push({
          lineageId: lineage.id,
          sources: lineage.sources,
          transformations: lineage.transformations,
          dependencies: lineage.dependencies,
          execution: lineage.execution
        });
      }
    }

    this.metrics.totalRootCauseAnalyses += 1;

    return Object.freeze({
      targetId,
      possibleCauses: Object.freeze(causes),
      analyzedAt: this.clock().toISOString()
    });
  }

  validateLineage(lineageId) {
    const lineage = this.#requireLineage(lineageId);
    const errors = [];

    if (!lineage.sources.length) errors.push("Lineage must contain at least one source.");
    if (!lineage.targets.length) errors.push("Lineage must contain at least one target.");

    for (const mapping of lineage.mappings) {
      if (!mapping.source || !mapping.target) {
        errors.push("Invalid source-to-target mapping.");
      }
    }

    const result = Object.freeze({
      lineageId,
      valid: errors.length === 0,
      errors: Object.freeze(errors),
      validatedAt: this.clock().toISOString()
    });

    this.#emit("datasource.lineage.validated", result);
    return result;
  }

  buildVisualizationModel(lineageId) {
    const graph = this.getLineageGraph(lineageId);

    return Object.freeze({
      id: lineageId,
      type: "lineage-visualization-model",
      nodes: graph.nodes.map(node => ({
        id: node.id,
        label: node.label,
        category: node.category,
        metadata: node.metadata
      })),
      edges: graph.edges.map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.type,
        metadata: edge.metadata
      })),
      layoutHints: Object.freeze({
        direction: "left-to-right",
        grouping: "dataset-pipeline-target",
        supportsExpansion: true,
        supportsTemporalView: true,
        supportsImpactOverlay: true
      }),
      generatedAt: graph.generatedAt
    });
  }

  propagateLineage(lineageId, propagationRules = []) {
    const lineage = this.#requireLineage(lineageId);

    const propagated = propagationRules.map(rule => ({
      ruleId: rule.id,
      lineageId,
      from: rule.from,
      to: rule.to,
      strategy: rule.strategy || "direct",
      appliedAt: this.clock().toISOString()
    }));

    this.#emit("datasource.lineage.propagated", { lineageId, propagated });

    return Object.freeze(propagated);
  }

  getMetrics() {
    return Object.freeze({ ...this.metrics });
  }

  #normalizeLineage(definition, context) {
    if (!definition || typeof definition !== "object") {
      throw new Error("Lineage definition must be an object.");
    }

    const id = definition.id || this.#createId("lineage");

    return {
      id,
      name: definition.name || id,
      description: definition.description || "",
      sources: Object.freeze(definition.sources || []),
      targets: Object.freeze(definition.targets || []),
      datasets: Object.freeze(definition.datasets || []),
      columns: Object.freeze(definition.columns || []),
      fields: Object.freeze(definition.fields || []),
      pipeline: definition.pipeline || null,
      transformations: Object.freeze(definition.transformations || []),
      mappings: Object.freeze(definition.mappings || []),
      dependencies: Object.freeze(definition.dependencies || []),
      execution: Object.freeze({
        executionId: context.executionId || definition.execution?.executionId || null,
        runId: context.runId || definition.execution?.runId || null,
        status: definition.execution?.status || "registered"
      }),
      metadata: Object.freeze(definition.metadata || {}),
      temporal: Object.freeze({
        validFrom: definition.temporal?.validFrom || this.clock().toISOString(),
        validTo: definition.temporal?.validTo || null
      }),
      version: definition.version || 1
    };
  }

  #validateLineage(lineage) {
    if (!lineage.id) {
      throw new Error("Lineage id is required.");
    }

    if (!Array.isArray(lineage.sources)) {
      throw new Error("Lineage sources must be an array.");
    }

    if (!Array.isArray(lineage.targets)) {
      throw new Error("Lineage targets must be an array.");
    }

    if (!Array.isArray(lineage.mappings)) {
      throw new Error("Lineage mappings must be an array.");
    }
  }

  #registerVersion(lineage) {
    const versions = this.lineageVersions.get(lineage.id) || [];
    versions.push(lineage);
    this.lineageVersions.set(lineage.id, Object.freeze(versions));
  }

  #registerMappings(lineage) {
    for (const mapping of lineage.mappings) {
      const key = `${mapping.source}->${mapping.target}`;
      this.sourceTargetMappings.set(key, Object.freeze({
        lineageId: lineage.id,
        ...mapping
      }));
    }
  }

  #registerExecutionLineage(lineage, context) {
    const executionId = lineage.execution.executionId || context.executionId;

    if (!executionId) return;

    const records = this.executionLineage.get(executionId) || [];
    records.push(lineage);
    this.executionLineage.set(executionId, Object.freeze(records));
  }

  #buildGraphNodes(lineage) {
    const nodes = [];

    lineage.sources.forEach(source => {
      nodes.push({
        id: source.id,
        label: source.name || source.id,
        category: "source",
        metadata: source.metadata || {}
      });
    });

    lineage.datasets.forEach(dataset => {
      nodes.push({
        id: dataset.id,
        label: dataset.name || dataset.id,
        category: "dataset",
        metadata: dataset.metadata || {}
      });
    });

    lineage.targets.forEach(target => {
      nodes.push({
        id: target.id,
        label: target.name || target.id,
        category: "target",
        metadata: target.metadata || {}
      });
    });

    lineage.transformations.forEach(transformation => {
      nodes.push({
        id: transformation.id,
        label: transformation.name || transformation.id,
        category: "transformation",
        metadata: transformation.metadata || {}
      });
    });

    return nodes;
  }

  #buildGraphEdges(lineage) {
    return lineage.mappings.map((mapping, index) => ({
      id: mapping.id || `edge-${lineage.id}-${index}`,
      source: mapping.source,
      target: mapping.target,
      type: mapping.type || "mapping",
      metadata: mapping.metadata || {}
    }));
  }

  #calculateImpactSeverity(lineage) {
    const targetCount = lineage.targets.length;
    const dependencyCount = lineage.dependencies.length;
    const transformationCount = lineage.transformations.length;

    const score = targetCount * 2 + dependencyCount + transformationCount;

    if (score >= 10) return "critical";
    if (score >= 5) return "high";
    if (score >= 2) return "medium";
    return "low";
  }

  #applyPlugins(hook, lineage, context) {
    for (const plugin of this.plugins.values()) {
      if (typeof plugin[hook] === "function") {
        plugin[hook](lineage, context);
      }
    }
  }

  #audit(action, payload, context) {
    if (this.auditProvider?.record) {
      this.auditProvider.record({
        action,
        payload,
        context,
        timestamp: this.clock().toISOString()
      });
    }
  }

  #track(metric, payload) {
    if (this.telemetryProvider?.track) {
      this.telemetryProvider.track(metric, {
        lineageId: payload.id,
        timestamp: this.clock().toISOString()
      });
    }
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }
  }

  #requireLineage(lineageId) {
    const lineage = this.lineageRecords.get(lineageId);

    if (!lineage) {
      throw new Error(`Lineage not found: ${lineageId}`);
    }

    return lineage;
  }

  #freezeContext(context) {
    return Object.freeze({ ...(context || {}) });
  }

  #createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #createMetrics() {
    return {
      totalLineageRecords: 0,
      totalImpactAnalyses: 0,
      totalRootCauseAnalyses: 0
    };
  }
}

export default DataSourceLineageEngine;