/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeValidationManager
 *
 * Central enterprise validation engine for Knowledge Objects and Knowledge
 * Structures against registered Knowledge Schemas.
 *
 * Scope:
 * - structural validation
 * - schema conformance validation
 * - field, property, attribute, constraint and reference validation
 * - validation sessions, results, reports, metrics and audit metadata
 *
 * Explicitly out of scope:
 * - AI reasoning
 * - LLM usage
 * - prompt execution
 * - RAG
 * - embeddings
 * - semantic search
 * - ontology reasoning
 * - taxonomy classification
 * - data mapping
 * - data transformation
 * - mutation of Knowledge Objects
 */

export default class AIKnowledgeValidationManager {
  constructor({
    schemaManager,
    registry,
    metadataManager,
    policyManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    auditManager,
    monitoringManager,
    observabilityManager,
    configurationManager,
    logger,
    eventBus,
    clock,
    idGenerator,
    tenantResolver,
    config = {}
  } = {}) {
    this.schemaManager = schemaManager || null;
    this.registry = registry || null;
    this.metadataManager = metadataManager || null;
    this.policyManager = policyManager || null;
    this.governanceManager = governanceManager || null;
    this.complianceManager = complianceManager || null;
    this.securityManager = securityManager || null;
    this.privacyManager = privacyManager || null;
    this.auditManager = auditManager || null;
    this.monitoringManager = monitoringManager || null;
    this.observabilityManager = observabilityManager || null;
    this.configurationManager = configurationManager || null;
    this.logger = logger || console;
    this.eventBus = eventBus || null;
    this.clock = clock || { now: () => new Date() };
    this.idGenerator = idGenerator || (() => `validation_${Date.now()}_${Math.random().toString(36).slice(2)}`);
    this.tenantResolver = tenantResolver || null;

    this.config = Object.freeze({
      strictMode: true,
      stopOnFirstError: false,
      collectWarnings: true,
      enableCache: true,
      enableHistory: true,
      maxHistorySize: 1000,
      maxIssuesPerValidation: 500,
      allowUnknownFields: false,
      validateDefaults: true,
      validateReferences: true,
      validateDependencies: true,
      validateVersionCompatibility: true,
      ...config
    });

    this.validationProfiles = new Map();
    this.validationPolicies = new Map();
    this.validationResults = new Map();
    this.validationHistory = [];
    this.validationCache = new Map();
    this.validationRegistry = new Map();

    this.status = Object.freeze({
      initialized: true,
      lifecycle: 'READY',
      version: '1.0.0',
      component: 'AIKnowledgeValidationManager'
    });

    this._registerDefaultProfiles();
  }

  validateObject(knowledgeObject, options = {}) {
    return this._runValidationSession({
      target: knowledgeObject,
      targetType: 'OBJECT',
      options,
      executor: () => this._validateObjectInternal(knowledgeObject, options)
    });
  }

  validateStructure(knowledgeStructure, options = {}) {
    return this._runValidationSession({
      target: knowledgeStructure,
      targetType: 'STRUCTURE',
      options,
      executor: () => this._validateStructureInternal(knowledgeStructure, options)
    });
  }

  validateEntity(entity, options = {}) {
    return this._runValidationSession({
      target: entity,
      targetType: 'ENTITY',
      options,
      executor: () => this._validateObjectInternal(entity, options)
    });
  }

  validateField(fieldName, value, fieldSchema, options = {}) {
    const context = this._createContext(options);

    const issues = [];
    this._validateField({
      fieldName,
      value,
      fieldSchema,
      object: options.object || {},
      path: fieldName,
      context,
      issues
    });

    return this._buildResult({
      session: this._createSession('FIELD', options),
      targetType: 'FIELD',
      valid: issues.length === 0,
      issues,
      warnings: [],
      metrics: this._calculateMetrics(issues, []),
      context
    });
  }

  validateBatch(items = [], options = {}) {
    const session = this._createSession('BATCH', options);
    const startedAt = this._now();

    const results = items.map((item, index) => {
      const itemOptions = {
        ...options,
        batchIndex: index,
        correlationId: session.correlationId
      };

      return options.targetType === 'STRUCTURE'
        ? this.validateStructure(item, itemOptions)
        : this.validateObject(item, itemOptions);
    });

    const issues = results.flatMap((result, index) =>
      result.issues.map(issue => ({
        ...issue,
        batchIndex: index
      }))
    );

    const warnings = results.flatMap((result, index) =>
      result.warnings.map(warning => ({
        ...warning,
        batchIndex: index
      }))
    );

    const valid = results.every(result => result.valid);

    return this._finalizeResult(this._buildResult({
      session,
      targetType: 'BATCH',
      valid,
      issues,
      warnings,
      metrics: {
        ...this._calculateMetrics(issues, warnings),
        itemCount: items.length,
        validItemCount: results.filter(result => result.valid).length,
        invalidItemCount: results.filter(result => !result.valid).length,
        durationMs: this._durationSince(startedAt)
      },
      context: this._createContext(options),
      children: results
    }));
  }

  registerValidationProfile(profileName, profileDefinition = {}) {
    this._assertNonEmptyString(profileName, 'profileName');

    const profile = Object.freeze({
      name: profileName,
      strictMode: this.config.strictMode,
      allowUnknownFields: this.config.allowUnknownFields,
      validateDefaults: this.config.validateDefaults,
      validateReferences: this.config.validateReferences,
      validateDependencies: this.config.validateDependencies,
      validateVersionCompatibility: this.config.validateVersionCompatibility,
      rules: [],
      metadata: {},
      ...profileDefinition,
      registeredAt: this._now()
    });

    this.validationProfiles.set(profileName, profile);
    this._emit('validation.profile.registered', { profileName, profile });

    return profile;
  }

  registerValidationPolicy(policyName, policyDefinition = {}) {
    this._assertNonEmptyString(policyName, 'policyName');

    const policy = Object.freeze({
      name: policyName,
      severity: 'ERROR',
      enabled: true,
      rules: [],
      metadata: {},
      ...policyDefinition,
      registeredAt: this._now()
    });

    this.validationPolicies.set(policyName, policy);
    this._emit('validation.policy.registered', { policyName, policy });

    return policy;
  }

  registerRule(ruleName, ruleDefinition = {}) {
    this._assertNonEmptyString(ruleName, 'ruleName');

    const rule = Object.freeze({
      name: ruleName,
      type: 'CUSTOM_CONSTRAINT',
      severity: 'ERROR',
      enabled: true,
      metadata: {},
      validate: typeof ruleDefinition.validate === 'function' ? ruleDefinition.validate : null,
      ...ruleDefinition,
      registeredAt: this._now()
    });

    this.validationRegistry.set(ruleName, rule);
    this._emit('validation.rule.registered', { ruleName, rule });

    return rule;
  }

  getValidationResult(resultId) {
    return this.validationResults.get(resultId) || null;
  }

  getValidationHistory({ tenantId, schemaId, targetType, valid, limit = 100 } = {}) {
    return this.validationHistory
      .filter(item => tenantId === undefined || item.tenantId === tenantId)
      .filter(item => schemaId === undefined || item.schemaId === schemaId)
      .filter(item => targetType === undefined || item.targetType === targetType)
      .filter(item => valid === undefined || item.valid === valid)
      .slice(-Math.max(0, limit));
  }

  queryValidationResults(predicate) {
    if (typeof predicate !== 'function') {
      return Array.from(this.validationResults.values());
    }

    return Array.from(this.validationResults.values()).filter(predicate);
  }

  clearValidationCache() {
    const size = this.validationCache.size;
    this.validationCache.clear();
    this._emit('validation.cache.cleared', { size });
    return { cleared: size };
  }

  getStatus() {
    return {
      ...this.status,
      profiles: this.validationProfiles.size,
      policies: this.validationPolicies.size,
      rules: this.validationRegistry.size,
      cachedEntries: this.validationCache.size,
      historyEntries: this.validationHistory.length,
      storedResults: this.validationResults.size
    };
  }

  createValidationReport(resultIdOrResult) {
    const result = typeof resultIdOrResult === 'string'
      ? this.getValidationResult(resultIdOrResult)
      : resultIdOrResult;

    if (!result) {
      throw new Error('Validation result not found');
    }

    return Object.freeze({
      reportId: `report_${result.resultId}`,
      resultId: result.resultId,
      generatedAt: this._now(),
      status: result.valid ? 'VALID' : 'INVALID',
      summary: result.summary,
      statistics: result.metrics,
      issues: result.issues,
      warnings: result.warnings,
      audit: result.audit,
      context: result.context
    });
  }

  _validateObjectInternal(object, options) {
    const context = this._createContext(options);
    const schema = this._resolveSchema(object, options);
    const profile = this._resolveProfile(options);
    const issues = [];
    const warnings = [];

    this._validateSchemaAvailability(schema, issues);

    if (schema) {
      this._validateObjectShape(object, schema, profile, context, issues, warnings);
      this._validateRequiredFields(object, schema, context, issues);
      this._validateOptionalFields(object, schema, context, issues, warnings);
      this._validateUnknownFields(object, schema, profile, context, issues, warnings);
      this._validateSchemaConstraints(object, schema, context, issues, warnings);
      this._validateDependencies(object, schema, profile, context, issues);
      this._validateReferences(object, schema, profile, context, issues);
      this._validateVersionCompatibility(object, schema, profile, context, issues);
      this._validateRegisteredRules(object, schema, context, issues, warnings);
    }

    return {
      schema,
      context,
      issues,
      warnings
    };
  }

  _validateStructureInternal(structure, options) {
    const context = this._createContext(options);
    const schema = this._resolveSchema(structure, options);
    const profile = this._resolveProfile(options);
    const issues = [];
    const warnings = [];

    this._validateSchemaAvailability(schema, issues);

    if (!this._isPlainObject(structure)) {
      issues.push(this._issue('INVALID_STRUCTURE', 'Structure must be an object', 'ERROR', '$'));
    }

    if (schema) {
      this._validateObjectShape(structure, schema, profile, context, issues, warnings);

      const nodes = Array.isArray(structure.nodes) ? structure.nodes : [];
      const edges = Array.isArray(structure.edges) ? structure.edges : [];

      if (schema.requiresNodes && !Array.isArray(structure.nodes)) {
        issues.push(this._issue('REQUIRED_NODES_MISSING', 'Structure requires a nodes array', 'ERROR', 'nodes'));
      }

      if (schema.requiresEdges && !Array.isArray(structure.edges)) {
        issues.push(this._issue('REQUIRED_EDGES_MISSING', 'Structure requires an edges array', 'ERROR', 'edges'));
      }

      nodes.forEach((node, index) => {
        this._validateNestedObject(node, schema.nodeSchema || schema.items, context, issues, warnings, `nodes[${index}]`);
      });

      edges.forEach((edge, index) => {
        this._validateNestedObject(edge, schema.edgeSchema || schema.edgeItems, context, issues, warnings, `edges[${index}]`);
      });

      this._validateSchemaConstraints(structure, schema, context, issues, warnings);
      this._validateDependencies(structure, schema, profile, context, issues);
      this._validateReferences(structure, schema, profile, context, issues);
      this._validateVersionCompatibility(structure, schema, profile, context, issues);
      this._validateRegisteredRules(structure, schema, context, issues, warnings);
    }

    return {
      schema,
      context,
      issues,
      warnings
    };
  }

  _validateObjectShape(object, schema, profile, context, issues, warnings) {
    if (!this._isPlainObject(object)) {
      issues.push(this._issue('INVALID_OBJECT', 'Knowledge Object must be a plain object', 'ERROR', '$'));
      return;
    }

    const properties = schema.properties || schema.fields || schema.attributes || {};

    Object.entries(properties).forEach(([fieldName, fieldSchema]) => {
      this._validateField({
        fieldName,
        value: object[fieldName],
        fieldSchema,
        object,
        path: fieldName,
        context,
        issues,
        warnings,
        profile
      });
    });
  }

  _validateField({ fieldName, value, fieldSchema = {}, object, path, context, issues, warnings = [], profile }) {
    const exists = Object.prototype.hasOwnProperty.call(object, fieldName);

    if (!exists && fieldSchema.required === true) {
      issues.push(this._issue('REQUIRED_FIELD_MISSING', `Required field "${fieldName}" is missing`, 'ERROR', path));
      return;
    }

    if (!exists) {
      return;
    }

    if (value === undefined || value === null) {
      if (fieldSchema.nullable !== true) {
        issues.push(this._issue('NULL_NOT_ALLOWED', `Field "${fieldName}" cannot be null`, 'ERROR', path));
      }
      return;
    }

    this._validateDataType(fieldName, value, fieldSchema, path, issues);
    this._validateCardinality(fieldName, value, fieldSchema, path, issues);
    this._validateDefaultValue(fieldName, value, fieldSchema, path, issues);
    this._validateEnum(fieldName, value, fieldSchema, path, issues);
    this._validatePattern(fieldName, value, fieldSchema, path, issues);
    this._validateRange(fieldName, value, fieldSchema, path, issues);

    if (this._isPlainObject(fieldSchema.properties) && this._isPlainObject(value)) {
      Object.entries(fieldSchema.properties).forEach(([childName, childSchema]) => {
        this._validateField({
          fieldName: childName,
          value: value[childName],
          fieldSchema: childSchema,
          object: value,
          path: `${path}.${childName}`,
          context,
          issues,
          warnings,
          profile
        });
      });
    }

    if (Array.isArray(value) && fieldSchema.items) {
      value.forEach((item, index) => {
        this._validateNestedObject(item, fieldSchema.items, context, issues, warnings, `${path}[${index}]`);
      });
    }
  }

  _validateNestedObject(object, schema, context, issues, warnings, basePath) {
    if (!schema) {
      return;
    }

    if (!this._isPlainObject(object)) {
      issues.push(this._issue('INVALID_NESTED_OBJECT', `Nested value at "${basePath}" must be an object`, 'ERROR', basePath));
      return;
    }

    const properties = schema.properties || schema.fields || {};

    Object.entries(properties).forEach(([fieldName, fieldSchema]) => {
      this._validateField({
        fieldName,
        value: object[fieldName],
        fieldSchema,
        object,
        path: `${basePath}.${fieldName}`,
        context,
        issues,
        warnings
      });
    });
  }

  _validateRequiredFields(object, schema, context, issues) {
    const required = Array.isArray(schema.required) ? schema.required : [];

    required.forEach(fieldName => {
      if (!Object.prototype.hasOwnProperty.call(object, fieldName)) {
        issues.push(this._issue('REQUIRED_FIELD_MISSING', `Required field "${fieldName}" is missing`, 'ERROR', fieldName));
      }
    });
  }

  _validateOptionalFields(object, schema, context, issues, warnings) {
    const optional = Array.isArray(schema.optional) ? schema.optional : [];

    optional.forEach(fieldName => {
      if (
        Object.prototype.hasOwnProperty.call(object, fieldName) &&
        object[fieldName] === undefined
      ) {
        warnings.push(this._issue('OPTIONAL_FIELD_UNDEFINED', `Optional field "${fieldName}" is undefined`, 'WARNING', fieldName));
      }
    });
  }

  _validateUnknownFields(object, schema, profile, context, issues, warnings) {
    const allowUnknownFields = profile.allowUnknownFields ?? this.config.allowUnknownFields;
    const properties = schema.properties || schema.fields || schema.attributes || {};
    const knownFields = new Set([
      ...Object.keys(properties),
      ...(Array.isArray(schema.required) ? schema.required : []),
      ...(Array.isArray(schema.optional) ? schema.optional : [])
    ]);

    Object.keys(object).forEach(fieldName => {
      if (!knownFields.has(fieldName) && !allowUnknownFields) {
        issues.push(this._issue('UNKNOWN_FIELD', `Field "${fieldName}" is not defined in schema`, 'ERROR', fieldName));
      }
    });
  }

  _validateDataType(fieldName, value, fieldSchema, path, issues) {
    const expectedType = fieldSchema.type || fieldSchema.dataType;

    if (!expectedType) {
      return;
    }

    const valid = this._matchesType(value, expectedType);

    if (!valid) {
      issues.push(this._issue(
        'INVALID_DATA_TYPE',
        `Field "${fieldName}" must be of type "${expectedType}"`,
        'ERROR',
        path,
        { expectedType, actualType: this._getType(value) }
      ));
    }
  }

  _validateCardinality(fieldName, value, fieldSchema, path, issues) {
    if (!Array.isArray(value)) {
      return;
    }

    if (Number.isInteger(fieldSchema.minItems) && value.length < fieldSchema.minItems) {
      issues.push(this._issue('CARDINALITY_MIN_VIOLATION', `Field "${fieldName}" has fewer items than allowed`, 'ERROR', path));
    }

    if (Number.isInteger(fieldSchema.maxItems) && value.length > fieldSchema.maxItems) {
      issues.push(this._issue('CARDINALITY_MAX_VIOLATION', `Field "${fieldName}" has more items than allowed`, 'ERROR', path));
    }

    if (fieldSchema.uniqueItems === true && new Set(value.map(item => JSON.stringify(item))).size !== value.length) {
      issues.push(this._issue('CARDINALITY_UNIQUE_VIOLATION', `Field "${fieldName}" must contain unique items`, 'ERROR', path));
    }
  }

  _validateDefaultValue(fieldName, value, fieldSchema, path, issues) {
    if (!this.config.validateDefaults || !Object.prototype.hasOwnProperty.call(fieldSchema, 'default')) {
      return;
    }

    if (!this._matchesType(fieldSchema.default, fieldSchema.type || fieldSchema.dataType || this._getType(value))) {
      issues.push(this._issue('INVALID_DEFAULT_VALUE', `Default value for "${fieldName}" is not type-compatible`, 'ERROR', path));
    }
  }

  _validateEnum(fieldName, value, fieldSchema, path, issues) {
    if (!Array.isArray(fieldSchema.enum)) {
      return;
    }

    if (!fieldSchema.enum.includes(value)) {
      issues.push(this._issue('ENUM_VIOLATION', `Field "${fieldName}" contains a value outside the allowed enum`, 'ERROR', path));
    }
  }

  _validatePattern(fieldName, value, fieldSchema, path, issues) {
    if (!fieldSchema.pattern || typeof value !== 'string') {
      return;
    }

    const regex = new RegExp(fieldSchema.pattern);

    if (!regex.test(value)) {
      issues.push(this._issue('PATTERN_VIOLATION', `Field "${fieldName}" does not match the required pattern`, 'ERROR', path));
    }
  }

  _validateRange(fieldName, value, fieldSchema, path, issues) {
    if (typeof value !== 'number') {
      return;
    }

    if (typeof fieldSchema.minimum === 'number' && value < fieldSchema.minimum) {
      issues.push(this._issue('MINIMUM_VIOLATION', `Field "${fieldName}" is below the minimum value`, 'ERROR', path));
    }

    if (typeof fieldSchema.maximum === 'number' && value > fieldSchema.maximum) {
      issues.push(this._issue('MAXIMUM_VIOLATION', `Field "${fieldName}" is above the maximum value`, 'ERROR', path));
    }
  }

  _validateSchemaConstraints(object, schema, context, issues, warnings) {
    const constraints = Array.isArray(schema.constraints) ? schema.constraints : [];

    constraints.forEach(constraint => {
      if (constraint.enabled === false) {
        return;
      }

      const fieldValue = object[constraint.field];

      if (constraint.operator === 'exists' && !Object.prototype.hasOwnProperty.call(object, constraint.field)) {
        issues.push(this._issue('CONSTRAINT_EXISTS_VIOLATION', constraint.message || `Constraint failed for "${constraint.field}"`, constraint.severity || 'ERROR', constraint.field));
      }

      if (constraint.operator === 'equals' && fieldValue !== constraint.value) {
        issues.push(this._issue('CONSTRAINT_EQUALS_VIOLATION', constraint.message || `Constraint failed for "${constraint.field}"`, constraint.severity || 'ERROR', constraint.field));
      }

      if (constraint.operator === 'notEquals' && fieldValue === constraint.value) {
        issues.push(this._issue('CONSTRAINT_NOT_EQUALS_VIOLATION', constraint.message || `Constraint failed for "${constraint.field}"`, constraint.severity || 'ERROR', constraint.field));
      }
    });
  }

  _validateDependencies(object, schema, profile, context, issues) {
    if ((profile.validateDependencies ?? this.config.validateDependencies) !== true) {
      return;
    }

    const dependencies = schema.dependencies || {};

    Object.entries(dependencies).forEach(([fieldName, requiredDependencies]) => {
      if (!Object.prototype.hasOwnProperty.call(object, fieldName)) {
        return;
      }

      const requiredList = Array.isArray(requiredDependencies)
        ? requiredDependencies
        : [requiredDependencies];

      requiredList.forEach(dependency => {
        if (!Object.prototype.hasOwnProperty.call(object, dependency)) {
          issues.push(this._issue(
            'DEPENDENCY_VIOLATION',
            `Field "${fieldName}" requires dependency "${dependency}"`,
            'ERROR',
            fieldName,
            { dependency }
          ));
        }
      });
    });
  }

  _validateReferences(object, schema, profile, context, issues) {
    if ((profile.validateReferences ?? this.config.validateReferences) !== true) {
      return;
    }

    const references = Array.isArray(schema.references) ? schema.references : [];

    references.forEach(reference => {
      const value = object[reference.field];

      if (reference.required === true && (value === undefined || value === null || value === '')) {
        issues.push(this._issue('REFERENCE_MISSING', `Reference "${reference.field}" is required`, 'ERROR', reference.field));
      }

      if (value !== undefined && reference.type && !this._matchesType(value, reference.type)) {
        issues.push(this._issue('REFERENCE_TYPE_VIOLATION', `Reference "${reference.field}" has invalid type`, 'ERROR', reference.field));
      }
    });
  }

  _validateVersionCompatibility(object, schema, profile, context, issues) {
    if ((profile.validateVersionCompatibility ?? this.config.validateVersionCompatibility) !== true) {
      return;
    }

    const objectVersion = object.schemaVersion || object.version;
    const compatibleVersions = schema.compatibleVersions || schema.supportedVersions;

    if (!objectVersion || !Array.isArray(compatibleVersions)) {
      return;
    }

    if (!compatibleVersions.includes(objectVersion)) {
      issues.push(this._issue(
        'VERSION_COMPATIBILITY_VIOLATION',
        `Object version "${objectVersion}" is not compatible with schema`,
        'ERROR',
        'version',
        { objectVersion, compatibleVersions }
      ));
    }
  }

  _validateRegisteredRules(object, schema, context, issues, warnings) {
    const ruleNames = Array.isArray(schema.validationRules) ? schema.validationRules : [];

    ruleNames.forEach(ruleName => {
      const rule = this.validationRegistry.get(ruleName);

      if (!rule || rule.enabled === false || typeof rule.validate !== 'function') {
        return;
      }

      const outcome = rule.validate({
        value: object,
        schema,
        context: Object.freeze({ ...context })
      });

      if (outcome === true || outcome === undefined) {
        return;
      }

      const issue = this._issue(
        rule.code || 'CUSTOM_RULE_VIOLATION',
        rule.message || `Validation rule "${ruleName}" failed`,
        rule.severity || 'ERROR',
        rule.path || '$',
        { ruleName }
      );

      if (issue.severity === 'WARNING') {
        warnings.push(issue);
      } else {
        issues.push(issue);
      }
    });
  }

  _resolveSchema(target, options) {
    if (options.schema) {
      return options.schema;
    }

    const schemaId =
      options.schemaId ||
      target?.schemaId ||
      target?.metadata?.schemaId ||
      target?.type ||
      target?.kind;

    if (!schemaId) {
      return null;
    }

    if (this.schemaManager?.getSchema) {
      return this.schemaManager.getSchema(schemaId, options);
    }

    if (this.schemaManager?.resolveSchema) {
      return this.schemaManager.resolveSchema(schemaId, options);
    }

    if (this.registry?.get) {
      return this.registry.get(schemaId);
    }

    if (this.registry?.resolve) {
      return this.registry.resolve(schemaId);
    }

    return null;
  }

  _resolveProfile(options) {
    if (options.profile) {
      return {
        ...this.validationProfiles.get(options.profile),
        ...options.profileOverrides
      };
    }

    if (options.profileName && this.validationProfiles.has(options.profileName)) {
      return {
        ...this.validationProfiles.get(options.profileName),
        ...options.profileOverrides
      };
    }

    return this.validationProfiles.get('default');
  }

  _runValidationSession({ target, targetType, options, executor }) {
    const session = this._createSession(targetType, options);
    const startedAt = this._now();

    this._emit('validation.session.started', { session, targetType });

    try {
      const cacheKey = this._createCacheKey(target, targetType, options);

      if (this.config.enableCache && cacheKey && this.validationCache.has(cacheKey)) {
        const cached = this.validationCache.get(cacheKey);

        return {
          ...cached,
          cache: {
            hit: true,
            key: cacheKey
          }
        };
      }

      this._executeGovernanceHooks('beforeValidation', { target, targetType, session, options });

      const outcome = executor();
      const issues = this._limitIssues(outcome.issues || []);
      const warnings = this._limitIssues(outcome.warnings || []);
      const valid = issues.length === 0;

      const result = this._finalizeResult(this._buildResult({
        session,
        targetType,
        valid,
        issues,
        warnings,
        metrics: {
          ...this._calculateMetrics(issues, warnings),
          durationMs: this._durationSince(startedAt)
        },
        context: outcome.context,
        schema: outcome.schema
      }));

      if (this.config.enableCache && cacheKey) {
        this.validationCache.set(cacheKey, result);
      }

      this._executeGovernanceHooks('afterValidation', { target, targetType, session, result, options });
      this._emit('validation.session.completed', { session, result });

      return result;
    } catch (error) {
      const issue = this._issue('VALIDATION_ENGINE_ERROR', error.message, 'ERROR', '$');

      const result = this._finalizeResult(this._buildResult({
        session,
        targetType,
        valid: false,
        issues: [issue],
        warnings: [],
        metrics: {
          errorCount: 1,
          warningCount: 0,
          issueCount: 1,
          durationMs: this._durationSince(startedAt)
        },
        context: this._createContext(options)
      }));

      this._emit('validation.session.failed', { session, error: error.message, result });
      this._log('error', 'Knowledge validation failed', { error, result });

      return result;
    }
  }

  _buildResult({ session, targetType, valid, issues, warnings, metrics, context, schema, children }) {
    const resultId = this.idGenerator();

    return Object.freeze({
      resultId,
      sessionId: session.sessionId,
      correlationId: session.correlationId,
      targetType,
      valid,
      status: valid ? 'VALID' : 'INVALID',
      schemaId: schema?.id || schema?.schemaId || context?.schemaId || null,
      schemaVersion: schema?.version || null,
      issues: Object.freeze(issues),
      warnings: Object.freeze(warnings),
      summary: Object.freeze({
        valid,
        status: valid ? 'VALID' : 'INVALID',
        issueCount: issues.length,
        warningCount: warnings.length,
        errorCount: issues.filter(issue => issue.severity === 'ERROR').length
      }),
      metrics: Object.freeze(metrics),
      audit: Object.freeze({
        createdAt: this._now(),
        component: 'AIKnowledgeValidationManager',
        tenantId: context.tenantId,
        executionContextId: context.executionContextId,
        decisionContextId: context.decisionContextId
      }),
      context: Object.freeze(context),
      children: children ? Object.freeze(children) : undefined
    });
  }

  _finalizeResult(result) {
    this.validationResults.set(result.resultId, result);

    if (this.config.enableHistory) {
      this.validationHistory.push({
        resultId: result.resultId,
        sessionId: result.sessionId,
        tenantId: result.context.tenantId,
        schemaId: result.schemaId,
        targetType: result.targetType,
        valid: result.valid,
        status: result.status,
        createdAt: result.audit.createdAt
      });

      while (this.validationHistory.length > this.config.maxHistorySize) {
        this.validationHistory.shift();
      }
    }

    this._recordObservability(result);
    return result;
  }

  _createSession(targetType, options) {
    return Object.freeze({
      sessionId: this.idGenerator(),
      correlationId: options.correlationId || this.idGenerator(),
      targetType,
      profileName: options.profileName || 'default',
      tenantId: this._resolveTenantId(options),
      startedAt: this._now(),
      lifecycle: 'ACTIVE'
    });
  }

  _createContext(options) {
    return {
      tenantId: this._resolveTenantId(options),
      executionContextId: options.executionContextId || null,
      decisionContextId: options.decisionContextId || null,
      schemaId: options.schemaId || null,
      profileName: options.profileName || 'default',
      validationMode: options.validationMode || 'STANDARD',
      batchIndex: options.batchIndex ?? null,
      metadata: Object.freeze({ ...(options.metadata || {}) })
    };
  }

  _resolveTenantId(options) {
    if (options.tenantId) {
      return options.tenantId;
    }

    if (typeof this.tenantResolver === 'function') {
      return this.tenantResolver(options);
    }

    return 'default';
  }

  _validateSchemaAvailability(schema, issues) {
    if (!schema) {
      issues.push(this._issue('SCHEMA_NOT_FOUND', 'No schema could be resolved for validation', 'ERROR', '$'));
    }
  }

  _matchesType(value, expectedType) {
    const types = Array.isArray(expectedType) ? expectedType : [expectedType];

    return types.some(type => {
      if (type === 'array') return Array.isArray(value);
      if (type === 'object') return this._isPlainObject(value);
      if (type === 'integer') return Number.isInteger(value);
      if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
      if (type === 'string') return typeof value === 'string';
      if (type === 'boolean') return typeof value === 'boolean';
      if (type === 'null') return value === null;
      return typeof value === type;
    });
  }

  _getType(value) {
    if (Array.isArray(value)) return 'array';
    if (value === null) return 'null';
    if (Number.isInteger(value)) return 'integer';
    return typeof value;
  }

  _isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  _issue(code, message, severity, path, metadata = {}) {
    return Object.freeze({
      code,
      message,
      severity,
      path,
      metadata: Object.freeze(metadata),
      createdAt: this._now()
    });
  }

  _limitIssues(issues) {
    return issues.slice(0, this.config.maxIssuesPerValidation);
  }

  _calculateMetrics(issues, warnings) {
    return {
      issueCount: issues.length,
      warningCount: warnings.length,
      errorCount: issues.filter(issue => issue.severity === 'ERROR').length,
      criticalCount: issues.filter(issue => issue.severity === 'CRITICAL').length
    };
  }

  _createCacheKey(target, targetType, options) {
    if (options.disableCache === true) {
      return null;
    }

    try {
      return JSON.stringify({
        targetType,
        tenantId: this._resolveTenantId(options),
        schemaId: options.schemaId || target?.schemaId || target?.metadata?.schemaId || null,
        profileName: options.profileName || 'default',
        target
      });
    } catch {
      return null;
    }
  }

  _executeGovernanceHooks(hookName, payload) {
    const hooks = [
      this.governanceManager,
      this.complianceManager,
      this.securityManager,
      this.privacyManager,
      this.policyManager
    ];

    hooks.forEach(manager => {
      const hook = manager?.[hookName];

      if (typeof hook === 'function') {
        hook.call(manager, payload);
      }
    });
  }

  _recordObservability(result) {
    if (this.monitoringManager?.recordMetric) {
      this.monitoringManager.recordMetric('knowledge.validation.completed', {
        valid: result.valid,
        issueCount: result.summary.issueCount,
        warningCount: result.summary.warningCount,
        tenantId: result.context.tenantId
      });
    }

    if (this.observabilityManager?.trace) {
      this.observabilityManager.trace('AIKnowledgeValidationManager.result', {
        resultId: result.resultId,
        sessionId: result.sessionId,
        status: result.status
      });
    }

    if (this.auditManager?.record) {
      this.auditManager.record('KNOWLEDGE_VALIDATION_RESULT', result.audit);
    }
  }

  _emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }

    if (this.eventBus?.dispatchEvent && typeof Event === 'function') {
      this.eventBus.dispatchEvent(new CustomEvent(eventName, { detail: payload }));
    }
  }

  _log(level, message, metadata) {
    const loggerMethod = this.logger?.[level] || this.logger?.log;

    if (typeof loggerMethod === 'function') {
      loggerMethod.call(this.logger, message, metadata);
    }
  }

  _now() {
    const value = this.clock.now();
    return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
  }

  _durationSince(startedAtIso) {
    return Math.max(0, new Date(this._now()).getTime() - new Date(startedAtIso).getTime());
  }

  _assertNonEmptyString(value, fieldName) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${fieldName} must be a non-empty string`);
    }
  }

  _registerDefaultProfiles() {
    this.registerValidationProfile('default', {
      strictMode: this.config.strictMode,
      allowUnknownFields: this.config.allowUnknownFields,
      validateDefaults: this.config.validateDefaults,
      validateReferences: this.config.validateReferences,
      validateDependencies: this.config.validateDependencies,
      validateVersionCompatibility: this.config.validateVersionCompatibility
    });

    this.registerValidationProfile('strict', {
      strictMode: true,
      allowUnknownFields: false,
      validateDefaults: true,
      validateReferences: true,
      validateDependencies: true,
      validateVersionCompatibility: true
    });

    this.registerValidationProfile('permissive', {
      strictMode: false,
      allowUnknownFields: true,
      validateDefaults: false,
      validateReferences: false,
      validateDependencies: false,
      validateVersionCompatibility: false
    });
  }
}