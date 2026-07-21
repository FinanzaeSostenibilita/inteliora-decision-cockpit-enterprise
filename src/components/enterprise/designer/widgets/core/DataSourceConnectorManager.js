/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceConnectorManager.js
 * Path: src/components/enterprise/data/core/DataSourceConnectorManager.js
 *
 * Enterprise manager for datasource connectors.
 */

class DataSourceConnectorManager {
  constructor({
    connectorRegistry,
    dataSourceFactory,
    providerManager,
    adapterManager,
    lifecycleManager,
    credentialProvider,
    secretManager,
    eventBus,
    logger,
    metricsCollector,
    defaultRetryPolicy,
    defaultTimeout = 30000,
    defaultPoolSize = 10,
    healthCheckInterval = 60000,
  } = {}) {
    this.connectorRegistry = connectorRegistry || null;
    this.dataSourceFactory = dataSourceFactory || null;
    this.providerManager = providerManager || null;
    this.adapterManager = adapterManager || null;
    this.lifecycleManager = lifecycleManager || null;
    this.credentialProvider = credentialProvider || null;
    this.secretManager = secretManager || null;
    this.eventBus = eventBus || null;
    this.logger = logger || console;
    this.metricsCollector = metricsCollector || null;

    this.defaultRetryPolicy = defaultRetryPolicy || {
      retries: 3,
      delay: 500,
      factor: 2,
      maxDelay: 5000,
    };

    this.defaultTimeout = defaultTimeout;
    this.defaultPoolSize = defaultPoolSize;
    this.healthCheckInterval = healthCheckInterval;

    this.connectors = new Map();
    this.connectorDefinitions = new Map();
    this.connectorInstances = new Map();
    this.connectionPools = new Map();
    this.circuitBreakers = new Map();
    this.connectorMetrics = new Map();
    this.healthTimers = new Map();
    this.dependencies = new Map();
    this.activeConnectors = new Set();
  }

  registerConnector(definition) {
    this.validateConnectorDefinition(definition);

    const id = definition.id;

    if (this.connectorDefinitions.has(id)) {
      throw new Error(`Connector already registered: ${id}`);
    }

    this.connectorDefinitions.set(id, {
      ...definition,
      version: definition.version || '1.0.0',
      lazy: Boolean(definition.lazy),
      enabled: definition.enabled !== false,
      metadata: definition.metadata || {},
      capabilities: definition.capabilities || [],
      dependencies: definition.dependencies || [],
      retryPolicy: definition.retryPolicy || this.defaultRetryPolicy,
      timeout: definition.timeout || this.defaultTimeout,
      poolSize: definition.poolSize || this.defaultPoolSize,
    });

    this.dependencies.set(id, definition.dependencies || []);
    this.initializeMetrics(id);
    this.initializeCircuitBreaker(id);

    if (this.connectorRegistry?.register) {
      this.connectorRegistry.register(id, definition);
    }

    this.dispatch('connector:registered', { connectorId: id });

    return this;
  }

  unregisterConnector(connectorId) {
    this.assertConnectorExists(connectorId);

    if (this.activeConnectors.has(connectorId)) {
      this.deactivateConnector(connectorId);
    }

    this.closeAllConnections(connectorId);

    this.connectorDefinitions.delete(connectorId);
    this.connectorInstances.delete(connectorId);
    this.connectionPools.delete(connectorId);
    this.circuitBreakers.delete(connectorId);
    this.connectorMetrics.delete(connectorId);
    this.dependencies.delete(connectorId);

    if (this.connectorRegistry?.unregister) {
      this.connectorRegistry.unregister(connectorId);
    }

    this.dispatch('connector:unregistered', { connectorId });

    return this;
  }

  async discoverConnectors(source) {
    if (!source) {
      return Array.from(this.connectorDefinitions.values());
    }

    if (typeof source.discover === 'function') {
      const discovered = await source.discover();

      discovered.forEach((definition) => {
        if (!this.connectorDefinitions.has(definition.id)) {
          this.registerConnector(definition);
        }
      });

      return discovered;
    }

    throw new Error('Invalid connector discovery source');
  }

  async loadConnector(connectorId) {
    this.assertConnectorExists(connectorId);

    if (this.connectorInstances.has(connectorId)) {
      return this.connectorInstances.get(connectorId);
    }

    const definition = this.connectorDefinitions.get(connectorId);

    await this.resolveDependencies(connectorId);
    await this.verifyCompatibility(connectorId);

    const ConnectorClass = await this.resolveConnectorClass(definition);
    const configuration = await this.resolveConnectorConfiguration(definition);

    const instance = new ConnectorClass({
      id: connectorId,
      configuration,
      metadata: definition.metadata,
      capabilities: definition.capabilities,
      credentialProvider: this.credentialProvider,
      secretManager: this.secretManager,
      logger: this.logger,
      eventBus: this.eventBus,
    });

    this.validateConnectorInstance(connectorId, instance);

    this.connectorInstances.set(connectorId, instance);
    this.dispatch('connector:loaded', { connectorId });

    return instance;
  }

  async activateConnector(connectorId) {
    this.assertConnectorExists(connectorId);

    if (this.activeConnectors.has(connectorId)) {
      return this.connectorInstances.get(connectorId);
    }

    const connector = await this.loadConnector(connectorId);

    if (typeof connector.activate === 'function') {
      await connector.activate();
    }

    this.activeConnectors.add(connectorId);
    this.startHealthCheck(connectorId);

    if (this.lifecycleManager?.onConnectorActivated) {
      await this.lifecycleManager.onConnectorActivated(connectorId, connector);
    }

    this.dispatch('connector:activated', { connectorId });

    return connector;
  }

  async deactivateConnector(connectorId) {
    this.assertConnectorExists(connectorId);

    const connector = this.connectorInstances.get(connectorId);

    if (connector && typeof connector.deactivate === 'function') {
      await connector.deactivate();
    }

    this.stopHealthCheck(connectorId);
    this.activeConnectors.delete(connectorId);

    if (this.lifecycleManager?.onConnectorDeactivated) {
      await this.lifecycleManager.onConnectorDeactivated(connectorId, connector);
    }

    this.dispatch('connector:deactivated', { connectorId });

    return this;
  }

  async openConnection(connectorId, options = {}) {
    this.assertConnectorExists(connectorId);

    if (!this.activeConnectors.has(connectorId)) {
      await this.activateConnector(connectorId);
    }

    const breaker = this.circuitBreakers.get(connectorId);

    if (breaker.state === 'open') {
      throw new Error(`Circuit breaker is open for connector: ${connectorId}`);
    }

    return this.executeWithRetry(connectorId, async () => {
      const connector = this.connectorInstances.get(connectorId);
      const connection = await this.withTimeout(
        connector.openConnection(options),
        options.timeout || this.getDefinition(connectorId).timeout
      );

      this.addConnectionToPool(connectorId, connection);
      this.incrementMetric(connectorId, 'connectionsOpened');

      return connection;
    });
  }

  async closeConnection(connectorId, connection) {
    this.assertConnectorExists(connectorId);

    const connector = this.connectorInstances.get(connectorId);

    if (!connector || typeof connector.closeConnection !== 'function') {
      throw new Error(`Connector does not support closeConnection: ${connectorId}`);
    }

    await connector.closeConnection(connection);
    this.removeConnectionFromPool(connectorId, connection);
    this.incrementMetric(connectorId, 'connectionsClosed');

    this.dispatch('connector:connection:closed', { connectorId });

    return this;
  }

  async reconnect(connectorId, connection, options = {}) {
    await this.closeConnection(connectorId, connection);
    return this.openConnection(connectorId, options);
  }

  async closeAllConnections(connectorId) {
    const pool = this.connectionPools.get(connectorId) || [];

    await Promise.all(
      pool.map(async (connection) => {
        try {
          await this.closeConnection(connectorId, connection);
        } catch (error) {
          this.logError(`Failed closing connection for ${connectorId}`, error);
        }
      })
    );

    this.connectionPools.set(connectorId, []);

    return this;
  }

  async execute(connectorId, operation, payload = {}, options = {}) {
    this.assertConnectorExists(connectorId);

    if (!this.activeConnectors.has(connectorId)) {
      await this.activateConnector(connectorId);
    }

    const connector = this.connectorInstances.get(connectorId);

    if (typeof connector.execute !== 'function') {
      throw new Error(`Connector does not support execute: ${connectorId}`);
    }

    return this.executeWithRetry(connectorId, async () => {
      const result = await this.withTimeout(
        connector.execute(operation, payload, options),
        options.timeout || this.getDefinition(connectorId).timeout
      );

      this.incrementMetric(connectorId, 'operationsExecuted');

      return result;
    });
  }

  async healthCheck(connectorId) {
    this.assertConnectorExists(connectorId);

    const connector = await this.loadConnector(connectorId);

    let status;

    if (typeof connector.healthCheck === 'function') {
      status = await connector.healthCheck();
    } else {
      status = {
        healthy: true,
        message: 'Connector loaded successfully',
      };
    }

    this.connectorMetrics.get(connectorId).lastHealthCheckAt = new Date().toISOString();
    this.connectorMetrics.get(connectorId).lastHealthStatus = status;

    this.dispatch('connector:health', {
      connectorId,
      status,
    });

    return status;
  }

  async failover(connectorId, payload = {}) {
    const definition = this.getDefinition(connectorId);
    const candidates = definition.failover || [];

    for (const fallbackId of candidates) {
      try {
        await this.activateConnector(fallbackId);
        this.dispatch('connector:failover', {
          from: connectorId,
          to: fallbackId,
        });

        return this.execute(fallbackId, payload.operation, payload.data, payload.options);
      } catch (error) {
        this.logError(`Failover failed from ${connectorId} to ${fallbackId}`, error);
      }
    }

    throw new Error(`No available failover connector for: ${connectorId}`);
  }

  selectConnectorByLoad(connectorIds) {
    if (!Array.isArray(connectorIds) || connectorIds.length === 0) {
      throw new Error('Connector list cannot be empty');
    }

    return connectorIds
      .map((id) => ({
        id,
        activeConnections: (this.connectionPools.get(id) || []).length,
      }))
      .sort((a, b) => a.activeConnections - b.activeConnections)[0].id;
  }

  getCapabilities(connectorId) {
    return this.getDefinition(connectorId).capabilities || [];
  }

  getMetadata(connectorId) {
    return this.getDefinition(connectorId).metadata || {};
  }

  getMetrics(connectorId) {
    this.assertConnectorExists(connectorId);
    return { ...this.connectorMetrics.get(connectorId) };
  }

  listConnectors() {
    return Array.from(this.connectorDefinitions.values());
  }

  listActiveConnectors() {
    return Array.from(this.activeConnectors);
  }

  async hotReload(connectorId, nextDefinition) {
    this.assertConnectorExists(connectorId);

    const wasActive = this.activeConnectors.has(connectorId);

    if (wasActive) {
      await this.deactivateConnector(connectorId);
    }

    await this.closeAllConnections(connectorId);

    this.connectorDefinitions.set(connectorId, {
      ...this.getDefinition(connectorId),
      ...nextDefinition,
    });

    this.connectorInstances.delete(connectorId);

    if (wasActive) {
      await this.activateConnector(connectorId);
    }

    this.dispatch('connector:hotReloaded', { connectorId });

    return this;
  }

  async resolveDependencies(connectorId, visited = new Set()) {
    if (visited.has(connectorId)) {
      throw new Error(`Circular connector dependency detected: ${connectorId}`);
    }

    visited.add(connectorId);

    const dependencies = this.dependencies.get(connectorId) || [];

    for (const dependencyId of dependencies) {
      this.assertConnectorExists(dependencyId);
      await this.resolveDependencies(dependencyId, visited);
      await this.loadConnector(dependencyId);
    }
  }

  async verifyCompatibility(connectorId) {
    const definition = this.getDefinition(connectorId);

    if (typeof definition.compatibility === 'function') {
      const compatible = await definition.compatibility({
        providerManager: this.providerManager,
        adapterManager: this.adapterManager,
        factory: this.dataSourceFactory,
      });

      if (!compatible) {
        throw new Error(`Connector compatibility verification failed: ${connectorId}`);
      }
    }

    return true;
  }

  async resolveConnectorClass(definition) {
    if (definition.connectorClass) {
      return definition.connectorClass;
    }

    if (typeof definition.loader === 'function') {
      const loaded = await definition.loader();
      return loaded.default || loaded;
    }

    throw new Error(`Connector class or loader missing for connector: ${definition.id}`);
  }

  async resolveConnectorConfiguration(definition) {
    const baseConfig = definition.configuration || {};

    const credentials =
      this.credentialProvider && definition.credentialsKey
        ? await this.credentialProvider.get(definition.credentialsKey)
        : {};

    const secrets =
      this.secretManager && definition.secretsKey
        ? await this.secretManager.get(definition.secretsKey)
        : {};

    return {
      ...baseConfig,
      credentials,
      secrets,
      ssl: definition.ssl || null,
      tls: definition.tls || null,
      proxy: definition.proxy || null,
      auth: definition.auth || null,
      authorization: definition.authorization || null,
    };
  }

  async executeWithRetry(connectorId, operation) {
    const definition = this.getDefinition(connectorId);
    const policy = definition.retryPolicy || this.defaultRetryPolicy;

    let attempt = 0;
    let delay = policy.delay;

    while (attempt <= policy.retries) {
      try {
        const result = await operation();
        this.recordCircuitSuccess(connectorId);
        return result;
      } catch (error) {
        attempt += 1;
        this.recordCircuitFailure(connectorId);
        this.incrementMetric(connectorId, 'operationFailures');

        if (attempt > policy.retries) {
          this.dispatch('connector:operation:failed', {
            connectorId,
            error: error.message,
          });

          throw error;
        }

        await this.sleep(delay);
        delay = Math.min(delay * policy.factor, policy.maxDelay);
      }
    }

    throw new Error(`Retry execution failed for connector: ${connectorId}`);
  }

  addConnectionToPool(connectorId, connection) {
    const definition = this.getDefinition(connectorId);
    const pool = this.connectionPools.get(connectorId) || [];

    if (pool.length >= definition.poolSize) {
      throw new Error(`Connection pool limit reached for connector: ${connectorId}`);
    }

    pool.push(connection);
    this.connectionPools.set(connectorId, pool);

    this.dispatch('connector:connection:opened', { connectorId });
  }

  removeConnectionFromPool(connectorId, connection) {
    const pool = this.connectionPools.get(connectorId) || [];
    this.connectionPools.set(
      connectorId,
      pool.filter((item) => item !== connection)
    );
  }

  startHealthCheck(connectorId) {
    this.stopHealthCheck(connectorId);

    const timer = setInterval(async () => {
      try {
        await this.healthCheck(connectorId);
      } catch (error) {
        this.logError(`Health check failed for connector ${connectorId}`, error);
      }
    }, this.healthCheckInterval);

    this.healthTimers.set(connectorId, timer);
  }

  stopHealthCheck(connectorId) {
    const timer = this.healthTimers.get(connectorId);

    if (timer) {
      clearInterval(timer);
      this.healthTimers.delete(connectorId);
    }
  }

  initializeMetrics(connectorId) {
    this.connectorMetrics.set(connectorId, {
      connectionsOpened: 0,
      connectionsClosed: 0,
      operationsExecuted: 0,
      operationFailures: 0,
      circuitFailures: 0,
      circuitSuccesses: 0,
      lastHealthCheckAt: null,
      lastHealthStatus: null,
      registeredAt: new Date().toISOString(),
    });
  }

  initializeCircuitBreaker(connectorId) {
    this.circuitBreakers.set(connectorId, {
      state: 'closed',
      failures: 0,
      failureThreshold: 5,
      openedAt: null,
      cooldown: 30000,
    });
  }

  recordCircuitFailure(connectorId) {
    const breaker = this.circuitBreakers.get(connectorId);

    breaker.failures += 1;
    this.incrementMetric(connectorId, 'circuitFailures');

    if (breaker.failures >= breaker.failureThreshold) {
      breaker.state = 'open';
      breaker.openedAt = Date.now();

      setTimeout(() => {
        breaker.state = 'half-open';
        this.dispatch('connector:circuit:halfOpen', { connectorId });
      }, breaker.cooldown);

      this.dispatch('connector:circuit:open', { connectorId });
    }
  }

  recordCircuitSuccess(connectorId) {
    const breaker = this.circuitBreakers.get(connectorId);

    breaker.failures = 0;
    breaker.state = 'closed';
    breaker.openedAt = null;

    this.incrementMetric(connectorId, 'circuitSuccesses');
  }

  incrementMetric(connectorId, metric) {
    const metrics = this.connectorMetrics.get(connectorId);

    if (!metrics) {
      return;
    }

    metrics[metric] = (metrics[metric] || 0) + 1;

    if (this.metricsCollector?.increment) {
      this.metricsCollector.increment(`connector.${connectorId}.${metric}`);
    }
  }

  async withTimeout(promise, timeout) {
    let timer;

    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`Connector operation timeout after ${timeout}ms`));
      }, timeout);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timer);
    }
  }

  validateConnectorDefinition(definition) {
    if (!definition || typeof definition !== 'object') {
      throw new Error('Connector definition must be an object');
    }

    if (!definition.id || typeof definition.id !== 'string') {
      throw new Error('Connector definition requires a string id');
    }

    if (!definition.connectorClass && typeof definition.loader !== 'function') {
      throw new Error(`Connector ${definition.id} requires connectorClass or loader`);
    }
  }

  validateConnectorInstance(connectorId, instance) {
    if (!instance || typeof instance !== 'object') {
      throw new Error(`Invalid connector instance: ${connectorId}`);
    }

    const requiredMethods = ['openConnection', 'closeConnection'];

    requiredMethods.forEach((method) => {
      if (typeof instance[method] !== 'function') {
        throw new Error(`Connector ${connectorId} missing required method: ${method}`);
      }
    });
  }

  assertConnectorExists(connectorId) {
    if (!this.connectorDefinitions.has(connectorId)) {
      throw new Error(`Connector not registered: ${connectorId}`);
    }
  }

  getDefinition(connectorId) {
    this.assertConnectorExists(connectorId);
    return this.connectorDefinitions.get(connectorId);
  }

  dispatch(eventName, payload = {}) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, {
        ...payload,
        timestamp: new Date().toISOString(),
      });
    }
  }

  logError(message, error) {
    if (this.logger?.error) {
      this.logger.error(message, error);
    }
  }

  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async shutdown() {
    const connectorIds = Array.from(this.connectorDefinitions.keys());

    await Promise.all(
      connectorIds.map(async (connectorId) => {
        try {
          await this.deactivateConnector(connectorId);
          await this.closeAllConnections(connectorId);
        } catch (error) {
          this.logError(`Shutdown failed for connector ${connectorId}`, error);
        }
      })
    );

    this.healthTimers.forEach((timer) => clearInterval(timer));
    this.healthTimers.clear();
    this.activeConnectors.clear();

    this.dispatch('connectorManager:shutdown');

    return this;
  }
}

export default DataSourceConnectorManager;