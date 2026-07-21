// src/components/enterprise/data/core/DataSourceAdapterManager.js

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * DataSourceAdapterManager
 *
 * Enterprise manager responsible for datasource adapter registration,
 * lifecycle, discovery, dependency resolution, compatibility checks,
 * health monitoring, failover, hot reload, metadata, configuration,
 * capabilities and integration with registry, factory, provider and connector layers.
 */

export class DataSourceAdapterManager {
  constructor({
    registry,
    factory,
    providerManager,
    connectorManager,
    lifecycleManager,
    eventBus,
    logger,
    config = {},
  } = {}) {
    this.registry = registry || null;
    this.factory = factory || null;
    this.providerManager = providerManager || null;
    this.connectorManager = connectorManager || null;
    this.lifecycleManager = lifecycleManager || null;
    this.eventBus = eventBus || null;
    this.logger = logger || console;

    this.config = {
      healthCheckInterval: 30000,
      enableMonitoring: true,
      enableHotReload: true,
      strictCompatibility: true,
      failoverEnabled: true,
      ...config,
    };

    this.adapters = new Map();
    this.activeAdapters = new Map();
    this.adapterInstances = new Map();
    this.adapterMetadata = new Map();
    this.adapterHealth = new Map();
    this.adapterDependencies = new Map();
    this.adapterCapabilities = new Map();
    this.adapterVersions = new Map();
    this.adapterPriorities = new Map();

    this.monitoringTimers = new Map();
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return this;

    this.dispatch("adapterManager:initializing");

    if (this.registry?.getAll) {
      const registeredAdapters = await this.registry.getAll("adapters");
      for (const adapter of registeredAdapters || []) {
        await this.registerAdapter(adapter);
      }
    }

    if (this.config.enableMonitoring) {
      this.startGlobalMonitoring();
    }

    this.initialized = true;
    this.dispatch("adapterManager:initialized");

    return this;
  }

  async registerAdapter(adapterDefinition) {
    this.validateAdapterDefinition(adapterDefinition);

    const {
      id,
      version = "1.0.0",
      priority = 100,
      dependencies = [],
      capabilities = [],
      metadata = {},
      config = {},
    } = adapterDefinition;

    if (this.adapters.has(id)) {
      throw new Error(`Adapter already registered: ${id}`);
    }

    this.adapters.set(id, {
      ...adapterDefinition,
      version,
      priority,
      dependencies,
      capabilities,
      metadata,
      config,
      status: "registered",
      registeredAt: new Date().toISOString(),
    });

    this.adapterVersions.set(id, version);
    this.adapterPriorities.set(id, priority);
    this.adapterDependencies.set(id, dependencies);
    this.adapterCapabilities.set(id, new Set(capabilities));
    this.adapterMetadata.set(id, metadata);
    this.adapterHealth.set(id, {
      status: "unknown",
      lastCheckAt: null,
      errors: [],
    });

    if (this.registry?.register) {
      await this.registry.register("adapters", id, adapterDefinition);
    }

    this.dispatch("adapter:registered", { adapterId: id });

    return this.getAdapter(id);
  }

  async unregisterAdapter(adapterId) {
    this.ensureAdapterExists(adapterId);

    if (this.activeAdapters.has(adapterId)) {
      await this.deactivateAdapter(adapterId);
    }

    this.adapters.delete(adapterId);
    this.activeAdapters.delete(adapterId);
    this.adapterInstances.delete(adapterId);
    this.adapterMetadata.delete(adapterId);
    this.adapterHealth.delete(adapterId);
    this.adapterDependencies.delete(adapterId);
    this.adapterCapabilities.delete(adapterId);
    this.adapterVersions.delete(adapterId);
    this.adapterPriorities.delete(adapterId);

    this.stopAdapterMonitoring(adapterId);

    if (this.registry?.unregister) {
      await this.registry.unregister("adapters", adapterId);
    }

    this.dispatch("adapter:unregistered", { adapterId });

    return true;
  }

  async loadAdapter(adapterId, runtimeConfig = {}) {
    this.ensureAdapterExists(adapterId);

    const definition = this.adapters.get(adapterId);

    await this.verifyCompatibility(adapterId);
    await this.resolveDependencies(adapterId);

    let instance;

    if (definition.instance) {
      instance = definition.instance;
    } else if (definition.loader && typeof definition.loader === "function") {
      instance = await definition.loader(runtimeConfig);
    } else if (definition.classRef) {
      instance = new definition.classRef({
        config: {
          ...definition.config,
          ...runtimeConfig,
        },
        dependencies: this.injectDependencies(adapterId),
      });
    } else if (this.factory?.createAdapter) {
      instance = await this.factory.createAdapter(adapterId, {
        ...definition.config,
        ...runtimeConfig,
      });
    } else {
      throw new Error(`Adapter ${adapterId} cannot be loaded: no loader, classRef, instance or factory available.`);
    }

    this.validateAdapterInstance(adapterId, instance);

    this.adapterInstances.set(adapterId, instance);

    definition.status = "loaded";
    definition.loadedAt = new Date().toISOString();

    this.dispatch("adapter:loaded", { adapterId });

    return instance;
  }

  async activateAdapter(adapterId, runtimeConfig = {}) {
    this.ensureAdapterExists(adapterId);

    let instance = this.adapterInstances.get(adapterId);

    if (!instance) {
      instance = await this.loadAdapter(adapterId, runtimeConfig);
    }

    if (instance.initialize && !instance.__intelioraInitialized) {
      await instance.initialize(runtimeConfig);
      instance.__intelioraInitialized = true;
    }

    if (instance.activate) {
      await instance.activate(runtimeConfig);
    }

    const definition = this.adapters.get(adapterId);
    definition.status = "active";
    definition.activatedAt = new Date().toISOString();

    this.activeAdapters.set(adapterId, instance);

    if (this.lifecycleManager?.onAdapterActivated) {
      await this.lifecycleManager.onAdapterActivated(adapterId, instance);
    }

    this.startAdapterMonitoring(adapterId);

    this.dispatch("adapter:activated", { adapterId });

    return instance;
  }

  async deactivateAdapter(adapterId) {
    this.ensureAdapterExists(adapterId);

    const instance = this.activeAdapters.get(adapterId);

    if (!instance) return true;

    if (instance.deactivate) {
      await instance.deactivate();
    }

    const definition = this.adapters.get(adapterId);
    definition.status = "inactive";
    definition.deactivatedAt = new Date().toISOString();

    this.activeAdapters.delete(adapterId);
    this.stopAdapterMonitoring(adapterId);

    if (this.lifecycleManager?.onAdapterDeactivated) {
      await this.lifecycleManager.onAdapterDeactivated(adapterId, instance);
    }

    this.dispatch("adapter:deactivated", { adapterId });

    return true;
  }

  async reloadAdapter(adapterId, runtimeConfig = {}) {
    if (!this.config.enableHotReload) {
      throw new Error("Adapter hot reload is disabled.");
    }

    this.ensureAdapterExists(adapterId);

    const wasActive = this.activeAdapters.has(adapterId);

    if (wasActive) {
      await this.deactivateAdapter(adapterId);
    }

    this.adapterInstances.delete(adapterId);

    const instance = await this.loadAdapter(adapterId, runtimeConfig);

    if (wasActive) {
      await this.activateAdapter(adapterId, runtimeConfig);
    }

    this.dispatch("adapter:reloaded", { adapterId });

    return instance;
  }

  async discoverAdapters(discoverySource) {
    if (!discoverySource) return [];

    let discovered = [];

    if (typeof discoverySource === "function") {
      discovered = await discoverySource();
    } else if (Array.isArray(discoverySource)) {
      discovered = discoverySource;
    } else if (discoverySource.discover) {
      discovered = await discoverySource.discover();
    }

    for (const adapterDefinition of discovered) {
      if (!this.adapters.has(adapterDefinition.id)) {
        await this.registerAdapter(adapterDefinition);
      }
    }

    this.dispatch("adapter:discovered", {
      count: discovered.length,
    });

    return discovered;
  }

  async healthCheck(adapterId) {
    this.ensureAdapterExists(adapterId);

    const instance =
      this.activeAdapters.get(adapterId) ||
      this.adapterInstances.get(adapterId);

    const result = {
      adapterId,
      status: "healthy",
      checkedAt: new Date().toISOString(),
      errors: [],
      metrics: {},
    };

    try {
      if (!instance) {
        result.status = "not_loaded";
      } else if (instance.healthCheck) {
        const health = await instance.healthCheck();
        Object.assign(result, health, {
          adapterId,
          checkedAt: result.checkedAt,
        });
      }

      this.adapterHealth.set(adapterId, result);
      this.dispatch("adapter:health", result);

      return result;
    } catch (error) {
      result.status = "unhealthy";
      result.errors.push(this.normalizeError(error));

      this.adapterHealth.set(adapterId, result);
      this.dispatch("adapter:healthFailed", result);

      if (this.config.failoverEnabled) {
        await this.failover(adapterId);
      }

      return result;
    }
  }

  async failover(adapterId) {
    const adapter = this.getAdapter(adapterId);
    const capabilitySet = this.adapterCapabilities.get(adapterId);

    const candidates = [...this.adapters.values()]
      .filter((candidate) => candidate.id !== adapterId)
      .filter((candidate) => candidate.status === "active" || candidate.status === "loaded")
      .filter((candidate) => this.hasMatchingCapabilities(candidate.id, capabilitySet))
      .sort((a, b) => (a.priority || 100) - (b.priority || 100));

    if (!candidates.length) {
      this.dispatch("adapter:failoverUnavailable", { adapterId });
      return null;
    }

    const fallback = candidates[0];

    if (!this.activeAdapters.has(fallback.id)) {
      await this.activateAdapter(fallback.id);
    }

    this.dispatch("adapter:failover", {
      failedAdapterId: adapter.id,
      fallbackAdapterId: fallback.id,
    });

    return this.activeAdapters.get(fallback.id);
  }

  async verifyCompatibility(adapterId) {
    const adapter = this.getAdapter(adapterId);

    if (!adapter.compatibility) return true;

    const checks = adapter.compatibility;
    const failures = [];

    if (checks.platformVersion && checks.platformVersion !== "2.0") {
      failures.push(`Unsupported platform version: ${checks.platformVersion}`);
    }

    if (checks.requiredModules) {
      for (const moduleName of checks.requiredModules) {
        const available = await this.isModuleAvailable(moduleName);
        if (!available) failures.push(`Missing required module: ${moduleName}`);
      }
    }

    if (failures.length && this.config.strictCompatibility) {
      throw new Error(`Adapter compatibility failed for ${adapterId}: ${failures.join("; ")}`);
    }

    return failures.length === 0;
  }

  async resolveDependencies(adapterId, resolving = new Set()) {
    this.ensureAdapterExists(adapterId);

    if (resolving.has(adapterId)) {
      throw new Error(`Circular adapter dependency detected: ${[...resolving, adapterId].join(" -> ")}`);
    }

    resolving.add(adapterId);

    const dependencies = this.adapterDependencies.get(adapterId) || [];

    for (const dependencyId of dependencies) {
      this.ensureAdapterExists(dependencyId);

      if (!this.adapterInstances.has(dependencyId)) {
        await this.loadAdapter(dependencyId);
      }

      await this.resolveDependencies(dependencyId, resolving);
    }

    resolving.delete(adapterId);

    return true;
  }

  injectDependencies(adapterId) {
    const dependencies = this.adapterDependencies.get(adapterId) || [];

    return dependencies.reduce((container, dependencyId) => {
      container[dependencyId] =
        this.activeAdapters.get(dependencyId) ||
        this.adapterInstances.get(dependencyId);

      return container;
    }, {
      registry: this.registry,
      factory: this.factory,
      providerManager: this.providerManager,
      connectorManager: this.connectorManager,
      lifecycleManager: this.lifecycleManager,
      eventBus: this.eventBus,
      logger: this.logger,
    });
  }

  configureAdapter(adapterId, config = {}) {
    this.ensureAdapterExists(adapterId);

    const adapter = this.adapters.get(adapterId);

    adapter.config = {
      ...adapter.config,
      ...config,
    };

    const instance = this.adapterInstances.get(adapterId);

    if (instance?.configure) {
      instance.configure(adapter.config);
    }

    this.dispatch("adapter:configured", {
      adapterId,
      config: adapter.config,
    });

    return adapter.config;
  }

  getAdapter(adapterId) {
    this.ensureAdapterExists(adapterId);
    return this.adapters.get(adapterId);
  }

  getAdapterInstance(adapterId) {
    return this.adapterInstances.get(adapterId) || null;
  }

  getActiveAdapter(adapterId) {
    return this.activeAdapters.get(adapterId) || null;
  }

  getAllAdapters() {
    return [...this.adapters.values()].sort(
      (a, b) => (a.priority || 100) - (b.priority || 100)
    );
  }

  getActiveAdapters() {
    return [...this.activeAdapters.entries()].map(([id, instance]) => ({
      id,
      instance,
      metadata: this.adapterMetadata.get(id),
      health: this.adapterHealth.get(id),
      capabilities: [...(this.adapterCapabilities.get(id) || [])],
      version: this.adapterVersions.get(id),
      priority: this.adapterPriorities.get(id),
    }));
  }

  getAdaptersByCapability(capability) {
    return this.getAllAdapters().filter((adapter) =>
      this.adapterCapabilities.get(adapter.id)?.has(capability)
    );
  }

  getAdapterMetadata(adapterId) {
    this.ensureAdapterExists(adapterId);
    return this.adapterMetadata.get(adapterId) || {};
  }

  getAdapterHealth(adapterId) {
    this.ensureAdapterExists(adapterId);
    return this.adapterHealth.get(adapterId);
  }

  getAdapterCapabilities(adapterId) {
    this.ensureAdapterExists(adapterId);
    return [...(this.adapterCapabilities.get(adapterId) || [])];
  }

  hasCapability(adapterId, capability) {
    this.ensureAdapterExists(adapterId);
    return this.adapterCapabilities.get(adapterId)?.has(capability) || false;
  }

  hasMatchingCapabilities(adapterId, capabilitySet) {
    const current = this.adapterCapabilities.get(adapterId);

    if (!current || !capabilitySet) return false;

    for (const capability of capabilitySet) {
      if (current.has(capability)) return true;
    }

    return false;
  }

  startGlobalMonitoring() {
    for (const adapterId of this.adapters.keys()) {
      if (this.activeAdapters.has(adapterId)) {
        this.startAdapterMonitoring(adapterId);
      }
    }
  }

  startAdapterMonitoring(adapterId) {
    if (!this.config.enableMonitoring) return;
    if (this.monitoringTimers.has(adapterId)) return;

    const timer = setInterval(() => {
      this.healthCheck(adapterId).catch((error) => {
        this.logger.error?.(`Adapter health check failed: ${adapterId}`, error);
      });
    }, this.config.healthCheckInterval);

    this.monitoringTimers.set(adapterId, timer);
  }

  stopAdapterMonitoring(adapterId) {
    const timer = this.monitoringTimers.get(adapterId);

    if (timer) {
      clearInterval(timer);
      this.monitoringTimers.delete(adapterId);
    }
  }

  stopAllMonitoring() {
    for (const adapterId of this.monitoringTimers.keys()) {
      this.stopAdapterMonitoring(adapterId);
    }
  }

  async shutdown() {
    this.dispatch("adapterManager:shuttingDown");

    this.stopAllMonitoring();

    const activeIds = [...this.activeAdapters.keys()];

    for (const adapterId of activeIds) {
      await this.deactivateAdapter(adapterId);
    }

    this.initialized = false;

    this.dispatch("adapterManager:shutdown");

    return true;
  }

  validateAdapterDefinition(adapterDefinition) {
    if (!adapterDefinition || typeof adapterDefinition !== "object") {
      throw new Error("Invalid adapter definition.");
    }

    if (!adapterDefinition.id || typeof adapterDefinition.id !== "string") {
      throw new Error("Adapter definition requires a valid string id.");
    }

    const hasLoadStrategy =
      adapterDefinition.instance ||
      adapterDefinition.loader ||
      adapterDefinition.classRef ||
      this.factory?.createAdapter;

    if (!hasLoadStrategy) {
      throw new Error(`Adapter ${adapterDefinition.id} requires instance, loader, classRef or factory support.`);
    }

    return true;
  }

  validateAdapterInstance(adapterId, instance) {
    if (!instance || typeof instance !== "object") {
      throw new Error(`Adapter ${adapterId} produced an invalid instance.`);
    }

    const requiredMethods = ["connect", "disconnect"];

    for (const method of requiredMethods) {
      if (typeof instance[method] !== "function") {
        throw new Error(`Adapter ${adapterId} must implement ${method}().`);
      }
    }

    return true;
  }

  async isModuleAvailable(moduleName) {
    if (this.registry?.has) {
      return this.registry.has("modules", moduleName);
    }

    return Boolean(this[moduleName]);
  }

  ensureAdapterExists(adapterId) {
    if (!this.adapters.has(adapterId)) {
      throw new Error(`Adapter not found: ${adapterId}`);
    }
  }

  normalizeError(error) {
    return {
      message: error?.message || String(error),
      name: error?.name || "Error",
      stack: error?.stack || null,
      timestamp: new Date().toISOString(),
    };
  }

  dispatch(eventName, payload = {}) {
    const event = {
      name: eventName,
      source: "DataSourceAdapterManager",
      timestamp: new Date().toISOString(),
      payload,
    };

    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, event);
    }

    return event;
  }
}

export default DataSourceAdapterManager;