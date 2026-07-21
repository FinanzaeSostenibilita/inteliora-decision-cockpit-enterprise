/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * DashboardValidationEngine
 *
 * Enterprise-grade validation engine for dashboard definitions.
 */

export class DashboardValidationResult {
  constructor() {
    this.valid = true;
    this.errors = [];
    this.warnings = [];
    this.metadata = {
      validatedAt: new Date().toISOString(),
      durationMs: 0,
      validatorsExecuted: 0
    };
  }

  addError(code, message, path = null, context = {}) {
    this.valid = false;
    this.errors.push({ code, message, path, context });
  }

  addWarning(code, message, path = null, context = {}) {
    this.warnings.push({ code, message, path, context });
  }

  merge(result) {
    if (!result) return this;

    if (Array.isArray(result.errors)) {
      result.errors.forEach(error => {
        this.addError(error.code, error.message, error.path, error.context);
      });
    }

    if (Array.isArray(result.warnings)) {
      result.warnings.forEach(warning => {
        this.addWarning(warning.code, warning.message, warning.path, warning.context);
      });
    }

    return this;
  }

  toJSON() {
    return {
      valid: this.valid,
      errors: this.errors,
      warnings: this.warnings,
      metadata: this.metadata
    };
  }
}

export default class DashboardValidationEngine {
  constructor(options = {}) {
    this.widgetCoreRegistry = options.widgetCoreRegistry || null;
    this.widgetFactory = options.widgetFactory || null;
    this.widgetRenderer = options.widgetRenderer || null;
    this.widgetLifecycleManager = options.widgetLifecycleManager || null;
    this.widgetValidationEngine = options.widgetValidationEngine || null;

    this.validators = new Map();
    this.pipeline = [];

    this.registerDefaultValidators();
  }

  registerValidator(name, validator, options = {}) {
    if (!name || typeof name !== 'string') {
      throw new Error('DashboardValidationEngine: validator name must be a non-empty string.');
    }

    if (typeof validator !== 'function') {
      throw new Error(`DashboardValidationEngine: validator "${name}" must be a function.`);
    }

    this.validators.set(name, {
      name,
      validator,
      enabled: options.enabled !== false,
      critical: options.critical !== false
    });

    if (!this.pipeline.includes(name)) {
      this.pipeline.push(name);
    }

    return this;
  }

  unregisterValidator(name) {
    this.validators.delete(name);
    this.pipeline = this.pipeline.filter(item => item !== name);
    return this;
  }

  setPipeline(pipeline) {
    if (!Array.isArray(pipeline)) {
      throw new Error('DashboardValidationEngine: pipeline must be an array.');
    }

    pipeline.forEach(name => {
      if (!this.validators.has(name)) {
        throw new Error(`DashboardValidationEngine: unknown validator "${name}".`);
      }
    });

    this.pipeline = [...pipeline];
    return this;
  }

  validate(dashboard, context = {}) {
    const startedAt = performance.now?.() || Date.now();
    const result = new DashboardValidationResult();

    for (const validatorName of this.pipeline) {
      const entry = this.validators.get(validatorName);

      if (!entry || entry.enabled === false) continue;

      try {
        const partialResult = entry.validator.call(this, dashboard, context);
        result.merge(partialResult);
        result.metadata.validatorsExecuted += 1;
      } catch (error) {
        result.addError(
          'DASHBOARD_VALIDATOR_EXCEPTION',
          `Validator "${validatorName}" failed: ${error.message}`,
          null,
          { validator: validatorName }
        );

        if (entry.critical) break;
      }
    }

    const endedAt = performance.now?.() || Date.now();
    result.metadata.durationMs = Math.round((endedAt - startedAt) * 100) / 100;

    return result;
  }

  validateIncremental(previousDashboard, nextDashboard, context = {}) {
    return this.validate(nextDashboard, {
      ...context,
      mode: 'incremental',
      previousDashboard
    });
  }

  validateWidget(widget, context = {}) {
    const result = new DashboardValidationResult();

    if (!widget || typeof widget !== 'object') {
      result.addError('WIDGET_INVALID_OBJECT', 'Widget must be a valid object.', 'widgets');
      return result;
    }

    if (!widget.id) {
      result.addError('WIDGET_MISSING_ID', 'Widget id is required.', 'widget.id');
    }

    if (!widget.type) {
      result.addError('WIDGET_MISSING_TYPE', 'Widget type is required.', `widgets.${widget.id || 'unknown'}.type`);
      return result;
    }

    if (this.widgetCoreRegistry?.has && !this.widgetCoreRegistry.has(widget.type)) {
      result.addError(
        'WIDGET_TYPE_NOT_REGISTERED',
        `Widget type "${widget.type}" is not registered.`,
        `widgets.${widget.id}.type`
      );
    }

    if (this.widgetValidationEngine?.validate) {
      result.merge(this.widgetValidationEngine.validate(widget, context));
    }

    return result;
  }

  registerDefaultValidators() {
    this
      .registerValidator('structure', this.validateStructure)
      .registerValidator('schema', this.validateSchema)
      .registerValidator('configuration', this.validateConfiguration)
      .registerValidator('properties', this.validateProperties)
      .registerValidator('widgets', this.validateWidgets)
      .registerValidator('layout', this.validateLayout)
      .registerValidator('dependencies', this.validateDependencies)
      .registerValidator('references', this.validateReferences)
      .registerValidator('datasources', this.validateDatasources)
      .registerValidator('bindings', this.validateBindings)
      .registerValidator('events', this.validateEvents)
      .registerValidator('lifecycle', this.validateLifecycle)
      .registerValidator('responsive', this.validateResponsive)
      .registerValidator('security', this.validateSecurity)
      .registerValidator('performance', this.validatePerformance)
      .registerValidator('runtime', this.validateRuntime)
      .registerValidator('rendering', this.validateRendering)
      .registerValidator('serialization', this.validateSerialization)
      .registerValidator('importExport', this.validateImportExport)
      .registerValidator('compatibility', this.validateCompatibility)
      .registerValidator('extensions', this.validateExtensions);

    return this;
  }

  createResult() {
    return new DashboardValidationResult();
  }

  validateStructure(dashboard) {
    const result = this.createResult();

    if (!dashboard || typeof dashboard !== 'object') {
      result.addError('DASHBOARD_INVALID_OBJECT', 'Dashboard must be a valid object.');
      return result;
    }

    if (!dashboard.id) {
      result.addError('DASHBOARD_MISSING_ID', 'Dashboard id is required.', 'id');
    }

    if (!dashboard.name) {
      result.addError('DASHBOARD_MISSING_NAME', 'Dashboard name is required.', 'name');
    }

    if (!Array.isArray(dashboard.widgets)) {
      result.addError('DASHBOARD_WIDGETS_INVALID', 'Dashboard widgets must be an array.', 'widgets');
    }

    if (!dashboard.layout || typeof dashboard.layout !== 'object') {
      result.addError('DASHBOARD_LAYOUT_INVALID', 'Dashboard layout must be a valid object.', 'layout');
    }

    return result;
  }

  validateSchema(dashboard) {
    const result = this.createResult();

    if (dashboard.schemaVersion && typeof dashboard.schemaVersion !== 'string') {
      result.addError('SCHEMA_VERSION_INVALID', 'Schema version must be a string.', 'schemaVersion');
    }

    if (!dashboard.schemaVersion) {
      result.addWarning('SCHEMA_VERSION_MISSING', 'Dashboard schemaVersion is missing.', 'schemaVersion');
    }

    return result;
  }

  validateConfiguration(dashboard) {
    const result = this.createResult();

    if (dashboard.config && typeof dashboard.config !== 'object') {
      result.addError('CONFIG_INVALID', 'Dashboard config must be an object.', 'config');
    }

    return result;
  }

  validateProperties(dashboard) {
    const result = this.createResult();

    if (dashboard.properties && typeof dashboard.properties !== 'object') {
      result.addError('PROPERTIES_INVALID', 'Dashboard properties must be an object.', 'properties');
    }

    return result;
  }

  validateWidgets(dashboard, context = {}) {
    const result = this.createResult();

    if (!Array.isArray(dashboard.widgets)) return result;

    const ids = new Set();

    dashboard.widgets.forEach((widget, index) => {
      const path = `widgets.${index}`;

      if (!widget || typeof widget !== 'object') {
        result.addError('WIDGET_INVALID', 'Widget must be an object.', path);
        return;
      }

      if (ids.has(widget.id)) {
        result.addError('WIDGET_DUPLICATE_ID', `Duplicate widget id "${widget.id}".`, `${path}.id`);
      }

      if (widget.id) ids.add(widget.id);

      result.merge(this.validateWidget(widget, context));
    });

    return result;
  }

  validateLayout(dashboard) {
    const result = this.createResult();

    if (!dashboard.layout || typeof dashboard.layout !== 'object') return result;

    const widgetIds = new Set((dashboard.widgets || []).map(widget => widget.id));

    if (Array.isArray(dashboard.layout.items)) {
      dashboard.layout.items.forEach((item, index) => {
        const path = `layout.items.${index}`;

        if (!item.widgetId) {
          result.addError('LAYOUT_ITEM_MISSING_WIDGET_ID', 'Layout item widgetId is required.', path);
        }

        if (item.widgetId && !widgetIds.has(item.widgetId)) {
          result.addError(
            'LAYOUT_ITEM_UNKNOWN_WIDGET',
            `Layout references unknown widget "${item.widgetId}".`,
            `${path}.widgetId`
          );
        }

        ['x', 'y', 'w', 'h'].forEach(key => {
          if (typeof item[key] !== 'number' || Number.isNaN(item[key])) {
            result.addError('LAYOUT_ITEM_INVALID_DIMENSION', `Layout item "${key}" must be a number.`, `${path}.${key}`);
          }
        });

        if (item.w <= 0 || item.h <= 0) {
          result.addError('LAYOUT_ITEM_NON_POSITIVE_SIZE', 'Layout item width and height must be positive.', path);
        }
      });
    }

    return result;
  }

  validateDependencies(dashboard) {
    const result = this.createResult();

    if (!Array.isArray(dashboard.dependencies)) return result;

    dashboard.dependencies.forEach((dependency, index) => {
      if (!dependency.name || !dependency.version) {
        result.addError(
          'DEPENDENCY_INVALID',
          'Dependency must include name and version.',
          `dependencies.${index}`
        );
      }
    });

    return result;
  }

  validateReferences(dashboard) {
    const result = this.createResult();
    const widgetIds = new Set((dashboard.widgets || []).map(widget => widget.id));

    (dashboard.references || []).forEach((reference, index) => {
      if (reference.widgetId && !widgetIds.has(reference.widgetId)) {
        result.addError(
          'REFERENCE_UNKNOWN_WIDGET',
          `Reference points to unknown widget "${reference.widgetId}".`,
          `references.${index}.widgetId`
        );
      }
    });

    return result;
  }

  validateDatasources(dashboard) {
    const result = this.createResult();

    if (!dashboard.datasources) return result;

    if (!Array.isArray(dashboard.datasources)) {
      result.addError('DATASOURCES_INVALID', 'Datasources must be an array.', 'datasources');
      return result;
    }

    const ids = new Set();

    dashboard.datasources.forEach((datasource, index) => {
      const path = `datasources.${index}`;

      if (!datasource.id) {
        result.addError('DATASOURCE_MISSING_ID', 'Datasource id is required.', path);
      }

      if (ids.has(datasource.id)) {
        result.addError('DATASOURCE_DUPLICATE_ID', `Duplicate datasource id "${datasource.id}".`, `${path}.id`);
      }

      if (datasource.id) ids.add(datasource.id);

      if (!datasource.type) {
        result.addError('DATASOURCE_MISSING_TYPE', 'Datasource type is required.', `${path}.type`);
      }
    });

    return result;
  }

  validateBindings(dashboard) {
    const result = this.createResult();
    const datasourceIds = new Set((dashboard.datasources || []).map(ds => ds.id));

    (dashboard.bindings || []).forEach((binding, index) => {
      const path = `bindings.${index}`;

      if (!binding.widgetId) {
        result.addError('BINDING_MISSING_WIDGET_ID', 'Binding widgetId is required.', path);
      }

      if (binding.datasourceId && !datasourceIds.has(binding.datasourceId)) {
        result.addError(
          'BINDING_UNKNOWN_DATASOURCE',
          `Binding references unknown datasource "${binding.datasourceId}".`,
          `${path}.datasourceId`
        );
      }
    });

    return result;
  }

  validateEvents(dashboard) {
    const result = this.createResult();

    if (!dashboard.events) return result;

    if (!Array.isArray(dashboard.events)) {
      result.addError('EVENTS_INVALID', 'Dashboard events must be an array.', 'events');
      return result;
    }

    dashboard.events.forEach((event, index) => {
      if (!event.type || !event.handler) {
        result.addError('EVENT_INVALID', 'Event must include type and handler.', `events.${index}`);
      }
    });

    return result;
  }

  validateLifecycle(dashboard) {
    const result = this.createResult();

    if (dashboard.lifecycle && typeof dashboard.lifecycle !== 'object') {
      result.addError('LIFECYCLE_INVALID', 'Lifecycle configuration must be an object.', 'lifecycle');
    }

    return result;
  }

  validateResponsive(dashboard) {
    const result = this.createResult();

    if (!dashboard.responsive) return result;

    if (typeof dashboard.responsive !== 'object') {
      result.addError('RESPONSIVE_INVALID', 'Responsive configuration must be an object.', 'responsive');
      return result;
    }

    if (dashboard.responsive.breakpoints && !Array.isArray(dashboard.responsive.breakpoints)) {
      result.addError(
        'RESPONSIVE_BREAKPOINTS_INVALID',
        'Responsive breakpoints must be an array.',
        'responsive.breakpoints'
      );
    }

    return result;
  }

  validateSecurity(dashboard) {
    const result = this.createResult();

    const forbiddenKeys = ['eval', 'Function', 'innerHTML'];

    const inspect = (value, path = '') => {
      if (!value || typeof value !== 'object') return;

      Object.entries(value).forEach(([key, nestedValue]) => {
        const nextPath = path ? `${path}.${key}` : key;

        if (forbiddenKeys.includes(key)) {
          result.addError(
            'SECURITY_FORBIDDEN_KEY',
            `Forbidden unsafe key "${key}" detected.`,
            nextPath
          );
        }

        inspect(nestedValue, nextPath);
      });
    };

    inspect(dashboard);

    return result;
  }

  validatePerformance(dashboard) {
    const result = this.createResult();

    const widgetCount = Array.isArray(dashboard.widgets) ? dashboard.widgets.length : 0;

    if (widgetCount > 100) {
      result.addWarning(
        'PERFORMANCE_WIDGET_COUNT_HIGH',
        `Dashboard contains ${widgetCount} widgets. Rendering performance should be reviewed.`,
        'widgets'
      );
    }

    return result;
  }

  validateRuntime(dashboard) {
    const result = this.createResult();

    if (dashboard.runtime && typeof dashboard.runtime !== 'object') {
      result.addError('RUNTIME_INVALID', 'Runtime configuration must be an object.', 'runtime');
    }

    return result;
  }

  validateRendering(dashboard) {
    const result = this.createResult();

    if (this.widgetRenderer && Array.isArray(dashboard.widgets)) {
      dashboard.widgets.forEach((widget, index) => {
        if (!widget.type) {
          result.addError(
            'RENDERING_WIDGET_TYPE_MISSING',
            'Widget type is required for rendering.',
            `widgets.${index}.type`
          );
        }
      });
    }

    return result;
  }

  validateSerialization(dashboard) {
    const result = this.createResult();

    try {
      JSON.stringify(dashboard);
    } catch (error) {
      result.addError(
        'SERIALIZATION_FAILED',
        `Dashboard cannot be serialized: ${error.message}`,
        null
      );
    }

    return result;
  }

  validateImportExport(dashboard) {
    const result = this.createResult();

    if (dashboard.export && typeof dashboard.export !== 'object') {
      result.addError('EXPORT_CONFIG_INVALID', 'Export configuration must be an object.', 'export');
    }

    if (dashboard.import && typeof dashboard.import !== 'object') {
      result.addError('IMPORT_CONFIG_INVALID', 'Import configuration must be an object.', 'import');
    }

    return result;
  }

  validateCompatibility(dashboard) {
    const result = this.createResult();

    if (dashboard.minimumPlatformVersion && typeof dashboard.minimumPlatformVersion !== 'string') {
      result.addError(
        'COMPATIBILITY_VERSION_INVALID',
        'minimumPlatformVersion must be a string.',
        'minimumPlatformVersion'
      );
    }

    return result;
  }

  validateExtensions(dashboard) {
    const result = this.createResult();

    if (!dashboard.extensions) return result;

    if (!Array.isArray(dashboard.extensions)) {
      result.addError('EXTENSIONS_INVALID', 'Extensions must be an array.', 'extensions');
      return result;
    }

    dashboard.extensions.forEach((extension, index) => {
      if (!extension.name) {
        result.addError('EXTENSION_MISSING_NAME', 'Extension name is required.', `extensions.${index}.name`);
      }
    });

    return result;
  }
}