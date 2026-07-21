/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceSnapshot.js
 */

class EnterprisePersistenceSnapshot {
  constructor(options = {}) {
    this.engine = options.engine || null;
    this.adapter = options.adapter || null;
    this.store = options.store || null;
    this.serializer = options.serializer || null;
    this.validator = options.validator || null;
    this.recovery = options.recovery || null;
    this.versionManager = options.versionManager || null;
    this.migration = options.migration || null;
    this.backup = options.backup || null;
    this.compression = options.compression || null;
    this.encryption = options.encryption || null;
    this.integrity = options.integrity || null;
    this.checksum = options.checksum || null;
    this.exporter = options.exporter || null;
    this.importer = options.importer || null;
    this.audit = options.audit || null;

    this.namespace = options.namespace || "inteliora.persistence.snapshots";
    this.registryKey = `${this.namespace}.registry`;
    this.catalogKey = `${this.namespace}.catalog`;

    this.snapshots = new Map();
    this.catalog = new Map();

    this.defaultRetentionPolicy = {
      maxSnapshots: options.maxSnapshots || 100,
      maxAgeMs: options.maxAgeMs || 1000 * 60 * 60 * 24 * 90,
      keepFullSnapshots: options.keepFullSnapshots || 10,
      archiveBeforeDelete: options.archiveBeforeDelete !== false
    };

    this.hooks = {
      beforeCreate: [],
      afterCreate: [],
      beforeRestore: [],
      afterRestore: [],
      beforeDelete: [],
      afterDelete: [],
      beforeArchive: [],
      afterArchive: []
    };

    this.stats = {
      created: 0,
      restored: 0,
      deleted: 0,
      archived: 0,
      failed: 0,
      lastSnapshotAt: null,
      lastRestoreAt: null
    };

    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return this;

    await this.loadRegistry();
    await this.loadCatalog();

    this.initialized = true;
    this.log("snapshot.initialized", {
      registrySize: this.snapshots.size,
      catalogSize: this.catalog.size
    });

    return this;
  }

  async createFullSnapshot(payload, options = {}) {
    return this.createSnapshot(payload, {
      ...options,
      type: "full",
      baseSnapshotId: null
    });
  }

  async createIncrementalSnapshot(payload, options = {}) {
    const baseSnapshot = options.baseSnapshotId
      ? this.snapshots.get(options.baseSnapshotId)
      : this.getLatestSnapshot();

    return this.createSnapshot(payload, {
      ...options,
      type: "incremental",
      baseSnapshotId: baseSnapshot ? baseSnapshot.id : null
    });
  }

  async createDifferentialSnapshot(payload, options = {}) {
    const baseSnapshot = options.baseSnapshotId
      ? this.snapshots.get(options.baseSnapshotId)
      : this.getLatestFullSnapshot();

    return this.createSnapshot(payload, {
      ...options,
      type: "differential",
      baseSnapshotId: baseSnapshot ? baseSnapshot.id : null
    });
  }

  async createSnapshot(payload, options = {}) {
    await this.initialize();

    const type = options.type || "full";
    const now = new Date().toISOString();
    const id = options.id || this.generateSnapshotId(type);

    await this.runHooks("beforeCreate", { id, type, payload, options });

    try {
      const version = await this.resolveVersion(payload, options);
      const preparedPayload = await this.prepareSnapshotPayload(payload, options);
      const snapshotData = await this.buildSnapshotData(preparedPayload, options);

      const checksumValue = await this.createChecksum(snapshotData);
      const integrityProof = await this.createIntegrityProof(snapshotData, checksumValue);

      const snapshot = Object.freeze({
        id,
        type,
        immutable: true,
        createdAt: now,
        updatedAt: now,
        version,
        baseSnapshotId: options.baseSnapshotId || null,
        parentChain: this.resolveParentChain(options.baseSnapshotId),
        tags: Array.isArray(options.tags) ? [...options.tags] : [],
        labels: { ...(options.labels || {}) },
        metadata: Object.freeze({
          source: options.source || "persistence-engine",
          author: options.author || "system",
          reason: options.reason || null,
          environment: options.environment || "enterprise",
          schemaVersion: version,
          compressed: Boolean(options.compress),
          encrypted: Boolean(options.encrypt),
          archived: false,
          retentionPolicy: {
            ...this.defaultRetentionPolicy,
            ...(options.retentionPolicy || {})
          }
        }),
        checksum: checksumValue,
        integrity: integrityProof,
        statistics: this.calculateSnapshotStatistics(snapshotData),
        data: snapshotData
      });

      await this.validateSnapshot(snapshot);
      await this.persistSnapshot(snapshot);
      await this.registerSnapshot(snapshot);
      await this.updateCatalog(snapshot);

      this.stats.created += 1;
      this.stats.lastSnapshotAt = now;

      await this.applyRetentionPolicy(snapshot.metadata.retentionPolicy);
      await this.runHooks("afterCreate", { snapshot });

      this.auditEvent("snapshot.created", snapshot);
      this.log("snapshot.created", {
        id: snapshot.id,
        type: snapshot.type,
        version: snapshot.version
      });

      return snapshot;
    } catch (error) {
      this.stats.failed += 1;
      this.auditFailure("snapshot.create.failed", error, { id, type });
      throw this.wrapError("SNAPSHOT_CREATE_FAILED", error);
    }
  }

  async restoreSnapshot(snapshotId, options = {}) {
    await this.initialize();

    const snapshot = await this.getSnapshot(snapshotId);
    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    await this.runHooks("beforeRestore", { snapshot, options });

    try {
      await this.verifySnapshot(snapshot);

      const plan = await this.createRestorePlan(snapshotId, options);

      if (options.previewOnly) {
        return this.previewRestore(plan);
      }

      if (this.recovery && typeof this.recovery.createRecoveryPoint === "function") {
        await this.recovery.createRecoveryPoint({
          reason: "before-snapshot-restore",
          snapshotId
        });
      }

      const restoredPayload = await this.materializeSnapshot(snapshot, plan, options);

      if (this.validator && typeof this.validator.validate === "function") {
        await this.validator.validate(restoredPayload);
      }

      if (this.store && typeof this.store.write === "function") {
        await this.store.write(restoredPayload, options);
      } else if (this.adapter && typeof this.adapter.save === "function") {
        await this.adapter.save(restoredPayload, options);
      }

      this.stats.restored += 1;
      this.stats.lastRestoreAt = new Date().toISOString();

      await this.runHooks("afterRestore", { snapshot, payload: restoredPayload, plan });

      this.auditEvent("snapshot.restored", snapshot, { plan });
      this.log("snapshot.restored", { id: snapshot.id });

      return {
        restored: true,
        snapshotId,
        plan,
        payload: options.returnPayload ? restoredPayload : undefined
      };
    } catch (error) {
      this.stats.failed += 1;
      this.auditFailure("snapshot.restore.failed", error, { snapshotId });
      throw this.wrapError("SNAPSHOT_RESTORE_FAILED", error);
    }
  }

  async createRestorePlan(snapshotId, options = {}) {
    await this.initialize();

    const snapshot = await this.getSnapshot(snapshotId);
    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    const chain = await this.resolveRestoreChain(snapshot);

    return Object.freeze({
      snapshotId,
      type: snapshot.type,
      version: snapshot.version,
      targetVersion: options.targetVersion || snapshot.version,
      requiresMigration: Boolean(options.targetVersion && options.targetVersion !== snapshot.version),
      chain: chain.map(item => ({
        id: item.id,
        type: item.type,
        version: item.version,
        createdAt: item.createdAt
      })),
      verificationSteps: [
        "checksum",
        "integrity",
        "immutability",
        "schema-version",
        "payload-validation"
      ],
      estimatedObjects: snapshot.statistics.objects,
      estimatedBytes: snapshot.statistics.bytes,
      destructive: options.destructive === true,
      previewAvailable: true,
      createdAt: new Date().toISOString()
    });
  }

  async previewRestore(plan) {
    return Object.freeze({
      preview: true,
      snapshotId: plan.snapshotId,
      chainLength: plan.chain.length,
      requiresMigration: plan.requiresMigration,
      targetVersion: plan.targetVersion,
      estimatedObjects: plan.estimatedObjects,
      estimatedBytes: plan.estimatedBytes,
      verificationSteps: plan.verificationSteps,
      destructive: plan.destructive
    });
  }

  async exportSnapshot(snapshotId, options = {}) {
    const snapshot = await this.getSnapshot(snapshotId);
    if (!snapshot) throw new Error(`Snapshot not found: ${snapshotId}`);

    await this.verifySnapshot(snapshot);

    if (this.exporter && typeof this.exporter.export === "function") {
      return this.exporter.export(snapshot, {
        ...options,
        artifactType: "snapshot"
      });
    }

    return JSON.stringify({
      format: "inteliora.persistence.snapshot",
      exportedAt: new Date().toISOString(),
      snapshot
    });
  }

  async importSnapshot(input, options = {}) {
    await this.initialize();

    let imported;

    if (this.importer && typeof this.importer.import === "function") {
      imported = await this.importer.import(input, {
        ...options,
        artifactType: "snapshot"
      });
    } else {
      imported = typeof input === "string" ? JSON.parse(input) : input;
    }

    const snapshot = imported.snapshot || imported;

    await this.validateSnapshot(snapshot);
    await this.verifySnapshot(snapshot);
    await this.persistSnapshot(snapshot);
    await this.registerSnapshot(snapshot);
    await this.updateCatalog(snapshot);

    this.auditEvent("snapshot.imported", snapshot);
    this.log("snapshot.imported", { id: snapshot.id });

    return snapshot;
  }

  async archiveSnapshot(snapshotId, options = {}) {
    const snapshot = await this.getSnapshot(snapshotId);
    if (!snapshot) throw new Error(`Snapshot not found: ${snapshotId}`);

    await this.runHooks("beforeArchive", { snapshot, options });

    let archiveResult = null;

    if (this.backup && typeof this.backup.createBackup === "function") {
      archiveResult = await this.backup.createBackup(snapshot, {
        ...options,
        reason: "snapshot-archive",
        snapshotId
      });
    }

    const archivedSnapshot = Object.freeze({
      ...snapshot,
      metadata: Object.freeze({
        ...snapshot.metadata,
        archived: true,
        archivedAt: new Date().toISOString(),
        archiveRef: archiveResult || null
      })
    });

    await this.persistSnapshot(archivedSnapshot);
    await this.registerSnapshot(archivedSnapshot);
    await this.updateCatalog(archivedSnapshot);

    this.stats.archived += 1;

    await this.runHooks("afterArchive", { snapshot: archivedSnapshot, archiveResult });
    this.auditEvent("snapshot.archived", archivedSnapshot);

    return archivedSnapshot;
  }

  async deleteSnapshot(snapshotId, options = {}) {
    await this.initialize();

    const snapshot = await this.getSnapshot(snapshotId);
    if (!snapshot) return false;

    await this.runHooks("beforeDelete", { snapshot, options });

    if (options.archive !== false) {
      await this.archiveSnapshot(snapshotId, options);
    }

    this.snapshots.delete(snapshotId);
    this.catalog.delete(snapshotId);

    if (this.store && typeof this.store.delete === "function") {
      await this.store.delete(this.snapshotStorageKey(snapshotId));
    } else if (this.adapter && typeof this.adapter.remove === "function") {
      await this.adapter.remove(this.snapshotStorageKey(snapshotId));
    }

    await this.saveRegistry();
    await this.saveCatalog();

    this.stats.deleted += 1;

    await this.runHooks("afterDelete", { snapshot, options });
    this.auditEvent("snapshot.deleted", snapshot);

    return true;
  }

  async verifySnapshot(snapshot) {
    const recalculatedChecksum = await this.createChecksum(snapshot.data);

    if (snapshot.checksum !== recalculatedChecksum) {
      throw new Error(`Snapshot checksum mismatch: ${snapshot.id}`);
    }

    if (this.integrity && typeof this.integrity.verify === "function") {
      const valid = await this.integrity.verify(snapshot.data, snapshot.integrity);
      if (!valid) {
        throw new Error(`Snapshot integrity verification failed: ${snapshot.id}`);
      }
    }

    if (!snapshot.immutable) {
      throw new Error(`Snapshot is not immutable: ${snapshot.id}`);
    }

    return true;
  }

  async validateSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object") {
      throw new Error("Invalid snapshot object");
    }

    const required = ["id", "type", "createdAt", "version", "checksum", "data"];
    for (const field of required) {
      if (!snapshot[field]) {
        throw new Error(`Invalid snapshot: missing ${field}`);
      }
    }

    if (!["full", "incremental", "differential"].includes(snapshot.type)) {
      throw new Error(`Invalid snapshot type: ${snapshot.type}`);
    }

    if (snapshot.type !== "full" && !snapshot.baseSnapshotId) {
      throw new Error(`${snapshot.type} snapshot requires baseSnapshotId`);
    }

    if (this.validator && typeof this.validator.validateSnapshot === "function") {
      await this.validator.validateSnapshot(snapshot);
    }

    return true;
  }

  async materializeSnapshot(snapshot, plan, options = {}) {
    const chain = await this.resolveRestoreChain(snapshot);
    let payload = null;

    for (const item of chain) {
      const data = await this.unpackSnapshotData(item);

      if (item.type === "full") {
        payload = data;
      } else {
        payload = this.applyDelta(payload, data);
      }
    }

    if (plan.requiresMigration && this.migration && typeof this.migration.migrate === "function") {
      payload = await this.migration.migrate(payload, {
        fromVersion: snapshot.version,
        toVersion: plan.targetVersion
      });
    }

    return payload;
  }

  async prepareSnapshotPayload(payload, options = {}) {
    if (this.serializer && typeof this.serializer.serialize === "function") {
      return this.serializer.serialize(payload, options);
    }

    return JSON.parse(JSON.stringify(payload));
  }

  async buildSnapshotData(payload, options = {}) {
    let data = payload;

    if (options.type === "incremental" || options.type === "differential") {
      const base = options.baseSnapshotId
        ? await this.getSnapshot(options.baseSnapshotId)
        : null;

      if (base) {
        const basePayload = await this.unpackSnapshotData(base);
        data = this.createDelta(basePayload, payload);
      }
    }

    if (options.compress && this.compression && typeof this.compression.compress === "function") {
      data = await this.compression.compress(data);
    }

    if (options.encrypt && this.encryption && typeof this.encryption.encrypt === "function") {
      data = await this.encryption.encrypt(data);
    }

    return data;
  }

  async unpackSnapshotData(snapshot) {
    let data = snapshot.data;

    if (snapshot.metadata && snapshot.metadata.encrypted && this.encryption?.decrypt) {
      data = await this.encryption.decrypt(data);
    }

    if (snapshot.metadata && snapshot.metadata.compressed && this.compression?.decompress) {
      data = await this.compression.decompress(data);
    }

    return data;
  }

  createDelta(basePayload, nextPayload) {
    return {
      __delta: true,
      baseHash: this.simpleHash(basePayload),
      changes: this.diffObjects(basePayload, nextPayload)
    };
  }

  applyDelta(basePayload, deltaPayload) {
    if (!deltaPayload || deltaPayload.__delta !== true) {
      return deltaPayload;
    }

    const clone = JSON.parse(JSON.stringify(basePayload || {}));

    for (const change of deltaPayload.changes || []) {
      this.applyChange(clone, change);
    }

    return clone;
  }

  diffObjects(base, next, path = []) {
    const changes = [];
    const baseObj = base || {};
    const nextObj = next || {};
    const keys = new Set([...Object.keys(baseObj), ...Object.keys(nextObj)]);

    for (const key of keys) {
      const currentPath = [...path, key];
      const oldValue = baseObj[key];
      const newValue = nextObj[key];

      if (!(key in nextObj)) {
        changes.push({ op: "remove", path: currentPath });
      } else if (!(key in baseObj)) {
        changes.push({ op: "add", path: currentPath, value: newValue });
      } else if (this.isPlainObject(oldValue) && this.isPlainObject(newValue)) {
        changes.push(...this.diffObjects(oldValue, newValue, currentPath));
      } else if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
        changes.push({ op: "replace", path: currentPath, value: newValue });
      }
    }

    return changes;
  }

  applyChange(target, change) {
    const path = change.path || [];
    const last = path[path.length - 1];
    let cursor = target;

    for (const segment of path.slice(0, -1)) {
      if (!cursor[segment] || typeof cursor[segment] !== "object") {
        cursor[segment] = {};
      }
      cursor = cursor[segment];
    }

    if (change.op === "remove") {
      delete cursor[last];
    } else {
      cursor[last] = change.value;
    }
  }

  async resolveRestoreChain(snapshot) {
    const chain = [];
    let cursor = snapshot;

    while (cursor) {
      chain.unshift(cursor);
      if (!cursor.baseSnapshotId) break;
      cursor = await this.getSnapshot(cursor.baseSnapshotId);
    }

    const hasFull = chain.some(item => item.type === "full");
    if (!hasFull) {
      throw new Error(`Restore chain does not contain a full snapshot: ${snapshot.id}`);
    }

    return chain;
  }

  resolveParentChain(baseSnapshotId) {
    if (!baseSnapshotId) return [];

    const base = this.snapshots.get(baseSnapshotId);
    if (!base) return [baseSnapshotId];

    return [...(base.parentChain || []), baseSnapshotId];
  }

  async resolveVersion(payload, options = {}) {
    if (options.version) return options.version;

    if (this.versionManager && typeof this.versionManager.getCurrentVersion === "function") {
      return this.versionManager.getCurrentVersion(payload);
    }

    return "1.0.0";
  }

  async createChecksum(data) {
    if (this.checksum && typeof this.checksum.create === "function") {
      return this.checksum.create(data);
    }

    if (this.checksum && typeof this.checksum.calculate === "function") {
      return this.checksum.calculate(data);
    }

    return this.simpleHash(data);
  }

  async createIntegrityProof(data, checksumValue) {
    if (this.integrity && typeof this.integrity.createProof === "function") {
      return this.integrity.createProof(data, checksumValue);
    }

    if (this.integrity && typeof this.integrity.sign === "function") {
      return this.integrity.sign(data);
    }

    return {
      algorithm: "internal-simple-hash",
      checksum: checksumValue,
      createdAt: new Date().toISOString()
    };
  }

  async persistSnapshot(snapshot) {
    const key = this.snapshotStorageKey(snapshot.id);

    if (this.store && typeof this.store.write === "function") {
      await this.store.write(key, snapshot);
      return;
    }

    if (this.adapter && typeof this.adapter.save === "function") {
      await this.adapter.save(key, snapshot);
    }
  }

  async getSnapshot(snapshotId) {
    if (this.snapshots.has(snapshotId)) {
      return this.snapshots.get(snapshotId);
    }

    const key = this.snapshotStorageKey(snapshotId);
    let snapshot = null;

    if (this.store && typeof this.store.read === "function") {
      snapshot = await this.store.read(key);
    } else if (this.adapter && typeof this.adapter.load === "function") {
      snapshot = await this.adapter.load(key);
    }

    if (snapshot) {
      this.snapshots.set(snapshotId, snapshot);
    }

    return snapshot;
  }

  async registerSnapshot(snapshot) {
    this.snapshots.set(snapshot.id, snapshot);
    await this.saveRegistry();
  }

  async updateCatalog(snapshot) {
    this.catalog.set(snapshot.id, {
      id: snapshot.id,
      type: snapshot.type,
      version: snapshot.version,
      createdAt: snapshot.createdAt,
      baseSnapshotId: snapshot.baseSnapshotId,
      tags: snapshot.tags || [],
      labels: snapshot.labels || {},
      metadata: snapshot.metadata || {},
      statistics: snapshot.statistics || {}
    });

    await this.saveCatalog();
  }

  searchSnapshots(criteria = {}) {
    const results = [];

    for (const entry of this.catalog.values()) {
      if (criteria.type && entry.type !== criteria.type) continue;
      if (criteria.version && entry.version !== criteria.version) continue;
      if (criteria.archived !== undefined && entry.metadata.archived !== criteria.archived) continue;

      if (criteria.tag && !(entry.tags || []).includes(criteria.tag)) continue;

      if (criteria.label) {
        const [key, value] = Array.isArray(criteria.label)
          ? criteria.label
          : [criteria.label, undefined];

        if (!(key in (entry.labels || {}))) continue;
        if (value !== undefined && entry.labels[key] !== value) continue;
      }

      if (criteria.from && new Date(entry.createdAt) < new Date(criteria.from)) continue;
      if (criteria.to && new Date(entry.createdAt) > new Date(criteria.to)) continue;

      results.push(entry);
    }

    return results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  getLatestSnapshot() {
    return this.searchSnapshots()[0]
      ? this.snapshots.get(this.searchSnapshots()[0].id)
      : null;
  }

  getLatestFullSnapshot() {
    const latest = this.searchSnapshots({ type: "full" })[0];
    return latest ? this.snapshots.get(latest.id) : null;
  }

  getCatalog() {
    return Array.from(this.catalog.values());
  }

  getStatistics() {
    const catalogStats = this.getCatalog().reduce(
      (acc, item) => {
        acc.total += 1;
        acc.byType[item.type] = (acc.byType[item.type] || 0) + 1;
        acc.bytes += item.statistics?.bytes || 0;
        return acc;
      },
      { total: 0, byType: {}, bytes: 0 }
    );

    return {
      ...this.stats,
      registrySize: this.snapshots.size,
      catalogSize: this.catalog.size,
      catalog: catalogStats
    };
  }

  async applyRetentionPolicy(policy = this.defaultRetentionPolicy) {
    const snapshots = this.searchSnapshots();
    const now = Date.now();

    const expired = snapshots.filter(item => {
      const tooOld = now - new Date(item.createdAt).getTime() > policy.maxAgeMs;
      const beyondLimit = snapshots.indexOf(item) >= policy.maxSnapshots;
      return tooOld || beyondLimit;
    });

    const fullSnapshots = snapshots.filter(item => item.type === "full");
    const protectedFullIds = new Set(
      fullSnapshots.slice(0, policy.keepFullSnapshots).map(item => item.id)
    );

    for (const item of expired) {
      if (protectedFullIds.has(item.id)) continue;

      if (policy.archiveBeforeDelete && !item.metadata.archived) {
        await this.archiveSnapshot(item.id, { retention: true });
      }

      await this.deleteSnapshot(item.id, {
        archive: false,
        retention: true
      });
    }
  }

  addHook(name, handler) {
    if (!this.hooks[name]) {
      throw new Error(`Unknown snapshot hook: ${name}`);
    }

    if (typeof handler !== "function") {
      throw new Error("Snapshot hook handler must be a function");
    }

    this.hooks[name].push(handler);
    return this;
  }

  async runHooks(name, context) {
    const handlers = this.hooks[name] || [];
    for (const handler of handlers) {
      await handler(context);
    }
  }

  async loadRegistry() {
    const registry = await this.readInternal(this.registryKey);
    if (registry && Array.isArray(registry.items)) {
      this.snapshots = new Map(registry.items.map(item => [item.id, item]));
    }
  }

  async saveRegistry() {
    await this.writeInternal(this.registryKey, {
      updatedAt: new Date().toISOString(),
      items: Array.from(this.snapshots.values())
    });
  }

  async loadCatalog() {
    const catalog = await this.readInternal(this.catalogKey);
    if (catalog && Array.isArray(catalog.items)) {
      this.catalog = new Map(catalog.items.map(item => [item.id, item]));
    }
  }

  async saveCatalog() {
    await this.writeInternal(this.catalogKey, {
      updatedAt: new Date().toISOString(),
      items: Array.from(this.catalog.values())
    });
  }

  async readInternal(key) {
    if (this.store && typeof this.store.read === "function") {
      return this.store.read(key);
    }

    if (this.adapter && typeof this.adapter.load === "function") {
      return this.adapter.load(key);
    }

    return null;
  }

  async writeInternal(key, value) {
    if (this.store && typeof this.store.write === "function") {
      return this.store.write(key, value);
    }

    if (this.adapter && typeof this.adapter.save === "function") {
      return this.adapter.save(key, value);
    }

    return null;
  }

  snapshotStorageKey(snapshotId) {
    return `${this.namespace}.snapshot.${snapshotId}`;
  }

  generateSnapshotId(type) {
    return [
      "snap",
      type,
      Date.now().toString(36),
      Math.random().toString(36).slice(2, 10)
    ].join("-");
  }

  calculateSnapshotStatistics(data) {
    const serialized = JSON.stringify(data);
    return {
      bytes: serialized.length,
      objects: this.countObjects(data),
      createdAt: new Date().toISOString()
    };
  }

  countObjects(value) {
    if (!value || typeof value !== "object") return 0;

    let count = 1;
    for (const key of Object.keys(value)) {
      count += this.countObjects(value[key]);
    }

    return count;
  }

  simpleHash(value) {
    const input = JSON.stringify(value);
    let hash = 0;

    for (let i = 0; i < input.length; i += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(i);
      hash |= 0;
    }

    return `ihash-${Math.abs(hash).toString(16)}`;
  }

  isPlainObject(value) {
    return (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    );
  }

  auditEvent(event, snapshot, extra = {}) {
    if (this.audit && typeof this.audit.record === "function") {
      this.audit.record(event, {
        snapshotId: snapshot.id,
        type: snapshot.type,
        version: snapshot.version,
        createdAt: snapshot.createdAt,
        ...extra
      });
    }
  }

  auditFailure(event, error, extra = {}) {
    if (this.audit && typeof this.audit.record === "function") {
      this.audit.record(event, {
        error: error.message,
        stack: error.stack,
        ...extra
      });
    }
  }

  log(event, payload = {}) {
    if (this.engine && typeof this.engine.log === "function") {
      this.engine.log(event, payload);
    }
  }

  wrapError(code, error) {
    const wrapped = new Error(`${code}: ${error.message}`);
    wrapped.code = code;
    wrapped.cause = error;
    wrapped.stack = error.stack;
    return wrapped;
  }
}

export default EnterprisePersistenceSnapshot;
export { EnterprisePersistenceSnapshot };