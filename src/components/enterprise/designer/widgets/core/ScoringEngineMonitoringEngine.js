// src/components/enterprise/scoring/core/ScoringEngineMonitoringEngine.js

export class ScoringEngineMonitoringEngine {
  constructor({
    logger = null,
    telemetryEngine = null,
    historyEngine = null,
    notificationEngine = null,
    governanceEngine = null,
    auditEngine = null,
    reportingEngine = null,
    clock = () => new Date()
  } = {}) {
    this.logger = logger;
    this.telemetryEngine = telemetryEngine;
    this.historyEngine = historyEngine;
    this.notificationEngine = notificationEngine;
    this.governanceEngine = governanceEngine;
    this.auditEngine = auditEngine;
    this.reportingEngine = reportingEngine;
    this.clock = clock;

    this.monitors = new Map();
    this.snapshots = new Map();
    this.metrics = new Map();
    this.thresholdPolicies = new Map();
    this.alerts = new Map();
    this.incidents = new Map();
    this.heartbeats = new Map();
    this.eventCorrelations = new Map();
    this.lifecycleState = 'initialized';

    this.sequence = 0;
    this.locked = false;
  }

  registerMonitor(monitorId, definition = {}) {
    this.#assertString(monitorId, 'monitorId');

    const normalized = Object.freeze({
      id: monitorId,
      type: definition.type || 'generic',
      target: definition.target || null,
      category: definition.category || 'scoring-engine',
      enabled: definition.enabled !== false,
      intervalMs: Number.isFinite(definition.intervalMs) ? definition.intervalMs : 60000,
      sla: definition.sla || null,
      slo: definition.slo || null,
      tags: Object.freeze({ ...(definition.tags || {}) }),
      metadata: Object.freeze({ ...(definition.metadata || {}) }),
      createdAt: this.#nowIso(),
      updatedAt: this.#nowIso()
    });

    this.monitors.set(monitorId, normalized);
    this.#emitLifecycle('monitor.registered', normalized);

    return normalized;
  }

  unregisterMonitor(monitorId) {
    this.#assertString(monitorId, 'monitorId');

    const existing = this.monitors.get(monitorId);
    if (!existing) return false;

    this.monitors.delete(monitorId);
    this.snapshots.delete(monitorId);
    this.metrics.delete(monitorId);
    this.heartbeats.delete(monitorId);

    this.#emitLifecycle('monitor.unregistered', existing);
    return true;
  }

  start() {
    this.lifecycleState = 'running';
    this.#emitLifecycle('monitoring.started', { state: this.lifecycleState });
    return this.getStatus();
  }

  stop() {
    this.lifecycleState = 'stopped';
    this.#emitLifecycle('monitoring.stopped', { state: this.lifecycleState });
    return this.getStatus();
  }

  recordHeartbeat(monitorId, payload = {}) {
    this.#assertString(monitorId, 'monitorId');
    this.#assertRegistered(monitorId);

    const heartbeat = Object.freeze({
      monitorId,
      status: payload.status || 'alive',
      latencyMs: this.#safeNumber(payload.latencyMs),
      source: payload.source || null,
      timestamp: this.#nowIso(),
      metadata: Object.freeze({ ...(payload.metadata || {}) })
    });

    this.heartbeats.set(monitorId, heartbeat);
    this.#collectMetric(monitorId, 'heartbeat', heartbeat.status === 'alive' ? 1 : 0, heartbeat);

    return heartbeat;
  }

  collectMetrics(monitorId, metricPayload = {}) {
    this.#assertString(monitorId, 'monitorId');
    this.#assertRegistered(monitorId);

    const collectedAt = this.#nowIso();
    const normalizedMetrics = {};

    for (const [key, value] of Object.entries(metricPayload)) {
      if (typeof value === 'number' && Number.isFinite(value)) {
        normalizedMetrics[key] = value;
        this.#collectMetric(monitorId, key, value, { collectedAt });
      }
    }

    const snapshot = Object.freeze({
      monitorId,
      sequence: ++this.sequence,
      collectedAt,
      lifecycleState: this.lifecycleState,
      metrics: Object.freeze(normalizedMetrics),
      health: this.#calculateHealth(normalizedMetrics),
      availability: this.#calculateAvailability(monitorId, normalizedMetrics),
      performance: this.#calculatePerformance(normalizedMetrics),
      resources: this.#calculateResources(normalizedMetrics)
    });

    this.snapshots.set(monitorId, snapshot);
    this.#evaluateThresholds(monitorId, snapshot);
    this.#sendTelemetry('monitoring.metrics.collected', snapshot);

    return snapshot;
  }

  registerThresholdPolicy(policyId, policy = {}) {
    this.#assertString(policyId, 'policyId');

    const normalized = Object.freeze({
      id: policyId,
      monitorId: policy.monitorId || '*',
      metric: policy.metric,
      operator: policy.operator || '>',
      value: this.#safeNumber(policy.value),
      severity: policy.severity || 'warning',
      enabled: policy.enabled !== false,
      cooldownMs: Number.isFinite(policy.cooldownMs) ? policy.cooldownMs : 300000,
      createdAt: this.#nowIso()
    });

    if (!normalized.metric) {
      throw new Error('Threshold policy requires a metric name.');
    }

    this.thresholdPolicies.set(policyId, normalized);
    this.#emitLifecycle('threshold.policy.registered', normalized);

    return normalized;
  }

  detectIncident(monitorId, event = {}) {
    this.#assertString(monitorId, 'monitorId');
    this.#assertRegistered(monitorId);

    const incidentId = this.#makeId('incident');

    const incident = Object.freeze({
      id: incidentId,
      monitorId,
      severity: event.severity || 'warning',
      status: 'open',
      category: event.category || 'monitoring',
      reason: event.reason || 'unspecified',
      rootCauseHint: event.rootCauseHint || this.#inferRootCause(event),
      correlatedEvents: Object.freeze(event.correlatedEvents || []),
      openedAt: this.#nowIso(),
      metadata: Object.freeze({ ...(event.metadata || {}) })
    });

    this.incidents.set(incidentId, incident);
    this.#notify('incident.detected', incident);
    this.#audit('incident.detected', incident);

    return incident;
  }

  correlateEvent(correlationKey, event = {}) {
    this.#assertString(correlationKey, 'correlationKey');

    const existing = this.eventCorrelations.get(correlationKey) || [];

    const normalizedEvent = Object.freeze({
      id: this.#makeId('event'),
      type: event.type || 'generic',
      monitorId: event.monitorId || null,
      severity: event.severity || 'info',
      timestamp: this.#nowIso(),
      payload: Object.freeze({ ...(event.payload || {}) })
    });

    const updated = Object.freeze([...existing, normalizedEvent]);
    this.eventCorrelations.set(correlationKey, updated);

    return updated;
  }

  getSnapshot(monitorId) {
    this.#assertString(monitorId, 'monitorId');
    return this.snapshots.get(monitorId) || null;
  }

  getStatus() {
    return Object.freeze({
      lifecycleState: this.lifecycleState,
      monitors: this.monitors.size,
      snapshots: this.snapshots.size,
      policies: this.thresholdPolicies.size,
      alerts: this.alerts.size,
      incidents: this.incidents.size,
      timestamp: this.#nowIso()
    });
  }

  getDashboardData() {
    const monitors = [...this.monitors.values()];
    const snapshots = [...this.snapshots.values()];
    const incidents = [...this.incidents.values()];
    const alerts = [...this.alerts.values()];

    return Object.freeze({
      status: this.getStatus(),
      health: this.#aggregateHealth(snapshots),
      availability: this.#aggregateAvailability(snapshots),
      performance: this.#aggregatePerformance(snapshots),
      resources: this.#aggregateResources(snapshots),
      monitors: Object.freeze(monitors),
      snapshots: Object.freeze(snapshots),
      openIncidents: Object.freeze(incidents.filter((incident) => incident.status === 'open')),
      activeAlerts: Object.freeze(alerts.filter((alert) => alert.status === 'active')),
      generatedAt: this.#nowIso()
    });
  }

  exportMonitoringReport() {
    const report = Object.freeze({
      title: 'Inteliora Scoring Engine Monitoring Report',
      generatedAt: this.#nowIso(),
      dashboard: this.getDashboardData(),
      metrics: Object.freeze([...this.metrics.entries()]),
      thresholdPolicies: Object.freeze([...this.thresholdPolicies.values()])
    });

    if (this.reportingEngine?.publish) {
      this.reportingEngine.publish('scoring.monitoring.report', report);
    }

    return report;
  }

  #evaluateThresholds(monitorId, snapshot) {
    for (const policy of this.thresholdPolicies.values()) {
      if (!policy.enabled) continue;
      if (policy.monitorId !== '*' && policy.monitorId !== monitorId) continue;

      const actual = snapshot.metrics[policy.metric];
      if (!Number.isFinite(actual)) continue;

      const breached = this.#compare(actual, policy.operator, policy.value);
      if (!breached) continue;

      const alertId = this.#makeId('alert');

      const alert = Object.freeze({
        id: alertId,
        monitorId,
        policyId: policy.id,
        metric: policy.metric,
        actual,
        expected: policy.value,
        operator: policy.operator,
        severity: policy.severity,
        status: 'active',
        createdAt: this.#nowIso()
      });

      this.alerts.set(alertId, alert);
      this.#notify('alert.triggered', alert);
      this.#audit('alert.triggered', alert);
    }
  }

  #collectMetric(monitorId, metric, value, context = {}) {
    const key = `${monitorId}:${metric}`;
    const existing = this.metrics.get(key) || [];

    const entry = Object.freeze({
      monitorId,
      metric,
      value,
      timestamp: this.#nowIso(),
      context: Object.freeze({ ...context })
    });

    this.metrics.set(key, Object.freeze([...existing.slice(-499), entry]));
  }

  #calculateHealth(metrics) {
    const errors = metrics.errors || metrics.errorCount || 0;
    const failures = metrics.failures || metrics.failureCount || 0;
    const timeouts = metrics.timeouts || metrics.timeoutCount || 0;

    if (errors + failures + timeouts > 0) return 'degraded';
    return 'healthy';
  }

  #calculateAvailability(monitorId, metrics) {
    const heartbeat = this.heartbeats.get(monitorId);
    const heartbeatAlive = heartbeat?.status === 'alive';

    if (metrics.availability !== undefined) return metrics.availability;
    return heartbeatAlive ? 1 : 0;
  }

  #calculatePerformance(metrics) {
    return Object.freeze({
      latencyMs: metrics.latencyMs ?? null,
      throughput: metrics.throughput ?? null,
      queueDepth: metrics.queueDepth ?? null,
      retryCount: metrics.retryCount ?? null
    });
  }

  #calculateResources(metrics) {
    return Object.freeze({
      cpuUsage: metrics.cpuUsage ?? null,
      memoryUsage: metrics.memoryUsage ?? null,
      ioUsage: metrics.ioUsage ?? null,
      networkUsage: metrics.networkUsage ?? null,
      storageUsage: metrics.storageUsage ?? null,
      cacheHitRate: metrics.cacheHitRate ?? null
    });
  }

  #aggregateHealth(snapshots) {
    if (!snapshots.length) return 'unknown';
    return snapshots.some((snapshot) => snapshot.health !== 'healthy') ? 'degraded' : 'healthy';
  }

  #aggregateAvailability(snapshots) {
    if (!snapshots.length) return null;
    return snapshots.reduce((sum, item) => sum + item.availability, 0) / snapshots.length;
  }

  #aggregatePerformance(snapshots) {
    const latencies = snapshots
      .map((snapshot) => snapshot.performance.latencyMs)
      .filter(Number.isFinite);

    return Object.freeze({
      averageLatencyMs: latencies.length
        ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length
        : null
    });
  }

  #aggregateResources(snapshots) {
    const avg = (field) => {
      const values = snapshots
        .map((snapshot) => snapshot.resources[field])
        .filter(Number.isFinite);

      return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    };

    return Object.freeze({
      cpuUsage: avg('cpuUsage'),
      memoryUsage: avg('memoryUsage'),
      ioUsage: avg('ioUsage'),
      networkUsage: avg('networkUsage'),
      storageUsage: avg('storageUsage')
    });
  }

  #compare(actual, operator, expected) {
    switch (operator) {
      case '>': return actual > expected;
      case '>=': return actual >= expected;
      case '<': return actual < expected;
      case '<=': return actual <= expected;
      case '===': return actual === expected;
      case '!==': return actual !== expected;
      default:
        throw new Error(`Unsupported threshold operator: ${operator}`);
    }
  }

  #inferRootCause(event) {
    if (event.timeout) return 'timeout';
    if (event.retryCount > 0) return 'retry-pressure';
    if (event.queueDepth > 0) return 'queue-backlog';
    if (event.cpuUsage > 0.9) return 'cpu-saturation';
    if (event.memoryUsage > 0.9) return 'memory-pressure';
    return 'requires-correlation';
  }

  #emitLifecycle(type, payload) {
    this.#sendTelemetry(type, payload);
    this.#audit(type, payload);

    if (this.logger?.info) {
      this.logger.info(type, payload);
    }
  }

  #sendTelemetry(type, payload) {
    if (this.telemetryEngine?.record) {
      this.telemetryEngine.record(type, payload);
    }

    if (this.historyEngine?.append) {
      this.historyEngine.append(type, payload);
    }
  }

  #notify(type, payload) {
    if (this.notificationEngine?.publish) {
      this.notificationEngine.publish(type, payload);
    }

    if (this.logger?.warn) {
      this.logger.warn(type, payload);
    }
  }

  #audit(type, payload) {
    if (this.auditEngine?.record) {
      this.auditEngine.record(type, payload);
    }

    if (this.governanceEngine?.recordEvent) {
      this.governanceEngine.recordEvent(type, payload);
    }
  }

  #assertRegistered(monitorId) {
    if (!this.monitors.has(monitorId)) {
      throw new Error(`Monitor not registered: ${monitorId}`);
    }
  }

  #assertString(value, name) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${name} must be a non-empty string.`);
    }
  }

  #safeNumber(value) {
    return Number.isFinite(value) ? value : null;
  }

  #makeId(prefix) {
    return `${prefix}_${Date.now()}_${++this.sequence}`;
  }

  #nowIso() {
    return this.clock().toISOString();
  }
}

export default ScoringEngineMonitoringEngine;