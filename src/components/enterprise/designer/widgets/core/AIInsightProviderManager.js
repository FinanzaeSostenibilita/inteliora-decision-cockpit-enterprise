/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightProviderManager.js
 */

class AIInsightProviderManager {
  constructor(options = {}) {
    this.providers = new Map();
    this.instances = new Map();
    this.metrics = new Map();
    this.health = new Map();
    this.auditTrail = [];
    this.cache = new Map();
    this.locks = new Map();

    this.config = Object.freeze({
      defaultTimeout: options.defaultTimeout ?? 30000,
      defaultRetries: options.defaultRetries ?? 2,
      circuitBreakerThreshold: options.circuitBreakerThreshold ?? 5,
      circuitBreakerCooldown: options.circuitBreakerCooldown ?? 60000,
      cacheTTL: options.cacheTTL ?? 300000,
      maxAuditEntries: options.maxAuditEntries ?? 5000,
      ...options
    });
  }

  async registerProvider(providerDefinition) {
    return this.#locked("providers", async () => {
      this.#validateProviderDefinition(providerDefinition);

      const id = this.#normalizeId(providerDefinition.id);

      if (this.providers.has(id)) {
        throw new Error(`AI Insight Provider already registered: ${id}`);
      }

      const record = {
        id,
        namespace: providerDefinition.namespace ?? "default",
        name: providerDefinition.name,
        version: providerDefinition.version ?? "1.0.0",
        type: providerDefinition.type,
        priority: providerDefinition.priority ?? 100,
        enabled: providerDefinition.enabled !== false,
        internal: providerDefinition.internal === true,
        tenantAware: providerDefinition.tenantAware === true,
        capabilities: new Set(providerDefinition.capabilities ?? []),
        dependencies: new Set(providerDefinition.dependencies ?? []),
        permissions: new Set(providerDefinition.permissions ?? []),
        config: Object.freeze({ ...(providerDefinition.config ?? {}) }),
        factory: providerDefinition.factory,
        adapter: providerDefinition.adapter,
        retryPolicy: Object.freeze({
          retries: providerDefinition.retryPolicy?.retries ?? this.config.defaultRetries,
          delay: providerDefinition.retryPolicy?.delay ?? 250,
          backoff: providerDefinition.retryPolicy?.backoff ?? 2
        }),
        timeout: providerDefinition.timeout ?? this.config.defaultTimeout,
        circuit: {
          state: "closed",
          failures: 0,
          openedAt: null
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      this.providers.set(id, record);
      this.metrics.set(id, this.#createMetrics());
      this.health.set(id, this.#createHealth("registered"));

      this.#audit("provider.registered", { providerId: id });

      return this.#serializeProvider(record);
    });
  }

  async unregisterProvider(providerId) {
    return this.#locked("providers", async () => {
      const id = this.#normalizeId(providerId);
      const provider = this.#requireProvider(id);

      await this.deactivateProvider(id);

      this.providers.delete(id);
      this.instances.delete(id);
      this.metrics.delete(id);
      this.health.delete(id);
      this.#clearProviderCache(id);

      this.#audit("provider.unregistered", { providerId: id, name: provider.name });

      return true;
    });
  }

  discoverProviders(criteria = {}) {
    return [...this.providers.values()]
      .filter((provider) => this.#matchesProvider(provider, criteria))
      .sort((a, b) => a.priority - b.priority)
      .map((provider) => this.#serializeProvider(provider));
  }

  getProvider(providerId) {
    return this.#serializeProvider(this.#requireProvider(providerId));
  }

  async activateProvider(providerId, context = {}) {
    return this.#locked(`provider:${providerId}`, async () => {
      const provider = this.#requireProvider(providerId);

      this.#assertPermission(provider, context);
      this.#assertDependencies(provider);

      if (this.instances.has(provider.id)) {
        this.health.set(provider.id, this.#createHealth("active"));
        return this.#serializeProvider(provider);
      }

      const instance = await this.#createProviderInstance(provider, context);

      if (typeof instance.activate === "function") {
        await this.#withTimeout(
          instance.activate(context),
          provider.timeout,
          `Provider activation timeout: ${provider.id}`
        );
      }

      this.instances.set(provider.id, instance);
      provider.enabled = true;
      provider.updatedAt = new Date().toISOString();

      this.health.set(provider.id, this.#createHealth("active"));
      this.#audit("provider.activated", { providerId: provider.id });

      return this.#serializeProvider(provider);
    });
  }

  async deactivateProvider(providerId, context = {}) {
    return this.#locked(`provider:${providerId}`, async () => {
      const provider = this.providers.get(this.#normalizeId(providerId));

      if (!provider) return false;

      const instance = this.instances.get(provider.id);

      if (instance && typeof instance.deactivate === "function") {
        await this.#withTimeout(
          instance.deactivate(context),
          provider.timeout,
          `Provider deactivation timeout: ${provider.id}`
        );
      }

      this.instances.delete(provider.id);
      provider.enabled = false;
      provider.updatedAt = new Date().toISOString();

      this.health.set(provider.id, this.#createHealth("inactive"));
      this.#audit("provider.deactivated", { providerId: provider.id });

      return true;
    });
  }

  async resolveProvider(request = {}, context = {}) {
    const candidates = this.discoverProviders({
      enabled: true,
      tenantId: context.tenantId,
      capability: request.capability,
      type: request.type,
      namespace: request.namespace
    });

    for (const candidate of candidates) {
      const provider = this.providers.get(candidate.id);

      if (!provider || !this.#isCircuitAvailable(provider)) continue;
      if (!this.#isCompatible(provider, request, context)) continue;

      return provider.id;
    }

    throw new Error(`No compatible AI Insight Provider found for capability: ${request.capability ?? "unspecified"}`);
  }

  async execute(request = {}, context = {}) {
    const providerId = request.providerId ?? await this.resolveProvider(request, context);
    const provider = this.#requireProvider(providerId);

    this.#assertPermission(provider, context);
    this.#assertCircuit(provider);

    const cacheKey = this.#buildCacheKey(provider.id, request, context);

    if (request.cache !== false) {
      const cached = this.#getCache(cacheKey);
      if (cached) return cached;
    }

    const startedAt = Date.now();

    try {
      await this.activateProvider(provider.id, context);

      const instance = this.instances.get(provider.id);
      const result = await this.#executeWithRetry(provider, instance, request, context);

      this.#recordSuccess(provider.id, Date.now() - startedAt);

      if (request.cache !== false) {
        this.#setCache(cacheKey, result, provider.id);
      }

      this.#audit("provider.execution.succeeded", {
        providerId: provider.id,
        capability: request.capability,
        tenantId: context.tenantId
      });

      return result;
    } catch (error) {
      this.#recordFailure(provider.id, error);

      const fallback = await this.#executeFallback(provider, request, context, error);

      if (fallback !== undefined) {
        return fallback;
      }

      throw error;
    }
  }

  async checkHealth(providerId, context = {}) {
    const provider = this.#requireProvider(providerId);

    try {
      await this.activateProvider(provider.id, context);

      const instance = this.instances.get(provider.id);

      const details = typeof instance.healthCheck === "function"
        ? await this.#withTimeout(instance.healthCheck(context), provider.timeout, `Provider health timeout: ${provider.id}`)
        : { status: "healthy" };

      const health = {
        status: details.status ?? "healthy",
        checkedAt: new Date().toISOString(),
        details
      };

      this.health.set(provider.id, health);
      return health;
    } catch (error) {
      const health = {
        status: "unhealthy",
        checkedAt: new Date().toISOString(),
        error: error.message
      };

      this.health.set(provider.id, health);
      return health;
    }
  }

  async getHealthReport(context = {}) {
    const report = [];

    for (const provider of this.providers.values()) {
      report.push({
        provider: this.#serializeProvider(provider),
        health: await this.checkHealth(provider.id, context),
        metrics: this.getProviderMetrics(provider.id)
      });
    }

    return {
      generatedAt: new Date().toISOString(),
      totalProviders: report.length,
      providers: report
    };
  }

  getProviderMetrics(providerId) {
    return { ...this.metrics.get(this.#normalizeId(providerId)) };
  }

  getStatistics() {
    const providers = [...this.providers.values()];

    return {
      total: providers.length,
      active: providers.filter((p) => this.instances.has(p.id)).length,
      enabled: providers.filter((p) => p.enabled).length,
      disabled: providers.filter((p) => !p.enabled).length,
      internal: providers.filter((p) => p.internal).length,
      external: providers.filter((p) => !p.internal).length,
      tenantAware: providers.filter((p) => p.tenantAware).length,
      generatedAt: new Date().toISOString()
    };
  }

  getAuditTrail(limit = 250) {
    return this.auditTrail.slice(-limit);
  }

  updateProviderConfiguration(providerId, config = {}) {
    const provider = this.#requireProvider(providerId);

    provider.config = Object.freeze({
      ...provider.config,
      ...config
    });

    provider.updatedAt = new Date().toISOString();

    this.#audit("provider.configuration.updated", { providerId: provider.id });

    return this.#serializeProvider(provider);
  }

  resetCircuitBreaker(providerId) {
    const provider = this.#requireProvider(providerId);

    provider.circuit = {
      state: "closed",
      failures: 0,
      openedAt: null
    };

    this.#audit("provider.circuit.reset", { providerId: provider.id });

    return true;
  }

  #validateProviderDefinition(provider) {
    if (!provider || typeof provider !== "object") {
      throw new Error("Invalid provider definition");
    }

    if (!provider.id || !provider.name || !provider.type) {
      throw new Error("Provider definition requires id, name and type");
    }

    if (typeof provider.factory !== "function" && !provider.adapter) {
      throw new Error(`Provider ${provider.id} requires a factory or adapter`);
    }

    if (provider.adapter && typeof provider.adapter.execute !== "function") {
      throw new Error(`Provider adapter must expose execute(request, context)`);
    }
  }

  #matchesProvider(provider, criteria) {
    if (criteria.enabled !== undefined && provider.enabled !== criteria.enabled) return false;
    if (criteria.type && provider.type !== criteria.type) return false;
    if (criteria.namespace && provider.namespace !== criteria.namespace) return false;
    if (criteria.capability && !provider.capabilities.has(criteria.capability)) return false;
    if (criteria.providerId && provider.id !== this.#normalizeId(criteria.providerId)) return false;

    if (criteria.tenantId && provider.tenantAware === false && provider.config?.tenantRestricted === true) {
      return false;
    }

    return true;
  }

  #isCompatible(provider, request, context) {
    if (request.version && provider.version !== request.version) return false;

    if (typeof provider.adapter?.supports === "function") {
      return provider.adapter.supports(request, context) === true;
    }

    return true;
  }

  async #createProviderInstance(provider, context) {
    const instance = provider.factory
      ? await provider.factory({
          provider: this.#serializeProvider(provider),
          config: provider.config,
          context
        })
      : provider.adapter;

    if (!instance || typeof instance.execute !== "function") {
      throw new Error(`Provider instance must expose execute(request, context): ${provider.id}`);
    }

    return instance;
  }

  async #executeWithRetry(provider, instance, request, context) {
    let attempt = 0;
    let delay = provider.retryPolicy.delay;
    let lastError;

    while (attempt <= provider.retryPolicy.retries) {
      try {
        return await this.#withTimeout(
          instance.execute(request, context),
          provider.timeout,
          `Provider execution timeout: ${provider.id}`
        );
      } catch (error) {
        lastError = error;
        attempt += 1;

        if (attempt > provider.retryPolicy.retries) break;

        await this.#sleep(delay);
        delay *= provider.retryPolicy.backoff;
      }
    }

    throw lastError;
  }

  async #executeFallback(provider, request, context, originalError) {
    const fallbackProviders = this.discoverProviders({
      enabled: true,
      capability: request.capability,
      type: request.type,
      namespace: request.namespace
    }).filter((candidate) => candidate.id !== provider.id);

    for (const candidate of fallbackProviders) {
      try {
        this.#audit("provider.fallback.started", {
          failedProviderId: provider.id,
          fallbackProviderId: candidate.id,
          reason: originalError.message
        });

        return await this.execute(
          {
            ...request,
            providerId: candidate.id,
            cache: false
          },
          context
        );
      } catch {
        continue;
      }
    }

    return undefined;
  }

  #assertDependencies(provider) {
    for (const dependencyId of provider.dependencies) {
      const dependency = this.providers.get(this.#normalizeId(dependencyId));

      if (!dependency || !dependency.enabled) {
        throw new Error(`Provider dependency unavailable: ${provider.id} -> ${dependencyId}`);
      }
    }
  }

  #assertPermission(provider, context) {
    if (!provider.permissions.size) return true;

    const granted = new Set(context.permissions ?? []);

    for (const permission of provider.permissions) {
      if (!granted.has(permission)) {
        throw new Error(`Missing provider permission: ${permission}`);
      }
    }

    return true;
  }

  #assertCircuit(provider) {
    if (!this.#isCircuitAvailable(provider)) {
      throw new Error(`Provider circuit breaker is open: ${provider.id}`);
    }
  }

  #isCircuitAvailable(provider) {
    if (provider.circuit.state !== "open") return true;

    const elapsed = Date.now() - provider.circuit.openedAt;

    if (elapsed >= this.config.circuitBreakerCooldown) {
      provider.circuit.state = "half-open";
      return true;
    }

    return false;
  }

  #recordSuccess(providerId, durationMs) {
    const metrics = this.metrics.get(providerId);

    metrics.executions += 1;
    metrics.successes += 1;
    metrics.lastDurationMs = durationMs;
    metrics.totalDurationMs += durationMs;
    metrics.averageDurationMs = metrics.totalDurationMs / metrics.executions;
    metrics.lastSuccessAt = new Date().toISOString();

    const provider = this.providers.get(providerId);
    provider.circuit.failures = 0;
    provider.circuit.state = "closed";
    provider.circuit.openedAt = null;
  }

  #recordFailure(providerId, error) {
    const metrics = this.metrics.get(providerId);

    metrics.executions += 1;
    metrics.failures += 1;
    metrics.lastFailureAt = new Date().toISOString();
    metrics.lastError = error.message;

    const provider = this.providers.get(providerId);

    provider.circuit.failures += 1;

    if (provider.circuit.failures >= this.config.circuitBreakerThreshold) {
      provider.circuit.state = "open";
      provider.circuit.openedAt = Date.now();

      this.#audit("provider.circuit.opened", {
        providerId,
        failures: provider.circuit.failures
      });
    }

    this.#audit("provider.execution.failed", {
      providerId,
      error: error.message
    });
  }

  #createMetrics() {
    return {
      executions: 0,
      successes: 0,
      failures: 0,
      averageDurationMs: 0,
      totalDurationMs: 0,
      lastDurationMs: 0,
      lastSuccessAt: null,
      lastFailureAt: null,
      lastError: null
    };
  }

  #createHealth(status) {
    return {
      status,
      checkedAt: new Date().toISOString(),
      details: {}
    };
  }

  #serializeProvider(provider) {
    return {
      id: provider.id,
      namespace: provider.namespace,
      name: provider.name,
      version: provider.version,
      type: provider.type,
      priority: provider.priority,
      enabled: provider.enabled,
      internal: provider.internal,
      tenantAware: provider.tenantAware,
      capabilities: [...provider.capabilities],
      dependencies: [...provider.dependencies],
      permissions: [...provider.permissions],
      config: provider.config,
      circuit: { ...provider.circuit },
      createdAt: provider.createdAt,
      updatedAt: provider.updatedAt
    };
  }

  #buildCacheKey(providerId, request, context) {
    return JSON.stringify({
      providerId,
      tenantId: context.tenantId ?? "global",
      capability: request.capability ?? null,
      payload: request.payload ?? null
    });
  }

  #getCache(key) {
    const entry = this.cache.get(key);

    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  #setCache(key, value, providerId) {
    this.cache.set(key, {
      providerId,
      value,
      expiresAt: Date.now() + this.config.cacheTTL
    });
  }

  #clearProviderCache(providerId) {
    for (const [key, value] of this.cache.entries()) {
      if (value.providerId === providerId) {
        this.cache.delete(key);
      }
    }
  }

  #audit(event, payload = {}) {
    this.auditTrail.push({
      event,
      payload,
      timestamp: new Date().toISOString()
    });

    if (this.auditTrail.length > this.config.maxAuditEntries) {
      this.auditTrail.shift();
    }
  }

  async #locked(key, callback) {
    const previous = this.locks.get(key) ?? Promise.resolve();

    let release;
    const current = new Promise((resolve) => {
      release = resolve;
    });

    this.locks.set(key, previous.then(() => current));

    await previous;

    try {
      return await callback();
    } finally {
      release();
      if (this.locks.get(key) === current) {
        this.locks.delete(key);
      }
    }
  }

  #requireProvider(providerId) {
    const id = this.#normalizeId(providerId);
    const provider = this.providers.get(id);

    if (!provider) {
      throw new Error(`AI Insight Provider not found: ${id}`);
    }

    return provider;
  }

  #normalizeId(value) {
    return String(value).trim().toLowerCase();
  }

  #sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  #withTimeout(promise, timeoutMs, message) {
    let timer;

    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    });

    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }
}

export default AIInsightProviderManager;
export { AIInsightProviderManager };