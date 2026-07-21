/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * DataSourceFactory.js
 *
 * Enterprise factory for creating, cloning, instancing, validating,
 * configuring and initializing datasource objects.
 */

export class DataSourceFactory {
  constructor({
    registry,
    providers = new Map(),
    adapters = new Map(),
    connectors = new Map(),
    builders = new Map(),
    plugins = [],
    encryptionService = null,
    credentialService = null,
    validationEngine = null,
    lifecycleManager = null,
    permissionResolver = null,
    metadataResolver = null,
    capabilityResolver = null,
    schemaResolver = null,
    defaultConfig = {},
  } = {}) {
    if (!registry) {
      throw new Error('[DataSourceFactory] registry is required.');
    }

    this.registry = registry;
    this.providers = providers;
    this.adapters = adapters;
    this.connectors = connectors;
    this.builders = builders;
    this.plugins = plugins;

    this.encryptionService = encryptionService;
    this.credentialService = credentialService;
    this.validationEngine = validationEngine;
    this.lifecycleManager = lifecycleManager;
    this.permissionResolver = permissionResolver;
    this.metadataResolver = metadataResolver;
    this.capabilityResolver = capabilityResolver;
    this.schemaResolver = schemaResolver;

    this.defaultConfig = Object.freeze({ ...defaultConfig });
  }

  registerProvider(type, provider) {
    this.#assertKey(type, 'provider type');
    this.providers.set(type, provider);
    return this;
  }

  registerAdapter(type, adapter) {
    this.#assertKey(type, 'adapter type');
    this.adapters.set(type, adapter);
    return this;
  }

  registerConnector(type, connector) {
    this.#assertKey(type, 'connector type');
    this.connectors.set(type, connector);
    return this;
  }

  registerBuilder(type, builder) {
    this.#assertKey(type, 'builder type');

    if (typeof builder !== 'function') {
      throw new Error('[DataSourceFactory] builder must be a function.');
    }

    this.builders.set(type, builder);
    return this;
  }

  use(plugin) {
    if (!plugin || typeof plugin !== 'object') {
      throw new Error('[DataSourceFactory] plugin must be an object.');
    }

    this.plugins.push(plugin);
    return this;
  }

  async create(definition = {}, options = {}) {
    const normalizedDefinition = this.#normalizeDefinition(definition);
    const context = this.#createContext(normalizedDefinition, options);

    await this.#runPluginHook('beforeCreate', context);

    const provider = this.#resolveProvider(context);
    const adapter = this.#resolveAdapter(context);
    const connector = this.#resolveConnector(context);

    const config = this.#mergeConfiguration(context.definition, options);
    const credentials = await this.#resolveCredentials(context.definition, options);
    const schema = await this.#resolveSchema(context.definition, config, options);
    const metadata = await this.#resolveMetadata(context.definition, options);
    const capabilities = await this.#resolveCapabilities(context.definition, provider, adapter, connector);
    const permissions = await this.#resolvePermissions(context.definition, options);

    const datasource = await this.#buildDataSource({
      context,
      provider,
      adapter,
      connector,
      config,
      credentials,
      schema,
      metadata,
      capabilities,
      permissions,
      options,
    });

    await this.#verifyCompatibility(datasource, context);
    await this.#validate(datasource, context);
    await this.#initializeLifecycle(datasource, context);
    await this.#registerDataSource(datasource, context);

    context.datasource = datasource;

    await this.#runPluginHook('afterCreate', context);

    return datasource;
  }

  async createFromTemplate(templateName, overrides = {}, options = {}) {
    this.#assertKey(templateName, 'template name');

    if (!this.registry.getTemplate) {
      throw new Error('[DataSourceFactory] registry does not support datasource templates.');
    }

    const template = this.registry.getTemplate(templateName);

    if (!template) {
      throw new Error(`[DataSourceFactory] datasource template not found: ${templateName}`);
    }

    return this.create(this.#deepMerge(template, overrides), {
      ...options,
      source: 'template',
      templateName,
    });
  }

  async createFromPreset(presetName, overrides = {}, options = {}) {
    this.#assertKey(presetName, 'preset name');

    if (!this.registry.getPreset) {
      throw new Error('[DataSourceFactory] registry does not support datasource presets.');
    }

    const preset = this.registry.getPreset(presetName);

    if (!preset) {
      throw new Error(`[DataSourceFactory] datasource preset not found: ${presetName}`);
    }

    return this.create(this.#deepMerge(preset, overrides), {
      ...options,
      source: 'preset',
      presetName,
    });
  }

  async clone(sourceDataSource, overrides = {}, options = {}) {
    if (!sourceDataSource) {
      throw new Error('[DataSourceFactory] source datasource is required for clone.');
    }

    const serialized = this.#serializeDataSource(sourceDataSource);

    const clonedDefinition = this.#deepMerge(serialized, {
      ...overrides,
      id: overrides.id || this.#generateId(serialized.type),
      metadata: {
        ...serialized.metadata,
        ...overrides.metadata,
        clonedFrom: serialized.id,
        clonedAt: new Date().toISOString(),
      },
    });

    return this.create(clonedDefinition, {
      ...options,
      source: 'clone',
      clonedFrom: serialized.id,
    });
  }

  async instance(sourceDataSource, runtimeOptions = {}) {
    if (!sourceDataSource) {
      throw new Error('[DataSourceFactory] source datasource is required for instancing.');
    }

    const serialized = this.#serializeDataSource(sourceDataSource);

    return this.create(
      {
        ...serialized,
        id: runtimeOptions.id || this.#generateId(serialized.type),
        metadata: {
          ...serialized.metadata,
          parentDataSourceId: serialized.id,
          instanceCreatedAt: new Date().toISOString(),
        },
      },
      {
        ...runtimeOptions,
        source: 'instance',
        parentDataSourceId: serialized.id,
        transient: runtimeOptions.transient ?? true,
      }
    );
  }

  builder(type) {
    this.#assertKey(type, 'datasource type');

    const factory = this;

    return {
      definition: { type },

      withId(id) {
        this.definition.id = id;
        return this;
      },

      withName(name) {
        this.definition.name = name;
        return this;
      },

      withProvider(provider) {
        this.definition.provider = provider;
        return this;
      },

      withAdapter(adapter) {
        this.definition.adapter = adapter;
        return this;
      },

      withConnector(connector) {
        this.definition.connector = connector;
        return this;
      },

      withConfig(config) {
        this.definition.config = factory.#deepMerge(this.definition.config || {}, config);
        return this;
      },

      withCredentials(credentials) {
        this.definition.credentials = credentials;
        return this;
      },

      withSchema(schema) {
        this.definition.schema = schema;
        return this;
      },

      withMetadata(metadata) {
        this.definition.metadata = factory.#deepMerge(this.definition.metadata || {}, metadata);
        return this;
      },

      withCapabilities(capabilities) {
        this.definition.capabilities = capabilities;
        return this;
      },

      withPermissions(permissions) {
        this.definition.permissions = permissions;
        return this;
      },

      async build(options = {}) {
        return factory.create(this.definition, options);
      },
    };
  }

  #normalizeDefinition(definition) {
    if (!definition || typeof definition !== 'object') {
      throw new Error('[DataSourceFactory] datasource definition must be an object.');
    }

    if (!definition.type) {
      throw new Error('[DataSourceFactory] datasource type is required.');
    }

    return {
      id: definition.id || this.#generateId(definition.type),
      name: definition.name || definition.id || definition.type,
      version: definition.version || '1.0.0',
      enabled: definition.enabled ?? true,
      provider: definition.provider || definition.type,
      adapter: definition.adapter || definition.type,
      connector: definition.connector || definition.type,
      config: definition.config || {},
      credentials: definition.credentials || null,
      schema: definition.schema || null,
      metadata: definition.metadata || {},
      capabilities: definition.capabilities || [],
      permissions: definition.permissions || [],
      lifecycle: definition.lifecycle || {},
      options: definition.options || {},
      type: definition.type,
    };
  }

  #createContext(definition, options) {
    return {
      factory: this,
      registry: this.registry,
      definition,
      options,
      datasource: null,
      createdAt: new Date().toISOString(),
    };
  }

  #resolveProvider(context) {
    const key = context.definition.provider;

    const provider =
      this.providers.get(key) ||
      this.registry.getProvider?.(key);

    if (!provider) {
      throw new Error(`[DataSourceFactory] provider not found: ${key}`);
    }

    return provider;
  }

  #resolveAdapter(context) {
    const key = context.definition.adapter;

    const adapter =
      this.adapters.get(key) ||
      this.registry.getAdapter?.(key);

    if (!adapter) {
      throw new Error(`[DataSourceFactory] adapter not found: ${key}`);
    }

    return adapter;
  }

  #resolveConnector(context) {
    const key = context.definition.connector;

    const connector =
      this.connectors.get(key) ||
      this.registry.getConnector?.(key);

    if (!connector) {
      throw new Error(`[DataSourceFactory] connector not found: ${key}`);
    }

    return connector;
  }

  #mergeConfiguration(definition, options) {
    return this.#deepMerge(
      this.defaultConfig,
      definition.config || {},
      definition.options || {},
      options.config || {}
    );
  }

  async #resolveCredentials(definition, options) {
    const credentials = options.credentials ?? definition.credentials;

    if (!credentials) {
      return null;
    }

    if (this.credentialService?.resolve) {
      return this.credentialService.resolve(credentials);
    }

    if (this.encryptionService?.decrypt && credentials.encrypted === true) {
      return this.encryptionService.decrypt(credentials);
    }

    return credentials;
  }

  async #resolveSchema(definition, config, options) {
    if (options.schema) {
      return options.schema;
    }

    if (definition.schema) {
      return definition.schema;
    }

    if (this.schemaResolver?.resolve) {
      return this.schemaResolver.resolve({
        type: definition.type,
        provider: definition.provider,
        adapter: definition.adapter,
        connector: definition.connector,
        config,
      });
    }

    return {
      version: definition.version,
      fields: [],
      indexes: [],
      relations: [],
      constraints: [],
    };
  }

  async #resolveMetadata(definition, options) {
    const baseMetadata = {
      id: definition.id,
      type: definition.type,
      name: definition.name,
      version: definition.version,
      createdAt: new Date().toISOString(),
      source: options.source || 'factory',
    };

    const externalMetadata = this.metadataResolver?.resolve
      ? await this.metadataResolver.resolve(definition, options)
      : {};

    return this.#deepMerge(baseMetadata, definition.metadata || {}, externalMetadata);
  }

  async #resolveCapabilities(definition, provider, adapter, connector) {
    const declared = Array.isArray(definition.capabilities)
      ? definition.capabilities
      : [];

    const resolved = this.capabilityResolver?.resolve
      ? await this.capabilityResolver.resolve({ definition, provider, adapter, connector })
      : [];

    return Array.from(new Set([
      ...declared,
      ...(provider.capabilities || []),
      ...(adapter.capabilities || []),
      ...(connector.capabilities || []),
      ...resolved,
    ]));
  }

  async #resolvePermissions(definition, options) {
    if (this.permissionResolver?.resolve) {
      return this.permissionResolver.resolve(definition, options);
    }

    return Array.isArray(definition.permissions)
      ? definition.permissions
      : [];
  }

  async #buildDataSource(payload) {
    const { context } = payload;
    const customBuilder =
      this.builders.get(context.definition.type) ||
      this.registry.getBuilder?.(context.definition.type);

    if (customBuilder) {
      return customBuilder(payload);
    }

    return {
      id: context.definition.id,
      type: context.definition.type,
      name: context.definition.name,
      version: context.definition.version,
      enabled: context.definition.enabled,

      provider: payload.provider,
      adapter: payload.adapter,
      connector: payload.connector,

      config: Object.freeze({ ...payload.config }),
      credentials: payload.credentials,
      schema: payload.schema,
      metadata: payload.metadata,
      capabilities: payload.capabilities,
      permissions: payload.permissions,

      lifecycle: {
        state: 'created',
        initialized: false,
        createdAt: payload.metadata.createdAt,
      },

      options: Object.freeze({
        ...context.definition.options,
        ...payload.options,
      }),
    };
  }

  async #verifyCompatibility(datasource, context) {
    const providerType = context.definition.provider;
    const adapterType = context.definition.adapter;
    const connectorType = context.definition.connector;

    const checks = [
      datasource.provider?.supportsAdapter?.(adapterType),
      datasource.provider?.supportsConnector?.(connectorType),
      datasource.adapter?.supportsProvider?.(providerType),
      datasource.connector?.supportsProvider?.(providerType),
      datasource.connector?.supportsAdapter?.(adapterType),
    ];

    const failed = checks.some((result) => result === false);

    if (failed) {
      throw new Error(
        `[DataSourceFactory] incompatible datasource composition: provider=${providerType}, adapter=${adapterType}, connector=${connectorType}`
      );
    }
  }

  async #validate(datasource, context) {
    if (this.validationEngine?.validate) {
      const result = await this.validationEngine.validate(datasource, context);

      if (result === false) {
        throw new Error(`[DataSourceFactory] validation failed for datasource: ${datasource.id}`);
      }

      if (result?.valid === false) {
        throw new Error(
          `[DataSourceFactory] validation failed for datasource ${datasource.id}: ${result.message || 'invalid datasource'}`
        );
      }
    }

    if (!datasource.id || !datasource.type || !datasource.provider || !datasource.adapter || !datasource.connector) {
      throw new Error('[DataSourceFactory] datasource is missing required enterprise properties.');
    }
  }

  async #initializeLifecycle(datasource, context) {
    if (this.lifecycleManager?.initialize) {
      await this.lifecycleManager.initialize(datasource, context);
    }

    datasource.lifecycle = {
      ...datasource.lifecycle,
      state: 'initialized',
      initialized: true,
      initializedAt: new Date().toISOString(),
    };
  }

  async #registerDataSource(datasource, context) {
    if (context.options.transient === true) {
      return;
    }

    if (this.registry.registerDataSource) {
      this.registry.registerDataSource(datasource);
      return;
    }

    if (this.registry.register) {
      this.registry.register(datasource.id, datasource);
      return;
    }

    throw new Error('[DataSourceFactory] registry does not expose a datasource registration API.');
  }

  async #runPluginHook(hookName, context) {
    for (const plugin of this.plugins) {
      if (typeof plugin[hookName] === 'function') {
        await plugin[hookName](context);
      }
    }
  }

  #serializeDataSource(datasource) {
    return {
      id: datasource.id,
      type: datasource.type,
      name: datasource.name,
      version: datasource.version,
      enabled: datasource.enabled,
      provider: datasource.provider?.type || datasource.provider?.id || datasource.type,
      adapter: datasource.adapter?.type || datasource.adapter?.id || datasource.type,
      connector: datasource.connector?.type || datasource.connector?.id || datasource.type,
      config: datasource.config || {},
      schema: datasource.schema || null,
      metadata: datasource.metadata || {},
      capabilities: datasource.capabilities || [],
      permissions: datasource.permissions || [],
      options: datasource.options || {},
    };
  }

  #deepMerge(...objects) {
    const result = {};

    for (const object of objects) {
      if (!object || typeof object !== 'object') continue;

      for (const [key, value] of Object.entries(object)) {
        if (Array.isArray(value)) {
          result[key] = [...value];
        } else if (value && typeof value === 'object') {
          result[key] = this.#deepMerge(result[key] || {}, value);
        } else {
          result[key] = value;
        }
      }
    }

    return result;
  }

  #generateId(type) {
    return `${type}_${crypto.randomUUID()}`;
  }

  #assertKey(value, label) {
    if (!value || typeof value !== 'string') {
      throw new Error(`[DataSourceFactory] ${label} must be a non-empty string.`);
    }
  }
}

export default DataSourceFactory;