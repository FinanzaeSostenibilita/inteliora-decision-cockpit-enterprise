/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Integration Pipeline
 *
 * Path:
 * src/components/enterprise/designer/engine/integration/EnterpriseIntegrationPipeline.js
 */

'use strict';

export const PIPELINE_VERSION = '2.0.0';

export const PipelineStatus = Object.freeze({
  IDLE: 'idle',
  INITIALIZING: 'initializing',
  READY: 'ready',
  RUNNING: 'running',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  DISPOSED: 'disposed',
});

export const PipelineStageType = Object.freeze({
  SOURCE: 'source',
  EXTRACT: 'extract',
  TRANSFORM: 'transform',
  VALIDATE: 'validate',
  ENRICH: 'enrich',
  MAP: 'map',
  ROUTE: 'route',
  LOAD: 'load',
  SINK: 'sink',
  CUSTOM: 'custom',
});

export const PipelineExecutionMode = Object.freeze({
  SEQUENTIAL: 'sequential',
  PARALLEL: 'parallel',
  DAG: 'dag',
});

export const PipelineErrorStrategy = Object.freeze({
  FAIL_FAST: 'fail_fast',
  CONTINUE: 'continue',
  RETRY: 'retry',
  COMPENSATE: 'compensate',
});

export class EnterprisePipelineError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterprisePipelineError';
    this.code = details.code || 'PIPELINE_ERROR';
    this.pipelineId = details.pipelineId || null;
    this.stageId = details.stageId || null;
    this.cause = details.cause || null;
    this.context = details.context || {};
    this.timestamp = new Date().toISOString();
  }
}

export class EnterprisePipelineContext {
  constructor(initial = {}) {
    this.id = initial.id || EnterpriseIntegrationPipeline.createId('ctx');
    this.correlationId = initial.correlationId || EnterpriseIntegrationPipeline.createId('corr');
    this.tenantId = initial.tenantId || null;
    this.userId = initial.userId || null;
    this.input = initial.input ?? null;
    this.output = initial.output ?? null;
    this.metadata = { ...(initial.metadata || {}) };
    this.variables = new Map(Object.entries(initial.variables || {}));
    this.audit = [];
    this.errors = [];
    this.startedAt = null;
    this.finishedAt = null;
  }

  set(key, value) {
    this.variables.set(key, value);
    return this;
  }

  get(key, fallback = undefined) {
    return this.variables.has(key) ? this.variables.get(key) : fallback;
  }

  addAudit(entry) {
    this.audit.push({
      timestamp: new Date().toISOString(),
      ...entry,
    });
    return this;
  }

  addError(error) {
    this.errors.push({
      message: error?.message || String(error),
      name: error?.name || 'Error',
      code: error?.code || 'UNKNOWN',
      stageId: error?.stageId || null,
      timestamp: new Date().toISOString(),
    });
    return this;
  }

  toJSON() {
    return {
      id: this.id,
      correlationId: this.correlationId,
      tenantId: this.tenantId,
      userId: this.userId,
      input: this.input,
      output: this.output,
      metadata: this.metadata,
      variables: Object.fromEntries(this.variables),
      audit: this.audit,
      errors: this.errors,
      startedAt: this.startedAt,
      finishedAt: this.finishedAt,
    };
  }
}

export class EnterprisePipelineStage {
  constructor(config = {}) {
    if (!config.id) {
      throw new EnterprisePipelineError('Pipeline stage requires an id.', {
        code: 'STAGE_ID_REQUIRED',
      });
    }

    if (typeof config.handler !== 'function') {
      throw new EnterprisePipelineError(`Pipeline stage "${config.id}" requires a handler function.`, {
        code: 'STAGE_HANDLER_REQUIRED',
        stageId: config.id,
      });
    }

    this.id = config.id;
    this.name = config.name || config.id;
    this.type = config.type || PipelineStageType.CUSTOM;
    this.enabled = config.enabled !== false;
    this.handler = config.handler;
    this.condition = config.condition || null;
    this.timeoutMs = Number(config.timeoutMs || 0);
    this.retry = {
      attempts: Number(config.retry?.attempts || 0),
      delayMs: Number(config.retry?.delayMs || 250),
      backoff: Number(config.retry?.backoff || 1.5),
    };
    this.dependsOn = Array.isArray(config.dependsOn) ? [...config.dependsOn] : [];
    this.compensate = typeof config.compensate === 'function' ? config.compensate : null;
    this.metadata = { ...(config.metadata || {}) };
  }

  async shouldRun(context) {
    if (!this.enabled) return false;
    if (!this.condition) return true;
    return Boolean(await this.condition(context, this));
  }

  async execute(context, payload, helpers = {}) {
    let attempt = 0;
    let delay = this.retry.delayMs;

    while (true) {
      try {
        const execution = this.handler(payload, context, helpers, this);

        if (this.timeoutMs > 0) {
          return await EnterpriseIntegrationPipeline.withTimeout(
            execution,
            this.timeoutMs,
            `Stage "${this.id}" timed out after ${this.timeoutMs}ms.`,
          );
        }

        return await execution;
      } catch (error) {
        if (attempt >= this.retry.attempts) {
          throw new EnterprisePipelineError(`Stage "${this.id}" failed.`, {
            code: 'STAGE_EXECUTION_FAILED',
            stageId: this.id,
            cause: error,
            context: { attempt },
          });
        }

        attempt += 1;
        await EnterpriseIntegrationPipeline.sleep(delay);
        delay *= this.retry.backoff;
      }
    }
  }
}

export class EnterpriseIntegrationPipeline {
  constructor(config = {}) {
    this.id = config.id || EnterpriseIntegrationPipeline.createId('pipe');
    this.name = config.name || this.id;
    this.version = config.version || PIPELINE_VERSION;
    this.mode = config.mode || PipelineExecutionMode.SEQUENTIAL;
    this.errorStrategy = config.errorStrategy || PipelineErrorStrategy.FAIL_FAST;
    this.status = PipelineStatus.IDLE;

    this.stages = new Map();
    this.hooks = {
      beforePipeline: [],
      afterPipeline: [],
      beforeStage: [],
      afterStage: [],
      onError: [],
      onStatusChange: [],
    };

    this.metrics = {
      executions: 0,
      successes: 0,
      failures: 0,
      cancellations: 0,
      totalDurationMs: 0,
      lastDurationMs: 0,
      stageMetrics: {},
    };

    this.currentExecution = null;
    this.abortController = null;
    this.metadata = { ...(config.metadata || {}) };
    this.logger = config.logger || console;

    if (Array.isArray(config.stages)) {
      config.stages.forEach((stage) => this.addStage(stage));
    }

    if (config.hooks) {
      Object.entries(config.hooks).forEach(([name, handlers]) => {
        if (Array.isArray(handlers)) handlers.forEach((handler) => this.on(name, handler));
        else if (typeof handlers === 'function') this.on(name, handlers);
      });
    }
  }

  addStage(stageConfig) {
    const stage = stageConfig instanceof EnterprisePipelineStage
      ? stageConfig
      : new EnterprisePipelineStage(stageConfig);

    if (this.stages.has(stage.id)) {
      throw new EnterprisePipelineError(`Duplicate pipeline stage id "${stage.id}".`, {
        code: 'DUPLICATE_STAGE_ID',
        pipelineId: this.id,
        stageId: stage.id,
      });
    }

    this.stages.set(stage.id, stage);
    this.metrics.stageMetrics[stage.id] = {
      executions: 0,
      successes: 0,
      failures: 0,
      skipped: 0,
      totalDurationMs: 0,
      lastDurationMs: 0,
    };

    return this;
  }

  removeStage(stageId) {
    this.stages.delete(stageId);
    delete this.metrics.stageMetrics[stageId];
    return this;
  }

  on(hookName, handler) {
    if (!this.hooks[hookName]) {
      throw new EnterprisePipelineError(`Unknown pipeline hook "${hookName}".`, {
        code: 'UNKNOWN_PIPELINE_HOOK',
        pipelineId: this.id,
      });
    }

    if (typeof handler !== 'function') {
      throw new EnterprisePipelineError(`Hook "${hookName}" must be a function.`, {
        code: 'INVALID_PIPELINE_HOOK',
        pipelineId: this.id,
      });
    }

    this.hooks[hookName].push(handler);
    return this;
  }

  async initialize() {
    this.assertNotDisposed();
    this.setStatus(PipelineStatus.INITIALIZING);
    this.validate();
    this.setStatus(PipelineStatus.READY);
    return this;
  }

  validate() {
    const stageIds = new Set(this.stages.keys());

    for (const stage of this.stages.values()) {
      for (const dependency of stage.dependsOn) {
        if (!stageIds.has(dependency)) {
          throw new EnterprisePipelineError(
            `Stage "${stage.id}" depends on missing stage "${dependency}".`,
            {
              code: 'MISSING_STAGE_DEPENDENCY',
              pipelineId: this.id,
              stageId: stage.id,
            },
          );
        }
      }
    }

    if (this.mode === PipelineExecutionMode.DAG) {
      this.assertAcyclic();
    }

    return true;
  }

  async execute(input, options = {}) {
    this.assertNotDisposed();

    if (this.status === PipelineStatus.IDLE) {
      await this.initialize();
    }

    if (![PipelineStatus.READY, PipelineStatus.COMPLETED, PipelineStatus.FAILED, PipelineStatus.CANCELLED].includes(this.status)) {
      throw new EnterprisePipelineError(`Pipeline cannot execute from status "${this.status}".`, {
        code: 'INVALID_PIPELINE_STATUS',
        pipelineId: this.id,
      });
    }

    const context = options.context instanceof EnterprisePipelineContext
      ? options.context
      : new EnterprisePipelineContext({
          ...(options.context || {}),
          input,
          metadata: {
            ...(options.context?.metadata || {}),
            ...(options.metadata || {}),
          },
        });

    this.abortController = new AbortController();
    this.currentExecution = {
      id: EnterpriseIntegrationPipeline.createId('exec'),
      startedAt: Date.now(),
      context,
    };

    context.startedAt = new Date().toISOString();
    context.input = input;

    this.metrics.executions += 1;
    this.setStatus(PipelineStatus.RUNNING);

    let payload = input;

    try {
      await this.runHooks('beforePipeline', { context, payload });

      if (this.mode === PipelineExecutionMode.SEQUENTIAL) {
        payload = await this.executeSequential(payload, context);
      } else if (this.mode === PipelineExecutionMode.PARALLEL) {
        payload = await this.executeParallel(payload, context);
      } else if (this.mode === PipelineExecutionMode.DAG) {
        payload = await this.executeDag(payload, context);
      } else {
        throw new EnterprisePipelineError(`Unsupported pipeline mode "${this.mode}".`, {
          code: 'UNSUPPORTED_PIPELINE_MODE',
          pipelineId: this.id,
        });
      }

      context.output = payload;
      context.finishedAt = new Date().toISOString();

      await this.runHooks('afterPipeline', { context, payload });

      this.completeMetrics(true);
      this.setStatus(PipelineStatus.COMPLETED);

      return {
        pipelineId: this.id,
        executionId: this.currentExecution.id,
        status: PipelineStatus.COMPLETED,
        output: payload,
        context: context.toJSON(),
        metrics: this.getMetrics(),
      };
    } catch (error) {
      context.addError(error);
      await this.runHooks('onError', { context, payload, error });

      this.completeMetrics(false);
      this.setStatus(
        error?.code === 'PIPELINE_CANCELLED'
          ? PipelineStatus.CANCELLED
          : PipelineStatus.FAILED,
      );

      if (error?.code === 'PIPELINE_CANCELLED') {
        this.metrics.cancellations += 1;
      } else {
        this.metrics.failures += 1;
      }

      throw error instanceof EnterprisePipelineError
        ? error
        : new EnterprisePipelineError('Pipeline execution failed.', {
            code: 'PIPELINE_EXECUTION_FAILED',
            pipelineId: this.id,
            cause: error,
          });
    } finally {
      this.currentExecution = null;
      this.abortController = null;
    }
  }

  async executeSequential(payload, context) {
    let currentPayload = payload;

    for (const stage of this.stages.values()) {
      this.throwIfCancelled();

      if (!(await stage.shouldRun(context))) {
        this.updateStageMetric(stage.id, 'skipped', 0);
        context.addAudit({ stageId: stage.id, event: 'stage_skipped' });
        continue;
      }

      currentPayload = await this.executeStage(stage, currentPayload, context);
    }

    return currentPayload;
  }

  async executeParallel(payload, context) {
    const results = await Promise.all(
      [...this.stages.values()].map(async (stage) => {
        this.throwIfCancelled();

        if (!(await stage.shouldRun(context))) {
          this.updateStageMetric(stage.id, 'skipped', 0);
          return { stageId: stage.id, skipped: true, output: payload };
        }

        const output = await this.executeStage(stage, payload, context);
        return { stageId: stage.id, output };
      }),
    );

    return {
      input: payload,
      results,
    };
  }

  async executeDag(payload, context) {
    const ordered = this.topologicalSort();
    const outputs = new Map();
    outputs.set('__input__', payload);

    for (const stage of ordered) {
      this.throwIfCancelled();

      if (!(await stage.shouldRun(context))) {
        this.updateStageMetric(stage.id, 'skipped', 0);
        continue;
      }

      const dependencyPayload = stage.dependsOn.length
        ? Object.fromEntries(stage.dependsOn.map((id) => [id, outputs.get(id)]))
        : outputs.get('__input__');

      const output = await this.executeStage(stage, dependencyPayload, context);
      outputs.set(stage.id, output);
    }

    const lastStage = ordered[ordered.length - 1];
    return lastStage ? outputs.get(lastStage.id) : payload;
  }

  async executeStage(stage, payload, context) {
    const startedAt = Date.now();

    try {
      await this.runHooks('beforeStage', { context, payload, stage });

      context.addAudit({
        stageId: stage.id,
        event: 'stage_started',
        type: stage.type,
      });

      const output = await stage.execute(context, payload, {
        signal: this.abortController?.signal,
        pipeline: this,
        logger: this.logger,
      });

      const durationMs = Date.now() - startedAt;
      this.updateStageMetric(stage.id, 'successes', durationMs);

      context.addAudit({
        stageId: stage.id,
        event: 'stage_completed',
        durationMs,
      });

      await this.runHooks('afterStage', {
        context,
        payload,
        output,
        stage,
        durationMs,
      });

      return output;
    } catch (error) {
      const durationMs = Date.now() - startedAt;
      this.updateStageMetric(stage.id, 'failures', durationMs);

      context.addError(error);

      if (this.errorStrategy === PipelineErrorStrategy.CONTINUE) {
        return payload;
      }

      if (this.errorStrategy === PipelineErrorStrategy.COMPENSATE && stage.compensate) {
        await stage.compensate(payload, context, error);
      }

      throw error;
    }
  }

  pause() {
    if (this.status === PipelineStatus.RUNNING) {
      this.setStatus(PipelineStatus.PAUSED);
    }
    return this;
  }

  resume() {
    if (this.status === PipelineStatus.PAUSED) {
      this.setStatus(PipelineStatus.RUNNING);
    }
    return this;
  }

  cancel(reason = 'Pipeline cancelled.') {
    if (this.abortController) {
      this.abortController.abort(reason);
    }

    this.setStatus(PipelineStatus.CANCELLED);
    return this;
  }

  dispose() {
    if (this.abortController) {
      this.abortController.abort('Pipeline disposed.');
    }

    this.stages.clear();
    this.currentExecution = null;
    this.abortController = null;
    this.setStatus(PipelineStatus.DISPOSED);
  }

  setStatus(nextStatus) {
    const previousStatus = this.status;
    this.status = nextStatus;

    this.runHooks('onStatusChange', {
      pipeline: this,
      previousStatus,
      nextStatus,
    }).catch((error) => {
      this.logger?.warn?.('Pipeline status hook failed.', error);
    });
  }

  async runHooks(hookName, payload) {
    const handlers = this.hooks[hookName] || [];

    for (const handler of handlers) {
      await handler({
        pipeline: this,
        ...payload,
      });
    }
  }

  updateStageMetric(stageId, field, durationMs) {
    const metric = this.metrics.stageMetrics[stageId];
    if (!metric) return;

    metric.executions += field === 'skipped' ? 0 : 1;
    metric[field] += 1;
    metric.lastDurationMs = durationMs;
    metric.totalDurationMs += durationMs;
  }

  completeMetrics(success) {
    const durationMs = this.currentExecution
      ? Date.now() - this.currentExecution.startedAt
      : 0;

    this.metrics.lastDurationMs = durationMs;
    this.metrics.totalDurationMs += durationMs;

    if (success) {
      this.metrics.successes += 1;
    }
  }

  getMetrics() {
    return JSON.parse(JSON.stringify(this.metrics));
  }

  getStatus() {
    return this.status;
  }

  getStage(stageId) {
    return this.stages.get(stageId) || null;
  }

  listStages() {
    return [...this.stages.values()].map((stage) => ({
      id: stage.id,
      name: stage.name,
      type: stage.type,
      enabled: stage.enabled,
      dependsOn: [...stage.dependsOn],
      metadata: { ...stage.metadata },
    }));
  }

  topologicalSort() {
    const visited = new Set();
    const visiting = new Set();
    const result = [];

    const visit = (stage) => {
      if (visited.has(stage.id)) return;

      if (visiting.has(stage.id)) {
        throw new EnterprisePipelineError(`Circular dependency detected at stage "${stage.id}".`, {
          code: 'CIRCULAR_STAGE_DEPENDENCY',
          pipelineId: this.id,
          stageId: stage.id,
        });
      }

      visiting.add(stage.id);

      for (const dependencyId of stage.dependsOn) {
        const dependency = this.stages.get(dependencyId);
        if (dependency) visit(dependency);
      }

      visiting.delete(stage.id);
      visited.add(stage.id);
      result.push(stage);
    };

    for (const stage of this.stages.values()) {
      visit(stage);
    }

    return result;
  }

  assertAcyclic() {
    this.topologicalSort();
  }

  throwIfCancelled() {
    if (this.abortController?.signal?.aborted) {
      throw new EnterprisePipelineError('Pipeline execution cancelled.', {
        code: 'PIPELINE_CANCELLED',
        pipelineId: this.id,
      });
    }
  }

  assertNotDisposed() {
    if (this.status === PipelineStatus.DISPOSED) {
      throw new EnterprisePipelineError('Pipeline has been disposed.', {
        code: 'PIPELINE_DISPOSED',
        pipelineId: this.id,
      });
    }
  }

  static create(config = {}) {
    return new EnterpriseIntegrationPipeline(config);
  }

  static stage(config = {}) {
    return new EnterprisePipelineStage(config);
  }

  static context(config = {}) {
    return new EnterprisePipelineContext(config);
  }

  static sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  static withTimeout(promise, timeoutMs, message) {
    let timeout;

    const timeoutPromise = new Promise((_, reject) => {
      timeout = setTimeout(() => {
        reject(new EnterprisePipelineError(message, {
          code: 'PIPELINE_TIMEOUT',
        }));
      }, timeoutMs);
    });

    return Promise.race([Promise.resolve(promise), timeoutPromise]).finally(() => {
      clearTimeout(timeout);
    });
  }

  static createId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default EnterpriseIntegrationPipeline;