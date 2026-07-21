/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Scoring Engines - Core
 *
 * File:
 * src/components/enterprise/scoring/core/ScoringEngineRegistry.js
 */

export class ScoringEngineRegistry {
  constructor({
    eventDispatcher = null,
    telemetryProvider = null,
    auditProvider = null,
    securityProvider = null,
    governanceProvider = null,
    metadataProvider = null,
    lineageProvider = null,
    catalogProvider = null,
    qualityProvider = null,
    notificationProvider = null,
    configurationValidator = null,
    dependencyGraph = null,
    executionGraph = null,
    logger = console
  } = {}) {
    this.eventDispatcher = eventDispatcher;
    this.telemetryProvider = telemetryProvider;
    this.auditProvider = auditProvider;
    this.securityProvider = securityProvider;
    this.governanceProvider = governanceProvider;
    this.metadataProvider = metadataProvider;
    this.lineageProvider = lineageProvider;
    this.catalogProvider = catalogProvider;
    this.qualityProvider = qualityProvider;
    this.notificationProvider = notificationProvider;
    this.configurationValidator = configurationValidator;
    this.dependencyGraph = dependencyGraph;
    this.executionGraph = executionGraph;
    this.logger = logger;

    this.engines = new Map();
    this.namespaces = new Map();
    this.capabilityIndex = new Map();
    this.tenantIndex = new Map();
    this.pluginIndex = new Map();
    this.listeners = new Map();
    this.cache = new Map();

    this.stateVersion = 0;
    this.locked = false;

    Object.seal(this);
  }

  registerEngine(descriptor, options = {}) {
    this.#assertUnlocked();
    const normalized = this.#normalizeDescriptor(descriptor);
    const key = this.#buildKey(normalized.namespace, normalized.name, normalized.version);

    if (this.engines.has(key)) {
      throw new Error(`Scoring engine already registered: ${key}`);
    }

    this.#validateDescriptor(normalized);
    this.#validateDependencies(normalized);

    this.engines.set(key, Object.freeze(normalized));
    this.#indexEngine(key, normalized);
    this.#invalidateCache();
    this.#bumpState();

    this.#integrateEnterpriseSystems("engine.registered", normalized, options);

    return key;
  }

  unregisterEngine({ namespace = "default", name, version }) {
    this.#assertUnlocked();

    const key = this.#buildKey(namespace, name, version);
    const descriptor = this.engines.get(key);

    if (!descriptor) {
      return false;
    }

    this.engines.delete(key);
    this.#rebuildIndexes();
    this.#invalidateCache();
    this.#bumpState();

    this.#emit("engine.unregistered", { key, descriptor });

    return true;
  }

  getEngine({ namespace = "default", name, version = null, tenantId = null } = {}) {
    const cacheKey = JSON.stringify({ namespace, name, version, tenantId });

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const result = version
      ? this.engines.get(this.#buildKey(namespace, name, version)) || null
      : this.#resolveLatestCompatible(namespace, name, tenantId);

    this.cache.set(cacheKey, result);

    return result;
  }

  hasEngine({ namespace = "default", name, version }) {
    return this.engines.has(this.#buildKey(namespace, name, version));
  }

  listEngines(filters = {}) {
    const entries = Array.from(this.engines.entries());

    return entries
      .filter(([, descriptor]) => this.#matchesFilters(descriptor, filters))
      .map(([key, descriptor]) => ({
        key,
        descriptor
      }));
  }

  discoverByCapability(capability, filters = {}) {
    const keys = this.capabilityIndex.get(capability) || new Set();

    return Array.from(keys)
      .map((key) => this.engines.get(key))
      .filter(Boolean)
      .filter((descriptor) => this.#matchesFilters(descriptor, filters));
  }

  createExecutionContext({
    tenantId,
    namespace = "default",
    actor = null,
    correlationId = null,
    requestId = null,
    environment = "production",
    policies = {},
    featureFlags = {},
    runtimeConfig = {},
    metadata = {}
  }) {
    if (!tenantId) {
      throw new Error("Execution context requires tenantId");
    }

    return Object.freeze({
      tenantId,
      namespace,
      actor,
      correlationId,
      requestId,
      environment,
      policies: Object.freeze({ ...policies }),
      featureFlags: Object.freeze({ ...featureFlags }),
      runtimeConfig: Object.freeze({ ...runtimeConfig }),
      metadata: Object.freeze({ ...metadata }),
      createdAt: new Date().toISOString()
    });
  }

  validateExecutionCompatibility(descriptor, executionContext) {
    if (!descriptor) {
      throw new Error("Descriptor is required");
    }

    if (!executionContext || Object.isFrozen(executionContext) === false) {
      throw new Error("Execution context must be immutable");
    }

    if (descriptor.tenants.length > 0 && !descriptor.tenants.includes(executionContext.tenantId)) {
      throw new Error(`Engine ${descriptor.name} is not enabled for tenant ${executionContext.tenantId}`);
    }

    for (const flag of descriptor.requiredFeatureFlags) {
      if (executionContext.featureFlags[flag] !== true) {
        throw new Error(`Missing required feature flag: ${flag}`);
      }
    }

    return true;
  }

  getExecutionOrder(filters = {}) {
    return this.listEngines(filters)
      .map(({ descriptor }) => descriptor)
      .sort((a, b) => {
        if (a.execution.priority !== b.execution.priority) {
          return b.execution.priority - a.execution.priority;
        }

        return a.name.localeCompare(b.name);
      });
  }

  getSnapshot() {
    return Object.freeze({
      stateVersion: this.stateVersion,
      generatedAt: new Date().toISOString(),
      totalEngines: this.engines.size,
      namespaces: Array.from(this.namespaces.keys()),
      engines: Array.from(this.engines.entries()).map(([key, descriptor]) => ({
        key,
        descriptor
      }))
    });
  }

  exportRegistry() {
    return JSON.stringify(this.getSnapshot(), null, 2);
  }

  importRegistry(payload, { replace = false } = {}) {
    this.#assertUnlocked();

    const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;

    if (!parsed || !Array.isArray(parsed.engines)) {
      throw new Error("Invalid registry import payload");
    }

    if (replace) {
      this.engines.clear();
      this.#rebuildIndexes();
    }

    for (const item of parsed.engines) {
      this.registerEngine(item.descriptor, { imported: true });
    }

    this.#emit("registry.imported", {
      replace,
      importedEngines: parsed.engines.length
    });

    return this.getSnapshot();
  }

  lockRegistry() {
    this.locked = true;
    this.#emit("registry.locked", { stateVersion: this.stateVersion });
  }

  unlockRegistry() {
    this.locked = false;
    this.#emit("registry.unlocked", { stateVersion: this.stateVersion });
  }

  on(eventName, listener) {
    if (typeof listener !== "function") {
      throw new Error("Registry listener must be a function");
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(listener);

    return () => this.off(eventName, listener);
  }

  off(eventName, listener) {
    const listeners = this.listeners.get(eventName);

    if (!listeners) {
      return false;
    }

    return listeners.delete(listener);
  }

  getHealth() {
    return Object.freeze({
      status: "healthy",
      locked: this.locked,
      stateVersion: this.stateVersion,
      registeredEngines: this.engines.size,
      namespaces: this.namespaces.size,
      capabilities: this.capabilityIndex.size,
      cacheSize: this.cache.size,
      generatedAt: new Date().toISOString()
    });
  }

  getStatistics() {
    const byNamespace = {};
    const byCategory = {};
    const byTenant = {};

    for (const descriptor of this.engines.values()) {
      byNamespace[descriptor.namespace] = (byNamespace[descriptor.namespace] || 0) + 1;
      byCategory[descriptor.category] = (byCategory[descriptor.category] || 0) + 1;

      for (const tenant of descriptor.tenants) {
        byTenant[tenant] = (byTenant[tenant] || 0) + 1;
      }
    }

    return Object.freeze({
      totalEngines: this.engines.size,
      byNamespace: Object.freeze(byNamespace),
      byCategory: Object.freeze(byCategory),
      byTenant: Object.freeze(byTenant)
    });
  }

  clearCache() {
    this.cache.clear();
    this.#emit("registry.cache.cleared", {});
  }

  #normalizeDescriptor(descriptor) {
    if (!descriptor || typeof descriptor !== "object") {
      throw new Error("Scoring engine descriptor must be an object");
    }

    return {
      id: descriptor.id || cryptoSafeId(),
      name: descriptor.name,
      namespace: descriptor.namespace || "default",
      version: descriptor.version,
      semanticVersion: descriptor.semanticVersion || descriptor.version,
      category: descriptor.category || "generic",
      description: descriptor.description || "",
      engineClass: descriptor.engineClass || null,
      factoryKey: descriptor.factoryKey || null,
      pluginId: descriptor.pluginId || null,
      lazy: Boolean(descriptor.lazy),
      loader: descriptor.loader || null,
      tenants: Array.isArray(descriptor.tenants) ? [...descriptor.tenants] : [],
      capabilities: Array.isArray(descriptor.capabilities) ? [...descriptor.capabilities] : [],
      dependencies: Array.isArray(descriptor.dependencies) ? [...descriptor.dependencies] : [],
      requiredFeatureFlags: Array.isArray(descriptor.requiredFeatureFlags)
        ? [...descriptor.requiredFeatureFlags]
        : [],
      configuration: Object.freeze({
        defaults: descriptor.configuration?.defaults || {},
        schema: descriptor.configuration?.schema || {},
        runtime: descriptor.configuration?.runtime || {}
      }),
      compatibility: Object.freeze({
        minPlatformVersion: descriptor.compatibility?.minPlatformVersion || null,
        maxPlatformVersion: descriptor.compatibility?.maxPlatformVersion || null,
        compatibleNamespaces: descriptor.compatibility?.compatibleNamespaces || []
      }),
      execution: Object.freeze({
        priority: Number.isFinite(descriptor.execution?.priority)
          ? descriptor.execution.priority
          : 0,
        orderingGroup: descriptor.execution?.orderingGroup || "default",
        policy: descriptor.execution?.policy || "standard",
        timeoutMs: Number.isFinite(descriptor.execution?.timeoutMs)
          ? descriptor.execution.timeoutMs
          : 30000
      }),
      metadata: Object.freeze({
        owner: descriptor.metadata?.owner || "Inteliora",
        tags: Array.isArray(descriptor.metadata?.tags) ? [...descriptor.metadata.tags] : [],
        createdAt: descriptor.metadata?.createdAt || new Date().toISOString(),
        updatedAt: descriptor.metadata?.updatedAt || new Date().toISOString()
      }),
      security: Object.freeze({
        requiredRoles: descriptor.security?.requiredRoles || [],
        requiredScopes: descriptor.security?.requiredScopes || [],
        isolationLevel: descriptor.security?.isolationLevel || "tenant"
      }),
      governance: Object.freeze({
        classification: descriptor.governance?.classification || "internal",
        auditRequired: descriptor.governance?.auditRequired !== false,
        lineageRequired: descriptor.governance?.lineageRequired !== false
      })
    };
  }

  #validateDescriptor(descriptor) {
    const required = ["name", "namespace", "version"];

    for (const field of required) {
      if (!descriptor[field]) {
        throw new Error(`Missing scoring engine descriptor field: ${field}`);
      }
    }

    if (!isSemanticVersion(descriptor.semanticVersion)) {
      throw new Error(`Invalid semantic version: ${descriptor.semanticVersion}`);
    }

    if (!descriptor.engineClass && !descriptor.factoryKey && !descriptor.loader) {
      throw new Error(
        `Engine ${descriptor.name} must define engineClass, factoryKey, or loader`
      );
    }

    if (this.configurationValidator) {
      this.configurationValidator.validate?.(descriptor.configuration);
    }

    return true;
  }

  #validateDependencies(descriptor) {
    for (const dependency of descriptor.dependencies) {
      if (!dependency.name || !dependency.version) {
        throw new Error(`Invalid dependency declaration for engine ${descriptor.name}`);
      }

      const dependencyNamespace = dependency.namespace || descriptor.namespace;
      const key = this.#buildKey(dependencyNamespace, dependency.name, dependency.version);

      if (!this.engines.has(key)) {
        throw new Error(`Missing scoring engine dependency: ${key}`);
      }
    }

    return true;
  }

  #indexEngine(key, descriptor) {
    if (!this.namespaces.has(descriptor.namespace)) {
      this.namespaces.set(descriptor.namespace, new Set());
    }

    this.namespaces.get(descriptor.namespace).add(key);

    for (const capability of descriptor.capabilities) {
      if (!this.capabilityIndex.has(capability)) {
        this.capabilityIndex.set(capability, new Set());
      }

      this.capabilityIndex.get(capability).add(key);
    }

    for (const tenantId of descriptor.tenants) {
      if (!this.tenantIndex.has(tenantId)) {
        this.tenantIndex.set(tenantId, new Set());
      }

      this.tenantIndex.get(tenantId).add(key);
    }

    if (descriptor.pluginId) {
      if (!this.pluginIndex.has(descriptor.pluginId)) {
        this.pluginIndex.set(descriptor.pluginId, new Set());
      }

      this.pluginIndex.get(descriptor.pluginId).add(key);
    }

    this.dependencyGraph?.registerNode?.(key, descriptor.dependencies);
    this.executionGraph?.registerNode?.(key, descriptor.execution);
  }

  #rebuildIndexes() {
    this.namespaces.clear();
    this.capabilityIndex.clear();
    this.tenantIndex.clear();
    this.pluginIndex.clear();

    for (const [key, descriptor] of this.engines.entries()) {
      this.#indexEngine(key, descriptor);
    }
  }

  #matchesFilters(descriptor, filters) {
    if (filters.namespace && descriptor.namespace !== filters.namespace) return false;
    if (filters.category && descriptor.category !== filters.category) return false;
    if (filters.tenantId && descriptor.tenants.length > 0 && !descriptor.tenants.includes(filters.tenantId)) return false;
    if (filters.capability && !descriptor.capabilities.includes(filters.capability)) return false;
    if (filters.pluginId && descriptor.pluginId !== filters.pluginId) return false;

    return true;
  }

  #resolveLatestCompatible(namespace, name, tenantId) {
    const candidates = Array.from(this.engines.values())
      .filter((descriptor) => descriptor.namespace === namespace)
      .filter((descriptor) => descriptor.name === name)
      .filter((descriptor) => {
        if (!tenantId || descriptor.tenants.length === 0) return true;
        return descriptor.tenants.includes(tenantId);
      })
      .sort((a, b) => compareSemanticVersions(b.semanticVersion, a.semanticVersion));

    return candidates[0] || null;
  }

  #integrateEnterpriseSystems(eventName, descriptor, options) {
    this.telemetryProvider?.track?.(eventName, descriptor);
    this.auditProvider?.record?.(eventName, descriptor, options);
    this.governanceProvider?.registerAsset?.(descriptor);
    this.metadataProvider?.register?.(descriptor);
    this.lineageProvider?.registerNode?.(descriptor);
    this.catalogProvider?.register?.(descriptor);
    this.qualityProvider?.registerSubject?.(descriptor);
    this.notificationProvider?.publish?.(eventName, descriptor);

    this.#emit(eventName, descriptor);
  }

  #emit(eventName, payload) {
    this.eventDispatcher?.dispatch?.(eventName, payload);

    const listeners = this.listeners.get(eventName) || new Set();

    for (const listener of listeners) {
      try {
        listener(payload);
      } catch (error) {
        this.logger.error?.(`ScoringEngineRegistry listener failed for ${eventName}`, error);
      }
    }
  }

  #buildKey(namespace, name, version) {
    return `${namespace}:${name}:${version}`;
  }

  #invalidateCache() {
    this.cache.clear();
  }

  #bumpState() {
    this.stateVersion += 1;
  }

  #assertUnlocked() {
    if (this.locked) {
      throw new Error("ScoringEngineRegistry is locked");
    }
  }
}

function isSemanticVersion(version) {
  return /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version);
}

function compareSemanticVersions(a, b) {
  const normalize = (version) =>
    String(version)
      .split("-")[0]
      .split(".")
      .map((part) => Number.parseInt(part, 10));

  const left = normalize(a);
  const right = normalize(b);

  for (let index = 0; index < 3; index += 1) {
    if (left[index] > right[index]) return 1;
    if (left[index] < right[index]) return -1;
  }

  return 0;
}

function cryptoSafeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `score_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export default ScoringEngineRegistry;