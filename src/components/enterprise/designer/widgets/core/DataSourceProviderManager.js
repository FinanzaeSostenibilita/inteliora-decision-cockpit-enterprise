/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceProviderManager.js
 * Path: src/components/enterprise/data/core/DataSourceProviderManager.js
 *
 * Enterprise manager for datasource providers.
 */

export class DataSourceProviderManager {
  constructor({
    registry,
    factory,
    lifecycleManager = null,
    adapterManager = null,
    connectorManager = null,
    eventBus = null,
    logger = console,
    config = {}
  } = {}) {
    if (!registry) {
      throw new Error("DataSourceProviderManager requires a provider registry instance.");
    }

    if (!factory) {
      throw new Error("DataSourceProviderManager requires a provider factory instance.");
    }

    this.registry = registry;
    this.factory = factory;
    this.lifecycleManager = lifecycleManager;
    this.adapterManager = adapterManager;
    this.connectorManager = connectorManager;
    this.eventBus = eventBus;
    this.logger = logger;

    this.config = {
      enableHotReload: true,
      enableHealthChecks: true,
      enableFailover: true,
      enableLazyLoading: true,
      healthCheckTimeout: 5000,
      compatibilityMode: "strict",
      ...config
    };

    this.providers = new Map();
    this.activeProviders = new Map();
    this.providerMetadata = new Map();
    this.providerCapabilities = new Map();
    this.providerDependencies = new Map();
    this.providerHealth = new Map();
    this.providerPriorities = new Map();
    this.providerVersions = new Map();
    this.providerLoaders = new Map();
    this.providerConfigurations = new Map();

    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) {
      return this;
    }

    await this.discoverProviders();
    await this.loadEagerProviders();

    this.initialized = true;

    this.dispatch("providerManager:initialized", {
      totalProviders: this.providers.size,
      activeProviders: this.activeProviders.size
    });

    return this;
  }

  async registerProvider(providerDefinition) {
    this.validateProviderDefinition(providerDefinition);

    const {
      id,
      type,
      version,
      priority = 100,
      metadata = {},
      capabilities = {},
      dependencies = [],
      config = {},
      lazy = true,
      loader = null
    } = providerDefinition;

    if (this.providers.has(id)) {
      throw new Error(`Provider already registered: ${id}`);
    }

    this.verifyCompatibility(providerDefinition);
    this.resolveDependencies(dependencies);

    this.providers.set(id, {
      id,
      type,
      version,
      lazy,
      loader,
      definition: providerDefinition,
      instance: null,
      status: lazy ? "registered" : "pending"
    });

    this.providerMetadata.set(id, metadata);
    this.providerCapabilities.set(id, capabilities);
    this.providerDependencies.set(id, dependencies);
    this.providerPriorities.set(id, priority);
    this.providerVersions.set(id, version);
    this.providerConfigurations.set(id, config);

    if (loader) {
      this.providerLoaders.set(id, loader);
    }

    if (this.registry?.register) {
      this.registry.register(id, providerDefinition);
    }

    this.dispatch("provider:registered", { id, type, version });

    if (!lazy || !this.config.enableLazyLoading) {
      await this.loadProvider(id);
    }

    return this.getProviderRecord(id);
  }

  async unregisterProvider(providerId) {
    this.assertProviderExists(providerId);

    if (this.activeProviders.has(providerId)) {
      await this.deactivateProvider(providerId);
    }

    this.providers.delete(providerId);
    this.providerMetadata.delete(providerId);
    this.providerCapabilities.delete(providerId);
    this.providerDependencies.delete(providerId);
    this.providerHealth.delete(providerId);
    this.providerPriorities.delete(providerId);
    this.providerVersions.delete(providerId);
    this.providerLoaders.delete(providerId);
    this.providerConfigurations.delete(providerId);

    if (this.registry?.unregister) {
      this.registry.unregister(providerId);
    }

    this.dispatch("provider:unregistered", { id: providerId });

    return true;
  }

  async loadProvider(providerId) {
    this.assertProviderExists(providerId);

    const record = this.providers.get(providerId);

    if (record.instance) {
      return record.instance;
    }

    record.status = "loading";

    try {
      const providerDefinition = await this.resolveProviderDefinition(record);

      const instance = this.factory.createProvider
        ? this.factory.createProvider(providerDefinition, this.buildInjectionContext(providerId))
        : this.factory.create(providerDefinition, this.buildInjectionContext(providerId));

      if (!instance) {
        throw new Error(`Factory failed to create provider instance: ${providerId}`);
      }

      this.validateProviderInstance(providerId, instance);

      record.instance = instance;
      record.status = "loaded";

      this.dispatch("provider:loaded", { id: providerId });

      return instance;
    } catch (error) {
      record.status = "failed";
      this.dispatch("provider:loadFailed", { id: providerId, error });
      throw error;
    }
  }

  async activateProvider(providerId) {
    this.assertProviderExists(providerId);

    const provider = await this.loadProvider(providerId);

    if (this.activeProviders.has(providerId)) {
      return provider;
    }

    await this.initializeProviderLifecycle(providerId, provider);

    if (provider.activate) {
      await provider.activate(this.getProviderConfiguration(providerId));
    }

    this.activeProviders.set(providerId, provider);

    const health = await this.checkProviderHealth(providerId);
    this.providerHealth.set(providerId, health);

    this.dispatch("provider:activated", {
      id: providerId,
      health
    });

    return provider;
  }

  async deactivateProvider(providerId) {
    this.assertProviderExists(providerId);

    const provider = this.activeProviders.get(providerId);

    if (!provider) {
      return true;
    }

    if (provider.deactivate) {
      await provider.deactivate();
    }

    if (this.lifecycleManager?.destroy) {
      await this.lifecycleManager.destroy(providerId);
    }

    this.activeProviders.delete(providerId);

    const record = this.providers.get(providerId);
    if (record) {
      record.status = "deactivated";
    }

    this.dispatch("provider:deactivated", { id: providerId });

    return true;
  }

  async reloadProvider(providerId) {
    if (!this.config.enableHotReload) {
      throw new Error("Provider hot reload is disabled.");
    }

    this.assertProviderExists(providerId);

    const wasActive = this.activeProviders.has(providerId);

    if (wasActive) {
      await this.deactivateProvider(providerId);
    }

    const record = this.providers.get(providerId);
    record.instance = null;
    record.status = "registered";

    const provider = await this.loadProvider(providerId);

    if (wasActive) {
      await this.activateProvider(providerId);
    }

    this.dispatch("provider:reloaded", { id: providerId });

    return provider;
  }

  async discoverProviders() {
    if (!this.registry?.discover) {
      return [];
    }

    const discoveredProviders = await this.registry.discover();

    for (const providerDefinition of discoveredProviders) {
      if (!this.providers.has(providerDefinition.id)) {
        await this.registerProvider(providerDefinition);
      }
    }

    this.dispatch("providers:discovered", {
      count: discoveredProviders.length
    });

    return discoveredProviders;
  }

  async loadEagerProviders() {
    const eagerProviders = [...this.providers.values()].filter(
      provider => provider.lazy === false
    );

    for (const provider of eagerProviders) {
      await this.loadProvider(provider.id);
    }

    return eagerProviders.length;
  }

  async checkProviderHealth(providerId) {
    this.assertProviderExists(providerId);

    if (!this.config.enableHealthChecks) {
      return {
        status: "unknown",
        checkedAt: new Date().toISOString(),
        reason: "health-check-disabled"
      };
    }

    const provider = await this.loadProvider(providerId);

    const startedAt = Date.now();

    try {
      const result = provider.healthCheck
        ? await this.withTimeout(
            provider.healthCheck(),
            this.config.healthCheckTimeout,
            `Health check timeout for provider: ${providerId}`
          )
        : { status: "healthy" };

      const health = {
        status: result.status || "healthy",
        details: result.details || {},
        latency: Date.now() - startedAt,
        checkedAt: new Date().toISOString()
      };

      this.providerHealth.set(providerId, health);

      this.dispatch("provider:healthChecked", {
        id: providerId,
        health
      });

      return health;
    } catch (error) {
      const health = {
        status: "unhealthy",
        error: error.message,
        latency: Date.now() - startedAt,
        checkedAt: new Date().toISOString()
      };

      this.providerHealth.set(providerId, health);

      this.dispatch("provider:unhealthy", {
        id: providerId,
        health
      });

      return health;
    }
  }

  async checkAllProvidersHealth() {
    const results = {};

    for (const providerId of this.providers.keys()) {
      results[providerId] = await this.checkProviderHealth(providerId);
    }

    return results;
  }

  async getBestProvider(criteria = {}) {
    const candidates = [...this.providers.keys()]
      .filter(providerId => this.matchesCriteria(providerId, criteria))
      .sort((a, b) => this.getProviderPriority(a) - this.getProviderPriority(b));

    for (const providerId of candidates) {
      const health = await this.checkProviderHealth(providerId);

      if (health.status === "healthy") {
        return this.activateProvider(providerId);
      }
    }

    if (this.config.enableFailover) {
      return this.resolveFailoverProvider(criteria);
    }

    throw new Error("No healthy provider available for the requested criteria.");
  }

  async resolveFailoverProvider(criteria = {}) {
    const fallbackCandidates = [...this.providers.keys()]
      .filter(providerId => this.matchesCriteria(providerId, criteria))
      .sort((a, b) => this.getProviderPriority(a) - this.getProviderPriority(b));

    for (const providerId of fallbackCandidates) {
      try {
        return await this.activateProvider(providerId);
      } catch (error) {
        this.logger.warn?.(`Failover candidate failed: ${providerId}`, error);
      }
    }

    throw new Error("Provider failover failed. No usable provider available.");
  }

  getProvider(providerId) {
    this.assertProviderExists(providerId);
    return this.providers.get(providerId)?.instance || null;
  }

  getActiveProvider(providerId) {
    return this.activeProviders.get(providerId) || null;
  }

  getProviderRecord(providerId) {
    this.assertProviderExists(providerId);

    const record = this.providers.get(providerId);

    return {
      id: record.id,
      type: record.type,
      version: record.version,
      lazy: record.lazy,
      status: record.status,
      active: this.activeProviders.has(providerId),
      metadata: this.getProviderMetadata(providerId),
      capabilities: this.getProviderCapabilities(providerId),
      dependencies: this.getProviderDependencies(providerId),
      priority: this.getProviderPriority(providerId),
      health: this.providerHealth.get(providerId) || null,
      configuration: this.getProviderConfiguration(providerId)
    };
  }

  getAllProviders() {
    return [...this.providers.keys()].map(providerId =>
      this.getProviderRecord(providerId)
    );
  }

  getActiveProviders() {
    return [...this.activeProviders.keys()].map(providerId =>
      this.getProviderRecord(providerId)
    );
  }

  getProviderMetadata(providerId) {
    return this.providerMetadata.get(providerId) || {};
  }

  getProviderCapabilities(providerId) {
    return this.providerCapabilities.get(providerId) || {};
  }

  getProviderDependencies(providerId) {
    return this.providerDependencies.get(providerId) || [];
  }

  getProviderConfiguration(providerId) {
    return this.providerConfigurations.get(providerId) || {};
  }

  updateProviderConfiguration(providerId, configuration = {}) {
    this.assertProviderExists(providerId);

    const current = this.getProviderConfiguration(providerId);

    this.providerConfigurations.set(providerId, {
      ...current,
      ...configuration
    });

    const activeProvider = this.getActiveProvider(providerId);

    if (activeProvider?.configure) {
      activeProvider.configure(this.getProviderConfiguration(providerId));
    }

    this.dispatch("provider:configurationUpdated", {
      id: providerId,
      configuration: this.getProviderConfiguration(providerId)
    });

    return this.getProviderConfiguration(providerId);
  }

  getProviderPriority(providerId) {
    return this.providerPriorities.get(providerId) ?? 100;
  }

  setProviderPriority(providerId, priority) {
    this.assertProviderExists(providerId);

    if (!Number.isFinite(priority)) {
      throw new Error("Provider priority must be a finite number.");
    }

    this.providerPriorities.set(providerId, priority);

    this.dispatch("provider:priorityUpdated", {
      id: providerId,
      priority
    });

    return priority;
  }

  hasProvider(providerId) {
    return this.providers.has(providerId);
  }

  isProviderActive(providerId) {
    return this.activeProviders.has(providerId);
  }

  matchesCriteria(providerId, criteria = {}) {
    const record = this.getProviderRecord(providerId);

    if (criteria.type && record.type !== criteria.type) {
      return false;
    }

    if (criteria.capability) {
      return Boolean(record.capabilities?.[criteria.capability]);
    }

    if (Array.isArray(criteria.capabilities)) {
      return criteria.capabilities.every(capability =>
        Boolean(record.capabilities?.[capability])
      );
    }

    if (criteria.minVersion) {
      return this.compareVersions(record.version, criteria.minVersion) >= 0;
    }

    return true;
  }

  validateProviderDefinition(definition) {
    if (!definition || typeof definition !== "object") {
      throw new Error("Provider definition must be an object.");
    }

    if (!definition.id || typeof definition.id !== "string") {
      throw new Error("Provider definition requires a string id.");
    }

    if (!definition.type || typeof definition.type !== "string") {
      throw new Error(`Provider ${definition.id} requires a string type.`);
    }

    if (!definition.version || typeof definition.version !== "string") {
      throw new Error(`Provider ${definition.id} requires a string version.`);
    }

    if (
      definition.loader &&
      typeof definition.loader !== "function"
    ) {
      throw new Error(`Provider ${definition.id} loader must be a function.`);
    }

    return true;
  }

  validateProviderInstance(providerId, instance) {
    if (!instance || typeof instance !== "object") {
      throw new Error(`Provider instance is invalid: ${providerId}`);
    }

    const requiredMethods = ["connect", "disconnect"];

    for (const method of requiredMethods) {
      if (typeof instance[method] !== "function") {
        throw new Error(
          `Provider ${providerId} must implement method: ${method}`
        );
      }
    }

    return true;
  }

  verifyCompatibility(definition) {
    const requiredPlatformVersion = definition.compatibility?.platformVersion;

    if (!requiredPlatformVersion) {
      return true;
    }

    const currentVersion = this.config.platformVersion || "2.0.0";

    const compatible =
      this.compareVersions(currentVersion, requiredPlatformVersion) >= 0;

    if (!compatible && this.config.compatibilityMode === "strict") {
      throw new Error(
        `Provider ${definition.id} requires platform version ${requiredPlatformVersion}, current version is ${currentVersion}.`
      );
    }

    return compatible;
  }

  resolveDependencies(dependencies = []) {
    for (const dependency of dependencies) {
      if (dependency.type === "provider" && !this.providers.has(dependency.id)) {
        if (dependency.required !== false) {
          throw new Error(
            `Missing required provider dependency: ${dependency.id}`
          );
        }
      }

      if (
        dependency.type === "adapter" &&
        this.adapterManager?.hasAdapter &&
        !this.adapterManager.hasAdapter(dependency.id)
      ) {
        if (dependency.required !== false) {
          throw new Error(`Missing required adapter dependency: ${dependency.id}`);
        }
      }

      if (
        dependency.type === "connector" &&
        this.connectorManager?.hasConnector &&
        !this.connectorManager.hasConnector(dependency.id)
      ) {
        if (dependency.required !== false) {
          throw new Error(
            `Missing required connector dependency: ${dependency.id}`
          );
        }
      }
    }

    return true;
  }

  async resolveProviderDefinition(record) {
    if (record.loader) {
      const loadedDefinition = await record.loader();

      return {
        ...record.definition,
        ...loadedDefinition,
        id: record.id
      };
    }

    return record.definition;
  }

  async initializeProviderLifecycle(providerId, provider) {
    if (this.lifecycleManager?.initialize) {
      await this.lifecycleManager.initialize(providerId, provider, {
        metadata: this.getProviderMetadata(providerId),
        configuration: this.getProviderConfiguration(providerId)
      });
    }

    if (provider.initialize) {
      await provider.initialize(this.buildInjectionContext(providerId));
    }
  }

  buildInjectionContext(providerId) {
    return {
      providerId,
      registry: this.registry,
      factory: this.factory,
      lifecycleManager: this.lifecycleManager,
      adapterManager: this.adapterManager,
      connectorManager: this.connectorManager,
      eventBus: this.eventBus,
      logger: this.logger,
      config: this.getProviderConfiguration(providerId),
      metadata: this.getProviderMetadata(providerId),
      capabilities: this.getProviderCapabilities(providerId)
    };
  }

  dispatch(eventName, payload = {}) {
    const event = {
      event: eventName,
      payload,
      timestamp: new Date().toISOString(),
      source: "DataSourceProviderManager"
    };

    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, event);
    }

    if (this.eventBus?.dispatch) {
      this.eventBus.dispatch(eventName, event);
    }

    return event;
  }

  async withTimeout(promise, timeout, message) {
    let timer;

    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeout);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timer);
    }
  }

  compareVersions(a, b) {
    const normalize = value =>
      String(value)
        .split(".")
        .map(part => Number.parseInt(part, 10) || 0);

    const left = normalize(a);
    const right = normalize(b);
    const length = Math.max(left.length, right.length);

    for (let index = 0; index < length; index += 1) {
      const leftValue = left[index] || 0;
      const rightValue = right[index] || 0;

      if (leftValue > rightValue) return 1;
      if (leftValue < rightValue) return -1;
    }

    return 0;
  }

  assertProviderExists(providerId) {
    if (!this.providers.has(providerId)) {
      throw new Error(`Provider not found: ${providerId}`);
    }
  }

  async shutdown() {
    const activeProviderIds = [...this.activeProviders.keys()];

    for (const providerId of activeProviderIds) {
      await this.deactivateProvider(providerId);
    }

    this.initialized = false;

    this.dispatch("providerManager:shutdown", {
      totalProviders: this.providers.size
    });

    return true;
  }
}

export default DataSourceProviderManager;