/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine - EnterpriseRuntimeEvents.js
 */

export const RuntimeEventPriority = Object.freeze({
  CRITICAL: 1000,
  HIGH: 750,
  NORMAL: 500,
  LOW: 250,
  BACKGROUND: 100
});

export const RuntimeEventDispatchMode = Object.freeze({
  SYNC: "sync",
  ASYNC: "async",
  SCHEDULED: "scheduled"
});

export const RuntimeEventStatus = Object.freeze({
  CREATED: "created",
  BUFFERED: "buffered",
  DISPATCHING: "dispatching",
  DELIVERED: "delivered",
  FILTERED: "filtered",
  REPLAYED: "replayed",
  FAILED: "failed",
  CANCELLED: "cancelled"
});

export const RuntimeEventSystemState = Object.freeze({
  CREATED: "created",
  STARTING: "starting",
  RUNNING: "running",
  PAUSED: "paused",
  DRAINING: "draining",
  STOPPED: "stopped",
  DISPOSED: "disposed"
});

const DEFAULT_OPTIONS = Object.freeze({
  runtimeId: "inteliora-runtime",
  serviceName: "EnterpriseRuntimeEvents",
  historyLimit: 5000,
  bufferLimit: 10000,
  deadLetterLimit: 1000,
  replayLimit: 1000,
  maxListenersPerEvent: 500,
  defaultPriority: RuntimeEventPriority.NORMAL,
  defaultDispatchMode: RuntimeEventDispatchMode.ASYNC,
  enableHistory: true,
  enableAudit: true,
  enableMetrics: true,
  enableTracing: true,
  enableBuffering: true,
  enableBackpressure: true,
  backpressureHighWatermark: 7500,
  backpressureLowWatermark: 2500,
  defaultThrottleMs: 0,
  defaultDebounceMs: 0,
  asyncBatchSize: 250,
  asyncFlushIntervalMs: 8,
  listenerTimeoutMs: 30000,
  shutdownDrainTimeoutMs: 10000,
  wildcardDelimiter: ".",
  namespaceDelimiter: ":",
  allowWildcardSubscriptions: true,
  strictTypedEvents: false,
  throwOnListenerError: false
});

const SYSTEM_EVENTS = Object.freeze({
  STARTED: "runtime.events:started",
  STOPPED: "runtime.events:stopped",
  PAUSED: "runtime.events:paused",
  RESUMED: "runtime.events:resumed",
  ERROR: "runtime.events:error",
  BACKPRESSURE_ON: "runtime.events:backpressure:on",
  BACKPRESSURE_OFF: "runtime.events:backpressure:off",
  SUBSCRIBED: "runtime.events:subscribed",
  UNSUBSCRIBED: "runtime.events:unsubscribed",
  REPLAYED: "runtime.events:replayed"
});

const now = () => Date.now();

const safeUuid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
};

const asArray = value => Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];

const cloneSafe = value => {
  if (value === undefined || value === null) return value;
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch {
      return value;
    }
  }
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
};

const normalizeEventName = name => {
  if (typeof name !== "string" || !name.trim()) {
    throw new TypeError("Runtime event name must be a non-empty string.");
  }
  return name.trim();
};

const createLogger = logger => {
  const fallback = {
    debug: () => {},
    info: () => {},
    warn: () => {},
    error: () => {}
  };
  return {
    debug: typeof logger?.debug === "function" ? logger.debug.bind(logger) : fallback.debug,
    info: typeof logger?.info === "function" ? logger.info.bind(logger) : fallback.info,
    warn: typeof logger?.warn === "function" ? logger.warn.bind(logger) : fallback.warn,
    error: typeof logger?.error === "function" ? logger.error.bind(logger) : fallback.error
  };
};

class RuntimeEventError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "RuntimeEventError";
    this.details = details;
    this.timestamp = now();
  }
}

class RuntimeEventEnvelope {
  constructor({
    id = safeUuid(),
    name,
    namespace = null,
    type = null,
    payload = null,
    metadata = {},
    priority = RuntimeEventPriority.NORMAL,
    dispatchMode = RuntimeEventDispatchMode.ASYNC,
    correlationId = null,
    causationId = null,
    traceId = null,
    source = null,
    scopeId = null,
    containerId = null,
    timestamp = now(),
    status = RuntimeEventStatus.CREATED
  }) {
    this.id = id;
    this.name = normalizeEventName(name);
    this.namespace = namespace || RuntimeEventEnvelope.deriveNamespace(this.name);
    this.type = type || this.name;
    this.payload = payload;
    this.metadata = Object.freeze({ ...metadata });
    this.priority = Number.isFinite(priority) ? priority : RuntimeEventPriority.NORMAL;
    this.dispatchMode = dispatchMode;
    this.correlationId = correlationId || id;
    this.causationId = causationId || null;
    this.traceId = traceId || correlationId || id;
    this.source = source || null;
    this.scopeId = scopeId || null;
    this.containerId = containerId || null;
    this.timestamp = timestamp;
    this.status = status;
    this.attempts = 0;
    this.errors = [];
  }

  static deriveNamespace(name) {
    const index = name.indexOf(":");
    return index > 0 ? name.slice(0, index) : "runtime";
  }

  withStatus(status) {
    this.status = status;
    return this;
  }

  addError(error) {
    this.errors.push({
      message: error?.message || String(error),
      name: error?.name || "Error",
      stack: error?.stack,
      timestamp: now()
    });
    this.status = RuntimeEventStatus.FAILED;
    return this;
  }

  snapshot() {
    return {
      id: this.id,
      name: this.name,
      namespace: this.namespace,
      type: this.type,
      payload: cloneSafe(this.payload),
      metadata: cloneSafe(this.metadata),
      priority: this.priority,
      dispatchMode: this.dispatchMode,
      correlationId: this.correlationId,
      causationId: this.causationId,
      traceId: this.traceId,
      source: this.source,
      scopeId: this.scopeId,
      containerId: this.containerId,
      timestamp: this.timestamp,
      status: this.status,
      attempts: this.attempts,
      errors: cloneSafe(this.errors)
    };
  }
}

class RuntimeEventMetrics {
  constructor() {
    this.reset();
  }

  reset() {
    this.published = 0;
    this.delivered = 0;
    this.filtered = 0;
    this.failed = 0;
    this.buffered = 0;
    this.replayed = 0;
    this.dropped = 0;
    this.subscriptions = 0;
    this.dispatchLatencyTotalMs = 0;
    this.dispatchLatencyMaxMs = 0;
    this.listenerLatencyTotalMs = 0;
    this.listenerLatencyMaxMs = 0;
    this.backpressureActivations = 0;
  }

  recordLatency(kind, ms) {
    if (!Number.isFinite(ms)) return;
    if (kind === "dispatch") {
      this.dispatchLatencyTotalMs += ms;
      this.dispatchLatencyMaxMs = Math.max(this.dispatchLatencyMaxMs, ms);
    }
    if (kind === "listener") {
      this.listenerLatencyTotalMs += ms;
      this.listenerLatencyMaxMs = Math.max(this.listenerLatencyMaxMs, ms);
    }
  }

  snapshot() {
    return {
      ...this,
      averageDispatchLatencyMs: this.delivered ? this.dispatchLatencyTotalMs / this.delivered : 0,
      averageListenerLatencyMs: this.delivered ? this.listenerLatencyTotalMs / this.delivered : 0
    };
  }
}

class RuntimeEventSubscription {
  constructor({
    id = safeUuid(),
    eventName,
    listener,
    priority = RuntimeEventPriority.NORMAL,
    once = false,
    filter = null,
    namespace = null,
    scope = null,
    signal = null,
    metadata = {},
    throttleMs = 0,
    debounceMs = 0
  }) {
    if (typeof listener !== "function") {
      throw new TypeError("Runtime event listener must be a function.");
    }

    this.id = id;
    this.eventName = normalizeEventName(eventName);
    this.listener = listener;
    this.priority = priority;
    this.once = Boolean(once);
    this.filter = typeof filter === "function" ? filter : null;
    this.namespace = namespace;
    this.scope = scope;
    this.signal = signal;
    this.metadata = Object.freeze({ ...metadata });
    this.throttleMs = Math.max(0, Number(throttleMs) || 0);
    this.debounceMs = Math.max(0, Number(debounceMs) || 0);
    this.createdAt = now();
    this.lastRunAt = 0;
    this.debounceTimer = null;
    this.active = true;
  }

  canRun() {
    if (!this.active) return false;
    if (this.signal?.aborted) return false;
    if (this.throttleMs && now() - this.lastRunAt < this.throttleMs) return false;
    return true;
  }

  dispose() {
    this.active = false;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = null;
  }
}

export class EnterpriseRuntimeEvents {
  constructor(options = {}) {
    this.options = Object.freeze({ ...DEFAULT_OPTIONS, ...options });

    this.runtime = options.runtime || null;
    this.container = options.container || null;
    this.scope = options.scope || null;
    this.lifecycle = options.lifecycle || null;
    this.scheduler = options.scheduler || null;
    this.monitor = options.monitor || null;
    this.persistence = options.persistence || null;
    this.audit = options.audit || null;
    this.metricsSink = options.metrics || null;
    this.serviceDiscovery = options.serviceDiscovery || null;

    this.logger = createLogger(options.logger);

    this.state = RuntimeEventSystemState.CREATED;
    this.subscriptions = new Map();
    this.eventIndex = new Map();
    this.middlewares = [];
    this.globalFilters = [];
    this.typedSchemas = new Map();

    this.buffer = [];
    this.history = [];
    this.deadLetters = [];
    this.asyncQueue = [];
    this.flushTimer = null;
    this.backpressureActive = false;
    this.disposed = false;

    this.metrics = new RuntimeEventMetrics();

    this._boundShutdown = this.shutdown.bind(this);
    this._integrate();
  }

  _integrate() {
    this.container?.register?.("runtime.events", this, { lifecycle: "singleton" });
    this.container?.register?.(this.options.serviceName, this, { lifecycle: "singleton" });

    this.serviceDiscovery?.register?.({
      name: this.options.serviceName,
      type: "runtime-event-system",
      instance: this,
      status: "available",
      capabilities: [
        "event-bus",
        "typed-events",
        "wildcard-events",
        "event-replay",
        "event-buffering",
        "event-metrics",
        "event-audit"
      ]
    });

    this.lifecycle?.on?.("shutdown", this._boundShutdown);
    this.lifecycle?.registerDisposable?.(this);
    this.monitor?.registerHealthCheck?.("runtime.events", () => this.healthCheck());
  }

  start() {
    this._assertNotDisposed();
    if (this.state === RuntimeEventSystemState.RUNNING) return this;

    this.state = RuntimeEventSystemState.STARTING;
    this.state = RuntimeEventSystemState.RUNNING;

    this.logger.info("[RuntimeEvents] started", { runtimeId: this.options.runtimeId });
    this.publishSystem(SYSTEM_EVENTS.STARTED, { runtimeId: this.options.runtimeId }, { dispatchMode: RuntimeEventDispatchMode.SYNC });

    return this;
  }

  pause() {
    this._assertNotDisposed();
    if (this.state !== RuntimeEventSystemState.RUNNING) return this;
    this.state = RuntimeEventSystemState.PAUSED;
    this.publishSystem(SYSTEM_EVENTS.PAUSED, {}, { dispatchMode: RuntimeEventDispatchMode.SYNC });
    return this;
  }

  resume() {
    this._assertNotDisposed();
    if (this.state !== RuntimeEventSystemState.PAUSED) return this;
    this.state = RuntimeEventSystemState.RUNNING;
    this.publishSystem(SYSTEM_EVENTS.RESUMED, {}, { dispatchMode: RuntimeEventDispatchMode.SYNC });
    this.flush();
    return this;
  }

  use(middleware) {
    this._assertNotDisposed();
    if (typeof middleware !== "function") {
      throw new TypeError("Runtime event middleware must be a function.");
    }
    this.middlewares.push(middleware);
    return () => {
      this.middlewares = this.middlewares.filter(item => item !== middleware);
    };
  }

  addFilter(filter) {
    this._assertNotDisposed();
    if (typeof filter !== "function") {
      throw new TypeError("Runtime event filter must be a function.");
    }
    this.globalFilters.push(filter);
    return () => {
      this.globalFilters = this.globalFilters.filter(item => item !== filter);
    };
  }

  registerType(eventName, schemaOrValidator) {
    this._assertNotDisposed();
    const name = normalizeEventName(eventName);
    if (
      typeof schemaOrValidator !== "function" &&
      (!schemaOrValidator || typeof schemaOrValidator !== "object")
    ) {
      throw new TypeError("Runtime event schema must be a validator function or schema object.");
    }
    this.typedSchemas.set(name, schemaOrValidator);
    return this;
  }

  subscribe(eventName, listener, options = {}) {
    this._assertNotDisposed();

    const subscription = new RuntimeEventSubscription({
      eventName,
      listener,
      priority: options.priority ?? this.options.defaultPriority,
      once: options.once,
      filter: options.filter,
      namespace: options.namespace,
      scope: options.scope || this.scope,
      signal: options.signal,
      metadata: options.metadata,
      throttleMs: options.throttleMs ?? this.options.defaultThrottleMs,
      debounceMs: options.debounceMs ?? this.options.defaultDebounceMs
    });

    const list = this.eventIndex.get(subscription.eventName) || [];
    if (list.length >= this.options.maxListenersPerEvent) {
      throw new RuntimeEventError("Maximum listeners per runtime event exceeded.", {
        eventName: subscription.eventName,
        max: this.options.maxListenersPerEvent
      });
    }

    this.subscriptions.set(subscription.id, subscription);
    list.push(subscription.id);
    this.eventIndex.set(subscription.eventName, list);
    this.metrics.subscriptions = this.subscriptions.size;

    if (subscription.signal) {
      subscription.signal.addEventListener("abort", () => this.unsubscribe(subscription.id), { once: true });
    }

    this.publishSystem(SYSTEM_EVENTS.SUBSCRIBED, {
      subscriptionId: subscription.id,
      eventName: subscription.eventName
    }, { dispatchMode: RuntimeEventDispatchMode.SYNC });

    return () => this.unsubscribe(subscription.id);
  }

  once(eventName, listener, options = {}) {
    return this.subscribe(eventName, listener, { ...options, once: true });
  }

  unsubscribe(subscriptionId) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) return false;

    subscription.dispose();
    this.subscriptions.delete(subscriptionId);

    const list = this.eventIndex.get(subscription.eventName) || [];
    const next = list.filter(id => id !== subscriptionId);
    if (next.length) this.eventIndex.set(subscription.eventName, next);
    else this.eventIndex.delete(subscription.eventName);

    this.metrics.subscriptions = this.subscriptions.size;

    this.publishSystem(SYSTEM_EVENTS.UNSUBSCRIBED, {
      subscriptionId,
      eventName: subscription.eventName
    }, { dispatchMode: RuntimeEventDispatchMode.SYNC });

    return true;
  }

  publish(eventName, payload = null, options = {}) {
    this._assertNotDisposed();

    const envelope = eventName instanceof RuntimeEventEnvelope
      ? eventName
      : new RuntimeEventEnvelope({
          name: eventName,
          payload,
          metadata: options.metadata,
          priority: options.priority ?? this.options.defaultPriority,
          dispatchMode: options.dispatchMode ?? this.options.defaultDispatchMode,
          correlationId: options.correlationId,
          causationId: options.causationId,
          traceId: options.traceId,
          source: options.source || this.options.serviceName,
          scopeId: options.scopeId || this.scope?.id,
          containerId: options.containerId || this.container?.id
        });

    this._validateTypedEvent(envelope);
    this.metrics.published++;

    if (this.state === RuntimeEventSystemState.PAUSED || this.state === RuntimeEventSystemState.DRAINING) {
      return this.bufferEvent(envelope);
    }

    if (this.options.enableBackpressure && this.asyncQueue.length >= this.options.backpressureHighWatermark) {
      this._activateBackpressure();
      return this.bufferEvent(envelope);
    }

    if (envelope.dispatchMode === RuntimeEventDispatchMode.SYNC) {
      return this.dispatch(envelope);
    }

    if (envelope.dispatchMode === RuntimeEventDispatchMode.SCHEDULED && this.scheduler?.schedule) {
      this.scheduler.schedule(() => this.dispatch(envelope), {
        priority: envelope.priority,
        correlationId: envelope.correlationId
      });
      return envelope;
    }

    this.asyncQueue.push(envelope);
    this.asyncQueue.sort((a, b) => b.priority - a.priority || a.timestamp - b.timestamp);
    this._scheduleFlush();

    return envelope;
  }

  publishSystem(eventName, payload = null, options = {}) {
    if (this.disposed) return null;
    return this.publish(eventName, payload, {
      ...options,
      source: "runtime.events.system",
      priority: options.priority ?? RuntimeEventPriority.CRITICAL,
      metadata: {
        system: true,
        ...(options.metadata || {})
      }
    });
  }

  async dispatch(envelope) {
    this._assertNotDisposed();

    const event = envelope instanceof RuntimeEventEnvelope ? envelope : new RuntimeEventEnvelope(envelope);
    const startedAt = now();

    event.withStatus(RuntimeEventStatus.DISPATCHING);
    event.attempts++;

    try {
      const processed = await this._applyMiddleware(event);
      if (!processed) {
        event.withStatus(RuntimeEventStatus.CANCELLED);
        return event;
      }

      const allowed = await this._applyGlobalFilters(event);
      if (!allowed) {
        this.metrics.filtered++;
        event.withStatus(RuntimeEventStatus.FILTERED);
        this._recordHistory(event);
        return event;
      }

      const listeners = this._resolveListeners(event.name);
      for (const subscription of listeners) {
        await this._invokeSubscription(subscription, event);
      }

      event.withStatus(RuntimeEventStatus.DELIVERED);
      this.metrics.delivered++;
      this.metrics.recordLatency("dispatch", now() - startedAt);
      this._recordHistory(event);
      this._audit("event.delivered", event);

      return event;
    } catch (error) {
      return this._handleDispatchError(event, error);
    }
  }

  bufferEvent(envelope) {
    if (!this.options.enableBuffering) {
      this.metrics.dropped++;
      return envelope.withStatus(RuntimeEventStatus.CANCELLED);
    }

    if (this.buffer.length >= this.options.bufferLimit) {
      const dropped = this.buffer.shift();
      this.metrics.dropped++;
      this._toDeadLetter(dropped, new RuntimeEventError("Runtime event dropped due to buffer overflow."));
    }

    envelope.withStatus(RuntimeEventStatus.BUFFERED);
    this.buffer.push(envelope);
    this.metrics.buffered++;

    return envelope;
  }

  flush() {
    if (this.state !== RuntimeEventSystemState.RUNNING) return 0;

    const batch = this.buffer.splice(0, this.options.asyncBatchSize);
    for (const envelope of batch) {
      envelope.dispatchMode = RuntimeEventDispatchMode.ASYNC;
      this.publish(envelope);
    }

    if (this.backpressureActive && this.asyncQueue.length <= this.options.backpressureLowWatermark) {
      this._deactivateBackpressure();
    }

    return batch.length;
  }

  async replay(criteria = {}) {
    this._assertNotDisposed();

    const limit = Math.min(criteria.limit || this.options.replayLimit, this.options.replayLimit);
    const items = this.history
      .filter(item => this._matchesReplayCriteria(item, criteria))
      .slice(-limit);

    for (const item of items) {
      const replayed = new RuntimeEventEnvelope({
        ...item,
        id: safeUuid(),
        causationId: item.id,
        metadata: {
          ...(item.metadata || {}),
          replay: true,
          replayedAt: now()
        },
        status: RuntimeEventStatus.REPLAYED
      });

      this.metrics.replayed++;
      this.publish(replayed);
    }

    this.publishSystem(SYSTEM_EVENTS.REPLAYED, { count: items.length }, { dispatchMode: RuntimeEventDispatchMode.SYNC });
    return items.length;
  }

  getHistory(criteria = {}) {
    return this.history
      .filter(item => this._matchesReplayCriteria(item, criteria))
      .map(item => cloneSafe(item));
  }

  getDeadLetters() {
    return this.deadLetters.map(item => cloneSafe(item));
  }

  clearHistory() {
    this.history.length = 0;
    return this;
  }

  getMetrics() {
    return {
      ...this.metrics.snapshot(),
      queueDepth: this.asyncQueue.length,
      bufferDepth: this.buffer.length,
      deadLetterDepth: this.deadLetters.length,
      subscriptionCount: this.subscriptions.size,
      eventTypes: this.eventIndex.size,
      state: this.state,
      backpressureActive: this.backpressureActive
    };
  }

  healthCheck() {
    const metrics = this.getMetrics();
    const healthy =
      !this.disposed &&
      this.state !== RuntimeEventSystemState.DISPOSED &&
      metrics.queueDepth < this.options.backpressureHighWatermark &&
      metrics.bufferDepth < this.options.bufferLimit;

    return {
      name: "runtime.events",
      healthy,
      state: this.state,
      metrics,
      timestamp: now()
    };
  }

  async shutdown(options = {}) {
    if (this.disposed) return;
    if (this.state === RuntimeEventSystemState.STOPPED) return;

    this.state = RuntimeEventSystemState.DRAINING;
    const deadline = now() + (options.timeoutMs || this.options.shutdownDrainTimeoutMs);

    while ((this.asyncQueue.length || this.buffer.length) && now() < deadline) {
      this.flush();
      await this._flushAsyncBatch();
    }

    this.state = RuntimeEventSystemState.STOPPED;
    this.publishSystem(SYSTEM_EVENTS.STOPPED, {}, { dispatchMode: RuntimeEventDispatchMode.SYNC });

    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = null;

    this.serviceDiscovery?.unregister?.(this.options.serviceName);
    this.logger.info("[RuntimeEvents] stopped", this.getMetrics());
  }

  async dispose() {
    if (this.disposed) return;

    await this.shutdown();

    for (const subscription of this.subscriptions.values()) {
      subscription.dispose();
    }

    this.subscriptions.clear();
    this.eventIndex.clear();
    this.middlewares.length = 0;
    this.globalFilters.length = 0;
    this.asyncQueue.length = 0;
    this.buffer.length = 0;

    this.state = RuntimeEventSystemState.DISPOSED;
    this.disposed = true;
  }

  _resolveListeners(eventName) {
    const direct = this.eventIndex.get(eventName) || [];
    const wildcard = this.options.allowWildcardSubscriptions
      ? [...this.eventIndex.entries()]
          .filter(([pattern]) => pattern.includes("*") && this._wildcardMatch(pattern, eventName))
          .flatMap(([, ids]) => ids)
      : [];

    return [...new Set([...direct, ...wildcard])]
      .map(id => this.subscriptions.get(id))
      .filter(Boolean)
      .filter(subscription => subscription.active)
      .sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt);
  }

  _wildcardMatch(pattern, eventName) {
    const escaped = pattern
      .split("*")
      .map(part => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*");
    return new RegExp(`^${escaped}$`).test(eventName);
  }

  async _invokeSubscription(subscription, event) {
    if (!subscription.canRun()) return;

    if (subscription.filter) {
      const allowed = await subscription.filter(event.snapshot(), event);
      if (!allowed) {
        this.metrics.filtered++;
        return;
      }
    }

    const invoke = async () => {
      const startedAt = now();

      try {
        subscription.lastRunAt = now();

        const result = subscription.listener(event.payload, event.snapshot(), this);
        if (result && typeof result.then === "function") {
          await this._withTimeout(result, this.options.listenerTimeoutMs);
        }

        this.metrics.recordLatency("listener", now() - startedAt);

        if (subscription.once) {
          this.unsubscribe(subscription.id);
        }
      } catch (error) {
        event.addError(error);
        this.metrics.failed++;
        this._toDeadLetter(event, error);
        this._audit("event.listener.failed", event, { subscriptionId: subscription.id });

        if (this.options.throwOnListenerError) throw error;
        this.logger.error("[RuntimeEvents] listener failed", {
          eventName: event.name,
          subscriptionId: subscription.id,
          error
        });
      }
    };

    if (subscription.debounceMs) {
      if (subscription.debounceTimer) clearTimeout(subscription.debounceTimer);
      subscription.debounceTimer = setTimeout(invoke, subscription.debounceMs);
      return;
    }

    await invoke();
  }

  async _applyMiddleware(event) {
    let index = -1;

    const runner = async current => {
      index++;
      const middleware = this.middlewares[index];
      if (!middleware) return current;

      const result = await middleware(current, runner, this);
      if (result === false || result === null) return null;
      return result instanceof RuntimeEventEnvelope ? result : current;
    };

    return runner(event);
  }

  async _applyGlobalFilters(event) {
    for (const filter of this.globalFilters) {
      if (!await filter(event.snapshot(), event, this)) return false;
    }
    return true;
  }

  _validateTypedEvent(event) {
    const validator = this.typedSchemas.get(event.name);
    if (!validator) {
      if (this.options.strictTypedEvents) {
        throw new RuntimeEventError("Runtime event type is not registered.", { eventName: event.name });
      }
      return true;
    }

    if (typeof validator === "function") {
      const result = validator(event.payload, event.snapshot());
      if (result === false) {
        throw new RuntimeEventError("Runtime event payload failed validation.", { eventName: event.name });
      }
      return true;
    }

    if (validator.required && Array.isArray(validator.required)) {
      for (const key of validator.required) {
        if (!Object.prototype.hasOwnProperty.call(event.payload || {}, key)) {
          throw new RuntimeEventError("Runtime event payload missing required field.", {
            eventName: event.name,
            field: key
          });
        }
      }
    }

    return true;
  }

  _scheduleFlush() {
    if (this.flushTimer) return;

    this.flushTimer = setTimeout(async () => {
      this.flushTimer = null;
      await this._flushAsyncBatch();

      if (this.asyncQueue.length) this._scheduleFlush();
      if (this.buffer.length) this.flush();
    }, this.options.asyncFlushIntervalMs);
  }

  async _flushAsyncBatch() {
    if (this.state !== RuntimeEventSystemState.RUNNING && this.state !== RuntimeEventSystemState.DRAINING) {
      return 0;
    }

    const batch = this.asyncQueue.splice(0, this.options.asyncBatchSize);
    for (const event of batch) {
      await this.dispatch(event);
    }

    if (this.backpressureActive && this.asyncQueue.length <= this.options.backpressureLowWatermark) {
      this._deactivateBackpressure();
    }

    return batch.length;
  }

  _recordHistory(event) {
    if (!this.options.enableHistory) return;

    this.history.push(event.snapshot());
    if (this.history.length > this.options.historyLimit) {
      this.history.splice(0, this.history.length - this.options.historyLimit);
    }

    this.persistence?.save?.("runtime.events.history", this.history);
    this.metricsSink?.record?.("runtime.events.delivered", 1, {
      eventName: event.name,
      namespace: event.namespace
    });
  }

  _toDeadLetter(event, error) {
    const record = {
      event: event?.snapshot ? event.snapshot() : cloneSafe(event),
      error: {
        message: error?.message || String(error),
        name: error?.name || "Error",
        stack: error?.stack
      },
      timestamp: now()
    };

    this.deadLetters.push(record);
    if (this.deadLetters.length > this.options.deadLetterLimit) {
      this.deadLetters.splice(0, this.deadLetters.length - this.options.deadLetterLimit);
    }
  }

  _handleDispatchError(event, error) {
    event.addError(error);
    this.metrics.failed++;
    this._toDeadLetter(event, error);
    this._audit("event.dispatch.failed", event);
    this.publishSystem(SYSTEM_EVENTS.ERROR, {
      eventName: event.name,
      error: error?.message || String(error)
    }, { dispatchMode: RuntimeEventDispatchMode.SYNC });

    if (this.options.throwOnListenerError) throw error;

    this.logger.error("[RuntimeEvents] dispatch failed", {
      eventName: event.name,
      eventId: event.id,
      error
    });

    return event;
  }

  _activateBackpressure() {
    if (this.backpressureActive) return;
    this.backpressureActive = true;
    this.metrics.backpressureActivations++;
    this.publishSystem(SYSTEM_EVENTS.BACKPRESSURE_ON, this.getMetrics(), {
      dispatchMode: RuntimeEventDispatchMode.SYNC
    });
  }

  _deactivateBackpressure() {
    if (!this.backpressureActive) return;
    this.backpressureActive = false;
    this.publishSystem(SYSTEM_EVENTS.BACKPRESSURE_OFF, this.getMetrics(), {
      dispatchMode: RuntimeEventDispatchMode.SYNC
    });
  }

  _audit(action, event, extra = {}) {
    if (!this.options.enableAudit) return;

    const record = {
      action,
      runtimeId: this.options.runtimeId,
      service: this.options.serviceName,
      event: event?.snapshot ? event.snapshot() : cloneSafe(event),
      ...extra,
      timestamp: now()
    };

    this.audit?.record?.(record);
    this.audit?.log?.(record);
  }

  _matchesReplayCriteria(item, criteria) {
    if (criteria.name && item.name !== criteria.name) return false;
    if (criteria.namespace && item.namespace !== criteria.namespace) return false;
    if (criteria.correlationId && item.correlationId !== criteria.correlationId) return false;
    if (criteria.traceId && item.traceId !== criteria.traceId) return false;
    if (criteria.since && item.timestamp < criteria.since) return false;
    if (criteria.until && item.timestamp > criteria.until) return false;
    return true;
  }

  _withTimeout(promise, timeoutMs) {
    if (!timeoutMs || timeoutMs <= 0) return promise;

    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new RuntimeEventError("Runtime event listener timeout.")), timeoutMs);
      })
    ]).finally(() => clearTimeout(timer));
  }

  _assertNotDisposed() {
    if (this.disposed || this.state === RuntimeEventSystemState.DISPOSED) {
      throw new RuntimeEventError("Runtime event system has been disposed.");
    }
  }
}

export const createRuntimeEventBus = options => new EnterpriseRuntimeEvents(options);

export const createRuntimeEvent = (name, payload = null, options = {}) =>
  new RuntimeEventEnvelope({ name, payload, ...options });

export {
  RuntimeEventEnvelope,
  RuntimeEventSubscription,
  RuntimeEventMetrics,
  RuntimeEventError,
  SYSTEM_EVENTS as RuntimeSystemEvents
};

export default EnterpriseRuntimeEvents;