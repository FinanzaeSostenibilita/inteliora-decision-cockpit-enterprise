// src/components/enterprise/scoring/core/ScoringEngineQueryEngine.js

export class ScoringEngineQueryEngine {
  constructor({
    registry = null,
    metadataEngine = null,
    catalogEngine = null,
    lineageEngine = null,
    dependencyGraphEngine = null,
    orchestrationEngine = null,
    pipelineEngine = null,
    telemetryEngine = null,
    monitoringEngine = null,
    auditEngine = null,
    complianceEngine = null,
    governanceEngine = null,
    cacheEngine = null,
    logger = console,
    extensions = {},
  } = {}) {
    this.registry = registry;
    this.metadataEngine = metadataEngine;
    this.catalogEngine = catalogEngine;
    this.lineageEngine = lineageEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.orchestrationEngine = orchestrationEngine;
    this.pipelineEngine = pipelineEngine;
    this.telemetryEngine = telemetryEngine;
    this.monitoringEngine = monitoringEngine;
    this.auditEngine = auditEngine;
    this.complianceEngine = complianceEngine;
    this.governanceEngine = governanceEngine;
    this.cacheEngine = cacheEngine;
    this.logger = logger;

    this.extensions = new Map(Object.entries(extensions));
    this.queries = new Map();
    this.templates = new Map();
    this.preparedQueries = new Map();
    this.metrics = new Map();
    this.executionHistory = [];

    Object.freeze(this);
  }

  registerQuery(queryId, definition = {}) {
    this.#assertString(queryId, "queryId");

    const normalized = this.#normalizeQueryDefinition(queryId, definition);
    this.#validateQueryDefinition(normalized);

    this.queries.set(queryId, Object.freeze(normalized));

    this.#audit("QUERY_REGISTERED", { queryId });
    return normalized;
  }

  unregisterQuery(queryId) {
    this.#assertString(queryId, "queryId");

    const removed = this.queries.delete(queryId);
    this.#audit("QUERY_UNREGISTERED", { queryId, removed });

    return removed;
  }

  getQuery(queryId) {
    this.#assertString(queryId, "queryId");

    const query = this.queries.get(queryId);
    if (!query) {
      throw new Error(`ScoringEngineQueryEngine: query not found: ${queryId}`);
    }

    return query;
  }

  registerTemplate(templateId, template = {}) {
    this.#assertString(templateId, "templateId");

    const normalized = Object.freeze({
      id: templateId,
      name: template.name || templateId,
      version: template.version || "1.0.0",
      parameters: template.parameters || {},
      query: template.query || {},
      metadata: template.metadata || {},
      createdAt: new Date().toISOString(),
    });

    this.templates.set(templateId, normalized);
    this.#audit("QUERY_TEMPLATE_REGISTERED", { templateId });

    return normalized;
  }

  prepareQuery(queryId, parameters = {}) {
    const query = typeof queryId === "string" ? this.getQuery(queryId) : queryId;
    const preparedId = this.#createExecutionId("prepared");

    const prepared = Object.freeze({
      id: preparedId,
      query,
      parameters: this.#bindParameters(query, parameters),
      createdAt: new Date().toISOString(),
    });

    this.preparedQueries.set(preparedId, prepared);
    this.#audit("QUERY_PREPARED", { preparedId });

    return prepared;
  }

  async execute(queryInput, options = {}) {
    const startedAt = performance.now();
    const executionId = this.#createExecutionId("query");

    const parsed = this.#parseQuery(queryInput);
    const bound = this.#bindParameters(parsed, options.parameters || {});
    const normalized = this.#normalizeQueryDefinition(parsed.id || executionId, bound);

    this.#validateQueryDefinition(normalized);
    await this.#enforceGovernance(normalized, options);
    await this.#enforceCompliance(normalized, options);

    const cacheKey = this.#buildCacheKey(normalized, options);
    const cached = await this.#readCache(cacheKey, options);

    if (cached.hit) {
      this.#collectMetrics(executionId, normalized, startedAt, "CACHE_HIT");
      return cached.value;
    }

    const optimized = this.#optimizeQuery(normalized, options);
    const plan = this.#createExecutionPlan(optimized, options);
    const context = this.#createExecutionContext(executionId, optimized, plan, options);

    const result = await this.#executePlan(plan, context);
    const projected = this.#applyProjection(result, optimized);
    const aggregated = this.#applyAggregation(projected, optimized);
    const sorted = this.#applySorting(aggregated, optimized);
    const paginated = this.#applyPagination(sorted, optimized);

    const finalResult = Object.freeze({
      executionId,
      queryId: optimized.id,
      data: paginated,
      plan,
      context,
      metrics: this.#collectMetrics(executionId, optimized, startedAt, "COMPLETED"),
      diagnostics: this.#diagnose(optimized, plan),
      lineage: await this.#resolveLineage(optimized),
      metadata: await this.#resolveMetadata(optimized),
      dependencies: await this.#resolveDependencies(optimized),
      catalog: await this.#resolveCatalog(optimized),
    });

    await this.#writeCache(cacheKey, finalResult, options);
    this.#recordExecution(finalResult);
    this.#audit("QUERY_EXECUTED", { executionId, queryId: optimized.id });

    return finalResult;
  }

  async executePrepared(preparedQueryId, options = {}) {
    this.#assertString(preparedQueryId, "preparedQueryId");

    const prepared = this.preparedQueries.get(preparedQueryId);
    if (!prepared) {
      throw new Error(`ScoringEngineQueryEngine: prepared query not found: ${preparedQueryId}`);
    }

    return this.execute(prepared.query, {
      ...options,
      parameters: prepared.parameters,
    });
  }

  compose(...queries) {
    return Object.freeze({
      id: this.#createExecutionId("composed"),
      type: "COMPOSED",
      queries: queries.map((query) => this.#parseQuery(query)),
      createdAt: new Date().toISOString(),
    });
  }

  buildQuery(builder = {}) {
    const query = {
      id: builder.id || this.#createExecutionId("dynamic"),
      type: builder.type || "DYNAMIC",
      source: builder.source,
      filters: builder.filters || [],
      sort: builder.sort || [],
      groupBy: builder.groupBy || [],
      aggregations: builder.aggregations || [],
      joins: builder.joins || [],
      projection: builder.projection || [],
      pagination: builder.pagination || null,
      semantic: builder.semantic || null,
      graph: builder.graph || null,
      hierarchy: builder.hierarchy || null,
      recursive: Boolean(builder.recursive),
      execution: builder.execution || {},
      metadata: builder.metadata || {},
    };

    this.#validateQueryDefinition(query);
    return Object.freeze(query);
  }

  invalidateCache(predicate = null) {
    if (!this.cacheEngine?.invalidate) return false;

    return this.cacheEngine.invalidate({
      namespace: "scoring-query-engine",
      predicate,
    });
  }

  registerExtension(name, extension) {
    this.#assertString(name, "name");

    if (!extension || typeof extension !== "object") {
      throw new Error("ScoringEngineQueryEngine: extension must be an object");
    }

    this.extensions.set(name, Object.freeze(extension));
    this.#audit("QUERY_EXTENSION_REGISTERED", { name });

    return extension;
  }

  getHealth() {
    return Object.freeze({
      status: "HEALTHY",
      registeredQueries: this.queries.size,
      registeredTemplates: this.templates.size,
      preparedQueries: this.preparedQueries.size,
      extensions: Array.from(this.extensions.keys()),
      executions: this.executionHistory.length,
      timestamp: new Date().toISOString(),
    });
  }

  getStatistics() {
    return Object.freeze({
      metrics: Array.from(this.metrics.entries()),
      executions: this.executionHistory.slice(-100),
      cacheEnabled: Boolean(this.cacheEngine),
      telemetryEnabled: Boolean(this.telemetryEngine),
      monitoringEnabled: Boolean(this.monitoringEngine),
    });
  }

  #parseQuery(queryInput) {
    if (typeof queryInput === "string") {
      if (this.queries.has(queryInput)) return this.getQuery(queryInput);

      return {
        id: this.#createExecutionId("inline"),
        type: "RAW",
        expression: queryInput,
      };
    }

    if (!queryInput || typeof queryInput !== "object") {
      throw new Error("ScoringEngineQueryEngine: invalid query input");
    }

    return { ...queryInput };
  }

  #normalizeQueryDefinition(queryId, definition) {
    return {
      id: queryId,
      type: definition.type || "STANDARD",
      source: definition.source || null,
      expression: definition.expression || null,
      filters: Array.isArray(definition.filters) ? definition.filters : [],
      sort: Array.isArray(definition.sort) ? definition.sort : [],
      groupBy: Array.isArray(definition.groupBy) ? definition.groupBy : [],
      aggregations: Array.isArray(definition.aggregations) ? definition.aggregations : [],
      joins: Array.isArray(definition.joins) ? definition.joins : [],
      projection: Array.isArray(definition.projection) ? definition.projection : [],
      pagination: definition.pagination || null,
      parameters: definition.parameters || {},
      execution: {
        mode: definition.execution?.mode || "LOCAL",
        strategy: definition.execution?.strategy || "AUTO",
        distributed: Boolean(definition.execution?.distributed),
        federated: Boolean(definition.execution?.federated),
        timeoutMs: definition.execution?.timeoutMs || 30000,
        retries: definition.execution?.retries || 0,
      },
      semantic: definition.semantic || null,
      graph: definition.graph || null,
      hierarchy: definition.hierarchy || null,
      recursive: Boolean(definition.recursive),
      metadataAware: definition.metadataAware !== false,
      lineageAware: definition.lineageAware !== false,
      dependencyAware: definition.dependencyAware !== false,
      catalogAware: definition.catalogAware !== false,
      governance: definition.governance || {},
      compliance: definition.compliance || {},
      metadata: definition.metadata || {},
    };
  }

  #validateQueryDefinition(query) {
    this.#assertString(query.id, "query.id");

    if (!query.source && !query.expression && !query.queries) {
      throw new Error("ScoringEngineQueryEngine: query requires source, expression, or composed queries");
    }

    if (query.pagination) {
      const { limit, offset } = query.pagination;
      if (limit !== undefined && (!Number.isInteger(limit) || limit < 0)) {
        throw new Error("ScoringEngineQueryEngine: pagination.limit must be a positive integer");
      }
      if (offset !== undefined && (!Number.isInteger(offset) || offset < 0)) {
        throw new Error("ScoringEngineQueryEngine: pagination.offset must be a positive integer");
      }
    }

    return true;
  }

  #bindParameters(query, parameters) {
    const serialized = JSON.stringify(query);
    const bound = serialized.replace(/\{\{([^}]+)}}/g, (_, key) => {
      const cleanKey = key.trim();
      if (!(cleanKey in parameters)) {
        throw new Error(`ScoringEngineQueryEngine: missing parameter: ${cleanKey}`);
      }
      return JSON.stringify(parameters[cleanKey]).slice(1, -1);
    });

    return JSON.parse(bound);
  }

  #optimizeQuery(query) {
    return {
      ...query,
      filters: this.#deduplicate(query.filters),
      sort: this.#deduplicate(query.sort),
      projection: this.#deduplicate(query.projection),
      optimizedAt: new Date().toISOString(),
    };
  }

  #createExecutionPlan(query, options) {
    const strategy = this.#resolveExecutionStrategy(query, options);

    return Object.freeze({
      id: this.#createExecutionId("plan"),
      queryId: query.id,
      strategy,
      distributed: query.execution.distributed,
      federated: query.execution.federated,
      stages: this.#createStages(query, strategy),
      timeoutMs: query.execution.timeoutMs,
      retries: query.execution.retries,
      createdAt: new Date().toISOString(),
    });
  }

  #resolveExecutionStrategy(query, options) {
    if (options.strategy) return options.strategy;
    if (query.execution.strategy !== "AUTO") return query.execution.strategy;
    if (query.execution.distributed) return "DISTRIBUTED";
    if (query.execution.federated) return "FEDERATED";
    if (query.graph) return "GRAPH";
    if (query.semantic) return "SEMANTIC";
    if (query.recursive) return "RECURSIVE";
    return "LOCAL_PIPELINE";
  }

  #createStages(query, strategy) {
    return [
      { name: "PARSE", enabled: true },
      { name: "VALIDATE", enabled: true },
      { name: "NORMALIZE", enabled: true },
      { name: "OPTIMIZE", enabled: true },
      { name: "PLAN", enabled: true },
      { name: "EXECUTE", enabled: true, strategy },
      { name: "PROJECT", enabled: query.projection.length > 0 },
      { name: "AGGREGATE", enabled: query.aggregations.length > 0 },
      { name: "SORT", enabled: query.sort.length > 0 },
      { name: "PAGINATE", enabled: Boolean(query.pagination) },
    ];
  }

  #createExecutionContext(executionId, query, plan, options) {
    return Object.freeze({
      executionId,
      tenantId: options.tenantId || "default",
      userId: options.userId || "system",
      correlationId: options.correlationId || executionId,
      queryId: query.id,
      planId: plan.id,
      timestamp: new Date().toISOString(),
      flags: Object.freeze({
        metadataAware: query.metadataAware,
        lineageAware: query.lineageAware,
        dependencyAware: query.dependencyAware,
        catalogAware: query.catalogAware,
      }),
    });
  }

  async #executePlan(plan, context) {
    if (this.pipelineEngine?.execute) {
      return this.pipelineEngine.execute(plan, context);
    }

    if (this.orchestrationEngine?.execute) {
      return this.orchestrationEngine.execute(plan, context);
    }

    return [];
  }

  #applyProjection(data, query) {
    if (!Array.isArray(data) || query.projection.length === 0) return data;

    return data.map((row) =>
      query.projection.reduce((acc, key) => {
        acc[key] = row?.[key];
        return acc;
      }, {})
    );
  }

  #applyAggregation(data, query) {
    if (!Array.isArray(data) || query.aggregations.length === 0) return data;

    return query.aggregations.reduce((acc, aggregation) => {
      const field = aggregation.field;
      const op = aggregation.operation;

      const values = data.map((row) => Number(row?.[field])).filter(Number.isFinite);

      acc[`${op}_${field}`] =
        op === "sum" ? values.reduce((a, b) => a + b, 0)
        : op === "avg" ? values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1)
        : op === "min" ? Math.min(...values)
        : op === "max" ? Math.max(...values)
        : op === "count" ? values.length
        : null;

      return acc;
    }, {});
  }

  #applySorting(data, query) {
    if (!Array.isArray(data) || query.sort.length === 0) return data;

    return [...data].sort((a, b) => {
      for (const rule of query.sort) {
        const direction = rule.direction === "desc" ? -1 : 1;
        if (a?.[rule.field] > b?.[rule.field]) return direction;
        if (a?.[rule.field] < b?.[rule.field]) return -direction;
      }
      return 0;
    });
  }

  #applyPagination(data, query) {
    if (!Array.isArray(data) || !query.pagination) return data;

    const offset = query.pagination.offset || 0;
    const limit = query.pagination.limit ?? data.length;

    return data.slice(offset, offset + limit);
  }

  async #resolveMetadata(query) {
    if (!query.metadataAware || !this.metadataEngine?.resolve) return null;
    return this.metadataEngine.resolve(query);
  }

  async #resolveLineage(query) {
    if (!query.lineageAware || !this.lineageEngine?.resolve) return null;
    return this.lineageEngine.resolve(query);
  }

  async #resolveDependencies(query) {
    if (!query.dependencyAware || !this.dependencyGraphEngine?.resolve) return null;
    return this.dependencyGraphEngine.resolve(query);
  }

  async #resolveCatalog(query) {
    if (!query.catalogAware || !this.catalogEngine?.resolve) return null;
    return this.catalogEngine.resolve(query);
  }

  async #enforceGovernance(query, options) {
    if (this.governanceEngine?.enforce) {
      return this.governanceEngine.enforce(query, options);
    }
    return true;
  }

  async #enforceCompliance(query, options) {
    if (this.complianceEngine?.validate) {
      return this.complianceEngine.validate(query, options);
    }
    return true;
  }

  async #readCache(cacheKey, options) {
    if (options.cache === false || !this.cacheEngine?.get) {
      return { hit: false, value: null };
    }

    const value = await this.cacheEngine.get(cacheKey);
    return { hit: value !== undefined && value !== null, value };
  }

  async #writeCache(cacheKey, value, options) {
    if (options.cache === false || !this.cacheEngine?.set) return false;

    return this.cacheEngine.set(cacheKey, value, {
      namespace: "scoring-query-engine",
      ttl: options.cacheTtl || 300,
    });
  }

  #buildCacheKey(query, options) {
    return [
      "scoring-query-engine",
      query.id,
      options.tenantId || "default",
      JSON.stringify(query.filters),
      JSON.stringify(query.sort),
      JSON.stringify(query.groupBy),
      JSON.stringify(query.aggregations),
      JSON.stringify(query.pagination),
      JSON.stringify(query.projection),
    ].join(":");
  }

  #collectMetrics(executionId, query, startedAt, status) {
    const completedAt = performance.now();

    const metric = Object.freeze({
      executionId,
      queryId: query.id,
      status,
      durationMs: Number((completedAt - startedAt).toFixed(3)),
      timestamp: new Date().toISOString(),
    });

    this.metrics.set(executionId, metric);

    if (this.telemetryEngine?.emit) {
      this.telemetryEngine.emit("scoring.query.execution", metric);
    }

    if (this.monitoringEngine?.record) {
      this.monitoringEngine.record(metric);
    }

    return metric;
  }

  #diagnose(query, plan) {
    return Object.freeze({
      queryId: query.id,
      planId: plan.id,
      strategy: plan.strategy,
      distributed: plan.distributed,
      federated: plan.federated,
      stageCount: plan.stages.length,
      enabledStages: plan.stages.filter((stage) => stage.enabled).length,
      health: "OK",
    });
  }

  #recordExecution(result) {
    this.executionHistory.push({
      executionId: result.executionId,
      queryId: result.queryId,
      status: result.metrics.status,
      durationMs: result.metrics.durationMs,
      timestamp: result.metrics.timestamp,
    });

    if (this.executionHistory.length > 1000) {
      this.executionHistory.shift();
    }
  }

  #audit(action, payload) {
    if (this.auditEngine?.record) {
      this.auditEngine.record({
        action,
        payload,
        component: "ScoringEngineQueryEngine",
        timestamp: new Date().toISOString(),
      });
    }
  }

  #deduplicate(items) {
    return Array.from(new Map(items.map((item) => [JSON.stringify(item), item])).values());
  }

  #createExecutionId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #assertString(value, name) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`ScoringEngineQueryEngine: ${name} must be a non-empty string`);
    }
  }
}

export default ScoringEngineQueryEngine;