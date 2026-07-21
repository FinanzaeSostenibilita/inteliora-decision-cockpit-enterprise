/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine — EnterpriseRuntimeScheduler.js
 *
 * Enterprise-grade runtime scheduler with:
 * - delayed / periodic / cron-like tasks
 * - priority and dependency-aware execution
 * - cancellation tokens
 * - retry policies with exponential backoff
 * - timeout management
 * - worker pool abstraction
 * - metrics, audit, logging, monitoring and event integration
 * - lifecycle, scope, container and persistence integration
 */

export const ENTERPRISE_RUNTIME_SCHEDULER_VERSION = "2.0.0";

export const RuntimeTaskState = Object.freeze({
  CREATED: "created",
  SCHEDULED: "scheduled",
  QUEUED: "queued",
  WAITING_DEPENDENCIES: "waiting_dependencies",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
  CANCELLED: "cancelled",
  TIMEOUT: "timeout",
  RETRYING: "retrying",
  SKIPPED: "skipped",
  DISPOSED: "disposed"
});

export const RuntimeTaskType = Object.freeze({
  IMMEDIATE: "immediate",
  DELAYED: "delayed",
  PERIODIC: "periodic",
  CRON: "cron",
  MANUAL: "manual"
});

export const RuntimeTaskPriority = Object.freeze({
  CRITICAL: 1000,
  HIGH: 750,
  NORMAL: 500,
  LOW: 250,
  BACKGROUND: 100
});

export class EnterpriseRuntimeCancellationToken {
  constructor() {
    this.cancelled = false;
    this.reason = null;
    this.listeners = new Set();
  }

  cancel(reason = "cancelled") {
    if (this.cancelled) return;
    this.cancelled = true;
    this.reason = reason;

    for (const listener of this.listeners) {
      try {
        listener(reason);
      } catch (_) {
        /* listener isolation */
      }
    }

    this.listeners.clear();
  }

  throwIfCancelled() {
    if (this.cancelled) {
      const error = new Error(this.reason || "Task cancelled");
      error.name = "EnterpriseRuntimeTaskCancelled";
      throw error;
    }
  }

  onCancel(listener) {
    if (typeof listener !== "function") return () => {};

    if (this.cancelled) {
      listener(this.reason);
      return () => {};
    }

    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export class EnterpriseRuntimeScheduler {
  constructor(options = {}) {
    this.id = options.id || "enterprise-runtime-scheduler";
    this.runtime = options.runtime || null;
    this.container = options.container || null;
    this.scope = options.scope || null;
    this.lifecycle = options.lifecycle || null;
    this.persistence = options.persistence || null;
    this.logger = options.logger || console;
    this.events = options.events || null;
    this.metrics = options.metrics || null;
    this.audit = options.audit || null;
    this.monitoring = options.monitoring || null;

    this.maxConcurrency = Math.max(1, options.maxConcurrency || 4);
    this.defaultTimeout = options.defaultTimeout || 30000;
    this.defaultRetryPolicy = {
      retries: 0,
      delay: 250,
      factor: 2,
      maxDelay: 10000,
      jitter: true,
      ...(options.defaultRetryPolicy || {})
    };

    this.persistScheduledTasks = options.persistScheduledTasks !== false;

    this.tasks = new Map();
    this.queue = [];
    this.running = new Map();
    this.completed = new Set();
    this.failed = new Set();
    this.cancelTokens = new Map();
    this.timers = new Map();

    this.started = false;
    this.shuttingDown = false;
    this.disposed = false;

    this.schedulerMetrics = {
      createdAt: Date.now(),
      startedAt: null,
      stoppedAt: null,
      scheduled: 0,
      queued: 0,
      executed: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
      timedOut: 0,
      retries: 0,
      skipped: 0,
      maxConcurrency: this.maxConcurrency,
      active: 0,
      queueDepth: 0,
      lastRunAt: null,
      lastErrorAt: null
    };

    this._boundLifecycleShutdown = () => this.shutdown({ graceful: true });
    this._integrateLifecycle();
  }

  async start() {
    this._assertNotDisposed();

    if (this.started) return this;

    this.started = true;
    this.shuttingDown = false;
    this.schedulerMetrics.startedAt = Date.now();

    await this._restorePersistedTasks();

    this._emit("runtime:scheduler:started", {
      schedulerId: this.id
    });

    this._log("info", "Enterprise runtime scheduler started", {
      schedulerId: this.id,
      maxConcurrency: this.maxConcurrency
    });

    this._drainQueue();

    return this;
  }

  async shutdown(options = {}) {
    if (this.disposed || !this.started) return;

    const graceful = options.graceful !== false;
    const timeout = options.timeout || 15000;

    this.shuttingDown = true;
    this.schedulerMetrics.stoppedAt = Date.now();

    for (const timer of this.timers.values()) {
      clearTimeout(timer);
      clearInterval(timer);
    }

    this.timers.clear();

    if (!graceful) {
      for (const token of this.cancelTokens.values()) {
        token.cancel("scheduler shutdown");
      }
    } else {
      await this._waitForRunningTasks(timeout);
    }

    await this._persistScheduledTasks();

    this.started = false;

    this._emit("runtime:scheduler:shutdown", {
      schedulerId: this.id,
      graceful
    });

    this._log("info", "Enterprise runtime scheduler shutdown completed", {
      schedulerId: this.id,
      graceful
    });
  }

  async dispose() {
    if (this.disposed) return;

    await this.shutdown({ graceful: true });

    this.tasks.clear();
    this.queue.length = 0;
    this.running.clear();
    this.completed.clear();
    this.failed.clear();
    this.cancelTokens.clear();

    this.disposed = true;

    this._emit("runtime:scheduler:disposed", {
      schedulerId: this.id
    });
  }

  schedule(taskDefinition = {}) {
    this._assertNotDisposed();

    const task = this._createTask(taskDefinition, RuntimeTaskType.IMMEDIATE);
    this._registerTask(task);
    this._enqueue(task.id);

    return task.id;
  }

  scheduleDelayed(taskDefinition = {}, delayMs = 0) {
    this._assertNotDisposed();

    const task = this._createTask(
      {
        ...taskDefinition,
        delayMs,
        scheduledAt: Date.now() + Math.max(0, delayMs)
      },
      RuntimeTaskType.DELAYED
    );

    this._registerTask(task);

    const timer = setTimeout(() => {
      this.timers.delete(task.id);
      this._enqueue(task.id);
    }, Math.max(0, delayMs));

    this.timers.set(task.id, timer);
    return task.id;
  }

  schedulePeriodic(taskDefinition = {}, intervalMs = 1000) {
    this._assertNotDisposed();

    const safeInterval = Math.max(1, intervalMs);

    const task = this._createTask(
      {
        ...taskDefinition,
        intervalMs: safeInterval,
        scheduledAt: Date.now() + safeInterval
      },
      RuntimeTaskType.PERIODIC
    );

    this._registerTask(task);

    const timer = setInterval(() => {
      const existing = this.tasks.get(task.id);
      if (!existing || existing.state === RuntimeTaskState.CANCELLED) {
        clearInterval(timer);
        this.timers.delete(task.id);
        return;
      }

      if (!this.running.has(task.id)) {
        this._enqueue(task.id);
      }
    }, safeInterval);

    this.timers.set(task.id, timer);
    return task.id;
  }

  scheduleCron(taskDefinition = {}, cronExpression) {
    this._assertNotDisposed();

    const task = this._createTask(
      {
        ...taskDefinition,
        cronExpression,
        scheduledAt: this._nextCronTime(cronExpression)
      },
      RuntimeTaskType.CRON
    );

    this._registerTask(task);
    this._scheduleNextCron(task.id);

    return task.id;
  }

  cancel(taskId, reason = "cancelled") {
    const task = this.tasks.get(taskId);
    if (!task) return false;

    const token = this.cancelTokens.get(taskId);
    if (token) token.cancel(reason);

    const timer = this.timers.get(taskId);
    if (timer) {
      clearTimeout(timer);
      clearInterval(timer);
      this.timers.delete(taskId);
    }

    this.queue = this.queue.filter((id) => id !== taskId);
    this._transition(task, RuntimeTaskState.CANCELLED, { reason });

    this.schedulerMetrics.cancelled += 1;
    this._emit("runtime:scheduler:task-cancelled", { taskId, reason });
    this._audit("task.cancelled", { taskId, reason });

    return true;
  }

  getTask(taskId) {
    const task = this.tasks.get(taskId);
    return task ? this._publicTask(task) : null;
  }

  listTasks(filter = {}) {
    return Array.from(this.tasks.values())
      .filter((task) => {
        if (filter.state && task.state !== filter.state) return false;
        if (filter.type && task.type !== filter.type) return false;
        if (filter.tag && !task.tags.includes(filter.tag)) return false;
        return true;
      })
      .map((task) => this._publicTask(task));
  }

  getMetrics() {
    return {
      ...this.schedulerMetrics,
      active: this.running.size,
      queueDepth: this.queue.length,
      totalTasks: this.tasks.size
    };
  }

  async runNow(taskId) {
    const task = this.tasks.get(taskId);
    if (!task) throw new Error(`Task not found: ${taskId}`);

    this._enqueue(taskId, true);
    return taskId;
  }

  _createTask(definition, type) {
    if (!definition || typeof definition !== "object") {
      throw new TypeError("Task definition must be an object");
    }

    if (typeof definition.handler !== "function" && !definition.service && !definition.action) {
      throw new TypeError("Task requires a handler function or service/action reference");
    }

    const now = Date.now();
    const id =
      definition.id ||
      `task_${now}_${Math.random().toString(36).slice(2, 10)}`;

    return {
      id,
      name: definition.name || id,
      type,
      state: RuntimeTaskState.CREATED,
      handler: definition.handler || null,
      service: definition.service || null,
      action: definition.action || null,
      payload: definition.payload,
      priority:
        Number.isFinite(definition.priority) === true
          ? definition.priority
          : RuntimeTaskPriority.NORMAL,
      dependencies: Array.isArray(definition.dependencies)
        ? [...definition.dependencies]
        : [],
      tags: Array.isArray(definition.tags) ? [...definition.tags] : [],
      isolated: definition.isolated !== false,
      timeout: definition.timeout || this.defaultTimeout,
      retryPolicy: {
        ...this.defaultRetryPolicy,
        ...(definition.retryPolicy || {})
      },
      maxConcurrentRuns: definition.maxConcurrentRuns || 1,
      createdAt: now,
      updatedAt: now,
      scheduledAt: definition.scheduledAt || now,
      startedAt: null,
      completedAt: null,
      lastRunAt: null,
      attempts: 0,
      failures: 0,
      result: undefined,
      error: null,
      cronExpression: definition.cronExpression || null,
      intervalMs: definition.intervalMs || null,
      delayMs: definition.delayMs || null,
      metadata: definition.metadata || {}
    };
  }

  _registerTask(task) {
    if (this.tasks.has(task.id)) {
      throw new Error(`Task already exists: ${task.id}`);
    }

    this.tasks.set(task.id, task);
    this.cancelTokens.set(task.id, new EnterpriseRuntimeCancellationToken());

    this.schedulerMetrics.scheduled += 1;

    this._transition(task, RuntimeTaskState.SCHEDULED);

    this._emit("runtime:scheduler:task-scheduled", {
      taskId: task.id,
      name: task.name,
      type: task.type
    });

    this._audit("task.scheduled", {
      taskId: task.id,
      name: task.name,
      type: task.type
    });
  }

  _enqueue(taskId, front = false) {
    const task = this.tasks.get(taskId);
    if (!task || this.shuttingDown) return;

    if (!this._dependenciesSatisfied(task)) {
      this._transition(task, RuntimeTaskState.WAITING_DEPENDENCIES);
      this._preventDependencyDeadlock(task);
      setTimeout(() => this._enqueue(taskId), 50);
      return;
    }

    if (this.queue.includes(taskId)) return;

    this._transition(task, RuntimeTaskState.QUEUED);

    if (front) {
      this.queue.unshift(taskId);
    } else {
      this.queue.push(taskId);
    }

    this.queue.sort((a, b) => {
      const taskA = this.tasks.get(a);
      const taskB = this.tasks.get(b);
      return (taskB?.priority || 0) - (taskA?.priority || 0);
    });

    this.schedulerMetrics.queued += 1;
    this.schedulerMetrics.queueDepth = this.queue.length;

    this._drainQueue();
  }

  _drainQueue() {
    if (!this.started || this.shuttingDown) return;

    while (this.running.size < this.maxConcurrency && this.queue.length > 0) {
      const taskId = this.queue.shift();
      const task = this.tasks.get(taskId);

      if (!task) continue;

      if (task.state === RuntimeTaskState.CANCELLED) continue;

      this._executeTask(task).catch((error) => {
        this._log("error", "Unhandled scheduler execution error", {
          taskId,
          error
        });
      });
    }

    this.schedulerMetrics.queueDepth = this.queue.length;
  }

  async _executeTask(task) {
    if (this.running.has(task.id)) return;

    const token = this.cancelTokens.get(task.id);
    if (!token || token.cancelled) {
      this._transition(task, RuntimeTaskState.CANCELLED);
      return;
    }

    this.running.set(task.id, task);
    this._transition(task, RuntimeTaskState.RUNNING);

    task.startedAt = Date.now();
    task.lastRunAt = task.startedAt;
    task.attempts += 1;

    this.schedulerMetrics.active = this.running.size;
    this.schedulerMetrics.executed += 1;
    this.schedulerMetrics.lastRunAt = Date.now();

    this._emit("runtime:scheduler:task-started", {
      taskId: task.id,
      attempt: task.attempts
    });

    const timeoutController = this._createTimeout(task, token);

    try {
      const executionScope = await this._createExecutionScope(task);

      const result = await Promise.race([
        this._invokeTask(task, token, executionScope),
        timeoutController.promise
      ]);

      task.result = result;
      task.error = null;
      task.completedAt = Date.now();

      this.completed.add(task.id);
      this._transition(task, RuntimeTaskState.COMPLETED);

      this.schedulerMetrics.completed += 1;

      this._emit("runtime:scheduler:task-completed", {
        taskId: task.id,
        duration: task.completedAt - task.startedAt
      });

      this._audit("task.completed", {
        taskId: task.id,
        duration: task.completedAt - task.startedAt
      });

      await this._disposeExecutionScope(executionScope);

      if (task.type === RuntimeTaskType.CRON && !this.shuttingDown) {
        this._scheduleNextCron(task.id);
      }
    } catch (error) {
      await this._handleTaskFailure(task, error);
    } finally {
      timeoutController.clear();
      this.running.delete(task.id);
      this.schedulerMetrics.active = this.running.size;
      this._drainQueue();
    }
  }

  async _invokeTask(task, token, executionScope) {
    token.throwIfCancelled();

    const context = {
      task: this._publicTask(task),
      payload: task.payload,
      token,
      scheduler: this,
      runtime: this.runtime,
      container: this.container,
      scope: executionScope || this.scope,
      lifecycle: this.lifecycle,
      persistence: this.persistence,
      logger: this.logger,
      emit: (eventName, payload) => this._emit(eventName, payload)
    };

    if (typeof task.handler === "function") {
      return await task.handler(context);
    }

    const service = await this._resolveService(task.service, executionScope);
    const action = service?.[task.action];

    if (typeof action !== "function") {
      throw new Error(`Task action not found: ${task.service}.${task.action}`);
    }

    return await action.call(service, context);
  }

  async _handleTaskFailure(task, error) {
    const isTimeout = error?.name === "EnterpriseRuntimeTaskTimeout";
    const isCancelled = error?.name === "EnterpriseRuntimeTaskCancelled";

    task.failures += 1;
    task.error = {
      name: error?.name || "Error",
      message: error?.message || String(error),
      stack: error?.stack || null
    };

    if (isCancelled) {
      this._transition(task, RuntimeTaskState.CANCELLED);
      this.schedulerMetrics.cancelled += 1;
      return;
    }

    if (isTimeout) {
      this._transition(task, RuntimeTaskState.TIMEOUT);
      this.schedulerMetrics.timedOut += 1;
    }

    const retryPolicy = task.retryPolicy;
    const shouldRetry = task.failures <= retryPolicy.retries;

    if (shouldRetry && !this.shuttingDown) {
      const delay = this._computeRetryDelay(retryPolicy, task.failures);

      this.schedulerMetrics.retries += 1;
      this._transition(task, RuntimeTaskState.RETRYING, { delay });

      this._emit("runtime:scheduler:task-retrying", {
        taskId: task.id,
        attempt: task.attempts,
        failures: task.failures,
        delay
      });

      setTimeout(() => this._enqueue(task.id), delay);
      return;
    }

    this.failed.add(task.id);
    this.schedulerMetrics.failed += 1;
    this.schedulerMetrics.lastErrorAt = Date.now();

    this._transition(task, RuntimeTaskState.FAILED);

    this._emit("runtime:scheduler:task-failed", {
      taskId: task.id,
      error: task.error
    });

    this._audit("task.failed", {
      taskId: task.id,
      error: task.error
    });

    this._log("error", "Runtime scheduled task failed", {
      taskId: task.id,
      taskName: task.name,
      error: task.error
    });
  }

  _dependenciesSatisfied(task) {
    return task.dependencies.every((dependencyId) => {
      const dependency = this.tasks.get(dependencyId);
      return dependency && dependency.state === RuntimeTaskState.COMPLETED;
    });
  }

  _preventDependencyDeadlock(task) {
    const visited = new Set();
    const stack = new Set();

    const visit = (taskId) => {
      if (stack.has(taskId)) return true;
      if (visited.has(taskId)) return false;

      visited.add(taskId);
      stack.add(taskId);

      const current = this.tasks.get(taskId);
      if (current) {
        for (const dependencyId of current.dependencies) {
          if (visit(dependencyId)) return true;
        }
      }

      stack.delete(taskId);
      return false;
    };

    if (visit(task.id)) {
      this._transition(task, RuntimeTaskState.FAILED, {
        reason: "dependency deadlock detected"
      });

      throw new Error(`Dependency deadlock detected for task: ${task.id}`);
    }
  }

  _createTimeout(task, token) {
    let timer = null;

    const promise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        token.cancel(`Task timeout after ${task.timeout}ms`);

        const error = new Error(`Task timeout after ${task.timeout}ms`);
        error.name = "EnterpriseRuntimeTaskTimeout";
        reject(error);
      }, task.timeout);
    });

    return {
      promise,
      clear: () => clearTimeout(timer)
    };
  }

  _computeRetryDelay(policy, failureCount) {
    const base = policy.delay * Math.pow(policy.factor, Math.max(0, failureCount - 1));
    const capped = Math.min(base, policy.maxDelay);

    if (!policy.jitter) return capped;

    const jitter = capped * 0.2 * Math.random();
    return Math.round(capped + jitter);
  }

  async _resolveService(serviceName, executionScope) {
    if (!serviceName) return null;

    if (executionScope?.resolve) {
      return await executionScope.resolve(serviceName);
    }

    if (this.scope?.resolve) {
      return await this.scope.resolve(serviceName);
    }

    if (this.container?.resolve) {
      return await this.container.resolve(serviceName);
    }

    if (this.runtime?.resolve) {
      return await this.runtime.resolve(serviceName);
    }

    throw new Error(`Unable to resolve service: ${serviceName}`);
  }

  async _createExecutionScope(task) {
    if (!task.isolated) return this.scope;

    if (this.scope?.createChildScope) {
      return await this.scope.createChildScope(`scheduler:${task.id}`);
    }

    if (this.container?.createScope) {
      return await this.container.createScope(`scheduler:${task.id}`);
    }

    return this.scope;
  }

  async _disposeExecutionScope(scope) {
    if (!scope || scope === this.scope) return;

    if (typeof scope.dispose === "function") {
      await scope.dispose();
    }
  }

  _scheduleNextCron(taskId) {
    const task = this.tasks.get(taskId);
    if (!task || !task.cronExpression) return;

    const nextTime = this._nextCronTime(task.cronExpression);
    const delay = Math.max(0, nextTime - Date.now());

    task.scheduledAt = nextTime;

    const timer = setTimeout(() => {
      this.timers.delete(task.id);
      this._enqueue(task.id);
    }, delay);

    this.timers.set(task.id, timer);
  }

  _nextCronTime(expression) {
    const parts = String(expression || "").trim().split(/\s+/);

    if (parts.length !== 5) {
      throw new Error(`Unsupported cron expression: ${expression}`);
    }

    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
    const now = new Date();

    for (let offset = 1; offset <= 366 * 24 * 60; offset++) {
      const candidate = new Date(now.getTime() + offset * 60000);

      if (
        this._cronMatches(minute, candidate.getMinutes()) &&
        this._cronMatches(hour, candidate.getHours()) &&
        this._cronMatches(dayOfMonth, candidate.getDate()) &&
        this._cronMatches(month, candidate.getMonth() + 1) &&
        this._cronMatches(dayOfWeek, candidate.getDay())
      ) {
        candidate.setSeconds(0, 0);
        return candidate.getTime();
      }
    }

    throw new Error(`Unable to compute next cron execution: ${expression}`);
  }

  _cronMatches(part, value) {
    if (part === "*") return true;

    if (part.includes("/")) {
      const [base, stepRaw] = part.split("/");
      const step = Number(stepRaw);
      if (!Number.isFinite(step) || step <= 0) return false;
      if (base === "*") return value % step === 0;
    }

    if (part.includes(",")) {
      return part.split(",").some((entry) => this._cronMatches(entry, value));
    }

    if (part.includes("-")) {
      const [start, end] = part.split("-").map(Number);
      return value >= start && value <= end;
    }

    return Number(part) === value;
  }

  async _restorePersistedTasks() {
    if (!this.persistScheduledTasks || !this.persistence) return;

    const store =
      this.persistence.scheduler ||
      this.persistence.runtimeScheduler ||
      this.persistence;

    if (typeof store.loadScheduledTasks !== "function") return;

    const persisted = await store.loadScheduledTasks(this.id);

    if (!Array.isArray(persisted)) return;

    for (const record of persisted) {
      if (!record || this.tasks.has(record.id)) continue;
      if (!record.handler && !record.service) continue;

      const task = this._createTask(record, record.type || RuntimeTaskType.MANUAL);
      this._registerTask(task);

      if (task.type === RuntimeTaskType.CRON) {
        this._scheduleNextCron(task.id);
      } else if (task.type === RuntimeTaskType.PERIODIC) {
        this.schedulePeriodic(task, task.intervalMs);
      } else if (task.scheduledAt > Date.now()) {
        this.scheduleDelayed(task, task.scheduledAt - Date.now());
      } else {
        this._enqueue(task.id);
      }
    }
  }

  async _persistScheduledTasks() {
    if (!this.persistScheduledTasks || !this.persistence) return;

    const store =
      this.persistence.scheduler ||
      this.persistence.runtimeScheduler ||
      this.persistence;

    if (typeof store.saveScheduledTasks !== "function") return;

    const serializableTasks = Array.from(this.tasks.values())
      .filter((task) =>
        [
          RuntimeTaskType.DELAYED,
          RuntimeTaskType.PERIODIC,
          RuntimeTaskType.CRON,
          RuntimeTaskType.MANUAL
        ].includes(task.type)
      )
      .map((task) => ({
        ...this._publicTask(task),
        handler: null
      }));

    await store.saveScheduledTasks(this.id, serializableTasks);
  }

  async _waitForRunningTasks(timeout) {
    const started = Date.now();

    while (this.running.size > 0 && Date.now() - started < timeout) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }

    if (this.running.size > 0) {
      for (const token of this.cancelTokens.values()) {
        token.cancel("graceful shutdown timeout");
      }
    }
  }

  _transition(task, state, metadata = {}) {
    task.state = state;
    task.updatedAt = Date.now();

    this._emit("runtime:scheduler:task-state-changed", {
      taskId: task.id,
      state,
      metadata
    });

    this._recordMetric("runtime.scheduler.task.transition", {
      taskId: task.id,
      state
    });
  }

  _integrateLifecycle() {
    if (!this.lifecycle) return;

    if (typeof this.lifecycle.on === "function") {
      this.lifecycle.on("shutdown", this._boundLifecycleShutdown);
      this.lifecycle.on("beforeShutdown", this._boundLifecycleShutdown);
    }

    if (typeof this.lifecycle.registerService === "function") {
      this.lifecycle.registerService(this.id, {
        start: () => this.start(),
        stop: () => this.shutdown({ graceful: true }),
        dispose: () => this.dispose()
      });
    }
  }

  _publicTask(task) {
    return {
      id: task.id,
      name: task.name,
      type: task.type,
      state: task.state,
      priority: task.priority,
      dependencies: [...task.dependencies],
      tags: [...task.tags],
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      scheduledAt: task.scheduledAt,
      startedAt: task.startedAt,
      completedAt: task.completedAt,
      lastRunAt: task.lastRunAt,
      attempts: task.attempts,
      failures: task.failures,
      timeout: task.timeout,
      retryPolicy: { ...task.retryPolicy },
      cronExpression: task.cronExpression,
      intervalMs: task.intervalMs,
      delayMs: task.delayMs,
      metadata: { ...task.metadata },
      error: task.error
    };
  }

  _emit(eventName, payload = {}) {
    const enriched = {
      schedulerId: this.id,
      timestamp: Date.now(),
      ...payload
    };

    if (this.events?.emit) {
      this.events.emit(eventName, enriched);
    }

    if (this.runtime?.emit) {
      this.runtime.emit(eventName, enriched);
    }
  }

  _recordMetric(name, value) {
    if (this.metrics?.record) {
      this.metrics.record(name, value);
    }

    if (this.monitoring?.record) {
      this.monitoring.record(name, value);
    }
  }

  _audit(action, payload) {
    if (this.audit?.record) {
      this.audit.record({
        action,
        schedulerId: this.id,
        timestamp: Date.now(),
        payload
      });
    }
  }

  _log(level, message, meta = {}) {
    const logger = this.logger || console;
    const entry = {
      schedulerId: this.id,
      timestamp: Date.now(),
      ...meta
    };

    if (typeof logger[level] === "function") {
      logger[level](message, entry);
    } else if (typeof logger.log === "function") {
      logger.log(level, message, entry);
    }
  }

  _assertNotDisposed() {
    if (this.disposed) {
      throw new Error("EnterpriseRuntimeScheduler has been disposed");
    }
  }
}

export function createEnterpriseRuntimeScheduler(options = {}) {
  return new EnterpriseRuntimeScheduler(options);
}

export default EnterpriseRuntimeScheduler;