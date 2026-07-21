/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceQueryEngine.js
 */

export default class DataSourceQueryEngine {
  constructor({
    providerManager,
    adapterManager,
    connectorManager,
    pipelineEngine,
    executionGraphEngine,
    dependencyGraphEngine,
    lineageEngine,
    metadataEngine,
    catalogEngine,
    auditEngine = null,
    telemetryEngine = null,
    governanceEngine = null,
    cacheProvider = null,
    logger = console,
    config = {}
  }) {
    this.providerManager = providerManager;
    this.adapterManager = adapterManager;
    this.connectorManager = connectorManager;
    this.pipelineEngine = pipelineEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.lineageEngine = lineageEngine;
    this.metadataEngine = metadataEngine;
    this.catalogEngine = catalogEngine;
    this.auditEngine = auditEngine;
    this.telemetryEngine = telemetryEngine;
    this.governanceEngine = governanceEngine;
    this.cacheProvider = cacheProvider;
    this.logger = logger;

    this.config = Object.freeze({
      defaultTimeoutMs: 30000,
      maxRetries: 2,
      defaultPageSize: 500,
      maxPageSize: 5000,
      enableCache: true,
      enablePredicatePushdown: true,
      enableProjectionPushdown: true,
      enableAdaptiveExecution: true,
      enableParallelExecution: true,
      ...config
    });

    this.preparedQueries = new Map();
    this.runningQueries = new Map();
    this.plugins = new Map();

    Object.freeze(this);
  }

  registerPlugin(name, plugin) {
    if (!name || typeof name !== "string") {
      throw new Error("Plugin name must be a non-empty string.");
    }

    if (!plugin || typeof plugin !== "object") {
      throw new Error(`Invalid plugin for '${name}'.`);
    }

    this.plugins.set(name, plugin);
  }

  prepare(queryDefinition) {
    const queryId = this.#createQueryId();

    const prepared = Object.freeze({
      id: queryId,
      queryDefinition: this.#deepFreeze(this.#clone(queryDefinition)),
      createdAt: new Date().toISOString()
    });

    this.preparedQueries.set(queryId, prepared);

    return prepared;
  }

  async executePrepared(preparedQueryId, parameters = {}, options = {}) {
    const prepared = this.preparedQueries.get(preparedQueryId);

    if (!prepared) {
      throw new Error(`Prepared query '${preparedQueryId}' not found.`);
    }

    const boundQuery = this.#bindParameters(
      prepared.queryDefinition,
      parameters
    );

    return this.execute(boundQuery, options);
  }

  async execute(queryDefinition, options = {}) {
    const context = this.#createExecutionContext(queryDefinition, options);

    this.runningQueries.set(context.queryId, {
      context,
      startedAt: Date.now(),
      cancelled: false
    });

    const startedAt = performance.now();

    try {
      await this.#runHook("beforeValidate", context);

      this.#validateQueryDefinition(context.query);
      await this.#validateSchema(context);
      await this.#validatePermissions(context);

      await this.#runHook("beforePlan", context);

      const logicalPlan = await this.#createLogicalPlan(context);
      const optimizedLogicalPlan = await this.#optimizeLogicalPlan(
        logicalPlan,
        context
      );

      const physicalPlan = await this.#createPhysicalPlan(
        optimizedLogicalPlan,
        context
      );

      const executionPlan = await this.#compileExecutionPlan(
        physicalPlan,
        context
      );

      await this.#integrateDependencies(executionPlan, context);
      await this.#integrateLineage(executionPlan, context);

      const cacheKey = this.#createCacheKey(context.query, executionPlan);

      if (this.config.enableCache && context.options.cache !== false) {
        const cached = await this.#readCache(cacheKey);

        if (cached) {
          return this.#finalizeResult(cached, context, startedAt, true);
        }
      }

      await this.#runHook("beforeExecute", context);

      const executionResult = await this.#executeWithTimeoutAndRetry(
        executionPlan,
        context
      );

      const paginatedResult = this.#applyPagination(
        executionResult,
        context
      );

      if (this.config.enableCache && context.options.cache !== false) {
        await this.#writeCache(cacheKey, paginatedResult, context);
      }

      await this.#runHook("afterExecute", context);

      return this.#finalizeResult(
        paginatedResult,
        context,
        startedAt,
        false
      );
    } catch (error) {
      await this.#handleExecutionError(error, context);
      throw error;
    } finally {
      this.runningQueries.delete(context.queryId);
    }
  }

  cancel(queryId) {
    const running = this.runningQueries.get(queryId);

    if (!running) {
      return false;
    }

    running.cancelled = true;
    return true;
  }

  getRunningQueries() {
    return Array.from(this.runningQueries.values()).map(({ context, startedAt }) =>
      Object.freeze({
        queryId: context.queryId,
        startedAt,
        sources: context.sources,
        strategy: context.options.strategy || "auto"
      })
    );
  }

  async stream(queryDefinition, options = {}) {
    const result = await this.execute(queryDefinition, {
      ...options,
      streaming: true
    });

    async function* generator(rows, chunkSize) {
      for (let index = 0; index < rows.length; index += chunkSize) {
        yield rows.slice(index, index + chunkSize);
      }
    }

    return generator(
      result.data,
      options.chunkSize || this.config.defaultPageSize
    );
  }

  #createExecutionContext(queryDefinition, options) {
    const normalizedOptions = {
      timeoutMs: options.timeoutMs || this.config.defaultTimeoutMs,
      retries: options.retries ?? this.config.maxRetries,
      page: options.page || 1,
      pageSize: Math.min(
        options.pageSize || this.config.defaultPageSize,
        this.config.maxPageSize
      ),
      strategy: options.strategy || "auto",
      cache: options.cache,
      streaming: Boolean(options.streaming),
      actor: options.actor || null,
      traceId: options.traceId || this.#createTraceId()
    };

    return this.#deepFreeze({
      queryId: this.#createQueryId(),
      query: this.#clone(queryDefinition),
      options: normalizedOptions,
      sources: this.#extractSources(queryDefinition),
      createdAt: new Date().toISOString()
    });
  }

  #validateQueryDefinition(query) {
    if (!query || typeof query !== "object") {
      throw new Error("Query definition must be an object.");
    }

    if (!Array.isArray(query.sources) || query.sources.length === 0) {
      throw new Error("Query must define at least one source.");
    }

    if (query.select && !Array.isArray(query.select)) {
      throw new Error("Query select clause must be an array.");
    }

    if (query.joins && !Array.isArray(query.joins)) {
      throw new Error("Query joins clause must be an array.");
    }

    if (query.filters && !Array.isArray(query.filters)) {
      throw new Error("Query filters clause must be an array.");
    }
  }

  async #validateSchema(context) {
    if (!this.metadataEngine?.getSchema) {
      return;
    }

    for (const source of context.sources) {
      const schema = await this.metadataEngine.getSchema(source);

      if (!schema) {
        throw new Error(`Schema not found for source '${source}'.`);
      }
    }
  }

  async #validatePermissions(context) {
    if (!this.governanceEngine?.validateQueryAccess) {
      return;
    }

    const allowed = await this.governanceEngine.validateQueryAccess({
      actor: context.options.actor,
      sources: context.sources,
      query: context.query
    });

    if (!allowed) {
      throw new Error("Query permission validation failed.");
    }
  }

  async #createLogicalPlan(context) {
    const rewrittenQuery = await this.#rewriteQuery(context.query, context);

    return this.#deepFreeze({
      type: "logical",
      queryId: context.queryId,
      sources: context.sources,
      projection: rewrittenQuery.select || ["*"],
      predicates: rewrittenQuery.filters || [],
      joins: rewrittenQuery.joins || [],
      aggregations: rewrittenQuery.aggregations || [],
      ordering: rewrittenQuery.orderBy || [],
      limit: rewrittenQuery.limit || null
    });
  }

  async #optimizeLogicalPlan(plan, context) {
    const statistics = await this.#loadStatistics(context.sources);

    const optimized = {
      ...plan,
      predicates: this.config.enablePredicatePushdown
        ? this.#markPushdownEligible(plan.predicates, context.sources)
        : plan.predicates,
      projection: this.config.enableProjectionPushdown
        ? this.#optimizeProjection(plan.projection)
        : plan.projection,
      cost: this.#estimateCost(plan, statistics),
      statistics
    };

    return this.#deepFreeze(optimized);
  }

  async #createPhysicalPlan(logicalPlan, context) {
    const executionStrategy = this.#selectExecutionStrategy(
      logicalPlan,
      context
    );

    const stages = this.#buildExecutionStages(
      logicalPlan,
      executionStrategy
    );

    return this.#deepFreeze({
      type: "physical",
      queryId: context.queryId,
      strategy: executionStrategy,
      stages,
      cost: logicalPlan.cost,
      sources: logicalPlan.sources
    });
  }

  async #compileExecutionPlan(physicalPlan, context) {
    const graph = this.executionGraphEngine?.createGraph
      ? await this.executionGraphEngine.createGraph(physicalPlan)
      : this.#createInternalExecutionGraph(physicalPlan);

    return this.#deepFreeze({
      queryId: context.queryId,
      strategy: physicalPlan.strategy,
      stages: physicalPlan.stages,
      graph,
      timeoutMs: context.options.timeoutMs,
      retries: context.options.retries
    });
  }

  async #executeWithTimeoutAndRetry(executionPlan, context) {
    let attempt = 0;
    let lastError;

    while (attempt <= context.options.retries) {
      this.#assertNotCancelled(context.queryId);

      try {
        return await this.#withTimeout(
          this.#executePlan(executionPlan, context),
          context.options.timeoutMs
        );
      } catch (error) {
        lastError = error;
        attempt += 1;

        if (attempt > context.options.retries) {
          break;
        }

        await this.#emitTelemetry("query.retry", {
          queryId: context.queryId,
          attempt,
          error: error.message
        });
      }
    }

    throw lastError;
  }

  async #executePlan(executionPlan, context) {
    const stageResults = new Map();

    for (const stage of executionPlan.stages) {
      this.#assertNotCancelled(context.queryId);

      const result = await this.#executeStage(stage, context, stageResults);
      stageResults.set(stage.id, result);
    }

    return this.#mergeStageResults(stageResults, executionPlan);
  }

  async #executeStage(stage, context, stageResults) {
    if (this.pipelineEngine?.executeStage) {
      return this.pipelineEngine.executeStage({
        stage,
        context,
        previousResults: stageResults
      });
    }

    const connector = await this.#resolveConnector(stage.source);
    const request = this.#buildConnectorRequest(stage, context, stageResults);

    if (stage.parallel && Array.isArray(request.chunks)) {
      const results = await Promise.all(
        request.chunks.map(chunk => connector.execute(chunk))
      );

      return results.flat();
    }

    return connector.execute(request);
  }

  async #resolveConnector(sourceName) {
    if (this.connectorManager?.getConnector) {
      const connector = await this.connectorManager.getConnector(sourceName);

      if (!connector) {
        throw new Error(`Connector not found for source '${sourceName}'.`);
      }

      return connector;
    }

    if (this.providerManager?.getProvider) {
      const provider = await this.providerManager.getProvider(sourceName);

      if (!provider?.execute) {
        throw new Error(`Executable provider not found for '${sourceName}'.`);
      }

      return provider;
    }

    throw new Error(`No connector resolution strategy for '${sourceName}'.`);
  }

  #buildConnectorRequest(stage, context, stageResults) {
    return Object.freeze({
      queryId: context.queryId,
      source: stage.source,
      projection: stage.projection,
      predicates: stage.predicates,
      joins: stage.joins,
      parameters: context.query.parameters || {},
      previousResults: Array.from(stageResults.values()),
      limit: stage.limit,
      offset: stage.offset,
      traceId: context.options.traceId
    });
  }

  #buildExecutionStages(plan, strategy) {
    if (strategy === "federated") {
      return plan.sources.map((source, index) =>
        Object.freeze({
          id: `stage_${index + 1}`,
          source,
          type: "federated-source-scan",
          projection: plan.projection,
          predicates: plan.predicates.filter(predicate =>
            predicate.sources?.includes(source)
          ),
          joins: plan.joins.filter(join =>
            join.sources?.includes(source)
          ),
          parallel: true,
          limit: plan.limit,
          offset: null
        })
      );
    }

    if (strategy === "distributed") {
      return plan.sources.map((source, index) =>
        Object.freeze({
          id: `stage_${index + 1}`,
          source,
          type: "distributed-source-scan",
          projection: plan.projection,
          predicates: plan.predicates,
          joins: [],
          parallel: this.config.enableParallelExecution,
          limit: plan.limit,
          offset: null
        })
      );
    }

    return [
      Object.freeze({
        id: "stage_1",
        source: plan.sources[0],
        type: "single-source-query",
        projection: plan.projection,
        predicates: plan.predicates,
        joins: plan.joins,
        parallel: false,
        limit: plan.limit,
        offset: null
      })
    ];
  }

  #selectExecutionStrategy(plan, context) {
    if (context.options.strategy !== "auto") {
      return context.options.strategy;
    }

    if (plan.sources.length > 1 && plan.joins.length > 0) {
      return "federated";
    }

    if (plan.sources.length > 1) {
      return "distributed";
    }

    return "single-source";
  }

  #estimateCost(plan, statistics) {
    const sourceCost = plan.sources.reduce((total, source) => {
      const sourceStats = statistics[source] || {};
      return total + (sourceStats.estimatedRows || 1000);
    }, 0);

    const joinMultiplier = Math.max(1, plan.joins.length * 2);
    const predicateReduction = Math.max(0.1, 1 - plan.predicates.length * 0.08);
    const projectionReduction =
      plan.projection.includes("*") ? 1 : Math.max(0.2, plan.projection.length * 0.05);

    return Math.ceil(
      sourceCost * joinMultiplier * predicateReduction * projectionReduction
    );
  }

  async #loadStatistics(sources) {
    const statistics = {};

    for (const source of sources) {
      if (this.catalogEngine?.getStatistics) {
        statistics[source] = await this.catalogEngine.getStatistics(source);
      } else if (this.metadataEngine?.getStatistics) {
        statistics[source] = await this.metadataEngine.getStatistics(source);
      } else {
        statistics[source] = { estimatedRows: 1000 };
      }
    }

    return statistics;
  }

  async #rewriteQuery(query, context) {
    let rewritten = this.#clone(query);

    for (const plugin of this.plugins.values()) {
      if (typeof plugin.rewriteQuery === "function") {
        rewritten = await plugin.rewriteQuery(rewritten, context);
      }
    }

    return rewritten;
  }

  #markPushdownEligible(predicates, sources) {
    return predicates.map(predicate =>
      Object.freeze({
        ...predicate,
        pushdownEligible:
          Array.isArray(predicate.sources) &&
          predicate.sources.every(source => sources.includes(source))
      })
    );
  }

  #optimizeProjection(projection) {
    if (!projection || projection.includes("*")) {
      return projection || ["*"];
    }

    return [...new Set(projection)];
  }

  #mergeStageResults(stageResults) {
    const rows = [];

    for (const result of stageResults.values()) {
      if (Array.isArray(result)) {
        rows.push(...result);
      } else if (Array.isArray(result?.rows)) {
        rows.push(...result.rows);
      }
    }

    return Object.freeze({
      rows,
      totalRows: rows.length
    });
  }

  #applyPagination(result, context) {
    if (context.options.streaming) {
      return Object.freeze({
        data: result.rows,
        totalRows: result.totalRows,
        streaming: true
      });
    }

    const page = context.options.page;
    const pageSize = context.options.pageSize;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;

    return Object.freeze({
      data: result.rows.slice(start, end),
      totalRows: result.totalRows,
      page,
      pageSize,
      totalPages: Math.ceil(result.totalRows / pageSize)
    });
  }

  async #integrateDependencies(executionPlan, context) {
    if (!this.dependencyGraphEngine?.registerQueryDependencies) {
      return;
    }

    await this.dependencyGraphEngine.registerQueryDependencies({
      queryId: context.queryId,
      sources: context.sources,
      stages: executionPlan.stages
    });
  }

  async #integrateLineage(executionPlan, context) {
    if (!this.lineageEngine?.registerQueryLineage) {
      return;
    }

    await this.lineageEngine.registerQueryLineage({
      queryId: context.queryId,
      sources: context.sources,
      stages: executionPlan.stages,
      actor: context.options.actor
    });
  }

  async #readCache(cacheKey) {
    if (!this.cacheProvider?.get) {
      return null;
    }

    return this.cacheProvider.get(cacheKey);
  }

  async #writeCache(cacheKey, value, context) {
    if (!this.cacheProvider?.set) {
      return;
    }

    await this.cacheProvider.set(cacheKey, value, {
      queryId: context.queryId,
      sources: context.sources
    });
  }

  async #finalizeResult(result, context, startedAt, cacheHit) {
    const durationMs = Math.round(performance.now() - startedAt);

    const finalResult = Object.freeze({
      queryId: context.queryId,
      traceId: context.options.traceId,
      cacheHit,
      durationMs,
      ...result,
      metrics: Object.freeze({
        durationMs,
        sourceCount: context.sources.length,
        rowCount: result.totalRows || 0,
        cacheHit
      })
    });

    await this.#emitTelemetry("query.completed", finalResult);
    await this.#audit("QUERY_COMPLETED", context, finalResult);

    return finalResult;
  }

  async #handleExecutionError(error, context) {
    await this.#emitTelemetry("query.failed", {
      queryId: context.queryId,
      traceId: context.options.traceId,
      message: error.message
    });

    await this.#audit("QUERY_FAILED", context, {
      message: error.message
    });
  }

  async #audit(action, context, payload) {
    if (!this.auditEngine?.record) {
      return;
    }

    await this.auditEngine.record({
      action,
      queryId: context.queryId,
      traceId: context.options.traceId,
      actor: context.options.actor,
      sources: context.sources,
      payload,
      timestamp: new Date().toISOString()
    });
  }

  async #emitTelemetry(event, payload) {
    if (this.telemetryEngine?.emit) {
      await this.telemetryEngine.emit(event, payload);
      return;
    }

    this.logger?.debug?.(`[DataSourceQueryEngine] ${event}`, payload);
  }

  async #runHook(hookName, context) {
    for (const plugin of this.plugins.values()) {
      if (typeof plugin[hookName] === "function") {
        await plugin[hookName](context);
      }
    }
  }

  #bindParameters(queryDefinition, parameters) {
    const serialized = JSON.stringify(queryDefinition);

    const bound = serialized.replace(/\{\{([a-zA-Z0-9_.-]+)\}\}/g, (_, key) => {
      if (!(key in parameters)) {
        throw new Error(`Missing query parameter '${key}'.`);
      }

      return JSON.stringify(parameters[key]).slice(1, -1);
    });

    return JSON.parse(bound);
  }

  #createCacheKey(query, executionPlan) {
    return `query:${this.#hash(JSON.stringify({ query, executionPlan }))}`;
  }

  #extractSources(queryDefinition) {
    return queryDefinition.sources.map(source =>
      typeof source === "string" ? source : source.name
    );
  }

  #createInternalExecutionGraph(plan) {
    return Object.freeze({
      nodes: plan.stages.map(stage => ({
        id: stage.id,
        type: stage.type,
        source: stage.source
      })),
      edges: plan.stages.slice(1).map((stage, index) => ({
        from: plan.stages[index].id,
        to: stage.id
      }))
    });
  }

  #assertNotCancelled(queryId) {
    if (this.runningQueries.get(queryId)?.cancelled) {
      throw new Error(`Query '${queryId}' was cancelled.`);
    }
  }

  #withTimeout(promise, timeoutMs) {
    let timeoutHandle;

    const timeout = new Promise((_, reject) => {
      timeoutHandle = setTimeout(() => {
        reject(new Error(`Query timeout after ${timeoutMs}ms.`));
      }, timeoutMs);
    });

    return Promise.race([promise, timeout]).finally(() =>
      clearTimeout(timeoutHandle)
    );
  }

  #createQueryId() {
    return `qry_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #createTraceId() {
    return `trc_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #deepFreeze(value) {
    if (!value || typeof value !== "object") {
      return value;
    }

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      this.#deepFreeze(value[key]);
    }

    return value;
  }

  #hash(value) {
    let hash = 0;

    for (let i = 0; i < value.length; i += 1) {
      hash = (hash << 5) - hash + value.charCodeAt(i);
      hash |= 0;
    }

    return Math.abs(hash).toString(36);
  }
}