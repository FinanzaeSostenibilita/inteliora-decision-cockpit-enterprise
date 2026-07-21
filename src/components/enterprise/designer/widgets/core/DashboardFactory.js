/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Dashboard System / Core
 *
 * DashboardFactory.js
 *
 * Enterprise factory responsible for creating production-ready dashboard
 * instances by orchestrating the completed Widget System infrastructure.
 */

import dashboardRegistry from './DashboardRegistry';

import widgetCoreRegistry from '../../widgets/core/WidgetCoreRegistry';
import widgetFactory from '../../widgets/core/WidgetFactory';
import widgetRenderer from '../../widgets/core/WidgetRenderer';
import widgetLifecycleManager from '../../widgets/core/WidgetLifecycleManager';
import widgetValidationEngine from '../../widgets/core/WidgetValidationEngine';

class DashboardFactory {
  constructor({
    registry = dashboardRegistry,
    widgetRegistry = widgetCoreRegistry,
    factory = widgetFactory,
    renderer = widgetRenderer,
    lifecycle = widgetLifecycleManager,
    validator = widgetValidationEngine
  } = {}) {
    this.registry = registry;
    this.widgetRegistry = widgetRegistry;
    this.widgetFactory = factory;
    this.widgetRenderer = renderer;
    this.widgetLifecycleManager = lifecycle;
    this.widgetValidationEngine = validator;

    this.createdDashboards = new Map();
  }

  createDashboard(definition, context = {}) {
    this.assertValidDefinition(definition);

    const normalizedDefinition = this.normalizeDefinition(definition, context);
    this.validateDashboardDefinition(normalizedDefinition);

    const dashboardInstance = this.buildDashboardInstance(normalizedDefinition, context);

    this.registry.registerDashboard(dashboardInstance.definition);
    this.createdDashboards.set(dashboardInstance.id, dashboardInstance);

    return dashboardInstance;
  }

  createFromRegisteredDashboard(identifier, context = {}) {
    const definition = this.registry.getDashboard(identifier);
    const dashboardInstance = this.buildDashboardInstance(definition, context);

    this.createdDashboards.set(dashboardInstance.id, dashboardInstance);

    return dashboardInstance;
  }

  createMany(definitions = [], context = {}) {
    if (!Array.isArray(definitions)) {
      throw new Error('DashboardFactory: definitions must be an array.');
    }

    return definitions.map((definition) => this.createDashboard(definition, context));
  }

  getCreatedDashboard(dashboardId) {
    return this.createdDashboards.get(dashboardId) || null;
  }

  hasCreatedDashboard(dashboardId) {
    return this.createdDashboards.has(dashboardId);
  }

  destroyCreatedDashboard(dashboardId) {
    const instance = this.createdDashboards.get(dashboardId);

    if (!instance) {
      return false;
    }

    instance.widgets.forEach((widgetInstance) => {
      if (
        this.widgetLifecycleManager &&
        typeof this.widgetLifecycleManager.destroy === 'function'
      ) {
        this.widgetLifecycleManager.destroy(widgetInstance);
      }
    });

    this.createdDashboards.delete(dashboardId);

    return true;
  }

  buildDashboardInstance(definition, context = {}) {
    const widgetInstances = this.createWidgetInstances(definition, context);
    const layout = this.createDashboardLayout(definition, widgetInstances);
    const runtime = this.createRuntimeBinding(definition, context);
    const state = this.createInitialState(definition, widgetInstances);
    const permissions = this.createPermissionBinding(definition, context);
    const api = this.createDashboardAPI(definition, widgetInstances);

    return Object.freeze({
      id: definition.id,
      name: definition.name,
      type: 'enterprise-dashboard',
      definition,
      metadata: definition.metadata,
      permissions,
      capabilities: definition.capabilities,
      route: definition.route,
      template: definition.template,
      category: definition.category,
      widgets: widgetInstances,
      layout,
      runtime,
      state,
      context: this.createContextBinding(definition, context),
      events: definition.events,
      api,
      createdAt: new Date().toISOString()
    });
  }

  createWidgetInstances(definition, context = {}) {
    return definition.widgets.map((widgetDefinition, index) => {
      const normalizedWidget = this.normalizeWidgetDefinition(
        widgetDefinition,
        definition,
        index,
        context
      );

      this.validateWidgetDefinition(normalizedWidget);

      const widgetInstance = this.instantiateWidget(normalizedWidget, context);

      this.registerWidgetInstance(widgetInstance, normalizedWidget);
      this.initializeWidgetLifecycle(widgetInstance, normalizedWidget, context);

      return Object.freeze({
        id: normalizedWidget.id,
        dashboardId: definition.id,
        order: index,
        definition: normalizedWidget,
        instance: widgetInstance,
        layout: normalizedWidget.layout,
        bindings: normalizedWidget.bindings,
        runtime: normalizedWidget.runtime,
        metadata: normalizedWidget.metadata
      });
    });
  }

  instantiateWidget(widgetDefinition, context = {}) {
    if (!this.widgetFactory || typeof this.widgetFactory.createWidget !== 'function') {
      throw new Error('DashboardFactory: WidgetFactory.createWidget is not available.');
    }

    return this.widgetFactory.createWidget(widgetDefinition, context);
  }

  registerWidgetInstance(widgetInstance, widgetDefinition) {
    if (
      this.widgetRegistry &&
      typeof this.widgetRegistry.registerInstance === 'function'
    ) {
      this.widgetRegistry.registerInstance(widgetDefinition.id, widgetInstance);
    }
  }

  initializeWidgetLifecycle(widgetInstance, widgetDefinition, context = {}) {
    if (
      this.widgetLifecycleManager &&
      typeof this.widgetLifecycleManager.initialize === 'function'
    ) {
      this.widgetLifecycleManager.initialize(widgetInstance, {
        definition: widgetDefinition,
        context
      });
    }
  }

  validateWidgetDefinition(widgetDefinition) {
    if (
      this.widgetValidationEngine &&
      typeof this.widgetValidationEngine.validate === 'function'
    ) {
      const result = this.widgetValidationEngine.validate(widgetDefinition);

      if (result && result.valid === false) {
        throw new Error(
          `DashboardFactory: widget "${widgetDefinition.id}" validation failed.`
        );
      }
    }
  }

  validateDashboardDefinition(definition) {
    if (!definition.id || typeof definition.id !== 'string') {
      throw new Error('DashboardFactory: dashboard id is required.');
    }

    if (!definition.name || typeof definition.name !== 'string') {
      throw new Error('DashboardFactory: dashboard name is required.');
    }

    if (!Array.isArray(definition.widgets)) {
      throw new Error('DashboardFactory: dashboard widgets must be an array.');
    }

    const widgetIds = new Set();

    definition.widgets.forEach((widget) => {
      if (!widget.id || typeof widget.id !== 'string') {
        throw new Error('DashboardFactory: every widget requires a valid id.');
      }

      if (widgetIds.has(widget.id)) {
        throw new Error(
          `DashboardFactory: duplicated widget id "${widget.id}" in dashboard "${definition.id}".`
        );
      }

      widgetIds.add(widget.id);
    });
  }

  createDashboardLayout(definition, widgetInstances) {
    const layoutItems = widgetInstances.map((widgetInstance) => ({
      widgetId: widgetInstance.id,
      x: widgetInstance.layout.x,
      y: widgetInstance.layout.y,
      w: widgetInstance.layout.w,
      h: widgetInstance.layout.h,
      minW: widgetInstance.layout.minW,
      minH: widgetInstance.layout.minH,
      maxW: widgetInstance.layout.maxW,
      maxH: widgetInstance.layout.maxH,
      locked: widgetInstance.layout.locked,
      visible: widgetInstance.layout.visible
    }));

    return Object.freeze({
      dashboardId: definition.id,
      mode: definition.layout?.mode || 'grid',
      columns: definition.layout?.columns || 12,
      rowHeight: definition.layout?.rowHeight || 80,
      gap: definition.layout?.gap || 16,
      responsive: definition.layout?.responsive ?? true,
      breakpoints: definition.layout?.breakpoints || {
        desktop: 1200,
        tablet: 768,
        mobile: 480
      },
      items: layoutItems
    });
  }

  createInitialState(definition, widgetInstances) {
    return Object.freeze({
      dashboardId: definition.id,
      status: 'created',
      selectedWidgetId: null,
      activeFilters: {},
      widgetStates: widgetInstances.reduce((state, widget) => {
        state[widget.id] = {
          status: 'created',
          visible: widget.layout.visible,
          loading: false,
          error: null,
          dataVersion: null
        };

        return state;
      }, {}),
      version: definition.metadata.version,
      updatedAt: new Date().toISOString()
    });
  }

  createRuntimeBinding(definition, context = {}) {
    return Object.freeze({
      dashboardId: definition.id,
      mode: definition.runtime.mode,
      lazy: definition.runtime.lazy,
      cacheable: definition.runtime.cacheable,
      refreshStrategy: definition.runtime.refreshStrategy,
      contextKeys: definition.runtime.contextKeys,
      environment: context.environment || 'production',
      render: (target) => {
        if (!this.widgetRenderer || typeof this.widgetRenderer.render !== 'function') {
          throw new Error('DashboardFactory: WidgetRenderer.render is not available.');
        }

        return this.widgetRenderer.render(definition, target, context);
      }
    });
  }

  createPermissionBinding(definition, context = {}) {
    return Object.freeze({
      ...definition.permissions,
      canAccess: () => this.registry.canAccessDashboard(definition.id, context)
    });
  }

  createContextBinding(definition, context = {}) {
    const allowedContext = {};

    definition.runtime.contextKeys.forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(context, key)) {
        allowedContext[key] = context[key];
      }
    });

    return Object.freeze({
      dashboardId: definition.id,
      values: allowedContext,
      raw: context
    });
  }

  createDashboardAPI(definition, widgetInstances) {
    return Object.freeze({
      getId: () => definition.id,
      getMetadata: () => definition.metadata,
      getWidgets: () => widgetInstances,
      getWidget: (widgetId) =>
        widgetInstances.find((widget) => widget.id === widgetId) || null,
      getLayout: () => this.createDashboardLayout(definition, widgetInstances),
      getCapabilities: () => definition.capabilities,
      getPermissions: () => definition.permissions
    });
  }

  normalizeDefinition(definition, context = {}) {
    return {
      id: definition.id,
      name: definition.name,
      description: definition.description || '',
      category: definition.category || 'general',
      template: definition.template || null,
      route: definition.route || null,
      tags: Array.isArray(definition.tags) ? definition.tags : [],
      aliases: Array.isArray(definition.aliases) ? definition.aliases : [],
      metadata: {
        title: definition.metadata?.title || definition.name,
        description: definition.metadata?.description || definition.description || '',
        owner: definition.metadata?.owner || context.owner || null,
        domain: definition.metadata?.domain || context.domain || null,
        version: definition.metadata?.version || '1.0.0',
        status: definition.metadata?.status || 'active',
        createdAt: definition.metadata?.createdAt || new Date().toISOString(),
        updatedAt: definition.metadata?.updatedAt || new Date().toISOString(),
        ...definition.metadata
      },
      permissions: {
        public: definition.permissions?.public ?? false,
        roles: definition.permissions?.roles || [],
        scopes: definition.permissions?.scopes || [],
        policies: definition.permissions?.policies || [],
        ...definition.permissions
      },
      runtime: {
        mode: definition.runtime?.mode || 'interactive',
        lazy: definition.runtime?.lazy ?? true,
        cacheable: definition.runtime?.cacheable ?? true,
        refreshStrategy: definition.runtime?.refreshStrategy || 'manual',
        contextKeys: definition.runtime?.contextKeys || [],
        ...definition.runtime
      },
      capabilities: {
        widgets: definition.capabilities?.widgets ?? true,
        filters: definition.capabilities?.filters ?? true,
        navigation: definition.capabilities?.navigation ?? true,
        serialization: definition.capabilities?.serialization ?? true,
        versioning: definition.capabilities?.versioning ?? true,
        permissions: definition.capabilities?.permissions ?? true,
        runtime: definition.capabilities?.runtime ?? true,
        events: definition.capabilities?.events ?? true,
        ...definition.capabilities
      },
      layout: definition.layout || {},
      widgets: definition.widgets || [],
      context: definition.context || {},
      events: definition.events || {},
      api: definition.api || {}
    };
  }

  normalizeWidgetDefinition(widgetDefinition, dashboardDefinition, index, context = {}) {
    return {
      id: widgetDefinition.id,
      type: widgetDefinition.type,
      name: widgetDefinition.name || widgetDefinition.id,
      dashboardId: dashboardDefinition.id,
      order: index,
      props: widgetDefinition.props || {},
      data: widgetDefinition.data || null,
      bindings: widgetDefinition.bindings || {},
      metadata: {
        dashboardId: dashboardDefinition.id,
        createdBy: context.userId || null,
        ...widgetDefinition.metadata
      },
      runtime: {
        lazy: widgetDefinition.runtime?.lazy ?? dashboardDefinition.runtime.lazy,
        cacheable:
          widgetDefinition.runtime?.cacheable ?? dashboardDefinition.runtime.cacheable,
        refreshStrategy:
          widgetDefinition.runtime?.refreshStrategy ||
          dashboardDefinition.runtime.refreshStrategy,
        ...widgetDefinition.runtime
      },
      layout: {
        x: widgetDefinition.layout?.x ?? 0,
        y: widgetDefinition.layout?.y ?? index * 4,
        w: widgetDefinition.layout?.w ?? 4,
        h: widgetDefinition.layout?.h ?? 4,
        minW: widgetDefinition.layout?.minW ?? 2,
        minH: widgetDefinition.layout?.minH ?? 2,
        maxW: widgetDefinition.layout?.maxW ?? 12,
        maxH: widgetDefinition.layout?.maxH ?? 12,
        locked: widgetDefinition.layout?.locked ?? false,
        visible: widgetDefinition.layout?.visible ?? true,
        ...widgetDefinition.layout
      }
    };
  }

  assertValidDefinition(definition) {
    if (!definition || typeof definition !== 'object') {
      throw new Error('DashboardFactory: definition must be an object.');
    }

    if (!definition.id || typeof definition.id !== 'string') {
      throw new Error('DashboardFactory: definition requires a valid string id.');
    }

    if (!definition.name || typeof definition.name !== 'string') {
      throw new Error('DashboardFactory: definition requires a valid string name.');
    }
  }
}

const dashboardFactory = new DashboardFactory();

export { DashboardFactory };
export default dashboardFactory;