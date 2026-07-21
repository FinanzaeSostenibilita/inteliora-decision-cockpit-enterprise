'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - DataSourceTelemetryBridge
 *
 * Enterprise bridge between Data Layer and Telemetry / Observability infrastructure.
 */

class DataSourceTelemetryBridge {
  constructor({
    eventBus = null,
    logger = console,
    clock = () => Date.now(),
    idGenerator = null,
    exporters = [],
    collectors = [],
    plugins = [],
    auditBridge = null,
    governanceBridge = null,
    securityBridge = null,
    defaultServiceName = 'inteliora-data-layer',
    defaultEnvironment = 'enterprise'
  } = {}) {
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || DataSourceTelemetryBridge.defaultIdGenerator;
    this.auditBridge = auditBridge;
    this.governanceBridge = governanceBridge;
    this.securityBridge = securityBridge;
    this.defaultServiceName = defaultServiceName;
    this.defaultEnvironment = defaultEnvironment;

    this.sessions = new Map();
    this.traces = new Map();
    this.spans = new Map();
    this.metrics = new Map();
    this.exporters = new Map();
    this.collectors = new Map();
    this.plugins = new Map();

    exporters.forEach((exporter) => this.registerExporter(exporter));
    collectors.forEach((collector) => this.registerCollector(collector));
    plugins.forEach((plugin) => this.registerPlugin(plugin));
  }

  static defaultIdGenerator(prefix = 'telemetry') {
    const random = Math.random().toString(36).slice(2, 12);
    const time = Date.now().toString(36);
    return `${prefix}_${time}_${random}`;
  }

  createSession({
    source = 'data-layer',
    actor = null,
    tenantId = null,
    correlationId = null,
    metadata = {},
    tags = {}
  } = {}) {
    const now = this.clock();

    const session = Object.freeze({
      id: this.idGenerator('telemetry_session'),
      source,
      actor,
      tenantId,
      correlationId: correlationId || this.idGenerator('correlation'),
      createdAt: now,
      updatedAt: now,
      status: 'active',
      metadata: Object.freeze({ ...metadata }),
      tags: Object.freeze({ ...tags })
    });

    this.sessions.set(session.id, session);
    this.emit('telemetry.session.created', session);
    return session;
  }

  closeSession(sessionId, status = 'closed', details = {}) {
    const session = this.requireSession(sessionId);

    const closedSession = Object.freeze({
      ...session,
      status,
      updatedAt: this.clock(),
      closedAt: this.clock(),
      closeDetails: Object.freeze({ ...details })
    });

    this.sessions.set(sessionId, closedSession);
    this.emit('telemetry.session.closed', closedSession);
    return closedSession;
  }

  createContext({
    sessionId = null,
    correlationId = null,
    traceId = null,
    parentSpanId = null,
    scope = 'data',
    component = null,
    operation = null,
    tenantId = null,
    actor = null,
    attributes = {},
    baggage = {}
  } = {}) {
    const session = sessionId ? this.requireSession(sessionId) : null;

    return Object.freeze({
      sessionId,
      correlationId: correlationId || session?.correlationId || this.idGenerator('correlation'),
      traceId,
      parentSpanId,
      scope,
      component,
      operation,
      tenantId: tenantId || session?.tenantId || null,
      actor: actor || session?.actor || null,
      serviceName: this.defaultServiceName,
      environment: this.defaultEnvironment,
      attributes: Object.freeze({ ...attributes }),
      baggage: Object.freeze({ ...baggage }),
      createdAt: this.clock()
    });
  }

  startTrace({
    context = null,
    name,
    component = 'data-layer',
    operation = null,
    attributes = {}
  }) {
    this.assertString(name, 'trace name');

    const trace = Object.freeze({
      id: context?.traceId || this.idGenerator('trace'),
      name,
      component,
      operation,
      status: 'active',
      correlationId: context?.correlationId || this.idGenerator('correlation'),
      sessionId: context?.sessionId || null,
      tenantId: context?.tenantId || null,
      actor: context?.actor || null,
      startedAt: this.clock(),
      endedAt: null,
      durationMs: null,
      attributes: Object.freeze({
        ...(context?.attributes || {}),
        ...attributes
      })
    });

    this.traces.set(trace.id, trace);
    this.emit('telemetry.trace.started', trace);
    return trace;
  }

  endTrace(traceId, status = 'success', attributes = {}) {
    const trace = this.requireTrace(traceId);
    const endedAt = this.clock();

    const completedTrace = Object.freeze({
      ...trace,
      status,
      endedAt,
      durationMs: Math.max(0, endedAt - trace.startedAt),
      attributes: Object.freeze({
        ...trace.attributes,
        ...attributes
      })
    });

    this.traces.set(traceId, completedTrace);
    this.recordMetric('trace.duration.ms', completedTrace.durationMs, {
      traceId,
      component: trace.component,
      operation: trace.operation,
      status
    });

    this.emit('telemetry.trace.ended', completedTrace);
    this.forwardToAudit('telemetry.trace.ended', completedTrace);
    return completedTrace;
  }

  startSpan({
    traceId,
    parentSpanId = null,
    name,
    component = 'data-layer',
    operation = null,
    kind = 'internal',
    attributes = {}
  }) {
    this.requireTrace(traceId);
    this.assertString(name, 'span name');

    const span = Object.freeze({
      id: this.idGenerator('span'),
      traceId,
      parentSpanId,
      name,
      component,
      operation,
      kind,
      status: 'active',
      startedAt: this.clock(),
      endedAt: null,
      durationMs: null,
      attributes: Object.freeze({ ...attributes }),
      events: Object.freeze([])
    });

    this.spans.set(span.id, span);
    this.emit('telemetry.span.started', span);
    return span;
  }

  addSpanEvent(spanId, eventName, payload = {}) {
    const span = this.requireSpan(spanId);
    this.assertString(eventName, 'span event name');

    const event = Object.freeze({
      id: this.idGenerator('span_event'),
      name: eventName,
      timestamp: this.clock(),
      payload: Object.freeze({ ...payload })
    });

    const updatedSpan = Object.freeze({
      ...span,
      events: Object.freeze([...span.events, event])
    });

    this.spans.set(spanId, updatedSpan);
    this.emit('telemetry.span.event', { spanId, event });
    return event;
  }

  endSpan(spanId, status = 'success', attributes = {}) {
    const span = this.requireSpan(spanId);
    const endedAt = this.clock();

    const completedSpan = Object.freeze({
      ...span,
      status,
      endedAt,
      durationMs: Math.max(0, endedAt - span.startedAt),
      attributes: Object.freeze({
        ...span.attributes,
        ...attributes
      })
    });

    this.spans.set(spanId, completedSpan);
    this.recordMetric('span.duration.ms', completedSpan.durationMs, {
      traceId: span.traceId,
      spanId,
      component: span.component,
      operation: span.operation,
      status
    });

    this.emit('telemetry.span.ended', completedSpan);
    return completedSpan;
  }

  recordMetric(name, value, dimensions = {}, options = {}) {
    this.assertString(name, 'metric name');

    if (typeof value !== 'number' || Number.isNaN(value)) {
      throw new TypeError('Metric value must be a valid number.');
    }

    const metric = Object.freeze({
      id: this.idGenerator('metric'),
      name,
      value,
      unit: options.unit || null,
      type: options.type || 'gauge',
      timestamp: this.clock(),
      dimensions: Object.freeze({ ...dimensions }),
      attributes: Object.freeze({ ...(options.attributes || {}) })
    });

    const bucket = this.metrics.get(name) || [];
    bucket.push(metric);
    this.metrics.set(name, bucket);

    this.emit('telemetry.metric.recorded', metric);
    return metric;
  }

  recordLatency(operation, durationMs, dimensions = {}) {
    return this.recordMetric('latency.ms', durationMs, {
      operation,
      ...dimensions
    }, {
      unit: 'ms',
      type: 'histogram'
    });
  }

  recordThroughput(operation, count = 1, dimensions = {}) {
    return this.recordMetric('throughput.count', count, {
      operation,
      ...dimensions
    }, {
      unit: 'count',
      type: 'counter'
    });
  }

  recordResourceUtilization({
    memoryBytes = null,
    cpuPercent = null,
    component = 'data-layer',
    operation = null,
    dimensions = {}
  } = {}) {
    const recorded = [];

    if (typeof memoryBytes === 'number') {
      recorded.push(this.recordMetric('resource.memory.bytes', memoryBytes, {
        component,
        operation,
        ...dimensions
      }, {
        unit: 'bytes',
        type: 'gauge'
      }));
    }

    if (typeof cpuPercent === 'number') {
      recorded.push(this.recordMetric('resource.cpu.percent', cpuPercent, {
        component,
        operation,
        ...dimensions
      }, {
        unit: 'percent',
        type: 'gauge'
      }));
    }

    return Object.freeze(recorded);
  }

  recordPipelineTelemetry(pipelineId, payload = {}) {
    return this.recordDomainTelemetry('pipeline', pipelineId, payload);
  }

  recordExecutionTelemetry(executionId, payload = {}) {
    return this.recordDomainTelemetry('execution', executionId, payload);
  }

  recordQueryTelemetry(queryId, payload = {}) {
    return this.recordDomainTelemetry('query', queryId, payload);
  }

  recordCatalogTelemetry(catalogId, payload = {}) {
    return this.recordDomainTelemetry('catalog', catalogId, payload);
  }

  recordMetadataTelemetry(metadataId, payload = {}) {
    return this.recordDomainTelemetry('metadata', metadataId, payload);
  }

  recordLineageTelemetry(lineageId, payload = {}) {
    return this.recordDomainTelemetry('lineage', lineageId, payload);
  }

  recordDependencyTelemetry(dependencyId, payload = {}) {
    return this.recordDomainTelemetry('dependency', dependencyId, payload);
  }

  recordGovernanceTelemetry(governanceId, payload = {}) {
    const event = this.recordDomainTelemetry('governance', governanceId, payload);
    this.forwardToGovernance(event);
    return event;
  }

  recordSecurityTelemetry(securityId, payload = {}) {
    const event = this.recordDomainTelemetry('security', securityId, payload);
    this.forwardToSecurity(event);
    return event;
  }

  recordAuditTelemetry(auditId, payload = {}) {
    const event = this.recordDomainTelemetry('audit', auditId, payload);
    this.forwardToAudit('telemetry.audit.event', event);
    return event;
  }

  recordDomainTelemetry(domain, entityId, payload = {}) {
    this.assertString(domain, 'telemetry domain');
    this.assertString(entityId, 'telemetry entity id');

    const event = Object.freeze({
      id: this.idGenerator(`${domain}_telemetry`),
      domain,
      entityId,
      timestamp: this.clock(),
      correlationId: payload.correlationId || null,
      traceId: payload.traceId || null,
      spanId: payload.spanId || null,
      metrics: Object.freeze({ ...(payload.metrics || {}) }),
      attributes: Object.freeze({ ...(payload.attributes || {}) }),
      status: payload.status || 'recorded'
    });

    this.emit(`telemetry.${domain}.recorded`, event);
    return event;
  }

  aggregateMetrics(name, reducer = 'summary') {
    const bucket = this.metrics.get(name) || [];
    const values = bucket.map((metric) => metric.value);

    if (values.length === 0) {
      return Object.freeze({
        name,
        count: 0,
        min: null,
        max: null,
        sum: 0,
        avg: null
      });
    }

    const sum = values.reduce((acc, value) => acc + value, 0);

    const summary = Object.freeze({
      name,
      count: values.length,
      min: Math.min(...values),
      max: Math.max(...values),
      sum,
      avg: sum / values.length,
      latest: values[values.length - 1],
      reducer
    });

    this.emit('telemetry.metrics.aggregated', summary);
    return summary;
  }

  exportMetrics(exporterName = null) {
    const payload = Object.freeze({
      exportedAt: this.clock(),
      serviceName: this.defaultServiceName,
      environment: this.defaultEnvironment,
      metrics: Object.freeze(
        Array.from(this.metrics.values()).flat()
      ),
      traces: Object.freeze(Array.from(this.traces.values())),
      spans: Object.freeze(Array.from(this.spans.values()))
    });

    const exporters = exporterName
      ? [this.requireExporter(exporterName)]
      : Array.from(this.exporters.values());

    return Object.freeze(
      exporters.map((exporter) => exporter.export(payload))
    );
  }

  toOpenTelemetryTrace(traceId) {
    const trace = this.requireTrace(traceId);
    const spans = Array.from(this.spans.values()).filter((span) => span.traceId === traceId);

    return Object.freeze({
      resource: Object.freeze({
        serviceName: this.defaultServiceName,
        environment: this.defaultEnvironment
      }),
      traceId: trace.id,
      name: trace.name,
      status: trace.status,
      attributes: trace.attributes,
      spans: Object.freeze(
        spans.map((span) => Object.freeze({
          traceId: span.traceId,
          spanId: span.id,
          parentSpanId: span.parentSpanId,
          name: span.name,
          kind: span.kind,
          startTimeUnixNano: span.startedAt * 1_000_000,
          endTimeUnixNano: span.endedAt ? span.endedAt * 1_000_000 : null,
          attributes: span.attributes,
          events: span.events
        }))
      )
    });
  }

  registerExporter(exporter) {
    if (!exporter || typeof exporter.name !== 'string' || typeof exporter.export !== 'function') {
      throw new TypeError('Exporter must expose name and export(payload).');
    }

    this.exporters.set(exporter.name, exporter);
    this.emit('telemetry.exporter.registered', { name: exporter.name });
    return exporter;
  }

  registerCollector(collector) {
    if (!collector || typeof collector.name !== 'string' || typeof collector.collect !== 'function') {
      throw new TypeError('Collector must expose name and collect(context).');
    }

    this.collectors.set(collector.name, collector);
    this.emit('telemetry.collector.registered', { name: collector.name });
    return collector;
  }

  registerPlugin(plugin) {
    if (!plugin || typeof plugin.name !== 'string') {
      throw new TypeError('Plugin must expose name.');
    }

    if (typeof plugin.initialize === 'function') {
      plugin.initialize(this);
    }

    this.plugins.set(plugin.name, plugin);
    this.emit('telemetry.plugin.registered', { name: plugin.name });
    return plugin;
  }

  collect(name, context = {}) {
    const collector = this.requireCollector(name);
    const result = collector.collect(Object.freeze({ ...context }));
    this.emit('telemetry.collector.executed', { name, result });
    return result;
  }

  emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, payload);
    }

    for (const plugin of this.plugins.values()) {
      if (typeof plugin.onTelemetryEvent === 'function') {
        plugin.onTelemetryEvent(eventName, payload);
      }
    }
  }

  forwardToAudit(eventName, payload) {
    if (this.auditBridge && typeof this.auditBridge.record === 'function') {
      this.auditBridge.record(eventName, payload);
    }
  }

  forwardToGovernance(payload) {
    if (this.governanceBridge && typeof this.governanceBridge.recordTelemetry === 'function') {
      this.governanceBridge.recordTelemetry(payload);
    }
  }

  forwardToSecurity(payload) {
    if (this.securityBridge && typeof this.securityBridge.recordTelemetry === 'function') {
      this.securityBridge.recordTelemetry(payload);
    }
  }

  requireSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Telemetry session not found: ${sessionId}`);
    return session;
  }

  requireTrace(traceId) {
    const trace = this.traces.get(traceId);
    if (!trace) throw new Error(`Telemetry trace not found: ${traceId}`);
    return trace;
  }

  requireSpan(spanId) {
    const span = this.spans.get(spanId);
    if (!span) throw new Error(`Telemetry span not found: ${spanId}`);
    return span;
  }

  requireExporter(name) {
    const exporter = this.exporters.get(name);
    if (!exporter) throw new Error(`Telemetry exporter not found: ${name}`);
    return exporter;
  }

  requireCollector(name) {
    const collector = this.collectors.get(name);
    if (!collector) throw new Error(`Telemetry collector not found: ${name}`);
    return collector;
  }

  assertString(value, label) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new TypeError(`${label} must be a non-empty string.`);
    }
  }
}

module.exports = DataSourceTelemetryBridge;