/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * DataSourceNormalizationEngine.js
 *
 * Enterprise-grade normalization engine for multi-provider,
 * multi-adapter and multi-connector data sources.
 */

export class DataSourceNormalizationEngine {
  constructor(dependencies = {}) {
    this.registry = dependencies.registry || null;
    this.providerManager = dependencies.providerManager || null;
    this.adapterManager = dependencies.adapterManager || null;
    this.connectorManager = dependencies.connectorManager || null;
    this.auditManager = dependencies.auditManager || null;
    this.eventBus = dependencies.eventBus || null;
    this.cache = dependencies.cache || new Map();

    this.transformers = new Map();
    this.pipelineStages = new Map();
    this.metrics = this.createInitialMetrics();

    this.registerDefaultTransformers();
    this.registerDefaultStages();
  }

  createInitialMetrics() {
    return {
      totalOperations: 0,
      batchOperations: 0,
      streamingOperations: 0,
      failedOperations: 0,
      cacheHits: 0,
      cacheMisses: 0,
      totalDurationMs: 0,
      lastOperationAt: null
    };
  }

  registerTransformer(name, transformer, options = {}) {
    if (!name || typeof transformer !== "function") {
      throw new Error("A valid transformer name and function are required.");
    }

    this.transformers.set(name, {
      name,
      transformer,
      scope: options.scope || "global",
      priority: Number.isFinite(options.priority) ? options.priority : 100,
      metadata: Object.freeze({ ...(options.metadata || {}) })
    });

    return this;
  }

  registerStage(name, handler, options = {}) {
    if (!name || typeof handler !== "function") {
      throw new Error("A valid stage name and handler are required.");
    }

    this.pipelineStages.set(name, {
      name,
      handler,
      priority: Number.isFinite(options.priority) ? options.priority : 100,
      enabled: options.enabled !== false
    });

    return this;
  }

  async normalize(input, options = {}) {
    const startedAt = performance.now();
    const context = this.createContext(options);

    try {
      const cacheKey = this.createCacheKey(input, context);

      if (context.cacheEnabled && this.cache.has(cacheKey)) {
        this.metrics.cacheHits += 1;
        return this.clone(this.cache.get(cacheKey));
      }

      this.metrics.cacheMisses += 1;

      const normalized = Array.isArray(input)
        ? await this.normalizeBatch(input, context)
        : await this.normalizeRecord(input, context);

      const result = this.attachExecutionMetadata(normalized, context, startedAt);

      if (context.cacheEnabled) {
        this.cache.set(cacheKey, this.clone(result));
      }

      this.recordSuccess(startedAt);
      this.emit("data.normalization.completed", { context, result });
      this.audit("DATA_NORMALIZATION_COMPLETED", { context });

      return result;
    } catch (error) {
      this.recordFailure(startedAt);
      this.emit("data.normalization.failed", { context, error });
      this.audit("DATA_NORMALIZATION_FAILED", {
        context,
        error: this.serializeError(error)
      });
      throw this.wrapError(error, context);
    }
  }

  async normalizeBatch(records, contextOrOptions = {}) {
    const context = contextOrOptions.__isNormalizationContext
      ? contextOrOptions
      : this.createContext(contextOrOptions);

    this.metrics.batchOperations += 1;

    const output = [];

    for (const record of records) {
      output.push(await this.normalizeRecord(record, context));
    }

    return Object.freeze(output);
  }

  async normalizeStream(asyncIterable, options = {}) {
    const context = this.createContext(options);
    this.metrics.streamingOperations += 1;

    const engine = this;

    return {
      async *[Symbol.asyncIterator]() {
        for await (const record of asyncIterable) {
          yield await engine.normalizeRecord(record, context);
        }
      }
    };
  }

  async normalizeIncremental(previousSnapshot, nextSnapshot, options = {}) {
    const context = this.createContext(options);

    const previousMap = new Map(
      (previousSnapshot || []).map((item) => [this.resolveRecordId(item, context), item])
    );

    const normalized = [];

    for (const item of nextSnapshot || []) {
      const id = this.resolveRecordId(item, context);
      const previous = previousMap.get(id);

      if (!previous || this.hasRecordChanged(previous, item)) {
        normalized.push(await this.normalizeRecord(item, context));
      }
    }

    return Object.freeze(normalized);
  }

  async normalizeRecord(record, context) {
    const immutableInput = this.clone(record);

    let workingRecord = immutableInput;

    const stages = [...this.pipelineStages.values()]
      .filter((stage) => stage.enabled)
      .sort((a, b) => a.priority - b.priority);

    const rollbackStack = [];

    for (const stage of stages) {
      const beforeStage = this.clone(workingRecord);

      try {
        workingRecord = await stage.handler(workingRecord, context, this);
        rollbackStack.push({ stage: stage.name, snapshot: beforeStage });
      } catch (error) {
        return this.recoverFromStageError(error, {
          record: workingRecord,
          context,
          stage,
          rollbackStack
        });
      }
    }

    return Object.freeze(workingRecord);
  }

  createContext(options) {
    return Object.freeze({
      __isNormalizationContext: true,
      provider: options.provider || null,
      adapter: options.adapter || null,
      connector: options.connector || null,
      schema: options.schema || null,
      schemaVersion: options.schemaVersion || null,
      targetSchema: options.targetSchema || null,
      fieldMap: options.fieldMap || {},
      aliasMap: options.aliasMap || {},
      enumMap: options.enumMap || {},
      defaultValues: options.defaultValues || {},
      locale: options.locale || "en-US",
      timezone: options.timezone || "UTC",
      currency: options.currency || "EUR",
      nullStrategy: options.nullStrategy || "preserve",
      missingFieldStrategy: options.missingFieldStrategy || "inject-defaults",
      cacheEnabled: options.cacheEnabled === true,
      strictValidation: options.strictValidation === true,
      metadata: Object.freeze({ ...(options.metadata || {}) }),
      transformers: Object.freeze([...(options.transformers || [])])
    });
  }

  registerDefaultStages() {
    this.registerStage("metadata:propagate", this.stagePropagateMetadata, { priority: 10 });
    this.registerStage("mapping:aliases", this.stageApplyAliases, { priority: 20 });
    this.registerStage("mapping:fields", this.stageApplyFieldMapping, { priority: 30 });
    this.registerStage("mapping:nested", this.stageApplyNestedMapping, { priority: 40 });
    this.registerStage("shape:flatten-expand", this.stageShapeNormalization, { priority: 50 });
    this.registerStage("values:defaults", this.stageInjectDefaults, { priority: 60 });
    this.registerStage("values:nulls", this.stageNormalizeNulls, { priority: 70 });
    this.registerStage("transform:registered", this.stageApplyRegisteredTransformers, { priority: 80 });
    this.registerStage("types:normalize", this.stageNormalizeTypes, { priority: 90 });
    this.registerStage("schema:evolution", this.stageSchemaEvolution, { priority: 100 });
    this.registerStage("quality:validate", this.stageValidateQuality, { priority: 110 });
    this.registerStage("metadata:enrich", this.stageEnrichMetadata, { priority: 120 });
  }

  registerDefaultTransformers() {
    this.registerTransformer("string", (value) =>
      typeof value === "string" ? value.trim() : value
    );

    this.registerTransformer("number", (value) => {
      if (value === null || value === undefined || value === "") return value;
      const parsed = Number(String(value).replace(",", "."));
      return Number.isFinite(parsed) ? parsed : value;
    });

    this.registerTransformer("boolean", (value) => {
      if (typeof value === "boolean") return value;
      if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        if (["true", "yes", "y", "1", "si", "sì"].includes(normalized)) return true;
        if (["false", "no", "n", "0"].includes(normalized)) return false;
      }
      return value;
    });

    this.registerTransformer("date", (value, context) => this.normalizeDate(value, context));
    this.registerTransformer("currency", (value, context) => this.normalizeCurrency(value, context));
    this.registerTransformer("array", (value) => Array.isArray(value) ? value : [value]);
    this.registerTransformer("object", (value) =>
      value && typeof value === "object" && !Array.isArray(value) ? value : {}
    );
  }

  stagePropagateMetadata(record, context, engine) {
    return engine.deepMerge(record, {
      _metadata: {
        ...(record._metadata || {}),
        provider: context.provider,
        adapter: context.adapter,
        connector: context.connector,
        schemaVersion: context.schemaVersion,
        normalized: false
      }
    });
  }

  stageApplyAliases(record, context, engine) {
    let output = engine.clone(record);

    for (const [alias, canonical] of Object.entries(context.aliasMap)) {
      if (Object.prototype.hasOwnProperty.call(output, alias)) {
        output[canonical] = output[alias];
        delete output[alias];
      }
    }

    return output;
  }

  stageApplyFieldMapping(record, context, engine) {
    if (!context.fieldMap || Object.keys(context.fieldMap).length === 0) {
      return record;
    }

    const output = {};

    for (const [sourceField, targetField] of Object.entries(context.fieldMap)) {
      const value = engine.getPath(record, sourceField);

      if (value !== undefined) {
        engine.setPath(output, targetField, value);
      }
    }

    return engine.deepMerge(record, output);
  }

  stageApplyNestedMapping(record, context, engine) {
    if (!context.schema?.nestedMappings) return record;

    let output = engine.clone(record);

    for (const mapping of context.schema.nestedMappings) {
      const value = engine.getPath(output, mapping.from);

      if (value !== undefined) {
        engine.setPath(output, mapping.to, value);

        if (mapping.removeSource === true) {
          engine.deletePath(output, mapping.from);
        }
      }
    }

    return output;
  }

  stageShapeNormalization(record, context, engine) {
    if (context.schema?.flatten === true) {
      return engine.flattenObject(record);
    }

    if (context.schema?.expand === true) {
      return engine.expandObject(record);
    }

    return record;
  }

  stageInjectDefaults(record, context, engine) {
    let output = engine.clone(record);

    for (const [field, value] of Object.entries(context.defaultValues)) {
      if (engine.getPath(output, field) === undefined) {
        engine.setPath(output, field, engine.clone(value));
      }
    }

    return output;
  }

  stageNormalizeNulls(record, context, engine) {
    return engine.walk(record, (value) => {
      if (value === undefined) return null;

      if (value === null && context.nullStrategy === "empty-string") {
        return "";
      }

      if (value === "" && context.nullStrategy === "null-empty") {
        return null;
      }

      return value;
    });
  }

  async stageApplyRegisteredTransformers(record, context, engine) {
    let output = engine.clone(record);

    const transformerNames = [
      ...engine.resolveScopedTransformers(context),
      ...context.transformers
    ];

    for (const transformerName of transformerNames) {
      const definition = engine.transformers.get(transformerName);

      if (definition) {
        output = await definition.transformer(output, context, engine);
      }
    }

    return output;
  }

  stageNormalizeTypes(record, context, engine) {
    if (!context.targetSchema?.fields) return record;

    let output = engine.clone(record);

    for (const [field, definition] of Object.entries(context.targetSchema.fields)) {
      const value = engine.getPath(output, field);
      const normalized = engine.normalizeByType(value, definition, context);
      engine.setPath(output, field, normalized);
    }

    return output;
  }

  stageSchemaEvolution(record, context, engine) {
    if (!context.targetSchema?.evolution) return record;

    let output = engine.clone(record);

    for (const rule of context.targetSchema.evolution) {
      if (rule.from && rule.to && engine.getPath(output, rule.from) !== undefined) {
        engine.setPath(output, rule.to, engine.getPath(output, rule.from));

        if (rule.removeLegacy === true) {
          engine.deletePath(output, rule.from);
        }
      }

      if (rule.defaultField && engine.getPath(output, rule.defaultField) === undefined) {
        engine.setPath(output, rule.defaultField, engine.clone(rule.defaultValue));
      }
    }

    return output;
  }

  stageValidateQuality(record, context, engine) {
    if (!context.targetSchema?.fields) return record;

    const errors = [];

    for (const [field, definition] of Object.entries(context.targetSchema.fields)) {
      const value = engine.getPath(record, field);

      if (definition.required === true && (value === undefined || value === null || value === "")) {
        errors.push({
          field,
          code: "REQUIRED_FIELD_MISSING",
          message: `Required field "${field}" is missing.`
        });
      }

      if (definition.enum && value !== undefined && value !== null) {
        if (!definition.enum.includes(value)) {
          errors.push({
            field,
            code: "ENUM_VALUE_INVALID",
            message: `Field "${field}" contains an unsupported enum value.`
          });
        }
      }
    }

    if (errors.length > 0 && context.strictValidation) {
      const error = new Error("Data normalization quality validation failed.");
      error.details = errors;
      throw error;
    }

    return engine.deepMerge(record, {
      _quality: {
        valid: errors.length === 0,
        errors
      }
    });
  }

  stageEnrichMetadata(record, context, engine) {
    return engine.deepMerge(record, {
      _metadata: {
        ...(record._metadata || {}),
        normalized: true,
        normalizedAt: new Date().toISOString(),
        normalizationEngine: "DataSourceNormalizationEngine",
        context: {
          provider: context.provider,
          adapter: context.adapter,
          connector: context.connector,
          locale: context.locale,
          timezone: context.timezone,
          currency: context.currency
        }
      }
    });
  }

  normalizeByType(value, definition, context) {
    if (value === undefined || value === null) return value;

    switch (definition.type) {
      case "string":
        return String(value).trim();

      case "number": {
        const parsed = Number(String(value).replace(",", "."));
        return Number.isFinite(parsed) ? parsed : value;
      }

      case "integer": {
        const parsed = parseInt(value, 10);
        return Number.isFinite(parsed) ? parsed : value;
      }

      case "boolean":
        return this.transformers.get("boolean").transformer(value, context, this);

      case "date":
      case "datetime":
        return this.normalizeDate(value, context);

      case "currency":
        return this.normalizeCurrency(value, context);

      case "enum":
        return this.normalizeEnum(value, definition, context);

      case "array":
        return Array.isArray(value) ? value : [value];

      case "object":
        return value && typeof value === "object" && !Array.isArray(value) ? value : {};

      default:
        return value;
    }
  }

  normalizeDate(value, context) {
    if (!value) return value;

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return {
      value: date.toISOString(),
      timezone: context.timezone
    };
  }

  normalizeCurrency(value, context) {
    if (value === null || value === undefined || value === "") return value;

    const numeric = Number(String(value).replace(/[^\d,.-]/g, "").replace(",", "."));

    return {
      amount: Number.isFinite(numeric) ? numeric : value,
      currency: context.currency,
      locale: context.locale
    };
  }

  normalizeEnum(value, definition, context) {
    const raw = String(value).trim();
    const mapped = context.enumMap?.[definition.name]?.[raw];

    if (mapped !== undefined) {
      return mapped;
    }

    return raw.toUpperCase().replace(/\s+/g, "_");
  }

  resolveScopedTransformers(context) {
    const scopes = [
      `provider:${context.provider}`,
      `adapter:${context.adapter}`,
      `connector:${context.connector}`
    ];

    return [...this.transformers.values()]
      .filter((item) => scopes.includes(item.scope))
      .sort((a, b) => a.priority - b.priority)
      .map((item) => item.name);
  }

  recoverFromStageError(error, payload) {
    const { context, stage, rollbackStack } = payload;

    const lastSnapshot = rollbackStack.length
      ? rollbackStack[rollbackStack.length - 1].snapshot
      : payload.record;

    this.emit("data.normalization.stage.failed", {
      context,
      stage: stage.name,
      error
    });

    if (context.strictValidation) {
      throw error;
    }

    return this.deepMerge(lastSnapshot, {
      _normalizationError: {
        recovered: true,
        failedStage: stage.name,
        message: error.message,
        details: error.details || null
      }
    });
  }

  attachExecutionMetadata(result, context, startedAt) {
    const durationMs = performance.now() - startedAt;

    if (Array.isArray(result)) {
      return Object.freeze(
        result.map((item) =>
          this.deepMerge(item, {
            _execution: {
              durationMs,
              provider: context.provider,
              adapter: context.adapter,
              connector: context.connector
            }
          })
        )
      );
    }

    return this.deepMerge(result, {
      _execution: {
        durationMs,
        provider: context.provider,
        adapter: context.adapter,
        connector: context.connector
      }
    });
  }

  recordSuccess(startedAt) {
    this.metrics.totalOperations += 1;
    this.metrics.totalDurationMs += performance.now() - startedAt;
    this.metrics.lastOperationAt = new Date().toISOString();
  }

  recordFailure(startedAt) {
    this.metrics.totalOperations += 1;
    this.metrics.failedOperations += 1;
    this.metrics.totalDurationMs += performance.now() - startedAt;
    this.metrics.lastOperationAt = new Date().toISOString();
  }

  getMetrics() {
    return Object.freeze({
      ...this.metrics,
      averageDurationMs:
        this.metrics.totalOperations > 0
          ? this.metrics.totalDurationMs / this.metrics.totalOperations
          : 0
    });
  }

  clearCache() {
    this.cache.clear();
    return this;
  }

  createCacheKey(input, context) {
    return JSON.stringify({
      input,
      provider: context.provider,
      adapter: context.adapter,
      connector: context.connector,
      schemaVersion: context.schemaVersion,
      targetSchema: context.targetSchema,
      fieldMap: context.fieldMap,
      aliasMap: context.aliasMap
    });
  }

  resolveRecordId(record, context) {
    const idField = context.schema?.idField || "id";
    return this.getPath(record, idField) || JSON.stringify(record);
  }

  hasRecordChanged(previous, next) {
    return JSON.stringify(previous) !== JSON.stringify(next);
  }

  flattenObject(object, prefix = "", output = {}) {
    for (const [key, value] of Object.entries(object || {})) {
      const nextKey = prefix ? `${prefix}.${key}` : key;

      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        !(value instanceof Date)
      ) {
        this.flattenObject(value, nextKey, output);
      } else {
        output[nextKey] = value;
      }
    }

    return output;
  }

  expandObject(object) {
    const output = {};

    for (const [path, value] of Object.entries(object || {})) {
      this.setPath(output, path, value);
    }

    return output;
  }

  getPath(object, path) {
    if (!path) return undefined;

    return String(path)
      .split(".")
      .reduce((current, key) => {
        if (current === null || current === undefined) return undefined;
        return current[key];
      }, object);
  }

  setPath(object, path, value) {
    const keys = String(path).split(".");
    let cursor = object;

    keys.forEach((key, index) => {
      if (index === keys.length - 1) {
        cursor[key] = value;
        return;
      }

      if (!cursor[key] || typeof cursor[key] !== "object") {
        cursor[key] = {};
      }

      cursor = cursor[key];
    });

    return object;
  }

  deletePath(object, path) {
    const keys = String(path).split(".");
    const last = keys.pop();

    const parent = keys.reduce((current, key) => {
      if (!current || typeof current !== "object") return null;
      return current[key];
    }, object);

    if (parent && Object.prototype.hasOwnProperty.call(parent, last)) {
      delete parent[last];
    }

    return object;
  }

  walk(value, visitor) {
    if (Array.isArray(value)) {
      return Object.freeze(value.map((item) => this.walk(item, visitor)));
    }

    if (value && typeof value === "object" && !(value instanceof Date)) {
      const output = {};

      for (const [key, child] of Object.entries(value)) {
        output[key] = this.walk(child, visitor);
      }

      return Object.freeze(output);
    }

    return visitor(value);
  }

  deepMerge(target, source) {
    const output = this.clone(target);

    for (const [key, value] of Object.entries(source || {})) {
      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        !(value instanceof Date)
      ) {
        output[key] = this.deepMerge(output[key] || {}, value);
      } else {
        output[key] = this.clone(value);
      }
    }

    return Object.freeze(output);
  }

  clone(value) {
    if (value === null || value === undefined) return value;

    if (typeof structuredClone === "function") {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, payload);
    }
  }

  audit(action, payload) {
    if (this.auditManager && typeof this.auditManager.record === "function") {
      this.auditManager.record({
        action,
        module: "DataLayer",
        component: "DataSourceNormalizationEngine",
        payload,
        timestamp: new Date().toISOString()
      });
    }
  }

  wrapError(error, context) {
    const wrapped = new Error(
      `DataSourceNormalizationEngine failed: ${error.message}`
    );

    wrapped.cause = error;
    wrapped.context = context;
    wrapped.details = error.details || null;

    return wrapped;
  }

  serializeError(error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      details: error.details || null
    };
  }
}

export default DataSourceNormalizationEngine;