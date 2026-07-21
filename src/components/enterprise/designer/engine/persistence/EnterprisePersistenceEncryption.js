/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceEncryption.js
 *
 * Enterprise-grade encryption layer for persistence payloads, backups,
 * snapshots, exports and serialized workspaces.
 */

const ENTERPRISE_ENCRYPTION_VERSION = '2.0.0';

const EncryptionAlgorithms = Object.freeze({
  AES_256_GCM: 'AES-256-GCM',
  RSA_OAEP_256: 'RSA-OAEP-256',
  HYBRID_AES_RSA: 'HYBRID-AES-RSA',
  ENVELOPE_AES_256: 'ENVELOPE-AES-256',
});

const EncryptionModes = Object.freeze({
  RANDOM_IV: 'random-iv',
  DETERMINISTIC: 'deterministic',
  ENVELOPE: 'envelope',
  HYBRID: 'hybrid',
});

const EncryptionScopes = Object.freeze({
  WORKSPACE: 'workspace',
  BACKUP: 'backup',
  SNAPSHOT: 'snapshot',
  EXPORT: 'export',
  SERIALIZED: 'serialized',
  GENERIC: 'generic',
});

class EnterpriseEncryptionError extends Error {
  constructor(message, code = 'ENCRYPTION_ERROR', details = {}) {
    super(message);
    this.name = 'EnterpriseEncryptionError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

class EnterpriseEncryptionUtilities {
  static getCrypto() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto) {
      return globalThis.crypto;
    }

    try {
      return require('crypto').webcrypto;
    } catch (_) {
      throw new EnterpriseEncryptionError(
        'WebCrypto API is not available in this runtime.',
        'CRYPTO_UNAVAILABLE'
      );
    }
  }

  static getSubtle() {
    const cryptoRef = this.getCrypto();
    if (!cryptoRef.subtle) {
      throw new EnterpriseEncryptionError(
        'SubtleCrypto API is not available.',
        'SUBTLE_CRYPTO_UNAVAILABLE'
      );
    }
    return cryptoRef.subtle;
  }

  static randomBytes(length = 12) {
    const bytes = new Uint8Array(length);
    this.getCrypto().getRandomValues(bytes);
    return bytes;
  }

  static textEncoder() {
    return new TextEncoder();
  }

  static textDecoder() {
    return new TextDecoder();
  }

  static utf8ToBytes(value) {
    return this.textEncoder().encode(String(value));
  }

  static bytesToUtf8(bytes) {
    return this.textDecoder().decode(bytes);
  }

  static concatBytes(...arrays) {
    const total = arrays.reduce((sum, item) => sum + item.length, 0);
    const output = new Uint8Array(total);
    let offset = 0;

    for (const array of arrays) {
      output.set(array, offset);
      offset += array.length;
    }

    return output;
  }

  static bytesToBase64(bytes) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes).toString('base64');
    }

    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
  }

  static base64ToBytes(base64) {
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(base64, 'base64'));
    }

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    return bytes;
  }

  static async sha256Bytes(input) {
    const bytes = input instanceof Uint8Array ? input : this.utf8ToBytes(input);
    const digest = await this.getSubtle().digest('SHA-256', bytes);
    return new Uint8Array(digest);
  }

  static async sha256Base64(input) {
    return this.bytesToBase64(await this.sha256Bytes(input));
  }

  static async deriveDeterministicIv({ keyId, keyVersion, scope, aad, plaintext }) {
    const seed = JSON.stringify({
      keyId,
      keyVersion,
      scope,
      aadHash: await this.sha256Base64(JSON.stringify(aad || {})),
      plaintextHash: await this.sha256Base64(plaintext),
    });

    return (await this.sha256Bytes(seed)).slice(0, 12);
  }

  static freezeDeep(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
      return value;
    }

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      this.freezeDeep(value[key]);
    }

    return value;
  }

  static canonicalize(value) {
    if (value === null || typeof value !== 'object') {
      return value;
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.canonicalize(item));
    }

    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = this.canonicalize(value[key]);
        return acc;
      }, {});
  }

  static stableStringify(value) {
    return JSON.stringify(this.canonicalize(value));
  }
}

class EnterpriseEncryptionLogger {
  constructor(logger = null) {
    this.logger = logger;
  }

  emit(level, event, payload = {}) {
    const entry = {
      level,
      event,
      timestamp: new Date().toISOString(),
      component: 'EnterprisePersistenceEncryption',
      ...payload,
    };

    if (this.logger && typeof this.logger[level] === 'function') {
      this.logger[level](entry);
      return;
    }

    if (this.logger && typeof this.logger.log === 'function') {
      this.logger.log(entry);
    }
  }

  info(event, payload) {
    this.emit('info', event, payload);
  }

  warn(event, payload) {
    this.emit('warn', event, payload);
  }

  error(event, payload) {
    this.emit('error', event, payload);
  }
}

class EnterpriseEncryptionStatistics {
  constructor() {
    this.reset();
  }

  reset() {
    this.metrics = {
      encryptions: 0,
      decryptions: 0,
      rotations: 0,
      failures: 0,
      bytesEncrypted: 0,
      bytesDecrypted: 0,
      byScope: {},
      byAlgorithm: {},
      lastOperationAt: null,
    };
  }

  record(type, metadata = {}) {
    if (type === 'encryption') this.metrics.encryptions += 1;
    if (type === 'decryption') this.metrics.decryptions += 1;
    if (type === 'rotation') this.metrics.rotations += 1;
    if (type === 'failure') this.metrics.failures += 1;

    if (metadata.bytesEncrypted) {
      this.metrics.bytesEncrypted += metadata.bytesEncrypted;
    }

    if (metadata.bytesDecrypted) {
      this.metrics.bytesDecrypted += metadata.bytesDecrypted;
    }

    if (metadata.scope) {
      this.metrics.byScope[metadata.scope] = (this.metrics.byScope[metadata.scope] || 0) + 1;
    }

    if (metadata.algorithm) {
      this.metrics.byAlgorithm[metadata.algorithm] =
        (this.metrics.byAlgorithm[metadata.algorithm] || 0) + 1;
    }

    this.metrics.lastOperationAt = new Date().toISOString();
  }

  snapshot() {
    return EnterpriseEncryptionUtilities.freezeDeep(
      JSON.parse(JSON.stringify(this.metrics))
    );
  }

  report() {
    return EnterpriseEncryptionUtilities.freezeDeep({
      version: ENTERPRISE_ENCRYPTION_VERSION,
      generatedAt: new Date().toISOString(),
      summary: this.snapshot(),
    });
  }
}

class EnterpriseKeyManager {
  constructor(options = {}) {
    this.keys = new Map();
    this.activeKeyId = null;
    this.keyVersionCounter = new Map();
    this.logger = options.logger || new EnterpriseEncryptionLogger();
  }

  async createAesKey({
    keyId = `aes-${Date.now()}`,
    extractable = true,
    usages = ['encrypt', 'decrypt'],
    metadata = {},
  } = {}) {
    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const key = await subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      extractable,
      usages
    );

    const version = this.nextVersion(keyId);

    const record = {
      keyId,
      version,
      type: 'AES',
      algorithm: EncryptionAlgorithms.AES_256_GCM,
      key,
      status: 'active',
      createdAt: new Date().toISOString(),
      rotatedAt: null,
      metadata: EnterpriseEncryptionUtilities.freezeDeep({ ...metadata }),
    };

    this.keys.set(this.keyRef(keyId, version), record);
    this.activeKeyId = keyId;

    this.logger.info('encryption.key.created', {
      keyId,
      version,
      algorithm: record.algorithm,
    });

    return record;
  }

  async importAesKey({
    rawKey,
    keyId = `aes-imported-${Date.now()}`,
    version = 1,
    extractable = true,
    usages = ['encrypt', 'decrypt'],
    metadata = {},
  }) {
    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const keyBytes =
      rawKey instanceof Uint8Array
        ? rawKey
        : EnterpriseEncryptionUtilities.base64ToBytes(rawKey);

    if (keyBytes.length !== 32) {
      throw new EnterpriseEncryptionError(
        'AES-256 key must be exactly 32 bytes.',
        'INVALID_AES_KEY_LENGTH'
      );
    }

    const key = await subtle.importKey(
      'raw',
      keyBytes,
      { name: 'AES-GCM', length: 256 },
      extractable,
      usages
    );

    const record = {
      keyId,
      version,
      type: 'AES',
      algorithm: EncryptionAlgorithms.AES_256_GCM,
      key,
      status: 'active',
      createdAt: new Date().toISOString(),
      rotatedAt: null,
      metadata: EnterpriseEncryptionUtilities.freezeDeep({ ...metadata }),
    };

    this.keys.set(this.keyRef(keyId, version), record);
    this.activeKeyId = keyId;
    this.keyVersionCounter.set(keyId, Math.max(this.keyVersionCounter.get(keyId) || 0, version));

    return record;
  }

  async createRsaKeyPair({
    keyId = `rsa-${Date.now()}`,
    extractable = true,
    usages = ['encrypt', 'decrypt'],
    metadata = {},
  } = {}) {
    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const pair = await subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: 4096,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      extractable,
      usages
    );

    const version = this.nextVersion(keyId);

    const record = {
      keyId,
      version,
      type: 'RSA',
      algorithm: EncryptionAlgorithms.RSA_OAEP_256,
      publicKey: pair.publicKey,
      privateKey: pair.privateKey,
      status: 'active',
      createdAt: new Date().toISOString(),
      rotatedAt: null,
      metadata: EnterpriseEncryptionUtilities.freezeDeep({ ...metadata }),
    };

    this.keys.set(this.keyRef(keyId, version), record);
    this.activeKeyId = keyId;

    return record;
  }

  nextVersion(keyId) {
    const next = (this.keyVersionCounter.get(keyId) || 0) + 1;
    this.keyVersionCounter.set(keyId, next);
    return next;
  }

  keyRef(keyId, version) {
    return `${keyId}@v${version}`;
  }

  getKey(keyId = this.activeKeyId, version = null) {
    if (!keyId) {
      throw new EnterpriseEncryptionError('No encryption key is active.', 'NO_ACTIVE_KEY');
    }

    if (version !== null && version !== undefined) {
      const exact = this.keys.get(this.keyRef(keyId, version));
      if (!exact) {
        throw new EnterpriseEncryptionError('Requested key version was not found.', 'KEY_NOT_FOUND', {
          keyId,
          version,
        });
      }
      return exact;
    }

    const matches = [...this.keys.values()]
      .filter((record) => record.keyId === keyId && record.status === 'active')
      .sort((a, b) => b.version - a.version);

    if (!matches.length) {
      throw new EnterpriseEncryptionError('Active key was not found.', 'KEY_NOT_FOUND', {
        keyId,
      });
    }

    return matches[0];
  }

  listKeys() {
    return [...this.keys.values()].map((record) => ({
      keyId: record.keyId,
      version: record.version,
      type: record.type,
      algorithm: record.algorithm,
      status: record.status,
      createdAt: record.createdAt,
      rotatedAt: record.rotatedAt,
      metadata: record.metadata,
    }));
  }

  async rotateAesKey(keyId = this.activeKeyId, metadata = {}) {
    const previous = this.getKey(keyId);
    previous.status = 'retired';
    previous.rotatedAt = new Date().toISOString();

    return this.createAesKey({
      keyId,
      metadata: {
        ...metadata,
        rotatedFromVersion: previous.version,
      },
    });
  }
}

class EnterpriseAesEncryptionProvider {
  constructor(keyManager) {
    this.name = 'EnterpriseAES256GCMProvider';
    this.algorithm = EncryptionAlgorithms.AES_256_GCM;
    this.keyManager = keyManager;
  }

  async encrypt(plaintextBytes, options = {}) {
    const keyRecord = this.keyManager.getKey(options.keyId, options.keyVersion);

    if (keyRecord.type !== 'AES') {
      throw new EnterpriseEncryptionError('Selected key is not an AES key.', 'INVALID_KEY_TYPE');
    }

    const iv =
      options.mode === EncryptionModes.DETERMINISTIC
        ? await EnterpriseEncryptionUtilities.deriveDeterministicIv({
            keyId: keyRecord.keyId,
            keyVersion: keyRecord.version,
            scope: options.scope,
            aad: options.aad,
            plaintext: plaintextBytes,
          })
        : EnterpriseEncryptionUtilities.randomBytes(12);

    const aadBytes = EnterpriseEncryptionUtilities.utf8ToBytes(
      EnterpriseEncryptionUtilities.stableStringify(options.aad || {})
    );

    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const encrypted = new Uint8Array(
      await subtle.encrypt(
        {
          name: 'AES-GCM',
          iv,
          additionalData: aadBytes,
          tagLength: 128,
        },
        keyRecord.key,
        plaintextBytes
      )
    );

    const tagLength = 16;
    const ciphertext = encrypted.slice(0, encrypted.length - tagLength);
    const tag = encrypted.slice(encrypted.length - tagLength);

    return {
      ciphertext,
      iv,
      tag,
      keyId: keyRecord.keyId,
      keyVersion: keyRecord.version,
      algorithm: this.algorithm,
      mode: options.mode || EncryptionModes.RANDOM_IV,
    };
  }

  async decrypt(encryptedObject, options = {}) {
    const keyRecord = this.keyManager.getKey(
      encryptedObject.metadata.keyId,
      encryptedObject.metadata.keyVersion
    );

    const aadBytes = EnterpriseEncryptionUtilities.utf8ToBytes(
      EnterpriseEncryptionUtilities.stableStringify(encryptedObject.metadata.aad || {})
    );

    const encryptedBytes = EnterpriseEncryptionUtilities.concatBytes(
      EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.ciphertext),
      EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.tag)
    );

    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const decrypted = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.iv),
        additionalData: aadBytes,
        tagLength: 128,
      },
      keyRecord.key,
      encryptedBytes
    );

    return new Uint8Array(decrypted);
  }
}

class EnterpriseRsaEncryptionProvider {
  constructor(keyManager) {
    this.name = 'EnterpriseRSAOAEPProvider';
    this.algorithm = EncryptionAlgorithms.RSA_OAEP_256;
    this.keyManager = keyManager;
  }

  async encrypt(plaintextBytes, options = {}) {
    const keyRecord = this.keyManager.getKey(options.keyId, options.keyVersion);

    if (keyRecord.type !== 'RSA') {
      throw new EnterpriseEncryptionError('Selected key is not an RSA key.', 'INVALID_KEY_TYPE');
    }

    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const ciphertext = new Uint8Array(
      await subtle.encrypt(
        { name: 'RSA-OAEP' },
        keyRecord.publicKey,
        plaintextBytes
      )
    );

    return {
      ciphertext,
      keyId: keyRecord.keyId,
      keyVersion: keyRecord.version,
      algorithm: this.algorithm,
      mode: options.mode || EncryptionModes.RANDOM_IV,
    };
  }

  async decrypt(encryptedObject) {
    const keyRecord = this.keyManager.getKey(
      encryptedObject.metadata.keyId,
      encryptedObject.metadata.keyVersion
    );

    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const decrypted = await subtle.decrypt(
      { name: 'RSA-OAEP' },
      keyRecord.privateKey,
      EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.ciphertext)
    );

    return new Uint8Array(decrypted);
  }
}

class EnterpriseHybridEncryptionProvider {
  constructor(keyManager) {
    this.name = 'EnterpriseHybridEncryptionProvider';
    this.algorithm = EncryptionAlgorithms.HYBRID_AES_RSA;
    this.keyManager = keyManager;
  }

  async encrypt(plaintextBytes, options = {}) {
    const rsaKey = this.keyManager.getKey(options.keyId, options.keyVersion);

    if (rsaKey.type !== 'RSA') {
      throw new EnterpriseEncryptionError('Hybrid encryption requires an RSA key.', 'INVALID_KEY_TYPE');
    }

    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const dataKey = await subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );

    const rawDataKey = new Uint8Array(await subtle.exportKey('raw', dataKey));
    const iv = EnterpriseEncryptionUtilities.randomBytes(12);

    const aadBytes = EnterpriseEncryptionUtilities.utf8ToBytes(
      EnterpriseEncryptionUtilities.stableStringify(options.aad || {})
    );

    const encryptedPayload = new Uint8Array(
      await subtle.encrypt(
        {
          name: 'AES-GCM',
          iv,
          additionalData: aadBytes,
          tagLength: 128,
        },
        dataKey,
        plaintextBytes
      )
    );

    const encryptedDataKey = new Uint8Array(
      await subtle.encrypt(
        { name: 'RSA-OAEP' },
        rsaKey.publicKey,
        rawDataKey
      )
    );

    const tagLength = 16;

    return {
      ciphertext: encryptedPayload.slice(0, encryptedPayload.length - tagLength),
      tag: encryptedPayload.slice(encryptedPayload.length - tagLength),
      iv,
      encryptedDataKey,
      keyId: rsaKey.keyId,
      keyVersion: rsaKey.version,
      algorithm: this.algorithm,
      mode: EncryptionModes.HYBRID,
    };
  }

  async decrypt(encryptedObject) {
    const rsaKey = this.keyManager.getKey(
      encryptedObject.metadata.keyId,
      encryptedObject.metadata.keyVersion
    );

    const subtle = EnterpriseEncryptionUtilities.getSubtle();

    const rawDataKey = await subtle.decrypt(
      { name: 'RSA-OAEP' },
      rsaKey.privateKey,
      EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.encryptedDataKey)
    );

    const dataKey = await subtle.importKey(
      'raw',
      rawDataKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    const aadBytes = EnterpriseEncryptionUtilities.utf8ToBytes(
      EnterpriseEncryptionUtilities.stableStringify(encryptedObject.metadata.aad || {})
    );

    const encryptedBytes = EnterpriseEncryptionUtilities.concatBytes(
      EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.ciphertext),
      EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.tag)
    );

    const decrypted = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: EnterpriseEncryptionUtilities.base64ToBytes(encryptedObject.payload.iv),
        additionalData: aadBytes,
        tagLength: 128,
      },
      dataKey,
      encryptedBytes
    );

    return new Uint8Array(decrypted);
  }
}

class EnterpriseEncryptionRegistry {
  constructor() {
    this.providers = new Map();
  }

  register(provider) {
    if (!provider || !provider.algorithm) {
      throw new EnterpriseEncryptionError(
        'Invalid encryption provider registration.',
        'INVALID_PROVIDER'
      );
    }

    this.providers.set(provider.algorithm, provider);
    return this;
  }

  get(algorithm) {
    const provider = this.providers.get(algorithm);

    if (!provider) {
      throw new EnterpriseEncryptionError(
        `Encryption provider not registered: ${algorithm}`,
        'PROVIDER_NOT_FOUND'
      );
    }

    return provider;
  }

  catalog() {
    return [...this.providers.values()].map((provider) => ({
      name: provider.name,
      algorithm: provider.algorithm,
    }));
  }
}

class EnterpriseEncryptionCatalog {
  constructor(registry, keyManager) {
    this.registry = registry;
    this.keyManager = keyManager;
  }

  snapshot() {
    return EnterpriseEncryptionUtilities.freezeDeep({
      version: ENTERPRISE_ENCRYPTION_VERSION,
      generatedAt: new Date().toISOString(),
      providers: this.registry.catalog(),
      keys: this.keyManager.listKeys(),
      scopes: Object.values(EncryptionScopes),
      modes: Object.values(EncryptionModes),
      algorithms: Object.values(EncryptionAlgorithms),
    });
  }
}

class EnterprisePersistenceEncryption {
  constructor(options = {}) {
    this.options = {
      defaultAlgorithm: options.defaultAlgorithm || EncryptionAlgorithms.AES_256_GCM,
      defaultMode: options.defaultMode || EncryptionModes.RANDOM_IV,
      defaultScope: options.defaultScope || EncryptionScopes.GENERIC,
      immutable: options.immutable !== false,
      autoCreateDefaultKey: options.autoCreateDefaultKey !== false,
      ...options,
    };

    this.logger = new EnterpriseEncryptionLogger(options.logger);
    this.statistics = new EnterpriseEncryptionStatistics();
    this.keyManager = options.keyManager || new EnterpriseKeyManager({ logger: this.logger });
    this.registry = new EnterpriseEncryptionRegistry();

    this.registry
      .register(new EnterpriseAesEncryptionProvider(this.keyManager))
      .register(new EnterpriseRsaEncryptionProvider(this.keyManager))
      .register(new EnterpriseHybridEncryptionProvider(this.keyManager));

    this.catalog = new EnterpriseEncryptionCatalog(this.registry, this.keyManager);
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return this;

    if (this.options.autoCreateDefaultKey && !this.keyManager.activeKeyId) {
      await this.keyManager.createAesKey({
        keyId: 'inteliora-persistence-default-aes',
        metadata: {
          owner: 'EnterprisePersistenceEncryption',
          purpose: 'default-persistence-encryption',
        },
      });
    }

    this.initialized = true;

    this.logger.info('encryption.initialized', {
      version: ENTERPRISE_ENCRYPTION_VERSION,
      defaultAlgorithm: this.options.defaultAlgorithm,
      defaultMode: this.options.defaultMode,
    });

    return this;
  }

  async encrypt(value, options = {}) {
    await this.initialize();

    const startedAt = Date.now();

    try {
      const scope = options.scope || this.options.defaultScope;
      const algorithm = options.algorithm || this.options.defaultAlgorithm;
      const mode = options.mode || this.options.defaultMode;
      const provider = this.registry.get(algorithm);

      const normalizedValue = options.deterministicSerialization
        ? EnterpriseEncryptionUtilities.canonicalize(value)
        : value;

      const plaintext =
        value instanceof Uint8Array
          ? value
          : EnterpriseEncryptionUtilities.utf8ToBytes(JSON.stringify(normalizedValue));

      const aad = {
        scope,
        contentType: options.contentType || 'application/json',
        serializerVersion: options.serializerVersion || null,
        compression: options.compression || null,
        tenantId: options.tenantId || null,
        workspaceId: options.workspaceId || null,
        transactionId: options.transactionId || null,
        ...options.aad,
      };

      const encrypted = await provider.encrypt(plaintext, {
        ...options,
        scope,
        mode,
        aad,
      });

      const metadata = {
        version: ENTERPRISE_ENCRYPTION_VERSION,
        algorithm: encrypted.algorithm,
        mode: encrypted.mode,
        scope,
        keyId: encrypted.keyId,
        keyVersion: encrypted.keyVersion,
        aad,
        immutable: this.options.immutable,
        encryptedAt: new Date().toISOString(),
        plaintextHash: await EnterpriseEncryptionUtilities.sha256Base64(plaintext),
        ciphertextHash: await EnterpriseEncryptionUtilities.sha256Base64(encrypted.ciphertext),
        byteLength: plaintext.length,
        durationMs: Date.now() - startedAt,
      };

      const payload = {
        ciphertext: EnterpriseEncryptionUtilities.bytesToBase64(encrypted.ciphertext),
      };

      if (encrypted.iv) payload.iv = EnterpriseEncryptionUtilities.bytesToBase64(encrypted.iv);
      if (encrypted.tag) payload.tag = EnterpriseEncryptionUtilities.bytesToBase64(encrypted.tag);
      if (encrypted.encryptedDataKey) {
        payload.encryptedDataKey = EnterpriseEncryptionUtilities.bytesToBase64(
          encrypted.encryptedDataKey
        );
      }

      const encryptedObject = {
        __intelioraEncrypted: true,
        metadata,
        payload,
      };

      encryptedObject.integrity = {
        objectHash: await EnterpriseEncryptionUtilities.sha256Base64(
          EnterpriseEncryptionUtilities.stableStringify({
            metadata,
            payload,
          })
        ),
      };

      this.statistics.record('encryption', {
        scope,
        algorithm,
        bytesEncrypted: plaintext.length,
      });

      this.logger.info('encryption.completed', {
        scope,
        algorithm,
        mode,
        keyId: metadata.keyId,
        keyVersion: metadata.keyVersion,
        durationMs: metadata.durationMs,
      });

      return this.options.immutable
        ? EnterpriseEncryptionUtilities.freezeDeep(encryptedObject)
        : encryptedObject;
    } catch (error) {
      this.statistics.record('failure');

      this.logger.error('encryption.failed', {
        message: error.message,
        code: error.code || 'UNKNOWN',
      });

      throw error;
    }
  }

  async decrypt(encryptedObject, options = {}) {
    await this.initialize();

    const startedAt = Date.now();

    try {
      this.assertEncryptedObject(encryptedObject);

      const integrityValid = await this.verifyIntegrity(encryptedObject);
      if (!integrityValid) {
        throw new EnterpriseEncryptionError(
          'Encrypted object integrity verification failed.',
          'INTEGRITY_VERIFICATION_FAILED'
        );
      }

      const provider = this.registry.get(encryptedObject.metadata.algorithm);
      const plaintextBytes = await provider.decrypt(encryptedObject, options);

      const plaintextHash = await EnterpriseEncryptionUtilities.sha256Base64(plaintextBytes);

      if (plaintextHash !== encryptedObject.metadata.plaintextHash) {
        throw new EnterpriseEncryptionError(
          'Plaintext authentication hash mismatch.',
          'PLAINTEXT_HASH_MISMATCH'
        );
      }

      const contentType = encryptedObject.metadata.aad?.contentType || 'application/json';

      const result =
        contentType === 'application/octet-stream'
          ? plaintextBytes
          : JSON.parse(EnterpriseEncryptionUtilities.bytesToUtf8(plaintextBytes));

      this.statistics.record('decryption', {
        scope: encryptedObject.metadata.scope,
        algorithm: encryptedObject.metadata.algorithm,
        bytesDecrypted: plaintextBytes.length,
      });

      this.logger.info('decryption.completed', {
        scope: encryptedObject.metadata.scope,
        algorithm: encryptedObject.metadata.algorithm,
        keyId: encryptedObject.metadata.keyId,
        keyVersion: encryptedObject.metadata.keyVersion,
        durationMs: Date.now() - startedAt,
      });

      return result;
    } catch (error) {
      this.statistics.record('failure');

      this.logger.error('decryption.failed', {
        message: error.message,
        code: error.code || 'UNKNOWN',
      });

      throw error;
    }
  }

  async encryptWorkspace(workspace, options = {}) {
    return this.encrypt(workspace, {
      ...options,
      scope: EncryptionScopes.WORKSPACE,
      contentType: 'application/json',
    });
  }

  async decryptWorkspace(encryptedWorkspace, options = {}) {
    return this.decrypt(encryptedWorkspace, options);
  }

  async encryptBackup(backup, options = {}) {
    return this.encrypt(backup, {
      ...options,
      scope: EncryptionScopes.BACKUP,
      contentType: 'application/json',
    });
  }

  async decryptBackup(encryptedBackup, options = {}) {
    return this.decrypt(encryptedBackup, options);
  }

  async encryptSnapshot(snapshot, options = {}) {
    return this.encrypt(snapshot, {
      ...options,
      scope: EncryptionScopes.SNAPSHOT,
      contentType: 'application/json',
    });
  }

  async decryptSnapshot(encryptedSnapshot, options = {}) {
    return this.decrypt(encryptedSnapshot, options);
  }

  async encryptExport(exportPayload, options = {}) {
    return this.encrypt(exportPayload, {
      ...options,
      scope: EncryptionScopes.EXPORT,
      contentType: 'application/json',
    });
  }

  async decryptExport(encryptedExport, options = {}) {
    return this.decrypt(encryptedExport, options);
  }

  async encryptSerialized(serializedPayload, options = {}) {
    return this.encrypt(serializedPayload, {
      ...options,
      scope: EncryptionScopes.SERIALIZED,
      contentType: options.contentType || 'application/json',
      serializerVersion: options.serializerVersion || null,
      compression: options.compression || null,
    });
  }

  async encryptCompressed(compressedPayload, options = {}) {
    return this.encrypt(compressedPayload, {
      ...options,
      scope: options.scope || EncryptionScopes.SERIALIZED,
      contentType: options.contentType || 'application/json',
      compression: {
        enabled: true,
        algorithm: options.compressionAlgorithm || 'unknown',
        ...options.compression,
      },
    });
  }

  async decryptCompressed(encryptedCompressedPayload, options = {}) {
    return this.decrypt(encryptedCompressedPayload, options);
  }

  async rotateKey(keyId = null, options = {}) {
    await this.initialize();

    const targetKeyId = keyId || this.keyManager.activeKeyId;
    const rotated = await this.keyManager.rotateAesKey(targetKeyId, options.metadata || {});

    this.statistics.record('rotation', {
      algorithm: EncryptionAlgorithms.AES_256_GCM,
    });

    this.logger.info('encryption.key.rotated', {
      keyId: rotated.keyId,
      keyVersion: rotated.version,
    });

    return rotated;
  }

  async reencrypt(encryptedObject, options = {}) {
    const decrypted = await this.decrypt(encryptedObject);

    return this.encrypt(decrypted, {
      ...options,
      scope: options.scope || encryptedObject.metadata.scope,
      aad: {
        ...(encryptedObject.metadata.aad || {}),
        reencryptedFrom: {
          keyId: encryptedObject.metadata.keyId,
          keyVersion: encryptedObject.metadata.keyVersion,
          encryptedAt: encryptedObject.metadata.encryptedAt,
        },
      },
    });
  }

  async verifyIntegrity(encryptedObject) {
    this.assertEncryptedObject(encryptedObject);

    const expected = encryptedObject.integrity?.objectHash;
    if (!expected) return false;

    const actual = await EnterpriseEncryptionUtilities.sha256Base64(
      EnterpriseEncryptionUtilities.stableStringify({
        metadata: encryptedObject.metadata,
        payload: encryptedObject.payload,
      })
    );

    return actual === expected;
  }

  assertEncryptedObject(encryptedObject) {
    if (
      !encryptedObject ||
      encryptedObject.__intelioraEncrypted !== true ||
      !encryptedObject.metadata ||
      !encryptedObject.payload
    ) {
      throw new EnterpriseEncryptionError(
        'Invalid encrypted object.',
        'INVALID_ENCRYPTED_OBJECT'
      );
    }
  }

  isEncrypted(value) {
    return Boolean(value && value.__intelioraEncrypted === true);
  }

  getCatalog() {
    return this.catalog.snapshot();
  }

  getStatistics() {
    return this.statistics.snapshot();
  }

  getReport() {
    return EnterpriseEncryptionUtilities.freezeDeep({
      version: ENTERPRISE_ENCRYPTION_VERSION,
      generatedAt: new Date().toISOString(),
      catalog: this.getCatalog(),
      statistics: this.statistics.report(),
    });
  }

  registerProvider(provider) {
    this.registry.register(provider);
    return this;
  }
}

export {
  EnterprisePersistenceEncryption,
  EnterpriseKeyManager,
  EnterpriseEncryptionRegistry,
  EnterpriseEncryptionCatalog,
  EnterpriseAesEncryptionProvider,
  EnterpriseRsaEncryptionProvider,
  EnterpriseHybridEncryptionProvider,
  EnterpriseEncryptionUtilities,
  EnterpriseEncryptionStatistics,
  EnterpriseEncryptionError,
  EncryptionAlgorithms,
  EncryptionModes,
  EncryptionScopes,
};

export default EnterprisePersistenceEncryption;