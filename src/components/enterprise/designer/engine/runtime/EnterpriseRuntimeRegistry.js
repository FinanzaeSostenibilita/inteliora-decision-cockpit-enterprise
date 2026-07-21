/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Runtime Registry
 *
 * Path:
 * src/components/enterprise/designer/engine/runtime/EnterpriseRuntimeRegistry.js
 */

'use strict';

const REGISTRY_VERSION = '2.0.0';

const RegistryEntryType = Object.freeze({
  SERVICE: 'service',
  COMPONENT: 'component',
  OBJECT: 'object',
  RUNTIME: 'runtime',
  RESOURCE: 'resource',
  PROVIDER: 'provider',
  ADAPTER: 'adapter',
  FACTORY: 'factory',
  UNKNOWN: 'unknown'
});

const RegistryEventType = Object.freeze({
  REGISTERED: 'registry:registered',
  UPDATED: 'registry:updated',
  REMOVED: 'registry:removed',
  RESOLVED: 'registry:resolved',
  MISSED: 'registry:missed',
  NAMESPACE_CREATED: 'registry:namespace-created',
  NAMESPACE_REMOVED: 'registry:namespace-removed',
  CLEARED: 'registry:cleared',
  SNAPSHOT_CREATED: 'registry:snapshot-created',
  SNAPSHOT_RESTORED: 'registry:snapshot-restored',
  DIAGNOSTIC_REPORTED: 'registry:diagnostic-reported',
  SECURITY_DENIED: 'registry:security-denied'
});

const RegistryVisibility = Object.freeze({
  PUBLIC: 'public',
  INTERNAL: 'internal',
  PRIVATE: 'private'
});

const RegistryStatus = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  DISPOSED: 'disposed',
  FAILED: 'failed'
});

const DEFAULT_NAMESPACE = 'runtime';
const GLOBAL_NAMESPACE = 'global';

const now = () => Date.now();

const safeString = value => {
  if (value === null || value === undefined) return '';
  return String(value).trim();
};

const normalizeKey = key => {
  const normalized = safeString(key);
  if (!normalized) {
    throw new Error('[EnterpriseRuntimeRegistry] Registry key is required.');
  }
  return normalized;
};

const normalizeNamespace = namespace => {
  const normalized = safeString(namespace || DEFAULT_NAMESPACE);
  return normalized || DEFAULT_NAMESPACE;
};

const createRegistryId = (namespace, key) => `${normalizeNamespace(namespace)}:${normalizeKey(key)}`;

const shallowFreezeClone = value => {
  if (!value || typeof value !== 'object') return value;
  return Object.freeze({ ...value });
};

class EnterpriseRuntimeRegistryEntry {
  constructor(config = {}) {
    const namespace = normalizeNamespace(config.namespace);
    const key = normalizeKey(config.key);

    this.id = config.id || createRegistryId(namespace, key);
    this.key = key;
    this.namespace = namespace;
    this.type = config.type || RegistryEntryType.UNKNOWN;
    this.value = config.value;
    this.factory = typeof config.factory === 'function' ? config.factory : null;
    this.lazy = Boolean(config.lazy);
    this.singleton = config.singleton !== false;
    this.resolved = false;
    this.instance = undefined;

    this.visibility = config.visibility || RegistryVisibility.INTERNAL;
    this.status = config.status || RegistryStatus.ACTIVE;
    this.tags = Array.isArray(config.tags) ? [...new Set(config.tags.map(safeString).filter(Boolean))] : [];
    this.metadata = Object.freeze({ ...(config.metadata || {}) });

    this.owner = config.owner || null;
    this.scopeId = config.scopeId || null;
    this.lifecycle = config.lifecycle || null;
    this.permissions = Object.freeze({ ...(config.permissions || {}) });

    this.createdAt = config.createdAt || now();
    this.updatedAt = config.updatedAt || this.createdAt;
    this.lastResolvedAt = null;
    this.resolveCount = 0;
    this.errorCount = 0;
    this.lastError = null;
  }

  async resolve(context = {}) {
    if (this.status !== RegistryStatus.ACTIVE) {
      throw new Error(`[EnterpriseRuntimeRegistry] Entry "${this.id}" is not active.`);
    }

    if (!this.lazy && !this.factory) {
      this.resolved = true;
      this.lastResolvedAt = now();
      this.resolveCount += 1;
      return this.value;
    }

    if (this.singleton && this.resolved) {
      this.lastResolvedAt = now();
      this.resolveCount += 1;
      return this.instance;
    }

    try {
      const output = this.factory
        ? await this.factory(context)
        : this.value;

      if (this.singleton) {
        this.instance = output;
        this.resolved = true;
      }

      this.lastResolvedAt = now();
      this.resolveCount += 1;
      return output;
    } catch (error) {
      this.errorCount += 1;
      this.lastError = {
        message: error?.message || String(error),
        timestamp: now()
      };
      throw error;
    }
  }

  update(patch = {}) {
    if (Object.prototype.hasOwnProperty.call(patch, 'value')) {
      this.value = patch.value;
      if (!this.lazy) {
        this.instance = undefined;
        this.resolved = false;
      }
    }

    if (typeof patch.factory === 'function') {
      this.factory = patch.factory;
      this.resolved = false;
      this.instance = undefined;
    }

    if (patch.type) this.type = patch.type;
    if (patch.visibility) this.visibility = patch.visibility;
    if (patch.status) this.status = patch.status;
    if (Array.isArray(patch.tags)) this.tags = [...new Set(patch.tags.map(safeString).filter(Boolean))];
    if (patch.metadata) this.metadata = Object.freeze({ ...this.metadata, ...patch.metadata });
    if (patch.permissions) this.permissions = Object.freeze({ ...this.permissions, ...patch.permissions });
    if (Object.prototype.hasOwnProperty.call(patch, 'owner')) this.owner = patch.owner;
    if (Object.prototype.hasOwnProperty.call(patch, 'scopeId')) this.scopeId = patch.scopeId;
    if (Object.prototype.hasOwnProperty.call(patch, 'lifecycle')) this.lifecycle = patch.lifecycle;

    this.updatedAt = now();
    return this;
  }

  dispose() {
    this.status = RegistryStatus.DISPOSED;
    this.value = undefined;
    this.instance = undefined;
    this.factory = null;
    this.resolved = false;
    this.updatedAt = now();
  }

  toJSON({ includeValue = false } = {}) {
    return {
      id: this.id,
      key: this.key,
      namespace: this.namespace,
      type: this.type,
      lazy: this.lazy,
      singleton: this.singleton,
      resolved: this.resolved,
      visibility: this.visibility,
      status: this.status,
      tags: [...this.tags],
      metadata: { ...this.metadata },
      owner: this.owner,
      scopeId: this.scopeId,
      lifecycle: this.lifecycle,
      permissions: { ...this.permissions },
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      lastResolvedAt: this.lastResolvedAt,
      resolveCount: this.resolveCount,
      errorCount: this.errorCount,
      lastError: this.lastError,
      value: includeValue ? this.value : undefined
    };
  }
}

class EnterpriseRuntimeRegistry {
  constructor(options = {}) {
    this.version = REGISTRY_VERSION;
    this.name = options.name || 'EnterpriseRuntimeRegistry';

    this.container = options.container || null;
    this.scope = options.scope || null;
    this.lifecycle = options.lifecycle || null;
    this.scheduler = options.scheduler || null;
    this.monitor = options.monitor || null;
    this.events = options.events || null;
    this.metrics = options.metrics || null;
    this.diagnostics = options.diagnostics || null;
    this.security = options.security || null;
    this.persistence = options.persistence || null;
    this.serviceDiscovery = options.serviceDiscovery || null;
    this.logger = options.logger || console;
    this.audit = options.audit || null;

    this.entries = new Map();
    this.namespaces = new Map();
    this.indexes = {
      byType: new Map(),
      byTag: new Map(),
      byOwner: new Map(),
      byScope: new Map(),
      byVisibility: new Map(),
      byStatus: new Map()
    };

    this.state = {
      createdAt: now(),
      startedAt: null,
      stoppedAt: null,
      active: false,
      disposed: false
    };

    this.counters = {
      registered: 0,
      updated: 0,
      removed: 0,
      resolved: 0,
      missed: 0,
      denied: 0,
      errors: 0,
      snapshots: 0
    };

    this.createNamespace(GLOBAL_NAMESPACE, {
      description: 'Global runtime registry namespace',
      system: true
    });

    this.createNamespace(DEFAULT_NAMESPACE, {
      description: 'Default runtime registry namespace',
      system: true
    });
  }

  start() {
    this.assertNotDisposed();
    if (this.state.active) return this;

    this.state.active = true;
    this.state.startedAt = now();

    this.emit(RegistryEventType.UPDATED, {
      registry: this.name,
      active: true
    });

    this.log('info', 'Enterprise Runtime Registry started.');
    return this;
  }

  stop() {
    if (!this.state.active) return this;

    this.state.active = false;
    this.state.stoppedAt = now();

    this.emit(RegistryEventType.UPDATED, {
      registry: this.name,
      active: false
    });

    this.log('info', 'Enterprise Runtime Registry stopped.');
    return this;
  }

  dispose() {
    if (this.state.disposed) return;

    for (const entry of this.entries.values()) {
      entry.dispose();
    }

    this.entries.clear();
    this.namespaces.clear();
    this.clearIndexes();

    this.state.active = false;
    this.state.disposed = true;
    this.state.stoppedAt = now();

    this.emit(RegistryEventType.CLEARED, {
      registry: this.name,
      disposed: true
    });
  }

  createNamespace(namespace, metadata = {}) {
    this.assertNotDisposed();

    const name = normalizeNamespace(namespace);
    if (!this.namespaces.has(name)) {
      this.namespaces.set(name, {
        name,
        metadata: Object.freeze({ ...metadata }),
        createdAt: now(),
        updatedAt: now(),
        size: 0
      });

      this.emit(RegistryEventType.NAMESPACE_CREATED, {
        namespace: name,
        metadata
      });
    }

    return this.namespaces.get(name);
  }

  removeNamespace(namespace, { force = false } = {}) {
    this.assertNotDisposed();

    const name = normalizeNamespace(namespace);
    const ns = this.namespaces.get(name);

    if (!ns) return false;
    if (ns.metadata?.system) {
      throw new Error(`[EnterpriseRuntimeRegistry] Cannot remove system namespace "${name}".`);
    }

    const entries = this.findByNamespace(name);
    if (entries.length && !force) {
      throw new Error(`[EnterpriseRuntimeRegistry] Namespace "${name}" is not empty.`);
    }

    for (const entry of entries) {
      this.unregister(entry.key, { namespace: name });
    }

    this.namespaces.delete(name);

    this.emit(RegistryEventType.NAMESPACE_REMOVED, {
      namespace: name
    });

    return true;
  }

  register(key, valueOrConfig, maybeOptions = {}) {
    this.assertNotDisposed();

    const config = this.normalizeRegisterConfig(key, valueOrConfig, maybeOptions);
    const entry = new EnterpriseRuntimeRegistryEntry(config);

    this.authorize('register', entry);

    if (!this.namespaces.has(entry.namespace)) {
      this.createNamespace(entry.namespace);
    }

    const previous = this.entries.get(entry.id);
    if (previous) {
      this.removeFromIndexes(previous);
    }

    this.entries.set(entry.id, entry);
    this.addToIndexes(entry);
    this.refreshNamespaceSize(entry.namespace);

    if (previous) {
      this.counters.updated += 1;
      this.emit(RegistryEventType.UPDATED, {
        entry: entry.toJSON(),
        previous: previous.toJSON()
      });
    } else {
      this.counters.registered += 1;
      this.emit(RegistryEventType.REGISTERED, {
        entry: entry.toJSON()
      });
    }

    this.recordMetric('registry.entries.total', this.entries.size);
    this.recordMetric('registry.registered.total', this.counters.registered);

    this.auditLog('registry.register', entry);

    return entry;
  }

  registerService(key, service, options = {}) {
    return this.register(key, service, {
      ...options,
      type: RegistryEntryType.SERVICE
    });
  }

  registerComponent(key, component, options = {}) {
    return this.register(key, component, {
      ...options,
      type: RegistryEntryType.COMPONENT
    });
  }

  registerObject(key, object, options = {}) {
    return this.register(key, object, {
      ...options,
      type: RegistryEntryType.OBJECT
    });
  }

  registerFactory(key, factory, options = {}) {
    return this.register(key, {
      factory,
      lazy: options.lazy !== false,
      singleton: options.singleton !== false
    }, {
      ...options,
      type: options.type || RegistryEntryType.FACTORY
    });
  }

  update(key, patch = {}, options = {}) {
    this.assertNotDisposed();

    const namespace = normalizeNamespace(options.namespace);
    const id = createRegistryId(namespace, key);
    const entry = this.entries.get(id);

    if (!entry) {
      this.counters.missed += 1;
      this.emit(RegistryEventType.MISSED, { key, namespace, operation: 'update' });
      return null;
    }

    this.authorize('update', entry);

    this.removeFromIndexes(entry);
    entry.update(patch);
    this.addToIndexes(entry);

    this.counters.updated += 1;

    this.emit(RegistryEventType.UPDATED, {
      entry: entry.toJSON()
    });

    this.auditLog('registry.update', entry);

    return entry;
  }

  unregister(key, options = {}) {
    this.assertNotDisposed();

    const namespace = normalizeNamespace(options.namespace);
    const id = createRegistryId(namespace, key);
    const entry = this.entries.get(id);

    if (!entry) {
      this.counters.missed += 1;
      this.emit(RegistryEventType.MISSED, { key, namespace, operation: 'unregister' });
      return false;
    }

    this.authorize('unregister', entry);

    this.entries.delete(id);
    this.removeFromIndexes(entry);
    entry.dispose();
    this.refreshNamespaceSize(namespace);

    this.counters.removed += 1;

    this.emit(RegistryEventType.REMOVED, {
      entry: entry.toJSON()
    });

    this.recordMetric('registry.entries.total', this.entries.size);
    this.auditLog('registry.unregister', entry);

    return true;
  }

  get(key, options = {}) {
    const namespace = normalizeNamespace(options.namespace);
    return this.entries.get(createRegistryId(namespace, key)) || null;
  }

  has(key, options = {}) {
    return Boolean(this.get(key, options));
  }

  async resolve(key, options = {}) {
    this.assertNotDisposed();

    const namespace = normalizeNamespace(options.namespace);
    const id = createRegistryId(namespace, key);
    const entry = this.entries.get(id);

    if (!entry) {
      this.counters.missed += 1;
      this.emit(RegistryEventType.MISSED, { key, namespace, operation: 'resolve' });
      this.recordMetric('registry.lookup.missed.total', this.counters.missed);
      return options.defaultValue;
    }

    this.authorize('resolve', entry);

    const startedAt = now();

    try {
      const value = await entry.resolve({
        registry: this,
        container: this.container,
        scope: this.scope,
        lifecycle: this.lifecycle,
        scheduler: this.scheduler,
        monitor: this.monitor,
        events: this.events,
        metrics: this.metrics,
        diagnostics: this.diagnostics,
        security: this.security,
        persistence: this.persistence,
        serviceDiscovery: this.serviceDiscovery,
        options
      });

      this.counters.resolved += 1;

      this.emit(RegistryEventType.RESOLVED, {
        entry: entry.toJSON(),
        durationMs: now() - startedAt
      });

      this.recordMetric('registry.lookup.resolved.total', this.counters.resolved);
      this.recordMetric('registry.lookup.duration.ms', now() - startedAt);

      return value;
    } catch (error) {
      this.counters.errors += 1;
      this.reportDiagnostic('error', 'Registry resolution failed.', {
        key,
        namespace,
        error: error?.message || String(error)
      });
      throw error;
    }
  }

  lookup(query = {}) {
    this.assertNotDisposed();

    let results = [...this.entries.values()];

    if (query.namespace) {
      const namespace = normalizeNamespace(query.namespace);
      results = results.filter(entry => entry.namespace === namespace);
    }

    if (query.type) {
      results = results.filter(entry => entry.type === query.type);
    }

    if (query.visibility) {
      results = results.filter(entry => entry.visibility === query.visibility);
    }

    if (query.status) {
      results = results.filter(entry => entry.status === query.status);
    }

    if (query.owner) {
      results = results.filter(entry => entry.owner === query.owner);
    }

    if (query.scopeId) {
      results = results.filter(entry => entry.scopeId === query.scopeId);
    }

    if (query.tag) {
      results = results.filter(entry => entry.tags.includes(query.tag));
    }

    if (Array.isArray(query.tags) && query.tags.length) {
      results = results.filter(entry => query.tags.every(tag => entry.tags.includes(tag)));
    }

    if (query.metadata && typeof query.metadata === 'object') {
      results = results.filter(entry => {
        return Object.entries(query.metadata).every(([key, value]) => entry.metadata?.[key] === value);
      });
    }

    if (query.search) {
      const term = safeString(query.search).toLowerCase();
      results = results.filter(entry => {
        return (
          entry.key.toLowerCase().includes(term) ||
          entry.id.toLowerCase().includes(term) ||
          entry.namespace.toLowerCase().includes(term) ||
          entry.tags.some(tag => tag.toLowerCase().includes(term))
        );
      });
    }

    if (query.limit && Number.isFinite(query.limit)) {
      results = results.slice(0, Math.max(0, query.limit));
    }

    return results;
  }

  findByNamespace(namespace) {
    const name = normalizeNamespace(namespace);
    return [...this.entries.values()].filter(entry => entry.namespace === name);
  }

  findByType(type) {
    return this.getIndexValues(this.indexes.byType, type);
  }

  findByTag(tag) {
    return this.getIndexValues(this.indexes.byTag, tag);
  }

  findByOwner(owner) {
    return this.getIndexValues(this.indexes.byOwner, owner);
  }

  findByScope(scopeId) {
    return this.getIndexValues(this.indexes.byScope, scopeId);
  }

  findServices(query = {}) {
    return this.lookup({ ...query, type: RegistryEntryType.SERVICE });
  }

  findComponents(query = {}) {
    return this.lookup({ ...query, type: RegistryEntryType.COMPONENT });
  }

  exposeToServiceDiscovery() {
    if (!this.serviceDiscovery) return 0;

    let count = 0;

    for (const entry of this.entries.values()) {
      if (
        entry.status === RegistryStatus.ACTIVE &&
        entry.visibility === RegistryVisibility.PUBLIC &&
        entry.type === RegistryEntryType.SERVICE
      ) {
        if (typeof this.serviceDiscovery.register === 'function') {
          this.serviceDiscovery.register(entry.key, {
            id: entry.id,
            namespace: entry.namespace,
            metadata: entry.metadata,
            tags: entry.tags,
            resolve: () => this.resolve(entry.key, { namespace: entry.namespace })
          });
          count += 1;
        }
      }
    }

    return count;
  }

  integrateContainer(container = this.container) {
    if (!container) return 0;

    let count = 0;

    for (const entry of this.findServices()) {
      if (typeof container.register === 'function') {
        container.register(entry.key, () => this.resolve(entry.key, { namespace: entry.namespace }), {
          lifetime: entry.singleton ? 'singleton' : 'transient',
          metadata: entry.metadata
        });
        count += 1;
      }
    }

    return count;
  }

  createSnapshot(options = {}) {
    this.assertNotDisposed();

    const snapshot = {
      version: this.version,
      name: this.name,
      createdAt: now(),
      state: { ...this.state },
      counters: { ...this.counters },
      namespaces: [...this.namespaces.values()].map(ns => ({
        ...ns,
        metadata: { ...ns.metadata }
      })),
      entries: [...this.entries.values()].map(entry => entry.toJSON({
        includeValue: Boolean(options.includeValues)
      }))
    };

    this.counters.snapshots += 1;

    this.emit(RegistryEventType.SNAPSHOT_CREATED, {
      registry: this.name,
      entries: snapshot.entries.length
    });

    return snapshot;
  }

  restoreSnapshot(snapshot = {}, options = {}) {
    this.assertNotDisposed();

    if (!snapshot || !Array.isArray(snapshot.entries)) {
      throw new Error('[EnterpriseRuntimeRegistry] Invalid registry snapshot.');
    }

    if (options.clear !== false) {
      this.clear();
    }

    if (Array.isArray(snapshot.namespaces)) {
      for (const ns of snapshot.namespaces) {
        this.createNamespace(ns.name, ns.metadata || {});
      }
    }

    for (const raw of snapshot.entries) {
      this.register(raw.key, {
        value: raw.value,
        lazy: raw.lazy,
        singleton: raw.singleton
      }, {
        namespace: raw.namespace,
        type: raw.type,
        visibility: raw.visibility,
        status: raw.status,
        tags: raw.tags,
        metadata: raw.metadata,
        owner: raw.owner,
        scopeId: raw.scopeId,
        lifecycle: raw.lifecycle,
        permissions: raw.permissions
      });
    }

    this.emit(RegistryEventType.SNAPSHOT_RESTORED, {
      registry: this.name,
      entries: snapshot.entries.length
    });

    return this;
  }

  async persist(adapter = this.persistence, options = {}) {
    if (!adapter) return false;

    const snapshot = this.createSnapshot(options);

    if (typeof adapter.save === 'function') {
      await adapter.save(options.key || 'enterprise-runtime-registry', snapshot);
      return true;
    }

    if (typeof adapter.set === 'function') {
      await adapter.set(options.key || 'enterprise-runtime-registry', snapshot);
      return true;
    }

    return false;
  }

  async hydrate(adapter = this.persistence, options = {}) {
    if (!adapter) return false;

    let snapshot = null;

    if (typeof adapter.load === 'function') {
      snapshot = await adapter.load(options.key || 'enterprise-runtime-registry');
    } else if (typeof adapter.get === 'function') {
      snapshot = await adapter.get(options.key || 'enterprise-runtime-registry');
    }

    if (!snapshot) return false;

    this.restoreSnapshot(snapshot, {
      clear: options.clear !== false
    });

    return true;
  }

  clear(options = {}) {
    this.assertNotDisposed();

    const includeSystemNamespaces = Boolean(options.includeSystemNamespaces);

    for (const entry of this.entries.values()) {
      entry.dispose();
    }

    this.entries.clear();
    this.clearIndexes();

    for (const [name, ns] of [...this.namespaces.entries()]) {
      if (!ns.metadata?.system || includeSystemNamespaces) {
        this.namespaces.delete(name);
      } else {
        ns.size = 0;
        ns.updatedAt = now();
      }
    }

    this.emit(RegistryEventType.CLEARED, {
      registry: this.name
    });

    this.recordMetric('registry.entries.total', 0);

    return this;
  }

  getMetrics() {
    return {
      version: this.version,
      name: this.name,
      active: this.state.active,
      disposed: this.state.disposed,
      entries: this.entries.size,
      namespaces: this.namespaces.size,
      counters: { ...this.counters },
      indexes: {
        byType: this.indexes.byType.size,
        byTag: this.indexes.byTag.size,
        byOwner: this.indexes.byOwner.size,
        byScope: this.indexes.byScope.size,
        byVisibility: this.indexes.byVisibility.size,
        byStatus: this.indexes.byStatus.size
      }
    };
  }

  diagnose() {
    const issues = [];

    for (const entry of this.entries.values()) {
      if (entry.status === RegistryStatus.FAILED) {
        issues.push({
          severity: 'error',
          code: 'REGISTRY_ENTRY_FAILED',
          entryId: entry.id,
          message: `Registry entry "${entry.id}" is marked as failed.`
        });
      }

      if (entry.errorCount > 0) {
        issues.push({
          severity: 'warning',
          code: 'REGISTRY_ENTRY_ERRORS',
          entryId: entry.id,
          message: `Registry entry "${entry.id}" has ${entry.errorCount} resolution error(s).`
        });
      }

      if (!this.namespaces.has(entry.namespace)) {
        issues.push({
          severity: 'error',
          code: 'REGISTRY_NAMESPACE_MISSING',
          entryId: entry.id,
          message: `Entry "${entry.id}" points to missing namespace "${entry.namespace}".`
        });
      }
    }

    const report = {
      registry: this.name,
      version: this.version,
      timestamp: now(),
      healthy: issues.every(issue => issue.severity !== 'error'),
      issues,
      metrics: this.getMetrics()
    };

    this.reportDiagnostic(report.healthy ? 'info' : 'warning', 'Registry diagnostics completed.', report);

    return report;
  }

  normalizeRegisterConfig(key, valueOrConfig, options = {}) {
    const namespace = normalizeNamespace(options.namespace || valueOrConfig?.namespace);

    const configLike =
      valueOrConfig &&
      typeof valueOrConfig === 'object' &&
      (
        Object.prototype.hasOwnProperty.call(valueOrConfig, 'value') ||
        Object.prototype.hasOwnProperty.call(valueOrConfig, 'factory') ||
        Object.prototype.hasOwnProperty.call(valueOrConfig, 'lazy') ||
        Object.prototype.hasOwnProperty.call(valueOrConfig, 'singleton')
      );

    const value = configLike && Object.prototype.hasOwnProperty.call(valueOrConfig, 'value')
      ? valueOrConfig.value
      : valueOrConfig;

    const factory = configLike ? valueOrConfig.factory : null;

    return {
      id: options.id,
      key,
      namespace,
      type: options.type || valueOrConfig?.type || RegistryEntryType.UNKNOWN,
      value,
      factory,
      lazy: options.lazy ?? valueOrConfig?.lazy ?? Boolean(factory),
      singleton: options.singleton ?? valueOrConfig?.singleton ?? true,
      visibility: options.visibility || valueOrConfig?.visibility || RegistryVisibility.INTERNAL,
      status: options.status || valueOrConfig?.status || RegistryStatus.ACTIVE,
      tags: options.tags || valueOrConfig?.tags || [],
      metadata: {
        ...(valueOrConfig?.metadata || {}),
        ...(options.metadata || {})
      },
      owner: options.owner || valueOrConfig?.owner || null,
      scopeId: options.scopeId || valueOrConfig?.scopeId || null,
      lifecycle: options.lifecycle || valueOrConfig?.lifecycle || null,
      permissions: {
        ...(valueOrConfig?.permissions || {}),
        ...(options.permissions || {})
      }
    };
  }

  authorize(action, entry) {
    if (!this.security) return true;

    const payload = {
      action,
      resource: 'runtime-registry',
      entry: entry.toJSON(),
      permissions: entry.permissions
    };

    let allowed = true;

    if (typeof this.security.authorize === 'function') {
      allowed = this.security.authorize(payload);
    } else if (typeof this.security.can === 'function') {
      allowed = this.security.can(action, payload);
    }

    if (allowed === false) {
      this.counters.denied += 1;

      this.emit(RegistryEventType.SECURITY_DENIED, {
        action,
        entry: entry.toJSON()
      });

      this.recordMetric('registry.security.denied.total', this.counters.denied);

      throw new Error(`[EnterpriseRuntimeRegistry] Security denied registry action "${action}" for "${entry.id}".`);
    }

    return true;
  }

  addToIndexes(entry) {
    this.indexAdd(this.indexes.byType, entry.type, entry);
    this.indexAdd(this.indexes.byVisibility, entry.visibility, entry);
    this.indexAdd(this.indexes.byStatus, entry.status, entry);

    if (entry.owner) this.indexAdd(this.indexes.byOwner, entry.owner, entry);
    if (entry.scopeId) this.indexAdd(this.indexes.byScope, entry.scopeId, entry);

    for (const tag of entry.tags) {
      this.indexAdd(this.indexes.byTag, tag, entry);
    }
  }

  removeFromIndexes(entry) {
    this.indexRemove(this.indexes.byType, entry.type, entry);
    this.indexRemove(this.indexes.byVisibility, entry.visibility, entry);
    this.indexRemove(this.indexes.byStatus, entry.status, entry);

    if (entry.owner) this.indexRemove(this.indexes.byOwner, entry.owner, entry);
    if (entry.scopeId) this.indexRemove(this.indexes.byScope, entry.scopeId, entry);

    for (const tag of entry.tags) {
      this.indexRemove(this.indexes.byTag, tag, entry);
    }
  }

  indexAdd(index, key, entry) {
    const normalized = safeString(key);
    if (!normalized) return;

    if (!index.has(normalized)) {
      index.set(normalized, new Set());
    }

    index.get(normalized).add(entry.id);
  }

  indexRemove(index, key, entry) {
    const normalized = safeString(key);
    if (!normalized || !index.has(normalized)) return;

    const bucket = index.get(normalized);
    bucket.delete(entry.id);

    if (!bucket.size) {
      index.delete(normalized);
    }
  }

  getIndexValues(index, key) {
    const ids = index.get(safeString(key));
    if (!ids) return [];
    return [...ids].map(id => this.entries.get(id)).filter(Boolean);
  }

  clearIndexes() {
    for (const index of Object.values(this.indexes)) {
      index.clear();
    }
  }

  refreshNamespaceSize(namespace) {
    const name = normalizeNamespace(namespace);
    const ns = this.namespaces.get(name);
    if (!ns) return;

    ns.size = this.findByNamespace(name).length;
    ns.updatedAt = now();
  }

  emit(type, payload = {}) {
    const event = {
      type,
      source: this.name,
      timestamp: now(),
      payload
    };

    if (this.events) {
      if (typeof this.events.emit === 'function') {
        this.events.emit(type, event);
      } else if (typeof this.events.publish === 'function') {
        this.events.publish(type, event);
      }
    }

    return event;
  }

  recordMetric(name, value, metadata = {}) {
    if (!this.metrics) return;

    if (typeof this.metrics.record === 'function') {
      this.metrics.record(name, value, metadata);
    } else if (typeof this.metrics.increment === 'function' && typeof value === 'number') {
      this.metrics.increment(name, value, metadata);
    }
  }

  reportDiagnostic(severity, message, details = {}) {
    const diagnostic = {
      severity,
      message,
      details,
      timestamp: now(),
      source: this.name
    };

    if (this.diagnostics) {
      if (typeof this.diagnostics.report === 'function') {
        this.diagnostics.report(diagnostic);
      } else if (typeof this.diagnostics.capture === 'function') {
        this.diagnostics.capture(diagnostic);
      }
    }

    this.emit(RegistryEventType.DIAGNOSTIC_REPORTED, diagnostic);

    return diagnostic;
  }

  auditLog(action, entry) {
    if (!this.audit) return;

    const record = {
      action,
      timestamp: now(),
      source: this.name,
      entry: entry.toJSON()
    };

    if (typeof this.audit.record === 'function') {
      this.audit.record(record);
    } else if (typeof this.audit.log === 'function') {
      this.audit.log(record);
    }
  }

  log(level, message, details = {}) {
    const logger = this.logger || console;
    const fn = typeof logger[level] === 'function' ? logger[level] : logger.log;

    if (typeof fn === 'function') {
      fn.call(logger, `[${this.name}] ${message}`, details);
    }
  }

  assertNotDisposed() {
    if (this.state.disposed) {
      throw new Error('[EnterpriseRuntimeRegistry] Registry has been disposed.');
    }
  }
}

function createEnterpriseRuntimeRegistry(options = {}) {
  return new EnterpriseRuntimeRegistry(options);
}

module.exports = {
  REGISTRY_VERSION,
  DEFAULT_NAMESPACE,
  GLOBAL_NAMESPACE,
  RegistryEntryType,
  RegistryEventType,
  RegistryVisibility,
  RegistryStatus,
  EnterpriseRuntimeRegistryEntry,
  EnterpriseRuntimeRegistry,
  createEnterpriseRuntimeRegistry
};