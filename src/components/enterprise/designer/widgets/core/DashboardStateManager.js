/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * DashboardStateManager
 *
 * Enterprise-grade state manager for dashboard runtime, editor state,
 * widget state, transactions, snapshots and subscriptions.
 */

export class DashboardStateSnapshot {
  constructor(state, metadata = {}) {
    this.id = metadata.id || DashboardStateSnapshot.createId();
    this.createdAt = new Date().toISOString();
    this.metadata = metadata;
    this.state = DashboardStateManager.clone(state);
  }

  static createId() {
    return `snapshot_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  toJSON() {
    return {
      id: this.id,
      createdAt: this.createdAt,
      metadata: this.metadata,
      state: DashboardStateManager.clone(this.state)
    };
  }
}

export default class DashboardStateManager {
  constructor(options = {}) {
    this.dashboardLifecycleManager = options.dashboardLifecycleManager || null;
    this.persistenceEngine = options.persistenceEngine || null;

    this.state = this.createInitialState(options.initialState);

    this.listeners = new Map();
    this.globalListeners = new Set();

    this.snapshots = [];
    this.maxSnapshots = Number.isInteger(options.maxSnapshots)
      ? options.maxSnapshots
      : 100;

    this.transaction = null;

    this.history = {
      past: [],
      future: [],
      limit: Number.isInteger(options.historyLimit) ? options.historyLimit : 100
    };
  }

  createInitialState(initialState = {}) {
    return {
      dashboard: null,
      widgets: {},
      layout: {},
      selection: {
        dashboardId: null,
        widgetIds: [],
        primaryWidgetId: null
      },
      focus: {
        widgetId: null,
        region: null
      },
      hover: {
        widgetId: null,
        region: null
      },
      interaction: {
        dragging: null,
        resizing: null,
        editing: null
      },
      runtime: {
        status: 'idle',
        mounted: false,
        rendering: false,
        lastRenderedAt: null,
        errors: [],
        warnings: []
      },
      dirty: false,
      locked: false,
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1
      },
      ...DashboardStateManager.clone(initialState)
    };
  }

  static clone(value) {
    if (value === undefined) return undefined;

    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  getState() {
    return DashboardStateManager.clone(this.state);
  }

  getRawState() {
    return this.state;
  }

  setState(partialState, options = {}) {
    if (!partialState || typeof partialState !== 'object') {
      throw new Error('DashboardStateManager: partialState must be an object.');
    }

    const previousState = this.getState();

    this.state = {
      ...this.state,
      ...DashboardStateManager.clone(partialState),
      metadata: {
        ...this.state.metadata,
        ...(partialState.metadata || {}),
        updatedAt: new Date().toISOString(),
        version: this.state.metadata.version + 1
      }
    };

    if (options.dirty !== false) {
      this.state.dirty = true;
    }

    this.commitStateChange(previousState, this.getState(), options);

    return this.getState();
  }

  replaceState(nextState, options = {}) {
    if (!nextState || typeof nextState !== 'object') {
      throw new Error('DashboardStateManager: nextState must be an object.');
    }

    const previousState = this.getState();

    this.state = DashboardStateManager.clone(nextState);
    this.state.metadata = {
      ...(this.state.metadata || {}),
      updatedAt: new Date().toISOString(),
      version: (previousState.metadata?.version || 0) + 1
    };

    if (options.dirty !== false) {
      this.state.dirty = true;
    }

    this.commitStateChange(previousState, this.getState(), options);

    return this.getState();
  }

  commitStateChange(previousState, nextState, options = {}) {
    if (!options.skipHistory && !this.transaction) {
      this.pushHistory(previousState);
    }

    if (this.transaction) {
      this.transaction.changes.push({
        previousState,
        nextState,
        timestamp: new Date().toISOString()
      });
    }

    this.emit('state:changed', {
      previousState,
      nextState,
      source: options.source || 'state-manager'
    });

    if (options.persist === true) {
      this.persist();
    }
  }

  setDashboard(dashboard, options = {}) {
    return this.setState(
      {
        dashboard: DashboardStateManager.clone(dashboard),
        selection: {
          ...this.state.selection,
          dashboardId: dashboard?.id || null
        }
      },
      {
        ...options,
        source: options.source || 'dashboard:set'
      }
    );
  }

  getDashboard() {
    return DashboardStateManager.clone(this.state.dashboard);
  }

  setWidgetState(widgetId, widgetState, options = {}) {
    this.assertWidgetId(widgetId);

    const previousState = this.getState();

    this.state.widgets[widgetId] = {
      ...(this.state.widgets[widgetId] || {}),
      ...DashboardStateManager.clone(widgetState),
      updatedAt: new Date().toISOString()
    };

    this.state.dirty = options.dirty !== false;
    this.touch();

    this.commitStateChange(previousState, this.getState(), {
      ...options,
      source: options.source || 'widget:set-state'
    });

    this.emit(`widget:${widgetId}:changed`, {
      widgetId,
      state: this.getWidgetState(widgetId)
    });

    return this.getWidgetState(widgetId);
  }

  getWidgetState(widgetId) {
    this.assertWidgetId(widgetId);
    return DashboardStateManager.clone(this.state.widgets[widgetId] || null);
  }

  removeWidgetState(widgetId, options = {}) {
    this.assertWidgetId(widgetId);

    const previousState = this.getState();

    delete this.state.widgets[widgetId];

    this.state.selection.widgetIds = this.state.selection.widgetIds.filter(id => id !== widgetId);

    if (this.state.selection.primaryWidgetId === widgetId) {
      this.state.selection.primaryWidgetId = this.state.selection.widgetIds[0] || null;
    }

    if (this.state.focus.widgetId === widgetId) {
      this.state.focus = { widgetId: null, region: null };
    }

    if (this.state.hover.widgetId === widgetId) {
      this.state.hover = { widgetId: null, region: null };
    }

    this.state.dirty = options.dirty !== false;
    this.touch();

    this.commitStateChange(previousState, this.getState(), {
      ...options,
      source: options.source || 'widget:remove-state'
    });

    return this.getState();
  }

  setLayoutState(layoutState, options = {}) {
    return this.setState(
      {
        layout: {
          ...this.state.layout,
          ...DashboardStateManager.clone(layoutState)
        }
      },
      {
        ...options,
        source: options.source || 'layout:set-state'
      }
    );
  }

  getLayoutState() {
    return DashboardStateManager.clone(this.state.layout);
  }

  selectWidgets(widgetIds, options = {}) {
    const ids = Array.isArray(widgetIds) ? widgetIds : [widgetIds];
    const normalizedIds = ids.filter(Boolean);

    return this.setState(
      {
        selection: {
          ...this.state.selection,
          widgetIds: normalizedIds,
          primaryWidgetId: normalizedIds[0] || null
        }
      },
      {
        ...options,
        dirty: false,
        source: options.source || 'selection:set'
      }
    );
  }

  clearSelection(options = {}) {
    return this.selectWidgets([], {
      ...options,
      source: options.source || 'selection:clear'
    });
  }

  setFocus(widgetId, region = null, options = {}) {
    return this.setState(
      {
        focus: {
          widgetId: widgetId || null,
          region
        }
      },
      {
        ...options,
        dirty: false,
        source: options.source || 'focus:set'
      }
    );
  }

  setHover(widgetId, region = null, options = {}) {
    return this.setState(
      {
        hover: {
          widgetId: widgetId || null,
          region
        }
      },
      {
        ...options,
        dirty: false,
        source: options.source || 'hover:set'
      }
    );
  }

  startDrag(payload, options = {}) {
    return this.setInteraction('dragging', payload, {
      ...options,
      source: options.source || 'interaction:drag:start'
    });
  }

  endDrag(options = {}) {
    return this.setInteraction('dragging', null, {
      ...options,
      source: options.source || 'interaction:drag:end'
    });
  }

  startResize(payload, options = {}) {
    return this.setInteraction('resizing', payload, {
      ...options,
      source: options.source || 'interaction:resize:start'
    });
  }

  endResize(options = {}) {
    return this.setInteraction('resizing', null, {
      ...options,
      source: options.source || 'interaction:resize:end'
    });
  }

  startEditing(payload, options = {}) {
    return this.setInteraction('editing', payload, {
      ...options,
      source: options.source || 'interaction:editing:start'
    });
  }

  endEditing(options = {}) {
    return this.setInteraction('editing', null, {
      ...options,
      source: options.source || 'interaction:editing:end'
    });
  }

  setInteraction(key, value, options = {}) {
    return this.setState(
      {
        interaction: {
          ...this.state.interaction,
          [key]: DashboardStateManager.clone(value)
        }
      },
      {
        ...options,
        dirty: false
      }
    );
  }

  setRuntimeState(runtimeState, options = {}) {
    return this.setState(
      {
        runtime: {
          ...this.state.runtime,
          ...DashboardStateManager.clone(runtimeState)
        }
      },
      {
        ...options,
        dirty: false,
        source: options.source || 'runtime:set-state'
      }
    );
  }

  addRuntimeError(error, options = {}) {
    const normalizedError = {
      message: error?.message || String(error),
      code: error?.code || 'RUNTIME_ERROR',
      timestamp: new Date().toISOString(),
      context: error?.context || {}
    };

    return this.setRuntimeState(
      {
        errors: [...this.state.runtime.errors, normalizedError],
        status: 'error'
      },
      options
    );
  }

  addRuntimeWarning(warning, options = {}) {
    const normalizedWarning = {
      message: warning?.message || String(warning),
      code: warning?.code || 'RUNTIME_WARNING',
      timestamp: new Date().toISOString(),
      context: warning?.context || {}
    };

    return this.setRuntimeState(
      {
        warnings: [...this.state.runtime.warnings, normalizedWarning]
      },
      options
    );
  }

  clearRuntimeMessages(options = {}) {
    return this.setRuntimeState(
      {
        errors: [],
        warnings: []
      },
      options
    );
  }

  markDirty(options = {}) {
    return this.setState(
      { dirty: true },
      {
        ...options,
        dirty: false,
        source: options.source || 'dirty:mark'
      }
    );
  }

  markClean(options = {}) {
    return this.setState(
      { dirty: false },
      {
        ...options,
        dirty: false,
        skipHistory: true,
        source: options.source || 'dirty:clean'
      }
    );
  }

  lock(options = {}) {
    return this.setState(
      { locked: true },
      {
        ...options,
        dirty: false,
        source: options.source || 'state:lock'
      }
    );
  }

  unlock(options = {}) {
    return this.setState(
      { locked: false },
      {
        ...options,
        dirty: false,
        source: options.source || 'state:unlock'
      }
    );
  }

  createSnapshot(metadata = {}) {
    const snapshot = new DashboardStateSnapshot(this.state, metadata);

    this.snapshots.push(snapshot);

    if (this.snapshots.length > this.maxSnapshots) {
      this.snapshots.shift();
    }

    this.emit('snapshot:created', snapshot.toJSON());

    return snapshot.toJSON();
  }

  getSnapshots() {
    return this.snapshots.map(snapshot => snapshot.toJSON());
  }

  restoreSnapshot(snapshotId, options = {}) {
    const snapshot = this.snapshots.find(item => item.id === snapshotId);

    if (!snapshot) {
      throw new Error(`DashboardStateManager: snapshot "${snapshotId}" not found.`);
    }

    return this.replaceState(snapshot.state, {
      ...options,
      source: options.source || 'snapshot:restore'
    });
  }

  clearSnapshots() {
    this.snapshots = [];
    this.emit('snapshots:cleared', {});
    return this;
  }

  beginTransaction(name = 'transaction', metadata = {}) {
    if (this.transaction) {
      throw new Error('DashboardStateManager: transaction already active.');
    }

    this.transaction = {
      id: `transaction_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      name,
      metadata,
      startedAt: new Date().toISOString(),
      initialState: this.getState(),
      changes: []
    };

    this.emit('transaction:begin', DashboardStateManager.clone(this.transaction));

    return this.transaction.id;
  }

  commitTransaction(options = {}) {
    if (!this.transaction) {
      throw new Error('DashboardStateManager: no active transaction to commit.');
    }

    const transaction = this.transaction;
    this.transaction = null;

    this.pushHistory(transaction.initialState);

    this.emit('transaction:commit', {
      ...DashboardStateManager.clone(transaction),
      committedAt: new Date().toISOString()
    });

    if (options.persist === true) {
      this.persist();
    }

    return this.getState();
  }

  rollbackTransaction() {
    if (!this.transaction) {
      throw new Error('DashboardStateManager: no active transaction to rollback.');
    }

    const transaction = this.transaction;
    this.transaction = null;

    this.replaceState(transaction.initialState, {
      skipHistory: true,
      dirty: true,
      source: 'transaction:rollback'
    });

    this.emit('transaction:rollback', {
      id: transaction.id,
      name: transaction.name
    });

    return this.getState();
  }

  pushHistory(previousState) {
    this.history.past.push(DashboardStateManager.clone(previousState));

    if (this.history.past.length > this.history.limit) {
      this.history.past.shift();
    }

    this.history.future = [];
  }

  undo(options = {}) {
    if (!this.canUndo()) return this.getState();

    const currentState = this.getState();
    const previousState = this.history.past.pop();

    this.history.future.push(currentState);

    return this.replaceState(previousState, {
      ...options,
      skipHistory: true,
      source: options.source || 'history:undo'
    });
  }

  redo(options = {}) {
    if (!this.canRedo()) return this.getState();

    const currentState = this.getState();
    const nextState = this.history.future.pop();

    this.history.past.push(currentState);

    return this.replaceState(nextState, {
      ...options,
      skipHistory: true,
      source: options.source || 'history:redo'
    });
  }

  canUndo() {
    return this.history.past.length > 0;
  }

  canRedo() {
    return this.history.future.length > 0;
  }

  clearHistory() {
    this.history.past = [];
    this.history.future = [];
    this.emit('history:cleared', {});
    return this;
  }

  subscribe(eventName, listener) {
    if (typeof eventName !== 'string') {
      throw new Error('DashboardStateManager: eventName must be a string.');
    }

    if (typeof listener !== 'function') {
      throw new Error('DashboardStateManager: listener must be a function.');
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(listener);

    return () => this.unsubscribe(eventName, listener);
  }

  subscribeAll(listener) {
    if (typeof listener !== 'function') {
      throw new Error('DashboardStateManager: listener must be a function.');
    }

    this.globalListeners.add(listener);

    return () => {
      this.globalListeners.delete(listener);
    };
  }

  unsubscribe(eventName, listener) {
    const listeners = this.listeners.get(eventName);

    if (!listeners) return this;

    listeners.delete(listener);

    if (listeners.size === 0) {
      this.listeners.delete(eventName);
    }

    return this;
  }

  emit(eventName, payload = {}) {
    const event = {
      type: eventName,
      payload: DashboardStateManager.clone(payload),
      timestamp: new Date().toISOString()
    };

    const scopedListeners = this.listeners.get(eventName);

    if (scopedListeners) {
      scopedListeners.forEach(listener => listener(event));
    }

    this.globalListeners.forEach(listener => listener(event));

    return event;
  }

  persist() {
    if (!this.persistenceEngine?.save) {
      return null;
    }

    const payload = this.getState();

    const result = this.persistenceEngine.save(payload);

    this.emit('state:persisted', {
      dashboardId: payload.dashboard?.id || null
    });

    return result;
  }

  syncLifecycle(eventName, payload = {}) {
    if (!this.dashboardLifecycleManager?.emit) {
      return null;
    }

    return this.dashboardLifecycleManager.emit(eventName, payload);
  }

  touch() {
    this.state.metadata.updatedAt = new Date().toISOString();
    this.state.metadata.version += 1;
  }

  reset(options = {}) {
    return this.replaceState(this.createInitialState(), {
      ...options,
      source: options.source || 'state:reset'
    });
  }

  assertWidgetId(widgetId) {
    if (!widgetId || typeof widgetId !== 'string') {
      throw new Error('DashboardStateManager: widgetId must be a non-empty string.');
    }
  }
}