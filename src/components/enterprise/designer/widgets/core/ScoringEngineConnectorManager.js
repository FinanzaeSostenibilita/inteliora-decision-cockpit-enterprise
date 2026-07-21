/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * ScoringEngineConnectorManager.js
 *
 * Enterprise Connector Manager centrale per gli Scoring Engines.
 */

class ScoringEngineConnectorManager {
  constructor({
    registry,
    providerManager,
    adapterManager,
    dataLayer,
    aiInsightLayer,
    governance,
    security,
    audit,
    notifications,
    metadata,
    lineage,
    telemetry,
    monitoring,
    health,
    diagnostics,
    dependencyGraph,
    executionGraph,
    executionPipeline,
    policyEngine,
    featureFlags,
    logger
  } = {}) {
    this.registry = registry;
    this.providerManager = providerManager;
    this.adapterManager = adapterManager;

    this.dataLayer = dataLayer;
    this.aiInsightLayer = aiInsightLayer;
    this.governance = governance;
    this.security = security;
    this.audit = audit;
    this.notifications = notifications;
    this.metadata = metadata;
    this.lineage = lineage;
    this.telemetry = telemetry;
    this.monitoring = monitoring;
    this.health = health;
    this.diagnostics = diagnostics;
    this.dependencyGraph = dependencyGraph;
    this.executionGraph = executionGraph;
    this.executionPipeline = executionPipeline;
    this.policyEngine = policyEngine;
    this.featureFlags = featureFlags;
    this.logger = logger || console;

    this.connectors = new Map();
    this.activeConnectors = new Map();
    this.loadedConnectors = new Map();
    this.connectorCapabilities = new Map();
    this.connectorDependencies = new Map();
    this.connectorNamespaces = new Map();
    this.connectorTenants = new Map();
    this.connectorPolicies = new Map();
    this.connectorVersions = new Map();
    this.connectorPriorities = new Map();
    this.connectorFallbacks = new Map();
    this.extensionApi = new Map();

    this.locked = false;
  }

  freezeContext(context = {}) {
    return Object.freeze({
      tenantId: context.tenantId || "default",
      namespace: context.namespace || "global",
      runtimeConfig: Object.freeze({ ...(context.runtimeConfig || {}) }),
      featureFlags: Object.freeze({ ...(context.featureFlags || {}) }),
      policies: Object.freeze({ ...(context.policies || {}) }),
      metadata: Object.freeze({ ...(context.metadata || {}) }),
      timestamp: new Date().toISOString()
    });
  }

  assertMutable() {
    if (this.locked) {
      throw new Error("ScoringEngineConnectorManager is locked for mutation.");
    }
  }

  lock() {
    this.locked = true;
  }

  unlock() {
    this.locked = false;
  }

  registerConnector(definition) {
    this.assertMutable();

    if (!definition || !definition.id || !definition.factory) {
      throw new Error("Invalid scoring connector definition.");
    }

    const connectorId = definition.id;

    if (this.connectors.has(connectorId)) {
      throw new Error(`Connector already registered: ${connectorId}`);
    }

    const normalized = Object.freeze({
      id: connectorId,
      name: definition.name || connectorId,
      type: definition.type || "generic",
      version: definition.version || "1.0.0",
      namespace: definition.namespace || "global",
      tenantScope: definition.tenantScope || "multi-tenant",
      priority: Number.isFinite(definition.priority) ? definition.priority : 100,
      capabilities: Object.freeze([...(definition.capabilities || [])]),
      dependencies: Object.freeze([...(definition.dependencies || [])]),
      compatibleWith: Object.freeze({ ...(definition.compatibleWith || {}) }),
      fallbackConnectors: Object.freeze([...(definition.fallbackConnectors || [])]),
      policies: Object.freeze({ ...(definition.policies || {}) }),
      lazy: definition.lazy !== false,
      factory: definition.factory,
      metadata: Object.freeze({ ...(definition.metadata || {}) })
    });

    this.connectors.set(connectorId, normalized);
    this.connectorCapabilities.set(connectorId, normalized.capabilities);
    this.connectorDependencies.set(connectorId, normalized.dependencies);
    this.connectorNamespaces.set(connectorId, normalized.namespace);
    this.connectorTenants.set(connectorId, normalized.tenantScope);
    this.connectorPolicies.set(connectorId, normalized.policies);
    this.connectorVersions.set(connectorId, normalized.version);
    this.connectorPriorities.set(connectorId, normalized.priority);
    this.connectorFallbacks.set(connectorId, normalized.fallbackConnectors);

    this.registry?.register?.("scoring.connector", normalized);
    this.metadata?.register?.("scoring.connector", normalized);
    this.dependencyGraph?.registerNode?.(connectorId, normalized.dependencies);

    this.audit?.record?.({
      action: "SCORING_CONNECTOR_REGISTERED",
      connectorId,
      timestamp: new Date().toISOString()
    });

    return normalized;
  }

  unregisterConnector(connectorId) {
    this.assertMutable();

    if (!this.connectors.has(connectorId)) {
      return false;
    }

    this.deactivateConnector(connectorId);
    this.unloadConnector(connectorId);

    this.connectors.delete(connectorId);
    this.connectorCapabilities.delete(connectorId);
    this.connectorDependencies.delete(connectorId);
    this.connectorNamespaces.delete(connectorId);
    this.connectorTenants.delete(connectorId);
    this.connectorPolicies.delete(connectorId);
    this.connectorVersions.delete(connectorId);
    this.connectorPriorities.delete(connectorId);
    this.connectorFallbacks.delete(connectorId);

    this.registry?.unregister?.("scoring.connector", connectorId);
    this.metadata?.unregister?.("scoring.connector", connectorId);
    this.dependencyGraph?.removeNode?.(connectorId);

    this.audit?.record?.({
      action: "SCORING_CONNECTOR_UNREGISTERED",
      connectorId,
      timestamp: new Date().toISOString()
    });

    return true;
  }

  discoverConnectors(filter = {}) {
    return [...this.connectors.values()]
      .filter(connector => {
        if (filter.type && connector.type !== filter.type) return false;
        if (filter.namespace && connector.namespace !== filter.namespace) return false;
        if (filter.capability && !connector.capabilities.includes(filter.capability)) return false;
        if (filter.tenantId && connector.tenantScope !== "multi-tenant" && connector.tenantScope !== filter.tenantId) return false;
        return true;
      })
      .sort((a, b) => a.priority - b.priority);
  }

  resolveConnector(criteria = {}, context = {}) {
    const executionContext = this.freezeContext(context);

    const candidates = this.discoverConnectors({
      type: criteria.type,
      namespace: criteria.namespace || executionContext.namespace,
      capability: criteria.capability,
      tenantId: executionContext.tenantId
    });

    const compatible = candidates.filter(connector =>
      this.isCompatible(connector, criteria) &&
      this.isFeatureEnabled(connector, executionContext) &&
      this.isPolicyAllowed(connector, executionContext)
    );

    if (compatible.length === 0) {
      return this.resolveFallback(criteria, executionContext);
    }

    return compatible[0];
  }

  resolveFallback(criteria, context) {
    const allFallbacks = [...this.connectorFallbacks.entries()]
      .flatMap(([source, fallbacks]) => fallbacks.map(target => ({ source, target })));

    for (const fallback of allFallbacks) {
      const connector = this.connectors.get(fallback.target);

      if (
        connector &&
        this.isCompatible(connector, criteria) &&
        this.isFeatureEnabled(connector, context) &&
        this.isPolicyAllowed(connector, context)
      ) {
        return connector;
      }
    }

    throw new Error("No compatible scoring connector found.");
  }

  isCompatible(connector, criteria = {}) {
    if (criteria.version && !this.satisfiesVersion(connector.version, criteria.version)) {
      return false;
    }

    if (criteria.compatibility) {
      return Object.entries(criteria.compatibility).every(([key, value]) => {
        return connector.compatibleWith[key] === value || connector.compatibleWith[key] === "*";
      });
    }

    return true;
  }

  satisfiesVersion(actual, expected) {
    const parse = value => String(value).split(".").map(part => Number(part));
    const [aMajor, aMinor = 0, aPatch = 0] = parse(actual);
    const [eMajor, eMinor = 0, ePatch = 0] = parse(expected);

    if (String(expected).startsWith("^")) {
      return aMajor === Number(String(expected).slice(1).split(".")[0]);
    }

    if (String(expected).startsWith("~")) {
      return aMajor === Number(String(expected).slice(1).split(".")[0]) &&
             aMinor === Number(String(expected).slice(1).split(".")[1] || 0);
    }

    return aMajor > eMajor ||
      (aMajor === eMajor && aMinor > eMinor) ||
      (aMajor === eMajor && aMinor === eMinor && aPatch >= ePatch);
  }

  isFeatureEnabled(connector, context) {
    if (!this.featureFlags?.isEnabled) return true;
    return this.featureFlags.isEnabled(`scoring.connector.${connector.id}`, context);
  }

  isPolicyAllowed(connector, context) {
    if (!this.policyEngine?.authorize) return true;

    return this.policyEngine.authorize({
      subject: "scoring.connector",
      action: "use",
      resource: connector.id,
      context,
      policies: connector.policies
    });
  }

  async loadConnector(connectorId, context = {}) {
    const connector = this.connectors.get(connectorId);

    if (!connector) {
      throw new Error(`Connector not registered: ${connectorId}`);
    }

    if (this.loadedConnectors.has(connectorId)) {
      return this.loadedConnectors.get(connectorId);
    }

    const executionContext = this.freezeContext(context);

    await this.security?.validateExecutionContext?.(executionContext);

    const instance = await connector.factory({
      connector,
      context: executionContext,
      registry: this.registry,
      providerManager: this.providerManager,
      adapterManager: this.adapterManager,
      dataLayer: this.dataLayer,
      aiInsightLayer: this.aiInsightLayer,
      governance: this.governance,
      audit: this.audit,
      notifications: this.notifications,
      metadata: this.metadata,
      lineage: this.lineage,
      telemetry: this.telemetry,
      monitoring: this.monitoring,
      health: this.health,
      diagnostics: this.diagnostics,
      executionPipeline: this.executionPipeline,
      dependencyGraph: this.dependencyGraph,
      executionGraph: this.executionGraph
    });

    if (!instance || typeof instance.execute !== "function") {
      throw new Error(`Connector ${connectorId} must expose an execute() function.`);
    }

    this.loadedConnectors.set(connectorId, instance);

    this.executionGraph?.registerNode?.(connectorId, {
      type: "scoring.connector",
      version: connector.version,
      namespace: connector.namespace
    });

    this.telemetry?.emit?.("scoring.connector.loaded", {
      connectorId,
      timestamp: new Date().toISOString()
    });

    return instance;
  }

  async unloadConnector(connectorId) {
    const instance = this.loadedConnectors.get(connectorId);

    if (!instance) {
      return false;
    }

    if (typeof instance.dispose === "function") {
      await instance.dispose();
    }

    this.loadedConnectors.delete(connectorId);
    this.activeConnectors.delete(connectorId);

    this.telemetry?.emit?.("scoring.connector.unloaded", {
      connectorId,
      timestamp: new Date().toISOString()
    });

    return true;
  }

  async activateConnector(connectorId, context = {}) {
    const instance = await this.loadConnector(connectorId, context);
    const executionContext = this.freezeContext(context);

    if (typeof instance.activate === "function") {
      await instance.activate(executionContext);
    }

    this.activeConnectors.set(connectorId, {
      instance,
      activatedAt: new Date().toISOString(),
      context: executionContext
    });

    this.health?.markHealthy?.(connectorId);

    this.audit?.record?.({
      action: "SCORING_CONNECTOR_ACTIVATED",
      connectorId,
      tenantId: executionContext.tenantId,
      namespace: executionContext.namespace,
      timestamp: new Date().toISOString()
    });

    return instance;
  }

  async deactivateConnector(connectorId) {
    const active = this.activeConnectors.get(connectorId);

    if (!active) {
      return false;
    }

    if (typeof active.instance.deactivate === "function") {
      await active.instance.deactivate(active.context);
    }

    this.activeConnectors.delete(connectorId);
    this.health?.markInactive?.(connectorId);

    this.audit?.record?.({
      action: "SCORING_CONNECTOR_DEACTIVATED",
      connectorId,
      timestamp: new Date().toISOString()
    });

    return true;
  }

  async execute(criteria = {}, payload = {}, context = {}) {
    const connector = this.resolveConnector(criteria, context);
    const instance = await this.activateConnector(connector.id, context);
    const executionContext = this.freezeContext(context);

    const pipelineInput = Object.freeze({
      connectorId: connector.id,
      connectorType: connector.type,
      payload: Object.freeze({ ...payload }),
      context: executionContext
    });

    this.lineage?.record?.({
      type: "SCORING_CONNECTOR_EXECUTION_STARTED",
      connectorId: connector.id,
      tenantId: executionContext.tenantId,
      namespace: executionContext.namespace,
      timestamp: new Date().toISOString()
    });

    this.monitoring?.increment?.("scoring.connector.execution.count", {
      connectorId: connector.id
    });

    try {
      const result = this.executionPipeline?.run
        ? await this.executionPipeline.run(instance, pipelineInput)
        : await instance.execute(pipelineInput);

      this.telemetry?.emit?.("scoring.connector.execution.completed", {
        connectorId: connector.id,
        timestamp: new Date().toISOString()
      });

      return Object.freeze({
        connectorId: connector.id,
        version: connector.version,
        result
      });
    } catch (error) {
      this.diagnostics?.captureException?.(error, {
        connectorId: connector.id,
        criteria,
        context: executionContext
      });

      this.notifications?.notify?.({
        type: "SCORING_CONNECTOR_EXECUTION_FAILED",
        connectorId: connector.id,
        message: error.message
      });

      const fallback = this.resolveFallback(criteria, executionContext);

      if (fallback.id !== connector.id) {
        const fallbackInstance = await this.activateConnector(fallback.id, context);
        const fallbackResult = await fallbackInstance.execute(pipelineInput);

        return Object.freeze({
          connectorId: fallback.id,
          fallbackFrom: connector.id,
          version: fallback.version,
          result: fallbackResult
        });
      }

      throw error;
    }
  }

  selectConnectors(criteria = {}, context = {}) {
    const executionContext = this.freezeContext(context);

    return this.discoverConnectors({
      type: criteria.type,
      namespace: criteria.namespace || executionContext.namespace,
      capability: criteria.capability,
      tenantId: executionContext.tenantId
    }).filter(connector =>
      this.isCompatible(connector, criteria) &&
      this.isFeatureEnabled(connector, executionContext) &&
      this.isPolicyAllowed(connector, executionContext)
    );
  }

  getCapabilities(connectorId) {
    return this.connectorCapabilities.get(connectorId) || [];
  }

  getConnector(connectorId) {
    return this.connectors.get(connectorId) || null;
  }

  getActiveConnectors() {
    return [...this.activeConnectors.keys()];
  }

  getLoadedConnectors() {
    return [...this.loadedConnectors.keys()];
  }

  registerExtension(name, handler) {
    if (!name || typeof handler !== "function") {
      throw new Error("Invalid connector extension registration.");
    }

    this.extensionApi.set(name, handler);
  }

  async invokeExtension(name, payload = {}, context = {}) {
    const handler = this.extensionApi.get(name);

    if (!handler) {
      throw new Error(`Connector extension not registered: ${name}`);
    }

    return handler(Object.freeze({
      payload: Object.freeze({ ...payload }),
      context: this.freezeContext(context),
      manager: this
    }));
  }

  getHealthSnapshot() {
    return Object.freeze({
      registered: this.connectors.size,
      loaded: this.loadedConnectors.size,
      active: this.activeConnectors.size,
      connectors: Object.freeze([...this.connectors.keys()])
    });
  }
}

export default ScoringEngineConnectorManager;