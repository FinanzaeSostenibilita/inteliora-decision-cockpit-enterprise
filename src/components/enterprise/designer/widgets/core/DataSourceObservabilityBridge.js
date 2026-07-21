'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - DataSourceObservabilityBridge
 *
 * Enterprise observability bridge for metrics, logs, traces, spans,
 * correlation, distributed tracing, OpenTelemetry compatibility,
 * Prometheus compatibility, Jaeger/Zipkin/OTLP export integration,
 * root cause hooks, snapshots, collectors, processors, exporters,
 * middleware and event bus orchestration.
 */

const crypto = require('crypto');
const { EventEmitter } = require('events');

const OBSERVABILITY_EVENT_TYPES = Object.freeze({
  SESSION_STARTED: 'observability.session.started',
  SESSION_ENDED: 'observability.session.ended',
  CONTEXT_CREATED: 'observability.context.created',
  SCOPE_ENTERED: 'observability.scope.entered',
  SCOPE_EXITED: 'observability.scope.exited',
  SPAN_STARTED: 'observability.span.started',
  SPAN_ENDED: 'observability.span.ended',
  METRIC_RECORDED: 'observability.metric.recorded',
  LOG_RECORDED: 'observability.log.recorded',
  TRACE_EXPORTED: 'observability.trace.exported',
  SNAPSHOT_CREATED: 'observability.snapshot.created',
  ROOT_CAUSE_HOOK_EXECUTED: 'observability.rootCause.executed',
  BOTTLENECK_DETECTED: 'observability.bottleneck.detected',
  LATENCY_ANALYZED: 'observability.latency.analyzed',
  THROUGHPUT_ANALYZED: 'observability.throughput.analyzed',
  EVENT_CORRELATED: 'observability.event.correlated'
});

const SPAN_STATUS = Object.freeze({
  OK: 'OK',
  ERROR: 'ERROR',
  UNSET: 'UNSET'
});

const DEFAULT_THRESHOLDS = Object.freeze({
  latencyWarningMs: 500,
  latencyCriticalMs: 2000,
  throughputMinimumPerSecond: 1,
  maxSpanRetention: 10000,
  maxMetricRetention: 20000,
  maxLogRetention: 20000,
  maxSnapshotRetention: 1000
});

class DataSourceObservabilityBridge {
  constructor(dependencies = {}) {
    this.telemetryBridge = dependencies.telemetryBridge || null;
    this.monitoringBridge = dependencies.monitoringBridge || null;
    this.auditBridge = dependencies.auditBridge || null;
    this.securityBridge = dependencies.securityBridge || null;
    this.governanceBridge = dependencies.governanceBridge || null;
    this.exporters = new Map();
    this.collectors = new Map();
    this.processors = new Map();
    this.plugins = new Map();
    this.middleware = [];
    this.sessions = new Map();
    this.contexts = new Map();
    this.scopes = new Map();
    this.traces = new Map();
    this.spans = new Map();
    this.metrics = [];
    this.logs = [];
    this.snapshots = [];
    this.eventBus = new EventEmitter();
    this.thresholds = Object.freeze({
      ...DEFAULT_THRESHOLDS,
      ...(dependencies.thresholds || {})
    });
  }

  startSession(input = {}) {
    const session = this.#freeze({
      id: input.id || this.#id('obs_session'),
      name: input.name || 'data-layer-observability-session',
      startedAt: this.#now(),
      endedAt: null,
      metadata: this.#clone(input.metadata || {}),
      tags: this.#clone(input.tags || {}),
      status: 'active'
    });

    this.sessions.set(session.id, session);
    this.#emit(OBSERVABILITY_EVENT_TYPES.SESSION_STARTED, session);
    return session;
  }

  endSession(sessionId, metadata = {}) {
    const existing = this.#required(this.sessions, sessionId, 'Observability session');
    const ended = this.#freeze({
      ...existing,
      endedAt: this.#now(),
      status: 'ended',
      metadata: this.#freeze({
        ...existing.metadata,
        ...this.#clone(metadata)
      })
    });

    this.sessions.set(sessionId, ended);
    this.#emit(OBSERVABILITY_EVENT_TYPES.SESSION_ENDED, ended);
    return ended;
  }

  createContext(input = {}) {
    const context = this.#freeze({
      id: input.id || this.#id('obs_context'),
      sessionId: input.sessionId || null,
      traceId: input.traceId || this.#traceId(),
      correlationId: input.correlationId || this.#id('corr'),
      requestId: input.requestId || this.#id('req'),
      executionId: input.executionId || this.#id('exec'),
      transactionId: input.transactionId || this.#id('tx'),
      pipelineId: input.pipelineId || null,
      datasourceId: input.datasourceId || null,
      queryId: input.queryId || null,
      lineageId: input.lineageId || null,
      catalogId: input.catalogId || null,
      metadataId: input.metadataId || null,
      governanceId: input.governanceId || null,
      securityId: input.securityId || null,
      auditId: input.auditId || null,
      createdAt: this.#now(),
      attributes: this.#clone(input.attributes || {})
    });

    this.contexts.set(context.id, context);
    this.#emit(OBSERVABILITY_EVENT_TYPES.CONTEXT_CREATED, context);
    return context;
  }

  enterScope(name, context, attributes = {}) {
    const scope = this.#freeze({
      id: this.#id('obs_scope'),
      name,
      context: this.#freeze(context),
      attributes: this.#clone(attributes),
      enteredAt: this.#now(),
      exitedAt: null,
      status: 'active'
    });

    this.scopes.set(scope.id, scope);
    this.#emit(OBSERVABILITY_EVENT_TYPES.SCOPE_ENTERED, scope);
    return scope;
  }

  exitScope(scopeId, attributes = {}) {
    const existing = this.#required(this.scopes, scopeId, 'Observability scope');
    const exited = this.#freeze({
      ...existing,
      exitedAt: this.#now(),
      status: 'closed',
      attributes: this.#freeze({
        ...existing.attributes,
        ...this.#clone(attributes)
      })
    });

    this.scopes.set(scopeId, exited);
    this.#emit(OBSERVABILITY_EVENT_TYPES.SCOPE_EXITED, exited);
    return exited;
  }

  startSpan(input = {}) {
    const context = input.context || this.createContext(input);
    const span = this.#freeze({
      id: input.id || this.#spanId(),
      traceId: context.traceId || input.traceId || this.#traceId(),
      parentSpanId: input.parentSpanId || null,
      name: input.name || 'data-layer-operation',
      kind: input.kind || 'internal',
      status: SPAN_STATUS.UNSET,
      startedAt: this.#now(),
      endedAt: null,
      durationMs: null,
      context: this.#freeze(context),
      attributes: this.#clone(input.attributes || {}),
      events: [],
      links: this.#clone(input.links || [])
    });

    this.spans.set(span.id, span);

    if (!this.traces.has(span.traceId)) {
      this.traces.set(span.traceId, []);
    }

    this.traces.get(span.traceId).push(span.id);
    this.#retainMap(this.spans, this.thresholds.maxSpanRetention);
    this.#emit(OBSERVABILITY_EVENT_TYPES.SPAN_STARTED, span);

    return span;
  }

  endSpan(spanId, input = {}) {
    const existing = this.#required(this.spans, spanId, 'Observability span');
    const endedAt = this.#now();
    const durationMs = endedAt - existing.startedAt;

    const span = this.#freeze({
      ...existing,
      endedAt,
      durationMs,
      status: input.status || SPAN_STATUS.OK,
      attributes: this.#freeze({
        ...existing.attributes,
        ...this.#clone(input.attributes || {})
      }),
      events: this.#freeze([
        ...existing.events,
        ...this.#clone(input.events || [])
      ])
    });

    this.spans.set(spanId, span);
    this.#emit(OBSERVABILITY_EVENT_TYPES.SPAN_ENDED, span);
    this.#analyzeLatency(span);
    return span;
  }

  addSpanEvent(spanId, name, attributes = {}) {
    const span = this.#required(this.spans, spanId, 'Observability span');
    const next = this.#freeze({
      ...span,
      events: this.#freeze([
        ...span.events,
        this.#freeze({
          id: this.#id('span_event'),
          name,
          timestamp: this.#now(),
          attributes: this.#clone(attributes)
        })
      ])
    });

    this.spans.set(spanId, next);
    return next;
  }

  recordMetric(name, value, input = {}) {
    const metric = this.#freeze({
      id: this.#id('metric'),
      name,
      value,
      unit: input.unit || null,
      type: input.type || 'gauge',
      timestamp: this.#now(),
      context: input.context ? this.#freeze(input.context) : null,
      labels: this.#clone(input.labels || {}),
      attributes: this.#clone(input.attributes || {})
    });

    this.metrics.push(metric);
    this.#retainArray(this.metrics, this.thresholds.maxMetricRetention);
    this.#emit(OBSERVABILITY_EVENT_TYPES.METRIC_RECORDED, metric);
    this.#forwardTelemetry(metric);
    return metric;
  }

  recordLog(level, message, input = {}) {
    const log = this.#freeze({
      id: this.#id('log'),
      level,
      message,
      timestamp: this.#now(),
      context: input.context ? this.#freeze(input.context) : null,
      attributes: this.#clone(input.attributes || {}),
      error: input.error ? this.#normalizeError(input.error) : null
    });

    this.logs.push(log);
    this.#retainArray(this.logs, this.thresholds.maxLogRetention);
    this.#emit(OBSERVABILITY_EVENT_TYPES.LOG_RECORDED, log);
    return log;
  }

  aggregateMetrics(filter = {}) {
    const selected = this.metrics.filter(metric => this.#matches(metric, filter));
    const grouped = new Map();

    for (const metric of selected) {
      const key = metric.name;
      const current = grouped.get(key) || {
        name: key,
        count: 0,
        sum: 0,
        min: Number.POSITIVE_INFINITY,
        max: Number.NEGATIVE_INFINITY,
        average: 0
      };

      current.count += 1;
      current.sum += Number(metric.value) || 0;
      current.min = Math.min(current.min, Number(metric.value) || 0);
      current.max = Math.max(current.max, Number(metric.value) || 0);
      current.average = current.sum / current.count;
      grouped.set(key, current);
    }

    return this.#freeze(Array.from(grouped.values()));
  }

  aggregateLogs(filter = {}) {
    const selected = this.logs.filter(log => this.#matches(log, filter));
    return this.#freeze({
      count: selected.length,
      byLevel: selected.reduce((acc, log) => {
        acc[log.level] = (acc[log.level] || 0) + 1;
        return acc;
      }, {}),
      logs: selected
    });
  }

  getTrace(traceId) {
    const spanIds = this.traces.get(traceId) || [];
    return this.#freeze(spanIds.map(id => this.spans.get(id)).filter(Boolean));
  }

  propagateTraceContext(context = {}) {
    return this.#freeze({
      traceparent: `00-${context.traceId || this.#traceId()}-${this.#spanId()}-01`,
      tracestate: context.tracestate || '',
      correlationId: context.correlationId || this.#id('corr'),
      requestId: context.requestId || this.#id('req'),
      executionId: context.executionId || this.#id('exec'),
      transactionId: context.transactionId || this.#id('tx')
    });
  }

  createSnapshot(input = {}) {
    const snapshot = this.#freeze({
      id: this.#id('obs_snapshot'),
      timestamp: this.#now(),
      sessionId: input.sessionId || null,
      metrics: this.aggregateMetrics(input.metricFilter || {}),
      logs: this.aggregateLogs(input.logFilter || {}),
      traces: this.#clone(Array.from(this.traces.keys())),
      activeSessions: Array.from(this.sessions.values()).filter(s => s.status === 'active').length,
      activeScopes: Array.from(this.scopes.values()).filter(s => s.status === 'active').length,
      attributes: this.#clone(input.attributes || {})
    });

    this.snapshots.push(snapshot);
    this.#retainArray(this.snapshots, this.thresholds.maxSnapshotRetention);
    this.#emit(OBSERVABILITY_EVENT_TYPES.SNAPSHOT_CREATED, snapshot);
    return snapshot;
  }

  registerCollector(name, collector) {
    this.#assertFunction(collector.collect, `Collector "${name}" must expose collect()`);
    this.collectors.set(name, collector);
    return this;
  }

  registerProcessor(name, processor) {
    this.#assertFunction(processor.process, `Processor "${name}" must expose process()`);
    this.processors.set(name, processor);
    return this;
  }

  registerExporter(name, exporter) {
    this.#assertFunction(exporter.export, `Exporter "${name}" must expose export()`);
    this.exporters.set(name, exporter);
    return this;
  }

  registerPlugin(name, plugin) {
    if (plugin.install) {
      this.#assertFunction(plugin.install, `Plugin "${name}" install must be a function`);
      plugin.install(this);
    }

    this.plugins.set(name, plugin);
    return this;
  }

  use(middleware) {
    this.#assertFunction(middleware, 'Observability middleware must be a function');
    this.middleware.push(middleware);
    return this;
  }

  async collect(input = {}) {
    const collected = [];

    for (const [name, collector] of this.collectors.entries()) {
      const payload = await collector.collect(input);
      collected.push(this.#freeze({ collector: name, payload }));
    }

    return this.#freeze(collected);
  }

  async process(payload, input = {}) {
    let current = payload;

    for (const [, processor] of this.processors.entries()) {
      current = await processor.process(current, input);
    }

    for (const middleware of this.middleware) {
      current = await middleware(current, input);
    }

    return this.#freeze(current);
  }

  async export(format, payload, input = {}) {
    const exporter = this.exporters.get(format);
    if (!exporter) {
      throw new Error(`Observability exporter not registered: ${format}`);
    }

    const result = await exporter.export(payload, input);
    this.#emit(OBSERVABILITY_EVENT_TYPES.TRACE_EXPORTED, {
      format,
      timestamp: this.#now(),
      result
    });

    return result;
  }

  toOpenTelemetrySpan(spanId) {
    const span = this.#required(this.spans, spanId, 'Observability span');

    return this.#freeze({
      traceId: span.traceId,
      spanId: span.id,
      parentSpanId: span.parentSpanId,
      name: span.name,
      kind: span.kind,
      startTimeUnixNano: BigInt(span.startedAt) * 1000000n,
      endTimeUnixNano: span.endedAt ? BigInt(span.endedAt) * 1000000n : null,
      status: { code: span.status },
      attributes: this.#clone(span.attributes),
      events: this.#clone(span.events),
      links: this.#clone(span.links)
    });
  }

  toPrometheusMetrics(filter = {}) {
    return this.aggregateMetrics(filter)
      .map(metric => {
        const safeName = metric.name.replace(/[^a-zA-Z0-9_:]/g, '_');
        return [
          `# TYPE ${safeName} gauge`,
          `${safeName}_count ${metric.count}`,
          `${safeName}_sum ${metric.sum}`,
          `${safeName}_avg ${metric.average}`,
          `${safeName}_min ${metric.min}`,
          `${safeName}_max ${metric.max}`
        ].join('\n');
      })
      .join('\n');
  }

  analyzeThroughput(filter = {}) {
    const selected = this.metrics.filter(metric => this.#matches(metric, filter));
    const timestamps = selected.map(m => m.timestamp).sort((a, b) => a - b);

    const result = this.#freeze({
      count: selected.length,
      perSecond: timestamps.length < 2
        ? selected.length
        : selected.length / Math.max(1, (timestamps[timestamps.length - 1] - timestamps[0]) / 1000),
      analyzedAt: this.#now()
    });

    this.#emit(OBSERVABILITY_EVENT_TYPES.THROUGHPUT_ANALYZED, result);
    return result;
  }

  correlateEvents(filter = {}) {
    const events = [
      ...this.metrics.map(item => ({ type: 'metric', item })),
      ...this.logs.map(item => ({ type: 'log', item })),
      ...Array.from(this.spans.values()).map(item => ({ type: 'span', item }))
    ].filter(event => this.#matches(event.item, filter));

    const correlation = this.#freeze({
      id: this.#id('event_correlation'),
      timestamp: this.#now(),
      count: events.length,
      events
    });

    this.#emit(OBSERVABILITY_EVENT_TYPES.EVENT_CORRELATED, correlation);
    return correlation;
  }

  runRootCauseHooks(input = {}) {
    const failedSpans = Array.from(this.spans.values()).filter(span => span.status === SPAN_STATUS.ERROR);
    const errorLogs = this.logs.filter(log => log.level === 'error' || log.level === 'fatal');

    const result = this.#freeze({
      id: this.#id('root_cause'),
      timestamp: this.#now(),
      failedSpans,
      errorLogs,
      correlatedEvents: this.correlateEvents(input.filter || {}),
      probableCauses: this.#deriveProbableCauses(failedSpans, errorLogs)
    });

    this.#emit(OBSERVABILITY_EVENT_TYPES.ROOT_CAUSE_HOOK_EXECUTED, result);
    return result;
  }

  createExecutionReplayHook(context, options = {}) {
    return this.#freeze({
      id: this.#id('replay_hook'),
      createdAt: this.#now(),
      context: this.#freeze(context),
      replayableTrace: context.traceId ? this.getTrace(context.traceId) : [],
      options: this.#clone(options)
    });
  }

  on(eventType, handler) {
    this.#assertFunction(handler, 'Observability event handler must be a function');
    this.eventBus.on(eventType, handler);
    return this;
  }

  off(eventType, handler) {
    this.eventBus.off(eventType, handler);
    return this;
  }

  #analyzeLatency(span) {
    if (!span.durationMs) return;

    const severity = span.durationMs >= this.thresholds.latencyCriticalMs
      ? 'critical'
      : span.durationMs >= this.thresholds.latencyWarningMs
        ? 'warning'
        : 'normal';

    const analysis = this.#freeze({
      id: this.#id('latency_analysis'),
      spanId: span.id,
      traceId: span.traceId,
      durationMs: span.durationMs,
      severity,
      timestamp: this.#now()
    });

    this.#emit(OBSERVABILITY_EVENT_TYPES.LATENCY_ANALYZED, analysis);

    if (severity !== 'normal') {
      this.#emit(OBSERVABILITY_EVENT_TYPES.BOTTLENECK_DETECTED, analysis);
      this.recordMetric('data_layer_observability_latency_bottleneck', span.durationMs, {
        labels: { severity, spanName: span.name },
        context: span.context
      });
    }
  }

  #deriveProbableCauses(failedSpans, errorLogs) {
    return this.#freeze([
      ...failedSpans.map(span => ({
        type: 'failed-span',
        traceId: span.traceId,
        spanId: span.id,
        name: span.name,
        attributes: span.attributes
      })),
      ...errorLogs.map(log => ({
        type: 'error-log',
        logId: log.id,
        message: log.message,
        error: log.error,
        context: log.context
      }))
    ]);
  }

  #forwardTelemetry(metric) {
    if (this.telemetryBridge && typeof this.telemetryBridge.record === 'function') {
      this.telemetryBridge.record(metric);
    }

    if (this.monitoringBridge && typeof this.monitoringBridge.ingestMetric === 'function') {
      this.monitoringBridge.ingestMetric(metric);
    }
  }

  #emit(type, payload) {
    const event = this.#freeze({
      id: this.#id('obs_event'),
      type,
      timestamp: this.#now(),
      payload
    });

    this.eventBus.emit(type, event);
    this.eventBus.emit('*', event);

    if (this.auditBridge && typeof this.auditBridge.record === 'function') {
      this.auditBridge.record(event);
    }
  }

  #matches(item, filter) {
    if (!filter || Object.keys(filter).length === 0) return true;

    return Object.entries(filter).every(([key, value]) => {
      if (key === 'from') return item.timestamp >= value || item.startedAt >= value;
      if (key === 'to') return item.timestamp <= value || item.startedAt <= value;
      if (key === 'name') return item.name === value;
      if (key === 'level') return item.level === value;
      if (key === 'traceId') return item.traceId === value || item.context?.traceId === value;
      if (key === 'correlationId') return item.context?.correlationId === value;
      return item[key] === value;
    });
  }

  #required(map, id, label) {
    const value = map.get(id);
    if (!value) {
      throw new Error(`${label} not found: ${id}`);
    }
    return value;
  }

  #normalizeError(error) {
    return this.#freeze({
      name: error.name || 'Error',
      message: error.message || String(error),
      stack: error.stack || null,
      code: error.code || null
    });
  }

  #retainArray(array, limit) {
    while (array.length > limit) {
      array.shift();
    }
  }

  #retainMap(map, limit) {
    while (map.size > limit) {
      const firstKey = map.keys().next().value;
      map.delete(firstKey);
    }
  }

  #assertFunction(value, message) {
    if (typeof value !== 'function') {
      throw new TypeError(message);
    }
  }

  #id(prefix) {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  #traceId() {
    return crypto.randomBytes(16).toString('hex');
  }

  #spanId() {
    return crypto.randomBytes(8).toString('hex');
  }

  #now() {
    return Date.now();
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #freeze(value) {
    if (value && typeof value === 'object') {
      Object.freeze(value);
      for (const nested of Object.values(value)) {
        if (nested && typeof nested === 'object' && !Object.isFrozen(nested)) {
          this.#freeze(nested);
        }
      }
    }
    return value;
  }
}

module.exports = {
  DataSourceObservabilityBridge,
  OBSERVABILITY_EVENT_TYPES,
  SPAN_STATUS
};