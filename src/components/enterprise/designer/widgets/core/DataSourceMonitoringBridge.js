// src/components/enterprise/data/core/DataSourceMonitoringBridge.js

export default class DataSourceMonitoringBridge {
  constructor({
    telemetryBridge = null,
    queryEngine = null,
    pipelineEngine = null,
    executionGraphEngine = null,
    dependencyGraphEngine = null,
    lineageEngine = null,
    metadataEngine = null,
    catalogEngine = null,
    statisticsEngine = null,
    qualityEngine = null,
    governanceBridge = null,
    securityBridge = null,
    auditBridge = null,
    eventBus = null,
    clock = () => new Date(),
    logger = console,
    collectors = [],
    exporters = [],
    plugins = [],
    alertPolicies = [],
    alertRouter = null,
    incidentIntegrator = null,
    anomalyDetector = null,
    thresholds = {},
    sla = {},
    slo = {},
  } = {}) {
    this.telemetryBridge = telemetryBridge;
    this.queryEngine = queryEngine;
    this.pipelineEngine = pipelineEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.lineageEngine = lineageEngine;
    this.metadataEngine = metadataEngine;
    this.catalogEngine = catalogEngine;
    this.statisticsEngine = statisticsEngine;
    this.qualityEngine = qualityEngine;
    this.governanceBridge = governanceBridge;
    this.securityBridge = securityBridge;
    this.auditBridge = auditBridge;
    this.eventBus = eventBus;
    this.clock = clock;
    this.logger = logger;

    this.collectors = new Map();
    this.exporters = new Map();
    this.plugins = new Map();
    this.sessions = new Map();
    this.snapshots = new Map();
    this.alertPolicies = new Map();

    this.alertRouter = alertRouter;
    this.incidentIntegrator = incidentIntegrator;
    this.anomalyDetector = anomalyDetector;

    this.thresholds = Object.freeze({ ...thresholds });
    this.sla = Object.freeze({ ...sla });
    this.slo = Object.freeze({ ...slo });

    collectors.forEach((collector) => this.registerCollector(collector));
    exporters.forEach((exporter) => this.registerExporter(exporter));
    plugins.forEach((plugin) => this.registerPlugin(plugin));
    alertPolicies.forEach((policy) => this.registerAlertPolicy(policy));
  }

  createMonitoringSession({
    datasourceId,
    scope = 'datasource',
    context = {},
    checks = ['liveness', 'readiness', 'health'],
    metadata = {},
  }) {
    this.#assertDatasourceId(datasourceId);

    const sessionId = this.#createId('mon');
    const now = this.#now();

    const session = Object.freeze({
      id: sessionId,
      datasourceId,
      scope,
      context: Object.freeze({ ...context }),
      checks: Object.freeze([...checks]),
      metadata: Object.freeze({ ...metadata }),
      status: 'active',
      startedAt: now,
      endedAt: null,
      lastHeartbeatAt: null,
    });

    this.sessions.set(sessionId, session);
    this.#emit('datasource.monitoring.session.started', session);
    this.#audit('MONITORING_SESSION_STARTED', session);

    return session;
  }

  stopMonitoringSession(sessionId, reason = 'completed') {
    const session = this.#getSession(sessionId);
    const stopped = Object.freeze({
      ...session,
      status: 'stopped',
      endedAt: this.#now(),
      reason,
    });

    this.sessions.set(sessionId, stopped);
    this.#emit('datasource.monitoring.session.stopped', stopped);
    this.#audit('MONITORING_SESSION_STOPPED', stopped);

    return stopped;
  }

  recordHeartbeat(sessionId, payload = {}) {
    const session = this.#getSession(sessionId);
    const heartbeat = Object.freeze({
      sessionId,
      datasourceId: session.datasourceId,
      timestamp: this.#now(),
      payload: Object.freeze({ ...payload }),
    });

    const updated = Object.freeze({
      ...session,
      lastHeartbeatAt: heartbeat.timestamp,
    });

    this.sessions.set(sessionId, updated);
    this.#emit('datasource.monitoring.heartbeat', heartbeat);
    this.#telemetry('datasource.heartbeat', heartbeat);

    return heartbeat;
  }

  async runHealthChecks(sessionId, options = {}) {
    const session = this.#getSession(sessionId);
    const startedAt = this.#now();

    const results = await Promise.all(
      session.checks.map((check) => this.#runCheck(check, session, options))
    );

    const status = this.#resolveHealthStatus(results);
    const snapshot = Object.freeze({
      id: this.#createId('snap'),
      sessionId,
      datasourceId: session.datasourceId,
      scope: session.scope,
      status,
      checks: Object.freeze(results),
      metrics: Object.freeze(await this.collectMetrics(session, options)),
      startedAt,
      completedAt: this.#now(),
    });

    this.snapshots.set(snapshot.id, snapshot);
    await this.#evaluateAlerts(snapshot);
    await this.#detectAnomalies(snapshot);
    await this.#exportSnapshot(snapshot);

    this.#emit('datasource.monitoring.snapshot.created', snapshot);
    this.#telemetry('datasource.monitoring.snapshot', snapshot);

    return snapshot;
  }

  async collectMetrics(session, options = {}) {
    const metricEntries = [];

    for (const collector of this.collectors.values()) {
      if (collector.supports && !collector.supports(session, options)) continue;

      const collected = await collector.collect({
        session,
        context: session.context,
        options: Object.freeze({ ...options }),
      });

      metricEntries.push({
        collector: collector.name,
        metrics: collected || {},
      });
    }

    return Object.freeze({
      timestamp: this.#now(),
      datasource: await this.#collectDatasourceMetrics(session),
      pipeline: await this.#safeCollect(this.pipelineEngine, 'collectMonitoringMetrics', session),
      execution: await this.#safeCollect(this.executionGraphEngine, 'collectMonitoringMetrics', session),
      query: await this.#safeCollect(this.queryEngine, 'collectMonitoringMetrics', session),
      metadata: await this.#safeCollect(this.metadataEngine, 'collectMonitoringMetrics', session),
      catalog: await this.#safeCollect(this.catalogEngine, 'collectMonitoringMetrics', session),
      dependency: await this.#safeCollect(this.dependencyGraphEngine, 'collectMonitoringMetrics', session),
      lineage: await this.#safeCollect(this.lineageEngine, 'collectMonitoringMetrics', session),
      governance: await this.#safeCollect(this.governanceBridge, 'collectMonitoringMetrics', session),
      security: await this.#safeCollect(this.securityBridge, 'collectMonitoringMetrics', session),
      audit: await this.#safeCollect(this.auditBridge, 'collectMonitoringMetrics', session),
      statistics: await this.#safeCollect(this.statisticsEngine, 'collectMonitoringMetrics', session),
      quality: await this.#safeCollect(this.qualityEngine, 'collectMonitoringMetrics', session),
      custom: Object.freeze(metricEntries),
    });
  }

  registerCollector(collector) {
    this.#assertNamedExtension(collector, 'collector');
    if (typeof collector.collect !== 'function') {
      throw new TypeError('Monitoring collector must expose collect().');
    }
    this.collectors.set(collector.name, Object.freeze(collector));
    return this;
  }

  registerExporter(exporter) {
    this.#assertNamedExtension(exporter, 'exporter');
    if (typeof exporter.export !== 'function') {
      throw new TypeError('Monitoring exporter must expose export().');
    }
    this.exporters.set(exporter.name, Object.freeze(exporter));
    return this;
  }

  registerPlugin(plugin) {
    this.#assertNamedExtension(plugin, 'plugin');
    this.plugins.set(plugin.name, Object.freeze(plugin));
    return this;
  }

  registerAlertPolicy(policy) {
    this.#assertNamedExtension(policy, 'alertPolicy');
    if (typeof policy.evaluate !== 'function') {
      throw new TypeError('Alert policy must expose evaluate().');
    }
    this.alertPolicies.set(policy.name, Object.freeze(policy));
    return this;
  }

  getSession(sessionId) {
    return this.#getSession(sessionId);
  }

  getSnapshot(snapshotId) {
    const snapshot = this.snapshots.get(snapshotId);
    if (!snapshot) throw new Error(`Monitoring snapshot not found: ${snapshotId}`);
    return snapshot;
  }

  listSessions() {
    return Object.freeze([...this.sessions.values()]);
  }

  listSnapshots() {
    return Object.freeze([...this.snapshots.values()]);
  }

  async #runCheck(check, session, options) {
    const startedAt = this.#now();

    try {
      const result = await this.#dispatchCheck(check, session, options);

      return Object.freeze({
        check,
        status: result?.status || 'healthy',
        details: Object.freeze(result?.details || {}),
        startedAt,
        completedAt: this.#now(),
      });
    } catch (error) {
      this.#logError(error);

      return Object.freeze({
        check,
        status: 'unhealthy',
        details: Object.freeze({
          message: error.message,
          name: error.name,
        }),
        startedAt,
        completedAt: this.#now(),
      });
    }
  }

  async #dispatchCheck(check, session, options) {
    const payload = Object.freeze({ session, options: Object.freeze({ ...options }) });

    const handlers = {
      liveness: () => this.#safeBooleanCheck(this.queryEngine, 'checkLiveness', payload),
      readiness: () => this.#safeBooleanCheck(this.pipelineEngine, 'checkReadiness', payload),
      startup: () => this.#safeBooleanCheck(this.executionGraphEngine, 'checkStartup', payload),
      shutdown: () => this.#safeBooleanCheck(this.executionGraphEngine, 'checkShutdown', payload),
      health: () => this.#aggregateHealth(payload),
      availability: () => this.#safeBooleanCheck(this.catalogEngine, 'checkAvailability', payload),
      dependency: () => this.#safeBooleanCheck(this.dependencyGraphEngine, 'checkHealth', payload),
      lineage: () => this.#safeBooleanCheck(this.lineageEngine, 'checkHealth', payload),
      governance: () => this.#safeBooleanCheck(this.governanceBridge, 'checkHealth', payload),
      security: () => this.#safeBooleanCheck(this.securityBridge, 'checkHealth', payload),
      audit: () => this.#safeBooleanCheck(this.auditBridge, 'checkHealth', payload),
    };

    if (handlers[check]) return handlers[check]();

    const plugin = this.plugins.get(check);
    if (plugin?.check) return plugin.check(payload);

    return { status: 'unknown', details: { reason: `No handler registered for check: ${check}` } };
  }

  async #aggregateHealth(payload) {
    const checks = await Promise.all([
      this.#safeBooleanCheck(this.queryEngine, 'checkHealth', payload),
      this.#safeBooleanCheck(this.pipelineEngine, 'checkHealth', payload),
      this.#safeBooleanCheck(this.metadataEngine, 'checkHealth', payload),
      this.#safeBooleanCheck(this.catalogEngine, 'checkHealth', payload),
      this.#safeBooleanCheck(this.statisticsEngine, 'checkHealth', payload),
      this.#safeBooleanCheck(this.qualityEngine, 'checkHealth', payload),
    ]);

    return {
      status: this.#resolveHealthStatus(checks),
      details: { components: checks },
    };
  }

  async #safeBooleanCheck(component, method, payload) {
    if (!component || typeof component[method] !== 'function') {
      return { status: 'unknown', details: { component: 'unavailable', method } };
    }

    const response = await component[method](payload);

    if (typeof response === 'boolean') {
      return { status: response ? 'healthy' : 'unhealthy', details: {} };
    }

    return response || { status: 'unknown', details: {} };
  }

  async #safeCollect(component, method, session) {
    if (!component || typeof component[method] !== 'function') return Object.freeze({});
    return Object.freeze((await component[method](session)) || {});
  }

  async #collectDatasourceMetrics(session) {
    return Object.freeze({
      datasourceId: session.datasourceId,
      heartbeatAgeMs: session.lastHeartbeatAt
        ? new Date(this.#now()).getTime() - new Date(session.lastHeartbeatAt).getTime()
        : null,
      uptimeMs: new Date(this.#now()).getTime() - new Date(session.startedAt).getTime(),
      scope: session.scope,
      status: session.status,
    });
  }

  #resolveHealthStatus(results) {
    const statuses = results.map((r) => r.status);

    if (statuses.includes('unhealthy')) return 'unhealthy';
    if (statuses.includes('degraded')) return 'degraded';
    if (statuses.every((status) => status === 'healthy')) return 'healthy';

    return 'unknown';
  }

  async #evaluateAlerts(snapshot) {
    for (const policy of this.alertPolicies.values()) {
      const alert = await policy.evaluate(snapshot, {
        thresholds: this.thresholds,
        sla: this.sla,
        slo: this.slo,
      });

      if (!alert) continue;

      const enrichedAlert = Object.freeze({
        id: this.#createId('alert'),
        policy: policy.name,
        datasourceId: snapshot.datasourceId,
        snapshotId: snapshot.id,
        severity: alert.severity || 'warning',
        message: alert.message || 'Monitoring alert triggered',
        details: Object.freeze(alert.details || {}),
        timestamp: this.#now(),
      });

      this.#emit('datasource.monitoring.alert.triggered', enrichedAlert);
      this.#telemetry('datasource.monitoring.alert', enrichedAlert);

      if (this.alertRouter?.route) await this.alertRouter.route(enrichedAlert);
      if (this.incidentIntegrator?.createIncident) {
        await this.incidentIntegrator.createIncident(enrichedAlert);
      }
    }
  }

  async #detectAnomalies(snapshot) {
    if (!this.anomalyDetector?.detect) return null;

    const anomaly = await this.anomalyDetector.detect(snapshot);
    if (!anomaly) return null;

    const event = Object.freeze({
      id: this.#createId('anom'),
      datasourceId: snapshot.datasourceId,
      snapshotId: snapshot.id,
      anomaly: Object.freeze(anomaly),
      timestamp: this.#now(),
    });

    this.#emit('datasource.monitoring.anomaly.detected', event);
    this.#telemetry('datasource.monitoring.anomaly', event);

    return event;
  }

  async #exportSnapshot(snapshot) {
    for (const exporter of this.exporters.values()) {
      await exporter.export(snapshot, {
        prometheus: this.#toPrometheus(snapshot),
        openTelemetry: this.#toOpenTelemetry(snapshot),
      });
    }
  }

  #toPrometheus(snapshot) {
    return Object.freeze({
      datasource_health_status: this.#statusToNumber(snapshot.status),
      datasource_uptime_ms: snapshot.metrics.datasource.uptimeMs,
      datasource_heartbeat_age_ms: snapshot.metrics.datasource.heartbeatAgeMs,
      labels: Object.freeze({
        datasourceId: snapshot.datasourceId,
        scope: snapshot.scope,
        sessionId: snapshot.sessionId,
      }),
    });
  }

  #toOpenTelemetry(snapshot) {
    return Object.freeze({
      resource: Object.freeze({
        'service.name': 'inteliora-decision-cockpit',
        'datasource.id': snapshot.datasourceId,
        'datasource.scope': snapshot.scope,
      }),
      metrics: snapshot.metrics,
      events: snapshot.checks,
      timestamp: snapshot.completedAt,
    });
  }

  #statusToNumber(status) {
    const map = {
      healthy: 1,
      degraded: 0.5,
      unhealthy: 0,
      unknown: -1,
    };

    return map[status] ?? -1;
  }

  #getSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Monitoring session not found: ${sessionId}`);
    return session;
  }

  #assertDatasourceId(datasourceId) {
    if (!datasourceId || typeof datasourceId !== 'string') {
      throw new TypeError('datasourceId must be a non-empty string.');
    }
  }

  #assertNamedExtension(extension, type) {
    if (!extension || typeof extension.name !== 'string' || !extension.name.trim()) {
      throw new TypeError(`Monitoring ${type} must expose a non-empty name.`);
    }
  }

  #createId(prefix) {
    return `${prefix}_${crypto.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }
  }

  #telemetry(eventName, payload) {
    if (this.telemetryBridge?.record) {
      this.telemetryBridge.record(eventName, payload);
    }
  }

  #audit(action, payload) {
    if (this.auditBridge?.record) {
      this.auditBridge.record({
        action,
        entity: 'DataSourceMonitoringBridge',
        payload,
        timestamp: this.#now(),
      });
    }
  }

  #logError(error) {
    if (this.logger?.error) {
      this.logger.error('[DataSourceMonitoringBridge]', error);
    }
  }
}