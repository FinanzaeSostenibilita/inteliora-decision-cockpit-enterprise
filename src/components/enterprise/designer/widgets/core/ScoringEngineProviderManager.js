/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Scoring Engines - Enterprise Provider Manager
 */

export class ScoringEngineProviderManager {
  constructor({
    registry,
    factory = null,
    dataLayer = null,
    aiInsightLayer = null,
    governance = null,
    security = null,
    audit = null,
    notification = null,
    metadata = null,
    lineage = null,
    telemetry = null,
    monitoring = null,
    health = null,
    diagnostics = null,
    dependencyGraph = null,
    executionGraph = null,
    executionPipeline = null,
    featureFlags = {},
    policies = {},
    runtimeConfig = {},
    logger = console
  } = {}) {
    if (!registry) {
      throw new Error("ScoringEngineProviderManager requires a registry instance.");
    }

    this.registry = registry;
    this.factory = factory;

    this.integrations = Object.freeze({
      dataLayer,
      aiInsightLayer,
      governance,
      security,
      audit,
      notification,
      metadata,
      lineage,
      telemetry,
      monitoring,
      health,
      diagnostics,
      dependencyGraph,
      executionGraph,
      executionPipeline
    });

    this.featureFlags = Object.freeze({ ...featureFlags });
    this.policies = Object.freeze({ ...policies });
    this.runtimeConfig = Object.freeze({ ...runtimeConfig });
    this.logger = logger;

    this.providers = new Map();
    this.activeProviders = new Map();
    this.providerNamespaces = new Map();
    this.providerTenants = new Map();
    this.providerCapabilities = new Map();
    this.providerVersions = new Map();
    this.providerPriorities = new Map();
    this.providerFallbacks = new Map();
    this.providerLoaders = new Map();
    this.providerStates = new Map();

    this.extensionApi = Object.freeze({
      registerProvider: this.registerProvider.bind(this),
      unregisterProvider: this.unregisterProvider.bind(this),
      replaceProvider: this.replaceProvider.bind(this),
      activateProvider: this.activateProvider.bind(this),
      deactivateProvider: this.deactivateProvider.bind(this),
      resolveProvider: this.resolveProvider.bind(this),
      selectProvider: this.selectProvider.bind(this),
      listProviders: this.listProviders.bind(this),
      getProviderState: this.getProviderState.bind(this)
    });
  }

  createExecutionContext(overrides = {}) {
    return Object.freeze({
      timestamp: new Date().toISOString(),
      runtimeConfig: this.runtimeConfig,
      featureFlags: this.featureFlags,
      policies: this.policies,
      integrations: this.integrations,
      ...overrides
    });
  }

  registerProvider(providerDefinition, options = {}) {
    this.assertProviderDefinition(providerDefinition);

    const id = providerDefinition.id;
    const namespace = options.namespace || providerDefinition.namespace || "default";
    const tenant = options.tenant || providerDefinition.tenant || "global";
    const version = providerDefinition.version || "1.0.0";
    const priority = Number.isFinite(providerDefinition.priority)
      ? providerDefinition.priority
      : 100;

    const scopedKey = this.buildScopedKey(id, namespace, tenant);

    if (this.providers.has(scopedKey) && !options.replace) {
      throw new Error(`Provider already registered: ${scopedKey}`);
    }

    const immutableDefinition = Object.freeze({
      ...providerDefinition,
      id,
      namespace,
      tenant,
      version,
      priority,
      capabilities: Object.freeze([...(providerDefinition.capabilities || [])]),
      dependencies: Object.freeze([...(providerDefinition.dependencies || [])]),
      compatibility: Object.freeze({ ...(providerDefinition.compatibility || {}) }),
      config: Object.freeze({ ...(providerDefinition.config || {}) })
    });

    this.providers.set(scopedKey, immutableDefinition);
    this.providerNamespaces.set(scopedKey, namespace);
    this.providerTenants.set(scopedKey, tenant);
    this.providerCapabilities.set(scopedKey, immutableDefinition.capabilities);
    this.providerVersions.set(scopedKey, version);
    this.providerPriorities.set(scopedKey, priority);
    this.providerFallbacks.set(scopedKey, providerDefinition.fallbackProviderId || null);
    this.providerStates.set(scopedKey, "registered");

    if (typeof providerDefinition.loader === "function") {
      this.providerLoaders.set(scopedKey, providerDefinition.loader);
    }

    this.emitAudit("provider.registered", { providerId: id, scopedKey });
    this.emitTelemetry("scoring.provider.registered", { providerId: id, namespace, tenant });

    return immutableDefinition;
  }

  unregisterProvider(providerId, options = {}) {
    const scopedKey = this.resolveScopedKey(providerId, options);

    if (!this.providers.has(scopedKey)) {
      throw new Error(`Provider not found: ${scopedKey}`);
    }

    this.deactivateProvider(providerId, options);

    this.providers.delete(scopedKey);
    this.activeProviders.delete(scopedKey);
    this.providerNamespaces.delete(scopedKey);
    this.providerTenants.delete(scopedKey);
    this.providerCapabilities.delete(scopedKey);
    this.providerVersions.delete(scopedKey);
    this.providerPriorities.delete(scopedKey);
    this.providerFallbacks.delete(scopedKey);
    this.providerLoaders.delete(scopedKey);
    this.providerStates.delete(scopedKey);

    this.emitAudit("provider.unregistered", { scopedKey });
    return true;
  }

  replaceProvider(providerDefinition, options = {}) {
    return this.registerProvider(providerDefinition, {
      ...options,
      replace: true
    });
  }

  async loadProvider(providerId, options = {}) {
    const scopedKey = this.resolveScopedKey(providerId, options);
    const provider = this.providers.get(scopedKey);

    if (!provider) {
      throw new Error(`Provider not registered: ${scopedKey}`);
    }

    if (this.activeProviders.has(scopedKey)) {
      return this.activeProviders.get(scopedKey);
    }

    const context = this.createExecutionContext({
      namespace: provider.namespace,
      tenant: provider.tenant,
      providerId: provider.id
    });

    this.assertSecurity(provider, context);
    this.assertGovernance(provider, context);
    this.assertDependencies(provider, context);
    this.assertCompatibility(provider, options);

    let instance = provider.instance || null;

    if (!instance && this.providerLoaders.has(scopedKey)) {
      instance = await this.providerLoaders.get(scopedKey)(context);
    }

    if (!instance && typeof provider.create === "function") {
      instance = await provider.create(context);
    }

    if (!instance && this.factory && typeof this.factory.create === "function") {
      instance = await this.factory.create(provider.type || provider.id, {
        provider,
        context
      });
    }

    if (!instance) {
      throw new Error(`Unable to load provider: ${scopedKey}`);
    }

    if (typeof instance.initialize === "function") {
      await instance.initialize(context);
    }

    this.activeProviders.set(scopedKey, instance);
    this.providerStates.set(scopedKey, "loaded");

    this.integrateWithGraphs(provider, context);
    this.emitAudit("provider.loaded", { scopedKey });
    this.emitTelemetry("scoring.provider.loaded", { scopedKey });

    return instance;
  }

  async unloadProvider(providerId, options = {}) {
    const scopedKey = this.resolveScopedKey(providerId, options);
    const instance = this.activeProviders.get(scopedKey);

    if (!instance) {
      return true;
    }

    const provider = this.providers.get(scopedKey);
    const context = this.createExecutionContext({
      namespace: provider?.namespace,
      tenant: provider?.tenant,
      providerId: provider?.id
    });

    if (typeof instance.dispose === "function") {
      await instance.dispose(context);
    }

    this.activeProviders.delete(scopedKey);
    this.providerStates.set(scopedKey, "unloaded");

    this.emitAudit("provider.unloaded", { scopedKey });
    this.emitTelemetry("scoring.provider.unloaded", { scopedKey });

    return true;
  }

  async activateProvider(providerId, options = {}) {
    const instance = await this.loadProvider(providerId, options);
    const scopedKey = this.resolveScopedKey(providerId, options);

    if (typeof instance.activate === "function") {
      await instance.activate(this.createExecutionContext({ providerId }));
    }

    this.providerStates.set(scopedKey, "active");
    this.emitAudit("provider.activated", { scopedKey });

    return instance;
  }

  async deactivateProvider(providerId, options = {}) {
    const scopedKey = this.resolveScopedKey(providerId, options);
    const instance = this.activeProviders.get(scopedKey);

    if (instance && typeof instance.deactivate === "function") {
      await instance.deactivate(this.createExecutionContext({ providerId }));
    }

    if (this.providerStates.has(scopedKey)) {
      this.providerStates.set(scopedKey, "inactive");
    }

    this.emitAudit("provider.deactivated", { scopedKey });
    return true;
  }

  async resolveProvider(criteria = {}) {
    const provider = this.selectProvider(criteria);

    if (!provider) {
      const fallback = this.resolveFallback(criteria);
      if (!fallback) {
        throw new Error("No compatible scoring provider found.");
      }
      return this.activateProvider(fallback.id, fallback);
    }

    return this.activateProvider(provider.id, {
      namespace: provider.namespace,
      tenant: provider.tenant
    });
  }

  selectProvider(criteria = {}) {
    const candidates = [...this.providers.values()]
      .filter(provider => this.matchesNamespace(provider, criteria))
      .filter(provider => this.matchesTenant(provider, criteria))
      .filter(provider => this.matchesCapabilities(provider, criteria))
      .filter(provider => this.matchesVersion(provider, criteria))
      .filter(provider => this.matchesCompatibility(provider, criteria))
      .sort((a, b) => a.priority - b.priority);

    return candidates[0] || null;
  }

  resolveFallback(criteria = {}) {
    const selected = this.selectProvider({
      ...criteria,
      capabilityFallbackAllowed: true
    });

    if (!selected) {
      return null;
    }

    const scopedKey = this.buildScopedKey(selected.id, selected.namespace, selected.tenant);
    const fallbackId = this.providerFallbacks.get(scopedKey);

    if (!fallbackId) {
      return selected;
    }

    return this.selectProvider({
      ...criteria,
      id: fallbackId
    }) || selected;
  }

  discoverProviders(criteria = {}) {
    return [...this.providers.values()]
      .filter(provider => !criteria.id || provider.id === criteria.id)
      .filter(provider => this.matchesNamespace(provider, criteria))
      .filter(provider => this.matchesTenant(provider, criteria))
      .filter(provider => this.matchesCapabilities(provider, criteria))
      .filter(provider => this.matchesVersion(provider, criteria))
      .sort((a, b) => a.priority - b.priority);
  }

  listProviders() {
    return [...this.providers.values()].map(provider =>
      Object.freeze({
        id: provider.id,
        namespace: provider.namespace,
        tenant: provider.tenant,
        version: provider.version,
        priority: provider.priority,
        capabilities: provider.capabilities,
        state: this.getProviderState(provider.id, {
          namespace: provider.namespace,
          tenant: provider.tenant
        })
      })
    );
  }

  getProviderState(providerId, options = {}) {
    const scopedKey = this.resolveScopedKey(providerId, options, false);
    return this.providerStates.get(scopedKey) || "unknown";
  }

  getExtensionApi() {
    return this.extensionApi;
  }

  assertProviderDefinition(provider) {
    if (!provider || typeof provider !== "object") {
      throw new Error("Provider definition must be an object.");
    }

    if (!provider.id || typeof provider.id !== "string") {
      throw new Error("Provider definition requires a string id.");
    }

    const hasExecutable =
      provider.instance ||
      typeof provider.loader === "function" ||
      typeof provider.create === "function" ||
      provider.type;

    if (!hasExecutable) {
      throw new Error(`Provider ${provider.id} requires instance, loader, create, or type.`);
    }
  }

  assertSecurity(provider, context) {
    const security = this.integrations.security;

    if (security && typeof security.authorizeProvider === "function") {
      const authorized = security.authorizeProvider(provider, context);
      if (!authorized) {
        throw new Error(`Security denied provider: ${provider.id}`);
      }
    }
  }

  assertGovernance(provider, context) {
    const governance = this.integrations.governance;

    if (governance && typeof governance.validateProvider === "function") {
      const valid = governance.validateProvider(provider, context);
      if (!valid) {
        throw new Error(`Governance rejected provider: ${provider.id}`);
      }
    }
  }

  assertDependencies(provider, context) {
    if (!provider.dependencies?.length) {
      return true;
    }

    const graph = this.integrations.dependencyGraph;

    if (graph && typeof graph.validateDependencies === "function") {
      return graph.validateDependencies(provider.dependencies, context);
    }

    return true;
  }

  assertCompatibility(provider, criteria = {}) {
    if (!this.matchesCompatibility(provider, criteria)) {
      throw new Error(`Provider compatibility check failed: ${provider.id}`);
    }

    return true;
  }

  integrateWithGraphs(provider, context) {
    const { dependencyGraph, executionGraph, executionPipeline } = this.integrations;

    if (dependencyGraph && typeof dependencyGraph.registerNode === "function") {
      dependencyGraph.registerNode(provider.id, {
        namespace: provider.namespace,
        tenant: provider.tenant,
        dependencies: provider.dependencies
      });
    }

    if (executionGraph && typeof executionGraph.registerNode === "function") {
      executionGraph.registerNode(provider.id, {
        type: "scoring-provider",
        context
      });
    }

    if (executionPipeline && typeof executionPipeline.registerProvider === "function") {
      executionPipeline.registerProvider(provider.id, provider);
    }
  }

  matchesNamespace(provider, criteria) {
    return !criteria.namespace || provider.namespace === criteria.namespace;
  }

  matchesTenant(provider, criteria) {
    return !criteria.tenant || provider.tenant === criteria.tenant || provider.tenant === "global";
  }

  matchesCapabilities(provider, criteria) {
    if (!criteria.capabilities?.length) {
      return true;
    }

    const providerCapabilities = new Set(provider.capabilities || []);
    return criteria.capabilities.every(capability => providerCapabilities.has(capability));
  }

  matchesVersion(provider, criteria) {
    if (!criteria.version) {
      return true;
    }

    return this.compareSemanticVersion(provider.version, criteria.version) >= 0;
  }

  matchesCompatibility(provider, criteria = {}) {
    const compatibility = provider.compatibility || {};

    if (criteria.runtime && compatibility.runtime) {
      if (!compatibility.runtime.includes(criteria.runtime)) {
        return false;
      }
    }

    if (criteria.engineType && compatibility.engineTypes) {
      if (!compatibility.engineTypes.includes(criteria.engineType)) {
        return false;
      }
    }

    if (criteria.dataLayerVersion && compatibility.dataLayerVersion) {
      return this.compareSemanticVersion(
        compatibility.dataLayerVersion,
        criteria.dataLayerVersion
      ) >= 0;
    }

    return true;
  }

  compareSemanticVersion(current, required) {
    const normalize = value =>
      String(value)
        .split(".")
        .map(part => Number.parseInt(part, 10) || 0);

    const a = normalize(current);
    const b = normalize(required);

    for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
      const left = a[index] || 0;
      const right = b[index] || 0;

      if (left > right) return 1;
      if (left < right) return -1;
    }

    return 0;
  }

  resolveScopedKey(providerId, options = {}, strict = true) {
    const namespace = options.namespace || "default";
    const tenant = options.tenant || "global";
    const scopedKey = this.buildScopedKey(providerId, namespace, tenant);

    if (this.providers.has(scopedKey) || !strict) {
      return scopedKey;
    }

    const globalKey = this.buildScopedKey(providerId, namespace, "global");

    if (this.providers.has(globalKey)) {
      return globalKey;
    }

    throw new Error(`Provider not found: ${scopedKey}`);
  }

  buildScopedKey(providerId, namespace = "default", tenant = "global") {
    return `${tenant}::${namespace}::${providerId}`;
  }

  emitAudit(event, payload) {
    const audit = this.integrations.audit;

    if (audit && typeof audit.record === "function") {
      audit.record({
        scope: "scoring-provider-manager",
        event,
        payload,
        timestamp: new Date().toISOString()
      });
    }
  }

  emitTelemetry(metric, payload) {
    const telemetry = this.integrations.telemetry;

    if (telemetry && typeof telemetry.track === "function") {
      telemetry.track(metric, payload);
    }
  }
}

export default ScoringEngineProviderManager;