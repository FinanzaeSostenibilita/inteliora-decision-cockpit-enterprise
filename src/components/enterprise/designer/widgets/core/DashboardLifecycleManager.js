import WidgetLifecycleManager from "../../widgets/core/WidgetLifecycleManager.js";

class DashboardLifecycleManager {
  constructor(options = {}) {
    this.widgetLifecycleManager =
      options.widgetLifecycleManager || WidgetLifecycleManager;

    this.instances = new Map();
    this.transitions = new Map();
    this.hooks = new Map();
    this.listeners = new Map();
    this.metrics = new Map();
    this.resources = new Map();
    this.observers = new Map();

    this.allowedTransitions = new Map([
      ["created", new Set(["initialized", "disposed"])],
      ["initialized", new Set(["mounted", "disposed"])],
      ["mounted", new Set(["active", "suspended", "unmounted", "disposed"])],
      ["active", new Set(["inactive", "suspended", "unmounted", "disposed"])],
      ["inactive", new Set(["active", "suspended", "unmounted", "disposed"])],
      ["suspended", new Set(["active", "inactive", "unmounted", "disposed"])],
      ["unmounted", new Set(["mounted", "disposed"])],
      ["disposed", new Set([])],
    ]);
  }

  create(dashboard, context = {}) {
    this.#assertDashboard(dashboard);

    if (this.instances.has(dashboard.id)) {
      throw new Error(`Dashboard lifecycle already exists: ${dashboard.id}`);
    }

    const instance = {
      dashboard,
      context,
      state: "created",
      createdAt: Date.now(),
      initializedAt: null,
      mountedAt: null,
      activatedAt: null,
      suspendedAt: null,
      disposedAt: null,
      errors: [],
      widgets: new Map(),
    };

    this.instances.set(dashboard.id, instance);
    this.metrics.set(dashboard.id, {});
    this.resources.set(dashboard.id, new Set());
    this.observers.set(dashboard.id, new Set());

    this.#emit("dashboard:lifecycle:created", { dashboardId: dashboard.id });

    return instance;
  }

  initialize(dashboardId, context = {}) {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    this.#transition(dashboardId, "initialized");

    instance.context = {
      ...instance.context,
      ...context,
    };

    instance.initializedAt = Date.now();

    this.#executeHooks(dashboardId, "initialize", instance);
    this.#recordMetric(dashboardId, "initialize", start);
    this.#emit("dashboard:lifecycle:initialized", { dashboardId });

    return instance;
  }

  mount(dashboardId, mountContext = {}) {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    this.#transition(dashboardId, "mounted");

    instance.mountContext = mountContext;
    instance.mountedAt = Date.now();

    this.#mountWidgets(instance);
    this.#executeHooks(dashboardId, "mount", instance);
    this.#recordMetric(dashboardId, "mount", start);
    this.#emit("dashboard:lifecycle:mounted", { dashboardId });

    return instance;
  }

  unmount(dashboardId) {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    this.#transition(dashboardId, "unmounted");

    this.#unmountWidgets(instance);
    this.#releaseObservers(dashboardId);

    instance.unmountedAt = Date.now();

    this.#executeHooks(dashboardId, "unmount", instance);
    this.#recordMetric(dashboardId, "unmount", start);
    this.#emit("dashboard:lifecycle:unmounted", { dashboardId });

    return instance;
  }

  activate(dashboardId) {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    this.#transition(dashboardId, "active");

    instance.activatedAt = Date.now();

    this.#executeHooks(dashboardId, "activate", instance);
    this.#recordMetric(dashboardId, "activate", start);
    this.#emit("dashboard:lifecycle:activated", { dashboardId });

    return instance;
  }

  deactivate(dashboardId) {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    this.#transition(dashboardId, "inactive");

    instance.deactivatedAt = Date.now();

    this.#executeHooks(dashboardId, "deactivate", instance);
    this.#recordMetric(dashboardId, "deactivate", start);
    this.#emit("dashboard:lifecycle:deactivated", { dashboardId });

    return instance;
  }

  suspend(dashboardId, reason = "manual") {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    this.#transition(dashboardId, "suspended");

    instance.suspendedAt = Date.now();
    instance.suspendReason = reason;

    this.#executeHooks(dashboardId, "suspend", instance);
    this.#recordMetric(dashboardId, "suspend", start);
    this.#emit("dashboard:lifecycle:suspended", { dashboardId, reason });

    return instance;
  }

  resume(dashboardId) {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    const targetState = instance.previousStateBeforeSuspend || "active";

    this.#transition(dashboardId, targetState);

    instance.resumedAt = Date.now();
    instance.suspendReason = null;

    this.#executeHooks(dashboardId, "resume", instance);
    this.#recordMetric(dashboardId, "resume", start);
    this.#emit("dashboard:lifecycle:resumed", { dashboardId });

    return instance;
  }

  dispose(dashboardId) {
    const instance = this.#getInstance(dashboardId);
    const start = performance.now();

    if (instance.state !== "disposed") {
      if (instance.state !== "unmounted" && instance.state !== "created") {
        this.#safeUnmount(dashboardId);
      }

      this.#transition(dashboardId, "disposed");
    }

    this.#releaseResources(dashboardId);
    this.#releaseObservers(dashboardId);
    this.#removeListeners(dashboardId);

    instance.disposedAt = Date.now();

    this.#executeHooks(dashboardId, "dispose", instance);
    this.#recordMetric(dashboardId, "dispose", start);
    this.#emit("dashboard:lifecycle:disposed", { dashboardId });

    this.instances.delete(dashboardId);
    this.transitions.delete(dashboardId);
    this.hooks.delete(dashboardId);
    this.resources.delete(dashboardId);
    this.observers.delete(dashboardId);

    return true;
  }

  registerWidget(dashboardId, widgetId, widgetInstance, widgetElement = null) {
    const instance = this.#getInstance(dashboardId);

    if (!widgetId) {
      throw new Error("registerWidget requires widgetId.");
    }

    instance.widgets.set(widgetId, {
      id: widgetId,
      instance: widgetInstance,
      element: widgetElement,
      registeredAt: Date.now(),
    });

    this.#emit("dashboard:lifecycle:widget:registered", {
      dashboardId,
      widgetId,
    });

    return true;
  }

  unregisterWidget(dashboardId, widgetId) {
    const instance = this.#getInstance(dashboardId);
    const widget = instance.widgets.get(widgetId);

    if (widget) {
      this.widgetLifecycleManager.unmount?.(widget.instance, widget.element);
      instance.widgets.delete(widgetId);
    }

    this.#emit("dashboard:lifecycle:widget:unregistered", {
      dashboardId,
      widgetId,
    });

    return true;
  }

  allocateResource(dashboardId, resource) {
    this.#getInstance(dashboardId);

    if (!resource) {
      throw new Error("allocateResource requires a resource.");
    }

    this.resources.get(dashboardId).add(resource);

    return () => this.releaseResource(dashboardId, resource);
  }

  releaseResource(dashboardId, resource) {
    const resources = this.resources.get(dashboardId);

    if (!resources) {
      return false;
    }

    if (typeof resource?.dispose === "function") {
      resource.dispose();
    } else if (typeof resource?.destroy === "function") {
      resource.destroy();
    } else if (typeof resource?.disconnect === "function") {
      resource.disconnect();
    }

    resources.delete(resource);

    return true;
  }

  registerObserver(dashboardId, observer) {
    this.#getInstance(dashboardId);

    if (!observer || typeof observer.disconnect !== "function") {
      throw new Error("registerObserver requires an observer with disconnect().");
    }

    this.observers.get(dashboardId).add(observer);

    return () => this.unregisterObserver(dashboardId, observer);
  }

  unregisterObserver(dashboardId, observer) {
    const observers = this.observers.get(dashboardId);

    if (!observers) {
      return false;
    }

    observer.disconnect();
    observers.delete(observer);

    return true;
  }

  addHook(dashboardId, lifecycleName, callback) {
    this.#getInstance(dashboardId);

    if (typeof callback !== "function") {
      throw new Error("Lifecycle hook callback must be a function.");
    }

    const key = `${dashboardId}:${lifecycleName}`;

    if (!this.hooks.has(key)) {
      this.hooks.set(key, new Set());
    }

    this.hooks.get(key).add(callback);

    return () => this.removeHook(dashboardId, lifecycleName, callback);
  }

  removeHook(dashboardId, lifecycleName, callback) {
    const key = `${dashboardId}:${lifecycleName}`;
    this.hooks.get(key)?.delete(callback);
  }

  on(eventName, callback) {
    if (typeof callback !== "function") {
      throw new Error("DashboardLifecycleManager listener must be a function.");
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    return () => this.off(eventName, callback);
  }

  off(eventName, callback) {
    this.listeners.get(eventName)?.delete(callback);
  }

  getState(dashboardId) {
    return this.#getInstance(dashboardId).state;
  }

  getInstance(dashboardId) {
    return this.#getInstance(dashboardId);
  }

  getMetrics(dashboardId) {
    return this.metrics.get(dashboardId) || {};
  }

  has(dashboardId) {
    return this.instances.has(dashboardId);
  }

  recover(dashboardId, strategy = "resume") {
    const instance = this.#getInstance(dashboardId);

    instance.errors.push({
      strategy,
      recoveredAt: Date.now(),
    });

    if (strategy === "resume" && instance.state === "suspended") {
      return this.resume(dashboardId);
    }

    if (strategy === "remount") {
      if (instance.state !== "unmounted") {
        this.#safeUnmount(dashboardId);
      }

      return this.mount(dashboardId, instance.mountContext || {});
    }

    if (strategy === "reinitialize") {
      if (instance.state !== "unmounted") {
        this.#safeUnmount(dashboardId);
      }

      this.#transition(dashboardId, "initialized");
      return this.initialize(dashboardId, instance.context);
    }

    return instance;
  }

  #mountWidgets(instance) {
    for (const widget of instance.widgets.values()) {
      this.widgetLifecycleManager.mount?.(
        widget.instance,
        widget.element,
        instance.context
      );
    }
  }

  #unmountWidgets(instance) {
    for (const widget of instance.widgets.values()) {
      this.widgetLifecycleManager.unmount?.(widget.instance, widget.element);
    }
  }

  #safeUnmount(dashboardId) {
    try {
      this.unmount(dashboardId);
    } catch (error) {
      const instance = this.#getInstance(dashboardId);
      instance.errors.push({
        phase: "safeUnmount",
        message: error.message,
        timestamp: Date.now(),
      });
    }
  }

  #transition(dashboardId, nextState) {
    const instance = this.#getInstance(dashboardId);
    const currentState = instance.state;

    const allowed = this.allowedTransitions.get(currentState);

    if (!allowed?.has(nextState)) {
      throw new Error(
        `Invalid dashboard lifecycle transition: ${currentState} -> ${nextState}`
      );
    }

    if (currentState !== "suspended" && nextState === "suspended") {
      instance.previousStateBeforeSuspend = currentState;
    }

    instance.previousState = currentState;
    instance.state = nextState;

    if (!this.transitions.has(dashboardId)) {
      this.transitions.set(dashboardId, []);
    }

    this.transitions.get(dashboardId).push({
      from: currentState,
      to: nextState,
      timestamp: Date.now(),
    });

    this.#emit("dashboard:lifecycle:transition", {
      dashboardId,
      from: currentState,
      to: nextState,
    });
  }

  #executeHooks(dashboardId, lifecycleName, instance) {
    const key = `${dashboardId}:${lifecycleName}`;
    const hooks = this.hooks.get(key);

    if (!hooks) {
      return;
    }

    hooks.forEach((callback) => {
      try {
        callback(instance);
      } catch (error) {
        instance.errors.push({
          phase: lifecycleName,
          message: error.message,
          timestamp: Date.now(),
        });

        this.#emit("dashboard:lifecycle:error", {
          dashboardId,
          lifecycleName,
          error,
        });
      }
    });
  }

  #recordMetric(dashboardId, operation, start) {
    const current = this.metrics.get(dashboardId) || {};
    const duration = performance.now() - start;

    this.metrics.set(dashboardId, {
      ...current,
      [operation]: {
        duration,
        timestamp: Date.now(),
      },
      lastOperation: operation,
      lastDuration: duration,
    });
  }

  #releaseResources(dashboardId) {
    const resources = this.resources.get(dashboardId);

    if (!resources) {
      return;
    }

    resources.forEach((resource) => {
      this.releaseResource(dashboardId, resource);
    });

    resources.clear();
  }

  #releaseObservers(dashboardId) {
    const observers = this.observers.get(dashboardId);

    if (!observers) {
      return;
    }

    observers.forEach((observer) => observer.disconnect());
    observers.clear();
  }

  #removeListeners(dashboardId) {
    for (const [eventName, callbacks] of this.listeners.entries()) {
      callbacks.forEach((callback) => {
        if (callback.dashboardId === dashboardId) {
          callbacks.delete(callback);
        }
      });

      if (callbacks.size === 0) {
        this.listeners.delete(eventName);
      }
    }
  }

  #emit(eventName, payload) {
    const callbacks = this.listeners.get(eventName);

    if (!callbacks) {
      return;
    }

    callbacks.forEach((callback) => callback(payload));
  }

  #getInstance(dashboardId) {
    const instance = this.instances.get(dashboardId);

    if (!instance) {
      throw new Error(`Dashboard lifecycle instance not found: ${dashboardId}`);
    }

    return instance;
  }

  #assertDashboard(dashboard) {
    if (!dashboard || typeof dashboard !== "object") {
      throw new Error("DashboardLifecycleManager requires a dashboard object.");
    }

    if (!dashboard.id) {
      throw new Error("DashboardLifecycleManager requires dashboard.id.");
    }
  }
}

export default new DashboardLifecycleManager();
export { DashboardLifecycleManager };