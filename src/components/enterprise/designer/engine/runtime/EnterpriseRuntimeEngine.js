/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Runtime Orchestration Engine
 *
 * Coordinates lifecycle, dependency injection, service discovery,
 * event routing, metrics, monitoring, audit and runtime governance
 * across enterprise designer modules.
 */

const DEFAULT_RUNTIME_OPTIONS = Object.freeze({
  name: 'IntelioraEnterpriseRuntime',
  version: '2.0.0',
  environment: 'production',
  strictMode: true,
  lazyServices: true,
  concurrencySafe: true,
  enableMetrics: true,
  enableMonitoring: true,
  enableAudit: true,
  enableEvents: true,
  shutdownTimeoutMs: 10000,
  serviceTimeoutMs: 15000,
  maxEventListeners: 100,
});

const SERVICE_STATES = Object.freeze({
  REGISTERED: 'registered',
  RESOLVING: 'resolving',
  READY: 'ready',
  STARTING: 'starting',
  STARTED: 'started',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  FAILED: 'failed',
  DISPOSED: 'disposed',
});

const RUNTIME_EVENTS = Object.freeze({
  BOOTSTRAP_STARTED: 'runtime.bootstrap.started',
  BOOTSTRAP_COMPLETED: 'runtime.bootstrap.completed',
  BOOTSTRAP_FAILED: 'runtime.bootstrap.failed',
  SERVICE_REGISTERED: 'runtime.service.registered',
  SERVICE_RESOLVED: 'runtime.service.resolved',
  SERVICE_STARTED: 'runtime.service.started',
  SERVICE_STOPPED: 'runtime.service.stopped',
  SERVICE_FAILED: 'runtime.service.failed',
  SHUTDOWN_STARTED: 'runtime.shutdown.started',
  SHUTDOWN_COMPLETED: 'runtime.shutdown.completed',
  SHUTDOWN_FAILED: 'runtime.shutdown.failed',
});

class EnterpriseRuntimeError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterpriseRuntimeError';
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

class EnterpriseRuntimeEngine {
  constructor(options = {}) {
    this.options = Object.freeze({
      ...DEFAULT_RUNTIME_OPTIONS,
      ...options,
    });

    this.services = new Map();
    this.instances = new Map();
    this.listeners = new Map();
    this.metrics = new Map();
    this.auditTrail = [];
    this.lifecycleState = 'created';
    this.bootstrappedAt = null;
    this.shutdownAt = null;

    this._locks = new Map();
    this._started = false;
    this._disposed = false;
  }

  register(name, factoryOrInstance, config = {}) {
    this._assertNotDisposed();

    if (!name || typeof name !== 'string') {
      throw new EnterpriseRuntimeError('Invalid service name.', { name });
    }

    if (!factoryOrInstance) {
      throw new EnterpriseRuntimeError('Invalid service definition.', { name });
    }

    if (this.services.has(name)) {
      throw new EnterpriseRuntimeError(`Service already registered: ${name}`, { name });
    }

    const descriptor = Object.freeze({
      name,
      factoryOrInstance,
      dependencies: Array.isArray(config.dependencies) ? [...config.dependencies] : [],
      lazy: config.lazy ?? this.options.lazyServices,
      singleton: config.singleton ?? true,
      priority: Number.isFinite(config.priority) ? config.priority : 100,
      tags: Array.isArray(config.tags) ? [...config.tags] : [],
      metadata: Object.freeze({ ...(config.metadata || {}) }),
      state: SERVICE_STATES.REGISTERED,
      registeredAt: new Date().toISOString(),
    });

    this.services.set(name, descriptor);

    this._metric('services.registered', 1);
    this._audit('service.registered', { name, dependencies: descriptor.dependencies });
    this.emit(RUNTIME_EVENTS.SERVICE_REGISTERED, { name, descriptor });

    return this;
  }

  has(name) {
    return this.services.has(name);
  }

  async resolve(name) {
    this._assertNotDisposed();

    if (!this.services.has(name)) {
      throw new EnterpriseRuntimeError(`Service not registered: ${name}`, { name });
    }

    if (this.instances.has(name)) {
      return this.instances.get(name);
    }

    return this._withLock(`resolve:${name}`, async () => {
      if (this.instances.has(name)) {
        return this.instances.get(name);
      }

      const descriptor = this.services.get(name);
      this._setServiceState(name, SERVICE_STATES.RESOLVING);

      const dependencies = {};
      for (const dependencyName of descriptor.dependencies) {
        dependencies[dependencyName] = await this.resolve(dependencyName);
      }

      const service =
        typeof descriptor.factoryOrInstance === 'function'
          ? await descriptor.factoryOrInstance({
              runtime: this,
              dependencies,
              config: descriptor.metadata,
              logger: this._logger(name),
              emit: this.emit.bind(this),
              metrics: this.metrics,
            })
          : descriptor.factoryOrInstance;

      if (!service) {
        this._setServiceState(name, SERVICE_STATES.FAILED);
        throw new EnterpriseRuntimeError(`Service factory returned empty instance: ${name}`, { name });
      }

      if (descriptor.singleton) {
        this.instances.set(name, service);
      }

      this._setServiceState(name, SERVICE_STATES.READY);
      this._metric('services.resolved', 1);
      this._audit('service.resolved', { name });
      this.emit(RUNTIME_EVENTS.SERVICE_RESOLVED, { name, service });

      return service;
    });
  }

  async bootstrap() {
    this._assertNotDisposed();

    if (this._started) {
      return this;
    }

    this.lifecycleState = 'bootstrapping';
    this.emit(RUNTIME_EVENTS.BOOTSTRAP_STARTED, { runtime: this.options.name });
    this._audit('runtime.bootstrap.started');

    try {
      const eagerServices = [...this.services.values()]
        .filter((service) => !service.lazy)
        .sort((a, b) => a.priority - b.priority);

      for (const descriptor of eagerServices) {
        const service = await this.resolve(descriptor.name);
        await this._startService(descriptor.name, service);
      }

      this._started = true;
      this.lifecycleState = 'started';
      this.bootstrappedAt = new Date().toISOString();

      this._metric('runtime.bootstrap.completed', 1);
      this._audit('runtime.bootstrap.completed', { bootstrappedAt: this.bootstrappedAt });
      this.emit(RUNTIME_EVENTS.BOOTSTRAP_COMPLETED, { bootstrappedAt: this.bootstrappedAt });

      return this;
    } catch (error) {
      this.lifecycleState = 'failed';
      this._metric('runtime.bootstrap.failed', 1);
      this._audit('runtime.bootstrap.failed', { error: this._serializeError(error) });
      this.emit(RUNTIME_EVENTS.BOOTSTRAP_FAILED, { error });
      throw error;
    }
  }

  async startService(name) {
    const service = await this.resolve(name);
    await this._startService(name, service);
    return service;
  }

  async stopService(name) {
    if (!this.instances.has(name)) {
      return false;
    }

    const service = this.instances.get(name);
    this._setServiceState(name, SERVICE_STATES.STOPPING);

    try {
      if (typeof service.stop === 'function') {
        await this._withTimeout(service.stop.bind(service), this.options.serviceTimeoutMs, `Stopping service timed out: ${name}`);
      }

      this._setServiceState(name, SERVICE_STATES.STOPPED);
      this._metric('services.stopped', 1);
      this._audit('service.stopped', { name });
      this.emit(RUNTIME_EVENTS.SERVICE_STOPPED, { name });

      return true;
    } catch (error) {
      this._setServiceState(name, SERVICE_STATES.FAILED);
      this._audit('service.stop.failed', { name, error: this._serializeError(error) });
      this.emit(RUNTIME_EVENTS.SERVICE_FAILED, { name, error });
      throw error;
    }
  }

  async shutdown() {
    this._assertNotDisposed();

    this.lifecycleState = 'shutting_down';
    this.emit(RUNTIME_EVENTS.SHUTDOWN_STARTED, {});
    this._audit('runtime.shutdown.started');

    try {
      const startedServices = [...this.services.values()]
        .filter((service) => {
          const current = this.services.get(service.name);
          return current && current.state === SERVICE_STATES.STARTED;
        })
        .sort((a, b) => b.priority - a.priority);

      for (const descriptor of startedServices) {
        await this.stopService(descriptor.name);
      }

      for (const [name, instance] of this.instances.entries()) {
        if (typeof instance.dispose === 'function') {
          await this._withTimeout(instance.dispose.bind(instance), this.options.serviceTimeoutMs, `Disposing service timed out: ${name}`);
        }
        this._setServiceState(name, SERVICE_STATES.DISPOSED);
      }

      this.instances.clear();
      this._started = false;
      this.lifecycleState = 'stopped';
      this.shutdownAt = new Date().toISOString();

      this._metric('runtime.shutdown.completed', 1);
      this._audit('runtime.shutdown.completed', { shutdownAt: this.shutdownAt });
      this.emit(RUNTIME_EVENTS.SHUTDOWN_COMPLETED, { shutdownAt: this.shutdownAt });

      return true;
    } catch (error) {
      this.lifecycleState = 'shutdown_failed';
      this._metric('runtime.shutdown.failed', 1);
      this._audit('runtime.shutdown.failed', { error: this._serializeError(error) });
      this.emit(RUNTIME_EVENTS.SHUTDOWN_FAILED, { error });
      throw error;
    }
  }

  dispose() {
    this.listeners.clear();
    this.services.clear();
    this.instances.clear();
    this.metrics.clear();
    this.auditTrail.length = 0;
    this.lifecycleState = 'disposed';
    this._disposed = true;
  }

  discover(filter = {}) {
    const services = [...this.services.values()];

    return services.filter((service) => {
      if (filter.tag && !service.tags.includes(filter.tag)) return false;
      if (filter.state && service.state !== filter.state) return false;
      if (filter.name && !service.name.includes(filter.name)) return false;
      return true;
    });
  }

  on(eventName, listener) {
    this._assertNotDisposed();

    if (typeof listener !== 'function') {
      throw new EnterpriseRuntimeError('Event listener must be a function.', { eventName });
    }

    const listeners = this.listeners.get(eventName) || [];

    if (listeners.length >= this.options.maxEventListeners) {
      throw new EnterpriseRuntimeError(`Too many listeners for event: ${eventName}`, { eventName });
    }

    listeners.push(listener);
    this.listeners.set(eventName, listeners);

    return () => this.off(eventName, listener);
  }

  off(eventName, listener) {
    const listeners = this.listeners.get(eventName) || [];
    this.listeners.set(
      eventName,
      listeners.filter((candidate) => candidate !== listener),
    );
  }

  emit(eventName, payload = {}) {
    if (!this.options.enableEvents) {
      return false;
    }

    const listeners = this.listeners.get(eventName) || [];
    const wildcardListeners = this.listeners.get('*') || [];

    for (const listener of [...listeners, ...wildcardListeners]) {
      try {
        listener({
          eventName,
          payload,
          timestamp: new Date().toISOString(),
          runtime: this.options.name,
        });
      } catch (error) {
        this._audit('event.listener.failed', {
          eventName,
          error: this._serializeError(error),
        });
      }
    }

    this._metric(`events.${eventName}`, 1);
    return listeners.length + wildcardListeners.length > 0;
  }

  getMetrics() {
    return Object.freeze(
      [...this.metrics.entries()].reduce((acc, [key, value]) => {
        acc[key] = value;
        return acc;
      }, {}),
    );
  }

  getAuditTrail() {
    return Object.freeze([...this.auditTrail]);
  }

  getHealth() {
    const services = [...this.services.values()];
    const failed = services.filter((service) => service.state === SERVICE_STATES.FAILED);

    return Object.freeze({
      runtime: this.options.name,
      version: this.options.version,
      environment: this.options.environment,
      lifecycleState: this.lifecycleState,
      started: this._started,
      disposed: this._disposed,
      serviceCount: services.length,
      instanceCount: this.instances.size,
      failedServices: failed.map((service) => service.name),
      healthy: !this._disposed && failed.length === 0 && this.lifecycleState !== 'failed',
      bootstrappedAt: this.bootstrappedAt,
      shutdownAt: this.shutdownAt,
      checkedAt: new Date().toISOString(),
    });
  }

  _setServiceState(name, state) {
    const descriptor = this.services.get(name);
    if (!descriptor) return;

    this.services.set(
      name,
      Object.freeze({
        ...descriptor,
        state,
        updatedAt: new Date().toISOString(),
      }),
    );
  }

  async _startService(name, service) {
    const descriptor = this.services.get(name);

    if (descriptor?.state === SERVICE_STATES.STARTED) {
      return service;
    }

    this._setServiceState(name, SERVICE_STATES.STARTING);

    try {
      if (typeof service.start === 'function') {
        await this._withTimeout(service.start.bind(service), this.options.serviceTimeoutMs, `Starting service timed out: ${name}`);
      }

      this._setServiceState(name, SERVICE_STATES.STARTED);
      this._metric('services.started', 1);
      this._audit('service.started', { name });
      this.emit(RUNTIME_EVENTS.SERVICE_STARTED, { name, service });

      return service;
    } catch (error) {
      this._setServiceState(name, SERVICE_STATES.FAILED);
      this._metric('services.failed', 1);
      this._audit('service.start.failed', { name, error: this._serializeError(error) });
      this.emit(RUNTIME_EVENTS.SERVICE_FAILED, { name, error });
      throw error;
    }
  }

  async _withLock(key, operation) {
    if (!this.options.concurrencySafe) {
      return operation();
    }

    const existing = this._locks.get(key);
    if (existing) {
      return existing;
    }

    const promise = Promise.resolve()
      .then(operation)
      .finally(() => {
        this._locks.delete(key);
      });

    this._locks.set(key, promise);
    return promise;
  }

  async _withTimeout(operation, timeoutMs, message) {
    let timeoutId;

    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new EnterpriseRuntimeError(message, { timeoutMs }));
      }, timeoutMs);
    });

    try {
      return await Promise.race([operation(), timeout]);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  _metric(name, increment = 1) {
    if (!this.options.enableMetrics) return;

    const current = this.metrics.get(name) || 0;
    this.metrics.set(name, current + increment);
  }

  _audit(action, details = {}) {
    if (!this.options.enableAudit) return;

    this.auditTrail.push(
      Object.freeze({
        action,
        details,
        timestamp: new Date().toISOString(),
        runtime: this.options.name,
      }),
    );
  }

  _logger(scope) {
    return Object.freeze({
      info: (message, details = {}) => this._audit('log.info', { scope, message, details }),
      warn: (message, details = {}) => this._audit('log.warn', { scope, message, details }),
      error: (message, details = {}) => this._audit('log.error', { scope, message, details }),
      debug: (message, details = {}) => {
        if (this.options.environment !== 'production') {
          this._audit('log.debug', { scope, message, details });
        }
      },
    });
  }

  _serializeError(error) {
    return {
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack,
      details: error?.details,
    };
  }

  _assertNotDisposed() {
    if (this._disposed) {
      throw new EnterpriseRuntimeError('Runtime engine has been disposed.');
    }
  }
}

export {
  EnterpriseRuntimeEngine,
  EnterpriseRuntimeError,
  DEFAULT_RUNTIME_OPTIONS,
  SERVICE_STATES,
  RUNTIME_EVENTS,
};

export default EnterpriseRuntimeEngine;