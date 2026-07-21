/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Scoring Engines - Enterprise Adapter Manager
 *
 * File:
 * src/components/enterprise/scoring/core/ScoringEngineAdapterManager.js
 */

class EnterpriseMutex {
  constructor() {
    this.queue = Promise.resolve();
  }

  async run(task) {
    const current = this.queue;
    let release;
    this.queue = new Promise(resolve => {
      release = resolve;
    });

    await current;

    try {
      return await task();
    } finally {
      release();
    }
  }
}

class ScoringEngineAdapterManager {
  constructor(dependencies = {}) {
    this.registry = dependencies.registry || null;
    this.providerManager = dependencies.providerManager || null;

    this.dataLayer = dependencies.dataLayer || null;
    this.aiInsightLayer = dependencies.aiInsightLayer || null;
    this.governance = dependencies.governance || null;
    this.security = dependencies.security || null;
    this.audit = dependencies.audit || null;
    this.notification = dependencies.notification || null;
    this.metadata = dependencies.metadata || null;
    this.lineage = dependencies.lineage || null;
    this.telemetry = dependencies.telemetry || null;
    this.monitoring = dependencies.monitoring || null;
    this.health = dependencies.health || null;
    this.diagnostics = dependencies.diagnostics || null;
    this.executionPipeline = dependencies.executionPipeline || null;
    this.dependencyGraph = dependencies.dependencyGraph || null;
    this.executionGraph = dependencies.executionGraph || null;
    this.extensionApi = dependencies.extensionApi || null;

    this.adapters = new Map();
    this.activeAdapters = new Map();
    this.namespaces = new Map();
    this.tenants = new Map();
    this.capabilityIndex = new Map();
    this.dependencyIndex = new Map();

    this.mutex = new EnterpriseMutex();

    this.defaultNamespace = dependencies.defaultNamespace || "inteliora.scoring";
    this.defaultTenant = dependencies.defaultTenant || "global";
    this.featureFlags = Object.freeze({ ...(dependencies.featureFlags || {}) });
    this.policies = Object.freeze({ ...(dependencies.policies || {}) });

    this.lifecycleState = "initialized";
  }

  async registerAdapter(adapterDefinition = {}) {
    return this.mutex.run(async () => {
      const normalized = this.#normalizeAdapterDefinition(adapterDefinition);
      const adapterKey = this.#composeKey(
        normalized.namespace,
        normalized.tenantId,
        normalized.name,
        normalized.version
      );

      if (this.adapters.has(adapterKey)) {
        throw new Error(`Scoring adapter already registered: ${adapterKey}`);
      }

      await this.#assertSecurity("register", normalized);
      await this.#assertCompatibility(normalized);
      await this.#assertDependencies(normalized);

      this.adapters.set(adapterKey, normalized);
      this.#indexAdapter(normalized);

      await this.#emitAudit("adapter.registered", normalized);
      await this.#emitTelemetry("adapter.registered", normalized);

      return normalized;
    });
  }

  async hotRegister(adapterDefinition = {}) {
    return this.registerAdapter(adapterDefinition);
  }

  async replaceAdapter(adapterDefinition = {}) {
    return this.mutex.run(async () => {
      const normalized = this.#normalizeAdapterDefinition(adapterDefinition);
      const adapterKey = this.#composeKey(
        normalized.namespace,
        normalized.tenantId,
        normalized.name,
        normalized.version
      );

      await this.#assertSecurity("replace", normalized);
      await this.#assertCompatibility(normalized);
      await this.#assertDependencies(normalized);

      const existing = this.adapters.get(adapterKey);

      if (existing && this.activeAdapters.has(adapterKey)) {
        await this.deactivateAdapter({
          name: existing.name,
          version: existing.version,
          namespace: existing.namespace,
          tenantId: existing.tenantId
        });
      }

      if (existing) {
        this.#removeIndexes(existing);
      }

      this.adapters.set(adapterKey, normalized);
      this.#indexAdapter(normalized);

      await this.#emitAudit("adapter.replaced", normalized);
      await this.#emitTelemetry("adapter.replaced", normalized);

      return normalized;
    });
  }

  async unregisterAdapter(criteria = {}) {
    return this.mutex.run(async () => {
      const adapter = this.resolveAdapter(criteria);

      if (!adapter) {
        throw new Error("Scoring adapter not found for unregister operation");
      }

      const adapterKey = this.#composeKey(
        adapter.namespace,
        adapter.tenantId,
        adapter.name,
        adapter.version
      );

      if (this.activeAdapters.has(adapterKey)) {
        await this.deactivateAdapter(adapter);
      }

      this.adapters.delete(adapterKey);
      this.#removeIndexes(adapter);

      await this.#emitAudit("adapter.unregistered", adapter);
      await this.#emitTelemetry("adapter.unregistered", adapter);

      return true;
    });
  }

  discoverAdapters(criteria = {}) {
    const tenantId = criteria.tenantId || this.defaultTenant;
    const namespace = criteria.namespace || this.defaultNamespace;

    return Array.from(this.adapters.values())
      .filter(adapter => adapter.tenantId === tenantId)
      .filter(adapter => adapter.namespace === namespace)
      .filter(adapter => !criteria.capability || adapter.capabilities.includes(criteria.capability))
      .filter(adapter => !criteria.engineType || adapter.engineTypes.includes(criteria.engineType))
      .filter(adapter => !criteria.featureFlag || adapter.featureFlags.includes(criteria.featureFlag))
      .sort((a, b) => b.priority - a.priority);
  }

  resolveAdapter(criteria = {}) {
    const candidates = this.discoverAdapters(criteria);

    if (!candidates.length) {
      return null;
    }

    const compatible = candidates.filter(adapter => {
      if (criteria.versionRange) {
        return this.#satisfiesVersion(adapter.version, criteria.versionRange);
      }

      return true;
    });

    if (!compatible.length) {
      return null;
    }

    return compatible.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return this.#compareVersions(b.version, a.version);
    })[0];
  }

  selectAdapter(runtimeRequest = {}) {
    const adapter = this.resolveAdapter({
      tenantId: runtimeRequest.tenantId,
      namespace: runtimeRequest.namespace,
      capability: runtimeRequest.capability,
      engineType: runtimeRequest.engineType,
      versionRange: runtimeRequest.versionRange,
      featureFlag: runtimeRequest.featureFlag
    });

    if (adapter) {
      return adapter;
    }

    return this.#resolveFallback(runtimeRequest);
  }

  async loadAdapter(criteria = {}) {
    return this.mutex.run(async () => {
      const adapter = this.resolveAdapter(criteria);

      if (!adapter) {
        throw new Error("No scoring adapter available for loading");
      }

      if (adapter.loaded) {
        return adapter;
      }

      const loadedAdapter = await adapter.loader(this.#createImmutableContext(adapter, criteria));

      if (!loadedAdapter || typeof loadedAdapter !== "object") {
        throw new Error(`Invalid loaded scoring adapter: ${adapter.name}`);
      }

      const enriched = Object.freeze({
        ...adapter,
        instance: loadedAdapter,
        loaded: true,
        loadedAt: new Date().toISOString()
      });

      const key = this.#composeKey(
        enriched.namespace,
        enriched.tenantId,
        enriched.name,
        enriched.version
      );

      this.adapters.set(key, enriched);

      await this.#emitAudit("adapter.loaded", enriched);
      await this.#emitTelemetry("adapter.loaded", enriched);

      return enriched;
    });
  }

  async unloadAdapter(criteria = {}) {
    return this.mutex.run(async () => {
      const adapter = this.resolveAdapter(criteria);

      if (!adapter) {
        throw new Error("No scoring adapter available for unloading");
      }

      const key = this.#composeKey(
        adapter.namespace,
        adapter.tenantId,
        adapter.name,
        adapter.version
      );

      if (this.activeAdapters.has(key)) {
        await this.deactivateAdapter(adapter);
      }

      if (adapter.instance && typeof adapter.instance.dispose === "function") {
        await adapter.instance.dispose();
      }

      const unloaded = Object.freeze({
        ...adapter,
        instance: null,
        loaded: false,
        unloadedAt: new Date().toISOString()
      });

      this.adapters.set(key, unloaded);

      await this.#emitAudit("adapter.unloaded", unloaded);
      await this.#emitTelemetry("adapter.unloaded", unloaded);

      return unloaded;
    });
  }

  async activateAdapter(criteria = {}) {
    return this.mutex.run(async () => {
      const adapter = await this.loadAdapter(criteria);

      if (!adapter.instance) {
        throw new Error(`Scoring adapter cannot be activated without instance: ${adapter.name}`);
      }

      if (typeof adapter.instance.activate === "function") {
        await adapter.instance.activate(this.#createImmutableContext(adapter, criteria));
      }

      const key = this.#composeKey(
        adapter.namespace,
        adapter.tenantId,
        adapter.name,
        adapter.version
      );

      this.activeAdapters.set(key, adapter);

      await this.#emitAudit("adapter.activated", adapter);
      await this.#emitTelemetry("adapter.activated", adapter);

      return adapter;
    });
  }

  async deactivateAdapter(criteria = {}) {
    return this.mutex.run(async () => {
      const adapter = this.resolveAdapter(criteria);

      if (!adapter) {
        throw new Error("No scoring adapter available for deactivation");
      }

      const key = this.#composeKey(
        adapter.namespace,
        adapter.tenantId,
        adapter.name,
        adapter.version
      );

      if (adapter.instance && typeof adapter.instance.deactivate === "function") {
        await adapter.instance.deactivate(this.#createImmutableContext(adapter, criteria));
      }

      this.activeAdapters.delete(key);

      await this.#emitAudit("adapter.deactivated", adapter);
      await this.#emitTelemetry("adapter.deactivated", adapter);

      return adapter;
    });
  }

  async execute(runtimeRequest = {}) {
    const adapter = this.selectAdapter(runtimeRequest);

    if (!adapter) {
      throw new Error("No scoring adapter selected for execution");
    }

    const activeAdapter = this.activeAdapters.get(
      this.#composeKey(adapter.namespace, adapter.tenantId, adapter.name, adapter.version)
    ) || await this.activateAdapter(adapter);

    const context = this.#createImmutableContext(activeAdapter, runtimeRequest);

    await this.#beforeExecution(activeAdapter, context);

    try {
      const executor = activeAdapter.instance?.execute || activeAdapter.instance?.score;

      if (typeof executor !== "function") {
        throw new Error(`Scoring adapter does not expose an executable contract: ${activeAdapter.name}`);
      }

      const result = await executor.call(activeAdapter.instance, runtimeRequest.payload, context);

      await this.#afterExecution(activeAdapter, context, result);

      return Object.freeze({
        adapter: {
          name: activeAdapter.name,
          version: activeAdapter.version,
          namespace: activeAdapter.namespace,
          tenantId: activeAdapter.tenantId
        },
        result,
        executedAt: new Date().toISOString()
      });
    } catch (error) {
      await this.#onExecutionFailure(activeAdapter, context, error);

      const fallback = this.#resolveFallback(runtimeRequest, activeAdapter);

      if (fallback) {
        return this.execute({
          ...runtimeRequest,
          adapterFallbackChain: [
            ...(runtimeRequest.adapterFallbackChain || []),
            activeAdapter.name
          ],
          name: fallback.name,
          versionRange: fallback.version
        });
      }

      throw error;
    }
  }

  getAdapterCapabilities(criteria = {}) {
    const adapter = this.resolveAdapter(criteria);

    if (!adapter) {
      return Object.freeze([]);
    }

    return Object.freeze([...adapter.capabilities]);
  }

  getHealthSnapshot() {
    return Object.freeze({
      lifecycleState: this.lifecycleState,
      registeredAdapters: this.adapters.size,
      activeAdapters: this.activeAdapters.size,
      namespaces: this.namespaces.size,
      tenants: this.tenants.size,
      capturedAt: new Date().toISOString()
    });
  }

  createExtensionApi() {
    return Object.freeze({
      registerAdapter: definition => this.hotRegister(definition),
      replaceAdapter: definition => this.replaceAdapter(definition),
      unregisterAdapter: criteria => this.unregisterAdapter(criteria),
      discoverAdapters: criteria => this.discoverAdapters(criteria),
      resolveAdapter: criteria => this.resolveAdapter(criteria),
      selectAdapter: request => this.selectAdapter(request),
      execute: request => this.execute(request),
      getHealthSnapshot: () => this.getHealthSnapshot()
    });
  }

  #normalizeAdapterDefinition(definition) {
    if (!definition.name || typeof definition.name !== "string") {
      throw new Error("Scoring adapter requires a valid name");
    }

    if (!definition.version || typeof definition.version !== "string") {
      throw new Error("Scoring adapter requires a semantic version");
    }

    if (typeof definition.loader !== "function") {
      throw new Error(`Scoring adapter requires a loader function: ${definition.name}`);
    }

    return Object.freeze({
      name: definition.name,
      version: definition.version,
      namespace: definition.namespace || this.defaultNamespace,
      tenantId: definition.tenantId || this.defaultTenant,
      priority: Number.isFinite(definition.priority) ? definition.priority : 0,
      capabilities: Object.freeze([...(definition.capabilities || [])]),
      engineTypes: Object.freeze([...(definition.engineTypes || [])]),
      dependencies: Object.freeze([...(definition.dependencies || [])]),
      featureFlags: Object.freeze([...(definition.featureFlags || [])]),
      policies: Object.freeze({ ...(definition.policies || {}) }),
      compatibility: Object.freeze({ ...(definition.compatibility || {}) }),
      fallback: Object.freeze([...(definition.fallback || [])]),
      metadata: Object.freeze({ ...(definition.metadata || {}) }),
      loader: definition.loader,
      instance: definition.instance || null,
      loaded: Boolean(definition.instance),
      createdAt: definition.createdAt || new Date().toISOString()
    });
  }

  #indexAdapter(adapter) {
    this.#ensureSet(this.namespaces, adapter.namespace).add(adapter);
    this.#ensureSet(this.tenants, adapter.tenantId).add(adapter);

    for (const capability of adapter.capabilities) {
      this.#ensureSet(this.capabilityIndex, capability).add(adapter);
    }

    for (const dependency of adapter.dependencies) {
      this.#ensureSet(this.dependencyIndex, dependency).add(adapter);
    }
  }

  #removeIndexes(adapter) {
    this.namespaces.get(adapter.namespace)?.delete(adapter);
    this.tenants.get(adapter.tenantId)?.delete(adapter);

    for (const capability of adapter.capabilities) {
      this.capabilityIndex.get(capability)?.delete(adapter);
    }

    for (const dependency of adapter.dependencies) {
      this.dependencyIndex.get(dependency)?.delete(adapter);
    }
  }

  #ensureSet(map, key) {
    if (!map.has(key)) {
      map.set(key, new Set());
    }

    return map.get(key);
  }

  #composeKey(namespace, tenantId, name, version) {
    return `${namespace}:${tenantId}:${name}:${version}`;
  }

  #createImmutableContext(adapter, runtime = {}) {
    return Object.freeze({
      adapter: Object.freeze({
        name: adapter.name,
        version: adapter.version,
        namespace: adapter.namespace,
        tenantId: adapter.tenantId,
        capabilities: adapter.capabilities
      }),
      runtime: Object.freeze({ ...runtime }),
      configuration: Object.freeze({
        featureFlags: this.featureFlags,
        policies: Object.freeze({
          ...this.policies,
          ...adapter.policies
        })
      }),
      services: Object.freeze({
        registry: this.registry,
        providerManager: this.providerManager,
        dataLayer: this.dataLayer,
        aiInsightLayer: this.aiInsightLayer,
        governance: this.governance,
        security: this.security,
        audit: this.audit,
        notification: this.notification,
        metadata: this.metadata,
        lineage: this.lineage,
        telemetry: this.telemetry,
        monitoring: this.monitoring,
        health: this.health,
        diagnostics: this.diagnostics,
        executionPipeline: this.executionPipeline,
        dependencyGraph: this.dependencyGraph,
        executionGraph: this.executionGraph,
        extensionApi: this.extensionApi || this.createExtensionApi()
      }),
      createdAt: new Date().toISOString()
    });
  }

  async #assertSecurity(action, adapter) {
    if (this.security && typeof this.security.authorize === "function") {
      const allowed = await this.security.authorize({
        domain: "scoring.adapters",
        action,
        adapter
      });

      if (!allowed) {
        throw new Error(`Security policy rejected scoring adapter action: ${action}`);
      }
    }
  }

  async #assertCompatibility(adapter) {
    if (this.governance && typeof this.governance.validateCompatibility === "function") {
      await this.governance.validateCompatibility({
        domain: "scoring.adapters",
        adapter
      });
    }
  }

  async #assertDependencies(adapter) {
    if (this.dependencyGraph && typeof this.dependencyGraph.validate === "function") {
      await this.dependencyGraph.validate({
        node: adapter.name,
        dependencies: adapter.dependencies
      });
    }
  }

  #resolveFallback(runtimeRequest, excludedAdapter = null) {
    const excluded = new Set([
      ...(runtimeRequest.adapterFallbackChain || []),
      excludedAdapter?.name
    ].filter(Boolean));

    const candidates = this.discoverAdapters({
      tenantId: runtimeRequest.tenantId,
      namespace: runtimeRequest.namespace,
      capability: runtimeRequest.capability,
      engineType: runtimeRequest.engineType
    }).filter(adapter => !excluded.has(adapter.name));

    return candidates[0] || null;
  }

  #satisfiesVersion(version, range) {
    if (!range || range === "*" || range === version) return true;

    if (range.startsWith(">=")) {
      return this.#compareVersions(version, range.slice(2)) >= 0;
    }

    if (range.startsWith(">")) {
      return this.#compareVersions(version, range.slice(1)) > 0;
    }

    if (range.startsWith("<=")) {
      return this.#compareVersions(version, range.slice(2)) <= 0;
    }

    if (range.startsWith("<")) {
      return this.#compareVersions(version, range.slice(1)) < 0;
    }

    if (range.startsWith("^")) {
      const base = range.slice(1);
      const [major] = base.split(".").map(Number);
      const [candidateMajor] = version.split(".").map(Number);
      return candidateMajor === major && this.#compareVersions(version, base) >= 0;
    }

    return version === range;
  }

  #compareVersions(a, b) {
    const pa = String(a).split(".").map(Number);
    const pb = String(b).split(".").map(Number);
    const length = Math.max(pa.length, pb.length);

    for (let index = 0; index < length; index += 1) {
      const av = pa[index] || 0;
      const bv = pb[index] || 0;

      if (av > bv) return 1;
      if (av < bv) return -1;
    }

    return 0;
  }

  async #beforeExecution(adapter, context) {
    if (this.executionGraph && typeof this.executionGraph.beforeNodeExecution === "function") {
      await this.executionGraph.beforeNodeExecution(adapter.name, context);
    }

    if (this.executionPipeline && typeof this.executionPipeline.beforeExecution === "function") {
      await this.executionPipeline.beforeExecution(context);
    }
  }

  async #afterExecution(adapter, context, result) {
    if (this.metadata && typeof this.metadata.capture === "function") {
      await this.metadata.capture({
        domain: "scoring.adapters",
        adapter,
        result
      });
    }

    if (this.lineage && typeof this.lineage.capture === "function") {
      await this.lineage.capture({
        domain: "scoring.adapters",
        adapter,
        context,
        result
      });
    }

    if (this.executionPipeline && typeof this.executionPipeline.afterExecution === "function") {
      await this.executionPipeline.afterExecution(context, result);
    }

    if (this.executionGraph && typeof this.executionGraph.afterNodeExecution === "function") {
      await this.executionGraph.afterNodeExecution(adapter.name, context, result);
    }
  }

  async #onExecutionFailure(adapter, context, error) {
    if (this.diagnostics && typeof this.diagnostics.captureException === "function") {
      await this.diagnostics.captureException(error, {
        domain: "scoring.adapters",
        adapter,
        context
      });
    }

    if (this.monitoring && typeof this.monitoring.recordFailure === "function") {
      await this.monitoring.recordFailure({
        domain: "scoring.adapters",
        adapter,
        error
      });
    }

    await this.#emitAudit("adapter.execution.failed", adapter, {
      error: error.message
    });
  }

  async #emitAudit(event, adapter, payload = {}) {
    if (this.audit && typeof this.audit.record === "function") {
      await this.audit.record({
        event,
        domain: "scoring.adapters",
        adapter: {
          name: adapter.name,
          version: adapter.version,
          namespace: adapter.namespace,
          tenantId: adapter.tenantId
        },
        payload,
        occurredAt: new Date().toISOString()
      });
    }
  }

  async #emitTelemetry(event, adapter, payload = {}) {
    if (this.telemetry && typeof this.telemetry.emit === "function") {
      await this.telemetry.emit({
        event,
        domain: "scoring.adapters",
        adapter: {
          name: adapter.name,
          version: adapter.version,
          namespace: adapter.namespace,
          tenantId: adapter.tenantId
        },
        payload,
        occurredAt: new Date().toISOString()
      });
    }
  }
}

export default ScoringEngineAdapterManager;
export { ScoringEngineAdapterManager };