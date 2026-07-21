/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * DataSourceRegistry
 *
 * Enterprise registry for datasource definitions, providers, adapters,
 * connectors, capabilities, metadata, lifecycle, health, dependency graph,
 * events, permissions, validation, aliases, versioning and compatibility.
 */

export class DataSourceRegistry {
  constructor(options = {}) {
    this.registry = new Map();
    this.aliases = new Map();
    this.providers = new Map();
    this.adapters = new Map();
    this.connectors = new Map();

    this.categories = new Map();
    this.tags = new Map();
    this.dependencies = new Map();
    this.dependents = new Map();

    this.events = new Map();
    this.hooks = {
      beforeRegister: [],
      afterRegister: [],
      beforeRemove: [],
      afterRemove: [],
      beforeUpdate: [],
      afterUpdate: [],
      beforeEnable: [],
      afterEnable: [],
      beforeDisable: [],
      afterDisable: []
    };

    this.version = options.version || "1.0.0";
    this.encryption = options.encryption || null;
    this.clock = options.clock || (() => new Date().toISOString());
    this.strict = options.strict !== false;

    this.statistics = {
      registered: 0,
      removed: 0,
      updated: 0,
      enabled: 0,
      disabled: 0,
      failedValidations: 0,
      healthChecks: 0,
      heartbeats: 0,
      emittedEvents: 0
    };
  }

  register(dataSource) {
    const normalized = this.#normalizeDataSource(dataSource);

    this.#executeHooks("beforeRegister", normalized);

    this.#assertValidDataSource(normalized);
    this.#assertUnique(normalized);
    this.#assertProviderCompatibility(normalized);
    this.#assertAdapterCompatibility(normalized);

    this.registry.set(normalized.id, normalized);
    this.#indexDataSource(normalized);
    this.#registerDependencies(normalized);

    this.statistics.registered += 1;

    this.#emit("datasource:registered", {
      id: normalized.id,
      type: normalized.type,
      provider: normalized.provider,
      adapter: normalized.adapter
    });

    this.#executeHooks("afterRegister", normalized);

    return this.get(normalized.id);
  }

  remove(idOrAlias) {
    const dataSource = this.#resolve(idOrAlias);

    this.#executeHooks("beforeRemove", dataSource);
    this.#assertRemovable(dataSource);

    this.registry.delete(dataSource.id);
    this.#removeIndexes(dataSource);
    this.#removeDependencies(dataSource);

    this.statistics.removed += 1;

    this.#emit("datasource:removed", {
      id: dataSource.id,
      type: dataSource.type
    });

    this.#executeHooks("afterRemove", dataSource);

    return true;
  }

  update(idOrAlias, patch = {}) {
    const current = this.#resolve(idOrAlias);

    this.#executeHooks("beforeUpdate", current, patch);

    const merged = this.#normalizeDataSource({
      ...current,
      ...patch,
      id: current.id,
      metadata: {
        ...current.metadata,
        ...(patch.metadata || {})
      },
      configuration: {
        ...current.configuration,
        ...(patch.configuration || {})
      },
      options: {
        ...current.options,
        ...(patch.options || {})
      },
      permissions: {
        ...current.permissions,
        ...(patch.permissions || {})
      },
      capabilities: Array.from(
        new Set([
          ...(current.capabilities || []),
          ...(patch.capabilities || [])
        ])
      ),
      tags: Array.from(
        new Set([
          ...(current.tags || []),
          ...(patch.tags || [])
        ])
      ),
      version: patch.version || current.version,
      updatedAt: this.clock()
    });

    this.#removeIndexes(current);
    this.#removeDependencies(current);

    this.#assertValidDataSource(merged);
    this.#assertProviderCompatibility(merged);
    this.#assertAdapterCompatibility(merged);

    this.registry.set(merged.id, merged);
    this.#indexDataSource(merged);
    this.#registerDependencies(merged);

    this.statistics.updated += 1;

    this.#emit("datasource:updated", {
      id: merged.id,
      previousVersion: current.version,
      currentVersion: merged.version
    });

    this.#executeHooks("afterUpdate", merged, current);

    return this.get(merged.id);
  }

  get(idOrAlias) {
    return this.#clone(this.#resolve(idOrAlias));
  }

  has(idOrAlias) {
    try {
      this.#resolve(idOrAlias);
      return true;
    } catch {
      return false;
    }
  }

  list(filters = {}) {
    let result = Array.from(this.registry.values());

    if (filters.type) {
      result = result.filter((item) => item.type === filters.type);
    }

    if (filters.category) {
      result = result.filter((item) => item.category === filters.category);
    }

    if (filters.provider) {
      result = result.filter((item) => item.provider === filters.provider);
    }

    if (filters.adapter) {
      result = result.filter((item) => item.adapter === filters.adapter);
    }

    if (filters.status) {
      result = result.filter((item) => item.status === filters.status);
    }

    if (filters.enabled !== undefined) {
      result = result.filter((item) => item.enabled === Boolean(filters.enabled));
    }

    if (filters.tag) {
      result = result.filter((item) => item.tags.includes(filters.tag));
    }

    if (filters.capability) {
      result = result.filter((item) =>
        item.capabilities.includes(filters.capability)
      );
    }

    if (filters.permission) {
      result = result.filter((item) =>
        Boolean(item.permissions?.[filters.permission])
      );
    }

    return this.#clone(result);
  }

  search(query = "") {
    const normalizedQuery = String(query).trim().toLowerCase();

    if (!normalizedQuery) {
      return this.list();
    }

    return this.#clone(
      Array.from(this.registry.values()).filter((item) => {
        const searchable = [
          item.id,
          item.name,
          item.description,
          item.type,
          item.category,
          item.provider,
          item.adapter,
          ...item.tags,
          ...item.aliases,
          ...item.capabilities
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedQuery);
      })
    );
  }

  enable(idOrAlias) {
    const current = this.#resolve(idOrAlias);

    this.#executeHooks("beforeEnable", current);

    const updated = {
      ...current,
      enabled: true,
      status: "enabled",
      updatedAt: this.clock()
    };

    this.registry.set(updated.id, updated);
    this.statistics.enabled += 1;

    this.#emit("datasource:enabled", { id: updated.id });
    this.#executeHooks("afterEnable", updated);

    return this.get(updated.id);
  }

  disable(idOrAlias, reason = null) {
    const current = this.#resolve(idOrAlias);

    this.#executeHooks("beforeDisable", current);

    const updated = {
      ...current,
      enabled: false,
      status: "disabled",
      disabledReason: reason,
      updatedAt: this.clock()
    };

    this.registry.set(updated.id, updated);
    this.statistics.disabled += 1;

    this.#emit("datasource:disabled", {
      id: updated.id,
      reason
    });

    this.#executeHooks("afterDisable", updated);

    return this.get(updated.id);
  }

  registerProvider(provider) {
    this.#assertRegistryEntity(provider, "provider");

    this.providers.set(provider.id, {
      id: provider.id,
      name: provider.name,
      version: provider.version || "1.0.0",
      supportedTypes: provider.supportedTypes || [],
      capabilities: provider.capabilities || [],
      validate: provider.validate || null,
      metadata: provider.metadata || {},
      registeredAt: this.clock()
    });

    this.#emit("provider:registered", { id: provider.id });

    return this.getProvider(provider.id);
  }

  registerAdapter(adapter) {
    this.#assertRegistryEntity(adapter, "adapter");

    this.adapters.set(adapter.id, {
      id: adapter.id,
      name: adapter.name,
      version: adapter.version || "1.0.0",
      supportedTypes: adapter.supportedTypes || [],
      capabilities: adapter.capabilities || [],
      connect: adapter.connect || null,
      disconnect: adapter.disconnect || null,
      healthCheck: adapter.healthCheck || null,
      metadata: adapter.metadata || {},
      registeredAt: this.clock()
    });

    this.#emit("adapter:registered", { id: adapter.id });

    return this.getAdapter(adapter.id);
  }

  registerConnector(connector) {
    this.#assertRegistryEntity(connector, "connector");

    this.connectors.set(connector.id, {
      id: connector.id,
      name: connector.name,
      version: connector.version || "1.0.0",
      provider: connector.provider || null,
      adapter: connector.adapter || null,
      capabilities: connector.capabilities || [],
      metadata: connector.metadata || {},
      registeredAt: this.clock()
    });

    this.#emit("connector:registered", { id: connector.id });

    return this.getConnector(connector.id);
  }

  getProvider(id) {
    if (!this.providers.has(id)) {
      throw new Error(`Provider not found: ${id}`);
    }

    return this.#clone(this.providers.get(id));
  }

  getAdapter(id) {
    if (!this.adapters.has(id)) {
      throw new Error(`Adapter not found: ${id}`);
    }

    return this.#clone(this.adapters.get(id));
  }

  getConnector(id) {
    if (!this.connectors.has(id)) {
      throw new Error(`Connector not found: ${id}`);
    }

    return this.#clone(this.connectors.get(id));
  }

  validate(idOrAlias) {
    const dataSource = this.#resolve(idOrAlias);

    try {
      this.#assertValidDataSource(dataSource);
      this.#assertProviderCompatibility(dataSource);
      this.#assertAdapterCompatibility(dataSource);

      return {
        valid: true,
        datasourceId: dataSource.id,
        errors: []
      };
    } catch (error) {
      this.statistics.failedValidations += 1;

      return {
        valid: false,
        datasourceId: dataSource.id,
        errors: [error.message]
      };
    }
  }

  heartbeat(idOrAlias, payload = {}) {
    const current = this.#resolve(idOrAlias);

    const updated = {
      ...current,
      heartbeat: {
        lastSeenAt: this.clock(),
        payload
      },
      status: current.enabled ? "active" : "disabled",
      updatedAt: this.clock()
    };

    this.registry.set(updated.id, updated);
    this.statistics.heartbeats += 1;

    this.#emit("datasource:heartbeat", {
      id: updated.id,
      status: updated.status,
      payload
    });

    return this.get(updated.id);
  }

  updateHealth(idOrAlias, health = {}) {
    const current = this.#resolve(idOrAlias);

    const normalizedHealth = {
      status: health.status || "unknown",
      latencyMs: Number.isFinite(health.latencyMs) ? health.latencyMs : null,
      checkedAt: this.clock(),
      message: health.message || null,
      details: health.details || {}
    };

    const updated = {
      ...current,
      health: normalizedHealth,
      status: normalizedHealth.status === "healthy" ? "active" : "degraded",
      updatedAt: this.clock()
    };

    this.registry.set(updated.id, updated);
    this.statistics.healthChecks += 1;

    this.#emit("datasource:health", {
      id: updated.id,
      health: normalizedHealth
    });

    return this.get(updated.id);
  }

  getDependencyGraph() {
    return this.#clone({
      dependencies: Object.fromEntries(this.dependencies),
      dependents: Object.fromEntries(this.dependents)
    });
  }

  getDependencies(idOrAlias) {
    const dataSource = this.#resolve(idOrAlias);
    return this.#clone(this.dependencies.get(dataSource.id) || []);
  }

  getDependents(idOrAlias) {
    const dataSource = this.#resolve(idOrAlias);
    return this.#clone(this.dependents.get(dataSource.id) || []);
  }

  getStatistics() {
    return this.#clone({
      ...this.statistics,
      total: this.registry.size,
      providers: this.providers.size,
      adapters: this.adapters.size,
      connectors: this.connectors.size,
      categories: this.categories.size,
      tags: this.tags.size,
      aliases: this.aliases.size
    });
  }

  on(eventName, handler) {
    if (typeof handler !== "function") {
      throw new Error("Event handler must be a function");
    }

    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }

    this.events.get(eventName).add(handler);

    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    if (!this.events.has(eventName)) {
      return false;
    }

    return this.events.get(eventName).delete(handler);
  }

  addHook(name, handler) {
    if (!this.hooks[name]) {
      throw new Error(`Unsupported hook: ${name}`);
    }

    if (typeof handler !== "function") {
      throw new Error("Hook handler must be a function");
    }

    this.hooks[name].push(handler);

    return () => {
      this.hooks[name] = this.hooks[name].filter((item) => item !== handler);
    };
  }

  exportRegistry() {
    return this.#clone({
      version: this.version,
      exportedAt: this.clock(),
      datasources: Array.from(this.registry.values()),
      providers: Array.from(this.providers.values()),
      adapters: Array.from(this.adapters.values()),
      connectors: Array.from(this.connectors.values())
    });
  }

  importRegistry(payload = {}) {
    if (!Array.isArray(payload.providers)) {
      throw new Error("Import payload must include providers array");
    }

    if (!Array.isArray(payload.adapters)) {
      throw new Error("Import payload must include adapters array");
    }

    if (!Array.isArray(payload.connectors)) {
      throw new Error("Import payload must include connectors array");
    }

    if (!Array.isArray(payload.datasources)) {
      throw new Error("Import payload must include datasources array");
    }

    payload.providers.forEach((provider) => this.registerProvider(provider));
    payload.adapters.forEach((adapter) => this.registerAdapter(adapter));
    payload.connectors.forEach((connector) => this.registerConnector(connector));
    payload.datasources.forEach((dataSource) => this.register(dataSource));

    this.#emit("registry:imported", {
      datasources: payload.datasources.length,
      providers: payload.providers.length,
      adapters: payload.adapters.length,
      connectors: payload.connectors.length
    });

    return this.getStatistics();
  }

  clear() {
    this.registry.clear();
    this.aliases.clear();
    this.categories.clear();
    this.tags.clear();
    this.dependencies.clear();
    this.dependents.clear();

    this.#emit("registry:cleared", { clearedAt: this.clock() });

    return true;
  }

  #normalizeDataSource(dataSource) {
    if (!dataSource || typeof dataSource !== "object") {
      throw new Error("Datasource must be an object");
    }

    const now = this.clock();

    return {
      id: this.#requiredString(dataSource.id, "Datasource id"),
      name: dataSource.name || dataSource.id,
      description: dataSource.description || "",
      type: dataSource.type || "generic",
      category: dataSource.category || "uncategorized",
      provider: dataSource.provider || null,
      adapter: dataSource.adapter || null,
      connector: dataSource.connector || null,

      aliases: Array.isArray(dataSource.aliases) ? dataSource.aliases : [],
      tags: Array.isArray(dataSource.tags) ? dataSource.tags : [],
      capabilities: Array.isArray(dataSource.capabilities)
        ? dataSource.capabilities
        : [],

      permissions: dataSource.permissions || {},
      metadata: dataSource.metadata || {},
      schema: dataSource.schema || null,
      configuration: dataSource.configuration || {},
      options: dataSource.options || {},

      credentials: this.#abstractCredentials(dataSource.credentials || null),
      encryption: dataSource.encryption || {
        enabled: Boolean(this.encryption),
        strategy: this.encryption ? "external-hook" : "none"
      },

      dependencies: Array.isArray(dataSource.dependencies)
        ? dataSource.dependencies
        : [],

      version: dataSource.version || "1.0.0",
      compatibility: dataSource.compatibility || {
        minPlatformVersion: "1.0.0",
        maxPlatformVersion: null
      },

      enabled: dataSource.enabled !== false,
      status: dataSource.status || "registered",

      health: dataSource.health || {
        status: "unknown",
        latencyMs: null,
        checkedAt: null,
        message: null,
        details: {}
      },

      heartbeat: dataSource.heartbeat || {
        lastSeenAt: null,
        payload: {}
      },

      metrics: dataSource.metrics || {
        reads: 0,
        writes: 0,
        errors: 0,
        lastAccessAt: null
      },

      lifecycle: dataSource.lifecycle || {
        createdAt: dataSource.createdAt || now,
        updatedAt: dataSource.updatedAt || now,
        registeredAt: dataSource.registeredAt || now
      },

      createdAt: dataSource.createdAt || now,
      updatedAt: dataSource.updatedAt || now,
      registeredAt: dataSource.registeredAt || now
    };
  }

  #assertValidDataSource(dataSource) {
    this.#requiredString(dataSource.id, "Datasource id");
    this.#requiredString(dataSource.name, "Datasource name");
    this.#requiredString(dataSource.type, "Datasource type");

    if (!Array.isArray(dataSource.aliases)) {
      throw new Error(`Datasource aliases must be an array: ${dataSource.id}`);
    }

    if (!Array.isArray(dataSource.tags)) {
      throw new Error(`Datasource tags must be an array: ${dataSource.id}`);
    }

    if (!Array.isArray(dataSource.capabilities)) {
      throw new Error(
        `Datasource capabilities must be an array: ${dataSource.id}`
      );
    }

    if (!Array.isArray(dataSource.dependencies)) {
      throw new Error(
        `Datasource dependencies must be an array: ${dataSource.id}`
      );
    }

    if (dataSource.schema !== null && typeof dataSource.schema !== "object") {
      throw new Error(`Datasource schema must be an object: ${dataSource.id}`);
    }

    if (typeof dataSource.configuration !== "object") {
      throw new Error(
        `Datasource configuration must be an object: ${dataSource.id}`
      );
    }

    if (typeof dataSource.options !== "object") {
      throw new Error(`Datasource options must be an object: ${dataSource.id}`);
    }

    if (!["registered", "enabled", "disabled", "active", "degraded"].includes(dataSource.status)) {
      throw new Error(`Unsupported datasource status: ${dataSource.status}`);
    }

    return true;
  }

  #assertUnique(dataSource) {
    if (this.registry.has(dataSource.id)) {
      throw new Error(`Datasource already registered: ${dataSource.id}`);
    }

    dataSource.aliases.forEach((alias) => {
      if (this.aliases.has(alias)) {
        throw new Error(`Datasource alias already registered: ${alias}`);
      }
    });
  }

  #assertRemovable(dataSource) {
    const dependents = this.dependents.get(dataSource.id) || [];

    if (dependents.length > 0) {
      throw new Error(
        `Datasource cannot be removed because it has dependents: ${dependents.join(", ")}`
      );
    }
  }

  #assertProviderCompatibility(dataSource) {
    if (!dataSource.provider) {
      return true;
    }

    if (!this.providers.has(dataSource.provider)) {
      throw new Error(`Provider not registered: ${dataSource.provider}`);
    }

    const provider = this.providers.get(dataSource.provider);

    if (
      provider.supportedTypes.length > 0 &&
      !provider.supportedTypes.includes(dataSource.type)
    ) {
      throw new Error(
        `Provider ${provider.id} does not support datasource type ${dataSource.type}`
      );
    }

    if (typeof provider.validate === "function") {
      const result = provider.validate(this.#clone(dataSource));

      if (result !== true) {
        throw new Error(
          `Provider validation failed for datasource ${dataSource.id}`
        );
      }
    }

    return true;
  }

  #assertAdapterCompatibility(dataSource) {
    if (!dataSource.adapter) {
      return true;
    }

    if (!this.adapters.has(dataSource.adapter)) {
      throw new Error(`Adapter not registered: ${dataSource.adapter}`);
    }

    const adapter = this.adapters.get(dataSource.adapter);

    if (
      adapter.supportedTypes.length > 0 &&
      !adapter.supportedTypes.includes(dataSource.type)
    ) {
      throw new Error(
        `Adapter ${adapter.id} does not support datasource type ${dataSource.type}`
      );
    }

    return true;
  }

  #indexDataSource(dataSource) {
    dataSource.aliases.forEach((alias) => {
      this.aliases.set(alias, dataSource.id);
    });

    if (!this.categories.has(dataSource.category)) {
      this.categories.set(dataSource.category, new Set());
    }

    this.categories.get(dataSource.category).add(dataSource.id);

    dataSource.tags.forEach((tag) => {
      if (!this.tags.has(tag)) {
        this.tags.set(tag, new Set());
      }

      this.tags.get(tag).add(dataSource.id);
    });
  }

  #removeIndexes(dataSource) {
    dataSource.aliases.forEach((alias) => {
      this.aliases.delete(alias);
    });

    if (this.categories.has(dataSource.category)) {
      this.categories.get(dataSource.category).delete(dataSource.id);

      if (this.categories.get(dataSource.category).size === 0) {
        this.categories.delete(dataSource.category);
      }
    }

    dataSource.tags.forEach((tag) => {
      if (!this.tags.has(tag)) {
        return;
      }

      this.tags.get(tag).delete(dataSource.id);

      if (this.tags.get(tag).size === 0) {
        this.tags.delete(tag);
      }
    });
  }

  #registerDependencies(dataSource) {
    this.dependencies.set(dataSource.id, [...dataSource.dependencies]);

    dataSource.dependencies.forEach((dependencyId) => {
      if (!this.registry.has(dependencyId)) {
        throw new Error(
          `Datasource dependency not registered: ${dependencyId}`
        );
      }

      if (!this.dependents.has(dependencyId)) {
        this.dependents.set(dependencyId, []);
      }

      this.dependents.get(dependencyId).push(dataSource.id);
    });
  }

  #removeDependencies(dataSource) {
    this.dependencies.delete(dataSource.id);

    dataSource.dependencies.forEach((dependencyId) => {
      const current = this.dependents.get(dependencyId) || [];
      const filtered = current.filter((id) => id !== dataSource.id);

      if (filtered.length === 0) {
        this.dependents.delete(dependencyId);
      } else {
        this.dependents.set(dependencyId, filtered);
      }
    });
  }

  #resolve(idOrAlias) {
    const id = this.aliases.get(idOrAlias) || idOrAlias;

    if (!this.registry.has(id)) {
      throw new Error(`Datasource not found: ${idOrAlias}`);
    }

    return this.registry.get(id);
  }

  #abstractCredentials(credentials) {
    if (!credentials) {
      return {
        mode: "none",
        encrypted: false,
        reference: null
      };
    }

    if (credentials.reference) {
      return {
        mode: "reference",
        encrypted: Boolean(credentials.encrypted),
        reference: credentials.reference
      };
    }

    if (this.encryption && typeof this.encryption.encrypt === "function") {
      return {
        mode: "encrypted",
        encrypted: true,
        reference: this.encryption.encrypt(credentials)
      };
    }

    return {
      mode: "in-memory-redacted",
      encrypted: false,
      reference: null
    };
  }

  #executeHooks(name, ...args) {
    this.hooks[name].forEach((handler) => {
      handler(...this.#clone(args));
    });
  }

  #emit(eventName, payload = {}) {
    const event = {
      name: eventName,
      payload,
      emittedAt: this.clock()
    };

    this.statistics.emittedEvents += 1;

    if (!this.events.has(eventName)) {
      return event;
    }

    this.events.get(eventName).forEach((handler) => {
      handler(this.#clone(event));
    });

    return event;
  }

  #assertRegistryEntity(entity, type) {
    if (!entity || typeof entity !== "object") {
      throw new Error(`${type} must be an object`);
    }

    this.#requiredString(entity.id, `${type} id`);
    this.#requiredString(entity.name, `${type} name`);
  }

  #requiredString(value, label) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`${label} is required`);
    }

    return value.trim();
  }

  #clone(value) {
    return structuredClone(value);
  }
}

export default DataSourceRegistry;