'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * DataSourceOrchestrationEngine
 *
 * Enterprise-grade orchestration engine for datasource pipelines, providers,
 * adapters, connectors, normalization, transformation, validation, cache,
 * metadata, execution planning, retry, fallback, circuit breaker, rollback,
 * compensation, checkpointing, monitoring, telemetry, audit and events.
 */

class DataSourceOrchestrationEngine {
  constructor(dependencies = {}) {
    this.registry = dependencies.registry;
    this.providerManager = dependencies.providerManager;
    this.adapterManager = dependencies.adapterManager;
    this.connectorManager = dependencies.connectorManager;
    this.normalizationEngine = dependencies.normalizationEngine;

    this.cacheManager = dependencies.cacheManager || null;
    this.metadataManager = dependencies.metadataManager || null;
    this.auditManager = dependencies.auditManager || null;
    this.eventBus = dependencies.eventBus || null;
    this.telemetryManager = dependencies.telemetryManager || null;
    this.logger = dependencies.logger || console;

    this.maxConcurrency = dependencies.maxConcurrency || 4;
    this.defaultTimeout = dependencies.defaultTimeout || 30000;
    this.defaultRetryPolicy = Object.freeze({
      retries: 3,
      delay: 500,
      factor: 2,
      retryableErrors: ['TIMEOUT', 'NETWORK', 'THROTTLED', 'TEMPORARY_FAILURE']
    });

    this.executionStates = new Map();
    this.circuitBreakers = new Map();
    this.checkpoints = new Map();

    this.plugins = new Map();
  }

  registerPlugin(name, plugin) {
    this.#assertString(name, 'Plugin name');
    this.#assertObject(plugin, 'Plugin');

    if (this.plugins.has(name)) {
      throw new Error(`Plugin already registered: ${name}`);
    }

    this.plugins.set(name, Object.freeze(plugin));
    return this;
  }

  async executePipeline(pipelineDefinition, options = {}) {
    this.#assertObject(pipelineDefinition, 'Pipeline definition');

    const context = this.#createExecutionContext(pipelineDefinition, options);

    try {
      await this.#emit('data.orchestration.started', context);

      const immutablePipeline = this.#freezeDeep({
        ...pipelineDefinition,
        steps: pipelineDefinition.steps || []
      });

      const dependencyGraph = this.#buildDependencyGraph(immutablePipeline);
      const executionGraph = this.#buildExecutionGraph(dependencyGraph);
      const executionPlan = this.#createExecutionPlan(executionGraph, options);

      this.executionStates.set(context.executionId, {
        status: 'RUNNING',
        startedAt: context.startedAt,
        pipelineId: context.pipelineId,
        metrics: this.#createMetrics()
      });

      await this.#audit('PIPELINE_STARTED', context, {
        pipelineId: context.pipelineId,
        executionId: context.executionId
      });

      const result = await this.#executePlan(executionPlan, context);

      const completedState = {
        status: 'COMPLETED',
        startedAt: context.startedAt,
        completedAt: new Date().toISOString(),
        pipelineId: context.pipelineId,
        metrics: this.#getMetrics(context.executionId),
        result
      };

      this.executionStates.set(context.executionId, completedState);

      await this.#audit('PIPELINE_COMPLETED', context, completedState);
      await this.#emit('data.orchestration.completed', completedState);

      return this.#freezeDeep(completedState);
    } catch (error) {
      const failedState = await this.#handlePipelineFailure(error, context);
      return this.#freezeDeep(failedState);
    }
  }

  getExecutionState(executionId) {
    return this.executionStates.get(executionId) || null;
  }

  getCheckpoint(executionId) {
    return this.checkpoints.get(executionId) || null;
  }

  clearExecutionState(executionId) {
    this.executionStates.delete(executionId);
    this.checkpoints.delete(executionId);
    return true;
  }

  #createExecutionContext(pipelineDefinition, options) {
    const timestamp = Date.now();

    return Object.freeze({
      executionId: options.executionId || `exec_${timestamp}_${Math.random().toString(36).slice(2)}`,
      pipelineId: pipelineDefinition.id || `pipeline_${timestamp}`,
      mode: options.mode || pipelineDefinition.mode || 'batch',
      priority: options.priority || pipelineDefinition.priority || 5,
      timeout: options.timeout || pipelineDefinition.timeout || this.defaultTimeout,
      retryPolicy: Object.freeze({
        ...this.defaultRetryPolicy,
        ...(pipelineDefinition.retryPolicy || {}),
        ...(options.retryPolicy || {})
      }),
      transactional: Boolean(options.transactional ?? pipelineDefinition.transactional),
      startedAt: new Date().toISOString(),
      metadata: Object.freeze({
        ...(pipelineDefinition.metadata || {}),
        ...(options.metadata || {})
      })
    });
  }

  #buildDependencyGraph(pipeline) {
    const nodes = new Map();

    for (const step of pipeline.steps) {
      this.#assertObject(step, 'Pipeline step');

      if (!step.id) {
        throw new Error('Pipeline step requires an id');
      }

      nodes.set(step.id, Object.freeze({
        ...step,
        dependencies: Object.freeze([...(step.dependencies || [])])
      }));
    }

    for (const node of nodes.values()) {
      for (const dependency of node.dependencies) {
        if (!nodes.has(dependency)) {
          throw new Error(`Missing dependency "${dependency}" for step "${node.id}"`);
        }
      }
    }

    this.#detectCycles(nodes);

    return Object.freeze({
      pipelineId: pipeline.id,
      nodes
    });
  }

  #buildExecutionGraph(dependencyGraph) {
    const levels = [];
    const visited = new Set();
    const nodes = dependencyGraph.nodes;

    while (visited.size < nodes.size) {
      const level = [];

      for (const [id, node] of nodes.entries()) {
        if (visited.has(id)) continue;

        const ready = node.dependencies.every(dep => visited.has(dep));

        if (ready) {
          level.push(node);
        }
      }

      if (level.length === 0) {
        throw new Error('Unable to build execution graph due to unresolved dependencies');
      }

      level.forEach(node => visited.add(node.id));
      levels.push(Object.freeze(level));
    }

    return Object.freeze({
      pipelineId: dependencyGraph.pipelineId,
      levels: Object.freeze(levels)
    });
  }

  #createExecutionPlan(executionGraph, options) {
    const strategy = options.strategy || 'hybrid';

    return Object.freeze({
      pipelineId: executionGraph.pipelineId,
      strategy,
      levels: executionGraph.levels.map(level => {
        const ordered = [...level].sort((a, b) => {
          const ap = a.priority ?? 5;
          const bp = b.priority ?? 5;
          return ap - bp;
        });

        return Object.freeze(ordered);
      })
    });
  }

  async #executePlan(plan, context) {
    const results = new Map();

    for (const level of plan.levels) {
      const executionMode = this.#resolveLevelExecutionMode(level, context);

      if (executionMode === 'parallel') {
        const levelResults = await this.#executeParallel(level, context, results);
        for (const [key, value] of levelResults.entries()) results.set(key, value);
      } else {
        const levelResults = await this.#executeSequential(level, context, results);
        for (const [key, value] of levelResults.entries()) results.set(key, value);
      }

      this.#saveCheckpoint(context.executionId, results);
    }

    return Object.freeze(Object.fromEntries(results));
  }

  async #executeParallel(level, context, previousResults) {
    const queue = [...level];
    const results = new Map();
    const workers = [];

    const runWorker = async () => {
      while (queue.length > 0) {
        const step = queue.shift();
        const result = await this.#executeStep(step, context, previousResults);
        results.set(step.id, result);
      }
    };

    const workerCount = Math.min(this.maxConcurrency, queue.length);

    for (let index = 0; index < workerCount; index += 1) {
      workers.push(runWorker());
    }

    await Promise.all(workers);
    return results;
  }

  async #executeSequential(level, context, previousResults) {
    const results = new Map();

    for (const step of level) {
      const result = await this.#executeStep(step, context, previousResults);
      results.set(step.id, result);
    }

    return results;
  }

  async #executeStep(step, context, previousResults) {
    const startedAt = Date.now();

    await this.#emit('data.step.started', {
      executionId: context.executionId,
      stepId: step.id
    });

    try {
      if (this.#isCircuitOpen(step)) {
        return this.#executeFallback(step, context, previousResults, new Error('Circuit breaker open'));
      }

      const result = await this.#withRetry(
        () => this.#withTimeout(
          () => this.#runStep(step, context, previousResults),
          step.timeout || context.timeout
        ),
        step.retryPolicy || context.retryPolicy,
        step
      );

      this.#recordSuccess(step);
      this.#updateMetrics(context.executionId, step, startedAt, true);

      await this.#emit('data.step.completed', {
        executionId: context.executionId,
        stepId: step.id,
        durationMs: Date.now() - startedAt
      });

      return this.#freezeDeep(result);
    } catch (error) {
      this.#recordFailure(step);
      this.#updateMetrics(context.executionId, step, startedAt, false);

      await this.#emit('data.step.failed', {
        executionId: context.executionId,
        stepId: step.id,
        error: error.message
      });

      if (step.fallback) {
        return this.#executeFallback(step, context, previousResults, error);
      }

      if (context.transactional) {
        await this.#rollback(context, step, error);
      }

      throw error;
    }
  }

  async #runStep(step, context, previousResults) {
    const input = this.#resolveInput(step, previousResults);

    let output;

    switch (step.type) {
      case 'provider':
        output = await this.#executeProvider(step, input, context);
        break;

      case 'adapter':
        output = await this.#executeAdapter(step, input, context);
        break;

      case 'connector':
        output = await this.#executeConnector(step, input, context);
        break;

      case 'normalize':
        output = await this.#executeNormalization(step, input, context);
        break;

      case 'transform':
        output = await this.#executeTransformation(step, input, context);
        break;

      case 'validate':
        output = await this.#executeValidation(step, input, context);
        break;

      case 'cache':
        output = await this.#executeCache(step, input, context);
        break;

      case 'metadata':
        output = await this.#executeMetadata(step, input, context);
        break;

      case 'plugin':
        output = await this.#executePlugin(step, input, context);
        break;

      default:
        throw new Error(`Unsupported orchestration step type: ${step.type}`);
    }

    return Object.freeze({
      stepId: step.id,
      type: step.type,
      output,
      metadata: this.#mergeMetadata(step, context)
    });
  }

  async #executeProvider(step, input, context) {
    const provider = this.providerManager?.getProvider?.(step.provider);

    if (!provider || typeof provider.execute !== 'function') {
      throw new Error(`Provider not available: ${step.provider}`);
    }

    return provider.execute({
      input,
      config: step.config || {},
      context
    });
  }

  async #executeAdapter(step, input, context) {
    const adapter = this.adapterManager?.getAdapter?.(step.adapter);

    if (!adapter || typeof adapter.execute !== 'function') {
      throw new Error(`Adapter not available: ${step.adapter}`);
    }

    return adapter.execute({
      input,
      config: step.config || {},
      context
    });
  }

  async #executeConnector(step, input, context) {
    const connector = this.connectorManager?.getConnector?.(step.connector);

    if (!connector || typeof connector.execute !== 'function') {
      throw new Error(`Connector not available: ${step.connector}`);
    }

    return connector.execute({
      input,
      config: step.config || {},
      context
    });
  }

  async #executeNormalization(step, input, context) {
    if (!this.normalizationEngine || typeof this.normalizationEngine.normalize !== 'function') {
      throw new Error('Normalization engine not available');
    }

    return this.normalizationEngine.normalize(input, {
      schema: step.schema,
      rules: step.rules || {},
      context
    });
  }

  async #executeTransformation(step, input, context) {
    if (typeof step.transformer !== 'function') {
      throw new Error(`Transformation step requires transformer function: ${step.id}`);
    }

    return step.transformer(input, {
      config: step.config || {},
      context
    });
  }

  async #executeValidation(step, input, context) {
    if (typeof step.validator !== 'function') {
      throw new Error(`Validation step requires validator function: ${step.id}`);
    }

    const validationResult = await step.validator(input, {
      config: step.config || {},
      context
    });

    if (validationResult !== true && validationResult?.valid !== true) {
      throw new Error(`Validation failed for step: ${step.id}`);
    }

    return input;
  }

  async #executeCache(step, input, context) {
    if (!this.cacheManager) {
      return input;
    }

    const key = step.key || `${context.pipelineId}:${step.id}`;

    if (step.operation === 'get') {
      return this.cacheManager.get(key);
    }

    if (step.operation === 'set') {
      await this.cacheManager.set(key, input, step.ttl);
      return input;
    }

    if (step.operation === 'invalidate') {
      await this.cacheManager.invalidate(key);
      return input;
    }

    throw new Error(`Unsupported cache operation: ${step.operation}`);
  }

  async #executeMetadata(step, input, context) {
    const metadata = this.#mergeMetadata(step, context);

    if (this.metadataManager?.propagate) {
      await this.metadataManager.propagate(metadata, input);
    }

    return input;
  }

  async #executePlugin(step, input, context) {
    const plugin = this.plugins.get(step.plugin);

    if (!plugin || typeof plugin.execute !== 'function') {
      throw new Error(`Plugin not available: ${step.plugin}`);
    }

    return plugin.execute({
      input,
      config: step.config || {},
      context
    });
  }

  #resolveInput(step, previousResults) {
    if (!step.dependencies || step.dependencies.length === 0) {
      return step.input ?? null;
    }

    const dependencyOutputs = {};

    for (const dependencyId of step.dependencies) {
      const dependencyResult = previousResults.get(dependencyId);

      if (!dependencyResult) {
        throw new Error(`Missing dependency result: ${dependencyId}`);
      }

      dependencyOutputs[dependencyId] = dependencyResult.output;
    }

    return Object.freeze(dependencyOutputs);
  }

  async #withRetry(operation, retryPolicy, step) {
    let attempt = 0;
    let lastError;

    while (attempt <= retryPolicy.retries) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (!this.#isRetryable(error, retryPolicy) || attempt === retryPolicy.retries) {
          throw error;
        }

        const delay = retryPolicy.delay * Math.pow(retryPolicy.factor, attempt);
        await this.#sleep(delay);

        attempt += 1;

        await this.#emit('data.step.retry', {
          stepId: step.id,
          attempt,
          delay,
          error: error.message
        });
      }
    }

    throw lastError;
  }

  #withTimeout(operation, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const error = new Error(`Execution timeout after ${timeoutMs}ms`);
        error.code = 'TIMEOUT';
        reject(error);
      }, timeoutMs);

      Promise.resolve()
        .then(operation)
        .then(result => {
          clearTimeout(timeout);
          resolve(result);
        })
        .catch(error => {
          clearTimeout(timeout);
          reject(error);
        });
    });
  }

  async #executeFallback(step, context, previousResults, originalError) {
    if (typeof step.fallback === 'function') {
      const fallbackResult = await step.fallback({
        error: originalError,
        context,
        previousResults: Object.fromEntries(previousResults)
      });

      await this.#emit('data.step.fallback.completed', {
        executionId: context.executionId,
        stepId: step.id
      });

      return Object.freeze({
        stepId: step.id,
        type: step.type,
        output: fallbackResult,
        fallback: true,
        error: originalError.message
      });
    }

    throw originalError;
  }

  async #rollback(context, failedStep, error) {
    await this.#emit('data.rollback.started', {
      executionId: context.executionId,
      failedStepId: failedStep.id,
      error: error.message
    });

    const checkpoint = this.checkpoints.get(context.executionId);

    if (!checkpoint) {
      await this.#emit('data.rollback.skipped', {
        executionId: context.executionId,
        reason: 'No checkpoint available'
      });
      return;
    }

    for (const result of [...checkpoint.results].reverse()) {
      const step = result[1];

      if (step?.compensation && typeof step.compensation === 'function') {
        await step.compensation({
          context,
          failedStep,
          error
        });
      }
    }

    await this.#emit('data.rollback.completed', {
      executionId: context.executionId
    });
  }

  async #handlePipelineFailure(error, context) {
    const failedState = {
      status: 'FAILED',
      startedAt: context.startedAt,
      failedAt: new Date().toISOString(),
      pipelineId: context.pipelineId,
      executionId: context.executionId,
      error: {
        message: error.message,
        code: error.code || 'EXECUTION_FAILED'
      },
      metrics: this.#getMetrics(context.executionId)
    };

    this.executionStates.set(context.executionId, failedState);

    await this.#audit('PIPELINE_FAILED', context, failedState);
    await this.#emit('data.orchestration.failed', failedState);

    return failedState;
  }

  #saveCheckpoint(executionId, results) {
    this.checkpoints.set(executionId, Object.freeze({
      executionId,
      savedAt: new Date().toISOString(),
      results: Object.freeze([...results.entries()])
    }));
  }

  #createMetrics() {
    return Object.freeze({
      totalSteps: 0,
      successfulSteps: 0,
      failedSteps: 0,
      totalDurationMs: 0,
      steps: Object.freeze({})
    });
  }

  #getMetrics(executionId) {
    return this.executionStates.get(executionId)?.metrics || this.#createMetrics();
  }

  #updateMetrics(executionId, step, startedAt, success) {
    const state = this.executionStates.get(executionId);
    if (!state) return;

    const durationMs = Date.now() - startedAt;

    const nextMetrics = {
      totalSteps: state.metrics.totalSteps + 1,
      successfulSteps: state.metrics.successfulSteps + (success ? 1 : 0),
      failedSteps: state.metrics.failedSteps + (success ? 0 : 1),
      totalDurationMs: state.metrics.totalDurationMs + durationMs,
      steps: Object.freeze({
        ...state.metrics.steps,
        [step.id]: Object.freeze({
          type: step.type,
          success,
          durationMs,
          completedAt: new Date().toISOString()
        })
      })
    };

    this.executionStates.set(executionId, {
      ...state,
      metrics: Object.freeze(nextMetrics)
    });
  }

  #recordSuccess(step) {
    const key = step.circuitBreakerKey || step.id;
    const current = this.circuitBreakers.get(key) || {
      failures: 0,
      state: 'CLOSED',
      openedAt: null
    };

    this.circuitBreakers.set(key, Object.freeze({
      ...current,
      failures: 0,
      state: 'CLOSED',
      openedAt: null
    }));
  }

  #recordFailure(step) {
    const key = step.circuitBreakerKey || step.id;
    const threshold = step.circuitBreaker?.threshold || 5;

    const current = this.circuitBreakers.get(key) || {
      failures: 0,
      state: 'CLOSED',
      openedAt: null
    };

    const failures = current.failures + 1;

    this.circuitBreakers.set(key, Object.freeze({
      failures,
      state: failures >= threshold ? 'OPEN' : 'CLOSED',
      openedAt: failures >= threshold ? new Date().toISOString() : null
    }));
  }

  #isCircuitOpen(step) {
    const key = step.circuitBreakerKey || step.id;
    const breaker = this.circuitBreakers.get(key);

    if (!breaker || breaker.state !== 'OPEN') {
      return false;
    }

    const cooldownMs = step.circuitBreaker?.cooldownMs || 60000;
    const openedAt = new Date(breaker.openedAt).getTime();

    if (Date.now() - openedAt > cooldownMs) {
      this.circuitBreakers.set(key, Object.freeze({
        ...breaker,
        state: 'HALF_OPEN'
      }));
      return false;
    }

    return true;
  }

  #resolveLevelExecutionMode(level, context) {
    if (context.mode === 'streaming') return 'sequential';
    if (level.some(step => step.executionMode === 'sequential')) return 'sequential';
    return 'parallel';
  }

  #mergeMetadata(step, context) {
    return Object.freeze({
      pipelineId: context.pipelineId,
      executionId: context.executionId,
      stepId: step.id,
      stepType: step.type,
      mode: context.mode,
      priority: context.priority,
      ...(context.metadata || {}),
      ...(step.metadata || {})
    });
  }

  #detectCycles(nodes) {
    const visiting = new Set();
    const visited = new Set();

    const visit = id => {
      if (visiting.has(id)) {
        throw new Error(`Circular dependency detected at step: ${id}`);
      }

      if (visited.has(id)) return;

      visiting.add(id);

      const node = nodes.get(id);

      for (const dependency of node.dependencies) {
        visit(dependency);
      }

      visiting.delete(id);
      visited.add(id);
    };

    for (const id of nodes.keys()) {
      visit(id);
    }
  }

  #isRetryable(error, retryPolicy) {
    const code = error.code || 'UNKNOWN';
    return retryPolicy.retryableErrors.includes(code);
  }

  async #audit(action, context, payload) {
    if (this.auditManager?.record) {
      await this.auditManager.record({
        action,
        context,
        payload,
        timestamp: new Date().toISOString()
      });
    }
  }

  async #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      await this.eventBus.emit(eventName, payload);
    }

    if (this.telemetryManager?.track) {
      await this.telemetryManager.track(eventName, payload);
    }
  }

  #sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  #freezeDeep(value) {
    if (value === null || typeof value !== 'object') return value;

    if (Object.isFrozen(value)) return value;

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      this.#freezeDeep(value[key]);
    }

    return value;
  }

  #assertObject(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object`);
    }
  }

  #assertString(value, label) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new TypeError(`${label} must be a non-empty string`);
    }
  }
}

module.exports = DataSourceOrchestrationEngine;