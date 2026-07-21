/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceAuditBridge.js
 *
 * Enterprise bridge between the Data Layer and the Audit framework.
 */

export class DataSourceAuditBridge {
  constructor({
    auditEventBus,
    auditRepository,
    telemetryProvider,
    tracingProvider,
    retentionPolicy,
    exportProvider,
    evidenceProvider,
    clock,
    idGenerator,
    plugins = [],
    logger
  } = {}) {
    this.auditEventBus = auditEventBus;
    this.auditRepository = auditRepository;
    this.telemetryProvider = telemetryProvider;
    this.tracingProvider = tracingProvider;
    this.retentionPolicy = retentionPolicy;
    this.exportProvider = exportProvider;
    this.evidenceProvider = evidenceProvider;
    this.clock = clock || (() => new Date().toISOString());
    this.idGenerator = idGenerator || (() => crypto.randomUUID());
    this.plugins = Object.freeze([...plugins]);
    this.logger = logger;

    Object.freeze(this);
  }

  createSession({
    actor,
    scope,
    source,
    correlationId,
    parentTraceId,
    metadata = {}
  }) {
    const session = Object.freeze({
      sessionId: this.idGenerator(),
      correlationId: correlationId || this.idGenerator(),
      traceId: this.idGenerator(),
      parentTraceId: parentTraceId || null,
      actor: this.#freeze(actor),
      scope: this.#freeze(scope),
      source: this.#freeze(source),
      metadata: this.#freeze(metadata),
      startedAt: this.clock()
    });

    this.record({
      session,
      category: "audit.lifecycle",
      action: "session.started",
      severity: "info",
      outcome: "success"
    });

    return session;
  }

  closeSession(session, metadata = {}) {
    return this.record({
      session,
      category: "audit.lifecycle",
      action: "session.closed",
      severity: "info",
      outcome: "success",
      metadata
    });
  }

  record({
    session,
    category,
    action,
    severity = "info",
    outcome = "unknown",
    resource = null,
    payload = {},
    metadata = {},
    evidence = null
  }) {
    this.#assertSession(session);
    this.#assertString(category, "category");
    this.#assertString(action, "action");

    const event = Object.freeze({
      auditId: this.idGenerator(),
      sessionId: session.sessionId,
      correlationId: session.correlationId,
      traceId: session.traceId,
      parentTraceId: session.parentTraceId,
      category,
      action,
      severity,
      outcome,
      actor: session.actor,
      scope: session.scope,
      source: session.source,
      resource: this.#freeze(resource),
      payload: this.#freeze(payload),
      metadata: this.#freeze(metadata),
      evidence: this.#freeze(evidence),
      createdAt: this.clock(),
      immutable: true
    });

    this.#runPlugins("beforeRecord", event);
    this.#persist(event);
    this.#publish(event);
    this.#trace(event);
    this.#telemetry(event);
    this.#runPlugins("afterRecord", event);

    return event;
  }

  access(session, details) {
    return this.record({
      session,
      category: "access.audit",
      action: "access.checked",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  authentication(session, details) {
    return this.record({
      session,
      category: "authentication.audit",
      action: "authentication.evaluated",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  authorization(session, details) {
    return this.record({
      session,
      category: "authorization.audit",
      action: "authorization.evaluated",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  governance(session, details) {
    return this.record({
      session,
      category: "governance.audit",
      action: "governance.evaluated",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  security(session, details) {
    return this.record({
      session,
      category: "security.audit",
      action: "security.evaluated",
      severity: details?.severity || "warning",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  compliance(session, details) {
    return this.record({
      session,
      category: "compliance.audit",
      action: "compliance.evaluated",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  dataModification(session, details) {
    return this.record({
      session,
      category: "data.modification.audit",
      action: details?.action || "data.modified",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  metadata(session, details) {
    return this.record({
      session,
      category: "metadata.audit",
      action: details?.action || "metadata.changed",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  catalog(session, details) {
    return this.record({
      session,
      category: "catalog.audit",
      action: details?.action || "catalog.changed",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  lineage(session, details) {
    return this.record({
      session,
      category: "lineage.audit",
      action: details?.action || "lineage.updated",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  dependency(session, details) {
    return this.record({
      session,
      category: "dependency.audit",
      action: details?.action || "dependency.resolved",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  pipeline(session, details) {
    return this.record({
      session,
      category: "pipeline.audit",
      action: details?.action || "pipeline.executed",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  query(session, details) {
    return this.record({
      session,
      category: "query.audit",
      action: details?.action || "query.executed",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  execution(session, details) {
    return this.record({
      session,
      category: "execution.audit",
      action: details?.action || "execution.completed",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  approval(session, details) {
    return this.record({
      session,
      category: "approval.audit",
      action: details?.action || "approval.evaluated",
      outcome: details?.outcome,
      resource: details?.resource,
      payload: details
    });
  }

  forensic(session, details) {
    return this.record({
      session,
      category: "forensic.logging",
      action: details?.action || "forensic.event.captured",
      severity: details?.severity || "critical",
      outcome: details?.outcome || "captured",
      resource: details?.resource,
      payload: details,
      evidence: this.#collectEvidence(details)
    });
  }

  exportAudit(criteria) {
    if (!this.exportProvider?.export) {
      throw new Error("Audit export provider is not configured.");
    }

    return this.exportProvider.export(this.#freeze(criteria));
  }

  applyRetentionPolicy() {
    if (!this.retentionPolicy?.apply) {
      throw new Error("Audit retention policy is not configured.");
    }

    return this.retentionPolicy.apply({
      executedAt: this.clock()
    });
  }

  #persist(event) {
    if (this.auditRepository?.append) {
      this.auditRepository.append(event);
    }
  }

  #publish(event) {
    if (this.auditEventBus?.publish) {
      this.auditEventBus.publish("data.audit.event", event);
    }
  }

  #trace(event) {
    if (this.tracingProvider?.record) {
      this.tracingProvider.record({
        traceId: event.traceId,
        correlationId: event.correlationId,
        category: event.category,
        action: event.action,
        timestamp: event.createdAt
      });
    }
  }

  #telemetry(event) {
    if (this.telemetryProvider?.emit) {
      this.telemetryProvider.emit("data.audit.recorded", {
        category: event.category,
        action: event.action,
        severity: event.severity,
        outcome: event.outcome,
        timestamp: event.createdAt
      });
    }
  }

  #collectEvidence(details) {
    if (this.evidenceProvider?.collect) {
      return this.evidenceProvider.collect(this.#freeze(details));
    }

    return Object.freeze({
      collectedAt: this.clock(),
      source: "DataSourceAuditBridge",
      fingerprint: this.#hash(JSON.stringify(details || {}))
    });
  }

  #runPlugins(hook, event) {
    for (const plugin of this.plugins) {
      if (typeof plugin?.[hook] === "function") {
        plugin[hook](event);
      }
    }
  }

  #assertSession(session) {
    if (!session?.sessionId || !session?.correlationId || !session?.traceId) {
      throw new Error("Invalid audit session.");
    }
  }

  #assertString(value, field) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`Invalid audit ${field}.`);
    }
  }

  #freeze(value) {
    if (value === null || typeof value !== "object") {
      return value;
    }

    if (Array.isArray(value)) {
      return Object.freeze(value.map((item) => this.#freeze(item)));
    }

    return Object.freeze(
      Object.fromEntries(
        Object.entries(value).map(([key, val]) => [key, this.#freeze(val)])
      )
    );
  }

  #hash(input) {
    let hash = 0;

    for (let index = 0; index < input.length; index += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(index);
      hash |= 0;
    }

    return `audit-${Math.abs(hash)}`;
  }
}

export default DataSourceAuditBridge;