export function createSelectionState() {
  return {
    selectedIds: [],
    activeId: null,
  };
}

export function selectWidget(widgetId) {
  return {
    selectedIds: widgetId ? [widgetId] : [],
    activeId: widgetId ?? null,
  };
}

export function selectWidgets(widgetIds = []) {
  const uniqueIds = [...new Set(widgetIds.filter(Boolean))];

  return {
    selectedIds: uniqueIds,
    activeId: uniqueIds.length ? uniqueIds[uniqueIds.length - 1] : null,
  };
}

export function clearSelection() {
  return createSelectionState();
}

export function toggleWidgetSelection(state, widgetId) {
  if (!widgetId) return state;

  const exists = state.selectedIds.includes(widgetId);

  if (exists) {
    const selectedIds = state.selectedIds.filter(id => id !== widgetId);

    return {
      selectedIds,
      activeId: selectedIds.length ? selectedIds[selectedIds.length - 1] : null,
    };
  }

  return {
    selectedIds: [...state.selectedIds, widgetId],
    activeId: widgetId,
  };
}

export function isWidgetSelected(state, widgetId) {
  return state.selectedIds.includes(widgetId);
}

export function addWidgetToSelection(state, widgetId) {
  if (!widgetId || state.selectedIds.includes(widgetId)) {
    return state;
  }

  return {
    selectedIds: [...state.selectedIds, widgetId],
    activeId: widgetId,
  };
}

export function removeWidgetFromSelection(state, widgetId) {
  const selectedIds = state.selectedIds.filter(id => id !== widgetId);

  return {
    selectedIds,
    activeId: selectedIds.length ? selectedIds[selectedIds.length - 1] : null,
  };
}

export function getSelectedWidgets(state, widgets = []) {
  return widgets.filter(widget => state.selectedIds.includes(widget.id));
}

export default {
  createSelectionState,
  selectWidget,
  selectWidgets,
  clearSelection,
  toggleWidgetSelection,
  isWidgetSelected,
  addWidgetToSelection,
  removeWidgetFromSelection,
  getSelectedWidgets,
};