/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine - EnterpriseRuntimeContainer
 *
 * Enterprise-grade IoC / Dependency Injection container.
 */

export const ENTERPRISE_RUNTIME_CONTAINER_VERSION = '2.0.0';

export const ServiceLifetime = Object.freeze({
  SINGLETON: 'singleton',
  SCOPED: 'scoped',
  TRANSIENT: 'transient'
});

export const ServiceState = Object.freeze({
  REGISTERED: 'registered',
  RESOLVING: 'resolving',
  RESOLVED: 'resolved',
  DISPOSED: 'disposed',
  FAILED: 'failed'
});

export class EnterpriseRuntimeContainerError extends Error {
  constructor(message, code = 'RUNTIME_CONTAINER_ERROR', details = {}) {
    super(message);
    this.name = 'EnterpriseRuntimeContainerError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export class EnterpriseRuntimeContainer {
  constructor(options = {}) {
    this.id = options.id || this.#createId('container');
    this.name = options.name || 'EnterpriseRuntimeContainer';
    this.parent = options.parent || null;
    this.root = this.parent ? this.parent.root : this;

    this.logger = options.logger || null;
    this.metrics = options.metrics || null;
    this.monitoring = options.monitoring || null;
    this.audit = options.audit || null;
    this.events = options.events || null;

    this.services = new Map();
    this.aliases = new Map();
    this.singletons = this.parent ? this.parent.singletons : new Map();
    this.scoped = new Map();
    this.resolutionLocks = new Map();
    this.resolutionStack = [];
    this.children = new Set();
    this.cache = new Map();
    this.disposables = new Set();
    this.hooks = {
      beforeRegister: [],
      afterRegister: [],
      beforeResolve: [],
      afterResolve: [],
      beforeDispose: [],
      afterDispose: []
    };

    this.state = ServiceState.REGISTERED;
    this.createdAt = Date.now();

    if (this.parent) {
      this.parent.children.add(this);
    }
  }

  register(token, definition = {}) {
    this.#assertActive();

    const normalized = this.#normalizeDefinition(token, definition);

    this.#runHooks('beforeRegister', normalized);

    this.services.set(token, normalized);

    for (const alias of normalized.aliases) {
      this.aliases.set(alias, token);
    }

    this.#log('debug', 'Service registered', { token: this.#tokenName(token), lifetime: normalized.lifetime });
    this.#audit('service.registered', { token: this.#tokenName(token), lifetime: normalized.lifetime });
    this.#emit('runtime:container:service-registered', { containerId: this.id, token, definition: normalized });

    this.#runHooks('afterRegister', normalized);

    return this;
  }

  singleton(token, provider, options = {}) {
    return this.register(token, { ...options, provider, lifetime: ServiceLifetime.SINGLETON });
  }

  scopedService(token, provider, options = {}) {
    return this.register(token, { ...options, provider, lifetime: ServiceLifetime.SCOPED });
  }

  transient(token, provider, options = {}) {
    return this.register(token, { ...options, provider, lifetime: ServiceLifetime.TRANSIENT });
  }

  factory(token, factory, options = {}) {
    return this.register(token, {
      ...options,
      provider: factory,
      factory: true,
      lifetime: options.lifetime || ServiceLifetime.TRANSIENT
    });
  }

  value(token, value, options = {}) {
    return this.register(token, {
      ...options,
      value,
      provider: () => value,
      lifetime: ServiceLifetime.SINGLETON,
      resolved: true
    });
  }

  alias(aliasToken, targetToken) {
    this.#assertActive();
    this.aliases.set(aliasToken, targetToken);
    this.#emit('runtime:container:alias-registered', { aliasToken, targetToken });
    return this;
  }

  decorate(token, decorator, metadata = {}) {
    const resolvedToken = this.#resolveAlias(token);
    const definition = this.#getDefinition(resolvedToken);

    definition.decorators.push({ decorator, metadata });
    this.#emit('runtime:container:decorator-registered', { token: resolvedToken, metadata });

    return this;
  }

  async resolve(token, options = {}) {
    this.#assertActive();

    const resolvedToken = this.#resolveAlias(token);
    const cacheKey = this.#cacheKey(resolvedToken, options);

    if (options.useRuntimeCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    if (this.resolutionLocks.has(cacheKey)) {
      return this.resolutionLocks.get(cacheKey);
    }

    const resolution = this.#resolveInternal(resolvedToken, options);
    this.resolutionLocks.set(cacheKey, resolution);

    try {
      const instance = await resolution;

      if (options.useRuntimeCache) {
        this.cache.set(cacheKey, instance);
      }

      return instance;
    } finally {
      this.resolutionLocks.delete(cacheKey);
    }
  }

  resolveSync(token, options = {}) {
    const resolvedToken = this.#resolveAlias(token);
    const definition = this.#getDefinition(resolvedToken);

    if (definition.async) {
      throw new EnterpriseRuntimeContainerError(
        `Service "${this.#tokenName(resolvedToken)}" is async and cannot be resolved synchronously.`,
        'ASYNC_SERVICE_SYNC_RESOLUTION'
      );
    }

    let output;
    let failed = false;

    this.resolve(resolvedToken, options)
      .then(value => {
        output = value;
      })
      .catch(error => {
        failed = error;
      });

    if (failed) throw failed;
    return output;
  }

  has(token, includeParent = true) {
    const resolvedToken = this.#resolveAlias(token);
    return this.services.has(resolvedToken) || (includeParent && this.parent?.has(resolvedToken));
  }

  getMetadata(token) {
    const definition = this.#getDefinition(this.#resolveAlias(token));
    return { ...definition.metadata };
  }

  createScope(name = null) {
    this.#assertActive();

    const child = new EnterpriseRuntimeContainer({
      id: this.#createId('scope'),
      name: name || `${this.name}:scope`,
      parent: this,
      logger: this.logger,
      metrics: this.metrics,
      monitoring: this.monitoring,
      audit: this.audit,
      events: this.events
    });

    this.#emit('runtime:container:scope-created', { parentId: this.id, scopeId: child.id });

    return child;
  }

  createChildContainer(options = {}) {
    return new EnterpriseRuntimeContainer({
      ...options,
      parent: this,
      logger: options.logger || this.logger,
      metrics: options.metrics || this.metrics,
      monitoring: options.monitoring || this.monitoring,
      audit: options.audit || this.audit,
      events: options.events || this.events
    });
  }

  graph() {
    const nodes = [];
    const edges = [];

    for (const [token, definition] of this.#allDefinitions()) {
      nodes.push({
        token: this.#tokenName(token),
        lifetime: definition.lifetime,
        lazy: definition.lazy,
        async: definition.async,
        metadata: definition.metadata
      });

      for (const dep of definition.dependencies) {
        edges.push({
          from: this.#tokenName(token),
          to: this.#tokenName(dep)
        });
      }
    }

    return { containerId: this.id, nodes, edges };
  }

  validate() {
    const errors = [];

    for (const [token, definition] of this.#allDefinitions()) {
      for (const dep of definition.dependencies) {
        if (!this.has(dep)) {
          errors.push({
            code: 'MISSING_DEPENDENCY',
            service: this.#tokenName(token),
            dependency: this.#tokenName(dep)
          });
        }
      }

      const circular = this.#detectCircular(token);
      if (circular) {
        errors.push({
          code: 'CIRCULAR_DEPENDENCY',
          path: circular.map(t => this.#tokenName(t))
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      checkedAt: new Date().toISOString()
    };
  }

  healthCheck() {
    const validation = this.validate();

    return {
      id: this.id,
      name: this.name,
      state: this.state,
      version: ENTERPRISE_RUNTIME_CONTAINER_VERSION,
      services: this.services.size,
      aliases: this.aliases.size,
      singletons: this.singletons.size,
      scoped: this.scoped.size,
      children: this.children.size,
      cache: this.cache.size,
      uptimeMs: Date.now() - this.createdAt,
      validation,
      healthy: this.state !== ServiceState.DISPOSED && validation.valid,
      checkedAt: new Date().toISOString()
    };
  }

  onHook(name, handler) {
    if (!this.hooks[name]) {
      throw new EnterpriseRuntimeContainerError(`Unknown lifecycle hook "${name}".`, 'UNKNOWN_HOOK');
    }

    this.hooks[name].push(handler);
    return this;
  }

  clearCache() {
    this.cache.clear();
    this.#emit('runtime:container:cache-cleared', { containerId: this.id });
    return this;
  }

  async dispose() {
    if (this.state === ServiceState.DISPOSED) return;

    this.#runHooks('beforeDispose', this);

    for (const child of [...this.children]) {
      await child.dispose();
    }

    for (const disposable of [...this.disposables].reverse()) {
      await this.#disposeService(disposable);
    }

    this.services.clear();
    this.aliases.clear();
    this.scoped.clear();
    this.cache.clear();
    this.disposables.clear();
    this.children.clear();

    if (this.parent) {
      this.parent.children.delete(this);
    }

    this.state = ServiceState.DISPOSED;

    this.#runHooks('afterDispose', this);
    this.#emit('runtime:container:disposed', { containerId: this.id });
    this.#audit('container.disposed', { containerId: this.id });
  }

  async #resolveInternal(token, options = {}) {
    const definition = this.#getDefinition(token);
    const lifetimeStore = this.#getLifetimeStore(definition);

    if (lifetimeStore?.has(token)) {
      return lifetimeStore.get(token);
    }

    this.#guardCircular(token);

    const start = performance?.now?.() || Date.now();

    this.resolutionStack.push(token);
    definition.state = ServiceState.RESOLVING;

    this.#runHooks('beforeResolve', { token, definition });
    this.#emit('runtime:container:before-resolve', { containerId: this.id, token });

    try {
      const dependencies = await this.#resolveDependencies(definition, options);
      let instance = await this.#instantiate(definition, dependencies);

      instance = await this.#applyDecorators(definition, instance);

      if (lifetimeStore) {
        lifetimeStore.set(token, instance);
      }

      this.#trackDisposable(instance);

      definition.state = ServiceState.RESOLVED;
      definition.resolvedAt = new Date().toISOString();

      const durationMs = (performance?.now?.() || Date.now()) - start;

      this.#metric('runtime.container.resolve.duration', durationMs, {
        service: this.#tokenName(token),
        lifetime: definition.lifetime
      });

      this.#runHooks('afterResolve', { token, definition, instance });
      this.#emit('runtime:container:after-resolve', { containerId: this.id, token, durationMs });

      return instance;
    } catch (error) {
      definition.state = ServiceState.FAILED;

      this.#log('error', 'Service resolution failed', {
        token: this.#tokenName(token),
        error: error.message
      });

      this.#audit('service.resolve.failed', {
        token: this.#tokenName(token),
        error: error.message
      });

      throw error;
    } finally {
      this.resolutionStack.pop();
    }
  }

  async #resolveDependencies(definition, options) {
    const deps = [];

    for (const dep of definition.dependencies) {
      deps.push(await this.resolve(dep, options));
    }

    return deps;
  }

  async #instantiate(definition, dependencies) {
    if (definition.value !== undefined) {
      return definition.value;
    }

    if (definition.lazy) {
      return this.#createLazyProxy(definition);
    }

    if (definition.factory) {
      return definition.provider(...dependencies, this);
    }

    if (typeof definition.provider === 'function') {
      if (definition.construct) {
        return new definition.provider(...dependencies);
      }

      return definition.provider(...dependencies, this);
    }

    throw new EnterpriseRuntimeContainerError(
      `Invalid provider for service "${this.#tokenName(definition.token)}".`,
      'INVALID_PROVIDER'
    );
  }

  #createLazyProxy(definition) {
    let instance = null;
    let resolving = null;

    return new Proxy(
      {},
      {
        get: (_, property) => {
          if (property === '__isLazyService') return true;

          if (!resolving) {
            resolving = this.#instantiate({ ...definition, lazy: false }, []);
          }

          const access = async () => {
            if (!instance) instance = await resolving;
            const value = instance[property];
            return typeof value === 'function' ? value.bind(instance) : value;
          };

          return access();
        }
      }
    );
  }

  async #applyDecorators(definition, instance) {
    let current = instance;

    for (const entry of definition.decorators) {
      current = await entry.decorator(current, {
        container: this,
        token: definition.token,
        metadata: entry.metadata
      });
    }

    return current;
  }

  #normalizeDefinition(token, definition) {
    const provider =
      definition.provider ||
      definition.useClass ||
      definition.useFactory ||
      definition.useValue;

    return {
      token,
      provider,
      value: definition.useValue ?? definition.value,
      lifetime: definition.lifetime || ServiceLifetime.TRANSIENT,
      dependencies: definition.dependencies || definition.deps || [],
      aliases: definition.aliases || [],
      lazy: Boolean(definition.lazy),
      async: Boolean(definition.async),
      factory: Boolean(definition.factory || definition.useFactory),
      construct: Boolean(definition.construct || definition.useClass),
      decorators: definition.decorators || [],
      metadata: {
        name: definition.name || this.#tokenName(token),
        module: definition.module || null,
        tags: definition.tags || [],
        enterprise: true,
        ...definition.metadata
      },
      state: ServiceState.REGISTERED,
      registeredAt: new Date().toISOString()
    };
  }

  #getDefinition(token) {
    if (this.services.has(token)) return this.services.get(token);
    if (this.parent) return this.parent.#getDefinition(token);

    throw new EnterpriseRuntimeContainerError(
      `Service "${this.#tokenName(token)}" is not registered.`,
      'SERVICE_NOT_REGISTERED',
      { token: this.#tokenName(token) }
    );
  }

  #getLifetimeStore(definition) {
    if (definition.lifetime === ServiceLifetime.SINGLETON) return this.root.singletons;
    if (definition.lifetime === ServiceLifetime.SCOPED) return this.scoped;
    return null;
  }

  #resolveAlias(token) {
    let current = token;
    const visited = new Set();

    while (this.aliases.has(current) || this.parent?.aliases.has(current)) {
      if (visited.has(current)) {
        throw new EnterpriseRuntimeContainerError(
          `Circular alias detected for "${this.#tokenName(token)}".`,
          'CIRCULAR_ALIAS'
        );
      }

      visited.add(current);
      current = this.aliases.get(current) || this.parent.aliases.get(current);
    }

    return current;
  }

  #guardCircular(token) {
    if (this.resolutionStack.includes(token)) {
      const path = [...this.resolutionStack, token].map(t => this.#tokenName(t));

      throw new EnterpriseRuntimeContainerError(
        `Circular dependency detected: ${path.join(' -> ')}`,
        'CIRCULAR_DEPENDENCY',
        { path }
      );
    }
  }

  #detectCircular(token, stack = []) {
    if (stack.includes(token)) return [...stack, token];

    const definition = this.#getDefinition(token);

    for (const dep of definition.dependencies) {
      if (!this.has(dep)) continue;

      const result = this.#detectCircular(this.#resolveAlias(dep), [...stack, token]);
      if (result) return result;
    }

    return null;
  }

  #allDefinitions() {
    const result = new Map();

    if (this.parent) {
      for (const entry of this.parent.#allDefinitions()) result.set(entry[0], entry[1]);
    }

    for (const entry of this.services) result.set(entry[0], entry[1]);

    return result;
  }

  #trackDisposable(instance) {
    if (!instance) return;

    if (
      typeof instance.dispose === 'function' ||
      typeof instance.destroy === 'function' ||
      typeof instance.close === 'function'
    ) {
      this.disposables.add(instance);
    }
  }

  async #disposeService(instance) {
    try {
      if (typeof instance.dispose === 'function') return await instance.dispose();
      if (typeof instance.destroy === 'function') return await instance.destroy();
      if (typeof instance.close === 'function') return await instance.close();
    } catch (error) {
      this.#log('error', 'Disposable service cleanup failed', { error: error.message });
    }
  }

  #runHooks(name, payload) {
    for (const hook of this.hooks[name] || []) {
      hook(payload, this);
    }
  }

  #assertActive() {
    if (this.state === ServiceState.DISPOSED) {
      throw new EnterpriseRuntimeContainerError('Container is disposed.', 'CONTAINER_DISPOSED');
    }
  }

  #cacheKey(token, options) {
    return `${this.id}:${this.#tokenName(token)}:${JSON.stringify(options.cacheContext || {})}`;
  }

  #tokenName(token) {
    if (typeof token === 'string') return token;
    if (typeof token === 'symbol') return token.description || token.toString();
    return token?.name || String(token);
  }

  #createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #log(level, message, payload = {}) {
    const logger = this.logger;
    if (logger?.[level]) logger[level](message, payload);
  }

  #metric(name, value, tags = {}) {
    if (this.metrics?.record) this.metrics.record(name, value, tags);
    if (this.monitoring?.metric) this.monitoring.metric(name, value, tags);
  }

  #audit(action, payload = {}) {
    if (this.audit?.record) {
      this.audit.record({
        action,
        payload,
        containerId: this.id,
        timestamp: new Date().toISOString()
      });
    }
  }

  #emit(eventName, payload = {}) {
    if (this.events?.emit) {
      this.events.emit(eventName, {
        ...payload,
        containerId: this.id,
        timestamp: new Date().toISOString()
      });
    }
  }
}

export function createEnterpriseRuntimeContainer(options = {}) {
  return new EnterpriseRuntimeContainer(options);
}

export default EnterpriseRuntimeContainer;