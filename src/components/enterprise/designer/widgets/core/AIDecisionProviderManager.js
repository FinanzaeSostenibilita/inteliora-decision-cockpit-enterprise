/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * AIDecisionProviderManager
 *
 * Enterprise-grade manager for Decision Layer providers.
 * This component manages provider registration, discovery, resolution,
 * validation, configuration, lifecycle, metadata, health, metrics,
 * compatibility, serialization, import/export and query APIs.
 *
 * It does not execute decisions, workflows, policies, governance,
 * compliance, audit, approval, simulations, optimizations or orchestration.
 */

class AIDecisionProviderManager {
  constructor(options = {}) {
    this.managerId = options.managerId || this.#generateId("decision-provider-manager");
    this.version = options.version || "1.0.0";
    this.environment = options.environment || "production";
    this.tenantId = options.tenantId || "default";

    this.providers = new Map();
    this.providerAliases = new Map();
    this.providerConfigurations = new Map();
    this.providerMetrics = new Map();
    this.providerHealth = new Map();
    this.providerDependencies = new Map();
    this.providerEvents = [];
    this.providerCache = new Map();
    this.providerExtensions = new Map();
    this.providerPlugins = new Map();

    this.listeners = new Map();

    this.settings = Object.freeze({
      strictValidation: options.strictValidation !== false,
      cacheEnabled: options.cacheEnabled !== false,
      maxEventLogSize: options.maxEventLogSize || 5000,
      heartbeatTtlMs: options.heartbeatTtlMs || 60000,
      healthCheckTimeoutMs: options.healthCheckTimeoutMs || 5000,
      allowOverwrite: options.allowOverwrite === true,
      tenantIsolation: options.tenantIsolation !== false
    });

    this.state = {
      initializedAt: new Date().toISOString(),
      lastUpdatedAt: null,
      providerCount: 0,
      activeProviderCount: 0,
      unavailableProviderCount: 0
    };

    Object.seal(this);
  }

  registerProvider(providerDefinition) {
    const provider = this.#normalizeProvider(providerDefinition);
    this.#validateProvider(provider);

    if (this.providers.has(provider.id) && !this.settings.allowOverwrite) {
      throw new Error(`Provider already registered: ${provider.id}`);
    }

    this.providers.set(provider.id, Object.freeze(provider));
    this.providerConfigurations.set(provider.id, Object.freeze(provider.configuration || {}));
    this.providerMetrics.set(provider.id, this.#createEmptyMetrics(provider.id));
    this.providerHealth.set(provider.id, this.#createInitialHealth(provider.id, provider.status));
    this.providerDependencies.set(provider.id, Object.freeze(provider.dependencies || []));

    for (const alias of provider.aliases || []) {
      this.providerAliases.set(alias, provider.id);
    }

    this.#refreshState();
    this.#recordEvent("PROVIDER_REGISTERED", provider.id, {
      type: provider.type,
      category: provider.category,
      version: provider.version,
      tenantId: provider.tenantId
    });

    return this.getProvider(provider.id);
  }

  unregisterProvider(providerId) {
    const id = this.#resolveProviderId(providerId);

    if (!this.providers.has(id)) {
      throw new Error(`Provider not found: ${providerId}`);
    }

    const provider = this.providers.get(id);

    this.providers.delete(id);
    this.providerConfigurations.delete(id);
    this.providerMetrics.delete(id);
    this.providerHealth.delete(id);
    this.providerDependencies.delete(id);
    this.providerExtensions.delete(id);
    this.providerPlugins.delete(id);

    for (const [alias, mappedId] of this.providerAliases.entries()) {
      if (mappedId === id) {
        this.providerAliases.delete(alias);
      }
    }

    this.#invalidateCacheByProvider(id);
    this.#refreshState();
    this.#recordEvent("PROVIDER_UNREGISTERED", id, {
      name: provider.name,
      version: provider.version
    });

    return true;
  }

  getProvider(providerId) {
    const id = this.#resolveProviderId(providerId);
    const provider = this.providers.get(id);

    if (!provider) {
      return null;
    }

    return this.#clone(provider);
  }

  hasProvider(providerId) {
    return this.providers.has(this.#resolveProviderId(providerId));
  }

  listProviders(filters = {}) {
    const cacheKey = this.#cacheKey("listProviders", filters);

    if (this.settings.cacheEnabled && this.providerCache.has(cacheKey)) {
      return this.#clone(this.providerCache.get(cacheKey));
    }

    const result = Array.from(this.providers.values())
      .filter((provider) => this.#matchesFilters(provider, filters))
      .map((provider) => this.#clone(provider));

    if (this.settings.cacheEnabled) {
      this.providerCache.set(cacheKey, result);
    }

    return result;
  }

  searchProviders(query = "") {
    const normalizedQuery = String(query).trim().toLowerCase();

    if (!normalizedQuery) {
      return this.listProviders();
    }

    return Array.from(this.providers.values())
      .filter((provider) => {
        const searchable = [
          provider.id,
          provider.name,
          provider.type,
          provider.category,
          provider.description,
          ...(provider.tags || []),
          ...(provider.capabilities || []),
          ...(provider.features || [])
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedQuery);
      })
      .map((provider) => this.#clone(provider));
  }

  resolveProvider(criteria = {}) {
    const candidates = this.listProviders(criteria);

    if (candidates.length === 0) {
      return null;
    }

    return candidates
      .sort((a, b) => {
        const priorityA = Number(a.selectionMetadata?.priority || 0);
        const priorityB = Number(b.selectionMetadata?.priority || 0);
        return priorityB - priorityA;
      })[0];
  }

  updateProviderStatus(providerId, status, reason = null) {
    const id = this.#resolveProviderId(providerId);
    const provider = this.providers.get(id);

    if (!provider) {
      throw new Error(`Provider not found: ${providerId}`);
    }

    const updatedProvider = Object.freeze({
      ...provider,
      status,
      lifecycle: {
        ...provider.lifecycle,
        lastStatusChangeAt: new Date().toISOString(),
        lastStatusReason: reason
      }
    });

    this.providers.set(id, updatedProvider);
    this.#invalidateCacheByProvider(id);
    this.#refreshState();

    this.#recordEvent("PROVIDER_STATUS_UPDATED", id, { status, reason });

    return this.getProvider(id);
  }

  updateProviderConfiguration(providerId, configuration = {}) {
    const id = this.#resolveProviderId(providerId);

    if (!this.providers.has(id)) {
      throw new Error(`Provider not found: ${providerId}`);
    }

    const normalizedConfiguration = Object.freeze({
      ...this.providerConfigurations.get(id),
      ...configuration,
      updatedAt: new Date().toISOString()
    });

    this.providerConfigurations.set(id, normalizedConfiguration);
    this.#invalidateCacheByProvider(id);
    this.#recordEvent("PROVIDER_CONFIGURATION_UPDATED", id, {
      keys: Object.keys(configuration)
    });

    return this.#clone(normalizedConfiguration);
  }

  getProviderConfiguration(providerId) {
    const id = this.#resolveProviderId(providerId);
    return this.#clone(this.providerConfigurations.get(id) || {});
  }

  getProviderCapabilities(providerId) {
    const provider = this.getProvider(providerId);
    return provider ? this.#clone(provider.capabilities || []) : [];
  }

  getProviderFeatures(providerId) {
    const provider = this.getProvider(providerId);
    return provider ? this.#clone(provider.features || []) : [];
  }

  validateProvider(providerDefinition) {
    const provider = this.#normalizeProvider(providerDefinition);
    this.#validateProvider(provider);

    return {
      valid: true,
      providerId: provider.id,
      validatedAt: new Date().toISOString()
    };
  }

  validateCompatibility(providerId, requirements = {}) {
    const provider = this.getProvider(providerId);

    if (!provider) {
      return {
        compatible: false,
        reason: "PROVIDER_NOT_FOUND"
      };
    }

    const missingCapabilities = (requirements.capabilities || []).filter(
      (capability) => !(provider.capabilities || []).includes(capability)
    );

    const missingFeatures = (requirements.features || []).filter(
      (feature) => !(provider.features || []).includes(feature)
    );

    const incompatibleVersion =
      requirements.minVersion &&
      this.#compareVersions(provider.version, requirements.minVersion) < 0;

    return {
      compatible:
        missingCapabilities.length === 0 &&
        missingFeatures.length === 0 &&
        !incompatibleVersion,
      providerId: provider.id,
      missingCapabilities,
      missingFeatures,
      incompatibleVersion,
      checkedAt: new Date().toISOString()
    };
  }

  registerHeartbeat(providerId, payload = {}) {
    const id = this.#resolveProviderId(providerId);

    if (!this.providers.has(id)) {
      throw new Error(`Provider not found: ${providerId}`);
    }

    const health = {
      providerId: id,
      status: "healthy",
      available: true,
      lastHeartbeatAt: new Date().toISOString(),
      latencyMs: Number(payload.latencyMs || 0),
      load: Number(payload.load || 0),
      region: payload.region || null,
      message: payload.message || null
    };

    this.providerHealth.set(id, Object.freeze(health));
    this.#recordMetric(id, "heartbeat", payload);
    this.#recordEvent("PROVIDER_HEARTBEAT", id, health);

    return this.#clone(health);
  }

  getProviderHealth(providerId) {
    const id = this.#resolveProviderId(providerId);
    const health = this.providerHealth.get(id);

    if (!health) {
      return null;
    }

    const lastHeartbeat = health.lastHeartbeatAt
      ? new Date(health.lastHeartbeatAt).getTime()
      : 0;

    const expired =
      lastHeartbeat > 0 &&
      Date.now() - lastHeartbeat > this.settings.heartbeatTtlMs;

    return {
      ...this.#clone(health),
      available: health.available && !expired,
      heartbeatExpired: expired
    };
  }

  listProviderHealth() {
    return Array.from(this.providers.keys()).map((providerId) =>
      this.getProviderHealth(providerId)
    );
  }

  recordProviderMetric(providerId, metricName, value, metadata = {}) {
    const id = this.#resolveProviderId(providerId);

    if (!this.providers.has(id)) {
      throw new Error(`Provider not found: ${providerId}`);
    }

    this.#recordMetric(id, metricName, {
      value,
      metadata
    });

    return this.getProviderMetrics(id);
  }

  getProviderMetrics(providerId) {
    const id = this.#resolveProviderId(providerId);
    return this.#clone(this.providerMetrics.get(id) || this.#createEmptyMetrics(id));
  }

  registerExtension(providerId, extensionDefinition = {}) {
    const id = this.#resolveProviderId(providerId);

    if (!this.providers.has(id)) {
      throw new Error(`Provider not found: ${providerId}`);
    }

    const extension = Object.freeze({
      id: extensionDefinition.id || this.#generateId("provider-extension"),
      providerId: id,
      name: extensionDefinition.name || "Unnamed Extension",
      type: extensionDefinition.type || "generic",
      version: extensionDefinition.version || "1.0.0",
      metadata: extensionDefinition.metadata || {},
      registeredAt: new Date().toISOString()
    });

    const current = this.providerExtensions.get(id) || [];
    this.providerExtensions.set(id, Object.freeze([...current, extension]));

    this.#recordEvent("PROVIDER_EXTENSION_REGISTERED", id, extension);

    return this.#clone(extension);
  }

  registerPlugin(providerId, pluginDefinition = {}) {
    const id = this.#resolveProviderId(providerId);

    if (!this.providers.has(id)) {
      throw new Error(`Provider not found: ${providerId}`);
    }

    const plugin = Object.freeze({
      id: pluginDefinition.id || this.#generateId("provider-plugin"),
      providerId: id,
      name: pluginDefinition.name || "Unnamed Plugin",
      version: pluginDefinition.version || "1.0.0",
      category: pluginDefinition.category || "generic",
      metadata: pluginDefinition.metadata || {},
      registeredAt: new Date().toISOString()
    });

    const current = this.providerPlugins.get(id) || [];
    this.providerPlugins.set(id, Object.freeze([...current, plugin]));

    this.#recordEvent("PROVIDER_PLUGIN_REGISTERED", id, plugin);

    return this.#clone(plugin);
  }

  exportProviders() {
    return {
      managerId: this.managerId,
      version: this.version,
      environment: this.environment,
      tenantId: this.tenantId,
      exportedAt: new Date().toISOString(),
      providers: this.listProviders(),
      configurations: Array.from(this.providerConfigurations.entries()),
      health: Array.from(this.providerHealth.entries()),
      metrics: Array.from(this.providerMetrics.entries()),
      dependencies: Array.from(this.providerDependencies.entries()),
      extensions: Array.from(this.providerExtensions.entries()),
      plugins: Array.from(this.providerPlugins.entries())
    };
  }

  importProviders(payload = {}) {
    if (!Array.isArray(payload.providers)) {
      throw new Error("Invalid provider import payload");
    }

    const imported = [];

    for (const provider of payload.providers) {
      imported.push(this.registerProvider(provider));
    }

    this.#recordEvent("PROVIDERS_IMPORTED", this.managerId, {
      count: imported.length
    });

    return imported;
  }

  serialize() {
    return JSON.stringify(this.exportProviders());
  }

  static deserialize(serializedPayload, options = {}) {
    const payload =
      typeof serializedPayload === "string"
        ? JSON.parse(serializedPayload)
        : serializedPayload;

    const manager = new AIDecisionProviderManager({
      ...options,
      managerId: payload.managerId,
      version: payload.version,
      environment: payload.environment,
      tenantId: payload.tenantId
    });

    manager.importProviders(payload);

    return manager;
  }

  on(eventName, listener) {
    if (typeof listener !== "function") {
      throw new Error("Listener must be a function");
    }

    const listeners = this.listeners.get(eventName) || [];
    this.listeners.set(eventName, [...listeners, listener]);

    return () => this.off(eventName, listener);
  }

  off(eventName, listener) {
    const listeners = this.listeners.get(eventName) || [];
    this.listeners.set(
      eventName,
      listeners.filter((registeredListener) => registeredListener !== listener)
    );
  }

  getEvents(filters = {}) {
    return this.providerEvents
      .filter((event) => {
        if (filters.type && event.type !== filters.type) return false;
        if (filters.providerId && event.providerId !== filters.providerId) return false;
        return true;
      })
      .map((event) => this.#clone(event));
  }

  getState() {
    return this.#clone(this.state);
  }

  clearCache() {
    this.providerCache.clear();
    this.#recordEvent("PROVIDER_CACHE_CLEARED", this.managerId, {});
    return true;
  }

  getSDK() {
    return Object.freeze({
      registerProvider: this.registerProvider.bind(this),
      unregisterProvider: this.unregisterProvider.bind(this),
      getProvider: this.getProvider.bind(this),
      listProviders: this.listProviders.bind(this),
      searchProviders: this.searchProviders.bind(this),
      resolveProvider: this.resolveProvider.bind(this),
      validateProvider: this.validateProvider.bind(this),
      validateCompatibility: this.validateCompatibility.bind(this),
      getProviderHealth: this.getProviderHealth.bind(this),
      getProviderMetrics: this.getProviderMetrics.bind(this)
    });
  }

  #normalizeProvider(provider = {}) {
    const now = new Date().toISOString();

    return {
      id: provider.id || this.#generateId("decision-provider"),
      name: provider.name || provider.id || "Unnamed Decision Provider",
      description: provider.description || "",
      type: provider.type || "generic",
      category: provider.category || "decision-support",
      version: provider.version || "1.0.0",
      status: provider.status || "registered",
      tenantId: provider.tenantId || this.tenantId,
      aliases: Array.isArray(provider.aliases) ? provider.aliases : [],
      tags: Array.isArray(provider.tags) ? provider.tags : [],
      capabilities: Array.isArray(provider.capabilities) ? provider.capabilities : [],
      features: Array.isArray(provider.features) ? provider.features : [],
      configuration: provider.configuration || {},
      compatibility: provider.compatibility || {},
      dependencies: Array.isArray(provider.dependencies) ? provider.dependencies : [],
      references: Array.isArray(provider.references) ? provider.references : [],
      selectionMetadata: provider.selectionMetadata || {},
      security: provider.security || {},
      authenticationMetadata: provider.authenticationMetadata || {},
      authorizationMetadata: provider.authorizationMetadata || {},
      isolation: provider.isolation || {
        tenantScoped: true,
        executionScoped: false,
        dataScoped: true
      },
      failoverMetadata: provider.failoverMetadata || {},
      loadMetadata: provider.loadMetadata || {},
      loggingMetadata: provider.loggingMetadata || {},
      metadata: provider.metadata || {},
      lifecycle: {
        registeredAt: provider.lifecycle?.registeredAt || now,
        updatedAt: now,
        lastStatusChangeAt: provider.lifecycle?.lastStatusChangeAt || now,
        deprecatedAt: provider.lifecycle?.deprecatedAt || null,
        retiredAt: provider.lifecycle?.retiredAt || null
      }
    };
  }

  #validateProvider(provider) {
    const errors = [];

    if (!provider.id || typeof provider.id !== "string") errors.push("id");
    if (!provider.name || typeof provider.name !== "string") errors.push("name");
    if (!provider.type || typeof provider.type !== "string") errors.push("type");
    if (!provider.category || typeof provider.category !== "string") errors.push("category");
    if (!provider.version || typeof provider.version !== "string") errors.push("version");

    if (this.settings.tenantIsolation && !provider.tenantId) {
      errors.push("tenantId");
    }

    if (errors.length > 0) {
      throw new Error(`Invalid provider definition. Missing or invalid: ${errors.join(", ")}`);
    }

    return true;
  }

  #matchesFilters(provider, filters) {
    if (filters.id && provider.id !== filters.id) return false;
    if (filters.type && provider.type !== filters.type) return false;
    if (filters.category && provider.category !== filters.category) return false;
    if (filters.status && provider.status !== filters.status) return false;
    if (filters.tenantId && provider.tenantId !== filters.tenantId) return false;

    if (filters.capability && !(provider.capabilities || []).includes(filters.capability)) {
      return false;
    }

    if (filters.feature && !(provider.features || []).includes(filters.feature)) {
      return false;
    }

    if (filters.tag && !(provider.tags || []).includes(filters.tag)) {
      return false;
    }

    return true;
  }

  #resolveProviderId(providerIdOrAlias) {
    return this.providerAliases.get(providerIdOrAlias) || providerIdOrAlias;
  }

  #createInitialHealth(providerId, status) {
    return Object.freeze({
      providerId,
      status: status === "active" ? "healthy" : "unknown",
      available: status === "active",
      lastHeartbeatAt: null,
      latencyMs: 0,
      load: 0,
      region: null,
      message: null
    });
  }

  #createEmptyMetrics(providerId) {
    return Object.freeze({
      providerId,
      heartbeatCount: 0,
      metricCount: 0,
      lastMetricAt: null,
      values: {}
    });
  }

  #recordMetric(providerId, metricName, payload = {}) {
    const current = this.providerMetrics.get(providerId) || this.#createEmptyMetrics(providerId);

    const updated = {
      providerId,
      heartbeatCount:
        metricName === "heartbeat"
          ? current.heartbeatCount + 1
          : current.heartbeatCount,
      metricCount: current.metricCount + 1,
      lastMetricAt: new Date().toISOString(),
      values: {
        ...current.values,
        [metricName]: {
          value: payload.value ?? null,
          metadata: payload.metadata || payload,
          recordedAt: new Date().toISOString()
        }
      }
    };

    this.providerMetrics.set(providerId, Object.freeze(updated));
  }

  #recordEvent(type, providerId, payload) {
    const event = Object.freeze({
      id: this.#generateId("provider-event"),
      type,
      providerId,
      tenantId: this.tenantId,
      payload: this.#clone(payload),
      timestamp: new Date().toISOString()
    });

    this.providerEvents.push(event);

    if (this.providerEvents.length > this.settings.maxEventLogSize) {
      this.providerEvents.shift();
    }

    const listeners = this.listeners.get(type) || [];
    for (const listener of listeners) {
      listener(this.#clone(event));
    }

    const globalListeners = this.listeners.get("*") || [];
    for (const listener of globalListeners) {
      listener(this.#clone(event));
    }
  }

  #refreshState() {
    const providers = Array.from(this.providers.values());

    this.state = {
      ...this.state,
      lastUpdatedAt: new Date().toISOString(),
      providerCount: providers.length,
      activeProviderCount: providers.filter((provider) => provider.status === "active").length,
      unavailableProviderCount: providers.filter(
        (provider) =>
          provider.status === "disabled" ||
          provider.status === "retired" ||
          provider.status === "unavailable"
      ).length
    };
  }

  #invalidateCacheByProvider(providerId) {
    for (const key of this.providerCache.keys()) {
      if (key.includes(providerId) || key.startsWith("listProviders")) {
        this.providerCache.delete(key);
      }
    }
  }

  #cacheKey(scope, payload) {
    return `${scope}:${JSON.stringify(payload)}`;
  }

  #compareVersions(versionA, versionB) {
    const a = String(versionA).split(".").map(Number);
    const b = String(versionB).split(".").map(Number);
    const length = Math.max(a.length, b.length);

    for (let index = 0; index < length; index += 1) {
      const valueA = a[index] || 0;
      const valueB = b[index] || 0;

      if (valueA > valueB) return 1;
      if (valueA < valueB) return -1;
    }

    return 0;
  }

  #generateId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIDecisionProviderManager;