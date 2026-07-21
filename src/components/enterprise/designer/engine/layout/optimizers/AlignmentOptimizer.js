/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * File:
 * src/components/enterprise/designer/engine/layout/optimizers/AlignmentOptimizer.js
 *
 * Enterprise-grade widget alignment optimization engine.
 */

export default class AlignmentOptimizer {
  constructor(config = {}) {
    this.config = {
      tolerance: 6,
      snapTolerance: 12,
      minGroupSize: 2,
      axis: 'both',
      strategy: 'nearest',
      preserveOrder: true,
      preserveContainerBounds: true,
      alignToContainer: true,
      containerPadding: 24,
      enableEdgeAlignment: true,
      enableCenterAlignment: true,
      enableBaselineAlignment: true,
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
      const result = this.optimizeHorizontalAlignment(
        optimizedWidgets,
        normalizedContainer,
        settings
      );

      optimizedWidgets = result.widgets;
      operations.push(...result.operations);
    }

    if (settings.axis === 'y' || settings.axis === 'vertical' || settings.axis === 'both') {
      const result = this.optimizeVerticalAlignment(
        optimizedWidgets,
        normalizedContainer,
        settings
      );

      optimizedWidgets = result.widgets;
      operations.push(...result.operations);
    }

    optimizedWidgets = this.restoreWidgetShape(widgets, optimizedWidgets);

    const score = this.calculateAlignmentScore(
      optimizedWidgets,
      normalizedContainer,
      settings
    );

    return this.createResult(
      optimizedWidgets,
      operations,
      score,
      operations.length > 0
    );
  }

  optimizeHorizontalAlignment(widgets, container, settings) {
    let nextWidgets = widgets.map((widget) => ({ ...widget }));
    const operations = [];

    const candidates = this.buildHorizontalAlignmentCandidates(
      nextWidgets,
      container,
      settings
    );

    const groups = this.detectAlignmentGroups(
      nextWidgets,
      candidates,
      'x',
      settings
    );

    groups.forEach((group) => {
      if (group.widgets.length < settings.minGroupSize) return;

      group.widgets.forEach((widget) => {
        const currentX = this.getX(widget);
        const targetX = this.resolveHorizontalTarget(widget, group, settings);
        const boundedX = settings.preserveContainerBounds
          ? this.clampHorizontal(widget, targetX, container, settings)
          : targetX;

        const delta = boundedX - currentX;

        if (Math.abs(delta) > settings.tolerance) {
          nextWidgets = this.moveWidget(nextWidgets, widget.id, { x: boundedX });

          operations.push(
            this.createOperation('horizontal-alignment', widget.id, {
              from: currentX,
              to: boundedX,
              delta,
              alignmentType: group.type,
              alignmentValue: group.value,
              confidence: group.confidence,
            })
          );
        }
      });
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  optimizeVerticalAlignment(widgets, container, settings) {
    let nextWidgets = widgets.map((widget) => ({ ...widget }));
    const operations = [];

    const candidates = this.buildVerticalAlignmentCandidates(
      nextWidgets,
      container,
      settings
    );

    const groups = this.detectAlignmentGroups(
      nextWidgets,
      candidates,
      'y',
      settings
    );

    groups.forEach((group) => {
      if (group.widgets.length < settings.minGroupSize) return;

      group.widgets.forEach((widget) => {
        const currentY = this.getY(widget);
        const targetY = this.resolveVerticalTarget(widget, group, settings);
        const boundedY = settings.preserveContainerBounds
          ? this.clampVertical(widget, targetY, container, settings)
          : targetY;

        const delta = boundedY - currentY;

        if (Math.abs(delta) > settings.tolerance) {
          nextWidgets = this.moveWidget(nextWidgets, widget.id, { y: boundedY });

          operations.push(
            this.createOperation('vertical-alignment', widget.id, {
              from: currentY,
              to: boundedY,
              delta,
              alignmentType: group.type,
              alignmentValue: group.value,
              confidence: group.confidence,
            })
          );
        }
      });
    });

    return {
      widgets: nextWidgets,
      operations,
    };
  }

  buildHorizontalAlignmentCandidates(widgets, container, settings) {
    const candidates = [];

    widgets.forEach((widget) => {
      if (settings.enableEdgeAlignment) {
        candidates.push({
          type: 'left',
          value: this.getX(widget),
          sourceWidgetId: widget.id,
        });

        candidates.push({
          type: 'right',
          value: this.getRight(widget),
          sourceWidgetId: widget.id,
        });
      }

      if (settings.enableCenterAlignment) {
        candidates.push({
          type: 'center-x',
          value: this.getCenterX(widget),
          sourceWidgetId: widget.id,
        });
      }
    });

    if (settings.alignToContainer) {
      const containerX = this.getContainerX(container);
      const containerWidth = this.getContainerWidth(container);
      const left = containerX + settings.containerPadding;
      const right = containerX + containerWidth - settings.containerPadding;
      const center = containerX + containerWidth / 2;

      candidates.push({ type: 'container-left', value: left, sourceWidgetId: null });
      candidates.push({ type: 'container-right', value: right, sourceWidgetId: null });
      candidates.push({ type: 'container-center-x', value: center, sourceWidgetId: null });
    }

    return this.deduplicateCandidates(candidates, settings);
  }

  buildVerticalAlignmentCandidates(widgets, container, settings) {
    const candidates = [];

    widgets.forEach((widget) => {
      if (settings.enableEdgeAlignment) {
        candidates.push({
          type: 'top',
          value: this.getY(widget),
          sourceWidgetId: widget.id,
        });

        candidates.push({
          type: 'bottom',
          value: this.getBottom(widget),
          sourceWidgetId: widget.id,
        });
      }

      if (settings.enableCenterAlignment) {
        candidates.push({
          type: 'center-y',
          value: this.getCenterY(widget),
          sourceWidgetId: widget.id,
        });
      }

      if (settings.enableBaselineAlignment) {
        candidates.push({
          type: 'baseline',
          value: this.getBaseline(widget),
          sourceWidgetId: widget.id,
        });
      }
    });

    if (settings.alignToContainer) {
      const containerY = this.getContainerY(container);
      const containerHeight = this.getContainerHeight(container);
      const top = containerY + settings.containerPadding;
      const bottom = containerY + containerHeight - settings.containerPadding;
      const center = containerY + containerHeight / 2;

      candidates.push({ type: 'container-top', value: top, sourceWidgetId: null });
      candidates.push({ type: 'container-bottom', value: bottom, sourceWidgetId: null });
      candidates.push({ type: 'container-center-y', value: center, sourceWidgetId: null });
    }

    return this.deduplicateCandidates(candidates, settings);
  }

  detectAlignmentGroups(widgets, candidates, axis, settings) {
    const groups = [];

    candidates.forEach((candidate) => {
      const alignedWidgets = widgets.filter((widget) => {
        const comparableValues = axis === 'x'
          ? this.getHorizontalComparableValues(widget, settings)
          : this.getVerticalComparableValues(widget, settings);

        return comparableValues.some((item) => {
          return Math.abs(item.value - candidate.value) <= settings.snapTolerance;
        });
      });

      if (alignedWidgets.length >= settings.minGroupSize) {
        groups.push({
          type: candidate.type,
          value: candidate.value,
          widgets: alignedWidgets,
          confidence: this.calculateGroupConfidence(
            alignedWidgets,
            candidate,
            axis,
            settings
          ),
        });
      }
    });

    return this.selectBestGroups(groups, settings);
  }

  getHorizontalComparableValues(widget, settings) {
    const values = [];

    if (settings.enableEdgeAlignment) {
      values.push({ type: 'left', value: this.getX(widget) });
      values.push({ type: 'right', value: this.getRight(widget) });
    }

    if (settings.enableCenterAlignment) {
      values.push({ type: 'center-x', value: this.getCenterX(widget) });
    }

    return values;
  }

  getVerticalComparableValues(widget, settings) {
    const values = [];

    if (settings.enableEdgeAlignment) {
      values.push({ type: 'top', value: this.getY(widget) });
      values.push({ type: 'bottom', value: this.getBottom(widget) });
    }

    if (settings.enableCenterAlignment) {
      values.push({ type: 'center-y', value: this.getCenterY(widget) });
    }

    if (settings.enableBaselineAlignment) {
      values.push({ type: 'baseline', value: this.getBaseline(widget) });
    }

    return values;
  }

  selectBestGroups(groups, settings) {
    const sorted = [...groups].sort((a, b) => {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      return b.widgets.length - a.widgets.length;
    });

    const selectedGroups = [];
    const assignedWidgetIds = new Set();

    sorted.forEach((group) => {
      const groupWidgetIds = group.widgets.map((widget) => widget.id);
      const hasOverlap = groupWidgetIds.some((id) => assignedWidgetIds.has(id));

      if (!hasOverlap) {
        selectedGroups.push(group);
        groupWidgetIds.forEach((id) => assignedWidgetIds.add(id));
      }
    });

    return selectedGroups;
  }

  resolveHorizontalTarget(widget, group, settings) {
    if (
      group.type === 'left' ||
      group.type === 'container-left'
    ) {
      return group.value;
    }

    if (
      group.type === 'right' ||
      group.type === 'container-right'
    ) {
      return group.value - this.getWidth(widget);
    }

    if (
      group.type === 'center-x' ||
      group.type === 'container-center-x'
    ) {
      return group.value - this.getWidth(widget) / 2;
    }

    return this.getX(widget);
  }

  resolveVerticalTarget(widget, group, settings) {
    if (
      group.type === 'top' ||
      group.type === 'container-top'
    ) {
      return group.value;
    }

    if (
      group.type === 'bottom' ||
      group.type === 'container-bottom'
    ) {
      return group.value - this.getHeight(widget);
    }

    if (
      group.type === 'center-y' ||
      group.type === 'container-center-y'
    ) {
      return group.value - this.getHeight(widget) / 2;
    }

    if (group.type === 'baseline') {
      return group.value - this.getBaselineOffset(widget);
    }

    return this.getY(widget);
  }

  calculateGroupConfidence(widgets, candidate, axis, settings) {
    if (!widgets.length) return 0;

    const distances = widgets.map((widget) => {
      const values = axis === 'x'
        ? this.getHorizontalComparableValues(widget, settings)
        : this.getVerticalComparableValues(widget, settings);

      const nearest = values.reduce((best, current) => {
        const distance = Math.abs(current.value - candidate.value);

        if (!best || distance < best.distance) {
          return {
            ...current,
            distance,
          };
        }

        return best;
      }, null);

      return nearest ? nearest.distance : settings.snapTolerance;
    });

    const averageDistance = this.getAverage(distances);
    const distanceScore = 1 - this.clamp(averageDistance / settings.snapTolerance, 0, 1);
    const sizeScore = this.clamp(widgets.length / 6, 0, 1);

    return Number(((distanceScore * 0.7 + sizeScore * 0.3) * 100).toFixed(2));
  }

  calculateAlignmentScore(widgets, container, settings) {
    if (!Array.isArray(widgets) || widgets.length <= 1) {
      return 100;
    }

    const horizontalScore = this.calculateAxisAlignmentScore(widgets, 'x', settings);
    const verticalScore = this.calculateAxisAlignmentScore(widgets, 'y', settings);

    if (settings.axis === 'x' || settings.axis === 'horizontal') {
      return horizontalScore;
    }

    if (settings.axis === 'y' || settings.axis === 'vertical') {
      return verticalScore;
    }

    return Math.round((horizontalScore + verticalScore) / 2);
  }

  calculateAxisAlignmentScore(widgets, axis, settings) {
    const values = widgets.flatMap((widget) => {
      return axis === 'x'
        ? this.getHorizontalComparableValues(widget, settings).map((item) => item.value)
        : this.getVerticalComparableValues(widget, settings).map((item) => item.value);
    });

    const clusters = this.clusterValues(values, settings.snapTolerance);

    if (clusters.length === 0) return 100;

    const alignedClusters = clusters.filter((cluster) => cluster.count >= settings.minGroupSize);
    const alignedWeight = alignedClusters.reduce((sum, cluster) => sum + cluster.count, 0);
    const totalWeight = clusters.reduce((sum, cluster) => sum + cluster.count, 0);

    const alignmentRatio = totalWeight === 0 ? 1 : alignedWeight / totalWeight;

    return this.clamp(Math.round(alignmentRatio * 100), 0, 100);
  }

  clusterValues(values, tolerance) {
    const sortedValues = values
      .filter((value) => Number.isFinite(value))
      .sort((a, b) => a - b);

    const clusters = [];

    sortedValues.forEach((value) => {
      const targetCluster = clusters.find((cluster) => {
        return Math.abs(cluster.average - value) <= tolerance;
      });

      if (targetCluster) {
        targetCluster.values.push(value);
        targetCluster.count = targetCluster.values.length;
        targetCluster.average = this.getAverage(targetCluster.values);
      } else {
        clusters.push({
          average: value,
          values: [value],
          count: 1,
        });
      }
    });

    return clusters;
  }

  deduplicateCandidates(candidates, settings) {
    const clusters = this.clusterCandidates(candidates, settings.tolerance);

    return clusters.map((cluster) => {
      const prioritized = [...cluster.items].sort((a, b) => {
        const aContainer = a.type.startsWith('container') ? 1 : 0;
        const bContainer = b.type.startsWith('container') ? 1 : 0;

        if (bContainer !== aContainer) return bContainer - aContainer;

        return Math.abs(a.value - cluster.average) - Math.abs(b.value - cluster.average);
      });

      return {
        ...prioritized[0],
        value: cluster.average,
      };
    });
  }

  clusterCandidates(candidates, tolerance) {
    const sorted = [...candidates]
      .filter((candidate) => Number.isFinite(candidate.value))
      .sort((a, b) => a.value - b.value);

    const clusters = [];

    sorted.forEach((candidate) => {
      const targetCluster = clusters.find((cluster) => {
        return Math.abs(cluster.average - candidate.value) <= tolerance;
      });

      if (targetCluster) {
        targetCluster.items.push(candidate);
        targetCluster.average = this.getAverage(
          targetCluster.items.map((item) => item.value)
        );
      } else {
        clusters.push({
          average: candidate.value,
          items: [candidate],
        });
      }
    });

    return clusters;
  }

  clampHorizontal(widget, x, container, settings) {
    const minX = this.getContainerX(container) + settings.containerPadding;
    const maxX =
      this.getContainerX(container) +
      this.getContainerWidth(container) -
      settings.containerPadding -
      this.getWidth(widget);

    return this.clamp(x, minX, maxX);
  }

  clampVertical(widget, y, container, settings) {
    const minY = this.getContainerY(container) + settings.containerPadding;
    const maxY =
      this.getContainerY(container) +
      this.getContainerHeight(container) -
      settings.containerPadding -
      this.getHeight(widget);

    return this.clamp(y, minY, maxY);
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
        bounds.width + settings.containerPadding * 2,
        1200
      ),
      height: this.resolveNumber(
        container.height,
        container.h,
        container.size?.height,
        bounds.height + settings.containerPadding * 2,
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

  getCenterX(widget) {
    return this.getX(widget) + this.getWidth(widget) / 2;
  }

  getCenterY(widget) {
    return this.getY(widget) + this.getHeight(widget) / 2;
  }

  getBaseline(widget) {
    return this.getY(widget) + this.getBaselineOffset(widget);
  }

  getBaselineOffset(widget) {
    return this.resolveNumber(
      widget.baselineOffset,
      widget.typography?.baselineOffset,
      widget.layout?.baselineOffset,
      this.getHeight(widget) * 0.78
    );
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
      optimizer: 'AlignmentOptimizer',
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