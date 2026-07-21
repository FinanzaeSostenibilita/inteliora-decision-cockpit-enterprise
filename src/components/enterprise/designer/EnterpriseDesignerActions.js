import {
  cloneEnterpriseDesignerState,
} from "./EnterpriseDesignerState";

export function setDesignerMode(state, mode) {
  const next = cloneEnterpriseDesignerState(state);
  next.mode = mode;
  return next;
}

export function setActiveTool(state, tool) {
  const next = cloneEnterpriseDesignerState(state);
  next.activeTool = tool;
  return next;
}

export function setZoom(state, zoom) {
  const next = cloneEnterpriseDesignerState(state);
  next.canvas.zoom = zoom;
  return next;
}

export function setCanvasPosition(state, panX, panY) {
  const next = cloneEnterpriseDesignerState(state);

  next.canvas.panX = panX;
  next.canvas.panY = panY;

  return next;
}

export function setGridEnabled(state, enabled) {
  const next = cloneEnterpriseDesignerState(state);

  next.grid.enabled = enabled;

  return next;
}

export function setGuidelinesVisible(state, visible) {
  const next = cloneEnterpriseDesignerState(state);

  next.guidelines.visible = visible;

  return next;
}

export function selectWidget(state, widgetId) {
  const next = cloneEnterpriseDesignerState(state);

  next.selection.activeWidgetId = widgetId;
  next.selection.selectedWidgetIds = widgetId ? [widgetId] : [];

  return next;
}

export function selectWidgets(state, widgetIds = []) {
  const next = cloneEnterpriseDesignerState(state);

  next.selection.selectedWidgetIds = [...widgetIds];
  next.selection.activeWidgetId =
    widgetIds.length > 0 ? widgetIds[0] : null;

  return next;
}

export function clearSelection(state) {
  const next = cloneEnterpriseDesignerState(state);

  next.selection.activeWidgetId = null;
  next.selection.selectedWidgetIds = [];

  return next;
}

export function markDesignerDirty(state, dirty = true) {
  const next = cloneEnterpriseDesignerState(state);

  next.persistence.dirty = dirty;

  return next;
}

export function markDesignerSaved(state) {
  const next = cloneEnterpriseDesignerState(state);

  next.persistence.dirty = false;
  next.persistence.lastSavedAt = Date.now();

  return next;
}