/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Integration Mapper
 *
 * Path:
 * src/components/enterprise/designer/engine/integration/EnterpriseIntegrationMapper.js
 *
 * Enterprise-grade schema/object/entity mapping engine for Integration Engine.
 */

/**
 * @typedef {'field'|'object'|'nested'|'collection'|'entity'|'computed'|'constant'} MappingRuleType
 * @typedef {'string'|'number'|'boolean'|'date'|'array'|'object'|'json'|'any'} MappingValueType
 */

/**
 * Enterprise mapping error.
 */
export class EnterpriseIntegrationMappingError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterpriseIntegrationMappingError';
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Lightweight event bus for mapper hooks.
 */
export class EnterpriseIntegrationMapperHooks {
  constructor() {
    this.listeners = new Map();
  }

  on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    this.listeners.get(event)?.delete(handler);
  }

  emit(event, payload) {
    const handlers = this.listeners.get(event);
    if (!handlers) return;

    for (const handler of handlers) {
      try {
        handler(payload);
      } catch {
        // Hook errors must never break mapping execution.
      }
    }
  }
}

/**
 * Enterprise mapping metrics collector.
 */
export class EnterpriseIntegrationMappingMetrics {
  constructor() {
    this.reset();
  }

  reset() {
    this.totalMappings = 0;
    this.successfulMappings = 0;
    this.failedMappings = 0;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.totalDurationMs = 0;
    this.lastMappingAt = null;
  }

  recordSuccess(durationMs) {
    this.totalMappings += 1;
    this.successfulMappings += 1;
    this.totalDurationMs += durationMs;
    this.lastMappingAt = new Date().toISOString();
  }

  recordFailure(durationMs) {
    this.totalMappings += 1;
    this.failedMappings += 1;
    this.totalDurationMs += durationMs;
    this.lastMappingAt = new Date().toISOString();
  }

  recordCacheHit() {
    this.cacheHits += 1;
  }

  recordCacheMiss() {
    this.cacheMisses += 1;
  }

  snapshot() {
    return {
      totalMappings: this.totalMappings,
      successfulMappings: this.successfulMappings,
      failedMappings: this.failedMappings,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      totalDurationMs: this.totalDurationMs,
      averageDurationMs:
        this.totalMappings === 0 ? 0 : this.totalDurationMs / this.totalMappings,
      lastMappingAt: this.lastMappingAt,
    };
  }
}

/**
 * Enterprise mapping audit log.
 */
export class EnterpriseIntegrationMappingAudit {
  constructor({ maxEntries = 1000 } = {}) {
    this.maxEntries = maxEntries;
    this.entries = [];
  }

  record(entry) {
    this.entries.push({
      id: `map_audit_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    });

    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
    }
  }

  list() {
    return [...this.entries];
  }

  clear() {
    this.entries = [];
  }
}

/**
 * In-memory mapping cache.
 */
export class EnterpriseIntegrationMappingCache {
  constructor({ enabled = true, ttlMs = 300000, maxSize = 500 } = {}) {
    this.enabled = enabled;
    this.ttlMs = ttlMs;
    this.maxSize = maxSize;
    this.store = new Map();
  }

  makeKey(profileId, version, input) {
    return JSON.stringify({ profileId, version, input });
  }

  get(key) {
    if (!this.enabled) return undefined;

    const item = this.store.get(key);
    if (!item) return undefined;

    if (Date.now() - item.createdAt > this.ttlMs) {
      this.store.delete(key);
      return undefined;
    }

    return structuredCloneSafe(item.value);
  }

  set(key, value) {
    if (!this.enabled) return;

    if (this.store.size >= this.maxSize) {
      const firstKey = this.store.keys().next().value;
      this.store.delete(firstKey);
    }

    this.store.set(key, {
      value: structuredCloneSafe(value),
      createdAt: Date.now(),
    });
  }

  clear() {
    this.store.clear();
  }
}

/**
 * Mapping registry for templates and profiles.
 */
export class EnterpriseIntegrationMappingRegistry {
  constructor() {
    this.templates = new Map();
    this.profiles = new Map();
    this.versions = new Map();
  }

  registerTemplate(template) {
    validateMappingTemplate(template);
    this.templates.set(template.id, template);
    return template;
  }

  getTemplate(id) {
    return this.templates.get(id) || null;
  }

  listTemplates() {
    return [...this.templates.values()];
  }

  registerProfile(profile) {
    validateMappingProfile(profile);

    const version = profile.version || '1.0.0';
    const storedProfile = {
      enabled: true,
      strict: false,
      cacheable: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...profile,
      version,
    };

    this.profiles.set(profile.id, storedProfile);

    if (!this.versions.has(profile.id)) {
      this.versions.set(profile.id, []);
    }

    this.versions.get(profile.id).push({
      version,
      profile: structuredCloneSafe(storedProfile),
      registeredAt: new Date().toISOString(),
    });

    return storedProfile;
  }

  getProfile(id) {
    return this.profiles.get(id) || null;
  }

  listProfiles() {
    return [...this.profiles.values()];
  }

  getProfileVersions(id) {
    return this.versions.get(id) || [];
  }

  unregisterProfile(id) {
    return this.profiles.delete(id);
  }
}

/**
 * Main Enterprise Integration Mapper.
 */
export class EnterpriseIntegrationMapper {
  constructor(options = {}) {
    this.registry = options.registry || new EnterpriseIntegrationMappingRegistry();
    this.cache = options.cache || new EnterpriseIntegrationMappingCache(options.cacheOptions);
    this.metrics = options.metrics || new EnterpriseIntegrationMappingMetrics();
    this.audit = options.audit || new EnterpriseIntegrationMappingAudit(options.auditOptions);
    this.hooks = options.hooks || new EnterpriseIntegrationMapperHooks();

    this.typeConverters = new Map();
    this.optimizers = new Set();

    this.registerDefaultTypeConverters();
  }

  /**
   * Registers a mapping profile.
   * @param {object} profile
   * @returns {object}
   */
  registerProfile(profile) {
    return this.registry.registerProfile(profile);
  }

  /**
   * Registers a mapping template.
   * @param {object} template
   * @returns {object}
   */
  registerTemplate(template) {
    return this.registry.registerTemplate(template);
  }

  /**
   * Registers a custom type converter.
   * @param {string} from
   * @param {string} to
   * @param {Function} converter
   */
  registerTypeConverter(from, to, converter) {
    this.typeConverters.set(`${from}->${to}`, converter);
  }

  /**
   * Registers an optimizer function.
   * @param {Function} optimizer
   */
  registerOptimizer(optimizer) {
    if (typeof optimizer === 'function') {
      this.optimizers.add(optimizer);
    }
  }

  /**
   * Executes mapping by profile id.
   * @param {string} profileId
   * @param {object} input
   * @param {object} context
   * @returns {object}
   */
  map(profileId, input, context = {}) {
    const startedAt = performanceNow();
    const profile = this.registry.getProfile(profileId);

    if (!profile) {
      throw new EnterpriseIntegrationMappingError(`Mapping profile not found: ${profileId}`, {
        profileId,
      });
    }

    if (profile.enabled === false) {
      throw new EnterpriseIntegrationMappingError(`Mapping profile disabled: ${profileId}`, {
        profileId,
      });
    }

    const cacheKey = this.cache.makeKey(profile.id, profile.version, input);

    if (profile.cacheable) {
      const cached = this.cache.get(cacheKey);
      if (cached !== undefined) {
        this.metrics.recordCacheHit();
        return cached;
      }
      this.metrics.recordCacheMiss();
    }

    this.hooks.emit('mapping:before', { profile, input, context });

    try {
      const optimizedProfile = this.optimizeProfile(profile);
      const output = this.executeProfile(optimizedProfile, input, context);

      this.validateOutput(optimizedProfile, output);

      const durationMs = performanceNow() - startedAt;
      this.metrics.recordSuccess(durationMs);

      this.audit.record({
        type: 'mapping.success',
        profileId: profile.id,
        version: profile.version,
        durationMs,
      });

      this.hooks.emit('mapping:after', { profile, input, output, context, durationMs });

      if (profile.cacheable) {
        this.cache.set(cacheKey, output);
      }

      return output;
    } catch (error) {
      const durationMs = performanceNow() - startedAt;
      this.metrics.recordFailure(durationMs);

      this.audit.record({
        type: 'mapping.failure',
        profileId: profile.id,
        version: profile.version,
        durationMs,
        error: error.message,
      });

      this.hooks.emit('mapping:error', { profile, input, context, error });

      if (profile.recovery?.enabled) {
        return this.recover(profile, input, context, error);
      }

      throw error;
    }
  }

  /**
   * Executes a full mapping profile.
   * @param {object} profile
   * @param {object} input
   * @param {object} context
   * @returns {object}
   */
  executeProfile(profile, input, context) {
    const output = {};

    for (const rule of profile.rules || []) {
      if (!this.evaluateCondition(rule.condition, input, context)) {
        continue;
      }

      this.applyRule(rule, input, output, context, profile);
    }

    return output;
  }

  /**
   * Applies a single mapping rule.
   * @param {object} rule
   * @param {object} input
   * @param {object} output
   * @param {object} context
   * @param {object} profile
   */
  applyRule(rule, input, output, context, profile) {
    const type = rule.type || 'field';

    switch (type) {
      case 'field':
        return this.applyFieldMapping(rule, input, output, context);
      case 'object':
        return this.applyObjectMapping(rule, input, output, context);
      case 'nested':
        return this.applyNestedMapping(rule, input, output, context);
      case 'collection':
        return this.applyCollectionMapping(rule, input, output, context, profile);
      case 'entity':
        return this.applyEntityMapping(rule, input, output, context);
      case 'computed':
        return this.applyComputedMapping(rule, input, output, context);
      case 'constant':
        return setByPath(output, rule.target, rule.value);
      default:
        throw new EnterpriseIntegrationMappingError(`Unsupported mapping rule type: ${type}`, {
          rule,
        });
    }
  }

  applyFieldMapping(rule, input, output, context) {
    let value = getByPath(input, rule.source);

    if (value === undefined && rule.defaultValue !== undefined) {
      value = resolveValue(rule.defaultValue, input, context);
    }

    value = this.transformValue(value, rule, input, context);
    setByPath(output, rule.target, value);
  }

  applyObjectMapping(rule, input, output, context) {
    const sourceObject = rule.source ? getByPath(input, rule.source) : input;
    const targetObject = {};

    for (const childRule of rule.rules || []) {
      this.applyRule(childRule, sourceObject || {}, targetObject, context, null);
    }

    setByPath(output, rule.target, targetObject);
  }

  applyNestedMapping(rule, input, output, context) {
    const sourceValue = getByPath(input, rule.source);
    const nestedOutput = {};

    for (const childRule of rule.rules || []) {
      this.applyRule(childRule, sourceValue || {}, nestedOutput, context, null);
    }

    setByPath(output, rule.target, nestedOutput);
  }

  applyCollectionMapping(rule, input, output, context, profile) {
    const sourceCollection = getByPath(input, rule.source);
    const list = Array.isArray(sourceCollection) ? sourceCollection : [];

    const mapped = list.map((item, index) => {
      const localContext = { ...context, index, item };

      if (rule.profileId) {
        return this.map(rule.profileId, item, localContext);
      }

      const itemOutput = {};
      for (const childRule of rule.rules || []) {
        this.applyRule(childRule, item, itemOutput, localContext, profile);
      }
      return itemOutput;
    });

    setByPath(output, rule.target, mapped);
  }

  applyEntityMapping(rule, input, output, context) {
    const entity = {
      id: resolveValue(rule.id, input, context),
      type: rule.entityType,
      attributes: {},
      relationships: {},
      metadata: {
        mappedAt: new Date().toISOString(),
        mapper: 'EnterpriseIntegrationMapper',
      },
    };

    for (const attr of rule.attributes || []) {
      const value = this.transformValue(getByPath(input, attr.source), attr, input, context);
      setByPath(entity.attributes, attr.target, value);
    }

    for (const rel of rule.relationships || []) {
      setByPath(entity.relationships, rel.target, resolveValue(rel.value, input, context));
    }

    setByPath(output, rule.target, entity);
  }

  applyComputedMapping(rule, input, output, context) {
    if (typeof rule.compute !== 'function') {
      throw new EnterpriseIntegrationMappingError('Computed mapping requires compute function', {
        rule,
      });
    }

    const value = rule.compute(input, context, output);
    setByPath(output, rule.target, this.transformValue(value, rule, input, context));
  }

  transformValue(value, rule, input, context) {
    let next = value;

    if (typeof rule.transform === 'function') {
      next = rule.transform(next, input, context);
    }

    if (rule.fromType && rule.toType) {
      next = this.convertType(next, rule.fromType, rule.toType);
    } else if (rule.toType) {
      next = this.convertType(next, inferType(next), rule.toType);
    }

    if (rule.required && (next === undefined || next === null || next === '')) {
      throw new EnterpriseIntegrationMappingError(`Required mapped value missing: ${rule.target}`, {
        rule,
      });
    }

    return next;
  }

  convertType(value, fromType, toType) {
    if (toType === 'any' || fromType === toType) return value;

    const converter = this.typeConverters.get(`${fromType}->${toType}`);
    if (converter) return converter(value);

    const fallback = this.typeConverters.get(`any->${toType}`);
    if (fallback) return fallback(value);

    throw new EnterpriseIntegrationMappingError(
      `Unsupported type conversion: ${fromType} -> ${toType}`,
      { fromType, toType }
    );
  }

  evaluateCondition(condition, input, context) {
    if (!condition) return true;
    if (typeof condition === 'function') return Boolean(condition(input, context));

    const left = condition.path ? getByPath(input, condition.path) : condition.left;
    const right = resolveValue(condition.value, input, context);

    switch (condition.operator || 'eq') {
      case 'eq':
        return left === right;
      case 'neq':
        return left !== right;
      case 'gt':
        return left > right;
      case 'gte':
        return left >= right;
      case 'lt':
        return left < right;
      case 'lte':
        return left <= right;
      case 'exists':
        return left !== undefined && left !== null;
      case 'empty':
        return left === undefined || left === null || left === '';
      case 'includes':
        return Array.isArray(left) || typeof left === 'string' ? left.includes(right) : false;
      case 'regex':
        return new RegExp(right).test(String(left ?? ''));
      default:
        return false;
    }
  }

  optimizeProfile(profile) {
    let optimized = structuredCloneSafe(profile);

    for (const optimizer of this.optimizers) {
      optimized = optimizer(optimized) || optimized;
    }

    optimized.rules = [...(optimized.rules || [])].sort((a, b) => {
      return Number(Boolean(a.condition)) - Number(Boolean(b.condition));
    });

    return optimized;
  }

  validateOutput(profile, output) {
    if (!profile.outputSchema) return true;

    for (const field of profile.outputSchema.required || []) {
      const value = getByPath(output, field);
      if (value === undefined || value === null || value === '') {
        throw new EnterpriseIntegrationMappingError(`Output validation failed: ${field}`, {
          profileId: profile.id,
          field,
        });
      }
    }

    return true;
  }

  recover(profile, input, context, error) {
    const strategy = profile.recovery.strategy || 'fallback';

    this.hooks.emit('mapping:recovery', { profile, input, context, error, strategy });

    if (strategy === 'fallback') {
      return structuredCloneSafe(profile.recovery.fallbackOutput || {});
    }

    if (strategy === 'partial') {
      try {
        return this.executeProfile(
          {
            ...profile,
            rules: (profile.rules || []).filter((rule) => rule.recoverable !== false),
          },
          input,
          context
        );
      } catch {
        return structuredCloneSafe(profile.recovery.fallbackOutput || {});
      }
    }

    throw error;
  }

  registerDefaultTypeConverters() {
    this.registerTypeConverter('any', 'string', (value) =>
      value === undefined || value === null ? '' : String(value)
    );

    this.registerTypeConverter('any', 'number', (value) => {
      const number = Number(value);
      return Number.isFinite(number) ? number : 0;
    });

    this.registerTypeConverter('any', 'boolean', (value) => {
      if (typeof value === 'boolean') return value;
      if (typeof value === 'string') return ['true', '1', 'yes', 'y'].includes(value.toLowerCase());
      return Boolean(value);
    });

    this.registerTypeConverter('any', 'date', (value) => {
      if (!value) return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date.toISOString();
    });

    this.registerTypeConverter('any', 'array', (value) => {
      if (Array.isArray(value)) return value;
      if (value === undefined || value === null) return [];
      return [value];
    });

    this.registerTypeConverter('any', 'object', (value) => {
      if (value && typeof value === 'object' && !Array.isArray(value)) return value;
      return {};
    });

    this.registerTypeConverter('any', 'json', (value) => JSON.stringify(value));
    this.registerTypeConverter('json', 'object', (value) => JSON.parse(value));
  }

  getMetrics() {
    return this.metrics.snapshot();
  }

  getAuditLog() {
    return this.audit.list();
  }

  clearCache() {
    this.cache.clear();
  }
}

/**
 * Validates a mapping profile.
 * @param {object} profile
 */
export function validateMappingProfile(profile) {
  if (!profile || typeof profile !== 'object') {
    throw new EnterpriseIntegrationMappingError('Mapping profile must be an object');
  }

  if (!profile.id) {
    throw new EnterpriseIntegrationMappingError('Mapping profile requires id');
  }

  if (!Array.isArray(profile.rules)) {
    throw new EnterpriseIntegrationMappingError('Mapping profile requires rules array', {
      profileId: profile.id,
    });
  }

  return true;
}

/**
 * Validates a mapping template.
 * @param {object} template
 */
export function validateMappingTemplate(template) {
  if (!template || typeof template !== 'object') {
    throw new EnterpriseIntegrationMappingError('Mapping template must be an object');
  }

  if (!template.id) {
    throw new EnterpriseIntegrationMappingError('Mapping template requires id');
  }

  return true;
}

/**
 * Creates a field mapping rule.
 */
export function createFieldMapping(source, target, options = {}) {
  return {
    type: 'field',
    source,
    target,
    ...options,
  };
}

/**
 * Creates a constant mapping rule.
 */
export function createConstantMapping(target, value, options = {}) {
  return {
    type: 'constant',
    target,
    value,
    ...options,
  };
}

/**
 * Creates a computed mapping rule.
 */
export function createComputedMapping(target, compute, options = {}) {
  return {
    type: 'computed',
    target,
    compute,
    ...options,
  };
}

/**
 * Gets a nested value by dot path.
 */
export function getByPath(source, path) {
  if (!path) return source;

  return String(path)
    .replace(/\[(\d+)]/g, '.$1')
    .split('.')
    .filter(Boolean)
    .reduce((current, key) => {
      if (current === undefined || current === null) return undefined;
      return current[key];
    }, source);
}

/**
 * Sets a nested value by dot path.
 */
export function setByPath(target, path, value) {
  if (!path) return target;

  const keys = String(path)
    .replace(/\[(\d+)]/g, '.$1')
    .split('.')
    .filter(Boolean);

  let cursor = target;

  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      cursor[key] = value;
      return;
    }

    if (!cursor[key] || typeof cursor[key] !== 'object') {
      cursor[key] = /^\d+$/.test(keys[index + 1]) ? [] : {};
    }

    cursor = cursor[key];
  });

  return target;
}

/**
 * Resolves dynamic value descriptors.
 */
export function resolveValue(value, input, context) {
  if (typeof value === 'function') return value(input, context);

  if (value && typeof value === 'object' && value.$path) {
    return getByPath(input, value.$path);
  }

  if (value && typeof value === 'object' && value.$context) {
    return getByPath(context, value.$context);
  }

  return value;
}

/**
 * Infers runtime type.
 */
export function inferType(value) {
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  if (value === null || value === undefined) return 'any';
  return typeof value === 'object' ? 'object' : typeof value;
}

/**
 * Safe structured clone fallback.
 */
export function structuredCloneSafe(value) {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }

  return JSON.parse(JSON.stringify(value));
}

/**
 * Cross-runtime performance timestamp.
 */
export function performanceNow() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }

  return Date.now();
}

export default EnterpriseIntegrationMapper;