/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine — EnterprisePersistenceValidator
 *
 * Enterprise-grade validation layer for persisted workspaces, exports,
 * imports, snapshots, metadata, settings, layout, widgets, connections,
 * clipboard, history, dependencies, checksums, compatibility, migration
 * pre-checks, integrity and security validation hooks.
 */

class EnterprisePersistenceValidator {
  static DEFAULT_VERSION = '2.0.0';

  static DEFAULT_OPTIONS = Object.freeze({
    strict: true,
    immutable: true,
    allowUnknownTopLevelKeys: false,
    allowUnknownWidgetProperties: true,
    allowUnknownSettingsProperties: true,
    verifyChecksum: true,
    verifyIntegrity: true,
    validateSecurity: true,
    validateCompatibility: true,
    validateMigrationPreChecks: true,
    collectPerformanceMetrics: true,
    maxWidgets: 5000,
    maxConnections: 10000,
    maxHistoryEntries: 2000,
    maxClipboardEntries: 500,
    maxMetadataSizeBytes: 262144,
    maxCustomPropertyDepth: 8,
    maxCustomPropertyKeys: 1000,
    supportedVersions: ['2.0.0'],
    minimumCompatibleVersion: '2.0.0'
  });

  constructor(options = {}) {
    this.options = Object.freeze({
      ...EnterprisePersistenceValidator.DEFAULT_OPTIONS,
      ...options
    });

    this.logger = options.logger || null;
    this.securityHooks = Array.isArray(options.securityHooks) ? [...options.securityHooks] : [];
    this.recoveryHooks = Array.isArray(options.recoveryHooks) ? [...options.recoveryHooks] : [];
    this.compatibilityHooks = Array.isArray(options.compatibilityHooks) ? [...options.compatibilityHooks] : [];
    this.schemaRegistry = new Map();

    this.registerDefaultSchemas();
  }

  validateWorkspace(workspace, context = {}) {
    return this.runValidation('workspace', workspace, context, report => {
      this.validateObjectRoot(workspace, report, 'workspace');
      this.validateTopLevelSchema(workspace, report);
      this.validateVersion(workspace, report);
      this.validateMetadata(workspace?.metadata, report);
      this.validateSettings(workspace?.settings, report);
      this.validateWidgets(workspace?.widgets, report);
      this.validateLayout(workspace?.layout, workspace?.widgets, report);
      this.validateConnections(workspace?.connections, workspace?.widgets, report);
      this.validateClipboard(workspace?.clipboard, report);
      this.validateHistory(workspace?.history, report);
      this.validateDependencyGraph(workspace, report);
      this.validateCustomProperties(workspace?.customProperties, report, 'workspace.customProperties');
      this.validateCompatibility(workspace, report);
      this.validateIntegrity(workspace, report);
      this.validateChecksum(workspace, report);
      this.validateSecurity(workspace, report, context);
      this.validateRecovery(workspace, report, context);
    });
  }

  validateImport(payload, context = {}) {
    return this.runValidation('import', payload, context, report => {
      this.validateObjectRoot(payload, report, 'importPayload');
      this.validateExportEnvelope(payload, report, false);

      const workspace = payload?.workspace || payload;
      this.validateWorkspaceIntoReport(workspace, report, {
        ...context,
        mode: 'import'
      });

      this.validateMigrationPreChecks(workspace, report);
    });
  }

  validateExport(payload, context = {}) {
    return this.runValidation('export', payload, context, report => {
      this.validateObjectRoot(payload, report, 'exportPayload');
      this.validateExportEnvelope(payload, report, true);

      const workspace = payload?.workspace || payload;
      this.validateWorkspaceIntoReport(workspace, report, {
        ...context,
        mode: 'export'
      });
    });
  }

  validateSnapshot(snapshot, context = {}) {
    return this.runValidation('snapshot', snapshot, context, report => {
      this.validateObjectRoot(snapshot, report, 'snapshot');
      this.requireString(snapshot, 'id', report, 'snapshot.id');
      this.validateUUID(snapshot?.id, report, 'snapshot.id');
      this.requireString(snapshot, 'createdAt', report, 'snapshot.createdAt');
      this.validateTimestamp(snapshot?.createdAt, report, 'snapshot.createdAt');

      if (!snapshot?.workspace) {
        this.addIssue(report, 'error', 'SNAPSHOT_WORKSPACE_MISSING', 'Snapshot workspace is required.', 'snapshot.workspace');
        return;
      }

      this.validateWorkspaceIntoReport(snapshot.workspace, report, {
        ...context,
        mode: 'snapshot'
      });
    });
  }

  validateWidget(widget, context = {}) {
    return this.runValidation('widget', widget, context, report => {
      this.validateSingleWidget(widget, report, 'widget');
    });
  }

  validateLayoutDocument(layout, widgets = [], context = {}) {
    return this.runValidation('layout', layout, context, report => {
      this.validateLayout(layout, widgets, report);
    });
  }

  validateConnectionsDocument(connections, widgets = [], context = {}) {
    return this.runValidation('connections', connections, context, report => {
      this.validateConnections(connections, widgets, report);
    });
  }

  validateWorkspaceIntoReport(workspace, report, context = {}) {
    const nested = this.validateWorkspace(workspace, context);
    this.mergeReports(report, nested);
  }

  registerSchema(name, schema) {
    if (!name || typeof name !== 'string') {
      throw new TypeError('Schema name must be a non-empty string.');
    }

    if (!schema || typeof schema !== 'object') {
      throw new TypeError('Schema must be an object.');
    }

    this.schemaRegistry.set(name, this.deepFreeze(this.deepClone(schema)));
    return this;
  }

  registerSecurityHook(hook) {
    if (typeof hook !== 'function') {
      throw new TypeError('Security hook must be a function.');
    }

    this.securityHooks.push(hook);
    return this;
  }

  registerRecoveryHook(hook) {
    if (typeof hook !== 'function') {
      throw new TypeError('Recovery hook must be a function.');
    }

    this.recoveryHooks.push(hook);
    return this;
  }

  registerCompatibilityHook(hook) {
    if (typeof hook !== 'function') {
      throw new TypeError('Compatibility hook must be a function.');
    }

    this.compatibilityHooks.push(hook);
    return this;
  }

  registerDefaultSchemas() {
    this.registerSchema('workspace', {
      type: 'object',
      required: ['id', 'version', 'metadata', 'widgets', 'layout', 'connections', 'settings'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        version: { type: 'string' },
        metadata: { type: 'object' },
        widgets: { type: 'array' },
        layout: { type: 'object' },
        connections: { type: 'array' },
        settings: { type: 'object' },
        clipboard: { type: ['object', 'array', 'null'] },
        history: { type: ['object', 'array', 'null'] },
        customProperties: { type: ['object', 'null'] },
        checksum: { type: ['string', 'null'] },
        integrity: { type: ['object', 'null'] }
      }
    });

    this.registerSchema('widget', {
      type: 'object',
      required: ['id', 'type'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        type: { type: 'string' },
        title: { type: ['string', 'null'] },
        config: { type: ['object', 'null'] },
        data: {},
        position: { type: ['object', 'null'] },
        size: { type: ['object', 'null'] },
        customProperties: { type: ['object', 'null'] }
      }
    });

    this.registerSchema('connection', {
      type: 'object',
      required: ['id', 'source', 'target'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        source: { type: 'string' },
        target: { type: 'string' },
        type: { type: ['string', 'null'] },
        metadata: { type: ['object', 'null'] }
      }
    });
  }

  runValidation(type, target, context, executor) {
    const startedAt = this.now();
    const report = this.createReport(type, context, startedAt);

    try {
      executor(report);
    } catch (error) {
      this.addIssue(
        report,
        'fatal',
        'VALIDATION_RUNTIME_ERROR',
        error && error.message ? error.message : 'Unexpected validation runtime error.',
        '$',
        { stack: error?.stack }
      );
    }

    this.finalizeReport(report, startedAt);
    this.logReport(report);
    return this.options.immutable ? this.deepFreeze(report) : report;
  }

  createReport(type, context, startedAt) {
    return {
      id: this.createValidationId(type, startedAt),
      type,
      valid: true,
      status: 'valid',
      startedAt: new Date(startedAt).toISOString(),
      completedAt: null,
      context: this.sanitizeContext(context),
      issues: [],
      warnings: [],
      statistics: {
        errors: 0,
        warnings: 0,
        fatals: 0,
        validatedObjects: 0,
        validatedArrays: 0,
        validatedWidgets: 0,
        validatedConnections: 0,
        validatedLayoutItems: 0,
        validatedHistoryEntries: 0,
        validatedClipboardEntries: 0,
        validatedCustomProperties: 0,
        securityHooksExecuted: 0,
        recoveryHooksExecuted: 0,
        compatibilityHooksExecuted: 0
      },
      performance: {
        startedAt,
        completedAt: null,
        durationMs: 0
      }
    };
  }

  finalizeReport(report, startedAt) {
    const completedAt = this.now();
    report.completedAt = new Date(completedAt).toISOString();
    report.performance.completedAt = completedAt;
    report.performance.durationMs = completedAt - startedAt;

    report.valid = report.statistics.errors === 0 && report.statistics.fatals === 0;
    report.status = report.statistics.fatals > 0
      ? 'fatal'
      : report.statistics.errors > 0
        ? 'invalid'
        : report.statistics.warnings > 0
          ? 'valid_with_warnings'
          : 'valid';
  }

  validateObjectRoot(value, report, path) {
    if (!this.isPlainObject(value)) {
      this.addIssue(report, 'fatal', 'ROOT_INVALID', `${path} must be an object.`, path);
      return false;
    }

    report.statistics.validatedObjects += 1;
    return true;
  }

  validateTopLevelSchema(workspace, report) {
    this.validateJsonSchema(workspace, this.schemaRegistry.get('workspace'), report, 'workspace');

    if (!this.options.allowUnknownTopLevelKeys && this.isPlainObject(workspace)) {
      const allowed = new Set(Object.keys(this.schemaRegistry.get('workspace').properties));

      for (const key of Object.keys(workspace)) {
        if (!allowed.has(key)) {
          this.addIssue(report, 'warning', 'UNKNOWN_TOP_LEVEL_KEY', `Unknown top-level key "${key}".`, `workspace.${key}`);
        }
      }
    }
  }

  validateJsonSchema(value, schema, report, path = '$') {
    if (!schema || typeof schema !== 'object') {
      this.addIssue(report, 'error', 'JSON_SCHEMA_MISSING', 'JSON Schema definition is missing.', path);
      return false;
    }

    const result = this.evaluateJsonSchema(value, schema, path);
    for (const issue of result.issues) {
      this.addIssue(report, issue.severity, issue.code, issue.message, issue.path, issue.details);
    }

    return result.valid;
  }

  evaluateJsonSchema(value, schema, path) {
    const issues = [];

    const add = (severity, code, message, issuePath = path, details = undefined) => {
      issues.push({ severity, code, message, path: issuePath, details });
    };

    if (schema.required && Array.isArray(schema.required)) {
      for (const key of schema.required) {
        if (!this.hasOwn(value, key)) {
          add('error', 'JSON_SCHEMA_REQUIRED', `Required property "${key}" is missing.`, `${path}.${key}`);
        }
      }
    }

    if (schema.type !== undefined && !this.matchesJsonType(value, schema.type)) {
      add('error', 'JSON_SCHEMA_TYPE', `Expected type ${JSON.stringify(schema.type)}.`, path, {
        actual: this.getJsonType(value)
      });
      return { valid: false, issues };
    }

    if (schema.format === 'uuid' && typeof value === 'string' && !this.isUUID(value)) {
      add('error', 'JSON_SCHEMA_UUID', 'Value must be a valid UUID.', path);
    }

    if (schema.properties && this.isPlainObject(value)) {
      for (const [key, childSchema] of Object.entries(schema.properties)) {
        if (this.hasOwn(value, key)) {
          const childResult = this.evaluateJsonSchema(value[key], childSchema, `${path}.${key}`);
          issues.push(...childResult.issues);
        }
      }
    }

    if (Array.isArray(value) && schema.items) {
      value.forEach((item, index) => {
        const childResult = this.evaluateJsonSchema(item, schema.items, `${path}[${index}]`);
        issues.push(...childResult.issues);
      });
    }

    return {
      valid: !issues.some(issue => issue.severity === 'error' || issue.severity === 'fatal'),
      issues
    };
  }

  validateVersion(workspace, report) {
    const version = workspace?.version;

    if (!version || typeof version !== 'string') {
      this.addIssue(report, 'error', 'VERSION_MISSING', 'Workspace version is required.', 'workspace.version');
      return;
    }

    if (!this.isSemanticVersion(version)) {
      this.addIssue(report, 'error', 'VERSION_INVALID', 'Workspace version must be semantic.', 'workspace.version', { version });
      return;
    }

    if (!this.options.supportedVersions.includes(version)) {
      this.addIssue(report, 'warning', 'VERSION_UNSUPPORTED', `Workspace version "${version}" is not explicitly supported.`, 'workspace.version', {
        supportedVersions: this.options.supportedVersions
      });
    }

    if (this.compareVersions(version, this.options.minimumCompatibleVersion) < 0) {
      this.addIssue(report, 'error', 'VERSION_BELOW_MINIMUM', 'Workspace version is below the minimum compatible version.', 'workspace.version', {
        version,
        minimumCompatibleVersion: this.options.minimumCompatibleVersion
      });
    }
  }

  validateMetadata(metadata, report) {
    if (!this.isPlainObject(metadata)) {
      this.addIssue(report, 'error', 'METADATA_INVALID', 'Metadata must be an object.', 'workspace.metadata');
      return;
    }

    report.statistics.validatedObjects += 1;

    this.requireString(metadata, 'createdAt', report, 'workspace.metadata.createdAt', false);
    this.requireString(metadata, 'updatedAt', report, 'workspace.metadata.updatedAt', false);

    if (metadata.createdAt) this.validateTimestamp(metadata.createdAt, report, 'workspace.metadata.createdAt');
    if (metadata.updatedAt) this.validateTimestamp(metadata.updatedAt, report, 'workspace.metadata.updatedAt');

    if (metadata.createdAt && metadata.updatedAt) {
      const created = Date.parse(metadata.createdAt);
      const updated = Date.parse(metadata.updatedAt);

      if (!Number.isNaN(created) && !Number.isNaN(updated) && updated < created) {
        this.addIssue(report, 'warning', 'METADATA_TIME_INVERSION', 'updatedAt is earlier than createdAt.', 'workspace.metadata.updatedAt');
      }
    }

    const metadataSize = this.estimateSizeBytes(metadata);
    if (metadataSize > this.options.maxMetadataSizeBytes) {
      this.addIssue(report, 'error', 'METADATA_SIZE_EXCEEDED', 'Metadata size exceeds enterprise limit.', 'workspace.metadata', {
        sizeBytes: metadataSize,
        limitBytes: this.options.maxMetadataSizeBytes
      });
    }
  }

  validateSettings(settings, report) {
    if (!this.isPlainObject(settings)) {
      this.addIssue(report, 'error', 'SETTINGS_INVALID', 'Settings must be an object.', 'workspace.settings');
      return;
    }

    report.statistics.validatedObjects += 1;

    const forbiddenKeys = ['__proto__', 'prototype', 'constructor'];
    this.detectForbiddenKeys(settings, forbiddenKeys, report, 'workspace.settings');

    if (this.hasOwn(settings, 'theme') && typeof settings.theme !== 'string') {
      this.addIssue(report, 'error', 'SETTINGS_THEME_INVALID', 'settings.theme must be a string.', 'workspace.settings.theme');
    }

    if (this.hasOwn(settings, 'locale') && typeof settings.locale !== 'string') {
      this.addIssue(report, 'error', 'SETTINGS_LOCALE_INVALID', 'settings.locale must be a string.', 'workspace.settings.locale');
    }

    if (this.hasOwn(settings, 'permissions') && !this.isPlainObject(settings.permissions)) {
      this.addIssue(report, 'error', 'SETTINGS_PERMISSIONS_INVALID', 'settings.permissions must be an object.', 'workspace.settings.permissions');
    }

    this.validateCustomProperties(settings.customProperties, report, 'workspace.settings.customProperties');
  }

  validateWidgets(widgets, report) {
    if (!Array.isArray(widgets)) {
      this.addIssue(report, 'error', 'WIDGETS_INVALID', 'widgets must be an array.', 'workspace.widgets');
      return;
    }

    report.statistics.validatedArrays += 1;

    if (widgets.length > this.options.maxWidgets) {
      this.addIssue(report, 'error', 'WIDGET_LIMIT_EXCEEDED', 'Widget count exceeds enterprise limit.', 'workspace.widgets', {
        count: widgets.length,
        limit: this.options.maxWidgets
      });
    }

    const ids = new Set();

    widgets.forEach((widget, index) => {
      const path = `workspace.widgets[${index}]`;
      this.validateSingleWidget(widget, report, path);

      if (widget?.id) {
        if (ids.has(widget.id)) {
          this.addIssue(report, 'error', 'WIDGET_DUPLICATE_ID', `Duplicate widget id "${widget.id}".`, `${path}.id`);
        }
        ids.add(widget.id);
      }
    });
  }

  validateSingleWidget(widget, report, path) {
    this.validateJsonSchema(widget, this.schemaRegistry.get('widget'), report, path);

    if (!this.isPlainObject(widget)) return;

    report.statistics.validatedWidgets += 1;

    this.validateUUID(widget.id, report, `${path}.id`);
    this.detectForbiddenKeys(widget, ['__proto__', 'prototype', 'constructor'], report, path);

    if (widget.position !== undefined && widget.position !== null) {
      this.validateRectLikeObject(widget.position, report, `${path}.position`, ['x', 'y']);
    }

    if (widget.size !== undefined && widget.size !== null) {
      this.validateRectLikeObject(widget.size, report, `${path}.size`, ['width', 'height']);

      if (widget.size.width <= 0 || widget.size.height <= 0) {
        this.addIssue(report, 'error', 'WIDGET_SIZE_NON_POSITIVE', 'Widget size must be positive.', `${path}.size`);
      }
    }

    if (widget.config !== undefined && widget.config !== null && !this.isPlainObject(widget.config)) {
      this.addIssue(report, 'error', 'WIDGET_CONFIG_INVALID', 'Widget config must be an object.', `${path}.config`);
    }

    this.validateCustomProperties(widget.customProperties, report, `${path}.customProperties`);
  }

  validateLayout(layout, widgets, report) {
    if (!this.isPlainObject(layout)) {
      this.addIssue(report, 'error', 'LAYOUT_INVALID', 'layout must be an object.', 'workspace.layout');
      return;
    }

    report.statistics.validatedObjects += 1;

    const widgetIds = new Set(Array.isArray(widgets) ? widgets.map(widget => widget?.id).filter(Boolean) : []);

    if (layout.items !== undefined) {
      if (!Array.isArray(layout.items)) {
        this.addIssue(report, 'error', 'LAYOUT_ITEMS_INVALID', 'layout.items must be an array.', 'workspace.layout.items');
      } else {
        report.statistics.validatedArrays += 1;

        const seen = new Set();

        layout.items.forEach((item, index) => {
          const path = `workspace.layout.items[${index}]`;
          report.statistics.validatedLayoutItems += 1;

          if (!this.isPlainObject(item)) {
            this.addIssue(report, 'error', 'LAYOUT_ITEM_INVALID', 'Layout item must be an object.', path);
            return;
          }

          if (!item.widgetId || typeof item.widgetId !== 'string') {
            this.addIssue(report, 'error', 'LAYOUT_WIDGET_ID_MISSING', 'Layout item widgetId is required.', `${path}.widgetId`);
          } else {
            if (seen.has(item.widgetId)) {
              this.addIssue(report, 'error', 'LAYOUT_DUPLICATE_WIDGET_ID', `Duplicate layout item for widget "${item.widgetId}".`, `${path}.widgetId`);
            }

            if (widgetIds.size > 0 && !widgetIds.has(item.widgetId)) {
              this.addIssue(report, 'error', 'LAYOUT_ORPHAN_WIDGET', `Layout references unknown widget "${item.widgetId}".`, `${path}.widgetId`);
            }

            seen.add(item.widgetId);
          }

          this.validateRectLikeObject(item, report, path, ['x', 'y', 'width', 'height']);

          if (item.width <= 0 || item.height <= 0) {
            this.addIssue(report, 'error', 'LAYOUT_ITEM_SIZE_NON_POSITIVE', 'Layout item width and height must be positive.', path);
          }
        });
      }
    }

    if (layout.grid !== undefined && layout.grid !== null && !this.isPlainObject(layout.grid)) {
      this.addIssue(report, 'error', 'LAYOUT_GRID_INVALID', 'layout.grid must be an object.', 'workspace.layout.grid');
    }

    if (layout.breakpoints !== undefined && !Array.isArray(layout.breakpoints)) {
      this.addIssue(report, 'error', 'LAYOUT_BREAKPOINTS_INVALID', 'layout.breakpoints must be an array.', 'workspace.layout.breakpoints');
    }
  }

  validateConnections(connections, widgets, report) {
    if (!Array.isArray(connections)) {
      this.addIssue(report, 'error', 'CONNECTIONS_INVALID', 'connections must be an array.', 'workspace.connections');
      return;
    }

    report.statistics.validatedArrays += 1;

    if (connections.length > this.options.maxConnections) {
      this.addIssue(report, 'error', 'CONNECTION_LIMIT_EXCEEDED', 'Connection count exceeds enterprise limit.', 'workspace.connections', {
        count: connections.length,
        limit: this.options.maxConnections
      });
    }

    const widgetIds = new Set(Array.isArray(widgets) ? widgets.map(widget => widget?.id).filter(Boolean) : []);
    const connectionIds = new Set();

    connections.forEach((connection, index) => {
      const path = `workspace.connections[${index}]`;
      this.validateJsonSchema(connection, this.schemaRegistry.get('connection'), report, path);

      if (!this.isPlainObject(connection)) return;

      report.statistics.validatedConnections += 1;

      this.validateUUID(connection.id, report, `${path}.id`);

      if (connectionIds.has(connection.id)) {
        this.addIssue(report, 'error', 'CONNECTION_DUPLICATE_ID', `Duplicate connection id "${connection.id}".`, `${path}.id`);
      }
      connectionIds.add(connection.id);

      if (connection.source && widgetIds.size > 0 && !widgetIds.has(connection.source)) {
        this.addIssue(report, 'error', 'CONNECTION_SOURCE_UNKNOWN', `Connection source "${connection.source}" does not exist.`, `${path}.source`);
      }

      if (connection.target && widgetIds.size > 0 && !widgetIds.has(connection.target)) {
        this.addIssue(report, 'error', 'CONNECTION_TARGET_UNKNOWN', `Connection target "${connection.target}" does not exist.`, `${path}.target`);
      }

      if (connection.source && connection.target && connection.source === connection.target) {
        this.addIssue(report, 'warning', 'CONNECTION_SELF_REFERENCE', 'Connection source and target are identical.', path);
      }

      if (connection.metadata !== undefined && connection.metadata !== null && !this.isPlainObject(connection.metadata)) {
        this.addIssue(report, 'error', 'CONNECTION_METADATA_INVALID', 'Connection metadata must be an object.', `${path}.metadata`);
      }
    });
  }

  validateClipboard(clipboard, report) {
    if (clipboard === undefined || clipboard === null) return;

    const entries = Array.isArray(clipboard) ? clipboard : clipboard.entries;

    if (!Array.isArray(entries)) {
      this.addIssue(report, 'error', 'CLIPBOARD_INVALID', 'Clipboard must be an array or an object with entries array.', 'workspace.clipboard');
      return;
    }

    if (entries.length > this.options.maxClipboardEntries) {
      this.addIssue(report, 'error', 'CLIPBOARD_LIMIT_EXCEEDED', 'Clipboard entry count exceeds enterprise limit.', 'workspace.clipboard.entries', {
        count: entries.length,
        limit: this.options.maxClipboardEntries
      });
    }

    entries.forEach((entry, index) => {
      const path = `workspace.clipboard.entries[${index}]`;
      report.statistics.validatedClipboardEntries += 1;

      if (!this.isPlainObject(entry)) {
        this.addIssue(report, 'error', 'CLIPBOARD_ENTRY_INVALID', 'Clipboard entry must be an object.', path);
        return;
      }

      if (entry.id) this.validateUUID(entry.id, report, `${path}.id`);

      if (entry.mimeType && typeof entry.mimeType !== 'string') {
        this.addIssue(report, 'error', 'CLIPBOARD_MIME_INVALID', 'Clipboard mimeType must be a string.', `${path}.mimeType`);
      }

      this.detectForbiddenKeys(entry, ['__proto__', 'prototype', 'constructor'], report, path);
    });
  }

  validateHistory(history, report) {
    if (history === undefined || history === null) return;

    const entries = Array.isArray(history) ? history : history.entries;

    if (!Array.isArray(entries)) {
      this.addIssue(report, 'error', 'HISTORY_INVALID', 'History must be an array or an object with entries array.', 'workspace.history');
      return;
    }

    if (entries.length > this.options.maxHistoryEntries) {
      this.addIssue(report, 'error', 'HISTORY_LIMIT_EXCEEDED', 'History entry count exceeds enterprise limit.', 'workspace.history.entries', {
        count: entries.length,
        limit: this.options.maxHistoryEntries
      });
    }

    entries.forEach((entry, index) => {
      const path = `workspace.history.entries[${index}]`;
      report.statistics.validatedHistoryEntries += 1;

      if (!this.isPlainObject(entry)) {
        this.addIssue(report, 'error', 'HISTORY_ENTRY_INVALID', 'History entry must be an object.', path);
        return;
      }

      if (entry.id) this.validateUUID(entry.id, report, `${path}.id`);

      if (!entry.type || typeof entry.type !== 'string') {
        this.addIssue(report, 'error', 'HISTORY_ENTRY_TYPE_INVALID', 'History entry type is required.', `${path}.type`);
      }

      if (entry.timestamp) this.validateTimestamp(entry.timestamp, report, `${path}.timestamp`);

      this.detectForbiddenKeys(entry, ['__proto__', 'prototype', 'constructor'], report, path);
    });
  }

  validateDependencyGraph(workspace, report) {
    const widgets = Array.isArray(workspace?.widgets) ? workspace.widgets : [];
    const connections = Array.isArray(workspace?.connections) ? workspace.connections : [];

    const graph = new Map();

    for (const widget of widgets) {
      if (widget?.id) graph.set(widget.id, []);
    }

    for (const connection of connections) {
      if (connection?.source && connection?.target && graph.has(connection.source)) {
        graph.get(connection.source).push(connection.target);
      }
    }

    const cycle = this.detectCycle(graph);

    if (cycle) {
      this.addIssue(report, 'error', 'DEPENDENCY_GRAPH_CYCLE', 'Dependency graph contains a cycle.', 'workspace.connections', {
        cycle
      });
    }

    const missingNodes = [];

    for (const connection of connections) {
      if (connection?.source && !graph.has(connection.source)) missingNodes.push(connection.source);
      if (connection?.target && !graph.has(connection.target)) missingNodes.push(connection.target);
    }

    if (missingNodes.length > 0) {
      this.addIssue(report, 'error', 'DEPENDENCY_GRAPH_MISSING_NODES', 'Dependency graph references missing widget nodes.', 'workspace.connections', {
        missingNodes: [...new Set(missingNodes)]
      });
    }
  }

  validateCustomProperties(value, report, path) {
    if (value === undefined || value === null) return;

    if (!this.isPlainObject(value)) {
      this.addIssue(report, 'error', 'CUSTOM_PROPERTIES_INVALID', 'Custom properties must be an object.', path);
      return;
    }

    const result = this.inspectCustomProperties(value, path, 0, {
      keyCount: 0,
      issues: []
    });

    report.statistics.validatedCustomProperties += result.keyCount;

    for (const issue of result.issues) {
      this.addIssue(report, issue.severity, issue.code, issue.message, issue.path, issue.details);
    }
  }

  inspectCustomProperties(value, path, depth, state) {
    if (depth > this.options.maxCustomPropertyDepth) {
      state.issues.push({
        severity: 'error',
        code: 'CUSTOM_PROPERTIES_DEPTH_EXCEEDED',
        message: 'Custom properties depth exceeds enterprise limit.',
        path,
        details: { depth, limit: this.options.maxCustomPropertyDepth }
      });
      return state;
    }

    if (!this.isPlainObject(value) && !Array.isArray(value)) return state;

    const keys = Object.keys(value);

    for (const key of keys) {
      state.keyCount += 1;

      if (state.keyCount > this.options.maxCustomPropertyKeys) {
        state.issues.push({
          severity: 'error',
          code: 'CUSTOM_PROPERTIES_KEY_LIMIT_EXCEEDED',
          message: 'Custom properties key count exceeds enterprise limit.',
          path,
          details: { limit: this.options.maxCustomPropertyKeys }
        });
        return state;
      }

      if (['__proto__', 'prototype', 'constructor'].includes(key)) {
        state.issues.push({
          severity: 'error',
          code: 'CUSTOM_PROPERTIES_FORBIDDEN_KEY',
          message: `Forbidden custom property key "${key}".`,
          path: `${path}.${key}`
        });
      }

      const child = value[key];

      if (this.isPlainObject(child) || Array.isArray(child)) {
        this.inspectCustomProperties(child, `${path}.${key}`, depth + 1, state);
      }
    }

    return state;
  }

  validateCompatibility(workspace, report) {
    if (!this.options.validateCompatibility) return;

    for (const hook of this.compatibilityHooks) {
      this.executeHook(hook, workspace, report, 'compatibility');
      report.statistics.compatibilityHooksExecuted += 1;
    }
  }

  validateMigrationPreChecks(workspace, report) {
    if (!this.options.validateMigrationPreChecks) return;

    const version = workspace?.version;

    if (!version || !this.isSemanticVersion(version)) {
      this.addIssue(report, 'error', 'MIGRATION_PRECHECK_VERSION_INVALID', 'Migration pre-check requires a valid workspace version.', 'workspace.version');
      return;
    }

    if (this.compareVersions(version, EnterprisePersistenceValidator.DEFAULT_VERSION) > 0) {
      this.addIssue(report, 'warning', 'MIGRATION_PRECHECK_FUTURE_VERSION', 'Workspace version is newer than current validator version.', 'workspace.version', {
        workspaceVersion: version,
        validatorVersion: EnterprisePersistenceValidator.DEFAULT_VERSION
      });
    }

    if (!workspace.metadata) {
      this.addIssue(report, 'error', 'MIGRATION_PRECHECK_METADATA_MISSING', 'Migration pre-check requires metadata.', 'workspace.metadata');
    }

    if (!Array.isArray(workspace.widgets)) {
      this.addIssue(report, 'error', 'MIGRATION_PRECHECK_WIDGETS_INVALID', 'Migration pre-check requires valid widgets array.', 'workspace.widgets');
    }
  }

  validateIntegrity(workspace, report) {
    if (!this.options.verifyIntegrity) return;

    if (workspace?.integrity === undefined || workspace?.integrity === null) {
      this.addIssue(report, 'warning', 'INTEGRITY_DESCRIPTOR_MISSING', 'Integrity descriptor is missing.', 'workspace.integrity');
      return;
    }

    if (!this.isPlainObject(workspace.integrity)) {
      this.addIssue(report, 'error', 'INTEGRITY_DESCRIPTOR_INVALID', 'Integrity descriptor must be an object.', 'workspace.integrity');
      return;
    }

    if (workspace.integrity.schemaVersion && !this.isSemanticVersion(workspace.integrity.schemaVersion)) {
      this.addIssue(report, 'error', 'INTEGRITY_SCHEMA_VERSION_INVALID', 'Integrity schemaVersion must be semantic.', 'workspace.integrity.schemaVersion');
    }

    if (workspace.integrity.hashAlgorithm && typeof workspace.integrity.hashAlgorithm !== 'string') {
      this.addIssue(report, 'error', 'INTEGRITY_HASH_ALGORITHM_INVALID', 'Integrity hashAlgorithm must be a string.', 'workspace.integrity.hashAlgorithm');
    }
  }

  validateChecksum(workspace, report) {
    if (!this.options.verifyChecksum) return;

    if (!workspace?.checksum) {
      this.addIssue(report, 'warning', 'CHECKSUM_MISSING', 'Checksum is missing.', 'workspace.checksum');
      return;
    }

    if (typeof workspace.checksum !== 'string') {
      this.addIssue(report, 'error', 'CHECKSUM_INVALID', 'Checksum must be a string.', 'workspace.checksum');
      return;
    }

    const checksumPattern = /^[a-f0-9]{32,128}$/i;

    if (!checksumPattern.test(workspace.checksum)) {
      this.addIssue(report, 'error', 'CHECKSUM_FORMAT_INVALID', 'Checksum format is invalid.', 'workspace.checksum');
    }

    if (typeof this.options.checksumVerifier === 'function') {
      const verified = this.options.checksumVerifier(workspace);

      if (!verified) {
        this.addIssue(report, 'error', 'CHECKSUM_VERIFICATION_FAILED', 'Checksum verification failed.', 'workspace.checksum');
      }
    }
  }

  validateSecurity(workspace, report, context) {
    if (!this.options.validateSecurity) return;

    this.detectForbiddenKeys(workspace, ['__proto__', 'prototype', 'constructor'], report, 'workspace');

    const serialized = this.safeStringify(workspace);

    if (/<script[\s>]/i.test(serialized)) {
      this.addIssue(report, 'error', 'SECURITY_SCRIPT_TAG_DETECTED', 'Serialized workspace contains script tag pattern.', 'workspace');
    }

    if (/\bon\w+\s*=/i.test(serialized)) {
      this.addIssue(report, 'warning', 'SECURITY_INLINE_EVENT_PATTERN', 'Serialized workspace contains inline event handler pattern.', 'workspace');
    }

    if (/javascript:/i.test(serialized)) {
      this.addIssue(report, 'error', 'SECURITY_JAVASCRIPT_URI_DETECTED', 'Serialized workspace contains javascript URI pattern.', 'workspace');
    }

    for (const hook of this.securityHooks) {
      this.executeHook(hook, workspace, report, 'security', context);
      report.statistics.securityHooksExecuted += 1;
    }
  }

  validateRecovery(workspace, report, context) {
    for (const hook of this.recoveryHooks) {
      this.executeHook(hook, workspace, report, 'recovery', context);
      report.statistics.recoveryHooksExecuted += 1;
    }
  }

  validateExportEnvelope(payload, report, requireEnvelope) {
    if (!this.isPlainObject(payload)) return;

    const hasEnvelope = this.hasOwn(payload, 'workspace') || this.hasOwn(payload, 'exportedAt') || this.hasOwn(payload, 'format');

    if (requireEnvelope && !hasEnvelope) {
      this.addIssue(report, 'warning', 'EXPORT_ENVELOPE_MISSING', 'Export envelope metadata is missing.', 'exportPayload');
    }

    if (payload.exportedAt) {
      this.validateTimestamp(payload.exportedAt, report, 'exportPayload.exportedAt');
    }

    if (payload.format !== undefined && typeof payload.format !== 'string') {
      this.addIssue(report, 'error', 'EXPORT_FORMAT_INVALID', 'Export format must be a string.', 'exportPayload.format');
    }

    if (payload.workspace !== undefined && !this.isPlainObject(payload.workspace)) {
      this.addIssue(report, 'error', 'EXPORT_WORKSPACE_INVALID', 'Export workspace must be an object.', 'exportPayload.workspace');
    }
  }

  executeHook(hook, workspace, report, hookType, context = {}) {
    try {
      const result = hook(workspace, {
        type: hookType,
        report,
        options: this.options,
        context
      });

      if (Array.isArray(result)) {
        for (const issue of result) {
          this.addIssue(
            report,
            issue.severity || 'warning',
            issue.code || `${hookType.toUpperCase()}_HOOK_ISSUE`,
            issue.message || `${hookType} hook reported an issue.`,
            issue.path || 'workspace',
            issue.details
          );
        }
      } else if (result && typeof result === 'object' && result.valid === false) {
        this.addIssue(
          report,
          result.severity || 'error',
          result.code || `${hookType.toUpperCase()}_HOOK_FAILED`,
          result.message || `${hookType} hook failed.`,
          result.path || 'workspace',
          result.details
        );
      }
    } catch (error) {
      this.addIssue(
        report,
        'error',
        `${hookType.toUpperCase()}_HOOK_RUNTIME_ERROR`,
        error?.message || `${hookType} hook runtime error.`,
        'workspace',
        { stack: error?.stack }
      );
    }
  }

  validateUUID(value, report, path) {
    if (value === undefined || value === null || value === '') return;

    if (typeof value !== 'string' || !this.isUUID(value)) {
      this.addIssue(report, 'error', 'UUID_INVALID', 'Value must be a valid UUID.', path, { value });
    }
  }

  validateTimestamp(value, report, path) {
    if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
      this.addIssue(report, 'error', 'TIMESTAMP_INVALID', 'Value must be a valid ISO-compatible timestamp.', path, { value });
    }
  }

  validateRectLikeObject(value, report, path, requiredKeys) {
    if (!this.isPlainObject(value)) {
      this.addIssue(report, 'error', 'RECT_OBJECT_INVALID', 'Expected an object with numeric geometry fields.', path);
      return;
    }

    for (const key of requiredKeys) {
      if (typeof value[key] !== 'number' || !Number.isFinite(value[key])) {
        this.addIssue(report, 'error', 'RECT_FIELD_INVALID', `${key} must be a finite number.`, `${path}.${key}`);
      }
    }
  }

  requireString(object, key, report, path, required = true) {
    if (!this.isPlainObject(object) || !this.hasOwn(object, key)) {
      if (required) {
        this.addIssue(report, 'error', 'REQUIRED_STRING_MISSING', `${key} is required.`, path);
      }
      return;
    }

    if (typeof object[key] !== 'string') {
      this.addIssue(report, 'error', 'REQUIRED_STRING_INVALID', `${key} must be a string.`, path);
    }
  }

  detectForbiddenKeys(value, forbiddenKeys, report, path) {
    if (!value || typeof value !== 'object') return;

    const stack = [{ value, path }];

    while (stack.length > 0) {
      const current = stack.pop();

      if (!current || !current.value || typeof current.value !== 'object') continue;

      for (const key of Object.keys(current.value)) {
        const childPath = `${current.path}.${key}`;

        if (forbiddenKeys.includes(key)) {
          this.addIssue(report, 'error', 'FORBIDDEN_OBJECT_KEY', `Forbidden key "${key}" detected.`, childPath);
        }

        const child = current.value[key];

        if (child && typeof child === 'object') {
          stack.push({ value: child, path: childPath });
        }
      }
    }
  }

  detectCycle(graph) {
    const visited = new Set();
    const active = new Set();
    const path = [];

    const visit = node => {
      if (active.has(node)) {
        const index = path.indexOf(node);
        return path.slice(index).concat(node);
      }

      if (visited.has(node)) return null;

      visited.add(node);
      active.add(node);
      path.push(node);

      const edges = graph.get(node) || [];

      for (const target of edges) {
        if (!graph.has(target)) continue;
        const cycle = visit(target);
        if (cycle) return cycle;
      }

      active.delete(node);
      path.pop();

      return null;
    };

    for (const node of graph.keys()) {
      const cycle = visit(node);
      if (cycle) return cycle;
    }

    return null;
  }

  addIssue(report, severity, code, message, path, details = undefined) {
    const normalizedSeverity = ['warning', 'error', 'fatal'].includes(severity) ? severity : 'warning';

    const issue = {
      severity: normalizedSeverity,
      code,
      message,
      path,
      details,
      timestamp: new Date().toISOString()
    };

    if (normalizedSeverity === 'warning') {
      report.warnings.push(issue);
      report.statistics.warnings += 1;
    } else {
      report.issues.push(issue);

      if (normalizedSeverity === 'fatal') {
        report.statistics.fatals += 1;
      } else {
        report.statistics.errors += 1;
      }
    }
  }

  mergeReports(target, source) {
    target.issues.push(...source.issues);
    target.warnings.push(...source.warnings);

    for (const [key, value] of Object.entries(source.statistics)) {
      target.statistics[key] = (target.statistics[key] || 0) + value;
    }
  }

  logReport(report) {
    if (!this.logger) return;

    const payload = {
      id: report.id,
      type: report.type,
      status: report.status,
      valid: report.valid,
      errors: report.statistics.errors,
      warnings: report.statistics.warnings,
      fatals: report.statistics.fatals,
      durationMs: report.performance.durationMs
    };

    if (typeof this.logger.info === 'function') {
      this.logger.info('[EnterprisePersistenceValidator]', payload);
    } else if (typeof this.logger === 'function') {
      this.logger(payload);
    }
  }

  matchesJsonType(value, expected) {
    const expectedTypes = Array.isArray(expected) ? expected : [expected];
    const actual = this.getJsonType(value);
    return expectedTypes.includes(actual) || expectedTypes.includes('any') || expectedTypes.includes(undefined);
  }

  getJsonType(value) {
    if (value === null) return 'null';
    if (Array.isArray(value)) return 'array';
    return typeof value;
  }

  isPlainObject(value) {
    if (!value || typeof value !== 'object') return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  isUUID(value) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  }

  isSemanticVersion(value) {
    return /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(value);
  }

  compareVersions(a, b) {
    const parse = version => String(version).split(/[+-]/)[0].split('.').map(Number);
    const left = parse(a);
    const right = parse(b);

    for (let index = 0; index < 3; index += 1) {
      if ((left[index] || 0) > (right[index] || 0)) return 1;
      if ((left[index] || 0) < (right[index] || 0)) return -1;
    }

    return 0;
  }

  hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  estimateSizeBytes(value) {
    return this.safeStringify(value).length * 2;
  }

  safeStringify(value) {
    const seen = new WeakSet();

    return JSON.stringify(value, (key, current) => {
      if (typeof current === 'object' && current !== null) {
        if (seen.has(current)) return '[Circular]';
        seen.add(current);
      }

      return current;
    }) || '';
  }

  deepClone(value) {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(item => this.deepClone(item));

    const output = {};

    for (const key of Object.keys(value)) {
      output[key] = this.deepClone(value[key]);
    }

    return output;
  }

  deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      this.deepFreeze(value[key]);
    }

    return value;
  }

  sanitizeContext(context) {
    if (!context || typeof context !== 'object') return {};

    const sanitized = {};

    for (const [key, value] of Object.entries(context)) {
      if (typeof value === 'function') continue;
      if (typeof value === 'object' && value !== null) {
        sanitized[key] = '[object]';
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  createValidationId(type, timestamp) {
    return `validation:${type}:${timestamp}:${Math.random().toString(36).slice(2, 10)}`;
  }

  now() {
    return Date.now();
  }
}

export default EnterprisePersistenceValidator;
export { EnterprisePersistenceValidator };