/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine - EnterpriseRuntimeScope
 *
 * Enterprise-grade runtime scope manager with:
 * scoped lifetime, nested scopes, ambient/request/transaction context,
 * disposable resources, metrics, audit, monitoring, events and DI/container integration.
 */

export const ENTERPRISE_RUNTIME_SCOPE_VERSION = '2.0.0';

export const RuntimeScopeState = Object.freeze({
  CREATED: 'created',
  ACTIVE: 'active',
  DISPOSING: 'disposing',
  DISPOSED: 'disposed',
  FAILED: 'failed'
});

export const RuntimeScopeType = Object.freeze({
  ROOT: 'root',
  CHILD: 'child',
  REQUEST: 'request',
  TRANSACTION: 'transaction',
  ASYNC: 'async',
  ISOLATED: 'isolated',
  CUSTOM: 'custom'
});

export const RuntimeScopeEvents = Object.freeze({
  CREATED: 'runtime.scope.created',
  ACTIVATED: 'runtime.scope.activated',
  DISPOSING: 'runtime.scope.disposing',
  DISPOSED: 'runtime.scope.disposed',
  FAILED: 'runtime.scope.failed',
  CHILD_CREATED: 'runtime.scope.child.created',
  CONTEXT_UPDATED: 'runtime.scope.context.updated',
  RESOURCE_REGISTERED: 'runtime.scope.resource.registered',
  RESOURCE_DISPOSED: 'runtime.scope.resource.disposed',
  HEALTH_CHECKED: 'runtime.scope.health.checked',
  METRICS_UPDATED: 'runtime.scope.metrics.updated',
  AUDIT: 'runtime.scope.audit'
});

const DEFAULT_OPTIONS = Object.freeze({
  autoActivate: true,
  autoDisposeChildren: true,
  isolation: false,
  inheritContext: true,
  inheritServices: true,
  enableMetrics: true,
  enableAudit: true,
  enableMonitoring: true,
  maxDepth: 64,
  disposalTimeoutMs: 30000,
  healthCheckTimeoutMs: 10000
});

let scopeSequence = 0;

const now = () => Date.now();

const createScopeId = prefix => {
  scopeSequence += 1;
  return `${prefix || 'scope'}_${now()}_${scopeSequence}_${Math.random().toString(36).slice(2, 10)}`;
};

const isPromiseLike = value => value && typeof value.then === 'function';

const safeObject = value => {
  if (!value || typeof value !== 'object') return {};
  return value;
};

const deepFreeze = obj => {
  if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
  Object.freeze(obj);
  Object.keys(obj).forEach(key => deepFreeze(obj[key]));
  return obj;
};

export class EnterpriseRuntimeScopeError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterpriseRuntimeScopeError';
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export class EnterpriseRuntimeScopeDisposedError extends EnterpriseRuntimeScopeError {
  constructor(scopeId) {
    super(`Runtime scope "${scopeId}" is already disposed.`, { scopeId });
    this.name = 'EnterpriseRuntimeScopeDisposedError';
  }
}

export class EnterpriseRuntimeScopeValidationError extends EnterpriseRuntimeScopeError {
  constructor(message, details = {}) {
    super(message, details);
    this.name = 'EnterpriseRuntimeScopeValidationError';
  }
}

class RuntimeScopeMutex {
  constructor() {
    this.queue = Promise.resolve();
  }

  async runExclusive(task) {
    const previous = this.queue;
    let release;
    this.queue = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await task();
    } finally {
      release();
    }
  }
}

class RuntimeScopeEmitter {
  constructor(externalEventSystem = null) {
    this.externalEventSystem = externalEventSystem;
    this.listeners = new Map();
  }

  on(eventName, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this.listeners.has(eventName)) this.listeners.set(eventName, new Set());
    this.listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return;
    handlers.delete(handler);
    if (handlers.size === 0) this.listeners.delete(eventName);
  }

  async emit(eventName, payload = {}) {
    const handlers = Array.from(this.listeners.get(eventName) || []);

    for (const handler of handlers) {
      await handler(payload);
    }

    if (this.externalEventSystem) {
      if (typeof this.externalEventSystem.emit === 'function') {
        await this.externalEventSystem.emit(eventName, payload);
      } else if (typeof this.externalEventSystem.publish === 'function') {
        await this.externalEventSystem.publish(eventName, payload);
      } else if (typeof this.externalEventSystem.dispatch === 'function') {
        await this.externalEventSystem.dispatch(eventName, payload);
      }
    }
  }
}

class RuntimeScopeLogger {
  constructor(logger = null) {
    this.logger = logger || console;
  }

  debug(message, meta) {
    if (typeof this.logger.debug === 'function') this.logger.debug(message, meta);
  }

  info(message, meta) {
    if (typeof this.logger.info === 'function') this.logger.info(message, meta);
  }

  warn(message, meta) {
    if (typeof this.logger.warn === 'function') this.logger.warn(message, meta);
  }

  error(message, meta) {
    if (typeof this.logger.error === 'function') this.logger.error(message, meta);
  }
}

class RuntimeScopeMetrics {
  constructor(scopeId) {
    this.scopeId = scopeId;
    this.createdAt = now();
    this.activatedAt = null;
    this.disposedAt = null;
    this.childScopesCreated = 0;
    this.resourcesRegistered = 0;
    this.resourcesDisposed = 0;
    this.contextWrites = 0;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.errors = 0;
    this.asyncOperations = 0;
    this.lifecycleHookExecutions = 0;
    this.lastHealthCheckAt = null;
  }

  snapshot() {
    return {
      scopeId: this.scopeId,
      createdAt: this.createdAt,
      activatedAt: this.activatedAt,
      disposedAt: this.disposedAt,
      uptimeMs: (this.disposedAt || now()) - this.createdAt,
      childScopesCreated: this.childScopesCreated,
      resourcesRegistered: this.resourcesRegistered,
      resourcesDisposed: this.resourcesDisposed,
      contextWrites: this.contextWrites,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      errors: this.errors,
      asyncOperations: this.asyncOperations,
      lifecycleHookExecutions: this.lifecycleHookExecutions,
      lastHealthCheckAt: this.lastHealthCheckAt
    };
  }
}

export class EnterpriseRuntimeScope {
  constructor({
    id,
    name,
    type = RuntimeScopeType.CUSTOM,
    parent = null,
    container = null,
    runtimeEngine = null,
    serviceDiscovery = null,
    eventSystem = null,
    logger = null,
    metrics = null,
    monitoring = null,
    audit = null,
    lifecycle = null,
    metadata = {},
    context = {},
    options = {}
  } = {}) {
    this.id = id || createScopeId(type);
    this.name = name || this.id;
    this.type = type;
    this.parent = parent;
    this.container = container || parent?.container || null;
    this.runtimeEngine = runtimeEngine || parent?.runtimeEngine || null;
    this.serviceDiscovery = serviceDiscovery || parent?.serviceDiscovery || null;
    this.monitoring = monitoring || parent?.monitoring || null;
    this.audit = audit || parent?.audit || null;
    this.lifecycle = lifecycle || parent?.lifecycle || null;
    this.options = { ...DEFAULT_OPTIONS, ...parent?.options, ...options };

    this.logger = new RuntimeScopeLogger(logger || parent?.logger?.logger || null);
    this.events = new RuntimeScopeEmitter(eventSystem || parent?.events?.externalEventSystem || null);

    this.state = RuntimeScopeState.CREATED;
    this.createdAt = new Date().toISOString();
    this.disposedAt = null;

    this.children = new Map();
    this.resources = new Map();
    this.cache = new Map();
    this.hooks = new Map();
    this.mutex = new RuntimeScopeMutex();
    this.localServices = new Map();

    this.metadata = {
      ...safeObject(parent?.options?.inheritContext ? parent?.metadata : {}),
      ...safeObject(metadata),
      scopeId: this.id,
      scopeName: this.name,
      scopeType: this.type,
      version: ENTERPRISE_RUNTIME_SCOPE_VERSION
    };

    this.context = {
      ambient: {
        ...(this.options.inheritContext ? safeObject(parent?.context?.ambient) : {}),
        ...safeObject(context.ambient)
      },
      request: {
        ...(this.options.inheritContext ? safeObject(parent?.context?.request) : {}),
        ...safeObject(context.request)
      },
      transaction: {
        ...(this.options.inheritContext ? safeObject(parent?.context?.transaction) : {}),
        ...safeObject(context.transaction)
      },
      custom: {
        ...(this.options.inheritContext ? safeObject(parent?.context?.custom) : {}),
        ...safeObject(context.custom)
      }
    };

    this.metrics = metrics || new RuntimeScopeMetrics(this.id);

    this.validate();

    if (parent) {
      parent.attachChild(this);
    }

    this.emitLifecycle(RuntimeScopeEvents.CREATED, {
      scope: this.toDescriptor()
    });

    if (this.options.autoActivate) {
      this.activate();
    }
  }

  validate() {
    if (!this.id || typeof this.id !== 'string') {
      throw new EnterpriseRuntimeScopeValidationError('Runtime scope requires a valid string id.');
    }

    if (!Object.values(RuntimeScopeType).includes(this.type)) {
      throw new EnterpriseRuntimeScopeValidationError(`Invalid runtime scope type "${this.type}".`, {
        scopeId: this.id,
        type: this.type
      });
    }

    if (this.parent && this.getDepth() > this.options.maxDepth) {
      throw new EnterpriseRuntimeScopeValidationError('Maximum runtime scope depth exceeded.', {
        scopeId: this.id,
        maxDepth: this.options.maxDepth
      });
    }

    let cursor = this.parent;
    while (cursor) {
      if (cursor === this || cursor.id === this.id) {
        throw new EnterpriseRuntimeScopeValidationError('Circular scope hierarchy detected.', {
          scopeId: this.id
        });
      }
      cursor = cursor.parent;
    }

    return true;
  }

  activate() {
    this.assertNotDisposed();

    if (this.state === RuntimeScopeState.ACTIVE) return this;

    this.state = RuntimeScopeState.ACTIVE;
    this.metrics.activatedAt = this.metrics.activatedAt || now();

    this.emitLifecycle(RuntimeScopeEvents.ACTIVATED, {
      scope: this.toDescriptor()
    });

    return this;
  }

  attachChild(childScope) {
    this.assertNotDisposed();

    if (!(childScope instanceof EnterpriseRuntimeScope)) {
      throw new EnterpriseRuntimeScopeValidationError('Child scope must be an EnterpriseRuntimeScope instance.');
    }

    this.children.set(childScope.id, childScope);
    this.metrics.childScopesCreated += 1;

    this.emitLifecycle(RuntimeScopeEvents.CHILD_CREATED, {
      parent: this.toDescriptor(),
      child: childScope.toDescriptor()
    });

    return childScope;
  }

  createChildScope(config = {}) {
    this.assertNotDisposed();

    return new EnterpriseRuntimeScope({
      ...config,
      parent: this,
      type: config.type || RuntimeScopeType.CHILD,
      container: config.container || this.createChildContainer(),
      runtimeEngine: config.runtimeEngine || this.runtimeEngine,
      serviceDiscovery: config.serviceDiscovery || this.serviceDiscovery,
      eventSystem: config.eventSystem || this.events.externalEventSystem,
      logger: config.logger || this.logger.logger,
      monitoring: config.monitoring || this.monitoring,
      audit: config.audit || this.audit,
      lifecycle: config.lifecycle || this.lifecycle,
      options: {
        ...this.options,
        ...config.options
      }
    });
  }

  createRequestScope(requestContext = {}, config = {}) {
    return this.createChildScope({
      ...config,
      type: RuntimeScopeType.REQUEST,
      context: {
        ...safeObject(config.context),
        request: {
          requestId: requestContext.requestId || createScopeId('request'),
          startedAt: new Date().toISOString(),
          ...requestContext
        }
      }
    });
  }

  createTransactionScope(transactionContext = {}, config = {}) {
    return this.createChildScope({
      ...config,
      type: RuntimeScopeType.TRANSACTION,
      context: {
        ...safeObject(config.context),
        transaction: {
          transactionId: transactionContext.transactionId || createScopeId('transaction'),
          startedAt: new Date().toISOString(),
          status: transactionContext.status || 'active',
          ...transactionContext
        }
      }
    });
  }

  createAsyncScope(asyncContext = {}, config = {}) {
    return this.createChildScope({
      ...config,
      type: RuntimeScopeType.ASYNC,
      context: {
        ...safeObject(config.context),
        ambient: {
          ...safeObject(config.context?.ambient),
          asyncId: asyncContext.asyncId || createScopeId('async'),
          ...asyncContext
        }
      }
    });
  }

  createIsolatedScope(config = {}) {
    return this.createChildScope({
      ...config,
      type: RuntimeScopeType.ISOLATED,
      options: {
        ...safeObject(config.options),
        isolation: true,
        inheritContext: false,
        inheritServices: false
      },
      context: safeObject(config.context)
    });
  }

  createChildContainer() {
    if (!this.container) return null;

    if (typeof this.container.createScope === 'function') {
      return this.container.createScope(this.id);
    }

    if (typeof this.container.createChildContainer === 'function') {
      return this.container.createChildContainer({ scopeId: this.id });
    }

    if (typeof this.container.createChild === 'function') {
      return this.container.createChild({ scopeId: this.id });
    }

    return this.container;
  }

  setContext(namespace, key, value) {
    this.assertNotDisposed();

    if (!this.context[namespace]) this.context[namespace] = {};
    this.context[namespace][key] = value;
    this.metrics.contextWrites += 1;

    this.emitLifecycle(RuntimeScopeEvents.CONTEXT_UPDATED, {
      scope: this.toDescriptor(),
      namespace,
      key
    });

    return this;
  }

  getContext(namespace, key, fallback = undefined) {
    const bucket = this.context[namespace];

    if (!bucket) return fallback;

    if (typeof key === 'undefined') {
      return { ...bucket };
    }

    return Object.prototype.hasOwnProperty.call(bucket, key) ? bucket[key] : fallback;
  }

  getAmbientContext(key, fallback) {
    return this.getContext('ambient', key, fallback);
  }

  setAmbientContext(key, value) {
    return this.setContext('ambient', key, value);
  }

  getRequestContext(key, fallback) {
    return this.getContext('request', key, fallback);
  }

  setRequestContext(key, value) {
    return this.setContext('request', key, value);
  }

  getTransactionContext(key, fallback) {
    return this.getContext('transaction', key, fallback);
  }

  setTransactionContext(key, value) {
    return this.setContext('transaction', key, value);
  }

  registerResource(name, resource, options = {}) {
    this.assertNotDisposed();

    if (!name || typeof name !== 'string') {
      throw new EnterpriseRuntimeScopeValidationError('Disposable resource requires a valid string name.');
    }

    this.resources.set(name, {
      name,
      resource,
      options,
      registeredAt: new Date().toISOString(),
      disposed: false
    });

    this.metrics.resourcesRegistered += 1;

    this.emitLifecycle(RuntimeScopeEvents.RESOURCE_REGISTERED, {
      scope: this.toDescriptor(),
      resourceName: name
    });

    return resource;
  }

  registerService(name, service, options = {}) {
    this.assertNotDisposed();

    this.localServices.set(name, {
      name,
      service,
      options,
      registeredAt: new Date().toISOString()
    });

    if (options.disposable !== false) {
      this.registerResource(`service:${name}`, service, options);
    }

    return service;
  }

  resolve(name, ...args) {
    this.assertNotDisposed();

    if (this.localServices.has(name)) {
      return this.localServices.get(name).service;
    }

    if (this.container) {
      if (typeof this.container.resolve === 'function') {
        return this.container.resolve(name, { scope: this, scopeId: this.id }, ...args);
      }

      if (typeof this.container.get === 'function') {
        return this.container.get(name, { scope: this, scopeId: this.id }, ...args);
      }
    }

    if (this.parent && this.options.inheritServices) {
      return this.parent.resolve(name, ...args);
    }

    throw new EnterpriseRuntimeScopeError(`Service "${name}" not found in runtime scope.`, {
      scopeId: this.id,
      serviceName: name
    });
  }

  async resolveAsync(name, ...args) {
    const result = this.resolve(name, ...args);
    return isPromiseLike(result) ? await result : result;
  }

  discoverServices(filter = {}) {
    const services = [];

    for (const [name, record] of this.localServices.entries()) {
      services.push({
        name,
        scopeId: this.id,
        local: true,
        metadata: record.options?.metadata || {}
      });
    }

    if (this.serviceDiscovery) {
      if (typeof this.serviceDiscovery.discover === 'function') {
        const discovered = this.serviceDiscovery.discover(filter, { scope: this });
        if (Array.isArray(discovered)) services.push(...discovered);
      }

      if (typeof this.serviceDiscovery.list === 'function') {
        const listed = this.serviceDiscovery.list(filter, { scope: this });
        if (Array.isArray(listed)) services.push(...listed);
      }
    }

    return services;
  }

  cacheSet(key, value, metadata = {}) {
    this.assertNotDisposed();

    this.cache.set(key, {
      key,
      value,
      metadata,
      createdAt: now()
    });

    return value;
  }

  cacheGet(key, fallback = undefined) {
    if (this.cache.has(key)) {
      this.metrics.cacheHits += 1;
      return this.cache.get(key).value;
    }

    this.metrics.cacheMisses += 1;
    return fallback;
  }

  cacheHas(key) {
    return this.cache.has(key);
  }

  cacheDelete(key) {
    return this.cache.delete(key);
  }

  cacheClear() {
    this.cache.clear();
    return this;
  }

  addLifecycleHook(name, handler) {
    if (!this.hooks.has(name)) this.hooks.set(name, new Set());
    this.hooks.get(name).add(handler);
    return () => this.removeLifecycleHook(name, handler);
  }

  removeLifecycleHook(name, handler) {
    const handlers = this.hooks.get(name);
    if (!handlers) return;
    handlers.delete(handler);
    if (handlers.size === 0) this.hooks.delete(name);
  }

  async runLifecycleHook(name, payload = {}) {
    const handlers = Array.from(this.hooks.get(name) || []);

    for (const handler of handlers) {
      this.metrics.lifecycleHookExecutions += 1;
      await handler(payload, this);
    }

    if (this.lifecycle && typeof this.lifecycle.run === 'function') {
      await this.lifecycle.run(name, payload, this);
    }
  }

  async run(fn, contextPatch = {}) {
    this.assertNotDisposed();

    if (typeof fn !== 'function') {
      throw new EnterpriseRuntimeScopeValidationError('Scope run requires a function.');
    }

    return this.mutex.runExclusive(async () => {
      const previousContext = this.context;

      this.context = {
        ambient: { ...this.context.ambient, ...safeObject(contextPatch.ambient) },
        request: { ...this.context.request, ...safeObject(contextPatch.request) },
        transaction: { ...this.context.transaction, ...safeObject(contextPatch.transaction) },
        custom: { ...this.context.custom, ...safeObject(contextPatch.custom) }
      };

      try {
        const result = fn(this);
        return isPromiseLike(result) ? await result : result;
      } catch (error) {
        this.metrics.errors += 1;
        this.state = RuntimeScopeState.FAILED;

        await this.emitLifecycle(RuntimeScopeEvents.FAILED, {
          scope: this.toDescriptor(),
          error: this.serializeError(error)
        });

        throw error;
      } finally {
        if (this.options.isolation) {
          this.context = previousContext;
        }
      }
    });
  }

  async runAsync(fn, contextPatch = {}) {
    this.metrics.asyncOperations += 1;
    return this.run(fn, contextPatch);
  }

  async healthCheck() {
    const startedAt = now();

    const childrenHealth = [];
    for (const child of this.children.values()) {
      childrenHealth.push(await child.healthCheck());
    }

    const result = {
      scopeId: this.id,
      name: this.name,
      type: this.type,
      state: this.state,
      healthy: this.state === RuntimeScopeState.ACTIVE || this.state === RuntimeScopeState.CREATED,
      checkedAt: new Date().toISOString(),
      durationMs: now() - startedAt,
      resources: {
        total: this.resources.size,
        disposed: Array.from(this.resources.values()).filter(resource => resource.disposed).length
      },
      children: childrenHealth,
      metrics: this.metrics.snapshot()
    };

    result.healthy = result.healthy && childrenHealth.every(child => child.healthy);

    this.metrics.lastHealthCheckAt = now();

    await this.emitLifecycle(RuntimeScopeEvents.HEALTH_CHECKED, result);

    if (this.monitoring && typeof this.monitoring.recordHealth === 'function') {
      await this.monitoring.recordHealth(result);
    }

    return result;
  }

  getMetrics() {
    return this.metrics.snapshot();
  }

  async publishMetrics() {
    const snapshot = this.getMetrics();

    await this.emitLifecycle(RuntimeScopeEvents.METRICS_UPDATED, {
      scope: this.toDescriptor(),
      metrics: snapshot
    });

    if (this.monitoring && typeof this.monitoring.recordMetrics === 'function') {
      await this.monitoring.recordMetrics(snapshot);
    }

    return snapshot;
  }

  async auditEvent(action, details = {}) {
    if (!this.options.enableAudit) return null;

    const record = {
      action,
      details,
      scope: this.toDescriptor(),
      timestamp: new Date().toISOString()
    };

    await this.emitLifecycle(RuntimeScopeEvents.AUDIT, record);

    if (this.audit) {
      if (typeof this.audit.record === 'function') {
        await this.audit.record(record);
      } else if (typeof this.audit.log === 'function') {
        await this.audit.log(record);
      }
    }

    return record;
  }

  async dispose(reason = 'manual') {
    return this.mutex.runExclusive(async () => {
      if (this.state === RuntimeScopeState.DISPOSED) return this;

      this.state = RuntimeScopeState.DISPOSING;

      await this.emitLifecycle(RuntimeScopeEvents.DISPOSING, {
        scope: this.toDescriptor(),
        reason
      });

      await this.runLifecycleHook('beforeDispose', {
        scope: this,
        reason
      });

      if (this.options.autoDisposeChildren) {
        const children = Array.from(this.children.values()).reverse();
        for (const child of children) {
          await child.dispose(`parent:${this.id}`);
        }
      }

      const resources = Array.from(this.resources.values()).reverse();
      for (const record of resources) {
        await this.disposeResourceRecord(record);
      }

      this.cache.clear();
      this.localServices.clear();
      this.children.clear();

      this.state = RuntimeScopeState.DISPOSED;
      this.disposedAt = new Date().toISOString();
      this.metrics.disposedAt = now();

      await this.runLifecycleHook('afterDispose', {
        scope: this,
        reason
      });

      await this.emitLifecycle(RuntimeScopeEvents.DISPOSED, {
        scope: this.toDescriptor(),
        reason
      });

      if (this.parent) {
        this.parent.children.delete(this.id);
      }

      return this;
    });
  }

  async disposeResource(name) {
    const record = this.resources.get(name);
    if (!record) return false;

    await this.disposeResourceRecord(record);
    this.resources.delete(name);

    return true;
  }

  async disposeResourceRecord(record) {
    if (!record || record.disposed) return;

    const resource = record.resource;

    try {
      if (resource) {
        if (typeof resource.dispose === 'function') {
          await resource.dispose();
        } else if (typeof resource.close === 'function') {
          await resource.close();
        } else if (typeof resource.destroy === 'function') {
          await resource.destroy();
        } else if (typeof resource.abort === 'function') {
          await resource.abort();
        }
      }

      record.disposed = true;
      record.disposedAt = new Date().toISOString();
      this.metrics.resourcesDisposed += 1;

      await this.emitLifecycle(RuntimeScopeEvents.RESOURCE_DISPOSED, {
        scope: this.toDescriptor(),
        resourceName: record.name
      });
    } catch (error) {
      this.metrics.errors += 1;
      this.logger.error('Runtime scope resource disposal failed.', {
        scopeId: this.id,
        resourceName: record.name,
        error
      });

      await this.emitLifecycle(RuntimeScopeEvents.FAILED, {
        scope: this.toDescriptor(),
        resourceName: record.name,
        error: this.serializeError(error)
      });

      throw error;
    }
  }

  getDepth() {
    let depth = 0;
    let cursor = this.parent;

    while (cursor) {
      depth += 1;
      cursor = cursor.parent;
    }

    return depth;
  }

  getRoot() {
    let cursor = this;

    while (cursor.parent) {
      cursor = cursor.parent;
    }

    return cursor;
  }

  getPath() {
    const path = [];
    let cursor = this;

    while (cursor) {
      path.unshift(cursor.id);
      cursor = cursor.parent;
    }

    return path;
  }

  findScope(scopeId) {
    if (this.id === scopeId) return this;

    for (const child of this.children.values()) {
      const found = child.findScope(scopeId);
      if (found) return found;
    }

    return null;
  }

  assertNotDisposed() {
    if (this.state === RuntimeScopeState.DISPOSED || this.state === RuntimeScopeState.DISPOSING) {
      throw new EnterpriseRuntimeScopeDisposedError(this.id);
    }
  }

  serializeError(error) {
    return {
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack,
      details: error?.details
    };
  }

  async emitLifecycle(eventName, payload = {}) {
    const enrichedPayload = {
      ...payload,
      scopeId: this.id,
      timestamp: new Date().toISOString()
    };

    try {
      await this.events.emit(eventName, enrichedPayload);

      if (this.runtimeEngine && typeof this.runtimeEngine.emit === 'function') {
        await this.runtimeEngine.emit(eventName, enrichedPayload);
      }

      if (this.options.enableAudit && eventName !== RuntimeScopeEvents.AUDIT) {
        if (this.audit && typeof this.audit.record === 'function') {
          await this.audit.record({
            action: eventName,
            scopeId: this.id,
            payload: enrichedPayload,
            timestamp: enrichedPayload.timestamp
          });
        }
      }
    } catch (error) {
      this.logger.warn('Runtime scope lifecycle event emission failed.', {
        scopeId: this.id,
        eventName,
        error
      });
    }
  }

  toDescriptor() {
    return deepFreeze({
      id: this.id,
      name: this.name,
      type: this.type,
      state: this.state,
      parentId: this.parent?.id || null,
      path: this.getPath(),
      depth: this.getDepth(),
      createdAt: this.createdAt,
      disposedAt: this.disposedAt,
      metadata: { ...this.metadata },
      context: {
        ambient: { ...this.context.ambient },
        request: { ...this.context.request },
        transaction: { ...this.context.transaction },
        custom: { ...this.context.custom }
      },
      metrics: this.metrics.snapshot()
    });
  }
}

export class EnterpriseRuntimeScopeManager {
  constructor(config = {}) {
    this.config = {
      ...DEFAULT_OPTIONS,
      ...config.options
    };

    this.rootScope = new EnterpriseRuntimeScope({
      ...config,
      type: RuntimeScopeType.ROOT,
      name: config.name || 'EnterpriseRuntimeRootScope',
      options: this.config
    });

    this.activeScopes = new Map([[this.rootScope.id, this.rootScope]]);
    this.mutex = new RuntimeScopeMutex();
  }

  getRootScope() {
    return this.rootScope;
  }

  createScope(config = {}) {
    const parent = config.parent || this.rootScope;

    const scope = parent.createChildScope({
      ...config,
      options: {
        ...this.config,
        ...safeObject(config.options)
      }
    });

    this.activeScopes.set(scope.id, scope);
    return scope;
  }

  createRequestScope(requestContext = {}, config = {}) {
    const scope = (config.parent || this.rootScope).createRequestScope(requestContext, config);
    this.activeScopes.set(scope.id, scope);
    return scope;
  }

  createTransactionScope(transactionContext = {}, config = {}) {
    const scope = (config.parent || this.rootScope).createTransactionScope(transactionContext, config);
    this.activeScopes.set(scope.id, scope);
    return scope;
  }

  createAsyncScope(asyncContext = {}, config = {}) {
    const scope = (config.parent || this.rootScope).createAsyncScope(asyncContext, config);
    this.activeScopes.set(scope.id, scope);
    return scope;
  }

  createIsolatedScope(config = {}) {
    const scope = (config.parent || this.rootScope).createIsolatedScope(config);
    this.activeScopes.set(scope.id, scope);
    return scope;
  }

  getScope(scopeId) {
    return this.activeScopes.get(scopeId) || this.rootScope.findScope(scopeId);
  }

  async disposeScope(scopeId, reason = 'manager') {
    const scope = this.getScope(scopeId);

    if (!scope) return false;

    await scope.dispose(reason);
    this.activeScopes.delete(scopeId);

    return true;
  }

  async disposeAll(reason = 'manager.disposeAll') {
    await this.rootScope.dispose(reason);
    this.activeScopes.clear();
  }

  async healthCheck() {
    return this.rootScope.healthCheck();
  }

  getMetrics() {
    return {
      totalScopes: this.activeScopes.size,
      rootScopeId: this.rootScope.id,
      scopes: Array.from(this.activeScopes.values()).map(scope => scope.getMetrics())
    };
  }

  listScopes() {
    return Array.from(this.activeScopes.values()).map(scope => scope.toDescriptor());
  }
}

export function createEnterpriseRuntimeScope(config = {}) {
  return new EnterpriseRuntimeScope(config);
}

export function createEnterpriseRuntimeScopeManager(config = {}) {
  return new EnterpriseRuntimeScopeManager(config);
}

export default EnterpriseRuntimeScope;