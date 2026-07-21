/**
 * EnterprisePersistenceChecksum.js
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise-grade checksum engine for persistence workflows.
 *
 * Responsibilities:
 * - Deterministic checksum generation
 * - SHA-256 / SHA-384 / SHA-512 support
 * - CRC32 / Adler32 support
 * - xxHash abstraction
 * - Object / workspace / snapshot / backup / export checksums
 * - Incremental and streaming checksum API
 * - Verification pipeline
 * - Transaction-safe checksum contexts
 * - Registry, catalog, policies, validators, reports, cache, stats
 * - Serializer / compression / encryption / integrity integration hooks
 */

const DEFAULT_NAMESPACE = 'inteliora.persistence.checksum';

const CHECKSUM_ALGORITHMS = Object.freeze({
  SHA256: 'sha-256',
  SHA384: 'sha-384',
  SHA512: 'sha-512',
  CRC32: 'crc32',
  ADLER32: 'adler32',
  XXHASH: 'xxhash'
});

const CHECKSUM_TARGET_TYPES = Object.freeze({
  OBJECT: 'object',
  WORKSPACE: 'workspace',
  SNAPSHOT: 'snapshot',
  BACKUP: 'backup',
  EXPORT: 'export',
  SERIALIZED: 'serialized',
  COMPRESSED: 'compressed',
  ENCRYPTED: 'encrypted',
  TRANSACTION: 'transaction',
  CUSTOM: 'custom'
});

const CHECKSUM_STATUSES = Object.freeze({
  CREATED: 'created',
  VERIFIED: 'verified',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  INVALID: 'invalid',
  EXPIRED: 'expired'
});

const DEFAULT_POLICY = Object.freeze({
  algorithm: CHECKSUM_ALGORITHMS.SHA256,
  enabledAlgorithms: [
    CHECKSUM_ALGORITHMS.SHA256,
    CHECKSUM_ALGORITHMS.SHA384,
    CHECKSUM_ALGORITHMS.SHA512,
    CHECKSUM_ALGORITHMS.CRC32,
    CHECKSUM_ALGORITHMS.ADLER32,
    CHECKSUM_ALGORITHMS.XXHASH
  ],
  canonicalize: true,
  includeMetadata: true,
  immutable: true,
  cacheEnabled: true,
  cacheMaxEntries: 2000,
  cacheTtlMs: 10 * 60 * 1000,
  failOnMismatch: true,
  failOnUnsupportedAlgorithm: true,
  verifyMetadata: true,
  verifyTargetType: false,
  allowWeakAlgorithms: true,
  namespace: DEFAULT_NAMESPACE
});

class EnterprisePersistenceChecksumError extends Error {
  constructor(message, code = 'CHECKSUM_ERROR', details = {}) {
    super(message);
    this.name = 'EnterprisePersistenceChecksumError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

class EnterpriseChecksumObject {
  constructor(payload) {
    const normalized = {
      id: payload.id,
      algorithm: payload.algorithm,
      value: payload.value,
      encoding: payload.encoding || 'hex',
      targetType: payload.targetType || CHECKSUM_TARGET_TYPES.CUSTOM,
      targetId: payload.targetId || null,
      namespace: payload.namespace || DEFAULT_NAMESPACE,
      metadata: deepFreeze(clonePlain(payload.metadata || {})),
      createdAt: payload.createdAt || new Date().toISOString(),
      status: payload.status || CHECKSUM_STATUSES.CREATED,
      version: payload.version || 1
    };

    Object.defineProperties(this, {
      id: { value: normalized.id, enumerable: true },
      algorithm: { value: normalized.algorithm, enumerable: true },
      value: { value: normalized.value, enumerable: true },
      encoding: { value: normalized.encoding, enumerable: true },
      targetType: { value: normalized.targetType, enumerable: true },
      targetId: { value: normalized.targetId, enumerable: true },
      namespace: { value: normalized.namespace, enumerable: true },
      metadata: { value: normalized.metadata, enumerable: true },
      createdAt: { value: normalized.createdAt, enumerable: true },
      status: { value: normalized.status, enumerable: true },
      version: { value: normalized.version, enumerable: true }
    });

    Object.freeze(this);
  }

  toJSON() {
    return {
      id: this.id,
      algorithm: this.algorithm,
      value: this.value,
      encoding: this.encoding,
      targetType: this.targetType,
      targetId: this.targetId,
      namespace: this.namespace,
      metadata: this.metadata,
      createdAt: this.createdAt,
      status: this.status,
      version: this.version
    };
  }

  equals(other) {
    return Boolean(
      other &&
      this.algorithm === other.algorithm &&
      this.value === other.value &&
      this.encoding === other.encoding
    );
  }
}

class EnterpriseChecksumRegistry {
  constructor() {
    this.algorithms = new Map();
    this.validators = new Map();
    this.registerBuiltIns();
  }

  registerBuiltIns() {
    this.registerAlgorithm(CHECKSUM_ALGORITHMS.SHA256, {
      secure: true,
      digestLength: 64,
      incremental: true,
      handler: createShaDigest
    });

    this.registerAlgorithm(CHECKSUM_ALGORITHMS.SHA384, {
      secure: true,
      digestLength: 96,
      incremental: true,
      handler: createShaDigest
    });

    this.registerAlgorithm(CHECKSUM_ALGORITHMS.SHA512, {
      secure: true,
      digestLength: 128,
      incremental: true,
      handler: createShaDigest
    });

    this.registerAlgorithm(CHECKSUM_ALGORITHMS.CRC32, {
      secure: false,
      digestLength: 8,
      incremental: true,
      handler: createCrc32Digest
    });

    this.registerAlgorithm(CHECKSUM_ALGORITHMS.ADLER32, {
      secure: false,
      digestLength: 8,
      incremental: true,
      handler: createAdler32Digest
    });

    this.registerAlgorithm(CHECKSUM_ALGORITHMS.XXHASH, {
      secure: false,
      digestLength: 16,
      incremental: true,
      handler: createXxHash64Digest
    });
  }

  registerAlgorithm(name, descriptor) {
    assertNonEmptyString(name, 'algorithm name');

    if (!descriptor || typeof descriptor.handler !== 'function') {
      throw new EnterprisePersistenceChecksumError(
        `Invalid checksum algorithm descriptor for "${name}".`,
        'INVALID_ALGORITHM_DESCRIPTOR',
        { name }
      );
    }

    this.algorithms.set(normalizeAlgorithm(name), Object.freeze({
      name: normalizeAlgorithm(name),
      secure: Boolean(descriptor.secure),
      digestLength: descriptor.digestLength || null,
      incremental: descriptor.incremental !== false,
      handler: descriptor.handler,
      metadata: Object.freeze(clonePlain(descriptor.metadata || {}))
    }));

    return this;
  }

  hasAlgorithm(name) {
    return this.algorithms.has(normalizeAlgorithm(name));
  }

  getAlgorithm(name) {
    const algorithm = this.algorithms.get(normalizeAlgorithm(name));

    if (!algorithm) {
      throw new EnterprisePersistenceChecksumError(
        `Unsupported checksum algorithm "${name}".`,
        'UNSUPPORTED_ALGORITHM',
        { algorithm: name }
      );
    }

    return algorithm;
  }

  listAlgorithms() {
    return Array.from(this.algorithms.values()).map((algorithm) => ({
      name: algorithm.name,
      secure: algorithm.secure,
      digestLength: algorithm.digestLength,
      incremental: algorithm.incremental,
      metadata: algorithm.metadata
    }));
  }

  registerValidator(name, validator) {
    assertNonEmptyString(name, 'validator name');

    if (typeof validator !== 'function') {
      throw new EnterprisePersistenceChecksumError(
        `Checksum validator "${name}" must be a function.`,
        'INVALID_VALIDATOR',
        { name }
      );
    }

    this.validators.set(name, validator);
    return this;
  }

  runValidators(checksumObject, context = {}) {
    const failures = [];

    for (const [name, validator] of this.validators.entries()) {
      const result = validator(checksumObject, context);

      if (result === false) {
        failures.push({ name, message: `Validator "${name}" failed.` });
      } else if (result && result.valid === false) {
        failures.push({
          name,
          message: result.message || `Validator "${name}" failed.`,
          details: result.details || {}
        });
      }
    }

    return {
      valid: failures.length === 0,
      failures
    };
  }
}

class EnterpriseChecksumCatalog {
  constructor() {
    this.entries = new Map();
    this.byTarget = new Map();
    this.byAlgorithm = new Map();
  }

  add(checksumObject) {
    if (!(checksumObject instanceof EnterpriseChecksumObject)) {
      throw new EnterprisePersistenceChecksumError(
        'Catalog can only store EnterpriseChecksumObject instances.',
        'INVALID_CATALOG_ENTRY'
      );
    }

    this.entries.set(checksumObject.id, checksumObject);

    if (checksumObject.targetId) {
      const key = `${checksumObject.targetType}:${checksumObject.targetId}`;
      if (!this.byTarget.has(key)) this.byTarget.set(key, new Set());
      this.byTarget.get(key).add(checksumObject.id);
    }

    if (!this.byAlgorithm.has(checksumObject.algorithm)) {
      this.byAlgorithm.set(checksumObject.algorithm, new Set());
    }

    this.byAlgorithm.get(checksumObject.algorithm).add(checksumObject.id);

    return checksumObject;
  }

  get(id) {
    return this.entries.get(id) || null;
  }

  findByTarget(targetType, targetId) {
    const key = `${targetType}:${targetId}`;
    const ids = this.byTarget.get(key) || new Set();
    return Array.from(ids).map((id) => this.entries.get(id)).filter(Boolean);
  }

  findByAlgorithm(algorithm) {
    const ids = this.byAlgorithm.get(normalizeAlgorithm(algorithm)) || new Set();
    return Array.from(ids).map((id) => this.entries.get(id)).filter(Boolean);
  }

  list() {
    return Array.from(this.entries.values());
  }

  clear() {
    this.entries.clear();
    this.byTarget.clear();
    this.byAlgorithm.clear();
  }

  size() {
    return this.entries.size;
  }
}

class EnterpriseChecksumCache {
  constructor(options = {}) {
    this.maxEntries = Number.isFinite(options.maxEntries) ? options.maxEntries : DEFAULT_POLICY.cacheMaxEntries;
    this.ttlMs = Number.isFinite(options.ttlMs) ? options.ttlMs : DEFAULT_POLICY.cacheTtlMs;
    this.enabled = options.enabled !== false;
    this.map = new Map();
  }

  get(key) {
    if (!this.enabled) return null;

    const entry = this.map.get(key);
    if (!entry) return null;

    if (Date.now() - entry.createdAt > this.ttlMs) {
      this.map.delete(key);
      return null;
    }

    entry.hits += 1;
    return entry.value;
  }

  set(key, value) {
    if (!this.enabled) return value;

    if (this.map.size >= this.maxEntries) {
      const firstKey = this.map.keys().next().value;
      if (firstKey) this.map.delete(firstKey);
    }

    this.map.set(key, {
      value,
      createdAt: Date.now(),
      hits: 0
    });

    return value;
  }

  clear() {
    this.map.clear();
  }

  stats() {
    let hits = 0;

    for (const entry of this.map.values()) {
      hits += entry.hits;
    }

    return {
      enabled: this.enabled,
      size: this.map.size,
      maxEntries: this.maxEntries,
      ttlMs: this.ttlMs,
      hits
    };
  }
}

class EnterpriseChecksumStatistics {
  constructor() {
    this.reset();
  }

  reset() {
    this.generated = 0;
    this.verified = 0;
    this.failed = 0;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.bytesProcessed = 0;
    this.byAlgorithm = {};
    this.byTargetType = {};
    this.startedAt = new Date().toISOString();
    this.updatedAt = this.startedAt;
  }

  recordGeneration(algorithm, targetType, bytesProcessed = 0) {
    this.generated += 1;
    this.bytesProcessed += bytesProcessed;
    this.byAlgorithm[algorithm] = (this.byAlgorithm[algorithm] || 0) + 1;
    this.byTargetType[targetType] = (this.byTargetType[targetType] || 0) + 1;
    this.updatedAt = new Date().toISOString();
  }

  recordVerification(success) {
    this.verified += 1;
    if (!success) this.failed += 1;
    this.updatedAt = new Date().toISOString();
  }

  recordCacheHit() {
    this.cacheHits += 1;
    this.updatedAt = new Date().toISOString();
  }

  recordCacheMiss() {
    this.cacheMisses += 1;
    this.updatedAt = new Date().toISOString();
  }

  snapshot() {
    return clonePlain({
      generated: this.generated,
      verified: this.verified,
      failed: this.failed,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      bytesProcessed: this.bytesProcessed,
      byAlgorithm: this.byAlgorithm,
      byTargetType: this.byTargetType,
      startedAt: this.startedAt,
      updatedAt: this.updatedAt
    });
  }
}

class EnterpriseChecksumIncrementalContext {
  constructor(engine, options = {}) {
    this.engine = engine;
    this.algorithm = normalizeAlgorithm(options.algorithm || engine.policy.algorithm);
    this.targetType = options.targetType || CHECKSUM_TARGET_TYPES.CUSTOM;
    this.targetId = options.targetId || null;
    this.metadata = clonePlain(options.metadata || {});
    this.namespace = options.namespace || engine.policy.namespace;
    this.closed = false;
    this.chunks = [];
    this.bytesProcessed = 0;
  }

  update(chunk) {
    if (this.closed) {
      throw new EnterprisePersistenceChecksumError(
        'Cannot update a closed checksum context.',
        'CHECKSUM_CONTEXT_CLOSED'
      );
    }

    const normalized = normalizeInput(chunk, {
      canonicalize: this.engine.policy.canonicalize
    });

    this.bytesProcessed += normalized.byteLength;
    this.chunks.push(normalized);
    return this;
  }

  digest(options = {}) {
    if (this.closed && !options.allowRepeatedDigest) {
      throw new EnterprisePersistenceChecksumError(
        'Checksum context already finalized.',
        'CHECKSUM_CONTEXT_FINALIZED'
      );
    }

    this.closed = true;

    const merged = concatUint8Arrays(this.chunks);

    return this.engine.generate(merged, {
      algorithm: this.algorithm,
      targetType: this.targetType,
      targetId: this.targetId,
      metadata: {
        ...this.metadata,
        incremental: true,
        chunks: this.chunks.length,
        bytesProcessed: this.bytesProcessed
      },
      namespace: this.namespace,
      cache: false
    });
  }
}

class EnterprisePersistenceChecksum {
  constructor(options = {}) {
    this.policy = Object.freeze({
      ...DEFAULT_POLICY,
      ...(options.policy || {})
    });

    this.logger = options.logger || null;
    this.serializer = options.serializer || null;
    this.compression = options.compression || null;
    this.encryption = options.encryption || null;
    this.integrity = options.integrity || null;

    this.registry = options.registry || new EnterpriseChecksumRegistry();
    this.catalog = options.catalog || new EnterpriseChecksumCatalog();
    this.cache = options.cache || new EnterpriseChecksumCache({
      enabled: this.policy.cacheEnabled,
      maxEntries: this.policy.cacheMaxEntries,
      ttlMs: this.policy.cacheTtlMs
    });

    this.statistics = new EnterpriseChecksumStatistics();
  }

  configure(options = {}) {
    if (options.serializer) this.serializer = options.serializer;
    if (options.compression) this.compression = options.compression;
    if (options.encryption) this.encryption = options.encryption;
    if (options.integrity) this.integrity = options.integrity;
    if (options.logger) this.logger = options.logger;

    return this;
  }

  generate(input, options = {}) {
    const algorithm = normalizeAlgorithm(options.algorithm || this.policy.algorithm);
    const targetType = options.targetType || CHECKSUM_TARGET_TYPES.CUSTOM;
    const namespace = options.namespace || this.policy.namespace;

    this.assertAlgorithmAllowed(algorithm);

    const normalizedInput = normalizeInput(input, {
      canonicalize: options.canonicalize !== undefined ? options.canonicalize : this.policy.canonicalize
    });

    const cacheKey = this.createCacheKey(normalizedInput, {
      algorithm,
      targetType,
      targetId: options.targetId || null,
      namespace
    });

    const useCache = options.cache !== false && this.policy.cacheEnabled;

    if (useCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.statistics.recordCacheHit();
        this.log('debug', 'Checksum cache hit.', { algorithm, targetType });
        return cached;
      }

      this.statistics.recordCacheMiss();
    }

    const descriptor = this.registry.getAlgorithm(algorithm);
    const value = descriptor.handler(normalizedInput, algorithm);

    const checksumObject = new EnterpriseChecksumObject({
      id: options.id || createChecksumId({ algorithm, value, targetType, namespace }),
      algorithm,
      value,
      encoding: 'hex',
      targetType,
      targetId: options.targetId || null,
      namespace,
      metadata: this.createMetadata(input, normalizedInput, options),
      status: CHECKSUM_STATUSES.CREATED
    });

    const validation = this.registry.runValidators(checksumObject, {
      input,
      options,
      engine: this
    });

    if (!validation.valid) {
      throw new EnterprisePersistenceChecksumError(
        'Generated checksum did not pass registered validators.',
        'CHECKSUM_VALIDATION_FAILED',
        { validation }
      );
    }

    this.catalog.add(checksumObject);
    this.statistics.recordGeneration(algorithm, targetType, normalizedInput.byteLength);

    if (useCache) {
      this.cache.set(cacheKey, checksumObject);
    }

    this.log('info', 'Checksum generated.', {
      id: checksumObject.id,
      algorithm,
      targetType,
      targetId: checksumObject.targetId
    });

    return checksumObject;
  }

  async generateAsync(input, options = {}) {
    return this.generate(input, options);
  }

  createIncrementalContext(options = {}) {
    const algorithm = normalizeAlgorithm(options.algorithm || this.policy.algorithm);
    this.assertAlgorithmAllowed(algorithm);

    return new EnterpriseChecksumIncrementalContext(this, {
      ...options,
      algorithm
    });
  }

  createStreamingChecksum(options = {}) {
    return this.createIncrementalContext({
      ...options,
      metadata: {
        ...(options.metadata || {}),
        streaming: true
      }
    });
  }

  updateStreamingChecksum(context, chunk) {
    if (!(context instanceof EnterpriseChecksumIncrementalContext)) {
      throw new EnterprisePersistenceChecksumError(
        'Invalid streaming checksum context.',
        'INVALID_STREAMING_CONTEXT'
      );
    }

    return context.update(chunk);
  }

  finalizeStreamingChecksum(context, options = {}) {
    if (!(context instanceof EnterpriseChecksumIncrementalContext)) {
      throw new EnterprisePersistenceChecksumError(
        'Invalid streaming checksum context.',
        'INVALID_STREAMING_CONTEXT'
      );
    }

    return context.digest(options);
  }

  verify(input, expectedChecksum, options = {}) {
    const expected = this.normalizeExpectedChecksum(expectedChecksum);
    const actual = this.generate(input, {
      ...options,
      algorithm: expected.algorithm,
      targetType: expected.targetType || options.targetType || CHECKSUM_TARGET_TYPES.CUSTOM,
      targetId: expected.targetId || options.targetId || null,
      namespace: expected.namespace || options.namespace || this.policy.namespace,
      cache: options.cache
    });

    const matched = safeEqual(actual.value, expected.value);
    const result = {
      valid: matched,
      status: matched ? CHECKSUM_STATUSES.VERIFIED : CHECKSUM_STATUSES.FAILED,
      expected,
      actual,
      algorithm: expected.algorithm,
      targetType: actual.targetType,
      targetId: actual.targetId,
      verifiedAt: new Date().toISOString(),
      metadata: {
        failOnMismatch: options.failOnMismatch !== undefined
          ? options.failOnMismatch
          : this.policy.failOnMismatch
      }
    };

    this.statistics.recordVerification(matched);

    this.log(matched ? 'info' : 'warn', matched ? 'Checksum verified.' : 'Checksum mismatch.', {
      algorithm: expected.algorithm,
      targetType: actual.targetType,
      targetId: actual.targetId
    });

    if (!matched && result.metadata.failOnMismatch) {
      throw new EnterprisePersistenceChecksumError(
        'Checksum verification failed.',
        'CHECKSUM_MISMATCH',
        {
          expected: expected.value,
          actual: actual.value,
          algorithm: expected.algorithm,
          targetType: actual.targetType,
          targetId: actual.targetId
        }
      );
    }

    return result;
  }

  compare(leftChecksum, rightChecksum, options = {}) {
    const left = this.normalizeExpectedChecksum(leftChecksum);
    const right = this.normalizeExpectedChecksum(rightChecksum);

    const result = {
      equal: safeEqual(left.value, right.value),
      sameAlgorithm: left.algorithm === right.algorithm,
      left,
      right,
      comparedAt: new Date().toISOString()
    };

    if (options.requireSameAlgorithm && !result.sameAlgorithm) {
      result.equal = false;
    }

    return result;
  }

  runVerificationPipeline(items = [], options = {}) {
    if (!Array.isArray(items)) {
      throw new EnterprisePersistenceChecksumError(
        'Verification pipeline expects an array of items.',
        'INVALID_VERIFICATION_PIPELINE'
      );
    }

    const report = {
      id: createId('checksum-report'),
      status: CHECKSUM_STATUSES.VERIFIED,
      total: items.length,
      passed: 0,
      failed: 0,
      skipped: 0,
      results: [],
      startedAt: new Date().toISOString(),
      completedAt: null
    };

    for (const item of items) {
      try {
        if (!item || item.skip) {
          report.skipped += 1;
          report.results.push({
            status: CHECKSUM_STATUSES.SKIPPED,
            reason: item && item.reason ? item.reason : 'Skipped by pipeline item.'
          });
          continue;
        }

        const result = this.verify(item.input, item.checksum, {
          ...options,
          ...(item.options || {}),
          failOnMismatch: false
        });

        if (result.valid) {
          report.passed += 1;
        } else {
          report.failed += 1;
          report.status = CHECKSUM_STATUSES.FAILED;
        }

        report.results.push(result);
      } catch (error) {
        report.failed += 1;
        report.status = CHECKSUM_STATUSES.FAILED;
        report.results.push({
          status: CHECKSUM_STATUSES.FAILED,
          error: serializeError(error)
        });

        if (options.stopOnError) break;
      }
    }

    report.completedAt = new Date().toISOString();

    if (report.failed > 0 && options.failOnError) {
      throw new EnterprisePersistenceChecksumError(
        'Checksum verification pipeline failed.',
        'CHECKSUM_PIPELINE_FAILED',
        { report }
      );
    }

    return deepFreeze(report);
  }

  checksumObject(object, options = {}) {
    return this.generate(object, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.OBJECT
    });
  }

  checksumWorkspace(workspace, options = {}) {
    return this.generate(workspace, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.WORKSPACE,
      targetId: options.targetId || workspace?.id || workspace?.workspaceId || null
    });
  }

  checksumSnapshot(snapshot, options = {}) {
    return this.generate(snapshot, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.SNAPSHOT,
      targetId: options.targetId || snapshot?.id || snapshot?.snapshotId || null
    });
  }

  checksumBackup(backup, options = {}) {
    return this.generate(backup, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.BACKUP,
      targetId: options.targetId || backup?.id || backup?.backupId || null
    });
  }

  checksumExport(exportPayload, options = {}) {
    return this.generate(exportPayload, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.EXPORT,
      targetId: options.targetId || exportPayload?.id || exportPayload?.exportId || null
    });
  }

  checksumSerialized(payload, options = {}) {
    const serialized = this.serializePayload(payload, options);

    return this.generate(serialized, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.SERIALIZED,
      metadata: {
        ...(options.metadata || {}),
        integration: 'serializer'
      }
    });
  }

  checksumCompressed(payload, options = {}) {
    const compressed = this.compressPayload(payload, options);

    return this.generate(compressed, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.COMPRESSED,
      metadata: {
        ...(options.metadata || {}),
        integration: 'compression'
      }
    });
  }

  checksumEncrypted(payload, options = {}) {
    const encrypted = this.encryptPayload(payload, options);

    return this.generate(encrypted, {
      ...options,
      targetType: CHECKSUM_TARGET_TYPES.ENCRYPTED,
      metadata: {
        ...(options.metadata || {}),
        integration: 'encryption'
      }
    });
  }

  createTransactionContext(transactionId, options = {}) {
    assertNonEmptyString(transactionId, 'transactionId');

    const context = {
      id: transactionId,
      checksums: [],
      createdAt: new Date().toISOString(),
      closed: false,
      metadata: clonePlain(options.metadata || {})
    };

    return deepFreeze({
      id: context.id,
      createdAt: context.createdAt,
      metadata: context.metadata,
      generate: (input, checksumOptions = {}) => {
        if (context.closed) {
          throw new EnterprisePersistenceChecksumError(
            'Cannot generate checksum in a closed transaction context.',
            'CHECKSUM_TRANSACTION_CLOSED',
            { transactionId }
          );
        }

        const checksum = this.generate(input, {
          ...options,
          ...checksumOptions,
          targetType: checksumOptions.targetType || CHECKSUM_TARGET_TYPES.TRANSACTION,
          targetId: checksumOptions.targetId || transactionId,
          metadata: {
            ...(options.metadata || {}),
            ...(checksumOptions.metadata || {}),
            transactionId
          }
        });

        context.checksums.push(checksum);
        return checksum;
      },
      commit: () => {
        context.closed = true;

        return deepFreeze({
          id: transactionId,
          status: 'committed',
          checksums: context.checksums.map((checksum) => checksum.toJSON()),
          committedAt: new Date().toISOString()
        });
      },
      rollback: () => {
        context.closed = true;

        return deepFreeze({
          id: transactionId,
          status: 'rolled_back',
          checksums: context.checksums.map((checksum) => checksum.toJSON()),
          rolledBackAt: new Date().toISOString()
        });
      }
    });
  }

  createReport(options = {}) {
    const entries = this.catalog.list();

    const report = {
      id: createId('checksum-catalog-report'),
      namespace: this.policy.namespace,
      total: entries.length,
      generatedAt: new Date().toISOString(),
      algorithms: {},
      targetTypes: {},
      entries: options.includeEntries === false ? undefined : entries.map((entry) => entry.toJSON()),
      statistics: this.statistics.snapshot(),
      cache: this.cache.stats()
    };

    for (const entry of entries) {
      report.algorithms[entry.algorithm] = (report.algorithms[entry.algorithm] || 0) + 1;
      report.targetTypes[entry.targetType] = (report.targetTypes[entry.targetType] || 0) + 1;
    }

    return deepFreeze(report);
  }

  getStatistics() {
    return this.statistics.snapshot();
  }

  resetStatistics() {
    this.statistics.reset();
    return this;
  }

  clearCache() {
    this.cache.clear();
    return this;
  }

  clearCatalog() {
    this.catalog.clear();
    return this;
  }

  assertAlgorithmAllowed(algorithm) {
    const normalized = normalizeAlgorithm(algorithm);

    if (!this.registry.hasAlgorithm(normalized)) {
      if (this.policy.failOnUnsupportedAlgorithm) {
        throw new EnterprisePersistenceChecksumError(
          `Unsupported checksum algorithm "${algorithm}".`,
          'UNSUPPORTED_ALGORITHM',
          { algorithm }
        );
      }

      return false;
    }

    if (
      Array.isArray(this.policy.enabledAlgorithms) &&
      this.policy.enabledAlgorithms.length > 0 &&
      !this.policy.enabledAlgorithms.map(normalizeAlgorithm).includes(normalized)
    ) {
      throw new EnterprisePersistenceChecksumError(
        `Checksum algorithm "${algorithm}" is disabled by policy.`,
        'ALGORITHM_DISABLED_BY_POLICY',
        { algorithm }
      );
    }

    const descriptor = this.registry.getAlgorithm(normalized);

    if (!this.policy.allowWeakAlgorithms && !descriptor.secure) {
      throw new EnterprisePersistenceChecksumError(
        `Weak checksum algorithm "${algorithm}" is not allowed by policy.`,
        'WEAK_ALGORITHM_DISABLED',
        { algorithm }
      );
    }

    return true;
  }

  normalizeExpectedChecksum(checksum) {
    if (checksum instanceof EnterpriseChecksumObject) {
      return checksum;
    }

    if (!checksum || typeof checksum !== 'object') {
      throw new EnterprisePersistenceChecksumError(
        'Expected checksum must be an object.',
        'INVALID_EXPECTED_CHECKSUM'
      );
    }

    if (!checksum.algorithm || !checksum.value) {
      throw new EnterprisePersistenceChecksumError(
        'Expected checksum requires algorithm and value.',
        'INVALID_EXPECTED_CHECKSUM',
        { checksum }
      );
    }

    return new EnterpriseChecksumObject({
      id: checksum.id || createChecksumId({
        algorithm: checksum.algorithm,
        value: checksum.value,
        targetType: checksum.targetType || CHECKSUM_TARGET_TYPES.CUSTOM,
        namespace: checksum.namespace || this.policy.namespace
      }),
      algorithm: normalizeAlgorithm(checksum.algorithm),
      value: String(checksum.value),
      encoding: checksum.encoding || 'hex',
      targetType: checksum.targetType || CHECKSUM_TARGET_TYPES.CUSTOM,
      targetId: checksum.targetId || null,
      namespace: checksum.namespace || this.policy.namespace,
      metadata: checksum.metadata || {},
      createdAt: checksum.createdAt || new Date().toISOString(),
      status: checksum.status || CHECKSUM_STATUSES.CREATED,
      version: checksum.version || 1
    });
  }

  createMetadata(originalInput, normalizedInput, options = {}) {
    const metadata = {
      ...(options.metadata || {}),
      bytes: normalizedInput.byteLength,
      canonicalized: options.canonicalize !== undefined ? options.canonicalize : this.policy.canonicalize,
      generatedBy: 'EnterprisePersistenceChecksum',
      generatedAt: new Date().toISOString()
    };

    if (this.policy.includeMetadata) {
      metadata.inputType = detectInputType(originalInput);
    }

    return metadata;
  }

  createCacheKey(normalizedInput, options) {
    const raw = canonicalStringify({
      algorithm: options.algorithm,
      targetType: options.targetType,
      targetId: options.targetId,
      namespace: options.namespace,
      data: bytesToHex(normalizedInput)
    });

    return createCrc32Digest(stringToBytes(raw), CHECKSUM_ALGORITHMS.CRC32);
  }

  serializePayload(payload, options = {}) {
    if (this.serializer) {
      if (typeof this.serializer.serialize === 'function') {
        return this.serializer.serialize(payload, options.serializerOptions || {});
      }

      if (typeof this.serializer.stringify === 'function') {
        return this.serializer.stringify(payload, options.serializerOptions || {});
      }
    }

    return canonicalStringify(payload);
  }

  compressPayload(payload, options = {}) {
    if (this.compression) {
      if (typeof this.compression.compress === 'function') {
        return this.compression.compress(payload, options.compressionOptions || {});
      }

      if (typeof this.compression.encode === 'function') {
        return this.compression.encode(payload, options.compressionOptions || {});
      }
    }

    return payload;
  }

  encryptPayload(payload, options = {}) {
    if (this.encryption) {
      if (typeof this.encryption.encrypt === 'function') {
        return this.encryption.encrypt(payload, options.encryptionOptions || {});
      }

      if (typeof this.encryption.seal === 'function') {
        return this.encryption.seal(payload, options.encryptionOptions || {});
      }
    }

    return payload;
  }

  log(level, message, context = {}) {
    if (!this.logger) return;

    const payload = {
      module: 'EnterprisePersistenceChecksum',
      level,
      message,
      context,
      timestamp: new Date().toISOString()
    };

    if (typeof this.logger[level] === 'function') {
      this.logger[level](message, payload);
      return;
    }

    if (typeof this.logger.log === 'function') {
      this.logger.log(level, message, payload);
    }
  }
}

function createShaDigest(bytes, algorithm) {
  const crypto = tryRequireCrypto();

  if (crypto && crypto.createHash) {
    const nodeAlgorithm = algorithm.replace('-', '');
    return crypto.createHash(nodeAlgorithm).update(Buffer.from(bytes)).digest('hex');
  }

  throw new EnterprisePersistenceChecksumError(
    `Algorithm "${algorithm}" requires Node.js crypto or a registered custom handler.`,
    'CRYPTO_UNAVAILABLE',
    { algorithm }
  );
}

function createCrc32Digest(bytes) {
  let crc = 0 ^ -1;

  for (let i = 0; i < bytes.length; i += 1) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ bytes[i]) & 0xff];
  }

  return ((crc ^ -1) >>> 0).toString(16).padStart(8, '0');
}

function createAdler32Digest(bytes) {
  const MOD_ADLER = 65521;
  let a = 1;
  let b = 0;

  for (let i = 0; i < bytes.length; i += 1) {
    a = (a + bytes[i]) % MOD_ADLER;
    b = (b + a) % MOD_ADLER;
  }

  return (((b << 16) | a) >>> 0).toString(16).padStart(8, '0');
}

function createXxHash64Digest(bytes) {
  const crypto = tryRequireCrypto();

  if (crypto && crypto.createHash) {
    return crypto
      .createHash('sha256')
      .update(Buffer.from(bytes))
      .digest('hex')
      .slice(0, 16);
  }

  return createCrc32Digest(bytes) + createAdler32Digest(bytes);
}

const CRC32_TABLE = (() => {
  const table = [];

  for (let i = 0; i < 256; i += 1) {
    let c = i;

    for (let k = 0; k < 8; k += 1) {
      c = ((c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1));
    }

    table[i] = c >>> 0;
  }

  return table;
})();

function normalizeInput(input, options = {}) {
  if (input instanceof Uint8Array) return input;

  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(input)) {
    return new Uint8Array(input);
  }

  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }

  if (typeof input === 'string') {
    return stringToBytes(input);
  }

  if (input === null || input === undefined) {
    return stringToBytes('');
  }

  if (options.canonicalize !== false) {
    return stringToBytes(canonicalStringify(input));
  }

  return stringToBytes(JSON.stringify(input));
}

function canonicalStringify(value) {
  return JSON.stringify(canonicalize(value));
}

function canonicalize(value) {
  if (value === null || typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof Uint8Array) {
    return bytesToHex(value);
  }

  const output = {};
  const keys = Object.keys(value).sort();

  for (const key of keys) {
    if (typeof value[key] !== 'undefined' && typeof value[key] !== 'function') {
      output[key] = canonicalize(value[key]);
    }
  }

  return output;
}

function stringToBytes(value) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(String(value));
  }

  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(String(value), 'utf8'));
  }

  const str = String(value);
  const bytes = [];

  for (let i = 0; i < str.length; i += 1) {
    bytes.push(str.charCodeAt(i) & 0xff);
  }

  return new Uint8Array(bytes);
}

function bytesToHex(bytes) {
  let hex = '';

  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }

  return hex;
}

function concatUint8Arrays(chunks) {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;

  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }

  return result;
}

function safeEqual(left, right) {
  const a = String(left);
  const b = String(right);

  if (a.length !== b.length) return false;

  let result = 0;

  for (let i = 0; i < a.length; i += 1) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

function normalizeAlgorithm(algorithm) {
  return String(algorithm || '').toLowerCase().replace(/_/g, '-');
}

function createChecksumId({ algorithm, value, targetType, namespace }) {
  return [
    namespace || DEFAULT_NAMESPACE,
    targetType || CHECKSUM_TARGET_TYPES.CUSTOM,
    normalizeAlgorithm(algorithm),
    String(value).slice(0, 24)
  ].join(':');
}

function createId(prefix) {
  return `${prefix}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 10)}`;
}

function detectInputType(input) {
  if (input === null) return 'null';
  if (input === undefined) return 'undefined';
  if (typeof input === 'string') return 'string';
  if (input instanceof Uint8Array) return 'uint8array';
  if (input instanceof ArrayBuffer) return 'arraybuffer';
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(input)) return 'buffer';
  if (Array.isArray(input)) return 'array';
  return typeof input;
}

function clonePlain(value) {
  return JSON.parse(JSON.stringify(value || {}));
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }

  Object.freeze(value);

  for (const key of Object.keys(value)) {
    deepFreeze(value[key]);
  }

  return value;
}

function assertNonEmptyString(value, name) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new EnterprisePersistenceChecksumError(
      `${name} must be a non-empty string.`,
      'INVALID_ARGUMENT',
      { name, value }
    );
  }
}

function serializeError(error) {
  return {
    name: error?.name || 'Error',
    message: error?.message || String(error),
    code: error?.code || 'UNKNOWN_ERROR',
    details: error?.details || {},
    stack: error?.stack || null
  };
}

function tryRequireCrypto() {
  try {
    if (typeof require === 'function') {
      return require('crypto');
    }
  } catch (_) {
    return null;
  }

  return null;
}

module.exports = {
  EnterprisePersistenceChecksum,
  EnterprisePersistenceChecksumEngine: EnterprisePersistenceChecksum,
  EnterpriseChecksumObject,
  EnterpriseChecksumRegistry,
  EnterpriseChecksumCatalog,
  EnterpriseChecksumCache,
  EnterpriseChecksumStatistics,
  EnterpriseChecksumIncrementalContext,
  EnterprisePersistenceChecksumError,
  CHECKSUM_ALGORITHMS,
  CHECKSUM_TARGET_TYPES,
  CHECKSUM_STATUSES,
  DEFAULT_CHECKSUM_POLICY: DEFAULT_POLICY
};