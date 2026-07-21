/**
 * Inteliora® Enterprise Dashboard Designer Framework
 * Sprint J.5 — Enterprise Designer Configuration
 *
 * Pure configuration layer.
 * No cockpit integration.
 * No business logic.
 * No dashboard engine dependency.
 */

export const ENTERPRISE_DESIGNER_VERSION = "J.5.0";

export const ENTERPRISE_DESIGNER_MODES = Object.freeze({
  VIEW: "view",
  DESIGN: "design",
  PREVIEW: "preview",
});

export const ENTERPRISE_DESIGNER_TOOLS = Object.freeze({
  SELECT: "select",
  MOVE: "move",
  RESIZE: "resize",
  PAN: "pan",
  GRID: "grid",
  SNAP: "snap",
  GUIDE: "guide",
});

export const ENTERPRISE_DESIGNER_GRID = Object.freeze({
  enabled: true,
  size: 12,
  columns: 12,
  rowHeight: 32,
  gap: 16,
  snapTolerance: 6,
});

export const ENTERPRISE_DESIGNER_CANVAS = Object.freeze({
  minWidth: 960,
  maxWidth: 1920,
  minHeight: 640,
  padding: 24,
  zoomMin: 0.5,
  zoomMax: 1.5,
  zoomStep: 0.1,
});

export const ENTERPRISE_DESIGNER_WIDGET_DEFAULTS = Object.freeze({
  width: 4,
  height: 4,
  minWidth: 2,
  minHeight: 2,
  locked: false,
  visible: true,
  resizable: true,
  draggable: true,
});

export const ENTERPRISE_DESIGNER_PANELS = Object.freeze({
  PALETTE: "palette",
  CANVAS: "canvas",
  INSPECTOR: "inspector",
  TOOLBAR: "toolbar",
});

export const ENTERPRISE_DESIGNER_STORAGE_KEYS = Object.freeze({
  DRAFT_LAYOUT: "inteliora.enterprise.designer.draftLayout",
  DESIGNER_STATE: "inteliora.enterprise.designer.state",
});