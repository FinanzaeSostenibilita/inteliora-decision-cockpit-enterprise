/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Importer
 *
 * Enterprise-grade import engine for workspaces, snapshots, backups,
 * selective datasets, filtered datasets, incremental payloads and streams.
 */

const DEFAULT_IMPORTER_VERSION = '2.0.0';

const IMPORT_TYPES = Object.freeze({
  WORKSPACE: 'workspace',
  SNAPSHOT: 'snapshot',
  BACKUP_RESTORE: 'backup_restore',
  SELECTIVE: 'selective',
  FILTERED: 'filtered',
  INCREMENTAL: 'incremental',
  STREAMING: 'streaming',
  RAW: 'raw'
});

const IMPORT_JOB_STATUS = Object.freeze({
  CREATED: 'created',
  RUNNING: 'running',
  VALIDATING: 'validating',
  TRANSFORMING: 'transforming',
  MIGRATING: 'migrating',
  COMMITTING: 'committing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  ROLLED_BACK: 'rolled_back',
  CANCELLED: 'cancelled'
});

const DEFAULT_POLICY = Object.freeze({
  allowOverwrite: false,
  allowPartialImport: false,
  allowSchemaUpgrade: true,
  allowMigration: true,
  allowMetadataRecovery: true,
  allowRollback: true,
  allowIncrementalMerge: true,
  allowStreaming: true,
  requireManifest: true,
  requireChecksum: true,
  requireIntegrityVerification: true,
  requireValidation: true,
  strictVersionCompatibility: false,
  preserveExistingMetadata: true,
  dryRun: false,
  maxPayloadBytes: 100 * 1024 * 1024,
  maxStreamChunks: 10000
});

const DEFAULT_PROFILE = Object.freeze({
  id: 'enterprise-default-import-profile',
  name: 'Enterprise Default Import Profile',
  type: IMPORT_TYPES.WORKSPACE,
  policy: DEFAULT_POLICY,
  filters: null,
  selectors: null,
  metadata: {}
});

class EnterprisePersistenceImporter {
  constructor(options = {}) {
    this.version = options.version || DEFAULT_IMPORTER_VERSION;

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

    this.logger = options.logger || console;
    this.clock = options.clock || (() => new Date().toISOString());

    this.registry = new Map();
    this.catalog = new Map();
    this.profiles = new Map();
    this.jobs = new Map();
    this.policies = new Map();

    this.hooks = {
      beforeImport: [],
      afterImport: [],
      beforeCommit: [],
      afterCommit: [],
      beforeRollback: [],
      afterRollback: [],
      onError: [],
      onProgress: []
    };

    this.registerPolicy('default', DEFAULT_POLICY);
    this.registerProfile(DEFAULT_PROFILE);
    this.registerDefaultImporters();
  }

  registerDefaultImporters() {
    this.registerImporter(IMPORT_TYPES.WORKSPACE, this.importWorkspace.bind(this));
    this.registerImporter(IMPORT_TYPES.SNAPSHOT, this.importSnapshot.bind(this));
    this.registerImporter(IMPORT_TYPES.BACKUP_RESTORE, this.restoreBackup.bind(this));
    this.registerImporter(IMPORT_TYPES.SELECTIVE, this.importSelective.bind(this));
    this.registerImporter(IMPORT_TYPES.FILTERED, this.importFiltered.bind(this));
    this.registerImporter(IMPORT_TYPES.INCREMENTAL, this.importIncremental.bind(this));
    this.registerImporter(IMPORT_TYPES.STREAMING, this.importStreaming.bind(this));
    this.registerImporter(IMPORT_TYPES.RAW, this.importRaw.bind(this));
  }

  registerImporter(type, handler) {
    if (!type || typeof handler !== 'function') {
      throw new Error('Invalid importer registration.');
    }

    this.registry.set(type, {
      type,
      handler,
      registeredAt: this.clock()
    });

    return this;
  }

  registerPolicy(id, policy = {}) {
    if (!id) throw new Error('Policy id is required.');

    const normalized = {
      ...DEFAULT_POLICY,
      ...policy
    };

    this.policies.set(id, normalized);
    return normalized;
  }

  registerProfile(profile = {}) {
    const normalized = {
      ...DEFAULT_PROFILE,
      ...profile,
      policy: {
        ...DEFAULT_POLICY,
        ...(profile.policy || {})
      }
    };

    if (!normalized.id) {
      normalized.id = this.createId('profile');
    }

    this.profiles.set(normalized.id, normalized);
    return normalized;
  }

  on(hookName, handler) {
    if (!this.hooks[hookName]) {
      throw new Error(`Unknown importer hook: ${hookName}`);
    }

    if (typeof handler !== 'function') {
      throw new Error('Hook handler must be a function.');
    }

    this.hooks[hookName].push(handler);
    return this;
  }

  async import(payload, options = {}) {
    const profile = this.resolveProfile(options.profileId, options.profile);
    const policy = this.resolvePolicy(options.policyId, options.policy, profile.policy);
    const type = options.type || profile.type || this.detectImportType(payload);

    const job = this.createJob(type, payload, {
      ...options,
      profile,
      policy
    });

    try {
      await this.updateJob(job.id, {
        status: IMPORT_JOB_STATUS.RUNNING,
        startedAt: this.clock()
      });

      await this.runHooks('beforeImport', job);

      const importer = this.registry.get(type);
      if (!importer) {
        throw new Error(`No importer registered for type: ${type}`);
      }

      const result = await importer.handler(payload, {
        ...options,
        job,
        profile,
        policy
      });

      const report = this.createReport(job, result);

      await this.updateJob(job.id, {
        status: IMPORT_JOB_STATUS.COMPLETED,
        completedAt: this.clock(),
        result,
        report
      });

      await this.runHooks('afterImport', this.jobs.get(job.id));
      return report;
    } catch (error) {
      await this.handleImportFailure(job, error, options);
      throw error;
    }
  }

  async importWorkspace(payload, context) {
    return this.runPipeline(payload, {
      ...context,
      type: IMPORT_TYPES.WORKSPACE,
      commitMode: 'workspace'
    });
  }

  async importSnapshot(payload, context) {
    return this.runPipeline(payload, {
      ...context,
      type: IMPORT_TYPES.SNAPSHOT,
      commitMode: 'snapshot'
    });
  }

  async restoreBackup(payload, context) {
    const backupPayload = await this.unwrapBackup(payload, context);

    return this.runPipeline(backupPayload, {
      ...context,
      type: IMPORT_TYPES.BACKUP_RESTORE,
      commitMode: 'restore'
    });
  }

  async importSelective(payload, context) {
    const prepared = await this.preparePayload(payload, context);
    const selected = this.applySelectors(prepared, context.profile.selectors || context.selectors);

    return this.runPipeline(selected, {
      ...context,
      type: IMPORT_TYPES.SELECTIVE,
      prePrepared: true,
      commitMode: 'selective'
    });
  }

  async importFiltered(payload, context) {
    const prepared = await this.preparePayload(payload, context);
    const filtered = this.applyFilters(prepared, context.profile.filters || context.filters);

    return this.runPipeline(filtered, {
      ...context,
      type: IMPORT_TYPES.FILTERED,
      prePrepared: true,
      commitMode: 'filtered'
    });
  }

  async importIncremental(payload, context) {
    return this.runPipeline(payload, {
      ...context,
      type: IMPORT_TYPES.INCREMENTAL,
      commitMode: 'incremental',
      incremental: true
    });
  }

  async importStreaming(streamOrChunks, context) {
    const policy = context.policy || DEFAULT_POLICY;

    if (!policy.allowStreaming) {
      throw new Error('Streaming import is disabled by policy.');
    }

    const chunks = await this.collectStream(streamOrChunks, policy);
    const payload = this.mergeStreamChunks(chunks);

    return this.runPipeline(payload, {
      ...context,
      type: IMPORT_TYPES.STREAMING,
      commitMode: 'streaming'
    });
  }

  async importRaw(payload, context) {
    return this.runPipeline(payload, {
      ...context,
      type: IMPORT_TYPES.RAW,
      commitMode: 'raw'
    });
  }

  async runPipeline(payload, context) {
    const job = context.job;
    const policy = context.policy || DEFAULT_POLICY;

    const started = Date.now();
    const transaction = await this.beginTransaction(job, context);

    try {
      await this.progress(job, 'prepare', 5);

      const prepared = context.prePrepared
        ? payload
        : await this.preparePayload(payload, context);

      await this.updateJob(job.id, {
        status: IMPORT_JOB_STATUS.VALIDATING
      });

      await this.validateManifest(prepared, context);
      await this.verifyChecksum(prepared, context);
      await this.verifyIntegrity(prepared, context);
      await this.recoverMetadata(prepared, context);
      await this.validatePayload(prepared, context);

      await this.updateJob(job.id, {
        status: IMPORT_JOB_STATUS.TRANSFORMING
      });

      await this.progress(job, 'compatibility', 45);

      const compatible = await this.ensureVersionCompatibility(prepared, context);

      await this.updateJob(job.id, {
        status: IMPORT_JOB_STATUS.MIGRATING
      });

      const migrated = await this.migrateIfRequired(compatible, context);

      await this.progress(job, 'commit', 75);

      if (policy.dryRun) {
        await this.rollbackTransaction(transaction, context, 'dry-run');
        return {
          dryRun: true,
          committed: false,
          imported: this.computeImportStatistics(migrated),
          transactionId: transaction.id,
          durationMs: Date.now() - started
        };
      }

      await this.updateJob(job.id, {
        status: IMPORT_JOB_STATUS.COMMITTING
      });

      await this.runHooks('beforeCommit', {
        job,
        payload: migrated,
        transaction
      });

      const commitResult = await this.commitPayload(migrated, context, transaction);

      await this.runHooks('afterCommit', {
        job,
        payload: migrated,
        transaction,
        commitResult
      });

      await this.progress(job, 'complete', 100);

      return {
        dryRun: false,
        committed: true,
        transactionId: transaction.id,
        commitResult,
        imported: this.computeImportStatistics(migrated),
        catalogEntry: this.catalogImport(job, migrated, commitResult),
        durationMs: Date.now() - started
      };
    } catch (error) {
      if (policy.allowRollback) {
        await this.rollbackTransaction(transaction, context, error.message);
      }
      throw error;
    }
  }

  async preparePayload(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;

    this.assertPayloadSize(payload, policy);

    let prepared = payload;

    prepared = await this.deserializeIfRequired(prepared, context);
    prepared = await this.decryptIfRequired(prepared, context);
    prepared = await this.decompressIfRequired(prepared, context);
    prepared = await this.deserializeIfRequired(prepared, context);

    return this.normalizePayload(prepared);
  }

  async deserializeIfRequired(payload, context) {
    if (typeof payload !== 'string' && !(payload instanceof ArrayBuffer)) {
      return payload;
    }

    if (this.serializer?.deserialize) {
      return this.serializer.deserialize(payload, context);
    }

    if (typeof payload === 'string') {
      try {
        return JSON.parse(payload);
      } catch {
        return payload;
      }
    }

    return payload;
  }

  async decryptIfRequired(payload, context) {
    const encrypted = payload?.encrypted === true || payload?.manifest?.encryption?.enabled === true;

    if (!encrypted) return payload;

    if (!this.encryption?.decrypt) {
      throw new Error('Encrypted import payload requires EnterprisePersistenceEncryption.');
    }

    const decrypted = await this.encryption.decrypt(payload.data || payload.payload || payload, context);
    return this.normalizePayload(decrypted);
  }

  async decompressIfRequired(payload, context) {
    const compressed = payload?.compressed === true || payload?.manifest?.compression?.enabled === true;

    if (!compressed) return payload;

    if (!this.compression?.decompress) {
      throw new Error('Compressed import payload requires EnterprisePersistenceCompression.');
    }

    const decompressed = await this.compression.decompress(payload.data || payload.payload || payload, context);
    return this.normalizePayload(decompressed);
  }

  async unwrapBackup(payload, context) {
    if (this.backup?.restorePayload) {
      return this.backup.restorePayload(payload, context);
    }

    if (payload?.backup?.payload) {
      return payload.backup.payload;
    }

    if (payload?.payload) {
      return payload.payload;
    }

    return payload;
  }

  async validateManifest(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;
    const manifest = payload.manifest || payload.metadata?.manifest;

    if (policy.requireManifest && !manifest) {
      throw new Error('Import manifest is required.');
    }

    if (!manifest) return true;

    const requiredFields = ['version', 'createdAt', 'type'];

    for (const field of requiredFields) {
      if (!manifest[field]) {
        throw new Error(`Invalid import manifest. Missing field: ${field}`);
      }
    }

    if (manifest.importerVersion && manifest.importerVersion > this.version) {
      throw new Error(
        `Unsupported importer version. Required: ${manifest.importerVersion}, current: ${this.version}`
      );
    }

    return true;
  }

  async verifyChecksum(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;

    if (!policy.requireChecksum) return true;

    const expected =
      payload.checksum ||
      payload.manifest?.checksum ||
      payload.metadata?.checksum;

    if (!expected) {
      throw new Error('Checksum is required by import policy.');
    }

    if (this.checksum?.verify) {
      const verified = await this.checksum.verify(payload, expected, context);
      if (!verified) throw new Error('Import checksum verification failed.');
      return true;
    }

    return true;
  }

  async verifyIntegrity(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;

    if (!policy.requireIntegrityVerification) return true;

    if (this.integrity?.verify) {
      const result = await this.integrity.verify(payload, context);
      if (result === false || result?.valid === false) {
        throw new Error(result?.message || 'Import integrity verification failed.');
      }
    }

    return true;
  }

  async recoverMetadata(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;

    if (!policy.allowMetadataRecovery) return payload;

    const metadataMissing = !payload.metadata || Object.keys(payload.metadata).length === 0;

    if (!metadataMissing) return payload;

    if (this.recovery?.recoverMetadata) {
      const recovered = await this.recovery.recoverMetadata(payload, context);
      if (recovered) payload.metadata = recovered;
    } else {
      payload.metadata = {
        recovered: true,
        recoveredAt: this.clock(),
        source: 'EnterprisePersistenceImporter'
      };
    }

    return payload;
  }

  async validatePayload(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;

    if (!policy.requireValidation) return true;

    if (this.validator?.validateImport) {
      const result = await this.validator.validateImport(payload, context);
      if (result === false || result?.valid === false) {
        throw new Error(result?.message || 'Import validation failed.');
      }
      return true;
    }

    if (this.validator?.validate) {
      const result = await this.validator.validate(payload, context);
      if (result === false || result?.valid === false) {
        throw new Error(result?.message || 'Persistence validation failed.');
      }
    }

    return true;
  }

  async ensureVersionCompatibility(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;
    const payloadVersion =
      payload.version ||
      payload.manifest?.schemaVersion ||
      payload.manifest?.version ||
      payload.metadata?.version;

    if (!payloadVersion) return payload;

    if (this.versionManager?.isCompatible) {
      const compatible = await this.versionManager.isCompatible(payloadVersion, context);

      if (!compatible && policy.strictVersionCompatibility) {
        throw new Error(`Incompatible import schema version: ${payloadVersion}`);
      }
    }

    return payload;
  }

  async migrateIfRequired(payload, context) {
    const policy = context.policy || DEFAULT_POLICY;

    if (!policy.allowMigration && !policy.allowSchemaUpgrade) {
      return payload;
    }

    if (this.migration?.migrate) {
      return this.migration.migrate(payload, {
        ...context,
        automaticSchemaUpgrade: policy.allowSchemaUpgrade
      });
    }

    if (this.versionManager?.upgrade && policy.allowSchemaUpgrade) {
      return this.versionManager.upgrade(payload, context);
    }

    return payload;
  }

  async commitPayload(payload, context, transaction) {
    const policy = context.policy || DEFAULT_POLICY;
    const mode = context.commitMode || 'workspace';

    if (this.engine?.import) {
      return this.engine.import(payload, {
        ...context,
        transaction,
        mode
      });
    }

    if (this.store?.import) {
      return this.store.import(payload, {
        ...context,
        transaction,
        mode
      });
    }

    if (this.adapter?.write) {
      return this.adapter.write(this.resolveCommitKey(payload, context), payload, {
        overwrite: policy.allowOverwrite,
        transaction
      });
    }

    if (this.store?.set) {
      return this.store.set(this.resolveCommitKey(payload, context), payload);
    }

    return {
      stored: false,
      reason: 'No persistence write target configured.',
      payload
    };
  }

  async beginTransaction(job, context) {
    const transaction = {
      id: this.createId('import-tx'),
      jobId: job.id,
      createdAt: this.clock(),
      snapshots: [],
      rollbackActions: [],
      context
    };

    if (this.store?.snapshot) {
      transaction.snapshots.push(await this.store.snapshot());
    }

    if (this.adapter?.beginTransaction) {
      const external = await this.adapter.beginTransaction(transaction);
      transaction.external = external;
    }

    return transaction;
  }

  async rollbackTransaction(transaction, context, reason) {
    const job = context.job;

    await this.runHooks('beforeRollback', {
      job,
      transaction,
      reason
    });

    if (this.adapter?.rollbackTransaction && transaction.external) {
      await this.adapter.rollbackTransaction(transaction.external);
    }

    if (this.store?.restore && transaction.snapshots.length) {
      await this.store.restore(transaction.snapshots[transaction.snapshots.length - 1]);
    }

    for (const action of transaction.rollbackActions.reverse()) {
      if (typeof action === 'function') await action();
    }

    await this.updateJob(job.id, {
      status: IMPORT_JOB_STATUS.ROLLED_BACK,
      rollbackReason: reason,
      rolledBackAt: this.clock()
    });

    await this.runHooks('afterRollback', {
      job: this.jobs.get(job.id),
      transaction,
      reason
    });
  }

  applySelectors(payload, selectors) {
    if (!selectors) return payload;

    const cloned = this.deepClone(payload);
    const data = cloned.data || cloned.workspace || cloned;

    const selected = {};

    for (const key of Object.keys(selectors)) {
      if (selectors[key] === true && Object.prototype.hasOwnProperty.call(data, key)) {
        selected[key] = data[key];
      }

      if (Array.isArray(selectors[key]) && Array.isArray(data[key])) {
        selected[key] = data[key].filter((item) => selectors[key].includes(item.id || item.key));
      }
    }

    cloned.data = selected;
    cloned.metadata = {
      ...(cloned.metadata || {}),
      selectiveImport: true,
      selectedKeys: Object.keys(selected)
    };

    return cloned;
  }

  applyFilters(payload, filters) {
    if (!filters) return payload;

    const cloned = this.deepClone(payload);
    const data = cloned.data || cloned.workspace || cloned;

    const filtered = {};

    for (const [key, value] of Object.entries(data)) {
      const filter = filters[key];

      if (!filter) {
        filtered[key] = value;
        continue;
      }

      if (typeof filter === 'function') {
        filtered[key] = Array.isArray(value) ? value.filter(filter) : value;
        continue;
      }

      if (Array.isArray(value) && typeof filter === 'object') {
        filtered[key] = value.filter((item) => {
          return Object.entries(filter).every(([field, expected]) => item[field] === expected);
        });
        continue;
      }

      filtered[key] = value;
    }

    cloned.data = filtered;
    cloned.metadata = {
      ...(cloned.metadata || {}),
      filteredImport: true
    };

    return cloned;
  }

  async collectStream(streamOrChunks, policy) {
    if (Array.isArray(streamOrChunks)) {
      if (streamOrChunks.length > policy.maxStreamChunks) {
        throw new Error('Streaming import exceeds maximum chunk count.');
      }
      return streamOrChunks;
    }

    if (!streamOrChunks || typeof streamOrChunks[Symbol.asyncIterator] !== 'function') {
      throw new Error('Streaming import requires an array or async iterable.');
    }

    const chunks = [];

    for await (const chunk of streamOrChunks) {
      chunks.push(chunk);

      if (chunks.length > policy.maxStreamChunks) {
        throw new Error('Streaming import exceeds maximum chunk count.');
      }
    }

    return chunks;
  }

  mergeStreamChunks(chunks) {
    const normalized = chunks.map((chunk) => this.normalizePayload(chunk));

    return normalized.reduce(
      (acc, chunk) => {
        acc.data.push(chunk.data || chunk.payload || chunk);
        acc.metadata.chunks += 1;
        return acc;
      },
      {
        manifest: {
          type: IMPORT_TYPES.STREAMING,
          version: this.version,
          createdAt: this.clock()
        },
        metadata: {
          streaming: true,
          chunks: 0
        },
        data: []
      }
    );
  }

  detectImportType(payload) {
    const manifestType = payload?.manifest?.type || payload?.metadata?.type || payload?.type;

    if (manifestType && this.registry.has(manifestType)) {
      return manifestType;
    }

    if (payload?.backup) return IMPORT_TYPES.BACKUP_RESTORE;
    if (payload?.snapshot) return IMPORT_TYPES.SNAPSHOT;
    if (payload?.workspace) return IMPORT_TYPES.WORKSPACE;

    return IMPORT_TYPES.RAW;
  }

  normalizePayload(payload) {
    if (typeof payload === 'string') {
      try {
        return JSON.parse(payload);
      } catch {
        return { data: payload };
      }
    }

    if (!payload || typeof payload !== 'object') {
      return { data: payload };
    }

    return payload;
  }

  resolveProfile(profileId, profile) {
    if (profile) return this.registerProfile(profile);
    if (profileId && this.profiles.has(profileId)) return this.profiles.get(profileId);
    return this.profiles.get(DEFAULT_PROFILE.id);
  }

  resolvePolicy(policyId, policy, profilePolicy) {
    if (policy) return { ...DEFAULT_POLICY, ...profilePolicy, ...policy };
    if (policyId && this.policies.has(policyId)) return this.policies.get(policyId);
    return { ...DEFAULT_POLICY, ...(profilePolicy || {}) };
  }

  resolveCommitKey(payload, context) {
    return (
      context.key ||
      payload.id ||
      payload.workspaceId ||
      payload.snapshotId ||
      payload.manifest?.id ||
      `import:${context.type}:${context.job.id}`
    );
  }

  createJob(type, payload, options) {
    const job = {
      id: this.createId('import-job'),
      type,
      status: IMPORT_JOB_STATUS.CREATED,
      createdAt: this.clock(),
      updatedAt: this.clock(),
      options: this.safeOptions(options),
      statistics: {
        bytes: this.estimateSize(payload),
        steps: [],
        warnings: [],
        errors: []
      }
    };

    this.jobs.set(job.id, job);
    return job;
  }

  async updateJob(jobId, patch) {
    const current = this.jobs.get(jobId);

    if (!current) {
      throw new Error(`Import job not found: ${jobId}`);
    }

    const updated = {
      ...current,
      ...patch,
      updatedAt: this.clock()
    };

    this.jobs.set(jobId, updated);
    return updated;
  }

  async progress(job, step, percent) {
    const current = this.jobs.get(job.id);
    const next = {
      ...current,
      progress: percent,
      statistics: {
        ...(current.statistics || {}),
        steps: [
          ...((current.statistics || {}).steps || []),
          {
            step,
            percent,
            at: this.clock()
          }
        ]
      }
    };

    this.jobs.set(job.id, next);
    await this.runHooks('onProgress', next);
  }

  async handleImportFailure(job, error, options) {
    const current = this.jobs.get(job.id) || job;

    const failed = {
      ...current,
      status: IMPORT_JOB_STATUS.FAILED,
      failedAt: this.clock(),
      error: {
        name: error.name,
        message: error.message,
        stack: options.includeStack === true ? error.stack : undefined
      },
      statistics: {
        ...(current.statistics || {}),
        errors: [
          ...((current.statistics || {}).errors || []),
          {
            message: error.message,
            at: this.clock()
          }
        ]
      }
    };

    this.jobs.set(job.id, failed);

    await this.runHooks('onError', {
      job: failed,
      error
    });

    if (this.recovery?.recordFailure) {
      await this.recovery.recordFailure(failed, error);
    }

    this.log('error', 'Enterprise import failed.', {
      jobId: job.id,
      type: job.type,
      error: error.message
    });
  }

  createReport(job, result) {
    const current = this.jobs.get(job.id) || job;

    return {
      importer: 'EnterprisePersistenceImporter',
      version: this.version,
      jobId: job.id,
      type: job.type,
      status: IMPORT_JOB_STATUS.COMPLETED,
      createdAt: current.createdAt,
      startedAt: current.startedAt,
      completedAt: this.clock(),
      result,
      statistics: {
        ...(current.statistics || {}),
        ...(result.imported || {})
      }
    };
  }

  computeImportStatistics(payload) {
    const data = payload.data || payload.workspace || payload.snapshot || payload;

    const stats = {
      entities: 0,
      arrays: 0,
      objects: 0,
      bytes: this.estimateSize(payload)
    };

    const walk = (value) => {
      if (Array.isArray(value)) {
        stats.arrays += 1;
        stats.entities += value.length;
        value.forEach(walk);
        return;
      }

      if (value && typeof value === 'object') {
        stats.objects += 1;
        Object.values(value).forEach(walk);
      }
    };

    walk(data);
    return stats;
  }

  catalogImport(job, payload, commitResult) {
    const entry = {
      id: this.createId('import-catalog'),
      jobId: job.id,
      type: job.type,
      importedAt: this.clock(),
      manifest: payload.manifest || null,
      metadata: payload.metadata || null,
      commitResult,
      statistics: this.computeImportStatistics(payload)
    };

    this.catalog.set(entry.id, entry);
    return entry;
  }

  assertPayloadSize(payload, policy) {
    const bytes = this.estimateSize(payload);

    if (bytes > policy.maxPayloadBytes) {
      throw new Error(`Import payload exceeds max size: ${bytes} bytes.`);
    }
  }

  estimateSize(value) {
    try {
      return Buffer.byteLength(JSON.stringify(value), 'utf8');
    } catch {
      return 0;
    }
  }

  safeOptions(options) {
    const clone = { ...options };

    delete clone.payload;
    delete clone.engine;
    delete clone.store;
    delete clone.adapter;
    delete clone.encryption;

    return clone;
  }

  deepClone(value) {
    if (value === undefined) return undefined;
    return JSON.parse(JSON.stringify(value));
  }

  async runHooks(name, payload) {
    const handlers = this.hooks[name] || [];

    for (const handler of handlers) {
      await handler(payload);
    }
  }

  log(level, message, metadata = {}) {
    const fn = this.logger?.[level] || this.logger?.log;

    if (typeof fn === 'function') {
      fn.call(this.logger, message, metadata);
    }
  }

  createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }

  getJob(jobId) {
    return this.jobs.get(jobId) || null;
  }

  listJobs() {
    return Array.from(this.jobs.values());
  }

  listCatalog() {
    return Array.from(this.catalog.values());
  }

  listProfiles() {
    return Array.from(this.profiles.values());
  }

  listPolicies() {
    return Array.from(this.policies.entries()).map(([id, policy]) => ({
      id,
      policy
    }));
  }

  cancelJob(jobId) {
    const job = this.jobs.get(jobId);

    if (!job) {
      throw new Error(`Import job not found: ${jobId}`);
    }

    const updated = {
      ...job,
      status: IMPORT_JOB_STATUS.CANCELLED,
      cancelledAt: this.clock(),
      updatedAt: this.clock()
    };

    this.jobs.set(jobId, updated);
    return updated;
  }
}

EnterprisePersistenceImporter.IMPORT_TYPES = IMPORT_TYPES;
EnterprisePersistenceImporter.IMPORT_JOB_STATUS = IMPORT_JOB_STATUS;
EnterprisePersistenceImporter.DEFAULT_POLICY = DEFAULT_POLICY;
EnterprisePersistenceImporter.DEFAULT_PROFILE = DEFAULT_PROFILE;

export {
  EnterprisePersistenceImporter,
  IMPORT_TYPES,
  IMPORT_JOB_STATUS,
  DEFAULT_POLICY,
  DEFAULT_PROFILE
};

export default EnterprisePersistenceImporter;