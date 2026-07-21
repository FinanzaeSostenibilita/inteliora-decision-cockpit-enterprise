/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Integration Adapter
 *
 * Path:
 * src/components/enterprise/designer/engine/integration/EnterpriseIntegrationAdapter.js
 */

export const ADAPTER_STATUS = Object.freeze({
  CREATED: 'created',
  INITIALIZING: 'initializing',
  READY: 'ready',
  RUNNING: 'running',
  PAUSED: 'paused',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  ERROR: 'error',
  DISPOSED: 'disposed',
});

export const ADAPTER_EVENTS = Object.freeze({
  REGISTERED: 'adapter:registered',
  UNREGISTERED: 'adapter:unregistered',
  INITIALIZED: 'adapter:initialized',
  STARTED: 'adapter:started',
  PAUSED: 'adapter:paused',
  RESUMED: 'adapter:resumed',
  STOPPED: 'adapter:stopped',
  DISPOSED: 'adapter:disposed',
  REQUEST_MAPPED: 'adapter:request:mapped',
  RESPONSE_MAPPED: 'adapter:response:mapped',
  ERROR: 'adapter:error',
  RETRY: 'adapter:retry',
  DEAD_LETTER: 'adapter:dead-letter',
  HEALTH: 'adapter:health',
  CONFIG_RELOADED: 'adapter:config:reloaded',
});

export class EnterpriseIntegrationAdapterError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterpriseIntegrationAdapterError';
    this.code = details.code || 'ADAPTER_ERROR';
    this.adapterId = details.adapterId || null;
    this.cause = details.cause || null;
    this.context = details.context || {};
    this.recoverable = details.recoverable !== false;
    this.timestamp = new Date().toISOString();
  }
}

class AdapterEventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(event, handler) {
    if (typeof handler !== 'function') {
      throw new EnterpriseIntegrationAdapterError('Event handler must be a function.', {
        code: 'INVALID_EVENT_HANDLER',
      });
    }

    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);

    return () => this.off(event, handler);
  }

  off(event, handler) {
    const handlers = this.listeners.get(event);
    if (handlers) handlers.delete(handler);
  }

  async emit(event, payload = {}) {
    const handlers = Array.from(this.listeners.get(event) || []);
    await Promise.allSettled(handlers.map((handler) => handler(payload)));
  }

  clear() {
    this.listeners.clear();
  }
}

class AdapterMetrics {
  constructor() {
    this.startedAt = Date.now();
    this.reset();
  }

  reset() {
    this.requests = 0;
    this.responses = 0;
    this.failures = 0;
    this.retries = 0;
    this.deadLetters = 0;
    this.batchItems = 0;
    this.streamItems = 0;
    this.totalLatencyMs = 0;
    this.lastLatencyMs = 0;
    this.lastError = null;
    this.lastSuccessAt = null;
    this.lastFailureAt = null;
  }

  recordSuccess(latencyMs = 0) {
    this.responses += 1;
    this.totalLatencyMs += latencyMs;
    this.lastLatencyMs = latencyMs;
    this.lastSuccessAt = new Date().toISOString();
  }

  recordFailure(error) {
    this.failures += 1;
    this.lastFailureAt = new Date().toISOString();
    this.lastError = {
      name: error?.name,
      message: error?.message,
      code: error?.code,
      timestamp: new Date().toISOString(),
    };
  }

  snapshot() {
    return {
      uptimeMs: Date.now() - this.startedAt,
      requests: this.requests,
      responses: this.responses,
      failures: this.failures,
      retries: this.retries,
      deadLetters: this.deadLetters,
      batchItems: this.batchItems,
      streamItems: this.streamItems,
      averageLatencyMs: this.responses ? this.totalLatencyMs / this.responses : 0,
      lastLatencyMs: this.lastLatencyMs,
      lastSuccessAt: this.lastSuccessAt,
      lastFailureAt: this.lastFailureAt,
      lastError: this.lastError,
    };
  }
}

class AdapterDeadLetterQueue {
  constructor({ maxSize = 1000 } = {}) {
    this.maxSize = maxSize;
    this.items = [];
  }

  push(entry) {
    const item = {
      id: entry.id || cryptoSafeId('dlq'),
      timestamp: new Date().toISOString(),
      payload: entry.payload,
      error: normalizeError(entry.error),
      metadata: entry.metadata || {},
    };

    this.items.push(item);

    while (this.items.length > this.maxSize) {
      this.items.shift();
    }

    return item;
  }

  list() {
    return [...this.items];
  }

  clear() {
    this.items.length = 0;
  }
}

class AdapterLock {
  constructor() {
    this.queue = Promise.resolve();
  }

  run(task) {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }
}

export class EnterpriseIntegrationAdapter {
  constructor(options = {}) {
    this.id = options.id || cryptoSafeId('adapter');
    this.name = options.name || this.constructor.name;
    this.protocol = options.protocol || 'generic';
    this.version = options.version || '1.0.0';

    this.config = deepFreezeClone({
      retry: {
        attempts: 3,
        delayMs: 250,
        backoffFactor: 2,
        retryableCodes: ['ETIMEDOUT', 'ECONNRESET', 'NETWORK_ERROR', 'RATE_LIMIT'],
      },
      validation: {
        strict: true,
      },
      batch: {
        size: 100,
        concurrency: 4,
      },
      stream: {
        highWaterMark: 100,
      },
      deadLetter: {
        enabled: true,
        maxSize: 1000,
      },
      security: {
        requireAuth: false,
        requiredPermissions: [],
      },
      ...options.config,
    });

    this.status = ADAPTER_STATUS.CREATED;
    this.eventBus = options.eventBus || new AdapterEventBus();
    this.logger = options.logger || console;
    this.metrics = new AdapterMetrics();
    this.deadLetterQueue = new AdapterDeadLetterQueue(this.config.deadLetter);
    this.lock = new AdapterLock();

    this.connector = options.connector || null;
    this.pipeline = options.pipeline || null;
    this.runtime = options.runtime || null;
    this.authProvider = options.authProvider || null;
    this.authorizationProvider = options.authorizationProvider || null;
    this.auditProvider = options.auditProvider || null;

    this.requestMappings = new Map();
    this.responseMappings = new Map();
    this.metadataMappings = new Map();
    this.schemaTranslators = new Map();
    this.serializers = new Map();
    this.deserializers = new Map();
    this.validators = [];
    this.transformers = [];
    this.extensions = new Map();
    this.resources = new Set();

    this.registerDefaultCodecs();
  }

  async initialize() {
    return this.lock.run(async () => {
      this.assertNotDisposed();
      this.transition(ADAPTER_STATUS.INITIALIZING);

      try {
        await this.invokeExtensionPoint('beforeInitialize');
        await this.onInitialize();
        this.transition(ADAPTER_STATUS.READY);
        await this.emit(ADAPTER_EVENTS.INITIALIZED);
        await this.invokeExtensionPoint('afterInitialize');
        return this;
      } catch (error) {
        await this.handleError(error, { phase: 'initialize' });
        throw error;
      }
    });
  }

  async start() {
    return this.lock.run(async () => {
      this.assertState([ADAPTER_STATUS.READY, ADAPTER_STATUS.STOPPED, ADAPTER_STATUS.PAUSED]);
      this.transition(ADAPTER_STATUS.RUNNING);
      await this.onStart();
      await this.emit(ADAPTER_EVENTS.STARTED);
      return this;
    });
  }

  async pause() {
    return this.lock.run(async () => {
      this.assertState([ADAPTER_STATUS.RUNNING]);
      this.transition(ADAPTER_STATUS.PAUSED);
      await this.onPause();
      await this.emit(ADAPTER_EVENTS.PAUSED);
      return this;
    });
  }

  async resume() {
    return this.lock.run(async () => {
      this.assertState([ADAPTER_STATUS.PAUSED]);
      this.transition(ADAPTER_STATUS.RUNNING);
      await this.onResume();
      await this.emit(ADAPTER_EVENTS.STARTED);
      return this;
    });
  }

  async stop() {
    return this.lock.run(async () => {
      this.assertState([
        ADAPTER_STATUS.READY,
        ADAPTER_STATUS.RUNNING,
        ADAPTER_STATUS.PAUSED,
        ADAPTER_STATUS.ERROR,
      ]);

      this.transition(ADAPTER_STATUS.STOPPING);
      await this.onStop();
      this.transition(ADAPTER_STATUS.STOPPED);
      await this.emit(ADAPTER_EVENTS.STOPPED);
      return this;
    });
  }

  async dispose() {
    return this.lock.run(async () => {
      if (this.status === ADAPTER_STATUS.DISPOSED) return this;

      await this.invokeExtensionPoint('beforeDispose');

      for (const resource of Array.from(this.resources)) {
        if (resource && typeof resource.dispose === 'function') {
          await resource.dispose();
        } else if (resource && typeof resource.close === 'function') {
          await resource.close();
        }
      }

      this.resources.clear();
      this.deadLetterQueue.clear();
      this.eventBus.clear();
      this.transition(ADAPTER_STATUS.DISPOSED);

      await this.onDispose();
      return this;
    });
  }

  async adaptRequest(input, context = {}) {
    this.assertState([ADAPTER_STATUS.RUNNING, ADAPTER_STATUS.READY]);

    const startedAt = Date.now();
    this.metrics.requests += 1;

    return this.withRetry(async () => {
      await this.securityCheck(context);
      await this.audit('request.received', { input, context });

      let payload = await this.deserialize(input, context);
      payload = await this.validate(payload, context, 'request');
      payload = await this.mapRequest(payload, context);
      payload = await this.translateSchema(payload, context, 'request');
      payload = await this.transform(payload, context, 'request');
      payload = await this.serialize(payload, context);

      const latency = Date.now() - startedAt;
      this.metrics.recordSuccess(latency);

      await this.emit(ADAPTER_EVENTS.REQUEST_MAPPED, {
        adapterId: this.id,
        latencyMs: latency,
        context,
      });

      return payload;
    }, context);
  }

  async adaptResponse(input, context = {}) {
    this.assertState([ADAPTER_STATUS.RUNNING, ADAPTER_STATUS.READY]);

    const startedAt = Date.now();

    return this.withRetry(async () => {
      await this.securityCheck(context);
      await this.audit('response.received', { input, context });

      let payload = await this.deserialize(input, context);
      payload = await this.validate(payload, context, 'response');
      payload = await this.mapResponse(payload, context);
      payload = await this.translateSchema(payload, context, 'response');
      payload = await this.transform(payload, context, 'response');
      payload = await this.serialize(payload, context);

      const latency = Date.now() - startedAt;
      this.metrics.recordSuccess(latency);

      await this.emit(ADAPTER_EVENTS.RESPONSE_MAPPED, {
        adapterId: this.id,
        latencyMs: latency,
        context,
      });

      return payload;
    }, context);
  }

  async process(input, context = {}) {
    const request = await this.adaptRequest(input, context);

    if (this.pipeline && typeof this.pipeline.execute === 'function') {
      const pipelineResult = await this.pipeline.execute(request, context);
      return this.adaptResponse(pipelineResult, context);
    }

    if (this.connector && typeof this.connector.execute === 'function') {
      const connectorResult = await this.connector.execute(request, context);
      return this.adaptResponse(connectorResult, context);
    }

    return request;
  }

  async processBatch(items, context = {}) {
    if (!Array.isArray(items)) {
      throw new EnterpriseIntegrationAdapterError('Batch input must be an array.', {
        code: 'INVALID_BATCH_INPUT',
        adapterId: this.id,
      });
    }

    const size = this.config.batch.size;
    const results = [];

    for (let index = 0; index < items.length; index += size) {
      const chunk = items.slice(index, index + size);
      const chunkResults = await Promise.all(
        chunk.map((item, offset) =>
          this.process(item, {
            ...context,
            batch: {
              index: index + offset,
              size: items.length,
            },
          })
        )
      );

      results.push(...chunkResults);
      this.metrics.batchItems += chunk.length;
    }

    return results;
  }

  async *processStream(stream, context = {}) {
    if (!stream || typeof stream[Symbol.asyncIterator] !== 'function') {
      throw new EnterpriseIntegrationAdapterError('Stream input must be an async iterable.', {
        code: 'INVALID_STREAM_INPUT',
        adapterId: this.id,
      });
    }

    let index = 0;

    for await (const item of stream) {
      const result = await this.process(item, {
        ...context,
        stream: { index },
      });

      this.metrics.streamItems += 1;
      index += 1;

      yield result;
    }
  }

  async transaction(work, context = {}) {
    if (typeof work !== 'function') {
      throw new EnterpriseIntegrationAdapterError('Transaction work must be a function.', {
        code: 'INVALID_TRANSACTION_WORK',
        adapterId: this.id,
      });
    }

    const transactionId = cryptoSafeId('tx');

    try {
      await this.audit('transaction.begin', { transactionId, context });

      if (this.connector?.beginTransaction) {
        await this.connector.beginTransaction(transactionId, context);
      }

      const result = await work({
        transactionId,
        adapter: this,
        context,
      });

      if (this.connector?.commitTransaction) {
        await this.connector.commitTransaction(transactionId, context);
      }

      await this.audit('transaction.commit', { transactionId, context });
      return result;
    } catch (error) {
      if (this.connector?.rollbackTransaction) {
        await this.connector.rollbackTransaction(transactionId, context);
      }

      await this.audit('transaction.rollback', {
        transactionId,
        context,
        error: normalizeError(error),
      });

      throw error;
    }
  }

  registerRequestMapping(name, mapper) {
    this.ensureFunction(mapper, 'Request mapper');
    this.requestMappings.set(name, mapper);
    return this;
  }

  registerResponseMapping(name, mapper) {
    this.ensureFunction(mapper, 'Response mapper');
    this.responseMappings.set(name, mapper);
    return this;
  }

  registerMetadataMapping(name, mapper) {
    this.ensureFunction(mapper, 'Metadata mapper');
    this.metadataMappings.set(name, mapper);
    return this;
  }

  registerSchemaTranslator(name, translator) {
    this.ensureFunction(translator, 'Schema translator');
    this.schemaTranslators.set(name, translator);
    return this;
  }

  registerSerializer(format, serializer) {
    this.ensureFunction(serializer, 'Serializer');
    this.serializers.set(format, serializer);
    return this;
  }

  registerDeserializer(format, deserializer) {
    this.ensureFunction(deserializer, 'Deserializer');
    this.deserializers.set(format, deserializer);
    return this;
  }

  registerValidator(validator) {
    this.ensureFunction(validator, 'Validator');
    this.validators.push(validator);
    return this;
  }

  registerTransformer(transformer) {
    this.ensureFunction(transformer, 'Transformer');
    this.transformers.push(transformer);
    return this;
  }

  registerExtension(name, extension) {
    if (!extension || typeof extension !== 'object') {
      throw new EnterpriseIntegrationAdapterError('Extension must be an object.', {
        code: 'INVALID_EXTENSION',
        adapterId: this.id,
      });
    }

    this.extensions.set(name, extension);
    return this;
  }

  async reloadConfig(nextConfig = {}) {
    this.config = deepFreezeClone({
      ...this.config,
      ...nextConfig,
      retry: {
        ...this.config.retry,
        ...(nextConfig.retry || {}),
      },
      validation: {
        ...this.config.validation,
        ...(nextConfig.validation || {}),
      },
      batch: {
        ...this.config.batch,
        ...(nextConfig.batch || {}),
      },
      security: {
        ...this.config.security,
        ...(nextConfig.security || {}),
      },
    });

    await this.onConfigReload(this.config);
    await this.emit(ADAPTER_EVENTS.CONFIG_RELOADED, {
      adapterId: this.id,
      config: this.safeConfig(),
    });

    return this;
  }

  health() {
    const healthy = [
      ADAPTER_STATUS.READY,
      ADAPTER_STATUS.RUNNING,
      ADAPTER_STATUS.PAUSED,
      ADAPTER_STATUS.STOPPED,
    ].includes(this.status);

    return {
      adapterId: this.id,
      name: this.name,
      protocol: this.protocol,
      version: this.version,
      status: this.status,
      healthy,
      metrics: this.metrics.snapshot(),
      deadLetterSize: this.deadLetterQueue.list().length,
      timestamp: new Date().toISOString(),
    };
  }

  diagnostics() {
    return {
      ...this.health(),
      config: this.safeConfig(),
      mappings: {
        request: Array.from(this.requestMappings.keys()),
        response: Array.from(this.responseMappings.keys()),
        metadata: Array.from(this.metadataMappings.keys()),
        schema: Array.from(this.schemaTranslators.keys()),
      },
      codecs: {
        serializers: Array.from(this.serializers.keys()),
        deserializers: Array.from(this.deserializers.keys()),
      },
      validators: this.validators.length,
      transformers: this.transformers.length,
      extensions: Array.from(this.extensions.keys()),
      resources: this.resources.size,
      deadLetters: this.deadLetterQueue.list(),
    };
  }

  async mapRequest(payload, context) {
    const mappingName = context.requestMapping || 'default';
    const mapper = this.requestMappings.get(mappingName);
    return mapper ? mapper(payload, context, this) : payload;
  }

  async mapResponse(payload, context) {
    const mappingName = context.responseMapping || 'default';
    const mapper = this.responseMappings.get(mappingName);
    return mapper ? mapper(payload, context, this) : payload;
  }

  async mapMetadata(payload, context) {
    const mappingName = context.metadataMapping || 'default';
    const mapper = this.metadataMappings.get(mappingName);
    return mapper ? mapper(payload, context, this) : payload;
  }

  async translateSchema(payload, context, direction) {
    const translatorName = context.schemaTranslator || `${direction}:default`;
    const translator = this.schemaTranslators.get(translatorName);
    return translator ? translator(payload, context, this) : payload;
  }

  async validate(payload, context, stage) {
    let current = payload;

    for (const validator of this.validators) {
      const result = await validator(current, context, stage, this);

      if (result === false) {
        throw new EnterpriseIntegrationAdapterError(`Validation failed at stage "${stage}".`, {
          code: 'VALIDATION_FAILED',
          adapterId: this.id,
          context,
        });
      }

      if (result && typeof result === 'object' && result.payload !== undefined) {
        current = result.payload;
      }
    }

    return current;
  }

  async transform(payload, context, stage) {
    let current = payload;

    for (const transformer of this.transformers) {
      current = await transformer(current, context, stage, this);
    }

    return current;
  }

  async serialize(payload, context) {
    const format = context.format || 'json';
    const serializer = this.serializers.get(format);

    if (!serializer) {
      throw new EnterpriseIntegrationAdapterError(`Unsupported serialization format: ${format}`, {
        code: 'UNSUPPORTED_SERIALIZATION_FORMAT',
        adapterId: this.id,
      });
    }

    return serializer(payload, context, this);
  }

  async deserialize(payload, context) {
    const format = context.format || 'json';
    const deserializer = this.deserializers.get(format);

    if (!deserializer) {
      throw new EnterpriseIntegrationAdapterError(`Unsupported deserialization format: ${format}`, {
        code: 'UNSUPPORTED_DESERIALIZATION_FORMAT',
        adapterId: this.id,
      });
    }

    return deserializer(payload, context, this);
  }

  async withRetry(operation, context = {}) {
    const retry = this.config.retry;
    let attempt = 0;
    let delay = retry.delayMs;

    while (attempt < retry.attempts) {
      try {
        return await operation();
      } catch (error) {
        attempt += 1;
        this.metrics.recordFailure(error);

        const retryable = this.isRetryable(error);

        if (!retryable || attempt >= retry.attempts) {
          return this.recoverOrDeadLetter(error, context);
        }

        this.metrics.retries += 1;

        await this.emit(ADAPTER_EVENTS.RETRY, {
          adapterId: this.id,
          attempt,
          delayMs: delay,
          error: normalizeError(error),
          context,
        });

        await sleep(delay);
        delay *= retry.backoffFactor;
      }
    }

    throw new EnterpriseIntegrationAdapterError('Retry loop exhausted unexpectedly.', {
      code: 'RETRY_EXHAUSTED',
      adapterId: this.id,
      context,
    });
  }

  async recoverOrDeadLetter(error, context) {
    const recovered = await this.onRecover(error, context);

    if (recovered !== undefined) {
      return recovered;
    }

    if (this.config.deadLetter.enabled) {
      const entry = this.deadLetterQueue.push({
        payload: context?.payload,
        error,
        metadata: context,
      });

      this.metrics.deadLetters += 1;

      await this.emit(ADAPTER_EVENTS.DEAD_LETTER, {
        adapterId: this.id,
        entry,
      });
    }

    await this.handleError(error, context);
    throw error;
  }

  isRetryable(error) {
    if (error?.recoverable === false) return false;
    const codes = this.config.retry.retryableCodes || [];
    return !error?.code || codes.includes(error.code);
  }

  async securityCheck(context) {
    if (this.config.security.requireAuth && this.authProvider?.authenticate) {
      await this.authProvider.authenticate(context);
    }

    const permissions = this.config.security.requiredPermissions || [];

    if (permissions.length && this.authorizationProvider?.authorize) {
      await this.authorizationProvider.authorize({
        adapterId: this.id,
        permissions,
        context,
      });
    }
  }

  async audit(action, payload) {
    if (this.auditProvider?.record) {
      await this.auditProvider.record({
        action,
        adapterId: this.id,
        timestamp: new Date().toISOString(),
        payload,
      });
    }
  }

  async handleError(error, context = {}) {
    this.transition(ADAPTER_STATUS.ERROR);

    this.logger?.error?.('[EnterpriseIntegrationAdapter]', {
      adapterId: this.id,
      error: normalizeError(error),
      context,
    });

    await this.audit('adapter.error', {
      error: normalizeError(error),
      context,
    });

    await this.emit(ADAPTER_EVENTS.ERROR, {
      adapterId: this.id,
      error: normalizeError(error),
      context,
    });
  }

  transition(nextStatus) {
    this.status = nextStatus;
  }

  assertState(allowed) {
    if (!allowed.includes(this.status)) {
      throw new EnterpriseIntegrationAdapterError(
        `Invalid adapter state "${this.status}". Expected one of: ${allowed.join(', ')}.`,
        {
          code: 'INVALID_ADAPTER_STATE',
          adapterId: this.id,
          context: { status: this.status, allowed },
        }
      );
    }
  }

  assertNotDisposed() {
    if (this.status === ADAPTER_STATUS.DISPOSED) {
      throw new EnterpriseIntegrationAdapterError('Adapter is disposed.', {
        code: 'ADAPTER_DISPOSED',
        adapterId: this.id,
      });
    }
  }

  ensureFunction(value, label) {
    if (typeof value !== 'function') {
      throw new EnterpriseIntegrationAdapterError(`${label} must be a function.`, {
        code: 'INVALID_FUNCTION',
        adapterId: this.id,
      });
    }
  }

  registerResource(resource) {
    this.resources.add(resource);
    return () => this.resources.delete(resource);
  }

  registerDefaultCodecs() {
    this.registerSerializer('json', async (payload) => JSON.stringify(payload));
    this.registerDeserializer('json', async (payload) => {
      if (typeof payload === 'string') return JSON.parse(payload);
      return payload;
    });

    this.registerSerializer('raw', async (payload) => payload);
    this.registerDeserializer('raw', async (payload) => payload);

    this.registerSerializer('text', async (payload) =>
      typeof payload === 'string' ? payload : String(payload)
    );

    this.registerDeserializer('text', async (payload) =>
      typeof payload === 'string' ? payload : String(payload)
    );
  }

  async invokeExtensionPoint(point, payload = {}) {
    for (const extension of this.extensions.values()) {
      if (typeof extension[point] === 'function') {
        await extension[point]({
          adapter: this,
          payload,
          config: this.config,
        });
      }
    }
  }

  safeConfig() {
    return redactSecrets(this.config);
  }

  async onInitialize() {}
  async onStart() {}
  async onPause() {}
  async onResume() {}
  async onStop() {}
  async onDispose() {}
  async onConfigReload() {}
  async onRecover() {
    return undefined;
  }

  async emit(event, payload = {}) {
    await this.eventBus.emit(event, {
      ...payload,
      adapterId: this.id,
      timestamp: new Date().toISOString(),
    });
  }
}

export class EnterpriseIntegrationAdapterRegistry {
  constructor({ eventBus = new AdapterEventBus() } = {}) {
    this.eventBus = eventBus;
    this.definitions = new Map();
    this.instances = new Map();
  }

  async register(type, AdapterClass, metadata = {}) {
    if (!type || typeof type !== 'string') {
      throw new EnterpriseIntegrationAdapterError('Adapter type must be a non-empty string.', {
        code: 'INVALID_ADAPTER_TYPE',
      });
    }

    if (typeof AdapterClass !== 'function') {
      throw new EnterpriseIntegrationAdapterError('Adapter class must be a constructor.', {
        code: 'INVALID_ADAPTER_CLASS',
      });
    }

    this.definitions.set(type, {
      type,
      AdapterClass,
      metadata: {
        registeredAt: new Date().toISOString(),
        ...metadata,
      },
    });

    await this.eventBus.emit(ADAPTER_EVENTS.REGISTERED, { type, metadata });
    return this;
  }

  async unregister(type) {
    this.definitions.delete(type);
    await this.eventBus.emit(ADAPTER_EVENTS.UNREGISTERED, { type });
    return this;
  }

  has(type) {
    return this.definitions.has(type);
  }

  get(type) {
    const definition = this.definitions.get(type);

    if (!definition) {
      throw new EnterpriseIntegrationAdapterError(`Adapter type not registered: ${type}`, {
        code: 'ADAPTER_TYPE_NOT_REGISTERED',
        context: { type },
      });
    }

    return definition;
  }

  setInstance(id, adapter) {
    this.instances.set(id, adapter);
    return this;
  }

  getInstance(id) {
    return this.instances.get(id) || null;
  }

  removeInstance(id) {
    this.instances.delete(id);
    return this;
  }

  list() {
    return Array.from(this.definitions.values()).map(({ type, metadata }) => ({
      type,
      metadata,
    }));
  }

  listInstances() {
    return Array.from(this.instances.values()).map((adapter) => adapter.health());
  }
}

export class EnterpriseIntegrationAdapterFactory {
  constructor({ registry = new EnterpriseIntegrationAdapterRegistry(), defaults = {} } = {}) {
    this.registry = registry;
    this.defaults = defaults;
  }

  async create(type, options = {}) {
    const definition = this.registry.get(type);

    const adapter = new definition.AdapterClass({
      ...this.defaults,
      ...options,
      type,
    });

    this.registry.setInstance(adapter.id, adapter);
    return adapter;
  }

  async createAndStart(type, options = {}) {
    const adapter = await this.create(type, options);
    await adapter.initialize();
    await adapter.start();
    return adapter;
  }
}

export class EnterpriseIntegrationAdapterLoader {
  constructor({ registry }) {
    if (!registry) {
      throw new EnterpriseIntegrationAdapterError('Adapter loader requires a registry.', {
        code: 'REGISTRY_REQUIRED',
      });
    }

    this.registry = registry;
  }

  async load(moduleDescriptor) {
    if (!moduleDescriptor) {
      throw new EnterpriseIntegrationAdapterError('Module descriptor is required.', {
        code: 'MODULE_DESCRIPTOR_REQUIRED',
      });
    }

    const loadedModule =
      typeof moduleDescriptor.loader === 'function'
        ? await moduleDescriptor.loader()
        : moduleDescriptor.module;

    const AdapterClass = loadedModule?.default || loadedModule?.AdapterClass || loadedModule;

    await this.registry.register(moduleDescriptor.type, AdapterClass, {
      source: moduleDescriptor.source || 'dynamic',
      capabilities: moduleDescriptor.capabilities || [],
      version: moduleDescriptor.version || '1.0.0',
    });

    return AdapterClass;
  }
}

export class EnterpriseIntegrationProtocolAdapter extends EnterpriseIntegrationAdapter {
  constructor(options = {}) {
    super(options);
    this.protocolHandlers = new Map();
  }

  registerProtocol(protocol, handler) {
    if (!handler || typeof handler.execute !== 'function') {
      throw new EnterpriseIntegrationAdapterError('Protocol handler must expose execute().', {
        code: 'INVALID_PROTOCOL_HANDLER',
        adapterId: this.id,
      });
    }

    this.protocolHandlers.set(protocol, handler);
    return this;
  }

  async executeProtocol(payload, context = {}) {
    const protocol = context.protocol || this.protocol;
    const handler = this.protocolHandlers.get(protocol);

    if (!handler) {
      throw new EnterpriseIntegrationAdapterError(`Protocol not supported: ${protocol}`, {
        code: 'UNSUPPORTED_PROTOCOL',
        adapterId: this.id,
      });
    }

    return handler.execute(payload, context);
  }
}

function normalizeError(error) {
  return {
    name: error?.name || 'Error',
    message: error?.message || String(error),
    code: error?.code || 'UNKNOWN',
    stack: error?.stack,
    recoverable: error?.recoverable,
    timestamp: new Date().toISOString(),
  };
}

function redactSecrets(value) {
  const secretKeys = new Set([
    'password',
    'secret',
    'token',
    'accessToken',
    'refreshToken',
    'apiKey',
    'clientSecret',
    'authorization',
  ]);

  if (Array.isArray(value)) return value.map(redactSecrets);

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        secretKeys.has(key) ? '[REDACTED]' : redactSecrets(entry),
      ])
    );
  }

  return value;
}

function deepFreezeClone(value) {
  const cloned =
    typeof structuredClone === 'function'
      ? structuredClone(value)
      : JSON.parse(JSON.stringify(value));

  return deepFreeze(cloned);
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }

  return value;
}

function cryptoSafeId(prefix) {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return `${prefix}-${random}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default EnterpriseIntegrationAdapter;