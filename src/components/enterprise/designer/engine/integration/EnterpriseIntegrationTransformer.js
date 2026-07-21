/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * EnterpriseIntegrationTransformer.js
 *
 * Enterprise-grade Integration Transformation Framework.
 */

export const TRANSFORMER_VERSION = '2.0.0';

export const TransformationStatus = Object.freeze({
  IDLE: 'idle',
  INITIALIZING: 'initializing',
  READY: 'ready',
  TRANSFORMING: 'transforming',
  COMPLETED: 'completed',
  FAILED: 'failed',
  DISPOSED: 'disposed'
});

export const TransformationMode = Object.freeze({
  SYNC: 'sync',
  ASYNC: 'async',
  STREAM: 'stream',
  BATCH: 'batch'
});

export class EnterpriseTransformationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterpriseTransformationError';
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export class EnterpriseIntegrationTransformer {
  constructor(options = {}) {
    this.id = options.id || `transformer_${crypto.randomUUID?.() || Date.now()}`;
    this.name = options.name || 'EnterpriseIntegrationTransformer';
    this.version = options.version || TRANSFORMER_VERSION;
    this.status = TransformationStatus.IDLE;

    this.rules = new Map();
    this.middlewares = [];
    this.hooks = {
      beforeTransform: [],
      afterTransform: [],
      onError: []
    };

    this.metrics = {
      totalTransformations: 0,
      successfulTransformations: 0,
      failedTransformations: 0,
      lastDurationMs: 0,
      averageDurationMs: 0,
      lastTransformedAt: null
    };

    this.options = {
      strict: options.strict ?? true,
      immutable: options.immutable ?? true,
      collectMetrics: options.collectMetrics ?? true,
      mode: options.mode || TransformationMode.SYNC,
      maxBatchSize: options.maxBatchSize || 1000,
      ...options
    };
  }

  async initialize() {
    if (this.status === TransformationStatus.DISPOSED) {
      throw new EnterpriseTransformationError('Cannot initialize disposed transformer', {
        transformerId: this.id
      });
    }

    this.status = TransformationStatus.INITIALIZING;
    await this.#runHooks('beforeTransform', {
      phase: 'initialize',
      transformer: this
    });

    this.status = TransformationStatus.READY;
    return this;
  }

  registerRule(name, handler, options = {}) {
    if (!name || typeof handler !== 'function') {
      throw new EnterpriseTransformationError('Invalid transformation rule registration', {
        name
      });
    }

    this.rules.set(name, {
      name,
      handler,
      enabled: options.enabled ?? true,
      priority: options.priority ?? 100,
      description: options.description || '',
      metadata: options.metadata || {}
    });

    return this;
  }

  unregisterRule(name) {
    this.rules.delete(name);
    return this;
  }

  use(middleware) {
    if (typeof middleware !== 'function') {
      throw new EnterpriseTransformationError('Transformer middleware must be a function');
    }

    this.middlewares.push(middleware);
    return this;
  }

  on(hookName, handler) {
    if (!this.hooks[hookName]) {
      throw new EnterpriseTransformationError(`Unknown transformer hook: ${hookName}`);
    }

    if (typeof handler !== 'function') {
      throw new EnterpriseTransformationError('Hook handler must be a function');
    }

    this.hooks[hookName].push(handler);
    return this;
  }

  async transform(payload, context = {}) {
    this.#assertReady();

    const startedAt = performance.now?.() || Date.now();
    this.status = TransformationStatus.TRANSFORMING;

    const transformationContext = {
      transformerId: this.id,
      transformerName: this.name,
      mode: this.options.mode,
      startedAt: new Date().toISOString(),
      ...context
    };

    try {
      await this.#runHooks('beforeTransform', {
        payload,
        context: transformationContext
      });

      let workingPayload = this.options.immutable
        ? this.#clone(payload)
        : payload;

      for (const middleware of this.middlewares) {
        workingPayload = await middleware(workingPayload, transformationContext);
      }

      const orderedRules = [...this.rules.values()]
        .filter(rule => rule.enabled)
        .sort((a, b) => a.priority - b.priority);

      for (const rule of orderedRules) {
        workingPayload = await rule.handler(workingPayload, transformationContext);
      }

      const duration = (performance.now?.() || Date.now()) - startedAt;

      this.#recordSuccess(duration);
      this.status = TransformationStatus.COMPLETED;

      await this.#runHooks('afterTransform', {
        payload: workingPayload,
        context: transformationContext,
        durationMs: duration
      });

      this.status = TransformationStatus.READY;
      return workingPayload;
    } catch (error) {
      const duration = (performance.now?.() || Date.now()) - startedAt;
      this.#recordFailure(duration);

      this.status = TransformationStatus.FAILED;

      const wrappedError = error instanceof EnterpriseTransformationError
        ? error
        : new EnterpriseTransformationError(error.message || 'Transformation failed', {
            cause: error,
            transformerId: this.id
          });

      await this.#runHooks('onError', {
        error: wrappedError,
        payload,
        context: transformationContext
      });

      if (this.options.strict) {
        throw wrappedError;
      }

      this.status = TransformationStatus.READY;
      return payload;
    }
  }

  async transformBatch(items = [], context = {}) {
    this.#assertReady();

    if (!Array.isArray(items)) {
      throw new EnterpriseTransformationError('Batch payload must be an array');
    }

    if (items.length > this.options.maxBatchSize) {
      throw new EnterpriseTransformationError('Batch size exceeds configured maximum', {
        size: items.length,
        maxBatchSize: this.options.maxBatchSize
      });
    }

    const results = [];

    for (let index = 0; index < items.length; index += 1) {
      results.push(
        await this.transform(items[index], {
          ...context,
          batch: true,
          batchIndex: index,
          batchSize: items.length
        })
      );
    }

    return results;
  }

  mapField(sourcePath, targetPath, transformFn = value => value) {
    return this.registerRule(`map:${sourcePath}->${targetPath}`, payload => {
      const value = this.#getPath(payload, sourcePath);
      const nextValue = transformFn(value, payload);

      this.#setPath(payload, targetPath, nextValue);
      return payload;
    });
  }

  renameField(sourcePath, targetPath) {
    return this.registerRule(`rename:${sourcePath}->${targetPath}`, payload => {
      const value = this.#getPath(payload, sourcePath);
      this.#setPath(payload, targetPath, value);
      this.#deletePath(payload, sourcePath);
      return payload;
    });
  }

  removeField(path) {
    return this.registerRule(`remove:${path}`, payload => {
      this.#deletePath(payload, path);
      return payload;
    });
  }

  normalizeString(path, options = {}) {
    return this.registerRule(`normalizeString:${path}`, payload => {
      const value = this.#getPath(payload, path);

      if (typeof value !== 'string') return payload;

      let normalized = value;

      if (options.trim ?? true) normalized = normalized.trim();
      if (options.lowercase) normalized = normalized.toLowerCase();
      if (options.uppercase) normalized = normalized.toUpperCase();
      if (options.collapseWhitespace ?? true) {
        normalized = normalized.replace(/\s+/g, ' ');
      }

      this.#setPath(payload, path, normalized);
      return payload;
    });
  }

  castNumber(path, fallback = null) {
    return this.registerRule(`castNumber:${path}`, payload => {
      const value = this.#getPath(payload, path);
      const numberValue = Number(value);

      this.#setPath(
        payload,
        path,
        Number.isFinite(numberValue) ? numberValue : fallback
      );

      return payload;
    });
  }

  castBoolean(path) {
    return this.registerRule(`castBoolean:${path}`, payload => {
      const value = this.#getPath(payload, path);

      if (typeof value === 'boolean') return payload;

      const normalized = String(value).toLowerCase().trim();
      this.#setPath(
        payload,
        path,
        ['true', '1', 'yes', 'y', 'si', 'sì'].includes(normalized)
      );

      return payload;
    });
  }

  addComputedField(path, computeFn) {
    if (typeof computeFn !== 'function') {
      throw new EnterpriseTransformationError('Computed field requires a function');
    }

    return this.registerRule(`computed:${path}`, payload => {
      this.#setPath(payload, path, computeFn(payload));
      return payload;
    });
  }

  getMetrics() {
    return {
      ...this.metrics,
      status: this.status,
      rules: this.rules.size,
      middlewares: this.middlewares.length
    };
  }

  resetMetrics() {
    this.metrics = {
      totalTransformations: 0,
      successfulTransformations: 0,
      failedTransformations: 0,
      lastDurationMs: 0,
      averageDurationMs: 0,
      lastTransformedAt: null
    };

    return this;
  }

  dispose() {
    this.rules.clear();
    this.middlewares = [];
    this.hooks.beforeTransform = [];
    this.hooks.afterTransform = [];
    this.hooks.onError = [];
    this.status = TransformationStatus.DISPOSED;
  }

  #assertReady() {
    if (this.status !== TransformationStatus.READY) {
      throw new EnterpriseTransformationError('Transformer is not ready', {
        transformerId: this.id,
        status: this.status
      });
    }
  }

  async #runHooks(hookName, event) {
    const handlers = this.hooks[hookName] || [];

    for (const handler of handlers) {
      await handler(event);
    }
  }

  #recordSuccess(durationMs) {
    this.metrics.totalTransformations += 1;
    this.metrics.successfulTransformations += 1;
    this.metrics.lastDurationMs = durationMs;
    this.metrics.lastTransformedAt = new Date().toISOString();
    this.metrics.averageDurationMs =
      (this.metrics.averageDurationMs *
        (this.metrics.totalTransformations - 1) +
        durationMs) /
      this.metrics.totalTransformations;
  }

  #recordFailure(durationMs) {
    this.metrics.totalTransformations += 1;
    this.metrics.failedTransformations += 1;
    this.metrics.lastDurationMs = durationMs;
    this.metrics.lastTransformedAt = new Date().toISOString();
  }

  #clone(value) {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  #getPath(object, path) {
    return String(path)
      .split('.')
      .reduce((current, key) => current?.[key], object);
  }

  #setPath(object, path, value) {
    const keys = String(path).split('.');
    const lastKey = keys.pop();

    let current = object;

    for (const key of keys) {
      if (
        current[key] === undefined ||
        current[key] === null ||
        typeof current[key] !== 'object'
      ) {
        current[key] = {};
      }

      current = current[key];
    }

    current[lastKey] = value;
  }

  #deletePath(object, path) {
    const keys = String(path).split('.');
    const lastKey = keys.pop();

    const parent = keys.reduce((current, key) => current?.[key], object);

    if (parent && Object.prototype.hasOwnProperty.call(parent, lastKey)) {
      delete parent[lastKey];
    }
  }
}

export class EnterpriseIntegrationTransformerRegistry {
  constructor() {
    this.transformers = new Map();
  }

  register(transformer) {
    if (!(transformer instanceof EnterpriseIntegrationTransformer)) {
      throw new EnterpriseTransformationError('Invalid transformer instance');
    }

    this.transformers.set(transformer.id, transformer);
    return transformer;
  }

  get(id) {
    return this.transformers.get(id) || null;
  }

  has(id) {
    return this.transformers.has(id);
  }

  remove(id) {
    const transformer = this.transformers.get(id);

    if (transformer) {
      transformer.dispose();
    }

    return this.transformers.delete(id);
  }

  list() {
    return [...this.transformers.values()];
  }

  clear() {
    for (const transformer of this.transformers.values()) {
      transformer.dispose();
    }

    this.transformers.clear();
  }
}

export class EnterpriseIntegrationTransformerFactory {
  static create(options = {}) {
    return new EnterpriseIntegrationTransformer(options);
  }

  static async createReady(options = {}) {
    const transformer = new EnterpriseIntegrationTransformer(options);
    await transformer.initialize();
    return transformer;
  }

  static createFromSchema(schema = {}) {
    const transformer = new EnterpriseIntegrationTransformer(schema.options || {});

    for (const mapping of schema.mappings || []) {
      transformer.mapField(
        mapping.source,
        mapping.target,
        mapping.transform || (value => value)
      );
    }

    for (const rename of schema.renames || []) {
      transformer.renameField(rename.source, rename.target);
    }

    for (const field of schema.remove || []) {
      transformer.removeField(field);
    }

    for (const computed of schema.computed || []) {
      transformer.addComputedField(computed.path, computed.compute);
    }

    return transformer;
  }
}

export const enterpriseIntegrationTransformerRegistry =
  new EnterpriseIntegrationTransformerRegistry();

export default EnterpriseIntegrationTransformer;