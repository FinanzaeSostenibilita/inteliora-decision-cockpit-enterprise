/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Runtime Bootstrap Engine
 *
 * File:
 * src/components/enterprise/designer/engine/runtime/EnterpriseRuntimeBootstrap.js
 */

'use strict';

/**
 * @typedef {'idle'|'preparing'|'validating'|'resolving'|'bootstrapping'|'verifying'|'ready'|'failed'|'rolling_back'|'rolled_back'|'disposed'} BootstrapState
 */

/**
 * @typedef {'system'|'configuration'|'security'|'container'|'service'|'plugin'|'extension'|'validation'|'readiness'|'custom'} BootstrapTaskType
 */

/**
 * @typedef {'pending'|'running'|'completed'|'failed'|'skipped'|'rolled_back'} BootstrapTaskStatus
 */

const BOOTSTRAP_STATES = Object.freeze({
  IDLE: 'idle',
  PREPARING: 'preparing',
  VALIDATING: 'validating',
  RESOLVING: 'resolving',
  BOOTSTRAPPING: 'bootstrapping',
  VERIFYING: 'verifying',
  READY: 'ready',
  FAILED: 'failed',
  ROLLING_BACK: 'rolling_back',
  ROLLED_BACK: 'rolled_back',
  DISPOSED: 'disposed',
});

const BOOTSTRAP_TASK_STATUS = Object.freeze({
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  ROLLED_BACK: 'rolled_back',
});

const BOOTSTRAP_TASK_TYPES = Object.freeze({
  SYSTEM: 'system',
  CONFIGURATION: 'configuration',
  SECURITY: 'security',
  CONTAINER: 'container',
  SERVICE: 'service',
  PLUGIN: 'plugin',
  EXTENSION: 'extension',
  VALIDATION: 'validation',
  READINESS: 'readiness',
  CUSTOM: 'custom',
});

const BOOTSTRAP_HOOKS = Object.freeze({
  BEFORE_PREPARE: 'beforePrepare',
  AFTER_PREPARE: 'afterPrepare',
  BEFORE_VALIDATE: 'beforeValidate',
  AFTER_VALIDATE: 'afterValidate',
  BEFORE_RESOLVE: 'beforeResolve',
  AFTER_RESOLVE: 'afterResolve',
  BEFORE_BOOTSTRAP: 'beforeBootstrap',
  AFTER_BOOTSTRAP: 'afterBootstrap',
  BEFORE_VERIFY: 'beforeVerify',
  AFTER_VERIFY: 'afterVerify',
  BEFORE_ROLLBACK: 'beforeRollback',
  AFTER_ROLLBACK: 'afterRollback',
  ON_FAILURE: 'onFailure',
  ON_READY: 'onReady',
  ON_DISPOSE: 'onDispose',
});

const DEFAULT_BOOTSTRAP_OPTIONS = Object.freeze({
  timeout: 30000,
  taskTimeout: 10000,
  retries: 1,
  retryDelay: 150,
  parallel: true,
  maxConcurrency: 6,
  failFast: true,
  rollbackOnFailure: true,
  verifyReadiness: true,
  enableAudit: true,
  enableMetrics: true,
  enableDiagnostics: true,
  enableMonitoring: true,
  enableSecurity: true,
  strictDependencies: true,
  lazyInitialization: true,
});

class EnterpriseRuntimeBootstrapError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterpriseRuntimeBootstrapError';
    this.code = details.code || 'BOOTSTRAP_ERROR';
    this.details = details;
    this.timestamp = Date.now();
  }
}

class EnterpriseRuntimeBootstrapTimeoutError extends EnterpriseRuntimeBootstrapError {
  constructor(message, details = {}) {
    super(message, { ...details, code: 'BOOTSTRAP_TIMEOUT' });
    this.name = 'EnterpriseRuntimeBootstrapTimeoutError';
  }
}

class EnterpriseRuntimeBootstrapDependencyError extends EnterpriseRuntimeBootstrapError {
  constructor(message, details = {}) {
    super(message, { ...details, code: 'BOOTSTRAP_DEPENDENCY_ERROR' });
    this.name = 'EnterpriseRuntimeBootstrapDependencyError';
  }
}

class EnterpriseBootstrapContext {
  constructor({
    runtime = null,
    container = null,
    configuration = null,
    security = null,
    registry = null,
    serviceDiscovery = null,
    lifecycle = null,
    scheduler = null,
    monitor = null,
    metrics = null,
    diagnostics = null,
    events = null,
    logger = null,
    audit = null,
    options = {},
    metadata = {},
  } = {}) {
    this.id = EnterpriseBootstrapContext.createId();
    this.createdAt = Date.now();
    this.runtime = runtime;
    this.container = container;
    this.configuration = configuration;
    this.security = security;
    this.registry = registry;
    this.serviceDiscovery = serviceDiscovery;
    this.lifecycle = lifecycle;
    this.scheduler = scheduler;
    this.monitor = monitor;
    this.metrics = metrics;
    this.diagnostics = diagnostics;
    this.events = events;
    this.logger = logger;
    this.audit = audit;
    this.options = { ...DEFAULT_BOOTSTRAP_OPTIONS, ...options };
    this.metadata = { ...metadata };
    this.state = BOOTSTRAP_STATES.IDLE;
    this.values = new Map();
    this.results = new Map();
    this.failures = [];
    this.completedTasks = [];
    this.rollbackStack = [];
    this.startedAt = null;
    this.completedAt = null;
  }

  static createId() {
    return `bootstrap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  set(key, value) {
    this.values.set(key, value);
    return this;
  }

  get(key, fallback = undefined) {
    return this.values.has(key) ? this.values.get(key) : fallback;
  }

  has(key) {
    return this.values.has(key);
  }

  recordResult(taskId, result) {
    this.results.set(taskId, {
      taskId,
      result,
      timestamp: Date.now(),
    });
  }

  getResult(taskId) {
    return this.results.get(taskId);
  }

  addFailure(error, task = null) {
    this.failures.push({
      taskId: task?.id || null,
      taskName: task?.name || null,
      error,
      timestamp: Date.now(),
    });
  }

  addRollback(task) {
    if (task && typeof task.rollback === 'function') {
      this.rollbackStack.push(task);
    }
  }

  toJSON() {
    return {
      id: this.id,
      state: this.state,
      createdAt: this.createdAt,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      metadata: this.metadata,
      failures: this.failures.map((failure) => ({
        taskId: failure.taskId,
        taskName: failure.taskName,
        message: failure.error?.message || String(failure.error),
        code: failure.error?.code,
        timestamp: failure.timestamp,
      })),
      completedTasks: [...this.completedTasks],
      resultCount: this.results.size,
    };
  }
}

class EnterpriseBootstrapTask {
  constructor({
    id,
    name,
    type = BOOTSTRAP_TASK_TYPES.CUSTOM,
    phase = 'default',
    order = 1000,
    dependencies = [],
    optional = false,
    parallel = true,
    lazy = false,
    timeout = null,
    retries = null,
    retryDelay = null,
    enabled = true,
    metadata = {},
    run,
    rollback = null,
    validate = null,
    readiness = null,
  }) {
    if (!id || typeof id !== 'string') {
      throw new EnterpriseRuntimeBootstrapError('Bootstrap task requires a valid string id.', {
        code: 'INVALID_TASK_ID',
      });
    }

    if (typeof run !== 'function') {
      throw new EnterpriseRuntimeBootstrapError(`Bootstrap task "${id}" requires a run function.`, {
        code: 'INVALID_TASK_HANDLER',
        taskId: id,
      });
    }

    this.id = id;
    this.name = name || id;
    this.type = type;
    this.phase = phase;
    this.order = Number.isFinite(order) ? order : 1000;
    this.dependencies = Array.isArray(dependencies) ? [...new Set(dependencies)] : [];
    this.optional = Boolean(optional);
    this.parallel = Boolean(parallel);
    this.lazy = Boolean(lazy);
    this.timeout = timeout;
    this.retries = retries;
    this.retryDelay = retryDelay;
    this.enabled = enabled !== false;
    this.metadata = { ...metadata };
    this.run = run;
    this.rollback = rollback;
    this.validate = validate;
    this.readiness = readiness;
    this.status = BOOTSTRAP_TASK_STATUS.PENDING;
    this.startedAt = null;
    this.completedAt = null;
    this.error = null;
    this.result = undefined;
  }

  cloneRuntimeState() {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      phase: this.phase,
      order: this.order,
      dependencies: [...this.dependencies],
      optional: this.optional,
      parallel: this.parallel,
      lazy: this.lazy,
      enabled: this.enabled,
      status: this.status,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      duration: this.startedAt && this.completedAt ? this.completedAt - this.startedAt : null,
      error: this.error
        ? {
            message: this.error.message,
            code: this.error.code,
            name: this.error.name,
          }
        : null,
    };
  }
}

class EnterpriseRuntimeBootstrap {
  constructor(dependencies = {}, options = {}) {
    this.dependencies = { ...dependencies };
    this.options = { ...DEFAULT_BOOTSTRAP_OPTIONS, ...options };

    this.state = BOOTSTRAP_STATES.IDLE;
    this.tasks = new Map();
    this.hooks = new Map();
    this.extensions = new Map();
    this.plugins = new Map();
    this.context = null;
    this.executionPlan = [];
    this.disposed = false;
    this.activePromise = null;
    this.abortController = this.createAbortController();

    Object.values(BOOTSTRAP_HOOKS).forEach((hook) => {
      this.hooks.set(hook, []);
    });

    this.registerCoreTasks();
  }

  createAbortController() {
    if (typeof AbortController !== 'undefined') {
      return new AbortController();
    }

    return {
      signal: { aborted: false },
      abort() {
        this.signal.aborted = true;
      },
    };
  }

  registerCoreTasks() {
    this.registerTask({
      id: 'runtime.configuration.load',
      name: 'Runtime Configuration Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.CONFIGURATION,
      phase: 'configuration',
      order: 100,
      parallel: false,
      run: async (context) => {
        const configuration = context.configuration;
        if (!configuration) return { skipped: true, reason: 'configuration_unavailable' };

        if (typeof configuration.bootstrap === 'function') {
          return configuration.bootstrap(context);
        }

        if (typeof configuration.initialize === 'function') {
          return configuration.initialize(context);
        }

        if (typeof configuration.load === 'function') {
          return configuration.load();
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.configuration),
    });

    this.registerTask({
      id: 'runtime.security.initialize',
      name: 'Runtime Security Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.SECURITY,
      phase: 'security',
      order: 200,
      parallel: false,
      dependencies: ['runtime.configuration.load'],
      run: async (context) => {
        if (!context.options.enableSecurity || !context.security) {
          return { skipped: true, reason: 'security_disabled_or_unavailable' };
        }

        if (typeof context.security.bootstrap === 'function') {
          return context.security.bootstrap(context);
        }

        if (typeof context.security.initialize === 'function') {
          return context.security.initialize(context);
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.security),
    });

    this.registerTask({
      id: 'runtime.container.initialize',
      name: 'Runtime Container Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.CONTAINER,
      phase: 'container',
      order: 300,
      parallel: false,
      dependencies: ['runtime.configuration.load', 'runtime.security.initialize'],
      run: async (context) => {
        if (!context.container) return { skipped: true, reason: 'container_unavailable' };

        if (typeof context.container.bootstrap === 'function') {
          return context.container.bootstrap(context);
        }

        if (typeof context.container.initialize === 'function') {
          return context.container.initialize(context);
        }

        return { initialized: true };
      },
      rollback: async (context) => {
        if (context.container && typeof context.container.dispose === 'function') {
          await context.container.dispose();
        }
      },
      readiness: async (context) => this.verifyComponentReadiness(context.container),
    });

    this.registerTask({
      id: 'runtime.registry.initialize',
      name: 'Runtime Registry Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.SERVICE,
      phase: 'services',
      order: 400,
      dependencies: ['runtime.container.initialize'],
      run: async (context) => {
        if (!context.registry) return { skipped: true, reason: 'registry_unavailable' };

        if (typeof context.registry.bootstrap === 'function') {
          return context.registry.bootstrap(context);
        }

        if (typeof context.registry.initialize === 'function') {
          return context.registry.initialize(context);
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.registry),
    });

    this.registerTask({
      id: 'runtime.serviceDiscovery.initialize',
      name: 'Runtime Service Discovery Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.SERVICE,
      phase: 'services',
      order: 450,
      dependencies: ['runtime.registry.initialize'],
      run: async (context) => {
        if (!context.serviceDiscovery) return { skipped: true, reason: 'service_discovery_unavailable' };

        if (typeof context.serviceDiscovery.bootstrap === 'function') {
          return context.serviceDiscovery.bootstrap(context);
        }

        if (typeof context.serviceDiscovery.initialize === 'function') {
          return context.serviceDiscovery.initialize(context);
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.serviceDiscovery),
    });

    this.registerTask({
      id: 'runtime.monitoring.initialize',
      name: 'Runtime Monitoring Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.SYSTEM,
      phase: 'observability',
      order: 500,
      dependencies: ['runtime.container.initialize'],
      parallel: true,
      run: async (context) => {
        if (!context.options.enableMonitoring || !context.monitor) {
          return { skipped: true, reason: 'monitoring_disabled_or_unavailable' };
        }

        if (typeof context.monitor.bootstrap === 'function') {
          return context.monitor.bootstrap(context);
        }

        if (typeof context.monitor.start === 'function') {
          return context.monitor.start();
        }

        if (typeof context.monitor.initialize === 'function') {
          return context.monitor.initialize(context);
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.monitor),
    });

    this.registerTask({
      id: 'runtime.metrics.initialize',
      name: 'Runtime Metrics Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.SYSTEM,
      phase: 'observability',
      order: 510,
      dependencies: ['runtime.container.initialize'],
      parallel: true,
      run: async (context) => {
        if (!context.options.enableMetrics || !context.metrics) {
          return { skipped: true, reason: 'metrics_disabled_or_unavailable' };
        }

        if (typeof context.metrics.bootstrap === 'function') {
          return context.metrics.bootstrap(context);
        }

        if (typeof context.metrics.initialize === 'function') {
          return context.metrics.initialize(context);
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.metrics),
    });

    this.registerTask({
      id: 'runtime.diagnostics.initialize',
      name: 'Runtime Diagnostics Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.SYSTEM,
      phase: 'observability',
      order: 520,
      dependencies: ['runtime.container.initialize'],
      parallel: true,
      run: async (context) => {
        if (!context.options.enableDiagnostics || !context.diagnostics) {
          return { skipped: true, reason: 'diagnostics_disabled_or_unavailable' };
        }

        if (typeof context.diagnostics.bootstrap === 'function') {
          return context.diagnostics.bootstrap(context);
        }

        if (typeof context.diagnostics.initialize === 'function') {
          return context.diagnostics.initialize(context);
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.diagnostics),
    });

    this.registerTask({
      id: 'runtime.lifecycle.initialize',
      name: 'Runtime Lifecycle Bootstrap',
      type: BOOTSTRAP_TASK_TYPES.SYSTEM,
      phase: 'runtime',
      order: 700,
      dependencies: ['runtime.registry.initialize', 'runtime.serviceDiscovery.initialize'],
      run: async (context) => {
        if (!context.lifecycle) return { skipped: true, reason: 'lifecycle_unavailable' };

        if (typeof context.lifecycle.bootstrap === 'function') {
          return context.lifecycle.bootstrap(context);
        }

        if (typeof context.lifecycle.initialize === 'function') {
          return context.lifecycle.initialize(context);
        }

        return { initialized: true };
      },
      readiness: async (context) => this.verifyComponentReadiness(context.lifecycle),
    });

    this.registerTask({
      id: 'runtime.readiness.verify',
      name: 'Runtime Readiness Verification',
      type: BOOTSTRAP_TASK_TYPES.READINESS,
      phase: 'readiness',
      order: 900,
      dependencies: [
        'runtime.configuration.load',
        'runtime.security.initialize',
        'runtime.container.initialize',
        'runtime.registry.initialize',
        'runtime.serviceDiscovery.initialize',
        'runtime.lifecycle.initialize',
      ],
      parallel: false,
      run: async (context) => this.verifyReadiness(context),
    });
  }

  registerTask(taskDefinition) {
    this.assertNotDisposed();

    const task = taskDefinition instanceof EnterpriseBootstrapTask
      ? taskDefinition
      : new EnterpriseBootstrapTask(taskDefinition);

    if (this.tasks.has(task.id)) {
      throw new EnterpriseRuntimeBootstrapError(`Bootstrap task "${task.id}" is already registered.`, {
        code: 'DUPLICATE_TASK',
        taskId: task.id,
      });
    }

    this.tasks.set(task.id, task);
    return this;
  }

  unregisterTask(taskId) {
    this.assertNotDisposed();
    this.tasks.delete(taskId);
    return this;
  }

  registerHook(name, handler, options = {}) {
    this.assertNotDisposed();

    if (!this.hooks.has(name)) {
      this.hooks.set(name, []);
    }

    if (typeof handler !== 'function') {
      throw new EnterpriseRuntimeBootstrapError(`Bootstrap hook "${name}" requires a function handler.`, {
        code: 'INVALID_HOOK_HANDLER',
        hook: name,
      });
    }

    this.hooks.get(name).push({
      handler,
      order: Number.isFinite(options.order) ? options.order : 1000,
      once: Boolean(options.once),
      id: options.id || `${name}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    });

    this.hooks.get(name).sort((a, b) => a.order - b.order);
    return this;
  }

  registerExtension(extension) {
    this.assertNotDisposed();

    if (!extension || !extension.id) {
      throw new EnterpriseRuntimeBootstrapError('Bootstrap extension requires a valid id.', {
        code: 'INVALID_EXTENSION',
      });
    }

    this.extensions.set(extension.id, extension);

    if (Array.isArray(extension.tasks)) {
      extension.tasks.forEach((task) => this.registerTask({
        ...task,
        type: task.type || BOOTSTRAP_TASK_TYPES.EXTENSION,
        metadata: {
          ...(task.metadata || {}),
          extensionId: extension.id,
        },
      }));
    }

    if (extension.hooks && typeof extension.hooks === 'object') {
      Object.entries(extension.hooks).forEach(([hookName, handler]) => {
        if (Array.isArray(handler)) {
          handler.forEach((hookHandler) => this.registerHook(hookName, hookHandler, { id: `${extension.id}.${hookName}` }));
        } else {
          this.registerHook(hookName, handler, { id: `${extension.id}.${hookName}` });
        }
      });
    }

    return this;
  }

  registerPlugin(plugin) {
    this.assertNotDisposed();

    if (!plugin || !plugin.id) {
      throw new EnterpriseRuntimeBootstrapError('Bootstrap plugin requires a valid id.', {
        code: 'INVALID_PLUGIN',
      });
    }

    this.plugins.set(plugin.id, plugin);

    this.registerTask({
      id: `plugin.${plugin.id}.bootstrap`,
      name: plugin.name || `Plugin ${plugin.id} Bootstrap`,
      type: BOOTSTRAP_TASK_TYPES.PLUGIN,
      phase: plugin.phase || 'plugins',
      order: Number.isFinite(plugin.order) ? plugin.order : 800,
      dependencies: Array.isArray(plugin.dependencies)
        ? plugin.dependencies
        : ['runtime.container.initialize', 'runtime.registry.initialize'],
      optional: Boolean(plugin.optional),
      parallel: plugin.parallel !== false,
      lazy: Boolean(plugin.lazy),
      timeout: plugin.timeout,
      retries: plugin.retries,
      run: async (context) => {
        if (typeof plugin.bootstrap === 'function') {
          return plugin.bootstrap(context);
        }

        if (typeof plugin.initialize === 'function') {
          return plugin.initialize(context);
        }

        return { initialized: true };
      },
      rollback: typeof plugin.rollback === 'function'
        ? async (context) => plugin.rollback(context)
        : null,
      readiness: typeof plugin.readiness === 'function'
        ? async (context) => plugin.readiness(context)
        : null,
      metadata: {
        pluginId: plugin.id,
      },
    });

    return this;
  }

  async bootstrap(overrides = {}) {
    this.assertNotDisposed();

    if (this.activePromise) {
      return this.activePromise;
    }

    this.activePromise = this.performBootstrap(overrides).finally(() => {
      this.activePromise = null;
    });

    return this.activePromise;
  }

  async performBootstrap(overrides = {}) {
    const context = this.createContext(overrides);
    this.context = context;
    context.startedAt = Date.now();

    const bootstrapTimer = this.startTimer('runtime.bootstrap.duration');

    try {
      this.transitionTo(BOOTSTRAP_STATES.PREPARING, context);
      await this.executeHook(BOOTSTRAP_HOOKS.BEFORE_PREPARE, context);
      await this.prepare(context);
      await this.executeHook(BOOTSTRAP_HOOKS.AFTER_PREPARE, context);

      this.transitionTo(BOOTSTRAP_STATES.VALIDATING, context);
      await this.executeHook(BOOTSTRAP_HOOKS.BEFORE_VALIDATE, context);
      await this.validate(context);
      await this.executeHook(BOOTSTRAP_HOOKS.AFTER_VALIDATE, context);

      this.transitionTo(BOOTSTRAP_STATES.RESOLVING, context);
      await this.executeHook(BOOTSTRAP_HOOKS.BEFORE_RESOLVE, context);
      this.executionPlan = this.resolveExecutionPlan(context);
      await this.executeHook(BOOTSTRAP_HOOKS.AFTER_RESOLVE, context);

      this.transitionTo(BOOTSTRAP_STATES.BOOTSTRAPPING, context);
      await this.executeHook(BOOTSTRAP_HOOKS.BEFORE_BOOTSTRAP, context);
      await this.withTimeout(
        this.executePlan(context),
        context.options.timeout,
        'Runtime bootstrap exceeded global timeout.',
        { contextId: context.id },
      );
      await this.executeHook(BOOTSTRAP_HOOKS.AFTER_BOOTSTRAP, context);

      this.transitionTo(BOOTSTRAP_STATES.VERIFYING, context);
      await this.executeHook(BOOTSTRAP_HOOKS.BEFORE_VERIFY, context);
      if (context.options.verifyReadiness) {
        await this.verifyReadiness(context);
      }
      await this.executeHook(BOOTSTRAP_HOOKS.AFTER_VERIFY, context);

      this.transitionTo(BOOTSTRAP_STATES.READY, context);
      context.completedAt = Date.now();
      this.stopTimer(bootstrapTimer, 'success');
      this.recordMetric('runtime.bootstrap.success', 1);
      this.audit('runtime.bootstrap.ready', context.toJSON());
      await this.executeHook(BOOTSTRAP_HOOKS.ON_READY, context);

      return {
        ready: true,
        state: this.state,
        context: context.toJSON(),
        tasks: this.getTaskStates(),
        duration: context.completedAt - context.startedAt,
      };
    } catch (error) {
      context.addFailure(error);
      this.transitionTo(BOOTSTRAP_STATES.FAILED, context);
      this.stopTimer(bootstrapTimer, 'failure');
      this.recordMetric('runtime.bootstrap.failure', 1);
      this.reportDiagnostic(error, context);
      this.audit('runtime.bootstrap.failed', {
        context: context.toJSON(),
        error: this.serializeError(error),
      });

      await this.executeHook(BOOTSTRAP_HOOKS.ON_FAILURE, context, error);

      if (context.options.rollbackOnFailure) {
        await this.rollback(context, error);
      }

      throw error;
    }
  }

  createContext(overrides = {}) {
    return new EnterpriseBootstrapContext({
      ...this.dependencies,
      ...overrides.dependencies,
      options: {
        ...this.options,
        ...(overrides.options || {}),
      },
      metadata: {
        ...(this.options.metadata || {}),
        ...(overrides.metadata || {}),
      },
    });
  }

  async prepare(context) {
    this.log('info', 'Preparing runtime bootstrap.', { contextId: context.id });

    this.abortController = this.createAbortController();
    context.set('abortSignal', this.abortController.signal);

    for (const extension of this.extensions.values()) {
      if (typeof extension.prepare === 'function') {
        await extension.prepare(context);
      }
    }

    for (const plugin of this.plugins.values()) {
      if (typeof plugin.prepare === 'function') {
        await plugin.prepare(context);
      }
    }
  }

  async validate(context) {
    const ids = new Set();

    for (const task of this.tasks.values()) {
      if (ids.has(task.id)) {
        throw new EnterpriseRuntimeBootstrapError(`Duplicate bootstrap task id "${task.id}".`, {
          code: 'DUPLICATE_TASK',
          taskId: task.id,
        });
      }

      ids.add(task.id);

      if (typeof task.validate === 'function') {
        const validation = await task.validate(context, task);

        if (validation === false) {
          throw new EnterpriseRuntimeBootstrapError(`Bootstrap task "${task.id}" failed validation.`, {
            code: 'TASK_VALIDATION_FAILED',
            taskId: task.id,
          });
        }
      }
    }

    for (const task of this.tasks.values()) {
      for (const dependency of task.dependencies) {
        if (!this.tasks.has(dependency) && context.options.strictDependencies && !task.optional) {
          throw new EnterpriseRuntimeBootstrapDependencyError(
            `Bootstrap task "${task.id}" depends on missing task "${dependency}".`,
            { taskId: task.id, dependency },
          );
        }
      }
    }
  }

  resolveExecutionPlan(context) {
    const enabledTasks = [...this.tasks.values()].filter((task) => {
      if (!task.enabled) return false;
      if (task.lazy && context.options.lazyInitialization) return false;
      return true;
    });

    const taskMap = new Map(enabledTasks.map((task) => [task.id, task]));
    const indegree = new Map();
    const dependents = new Map();

    enabledTasks.forEach((task) => {
      indegree.set(task.id, 0);
      dependents.set(task.id, []);
    });

    enabledTasks.forEach((task) => {
      task.dependencies.forEach((dependency) => {
        if (!taskMap.has(dependency)) return;
        indegree.set(task.id, indegree.get(task.id) + 1);
        dependents.get(dependency).push(task.id);
      });
    });

    const queue = enabledTasks
      .filter((task) => indegree.get(task.id) === 0)
      .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

    const plan = [];

    while (queue.length > 0) {
      const level = [];
      const minOrder = queue[0].order;

      for (let i = queue.length - 1; i >= 0; i -= 1) {
        if (queue[i].order === minOrder) {
          level.unshift(queue.splice(i, 1)[0]);
        }
      }

      level.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
      plan.push(level);

      level.forEach((task) => {
        dependents.get(task.id).forEach((dependentId) => {
          indegree.set(dependentId, indegree.get(dependentId) - 1);
          if (indegree.get(dependentId) === 0) {
            queue.push(taskMap.get(dependentId));
          }
        });
      });

      queue.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    }

    const plannedCount = plan.reduce((count, level) => count + level.length, 0);

    if (plannedCount !== enabledTasks.length) {
      const unresolved = enabledTasks
        .filter((task) => !plan.some((level) => level.some((planned) => planned.id === task.id)))
        .map((task) => task.id);

      throw new EnterpriseRuntimeBootstrapDependencyError('Circular bootstrap dependency detected.', {
        unresolved,
      });
    }

    return plan;
  }

  async executePlan(context) {
    for (const level of this.executionPlan) {
      this.throwIfAborted();

      const serialTasks = level.filter((task) => !task.parallel || !context.options.parallel);
      const parallelTasks = level.filter((task) => task.parallel && context.options.parallel);

      for (const task of serialTasks) {
        await this.executeTask(task, context);
      }

      if (parallelTasks.length > 0) {
        await this.executeConcurrent(parallelTasks, context, context.options.maxConcurrency);
      }
    }
  }

  async executeConcurrent(tasks, context, maxConcurrency) {
    const queue = [...tasks];
    const workers = Array.from({ length: Math.max(1, Math.min(maxConcurrency, queue.length)) }, async () => {
      while (queue.length > 0) {
        this.throwIfAborted();
        const task = queue.shift();
        await this.executeTask(task, context);
      }
    });

    await Promise.all(workers);
  }

  async executeTask(task, context) {
    if (!this.areDependenciesCompleted(task)) {
      if (task.optional) {
        task.status = BOOTSTRAP_TASK_STATUS.SKIPPED;
        return;
      }

      throw new EnterpriseRuntimeBootstrapDependencyError(
        `Bootstrap task "${task.id}" has incomplete dependencies.`,
        { taskId: task.id, dependencies: task.dependencies },
      );
    }

    const attempts = Number.isFinite(task.retries) ? task.retries + 1 : context.options.retries + 1;
    const retryDelay = Number.isFinite(task.retryDelay) ? task.retryDelay : context.options.retryDelay;
    const timeout = Number.isFinite(task.timeout) ? task.timeout : context.options.taskTimeout;

    let lastError = null;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      this.throwIfAborted();

      task.status = BOOTSTRAP_TASK_STATUS.RUNNING;
      task.startedAt = Date.now();
      task.error = null;

      const timer = this.startTimer(`runtime.bootstrap.task.${task.id}.duration`);

      try {
        this.log('debug', `Executing bootstrap task "${task.id}".`, {
          taskId: task.id,
          attempt,
          attempts,
        });

        const result = await this.withTimeout(
          Promise.resolve(task.run(context, task)),
          timeout,
          `Bootstrap task "${task.id}" exceeded timeout.`,
          { taskId: task.id, timeout },
        );

        task.result = result;
        task.status = BOOTSTRAP_TASK_STATUS.COMPLETED;
        task.completedAt = Date.now();

        context.recordResult(task.id, result);
        context.completedTasks.push(task.id);
        context.addRollback(task);

        this.stopTimer(timer, 'success');
        this.recordMetric('runtime.bootstrap.task.success', 1, { taskId: task.id, type: task.type });
        this.audit('runtime.bootstrap.task.completed', task.cloneRuntimeState());

        return result;
      } catch (error) {
        lastError = error;
        task.error = error;
        task.status = BOOTSTRAP_TASK_STATUS.FAILED;
        task.completedAt = Date.now();

        this.stopTimer(timer, 'failure');
        this.recordMetric('runtime.bootstrap.task.failure', 1, { taskId: task.id, type: task.type });
        this.reportDiagnostic(error, context, task);

        if (attempt < attempts) {
          await this.delay(retryDelay * attempt);
          continue;
        }

        context.addFailure(error, task);
        this.audit('runtime.bootstrap.task.failed', {
          task: task.cloneRuntimeState(),
          error: this.serializeError(error),
        });

        if (task.optional && !context.options.failFast) {
          task.status = BOOTSTRAP_TASK_STATUS.SKIPPED;
          return { skipped: true, error: this.serializeError(error) };
        }

        throw error;
      }
    }

    throw lastError;
  }

  areDependenciesCompleted(task) {
    return task.dependencies.every((dependencyId) => {
      const dependency = this.tasks.get(dependencyId);
      return !dependency || dependency.status === BOOTSTRAP_TASK_STATUS.COMPLETED || dependency.status === BOOTSTRAP_TASK_STATUS.SKIPPED;
    });
  }

  async rollback(context, cause) {
    this.transitionTo(BOOTSTRAP_STATES.ROLLING_BACK, context);
    await this.executeHook(BOOTSTRAP_HOOKS.BEFORE_ROLLBACK, context, cause);

    const rollbackErrors = [];

    while (context.rollbackStack.length > 0) {
      const task = context.rollbackStack.pop();

      try {
        if (typeof task.rollback === 'function') {
          await Promise.resolve(task.rollback(context, cause, task));
          task.status = BOOTSTRAP_TASK_STATUS.ROLLED_BACK;
          this.audit('runtime.bootstrap.task.rolled_back', task.cloneRuntimeState());
        }
      } catch (rollbackError) {
        rollbackErrors.push({
          taskId: task.id,
          error: rollbackError,
        });

        this.reportDiagnostic(rollbackError, context, task);
      }
    }

    this.transitionTo(BOOTSTRAP_STATES.ROLLED_BACK, context);
    await this.executeHook(BOOTSTRAP_HOOKS.AFTER_ROLLBACK, context, cause);

    if (rollbackErrors.length > 0) {
      this.log('error', 'Bootstrap rollback completed with errors.', {
        errors: rollbackErrors.map((entry) => ({
          taskId: entry.taskId,
          error: this.serializeError(entry.error),
        })),
      });
    }
  }

  async verifyReadiness(context) {
    const readiness = {
      ready: true,
      checks: [],
      timestamp: Date.now(),
    };

    for (const task of this.tasks.values()) {
      if (!task.enabled || task.status === BOOTSTRAP_TASK_STATUS.SKIPPED) continue;

      if (typeof task.readiness === 'function') {
        try {
          const result = await Promise.resolve(task.readiness(context, task));
          const ready = result !== false && result?.ready !== false;

          readiness.checks.push({
            taskId: task.id,
            ready,
            result,
          });

          if (!ready) readiness.ready = false;
        } catch (error) {
          readiness.ready = false;
          readiness.checks.push({
            taskId: task.id,
            ready: false,
            error: this.serializeError(error),
          });
        }
      }
    }

    context.set('readiness', readiness);

    if (!readiness.ready) {
      throw new EnterpriseRuntimeBootstrapError('Runtime readiness verification failed.', {
        code: 'READINESS_FAILED',
        readiness,
      });
    }

    return readiness;
  }

  async verifyComponentReadiness(component) {
    if (!component) return { ready: true, skipped: true };

    if (typeof component.isReady === 'function') {
      return { ready: await Promise.resolve(component.isReady()) };
    }

    if (typeof component.getHealth === 'function') {
      const health = await Promise.resolve(component.getHealth());
      return {
        ready: health?.ready !== false && health?.status !== 'failed' && health?.status !== 'unhealthy',
        health,
      };
    }

    if (typeof component.health === 'function') {
      const health = await Promise.resolve(component.health());
      return {
        ready: health?.ready !== false && health?.status !== 'failed' && health?.status !== 'unhealthy',
        health,
      };
    }

    return { ready: true };
  }

  async executeHook(name, context, payload = null) {
    const hooks = this.hooks.get(name) || [];
    const executedOnce = [];

    for (const hook of hooks) {
      try {
        await Promise.resolve(hook.handler(context, payload));
        if (hook.once) executedOnce.push(hook.id);
      } catch (error) {
        this.reportDiagnostic(error, context);
        throw new EnterpriseRuntimeBootstrapError(`Bootstrap hook "${name}" failed.`, {
          code: 'HOOK_FAILED',
          hook: name,
          cause: this.serializeError(error),
        });
      }
    }

    if (executedOnce.length > 0) {
      this.hooks.set(
        name,
        hooks.filter((hook) => !executedOnce.includes(hook.id)),
      );
    }
  }

  transitionTo(nextState, context = this.context) {
    const previousState = this.state;
    this.state = nextState;

    if (context) {
      context.state = nextState;
    }

    this.emit('runtime.bootstrap.state.changed', {
      previousState,
      nextState,
      contextId: context?.id || null,
      timestamp: Date.now(),
    });

    this.log('debug', `Bootstrap state changed: ${previousState} -> ${nextState}.`);
  }

  async initializeLazyTask(taskId, overrides = {}) {
    this.assertNotDisposed();

    const task = this.tasks.get(taskId);

    if (!task) {
      throw new EnterpriseRuntimeBootstrapError(`Lazy bootstrap task "${taskId}" not found.`, {
        code: 'TASK_NOT_FOUND',
        taskId,
      });
    }

    if (task.status === BOOTSTRAP_TASK_STATUS.COMPLETED) {
      return task.result;
    }

    const context = this.context || this.createContext(overrides);
    await this.executeTask(task, context);
    return task.result;
  }

  withTimeout(promise, timeout, message, details = {}) {
    if (!Number.isFinite(timeout) || timeout <= 0) {
      return promise;
    }

    let timeoutId = null;

    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new EnterpriseRuntimeBootstrapTimeoutError(message, details));
      }, timeout);
    });

    return Promise.race([promise, timeoutPromise]).finally(() => {
      if (timeoutId) clearTimeout(timeoutId);
    });
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
  }

  throwIfAborted() {
    if (this.abortController?.signal?.aborted) {
      throw new EnterpriseRuntimeBootstrapError('Runtime bootstrap aborted.', {
        code: 'BOOTSTRAP_ABORTED',
      });
    }
  }

  abort(reason = 'manual_abort') {
    if (this.abortController && typeof this.abortController.abort === 'function') {
      this.abortController.abort(reason);
    }

    this.audit('runtime.bootstrap.aborted', { reason });
    return this;
  }

  dispose() {
    if (this.disposed) return;

    if (this.context) {
      this.executeHook(BOOTSTRAP_HOOKS.ON_DISPOSE, this.context).catch((error) => {
        this.reportDiagnostic(error, this.context);
      });
    }

    this.abort('dispose');
    this.tasks.clear();
    this.hooks.clear();
    this.extensions.clear();
    this.plugins.clear();
    this.executionPlan = [];
    this.context = null;
    this.state = BOOTSTRAP_STATES.DISPOSED;
    this.disposed = true;
  }

  getTaskStates() {
    return [...this.tasks.values()].map((task) => task.cloneRuntimeState());
  }

  getExecutionPlan() {
    return this.executionPlan.map((level) => level.map((task) => task.id));
  }

  getState() {
    return {
      state: this.state,
      disposed: this.disposed,
      context: this.context ? this.context.toJSON() : null,
      tasks: this.getTaskStates(),
      executionPlan: this.getExecutionPlan(),
      extensions: [...this.extensions.keys()],
      plugins: [...this.plugins.keys()],
    };
  }

  assertNotDisposed() {
    if (this.disposed) {
      throw new EnterpriseRuntimeBootstrapError('Runtime bootstrap engine has been disposed.', {
        code: 'BOOTSTRAP_DISPOSED',
      });
    }
  }

  log(level, message, metadata = {}) {
    const logger = this.dependencies.logger || this.context?.logger;

    if (logger && typeof logger[level] === 'function') {
      logger[level](message, metadata);
      return;
    }

    if (logger && typeof logger.log === 'function') {
      logger.log(level, message, metadata);
    }
  }

  emit(eventName, payload) {
    const events = this.dependencies.events || this.context?.events;

    if (events && typeof events.emit === 'function') {
      events.emit(eventName, payload);
      return;
    }

    if (events && typeof events.publish === 'function') {
      events.publish(eventName, payload);
    }
  }

  audit(eventName, payload) {
    const audit = this.dependencies.audit || this.context?.audit;

    if (!this.options.enableAudit) return;

    if (audit && typeof audit.record === 'function') {
      audit.record(eventName, payload);
      return;
    }

    if (audit && typeof audit.log === 'function') {
      audit.log(eventName, payload);
    }
  }

  recordMetric(name, value, labels = {}) {
    const metrics = this.dependencies.metrics || this.context?.metrics;

    if (!this.options.enableMetrics || !metrics) return;

    if (typeof metrics.increment === 'function') {
      metrics.increment(name, value, labels);
      return;
    }

    if (typeof metrics.record === 'function') {
      metrics.record(name, value, labels);
    }
  }

  startTimer(name) {
    const metrics = this.dependencies.metrics || this.context?.metrics;

    if (!this.options.enableMetrics || !metrics) {
      return { name, startedAt: Date.now(), external: null };
    }

    if (typeof metrics.startTimer === 'function') {
      return { name, startedAt: Date.now(), external: metrics.startTimer(name) };
    }

    return { name, startedAt: Date.now(), external: null };
  }

  stopTimer(timer, status) {
    const metrics = this.dependencies.metrics || this.context?.metrics;
    const duration = Date.now() - timer.startedAt;

    if (!this.options.enableMetrics || !metrics) return;

    if (timer.external && typeof timer.external.stop === 'function') {
      timer.external.stop({ status });
      return;
    }

    if (typeof metrics.timing === 'function') {
      metrics.timing(timer.name, duration, { status });
      return;
    }

    if (typeof metrics.record === 'function') {
      metrics.record(timer.name, duration, { status });
    }
  }

  reportDiagnostic(error, context, task = null) {
    const diagnostics = this.dependencies.diagnostics || context?.diagnostics;

    if (!this.options.enableDiagnostics || !diagnostics) return;

    const payload = {
      error: this.serializeError(error),
      contextId: context?.id || null,
      taskId: task?.id || null,
      state: this.state,
      timestamp: Date.now(),
    };

    if (typeof diagnostics.captureException === 'function') {
      diagnostics.captureException(error, payload);
      return;
    }

    if (typeof diagnostics.report === 'function') {
      diagnostics.report(payload);
      return;
    }

    if (typeof diagnostics.record === 'function') {
      diagnostics.record('runtime.bootstrap.error', payload);
    }
  }

  serializeError(error) {
    if (!error) return null;

    return {
      name: error.name || 'Error',
      message: error.message || String(error),
      code: error.code,
      stack: error.stack,
      details: error.details,
      timestamp: error.timestamp || Date.now(),
    };
  }
}

function createEnterpriseRuntimeBootstrap(dependencies = {}, options = {}) {
  return new EnterpriseRuntimeBootstrap(dependencies, options);
}

export {
  BOOTSTRAP_HOOKS,
  BOOTSTRAP_STATES,
  BOOTSTRAP_TASK_STATUS,
  BOOTSTRAP_TASK_TYPES,
  DEFAULT_BOOTSTRAP_OPTIONS,
  EnterpriseBootstrapContext,
  EnterpriseBootstrapTask,
  EnterpriseRuntimeBootstrap,
  EnterpriseRuntimeBootstrapDependencyError,
  EnterpriseRuntimeBootstrapError,
  EnterpriseRuntimeBootstrapTimeoutError,
  createEnterpriseRuntimeBootstrap,
};

export default EnterpriseRuntimeBootstrap;