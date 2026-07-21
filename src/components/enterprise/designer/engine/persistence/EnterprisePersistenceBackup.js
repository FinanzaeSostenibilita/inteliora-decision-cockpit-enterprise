/**
 * EnterprisePersistenceBackup.js
 *
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Backup Engine
 */

const BACKUP_TYPES = Object.freeze({
  FULL: 'full',
  INCREMENTAL: 'incremental',
  DIFFERENTIAL: 'differential',
  SNAPSHOT: 'snapshot',
  MANUAL: 'manual',
  AUTOMATIC: 'automatic',
  SCHEDULED: 'scheduled'
});

const BACKUP_STATUS = Object.freeze({
  CREATED: 'created',
  VALIDATED: 'validated',
  FAILED: 'failed',
  RESTORED: 'restored',
  PRUNED: 'pruned'
});

const DEFAULT_RETENTION_POLICY = Object.freeze({
  maxBackups: 100,
  maxAgeMs: 1000 * 60 * 60 * 24 * 90,
  keepFullBackups: 10,
  keepSnapshotBackups: 25,
  pruneFailedBackups: true
});

export default class EnterprisePersistenceBackup {
  constructor(options = {}) {
    this.engine = options.engine || null;
    this.adapter = options.adapter || null;
    this.store = options.store || null;
    this.serializer = options.serializer || null;
    this.validator = options.validator || null;
    this.recovery = options.recovery || null;
    this.versionManager = options.versionManager || null;
    this.migration = options.migration || null;
    this.compression = options.compression || null;
    this.encryption = options.encryption || null;
    this.checksum = options.checksum || null;
    this.integrity = options.integrity || null;
    this.logger = options.logger || console;

    this.namespace = options.namespace || 'inteliora.enterprise.persistence.backup';
    this.retentionPolicy = {
      ...DEFAULT_RETENTION_POLICY,
      ...(options.retentionPolicy || {})
    };

    this.registry = new Map();
    this.catalog = [];
    this.restorePoints = new Map();
    this.schedules = new Map();
    this.activeTransactions = new Map();

    this.sequence = 0;
    this.initializedAt = this.#now();
  }

  createFullBackup(workspace, options = {}) {
    return this.#createBackup(BACKUP_TYPES.FULL, workspace, options);
  }

  createIncrementalBackup(workspace, baseBackupId, options = {}) {
    return this.#createBackup(BACKUP_TYPES.INCREMENTAL, workspace, {
      ...options,
      baseBackupId
    });
  }

  createDifferentialBackup(workspace, baseBackupId, options = {}) {
    return this.#createBackup(BACKUP_TYPES.DIFFERENTIAL, workspace, {
      ...options,
      baseBackupId
    });
  }

  createSnapshotBackup(workspace, options = {}) {
    return this.#createBackup(BACKUP_TYPES.SNAPSHOT, workspace, options);
  }

  createManualBackup(workspace, options = {}) {
    return this.#createBackup(BACKUP_TYPES.MANUAL, workspace, options);
  }

  createAutomaticBackup(workspace, options = {}) {
    return this.#createBackup(BACKUP_TYPES.AUTOMATIC, workspace, options);
  }

  createScheduledBackup(workspace, scheduleId, options = {}) {
    return this.#createBackup(BACKUP_TYPES.SCHEDULED, workspace, {
      ...options,
      scheduleId
    });
  }

  registerSchedule(scheduleId, config = {}) {
    this.#assertString(scheduleId, 'scheduleId');

    const schedule = Object.freeze({
      id: scheduleId,
      enabled: config.enabled !== false,
      type: config.type || BACKUP_TYPES.SCHEDULED,
      intervalMs: Number(config.intervalMs || 0),
      lastRunAt: null,
      nextRunAt: config.nextRunAt || null,
      metadata: Object.freeze({ ...(config.metadata || {}) }),
      createdAt: this.#now()
    });

    this.schedules.set(scheduleId, schedule);
    this.#log('info', 'Backup schedule registered', { scheduleId });

    return schedule;
  }

  unregisterSchedule(scheduleId) {
    const removed = this.schedules.delete(scheduleId);
    this.#log('info', 'Backup schedule unregistered', { scheduleId, removed });
    return removed;
  }

  restoreBackup(backupId, options = {}) {
    const backup = this.getBackup(backupId);

    this.verifyBackupIntegrity(backupId);

    let payload = backup.payload;

    if (backup.metadata.encrypted && this.encryption?.decrypt) {
      payload = this.encryption.decrypt(payload, options.encryption || {});
    }

    if (backup.metadata.compressed && this.compression?.decompress) {
      payload = this.compression.decompress(payload, options.compression || {});
    }

    const workspace = this.#deserialize(payload);

    const migratedWorkspace = this.#migrateIfNeeded(workspace, backup.manifest.version);

    if (this.validator?.validateWorkspace) {
      const result = this.validator.validateWorkspace(migratedWorkspace);
      if (result === false || result?.valid === false) {
        throw this.#error('Backup restore validation failed', {
          backupId,
          validation: result
        });
      }
    }

    if (options.applyToStore !== false && this.store?.setWorkspace) {
      this.store.setWorkspace(migratedWorkspace);
    }

    const restored = this.#updateBackupStatus(backupId, BACKUP_STATUS.RESTORED, {
      restoredAt: this.#now()
    });

    if (this.recovery?.registerRestorePoint) {
      this.recovery.registerRestorePoint({
        backupId,
        workspace: migratedWorkspace,
        restoredAt: restored.metadata.restoredAt
      });
    }

    this.#log('info', 'Backup restored', { backupId });

    return migratedWorkspace;
  }

  createRestorePoint(backupId, label = null) {
    const backup = this.getBackup(backupId);

    const restorePoint = Object.freeze({
      id: this.#id('restore-point'),
      backupId,
      label,
      version: backup.manifest.version,
      createdAt: this.#now(),
      metadata: Object.freeze({
        backupType: backup.type,
        backupStatus: backup.status,
        checksum: backup.manifest.checksum
      })
    });

    this.restorePoints.set(restorePoint.id, restorePoint);
    this.#log('info', 'Restore point created', restorePoint);

    return restorePoint;
  }

  listRestorePoints() {
    return Array.from(this.restorePoints.values());
  }

  getBackup(backupId) {
    const backup = this.registry.get(backupId);
    if (!backup) {
      throw this.#error('Backup not found', { backupId });
    }
    return backup;
  }

  listBackups(filter = {}) {
    return this.catalog
      .map((id) => this.registry.get(id))
      .filter(Boolean)
      .filter((backup) => {
        if (filter.type && backup.type !== filter.type) return false;
        if (filter.status && backup.status !== filter.status) return false;
        if (filter.workspaceId && backup.metadata.workspaceId !== filter.workspaceId) return false;
        if (filter.after && backup.createdAt < filter.after) return false;
        if (filter.before && backup.createdAt > filter.before) return false;
        return true;
      });
  }

  getBackupManifest(backupId) {
    return this.getBackup(backupId).manifest;
  }

  getBackupMetadata(backupId) {
    return this.getBackup(backupId).metadata;
  }

  verifyBackupIntegrity(backupId) {
    const backup = this.getBackup(backupId);
    const checksum = this.#checksum(backup.payload);

    if (checksum !== backup.manifest.checksum) {
      throw this.#error('Backup checksum mismatch', {
        backupId,
        expected: backup.manifest.checksum,
        actual: checksum
      });
    }

    if (this.integrity?.verifyBackup) {
      const result = this.integrity.verifyBackup(backup);
      if (result === false || result?.valid === false) {
        throw this.#error('Backup integrity verification failed', {
          backupId,
          result
        });
      }
    }

    this.#updateBackupStatus(backupId, BACKUP_STATUS.VALIDATED, {
      validatedAt: this.#now()
    });

    return true;
  }

  validateBackup(backupId) {
    const backup = this.getBackup(backupId);

    const valid =
      backup &&
      backup.id &&
      backup.type &&
      backup.payload !== undefined &&
      backup.manifest &&
      backup.metadata &&
      backup.manifest.checksum === this.#checksum(backup.payload);

    if (!valid) {
      this.#updateBackupStatus(backupId, BACKUP_STATUS.FAILED, {
        failedAt: this.#now(),
        reason: 'Backup structural validation failed'
      });
      return false;
    }

    this.#updateBackupStatus(backupId, BACKUP_STATUS.VALIDATED, {
      validatedAt: this.#now()
    });

    return true;
  }

  pruneBackups(policy = {}) {
    const retention = {
      ...this.retentionPolicy,
      ...policy
    };

    const now = Date.now();
    const backups = this.listBackups().sort((a, b) => a.createdAt - b.createdAt);
    const toPrune = new Set();

    for (const backup of backups) {
      const age = now - new Date(backup.createdAt).getTime();

      if (retention.maxAgeMs && age > retention.maxAgeMs) {
        toPrune.add(backup.id);
      }

      if (retention.pruneFailedBackups && backup.status === BACKUP_STATUS.FAILED) {
        toPrune.add(backup.id);
      }
    }

    const activeBackups = backups.filter((backup) => !toPrune.has(backup.id));

    if (retention.maxBackups && activeBackups.length > retention.maxBackups) {
      const overflow = activeBackups.length - retention.maxBackups;
      activeBackups.slice(0, overflow).forEach((backup) => toPrune.add(backup.id));
    }

    this.#protectRecentTypeBackups(toPrune, BACKUP_TYPES.FULL, retention.keepFullBackups);
    this.#protectRecentTypeBackups(toPrune, BACKUP_TYPES.SNAPSHOT, retention.keepSnapshotBackups);

    const pruned = [];

    for (const backupId of toPrune) {
      const backup = this.registry.get(backupId);
      if (!backup) continue;

      this.registry.set(
        backupId,
        Object.freeze({
          ...backup,
          status: BACKUP_STATUS.PRUNED,
          payload: null,
          metadata: Object.freeze({
            ...backup.metadata,
            prunedAt: this.#now()
          })
        })
      );

      pruned.push(backupId);
    }

    this.#log('info', 'Backup pruning completed', {
      prunedCount: pruned.length,
      pruned
    });

    return pruned;
  }

  rotateBackups(policy = {}) {
    const pruned = this.pruneBackups(policy);
    return {
      rotatedAt: this.#now(),
      prunedCount: pruned.length,
      pruned
    };
  }

  generateStatistics() {
    const backups = this.listBackups();

    const byType = {};
    const byStatus = {};
    let totalBytes = 0;

    for (const backup of backups) {
      byType[backup.type] = (byType[backup.type] || 0) + 1;
      byStatus[backup.status] = (byStatus[backup.status] || 0) + 1;
      totalBytes += backup.manifest.sizeBytes || 0;
    }

    return Object.freeze({
      generatedAt: this.#now(),
      totalBackups: backups.length,
      totalBytes,
      byType: Object.freeze(byType),
      byStatus: Object.freeze(byStatus),
      restorePoints: this.restorePoints.size,
      schedules: this.schedules.size,
      oldestBackupAt: backups[0]?.createdAt || null,
      newestBackupAt: backups[backups.length - 1]?.createdAt || null
    });
  }

  generateReport() {
    return Object.freeze({
      namespace: this.namespace,
      reportId: this.#id('backup-report'),
      generatedAt: this.#now(),
      statistics: this.generateStatistics(),
      catalog: Object.freeze(
        this.listBackups().map((backup) =>
          Object.freeze({
            id: backup.id,
            type: backup.type,
            status: backup.status,
            version: backup.manifest.version,
            checksum: backup.manifest.checksum,
            createdAt: backup.createdAt,
            workspaceId: backup.metadata.workspaceId || null,
            parentBackupId: backup.metadata.parentBackupId || null,
            sizeBytes: backup.manifest.sizeBytes
          })
        )
      ),
      retentionPolicy: Object.freeze({ ...this.retentionPolicy })
    });
  }

  exportCatalog() {
    return Object.freeze({
      namespace: this.namespace,
      exportedAt: this.#now(),
      catalog: Object.freeze(this.catalog.slice()),
      backups: Object.freeze(
        this.listBackups().map((backup) =>
          Object.freeze({
            id: backup.id,
            type: backup.type,
            status: backup.status,
            manifest: backup.manifest,
            metadata: backup.metadata,
            createdAt: backup.createdAt
          })
        )
      )
    });
  }

  #createBackup(type, workspace, options = {}) {
    this.#assertWorkspace(workspace);

    const transactionId = this.#id('backup-tx');
    this.activeTransactions.set(transactionId, {
      type,
      startedAt: this.#now()
    });

    try {
      const version = this.#resolveVersion(workspace);
      const serialized = this.#serialize(workspace);

      let payload = serialized;
      let compressed = false;
      let encrypted = false;

      if (options.compress && this.compression?.compress) {
        payload = this.compression.compress(payload, options.compression || {});
        compressed = true;
      }

      if (options.encrypt && this.encryption?.encrypt) {
        payload = this.encryption.encrypt(payload, options.encryption || {});
        encrypted = true;
      }

      const checksum = this.#checksum(payload);
      const backupId = this.#id('backup');

      const manifest = Object.freeze({
        id: this.#id('manifest'),
        backupId,
        namespace: this.namespace,
        type,
        version,
        schemaVersion: options.schemaVersion || version,
        checksum,
        checksumAlgorithm: this.checksum?.algorithm || 'fnv1a-32',
        sizeBytes: this.#byteSize(payload),
        deterministic: true,
        compressed,
        encrypted,
        createdAt: this.#now()
      });

      const metadata = Object.freeze({
        workspaceId: workspace.id || workspace.workspaceId || null,
        parentBackupId: options.baseBackupId || null,
        scheduleId: options.scheduleId || null,
        createdBy: options.createdBy || 'system',
        reason: options.reason || null,
        tags: Object.freeze([...(options.tags || [])]),
        compressed,
        encrypted,
        transactionId,
        source: options.source || this.namespace,
        engineVersion: this.engine?.version || null
      });

      const backup = Object.freeze({
        id: backupId,
        type,
        status: BACKUP_STATUS.CREATED,
        payload,
        manifest,
        metadata,
        createdAt: manifest.createdAt
      });

      this.registry.set(backupId, backup);
      this.catalog.push(backupId);

      if (options.createRestorePoint) {
        this.createRestorePoint(backupId, options.restorePointLabel || null);
      }

      if (options.validate !== false) {
        this.validateBackup(backupId);
      }

      this.activeTransactions.delete(transactionId);

      this.#log('info', 'Backup created', {
        backupId,
        type,
        version,
        checksum,
        compressed,
        encrypted
      });

      return this.getBackup(backupId);
    } catch (error) {
      this.activeTransactions.delete(transactionId);
      this.#log('error', 'Backup creation failed', {
        transactionId,
        type,
        error: error.message
      });
      throw error;
    }
  }

  #updateBackupStatus(backupId, status, metadataPatch = {}) {
    const backup = this.getBackup(backupId);

    const updated = Object.freeze({
      ...backup,
      status,
      metadata: Object.freeze({
        ...backup.metadata,
        ...metadataPatch
      })
    });

    this.registry.set(backupId, updated);
    return updated;
  }

  #protectRecentTypeBackups(toPrune, type, keepCount) {
    if (!keepCount) return;

    const protectedIds = this.listBackups({ type })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, keepCount)
      .map((backup) => backup.id);

    for (const id of protectedIds) {
      toPrune.delete(id);
    }
  }

  #serialize(workspace) {
    if (this.serializer?.serialize) {
      return this.serializer.serialize(workspace);
    }

    return this.#stableStringify(workspace);
  }

  #deserialize(payload) {
    if (this.serializer?.deserialize) {
      return this.serializer.deserialize(payload);
    }

    if (typeof payload !== 'string') {
      return payload;
    }

    return JSON.parse(payload);
  }

  #migrateIfNeeded(workspace, backupVersion) {
    const currentVersion =
      this.versionManager?.getCurrentVersion?.() ||
      this.versionManager?.currentVersion ||
      backupVersion;

    if (backupVersion === currentVersion) {
      return workspace;
    }

    if (this.migration?.migrate) {
      return this.migration.migrate(workspace, backupVersion, currentVersion);
    }

    return workspace;
  }

  #resolveVersion(workspace) {
    return (
      workspace.version ||
      workspace.schemaVersion ||
      this.versionManager?.getCurrentVersion?.() ||
      this.versionManager?.currentVersion ||
      '1.0.0'
    );
  }

  #checksum(value) {
    if (this.checksum?.calculate) {
      return this.checksum.calculate(value);
    }

    const input = typeof value === 'string' ? value : this.#stableStringify(value);
    let hash = 0x811c9dc5;

    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash +=
        (hash << 1) +
        (hash << 4) +
        (hash << 7) +
        (hash << 8) +
        (hash << 24);
    }

    return `fnv1a:${(hash >>> 0).toString(16).padStart(8, '0')}`;
  }

  #stableStringify(value) {
    if (value === null || typeof value !== 'object') {
      return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
      return `[${value.map((item) => this.#stableStringify(item)).join(',')}]`;
    }

    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${this.#stableStringify(value[key])}`)
      .join(',')}}`;
  }

  #byteSize(value) {
    const input = typeof value === 'string' ? value : this.#stableStringify(value);

    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(input).length;
    }

    return input.length;
  }

  #assertWorkspace(workspace) {
    if (!workspace || typeof workspace !== 'object') {
      throw this.#error('Invalid workspace for backup', { workspace });
    }
  }

  #assertString(value, field) {
    if (!value || typeof value !== 'string') {
      throw this.#error(`Invalid ${field}`, { [field]: value });
    }
  }

  #id(prefix) {
    this.sequence += 1;
    return `${prefix}-${Date.now()}-${this.sequence}`;
  }

  #now() {
    return new Date().toISOString();
  }

  #log(level, message, context = {}) {
    const payload = {
      namespace: this.namespace,
      message,
      context,
      timestamp: this.#now()
    };

    if (this.logger?.[level]) {
      this.logger[level](payload);
    }
  }

  #error(message, context = {}) {
    const error = new Error(message);
    error.name = 'EnterprisePersistenceBackupError';
    error.context = context;
    return error;
  }
}

export { BACKUP_TYPES, BACKUP_STATUS, DEFAULT_RETENTION_POLICY };