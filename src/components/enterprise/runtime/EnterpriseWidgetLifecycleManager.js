/**
 * Inteliora® Enterprise Widget Runtime
 * EnterpriseWidgetLifecycleManager
 *
 * Layer indipendente per la gestione del ciclo di vita dei widget.
 * Non modifica cockpit, Dashboard Engine, Business Logic o architettura.
 */

export const ENTERPRISE_WIDGET_LIFECYCLE_STATUS = {
  IDLE: "idle",
  MOUNTED: "mounted",
  UPDATED: "updated",
  REFRESHING: "refreshing",
  SUSPENDED: "suspended",
  RESUMED: "resumed",
  DISPOSED: "disposed",
  ERROR: "error",
};

class EnterpriseWidgetLifecycleManager {
  constructor() {
    this.widgets = new Map();
  }

  register(widgetId, config = {}) {
    if (!widgetId) return null;

    const existing = this.widgets.get(widgetId);

    if (existing) {
      return this.update(widgetId, config);
    }

    const widgetState = {
      widgetId,
      config,
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.IDLE,
      mountedAt: null,
      updatedAt: null,
      refreshedAt: null,
      suspendedAt: null,
      resumedAt: null,
      disposedAt: null,
      error: null,
    };

    this.widgets.set(widgetId, widgetState);
    return widgetState;
  }

  mount(widgetId, payload = {}) {
    return this.#setLifecycleState(widgetId, {
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.MOUNTED,
      mountedAt: Date.now(),
      payload,
    });
  }

  update(widgetId, config = {}) {
    const widget = this.widgets.get(widgetId);

    if (!widget) {
      return this.register(widgetId, config);
    }

    const nextState = {
      ...widget,
      config: {
        ...widget.config,
        ...config,
      },
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.UPDATED,
      updatedAt: Date.now(),
      error: null,
    };

    this.widgets.set(widgetId, nextState);
    return nextState;
  }

  refresh(widgetId, payload = {}) {
    return this.#setLifecycleState(widgetId, {
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.REFRESHING,
      refreshedAt: Date.now(),
      payload,
    });
  }

  suspend(widgetId, reason = null) {
    return this.#setLifecycleState(widgetId, {
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.SUSPENDED,
      suspendedAt: Date.now(),
      reason,
    });
  }

  resume(widgetId, payload = {}) {
    return this.#setLifecycleState(widgetId, {
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.RESUMED,
      resumedAt: Date.now(),
      payload,
    });
  }

  dispose(widgetId) {
    return this.#setLifecycleState(widgetId, {
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.DISPOSED,
      disposedAt: Date.now(),
    });
  }

  unregister(widgetId) {
    if (!widgetId) return false;
    return this.widgets.delete(widgetId);
  }

  get(widgetId) {
    return this.widgets.get(widgetId) || null;
  }

  getAll() {
    return Array.from(this.widgets.values());
  }

  has(widgetId) {
    return this.widgets.has(widgetId);
  }

  clear() {
    this.widgets.clear();
  }

  setError(widgetId, error) {
    return this.#setLifecycleState(widgetId, {
      status: ENTERPRISE_WIDGET_LIFECYCLE_STATUS.ERROR,
      error,
      updatedAt: Date.now(),
    });
  }

  #setLifecycleState(widgetId, patch = {}) {
    if (!widgetId) return null;

    const widget = this.widgets.get(widgetId) || this.register(widgetId);

    const nextState = {
      ...widget,
      ...patch,
      error: patch.error ?? null,
    };

    this.widgets.set(widgetId, nextState);
    return nextState;
  }
}

export const enterpriseWidgetLifecycleManager =
  new EnterpriseWidgetLifecycleManager();

export default enterpriseWidgetLifecycleManager;