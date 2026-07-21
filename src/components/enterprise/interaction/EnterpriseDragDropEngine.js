/**
 * Inteliora® Enterprise Interaction Framework
 * EnterpriseDragDropEngine
 *
 * Motore indipendente per:
 * - drag widget
 * - resize widget
 * - snapping
 * - collision detection
 *
 * NON modifica:
 * - Dashboard Engine
 * - Cockpit
 * - Business Logic
 */

export class EnterpriseDragDropEngine {
  constructor(options = {}) {
    this.gridSize = options.gridSize || 24;
    this.minWidth = options.minWidth || 240;
    this.minHeight = options.minHeight || 160;
    this.bounds = options.bounds || null;
    this.widgets = new Map();
  }

  registerWidget(widgetId, layout) {
    if (!widgetId || !layout) return;

    this.widgets.set(widgetId, {
      id: widgetId,
      x: layout.x || 0,
      y: layout.y || 0,
      width: layout.width || this.minWidth,
      height: layout.height || this.minHeight,
    });
  }

  unregisterWidget(widgetId) {
    this.widgets.delete(widgetId);
  }

  getWidget(widgetId) {
    return this.widgets.get(widgetId) || null;
  }

  getAllWidgets() {
    return Array.from(this.widgets.values());
  }

  snap(value) {
    return Math.round(value / this.gridSize) * this.gridSize;
  }

  applyBounds(layout) {
    if (!this.bounds) return layout;

    const maxX = Math.max(0, this.bounds.width - layout.width);
    const maxY = Math.max(0, this.bounds.height - layout.height);

    return {
      ...layout,
      x: Math.min(Math.max(0, layout.x), maxX),
      y: Math.min(Math.max(0, layout.y), maxY),
    };
  }

  moveWidget(widgetId, deltaX, deltaY) {
    const widget = this.getWidget(widgetId);
    if (!widget) return null;

    const nextLayout = this.applyBounds({
      ...widget,
      x: this.snap(widget.x + deltaX),
      y: this.snap(widget.y + deltaY),
    });

    const collision = this.detectCollision(widgetId, nextLayout);

    if (collision) {
      return {
        success: false,
        reason: "COLLISION_DETECTED",
        widget: { ...widget },
        collision,
      };
    }

    this.widgets.set(widgetId, nextLayout);

    return {
      success: true,
      widget: { ...nextLayout },
    };
  }

  resizeWidget(widgetId, deltaWidth, deltaHeight) {
    const widget = this.getWidget(widgetId);
    if (!widget) return null;

    const nextLayout = this.applyBounds({
      ...widget,
      width: Math.max(this.minWidth, this.snap(widget.width + deltaWidth)),
      height: Math.max(this.minHeight, this.snap(widget.height + deltaHeight)),
    });

    const collision = this.detectCollision(widgetId, nextLayout);

    if (collision) {
      return {
        success: false,
        reason: "COLLISION_DETECTED",
        widget: { ...widget },
        collision,
      };
    }

    this.widgets.set(widgetId, nextLayout);

    return {
      success: true,
      widget: { ...nextLayout },
    };
  }

  detectCollision(widgetId, layout) {
    for (const widget of this.widgets.values()) {
      if (widget.id === widgetId) continue;

      const overlaps =
        layout.x < widget.x + widget.width &&
        layout.x + layout.width > widget.x &&
        layout.y < widget.y + widget.height &&
        layout.y + layout.height > widget.y;

      if (overlaps) {
        return { ...widget };
      }
    }

    return null;
  }

  clear() {
    this.widgets.clear();
  }
}

export default EnterpriseDragDropEngine;