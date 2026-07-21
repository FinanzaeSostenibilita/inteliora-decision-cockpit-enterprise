/**
 * EnterprisePersistenceScheduler.js
 *
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - Enterprise Scheduler
 */

class EnterpriseCancellationToken {
  constructor(reason = null) {
    this.cancelled = false;
    this.reason = reason;
    this.cancelledAt = null;
  }

  cancel(reason = "cancelled") {
    this.cancelled = true;
    this.reason = reason;
    this.cancelledAt = new Date().toISOString();
  }

  throwIfCancelled() {
    if (this.cancelled) {
      const error = new Error(`Scheduler task cancelled: ${this.reason}`);
      error.code = "TASK_CANCELLED";
      throw error;
    }
  }
}

class EnterprisePriorityQueue {
  constructor() {
    this.items = [];
  }

  enqueue(task) {
    this.items.push(task);
    this.items.sort((a, b) => {
      const priorityDiff = b.priority - a.priority;
      if (priorityDiff !== 0) return priorityDiff;
      return a.createdAt - b.createdAt;
    });
  }

  dequeue() {
    return this.items.shift() || null;
  }

  remove(taskId) {
    const index = this.items.findIndex((item) => item.id === taskId);
    if (index >= 0) {
      return this.items.splice(index, 1)[0];
    }
    return null;
  }

  clear() {
    this.items = [];
  }

  size() {
    return this.items.length;
  }

  values() {
    return [...this.items];
  }
}

export default class EnterprisePersistenceScheduler {
  constructor(options = {}) {
    this.engine = options.engine || null;
    this.adapter = options.adapter || null;
    this.store = options.store || null;
    this.serializer = options.serializer || null;
    this.validator = options.validator || null;
    this.recovery = options.recovery || null;
    this.versionManager = options.versionManager || null;
    this.migration = options.migration || null;
    this.backup = options.backup || null;
    this.compression = options.compression || null;
    this.encryption = options.encryption || null;
    this.integrity = options.integrity || null;
    this.checksum = options.checksum || null;
    this.exporter = options.exporter || null;
    this.importer = options.importer || null;
    this.audit = options.audit || null;
    this.snapshot = options.snapshot || null;
    this.transaction = options.transaction || null;
    this.cache = options.cache || null;

    this.logger = options.logger || console;
    this.metrics = options.metrics || null;
    this.monitor = options.monitor || null;

    this.maxConcurrency = Number.isInteger(options.maxConcurrency)
      ? Math.max(1, options.maxConcurrency)
      : 4;

    this.defaultTimeout = options.defaultTimeout || 30000;
    this.defaultRetries = options.defaultRetries || 3;
    this.defaultBackoffBase = options.defaultBackoffBase || 250;
    this.defaultBackoffMax = options.defaultBackoffMax || 15000;

    this.tasks = new Map();
    this.queue = new EnterprisePriorityQueue();
    this.running = new Map();
    this.history = [];
    this.hooks = new Map();

    this.paused = false;
    this.started = false;
    this.destroyed = false;

    this.timers = new Map();
    this.dependencyIndex = new Map();

    this.worker = options.worker || this.defaultWorker.bind(this);
  }

  start() {
    this.ensureActive();

    if (this.started) return this;

    this.started = true;
    this.paused = false;

    this.log("info", "EnterprisePersistenceScheduler started");
    this.emitHook("start", this.getState());

    this.scheduleInternalMaintenanceTasks();
    this.drain();

    return this;
  }

  stop({ cancelRunning = false } = {}) {
    if (!this.started) return this;

    this.started = false;
    this.paused = true;

    for (const timer of this.timers.values()) {
      clearTimeout(timer);
      clearInterval(timer);
    }

    this.timers.clear();

    if (cancelRunning) {
      for (const task of this.running.values()) {
        task.token.cancel("scheduler stopped");
      }
    }

    this.log("info", "EnterprisePersistenceScheduler stopped");
    this.emitHook("stop", this.getState());

    return this;
  }

  destroy() {
    this.stop({ cancelRunning: true });

    this.destroyed = true;
    this.queue.clear();
    this.tasks.clear();
    this.running.clear();
    this.dependencyIndex.clear();

    this.log("info", "EnterprisePersistenceScheduler destroyed");

    return this;
  }

  pause() {
    this.ensureActive();

    this.paused = true;
    this.emitHook("pause", this.getState());
    this.log("info", "EnterprisePersistenceScheduler paused");

    return this;
  }

  resume() {
    this.ensureActive();

    this.paused = false;
    this.emitHook("resume", this.getState());
    this.log("info", "EnterprisePersistenceScheduler resumed");

    this.drain();

    return this;
  }

  schedule(taskDefinition = {}) {
    this.ensureActive();

    const task = this.normalizeTask(taskDefinition);

    this.tasks.set(task.id, task);
    this.indexDependencies(task);

    this.emitHook("task:scheduled", task);
    this.auditEvent("SCHEDULER_TASK_SCHEDULED", task);

    if (task.delay > 0) {
      const timer = setTimeout(() => {
        this.timers.delete(task.id);
        this.enqueueIfReady(task.id);
      }, task.delay);

      this.timers.set(task.id, timer);
    } else if (task.cron) {
      this.scheduleCronTask(task);
    } else if (task.interval) {
      this.scheduleIntervalTask(task);
    } else {
      this.enqueueIfReady(task.id);
    }

    return task.id;
  }

  scheduleDelayed(id, delay, handler, options = {}) {
    return this.schedule({
      ...options,
      id,
      delay,
      handler,
      type: "delayed",
    });
  }

  scheduleInterval(id, interval, handler, options = {}) {
    return this.schedule({
      ...options,
      id,
      interval,
      handler,
      type: "interval",
      recurring: true,
    });
  }

  scheduleCron(id, cron, handler, options = {}) {
    return this.schedule({
      ...options,
      id,
      cron,
      handler,
      type: "cron",
      recurring: true,
    });
  }

  scheduleTransaction(id, operation, options = {}) {
    return this.schedule({
      ...options,
      id,
      type: "transaction",
      handler: async (context) => {
        if (this.transaction?.run) {
          return this.transaction.run(operation, context);
        }

        if (typeof operation === "function") {
          return operation(context);
        }

        throw new Error("Transaction scheduler requires transaction.run or operation function");
      },
    });
  }

  scheduleSnapshot(id = "enterprise:snapshot", options = {}) {
    return this.schedule({
      id,
      type: "snapshot",
      priority: options.priority ?? 70,
      interval: options.interval,
      cron: options.cron,
      recurring: Boolean(options.interval || options.cron),
      handler: async (context) => {
        if (!this.snapshot) return null;
        if (this.snapshot.createSnapshot) return this.snapshot.createSnapshot(context);
        if (this.snapshot.create) return this.snapshot.create(context);
        return null;
      },
      ...options,
    });
  }

  scheduleBackup(id = "enterprise:backup", options = {}) {
    return this.schedule({
      id,
      type: "backup",
      priority: options.priority ?? 65,
      interval: options.interval,
      cron: options.cron,
      recurring: Boolean(options.interval || options.cron),
      handler: async (context) => {
        if (!this.backup) return null;
        if (this.backup.createBackup) return this.backup.createBackup(context);
        if (this.backup.backup) return this.backup.backup(context);
        if (this.backup.create) return this.backup.create(context);
        return null;
      },
      ...options,
    });
  }

  scheduleCacheMaintenance(id = "enterprise:cache:maintenance", options = {}) {
    return this.schedule({
      id,
      type: "cache-maintenance",
      priority: options.priority ?? 40,
      interval: options.interval || 60000,
      recurring: true,
      handler: async () => {
        if (!this.cache) return null;
        if (this.cache.maintain) return this.cache.maintain();
        if (this.cache.prune) return this.cache.prune();
        if (this.cache.clearExpired) return this.cache.clearExpired();
        return null;
      },
      ...options,
    });
  }

  scheduleExpiration(id = "enterprise:expiration", options = {}) {
    return this.schedule({
      id,
      type: "expiration",
      priority: options.priority ?? 35,
      interval: options.interval || 120000,
      recurring: true,
      handler: async () => {
        if (this.store?.expire) return this.store.expire();
        if (this.cache?.clearExpired) return this.cache.clearExpired();
        return null;
      },
      ...options,
    });
  }

  scheduleRecovery(id = "enterprise:recovery", options = {}) {
    return this.schedule({
      id,
      type: "recovery",
      priority: options.priority ?? 90,
      handler: async (context) => {
        if (!this.recovery) return null;
        if (this.recovery.recover) return this.recovery.recover(context);
        if (this.recovery.restore) return this.recovery.restore(context);
        return null;
      },
      ...options,
    });
  }

  cancel(taskId, reason = "manual cancellation") {
    const task = this.tasks.get(taskId);

    if (!task) return false;

    task.status = "cancelled";
    task.token.cancel(reason);

    this.queue.remove(taskId);

    if (this.timers.has(taskId)) {
      clearTimeout(this.timers.get(taskId));
      clearInterval(this.timers.get(taskId));
      this.timers.delete(taskId);
    }

    this.emitHook("task:cancelled", task);
    this.auditEvent("SCHEDULER_TASK_CANCELLED", task);

    return true;
  }

  remove(taskId) {
    this.cancel(taskId, "removed");

    this.tasks.delete(taskId);
    this.dependencyIndex.delete(taskId);

    for (const dependents of this.dependencyIndex.values()) {
      dependents.delete(taskId);
    }

    return true;
  }

  retry(taskId) {
    const task = this.tasks.get(taskId);

    if (!task) return false;

    task.status = "pending";
    task.attempts = 0;
    task.error = null;
    task.token = new EnterpriseCancellationToken();

    this.enqueueIfReady(taskId);

    return true;
  }

  on(event, handler) {
    if (!this.hooks.has(event)) {
      this.hooks.set(event, new Set());
    }

    this.hooks.get(event).add(handler);

    return () => this.off(event, handler);
  }

  off(event, handler) {
    if (this.hooks.has(event)) {
      this.hooks.get(event).delete(handler);
    }
  }

  getTask(taskId) {
    return this.tasks.get(taskId) || null;
  }

  getHistory(limit = 100) {
    return this.history.slice(-limit);
  }

  getState() {
    return {
      started: this.started,
      paused: this.paused,
      destroyed: this.destroyed,
      maxConcurrency: this.maxConcurrency,
      queued: this.queue.size(),
      running: this.running.size,
      totalTasks: this.tasks.size,
      historySize: this.history.length,
    };
  }

  normalizeTask(definition) {
    if (!definition.handler || typeof definition.handler !== "function") {
      throw new Error("Scheduler task requires a handler function");
    }

    const now = Date.now();

    return {
      id: definition.id || this.generateId("task"),
      type: definition.type || "task",
      name: definition.name || definition.id || "Unnamed Scheduler Task",
      handler: definition.handler,
      payload: definition.payload ?? null,
      priority: Number.isFinite(definition.priority) ? definition.priority : 50,
      dependencies: Array.isArray(definition.dependencies) ? definition.dependencies : [],
      delay: Number.isFinite(definition.delay) ? Math.max(0, definition.delay) : 0,
      interval: Number.isFinite(definition.interval) ? Math.max(1, definition.interval) : null,
      cron: definition.cron || null,
      recurring: Boolean(definition.recurring || definition.interval || definition.cron),
      timeout: definition.timeout || this.defaultTimeout,
      retries: Number.isInteger(definition.retries) ? definition.retries : this.defaultRetries,
      backoffBase: definition.backoffBase || this.defaultBackoffBase,
      backoffMax: definition.backoffMax || this.defaultBackoffMax,
      metadata: definition.metadata || {},
      token: definition.token || new EnterpriseCancellationToken(),
      status: "pending",
      attempts: 0,
      createdAt: now,
      updatedAt: now,
      startedAt: null,
      finishedAt: null,
      nextRunAt: definition.nextRunAt || null,
      lastRunAt: null,
      result: null,
      error: null,
    };
  }

  enqueueIfReady(taskId) {
    const task = this.tasks.get(taskId);

    if (!task || task.status === "cancelled") return false;

    if (!this.dependenciesSatisfied(task)) {
      task.status = "waiting";
      return false;
    }

    if (task.status === "running") return false;

    task.status = "queued";
    task.updatedAt = Date.now();

    this.queue.enqueue(task);
    this.emitHook("task:queued", task);

    this.drain();

    return true;
  }

  async drain() {
    if (!this.started || this.paused || this.destroyed) return;

    while (
      this.running.size < this.maxConcurrency &&
      this.queue.size() > 0 &&
      !this.paused
    ) {
      const task = this.queue.dequeue();

      if (!task || task.status === "cancelled") continue;

      this.execute(task);
    }
  }

  async execute(task) {
    task.status = "running";
    task.startedAt = Date.now();
    task.updatedAt = Date.now();
    task.attempts += 1;

    this.running.set(task.id, task);

    this.emitHook("task:start", task);
    this.monitorEvent("task:start", task);
    this.metric("scheduler.task.started", 1, task);

    try {
      task.token.throwIfCancelled();

      const result = await this.withTimeout(
        this.worker(task, this.createExecutionContext(task)),
        task.timeout,
        task.token
      );

      task.status = "completed";
      task.result = result;
      task.error = null;
      task.finishedAt = Date.now();
      task.lastRunAt = task.finishedAt;
      task.updatedAt = task.finishedAt;

      this.recordHistory(task, "completed");
      this.emitHook("task:success", task);
      this.monitorEvent("task:success", task);
      this.metric("scheduler.task.completed", 1, task);

      this.releaseDependents(task.id);

      if (task.recurring && task.status !== "cancelled") {
        this.rescheduleRecurring(task);
      }
    } catch (error) {
      task.error = this.serializeError(error);
      task.updatedAt = Date.now();

      if (task.token.cancelled) {
        task.status = "cancelled";
        this.recordHistory(task, "cancelled");
        this.emitHook("task:cancelled", task);
        this.metric("scheduler.task.cancelled", 1, task);
      } else if (task.attempts <= task.retries) {
        task.status = "retrying";
        this.recordHistory(task, "retrying");
        this.emitHook("task:retry", task);
        this.metric("scheduler.task.retry", 1, task);

        const delay = this.calculateBackoff(task);
        const timer = setTimeout(() => {
          this.timers.delete(`${task.id}:retry`);
          this.enqueueIfReady(task.id);
        }, delay);

        this.timers.set(`${task.id}:retry`, timer);
      } else {
        task.status = "failed";
        task.finishedAt = Date.now();

        this.recordHistory(task, "failed");
        this.emitHook("task:error", task);
        this.monitorEvent("task:error", task);
        this.metric("scheduler.task.failed", 1, task);

        this.auditEvent("SCHEDULER_TASK_FAILED", task);
      }
    } finally {
      this.running.delete(task.id);
      this.drain();
    }
  }

  async defaultWorker(task, context) {
    return task.handler(context);
  }

  createExecutionContext(task) {
    return {
      task,
      payload: task.payload,
      token: task.token,
      scheduler: this,
      engine: this.engine,
      adapter: this.adapter,
      store: this.store,
      serializer: this.serializer,
      validator: this.validator,
      recovery: this.recovery,
      versionManager: this.versionManager,
      migration: this.migration,
      backup: this.backup,
      compression: this.compression,
      encryption: this.encryption,
      integrity: this.integrity,
      checksum: this.checksum,
      exporter: this.exporter,
      importer: this.importer,
      audit: this.audit,
      snapshot: this.snapshot,
      transaction: this.transaction,
      cache: this.cache,
    };
  }

  withTimeout(promise, timeout, token) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        token.cancel("timeout");
        const error = new Error(`Scheduler task timed out after ${timeout}ms`);
        error.code = "TASK_TIMEOUT";
        reject(error);
      }, timeout);

      Promise.resolve(promise)
        .then((value) => {
          clearTimeout(timer);
          resolve(value);
        })
        .catch((error) => {
          clearTimeout(timer);
          reject(error);
        });
    });
  }

  dependenciesSatisfied(task) {
    return task.dependencies.every((dependencyId) => {
      const dependency = this.tasks.get(dependencyId);
      return dependency && dependency.status === "completed";
    });
  }

  indexDependencies(task) {
    for (const dependency of task.dependencies) {
      if (!this.dependencyIndex.has(dependency)) {
        this.dependencyIndex.set(dependency, new Set());
      }

      this.dependencyIndex.get(dependency).add(task.id);
    }
  }

  releaseDependents(taskId) {
    const dependents = this.dependencyIndex.get(taskId);

    if (!dependents) return;

    for (const dependentId of dependents) {
      this.enqueueIfReady(dependentId);
    }
  }

  calculateBackoff(task) {
    const exponential = task.backoffBase * 2 ** Math.max(0, task.attempts - 1);
    const jitter = Math.floor(Math.random() * task.backoffBase);
    return Math.min(task.backoffMax, exponential + jitter);
  }

  scheduleIntervalTask(task) {
    task.nextRunAt = Date.now() + task.interval;

    const timer = setInterval(() => {
      if (!this.started || this.paused || task.status === "cancelled") return;

      const clone = this.cloneRecurringTask(task);
      this.tasks.set(clone.id, clone);
      this.enqueueIfReady(clone.id);
    }, task.interval);

    this.timers.set(task.id, timer);
  }

  scheduleCronTask(task) {
    const scheduleNext = () => {
      if (!this.started || task.status === "cancelled") return;

      const delay = this.getCronDelay(task.cron);
      task.nextRunAt = Date.now() + delay;

      const timer = setTimeout(() => {
        if (!this.paused) {
          const clone = this.cloneRecurringTask(task);
          this.tasks.set(clone.id, clone);
          this.enqueueIfReady(clone.id);
        }

        scheduleNext();
      }, delay);

      this.timers.set(task.id, timer);
    };

    scheduleNext();
  }

  rescheduleRecurring(task) {
    if (task.interval || task.cron) return;

    const clone = this.cloneRecurringTask(task);
    this.tasks.set(clone.id, clone);
    this.enqueueIfReady(clone.id);
  }

  cloneRecurringTask(task) {
    const clone = {
      ...task,
      id: `${task.id}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
      status: "pending",
      attempts: 0,
      startedAt: null,
      finishedAt: null,
      result: null,
      error: null,
      token: new EnterpriseCancellationToken(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    return clone;
  }

  getCronDelay(expression) {
    const parts = String(expression).trim().split(/\s+/);

    if (parts.length !== 5) {
      throw new Error(`Invalid cron expression: ${expression}`);
    }

    const [minute] = parts;
    const now = new Date();
    const next = new Date(now);

    if (minute === "*") {
      next.setSeconds(0, 0);
      next.setMinutes(now.getMinutes() + 1);
      return next.getTime() - now.getTime();
    }

    const parsedMinute = Number(minute);

    if (!Number.isInteger(parsedMinute) || parsedMinute < 0 || parsedMinute > 59) {
      throw new Error(`Unsupported cron minute value: ${minute}`);
    }

    next.setSeconds(0, 0);
    next.setMinutes(parsedMinute);

    if (next <= now) {
      next.setHours(next.getHours() + 1);
    }

    return next.getTime() - now.getTime();
  }

  scheduleInternalMaintenanceTasks() {
    if (this.cache && !this.tasks.has("enterprise:cache:maintenance")) {
      this.scheduleCacheMaintenance();
    }

    if ((this.store || this.cache) && !this.tasks.has("enterprise:expiration")) {
      this.scheduleExpiration();
    }
  }

  recordHistory(task, status) {
    const entry = {
      id: this.generateId("history"),
      taskId: task.id,
      taskName: task.name,
      type: task.type,
      status,
      attempts: task.attempts,
      startedAt: task.startedAt,
      finishedAt: task.finishedAt,
      duration:
        task.startedAt && task.finishedAt
          ? task.finishedAt - task.startedAt
          : null,
      error: task.error,
      timestamp: new Date().toISOString(),
      metadata: task.metadata,
    };

    this.history.push(entry);

    if (this.history.length > 1000) {
      this.history.shift();
    }

    this.auditEvent("SCHEDULER_TASK_HISTORY_RECORDED", entry);
  }

  emitHook(event, payload) {
    const handlers = this.hooks.get(event);

    if (!handlers) return;

    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (error) {
        this.log("error", `Scheduler hook failed: ${event}`, error);
      }
    }
  }

  metric(name, value, task) {
    if (!this.metrics) return;

    try {
      if (typeof this.metrics.increment === "function") {
        this.metrics.increment(name, value, {
          taskId: task.id,
          type: task.type,
          status: task.status,
        });
      } else if (typeof this.metrics.record === "function") {
        this.metrics.record(name, value, {
          taskId: task.id,
          type: task.type,
          status: task.status,
        });
      }
    } catch (error) {
      this.log("error", "Scheduler metrics hook failed", error);
    }
  }

  monitorEvent(event, task) {
    if (!this.monitor) return;

    try {
      if (typeof this.monitor.emit === "function") {
        this.monitor.emit(event, task);
      } else if (typeof this.monitor.record === "function") {
        this.monitor.record(event, task);
      }
    } catch (error) {
      this.log("error", "Scheduler monitoring hook failed", error);
    }
  }

  auditEvent(action, payload) {
    if (!this.audit) return;

    try {
      if (typeof this.audit.record === "function") {
        this.audit.record({
          action,
          component: "EnterprisePersistenceScheduler",
          payload: this.sanitizeAuditPayload(payload),
          timestamp: new Date().toISOString(),
        });
      } else if (typeof this.audit.log === "function") {
        this.audit.log(action, this.sanitizeAuditPayload(payload));
      }
    } catch (error) {
      this.log("error", "Scheduler audit hook failed", error);
    }
  }

  sanitizeAuditPayload(payload) {
    if (!payload || typeof payload !== "object") return payload;

    return {
      id: payload.id,
      taskId: payload.taskId,
      taskName: payload.taskName || payload.name,
      type: payload.type,
      status: payload.status,
      attempts: payload.attempts,
      createdAt: payload.createdAt,
      updatedAt: payload.updatedAt,
      startedAt: payload.startedAt,
      finishedAt: payload.finishedAt,
      metadata: payload.metadata,
      error: payload.error,
    };
  }

  serializeError(error) {
    return {
      name: error?.name || "Error",
      message: error?.message || String(error),
      code: error?.code || null,
      stack: error?.stack || null,
    };
  }

  generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  ensureActive() {
    if (this.destroyed) {
      throw new Error("EnterprisePersistenceScheduler has been destroyed");
    }
  }

  log(level, message, data = null) {
    const logger = this.logger || console;

    if (logger[level]) {
      logger[level](message, data || "");
    } else if (logger.log) {
      logger.log(`[${level}] ${message}`, data || "");
    }
  }
}

export { EnterpriseCancellationToken, EnterprisePriorityQueue };