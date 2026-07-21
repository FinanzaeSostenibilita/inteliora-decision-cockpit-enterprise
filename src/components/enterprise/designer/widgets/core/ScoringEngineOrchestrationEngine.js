// src/components/enterprise/scoring/core/ScoringEngineOrchestrationEngine.js

export default class ScoringEngineOrchestrationEngine {
  constructor({
    registry,
    factory,
    providerManager,
    adapterManager,
    connectorManager,
    configurationManager,
    normalizationEngine,
    telemetryManager = null,
    auditManager = null,
    monitoringManager = null,
    diagnosticsManager = null,
    healthManager = null,
    governanceManager = null,
    logger = console
  } = {}) {
    if (!registry) throw new Error('ScoringEngineOrchestrationEngine requires registry');
    if (!factory) throw new Error('ScoringEngineOrchestrationEngine requires factory');
    if (!providerManager) throw new Error('ScoringEngineOrchestrationEngine requires providerManager');
    if (!adapterManager) throw new Error('ScoringEngineOrchestrationEngine requires adapterManager');
    if (!connectorManager) throw new Error('ScoringEngineOrchestrationEngine requires connectorManager');
    if (!configurationManager) throw new Error('ScoringEngineOrchestrationEngine requires configurationManager');
    if (!normalizationEngine) throw new Error('ScoringEngineOrchestrationEngine requires normalizationEngine');

    this.registry = registry;
    this.factory = factory;
    this.providerManager = providerManager;
    this.adapterManager = adapterManager;
    this.connectorManager = connectorManager;
    this.configurationManager = configurationManager;
    this.normalizationEngine = normalizationEngine;

    this.telemetryManager = telemetryManager;
    this.auditManager = auditManager;
    this.monitoringManager = monitoringManager;
    this.diagnosticsManager = diagnosticsManager;
    this.healthManager = healthManager;
    this.governanceManager = governanceManager;
    this.logger = logger;

    this.sessions = new Map();
    this.executionGraphs = new Map();
    this.extensions = new Map();
    this.circuitBreakers = new Map();
    this.locks = new Map();

    this.defaultTimeout = 30000;
    this.defaultRetries = 2;
    this.defaultConcurrency = 4;

    Object.seal(this);
  }

  async orchestrate(request = {}) {
    const context = this.#createExecutionContext(request);

    await this.#emitLifecycle('orchestration.started', context);

    try {
      await this.#govern(context);
      const configuration = await this.#resolveConfiguration(context);
      const plan = await this.#buildExecutionPlan(context, configuration);
      const graph = await this.#buildExecutionGraph(context, plan);

      this.executionGraphs.set(context.executionId, graph);

      const result = await this.#executeGraph(context, graph);

      const normalized = await this.normalizationEngine.normalize({
        payload: result,
        context,
        configuration
      });

      const response = this.#buildResponse(context, normalized, graph);

      await this.#emitLifecycle('orchestration.completed', context, response);

      return response;
    } catch (error) {
      await this.#handleFailure(context, error);
      throw error;
    } finally {
      this.#cleanup(context);
    }
  }

  async execute(request = {}) {
    return this.orchestrate(request);
  }

  async executeBatch(requests = [], options = {}) {
    if (!Array.isArray(requests)) {
      throw new Error('executeBatch requires an array of requests');
    }

    const concurrency = options.concurrency || this.defaultConcurrency;
    const results = [];
    const executing = new Set();

    for (const request of requests) {
      const task = this.orchestrate({
        ...request,
        mode: 'batch'
      }).then(
        result => results.push({ status: 'fulfilled', result }),
        error => results.push({ status: 'rejected', error })
      ).finally(() => executing.delete(task));

      executing.add(task);

      if (executing.size >= concurrency) {
        await Promise.race(executing);
      }
    }

    await Promise.allSettled(executing);

    return {
      type: 'batch',
      total: requests.length,
      fulfilled: results.filter(r => r.status === 'fulfilled').length,
      rejected: results.filter(r => r.status === 'rejected').length,
      results
    };
  }

  async executeStreaming(request = {}, handlers = {}) {
    const context = this.#createExecutionContext({
      ...request,
      mode: 'streaming'
    });

    await this.#emitLifecycle('streaming.started', context);

    try {
      const configuration = await this.#resolveConfiguration(context);
      const plan = await this.#buildExecutionPlan(context, configuration);
      const graph = await this.#buildExecutionGraph(context, plan);

      for (const node of graph.nodes) {
        const nodeResult = await this.#executeNode(context, node, graph);

        if (typeof handlers.onData === 'function') {
          await handlers.onData(nodeResult, node, context);
        }
      }

      if (typeof handlers.onEnd === 'function') {
        await handlers.onEnd(context);
      }

      await this.#emitLifecycle('streaming.completed', context);

      return {
        executionId: context.executionId,
        status: 'completed',
        mode: 'streaming'
      };
    } catch (error) {
      if (typeof handlers.onError === 'function') {
        await handlers.onError(error, context);
      }

      await this.#handleFailure(context, error);
      throw error;
    } finally {
      this.#cleanup(context);
    }
  }

  registerExtension(name, extension) {
    if (!name || typeof name !== 'string') {
      throw new Error('Extension name must be a non-empty string');
    }

    if (!extension || typeof extension !== 'object') {
      throw new Error('Extension must be an object');
    }

    this.extensions.set(name, Object.freeze(extension));

    return {
      name,
      registered: true
    };
  }

  unregisterExtension(name) {
    return this.extensions.delete(name);
  }

  getSession(executionId) {
    return this.sessions.get(executionId) || null;
  }

  getExecutionGraph(executionId) {
    return this.executionGraphs.get(executionId) || null;
  }

  async cancelExecution(executionId, reason = 'cancelled') {
    const session = this.sessions.get(executionId);

    if (!session) {
      return {
        executionId,
        cancelled: false,
        reason: 'session_not_found'
      };
    }

    session.status = 'cancelled';
    session.cancelledAt = new Date().toISOString();
    session.cancelReason = reason;

    await this.#emitLifecycle('orchestration.cancelled', session.context, { reason });

    return {
      executionId,
      cancelled: true,
      reason
    };
  }

  #createExecutionContext(request) {
    const executionId = request.executionId || this.#id('score_exec');

    const context = {
      executionId,
      tenantId: request.tenantId || 'default',
      userId: request.userId || null,
      scoringType: request.scoringType || 'generic',
      mode: request.mode || 'sync',
      strategy: request.strategy || 'sequential',
      priority: request.priority || 'normal',
      input: request.input || {},
      metadata: request.metadata || {},
      options: request.options || {},
      createdAt: new Date().toISOString(),
      lineage: [],
      diagnostics: [],
      telemetry: []
    };

    this.sessions.set(executionId, {
      executionId,
      context,
      status: 'created',
      createdAt: context.createdAt,
      updatedAt: context.createdAt
    });

    return context;
  }

  async #resolveConfiguration(context) {
    const configuration = await this.configurationManager.resolve?.({
      tenantId: context.tenantId,
      scoringType: context.scoringType,
      mode: context.mode,
      metadata: context.metadata
    });

    return configuration || {};
  }

  async #buildExecutionPlan(context, configuration) {
    const providers = await this.#resolveProviders(context, configuration);
    const adapters = await this.#resolveAdapters(context, configuration);
    const connectors = await this.#resolveConnectors(context, configuration);

    const steps = [];

    for (const provider of providers) {
      steps.push({
        id: this.#id('step'),
        type: 'provider',
        strategy: context.strategy,
        provider,
        adapters,
        connectors,
        timeout: configuration.timeout || this.defaultTimeout,
        retries: configuration.retries ?? this.defaultRetries,
        dependsOn: []
      });
    }

    if (steps.length === 0) {
      steps.push({
        id: this.#id('step'),
        type: 'engine',
        strategy: context.strategy,
        provider: null,
        adapters,
        connectors,
        timeout: configuration.timeout || this.defaultTimeout,
        retries: configuration.retries ?? this.defaultRetries,
        dependsOn: []
      });
    }

    return {
      executionId: context.executionId,
      strategy: context.strategy,
      mode: context.mode,
      steps,
      configuration,
      createdAt: new Date().toISOString()
    };
  }

  async #buildExecutionGraph(context, plan) {
    const nodes = plan.steps.map(step => ({
      id: step.id,
      type: step.type,
      status: 'pending',
      step,
      dependsOn: step.dependsOn || [],
      startedAt: null,
      completedAt: null,
      result: null,
      error: null
    }));

    const graph = {
      executionId: context.executionId,
      strategy: plan.strategy,
      mode: plan.mode,
      nodes,
      edges: this.#buildEdges(nodes),
      metadata: {
        nodeCount: nodes.length,
        createdAt: new Date().toISOString()
      }
    };

    this.#validateGraph(graph);

    return graph;
  }

  #buildEdges(nodes) {
    const edges = [];

    for (const node of nodes) {
      for (const dependency of node.dependsOn) {
        edges.push({
          from: dependency,
          to: node.id
        });
      }
    }

    return edges;
  }

  #validateGraph(graph) {
    const nodeIds = new Set(graph.nodes.map(node => node.id));

    for (const edge of graph.edges) {
      if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
        throw new Error(`Invalid execution graph edge: ${edge.from} -> ${edge.to}`);
      }
    }
  }

  async #executeGraph(context, graph) {
    if (graph.strategy === 'parallel') {
      return this.#executeParallel(context, graph);
    }

    if (graph.strategy === 'distributed') {
      return this.#executeDistributed(context, graph);
    }

    return this.#executeSequential(context, graph);
  }

  async #executeSequential(context, graph) {
    const results = [];

    for (const node of graph.nodes) {
      const result = await this.#executeNode(context, node, graph);
      results.push(result);
    }

    return this.#aggregateResults(context, results);
  }

  async #executeParallel(context, graph) {
    const results = await Promise.all(
      graph.nodes.map(node => this.#executeNode(context, node, graph))
    );

    return this.#aggregateResults(context, results);
  }

  async #executeDistributed(context, graph) {
    const results = [];

    for (const node of graph.nodes) {
      const routedNode = await this.#routeExecution(context, node);
      const result = await this.#executeNode(context, routedNode, graph);
      results.push(result);
    }

    return this.#aggregateResults(context, results);
  }

  async #executeNode(context, node, graph) {
    node.status = 'running';
    node.startedAt = new Date().toISOString();

    await this.#emitLifecycle('node.started', context, { nodeId: node.id });

    try {
      const result = await this.#withTimeout(
        () => this.#withRetry(
          () => this.#withCircuitBreaker(
            node.step.provider?.id || node.step.provider?.name || 'default',
            () => this.#runScoringStep(context, node.step, graph)
          ),
          node.step.retries
        ),
        node.step.timeout
      );

      node.status = 'completed';
      node.completedAt = new Date().toISOString();
      node.result = result;

      await this.#emitLifecycle('node.completed', context, {
        nodeId: node.id,
        result
      });

      return result;
    } catch (error) {
      node.status = 'failed';
      node.completedAt = new Date().toISOString();
      node.error = {
        message: error.message,
        name: error.name
      };

      await this.#emitLifecycle('node.failed', context, {
        nodeId: node.id,
        error: node.error
      });

      throw error;
    }
  }

  async #runScoringStep(context, step) {
    const engine = await this.factory.create?.({
      scoringType: context.scoringType,
      provider: step.provider,
      tenantId: context.tenantId,
      context
    });

    if (!engine || typeof engine.score !== 'function') {
      throw new Error('Resolved scoring engine must expose score(input, context)');
    }

    const connectorPayload = await this.#executeConnectors(context, step.connectors);
    const adaptedInput = await this.#executeAdapters(context, step.adapters, {
      ...context.input,
      connectors: connectorPayload
    });

    const scoreResult = await engine.score(adaptedInput, context);

    return {
      provider: step.provider || null,
      scoringType: context.scoringType,
      result: scoreResult,
      metadata: this.#generateMetadata(context, step),
      lineage: this.#generateLineage(context, step)
    };
  }

  async #executeConnectors(context, connectors = []) {
    const output = {};

    for (const connector of connectors) {
      if (typeof connector.execute === 'function') {
        output[connector.name || connector.id] = await connector.execute(context.input, context);
      }
    }

    return output;
  }

  async #executeAdapters(context, adapters = [], payload) {
    let current = payload;

    for (const adapter of adapters) {
      if (typeof adapter.adapt === 'function') {
        current = await adapter.adapt(current, context);
      }
    }

    return current;
  }

  async #resolveProviders(context, configuration) {
    if (Array.isArray(configuration.providers)) {
      return configuration.providers;
    }

    if (typeof this.providerManager.resolve === 'function') {
      const resolved = await this.providerManager.resolve(context);
      return Array.isArray(resolved) ? resolved : resolved ? [resolved] : [];
    }

    return [];
  }

  async #resolveAdapters(context, configuration) {
    if (Array.isArray(configuration.adapters)) {
      return configuration.adapters;
    }

    if (typeof this.adapterManager.resolve === 'function') {
      const resolved = await this.adapterManager.resolve(context);
      return Array.isArray(resolved) ? resolved : resolved ? [resolved] : [];
    }

    return [];
  }

  async #resolveConnectors(context, configuration) {
    if (Array.isArray(configuration.connectors)) {
      return configuration.connectors;
    }

    if (typeof this.connectorManager.resolve === 'function') {
      const resolved = await this.connectorManager.resolve(context);
      return Array.isArray(resolved) ? resolved : resolved ? [resolved] : [];
    }

    return [];
  }

  async #routeExecution(context, node) {
    const extension = this.extensions.get('executionRouter');

    if (extension && typeof extension.route === 'function') {
      return extension.route(node, context);
    }

    return node;
  }

  async #withRetry(operation, retries) {
    let lastError;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (attempt === retries) {
          break;
        }
      }
    }

    throw lastError;
  }

  async #withTimeout(operation, timeout) {
    let timer;

    return Promise.race([
      operation(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Scoring orchestration timeout after ${timeout}ms`));
        }, timeout);
      })
    ]).finally(() => clearTimeout(timer));
  }

  async #withCircuitBreaker(key, operation) {
    const breaker = this.circuitBreakers.get(key) || {
      failures: 0,
      opened: false,
      openedAt: null
    };

    if (breaker.opened) {
      throw new Error(`Circuit breaker open for scoring provider: ${key}`);
    }

    try {
      const result = await operation();
      breaker.failures = 0;
      breaker.opened = false;
      breaker.openedAt = null;
      this.circuitBreakers.set(key, breaker);
      return result;
    } catch (error) {
      breaker.failures += 1;

      if (breaker.failures >= 3) {
        breaker.opened = true;
        breaker.openedAt = new Date().toISOString();
      }

      this.circuitBreakers.set(key, breaker);
      throw error;
    }
  }

  #aggregateResults(context, results) {
    return {
      executionId: context.executionId,
      scoringType: context.scoringType,
      mode: context.mode,
      strategy: context.strategy,
      results,
      generatedAt: new Date().toISOString()
    };
  }

  #buildResponse(context, normalized, graph) {
    return {
      executionId: context.executionId,
      tenantId: context.tenantId,
      scoringType: context.scoringType,
      status: 'completed',
      output: normalized,
      graph: {
        nodes: graph.nodes.length,
        edges: graph.edges.length,
        strategy: graph.strategy,
        mode: graph.mode
      },
      metadata: {
        generatedAt: new Date().toISOString(),
        lineage: context.lineage,
        diagnostics: context.diagnostics
      }
    };
  }

  #generateMetadata(context, step) {
    return {
      executionId: context.executionId,
      tenantId: context.tenantId,
      scoringType: context.scoringType,
      stepId: step.id,
      stepType: step.type,
      generatedAt: new Date().toISOString()
    };
  }

  #generateLineage(context, step) {
    const lineage = {
      executionId: context.executionId,
      stepId: step.id,
      provider: step.provider?.name || step.provider?.id || null,
      adapters: step.adapters.map(adapter => adapter.name || adapter.id).filter(Boolean),
      connectors: step.connectors.map(connector => connector.name || connector.id).filter(Boolean),
      timestamp: new Date().toISOString()
    };

    context.lineage.push(lineage);

    return lineage;
  }

  async #govern(context) {
    if (this.governanceManager && typeof this.governanceManager.validate === 'function') {
      await this.governanceManager.validate(context);
    }
  }

  async #emitLifecycle(event, context, payload = {}) {
    const record = {
      event,
      executionId: context.executionId,
      tenantId: context.tenantId,
      scoringType: context.scoringType,
      timestamp: new Date().toISOString(),
      payload
    };

    context.telemetry.push(record);

    await Promise.allSettled([
      this.telemetryManager?.emit?.(record),
      this.auditManager?.record?.(record),
      this.monitoringManager?.track?.(record),
      this.diagnosticsManager?.capture?.(record),
      this.healthManager?.touch?.(record)
    ]);
  }

  async #handleFailure(context, error) {
    const session = this.sessions.get(context.executionId);

    if (session) {
      session.status = 'failed';
      session.updatedAt = new Date().toISOString();
      session.error = {
        name: error.name,
        message: error.message
      };
    }

    context.diagnostics.push({
      level: 'error',
      message: error.message,
      name: error.name,
      timestamp: new Date().toISOString()
    });

    await this.#emitLifecycle('orchestration.failed', context, {
      error: {
        name: error.name,
        message: error.message
      }
    });
  }

  #cleanup(context) {
    const session = this.sessions.get(context.executionId);

    if (session && session.status !== 'failed' && session.status !== 'cancelled') {
      session.status = 'completed';
      session.updatedAt = new Date().toISOString();
    }

    this.locks.delete(context.executionId);
  }

  #id(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}