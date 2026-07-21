/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceMonitor
 *
 * Enterprise-grade monitoring layer for persistence infrastructure.
 */

export default class EnterprisePersistenceMonitor {
  constructor(options = {}) {
    this.name = 'EnterprisePersistenceMonitor';
    this.version = '2.0.0';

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
    this.scheduler = options.scheduler || null;

    this.config = {
      enabled: options.enabled !== false,
      realtime: options.realtime !== false,
      heartbeatIntervalMs: Number(options.heartbeatIntervalMs || 15000),
      watchdogIntervalMs: Number(options.watchdogIntervalMs || 30000),
      historyLimit: Number(options.historyLimit || 1000),
      eventLimit: Number(options.eventLimit || 2000),
      metricLimit: Number(options.metricLimit || 2000),
      alertLimit: Number(options.alertLimit || 500),
      componentTimeoutMs: Number(options.componentTimeoutMs || 10000),
      anomalyWindowSize: Number(options.anomalyWindowSize || 20),
      anomalyDeviationFactor: Number(options.anomalyDeviationFactor || 3),
      thresholds: {
        latencyMs: 500,
        throughputMin: 1,
        errorRate: 0.05,
        memoryUsageRatio: 0.85,
        cacheHitRatioMin: 0.4,
        storageUsageRatio: 0.9,
        heartbeatDriftMs: 10000,
        ...options.thresholds
      },
      logger: options.logger || console,
      compliance: {
        redactPayloads: options?.compliance?.redactPayloads !== false,
        immutableHistory: options?.compliance?.immutableHistory !== false,
        auditEvents: options?.compliance?.auditEvents !== false,
        ...options.compliance
      }
    };

    this.state = {
      started: false,
      healthy: true,
      status: 'idle',
      startedAt: null,
      stoppedAt: null,
      lastHeartbeatAt: null,
      lastWatchdogAt: null,
      lastError: null
    };

    this.components = new Map();
    this.observers = new Map();
    this.subscriptions = new Map();
    this.alerts = [];
    this.events = [];
    this.history = [];
    this.metrics = [];
    this.metricHooks = new Set();
    this.anomalyHooks = new Set();

    this.counters = {
      events: 0,
      alerts: 0,
      heartbeats: 0,
      watchdogRuns: 0,
      errors: 0,
      samples: 0
    };

    this.locks = new Map();

    this.heartbeatTimer = null;
    this.watchdogTimer = null;

    this._subscriptionSeq = 0;
    this._operationSeq = 0;

    this._registerDefaultComponents();
  }

  start() {
    if (!this.config.enabled || this.state.started) return this.getStatus();

    this.state.started = true;
    this.state.healthy = true;
    this.state.status = 'running';
    this.state.startedAt = this._now();
    this.state.stoppedAt = null;

    this._emit('monitor.started', {
      version: this.version,
      realtime: this.config.realtime
    });

    this._heartbeat();

    if (this.config.realtime) {
      this.heartbeatTimer = setInterval(
        () => this._heartbeat(),
        this.config.heartbeatIntervalMs
      );

      this.watchdogTimer = setInterval(
        () => this.runWatchdog(),
        this.config.watchdogIntervalMs
      );
    }

    return this.getStatus();
  }

  stop() {
    if (!this.state.started) return this.getStatus();

    clearInterval(this.heartbeatTimer);
    clearInterval(this.watchdogTimer);

    this.heartbeatTimer = null;
    this.watchdogTimer = null;

    this.state.started = false;
    this.state.status = 'stopped';
    this.state.stoppedAt = this._now();

    this._emit('monitor.stopped', {
      uptimeMs: this.getUptimeMs()
    });

    return this.getStatus();
  }

  async monitorOperation(name, operation, metadata = {}) {
    if (typeof operation !== 'function') {
      throw new TypeError('monitorOperation requires a function');
    }

    const operationId = this._createOperationId(name);
    const startedAt = this._now();
    const started = this._time();

    this._emit('operation.started', {
      operationId,
      name,
      metadata: this._safe(metadata)
    });

    try {
      const result = await operation();

      const latencyMs = this._duration(started);
      this.recordMetric(`${name}.latencyMs`, latencyMs, {
        operationId,
        name,
        status: 'success'
      });

      this._emit('operation.completed', {
        operationId,
        name,
        latencyMs
      });

      return result;
    } catch (error) {
      const latencyMs = this._duration(started);
      this.counters.errors += 1;
      this.state.lastError = this._normalizeError(error);

      this.recordMetric(`${name}.latencyMs`, latencyMs, {
        operationId,
        name,
        status: 'error'
      });

      this.recordMetric(`${name}.errors`, 1, {
        operationId,
        name
      });

      this._alert('operation.error', 'error', {
        operationId,
        name,
        latencyMs,
        error: this._normalizeError(error)
      });

      throw error;
    } finally {
      this._appendHistory({
        type: 'operation',
        operationId,
        name,
        startedAt,
        endedAt: this._now()
      });
    }
  }

  registerComponent(name, component, options = {}) {
    if (!name) throw new Error('Component name is required');

    const descriptor = {
      name,
      component,
      enabled: options.enabled !== false,
      critical: options.critical !== false,
      type: options.type || 'persistence-component',
      status: 'registered',
      healthy: true,
      lastCheckedAt: null,
      lastLatencyMs: null,
      lastError: null,
      metrics: {},
      healthCheck: options.healthCheck || null,
      metadata: options.metadata || {}
    };

    this.components.set(name, descriptor);

    this._emit('component.registered', {
      component: name,
      type: descriptor.type,
      critical: descriptor.critical
    });

    return descriptor;
  }

  unregisterComponent(name) {
    const existed = this.components.delete(name);

    if (existed) {
      this._emit('component.unregistered', { component: name });
    }

    return existed;
  }

  async checkComponent(name) {
    const descriptor = this.components.get(name);
    if (!descriptor || descriptor.enabled === false) return null;

    const started = this._time();

    try {
      let result;

      if (typeof descriptor.healthCheck === 'function') {
        result = await descriptor.healthCheck(descriptor.component, this);
      } else {
        result = await this._defaultHealthCheck(descriptor.component);
      }

      const latencyMs = this._duration(started);

      descriptor.status = result?.status || 'healthy';
      descriptor.healthy = result?.healthy !== false;
      descriptor.lastCheckedAt = this._now();
      descriptor.lastLatencyMs = latencyMs;
      descriptor.lastError = null;
      descriptor.metrics = {
        ...descriptor.metrics,
        ...(result?.metrics || {})
      };

      this.recordMetric(`component.${name}.latencyMs`, latencyMs, {
        component: name
      });

      this._emit('component.checked', {
        component: name,
        healthy: descriptor.healthy,
        status: descriptor.status,
        latencyMs
      });

      if (!descriptor.healthy && descriptor.critical) {
        this._alert('component.unhealthy', 'critical', {
          component: name,
          status: descriptor.status
        });
      }

      return this._componentSnapshot(descriptor);
    } catch (error) {
      const latencyMs = this._duration(started);

      descriptor.status = 'error';
      descriptor.healthy = false;
      descriptor.lastCheckedAt = this._now();
      descriptor.lastLatencyMs = latencyMs;
      descriptor.lastError = this._normalizeError(error);

      this.counters.errors += 1;

      this._alert(
        'component.check.failed',
        descriptor.critical ? 'critical' : 'warning',
        {
          component: name,
          error: descriptor.lastError,
          latencyMs
        }
      );

      return this._componentSnapshot(descriptor);
    }
  }

  async checkAllComponents() {
    const results = [];

    for (const name of this.components.keys()) {
      results.push(await this.checkComponent(name));
    }

    const unhealthy = results.filter(Boolean).filter((item) => !item.healthy);

    this.state.healthy = unhealthy.length === 0;
    this.state.status = this.state.healthy ? 'running' : 'degraded';

    this._appendHistory({
      type: 'component-health',
      healthy: this.state.healthy,
      unhealthy: unhealthy.map((item) => item.name),
      checkedAt: this._now()
    });

    return {
      healthy: this.state.healthy,
      components: results.filter(Boolean),
      unhealthy
    };
  }

  runWatchdog() {
    this.counters.watchdogRuns += 1;
    this.state.lastWatchdogAt = this._now();

    const now = Date.now();
    const heartbeatAt = this.state.lastHeartbeatAt
      ? new Date(this.state.lastHeartbeatAt).getTime()
      : 0;

    const drift = heartbeatAt ? now - heartbeatAt : Infinity;

    if (drift > this.config.heartbeatIntervalMs + this.config.thresholds.heartbeatDriftMs) {
      this._alert('heartbeat.drift', 'warning', {
        driftMs: drift,
        thresholdMs: this.config.thresholds.heartbeatDriftMs
      });
    }

    this._emit('watchdog.executed', {
      watchdogRuns: this.counters.watchdogRuns,
      driftMs: Number.isFinite(drift) ? drift : null
    });

    return {
      watchdogRuns: this.counters.watchdogRuns,
      driftMs: Number.isFinite(drift) ? drift : null,
      healthy: this.state.healthy
    };
  }

  recordMetric(name, value, tags = {}) {
    const metric = {
      id: this._createId('metric'),
      name,
      value,
      tags: this._safe(tags),
      timestamp: this._now()
    };

    this.metrics.push(metric);
    this._trim(this.metrics, this.config.metricLimit);

    this.counters.samples += 1;

    this._evaluateThreshold(metric);
    this._detectAnomaly(metric);

    for (const hook of this.metricHooks) {
      this._safeCall(hook, metric, this);
    }

    this._emit('metric.recorded', metric);

    return metric;
  }

  recordThroughput(name, count = 1, windowMs = 1000, tags = {}) {
    const value = count / Math.max(windowMs / 1000, 1);
    return this.recordMetric(`${name}.throughputPerSecond`, value, tags);
  }

  recordLatency(name, latencyMs, tags = {}) {
    return this.recordMetric(`${name}.latencyMs`, latencyMs, tags);
  }

  subscribe(eventName, handler) {
    if (typeof handler !== 'function') {
      throw new TypeError('Subscription handler must be a function');
    }

    const id = `sub_${++this._subscriptionSeq}`;

    if (!this.subscriptions.has(eventName)) {
      this.subscriptions.set(eventName, new Map());
    }

    this.subscriptions.get(eventName).set(id, handler);

    return () => this.unsubscribe(eventName, id);
  }

  unsubscribe(eventName, subscriptionId) {
    const bucket = this.subscriptions.get(eventName);
    if (!bucket) return false;

    const deleted = bucket.delete(subscriptionId);

    if (bucket.size === 0) {
      this.subscriptions.delete(eventName);
    }

    return deleted;
  }

  observe(name, observer) {
    if (!name || typeof observer !== 'function') {
      throw new TypeError('Observer requires a name and function');
    }

    this.observers.set(name, observer);

    return () => this.observers.delete(name);
  }

  addMetricHook(hook) {
    if (typeof hook !== 'function') {
      throw new TypeError('Metric hook must be a function');
    }

    this.metricHooks.add(hook);

    return () => this.metricHooks.delete(hook);
  }

  addAnomalyHook(hook) {
    if (typeof hook !== 'function') {
      throw new TypeError('Anomaly hook must be a function');
    }

    this.anomalyHooks.add(hook);

    return () => this.anomalyHooks.delete(hook);
  }

  getStatus() {
    return {
      name: this.name,
      version: this.version,
      enabled: this.config.enabled,
      realtime: this.config.realtime,
      started: this.state.started,
      healthy: this.state.healthy,
      status: this.state.status,
      startedAt: this.state.startedAt,
      stoppedAt: this.state.stoppedAt,
      lastHeartbeatAt: this.state.lastHeartbeatAt,
      lastWatchdogAt: this.state.lastWatchdogAt,
      uptimeMs: this.getUptimeMs(),
      counters: { ...this.counters },
      components: Array.from(this.components.values()).map((item) =>
        this._componentSnapshot(item)
      ),
      lastError: this.state.lastError
    };
  }

  getUptimeMs() {
    if (!this.state.startedAt) return 0;
    return Date.now() - new Date(this.state.startedAt).getTime();
  }

  getEvents(limit = 100) {
    return this.events.slice(-limit);
  }

  getHistory(limit = 100) {
    return this.history.slice(-limit);
  }

  getMetrics(filter = {}) {
    return this.metrics.filter((metric) => {
      if (filter.name && metric.name !== filter.name) return false;
      if (filter.prefix && !metric.name.startsWith(filter.prefix)) return false;
      if (filter.since && new Date(metric.timestamp) < new Date(filter.since)) return false;
      return true;
    });
  }

  getAlerts(limit = 100) {
    return this.alerts.slice(-limit);
  }

  clearAlerts() {
    const count = this.alerts.length;
    this.alerts = [];

    this._emit('alerts.cleared', { count });

    return count;
  }

  exportMonitoringState() {
    return {
      exportedAt: this._now(),
      status: this.getStatus(),
      alerts: this.getAlerts(this.config.alertLimit),
      metrics: this.metrics.slice(-this.config.metricLimit),
      events: this.events.slice(-this.config.eventLimit),
      history: this.history.slice(-this.config.historyLimit)
    };
  }

  async withLock(key, fn) {
    while (this.locks.get(key)) {
      await this.locks.get(key);
    }

    let release;
    const lock = new Promise((resolve) => {
      release = resolve;
    });

    this.locks.set(key, lock);

    try {
      return await fn();
    } finally {
      this.locks.delete(key);
      release();
    }
  }

  async _heartbeat() {
    this.counters.heartbeats += 1;
    this.state.lastHeartbeatAt = this._now();

    this.recordMetric('monitor.heartbeat', 1, {
      status: this.state.status
    });

    this._emit('heartbeat', {
      count: this.counters.heartbeats,
      timestamp: this.state.lastHeartbeatAt
    });

    if (this.counters.heartbeats === 1 || this.counters.heartbeats % 4 === 0) {
      await this.checkAllComponents();
    }
  }

  _registerDefaultComponents() {
    const components = {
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
      scheduler: this.scheduler
    };

    for (const [name, instance] of Object.entries(components)) {
      if (instance) {
        this.registerComponent(name, instance, {
          type: `persistence-${name}`,
          critical: ['engine', 'adapter', 'store', 'validator', 'integrity'].includes(name)
        });
      }
    }
  }

  async _defaultHealthCheck(component) {
    if (!component) {
      return { healthy: false, status: 'missing' };
    }

    if (typeof component.getStatus === 'function') {
      const status = await component.getStatus();
      return {
        healthy: status?.healthy !== false && status?.status !== 'error',
        status: status?.status || 'healthy',
        metrics: status?.metrics || {}
      };
    }

    if (typeof component.health === 'function') {
      const health = await component.health();
      return {
        healthy: health?.healthy !== false,
        status: health?.status || 'healthy',
        metrics: health?.metrics || {}
      };
    }

    if (typeof component.ping === 'function') {
      const ping = await component.ping();
      return {
        healthy: ping !== false,
        status: ping === false ? 'unhealthy' : 'healthy'
      };
    }

    return {
      healthy: true,
      status: 'available'
    };
  }

  _evaluateThreshold(metric) {
    const thresholds = this.config.thresholds;

    if (metric.name.endsWith('.latencyMs') && metric.value > thresholds.latencyMs) {
      this._alert('threshold.latency', 'warning', {
        metric: metric.name,
        value: metric.value,
        threshold: thresholds.latencyMs,
        tags: metric.tags
      });
    }

    if (metric.name.endsWith('.errorRate') && metric.value > thresholds.errorRate) {
      this._alert('threshold.errorRate', 'critical', {
        metric: metric.name,
        value: metric.value,
        threshold: thresholds.errorRate,
        tags: metric.tags
      });
    }

    if (
      metric.name.endsWith('.cacheHitRatio') &&
      metric.value < thresholds.cacheHitRatioMin
    ) {
      this._alert('threshold.cacheHitRatio', 'warning', {
        metric: metric.name,
        value: metric.value,
        threshold: thresholds.cacheHitRatioMin,
        tags: metric.tags
      });
    }

    if (
      metric.name.endsWith('.storageUsageRatio') &&
      metric.value > thresholds.storageUsageRatio
    ) {
      this._alert('threshold.storageUsage', 'critical', {
        metric: metric.name,
        value: metric.value,
        threshold: thresholds.storageUsageRatio,
        tags: metric.tags
      });
    }

    if (
      metric.name.endsWith('.memoryUsageRatio') &&
      metric.value > thresholds.memoryUsageRatio
    ) {
      this._alert('threshold.memoryUsage', 'critical', {
        metric: metric.name,
        value: metric.value,
        threshold: thresholds.memoryUsageRatio,
        tags: metric.tags
      });
    }
  }

  _detectAnomaly(metric) {
    if (typeof metric.value !== 'number' || Number.isNaN(metric.value)) return;

    const window = this.metrics
      .filter((item) => item.name === metric.name && item.id !== metric.id)
      .slice(-this.config.anomalyWindowSize);

    if (window.length < Math.min(5, this.config.anomalyWindowSize)) return;

    const values = window.map((item) => item.value);
    const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance =
      values.reduce((sum, value) => sum + Math.pow(value - avg, 2), 0) /
      values.length;
    const deviation = Math.sqrt(variance);
    const limit = deviation * this.config.anomalyDeviationFactor;

    if (deviation > 0 && Math.abs(metric.value - avg) > limit) {
      const anomaly = {
        id: this._createId('anomaly'),
        metric: metric.name,
        value: metric.value,
        average: avg,
        deviation,
        factor: this.config.anomalyDeviationFactor,
        timestamp: this._now(),
        tags: metric.tags
      };

      this._alert('anomaly.detected', 'warning', anomaly);

      for (const hook of this.anomalyHooks) {
        this._safeCall(hook, anomaly, this);
      }
    }
  }

  _alert(type, severity, payload = {}) {
    const alert = {
      id: this._createId('alert'),
      type,
      severity,
      payload: this._safe(payload),
      timestamp: this._now(),
      acknowledged: false
    };

    this.alerts.push(alert);
    this._trim(this.alerts, this.config.alertLimit);

    this.counters.alerts += 1;

    if (severity === 'critical') {
      this.state.healthy = false;
      this.state.status = 'degraded';
    }

    this._emit('alert', alert);

    return alert;
  }

  acknowledgeAlert(alertId, acknowledgedBy = 'system') {
    const alert = this.alerts.find((item) => item.id === alertId);
    if (!alert) return false;

    alert.acknowledged = true;
    alert.acknowledgedAt = this._now();
    alert.acknowledgedBy = acknowledgedBy;

    this._emit('alert.acknowledged', {
      alertId,
      acknowledgedBy
    });

    return true;
  }

  _emit(eventName, payload = {}) {
    const event = {
      id: this._createId('event'),
      name: eventName,
      payload: this._safe(payload),
      timestamp: this._now()
    };

    this.events.push(event);
    this._trim(this.events, this.config.eventLimit);

    this.counters.events += 1;

    this._log(eventName, event.payload);

    this._notify(eventName, event);
    this._notify('*', event);

    for (const observer of this.observers.values()) {
      this._safeCall(observer, event, this);
    }

    if (this.config.compliance.auditEvents && this.audit?.record) {
      this._safeCall(this.audit.record.bind(this.audit), {
        scope: 'persistence-monitor',
        action: eventName,
        payload: event.payload,
        timestamp: event.timestamp
      });
    }

    return event;
  }

  _notify(eventName, event) {
    const bucket = this.subscriptions.get(eventName);
    if (!bucket) return;

    for (const handler of bucket.values()) {
      this._safeCall(handler, event, this);
    }
  }

  _appendHistory(entry) {
    const record = {
      id: this._createId('history'),
      ...this._safe(entry),
      timestamp: this._now()
    };

    this.history.push(record);
    this._trim(this.history, this.config.historyLimit);

    return record;
  }

  _componentSnapshot(descriptor) {
    return {
      name: descriptor.name,
      type: descriptor.type,
      enabled: descriptor.enabled,
      critical: descriptor.critical,
      status: descriptor.status,
      healthy: descriptor.healthy,
      lastCheckedAt: descriptor.lastCheckedAt,
      lastLatencyMs: descriptor.lastLatencyMs,
      lastError: descriptor.lastError,
      metrics: { ...descriptor.metrics },
      metadata: { ...descriptor.metadata }
    };
  }

  _safe(input) {
    if (!this.config.compliance.redactPayloads) return input;

    const redact = (value) => {
      if (value === null || value === undefined) return value;

      if (typeof value !== 'object') return value;

      if (Array.isArray(value)) {
        return value.map(redact);
      }

      const output = {};

      for (const [key, val] of Object.entries(value)) {
        const lower = key.toLowerCase();

        if (
          lower.includes('password') ||
          lower.includes('secret') ||
          lower.includes('token') ||
          lower.includes('key') ||
          lower.includes('credential') ||
          lower.includes('payload')
        ) {
          output[key] = '[REDACTED]';
        } else {
          output[key] = redact(val);
        }
      }

      return output;
    };

    return redact(input);
  }

  _safeCall(fn, ...args) {
    try {
      return fn(...args);
    } catch (error) {
      this.counters.errors += 1;
      this.state.lastError = this._normalizeError(error);
      this._log('monitor.safeCall.error', this.state.lastError, 'error');
      return null;
    }
  }

  _log(eventName, payload, level = 'info') {
    const logger = this.config.logger;
    if (!logger) return;

    const message = `[${this.name}] ${eventName}`;

    if (typeof logger[level] === 'function') {
      logger[level](message, payload);
      return;
    }

    if (typeof logger.log === 'function') {
      logger.log(message, payload);
    }
  }

  _normalizeError(error) {
    return {
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack || null
    };
  }

  _createOperationId(name) {
    return `${name}_${Date.now()}_${++this._operationSeq}`;
  }

  _createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  _trim(array, limit) {
    if (array.length > limit) {
      array.splice(0, array.length - limit);
    }
  }

  _now() {
    return new Date().toISOString();
  }

  _time() {
    if (typeof performance !== 'undefined' && performance.now) {
      return performance.now();
    }

    return Date.now();
  }

  _duration(started) {
    return Math.max(0, this._time() - started);
  }
}

export { EnterprisePersistenceMonitor };