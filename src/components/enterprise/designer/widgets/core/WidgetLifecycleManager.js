import WidgetFactory from './WidgetFactory';

const now = () => new Date().toISOString();

const ensureWidget = (widget, action) => {
  if (!widget || !widget.id || !widget.type) {
    throw new Error(`WidgetLifecycleManager: invalid widget instance during "${action}".`);
  }
};

const mergeObject = (base = {}, update = {}) => ({
  ...(base || {}),
  ...(update || {}),
});

class WidgetLifecycleManager {
  constructor(factory = WidgetFactory) {
    this.factory = factory;
    this.instances = new Map();
  }

  create(type, options = {}) {
    const widget = this.factory.createWidget(type, {
      ...options,
      enterprise: {
        ...(options.enterprise || {}),
        createdAt: now(),
        updatedAt: null,
      },
    });

    this.instances.set(widget.id, widget);

    return widget;
  }

  register(widget) {
    ensureWidget(widget, 'register');

    this.instances.set(widget.id, widget);

    return widget;
  }

  get(widgetId) {
    return this.instances.get(widgetId) || null;
  }

  has(widgetId) {
    return this.instances.has(widgetId);
  }

  list() {
    return Array.from(this.instances.values());
  }

  update(widgetId, updates = {}) {
    const current = this.get(widgetId);

    if (!current) {
      throw new Error(`WidgetLifecycleManager: widget "${widgetId}" not found.`);
    }

    const updated = {
      ...current,
      ...updates,
      configuration: mergeObject(current.configuration, updates.configuration),
      state: mergeObject(current.state, updates.state),
      bindings: mergeObject(current.bindings, updates.bindings),
      permissions: mergeObject(current.permissions, updates.permissions),
      runtimeContext: mergeObject(current.runtimeContext, updates.runtimeContext),
      dataContext: mergeObject(current.dataContext, updates.dataContext),
      enterprise: {
        ...mergeObject(current.enterprise, updates.enterprise),
        updatedAt: now(),
      },
    };

    this.instances.set(widgetId, updated);

    return updated;
  }

  mount(widgetId, context = {}) {
    return this.update(widgetId, {
      state: {
        mounted: true,
        visible: true,
        loading: false,
        error: null,
      },
      runtimeContext: context,
      enterprise: {
        mountedAt: now(),
      },
    });
  }

  unmount(widgetId) {
    return this.update(widgetId, {
      state: {
        mounted: false,
      },
      enterprise: {
        unmountedAt: now(),
      },
    });
  }

  activate(widgetId) {
    return this.update(widgetId, {
      state: {
        active: true,
        selected: true,
      },
    });
  }

  deactivate(widgetId) {
    return this.update(widgetId, {
      state: {
        active: false,
        selected: false,
      },
    });
  }

  show(widgetId) {
    return this.update(widgetId, {
      state: {
        visible: true,
      },
    });
  }

  hide(widgetId) {
    return this.update(widgetId, {
      state: {
        visible: false,
      },
    });
  }

  lock(widgetId) {
    return this.update(widgetId, {
      state: {
        locked: true,
      },
    });
  }

  unlock(widgetId) {
    return this.update(widgetId, {
      state: {
        locked: false,
      },
    });
  }

  setLoading(widgetId, loading = true) {
    return this.update(widgetId, {
      state: {
        loading,
      },
    });
  }

  setError(widgetId, error) {
    return this.update(widgetId, {
      state: {
        loading: false,
        error,
      },
    });
  }

  clearError(widgetId) {
    return this.update(widgetId, {
      state: {
        error: null,
      },
    });
  }

  bindData(widgetId, dataContext = {}) {
    return this.update(widgetId, {
      dataContext,
      enterprise: {
        dataBoundAt: now(),
      },
    });
  }

  updateConfiguration(widgetId, configuration = {}) {
    return this.update(widgetId, {
      configuration,
    });
  }

  updateBindings(widgetId, bindings = {}) {
    return this.update(widgetId, {
      bindings,
    });
  }

  updatePermissions(widgetId, permissions = {}) {
    return this.update(widgetId, {
      permissions,
    });
  }

  clone(widgetId, overrides = {}) {
    const widget = this.get(widgetId);

    if (!widget) {
      throw new Error(`WidgetLifecycleManager: widget "${widgetId}" not found.`);
    }

    const cloned = this.factory.cloneWidget(widget, {
      ...overrides,
      enterprise: {
        ...(widget.enterprise || {}),
        ...(overrides.enterprise || {}),
        clonedFrom: widget.id,
        createdAt: now(),
        updatedAt: null,
      },
    });

    this.instances.set(cloned.id, cloned);

    return cloned;
  }

  destroy(widgetId) {
    const widget = this.get(widgetId);

    if (!widget) {
      return false;
    }

    this.instances.delete(widgetId);

    return true;
  }

  clear() {
    this.instances.clear();

    return true;
  }
}

const widgetLifecycleManager = new WidgetLifecycleManager();

export { WidgetLifecycleManager };
export default widgetLifecycleManager;