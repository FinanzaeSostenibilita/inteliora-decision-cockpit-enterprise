/**
 * Inteliora® Enterprise Widget Constraints Engine
 * ------------------------------------------------
 * Independent engine for validating widget layout constraints
 * inside the Enterprise Visual Designer.
 */

export const DEFAULT_WIDGET_CONSTRAINTS = Object.freeze({
  minWidth: 80,
  minHeight: 60,
  maxWidth: Infinity,
  maxHeight: Infinity,
  lockAspectRatio: false,
  resizable: true,
  draggable: true,
  selectable: true,
  removable: true,
  allowOverlap: false,
});

export class EnterpriseWidgetConstraintsEngine {
  constructor(options = {}) {
    this.globalConstraints = {
      ...DEFAULT_WIDGET_CONSTRAINTS,
      ...(options.globalConstraints || {}),
    };
  }

  getConstraints(widget = {}) {
    return {
      ...this.globalConstraints,
      ...(widget.constraints || {}),
    };
  }

  normalizeWidget(widget = {}) {
    const constraints = this.getConstraints(widget);

    const width = this.clamp(
      widget.width ?? constraints.minWidth,
      constraints.minWidth,
      constraints.maxWidth
    );

    const height = this.clamp(
      widget.height ?? constraints.minHeight,
      constraints.minHeight,
      constraints.maxHeight
    );

    return {
      ...widget,
      width,
      height,
      constraints,
    };
  }

  validateMove(widget = {}, nextPosition = {}) {
    const constraints = this.getConstraints(widget);

    if (!constraints.draggable) {
      return this.result(false, 'WIDGET_NOT_DRAGGABLE');
    }

    if (!this.isFiniteNumber(nextPosition.x) || !this.isFiniteNumber(nextPosition.y)) {
      return this.result(false, 'INVALID_POSITION');
    }

    return this.result(true);
  }

  validateResize(widget = {}, nextSize = {}) {
    const constraints = this.getConstraints(widget);

    if (!constraints.resizable) {
      return this.result(false, 'WIDGET_NOT_RESIZABLE');
    }

    if (!this.isFiniteNumber(nextSize.width) || !this.isFiniteNumber(nextSize.height)) {
      return this.result(false, 'INVALID_SIZE');
    }

    if (nextSize.width < constraints.minWidth) {
      return this.result(false, 'WIDTH_BELOW_MINIMUM');
    }

    if (nextSize.height < constraints.minHeight) {
      return this.result(false, 'HEIGHT_BELOW_MINIMUM');
    }

    if (nextSize.width > constraints.maxWidth) {
      return this.result(false, 'WIDTH_ABOVE_MAXIMUM');
    }

    if (nextSize.height > constraints.maxHeight) {
      return this.result(false, 'HEIGHT_ABOVE_MAXIMUM');
    }

    return this.result(true);
  }

  enforceResize(widget = {}, nextSize = {}) {
    const constraints = this.getConstraints(widget);

    let width = this.clamp(
      nextSize.width ?? widget.width ?? constraints.minWidth,
      constraints.minWidth,
      constraints.maxWidth
    );

    let height = this.clamp(
      nextSize.height ?? widget.height ?? constraints.minHeight,
      constraints.minHeight,
      constraints.maxHeight
    );

    if (constraints.lockAspectRatio && widget.width && widget.height) {
      const ratio = widget.width / widget.height;

      if (nextSize.width && !nextSize.height) {
        height = width / ratio;
      } else if (!nextSize.width && nextSize.height) {
        width = height * ratio;
      }
    }

    return {
      width,
      height,
    };
  }

  canSelect(widget = {}) {
    return this.getConstraints(widget).selectable !== false;
  }

  canRemove(widget = {}) {
    return this.getConstraints(widget).removable !== false;
  }

  canOverlap(widget = {}) {
    return this.getConstraints(widget).allowOverlap === true;
  }

  result(valid, reason = null) {
    return {
      valid,
      reason,
    };
  }

  clamp(value, min, max) {
    const safeValue = this.isFiniteNumber(value) ? value : min;
    return Math.min(Math.max(safeValue, min), max);
  }

  isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }
}

export default EnterpriseWidgetConstraintsEngine;