/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine - EnterpriseRuntimeLifecycle.js
 *
 * Enterprise-grade Runtime Lifecycle Manager.
 */

export const RuntimeLifecycleState = Object.freeze({
  CREATED: 'created',
  CONFIGURING: 'configuring',
  INITIALIZING: 'initializing',
  WARMING_UP: 'warming_up',
  STARTING: 'starting',
  RUNNING: 'running',
  DEGRADED: 'degraded',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  RESTARTING: 'restarting',
  RECOVERING: 'recovering',
  FAILED: 'failed',
  DISPOSED: 'disposed',
});

export const RuntimeLifecyclePhase = Object.freeze({
  CONFIGURE: 'configure',
  INITIALIZE: 'initialize',
  WARMUP: 'warmup',
  STARTUP: 'startup',
  READINESS: 'readiness',
  LIVENESS: 'liveness',
  HEALTH: 'health',
  SHUTDOWN: 'shutdown',
  DISPOSE: 'dispose',
  RESTART: 'restart',
  RECOVERY: 'recovery',
});

export const RuntimeLifecycleEvent = Object.freeze({
  STATE_CHANGED: 'runtime.lifecycle.state.changed',
  PHASE_STARTED: 'runtime.lifecycle.phase.started',
  PHASE_COMPLETED: 'runtime.lifecycle.phase.completed',
  PHASE_FAILED: 'runtime.lifecycle.phase.failed',
  SERVICE_STARTED: 'runtime.lifecycle.service.started',
  SERVICE_STOPPED: 'runtime.lifecycle.service.stopped',
  SERVICE_FAILED: 'runtime.lifecycle.service.failed',
  HEALTH_CHANGED: 'runtime.lifecycle.health.changed',
  READY: 'runtime.lifecycle.ready',
  NOT_READY: 'runtime.lifecycle.not.ready',
  LIVE: 'runtime.lifecycle.live',
  NOT_LIVE: 'runtime.lifecycle.not.live',
  SHUTDOWN_STARTED: 'runtime.lifecycle.shutdown.started',
  SHUTDOWN_COMPLETED: 'runtime.lifecycle.shutdown.completed',
  RECOVERY_STARTED: 'runtime.lifecycle.recovery.started',
  RECOVERY_COMPLETED: 'runtime.lifecycle.recovery.completed',
  DISPOSED: 'runtime.lifecycle.disposed',
});

const DEFAULT_OPTIONS = Object.freeze({
  id: 'enterprise-runtime-lifecycle',
  startupTimeoutMs: 60000,
  shutdownTimeoutMs: 60000,
  initializeTimeoutMs: 45000,
  warmupTimeoutMs: 45000,
  healthTimeoutMs: 10000,
  gracefulShutdownDelayMs: 0,
  continueOnWarmupFailure: false,
  continueOnHealthFailure: true,
  enableAudit: true,
  enableMetrics: true,
  enableMonitoring: true,
  enableAutoDispose: true,
  maxRecoveryAttempts: 3,
  recoveryBackoffMs: 1000,
});

const now = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

const wallClock = () => new Date().toISOString();

const isPromiseLike = value =>
  value && typeof value.then === 'function';

const hasFn = (target, fn) =>
  target && typeof target[fn] === 'function';

const normalizeArray = value => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

class RuntimeLifecycleError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'RuntimeLifecycleError';
    this.details = details;
    this.timestamp = wallClock();
  }
}

class RuntimeLifecycleCircularDependencyError extends RuntimeLifecycleError {
  constructor(cycle) {
    super(`Circular lifecycle dependency detected: ${cycle.join(' -> ')}`, {
      cycle,
    });
    this.name = 'RuntimeLifecycleCircularDependencyError';
  }
}

class AsyncLock {
  constructor() {
    this._queue = Promise.resolve();
  }

  async runExclusive(operation) {
    const previous = this._queue;
    let release;
    this._queue = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }
}

export class EnterpriseRuntimeLifecycle {
  constructor(options = {}) {
    this.options = Object.freeze({ ...DEFAULT_OPTIONS, ...options });

    this.id = this.options.id;
    this.engine = this.options.engine || null;
    this.container = this.options.container || null;
    this.scope = this.options.scope || null;
    this.persistence = this.options.persistence || null;
    this.logger = this.options.logger || console;
    this.events = this.options.events || null;
    this.metrics = this.options.metrics || null;
    this.monitoring = this.options.monitoring || null;
    this.audit = this.options.audit || null;
    this.serviceDiscovery = this.options.serviceDiscovery || null;

    this.state = RuntimeLifecycleState.CREATED;
    this.previousState = null;
    this.services = new Map();
    this.hooks = new Map();
    this.healthChecks = new Map();
    this.readinessChecks = new Map();
    this.livenessChecks = new Map();
    this.disposables = new Set();

    this.metricsSnapshot = {
      createdAt: wallClock(),
      updatedAt: wallClock(),
      transitions: 0,
      phases: {},
      servicesStarted: 0,
      servicesStopped: 0,
      failures: 0,
      recoveries: 0,
      restarts: 0,
      lastError: null,
      stateDurationsMs: {},
    };

    this._stateEnteredAt = now();
    this._disposed = false;
    this._lock = new AsyncLock();

    this._bindContainerServices();
    this._bindScopeDisposal();
  }

  getState() {
    return this.state;
  }

  isRunning() {
    return this.state === RuntimeLifecycleState.RUNNING;
  }

  isReady() {
    return this.state === RuntimeLifecycleState.RUNNING;
  }

  registerService(name, service, metadata = {}) {
    this._assertNotDisposed();

    if (!name || typeof name !== 'string') {
      throw new RuntimeLifecycleError('Lifecycle service name must be a non-empty string.');
    }

    if (this.services.has(name)) {
      throw new RuntimeLifecycleError(`Lifecycle service already registered: ${name}`);
    }

    const descriptor = {
      name,
      service,
      metadata: Object.freeze({
        dependencies: normalizeArray(metadata.dependencies),
        optionalDependencies: normalizeArray(metadata.optionalDependencies),
        startupOrder: Number.isFinite(metadata.startupOrder) ? metadata.startupOrder : 0,
        shutdownOrder: Number.isFinite(metadata.shutdownOrder) ? metadata.shutdownOrder : 0,
        critical: metadata.critical !== false,
        lazy: metadata.lazy === true,
        disposable: metadata.disposable !== false,
        health: metadata.health !== false,
        tags: normalizeArray(metadata.tags),
        source: metadata.source || 'runtime',
      }),
      state: RuntimeLifecycleState.CREATED,
      startedAt: null,
      stoppedAt: null,
      lastError: null,
    };

    this.services.set(name, descriptor);

    if (descriptor.metadata.disposable) {
      this.disposables.add(service);
    }

    this._discoverLifecycleChecks(name, service);
    this._emitAudit('service.registered', { name, metadata: descriptor.metadata });

    return this;
  }

  unregisterService(name) {
    const descriptor = this.services.get(name);
    if (!descriptor) return false;

    this.services.delete(name);
    this.disposables.delete(descriptor.service);
    this.healthChecks.delete(name);
    this.readinessChecks.delete(name);
    this.livenessChecks.delete(name);

    this._emitAudit('service.unregistered', { name });
    return true;
  }

  registerHook(phase, timing, handler, options = {}) {
    this._assertNotDisposed();

    if (!Object.values(RuntimeLifecyclePhase).includes(phase)) {
      throw new RuntimeLifecycleError(`Invalid lifecycle phase: ${phase}`);
    }

    if (!['before', 'after', 'error'].includes(timing)) {
      throw new RuntimeLifecycleError(`Invalid lifecycle hook timing: ${timing}`);
    }

    if (typeof handler !== 'function') {
      throw new RuntimeLifecycleError('Lifecycle hook handler must be a function.');
    }

    const key = `${phase}:${timing}`;
    const list = this.hooks.get(key) || [];

    list.push({
      handler,
      order: Number.isFinite(options.order) ? options.order : 0,
      name: options.name || `${key}:${list.length + 1}`,
      critical: options.critical === true,
    });

    list.sort((a, b) => a.order - b.order);
    this.hooks.set(key, list);

    return this;
  }

  registerHealthCheck(name, check, options = {}) {
    return this._registerCheck(this.healthChecks, name, check, options);
  }

  registerReadinessCheck(name, check, options = {}) {
    return this._registerCheck(this.readinessChecks, name, check, options);
  }

  registerLivenessCheck(name, check, options = {}) {
    return this._registerCheck(this.livenessChecks, name, check, options);
  }

  async initialize(context = {}) {
    return this._lock.runExclusive(async () => {
      this._assertTransitionAllowed([
        RuntimeLifecycleState.CREATED,
        RuntimeLifecycleState.STOPPED,
        RuntimeLifecycleState.FAILED,
      ]);

      await this._setState(RuntimeLifecycleState.INITIALIZING, context);
      await this._runPhase(RuntimeLifecyclePhase.INITIALIZE, context, async phaseContext => {
        await this._invokeTarget(this.engine, ['initialize', 'init'], phaseContext);
        await this._invokeTarget(this.container, ['initialize', 'init'], phaseContext);
        await this._invokeTarget(this.scope, ['initialize', 'init'], phaseContext);
        await this._invokeServices('initialize', this._startupOrder(), phaseContext, this.options.initializeTimeoutMs);
      }, this.options.initializeTimeoutMs);

      return this;
    });
  }

  async warmup(context = {}) {
    return this._lock.runExclusive(async () => {
      this._assertTransitionAllowed([
        RuntimeLifecycleState.INITIALIZING,
        RuntimeLifecycleState.CREATED,
        RuntimeLifecycleState.STOPPED,
      ]);

      await this._setState(RuntimeLifecycleState.WARMING_UP, context);
      await this._runPhase(RuntimeLifecyclePhase.WARMUP, context, async phaseContext => {
        await this._invokeTarget(this.engine, ['warmup', 'warmUp'], phaseContext);
        await this._invokeTarget(this.container, ['warmup', 'warmUp'], phaseContext);
        await this._invokeTarget(this.scope, ['warmup', 'warmUp'], phaseContext);
        await this._invokeServices('warmup', this._startupOrder(), phaseContext, this.options.warmupTimeoutMs);
      }, this.options.warmupTimeoutMs, {
        continueOnFailure: this.options.continueOnWarmupFailure,
      });

      return this;
    });
  }

  async start(context = {}) {
    return this._lock.runExclusive(async () => {
      this._assertNotDisposed();

      if (this.state === RuntimeLifecycleState.RUNNING) {
        return this;
      }

      if (this.state === RuntimeLifecycleState.CREATED) {
        await this._setState(RuntimeLifecycleState.INITIALIZING, context);
        await this._runPhase(RuntimeLifecyclePhase.INITIALIZE, context, async phaseContext => {
          await this._invokeTarget(this.engine, ['initialize', 'init'], phaseContext);
          await this._invokeTarget(this.container, ['initialize', 'init'], phaseContext);
          await this._invokeTarget(this.scope, ['initialize', 'init'], phaseContext);
          await this._invokeServices('initialize', this._startupOrder(), phaseContext, this.options.initializeTimeoutMs);
        }, this.options.initializeTimeoutMs);

        await this._setState(RuntimeLifecycleState.WARMING_UP, context);
        await this._runPhase(RuntimeLifecyclePhase.WARMUP, context, async phaseContext => {
          await this._invokeTarget(this.engine, ['warmup', 'warmUp'], phaseContext);
          await this._invokeTarget(this.container, ['warmup', 'warmUp'], phaseContext);
          await this._invokeTarget(this.scope, ['warmup', 'warmUp'], phaseContext);
          await this._invokeServices('warmup', this._startupOrder(), phaseContext, this.options.warmupTimeoutMs);
        }, this.options.warmupTimeoutMs, {
          continueOnFailure: this.options.continueOnWarmupFailure,
        });
      }

      await this._setState(RuntimeLifecycleState.STARTING, context);

      await this._runPhase(RuntimeLifecyclePhase.STARTUP, context, async phaseContext => {
        await this._invokeTarget(this.container, ['start'], phaseContext);
        await this._invokeTarget(this.scope, ['start'], phaseContext);
        await this._invokeServices('start', this._startupOrder(), phaseContext, this.options.startupTimeoutMs);
        await this._invokeTarget(this.engine, ['start'], phaseContext);
      }, this.options.startupTimeoutMs);

      const readiness = await this.checkReadiness(context);
      if (!readiness.ok) {
        await this._setState(RuntimeLifecycleState.DEGRADED, { ...context, readiness });
        this._emit(RuntimeLifecycleEvent.NOT_READY, readiness);
        if (!this.options.continueOnHealthFailure) {
          throw new RuntimeLifecycleError('Runtime failed readiness checks.', { readiness });
        }
      } else {
        await this._setState(RuntimeLifecycleState.RUNNING, context);
        this._emit(RuntimeLifecycleEvent.READY, readiness);
      }

      return this;
    });
  }

  async stop(context = {}) {
    return this._lock.runExclusive(async () => {
      if (
        this.state === RuntimeLifecycleState.STOPPED ||
        this.state === RuntimeLifecycleState.DISPOSED
      ) {
        return this;
      }

      await this._setState(RuntimeLifecycleState.STOPPING, context);
      this._emit(RuntimeLifecycleEvent.SHUTDOWN_STARTED, context);

      if (this.options.gracefulShutdownDelayMs > 0) {
        await delay(this.options.gracefulShutdownDelayMs);
      }

      await this._runPhase(RuntimeLifecyclePhase.SHUTDOWN, context, async phaseContext => {
        await this._invokeTarget(this.engine, ['beforeShutdown'], phaseContext);
        await this._invokeServices('stop', this._shutdownOrder(), phaseContext, this.options.shutdownTimeoutMs);
        await this._invokeTarget(this.scope, ['stop', 'dispose'], phaseContext);
        await this._invokeTarget(this.container, ['stop', 'dispose'], phaseContext);
        await this._invokeTarget(this.engine, ['stop', 'shutdown'], phaseContext);
      }, this.options.shutdownTimeoutMs);

      await this._setState(RuntimeLifecycleState.STOPPED, context);
      this._emit(RuntimeLifecycleEvent.SHUTDOWN_COMPLETED, context);

      return this;
    });
  }

  async restart(context = {}) {
    return this._lock.runExclusive(async () => {
      this.metricsSnapshot.restarts += 1;
      await this._setState(RuntimeLifecycleState.RESTARTING, context);
      await this.stop(context);
      await this.start(context);
      return this;
    });
  }

  async recover(error, context = {}) {
    return this._lock.runExclusive(async () => {
      this.metricsSnapshot.recoveries += 1;
      this._emit(RuntimeLifecycleEvent.RECOVERY_STARTED, { error, context });

      await this._setState(RuntimeLifecycleState.RECOVERING, { ...context, error });

      let lastError = error;

      for (let attempt = 1; attempt <= this.options.maxRecoveryAttempts; attempt += 1) {
        try {
          await delay(this.options.recoveryBackoffMs * attempt);

          await this._runPhase(RuntimeLifecyclePhase.RECOVERY, {
            ...context,
            attempt,
            error: lastError,
          }, async phaseContext => {
            await this._invokeTarget(this.engine, ['recover'], phaseContext);
            await this._invokeTarget(this.container, ['recover'], phaseContext);
            await this._invokeTarget(this.scope, ['recover'], phaseContext);
            await this._invokeServices('recover', this._startupOrder(), phaseContext, this.options.startupTimeoutMs);
          }, this.options.startupTimeoutMs);

          await this.start(context);
          this._emit(RuntimeLifecycleEvent.RECOVERY_COMPLETED, { attempt });
          return this;
        } catch (recoveryError) {
          lastError = recoveryError;
          this._recordFailure(recoveryError);
        }
      }

      await this._setState(RuntimeLifecycleState.FAILED, { ...context, error: lastError });
      throw lastError;
    });
  }

  async dispose(context = {}) {
    return this._lock.runExclusive(async () => {
      if (this._disposed) return;

      if (this.state !== RuntimeLifecycleState.STOPPED) {
        await this.stop(context);
      }

      await this._runPhase(RuntimeLifecyclePhase.DISPOSE, context, async phaseContext => {
        const disposables = Array.from(this.disposables).reverse();

        for (const disposable of disposables) {
          await this._disposeTarget(disposable, phaseContext);
        }

        await this._disposeTarget(this.scope, phaseContext);
        await this._disposeTarget(this.container, phaseContext);
        await this._disposeTarget(this.engine, phaseContext);
      }, this.options.shutdownTimeoutMs);

      this.services.clear();
      this.hooks.clear();
      this.healthChecks.clear();
      this.readinessChecks.clear();
      this.livenessChecks.clear();
      this.disposables.clear();

      this._disposed = true;
      await this._setState(RuntimeLifecycleState.DISPOSED, context);
      this._emit(RuntimeLifecycleEvent.DISPOSED, context);
    });
  }

  async checkReadiness(context = {}) {
    return this._runChecks(RuntimeLifecyclePhase.READINESS, this.readinessChecks, context);
  }

  async checkLiveness(context = {}) {
    return this._runChecks(RuntimeLifecyclePhase.LIVENESS, this.livenessChecks, context);
  }

  async checkHealth(context = {}) {
    const readiness = await this.checkReadiness(context);
    const liveness = await this.checkLiveness(context);
    const health = await this._runChecks(RuntimeLifecyclePhase.HEALTH, this.healthChecks, context);

    const result = {
      ok: readiness.ok && liveness.ok && health.ok,
      state: this.state,
      timestamp: wallClock(),
      readiness,
      liveness,
      health,
    };

    this._emit(RuntimeLifecycleEvent.HEALTH_CHANGED, result);
    return result;
  }

  getMetrics() {
    return {
      ...this.metricsSnapshot,
      state: this.state,
      serviceCount: this.services.size,
      registeredChecks: {
        health: this.healthChecks.size,
        readiness: this.readinessChecks.size,
        liveness: this.livenessChecks.size,
      },
      updatedAt: wallClock(),
    };
  }

  getServiceGraph() {
    return Array.from(this.services.values()).map(descriptor => ({
      name: descriptor.name,
      dependencies: descriptor.metadata.dependencies,
      optionalDependencies: descriptor.metadata.optionalDependencies,
      state: descriptor.state,
      critical: descriptor.metadata.critical,
      lazy: descriptor.metadata.lazy,
      tags: descriptor.metadata.tags,
      source: descriptor.metadata.source,
    }));
  }

  _registerCheck(registry, name, check, options = {}) {
    this._assertNotDisposed();

    if (!name || typeof name !== 'string') {
      throw new RuntimeLifecycleError('Check name must be a non-empty string.');
    }

    if (typeof check !== 'function') {
      throw new RuntimeLifecycleError(`Lifecycle check must be a function: ${name}`);
    }

    registry.set(name, {
      name,
      check,
      timeoutMs: Number.isFinite(options.timeoutMs) ? options.timeoutMs : this.options.healthTimeoutMs,
      critical: options.critical !== false,
      tags: normalizeArray(options.tags),
    });

    return this;
  }

  _discoverLifecycleChecks(name, service) {
    if (hasFn(service, 'healthCheck')) {
      this.registerHealthCheck(name, context => service.healthCheck(context));
    }

    if (hasFn(service, 'readinessCheck')) {
      this.registerReadinessCheck(name, context => service.readinessCheck(context));
    }

    if (hasFn(service, 'livenessCheck')) {
      this.registerLivenessCheck(name, context => service.livenessCheck(context));
    }
  }

  _startupOrder() {
    return this._topologicalOrder(false);
  }

  _shutdownOrder() {
    return this._topologicalOrder(true);
  }

  _topologicalOrder(reverse) {
    const descriptors = Array.from(this.services.values())
      .filter(descriptor => !descriptor.metadata.lazy);

    const names = new Set(descriptors.map(descriptor => descriptor.name));
    const visited = new Set();
    const visiting = new Set();
    const order = [];

    const visit = (descriptor, stack = []) => {
      if (visited.has(descriptor.name)) return;

      if (visiting.has(descriptor.name)) {
        const cycleStart = stack.indexOf(descriptor.name);
        const cycle = stack.slice(cycleStart).concat(descriptor.name);
        throw new RuntimeLifecycleCircularDependencyError(cycle);
      }

      visiting.add(descriptor.name);

      const dependencies = descriptor.metadata.dependencies
        .filter(dependency => names.has(dependency))
        .map(dependency => this.services.get(dependency));

      for (const dependency of dependencies) {
        visit(dependency, stack.concat(descriptor.name));
      }

      visiting.delete(descriptor.name);
      visited.add(descriptor.name);
      order.push(descriptor);
    };

    descriptors
      .sort((a, b) => a.metadata.startupOrder - b.metadata.startupOrder)
      .forEach(descriptor => visit(descriptor));

    const sorted = reverse ? order.reverse() : order;

    return sorted.sort((a, b) => {
      const aOrder = reverse ? a.metadata.shutdownOrder : a.metadata.startupOrder;
      const bOrder = reverse ? b.metadata.shutdownOrder : b.metadata.startupOrder;
      return aOrder - bOrder;
    });
  }

  async _runPhase(phase, context, operation, timeoutMs, options = {}) {
    const startedAt = now();

    this._emit(RuntimeLifecycleEvent.PHASE_STARTED, { phase, context });
    await this._runHooks(phase, 'before', context);

    try {
      await this._withTimeout(operation(this._createContext(context, phase)), timeoutMs, phase);

      const durationMs = now() - startedAt;
      this._recordPhase(phase, durationMs, true);

      await this._runHooks(phase, 'after', context);

      this._emit(RuntimeLifecycleEvent.PHASE_COMPLETED, {
        phase,
        durationMs,
      });
    } catch (error) {
      const durationMs = now() - startedAt;
      this._recordPhase(phase, durationMs, false);
      this._recordFailure(error);

      await this._runHooks(phase, 'error', { ...context, error });

      this._emit(RuntimeLifecycleEvent.PHASE_FAILED, {
        phase,
        durationMs,
        error: this._serializeError(error),
      });

      if (!options.continueOnFailure) {
        await this._setState(RuntimeLifecycleState.FAILED, { ...context, error });
        throw error;
      }
    }
  }

  async _runHooks(phase, timing, context) {
    const hooks = this.hooks.get(`${phase}:${timing}`) || [];

    for (const hook of hooks) {
      try {
        await hook.handler(this._createContext(context, phase));
      } catch (error) {
        this._recordFailure(error);
        if (hook.critical) {
          throw error;
        }
        this._log('warn', `Lifecycle hook failed: ${hook.name}`, error);
      }
    }
  }

  async _invokeServices(method, descriptors, context, timeoutMs) {
    for (const descriptor of descriptors) {
      const service = descriptor.service;

      if (!hasFn(service, method)) {
        continue;
      }

      try {
        descriptor.state = method === 'stop'
          ? RuntimeLifecycleState.STOPPING
          : RuntimeLifecycleState.STARTING;

        await this._withTimeout(
          service[method](this._createContext(context, method, descriptor)),
          timeoutMs,
          `${method}:${descriptor.name}`,
        );

        if (method === 'start') {
          descriptor.state = RuntimeLifecycleState.RUNNING;
          descriptor.startedAt = wallClock();
          this.metricsSnapshot.servicesStarted += 1;
          this._emit(RuntimeLifecycleEvent.SERVICE_STARTED, { name: descriptor.name });
        }

        if (method === 'stop') {
          descriptor.state = RuntimeLifecycleState.STOPPED;
          descriptor.stoppedAt = wallClock();
          this.metricsSnapshot.servicesStopped += 1;
          this._emit(RuntimeLifecycleEvent.SERVICE_STOPPED, { name: descriptor.name });
        }
      } catch (error) {
        descriptor.state = RuntimeLifecycleState.FAILED;
        descriptor.lastError = this._serializeError(error);

        this._recordFailure(error);
        this._emit(RuntimeLifecycleEvent.SERVICE_FAILED, {
          name: descriptor.name,
          error: descriptor.lastError,
        });

        if (descriptor.metadata.critical) {
          throw error;
        }

        this._log('warn', `Non-critical lifecycle service failed: ${descriptor.name}`, error);
      }
    }
  }

  async _invokeTarget(target, methods, context) {
    if (!target) return;

    for (const method of methods) {
      if (hasFn(target, method)) {
        await target[method](context);
        return;
      }
    }
  }

  async _disposeTarget(target, context) {
    if (!target) return;

    if (hasFn(target, 'dispose')) {
      await target.dispose(context);
      return;
    }

    if (hasFn(target, 'destroy')) {
      await target.destroy(context);
      return;
    }

    if (hasFn(target, 'close')) {
      await target.close(context);
    }
  }

  async _runChecks(phase, registry, context) {
    const startedAt = now();
    const checks = [];

    await this._runHooks(phase, 'before', context);

    for (const descriptor of registry.values()) {
      const checkStartedAt = now();

      try {
        const value = await this._withTimeout(
          descriptor.check(this._createContext(context, phase)),
          descriptor.timeoutMs,
          `${phase}:${descriptor.name}`,
        );

        const normalized = this._normalizeCheckResult(value);

        checks.push({
          name: descriptor.name,
          ok: normalized.ok,
          status: normalized.status,
          message: normalized.message,
          critical: descriptor.critical,
          durationMs: now() - checkStartedAt,
          details: normalized.details,
        });
      } catch (error) {
        checks.push({
          name: descriptor.name,
          ok: false,
          status: 'failed',
          message: error.message,
          critical: descriptor.critical,
          durationMs: now() - checkStartedAt,
          error: this._serializeError(error),
        });

        this._recordFailure(error);
      }
    }

    const failedCritical = checks.some(check => !check.ok && check.critical);
    const result = {
      ok: !failedCritical,
      phase,
      state: this.state,
      timestamp: wallClock(),
      durationMs: now() - startedAt,
      checks,
    };

    await this._runHooks(phase, 'after', { ...context, result });
    this._recordPhase(phase, result.durationMs, result.ok);

    return result;
  }

  _normalizeCheckResult(value) {
    if (value === true || value === undefined) {
      return { ok: true, status: 'ok', message: 'OK', details: null };
    }

    if (value === false) {
      return { ok: false, status: 'failed', message: 'Check returned false.', details: null };
    }

    if (typeof value === 'object') {
      return {
        ok: value.ok !== false && value.status !== 'failed',
        status: value.status || (value.ok === false ? 'failed' : 'ok'),
        message: value.message || 'OK',
        details: value.details || null,
      };
    }

    return {
      ok: true,
      status: 'ok',
      message: String(value),
      details: null,
    };
  }

  async _setState(nextState, context = {}) {
    const previousState = this.state;
    const duration = now() - this._stateEnteredAt;

    this.metricsSnapshot.stateDurationsMs[previousState] =
      (this.metricsSnapshot.stateDurationsMs[previousState] || 0) + duration;

    this.previousState = previousState;
    this.state = nextState;
    this._stateEnteredAt = now();
    this.metricsSnapshot.transitions += 1;
    this.metricsSnapshot.updatedAt = wallClock();

    const payload = {
      id: this.id,
      previousState,
      state: nextState,
      timestamp: wallClock(),
      context,
    };

    this._log('info', `Runtime lifecycle state changed: ${previousState} -> ${nextState}`, payload);
    this._emit(RuntimeLifecycleEvent.STATE_CHANGED, payload);
    this._emitAudit('state.changed', payload);
    this._recordMetric('runtime.lifecycle.state.transition', 1, payload);
  }

  _assertTransitionAllowed(allowed) {
    this._assertNotDisposed();

    if (!allowed.includes(this.state)) {
      throw new RuntimeLifecycleError(
        `Invalid lifecycle transition from state "${this.state}".`,
        { state: this.state, allowed },
      );
    }
  }

  _assertNotDisposed() {
    if (this._disposed || this.state === RuntimeLifecycleState.DISPOSED) {
      throw new RuntimeLifecycleError('Runtime lifecycle has been disposed.');
    }
  }

  _createContext(context = {}, phase = null, serviceDescriptor = null) {
    return Object.freeze({
      ...context,
      lifecycle: this,
      lifecycleId: this.id,
      phase,
      state: this.state,
      service: serviceDescriptor ? serviceDescriptor.name : null,
      engine: this.engine,
      container: this.container,
      scope: this.scope,
      persistence: this.persistence,
      logger: this.logger,
      events: this.events,
      metrics: this.metrics,
      monitoring: this.monitoring,
      audit: this.audit,
      timestamp: wallClock(),
    });
  }

  async _withTimeout(operation, timeoutMs, label) {
    if (!isPromiseLike(operation)) {
      return operation;
    }

    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      return operation;
    }

    let timer;

    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new RuntimeLifecycleError(`Lifecycle operation timed out: ${label}`, {
          label,
          timeoutMs,
        }));
      }, timeoutMs);
    });

    try {
      return await Promise.race([operation, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  _bindContainerServices() {
    if (!this.container) return;

    const candidates = [
      ['logger', value => { this.logger = value || this.logger; }],
      ['events', value => { this.events = value || this.events; }],
      ['eventBus', value => { this.events = value || this.events; }],
      ['metrics', value => { this.metrics = value || this.metrics; }],
      ['monitoring', value => { this.monitoring = value || this.monitoring; }],
      ['audit', value => { this.audit = value || this.audit; }],
      ['persistence', value => { this.persistence = value || this.persistence; }],
      ['serviceDiscovery', value => { this.serviceDiscovery = value || this.serviceDiscovery; }],
    ];

    for (const [name, assign] of candidates) {
      try {
        if (hasFn(this.container, 'has') && !this.container.has(name)) continue;

        if (hasFn(this.container, 'resolve')) {
          assign(this.container.resolve(name));
        } else if (hasFn(this.container, 'get')) {
          assign(this.container.get(name));
        }
      } catch {
        // Optional integration: ignored safely.
      }
    }
  }

  _bindScopeDisposal() {
    if (!this.scope || !this.options.enableAutoDispose) return;

    if (hasFn(this.scope, 'onDispose')) {
      this.scope.onDispose(() => this.dispose({ reason: 'scope_disposed' }));
      return;
    }

    if (hasFn(this.scope, 'on')) {
      this.scope.on('dispose', () => this.dispose({ reason: 'scope_disposed' }));
    }
  }

  _recordPhase(phase, durationMs, ok) {
    const current = this.metricsSnapshot.phases[phase] || {
      count: 0,
      failures: 0,
      totalDurationMs: 0,
      lastDurationMs: 0,
      lastRunAt: null,
    };

    current.count += 1;
    current.failures += ok ? 0 : 1;
    current.totalDurationMs += durationMs;
    current.lastDurationMs = durationMs;
    current.lastRunAt = wallClock();

    this.metricsSnapshot.phases[phase] = current;
    this.metricsSnapshot.updatedAt = wallClock();

    this._recordMetric(`runtime.lifecycle.phase.${phase}.duration`, durationMs, { phase, ok });
    this._recordMetric(`runtime.lifecycle.phase.${phase}.${ok ? 'success' : 'failure'}`, 1, { phase });
  }

  _recordFailure(error) {
    this.metricsSnapshot.failures += 1;
    this.metricsSnapshot.lastError = this._serializeError(error);
    this.metricsSnapshot.updatedAt = wallClock();

    this._recordMetric('runtime.lifecycle.failure', 1, {
      error: this.metricsSnapshot.lastError,
    });

    this._emitAudit('failure', {
      error: this.metricsSnapshot.lastError,
    });
  }

  _recordMetric(name, value, tags = {}) {
    if (!this.options.enableMetrics || !this.metrics) return;

    try {
      if (hasFn(this.metrics, 'increment') && value === 1) {
        this.metrics.increment(name, tags);
        return;
      }

      if (hasFn(this.metrics, 'record')) {
        this.metrics.record(name, value, tags);
        return;
      }

      if (hasFn(this.metrics, 'observe')) {
        this.metrics.observe(name, value, tags);
      }
    } catch (error) {
      this._log('warn', `Lifecycle metric failed: ${name}`, error);
    }
  }

  _emit(eventName, payload = {}) {
    if (!this.events) return;

    try {
      if (hasFn(this.events, 'emit')) {
        this.events.emit(eventName, payload);
        return;
      }

      if (hasFn(this.events, 'publish')) {
        this.events.publish(eventName, payload);
        return;
      }

      if (hasFn(this.events, 'dispatch')) {
        this.events.dispatch(eventName, payload);
      }
    } catch (error) {
      this._log('warn', `Lifecycle event emission failed: ${eventName}`, error);
    }
  }

  _emitAudit(action, payload = {}) {
    if (!this.options.enableAudit || !this.audit) return;

    try {
      const entry = {
        component: 'EnterpriseRuntimeLifecycle',
        lifecycleId: this.id,
        action,
        state: this.state,
        timestamp: wallClock(),
        payload,
      };

      if (hasFn(this.audit, 'record')) {
        this.audit.record(entry);
        return;
      }

      if (hasFn(this.audit, 'log')) {
        this.audit.log(entry);
        return;
      }

      if (hasFn(this.audit, 'write')) {
        this.audit.write(entry);
      }
    } catch (error) {
      this._log('warn', `Lifecycle audit failed: ${action}`, error);
    }
  }

  _log(level, message, meta = {}) {
    const logger = this.logger || console;
    const fn = hasFn(logger, level) ? logger[level].bind(logger) : console.log.bind(console);

    try {
      fn(message, meta);
    } catch {
      // Logging must never break lifecycle execution.
    }
  }

  _serializeError(error) {
    if (!error) return null;

    return {
      name: error.name || 'Error',
      message: error.message || String(error),
      stack: error.stack || null,
      details: error.details || null,
      timestamp: wallClock(),
    };
  }
}

export function createEnterpriseRuntimeLifecycle(options = {}) {
  return new EnterpriseRuntimeLifecycle(options);
}

export default EnterpriseRuntimeLifecycle;