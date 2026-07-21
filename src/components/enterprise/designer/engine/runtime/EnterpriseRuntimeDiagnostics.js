/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine — EnterpriseRuntimeDiagnostics.js
 *
 * Enterprise-grade runtime diagnostics engine.
 */

const DEFAULT_DIAGNOSTICS_CONFIG = Object.freeze({
  enabled: true,
  sessionLimit: 50,
  snapshotLimit: 200,
  traceLimit: 5000,
  correlationWindowMs: 30000,
  latencyWarningMs: 100,
  latencyCriticalMs: 500,
  queueWarningDepth: 100,
  queueCriticalDepth: 1000,
  memoryWarningRatio: 0.75,
  memoryCriticalRatio: 0.9,
  cpuWarningRatio: 0.7,
  cpuCriticalRatio: 0.9,
  bottleneckThresholdMs: 250,
  deadlockTimeoutMs: 10000,
  raceDetectionWindowMs: 100,
  exportVersion: "2.0.0",
});

const DIAGNOSTIC_SEVERITY = Object.freeze({
  INFO: "info",
  WARNING: "warning",
  ERROR: "error",
  CRITICAL: "critical",
});

const DIAGNOSTIC_STATUS = Object.freeze({
  IDLE: "idle",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
  SHUTDOWN: "shutdown",
});

const DIAGNOSTIC_TYPES = Object.freeze({
  RUNTIME: "runtime",
  STATE: "state",
  WORKER: "worker",
  SCHEDULER: "scheduler",
  CONTAINER: "container",
  SCOPE: "scope",
  LIFECYCLE: "lifecycle",
  EVENTS: "events",
  DEPENDENCIES: "dependencies",
  MEMORY: "memory",
  CPU: "cpu",
  RESOURCE: "resource",
  QUEUE: "queue",
  LATENCY: "latency",
  THROUGHPUT: "throughput",
  BOTTLENECK: "bottleneck",
  DEADLOCK: "deadlock",
  RACE: "race",
  HEALTH: "health",
  CONFIGURATION: "configuration",
  CORRELATION: "correlation",
  TRACE: "trace",
  PERSISTENCE: "persistence",
});

class EnterpriseRuntimeDiagnostics {
  constructor(options = {}) {
    this.config = {
      ...DEFAULT_DIAGNOSTICS_CONFIG,
      ...(options.config || {}),
    };

    this.runtime = options.runtime || null;
    this.container = options.container || null;
    this.scope = options.scope || null;
    this.lifecycle = options.lifecycle || null;
    this.scheduler = options.scheduler || null;
    this.monitor = options.monitor || null;
    this.events = options.events || null;
    this.metrics = options.metrics || null;
    this.persistence = options.persistence || null;
    this.logger = options.logger || console;
    this.audit = options.audit || null;
    this.serviceDiscovery = options.serviceDiscovery || null;

    this.status = DIAGNOSTIC_STATUS.IDLE;
    this.sessions = new Map();
    this.snapshots = [];
    this.traces = [];
    this.findings = [];
    this.recommendations = [];
    this.correlationIndex = new Map();
    this.resourceLocks = new Map();
    this.stateAccessLog = new Map();
    this.shutdownRequested = false;

    this.startedAt = null;
    this.stoppedAt = null;
  }

  start() {
    if (!this.config.enabled) return this;

    this.status = DIAGNOSTIC_STATUS.RUNNING;
    this.startedAt = this.#now();

    this.#subscribeToRuntimeEvents();
    this.#log("info", "Runtime diagnostics started");

    return this;
  }

  shutdown() {
    this.shutdownRequested = true;
    this.status = DIAGNOSTIC_STATUS.SHUTDOWN;
    this.stoppedAt = this.#now();

    for (const session of this.sessions.values()) {
      if (session.status === DIAGNOSTIC_STATUS.RUNNING) {
        session.status = DIAGNOSTIC_STATUS.COMPLETED;
        session.completedAt = this.stoppedAt;
      }
    }

    this.#log("info", "Runtime diagnostics shutdown completed");
    return this;
  }

  createSession(name = "runtime-diagnostics", metadata = {}) {
    const id = this.#id("diag-session");

    const session = {
      id,
      name,
      status: DIAGNOSTIC_STATUS.RUNNING,
      startedAt: this.#now(),
      completedAt: null,
      metadata: this.#safeClone(metadata),
      findings: [],
      snapshots: [],
      traces: [],
      correlations: [],
      recommendations: [],
    };

    this.sessions.set(id, session);
    this.#enforceSessionLimit();

    this.#audit("diagnostics.session.created", { id, name, metadata });
    return session;
  }

  completeSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    session.status = DIAGNOSTIC_STATUS.COMPLETED;
    session.completedAt = this.#now();

    this.#audit("diagnostics.session.completed", { sessionId });
    return session;
  }

  runFullDiagnostics(metadata = {}) {
    const session = this.createSession("full-runtime-diagnostics", metadata);

    try {
      const snapshot = this.captureSnapshot(session.id);

      const results = [
        this.inspectRuntime(session.id),
        this.inspectState(session.id),
        this.inspectWorkers(session.id),
        this.inspectScheduler(session.id),
        this.inspectContainer(session.id),
        this.inspectScopes(session.id),
        this.inspectLifecycle(session.id),
        this.inspectEventBus(session.id),
        this.inspectDependencies(session.id),
        this.inspectMemory(session.id),
        this.inspectCpu(session.id),
        this.inspectResources(session.id),
        this.inspectQueues(session.id),
        this.inspectLatency(session.id),
        this.inspectThroughput(session.id),
        this.detectBottlenecks(session.id),
        this.detectDeadlocks(session.id),
        this.detectRaceConditions(session.id),
        this.inspectHealth(session.id),
        this.validateRuntime(session.id),
        this.inspectConfiguration(session.id),
      ];

      const correlations = this.correlate(session.id);
      const rootCause = this.analyzeRootCause(session.id);
      const recommendations = this.generateRecommendations(session.id);

      session.summary = {
        snapshotId: snapshot.id,
        findingCount: session.findings.length,
        criticalCount: session.findings.filter(f => f.severity === DIAGNOSTIC_SEVERITY.CRITICAL).length,
        errorCount: session.findings.filter(f => f.severity === DIAGNOSTIC_SEVERITY.ERROR).length,
        warningCount: session.findings.filter(f => f.severity === DIAGNOSTIC_SEVERITY.WARNING).length,
        results,
        correlations,
        rootCause,
        recommendations,
      };

      return this.completeSession(session.id);
    } catch (error) {
      session.status = DIAGNOSTIC_STATUS.FAILED;
      session.completedAt = this.#now();
      this.#finding(session.id, DIAGNOSTIC_TYPES.RUNTIME, DIAGNOSTIC_SEVERITY.CRITICAL, "Diagnostics execution failed", {
        error: this.#errorPayload(error),
      });
      this.#log("error", "Runtime diagnostics failed", error);
      return session;
    }
  }

  captureSnapshot(sessionId = null) {
    const snapshot = {
      id: this.#id("diag-snapshot"),
      sessionId,
      timestamp: this.#now(),
      runtime: this.#safeCall(() => this.runtime?.getState?.()),
      lifecycle: this.#safeCall(() => this.lifecycle?.getState?.()),
      scheduler: this.#safeCall(() => this.scheduler?.getDiagnostics?.()),
      monitor: this.#safeCall(() => this.monitor?.getHealth?.()),
      metrics: this.#safeCall(() => this.metrics?.getSnapshot?.()),
      container: this.#safeCall(() => this.container?.getDiagnostics?.()),
      scope: this.#safeCall(() => this.scope?.getDiagnostics?.()),
      events: this.#safeCall(() => this.events?.getDiagnostics?.()),
      memory: this.#memoryInfo(),
      cpu: this.#cpuInfo(),
      resources: this.#resourceInfo(),
    };

    this.snapshots.push(snapshot);
    this.#trimArray(this.snapshots, this.config.snapshotLimit);

    const session = this.#session(sessionId);
    if (session) session.snapshots.push(snapshot);

    this.#persist("diagnostics.snapshot", snapshot);
    return snapshot;
  }

  inspectRuntime(sessionId = null) {
    const runtimeState = this.#safeCall(() => this.runtime?.getState?.()) || {};
    const initialized = Boolean(runtimeState.initialized ?? runtimeState.isInitialized ?? this.runtime);

    if (!initialized) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.RUNTIME, DIAGNOSTIC_SEVERITY.WARNING, "Runtime appears not initialized", runtimeState);
    }

    return { type: DIAGNOSTIC_TYPES.RUNTIME, initialized, state: runtimeState };
  }

  inspectState(sessionId = null) {
    const state = this.#safeCall(() => this.runtime?.getState?.()) || {};
    const frozen = Object.isFrozen(state);

    if (state && typeof state === "object" && Object.keys(state).length === 0) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.STATE, DIAGNOSTIC_SEVERITY.INFO, "Runtime state is empty", {});
    }

    return { type: DIAGNOSTIC_TYPES.STATE, frozen, keys: Object.keys(state || {}) };
  }

  inspectWorkers(sessionId = null) {
    const diagnostics = this.#safeCall(() => this.runtime?.workerPool?.getDiagnostics?.())
      || this.#safeCall(() => this.container?.resolve?.("EnterpriseRuntimeWorkerPool")?.getDiagnostics?.())
      || {};

    const active = diagnostics.activeWorkers || diagnostics.active || 0;
    const queued = diagnostics.queuedTasks || diagnostics.queueDepth || 0;

    if (queued > this.config.queueCriticalDepth) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.WORKER, DIAGNOSTIC_SEVERITY.CRITICAL, "Worker queue depth critical", diagnostics);
    } else if (queued > this.config.queueWarningDepth) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.WORKER, DIAGNOSTIC_SEVERITY.WARNING, "Worker queue depth elevated", diagnostics);
    }

    return { type: DIAGNOSTIC_TYPES.WORKER, active, queued, diagnostics };
  }

  inspectScheduler(sessionId = null) {
    const diagnostics = this.#safeCall(() => this.scheduler?.getDiagnostics?.()) || {};
    const queueDepth = diagnostics.queueDepth || diagnostics.pendingTasks || 0;

    if (queueDepth > this.config.queueCriticalDepth) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.SCHEDULER, DIAGNOSTIC_SEVERITY.CRITICAL, "Scheduler queue depth critical", diagnostics);
    }

    return { type: DIAGNOSTIC_TYPES.SCHEDULER, queueDepth, diagnostics };
  }

  inspectContainer(sessionId = null) {
    const diagnostics = this.#safeCall(() => this.container?.getDiagnostics?.()) || {};
    const graph = diagnostics.dependencyGraph || this.#safeCall(() => this.container?.getDependencyGraph?.());

    const cycles = this.detectCircularDependencies(graph);
    if (cycles.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.CONTAINER, DIAGNOSTIC_SEVERITY.ERROR, "Circular dependencies detected", { cycles });
    }

    return { type: DIAGNOSTIC_TYPES.CONTAINER, diagnostics, cycles };
  }

  inspectScopes(sessionId = null) {
    const diagnostics = this.#safeCall(() => this.scope?.getDiagnostics?.()) || {};
    const leaked = diagnostics.leakedScopes || diagnostics.orphanScopes || [];

    if (leaked.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.SCOPE, DIAGNOSTIC_SEVERITY.WARNING, "Potential leaked runtime scopes detected", { leaked });
    }

    return { type: DIAGNOSTIC_TYPES.SCOPE, diagnostics, leaked };
  }

  inspectLifecycle(sessionId = null) {
    const state = this.#safeCall(() => this.lifecycle?.getState?.()) || {};
    const phase = state.phase || state.status || "unknown";

    if (["failed", "error"].includes(String(phase).toLowerCase())) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.LIFECYCLE, DIAGNOSTIC_SEVERITY.ERROR, "Lifecycle is in failed state", state);
    }

    return { type: DIAGNOSTIC_TYPES.LIFECYCLE, phase, state };
  }

  inspectEventBus(sessionId = null) {
    const diagnostics = this.#safeCall(() => this.events?.getDiagnostics?.()) || {};
    const listenerCount = diagnostics.listenerCount || diagnostics.subscriberCount || 0;
    const failedEvents = diagnostics.failedEvents || 0;

    if (failedEvents > 0) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.EVENTS, DIAGNOSTIC_SEVERITY.WARNING, "Event bus has failed events", diagnostics);
    }

    return { type: DIAGNOSTIC_TYPES.EVENTS, listenerCount, failedEvents, diagnostics };
  }

  inspectDependencies(sessionId = null) {
    const graph = this.#safeCall(() => this.container?.getDependencyGraph?.()) || {};
    const cycles = this.detectCircularDependencies(graph);

    if (cycles.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.DEPENDENCIES, DIAGNOSTIC_SEVERITY.ERROR, "Dependency graph contains cycles", { cycles });
    }

    return { type: DIAGNOSTIC_TYPES.DEPENDENCIES, graph, cycles };
  }

  detectCircularDependencies(graph = {}) {
    const adjacency = this.#normalizeGraph(graph);
    const visited = new Set();
    const stack = new Set();
    const path = [];
    const cycles = [];

    const visit = node => {
      if (stack.has(node)) {
        const start = path.indexOf(node);
        cycles.push(path.slice(start).concat(node));
        return;
      }

      if (visited.has(node)) return;

      visited.add(node);
      stack.add(node);
      path.push(node);

      for (const next of adjacency.get(node) || []) visit(next);

      stack.delete(node);
      path.pop();
    };

    for (const node of adjacency.keys()) visit(node);
    return cycles;
  }

  inspectMemory(sessionId = null) {
    const memory = this.#memoryInfo();
    if (memory.ratio >= this.config.memoryCriticalRatio) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.MEMORY, DIAGNOSTIC_SEVERITY.CRITICAL, "Memory usage critical", memory);
    } else if (memory.ratio >= this.config.memoryWarningRatio) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.MEMORY, DIAGNOSTIC_SEVERITY.WARNING, "Memory usage elevated", memory);
    }
    return { type: DIAGNOSTIC_TYPES.MEMORY, memory };
  }

  inspectCpu(sessionId = null) {
    const cpu = this.#cpuInfo();
    if (cpu.ratio >= this.config.cpuCriticalRatio) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.CPU, DIAGNOSTIC_SEVERITY.CRITICAL, "CPU usage critical", cpu);
    } else if (cpu.ratio >= this.config.cpuWarningRatio) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.CPU, DIAGNOSTIC_SEVERITY.WARNING, "CPU usage elevated", cpu);
    }
    return { type: DIAGNOSTIC_TYPES.CPU, cpu };
  }

  inspectResources(sessionId = null) {
    const resources = this.#resourceInfo();

    if (resources.openHandles > 1000) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.RESOURCE, DIAGNOSTIC_SEVERITY.WARNING, "High number of open runtime handles", resources);
    }

    return { type: DIAGNOSTIC_TYPES.RESOURCE, resources };
  }

  inspectQueues(sessionId = null) {
    const queues = {
      scheduler: this.#safeCall(() => this.scheduler?.getQueueDepth?.()) || 0,
      events: this.#safeCall(() => this.events?.getQueueDepth?.()) || 0,
      workers: this.#safeCall(() => this.runtime?.workerPool?.getQueueDepth?.()) || 0,
    };

    for (const [name, depth] of Object.entries(queues)) {
      if (depth >= this.config.queueCriticalDepth) {
        this.#finding(sessionId, DIAGNOSTIC_TYPES.QUEUE, DIAGNOSTIC_SEVERITY.CRITICAL, `${name} queue depth critical`, { name, depth });
      } else if (depth >= this.config.queueWarningDepth) {
        this.#finding(sessionId, DIAGNOSTIC_TYPES.QUEUE, DIAGNOSTIC_SEVERITY.WARNING, `${name} queue depth elevated`, { name, depth });
      }
    }

    return { type: DIAGNOSTIC_TYPES.QUEUE, queues };
  }

  inspectLatency(sessionId = null) {
    const metrics = this.#safeCall(() => this.metrics?.getSnapshot?.()) || {};
    const latency = metrics.latency || metrics.timing || {};

    for (const [name, value] of Object.entries(latency)) {
      const ms = typeof value === "number" ? value : value?.avg || value?.p95 || 0;
      if (ms >= this.config.latencyCriticalMs) {
        this.#finding(sessionId, DIAGNOSTIC_TYPES.LATENCY, DIAGNOSTIC_SEVERITY.CRITICAL, `${name} latency critical`, { name, ms });
      } else if (ms >= this.config.latencyWarningMs) {
        this.#finding(sessionId, DIAGNOSTIC_TYPES.LATENCY, DIAGNOSTIC_SEVERITY.WARNING, `${name} latency elevated`, { name, ms });
      }
    }

    return { type: DIAGNOSTIC_TYPES.LATENCY, latency };
  }

  inspectThroughput(sessionId = null) {
    const metrics = this.#safeCall(() => this.metrics?.getSnapshot?.()) || {};
    const throughput = metrics.throughput || metrics.rates || {};

    return { type: DIAGNOSTIC_TYPES.THROUGHPUT, throughput };
  }

  detectBottlenecks(sessionId = null) {
    const snapshot = this.#safeCall(() => this.metrics?.getSnapshot?.()) || {};
    const timings = snapshot.latency || snapshot.timing || {};
    const bottlenecks = [];

    for (const [name, value] of Object.entries(timings)) {
      const ms = typeof value === "number" ? value : value?.p95 || value?.avg || 0;
      if (ms >= this.config.bottleneckThresholdMs) bottlenecks.push({ name, ms });
    }

    if (bottlenecks.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.BOTTLENECK, DIAGNOSTIC_SEVERITY.WARNING, "Runtime bottlenecks detected", { bottlenecks });
    }

    return { type: DIAGNOSTIC_TYPES.BOTTLENECK, bottlenecks };
  }

  detectDeadlocks(sessionId = null) {
    const now = this.#now();
    const deadlocks = [];

    for (const [resource, lock] of this.resourceLocks.entries()) {
      if (lock.acquiredAt && now - lock.acquiredAt >= this.config.deadlockTimeoutMs) {
        deadlocks.push({ resource, ...lock, ageMs: now - lock.acquiredAt });
      }
    }

    if (deadlocks.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.DEADLOCK, DIAGNOSTIC_SEVERITY.CRITICAL, "Potential deadlock detected", { deadlocks });
    }

    return { type: DIAGNOSTIC_TYPES.DEADLOCK, deadlocks };
  }

  detectRaceConditions(sessionId = null) {
    const races = [];

    for (const [key, accesses] of this.stateAccessLog.entries()) {
      const recent = accesses
        .slice(-20)
        .filter(entry => this.#now() - entry.timestamp <= this.config.raceDetectionWindowMs);

      const writers = recent.filter(entry => entry.mode === "write");
      const readers = recent.filter(entry => entry.mode === "read");

      if (writers.length > 1 || (writers.length && readers.length)) {
        races.push({ key, accesses: recent });
      }
    }

    if (races.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.RACE, DIAGNOSTIC_SEVERITY.WARNING, "Potential race condition detected", { races });
    }

    return { type: DIAGNOSTIC_TYPES.RACE, races };
  }

  inspectHealth(sessionId = null) {
    const health = this.#safeCall(() => this.monitor?.getHealth?.())
      || this.#safeCall(() => this.runtime?.getHealth?.())
      || {};

    const status = String(health.status || health.state || "unknown").toLowerCase();

    if (["critical", "unhealthy", "failed"].includes(status)) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.HEALTH, DIAGNOSTIC_SEVERITY.CRITICAL, "Runtime health is critical", health);
    } else if (["degraded", "warning"].includes(status)) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.HEALTH, DIAGNOSTIC_SEVERITY.WARNING, "Runtime health is degraded", health);
    }

    return { type: DIAGNOSTIC_TYPES.HEALTH, status, health };
  }

  validateRuntime(sessionId = null) {
    const required = {
      runtime: this.runtime,
      container: this.container,
      scheduler: this.scheduler,
      monitor: this.monitor,
      events: this.events,
      metrics: this.metrics,
    };

    const missing = Object.entries(required)
      .filter(([, value]) => !value)
      .map(([key]) => key);

    if (missing.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.RUNTIME, DIAGNOSTIC_SEVERITY.WARNING, "Runtime integrations missing", { missing });
    }

    return { type: "validation", valid: missing.length === 0, missing };
  }

  inspectConfiguration(sessionId = null) {
    const issues = [];

    if (this.config.snapshotLimit < 1) issues.push("snapshotLimit must be greater than zero");
    if (this.config.sessionLimit < 1) issues.push("sessionLimit must be greater than zero");
    if (this.config.latencyWarningMs > this.config.latencyCriticalMs) {
      issues.push("latencyWarningMs cannot exceed latencyCriticalMs");
    }

    if (issues.length) {
      this.#finding(sessionId, DIAGNOSTIC_TYPES.CONFIGURATION, DIAGNOSTIC_SEVERITY.ERROR, "Invalid diagnostics configuration", { issues });
    }

    return { type: DIAGNOSTIC_TYPES.CONFIGURATION, valid: issues.length === 0, issues };
  }

  correlate(sessionId = null) {
    const session = this.#session(sessionId);
    const findings = session?.findings || this.findings;
    const correlations = [];

    for (const finding of findings) {
      const related = findings.filter(candidate =>
        candidate.id !== finding.id &&
        Math.abs(candidate.timestamp - finding.timestamp) <= this.config.correlationWindowMs
      );

      if (related.length) {
        correlations.push({
          id: this.#id("correlation"),
          sourceFindingId: finding.id,
          relatedFindingIds: related.map(item => item.id),
          reason: "temporal-proximity",
          windowMs: this.config.correlationWindowMs,
        });
      }
    }

    if (session) session.correlations = correlations;
    return correlations;
  }

  analyzeRootCause(sessionId = null) {
    const session = this.#session(sessionId);
    const findings = session?.findings || this.findings;

    const priority = [
      DIAGNOSTIC_TYPES.DEADLOCK,
      DIAGNOSTIC_TYPES.DEPENDENCIES,
      DIAGNOSTIC_TYPES.CONTAINER,
      DIAGNOSTIC_TYPES.MEMORY,
      DIAGNOSTIC_TYPES.CPU,
      DIAGNOSTIC_TYPES.BOTTLENECK,
      DIAGNOSTIC_TYPES.LATENCY,
      DIAGNOSTIC_TYPES.QUEUE,
      DIAGNOSTIC_TYPES.EVENTS,
    ];

    const ranked = [...findings].sort((a, b) => {
      const severityScore = this.#severityScore(b.severity) - this.#severityScore(a.severity);
      if (severityScore !== 0) return severityScore;
      return priority.indexOf(a.type) - priority.indexOf(b.type);
    });

    const primary = ranked[0] || null;

    return {
      primary,
      probableCause: primary ? this.#rootCauseText(primary) : "No material runtime issue detected",
      confidence: primary ? this.#confidence(primary) : 0.95,
    };
  }

  generateRecommendations(sessionId = null) {
    const session = this.#session(sessionId);
    const findings = session?.findings || this.findings;
    const recommendations = [];

    for (const finding of findings) {
      recommendations.push({
        id: this.#id("recommendation"),
        findingId: finding.id,
        severity: finding.severity,
        message: this.#recommendationFor(finding),
        createdAt: this.#now(),
      });
    }

    if (session) session.recommendations = recommendations;
    this.recommendations.push(...recommendations);

    return recommendations;
  }

  recordTrace(type, payload = {}, sessionId = null) {
    const trace = {
      id: this.#id("trace"),
      type,
      timestamp: this.#now(),
      sessionId,
      payload: this.#safeClone(payload),
    };

    this.traces.push(trace);
    this.#trimArray(this.traces, this.config.traceLimit);

    const session = this.#session(sessionId);
    if (session) session.traces.push(trace);

    return trace;
  }

  recordLock(resource, owner, metadata = {}) {
    this.resourceLocks.set(resource, {
      owner,
      metadata: this.#safeClone(metadata),
      acquiredAt: this.#now(),
    });
  }

  releaseLock(resource) {
    this.resourceLocks.delete(resource);
  }

  recordStateAccess(key, mode = "read", actor = "runtime") {
    if (!this.stateAccessLog.has(key)) this.stateAccessLog.set(key, []);

    const entries = this.stateAccessLog.get(key);
    entries.push({ mode, actor, timestamp: this.#now() });
    this.#trimArray(entries, 100);
  }

  exportStructured(format = "json", sessionId = null) {
    const report = this.generateReport(sessionId);

    if (format === "object") return report;
    if (format === "json") return JSON.stringify(report, null, 2);

    return {
      format,
      contentType: "application/json",
      data: JSON.stringify(report),
    };
  }

  generateReport(sessionId = null) {
    const session = this.#session(sessionId);

    return {
      version: this.config.exportVersion,
      generatedAt: this.#now(),
      status: this.status,
      session: session || null,
      findings: session?.findings || this.findings,
      snapshots: session?.snapshots || this.snapshots,
      traces: session?.traces || this.traces,
      correlations: session?.correlations || [],
      recommendations: session?.recommendations || this.recommendations,
      rootCause: this.analyzeRootCause(sessionId),
    };
  }

  getDiagnostics() {
    return {
      status: this.status,
      enabled: this.config.enabled,
      startedAt: this.startedAt,
      stoppedAt: this.stoppedAt,
      sessionCount: this.sessions.size,
      snapshotCount: this.snapshots.length,
      traceCount: this.traces.length,
      findingCount: this.findings.length,
      recommendationCount: this.recommendations.length,
      shutdownRequested: this.shutdownRequested,
    };
  }

  discoverServices() {
    const services = this.#safeCall(() => this.serviceDiscovery?.list?.())
      || this.#safeCall(() => this.container?.listServices?.())
      || [];

    return Array.isArray(services) ? services : Object.keys(services || {});
  }

  #subscribeToRuntimeEvents() {
    const subscribe = this.events?.subscribe || this.events?.on;
    if (typeof subscribe !== "function") return;

    const handler = event => {
      this.recordTrace(DIAGNOSTIC_TYPES.EVENTS, event);
      this.#indexCorrelation(event);
    };

    try {
      subscribe.call(this.events, "*", handler);
    } catch {
      try {
        subscribe.call(this.events, "runtime:*", handler);
      } catch {
        this.#log("debug", "Diagnostics event subscription skipped");
      }
    }
  }

  #finding(sessionId, type, severity, message, details = {}) {
    const finding = {
      id: this.#id("finding"),
      type,
      severity,
      message,
      details: this.#safeClone(details),
      timestamp: this.#now(),
      sessionId,
    };

    this.findings.push(finding);

    const session = this.#session(sessionId);
    if (session) session.findings.push(finding);

    this.#audit("diagnostics.finding.created", finding);
    return finding;
  }

  #session(sessionId) {
    if (!sessionId) return null;
    return this.sessions.get(sessionId) || null;
  }

  #memoryInfo() {
    const memory = typeof performance !== "undefined" && performance.memory
      ? performance.memory
      : null;

    const used = memory?.usedJSHeapSize || 0;
    const total = memory?.totalJSHeapSize || memory?.jsHeapSizeLimit || 0;
    const limit = memory?.jsHeapSizeLimit || total || 0;

    return {
      used,
      total,
      limit,
      ratio: limit ? used / limit : 0,
    };
  }

  #cpuInfo() {
    const metrics = this.#safeCall(() => this.metrics?.getSnapshot?.()) || {};
    const cpu = metrics.cpu || {};

    return {
      usage: cpu.usage || cpu.ratio || 0,
      ratio: cpu.ratio || cpu.usage || 0,
      cores: typeof navigator !== "undefined" ? navigator.hardwareConcurrency || null : null,
    };
  }

  #resourceInfo() {
    return {
      openHandles: this.resourceLocks.size,
      locks: Array.from(this.resourceLocks.keys()),
      sessions: this.sessions.size,
      traces: this.traces.length,
      snapshots: this.snapshots.length,
    };
  }

  #normalizeGraph(graph) {
    const adjacency = new Map();

    if (graph instanceof Map) {
      for (const [key, value] of graph.entries()) {
        adjacency.set(String(key), Array.isArray(value) ? value.map(String) : []);
      }
      return adjacency;
    }

    for (const [key, value] of Object.entries(graph || {})) {
      if (Array.isArray(value)) adjacency.set(String(key), value.map(String));
      else if (value?.dependencies) adjacency.set(String(key), value.dependencies.map(String));
      else adjacency.set(String(key), []);
    }

    return adjacency;
  }

  #rootCauseText(finding) {
    const map = {
      [DIAGNOSTIC_TYPES.DEADLOCK]: "A runtime resource appears locked beyond the configured deadlock threshold.",
      [DIAGNOSTIC_TYPES.DEPENDENCIES]: "The dependency graph contains a circular or invalid service relationship.",
      [DIAGNOSTIC_TYPES.CONTAINER]: "The runtime container reported dependency or resolution anomalies.",
      [DIAGNOSTIC_TYPES.MEMORY]: "Memory pressure is affecting runtime stability.",
      [DIAGNOSTIC_TYPES.CPU]: "CPU pressure is affecting runtime throughput.",
      [DIAGNOSTIC_TYPES.BOTTLENECK]: "One or more runtime paths exceed the bottleneck threshold.",
      [DIAGNOSTIC_TYPES.LATENCY]: "Runtime latency exceeds configured service-level thresholds.",
      [DIAGNOSTIC_TYPES.QUEUE]: "Queue backlog indicates downstream processing saturation.",
      [DIAGNOSTIC_TYPES.EVENTS]: "Event bus failures or subscriber pressure are affecting runtime behavior.",
    };

    return map[finding.type] || finding.message;
  }

  #recommendationFor(finding) {
    const map = {
      [DIAGNOSTIC_TYPES.DEADLOCK]: "Inspect long-held locks, reduce shared mutable state, and introduce timeout-based release policies.",
      [DIAGNOSTIC_TYPES.DEPENDENCIES]: "Break dependency cycles using factories, lazy resolution, or interface inversion.",
      [DIAGNOSTIC_TYPES.MEMORY]: "Reduce retained references, trim caches, and review snapshot/trace retention policies.",
      [DIAGNOSTIC_TYPES.CPU]: "Move heavy work to worker pools and profile high-frequency runtime paths.",
      [DIAGNOSTIC_TYPES.QUEUE]: "Increase worker capacity, reduce producer rate, or apply backpressure.",
      [DIAGNOSTIC_TYPES.LATENCY]: "Profile slow handlers and add batching, memoization, or async deferral where safe.",
      [DIAGNOSTIC_TYPES.EVENTS]: "Review failing subscribers and isolate event handlers with circuit breakers.",
      [DIAGNOSTIC_TYPES.CONFIGURATION]: "Correct diagnostics configuration before enabling production diagnostics.",
    };

    return map[finding.type] || "Review the correlated runtime context and apply targeted remediation.";
  }

  #confidence(finding) {
    if (finding.severity === DIAGNOSTIC_SEVERITY.CRITICAL) return 0.9;
    if (finding.severity === DIAGNOSTIC_SEVERITY.ERROR) return 0.8;
    if (finding.severity === DIAGNOSTIC_SEVERITY.WARNING) return 0.65;
    return 0.5;
  }

  #severityScore(severity) {
    return {
      [DIAGNOSTIC_SEVERITY.CRITICAL]: 4,
      [DIAGNOSTIC_SEVERITY.ERROR]: 3,
      [DIAGNOSTIC_SEVERITY.WARNING]: 2,
      [DIAGNOSTIC_SEVERITY.INFO]: 1,
    }[severity] || 0;
  }

  #indexCorrelation(event) {
    const key = event?.type || event?.name || "runtime-event";
    if (!this.correlationIndex.has(key)) this.correlationIndex.set(key, []);
    const entries = this.correlationIndex.get(key);
    entries.push({ timestamp: this.#now(), event: this.#safeClone(event) });
    this.#trimArray(entries, 100);
  }

  #persist(type, payload) {
    const writer = this.persistence?.write || this.persistence?.save || this.persistence?.persist;
    if (typeof writer !== "function") return;

    try {
      writer.call(this.persistence, type, payload);
    } catch (error) {
      this.#log("warn", "Diagnostics persistence integration failed", error);
    }
  }

  #audit(type, payload) {
    const writer = this.audit?.record || this.audit?.write || this.audit?.log;
    if (typeof writer !== "function") return;

    try {
      writer.call(this.audit, type, payload);
    } catch (error) {
      this.#log("warn", "Diagnostics audit integration failed", error);
    }
  }

  #log(level, message, payload) {
    const fn = this.logger?.[level] || this.logger?.log;
    if (typeof fn === "function") fn.call(this.logger, `[EnterpriseRuntimeDiagnostics] ${message}`, payload || "");
  }

  #safeCall(fn) {
    try {
      return fn();
    } catch (error) {
      this.#log("debug", "Safe diagnostic call failed", error);
      return null;
    }
  }

  #safeClone(value) {
    if (value == null) return value;
    try {
      return structuredClone(value);
    } catch {
      try {
        return JSON.parse(JSON.stringify(value));
      } catch {
        return String(value);
      }
    }
  }

  #errorPayload(error) {
    return {
      name: error?.name || "Error",
      message: error?.message || String(error),
      stack: error?.stack || null,
    };
  }

  #enforceSessionLimit() {
    while (this.sessions.size > this.config.sessionLimit) {
      const oldest = this.sessions.keys().next().value;
      this.sessions.delete(oldest);
    }
  }

  #trimArray(array, limit) {
    while (array.length > limit) array.shift();
  }

  #id(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return Date.now();
  }
}

export {
  EnterpriseRuntimeDiagnostics,
  DEFAULT_DIAGNOSTICS_CONFIG,
  DIAGNOSTIC_SEVERITY,
  DIAGNOSTIC_STATUS,
  DIAGNOSTIC_TYPES,
};

export default EnterpriseRuntimeDiagnostics;