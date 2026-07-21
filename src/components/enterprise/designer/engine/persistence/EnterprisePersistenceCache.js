/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * EnterprisePersistenceCache.js
 *
 * Enterprise-grade persistence cache engine.
 */

export default class EnterprisePersistenceCache {
  constructor(options = {}) {
    this.options = {
      enabled: true,
      defaultTTL: 5 * 60 * 1000,
      maxMemoryEntries: 1000,
      maxPersistentEntries: 5000,
      namespace: "default",
      region: "global",
      strategy: "LRU",
      writeMode: "write-through",
      compression: false,
      encryption: false,
      integrity: true,
      checksum: true,
      audit: true,
      schedulerInterval: 30 * 1000,
      distributedEnabled: false,
      ...options,
    };

    this.engine = options.engine || null;
    this.adapter = options.adapter || null;
    this.store = options.store || null;
    this.serializer = options.serializer || null;
    this.validator = options.validator || null;
    this.recovery = options.recovery || null;
    this.versionManager = options.versionManager || null;
    this.migration = options.migration || null;
    this.backup = options.backup || null;
    this.compression = options.compressionEngine || null;
    this.encryption = options.encryptionEngine || null;
    this.integrity = options.integrityEngine || null;
    this.checksum = options.checksumEngine || null;
    this.exporter = options.exporter || null;
    this.importer = options.importer || null;
    this.audit = options.audit || null;
    this.snapshot = options.snapshot || null;
    this.transaction = options.transaction || null;
    this.logger = options.logger || console;

    this.lifecycleHooks = new Map();
    this.metricsHooks = new Set();

    this.registry = new Map();
    this.namespaces = new Map();
    this.regions = new Map();
    this.tags = new Map();
    this.dependencies = new Map();
    this.reverseDependencies = new Map();

    this.memoryCache = new Map();
    this.persistentCache = new Map();
    this.distributedProvider = options.distributedProvider || null;

    this.writeBackQueue = new Map();
    this.locks = new Map();

    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      invalidations: 0,
      expirations: 0,
      writeThrough: 0,
      writeBack: 0,
      readThrough: 0,
      warmups: 0,
      preloads: 0,
      recoveries: 0,
      integrityFailures: 0,
      checksumFailures: 0,
      errors: 0,
      startedAt: Date.now(),
    };

    this.scheduler = null;
    this.started = false;
  }

  async start() {
    if (this.started || !this.options.enabled) return this;

    this.started = true;
    await this.runHook("beforeStart");

    this.scheduler = setInterval(() => {
      this.expireEntries().catch((error) => this.handleError("expiration_scheduler", error));
      this.flushWriteBack().catch((error) => this.handleError("write_back_flush", error));
    }, this.options.schedulerInterval);

    await this.auditEvent("cache.started", {
      namespace: this.options.namespace,
      region: this.options.region,
    });

    await this.runHook("afterStart");
    return this;
  }

  async stop() {
    if (!this.started) return this;

    await this.runHook("beforeStop");

    if (this.scheduler) {
      clearInterval(this.scheduler);
      this.scheduler = null;
    }

    await this.flushWriteBack();
    this.started = false;

    await this.auditEvent("cache.stopped", {});
    await this.runHook("afterStop");

    return this;
  }

  registerNamespace(namespace, config = {}) {
    this.namespaces.set(namespace, {
      name: namespace,
      ttl: config.ttl ?? this.options.defaultTTL,
      strategy: config.strategy || this.options.strategy,
      maxEntries: config.maxEntries || this.options.maxMemoryEntries,
      createdAt: Date.now(),
      metadata: config.metadata || {},
    });

    return this;
  }

  registerRegion(namespace, region, config = {}) {
    const key = this.composeRegionKey(namespace, region);

    this.regions.set(key, {
      namespace,
      region,
      ttl: config.ttl ?? this.options.defaultTTL,
      strategy: config.strategy || this.options.strategy,
      maxEntries: config.maxEntries || this.options.maxMemoryEntries,
      writeMode: config.writeMode || this.options.writeMode,
      createdAt: Date.now(),
      metadata: config.metadata || {},
    });

    return this;
  }

  register(key, config = {}) {
    const cacheKey = this.normalizeKey(key, config);

    this.registry.set(cacheKey, {
      key: cacheKey,
      namespace: config.namespace || this.options.namespace,
      region: config.region || this.options.region,
      ttl: config.ttl ?? this.options.defaultTTL,
      tags: Array.isArray(config.tags) ? config.tags : [],
      dependencies: Array.isArray(config.dependencies) ? config.dependencies : [],
      strategy: config.strategy || this.options.strategy,
      writeMode: config.writeMode || this.options.writeMode,
      createdAt: Date.now(),
      metadata: config.metadata || {},
    });

    return this;
  }

  async get(key, options = {}) {
    return this.withLock(`get:${this.normalizeKey(key, options)}`, async () => {
      const cacheKey = this.normalizeKey(key, options);

      await this.runHook("beforeGet", { key: cacheKey });

      let entry = this.memoryCache.get(cacheKey);
      if (entry && !this.isExpired(entry)) {
        this.touch(entry);
        this.stats.hits++;
        this.emitMetrics("hit", entry);
        await this.runHook("afterGet", { key: cacheKey, layer: "L1", hit: true });
        return this.decodeEntry(entry);
      }

      entry = this.persistentCache.get(cacheKey);
      if (entry && !this.isExpired(entry)) {
        await this.verifyEntry(entry);
        this.promoteToMemory(cacheKey, entry);
        this.touch(entry);
        this.stats.hits++;
        this.emitMetrics("hit", entry);
        await this.runHook("afterGet", { key: cacheKey, layer: "L2", hit: true });
        return this.decodeEntry(entry);
      }

      if (this.options.distributedEnabled && this.distributedProvider?.get) {
        entry = await this.distributedProvider.get(cacheKey);
        if (entry && !this.isExpired(entry)) {
          await this.verifyEntry(entry);
          this.promoteToPersistent(cacheKey, entry);
          this.promoteToMemory(cacheKey, entry);
          this.touch(entry);
          this.stats.hits++;
          this.emitMetrics("hit", entry);
          await this.runHook("afterGet", { key: cacheKey, layer: "L3", hit: true });
          return this.decodeEntry(entry);
        }
      }

      this.stats.misses++;
      this.emitMetrics("miss", { key: cacheKey });

      if (typeof options.readThrough === "function") {
        this.stats.readThrough++;
        const value = await options.readThrough();
        await this.set(cacheKey, value, options);
        await this.runHook("afterGet", { key: cacheKey, layer: "read-through", hit: false });
        return value;
      }

      await this.runHook("afterGet", { key: cacheKey, hit: false });
      return options.defaultValue;
    });
  }

  async set(key, value, options = {}) {
    return this.withLock(`set:${this.normalizeKey(key, options)}`, async () => {
      const cacheKey = this.normalizeKey(key, options);

      await this.runHook("beforeSet", { key: cacheKey, value });

      if (this.validator?.validate) {
        await this.validator.validate(value);
      }

      const entry = await this.createEntry(cacheKey, value, options);

      this.memoryCache.set(cacheKey, entry);
      this.promoteToPersistent(cacheKey, entry);

      if (this.options.distributedEnabled && this.distributedProvider?.set) {
        await this.distributedProvider.set(cacheKey, entry);
      }

      this.indexEntry(entry);
      this.enforceLimits(entry.namespace, entry.region);

      const writeMode = options.writeMode || this.getRegionConfig(entry.namespace, entry.region)?.writeMode || this.options.writeMode;

      if (writeMode === "write-back") {
        this.writeBackQueue.set(cacheKey, entry);
        this.stats.writeBack++;
      } else {
        await this.writeThrough(entry);
        this.stats.writeThrough++;
      }

      this.stats.sets++;
      this.emitMetrics("set", entry);

      await this.auditEvent("cache.set", {
        key: cacheKey,
        namespace: entry.namespace,
        region: entry.region,
        ttl: entry.ttl,
      });

      await this.runHook("afterSet", { key: cacheKey, entry });

      return entry;
    });
  }

  async delete(key, options = {}) {
    return this.withLock(`delete:${this.normalizeKey(key, options)}`, async () => {
      const cacheKey = this.normalizeKey(key, options);

      await this.runHook("beforeDelete", { key: cacheKey });

      const entry = this.memoryCache.get(cacheKey) || this.persistentCache.get(cacheKey);

      this.memoryCache.delete(cacheKey);
      this.persistentCache.delete(cacheKey);
      this.writeBackQueue.delete(cacheKey);
      this.registry.delete(cacheKey);

      if (this.options.distributedEnabled && this.distributedProvider?.delete) {
        await this.distributedProvider.delete(cacheKey);
      }

      if (entry) this.unindexEntry(entry);

      this.stats.deletes++;
      this.emitMetrics("delete", { key: cacheKey });

      await this.auditEvent("cache.delete", { key: cacheKey });
      await this.runHook("afterDelete", { key: cacheKey });

      return true;
    });
  }

  async invalidate(target = {}, options = {}) {
    await this.runHook("beforeInvalidate", { target });

    const keys = new Set();

    if (typeof target === "string") {
      keys.add(this.normalizeKey(target, options));
    }

    if (target.key) {
      keys.add(this.normalizeKey(target.key, target));
    }

    if (target.namespace || target.region) {
      for (const entry of this.memoryCache.values()) {
        if (
          (!target.namespace || entry.namespace === target.namespace) &&
          (!target.region || entry.region === target.region)
        ) {
          keys.add(entry.key);
        }
      }
    }

    if (target.tag && this.tags.has(target.tag)) {
      for (const key of this.tags.get(target.tag)) keys.add(key);
    }

    if (target.dependency && this.reverseDependencies.has(target.dependency)) {
      for (const key of this.reverseDependencies.get(target.dependency)) keys.add(key);
    }

    for (const key of keys) {
      await this.delete(key, options);
      await this.invalidateDependents(key, options);
    }

    this.stats.invalidations += keys.size;

    await this.auditEvent("cache.invalidate", {
      count: keys.size,
      target,
    });

    await this.runHook("afterInvalidate", { target, keys: [...keys] });

    return [...keys];
  }

  async invalidateDependents(key, options = {}) {
    const dependents = this.reverseDependencies.get(key);
    if (!dependents) return [];

    const invalidated = [];

    for (const dependentKey of dependents) {
      await this.delete(dependentKey, options);
      invalidated.push(dependentKey);
      invalidated.push(...await this.invalidateDependents(dependentKey, options));
    }

    return invalidated;
  }

  async warm(entries = [], options = {}) {
    await this.runHook("beforeWarm", { count: entries.length });

    for (const item of entries) {
      const key = item.key;
      const value = typeof item.value === "function" ? await item.value() : item.value;
      await this.set(key, value, { ...options, ...item.options });
    }

    this.stats.warmups += entries.length;

    await this.auditEvent("cache.warm", { count: entries.length });
    await this.runHook("afterWarm", { count: entries.length });

    return entries.length;
  }

  async preload(loader, options = {}) {
    if (typeof loader !== "function") {
      throw new TypeError("EnterprisePersistenceCache.preload requires a loader function.");
    }

    const entries = await loader();
    const normalized = Array.isArray(entries) ? entries : [];

    const count = await this.warm(normalized, options);
    this.stats.preloads += count;

    await this.auditEvent("cache.preload", { count });
    return count;
  }

  async snapshotCache(options = {}) {
    const payload = {
      createdAt: Date.now(),
      namespace: options.namespace || null,
      region: options.region || null,
      entries: [...this.persistentCache.values()].filter((entry) => {
        return (!options.namespace || entry.namespace === options.namespace) &&
          (!options.region || entry.region === options.region);
      }),
      stats: this.getStats(),
    };

    if (this.snapshot?.create) {
      return this.snapshot.create(payload, options);
    }

    return payload;
  }

  async restoreSnapshot(snapshotPayload, options = {}) {
    const payload = snapshotPayload?.entries ? snapshotPayload : snapshotPayload?.payload;

    if (!payload?.entries) {
      throw new Error("Invalid cache snapshot payload.");
    }

    await this.clear(options);

    for (const entry of payload.entries) {
      await this.verifyEntry(entry);
      this.persistentCache.set(entry.key, entry);
      this.promoteToMemory(entry.key, entry);
      this.indexEntry(entry);
    }

    await this.auditEvent("cache.snapshot.restore", {
      count: payload.entries.length,
    });

    return payload.entries.length;
  }

  async backupCache(options = {}) {
    const snapshot = await this.snapshotCache(options);

    if (this.backup?.createBackup) {
      return this.backup.createBackup(snapshot, {
        type: "cache",
        ...options,
      });
    }

    return snapshot;
  }

  async recover(options = {}) {
    try {
      if (this.recovery?.recover) {
        const recovered = await this.recovery.recover({
          type: "cache",
          namespace: options.namespace,
          region: options.region,
        });

        if (recovered) {
          this.stats.recoveries++;
          await this.restoreSnapshot(recovered, options);
          return recovered;
        }
      }

      return null;
    } catch (error) {
      await this.handleError("cache.recover", error);
      throw error;
    }
  }

  async clear(options = {}) {
    const namespace = options.namespace;
    const region = options.region;

    for (const entry of [...this.memoryCache.values()]) {
      if ((!namespace || entry.namespace === namespace) && (!region || entry.region === region)) {
        await this.delete(entry.key, options);
      }
    }

    await this.auditEvent("cache.clear", { namespace, region });
    return true;
  }

  async flushWriteBack() {
    if (!this.writeBackQueue.size) return 0;

    let flushed = 0;

    for (const [key, entry] of [...this.writeBackQueue.entries()]) {
      await this.writeThrough(entry);
      this.writeBackQueue.delete(key);
      flushed++;
    }

    await this.auditEvent("cache.writeback.flush", { count: flushed });
    return flushed;
  }

  async writeThrough(entry) {
    if (this.store?.set) {
      await this.store.set(entry.key, await this.decodeEntry(entry));
      return true;
    }

    if (this.adapter?.save) {
      await this.adapter.save(entry.key, await this.decodeEntry(entry));
      return true;
    }

    if (this.engine?.save) {
      await this.engine.save(entry.key, await this.decodeEntry(entry));
      return true;
    }

    return false;
  }

  async createEntry(key, value, options = {}) {
    const namespace = options.namespace || this.options.namespace;
    const region = options.region || this.options.region;
    const ttl = options.ttl ?? this.getRegionConfig(namespace, region)?.ttl ?? this.options.defaultTTL;

    let payload = value;

    if (this.serializer?.serialize) {
      payload = await this.serializer.serialize(payload);
    }

    if (this.options.compression || options.compression) {
      if (this.compression?.compress) payload = await this.compression.compress(payload);
    }

    if (this.options.encryption || options.encryption) {
      if (this.encryption?.encrypt) payload = await this.encryption.encrypt(payload);
    }

    const entry = {
      key,
      namespace,
      region,
      value: payload,
      ttl,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: ttl > 0 ? Date.now() + ttl : null,
      hits: 0,
      frequency: 0,
      lastAccessedAt: null,
      tags: Array.isArray(options.tags) ? options.tags : [],
      dependencies: Array.isArray(options.dependencies) ? options.dependencies : [],
      compressed: Boolean(this.options.compression || options.compression),
      encrypted: Boolean(this.options.encryption || options.encryption),
      metadata: options.metadata || {},
      integrity: null,
      checksum: null,
    };

    if (this.options.checksum && this.checksum?.generate) {
      entry.checksum = await this.checksum.generate(entry.value);
    }

    if (this.options.integrity && this.integrity?.sign) {
      entry.integrity = await this.integrity.sign(entry);
    }

    return entry;
  }

  async decodeEntry(entry) {
    let payload = entry.value;

    if (entry.encrypted && this.encryption?.decrypt) {
      payload = await this.encryption.decrypt(payload);
    }

    if (entry.compressed && this.compression?.decompress) {
      payload = await this.compression.decompress(payload);
    }

    if (this.serializer?.deserialize) {
      payload = await this.serializer.deserialize(payload);
    }

    return payload;
  }

  async verifyEntry(entry) {
    if (this.options.checksum && entry.checksum && this.checksum?.verify) {
      const valid = await this.checksum.verify(entry.value, entry.checksum);
      if (!valid) {
        this.stats.checksumFailures++;
        throw new Error(`Cache checksum verification failed for key: ${entry.key}`);
      }
    }

    if (this.options.integrity && entry.integrity && this.integrity?.verify) {
      const valid = await this.integrity.verify(entry, entry.integrity);
      if (!valid) {
        this.stats.integrityFailures++;
        throw new Error(`Cache integrity verification failed for key: ${entry.key}`);
      }
    }

    return true;
  }

  promoteToMemory(key, entry) {
    this.memoryCache.set(key, entry);
    this.enforceLimits(entry.namespace, entry.region);
  }

  promoteToPersistent(key, entry) {
    this.persistentCache.set(key, entry);

    if (this.persistentCache.size > this.options.maxPersistentEntries) {
      const removable = this.selectEvictionCandidates(
        [...this.persistentCache.values()],
        this.persistentCache.size - this.options.maxPersistentEntries,
        this.options.strategy
      );

      for (const candidate of removable) {
        this.persistentCache.delete(candidate.key);
      }
    }
  }

  enforceLimits(namespace, region) {
    const config = this.getRegionConfig(namespace, region);
    const maxEntries = config?.maxEntries || this.options.maxMemoryEntries;

    const entries = [...this.memoryCache.values()].filter((entry) => {
      return entry.namespace === namespace && entry.region === region;
    });

    if (entries.length <= maxEntries) return;

    const candidates = this.selectEvictionCandidates(
      entries,
      entries.length - maxEntries,
      config?.strategy || this.options.strategy
    );

    for (const entry of candidates) {
      this.memoryCache.delete(entry.key);
    }
  }

  selectEvictionCandidates(entries, count, strategy = "LRU") {
    const sorted = [...entries];

    if (strategy === "LFU") {
      sorted.sort((a, b) => {
        if (a.frequency !== b.frequency) return a.frequency - b.frequency;
        return (a.lastAccessedAt || 0) - (b.lastAccessedAt || 0);
      });
    } else {
      sorted.sort((a, b) => (a.lastAccessedAt || a.createdAt) - (b.lastAccessedAt || b.createdAt));
    }

    return sorted.slice(0, Math.max(0, count));
  }

  async expireEntries() {
    const now = Date.now();
    const expired = [];

    for (const entry of this.memoryCache.values()) {
      if (entry.expiresAt && entry.expiresAt <= now) expired.push(entry.key);
    }

    for (const key of expired) {
      await this.delete(key);
    }

    this.stats.expirations += expired.length;

    if (expired.length) {
      await this.auditEvent("cache.expired", { count: expired.length });
    }

    return expired;
  }

  touch(entry) {
    entry.hits++;
    entry.frequency++;
    entry.lastAccessedAt = Date.now();
  }

  isExpired(entry) {
    return Boolean(entry?.expiresAt && entry.expiresAt <= Date.now());
  }

  indexEntry(entry) {
    for (const tag of entry.tags) {
      if (!this.tags.has(tag)) this.tags.set(tag, new Set());
      this.tags.get(tag).add(entry.key);
    }

    if (!this.dependencies.has(entry.key)) {
      this.dependencies.set(entry.key, new Set());
    }

    for (const dependency of entry.dependencies) {
      this.dependencies.get(entry.key).add(dependency);

      if (!this.reverseDependencies.has(dependency)) {
        this.reverseDependencies.set(dependency, new Set());
      }

      this.reverseDependencies.get(dependency).add(entry.key);
    }
  }

  unindexEntry(entry) {
    for (const tag of entry.tags || []) {
      const set = this.tags.get(tag);
      if (set) {
        set.delete(entry.key);
        if (!set.size) this.tags.delete(tag);
      }
    }

    const dependencies = this.dependencies.get(entry.key);
    if (dependencies) {
      for (const dependency of dependencies) {
        const reverse = this.reverseDependencies.get(dependency);
        if (reverse) {
          reverse.delete(entry.key);
          if (!reverse.size) this.reverseDependencies.delete(dependency);
        }
      }
    }

    this.dependencies.delete(entry.key);
  }

  composeRegionKey(namespace, region) {
    return `${namespace || this.options.namespace}:${region || this.options.region}`;
  }

  getRegionConfig(namespace, region) {
    return this.regions.get(this.composeRegionKey(namespace, region));
  }

  normalizeKey(key, options = {}) {
    const namespace = options.namespace || this.options.namespace;
    const region = options.region || this.options.region;

    if (String(key).includes("::")) return String(key);

    return `${namespace}:${region}::${String(key)}`;
  }

  async withLock(lockKey, fn) {
    while (this.locks.has(lockKey)) {
      await this.locks.get(lockKey);
    }

    let release;
    const lock = new Promise((resolve) => {
      release = resolve;
    });

    this.locks.set(lockKey, lock);

    try {
      return await fn();
    } finally {
      this.locks.delete(lockKey);
      release();
    }
  }

  onLifecycle(event, handler) {
    if (!this.lifecycleHooks.has(event)) {
      this.lifecycleHooks.set(event, new Set());
    }

    this.lifecycleHooks.get(event).add(handler);
    return () => this.lifecycleHooks.get(event)?.delete(handler);
  }

  onMetrics(handler) {
    this.metricsHooks.add(handler);
    return () => this.metricsHooks.delete(handler);
  }

  async runHook(event, payload = {}) {
    const handlers = this.lifecycleHooks.get(event);
    if (!handlers) return;

    for (const handler of handlers) {
      await handler(payload, this);
    }
  }

  emitMetrics(type, payload) {
    const metric = {
      type,
      payload,
      stats: this.getStats(),
      timestamp: Date.now(),
    };

    for (const handler of this.metricsHooks) {
      try {
        handler(metric, this);
      } catch (error) {
        this.handleError("metrics_hook", error);
      }
    }
  }

  async auditEvent(type, payload = {}) {
    if (!this.options.audit) return;

    const event = {
      type,
      payload,
      component: "EnterprisePersistenceCache",
      timestamp: Date.now(),
    };

    if (this.audit?.record) {
      await this.audit.record(event);
      return;
    }

    if (this.audit?.log) {
      await this.audit.log(event);
    }
  }

  async handleError(context, error) {
    this.stats.errors++;

    if (this.logger?.error) {
      this.logger.error(`[EnterprisePersistenceCache] ${context}`, error);
    }

    await this.auditEvent("cache.error", {
      context,
      message: error?.message || String(error),
    });
  }

  getStats() {
    return {
      ...this.stats,
      uptime: Date.now() - this.stats.startedAt,
      memoryEntries: this.memoryCache.size,
      persistentEntries: this.persistentCache.size,
      writeBackQueue: this.writeBackQueue.size,
      namespaces: this.namespaces.size,
      regions: this.regions.size,
      tags: this.tags.size,
      dependencies: this.dependencies.size,
      hitRatio:
        this.stats.hits + this.stats.misses === 0
          ? 0
          : this.stats.hits / (this.stats.hits + this.stats.misses),
    };
  }

  getRegistry() {
    return [...this.registry.values()];
  }

  getNamespaces() {
    return [...this.namespaces.values()];
  }

  getRegions() {
    return [...this.regions.values()];
  }

  getDependencyGraph() {
    return {
      dependencies: Object.fromEntries(
        [...this.dependencies.entries()].map(([key, value]) => [key, [...value]])
      ),
      reverseDependencies: Object.fromEntries(
        [...this.reverseDependencies.entries()].map(([key, value]) => [key, [...value]])
      ),
    };
  }
}

export { EnterprisePersistenceCache };