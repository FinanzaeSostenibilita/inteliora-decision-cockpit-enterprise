/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Integration Connector Framework
 *
 * @file EnterpriseIntegrationConnector.js
 * @version 2.0.0
 * @license Proprietary
 */

'use strict';

/**
 * @readonly
 * @enum {string}
 */
export const EnterpriseConnectorState = Object.freeze({
  CREATED: 'CREATED',
  CONFIGURED: 'CONFIGURED',
  INITIALIZING: 'INITIALIZING',
  READY: 'READY',
  CONNECTING: 'CONNECTING',
  CONNECTED: 'CONNECTED',
  VALIDATING: 'VALIDATING',
  DEGRADED: 'DEGRADED',
  DISCONNECTING: 'DISCONNECTING',
  DISCONNECTED: 'DISCONNECTED',
  FAILED: 'FAILED',
  DISPOSED: 'DISPOSED'
});

/**
 * @readonly
 * @enum {string}
 */
export const EnterpriseConnectorAuthType = Object.freeze({
  NONE: 'NONE',
  API_KEY: 'API_KEY',
  BASIC: 'BASIC',
  OAUTH2: 'OAUTH2',
  BEARER: 'BEARER',
  CUSTOM: 'CUSTOM'
});

/**
 * @readonly
 * @enum {string}
 */
export const EnterpriseConnectorEventType = Object.freeze({
  STATE_CHANGED: 'connector.state.changed',
  CONNECTING: 'connector.connecting',
  CONNECTED: 'connector.connected',
  DISCONNECTED: 'connector.disconnected',
  FAILED: 'connector.failed',
  HEALTH_CHANGED: 'connector.health.changed',
  AUTH_REFRESHED: 'connector.auth.refreshed',
  RATE_LIMITED: 'connector.rate_limited',
  CIRCUIT_OPENED: 'connector.circuit.opened',
  CIRCUIT_CLOSED: 'connector.circuit.closed',
  OPERATION_STARTED: 'connector.operation.started',
  OPERATION_COMPLETED: 'connector.operation.completed',
  OPERATION_FAILED: 'connector.operation.failed',
  DIAGNOSTIC: 'connector.diagnostic'
});

/**
 * @readonly
 * @enum {string}
 */
export const EnterpriseConnectorHealth = Object.freeze({
  UNKNOWN: 'UNKNOWN',
  HEALTHY: 'HEALTHY',
  DEGRADED: 'DEGRADED',
  UNHEALTHY: 'UNHEALTHY'
});

/**
 * Enterprise connector error.
 */
export class EnterpriseIntegrationConnectorError extends Error {
  /**
   * @param {string} message
   * @param {object} [options]
   */
  constructor(message, options = {}) {
    super(message, { cause: options.cause });
    this.name = 'EnterpriseIntegrationConnectorError';
    this.code = options.code || 'ENTERPRISE_CONNECTOR_ERROR';
    this.connectorId = options.connectorId || null;
    this.operation = options.operation || null;
    this.retryable = Boolean(options.retryable);
    this.metadata = Object.freeze({ ...(options.metadata || {}) });
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Utility validation and runtime helpers.
 * @private
 */
class EnterpriseConnectorGuards {
  static assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new EnterpriseIntegrationConnectorError(`${name} must be a non-null object.`, {
        code: 'INVALID_OBJECT'
      });
    }
  }

  static assertString(value, name, allowEmpty = false) {
    if (typeof value !== 'string' || (!allowEmpty && value.trim().length === 0)) {
      throw new EnterpriseIntegrationConnectorError(`${name} must be a valid string.`, {
        code: 'INVALID_STRING'
      });
    }
  }

  static assertFunction(value, name) {
    if (typeof value !== 'function') {
      throw new EnterpriseIntegrationConnectorError(`${name} must be a function.`, {
        code: 'INVALID_FUNCTION'
      });
    }
  }

  static assertPositiveNumber(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      throw new EnterpriseIntegrationConnectorError(`${name} must be a positive finite number.`, {
        code: 'INVALID_NUMBER'
      });
    }
  }

  static sleep(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new EnterpriseIntegrationConnectorError('Operation aborted.', { code: 'ABORTED' }));
        return;
      }

      const timer = setTimeout(resolve, ms);

      if (signal) {
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new EnterpriseIntegrationConnectorError('Operation aborted.', { code: 'ABORTED' }));
          },
          { once: true }
        );
      }
    });
  }

  static now() {
    return Date.now();
  }

  static id(prefix = 'connector') {
    return `${prefix}-${crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
  }
}

/**
 * Enterprise event emitter with safe listener isolation.
 */
export class EnterpriseConnectorEvents {
  constructor() {
    this.listeners = new Map();
  }

  /**
   * @param {string} eventType
   * @param {Function} listener
   * @returns {Function}
   */
  on(eventType, listener) {
    EnterpriseConnectorGuards.assertString(eventType, 'eventType');
    EnterpriseConnectorGuards.assertFunction(listener, 'listener');

    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }

    this.listeners.get(eventType).add(listener);

    return () => this.off(eventType, listener);
  }

  /**
   * @param {string} eventType
   * @param {Function} listener
   */
  off(eventType, listener) {
    this.listeners.get(eventType)?.delete(listener);
  }

  /**
   * @param {string} eventType
   * @param {object} payload
   */
  emit(eventType, payload = {}) {
    const event = Object.freeze({
      type: eventType,
      timestamp: new Date().toISOString(),
      payload: Object.freeze({ ...payload })
    });

    for (const listener of this.listeners.get(eventType) || []) {
      try {
        listener(event);
      } catch {
        // Listener failures are isolated by design.
      }
    }

    for (const listener of this.listeners.get('*') || []) {
      try {
        listener(event);
      } catch {
        // Listener failures are isolated by design.
      }
    }
  }

  clear() {
    this.listeners.clear();
  }
}

/**
 * Connector metrics collector.
 */
export class EnterpriseConnectorMetrics {
  constructor() {
    this.startedAt = new Date().toISOString();
    this.operations = 0;
    this.successes = 0;
    this.failures = 0;
    this.retries = 0;
    this.timeouts = 0;
    this.rateLimited = 0;
    this.circuitBreakerTrips = 0;
    this.connectionsCreated = 0;
    this.connectionsClosed = 0;
    this.lastLatencyMs = 0;
    this.totalLatencyMs = 0;
    this.lastError = null;
  }

  recordOperation(latencyMs, succeeded, error = null) {
    this.operations += 1;
    this.lastLatencyMs = latencyMs;
    this.totalLatencyMs += latencyMs;

    if (succeeded) this.successes += 1;
    else {
      this.failures += 1;
      this.lastError = error
        ? {
            name: error.name,
            message: error.message,
            code: error.code || 'UNKNOWN',
            timestamp: new Date().toISOString()
          }
        : null;
    }
  }

  snapshot() {
    return Object.freeze({
      startedAt: this.startedAt,
      operations: this.operations,
      successes: this.successes,
      failures: this.failures,
      retries: this.retries,
      timeouts: this.timeouts,
      rateLimited: this.rateLimited,
      circuitBreakerTrips: this.circuitBreakerTrips,
      connectionsCreated: this.connectionsCreated,
      connectionsClosed: this.connectionsClosed,
      lastLatencyMs: this.lastLatencyMs,
      averageLatencyMs: this.operations > 0 ? this.totalLatencyMs / this.operations : 0,
      lastError: this.lastError
    });
  }
}

/**
 * Exponential retry policy.
 */
export class EnterpriseConnectorRetryPolicy {
  /**
   * @param {object} config
   */
  constructor(config = {}) {
    this.maxAttempts = config.maxAttempts ?? 3;
    this.baseDelayMs = config.baseDelayMs ?? 250;
    this.maxDelayMs = config.maxDelayMs ?? 5000;
    this.jitter = config.jitter ?? true;

    EnterpriseConnectorGuards.assertPositiveNumber(this.maxAttempts, 'retry.maxAttempts');
    EnterpriseConnectorGuards.assertPositiveNumber(this.baseDelayMs, 'retry.baseDelayMs');
    EnterpriseConnectorGuards.assertPositiveNumber(this.maxDelayMs, 'retry.maxDelayMs');
  }

  getDelay(attempt) {
    const exponential = Math.min(this.maxDelayMs, this.baseDelayMs * 2 ** Math.max(0, attempt - 1));
    return this.jitter ? Math.round(exponential * (0.75 + Math.random() * 0.5)) : exponential;
  }

  shouldRetry(error, attempt) {
    return attempt < this.maxAttempts && (error?.retryable === true || error?.code === 'TIMEOUT');
  }
}

/**
 * Circuit breaker.
 */
export class EnterpriseConnectorCircuitBreaker {
  constructor(config = {}, events = null, metrics = null) {
    this.failureThreshold = config.failureThreshold ?? 5;
    this.recoveryTimeoutMs = config.recoveryTimeoutMs ?? 30000;
    this.halfOpenMaxSuccesses = config.halfOpenMaxSuccesses ?? 2;
    this.state = 'CLOSED';
    this.failures = 0;
    this.successes = 0;
    this.openedAt = null;
    this.events = events;
    this.metrics = metrics;
  }

  assertAvailable() {
    if (this.state === 'OPEN') {
      const elapsed = EnterpriseConnectorGuards.now() - this.openedAt;

      if (elapsed >= this.recoveryTimeoutMs) {
        this.state = 'HALF_OPEN';
        this.successes = 0;
        return;
      }

      throw new EnterpriseIntegrationConnectorError('Circuit breaker is open.', {
        code: 'CIRCUIT_OPEN',
        retryable: true
      });
    }
  }

  recordSuccess() {
    if (this.state === 'HALF_OPEN') {
      this.successes += 1;
      if (this.successes >= this.halfOpenMaxSuccesses) {
        this.state = 'CLOSED';
        this.failures = 0;
        this.events?.emit(EnterpriseConnectorEventType.CIRCUIT_CLOSED, {});
      }
      return;
    }

    this.failures = 0;
  }

  recordFailure() {
    this.failures += 1;

    if (this.failures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.openedAt = EnterpriseConnectorGuards.now();
      this.metrics && (this.metrics.circuitBreakerTrips += 1);
      this.events?.emit(EnterpriseConnectorEventType.CIRCUIT_OPENED, {
        failureThreshold: this.failureThreshold
      });
    }
  }

  snapshot() {
    return Object.freeze({
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      openedAt: this.openedAt
    });
  }
}

/**
 * Token bucket rate limiter.
 */
export class EnterpriseConnectorRateLimiter {
  constructor(config = {}) {
    this.capacity = config.capacity ?? 100;
    this.refillPerSecond = config.refillPerSecond ?? 50;
    this.tokens = this.capacity;
    this.lastRefill = EnterpriseConnectorGuards.now();

    EnterpriseConnectorGuards.assertPositiveNumber(this.capacity, 'rateLimit.capacity');
    EnterpriseConnectorGuards.assertPositiveNumber(this.refillPerSecond, 'rateLimit.refillPerSecond');
  }

  refill() {
    const now = EnterpriseConnectorGuards.now();
    const elapsedSeconds = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + elapsedSeconds * this.refillPerSecond);
    this.lastRefill = now;
  }

  async acquire(signal) {
    while (true) {
      this.refill();

      if (this.tokens >= 1) {
        this.tokens -= 1;
        return;
      }

      await EnterpriseConnectorGuards.sleep(50, signal);
    }
  }

  snapshot() {
    this.refill();
    return Object.freeze({
      capacity: this.capacity,
      refillPerSecond: this.refillPerSecond,
      availableTokens: this.tokens
    });
  }
}

/**
 * Authentication provider.
 */
export class EnterpriseConnectorAuthenticationProvider {
  constructor(config = {}) {
    this.config = Object.freeze({ type: EnterpriseConnectorAuthType.NONE, ...config });
    this.cachedToken = null;
    this.tokenExpiresAt = 0;
  }

  async getHeaders() {
    switch (this.config.type) {
      case EnterpriseConnectorAuthType.NONE:
        return {};

      case EnterpriseConnectorAuthType.API_KEY:
        return {
          [this.config.headerName || 'x-api-key']: this.requireSecret(this.config.apiKey, 'apiKey')
        };

      case EnterpriseConnectorAuthType.BASIC: {
        const username = this.requireSecret(this.config.username, 'username');
        const password = this.requireSecret(this.config.password, 'password');
        return {
          Authorization: `Basic ${btoa(`${username}:${password}`)}`
        };
      }

      case EnterpriseConnectorAuthType.BEARER:
        return {
          Authorization: `Bearer ${this.requireSecret(this.config.token, 'token')}`
        };

      case EnterpriseConnectorAuthType.OAUTH2:
        return {
          Authorization: `Bearer ${await this.getOAuth2Token()}`
        };

      case EnterpriseConnectorAuthType.CUSTOM:
        EnterpriseConnectorGuards.assertFunction(this.config.getHeaders, 'auth.getHeaders');
        return await this.config.getHeaders();

      default:
        throw new EnterpriseIntegrationConnectorError(`Unsupported authentication type: ${this.config.type}`, {
          code: 'UNSUPPORTED_AUTH_TYPE'
        });
    }
  }

  requireSecret(value, name) {
    if (typeof value !== 'string' || value.length === 0) {
      throw new EnterpriseIntegrationConnectorError(`Missing authentication secret: ${name}.`, {
        code: 'AUTH_SECRET_MISSING'
      });
    }

    return value;
  }

  async getOAuth2Token() {
    const now = EnterpriseConnectorGuards.now();

    if (this.cachedToken && now < this.tokenExpiresAt - 30000) {
      return this.cachedToken;
    }

    EnterpriseConnectorGuards.assertFunction(this.config.refreshToken, 'auth.refreshToken');

    const response = await this.config.refreshToken();

    if (!response || typeof response.accessToken !== 'string') {
      throw new EnterpriseIntegrationConnectorError('OAuth2 refresh did not return a valid access token.', {
        code: 'OAUTH2_REFRESH_FAILED'
      });
    }

    this.cachedToken = response.accessToken;
    this.tokenExpiresAt = now + (response.expiresInMs || 3600000);

    return this.cachedToken;
  }

  clear() {
    this.cachedToken = null;
    this.tokenExpiresAt = 0;
  }
}

/**
 * Enterprise connection pool.
 */
export class EnterpriseConnectorConnectionPool {
  constructor(config = {}, factory, events, metrics) {
    EnterpriseConnectorGuards.assertFunction(factory, 'connectionFactory');

    this.min = config.min ?? 0;
    this.max = config.max ?? 10;
    this.idleTimeoutMs = config.idleTimeoutMs ?? 60000;
    this.factory = factory;
    this.events = events;
    this.metrics = metrics;
    this.available = [];
    this.borrowed = new Set();
    this.closed = false;
  }

  async acquire(context = {}) {
    this.assertOpen();

    const existing = this.available.pop();

    if (existing) {
      this.borrowed.add(existing);
      return existing;
    }

    if (this.borrowed.size + this.available.length >= this.max) {
      throw new EnterpriseIntegrationConnectorError('Connection pool exhausted.', {
        code: 'POOL_EXHAUSTED',
        retryable: true
      });
    }

    const connection = await this.factory(context);
    connection.__enterpriseConnectionId ||= EnterpriseConnectorGuards.id('connection');
    connection.__enterpriseLastUsedAt = EnterpriseConnectorGuards.now();

    this.borrowed.add(connection);
    this.metrics && (this.metrics.connectionsCreated += 1);

    return connection;
  }

  release(connection) {
    if (!this.borrowed.has(connection)) return;

    this.borrowed.delete(connection);
    connection.__enterpriseLastUsedAt = EnterpriseConnectorGuards.now();

    if (!this.closed) {
      this.available.push(connection);
    } else {
      this.closeConnection(connection);
    }
  }

  async withConnection(operation, context = {}) {
    const connection = await this.acquire(context);

    try {
      return await operation(connection);
    } finally {
      this.release(connection);
    }
  }

  async pruneIdle() {
    const now = EnterpriseConnectorGuards.now();
    const retained = [];

    for (const connection of this.available) {
      if (now - connection.__enterpriseLastUsedAt > this.idleTimeoutMs) {
        await this.closeConnection(connection);
      } else {
        retained.push(connection);
      }
    }

    this.available = retained;
  }

  async closeConnection(connection) {
    try {
      if (typeof connection.close === 'function') await connection.close();
      if (typeof connection.dispose === 'function') await connection.dispose();
    } finally {
      this.metrics && (this.metrics.connectionsClosed += 1);
    }
  }

  async closeAll() {
    this.closed = true;

    const all = [...this.available, ...this.borrowed];
    this.available = [];
    this.borrowed.clear();

    await Promise.allSettled(all.map((connection) => this.closeConnection(connection)));
  }

  assertOpen() {
    if (this.closed) {
      throw new EnterpriseIntegrationConnectorError('Connection pool is closed.', {
        code: 'POOL_CLOSED'
      });
    }
  }

  snapshot() {
    return Object.freeze({
      min: this.min,
      max: this.max,
      available: this.available.length,
      borrowed: this.borrowed.size,
      closed: this.closed
    });
  }
}

/**
 * Enterprise transaction context.
 */
export class EnterpriseConnectorTransactionContext {
  constructor(metadata = {}) {
    this.id = EnterpriseConnectorGuards.id('txn');
    this.metadata = Object.freeze({ ...metadata });
    this.startedAt = new Date().toISOString();
    this.completed = false;
    this.rolledBack = false;
  }

  complete() {
    this.completed = true;
  }

  rollback() {
    this.rolledBack = true;
  }

  snapshot() {
    return Object.freeze({
      id: this.id,
      metadata: this.metadata,
      startedAt: this.startedAt,
      completed: this.completed,
      rolledBack: this.rolledBack
    });
  }
}

/**
 * Base class for all enterprise integration connectors.
 */
export class EnterpriseIntegrationConnector {
  /**
   * @param {object} config
   * @param {object} [runtime]
   */
  constructor(config = {}, runtime = {}) {
    EnterpriseConnectorGuards.assertObject(config, 'config');

    this.id = config.id || EnterpriseConnectorGuards.id('integration-connector');
    this.name = config.name || this.constructor.name;
    this.version = config.version || '2.0.0';
    this.metadata = Object.freeze({ ...(config.metadata || {}) });
    this.config = Object.freeze({ ...config });
    this.runtime = runtime;

    this.state = EnterpriseConnectorState.CREATED;
    this.health = EnterpriseConnectorHealth.UNKNOWN;
    this.events = new EnterpriseConnectorEvents();
    this.metrics = new EnterpriseConnectorMetrics();
    this.retryPolicy = new EnterpriseConnectorRetryPolicy(config.retry || {});
    this.rateLimiter = new EnterpriseConnectorRateLimiter(config.rateLimit || {});
    this.circuitBreaker = new EnterpriseConnectorCircuitBreaker(config.circuitBreaker || {}, this.events, this.metrics);
    this.authProvider = new EnterpriseConnectorAuthenticationProvider(config.auth || {});
    this.sessions = new Map();
    this.diagnostics = [];
    this.disposed = false;

    this.pool = new EnterpriseConnectorConnectionPool(
      config.pool || {},
      async (context) => this.createConnection(context),
      this.events,
      this.metrics
    );

    this.transition(EnterpriseConnectorState.CONFIGURED);
  }

  /**
   * Initializes the connector.
   * @returns {Promise<void>}
   */
  async initialize() {
    this.assertNotDisposed();
    this.transition(EnterpriseConnectorState.INITIALIZING);

    try {
      await this.onInitialize();
      this.transition(EnterpriseConnectorState.READY);
    } catch (error) {
      this.fail(error, 'initialize');
      throw error;
    }
  }

  /**
   * Opens the connector.
   * @returns {Promise<void>}
   */
  async connect() {
    this.assertNotDisposed();
    this.transition(EnterpriseConnectorState.CONNECTING);
    this.events.emit(EnterpriseConnectorEventType.CONNECTING, this.contextPayload());

    try {
      await this.pool.acquire({ reason: 'connect-validation' }).then((connection) => {
        this.pool.release(connection);
      });

      this.transition(EnterpriseConnectorState.CONNECTED);
      this.events.emit(EnterpriseConnectorEventType.CONNECTED, this.contextPayload());
    } catch (error) {
      this.fail(error, 'connect');
      throw error;
    }
  }

  /**
   * Disconnects the connector.
   * @returns {Promise<void>}
   */
  async disconnect() {
    if (this.state === EnterpriseConnectorState.DISPOSED) return;

    this.transition(EnterpriseConnectorState.DISCONNECTING);

    try {
      await this.pool.closeAll();
      this.authProvider.clear();
      this.sessions.clear();
      await this.onDisconnect();

      this.transition(EnterpriseConnectorState.DISCONNECTED);
      this.events.emit(EnterpriseConnectorEventType.DISCONNECTED, this.contextPayload());
    } catch (error) {
      this.fail(error, 'disconnect');
      throw error;
    }
  }

  /**
   * Disposes connector resources.
   * @returns {Promise<void>}
   */
  async dispose() {
    if (this.disposed) return;

    await this.disconnect().catch((error) => {
      this.recordDiagnostic('dispose.disconnect.failed', { error: this.serializeError(error) });
    });

    this.events.clear();
    this.disposed = true;
    this.transition(EnterpriseConnectorState.DISPOSED);
  }

  /**
   * Executes a managed operation with retry, timeout, rate limit and circuit breaker.
   *
   * @param {string} operationName
   * @param {Function} operation
   * @param {object} [options]
   * @returns {Promise<*>}
   */
  async execute(operationName, operation, options = {}) {
    EnterpriseConnectorGuards.assertString(operationName, 'operationName');
    EnterpriseConnectorGuards.assertFunction(operation, 'operation');
    this.assertOperational();

    const timeoutMs = options.timeoutMs || this.config.timeoutMs || 30000;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = EnterpriseConnectorGuards.now();

    this.events.emit(EnterpriseConnectorEventType.OPERATION_STARTED, {
      ...this.contextPayload(),
      operationName
    });

    try {
      this.circuitBreaker.assertAvailable();
      await this.rateLimiter.acquire(controller.signal);

      let attempt = 0;

      while (true) {
        attempt += 1;

        try {
          const result = await this.pool.withConnection(
            async (connection) =>
              operation({
                connector: this,
                connection,
                headers: await this.authProvider.getHeaders(),
                signal: controller.signal,
                session: this.createSession(),
                transaction: options.transaction || null
              }),
            { operationName }
          );

          const latencyMs = EnterpriseConnectorGuards.now() - startedAt;
          this.metrics.recordOperation(latencyMs, true);
          this.circuitBreaker.recordSuccess();

          this.events.emit(EnterpriseConnectorEventType.OPERATION_COMPLETED, {
            ...this.contextPayload(),
            operationName,
            latencyMs
          });

          return result;
        } catch (error) {
          if (controller.signal.aborted) {
            this.metrics.timeouts += 1;
            throw new EnterpriseIntegrationConnectorError(`Operation timed out: ${operationName}.`, {
              code: 'TIMEOUT',
              operation: operationName,
              connectorId: this.id,
              retryable: true,
              cause: error
            });
          }

          if (!this.retryPolicy.shouldRetry(error, attempt)) {
            throw error;
          }

          this.metrics.retries += 1;
          await EnterpriseConnectorGuards.sleep(this.retryPolicy.getDelay(attempt), controller.signal);
        }
      }
    } catch (error) {
      const latencyMs = EnterpriseConnectorGuards.now() - startedAt;
      this.metrics.recordOperation(latencyMs, false, error);
      this.circuitBreaker.recordFailure();

      this.events.emit(EnterpriseConnectorEventType.OPERATION_FAILED, {
        ...this.contextPayload(),
        operationName,
        latencyMs,
        error: this.serializeError(error)
      });

      throw this.normalizeError(error, operationName);
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Executes a batch operation.
   *
   * @param {string} operationName
   * @param {Array<*>} items
   * @param {Function} handler
   * @param {object} [options]
   * @returns {Promise<Array<*>>}
   */
  async executeBatch(operationName, items, handler, options = {}) {
    if (!Array.isArray(items)) {
      throw new EnterpriseIntegrationConnectorError('Batch items must be an array.', {
        code: 'INVALID_BATCH'
      });
    }

    const concurrency = options.concurrency || this.config.batchConcurrency || 5;
    const results = [];
    let cursor = 0;

    const worker = async () => {
      while (cursor < items.length) {
        const index = cursor++;
        results[index] = await this.execute(`${operationName}[${index}]`, (ctx) => handler(items[index], ctx), options);
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
    return results;
  }

  /**
   * Creates an async stream operation.
   *
   * @param {string} operationName
   * @param {Function} producer
   * @param {object} [options]
   * @returns {AsyncGenerator<*, void, void>}
   */
  async *stream(operationName, producer, options = {}) {
    const iterator = await this.execute(operationName, producer, options);

    if (!iterator || typeof iterator[Symbol.asyncIterator] !== 'function') {
      throw new EnterpriseIntegrationConnectorError('Streaming producer must return an async iterator.', {
        code: 'INVALID_STREAM'
      });
    }

    for await (const chunk of iterator) {
      yield chunk;
    }
  }

  /**
   * Validates connector connection.
   * @returns {Promise<object>}
   */
  async validateConnection() {
    this.transition(EnterpriseConnectorState.VALIDATING);

    try {
      const result = await this.execute('validateConnection', async () => this.onValidateConnection(), {
        timeoutMs: this.config.validationTimeoutMs || 10000
      });

      this.setHealth(EnterpriseConnectorHealth.HEALTHY, result);
      this.transition(EnterpriseConnectorState.CONNECTED);

      return result;
    } catch (error) {
      this.setHealth(EnterpriseConnectorHealth.UNHEALTHY, { error: this.serializeError(error) });
      this.transition(EnterpriseConnectorState.DEGRADED);
      throw error;
    }
  }

  /**
   * Runs health check.
   * @returns {Promise<object>}
   */
  async healthCheck() {
    const startedAt = EnterpriseConnectorGuards.now();

    try {
      const validation = await this.validateConnection();
      return Object.freeze({
        connectorId: this.id,
        health: this.health,
        latencyMs: EnterpriseConnectorGuards.now() - startedAt,
        validation,
        metrics: this.metrics.snapshot(),
        circuitBreaker: this.circuitBreaker.snapshot(),
        pool: this.pool.snapshot()
      });
    } catch (error) {
      return Object.freeze({
        connectorId: this.id,
        health: this.health,
        latencyMs: EnterpriseConnectorGuards.now() - startedAt,
        error: this.serializeError(error),
        metrics: this.metrics.snapshot(),
        circuitBreaker: this.circuitBreaker.snapshot(),
        pool: this.pool.snapshot()
      });
    }
  }

  /**
   * Creates a transaction context.
   * @param {object} [metadata]
   * @returns {EnterpriseConnectorTransactionContext}
   */
  createTransaction(metadata = {}) {
    return new EnterpriseConnectorTransactionContext(metadata);
  }

  /**
   * Registers an event listener.
   * @param {string} eventType
   * @param {Function} listener
   * @returns {Function}
   */
  on(eventType, listener) {
    return this.events.on(eventType, listener);
  }

  /**
   * Creates provider-specific connection.
   * Subclasses may override this method.
   *
   * @param {object} context
   * @returns {Promise<object>}
   */
  async createConnection(context = {}) {
    if (typeof this.config.connectionFactory === 'function') {
      return await this.config.connectionFactory({
        connector: this,
        context,
        headers: await this.authProvider.getHeaders()
      });
    }

    return Object.freeze({
      id: EnterpriseConnectorGuards.id('default-connection'),
      createdAt: new Date().toISOString(),
      close: async () => undefined
    });
  }

  async onInitialize() {
    await this.invokeRuntimeHook('integration:onConnectorInitialize', this.contextPayload());
  }

  async onDisconnect() {
    await this.invokeRuntimeHook('integration:onConnectorDisconnect', this.contextPayload());
  }

  async onValidateConnection() {
    return Object.freeze({
      valid: true,
      checkedAt: new Date().toISOString()
    });
  }

  createSession() {
    const session = Object.freeze({
      id: EnterpriseConnectorGuards.id('session'),
      connectorId: this.id,
      createdAt: new Date().toISOString()
    });

    this.sessions.set(session.id, session);
    return session;
  }

  transition(nextState) {
    const previousState = this.state;
    this.state = nextState;

    this.events.emit(EnterpriseConnectorEventType.STATE_CHANGED, {
      ...this.contextPayload(),
      previousState,
      nextState
    });
  }

  setHealth(health, details = {}) {
    const previousHealth = this.health;
    this.health = health;

    this.events.emit(EnterpriseConnectorEventType.HEALTH_CHANGED, {
      ...this.contextPayload(),
      previousHealth,
      nextHealth: health,
      details
    });
  }

  fail(error, operation) {
    this.transition(EnterpriseConnectorState.FAILED);

    this.events.emit(EnterpriseConnectorEventType.FAILED, {
      ...this.contextPayload(),
      operation,
      error: this.serializeError(error)
    });
  }

  normalizeError(error, operation) {
    if (error instanceof EnterpriseIntegrationConnectorError) return error;

    return new EnterpriseIntegrationConnectorError(error?.message || 'Connector operation failed.', {
      code: error?.code || 'CONNECTOR_OPERATION_FAILED',
      connectorId: this.id,
      operation,
      retryable: Boolean(error?.retryable),
      cause: error
    });
  }

  serializeError(error) {
    return Object.freeze({
      name: error?.name || 'Error',
      message: error?.message || String(error),
      code: error?.code || 'UNKNOWN',
      retryable: Boolean(error?.retryable),
      timestamp: new Date().toISOString()
    });
  }

  recordDiagnostic(type, details = {}) {
    const diagnostic = Object.freeze({
      type,
      connectorId: this.id,
      timestamp: new Date().toISOString(),
      details: Object.freeze({ ...details })
    });

    this.diagnostics.push(diagnostic);
    this.events.emit(EnterpriseConnectorEventType.DIAGNOSTIC, diagnostic);

    return diagnostic;
  }

  async invokeRuntimeHook(hookName, payload) {
    const hooks = [
      this.runtime?.hooks?.[hookName],
      this.runtime?.integration?.hooks?.[hookName],
      this.runtime?.security?.hooks?.[hookName],
      this.runtime?.diagnostics?.hooks?.[hookName],
      this.runtime?.metrics?.hooks?.[hookName],
      this.runtime?.scheduler?.hooks?.[hookName]
    ].filter(Boolean);

    for (const hook of hooks) {
      if (typeof hook === 'function') {
        await hook(payload);
      }
    }
  }

  contextPayload() {
    return Object.freeze({
      connectorId: this.id,
      name: this.name,
      version: this.version,
      state: this.state,
      health: this.health,
      metadata: this.metadata
    });
  }

  assertNotDisposed() {
    if (this.disposed || this.state === EnterpriseConnectorState.DISPOSED) {
      throw new EnterpriseIntegrationConnectorError('Connector has been disposed.', {
        code: 'CONNECTOR_DISPOSED',
        connectorId: this.id
      });
    }
  }

  assertOperational() {
    this.assertNotDisposed();

    if (
      ![
        EnterpriseConnectorState.READY,
        EnterpriseConnectorState.CONNECTED,
        EnterpriseConnectorState.DEGRADED,
        EnterpriseConnectorState.VALIDATING
      ].includes(this.state)
    ) {
      throw new EnterpriseIntegrationConnectorError(`Connector is not operational in state ${this.state}.`, {
        code: 'CONNECTOR_NOT_OPERATIONAL',
        connectorId: this.id
      });
    }
  }

  snapshot() {
    return Object.freeze({
      id: this.id,
      name: this.name,
      version: this.version,
      state: this.state,
      health: this.health,
      metadata: this.metadata,
      metrics: this.metrics.snapshot(),
      circuitBreaker: this.circuitBreaker.snapshot(),
      pool: this.pool.snapshot(),
      rateLimit: this.rateLimiter.snapshot(),
      diagnostics: Object.freeze([...this.diagnostics])
    });
  }
}

/**
 * Connector provider registry.
 */
export class EnterpriseIntegrationConnectorRegistry {
  constructor() {
    this.providers = new Map();
  }

  /**
   * @param {string} type
   * @param {typeof EnterpriseIntegrationConnector} connectorClass
   */
  register(type, connectorClass) {
    EnterpriseConnectorGuards.assertString(type, 'type');

    if (typeof connectorClass !== 'function') {
      throw new EnterpriseIntegrationConnectorError('connectorClass must be a constructor.', {
        code: 'INVALID_CONNECTOR_CLASS'
      });
    }

    this.providers.set(type, connectorClass);
  }

  /**
   * @param {string} type
   * @param {object} config
   * @param {object} runtime
   * @returns {EnterpriseIntegrationConnector}
   */
  create(type, config = {}, runtime = {}) {
    const ConnectorClass = this.providers.get(type);

    if (!ConnectorClass) {
      throw new EnterpriseIntegrationConnectorError(`Connector provider not registered: ${type}.`, {
        code: 'CONNECTOR_PROVIDER_NOT_FOUND'
      });
    }

    return new ConnectorClass(config, runtime);
  }

  list() {
    return Object.freeze([...this.providers.keys()]);
  }
}

export default EnterpriseIntegrationConnector;