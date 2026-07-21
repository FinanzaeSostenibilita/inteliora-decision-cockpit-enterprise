// src/components/enterprise/scoring/core/ScoringEngineAlertingEngine.js

export default class ScoringEngineAlertingEngine {
  constructor({
    metadataEngine,
    monitoringEngine,
    historyEngine,
    telemetryEngine,
    loggingEngine,
    auditEngine,
    governanceEngine,
    complianceEngine,
    dashboardEngine,
    reportingEngine,
    notificationProviders = {},
    incidentProvider = null,
    clock = () => new Date()
  } = {}) {
    this.metadataEngine = metadataEngine;
    this.monitoringEngine = monitoringEngine;
    this.historyEngine = historyEngine;
    this.telemetryEngine = telemetryEngine;
    this.loggingEngine = loggingEngine;
    this.auditEngine = auditEngine;
    this.governanceEngine = governanceEngine;
    this.complianceEngine = complianceEngine;
    this.dashboardEngine = dashboardEngine;
    this.reportingEngine = reportingEngine;
    this.notificationProviders = new Map(Object.entries(notificationProviders));
    this.incidentProvider = incidentProvider;
    this.clock = clock;

    this.definitions = new Map();
    this.templates = new Map();
    this.instances = new Map();
    this.routes = new Map();
    this.policies = new Map();
    this.escalationPolicies = new Map();
    this.silenceRules = new Map();
    this.maintenanceWindows = new Map();
    this.deliveryHistory = new Map();
    this.deliveryStats = new Map();
    this.cooldowns = new Map();
    this.suppressions = new Map();
    this.acknowledgements = new Map();
    this.resolutions = new Map();
    this.correlationIndex = new Map();
    this.extensions = new Map();

    this.sequence = 0;
  }

  registerAlertDefinition(definition) {
    const normalized = this.#normalizeDefinition(definition);
    this.definitions.set(normalized.id, normalized);
    this.#record("ALERT_DEFINITION_REGISTERED", normalized);
    return normalized;
  }

  registerAlertTemplate(template) {
    const normalized = this.#normalizeTemplate(template);
    this.templates.set(normalized.id, normalized);
    this.#record("ALERT_TEMPLATE_REGISTERED", normalized);
    return normalized;
  }

  registerNotificationPolicy(policy) {
    const normalized = this.#normalizePolicy(policy);
    this.policies.set(normalized.id, normalized);
    this.#record("ALERT_POLICY_REGISTERED", normalized);
    return normalized;
  }

  registerEscalationPolicy(policy) {
    const normalized = this.#normalizeEscalationPolicy(policy);
    this.escalationPolicies.set(normalized.id, normalized);
    this.#record("ESCALATION_POLICY_REGISTERED", normalized);
    return normalized;
  }

  registerRoute(route) {
    const normalized = this.#normalizeRoute(route);
    this.routes.set(normalized.id, normalized);
    this.#record("ALERT_ROUTE_REGISTERED", normalized);
    return normalized;
  }

  registerNotificationProvider(channel, provider) {
    if (!channel || typeof provider?.send !== "function") {
      throw new Error("Invalid notification provider.");
    }

    this.notificationProviders.set(channel, provider);
    this.#record("NOTIFICATION_PROVIDER_REGISTERED", { channel });
    return { channel, registered: true };
  }

  registerExtension(name, extension) {
    if (!name || typeof extension !== "object") {
      throw new Error("Invalid alerting extension.");
    }

    this.extensions.set(name, Object.freeze({ ...extension }));
    this.#record("ALERTING_EXTENSION_REGISTERED", { name });
    return { name, registered: true };
  }

  createAlert(input) {
    const definition = this.#resolveDefinition(input.definitionId);
    const now = this.clock();

    const evaluated = this.#evaluateInput(input, definition);
    if (!evaluated.triggered) {
      return {
        created: false,
        reason: "CONDITION_NOT_TRIGGERED",
        evaluatedAt: now.toISOString()
      };
    }

    const fingerprint = this.#fingerprint(definition, input);
    const existing = this.#findOpenByFingerprint(fingerprint);

    if (existing) {
      return this.#deduplicate(existing, input, definition);
    }

    if (this.#isSuppressed(definition, input, now)) {
      return this.#createSuppressedAlert(definition, input, fingerprint, now);
    }

    if (this.#isInCooldown(definition, fingerprint, now)) {
      return {
        created: false,
        reason: "COOLDOWN_ACTIVE",
        fingerprint,
        evaluatedAt: now.toISOString()
      };
    }

    const alert = this.#buildAlertInstance(definition, input, fingerprint, now);
    this.instances.set(alert.id, alert);
    this.correlationIndex.set(fingerprint, alert.id);

    this.#trackCooldown(definition, fingerprint, now);
    this.#record("ALERT_CREATED", alert);
    this.#emitTelemetry("alert.created", alert);

    this.#routeAlert(alert);
    this.#pushDashboard(alert);

    if (this.#shouldCreateIncident(alert)) {
      this.#prepareIncident(alert);
    }

    return alert;
  }

  acknowledgeAlert(alertId, actor, note = "") {
    const alert = this.#requireAlert(alertId);

    if (alert.status === "RESOLVED") {
      throw new Error("Resolved alerts cannot be acknowledged.");
    }

    const acknowledgement = Object.freeze({
      alertId,
      actor,
      note,
      acknowledgedAt: this.clock().toISOString()
    });

    const updated = Object.freeze({
      ...alert,
      status: "ACKNOWLEDGED",
      acknowledgedBy: actor,
      acknowledgedAt: acknowledgement.acknowledgedAt,
      lifecycle: [...alert.lifecycle, { state: "ACKNOWLEDGED", at: acknowledgement.acknowledgedAt, actor }]
    });

    this.instances.set(alertId, updated);
    this.acknowledgements.set(alertId, acknowledgement);
    this.#record("ALERT_ACKNOWLEDGED", acknowledgement);
    return updated;
  }

  resolveAlert(alertId, actor, resolution = {}) {
    const alert = this.#requireAlert(alertId);
    const resolvedAt = this.clock().toISOString();

    const record = Object.freeze({
      alertId,
      actor,
      reason: resolution.reason || "RESOLVED",
      details: resolution.details || {},
      resolvedAt
    });

    const updated = Object.freeze({
      ...alert,
      status: "RESOLVED",
      resolvedBy: actor,
      resolvedAt,
      resolution: record,
      lifecycle: [...alert.lifecycle, { state: "RESOLVED", at: resolvedAt, actor }]
    });

    this.instances.set(alertId, updated);
    this.resolutions.set(alertId, record);
    this.#record("ALERT_RESOLVED", record);
    this.#emitTelemetry("alert.resolved", updated);
    return updated;
  }

  silence(rule) {
    const normalized = this.#normalizeSilenceRule(rule);
    this.silenceRules.set(normalized.id, normalized);
    this.#record("ALERT_SILENCE_RULE_CREATED", normalized);
    return normalized;
  }

  addMaintenanceWindow(window) {
    const normalized = this.#normalizeMaintenanceWindow(window);
    this.maintenanceWindows.set(normalized.id, normalized);
    this.#record("ALERT_MAINTENANCE_WINDOW_CREATED", normalized);
    return normalized;
  }

  escalateAlert(alertId, reason = "MANUAL_ESCALATION") {
    const alert = this.#requireAlert(alertId);
    const policy = this.escalationPolicies.get(alert.escalationPolicyId);

    if (!policy) {
      return alert;
    }

    const nextLevel = Math.min(alert.escalationLevel + 1, policy.chain.length - 1);
    const escalatedAt = this.clock().toISOString();

    const updated = Object.freeze({
      ...alert,
      escalationLevel: nextLevel,
      status: "ESCALATED",
      lifecycle: [...alert.lifecycle, { state: "ESCALATED", at: escalatedAt, reason, level: nextLevel }]
    });

    this.instances.set(alertId, updated);
    this.#record("ALERT_ESCALATED", { alertId, level: nextLevel, reason });
    this.#deliver(updated, policy.chain[nextLevel]?.channels || [], "ESCALATION");
    return updated;
  }

  getAlert(alertId) {
    return this.instances.get(alertId) || null;
  }

  listAlerts(filter = {}) {
    return [...this.instances.values()].filter((alert) => this.#matches(alert, filter));
  }

  getDeliveryHistory(alertId) {
    return this.deliveryHistory.get(alertId) || [];
  }

  getDeliveryStatistics() {
    return [...this.deliveryStats.entries()].map(([channel, stats]) => ({
      channel,
      ...stats
    }));
  }

  evaluateThreshold(definitionId, value, context = {}) {
    return this.createAlert({
      definitionId,
      value,
      context,
      source: context.source || "SCORING_ENGINE",
      category: context.category || "THRESHOLD"
    });
  }

  evaluateSla(definitionId, actual, target, context = {}) {
    return this.createAlert({
      definitionId,
      value: actual,
      target,
      context,
      source: context.source || "SLA",
      category: "SLA"
    });
  }

  evaluateSlo(definitionId, actual, objective, context = {}) {
    return this.createAlert({
      definitionId,
      value: actual,
      target: objective,
      context,
      source: context.source || "SLO",
      category: "SLO"
    });
  }

  #normalizeDefinition(definition) {
    if (!definition?.id) {
      throw new Error("Alert definition id is required.");
    }

    return Object.freeze({
      id: definition.id,
      name: definition.name || definition.id,
      enabled: definition.enabled !== false,
      category: definition.category || "GENERAL",
      severity: definition.severity || "MEDIUM",
      priority: definition.priority || "P3",
      owner: definition.owner || "platform",
      templateId: definition.templateId || null,
      notificationPolicyId: definition.notificationPolicyId || "default",
      escalationPolicyId: definition.escalationPolicyId || null,
      threshold: definition.threshold,
      operator: definition.operator || ">=",
      cooldownMs: definition.cooldownMs || 0,
      deduplicationWindowMs: definition.deduplicationWindowMs || 300000,
      suppressionKeys: definition.suppressionKeys || [],
      correlationKeys: definition.correlationKeys || ["definitionId", "source"],
      incidentCreation: definition.incidentCreation === true,
      tags: Object.freeze({ ...(definition.tags || {}) }),
      metadata: Object.freeze({ ...(definition.metadata || {}) })
    });
  }

  #normalizeTemplate(template) {
    if (!template?.id) {
      throw new Error("Alert template id is required.");
    }

    return Object.freeze({
      id: template.id,
      title: template.title || "{{name}}",
      body: template.body || "{{severity}} alert generated by {{source}}",
      channels: template.channels || ["dashboard"],
      metadata: Object.freeze({ ...(template.metadata || {}) })
    });
  }

  #normalizePolicy(policy) {
    if (!policy?.id) {
      throw new Error("Notification policy id is required.");
    }

    return Object.freeze({
      id: policy.id,
      channels: policy.channels || ["dashboard"],
      retry: Object.freeze({
        attempts: policy.retry?.attempts ?? 3,
        backoffMs: policy.retry?.backoffMs ?? 1000,
        multiplier: policy.retry?.multiplier ?? 2
      }),
      guarantee: policy.guarantee || "AT_LEAST_ONCE",
      realTime: policy.realTime !== false,
      dashboard: policy.dashboard !== false
    });
  }

  #normalizeEscalationPolicy(policy) {
    if (!policy?.id) {
      throw new Error("Escalation policy id is required.");
    }

    return Object.freeze({
      id: policy.id,
      chain: Object.freeze(
        (policy.chain || []).map((level, index) =>
          Object.freeze({
            level: index,
            afterMs: level.afterMs || 0,
            owner: level.owner || null,
            channels: level.channels || []
          })
        )
      )
    });
  }

  #normalizeRoute(route) {
    if (!route?.id) {
      throw new Error("Alert route id is required.");
    }

    return Object.freeze({
      id: route.id,
      category: route.category || "*",
      severity: route.severity || "*",
      owner: route.owner || null,
      channels: route.channels || [],
      policyId: route.policyId || null
    });
  }

  #normalizeSilenceRule(rule) {
    if (!rule?.id) {
      throw new Error("Silence rule id is required.");
    }

    return Object.freeze({
      id: rule.id,
      enabled: rule.enabled !== false,
      definitionId: rule.definitionId || "*",
      category: rule.category || "*",
      severity: rule.severity || "*",
      startsAt: rule.startsAt,
      endsAt: rule.endsAt,
      reason: rule.reason || "SILENCED",
      createdBy: rule.createdBy || "system"
    });
  }

  #normalizeMaintenanceWindow(window) {
    if (!window?.id || !window.startsAt || !window.endsAt) {
      throw new Error("Maintenance window requires id, startsAt and endsAt.");
    }

    return Object.freeze({
      id: window.id,
      enabled: window.enabled !== false,
      scope: window.scope || "*",
      startsAt: window.startsAt,
      endsAt: window.endsAt,
      reason: window.reason || "MAINTENANCE"
    });
  }

  #resolveDefinition(definitionId) {
    const definition = this.definitions.get(definitionId);
    if (!definition) {
      throw new Error(`Alert definition not found: ${definitionId}`);
    }
    if (!definition.enabled) {
      throw new Error(`Alert definition disabled: ${definitionId}`);
    }
    return definition;
  }

  #evaluateInput(input, definition) {
    const value = input.value;
    const threshold = input.target ?? definition.threshold;

    if (threshold === undefined) {
      return { triggered: true };
    }

    const triggered = {
      ">": value > threshold,
      ">=": value >= threshold,
      "<": value < threshold,
      "<=": value <= threshold,
      "===": value === threshold,
      "!==": value !== threshold
    }[definition.operator];

    return { triggered: Boolean(triggered), value, threshold };
  }

  #buildAlertInstance(definition, input, fingerprint, now) {
    const id = `alert_${now.getTime()}_${++this.sequence}`;
    const template = definition.templateId ? this.templates.get(definition.templateId) : null;

    return Object.freeze({
      id,
      definitionId: definition.id,
      fingerprint,
      name: definition.name,
      title: this.#render(template?.title || definition.name, definition, input),
      body: this.#render(template?.body || `${definition.name} generated`, definition, input),
      source: input.source || "SCORING_ENGINE",
      category: input.category || definition.category,
      severity: input.severity || definition.severity,
      priority: input.priority || definition.priority,
      owner: input.owner || definition.owner,
      status: "OPEN",
      value: input.value,
      target: input.target ?? definition.threshold,
      context: Object.freeze({ ...(input.context || {}) }),
      tags: Object.freeze({ ...definition.tags, ...(input.tags || {}) }),
      notificationPolicyId: definition.notificationPolicyId,
      escalationPolicyId: definition.escalationPolicyId,
      escalationLevel: 0,
      incidentCreation: definition.incidentCreation,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      lifecycle: Object.freeze([{ state: "OPEN", at: now.toISOString() }]),
      delivery: Object.freeze({
        guaranteed: true,
        attempts: 0,
        delivered: false
      })
    });
  }

  #createSuppressedAlert(definition, input, fingerprint, now) {
    const alert = Object.freeze({
      ...this.#buildAlertInstance(definition, input, fingerprint, now),
      status: "SUPPRESSED"
    });

    this.suppressions.set(alert.id, alert);
    this.#record("ALERT_SUPPRESSED", alert);
    return alert;
  }

  #deduplicate(existing, input) {
    const updated = Object.freeze({
      ...existing,
      updatedAt: this.clock().toISOString(),
      duplicateCount: (existing.duplicateCount || 0) + 1,
      lastDuplicateContext: Object.freeze({ ...(input.context || {}) })
    });

    this.instances.set(existing.id, updated);
    this.#record("ALERT_DEDUPLICATED", { alertId: existing.id, duplicateCount: updated.duplicateCount });
    return updated;
  }

  #routeAlert(alert) {
    const matchingRoutes = [...this.routes.values()].filter(
      route =>
        (route.category === "*" || route.category === alert.category) &&
        (route.severity === "*" || route.severity === alert.severity)
    );

    const policy = this.policies.get(alert.notificationPolicyId) || this.#defaultPolicy();
    const channels = new Set(policy.channels);

    for (const route of matchingRoutes) {
      for (const channel of route.channels) {
        channels.add(channel);
      }
    }

    this.#deliver(alert, [...channels], "ALERT");
  }

  #deliver(alert, channels, reason) {
    const policy = this.policies.get(alert.notificationPolicyId) || this.#defaultPolicy();

    for (const channel of channels) {
      const provider = this.notificationProviders.get(channel);
      const result = this.#sendWithRetry(provider, channel, alert, policy, reason);
      this.#appendDelivery(alert.id, result);
      this.#updateStats(channel, result);
    }
  }

  #sendWithRetry(provider, channel, alert, policy, reason) {
    const startedAt = this.clock().toISOString();

    if (!provider) {
      return Object.freeze({
        channel,
        reason,
        success: false,
        attempts: 0,
        error: "PROVIDER_NOT_REGISTERED",
        startedAt,
        completedAt: this.clock().toISOString()
      });
    }

    let attempts = 0;
    let lastError = null;

    while (attempts < policy.retry.attempts) {
      attempts += 1;

      try {
        provider.send({
          channel,
          reason,
          alert,
          guarantee: policy.guarantee,
          sentAt: this.clock().toISOString()
        });

        return Object.freeze({
          channel,
          reason,
          success: true,
          attempts,
          startedAt,
          completedAt: this.clock().toISOString()
        });
      } catch (error) {
        lastError = error;
      }
    }

    return Object.freeze({
      channel,
      reason,
      success: false,
      attempts,
      error: lastError?.message || "DELIVERY_FAILED",
      startedAt,
      completedAt: this.clock().toISOString()
    });
  }

  #appendDelivery(alertId, result) {
    const history = this.deliveryHistory.get(alertId) || [];
    this.deliveryHistory.set(alertId, Object.freeze([...history, result]));
  }

  #updateStats(channel, result) {
    const current = this.deliveryStats.get(channel) || {
      sent: 0,
      failed: 0,
      attempts: 0,
      lastDeliveryAt: null
    };

    const next = Object.freeze({
      sent: current.sent + (result.success ? 1 : 0),
      failed: current.failed + (result.success ? 0 : 1),
      attempts: current.attempts + result.attempts,
      lastDeliveryAt: result.completedAt
    });

    this.deliveryStats.set(channel, next);
  }

  #fingerprint(definition, input) {
    const payload = definition.correlationKeys
      .map(key => `${key}:${input[key] ?? input.context?.[key] ?? definition[key] ?? ""}`)
      .join("|");

    return `${definition.id}:${payload}`;
  }

  #findOpenByFingerprint(fingerprint) {
    const alertId = this.correlationIndex.get(fingerprint);
    const alert = alertId ? this.instances.get(alertId) : null;
    return alert && alert.status !== "RESOLVED" ? alert : null;
  }

  #isSuppressed(definition, input, now) {
    return [...this.silenceRules.values()].some(rule => {
      if (!rule.enabled) return false;

      const active =
        new Date(rule.startsAt) <= now &&
        new Date(rule.endsAt) >= now;

      return (
        active &&
        (rule.definitionId === "*" || rule.definitionId === definition.id) &&
        (rule.category === "*" || rule.category === definition.category) &&
        (rule.severity === "*" || rule.severity === definition.severity)
      );
    }) || [...this.maintenanceWindows.values()].some(window => {
      if (!window.enabled) return false;

      return (
        new Date(window.startsAt) <= now &&
        new Date(window.endsAt) >= now &&
        (window.scope === "*" || window.scope === input.source)
      );
    });
  }

  #isInCooldown(definition, fingerprint, now) {
    if (!definition.cooldownMs) return false;

    const until = this.cooldowns.get(fingerprint);
    return until ? until > now.getTime() : false;
  }

  #trackCooldown(definition, fingerprint, now) {
    if (definition.cooldownMs) {
      this.cooldowns.set(fingerprint, now.getTime() + definition.cooldownMs);
    }
  }

  #shouldCreateIncident(alert) {
    return alert.incidentCreation === true && this.incidentProvider;
  }

  #prepareIncident(alert) {
    this.incidentProvider.createFromAlert({
      alertId: alert.id,
      severity: alert.severity,
      priority: alert.priority,
      owner: alert.owner,
      title: alert.title,
      body: alert.body,
      context: alert.context
    });

    this.#record("INCIDENT_CREATION_REQUESTED", { alertId: alert.id });
  }

  #pushDashboard(alert) {
    if (this.dashboardEngine?.publishAlert) {
      this.dashboardEngine.publishAlert(alert);
    }
  }

  #record(type, payload) {
    const event = Object.freeze({
      type,
      payload,
      at: this.clock().toISOString()
    });

    this.historyEngine?.record?.(event);
    this.auditEngine?.record?.(event);
    this.loggingEngine?.info?.(type, payload);
  }

  #emitTelemetry(metric, alert) {
    this.telemetryEngine?.emit?.(metric, {
      alertId: alert.id,
      severity: alert.severity,
      category: alert.category,
      owner: alert.owner
    });

    this.monitoringEngine?.recordSignal?.({
      metric,
      source: "ScoringEngineAlertingEngine",
      alertId: alert.id,
      severity: alert.severity
    });
  }

  #render(template, definition, input) {
    return String(template)
      .replaceAll("{{id}}", definition.id)
      .replaceAll("{{name}}", definition.name)
      .replaceAll("{{severity}}", input.severity || definition.severity)
      .replaceAll("{{priority}}", input.priority || definition.priority)
      .replaceAll("{{source}}", input.source || "SCORING_ENGINE")
      .replaceAll("{{value}}", String(input.value ?? ""))
      .replaceAll("{{target}}", String(input.target ?? definition.threshold ?? ""));
  }

  #matches(alert, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null || value === "*") return true;
      return alert[key] === value;
    });
  }

  #requireAlert(alertId) {
    const alert = this.instances.get(alertId);
    if (!alert) {
      throw new Error(`Alert not found: ${alertId}`);
    }
    return alert;
  }

  #defaultPolicy() {
    return Object.freeze({
      id: "default",
      channels: ["dashboard"],
      retry: Object.freeze({
        attempts: 3,
        backoffMs: 1000,
        multiplier: 2
      }),
      guarantee: "AT_LEAST_ONCE",
      realTime: true,
      dashboard: true
    });
  }
}