/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Runtime Service Discovery
 *
 * File:
 * src/components/enterprise/designer/engine/runtime/EnterpriseRuntimeServiceDiscovery.js
 */

const DISCOVERY_STATUS = Object.freeze({
  IDLE: 'idle',
  READY: 'ready',
  DEGRADED: 'degraded',
  STOPPED: 'stopped',
  DISPOSED: 'disposed',
});

const SERVICE_AVAILABILITY = Object.freeze({
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
  DEGRADED: 'degraded',
  UNKNOWN: 'unknown',
});

const SERVICE_CHANGE_TYPE = Object.freeze({
  REGISTERED: 'registered',
  UPDATED: 'updated',
  REMOVED: 'removed',
  HEALTH_CHANGED: 'health_changed',
  AVAILABILITY_CHANGED: 'availability_changed',
  METADATA_CHANGED: 'metadata_changed',
  CAPABILITIES_CHANGED: 'capabilities_changed',
  ENDPOINTS_CHANGED: 'endpoints_changed',
});

const DEFAULT_OPTIONS = Object.freeze({
  enableCache: true,
  enableWatchers: true,
  enableAudit: true,
  enableMetrics: true,
  enableDiagnostics: true,
  enableSecurity: true,
  enableHealthTracking: true,
  cacheTtlMs: 15_000,
  watcherDebounceMs: 10,
  maxWatcherErrors: 10,
  strictSecurity: false,
});

class EnterpriseRuntimeServiceDiscovery {
  constructor(options = {}) {
    this.options = Object.freeze({ ...DEFAULT_OPTIONS, ...options });

    this.status = DISCOVERY_STATUS.IDLE;
    this.registry = options.registry || null;
    this.container = options.container || null;
    this.monitor = options.monitor || null;
    this.events = options.events || null;
    this.metrics = options.metrics || null;
    this.diagnostics = options.diagnostics || null;
    this.security = options.security || null;
    this.audit = options.audit || null;
    this.logger = options.logger || console;

    this.services = new Map();
    this.providers = new Map();
    this.consumers = new Map();
    this.watchers = new Map();
    this.cache = new Map();
    this.availability = new Map();
    this.lifecycleBindings = new Set();

    this.sequence = 0;
    this.disposed = false;
    this.cacheTimer = null;
  }

  async initialize(context = {}) {
    this.assertNotDisposed();

    if (this.status !== DISCOVERY_STATUS.IDLE && this.status !== DISCOVERY_STATUS.STOPPED) {
      return this;
    }

    this.bindIntegrations(context);
    await this.refresh({ reason: 'initialize' });

    this.status = DISCOVERY_STATUS.READY;
    this.emit('runtime.discovery.ready', {
      serviceCount: this.services.size,
      providerCount: this.providers.size,
      consumerCount: this.consumers.size,
    });

    this.recordMetric('runtime.discovery.initialized', 1);
    return this;
  }

  bindIntegrations(context = {}) {
    this.registry = context.registry || this.registry;
    this.container = context.container || this.container;
    this.monitor = context.monitor || this.monitor;
    this.events = context.events || this.events;
    this.metrics = context.metrics || this.metrics;
    this.diagnostics = context.diagnostics || this.diagnostics;
    this.security = context.security || this.security;
    this.audit = context.audit || this.audit;
    this.logger = context.logger || this.logger;
  }

  async refresh(options = {}) {
    this.assertNotDisposed();
    this.authorize('discovery:refresh', options);

    const previous = new Map(this.services);
    const discovered = await this.discoverFromSources(options);

    this.services = discovered.services;
    this.providers = discovered.providers;
    this.consumers = discovered.consumers;

    this.rebuildAvailability();
    this.invalidateCache();

    const changes = this.diffServices(previous, this.services);
    this.dispatchChanges(changes, options.reason || 'refresh');

    this.recordMetric('runtime.discovery.refresh', 1);
    this.recordMetric('runtime.discovery.services', this.services.size);

    return {
      status: this.status,
      services: this.services.size,
      providers: this.providers.size,
      consumers: this.consumers.size,
      changes,
    };
  }

  async discoverFromSources(options = {}) {
    const services = new Map();
    const providers = new Map();
    const consumers = new Map();

    const registryServices = await this.discoverRegistryServices(options);
    for (const service of registryServices) {
      services.set(service.id, service);
      if (service.provider) providers.set(service.id, service.provider);
      for (const consumer of service.consumers || []) {
        consumers.set(`${service.id}:${consumer.id || consumer.name}`, consumer);
      }
    }

    const containerServices = await this.discoverContainerServices(options);
    for (const service of containerServices) {
      const existing = services.get(service.id);
      services.set(service.id, this.mergeService(existing, service));
    }

    const monitorServices = await this.discoverMonitorServices(options);
    for (const service of monitorServices) {
      const existing = services.get(service.id);
      services.set(service.id, this.mergeService(existing, service));
    }

    return { services, providers, consumers };
  }

  async discoverRegistryServices() {
    if (!this.registry) return [];

    if (typeof this.registry.list === 'function') {
      return this.normalizeServiceList(await this.registry.list(), 'registry');
    }

    if (typeof this.registry.getAll === 'function') {
      return this.normalizeServiceList(await this.registry.getAll(), 'registry');
    }

    if (this.registry.services instanceof Map) {
      return this.normalizeServiceList([...this.registry.services.values()], 'registry');
    }

    return [];
  }

  async discoverContainerServices() {
    if (!this.container) return [];

    if (typeof this.container.listServices === 'function') {
      return this.normalizeServiceList(await this.container.listServices(), 'container');
    }

    if (typeof this.container.getServices === 'function') {
      return this.normalizeServiceList(await this.container.getServices(), 'container');
    }

    if (this.container.services instanceof Map) {
      return this.normalizeServiceList([...this.container.services.values()], 'container');
    }

    return [];
  }

  async discoverMonitorServices() {
    if (!this.monitor) return [];

    if (typeof this.monitor.getServiceHealth === 'function') {
      const health = await this.monitor.getServiceHealth();
      return this.normalizeHealthMap(health);
    }

    if (typeof this.monitor.listHealthChecks === 'function') {
      const checks = await this.monitor.listHealthChecks();
      return this.normalizeHealthMap(checks);
    }

    return [];
  }

  normalizeServiceList(input, source) {
    const list = Array.isArray(input) ? input : Object.values(input || {});

    return list
      .filter(Boolean)
      .map((entry) => this.normalizeService(entry, source))
      .filter((entry) => entry && entry.id);
  }

  normalizeService(entry, source = 'unknown') {
    const id = String(entry.id || entry.name || entry.token || entry.key || '').trim();
    if (!id) return null;

    const metadata = Object.freeze({
      ...(entry.metadata || {}),
      source,
      discoveredAt: entry.discoveredAt || new Date().toISOString(),
    });

    return Object.freeze({
      id,
      name: entry.name || id,
      version: entry.version || entry.metadata?.version || '1.0.0',
      namespace: entry.namespace || entry.scope || 'runtime',
      type: entry.type || entry.kind || 'service',
      provider: entry.provider || null,
      consumers: Array.isArray(entry.consumers) ? entry.consumers : [],
      endpoints: this.normalizeArray(entry.endpoints || entry.endpoint),
      capabilities: this.normalizeArray(entry.capabilities),
      dependencies: this.normalizeArray(entry.dependencies || entry.requires),
      tags: this.normalizeArray(entry.tags),
      labels: Object.freeze({ ...(entry.labels || {}) }),
      health: entry.health || entry.status || SERVICE_AVAILABILITY.UNKNOWN,
      availability: entry.availability || this.resolveAvailability(entry.health || entry.status),
      metadata,
      raw: entry,
      sequence: ++this.sequence,
    });
  }

  normalizeHealthMap(input) {
    const entries = input instanceof Map ? [...input.entries()] : Object.entries(input || {});

    return entries.map(([id, health]) =>
      this.normalizeService(
        {
          id,
          name: id,
          health: health?.status || health,
          availability: this.resolveAvailability(health?.status || health),
          metadata: { health },
        },
        'monitor',
      ),
    );
  }

  normalizeArray(value) {
    if (!value) return Object.freeze([]);
    if (Array.isArray(value)) return Object.freeze([...new Set(value.map(String))]);
    return Object.freeze([String(value)]);
  }

  mergeService(current, incoming) {
    if (!current) return incoming;
    if (!incoming) return current;

    return Object.freeze({
      ...current,
      ...incoming,
      endpoints: Object.freeze([...new Set([...current.endpoints, ...incoming.endpoints])]),
      capabilities: Object.freeze([...new Set([...current.capabilities, ...incoming.capabilities])]),
      dependencies: Object.freeze([...new Set([...current.dependencies, ...incoming.dependencies])]),
      tags: Object.freeze([...new Set([...current.tags, ...incoming.tags])]),
      labels: Object.freeze({ ...current.labels, ...incoming.labels }),
      metadata: Object.freeze({ ...current.metadata, ...incoming.metadata }),
      raw: incoming.raw || current.raw,
      sequence: ++this.sequence,
    });
  }

  lookup(id, options = {}) {
    this.assertReady();
    this.authorize('discovery:lookup', { id, ...options });

    const cacheKey = this.cacheKey('lookup', { id, options });
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    const service = this.services.get(String(id)) || null;
    const result = options.required && !service
      ? this.raiseNotFound(id)
      : service;

    this.setCached(cacheKey, result);
    this.recordMetric('runtime.discovery.lookup', 1);

    return result;
  }

  resolve(id, options = {}) {
    const service = this.lookup(id, options);
    if (!service) return null;

    if (options.instance === false) return service;

    if (this.container && typeof this.container.resolve === 'function') {
      return this.container.resolve(service.id, options);
    }

    if (this.registry && typeof this.registry.resolve === 'function') {
      return this.registry.resolve(service.id, options);
    }

    return service.raw || service;
  }

  query(criteria = {}) {
    this.assertReady();
    this.authorize('discovery:query', criteria);

    const cacheKey = this.cacheKey('query', criteria);
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    let results = [...this.services.values()];

    if (criteria.id) results = results.filter((s) => s.id === criteria.id);
    if (criteria.name) results = results.filter((s) => s.name === criteria.name);
    if (criteria.namespace) results = results.filter((s) => s.namespace === criteria.namespace);
    if (criteria.type) results = results.filter((s) => s.type === criteria.type);
    if (criteria.version) results = results.filter((s) => s.version === criteria.version);
    if (criteria.availability) results = results.filter((s) => s.availability === criteria.availability);
    if (criteria.health) results = results.filter((s) => s.health === criteria.health);

    if (criteria.tag) results = results.filter((s) => s.tags.includes(criteria.tag));
    if (criteria.tags) {
      const tags = this.normalizeArray(criteria.tags);
      results = results.filter((s) => tags.every((tag) => s.tags.includes(tag)));
    }

    if (criteria.capability) {
      results = results.filter((s) => s.capabilities.includes(criteria.capability));
    }

    if (criteria.capabilities) {
      const capabilities = this.normalizeArray(criteria.capabilities);
      results = results.filter((s) => capabilities.every((cap) => s.capabilities.includes(cap)));
    }

    if (criteria.dependency) {
      results = results.filter((s) => s.dependencies.includes(criteria.dependency));
    }

    if (criteria.label) {
      const [key, value] = Array.isArray(criteria.label)
        ? criteria.label
        : [criteria.label, undefined];

      results = results.filter((s) =>
        value === undefined ? key in s.labels : s.labels[key] === value,
      );
    }

    if (typeof criteria.filter === 'function') {
      results = results.filter(criteria.filter);
    }

    if (criteria.limit > 0) {
      results = results.slice(0, criteria.limit);
    }

    const output = Object.freeze(results);
    this.setCached(cacheKey, output);
    this.recordMetric('runtime.discovery.query', 1);

    return output;
  }

  findByCapability(capability, options = {}) {
    return this.query({ ...options, capability });
  }

  findByTag(tag, options = {}) {
    return this.query({ ...options, tag });
  }

  findByLabel(key, value, options = {}) {
    return this.query({ ...options, label: [key, value] });
  }

  getMetadata(id) {
    const service = this.lookup(id, { required: true });
    return service.metadata;
  }

  getHealth(id) {
    const service = this.lookup(id, { required: true });
    return service.health;
  }

  getCapabilities(id) {
    const service = this.lookup(id, { required: true });
    return service.capabilities;
  }

  getDependencies(id) {
    const service = this.lookup(id, { required: true });
    return service.dependencies;
  }

  getVersion(id) {
    const service = this.lookup(id, { required: true });
    return service.version;
  }

  getEndpoints(id) {
    const service = this.lookup(id, { required: true });
    return service.endpoints;
  }

  getProvider(id) {
    const service = this.lookup(id, { required: true });
    return service.provider || this.providers.get(id) || null;
  }

  getConsumers(id) {
    const service = this.lookup(id, { required: true });
    return Object.freeze(
      [...this.consumers.values()].filter((consumer) => consumer.serviceId === service.id),
    );
  }

  watch(criteria, callback, options = {}) {
    this.assertReady();

    if (typeof callback !== 'function') {
      throw new TypeError('Service discovery watcher callback must be a function.');
    }

    this.authorize('discovery:watch', criteria);

    const watcherId = options.id || `watcher:${Date.now()}:${Math.random().toString(36).slice(2)}`;
    const watcher = {
      id: watcherId,
      criteria: Object.freeze({ ...(criteria || {}) }),
      callback,
      errors: 0,
      active: true,
      createdAt: new Date().toISOString(),
    };

    this.watchers.set(watcherId, watcher);
    this.recordMetric('runtime.discovery.watchers', this.watchers.size);

    return () => this.unwatch(watcherId);
  }

  unwatch(watcherId) {
    const removed = this.watchers.delete(watcherId);
    this.recordMetric('runtime.discovery.watchers', this.watchers.size);
    return removed;
  }

  rebuildAvailability() {
    this.availability.clear();

    for (const service of this.services.values()) {
      this.availability.set(service.id, {
        serviceId: service.id,
        availability: service.availability,
        health: service.health,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  resolveAvailability(status) {
    const normalized = String(status || '').toLowerCase();

    if (['healthy', 'ok', 'ready', 'available', 'up', 'running'].includes(normalized)) {
      return SERVICE_AVAILABILITY.AVAILABLE;
    }

    if (['degraded', 'warning', 'partial'].includes(normalized)) {
      return SERVICE_AVAILABILITY.DEGRADED;
    }

    if (['down', 'failed', 'error', 'stopped', 'unavailable'].includes(normalized)) {
      return SERVICE_AVAILABILITY.UNAVAILABLE;
    }

    return SERVICE_AVAILABILITY.UNKNOWN;
  }

  diffServices(previous, current) {
    const changes = [];

    for (const [id, service] of current.entries()) {
      const old = previous.get(id);

      if (!old) {
        changes.push({ type: SERVICE_CHANGE_TYPE.REGISTERED, id, service });
        continue;
      }

      if (old.health !== service.health) {
        changes.push({
          type: SERVICE_CHANGE_TYPE.HEALTH_CHANGED,
          id,
          previous: old.health,
          current: service.health,
          service,
        });
      }

      if (old.availability !== service.availability) {
        changes.push({
          type: SERVICE_CHANGE_TYPE.AVAILABILITY_CHANGED,
          id,
          previous: old.availability,
          current: service.availability,
          service,
        });
      }

      if (JSON.stringify(old.metadata) !== JSON.stringify(service.metadata)) {
        changes.push({ type: SERVICE_CHANGE_TYPE.METADATA_CHANGED, id, service });
      }

      if (JSON.stringify(old.capabilities) !== JSON.stringify(service.capabilities)) {
        changes.push({ type: SERVICE_CHANGE_TYPE.CAPABILITIES_CHANGED, id, service });
      }

      if (JSON.stringify(old.endpoints) !== JSON.stringify(service.endpoints)) {
        changes.push({ type: SERVICE_CHANGE_TYPE.ENDPOINTS_CHANGED, id, service });
      }
    }

    for (const [id, service] of previous.entries()) {
      if (!current.has(id)) {
        changes.push({ type: SERVICE_CHANGE_TYPE.REMOVED, id, service });
      }
    }

    return Object.freeze(changes);
  }

  dispatchChanges(changes, reason) {
    if (!changes.length) return;

    this.emit('runtime.discovery.changed', { reason, changes });

    for (const change of changes) {
      this.emit(`runtime.discovery.service.${change.type}`, change);
      this.notifyWatchers(change);
      this.writeAudit(change, reason);
    }
  }

  notifyWatchers(change) {
    if (!this.options.enableWatchers) return;

    for (const watcher of this.watchers.values()) {
      if (!watcher.active) continue;
      if (!this.matchesCriteria(change.service, watcher.criteria)) continue;

      try {
        watcher.callback(change);
      } catch (error) {
        watcher.errors += 1;
        this.reportDiagnostic('watcher_error', error, {
          watcherId: watcher.id,
          serviceId: change.id,
        });

        if (watcher.errors >= this.options.maxWatcherErrors) {
          watcher.active = false;
        }
      }
    }
  }

  matchesCriteria(service, criteria = {}) {
    if (!service) return true;
    return this.query({ ...criteria, id: service.id }).length > 0;
  }

  cacheKey(type, payload) {
    return `${type}:${JSON.stringify(payload, this.safeJsonReplacer)}`;
  }

  safeJsonReplacer(key, value) {
    return typeof value === 'function' ? `[Function:${value.name || 'anonymous'}]` : value;
  }

  getCached(key) {
    if (!this.options.enableCache) return null;

    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.createdAt > this.options.cacheTtlMs) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  setCached(key, value) {
    if (!this.options.enableCache) return;

    this.cache.set(key, {
      value,
      createdAt: Date.now(),
    });
  }

  invalidateCache() {
    this.cache.clear();
  }

  authorize(action, payload = {}) {
    if (!this.options.enableSecurity || !this.security) return true;

    if (typeof this.security.authorize === 'function') {
      const allowed = this.security.authorize(action, payload);

      if (!allowed && this.options.strictSecurity) {
        throw new Error(`Runtime Service Discovery authorization failed for action "${action}".`);
      }

      return Boolean(allowed);
    }

    return true;
  }

  emit(eventName, payload = {}) {
    const event = {
      name: eventName,
      payload,
      timestamp: new Date().toISOString(),
      source: 'EnterpriseRuntimeServiceDiscovery',
    };

    if (this.events && typeof this.events.publish === 'function') {
      this.events.publish(eventName, event);
    } else if (this.events && typeof this.events.emit === 'function') {
      this.events.emit(eventName, event);
    }

    return event;
  }

  recordMetric(name, value, tags = {}) {
    if (!this.options.enableMetrics || !this.metrics) return;

    if (typeof this.metrics.record === 'function') {
      this.metrics.record(name, value, tags);
    } else if (typeof this.metrics.increment === 'function') {
      this.metrics.increment(name, value, tags);
    }
  }

  reportDiagnostic(code, error, context = {}) {
    if (!this.options.enableDiagnostics || !this.diagnostics) {
      this.logger?.error?.(`[ServiceDiscovery:${code}]`, error);
      return;
    }

    if (typeof this.diagnostics.report === 'function') {
      this.diagnostics.report({
        code,
        error,
        context,
        source: 'EnterpriseRuntimeServiceDiscovery',
        timestamp: new Date().toISOString(),
      });
    }
  }

  writeAudit(change, reason) {
    if (!this.options.enableAudit || !this.audit) return;

    const record = {
      action: `service_discovery.${change.type}`,
      serviceId: change.id,
      reason,
      timestamp: new Date().toISOString(),
      source: 'EnterpriseRuntimeServiceDiscovery',
    };

    if (typeof this.audit.write === 'function') {
      this.audit.write(record);
    } else if (typeof this.audit.record === 'function') {
      this.audit.record(record);
    }
  }

  raiseNotFound(id) {
    throw new Error(`Runtime service "${id}" was not discovered.`);
  }

  getSnapshot() {
    return Object.freeze({
      status: this.status,
      services: Object.freeze([...this.services.values()]),
      providers: Object.freeze([...this.providers.values()]),
      consumers: Object.freeze([...this.consumers.values()]),
      availability: Object.freeze([...this.availability.values()]),
      watcherCount: this.watchers.size,
      cacheSize: this.cache.size,
      sequence: this.sequence,
    });
  }

  getStatus() {
    return Object.freeze({
      status: this.status,
      disposed: this.disposed,
      serviceCount: this.services.size,
      providerCount: this.providers.size,
      consumerCount: this.consumers.size,
      watcherCount: this.watchers.size,
      cacheSize: this.cache.size,
    });
  }

  async stop() {
    this.assertNotDisposed();

    this.status = DISCOVERY_STATUS.STOPPED;
    this.invalidateCache();

    this.emit('runtime.discovery.stopped', this.getStatus());
    this.recordMetric('runtime.discovery.stopped', 1);

    return this.getStatus();
  }

  async dispose() {
    if (this.disposed) return;

    await this.stop();

    this.services.clear();
    this.providers.clear();
    this.consumers.clear();
    this.watchers.clear();
    this.availability.clear();
    this.lifecycleBindings.clear();

    this.disposed = true;
    this.status = DISCOVERY_STATUS.DISPOSED;
  }

  assertReady() {
    this.assertNotDisposed();

    if (this.status !== DISCOVERY_STATUS.READY && this.status !== DISCOVERY_STATUS.DEGRADED) {
      throw new Error(`Runtime Service Discovery is not ready. Current status: ${this.status}.`);
    }
  }

  assertNotDisposed() {
    if (this.disposed || this.status === DISCOVERY_STATUS.DISPOSED) {
      throw new Error('Runtime Service Discovery has been disposed.');
    }
  }
}

export {
  EnterpriseRuntimeServiceDiscovery,
  DISCOVERY_STATUS,
  SERVICE_AVAILABILITY,
  SERVICE_CHANGE_TYPE,
};

export default EnterpriseRuntimeServiceDiscovery;