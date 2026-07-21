// src/components/enterprise/scoring/core/ScoringEngineConfigurationManager.js

export class ScoringEngineConfigurationManager {
  constructor({
    registry,
    validator,
    schemaValidator,
    securityManager,
    auditManager,
    telemetryManager,
    metadataManager,
    lineageManager,
    notificationManager,
    diagnosticsManager,
    encryptionService,
    secretsResolver,
    policyManager,
    healthManager
  } = {}) {
    this.registry = registry;
    this.validator = validator;
    this.schemaValidator = schemaValidator;
    this.securityManager = securityManager;
    this.auditManager = auditManager;
    this.telemetryManager = telemetryManager;
    this.metadataManager = metadataManager;
    this.lineageManager = lineageManager;
    this.notificationManager = notificationManager;
    this.diagnosticsManager = diagnosticsManager;
    this.encryptionService = encryptionService;
    this.secretsResolver = secretsResolver;
    this.policyManager = policyManager;
    this.healthManager = healthManager;

    this.configurations = new Map();
    this.snapshots = new Map();
    this.schemas = new Map();
    this.featureFlags = new Map();
    this.versionIndex = new Map();

    this.lock = Promise.resolve();
  }

  async executeLocked(operation) {
    const previous = this.lock;
    let release;
    this.lock = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }

  async registerConfiguration(configuration) {
    return this.executeLocked(async () => {
      this.assertValidConfiguration(configuration);

      const resolved = await this.resolveSecureConfiguration(configuration);
      const validated = await this.validateConfiguration(resolved);
      const frozen = this.freezeConfiguration(validated);

      this.configurations.set(frozen.id, frozen);
      this.indexVersion(frozen);
      await this.emitGovernanceEvent("CONFIGURATION_REGISTERED", frozen);

      return frozen;
    });
  }

  async updateConfiguration(id, overrides = {}, context = {}) {
    return this.executeLocked(async () => {
      const current = this.getConfiguration(id);

      const merged = this.mergeConfigurations(current, overrides);
      const secured = await this.resolveSecureConfiguration(merged, context);
      const validated = await this.validateConfiguration(secured, context);
      const frozen = this.freezeConfiguration(validated);

      this.configurations.set(id, frozen);
      this.indexVersion(frozen);
      await this.emitGovernanceEvent("CONFIGURATION_UPDATED", frozen, context);

      return frozen;
    });
  }

  getConfiguration(id) {
    const configuration = this.configurations.get(id);

    if (!configuration) {
      throw new Error(`Scoring configuration not found: ${id}`);
    }

    return configuration;
  }

  getConfigurationByScope({ tenantId, namespace, environment, engineType }) {
    return [...this.configurations.values()].filter(configuration =>
      (!tenantId || configuration.tenantId === tenantId) &&
      (!namespace || configuration.namespace === namespace) &&
      (!environment || configuration.environment === environment) &&
      (!engineType || configuration.engineType === engineType)
    );
  }

  async createRuntimeConfiguration(id, runtimeOverrides = {}, context = {}) {
    const base = this.getConfiguration(id);
    const inherited = await this.applyInheritance(base, context);
    const merged = this.mergeConfigurations(inherited, runtimeOverrides);
    const secured = await this.resolveSecureConfiguration(merged, context);
    const validated = await this.validateConfiguration(secured, context);

    return this.freezeConfiguration({
      ...validated,
      runtime: true,
      generatedAt: new Date().toISOString()
    });
  }

  createSnapshot(id, snapshotId = crypto.randomUUID()) {
    const configuration = this.getConfiguration(id);
    const snapshot = this.freezeConfiguration({
      id: snapshotId,
      sourceConfigurationId: id,
      version: configuration.version,
      createdAt: new Date().toISOString(),
      configuration
    });

    this.snapshots.set(snapshotId, snapshot);
    return snapshot;
  }

  getSnapshot(snapshotId) {
    const snapshot = this.snapshots.get(snapshotId);

    if (!snapshot) {
      throw new Error(`Scoring configuration snapshot not found: ${snapshotId}`);
    }

    return snapshot;
  }

  registerSchema(type, schema) {
    if (!type || typeof type !== "string") {
      throw new Error("Schema type must be a non-empty string");
    }

    if (!schema || typeof schema !== "object") {
      throw new Error(`Invalid schema for type: ${type}`);
    }

    this.schemas.set(type, Object.freeze({ ...schema }));
  }

  setFeatureFlag(flag, value, scope = "global") {
    const key = `${scope}:${flag}`;
    this.featureFlags.set(key, Boolean(value));
  }

  isFeatureEnabled(flag, scope = "global") {
    return this.featureFlags.get(`${scope}:${flag}`) ?? this.featureFlags.get(`global:${flag}`) ?? false;
  }

  async applyInheritance(configuration, context = {}) {
    const chain = [];

    if (configuration.extends) {
      for (const parentId of configuration.extends) {
        chain.push(await this.applyInheritance(this.getConfiguration(parentId), context));
      }
    }

    return chain.reduce(
      (acc, parent) => this.mergeConfigurations(parent, acc),
      configuration
    );
  }

  mergeConfigurations(base, overrides) {
    if (!overrides || typeof overrides !== "object") {
      return base;
    }

    const merge = (left, right) => {
      if (Array.isArray(left) || Array.isArray(right)) {
        return right ?? left;
      }

      if (this.isPlainObject(left) && this.isPlainObject(right)) {
        return Object.keys({ ...left, ...right }).reduce((result, key) => {
          result[key] = merge(left[key], right[key]);
          return result;
        }, {});
      }

      return right !== undefined ? right : left;
    };

    return merge(base, overrides);
  }

  async validateConfiguration(configuration, context = {}) {
    if (this.schemaValidator && configuration.schemaType) {
      const schema = this.schemas.get(configuration.schemaType);

      if (schema) {
        await this.schemaValidator.validate(configuration, schema, context);
      }
    }

    if (this.validator) {
      await this.validator.validate(configuration, context);
    }

    this.validateSemanticVersion(configuration.version);
    this.validateCompatibility(configuration);

    return configuration;
  }

  validateCompatibility(configuration) {
    if (!configuration.compatibility) {
      return true;
    }

    const { minPlatformVersion, supportedEngineTypes } = configuration.compatibility;

    if (supportedEngineTypes && !supportedEngineTypes.includes(configuration.engineType)) {
      throw new Error(`Configuration ${configuration.id} is not compatible with engine type ${configuration.engineType}`);
    }

    if (minPlatformVersion && typeof minPlatformVersion !== "string") {
      throw new Error(`Invalid minPlatformVersion for configuration ${configuration.id}`);
    }

    return true;
  }

  validateSemanticVersion(version) {
    if (!/^\d+\.\d+\.\d+$/.test(version)) {
      throw new Error(`Invalid semantic version: ${version}`);
    }
  }

  async resolveSecureConfiguration(configuration, context = {}) {
    let resolved = { ...configuration };

    if (this.secretsResolver) {
      resolved = await this.secretsResolver.resolve(resolved, context);
    }

    if (this.encryptionService) {
      resolved = await this.encryptionService.decryptConfiguration(resolved, context);
    }

    if (this.policyManager) {
      resolved = await this.policyManager.injectPolicies(resolved, context);
    }

    if (this.securityManager) {
      await this.securityManager.enforceConfigurationAccess(resolved, context);
    }

    return resolved;
  }

  assertValidConfiguration(configuration) {
    if (!configuration || typeof configuration !== "object") {
      throw new Error("Scoring configuration must be an object");
    }

    const required = ["id", "version", "scope", "engineType"];

    for (const field of required) {
      if (!configuration[field]) {
        throw new Error(`Missing required scoring configuration field: ${field}`);
      }
    }
  }

  indexVersion(configuration) {
    const key = `${configuration.id}:${configuration.version}`;
    this.versionIndex.set(key, configuration);
  }

  getVersion(id, version) {
    const configuration = this.versionIndex.get(`${id}:${version}`);

    if (!configuration) {
      throw new Error(`Configuration version not found: ${id}@${version}`);
    }

    return configuration;
  }

  freezeConfiguration(configuration) {
    const deepFreeze = value => {
      if (value && typeof value === "object" && !Object.isFrozen(value)) {
        Object.freeze(value);
        Object.values(value).forEach(deepFreeze);
      }

      return value;
    };

    return deepFreeze(structuredClone(configuration));
  }

  isPlainObject(value) {
    return value !== null && typeof value === "object" && value.constructor === Object;
  }

  async emitGovernanceEvent(type, configuration, context = {}) {
    const event = {
      type,
      configurationId: configuration.id,
      version: configuration.version,
      scope: configuration.scope,
      tenantId: configuration.tenantId,
      namespace: configuration.namespace,
      environment: configuration.environment,
      engineType: configuration.engineType,
      timestamp: new Date().toISOString(),
      context
    };

    await Promise.all([
      this.auditManager?.record?.(event),
      this.telemetryManager?.track?.(event),
      this.metadataManager?.attach?.(configuration.id, event),
      this.lineageManager?.record?.(event),
      this.notificationManager?.publish?.(event),
      this.diagnosticsManager?.capture?.(event),
      this.healthManager?.signal?.(event)
    ]);
  }

  createExtensionApi() {
    return Object.freeze({
      registerConfiguration: this.registerConfiguration.bind(this),
      updateConfiguration: this.updateConfiguration.bind(this),
      getConfiguration: this.getConfiguration.bind(this),
      getConfigurationByScope: this.getConfigurationByScope.bind(this),
      createRuntimeConfiguration: this.createRuntimeConfiguration.bind(this),
      createSnapshot: this.createSnapshot.bind(this),
      getSnapshot: this.getSnapshot.bind(this),
      registerSchema: this.registerSchema.bind(this),
      setFeatureFlag: this.setFeatureFlag.bind(this),
      isFeatureEnabled: this.isFeatureEnabled.bind(this)
    });
  }
}

export default ScoringEngineConfigurationManager;