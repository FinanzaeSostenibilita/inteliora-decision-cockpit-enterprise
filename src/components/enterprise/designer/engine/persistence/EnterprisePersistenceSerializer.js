/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Serializer
 *
 * Path:
 * src/components/enterprise/designer/engine/persistence/EnterprisePersistenceSerializer.js
 */

export class EnterprisePersistenceSerializer {
  static CURRENT_SCHEMA_VERSION = '2.0.0';

  static DEFAULT_NAMESPACE = 'inteliora.enterprise.designer.persistence';

  constructor(options = {}) {
    this.namespace = options.namespace || EnterprisePersistenceSerializer.DEFAULT_NAMESPACE;
    this.schemaVersion = options.schemaVersion || EnterprisePersistenceSerializer.CURRENT_SCHEMA_VERSION;

    this.logger = options.logger || null;
    this.auditProvider = options.auditProvider || null;
    this.migrationEngine = options.migrationEngine || null;
    this.validator = options.validator || null;
    this.compressor = options.compressor || null;
    this.encryptor = options.encryptor || null;
    this.uuidProvider = options.uuidProvider || null;

    this.hooks = {
      beforeSerialize: options.beforeSerialize || null,
      afterSerialize: options.afterSerialize || null,
      beforeDeserialize: options.beforeDeserialize || null,
      afterDeserialize: options.afterDeserialize || null,
      beforeExport: options.beforeExport || null,
      afterExport: options.afterExport || null,
      beforeImport: options.beforeImport || null,
      afterImport: options.afterImport || null,
      onValidation: options.onValidation || null,
      onMigration: options.onMigration || null,
      onRecovery: options.onRecovery || null,
      onChecksum: options.onChecksum || null,
      onError: options.onError || null
    };

    this.metrics = this.createEmptyMetrics();
  }

  serializeWorkspace(workspace = {}, options = {}) {
    const startedAt = this.now();

    try {
      this.invokeHook('beforeSerialize', { workspace, options });

      const normalized = this.normalizeWorkspace(workspace, options);
      const immutablePayload = this.deepFreeze(this.deepClone(normalized));

      const payload = {
        schema: this.createSchemaEnvelope(options),
        metadata: this.serializeMetadata(workspace.metadata, options),
        audit: this.createAuditMetadata('serialize', options),
        workspace: {
          id: normalized.id,
          name: normalized.name,
          description: normalized.description,
          widgets: this.serializeWidgets(normalized.widgets, options),
          layout: this.serializeLayout(normalized.layout, options),
          connections: this.serializeConnections(normalized.connections, options),
          clipboard: this.serializeClipboard(normalized.clipboard, options),
          history: this.serializeHistory(normalized.history, options),
          settings: this.serializeSettings(normalized.settings, options),
          customProperties: this.serializeCustomProperties(normalized.customProperties, options),
          dependencyGraph: this.serializeDependencyGraph(normalized, options)
        }
      };

      payload.integrity = this.createIntegrityBlock(payload, options);
      payload.statistics = this.createSerializationStatistics(payload, startedAt);

      this.runValidation(payload, 'serialize', options);

      const result = this.applyExportPipeline(payload, options);

      this.invokeHook('afterSerialize', { result, options });

      return result;
    } catch (error) {
      return this.handleSerializationError(error, 'serializeWorkspace', options);
    }
  }

  deserializeWorkspace(serialized, options = {}) {
    const startedAt = this.now();

    try {
      this.invokeHook('beforeDeserialize', { serialized, options });

      const imported = this.applyImportPipeline(serialized, options);
      const verified = this.verifyIntegrity(imported, options);

      let migrated = verified;

      if (this.needsMigration(verified)) {
        migrated = this.migratePayload(verified, options);
      }

      this.runValidation(migrated, 'deserialize', options);

      const uuidRemap = options.uuidRemap === false ? new Map() : this.createUuidRemap(migrated);

      const workspace = {
        id: this.remapUuid(migrated.workspace?.id, uuidRemap, options),
        name: migrated.workspace?.name || '',
        description: migrated.workspace?.description || '',
        metadata: this.deserializeMetadata(migrated.metadata, options),
        widgets: this.deserializeWidgets(migrated.workspace?.widgets, uuidRemap, options),
        layout: this.deserializeLayout(migrated.workspace?.layout, uuidRemap, options),
        connections: this.deserializeConnections(migrated.workspace?.connections, uuidRemap, options),
        clipboard: this.deserializeClipboard(migrated.workspace?.clipboard, uuidRemap, options),
        history: this.deserializeHistory(migrated.workspace?.history, uuidRemap, options),
        settings: this.deserializeSettings(migrated.workspace?.settings, options),
        customProperties: this.deserializeCustomProperties(migrated.workspace?.customProperties, options),
        dependencyGraph: this.deserializeDependencyGraph(migrated.workspace?.dependencyGraph, uuidRemap, options)
      };

      workspace.__persistence = {
        schemaVersion: migrated.schema?.version,
        importedAt: this.toISOString(this.now()),
        sourceChecksum: migrated.integrity?.checksum || null,
        uuidRemap: this.mapToObject(uuidRemap),
        statistics: {
          durationMs: this.now() - startedAt,
          widgets: workspace.widgets.length,
          connections: workspace.connections.length,
          historyEntries: workspace.history.entries.length
        }
      };

      this.invokeHook('afterDeserialize', { workspace, options });

      return this.deepFreeze(workspace);
    } catch (error) {
      return this.handleSerializationError(error, 'deserializeWorkspace', options);
    }
  }

  exportWorkspace(workspace = {}, options = {}) {
    this.invokeHook('beforeExport', { workspace, options });

    const serialized = this.serializeWorkspace(workspace, {
      ...options,
      exportMode: true
    });

    this.invokeHook('afterExport', { serialized, options });

    return serialized;
  }

  importWorkspace(serialized, options = {}) {
    this.invokeHook('beforeImport', { serialized, options });

    const workspace = this.deserializeWorkspace(serialized, {
      ...options,
      importMode: true
    });

    this.invokeHook('afterImport', { workspace, options });

    return workspace;
  }

  normalizeWorkspace(workspace = {}, options = {}) {
    return {
      id: workspace.id || this.generateUuid('workspace'),
      name: workspace.name || workspace.title || 'Untitled Workspace',
      description: workspace.description || '',
      metadata: workspace.metadata || {},
      widgets: Array.isArray(workspace.widgets) ? workspace.widgets : [],
      layout: workspace.layout || {},
      connections: Array.isArray(workspace.connections) ? workspace.connections : [],
      clipboard: workspace.clipboard || {},
      history: workspace.history || {},
      settings: workspace.settings || {},
      customProperties: workspace.customProperties || workspace.properties || {},
      options: options || {}
    };
  }

  createSchemaEnvelope(options = {}) {
    return {
      namespace: this.namespace,
      version: this.schemaVersion,
      format: 'json',
      deterministic: true,
      immutable: true,
      createdAt: this.toISOString(this.now()),
      compatibility: {
        backward: options.backwardCompatibility !== false,
        forward: options.forwardCompatibility !== false,
        minSupportedVersion: options.minSupportedVersion || '1.0.0',
        maxTestedVersion: options.maxTestedVersion || this.schemaVersion
      },
      jsonSchema: this.createJsonSchemaReference(options)
    };
  }

  createJsonSchemaReference(options = {}) {
    return {
      id: options.jsonSchemaId || `${this.namespace}.workspace.schema`,
      version: this.schemaVersion,
      type: 'object',
      required: ['schema', 'metadata', 'audit', 'workspace', 'integrity'],
      additionalProperties: true
    };
  }

  serializeMetadata(metadata = {}, options = {}) {
    return this.sortObjectKeys({
      ...this.sanitizePlainObject(metadata),
      serializedAt: this.toISOString(this.now()),
      serializer: 'EnterprisePersistenceSerializer',
      serializerVersion: this.schemaVersion,
      documentVersion: metadata.documentVersion || options.documentVersion || 1,
      tags: Array.isArray(metadata.tags) ? [...metadata.tags].sort() : []
    });
  }

  deserializeMetadata(metadata = {}) {
    return this.deepClone(metadata);
  }

  serializeWidgets(widgets = [], options = {}) {
    return widgets
      .map((widget, index) => {
        const clean = this.sanitizePlainObject(widget);

        return this.sortObjectKeys({
          id: clean.id || this.generateUuid('widget'),
          type: clean.type || 'unknown',
          name: clean.name || clean.title || '',
          index,
          version: clean.version || 1,
          state: this.sanitizePlainObject(clean.state || {}),
          data: this.sanitizePlainObject(clean.data || {}),
          layout: this.sanitizePlainObject(clean.layout || {}),
          bindings: this.sanitizePlainObject(clean.bindings || {}),
          permissions: this.sanitizePlainObject(clean.permissions || {}),
          customProperties: this.sanitizePlainObject(clean.customProperties || clean.properties || {}),
          metadata: this.sanitizePlainObject(clean.metadata || {})
        });
      })
      .sort((a, b) => this.compareStable(a.id, b.id));
  }

  deserializeWidgets(widgets = [], uuidRemap = new Map()) {
    return (Array.isArray(widgets) ? widgets : []).map(widget => ({
      ...this.deepClone(widget),
      id: this.remapUuid(widget.id, uuidRemap)
    }));
  }

  serializeLayout(layout = {}) {
    return this.sortObjectKeys({
      type: layout.type || 'absolute',
      breakpoints: this.sanitizePlainObject(layout.breakpoints || {}),
      containers: this.sanitizePlainObject(layout.containers || {}),
      grid: this.sanitizePlainObject(layout.grid || {}),
      viewport: this.sanitizePlainObject(layout.viewport || {}),
      constraints: this.sanitizePlainObject(layout.constraints || {}),
      responsive: this.sanitizePlainObject(layout.responsive || {}),
      metadata: this.sanitizePlainObject(layout.metadata || {})
    });
  }

  deserializeLayout(layout = {}, uuidRemap = new Map()) {
    return this.remapObjectReferences(this.deepClone(layout || {}), uuidRemap);
  }

  serializeConnections(connections = []) {
    return connections
      .map((connection, index) => {
        const clean = this.sanitizePlainObject(connection);

        return this.sortObjectKeys({
          id: clean.id || this.generateUuid('connection'),
          index,
          source: this.sanitizePlainObject(clean.source || {}),
          target: this.sanitizePlainObject(clean.target || {}),
          type: clean.type || 'default',
          direction: clean.direction || 'outbound',
          rules: this.sanitizePlainObject(clean.rules || {}),
          metadata: this.sanitizePlainObject(clean.metadata || {})
        });
      })
      .sort((a, b) => this.compareStable(a.id, b.id));
  }

  deserializeConnections(connections = [], uuidRemap = new Map()) {
    return (Array.isArray(connections) ? connections : []).map(connection =>
      this.remapObjectReferences(this.deepClone(connection), uuidRemap)
    );
  }

  serializeClipboard(clipboard = {}) {
    return this.sortObjectKeys({
      enabled: clipboard.enabled !== false,
      items: Array.isArray(clipboard.items)
        ? clipboard.items.map(item => this.sanitizePlainObject(item))
        : [],
      history: Array.isArray(clipboard.history)
        ? clipboard.history.map(item => this.sanitizePlainObject(item))
        : [],
      metadata: this.sanitizePlainObject(clipboard.metadata || {})
    });
  }

  deserializeClipboard(clipboard = {}, uuidRemap = new Map()) {
    return this.remapObjectReferences(this.deepClone(clipboard || {}), uuidRemap);
  }

  serializeHistory(history = {}) {
    return this.sortObjectKeys({
      pointer: Number.isInteger(history.pointer) ? history.pointer : -1,
      entries: Array.isArray(history.entries)
        ? history.entries.map((entry, index) =>
            this.sortObjectKeys({
              ...this.sanitizePlainObject(entry),
              index
            })
          )
        : [],
      macros: Array.isArray(history.macros)
        ? history.macros.map(macro => this.sanitizePlainObject(macro))
        : [],
      metadata: this.sanitizePlainObject(history.metadata || {})
    });
  }

  deserializeHistory(history = {}, uuidRemap = new Map()) {
    return this.remapObjectReferences(
      {
        pointer: Number.isInteger(history.pointer) ? history.pointer : -1,
        entries: Array.isArray(history.entries) ? history.entries : [],
        macros: Array.isArray(history.macros) ? history.macros : [],
        metadata: history.metadata || {}
      },
      uuidRemap
    );
  }

  serializeSettings(settings = {}) {
    return this.sortObjectKeys(this.sanitizePlainObject(settings));
  }

  deserializeSettings(settings = {}) {
    return this.deepClone(settings || {});
  }

  serializeCustomProperties(customProperties = {}) {
    return this.sortObjectKeys(this.sanitizePlainObject(customProperties));
  }

  deserializeCustomProperties(customProperties = {}) {
    return this.deepClone(customProperties || {});
  }

  serializeDependencyGraph(workspace = {}) {
    const nodes = [];
    const edges = [];

    for (const widget of workspace.widgets || []) {
      nodes.push({
        id: widget.id,
        type: 'widget',
        label: widget.name || widget.title || widget.type || widget.id
      });
    }

    for (const connection of workspace.connections || []) {
      edges.push({
        id: connection.id || this.generateUuid('edge'),
        source: connection.source?.id || connection.sourceId || null,
        target: connection.target?.id || connection.targetId || null,
        type: connection.type || 'connection'
      });
    }

    return this.sortObjectKeys({
      nodes: nodes.sort((a, b) => this.compareStable(a.id, b.id)),
      edges: edges.sort((a, b) => this.compareStable(a.id, b.id)),
      generatedAt: this.toISOString(this.now())
    });
  }

  deserializeDependencyGraph(graph = {}, uuidRemap = new Map()) {
    return this.remapObjectReferences(this.deepClone(graph || {}), uuidRemap);
  }

  applyExportPipeline(payload, options = {}) {
    let result = this.deepClone(payload);

    if (options.stringify) {
      result = this.stableStringify(result);
    }

    if (options.compress && this.compressor?.compress) {
      result = this.compressor.compress(result, options);
    }

    if (options.encrypt && this.encryptor?.encrypt) {
      result = this.encryptor.encrypt(result, options);
    }

    return result;
  }

  applyImportPipeline(serialized, options = {}) {
    let result = serialized;

    if (options.decrypt && this.encryptor?.decrypt) {
      result = this.encryptor.decrypt(result, options);
    }

    if (options.decompress && this.compressor?.decompress) {
      result = this.compressor.decompress(result, options);
    }

    if (typeof result === 'string') {
      result = JSON.parse(result);
    }

    return this.deepClone(result);
  }

  createIntegrityBlock(payload, options = {}) {
    const clone = this.deepClone(payload);
    delete clone.integrity;
    delete clone.statistics;

    const canonical = this.stableStringify(clone);
    const checksum = this.generateChecksum(canonical);

    const integrity = {
      algorithm: 'fnv1a-32',
      checksum,
      generatedAt: this.toISOString(this.now()),
      byteLength: this.measureByteLength(canonical),
      verified: true
    };

    this.invokeHook('onChecksum', { checksum, integrity, options });

    return integrity;
  }

  verifyIntegrity(payload, options = {}) {
    if (options.verifyIntegrity === false) {
      return payload;
    }

    if (!payload?.integrity?.checksum) {
      throw this.createError('INTEGRITY_MISSING', 'Missing integrity checksum.');
    }

    const clone = this.deepClone(payload);
    const expected = clone.integrity.checksum;

    delete clone.integrity;
    delete clone.statistics;

    const actual = this.generateChecksum(this.stableStringify(clone));

    if (actual !== expected) {
      throw this.createError('INTEGRITY_MISMATCH', 'Serialized payload checksum mismatch.', {
        expected,
        actual
      });
    }

    return payload;
  }

  runValidation(payload, phase, options = {}) {
    const validationContext = {
      phase,
      schemaVersion: payload.schema?.version,
      namespace: payload.schema?.namespace,
      options
    };

    let result = { valid: true, errors: [], warnings: [] };

    if (this.validator?.validate) {
      result = this.validator.validate(payload, validationContext);
    }

    this.invokeHook('onValidation', {
      payload,
      phase,
      result,
      options
    });

    if (result && result.valid === false) {
      throw this.createError('VALIDATION_FAILED', 'Persistence serialization validation failed.', {
        phase,
        errors: result.errors || []
      });
    }

    return result;
  }

  needsMigration(payload) {
    return payload?.schema?.version && payload.schema.version !== this.schemaVersion;
  }

  migratePayload(payload, options = {}) {
    const fromVersion = payload.schema?.version || '0.0.0';
    const toVersion = this.schemaVersion;

    let migrated = this.deepClone(payload);

    if (this.migrationEngine?.migrate) {
      migrated = this.migrationEngine.migrate(migrated, {
        fromVersion,
        toVersion,
        direction: 'import',
        options
      });
    } else if (this.isForwardCompatible(fromVersion, toVersion)) {
      migrated.schema.version = toVersion;
      migrated.schema.compatibility.forwardMigrated = true;
    } else {
      throw this.createError('MIGRATION_REQUIRED', 'No migration engine available for incompatible schema.', {
        fromVersion,
        toVersion
      });
    }

    this.invokeHook('onMigration', {
      fromVersion,
      toVersion,
      payload: migrated,
      options
    });

    return migrated;
  }

  isForwardCompatible(fromVersion, toVersion) {
    const fromMajor = Number(String(fromVersion).split('.')[0]);
    const toMajor = Number(String(toVersion).split('.')[0]);

    return Number.isFinite(fromMajor) && Number.isFinite(toMajor) && fromMajor <= toMajor;
  }

  createUuidRemap(payload) {
    const ids = new Set();

    this.collectIds(payload.workspace, ids);

    const remap = new Map();

    for (const id of ids) {
      remap.set(id, this.generateUuid('imported'));
    }

    return remap;
  }

  collectIds(value, ids) {
    if (!value || typeof value !== 'object') return;

    if (typeof value.id === 'string' && value.id.length > 0) {
      ids.add(value.id);
    }

    if (Array.isArray(value)) {
      for (const item of value) this.collectIds(item, ids);
      return;
    }

    for (const key of Object.keys(value)) {
      this.collectIds(value[key], ids);
    }
  }

  remapUuid(id, uuidRemap = new Map()) {
    if (!id || !uuidRemap?.has?.(id)) return id;
    return uuidRemap.get(id);
  }

  remapObjectReferences(value, uuidRemap = new Map()) {
    if (!value || typeof value !== 'object') return value;

    if (Array.isArray(value)) {
      return value.map(item => this.remapObjectReferences(item, uuidRemap));
    }

    const output = {};

    for (const [key, item] of Object.entries(value)) {
      if (
        typeof item === 'string' &&
        uuidRemap.has(item) &&
        ['id', 'sourceId', 'targetId', 'widgetId', 'parentId', 'childId', 'containerId'].includes(key)
      ) {
        output[key] = uuidRemap.get(item);
      } else {
        output[key] = this.remapObjectReferences(item, uuidRemap);
      }
    }

    return output;
  }

  createAuditMetadata(action, options = {}) {
    const audit = {
      action,
      actor: options.actor || this.auditProvider?.getActor?.() || 'system',
      tenantId: options.tenantId || this.auditProvider?.getTenantId?.() || null,
      sessionId: options.sessionId || this.auditProvider?.getSessionId?.() || null,
      correlationId: options.correlationId || this.generateUuid('correlation'),
      timestamp: this.toISOString(this.now()),
      environment: options.environment || 'enterprise',
      source: 'EnterprisePersistenceSerializer'
    };

    return this.sortObjectKeys(audit);
  }

  createSerializationStatistics(payload, startedAt) {
    const canonical = this.stableStringify(payload);

    return {
      durationMs: this.now() - startedAt,
      byteLength: this.measureByteLength(canonical),
      widgets: payload.workspace?.widgets?.length || 0,
      connections: payload.workspace?.connections?.length || 0,
      historyEntries: payload.workspace?.history?.entries?.length || 0,
      dependencyNodes: payload.workspace?.dependencyGraph?.nodes?.length || 0,
      dependencyEdges: payload.workspace?.dependencyGraph?.edges?.length || 0,
      checksum: payload.integrity?.checksum || null,
      generatedAt: this.toISOString(this.now())
    };
  }

  createEmptyMetrics() {
    return {
      serializations: 0,
      deserializations: 0,
      failures: 0,
      lastDurationMs: 0,
      lastError: null
    };
  }

  stableStringify(value) {
    return JSON.stringify(this.sortObjectKeys(value));
  }

  sortObjectKeys(value) {
    if (Array.isArray(value)) {
      return value.map(item => this.sortObjectKeys(item));
    }

    if (!value || typeof value !== 'object') {
      return value;
    }

    const output = {};

    for (const key of Object.keys(value).sort()) {
      output[key] = this.sortObjectKeys(value[key]);
    }

    return output;
  }

  sanitizePlainObject(value) {
    if (!value || typeof value !== 'object') {
      return value;
    }

    if (Array.isArray(value)) {
      return value.map(item => this.sanitizePlainObject(item));
    }

    const output = {};

    for (const [key, item] of Object.entries(value)) {
      if (this.isUnsafeKey(key)) continue;

      if (typeof item === 'function' || typeof item === 'symbol' || typeof item === 'undefined') {
        continue;
      }

      output[key] = this.sanitizePlainObject(item);
    }

    return output;
  }

  isUnsafeKey(key) {
    return key === '__proto__' || key === 'constructor' || key === 'prototype';
  }

  deepClone(value) {
    if (value === null || typeof value !== 'object') return value;

    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
      return value;
    }

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      this.deepFreeze(value[key]);
    }

    return value;
  }

  generateChecksum(input) {
    let hash = 0x811c9dc5;

    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash +=
        (hash << 1) +
        (hash << 4) +
        (hash << 7) +
        (hash << 8) +
        (hash << 24);
    }

    return `fnv1a32:${(hash >>> 0).toString(16).padStart(8, '0')}`;
  }

  generateUuid(prefix = 'id') {
    if (this.uuidProvider?.generate) {
      return this.uuidProvider.generate(prefix);
    }

    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return `${prefix}_${crypto.randomUUID()}`;
    }

    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }

  measureByteLength(value) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(value).length;
    }

    return String(value).length;
  }

  compareStable(a, b) {
    return String(a || '').localeCompare(String(b || ''));
  }

  mapToObject(map) {
    const output = {};

    if (!map || typeof map.entries !== 'function') {
      return output;
    }

    for (const [key, value] of map.entries()) {
      output[key] = value;
    }

    return output;
  }

  now() {
    return Date.now();
  }

  toISOString(timestamp) {
    return new Date(timestamp).toISOString();
  }

  invokeHook(name, payload) {
    const hook = this.hooks[name];

    if (typeof hook === 'function') {
      hook(payload);
    }

    if (this.logger?.debug) {
      this.logger.debug(`[EnterprisePersistenceSerializer] ${name}`, payload);
    }
  }

  handleSerializationError(error, operation, options = {}) {
    this.metrics.failures += 1;
    this.metrics.lastError = {
      operation,
      message: error.message,
      code: error.code || 'SERIALIZATION_ERROR',
      timestamp: this.toISOString(this.now())
    };

    if (this.logger?.error) {
      this.logger.error(`[EnterprisePersistenceSerializer] ${operation} failed`, error);
    }

    this.invokeHook('onError', {
      operation,
      error,
      options
    });

    if (options.recover && this.hooks.onRecovery) {
      return this.hooks.onRecovery({
        operation,
        error,
        options
      });
    }

    throw error;
  }

  createError(code, message, details = {}) {
    const error = new Error(message);
    error.name = 'EnterprisePersistenceSerializerError';
    error.code = code;
    error.details = details;
    return error;
  }

  getMetrics() {
    return this.deepClone(this.metrics);
  }

  resetMetrics() {
    this.metrics = this.createEmptyMetrics();
  }
}

export default EnterprisePersistenceSerializer;