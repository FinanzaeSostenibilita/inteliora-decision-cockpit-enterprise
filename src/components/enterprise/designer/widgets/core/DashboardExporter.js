/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Dashboard System - Core
 *
 * File: DashboardExporter.js
 * Path: src/components/enterprise/designer/dashboard/core/DashboardExporter.js
 */

import DashboardRegistry from './DashboardRegistry';
import DashboardSerializer from './DashboardSerializer';
import DashboardStateManager from './DashboardStateManager';
import DashboardValidationEngine from './DashboardValidationEngine';

import WidgetCoreRegistry from '../../widgets/core/WidgetCoreRegistry';
import WidgetRenderer from '../../widgets/core/WidgetRenderer';
import WidgetLifecycleManager from '../../widgets/core/WidgetLifecycleManager';
import WidgetValidationEngine from '../../widgets/core/WidgetValidationEngine';

class DashboardExporter {
  constructor(options = {}) {
    this.schemaVersion = options.schemaVersion || '2.0.0';
    this.exporterVersion = options.exporterVersion || '1.0.0';

    this.exporters = new Map();
    this.beforeExportHooks = [];
    this.afterExportHooks = [];
    this.warnings = [];
    this.errors = [];

    this.defaultPolicy = {
      includeWidgets: true,
      includeLayout: true,
      includeDatasource: true,
      includeBindings: true,
      includeEvents: true,
      includeLifecycle: true,
      includeResponsive: true,
      includeMetadata: true,
      includeConfiguration: true,
      includeRuntime: true,
      includeState: true,
      includeSnapshot: true,
      sanitize: true,
      compress: false,
      outputFormat: 'json',
      mode: 'complete',
      sensitiveKeys: [
        'password',
        'token',
        'secret',
        'apiKey',
        'accessToken',
        'refreshToken',
        'authorization',
        'credential',
        'privateKey',
        'session',
      ],
    };

    this.registerDefaultExporters();
  }

  registerExporter(type, exporter) {
    if (!type || typeof type !== 'string') {
      throw new Error('DashboardExporter: exporter type must be a valid string.');
    }

    if (typeof exporter !== 'function') {
      throw new Error(`DashboardExporter: exporter for "${type}" must be a function.`);
    }

    this.exporters.set(type, exporter);
    return this;
  }

  registerBeforeExportHook(hook) {
    if (typeof hook !== 'function') {
      throw new Error('DashboardExporter: beforeExport hook must be a function.');
    }

    this.beforeExportHooks.push(hook);
    return this;
  }

  registerAfterExportHook(hook) {
    if (typeof hook !== 'function') {
      throw new Error('DashboardExporter: afterExport hook must be a function.');
    }

    this.afterExportHooks.push(hook);
    return this;
  }

  exportDashboard(dashboardId, options = {}) {
    this.resetReport();

    const policy = this.resolvePolicy(options);
    const context = this.createExportContext(dashboardId, policy);

    this.executeBeforeExportHooks(context);

    const dashboard = this.resolveDashboard(dashboardId);
    const validation = this.validateDashboard(dashboard, policy);

    if (!validation.valid && policy.failOnValidationError === true) {
      throw new Error('DashboardExporter: dashboard validation failed.');
    }

    const serializedDashboard = this.serializeDashboard(dashboard, policy);
    const normalizedDashboard = this.normalize(serializedDashboard);

    const exportPayload = this.buildPayload(normalizedDashboard, context);

    const sanitizedPayload = policy.sanitize
      ? this.sanitize(exportPayload, policy.sensitiveKeys)
      : exportPayload;

    const checksum = this.generateChecksum(sanitizedPayload);

    const finalPayload = {
      schemaVersion: this.schemaVersion,
      exporterVersion: this.exporterVersion,
      exportedAt: new Date().toISOString(),
      mode: policy.mode,
      dashboardId,
      checksum,
      payload: sanitizedPayload,
      report: this.createReport(validation),
    };

    const output = this.formatOutput(finalPayload, policy);

    this.executeAfterExportHooks({
      ...context,
      output,
      checksum,
      report: finalPayload.report,
    });

    return output;
  }

  exportIncremental(dashboardId, baseline = {}, options = {}) {
    return this.exportDashboard(dashboardId, {
      ...options,
      mode: 'incremental',
      baseline,
    });
  }

  exportSelective(dashboardId, selection = {}, options = {}) {
    return this.exportDashboard(dashboardId, {
      ...options,
      mode: 'selective',
      selection,
    });
  }

  exportWidget(widgetId, options = {}) {
    this.resetReport();

    const policy = this.resolvePolicy({
      ...options,
      mode: 'widget',
    });

    const widget = WidgetCoreRegistry.get(widgetId);

    if (!widget) {
      throw new Error(`DashboardExporter: widget "${widgetId}" not found.`);
    }

    const validation = WidgetValidationEngine.validate(widget);

    if (!validation?.valid) {
      this.warnings.push({
        scope: 'widget',
        widgetId,
        message: 'Widget validation returned warnings or errors.',
        details: validation,
      });
    }

    const payload = this.sanitize(
      this.normalize({
        widget,
        lifecycle: WidgetLifecycleManager.getLifecycle?.(widgetId) || null,
        renderState: WidgetRenderer.getRenderState?.(widgetId) || null,
      }),
      policy.sensitiveKeys
    );

    return this.formatOutput(
      {
        schemaVersion: this.schemaVersion,
        exporterVersion: this.exporterVersion,
        exportedAt: new Date().toISOString(),
        mode: 'widget',
        widgetId,
        checksum: this.generateChecksum(payload),
        payload,
        report: this.createReport(validation),
      },
      policy
    );
  }

  buildPayload(dashboard, context) {
    const { policy } = context;

    const payload = {
      dashboard: {},
    };

    if (policy.includeMetadata) {
      payload.dashboard.metadata = this.runExporter('metadata', dashboard, context);
    }

    if (policy.includeConfiguration) {
      payload.dashboard.configuration = this.runExporter('configuration', dashboard, context);
    }

    if (policy.includeLayout) {
      payload.dashboard.layout = this.runExporter('layout', dashboard, context);
    }

    if (policy.includeWidgets) {
      payload.dashboard.widgets = this.runExporter('widgets', dashboard, context);
    }

    if (policy.includeDatasource) {
      payload.dashboard.datasource = this.runExporter('datasource', dashboard, context);
    }

    if (policy.includeBindings) {
      payload.dashboard.bindings = this.runExporter('bindings', dashboard, context);
    }

    if (policy.includeEvents) {
      payload.dashboard.events = this.runExporter('events', dashboard, context);
    }

    if (policy.includeLifecycle) {
      payload.dashboard.lifecycle = this.runExporter('lifecycle', dashboard, context);
    }

    if (policy.includeResponsive) {
      payload.dashboard.responsive = this.runExporter('responsive', dashboard, context);
    }

    if (policy.includeRuntime) {
      payload.dashboard.runtime = this.runExporter('runtime', dashboard, context);
    }

    if (policy.includeState) {
      payload.dashboard.state = this.runExporter('state', dashboard, context);
    }

    if (policy.includeSnapshot) {
      payload.dashboard.snapshot = this.runExporter('snapshot', dashboard, context);
    }

    if (policy.mode === 'incremental') {
      return this.createIncrementalPayload(payload, policy.baseline);
    }

    if (policy.mode === 'selective') {
      return this.createSelectivePayload(payload, policy.selection);
    }

    return payload;
  }

  registerDefaultExporters() {
    this.registerExporter('metadata', dashboard => dashboard.metadata || {});
    this.registerExporter('configuration', dashboard => dashboard.configuration || {});
    this.registerExporter('layout', dashboard => dashboard.layout || {});
    this.registerExporter('datasource', dashboard => dashboard.datasource || dashboard.dataSources || {});
    this.registerExporter('bindings', dashboard => dashboard.bindings || {});
    this.registerExporter('events', dashboard => dashboard.events || {});
    this.registerExporter('responsive', dashboard => dashboard.responsive || {});
    this.registerExporter('runtime', dashboard => dashboard.runtime || {});

    this.registerExporter('widgets', dashboard => {
      const widgets = dashboard.widgets || [];

      return widgets.map(widget => {
        const widgetId = widget.id || widget.widgetId;

        const validation = WidgetValidationEngine.validate(widget);

        if (!validation?.valid) {
          this.warnings.push({
            scope: 'widget',
            widgetId,
            message: 'Widget validation returned warnings or errors during dashboard export.',
            details: validation,
          });
        }

        return {
          ...widget,
          lifecycle: widgetId
            ? WidgetLifecycleManager.getLifecycle?.(widgetId) || widget.lifecycle || null
            : widget.lifecycle || null,
          renderState: widgetId
            ? WidgetRenderer.getRenderState?.(widgetId) || widget.renderState || null
            : widget.renderState || null,
        };
      });
    });

    this.registerExporter('lifecycle', dashboard => dashboard.lifecycle || {});
    this.registerExporter('state', dashboard => {
      const dashboardId = dashboard.id || dashboard.dashboardId;
      return DashboardStateManager.getState?.(dashboardId) || dashboard.state || {};
    });

    this.registerExporter('snapshot', dashboard => ({
      id: dashboard.id || dashboard.dashboardId || null,
      name: dashboard.name || null,
      exportedAt: new Date().toISOString(),
      widgetCount: Array.isArray(dashboard.widgets) ? dashboard.widgets.length : 0,
      layoutHash: this.generateChecksum(dashboard.layout || {}),
      stateHash: this.generateChecksum(dashboard.state || {}),
    }));
  }

  runExporter(type, dashboard, context) {
    const exporter = this.exporters.get(type);

    if (!exporter) {
      throw new Error(`DashboardExporter: exporter "${type}" is not registered.`);
    }

    try {
      return exporter(dashboard, context);
    } catch (error) {
      this.errors.push({
        scope: type,
        message: error.message,
      });

      throw error;
    }
  }

  resolveDashboard(dashboardId) {
    const dashboard = DashboardRegistry.get(dashboardId);

    if (!dashboard) {
      throw new Error(`DashboardExporter: dashboard "${dashboardId}" not found.`);
    }

    return dashboard;
  }

  serializeDashboard(dashboard, policy) {
    const serialized = DashboardSerializer.serialize(dashboard, {
      schemaVersion: this.schemaVersion,
      mode: policy.mode,
    });

    if (!serialized) {
      throw new Error('DashboardExporter: serializer returned an empty payload.');
    }

    return serialized;
  }

  validateDashboard(dashboard, policy) {
    const validation = DashboardValidationEngine.validate(dashboard, {
      mode: policy.mode,
      schemaVersion: this.schemaVersion,
    });

    if (!validation?.valid) {
      this.warnings.push({
        scope: 'dashboard',
        dashboardId: dashboard.id || dashboard.dashboardId,
        message: 'Dashboard validation returned warnings or errors.',
        details: validation,
      });
    }

    return validation || { valid: true };
  }

  resolvePolicy(options = {}) {
    return {
      ...this.defaultPolicy,
      ...options,
      sensitiveKeys: [
        ...this.defaultPolicy.sensitiveKeys,
        ...(options.sensitiveKeys || []),
      ],
    };
  }

  createExportContext(dashboardId, policy) {
    return {
      dashboardId,
      policy,
      schemaVersion: this.schemaVersion,
      exporterVersion: this.exporterVersion,
      startedAt: new Date().toISOString(),
    };
  }

  executeBeforeExportHooks(context) {
    this.beforeExportHooks.forEach(hook => {
      hook(context);
    });
  }

  executeAfterExportHooks(context) {
    this.afterExportHooks.forEach(hook => {
      hook(context);
    });
  }

  normalize(value) {
    if (Array.isArray(value)) {
      return value.map(item => this.normalize(item));
    }

    if (value && typeof value === 'object') {
      return Object.keys(value)
        .sort()
        .reduce((acc, key) => {
          const normalizedValue = this.normalize(value[key]);

          if (normalizedValue !== undefined) {
            acc[key] = normalizedValue;
          }

          return acc;
        }, {});
    }

    return value;
  }

  denormalize(value) {
    return JSON.parse(JSON.stringify(value));
  }

  sanitize(value, sensitiveKeys = []) {
    if (Array.isArray(value)) {
      return value.map(item => this.sanitize(item, sensitiveKeys));
    }

    if (value && typeof value === 'object') {
      return Object.entries(value).reduce((acc, [key, entryValue]) => {
        const isSensitive = sensitiveKeys.some(sensitiveKey =>
          key.toLowerCase().includes(sensitiveKey.toLowerCase())
        );

        acc[key] = isSensitive
          ? '[REDACTED]'
          : this.sanitize(entryValue, sensitiveKeys);

        return acc;
      }, {});
    }

    return value;
  }

  createIncrementalPayload(payload, baseline = {}) {
    const diff = this.diffObjects(baseline, payload);

    return {
      type: 'incremental',
      baselineChecksum: this.generateChecksum(baseline),
      diffChecksum: this.generateChecksum(diff),
      diff,
    };
  }

  createSelectivePayload(payload, selection = {}) {
    const selected = {};

    Object.entries(selection).forEach(([path, enabled]) => {
      if (enabled === true) {
        const value = this.getByPath(payload, path);

        if (value !== undefined) {
          this.setByPath(selected, path, value);
        }
      }
    });

    return {
      type: 'selective',
      selection,
      payload: selected,
      checksum: this.generateChecksum(selected),
    };
  }

  diffObjects(base, target) {
    if (JSON.stringify(base) === JSON.stringify(target)) {
      return {};
    }

    if (
      !base ||
      !target ||
      typeof base !== 'object' ||
      typeof target !== 'object' ||
      Array.isArray(base) ||
      Array.isArray(target)
    ) {
      return target;
    }

    return Object.keys(target).reduce((diff, key) => {
      const nestedDiff = this.diffObjects(base[key], target[key]);

      if (
        nestedDiff &&
        (typeof nestedDiff !== 'object' ||
          Array.isArray(nestedDiff) ||
          Object.keys(nestedDiff).length > 0)
      ) {
        diff[key] = nestedDiff;
      }

      return diff;
    }, {});
  }

  getByPath(source, path) {
    return path.split('.').reduce((current, key) => {
      if (current && Object.prototype.hasOwnProperty.call(current, key)) {
        return current[key];
      }

      return undefined;
    }, source);
  }

  setByPath(target, path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();

    const container = keys.reduce((current, key) => {
      if (!current[key]) {
        current[key] = {};
      }

      return current[key];
    }, target);

    container[lastKey] = value;
  }

  generateChecksum(payload) {
    const input = JSON.stringify(this.normalize(payload));
    let hash = 0;

    for (let index = 0; index < input.length; index += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(index);
      hash |= 0;
    }

    return `int-${Math.abs(hash).toString(16)}`;
  }

  compressPayload(payload) {
    return {
      compression: 'base64-json',
      data: btoa(unescape(encodeURIComponent(JSON.stringify(payload)))),
    };
  }

  formatOutput(payload, policy) {
    const outputPayload = policy.compress ? this.compressPayload(payload) : payload;

    if (policy.outputFormat === 'object') {
      return outputPayload;
    }

    if (policy.outputFormat === 'backup') {
      return {
        type: 'dashboard-backup',
        createdAt: new Date().toISOString(),
        content: outputPayload,
      };
    }

    return JSON.stringify(outputPayload, null, 2);
  }

  createReport(validation) {
    return {
      valid: validation?.valid !== false,
      warnings: this.warnings,
      errors: this.errors,
      warningCount: this.warnings.length,
      errorCount: this.errors.length,
    };
  }

  resetReport() {
    this.warnings = [];
    this.errors = [];
  }
}

export default new DashboardExporter();
export { DashboardExporter };