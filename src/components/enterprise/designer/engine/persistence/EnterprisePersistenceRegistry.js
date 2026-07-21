/**
 * EnterprisePersistenceRegistry.js
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise-grade central registry for persistence modules, factories,
 * services, dependencies, lifecycle orchestration, health, metrics,
 * audit, snapshots, import/export, hooks and events.
 */

class EnterprisePersistenceRegistry {
  constructor(options = {}) {
    this.name = "EnterprisePersistenceRegistry";
    this.version = "2.0.0";

    this.options = {
      strictDependencies: true,
      allowOverride: false,
      enableAudit: true,
      enableMetrics: true,
      enableHealthChecks: true,
      enableSnapshots: true,
      enableLazyLoading: true,
      enableHooks: true,
      enableEvents: true,
      maxEventHistory: 1000,
      maxAuditHistory: 1000,
      maxMetricHistory: 1000,
      ...options
    };

    this.modules = new Map();
    this.factories = new Map();
    this.singletons = new Map();
    this.services = new Map();
    this.dependencies = new Map();
    this.reverseDependencies = new Map();
    this.lifecycle = new Map();
    this.health = new Map();
    this.metadata = new Map();

    this.hooks = new Map();
    this.listeners = new Map();

    this.auditLog = [];
    this.metricLog = [];
    this.eventLog = [];

    this.snapshots = [];

    this.locked = false;
    this.operationQueue = Promise.resolve();

    this.createdAt = new Date().toISOString();
    this.updatedAt = this.createdAt;
  }

  async registerModule(name, moduleDefinition = {}, options = {}) {
    return this._enqueue(async () => {
      this._assertName(name);

      if (this.modules.has(name) && !this.options.allowOverride && !options.override) {
        throw new Error(`Module already registered: ${name}`);
      }

      const normalized = this._normalizeModule(name, moduleDefinition, options);

      await this._runHooks("beforeModuleRegister", normalized);

      this.modules.set(name, normalized);
      this.metadata.set(name, normalized.metadata);
      this.dependencies.set(name, new Set(normalized.dependencies));
      this.lifecycle.set(name, {
        status: "registered",
        initialized: false,
        started: false,
        stopped: false,
        registeredAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      this._rebuildReverseDependencies();
      this._validateDependencyGraph();

      this.health.set(name, {
        status: "unknown",
        checkedAt: null,
        message: "Module registered but not yet checked"
      });

      this._metric("module.registered", { name });
      this._audit("MODULE_REGISTERED", { name, dependencies: normalized.dependencies });
      this._emit("module:registered", { name, module: normalized });

      await this._runHooks("afterModuleRegister", normalized);

      this._touch();
      return normalized;
    });
  }

  async unregisterModule(name, options = {}) {
    return this._enqueue(async () => {
      this._assertName(name);

      if (!this.modules.has(name)) {
        return false;
      }

      const dependents = Array.from(this.reverseDependencies.get(name) || []);

      if (dependents.length && !options.force) {
        throw new Error(`Cannot unregister ${name}; required by: ${dependents.join(", ")}`);
      }

      await this._runHooks("beforeModuleUnregister", { name });

      this.modules.delete(name);
      this.factories.delete(name);
      this.singletons.delete(name);
      this.services.delete(name);
      this.dependencies.delete(name);
      this.reverseDependencies.delete(name);
      this.lifecycle.delete(name);
      this.health.delete(name);
      this.metadata.delete(name);

      for (const deps of this.dependencies.values()) {
        deps.delete(name);
      }

      this._rebuildReverseDependencies();

      this._metric("module.unregistered", { name });
      this._audit("MODULE_UNREGISTERED", { name });
      this._emit("module:unregistered", { name });

      await this._runHooks("afterModuleUnregister", { name });

      this._touch();
      return true;
    });
  }

  registerFactory(name, factory, options = {}) {
    this._assertName(name);

    if (typeof factory !== "function") {
      throw new TypeError(`Factory for ${name} must be a function`);
    }

    if (this.factories.has(name) && !this.options.allowOverride && !options.override) {
      throw new Error(`Factory already registered: ${name}`);
    }

    this.factories.set(name, {
      name,
      factory,
      singleton: options.singleton !== false,
      lazy: options.lazy !== false,
      dependencies: Array.isArray(options.dependencies) ? options.dependencies : [],
      metadata: options.metadata || {},
      createdAt: new Date().toISOString()
    });

    this._metric("factory.registered", { name });
    this._audit("FACTORY_REGISTERED", { name });
    this._emit("factory:registered", { name });

    this._touch();
    return true;
  }

  registerService(name, service, options = {}) {
    this._assertName(name);

    if (!service) {
      throw new Error(`Invalid service for ${name}`);
    }

    if (this.services.has(name) && !this.options.allowOverride && !options.override) {
      throw new Error(`Service already registered: ${name}`);
    }

    this.services.set(name, {
      name,
      service,
      metadata: options.metadata || {},
      registeredAt: new Date().toISOString()
    });

    this._metric("service.registered", { name });
    this._audit("SERVICE_REGISTERED", { name });
    this._emit("service:registered", { name });

    this._touch();
    return service;
  }

  async resolve(name, context = {}) {
    this._assertName(name);

    if (this.services.has(name)) {
      return this.services.get(name).service;
    }

    if (this.singletons.has(name)) {
      return this.singletons.get(name);
    }

    if (this.modules.has(name)) {
      const module = this.modules.get(name);

      if (module.instance && module.singleton) {
        this.singletons.set(name, module.instance);
        return module.instance;
      }

      if (module.factory) {
        return this._createFromFactoryRecord(name, {
          factory: module.factory,
          singleton: module.singleton,
          dependencies: module.dependencies
        }, context);
      }

      return module.instance || module.definition;
    }

    if (this.factories.has(name)) {
      return this._createFromFactoryRecord(name, this.factories.get(name), context);
    }

    throw new Error(`Registry item not found: ${name}`);
  }

  async resolveDependencies(name, context = {}) {
    this._assertName(name);

    const graph = this.getDependencyGraph();
    const ordered = this._topologicalSort(name, graph);
    const resolved = {};

    for (const dependencyName of ordered) {
      resolved[dependencyName] = await this.resolve(dependencyName, context);
    }

    return resolved;
  }

  get(name) {
    this._assertName(name);

    if (this.modules.has(name)) return this.modules.get(name);
    if (this.services.has(name)) return this.services.get(name).service;
    if (this.singletons.has(name)) return this.singletons.get(name);
    if (this.factories.has(name)) return this.factories.get(name);

    return null;
  }

  has(name) {
    return (
      this.modules.has(name) ||
      this.services.has(name) ||
      this.singletons.has(name) ||
      this.factories.has(name)
    );
  }

  discover(criteria = {}) {
    const result = [];

    for (const [name, module] of this.modules.entries()) {
      if (this._matchesCriteria(name, module, criteria)) {
        result.push({
          type: "module",
          name,
          metadata: module.metadata,
          lifecycle: this.lifecycle.get(name),
          health: this.health.get(name)
        });
      }
    }

    for (const [name, service] of this.services.entries()) {
      if (this._matchesCriteria(name, service, criteria)) {
        result.push({
          type: "service",
          name,
          metadata: service.metadata
        });
      }
    }

    for (const [name, factory] of this.factories.entries()) {
      if (this._matchesCriteria(name, factory, criteria)) {
        result.push({
          type: "factory",
          name,
          metadata: factory.metadata,
          singleton: factory.singleton,
          lazy: factory.lazy
        });
      }
    }

    return result;
  }

  async initialize(name, context = {}) {
    return this._lifecycleAction(name, "initialize", "initialized", context);
  }

  async start(name, context = {}) {
    return this._lifecycleAction(name, "start", "started", context);
  }

  async stop(name, context = {}) {
    return this._lifecycleAction(name, "stop", "stopped", context);
  }

  async initializeAll(context = {}) {
    const order = this._topologicalSortAll(this.getDependencyGraph());

    for (const name of order) {
      await this.initialize(name, context);
    }

    return true;
  }

  async startAll(context = {}) {
    const order = this._topologicalSortAll(this.getDependencyGraph());

    for (const name of order) {
      await this.start(name, context);
    }

    return true;
  }

  async stopAll(context = {}) {
    const order = this._topologicalSortAll(this.getDependencyGraph()).reverse();

    for (const name of order) {
      await this.stop(name, context);
    }

    return true;
  }

  async healthCheck(name = null) {
    if (name) {
      return this._checkSingleHealth(name);
    }

    const report = {
      status: "healthy",
      checkedAt: new Date().toISOString(),
      modules: {}
    };

    for (const moduleName of this.modules.keys()) {
      report.modules[moduleName] = await this._checkSingleHealth(moduleName);

      if (report.modules[moduleName].status !== "healthy") {
        report.status = "degraded";
      }
    }

    this._metric("registry.health.checked", { status: report.status });
    this._audit("REGISTRY_HEALTH_CHECKED", { status: report.status });
    this._emit("registry:health", report);

    return report;
  }

  validateRegistry() {
    const errors = [];
    const warnings = [];

    for (const [name, module] of this.modules.entries()) {
      if (!module.name) errors.push(`Module without name: ${name}`);
      if (!this.lifecycle.has(name)) errors.push(`Missing lifecycle record: ${name}`);
      if (!this.health.has(name)) warnings.push(`Missing health record: ${name}`);

      for (const dependency of module.dependencies) {
        if (!this.has(dependency)) {
          errors.push(`Missing dependency for ${name}: ${dependency}`);
        }
      }
    }

    try {
      this._validateDependencyGraph();
    } catch (error) {
      errors.push(error.message);
    }

    const result = {
      valid: errors.length === 0,
      errors,
      warnings,
      checkedAt: new Date().toISOString()
    };

    this._metric("registry.validation", {
      valid: result.valid,
      errors: errors.length,
      warnings: warnings.length
    });

    this._audit("REGISTRY_VALIDATED", result);

    return result;
  }

  createSnapshot(label = null) {
    const snapshot = {
      id: this._id("registry_snapshot"),
      label,
      createdAt: new Date().toISOString(),
      registry: this.exportRegistry()
    };

    this.snapshots.push(snapshot);

    this._metric("registry.snapshot.created", { id: snapshot.id });
    this._audit("REGISTRY_SNAPSHOT_CREATED", { id: snapshot.id, label });
    this._emit("registry:snapshot", snapshot);

    return snapshot;
  }

  restoreSnapshot(snapshotOrId) {
    const snapshot =
      typeof snapshotOrId === "string"
        ? this.snapshots.find(item => item.id === snapshotOrId)
        : snapshotOrId;

    if (!snapshot || !snapshot.registry) {
      throw new Error("Invalid registry snapshot");
    }

    this.importRegistry(snapshot.registry, { restore: true });

    this._metric("registry.snapshot.restored", { id: snapshot.id });
    this._audit("REGISTRY_SNAPSHOT_RESTORED", { id: snapshot.id });
    this._emit("registry:restored", { id: snapshot.id });

    return true;
  }

  exportRegistry() {
    return {
      name: this.name,
      version: this.version,
      exportedAt: new Date().toISOString(),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      options: { ...this.options },
      modules: Array.from(this.modules.entries()).map(([name, module]) => ({
        name,
        dependencies: module.dependencies,
        singleton: module.singleton,
        lazy: module.lazy,
        metadata: module.metadata
      })),
      services: Array.from(this.services.entries()).map(([name, service]) => ({
        name,
        metadata: service.metadata
      })),
      factories: Array.from(this.factories.entries()).map(([name, factory]) => ({
        name,
        singleton: factory.singleton,
        lazy: factory.lazy,
        dependencies: factory.dependencies,
        metadata: factory.metadata
      })),
      dependencyGraph: this.getDependencyGraph(),
      lifecycle: Object.fromEntries(this.lifecycle),
      health: Object.fromEntries(this.health),
      metrics: this.getMetrics(),
      audit: this.getAuditLog()
    };
  }

  importRegistry(payload = {}, options = {}) {
    if (!payload || typeof payload !== "object") {
      throw new Error("Invalid registry import payload");
    }

    if (!Array.isArray(payload.modules)) {
      throw new Error("Invalid registry import: modules must be an array");
    }

    if (options.restore) {
      this.modules.clear();
      this.dependencies.clear();
      this.reverseDependencies.clear();
      this.lifecycle.clear();
      this.health.clear();
      this.metadata.clear();
    }

    for (const module of payload.modules) {
      this.modules.set(module.name, {
        name: module.name,
        definition: null,
        instance: null,
        factory: null,
        dependencies: module.dependencies || [],
        singleton: module.singleton !== false,
        lazy: module.lazy !== false,
        metadata: module.metadata || {},
        registeredAt: new Date().toISOString()
      });

      this.dependencies.set(module.name, new Set(module.dependencies || []));
      this.metadata.set(module.name, module.metadata || {});
      this.lifecycle.set(module.name, {
        status: "imported",
        initialized: false,
        started: false,
        stopped: false,
        importedAt: new Date().toISOString()
      });

      this.health.set(module.name, {
        status: "unknown",
        checkedAt: null,
        message: "Imported registry metadata"
      });
    }

    this._rebuildReverseDependencies();
    this._validateDependencyGraph();

    this._metric("registry.imported", { modules: payload.modules.length });
    this._audit("REGISTRY_IMPORTED", { modules: payload.modules.length });
    this._emit("registry:imported", { modules: payload.modules.length });

    this._touch();
    return true;
  }

  getDependencyGraph() {
    const graph = {};

    for (const [name, dependencies] of this.dependencies.entries()) {
      graph[name] = Array.from(dependencies);
    }

    return graph;
  }

  getReverseDependencyGraph() {
    const graph = {};

    for (const [name, dependents] of this.reverseDependencies.entries()) {
      graph[name] = Array.from(dependents);
    }

    return graph;
  }

  on(eventName, handler) {
    if (typeof handler !== "function") {
      throw new TypeError("Event handler must be a function");
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(handler);

    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    if (!this.listeners.has(eventName)) return false;
    return this.listeners.get(eventName).delete(handler);
  }

  addHook(name, handler) {
    if (typeof handler !== "function") {
      throw new TypeError("Hook handler must be a function");
    }

    if (!this.hooks.has(name)) {
      this.hooks.set(name, new Set());
    }

    this.hooks.get(name).add(handler);

    return () => this.removeHook(name, handler);
  }

  removeHook(name, handler) {
    if (!this.hooks.has(name)) return false;
    return this.hooks.get(name).delete(handler);
  }

  getMetrics() {
    return {
      modules: this.modules.size,
      services: this.services.size,
      factories: this.factories.size,
      singletons: this.singletons.size,
      snapshots: this.snapshots.length,
      events: this.eventLog.length,
      audits: this.auditLog.length,
      metricHistory: this.metricLog.slice()
    };
  }

  getAuditLog() {
    return this.auditLog.slice();
  }

  getEventLog() {
    return this.eventLog.slice();
  }

  clearRuntime() {
    this.singletons.clear();

    for (const [name, state] of this.lifecycle.entries()) {
      this.lifecycle.set(name, {
        ...state,
        status: "registered",
        initialized: false,
        started: false,
        stopped: false,
        resetAt: new Date().toISOString()
      });
    }

    this._metric("registry.runtime.cleared", {});
    this._audit("REGISTRY_RUNTIME_CLEARED", {});
    this._emit("registry:runtime-cleared", {});

    this._touch();
    return true;
  }

  lock() {
    this.locked = true;
    this._audit("REGISTRY_LOCKED", {});
    this._emit("registry:locked", {});
    return true;
  }

  unlock() {
    this.locked = false;
    this._audit("REGISTRY_UNLOCKED", {});
    this._emit("registry:unlocked", {});
    return true;
  }

  _normalizeModule(name, definition, options) {
    const dependencies = Array.isArray(options.dependencies)
      ? options.dependencies
      : Array.isArray(definition.dependencies)
        ? definition.dependencies
        : [];

    return {
      name,
      definition,
      instance: options.instance || definition.instance || null,
      factory: options.factory || definition.factory || null,
      dependencies,
      singleton: options.singleton !== false,
      lazy: options.lazy !== false,
      metadata: {
        category: options.category || definition.category || "persistence",
        tags: options.tags || definition.tags || [],
        description: options.description || definition.description || "",
        compliance: options.compliance || definition.compliance || {},
        registeredBy: options.registeredBy || "system",
        ...definition.metadata,
        ...options.metadata
      },
      registeredAt: new Date().toISOString()
    };
  }

  async _createFromFactoryRecord(name, record, context) {
    const dependencies = {};

    for (const dependencyName of record.dependencies || []) {
      dependencies[dependencyName] = await this.resolve(dependencyName, context);
    }

    const instance = await record.factory({
      registry: this,
      dependencies,
      context
    });

    if (record.singleton !== false) {
      this.singletons.set(name, instance);
    }

    this._metric("factory.resolved", { name });
    this._audit("FACTORY_RESOLVED", { name });
    this._emit("factory:resolved", { name });

    return instance;
  }

  async _lifecycleAction(name, method, completedStatus, context) {
    return this._enqueue(async () => {
      this._assertName(name);

      if (!this.modules.has(name)) {
        throw new Error(`Cannot ${method}; module not registered: ${name}`);
      }

      const module = this.modules.get(name);
      const instance = await this.resolve(name, context);
      const state = this.lifecycle.get(name) || {};

      await this._runHooks(`before${this._capitalize(method)}`, { name, module, instance });

      if (instance && typeof instance[method] === "function") {
        await instance[method](context);
      }

      this.lifecycle.set(name, {
        ...state,
        status: completedStatus,
        [`${completedStatus}At`]: new Date().toISOString(),
        initialized: completedStatus === "initialized" || state.initialized,
        started: completedStatus === "started" || state.started,
        stopped: completedStatus === "stopped"
      });

      this._metric(`module.${completedStatus}`, { name });
      this._audit(`MODULE_${completedStatus.toUpperCase()}`, { name });
      this._emit(`module:${completedStatus}`, { name });

      await this._runHooks(`after${this._capitalize(method)}`, { name, module, instance });

      this._touch();
      return true;
    });
  }

  async _checkSingleHealth(name) {
    this._assertName(name);

    if (!this.modules.has(name)) {
      throw new Error(`Health check failed; module not registered: ${name}`);
    }

    const module = this.modules.get(name);
    let result = {
      status: "healthy",
      checkedAt: new Date().toISOString(),
      message: "Module available"
    };

    try {
      const instance = await this.resolve(name);

      if (instance && typeof instance.healthCheck === "function") {
        const custom = await instance.healthCheck();
        result = {
          ...result,
          ...custom,
          checkedAt: new Date().toISOString()
        };
      }
    } catch (error) {
      result = {
        status: "unhealthy",
        checkedAt: new Date().toISOString(),
        message: error.message
      };
    }

    this.health.set(name, result);

    this._metric("module.health.checked", { name, status: result.status });
    this._audit("MODULE_HEALTH_CHECKED", { name, status: result.status });
    this._emit("module:health", { name, health: result, module });

    return result;
  }

  _validateDependencyGraph() {
    const graph = this.getDependencyGraph();
    const visiting = new Set();
    const visited = new Set();

    const visit = (name, stack = []) => {
      if (visiting.has(name)) {
        throw new Error(`Circular dependency detected: ${[...stack, name].join(" -> ")}`);
      }

      if (visited.has(name)) return;

      visiting.add(name);

      for (const dependency of graph[name] || []) {
        if (this.options.strictDependencies && !this.has(dependency)) {
          throw new Error(`Missing dependency: ${name} requires ${dependency}`);
        }

        if (graph[dependency]) {
          visit(dependency, [...stack, name]);
        }
      }

      visiting.delete(name);
      visited.add(name);
    };

    Object.keys(graph).forEach(name => visit(name));
  }

  _topologicalSort(target, graph) {
    const visited = new Set();
    const result = [];

    const visit = name => {
      if (visited.has(name)) return;
      visited.add(name);

      for (const dependency of graph[name] || []) {
        visit(dependency);
      }

      result.push(name);
    };

    visit(target);

    return result.filter(name => name !== target);
  }

  _topologicalSortAll(graph) {
    const visited = new Set();
    const result = [];

    const visit = name => {
      if (visited.has(name)) return;
      visited.add(name);

      for (const dependency of graph[name] || []) {
        visit(dependency);
      }

      result.push(name);
    };

    Object.keys(graph).forEach(visit);

    return result;
  }

  _rebuildReverseDependencies() {
    this.reverseDependencies.clear();

    for (const [name, dependencies] of this.dependencies.entries()) {
      for (const dependency of dependencies) {
        if (!this.reverseDependencies.has(dependency)) {
          this.reverseDependencies.set(dependency, new Set());
        }

        this.reverseDependencies.get(dependency).add(name);
      }
    }
  }

  async _enqueue(operation) {
    if (this.locked) {
      throw new Error("Registry is locked");
    }

    this.operationQueue = this.operationQueue.then(operation, operation);
    return this.operationQueue;
  }

  async _runHooks(name, payload) {
    if (!this.options.enableHooks || !this.hooks.has(name)) return;

    for (const hook of this.hooks.get(name)) {
      await hook(payload, this);
    }
  }

  _emit(eventName, payload) {
    if (!this.options.enableEvents) return;

    const event = {
      id: this._id("event"),
      eventName,
      payload,
      createdAt: new Date().toISOString()
    };

    this.eventLog.push(event);
    this._trim(this.eventLog, this.options.maxEventHistory);

    if (this.listeners.has(eventName)) {
      for (const listener of this.listeners.get(eventName)) {
        try {
          listener(payload, event);
        } catch (error) {
          this._audit("EVENT_LISTENER_ERROR", {
            eventName,
            message: error.message
          });
        }
      }
    }
  }

  _audit(action, details) {
    if (!this.options.enableAudit) return;

    this.auditLog.push({
      id: this._id("audit"),
      action,
      details,
      createdAt: new Date().toISOString()
    });

    this._trim(this.auditLog, this.options.maxAuditHistory);
  }

  _metric(name, value) {
    if (!this.options.enableMetrics) return;

    this.metricLog.push({
      id: this._id("metric"),
      name,
      value,
      createdAt: new Date().toISOString()
    });

    this._trim(this.metricLog, this.options.maxMetricHistory);
  }

  _matchesCriteria(name, item, criteria) {
    if (criteria.name && !name.includes(criteria.name)) return false;
    if (criteria.category && item.metadata?.category !== criteria.category) return false;

    if (criteria.tag) {
      const tags = item.metadata?.tags || [];
      if (!tags.includes(criteria.tag)) return false;
    }

    if (criteria.singleton !== undefined && item.singleton !== criteria.singleton) return false;
    if (criteria.lazy !== undefined && item.lazy !== criteria.lazy) return false;

    return true;
  }

  _assertName(name) {
    if (!name || typeof name !== "string") {
      throw new TypeError("Registry name must be a non-empty string");
    }
  }

  _capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  _touch() {
    this.updatedAt = new Date().toISOString();
  }

  _trim(array, max) {
    while (array.length > max) {
      array.shift();
    }
  }

  _id(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default EnterprisePersistenceRegistry;
export { EnterprisePersistenceRegistry };