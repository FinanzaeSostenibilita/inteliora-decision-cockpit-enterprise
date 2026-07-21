import WidgetRenderer from "../../widgets/core/WidgetRenderer.js";
import WidgetFactory from "../../widgets/core/WidgetFactory.js";
import WidgetLifecycleManager from "../../widgets/core/WidgetLifecycleManager.js";
import WidgetValidationEngine from "../../widgets/core/WidgetValidationEngine.js";
import WidgetCoreRegistry from "../../widgets/core/WidgetCoreRegistry.js";

class DashboardRenderer {
  constructor(options = {}) {
    this.widgetRenderer = options.widgetRenderer || WidgetRenderer;
    this.widgetFactory = options.widgetFactory || WidgetFactory;
    this.widgetLifecycleManager = options.widgetLifecycleManager || WidgetLifecycleManager;
    this.widgetValidationEngine = options.widgetValidationEngine || WidgetValidationEngine;
    this.widgetRegistry = options.widgetRegistry || WidgetCoreRegistry;

    this.mountedDashboards = new Map();
    this.renderQueue = [];
    this.renderingState = new Map();
    this.performanceMetrics = new Map();
    this.eventListeners = new Map();

    this.config = {
      virtualRendering: options.virtualRendering ?? true,
      lazyRendering: options.lazyRendering ?? true,
      responsiveRendering: options.responsiveRendering ?? true,
      incrementalRendering: options.incrementalRendering ?? true,
      batchSize: options.batchSize || 20,
      frameBudget: options.frameBudget || 16,
    };
  }

  mount(dashboard, container, context = {}) {
    this.#assertDashboard(dashboard);
    this.#assertContainer(container);

    const renderContext = this.#createRenderContext(dashboard, container, context);

    this.mountedDashboards.set(dashboard.id, {
      dashboard,
      container,
      context: renderContext,
      mountedAt: Date.now(),
      widgets: new Map(),
    });

    this.#setState(dashboard.id, "mounted");
    this.#emit("dashboard:mounted", { dashboard, container });

    return this.render(dashboard.id);
  }

  unmount(dashboardId) {
    const mounted = this.#getMountedDashboard(dashboardId);

    for (const widgetId of mounted.widgets.keys()) {
      this.widgetLifecycleManager.unmount?.(widgetId);
    }

    mounted.container.innerHTML = "";
    this.mountedDashboards.delete(dashboardId);
    this.renderingState.delete(dashboardId);
    this.performanceMetrics.delete(dashboardId);

    this.#emit("dashboard:unmounted", { dashboardId });

    return true;
  }

  render(dashboardId) {
    return this.fullRender(dashboardId);
  }

  fullRender(dashboardId) {
    const mounted = this.#getMountedDashboard(dashboardId);
    const start = performance.now();

    this.#setState(dashboardId, "rendering");
    this.#emit("dashboard:render:start", { dashboardId, mode: "full" });

    mounted.container.innerHTML = "";

    const fragment = document.createDocumentFragment();
    const dashboardElement = this.#createDashboardElement(mounted.dashboard, mounted.context);

    fragment.appendChild(dashboardElement);
    mounted.container.appendChild(fragment);

    const widgets = this.#resolveWidgets(mounted.dashboard);

    if (this.config.incrementalRendering) {
      this.#enqueueWidgets(dashboardId, widgets, dashboardElement, mounted.context);
      this.#processRenderQueue();
    } else {
      widgets.forEach((widget) => {
        this.#renderWidget(dashboardId, widget, dashboardElement, mounted.context);
      });
    }

    this.#recordMetrics(dashboardId, "fullRender", start);
    this.#setState(dashboardId, "rendered");
    this.#emit("dashboard:render:complete", { dashboardId, mode: "full" });

    return dashboardElement;
  }

  partialRender(dashboardId, widgetIds = []) {
    const mounted = this.#getMountedDashboard(dashboardId);
    const start = performance.now();

    this.#setState(dashboardId, "partial-rendering");
    this.#emit("dashboard:render:start", { dashboardId, mode: "partial", widgetIds });

    const dashboardElement = mounted.container.querySelector(`[data-dashboard-id="${dashboardId}"]`);
    const widgets = this.#resolveWidgets(mounted.dashboard).filter((widget) =>
      widgetIds.includes(widget.id)
    );

    widgets.forEach((widget) => {
      this.refreshWidget(dashboardId, widget.id, dashboardElement);
    });

    this.#recordMetrics(dashboardId, "partialRender", start);
    this.#setState(dashboardId, "rendered");
    this.#emit("dashboard:render:complete", { dashboardId, mode: "partial", widgetIds });

    return true;
  }

  refreshWidget(dashboardId, widgetId, dashboardElement = null) {
    const mounted = this.#getMountedDashboard(dashboardId);
    const widget = this.#resolveWidgets(mounted.dashboard).find((item) => item.id === widgetId);

    if (!widget) {
      throw new Error(`Widget not found in dashboard: ${widgetId}`);
    }

    const targetDashboardElement =
      dashboardElement || mounted.container.querySelector(`[data-dashboard-id="${dashboardId}"]`);

    const existingWidgetElement = targetDashboardElement.querySelector(
      `[data-widget-id="${widgetId}"]`
    );

    if (existingWidgetElement) {
      existingWidgetElement.remove();
    }

    return this.#renderWidget(dashboardId, widget, targetDashboardElement, mounted.context);
  }

  refreshDashboard(dashboardId) {
    return this.fullRender(dashboardId);
  }

  invalidate(dashboardId, widgetIds = null) {
    if (Array.isArray(widgetIds) && widgetIds.length > 0) {
      return this.partialRender(dashboardId, widgetIds);
    }

    return this.fullRender(dashboardId);
  }

  repaint(dashboardId) {
    const mounted = this.#getMountedDashboard(dashboardId);
    mounted.container.style.transform = "translateZ(0)";
    mounted.container.offsetHeight;
    mounted.container.style.transform = "";

    this.#emit("dashboard:repaint", { dashboardId });

    return true;
  }

  reflow(dashboardId) {
    const mounted = this.#getMountedDashboard(dashboardId);
    mounted.container.offsetHeight;

    this.#emit("dashboard:reflow", { dashboardId });

    return this.refreshDashboard(dashboardId);
  }

  getState(dashboardId) {
    return this.renderingState.get(dashboardId) || "idle";
  }

  getMetrics(dashboardId) {
    return this.performanceMetrics.get(dashboardId) || {};
  }

  on(eventName, callback) {
    if (typeof callback !== "function") {
      throw new Error("DashboardRenderer event callback must be a function.");
    }

    if (!this.eventListeners.has(eventName)) {
      this.eventListeners.set(eventName, new Set());
    }

    this.eventListeners.get(eventName).add(callback);

    return () => this.off(eventName, callback);
  }

  off(eventName, callback) {
    this.eventListeners.get(eventName)?.delete(callback);
  }

  #renderWidget(dashboardId, widgetConfig, dashboardElement, context) {
    const validation = this.widgetValidationEngine.validate?.(widgetConfig);

    if (validation && validation.valid === false) {
      throw new Error(`Invalid widget configuration: ${widgetConfig.id}`);
    }

    const widgetInstance = this.widgetFactory.create(widgetConfig);
    const widgetElement = this.widgetRenderer.render(widgetInstance, context);

    widgetElement.dataset.widgetId = widgetConfig.id;
    widgetElement.dataset.dashboardId = dashboardId;

    if (this.config.lazyRendering && this.#shouldLazyRender(widgetConfig)) {
      widgetElement.loading = "lazy";
    }

    dashboardElement.appendChild(widgetElement);

    const mounted = this.#getMountedDashboard(dashboardId);
    mounted.widgets.set(widgetConfig.id, {
      config: widgetConfig,
      instance: widgetInstance,
      element: widgetElement,
      renderedAt: Date.now(),
    });

    this.widgetLifecycleManager.mount?.(widgetInstance, widgetElement, context);

    this.#emit("widget:rendered", {
      dashboardId,
      widgetId: widgetConfig.id,
      widget: widgetInstance,
    });

    return widgetElement;
  }

  #enqueueWidgets(dashboardId, widgets, dashboardElement, context) {
    widgets.forEach((widget) => {
      this.renderQueue.push({
        dashboardId,
        widget,
        dashboardElement,
        context,
      });
    });
  }

  #processRenderQueue() {
    const start = performance.now();

    while (
      this.renderQueue.length > 0 &&
      performance.now() - start < this.config.frameBudget
    ) {
      const item = this.renderQueue.shift();
      this.#renderWidget(
        item.dashboardId,
        item.widget,
        item.dashboardElement,
        item.context
      );
    }

    if (this.renderQueue.length > 0) {
      requestAnimationFrame(() => this.#processRenderQueue());
    }
  }

  #createDashboardElement(dashboard, context) {
    const element = document.createElement("section");

    element.className = "inteliora-dashboard-render-root";
    element.dataset.dashboardId = dashboard.id;
    element.dataset.dashboardName = dashboard.name || "";
    element.dataset.renderMode = context.renderMode;

    if (this.config.responsiveRendering) {
      element.style.display = "grid";
      element.style.gridTemplateColumns =
        dashboard.layout?.gridTemplateColumns || "repeat(12, 1fr)";
      element.style.gap = dashboard.layout?.gap || "16px";
    }

    return element;
  }

  #createRenderContext(dashboard, container, context) {
    return {
      dashboardId: dashboard.id,
      container,
      viewport: {
        width: container.clientWidth,
        height: container.clientHeight,
      },
      renderMode: context.renderMode || "enterprise",
      responsive: this.config.responsiveRendering,
      virtual: this.config.virtualRendering,
      lazy: this.config.lazyRendering,
      metadata: context.metadata || {},
      createdAt: Date.now(),
    };
  }

  #resolveWidgets(dashboard) {
    if (!Array.isArray(dashboard.widgets)) {
      return [];
    }

    if (!this.config.virtualRendering) {
      return dashboard.widgets;
    }

    return dashboard.widgets.filter((widget) => widget.visible !== false);
  }

  #shouldLazyRender(widget) {
    return widget.lazy === true || widget.priority === "low";
  }

  #recordMetrics(dashboardId, operation, start) {
    const duration = performance.now() - start;
    const current = this.performanceMetrics.get(dashboardId) || {};

    this.performanceMetrics.set(dashboardId, {
      ...current,
      [operation]: {
        duration,
        timestamp: Date.now(),
      },
      lastOperation: operation,
      lastDuration: duration,
    });
  }

  #setState(dashboardId, state) {
    this.renderingState.set(dashboardId, state);
    this.#emit("dashboard:state", { dashboardId, state });
  }

  #emit(eventName, payload) {
    const listeners = this.eventListeners.get(eventName);

    if (!listeners) {
      return;
    }

    listeners.forEach((callback) => callback(payload));
  }

  #getMountedDashboard(dashboardId) {
    const mounted = this.mountedDashboards.get(dashboardId);

    if (!mounted) {
      throw new Error(`Dashboard is not mounted: ${dashboardId}`);
    }

    return mounted;
  }

  #assertDashboard(dashboard) {
    if (!dashboard || typeof dashboard !== "object") {
      throw new Error("DashboardRenderer requires a valid dashboard object.");
    }

    if (!dashboard.id) {
      throw new Error("DashboardRenderer requires dashboard.id.");
    }
  }

  #assertContainer(container) {
    if (!(container instanceof HTMLElement)) {
      throw new Error("DashboardRenderer requires a valid HTMLElement container.");
    }
  }
}

export default new DashboardRenderer();
export { DashboardRenderer };