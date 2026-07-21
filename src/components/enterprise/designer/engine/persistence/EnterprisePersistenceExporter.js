/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceExporter
 *
 * Enterprise-grade export engine for workspaces, snapshots, backups and
 * selective/incremental persistence payloads.
 */

class EnterprisePersistenceExporter {
  static DEFAULT_FORMATS = Object.freeze({
    JSON: 'json',
    BINARY: 'binary',
    ZIP_READY: 'zip-ready',
  });

  static DEFAULT_JOB_STATUS = Object.freeze({
    CREATED: 'created',
    VALIDATING: 'validating',
    EXPORTING: 'exporting',
    SERIALIZING: 'serializing',
    COMPRESSING: 'compressing',
    ENCRYPTING: 'encrypting',
    VERIFYING: 'verifying',
    COMPLETED: 'completed',
    FAILED: 'failed',
    CANCELLED: 'cancelled',
  });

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

    this.logger = options.logger || console;
    this.namespace = options.namespace || 'inteliora.persistence.exporter';
    this.enterpriseId = options.enterpriseId || 'inteliora-enterprise';
    this.defaultFormat = options.defaultFormat || EnterprisePersistenceExporter.DEFAULT_FORMATS.JSON;

    this.registry = new Map();
    this.catalog = new Map();
    this.policies = new Map();
    this.profiles = new Map();
    this.jobs = new Map();
    this.reports = new Map();

    this.statistics = this.#createEmptyStatistics();

    this.defaultPolicy = {
      validateBeforeExport: true,
      verifyIntegrity: true,
      generateChecksum: true,
      includeMetadata: true,
      includeManifest: true,
      includeReport: true,
      transactionSafe: true,
      compression: false,
      encryption: false,
      streaming: false,
      allowPartialExport: false,
      allowIncrementalExport: true,
      maxPayloadBytes: 250 * 1024 * 1024,
      chunkSize: 1024 * 512,
      failOnValidationWarnings: false,
      failOnIntegrityWarnings: false,
    };

    this.defaultProfile = {
      name: 'default',
      format: this.defaultFormat,
      policy: 'default',
      scope: 'workspace',
      filters: null,
      selectors: null,
      metadata: {},
    };

    this.#registerDefaults();
    this.#log('info', 'EnterprisePersistenceExporter initialized', {
      namespace: this.namespace,
      enterpriseId: this.enterpriseId,
    });
  }

  registerFormat(format, handler) {
    this.#assertString(format, 'format');
    this.#assertObject(handler, 'handler');

    this.registry.set(format, {
      format,
      handler,
      registeredAt: this.#now(),
    });

    this.#log('info', 'Export format registered', { format });
    return this;
  }

  registerPolicy(name, policy = {}) {
    this.#assertString(name, 'policy name');

    const normalized = {
      ...this.defaultPolicy,
      ...policy,
      name,
      registeredAt: this.#now(),
    };

    this.policies.set(name, normalized);
    this.#log('info', 'Export policy registered', { name });
    return normalized;
  }

  registerProfile(name, profile = {}) {
    this.#assertString(name, 'profile name');

    const normalized = {
      ...this.defaultProfile,
      ...profile,
      name,
      registeredAt: this.#now(),
    };

    this.profiles.set(name, normalized);
    this.#log('info', 'Export profile registered', { name });
    return normalized;
  }

  listFormats() {
    return Array.from(this.registry.keys());
  }

  listPolicies() {
    return Array.from(this.policies.values()).map((policy) => this.#safeClone(policy));
  }

  listProfiles() {
    return Array.from(this.profiles.values()).map((profile) => this.#safeClone(profile));
  }

  getCatalog() {
    return Array.from(this.catalog.values()).map((item) => this.#safeClone(item));
  }

  getJob(jobId) {
    return this.jobs.get(jobId) || null;
  }

  getReport(jobId) {
    return this.reports.get(jobId) || null;
  }

  getStatistics() {
    return this.#safeClone(this.statistics);
  }

  async exportWorkspace(workspace, options = {}) {
    return this.export({
      type: 'workspace',
      payload: workspace,
      profile: options.profile || 'workspace',
      ...options,
    });
  }

  async exportSnapshot(snapshot, options = {}) {
    return this.export({
      type: 'snapshot',
      payload: snapshot,
      profile: options.profile || 'snapshot',
      ...options,
    });
  }

  async exportBackup(backupPayload, options = {}) {
    return this.export({
      type: 'backup',
      payload: backupPayload,
      profile: options.profile || 'backup',
      ...options,
    });
  }

  async exportSelective(payload, selectors = {}, options = {}) {
    return this.export({
      type: 'selective',
      payload,
      selectors,
      profile: options.profile || 'selective',
      ...options,
    });
  }

  async exportFiltered(payload, filters = {}, options = {}) {
    return this.export({
      type: 'filtered',
      payload,
      filters,
      profile: options.profile || 'filtered',
      ...options,
    });
  }

  async exportIncremental(currentPayload, previousPayload, options = {}) {
    const delta = this.#createIncrementalPayload(currentPayload, previousPayload);

    return this.export({
      type: 'incremental',
      payload: delta,
      basePayloadFingerprint: await this.#generateChecksum(previousPayload),
      currentPayloadFingerprint: await this.#generateChecksum(currentPayload),
      profile: options.profile || 'incremental',
      ...options,
    });
  }

  async exportStreaming(payload, options = {}) {
    const policyOverride = {
      ...(options.policyOverride || {}),
      streaming: true,
    };

    return this.export({
      type: options.type || 'streaming',
      payload,
      profile: options.profile || 'streaming',
      policyOverride,
      ...options,
    });
  }

  async export(request = {}) {
    const startedAt = this.#now();
    const job = this.#createJob(request, startedAt);

    this.jobs.set(job.id, job);
    this.#increment('totalJobs');

    try {
      this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.VALIDATING);

      const profile = this.#resolveProfile(request.profile, request);
      const policy = this.#resolvePolicy(profile.policy, request.policyOverride);
      const format = request.format || profile.format || this.defaultFormat;

      this.#assertExportAllowed(format, policy);

      let exportPayload = this.#preparePayload(request.payload, {
        type: request.type,
        filters: request.filters || profile.filters,
        selectors: request.selectors || profile.selectors,
      });

      if (policy.validateBeforeExport) {
        await this.#validatePayload(exportPayload, policy);
      }

      if (policy.verifyIntegrity) {
        await this.#verifyIntegrity(exportPayload, policy);
      }

      const metadata = policy.includeMetadata
        ? this.#buildMetadata(request, profile, policy, format, startedAt)
        : null;

      const manifest = policy.includeManifest
        ? await this.#buildManifest(exportPayload, metadata, request, profile, policy, format)
        : null;

      this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.EXPORTING);

      const envelope = {
        enterprise: this.enterpriseId,
        namespace: this.namespace,
        type: request.type || profile.scope || 'workspace',
        format,
        metadata,
        manifest,
        payload: exportPayload,
      };

      this.#enforcePayloadSize(envelope, policy);

      this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.SERIALIZING);
      let exported = await this.#serializeEnvelope(envelope, format, policy);

      if (policy.compression || request.compress) {
        this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.COMPRESSING);
        exported = await this.#compress(exported, request.compressionOptions || {});
      }

      if (policy.encryption || request.encrypt) {
        this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.ENCRYPTING);
        exported = await this.#encrypt(exported, request.encryptionOptions || {});
      }

      const checksum = policy.generateChecksum
        ? await this.#generateChecksum(exported)
        : null;

      this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.VERIFYING);

      const finalManifest = {
        ...manifest,
        output: {
          format,
          compressed: Boolean(policy.compression || request.compress),
          encrypted: Boolean(policy.encryption || request.encrypt),
          checksum,
          bytes: this.#byteLength(exported),
        },
      };

      const completedAt = this.#now();
      const report = this.#buildReport({
        job,
        request,
        profile,
        policy,
        metadata,
        manifest: finalManifest,
        startedAt,
        completedAt,
        exported,
        checksum,
      });

      job.completedAt = completedAt;
      job.durationMs = new Date(completedAt).getTime() - new Date(startedAt).getTime();
      job.reportId = report.id;
      job.outputBytes = this.#byteLength(exported);

      this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.COMPLETED);

      this.catalog.set(report.id, {
        id: report.id,
        jobId: job.id,
        type: request.type || profile.scope,
        format,
        checksum,
        bytes: job.outputBytes,
        createdAt: completedAt,
        metadata,
      });

      this.reports.set(job.id, report);
      this.#increment('completedJobs');
      this.#incrementBytes(job.outputBytes);

      return {
        success: true,
        jobId: job.id,
        reportId: report.id,
        format,
        checksum,
        bytes: job.outputBytes,
        manifest: finalManifest,
        metadata,
        report: policy.includeReport ? report : undefined,
        data: exported,
      };
    } catch (error) {
      const failedAt = this.#now();
      job.failedAt = failedAt;
      job.error = this.#normalizeError(error);
      this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.FAILED);
      this.#increment('failedJobs');

      this.#log('error', 'Export failed', {
        jobId: job.id,
        error: job.error,
      });

      if (this.recovery && typeof this.recovery.captureFailure === 'function') {
        await this.recovery.captureFailure({
          source: this.namespace,
          jobId: job.id,
          error: job.error,
          request: this.#redactRequest(request),
          failedAt,
        });
      }

      throw error;
    }
  }

  cancelJob(jobId, reason = 'cancelled by caller') {
    const job = this.jobs.get(jobId);

    if (!job) {
      return false;
    }

    if (
      job.status === EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.COMPLETED ||
      job.status === EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.FAILED
    ) {
      return false;
    }

    job.cancelledAt = this.#now();
    job.cancelReason = reason;
    this.#updateJob(job, EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.CANCELLED);
    this.#increment('cancelledJobs');

    this.#log('warn', 'Export job cancelled', { jobId, reason });
    return true;
  }

  async verifyExport(exportResult) {
    if (!exportResult || !exportResult.data) {
      return {
        valid: false,
        reason: 'missing export data',
      };
    }

    const calculated = await this.#generateChecksum(exportResult.data);

    return {
      valid: !exportResult.checksum || calculated === exportResult.checksum,
      expected: exportResult.checksum || null,
      actual: calculated,
      bytes: this.#byteLength(exportResult.data),
      verifiedAt: this.#now(),
    };
  }

  #registerDefaults() {
    this.registerPolicy('default', {});
    this.registerPolicy('strict', {
      validateBeforeExport: true,
      verifyIntegrity: true,
      generateChecksum: true,
      compression: true,
      encryption: true,
      failOnValidationWarnings: true,
      failOnIntegrityWarnings: true,
    });
    this.registerPolicy('fast', {
      validateBeforeExport: false,
      verifyIntegrity: false,
      generateChecksum: true,
      compression: false,
      encryption: false,
    });

    this.registerProfile('default', {});
    this.registerProfile('workspace', { scope: 'workspace', format: 'json' });
    this.registerProfile('snapshot', { scope: 'snapshot', format: 'json' });
    this.registerProfile('backup', { scope: 'backup', format: 'zip-ready', policy: 'strict' });
    this.registerProfile('selective', { scope: 'selective', format: 'json' });
    this.registerProfile('filtered', { scope: 'filtered', format: 'json' });
    this.registerProfile('incremental', { scope: 'incremental', format: 'json' });
    this.registerProfile('streaming', { scope: 'streaming', format: 'binary', policy: 'fast' });

    this.registerFormat('json', {
      serialize: async (envelope) => JSON.stringify(envelope, null, 2),
    });

    this.registerFormat('binary', {
      serialize: async (envelope) => this.#toBinary(JSON.stringify(envelope)),
    });

    this.registerFormat('zip-ready', {
      serialize: async (envelope) => ({
        manifest: envelope.manifest,
        metadata: envelope.metadata,
        payload: envelope.payload,
        exportedAt: this.#now(),
        zipReady: true,
      }),
    });
  }

  #createJob(request, createdAt) {
    const id = this.#id('export-job');

    return {
      id,
      type: request.type || 'workspace',
      status: EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.CREATED,
      createdAt,
      updatedAt: createdAt,
      profile: request.profile || null,
      format: request.format || null,
      progress: 0,
      events: [
        {
          status: EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.CREATED,
          at: createdAt,
        },
      ],
    };
  }

  #updateJob(job, status) {
    job.status = status;
    job.updatedAt = this.#now();

    const progressMap = {
      created: 0,
      validating: 10,
      exporting: 30,
      serializing: 50,
      compressing: 65,
      encrypting: 75,
      verifying: 90,
      completed: 100,
      failed: 100,
      cancelled: 100,
    };

    job.progress = progressMap[status] ?? job.progress;
    job.events.push({ status, at: job.updatedAt });

    this.#log('debug', 'Export job status changed', {
      jobId: job.id,
      status,
      progress: job.progress,
    });
  }

  #resolveProfile(profileName, request) {
    if (request.profile && typeof request.profile === 'object') {
      return {
        ...this.defaultProfile,
        ...request.profile,
      };
    }

    return this.profiles.get(profileName) || this.profiles.get('default') || this.defaultProfile;
  }

  #resolvePolicy(policyName, override = {}) {
    const base = this.policies.get(policyName) || this.policies.get('default') || this.defaultPolicy;

    return {
      ...base,
      ...(override || {}),
    };
  }

  #assertExportAllowed(format, policy) {
    if (!this.registry.has(format)) {
      throw new Error(`Unsupported export format: ${format}`);
    }

    if (policy.compression && !this.compression) {
      throw new Error('Compression policy enabled but compression integration is unavailable');
    }

    if (policy.encryption && !this.encryption) {
      throw new Error('Encryption policy enabled but encryption integration is unavailable');
    }
  }

  #preparePayload(payload, context) {
    if (payload === undefined || payload === null) {
      throw new Error('Cannot export empty payload');
    }

    let prepared = this.#safeClone(payload);

    if (context.selectors) {
      prepared = this.#applySelectors(prepared, context.selectors);
    }

    if (context.filters) {
      prepared = this.#applyFilters(prepared, context.filters);
    }

    return prepared;
  }

  #applySelectors(payload, selectors) {
    if (!selectors || typeof selectors !== 'object') {
      return payload;
    }

    const selected = {};

    for (const key of Object.keys(selectors)) {
      if (selectors[key] === true && Object.prototype.hasOwnProperty.call(payload, key)) {
        selected[key] = payload[key];
      }

      if (Array.isArray(selectors[key]) && payload[key] && typeof payload[key] === 'object') {
        selected[key] = {};

        for (const nestedKey of selectors[key]) {
          if (Object.prototype.hasOwnProperty.call(payload[key], nestedKey)) {
            selected[key][nestedKey] = payload[key][nestedKey];
          }
        }
      }
    }

    return selected;
  }

  #applyFilters(payload, filters) {
    if (!filters || typeof filters !== 'object') {
      return payload;
    }

    const filtered = this.#safeClone(payload);

    if (Array.isArray(filters.excludeKeys)) {
      for (const key of filters.excludeKeys) {
        delete filtered[key];
      }
    }

    if (Array.isArray(filters.includeKeys)) {
      const included = {};
      for (const key of filters.includeKeys) {
        if (Object.prototype.hasOwnProperty.call(filtered, key)) {
          included[key] = filtered[key];
        }
      }
      return included;
    }

    if (typeof filters.predicate === 'function') {
      return filters.predicate(filtered);
    }

    return filtered;
  }

  async #validatePayload(payload, policy) {
    if (!this.validator) {
      return { valid: true, skipped: true };
    }

    const result =
      typeof this.validator.validateExport === 'function'
        ? await this.validator.validateExport(payload)
        : typeof this.validator.validate === 'function'
          ? await this.validator.validate(payload)
          : { valid: true, skipped: true };

    if (result && result.valid === false) {
      throw new Error(`Export validation failed: ${result.reason || 'invalid payload'}`);
    }

    if (
      policy.failOnValidationWarnings &&
      result &&
      Array.isArray(result.warnings) &&
      result.warnings.length > 0
    ) {
      throw new Error(`Export validation warnings blocked export: ${result.warnings.join('; ')}`);
    }

    return result;
  }

  async #verifyIntegrity(payload, policy) {
    if (!this.integrity) {
      return { valid: true, skipped: true };
    }

    const result =
      typeof this.integrity.verifyExport === 'function'
        ? await this.integrity.verifyExport(payload)
        : typeof this.integrity.verify === 'function'
          ? await this.integrity.verify(payload)
          : { valid: true, skipped: true };

    if (result && result.valid === false) {
      throw new Error(`Export integrity verification failed: ${result.reason || 'integrity error'}`);
    }

    if (
      policy.failOnIntegrityWarnings &&
      result &&
      Array.isArray(result.warnings) &&
      result.warnings.length > 0
    ) {
      throw new Error(`Export integrity warnings blocked export: ${result.warnings.join('; ')}`);
    }

    return result;
  }

  async #serializeEnvelope(envelope, format, policy) {
    if (this.serializer && typeof this.serializer.serializeExport === 'function') {
      return this.serializer.serializeExport(envelope, { format, policy });
    }

    if (this.serializer && typeof this.serializer.serialize === 'function') {
      return this.serializer.serialize(envelope);
    }

    const entry = this.registry.get(format);
    return entry.handler.serialize(envelope, { format, policy });
  }

  async #compress(data, options) {
    if (!this.compression) {
      throw new Error('Compression integration unavailable');
    }

    if (typeof this.compression.compressExport === 'function') {
      return this.compression.compressExport(data, options);
    }

    if (typeof this.compression.compress === 'function') {
      return this.compression.compress(data, options);
    }

    throw new Error('Compression integration does not expose a compatible method');
  }

  async #encrypt(data, options) {
    if (!this.encryption) {
      throw new Error('Encryption integration unavailable');
    }

    if (typeof this.encryption.encryptExport === 'function') {
      return this.encryption.encryptExport(data, options);
    }

    if (typeof this.encryption.encrypt === 'function') {
      return this.encryption.encrypt(data, options);
    }

    throw new Error('Encryption integration does not expose a compatible method');
  }

  async #generateChecksum(data) {
    if (!this.checksum) {
      return this.#fallbackChecksum(data);
    }

    if (typeof this.checksum.generateExportChecksum === 'function') {
      return this.checksum.generateExportChecksum(data);
    }

    if (typeof this.checksum.generate === 'function') {
      return this.checksum.generate(data);
    }

    if (typeof this.checksum.create === 'function') {
      return this.checksum.create(data);
    }

    return this.#fallbackChecksum(data);
  }

  async #buildManifest(payload, metadata, request, profile, policy, format) {
    return {
      id: this.#id('export-manifest'),
      enterprise: this.enterpriseId,
      namespace: this.namespace,
      type: request.type || profile.scope,
      format,
      policy: policy.name || null,
      profile: profile.name || null,
      createdAt: this.#now(),
      version: this.#resolveVersion(payload),
      payload: {
        checksum: await this.#generateChecksum(payload),
        bytes: this.#byteLength(payload),
        keys: payload && typeof payload === 'object' ? Object.keys(payload) : [],
      },
      metadata: metadata
        ? {
            id: metadata.id,
            createdAt: metadata.createdAt,
          }
        : null,
    };
  }

  #buildMetadata(request, profile, policy, format, startedAt) {
    return {
      id: this.#id('export-metadata'),
      enterprise: this.enterpriseId,
      namespace: this.namespace,
      type: request.type || profile.scope || 'workspace',
      format,
      profile: profile.name || null,
      policy: policy.name || null,
      createdAt: startedAt,
      exporter: 'EnterprisePersistenceExporter',
      version: '2.0.0',
      transactionSafe: Boolean(policy.transactionSafe),
      streaming: Boolean(policy.streaming),
      compression: Boolean(policy.compression || request.compress),
      encryption: Boolean(policy.encryption || request.encrypt),
      custom: {
        ...(profile.metadata || {}),
        ...(request.metadata || {}),
      },
    };
  }

  #buildReport(context) {
    return {
      id: this.#id('export-report'),
      jobId: context.job.id,
      status: EnterprisePersistenceExporter.DEFAULT_JOB_STATUS.COMPLETED,
      type: context.request.type || context.profile.scope,
      format: context.profile.format,
      startedAt: context.startedAt,
      completedAt: context.completedAt,
      durationMs: new Date(context.completedAt).getTime() - new Date(context.startedAt).getTime(),
      bytes: this.#byteLength(context.exported),
      checksum: context.checksum,
      profile: context.profile.name || null,
      policy: context.policy.name || null,
      manifestId: context.manifest?.id || null,
      metadataId: context.metadata?.id || null,
      statistics: {
        payloadBytes: context.manifest?.payload?.bytes || 0,
        outputBytes: this.#byteLength(context.exported),
        compressed: Boolean(context.policy.compression || context.request.compress),
        encrypted: Boolean(context.policy.encryption || context.request.encrypt),
      },
      generatedAt: this.#now(),
    };
  }

  #createIncrementalPayload(currentPayload, previousPayload) {
    const current = this.#safeClone(currentPayload || {});
    const previous = this.#safeClone(previousPayload || {});
    const added = {};
    const changed = {};
    const removed = [];

    for (const key of Object.keys(current)) {
      if (!Object.prototype.hasOwnProperty.call(previous, key)) {
        added[key] = current[key];
      } else if (JSON.stringify(current[key]) !== JSON.stringify(previous[key])) {
        changed[key] = current[key];
      }
    }

    for (const key of Object.keys(previous)) {
      if (!Object.prototype.hasOwnProperty.call(current, key)) {
        removed.push(key);
      }
    }

    return {
      incremental: true,
      createdAt: this.#now(),
      added,
      changed,
      removed,
    };
  }

  #resolveVersion(payload) {
    if (payload && payload.version) {
      return payload.version;
    }

    if (payload && payload.metadata && payload.metadata.version) {
      return payload.metadata.version;
    }

    if (this.versionManager && typeof this.versionManager.getCurrentVersion === 'function') {
      return this.versionManager.getCurrentVersion();
    }

    return '2.0.0';
  }

  #enforcePayloadSize(payload, policy) {
    const bytes = this.#byteLength(payload);

    if (policy.maxPayloadBytes && bytes > policy.maxPayloadBytes) {
      throw new Error(`Export payload exceeds maximum size: ${bytes} > ${policy.maxPayloadBytes}`);
    }
  }

  #createEmptyStatistics() {
    return {
      totalJobs: 0,
      completedJobs: 0,
      failedJobs: 0,
      cancelledJobs: 0,
      totalBytesExported: 0,
      lastUpdatedAt: this.#now(),
    };
  }

  #increment(key) {
    this.statistics[key] = (this.statistics[key] || 0) + 1;
    this.statistics.lastUpdatedAt = this.#now();
  }

  #incrementBytes(bytes) {
    this.statistics.totalBytesExported += bytes || 0;
    this.statistics.lastUpdatedAt = this.#now();
  }

  #byteLength(value) {
    if (value === undefined || value === null) {
      return 0;
    }

    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) {
      return value.length;
    }

    if (value instanceof Uint8Array) {
      return value.byteLength;
    }

    const serialized = typeof value === 'string' ? value : JSON.stringify(value);

    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(serialized).length;
    }

    return serialized.length;
  }

  #toBinary(value) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(value);
    }

    if (typeof Buffer !== 'undefined') {
      return Buffer.from(value, 'utf8');
    }

    return value;
  }

  #fallbackChecksum(data) {
    const input = typeof data === 'string' ? data : JSON.stringify(data);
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

    return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
  }

  #safeClone(value) {
    if (value === null || value === undefined) {
      return value;
    }

    if (typeof structuredClone === 'function') {
      try {
        return structuredClone(value);
      } catch (_) {
        return JSON.parse(JSON.stringify(value));
      }
    }

    return JSON.parse(JSON.stringify(value));
  }

  #normalizeError(error) {
    return {
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack || null,
    };
  }

  #redactRequest(request) {
    const cloned = this.#safeClone(request || {});

    if (cloned.encryptionOptions?.key) {
      cloned.encryptionOptions.key = '[redacted]';
    }

    if (cloned.encryptionOptions?.secret) {
      cloned.encryptionOptions.secret = '[redacted]';
    }

    return cloned;
  }

  #assertString(value, name) {
    if (!value || typeof value !== 'string') {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  #assertObject(value, name) {
    if (!value || typeof value !== 'object') {
      throw new TypeError(`${name} must be an object`);
    }
  }

  #id(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return new Date().toISOString();
  }

  #log(level, message, context = {}) {
    const logger = this.logger || console;
    const entry = {
      source: this.namespace,
      message,
      ...context,
    };

    if (typeof logger[level] === 'function') {
      logger[level](entry);
    } else if (typeof logger.log === 'function') {
      logger.log(entry);
    }
  }
}

export default EnterprisePersistenceExporter;
export { EnterprisePersistenceExporter };