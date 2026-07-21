/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Enterprise Notification Management Bridge
 *
 * File:
 * src/components/enterprise/data/core/DataSourceNotificationBridge.js
 */

export class DataSourceNotificationBridge {
  constructor({
    alertingBridge = null,
    telemetryBridge = null,
    monitoringBridge = null,
    observabilityBridge = null,
    governanceBridge = null,
    securityBridge = null,
    auditBridge = null,
    queryEngine = null,
    pipelineEngine = null,
    executionGraphEngine = null,
    dependencyGraphEngine = null,
    lineageEngine = null,
    metadataEngine = null,
    catalogEngine = null,
    statisticsEngine = null,
    qualityEngine = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null,
    defaultRetryPolicy = {},
    defaultRateLimitPolicy = {}
  } = {}) {
    this.alertingBridge = alertingBridge;
    this.telemetryBridge = telemetryBridge;
    this.monitoringBridge = monitoringBridge;
    this.observabilityBridge = observabilityBridge;
    this.governanceBridge = governanceBridge;
    this.securityBridge = securityBridge;
    this.auditBridge = auditBridge;
    this.queryEngine = queryEngine;
    this.pipelineEngine = pipelineEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.lineageEngine = lineageEngine;
    this.metadataEngine = metadataEngine;
    this.catalogEngine = catalogEngine;
    this.statisticsEngine = statisticsEngine;
    this.qualityEngine = qualityEngine;

    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => `ntf_${Date.now()}_${Math.random().toString(36).slice(2)}`);

    this.notificationDefinitions = new Map();
    this.notificationTemplates = new Map();
    this.channelRegistry = new Map();
    this.providerRegistry = new Map();
    this.notificationQueue = [];
    this.notificationHistory = new Map();
    this.notificationTimeline = new Map();
    this.subscriptions = new Map();
    this.userPreferences = new Map();
    this.deliveryReceipts = new Map();
    this.deduplicationIndex = new Map();
    this.rateLimitState = new Map();
    this.providerHealth = new Map();

    this.defaultRetryPolicy = Object.freeze({
      maxAttempts: 5,
      baseDelayMs: 500,
      maxDelayMs: 30000,
      multiplier: 2,
      jitter: true,
      ...defaultRetryPolicy
    });

    this.defaultRateLimitPolicy = Object.freeze({
      maxPerMinute: 120,
      maxPerHour: 2000,
      ...defaultRateLimitPolicy
    });

    this.supportedChannels = Object.freeze([
      "email",
      "webhook",
      "rest_api",
      "event_bus",
      "push",
      "sms",
      "slack",
      "microsoft_teams",
      "discord",
      "custom"
    ]);
  }

  createExecutionContext(context = {}) {
    return Object.freeze({
      contextId: context.contextId || this.idGenerator(),
      tenantId: context.tenantId || "default",
      userId: context.userId || null,
      scope: context.scope || "datasource",
      source: context.source || "DataSourceNotificationBridge",
      correlationId: context.correlationId || this.idGenerator(),
      causationId: context.causationId || null,
      timestamp: this.clock().toISOString(),
      metadata: Object.freeze({ ...(context.metadata || {}) })
    });
  }

  registerNotificationDefinition(definition) {
    this.#assertObject(definition, "notification definition");
    this.#assertString(definition.type, "definition.type");

    const normalized = Object.freeze({
      type: definition.type,
      name: definition.name || definition.type,
      description: definition.description || "",
      defaultTemplateId: definition.defaultTemplateId || null,
      defaultChannels: Object.freeze([...(definition.defaultChannels || [])]),
      severity: definition.severity || "info",
      scope: definition.scope || "datasource",
      enabled: definition.enabled !== false,
      policies: Object.freeze({ ...(definition.policies || {}) }),
      metadata: Object.freeze({ ...(definition.metadata || {}) })
    });

    this.notificationDefinitions.set(normalized.type, normalized);
    return normalized;
  }

  registerTemplate(template) {
    this.#assertObject(template, "notification template");
    this.#assertString(template.id, "template.id");

    const normalized = Object.freeze({
      id: template.id,
      name: template.name || template.id,
      subject: template.subject || "",
      body: template.body || "",
      contentType: template.contentType || "text/plain",
      variables: Object.freeze([...(template.variables || [])]),
      locale: template.locale || "default",
      metadata: Object.freeze({ ...(template.metadata || {}) })
    });

    this.notificationTemplates.set(normalized.id, normalized);
    return normalized;
  }

  registerChannel(channel) {
    this.#assertObject(channel, "notification channel");
    this.#assertString(channel.id, "channel.id");
    this.#assertString(channel.type, "channel.type");

    if (!this.supportedChannels.includes(channel.type)) {
      throw new Error(`Unsupported notification channel type: ${channel.type}`);
    }

    const normalized = Object.freeze({
      id: channel.id,
      type: channel.type,
      providerId: channel.providerId || null,
      enabled: channel.enabled !== false,
      priority: Number.isFinite(channel.priority) ? channel.priority : 100,
      config: Object.freeze({ ...(channel.config || {}) }),
      rateLimitPolicy: Object.freeze({
        ...this.defaultRateLimitPolicy,
        ...(channel.rateLimitPolicy || {})
      }),
      metadata: Object.freeze({ ...(channel.metadata || {}) })
    });

    this.channelRegistry.set(normalized.id, normalized);
    return normalized;
  }

  registerProvider(provider) {
    this.#assertObject(provider, "notification provider");
    this.#assertString(provider.id, "provider.id");

    if (typeof provider.send !== "function") {
      throw new Error("Provider must expose a send(payload, context) function");
    }

    const normalized = Object.freeze({
      id: provider.id,
      name: provider.name || provider.id,
      supportedChannels: Object.freeze([...(provider.supportedChannels || [])]),
      send: provider.send,
      healthCheck: typeof provider.healthCheck === "function" ? provider.healthCheck : null,
      enabled: provider.enabled !== false,
      priority: Number.isFinite(provider.priority) ? provider.priority : 100,
      metadata: Object.freeze({ ...(provider.metadata || {}) })
    });

    this.providerRegistry.set(normalized.id, normalized);
    this.providerHealth.set(normalized.id, {
      healthy: true,
      checkedAt: this.clock().toISOString(),
      failures: 0
    });

    return normalized;
  }

  subscribe(subscription) {
    this.#assertObject(subscription, "subscription");
    this.#assertString(subscription.id, "subscription.id");
    this.#assertString(subscription.type, "subscription.type");

    const normalized = Object.freeze({
      id: subscription.id,
      type: subscription.type,
      userId: subscription.userId || null,
      tenantId: subscription.tenantId || "default",
      channels: Object.freeze([...(subscription.channels || [])]),
      filters: Object.freeze({ ...(subscription.filters || {}) }),
      enabled: subscription.enabled !== false,
      createdAt: this.clock().toISOString(),
      metadata: Object.freeze({ ...(subscription.metadata || {}) })
    });

    this.subscriptions.set(normalized.id, normalized);
    return normalized;
  }

  setUserPreferences(userId, preferences = {}) {
    this.#assertString(userId, "userId");

    const normalized = Object.freeze({
      userId,
      mutedTypes: Object.freeze([...(preferences.mutedTypes || [])]),
      mutedChannels: Object.freeze([...(preferences.mutedChannels || [])]),
      digestEnabled: Boolean(preferences.digestEnabled),
      quietHours: Object.freeze({ ...(preferences.quietHours || {}) }),
      escalationEnabled: preferences.escalationEnabled !== false,
      metadata: Object.freeze({ ...(preferences.metadata || {}) }),
      updatedAt: this.clock().toISOString()
    });

    this.userPreferences.set(userId, normalized);
    return normalized;
  }

  async notify(notificationRequest, rawContext = {}) {
    this.#assertObject(notificationRequest, "notification request");
    this.#assertString(notificationRequest.type, "notificationRequest.type");

    const context = this.createExecutionContext(rawContext);
    const definition = this.notificationDefinitions.get(notificationRequest.type);

    if (definition && definition.enabled === false) {
      return this.#createSuppressedResult(notificationRequest, context, "definition_disabled");
    }

    const notification = this.#buildNotification(notificationRequest, definition, context);

    if (this.#isSuppressed(notification, context)) {
      return this.#createSuppressedResult(notification, context, "policy_or_preference_suppression");
    }

    if (this.#isDuplicate(notification)) {
      return this.#createSuppressedResult(notification, context, "deduplicated");
    }

    const routes = this.#resolveRoutes(notification, definition, context);

    if (!routes.length) {
      return this.#createSuppressedResult(notification, context, "no_available_route");
    }

    this.#trackLifecycle(notification, "created", context);
    this.#emitEnterpriseEvent("notification.created", notification, context);

    if (notification.schedule?.deliverAt) {
      this.#enqueue(notification, routes, context);
      return this.#createQueuedResult(notification, context);
    }

    return this.#deliver(notification, routes, context);
  }

  async flushQueue({ limit = 100 } = {}) {
    const now = this.clock().getTime();
    const ready = [];
    const pending = [];

    for (const item of this.notificationQueue) {
      const deliverAt = item.notification.schedule?.deliverAt
        ? new Date(item.notification.schedule.deliverAt).getTime()
        : 0;

      if (ready.length < limit && deliverAt <= now) ready.push(item);
      else pending.push(item);
    }

    this.notificationQueue = pending;

    const results = [];
    for (const item of ready) {
      results.push(await this.#deliver(item.notification, item.routes, item.context));
    }

    return Object.freeze({
      processed: results.length,
      pending: this.notificationQueue.length,
      results: Object.freeze(results)
    });
  }

  acknowledge(notificationId, rawContext = {}) {
    const context = this.createExecutionContext(rawContext);
    const record = this.notificationHistory.get(notificationId);

    if (!record) throw new Error(`Notification not found: ${notificationId}`);

    const updated = Object.freeze({
      ...record,
      acknowledged: true,
      acknowledgedAt: this.clock().toISOString(),
      acknowledgedBy: context.userId
    });

    this.notificationHistory.set(notificationId, updated);
    this.#trackLifecycle(record.notification, "acknowledged", context);
    this.#emitEnterpriseEvent("notification.acknowledged", record.notification, context);

    return updated;
  }

  markAsRead(notificationId, rawContext = {}) {
    const context = this.createExecutionContext(rawContext);
    const record = this.notificationHistory.get(notificationId);

    if (!record) throw new Error(`Notification not found: ${notificationId}`);

    const updated = Object.freeze({
      ...record,
      read: true,
      readAt: this.clock().toISOString(),
      readBy: context.userId
    });

    this.notificationHistory.set(notificationId, updated);
    this.#trackLifecycle(record.notification, "read", context);
    this.#emitEnterpriseEvent("notification.read", record.notification, context);

    return updated;
  }

  getNotificationHistory(filter = {}) {
    return Object.freeze(
      [...this.notificationHistory.values()].filter((record) => {
        if (filter.type && record.notification.type !== filter.type) return false;
        if (filter.status && record.status !== filter.status) return false;
        if (filter.tenantId && record.context.tenantId !== filter.tenantId) return false;
        if (filter.userId && record.notification.recipient?.userId !== filter.userId) return false;
        return true;
      })
    );
  }

  getNotificationTimeline(notificationId) {
    return Object.freeze([...(this.notificationTimeline.get(notificationId) || [])]);
  }

  async checkProviderHealth(providerId = null) {
    const providers = providerId
      ? [this.providerRegistry.get(providerId)].filter(Boolean)
      : [...this.providerRegistry.values()];

    const results = [];

    for (const provider of providers) {
      let healthy = true;
      let details = null;

      try {
        if (provider.healthCheck) {
          details = await provider.healthCheck();
          healthy = details?.healthy !== false;
        }
      } catch (error) {
        healthy = false;
        details = { error: error.message };
      }

      const previous = this.providerHealth.get(provider.id) || { failures: 0 };

      const health = Object.freeze({
        healthy,
        checkedAt: this.clock().toISOString(),
        failures: healthy ? 0 : previous.failures + 1,
        details
      });

      this.providerHealth.set(provider.id, health);
      results.push(Object.freeze({ providerId: provider.id, ...health }));
    }

    return Object.freeze(results);
  }

  #buildNotification(request, definition, context) {
    const templateId = request.templateId || definition?.defaultTemplateId || null;
    const template = templateId ? this.notificationTemplates.get(templateId) : null;

    const variables = Object.freeze({
      ...(request.variables || {}),
      type: request.type,
      severity: request.severity || definition?.severity || "info",
      scope: request.scope || definition?.scope || context.scope,
      timestamp: context.timestamp,
      correlationId: context.correlationId
    });

    const rendered = template
      ? this.#renderTemplate(template, variables)
      : {
          subject: request.subject || request.title || request.type,
          body: request.body || request.message || "",
          contentType: request.contentType || "text/plain"
        };

    return Object.freeze({
      id: request.id || this.idGenerator(),
      type: request.type,
      title: request.title || rendered.subject,
      subject: rendered.subject,
      body: rendered.body,
      contentType: rendered.contentType,
      severity: request.severity || definition?.severity || "info",
      scope: request.scope || definition?.scope || context.scope,
      recipient: Object.freeze({ ...(request.recipient || {}) }),
      payload: Object.freeze({ ...(request.payload || {}) }),
      variables,
      channels: Object.freeze([...(request.channels || definition?.defaultChannels || [])]),
      policies: Object.freeze({
        ...(definition?.policies || {}),
        ...(request.policies || {})
      }),
      schedule: Object.freeze({ ...(request.schedule || {}) }),
      correlationKey: request.correlationKey || this.#deriveCorrelationKey(request, context),
      createdAt: this.clock().toISOString(),
      metadata: Object.freeze({ ...(request.metadata || {}) })
    });
  }

  #renderTemplate(template, variables) {
    const render = (value) =>
      String(value || "").replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key) => {
        const resolved = key.split(".").reduce((acc, part) => acc?.[part], variables);
        return resolved === undefined || resolved === null ? "" : String(resolved);
      });

    return Object.freeze({
      subject: render(template.subject),
      body: render(template.body),
      contentType: template.contentType
    });
  }

  #resolveRoutes(notification, definition, context) {
    const requestedChannels = notification.channels.length
      ? notification.channels
      : definition?.defaultChannels || [];

    const preference = notification.recipient?.userId
      ? this.userPreferences.get(notification.recipient.userId)
      : null;

    return requestedChannels
      .filter((channelId) => !preference?.mutedChannels?.includes(channelId))
      .map((channelId) => this.channelRegistry.get(channelId))
      .filter((channel) => channel && channel.enabled)
      .sort((a, b) => a.priority - b.priority)
      .map((channel) => {
        const provider = this.#selectProvider(channel, context);
        return provider
          ? Object.freeze({ channel, provider })
          : null;
      })
      .filter(Boolean);
  }

  #selectProvider(channel) {
    const direct = channel.providerId ? this.providerRegistry.get(channel.providerId) : null;

    if (direct && this.#isProviderUsable(direct, channel.type)) return direct;

    return [...this.providerRegistry.values()]
      .filter((provider) => this.#isProviderUsable(provider, channel.type))
      .sort((a, b) => a.priority - b.priority)[0] || null;
  }

  #isProviderUsable(provider, channelType) {
    const health = this.providerHealth.get(provider.id);

    return (
      provider.enabled &&
      provider.supportedChannels.includes(channelType) &&
      health?.healthy !== false
    );
  }

  async #deliver(notification, routes, context) {
    this.#trackLifecycle(notification, "delivery_started", context);

    const deliveries = [];

    for (const route of routes) {
      if (!this.#checkRateLimit(route.channel)) {
        deliveries.push(this.#deliveryResult(notification, route, "rate_limited", null));
        continue;
      }

      const result = await this.#deliverWithRetry(notification, route, context);
      deliveries.push(result);
    }

    const success = deliveries.some((delivery) => delivery.status === "delivered");
    const status = success ? "delivered" : "failed";

    const record = Object.freeze({
      notification,
      context,
      status,
      deliveries: Object.freeze(deliveries),
      acknowledged: false,
      read: false,
      createdAt: notification.createdAt,
      updatedAt: this.clock().toISOString()
    });

    this.notificationHistory.set(notification.id, record);
    this.deliveryReceipts.set(notification.id, Object.freeze(deliveries));

    this.#trackLifecycle(notification, status, context);
    this.#emitEnterpriseEvent(`notification.${status}`, notification, context);

    return Object.freeze({
      notificationId: notification.id,
      status,
      deliveries: Object.freeze(deliveries)
    });
  }

  async #deliverWithRetry(notification, route, context) {
    const retryPolicy = Object.freeze({
      ...this.defaultRetryPolicy,
      ...(notification.policies.retry || {})
    });

    let lastError = null;

    for (let attempt = 1; attempt <= retryPolicy.maxAttempts; attempt += 1) {
      try {
        const payload = this.#buildProviderPayload(notification, route, context, attempt);
        const response = await route.provider.send(payload, context);

        return this.#deliveryResult(notification, route, "delivered", {
          attempt,
          response,
          deliveredAt: this.clock().toISOString()
        });
      } catch (error) {
        lastError = error;
        this.#registerProviderFailure(route.provider.id);

        if (attempt < retryPolicy.maxAttempts) {
          await this.#delay(this.#computeBackoffDelay(retryPolicy, attempt));
        }
      }
    }

    return this.#deliveryResult(notification, route, "failed", {
      error: lastError?.message || "Unknown delivery error",
      failedAt: this.clock().toISOString()
    });
  }

  #buildProviderPayload(notification, route, context, attempt) {
    return Object.freeze({
      notificationId: notification.id,
      type: notification.type,
      severity: notification.severity,
      scope: notification.scope,
      channel: route.channel.type,
      channelId: route.channel.id,
      providerId: route.provider.id,
      recipient: notification.recipient,
      subject: notification.subject,
      body: notification.body,
      contentType: notification.contentType,
      payload: notification.payload,
      metadata: notification.metadata,
      attempt,
      context
    });
  }

  #deliveryResult(notification, route, status, details) {
    return Object.freeze({
      notificationId: notification.id,
      channelId: route.channel.id,
      channelType: route.channel.type,
      providerId: route.provider.id,
      status,
      details: Object.freeze({ ...(details || {}) }),
      timestamp: this.clock().toISOString()
    });
  }

  #enqueue(notification, routes, context) {
    this.notificationQueue.push(Object.freeze({ notification, routes, context }));
    this.#trackLifecycle(notification, "queued", context);
    this.#emitEnterpriseEvent("notification.queued", notification, context);
  }

  #createQueuedResult(notification, context) {
    const record = Object.freeze({
      notification,
      context,
      status: "queued",
      deliveries: Object.freeze([]),
      acknowledged: false,
      read: false,
      createdAt: notification.createdAt,
      updatedAt: this.clock().toISOString()
    });

    this.notificationHistory.set(notification.id, record);

    return Object.freeze({
      notificationId: notification.id,
      status: "queued",
      deliverAt: notification.schedule.deliverAt
    });
  }

  #createSuppressedResult(notification, context, reason) {
    const normalized = notification.id ? notification : {
      id: this.idGenerator(),
      type: notification.type || "unknown",
      createdAt: this.clock().toISOString()
    };

    this.#trackLifecycle(normalized, "suppressed", context);

    return Object.freeze({
      notificationId: normalized.id,
      status: "suppressed",
      reason
    });
  }

  #isSuppressed(notification) {
    const preference = notification.recipient?.userId
      ? this.userPreferences.get(notification.recipient.userId)
      : null;

    if (preference?.mutedTypes?.includes(notification.type)) return true;
    if (notification.policies?.suppressed === true) return true;

    return false;
  }

  #isDuplicate(notification) {
    const ttlMs = notification.policies?.deduplicationTtlMs ?? 60000;

    if (!notification.correlationKey || ttlMs <= 0) return false;

    const now = this.clock().getTime();
    const previous = this.deduplicationIndex.get(notification.correlationKey);

    if (previous && now - previous < ttlMs) return true;

    this.deduplicationIndex.set(notification.correlationKey, now);
    return false;
  }

  #deriveCorrelationKey(request, context) {
    return [
      context.tenantId,
      request.type,
      request.scope || context.scope,
      request.recipient?.userId || request.recipient?.email || "broadcast",
      request.payload?.entityId || request.payload?.dataSourceId || context.correlationId
    ].join(":");
  }

  #checkRateLimit(channel) {
    const now = this.clock().getTime();
    const key = channel.id;
    const state = this.rateLimitState.get(key) || [];

    const recent = state.filter((timestamp) => now - timestamp < 60000);

    if (recent.length >= channel.rateLimitPolicy.maxPerMinute) {
      this.rateLimitState.set(key, recent);
      return false;
    }

    recent.push(now);
    this.rateLimitState.set(key, recent);
    return true;
  }

  #registerProviderFailure(providerId) {
    const current = this.providerHealth.get(providerId) || {
      healthy: true,
      failures: 0,
      checkedAt: this.clock().toISOString()
    };

    const failures = current.failures + 1;

    this.providerHealth.set(providerId, Object.freeze({
      healthy: failures < 3,
      failures,
      checkedAt: this.clock().toISOString()
    }));
  }

  #computeBackoffDelay(policy, attempt) {
    const exponential = Math.min(
      policy.maxDelayMs,
      policy.baseDelayMs * Math.pow(policy.multiplier, attempt - 1)
    );

    if (!policy.jitter) return exponential;

    return Math.floor(exponential * (0.75 + Math.random() * 0.5));
  }

  #delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  #trackLifecycle(notification, status, context) {
    const entry = Object.freeze({
      notificationId: notification.id,
      status,
      timestamp: this.clock().toISOString(),
      context
    });

    const timeline = this.notificationTimeline.get(notification.id) || [];
    this.notificationTimeline.set(notification.id, Object.freeze([...timeline, entry]));

    this.#audit("notification.lifecycle", {
      notificationId: notification.id,
      type: notification.type,
      status,
      context
    });
  }

  #emitEnterpriseEvent(eventName, notification, context) {
    const event = Object.freeze({
      eventName,
      notificationId: notification.id,
      type: notification.type,
      severity: notification.severity,
      scope: notification.scope,
      timestamp: this.clock().toISOString(),
      context
    });

    this.telemetryBridge?.record?.(eventName, event);
    this.monitoringBridge?.record?.(eventName, event);
    this.observabilityBridge?.emit?.(eventName, event);
    this.alertingBridge?.ingestNotificationEvent?.(event);
    this.statisticsEngine?.recordNotificationEvent?.(event);
  }

  #audit(action, payload) {
    try {
      this.auditBridge?.record?.({
        action,
        payload,
        timestamp: this.clock().toISOString()
      });
    } catch (error) {
      this.logger?.warn?.("Notification audit bridge failure", error);
    }
  }

  #assertObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Invalid ${label}: expected object`);
    }
  }

  #assertString(value, label) {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`Invalid ${label}: expected non-empty string`);
    }
  }
}

export default DataSourceNotificationBridge;