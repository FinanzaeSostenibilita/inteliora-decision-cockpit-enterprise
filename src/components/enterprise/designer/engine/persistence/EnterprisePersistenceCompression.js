/* eslint-disable no-console */

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceCompression
 *
 * Enterprise-grade compression layer for persistence payloads, workspaces,
 * backups, snapshots, exports and serializer outputs.
 *
 * Design goals:
 * - deterministic compression
 * - adaptive compression profiles
 * - streaming and chunk-based compression
 * - immutable compressed objects
 * - transaction-safe execution
 * - metadata, validation, integrity and statistics
 * - conservative integration with existing Persistence modules
 */

const DEFAULT_NAMESPACE = 'inteliora.persistence.compression';
const DEFAULT_VERSION = '2.0.0';

const CompressionAlgorithm = Object.freeze({
  NONE: 'none',
  JSON_PACK: 'json-pack',
  RLE: 'rle',
  LZ_STRING: 'lz-string',
  DEFLATE_LIKE: 'deflate-like',
  ADAPTIVE: 'adaptive'
});

const CompressionProfile = Object.freeze({
  NONE: 'none',
  FAST: 'fast',
  BALANCED: 'balanced',
  MAX: 'max',
  BACKUP: 'backup',
  SNAPSHOT: 'snapshot',
  EXPORT: 'export',
  WORKSPACE: 'workspace',
  STREAMING: 'streaming'
});

const CompressionStatus = Object.freeze({
  CREATED: 'created',
  COMPRESSED: 'compressed',
  DECOMPRESSED: 'decompressed',
  VALIDATED: 'validated',
  FAILED: 'failed',
  SKIPPED: 'skipped'
});

class EnterprisePersistenceCompressionError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterprisePersistenceCompressionError';
    this.details = Object.freeze({ ...details });
    this.timestamp = new Date().toISOString();
  }
}

class EnterpriseCompressionRegistry {
  constructor(logger = null) {
    this.logger = logger;
    this.algorithms = new Map();
    this.profiles = new Map();
    this._registerDefaults();
  }

  registerAlgorithm(name, definition) {
    if (!name || typeof name !== 'string') {
      throw new EnterprisePersistenceCompressionError('Invalid compression algorithm name.');
    }

    if (!definition || typeof definition.compress !== 'function' || typeof definition.decompress !== 'function') {
      throw new EnterprisePersistenceCompressionError(`Invalid compression algorithm definition: ${name}`);
    }

    this.algorithms.set(name, Object.freeze({ name, ...definition }));
    this._log('debug', 'Compression algorithm registered.', { name });
    return this;
  }

  getAlgorithm(name) {
    const algorithm = this.algorithms.get(name);
    if (!algorithm) {
      throw new EnterprisePersistenceCompressionError(`Compression algorithm not registered: ${name}`);
    }
    return algorithm;
  }

  hasAlgorithm(name) {
    return this.algorithms.has(name);
  }

  listAlgorithms() {
    return Array.from(this.algorithms.keys()).sort();
  }

  registerProfile(name, profile) {
    if (!name || typeof name !== 'string') {
      throw new EnterprisePersistenceCompressionError('Invalid compression profile name.');
    }

    const normalized = Object.freeze({
      name,
      algorithm: profile.algorithm || CompressionAlgorithm.ADAPTIVE,
      minSize: Number.isFinite(profile.minSize) ? profile.minSize : 0,
      chunkSize: Number.isFinite(profile.chunkSize) ? profile.chunkSize : 64 * 1024,
      deterministic: profile.deterministic !== false,
      immutable: profile.immutable !== false,
      validate: profile.validate !== false,
      integrity: profile.integrity !== false,
      streaming: profile.streaming === true,
      adaptive: profile.adaptive !== false,
      level: Number.isFinite(profile.level) ? profile.level : 6,
      description: profile.description || ''
    });

    this.profiles.set(name, normalized);
    this._log('debug', 'Compression profile registered.', { name, algorithm: normalized.algorithm });
    return this;
  }

  getProfile(name = CompressionProfile.BALANCED) {
    const profile = this.profiles.get(name);
    if (!profile) {
      throw new EnterprisePersistenceCompressionError(`Compression profile not registered: ${name}`);
    }
    return profile;
  }

  listProfiles() {
    return Array.from(this.profiles.values()).map((profile) => ({ ...profile }));
  }

  _registerDefaults() {
    this.registerAlgorithm(CompressionAlgorithm.NONE, {
      deterministic: true,
      compress: (input) => input,
      decompress: (input) => input
    });

    this.registerAlgorithm(CompressionAlgorithm.JSON_PACK, {
      deterministic: true,
      compress: EnterprisePersistenceCompressionUtils.jsonPack,
      decompress: EnterprisePersistenceCompressionUtils.jsonUnpack
    });

    this.registerAlgorithm(CompressionAlgorithm.RLE, {
      deterministic: true,
      compress: EnterprisePersistenceCompressionUtils.rleCompress,
      decompress: EnterprisePersistenceCompressionUtils.rleDecompress
    });

    this.registerAlgorithm(CompressionAlgorithm.LZ_STRING, {
      deterministic: true,
      compress: EnterprisePersistenceCompressionUtils.lzStringCompress,
      decompress: EnterprisePersistenceCompressionUtils.lzStringDecompress
    });

    this.registerAlgorithm(CompressionAlgorithm.DEFLATE_LIKE, {
      deterministic: true,
      compress: EnterprisePersistenceCompressionUtils.dictionaryCompress,
      decompress: EnterprisePersistenceCompressionUtils.dictionaryDecompress
    });

    this.registerProfile(CompressionProfile.NONE, {
      algorithm: CompressionAlgorithm.NONE,
      minSize: 0,
      level: 0,
      adaptive: false,
      description: 'No compression.'
    });

    this.registerProfile(CompressionProfile.FAST, {
      algorithm: CompressionAlgorithm.JSON_PACK,
      minSize: 512,
      chunkSize: 128 * 1024,
      level: 2,
      description: 'Fast deterministic structural compression.'
    });

    this.registerProfile(CompressionProfile.BALANCED, {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      minSize: 512,
      chunkSize: 96 * 1024,
      level: 6,
      description: 'Balanced adaptive deterministic compression.'
    });

    this.registerProfile(CompressionProfile.MAX, {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      minSize: 128,
      chunkSize: 64 * 1024,
      level: 9,
      description: 'Maximum compression profile.'
    });

    this.registerProfile(CompressionProfile.BACKUP, {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      minSize: 256,
      chunkSize: 128 * 1024,
      level: 8,
      description: 'Backup-optimized compression profile.'
    });

    this.registerProfile(CompressionProfile.SNAPSHOT, {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      minSize: 256,
      chunkSize: 64 * 1024,
      level: 7,
      description: 'Snapshot-optimized compression profile.'
    });

    this.registerProfile(CompressionProfile.EXPORT, {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      minSize: 256,
      chunkSize: 128 * 1024,
      level: 7,
      description: 'Export-optimized compression profile.'
    });

    this.registerProfile(CompressionProfile.WORKSPACE, {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      minSize: 512,
      chunkSize: 96 * 1024,
      level: 6,
      description: 'Workspace persistence compression profile.'
    });

    this.registerProfile(CompressionProfile.STREAMING, {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      minSize: 512,
      chunkSize: 32 * 1024,
      level: 5,
      streaming: true,
      description: 'Streaming/chunk compression profile.'
    });
  }

  _log(level, message, payload = {}) {
    if (this.logger && typeof this.logger[level] === 'function') {
      this.logger[level](message, payload);
    }
  }
}

class EnterpriseCompressionCatalog {
  constructor() {
    this.records = new Map();
  }

  add(record) {
    if (!record || !record.id) {
      throw new EnterprisePersistenceCompressionError('Invalid compression catalog record.');
    }

    this.records.set(record.id, EnterprisePersistenceCompressionUtils.deepFreeze({
      ...record,
      catalogedAt: new Date().toISOString()
    }));

    return this.records.get(record.id);
  }

  get(id) {
    return this.records.get(id) || null;
  }

  has(id) {
    return this.records.has(id);
  }

  remove(id) {
    return this.records.delete(id);
  }

  clear() {
    this.records.clear();
  }

  list(filter = {}) {
    return Array.from(this.records.values())
      .filter((record) => {
        if (filter.profile && record.profile !== filter.profile) return false;
        if (filter.algorithm && record.algorithm !== filter.algorithm) return false;
        if (filter.status && record.status !== filter.status) return false;
        if (filter.kind && record.kind !== filter.kind) return false;
        return true;
      })
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  }

  report() {
    const records = this.list();
    const totalOriginalBytes = records.reduce((sum, item) => sum + (item.originalBytes || 0), 0);
    const totalCompressedBytes = records.reduce((sum, item) => sum + (item.compressedBytes || 0), 0);

    return Object.freeze({
      count: records.length,
      totalOriginalBytes,
      totalCompressedBytes,
      totalSavedBytes: Math.max(0, totalOriginalBytes - totalCompressedBytes),
      averageRatio: totalOriginalBytes > 0 ? totalCompressedBytes / totalOriginalBytes : 1,
      byProfile: EnterprisePersistenceCompressionUtils.groupCount(records, 'profile'),
      byAlgorithm: EnterprisePersistenceCompressionUtils.groupCount(records, 'algorithm'),
      byKind: EnterprisePersistenceCompressionUtils.groupCount(records, 'kind')
    });
  }
}

class EnterpriseCompressionManager {
  constructor(context = {}) {
    this.context = context;
    this.logger = context.logger || console;
    this.registry = context.registry || new EnterpriseCompressionRegistry(this.logger);
    this.catalog = context.catalog || new EnterpriseCompressionCatalog();
    this.transactions = new Map();
  }

  compress(payload, options = {}) {
    const startedAt = Date.now();
    const profile = this.registry.getProfile(options.profile || CompressionProfile.BALANCED);
    const kind = options.kind || 'generic';
    const transactionId = options.transactionId || EnterprisePersistenceCompressionUtils.createId('cmp_tx');

    this._beginTransaction(transactionId, { operation: 'compress', kind, profile: profile.name });

    try {
      const normalized = this._normalizeInput(payload, options);
      const source = normalized.source;
      const originalBytes = EnterprisePersistenceCompressionUtils.byteSize(source);

      if (originalBytes < profile.minSize || profile.algorithm === CompressionAlgorithm.NONE) {
        const skipped = this._buildCompressedObject({
          source,
          compressed: source,
          algorithm: CompressionAlgorithm.NONE,
          profile,
          kind,
          originalBytes,
          compressedBytes: originalBytes,
          startedAt,
          status: CompressionStatus.SKIPPED,
          options,
          chunks: null
        });

        this.catalog.add(this._toCatalogRecord(skipped));
        this._commitTransaction(transactionId, skipped.metadata.id);
        return skipped;
      }

      const result = profile.streaming || options.streaming === true
        ? this._compressStreaming(source, profile, options)
        : this._compressSingle(source, profile, options);

      const compressedObject = this._buildCompressedObject({
        source,
        compressed: result.payload,
        algorithm: result.algorithm,
        profile,
        kind,
        originalBytes,
        compressedBytes: EnterprisePersistenceCompressionUtils.byteSize(result.payload),
        startedAt,
        status: CompressionStatus.COMPRESSED,
        options,
        chunks: result.chunks || null
      });

      if (profile.validate || options.validate === true) {
        this.validateCompressedObject(compressedObject, { strict: true });
      }

      this.catalog.add(this._toCatalogRecord(compressedObject));
      this._commitTransaction(transactionId, compressedObject.metadata.id);
      this._log('info', 'Compression completed.', compressedObject.metadata);

      return compressedObject;
    } catch (error) {
      this._rollbackTransaction(transactionId, error);
      throw error instanceof EnterprisePersistenceCompressionError
        ? error
        : new EnterprisePersistenceCompressionError('Compression failed.', { cause: error.message });
    }
  }

  decompress(compressedObject, options = {}) {
    const startedAt = Date.now();

    try {
      this.validateCompressedObject(compressedObject, { strict: true, allowDecompressed: true });

      const metadata = compressedObject.metadata;
      let output;

      if (compressedObject.chunks && Array.isArray(compressedObject.chunks.items)) {
        output = this._decompressStreaming(compressedObject);
      } else {
        const algorithm = this.registry.getAlgorithm(metadata.algorithm);
        output = algorithm.decompress(compressedObject.payload, metadata);
      }

      const integrity = EnterprisePersistenceCompressionUtils.hash(output);
      if (metadata.integrity && metadata.integrity.sourceHash !== integrity) {
        throw new EnterprisePersistenceCompressionError('Compressed payload integrity mismatch.', {
          expected: metadata.integrity.sourceHash,
          actual: integrity,
          id: metadata.id
        });
      }

      const result = EnterprisePersistenceCompressionUtils.deepFreeze({
        namespace: DEFAULT_NAMESPACE,
        version: DEFAULT_VERSION,
        status: CompressionStatus.DECOMPRESSED,
        metadata: {
          id: EnterprisePersistenceCompressionUtils.createId('dec'),
          sourceCompressionId: metadata.id,
          algorithm: metadata.algorithm,
          profile: metadata.profile,
          originalBytes: EnterprisePersistenceCompressionUtils.byteSize(output),
          elapsedMs: Date.now() - startedAt,
          createdAt: new Date().toISOString()
        },
        payload: options.parse === true ? EnterprisePersistenceCompressionUtils.safeJsonParse(output) : output
      });

      this._log('info', 'Decompression completed.', result.metadata);
      return result;
    } catch (error) {
      throw error instanceof EnterprisePersistenceCompressionError
        ? error
        : new EnterprisePersistenceCompressionError('Decompression failed.', { cause: error.message });
    }
  }

  compressWorkspace(workspace, options = {}) {
    return this.compress(workspace, {
      ...options,
      kind: 'workspace',
      profile: options.profile || CompressionProfile.WORKSPACE,
      serialize: options.serialize !== false
    });
  }

  compressBackup(backup, options = {}) {
    return this.compress(backup, {
      ...options,
      kind: 'backup',
      profile: options.profile || CompressionProfile.BACKUP,
      serialize: options.serialize !== false
    });
  }

  compressSnapshot(snapshot, options = {}) {
    return this.compress(snapshot, {
      ...options,
      kind: 'snapshot',
      profile: options.profile || CompressionProfile.SNAPSHOT,
      serialize: options.serialize !== false
    });
  }

  compressExport(exportPayload, options = {}) {
    return this.compress(exportPayload, {
      ...options,
      kind: 'export',
      profile: options.profile || CompressionProfile.EXPORT,
      serialize: options.serialize !== false
    });
  }

  compressChunks(payload, options = {}) {
    return this.compress(payload, {
      ...options,
      streaming: true,
      profile: options.profile || CompressionProfile.STREAMING
    });
  }

  validateCompressedObject(compressedObject, options = {}) {
    if (!compressedObject || typeof compressedObject !== 'object') {
      throw new EnterprisePersistenceCompressionError('Invalid compressed object.');
    }

    if (compressedObject.namespace !== DEFAULT_NAMESPACE) {
      throw new EnterprisePersistenceCompressionError('Invalid compressed object namespace.');
    }

    if (!compressedObject.metadata || !compressedObject.metadata.id) {
      throw new EnterprisePersistenceCompressionError('Missing compression metadata.');
    }

    const metadata = compressedObject.metadata;

    if (!this.registry.hasAlgorithm(metadata.algorithm)) {
      throw new EnterprisePersistenceCompressionError(`Unknown compression algorithm: ${metadata.algorithm}`);
    }

    if (typeof compressedObject.payload !== 'string') {
      throw new EnterprisePersistenceCompressionError('Compressed payload must be a string.');
    }

    const payloadHash = EnterprisePersistenceCompressionUtils.hash(compressedObject.payload);
    if (metadata.integrity && metadata.integrity.payloadHash !== payloadHash) {
      throw new EnterprisePersistenceCompressionError('Compressed payload hash mismatch.', {
        expected: metadata.integrity.payloadHash,
        actual: payloadHash,
        id: metadata.id
      });
    }

    if (options.strict === true && Number.isFinite(metadata.compressedBytes)) {
      const actualBytes = EnterprisePersistenceCompressionUtils.byteSize(compressedObject.payload);
      if (actualBytes !== metadata.compressedBytes) {
        throw new EnterprisePersistenceCompressionError('Compressed byte size mismatch.', {
          expected: metadata.compressedBytes,
          actual: actualBytes,
          id: metadata.id
        });
      }
    }

    return Object.freeze({
      valid: true,
      id: metadata.id,
      algorithm: metadata.algorithm,
      profile: metadata.profile,
      status: CompressionStatus.VALIDATED
    });
  }

  getStatistics() {
    return this.catalog.report();
  }

  createReport(options = {}) {
    const records = this.catalog.list(options.filter || {});
    const catalogReport = this.catalog.report();

    return EnterprisePersistenceCompressionUtils.deepFreeze({
      namespace: DEFAULT_NAMESPACE,
      version: DEFAULT_VERSION,
      generatedAt: new Date().toISOString(),
      summary: catalogReport,
      records,
      profiles: this.registry.listProfiles(),
      algorithms: this.registry.listAlgorithms()
    });
  }

  _compressSingle(source, profile, options) {
    const selected = this._selectAlgorithm(source, profile, options);
    const algorithm = this.registry.getAlgorithm(selected);
    const compressed = algorithm.compress(source, {
      profile,
      level: profile.level,
      deterministic: profile.deterministic
    });

    const compressedBytes = EnterprisePersistenceCompressionUtils.byteSize(compressed);
    const sourceBytes = EnterprisePersistenceCompressionUtils.byteSize(source);

    if (compressedBytes >= sourceBytes && options.force !== true) {
      return {
        algorithm: CompressionAlgorithm.NONE,
        payload: source
      };
    }

    return {
      algorithm: selected,
      payload: compressed
    };
  }

  _compressStreaming(source, profile, options) {
    const chunkSize = options.chunkSize || profile.chunkSize;
    const chunks = EnterprisePersistenceCompressionUtils.chunkString(source, chunkSize);

    const compressedChunks = chunks.map((chunk, index) => {
      const single = this._compressSingle(chunk, profile, { ...options, force: false });
      return Object.freeze({
        index,
        algorithm: single.algorithm,
        originalBytes: EnterprisePersistenceCompressionUtils.byteSize(chunk),
        compressedBytes: EnterprisePersistenceCompressionUtils.byteSize(single.payload),
        hash: EnterprisePersistenceCompressionUtils.hash(chunk),
        payloadHash: EnterprisePersistenceCompressionUtils.hash(single.payload),
        payload: single.payload
      });
    });

    const envelope = JSON.stringify({
      type: 'inteliora.compressed.chunks',
      count: compressedChunks.length,
      items: compressedChunks
    });

    return {
      algorithm: CompressionAlgorithm.ADAPTIVE,
      payload: envelope,
      chunks: {
        count: compressedChunks.length,
        size: chunkSize,
        items: compressedChunks.map((chunk) => ({
          index: chunk.index,
          algorithm: chunk.algorithm,
          originalBytes: chunk.originalBytes,
          compressedBytes: chunk.compressedBytes,
          hash: chunk.hash,
          payloadHash: chunk.payloadHash
        }))
      }
    };
  }

  _decompressStreaming(compressedObject) {
    const parsed = EnterprisePersistenceCompressionUtils.safeJsonParse(compressedObject.payload);

    if (!parsed || parsed.type !== 'inteliora.compressed.chunks' || !Array.isArray(parsed.items)) {
      throw new EnterprisePersistenceCompressionError('Invalid compressed chunk envelope.');
    }

    return parsed.items
      .sort((a, b) => a.index - b.index)
      .map((chunk) => {
        const algorithm = this.registry.getAlgorithm(chunk.algorithm);
        const decompressed = algorithm.decompress(chunk.payload);

        const hash = EnterprisePersistenceCompressionUtils.hash(decompressed);
        if (hash !== chunk.hash) {
          throw new EnterprisePersistenceCompressionError('Compressed chunk integrity mismatch.', {
            index: chunk.index,
            expected: chunk.hash,
            actual: hash
          });
        }

        return decompressed;
      })
      .join('');
  }

  _selectAlgorithm(source, profile, options) {
    if (options.algorithm && options.algorithm !== CompressionAlgorithm.ADAPTIVE) {
      return options.algorithm;
    }

    if (profile.algorithm && profile.algorithm !== CompressionAlgorithm.ADAPTIVE) {
      return profile.algorithm;
    }

    const candidates = [
      CompressionAlgorithm.JSON_PACK,
      CompressionAlgorithm.RLE,
      CompressionAlgorithm.LZ_STRING,
      CompressionAlgorithm.DEFLATE_LIKE
    ];

    let best = {
      algorithm: CompressionAlgorithm.NONE,
      payload: source,
      bytes: EnterprisePersistenceCompressionUtils.byteSize(source)
    };

    for (const candidate of candidates) {
      const algorithm = this.registry.getAlgorithm(candidate);
      const payload = algorithm.compress(source, { profile });
      const bytes = EnterprisePersistenceCompressionUtils.byteSize(payload);

      if (bytes < best.bytes) {
        best = { algorithm: candidate, payload, bytes };
      }
    }

    return best.algorithm;
  }

  _normalizeInput(payload, options = {}) {
    if (typeof payload === 'string') {
      return { source: payload };
    }

    if (options.serialize === false) {
      return { source: String(payload ?? '') };
    }

    const serializer = this.context.serializer;

    if (serializer && typeof serializer.serialize === 'function') {
      const serialized = serializer.serialize(payload, {
        deterministic: true,
        immutable: true,
        compression: false
      });

      return {
        source: typeof serialized === 'string'
          ? serialized
          : EnterprisePersistenceCompressionUtils.stableStringify(serialized)
      };
    }

    return { source: EnterprisePersistenceCompressionUtils.stableStringify(payload) };
  }

  _buildCompressedObject({
    source,
    compressed,
    algorithm,
    profile,
    kind,
    originalBytes,
    compressedBytes,
    startedAt,
    status,
    options,
    chunks
  }) {
    const id = EnterprisePersistenceCompressionUtils.createId('cmp');
    const sourceHash = EnterprisePersistenceCompressionUtils.hash(source);
    const payloadHash = EnterprisePersistenceCompressionUtils.hash(compressed);

    const metadata = {
      id,
      namespace: DEFAULT_NAMESPACE,
      version: DEFAULT_VERSION,
      status,
      kind,
      profile: profile.name,
      algorithm,
      deterministic: profile.deterministic,
      immutable: profile.immutable,
      originalBytes,
      compressedBytes,
      savedBytes: Math.max(0, originalBytes - compressedBytes),
      ratio: originalBytes > 0 ? compressedBytes / originalBytes : 1,
      integrity: {
        sourceHash,
        payloadHash,
        checksum: EnterprisePersistenceCompressionUtils.checksum(`${sourceHash}:${payloadHash}:${originalBytes}:${compressedBytes}`)
      },
      chunked: Boolean(chunks),
      createdAt: new Date().toISOString(),
      elapsedMs: Date.now() - startedAt,
      tags: Array.isArray(options.tags) ? [...options.tags].sort() : []
    };

    return EnterprisePersistenceCompressionUtils.deepFreeze({
      namespace: DEFAULT_NAMESPACE,
      version: DEFAULT_VERSION,
      status,
      metadata,
      payload: compressed,
      chunks
    });
  }

  _toCatalogRecord(compressedObject) {
    return {
      id: compressedObject.metadata.id,
      status: compressedObject.status,
      kind: compressedObject.metadata.kind,
      profile: compressedObject.metadata.profile,
      algorithm: compressedObject.metadata.algorithm,
      originalBytes: compressedObject.metadata.originalBytes,
      compressedBytes: compressedObject.metadata.compressedBytes,
      savedBytes: compressedObject.metadata.savedBytes,
      ratio: compressedObject.metadata.ratio,
      chunked: compressedObject.metadata.chunked,
      createdAt: compressedObject.metadata.createdAt
    };
  }

  _beginTransaction(transactionId, metadata) {
    this.transactions.set(transactionId, Object.freeze({
      id: transactionId,
      status: 'active',
      metadata,
      startedAt: new Date().toISOString()
    }));

    this._log('debug', 'Compression transaction started.', { transactionId, ...metadata });
  }

  _commitTransaction(transactionId, compressionId) {
    this.transactions.set(transactionId, Object.freeze({
      ...(this.transactions.get(transactionId) || {}),
      status: 'committed',
      compressionId,
      committedAt: new Date().toISOString()
    }));

    this._log('debug', 'Compression transaction committed.', { transactionId, compressionId });
  }

  _rollbackTransaction(transactionId, error) {
    this.transactions.set(transactionId, Object.freeze({
      ...(this.transactions.get(transactionId) || {}),
      status: 'rolled_back',
      error: error.message,
      rolledBackAt: new Date().toISOString()
    }));

    this._log('error', 'Compression transaction rolled back.', { transactionId, error: error.message });
  }

  _log(level, message, payload = {}) {
    if (this.logger && typeof this.logger[level] === 'function') {
      this.logger[level](message, payload);
    }
  }
}

class EnterprisePersistenceCompression {
  constructor(options = {}) {
    this.namespace = DEFAULT_NAMESPACE;
    this.version = DEFAULT_VERSION;
    this.engine = options.engine || null;
    this.adapter = options.adapter || null;
    this.store = options.store || null;
    this.serializer = options.serializer || null;
    this.validator = options.validator || null;
    this.recovery = options.recovery || null;
    this.versionManager = options.versionManager || null;
    this.migration = options.migration || null;
    this.backup = options.backup || null;
    this.logger = options.logger || console;

    this.registry = options.registry || new EnterpriseCompressionRegistry(this.logger);
    this.catalog = options.catalog || new EnterpriseCompressionCatalog();

    this.manager = new EnterpriseCompressionManager({
      logger: this.logger,
      registry: this.registry,
      catalog: this.catalog,
      serializer: this.serializer
    });

    this.initialized = false;
  }

  initialize(context = {}) {
    this.engine = context.engine || this.engine;
    this.adapter = context.adapter || this.adapter;
    this.store = context.store || this.store;
    this.serializer = context.serializer || this.serializer;
    this.validator = context.validator || this.validator;
    this.recovery = context.recovery || this.recovery;
    this.versionManager = context.versionManager || this.versionManager;
    this.migration = context.migration || this.migration;
    this.backup = context.backup || this.backup;

    this.manager.context = {
      ...this.manager.context,
      serializer: this.serializer,
      validator: this.validator,
      backup: this.backup
    };

    this.initialized = true;
    this._log('info', 'Enterprise persistence compression initialized.', {
      namespace: this.namespace,
      version: this.version
    });

    return this;
  }

  compress(payload, options = {}) {
    this._ensureInitialized();
    return this.manager.compress(payload, options);
  }

  decompress(compressedObject, options = {}) {
    this._ensureInitialized();
    return this.manager.decompress(compressedObject, options);
  }

  compressWorkspace(workspace, options = {}) {
    this._ensureInitialized();
    return this.manager.compressWorkspace(workspace, options);
  }

  compressBackup(backupPayload, options = {}) {
    this._ensureInitialized();

    const payload = this._resolveBackupPayload(backupPayload, options);
    return this.manager.compressBackup(payload, options);
  }

  compressSnapshot(snapshot, options = {}) {
    this._ensureInitialized();
    return this.manager.compressSnapshot(snapshot, options);
  }

  compressExport(exportPayload, options = {}) {
    this._ensureInitialized();
    return this.manager.compressExport(exportPayload, options);
  }

  compressSerializerOutput(serializerOutput, options = {}) {
    this._ensureInitialized();
    return this.manager.compress(serializerOutput, {
      ...options,
      kind: 'serializer-output',
      profile: options.profile || CompressionProfile.BALANCED,
      serialize: typeof serializerOutput !== 'string'
    });
  }

  compressChunks(payload, options = {}) {
    this._ensureInitialized();
    return this.manager.compressChunks(payload, options);
  }

  validate(compressedObject, options = {}) {
    this._ensureInitialized();
    return this.manager.validateCompressedObject(compressedObject, options);
  }

  registerAlgorithm(name, definition) {
    this.registry.registerAlgorithm(name, definition);
    return this;
  }

  registerProfile(name, profile) {
    this.registry.registerProfile(name, profile);
    return this;
  }

  getCatalog(filter = {}) {
    return this.catalog.list(filter);
  }

  getStatistics() {
    return this.manager.getStatistics();
  }

  createReport(options = {}) {
    return this.manager.createReport(options);
  }

  createCompressionMetadata(payload, options = {}) {
    const source = typeof payload === 'string'
      ? payload
      : EnterprisePersistenceCompressionUtils.stableStringify(payload);

    return EnterprisePersistenceCompressionUtils.deepFreeze({
      namespace: this.namespace,
      version: this.version,
      id: EnterprisePersistenceCompressionUtils.createId('cmp_meta'),
      kind: options.kind || 'metadata',
      bytes: EnterprisePersistenceCompressionUtils.byteSize(source),
      hash: EnterprisePersistenceCompressionUtils.hash(source),
      checksum: EnterprisePersistenceCompressionUtils.checksum(source),
      createdAt: new Date().toISOString()
    });
  }

  _resolveBackupPayload(backupPayload, options) {
    if (backupPayload !== undefined && backupPayload !== null) {
      return backupPayload;
    }

    if (this.backup && typeof this.backup.createBackup === 'function') {
      return this.backup.createBackup(options.backupOptions || {});
    }

    if (this.backup && typeof this.backup.backup === 'function') {
      return this.backup.backup(options.backupOptions || {});
    }

    throw new EnterprisePersistenceCompressionError('Backup payload missing and backup integration is unavailable.');
  }

  _ensureInitialized() {
    if (!this.initialized) {
      this.initialize();
    }
  }

  _log(level, message, payload = {}) {
    if (this.logger && typeof this.logger[level] === 'function') {
      this.logger[level](message, payload);
    }
  }
}

class EnterprisePersistenceCompressionUtils {
  static stableStringify(value) {
    return JSON.stringify(this.sortValue(value));
  }

  static sortValue(value) {
    if (Array.isArray(value)) {
      return value.map((item) => this.sortValue(item));
    }

    if (value && typeof value === 'object') {
      return Object.keys(value)
        .sort()
        .reduce((acc, key) => {
          const item = value[key];
          if (typeof item !== 'undefined' && typeof item !== 'function') {
            acc[key] = this.sortValue(item);
          }
          return acc;
        }, {});
    }

    return value;
  }

  static safeJsonParse(value) {
    try {
      return JSON.parse(value);
    } catch (_) {
      return value;
    }
  }

  static byteSize(value) {
    const text = String(value ?? '');
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(text).length;
    }

    return unescape(encodeURIComponent(text)).length;
  }

  static hash(value) {
    const text = String(value ?? '');
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;

    for (let i = 0; i < text.length; i += 1) {
      const code = text.charCodeAt(i);
      h1 ^= code;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= code + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }

    return `h${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
  }

  static checksum(value) {
    const text = String(value ?? '');
    let sum = 0;

    for (let i = 0; i < text.length; i += 1) {
      sum = (sum + text.charCodeAt(i) * (i + 1)) >>> 0;
    }

    return `c${sum.toString(16).padStart(8, '0')}`;
  }

  static createId(prefix = 'id') {
    const now = new Date().toISOString().replace(/[-:.TZ]/g, '');
    const entropy = Math.random().toString(36).slice(2, 10);
    return `${prefix}_${now}_${entropy}`;
  }

  static deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
      return value;
    }

    Object.freeze(value);

    Object.getOwnPropertyNames(value).forEach((property) => {
      const child = value[property];
      if (child && typeof child === 'object' && !Object.isFrozen(child)) {
        this.deepFreeze(child);
      }
    });

    return value;
  }

  static groupCount(records, key) {
    return records.reduce((acc, record) => {
      const value = record[key] || 'unknown';
      acc[value] = (acc[value] || 0) + 1;
      return acc;
    }, {});
  }

  static chunkString(value, chunkSize) {
    const source = String(value ?? '');
    const chunks = [];

    for (let i = 0; i < source.length; i += chunkSize) {
      chunks.push(source.slice(i, i + chunkSize));
    }

    return chunks.length ? chunks : [''];
  }

  static jsonPack(input) {
    return String(input ?? '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}[\],:])\s*/g, '$1')
      .trim();
  }

  static jsonUnpack(input) {
    return String(input ?? '');
  }

  static rleCompress(input) {
    const source = String(input ?? '');
    if (!source) return '';

    let output = '';
    let current = source[0];
    let count = 1;

    for (let i = 1; i < source.length; i += 1) {
      if (source[i] === current && count < 65535) {
        count += 1;
      } else {
        output += this._rleToken(current, count);
        current = source[i];
        count = 1;
      }
    }

    output += this._rleToken(current, count);
    return output;
  }

  static rleDecompress(input) {
    const source = String(input ?? '');
    return source.replace(/~(\d+)~([\s\S])/g, (_, count, char) => char.repeat(Number(count)));
  }

  static _rleToken(char, count) {
    if (count >= 4 || char === '~') {
      return `~${count}~${char}`;
    }

    return char.repeat(count);
  }

  static lzStringCompress(input) {
    const source = String(input ?? '');
    if (!source) return '';

    const dictionary = new Map();
    const output = [];
    let phrase = source[0];
    let code = 256;

    for (let i = 1; i < source.length; i += 1) {
      const current = source[i];
      const combo = phrase + current;

      if (dictionary.has(combo)) {
        phrase = combo;
      } else {
        output.push(phrase.length > 1 ? dictionary.get(phrase) : phrase.charCodeAt(0));
        dictionary.set(combo, code);
        code += 1;
        phrase = current;
      }
    }

    output.push(phrase.length > 1 ? dictionary.get(phrase) : phrase.charCodeAt(0));
    return output.join(',');
  }

  static lzStringDecompress(input) {
    const source = String(input ?? '');
    if (!source) return '';

    const codes = source.split(',').filter(Boolean).map(Number);
    if (!codes.length) return '';

    const dictionary = new Map();
    let previous = String.fromCharCode(codes[0]);
    let output = previous;
    let code = 256;

    for (let i = 1; i < codes.length; i += 1) {
      const currentCode = codes[i];
      let entry;

      if (currentCode < 256) {
        entry = String.fromCharCode(currentCode);
      } else if (dictionary.has(currentCode)) {
        entry = dictionary.get(currentCode);
      } else {
        entry = previous + previous[0];
      }

      output += entry;
      dictionary.set(code, previous + entry[0]);
      code += 1;
      previous = entry;
    }

    return output;
  }

  static dictionaryCompress(input) {
    const source = String(input ?? '');
    if (!source) return '';

    const tokens = this._extractFrequentTokens(source);
    let compressed = source;

    tokens.forEach((token, index) => {
      const marker = `§${index}§`;
      compressed = compressed.split(token).join(marker);
    });

    return JSON.stringify({
      t: tokens,
      p: compressed
    });
  }

  static dictionaryDecompress(input) {
    const envelope = this.safeJsonParse(input);

    if (!envelope || !Array.isArray(envelope.t) || typeof envelope.p !== 'string') {
      return String(input ?? '');
    }

    let output = envelope.p;

    envelope.t.forEach((token, index) => {
      const marker = `§${index}§`;
      output = output.split(marker).join(token);
    });

    return output;
  }

  static _extractFrequentTokens(source) {
    const matches = source.match(/[A-Za-z0-9_.:-]{4,}/g) || [];
    const counts = new Map();

    matches.forEach((token) => {
      counts.set(token, (counts.get(token) || 0) + 1);
    });

    return Array.from(counts.entries())
      .filter(([token, count]) => count > 2 && token.length * count > token.length + 8)
      .sort((a, b) => (b[0].length * b[1]) - (a[0].length * a[1]) || a[0].localeCompare(b[0]))
      .slice(0, 128)
      .map(([token]) => token);
  }
}

module.exports = {
  EnterprisePersistenceCompression,
  EnterpriseCompressionManager,
  EnterpriseCompressionRegistry,
  EnterpriseCompressionCatalog,
  EnterprisePersistenceCompressionUtils,
  EnterprisePersistenceCompressionError,
  CompressionAlgorithm,
  CompressionProfile,
  CompressionStatus
};

module.exports.default = EnterprisePersistenceCompression;