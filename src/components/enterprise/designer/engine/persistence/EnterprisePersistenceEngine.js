/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Engine
 *
 * Enterprise-grade persistence layer for the Visual Designer.
 *
 * Responsibilities:
 * - Save / load designer state
 * - Snapshot persistence
 * - Autosave orchestration
 * - Recovery points
 * - Versioned payloads
 * - Integrity checks
 * - Storage adapter abstraction
 * - Import / export safe persistence format
 */

const DEFAULT_NAMESPACE = 'inteliora.enterprise.designer.persistence';
const CURRENT_SCHEMA_VERSION = '2.0.0';

const DEFAULT_OPTIONS = Object.freeze({
  namespace: DEFAULT_NAMESPACE,
  schemaVersion: CURRENT_SCHEMA_VERSION,
  autosaveEnabled: true,
  autosaveIntervalMs: 30000,
  maxSnapshots: 50,
  maxRecoveryPoints: 20,
  compressionEnabled: false,
  integrityCheckEnabled: true,
  storage: 'localStorage',
  strictMode: true,
  auditEnabled: true,
});

const STORAGE_TYPES = Object.freeze({
  LOCAL: 'localStorage',
  SESSION: 'sessionStorage',
  MEMORY: 'memory',
});

const EVENT_TYPES = Object.freeze({
  SAVE: 'persistence:save',
  LOAD: 'persistence:load',
  DELETE: 'persistence:delete',
  SNAPSHOT: 'persistence:snapshot',
  RECOVERY: 'persistence:recovery',
  AUTOSAVE: 'persistence:autosave',
  ERROR: 'persistence:error',
  CLEAR: 'persistence:clear',
});

class MemoryStorageAdapter {
  constructor() {
    this.store = new Map();
  }

  getItem(key) {
    return this.store.has(key) ? this.store.get(key) : null;
  }

  setItem(key, value) {
    this.store.set(key, value);
  }

  removeItem(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }

  keys(prefix = '') {
    return Array.from(this.store.keys()).filter((key) => key.startsWith(prefix));
  }
}

class BrowserStorageAdapter {
  constructor(storage) {
    this.storage = storage;
  }

  getItem(key) {
    return this.storage.getItem(key);
  }

  setItem(key, value) {
    this.storage.setItem(key, value);
  }

  removeItem(key) {
    this.storage.removeItem(key);
  }

  clear() {
    this.storage.clear();
  }

  keys(prefix = '') {
    const keys = [];

    for (let index = 0; index < this.storage.length; index += 1) {
      const key = this.storage.key(index);

      if (key && key.startsWith(prefix)) {
        keys.push(key);
      }
    }

    return keys;
  }
}

export default class EnterprisePersistenceEngine {
  constructor(options = {}) {
    this.options = Object.freeze({
      ...DEFAULT_OPTIONS,
      ...options,
    });

    this.storage = this.resolveStorageAdapter(this.options.storage);
    this.listeners = new Map();
    this.auditTrail = [];
    this.autosaveTimer = null;
    this.lastSavedStateHash = null;
    this.isDestroyed = false;

    if (this.options.autosaveEnabled) {
      this.startAutosave();
    }
  }

  resolveStorageAdapter(storageType) {
    if (storageType === STORAGE_TYPES.MEMORY) {
      return new MemoryStorageAdapter();
    }

    if (typeof window === 'undefined') {
      return new MemoryStorageAdapter();
    }

    if (storageType === STORAGE_TYPES.SESSION && window.sessionStorage) {
      return new BrowserStorageAdapter(window.sessionStorage);
    }

    if (storageType === STORAGE_TYPES.LOCAL && window.localStorage) {
      return new BrowserStorageAdapter(window.localStorage);
    }

    return new MemoryStorageAdapter();
  }

  getKey(scope, id = 'default') {
    return `${this.options.namespace}:${scope}:${id}`;
  }

  save(state, id = 'default', metadata = {}) {
    this.assertActive();
    this.assertValidState(state);

    const payload = this.createPayload(state, metadata);
    const serialized = this.serialize(payload);
    const key = this.getKey('state', id);

    this.storage.setItem(key, serialized);
    this.lastSavedStateHash = payload.integrity.hash;

    this.audit(EVENT_TYPES.SAVE, {
      id,
      key,
      hash: payload.integrity.hash,
      metadata,
    });

    this.emit(EVENT_TYPES.SAVE, {
      id,
      payload,
    });

    return payload;
  }

  load(id = 'default') {
    this.assertActive();

    const key = this.getKey('state', id);
    const raw = this.storage.getItem(key);

    if (!raw) {
      return null;
    }

    const payload = this.deserialize(raw);
    this.validatePayload(payload);

    this.audit(EVENT_TYPES.LOAD, {
      id,
      key,
      hash: payload.integrity?.hash,
    });

    this.emit(EVENT_TYPES.LOAD, {
      id,
      payload,
    });

    return payload.state;
  }

  delete(id = 'default') {
    this.assertActive();

    const key = this.getKey('state', id);
    this.storage.removeItem(key);

    this.audit(EVENT_TYPES.DELETE, { id, key });
    this.emit(EVENT_TYPES.DELETE, { id });

    return true;
  }

  createSnapshot(state, label = 'Snapshot', metadata = {}) {
    this.assertActive();
    this.assertValidState(state);

    const snapshotId = this.createId('snapshot');
    const payload = this.createPayload(state, {
      ...metadata,
      label,
      snapshotId,
      type: 'snapshot',
    });

    const key = this.getKey('snapshot', snapshotId);
    this.storage.setItem(key, this.serialize(payload));

    this.enforceLimit('snapshot', this.options.maxSnapshots);

    this.audit(EVENT_TYPES.SNAPSHOT, {
      snapshotId,
      label,
      hash: payload.integrity.hash,
    });

    this.emit(EVENT_TYPES.SNAPSHOT, {
      snapshotId,
      payload,
    });

    return {
      id: snapshotId,
      label,
      createdAt: payload.createdAt,
      hash: payload.integrity.hash,
    };
  }

  listSnapshots() {
    this.assertActive();

    return this.storage
      .keys(this.getKey('snapshot', ''))
      .map((key) => {
        const payload = this.deserialize(this.storage.getItem(key));

        return {
          id: payload.metadata.snapshotId,
          label: payload.metadata.label,
          createdAt: payload.createdAt,
          updatedAt: payload.updatedAt,
          hash: payload.integrity.hash,
          metadata: payload.metadata,
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  restoreSnapshot(snapshotId) {
    this.assertActive();

    const key = this.getKey('snapshot', snapshotId);
    const raw = this.storage.getItem(key);

    if (!raw) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    const payload = this.deserialize(raw);
    this.validatePayload(payload);

    this.audit(EVENT_TYPES.LOAD, {
      snapshotId,
      type: 'snapshot',
      hash: payload.integrity.hash,
    });

    return payload.state;
  }

  createRecoveryPoint(state, reason = 'manual') {
    this.assertActive();
    this.assertValidState(state);

    const recoveryId = this.createId('recovery');
    const payload = this.createPayload(state, {
      recoveryId,
      reason,
      type: 'recovery',
    });

    const key = this.getKey('recovery', recoveryId);
    this.storage.setItem(key, this.serialize(payload));

    this.enforceLimit('recovery', this.options.maxRecoveryPoints);

    this.audit(EVENT_TYPES.RECOVERY, {
      recoveryId,
      reason,
      hash: payload.integrity.hash,
    });

    this.emit(EVENT_TYPES.RECOVERY, {
      recoveryId,
      payload,
    });

    return {
      id: recoveryId,
      reason,
      createdAt: payload.createdAt,
      hash: payload.integrity.hash,
    };
  }

  listRecoveryPoints() {
    this.assertActive();

    return this.storage
      .keys(this.getKey('recovery', ''))
      .map((key) => {
        const payload = this.deserialize(this.storage.getItem(key));

        return {
          id: payload.metadata.recoveryId,
          reason: payload.metadata.reason,
          createdAt: payload.createdAt,
          hash: payload.integrity.hash,
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  restoreLatestRecoveryPoint() {
    const recoveryPoints = this.listRecoveryPoints();

    if (!recoveryPoints.length) {
      return null;
    }

    const latest = recoveryPoints[0];
    const key = this.getKey('recovery', latest.id);
    const payload = this.deserialize(this.storage.getItem(key));

    this.validatePayload(payload);

    return payload.state;
  }

  autosave(stateProvider) {
    if (typeof stateProvider !== 'function') {
      throw new TypeError('autosave requires a state provider function.');
    }

    const state = stateProvider();

    if (!state) {
      return null;
    }

    const nextHash = this.hash(JSON.stringify(state));

    if (nextHash === this.lastSavedStateHash) {
      return null;
    }

    const payload = this.save(state, 'autosave', {
      type: 'autosave',
    });

    this.emit(EVENT_TYPES.AUTOSAVE, {
      payload,
    });

    return payload;
  }

  startAutosave(stateProvider = null) {
    this.stopAutosave();

    if (!this.options.autosaveEnabled) {
      return false;
    }

    if (stateProvider && typeof stateProvider !== 'function') {
      throw new TypeError('startAutosave expects a function or null.');
    }

    if (!stateProvider) {
      return false;
    }

    this.autosaveTimer = setInterval(() => {
      try {
        this.autosave(stateProvider);
      } catch (error) {
        this.handleError(error, EVENT_TYPES.AUTOSAVE);
      }
    }, this.options.autosaveIntervalMs);

    return true;
  }

  stopAutosave() {
    if (this.autosaveTimer) {
      clearInterval(this.autosaveTimer);
      this.autosaveTimer = null;
    }

    return true;
  }

  exportState(state, metadata = {}) {
    this.assertActive();
    this.assertValidState(state);

    const payload = this.createPayload(state, {
      ...metadata,
      exported: true,
      exportedAt: new Date().toISOString(),
    });

    return this.serialize(payload, true);
  }

  importState(serializedState) {
    this.assertActive();

    const payload = this.deserialize(serializedState);
    this.validatePayload(payload);

    this.audit('persistence:import', {
      hash: payload.integrity.hash,
      schemaVersion: payload.schemaVersion,
    });

    return payload.state;
  }

  clearAll() {
    this.assertActive();

    const prefix = `${this.options.namespace}:`;
    const keys = this.storage.keys(prefix);

    keys.forEach((key) => this.storage.removeItem(key));

    this.audit(EVENT_TYPES.CLEAR, {
      removed: keys.length,
    });

    this.emit(EVENT_TYPES.CLEAR, {
      removed: keys.length,
    });

    return keys.length;
  }

  createPayload(state, metadata = {}) {
    const now = new Date().toISOString();
    const clonedState = this.deepClone(state);
    const stateHash = this.hash(JSON.stringify(clonedState));

    return {
      engine: 'EnterprisePersistenceEngine',
      namespace: this.options.namespace,
      schemaVersion: this.options.schemaVersion,
      createdAt: now,
      updatedAt: now,
      metadata: this.deepFreeze({
        ...metadata,
      }),
      integrity: {
        enabled: this.options.integrityCheckEnabled,
        hash: stateHash,
        algorithm: 'fnv1a-32',
      },
      state: clonedState,
    };
  }

  validatePayload(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid persistence payload.');
    }

    if (payload.engine !== 'EnterprisePersistenceEngine') {
      throw new Error('Invalid persistence engine signature.');
    }

    if (!payload.schemaVersion) {
      throw new Error('Missing persistence schema version.');
    }

    if (!payload.state || typeof payload.state !== 'object') {
      throw new Error('Missing or invalid persisted state.');
    }

    if (this.options.integrityCheckEnabled) {
      const expectedHash = payload.integrity?.hash;
      const actualHash = this.hash(JSON.stringify(payload.state));

      if (!expectedHash || expectedHash !== actualHash) {
        throw new Error('Persistence integrity check failed.');
      }
    }

    return true;
  }

  assertValidState(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      throw new TypeError('Designer state must be a non-null object.');
    }

    if (this.options.strictMode) {
      this.detectUnsafeState(state);
    }

    return true;
  }

  detectUnsafeState(value, path = 'state', seen = new WeakSet()) {
    if (!value || typeof value !== 'object') {
      return;
    }

    if (seen.has(value)) {
      throw new Error(`Circular reference detected at ${path}.`);
    }

    seen.add(value);

    const blockedKeys = ['__proto__', 'prototype', 'constructor'];

    Object.keys(value).forEach((key) => {
      if (blockedKeys.includes(key)) {
        throw new Error(`Unsafe persistence key detected at ${path}.${key}.`);
      }

      const nextValue = value[key];

      if (typeof nextValue === 'function') {
        throw new Error(`Function values cannot be persisted at ${path}.${key}.`);
      }

      this.detectUnsafeState(nextValue, `${path}.${key}`, seen);
    });

    seen.delete(value);
  }

  serialize(payload, pretty = false) {
    return JSON.stringify(payload, null, pretty ? 2 : 0);
  }

  deserialize(raw) {
    if (typeof raw !== 'string') {
      throw new TypeError('Serialized persistence payload must be a string.');
    }

    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new Error(`Unable to parse persisted payload: ${error.message}`);
    }
  }

  enforceLimit(scope, limit) {
    const prefix = this.getKey(scope, '');
    const keys = this.storage.keys(prefix);

    if (keys.length <= limit) {
      return;
    }

    const ordered = keys
      .map((key) => {
        try {
          const payload = this.deserialize(this.storage.getItem(key));

          return {
            key,
            createdAt: payload.createdAt,
          };
        } catch {
          return {
            key,
            createdAt: '1970-01-01T00:00:00.000Z',
          };
        }
      })
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    const removeCount = ordered.length - limit;

    ordered.slice(0, removeCount).forEach((entry) => {
      this.storage.removeItem(entry.key);
    });
  }

  hash(input) {
    let hash = 0x811c9dc5;

    for (let index = 0; index < input.length; index += 1) {
      hash ^= input.charCodeAt(index);
      hash +=
        (hash << 1) +
        (hash << 4) +
        (hash << 7) +
        (hash << 8) +
        (hash << 24);
    }

    return `fnv1a32:${(hash >>> 0).toString(16)}`;
  }

  createId(prefix) {
    const random =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    return `${prefix}-${random}`;
  }

  deepClone(value) {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  deepFreeze(value) {
    if (!value || typeof value !== 'object') {
      return value;
    }

    Object.freeze(value);

    Object.keys(value).forEach((key) => {
      this.deepFreeze(value[key]);
    });

    return value;
  }

  audit(type, details = {}) {
    if (!this.options.auditEnabled) {
      return;
    }

    this.auditTrail.push({
      type,
      details,
      timestamp: new Date().toISOString(),
    });

    if (this.auditTrail.length > 500) {
      this.auditTrail.shift();
    }
  }

  getAuditTrail() {
    return this.auditTrail.slice();
  }

  on(eventType, listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('Event listener must be a function.');
    }

    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }

    this.listeners.get(eventType).add(listener);

    return () => this.off(eventType, listener);
  }

  off(eventType, listener) {
    if (!this.listeners.has(eventType)) {
      return false;
    }

    return this.listeners.get(eventType).delete(listener);
  }

  emit(eventType, payload = {}) {
    const listeners = this.listeners.get(eventType);

    if (!listeners) {
      return;
    }

    listeners.forEach((listener) => {
      try {
        listener(payload);
      } catch (error) {
        this.handleError(error, eventType);
      }
    });
  }

  handleError(error, source = EVENT_TYPES.ERROR) {
    this.audit(EVENT_TYPES.ERROR, {
      source,
      message: error.message,
    });

    const listeners = this.listeners.get(EVENT_TYPES.ERROR);

    if (listeners) {
      listeners.forEach((listener) => {
        listener({
          source,
          error,
        });
      });
    }
  }

  assertActive() {
    if (this.isDestroyed) {
      throw new Error('EnterprisePersistenceEngine has been destroyed.');
    }
  }

  destroy() {
    this.stopAutosave();
    this.listeners.clear();
    this.auditTrail = [];
    this.isDestroyed = true;
  }
}

export {
  DEFAULT_OPTIONS,
  STORAGE_TYPES,
  EVENT_TYPES,
  CURRENT_SCHEMA_VERSION,
};