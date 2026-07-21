import {
  ENTERPRISE_DESIGNER_MODES,
  ENTERPRISE_DESIGNER_TOOLS,
  ENTERPRISE_DESIGNER_GRID,
  ENTERPRISE_DESIGNER_CANVAS,
} from "./EnterpriseDesignerConfig";

export const createEnterpriseDesignerInitialState = () => ({
  version: "J.5.0",

  mode: ENTERPRISE_DESIGNER_MODES.DESIGN,
  activeTool: ENTERPRISE_DESIGNER_TOOLS.SELECT,

  canvas: {
    zoom: 1,
    width: ENTERPRISE_DESIGNER_CANVAS.minWidth,
    height: ENTERPRISE_DESIGNER_CANVAS.minHeight,
    panX: 0,
    panY: 0,
  },

  grid: {
    enabled: ENTERPRISE_DESIGNER_GRID.enabled,
    size: ENTERPRISE_DESIGNER_GRID.size,
    columns: ENTERPRISE_DESIGNER_GRID.columns,
    rowHeight: ENTERPRISE_DESIGNER_GRID.rowHeight,
    gap: ENTERPRISE_DESIGNER_GRID.gap,
    snapTolerance: ENTERPRISE_DESIGNER_GRID.snapTolerance,
  },

  widgets: [],

  selection: {
    selectedWidgetIds: [],
    activeWidgetId: null,
    hoverWidgetId: null,
  },

  guidelines: {
    vertical: [],
    horizontal: [],
    visible: false,
  },

  inspector: {
    activePanel: "properties",
    collapsed: false,
  },

  palette: {
    search: "",
    category: "all",
    collapsed: false,
  },

  persistence: {
    dirty: false,
    lastSavedAt: null,
    draftId: null,
  },

  interaction: {
    dragging: false,
    resizing: false,
    snapping: true,
    keyboardNavigation: true,
  },
});

export const cloneEnterpriseDesignerState = (state) => ({
  ...state,
  canvas: { ...state.canvas },
  grid: { ...state.grid },
  widgets: Array.isArray(state.widgets)
    ? state.widgets.map((widget) => ({ ...widget }))
    : [],
  selection: { ...state.selection },
  guidelines: {
    vertical: Array.isArray(state.guidelines?.vertical)
      ? [...state.guidelines.vertical]
      : [],
    horizontal: Array.isArray(state.guidelines?.horizontal)
      ? [...state.guidelines.horizontal]
      : [],
    visible: Boolean(state.guidelines?.visible),
  },
  inspector: { ...state.inspector },
  palette: { ...state.palette },
  persistence: { ...state.persistence },
  interaction: { ...state.interaction },
});