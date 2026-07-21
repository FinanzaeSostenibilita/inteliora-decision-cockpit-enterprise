/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine - EnterpriseRuntimeMonitor
 *
 * Enterprise-grade runtime monitoring subsystem.
 */

const DEFAULT_MONITOR_CONFIG = Object.freeze({
  enabled: true,
  autoStart: true,
  heartbeatInterval: 5000,
  healthCheckInterval: 10000,
  metricsInterval: 3000,
  diagnosticsInterval: 15000,
  retentionLimit: 1000,
  slowTaskThreshold: 250,
  eventBufferLimit: 2000,
  alertBufferLimit: 1000,
  thresholds: {
    memoryUsageRatio: 0.85,
    cpuUsageRatio: 0.9,
    eventLoopLag: 120,
    failedHealthChecks: 3,
    schedulerQueueSize: 1000,
    activeScopes: 500,
    activeServices: 1000,
    taskFailureRate: 0.15,
    heartbeatMisses: 3
  }
});

const HEALTH_STATUS = Object.freeze({
  UNKNOWN: 'unknown',
  HEALTHY: 'healthy',
  DEGRADED: 'degraded',
  UNHEALTHY: 'unhealthy',
  SHUTTING_DOWN: 'shutting_down',
  STOPPED: 'stopped'
});

const ALERT_LEVEL = Object.freeze({
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical'
});

const now = () => Date.now();

const safePerformanceNow = () => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
};

const safeMemorySnapshot = () => {
  const snapshot = {
    supported: false,
    usedJSHeapSize: null,
    totalJSHeapSize: null,
    jsHeapSizeLimit: null,
    usageRatio: null,
    timestamp: now()
  };

  if (typeof performance !== 'undefined' && performance.memory) {
    const memory = performance.memory;
    snapshot.supported = true;
    snapshot.usedJSHeapSize = Number(memory.usedJSHeapSize || 0);
    snapshot.totalJSHeapSize = Number(memory.totalJSHeapSize || 0);
    snapshot.jsHeapSizeLimit = Number(memory.jsHeapSizeLimit || 0);
    snapshot.usageRatio = snapshot.jsHeapSizeLimit > 0
      ? snapshot.usedJSHeapSize / snapshot.jsHeapSizeLimit
      : null;
  }

  return snapshot;
};

const safeCpuSnapshot = previous => {
  const current = {
    supported: false,
    usageRatio: null,
    sampleTime: safePerformanceNow(),
    timestamp: now()
  };

  if (typeof process !== 'undefined' && typeof process.cpuUsage === 'function') {
    const cpu = process.cpuUsage();
    current.supported = true;
    current.raw = cpu;

    if (previous && previous.raw && previous.sampleTime) {
      const elapsedMs = Math.max(1, current.sampleTime - previous.sampleTime);
      const userMicros = cpu.user - previous.raw.user;
      const systemMicros = cpu.system - previous.raw.system;
      const totalMicros = Math.max(0, userMicros + systemMicros);
      current.usageRatio = Math.min(1, totalMicros / (elapsedMs * 1000));
    }
  }

  return current;
};

const normalizeError = error => {
  if (!error) return null;
  return {
    name: error.name || 'Error',
    message: error.message || String(error),
    stack: error.stack || null,
    code: error.code || null
  };
};

const shallowClone = value => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.slice();
  return { ...value };
};

class EnterpriseRuntimeMonitor {
  constructor(options = {}) {
    this.config = {
      ...DEFAULT_MONITOR_CONFIG,
      ...options,
      thresholds: {
        ...DEFAULT_MONITOR_CONFIG.thresholds,
        ...(options.thresholds || {})
      }
    };

    this.runtime = options.runtime || null;
    this.container = options.container || null;
    this.scopeManager = options.scopeManager || null;
    this.lifecycle = options.lifecycle || null;
    this.scheduler = options.scheduler || null;
    this.persistence = options.persistence || null;
    this.eventBus = options.eventBus || null;
    this.audit = options.audit || null;
    this.logger = options.logger || console;
    this.metricsSink = options.metricsSink || null;
    this.serviceDiscovery = options.serviceDiscovery || null;

    this.status = HEALTH_STATUS.UNKNOWN;
    this.started = false;
    this.disposed = false;
    this.shutdownRequested = false;

    this.healthChecks = new Map();
    this.healthHistory = [];
    this.metricsHistory = [];
    this.diagnosticsHistory = [];
    this.eventHistory = [];
    this.alerts = [];
    this.heartbeats = new Map();

    this.statistics = {
      startedAt: null,
      stoppedAt: null,
      uptimeMs: 0,
      healthCheckRuns: 0,
      healthCheckFailures: 0,
      alertsRaised: 0,
      eventsObserved: 0,
      metricsCollected: 0,
      diagnosticsRuns: 0,
      heartbeatMisses: 0,
      taskSamples: 0,
      slowTasks: 0,
      failedTasks: 0
    };

    this.lastCpuSnapshot = null;
    this.lastEventLoopProbe = safePerformanceNow();

    this.intervals = {
      heartbeat: null,
      health: null,
      metrics: null,
      diagnostics: null
    };

    this.listeners = new Set();

    this._registerBuiltInHealthChecks();

    if (this.config.autoStart && this.config.enabled) {
      this.start();
    }
  }

  static get HEALTH_STATUS() {
    return HEALTH_STATUS;
  }

  static get ALERT_LEVEL() {
    return ALERT_LEVEL;
  }

  attachRuntime(runtime) {
    this.runtime = runtime || this.runtime;
    this.container = runtime?.container || this.container;
    this.scopeManager = runtime?.scopeManager || runtime?.scope || this.scopeManager;
    this.lifecycle = runtime?.lifecycle || this.lifecycle;
    this.scheduler = runtime?.scheduler || this.scheduler;
    this.persistence = runtime?.persistence || this.persistence;
    this.eventBus = runtime?.eventBus || runtime?.events || this.eventBus;
    this.audit = runtime?.audit || this.audit;
    this.metricsSink = runtime?.metrics || this.metricsSink;
    this.serviceDiscovery = runtime?.serviceDiscovery || this.serviceDiscovery;
    this._wireEventSystem();
    return this;
  }

  start() {
    if (this.disposed) {
      throw new Error('EnterpriseRuntimeMonitor has been disposed.');
    }

    if (this.started || !this.config.enabled) {
      return this;
    }

    this.started = true;
    this.shutdownRequested = false;
    this.status = HEALTH_STATUS.UNKNOWN;
    this.statistics.startedAt = now();
    this.statistics.stoppedAt = null;

    this._wireEventSystem();

    this.intervals.heartbeat = this._setIntervalSafe(
      () => this._heartbeatTick(),
      this.config.heartbeatInterval
    );

    this.intervals.health = this._setIntervalSafe(
      () => this.runHealthChecks(),
      this.config.healthCheckInterval
    );

    this.intervals.metrics = this._setIntervalSafe(
      () => this.collectMetrics(),
      this.config.metricsInterval
    );

    this.intervals.diagnostics = this._setIntervalSafe(
      () => this.collectDiagnostics(),
      this.config.diagnosticsInterval
    );

    this.emit('monitor:start', { status: this.status });
    this.auditEvent('runtime.monitor.started', { config: this._safeConfig() });
    this.runHealthChecks();

    return this;
  }

  stop(reason = 'manual') {
    if (!this.started) return this;

    this.shutdownRequested = true;
    this.status = HEALTH_STATUS.SHUTTING_DOWN;

    Object.keys(this.intervals).forEach(key => {
      if (this.intervals[key]) {
        clearInterval(this.intervals[key]);
        this.intervals[key] = null;
      }
    });

    this.statistics.stoppedAt = now();
    this.statistics.uptimeMs = this.statistics.startedAt
      ? this.statistics.stoppedAt - this.statistics.startedAt
      : 0;

    this.status = HEALTH_STATUS.STOPPED;
    this.started = false;

    this.emit('monitor:stop', { reason, status: this.status });
    this.auditEvent('runtime.monitor.stopped', {
      reason,
      uptimeMs: this.statistics.uptimeMs
    });

    return this;
  }

  dispose() {
    if (this.disposed) return;
    this.stop('dispose');
    this.listeners.clear();
    this.healthChecks.clear();
    this.heartbeats.clear();
    this.disposed = true;
  }

  registerHealthCheck(name, check, options = {}) {
    if (!name || typeof name !== 'string') {
      throw new TypeError('Health check name must be a non-empty string.');
    }

    if (typeof check !== 'function') {
      throw new TypeError(`Health check "${name}" must be a function.`);
    }

    this.healthChecks.set(name, {
      name,
      check,
      critical: options.critical !== false,
      timeout: Number(options.timeout || 5000),
      tags: Array.isArray(options.tags) ? options.tags.slice() : [],
      metadata: shallowClone(options.metadata || {})
    });

    return this;
  }

  unregisterHealthCheck(name) {
    this.healthChecks.delete(name);
    return this;
  }

  async runHealthChecks() {
    const startedAt = safePerformanceNow();
    const results = [];

    for (const item of this.healthChecks.values()) {
      const result = await this._runSingleHealthCheck(item);
      results.push(result);
    }

    const failed = results.filter(item => item.status !== HEALTH_STATUS.HEALTHY);
    const criticalFailed = failed.filter(item => item.critical);

    let status = HEALTH_STATUS.HEALTHY;
    if (criticalFailed.length > 0) status = HEALTH_STATUS.UNHEALTHY;
    else if (failed.length > 0) status = HEALTH_STATUS.DEGRADED;

    if (this.shutdownRequested) status = HEALTH_STATUS.SHUTTING_DOWN;

    const summary = {
      status,
      timestamp: now(),
      durationMs: safePerformanceNow() - startedAt,
      total: results.length,
      failed: failed.length,
      criticalFailed: criticalFailed.length,
      results
    };

    this.status = status;
    this.statistics.healthCheckRuns += 1;
    this.statistics.healthCheckFailures += failed.length;

    this._pushLimited(this.healthHistory, summary, this.config.retentionLimit);
    this.emit('monitor:health', summary);

    if (criticalFailed.length > 0) {
      this.raiseAlert({
        level: ALERT_LEVEL.ERROR,
        code: 'RUNTIME_HEALTH_CRITICAL',
        message: 'Critical runtime health check failure.',
        details: { failed: criticalFailed.map(item => item.name) }
      });
    } else if (failed.length > 0) {
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_HEALTH_DEGRADED',
        message: 'Runtime health is degraded.',
        details: { failed: failed.map(item => item.name) }
      });
    }

    return summary;
  }

  collectMetrics() {
    const memory = safeMemorySnapshot();
    const cpu = safeCpuSnapshot(this.lastCpuSnapshot);
    this.lastCpuSnapshot = cpu;

    const scheduler = this._readSchedulerMetrics();
    const container = this._readContainerMetrics();
    const scopes = this._readScopeMetrics();
    const lifecycle = this._readLifecycleMetrics();
    const tasks = this._readTaskMetrics();
    const services = this._readServiceMetrics();

    const metrics = {
      timestamp: now(),
      status: this.status,
      uptimeMs: this.statistics.startedAt ? now() - this.statistics.startedAt : 0,
      memory,
      cpu,
      eventLoop: this._measureEventLoopLag(),
      scheduler,
      container,
      scopes,
      lifecycle,
      tasks,
      services,
      events: {
        observed: this.statistics.eventsObserved,
        buffered: this.eventHistory.length
      },
      alerts: {
        raised: this.statistics.alertsRaised,
        active: this.getActiveAlerts().length
      }
    };

    this.statistics.metricsCollected += 1;
    this.statistics.uptimeMs = metrics.uptimeMs;

    this._pushLimited(this.metricsHistory, metrics, this.config.retentionLimit);
    this._publishMetrics(metrics);
    this._evaluateThresholds(metrics);

    this.emit('monitor:metrics', metrics);

    return metrics;
  }

  collectDiagnostics() {
    const diagnostics = {
      timestamp: now(),
      status: this.status,
      runtime: this._readRuntimeDiagnostics(),
      scheduler: this._readSchedulerDiagnostics(),
      container: this._readContainerDiagnostics(),
      scopes: this._readScopeDiagnostics(),
      lifecycle: this._readLifecycleDiagnostics(),
      persistence: this._readPersistenceDiagnostics(),
      serviceDiscovery: this._readServiceDiscoveryDiagnostics(),
      statistics: this.getStatistics()
    };

    this.statistics.diagnosticsRuns += 1;
    this._pushLimited(this.diagnosticsHistory, diagnostics, this.config.retentionLimit);
    this.emit('monitor:diagnostics', diagnostics);

    return diagnostics;
  }

  recordHeartbeat(source, payload = {}) {
    const key = source || 'runtime';
    const heartbeat = {
      source: key,
      payload: shallowClone(payload),
      timestamp: now(),
      sequence: (this.heartbeats.get(key)?.sequence || 0) + 1
    };

    this.heartbeats.set(key, heartbeat);
    this.emit('monitor:heartbeat', heartbeat);
    return heartbeat;
  }

  recordEvent(type, payload = {}) {
    const event = {
      type,
      payload: shallowClone(payload),
      timestamp: now()
    };

    this.statistics.eventsObserved += 1;
    this._pushLimited(this.eventHistory, event, this.config.eventBufferLimit);
    this.emit('monitor:event', event);

    return event;
  }

  recordTask(task = {}) {
    const sample = {
      id: task.id || task.taskId || null,
      name: task.name || task.type || 'task',
      status: task.status || 'unknown',
      durationMs: Number(task.durationMs || task.elapsedMs || 0),
      error: normalizeError(task.error),
      timestamp: now()
    };

    this.statistics.taskSamples += 1;

    if (sample.durationMs >= this.config.slowTaskThreshold) {
      this.statistics.slowTasks += 1;
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_TASK_SLOW',
        message: `Runtime task exceeded slow threshold: ${sample.name}`,
        details: sample
      });
    }

    if (sample.status === 'failed' || sample.error) {
      this.statistics.failedTasks += 1;
    }

    this.recordEvent('runtime.task.sample', sample);
    return sample;
  }

  raiseAlert(alert) {
    const normalized = {
      id: alert.id || this._createId('alert'),
      level: alert.level || ALERT_LEVEL.INFO,
      code: alert.code || 'RUNTIME_ALERT',
      message: alert.message || 'Runtime alert.',
      details: shallowClone(alert.details || {}),
      acknowledged: false,
      resolved: false,
      createdAt: now(),
      resolvedAt: null
    };

    this.statistics.alertsRaised += 1;
    this._pushLimited(this.alerts, normalized, this.config.alertBufferLimit);
    this.emit('monitor:alert', normalized);
    this.auditEvent('runtime.monitor.alert', normalized);

    if (this.logger && typeof this.logger.warn === 'function') {
      this.logger.warn(`[Inteliora Runtime Monitor] ${normalized.code}: ${normalized.message}`, normalized.details);
    }

    return normalized;
  }

  acknowledgeAlert(alertId) {
    const alert = this.alerts.find(item => item.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      alert.acknowledgedAt = now();
      this.emit('monitor:alert:acknowledged', alert);
    }
    return alert || null;
  }

  resolveAlert(alertId, resolution = {}) {
    const alert = this.alerts.find(item => item.id === alertId);
    if (alert) {
      alert.resolved = true;
      alert.resolvedAt = now();
      alert.resolution = shallowClone(resolution);
      this.emit('monitor:alert:resolved', alert);
    }
    return alert || null;
  }

  getStatus() {
    return this.status;
  }

  getHealth() {
    return this.healthHistory[this.healthHistory.length - 1] || {
      status: this.status,
      timestamp: now(),
      total: 0,
      failed: 0,
      criticalFailed: 0,
      results: []
    };
  }

  getLatestMetrics() {
    return this.metricsHistory[this.metricsHistory.length - 1] || this.collectMetrics();
  }

  getLatestDiagnostics() {
    return this.diagnosticsHistory[this.diagnosticsHistory.length - 1] || this.collectDiagnostics();
  }

  getStatistics() {
    return {
      ...this.statistics,
      uptimeMs: this.statistics.startedAt && !this.statistics.stoppedAt
        ? now() - this.statistics.startedAt
        : this.statistics.uptimeMs,
      status: this.status,
      started: this.started,
      disposed: this.disposed
    };
  }

  getActiveAlerts() {
    return this.alerts.filter(alert => !alert.resolved);
  }

  getDashboardSnapshot() {
    return {
      status: this.getStatus(),
      health: this.getHealth(),
      metrics: this.getLatestMetrics(),
      diagnostics: this.getLatestDiagnostics(),
      alerts: this.getActiveAlerts(),
      statistics: this.getStatistics(),
      heartbeats: Array.from(this.heartbeats.values())
    };
  }

  getDashboardApi() {
    return {
      getStatus: () => this.getStatus(),
      getHealth: () => this.getHealth(),
      getMetrics: () => this.getLatestMetrics(),
      getDiagnostics: () => this.getLatestDiagnostics(),
      getStatistics: () => this.getStatistics(),
      getAlerts: () => this.getActiveAlerts(),
      getSnapshot: () => this.getDashboardSnapshot(),
      acknowledgeAlert: alertId => this.acknowledgeAlert(alertId),
      resolveAlert: (alertId, resolution) => this.resolveAlert(alertId, resolution),
      runHealthChecks: () => this.runHealthChecks(),
      collectMetrics: () => this.collectMetrics(),
      collectDiagnostics: () => this.collectDiagnostics()
    };
  }

  on(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('Monitor listener must be a function.');
    }

    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(type, payload = {}) {
    const event = {
      type,
      payload,
      timestamp: now(),
      source: 'EnterpriseRuntimeMonitor'
    };

    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (error) {
        this._logError('Monitor listener failed.', error);
      }
    }

    if (this.eventBus) {
      try {
        if (typeof this.eventBus.emit === 'function') this.eventBus.emit(type, event);
        else if (typeof this.eventBus.publish === 'function') this.eventBus.publish(type, event);
        else if (typeof this.eventBus.dispatch === 'function') this.eventBus.dispatch(type, event);
      } catch (error) {
        this._logError('Event system integration failed.', error);
      }
    }

    return event;
  }

  auditEvent(type, payload = {}) {
    if (!this.audit) return;

    try {
      if (typeof this.audit.record === 'function') {
        this.audit.record(type, payload);
      } else if (typeof this.audit.log === 'function') {
        this.audit.log(type, payload);
      } else if (typeof this.audit.write === 'function') {
        this.audit.write({ type, payload, timestamp: now() });
      }
    } catch (error) {
      this._logError('Audit integration failed.', error);
    }
  }

  async gracefulShutdown(reason = 'runtime-shutdown') {
    this.shutdownRequested = true;
    this.status = HEALTH_STATUS.SHUTTING_DOWN;
    this.emit('monitor:shutdown:requested', { reason });
    this.auditEvent('runtime.monitor.shutdown.requested', { reason });
    this.collectDiagnostics();
    this.stop(reason);
  }

  _registerBuiltInHealthChecks() {
    this.registerHealthCheck('runtime', () => ({
      healthy: !this.disposed && (!this.runtime || this._isComponentUsable(this.runtime)),
      details: { attached: Boolean(this.runtime), disposed: this.disposed }
    }), { critical: true, tags: ['runtime'] });

    this.registerHealthCheck('scheduler', () => ({
      healthy: !this.scheduler || this._isComponentUsable(this.scheduler),
      details: this._readSchedulerMetrics()
    }), { critical: false, tags: ['scheduler'] });

    this.registerHealthCheck('container', () => ({
      healthy: !this.container || this._isComponentUsable(this.container),
      details: this._readContainerMetrics()
    }), { critical: true, tags: ['container', 'di'] });

    this.registerHealthCheck('scope-manager', () => ({
      healthy: !this.scopeManager || this._isComponentUsable(this.scopeManager),
      details: this._readScopeMetrics()
    }), { critical: false, tags: ['scope'] });

    this.registerHealthCheck('lifecycle', () => ({
      healthy: !this.lifecycle || this._isComponentUsable(this.lifecycle),
      details: this._readLifecycleMetrics()
    }), { critical: true, tags: ['lifecycle'] });

    this.registerHealthCheck('persistence', () => ({
      healthy: !this.persistence || this._isComponentUsable(this.persistence),
      details: this._readPersistenceDiagnostics()
    }), { critical: false, tags: ['persistence'] });
  }

  async _runSingleHealthCheck(item) {
    const startedAt = safePerformanceNow();

    try {
      const result = await this._withTimeout(item.check(this), item.timeout);
      const healthy = result === true || result?.healthy === true || result?.status === HEALTH_STATUS.HEALTHY;

      return {
        name: item.name,
        status: healthy ? HEALTH_STATUS.HEALTHY : HEALTH_STATUS.UNHEALTHY,
        critical: item.critical,
        durationMs: safePerformanceNow() - startedAt,
        tags: item.tags,
        details: result && typeof result === 'object' ? shallowClone(result.details || result) : {}
      };
    } catch (error) {
      return {
        name: item.name,
        status: HEALTH_STATUS.UNHEALTHY,
        critical: item.critical,
        durationMs: safePerformanceNow() - startedAt,
        tags: item.tags,
        error: normalizeError(error),
        details: {}
      };
    }
  }

  _withTimeout(value, timeoutMs) {
    return new Promise((resolve, reject) => {
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error(`Health check timed out after ${timeoutMs}ms.`));
        }
      }, timeoutMs);

      Promise.resolve(value)
        .then(result => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(result);
          }
        })
        .catch(error => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(error);
          }
        });
    });
  }

  _heartbeatTick() {
    this.recordHeartbeat('runtime-monitor', {
      status: this.status,
      uptimeMs: this.statistics.startedAt ? now() - this.statistics.startedAt : 0
    });

    const maxAge = this.config.heartbeatInterval * this.config.thresholds.heartbeatMisses;
    for (const heartbeat of this.heartbeats.values()) {
      if (now() - heartbeat.timestamp > maxAge) {
        this.statistics.heartbeatMisses += 1;
        this.raiseAlert({
          level: ALERT_LEVEL.WARNING,
          code: 'RUNTIME_HEARTBEAT_MISSED',
          message: `Heartbeat missed for ${heartbeat.source}.`,
          details: heartbeat
        });
      }
    }
  }

  _measureEventLoopLag() {
    const sample = safePerformanceNow();
    const lag = Math.max(0, sample - this.lastEventLoopProbe - this.config.metricsInterval);
    this.lastEventLoopProbe = sample;

    return {
      supported: true,
      lagMs: lag,
      timestamp: now()
    };
  }

  _evaluateThresholds(metrics) {
    const t = this.config.thresholds;

    if (metrics.memory.usageRatio !== null && metrics.memory.usageRatio >= t.memoryUsageRatio) {
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_MEMORY_THRESHOLD',
        message: 'Runtime memory usage threshold exceeded.',
        details: metrics.memory
      });
    }

    if (metrics.cpu.usageRatio !== null && metrics.cpu.usageRatio >= t.cpuUsageRatio) {
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_CPU_THRESHOLD',
        message: 'Runtime CPU usage threshold exceeded.',
        details: metrics.cpu
      });
    }

    if (metrics.eventLoop.lagMs >= t.eventLoopLag) {
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_EVENT_LOOP_LAG',
        message: 'Runtime event loop lag threshold exceeded.',
        details: metrics.eventLoop
      });
    }

    if (metrics.scheduler.queueSize >= t.schedulerQueueSize) {
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_SCHEDULER_QUEUE_THRESHOLD',
        message: 'Scheduler queue size threshold exceeded.',
        details: metrics.scheduler
      });
    }

    if (metrics.scopes.active >= t.activeScopes) {
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_SCOPE_THRESHOLD',
        message: 'Active runtime scope threshold exceeded.',
        details: metrics.scopes
      });
    }

    if (metrics.services.active >= t.activeServices) {
      this.raiseAlert({
        level: ALERT_LEVEL.WARNING,
        code: 'RUNTIME_SERVICE_THRESHOLD',
        message: 'Active runtime service threshold exceeded.',
        details: metrics.services
      });
    }

    if (metrics.tasks.failureRate >= t.taskFailureRate) {
      this.raiseAlert({
        level: ALERT_LEVEL.ERROR,
        code: 'RUNTIME_TASK_FAILURE_RATE',
        message: 'Runtime task failure rate threshold exceeded.',
        details: metrics.tasks
      });
    }
  }

  _wireEventSystem() {
    const sources = [
      ['runtime', this.runtime],
      ['scheduler', this.scheduler],
      ['container', this.container],
      ['scope', this.scopeManager],
      ['lifecycle', this.lifecycle]
    ];

    for (const [name, source] of sources) {
      if (!source || source.__intelioraMonitorWired) continue;

      if (typeof source.on === 'function') {
        try {
          source.on(event => this.recordEvent(`${name}.event`, event));
          Object.defineProperty(source, '__intelioraMonitorWired', {
            value: true,
            enumerable: false,
            configurable: true
          });
        } catch (error) {
          this._logError(`Unable to wire monitor to ${name}.`, error);
        }
      }
    }
  }

  _publishMetrics(metrics) {
    if (!this.metricsSink) return;

    try {
      if (typeof this.metricsSink.record === 'function') this.metricsSink.record('runtime', metrics);
      else if (typeof this.metricsSink.push === 'function') this.metricsSink.push(metrics);
      else if (typeof this.metricsSink.publish === 'function') this.metricsSink.publish('runtime.metrics', metrics);
    } catch (error) {
      this._logError('Metrics integration failed.', error);
    }
  }

  _readRuntimeDiagnostics() {
    return this._readComponentDiagnostics(this.runtime, 'runtime');
  }

  _readSchedulerDiagnostics() {
    return this._readComponentDiagnostics(this.scheduler, 'scheduler');
  }

  _readContainerDiagnostics() {
    return this._readComponentDiagnostics(this.container, 'container');
  }

  _readScopeDiagnostics() {
    return this._readComponentDiagnostics(this.scopeManager, 'scopeManager');
  }

  _readLifecycleDiagnostics() {
    return this._readComponentDiagnostics(this.lifecycle, 'lifecycle');
  }

  _readPersistenceDiagnostics() {
    return this._readComponentDiagnostics(this.persistence, 'persistence');
  }

  _readServiceDiscoveryDiagnostics() {
    return this._readComponentDiagnostics(this.serviceDiscovery, 'serviceDiscovery');
  }

  _readComponentDiagnostics(component, name) {
    if (!component) return { name, attached: false };

    try {
      if (typeof component.getDiagnostics === 'function') {
        return { name, attached: true, ...component.getDiagnostics() };
      }

      if (typeof component.diagnostics === 'function') {
        return { name, attached: true, ...component.diagnostics() };
      }

      if (typeof component.getStatus === 'function') {
        return { name, attached: true, status: component.getStatus() };
      }

      return {
        name,
        attached: true,
        status: component.status || component.state || 'attached'
      };
    } catch (error) {
      return {
        name,
        attached: true,
        status: HEALTH_STATUS.UNHEALTHY,
        error: normalizeError(error)
      };
    }
  }

  _readSchedulerMetrics() {
    const scheduler = this.scheduler;
    if (!scheduler) return { attached: false, queueSize: 0, active: 0, delayed: 0, periodic: 0 };

    const stats = this._callFirst(scheduler, ['getStatistics', 'getStats', 'statistics']) || {};

    return {
      attached: true,
      queueSize: Number(stats.queueSize ?? scheduler.queueSize ?? scheduler.queue?.length ?? 0),
      active: Number(stats.active ?? stats.activeTasks ?? scheduler.activeTasks?.size ?? 0),
      delayed: Number(stats.delayed ?? stats.delayedTasks ?? scheduler.delayedTasks?.size ?? 0),
      periodic: Number(stats.periodic ?? stats.periodicTasks ?? scheduler.periodicTasks?.size ?? 0),
      completed: Number(stats.completed ?? 0),
      failed: Number(stats.failed ?? 0)
    };
  }

  _readContainerMetrics() {
    const container = this.container;
    if (!container) return { attached: false, registrations: 0, singletons: 0 };

    const stats = this._callFirst(container, ['getStatistics', 'getStats']) || {};

    return {
      attached: true,
      registrations: Number(stats.registrations ?? container.registrations?.size ?? container.services?.size ?? 0),
      singletons: Number(stats.singletons ?? container.singletons?.size ?? 0),
      scoped: Number(stats.scoped ?? 0),
      transient: Number(stats.transient ?? 0),
      aliases: Number(stats.aliases ?? container.aliases?.size ?? 0)
    };
  }

  _readScopeMetrics() {
    const scope = this.scopeManager;
    if (!scope) return { attached: false, active: 0, disposed: 0 };

    const stats = this._callFirst(scope, ['getStatistics', 'getStats']) || {};

    return {
      attached: true,
      active: Number(stats.active ?? stats.activeScopes ?? scope.scopes?.size ?? 0),
      disposed: Number(stats.disposed ?? stats.disposedScopes ?? 0),
      created: Number(stats.created ?? stats.createdScopes ?? 0),
      nested: Number(stats.nested ?? stats.nestedScopes ?? 0)
    };
  }

  _readLifecycleMetrics() {
    const lifecycle = this.lifecycle;
    if (!lifecycle) return { attached: false, state: HEALTH_STATUS.UNKNOWN };

    const stats = this._callFirst(lifecycle, ['getStatistics', 'getStats']) || {};

    return {
      attached: true,
      state: stats.state || lifecycle.state || lifecycle.status || HEALTH_STATUS.UNKNOWN,
      started: Boolean(stats.started ?? lifecycle.started),
      stopping: Boolean(stats.stopping ?? lifecycle.stopping),
      services: Number(stats.services ?? 0)
    };
  }

  _readTaskMetrics() {
    const total = Math.max(1, this.statistics.taskSamples);
    return {
      sampled: this.statistics.taskSamples,
      slow: this.statistics.slowTasks,
      failed: this.statistics.failedTasks,
      failureRate: this.statistics.failedTasks / total
    };
  }

  _readServiceMetrics() {
    const containerMetrics = this._readContainerMetrics();
    return {
      attached: containerMetrics.attached,
      active: containerMetrics.registrations || 0,
      singletons: containerMetrics.singletons || 0,
      scoped: containerMetrics.scoped || 0,
      transient: containerMetrics.transient || 0
    };
  }

  _callFirst(target, methods) {
    for (const method of methods) {
      if (typeof target?.[method] === 'function') {
        try {
          return target[method]();
        } catch (error) {
          this._logError(`Component method failed: ${method}`, error);
        }
      }
    }
    return null;
  }

  _isComponentUsable(component) {
    if (!component) return false;
    if (component.disposed === true || component.destroyed === true) return false;
    if (component.status === HEALTH_STATUS.UNHEALTHY) return false;
    if (component.status === HEALTH_STATUS.STOPPED && this.started) return false;
    return true;
  }

  _setIntervalSafe(callback, interval) {
    const timer = setInterval(() => {
      try {
        callback();
      } catch (error) {
        this._logError('Runtime monitor interval failed.', error);
        this.raiseAlert({
          level: ALERT_LEVEL.ERROR,
          code: 'RUNTIME_MONITOR_INTERVAL_ERROR',
          message: 'Runtime monitor interval execution failed.',
          details: { error: normalizeError(error) }
        });
      }
    }, interval);

    if (typeof timer.unref === 'function') timer.unref();
    return timer;
  }

  _pushLimited(collection, value, limit) {
    collection.push(value);
    while (collection.length > limit) collection.shift();
  }

  _safeConfig() {
    return {
      enabled: this.config.enabled,
      autoStart: this.config.autoStart,
      heartbeatInterval: this.config.heartbeatInterval,
      healthCheckInterval: this.config.healthCheckInterval,
      metricsInterval: this.config.metricsInterval,
      diagnosticsInterval: this.config.diagnosticsInterval,
      retentionLimit: this.config.retentionLimit,
      thresholds: { ...this.config.thresholds }
    };
  }

  _createId(prefix) {
    return `${prefix}_${now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  _logError(message, error) {
    if (this.logger && typeof this.logger.error === 'function') {
      this.logger.error(`[Inteliora Runtime Monitor] ${message}`, normalizeError(error));
    }
  }
}

function createEnterpriseRuntimeMonitor(options = {}) {
  return new EnterpriseRuntimeMonitor(options);
}

export {
  EnterpriseRuntimeMonitor,
  createEnterpriseRuntimeMonitor,
  HEALTH_STATUS as EnterpriseRuntimeHealthStatus,
  ALERT_LEVEL as EnterpriseRuntimeAlertLevel
};

export default EnterpriseRuntimeMonitor;