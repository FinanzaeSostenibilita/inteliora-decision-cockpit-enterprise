/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Adapter
 *
 * Path:
 * src/components/enterprise/designer/engine/persistence/EnterprisePersistenceAdapter.js
 */

const ENTERPRISE_PERSISTENCE_ADAPTER_VERSION = "2.0.0";

const ADAPTER_TYPES = Object.freeze({
  MEMORY: "memory",
  LOCAL_STORAGE: "localStorage",
  SESSION_STORAGE: "sessionStorage",
  INDEXED_DB: "indexedDB",
});

const TRANSACTION_STATES = Object.freeze({
  CREATED: "created",
  ACTIVE: "active",
  COMMITTED: "committed",
  ROLLED_BACK: "rolledBack",
  FAILED: "failed",
});

const EVENT_TYPES = Object.freeze({
  ADAPTER_REGISTERED: "adapter:registered",
  ADAPTER_RESOLVED: "adapter:resolved",
  TRANSACTION_STARTED: "transaction:started",
  TRANSACTION_COMMITTED: "transaction:committed",
  TRANSACTION_ROLLED_BACK: "transaction:rolledBack",
  OPERATION_SUCCESS: "operation:success",
  OPERATION_FAILED: "operation:failed",
  HEALTH_CHECK: "adapter:healthCheck",
  QUOTA_WARNING: "quota:warning",
  CONFLICT_RESOLVED: "conflict:resolved",
  MIGRATION_EXECUTED: "migration:executed",
});

class EnterprisePersistenceAdapterError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "EnterprisePersistenceAdapterError";
    this.code = details.code || "PERSISTENCE_ADAPTER_ERROR";
    this.adapter = details.adapter || null;
    this.operation = details.operation || null;
    this.cause = details.cause || null;
    this.timestamp = new Date().toISOString();
    this.details = details;
  }
}

class EnterpriseEventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(event, handler) {
    if (typeof handler !== "function") {
      throw new EnterprisePersistenceAdapterError("Event handler must be a function.", {
        code: "INVALID_EVENT_HANDLER",
      });
    }

    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event).add(handler);

    return () => this.off(event, handler);
  }

  off(event, handler) {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  emit(event, payload = {}) {
    const handlers = this.listeners.get(event);
    if (!handlers) return;

    for (const handler of handlers) {
      try {
        handler({
          event,
          timestamp: new Date().toISOString(),
          ...payload,
        });
      } catch (_) {
        /* Event handlers must never break persistence flow. */
      }
    }
  }
}

class EnterpriseAuditLogger {
  constructor(options = {}) {
    this.enabled = options.enabled !== false;
    this.maxEntries = Number.isFinite(options.maxEntries) ? options.maxEntries : 1000;
    this.entries = [];
  }

  log(action, payload = {}) {
    if (!this.enabled) return null;

    const entry = Object.freeze({
      id: EnterprisePersistenceAdapterUtils.createId("audit"),
      action,
      timestamp: new Date().toISOString(),
      payload: EnterprisePersistenceAdapterUtils.safeClone(payload),
    });

    this.entries.push(entry);

    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
    }

    return entry;
  }

  getEntries() {
    return [...this.entries];
  }

  clear() {
    this.entries = [];
  }
}

class EnterprisePerformanceMetrics {
  constructor() {
    this.metrics = new Map();
  }

  start(operation, adapterName) {
    return {
      operation,
      adapterName,
      start: EnterprisePersistenceAdapterUtils.now(),
    };
  }

  end(token, status = "success", extra = {}) {
    const duration = EnterprisePersistenceAdapterUtils.now() - token.start;
    const key = `${token.adapterName}:${token.operation}`;

    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        adapterName: token.adapterName,
        operation: token.operation,
        count: 0,
        success: 0,
        failed: 0,
        totalDurationMs: 0,
        minDurationMs: Number.POSITIVE_INFINITY,
        maxDurationMs: 0,
        lastDurationMs: 0,
        lastStatus: null,
        lastUpdatedAt: null,
      });
    }

    const metric = this.metrics.get(key);
    metric.count += 1;
    metric[status === "success" ? "success" : "failed"] += 1;
    metric.totalDurationMs += duration;
    metric.minDurationMs = Math.min(metric.minDurationMs, duration);
    metric.maxDurationMs = Math.max(metric.maxDurationMs, duration);
    metric.lastDurationMs = duration;
    metric.lastStatus = status;
    metric.lastUpdatedAt = new Date().toISOString();
    metric.extra = extra;

    return { ...metric, averageDurationMs: metric.totalDurationMs / metric.count };
  }

  getAll() {
    return Array.from(this.metrics.values()).map((metric) => ({
      ...metric,
      averageDurationMs: metric.count ? metric.totalDurationMs / metric.count : 0,
      minDurationMs: Number.isFinite(metric.minDurationMs) ? metric.minDurationMs : 0,
    }));
  }

  clear() {
    this.metrics.clear();
  }
}

class EnterpriseRetryEngine {
  constructor(options = {}) {
    this.retries = Number.isFinite(options.retries) ? options.retries : 3;
    this.delayMs = Number.isFinite(options.delayMs) ? options.delayMs : 40;
    this.factor = Number.isFinite(options.factor) ? options.factor : 2;
    this.retryableCodes = new Set(
      options.retryableCodes || [
        "LOCK_TIMEOUT",
        "QUOTA_TEMPORARY",
        "INDEXEDDB_TRANSACTION_FAILED",
        "STORAGE_WRITE_FAILED",
        "STORAGE_READ_FAILED",
      ]
    );
  }

  async execute(fn, context = {}) {
    let attempt = 0;
    let lastError = null;

    while (attempt <= this.retries) {
      try {
        return await fn(attempt);
      } catch (error) {
        lastError = error;

        const code = error && error.code;
        const retryable = this.retryableCodes.has(code) || context.retryable === true;

        if (!retryable || attempt >= this.retries) {
          throw error;
        }

        await EnterprisePersistenceAdapterUtils.delay(this.delayMs * Math.pow(this.factor, attempt));
        attempt += 1;
      }
    }

    throw lastError;
  }
}

class EnterpriseLockManager {
  constructor(options = {}) {
    this.locks = new Map();
    this.defaultTimeoutMs = Number.isFinite(options.defaultTimeoutMs) ? options.defaultTimeoutMs : 3000;
  }

  async acquire(key, options = {}) {
    const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : this.defaultTimeoutMs;
    const lockId = EnterprisePersistenceAdapterUtils.createId("lock");
    const startedAt = EnterprisePersistenceAdapterUtils.now();

    while (this.locks.has(key)) {
      if (EnterprisePersistenceAdapterUtils.now() - startedAt > timeoutMs) {
        throw new EnterprisePersistenceAdapterError(`Unable to acquire lock for key "${key}".`, {
          code: "LOCK_TIMEOUT",
          operation: "lock.acquire",
        });
      }

      await EnterprisePersistenceAdapterUtils.delay(10);
    }

    this.locks.set(key, {
      lockId,
      key,
      acquiredAt: new Date().toISOString(),
    });

    return {
      lockId,
      key,
      release: () => this.release(key, lockId),
    };
  }

  release(key, lockId) {
    const lock = this.locks.get(key);
    if (lock && lock.lockId === lockId) {
      this.locks.delete(key);
      return true;
    }
    return false;
  }

  isLocked(key) {
    return this.locks.has(key);
  }

  clear() {
    this.locks.clear();
  }
}

class EnterpriseCompressionHook {
  constructor(options = {}) {
    this.enabled = options.enabled === true;
    this.compress = typeof options.compress === "function" ? options.compress : null;
    this.decompress = typeof options.decompress === "function" ? options.decompress : null;
  }

  async beforeWrite(value) {
    if (!this.enabled || !this.compress) return value;
    return this.compress(value);
  }

  async afterRead(value) {
    if (!this.enabled || !this.decompress) return value;
    return this.decompress(value);
  }
}

class EnterpriseEncryptionHook {
  constructor(options = {}) {
    this.enabled = options.enabled === true;
    this.encrypt = typeof options.encrypt === "function" ? options.encrypt : null;
    this.decrypt = typeof options.decrypt === "function" ? options.decrypt : null;
  }

  async beforeWrite(value) {
    if (!this.enabled || !this.encrypt) return value;
    return this.encrypt(value);
  }

  async afterRead(value) {
    if (!this.enabled || !this.decrypt) return value;
    return this.decrypt(value);
  }
}

class EnterpriseMigrationManager {
  constructor(options = {}) {
    this.currentVersion = options.currentVersion || ENTERPRISE_PERSISTENCE_ADAPTER_VERSION;
    this.migrations = new Map();
  }

  register(fromVersion, toVersion, handler) {
    if (!fromVersion || !toVersion || typeof handler !== "function") {
      throw new EnterprisePersistenceAdapterError("Invalid migration registration.", {
        code: "INVALID_MIGRATION",
      });
    }

    this.migrations.set(`${fromVersion}->${toVersion}`, {
      fromVersion,
      toVersion,
      handler,
    });
  }

  async migrate(payload, fromVersion, toVersion = this.currentVersion) {
    if (!fromVersion || fromVersion === toVersion) {
      return payload;
    }

    const migration = this.migrations.get(`${fromVersion}->${toVersion}`);

    if (!migration) {
      throw new EnterprisePersistenceAdapterError(
        `No migration path registered from ${fromVersion} to ${toVersion}.`,
        {
          code: "MIGRATION_NOT_FOUND",
          operation: "migration.migrate",
        }
      );
    }

    return migration.handler(payload);
  }
}

class EnterpriseConflictResolver {
  constructor(options = {}) {
    this.strategy = options.strategy || "latestWriteWins";
    this.customResolver = typeof options.resolve === "function" ? options.resolve : null;
  }

  async resolve(existingValue, incomingValue, context = {}) {
    if (this.customResolver) {
      return this.customResolver(existingValue, incomingValue, context);
    }

    if (this.strategy === "incomingWins") return incomingValue;
    if (this.strategy === "existingWins") return existingValue;

    const existingTime = EnterprisePersistenceAdapterUtils.toTimestamp(
      existingValue && existingValue.updatedAt
    );
    const incomingTime = EnterprisePersistenceAdapterUtils.toTimestamp(
      incomingValue && incomingValue.updatedAt
    );

    return incomingTime >= existingTime ? incomingValue : existingValue;
  }
}

class EnterpriseQuotaManager {
  constructor(options = {}) {
    this.warningThreshold = Number.isFinite(options.warningThreshold)
      ? options.warningThreshold
      : 0.85;
  }

  async estimate(adapter) {
    if (adapter && typeof adapter.estimateQuota === "function") {
      return adapter.estimateQuota();
    }

    return {
      supported: false,
      usage: 0,
      quota: 0,
      ratio: 0,
    };
  }

  async assertWritable(adapter, eventBus) {
    const quota = await this.estimate(adapter);

    if (quota.supported && quota.quota > 0 && quota.ratio >= this.warningThreshold) {
      eventBus.emit(EVENT_TYPES.QUOTA_WARNING, {
        adapter: adapter.name,
        quota,
      });
    }

    return quota;
  }
}

class EnterpriseIntegrityVerifier {
  static createEnvelope(value, metadata = {}) {
    const serialized = EnterprisePersistenceAdapterUtils.stableStringify(value);

    return {
      __intelioraPersistenceEnvelope: true,
      version: metadata.version || ENTERPRISE_PERSISTENCE_ADAPTER_VERSION,
      createdAt: metadata.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      checksum: EnterpriseIntegrityVerifier.hash(serialized),
      payload: value,
      metadata: {
        compressed: metadata.compressed === true,
        encrypted: metadata.encrypted === true,
        adapter: metadata.adapter || null,
      },
    };
  }

  static verifyEnvelope(envelope) {
    if (!envelope || envelope.__intelioraPersistenceEnvelope !== true) {
      return {
        valid: false,
        reason: "Invalid persistence envelope.",
      };
    }

    const checksum = EnterpriseIntegrityVerifier.hash(
      EnterprisePersistenceAdapterUtils.stableStringify(envelope.payload)
    );

    return {
      valid: checksum === envelope.checksum,
      expected: envelope.checksum,
      actual: checksum,
    };
  }

  static hash(input) {
    const value = String(input || "");
    let hash = 2166136261;

    for (let i = 0; i < value.length; i += 1) {
      hash ^= value.charCodeAt(i);
      hash +=
        (hash << 1) +
        (hash << 4) +
        (hash << 7) +
        (hash << 8) +
        (hash << 24);
    }

    return `fnv1a:${(hash >>> 0).toString(16)}`;
  }
}

class EnterpriseStorageAdapterInterface {
  constructor(options = {}) {
    this.name = options.name || "abstract";
    this.type = options.type || "abstract";
    this.namespace = options.namespace || "inteliora:persistence";
    this.version = options.version || ENTERPRISE_PERSISTENCE_ADAPTER_VERSION;
    this.available = true;
  }

  async get() {
    throw new EnterprisePersistenceAdapterError("Adapter get() not implemented.", {
      code: "ADAPTER_METHOD_NOT_IMPLEMENTED",
      adapter: this.name,
      operation: "get",
    });
  }

  async set() {
    throw new EnterprisePersistenceAdapterError("Adapter set() not implemented.", {
      code: "ADAPTER_METHOD_NOT_IMPLEMENTED",
      adapter: this.name,
      operation: "set",
    });
  }

  async remove() {
    throw new EnterprisePersistenceAdapterError("Adapter remove() not implemented.", {
      code: "ADAPTER_METHOD_NOT_IMPLEMENTED",
      adapter: this.name,
      operation: "remove",
    });
  }

  async clear() {
    throw new EnterprisePersistenceAdapterError("Adapter clear() not implemented.", {
      code: "ADAPTER_METHOD_NOT_IMPLEMENTED",
      adapter: this.name,
      operation: "clear",
    });
  }

  async keys() {
    throw new EnterprisePersistenceAdapterError("Adapter keys() not implemented.", {
      code: "ADAPTER_METHOD_NOT_IMPLEMENTED",
      adapter: this.name,
      operation: "keys",
    });
  }

  async has(key) {
    return (await this.get(key)) !== null;
  }

  async batchGet(keys) {
    const result = {};
    for (const key of keys) {
      result[key] = await this.get(key);
    }
    return result;
  }

  async batchSet(entries) {
    const result = {};
    for (const [key, value] of Object.entries(entries || {})) {
      result[key] = await this.set(key, value);
    }
    return result;
  }

  async batchRemove(keys) {
    const result = {};
    for (const key of keys) {
      result[key] = await this.remove(key);
    }
    return result;
  }

  async healthCheck() {
    const probeKey = `__health_${EnterprisePersistenceAdapterUtils.createId()}`;
    const probeValue = {
      ok: true,
      timestamp: new Date().toISOString(),
    };

    await this.set(probeKey, probeValue);
    const readBack = await this.get(probeKey);
    await this.remove(probeKey);

    return {
      adapter: this.name,
      type: this.type,
      healthy: Boolean(readBack && readBack.ok),
      timestamp: new Date().toISOString(),
    };
  }

  async estimateQuota() {
    return {
      supported: false,
      usage: 0,
      quota: 0,
      ratio: 0,
    };
  }

  normalizeKey(key) {
    if (!key || typeof key !== "string") {
      throw new EnterprisePersistenceAdapterError("Storage key must be a non-empty string.", {
        code: "INVALID_STORAGE_KEY",
        adapter: this.name,
      });
    }

    return `${this.namespace}:${key}`;
  }

  denormalizeKey(key) {
    return String(key).replace(`${this.namespace}:`, "");
  }
}

class EnterpriseMemoryAdapter extends EnterpriseStorageAdapterInterface {
  constructor(options = {}) {
    super({
      ...options,
      name: options.name || ADAPTER_TYPES.MEMORY,
      type: ADAPTER_TYPES.MEMORY,
    });

    this.store = new Map();
  }

  async get(key) {
    const normalizedKey = this.normalizeKey(key);
    return this.store.has(normalizedKey)
      ? EnterprisePersistenceAdapterUtils.safeClone(this.store.get(normalizedKey))
      : null;
  }

  async set(key, value) {
    const normalizedKey = this.normalizeKey(key);
    this.store.set(normalizedKey, EnterprisePersistenceAdapterUtils.safeClone(value));
    return true;
  }

  async remove(key) {
    return this.store.delete(this.normalizeKey(key));
  }

  async clear() {
    for (const key of [...this.store.keys()]) {
      if (key.startsWith(`${this.namespace}:`)) {
        this.store.delete(key);
      }
    }
    return true;
  }

  async keys() {
    return [...this.store.keys()]
      .filter((key) => key.startsWith(`${this.namespace}:`))
      .map((key) => this.denormalizeKey(key));
  }

  async estimateQuota() {
    const usage = EnterprisePersistenceAdapterUtils.byteSize(
      EnterprisePersistenceAdapterUtils.stableStringify([...this.store.entries()])
    );

    return {
      supported: true,
      usage,
      quota: Number.POSITIVE_INFINITY,
      ratio: 0,
    };
  }
}

class EnterpriseWebStorageAdapter extends EnterpriseStorageAdapterInterface {
  constructor(options = {}) {
    super(options);
    this.storage = options.storage || null;
    this.available = EnterpriseWebStorageAdapter.isStorageAvailable(this.storage);
  }

  static isStorageAvailable(storage) {
    if (!storage) return false;

    try {
      const key = `__inteliora_probe_${Date.now()}`;
      storage.setItem(key, "1");
      storage.removeItem(key);
      return true;
    } catch (_) {
      return false;
    }
  }

  assertAvailable() {
    if (!this.available) {
      throw new EnterprisePersistenceAdapterError(`${this.name} is not available.`, {
        code: "STORAGE_UNAVAILABLE",
        adapter: this.name,
      });
    }
  }

  async get(key) {
    this.assertAvailable();

    try {
      const raw = this.storage.getItem(this.normalizeKey(key));
      return raw === null ? null : JSON.parse(raw);
    } catch (error) {
      throw new EnterprisePersistenceAdapterError(`Failed to read key "${key}".`, {
        code: "STORAGE_READ_FAILED",
        adapter: this.name,
        operation: "get",
        cause: error,
      });
    }
  }

  async set(key, value) {
    this.assertAvailable();

    try {
      this.storage.setItem(this.normalizeKey(key), JSON.stringify(value));
      return true;
    } catch (error) {
      throw new EnterprisePersistenceAdapterError(`Failed to write key "${key}".`, {
        code: "STORAGE_WRITE_FAILED",
        adapter: this.name,
        operation: "set",
        cause: error,
      });
    }
  }

  async remove(key) {
    this.assertAvailable();
    this.storage.removeItem(this.normalizeKey(key));
    return true;
  }

  async clear() {
    this.assertAvailable();

    for (const key of await this.keys()) {
      this.storage.removeItem(this.normalizeKey(key));
    }

    return true;
  }

  async keys() {
    this.assertAvailable();

    const keys = [];

    for (let index = 0; index < this.storage.length; index += 1) {
      const key = this.storage.key(index);
      if (key && key.startsWith(`${this.namespace}:`)) {
        keys.push(this.denormalizeKey(key));
      }
    }

    return keys;
  }

  async estimateQuota() {
    if (
      typeof navigator !== "undefined" &&
      navigator.storage &&
      typeof navigator.storage.estimate === "function"
    ) {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage || 0;
      const quota = estimate.quota || 0;

      return {
        supported: true,
        usage,
        quota,
        ratio: quota > 0 ? usage / quota : 0,
      };
    }

    const keys = await this.keys();
    let usage = 0;

    for (const key of keys) {
      const raw = this.storage.getItem(this.normalizeKey(key));
      usage += EnterprisePersistenceAdapterUtils.byteSize(raw || "");
    }

    return {
      supported: true,
      usage,
      quota: 5 * 1024 * 1024,
      ratio: usage / (5 * 1024 * 1024),
    };
  }
}

class EnterpriseLocalStorageAdapter extends EnterpriseWebStorageAdapter {
  constructor(options = {}) {
    super({
      ...options,
      name: options.name || ADAPTER_TYPES.LOCAL_STORAGE,
      type: ADAPTER_TYPES.LOCAL_STORAGE,
      storage: options.storage || EnterprisePersistenceAdapterUtils.getLocalStorage(),
    });
  }
}

class EnterpriseSessionStorageAdapter extends EnterpriseWebStorageAdapter {
  constructor(options = {}) {
    super({
      ...options,
      name: options.name || ADAPTER_TYPES.SESSION_STORAGE,
      type: ADAPTER_TYPES.SESSION_STORAGE,
      storage: options.storage || EnterprisePersistenceAdapterUtils.getSessionStorage(),
    });
  }
}

class EnterpriseIndexedDBAdapter extends EnterpriseStorageAdapterInterface {
  constructor(options = {}) {
    super({
      ...options,
      name: options.name || ADAPTER_TYPES.INDEXED_DB,
      type: ADAPTER_TYPES.INDEXED_DB,
    });

    this.databaseName = options.databaseName || "IntelioraEnterprisePersistence";
    this.storeName = options.storeName || "snapshots";
    this.databaseVersion = options.databaseVersion || 1;
    this.db = null;
    this.indexedDB = options.indexedDB || EnterprisePersistenceAdapterUtils.getIndexedDB();
    this.available = Boolean(this.indexedDB);
  }

  async open() {
    if (!this.available) {
      throw new EnterprisePersistenceAdapterError("IndexedDB is not available.", {
        code: "INDEXEDDB_UNAVAILABLE",
        adapter: this.name,
      });
    }

    if (this.db) return this.db;

    this.db = await new Promise((resolve, reject) => {
      const request = this.indexedDB.open(this.databaseName, this.databaseVersion);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: "key" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(
          new EnterprisePersistenceAdapterError("Failed to open IndexedDB database.", {
            code: "INDEXEDDB_OPEN_FAILED",
            adapter: this.name,
            cause: request.error,
          })
        );
    });

    return this.db;
  }

  async withStore(mode, handler) {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, mode);
      const store = transaction.objectStore(this.storeName);

      let settled = false;

      transaction.onerror = () => {
        if (!settled) {
          settled = true;
          reject(
            new EnterprisePersistenceAdapterError("IndexedDB transaction failed.", {
              code: "INDEXEDDB_TRANSACTION_FAILED",
              adapter: this.name,
              cause: transaction.error,
            })
          );
        }
      };

      transaction.oncomplete = () => {
        if (!settled) {
          settled = true;
          resolve(undefined);
        }
      };

      try {
        handler(store, resolve, reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  async get(key) {
    const normalizedKey = this.normalizeKey(key);

    return this.withStore("readonly", (store, resolve, reject) => {
      const request = store.get(normalizedKey);
      request.onsuccess = () => resolve(request.result ? request.result.value : null);
      request.onerror = () =>
        reject(
          new EnterprisePersistenceAdapterError(`Failed to read key "${key}" from IndexedDB.`, {
            code: "STORAGE_READ_FAILED",
            adapter: this.name,
            operation: "get",
            cause: request.error,
          })
        );
    });
  }

  async set(key, value) {
    const normalizedKey = this.normalizeKey(key);

    return this.withStore("readwrite", (store, resolve, reject) => {
      const request = store.put({
        key: normalizedKey,
        value,
        updatedAt: new Date().toISOString(),
      });

      request.onsuccess = () => resolve(true);
      request.onerror = () =>
        reject(
          new EnterprisePersistenceAdapterError(`Failed to write key "${key}" to IndexedDB.`, {
            code: "STORAGE_WRITE_FAILED",
            adapter: this.name,
            operation: "set",
            cause: request.error,
          })
        );
    });
  }

  async remove(key) {
    const normalizedKey = this.normalizeKey(key);

    return this.withStore("readwrite", (store, resolve, reject) => {
      const request = store.delete(normalizedKey);
      request.onsuccess = () => resolve(true);
      request.onerror = () =>
        reject(
          new EnterprisePersistenceAdapterError(`Failed to remove key "${key}" from IndexedDB.`, {
            code: "STORAGE_REMOVE_FAILED",
            adapter: this.name,
            operation: "remove",
            cause: request.error,
          })
        );
    });
  }

  async clear() {
    const keys = await this.keys();
    await this.batchRemove(keys);
    return true;
  }

  async keys() {
    return this.withStore("readonly", (store, resolve, reject) => {
      const request = store.getAllKeys();

      request.onsuccess = () =>
        resolve(
          request.result
            .filter((key) => String(key).startsWith(`${this.namespace}:`))
            .map((key) => this.denormalizeKey(key))
        );

      request.onerror = () =>
        reject(
          new EnterprisePersistenceAdapterError("Failed to list IndexedDB keys.", {
            code: "STORAGE_KEYS_FAILED",
            adapter: this.name,
            operation: "keys",
            cause: request.error,
          })
        );
    });
  }

  async healthCheck() {
    const result = await super.healthCheck();

    return {
      ...result,
      databaseName: this.databaseName,
      storeName: this.storeName,
      databaseVersion: this.databaseVersion,
    };
  }
}

class EnterprisePersistenceTransaction {
  constructor(adapter, options = {}) {
    this.id = EnterprisePersistenceAdapterUtils.createId("tx");
    this.adapter = adapter;
    this.state = TRANSACTION_STATES.CREATED;
    this.operations = [];
    this.rollbackOperations = [];
    this.createdAt = new Date().toISOString();
    this.metadata = options.metadata || {};
  }

  set(key, value) {
    this.assertMutable();
    this.operations.push({ type: "set", key, value });
    return this;
  }

  remove(key) {
    this.assertMutable();
    this.operations.push({ type: "remove", key });
    return this;
  }

  clear() {
    this.assertMutable();
    this.operations.push({ type: "clear" });
    return this;
  }

  async commit() {
    this.assertMutable();
    this.state = TRANSACTION_STATES.ACTIVE;

    try {
      for (const operation of this.operations) {
        if (operation.type === "set") {
          const previous = await this.adapter.get(operation.key);
          this.rollbackOperations.unshift(
            previous === null
              ? { type: "remove", key: operation.key }
              : { type: "set", key: operation.key, value: previous }
          );

          await this.adapter.set(operation.key, operation.value);
        }

        if (operation.type === "remove") {
          const previous = await this.adapter.get(operation.key);
          if (previous !== null) {
            this.rollbackOperations.unshift({
              type: "set",
              key: operation.key,
              value: previous,
            });
          }

          await this.adapter.remove(operation.key);
        }

        if (operation.type === "clear") {
          const keys = await this.adapter.keys();
          const snapshot = {};

          for (const key of keys) {
            snapshot[key] = await this.adapter.get(key);
          }

          this.rollbackOperations.unshift({
            type: "batchSet",
            entries: snapshot,
          });

          await this.adapter.clear();
        }
      }

      this.state = TRANSACTION_STATES.COMMITTED;
      return {
        transactionId: this.id,
        state: this.state,
        operationCount: this.operations.length,
      };
    } catch (error) {
      this.state = TRANSACTION_STATES.FAILED;
      await this.rollback();
      throw error;
    }
  }

  async rollback() {
    for (const operation of this.rollbackOperations) {
      if (operation.type === "set") {
        await this.adapter.set(operation.key, operation.value);
      }

      if (operation.type === "remove") {
        await this.adapter.remove(operation.key);
      }

      if (operation.type === "batchSet") {
        await this.adapter.batchSet(operation.entries);
      }
    }

    this.state = TRANSACTION_STATES.ROLLED_BACK;

    return {
      transactionId: this.id,
      state: this.state,
    };
  }

  assertMutable() {
    if (
      this.state === TRANSACTION_STATES.COMMITTED ||
      this.state === TRANSACTION_STATES.ROLLED_BACK
    ) {
      throw new EnterprisePersistenceAdapterError("Transaction is already closed.", {
        code: "TRANSACTION_CLOSED",
        operation: "transaction",
      });
    }
  }
}

class EnterpriseAdapterRegistry {
  constructor(options = {}) {
    this.adapters = new Map();
    this.defaultAdapterName = options.defaultAdapterName || null;
    this.eventBus = options.eventBus || new EnterpriseEventBus();
  }

  register(adapter, options = {}) {
    if (!adapter || typeof adapter.get !== "function" || typeof adapter.set !== "function") {
      throw new EnterprisePersistenceAdapterError("Invalid persistence adapter.", {
        code: "INVALID_ADAPTER",
      });
    }

    this.adapters.set(adapter.name, adapter);

    if (options.default === true || !this.defaultAdapterName) {
      this.defaultAdapterName = adapter.name;
    }

    this.eventBus.emit(EVENT_TYPES.ADAPTER_REGISTERED, {
      adapter: adapter.name,
      type: adapter.type,
      default: this.defaultAdapterName === adapter.name,
    });

    return adapter;
  }

  unregister(name) {
    return this.adapters.delete(name);
  }

  get(name) {
    return this.adapters.get(name) || null;
  }

  list() {
    return [...this.adapters.values()].map((adapter) => ({
      name: adapter.name,
      type: adapter.type,
      version: adapter.version,
      available: adapter.available !== false,
    }));
  }

  resolve(criteria = {}) {
    if (criteria.name) {
      const adapter = this.get(criteria.name);

      if (!adapter) {
        throw new EnterprisePersistenceAdapterError(`Adapter "${criteria.name}" not registered.`, {
          code: "ADAPTER_NOT_FOUND",
          adapter: criteria.name,
        });
      }

      this.eventBus.emit(EVENT_TYPES.ADAPTER_RESOLVED, {
        adapter: adapter.name,
        type: adapter.type,
      });

      return adapter;
    }

    if (criteria.type) {
      const adapter = [...this.adapters.values()].find(
        (candidate) => candidate.type === criteria.type && candidate.available !== false
      );

      if (adapter) {
        this.eventBus.emit(EVENT_TYPES.ADAPTER_RESOLVED, {
          adapter: adapter.name,
          type: adapter.type,
        });

        return adapter;
      }
    }

    const defaultAdapter = this.get(this.defaultAdapterName);

    if (!defaultAdapter) {
      throw new EnterprisePersistenceAdapterError("No default persistence adapter available.", {
        code: "DEFAULT_ADAPTER_NOT_FOUND",
      });
    }

    return defaultAdapter;
  }
}

class EnterprisePersistenceAdapter {
  constructor(options = {}) {
    this.version = ENTERPRISE_PERSISTENCE_ADAPTER_VERSION;
    this.namespace = options.namespace || "inteliora:persistence";
    this.eventBus = options.eventBus || new EnterpriseEventBus();
    this.auditLogger = options.auditLogger || new EnterpriseAuditLogger(options.audit);
    this.metrics = options.metrics || new EnterprisePerformanceMetrics();
    this.retryEngine = options.retryEngine || new EnterpriseRetryEngine(options.retry);
    this.lockManager = options.lockManager || new EnterpriseLockManager(options.lock);
    this.quotaManager = options.quotaManager || new EnterpriseQuotaManager(options.quota);
    this.migrationManager =
      options.migrationManager ||
      new EnterpriseMigrationManager({
        currentVersion: this.version,
      });
    this.conflictResolver =
      options.conflictResolver || new EnterpriseConflictResolver(options.conflict);
    this.compressionHook = new EnterpriseCompressionHook(options.compression);
    this.encryptionHook = new EnterpriseEncryptionHook(options.encryption);
    this.registry = new EnterpriseAdapterRegistry({
      eventBus: this.eventBus,
    });

    this.registerDefaultAdapters(options);
  }

  registerDefaultAdapters(options = {}) {
    const memoryAdapter = new EnterpriseMemoryAdapter({
      namespace: this.namespace,
    });

    this.registry.register(memoryAdapter, { default: true });

    const localStorageAdapter = new EnterpriseLocalStorageAdapter({
      namespace: this.namespace,
    });

    if (localStorageAdapter.available) {
      this.registry.register(localStorageAdapter, {
        default: options.defaultAdapter === ADAPTER_TYPES.LOCAL_STORAGE,
      });
    }

    const sessionStorageAdapter = new EnterpriseSessionStorageAdapter({
      namespace: this.namespace,
    });

    if (sessionStorageAdapter.available) {
      this.registry.register(sessionStorageAdapter, {
        default: options.defaultAdapter === ADAPTER_TYPES.SESSION_STORAGE,
      });
    }

    const indexedDBAdapter = new EnterpriseIndexedDBAdapter({
      namespace: this.namespace,
      databaseName: options.indexedDBDatabaseName,
      storeName: options.indexedDBStoreName,
      databaseVersion: options.indexedDBVersion,
    });

    if (indexedDBAdapter.available) {
      this.registry.register(indexedDBAdapter, {
        default: options.defaultAdapter === ADAPTER_TYPES.INDEXED_DB,
      });
    }
  }

  registerAdapter(adapter, options = {}) {
    return this.registry.register(adapter, options);
  }

  resolveAdapter(criteria = {}) {
    return this.registry.resolve(criteria);
  }

  async get(key, options = {}) {
    return this.execute("get", options, async (adapter) => {
      const envelope = await adapter.get(key);
      if (!envelope) return null;

      const integrity = EnterpriseIntegrityVerifier.verifyEnvelope(envelope);
      if (!integrity.valid && options.verifyIntegrity !== false) {
        throw new EnterprisePersistenceAdapterError("Persistence integrity verification failed.", {
          code: "INTEGRITY_VERIFICATION_FAILED",
          adapter: adapter.name,
          operation: "get",
          integrity,
        });
      }

      let payload = envelope.payload;
      payload = await this.encryptionHook.afterRead(payload);
      payload = await this.compressionHook.afterRead(payload);

      if (envelope.version && envelope.version !== this.version && options.autoMigrate === true) {
        payload = await this.migrationManager.migrate(payload, envelope.version, this.version);
        this.eventBus.emit(EVENT_TYPES.MIGRATION_EXECUTED, {
          key,
          fromVersion: envelope.version,
          toVersion: this.version,
        });
      }

      return payload;
    });
  }

  async set(key, value, options = {}) {
    return this.execute("set", options, async (adapter) => {
      await this.quotaManager.assertWritable(adapter, this.eventBus);

      const lock = await this.lockManager.acquire(`${adapter.name}:${key}`, options.lock);

      try {
        let payload = value;

        if (options.conflictCheck === true) {
          const existing = await this.get(key, options);
          if (existing !== null) {
            payload = await this.conflictResolver.resolve(existing, value, {
              key,
              adapter: adapter.name,
            });

            this.eventBus.emit(EVENT_TYPES.CONFLICT_RESOLVED, {
              key,
              adapter: adapter.name,
            });
          }
        }

        payload = await this.compressionHook.beforeWrite(payload);
        payload = await this.encryptionHook.beforeWrite(payload);

        const envelope = EnterpriseIntegrityVerifier.createEnvelope(payload, {
          version: this.version,
          adapter: adapter.name,
          compressed: this.compressionHook.enabled,
          encrypted: this.encryptionHook.enabled,
        });

        return adapter.set(key, envelope);
      } finally {
        lock.release();
      }
    });
  }

  async remove(key, options = {}) {
    return this.execute("remove", options, async (adapter) => {
      const lock = await this.lockManager.acquire(`${adapter.name}:${key}`, options.lock);

      try {
        return adapter.remove(key);
      } finally {
        lock.release();
      }
    });
  }

  async clear(options = {}) {
    return this.execute("clear", options, async (adapter) => adapter.clear());
  }

  async keys(options = {}) {
    return this.execute("keys", options, async (adapter) => adapter.keys());
  }

  async has(key, options = {}) {
    return this.execute("has", options, async (adapter) => adapter.has(key));
  }

  async batchGet(keys, options = {}) {
    return this.execute("batchGet", options, async () => {
      const result = {};

      for (const key of keys) {
        result[key] = await this.get(key, options);
      }

      return result;
    });
  }

  async batchSet(entries, options = {}) {
    return this.execute("batchSet", options, async () => {
      const transaction = this.createTransaction(options);

      for (const [key, value] of Object.entries(entries || {})) {
        transaction.set(key, value);
      }

      return transaction.commit();
    });
  }

  async batchRemove(keys, options = {}) {
    return this.execute("batchRemove", options, async () => {
      const transaction = this.createTransaction(options);

      for (const key of keys) {
        transaction.remove(key);
      }

      return transaction.commit();
    });
  }

  createTransaction(options = {}) {
    const adapter = this.resolveAdapter(options.adapter || options);

    const transactionAdapter = {
      ...adapter,
      get: (key) => this.get(key, options),
      set: (key, value) => this.set(key, value, options),
      remove: (key) => this.remove(key, options),
      clear: () => adapter.clear(),
      keys: () => adapter.keys(),
      batchSet: (entries) => adapter.batchSet(entries),
    };

    const transaction = new EnterprisePersistenceTransaction(transactionAdapter, options);

    this.auditLogger.log("transaction.created", {
      transactionId: transaction.id,
      adapter: adapter.name,
    });

    this.eventBus.emit(EVENT_TYPES.TRANSACTION_STARTED, {
      transactionId: transaction.id,
      adapter: adapter.name,
    });

    return transaction;
  }

  async healthCheck(options = {}) {
    const adapter = this.resolveAdapter(options.adapter || options);
    const result = await adapter.healthCheck();

    this.auditLogger.log("adapter.healthCheck", result);
    this.eventBus.emit(EVENT_TYPES.HEALTH_CHECK, result);

    return result;
  }

  async healthCheckAll() {
    const results = [];

    for (const adapter of this.registry.adapters.values()) {
      try {
        results.push(await adapter.healthCheck());
      } catch (error) {
        results.push({
          adapter: adapter.name,
          type: adapter.type,
          healthy: false,
          error: error.message,
          code: error.code,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return results;
  }

  getMetrics() {
    return this.metrics.getAll();
  }

  getAuditLog() {
    return this.auditLogger.getEntries();
  }

  on(event, handler) {
    return this.eventBus.on(event, handler);
  }

  async execute(operation, options = {}, handler) {
    const adapter = this.resolveAdapter(options.adapter || options);
    const token = this.metrics.start(operation, adapter.name);

    return this.retryEngine.execute(
      async () => {
        try {
          const result = await handler(adapter);

          this.metrics.end(token, "success");
          this.auditLogger.log(`operation.${operation}.success`, {
            adapter: adapter.name,
            operation,
          });
          this.eventBus.emit(EVENT_TYPES.OPERATION_SUCCESS, {
            adapter: adapter.name,
            operation,
          });

          return result;
        } catch (error) {
          this.metrics.end(token, "failed", {
            error: error.message,
            code: error.code,
          });

          this.auditLogger.log(`operation.${operation}.failed`, {
            adapter: adapter.name,
            operation,
            error: error.message,
            code: error.code,
          });

          this.eventBus.emit(EVENT_TYPES.OPERATION_FAILED, {
            adapter: adapter.name,
            operation,
            error,
          });

          if (error instanceof EnterprisePersistenceAdapterError) {
            throw error;
          }

          throw new EnterprisePersistenceAdapterError(`Persistence operation "${operation}" failed.`, {
            code: "PERSISTENCE_OPERATION_FAILED",
            adapter: adapter.name,
            operation,
            cause: error,
          });
        }
      },
      {
        operation,
        adapter: adapter.name,
      }
    );
  }
}

const EnterprisePersistenceAdapterUtils = Object.freeze({
  createId(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  },

  now() {
    if (typeof performance !== "undefined" && typeof performance.now === "function") {
      return performance.now();
    }

    return Date.now();
  },

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  safeClone(value) {
    if (value === null || value === undefined) return value;

    if (typeof structuredClone === "function") {
      try {
        return structuredClone(value);
      } catch (_) {
        return JSON.parse(JSON.stringify(value));
      }
    }

    return JSON.parse(JSON.stringify(value));
  },

  stableStringify(value) {
    const normalize = (input) => {
      if (Array.isArray(input)) {
        return input.map(normalize);
      }

      if (input && typeof input === "object") {
        return Object.keys(input)
          .sort()
          .reduce((accumulator, key) => {
            accumulator[key] = normalize(input[key]);
            return accumulator;
          }, {});
      }

      return input;
    };

    return JSON.stringify(normalize(value));
  },

  byteSize(value) {
    const text = typeof value === "string" ? value : JSON.stringify(value);

    if (typeof Blob !== "undefined") {
      return new Blob([text]).size;
    }

    return text.length;
  },

  toTimestamp(value) {
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) ? timestamp : 0;
  },

  getLocalStorage() {
    try {
      return typeof window !== "undefined" ? window.localStorage : null;
    } catch (_) {
      return null;
    }
  },

  getSessionStorage() {
    try {
      return typeof window !== "undefined" ? window.sessionStorage : null;
    } catch (_) {
      return null;
    }
  },

  getIndexedDB() {
    try {
      if (typeof indexedDB !== "undefined") return indexedDB;
      if (typeof window !== "undefined") {
        return window.indexedDB || window.mozIndexedDB || window.webkitIndexedDB || window.msIndexedDB;
      }
      return null;
    } catch (_) {
      return null;
    }
  },
});

export {
  ADAPTER_TYPES,
  EVENT_TYPES,
  TRANSACTION_STATES,
  ENTERPRISE_PERSISTENCE_ADAPTER_VERSION,
  EnterprisePersistenceAdapter,
  EnterprisePersistenceAdapterError,
  EnterpriseStorageAdapterInterface,
  EnterpriseMemoryAdapter,
  EnterpriseLocalStorageAdapter,
  EnterpriseSessionStorageAdapter,
  EnterpriseIndexedDBAdapter,
  EnterpriseAdapterRegistry,
  EnterprisePersistenceTransaction,
  EnterpriseRetryEngine,
  EnterpriseLockManager,
  EnterpriseConflictResolver,
  EnterpriseMigrationManager,
  EnterpriseIntegrityVerifier,
  EnterpriseAuditLogger,
  EnterprisePerformanceMetrics,
  EnterpriseEventBus,
};

export default EnterprisePersistenceAdapter;