/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Enterprise Alerting Bridge
 *
 * File:
 * src/components/enterprise/data/core/DataSourceAlertingBridge.js
 */

export class DataSourceAlertingBridge {
  constructor({
    telemetryBridge = null,
    monitoringBridge = null,
    observabilityBridge = null,
    auditBridge = null,
    governanceBridge = null,
    securityBridge = null,
    eventBus = null,
    notificationProviders = {},
    escalationPolicies = {},
    clock = () => new Date(),
    idGenerator = () =>
      `alert_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
  } = {}) {
    this.telemetryBridge = telemetryBridge;
    this.monitoringBridge = monitoringBridge;
    this.observabilityBridge = observabilityBridge;
    this.auditBridge = auditBridge;
    this.governanceBridge = governanceBridge;
    this.securityBridge = securityBridge;
    this.eventBus = eventBus;
    this.notificationProviders = Object.freeze({ ...notificationProviders });
    this.escalationPolicies = Object.freeze({ ...escalationPolicies });
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.alertDefinitions = new Map();
    this.activeAlerts = new Map();
    this.alertHistory = new Map();
    this.alertSessions = new Map();
    this.suppressionRules = new Map();
    this.routingRules = new Map();
    this.correlationRules = new Map();

    Object.freeze(this);
  }

  registerAlertDefinition(definition) {
    const normalized = this.#normalizeDefinition(definition);
    this.alertDefinitions.set(normalized.id, Object.freeze(normalized));
    this.#emitAudit("ALERT_DEFINITION_REGISTERED", normalized);
    return normalized;
  }

  unregisterAlertDefinition(definitionId) {
    this.#assertString(definitionId, "definitionId");

    const existing = this.alertDefinitions.get(definitionId);
    if (!existing) return false;

    this.alertDefinitions.delete(definitionId);
    this.#emitAudit("ALERT_DEFINITION_UNREGISTERED", existing);
    return true;
  }

  registerSuppressionRule(rule) {
    const normalized = this.#normalizeRule(rule, "suppression");
    this.suppressionRules.set(normalized.id, Object.freeze(normalized));
    return normalized;
  }

  registerRoutingRule(rule) {
    const normalized = this.#normalizeRule(rule, "routing");
    this.routingRules.set(normalized.id, Object.freeze(normalized));
    return normalized;
  }

  registerCorrelationRule(rule) {
    const normalized = this.#normalizeRule(rule, "correlation");
    this.correlationRules.set(normalized.id, Object.freeze(normalized));
    return normalized;
  }

  openSession(context = {}) {
    const session = Object.freeze({
      id: this.idGenerator(),
      type: "alert-session",
      context: this.#freezeContext(context),
      startedAt: this.#now(),
      status: "open"
    });

    this.alertSessions.set(session.id, session);
    this.#emitTelemetry("alert.session.opened", session);
    return session;
  }

  closeSession(sessionId, result = {}) {
    this.#assertString(sessionId, "sessionId");

    const session = this.alertSessions.get(sessionId);
    if (!session) {
      throw new Error(`Alert session not found: ${sessionId}`);
    }

    const closed = Object.freeze({
      ...session,
      status: "closed",
      closedAt: this.#now(),
      result: this.#freezeContext(result)
    });

    this.alertSessions.set(sessionId, closed);
    this.#emitTelemetry("alert.session.closed", closed);
    return closed;
  }

  evaluate(event, context = {}) {
    const executionContext = this.#createExecutionContext(event, context);
    const triggeredAlerts = [];

    for (const definition of this.alertDefinitions.values()) {
      if (!this.#isInScope(definition, executionContext)) continue;
      if (!this.#matchesConditions(definition, executionContext)) continue;

      const alert = this.#createAlert(definition, executionContext);

      if (this.#isSuppressed(alert, executionContext)) {
        this.#recordTimeline(alert.id, "suppressed", { alert });
        continue;
      }

      const deduplicated = this.#deduplicate(alert);
      const correlated = this.#correlate(deduplicated, executionContext);
      const enriched = this.#enrich(correlated, executionContext);
      const routed = this.#route(enriched, executionContext);

      this.activeAlerts.set(routed.id, routed);
      this.#appendHistory(routed);
      this.#emitAlert(routed);
      this.#notify(routed);
      this.#emitAudit("ALERT_TRIGGERED", routed);

      triggeredAlerts.push(routed);
    }

    return Object.freeze(triggeredAlerts);
  }

  acknowledge(alertId, actor, note = "") {
    const alert = this.#getActiveAlert(alertId);

    const updated = this.#updateAlert(alert, {
      status: "acknowledged",
      acknowledgedAt: this.#now(),
      acknowledgedBy: actor,
      acknowledgementNote: note
    });

    this.activeAlerts.set(alertId, updated);
    this.#recordTimeline(alertId, "acknowledged", { actor, note });
    this.#emitAudit("ALERT_ACKNOWLEDGED", updated);

    return updated;
  }

  assign(alertId, owner, actor = null) {
    const alert = this.#getActiveAlert(alertId);

    const updated = this.#updateAlert(alert, {
      owner,
      assignedAt: this.#now(),
      assignedBy: actor
    });

    this.activeAlerts.set(alertId, updated);
    this.#recordTimeline(alertId, "assigned", { owner, actor });
    this.#emitAudit("ALERT_ASSIGNED", updated);

    return updated;
  }

  escalate(alertId, policyId, actor = null) {
    const alert = this.#getActiveAlert(alertId);
    const policy = this.escalationPolicies[policyId];

    if (!policy) {
      throw new Error(`Escalation policy not found: ${policyId}`);
    }

    const updated = this.#updateAlert(alert, {
      escalationPolicyId: policyId,
      escalatedAt: this.#now(),
      escalatedBy: actor,
      priority: policy.priority || alert.priority,
      severity: policy.severity || alert.severity
    });

    this.activeAlerts.set(alertId, updated);
    this.#recordTimeline(alertId, "escalated", { policyId, actor });
    this.#notify(updated, policy.channels || []);
    this.#emitAudit("ALERT_ESCALATED", updated);

    return updated;
  }

  resolve(alertId, actor, resolution = {}) {
    const alert = this.#getActiveAlert(alertId);

    const updated = this.#updateAlert(alert, {
      status: "resolved",
      resolvedAt: this.#now(),
      resolvedBy: actor,
      resolution: this.#freezeContext(resolution)
    });

    this.activeAlerts.delete(alertId);
    this.#appendHistory(updated);
    this.#recordTimeline(alertId, "resolved", { actor, resolution });
    this.#emitAudit("ALERT_RESOLVED", updated);

    return updated;
  }

  getActiveAlerts(filter = {}) {
    return Object.freeze(
      [...this.activeAlerts.values()].filter((alert) =>
        this.#matchesFilter(alert, filter)
      )
    );
  }

  getAlertHistory(alertId) {
    this.#assertString(alertId, "alertId");
    return Object.freeze(this.alertHistory.get(alertId) || []);
  }

  getDefinitions() {
    return Object.freeze([...this.alertDefinitions.values()]);
  }

  #normalizeDefinition(definition) {
    if (!definition || typeof definition !== "object") {
      throw new TypeError("Alert definition must be an object");
    }

    this.#assertString(definition.id, "definition.id");
    this.#assertString(definition.name, "definition.name");

    return {
      id: definition.id,
      name: definition.name,
      description: definition.description || "",
      enabled: definition.enabled !== false,
      scope: definition.scope || "global",
      category: definition.category || "datasource",
      severity: definition.severity || "warning",
      priority: definition.priority || "medium",
      template: definition.template || null,
      conditions: Array.isArray(definition.conditions)
        ? definition.conditions
        : [],
      rules: Array.isArray(definition.rules) ? definition.rules : [],
      routing: definition.routing || {},
      ownership: definition.ownership || {},
      metadata: definition.metadata || {},
      createdAt: definition.createdAt || this.#now(),
      updatedAt: this.#now()
    };
  }

  #normalizeRule(rule, type) {
    if (!rule || typeof rule !== "object") {
      throw new TypeError(`${type} rule must be an object`);
    }

    this.#assertString(rule.id, `${type}.id`);

    if (typeof rule.evaluate !== "function") {
      throw new TypeError(`${type} rule must expose an evaluate function`);
    }

    return {
      id: rule.id,
      type,
      name: rule.name || rule.id,
      enabled: rule.enabled !== false,
      evaluate: rule.evaluate,
      metadata: rule.metadata || {},
      createdAt: rule.createdAt || this.#now()
    };
  }

  #createExecutionContext(event, context) {
    return Object.freeze({
      id: this.idGenerator(),
      event: this.#freezeContext(event),
      context: this.#freezeContext(context),
      createdAt: this.#now()
    });
  }

  #createAlert(definition, executionContext) {
    const id = this.idGenerator();

    return Object.freeze({
      id,
      definitionId: definition.id,
      name: definition.name,
      description: definition.description,
      status: "open",
      category: definition.category,
      severity: definition.severity,
      priority: definition.priority,
      scope: definition.scope,
      owner: definition.ownership?.defaultOwner || null,
      assignmentGroup: definition.ownership?.assignmentGroup || null,
      template: definition.template,
      context: executionContext.context,
      sourceEvent: executionContext.event,
      metadata: definition.metadata,
      createdAt: this.#now(),
      updatedAt: this.#now(),
      timeline: Object.freeze([
        Object.freeze({
          action: "created",
          timestamp: this.#now(),
          details: Object.freeze({})
        })
      ])
    });
  }

  #isInScope(definition, executionContext) {
    if (!definition.enabled) return false;
    if (definition.scope === "global") return true;

    const eventScope = executionContext.event?.scope;
    const contextScope = executionContext.context?.scope;

    return definition.scope === eventScope || definition.scope === contextScope;
  }

  #matchesConditions(definition, executionContext) {
    if (!definition.conditions.length && !definition.rules.length) return true;

    const conditionResult = definition.conditions.every((condition) =>
      this.#evaluateCondition(condition, executionContext)
    );

    const ruleResult = definition.rules.every((rule) => {
      if (typeof rule === "function") {
        return Boolean(rule(executionContext));
      }

      if (rule && typeof rule.evaluate === "function") {
        return Boolean(rule.evaluate(executionContext));
      }

      return false;
    });

    return conditionResult && ruleResult;
  }

  #evaluateCondition(condition, executionContext) {
    if (typeof condition === "function") {
      return Boolean(condition(executionContext));
    }

    if (!condition || typeof condition !== "object") return false;

    const value = this.#readPath(executionContext, condition.path);
    const expected = condition.value;

    switch (condition.operator) {
      case "eq":
        return value === expected;
      case "neq":
        return value !== expected;
      case "gt":
        return Number(value) > Number(expected);
      case "gte":
        return Number(value) >= Number(expected);
      case "lt":
        return Number(value) < Number(expected);
      case "lte":
        return Number(value) <= Number(expected);
      case "includes":
        return Array.isArray(value) && value.includes(expected);
      case "exists":
        return value !== undefined && value !== null;
      case "regex":
        return new RegExp(expected).test(String(value));
      default:
        throw new Error(`Unsupported alert condition operator: ${condition.operator}`);
    }
  }

  #isSuppressed(alert, executionContext) {
    for (const rule of this.suppressionRules.values()) {
      if (rule.enabled && rule.evaluate(alert, executionContext)) return true;
    }

    return false;
  }

  #deduplicate(alert) {
    const duplicate = [...this.activeAlerts.values()].find(
      (existing) =>
        existing.definitionId === alert.definitionId &&
        existing.scope === alert.scope &&
        existing.status !== "resolved"
    );

    if (!duplicate) return alert;

    return this.#updateAlert(duplicate, {
      duplicateCount: (duplicate.duplicateCount || 1) + 1,
      lastDuplicateAt: this.#now()
    });
  }

  #correlate(alert, executionContext) {
    const correlations = [];

    for (const rule of this.correlationRules.values()) {
      if (rule.enabled) {
        const result = rule.evaluate(alert, executionContext);
        if (result) correlations.push(result);
      }
    }

    if (!correlations.length) return alert;

    return this.#updateAlert(alert, {
      correlations: Object.freeze(correlations)
    });
  }

  #enrich(alert, executionContext) {
    return this.#updateAlert(alert, {
      enrichment: Object.freeze({
        telemetryAvailable: Boolean(this.telemetryBridge),
        monitoringAvailable: Boolean(this.monitoringBridge),
        observabilityAvailable: Boolean(this.observabilityBridge),
        governanceAvailable: Boolean(this.governanceBridge),
        securityAvailable: Boolean(this.securityBridge),
        auditAvailable: Boolean(this.auditBridge),
        rootCauseContext: executionContext.context?.rootCause || null,
        incidentContext: executionContext.context?.incident || null
      })
    });
  }

  #route(alert, executionContext) {
    const routes = [];

    for (const rule of this.routingRules.values()) {
      if (rule.enabled) {
        const result = rule.evaluate(alert, executionContext);
        if (result) routes.push(result);
      }
    }

    return this.#updateAlert(alert, {
      routes: Object.freeze(routes),
      routedAt: this.#now()
    });
  }

  #notify(alert, forcedChannels = null) {
    const channels =
      forcedChannels ||
      alert.routes?.flatMap((route) => route.channels || []) ||
      alert.routing?.channels ||
      [];

    for (const channel of channels) {
      const provider = this.notificationProviders[channel];

      if (provider && typeof provider.send === "function") {
        provider.send(Object.freeze({ alert }));
      }
    }

    this.#emitTelemetry("alert.notification.dispatched", {
      alertId: alert.id,
      channels
    });
  }

  #emitAlert(alert) {
    this.#emitTelemetry("alert.triggered", alert);
    this.#emitMonitoring(alert);
    this.#emitObservability(alert);

    if (this.eventBus && typeof this.eventBus.publish === "function") {
      this.eventBus.publish("datasource.alert.triggered", alert);
    }
  }

  #emitTelemetry(eventName, payload) {
    if (this.telemetryBridge?.record) {
      this.telemetryBridge.record(eventName, payload);
    }
  }

  #emitMonitoring(alert) {
    if (this.monitoringBridge?.recordAlert) {
      this.monitoringBridge.recordAlert(alert);
    }
  }

  #emitObservability(alert) {
    if (this.observabilityBridge?.recordSignal) {
      this.observabilityBridge.recordSignal("alert", alert);
    }
  }

  #emitAudit(action, payload) {
    if (this.auditBridge?.record) {
      this.auditBridge.record({
        action,
        payload,
        timestamp: this.#now()
      });
    }
  }

  #appendHistory(alert) {
    const current = this.alertHistory.get(alert.id) || [];
    this.alertHistory.set(alert.id, Object.freeze([...current, alert]));
  }

  #recordTimeline(alertId, action, details = {}) {
    const alert = this.activeAlerts.get(alertId);
    if (!alert) return;

    const updated = this.#updateAlert(alert, {
      timeline: Object.freeze([
        ...(alert.timeline || []),
        Object.freeze({
          action,
          timestamp: this.#now(),
          details: this.#freezeContext(details)
        })
      ])
    });

    this.activeAlerts.set(alertId, updated);
  }

  #updateAlert(alert, patch) {
    return Object.freeze({
      ...alert,
      ...patch,
      updatedAt: this.#now()
    });
  }

  #getActiveAlert(alertId) {
    this.#assertString(alertId, "alertId");

    const alert = this.activeAlerts.get(alertId);
    if (!alert) {
      throw new Error(`Active alert not found: ${alertId}`);
    }

    return alert;
  }

  #matchesFilter(alert, filter) {
    return Object.entries(filter).every(([key, value]) => alert[key] === value);
  }

  #readPath(target, path) {
    if (!path) return undefined;

    return String(path)
      .split(".")
      .reduce((cursor, segment) => {
        if (cursor === null || cursor === undefined) return undefined;
        return cursor[segment];
      }, target);
  }

  #freezeContext(value) {
    if (value === null || typeof value !== "object") return value;
    if (Array.isArray(value)) {
      return Object.freeze(value.map((item) => this.#freezeContext(item)));
    }

    return Object.freeze(
      Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          this.#freezeContext(item)
        ])
      )
    );
  }

  #assertString(value, field) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(`${field} must be a non-empty string`);
    }
  }

  #now() {
    return this.clock().toISOString();
  }
}

export default DataSourceAlertingBridge;