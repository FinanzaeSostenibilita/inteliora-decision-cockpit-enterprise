/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * EnterpriseResizeEngine
 *
 * Engine indipendente per la gestione enterprise del resize widget.
 * Non dipende da cockpit, runtime, dashboard engine o business logic.
 */

const DEFAULT_RESIZE_CONFIG = {
  minWidth: 160,
  minHeight: 96,
  maxWidth: Infinity,
  maxHeight: Infinity,
  gridSize: 24,
  snapToGrid: true,
  preserveAspectRatio: false,
};

export function resizeWidget(widget, resize = {}, options = {}) {
  if (!widget) return null;

  const config = {
    ...DEFAULT_RESIZE_CONFIG,
    ...options,
  };

  const normalized = normalizeResizableWidget(widget);

  const direction = resize.direction || 'bottom-right';
  const deltaX = Number(resize.deltaX ?? resize.dx ?? 0);
  const deltaY = Number(resize.deltaY ?? resize.dy ?? 0);

  let next = { ...normalized };

  switch (direction) {
    case 'right':
      next.width += deltaX;
      break;

    case 'left':
      next.x += deltaX;
      next.width -= deltaX;
      break;

    case 'bottom':
      next.height += deltaY;
      break;

    case 'top':
      next.y += deltaY;
      next.height -= deltaY;
      break;

    case 'bottom-right':
      next.width += deltaX;
      next.height += deltaY;
      break;

    case 'bottom-left':
      next.x += deltaX;
      next.width -= deltaX;
      next.height += deltaY;
      break;

    case 'top-right':
      next.y += deltaY;
      next.width += deltaX;
      next.height -= deltaY;
      break;

    case 'top-left':
      next.x += deltaX;
      next.y += deltaY;
      next.width -= deltaX;
      next.height -= deltaY;
      break;

    default:
      next.width += deltaX;
      next.height += deltaY;
      break;
  }

  if (config.preserveAspectRatio) {
    next = applyAspectRatio(next, normalized);
  }

  next = applyResizeConstraints(next, normalized, config);

  if (config.snapToGrid) {
    next = snapResizeToGrid(next, config.gridSize);
  }

  return {
    ...widget,
    x: next.x,
    y: next.y,
    width: next.width,
    height: next.height,
  };
}

export function normalizeResizableWidget(widget = {}) {
  const x = Number(widget.x ?? widget.left ?? 0);
  const y = Number(widget.y ?? widget.top ?? 0);
  const width = Number(widget.width ?? widget.w ?? 0);
  const height = Number(widget.height ?? widget.h ?? 0);

  return {
    ...widget,
    x,
    y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    aspectRatio: height === 0 ? 1 : width / height,
  };
}

export function applyResizeConstraints(next, original, config = {}) {
  const minWidth = Number(config.minWidth ?? DEFAULT_RESIZE_CONFIG.minWidth);
  const minHeight = Number(config.minHeight ?? DEFAULT_RESIZE_CONFIG.minHeight);
  const maxWidth = Number(config.maxWidth ?? DEFAULT_RESIZE_CONFIG.maxWidth);
  const maxHeight = Number(config.maxHeight ?? DEFAULT_RESIZE_CONFIG.maxHeight);

  let constrained = { ...next };

  if (constrained.width < minWidth) {
    if (constrained.x !== original.x) {
      constrained.x = original.x + original.width - minWidth;
    }
    constrained.width = minWidth;
  }

  if (constrained.height < minHeight) {
    if (constrained.y !== original.y) {
      constrained.y = original.y + original.height - minHeight;
    }
    constrained.height = minHeight;
  }

  if (constrained.width > maxWidth) {
    if (constrained.x !== original.x) {
      constrained.x = original.x + original.width - maxWidth;
    }
    constrained.width = maxWidth;
  }

  if (constrained.height > maxHeight) {
    if (constrained.y !== original.y) {
      constrained.y = original.y + original.height - maxHeight;
    }
    constrained.height = maxHeight;
  }

  return constrained;
}

export function snapResizeToGrid(widget, gridSize = 24) {
  if (!gridSize || gridSize <= 0) return widget;

  return {
    ...widget,
    x: Math.round(widget.x / gridSize) * gridSize,
    y: Math.round(widget.y / gridSize) * gridSize,
    width: Math.max(gridSize, Math.round(widget.width / gridSize) * gridSize),
    height: Math.max(gridSize, Math.round(widget.height / gridSize) * gridSize),
  };
}

export function applyAspectRatio(next, original) {
  const ratio = original.aspectRatio || 1;

  const widthDelta = Math.abs(next.width - original.width);
  const heightDelta = Math.abs(next.height - original.height);

  if (widthDelta >= heightDelta) {
    return {
      ...next,
      height: next.width / ratio,
    };
  }

  return {
    ...next,
    width: next.height * ratio,
  };
}

export function createResizeState(widget = null, direction = null) {
  return {
    active: Boolean(widget),
    widgetId: widget?.id ?? null,
    direction,
    origin: widget ? normalizeResizableWidget(widget) : null,
  };
}

export function clearResizeState() {
  return {
    active: false,
    widgetId: null,
    direction: null,
    origin: null,
  };
}

export default {
  resizeWidget,
  normalizeResizableWidget,
  applyResizeConstraints,
  snapResizeToGrid,
  applyAspectRatio,
  createResizeState,
  clearResizeState,
};