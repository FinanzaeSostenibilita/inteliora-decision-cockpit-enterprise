/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.4 — EnterpriseWorkspaceInteractionManager
 *
 * Independent Enterprise Interaction Framework.
 * No Dashboard Engine, Cockpit, Business Logic or Architecture changes.
 */

export class EnterpriseWorkspaceInteractionManager {
  constructor(options = {}) {
    this.widgets = new Map();

    this.state = {
      editMode: false,
      activeWidgetId: null,
      focusedWidgetId: null,
      selectedWidgetIds: new Set(),
      selectionBox: null,
      lastInteraction: null,
      keyboardNavigationEnabled: true,
      multiSelectionEnabled: true,
    };

    this.listeners = new Set();

    this.options = {
      allowMultiSelection: true,
      allowKeyboardNavigation: true,
      allowSelectionBox: true,
      ...options,
    };
  }

  registerWidget(widgetId, metadata = {}) {
    if (!widgetId) return;

    this.widgets.set(widgetId, {
      id: widgetId,
      metadata,
      registeredAt: Date.now(),
    });

    this.emitChange();
  }

  unregisterWidget(widgetId) {
    if (!widgetId) return;

    this.widgets.delete(widgetId);
    this.state.selectedWidgetIds.delete(widgetId);

    if (this.state.activeWidgetId === widgetId) {
      this.state.activeWidgetId = null;
    }

    if (this.state.focusedWidgetId === widgetId) {
      this.state.focusedWidgetId = null;
    }

    this.emitChange();
  }

  setEditMode(enabled) {
    this.state.editMode = Boolean(enabled);
    this.state.lastInteraction = "edit-mode";

    this.emitChange();
  }

  toggleEditMode() {
    this.setEditMode(!this.state.editMode);
  }

  setActiveWidget(widgetId) {
    if (widgetId && !this.widgets.has(widgetId)) return;

    this.state.activeWidgetId = widgetId || null;
    this.state.focusedWidgetId = widgetId || null;
    this.state.lastInteraction = "active-widget";

    this.emitChange();
  }

  focusWidget(widgetId) {
    if (widgetId && !this.widgets.has(widgetId)) return;

    this.state.focusedWidgetId = widgetId || null;
    this.state.lastInteraction = "focus-widget";

    this.emitChange();
  }

  selectWidget(widgetId, options = {}) {
    if (!widgetId || !this.widgets.has(widgetId)) return;

    const additive =
      Boolean(options.additive) &&
      this.options.allowMultiSelection &&
      this.state.multiSelectionEnabled;

    if (!additive) {
      this.state.selectedWidgetIds.clear();
    }

    this.state.selectedWidgetIds.add(widgetId);
    this.state.activeWidgetId = widgetId;
    this.state.focusedWidgetId = widgetId;
    this.state.lastInteraction = "select-widget";

    this.emitChange();
  }

  deselectWidget(widgetId) {
    if (!widgetId) return;

    this.state.selectedWidgetIds.delete(widgetId);

    if (this.state.activeWidgetId === widgetId) {
      this.state.activeWidgetId = null;
    }

    this.state.lastInteraction = "deselect-widget";

    this.emitChange();
  }

  clearSelection() {
    this.state.selectedWidgetIds.clear();
    this.state.activeWidgetId = null;
    this.state.lastInteraction = "clear-selection";

    this.emitChange();
  }

  selectAll() {
    if (!this.options.allowMultiSelection) return;

    this.state.selectedWidgetIds = new Set(this.widgets.keys());
    this.state.lastInteraction = "select-all";

    this.emitChange();
  }

  setSelectionBox(box) {
    if (!this.options.allowSelectionBox) return;

    this.state.selectionBox = box
      ? {
          x: box.x || 0,
          y: box.y || 0,
          width: box.width || 0,
          height: box.height || 0,
        }
      : null;

    this.state.lastInteraction = "selection-box";

    this.emitChange();
  }

  clearSelectionBox() {
    this.state.selectionBox = null;
    this.emitChange();
  }

  moveFocus(direction) {
    if (!this.options.allowKeyboardNavigation) return;

    const widgetIds = Array.from(this.widgets.keys());
    if (!widgetIds.length) return;

    const currentIndex = widgetIds.indexOf(this.state.focusedWidgetId);

    let nextIndex = 0;

    if (currentIndex >= 0) {
      if (direction === "next" || direction === "right" || direction === "down") {
        nextIndex = (currentIndex + 1) % widgetIds.length;
      }

      if (direction === "previous" || direction === "left" || direction === "up") {
        nextIndex = (currentIndex - 1 + widgetIds.length) % widgetIds.length;
      }
    }

    const nextWidgetId = widgetIds[nextIndex];

    this.focusWidget(nextWidgetId);
    this.setActiveWidget(nextWidgetId);
  }

  handleKeyboardEvent(event) {
    if (!event || !this.state.keyboardNavigationEnabled) return;

    const key = event.key;

    if (key === "Escape") {
      this.clearSelection();
      this.clearSelectionBox();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === "a") {
      event.preventDefault?.();
      this.selectAll();
      return;
    }

    if (key === "ArrowRight") this.moveFocus("right");
    if (key === "ArrowLeft") this.moveFocus("left");
    if (key === "ArrowDown") this.moveFocus("down");
    if (key === "ArrowUp") this.moveFocus("up");
  }

  getState() {
    return {
      ...this.state,
      selectedWidgetIds: Array.from(this.state.selectedWidgetIds),
      widgets: Array.from(this.widgets.values()),
    };
  }

  subscribe(listener) {
    if (typeof listener !== "function") return () => {};

    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  emitChange() {
    const snapshot = this.getState();

    this.listeners.forEach((listener) => {
      listener(snapshot);
    });
  }
}

export default EnterpriseWorkspaceInteractionManager;