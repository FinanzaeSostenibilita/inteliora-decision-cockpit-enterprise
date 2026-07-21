/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * LayoutAnalyzer
 * ------------------------------------------------------------
 * Motore enterprise-grade per analisi strutturale del layout.
 *
 * Modulo indipendente.
 */

class LayoutAnalyzer {
  constructor(config = {}) {
    this.config = {
      gridSize: 8,
      collisionTolerance: 0,
      alignmentTolerance: 6,
      gapTolerance: 8,
      isolationDistance: 160,
      minWidgetWidth: 80,
      minWidgetHeight: 60,
      densityIdealMin: 0.45,
      densityIdealMax: 0.78,
      ...config,
    };
  }

  analyze(input = {}) {
    const context = this.normalizeInput(input);
    const widgets = this.normalizeWidgets(context.widgets);
    const bounds = this.calculateLayoutBounds(widgets, context.container);

    const collisions = this.analyzeCollisions(widgets);
    const alignments = this.analyzeAlignments(widgets);
    const gaps = this.analyzeGaps(widgets);
    const whitespace = this.analyzeWhiteSpace(widgets, bounds, context.container);
    const density = this.analyzeDensity(widgets, bounds, context.container);
    const overflow = this.analyzeOverflow(widgets, context.container);
    const distribution = this.analyzeDistribution(widgets, bounds);
    const clusters = this.analyzeClusters(widgets);
    const isolatedWidgets = this.analyzeIsolatedWidgets(widgets);
    const symmetry = this.analyzeSymmetry(widgets, bounds);
    const balance = this.analyzeBalance(widgets, bounds);
    const edges = this.analyzeEdges(widgets, bounds);
    const grid = this.analyzeGridFit(widgets);

    return {
      success: true,
      widgetCount: widgets.length,
      bounds,
      collisions,
      alignments,
      gaps,
      whitespace,
      density,
      overflow,
      distribution,
      clusters,
      isolatedWidgets,
      symmetry,
      balance,
      edges,
      grid,
      summary: this.createSummary({
        widgets,
        collisions,
        alignments,
        gaps,
        whitespace,
        density,
        overflow,
        distribution,
        clusters,
        isolatedWidgets,
        symmetry,
        balance,
        edges,
        grid,
      }),
      metadata: {
        analyzer: "LayoutAnalyzer",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
      },
    };
  }

  normalizeInput(input = {}) {
    return {
      widgets: Array.isArray(input.widgets) ? input.widgets : [],
      container: {
        width: input.container?.width || input.viewport?.width || 1440,
        height: input.container?.height || input.viewport?.height || 900,
        x: input.container?.x || 0,
        y: input.container?.y || 0,
        ...input.container,
      },
      grid: input.grid || {},
      constraints: input.constraints || {},
      metadata: input.metadata || {},
      options: input.options || {},
    };
  }

  normalizeWidgets(widgets = []) {
    return widgets.map((widget, index) => {
      const x = this.getWidgetX(widget);
      const y = this.getWidgetY(widget);
      const width = this.getWidgetWidth(widget);
      const height = this.getWidgetHeight(widget);

      return {
        ...widget,
        id: widget.id || widget.key || `widget-${index}`,
        type: widget.type || "unknown",
        x,
        y,
        width,
        height,
        right: x + width,
        bottom: y + height,
        centerX: x + width / 2,
        centerY: y + height / 2,
        area: width * height,
        index,
      };
    });
  }

  calculateLayoutBounds(widgets = [], container = {}) {
    if (!widgets.length) {
      return {
        x: 0,
        y: 0,
        width: container.width || 0,
        height: container.height || 0,
        right: container.width || 0,
        bottom: container.height || 0,
        area: (container.width || 0) * (container.height || 0),
        contentArea: 0,
      };
    }

    const minX = Math.min(...widgets.map((widget) => widget.x));
    const minY = Math.min(...widgets.map((widget) => widget.y));
    const maxRight = Math.max(...widgets.map((widget) => widget.right));
    const maxBottom = Math.max(...widgets.map((widget) => widget.bottom));

    const width = maxRight - minX;
    const height = maxBottom - minY;

    return {
      x: minX,
      y: minY,
      width,
      height,
      right: maxRight,
      bottom: maxBottom,
      area: width * height,
      contentArea: widgets.reduce((sum, widget) => sum + widget.area, 0),
    };
  }

  analyzeCollisions(widgets = []) {
    const collisions = [];

    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = i + 1; j < widgets.length; j += 1) {
        const first = widgets[i];
        const second = widgets[j];

        const overlap = this.calculateOverlap(first, second);

        if (overlap.collides) {
          collisions.push({
            firstId: first.id,
            secondId: second.id,
            overlapX: overlap.overlapX,
            overlapY: overlap.overlapY,
            overlapArea: overlap.area,
            severity: this.calculateCollisionSeverity(overlap, first, second),
          });
        }
      }
    }

    return {
      count: collisions.length,
      hasCollisions: collisions.length > 0,
      items: collisions,
    };
  }

  calculateOverlap(first, second) {
    const overlapX = Math.max(
      0,
      Math.min(first.right, second.right) - Math.max(first.x, second.x)
    );

    const overlapY = Math.max(
      0,
      Math.min(first.bottom, second.bottom) - Math.max(first.y, second.y)
    );

    const area = overlapX * overlapY;

    return {
      collides: area > this.config.collisionTolerance,
      overlapX,
      overlapY,
      area,
    };
  }

  calculateCollisionSeverity(overlap, first, second) {
    const smallestArea = Math.min(first.area, second.area);

    if (!smallestArea) {
      return "low";
    }

    const ratio = overlap.area / smallestArea;

    if (ratio >= 0.5) {
      return "critical";
    }

    if (ratio >= 0.25) {
      return "high";
    }

    if (ratio >= 0.1) {
      return "medium";
    }

    return "low";
  }

  analyzeAlignments(widgets = []) {
    const vertical = [];
    const horizontal = [];

    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = i + 1; j < widgets.length; j += 1) {
        const first = widgets[i];
        const second = widgets[j];

        this.checkAlignment(vertical, first, second, "left", first.x, second.x);
        this.checkAlignment(
          vertical,
          first,
          second,
          "centerX",
          first.centerX,
          second.centerX
        );
        this.checkAlignment(
          vertical,
          first,
          second,
          "right",
          first.right,
          second.right
        );

        this.checkAlignment(
          horizontal,
          first,
          second,
          "top",
          first.y,
          second.y
        );
        this.checkAlignment(
          horizontal,
          first,
          second,
          "centerY",
          first.centerY,
          second.centerY
        );
        this.checkAlignment(
          horizontal,
          first,
          second,
          "bottom",
          first.bottom,
          second.bottom
        );
      }
    }

    return {
      vertical,
      horizontal,
      verticalCount: vertical.length,
      horizontalCount: horizontal.length,
      totalCount: vertical.length + horizontal.length,
    };
  }

  checkAlignment(collection, first, second, type, firstValue, secondValue) {
    const delta = Math.abs(firstValue - secondValue);

    if (delta <= this.config.alignmentTolerance) {
      collection.push({
        firstId: first.id,
        secondId: second.id,
        type,
        delta,
      });
    }
  }

  analyzeGaps(widgets = []) {
    const horizontalGaps = [];
    const verticalGaps = [];

    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = 0; j < widgets.length; j += 1) {
        if (i === j) {
          continue;
        }

        const first = widgets[i];
        const second = widgets[j];

        if (this.hasVerticalOverlap(first, second) && first.right <= second.x) {
          horizontalGaps.push({
            firstId: first.id,
            secondId: second.id,
            gap: second.x - first.right,
          });
        }

        if (
          this.hasHorizontalOverlap(first, second) &&
          first.bottom <= second.y
        ) {
          verticalGaps.push({
            firstId: first.id,
            secondId: second.id,
            gap: second.y - first.bottom,
          });
        }
      }
    }

    return {
      horizontal: this.summarizeGapCollection(horizontalGaps),
      vertical: this.summarizeGapCollection(verticalGaps),
    };
  }

  summarizeGapCollection(gaps = []) {
    if (!gaps.length) {
      return {
        count: 0,
        min: 0,
        max: 0,
        average: 0,
        inconsistent: false,
        items: [],
      };
    }

    const values = gaps.map((item) => item.gap);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;

    return {
      count: gaps.length,
      min,
      max,
      average,
      inconsistent: max - min > this.config.gapTolerance,
      items: gaps,
    };
  }

  analyzeWhiteSpace(widgets = [], bounds = {}, container = {}) {
    const containerArea = (container.width || 0) * (container.height || 0);
    const usedArea = widgets.reduce((sum, widget) => sum + widget.area, 0);
    const layoutArea = bounds.area || containerArea || 0;

    const containerWhiteSpace = Math.max(0, containerArea - usedArea);
    const layoutWhiteSpace = Math.max(0, layoutArea - usedArea);

    return {
      containerArea,
      layoutArea,
      usedArea,
      containerWhiteSpace,
      layoutWhiteSpace,
      containerWhiteSpaceRatio: containerArea
        ? containerWhiteSpace / containerArea
        : 0,
      layoutWhiteSpaceRatio: layoutArea ? layoutWhiteSpace / layoutArea : 0,
    };
  }

  analyzeDensity(widgets = [], bounds = {}, container = {}) {
    const usedArea = widgets.reduce((sum, widget) => sum + widget.area, 0);
    const containerArea = (container.width || 0) * (container.height || 0);
    const layoutArea = bounds.area || containerArea || 0;

    const containerDensity = containerArea ? usedArea / containerArea : 0;
    const layoutDensity = layoutArea ? usedArea / layoutArea : 0;

    return {
      usedArea,
      containerArea,
      layoutArea,
      containerDensity,
      layoutDensity,
      status: this.getDensityStatus(layoutDensity),
    };
  }

  getDensityStatus(density) {
    if (density < this.config.densityIdealMin) {
      return "sparse";
    }

    if (density > this.config.densityIdealMax) {
      return "dense";
    }

    return "balanced";
  }

  analyzeOverflow(widgets = [], container = {}) {
    const items = widgets
      .map((widget) => {
        const overflow = {
          id: widget.id,
          left: Math.max(0, -widget.x),
          top: Math.max(0, -widget.y),
          right: Math.max(0, widget.right - (container.width || 0)),
          bottom: Math.max(0, widget.bottom - (container.height || 0)),
        };

        const total =
          overflow.left + overflow.top + overflow.right + overflow.bottom;

        return {
          ...overflow,
          total,
          hasOverflow: total > 0,
        };
      })
      .filter((item) => item.hasOverflow);

    return {
      hasOverflow: items.length > 0,
      count: items.length,
      items,
    };
  }

  analyzeDistribution(widgets = [], bounds = {}) {
    if (!widgets.length) {
      return {
        quadrants: {},
        horizontalSpread: 0,
        verticalSpread: 0,
      };
    }

    const centerX = bounds.x + bounds.width / 2;
    const centerY = bounds.y + bounds.height / 2;

    const quadrants = {
      topLeft: 0,
      topRight: 0,
      bottomLeft: 0,
      bottomRight: 0,
    };

    widgets.forEach((widget) => {
      if (widget.centerX <= centerX && widget.centerY <= centerY) {
        quadrants.topLeft += 1;
      } else if (widget.centerX > centerX && widget.centerY <= centerY) {
        quadrants.topRight += 1;
      } else if (widget.centerX <= centerX && widget.centerY > centerY) {
        quadrants.bottomLeft += 1;
      } else {
        quadrants.bottomRight += 1;
      }
    });

    return {
      quadrants,
      horizontalSpread: bounds.width,
      verticalSpread: bounds.height,
    };
  }

  analyzeClusters(widgets = []) {
    const clusters = [];
    const visited = new Set();

    widgets.forEach((widget) => {
      if (visited.has(widget.id)) {
        return;
      }

      const cluster = this.collectCluster(widget, widgets, visited);

      if (cluster.length > 1) {
        clusters.push({
          id: `cluster-${clusters.length + 1}`,
          widgetIds: cluster.map((item) => item.id),
          count: cluster.length,
          bounds: this.calculateLayoutBounds(cluster, {}),
        });
      }
    });

    return {
      count: clusters.length,
      items: clusters,
    };
  }

  collectCluster(widget, widgets, visited) {
    const cluster = [];
    const queue = [widget];

    while (queue.length) {
      const current = queue.shift();

      if (visited.has(current.id)) {
        continue;
      }

      visited.add(current.id);
      cluster.push(current);

      widgets.forEach((candidate) => {
        if (
          !visited.has(candidate.id) &&
          this.calculateDistance(current, candidate) <=
            this.config.isolationDistance
        ) {
          queue.push(candidate);
        }
      });
    }

    return cluster;
  }

  analyzeIsolatedWidgets(widgets = []) {
    const isolated = widgets.filter((widget) => {
      const nearest = this.findNearestWidget(widget, widgets);

      return !nearest || nearest.distance > this.config.isolationDistance;
    });

    return {
      count: isolated.length,
      items: isolated.map((widget) => ({
        id: widget.id,
        x: widget.x,
        y: widget.y,
      })),
    };
  }

  analyzeSymmetry(widgets = [], bounds = {}) {
    if (!widgets.length) {
      return {
        horizontalSymmetry: 1,
        verticalSymmetry: 1,
        averageSymmetry: 1,
      };
    }

    const centerX = bounds.x + bounds.width / 2;
    const centerY = bounds.y + bounds.height / 2;

    const horizontalDeviation =
      widgets.reduce(
        (sum, widget) => sum + Math.abs(widget.centerX - centerX),
        0
      ) / widgets.length;

    const verticalDeviation =
      widgets.reduce(
        (sum, widget) => sum + Math.abs(widget.centerY - centerY),
        0
      ) / widgets.length;

    const horizontalSymmetry = bounds.width
      ? 1 - Math.min(1, horizontalDeviation / bounds.width)
      : 1;

    const verticalSymmetry = bounds.height
      ? 1 - Math.min(1, verticalDeviation / bounds.height)
      : 1;

    return {
      horizontalSymmetry,
      verticalSymmetry,
      averageSymmetry: (horizontalSymmetry + verticalSymmetry) / 2,
    };
  }

  analyzeBalance(widgets = [], bounds = {}) {
    if (!widgets.length) {
      return {
        centerOfMassX: 0,
        centerOfMassY: 0,
        offsetX: 0,
        offsetY: 0,
        balanceScore: 1,
      };
    }

    const totalArea = widgets.reduce((sum, widget) => sum + widget.area, 0);

    const centerOfMassX =
      widgets.reduce(
        (sum, widget) => sum + widget.centerX * widget.area,
        0
      ) / totalArea;

    const centerOfMassY =
      widgets.reduce(
        (sum, widget) => sum + widget.centerY * widget.area,
        0
      ) / totalArea;

    const layoutCenterX = bounds.x + bounds.width / 2;
    const layoutCenterY = bounds.y + bounds.height / 2;

    const offsetX = centerOfMassX - layoutCenterX;
    const offsetY = centerOfMassY - layoutCenterY;

    const normalizedOffsetX = bounds.width ? Math.abs(offsetX) / bounds.width : 0;
    const normalizedOffsetY = bounds.height
      ? Math.abs(offsetY) / bounds.height
      : 0;

    const balanceScore =
      1 - Math.min(1, (normalizedOffsetX + normalizedOffsetY) / 2);

    return {
      centerOfMassX,
      centerOfMassY,
      offsetX,
      offsetY,
      balanceScore,
    };
  }

  analyzeEdges(widgets = [], bounds = {}) {
    if (!widgets.length) {
      return {
        leftAligned: 0,
        rightAligned: 0,
        topAligned: 0,
        bottomAligned: 0,
      };
    }

    return {
      leftAligned: widgets.filter(
        (widget) => Math.abs(widget.x - bounds.x) <= this.config.alignmentTolerance
      ).length,
      rightAligned: widgets.filter(
        (widget) =>
          Math.abs(widget.right - bounds.right) <=
          this.config.alignmentTolerance
      ).length,
      topAligned: widgets.filter(
        (widget) => Math.abs(widget.y - bounds.y) <= this.config.alignmentTolerance
      ).length,
      bottomAligned: widgets.filter(
        (widget) =>
          Math.abs(widget.bottom - bounds.bottom) <=
          this.config.alignmentTolerance
      ).length,
    };
  }

  analyzeGridFit(widgets = []) {
    const offGrid = widgets.filter((widget) => {
      return (
        widget.x % this.config.gridSize !== 0 ||
        widget.y % this.config.gridSize !== 0 ||
        widget.width % this.config.gridSize !== 0 ||
        widget.height % this.config.gridSize !== 0
      );
    });

    return {
      gridSize: this.config.gridSize,
      offGridCount: offGrid.length,
      offGridWidgetIds: offGrid.map((widget) => widget.id),
      fitRatio: widgets.length ? 1 - offGrid.length / widgets.length : 1,
    };
  }

  createSummary(data = {}) {
    const warnings = [];

    if (data.collisions?.hasCollisions) {
      warnings.push(`Detected ${data.collisions.count} layout collision(s)`);
    }

    if (data.overflow?.hasOverflow) {
      warnings.push(`Detected ${data.overflow.count} overflowing widget(s)`);
    }

    if (data.isolatedWidgets?.count > 0) {
      warnings.push(`Detected ${data.isolatedWidgets.count} isolated widget(s)`);
    }

    if (data.density?.status === "sparse") {
      warnings.push("Layout density is sparse");
    }

    if (data.density?.status === "dense") {
      warnings.push("Layout density is high");
    }

    return {
      health: warnings.length ? "attention_required" : "healthy",
      warnings,
      collisionCount: data.collisions?.count || 0,
      overflowCount: data.overflow?.count || 0,
      isolatedWidgetCount: data.isolatedWidgets?.count || 0,
      clusterCount: data.clusters?.count || 0,
      densityStatus: data.density?.status || "unknown",
      balanceScore: data.balance?.balanceScore || 0,
      symmetryScore: data.symmetry?.averageSymmetry || 0,
      gridFitRatio: data.grid?.fitRatio || 0,
    };
  }

  hasVerticalOverlap(first, second) {
    return first.y < second.bottom && first.bottom > second.y;
  }

  hasHorizontalOverlap(first, second) {
    return first.x < second.right && first.right > second.x;
  }

  calculateDistance(first, second) {
    const dx = first.centerX - second.centerX;
    const dy = first.centerY - second.centerY;

    return Math.sqrt(dx * dx + dy * dy);
  }

  findNearestWidget(widget, widgets = []) {
    const candidates = widgets.filter((candidate) => candidate.id !== widget.id);

    if (!candidates.length) {
      return null;
    }

    return candidates
      .map((candidate) => ({
        id: candidate.id,
        distance: this.calculateDistance(widget, candidate),
      }))
      .sort((first, second) => first.distance - second.distance)[0];
  }

  getWidgetX(widget = {}) {
    return Number(
      widget.x ??
        widget.left ??
        widget.position?.x ??
        widget.layout?.x ??
        0
    );
  }

  getWidgetY(widget = {}) {
    return Number(
      widget.y ??
        widget.top ??
        widget.position?.y ??
        widget.layout?.y ??
        0
    );
  }

  getWidgetWidth(widget = {}) {
    return Number(
      widget.width ??
        widget.w ??
        widget.size?.width ??
        widget.layout?.width ??
        this.config.minWidgetWidth
    );
  }

  getWidgetHeight(widget = {}) {
    return Number(
      widget.height ??
        widget.h ??
        widget.size?.height ??
        widget.layout?.height ??
        this.config.minWidgetHeight
    );
  }
}

export default LayoutAnalyzer;