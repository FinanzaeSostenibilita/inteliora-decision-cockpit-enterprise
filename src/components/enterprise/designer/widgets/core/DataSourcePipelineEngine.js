/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer Core
 *
 * File:
 * DataSourcePipelineEngine.js
 *
 * Enterprise engine responsible for the complete lifecycle,
 * compilation, planning, execution and governance of immutable
 * data pipelines.
 */

export class DataSourcePipelineEngine {
  constructor({
    registry,
    providerManager,
    adapterManager,
    connectorManager,
    normalizationEngine,
    orchestrationEngine,
    configurationManager,
    logger,
    auditManager,
    telemetryManager,
    metricsManager,
    eventBus,
    cacheManager,
    pluginManager,
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID()
  } = {}) {
    this.registry = registry;
    this.providerManager = providerManager;
    this.adapterManager = adapterManager;
    this.connectorManager = connectorManager;
    this.normalizationEngine = normalizationEngine;
    this.orchestrationEngine = orchestrationEngine;
    this.configurationManager = configurationManager;
    this.logger = logger;
    this.auditManager = auditManager;
    this.telemetryManager = telemetryManager;
    this.metricsManager = metricsManager;
    this.eventBus = eventBus;
    this.cacheManager = cacheManager;
    this.pluginManager = pluginManager;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.pipelines = new Map();
    this.versions = new Map();
    this.executionStates = new Map();
    this.executionQueue = [];
    this.checkpoints = new Map();
    this.locks = new Map();
  }

  createPipeline(definition) {
    const pipeline = this.#freezePipeline({
      id: definition.id || this.idGenerator(),
      name: definition.name,
      version: definition.version || 1,
      mode: definition.mode || "batch",
      priority: definition.priority || 0,
      transactional: Boolean(definition.transactional),
      incremental: Boolean(definition.incremental),
      streaming: Boolean(definition.streaming),
      steps: definition.steps || [],
      metadata: definition.metadata || {},
      retryPolicy: definition.retryPolicy || { attempts: 3, delayMs: 500 },
      timeoutMs: definition.timeoutMs || 60000,
      createdAt: this.clock().toISOString(),
      updatedAt: this.clock().toISOString()
    });

    this.validatePipeline(pipeline);
    this.pipelines.set(pipeline.id, pipeline);
    this.#storeVersion(pipeline);
    this.#emit("pipeline.created", pipeline);

    return pipeline;
  }

  compilePipeline(pipelineId) {
    const pipeline = this.#getPipeline(pipelineId);
    const graph = this.#generateExecutionGraph(pipeline);
    const dependencyGraph = this.#generateDependencyGraph(pipeline);
    const plan = this.#createExecutionPlan(pipeline, graph, dependencyGraph);

    const compiled = Object.freeze({
      pipeline,
      graph,
      dependencyGraph,
      plan,
      compiledAt: this.clock().toISOString()
    });

    this.#emit("pipeline.compiled", compiled);
    return compiled;
  }

  validatePipeline(pipeline) {
    if (!pipeline.name) throw new Error("Pipeline name is required.");
    if (!Array.isArray(pipeline.steps) || pipeline.steps.length === 0) {
      throw new Error("Pipeline must contain at least one step.");
    }

    const stepIds = new Set();

    for (const step of pipeline.steps) {
      if (!step.id) throw new Error("Pipeline step id is required.");
      if (stepIds.has(step.id)) throw new Error(`Duplicate pipeline step id: ${step.id}`);
      stepIds.add(step.id);

      if (!step.type) throw new Error(`Step ${step.id} requires a type.`);
      if (!["provider", "adapter", "connector", "normalize", "transform", "validate", "cache"].includes(step.type)) {
        throw new Error(`Unsupported step type: ${step.type}`);
      }
    }

    return true;
  }

  optimizePipeline(pipelineId) {
    const compiled = this.compilePipeline(pipelineId);

    const optimizedPlan = Object.freeze({
      ...compiled.plan,
      groups: this.#optimizeExecutionGroups(compiled.plan.groups),
      optimizedAt: this.clock().toISOString()
    });

    this.#emit("pipeline.optimized", {
      pipelineId,
      plan: optimizedPlan
    });

    return Object.freeze({
      ...compiled,
      plan: optimizedPlan
    });
  }

  scheduleExecution(pipelineId, input = {}, options = {}) {
    const compiled = this.optimizePipeline(pipelineId);
    const executionId = this.idGenerator();

    const context = this.#createExecutionContext({
      executionId,
      pipelineId,
      input,
      options,
      priority: options.priority ?? compiled.pipeline.priority
    });

    this.executionQueue.push({ executionId, compiled, context });
    this.executionQueue.sort((a, b) => b.context.priority - a.context.priority);

    this.executionStates.set(executionId, this.#createExecutionState("queued", context));

    this.#emit("pipeline.execution.queued", { executionId, pipelineId });

    return context;
  }

  async executePipeline(pipelineId, input = {}, options = {}) {
    const context = this.scheduleExecution(pipelineId, input, options);
    return this.#executeQueued(context.executionId);
  }

  async #executeQueued(executionId) {
    const item = this.executionQueue.find(entry => entry.executionId === executionId);
    if (!item) throw new Error(`Execution not found in queue: ${executionId}`);

    this.executionQueue = this.executionQueue.filter(entry => entry.executionId !== executionId);

    const { compiled, context } = item;
    const pipeline = compiled.pipeline;

    this.executionStates.set(executionId, this.#createExecutionState("running", context));
    this.#emit("pipeline.execution.started", { executionId, pipelineId: pipeline.id });

    const startedAt = this.clock();

    try {
      await this.#acquireLock(pipeline.id, context);

      const result = pipeline.transactional
        ? await this.#executeTransactional(compiled, context)
        : await this.#executePlan(compiled, context);

      const completedState = this.#createExecutionState("completed", context, result);
      this.executionStates.set(executionId, completedState);

      this.#recordMetrics(pipeline, startedAt, "completed");
      this.#emit("pipeline.execution.completed", { executionId, pipelineId: pipeline.id, result });

      return Object.freeze({
        executionId,
        pipelineId: pipeline.id,
        status: "completed",
        result,
        state: completedState
      });
    } catch (error) {
      const failedState = this.#createExecutionState("failed", context, null, error);
      this.executionStates.set(executionId, failedState);

      this.#recordMetrics(pipeline, startedAt, "failed");
      this.#emit("pipeline.execution.failed", { executionId, pipelineId: pipeline.id, error });

      throw error;
    } finally {
      this.#releaseLock(pipeline.id, context);
    }
  }

  async #executeTransactional(compiled, context) {
    const completedSteps = [];

    try {
      const result = await this.#executePlan(compiled, context, completedSteps);
      return result;
    } catch (error) {
      await this.#rollback(completedSteps, context, error);
      throw error;
    }
  }

  async #executePlan(compiled, context, completedSteps = []) {
    let data = context.input;

    for (const group of compiled.plan.groups) {
      const outputs = group.parallel
        ? await Promise.all(group.steps.map(step => this.#executeStepWithPolicy(step, data, context, completedSteps)))
        : await this.#executeSequential(group.steps, data, context, completedSteps);

      data = Array.isArray(outputs) ? Object.freeze({ ...data, outputs }) : outputs;
      this.#checkpoint(context.executionId, group.id, data);
    }

    return Object.freeze({
      data,
      metadata: this.#propagateMetadata(compiled.pipeline, context)
    });
  }

  async #executeSequential(steps, data, context, completedSteps) {
    let current = data;

    for (const step of steps) {
      current = await this.#executeStepWithPolicy(step, current, context, completedSteps);
    }

    return current;
  }

  async #executeStepWithPolicy(step, data, context, completedSteps) {
    const retryPolicy = step.retryPolicy || context.retryPolicy;
    let lastError;

    for (let attempt = 1; attempt <= retryPolicy.attempts; attempt++) {
      try {
        const output = await this.#withTimeout(
          this.#executeStep(step, data, context),
          step.timeoutMs || context.timeoutMs
        );

        completedSteps.push({ step, output });
        this.#emit("pipeline.step.completed", {
          executionId: context.executionId,
          stepId: step.id
        });

        return output;
      } catch (error) {
        lastError = error;

        this.#emit("pipeline.step.retry", {
          executionId: context.executionId,
          stepId: step.id,
          attempt,
          error
        });

        if (attempt < retryPolicy.attempts) {
          await this.#delay(retryPolicy.delayMs);
        }
      }
    }

    if (step.fallback) {
      return this.#executeFallback(step, data, context, lastError);
    }

    throw lastError;
  }

  async #executeStep(step, data, context) {
    this.#emit("pipeline.step.started", {
      executionId: context.executionId,
      stepId: step.id,
      type: step.type
    });

    switch (step.type) {
      case "provider":
        return this.providerManager.execute(step.provider, data, this.#extendContext(context, step));

      case "adapter":
        return this.adapterManager.execute(step.adapter, data, this.#extendContext(context, step));

      case "connector":
        return this.connectorManager.execute(step.connector, data, this.#extendContext(context, step));

      case "normalize":
        return this.normalizationEngine.normalize(data, step.schema, this.#extendContext(context, step));

      case "transform":
        return step.handler(data, this.#extendContext(context, step));

      case "validate":
        return this.#validateStepData(step, data, context);

      case "cache":
        return this.#coordinateCache(step, data, context);

      default:
        throw new Error(`Unsupported execution step type: ${step.type}`);
    }
  }

  async #rollback(completedSteps, context, cause) {
    const reversed = [...completedSteps].reverse();

    for (const item of reversed) {
      if (typeof item.step.compensate === "function") {
        await item.step.compensate(item.output, this.#extendContext(context, item.step), cause);
      }
    }

    this.#emit("pipeline.execution.rolledback", {
      executionId: context.executionId,
      cause
    });
  }

  #generateExecutionGraph(pipeline) {
    return Object.freeze({
      nodes: pipeline.steps.map(step => Object.freeze({ id: step.id, type: step.type })),
      edges: pipeline.steps.flatMap(step =>
        (step.dependsOn || []).map(dep => Object.freeze({ from: dep, to: step.id }))
      )
    });
  }

  #generateDependencyGraph(pipeline) {
    const graph = new Map();

    for (const step of pipeline.steps) {
      graph.set(step.id, new Set(step.dependsOn || []));
    }

    return graph;
  }

  #createExecutionPlan(pipeline, graph, dependencyGraph) {
    const groups = [];
    const resolved = new Set();
    const stepsById = new Map(pipeline.steps.map(step => [step.id, step]));

    while (resolved.size < pipeline.steps.length) {
      const ready = [...dependencyGraph.entries()]
        .filter(([id, deps]) => !resolved.has(id) && [...deps].every(dep => resolved.has(dep)))
        .map(([id]) => stepsById.get(id));

      if (ready.length === 0) {
        throw new Error("Circular dependency detected in pipeline.");
      }

      ready.forEach(step => resolved.add(step.id));

      groups.push(Object.freeze({
        id: `group-${groups.length + 1}`,
        parallel: ready.length > 1,
        steps: Object.freeze(ready)
      }));
    }

    return Object.freeze({
      pipelineId: pipeline.id,
      graph,
      groups: Object.freeze(groups),
      createdAt: this.clock().toISOString()
    });
  }

  #optimizeExecutionGroups(groups) {
    return groups.map(group =>
      Object.freeze({
        ...group,
        parallel: group.steps.length > 1
      })
    );
  }

  #createExecutionContext({ executionId, pipelineId, input, options, priority }) {
    return Object.freeze({
      executionId,
      pipelineId,
      input: Object.freeze({ ...input }),
      options: Object.freeze({ ...options }),
      priority,
      retryPolicy: options.retryPolicy || { attempts: 3, delayMs: 500 },
      timeoutMs: options.timeoutMs || 60000,
      metadata: Object.freeze(options.metadata || {}),
      startedAt: this.clock().toISOString()
    });
  }

  #createExecutionState(status, context, result = null, error = null) {
    return Object.freeze({
      executionId: context.executionId,
      pipelineId: context.pipelineId,
      status,
      result,
      error: error
        ? Object.freeze({ name: error.name, message: error.message, stack: error.stack })
        : null,
      updatedAt: this.clock().toISOString()
    });
  }

  #checkpoint(executionId, groupId, data) {
    const key = `${executionId}:${groupId}`;

    this.checkpoints.set(key, Object.freeze({
      executionId,
      groupId,
      data,
      createdAt: this.clock().toISOString()
    }));

    this.#emit("pipeline.checkpoint.created", { executionId, groupId });
  }

  #propagateMetadata(pipeline, context) {
    return Object.freeze({
      pipelineId: pipeline.id,
      pipelineVersion: pipeline.version,
      executionId: context.executionId,
      mode: pipeline.mode,
      generatedAt: this.clock().toISOString(),
      ...pipeline.metadata,
      ...context.metadata
    });
  }

  async #coordinateCache(step, data, context) {
    if (!this.cacheManager) return data;

    const key = step.key || `${context.pipelineId}:${step.id}`;
    if (step.operation === "read") return this.cacheManager.get(key);
    if (step.operation === "write") {
      await this.cacheManager.set(key, data, step.ttl);
      return data;
    }

    return data;
  }

  #validateStepData(step, data) {
    if (typeof step.validator !== "function") {
      throw new Error(`Validation step ${step.id} requires a validator function.`);
    }

    const valid = step.validator(data);
    if (!valid) throw new Error(`Validation failed for step: ${step.id}`);

    return data;
  }

  async #executeFallback(step, data, context, error) {
    this.#emit("pipeline.step.fallback", {
      executionId: context.executionId,
      stepId: step.id,
      error
    });

    if (typeof step.fallback === "function") {
      return step.fallback(data, this.#extendContext(context, step), error);
    }

    return step.fallback;
  }

  #extendContext(context, step) {
    return Object.freeze({
      ...context,
      step: Object.freeze({
        id: step.id,
        type: step.type,
        metadata: step.metadata || {}
      })
    });
  }

  async #withTimeout(promise, timeoutMs) {
    let timeout;

    const timeoutPromise = new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error(`Execution timeout after ${timeoutMs}ms`)), timeoutMs);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timeout);
    }
  }

  async #acquireLock(pipelineId, context) {
    if (this.locks.has(pipelineId)) {
      throw new Error(`Pipeline is already locked for execution: ${pipelineId}`);
    }

    this.locks.set(pipelineId, context.executionId);
  }

  #releaseLock(pipelineId, context) {
    if (this.locks.get(pipelineId) === context.executionId) {
      this.locks.delete(pipelineId);
    }
  }

  #storeVersion(pipeline) {
    const list = this.versions.get(pipeline.id) || [];
    list.push(pipeline);
    this.versions.set(pipeline.id, Object.freeze(list));
  }

  #getPipeline(pipelineId) {
    const pipeline = this.pipelines.get(pipelineId);
    if (!pipeline) throw new Error(`Pipeline not found: ${pipelineId}`);
    return pipeline;
  }

  #freezePipeline(pipeline) {
    return Object.freeze({
      ...pipeline,
      steps: Object.freeze(
        pipeline.steps.map(step =>
          Object.freeze({
            ...step,
            dependsOn: Object.freeze(step.dependsOn || []),
            metadata: Object.freeze(step.metadata || {})
          })
        )
      ),
      metadata: Object.freeze(pipeline.metadata || {}),
      retryPolicy: Object.freeze(pipeline.retryPolicy)
    });
  }

  #recordMetrics(pipeline, startedAt, status) {
    const durationMs = this.clock().getTime() - startedAt.getTime();

    this.metricsManager?.record?.("data.pipeline.execution", {
      pipelineId: pipeline.id,
      status,
      durationMs
    });

    this.telemetryManager?.trace?.("data.pipeline.execution", {
      pipelineId: pipeline.id,
      status,
      durationMs
    });
  }

  #emit(eventName, payload) {
    this.eventBus?.emit?.(eventName, Object.freeze({
      event: eventName,
      payload,
      emittedAt: this.clock().toISOString()
    }));

    this.auditManager?.record?.({
      scope: "data-layer",
      action: eventName,
      payload,
      timestamp: this.clock().toISOString()
    });

    this.logger?.info?.(`[DataSourcePipelineEngine] ${eventName}`, payload);
  }

  #delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default DataSourcePipelineEngine;