/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * File:
 * src/components/enterprise/designer/engine/layout/optimizers/GapOptimizer.js
 *
 * Enterprise-grade gap optimization engine.
 */

export default class GapOptimizer {
  constructor(config = {}) {
    this.config = {
      minGap: 8,
      preferredGap: 16,
      maxGap: 32,
      tolerance: 2,
      axis: 'both',
      preserveOrder: true,
      preserveContainerBounds: true,
      allowContainerResize: false,
      resizePadding: 24,
      ...config,
    };
  }

  optimize(widgets = [], container = {}, options = {}) {
    const settings = this.mergeSettings(options);

    if (!Array.isArray(widgets) || widgets.length === 0) {
      return this.createResult(widgets, [], 100, false);
    }

    const normalizedWidgets = this.normalizeWidgets(widgets);
    const normalizedContainer = this.normalizeContainer(container, normalizedWidgets, settings);

    let optimizedWidgets = normalizedWidgets.map((widget) => ({ ...widget }));
    const operations = [];

    if (settings.axis === 'x' || settings.axis === 'horizontal' || settings.axis === 'both') {
      const result = this.optimizeHorizontalGaps(
        optimizedWidgets,
        normalizedContainer,
        settings
      );

      optimizedWidgets = result.widgets;
      operations.push(...result.operations);
    }

    if (settings.axis === 'y' || settings.axis === 'vertical' || settings.axis === 'both') {
      const result = this.optimizeVerticalGaps(
        optimizedWidgets,
        normalizedContainer,
        settings
      );

      optimizedWidgets = result.widgets;
      operations.push(...result.operations);
    }

    optimizedWidgets = this.restoreWidgetShape(widgets, optimizedWidgets);

    const score = this.calculateGapScore(optimizedWidgets, normalizedContainer, settings);

    return this.createResult(
      optimizedWidgets,
      operations,
      score,
      operations.length > 0
    );
  }

  optimizeHorizontalGaps(widgets, container, settings) {
    const rows = this.groupWidgetsByRows(widgets, settings);
    const operations = [];
    let nextWidgets = widgets.map((widget) => ({ ...widget }));

    rows.forEach((row) => {
      if (row.length <= 1) return;

      const sorted = this.sortByX(row);
      const availableWidth = this.getContainerWidth(container);
      const rowStart = this.getContainerX(container) + settings.resizePadding;
      const rowEnd = this.getContainerX(container) + availableWidth - settings.resizePadding;

      const totalWidgetWidth = sorted.reduce(
        (sum, widget) => sum + this.getWidth(widget),
        0
      );

      const gapCount = sorted.length - 1;
      const currentSpan =
        this.getRight(sorted[sorted.length - 1]) - this.getX(sorted[0]);

      const targetGap = this.calculateTargetGap(
        totalWidgetWidth,
        rowEnd - rowStart,
        gapCount,
        settings
      );

      let cursor = settings.preserveContainerBounds
        ? Math.max(rowStart, this.getX(sorted[0]))
        : this.getX(sorted[0]);

      if (settings.preserveOrder) {
        sorted.forEach((widget, index) => {
          if (index === 0) {
            cursor = this.getX(widget);
            return;
          }

          const previous = sorted[index - 1];
          const desiredX = this.getRight(previous) + targetGap;
          const delta = desiredX - this.getX(widget);

          if (Math.abs(delta) > settings.tolerance) {
            nextWidgets = this.moveWidget(nextWidgets, widget.id, {
              x: desiredX,
            });

            sorted[index] = {
              ...widget,
              x: desiredX,
            };

            operations.push(
              this.createOperation('horizontal-gap', widget.id, {
                from: this.getX(widget),
                to: desiredX,
                delta,
                targetGap,
              })
            );
          }
        });
      } else {
        sorted.forEach((widget, index) => {
          const desiredX = cursor;
          const delta = desiredX - this.getX(widget);

          if (Math.abs(delta) > settings.tolerance) {
            nextWidgets = this.moveWidget(nextWidgets, widget.id, {
              x: desiredX,
            });

            operations.push(
              this.createOperation('horizontal-distribute', widget.id, {
                from: this.getX(widget),
                to: desiredX,
                delta,
                targetGap,
              })
            );
          }

          cursor += this.getWidth(widget) + targetGap;
        });
      }

      if (settings.preserveContainerBounds && currentSpan > rowEnd - rowStart) {
        nextWidgets = this.compressRowWithinBounds(
          nextWidgets,
          sorted,
          container,
          settings,
          operations
        );
      }
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  optimizeVerticalGaps(widgets, container, settings) {
    const columns = this.groupWidgetsByColumns(widgets, settings);
    const operations = [];
    let nextWidgets = widgets.map((widget) => ({ ...widget }));

    columns.forEach((column) => {
      if (column.length <= 1) return;

      const sorted = this.sortByY(column);
      const availableHeight = this.getContainerHeight(container);
      const columnStart = this.getContainerY(container) + settings.resizePadding;
      const columnEnd = this.getContainerY(container) + availableHeight - settings.resizePadding;

      const totalWidgetHeight = sorted.reduce(
        (sum, widget) => sum + this.getHeight(widget),
        0
      );

      const gapCount = sorted.length - 1;

      const targetGap = this.calculateTargetGap(
        totalWidgetHeight,
        columnEnd - columnStart,
        gapCount,
        settings
      );

      let cursor = settings.preserveContainerBounds
        ? Math.max(columnStart, this.getY(sorted[0]))
        : this.getY(sorted[0]);

      if (settings.preserveOrder) {
        sorted.forEach((widget, index) => {
          if (index === 0) {
            cursor = this.getY(widget);
            return;
          }

          const previous = sorted[index - 1];
          const desiredY = this.getBottom(previous) + targetGap;
          const delta = desiredY - this.getY(widget);

          if (Math.abs(delta) > settings.tolerance) {
            nextWidgets = this.moveWidget(nextWidgets, widget.id, {
              y: desiredY,
            });

            sorted[index] = {
              ...widget,
              y: desiredY,
            };

            operations.push(
              this.createOperation('vertical-gap', widget.id, {
                from: this.getY(widget),
                to: desiredY,
                delta,
                targetGap,
              })
            );
          }
        });
      } else {
        sorted.forEach((widget) => {
          const desiredY = cursor;
          const delta = desiredY - this.getY(widget);

          if (Math.abs(delta) > settings.tolerance) {
            nextWidgets = this.moveWidget(nextWidgets, widget.id, {
              y: desiredY,
            });

            operations.push(
              this.createOperation('vertical-distribute', widget.id, {
                from: this.getY(widget),
                to: desiredY,
                delta,
                targetGap,
              })
            );
          }

          cursor += this.getHeight(widget) + targetGap;
        });
      }

      if (settings.preserveContainerBounds) {
        nextWidgets = this.compressColumnWithinBounds(
          nextWidgets,
          sorted,
          container,
          settings,
          operations
        );
      }
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  calculateTargetGap(totalSize, availableSize, gapCount, settings) {
    if (gapCount <= 0) return 0;

    const availableGap = (availableSize - totalSize) / gapCount;

    if (!Number.isFinite(availableGap)) {
      return settings.preferredGap;
    }

    return this.clamp(
      availableGap,
      settings.minGap,
      settings.maxGap
    );
  }

  groupWidgetsByRows(widgets, settings) {
    const sorted = this.sortByY(widgets);
    const rows = [];

    sorted.forEach((widget) => {
      const widgetCenterY = this.getY(widget) + this.getHeight(widget) / 2;

      let targetRow = rows.find((row) => {
        const rowCenterY = this.getAverage(
          row.map((item) => this.getY(item) + this.getHeight(item) / 2)
        );

        return Math.abs(rowCenterY - widgetCenterY) <= this.getRowTolerance(row, settings);
      });

      if (!targetRow) {
        targetRow = [];
        rows.push(targetRow);
      }

      targetRow.push(widget);
    });

    return rows.map((row) => this.sortByX(row));
  }

  groupWidgetsByColumns(widgets, settings) {
    const sorted = this.sortByX(widgets);
    const columns = [];

    sorted.forEach((widget) => {
      const widgetCenterX = this.getX(widget) + this.getWidth(widget) / 2;

      let targetColumn = columns.find((column) => {
        const columnCenterX = this.getAverage(
          column.map((item) => this.getX(item) + this.getWidth(item) / 2)
        );

        return Math.abs(columnCenterX - widgetCenterX) <= this.getColumnTolerance(column, settings);
      });

      if (!targetColumn) {
        targetColumn = [];
        columns.push(targetColumn);
      }

      targetColumn.push(widget);
    });

    return columns.map((column) => this.sortByY(column));
  }

  compressRowWithinBounds(widgets, row, container, settings, operations) {
    const containerX = this.getContainerX(container);
    const containerRight = containerX + this.getContainerWidth(container);
    const maxRight = containerRight - settings.resizePadding;

    const sorted = this.sortByX(row);
    const last = sorted[sorted.length - 1];

    if (!last || this.getRight(last) <= maxRight) {
      return widgets;
    }

    const overflow = this.getRight(last) - maxRight;
    const movableWidgets = sorted.slice(1);

    if (movableWidgets.length === 0) {
      return widgets;
    }

    const shiftPerWidget = overflow / movableWidgets.length;
    let nextWidgets = widgets.map((widget) => ({ ...widget }));

    movableWidgets.forEach((widget, index) => {
      const shift = shiftPerWidget * (index + 1);
      const desiredX = this.getX(widget) - shift;

      nextWidgets = this.moveWidget(nextWidgets, widget.id, {
        x: desiredX,
      });

      operations.push(
        this.createOperation('horizontal-bound-compression', widget.id, {
          from: this.getX(widget),
          to: desiredX,
          delta: -shift,
          overflow,
        })
      );
    });

    return nextWidgets;
  }

  compressColumnWithinBounds(widgets, column, container, settings, operations) {
    const containerY = this.getContainerY(container);
    const containerBottom = containerY + this.getContainerHeight(container);
    const maxBottom = containerBottom - settings.resizePadding;

    const sorted = this.sortByY(column);
    const last = sorted[sorted.length - 1];

    if (!last || this.getBottom(last) <= maxBottom) {
      return widgets;
    }

    const overflow = this.getBottom(last) - maxBottom;
    const movableWidgets = sorted.slice(1);

    if (movableWidgets.length === 0) {
      return widgets;
    }

    const shiftPerWidget = overflow / movableWidgets.length;
    let nextWidgets = widgets.map((widget) => ({ ...widget }));

    movableWidgets.forEach((widget, index) => {
      const shift = shiftPerWidget * (index + 1);
      const desiredY = this.getY(widget) - shift;

      nextWidgets = this.moveWidget(nextWidgets, widget.id, {
        y: desiredY,
      });

      operations.push(
        this.createOperation('vertical-bound-compression', widget.id, {
          from: this.getY(widget),
          to: desiredY,
          delta: -shift,
          overflow,
        })
      );
    });

    return nextWidgets;
  }

  calculateGapScore(widgets, container, settings) {
    if (!Array.isArray(widgets) || widgets.length <= 1) {
      return 100;
    }

    const horizontalScore = this.calculateAxisGapScore(
      this.groupWidgetsByRows(widgets, settings),
      'x',
      settings
    );

    const verticalScore = this.calculateAxisGapScore(
      this.groupWidgetsByColumns(widgets, settings),
      'y',
      settings
    );

    if (settings.axis === 'x' || settings.axis === 'horizontal') {
      return horizontalScore;
    }

    if (settings.axis === 'y' || settings.axis === 'vertical') {
      return verticalScore;
    }

    return Math.round((horizontalScore + verticalScore) / 2);
  }

  calculateAxisGapScore(groups, axis, settings) {
    const gaps = [];

    groups.forEach((group) => {
      if (group.length <= 1) return;

      const sorted = axis === 'x' ? this.sortByX(group) : this.sortByY(group);

      for (let index = 1; index < sorted.length; index += 1) {
        const previous = sorted[index - 1];
        const current = sorted[index];

        const gap =
          axis === 'x'
            ? this.getX(current) - this.getRight(previous)
            : this.getY(current) - this.getBottom(previous);

        gaps.push(gap);
      }
    });

    if (gaps.length === 0) {
      return 100;
    }

    const invalidGaps = gaps.filter(
      (gap) => gap < settings.minGap || gap > settings.maxGap
    );

    const averageGap = this.getAverage(gaps);
    const deviation = this.getAverage(
      gaps.map((gap) => Math.abs(gap - averageGap))
    );

    const invalidPenalty = invalidGaps.length * 12;
    const deviationPenalty = Math.min(40, deviation * 2);

    return this.clamp(
      Math.round(100 - invalidPenalty - deviationPenalty),
      0,
      100
    );
  }

  moveWidget(widgets, widgetId, position = {}) {
    return widgets.map((widget) => {
      if (widget.id !== widgetId) return widget;

      return {
        ...widget,
        ...position,
        position: {
          ...(widget.position || {}),
          ...(position.x !== undefined ? { x: position.x } : {}),
          ...(position.y !== undefined ? { y: position.y } : {}),
        },
        layout: {
          ...(widget.layout || {}),
          ...(position.x !== undefined ? { x: position.x } : {}),
          ...(position.y !== undefined ? { y: position.y } : {}),
        },
      };
    });
  }

  normalizeWidgets(widgets) {
    return widgets.map((widget, index) => ({
      ...widget,
      id: widget.id || widget.key || `widget-${index}`,
      x: this.resolveNumber(widget.x, widget.position?.x, widget.layout?.x, 0),
      y: this.resolveNumber(widget.y, widget.position?.y, widget.layout?.y, 0),
      width: this.resolveNumber(
        widget.width,
        widget.w,
        widget.size?.width,
        widget.layout?.width,
        widget.layout?.w,
        240
      ),
      height: this.resolveNumber(
        widget.height,
        widget.h,
        widget.size?.height,
        widget.layout?.height,
        widget.layout?.h,
        160
      ),
    }));
  }

  normalizeContainer(container, widgets, settings) {
    const bounds = this.calculateBounds(widgets);

    return {
      ...container,
      x: this.resolveNumber(container.x, container.position?.x, 0),
      y: this.resolveNumber(container.y, container.position?.y, 0),
      width: this.resolveNumber(
        container.width,
        container.w,
        container.size?.width,
        bounds.width + settings.resizePadding * 2,
        1200
      ),
      height: this.resolveNumber(
        container.height,
        container.h,
        container.size?.height,
        bounds.height + settings.resizePadding * 2,
        800
      ),
    };
  }

  restoreWidgetShape(originalWidgets, optimizedWidgets) {
    return optimizedWidgets.map((optimizedWidget) => {
      const originalWidget = originalWidgets.find(
        (widget) =>
          widget.id === optimizedWidget.id ||
          widget.key === optimizedWidget.id
      );

      if (!originalWidget) {
        return optimizedWidget;
      }

      return {
        ...originalWidget,
        x: optimizedWidget.x,
        y: optimizedWidget.y,
        position: {
          ...(originalWidget.position || {}),
          x: optimizedWidget.x,
          y: optimizedWidget.y,
        },
        layout: {
          ...(originalWidget.layout || {}),
          x: optimizedWidget.x,
          y: optimizedWidget.y,
        },
      };
    });
  }

  calculateBounds(widgets) {
    if (!Array.isArray(widgets) || widgets.length === 0) {
      return {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        right: 0,
        bottom: 0,
      };
    }

    const minX = Math.min(...widgets.map((widget) => this.getX(widget)));
    const minY = Math.min(...widgets.map((widget) => this.getY(widget)));
    const maxRight = Math.max(...widgets.map((widget) => this.getRight(widget)));
    const maxBottom = Math.max(...widgets.map((widget) => this.getBottom(widget)));

    return {
      x: minX,
      y: minY,
      width: maxRight - minX,
      height: maxBottom - minY,
      right: maxRight,
      bottom: maxBottom,
    };
  }

  getRowTolerance(row, settings) {
    if (!row || row.length === 0) {
      return settings.maxGap;
    }

    const averageHeight = this.getAverage(row.map((widget) => this.getHeight(widget)));

    return Math.max(settings.maxGap, averageHeight * 0.35);
  }

  getColumnTolerance(column, settings) {
    if (!column || column.length === 0) {
      return settings.maxGap;
    }

    const averageWidth = this.getAverage(column.map((widget) => this.getWidth(widget)));

    return Math.max(settings.maxGap, averageWidth * 0.35);
  }

  getX(widget) {
    return this.resolveNumber(widget.x, widget.position?.x, widget.layout?.x, 0);
  }

  getY(widget) {
    return this.resolveNumber(widget.y, widget.position?.y, widget.layout?.y, 0);
  }

  getWidth(widget) {
    return this.resolveNumber(
      widget.width,
      widget.w,
      widget.size?.width,
      widget.layout?.width,
      widget.layout?.w,
      240
    );
  }

  getHeight(widget) {
    return this.resolveNumber(
      widget.height,
      widget.h,
      widget.size?.height,
      widget.layout?.height,
      widget.layout?.h,
      160
    );
  }

  getRight(widget) {
    return this.getX(widget) + this.getWidth(widget);
  }

  getBottom(widget) {
    return this.getY(widget) + this.getHeight(widget);
  }

  getContainerX(container) {
    return this.resolveNumber(container.x, container.position?.x, 0);
  }

  getContainerY(container) {
    return this.resolveNumber(container.y, container.position?.y, 0);
  }

  getContainerWidth(container) {
    return this.resolveNumber(container.width, container.w, container.size?.width, 1200);
  }

  getContainerHeight(container) {
    return this.resolveNumber(container.height, container.h, container.size?.height, 800);
  }

  sortByX(widgets) {
    return [...widgets].sort((a, b) => {
      const delta = this.getX(a) - this.getX(b);
      return delta !== 0 ? delta : this.getY(a) - this.getY(b);
    });
  }

  sortByY(widgets) {
    return [...widgets].sort((a, b) => {
      const delta = this.getY(a) - this.getY(b);
      return delta !== 0 ? delta : this.getX(a) - this.getX(b);
    });
  }

  getAverage(values) {
    const validValues = values.filter((value) => Number.isFinite(value));

    if (validValues.length === 0) {
      return 0;
    }

    return validValues.reduce((sum, value) => sum + value, 0) / validValues.length;
  }

  resolveNumber(...values) {
    for (const value of values) {
      const numberValue = Number(value);

      if (Number.isFinite(numberValue)) {
        return numberValue;
      }
    }

    return 0;
  }

  clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  mergeSettings(options = {}) {
    return {
      ...this.config,
      ...options,
    };
  }

  createOperation(type, widgetId, payload = {}) {
    return {
      type,
      widgetId,
      payload,
      timestamp: Date.now(),
    };
  }

  createResult(widgets, operations, score, changed) {
    return {
      optimizer: 'GapOptimizer',
      changed,
      score,
      widgets,
      operations,
      metadata: {
        operationCount: operations.length,
        generatedAt: new Date().toISOString(),
      },
    };
  }
}