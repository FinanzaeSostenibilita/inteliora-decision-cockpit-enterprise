import {
  createWidgetPlacement,
  moveWidgetPlacement,
  resizeWidgetPlacement,
  normalizeWidgetPlacement,
} from "./EnterprisePlacementEngine";

import {
  createSelectionState,
  selectWidget,
  selectWidgets,
  clearSelection,
  toggleWidgetSelection,
  isWidgetSelected,
} from "./EnterpriseSelectionEngine";

import {
  snapPlacementToGrid,
  snapPlacementToWidgets,
} from "./EnterpriseSnapEngine";

import {
  calculateGuidelines,
  clearGuidelines,
} from "./EnterpriseGuidelinesEngine";

export function createVisualDesignerEngine(options = {}) {
  const config = {
    gridSize: options.gridSize ?? 24,
    minWidth: options.minWidth ?? 160,
    minHeight: options.minHeight ?? 96,
    snapTolerance: options.snapTolerance ?? 8,
    canvasWidth: options.canvasWidth ?? 1200,
    canvasHeight: options.canvasHeight ?? 760,
  };

  return {
    config,

    createWidget(widget, position = {}) {
      const placement = createWidgetPlacement(widget, position, config);
      return normalizeWidgetPlacement(placement, config);
    },

    moveWidget(widget, delta = {}, widgets = []) {
      const moved = moveWidgetPlacement(widget, delta, config);
      const snappedToGrid = snapPlacementToGrid(moved, config);
      const snappedToWidgets = snapPlacementToWidgets(snappedToGrid, widgets, config);

      return normalizeWidgetPlacement(snappedToWidgets, config);
    },

    resizeWidget(widget, resize = {}, widgets = []) {
      const resized = resizeWidgetPlacement(widget, resize, config);
      const snappedToGrid = snapPlacementToGrid(resized, config);
      const snappedToWidgets = snapPlacementToWidgets(snappedToGrid, widgets, config);

      return normalizeWidgetPlacement(snappedToWidgets, config);
    },

    getGuidelines(activeWidget, widgets = []) {
      if (!activeWidget) return clearGuidelines();
      return calculateGuidelines(activeWidget, widgets, config);
    },

    selection: {
      create: createSelectionState,
      selectWidget,
      selectWidgets,
      clearSelection,
      toggleWidgetSelection,
      isWidgetSelected,
    },
  };
}

export default createVisualDesignerEngine;