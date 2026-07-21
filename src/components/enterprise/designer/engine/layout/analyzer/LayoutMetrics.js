/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * LayoutMetrics
 * ------------------------------------------------------------
 * Enterprise-grade layout metrics calculator.
 *
 * Responsibilities:
 * - Calculate geometry metrics for dashboard layouts
 * - Measure density, gaps, alignment, distribution and balance
 * - Detect spacing inconsistencies
 * - Provide normalized metrics for scoring and optimization engines
 *
 * This module is independent, stateless and does not mutate widgets.
 */

export class LayoutMetrics {
  constructor(config = {}) {
    this.config = {
      defaultWidgetWidth: 240,
      defaultWidgetHeight: 160,
      minWidgetWidth: 80,
      minWidgetHeight: 60,
      alignmentTolerance: 4,
      gapTolerance: 8,
      densityPrecision: 4,
      ...config
    };
  }

  calculate(widgets = [], container = {}) {
    const normalizedWidgets = this.normalizeWidgets(widgets);
    const containerBounds = this.resolveContainerBounds(container, normalizedWidgets);
    const bounds = this.calculateBounds(normalizedWidgets);

    const areaMetrics = this.calculateAreaMetrics(normalizedWidgets, containerBounds, bounds);
    const gapMetrics = this.calculateGapMetrics(normalizedWidgets, containerBounds);
    const alignmentMetrics = this.calculateAlignmentMetrics(normalizedWidgets);
    const distributionMetrics = this.calculateDistributionMetrics(normalizedWidgets);
    const balanceMetrics = this.calculateBalanceMetrics(normalizedWidgets, containerBounds);
    const whitespaceMetrics = this.calculateWhiteSpaceMetrics(normalizedWidgets, containerBounds);
    const overlapMetrics = this.calculateOverlapMetrics(normalizedWidgets);

    return {
      widgetCount: normalizedWidgets.length,
      container: containerBounds,
      bounds,
      area: areaMetrics,
      gaps: gapMetrics,
      alignment: alignmentMetrics,
      distribution: distributionMetrics,
      balance: balanceMetrics,
      whitespace: whitespaceMetrics,
      overlap: overlapMetrics,
      summary: this.createSummary({
        widgets: normalizedWidgets,
        areaMetrics,
        gapMetrics,
        alignmentMetrics,
        distributionMetrics,
        balanceMetrics,
        whitespaceMetrics,
        overlapMetrics
      })
    };
  }

  normalizeWidgets(widgets = []) {
    if (!Array.isArray(widgets)) {
      return [];
    }

    return widgets.map((widget, index) => {
      const x = this.toNumber(widget?.x ?? widget?.position?.x ?? widget?.left, 0);
      const y = this.toNumber(widget?.y ?? widget?.position?.y ?? widget?.top, 0);

      const width = Math.max(
        this.config.minWidgetWidth,
        this.toNumber(widget?.width ?? widget?.size?.width, this.config.defaultWidgetWidth)
      );

      const height = Math.max(
        this.config.minWidgetHeight,
        this.toNumber(widget?.height ?? widget?.size?.height, this.config.defaultWidgetHeight)
      );

      return {
        ...widget,
        id: widget?.id ?? `widget-${index}`,
        x,
        y,
        width,
        height,
        right: x + width,
        bottom: y + height,
        centerX: x + width / 2,
        centerY: y + height / 2,
        area: width * height
      };
    });
  }

  resolveContainerBounds(container = {}, widgets = []) {
    const explicitWidth = this.toNumber(container?.width, null);
    const explicitHeight = this.toNumber(container?.height, null);

    if (explicitWidth !== null && explicitHeight !== null) {
      return {
        x: this.toNumber(container?.x, 0),
        y: this.toNumber(container?.y, 0),
        width: explicitWidth,
        height: explicitHeight,
        right: this.toNumber(container?.x, 0) + explicitWidth,
        bottom: this.toNumber(container?.y, 0) + explicitHeight,
        area: explicitWidth * explicitHeight
      };
    }

    const bounds = this.calculateBounds(widgets);

    const width = explicitWidth ?? Math.max(bounds.right, this.config.defaultWidgetWidth);
    const height = explicitHeight ?? Math.max(bounds.bottom, this.config.defaultWidgetHeight);

    return {
      x: this.toNumber(container?.x, 0),
      y: this.toNumber(container?.y, 0),
      width,
      height,
      right: this.toNumber(container?.x, 0) + width,
      bottom: this.toNumber(container?.y, 0) + height,
      area: width * height
    };
  }

  calculateBounds(widgets = []) {
    if (!widgets.length) {
      return {
        x: 0,
        y: 0,
        right: 0,
        bottom: 0,
        width: 0,
        height: 0,
        area: 0
      };
    }

    const x = Math.min(...widgets.map(widget => widget.x));
    const y = Math.min(...widgets.map(widget => widget.y));
    const right = Math.max(...widgets.map(widget => widget.right));
    const bottom = Math.max(...widgets.map(widget => widget.bottom));
    const width = right - x;
    const height = bottom - y;

    return {
      x,
      y,
      right,
      bottom,
      width,
      height,
      area: width * height
    };
  }

  calculateAreaMetrics(widgets = [], containerBounds = {}, layoutBounds = {}) {
    const widgetArea = widgets.reduce((total, widget) => total + widget.area, 0);
    const containerArea = Math.max(containerBounds.area || 0, 1);
    const layoutArea = Math.max(layoutBounds.area || 0, 1);

    return {
      widgetArea,
      containerArea,
      layoutArea,
      containerDensity: this.round(widgetArea / containerArea),
      layoutDensity: this.round(widgetArea / layoutArea),
      unusedContainerArea: Math.max(containerArea - widgetArea, 0),
      unusedLayoutArea: Math.max(layoutArea - widgetArea, 0)
    };
  }

  calculateGapMetrics(widgets = [], containerBounds = {}) {
    if (widgets.length < 2) {
      return {
        horizontalGaps: [],
        verticalGaps: [],
        averageHorizontalGap: 0,
        averageVerticalGap: 0,
        gapVariance: 0,
        consistency: 1
      };
    }

    const horizontalGaps = [];
    const verticalGaps = [];

    const sortedByX = [...widgets].sort((a, b) => a.x - b.x);
    const sortedByY = [...widgets].sort((a, b) => a.y - b.y);

    for (let i = 0; i < sortedByX.length - 1; i++) {
      const current = sortedByX[i];
      const next = sortedByX[i + 1];

      if (this.rangesOverlap(current.y, current.bottom, next.y, next.bottom)) {
        const gap = next.x - current.right;
        if (gap >= 0) {
          horizontalGaps.push(gap);
        }
      }
    }

    for (let i = 0; i < sortedByY.length - 1; i++) {
      const current = sortedByY[i];
      const next = sortedByY[i + 1];

      if (this.rangesOverlap(current.x, current.right, next.x, next.right)) {
        const gap = next.y - current.bottom;
        if (gap >= 0) {
          verticalGaps.push(gap);
        }
      }
    }

    const allGaps = [...horizontalGaps, ...verticalGaps];
    const averageHorizontalGap = this.average(horizontalGaps);
    const averageVerticalGap = this.average(verticalGaps);
    const gapVariance = this.variance(allGaps);
    const consistency = this.calculateConsistency(allGaps, this.config.gapTolerance);

    return {
      horizontalGaps,
      verticalGaps,
      averageHorizontalGap: this.round(averageHorizontalGap),
      averageVerticalGap: this.round(averageVerticalGap),
      gapVariance: this.round(gapVariance),
      consistency: this.round(consistency),
      containerPadding: this.calculateContainerPadding(widgets, containerBounds)
    };
  }

  calculateAlignmentMetrics(widgets = []) {
    if (widgets.length < 2) {
      return {
        leftAlignedGroups: 0,
        topAlignedGroups: 0,
        rightAlignedGroups: 0,
        bottomAlignedGroups: 0,
        centerXAlignedGroups: 0,
        centerYAlignedGroups: 0,
        alignmentScore: 1
      };
    }

    const leftGroups = this.countAlignedGroups(widgets.map(widget => widget.x));
    const topGroups = this.countAlignedGroups(widgets.map(widget => widget.y));
    const rightGroups = this.countAlignedGroups(widgets.map(widget => widget.right));
    const bottomGroups = this.countAlignedGroups(widgets.map(widget => widget.bottom));
    const centerXGroups = this.countAlignedGroups(widgets.map(widget => widget.centerX));
    const centerYGroups = this.countAlignedGroups(widgets.map(widget => widget.centerY));

    const totalGroups =
      leftGroups +
      topGroups +
      rightGroups +
      bottomGroups +
      centerXGroups +
      centerYGroups;

    const maxPossibleGroups = widgets.length * 6;
    const alignmentScore = Math.min(totalGroups / maxPossibleGroups, 1);

    return {
      leftAlignedGroups: leftGroups,
      topAlignedGroups: topGroups,
      rightAlignedGroups: rightGroups,
      bottomAlignedGroups: bottomGroups,
      centerXAlignedGroups: centerXGroups,
      centerYAlignedGroups: centerYGroups,
      alignmentScore: this.round(alignmentScore)
    };
  }

  calculateDistributionMetrics(widgets = []) {
    if (widgets.length < 2) {
      return {
        horizontalSpread: 0,
        verticalSpread: 0,
        widthVariance: 0,
        heightVariance: 0,
        areaVariance: 0,
        distributionScore: 1
      };
    }

    const horizontalSpread = Math.max(...widgets.map(widget => widget.centerX)) - Math.min(...widgets.map(widget => widget.centerX));
    const verticalSpread = Math.max(...widgets.map(widget => widget.centerY)) - Math.min(...widgets.map(widget => widget.centerY));

    const widthVariance = this.variance(widgets.map(widget => widget.width));
    const heightVariance = this.variance(widgets.map(widget => widget.height));
    const areaVariance = this.variance(widgets.map(widget => widget.area));

    const normalizedVariance = this.normalizeVariance([
      widthVariance,
      heightVariance,
      areaVariance
    ]);

    return {
      horizontalSpread: this.round(horizontalSpread),
      verticalSpread: this.round(verticalSpread),
      widthVariance: this.round(widthVariance),
      heightVariance: this.round(heightVariance),
      areaVariance: this.round(areaVariance),
      distributionScore: this.round(1 - normalizedVariance)
    };
  }

  calculateBalanceMetrics(widgets = [], containerBounds = {}) {
    if (!widgets.length) {
      return {
        leftWeight: 0,
        rightWeight: 0,
        topWeight: 0,
        bottomWeight: 0,
        horizontalBalance: 1,
        verticalBalance: 1,
        balanceScore: 1
      };
    }

    const centerX = containerBounds.x + containerBounds.width / 2;
    const centerY = containerBounds.y + containerBounds.height / 2;

    let leftWeight = 0;
    let rightWeight = 0;
    let topWeight = 0;
    let bottomWeight = 0;

    widgets.forEach(widget => {
      if (widget.centerX < centerX) {
        leftWeight += widget.area;
      } else {
        rightWeight += widget.area;
      }

      if (widget.centerY < centerY) {
        topWeight += widget.area;
      } else {
        bottomWeight += widget.area;
      }
    });

    const horizontalBalance = this.balanceRatio(leftWeight, rightWeight);
    const verticalBalance = this.balanceRatio(topWeight, bottomWeight);
    const balanceScore = (horizontalBalance + verticalBalance) / 2;

    return {
      leftWeight,
      rightWeight,
      topWeight,
      bottomWeight,
      horizontalBalance: this.round(horizontalBalance),
      verticalBalance: this.round(verticalBalance),
      balanceScore: this.round(balanceScore)
    };
  }

  calculateWhiteSpaceMetrics(widgets = [], containerBounds = {}) {
    const containerArea = Math.max(containerBounds.area || 0, 1);
    const occupiedArea = widgets.reduce((total, widget) => total + widget.area, 0);
    const whitespaceArea = Math.max(containerArea - occupiedArea, 0);
    const whitespaceRatio = whitespaceArea / containerArea;

    return {
      whitespaceArea,
      whitespaceRatio: this.round(whitespaceRatio),
      occupiedRatio: this.round(1 - whitespaceRatio),
      isSparse: whitespaceRatio > 0.65,
      isDense: whitespaceRatio < 0.25
    };
  }

  calculateOverlapMetrics(widgets = []) {
    const overlaps = [];

    for (let i = 0; i < widgets.length; i++) {
      for (let j = i + 1; j < widgets.length; j++) {
        const overlap = this.calculateOverlap(widgets[i], widgets[j]);

        if (overlap.area > 0) {
          overlaps.push({
            widgetA: widgets[i].id,
            widgetB: widgets[j].id,
            ...overlap
          });
        }
      }
    }

    const totalOverlapArea = overlaps.reduce((total, overlap) => total + overlap.area, 0);

    return {
      count: overlaps.length,
      totalOverlapArea,
      overlaps,
      hasOverlaps: overlaps.length > 0,
      overlapScore: overlaps.length === 0 ? 1 : 0
    };
  }

  calculateContainerPadding(widgets = [], containerBounds = {}) {
    if (!widgets.length) {
      return {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0
      };
    }

    const bounds = this.calculateBounds(widgets);

    return {
      top: Math.max(bounds.y - containerBounds.y, 0),
      right: Math.max(containerBounds.right - bounds.right, 0),
      bottom: Math.max(containerBounds.bottom - bounds.bottom, 0),
      left: Math.max(bounds.x - containerBounds.x, 0)
    };
  }

  calculateOverlap(widgetA, widgetB) {
    const xOverlap = Math.max(0, Math.min(widgetA.right, widgetB.right) - Math.max(widgetA.x, widgetB.x));
    const yOverlap = Math.max(0, Math.min(widgetA.bottom, widgetB.bottom) - Math.max(widgetA.y, widgetB.y));

    return {
      width: xOverlap,
      height: yOverlap,
      area: xOverlap * yOverlap
    };
  }

  countAlignedGroups(values = []) {
    if (!values.length) {
      return 0;
    }

    const groups = [];

    values.forEach(value => {
      const group = groups.find(existingGroup =>
        Math.abs(existingGroup.reference - value) <= this.config.alignmentTolerance
      );

      if (group) {
        group.count += 1;
      } else {
        groups.push({
          reference: value,
          count: 1
        });
      }
    });

    return groups.filter(group => group.count > 1).length;
  }

  createSummary(metrics = {}) {
    return {
      density: metrics.areaMetrics?.containerDensity ?? 0,
      alignmentScore: metrics.alignmentMetrics?.alignmentScore ?? 0,
      gapConsistency: metrics.gapMetrics?.consistency ?? 0,
      distributionScore: metrics.distributionMetrics?.distributionScore ?? 0,
      balanceScore: metrics.balanceMetrics?.balanceScore ?? 0,
      whitespaceRatio: metrics.whitespaceMetrics?.whitespaceRatio ?? 0,
      overlapCount: metrics.overlapMetrics?.count ?? 0,
      hasCriticalIssues: (metrics.overlapMetrics?.count ?? 0) > 0
    };
  }

  rangesOverlap(startA, endA, startB, endB) {
    return startA < endB && startB < endA;
  }

  average(values = []) {
    if (!values.length) {
      return 0;
    }

    return values.reduce((total, value) => total + value, 0) / values.length;
  }

  variance(values = []) {
    if (values.length < 2) {
      return 0;
    }

    const avg = this.average(values);

    return this.average(values.map(value => Math.pow(value - avg, 2)));
  }

  calculateConsistency(values = [], tolerance = 8) {
    if (values.length < 2) {
      return 1;
    }

    const avg = this.average(values);
    const deviations = values.map(value => Math.abs(value - avg));
    const acceptable = deviations.filter(deviation => deviation <= tolerance).length;

    return acceptable / values.length;
  }

  balanceRatio(valueA, valueB) {
    const max = Math.max(valueA, valueB);
    const min = Math.min(valueA, valueB);

    if (max === 0) {
      return 1;
    }

    return min / max;
  }

  normalizeVariance(values = []) {
    if (!values.length) {
      return 0;
    }

    const max = Math.max(...values);

    if (max === 0) {
      return 0;
    }

    const avg = this.average(values);

    return Math.min(avg / max, 1);
  }

  toNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
  }

  round(value) {
    const precision = Math.pow(10, this.config.densityPrecision);

    return Math.round(value * precision) / precision;
  }
}

export default LayoutMetrics;