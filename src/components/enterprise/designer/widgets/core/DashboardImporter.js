// src/components/enterprise/designer/dashboard/core/DashboardImporter.js

import DashboardRegistry from './DashboardRegistry.js';
import DashboardFactory from './DashboardFactory.js';
import DashboardValidationEngine from './DashboardValidationEngine.js';
import DashboardStateManager from './DashboardStateManager.js';
import DashboardSerializer from './DashboardSerializer.js';

import WidgetCoreRegistry from '../../widgets/core/WidgetCoreRegistry.js';
import WidgetFactory from '../../widgets/core/WidgetFactory.js';
import WidgetRenderer from '../../widgets/core/WidgetRenderer.js';
import WidgetLifecycleManager from '../../widgets/core/WidgetLifecycleManager.js';
import WidgetValidationEngine from '../../widgets/core/WidgetValidationEngine.js';

class DashboardImportError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'DashboardImportError';
    this.details = details;
  }
}

class DashboardImporter {
  static VERSION = '2.0.0';

  static SUPPORTED_SCHEMA_VERSIONS = ['1.0.0', '1.5.0', '2.0.0'];

  static IMPORT_MODES = Object.freeze({
    FULL: 'full',
    INCREMENTAL: 'incremental',
    MERGE: 'merge',
  });

  static MERGE_POLICIES = Object.freeze({
    REPLACE: 'replace',
    KEEP_EXISTING: 'keepExisting',
    MERGE_DEEP: 'mergeDeep',
    FAIL_ON_CONFLICT: 'failOnConflict',
  });

  constructor(options = {}) {
    this.dashboardRegistry = options.dashboardRegistry || DashboardRegistry;
    this.dashboardFactory = options.dashboardFactory || DashboardFactory;
    this.dashboardValidationEngine = options.dashboardValidationEngine || DashboardValidationEngine;
    this.dashboardStateManager = options.dashboardStateManager || DashboardStateManager;
    this.dashboardSerializer = options.dashboardSerializer || DashboardSerializer;

    this.widgetCoreRegistry = options.widgetCoreRegistry || WidgetCoreRegistry;
    this.widgetFactory = options.widgetFactory || WidgetFactory;
    this.widgetRenderer = options.widgetRenderer || WidgetRenderer;
    this.widgetLifecycleManager = options.widgetLifecycleManager || WidgetLifecycleManager;
    this.widgetValidationEngine = options.widgetValidationEngine || WidgetValidationEngine;

    this.importerRegistry = new Map();
    this.beforeImportHooks = new Set();
    this.afterImportHooks = new Set();

    this.registerImporter('json', this.importFromJSON.bind(this));
    this.registerImporter('object', this.importFromObject.bind(this));
    this.registerImporter('serialized', this.importFromSerializedObject.bind(this));
  }

  registerImporter(type, handler) {
    if (!type || typeof type !== 'string') {
      throw new DashboardImportError('Importer type must be a valid string.');
    }

    if (typeof handler !== 'function') {
      throw new DashboardImportError(`Importer handler for "${type}" must be a function.`);
    }

    this.importerRegistry.set(type, handler);

    return this;
  }

  unregisterImporter(type) {
    this.importerRegistry.delete(type);
    return this;
  }

  addBeforeImportHook(hook) {
    if (typeof hook !== 'function') {
      throw new DashboardImportError('BeforeImport hook must be a function.');
    }

    this.beforeImportHooks.add(hook);

    return this;
  }

  addAfterImportHook(hook) {
    if (typeof hook !== 'function') {
      throw new DashboardImportError('AfterImport hook must be a function.');
    }

    this.afterImportHooks.add(hook);

    return this;
  }

  async import(input, options = {}) {
    const context = this.createImportContext(input, options);

    try {
      await this.executeHooks(this.beforeImportHooks, context);

      const importer = this.resolveImporter(context.type);
      const normalizedPayload = await importer(input, context.options, context);

      const result = await this.runPipeline(normalizedPayload, context);

      await this.executeHooks(this.afterImportHooks, {
        ...context,
        result,
      });

      return result;
    } catch (error) {
      return this.handleImportFailure(error, context);
    }
  }

  async importFromJSON(json, options = {}, context = null) {
    if (typeof json !== 'string') {
      throw new DashboardImportError('JSON dashboard import requires a string input.');
    }

    try {
      const parsed = JSON.parse(json);
      return this.importFromObject(parsed, options, context);
    } catch (error) {
      throw new DashboardImportError('Invalid dashboard JSON payload.', {
        cause: error,
      });
    }
  }

  async importFromSerializedObject(serializedObject, options = {}, context = null) {
    if (!serializedObject || typeof serializedObject !== 'object') {
      throw new DashboardImportError('Serialized dashboard import requires an object input.');
    }

    if (this.dashboardSerializer?.deserialize) {
      return this.dashboardSerializer.deserialize(serializedObject, options);
    }

    return this.importFromObject(serializedObject, options, context);
  }

  async importFromObject(object, options = {}) {
    if (!object || typeof object !== 'object' || Array.isArray(object)) {
      throw new DashboardImportError('Dashboard import requires a valid object payload.');
    }

    return this.deepClone(object);
  }

  async runPipeline(payload, context) {
    const report = this.createReport(context);

    const sanitized = this.sanitizePayload(payload, report);
    const checksumVerified = await this.verifyChecksum(sanitized, context, report);
    const schemaChecked = this.verifySchemaVersion(sanitized, report);
    const compatible = this.resolveCompatibility(schemaChecked, report);
    const migrated = await this.migrateIfRequired(compatible, report);
    const normalized = this.normalizeDashboardPayload(migrated, report);
    const validated = await this.validateDashboardPayload(normalized, report);
    const reconstructed = await this.reconstructDashboard(validated, context, report);
    const imported = await this.persistImportedDashboard(reconstructed, context, report);

    const result = {
      success: true,
      mode: context.options.mode,
      checksumVerified,
      dashboard: imported.dashboard,
      dashboardId: imported.dashboard?.id || imported.dashboardId || normalized.id,
      report,
    };

    report.finishedAt = new Date().toISOString();

    return result;
  }

  createImportContext(input, options = {}) {
    const type = options.type || this.detectInputType(input);

    return {
      id: this.createRuntimeId('import'),
      type,
      input,
      startedAt: new Date().toISOString(),
      options: {
        mode: options.mode || DashboardImporter.IMPORT_MODES.FULL,
        mergePolicy: options.mergePolicy || DashboardImporter.MERGE_POLICIES.MERGE_DEEP,
        verifyChecksum: options.verifyChecksum !== false,
        allowMigration: options.allowMigration !== false,
        allowRollback: options.allowRollback !== false,
        strictSchema: options.strictSchema === true,
        strictWidgets: options.strictWidgets === true,
        targetDashboardId: options.targetDashboardId || null,
        namespace: options.namespace || 'default',
        conflictResolver: options.conflictResolver || null,
        metadata: options.metadata || {},
      },
    };
  }

  detectInputType(input) {
    if (typeof input === 'string') return 'json';
    if (input && typeof input === 'object' && input.serialized === true) return 'serialized';
    if (input && typeof input === 'object') return 'object';

    throw new DashboardImportError('Unsupported dashboard import input type.');
  }

  resolveImporter(type) {
    const importer = this.importerRegistry.get(type);

    if (!importer) {
      throw new DashboardImportError(`No dashboard importer registered for type "${type}".`);
    }

    return importer;
  }

  sanitizePayload(payload, report) {
    const clean = this.deepClone(payload);

    this.removeUnsafeKeys(clean);

    if (!clean.dashboard && clean.id) {
      clean.dashboard = clean;
    }

    if (!clean.dashboard || typeof clean.dashboard !== 'object') {
      throw new DashboardImportError('Imported payload does not contain a valid dashboard object.');
    }

    report.steps.push('sanitizePayload');

    return clean;
  }

  removeUnsafeKeys(value) {
    if (!value || typeof value !== 'object') return;

    for (const key of Object.keys(value)) {
      if (
        key === '__proto__' ||
        key === 'constructor' ||
        key === 'prototype'
      ) {
        delete value[key];
        continue;
      }

      this.removeUnsafeKeys(value[key]);
    }
  }

  async verifyChecksum(payload, context, report) {
    if (!context.options.verifyChecksum) {
      report.warnings.push({
        code: 'CHECKSUM_SKIPPED',
        message: 'Checksum verification skipped by import options.',
      });

      return false;
    }

    const checksum = payload.checksum || payload.dashboard?.checksum;

    if (!checksum) {
      report.warnings.push({
        code: 'CHECKSUM_MISSING',
        message: 'No checksum found in dashboard import payload.',
      });

      return false;
    }

    const payloadWithoutChecksum = this.deepClone(payload);
    delete payloadWithoutChecksum.checksum;

    if (payloadWithoutChecksum.dashboard) {
      delete payloadWithoutChecksum.dashboard.checksum;
    }

    const calculated = await this.createChecksum(payloadWithoutChecksum);

    if (calculated !== checksum) {
      throw new DashboardImportError('Dashboard checksum verification failed.', {
        expected: checksum,
        calculated,
      });
    }

    report.steps.push('verifyChecksum');

    return true;
  }

  async createChecksum(value) {
    const serialized = JSON.stringify(this.sortKeys(value));

    if (
      typeof crypto !== 'undefined' &&
      crypto.subtle &&
      typeof TextEncoder !== 'undefined'
    ) {
      const data = new TextEncoder().encode(serialized);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    }

    let hash = 0;

    for (let i = 0; i < serialized.length; i += 1) {
      hash = ((hash << 5) - hash + serialized.charCodeAt(i)) | 0;
    }

    return `fallback-${Math.abs(hash)}`;
  }

  verifySchemaVersion(payload, report) {
    const dashboard = payload.dashboard;
    const schemaVersion =
      dashboard.schemaVersion ||
      payload.schemaVersion ||
      dashboard.version ||
      DashboardImporter.VERSION;

    if (!DashboardImporter.SUPPORTED_SCHEMA_VERSIONS.includes(schemaVersion)) {
      if (schemaVersion > DashboardImporter.VERSION) {
        throw new DashboardImportError('Dashboard schema version is newer than supported importer version.', {
          schemaVersion,
          importerVersion: DashboardImporter.VERSION,
        });
      }

      report.warnings.push({
        code: 'SCHEMA_VERSION_UNLISTED',
        message: `Schema version "${schemaVersion}" is not explicitly listed but will be processed through compatibility rules.`,
      });
    }

    dashboard.schemaVersion = schemaVersion;
    report.schemaVersion = schemaVersion;
    report.steps.push('verifySchemaVersion');

    return payload;
  }

  resolveCompatibility(payload, report) {
    const version = payload.dashboard.schemaVersion;

    payload.compatibility = {
      importerVersion: DashboardImporter.VERSION,
      sourceSchemaVersion: version,
      targetSchemaVersion: DashboardImporter.VERSION,
      migrationRequired: version !== DashboardImporter.VERSION,
    };

    report.compatibility = payload.compatibility;
    report.steps.push('resolveCompatibility');

    return payload;
  }

  async migrateIfRequired(payload, report) {
    if (!payload.compatibility?.migrationRequired) {
      return payload;
    }

    const dashboard = payload.dashboard;

    if (dashboard.schemaVersion === '1.0.0') {
      dashboard.metadata = dashboard.metadata || {};
      dashboard.configuration = dashboard.configuration || dashboard.config || {};
      dashboard.runtime = dashboard.runtime || {};
      dashboard.state = dashboard.state || {};
      dashboard.snapshot = dashboard.snapshot || null;
      dashboard.schemaVersion = '1.5.0';

      report.warnings.push({
        code: 'MIGRATED_1_0_TO_1_5',
        message: 'Dashboard schema migrated from 1.0.0 to 1.5.0.',
      });
    }

    if (dashboard.schemaVersion === '1.5.0') {
      dashboard.datasource = dashboard.datasource || dashboard.dataSources || [];
      dashboard.bindings = dashboard.bindings || dashboard.binding || [];
      dashboard.events = dashboard.events || {};
      dashboard.lifecycle = dashboard.lifecycle || {};
      dashboard.responsive = dashboard.responsive || {};
      dashboard.schemaVersion = DashboardImporter.VERSION;

      report.warnings.push({
        code: 'MIGRATED_1_5_TO_2_0',
        message: 'Dashboard schema migrated from 1.5.0 to 2.0.0.',
      });
    }

    report.steps.push('migrateIfRequired');

    return payload;
  }

  normalizeDashboardPayload(payload, report) {
    const dashboard = payload.dashboard;

    const normalized = {
      id: dashboard.id || this.createRuntimeId('dashboard'),
      name: dashboard.name || dashboard.title || 'Imported Dashboard',
      title: dashboard.title || dashboard.name || 'Imported Dashboard',
      schemaVersion: dashboard.schemaVersion || DashboardImporter.VERSION,
      metadata: dashboard.metadata || {},
      configuration: dashboard.configuration || {},
      layout: this.normalizeLayout(dashboard.layout || {}),
      widgets: this.normalizeWidgets(dashboard.widgets || [], report),
      datasource: this.normalizeArray(dashboard.datasource || dashboard.dataSources),
      bindings: this.normalizeArray(dashboard.bindings),
      events: dashboard.events || {},
      lifecycle: dashboard.lifecycle || {},
      responsive: dashboard.responsive || {},
      runtime: dashboard.runtime || {},
      state: dashboard.state || {},
      snapshot: dashboard.snapshot || null,
      createdAt: dashboard.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    report.normalized = {
      widgets: normalized.widgets.length,
      datasource: normalized.datasource.length,
      bindings: normalized.bindings.length,
    };

    report.steps.push('normalizeDashboardPayload');

    return normalized;
  }

  normalizeLayout(layout) {
    return {
      type: layout.type || 'grid',
      columns: Number.isFinite(layout.columns) ? layout.columns : 12,
      rows: Number.isFinite(layout.rows) ? layout.rows : 'auto',
      gap: Number.isFinite(layout.gap) ? layout.gap : 16,
      areas: Array.isArray(layout.areas) ? layout.areas : [],
      breakpoints: layout.breakpoints || {},
      constraints: layout.constraints || {},
    };
  }

  normalizeWidgets(widgets, report) {
    if (!Array.isArray(widgets)) {
      throw new DashboardImportError('Dashboard widgets must be an array.');
    }

    return widgets.map((widget, index) => {
      const normalized = {
        id: widget.id || this.createRuntimeId(`widget-${index}`),
        type: widget.type,
        name: widget.name || widget.title || widget.type,
        props: widget.props || widget.properties || {},
        config: widget.config || widget.configuration || {},
        layout: widget.layout || {},
        bindings: widget.bindings || [],
        events: widget.events || {},
        lifecycle: widget.lifecycle || {},
        state: widget.state || {},
        metadata: widget.metadata || {},
      };

      if (!normalized.type) {
        throw new DashboardImportError('Imported widget is missing required type.', {
          index,
          widget,
        });
      }

      if (!this.isWidgetTypeRegistered(normalized.type)) {
        const warning = {
          code: 'WIDGET_TYPE_UNREGISTERED',
          message: `Widget type "${normalized.type}" is not registered.`,
          widgetId: normalized.id,
          widgetType: normalized.type,
        };

        report.warnings.push(warning);
      }

      return normalized;
    });
  }

  normalizeArray(value) {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  }

  async validateDashboardPayload(dashboard, report) {
    if (this.dashboardValidationEngine?.validate) {
      const validation = await this.dashboardValidationEngine.validate(dashboard);

      if (validation && validation.valid === false) {
        throw new DashboardImportError('Dashboard validation failed before import.', {
          errors: validation.errors || [],
        });
      }

      if (validation?.warnings?.length) {
        report.warnings.push(...validation.warnings);
      }
    }

    await this.validateWidgets(dashboard.widgets, report);

    report.steps.push('validateDashboardPayload');

    return dashboard;
  }

  async validateWidgets(widgets, report) {
    for (const widget of widgets) {
      if (this.widgetValidationEngine?.validate) {
        const validation = await this.widgetValidationEngine.validate(widget);

        if (validation && validation.valid === false) {
          throw new DashboardImportError('Widget validation failed during dashboard import.', {
            widgetId: widget.id,
            widgetType: widget.type,
            errors: validation.errors || [],
          });
        }

        if (validation?.warnings?.length) {
          report.warnings.push(...validation.warnings.map((warning) => ({
            ...warning,
            widgetId: widget.id,
          })));
        }
      }
    }
  }

  async reconstructDashboard(dashboard, context, report) {
    const existingDashboard = context.options.targetDashboardId
      ? this.getDashboard(context.options.targetDashboardId)
      : this.getDashboard(dashboard.id);

    const rollbackSnapshot = context.options.allowRollback && existingDashboard
      ? this.deepClone(existingDashboard)
      : null;

    try {
      const importedWidgets = await this.importWidgets(dashboard.widgets, report);

      const reconstructed = {
        ...dashboard,
        widgets: importedWidgets,
      };

      const merged = this.applyImportMode(reconstructed, existingDashboard, context, report);

      if (this.dashboardFactory?.create) {
        const created = await this.dashboardFactory.create(merged);

        report.steps.push('reconstructDashboard');

        return {
          dashboard: created,
          rollbackSnapshot,
        };
      }

      report.steps.push('reconstructDashboard');

      return {
        dashboard: merged,
        rollbackSnapshot,
      };
    } catch (error) {
      if (rollbackSnapshot) {
        await this.rollback(rollbackSnapshot, report);
      }

      throw error;
    }
  }

  async importWidgets(widgets, report) {
    const imported = [];

    for (const widget of widgets) {
      let instance = widget;

      if (this.widgetFactory?.create) {
        instance = await this.widgetFactory.create(widget.type, widget);
      }

      if (this.widgetLifecycleManager?.initialize) {
        await this.widgetLifecycleManager.initialize(instance);
      }

      if (this.widgetRenderer?.prepare) {
        await this.widgetRenderer.prepare(instance);
      }

      imported.push(instance);
    }

    report.steps.push('importWidgets');

    return imported;
  }

  applyImportMode(importedDashboard, existingDashboard, context, report) {
    const { mode, mergePolicy } = context.options;

    if (mode === DashboardImporter.IMPORT_MODES.FULL || !existingDashboard) {
      report.steps.push('applyFullImport');
      return importedDashboard;
    }

    if (mode === DashboardImporter.IMPORT_MODES.INCREMENTAL) {
      report.steps.push('applyIncrementalImport');
      return this.mergeDashboards(existingDashboard, importedDashboard, DashboardImporter.MERGE_POLICIES.KEEP_EXISTING, report);
    }

    if (mode === DashboardImporter.IMPORT_MODES.MERGE) {
      report.steps.push('applyMergeImport');
      return this.mergeDashboards(existingDashboard, importedDashboard, mergePolicy, report);
    }

    throw new DashboardImportError(`Unsupported dashboard import mode "${mode}".`);
  }

  mergeDashboards(existingDashboard, importedDashboard, policy, report) {
    if (policy === DashboardImporter.MERGE_POLICIES.REPLACE) {
      return {
        ...importedDashboard,
        id: existingDashboard.id,
      };
    }

    if (policy === DashboardImporter.MERGE_POLICIES.KEEP_EXISTING) {
      return this.mergeDeep(importedDashboard, existingDashboard);
    }

    if (policy === DashboardImporter.MERGE_POLICIES.MERGE_DEEP) {
      return this.mergeDeep(existingDashboard, importedDashboard);
    }

    if (policy === DashboardImporter.MERGE_POLICIES.FAIL_ON_CONFLICT) {
      const conflicts = this.detectConflicts(existingDashboard, importedDashboard);

      if (conflicts.length) {
        report.conflicts.push(...conflicts);

        throw new DashboardImportError('Dashboard import conflicts detected.', {
          conflicts,
        });
      }

      return this.mergeDeep(existingDashboard, importedDashboard);
    }

    throw new DashboardImportError(`Unsupported dashboard merge policy "${policy}".`);
  }

  detectConflicts(existingValue, incomingValue, path = '') {
    const conflicts = [];

    if (!existingValue || !incomingValue) return conflicts;

    for (const key of Object.keys(incomingValue)) {
      const currentPath = path ? `${path}.${key}` : key;

      if (!(key in existingValue)) continue;

      const existingChild = existingValue[key];
      const incomingChild = incomingValue[key];

      if (
        existingChild &&
        incomingChild &&
        typeof existingChild === 'object' &&
        typeof incomingChild === 'object' &&
        !Array.isArray(existingChild) &&
        !Array.isArray(incomingChild)
      ) {
        conflicts.push(...this.detectConflicts(existingChild, incomingChild, currentPath));
      } else if (JSON.stringify(existingChild) !== JSON.stringify(incomingChild)) {
        conflicts.push({
          path: currentPath,
          existing: existingChild,
          incoming: incomingChild,
        });
      }
    }

    return conflicts;
  }

  async persistImportedDashboard(reconstructed, context, report) {
    const dashboard = reconstructed.dashboard;

    if (this.dashboardRegistry?.register) {
      await this.dashboardRegistry.register(dashboard.id, dashboard);
    }

    if (this.dashboardStateManager?.setState && dashboard.state) {
      await this.dashboardStateManager.setState(dashboard.id, dashboard.state);
    }

    report.steps.push('persistImportedDashboard');

    return {
      dashboard,
      dashboardId: dashboard.id,
      rollbackSnapshot: reconstructed.rollbackSnapshot,
    };
  }

  async rollback(snapshot, report) {
    if (!snapshot?.id) return;

    if (this.dashboardRegistry?.register) {
      await this.dashboardRegistry.register(snapshot.id, snapshot);
    }

    if (this.dashboardStateManager?.setState && snapshot.state) {
      await this.dashboardStateManager.setState(snapshot.id, snapshot.state);
    }

    report.rollback = {
      executed: true,
      dashboardId: snapshot.id,
      executedAt: new Date().toISOString(),
    };
  }

  getDashboard(id) {
    if (!id) return null;

    if (this.dashboardRegistry?.get) {
      return this.dashboardRegistry.get(id);
    }

    if (this.dashboardRegistry?.has?.(id) && this.dashboardRegistry?.resolve) {
      return this.dashboardRegistry.resolve(id);
    }

    return null;
  }

  isWidgetTypeRegistered(type) {
    if (!type) return false;

    if (this.widgetCoreRegistry?.has) {
      return this.widgetCoreRegistry.has(type);
    }

    if (this.widgetCoreRegistry?.get) {
      return Boolean(this.widgetCoreRegistry.get(type));
    }

    if (this.widgetCoreRegistry?.resolve) {
      return Boolean(this.widgetCoreRegistry.resolve(type));
    }

    return true;
  }

  async executeHooks(hooks, payload) {
    for (const hook of hooks) {
      await hook(payload);
    }
  }

  handleImportFailure(error, context) {
    const importError = error instanceof DashboardImportError
      ? error
      : new DashboardImportError(error.message || 'Dashboard import failed.', {
          cause: error,
        });

    if (context.options?.strictSchema) {
      throw importError;
    }

    return {
      success: false,
      dashboard: null,
      dashboardId: null,
      error: {
        name: importError.name,
        message: importError.message,
        details: importError.details || {},
      },
      report: {
        importId: context.id,
        startedAt: context.startedAt,
        finishedAt: new Date().toISOString(),
        mode: context.options.mode,
        warnings: [],
        errors: [
          {
            message: importError.message,
            details: importError.details || {},
          },
        ],
        conflicts: [],
        steps: [],
        rollback: {
          executed: false,
        },
      },
    };
  }

  createReport(context) {
    return {
      importId: context.id,
      importerVersion: DashboardImporter.VERSION,
      startedAt: context.startedAt,
      finishedAt: null,
      mode: context.options.mode,
      mergePolicy: context.options.mergePolicy,
      schemaVersion: null,
      compatibility: null,
      normalized: null,
      warnings: [],
      errors: [],
      conflicts: [],
      steps: [],
      rollback: {
        executed: false,
      },
    };
  }

  mergeDeep(target, source) {
    const output = this.deepClone(target);

    for (const key of Object.keys(source || {})) {
      const sourceValue = source[key];
      const targetValue = output[key];

      if (Array.isArray(sourceValue)) {
        output[key] = this.mergeArrays(targetValue, sourceValue);
        continue;
      }

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        targetValue &&
        typeof targetValue === 'object' &&
        !Array.isArray(targetValue)
      ) {
        output[key] = this.mergeDeep(targetValue, sourceValue);
        continue;
      }

      output[key] = sourceValue;
    }

    return output;
  }

  mergeArrays(targetValue, sourceValue) {
    if (!Array.isArray(targetValue)) {
      return this.deepClone(sourceValue);
    }

    const byId = new Map();

    for (const item of targetValue) {
      if (item && typeof item === 'object' && item.id) {
        byId.set(item.id, this.deepClone(item));
      }
    }

    for (const item of sourceValue) {
      if (item && typeof item === 'object' && item.id) {
        byId.set(item.id, this.mergeDeep(byId.get(item.id) || {}, item));
      } else {
        byId.set(this.createRuntimeId('array-item'), this.deepClone(item));
      }
    }

    return Array.from(byId.values());
  }

  sortKeys(value) {
    if (Array.isArray(value)) {
      return value.map((item) => this.sortKeys(item));
    }

    if (!value || typeof value !== 'object') {
      return value;
    }

    return Object.keys(value)
      .sort()
      .reduce((accumulator, key) => {
        accumulator[key] = this.sortKeys(value[key]);
        return accumulator;
      }, {});
  }

  deepClone(value) {
    if (value === null || typeof value !== 'object') return value;

    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  createRuntimeId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export { DashboardImportError };
export default DashboardImporter;