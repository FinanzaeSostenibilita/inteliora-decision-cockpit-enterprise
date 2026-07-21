/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Clipboard Store
 *
 * Path:
 * src/components/enterprise/designer/engine/clipboard/EnterpriseClipboardStore.js
 */

export class EnterpriseClipboardStore {
  static DEFAULT_CONFIG = Object.freeze({
    namespace: 'inteliora.enterprise.clipboard',
    maxEntries: 250,
    maxHistoryEntries: 100,
    maxCacheEntries: 150,
    maxEntrySizeBytes: 1024 * 1024 * 5,
    defaultExpirationMs: 1000 * 60 * 60 * 24,
    enablePersistence: true,
    enableTelemetry: true,
    enableAudit: true,
    enableIntegrityVerification: true,
    enableConsistencyChecks: true,
    enableRecovery: true,
    enableSessionIsolation: true,
    enableLRU: true,
    storageKey: 'inteliora.enterprise.clipboard.store',
    historyKey: 'inteliora.enterprise.clipboard.history',
    snapshotKey: 'inteliora.enterprise.clipboard.snapshot',
    sessionKey: 'inteliora.enterprise.clipboard.session',
    optimisticLockRetries: 3,
    transactionTimeoutMs: 5000,
    persistenceDebounceMs: 250
  });

  constructor(options = {}) {
    this.config = Object.freeze({
      ...EnterpriseClipboardStore.DEFAULT_CONFIG,
      ...options
    });

    this.state = this.#createInitialState();
    this.cache = new Map();
    this.indexes = this.#createIndexes();
    this.listeners = new Map();
    this.plugins = new Set();
    this.telemetry = this.#createTelemetryState();
    this.auditTrail = [];
    this.persistenceAdapter = options.persistenceAdapter || this.#createDefaultPersistenceAdapter();
    this.serializationHooks = {
      beforeSerialize: [],
      afterDeserialize: []
    };

    this.pendingPersistenceTimer = null;
    this.destroyed = false;

    this.#restoreSession();
    this.#loadPersistedState();
    this.#emit('store:initialized', this.getPublicState());
  }

  /**
   * Returns an immutable public snapshot of the current clipboard state.
   */
  getPublicState() {
    return this.#deepFreeze(this.#clone({
      sessionId: this.state.sessionId,
      version: this.state.version,
      revision: this.state.revision,
      activeEntryId: this.state.activeEntryId,
      totalEntries: this.state.entries.size,
      totalHistory: this.state.history.length,
      metadata: this.state.metadata,
      metrics: this.getMetrics()
    }));
  }

  /**
   * Adds a clipboard entry using transactional immutable state updates.
   */
  addEntry(payload, metadata = {}, options = {}) {
    return this.transaction('clipboard.entry.add', current => {
      const entry = this.#createEntry(payload, metadata, options);
      const entries = new Map(current.entries);
      entries.set(entry.id, entry);

      const history = this.#appendHistory(current.history, {
        action: 'ADD_ENTRY',
        entryId: entry.id,
        timestamp: Date.now(),
        version: current.version + 1
      });

      return {
        ...current,
        entries,
        history,
        activeEntryId: options.makeActive === false ? current.activeEntryId : entry.id,
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });
  }

  /**
   * Adds multiple clipboard entries atomically.
   */
  addEntries(items = [], options = {}) {
    if (!Array.isArray(items)) {
      throw new TypeError('EnterpriseClipboardStore.addEntries expects an array.');
    }

    return this.transaction('clipboard.entries.addMany', current => {
      const entries = new Map(current.entries);
      let activeEntryId = current.activeEntryId;
      const created = [];

      for (const item of items) {
        const entry = this.#createEntry(
          item.payload,
          item.metadata || {},
          item.options || options
        );

        entries.set(entry.id, entry);
        created.push(entry.id);

        if (options.makeActive !== false) {
          activeEntryId = entry.id;
        }
      }

      return {
        ...current,
        entries,
        activeEntryId,
        history: this.#appendHistory(current.history, {
          action: 'ADD_ENTRIES',
          entryIds: created,
          timestamp: Date.now(),
          version: current.version + 1
        }),
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });
  }

  /**
   * Retrieves a clipboard entry by id and refreshes LRU metadata.
   */
  getEntry(entryId, options = {}) {
    this.#assertUsable();

    const entry = this.state.entries.get(entryId);
    if (!entry) return null;

    if (this.#isExpired(entry)) {
      this.removeEntry(entryId, { reason: 'expired' });
      return null;
    }

    if (this.config.enableLRU && options.touch !== false) {
      this.#touchEntry(entryId);
    }

    return this.#deepFreeze(this.#clone(entry));
  }

  /**
   * Returns the active clipboard entry.
   */
  getActiveEntry() {
    if (!this.state.activeEntryId) return null;
    return this.getEntry(this.state.activeEntryId);
  }

  /**
   * Sets the active clipboard entry.
   */
  setActiveEntry(entryId) {
    return this.transaction('clipboard.entry.activate', current => {
      if (!current.entries.has(entryId)) {
        throw new Error(`Clipboard entry not found: ${entryId}`);
      }

      return {
        ...current,
        activeEntryId: entryId,
        history: this.#appendHistory(current.history, {
          action: 'SET_ACTIVE_ENTRY',
          entryId,
          timestamp: Date.now(),
          version: current.version + 1
        }),
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });
  }

  /**
   * Updates an entry atomically using optimistic locking.
   */
  updateEntry(entryId, updater, expectedVersion = null) {
    if (typeof updater !== 'function') {
      throw new TypeError('EnterpriseClipboardStore.updateEntry expects an updater function.');
    }

    return this.transaction('clipboard.entry.update', current => {
      const entry = current.entries.get(entryId);
      if (!entry) {
        throw new Error(`Clipboard entry not found: ${entryId}`);
      }

      if (expectedVersion !== null && entry.version !== expectedVersion) {
        throw new Error(`Optimistic lock failed for clipboard entry: ${entryId}`);
      }

      const updatedEntry = this.#normalizeEntry({
        ...entry,
        ...updater(this.#clone(entry)),
        id: entry.id,
        version: entry.version + 1,
        updatedAt: Date.now(),
        access: {
          ...entry.access,
          updatedAt: Date.now()
        }
      });

      const entries = new Map(current.entries);
      entries.set(entryId, updatedEntry);

      return {
        ...current,
        entries,
        history: this.#appendHistory(current.history, {
          action: 'UPDATE_ENTRY',
          entryId,
          timestamp: Date.now(),
          version: current.version + 1
        }),
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });
  }

  /**
   * Removes one clipboard entry.
   */
  removeEntry(entryId, options = {}) {
    return this.transaction('clipboard.entry.remove', current => {
      if (!current.entries.has(entryId)) return current;

      const entries = new Map(current.entries);
      entries.delete(entryId);

      this.cache.delete(entryId);

      return {
        ...current,
        entries,
        activeEntryId: current.activeEntryId === entryId ? this.#resolveNextActiveId(entries) : current.activeEntryId,
        history: this.#appendHistory(current.history, {
          action: 'REMOVE_ENTRY',
          entryId,
          reason: options.reason || 'manual',
          timestamp: Date.now(),
          version: current.version + 1
        }),
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });
  }

  /**
   * Clears clipboard entries and cache.
   */
  clear(options = {}) {
    return this.transaction('clipboard.clear', current => {
      this.cache.clear();

      return {
        ...current,
        entries: new Map(),
        activeEntryId: null,
        history: options.keepHistory === true
          ? this.#appendHistory(current.history, {
              action: 'CLEAR',
              timestamp: Date.now(),
              version: current.version + 1
            })
          : [],
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });
  }

  /**
   * Creates a named immutable snapshot.
   */
  createSnapshot(label = 'clipboard-snapshot', metadata = {}) {
    this.#assertUsable();

    const snapshot = this.#deepFreeze({
      id: this.#createId('snapshot'),
      label,
      metadata: this.#clone(metadata),
      state: this.#serializeState(this.state),
      checksum: null,
      createdAt: Date.now()
    });

    const completed = {
      ...snapshot,
      checksum: this.#hash(snapshot.state)
    };

    this.state = Object.freeze({
      ...this.state,
      snapshots: new Map(this.state.snapshots).set(completed.id, completed)
    });

    this.#schedulePersistence();
    this.#emit('snapshot:created', completed);
    return completed;
  }

  /**
   * Restores a previously created snapshot.
   */
  restoreSnapshot(snapshotId) {
    const snapshot = this.state.snapshots.get(snapshotId);
    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    if (this.config.enableIntegrityVerification) {
      const checksum = this.#hash(snapshot.state);
      if (checksum !== snapshot.checksum) {
        throw new Error(`Snapshot integrity verification failed: ${snapshotId}`);
      }
    }

    const restored = this.#deserializeState(snapshot.state);

    this.state = Object.freeze({
      ...restored,
      snapshots: this.state.snapshots,
      version: this.state.version + 1,
      revision: this.#nextRevision(),
      updatedAt: Date.now()
    });

    this.#rebuildIndexes();
    this.#schedulePersistence();
    this.#emit('snapshot:restored', { snapshotId });
    return this.getPublicState();
  }

  /**
   * Executes an atomic transaction with optimistic state validation.
   */
  transaction(name, mutator) {
    this.#assertUsable();

    if (typeof mutator !== 'function') {
      throw new TypeError('EnterpriseClipboardStore.transaction expects a mutator function.');
    }

    const startedAt = performance.now();
    const baseRevision = this.state.revision;

    try {
      let nextState = mutator(this.state);

      if (nextState === this.state) {
        return this.getPublicState();
      }

      if (baseRevision !== this.state.revision) {
        throw new Error(`Store revision changed during transaction: ${name}`);
      }

      nextState = this.#normalizeState(nextState);

      if (this.config.enableConsistencyChecks) {
        this.#assertConsistency(nextState);
      }

      this.state = Object.freeze(nextState);
      this.#rebuildIndexes();
      this.#evictIfNeeded();
      this.#expireEntries();
      this.#schedulePersistence();

      const duration = performance.now() - startedAt;
      this.#recordMetric('transactions', 1);
      this.#recordMetric('transactionTimeMs', duration);
      this.#audit('TRANSACTION_COMMITTED', { name, duration });
      this.#emit('transaction:committed', { name, duration, state: this.getPublicState() });

      return this.getPublicState();
    } catch (error) {
      this.#recordMetric('transactionFailures', 1);
      this.#audit('TRANSACTION_FAILED', { name, error: error.message });
      this.#emit('transaction:failed', { name, error });
      throw error;
    }
  }

  /**
   * Exports clipboard state into a portable serialized payload.
   */
  export(options = {}) {
    this.#assertUsable();

    const state = options.includeHistory === false
      ? { ...this.state, history: [] }
      : this.state;

    const serialized = this.#serializeState(state);
    const envelope = {
      type: 'INTELIORA_CLIPBOARD_STORE_EXPORT',
      schemaVersion: 1,
      exportedAt: Date.now(),
      sessionId: this.state.sessionId,
      checksum: this.#hash(serialized),
      payload: serialized
    };

    this.#emit('store:exported', { entries: this.state.entries.size });
    return this.#deepFreeze(envelope);
  }

  /**
   * Imports a previously exported clipboard payload.
   */
  import(envelope, options = {}) {
    this.#assertUsable();

    if (!envelope || envelope.type !== 'INTELIORA_CLIPBOARD_STORE_EXPORT') {
      throw new Error('Invalid clipboard export envelope.');
    }

    if (this.config.enableIntegrityVerification) {
      const checksum = this.#hash(envelope.payload);
      if (checksum !== envelope.checksum) {
        throw new Error('Clipboard import integrity verification failed.');
      }
    }

    const importedState = this.#deserializeState(envelope.payload);

    return this.transaction('clipboard.import', current => {
      const entries = options.merge === true
        ? new Map([...current.entries, ...importedState.entries])
        : importedState.entries;

      return {
        ...current,
        entries,
        activeEntryId: importedState.activeEntryId,
        metadata: {
          ...current.metadata,
          ...importedState.metadata,
          importedAt: Date.now(),
          importedFromSessionId: envelope.sessionId
        },
        history: this.#appendHistory(current.history, {
          action: 'IMPORT',
          merge: options.merge === true,
          timestamp: Date.now(),
          version: current.version + 1
        }),
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });
  }

  /**
   * Registers serialization hooks.
   */
  addSerializationHook(type, hook) {
    if (!this.serializationHooks[type]) {
      throw new Error(`Unknown serialization hook type: ${type}`);
    }

    if (typeof hook !== 'function') {
      throw new TypeError('Serialization hook must be a function.');
    }

    this.serializationHooks[type].push(hook);

    return () => {
      this.serializationHooks[type] = this.serializationHooks[type].filter(item => item !== hook);
    };
  }

  /**
   * Registers a plugin with lifecycle hooks.
   */
  registerPlugin(plugin) {
    if (!plugin || typeof plugin !== 'object') {
      throw new TypeError('Plugin must be an object.');
    }

    this.plugins.add(plugin);

    if (typeof plugin.install === 'function') {
      plugin.install(this);
    }

    this.#emit('plugin:registered', { name: plugin.name || 'anonymous-plugin' });

    return () => this.unregisterPlugin(plugin);
  }

  unregisterPlugin(plugin) {
    if (!this.plugins.has(plugin)) return false;

    if (typeof plugin.uninstall === 'function') {
      plugin.uninstall(this);
    }

    this.plugins.delete(plugin);
    this.#emit('plugin:unregistered', { name: plugin.name || 'anonymous-plugin' });
    return true;
  }

  /**
   * Subscribes to store events.
   */
  on(eventName, listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('Event listener must be a function.');
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(listener);

    return () => this.off(eventName, listener);
  }

  off(eventName, listener) {
    const bucket = this.listeners.get(eventName);
    if (!bucket) return false;
    return bucket.delete(listener);
  }

  /**
   * Returns clipboard history.
   */
  getHistory(limit = this.config.maxHistoryEntries) {
    return this.#deepFreeze(this.#clone(this.state.history.slice(-limit)));
  }

  /**
   * Returns store metrics.
   */
  getMetrics() {
    return this.#deepFreeze({
      ...this.telemetry,
      entries: this.state.entries.size,
      cacheEntries: this.cache.size,
      historyEntries: this.state.history.length,
      snapshots: this.state.snapshots.size,
      indexSizes: {
        byType: this.indexes.byType.size,
        byMime: this.indexes.byMime.size,
        byTag: this.indexes.byTag.size,
        bySession: this.indexes.bySession.size
      }
    });
  }

  /**
   * Performs integrity verification and consistency checks.
   */
  verifyIntegrity() {
    const issues = [];

    for (const [id, entry] of this.state.entries.entries()) {
      const expected = this.#hash({
        id: entry.id,
        payload: entry.payload,
        metadata: entry.metadata,
        createdAt: entry.createdAt
      });

      if (entry.integrity && entry.integrity.checksum !== expected) {
        issues.push({
          type: 'CHECKSUM_MISMATCH',
          entryId: id
        });
      }

      if (this.#isExpired(entry)) {
        issues.push({
          type: 'EXPIRED_ENTRY',
          entryId: id
        });
      }
    }

    try {
      this.#assertConsistency(this.state);
    } catch (error) {
      issues.push({
        type: 'CONSISTENCY_ERROR',
        message: error.message
      });
    }

    const result = {
      ok: issues.length === 0,
      issues,
      checkedAt: Date.now()
    };

    this.#emit('integrity:verified', result);
    return this.#deepFreeze(result);
  }

  /**
   * Attempts automatic recovery by removing invalid or expired entries.
   */
  recover() {
    const report = this.verifyIntegrity();

    if (report.ok) {
      return this.#deepFreeze({
        recovered: true,
        actions: [],
        checkedAt: Date.now()
      });
    }

    const actions = [];

    this.transaction('clipboard.recovery', current => {
      const entries = new Map(current.entries);

      for (const issue of report.issues) {
        if (issue.entryId && entries.has(issue.entryId)) {
          entries.delete(issue.entryId);
          actions.push({
            action: 'REMOVE_ENTRY',
            entryId: issue.entryId,
            reason: issue.type
          });
        }
      }

      return {
        ...current,
        entries,
        activeEntryId: entries.has(current.activeEntryId) ? current.activeEntryId : this.#resolveNextActiveId(entries),
        history: this.#appendHistory(current.history, {
          action: 'RECOVERY',
          actions,
          timestamp: Date.now(),
          version: current.version + 1
        }),
        version: current.version + 1,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      };
    });

    const result = {
      recovered: true,
      actions,
      checkedAt: Date.now()
    };

    this.#emit('store:recovered', result);
    return this.#deepFreeze(result);
  }

  /**
   * Flushes pending persistence immediately.
   */
  flush() {
    if (this.pendingPersistenceTimer) {
      clearTimeout(this.pendingPersistenceTimer);
      this.pendingPersistenceTimer = null;
    }

    this.#persistState();
    return true;
  }

  /**
   * Destroys the store instance.
   */
  destroy() {
    if (this.destroyed) return;

    this.flush();
    this.listeners.clear();
    this.plugins.clear();
    this.cache.clear();
    this.destroyed = true;
  }

  #createInitialState() {
    const now = Date.now();

    return Object.freeze({
      sessionId: this.#createSessionId(),
      version: 1,
      revision: this.#nextRevision(),
      createdAt: now,
      updatedAt: now,
      activeEntryId: null,
      entries: new Map(),
      snapshots: new Map(),
      history: [],
      metadata: {
        namespace: this.config.namespace,
        storeVersion: '2.0.0',
        createdBy: 'EnterpriseClipboardStore'
      }
    });
  }

  #createEntry(payload, metadata = {}, options = {}) {
    const now = Date.now();
    const id = options.id || this.#createId('clip');
    const type = metadata.type || options.type || 'application/inteliora.clipboard';
    const mimeType = metadata.mimeType || options.mimeType || 'application/json';
    const size = this.#estimateSize(payload);

    if (size > this.config.maxEntrySizeBytes) {
      throw new Error(`Clipboard entry exceeds max size: ${size} bytes.`);
    }

    const entry = {
      id,
      version: 1,
      sessionId: this.state.sessionId,
      type,
      mimeType,
      payload: this.#clone(payload),
      metadata: this.#clone(metadata),
      tags: Array.isArray(metadata.tags) ? [...metadata.tags] : [],
      createdAt: now,
      updatedAt: now,
      expiresAt: options.expiresAt || now + (options.expirationMs || this.config.defaultExpirationMs),
      access: {
        createdAt: now,
        updatedAt: now,
        lastAccessedAt: now,
        accessCount: 0,
        lruRank: now
      },
      integrity: null
    };

    entry.integrity = {
      algorithm: 'fnv1a-32',
      checksum: this.#hash({
        id: entry.id,
        payload: entry.payload,
        metadata: entry.metadata,
        createdAt: entry.createdAt
      })
    };

    return this.#normalizeEntry(entry);
  }

  #normalizeEntry(entry) {
    return Object.freeze({
      ...entry,
      metadata: Object.freeze({ ...(entry.metadata || {}) }),
      tags: Object.freeze([...(entry.tags || [])]),
      access: Object.freeze({ ...(entry.access || {}) }),
      integrity: Object.freeze({ ...(entry.integrity || {}) })
    });
  }

  #normalizeState(state) {
    return Object.freeze({
      ...state,
      entries: new Map(state.entries || []),
      snapshots: new Map(state.snapshots || []),
      history: Array.isArray(state.history) ? [...state.history] : [],
      metadata: Object.freeze({ ...(state.metadata || {}) })
    });
  }

  #createIndexes() {
    return {
      byType: new Map(),
      byMime: new Map(),
      byTag: new Map(),
      bySession: new Map(),
      byCreatedAt: []
    };
  }

  #rebuildIndexes() {
    this.indexes = this.#createIndexes();

    for (const entry of this.state.entries.values()) {
      this.#indexValue(this.indexes.byType, entry.type, entry.id);
      this.#indexValue(this.indexes.byMime, entry.mimeType, entry.id);
      this.#indexValue(this.indexes.bySession, entry.sessionId, entry.id);

      for (const tag of entry.tags || []) {
        this.#indexValue(this.indexes.byTag, tag, entry.id);
      }

      this.indexes.byCreatedAt.push([entry.createdAt, entry.id]);
    }

    this.indexes.byCreatedAt.sort((a, b) => a[0] - b[0]);
  }

  #indexValue(index, key, id) {
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(id);
  }

  #appendHistory(history, event) {
    const next = [...history, Object.freeze(event)];
    return next.slice(-this.config.maxHistoryEntries);
  }

  #touchEntry(entryId) {
    const entry = this.state.entries.get(entryId);
    if (!entry) return;

    const touched = this.#normalizeEntry({
      ...entry,
      access: {
        ...entry.access,
        lastAccessedAt: Date.now(),
        accessCount: entry.access.accessCount + 1,
        lruRank: Date.now()
      }
    });

    const entries = new Map(this.state.entries);
    entries.set(entryId, touched);

    this.state = Object.freeze({
      ...this.state,
      entries,
      revision: this.#nextRevision(),
      updatedAt: Date.now()
    });

    this.#schedulePersistence();
  }

  #evictIfNeeded() {
    if (!this.config.enableLRU) return;

    const entries = [...this.state.entries.values()];
    if (entries.length <= this.config.maxEntries) return;

    entries.sort((a, b) => a.access.lruRank - b.access.lruRank);

    const removeCount = entries.length - this.config.maxEntries;
    const removeIds = entries.slice(0, removeCount).map(entry => entry.id);

    const nextEntries = new Map(this.state.entries);
    for (const id of removeIds) {
      nextEntries.delete(id);
      this.cache.delete(id);
    }

    this.state = Object.freeze({
      ...this.state,
      entries: nextEntries,
      activeEntryId: nextEntries.has(this.state.activeEntryId)
        ? this.state.activeEntryId
        : this.#resolveNextActiveId(nextEntries),
      history: this.#appendHistory(this.state.history, {
        action: 'LRU_EVICTION',
        entryIds: removeIds,
        timestamp: Date.now(),
        version: this.state.version
      }),
      updatedAt: Date.now()
    });

    this.#recordMetric('evictions', removeIds.length);
    this.#emit('store:evicted', { entryIds: removeIds });
  }

  #expireEntries() {
    const now = Date.now();
    const expired = [];

    for (const entry of this.state.entries.values()) {
      if (entry.expiresAt && entry.expiresAt <= now) {
        expired.push(entry.id);
      }
    }

    if (expired.length === 0) return;

    const entries = new Map(this.state.entries);
    for (const id of expired) {
      entries.delete(id);
      this.cache.delete(id);
    }

    this.state = Object.freeze({
      ...this.state,
      entries,
      activeEntryId: entries.has(this.state.activeEntryId)
        ? this.state.activeEntryId
        : this.#resolveNextActiveId(entries),
      history: this.#appendHistory(this.state.history, {
        action: 'EXPIRE_ENTRIES',
        entryIds: expired,
        timestamp: now,
        version: this.state.version
      }),
      updatedAt: now
    });

    this.#recordMetric('expiredEntries', expired.length);
    this.#emit('store:expired', { entryIds: expired });
  }

  #isExpired(entry) {
    return Boolean(entry.expiresAt && entry.expiresAt <= Date.now());
  }

  #resolveNextActiveId(entries) {
    const latest = [...entries.values()].sort((a, b) => b.createdAt - a.createdAt)[0];
    return latest ? latest.id : null;
  }

  #serializeState(state) {
    let serializable = {
      ...state,
      entries: [...state.entries.entries()],
      snapshots: [...state.snapshots.entries()]
    };

    for (const hook of this.serializationHooks.beforeSerialize) {
      serializable = hook(serializable) || serializable;
    }

    return this.#clone(serializable);
  }

  #deserializeState(serialized) {
    let data = this.#clone(serialized);

    for (const hook of this.serializationHooks.afterDeserialize) {
      data = hook(data) || data;
    }

    return this.#normalizeState({
      ...data,
      entries: new Map(data.entries || []),
      snapshots: new Map(data.snapshots || [])
    });
  }

  #schedulePersistence() {
    if (!this.config.enablePersistence) return;

    if (this.pendingPersistenceTimer) {
      clearTimeout(this.pendingPersistenceTimer);
    }

    this.pendingPersistenceTimer = setTimeout(() => {
      this.pendingPersistenceTimer = null;
      this.#persistState();
    }, this.config.persistenceDebounceMs);
  }

  #persistState() {
    if (!this.config.enablePersistence || !this.persistenceAdapter) return;

    const envelope = {
      schemaVersion: 1,
      persistedAt: Date.now(),
      state: this.#serializeState(this.state)
    };

    this.persistenceAdapter.set(this.config.storageKey, envelope);
    this.#recordMetric('persistenceWrites', 1);
    this.#emit('store:persisted', { persistedAt: envelope.persistedAt });
  }

  #loadPersistedState() {
    if (!this.config.enablePersistence || !this.persistenceAdapter) return;

    const envelope = this.persistenceAdapter.get(this.config.storageKey);
    if (!envelope || !envelope.state) return;

    try {
      const restored = this.#deserializeState(envelope.state);

      this.state = Object.freeze({
        ...restored,
        sessionId: this.config.enableSessionIsolation ? this.state.sessionId : restored.sessionId,
        revision: this.#nextRevision(),
        updatedAt: Date.now()
      });

      this.#rebuildIndexes();
      this.#recordMetric('persistenceReads', 1);
      this.#emit('store:loaded', { persistedAt: envelope.persistedAt });
    } catch (error) {
      this.#recordMetric('recoveryAttempts', 1);
      this.#emit('store:loadFailed', { error });
    }
  }

  #createDefaultPersistenceAdapter() {
    const memory = new Map();

    return {
      get(key) {
        try {
          if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
          }
        } catch {
          return memory.get(key) || null;
        }

        return memory.get(key) || null;
      },

      set(key, value) {
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
          }
        } catch {
          memory.set(key, value);
          return true;
        }

        memory.set(key, value);
        return true;
      },

      remove(key) {
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(key);
            return true;
          }
        } catch {
          memory.delete(key);
          return true;
        }

        memory.delete(key);
        return true;
      }
    };
  }

  #restoreSession() {
    if (!this.config.enableSessionIsolation) return;

    try {
      if (typeof sessionStorage === 'undefined') return;

      let sessionId = sessionStorage.getItem(this.config.sessionKey);

      if (!sessionId) {
        sessionId = this.#createSessionId();
        sessionStorage.setItem(this.config.sessionKey, sessionId);
      }

      this.state = Object.freeze({
        ...this.state,
        sessionId
      });
    } catch {
      this.state = Object.freeze({
        ...this.state,
        sessionId: this.#createSessionId()
      });
    }
  }

  #assertConsistency(state) {
    if (state.activeEntryId && !state.entries.has(state.activeEntryId)) {
      throw new Error('Clipboard store consistency error: active entry does not exist.');
    }

    for (const [id, entry] of state.entries.entries()) {
      if (id !== entry.id) {
        throw new Error(`Clipboard store consistency error: mismatched entry id ${id}.`);
      }

      if (!entry.integrity || !entry.integrity.checksum) {
        throw new Error(`Clipboard store consistency error: missing integrity checksum ${id}.`);
      }
    }
  }

  #createTelemetryState() {
    return {
      transactions: 0,
      transactionFailures: 0,
      transactionTimeMs: 0,
      evictions: 0,
      expiredEntries: 0,
      persistenceReads: 0,
      persistenceWrites: 0,
      recoveryAttempts: 0,
      emittedEvents: 0
    };
  }

  #recordMetric(name, value) {
    if (!this.config.enableTelemetry) return;

    if (!Object.prototype.hasOwnProperty.call(this.telemetry, name)) {
      this.telemetry[name] = 0;
    }

    this.telemetry[name] += value;
  }

  #audit(action, details = {}) {
    if (!this.config.enableAudit) return;

    this.auditTrail.push(Object.freeze({
      id: this.#createId('audit'),
      action,
      details: this.#clone(details),
      timestamp: Date.now(),
      sessionId: this.state.sessionId,
      version: this.state.version
    }));

    if (this.auditTrail.length > this.config.maxHistoryEntries) {
      this.auditTrail = this.auditTrail.slice(-this.config.maxHistoryEntries);
    }
  }

  #emit(eventName, payload = {}) {
    this.#recordMetric('emittedEvents', 1);

    const event = Object.freeze({
      eventName,
      payload,
      timestamp: Date.now(),
      storeVersion: this.state.version,
      sessionId: this.state.sessionId
    });

    const listeners = this.listeners.get(eventName);
    if (listeners) {
      for (const listener of listeners) {
        listener(event);
      }
    }

    const wildcard = this.listeners.get('*');
    if (wildcard) {
      for (const listener of wildcard) {
        listener(event);
      }
    }

    for (const plugin of this.plugins) {
      if (typeof plugin.onStoreEvent === 'function') {
        plugin.onStoreEvent(event, this);
      }
    }
  }

  #assertUsable() {
    if (this.destroyed) {
      throw new Error('EnterpriseClipboardStore has been destroyed.');
    }
  }

  #estimateSize(value) {
    try {
      return new Blob([JSON.stringify(value)]).size;
    } catch {
      return JSON.stringify(value ?? '').length;
    }
  }

  #clone(value) {
    if (value === null || typeof value !== 'object') return value;

    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  #deepFreeze(value) {
    if (!value || typeof value !== 'object') return value;

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      const child = value[key];
      if (child && typeof child === 'object' && !Object.isFrozen(child)) {
        this.#deepFreeze(child);
      }
    }

    return value;
  }

  #hash(value) {
    const input = typeof value === 'string' ? value : JSON.stringify(value);
    let hash = 0x811c9dc5;

    for (let index = 0; index < input.length; index += 1) {
      hash ^= input.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193);
    }

    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  #createId(prefix) {
    const random = Math.random().toString(36).slice(2, 10);
    const time = Date.now().toString(36);
    return `${prefix}_${time}_${random}`;
  }

  #createSessionId() {
    return this.#createId('session');
  }

  #nextRevision() {
    return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export default EnterpriseClipboardStore;