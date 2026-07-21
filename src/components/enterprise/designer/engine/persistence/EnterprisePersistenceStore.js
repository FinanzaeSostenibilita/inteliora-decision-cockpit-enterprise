/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Store
 *
 * Enterprise-grade persistence state store for designer persistence workflows.
 */

export class EnterprisePersistenceStore {
  constructor(options = {}) {
    this.namespace = options.namespace || 'inteliora.enterprise.persistence';
    this.maxSnapshots = Number.isFinite(options.maxSnapshots) ? options.maxSnapshots : 100;
    this.maxCacheEntries = Number.isFinite(options.maxCacheEntries) ? options.maxCacheEntries : 250;
    this.enableLocalStorage = options.enableLocalStorage !== false;
    this.storageKey = `${this.namespace}.store`;

    this.state = this.createInitialState();
    this.listeners = new Map();
    this.cache = new Map();
    this.snapshots = [];
    this.locks = new Map();

    this.restore();
  }

  createInitialState() {
    return Object.freeze({
      initialized: true,
      dirty: false,
      saving: false,
      loading: false,
      lastSavedAt: null,
      lastLoadedAt: null,
      lastError: null,
      activeDocumentId: null,
      activeVersion: null,
      revision: 0,
      metadata: Object.freeze({}),
    });
  }

  getState() {
    return this.deepFreeze(this.clone(this.state));
  }

  setState(patch = {}, source = 'system') {
    const previous = this.state;

    this.state = this.deepFreeze({
      ...previous,
      ...patch,
      revision: previous.revision + 1,
    });

    this.persist();
    this.emit('state:changed', {
      source,
      previous,
      current: this.state,
    });

    return this.getState();
  }

  markDirty(metadata = {}) {
    return this.setState({
      dirty: true,
      metadata: this.deepFreeze({
        ...this.state.metadata,
        ...metadata,
      }),
    }, 'dirty');
  }

  markClean(metadata = {}) {
    return this.setState({
      dirty: false,
      saving: false,
      lastSavedAt: new Date().toISOString(),
      lastError: null,
      metadata: this.deepFreeze({
        ...this.state.metadata,
        ...metadata,
      }),
    }, 'clean');
  }

  beginSave(documentId = null) {
    return this.setState({
      saving: true,
      lastError: null,
      activeDocumentId: documentId || this.state.activeDocumentId,
    }, 'save:start');
  }

  endSave(version = null, metadata = {}) {
    return this.setState({
      saving: false,
      dirty: false,
      activeVersion: version || this.state.activeVersion,
      lastSavedAt: new Date().toISOString(),
      lastError: null,
      metadata: this.deepFreeze({
        ...this.state.metadata,
        ...metadata,
      }),
    }, 'save:end');
  }

  beginLoad(documentId = null) {
    return this.setState({
      loading: true,
      lastError: null,
      activeDocumentId: documentId || this.state.activeDocumentId,
    }, 'load:start');
  }

  endLoad(version = null, metadata = {}) {
    return this.setState({
      loading: false,
      dirty: false,
      activeVersion: version || this.state.activeVersion,
      lastLoadedAt: new Date().toISOString(),
      lastError: null,
      metadata: this.deepFreeze({
        ...this.state.metadata,
        ...metadata,
      }),
    }, 'load:end');
  }

  fail(error, source = 'error') {
    return this.setState({
      saving: false,
      loading: false,
      lastError: this.normalizeError(error),
    }, source);
  }

  setActiveDocument(documentId, version = null) {
    return this.setState({
      activeDocumentId: documentId,
      activeVersion: version,
      dirty: false,
      lastError: null,
    }, 'document:active');
  }

  createSnapshot(payload, metadata = {}) {
    const snapshot = this.deepFreeze({
      id: this.createId('snapshot'),
      documentId: metadata.documentId || this.state.activeDocumentId,
      version: metadata.version || this.state.activeVersion,
      revision: this.state.revision,
      createdAt: new Date().toISOString(),
      metadata: this.deepFreeze({ ...metadata }),
      payload: this.deepFreeze(this.clone(payload)),
    });

    this.snapshots.unshift(snapshot);

    if (this.snapshots.length > this.maxSnapshots) {
      this.snapshots.length = this.maxSnapshots;
    }

    this.persist();
    this.emit('snapshot:created', snapshot);

    return snapshot;
  }

  getSnapshot(snapshotId) {
    const snapshot = this.snapshots.find(item => item.id === snapshotId);
    return snapshot ? this.clone(snapshot) : null;
  }

  listSnapshots(documentId = null) {
    const items = documentId
      ? this.snapshots.filter(item => item.documentId === documentId)
      : this.snapshots;

    return this.clone(items);
  }

  removeSnapshot(snapshotId) {
    const index = this.snapshots.findIndex(item => item.id === snapshotId);

    if (index === -1) {
      return false;
    }

    const [removed] = this.snapshots.splice(index, 1);

    this.persist();
    this.emit('snapshot:removed', removed);

    return true;
  }

  clearSnapshots(documentId = null) {
    const before = this.snapshots.length;

    this.snapshots = documentId
      ? this.snapshots.filter(item => item.documentId !== documentId)
      : [];

    const removed = before - this.snapshots.length;

    this.persist();
    this.emit('snapshot:cleared', {
      documentId,
      removed,
    });

    return removed;
  }

  putCache(key, value, metadata = {}) {
    if (!key) {
      throw new Error('EnterprisePersistenceStore.putCache requires a valid key.');
    }

    const entry = this.deepFreeze({
      key,
      value: this.deepFreeze(this.clone(value)),
      metadata: this.deepFreeze({ ...metadata }),
      createdAt: new Date().toISOString(),
      accessedAt: new Date().toISOString(),
      hits: 0,
    });

    this.cache.set(key, entry);
    this.enforceCacheLimit();
    this.emit('cache:put', { key, metadata });

    return this.clone(entry);
  }

  getCache(key) {
    const entry = this.cache.get(key);

    if (!entry) {
      this.emit('cache:miss', { key });
      return null;
    }

    const updated = this.deepFreeze({
      ...entry,
      accessedAt: new Date().toISOString(),
      hits: entry.hits + 1,
    });

    this.cache.set(key, updated);
    this.emit('cache:hit', { key });

    return this.clone(updated.value);
  }

  hasCache(key) {
    return this.cache.has(key);
  }

  removeCache(key) {
    const removed = this.cache.delete(key);

    if (removed) {
      this.emit('cache:removed', { key });
    }

    return removed;
  }

  clearCache() {
    const size = this.cache.size;
    this.cache.clear();
    this.emit('cache:cleared', { removed: size });
    return size;
  }

  acquireLock(resourceId, owner = 'system', ttlMs = 30000) {
    if (!resourceId) {
      throw new Error('EnterprisePersistenceStore.acquireLock requires a resourceId.');
    }

    const now = Date.now();
    const existing = this.locks.get(resourceId);

    if (existing && existing.expiresAt > now) {
      return {
        acquired: false,
        lock: this.clone(existing),
      };
    }

    const lock = this.deepFreeze({
      id: this.createId('lock'),
      resourceId,
      owner,
      createdAt: new Date(now).toISOString(),
      expiresAt: now + ttlMs,
    });

    this.locks.set(resourceId, lock);
    this.emit('lock:acquired', lock);

    return {
      acquired: true,
      lock: this.clone(lock),
    };
  }

  releaseLock(resourceId, owner = null) {
    const lock = this.locks.get(resourceId);

    if (!lock) {
      return false;
    }

    if (owner && lock.owner !== owner) {
      return false;
    }

    this.locks.delete(resourceId);
    this.emit('lock:released', lock);

    return true;
  }

  isLocked(resourceId) {
    const lock = this.locks.get(resourceId);

    if (!lock) {
      return false;
    }

    if (lock.expiresAt <= Date.now()) {
      this.locks.delete(resourceId);
      this.emit('lock:expired', lock);
      return false;
    }

    return true;
  }

  subscribe(event, handler) {
    if (typeof handler !== 'function') {
      throw new Error('EnterprisePersistenceStore.subscribe requires a function handler.');
    }

    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event).add(handler);

    return () => this.unsubscribe(event, handler);
  }

  unsubscribe(event, handler) {
    const handlers = this.listeners.get(event);

    if (!handlers) {
      return false;
    }

    return handlers.delete(handler);
  }

  emit(event, payload = {}) {
    const handlers = this.listeners.get(event);
    const wildcardHandlers = this.listeners.get('*');

    const eventPayload = this.deepFreeze({
      event,
      payload,
      timestamp: new Date().toISOString(),
      state: this.state,
    });

    if (handlers) {
      handlers.forEach(handler => handler(eventPayload));
    }

    if (wildcardHandlers) {
      wildcardHandlers.forEach(handler => handler(eventPayload));
    }
  }

  reset() {
    this.state = this.createInitialState();
    this.cache.clear();
    this.snapshots = [];
    this.locks.clear();

    this.persist();
    this.emit('store:reset', this.state);

    return this.getState();
  }

  serialize() {
    return {
      state: this.clone(this.state),
      snapshots: this.clone(this.snapshots),
      cache: Array.from(this.cache.entries()).map(([key, value]) => [key, this.clone(value)]),
    };
  }

  hydrate(serialized = {}) {
    if (serialized.state) {
      this.state = this.deepFreeze({
        ...this.createInitialState(),
        ...serialized.state,
      });
    }

    if (Array.isArray(serialized.snapshots)) {
      this.snapshots = serialized.snapshots
        .slice(0, this.maxSnapshots)
        .map(item => this.deepFreeze(this.clone(item)));
    }

    if (Array.isArray(serialized.cache)) {
      this.cache = new Map(
        serialized.cache
          .slice(0, this.maxCacheEntries)
          .map(([key, value]) => [key, this.deepFreeze(this.clone(value))])
      );
    }

    this.persist();
    this.emit('store:hydrated', this.state);

    return this.getState();
  }

  persist() {
    if (!this.enableLocalStorage || !this.canUseLocalStorage()) {
      return false;
    }

    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.serialize()));
      return true;
    } catch (error) {
      this.emit('store:persist_failed', this.normalizeError(error));
      return false;
    }
  }

  restore() {
    if (!this.enableLocalStorage || !this.canUseLocalStorage()) {
      return false;
    }

    try {
      const raw = window.localStorage.getItem(this.storageKey);

      if (!raw) {
        return false;
      }

      const parsed = JSON.parse(raw);
      this.hydrate(parsed);

      return true;
    } catch (error) {
      this.emit('store:restore_failed', this.normalizeError(error));
      return false;
    }
  }

  enforceCacheLimit() {
    if (this.cache.size <= this.maxCacheEntries) {
      return;
    }

    const entries = Array.from(this.cache.entries())
      .sort((a, b) => {
        const aTime = new Date(a[1].accessedAt || a[1].createdAt).getTime();
        const bTime = new Date(b[1].accessedAt || b[1].createdAt).getTime();
        return aTime - bTime;
      });

    while (entries.length && this.cache.size > this.maxCacheEntries) {
      const [key] = entries.shift();
      this.cache.delete(key);
    }
  }

  normalizeError(error) {
    if (!error) {
      return {
        name: 'UnknownError',
        message: 'Unknown persistence error.',
      };
    }

    if (typeof error === 'string') {
      return {
        name: 'Error',
        message: error,
      };
    }

    return {
      name: error.name || 'Error',
      message: error.message || String(error),
      stack: error.stack || null,
      code: error.code || null,
    };
  }

  createId(prefix = 'id') {
    const random = Math.random().toString(36).slice(2, 10);
    const time = Date.now().toString(36);
    return `${prefix}_${time}_${random}`;
  }

  clone(value) {
    if (value === null || typeof value !== 'object') {
      return value;
    }

    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  deepFreeze(value) {
    if (value === null || typeof value !== 'object' || Object.isFrozen(value)) {
      return value;
    }

    Object.freeze(value);

    Object.keys(value).forEach(key => {
      this.deepFreeze(value[key]);
    });

    return value;
  }

  canUseLocalStorage() {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  }
}

export default EnterprisePersistenceStore;