/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Integration Engine
 *
 * Core orchestration engine for enterprise integrations.
 *
 * Responsibilities:
 * - Integration lifecycle orchestration
 * - Connector registration and execution
 * - Adapter coordination
 * - Pipeline execution
 * - Data ingress / egress control
 * - Runtime-safe execution boundaries
 * - Enterprise-grade diagnostics hooks
 * - Security-aware integration execution
 */

const INTEGRATION_ENGINE_VERSION = '2.0.0';

export const ENTERPRISE_INTEGRATION_ENGINE_STATUS = Object.freeze({
  CREATED: 'created',
  INITIALIZING: 'initializing',
  READY: 'ready',
  RUNNING: 'running',
  PAUSED: 'paused',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  FAILED: 'failed',
  DISPOSED: 'disposed',
});

export const ENTERPRISE_INTEGRATION_EXECUTION_MODE = Object.freeze({
  SYNC: 'sync',
  ASYNC: 'async',
  BATCH: 'batch',
  STREAM: 'stream',
  SCHEDULED: 'scheduled',
});

export const ENTERPRISE_INTEGRATION_DIRECTION = Object.freeze({
  INBOUND: 'inbound',
  OUTBOUND: 'outbound',
  BIDIRECTIONAL: 'bidirectional',
});

export const ENTERPRISE_INTEGRATION_PRIORITY = Object.freeze({
  LOW: 25,
  NORMAL: 50,
  HIGH: 75,
  CRITICAL: 100,
});

export class EnterpriseIntegrationEngine {
  constructor(options = {}) {
    this.id = options.id || this.#createId();
    this.name = options.name || 'EnterpriseIntegrationEngine';
    this.version = INTEGRATION_ENGINE_VERSION;

    this.status = ENTERPRISE_INTEGRATION_ENGINE_STATUS.CREATED;

    this.runtime = options.runtime || null;
    this.container = options.container || null;
    this.scheduler = options.scheduler || null;
    this.events = options.events || null;
    this.metrics = options.metrics || null;
    this.diagnostics = options.diagnostics || null;
    this.security = options.security || null;
    this.configuration = options.configuration || null;

    this.connectors = new Map();
    this.adapters = new Map();
    this.pipelines = new Map();
    this.executions = new Map();

    this.options = Object.freeze({
      strictMode: options.strictMode !== false,
      allowParallelExecutions: options.allowParallelExecutions !== false,
      maxConcurrentExecutions: Number.isInteger(options.maxConcurrentExecutions)
        ? options.maxConcurrentExecutions
        : 16,
      defaultTimeoutMs: Number.isInteger(options.defaultTimeoutMs)
        ? options.defaultTimeoutMs
        : 30000,
      enableMetrics: options.enableMetrics !== false,
      enableDiagnostics: options.enableDiagnostics !== false,
      enableSecurity: options.enableSecurity !== false,
      failFast: options.failFast !== false,
    });

    this.createdAt = new Date().toISOString();
    this.initializedAt = null;
    this.startedAt = null;
    this.stoppedAt = null;
    this.disposedAt = null;
  }

  async initialize() {
    this.#assertNotDisposed();

    if (this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.READY) {
      return this.#snapshot();
    }

    this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.INITIALIZING);

    try {
      await this.#emit('integration.engine.initializing', this.#snapshot());

      this.initializedAt = new Date().toISOString();

      this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.READY);

      await this.#emit('integration.engine.ready', this.#snapshot());

      return this.#snapshot();
    } catch (error) {
      this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.FAILED);
      await this.#recordError('initialize', error);
      throw error;
    }
  }

  async start() {
    this.#assertNotDisposed();

    if (this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.CREATED) {
      await this.initialize();
    }

    if (
      this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.RUNNING ||
      this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.PAUSED
    ) {
      return this.#snapshot();
    }

    this.#requireStatus([
      ENTERPRISE_INTEGRATION_ENGINE_STATUS.READY,
      ENTERPRISE_INTEGRATION_ENGINE_STATUS.STOPPED,
    ]);

    this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.RUNNING);
    this.startedAt = new Date().toISOString();
    this.stoppedAt = null;

    await this.#emit('integration.engine.started', this.#snapshot());

    return this.#snapshot();
  }

  async pause() {
    this.#assertNotDisposed();
    this.#requireStatus([ENTERPRISE_INTEGRATION_ENGINE_STATUS.RUNNING]);

    this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.PAUSED);

    await this.#emit('integration.engine.paused', this.#snapshot());

    return this.#snapshot();
  }

  async resume() {
    this.#assertNotDisposed();
    this.#requireStatus([ENTERPRISE_INTEGRATION_ENGINE_STATUS.PAUSED]);

    this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.RUNNING);

    await this.#emit('integration.engine.resumed', this.#snapshot());

    return this.#snapshot();
  }

  async stop() {
    this.#assertNotDisposed();

    if (
      this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.STOPPED ||
      this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.CREATED
    ) {
      return this.#snapshot();
    }

    this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.STOPPING);

    await this.#emit('integration.engine.stopping', this.#snapshot());

    for (const execution of this.executions.values()) {
      if (execution.abortController && !execution.abortController.signal.aborted) {
        execution.abortController.abort();
      }
    }

    this.executions.clear();
    this.stoppedAt = new Date().toISOString();

    this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.STOPPED);

    await this.#emit('integration.engine.stopped', this.#snapshot());

    return this.#snapshot();
  }

  async dispose() {
    if (this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.DISPOSED) {
      return this.#snapshot();
    }

    await this.stop();

    this.connectors.clear();
    this.adapters.clear();
    this.pipelines.clear();
    this.executions.clear();

    this.disposedAt = new Date().toISOString();
    this.#setStatus(ENTERPRISE_INTEGRATION_ENGINE_STATUS.DISPOSED);

    await this.#emit('integration.engine.disposed', this.#snapshot());

    return this.#snapshot();
  }

  registerConnector(connector) {
    this.#assertNotDisposed();
    this.#assertObject(connector, 'connector');
    this.#assertString(connector.id, 'connector.id');

    if (this.connectors.has(connector.id)) {
      throw new Error(`Integration connector already registered: ${connector.id}`);
    }

    this.connectors.set(connector.id, {
      ...connector,
      registeredAt: new Date().toISOString(),
    });

    this.#emitSync('integration.connector.registered', {
      engineId: this.id,
      connectorId: connector.id,
    });

    return this.getConnector(connector.id);
  }

  unregisterConnector(connectorId) {
    this.#assertNotDisposed();
    this.#assertString(connectorId, 'connectorId');

    const removed = this.connectors.delete(connectorId);

    if (removed) {
      this.#emitSync('integration.connector.unregistered', {
        engineId: this.id,
        connectorId,
      });
    }

    return removed;
  }

  getConnector(connectorId) {
    this.#assertString(connectorId, 'connectorId');
    return this.connectors.get(connectorId) || null;
  }

  listConnectors() {
    return Array.from(this.connectors.values());
  }

  registerAdapter(adapter) {
    this.#assertNotDisposed();
    this.#assertObject(adapter, 'adapter');
    this.#assertString(adapter.id, 'adapter.id');

    if (this.adapters.has(adapter.id)) {
      throw new Error(`Integration adapter already registered: ${adapter.id}`);
    }

    this.adapters.set(adapter.id, {
      ...adapter,
      registeredAt: new Date().toISOString(),
    });

    this.#emitSync('integration.adapter.registered', {
      engineId: this.id,
      adapterId: adapter.id,
    });

    return this.getAdapter(adapter.id);
  }

  unregisterAdapter(adapterId) {
    this.#assertNotDisposed();
    this.#assertString(adapterId, 'adapterId');

    const removed = this.adapters.delete(adapterId);

    if (removed) {
      this.#emitSync('integration.adapter.unregistered', {
        engineId: this.id,
        adapterId,
      });
    }

    return removed;
  }

  getAdapter(adapterId) {
    this.#assertString(adapterId, 'adapterId');
    return this.adapters.get(adapterId) || null;
  }

  listAdapters() {
    return Array.from(this.adapters.values());
  }

  registerPipeline(pipeline) {
    this.#assertNotDisposed();
    this.#assertObject(pipeline, 'pipeline');
    this.#assertString(pipeline.id, 'pipeline.id');

    if (this.pipelines.has(pipeline.id)) {
      throw new Error(`Integration pipeline already registered: ${pipeline.id}`);
    }

    const normalizedPipeline = {
      id: pipeline.id,
      name: pipeline.name || pipeline.id,
      description: pipeline.description || '',
      direction:
        pipeline.direction || ENTERPRISE_INTEGRATION_DIRECTION.BIDIRECTIONAL,
      mode: pipeline.mode || ENTERPRISE_INTEGRATION_EXECUTION_MODE.ASYNC,
      priority: pipeline.priority || ENTERPRISE_INTEGRATION_PRIORITY.NORMAL,
      connectorId: pipeline.connectorId || null,
      adapterId: pipeline.adapterId || null,
      steps: Array.isArray(pipeline.steps) ? pipeline.steps : [],
      metadata: pipeline.metadata || {},
      execute: pipeline.execute,
      registeredAt: new Date().toISOString(),
    };

    if (
      normalizedPipeline.connectorId &&
      !this.connectors.has(normalizedPipeline.connectorId)
    ) {
      throw new Error(
        `Pipeline references unknown connector: ${normalizedPipeline.connectorId}`,
      );
    }

    if (
      normalizedPipeline.adapterId &&
      !this.adapters.has(normalizedPipeline.adapterId)
    ) {
      throw new Error(
        `Pipeline references unknown adapter: ${normalizedPipeline.adapterId}`,
      );
    }

    if (
      typeof normalizedPipeline.execute !== 'function' &&
      normalizedPipeline.steps.length === 0
    ) {
      throw new Error(
        `Pipeline must provide either execute(context) or at least one executable step: ${pipeline.id}`,
      );
    }

    this.pipelines.set(normalizedPipeline.id, normalizedPipeline);

    this.#emitSync('integration.pipeline.registered', {
      engineId: this.id,
      pipelineId: normalizedPipeline.id,
    });

    return this.getPipeline(normalizedPipeline.id);
  }

  unregisterPipeline(pipelineId) {
    this.#assertNotDisposed();
    this.#assertString(pipelineId, 'pipelineId');

    const removed = this.pipelines.delete(pipelineId);

    if (removed) {
      this.#emitSync('integration.pipeline.unregistered', {
        engineId: this.id,
        pipelineId,
      });
    }

    return removed;
  }

  getPipeline(pipelineId) {
    this.#assertString(pipelineId, 'pipelineId');
    return this.pipelines.get(pipelineId) || null;
  }

  listPipelines() {
    return Array.from(this.pipelines.values());
  }

  async executePipeline(pipelineId, payload = {}, options = {}) {
    this.#assertNotDisposed();
    this.#requireStatus([ENTERPRISE_INTEGRATION_ENGINE_STATUS.RUNNING]);
    this.#assertString(pipelineId, 'pipelineId');

    const pipeline = this.getPipeline(pipelineId);

    if (!pipeline) {
      throw new Error(`Integration pipeline not found: ${pipelineId}`);
    }

    if (
      !this.options.allowParallelExecutions &&
      this.executions.size > 0
    ) {
      throw new Error('Parallel integration executions are disabled');
    }

    if (this.executions.size >= this.options.maxConcurrentExecutions) {
      throw new Error(
        `Maximum concurrent integration executions reached: ${this.options.maxConcurrentExecutions}`,
      );
    }

    const executionId = options.executionId || this.#createId('integration-exec');
    const abortController = new AbortController();

    const execution = {
      id: executionId,
      pipelineId,
      status: 'running',
      startedAt: new Date().toISOString(),
      completedAt: null,
      failedAt: null,
      abortController,
    };

    this.executions.set(executionId, execution);

    const timeoutMs = Number.isInteger(options.timeoutMs)
      ? options.timeoutMs
      : this.options.defaultTimeoutMs;

    const context = this.#createExecutionContext({
      executionId,
      pipeline,
      payload,
      options,
      abortController,
    });

    await this.#emit('integration.pipeline.execution.started', {
      engineId: this.id,
      executionId,
      pipelineId,
    });

    const started = performance.now();

    try {
      const result = await this.#withTimeout(
        this.#executePipelineInternal(pipeline, context),
        timeoutMs,
        abortController,
      );

      execution.status = 'completed';
      execution.completedAt = new Date().toISOString();

      this.#recordMetric('integration.pipeline.execution.completed', {
        pipelineId,
        executionId,
        durationMs: performance.now() - started,
      });

      await this.#emit('integration.pipeline.execution.completed', {
        engineId: this.id,
        executionId,
        pipelineId,
        durationMs: performance.now() - started,
      });

      return {
        executionId,
        pipelineId,
        status: execution.status,
        result,
        startedAt: execution.startedAt,
        completedAt: execution.completedAt,
      };
    } catch (error) {
      execution.status = 'failed';
      execution.failedAt = new Date().toISOString();

      await this.#recordError('executePipeline', error, {
        pipelineId,
        executionId,
      });

      await this.#emit('integration.pipeline.execution.failed', {
        engineId: this.id,
        executionId,
        pipelineId,
        error: this.#serializeError(error),
      });

      throw error;
    } finally {
      this.executions.delete(executionId);
    }
  }

  getExecution(executionId) {
    this.#assertString(executionId, 'executionId');
    return this.executions.get(executionId) || null;
  }

  listExecutions() {
    return Array.from(this.executions.values());
  }

  getStatus() {
    return this.#snapshot();
  }

  #createExecutionContext({
    executionId,
    pipeline,
    payload,
    options,
    abortController,
  }) {
    const connector = pipeline.connectorId
      ? this.getConnector(pipeline.connectorId)
      : null;

    const adapter = pipeline.adapterId
      ? this.getAdapter(pipeline.adapterId)
      : null;

    return Object.freeze({
      engine: this,
      engineId: this.id,
      executionId,
      pipeline,
      connector,
      adapter,
      payload,
      options,
      signal: abortController.signal,
      runtime: this.runtime,
      container: this.container,
      scheduler: this.scheduler,
      events: this.events,
      metrics: this.metrics,
      diagnostics: this.diagnostics,
      security: this.security,
      configuration: this.configuration,
      startedAt: new Date().toISOString(),
    });
  }

  async #executePipelineInternal(pipeline, context) {
    if (this.options.enableSecurity && this.security) {
      await this.#authorizeExecution(pipeline, context);
    }

    if (typeof pipeline.execute === 'function') {
      return pipeline.execute(context);
    }

    let currentPayload = context.payload;
    const stepResults = [];

    for (const step of pipeline.steps) {
      if (context.signal.aborted) {
        throw new Error(`Integration execution aborted: ${context.executionId}`);
      }

      if (!step || typeof step.execute !== 'function') {
        throw new Error(`Invalid integration pipeline step in ${pipeline.id}`);
      }

      const stepContext = Object.freeze({
        ...context,
        input: currentPayload,
        step,
      });

      const stepResult = await step.execute(stepContext);

      stepResults.push({
        stepId: step.id || step.name || `step-${stepResults.length + 1}`,
        result: stepResult,
      });

      currentPayload = stepResult;
    }

    return {
      output: currentPayload,
      steps: stepResults,
    };
  }

  async #authorizeExecution(pipeline, context) {
    if (typeof this.security.authorizeIntegrationExecution === 'function') {
      const authorized =
        await this.security.authorizeIntegrationExecution(pipeline, context);

      if (!authorized) {
        throw new Error(`Integration execution denied: ${pipeline.id}`);
      }
    }
  }

  async #withTimeout(promise, timeoutMs, abortController) {
    if (!timeoutMs || timeoutMs <= 0) {
      return promise;
    }

    let timeoutHandle;

    const timeoutPromise = new Promise((_, reject) => {
      timeoutHandle = setTimeout(() => {
        abortController.abort();
        reject(new Error(`Integration execution timeout after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  #setStatus(status) {
    this.status = status;
  }

  #snapshot() {
    return Object.freeze({
      id: this.id,
      name: this.name,
      version: this.version,
      status: this.status,
      connectors: this.connectors.size,
      adapters: this.adapters.size,
      pipelines: this.pipelines.size,
      executions: this.executions.size,
      createdAt: this.createdAt,
      initializedAt: this.initializedAt,
      startedAt: this.startedAt,
      stoppedAt: this.stoppedAt,
      disposedAt: this.disposedAt,
      options: this.options,
    });
  }

  async #emit(eventName, payload) {
    if (this.events && typeof this.events.emit === 'function') {
      await this.events.emit(eventName, payload);
    }
  }

  #emitSync(eventName, payload) {
    if (this.events && typeof this.events.emit === 'function') {
      this.events.emit(eventName, payload);
    }
  }

  #recordMetric(name, payload) {
    if (!this.options.enableMetrics || !this.metrics) {
      return;
    }

    if (typeof this.metrics.record === 'function') {
      this.metrics.record(name, payload);
    }

    if (typeof this.metrics.increment === 'function') {
      this.metrics.increment(name);
    }
  }

  async #recordError(scope, error, metadata = {}) {
    if (
      this.options.enableDiagnostics &&
      this.diagnostics &&
      typeof this.diagnostics.recordError === 'function'
    ) {
      await this.diagnostics.recordError({
        engineId: this.id,
        scope,
        error: this.#serializeError(error),
        metadata,
        timestamp: new Date().toISOString(),
      });
    }
  }

  #serializeError(error) {
    return {
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack || null,
    };
  }

  #requireStatus(allowedStatuses) {
    if (!allowedStatuses.includes(this.status)) {
      throw new Error(
        `Invalid integration engine status: ${this.status}. Expected one of: ${allowedStatuses.join(', ')}`,
      );
    }
  }

  #assertNotDisposed() {
    if (this.status === ENTERPRISE_INTEGRATION_ENGINE_STATUS.DISPOSED) {
      throw new Error('EnterpriseIntegrationEngine has been disposed');
    }
  }

  #assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object`);
    }
  }

  #assertString(value, name) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  #createId(prefix = 'integration-engine') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }
}

export default EnterpriseIntegrationEngine;