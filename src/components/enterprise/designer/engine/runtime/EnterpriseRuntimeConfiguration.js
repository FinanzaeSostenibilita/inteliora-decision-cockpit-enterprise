/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Runtime Configuration Engine
 *
 * File:
 * src/components/enterprise/designer/engine/runtime/EnterpriseRuntimeConfiguration.js
 *
 * Production-ready runtime configuration layer with:
 * - global, scoped, environment and profile configuration
 * - providers, sources, defaults, overrides and layering
 * - schema validation
 * - secure secret resolution
 * - feature flags
 * - dynamic reload and watchers
 * - monitoring, metrics, diagnostics, security, logging and audit integration
 */

const DEFAULT_ENVIRONMENT = "production";
const DEFAULT_PROFILE = "default";
const DEFAULT_SCOPE = "global";

const CONFIGURATION_LAYER_PRIORITY = Object.freeze({
  defaults: 10,
  environment: 20,
  profile: 30,
  provider: 40,
  scope: 50,
  runtime: 60,
  override: 70,
  secret: 80,
});

const CONFIGURATION_EVENTS = Object.freeze({
  LOADED: "runtime.configuration.loaded",
  RELOADED: "runtime.configuration.reloaded",
  CHANGED: "runtime.configuration.changed",
  VALIDATED: "runtime.configuration.validated",
  INVALID: "runtime.configuration.invalid",
  SECRET_RESOLVED: "runtime.configuration.secretResolved",
  FEATURE_FLAG_CHANGED: "runtime.configuration.featureFlagChanged",
  WATCHER_REGISTERED: "runtime.configuration.watcherRegistered",
  WATCHER_REMOVED: "runtime.configuration.watcherRemoved",
  PROVIDER_REGISTERED: "runtime.configuration.providerRegistered",
  PROVIDER_UNREGISTERED: "runtime.configuration.providerUnregistered",
});

const SECRET_PATTERN = /^\$\{secret:([^}]+)\}$/;

function now() {
  return Date.now();
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function clone(value) {
  if (value === undefined) return undefined;
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function normalizePath(path) {
  if (Array.isArray(path)) return path.filter(Boolean).join(".");
  if (typeof path !== "string") return "";
  return path.trim().replace(/\[(\w+)\]/g, ".$1").replace(/^\./, "");
}

function pathToSegments(path) {
  const normalized = normalizePath(path);
  return normalized ? normalized.split(".").filter(Boolean) : [];
}

function getByPath(source, path, fallback = undefined) {
  const segments = pathToSegments(path);
  let cursor = source;

  for (const segment of segments) {
    if (cursor == null || typeof cursor !== "object" || !(segment in cursor)) {
      return fallback;
    }
    cursor = cursor[segment];
  }

  return cursor === undefined ? fallback : cursor;
}

function setByPath(target, path, value) {
  const segments = pathToSegments(path);
  if (!segments.length) return target;

  let cursor = target;

  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    if (!isObject(cursor[segment])) cursor[segment] = {};
    cursor = cursor[segment];
  }

  cursor[segments[segments.length - 1]] = value;
  return target;
}

function deleteByPath(target, path) {
  const segments = pathToSegments(path);
  if (!segments.length) return false;

  let cursor = target;

  for (let index = 0; index < segments.length - 1; index += 1) {
    cursor = cursor?.[segments[index]];
    if (!isObject(cursor)) return false;
  }

  const key = segments[segments.length - 1];
  if (!(key in cursor)) return false;
  delete cursor[key];
  return true;
}

function deepMerge(...sources) {
  const result = {};

  for (const source of sources) {
    if (!isObject(source)) continue;

    for (const [key, value] of Object.entries(source)) {
      if (isObject(value) && isObject(result[key])) {
        result[key] = deepMerge(result[key], value);
      } else if (isObject(value)) {
        result[key] = deepMerge({}, value);
      } else if (Array.isArray(value)) {
        result[key] = value.map((entry) => clone(entry));
      } else {
        result[key] = value;
      }
    }
  }

  return result;
}

function flattenObject(source, prefix = "", output = {}) {
  if (!isObject(source)) return output;

  for (const [key, value] of Object.entries(source)) {
    const path = prefix ? `${prefix}.${key}` : key;

    if (isObject(value)) {
      flattenObject(value, path, output);
    } else {
      output[path] = value;
    }
  }

  return output;
}

function createConfigurationError(message, details = {}) {
  const error = new Error(message);
  error.name = "EnterpriseRuntimeConfigurationError";
  error.details = details;
  return error;
}

class RuntimeConfigurationCache {
  constructor() {
    this.entries = new Map();
  }

  get(key) {
    const entry = this.entries.get(key);
    if (!entry) return undefined;

    if (entry.expiresAt && entry.expiresAt <= now()) {
      this.entries.delete(key);
      return undefined;
    }

    return clone(entry.value);
  }

  set(key, value, ttlMs = 0) {
    this.entries.set(key, {
      value: clone(value),
      createdAt: now(),
      expiresAt: ttlMs > 0 ? now() + ttlMs : 0,
    });
  }

  delete(key) {
    return this.entries.delete(key);
  }

  clear() {
    this.entries.clear();
  }

  size() {
    return this.entries.size;
  }

  snapshot() {
    return Array.from(this.entries.entries()).map(([key, entry]) => ({
      key,
      createdAt: entry.createdAt,
      expiresAt: entry.expiresAt,
    }));
  }
}

class EnterpriseConfigurationSchema {
  constructor(schema = {}) {
    this.schema = clone(schema);
  }

  set(schema = {}) {
    this.schema = clone(schema);
  }

  get() {
    return clone(this.schema);
  }

  validate(configuration) {
    const errors = [];
    this.#validateNode(configuration, this.schema, "", errors);

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  #validateNode(value, schema, path, errors) {
    if (!schema || !isObject(schema)) return;

    const type = schema.type;
    const required = schema.required === true;

    if (value === undefined || value === null) {
      if (required) {
        errors.push({
          path,
          code: "required",
          message: `Missing required configuration value at "${path || "root"}".`,
        });
      }
      return;
    }

    if (type && !this.#matchesType(value, type)) {
      errors.push({
        path,
        code: "type",
        expected: type,
        actual: Array.isArray(value) ? "array" : typeof value,
        message: `Invalid configuration type at "${path || "root"}". Expected "${type}".`,
      });
      return;
    }

    if (schema.enum && !schema.enum.includes(value)) {
      errors.push({
        path,
        code: "enum",
        allowed: clone(schema.enum),
        message: `Invalid configuration value at "${path}".`,
      });
    }

    if (typeof value === "number") {
      if (typeof schema.min === "number" && value < schema.min) {
        errors.push({ path, code: "min", min: schema.min });
      }
      if (typeof schema.max === "number" && value > schema.max) {
        errors.push({ path, code: "max", max: schema.max });
      }
    }

    if (typeof value === "string") {
      if (typeof schema.minLength === "number" && value.length < schema.minLength) {
        errors.push({ path, code: "minLength", minLength: schema.minLength });
      }
      if (typeof schema.maxLength === "number" && value.length > schema.maxLength) {
        errors.push({ path, code: "maxLength", maxLength: schema.maxLength });
      }
      if (schema.pattern && !(new RegExp(schema.pattern).test(value))) {
        errors.push({ path, code: "pattern", pattern: schema.pattern });
      }
    }

    if (isObject(schema.properties)) {
      for (const [key, childSchema] of Object.entries(schema.properties)) {
        this.#validateNode(
          isObject(value) ? value[key] : undefined,
          childSchema,
          path ? `${path}.${key}` : key,
          errors
        );
      }
    }
  }

  #matchesType(value, type) {
    if (type === "array") return Array.isArray(value);
    if (type === "object") return isObject(value);
    if (type === "integer") return Number.isInteger(value);
    if (type === "number") return typeof value === "number" && Number.isFinite(value);
    if (type === "boolean") return typeof value === "boolean";
    if (type === "string") return typeof value === "string";
    return true;
  }
}

class EnterpriseConfigurationProvider {
  constructor(options = {}) {
    this.id = options.id || `provider-${Math.random().toString(36).slice(2)}`;
    this.name = options.name || this.id;
    this.priority = Number.isFinite(options.priority)
      ? options.priority
      : CONFIGURATION_LAYER_PRIORITY.provider;
    this.enabled = options.enabled !== false;
    this.source = options.source || {};
    this.loader = typeof options.loader === "function" ? options.loader : null;
    this.reloadable = options.reloadable !== false;
    this.secure = options.secure === true;
    this.metadata = clone(options.metadata || {});
    this.lastLoadedAt = 0;
  }

  async load(context = {}) {
    if (!this.enabled) return {};

    const value = this.loader
      ? await this.loader(context)
      : clone(this.source);

    this.lastLoadedAt = now();
    return isObject(value) ? value : {};
  }

  async reload(context = {}) {
    if (!this.reloadable) return {};
    return this.load(context);
  }

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }

  describe() {
    return {
      id: this.id,
      name: this.name,
      priority: this.priority,
      enabled: this.enabled,
      reloadable: this.reloadable,
      secure: this.secure,
      lastLoadedAt: this.lastLoadedAt,
      metadata: clone(this.metadata),
    };
  }
}

export class EnterpriseRuntimeConfiguration {
  constructor(options = {}) {
    this.environment = options.environment || DEFAULT_ENVIRONMENT;
    this.profile = options.profile || DEFAULT_PROFILE;

    this.defaults = clone(options.defaults || {});
    this.globalConfiguration = clone(options.global || {});
    this.environmentConfigurations = new Map(Object.entries(options.environments || {}));
    this.profileConfigurations = new Map(Object.entries(options.profiles || {}));
    this.scopedConfigurations = new Map();
    this.runtimeOverrides = clone(options.overrides || {});
    this.featureFlags = clone(options.featureFlags || {});

    this.providers = new Map();
    this.watchers = new Map();
    this.secretResolvers = new Map();
    this.schema = new EnterpriseConfigurationSchema(options.schema || {});

    this.cache = new RuntimeConfigurationCache();
    this.cacheTtlMs = Number.isFinite(options.cacheTtlMs) ? options.cacheTtlMs : 0;

    this.events = options.events || null;
    this.metrics = options.metrics || null;
    this.monitor = options.monitor || null;
    this.diagnostics = options.diagnostics || null;
    this.security = options.security || null;
    this.audit = options.audit || null;
    this.logger = options.logger || console;
    this.container = options.container || null;

    this.configuration = {};
    this.loaded = false;
    this.revision = 0;
    this.loadingPromise = null;
    this.disposed = false;

    this.reloadDebounceMs = Number.isFinite(options.reloadDebounceMs)
      ? options.reloadDebounceMs
      : 100;

    this.pendingReloadTimer = null;

    if (Array.isArray(options.providers)) {
      for (const provider of options.providers) {
        this.registerProvider(provider);
      }
    }

    if (isObject(options.scopes)) {
      for (const [scopeId, config] of Object.entries(options.scopes)) {
        this.setScopedConfiguration(scopeId, config, { silent: true });
      }
    }

    if (isObject(options.secrets)) {
      for (const [name, resolver] of Object.entries(options.secrets)) {
        this.registerSecretResolver(name, resolver);
      }
    }
  }

  static create(options = {}) {
    return new EnterpriseRuntimeConfiguration(options);
  }

  async initialize(context = {}) {
    this.#assertActive();

    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = this.reload({
      reason: "initialize",
      silent: true,
      ...context,
    }).finally(() => {
      this.loadingPromise = null;
    });

    await this.loadingPromise;
    this.loaded = true;

    this.#emit(CONFIGURATION_EVENTS.LOADED, {
      environment: this.environment,
      profile: this.profile,
      revision: this.revision,
    });

    return this;
  }

  async reload(context = {}) {
    this.#assertActive();

    const startedAt = now();
    const previous = clone(this.configuration);

    const layers = await this.#collectLayers(context);
    const merged = deepMerge(...layers.map((layer) => layer.value));

    const resolved = await this.#resolveSecrets(merged, context);
    const validation = this.schema.validate(resolved);

    if (!validation.valid) {
      this.#recordDiagnostic("configuration.validation.failed", validation);
      this.#emit(CONFIGURATION_EVENTS.INVALID, {
        errors: validation.errors,
        revision: this.revision,
      });

      throw createConfigurationError("Runtime configuration validation failed.", {
        errors: validation.errors,
      });
    }

    this.configuration = resolved;
    this.revision += 1;
    this.cache.clear();

    const diff = this.#diff(previous, resolved);

    this.#metric("runtime.configuration.reload.duration", now() - startedAt);
    this.#metric("runtime.configuration.revision", this.revision);
    this.#metric("runtime.configuration.keys", Object.keys(flattenObject(resolved)).length);

    this.#emit(CONFIGURATION_EVENTS.VALIDATED, {
      revision: this.revision,
      environment: this.environment,
      profile: this.profile,
    });

    this.#emit(CONFIGURATION_EVENTS.RELOADED, {
      revision: this.revision,
      environment: this.environment,
      profile: this.profile,
      changed: diff.changed,
      added: diff.added,
      removed: diff.removed,
      reason: context.reason || "manual",
    });

    this.#notifyWatchers(diff, previous, resolved);

    this.#audit("configuration.reload", {
      revision: this.revision,
      environment: this.environment,
      profile: this.profile,
      changed: diff.changed.length,
      added: diff.added.length,
      removed: diff.removed.length,
      durationMs: now() - startedAt,
    });

    return this.snapshot();
  }

  scheduleReload(context = {}) {
    this.#assertActive();

    if (this.pendingReloadTimer) {
      clearTimeout(this.pendingReloadTimer);
    }

    this.pendingReloadTimer = setTimeout(() => {
      this.pendingReloadTimer = null;
      this.reload({
        reason: "scheduled",
        ...context,
      }).catch((error) => this.#logError("Scheduled configuration reload failed.", error));
    }, this.reloadDebounceMs);
  }

  registerProvider(provider) {
    this.#assertActive();

    const instance = provider instanceof EnterpriseConfigurationProvider
      ? provider
      : new EnterpriseConfigurationProvider(provider);

    this.providers.set(instance.id, instance);
    this.cache.clear();

    this.#emit(CONFIGURATION_EVENTS.PROVIDER_REGISTERED, {
      provider: instance.describe(),
    });

    return instance.id;
  }

  unregisterProvider(providerId) {
    this.#assertActive();

    const provider = this.providers.get(providerId);
    const removed = this.providers.delete(providerId);

    if (removed) {
      this.cache.clear();
      this.#emit(CONFIGURATION_EVENTS.PROVIDER_UNREGISTERED, {
        providerId,
        provider: provider?.describe(),
      });
    }

    return removed;
  }

  getProvider(providerId) {
    const provider = this.providers.get(providerId);
    return provider ? provider.describe() : null;
  }

  listProviders() {
    return Array.from(this.providers.values())
      .map((provider) => provider.describe())
      .sort((a, b) => a.priority - b.priority);
  }

  setEnvironment(environment, options = {}) {
    this.#assertActive();

    if (!environment || typeof environment !== "string") {
      throw createConfigurationError("Environment must be a non-empty string.");
    }

    const previous = this.environment;
    this.environment = environment;
    this.cache.clear();

    if (!options.silent) {
      this.#emit(CONFIGURATION_EVENTS.CHANGED, {
        path: "environment",
        previous,
        value: environment,
      });
      this.scheduleReload({ reason: "environment-change" });
    }
  }

  setProfile(profile, options = {}) {
    this.#assertActive();

    if (!profile || typeof profile !== "string") {
      throw createConfigurationError("Profile must be a non-empty string.");
    }

    const previous = this.profile;
    this.profile = profile;
    this.cache.clear();

    if (!options.silent) {
      this.#emit(CONFIGURATION_EVENTS.CHANGED, {
        path: "profile",
        previous,
        value: profile,
      });
      this.scheduleReload({ reason: "profile-change" });
    }
  }

  setDefaults(configuration, options = {}) {
    this.#assertActive();
    this.defaults = clone(configuration || {});
    this.cache.clear();
    if (!options.silent) this.scheduleReload({ reason: "defaults-change" });
  }

  setGlobalConfiguration(configuration, options = {}) {
    this.#assertActive();
    this.globalConfiguration = clone(configuration || {});
    this.cache.clear();
    if (!options.silent) this.scheduleReload({ reason: "global-change" });
  }

  setEnvironmentConfiguration(environment, configuration, options = {}) {
    this.#assertActive();
    this.environmentConfigurations.set(environment, clone(configuration || {}));
    this.cache.clear();
    if (!options.silent) this.scheduleReload({ reason: "environment-configuration-change" });
  }

  setProfileConfiguration(profile, configuration, options = {}) {
    this.#assertActive();
    this.profileConfigurations.set(profile, clone(configuration || {}));
    this.cache.clear();
    if (!options.silent) this.scheduleReload({ reason: "profile-configuration-change" });
  }

  setScopedConfiguration(scopeId, configuration, options = {}) {
    this.#assertActive();

    const normalizedScopeId = scopeId || DEFAULT_SCOPE;
    this.scopedConfigurations.set(normalizedScopeId, clone(configuration || {}));
    this.cache.clear();

    if (!options.silent) {
      this.#emit(CONFIGURATION_EVENTS.CHANGED, {
        scopeId: normalizedScopeId,
        path: "scope",
      });
      this.scheduleReload({ reason: "scope-configuration-change", scopeId: normalizedScopeId });
    }
  }

  removeScopedConfiguration(scopeId, options = {}) {
    this.#assertActive();

    const normalizedScopeId = scopeId || DEFAULT_SCOPE;
    const removed = this.scopedConfigurations.delete(normalizedScopeId);
    this.cache.clear();

    if (removed && !options.silent) {
      this.scheduleReload({ reason: "scope-configuration-remove", scopeId: normalizedScopeId });
    }

    return removed;
  }

  setOverride(path, value, options = {}) {
    this.#assertActive();

    const normalizedPath = normalizePath(path);
    if (!normalizedPath) {
      throw createConfigurationError("Override path must be a non-empty configuration path.");
    }

    setByPath(this.runtimeOverrides, normalizedPath, clone(value));
    this.cache.clear();

    if (!options.silent) {
      this.#emit(CONFIGURATION_EVENTS.CHANGED, {
        path: normalizedPath,
        value: clone(value),
        layer: "override",
      });
      this.scheduleReload({ reason: "override-change", path: normalizedPath });
    }
  }

  removeOverride(path, options = {}) {
    this.#assertActive();

    const normalizedPath = normalizePath(path);
    const removed = deleteByPath(this.runtimeOverrides, normalizedPath);
    this.cache.clear();

    if (removed && !options.silent) {
      this.scheduleReload({ reason: "override-remove", path: normalizedPath });
    }

    return removed;
  }

  get(path, fallback = undefined, options = {}) {
    this.#assertActive();

    const normalizedPath = normalizePath(path);
    const scopeId = options.scopeId || DEFAULT_SCOPE;
    const cacheKey = `${this.revision}:${scopeId}:${normalizedPath}`;

    if (options.cache !== false) {
      const cached = this.cache.get(cacheKey);
      if (cached !== undefined) return cached;
    }

    let source = this.configuration;

    if (scopeId !== DEFAULT_SCOPE && this.scopedConfigurations.has(scopeId)) {
      source = deepMerge(source, this.scopedConfigurations.get(scopeId));
    }

    const value = normalizedPath ? getByPath(source, normalizedPath, fallback) : source;

    if (options.cache !== false) {
      this.cache.set(cacheKey, value, this.cacheTtlMs);
    }

    return clone(value);
  }

  has(path, options = {}) {
    return this.get(path, undefined, options) !== undefined;
  }

  all(options = {}) {
    return this.get("", {}, options);
  }

  resolve(path, fallback = undefined, options = {}) {
    return this.get(path, fallback, options);
  }

  setRuntimeOption(path, value, options = {}) {
    this.setOverride(`runtime.options.${path}`, value, options);
  }

  getRuntimeOption(path, fallback = undefined, options = {}) {
    return this.get(`runtime.options.${path}`, fallback, options);
  }

  setFeatureFlag(name, enabled, metadata = {}, options = {}) {
    this.#assertActive();

    const previous = this.featureFlags[name];

    this.featureFlags[name] = {
      enabled: Boolean(enabled),
      metadata: clone(metadata),
      updatedAt: now(),
    };

    setByPath(this.runtimeOverrides, `features.${name}`, this.featureFlags[name]);
    this.cache.clear();

    this.#emit(CONFIGURATION_EVENTS.FEATURE_FLAG_CHANGED, {
      name,
      enabled: Boolean(enabled),
      previous: clone(previous),
      metadata: clone(metadata),
    });

    if (!options.silent) {
      this.scheduleReload({ reason: "feature-flag-change", name });
    }
  }

  isFeatureEnabled(name, fallback = false, options = {}) {
    const value = this.get(`features.${name}`, undefined, options);

    if (typeof value === "boolean") return value;
    if (isObject(value) && typeof value.enabled === "boolean") return value.enabled;

    const local = this.featureFlags[name];
    if (isObject(local) && typeof local.enabled === "boolean") return local.enabled;

    return fallback;
  }

  listFeatureFlags(options = {}) {
    return this.get("features", {}, options);
  }

  setSchema(schema, options = {}) {
    this.#assertActive();
    this.schema.set(schema || {});

    if (!options.silent) {
      const validation = this.schema.validate(this.configuration);
      if (!validation.valid) {
        throw createConfigurationError("Current configuration does not satisfy the new schema.", {
          errors: validation.errors,
        });
      }
      this.#emit(CONFIGURATION_EVENTS.VALIDATED, {
        revision: this.revision,
      });
    }
  }

  validate(configuration = this.configuration) {
    return this.schema.validate(configuration);
  }

  registerSecretResolver(name, resolver) {
    this.#assertActive();

    if (!name || typeof name !== "string") {
      throw createConfigurationError("Secret resolver name must be a non-empty string.");
    }

    if (typeof resolver !== "function" && !isObject(resolver)) {
      throw createConfigurationError("Secret resolver must be a function or resolver object.");
    }

    this.secretResolvers.set(name, resolver);
  }

  unregisterSecretResolver(name) {
    return this.secretResolvers.delete(name);
  }

  watch(path, callback, options = {}) {
    this.#assertActive();

    if (typeof callback !== "function") {
      throw createConfigurationError("Configuration watcher callback must be a function.");
    }

    const id = options.id || `watcher-${Math.random().toString(36).slice(2)}`;
    const watcher = {
      id,
      path: normalizePath(path),
      callback,
      scopeId: options.scopeId || DEFAULT_SCOPE,
      immediate: options.immediate === true,
      createdAt: now(),
    };

    this.watchers.set(id, watcher);

    this.#emit(CONFIGURATION_EVENTS.WATCHER_REGISTERED, {
      id,
      path: watcher.path,
      scopeId: watcher.scopeId,
    });

    if (watcher.immediate) {
      callback({
        id,
        path: watcher.path,
        scopeId: watcher.scopeId,
        current: this.get(watcher.path, undefined, { scopeId: watcher.scopeId }),
        previous: undefined,
        revision: this.revision,
        immediate: true,
      });
    }

    return () => this.unwatch(id);
  }

  unwatch(id) {
    const removed = this.watchers.delete(id);

    if (removed) {
      this.#emit(CONFIGURATION_EVENTS.WATCHER_REMOVED, { id });
    }

    return removed;
  }

  listWatchers() {
    return Array.from(this.watchers.values()).map((watcher) => ({
      id: watcher.id,
      path: watcher.path,
      scopeId: watcher.scopeId,
      immediate: watcher.immediate,
      createdAt: watcher.createdAt,
    }));
  }

  integrateContainer(container = this.container) {
    this.container = container;

    if (!container) return false;

    const serviceConfig = this.get("services", {});
    const registrations = [];

    if (isObject(serviceConfig)) {
      for (const [serviceName, config] of Object.entries(serviceConfig)) {
        registrations.push({ serviceName, config: clone(config) });

        if (typeof container.configure === "function") {
          container.configure(serviceName, config);
        } else if (typeof container.setConfiguration === "function") {
          container.setConfiguration(serviceName, config);
        }
      }
    }

    this.#audit("configuration.container.integrated", {
      services: registrations.length,
    });

    return true;
  }

  getBootstrapConfiguration() {
    return this.get("bootstrap", {});
  }

  getServiceConfiguration(serviceName, fallback = {}) {
    return this.get(`services.${serviceName}`, fallback);
  }

  getSecurityConfiguration() {
    return this.get("security", {});
  }

  getMonitoringConfiguration() {
    return this.get("monitoring", {});
  }

  getMetricsConfiguration() {
    return this.get("metrics", {});
  }

  getDiagnosticsConfiguration() {
    return this.get("diagnostics", {});
  }

  getAuditConfiguration() {
    return this.get("audit", {});
  }

  snapshot() {
    return {
      environment: this.environment,
      profile: this.profile,
      revision: this.revision,
      loaded: this.loaded,
      disposed: this.disposed,
      configuration: clone(this.configuration),
      providers: this.listProviders(),
      watchers: this.listWatchers(),
      cache: this.cache.snapshot(),
      featureFlags: clone(this.featureFlags),
      schema: this.schema.get(),
    };
  }

  dispose() {
    if (this.disposed) return;

    if (this.pendingReloadTimer) {
      clearTimeout(this.pendingReloadTimer);
      this.pendingReloadTimer = null;
    }

    this.watchers.clear();
    this.cache.clear();
    this.providers.clear();
    this.secretResolvers.clear();
    this.disposed = true;

    this.#audit("configuration.dispose", {
      revision: this.revision,
    });
  }

  async #collectLayers(context = {}) {
    const providerLayers = [];

    const providers = Array.from(this.providers.values())
      .filter((provider) => provider.enabled)
      .sort((a, b) => a.priority - b.priority);

    for (const provider of providers) {
      try {
        const value = await provider.load({
          environment: this.environment,
          profile: this.profile,
          revision: this.revision,
          ...context,
        });

        providerLayers.push({
          name: provider.name,
          priority: provider.priority,
          value,
        });
      } catch (error) {
        this.#recordDiagnostic("configuration.provider.load.failed", {
          provider: provider.describe(),
          error: error.message,
        });

        throw createConfigurationError(`Configuration provider "${provider.name}" failed to load.`, {
          provider: provider.describe(),
          cause: error.message,
        });
      }
    }

    const environmentConfig = this.environmentConfigurations.get(this.environment) || {};
    const profileConfig = this.profileConfigurations.get(this.profile) || {};

    return [
      {
        name: "defaults",
        priority: CONFIGURATION_LAYER_PRIORITY.defaults,
        value: this.defaults,
      },
      {
        name: "global",
        priority: CONFIGURATION_LAYER_PRIORITY.provider,
        value: this.globalConfiguration,
      },
      {
        name: "environment",
        priority: CONFIGURATION_LAYER_PRIORITY.environment,
        value: environmentConfig,
      },
      {
        name: "profile",
        priority: CONFIGURATION_LAYER_PRIORITY.profile,
        value: profileConfig,
      },
      ...providerLayers,
      {
        name: "runtimeOverrides",
        priority: CONFIGURATION_LAYER_PRIORITY.override,
        value: this.runtimeOverrides,
      },
    ].sort((a, b) => a.priority - b.priority);
  }

  async #resolveSecrets(configuration, context = {}) {
    const output = clone(configuration);

    const visit = async (node, path = "") => {
      if (Array.isArray(node)) {
        for (let index = 0; index < node.length; index += 1) {
          node[index] = await visit(node[index], `${path}.${index}`);
        }
        return node;
      }

      if (isObject(node)) {
        for (const [key, value] of Object.entries(node)) {
          node[key] = await visit(value, path ? `${path}.${key}` : key);
        }
        return node;
      }

      if (typeof node === "string") {
        const match = node.match(SECRET_PATTERN);
        if (!match) return node;

        const secretName = match[1];
        const resolved = await this.#resolveSecret(secretName, {
          path,
          ...context,
        });

        this.#emit(CONFIGURATION_EVENTS.SECRET_RESOLVED, {
          name: secretName,
          path,
        });

        return resolved;
      }

      return node;
    };

    return visit(output);
  }

  async #resolveSecret(secretName, context = {}) {
    if (this.security && typeof this.security.resolveSecret === "function") {
      return this.security.resolveSecret(secretName, context);
    }

    const [resolverName, key] = secretName.includes(".")
      ? secretName.split(/\.(.*)/s).filter(Boolean)
      : ["default", secretName];

    const resolver = this.secretResolvers.get(resolverName) || this.secretResolvers.get("default");

    if (!resolver) {
      throw createConfigurationError(`Missing secret resolver for "${secretName}".`, {
        secretName,
      });
    }

    if (typeof resolver === "function") {
      return resolver(key || secretName, context);
    }

    if (typeof resolver.resolve === "function") {
      return resolver.resolve(key || secretName, context);
    }

    if (isObject(resolver.values)) {
      return resolver.values[key || secretName];
    }

    throw createConfigurationError(`Invalid secret resolver for "${secretName}".`, {
      secretName,
    });
  }

  #diff(previous, current) {
    const before = flattenObject(previous || {});
    const after = flattenObject(current || {});

    const changed = [];
    const added = [];
    const removed = [];

    for (const key of Object.keys(after)) {
      if (!(key in before)) {
        added.push(key);
      } else if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
        changed.push(key);
      }
    }

    for (const key of Object.keys(before)) {
      if (!(key in after)) removed.push(key);
    }

    return { changed, added, removed };
  }

  #notifyWatchers(diff, previous, current) {
    const affected = new Set([...diff.changed, ...diff.added, ...diff.removed]);

    for (const watcher of this.watchers.values()) {
      const shouldNotify =
        !watcher.path ||
        Array.from(affected).some((path) => path === watcher.path || path.startsWith(`${watcher.path}.`));

      if (!shouldNotify) continue;

      try {
        watcher.callback({
          id: watcher.id,
          path: watcher.path,
          scopeId: watcher.scopeId,
          previous: watcher.path ? getByPath(previous, watcher.path) : clone(previous),
          current: watcher.path ? getByPath(current, watcher.path) : clone(current),
          affected: Array.from(affected),
          revision: this.revision,
          immediate: false,
        });
      } catch (error) {
        this.#logError("Configuration watcher failed.", error);
        this.#recordDiagnostic("configuration.watcher.failed", {
          watcherId: watcher.id,
          path: watcher.path,
          error: error.message,
        });
      }
    }
  }

  #emit(eventName, payload = {}) {
    const event = {
      type: eventName,
      timestamp: now(),
      source: "EnterpriseRuntimeConfiguration",
      payload,
    };

    if (this.events && typeof this.events.emit === "function") {
      this.events.emit(eventName, event);
    }

    if (this.events && typeof this.events.publish === "function") {
      this.events.publish(eventName, event);
    }
  }

  #metric(name, value, tags = {}) {
    if (this.metrics && typeof this.metrics.record === "function") {
      this.metrics.record(name, value, tags);
    }

    if (this.metrics && typeof this.metrics.gauge === "function") {
      this.metrics.gauge(name, value, tags);
    }
  }

  #recordDiagnostic(code, details = {}) {
    if (this.diagnostics && typeof this.diagnostics.record === "function") {
      this.diagnostics.record({
        code,
        component: "EnterpriseRuntimeConfiguration",
        timestamp: now(),
        details: clone(details),
      });
    }
  }

  #audit(action, details = {}) {
    if (this.audit && typeof this.audit.record === "function") {
      this.audit.record({
        action,
        component: "EnterpriseRuntimeConfiguration",
        timestamp: now(),
        details: clone(details),
      });
    }
  }

  #logError(message, error) {
    if (this.logger && typeof this.logger.error === "function") {
      this.logger.error(message, error);
    }
  }

  #assertActive() {
    if (this.disposed) {
      throw createConfigurationError("Runtime configuration engine has been disposed.");
    }
  }
}

export {
  EnterpriseConfigurationProvider,
  EnterpriseConfigurationSchema,
  RuntimeConfigurationCache,
  CONFIGURATION_EVENTS,
  CONFIGURATION_LAYER_PRIORITY,
};

export default EnterpriseRuntimeConfiguration;