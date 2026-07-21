/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceConfigurationManager.js
 * Path: src/components/enterprise/data/core/
 *
 * Enterprise manager for Data Source configuration.
 */

class DataSourceConfigurationManager {
  constructor({
    registry = null,
    providerManager = null,
    adapterManager = null,
    connectorManager = null,
    encryptionService = null,
    secretManager = null,
    auditService = null,
    eventBus = null,
    logger = console,
    environment = 'development',
    tenantId = null,
    organizationId = null,
    workspaceId = null
  } = {}) {
    this.registry = registry;
    this.providerManager = providerManager;
    this.adapterManager = adapterManager;
    this.connectorManager = connectorManager;
    this.encryptionService = encryptionService;
    this.secretManager = secretManager;
    this.auditService = auditService;
    this.eventBus = eventBus;
    this.logger = logger;

    this.environment = environment;
    this.tenantId = tenantId;
    this.organizationId = organizationId;
    this.workspaceId = workspaceId;

    this.configurations = new Map();
    this.schemas = new Map();
    this.templates = new Map();
    this.cache = new Map();
    this.versions = new Map();
    this.rollbackStack = new Map();
    this.listeners = new Map();

    this.globalConfiguration = {};
    this.environmentConfigurations = new Map();
    this.tenantConfigurations = new Map();
    this.organizationConfigurations = new Map();
    this.workspaceConfigurations = new Map();
    this.profileConfigurations = new Map();
    this.runtimeConfigurations = new Map();

    this.defaultSchema = this.createDefaultSchema();
    this.lifecycleState = 'initialized';
  }

  initialize(initialConfiguration = {}) {
    this.lifecycleState = 'initializing';

    this.globalConfiguration = this.normalizeConfiguration(initialConfiguration.global || {});
    this.registerSchema('default', this.defaultSchema);

    if (initialConfiguration.environments) {
      Object.entries(initialConfiguration.environments).forEach(([key, value]) => {
        this.setEnvironmentConfiguration(key, value);
      });
    }

    if (initialConfiguration.templates) {
      Object.entries(initialConfiguration.templates).forEach(([key, value]) => {
        this.registerTemplate(key, value);
      });
    }

    this.lifecycleState = 'ready';
    this.emitEvent('configuration.manager.ready', {
      environment: this.environment,
      tenantId: this.tenantId,
      organizationId: this.organizationId,
      workspaceId: this.workspaceId
    });

    return this;
  }

  createDefaultSchema() {
    return {
      type: 'object',
      required: ['id', 'type'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        type: { type: 'string' },
        provider: { type: 'object' },
        adapter: { type: 'object' },
        connector: { type: 'object' },
        authentication: { type: 'object' },
        authorization: { type: 'object' },
        ssl: { type: 'object' },
        proxy: { type: 'object' },
        metadata: { type: 'object' },
        cache: { type: 'object' },
        runtime: { type: 'object' },
        credentials: { type: 'object' },
        secrets: { type: 'object' },
        version: { type: 'string' }
      }
    };
  }

  registerConfiguration(id, configuration, options = {}) {
    this.assertValidId(id);

    const normalized = this.normalizeConfiguration({
      ...configuration,
      id: configuration.id || id
    });

    const schemaName = options.schema || normalized.schema || 'default';
    this.validateConfiguration(normalized, schemaName);

    const secured = this.secureConfiguration(normalized);

    this.configurations.set(id, secured);
    this.createVersion(id, secured, 'register');

    this.invalidateCache(id);
    this.audit('configuration.registered', { id });
    this.emitEvent('configuration.registered', { id, configuration: this.safeView(secured) });

    return this.getConfiguration(id);
  }

  updateConfiguration(id, patch = {}, options = {}) {
    this.assertValidId(id);

    const current = this.configurations.get(id);
    if (!current) {
      throw new Error(`Configuration "${id}" does not exist.`);
    }

    const merged = this.mergeConfigurations(current, patch);
    const normalized = this.normalizeConfiguration(merged);
    const schemaName = options.schema || normalized.schema || 'default';

    this.validateConfiguration(normalized, schemaName);

    const secured = this.secureConfiguration(normalized);

    this.rollbackStack.set(id, current);
    this.configurations.set(id, secured);
    this.createVersion(id, secured, 'update');

    this.invalidateCache(id);
    this.propagateLiveUpdate(id, secured);

    this.audit('configuration.updated', { id });
    this.emitEvent('configuration.updated', { id, configuration: this.safeView(secured) });

    return this.getConfiguration(id);
  }

  removeConfiguration(id) {
    this.assertValidId(id);

    const existing = this.configurations.get(id);
    if (!existing) {
      return false;
    }

    this.rollbackStack.set(id, existing);
    this.configurations.delete(id);
    this.cache.delete(id);

    this.audit('configuration.removed', { id });
    this.emitEvent('configuration.removed', { id });

    return true;
  }

  getConfiguration(id, context = {}) {
    this.assertValidId(id);

    const cacheKey = this.createCacheKey(id, context);
    if (this.cache.has(cacheKey)) {
      return this.clone(this.cache.get(cacheKey));
    }

    const base = this.configurations.get(id);
    if (!base) {
      throw new Error(`Configuration "${id}" not found.`);
    }

    const resolved = this.resolveConfiguration(base, context);
    const hydrated = this.resolveCredentialReferences(resolved);

    this.cache.set(cacheKey, hydrated);

    return this.clone(hydrated);
  }

  resolveConfiguration(configuration, context = {}) {
    const env = context.environment || this.environment;
    const tenantId = context.tenantId || this.tenantId;
    const organizationId = context.organizationId || this.organizationId;
    const workspaceId = context.workspaceId || this.workspaceId;
    const profile = context.profile || configuration.profile;

    const layers = [
      this.globalConfiguration,
      this.environmentConfigurations.get(env),
      tenantId ? this.tenantConfigurations.get(tenantId) : null,
      organizationId ? this.organizationConfigurations.get(organizationId) : null,
      workspaceId ? this.workspaceConfigurations.get(workspaceId) : null,
      profile ? this.profileConfigurations.get(profile) : null,
      configuration,
      this.runtimeConfigurations.get(configuration.id)
    ].filter(Boolean);

    return layers.reduce((acc, layer) => this.mergeConfigurations(acc, layer), {});
  }

  setGlobalConfiguration(configuration) {
    this.globalConfiguration = this.normalizeConfiguration(configuration);
    this.invalidateAllCache();
    this.emitEvent('configuration.global.updated', {
      configuration: this.safeView(this.globalConfiguration)
    });
  }

  setEnvironmentConfiguration(environment, configuration) {
    this.environmentConfigurations.set(environment, this.normalizeConfiguration(configuration));
    this.invalidateAllCache();
    this.emitEvent('configuration.environment.updated', { environment });
  }

  setTenantConfiguration(tenantId, configuration) {
    this.tenantConfigurations.set(tenantId, this.normalizeConfiguration(configuration));
    this.invalidateAllCache();
    this.emitEvent('configuration.tenant.updated', { tenantId });
  }

  setOrganizationConfiguration(organizationId, configuration) {
    this.organizationConfigurations.set(organizationId, this.normalizeConfiguration(configuration));
    this.invalidateAllCache();
    this.emitEvent('configuration.organization.updated', { organizationId });
  }

  setWorkspaceConfiguration(workspaceId, configuration) {
    this.workspaceConfigurations.set(workspaceId, this.normalizeConfiguration(configuration));
    this.invalidateAllCache();
    this.emitEvent('configuration.workspace.updated', { workspaceId });
  }

  setProfileConfiguration(profile, configuration) {
    this.profileConfigurations.set(profile, this.normalizeConfiguration(configuration));
    this.invalidateAllCache();
    this.emitEvent('configuration.profile.updated', { profile });
  }

  setRuntimeConfiguration(configurationId, configuration) {
    this.runtimeConfigurations.set(configurationId, this.normalizeConfiguration(configuration));
    this.invalidateCache(configurationId);
    this.propagateLiveUpdate(configurationId, configuration);
    this.emitEvent('configuration.runtime.updated', { configurationId });
  }

  hotReload(id, configuration) {
    const updated = this.updateConfiguration(id, configuration, { hotReload: true });

    this.emitEvent('configuration.hotReloaded', {
      id,
      configuration: this.safeView(updated)
    });

    return updated;
  }

  rollback(id) {
    this.assertValidId(id);

    const previous = this.rollbackStack.get(id);
    if (!previous) {
      throw new Error(`No rollback configuration available for "${id}".`);
    }

    this.configurations.set(id, previous);
    this.createVersion(id, previous, 'rollback');
    this.invalidateCache(id);

    this.audit('configuration.rollback', { id });
    this.emitEvent('configuration.rollback', { id });

    return this.getConfiguration(id);
  }

  registerSchema(name, schema) {
    this.assertValidId(name);

    if (!schema || typeof schema !== 'object') {
      throw new Error('Configuration schema must be an object.');
    }

    this.schemas.set(name, this.clone(schema));
    this.emitEvent('configuration.schema.registered', { name });
  }

  validateConfiguration(configuration, schemaName = 'default') {
    const schema = this.schemas.get(schemaName);
    if (!schema) {
      throw new Error(`Configuration schema "${schemaName}" not registered.`);
    }

    if (schema.required) {
      schema.required.forEach((field) => {
        if (configuration[field] === undefined || configuration[field] === null) {
          throw new Error(`Configuration validation failed: missing required field "${field}".`);
        }
      });
    }

    if (schema.properties) {
      Object.entries(schema.properties).forEach(([field, rule]) => {
        if (configuration[field] !== undefined) {
          this.validateFieldType(field, configuration[field], rule.type);
        }
      });
    }

    return true;
  }

  validateFieldType(field, value, expectedType) {
    if (!expectedType) return;

    const actualType = Array.isArray(value) ? 'array' : typeof value;

    if (expectedType !== actualType) {
      throw new Error(
        `Configuration validation failed: field "${field}" expected "${expectedType}", received "${actualType}".`
      );
    }
  }

  registerTemplate(name, template) {
    this.assertValidId(name);

    this.templates.set(name, this.normalizeConfiguration(template));
    this.emitEvent('configuration.template.registered', { name });
  }

  createFromTemplate(name, id, overrides = {}) {
    const template = this.templates.get(name);

    if (!template) {
      throw new Error(`Configuration template "${name}" not found.`);
    }

    const configuration = this.mergeConfigurations(template, overrides);

    return this.registerConfiguration(id, {
      ...configuration,
      id
    });
  }

  exportConfiguration(id, options = {}) {
    const configuration = this.getConfiguration(id, options.context || {});
    const payload = options.includeSensitive
      ? configuration
      : this.safeView(configuration);

    return {
      exportedAt: new Date().toISOString(),
      environment: this.environment,
      configuration: payload,
      versions: this.versions.get(id) || []
    };
  }

  importConfiguration(payload, options = {}) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid configuration import payload.');
    }

    const configuration = payload.configuration || payload;
    const id = options.id || configuration.id;

    if (!id) {
      throw new Error('Imported configuration requires an id.');
    }

    return this.registerConfiguration(id, configuration, options);
  }

  mergeConfigurations(base = {}, override = {}) {
    const output = this.clone(base);

    Object.entries(override || {}).forEach(([key, value]) => {
      if (value === undefined) return;

      if (this.isPlainObject(value) && this.isPlainObject(output[key])) {
        output[key] = this.mergeConfigurations(output[key], value);
        return;
      }

      if (Array.isArray(value)) {
        output[key] = [...value];
        return;
      }

      output[key] = value;
    });

    return output;
  }

  normalizeConfiguration(configuration = {}) {
    const normalized = this.clone(configuration);

    normalized.metadata = normalized.metadata || {};
    normalized.runtime = normalized.runtime || {};
    normalized.cache = normalized.cache || {};
    normalized.security = normalized.security || {};
    normalized.version = normalized.version || '1.0.0';

    if (normalized.ssl || normalized.tls) {
      normalized.ssl = {
        enabled: true,
        ...(normalized.ssl || {}),
        ...(normalized.tls || {})
      };
      delete normalized.tls;
    }

    return normalized;
  }

  secureConfiguration(configuration) {
    const cloned = this.clone(configuration);

    if (this.encryptionService && cloned.credentials) {
      cloned.credentials = this.encryptionService.encrypt(cloned.credentials);
      cloned.__encryptedCredentials = true;
    }

    if (cloned.secrets && this.secretManager) {
      cloned.secrets = Object.entries(cloned.secrets).reduce((acc, [key, value]) => {
        acc[key] = this.secretManager.createReference
          ? this.secretManager.createReference(value)
          : value;
        return acc;
      }, {});
    }

    return cloned;
  }

  resolveCredentialReferences(configuration) {
    const cloned = this.clone(configuration);

    if (this.encryptionService && cloned.__encryptedCredentials && cloned.credentials) {
      cloned.credentials = this.encryptionService.decrypt(cloned.credentials);
      delete cloned.__encryptedCredentials;
    }

    if (this.secretManager && cloned.secrets) {
      cloned.secrets = Object.entries(cloned.secrets).reduce((acc, [key, value]) => {
        acc[key] = this.secretManager.resolve
          ? this.secretManager.resolve(value)
          : value;
        return acc;
      }, {});
    }

    return cloned;
  }

  createVersion(id, configuration, action) {
    const current = this.versions.get(id) || [];

    current.push({
      version: configuration.version || `v${current.length + 1}`,
      action,
      timestamp: new Date().toISOString(),
      snapshot: this.safeView(configuration)
    });

    this.versions.set(id, current);
  }

  getVersionHistory(id) {
    return this.clone(this.versions.get(id) || []);
  }

  createCacheKey(id, context = {}) {
    return JSON.stringify({
      id,
      environment: context.environment || this.environment,
      tenantId: context.tenantId || this.tenantId,
      organizationId: context.organizationId || this.organizationId,
      workspaceId: context.workspaceId || this.workspaceId,
      profile: context.profile || null
    });
  }

  invalidateCache(id) {
    [...this.cache.keys()].forEach((key) => {
      if (key.includes(`"id":"${id}"`)) {
        this.cache.delete(key);
      }
    });
  }

  invalidateAllCache() {
    this.cache.clear();
  }

  propagateLiveUpdate(id, configuration) {
    if (this.registry?.updateConfiguration) {
      this.registry.updateConfiguration(id, configuration);
    }

    if (this.providerManager?.onConfigurationUpdated) {
      this.providerManager.onConfigurationUpdated(id, configuration);
    }

    if (this.adapterManager?.onConfigurationUpdated) {
      this.adapterManager.onConfigurationUpdated(id, configuration);
    }

    if (this.connectorManager?.onConfigurationUpdated) {
      this.connectorManager.onConfigurationUpdated(id, configuration);
    }
  }

  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(handler);

    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    if (this.listeners.has(eventName)) {
      this.listeners.get(eventName).delete(handler);
    }
  }

  emitEvent(eventName, payload = {}) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }

    if (this.listeners.has(eventName)) {
      this.listeners.get(eventName).forEach((handler) => handler(payload));
    }
  }

  audit(action, payload = {}) {
    const auditPayload = {
      action,
      payload,
      timestamp: new Date().toISOString(),
      environment: this.environment,
      tenantId: this.tenantId,
      organizationId: this.organizationId,
      workspaceId: this.workspaceId
    };

    if (this.auditService?.record) {
      this.auditService.record(auditPayload);
    }
  }

  safeView(configuration) {
    const cloned = this.clone(configuration);

    ['password', 'token', 'secret', 'apiKey', 'privateKey'].forEach((key) => {
      this.maskRecursive(cloned, key);
    });

    if (cloned.credentials) {
      cloned.credentials = '[PROTECTED]';
    }

    if (cloned.secrets) {
      cloned.secrets = '[PROTECTED]';
    }

    return cloned;
  }

  maskRecursive(target, sensitiveKey) {
    if (!target || typeof target !== 'object') return;

    Object.keys(target).forEach((key) => {
      if (key.toLowerCase() === sensitiveKey.toLowerCase()) {
        target[key] = '[PROTECTED]';
      } else if (typeof target[key] === 'object') {
        this.maskRecursive(target[key], sensitiveKey);
      }
    });
  }

  assertValidId(id) {
    if (!id || typeof id !== 'string') {
      throw new Error('A valid string id is required.');
    }
  }

  isPlainObject(value) {
    return (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.prototype.toString.call(value) === '[object Object]'
    );
  }

  clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  getState() {
    return {
      lifecycleState: this.lifecycleState,
      environment: this.environment,
      configurations: this.configurations.size,
      schemas: this.schemas.size,
      templates: this.templates.size,
      cacheEntries: this.cache.size
    };
  }
}

export default DataSourceConfigurationManager;