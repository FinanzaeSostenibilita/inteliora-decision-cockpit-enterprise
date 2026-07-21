/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine - EnterpriseRuntimeWorkerPool.js
 *
 * Enterprise-grade runtime worker pool with:
 * - Worker pool management
 * - Priority task queue
 * - Concurrent execution
 * - Worker lifecycle
 * - Health monitoring / heartbeat
 * - Metrics / diagnostics / events
 * - Registry / container / scope / scheduler / monitor integration
 * - Security / persistence / audit / logging integration
 *
 * No external dependencies.
 */

const DEFAULT_POOL_OPTIONS = Object.freeze({
  name: 'enterprise-runtime-worker-pool',
  minWorkers: 1,
  maxWorkers: Math.max(2, typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4),
  concurrencyPerWorker: 1,
  maxQueueSize: 10000,
  taskTimeoutMs: 30000,
  heartbeatIntervalMs: 5000,
  workerIdleTimeoutMs: 60000,
  healthCheckIntervalMs: 10000,
  shutdownTimeoutMs: 15000,
  enablePersistence: true,
  enableAudit: true,
  enableDiagnostics: true,
  enableMetrics: true,
  enableSecurity: true,
  autoStart: false,
});

const WORKER_POOL_STATE = Object.freeze({
  CREATED: 'created',
  STARTING: 'starting',
  RUNNING: 'running',
  PAUSING: 'pausing',
  PAUSED: 'paused',
  DRAINING: 'draining',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  FAILED: 'failed',
  DISPOSED: 'disposed',
});

const WORKER_STATE = Object.freeze({
  CREATED: 'created',
  STARTING: 'starting',
  IDLE: 'idle',
  BUSY: 'busy',
  UNHEALTHY: 'unhealthy',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  FAILED: 'failed',
  DISPOSED: 'disposed',
});

const TASK_STATE = Object.freeze({
  QUEUED: 'queued',
  ASSIGNED: 'assigned',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  TIMEOUT: 'timeout',
  CANCELLED: 'cancelled',
});

const TASK_PRIORITY = Object.freeze({
  CRITICAL: 1000,
  HIGH: 750,
  NORMAL: 500,
  LOW: 250,
  BACKGROUND: 100,
});

class EnterpriseRuntimeWorkerPoolError extends Error {
  constructor(message, code = 'WORKER_POOL_ERROR', details = {}) {
    super(message);
    this.name = 'EnterpriseRuntimeWorkerPoolError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

class EnterprisePriorityQueue {
  constructor(maxSize = DEFAULT_POOL_OPTIONS.maxQueueSize) {
    this.maxSize = maxSize;
    this.items = [];
    this.sequence = 0;
  }

  enqueue(task) {
    if (this.items.length >= this.maxSize) {
      throw new EnterpriseRuntimeWorkerPoolError(
        'Worker pool task queue capacity exceeded.',
        'QUEUE_CAPACITY_EXCEEDED',
        { maxSize: this.maxSize }
      );
    }

    const entry = {
      ...task,
      sequence: this.sequence++,
      queuedAt: Date.now(),
    };

    this.items.push(entry);
    this.items.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return a.sequence - b.sequence;
    });

    return entry;
  }

  dequeue() {
    return this.items.shift() || null;
  }

  remove(taskId) {
    const index = this.items.findIndex((item) => item.id === taskId);
    if (index < 0) return null;
    return this.items.splice(index, 1)[0];
  }

  clear() {
    const removed = this.items.slice();
    this.items.length = 0;
    return removed;
  }

  size() {
    return this.items.length;
  }

  snapshot() {
    return this.items.map((item) => ({
      id: item.id,
      type: item.type,
      priority: item.priority,
      state: item.state,
      queuedAt: item.queuedAt,
      timeoutMs: item.timeoutMs,
      correlationId: item.correlationId,
    }));
  }
}

class EnterpriseRuntimeWorker {
  constructor(pool, options = {}) {
    this.pool = pool;
    this.id = options.id || EnterpriseRuntimeWorker.createId();
    this.state = WORKER_STATE.CREATED;
    this.activeTasks = new Map();
    this.createdAt = Date.now();
    this.startedAt = null;
    this.stoppedAt = null;
    this.lastHeartbeatAt = null;
    this.lastTaskAt = null;
    this.errorCount = 0;
    this.completedCount = 0;
    this.failedCount = 0;
    this.totalExecutionTimeMs = 0;
    this.metadata = Object.freeze({ ...(options.metadata || {}) });
  }

  static createId() {
    return `worker_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  async start() {
    if (this.state === WORKER_STATE.IDLE || this.state === WORKER_STATE.BUSY) return this;

    this.state = WORKER_STATE.STARTING;
    this.startedAt = Date.now();
    this.lastHeartbeatAt = Date.now();

    await this.pool.emitEvent('worker.starting', this.toJSON());

    this.state = WORKER_STATE.IDLE;

    await this.pool.emitEvent('worker.started', this.toJSON());
    return this;
  }

  canAcceptTask() {
    return (
      (this.state === WORKER_STATE.IDLE || this.state === WORKER_STATE.BUSY) &&
      this.activeTasks.size < this.pool.options.concurrencyPerWorker
    );
  }

  async execute(task) {
    if (!this.canAcceptTask()) {
      throw new EnterpriseRuntimeWorkerPoolError(
        'Worker cannot accept additional tasks.',
        'WORKER_NOT_AVAILABLE',
        { workerId: this.id, taskId: task.id }
      );
    }

    this.state = WORKER_STATE.BUSY;
    this.activeTasks.set(task.id, task);
    this.lastTaskAt = Date.now();

    const startedAt = Date.now();
    task.state = TASK_STATE.RUNNING;
    task.workerId = this.id;
    task.startedAt = startedAt;

    await this.pool.emitEvent('task.started', this.pool.serializeTask(task));

    try {
      const result = await this.pool.runTaskHandler(task);
      const completedAt = Date.now();

      task.state = TASK_STATE.COMPLETED;
      task.completedAt = completedAt;
      task.durationMs = completedAt - startedAt;
      task.result = result;

      this.completedCount += 1;
      this.totalExecutionTimeMs += task.durationMs;

      await this.pool.emitEvent('task.completed', this.pool.serializeTask(task));
      await this.pool.recordTaskMetrics(task, null);

      return result;
    } catch (error) {
      const failedAt = Date.now();

      task.state = error && error.code === 'TASK_TIMEOUT' ? TASK_STATE.TIMEOUT : TASK_STATE.FAILED;
      task.failedAt = failedAt;
      task.durationMs = failedAt - startedAt;
      task.error = this.pool.serializeError(error);

      this.errorCount += 1;
      this.failedCount += 1;
      this.totalExecutionTimeMs += task.durationMs;

      await this.pool.emitEvent('task.failed', this.pool.serializeTask(task));
      await this.pool.recordTaskMetrics(task, error);
      await this.pool.reportDiagnostic('task.execution.failed', error, {
        taskId: task.id,
        workerId: this.id,
        taskType: task.type,
      });

      throw error;
    } finally {
      this.activeTasks.delete(task.id);
      this.lastHeartbeatAt = Date.now();
      this.state = this.activeTasks.size > 0 ? WORKER_STATE.BUSY : WORKER_STATE.IDLE;
      this.pool.dispatch();
    }
  }

  heartbeat() {
    this.lastHeartbeatAt = Date.now();

    if (this.state === WORKER_STATE.UNHEALTHY && this.activeTasks.size === 0) {
      this.state = WORKER_STATE.IDLE;
    }

    return this.toJSON();
  }

  isHealthy(now = Date.now()) {
    if (
      this.state === WORKER_STATE.FAILED ||
      this.state === WORKER_STATE.DISPOSED ||
      this.state === WORKER_STATE.STOPPED
    ) {
      return false;
    }

    const maxHeartbeatGap = this.pool.options.heartbeatIntervalMs * 3;
    return !this.lastHeartbeatAt || now - this.lastHeartbeatAt <= maxHeartbeatGap;
  }

  async stop(reason = 'manual') {
    if (this.state === WORKER_STATE.STOPPED || this.state === WORKER_STATE.DISPOSED) return;

    this.state = WORKER_STATE.STOPPING;

    await this.pool.emitEvent('worker.stopping', {
      ...this.toJSON(),
      reason,
    });

    const deadline = Date.now() + this.pool.options.shutdownTimeoutMs;

    while (this.activeTasks.size > 0 && Date.now() < deadline) {
      await EnterpriseRuntimeWorkerPool.sleep(25);
    }

    if (this.activeTasks.size > 0) {
      for (const task of this.activeTasks.values()) {
        task.state = TASK_STATE.CANCELLED;
        task.cancelledAt = Date.now();
        task.error = {
          name: 'EnterpriseRuntimeWorkerPoolError',
          message: 'Task cancelled during worker shutdown.',
          code: 'TASK_CANCELLED_ON_WORKER_STOP',
        };
      }
      this.activeTasks.clear();
    }

    this.state = WORKER_STATE.STOPPED;
    this.stoppedAt = Date.now();

    await this.pool.emitEvent('worker.stopped', {
      ...this.toJSON(),
      reason,
    });
  }

  async dispose() {
    await this.stop('dispose');
    this.state = WORKER_STATE.DISPOSED;
  }

  toJSON() {
    return {
      id: this.id,
      state: this.state,
      activeTasks: this.activeTasks.size,
      createdAt: this.createdAt,
      startedAt: this.startedAt,
      stoppedAt: this.stoppedAt,
      lastHeartbeatAt: this.lastHeartbeatAt,
      lastTaskAt: this.lastTaskAt,
      errorCount: this.errorCount,
      completedCount: this.completedCount,
      failedCount: this.failedCount,
      totalExecutionTimeMs: this.totalExecutionTimeMs,
      averageExecutionTimeMs:
        this.completedCount + this.failedCount > 0
          ? this.totalExecutionTimeMs / (this.completedCount + this.failedCount)
          : 0,
      metadata: this.metadata,
    };
  }
}

class EnterpriseRuntimeWorkerPool {
  constructor(options = {}) {
    this.options = Object.freeze({
      ...DEFAULT_POOL_OPTIONS,
      ...options,
    });

    this.id = options.id || `pool_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    this.name = this.options.name;
    this.state = WORKER_POOL_STATE.CREATED;

    this.registry = options.registry || null;
    this.container = options.container || null;
    this.scope = options.scope || null;
    this.lifecycle = options.lifecycle || null;
    this.scheduler = options.scheduler || null;
    this.monitor = options.monitor || null;
    this.events = options.events || null;
    this.metrics = options.metrics || null;
    this.diagnostics = options.diagnostics || null;
    this.security = options.security || null;
    this.persistence = options.persistence || null;
    this.logger = options.logger || console;
    this.audit = options.audit || null;

    this.taskHandlers = new Map();
    this.workers = new Map();
    this.queue = new EnterprisePriorityQueue(this.options.maxQueueSize);
    this.tasks = new Map();

    this.heartbeatTimer = null;
    this.healthTimer = null;
    this.startedAt = null;
    this.stoppedAt = null;

    this.poolMetrics = {
      submitted: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
      timeout: 0,
      rejected: 0,
    };

    this.dispatchScheduled = false;

    if (this.options.autoStart) {
      queueMicrotask(() => {
        this.start().catch((error) => {
          this.state = WORKER_POOL_STATE.FAILED;
          this.reportDiagnostic('workerPool.autoStart.failed', error);
        });
      });
    }
  }

  async start() {
    this.assertNotDisposed();

    if (this.state === WORKER_POOL_STATE.RUNNING) return this;

    this.state = WORKER_POOL_STATE.STARTING;
    this.startedAt = Date.now();

    await this.auditAction('workerPool.starting', { poolId: this.id, name: this.name });
    await this.emitEvent('workerPool.starting', this.toJSON());

    await this.integrateWithRuntime();

    for (let i = this.workers.size; i < this.options.minWorkers; i++) {
      await this.createWorker();
    }

    this.startHeartbeat();
    this.startHealthMonitoring();

    this.state = WORKER_POOL_STATE.RUNNING;

    await this.emitEvent('workerPool.started', this.toJSON());
    await this.auditAction('workerPool.started', { poolId: this.id, workerCount: this.workers.size });

    this.dispatch();
    return this;
  }

  async stop(options = {}) {
    if (
      this.state === WORKER_POOL_STATE.STOPPED ||
      this.state === WORKER_POOL_STATE.DISPOSED ||
      this.state === WORKER_POOL_STATE.STOPPING
    ) {
      return;
    }

    const drain = options.drain !== false;
    this.state = drain ? WORKER_POOL_STATE.DRAINING : WORKER_POOL_STATE.STOPPING;

    await this.emitEvent('workerPool.stopping', { ...this.toJSON(), drain });
    await this.auditAction('workerPool.stopping', { poolId: this.id, drain });

    if (drain) {
      const deadline = Date.now() + this.options.shutdownTimeoutMs;
      while ((this.queue.size() > 0 || this.getActiveTaskCount() > 0) && Date.now() < deadline) {
        this.dispatch();
        await EnterpriseRuntimeWorkerPool.sleep(50);
      }
    }

    this.stopHeartbeat();
    this.stopHealthMonitoring();

    if (!drain) {
      const cancelled = this.queue.clear();
      for (const task of cancelled) {
        task.state = TASK_STATE.CANCELLED;
        task.cancelledAt = Date.now();
        this.poolMetrics.cancelled += 1;
        this.rejectTaskPromise(task, new EnterpriseRuntimeWorkerPoolError(
          'Task cancelled during worker pool shutdown.',
          'TASK_CANCELLED_ON_POOL_STOP',
          { taskId: task.id }
        ));
      }
    }

    await Promise.all([...this.workers.values()].map((worker) => worker.stop('pool.stop')));

    this.state = WORKER_POOL_STATE.STOPPED;
    this.stoppedAt = Date.now();

    await this.emitEvent('workerPool.stopped', this.toJSON());
    await this.auditAction('workerPool.stopped', { poolId: this.id });
  }

  async dispose() {
    if (this.state === WORKER_POOL_STATE.DISPOSED) return;

    await this.stop({ drain: false });

    await Promise.all([...this.workers.values()].map((worker) => worker.dispose()));
    this.workers.clear();
    this.taskHandlers.clear();
    this.tasks.clear();

    this.state = WORKER_POOL_STATE.DISPOSED;

    await this.emitEvent('workerPool.disposed', { poolId: this.id, name: this.name });
  }

  registerTaskHandler(type, handler, metadata = {}) {
    this.assertNotDisposed();

    if (typeof type !== 'string' || !type.trim()) {
      throw new EnterpriseRuntimeWorkerPoolError('Task handler type must be a non-empty string.', 'INVALID_TASK_TYPE');
    }

    if (typeof handler !== 'function') {
      throw new EnterpriseRuntimeWorkerPoolError('Task handler must be a function.', 'INVALID_TASK_HANDLER', { type });
    }

    this.taskHandlers.set(type, {
      type,
      handler,
      metadata: Object.freeze({ ...metadata }),
      registeredAt: Date.now(),
    });

    this.emitEvent('taskHandler.registered', { type, metadata }).catch(() => {});
    return this;
  }

  unregisterTaskHandler(type) {
    const removed = this.taskHandlers.delete(type);
    if (removed) {
      this.emitEvent('taskHandler.unregistered', { type }).catch(() => {});
    }
    return removed;
  }

  async submit(type, payload = {}, options = {}) {
    this.assertNotDisposed();

    if (this.state !== WORKER_POOL_STATE.RUNNING && this.state !== WORKER_POOL_STATE.PAUSED) {
      throw new EnterpriseRuntimeWorkerPoolError(
        'Worker pool is not running.',
        'POOL_NOT_RUNNING',
        { state: this.state }
      );
    }

    if (!this.taskHandlers.has(type)) {
      throw new EnterpriseRuntimeWorkerPoolError(
        `No task handler registered for type "${type}".`,
        'TASK_HANDLER_NOT_FOUND',
        { type }
      );
    }

    await this.authorizeTask(type, payload, options);

    const task = this.createTask(type, payload, options);

    const promise = new Promise((resolve, reject) => {
      task.resolve = resolve;
      task.reject = reject;
    });

    this.tasks.set(task.id, task);

    try {
      this.queue.enqueue(task);
      this.poolMetrics.submitted += 1;

      await this.persistState('task.queued', task);
      await this.emitEvent('task.queued', this.serializeTask(task));
      await this.auditAction('task.queued', this.serializeTask(task));

      this.scaleIfNeeded();
      this.dispatch();

      return {
        taskId: task.id,
        promise,
      };
    } catch (error) {
      this.poolMetrics.rejected += 1;
      this.tasks.delete(task.id);
      task.reject(error);
      throw error;
    }
  }

  async execute(type, payload = {}, options = {}) {
    const { promise } = await this.submit(type, payload, options);
    return promise;
  }

  cancelTask(taskId, reason = 'manual') {
    const queued = this.queue.remove(taskId);

    if (queued) {
      queued.state = TASK_STATE.CANCELLED;
      queued.cancelledAt = Date.now();
      queued.cancelReason = reason;
      this.poolMetrics.cancelled += 1;

      this.rejectTaskPromise(queued, new EnterpriseRuntimeWorkerPoolError(
        'Task cancelled.',
        'TASK_CANCELLED',
        { taskId, reason }
      ));

      this.emitEvent('task.cancelled', this.serializeTask(queued)).catch(() => {});
      return true;
    }

    const task = this.tasks.get(taskId);

    if (!task || task.state === TASK_STATE.COMPLETED || task.state === TASK_STATE.FAILED) {
      return false;
    }

    task.cancelRequested = true;
    task.cancelReason = reason;

    this.emitEvent('task.cancelRequested', this.serializeTask(task)).catch(() => {});
    return true;
  }

  pause() {
    this.assertNotDisposed();

    if (this.state !== WORKER_POOL_STATE.RUNNING) return this;

    this.state = WORKER_POOL_STATE.PAUSED;
    this.emitEvent('workerPool.paused', this.toJSON()).catch(() => {});
    return this;
  }

  resume() {
    this.assertNotDisposed();

    if (this.state !== WORKER_POOL_STATE.PAUSED) return this;

    this.state = WORKER_POOL_STATE.RUNNING;
    this.emitEvent('workerPool.resumed', this.toJSON()).catch(() => {});
    this.dispatch();
    return this;
  }

  async createWorker(metadata = {}) {
    this.assertNotDisposed();

    if (this.workers.size >= this.options.maxWorkers) {
      throw new EnterpriseRuntimeWorkerPoolError(
        'Maximum worker count reached.',
        'MAX_WORKERS_REACHED',
        { maxWorkers: this.options.maxWorkers }
      );
    }

    const worker = new EnterpriseRuntimeWorker(this, { metadata });
    this.workers.set(worker.id, worker);

    await worker.start();

    await this.persistState('worker.created', worker.toJSON());
    await this.auditAction('worker.created', worker.toJSON());

    return worker;
  }

  async removeWorker(workerId, reason = 'manual') {
    const worker = this.workers.get(workerId);
    if (!worker) return false;

    await worker.stop(reason);
    this.workers.delete(workerId);

    await this.persistState('worker.removed', worker.toJSON());
    await this.auditAction('worker.removed', { workerId, reason });

    return true;
  }

  dispatch() {
    if (this.dispatchScheduled) return;
    this.dispatchScheduled = true;

    queueMicrotask(() => {
      this.dispatchScheduled = false;
      this.dispatchNow().catch((error) => {
        this.reportDiagnostic('workerPool.dispatch.failed', error);
      });
    });
  }

  async dispatchNow() {
    if (this.state !== WORKER_POOL_STATE.RUNNING) return;

    let worker = this.findAvailableWorker();

    while (worker && this.queue.size() > 0) {
      const task = this.queue.dequeue();
      if (!task) break;

      if (task.cancelRequested) {
        task.state = TASK_STATE.CANCELLED;
        this.poolMetrics.cancelled += 1;
        this.rejectTaskPromise(task, new EnterpriseRuntimeWorkerPoolError(
          'Task cancelled before execution.',
          'TASK_CANCELLED_BEFORE_EXECUTION',
          { taskId: task.id }
        ));
        worker = this.findAvailableWorker();
        continue;
      }

      task.state = TASK_STATE.ASSIGNED;
      task.assignedAt = Date.now();

      await this.emitEvent('task.assigned', this.serializeTask(task));

      worker.execute(task)
        .then((result) => {
          this.poolMetrics.completed += 1;
          this.resolveTaskPromise(task, result);
        })
        .catch((error) => {
          if (error && error.code === 'TASK_TIMEOUT') this.poolMetrics.timeout += 1;
          else this.poolMetrics.failed += 1;
          this.rejectTaskPromise(task, error);
        })
        .finally(() => {
          if (task.state === TASK_STATE.COMPLETED || task.state === TASK_STATE.FAILED || task.state === TASK_STATE.TIMEOUT) {
            this.tasks.delete(task.id);
          }
          this.dispatch();
        });

      worker = this.findAvailableWorker();
    }
  }

  async runTaskHandler(task) {
    const registration = this.taskHandlers.get(task.type);

    if (!registration) {
      throw new EnterpriseRuntimeWorkerPoolError(
        `No task handler registered for type "${task.type}".`,
        'TASK_HANDLER_NOT_FOUND',
        { taskId: task.id, type: task.type }
      );
    }

    const runtimeContext = await this.createTaskContext(task);

    const executionPromise = Promise.resolve().then(() => registration.handler(task.payload, runtimeContext));

    const timeoutMs = task.timeoutMs;
    const timeoutPromise = new Promise((_, reject) => {
      task.timeoutHandle = setTimeout(() => {
        reject(new EnterpriseRuntimeWorkerPoolError(
          'Task execution timed out.',
          'TASK_TIMEOUT',
          { taskId: task.id, timeoutMs }
        ));
      }, timeoutMs);
    });

    try {
      return await Promise.race([executionPromise, timeoutPromise]);
    } finally {
      if (task.timeoutHandle) clearTimeout(task.timeoutHandle);
      if (runtimeContext && typeof runtimeContext.dispose === 'function') {
        await runtimeContext.dispose();
      }
    }
  }

  async createTaskContext(task) {
    let taskScope = null;

    if (this.scope && typeof this.scope.createChildScope === 'function') {
      taskScope = await this.scope.createChildScope({
        name: `worker-task:${task.id}`,
        metadata: {
          taskId: task.id,
          taskType: task.type,
          correlationId: task.correlationId,
        },
      });
    }

    return {
      pool: this,
      task: this.serializeTask(task),
      container: this.container,
      scope: taskScope || this.scope,
      registry: this.registry,
      lifecycle: this.lifecycle,
      scheduler: this.scheduler,
      monitor: this.monitor,
      events: this.events,
      metrics: this.metrics,
      diagnostics: this.diagnostics,
      security: this.security,
      logger: this.logger,
      signal: {
        get cancelled() {
          return Boolean(task.cancelRequested);
        },
        get reason() {
          return task.cancelReason || null;
        },
        throwIfCancelled() {
          if (task.cancelRequested) {
            throw new EnterpriseRuntimeWorkerPoolError(
              'Task cancellation requested.',
              'TASK_CANCELLED',
              { taskId: task.id, reason: task.cancelReason }
            );
          }
        },
      },
      dispose: async () => {
        if (taskScope && typeof taskScope.dispose === 'function') {
          await taskScope.dispose();
        }
      },
    };
  }

  createTask(type, payload, options) {
    return {
      id: options.id || `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
      type,
      payload,
      priority: this.normalizePriority(options.priority),
      state: TASK_STATE.QUEUED,
      timeoutMs: Number.isFinite(options.timeoutMs) ? options.timeoutMs : this.options.taskTimeoutMs,
      createdAt: Date.now(),
      correlationId: options.correlationId || null,
      metadata: Object.freeze({ ...(options.metadata || {}) }),
      workerId: null,
      resolve: null,
      reject: null,
      timeoutHandle: null,
      cancelRequested: false,
      cancelReason: null,
    };
  }

  normalizePriority(priority) {
    if (typeof priority === 'number' && Number.isFinite(priority)) return priority;
    if (typeof priority === 'string') {
      const key = priority.toUpperCase();
      if (Object.prototype.hasOwnProperty.call(TASK_PRIORITY, key)) return TASK_PRIORITY[key];
    }
    return TASK_PRIORITY.NORMAL;
  }

  findAvailableWorker() {
    for (const worker of this.workers.values()) {
      if (worker.canAcceptTask()) return worker;
    }
    return null;
  }

  scaleIfNeeded() {
    const capacity = this.getAvailableCapacity();
    const pending = this.queue.size();

    if (pending > capacity && this.workers.size < this.options.maxWorkers) {
      this.createWorker({ reason: 'auto-scale' }).catch((error) => {
        this.reportDiagnostic('workerPool.scale.failed', error);
      });
    }
  }

  getAvailableCapacity() {
    let capacity = 0;
    for (const worker of this.workers.values()) {
      if (worker.state === WORKER_STATE.IDLE || worker.state === WORKER_STATE.BUSY) {
        capacity += Math.max(0, this.options.concurrencyPerWorker - worker.activeTasks.size);
      }
    }
    return capacity;
  }

  getActiveTaskCount() {
    let count = 0;
    for (const worker of this.workers.values()) {
      count += worker.activeTasks.size;
    }
    return count;
  }

  startHeartbeat() {
    this.stopHeartbeat();

    this.heartbeatTimer = setInterval(() => {
      for (const worker of this.workers.values()) {
        const heartbeat = worker.heartbeat();
        this.emitEvent('worker.heartbeat', heartbeat).catch(() => {});
      }

      this.recordPoolMetrics().catch(() => {});
    }, this.options.heartbeatIntervalMs);

    if (typeof this.heartbeatTimer.unref === 'function') {
      this.heartbeatTimer.unref();
    }
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  startHealthMonitoring() {
    this.stopHealthMonitoring();

    this.healthTimer = setInterval(() => {
      this.checkHealth().catch((error) => {
        this.reportDiagnostic('workerPool.healthCheck.failed', error);
      });
    }, this.options.healthCheckIntervalMs);

    if (typeof this.healthTimer.unref === 'function') {
      this.healthTimer.unref();
    }
  }

  stopHealthMonitoring() {
    if (this.healthTimer) {
      clearInterval(this.healthTimer);
      this.healthTimer = null;
    }
  }

  async checkHealth() {
    const now = Date.now();

    for (const worker of this.workers.values()) {
      if (!worker.isHealthy(now)) {
        worker.state = WORKER_STATE.UNHEALTHY;

        await this.emitEvent('worker.unhealthy', worker.toJSON());
        await this.reportDiagnostic('worker.unhealthy', null, worker.toJSON());

        if (worker.activeTasks.size === 0 && this.workers.size > this.options.minWorkers) {
          await this.removeWorker(worker.id, 'unhealthy');
        }
      }

      const idleFor = worker.lastTaskAt ? now - worker.lastTaskAt : now - worker.createdAt;
      if (
        worker.state === WORKER_STATE.IDLE &&
        this.workers.size > this.options.minWorkers &&
        idleFor > this.options.workerIdleTimeoutMs
      ) {
        await this.removeWorker(worker.id, 'idle-timeout');
      }
    }

    while (this.workers.size < this.options.minWorkers && this.state === WORKER_POOL_STATE.RUNNING) {
      await this.createWorker({ reason: 'min-workers' });
    }

    if (this.monitor && typeof this.monitor.recordHealth === 'function') {
      await this.monitor.recordHealth('runtime.workerPool', this.getHealth());
    }
  }

  getHealth() {
    const workers = [...this.workers.values()];
    const unhealthy = workers.filter((worker) => !worker.isHealthy()).length;

    return {
      id: this.id,
      name: this.name,
      state: this.state,
      healthy: this.state === WORKER_POOL_STATE.RUNNING && unhealthy === 0,
      workers: workers.length,
      unhealthyWorkers: unhealthy,
      queueSize: this.queue.size(),
      activeTasks: this.getActiveTaskCount(),
      availableCapacity: this.getAvailableCapacity(),
      metrics: { ...this.poolMetrics },
      timestamp: new Date().toISOString(),
    };
  }

  async integrateWithRuntime() {
    if (this.registry && typeof this.registry.register === 'function') {
      await this.registry.register('runtime.workerPool', this, {
        id: this.id,
        name: this.name,
        kind: 'runtime-service',
        lifecycle: 'singleton',
      });
    }

    if (this.container && typeof this.container.registerInstance === 'function') {
      await this.container.registerInstance('EnterpriseRuntimeWorkerPool', this);
    }

    if (this.lifecycle && typeof this.lifecycle.onShutdown === 'function') {
      this.lifecycle.onShutdown(() => this.stop({ drain: true }));
    }

    if (this.scheduler && typeof this.scheduler.schedulePeriodic === 'function') {
      this.scheduler.schedulePeriodic(
        'runtime.workerPool.health',
        () => this.checkHealth(),
        this.options.healthCheckIntervalMs
      );
    }

    if (this.monitor && typeof this.monitor.registerComponent === 'function') {
      await this.monitor.registerComponent('runtime.workerPool', {
        id: this.id,
        name: this.name,
        health: () => this.getHealth(),
      });
    }
  }

  async authorizeTask(type, payload, options) {
    if (!this.options.enableSecurity || !this.security) return true;

    if (typeof this.security.authorize === 'function') {
      return this.security.authorize({
        action: 'runtime.workerPool.submit',
        resource: type,
        payload,
        metadata: options.metadata || {},
        correlationId: options.correlationId || null,
      });
    }

    if (typeof this.security.checkPermission === 'function') {
      return this.security.checkPermission('runtime.workerPool.submit', type);
    }

    return true;
  }

  async persistState(eventType, data) {
    if (!this.options.enablePersistence || !this.persistence) return;

    const record = {
      eventType,
      poolId: this.id,
      timestamp: new Date().toISOString(),
      data: this.safeClone(data),
    };

    if (typeof this.persistence.append === 'function') {
      await this.persistence.append('runtime.workerPool', record);
      return;
    }

    if (typeof this.persistence.save === 'function') {
      await this.persistence.save(`runtime.workerPool.${this.id}.${Date.now()}`, record);
    }
  }

  async auditAction(action, data = {}) {
    if (!this.options.enableAudit || !this.audit) return;

    const record = {
      action,
      poolId: this.id,
      timestamp: new Date().toISOString(),
      data: this.safeClone(data),
    };

    if (typeof this.audit.record === 'function') {
      await this.audit.record(record);
    } else if (typeof this.audit.log === 'function') {
      await this.audit.log(record);
    }
  }

  async emitEvent(type, payload = {}) {
    const event = {
      type,
      source: 'EnterpriseRuntimeWorkerPool',
      poolId: this.id,
      timestamp: new Date().toISOString(),
      payload: this.safeClone(payload),
    };

    if (this.events && typeof this.events.publish === 'function') {
      await this.events.publish(type, event);
    } else if (this.events && typeof this.events.emit === 'function') {
      await this.events.emit(type, event);
    }

    if (this.logger && typeof this.logger.debug === 'function') {
      this.logger.debug(`[${this.name}] ${type}`, event);
    }
  }

  async recordPoolMetrics() {
    if (!this.options.enableMetrics || !this.metrics) return;

    const snapshot = {
      poolId: this.id,
      queueSize: this.queue.size(),
      workerCount: this.workers.size,
      activeTasks: this.getActiveTaskCount(),
      availableCapacity: this.getAvailableCapacity(),
      submitted: this.poolMetrics.submitted,
      completed: this.poolMetrics.completed,
      failed: this.poolMetrics.failed,
      timeout: this.poolMetrics.timeout,
      cancelled: this.poolMetrics.cancelled,
      rejected: this.poolMetrics.rejected,
      timestamp: Date.now(),
    };

    if (typeof this.metrics.record === 'function') {
      await this.metrics.record('runtime.workerPool.snapshot', snapshot);
    } else if (typeof this.metrics.increment === 'function') {
      await this.metrics.increment('runtime.workerPool.heartbeat', 1, snapshot);
    }
  }

  async recordTaskMetrics(task, error) {
    if (!this.options.enableMetrics || !this.metrics) return;

    const metric = {
      taskId: task.id,
      type: task.type,
      state: task.state,
      workerId: task.workerId,
      durationMs: task.durationMs || 0,
      priority: task.priority,
      failed: Boolean(error),
      errorCode: error && error.code ? error.code : null,
      timestamp: Date.now(),
    };

    if (typeof this.metrics.record === 'function') {
      await this.metrics.record('runtime.workerPool.task', metric);
    }
  }

  async reportDiagnostic(code, error = null, context = {}) {
    if (!this.options.enableDiagnostics) return;

    const diagnostic = {
      code,
      poolId: this.id,
      error: error ? this.serializeError(error) : null,
      context: this.safeClone(context),
      timestamp: new Date().toISOString(),
    };

    if (this.diagnostics && typeof this.diagnostics.report === 'function') {
      await this.diagnostics.report(diagnostic);
    } else if (this.diagnostics && typeof this.diagnostics.capture === 'function') {
      await this.diagnostics.capture(diagnostic);
    } else if (this.logger && typeof this.logger.error === 'function' && error) {
      this.logger.error(`[${this.name}] ${code}`, diagnostic);
    }
  }

  resolveTaskPromise(task, result) {
    if (typeof task.resolve === 'function') task.resolve(result);
  }

  rejectTaskPromise(task, error) {
    if (typeof task.reject === 'function') task.reject(error);
  }

  serializeTask(task) {
    return {
      id: task.id,
      type: task.type,
      priority: task.priority,
      state: task.state,
      createdAt: task.createdAt,
      queuedAt: task.queuedAt || null,
      assignedAt: task.assignedAt || null,
      startedAt: task.startedAt || null,
      completedAt: task.completedAt || null,
      failedAt: task.failedAt || null,
      cancelledAt: task.cancelledAt || null,
      durationMs: task.durationMs || null,
      timeoutMs: task.timeoutMs,
      workerId: task.workerId,
      correlationId: task.correlationId,
      metadata: task.metadata,
      error: task.error || null,
    };
  }

  serializeError(error) {
    if (!error) return null;

    return {
      name: error.name || 'Error',
      message: error.message || String(error),
      code: error.code || 'UNKNOWN_ERROR',
      stack: error.stack || null,
      details: error.details || null,
      timestamp: error.timestamp || new Date().toISOString(),
    };
  }

  safeClone(value) {
    if (value === null || value === undefined) return value;

    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return {
        nonSerializable: true,
        type: typeof value,
        stringValue: String(value),
      };
    }
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      state: this.state,
      startedAt: this.startedAt,
      stoppedAt: this.stoppedAt,
      options: {
        minWorkers: this.options.minWorkers,
        maxWorkers: this.options.maxWorkers,
        concurrencyPerWorker: this.options.concurrencyPerWorker,
        maxQueueSize: this.options.maxQueueSize,
        taskTimeoutMs: this.options.taskTimeoutMs,
      },
      workers: [...this.workers.values()].map((worker) => worker.toJSON()),
      queue: this.queue.snapshot(),
      metrics: { ...this.poolMetrics },
      health: this.getHealth(),
    };
  }

  assertNotDisposed() {
    if (this.state === WORKER_POOL_STATE.DISPOSED) {
      throw new EnterpriseRuntimeWorkerPoolError(
        'Worker pool has been disposed.',
        'POOL_DISPOSED',
        { poolId: this.id }
      );
    }
  }

  static sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

function createEnterpriseRuntimeWorkerPool(options = {}) {
  return new EnterpriseRuntimeWorkerPool(options);
}

export {
  EnterpriseRuntimeWorkerPool,
  EnterpriseRuntimeWorker,
  EnterprisePriorityQueue,
  EnterpriseRuntimeWorkerPoolError,
  WORKER_POOL_STATE,
  WORKER_STATE,
  TASK_STATE,
  TASK_PRIORITY,
  createEnterpriseRuntimeWorkerPool,
};

export default EnterpriseRuntimeWorkerPool;