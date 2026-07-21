import WidgetCoreRegistry from './WidgetCoreRegistry';

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isString = (value) => typeof value === 'string' && value.trim().length > 0;

const createIssue = (level, code, message, path = null, details = {}) => ({
  level,
  code,
  message,
  path,
  details,
});

class WidgetValidationEngine {
  constructor(registry = WidgetCoreRegistry) {
    this.registry = registry;
  }

  createResult(issues = []) {
    const errors = issues.filter((issue) => issue.level === 'error');
    const warnings = issues.filter((issue) => issue.level === 'warning');

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      issues,
    };
  }

  hasWidgetType(type) {
    if (!isString(type)) return false;

    return Boolean(
      this.registry.has?.(type) ||
        this.registry.hasWidget?.(type) ||
        this.registry.getWidget?.(type) ||
        this.registry.getMetadata?.(type)
    );
  }

  resolveMetadata(type) {
    return (
      this.registry.resolveMetadata?.(type) ||
      this.registry.getMetadata?.(type) ||
      this.registry.getWidget?.(type)?.metadata ||
      {}
    );
  }

  validateWidgetType(type) {
    const issues = [];

    if (!isString(type)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_TYPE_INVALID',
          'Widget type must be a non-empty string.',
          'type'
        )
      );

      return this.createResult(issues);
    }

    if (!this.hasWidgetType(type)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_TYPE_NOT_REGISTERED',
          `Widget type "${type}" is not registered in WidgetCoreRegistry.`,
          'type'
        )
      );
    }

    return this.createResult(issues);
  }

  validateMetadata(type, metadata = null) {
    const issues = [];
    const typeValidation = this.validateWidgetType(type);

    issues.push(...typeValidation.issues);

    const resolvedMetadata = metadata || this.resolveMetadata(type);

    if (!isObject(resolvedMetadata)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_METADATA_INVALID',
          'Widget metadata must be a valid object.',
          'metadata'
        )
      );

      return this.createResult(issues);
    }

    if (!isString(resolvedMetadata.name)) {
      issues.push(
        createIssue(
          'warning',
          'WIDGET_METADATA_NAME_MISSING',
          'Widget metadata should define a valid name.',
          'metadata.name'
        )
      );
    }

    if (!isString(resolvedMetadata.category)) {
      issues.push(
        createIssue(
          'warning',
          'WIDGET_METADATA_CATEGORY_MISSING',
          'Widget metadata should define a valid category.',
          'metadata.category'
        )
      );
    }

    if (resolvedMetadata.capabilities && !isObject(resolvedMetadata.capabilities)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_CAPABILITIES_INVALID',
          'Widget capabilities must be an object.',
          'metadata.capabilities'
        )
      );
    }

    if (resolvedMetadata.permissions && !isObject(resolvedMetadata.permissions)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_PERMISSIONS_METADATA_INVALID',
          'Widget metadata permissions must be an object.',
          'metadata.permissions'
        )
      );
    }

    return this.createResult(issues);
  }

  validateConfiguration(type, configuration = {}) {
    const issues = [];
    const typeValidation = this.validateWidgetType(type);

    issues.push(...typeValidation.issues);

    if (!isObject(configuration)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_CONFIGURATION_INVALID',
          'Widget configuration must be an object.',
          'configuration'
        )
      );

      return this.createResult(issues);
    }

    const enterpriseSections = [
      'layout',
      'style',
      'behavior',
      'data',
      'bindings',
      'permissions',
      'runtime',
      'enterprise',
    ];

    enterpriseSections.forEach((section) => {
      if (
        Object.prototype.hasOwnProperty.call(configuration, section) &&
        !isObject(configuration[section])
      ) {
        issues.push(
          createIssue(
            'error',
            'WIDGET_CONFIGURATION_SECTION_INVALID',
            `Configuration section "${section}" must be an object.`,
            `configuration.${section}`
          )
        );
      }
    });

    return this.createResult(issues);
  }

  validateBindings(bindings = {}) {
    const issues = [];

    if (!isObject(bindings)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_BINDINGS_INVALID',
          'Widget bindings must be an object.',
          'bindings'
        )
      );

      return this.createResult(issues);
    }

    Object.entries(bindings).forEach(([key, binding]) => {
      if (!isString(key)) {
        issues.push(
          createIssue(
            'error',
            'WIDGET_BINDING_KEY_INVALID',
            'Binding key must be a non-empty string.',
            'bindings'
          )
        );
      }

      if (binding !== null && binding !== undefined && !isObject(binding) && !isString(binding)) {
        issues.push(
          createIssue(
            'error',
            'WIDGET_BINDING_VALUE_INVALID',
            `Binding "${key}" must be an object, string, null, or undefined.`,
            `bindings.${key}`
          )
        );
      }
    });

    return this.createResult(issues);
  }

  validatePermissions(permissions = {}) {
    const issues = [];

    if (!isObject(permissions)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_PERMISSIONS_INVALID',
          'Widget permissions must be an object.',
          'permissions'
        )
      );

      return this.createResult(issues);
    }

    Object.entries(permissions).forEach(([key, value]) => {
      if (typeof value !== 'boolean') {
        issues.push(
          createIssue(
            'warning',
            'WIDGET_PERMISSION_VALUE_INVALID',
            `Permission "${key}" should be a boolean.`,
            `permissions.${key}`
          )
        );
      }
    });

    return this.createResult(issues);
  }

  validateRuntimeContext(runtimeContext = {}) {
    const issues = [];

    if (!isObject(runtimeContext)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_RUNTIME_CONTEXT_INVALID',
          'Widget runtime context must be an object.',
          'runtimeContext'
        )
      );

      return this.createResult(issues);
    }

    if (
      runtimeContext.mode !== undefined &&
      !['designer', 'runtime', 'dashboard', 'template', 'ai', 'automation'].includes(
        runtimeContext.mode
      )
    ) {
      issues.push(
        createIssue(
          'warning',
          'WIDGET_RUNTIME_MODE_UNKNOWN',
          `Runtime mode "${runtimeContext.mode}" is not a known enterprise mode.`,
          'runtimeContext.mode'
        )
      );
    }

    return this.createResult(issues);
  }

  validateDataContext(dataContext = {}) {
    const issues = [];

    if (!isObject(dataContext)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_DATA_CONTEXT_INVALID',
          'Widget data context must be an object.',
          'dataContext'
        )
      );

      return this.createResult(issues);
    }

    if (
      dataContext.filters !== undefined &&
      !isObject(dataContext.filters)
    ) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_DATA_FILTERS_INVALID',
          'Data context filters must be an object.',
          'dataContext.filters'
        )
      );
    }

    if (
      dataContext.parameters !== undefined &&
      !isObject(dataContext.parameters)
    ) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_DATA_PARAMETERS_INVALID',
          'Data context parameters must be an object.',
          'dataContext.parameters'
        )
      );
    }

    return this.createResult(issues);
  }

  validateEnterpriseProperties(enterprise = {}) {
    const issues = [];

    if (!isObject(enterprise)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_ENTERPRISE_PROPERTIES_INVALID',
          'Widget enterprise properties must be an object.',
          'enterprise'
        )
      );

      return this.createResult(issues);
    }

    ['auditEnabled', 'governanceEnabled', 'aiEnabled', 'automationEnabled', 'templateEnabled']
      .forEach((key) => {
        if (enterprise[key] !== undefined && typeof enterprise[key] !== 'boolean') {
          issues.push(
            createIssue(
              'warning',
              'WIDGET_ENTERPRISE_FLAG_INVALID',
              `Enterprise flag "${key}" should be a boolean.`,
              `enterprise.${key}`
            )
          );
        }
      });

    return this.createResult(issues);
  }

  validateWidget(widget = {}) {
    const issues = [];

    if (!isObject(widget)) {
      return this.createResult([
        createIssue(
          'error',
          'WIDGET_INSTANCE_INVALID',
          'Widget instance must be an object.',
          'widget'
        ),
      ]);
    }

    if (!isString(widget.id)) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_ID_INVALID',
          'Widget id must be a non-empty string.',
          'id'
        )
      );
    }

    issues.push(...this.validateWidgetType(widget.type).issues);
    issues.push(...this.validateMetadata(widget.type, widget.metadata).issues);
    issues.push(...this.validateConfiguration(widget.type, widget.configuration).issues);
    issues.push(...this.validateBindings(widget.bindings).issues);
    issues.push(...this.validatePermissions(widget.permissions).issues);
    issues.push(...this.validateRuntimeContext(widget.runtimeContext).issues);
    issues.push(...this.validateDataContext(widget.dataContext).issues);
    issues.push(...this.validateEnterpriseProperties(widget.enterprise).issues);

    if (!widget.component) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_COMPONENT_MISSING',
          'Widget instance must include a resolved component.',
          'component'
        )
      );
    }

    return this.createResult(issues);
  }

  validateDashboardCompatibility(widget = {}) {
    const issues = [];
    const metadata = widget.metadata || this.resolveMetadata(widget.type);

    if (metadata.surfaces && Array.isArray(metadata.surfaces)) {
      if (!metadata.surfaces.includes('dashboard')) {
        issues.push(
          createIssue(
            'warning',
            'WIDGET_DASHBOARD_SURFACE_UNSUPPORTED',
            `Widget type "${widget.type}" does not explicitly support dashboard surface.`,
            'metadata.surfaces'
          )
        );
      }
    }

    return this.createResult(issues);
  }

  validateRuntimeCompatibility(widget = {}) {
    const issues = [];
    const metadata = widget.metadata || this.resolveMetadata(widget.type);
    const capabilities = metadata.capabilities || {};

    if (capabilities.runtime === false) {
      issues.push(
        createIssue(
          'error',
          'WIDGET_RUNTIME_UNSUPPORTED',
          `Widget type "${widget.type}" does not support runtime execution.`,
          'metadata.capabilities.runtime'
        )
      );
    }

    return this.createResult(issues);
  }

  validateTemplateCompatibility(widget = {}) {
    const issues = [];

    if (widget.enterprise?.templateEnabled === false) {
      issues.push(
        createIssue(
          'warning',
          'WIDGET_TEMPLATE_DISABLED',
          `Widget "${widget.id}" is not enabled for Template System usage.`,
          'enterprise.templateEnabled'
        )
      );
    }

    return this.createResult(issues);
  }

  validateAICompatibility(widget = {}) {
    const issues = [];
    const metadata = widget.metadata || this.resolveMetadata(widget.type);
    const capabilities = metadata.capabilities || {};

    if (widget.enterprise?.aiEnabled && capabilities.ai === false) {
      issues.push(
        createIssue(
          'warning',
          'WIDGET_AI_CAPABILITY_MISMATCH',
          `Widget "${widget.id}" has AI enabled but metadata does not expose AI capability.`,
          'enterprise.aiEnabled'
        )
      );
    }

    return this.createResult(issues);
  }

  validateEnterpriseReadiness(widget = {}) {
    const results = [
      this.validateWidget(widget),
      this.validateDashboardCompatibility(widget),
      this.validateRuntimeCompatibility(widget),
      this.validateTemplateCompatibility(widget),
      this.validateAICompatibility(widget),
    ];

    return this.createResult(results.flatMap((result) => result.issues));
  }

  assertValid(widget = {}) {
    const result = this.validateEnterpriseReadiness(widget);

    if (!result.valid) {
      const message = result.errors
        .map((error) => `${error.code}: ${error.message}`)
        .join('; ');

      throw new Error(`WidgetValidationEngine: validation failed. ${message}`);
    }

    return widget;
  }
}

const widgetValidationEngine = new WidgetValidationEngine();

export { WidgetValidationEngine };
export default widgetValidationEngine;