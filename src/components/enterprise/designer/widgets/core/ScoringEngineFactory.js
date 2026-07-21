/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Scoring Engines - Enterprise Factory
 *
 * File:
 * src/components/enterprise/scoring/core/ScoringEngineFactory.js
 */

export class ScoringEngineFactoryError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'ScoringEngineFactoryError';
    this.details = Object.freeze({ ...details });
  }
}

export class ScoringEngineFactory {
  constructor({
    registry,
    dependencyContainer,
    pluginLoader,
    featureFlagService,
    policyProvider,
    securityManager,
    governanceManager,
    auditManager,
    telemetryManager,
    monitoringManager,
    healthManager,
    diagnosticsManager,
    metadataManager,
    lineageManager,
    notificationManager,
    dataLayer,
    aiInsightLayer,
    executionPipeline,
    dependencyGraph,
    executionGraph,
    extensionApi,
    configurationProvider
  } = {}) {
    if (!registry) {
      throw new ScoringEngineFactoryError('ScoringEngineRegistry is required.');
    }

    this.registry = registry;
    this.dependencyContainer = dependencyContainer || null;
    this.pluginLoader = pluginLoader || null;
    this.featureFlagService = featureFlagService || null;
    this.policyProvider = policyProvider || null;
    this.securityManager = securityManager || null;
    this.governanceManager = governanceManager || null;
    this.auditManager = auditManager || null;
    this.telemetryManager = telemetryManager || null;
    this.monitoringManager = monitoringManager || null;
    this.healthManager = healthManager || null;
    this.diagnosticsManager = diagnosticsManager || null;
    this.metadataManager = metadataManager || null;
    this.lineageManager = lineageManager || null;
    this.notificationManager = notificationManager || null;
    this.dataLayer = dataLayer || null;
    this.aiInsightLayer = aiInsightLayer || null;
    this.executionPipeline = executionPipeline || null;
    this.dependencyGraph = dependencyGraph || null;
    this.executionGraph = executionGraph || null;
    this.extensionApi = extensionApi || null;
    this.configurationProvider = configurationProvider || null;

    this.singletonInstances = new Map();
    this.scopedInstances = new Map();
    this.loadingPromises = new Map();

    Object.seal(this);
  }

  async create(engineKey, options = {}) {
    const request = this.#normalizeRequest(engineKey, options);
    const context = await this.#createExecutionContext(request);

    await this.#assertFeatureEnabled(request, context);
    await this.#authorize(request, context);
    await this.#loadPluginIfRequired(request, context);

    const descriptor = await this.#resolveDescriptor(request, context);
    this.#assertCompatibility(descriptor, request);

    const lifecycle = descriptor.lifecycle || request.lifecycle || 'transient';

    if (lifecycle === 'singleton') {
      return this.#getSingleton(descriptor, request, context);
    }

    if (lifecycle === 'scoped') {
      return this.#getScoped(descriptor, request, context);
    }

    return this.#instantiate(descriptor, request, context);
  }

  async resolve(engineKey, options = {}) {
    const request = this.#normalizeRequest(engineKey, options);
    const context = await this.#createExecutionContext(request);

    await this.#loadPluginIfRequired(request, context);

    const descriptor = await this.#resolveDescriptor(request, context);
    this.#assertCompatibility(descriptor, request);

    return Object.freeze({ ...descriptor });
  }

  clearScope(scopeId) {
    if (!scopeId) return false;
    return this.scopedInstances.delete(scopeId);
  }

  clearSingleton(engineKey) {
    if (!engineKey) return false;

    let deleted = false;

    for (const key of this.singletonInstances.keys()) {
      if (key.includes(`::${engineKey}::`) || key.startsWith(`${engineKey}::`)) {
        this.singletonInstances.delete(key);
        deleted = true;
      }
    }

    return deleted;
  }

  clearAll() {
    this.singletonInstances.clear();
    this.scopedInstances.clear();
    this.loadingPromises.clear();
  }

  #normalizeRequest(engineKey, options) {
    if (!engineKey || typeof engineKey !== 'string') {
      throw new ScoringEngineFactoryError('A valid scoring engine key is required.');
    }

    const tenantId = options.tenantId || 'default';
    const namespace = options.namespace || 'global';

    return Object.freeze({
      engineKey,
      tenantId,
      namespace,
      version: options.version || null,
      compatibility: options.compatibility || null,
      lifecycle: options.lifecycle || null,
      scopeId: options.scopeId || null,
      runtimeConfig: Object.freeze({ ...(options.runtimeConfig || {}) }),
      dependencies: Object.freeze({ ...(options.dependencies || {}) }),
      policies: Object.freeze({ ...(options.policies || {}) }),
      metadata: Object.freeze({ ...(options.metadata || {}) }),
      featureFlags: Object.freeze([...(options.featureFlags || [])]),
      executionMode: options.executionMode || 'runtime',
      lazy: options.lazy !== false,
      plugin: options.plugin || null
    });
  }

  async #createExecutionContext(request) {
    const runtimeConfiguration = this.configurationProvider?.getConfiguration
      ? await this.configurationProvider.getConfiguration(request)
      : {};

    return Object.freeze({
      request,
      tenantId: request.tenantId,
      namespace: request.namespace,
      runtimeConfig: Object.freeze({
        ...runtimeConfiguration,
        ...request.runtimeConfig
      }),
      createdAt: new Date().toISOString(),
      integrations: Object.freeze({
        dataLayer: this.dataLayer,
        aiInsightLayer: this.aiInsightLayer,
        governance: this.governanceManager,
        security: this.securityManager,
        audit: this.auditManager,
        telemetry: this.telemetryManager,
        monitoring: this.monitoringManager,
        health: this.healthManager,
        diagnostics: this.diagnosticsManager,
        metadata: this.metadataManager,
        lineage: this.lineageManager,
        notification: this.notificationManager
      })
    });
  }

  async #resolveDescriptor(request, context) {
    const resolutionQuery = {
      key: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace,
      version: request.version,
      compatibility: request.compatibility
    };

    const descriptor =
      this.registry.resolve?.(resolutionQuery) ||
      this.registry.get?.(request.engineKey, resolutionQuery) ||
      this.registry.find?.(resolutionQuery);

    const resolvedDescriptor =
      descriptor instanceof Promise ? await descriptor : descriptor;

    if (!resolvedDescriptor) {
      throw new ScoringEngineFactoryError('Scoring engine descriptor not found.', {
        engineKey: request.engineKey,
        tenantId: request.tenantId,
        namespace: request.namespace
      });
    }

    await this.#registerGraphs(resolvedDescriptor, request, context);

    return resolvedDescriptor;
  }

  async #instantiate(descriptor, request, context) {
    await this.#beforeInstantiation(descriptor, request, context);

    const EngineConstructor = await this.#resolveConstructor(descriptor, request);

    const injectedDependencies = await this.#resolveDependencies(
      descriptor,
      request,
      context
    );

    const instance = new EngineConstructor({
      context,
      config: context.runtimeConfig,
      policies: await this.#resolvePolicies(descriptor, request, context),
      dependencies: injectedDependencies,
      dataLayer: this.dataLayer,
      aiInsightLayer: this.aiInsightLayer,
      governance: this.governanceManager,
      security: this.securityManager,
      audit: this.auditManager,
      telemetry: this.telemetryManager,
      monitoring: this.monitoringManager,
      health: this.healthManager,
      diagnostics: this.diagnosticsManager,
      metadata: this.metadataManager,
      lineage: this.lineageManager,
      notification: this.notificationManager,
      extensionApi: this.extensionApi
    });

    await this.#afterInstantiation(instance, descriptor, request, context);

    return instance;
  }

  async #getSingleton(descriptor, request, context) {
    const key = this.#instanceKey(descriptor, request);

    if (!this.singletonInstances.has(key)) {
      const instance = await this.#instantiate(descriptor, request, context);
      this.singletonInstances.set(key, instance);
    }

    return this.singletonInstances.get(key);
  }

  async #getScoped(descriptor, request, context) {
    const scopeId = request.scopeId;

    if (!scopeId) {
      throw new ScoringEngineFactoryError(
        'Scoped scoring engine lifecycle requires scopeId.',
        { engineKey: request.engineKey }
      );
    }

    if (!this.scopedInstances.has(scopeId)) {
      this.scopedInstances.set(scopeId, new Map());
    }

    const scope = this.scopedInstances.get(scopeId);
    const key = this.#instanceKey(descriptor, request);

    if (!scope.has(key)) {
      const instance = await this.#instantiate(descriptor, request, context);
      scope.set(key, instance);
    }

    return scope.get(key);
  }

  async #resolveConstructor(descriptor, request) {
    if (descriptor.constructorRef) {
      return descriptor.constructorRef;
    }

    if (descriptor.loader) {
      const loadingKey = this.#loadingKey(descriptor, request);

      if (!this.loadingPromises.has(loadingKey)) {
        this.loadingPromises.set(
          loadingKey,
          Promise.resolve(descriptor.loader()).finally(() => {
            this.loadingPromises.delete(loadingKey);
          })
        );
      }

      const loaded = await this.loadingPromises.get(loadingKey);

      return loaded?.default || loaded?.ScoringEngine || loaded;
    }

    throw new ScoringEngineFactoryError(
      'Scoring engine constructor cannot be resolved.',
      { engineKey: request.engineKey }
    );
  }

  async #resolveDependencies(descriptor, request, context) {
    const dependencyNames = descriptor.dependencies || [];
    const resolved = { ...request.dependencies };

    for (const dependencyName of dependencyNames) {
      if (resolved[dependencyName]) continue;

      if (this.dependencyContainer?.resolve) {
        resolved[dependencyName] = await this.dependencyContainer.resolve(
          dependencyName,
          context
        );
      }
    }

    return Object.freeze(resolved);
  }

  async #resolvePolicies(descriptor, request, context) {
    const descriptorPolicies = descriptor.policies || {};
    const providerPolicies = this.policyProvider?.resolve
      ? await this.policyProvider.resolve(descriptor, context)
      : {};

    return Object.freeze({
      ...descriptorPolicies,
      ...providerPolicies,
      ...request.policies
    });
  }

  async #loadPluginIfRequired(request, context) {
    if (!request.plugin || !this.pluginLoader?.load) return;

    await this.pluginLoader.load({
      plugin: request.plugin,
      tenantId: request.tenantId,
      namespace: request.namespace,
      context
    });
  }

  async #assertFeatureEnabled(request, context) {
    if (!request.featureFlags.length || !this.featureFlagService?.isEnabled) return;

    for (const flag of request.featureFlags) {
      const enabled = await this.featureFlagService.isEnabled(flag, context);

      if (!enabled) {
        throw new ScoringEngineFactoryError('Required feature flag is disabled.', {
          flag,
          engineKey: request.engineKey,
          tenantId: request.tenantId
        });
      }
    }
  }

  async #authorize(request, context) {
    if (!this.securityManager?.authorize) return;

    const allowed = await this.securityManager.authorize({
      action: 'scoring.engine.create',
      resource: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace,
      context
    });

    if (!allowed) {
      throw new ScoringEngineFactoryError(
        'Security authorization failed for scoring engine creation.',
        {
          engineKey: request.engineKey,
          tenantId: request.tenantId
        }
      );
    }
  }

  #assertCompatibility(descriptor, request) {
    if (request.version && descriptor.version) {
      const selected = this.#compareVersion(descriptor.version, request.version);

      if (selected !== 0 && descriptor.version !== request.version) {
        throw new ScoringEngineFactoryError('Scoring engine version mismatch.', {
          requestedVersion: request.version,
          resolvedVersion: descriptor.version,
          engineKey: request.engineKey
        });
      }
    }

    if (
      request.compatibility &&
      descriptor.compatibility &&
      !descriptor.compatibility.includes(request.compatibility)
    ) {
      throw new ScoringEngineFactoryError(
        'Scoring engine compatibility constraint not satisfied.',
        {
          requestedCompatibility: request.compatibility,
          supportedCompatibility: descriptor.compatibility,
          engineKey: request.engineKey
        }
      );
    }
  }

  async #registerGraphs(descriptor, request, context) {
    if (this.dependencyGraph?.registerNode) {
      await this.dependencyGraph.registerNode({
        id: this.#instanceKey(descriptor, request),
        type: 'scoring-engine',
        tenantId: request.tenantId,
        namespace: request.namespace,
        dependencies: descriptor.dependencies || [],
        context
      });
    }

    if (this.executionGraph?.registerNode) {
      await this.executionGraph.registerNode({
        id: this.#instanceKey(descriptor, request),
        type: 'scoring-engine',
        executionMode: request.executionMode,
        tenantId: request.tenantId,
        namespace: request.namespace,
        context
      });
    }
  }

  async #beforeInstantiation(descriptor, request, context) {
    await this.auditManager?.record?.({
      event: 'scoring.engine.instantiate.requested',
      engineKey: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace,
      descriptor
    });

    await this.telemetryManager?.track?.({
      event: 'scoring_engine_factory_before_instantiate',
      engineKey: request.engineKey,
      tenantId: request.tenantId
    });

    await this.monitoringManager?.increment?.(
      'scoring_engine_factory.instantiate.requested',
      1,
      {
        engineKey: request.engineKey,
        tenantId: request.tenantId
      }
    );

    await this.governanceManager?.validate?.({
      type: 'scoring-engine-instantiation',
      descriptor,
      request,
      context
    });
  }

  async #afterInstantiation(instance, descriptor, request, context) {
    if (this.executionPipeline?.attach) {
      await this.executionPipeline.attach(instance, {
        descriptor,
        request,
        context
      });
    }

    await this.metadataManager?.register?.({
      type: 'scoring-engine',
      key: request.engineKey,
      version: descriptor.version || null,
      tenantId: request.tenantId,
      namespace: request.namespace,
      metadata: descriptor.metadata || {}
    });

    await this.lineageManager?.record?.({
      type: 'scoring-engine',
      key: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace,
      source: 'ScoringEngineFactory',
      createdAt: context.createdAt
    });

    await this.healthManager?.register?.({
      type: 'scoring-engine',
      key: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace,
      instance
    });

    await this.diagnosticsManager?.register?.({
      type: 'scoring-engine',
      key: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace,
      instance
    });

    await this.notificationManager?.emit?.({
      event: 'scoring.engine.instantiated',
      engineKey: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace
    });

    await this.auditManager?.record?.({
      event: 'scoring.engine.instantiated',
      engineKey: request.engineKey,
      tenantId: request.tenantId,
      namespace: request.namespace
    });
  }

  #instanceKey(descriptor, request) {
    return [
      request.tenantId,
      request.namespace,
      request.engineKey,
      descriptor.version || request.version || 'latest',
      descriptor.lifecycle || request.lifecycle || 'transient'
    ].join('::');
  }

  #loadingKey(descriptor, request) {
    return [
      request.tenantId,
      request.namespace,
      request.engineKey,
      descriptor.version || request.version || 'latest'
    ].join('::');
  }

  #compareVersion(a, b) {
    const pa = String(a).split('.').map(Number);
    const pb = String(b).split('.').map(Number);
    const length = Math.max(pa.length, pb.length);

    for (let i = 0; i < length; i += 1) {
      const na = pa[i] || 0;
      const nb = pb[i] || 0;

      if (na > nb) return 1;
      if (na < nb) return -1;
    }

    return 0;
  }
}

export default ScoringEngineFactory;