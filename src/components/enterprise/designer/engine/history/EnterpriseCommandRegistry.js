/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6+ — Enterprise Designer History Module
 *
 * EnterpriseCommandRegistry
 * ------------------------------------------------------------
 * Registro centrale enterprise-grade per command definitions,
 * command factories, alias, metadata e lifecycle dei comandi.
 *
 * Responsabilità:
 * - Registrare command type e relative factory
 * - Creare istanze comando in modo controllato
 * - Gestire alias, categorie, versioni e metadata
 * - Validare definizioni e istanze comando
 * - Supportare lazy loading e override controllati
 * - Fornire export diagnostico del registro
 *
 * Non modifica:
 * - Core Enterprise
 * - Repository
 * - Adapter
 * - Data Engine
 * - Search Engine
 * - Business Logic
 * - Architettura esistente
 */

export default class EnterpriseCommandRegistry {
  constructor(options = {}) {
    this.commands = new Map();
    this.aliases = new Map();
    this.categories = new Map();
    this.instances = new Map();
    this.lazyFactories = new Map();

    this.options = {
      allowOverride: options.allowOverride === true,
      validateOnRegister: options.validateOnRegister !== false,
      validateOnCreate: options.validateOnCreate !== false,
      trackInstances: options.trackInstances !== false,
      strictFactory: options.strictFactory !== false,
      ...options.options,
    };

    this.metadata = {
      registryId: options.registryId || EnterpriseCommandRegistry.generateId(),
      createdAt: new Date().toISOString(),
      source: options.source || 'designer',
      scope: options.scope || 'history',
      version: options.version || '1.0.0',
      ...options.metadata,
    };

    this.stats = {
      registered: 0,
      overridden: 0,
      created: 0,
      failedRegistrations: 0,
      failedCreations: 0,
      lazyResolved: 0,
      aliasesRegistered: 0,
    };
  }

  static generateId() {
    return `command_registry_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  register(type, factory, definition = {}) {
    try {
      const normalizedType = this.normalizeType(type);

      if (!normalizedType) {
        throw new Error('EnterpriseCommandRegistry.register: command type is required.');
      }

      if (this.commands.has(normalizedType) && !this.options.allowOverride && !definition.override) {
        throw new Error(
          `EnterpriseCommandRegistry.register: command type "${normalizedType}" already registered.`
        );
      }

      if (this.options.strictFactory && typeof factory !== 'function') {
        throw new Error(
          `EnterpriseCommandRegistry.register: factory for "${normalizedType}" must be a function.`
        );
      }

      const entry = this.createRegistryEntry(normalizedType, factory, definition);

      if (this.options.validateOnRegister) {
        this.validateEntry(entry);
      }

      const existed = this.commands.has(normalizedType);
      this.commands.set(normalizedType, entry);

      if (Array.isArray(entry.aliases)) {
        entry.aliases.forEach((alias) => this.registerAlias(alias, normalizedType));
      }

      if (entry.category) {
        this.addToCategory(entry.category, normalizedType);
      }

      if (existed) {
        this.stats.overridden += 1;
      } else {
        this.stats.registered += 1;
      }

      return entry;
    } catch (error) {
      this.stats.failedRegistrations += 1;
      throw error;
    }
  }

  registerLazy(type, lazyFactory, definition = {}) {
    const normalizedType = this.normalizeType(type);

    if (!normalizedType) {
      throw new Error('EnterpriseCommandRegistry.registerLazy: command type is required.');
    }

    if (typeof lazyFactory !== 'function') {
      throw new Error(
        `EnterpriseCommandRegistry.registerLazy: lazy factory for "${normalizedType}" must be a function.`
      );
    }

    this.lazyFactories.set(normalizedType, {
      type: normalizedType,
      lazyFactory,
      definition: {
        ...definition,
        lazy: true,
      },
      registeredAt: new Date().toISOString(),
    });

    return this;
  }

  unregister(typeOrAlias) {
    const type = this.resolveType(typeOrAlias);

    if (!type || !this.commands.has(type)) {
      return false;
    }

    const entry = this.commands.get(type);

    if (Array.isArray(entry.aliases)) {
      entry.aliases.forEach((alias) => this.aliases.delete(this.normalizeType(alias)));
    }

    if (entry.category && this.categories.has(entry.category)) {
      this.categories.get(entry.category).delete(type);

      if (this.categories.get(entry.category).size === 0) {
        this.categories.delete(entry.category);
      }
    }

    this.commands.delete(type);
    this.lazyFactories.delete(type);

    return true;
  }

  async create(typeOrAlias, payload = {}, context = {}) {
    try {
      const entry = await this.getEntry(typeOrAlias, true);

      if (!entry) {
        throw new Error(
          `EnterpriseCommandRegistry.create: command "${typeOrAlias}" is not registered.`
        );
      }

      const command = entry.factory(payload, context, entry);

      if (this.options.validateOnCreate) {
        this.validateCommandInstance(command, entry);
      }

      const instanceId = this.getCommandInstanceId(command);

      if (this.options.trackInstances && instanceId) {
        this.instances.set(instanceId, {
          id: instanceId,
          type: entry.type,
          command,
          createdAt: new Date().toISOString(),
          metadata: {
            registryId: this.metadata.registryId,
            source: entry.source,
            category: entry.category,
          },
        });
      }

      entry.stats.created += 1;
      entry.stats.lastCreatedAt = new Date().toISOString();
      this.stats.created += 1;

      return command;
    } catch (error) {
      this.stats.failedCreations += 1;
      throw error;
    }
  }

  async getEntry(typeOrAlias, resolveLazy = true) {
    const type = this.resolveType(typeOrAlias);

    if (!type) {
      return null;
    }

    if (this.commands.has(type)) {
      return this.commands.get(type);
    }

    if (resolveLazy && this.lazyFactories.has(type)) {
      return this.resolveLazy(type);
    }

    return null;
  }

  async resolveLazy(type) {
    const lazyRecord = this.lazyFactories.get(type);

    if (!lazyRecord) {
      return null;
    }

    const resolved = await lazyRecord.lazyFactory();

    if (!resolved) {
      throw new Error(
        `EnterpriseCommandRegistry.resolveLazy: lazy factory for "${type}" returned empty result.`
      );
    }

    const factory = typeof resolved === 'function'
      ? resolved
      : resolved.factory;

    const definition = typeof resolved === 'function'
      ? lazyRecord.definition
      : {
          ...lazyRecord.definition,
          ...resolved.definition,
        };

    const entry = this.register(type, factory, {
      ...definition,
      override: true,
      lazyResolvedAt: new Date().toISOString(),
    });

    this.lazyFactories.delete(type);
    this.stats.lazyResolved += 1;

    return entry;
  }

  has(typeOrAlias) {
    const type = this.resolveType(typeOrAlias);

    return (
      !!type &&
      (this.commands.has(type) || this.lazyFactories.has(type))
    );
  }

  get(typeOrAlias) {
    const type = this.resolveType(typeOrAlias);

    if (!type) return null;

    return this.commands.get(type) || null;
  }

  getFactory(typeOrAlias) {
    const entry = this.get(typeOrAlias);
    return entry ? entry.factory : null;
  }

  registerAlias(alias, targetType) {
    const normalizedAlias = this.normalizeType(alias);
    const normalizedTarget = this.normalizeType(targetType);

    if (!normalizedAlias || !normalizedTarget) {
      throw new Error('EnterpriseCommandRegistry.registerAlias: alias and target type are required.');
    }

    if (
      this.aliases.has(normalizedAlias) &&
      this.aliases.get(normalizedAlias) !== normalizedTarget &&
      !this.options.allowOverride
    ) {
      throw new Error(
        `EnterpriseCommandRegistry.registerAlias: alias "${normalizedAlias}" already registered.`
      );
    }

    this.aliases.set(normalizedAlias, normalizedTarget);
    this.stats.aliasesRegistered += 1;

    return this;
  }

  unregisterAlias(alias) {
    return this.aliases.delete(this.normalizeType(alias));
  }

  resolveType(typeOrAlias) {
    const normalized = this.normalizeType(typeOrAlias);

    if (!normalized) return null;

    return this.aliases.get(normalized) || normalized;
  }

  addToCategory(category, type) {
    const normalizedCategory = this.normalizeCategory(category);
    const normalizedType = this.normalizeType(type);

    if (!normalizedCategory || !normalizedType) {
      return this;
    }

    if (!this.categories.has(normalizedCategory)) {
      this.categories.set(normalizedCategory, new Set());
    }

    this.categories.get(normalizedCategory).add(normalizedType);

    return this;
  }

  getByCategory(category) {
    const normalizedCategory = this.normalizeCategory(category);

    if (!this.categories.has(normalizedCategory)) {
      return [];
    }

    return [...this.categories.get(normalizedCategory)]
      .map((type) => this.commands.get(type))
      .filter(Boolean);
  }

  list(options = {}) {
    const entries = [...this.commands.values()];

    return entries
      .filter((entry) => {
        if (options.category && entry.category !== this.normalizeCategory(options.category)) {
          return false;
        }

        if (options.enabled !== undefined && entry.enabled !== options.enabled) {
          return false;
        }

        if (options.tag && !entry.tags.includes(options.tag)) {
          return false;
        }

        return true;
      })
      .map((entry) => this.serializeEntry(entry, options.includeFactory === true));
  }

  listTypes() {
    return [...this.commands.keys()];
  }

  listAliases() {
    return [...this.aliases.entries()].map(([alias, target]) => ({
      alias,
      target,
    }));
  }

  listCategories() {
    return [...this.categories.entries()].map(([category, types]) => ({
      category,
      types: [...types],
    }));
  }

  getInstance(instanceId) {
    return this.instances.get(instanceId) || null;
  }

  removeInstance(instanceId) {
    return this.instances.delete(instanceId);
  }

  clearInstances() {
    this.instances.clear();
    return this;
  }

  enable(typeOrAlias) {
    const entry = this.get(typeOrAlias);

    if (!entry) return false;

    entry.enabled = true;
    entry.updatedAt = new Date().toISOString();

    return true;
  }

  disable(typeOrAlias) {
    const entry = this.get(typeOrAlias);

    if (!entry) return false;

    entry.enabled = false;
    entry.updatedAt = new Date().toISOString();

    return true;
  }

  isEnabled(typeOrAlias) {
    const entry = this.get(typeOrAlias);
    return entry ? entry.enabled === true : false;
  }

  createRegistryEntry(type, factory, definition = {}) {
    const now = new Date().toISOString();

    return {
      type,
      factory,
      name: definition.name || type,
      description: definition.description || '',
      version: definition.version || '1.0.0',
      category: this.normalizeCategory(definition.category || 'general'),
      aliases: Array.isArray(definition.aliases)
        ? definition.aliases.map((alias) => this.normalizeType(alias)).filter(Boolean)
        : [],
      tags: Array.isArray(definition.tags) ? [...definition.tags] : [],
      enabled: definition.enabled !== false,
      source: definition.source || 'designer',
      scope: definition.scope || 'history',
      priority: Number.isFinite(definition.priority) ? definition.priority : 0,
      permissions: Array.isArray(definition.permissions)
        ? [...definition.permissions]
        : [],
      schema: definition.schema || null,
      lifecycle: {
        beforeCreate: definition.beforeCreate || null,
        afterCreate: definition.afterCreate || null,
        beforeExecute: definition.beforeExecute || null,
        afterExecute: definition.afterExecute || null,
      },
      metadata: {
        ...definition.metadata,
      },
      createdAt: definition.createdAt || now,
      updatedAt: now,
      deprecated: definition.deprecated === true,
      experimental: definition.experimental === true,
      stats: {
        created: 0,
        lastCreatedAt: null,
      },
    };
  }

  validateEntry(entry) {
    if (!entry || !entry.type) {
      throw new Error('EnterpriseCommandRegistry.validateEntry: entry type is required.');
    }

    if (typeof entry.factory !== 'function') {
      throw new Error(
        `EnterpriseCommandRegistry.validateEntry: factory for "${entry.type}" must be a function.`
      );
    }

    if (entry.aliases.includes(entry.type)) {
      throw new Error(
        `EnterpriseCommandRegistry.validateEntry: command "${entry.type}" cannot alias itself.`
      );
    }

    return true;
  }

  validateCommandInstance(command, entry = null) {
    if (!command || typeof command !== 'object') {
      throw new Error('EnterpriseCommandRegistry.validateCommandInstance: command must be an object.');
    }

    if (typeof command.execute !== 'function') {
      throw new Error(
        `EnterpriseCommandRegistry.validateCommandInstance: command "${entry?.type || 'unknown'}" must implement execute().`
      );
    }

    if (typeof command.undo !== 'function') {
      throw new Error(
        `EnterpriseCommandRegistry.validateCommandInstance: command "${entry?.type || 'unknown'}" must implement undo().`
      );
    }

    return true;
  }

  getCommandInstanceId(command) {
    return command?.id || command?.commandId || null;
  }

  normalizeType(type) {
    if (typeof type !== 'string') return null;

    return type.trim().toLowerCase();
  }

  normalizeCategory(category) {
    if (typeof category !== 'string') return 'general';

    return category.trim().toLowerCase() || 'general';
  }

  serializeEntry(entry, includeFactory = false) {
    const serialized = {
      type: entry.type,
      name: entry.name,
      description: entry.description,
      version: entry.version,
      category: entry.category,
      aliases: [...entry.aliases],
      tags: [...entry.tags],
      enabled: entry.enabled,
      source: entry.source,
      scope: entry.scope,
      priority: entry.priority,
      permissions: [...entry.permissions],
      hasSchema: !!entry.schema,
      lifecycle: {
        hasBeforeCreate: typeof entry.lifecycle.beforeCreate === 'function',
        hasAfterCreate: typeof entry.lifecycle.afterCreate === 'function',
        hasBeforeExecute: typeof entry.lifecycle.beforeExecute === 'function',
        hasAfterExecute: typeof entry.lifecycle.afterExecute === 'function',
      },
      metadata: { ...entry.metadata },
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      deprecated: entry.deprecated,
      experimental: entry.experimental,
      stats: { ...entry.stats },
    };

    if (includeFactory) {
      serialized.factory = entry.factory;
    }

    return serialized;
  }

  exportRegistry() {
    return {
      metadata: { ...this.metadata },
      options: { ...this.options },
      stats: { ...this.stats },
      commands: this.list(),
      aliases: this.listAliases(),
      categories: this.listCategories(),
      trackedInstances: this.instances.size,
      lazyCommands: [...this.lazyFactories.keys()],
      exportedAt: new Date().toISOString(),
    };
  }

  clear() {
    this.commands.clear();
    this.aliases.clear();
    this.categories.clear();
    this.instances.clear();
    this.lazyFactories.clear();

    return this;
  }

  getStats() {
    return {
      ...this.stats,
      commandCount: this.commands.size,
      aliasCount: this.aliases.size,
      categoryCount: this.categories.size,
      trackedInstanceCount: this.instances.size,
      lazyCommandCount: this.lazyFactories.size,
    };
  }
}