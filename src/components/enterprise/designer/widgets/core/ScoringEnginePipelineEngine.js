// src/components/enterprise/scoring/core/ScoringEnginePipelineEngine.js

export class ScoringEnginePipelineEngine {
  constructor({
    registry,
    orchestrationEngine,
    normalizationEngine,
    configurationManager,
    telemetry,
    audit,
    governance,
    diagnostics,
    health,
    cache,
    logger
  } = {}) {
    this.registry = registry;
    this.orchestrationEngine = orchestrationEngine;
    this.normalizationEngine = normalizationEngine;
    this.configurationManager = configurationManager;
    this.telemetry = telemetry;
    this.audit = audit;
    this.governance = governance;
    this.diagnostics = diagnostics;
    this.health = health;
    this.cache = cache;
    this.logger = logger || console;

    this.pipelines = new Map();
    this.executions = new Map();
    this.checkpoints = new Map();
    this.extensions = new Map();

    this.locked = false;
  }

  registerPipeline(definition) {
    this.assertPipelineDefinition(definition);

    if (this.pipelines.has(definition.id)) {
      throw new Error(`Pipeline already registered: ${definition.id}`);
    }

    const pipeline = Object.freeze({
      id: definition.id,
      name: definition.name,
      version: definition.version || '1.0.0',
      type: definition.type || 'sequential',
      mode: definition.mode || 'sync',
      stages: definition.stages.map(stage => Object.freeze({ ...stage })),
      routing: definition.routing || {},
      retryPolicy: definition.retryPolicy || { attempts: 1 },
      rollbackPolicy: definition.rollbackPolicy || { enabled: false },
      transactionAware: Boolean(definition.transactionAware),
      metadata: definition.metadata || {},
      createdAt: new Date().toISOString()
    });

    this.pipelines.set(pipeline.id, pipeline);
    this.auditEvent('pipeline.registered', { pipelineId: pipeline.id });

    return pipeline;
  }

  unregisterPipeline(pipelineId) {
    this.assertPipelineExists(pipelineId);
    this.pipelines.delete(pipelineId);
    this.auditEvent('pipeline.unregistered', { pipelineId });
    return true;
  }

  getPipeline(pipelineId) {
    this.assertPipelineExists(pipelineId);
    return this.pipelines.get(pipelineId);
  }

  listPipelines() {
    return Array.from(this.pipelines.values());
  }

  async executePipeline(pipelineId, input = {}, options = {}) {
    this.assertPipelineExists(pipelineId);

    const pipeline = this.pipelines.get(pipelineId);
    const executionId = options.executionId || this.createExecutionId(pipelineId);

    const context = this.createExecutionContext({
      executionId,
      pipeline,
      input,
      options
    });

    this.executions.set(executionId, context);
    this.auditEvent('pipeline.execution.started', {
      pipelineId,
      executionId
    });

    const telemetrySpan = this.startTelemetry('pipeline.execution', context);

    try {
      await this.evaluateGovernance(context);
      await this.evaluateHealth(context);

      const result = await this.executeByPipelineType(pipeline, input, context);

      context.status = 'completed';
      context.completedAt = new Date().toISOString();
      context.result = result;

      this.auditEvent('pipeline.execution.completed', {
        pipelineId,
        executionId
      });

      this.endTelemetry(telemetrySpan, 'success');

      return {
        executionId,
        pipelineId,
        status: context.status,
        result,
        metadata: context.metadata,
        lineage: context.lineage
      };
    } catch (error) {
      context.status = 'failed';
      context.error = this.serializeError(error);
      context.completedAt = new Date().toISOString();

      await this.recoverPipelineExecution(pipeline, context, error);

      this.auditEvent('pipeline.execution.failed', {
        pipelineId,
        executionId,
        error: error.message
      });

      this.endTelemetry(telemetrySpan, 'error', error);
      throw error;
    }
  }

  async executeByPipelineType(pipeline, input, context) {
    switch (pipeline.type) {
      case 'sequential':
        return this.executeSequentialPipeline(pipeline, input, context);

      case 'parallel':
        return this.executeParallelPipeline(pipeline, input, context);

      case 'branching':
        return this.executeBranchingPipeline(pipeline, input, context);

      case 'merge':
        return this.executeMergePipeline(pipeline, input, context);

      case 'conditional':
        return this.executeConditionalPipeline(pipeline, input, context);

      case 'batch':
        return this.executeBatchPipeline(pipeline, input, context);

      case 'streaming':
        return this.executeStreamingPipeline(pipeline, input, context);

      default:
        throw new Error(`Unsupported pipeline type: ${pipeline.type}`);
    }
  }

  async executeSequentialPipeline(pipeline, input, context) {
    const orderedStages = this.resolveExecutionOrder(pipeline.stages);
    let payload = input;

    for (const stage of orderedStages) {
      payload = await this.executeStageWithRetry(stage, payload, context, pipeline);
      this.saveCheckpoint(context, stage, payload);
    }

    return payload;
  }

  async executeParallelPipeline(pipeline, input, context) {
    const orderedStages = this.resolveExecutionOrder(pipeline.stages);

    const results = await Promise.all(
      orderedStages.map(stage =>
        this.executeStageWithRetry(stage, input, context, pipeline)
      )
    );

    return {
      type: 'parallel',
      results
    };
  }

  async executeBranchingPipeline(pipeline, input, context) {
    const branches = pipeline.stages.filter(stage =>
      this.evaluateCondition(stage.condition, input, context)
    );

    if (branches.length === 0) {
      return input;
    }

    const results = [];

    for (const stage of this.resolveExecutionOrder(branches)) {
      results.push(await this.executeStageWithRetry(stage, input, context, pipeline));
    }

    return {
      type: 'branching',
      results
    };
  }

  async executeMergePipeline(pipeline, input, context) {
    const parallelResult = await this.executeParallelPipeline(pipeline, input, context);

    if (typeof pipeline.routing.merge === 'function') {
      return pipeline.routing.merge(parallelResult.results, context);
    }

    return {
      type: 'merge',
      result: parallelResult.results.reduce(
        (accumulator, item) => ({ ...accumulator, ...item }),
        {}
      )
    };
  }

  async executeConditionalPipeline(pipeline, input, context) {
    let payload = input;

    for (const stage of this.resolveExecutionOrder(pipeline.stages)) {
      if (this.evaluateCondition(stage.condition, payload, context)) {
        payload = await this.executeStageWithRetry(stage, payload, context, pipeline);
        this.saveCheckpoint(context, stage, payload);
      }
    }

    return payload;
  }

  async executeBatchPipeline(pipeline, input, context) {
    if (!Array.isArray(input)) {
      throw new Error('Batch pipeline requires array input');
    }

    const results = [];

    for (const item of input) {
      results.push(await this.executeSequentialPipeline(pipeline, item, context));
    }

    return {
      type: 'batch',
      count: results.length,
      results
    };
  }

  async executeStreamingPipeline(pipeline, input, context) {
    if (!input || typeof input[Symbol.asyncIterator] !== 'function') {
      throw new Error('Streaming pipeline requires async iterable input');
    }

    const results = [];

    for await (const chunk of input) {
      results.push(await this.executeSequentialPipeline(pipeline, chunk, context));
    }

    return {
      type: 'streaming',
      count: results.length,
      results
    };
  }

  async executeStageWithRetry(stage, payload, context, pipeline) {
    const attempts = pipeline.retryPolicy?.attempts || 1;
    let lastError;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        return await this.executeStage(stage, payload, context);
      } catch (error) {
        lastError = error;

        this.diagnosticEvent('stage.retry', {
          executionId: context.executionId,
          stageId: stage.id,
          attempt,
          error: error.message
        });

        if (attempt < attempts) {
          await this.delay(pipeline.retryPolicy?.delayMs || 0);
        }
      }
    }

    throw lastError;
  }

  async executeStage(stage, payload, context) {
    this.assertStage(stage);

    const span = this.startTelemetry('pipeline.stage', {
      ...context,
      stageId: stage.id
    });

    this.auditEvent('pipeline.stage.started', {
      executionId: context.executionId,
      stageId: stage.id
    });

    try {
      const normalizedPayload = await this.normalizeStageInput(stage, payload, context);
      const cacheKey = this.createCacheKey(stage, normalizedPayload, context);

      if (stage.cacheable && this.cache?.get) {
        const cached = await this.cache.get(cacheKey);

        if (cached !== undefined && cached !== null) {
          this.endTelemetry(span, 'cache-hit');
          return cached;
        }
      }

      const result = await stage.handler(normalizedPayload, context);

      const normalizedResult = await this.normalizeStageOutput(stage, result, context);

      if (stage.cacheable && this.cache?.set) {
        await this.cache.set(cacheKey, normalizedResult, stage.cacheTtlMs);
      }

      this.propagateStageContext(stage, normalizedResult, context);

      this.auditEvent('pipeline.stage.completed', {
        executionId: context.executionId,
        stageId: stage.id
      });

      this.endTelemetry(span, 'success');

      return normalizedResult;
    } catch (error) {
      this.auditEvent('pipeline.stage.failed', {
        executionId: context.executionId,
        stageId: stage.id,
        error: error.message
      });

      this.endTelemetry(span, 'error', error);
      throw error;
    }
  }

  resolveExecutionOrder(stages) {
    const stageMap = new Map(stages.map(stage => [stage.id, stage]));
    const visited = new Set();
    const visiting = new Set();
    const ordered = [];

    const visit = stage => {
      if (visited.has(stage.id)) return;

      if (visiting.has(stage.id)) {
        throw new Error(`Circular stage dependency detected: ${stage.id}`);
      }

      visiting.add(stage.id);

      for (const dependencyId of stage.dependencies || []) {
        const dependency = stageMap.get(dependencyId);

        if (!dependency) {
          throw new Error(`Missing stage dependency: ${dependencyId}`);
        }

        visit(dependency);
      }

      visiting.delete(stage.id);
      visited.add(stage.id);
      ordered.push(stage);
    };

    stages.forEach(visit);
    return ordered;
  }

  composePipeline(id, pipelineIds, composition = {}) {
    const stages = [];

    for (const pipelineId of pipelineIds) {
      this.assertPipelineExists(pipelineId);
      const pipeline = this.pipelines.get(pipelineId);
      stages.push(...pipeline.stages);
    }

    return this.registerPipeline({
      id,
      name: composition.name || id,
      version: composition.version || '1.0.0',
      type: composition.type || 'sequential',
      mode: composition.mode || 'sync',
      stages,
      routing: composition.routing || {},
      retryPolicy: composition.retryPolicy,
      rollbackPolicy: composition.rollbackPolicy,
      transactionAware: composition.transactionAware,
      metadata: {
        composed: true,
        sourcePipelines: pipelineIds,
        ...(composition.metadata || {})
      }
    });
  }

  schedulePipeline(pipelineId, scheduler, scheduleDefinition, input = {}, options = {}) {
    this.assertPipelineExists(pipelineId);

    if (!scheduler || typeof scheduler.schedule !== 'function') {
      throw new Error('Valid scheduler is required');
    }

    return scheduler.schedule(scheduleDefinition, () =>
      this.executePipeline(pipelineId, input, options)
    );
  }

  saveCheckpoint(context, stage, payload) {
    const checkpoint = {
      executionId: context.executionId,
      stageId: stage.id,
      payload,
      timestamp: new Date().toISOString()
    };

    this.checkpoints.set(`${context.executionId}:${stage.id}`, checkpoint);
    context.checkpoints.push(checkpoint);

    return checkpoint;
  }

  async recoverPipelineExecution(pipeline, context, error) {
    if (pipeline.rollbackPolicy?.enabled) {
      await this.rollbackPipeline(context);
    }

    this.diagnosticEvent('pipeline.recovery', {
      executionId: context.executionId,
      pipelineId: pipeline.id,
      error: error.message
    });
  }

  async rollbackPipeline(context) {
    const checkpoints = [...context.checkpoints].reverse();

    for (const checkpoint of checkpoints) {
      const stage = context.pipeline.stages.find(item => item.id === checkpoint.stageId);

      if (stage && typeof stage.rollback === 'function') {
        await stage.rollback(checkpoint.payload, context);
      }
    }

    context.rollbackCompleted = true;
  }

  registerExtension(name, extension) {
    if (!name || !extension) {
      throw new Error('Extension name and implementation are required');
    }

    this.extensions.set(name, extension);

    return extension;
  }

  getExtension(name) {
    return this.extensions.get(name);
  }

  async normalizeStageInput(stage, payload, context) {
    if (typeof stage.normalizeInput === 'function') {
      return stage.normalizeInput(payload, context);
    }

    if (this.normalizationEngine?.normalize) {
      return this.normalizationEngine.normalize(payload, {
        scope: 'scoring.pipeline.stage.input',
        stageId: stage.id,
        context
      });
    }

    return payload;
  }

  async normalizeStageOutput(stage, payload, context) {
    if (typeof stage.normalizeOutput === 'function') {
      return stage.normalizeOutput(payload, context);
    }

    if (this.normalizationEngine?.normalize) {
      return this.normalizationEngine.normalize(payload, {
        scope: 'scoring.pipeline.stage.output',
        stageId: stage.id,
        context
      });
    }

    return payload;
  }

  propagateStageContext(stage, result, context) {
    context.metadata.stages[stage.id] = {
      completedAt: new Date().toISOString(),
      metadata: stage.metadata || {}
    };

    context.lineage.push({
      stageId: stage.id,
      timestamp: new Date().toISOString(),
      inputType: typeof result,
      metadata: stage.metadata || {}
    });
  }

  createExecutionContext({ executionId, pipeline, input, options }) {
    return {
      executionId,
      pipelineId: pipeline.id,
      pipeline,
      status: 'running',
      input,
      options,
      metadata: {
        pipelineId: pipeline.id,
        pipelineVersion: pipeline.version,
        stages: {},
        ...(options.metadata || {})
      },
      lineage: [],
      telemetry: [],
      checkpoints: [],
      startedAt: new Date().toISOString(),
      completedAt: null,
      result: null,
      error: null
    };
  }

  evaluateCondition(condition, payload, context) {
    if (!condition) return true;

    if (typeof condition === 'function') {
      return Boolean(condition(payload, context));
    }

    if (typeof condition === 'boolean') {
      return condition;
    }

    throw new Error('Invalid pipeline condition');
  }

  async evaluateGovernance(context) {
    if (this.governance?.evaluate) {
      await this.governance.evaluate({
        scope: 'scoring.pipeline.execution',
        context
      });
    }
  }

  async evaluateHealth(context) {
    if (this.health?.check) {
      await this.health.check({
        scope: 'scoring.pipeline.execution',
        context
      });
    }
  }

  startTelemetry(name, payload) {
    if (this.telemetry?.startSpan) {
      return this.telemetry.startSpan(name, payload);
    }

    return {
      name,
      startedAt: Date.now()
    };
  }

  endTelemetry(span, status, error = null) {
    if (this.telemetry?.endSpan) {
      this.telemetry.endSpan(span, {
        status,
        error: error ? this.serializeError(error) : null
      });
    }
  }

  auditEvent(event, payload) {
    if (this.audit?.record) {
      this.audit.record(event, payload);
      return;
    }

    if (this.logger?.debug) {
      this.logger.debug(`[AUDIT] ${event}`, payload);
    }
  }

  diagnosticEvent(event, payload) {
    if (this.diagnostics?.record) {
      this.diagnostics.record(event, payload);
      return;
    }

    if (this.logger?.warn) {
      this.logger.warn(`[DIAGNOSTIC] ${event}`, payload);
    }
  }

  createExecutionId(pipelineId) {
    return `${pipelineId}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  }

  createCacheKey(stage, payload, context) {
    return [
      'scoring-pipeline-stage',
      context.pipelineId,
      stage.id,
      JSON.stringify(payload)
    ].join(':');
  }

  serializeError(error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack
    };
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  assertPipelineDefinition(definition) {
    if (!definition || typeof definition !== 'object') {
      throw new Error('Pipeline definition is required');
    }

    if (!definition.id) {
      throw new Error('Pipeline id is required');
    }

    if (!Array.isArray(definition.stages)) {
      throw new Error('Pipeline stages must be an array');
    }

    definition.stages.forEach(stage => this.assertStage(stage));
  }

  assertPipelineExists(pipelineId) {
    if (!this.pipelines.has(pipelineId)) {
      throw new Error(`Pipeline not found: ${pipelineId}`);
    }
  }

  assertStage(stage) {
    if (!stage || typeof stage !== 'object') {
      throw new Error('Stage definition is required');
    }

    if (!stage.id) {
      throw new Error('Stage id is required');
    }

    if (typeof stage.handler !== 'function') {
      throw new Error(`Stage handler is required: ${stage.id}`);
    }

    if (stage.dependencies && !Array.isArray(stage.dependencies)) {
      throw new Error(`Stage dependencies must be an array: ${stage.id}`);
    }
  }
}

export default ScoringEnginePipelineEngine;