export function snapPlacementToGrid(widget, config = {}) {
  const grid = config.gridSize ?? 24;

  return {
    ...widget,
    x: Math.round(widget.x / grid) * grid,
    y: Math.round(widget.y / grid) * grid,
    width: Math.round(widget.width / grid) * grid,
    height: Math.round(widget.height / grid) * grid,
  };
}

export function snapPlacementToWidgets(widget, widgets = [], config = {}) {
  const tolerance = config.snapTolerance ?? 8;

  let x = widget.x;
  let y = widget.y;

  widgets.forEach((other) => {
    if (!other || other.id === widget.id) return;

    // Left edge
    if (Math.abs(widget.x - other.x) <= tolerance) {
      x = other.x;
    }

    // Right edge
    if (Math.abs(widget.x - (other.x + other.width)) <= tolerance) {
      x = other.x + other.width;
    }

    // Top edge
    if (Math.abs(widget.y - other.y) <= tolerance) {
      y = other.y;
    }

    // Bottom edge
    if (Math.abs(widget.y - (other.y + other.height)) <= tolerance) {
      y = other.y + other.height;
    }
  });

  return {
    ...widget,
    x,
    y,
  };
}

export function snapCenter(widget, widgets = [], config = {}) {
  const tolerance = config.snapTolerance ?? 8;

  let x = widget.x;
  let y = widget.y;

  widgets.forEach((other) => {
    if (!other || other.id === widget.id) return;

    const centerX = other.x + other.width / 2;
    const centerY = other.y + other.height / 2;

    const widgetCenterX = widget.x + widget.width / 2;
    const widgetCenterY = widget.y + widget.height / 2;

    if (Math.abs(widgetCenterX - centerX) <= tolerance) {
      x = centerX - widget.width / 2;
    }

    if (Math.abs(widgetCenterY - centerY) <= tolerance) {
      y = centerY - widget.height / 2;
    }
  });

  return {
    ...widget,
    x,
    y,
  };
}

export function disableSnap(widget) {
  return { ...widget };
}

export default {
  snapPlacementToGrid,
  snapPlacementToWidgets,
  snapCenter,
  disableSnap,
};