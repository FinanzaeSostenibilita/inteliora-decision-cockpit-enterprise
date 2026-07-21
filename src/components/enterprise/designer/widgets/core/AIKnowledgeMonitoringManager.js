/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeMonitoringManager.js
 *
 * Enterprise manager dedicated exclusively to centralized Knowledge Monitoring.
 * No AI inference, no retrieval, no embeddings, no RAG, no provider execution.
 */

export default class AIKnowledgeMonitoringManager {
  constructor({
    tenantId = "default",
    executionContext = {},
    decisionContext = {},
    policies = {},
    hooks = {},
    clock = () => new Date(),
    eventBus = null
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });
    this.clock = clock;
    this.eventBus = eventBus;

    this.registry = new Map();
    this.sessions = new Map();
    this.snapshots = new Map();
    this.events = [];
    this.alerts = [];

    this.policies = Object.freeze({ ...policies });
    this.hooks = Object.freeze({
      governance: hooks.governance || null,
      compliance: hooks.compliance || null,
      security: hooks.security || null,
      privacy: hooks.privacy || null
    });

    this.version = 1;
  }

  registerMonitoringTarget(targetId, definition = {}) {
    this.#assertId(targetId, "targetId");

    const now = this.#now();

    const target = Object.freeze({
      id: targetId,
      tenantId: this.tenantId,
      domain: definition.domain || "knowledge",
      category: definition.category || "general",
      classification: definition.classification || "internal",
      taxonomy: definition.taxonomy || [],
      level: definition.level || "standard",
      scope: definition.scope || {},
      source: definition.source || null,
      component: definition.component || null,
      service: definition.service || null,
      resource: definition.resource || null,
      metrics: definition.metrics || {},
      thresholds: definition.thresholds || {},
      baselines: definition.baselines || {},
      sampling: definition.sampling || {},
      status: "registered",
      version: 1,
      createdAt: now,
      updatedAt: now,
      metadata: Object.freeze({ ...(definition.metadata || {}) })
    });

    this.#runHooks("register", target);
    this.registry.set(targetId, target);
    this.#emit("monitoring.target.registered", target);

    return target;
  }

  updateMonitoringTarget(targetId, patch = {}) {
    const current = this.#getTarget(targetId);
    const updated = Object.freeze({
      ...current,
      ...patch,
      id: current.id,
      tenantId: current.tenantId,
      version: current.version + 1,
      updatedAt: this.#now(),
      metadata: Object.freeze({
        ...current.metadata,
        ...(patch.metadata || {})
      })
    });

    this.#runHooks("update", updated);
    this.registry.set(targetId, updated);
    this.#emit("monitoring.target.updated", updated);

    return updated;
  }

  startSession(sessionId, context = {}) {
    this.#assertId(sessionId, "sessionId");

    const session = Object.freeze({
      id: sessionId,
      tenantId: this.tenantId,
      status: "active",
      startedAt: this.#now(),
      endedAt: null,
      context: Object.freeze({
        executionContext: this.executionContext,
        decisionContext: this.decisionContext,
        ...context
      }),
      counters: {},
      gauges: {},
      timers: {},
      histograms: {},
      events: []
    });

    this.sessions.set(sessionId, session);
    this.#emit("monitoring.session.started", session);

    return session;
  }

  endSession(sessionId) {
    const session = this.#getSession(sessionId);

    const ended = Object.freeze({
      ...session,
      status: "closed",
      endedAt: this.#now()
    });

    this.sessions.set(sessionId, ended);
    this.#emit("monitoring.session.closed", ended);

    return ended;
  }

  recordCounter(targetId, name, value = 1, metadata = {}) {
    return this.#recordMetric(targetId, "counter", name, value, metadata);
  }

  recordGauge(targetId, name, value, metadata = {}) {
    return this.#recordMetric(targetId, "gauge", name, value, metadata);
  }

  recordTimer(targetId, name, milliseconds, metadata = {}) {
    return this.#recordMetric(targetId, "timer", name, milliseconds, metadata);
  }

  recordHistogram(targetId, name, value, metadata = {}) {
    return this.#recordMetric(targetId, "histogram", name, value, metadata);
  }

  recordEvent(targetId, eventType, payload = {}) {
    const target = this.#getTarget(targetId);

    const event = Object.freeze({
      id: this.#id("evt"),
      tenantId: this.tenantId,
      targetId,
      eventType,
      timestamp: this.#now(),
      payload: Object.freeze({ ...payload }),
      correlation: payload.correlation || null,
      metadata: Object.freeze({
        domain: target.domain,
        category: target.category,
        classification: target.classification
      })
    });

    this.events.push(event);
    this.#emit("monitoring.event.recorded", event);

    return event;
  }

  evaluateThresholds(targetId, metricName, value) {
    const target = this.#getTarget(targetId);
    const threshold = target.thresholds?.[metricName];

    if (!threshold) {
      return Object.freeze({ breached: false, targetId, metricName, value });
    }

    const breached =
      (threshold.min !== undefined && value < threshold.min) ||
      (threshold.max !== undefined && value > threshold.max);

    const result = Object.freeze({
      breached,
      targetId,
      metricName,
      value,
      threshold,
      timestamp: this.#now()
    });

    if (breached) {
      const alert = Object.freeze({
        id: this.#id("alr"),
        tenantId: this.tenantId,
        targetId,
        metricName,
        value,
        threshold,
        severity: threshold.severity || "warning",
        status: "open",
        createdAt: this.#now(),
        metadata: Object.freeze({
          domain: target.domain,
          category: target.category,
          classification: target.classification
        })
      });

      this.alerts.push(alert);
      this.#emit("monitoring.alert.created", alert);
    }

    return result;
  }

  getHealth(targetId) {
    const target = this.#getTarget(targetId);

    return Object.freeze({
      targetId,
      tenantId: this.tenantId,
      status: target.status,
      availability: target.metadata.availability || "unknown",
      performance: target.metadata.performance || "unknown",
      capacity: target.metadata.capacity || "unknown",
      load: target.metadata.load || "unknown",
      updatedAt: target.updatedAt
    });
  }

  createSnapshot(snapshotId = this.#id("snp")) {
    const snapshot = Object.freeze({
      id: snapshotId,
      tenantId: this.tenantId,
      version: this.version,
      createdAt: this.#now(),
      registry: Array.from(this.registry.values()),
      sessions: Array.from(this.sessions.values()),
      events: [...this.events],
      alerts: [...this.alerts]
    });

    this.snapshots.set(snapshotId, snapshot);
    this.#emit("monitoring.snapshot.created", snapshot);

    return snapshot;
  }

  restoreSnapshot(snapshotId) {
    const snapshot = this.snapshots.get(snapshotId);
    if (!snapshot) {
      throw new Error(`Monitoring snapshot not found: ${snapshotId}`);
    }

    this.registry = new Map(snapshot.registry.map(item => [item.id, Object.freeze(item)]));
    this.sessions = new Map(snapshot.sessions.map(item => [item.id, Object.freeze(item)]));
    this.events = [...snapshot.events];
    this.alerts = [...snapshot.alerts];
    this.version += 1;

    this.#emit("monitoring.snapshot.restored", snapshot);

    return snapshot;
  }

  search(query = {}) {
    return Array.from(this.registry.values()).filter(target => {
      return Object.entries(query).every(([key, value]) => target[key] === value);
    });
  }

  queryMetrics({ targetId = null, type = null, name = null } = {}) {
    const targets = targetId ? [this.#getTarget(targetId)] : Array.from(this.registry.values());

    return targets.map(target => ({
      targetId: target.id,
      metrics: Object.entries(target.metrics || {})
        .filter(([metricName, metric]) => {
          return (!name || metricName === name) && (!type || metric.type === type);
        })
        .reduce((acc, [metricName, metric]) => {
          acc[metricName] = metric;
          return acc;
        }, {})
    }));
  }

  exportState() {
    return JSON.stringify({
      tenantId: this.tenantId,
      version: this.version,
      registry: Array.from(this.registry.values()),
      sessions: Array.from(this.sessions.values()),
      snapshots: Array.from(this.snapshots.values()),
      events: this.events,
      alerts: this.alerts
    });
  }

  importState(serializedState) {
    const state = JSON.parse(serializedState);

    if (state.tenantId !== this.tenantId) {
      throw new Error("Monitoring state tenant mismatch");
    }

    this.version = state.version || this.version;
    this.registry = new Map((state.registry || []).map(item => [item.id, Object.freeze(item)]));
    this.sessions = new Map((state.sessions || []).map(item => [item.id, Object.freeze(item)]));
    this.snapshots = new Map((state.snapshots || []).map(item => [item.id, Object.freeze(item)]));
    this.events = state.events || [];
    this.alerts = state.alerts || [];

    this.#emit("monitoring.state.imported", {
      tenantId: this.tenantId,
      version: this.version
    });

    return this.getStatistics();
  }

  getStatistics() {
    return Object.freeze({
      tenantId: this.tenantId,
      version: this.version,
      targets: this.registry.size,
      sessions: this.sessions.size,
      events: this.events.length,
      alerts: this.alerts.length,
      openAlerts: this.alerts.filter(alert => alert.status === "open").length,
      snapshots: this.snapshots.size,
      generatedAt: this.#now()
    });
  }

  getSDK() {
    return Object.freeze({
      registerTarget: this.registerMonitoringTarget.bind(this),
      updateTarget: this.updateMonitoringTarget.bind(this),
      startSession: this.startSession.bind(this),
      endSession: this.endSession.bind(this),
      counter: this.recordCounter.bind(this),
      gauge: this.recordGauge.bind(this),
      timer: this.recordTimer.bind(this),
      histogram: this.recordHistogram.bind(this),
      event: this.recordEvent.bind(this),
      health: this.getHealth.bind(this),
      statistics: this.getStatistics.bind(this),
      search: this.search.bind(this)
    });
  }

  #recordMetric(targetId, type, name, value, metadata) {
    const target = this.#getTarget(targetId);

    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new Error(`Invalid monitoring metric value for ${name}`);
    }

    const metric = Object.freeze({
      type,
      name,
      value,
      timestamp: this.#now(),
      metadata: Object.freeze({ ...metadata })
    });

    const updatedMetrics = {
      ...(target.metrics || {}),
      [name]: metric
    };

    this.updateMonitoringTarget(targetId, { metrics: updatedMetrics });
    this.evaluateThresholds(targetId, name, value);
    this.#emit("monitoring.metric.recorded", { targetId, metric });

    return metric;
  }

  #getTarget(targetId) {
    const target = this.registry.get(targetId);
    if (!target) {
      throw new Error(`Monitoring target not found: ${targetId}`);
    }
    return target;
  }

  #getSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Monitoring session not found: ${sessionId}`);
    }
    return session;
  }

  #assertId(value, fieldName) {
    if (!value || typeof value !== "string") {
      throw new Error(`${fieldName} must be a non-empty string`);
    }
  }

  #runHooks(action, payload) {
    Object.values(this.hooks).forEach(hook => {
      if (typeof hook === "function") {
        hook({ action, payload, tenantId: this.tenantId });
      }
    });
  }

  #emit(type, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(type, payload);
    }
  }

  #now() {
    return this.clock().toISOString();
  }

  #id(prefix) {
    return `${prefix}_${this.tenantId}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}