/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * File:
 * src/components/enterprise/designer/engine/layout/optimizers/SizeOptimizer.js
 *
 * Enterprise Size Optimizer
 *
 * Responsabilità:
 * - Ottimizzazione dimensionale dei widget
 * - Normalizzazione width / height
 * - Rispetto dei vincoli min/max
 * - Riduzione overflow container
 * - Equalizzazione dimensionale intelligente
 * - Preservazione proporzioni critiche
 * - Ottimizzazione enterprise-grade indipendente
 */

class SizeOptimizer {
  constructor(options = {}) {
    this.options = {
      minWidth: 120,
      minHeight: 80,
      maxWidth: 1200,
      maxHeight: 900,
      defaultWidth: 240,
      defaultHeight: 160,
      containerPadding: 24,
      resizeTolerance: 4,
      preserveAspectRatio: false,
      enableEqualWidth: true,
      enableEqualHeight: false,
      enableOverflowCorrection: true,
      enableConstraintCorrection: true,
      enableSmartScaling: true,
      ...options,
    };
  }

  optimize(layout = {}, context = {}) {
    const widgets = this.getWidgets(layout);

    if (!widgets.length) {
      return this.createResult(layout, [], {
        optimized: false,
        reason: 'NO_WIDGETS',
      });
    }

    let optimizedWidgets = widgets.map((widget) => this.cloneWidget(widget));
    const operations = [];

    if (this.options.enableConstraintCorrection) {
      const constraintResult = this.applySizeConstraints(optimizedWidgets, context);
      optimizedWidgets = constraintResult.widgets;
      operations.push(...constraintResult.operations);
    }

    if (this.options.enableOverflowCorrection) {
      const overflowResult = this.correctContainerOverflow(optimizedWidgets, layout, context);
      optimizedWidgets = overflowResult.widgets;
      operations.push(...overflowResult.operations);
    }

    if (this.options.enableSmartScaling) {
      const scalingResult = this.applySmartScaling(optimizedWidgets, layout, context);
      optimizedWidgets = scalingResult.widgets;
      operations.push(...scalingResult.operations);
    }

    if (this.options.enableEqualWidth) {
      const widthResult = this.equalizeCompatibleWidths(optimizedWidgets, context);
      optimizedWidgets = widthResult.widgets;
      operations.push(...widthResult.operations);
    }

    if (this.options.enableEqualHeight) {
      const heightResult = this.equalizeCompatibleHeights(optimizedWidgets, context);
      optimizedWidgets = heightResult.widgets;
      operations.push(...heightResult.operations);
    }

    optimizedWidgets = optimizedWidgets.map((widget) =>
      this.normalizeWidgetSize(widget, context)
    );

    const nextLayout = this.applyWidgetsToLayout(layout, optimizedWidgets);

    return this.createResult(nextLayout, operations, {
      optimized: operations.length > 0,
      optimizer: 'SizeOptimizer',
      widgetCount: optimizedWidgets.length,
    });
  }

  applySizeConstraints(widgets, context = {}) {
    const operations = [];

    const nextWidgets = widgets.map((widget) => {
      const constraints = this.getWidgetConstraints(widget, context);

      const currentWidth = this.getWidgetWidth(widget);
      const currentHeight = this.getWidgetHeight(widget);

      const nextWidth = this.clamp(
        currentWidth,
        constraints.minWidth,
        constraints.maxWidth
      );

      const nextHeight = this.clamp(
        currentHeight,
        constraints.minHeight,
        constraints.maxHeight
      );

      if (nextWidth !== currentWidth || nextHeight !== currentHeight) {
        operations.push({
          type: 'SIZE_CONSTRAINT_CORRECTION',
          widgetId: widget.id,
          from: {
            width: currentWidth,
            height: currentHeight,
          },
          to: {
            width: nextWidth,
            height: nextHeight,
          },
        });
      }

      return this.updateWidgetSize(widget, nextWidth, nextHeight);
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  correctContainerOverflow(widgets, layout = {}, context = {}) {
    const container = this.getContainer(layout, context);
    const operations = [];

    if (!container.width || !container.height) {
      return {
        widgets,
        operations,
      };
    }

    const padding = this.getContainerPadding(context);
    const maxRight = container.width - padding;
    const maxBottom = container.height - padding;

    const nextWidgets = widgets.map((widget) => {
      const x = this.getWidgetX(widget);
      const y = this.getWidgetY(widget);
      const width = this.getWidgetWidth(widget);
      const height = this.getWidgetHeight(widget);

      let nextWidth = width;
      let nextHeight = height;

      if (x + width > maxRight) {
        nextWidth = Math.max(this.options.minWidth, maxRight - x);
      }

      if (y + height > maxBottom) {
        nextHeight = Math.max(this.options.minHeight, maxBottom - y);
      }

      if (nextWidth !== width || nextHeight !== height) {
        operations.push({
          type: 'CONTAINER_OVERFLOW_SIZE_CORRECTION',
          widgetId: widget.id,
          from: {
            width,
            height,
          },
          to: {
            width: nextWidth,
            height: nextHeight,
          },
          container: {
            width: container.width,
            height: container.height,
          },
        });
      }

      return this.updateWidgetSize(widget, nextWidth, nextHeight);
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  applySmartScaling(widgets, layout = {}, context = {}) {
    const container = this.getContainer(layout, context);
    const operations = [];

    if (!container.width || !widgets.length) {
      return {
        widgets,
        operations,
      };
    }

    const bounds = this.getLayoutBounds(widgets);
    const padding = this.getContainerPadding(context);
    const availableWidth = container.width - padding * 2;

    if (bounds.width <= availableWidth) {
      return {
        widgets,
        operations,
      };
    }

    const scaleFactor = availableWidth / bounds.width;

    if (scaleFactor >= 1 || scaleFactor <= 0) {
      return {
        widgets,
        operations,
      };
    }

    const nextWidgets = widgets.map((widget) => {
      const constraints = this.getWidgetConstraints(widget, context);
      const currentWidth = this.getWidgetWidth(widget);
      const currentHeight = this.getWidgetHeight(widget);

      let nextWidth = Math.round(currentWidth * scaleFactor);
      let nextHeight = currentHeight;

      if (this.shouldPreserveAspectRatio(widget, context)) {
        nextHeight = Math.round(currentHeight * scaleFactor);
      }

      nextWidth = this.clamp(nextWidth, constraints.minWidth, constraints.maxWidth);
      nextHeight = this.clamp(nextHeight, constraints.minHeight, constraints.maxHeight);

      if (
        Math.abs(nextWidth - currentWidth) > this.options.resizeTolerance ||
        Math.abs(nextHeight - currentHeight) > this.options.resizeTolerance
      ) {
        operations.push({
          type: 'SMART_SIZE_SCALING',
          widgetId: widget.id,
          scaleFactor,
          from: {
            width: currentWidth,
            height: currentHeight,
          },
          to: {
            width: nextWidth,
            height: nextHeight,
          },
        });
      }

      return this.updateWidgetSize(widget, nextWidth, nextHeight);
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  equalizeCompatibleWidths(widgets, context = {}) {
    const groups = this.groupWidgetsByRow(widgets);
    const operations = [];

    const nextWidgets = widgets.map((widget) => this.cloneWidget(widget));

    groups.forEach((group) => {
      if (group.length < 2) return;

      const compatibleGroup = group.filter((widget) =>
        this.isWidthEqualizationCandidate(widget, context)
      );

      if (compatibleGroup.length < 2) return;

      const targetWidth = this.calculateMedian(
        compatibleGroup.map((widget) => this.getWidgetWidth(widget))
      );

      compatibleGroup.forEach((widget) => {
        const index = nextWidgets.findIndex((item) => item.id === widget.id);
        if (index === -1) return;

        const currentWidth = this.getWidgetWidth(nextWidgets[index]);
        const constraints = this.getWidgetConstraints(nextWidgets[index], context);

        const nextWidth = this.clamp(
          targetWidth,
          constraints.minWidth,
          constraints.maxWidth
        );

        if (Math.abs(nextWidth - currentWidth) <= this.options.resizeTolerance) {
          return;
        }

        operations.push({
          type: 'EQUALIZE_WIDTH',
          widgetId: widget.id,
          from: currentWidth,
          to: nextWidth,
        });

        nextWidgets[index] = this.updateWidgetSize(
          nextWidgets[index],
          nextWidth,
          this.getWidgetHeight(nextWidgets[index])
        );
      });
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  equalizeCompatibleHeights(widgets, context = {}) {
    const groups = this.groupWidgetsByColumn(widgets);
    const operations = [];

    const nextWidgets = widgets.map((widget) => this.cloneWidget(widget));

    groups.forEach((group) => {
      if (group.length < 2) return;

      const compatibleGroup = group.filter((widget) =>
        this.isHeightEqualizationCandidate(widget, context)
      );

      if (compatibleGroup.length < 2) return;

      const targetHeight = this.calculateMedian(
        compatibleGroup.map((widget) => this.getWidgetHeight(widget))
      );

      compatibleGroup.forEach((widget) => {
        const index = nextWidgets.findIndex((item) => item.id === widget.id);
        if (index === -1) return;

        const currentHeight = this.getWidgetHeight(nextWidgets[index]);
        const constraints = this.getWidgetConstraints(nextWidgets[index], context);

        const nextHeight = this.clamp(
          targetHeight,
          constraints.minHeight,
          constraints.maxHeight
        );

        if (Math.abs(nextHeight - currentHeight) <= this.options.resizeTolerance) {
          return;
        }

        operations.push({
          type: 'EQUALIZE_HEIGHT',
          widgetId: widget.id,
          from: currentHeight,
          to: nextHeight,
        });

        nextWidgets[index] = this.updateWidgetSize(
          nextWidgets[index],
          this.getWidgetWidth(nextWidgets[index]),
          nextHeight
        );
      });
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  normalizeWidgetSize(widget, context = {}) {
    const constraints = this.getWidgetConstraints(widget, context);

    const width = this.clamp(
      Math.round(this.getWidgetWidth(widget)),
      constraints.minWidth,
      constraints.maxWidth
    );

    const height = this.clamp(
      Math.round(this.getWidgetHeight(widget)),
      constraints.minHeight,
      constraints.maxHeight
    );

    return this.updateWidgetSize(widget, width, height);
  }

  getWidgetConstraints(widget, context = {}) {
    const widgetConstraints = widget.constraints || widget.sizeConstraints || {};
    const contextConstraints =
      context.widgetConstraints?.[widget.id] ||
      context.widgetConstraints?.[widget.type] ||
      {};

    return {
      minWidth:
        contextConstraints.minWidth ||
        widgetConstraints.minWidth ||
        widget.minWidth ||
        this.options.minWidth,

      minHeight:
        contextConstraints.minHeight ||
        widgetConstraints.minHeight ||
        widget.minHeight ||
        this.options.minHeight,

      maxWidth:
        contextConstraints.maxWidth ||
        widgetConstraints.maxWidth ||
        widget.maxWidth ||
        this.options.maxWidth,

      maxHeight:
        contextConstraints.maxHeight ||
        widgetConstraints.maxHeight ||
        widget.maxHeight ||
        this.options.maxHeight,
    };
  }

  getWidgets(layout = {}) {
    if (Array.isArray(layout)) return layout;
    if (Array.isArray(layout.widgets)) return layout.widgets;
    if (Array.isArray(layout.items)) return layout.items;
    if (Array.isArray(layout.children)) return layout.children;
    return [];
  }

  applyWidgetsToLayout(layout, widgets) {
    if (Array.isArray(layout)) {
      return widgets;
    }

    if (Array.isArray(layout.widgets)) {
      return {
        ...layout,
        widgets,
      };
    }

    if (Array.isArray(layout.items)) {
      return {
        ...layout,
        items: widgets,
      };
    }

    if (Array.isArray(layout.children)) {
      return {
        ...layout,
        children: widgets,
      };
    }

    return {
      ...layout,
      widgets,
    };
  }

  getContainer(layout = {}, context = {}) {
    const container = context.container || layout.container || {};

    return {
      width:
        container.width ||
        layout.width ||
        context.containerWidth ||
        context.width ||
        null,

      height:
        container.height ||
        layout.height ||
        context.containerHeight ||
        context.height ||
        null,
    };
  }

  getContainerPadding(context = {}) {
    return context.containerPadding ?? this.options.containerPadding;
  }

  getLayoutBounds(widgets) {
    if (!widgets.length) {
      return {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        right: 0,
        bottom: 0,
      };
    }

    const left = Math.min(...widgets.map((widget) => this.getWidgetX(widget)));
    const top = Math.min(...widgets.map((widget) => this.getWidgetY(widget)));
    const right = Math.max(
      ...widgets.map((widget) => this.getWidgetX(widget) + this.getWidgetWidth(widget))
    );
    const bottom = Math.max(
      ...widgets.map((widget) => this.getWidgetY(widget) + this.getWidgetHeight(widget))
    );

    return {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
      right,
      bottom,
    };
  }

  groupWidgetsByRow(widgets) {
    const sorted = [...widgets].sort(
      (a, b) => this.getWidgetY(a) - this.getWidgetY(b)
    );

    const rows = [];

    sorted.forEach((widget) => {
      const y = this.getWidgetY(widget);
      const row = rows.find((group) => {
        const referenceY = this.getWidgetY(group[0]);
        return Math.abs(referenceY - y) <= this.options.resizeTolerance * 2;
      });

      if (row) {
        row.push(widget);
      } else {
        rows.push([widget]);
      }
    });

    return rows;
  }

  groupWidgetsByColumn(widgets) {
    const sorted = [...widgets].sort(
      (a, b) => this.getWidgetX(a) - this.getWidgetX(b)
    );

    const columns = [];

    sorted.forEach((widget) => {
      const x = this.getWidgetX(widget);
      const column = columns.find((group) => {
        const referenceX = this.getWidgetX(group[0]);
        return Math.abs(referenceX - x) <= this.options.resizeTolerance * 2;
      });

      if (column) {
        column.push(widget);
      } else {
        columns.push([widget]);
      }
    });

    return columns;
  }

  isWidthEqualizationCandidate(widget, context = {}) {
    if (widget.locked || widget.lockSize || widget.sizeLocked) return false;
    if (widget.disableSizeOptimization) return false;
    if (context.lockedWidgetIds?.includes(widget.id)) return false;
    return true;
  }

  isHeightEqualizationCandidate(widget, context = {}) {
    if (widget.locked || widget.lockSize || widget.sizeLocked) return false;
    if (widget.disableSizeOptimization) return false;
    if (context.lockedWidgetIds?.includes(widget.id)) return false;
    return true;
  }

  shouldPreserveAspectRatio(widget, context = {}) {
    if (typeof widget.preserveAspectRatio === 'boolean') {
      return widget.preserveAspectRatio;
    }

    if (typeof context.preserveAspectRatio === 'boolean') {
      return context.preserveAspectRatio;
    }

    return this.options.preserveAspectRatio;
  }

  updateWidgetSize(widget, width, height) {
    const nextWidget = {
      ...widget,
      width,
      height,
    };

    if (widget.position && typeof widget.position === 'object') {
      nextWidget.position = {
        ...widget.position,
        width,
        height,
      };
    }

    if (widget.size && typeof widget.size === 'object') {
      nextWidget.size = {
        ...widget.size,
        width,
        height,
      };
    }

    if (widget.layout && typeof widget.layout === 'object') {
      nextWidget.layout = {
        ...widget.layout,
        width,
        height,
      };
    }

    return nextWidget;
  }

  getWidgetX(widget) {
    return (
      widget.x ??
      widget.left ??
      widget.position?.x ??
      widget.position?.left ??
      widget.layout?.x ??
      widget.layout?.left ??
      0
    );
  }

  getWidgetY(widget) {
    return (
      widget.y ??
      widget.top ??
      widget.position?.y ??
      widget.position?.top ??
      widget.layout?.y ??
      widget.layout?.top ??
      0
    );
  }

  getWidgetWidth(widget) {
    return (
      widget.width ??
      widget.w ??
      widget.size?.width ??
      widget.position?.width ??
      widget.layout?.width ??
      widget.layout?.w ??
      this.options.defaultWidth
    );
  }

  getWidgetHeight(widget) {
    return (
      widget.height ??
      widget.h ??
      widget.size?.height ??
      widget.position?.height ??
      widget.layout?.height ??
      widget.layout?.h ??
      this.options.defaultHeight
    );
  }

  calculateMedian(values) {
    if (!values.length) return 0;

    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return Math.round((sorted[middle - 1] + sorted[middle]) / 2);
    }

    return sorted[middle];
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  cloneWidget(widget) {
    return {
      ...widget,
      position:
        widget.position && typeof widget.position === 'object'
          ? { ...widget.position }
          : widget.position,
      size:
        widget.size && typeof widget.size === 'object'
          ? { ...widget.size }
          : widget.size,
      layout:
        widget.layout && typeof widget.layout === 'object'
          ? { ...widget.layout }
          : widget.layout,
      constraints:
        widget.constraints && typeof widget.constraints === 'object'
          ? { ...widget.constraints }
          : widget.constraints,
      sizeConstraints:
        widget.sizeConstraints && typeof widget.sizeConstraints === 'object'
          ? { ...widget.sizeConstraints }
          : widget.sizeConstraints,
    };
  }

  createResult(layout, operations = [], metadata = {}) {
    return {
      layout,
      operations,
      metadata: {
        timestamp: new Date().toISOString(),
        ...metadata,
      },
    };
  }
}

export default SizeOptimizer;