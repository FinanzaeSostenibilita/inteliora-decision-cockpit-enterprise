/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Integration Engine - EnterpriseIntegrationValidator.js
 *
 * Enterprise-grade validation engine for schemas, payloads, entities,
 * collections, business rules, cross-field constraints and custom validators.
 */

class EnterpriseIntegrationValidator {
  static VERSION = '2.0.0';

  constructor(options = {}) {
    this.options = {
      strict: true,
      abortEarly: false,
      enableCache: true,
      enableAudit: true,
      enableMetrics: true,
      maxCacheSize: 1000,
      ...options
    };

    this.schemas = new Map();
    this.validators = new Map();
    this.profiles = new Map();
    this.cache = new Map();
    this.auditLog = [];
    this.hooks = new Map();

    this.metrics = {
      totalValidations: 0,
      passed: 0,
      failed: 0,
      cacheHits: 0,
      cacheMisses: 0,
      averageDurationMs: 0,
      lastValidationAt: null
    };

    this._registerDefaultValidators();
  }

  /**
   * Registers a validation schema.
   * @param {string} name
   * @param {Object} schema
   * @returns {EnterpriseIntegrationValidator}
   */
  registerSchema(name, schema) {
    this._assertName(name);
    this._assertObject(schema, 'schema');

    this.schemas.set(name, schema);
    this._emit('schema:registered', { name, schema });

    return this;
  }

  /**
   * Registers a custom validator.
   * @param {string} name
   * @param {Function} handler
   * @returns {EnterpriseIntegrationValidator}
   */
  registerValidator(name, handler) {
    this._assertName(name);

    if (typeof handler !== 'function') {
      throw new TypeError('Validator handler must be a function.');
    }

    this.validators.set(name, handler);
    this._emit('validator:registered', { name });

    return this;
  }

  /**
   * Registers a validation profile.
   * @param {string} name
   * @param {Object} profile
   * @returns {EnterpriseIntegrationValidator}
   */
  registerProfile(name, profile) {
    this._assertName(name);
    this._assertObject(profile, 'profile');

    this.profiles.set(name, profile);
    this._emit('profile:registered', { name, profile });

    return this;
  }

  /**
   * Registers an event hook.
   * @param {string} event
   * @param {Function} handler
   * @returns {EnterpriseIntegrationValidator}
   */
  on(event, handler) {
    if (!this.hooks.has(event)) this.hooks.set(event, []);
    this.hooks.get(event).push(handler);
    return this;
  }

  /**
   * Validates a payload against a schema name, schema object or profile.
   * @param {*} payload
   * @param {string|Object} schemaRef
   * @param {Object} context
   * @returns {Object}
   */
  validate(payload, schemaRef, context = {}) {
    const startedAt = Date.now();
    const schema = this._resolveSchema(schemaRef);
    const cacheKey = this._cacheKey(payload, schema, context);

    this.metrics.totalValidations++;
    this.metrics.lastValidationAt = new Date().toISOString();

    if (this.options.enableCache && this.cache.has(cacheKey)) {
      this.metrics.cacheHits++;
      return this.cache.get(cacheKey);
    }

    this.metrics.cacheMisses++;
    this._emit('validation:start', { payload, schema, context });

    const result = {
      valid: true,
      errors: [],
      warnings: [],
      recovered: false,
      report: null,
      metadata: {
        version: EnterpriseIntegrationValidator.VERSION,
        startedAt: new Date(startedAt).toISOString(),
        durationMs: 0,
        schemaName: typeof schemaRef === 'string' ? schemaRef : null
      }
    };

    try {
      this._validateSchema(payload, schema, '', result, context);
      this._validateBusinessRules(payload, schema, result, context);
      this._validateCrossFields(payload, schema, result, context);
      this._runCustomValidators(payload, schema, result, context);

      result.valid = result.errors.length === 0;
    } catch (error) {
      result.valid = false;
      result.errors.push(this._error('VALIDATION_ENGINE_ERROR', '', error.message, null));
      result.recovered = this._recover(error, payload, schema, result, context);
    }

    result.metadata.durationMs = Date.now() - startedAt;
    result.report = this._createReport(result);

    this._updateMetrics(result);
    this._audit(payload, schema, result, context);
    this._cache(cacheKey, result);

    this._emit('validation:end', result);

    return result;
  }

  /**
   * Validates an array collection.
   * @param {Array} collection
   * @param {string|Object} itemSchemaRef
   * @param {Object} context
   * @returns {Object}
   */
  validateCollection(collection, itemSchemaRef, context = {}) {
    if (!Array.isArray(collection)) {
      return {
        valid: false,
        errors: [this._error('TYPE_ERROR', '', 'Expected collection to be an array.', collection)],
        warnings: [],
        report: null
      };
    }

    const results = collection.map((item, index) =>
      this.validate(item, itemSchemaRef, { ...context, collectionIndex: index })
    );

    const errors = results.flatMap((r, index) =>
      r.errors.map(error => ({ ...error, path: `[${index}]${error.path ? `.${error.path}` : ''}` }))
    );

    const warnings = results.flatMap((r, index) =>
      r.warnings.map(warning => ({ ...warning, path: `[${index}]${warning.path ? `.${warning.path}` : ''}` }))
    );

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      items: results,
      report: this._createReport({ valid: errors.length === 0, errors, warnings })
    };
  }

  /**
   * Validates XML text using simple structural checks and optional required tags.
   * @param {string} xml
   * @param {Object} xmlSchema
   * @returns {Object}
   */
  validateXML(xml, xmlSchema = {}) {
    const result = { valid: true, errors: [], warnings: [] };

    if (typeof xml !== 'string' || !xml.trim().startsWith('<')) {
      result.valid = false;
      result.errors.push(this._error('XML_INVALID', '', 'Invalid XML input.', xml));
      return result;
    }

    const tagStack = [];
    const tagPattern = /<\/?([a-zA-Z_][\w:.-]*)(\s[^>]*)?>/g;
    let match;

    while ((match = tagPattern.exec(xml)) !== null) {
      const full = match[0];
      const tag = match[1];

      if (full.startsWith('<?') || full.startsWith('<!--') || full.endsWith('/>')) continue;

      if (full.startsWith('</')) {
        const last = tagStack.pop();
        if (last !== tag) {
          result.valid = false;
          result.errors.push(this._error('XML_STRUCTURE_ERROR', tag, `Unexpected closing tag: ${tag}.`, tag));
        }
      } else {
        tagStack.push(tag);
      }
    }

    if (tagStack.length > 0) {
      result.valid = false;
      result.errors.push(this._error('XML_UNCLOSED_TAG', '', `Unclosed XML tags: ${tagStack.join(', ')}.`, tagStack));
    }

    if (Array.isArray(xmlSchema.requiredTags)) {
      for (const tag of xmlSchema.requiredTags) {
        if (!new RegExp(`<${tag}(\\s|>)`).test(xml)) {
          result.valid = false;
          result.errors.push(this._error('XML_REQUIRED_TAG', tag, `Required XML tag missing: ${tag}.`, null));
        }
      }
    }

    return result;
  }

  /**
   * Clears validation cache.
   * @returns {void}
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Returns validation metrics.
   * @returns {Object}
   */
  getMetrics() {
    return { ...this.metrics };
  }

  /**
   * Returns audit log.
   * @returns {Array}
   */
  getAuditLog() {
    return [...this.auditLog];
  }

  _validateSchema(value, schema, path, result, context) {
    if (!schema) return;

    this._validateType(value, schema, path, result);
    this._validateRequired(value, schema, path, result);
    this._validateConstraints(value, schema, path, result);

    if (schema.type === 'object' && schema.properties && value && typeof value === 'object') {
      for (const [key, childSchema] of Object.entries(schema.properties)) {
        this._validateSchema(value[key], childSchema, path ? `${path}.${key}` : key, result, context);
        if (this.options.abortEarly && result.errors.length) return;
      }
    }

    if (schema.type === 'array' && schema.items && Array.isArray(value)) {
      value.forEach((item, index) => {
        this._validateSchema(item, schema.items, `${path}[${index}]`, result, context);
      });
    }
  }

  _validateType(value, schema, path, result) {
    if (value === undefined || value === null) return;
    if (!schema.type) return;

    const validators = {
      string: v => typeof v === 'string',
      number: v => typeof v === 'number' && !Number.isNaN(v),
      integer: v => Number.isInteger(v),
      boolean: v => typeof v === 'boolean',
      object: v => v !== null && typeof v === 'object' && !Array.isArray(v),
      array: v => Array.isArray(v),
      date: v => !Number.isNaN(Date.parse(v)),
      email: v => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      url: v => typeof v === 'string' && /^https?:\/\/.+/i.test(v)
    };

    if (validators[schema.type] && !validators[schema.type](value)) {
      result.errors.push(this._error('TYPE_ERROR', path, `Expected type ${schema.type}.`, value));
    }
  }

  _validateRequired(value, schema, path, result) {
    if (schema.required === true && (value === undefined || value === null || value === '')) {
      result.errors.push(this._error('REQUIRED_FIELD', path, 'Required field is missing.', value));
    }
  }

  _validateConstraints(value, schema, path, result) {
    if (value === undefined || value === null) return;

    if (schema.minLength !== undefined && String(value).length < schema.minLength) {
      result.errors.push(this._error('MIN_LENGTH', path, `Minimum length is ${schema.minLength}.`, value));
    }

    if (schema.maxLength !== undefined && String(value).length > schema.maxLength) {
      result.errors.push(this._error('MAX_LENGTH', path, `Maximum length is ${schema.maxLength}.`, value));
    }

    if (schema.minimum !== undefined && Number(value) < schema.minimum) {
      result.errors.push(this._error('MINIMUM', path, `Minimum value is ${schema.minimum}.`, value));
    }

    if (schema.maximum !== undefined && Number(value) > schema.maximum) {
      result.errors.push(this._error('MAXIMUM', path, `Maximum value is ${schema.maximum}.`, value));
    }

    if (schema.pattern && typeof value === 'string' && !new RegExp(schema.pattern).test(value)) {
      result.errors.push(this._error('PATTERN', path, `Value does not match pattern ${schema.pattern}.`, value));
    }

    if (schema.enum && !schema.enum.includes(value)) {
      result.errors.push(this._error('ENUM', path, `Value must be one of: ${schema.enum.join(', ')}.`, value));
    }
  }

  _validateBusinessRules(payload, schema, result, context) {
    if (!Array.isArray(schema.businessRules)) return;

    for (const rule of schema.businessRules) {
      const validator = typeof rule.validate === 'function'
        ? rule.validate
        : this.validators.get(rule.validator);

      if (!validator) {
        result.warnings.push(this._warning('BUSINESS_RULE_MISSING', rule.name || '', 'Business rule validator not found.'));
        continue;
      }

      const passed = validator(payload, context, rule);

      if (!passed) {
        result.errors.push(this._error('BUSINESS_RULE_FAILED', rule.name || '', rule.message || 'Business rule failed.', payload));
      }
    }
  }

  _validateCrossFields(payload, schema, result) {
    if (!Array.isArray(schema.crossFields)) return;

    for (const rule of schema.crossFields) {
      const left = this._get(payload, rule.left);
      const right = this._get(payload, rule.right);

      const valid = this._compare(left, right, rule.operator);

      if (!valid) {
        result.errors.push(
          this._error(
            'CROSS_FIELD_ERROR',
            `${rule.left}:${rule.right}`,
            rule.message || `Cross-field validation failed: ${rule.left} ${rule.operator} ${rule.right}.`,
            { left, right }
          )
        );
      }
    }
  }

  _runCustomValidators(payload, schema, result, context) {
    if (!Array.isArray(schema.validators)) return;

    for (const validatorName of schema.validators) {
      const validator = this.validators.get(validatorName);

      if (!validator) {
        result.warnings.push(this._warning('CUSTOM_VALIDATOR_MISSING', validatorName, 'Custom validator not found.'));
        continue;
      }

      const outcome = validator(payload, context, schema);

      if (outcome === false) {
        result.errors.push(this._error('CUSTOM_VALIDATOR_FAILED', validatorName, 'Custom validator failed.', payload));
      } else if (outcome && outcome.valid === false) {
        result.errors.push(...(outcome.errors || []));
      }
    }
  }

  _registerDefaultValidators() {
    this.registerValidator('nonEmptyEntity', entity =>
      entity && typeof entity === 'object' && Object.keys(entity).length > 0
    );

    this.registerValidator('validDateRange', entity => {
      if (!entity.startDate || !entity.endDate) return true;
      return new Date(entity.startDate) <= new Date(entity.endDate);
    });

    this.registerValidator('uniqueCollectionIds', collection => {
      if (!Array.isArray(collection)) return true;
      const ids = collection.map(item => item && item.id).filter(Boolean);
      return ids.length === new Set(ids).size;
    });
  }

  _resolveSchema(schemaRef) {
    if (typeof schemaRef === 'string') {
      if (this.profiles.has(schemaRef)) return this.profiles.get(schemaRef).schema;
      if (this.schemas.has(schemaRef)) return this.schemas.get(schemaRef);
      throw new Error(`Schema or validation profile not found: ${schemaRef}`);
    }

    this._assertObject(schemaRef, 'schemaRef');
    return schemaRef;
  }

  _compare(left, right, operator) {
    switch (operator) {
      case 'eq': return left === right;
      case 'neq': return left !== right;
      case 'gt': return left > right;
      case 'gte': return left >= right;
      case 'lt': return left < right;
      case 'lte': return left <= right;
      case 'existsIf': return right ? left !== undefined && left !== null && left !== '' : true;
      default: return false;
    }
  }

  _recover(error, payload, schema, result, context) {
    this._emit('validation:recovery', { error, payload, schema, result, context });
    return true;
  }

  _createReport(result) {
    return {
      status: result.valid ? 'PASSED' : 'FAILED',
      errorCount: result.errors.length,
      warningCount: result.warnings.length,
      generatedAt: new Date().toISOString(),
      errors: result.errors,
      warnings: result.warnings
    };
  }

  _audit(payload, schema, result, context) {
    if (!this.options.enableAudit) return;

    this.auditLog.push({
      timestamp: new Date().toISOString(),
      valid: result.valid,
      errorCount: result.errors.length,
      warningCount: result.warnings.length,
      context,
      schemaType: schema.type || 'unknown'
    });
  }

  _updateMetrics(result) {
    if (!this.options.enableMetrics) return;

    if (result.valid) this.metrics.passed++;
    else this.metrics.failed++;

    const n = this.metrics.totalValidations;
    const duration = result.metadata.durationMs;

    this.metrics.averageDurationMs =
      ((this.metrics.averageDurationMs * (n - 1)) + duration) / n;
  }

  _cache(key, result) {
    if (!this.options.enableCache) return;

    if (this.cache.size >= this.options.maxCacheSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(key, result);
  }

  _cacheKey(payload, schema, context) {
    return JSON.stringify({
      payload,
      schema,
      context
    });
  }

  _emit(event, payload) {
    const handlers = this.hooks.get(event) || [];

    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (_) {
        // Event hooks must never break validation runtime.
      }
    }
  }

  _get(obj, path) {
    return String(path)
      .split('.')
      .reduce((acc, key) => (acc ? acc[key] : undefined), obj);
  }

  _error(code, path, message, value) {
    return {
      severity: 'error',
      code,
      path,
      message,
      value,
      timestamp: new Date().toISOString()
    };
  }

  _warning(code, path, message) {
    return {
      severity: 'warning',
      code,
      path,
      message,
      timestamp: new Date().toISOString()
    };
  }

  _assertName(name) {
    if (!name || typeof name !== 'string') {
      throw new TypeError('Name must be a non-empty string.');
    }
  }

  _assertObject(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object.`);
    }
  }
}

export default EnterpriseIntegrationValidator;
export { EnterpriseIntegrationValidator };