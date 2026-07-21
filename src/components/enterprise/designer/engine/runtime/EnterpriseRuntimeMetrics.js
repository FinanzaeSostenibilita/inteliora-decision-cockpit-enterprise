/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Runtime Metrics Engine
 *
 * File:
 * src/components/enterprise/designer/engine/runtime/EnterpriseRuntimeMetrics.js
 */

const DEFAULT_WINDOW_SIZE = 1024;
const DEFAULT_HISTORY_LIMIT = 500;
const DEFAULT_EWMA_ALPHA = 0.3;
const DEFAULT_HEALTH_SCORE = 100;

export const RuntimeMetricType = Object.freeze({
  COUNTER: 'counter',
  GAUGE: 'gauge',
  HISTOGRAM: 'histogram',
  TIMER: 'timer',
  RATE: 'rate',
  KPI: 'kpi'
});

export const RuntimeMetricSeverity = Object.freeze({
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'critical'
});

export const RuntimeMetricStatus = Object.freeze({
  OK: 'ok',
  DEGRADED: 'degraded',
  CRITICAL: 'critical',
  UNKNOWN: 'unknown'
});

export const RuntimeMetricNamespaces = Object.freeze({
  RUNTIME: 'runtime',
  ENGINE: 'engine',
  CONTAINER: 'container',
  SCOPE: 'scope',
  LIFECYCLE: 'lifecycle',
  SCHEDULER: 'scheduler',
  MONITOR: 'monitor',
  EVENTS: 'events',
  WORKER: 'worker',
  QUEUE: 'queue',
  MEMORY: 'memory',
  CPU: 'cpu',
  GC: 'gc',
  ERROR: 'error',
  AUDIT: 'audit',
  PERSISTENCE: 'persistence'
});

function now() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function wallClock() {
  return new Date().toISOString();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function safeNumber(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object') return value;

  Object.freeze(value);

  for (const key of Object.keys(value)) {
    const child = value[key];
    if (child && typeof child === 'object' && !Object.isFrozen(child)) {
      deepFreeze(child);
    }
  }

  return value;
}

function sanitizeTags(tags = {}) {
  const result = {};

  for (const [key, value] of Object.entries(tags || {})) {
    if (value === undefined || value === null) continue;
    result[String(key)] = String(value);
  }

  return result;
}

function createMetricKey(name, tags = {}) {
  const safeTags = sanitizeTags(tags);
  const tagString = Object.keys(safeTags)
    .sort()
    .map((key) => `${key}:${safeTags[key]}`)
    .join('|');

  return tagString ? `${name}{${tagString}}` : name;
}

function percentile(sortedValues, p) {
  if (!sortedValues.length) return 0;

  const index = (p / 100) * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);

  if (lower === upper) return sortedValues[lower];

  const weight = index - lower;
  return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
}

class RuntimeMutex {
  constructor() {
    this.queue = Promise.resolve();
  }

  run(fn) {
    const next = this.queue.then(fn, fn);
    this.queue = next.catch(() => undefined);
    return next;
  }
}

class SlidingWindow {
  constructor(limit = DEFAULT_WINDOW_SIZE) {
    this.limit = Math.max(1, limit);
    this.values = [];
  }

  push(value) {
    this.values.push(value);
    if (this.values.length > this.limit) {
      this.values.shift();
    }
  }

  clear() {
    this.values.length = 0;
  }

  snapshot() {
    return [...this.values];
  }

  get size() {
    return this.values.length;
  }
}

class MovingAverage {
  constructor(limit = DEFAULT_WINDOW_SIZE) {
    this.window = new SlidingWindow(limit);
  }

  push(value) {
    this.window.push(value);
  }

  value() {
    const values = this.window.snapshot();
    if (!values.length) return 0;
    return values.reduce((sum, item) => sum + item, 0) / values.length;
  }

  snapshot() {
    return {
      value: this.value(),
      samples: this.window.size
    };
  }
}

class EWMA {
  constructor(alpha = DEFAULT_EWMA_ALPHA) {
    this.alpha = clamp(alpha, 0.01, 1);
    this.current = 0;
    this.initialized = false;
  }

  push(value) {
    if (!this.initialized) {
      this.current = value;
      this.initialized = true;
      return this.current;
    }

    this.current = this.alpha * value + (1 - this.alpha) * this.current;
    return this.current;
  }

  value() {
    return this.initialized ? this.current : 0;
  }

  snapshot() {
    return {
      value: this.value(),
      alpha: this.alpha,
      initialized: this.initialized
    };
  }
}

class RuntimeMetric {
  constructor({ name, type, description = '', unit = '', tags = {}, windowSize = DEFAULT_WINDOW_SIZE }) {
    this.name = name;
    this.type = type;
    this.description = description;
    this.unit = unit;
    this.tags = sanitizeTags(tags);
    this.key = createMetricKey(name, this.tags);
    this.createdAt = wallClock();
    this.updatedAt = this.createdAt;
    this.count = 0;
    this.value = 0;
    this.min = Number.POSITIVE_INFINITY;
    this.max = Number.NEGATIVE_INFINITY;
    this.sum = 0;
    this.failures = 0;
    this.successes = 0;
    this.window = new SlidingWindow(windowSize);
    this.movingAverage = new MovingAverage(windowSize);
    this.ewma = new EWMA();
  }

  record(value = 1, metadata = {}) {
    const numeric = safeNumber(Number(value), 0);

    this.updatedAt = wallClock();
    this.count += 1;
    this.value = numeric;
    this.sum += numeric;
    this.min = Math.min(this.min, numeric);
    this.max = Math.max(this.max, numeric);
    this.window.push(numeric);
    this.movingAverage.push(numeric);
    this.ewma.push(numeric);

    if (metadata.success === true) this.successes += 1;
    if (metadata.success === false) this.failures += 1;

    return this.snapshot();
  }

  increment(delta = 1) {
    return this.record(this.value + safeNumber(Number(delta), 1));
  }

  set(value) {
    return this.record(value);
  }

  success(value = 1) {
    return this.record(value, { success: true });
  }

  failure(value = 1) {
    return this.record(value, { success: false });
  }

  reset() {
    this.count = 0;
    this.value = 0;
    this.min = Number.POSITIVE_INFINITY;
    this.max = Number.NEGATIVE_INFINITY;
    this.sum = 0;
    this.failures = 0;
    this.successes = 0;
    this.window.clear();
    this.movingAverage = new MovingAverage(this.window.limit);
    this.ewma = new EWMA();
    this.updatedAt = wallClock();
  }

  snapshot() {
    const values = this.window.snapshot();
    const sorted = [...values].sort((a, b) => a - b);
    const totalEvents = this.successes + this.failures;

    return deepFreeze({
      key: this.key,
      name: this.name,
      type: this.type,
      description: this.description,
      unit: this.unit,
      tags: { ...this.tags },
      value: this.value,
      count: this.count,
      sum: this.sum,
      min: Number.isFinite(this.min) ? this.min : 0,
      max: Number.isFinite(this.max) ? this.max : 0,
      average: this.count > 0 ? this.sum / this.count : 0,
      movingAverage: this.movingAverage.value(),
      ewma: this.ewma.value(),
      percentiles: {
        p50: percentile(sorted, 50),
        p90: percentile(sorted, 90),
        p95: percentile(sorted, 95),
        p99: percentile(sorted, 99)
      },
      successes: this.successes,
      failures: this.failures,
      successRate: totalEvents > 0 ? this.successes / totalEvents : 1,
      failureRate: totalEvents > 0 ? this.failures / totalEvents : 0,
      samples: values.length,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    });
  }
}

class RuntimeMetricsRegistry {
  constructor(options = {}) {
    this.metrics = new Map();
    this.thresholds = new Map();
    this.windowSize = options.windowSize || DEFAULT_WINDOW_SIZE;
  }

  getOrCreate(name, type, options = {}) {
    const key = createMetricKey(name, options.tags || {});

    if (!this.metrics.has(key)) {
      this.metrics.set(
        key,
        new RuntimeMetric({
          name,
          type,
          description: options.description,
          unit: options.unit,
          tags: options.tags,
          windowSize: options.windowSize || this.windowSize
        })
      );
    }

    return this.metrics.get(key);
  }

  get(keyOrName) {
    return this.metrics.get(keyOrName) || null;
  }

  has(keyOrName) {
    return this.metrics.has(keyOrName);
  }

  remove(keyOrName) {
    this.thresholds.delete(keyOrName);
    return this.metrics.delete(keyOrName);
  }

  clear() {
    this.metrics.clear();
    this.thresholds.clear();
  }

  list() {
    return [...this.metrics.values()];
  }

  setThreshold(metricKey, threshold) {
    this.thresholds.set(metricKey, {
      warningAbove: threshold.warningAbove,
      criticalAbove: threshold.criticalAbove,
      warningBelow: threshold.warningBelow,
      criticalBelow: threshold.criticalBelow,
      severity: threshold.severity || RuntimeMetricSeverity.WARNING,
      message: threshold.message || ''
    });
  }

  evaluateThreshold(metric) {
    const threshold = this.thresholds.get(metric.key) || this.thresholds.get(metric.name);
    if (!threshold) {
      return {
        breached: false,
        severity: RuntimeMetricSeverity.INFO,
        status: RuntimeMetricStatus.OK
      };
    }

    const value = metric.value;

    if (Number.isFinite(threshold.criticalAbove) && value > threshold.criticalAbove) {
      return {
        breached: true,
        severity: RuntimeMetricSeverity.CRITICAL,
        status: RuntimeMetricStatus.CRITICAL,
        message: threshold.message
      };
    }

    if (Number.isFinite(threshold.criticalBelow) && value < threshold.criticalBelow) {
      return {
        breached: true,
        severity: RuntimeMetricSeverity.CRITICAL,
        status: RuntimeMetricStatus.CRITICAL,
        message: threshold.message
      };
    }

    if (Number.isFinite(threshold.warningAbove) && value > threshold.warningAbove) {
      return {
        breached: true,
        severity: RuntimeMetricSeverity.WARNING,
        status: RuntimeMetricStatus.DEGRADED,
        message: threshold.message
      };
    }

    if (Number.isFinite(threshold.warningBelow) && value < threshold.warningBelow) {
      return {
        breached: true,
        severity: RuntimeMetricSeverity.WARNING,
        status: RuntimeMetricStatus.DEGRADED,
        message: threshold.message
      };
    }

    return {
      breached: false,
      severity: RuntimeMetricSeverity.INFO,
      status: RuntimeMetricStatus.OK
    };
  }

  snapshot() {
    return this.list().map((metric) => ({
      ...metric.snapshot(),
      threshold: this.evaluateThreshold(metric)
    }));
  }
}

export class EnterpriseRuntimeMetrics {
  constructor(options = {}) {
    this.options = {
      runtimeId: options.runtimeId || `runtime-${Date.now()}`,
      historyLimit: options.historyLimit || DEFAULT_HISTORY_LIMIT,
      windowSize: options.windowSize || DEFAULT_WINDOW_SIZE,
      autoCollectResources: options.autoCollectResources !== false,
      resourceCollectionIntervalMs: options.resourceCollectionIntervalMs || 5000,
      persistSnapshots: options.persistSnapshots === true,
      auditEnabled: options.auditEnabled !== false,
      logger: options.logger || null,
      events: options.events || null,
      monitor: options.monitor || null,
      scheduler: options.scheduler || null,
      container: options.container || null,
      scope: options.scope || null,
      lifecycle: options.lifecycle || null,
      persistence: options.persistence || null,
      audit: options.audit || null
    };

    this.registry = new RuntimeMetricsRegistry({
      windowSize: this.options.windowSize
    });

    this.mutex = new RuntimeMutex();
    this.history = [];
    this.started = false;
    this.shutdownRequested = false;
    this.resourceTimer = null;
    this.startTime = null;

    this.integrations = {
      runtime: null,
      engine: null,
      container: this.options.container,
      scope: this.options.scope,
      lifecycle: this.options.lifecycle,
      scheduler: this.options.scheduler,
      monitor: this.options.monitor,
      events: this.options.events,
      persistence: this.options.persistence,
      audit: this.options.audit
    };

    this.initializeCoreMetrics();
  }

  initializeCoreMetrics() {
    this.counter('runtime.metrics.records.total', {
      description: 'Total metric records collected',
      unit: 'records'
    });

    this.counter('runtime.errors.total', {
      description: 'Total runtime errors',
      unit: 'errors'
    });

    this.counter('runtime.success.total', {
      description: 'Total successful runtime operations',
      unit: 'operations'
    });

    this.timer('runtime.operation.latency', {
      description: 'Runtime operation latency',
      unit: 'ms'
    });

    this.gauge('runtime.health.score', {
      description: 'Runtime health score',
      unit: 'score'
    }).set(DEFAULT_HEALTH_SCORE);

    this.gauge('runtime.uptime.ms', {
      description: 'Runtime uptime',
      unit: 'ms'
    });
  }

  async start() {
    if (this.started) return this.snapshot();

    this.started = true;
    this.shutdownRequested = false;
    this.startTime = now();

    this.recordLifecycleMetric('metrics.started');

    if (this.options.autoCollectResources) {
      this.startResourceCollection();
    }

    this.publish('runtime.metrics.started', {
      runtimeId: this.options.runtimeId
    });

    this.log('info', 'Enterprise runtime metrics started');

    return this.snapshot();
  }

  async shutdown() {
    if (!this.started || this.shutdownRequested) return this.snapshot();

    this.shutdownRequested = true;

    if (this.resourceTimer) {
      clearInterval(this.resourceTimer);
      this.resourceTimer = null;
    }

    this.recordLifecycleMetric('metrics.shutdown');

    const snapshot = this.snapshot();

    if (this.options.persistSnapshots) {
      await this.persistSnapshot(snapshot);
    }

    this.publish('runtime.metrics.shutdown', {
      runtimeId: this.options.runtimeId,
      snapshot
    });

    this.started = false;
    this.log('info', 'Enterprise runtime metrics shutdown completed');

    return snapshot;
  }

  integrateRuntime(runtime) {
    this.integrations.runtime = runtime || null;
    this.integrations.engine = runtime || null;
    return this;
  }

  integrateContainer(container) {
    this.integrations.container = container || null;
    return this;
  }

  integrateScope(scope) {
    this.integrations.scope = scope || null;
    return this;
  }

  integrateLifecycle(lifecycle) {
    this.integrations.lifecycle = lifecycle || null;
    return this;
  }

  integrateScheduler(scheduler) {
    this.integrations.scheduler = scheduler || null;
    return this;
  }

  integrateMonitor(monitor) {
    this.integrations.monitor = monitor || null;
    return this;
  }

  integrateEvents(events) {
    this.integrations.events = events || null;
    return this;
  }

  integratePersistence(persistence) {
    this.integrations.persistence = persistence || null;
    return this;
  }

  integrateAudit(audit) {
    this.integrations.audit = audit || null;
    return this;
  }

  counter(name, options = {}) {
    return this.registry.getOrCreate(name, RuntimeMetricType.COUNTER, options);
  }

  gauge(name, options = {}) {
    return this.registry.getOrCreate(name, RuntimeMetricType.GAUGE, options);
  }

  histogram(name, options = {}) {
    return this.registry.getOrCreate(name, RuntimeMetricType.HISTOGRAM, options);
  }

  timer(name, options = {}) {
    return this.registry.getOrCreate(name, RuntimeMetricType.TIMER, options);
  }

  rate(name, options = {}) {
    return this.registry.getOrCreate(name, RuntimeMetricType.RATE, options);
  }

  kpi(name, options = {}) {
    return this.registry.getOrCreate(name, RuntimeMetricType.KPI, options);
  }

  async record(name, value = 1, options = {}) {
    return this.mutex.run(async () => {
      const metric = this.registry.getOrCreate(
        name,
        options.type || RuntimeMetricType.GAUGE,
        options
      );

      const snapshot = metric.record(value, options.metadata || {});

      this.counter('runtime.metrics.records.total').increment();

      this.appendHistory({
        action: 'record',
        metric: name,
        key: metric.key,
        value,
        type: metric.type,
        tags: metric.tags,
        timestamp: wallClock()
      });

      this.evaluateAndPublishThreshold(metric);

      return snapshot;
    });
  }

  increment(name, delta = 1, options = {}) {
    const metric = this.counter(name, options);
    const snapshot = metric.increment(delta);
    this.counter('runtime.metrics.records.total').increment();
    this.evaluateAndPublishThreshold(metric);
    return snapshot;
  }

  setGauge(name, value, options = {}) {
    const metric = this.gauge(name, options);
    const snapshot = metric.set(value);
    this.counter('runtime.metrics.records.total').increment();
    this.evaluateAndPublishThreshold(metric);
    return snapshot;
  }

  observe(name, value, options = {}) {
    const metric = this.histogram(name, options);
    const snapshot = metric.record(value);
    this.counter('runtime.metrics.records.total').increment();
    this.evaluateAndPublishThreshold(metric);
    return snapshot;
  }

  startTimer(name, options = {}) {
    const startedAt = now();

    return {
      stop: (metadata = {}) => {
        const duration = now() - startedAt;
        const metric = this.timer(name, options);
        const snapshot = metric.record(duration, metadata);
        this.counter('runtime.metrics.records.total').increment();
        this.evaluateAndPublishThreshold(metric);
        return snapshot;
      },
      elapsed: () => now() - startedAt
    };
  }

  measure(name, fn, options = {}) {
    const timer = this.startTimer(name, options);

    try {
      const result = fn();

      if (result && typeof result.then === 'function') {
        return result
          .then((value) => {
            timer.stop({ success: true });
            this.recordSuccess(name);
            return value;
          })
          .catch((error) => {
            timer.stop({ success: false });
            this.recordError(error, { metric: name });
            throw error;
          });
      }

      timer.stop({ success: true });
      this.recordSuccess(name);
      return result;
    } catch (error) {
      timer.stop({ success: false });
      this.recordError(error, { metric: name });
      throw error;
    }
  }

  recordSuccess(name = 'runtime.operation') {
    this.counter('runtime.success.total').increment();
    this.rate(`${name}.success.rate`).success();
  }

  recordError(error, context = {}) {
    this.counter('runtime.errors.total').increment();
    this.rate('runtime.error.rate').failure();

    this.appendHistory({
      action: 'error',
      message: error?.message || String(error),
      context,
      timestamp: wallClock()
    });

    this.publish('runtime.metrics.error', {
      message: error?.message || String(error),
      stack: error?.stack,
      context
    });

    this.audit('runtime.metrics.error', {
      message: error?.message || String(error),
      context
    });
  }

  setThreshold(metricNameOrKey, threshold) {
    this.registry.setThreshold(metricNameOrKey, threshold);
    return this;
  }

  evaluateAndPublishThreshold(metric) {
    const evaluation = this.registry.evaluateThreshold(metric);

    if (!evaluation.breached) return evaluation;

    const payload = {
      metric: metric.snapshot(),
      threshold: evaluation,
      runtimeId: this.options.runtimeId,
      timestamp: wallClock()
    };

    this.publish('runtime.metrics.threshold.breached', payload);
    this.audit('runtime.metrics.threshold.breached', payload);
    this.log(evaluation.severity === RuntimeMetricSeverity.CRITICAL ? 'error' : 'warn', evaluation.message || 'Runtime metric threshold breached', payload);

    return evaluation;
  }

  startResourceCollection() {
    if (this.resourceTimer) return;

    this.resourceTimer = setInterval(() => {
      this.collectResourceMetrics();
    }, this.options.resourceCollectionIntervalMs);

    if (typeof this.resourceTimer.unref === 'function') {
      this.resourceTimer.unref();
    }

    this.collectResourceMetrics();
  }

  collectResourceMetrics() {
    this.collectMemoryMetrics();
    this.collectCpuMetrics();
    this.collectGcMetrics();
    this.collectIntegrationMetrics();
    this.updateRuntimeHealthScore();
  }

  collectMemoryMetrics() {
    if (typeof process !== 'undefined' && typeof process.memoryUsage === 'function') {
      const memory = process.memoryUsage();

      this.setGauge('runtime.memory.rss.bytes', memory.rss || 0, {
        unit: 'bytes',
        tags: { namespace: RuntimeMetricNamespaces.MEMORY }
      });

      this.setGauge('runtime.memory.heap.used.bytes', memory.heapUsed || 0, {
        unit: 'bytes',
        tags: { namespace: RuntimeMetricNamespaces.MEMORY }
      });

      this.setGauge('runtime.memory.heap.total.bytes', memory.heapTotal || 0, {
        unit: 'bytes',
        tags: { namespace: RuntimeMetricNamespaces.MEMORY }
      });

      this.setGauge('runtime.memory.external.bytes', memory.external || 0, {
        unit: 'bytes',
        tags: { namespace: RuntimeMetricNamespaces.MEMORY }
      });
    }

    if (typeof performance !== 'undefined' && performance.memory) {
      this.setGauge('runtime.browser.memory.used.bytes', performance.memory.usedJSHeapSize || 0, {
        unit: 'bytes',
        tags: { namespace: RuntimeMetricNamespaces.MEMORY }
      });

      this.setGauge('runtime.browser.memory.total.bytes', performance.memory.totalJSHeapSize || 0, {
        unit: 'bytes',
        tags: { namespace: RuntimeMetricNamespaces.MEMORY }
      });
    }
  }

  collectCpuMetrics() {
    if (typeof process !== 'undefined' && typeof process.cpuUsage === 'function') {
      const cpu = process.cpuUsage();

      this.setGauge('runtime.cpu.user.microseconds', cpu.user || 0, {
        unit: 'microseconds',
        tags: { namespace: RuntimeMetricNamespaces.CPU }
      });

      this.setGauge('runtime.cpu.system.microseconds', cpu.system || 0, {
        unit: 'microseconds',
        tags: { namespace: RuntimeMetricNamespaces.CPU }
      });
    }
  }

  collectGcMetrics() {
    if (typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function') {
      const gcEntries = performance.getEntriesByType('gc') || [];

      if (gcEntries.length > 0) {
        const latest = gcEntries[gcEntries.length - 1];

        this.observe('runtime.gc.duration.ms', latest.duration || 0, {
          unit: 'ms',
          tags: { namespace: RuntimeMetricNamespaces.GC }
        });

        this.counter('runtime.gc.collections.total', {
          unit: 'collections',
          tags: { namespace: RuntimeMetricNamespaces.GC }
        }).set(gcEntries.length);
      }
    }
  }

  collectIntegrationMetrics() {
    this.collectSchedulerMetrics();
    this.collectContainerMetrics();
    this.collectScopeMetrics();
    this.collectLifecycleMetrics();
    this.collectEventMetrics();
    this.collectMonitorMetrics();

    if (this.startTime !== null) {
      this.setGauge('runtime.uptime.ms', now() - this.startTime, {
        unit: 'ms',
        tags: { namespace: RuntimeMetricNamespaces.RUNTIME }
      });
    }
  }

  collectSchedulerMetrics() {
    const scheduler = this.integrations.scheduler;
    if (!scheduler) return;

    const snapshot = this.readIntegrationSnapshot(scheduler);

    this.setGauge('runtime.scheduler.tasks.total', snapshot.tasksTotal || snapshot.totalTasks || 0, {
      tags: { namespace: RuntimeMetricNamespaces.SCHEDULER }
    });

    this.setGauge('runtime.scheduler.queue.size', snapshot.queueSize || snapshot.pendingTasks || 0, {
      tags: { namespace: RuntimeMetricNamespaces.SCHEDULER }
    });

    this.setGauge('runtime.scheduler.running.tasks', snapshot.runningTasks || snapshot.activeTasks || 0, {
      tags: { namespace: RuntimeMetricNamespaces.SCHEDULER }
    });
  }

  collectContainerMetrics() {
    const container = this.integrations.container;
    if (!container) return;

    const snapshot = this.readIntegrationSnapshot(container);

    this.setGauge('runtime.container.services.total', snapshot.servicesTotal || snapshot.serviceCount || 0, {
      tags: { namespace: RuntimeMetricNamespaces.CONTAINER }
    });

    this.setGauge('runtime.container.singletons.total', snapshot.singletonsTotal || snapshot.singletonCount || 0, {
      tags: { namespace: RuntimeMetricNamespaces.CONTAINER }
    });

    this.setGauge('runtime.container.resolution.failures', snapshot.resolutionFailures || 0, {
      tags: { namespace: RuntimeMetricNamespaces.CONTAINER }
    });
  }

  collectScopeMetrics() {
    const scope = this.integrations.scope;
    if (!scope) return;

    const snapshot = this.readIntegrationSnapshot(scope);

    this.setGauge('runtime.scope.active.total', snapshot.activeScopes || snapshot.scopeCount || 0, {
      tags: { namespace: RuntimeMetricNamespaces.SCOPE }
    });

    this.setGauge('runtime.scope.disposed.total', snapshot.disposedScopes || 0, {
      tags: { namespace: RuntimeMetricNamespaces.SCOPE }
    });
  }

  collectLifecycleMetrics() {
    const lifecycle = this.integrations.lifecycle;
    if (!lifecycle) return;

    const snapshot = this.readIntegrationSnapshot(lifecycle);

    this.setGauge('runtime.lifecycle.state.code', this.lifecycleStateCode(snapshot.state), {
      tags: {
        namespace: RuntimeMetricNamespaces.LIFECYCLE,
        state: snapshot.state || 'unknown'
      }
    });
  }

  collectEventMetrics() {
    const events = this.integrations.events;
    if (!events) return;

    const snapshot = this.readIntegrationSnapshot(events);

    this.setGauge('runtime.events.subscribers.total', snapshot.subscribersTotal || snapshot.listenerCount || 0, {
      tags: { namespace: RuntimeMetricNamespaces.EVENTS }
    });

    this.setGauge('runtime.events.published.total', snapshot.publishedTotal || snapshot.eventsPublished || 0, {
      tags: { namespace: RuntimeMetricNamespaces.EVENTS }
    });

    this.setGauge('runtime.events.failed.total', snapshot.failedTotal || snapshot.eventsFailed || 0, {
      tags: { namespace: RuntimeMetricNamespaces.EVENTS }
    });
  }

  collectMonitorMetrics() {
    const monitor = this.integrations.monitor;
    if (!monitor) return;

    const snapshot = this.readIntegrationSnapshot(monitor);

    this.setGauge('runtime.monitor.health.score', snapshot.healthScore || snapshot.score || DEFAULT_HEALTH_SCORE, {
      tags: { namespace: RuntimeMetricNamespaces.MONITOR }
    });

    this.setGauge('runtime.monitor.checks.total', snapshot.checksTotal || snapshot.healthChecks || 0, {
      tags: { namespace: RuntimeMetricNamespaces.MONITOR }
    });

    this.setGauge('runtime.monitor.failures.total', snapshot.failuresTotal || snapshot.failedChecks || 0, {
      tags: { namespace: RuntimeMetricNamespaces.MONITOR }
    });
  }

  readIntegrationSnapshot(integration) {
    try {
      if (typeof integration.snapshot === 'function') return integration.snapshot();
      if (typeof integration.getSnapshot === 'function') return integration.getSnapshot();
      if (typeof integration.getMetrics === 'function') return integration.getMetrics();
      if (typeof integration.getStats === 'function') return integration.getStats();
      if (typeof integration.stats === 'object') return integration.stats;
      return {};
    } catch (error) {
      this.recordError(error, { integration: integration?.constructor?.name || 'unknown' });
      return {};
    }
  }

  lifecycleStateCode(state) {
    const map = {
      created: 1,
      initializing: 2,
      initialized: 3,
      starting: 4,
      running: 5,
      stopping: 6,
      stopped: 7,
      failed: 8,
      disposed: 9
    };

    return map[String(state || '').toLowerCase()] || 0;
  }

  recordLifecycleMetric(name) {
    this.increment(`runtime.lifecycle.${name}.total`, 1, {
      tags: { namespace: RuntimeMetricNamespaces.LIFECYCLE }
    });
  }

  updateRuntimeHealthScore() {
    const snapshots = this.registry.snapshot();

    const criticalCount = snapshots.filter((metric) => metric.threshold?.status === RuntimeMetricStatus.CRITICAL).length;
    const degradedCount = snapshots.filter((metric) => metric.threshold?.status === RuntimeMetricStatus.DEGRADED).length;

    const errorMetric = this.registry.get('runtime.errors.total');
    const successMetric = this.registry.get('runtime.success.total');

    const errors = errorMetric?.value || 0;
    const successes = successMetric?.value || 0;
    const total = errors + successes;

    const successRate = total > 0 ? successes / total : 1;

    let score = DEFAULT_HEALTH_SCORE;
    score -= criticalCount * 20;
    score -= degradedCount * 8;
    score -= (1 - successRate) * 40;

    score = clamp(Math.round(score), 0, 100);

    this.gauge('runtime.health.score').set(score);

    return score;
  }

  getHealthStatus() {
    const score = this.updateRuntimeHealthScore();

    if (score >= 85) return RuntimeMetricStatus.OK;
    if (score >= 60) return RuntimeMetricStatus.DEGRADED;
    return RuntimeMetricStatus.CRITICAL;
  }

  aggregate(namespace = null) {
    const metrics = this.registry.snapshot().filter((metric) => {
      if (!namespace) return true;
      return metric.tags?.namespace === namespace || metric.name.startsWith(`${namespace}.`);
    });

    const counters = metrics.filter((metric) => metric.type === RuntimeMetricType.COUNTER);
    const gauges = metrics.filter((metric) => metric.type === RuntimeMetricType.GAUGE);
    const histograms = metrics.filter((metric) => metric.type === RuntimeMetricType.HISTOGRAM);
    const timers = metrics.filter((metric) => metric.type === RuntimeMetricType.TIMER);

    return deepFreeze({
      namespace,
      totalMetrics: metrics.length,
      counters: counters.length,
      gauges: gauges.length,
      histograms: histograms.length,
      timers: timers.length,
      totalSamples: metrics.reduce((sum, metric) => sum + metric.samples, 0),
      errors: this.registry.get('runtime.errors.total')?.value || 0,
      successes: this.registry.get('runtime.success.total')?.value || 0,
      healthScore: this.registry.get('runtime.health.score')?.value || DEFAULT_HEALTH_SCORE,
      healthStatus: this.getHealthStatus(),
      timestamp: wallClock()
    });
  }

  snapshot() {
    const metrics = this.registry.snapshot();
    const aggregate = this.aggregate();

    const snapshot = {
      runtimeId: this.options.runtimeId,
      started: this.started,
      shutdownRequested: this.shutdownRequested,
      timestamp: wallClock(),
      highResolutionTimestamp: now(),
      aggregate,
      metrics,
      history: [...this.history],
      integrations: {
        runtime: Boolean(this.integrations.runtime),
        container: Boolean(this.integrations.container),
        scope: Boolean(this.integrations.scope),
        lifecycle: Boolean(this.integrations.lifecycle),
        scheduler: Boolean(this.integrations.scheduler),
        monitor: Boolean(this.integrations.monitor),
        events: Boolean(this.integrations.events),
        persistence: Boolean(this.integrations.persistence),
        audit: Boolean(this.integrations.audit)
      }
    };

    return deepFreeze(snapshot);
  }

  export(format = 'json') {
    const snapshot = this.snapshot();

    if (format === 'object') return snapshot;
    if (format === 'json') return JSON.stringify(snapshot, null, 2);

    if (format === 'prometheus') {
      return snapshot.metrics
        .map((metric) => {
          const name = metric.name.replace(/[^\w:]/g, '_');
          const labels = Object.entries(metric.tags || {})
            .map(([key, value]) => `${key}="${String(value).replace(/"/g, '\\"')}"`)
            .join(',');

          const labelBlock = labels ? `{${labels}}` : '';

          return [
            `# HELP ${name} ${metric.description || metric.name}`,
            `# TYPE ${name} ${this.prometheusType(metric.type)}`,
            `${name}${labelBlock} ${safeNumber(metric.value)}`
          ].join('\n');
        })
        .join('\n');
    }

    throw new Error(`Unsupported metrics export format: ${format}`);
  }

  prometheusType(type) {
    if (type === RuntimeMetricType.COUNTER) return 'counter';
    if (type === RuntimeMetricType.HISTOGRAM) return 'histogram';
    if (type === RuntimeMetricType.TIMER) return 'summary';
    return 'gauge';
  }

  async persistSnapshot(snapshot = this.snapshot()) {
    const persistence = this.integrations.persistence;
    if (!persistence) return false;

    try {
      if (typeof persistence.saveMetricsSnapshot === 'function') {
        await persistence.saveMetricsSnapshot(snapshot);
      } else if (typeof persistence.save === 'function') {
        await persistence.save('runtime.metrics.snapshot', snapshot);
      } else if (typeof persistence.set === 'function') {
        await persistence.set('runtime.metrics.snapshot', snapshot);
      } else {
        return false;
      }

      this.audit('runtime.metrics.persisted', {
        runtimeId: this.options.runtimeId,
        timestamp: snapshot.timestamp
      });

      return true;
    } catch (error) {
      this.recordError(error, { operation: 'persistSnapshot' });
      return false;
    }
  }

  appendHistory(entry) {
    this.history.push(entry);

    while (this.history.length > this.options.historyLimit) {
      this.history.shift();
    }
  }

  publish(eventName, payload = {}) {
    const events = this.integrations.events;

    try {
      if (events && typeof events.publish === 'function') {
        events.publish(eventName, payload);
      } else if (events && typeof events.emit === 'function') {
        events.emit(eventName, payload);
      }
    } catch (error) {
      this.log('warn', 'Unable to publish runtime metrics event', {
        eventName,
        error: error?.message || String(error)
      });
    }
  }

  audit(action, payload = {}) {
    if (!this.options.auditEnabled) return;

    const audit = this.integrations.audit;

    try {
      if (audit && typeof audit.record === 'function') {
        audit.record(action, payload);
      } else if (audit && typeof audit.log === 'function') {
        audit.log(action, payload);
      }
    } catch (error) {
      this.log('warn', 'Unable to write runtime metrics audit entry', {
        action,
        error: error?.message || String(error)
      });
    }
  }

  log(level, message, context = {}) {
    const logger = this.options.logger;

    if (logger && typeof logger[level] === 'function') {
      logger[level](message, context);
      return;
    }

    if (logger && typeof logger.log === 'function') {
      logger.log(level, message, context);
      return;
    }

    if (typeof console !== 'undefined') {
      const fn = console[level] || console.log;
      fn.call(console, `[EnterpriseRuntimeMetrics] ${message}`, context);
    }
  }

  registerWithContainer(container = this.integrations.container) {
    if (!container) return false;

    if (typeof container.registerSingleton === 'function') {
      container.registerSingleton('EnterpriseRuntimeMetrics', this);
      return true;
    }

    if (typeof container.register === 'function') {
      container.register('EnterpriseRuntimeMetrics', () => this, {
        lifetime: 'singleton',
        lazy: true
      });
      return true;
    }

    return false;
  }

  discoverServices(container = this.integrations.container) {
    if (!container) return {};

    const resolve = (name) => {
      try {
        if (typeof container.resolve === 'function') return container.resolve(name);
        if (typeof container.get === 'function') return container.get(name);
      } catch {
        return null;
      }

      return null;
    };

    const services = {
      events: resolve('EnterpriseRuntimeEvents'),
      monitor: resolve('EnterpriseRuntimeMonitor'),
      scheduler: resolve('EnterpriseRuntimeScheduler'),
      lifecycle: resolve('EnterpriseRuntimeLifecycle'),
      scope: resolve('EnterpriseRuntimeScope'),
      persistence: resolve('EnterprisePersistenceEngine'),
      audit: resolve('EnterprisePersistenceAudit')
    };

    for (const [key, service] of Object.entries(services)) {
      if (service) this.integrations[key] = service;
    }

    return services;
  }
}

export function createEnterpriseRuntimeMetrics(options = {}) {
  return new EnterpriseRuntimeMetrics(options);
}

export default EnterpriseRuntimeMetrics;