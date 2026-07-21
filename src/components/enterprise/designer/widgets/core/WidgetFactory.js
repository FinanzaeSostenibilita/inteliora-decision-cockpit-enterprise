import WidgetCoreRegistry from './WidgetCoreRegistry';

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const deepMerge = (base = {}, override = {}) => {
  const output = { ...base };

  Object.keys(override || {}).forEach((key) => {
    const baseValue = output[key];
    const overrideValue = override[key];

    if (isObject(baseValue) && isObject(overrideValue)) {
      output[key] = deepMerge(baseValue, overrideValue);
    } else {
      output[key] = overrideValue;
    }
  });

  return output;
};

const createWidgetId = (type) => {
  const safeType = String(type || 'widget').toLowerCase();
  return `${safeType}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

class WidgetFactory {
  constructor(registry = WidgetCoreRegistry) {
    this.registry = registry;
  }

  hasWidgetType(type) {
    if (!type) return false;

    if (typeof this.registry.has === 'function') {
      return this.registry.has(type);
    }

    if (typeof this.registry.hasWidget === 'function') {
      return this.registry.hasWidget(type);
    }

    if (typeof this.registry.getWidget === 'function') {
      return Boolean(this.registry.getWidget(type));
    }

    if (typeof this.registry.getMetadata === 'function') {
      return Boolean(this.registry.getMetadata(type));
    }

    return false;
  }

  validateWidgetType(type) {
    if (!type || typeof type !== 'string') {
      throw new Error('WidgetFactory: widget type must be a valid string.');
    }

    if (!this.hasWidgetType(type)) {
      throw new Error(`WidgetFactory: unknown widget type "${type}".`);
    }

    return true;
  }

  resolveComponent(type) {
    this.validateWidgetType(type);

    const component =
      this.registry.resolveComponent?.(type) ||
      this.registry.getComponent?.(type) ||
      this.registry.getWidget?.(type)?.component;

    if (!component) {
      throw new Error(`WidgetFactory: component not found for widget type "${type}".`);
    }

    return component;
  }

  resolveMetadata(type) {
    this.validateWidgetType(type);

    return (
      this.registry.resolveMetadata?.(type) ||
      this.registry.getMetadata?.(type) ||
      this.registry.getWidget?.(type)?.metadata ||
      {}
    );
  }

  getDefaultConfiguration(type) {
    const metadata = this.resolveMetadata(type);

    return deepMerge(
      {
        layout: {},
        style: {},
        behavior: {},
        data: {},
        bindings: {},
        permissions: {},
        runtime: {},
        enterprise: {},
      },
      metadata.defaultConfiguration ||
        metadata.defaultConfig ||
        metadata.defaults ||
        {}
    );
  }

  createWidget(type, options = {}) {
    this.validateWidgetType(type);

    const metadata = this.resolveMetadata(type);
    const component = this.resolveComponent(type);

    const defaultConfiguration = this.getDefaultConfiguration(type);
    const configuration = deepMerge(defaultConfiguration, options.configuration || options.config || {});

    return {
      id: options.id || createWidgetId(type),
      type,
      name: options.name || metadata.name || type,
      title: options.title || metadata.title || metadata.label || metadata.name || type,
      description: metadata.description || '',
      category: metadata.category || 'enterprise',
      surface: metadata.surface || 'designer',
      version: metadata.version || '1.0.0',

      component,
      metadata,

      configuration,

      state: deepMerge(
        {
          initialized: true,
          selected: false,
          visible: true,
          locked: false,
          loading: false,
          error: null,
        },
        options.state || {}
      ),

      bindings: deepMerge(
        metadata.bindings || {},
        options.bindings || configuration.bindings || {}
      ),

      permissions: deepMerge(
        {
          canView: true,
          canEdit: true,
          canMove: true,
          canResize: true,
          canDelete: true,
          canBindData: true,
          canExport: true,
        },
        deepMerge(metadata.permissions || {}, options.permissions || configuration.permissions || {})
      ),

      runtimeContext: deepMerge(
        {
          mode: options.mode || 'designer',
          engine: options.engine || null,
          dashboardId: options.dashboardId || null,
          templateId: options.templateId || null,
          sessionId: options.sessionId || null,
        },
        options.runtimeContext || configuration.runtime || {}
      ),

      dataContext: deepMerge(
        {
          source: null,
          dataset: null,
          query: null,
          filters: {},
          parameters: {},
          refreshPolicy: null,
        },
        options.dataContext || configuration.data || {}
      ),

      enterprise: deepMerge(
        {
          createdAt: new Date().toISOString(),
          createdBy: options.createdBy || null,
          updatedAt: null,
          updatedBy: null,
          auditEnabled: true,
          governanceEnabled: true,
          aiEnabled: Boolean(metadata.capabilities?.ai),
          automationEnabled: Boolean(metadata.capabilities?.automation),
          templateEnabled: true,
        },
        options.enterprise || configuration.enterprise || {}
      ),
    };
  }

  createMany(definitions = []) {
    if (!Array.isArray(definitions)) {
      throw new Error('WidgetFactory: createMany expects an array of widget definitions.');
    }

    return definitions.map((definition) => {
      if (typeof definition === 'string') {
        return this.createWidget(definition);
      }

      return this.createWidget(definition.type, definition);
    });
  }

  cloneWidget(widget, overrides = {}) {
    if (!widget || !widget.type) {
      throw new Error('WidgetFactory: cloneWidget expects a valid widget instance.');
    }

    return this.createWidget(widget.type, {
      ...widget,
      ...overrides,
      id: overrides.id || createWidgetId(widget.type),
      configuration: deepMerge(widget.configuration || {}, overrides.configuration || {}),
      state: deepMerge(widget.state || {}, overrides.state || {}),
      bindings: deepMerge(widget.bindings || {}, overrides.bindings || {}),
      permissions: deepMerge(widget.permissions || {}, overrides.permissions || {}),
      runtimeContext: deepMerge(widget.runtimeContext || {}, overrides.runtimeContext || {}),
      dataContext: deepMerge(widget.dataContext || {}, overrides.dataContext || {}),
      enterprise: deepMerge(widget.enterprise || {}, overrides.enterprise || {}),
    });
  }
}

const widgetFactory = new WidgetFactory();

export { WidgetFactory };
export default widgetFactory;