/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine
 *
 * File:
 * EnterprisePersistenceVersionManager.js
 *
 * Enterprise-grade version management layer for persistence workspaces,
 * layouts, widgets and schemas.
 */

class EnterprisePersistenceVersionManager {
  constructor(options = {}) {
    this.name = 'EnterprisePersistenceVersionManager';

    this.engine = options.engine || null;
    this.adapter = options.adapter || null;
    this.store = options.store || null;
    this.serializer = options.serializer || null;
    this.validator = options.validator || null;
    this.migration = options.migration || null;
    this.recovery = options.recovery || null;

    this.logger = options.logger || console;

    this.currentVersion = this.normalizeVersion(
      options.currentVersion || '2.0.0'
    );

    this.minimumSupportedVersion = this.normalizeVersion(
      options.minimumSupportedVersion || '1.0.0'
    );

    this.maximumSupportedVersion = this.normalizeVersion(
      options.maximumSupportedVersion || this.currentVersion
    );

    this.schemaVersion = this.normalizeVersion(
      options.schemaVersion || this.currentVersion
    );

    this.lifecycleStates = Object.freeze({
      ACTIVE: 'active',
      SUPPORTED: 'supported',
      DEPRECATED: 'deprecated',
      UNSUPPORTED: 'unsupported',
      EXPERIMENTAL: 'experimental',
      RETIRED: 'retired'
    });

    this.versionRegistry = new Map();
    this.supportedVersions = new Set();
    this.deprecatedVersions = new Map();
    this.unsupportedVersions = new Set();
    this.compatibilityMatrix = new Map();
    this.hooks = {
      beforeVersionChange: [],
      afterVersionChange: [],
      beforeUpgrade: [],
      afterUpgrade: [],
      beforeDowngrade: [],
      afterDowngrade: [],
      onUnsupportedVersion: [],
      onCompatibilityFailure: []
    };

    this.statistics = {
      comparisons: 0,
      negotiations: 0,
      upgrades: 0,
      downgrades: 0,
      validations: 0,
      compatibilityChecks: 0,
      unsupportedDetections: 0,
      hookExecutions: 0,
      reportsGenerated: 0,
      lastOperationAt: null
    };

    this.registerVersion(this.currentVersion, {
      state: this.lifecycleStates.ACTIVE,
      schemaVersion: this.schemaVersion,
      workspaceVersion: this.currentVersion,
      layoutVersion: this.currentVersion,
      widgetVersion: this.currentVersion,
      createdAt: this.now(),
      description: 'Current enterprise persistence version'
    });

    this.supportVersion(this.currentVersion);
  }

  /**
   * =========================================================================
   * PUBLIC API
   * =========================================================================
   */

  registerVersion(version, metadata = {}) {
    const normalized = this.normalizeVersion(version);

    const record = Object.freeze({
      version: normalized,
      parsed: Object.freeze(this.parseVersion(normalized)),
      state: metadata.state || this.lifecycleStates.SUPPORTED,
      schemaVersion: this.normalizeVersion(
        metadata.schemaVersion || normalized
      ),
      workspaceVersion: this.normalizeVersion(
        metadata.workspaceVersion || normalized
      ),
      layoutVersion: this.normalizeVersion(
        metadata.layoutVersion || normalized
      ),
      widgetVersion: this.normalizeVersion(
        metadata.widgetVersion || normalized
      ),
      description: metadata.description || '',
      tags: Object.freeze([...(metadata.tags || [])]),
      capabilities: Object.freeze({ ...(metadata.capabilities || {}) }),
      constraints: Object.freeze({ ...(metadata.constraints || {}) }),
      createdAt: metadata.createdAt || this.now(),
      deprecatedAt: metadata.deprecatedAt || null,
      retiredAt: metadata.retiredAt || null,
      metadata: Object.freeze({ ...(metadata.metadata || {}) })
    });

    this.versionRegistry.set(normalized, record);

    if (
      record.state === this.lifecycleStates.ACTIVE ||
      record.state === this.lifecycleStates.SUPPORTED
    ) {
      this.supportedVersions.add(normalized);
    }

    if (record.state === this.lifecycleStates.DEPRECATED) {
      this.deprecatedVersions.set(normalized, record);
    }

    if (
      record.state === this.lifecycleStates.UNSUPPORTED ||
      record.state === this.lifecycleStates.RETIRED
    ) {
      this.unsupportedVersions.add(normalized);
    }

    this.log('info', 'Version registered', { version: normalized });

    return record;
  }

  unregisterVersion(version) {
    const normalized = this.normalizeVersion(version);

    this.versionRegistry.delete(normalized);
    this.supportedVersions.delete(normalized);
    this.deprecatedVersions.delete(normalized);
    this.unsupportedVersions.delete(normalized);

    this.log('warn', 'Version unregistered', { version: normalized });

    return true;
  }

  supportVersion(version) {
    const normalized = this.normalizeVersion(version);
    this.supportedVersions.add(normalized);
    this.unsupportedVersions.delete(normalized);

    return this.updateVersionState(
      normalized,
      normalized === this.currentVersion
        ? this.lifecycleStates.ACTIVE
        : this.lifecycleStates.SUPPORTED
    );
  }

  deprecateVersion(version, reason = '') {
    const normalized = this.normalizeVersion(version);

    const record = this.updateVersionState(normalized, this.lifecycleStates.DEPRECATED, {
      deprecatedAt: this.now(),
      deprecationReason: reason
    });

    this.supportedVersions.delete(normalized);
    this.deprecatedVersions.set(normalized, record);

    this.log('warn', 'Version deprecated', {
      version: normalized,
      reason
    });

    return record;
  }

  markUnsupported(version, reason = '') {
    const normalized = this.normalizeVersion(version);

    const record = this.updateVersionState(normalized, this.lifecycleStates.UNSUPPORTED, {
      unsupportedReason: reason
    });

    this.supportedVersions.delete(normalized);
    this.deprecatedVersions.delete(normalized);
    this.unsupportedVersions.add(normalized);

    this.statistics.unsupportedDetections++;

    this.executeHooks('onUnsupportedVersion', {
      version: normalized,
      reason,
      record
    });

    this.log('error', 'Unsupported version detected', {
      version: normalized,
      reason
    });

    return record;
  }

  registerCompatibility(sourceVersion, targetVersion, options = {}) {
    const source = this.normalizeVersion(sourceVersion);
    const target = this.normalizeVersion(targetVersion);
    const key = this.compatibilityKey(source, target);

    const record = Object.freeze({
      sourceVersion: source,
      targetVersion: target,
      compatible: options.compatible !== false,
      backwardCompatible: Boolean(options.backwardCompatible),
      forwardCompatible: Boolean(options.forwardCompatible),
      requiresMigration: Boolean(options.requiresMigration),
      allowsDowngrade: Boolean(options.allowsDowngrade),
      validatorRequired: options.validatorRequired !== false,
      recoveryRecommended: Boolean(options.recoveryRecommended),
      notes: options.notes || '',
      createdAt: this.now(),
      metadata: Object.freeze({ ...(options.metadata || {}) })
    });

    this.compatibilityMatrix.set(key, record);

    return record;
  }

  compareVersions(versionA, versionB) {
    this.touch('comparisons');

    const a = this.parseVersion(this.normalizeVersion(versionA));
    const b = this.parseVersion(this.normalizeVersion(versionB));

    const fields = ['major', 'minor', 'patch'];

    for (const field of fields) {
      if (a[field] > b[field]) return 1;
      if (a[field] < b[field]) return -1;
    }

    if (a.prerelease && !b.prerelease) return -1;
    if (!a.prerelease && b.prerelease) return 1;
    if (a.prerelease && b.prerelease) {
      return a.prerelease.localeCompare(b.prerelease);
    }

    return 0;
  }

  isEqual(versionA, versionB) {
    return this.compareVersions(versionA, versionB) === 0;
  }

  isGreater(versionA, versionB) {
    return this.compareVersions(versionA, versionB) > 0;
  }

  isLower(versionA, versionB) {
    return this.compareVersions(versionA, versionB) < 0;
  }

  isSupported(version) {
    const normalized = this.normalizeVersion(version);
    return this.supportedVersions.has(normalized);
  }

  isDeprecated(version) {
    const normalized = this.normalizeVersion(version);
    return this.deprecatedVersions.has(normalized);
  }

  isUnsupported(version) {
    const normalized = this.normalizeVersion(version);

    if (this.unsupportedVersions.has(normalized)) return true;

    if (
      this.compareVersions(normalized, this.minimumSupportedVersion) < 0 ||
      this.compareVersions(normalized, this.maximumSupportedVersion) > 0
    ) {
      return true;
    }

    return false;
  }

  resolveVersion(payload = {}) {
    const candidate =
      payload.version ||
      payload.persistenceVersion ||
      payload.schemaVersion ||
      payload?.metadata?.version ||
      payload?.metadata?.persistenceVersion ||
      payload?.workspace?.version ||
      payload?.workspace?.metadata?.version ||
      this.currentVersion;

    return this.normalizeVersion(candidate);
  }

  negotiateVersion(payload = {}, targetVersion = this.currentVersion) {
    this.touch('negotiations');

    const sourceVersion = this.resolveVersion(payload);
    const resolvedTarget = this.normalizeVersion(targetVersion);

    if (this.isUnsupported(sourceVersion)) {
      this.markUnsupported(sourceVersion, 'Version outside supported range');
    }

    const comparison = this.compareVersions(sourceVersion, resolvedTarget);

    const negotiation = Object.freeze({
      sourceVersion,
      targetVersion: resolvedTarget,
      comparison,
      operation:
        comparison === 0
          ? 'none'
          : comparison < 0
            ? 'upgrade'
            : 'downgrade',
      compatible: this.validateCompatibility(sourceVersion, resolvedTarget).compatible,
      requiresMigration: comparison !== 0,
      timestamp: this.now()
    });

    return negotiation;
  }

  validateCompatibility(sourceVersion, targetVersion) {
    this.touch('compatibilityChecks');

    const source = this.normalizeVersion(sourceVersion);
    const target = this.normalizeVersion(targetVersion);
    const key = this.compatibilityKey(source, target);

    if (this.compatibilityMatrix.has(key)) {
      const record = this.compatibilityMatrix.get(key);

      if (!record.compatible) {
        this.executeHooks('onCompatibilityFailure', {
          sourceVersion: source,
          targetVersion: target,
          record
        });
      }

      return record;
    }

    const comparison = this.compareVersions(source, target);

    const inferred = Object.freeze({
      sourceVersion: source,
      targetVersion: target,
      compatible:
        !this.isUnsupported(source) &&
        !this.isUnsupported(target) &&
        this.parseVersion(source).major === this.parseVersion(target).major,
      backwardCompatible: comparison >= 0,
      forwardCompatible: comparison <= 0,
      requiresMigration: comparison !== 0,
      allowsDowngrade: comparison > 0,
      validatorRequired: true,
      recoveryRecommended: comparison !== 0,
      notes: 'Inferred compatibility record',
      createdAt: this.now(),
      metadata: Object.freeze({ inferred: true })
    });

    if (!inferred.compatible) {
      this.executeHooks('onCompatibilityFailure', {
        sourceVersion: source,
        targetVersion: target,
        record: inferred
      });
    }

    return inferred;
  }

  validatePayloadVersion(payload = {}, targetVersion = this.currentVersion) {
    this.touch('validations');

    const sourceVersion = this.resolveVersion(payload);
    const target = this.normalizeVersion(targetVersion);
    const compatibility = this.validateCompatibility(sourceVersion, target);

    const result = {
      valid: true,
      sourceVersion,
      targetVersion: target,
      supported: this.isSupported(sourceVersion),
      deprecated: this.isDeprecated(sourceVersion),
      unsupported: this.isUnsupported(sourceVersion),
      compatibility,
      errors: [],
      warnings: []
    };

    if (result.unsupported) {
      result.valid = false;
      result.errors.push({
        code: 'UNSUPPORTED_VERSION',
        message: `Unsupported persistence version: ${sourceVersion}`
      });
    }

    if (!compatibility.compatible) {
      result.valid = false;
      result.errors.push({
        code: 'INCOMPATIBLE_VERSION',
        message: `Version ${sourceVersion} is not compatible with ${target}`
      });
    }

    if (result.deprecated) {
      result.warnings.push({
        code: 'DEPRECATED_VERSION',
        message: `Persistence version ${sourceVersion} is deprecated`
      });
    }

    return Object.freeze(result);
  }

  async upgrade(payload = {}, targetVersion = this.currentVersion, context = {}) {
    const sourceVersion = this.resolveVersion(payload);
    const target = this.normalizeVersion(targetVersion);

    await this.executeHooks('beforeVersionChange', {
      operation: 'upgrade',
      sourceVersion,
      targetVersion: target,
      payload,
      context
    });

    await this.executeHooks('beforeUpgrade', {
      sourceVersion,
      targetVersion: target,
      payload,
      context
    });

    const validation = this.validatePayloadVersion(payload, target);

    if (!validation.valid && !context.force) {
      throw this.createVersionError('VERSION_UPGRADE_VALIDATION_FAILED', validation);
    }

    let upgradedPayload = this.immutableClone(payload);

    if (this.migration && typeof this.migration.migrate === 'function') {
      upgradedPayload = await this.migration.migrate(upgradedPayload, {
        fromVersion: sourceVersion,
        toVersion: target,
        context
      });
    } else {
      upgradedPayload = this.applyVersionMetadata(upgradedPayload, target);
    }

    upgradedPayload = this.applyVersionMetadata(upgradedPayload, target);

    if (this.validator && typeof this.validator.validate === 'function') {
      const validatorResult = await this.validator.validate(upgradedPayload, context);

      if (validatorResult && validatorResult.valid === false) {
        if (this.recovery && typeof this.recovery.recover === 'function') {
          upgradedPayload = await this.recovery.recover(upgradedPayload, {
            reason: 'post-upgrade-validation-failed',
            validatorResult,
            context
          });
        } else {
          throw this.createVersionError(
            'POST_UPGRADE_VALIDATION_FAILED',
            validatorResult
          );
        }
      }
    }

    this.touch('upgrades');

    await this.executeHooks('afterUpgrade', {
      sourceVersion,
      targetVersion: target,
      payload: upgradedPayload,
      context
    });

    await this.executeHooks('afterVersionChange', {
      operation: 'upgrade',
      sourceVersion,
      targetVersion: target,
      payload: upgradedPayload,
      context
    });

    return Object.freeze(upgradedPayload);
  }

  async downgrade(payload = {}, targetVersion, context = {}) {
    if (!targetVersion) {
      throw this.createVersionError('TARGET_VERSION_REQUIRED', {
        message: 'Downgrade requires an explicit target version'
      });
    }

    const sourceVersion = this.resolveVersion(payload);
    const target = this.normalizeVersion(targetVersion);
    const compatibility = this.validateCompatibility(sourceVersion, target);

    if (!compatibility.allowsDowngrade && !context.force) {
      throw this.createVersionError('VERSION_DOWNGRADE_NOT_ALLOWED', {
        sourceVersion,
        targetVersion: target,
        compatibility
      });
    }

    await this.executeHooks('beforeVersionChange', {
      operation: 'downgrade',
      sourceVersion,
      targetVersion: target,
      payload,
      context
    });

    await this.executeHooks('beforeDowngrade', {
      sourceVersion,
      targetVersion: target,
      payload,
      context
    });

    let downgradedPayload = this.immutableClone(payload);

    if (this.migration && typeof this.migration.downgrade === 'function') {
      downgradedPayload = await this.migration.downgrade(downgradedPayload, {
        fromVersion: sourceVersion,
        toVersion: target,
        context
      });
    } else {
      downgradedPayload = this.applyVersionMetadata(downgradedPayload, target);
    }

    downgradedPayload = this.applyVersionMetadata(downgradedPayload, target);

    this.touch('downgrades');

    await this.executeHooks('afterDowngrade', {
      sourceVersion,
      targetVersion: target,
      payload: downgradedPayload,
      context
    });

    await this.executeHooks('afterVersionChange', {
      operation: 'downgrade',
      sourceVersion,
      targetVersion: target,
      payload: downgradedPayload,
      context
    });

    return Object.freeze(downgradedPayload);
  }

  async resolveAndApply(payload = {}, targetVersion = this.currentVersion, context = {}) {
    const negotiation = this.negotiateVersion(payload, targetVersion);

    if (negotiation.operation === 'none') {
      return Object.freeze(this.applyVersionMetadata(payload, negotiation.targetVersion));
    }

    if (negotiation.operation === 'upgrade') {
      return this.upgrade(payload, negotiation.targetVersion, context);
    }

    return this.downgrade(payload, negotiation.targetVersion, context);
  }

  applyVersionMetadata(payload = {}, version = this.currentVersion) {
    const normalized = this.normalizeVersion(version);
    const source = this.immutableClone(payload);

    return Object.freeze({
      ...source,
      version: normalized,
      persistenceVersion: normalized,
      schemaVersion: normalized,
      metadata: Object.freeze({
        ...(source.metadata || {}),
        version: normalized,
        persistenceVersion: normalized,
        schemaVersion: normalized,
        versionedAt: this.now(),
        versionManager: this.name
      })
    });
  }

  createWorkspaceVersion(workspace = {}, version = this.currentVersion) {
    const normalized = this.normalizeVersion(version);

    return Object.freeze({
      ...this.immutableClone(workspace),
      version: normalized,
      workspaceVersion: normalized,
      metadata: Object.freeze({
        ...(workspace.metadata || {}),
        workspaceVersion: normalized,
        versionedAt: this.now()
      })
    });
  }

  createLayoutVersion(layout = {}, version = this.currentVersion) {
    const normalized = this.normalizeVersion(version);

    return Object.freeze({
      ...this.immutableClone(layout),
      version: normalized,
      layoutVersion: normalized,
      metadata: Object.freeze({
        ...(layout.metadata || {}),
        layoutVersion: normalized,
        versionedAt: this.now()
      })
    });
  }

  createWidgetVersion(widget = {}, version = this.currentVersion) {
    const normalized = this.normalizeVersion(version);

    return Object.freeze({
      ...this.immutableClone(widget),
      version: normalized,
      widgetVersion: normalized,
      metadata: Object.freeze({
        ...(widget.metadata || {}),
        widgetVersion: normalized,
        versionedAt: this.now()
      })
    });
  }

  createSchemaVersion(schema = {}, version = this.schemaVersion) {
    const normalized = this.normalizeVersion(version);

    return Object.freeze({
      ...this.immutableClone(schema),
      version: normalized,
      schemaVersion: normalized,
      $id: schema.$id || `inteliora.persistence.schema.${normalized}`,
      metadata: Object.freeze({
        ...(schema.metadata || {}),
        schemaVersion: normalized,
        versionedAt: this.now()
      })
    });
  }

  addHook(name, handler) {
    if (!this.hooks[name]) {
      throw this.createVersionError('UNKNOWN_VERSION_HOOK', { name });
    }

    if (typeof handler !== 'function') {
      throw this.createVersionError('INVALID_VERSION_HOOK_HANDLER', { name });
    }

    this.hooks[name].push(handler);

    return Object.freeze({
      name,
      count: this.hooks[name].length
    });
  }

  removeHook(name, handler) {
    if (!this.hooks[name]) return false;

    const index = this.hooks[name].indexOf(handler);

    if (index >= 0) {
      this.hooks[name].splice(index, 1);
      return true;
    }

    return false;
  }

  generateReport(payload = null) {
    this.touch('reportsGenerated');

    const version = payload ? this.resolveVersion(payload) : this.currentVersion;

    return Object.freeze({
      manager: this.name,
      currentVersion: this.currentVersion,
      schemaVersion: this.schemaVersion,
      minimumSupportedVersion: this.minimumSupportedVersion,
      maximumSupportedVersion: this.maximumSupportedVersion,
      inspectedVersion: version,
      inspectedVersionSupported: this.isSupported(version),
      inspectedVersionDeprecated: this.isDeprecated(version),
      inspectedVersionUnsupported: this.isUnsupported(version),
      registeredVersions: this.getRegisteredVersions(),
      supportedVersions: this.getSupportedVersions(),
      deprecatedVersions: this.getDeprecatedVersions(),
      unsupportedVersions: this.getUnsupportedVersions(),
      compatibilityRecords: Array.from(this.compatibilityMatrix.values()),
      statistics: this.getStatistics(),
      generatedAt: this.now()
    });
  }

  getStatistics() {
    return Object.freeze({ ...this.statistics });
  }

  getRegisteredVersions() {
    return Object.freeze(Array.from(this.versionRegistry.values()));
  }

  getSupportedVersions() {
    return Object.freeze(Array.from(this.supportedVersions.values()).sort(this.sortVersions()));
  }

  getDeprecatedVersions() {
    return Object.freeze(Array.from(this.deprecatedVersions.values()));
  }

  getUnsupportedVersions() {
    return Object.freeze(Array.from(this.unsupportedVersions.values()).sort(this.sortVersions()));
  }

  getVersionMetadata(version) {
    const normalized = this.normalizeVersion(version);
    return this.versionRegistry.get(normalized) || null;
  }

  /**
   * =========================================================================
   * INTERNALS
   * =========================================================================
   */

  updateVersionState(version, state, patch = {}) {
    const normalized = this.normalizeVersion(version);
    const existing =
      this.versionRegistry.get(normalized) ||
      this.registerVersion(normalized, { state });

    const updated = Object.freeze({
      ...existing,
      ...patch,
      state,
      metadata: Object.freeze({
        ...(existing.metadata || {}),
        ...(patch.metadata || {}),
        updatedAt: this.now()
      })
    });

    this.versionRegistry.set(normalized, updated);

    return updated;
  }

  normalizeVersion(version) {
    if (version === null || version === undefined || version === '') {
      return '0.0.0';
    }

    const raw = String(version).trim().replace(/^v/i, '');
    const parsed = this.parseVersion(raw);

    return [
      parsed.major,
      parsed.minor,
      parsed.patch
    ].join('.') + (parsed.prerelease ? `-${parsed.prerelease}` : '');
  }

  parseVersion(version) {
    const raw = String(version || '0.0.0').trim().replace(/^v/i, '');

    const match = raw.match(
      /^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/
    );

    if (!match) {
      throw this.createVersionError('INVALID_SEMANTIC_VERSION', {
        version
      });
    }

    return {
      major: Number(match[1] || 0),
      minor: Number(match[2] || 0),
      patch: Number(match[3] || 0),
      prerelease: match[4] || '',
      build: match[5] || ''
    };
  }

  compatibilityKey(sourceVersion, targetVersion) {
    return `${this.normalizeVersion(sourceVersion)}::${this.normalizeVersion(targetVersion)}`;
  }

  sortVersions() {
    return (a, b) => this.compareVersions(a, b);
  }

  immutableClone(value) {
    if (value === null || typeof value !== 'object') {
      return value;
    }

    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  async executeHooks(name, payload) {
    const handlers = this.hooks[name] || [];

    for (const handler of handlers) {
      this.statistics.hookExecutions++;
      await handler(Object.freeze({ ...payload }));
    }
  }

  touch(counterName) {
    if (counterName && this.statistics[counterName] !== undefined) {
      this.statistics[counterName]++;
    }

    this.statistics.lastOperationAt = this.now();
  }

  now() {
    return new Date().toISOString();
  }

  log(level, message, metadata = {}) {
    if (!this.logger) return;

    const entry = {
      component: this.name,
      message,
      metadata,
      timestamp: this.now()
    };

    if (typeof this.logger[level] === 'function') {
      this.logger[level](entry);
    } else if (typeof this.logger.log === 'function') {
      this.logger.log(entry);
    }
  }

  createVersionError(code, details = {}) {
    const error = new Error(code);
    error.name = 'EnterprisePersistenceVersionError';
    error.code = code;
    error.details = details;
    error.timestamp = this.now();
    return error;
  }
}

export default EnterprisePersistenceVersionManager;
export { EnterprisePersistenceVersionManager };