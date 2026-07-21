/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceMetrics
 *
 * Enterprise-grade metrics engine for persistence subsystem.
 */

const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  namespace: 'inteliora.persistence',
  maxEvents: 10000,
  maxSnapshots: 500,
  maxHistogramSamples: 2048,
  rollingWindowMs: 60000,
  movingAverageAlpha: 0.2,
  exportFormat: 'json',
  complianceMode: true,
  realtimeAggregation: true,
  strictMetricNames: true,
  logger: null,
  audit: null,
  monitor: null,
  scheduler: null,
  cache: null,
  store: null,
  adapter: null,
  hooks: {}
});

const METRIC_TYPES = Object.freeze({
  COUNTER: 'counter',
  GAUGE: 'gauge',
  HISTOGRAM: 'histogram',
  TIMER: 'timer'
});

const RESERVED_TAG_KEYS = new Set([
  '__proto__',
  'prototype',
  'constructor'
]);

class EnterprisePersistenceMetrics {
  constructor(config = {}) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
      hooks: {
        ...DEFAULT_CONFIG.hooks,
        ...(config.hooks || {})
      }
    };

    this.registry = new Map();
    this.events = [];
    this.snapshots = [];
    this.subscribers = new Map();
    this.hooks = new Map();

    this.sequence = 0;
    this.startedAt = Date.now();
    this.lastAggregationAt = 0;
    this.destroyed = false;

    this._lock = Promise.resolve();

    this._initializeDefaultHooks();
    this._initializeDefaultMetrics();
    this._log('info', 'EnterprisePersistenceMetrics initialized', {
      namespace: this.config.namespace,
      complianceMode: this.config.complianceMode
    });
  }

  registerMetric(name, type, options = {}) {
    this._assertActive();
    this._validateMetricName(name);
    this._validateMetricType(type);

    if (this.registry.has(name)) {
      return this.registry.get(name);
    }

    const metric = {
      name,
      type,
      description: options.description || '',
      unit: options.unit || 'count',
      tags: this._sanitizeTags(options.tags || {}),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      value: type === METRIC_TYPES.GAUGE ? 0 : undefined,
      count: 0,
      sum: 0,
      min: null,
      max: null,
      mean: 0,
      movingAverage: 0,
      samples: [],
      buckets: options.buckets || null,
      percentiles: {},
      rolling: [],
      metadata: this._sanitizeMetadata(options.metadata || {})
    };

    this.registry.set(name, metric);

    this._emitInternal('metric:registered', {
      name,
      type,
      unit: metric.unit
    });

    return metric;
  }

  counter(name, options = {}) {
    return this.registerMetric(name, METRIC_TYPES.COUNTER, options);
  }

  gauge(name, options = {}) {
    return this.registerMetric(name, METRIC_TYPES.GAUGE, options);
  }

  histogram(name, options = {}) {
    return this.registerMetric(name, METRIC_TYPES.HISTOGRAM, options);
  }

  timer(name, options = {}) {
    return this.registerMetric(name, METRIC_TYPES.TIMER, {
      unit: 'milliseconds',
      ...options
    });
  }

  increment(name, amount = 1, tags = {}) {
    this._assertActive();
    this._assertNumber(amount, 'amount');

    const metric = this._getOrCreate(name, METRIC_TYPES.COUNTER);
    metric.count += amount;
    metric.sum += amount;
    metric.updatedAt = Date.now();

    this._recordEvent(name, METRIC_TYPES.COUNTER, amount, tags);
    return metric.count;
  }

  decrement(name, amount = 1, tags = {}) {
    return this.increment(name, -Math.abs(amount), tags);
  }

  setGauge(name, value, tags = {}) {
    this._assertActive();
    this._assertNumber(value, 'value');

    const metric = this._getOrCreate(name, METRIC_TYPES.GAUGE);
    metric.value = value;
    metric.updatedAt = Date.now();

    this._recordEvent(name, METRIC_TYPES.GAUGE, value, tags);
    return value;
  }

  observe(name, value, tags = {}) {
    this._assertActive();
    this._assertNumber(value, 'value');

    const metric = this._getOrCreate(name, METRIC_TYPES.HISTOGRAM);
    this._applySample(metric, value);

    this._recordEvent(name, METRIC_TYPES.HISTOGRAM, value, tags);
    return metric;
  }

  recordTimer(name, durationMs, tags = {}) {
    this._assertActive();
    this._assertNumber(durationMs, 'durationMs');

    const metric = this._getOrCreate(name, METRIC_TYPES.TIMER, {
      unit: 'milliseconds'
    });

    this._applySample(metric, durationMs);
    this._recordEvent(name, METRIC_TYPES.TIMER, durationMs, tags);

    return metric;
  }

  startTimer(name, tags = {}) {
    this._assertActive();

    const startedAt = performanceAvailable()
      ? performance.now()
      : Date.now();

    let stopped = false;

    return {
      stop: additionalTags => {
        if (stopped) return 0;
        stopped = true;

        const endedAt = performanceAvailable()
          ? performance.now()
          : Date.now();

        const duration = endedAt - startedAt;

        this.recordTimer(name, duration, {
          ...tags,
          ...(additionalTags || {})
        });

        return duration;
      }
    };
  }

  async measure(name, fn, tags = {}) {
    this._assertActive();

    if (typeof fn !== 'function') {
      throw new TypeError('measure requires a function');
    }

    const timer = this.startTimer(name, tags);

    try {
      const result = await fn();
      timer.stop({ status: 'success' });
      return result;
    } catch (error) {
      timer.stop({
        status: 'error',
        errorName: error && error.name ? error.name : 'Error'
      });
      this.increment('errors.total', 1, {
        metric: name,
        errorName: error && error.name ? error.name : 'Error'
      });
      throw error;
    }
  }

  recordLatency(operation, durationMs, tags = {}) {
    return this.recordTimer(`latency.${operation}`, durationMs, tags);
  }

  recordThroughput(operation, count = 1, tags = {}) {
    return this.increment(`throughput.${operation}`, count, tags);
  }

  recordCacheHit(cacheName = 'default', tags = {}) {
    this.increment('cache.hits', 1, { cacheName, ...tags });
    this._updateCacheRatio(cacheName);
  }

  recordCacheMiss(cacheName = 'default', tags = {}) {
    this.increment('cache.misses', 1, { cacheName, ...tags });
    this._updateCacheRatio(cacheName);
  }

  recordStorageRead(bytes = 0, tags = {}) {
    this.increment('storage.read.operations', 1, tags);
    this.increment('storage.read.bytes', bytes, tags);
  }

  recordStorageWrite(bytes = 0, tags = {}) {
    this.increment('storage.write.operations', 1, tags);
    this.increment('storage.write.bytes', bytes, tags);
  }

  recordSchedulerRun(jobName, durationMs, status = 'success') {
    this.increment('scheduler.runs.total', 1, { jobName, status });
    this.recordTimer('scheduler.run.duration', durationMs, { jobName, status });
  }

  recordTransaction(status, durationMs, tags = {}) {
    this.increment('transaction.total', 1, { status, ...tags });
    this.recordTimer('transaction.duration', durationMs, { status, ...tags });
  }

  recordBackup(status, sizeBytes = 0, durationMs = 0, tags = {}) {
    this.increment('backup.total', 1, { status, ...tags });
    this.increment('backup.bytes', sizeBytes, { status, ...tags });
    this.recordTimer('backup.duration', durationMs, { status, ...tags });
  }

  recordSnapshot(status, sizeBytes = 0, durationMs = 0, tags = {}) {
    this.increment('snapshot.total', 1, { status, ...tags });
    this.increment('snapshot.bytes', sizeBytes, { status, ...tags });
    this.recordTimer('snapshot.duration', durationMs, { status, ...tags });
  }

  recordRecovery(status, durationMs = 0, tags = {}) {
    this.increment('recovery.total', 1, { status, ...tags });
    this.recordTimer('recovery.duration', durationMs, { status, ...tags });
  }

  recordHealth(component, status, tags = {}) {
    const numericStatus = status === 'healthy' ? 1 : 0;

    this.setGauge(`health.${component}`, numericStatus, {
      component,
      status,
      ...tags
    });

    this.increment('health.checks.total', 1, {
      component,
      status,
      ...tags
    });
  }

  aggregate() {
    this._assertActive();

    const now = Date.now();
    const windowStart = now - this.config.rollingWindowMs;

    for (const metric of this.registry.values()) {
      metric.rolling = metric.rolling.filter(sample => sample.timestamp >= windowStart);

      if (
        metric.type === METRIC_TYPES.HISTOGRAM ||
        metric.type === METRIC_TYPES.TIMER
      ) {
        metric.percentiles = this._calculatePercentiles(metric.samples, [
          50,
          75,
          90,
          95,
          99
        ]);
      }
    }

    this.lastAggregationAt = now;

    this._emitInternal('metrics:aggregated', {
      timestamp: now,
      metricCount: this.registry.size
    });

    return this.getSummary();
  }

  snapshot(label = null, metadata = {}) {
    this._assertActive();

    if (this.config.realtimeAggregation) {
      this.aggregate();
    }

    const snap = {
      id: this._nextId('metrics_snapshot'),
      label,
      timestamp: Date.now(),
      namespace: this.config.namespace,
      uptimeMs: Date.now() - this.startedAt,
      metrics: this._serializeRegistry(),
      summary: this.getSummary(),
      metadata: this._sanitizeMetadata(metadata)
    };

    this.snapshots.push(snap);

    while (this.snapshots.length > this.config.maxSnapshots) {
      this.snapshots.shift();
    }

    this._emitInternal('metrics:snapshot', {
      id: snap.id,
      label,
      timestamp: snap.timestamp
    });

    return this._clone(snap);
  }

  getMetric(name) {
    const metric = this.registry.get(name);
    return metric ? this._clone(metric) : null;
  }

  getMetrics(filter = {}) {
    const result = [];

    for (const metric of this.registry.values()) {
      if (filter.type && metric.type !== filter.type) continue;
      if (filter.prefix && !metric.name.startsWith(filter.prefix)) continue;
      result.push(this._clone(metric));
    }

    return result;
  }

  getSummary() {
    const summary = {
      namespace: this.config.namespace,
      enabled: this.config.enabled,
      startedAt: this.startedAt,
      uptimeMs: Date.now() - this.startedAt,
      metricCount: this.registry.size,
      eventCount: this.events.length,
      snapshotCount: this.snapshots.length,
      lastAggregationAt: this.lastAggregationAt,
      counters: {},
      gauges: {},
      histograms: {},
      timers: {}
    };

    for (const metric of this.registry.values()) {
      const payload = this._metricSummary(metric);

      if (metric.type === METRIC_TYPES.COUNTER) {
        summary.counters[metric.name] = payload;
      } else if (metric.type === METRIC_TYPES.GAUGE) {
        summary.gauges[metric.name] = payload;
      } else if (metric.type === METRIC_TYPES.HISTOGRAM) {
        summary.histograms[metric.name] = payload;
      } else if (metric.type === METRIC_TYPES.TIMER) {
        summary.timers[metric.name] = payload;
      }
    }

    return summary;
  }

  export(format = this.config.exportFormat) {
    this._assertActive();

    const payload = {
      exportedAt: Date.now(),
      namespace: this.config.namespace,
      format,
      summary: this.getSummary(),
      metrics: this._serializeRegistry()
    };

    if (format === 'json') {
      return JSON.stringify(payload, null, 2);
    }

    if (format === 'object') {
      return this._clone(payload);
    }

    if (format === 'prometheus') {
      return this._exportPrometheus();
    }

    throw new Error(`Unsupported metrics export format: ${format}`);
  }

  subscribe(eventName, handler) {
    this._assertActive();

    if (typeof handler !== 'function') {
      throw new TypeError('subscriber handler must be a function');
    }

    const id = this._nextId('subscriber');

    if (!this.subscribers.has(eventName)) {
      this.subscribers.set(eventName, new Map());
    }

    this.subscribers.get(eventName).set(id, handler);

    return () => {
      const group = this.subscribers.get(eventName);
      if (group) group.delete(id);
    };
  }

  addHook(eventName, handler) {
    this._assertActive();

    if (typeof handler !== 'function') {
      throw new TypeError('hook handler must be a function');
    }

    if (!this.hooks.has(eventName)) {
      this.hooks.set(eventName, new Set());
    }

    this.hooks.get(eventName).add(handler);

    return () => {
      const group = this.hooks.get(eventName);
      if (group) group.delete(handler);
    };
  }

  async withLock(fn) {
    const run = this._lock.then(fn, fn);
    this._lock = run.catch(() => {});
    return run;
  }

  clear() {
    this.registry.clear();
    this.events = [];
    this.snapshots = [];
    this._initializeDefaultMetrics();

    this._emitInternal('metrics:cleared', {
      timestamp: Date.now()
    });
  }

  destroy() {
    this.destroyed = true;
    this.registry.clear();
    this.events = [];
    this.snapshots = [];
    this.subscribers.clear();
    this.hooks.clear();

    this._log('info', 'EnterprisePersistenceMetrics destroyed');
  }

  _initializeDefaultMetrics() {
    this.counter('errors.total', {
      description: 'Total persistence metric errors'
    });

    this.counter('throughput.operations.total', {
      description: 'Total persistence operations'
    });

    this.timer('latency.operation', {
      description: 'Generic persistence operation latency'
    });

    this.counter('cache.hits', {
      description: 'Total cache hits'
    });

    this.counter('cache.misses', {
      description: 'Total cache misses'
    });

    this.gauge('cache.hit_ratio', {
      description: 'Cache hit ratio',
      unit: 'ratio'
    });

    this.counter('storage.read.operations');
    this.counter('storage.read.bytes', { unit: 'bytes' });
    this.counter('storage.write.operations');
    this.counter('storage.write.bytes', { unit: 'bytes' });

    this.counter('scheduler.runs.total');
    this.timer('scheduler.run.duration');

    this.counter('transaction.total');
    this.timer('transaction.duration');

    this.counter('backup.total');
    this.counter('backup.bytes', { unit: 'bytes' });
    this.timer('backup.duration');

    this.counter('snapshot.total');
    this.counter('snapshot.bytes', { unit: 'bytes' });
    this.timer('snapshot.duration');

    this.counter('recovery.total');
    this.timer('recovery.duration');

    this.counter('health.checks.total');
  }

  _initializeDefaultHooks() {
    for (const [eventName, handler] of Object.entries(this.config.hooks || {})) {
      if (typeof handler === 'function') {
        this.addHook(eventName, handler);
      }
    }
  }

  _getOrCreate(name, type, options = {}) {
    if (!this.registry.has(name)) {
      return this.registerMetric(name, type, options);
    }

    const metric = this.registry.get(name);

    if (metric.type !== type) {
      throw new Error(
        `Metric "${name}" already registered as "${metric.type}", cannot use as "${type}"`
      );
    }

    return metric;
  }

  _applySample(metric, value) {
    const now = Date.now();

    metric.count += 1;
    metric.sum += value;
    metric.min = metric.min === null ? value : Math.min(metric.min, value);
    metric.max = metric.max === null ? value : Math.max(metric.max, value);
    metric.mean = metric.sum / metric.count;

    metric.movingAverage =
      metric.count === 1
        ? value
        : this.config.movingAverageAlpha * value +
          (1 - this.config.movingAverageAlpha) * metric.movingAverage;

    metric.samples.push(value);

    while (metric.samples.length > this.config.maxHistogramSamples) {
      metric.samples.shift();
    }

    metric.rolling.push({
      timestamp: now,
      value
    });

    metric.updatedAt = now;
  }

  _recordEvent(name, type, value, tags = {}) {
    if (!this.config.enabled) return;

    const event = {
      id: this._nextId('metric_event'),
      sequence: ++this.sequence,
      timestamp: Date.now(),
      namespace: this.config.namespace,
      name,
      type,
      value,
      tags: this._sanitizeTags(tags)
    };

    this.events.push(event);

    while (this.events.length > this.config.maxEvents) {
      this.events.shift();
    }

    this._emitInternal('metric:recorded', event);
    this._emitInternal(`metric:${name}`, event);
  }

  _updateCacheRatio(cacheName) {
    const hits = this.registry.get('cache.hits')?.count || 0;
    const misses = this.registry.get('cache.misses')?.count || 0;
    const total = hits + misses;
    const ratio = total === 0 ? 0 : hits / total;

    this.setGauge('cache.hit_ratio', ratio, { cacheName });
  }

  _metricSummary(metric) {
    if (metric.type === METRIC_TYPES.COUNTER) {
      return {
        type: metric.type,
        count: metric.count,
        sum: metric.sum,
        updatedAt: metric.updatedAt,
        tags: metric.tags
      };
    }

    if (metric.type === METRIC_TYPES.GAUGE) {
      return {
        type: metric.type,
        value: metric.value,
        updatedAt: metric.updatedAt,
        tags: metric.tags
      };
    }

    return {
      type: metric.type,
      count: metric.count,
      sum: metric.sum,
      min: metric.min,
      max: metric.max,
      mean: metric.mean,
      movingAverage: metric.movingAverage,
      percentiles: metric.percentiles,
      rollingCount: metric.rolling.length,
      updatedAt: metric.updatedAt,
      tags: metric.tags
    };
  }

  _calculatePercentiles(samples, percentiles) {
    if (!samples.length) {
      return percentiles.reduce((acc, percentile) => {
        acc[`p${percentile}`] = null;
        return acc;
      }, {});
    }

    const sorted = [...samples].sort((a, b) => a - b);

    return percentiles.reduce((acc, percentile) => {
      const index = Math.ceil((percentile / 100) * sorted.length) - 1;
      acc[`p${percentile}`] = sorted[Math.max(0, Math.min(index, sorted.length - 1))];
      return acc;
    }, {});
  }

  _serializeRegistry() {
    const output = {};

    for (const [name, metric] of this.registry.entries()) {
      output[name] = this._metricSummary(metric);
    }

    return output;
  }

  _exportPrometheus() {
    const lines = [];

    for (const metric of this.registry.values()) {
      const safeName = `${this.config.namespace}.${metric.name}`
        .replace(/[^a-zA-Z0-9_:]/g, '_');

      if (metric.description) {
        lines.push(`# HELP ${safeName} ${metric.description}`);
      }

      lines.push(`# TYPE ${safeName} ${this._prometheusType(metric.type)}`);

      const tagString = this._prometheusTags(metric.tags);

      if (metric.type === METRIC_TYPES.COUNTER) {
        lines.push(`${safeName}${tagString} ${metric.count}`);
      } else if (metric.type === METRIC_TYPES.GAUGE) {
        lines.push(`${safeName}${tagString} ${metric.value}`);
      } else {
        lines.push(`${safeName}_count${tagString} ${metric.count}`);
        lines.push(`${safeName}_sum${tagString} ${metric.sum}`);

        for (const [key, value] of Object.entries(metric.percentiles || {})) {
          if (value !== null) {
            lines.push(`${safeName}_${key}${tagString} ${value}`);
          }
        }
      }
    }

    return lines.join('\n');
  }

  _prometheusType(type) {
    if (type === METRIC_TYPES.COUNTER) return 'counter';
    if (type === METRIC_TYPES.GAUGE) return 'gauge';
    return 'summary';
  }

  _prometheusTags(tags) {
    const entries = Object.entries(tags || {});

    if (!entries.length) return '';

    return `{${entries
      .map(([key, value]) => {
        const cleanKey = String(key).replace(/[^a-zA-Z0-9_]/g, '_');
        const cleanValue = String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        return `${cleanKey}="${cleanValue}"`;
      })
      .join(',')}}`;
  }

  _emitInternal(eventName, payload) {
    this._runHooks(eventName, payload);
    this._notifySubscribers(eventName, payload);
  }

  _runHooks(eventName, payload) {
    const handlers = this.hooks.get(eventName);

    if (!handlers) return;

    for (const handler of handlers) {
      try {
        handler(this._clone(payload), this);
      } catch (error) {
        this._log('error', 'Metrics hook failed', {
          eventName,
          error: error.message
        });
      }
    }
  }

  _notifySubscribers(eventName, payload) {
    const exact = this.subscribers.get(eventName);
    const wildcard = this.subscribers.get('*');

    for (const group of [exact, wildcard]) {
      if (!group) continue;

      for (const handler of group.values()) {
        try {
          handler(this._clone(payload), eventName);
        } catch (error) {
          this._log('error', 'Metrics subscriber failed', {
            eventName,
            error: error.message
          });
        }
      }
    }
  }

  _sanitizeTags(tags) {
    const clean = {};

    for (const [key, value] of Object.entries(tags || {})) {
      if (RESERVED_TAG_KEYS.has(key)) continue;

      clean[String(key)] =
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
          ? value
          : String(value);
    }

    return Object.freeze(clean);
  }

  _sanitizeMetadata(metadata) {
    if (!metadata || typeof metadata !== 'object') return {};

    const clean = {};

    for (const [key, value] of Object.entries(metadata)) {
      if (RESERVED_TAG_KEYS.has(key)) continue;

      if (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        clean[key] = value;
      } else {
        clean[key] = '[object]';
      }
    }

    return clean;
  }

  _validateMetricName(name) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new TypeError('metric name must be a non-empty string');
    }

    if (
      this.config.strictMetricNames &&
      !/^[a-zA-Z0-9_.:-]+$/.test(name)
    ) {
      throw new Error(`Invalid metric name: ${name}`);
    }
  }

  _validateMetricType(type) {
    if (!Object.values(METRIC_TYPES).includes(type)) {
      throw new Error(`Invalid metric type: ${type}`);
    }
  }

  _assertNumber(value, fieldName) {
    if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
      throw new TypeError(`${fieldName} must be a finite number`);
    }
  }

  _assertActive() {
    if (this.destroyed) {
      throw new Error('EnterprisePersistenceMetrics has been destroyed');
    }
  }

  _nextId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  _log(level, message, context = {}) {
    const logger = this.config.logger || console;
    const payload = {
      component: 'EnterprisePersistenceMetrics',
      timestamp: new Date().toISOString(),
      ...context
    };

    if (logger && typeof logger[level] === 'function') {
      logger[level](message, payload);
    }
  }
}

function performanceAvailable() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function';
}

EnterprisePersistenceMetrics.METRIC_TYPES = METRIC_TYPES;

export default EnterprisePersistenceMetrics;
export { EnterprisePersistenceMetrics, METRIC_TYPES };