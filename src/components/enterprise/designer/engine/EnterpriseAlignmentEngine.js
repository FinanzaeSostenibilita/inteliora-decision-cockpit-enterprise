/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * EnterpriseAlignmentEngine
 *
 * Engine indipendente per allineamento, distribuzione
 * e normalizzazione geometrica dei widget nel designer.
 */

export function alignWidgets(widgets = [], alignment = 'left', options = {}) {
  if (!Array.isArray(widgets) || widgets.length === 0) return [];

  const normalized = widgets.map(normalizeAlignmentRect);
  const bounds = calculateGroupBounds(normalized);

  return normalized.map((widget) => {
    let next = { ...widget };

    switch (alignment) {
      case 'left':
        next.x = bounds.left;
        break;

      case 'right':
        next.x = bounds.right - widget.width;
        break;

      case 'top':
        next.y = bounds.top;
        break;

      case 'bottom':
        next.y = bounds.bottom - widget.height;
        break;

      case 'center-x':
        next.x = bounds.centerX - widget.width / 2;
        break;

      case 'center-y':
        next.y = bounds.centerY - widget.height / 2;
        break;

      default:
        break;
    }

    return finalizeAlignedWidget(widget.raw, next, options);
  });
}

export function alignWidgetsToCanvas(
  widgets = [],
  canvas = {},
  alignment = 'center',
  options = {}
) {
  const canvasRect = normalizeCanvasForAlignment(canvas);

  return widgets.map((widget) => {
    const rect = normalizeAlignmentRect(widget);
    let next = { ...rect };

    switch (alignment) {
      case 'left':
        next.x = canvasRect.left;
        break;

      case 'right':
        next.x = canvasRect.right - rect.width;
        break;

      case 'top':
        next.y = canvasRect.top;
        break;

      case 'bottom':
        next.y = canvasRect.bottom - rect.height;
        break;

      case 'center':
        next.x = canvasRect.centerX - rect.width / 2;
        next.y = canvasRect.centerY - rect.height / 2;
        break;

      case 'center-x':
        next.x = canvasRect.centerX - rect.width / 2;
        break;

      case 'center-y':
        next.y = canvasRect.centerY - rect.height / 2;
        break;

      default:
        break;
    }

    return finalizeAlignedWidget(widget, next, options);
  });
}

export function distributeWidgets(widgets = [], direction = 'horizontal', options = {}) {
  if (!Array.isArray(widgets) || widgets.length <= 2) return widgets;

  const normalized = widgets.map(normalizeAlignmentRect);

  const sorted = [...normalized].sort((a, b) => {
    return direction === 'horizontal' ? a.x - b.x : a.y - b.y;
  });

  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  const totalSize = sorted.reduce((sum, widget) => {
    return sum + (direction === 'horizontal' ? widget.width : widget.height);
  }, 0);

  const availableSpace =
    direction === 'horizontal'
      ? last.right - first.left - totalSize
      : last.bottom - first.top - totalSize;

  const gap = availableSpace / (sorted.length - 1);

  let cursor = direction === 'horizontal' ? first.left : first.top;

  const distributed = sorted.map((widget) => {
    const next = { ...widget };

    if (direction === 'horizontal') {
      next.x = cursor;
      cursor += widget.width + gap;
    } else {
      next.y = cursor;
      cursor += widget.height + gap;
    }

    return next;
  });

  return restoreOriginalOrder(widgets, distributed, options);
}

export function calculateGroupBounds(widgets = []) {
  const normalized = widgets.map(normalizeAlignmentRect);

  const left = Math.min(...normalized.map((widget) => widget.left));
  const top = Math.min(...normalized.map((widget) => widget.top));
  const right = Math.max(...normalized.map((widget) => widget.right));
  const bottom = Math.max(...normalized.map((widget) => widget.bottom));

  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
    centerX: left + (right - left) / 2,
    centerY: top + (bottom - top) / 2,
  };
}

export function normalizeAlignmentRect(widget = {}) {
  const x = Number(widget.x ?? widget.left ?? 0);
  const y = Number(widget.y ?? widget.top ?? 0);
  const width = Number(widget.width ?? widget.w ?? 0);
  const height = Number(widget.height ?? widget.h ?? 0);

  return {
    id: widget.id ?? null,
    x,
    y,
    width,
    height,
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    centerX: x + width / 2,
    centerY: y + height / 2,
    raw: widget,
  };
}

export function normalizeCanvasForAlignment(canvas = {}) {
  const width = Number(canvas.width ?? 0);
  const height = Number(canvas.height ?? 0);

  return {
    id: canvas.id ?? 'canvas',
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    centerX: width / 2,
    centerY: height / 2,
  };
}

export function finalizeAlignedWidget(original, next, options = {}) {
  const precision = Number(options.precision ?? 0);

  const round = (value) => {
    if (precision <= 0) return Math.round(value);
    const factor = 10 ** precision;
    return Math.round(value * factor) / factor;
  };

  return {
    ...original,
    x: round(next.x),
    y: round(next.y),
    width: round(next.width),
    height: round(next.height),
  };
}

export function restoreOriginalOrder(originalWidgets = [], transformedWidgets = [], options = {}) {
  const byId = new Map(
    transformedWidgets.map((widget) => [widget.id, widget])
  );

  return originalWidgets.map((widget) => {
    const transformed = byId.get(widget.id);
    return transformed
      ? finalizeAlignedWidget(widget, transformed, options)
      : widget;
  });
}

export default {
  alignWidgets,
  alignWidgetsToCanvas,
  distributeWidgets,
  calculateGroupBounds,
  normalizeAlignmentRect,
  normalizeCanvasForAlignment,
  finalizeAlignedWidget,
  restoreOriginalOrder,
};