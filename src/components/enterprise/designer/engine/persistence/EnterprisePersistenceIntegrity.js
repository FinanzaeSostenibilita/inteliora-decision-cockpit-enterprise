/**
 * EnterprisePersistenceIntegrity.js
 *
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Integrity Engine
 */

const DEFAULT_INTEGRITY_VERSION = '2.0.0';

const IntegritySeverity = Object.freeze({
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
});

const IntegrityStatus = Object.freeze({
  VALID: 'valid',
  INVALID: 'invalid',
  DEGRADED: 'degraded',
  UNKNOWN: 'unknown',
});

const IntegrityScope = Object.freeze({
  OBJECT: 'object',
  WORKSPACE: 'workspace',
  SNAPSHOT: 'snapshot',
  BACKUP: 'backup',
  EXPORT: 'export',
  SERIALIZER: 'serializer',
  ENCRYPTION: 'encryption',
  COMPRESSION: 'compression',
});

class EnterprisePersistenceIntegrity {
  constructor(options = {}) {
    this.version = options.version || DEFAULT_INTEGRITY_VERSION;
    this.logger = options.logger || console;

    this.serializer = options.serializer || null;
    this.validator = options.validator || null;
    this.encryption = options.encryption || null;
    this.compression = options.compression || null;

    this.registry = new Map();
    this.catalog = new Map();
    this.validators = new Map();
    this.policies = new Map();

    this.statistics = {
      createdAt: new Date().toISOString(),
      totalChecks: 0,
      validChecks: 0,
      invalidChecks: 0,
      degradedChecks: 0,
      tamperDetected: 0,
      hashMismatches: 0,
      lastCheckAt: null,
    };

    this.defaultPolicy = Object.freeze({
      algorithm: 'SHA-256',
      strict: true,
      verifyMetadata: true,
      verifyShape: true,
      verifySerializer: true,
      verifyEncryption: true,
      verifyCompression: true,
      failOnMissingHash: true,
      immutableObjects: true,
      transactionSafe: true,
    });

    this.registerDefaultValidators();
  }

  registerDefaultValidators() {
    this.registerValidator('metadata', this.validateMetadata.bind(this));
    this.registerValidator('hash', this.validateHash.bind(this));
    this.registerValidator('shape', this.validateShape.bind(this));
    this.registerValidator('tamper', this.validateTamperEvidence.bind(this));
  }

  registerPolicy(name, policy = {}) {
    if (!name) throw new Error('Integrity policy name is required');
    const merged = Object.freeze({ ...this.defaultPolicy, ...policy });
    this.policies.set(name, merged);
    return merged;
  }

  getPolicy(name) {
    return this.policies.get(name) || this.defaultPolicy;
  }

  registerValidator(name, validator) {
    if (!name || typeof validator !== 'function') {
      throw new Error('Integrity validator requires a name and function');
    }

    this.validators.set(name, validator);
    return true;
  }

  async createIntegrityObject(payload, options = {}) {
    const policy = this.getPolicy(options.policy);
    const normalizedPayload = this.normalize(payload);

    const metadata = Object.freeze({
      integrityVersion: this.version,
      scope: options.scope || IntegrityScope.OBJECT,
      algorithm: policy.algorithm,
      createdAt: new Date().toISOString(),
      objectType: options.objectType || this.detectObjectType(payload),
      objectId: options.objectId || this.extractObjectId(payload),
      serializerVersion: this.resolveModuleVersion(this.serializer),
      encryptionVersion: this.resolveModuleVersion(this.encryption),
      compressionVersion: this.resolveModuleVersion(this.compression),
      policy: options.policy || 'default',
    });

    const hash = await this.hash(normalizedPayload, policy.algorithm);

    const integrityObject = Object.freeze({
      metadata,
      hash,
      size: normalizedPayload.length,
      fingerprint: await this.hash(`${metadata.scope}:${metadata.objectType}:${hash}`, policy.algorithm),
    });

    if (policy.immutableObjects) {
      this.freezeDeep(integrityObject);
    }

    this.registry.set(integrityObject.fingerprint, integrityObject);
    this.catalog.set(metadata.objectId || integrityObject.fingerprint, integrityObject);

    this.log('info', 'Integrity object created', {
      scope: metadata.scope,
      objectType: metadata.objectType,
      objectId: metadata.objectId,
      fingerprint: integrityObject.fingerprint,
    });

    return integrityObject;
  }

  async verifyObject(payload, integrityObject, options = {}) {
    return this.runVerificationPipeline({
      scope: options.scope || IntegrityScope.OBJECT,
      payload,
      integrityObject,
      policy: this.getPolicy(options.policy || integrityObject?.metadata?.policy),
      context: options.context || {},
    });
  }

  async verifyWorkspace(workspace, integrityObject, options = {}) {
    return this.verifyObject(workspace, integrityObject, {
      ...options,
      scope: IntegrityScope.WORKSPACE,
      context: { workspaceId: workspace?.id || workspace?.workspaceId },
    });
  }

  async verifySnapshot(snapshot, integrityObject, options = {}) {
    return this.verifyObject(snapshot, integrityObject, {
      ...options,
      scope: IntegrityScope.SNAPSHOT,
      context: { snapshotId: snapshot?.id || snapshot?.snapshotId },
    });
  }

  async verifyBackup(backup, integrityObject, options = {}) {
    return this.verifyObject(backup, integrityObject, {
      ...options,
      scope: IntegrityScope.BACKUP,
      context: { backupId: backup?.id || backup?.backupId },
    });
  }

  async verifyExport(exportPayload, integrityObject, options = {}) {
    return this.verifyObject(exportPayload, integrityObject, {
      ...options,
      scope: IntegrityScope.EXPORT,
      context: { exportId: exportPayload?.id || exportPayload?.exportId },
    });
  }

  async verifySerializerIntegrity(serializedPayload, integrityObject, options = {}) {
    return this.verifyObject(serializedPayload, integrityObject, {
      ...options,
      scope: IntegrityScope.SERIALIZER,
    });
  }

  async verifyEncryptionIntegrity(encryptedPayload, integrityObject, options = {}) {
    return this.verifyObject(encryptedPayload, integrityObject, {
      ...options,
      scope: IntegrityScope.ENCRYPTION,
    });
  }

  async verifyCompressionIntegrity(compressedPayload, integrityObject, options = {}) {
    return this.verifyObject(compressedPayload, integrityObject, {
      ...options,
      scope: IntegrityScope.COMPRESSION,
    });
  }

  async runVerificationPipeline({ scope, payload, integrityObject, policy, context }) {
    const startedAt = Date.now();
    const checks = [];

    this.statistics.totalChecks += 1;
    this.statistics.lastCheckAt = new Date().toISOString();

    for (const [name, validator] of this.validators.entries()) {
      const result = await validator({
        scope,
        payload,
        integrityObject,
        policy,
        context,
      });

      checks.push({
        validator: name,
        ...result,
      });

      if (result.status === IntegrityStatus.INVALID && policy.strict) {
        break;
      }
    }

    const status = this.resolveStatus(checks);
    this.updateStatistics(status, checks);

    const report = Object.freeze({
      integrityVersion: this.version,
      scope,
      status,
      verifiedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      checks: this.freezeDeep(checks),
      context: Object.freeze({ ...context }),
      summary: Object.freeze({
        total: checks.length,
        valid: checks.filter((c) => c.status === IntegrityStatus.VALID).length,
        invalid: checks.filter((c) => c.status === IntegrityStatus.INVALID).length,
        degraded: checks.filter((c) => c.status === IntegrityStatus.DEGRADED).length,
        warnings: checks.filter((c) => c.severity === IntegritySeverity.WARNING).length,
        errors: checks.filter((c) => c.severity === IntegritySeverity.ERROR).length,
        critical: checks.filter((c) => c.severity === IntegritySeverity.CRITICAL).length,
      }),
    });

    this.log(status === IntegrityStatus.VALID ? 'info' : 'warn', 'Integrity verification completed', {
      scope,
      status,
      durationMs: report.durationMs,
      summary: report.summary,
    });

    return report;
  }

  async validateMetadata({ integrityObject, policy }) {
    if (!integrityObject || typeof integrityObject !== 'object') {
      return this.invalid('Missing integrity object', IntegritySeverity.CRITICAL);
    }

    if (!integrityObject.metadata) {
      return this.invalid('Missing integrity metadata', IntegritySeverity.CRITICAL);
    }

    if (!integrityObject.hash && policy.failOnMissingHash) {
      return this.invalid('Missing integrity hash', IntegritySeverity.CRITICAL);
    }

    if (!integrityObject.metadata.algorithm) {
      return this.invalid('Missing integrity algorithm', IntegritySeverity.ERROR);
    }

    return this.valid('Integrity metadata is valid');
  }

  async validateHash({ payload, integrityObject, policy }) {
    if (!integrityObject?.hash) {
      return policy.failOnMissingHash
        ? this.invalid('Hash is missing', IntegritySeverity.CRITICAL)
        : this.degraded('Hash is missing but allowed by policy');
    }

    const normalizedPayload = this.normalize(payload);
    const actualHash = await this.hash(normalizedPayload, integrityObject.metadata.algorithm || policy.algorithm);

    if (actualHash !== integrityObject.hash) {
      return this.invalid('Hash mismatch detected', IntegritySeverity.CRITICAL, {
        expected: integrityObject.hash,
        actual: actualHash,
      });
    }

    return this.valid('Hash comparison passed', { hash: actualHash });
  }

  async validateShape({ payload }) {
    if (payload === null || payload === undefined) {
      return this.invalid('Payload is empty', IntegritySeverity.ERROR);
    }

    if (typeof payload === 'object' && Array.isArray(payload) === false) {
      return this.valid('Payload object shape is valid');
    }

    if (typeof payload === 'string' || Array.isArray(payload)) {
      return this.valid('Payload serializable shape is valid');
    }

    return this.degraded('Payload shape is not an object, string, or array');
  }

  async validateTamperEvidence({ payload, integrityObject, policy }) {
    const metadata = integrityObject?.metadata;

    if (!metadata && policy.verifyMetadata) {
      return this.invalid('Tamper evidence: metadata missing', IntegritySeverity.CRITICAL);
    }

    if (metadata?.integrityVersion !== this.version) {
      return this.degraded('Integrity version differs from current engine version', {
        expected: this.version,
        actual: metadata?.integrityVersion,
      });
    }

    if (integrityObject?.size !== undefined) {
      const actualSize = this.normalize(payload).length;
      if (actualSize !== integrityObject.size) {
        return this.invalid('Payload size mismatch detected', IntegritySeverity.ERROR, {
          expected: integrityObject.size,
          actual: actualSize,
        });
      }
    }

    return this.valid('No tamper evidence detected');
  }

  async createWorkspaceIntegrity(workspace, options = {}) {
    return this.createIntegrityObject(workspace, {
      ...options,
      scope: IntegrityScope.WORKSPACE,
      objectType: 'workspace',
      objectId: workspace?.id || workspace?.workspaceId,
    });
  }

  async createSnapshotIntegrity(snapshot, options = {}) {
    return this.createIntegrityObject(snapshot, {
      ...options,
      scope: IntegrityScope.SNAPSHOT,
      objectType: 'snapshot',
      objectId: snapshot?.id || snapshot?.snapshotId,
    });
  }

  async createBackupIntegrity(backup, options = {}) {
    return this.createIntegrityObject(backup, {
      ...options,
      scope: IntegrityScope.BACKUP,
      objectType: 'backup',
      objectId: backup?.id || backup?.backupId,
    });
  }

  async createExportIntegrity(exportPayload, options = {}) {
    return this.createIntegrityObject(exportPayload, {
      ...options,
      scope: IntegrityScope.EXPORT,
      objectType: 'export',
      objectId: exportPayload?.id || exportPayload?.exportId,
    });
  }

  async transactionSafeVerify(transaction, options = {}) {
    const payload = transaction?.payload || transaction?.data || transaction;
    const integrityObject = transaction?.integrity || transaction?.integrityObject;

    const report = await this.verifyObject(payload, integrityObject, {
      ...options,
      context: {
        transactionId: transaction?.id || transaction?.transactionId,
        transactionSafe: true,
      },
    });

    if (report.status !== IntegrityStatus.VALID) {
      throw new Error(`Transaction integrity failed: ${report.status}`);
    }

    return report;
  }

  getIntegrityByFingerprint(fingerprint) {
    return this.registry.get(fingerprint) || null;
  }

  getIntegrityByObjectId(objectId) {
    return this.catalog.get(objectId) || null;
  }

  getStatistics() {
    return Object.freeze({ ...this.statistics });
  }

  clearRegistry() {
    this.registry.clear();
    this.catalog.clear();
    this.log('info', 'Integrity registry cleared');
  }

  async hash(input, algorithm = 'SHA-256') {
    const data = String(input);

    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const encoded = new TextEncoder().encode(data);
      const digest = await crypto.subtle.digest(algorithm, encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }

    try {
      const nodeCrypto = require('crypto');
      return nodeCrypto
        .createHash(algorithm.replace('-', '').toLowerCase())
        .update(data)
        .digest('hex');
    } catch (error) {
      throw new Error(`Hashing unavailable for algorithm ${algorithm}: ${error.message}`);
    }
  }

  normalize(value) {
    if (typeof value === 'string') return value;

    return JSON.stringify(this.sortKeys(value), (_, v) => {
      if (typeof v === 'bigint') return v.toString();
      if (typeof v === 'function') return `[Function:${v.name || 'anonymous'}]`;
      if (v instanceof Date) return v.toISOString();
      return v;
    });
  }

  sortKeys(value) {
    if (Array.isArray(value)) {
      return value.map((item) => this.sortKeys(item));
    }

    if (value && typeof value === 'object' && !(value instanceof Date)) {
      return Object.keys(value)
        .sort()
        .reduce((acc, key) => {
          acc[key] = this.sortKeys(value[key]);
          return acc;
        }, {});
    }

    return value;
  }

  freezeDeep(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
      return value;
    }

    Object.freeze(value);

    Object.keys(value).forEach((key) => {
      this.freezeDeep(value[key]);
    });

    return value;
  }

  resolveStatus(checks) {
    if (checks.some((c) => c.status === IntegrityStatus.INVALID)) {
      return IntegrityStatus.INVALID;
    }

    if (checks.some((c) => c.status === IntegrityStatus.DEGRADED)) {
      return IntegrityStatus.DEGRADED;
    }

    if (checks.length === 0) {
      return IntegrityStatus.UNKNOWN;
    }

    return IntegrityStatus.VALID;
  }

  updateStatistics(status, checks) {
    if (status === IntegrityStatus.VALID) this.statistics.validChecks += 1;
    if (status === IntegrityStatus.INVALID) this.statistics.invalidChecks += 1;
    if (status === IntegrityStatus.DEGRADED) this.statistics.degradedChecks += 1;

    if (checks.some((c) => /tamper/i.test(c.message || ''))) {
      this.statistics.tamperDetected += 1;
    }

    if (checks.some((c) => /hash mismatch/i.test(c.message || ''))) {
      this.statistics.hashMismatches += 1;
    }
  }

  detectObjectType(payload) {
    if (!payload) return 'unknown';
    if (payload.type) return payload.type;
    if (payload.kind) return payload.kind;
    if (payload.workspaceId || payload.widgets || payload.layout) return 'workspace';
    if (payload.snapshotId) return 'snapshot';
    if (payload.backupId) return 'backup';
    if (payload.exportId) return 'export';
    return Array.isArray(payload) ? 'array' : typeof payload;
  }

  extractObjectId(payload) {
    if (!payload || typeof payload !== 'object') return null;
    return payload.id || payload.objectId || payload.workspaceId || payload.snapshotId || payload.backupId || payload.exportId || null;
  }

  resolveModuleVersion(moduleRef) {
    return moduleRef?.version || moduleRef?.VERSION || null;
  }

  valid(message, details = {}) {
    return Object.freeze({
      status: IntegrityStatus.VALID,
      severity: IntegritySeverity.INFO,
      message,
      details,
    });
  }

  degraded(message, details = {}) {
    return Object.freeze({
      status: IntegrityStatus.DEGRADED,
      severity: IntegritySeverity.WARNING,
      message,
      details,
    });
  }

  invalid(message, severity = IntegritySeverity.ERROR, details = {}) {
    return Object.freeze({
      status: IntegrityStatus.INVALID,
      severity,
      message,
      details,
    });
  }

  log(level, message, meta = {}) {
    const payload = {
      module: 'EnterprisePersistenceIntegrity',
      version: this.version,
      timestamp: new Date().toISOString(),
      ...meta,
    };

    if (this.logger && typeof this.logger[level] === 'function') {
      this.logger[level](message, payload);
    }
  }
}

module.exports = {
  EnterprisePersistenceIntegrity,
  IntegritySeverity,
  IntegrityStatus,
  IntegrityScope,
};