/**
 * BalanceOptimizer.js
 *
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * Enterprise-grade optimizer for visual balance, weight distribution,
 * spatial symmetry, density equilibrium, and dashboard composition stability.
 */

export default class BalanceOptimizer {
  constructor(options = {}) {
    this.options = {
      containerPadding: 24,
      preferredGap: 20,
      minGap: 12,
      maxIterations: 10,
      tolerance: 4,

      enableHorizontalBalance: true,
      enableVerticalBalance: true,
      enableWeightBalance: true,
      enableDensityBalance: true,
      enableQuadrantBalance: true,
      enableCenterOfMassCorrection: true,

      horizontalWeightFactor: 0.28,
      verticalWeightFactor: 0.24,
      quadrantWeightFactor: 0.22,
      densityWeightFactor: 0.16,
      centerMassWeightFactor: 0.10,

      maxShiftPerIteration: 28,
      preserveRelativeOrder: true,
      preventCollisions: true,
      keepInsideContainer: true,

      ...options
    };
  }

  optimize(layout, context = {}) {
    const normalizedLayout = this.normalizeLayout(layout);

    if (!normalizedLayout.widgets.length) {
      return this.createResult(normalizedLayout, [], 0);
    }

    const container = this.resolveContainer(normalizedLayout, context);
    let widgets = this.cloneWidgets(normalizedLayout.widgets);
    const actions = [];

    const initialScore = this.calculateBalanceScore(widgets, container);

    for (let iteration = 0; iteration < this.options.maxIterations; iteration++) {
      const before = JSON.stringify(widgets);

      if (this.options.enableHorizontalBalance) {
        const result = this.optimizeHorizontalBalance(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableVerticalBalance) {
        const result = this.optimizeVerticalBalance(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableWeightBalance) {
        const result = this.optimizeWeightBalance(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableQuadrantBalance) {
        const result = this.optimizeQuadrantBalance(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableDensityBalance) {
        const result = this.optimizeDensityBalance(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableCenterOfMassCorrection) {
        const result = this.correctCenterOfMass(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.preventCollisions) {
        widgets = this.resolveCollisions(widgets);
      }

      if (this.options.keepInsideContainer) {
        widgets = this.keepInsideContainer(widgets, container);
      }

      if (before === JSON.stringify(widgets)) {
        break;
      }
    }

    const finalScore = this.calculateBalanceScore(widgets, container);

    return this.createResult(
      {
        ...normalizedLayout,
        widgets
      },
      actions,
      finalScore - initialScore
    );
  }

  normalizeLayout(layout) {
    const safeLayout = layout || {};

    return {
      ...safeLayout,
      widgets: Array.isArray(safeLayout.widgets)
        ? safeLayout.widgets.map((widget, index) => this.normalizeWidget(widget, index))
        : []
    };
  }

  normalizeWidget(widget, index) {
    const safeWidget = widget || {};

    return {
      ...safeWidget,
      id: safeWidget.id || `widget-${index}`,
      x: this.toNumber(safeWidget.x, 0),
      y: this.toNumber(safeWidget.y, 0),
      width: Math.max(this.toNumber(safeWidget.width, 160), 1),
      height: Math.max(this.toNumber(safeWidget.height, 100), 1),
      priority: this.toNumber(safeWidget.priority, 1),
      weight: this.toNumber(safeWidget.weight, null)
    };
  }

  resolveContainer(layout, context) {
    const widgets = layout.widgets || [];
    const bounds = this.getBounds(widgets);

    const width =
      this.toNumber(context.containerWidth, null) ||
      this.toNumber(layout.containerWidth, null) ||
      Math.max(bounds.right + this.options.containerPadding, 1200);

    const height =
      this.toNumber(context.containerHeight, null) ||
      this.toNumber(layout.containerHeight, null) ||
      Math.max(bounds.bottom + this.options.containerPadding, 800);

    return {
      x: 0,
      y: 0,
      width,
      height,
      centerX: width / 2,
      centerY: height / 2,
      padding: this.options.containerPadding
    };
  }

  optimizeHorizontalBalance(widgets, container) {
    const actions = [];
    let updated = this.cloneWidgets(widgets);

    const distribution = this.calculateHorizontalDistribution(updated, container);
    const imbalance = distribution.rightWeight - distribution.leftWeight;

    if (Math.abs(imbalance) <= this.options.tolerance) {
      return { widgets: updated, actions };
    }

    const direction = imbalance > 0 ? -1 : 1;
    const shift = this.clamp(
      Math.abs(imbalance) / Math.max(distribution.totalWeight, 1) * this.options.maxShiftPerIteration,
      0,
      this.options.maxShiftPerIteration
    );

    updated = updated.map(widget => {
      const center = this.getCenter(widget);
      const shouldMove =
        imbalance > 0
          ? center.x > container.centerX
          : center.x < container.centerX;

      if (!shouldMove) return widget;

      return {
        ...widget,
        x: widget.x + direction * shift
      };
    });

    actions.push({
      type: 'HORIZONTAL_BALANCE',
      imbalance,
      shift,
      direction,
      reason: 'Horizontal visual weight distribution normalized.'
    });

    return { widgets: updated, actions };
  }

  optimizeVerticalBalance(widgets, container) {
    const actions = [];
    let updated = this.cloneWidgets(widgets);

    const distribution = this.calculateVerticalDistribution(updated, container);
    const imbalance = distribution.bottomWeight - distribution.topWeight;

    if (Math.abs(imbalance) <= this.options.tolerance) {
      return { widgets: updated, actions };
    }

    const direction = imbalance > 0 ? -1 : 1;
    const shift = this.clamp(
      Math.abs(imbalance) / Math.max(distribution.totalWeight, 1) * this.options.maxShiftPerIteration,
      0,
      this.options.maxShiftPerIteration
    );

    updated = updated.map(widget => {
      const center = this.getCenter(widget);
      const shouldMove =
        imbalance > 0
          ? center.y > container.centerY
          : center.y < container.centerY;

      if (!shouldMove) return widget;

      return {
        ...widget,
        y: widget.y + direction * shift
      };
    });

    actions.push({
      type: 'VERTICAL_BALANCE',
      imbalance,
      shift,
      direction,
      reason: 'Vertical visual weight distribution normalized.'
    });

    return { widgets: updated, actions };
  }

  optimizeWeightBalance(widgets, container) {
    const actions = [];
    let updated = this.cloneWidgets(widgets);

    const centerOfMass = this.calculateCenterOfMass(updated);
    const dx = container.centerX - centerOfMass.x;
    const dy = container.centerY - centerOfMass.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance <= this.options.tolerance) {
      return { widgets: updated, actions };
    }

    const shiftX = this.clamp(dx * 0.18, -this.options.maxShiftPerIteration, this.options.maxShiftPerIteration);
    const shiftY = this.clamp(dy * 0.18, -this.options.maxShiftPerIteration, this.options.maxShiftPerIteration);

    updated = updated.map(widget => {
      const weight = this.getWidgetWeight(widget);
      const multiplier = this.clamp(weight / this.getAverageWeight(updated), 0.65, 1.35);

      return {
        ...widget,
        x: widget.x + shiftX * multiplier,
        y: widget.y + shiftY * multiplier
      };
    });

    actions.push({
      type: 'WEIGHT_BALANCE',
      dx: shiftX,
      dy: shiftY,
      reason: 'Weighted center of mass adjusted toward container center.'
    });

    return { widgets: updated, actions };
  }

  optimizeQuadrantBalance(widgets, container) {
    const actions = [];
    let updated = this.cloneWidgets(widgets);

    const quadrants = this.calculateQuadrantDistribution(updated, container);
    const average = quadrants.totalWeight / 4;

    const overloaded = quadrants.items.filter(q => q.weight > average * 1.18);
    const underloaded = quadrants.items.filter(q => q.weight < average * 0.82);

    if (!overloaded.length || !underloaded.length) {
      return { widgets: updated, actions };
    }

    for (const quadrant of overloaded) {
      const candidate = this.findMovableWidgetInQuadrant(updated, quadrant.key, container);
      const target = underloaded[0];

      if (!candidate || !target) continue;

      const vector = this.getQuadrantVector(quadrant.key, target.key);
      const dx = vector.x * this.options.maxShiftPerIteration;
      const dy = vector.y * this.options.maxShiftPerIteration;

      updated = this.moveWidget(updated, candidate.id, dx, dy);

      actions.push({
        type: 'QUADRANT_BALANCE',
        widgetId: candidate.id,
        from: quadrant.key,
        toward: target.key,
        dx,
        dy,
        reason: 'Visual weight redistributed across dashboard quadrants.'
      });
    }

    return { widgets: updated, actions };
  }

  optimizeDensityBalance(widgets, container) {
    const actions = [];
    let updated = this.cloneWidgets(widgets);

    const zones = this.calculateDensityZones(updated, container);
    const averageDensity = zones.reduce((sum, zone) => sum + zone.density, 0) / Math.max(zones.length, 1);

    const denseZones = zones.filter(zone => zone.density > averageDensity * 1.25);
    const sparseZones = zones.filter(zone => zone.density < averageDensity * 0.75);

    if (!denseZones.length || !sparseZones.length) {
      return { widgets: updated, actions };
    }

    for (const denseZone of denseZones) {
      const candidate = this.findMovableWidgetInZone(updated, denseZone);

      if (!candidate) continue;

      const sparseZone = this.findNearestSparseZone(denseZone, sparseZones);
      if (!sparseZone) continue;

      const candidateCenter = this.getCenter(candidate);
      const sparseCenter = {
        x: sparseZone.x + sparseZone.width / 2,
        y: sparseZone.y + sparseZone.height / 2
      };

      const dx = this.clamp(
        (sparseCenter.x - candidateCenter.x) * 0.12,
        -this.options.maxShiftPerIteration,
        this.options.maxShiftPerIteration
      );

      const dy = this.clamp(
        (sparseCenter.y - candidateCenter.y) * 0.12,
        -this.options.maxShiftPerIteration,
        this.options.maxShiftPerIteration
      );

      updated = this.moveWidget(updated, candidate.id, dx, dy);

      actions.push({
        type: 'DENSITY_BALANCE',
        widgetId: candidate.id,
        dx,
        dy,
        reason: 'Dense visual area softened toward sparse dashboard zone.'
      });
    }

    return { widgets: updated, actions };
  }

  correctCenterOfMass(widgets, container) {
    const actions = [];
    let updated = this.cloneWidgets(widgets);

    const centerOfMass = this.calculateCenterOfMass(updated);
    const offsetX = container.centerX - centerOfMass.x;
    const offsetY = container.centerY - centerOfMass.y;

    if (
      Math.abs(offsetX) <= this.options.tolerance &&
      Math.abs(offsetY) <= this.options.tolerance
    ) {
      return { widgets: updated, actions };
    }

    const dx = this.clamp(offsetX * 0.08, -this.options.maxShiftPerIteration / 2, this.options.maxShiftPerIteration / 2);
    const dy = this.clamp(offsetY * 0.08, -this.options.maxShiftPerIteration / 2, this.options.maxShiftPerIteration / 2);

    updated = updated.map(widget => ({
      ...widget,
      x: widget.x + dx,
      y: widget.y + dy
    }));

    actions.push({
      type: 'CENTER_OF_MASS_CORRECTION',
      dx,
      dy,
      reason: 'Global composition center corrected.'
    });

    return { widgets: updated, actions };
  }

  calculateBalanceScore(widgets, container) {
    if (!widgets.length) return 1;

    const horizontalScore = this.calculateHorizontalBalanceScore(widgets, container);
    const verticalScore = this.calculateVerticalBalanceScore(widgets, container);
    const quadrantScore = this.calculateQuadrantBalanceScore(widgets, container);
    const densityScore = this.calculateDensityBalanceScore(widgets, container);
    const centerScore = this.calculateCenterOfMassScore(widgets, container);

    const score =
      horizontalScore * this.options.horizontalWeightFactor +
      verticalScore * this.options.verticalWeightFactor +
      quadrantScore * this.options.quadrantWeightFactor +
      densityScore * this.options.densityWeightFactor +
      centerScore * this.options.centerMassWeightFactor;

    return Number(this.clamp(score, 0, 1).toFixed(4));
  }

  calculateHorizontalBalanceScore(widgets, container) {
    const distribution = this.calculateHorizontalDistribution(widgets, container);

    if (!distribution.totalWeight) return 1;

    const diff = Math.abs(distribution.leftWeight - distribution.rightWeight);
    return this.clamp(1 - diff / distribution.totalWeight, 0, 1);
  }

  calculateVerticalBalanceScore(widgets, container) {
    const distribution = this.calculateVerticalDistribution(widgets, container);

    if (!distribution.totalWeight) return 1;

    const diff = Math.abs(distribution.topWeight - distribution.bottomWeight);
    return this.clamp(1 - diff / distribution.totalWeight, 0, 1);
  }

  calculateQuadrantBalanceScore(widgets, container) {
    const quadrants = this.calculateQuadrantDistribution(widgets, container);

    if (!quadrants.totalWeight) return 1;

    const average = quadrants.totalWeight / 4;
    const variance =
      quadrants.items.reduce((sum, quadrant) => {
        return sum + Math.pow(quadrant.weight - average, 2);
      }, 0) / 4;

    const normalized = Math.sqrt(variance) / Math.max(average, 1);

    return this.clamp(1 - normalized, 0, 1);
  }

  calculateDensityBalanceScore(widgets, container) {
    const zones = this.calculateDensityZones(widgets, container);

    if (!zones.length) return 1;

    const average = zones.reduce((sum, zone) => sum + zone.density, 0) / zones.length;

    if (average === 0) return 1;

    const variance =
      zones.reduce((sum, zone) => {
        return sum + Math.pow(zone.density - average, 2);
      }, 0) / zones.length;

    return this.clamp(1 - Math.sqrt(variance) / average, 0, 1);
  }

  calculateCenterOfMassScore(widgets, container) {
    const centerOfMass = this.calculateCenterOfMass(widgets);
    const dx = centerOfMass.x - container.centerX;
    const dy = centerOfMass.y - container.centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    const maxDistance = Math.sqrt(
      Math.pow(container.width / 2, 2) + Math.pow(container.height / 2, 2)
    );

    return this.clamp(1 - distance / Math.max(maxDistance, 1), 0, 1);
  }

  calculateHorizontalDistribution(widgets, container) {
    let leftWeight = 0;
    let rightWeight = 0;

    for (const widget of widgets) {
      const center = this.getCenter(widget);
      const weight = this.getWidgetWeight(widget);

      if (center.x < container.centerX) {
        leftWeight += weight;
      } else {
        rightWeight += weight;
      }
    }

    return {
      leftWeight,
      rightWeight,
      totalWeight: leftWeight + rightWeight
    };
  }

  calculateVerticalDistribution(widgets, container) {
    let topWeight = 0;
    let bottomWeight = 0;

    for (const widget of widgets) {
      const center = this.getCenter(widget);
      const weight = this.getWidgetWeight(widget);

      if (center.y < container.centerY) {
        topWeight += weight;
      } else {
        bottomWeight += weight;
      }
    }

    return {
      topWeight,
      bottomWeight,
      totalWeight: topWeight + bottomWeight
    };
  }

  calculateQuadrantDistribution(widgets, container) {
    const quadrants = {
      topLeft: 0,
      topRight: 0,
      bottomLeft: 0,
      bottomRight: 0
    };

    for (const widget of widgets) {
      const center = this.getCenter(widget);
      const weight = this.getWidgetWeight(widget);

      if (center.x < container.centerX && center.y < container.centerY) {
        quadrants.topLeft += weight;
      } else if (center.x >= container.centerX && center.y < container.centerY) {
        quadrants.topRight += weight;
      } else if (center.x < container.centerX && center.y >= container.centerY) {
        quadrants.bottomLeft += weight;
      } else {
        quadrants.bottomRight += weight;
      }
    }

    const items = Object.entries(quadrants).map(([key, weight]) => ({
      key,
      weight
    }));

    return {
      items,
      totalWeight: items.reduce((sum, item) => sum + item.weight, 0)
    };
  }

  calculateDensityZones(widgets, container) {
    const columns = 3;
    const rows = 3;
    const zoneWidth = container.width / columns;
    const zoneHeight = container.height / rows;
    const zones = [];

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const zone = {
          id: `zone-${row}-${column}`,
          row,
          column,
          x: column * zoneWidth,
          y: row * zoneHeight,
          width: zoneWidth,
          height: zoneHeight,
          area: zoneWidth * zoneHeight,
          widgetArea: 0,
          widgets: []
        };

        for (const widget of widgets) {
          const overlapArea = this.calculateOverlapArea(widget, zone);

          if (overlapArea > 0) {
            zone.widgetArea += overlapArea;
            zone.widgets.push(widget);
          }
        }

        zones.push({
          ...zone,
          density: zone.widgetArea / Math.max(zone.area, 1)
        });
      }
    }

    return zones;
  }

  calculateCenterOfMass(widgets) {
    if (!widgets.length) {
      return {
        x: 0,
        y: 0
      };
    }

    let totalWeight = 0;
    let weightedX = 0;
    let weightedY = 0;

    for (const widget of widgets) {
      const center = this.getCenter(widget);
      const weight = this.getWidgetWeight(widget);

      weightedX += center.x * weight;
      weightedY += center.y * weight;
      totalWeight += weight;
    }

    return {
      x: weightedX / Math.max(totalWeight, 1),
      y: weightedY / Math.max(totalWeight, 1)
    };
  }

  findMovableWidgetInQuadrant(widgets, quadrantKey, container) {
    const candidates = widgets.filter(widget => {
      const center = this.getCenter(widget);
      return this.getQuadrantKey(center, container) === quadrantKey;
    });

    if (!candidates.length) return null;

    return candidates
      .sort((a, b) => {
        const priorityDiff = this.toNumber(a.priority, 1) - this.toNumber(b.priority, 1);
        if (priorityDiff !== 0) return priorityDiff;

        return this.getWidgetWeight(a) - this.getWidgetWeight(b);
      })[0];
  }

  findMovableWidgetInZone(widgets, zone) {
    const candidates = widgets.filter(widget => {
      return zone.widgets.some(item => item.id === widget.id);
    });

    if (!candidates.length) return null;

    return candidates
      .sort((a, b) => {
        const priorityDiff = this.toNumber(a.priority, 1) - this.toNumber(b.priority, 1);
        if (priorityDiff !== 0) return priorityDiff;

        return this.getWidgetWeight(a) - this.getWidgetWeight(b);
      })[0];
  }

  findNearestSparseZone(denseZone, sparseZones) {
    if (!sparseZones.length) return null;

    const denseCenter = {
      x: denseZone.x + denseZone.width / 2,
      y: denseZone.y + denseZone.height / 2
    };

    return [...sparseZones]
      .sort((a, b) => {
        const centerA = {
          x: a.x + a.width / 2,
          y: a.y + a.height / 2
        };

        const centerB = {
          x: b.x + b.width / 2,
          y: b.y + b.height / 2
        };

        return this.distance(denseCenter, centerA) - this.distance(denseCenter, centerB);
      })[0];
  }

  getQuadrantKey(point, container) {
    if (point.x < container.centerX && point.y < container.centerY) {
      return 'topLeft';
    }

    if (point.x >= container.centerX && point.y < container.centerY) {
      return 'topRight';
    }

    if (point.x < container.centerX && point.y >= container.centerY) {
      return 'bottomLeft';
    }

    return 'bottomRight';
  }

  getQuadrantVector(from, to) {
    const map = {
      topLeft: { x: -1, y: -1 },
      topRight: { x: 1, y: -1 },
      bottomLeft: { x: -1, y: 1 },
      bottomRight: { x: 1, y: 1 }
    };

    const source = map[from] || { x: 0, y: 0 };
    const target = map[to] || { x: 0, y: 0 };

    return {
      x: this.clamp(target.x - source.x, -1, 1),
      y: this.clamp(target.y - source.y, -1, 1)
    };
  }

  resolveCollisions(widgets) {
    let updated = this.cloneWidgets(widgets);
    let changed = true;
    let guard = 0;

    while (changed && guard < 30) {
      changed = false;
      guard++;

      for (let i = 0; i < updated.length; i++) {
        for (let j = i + 1; j < updated.length; j++) {
          const a = updated[i];
          const b = updated[j];

          if (!this.intersects(a, b)) continue;

          const overlapX = Math.min(a.x + a.width - b.x, b.x + b.width - a.x);
          const overlapY = Math.min(a.y + a.height - b.y, b.y + b.height - a.y);

          if (overlapX < overlapY) {
            const shift = overlapX + this.options.minGap;
            updated[j] = {
              ...b,
              x: b.x + shift
            };
          } else {
            const shift = overlapY + this.options.minGap;
            updated[j] = {
              ...b,
              y: b.y + shift
            };
          }

          changed = true;
        }
      }
    }

    return updated;
  }

  keepInsideContainer(widgets, container) {
    return widgets.map(widget => ({
      ...widget,
      x: this.clamp(
        widget.x,
        container.padding,
        Math.max(container.padding, container.width - container.padding - widget.width)
      ),
      y: this.clamp(
        widget.y,
        container.padding,
        Math.max(container.padding, container.height - container.padding - widget.height)
      )
    }));
  }

  calculateOverlapArea(a, b) {
    const xOverlap = Math.max(
      0,
      Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
    );

    const yOverlap = Math.max(
      0,
      Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
    );

    return xOverlap * yOverlap;
  }

  intersects(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  moveWidget(widgets, widgetId, dx, dy) {
    return widgets.map(widget => {
      if (widget.id !== widgetId) return widget;

      return {
        ...widget,
        x: widget.x + dx,
        y: widget.y + dy
      };
    });
  }

  getWidgetWeight(widget) {
    if (Number.isFinite(widget.weight)) {
      return Math.max(widget.weight, 1);
    }

    const area = widget.width * widget.height;
    const priority = this.toNumber(widget.priority, 1);

    return Math.max(1, area * priority);
  }

  getAverageWeight(widgets) {
    if (!widgets.length) return 1;

    const total = widgets.reduce((sum, widget) => {
      return sum + this.getWidgetWeight(widget);
    }, 0);

    return total / widgets.length;
  }

  getCenter(widget) {
    return {
      x: widget.x + widget.width / 2,
      y: widget.y + widget.height / 2
    };
  }

  getBounds(widgets) {
    if (!widgets.length) {
      return {
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        width: 0,
        height: 0
      };
    }

    const left = Math.min(...widgets.map(widget => widget.x));
    const top = Math.min(...widgets.map(widget => widget.y));
    const right = Math.max(...widgets.map(widget => widget.x + widget.width));
    const bottom = Math.max(...widgets.map(widget => widget.y + widget.height));

    return {
      left,
      top,
      right,
      bottom,
      width: right - left,
      height: bottom - top
    };
  }

  distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;

    return Math.sqrt(dx * dx + dy * dy);
  }

  cloneWidgets(widgets) {
    return widgets.map(widget => ({ ...widget }));
  }

  toNumber(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  createResult(layout, actions, improvement) {
    const container = this.resolveContainer(layout, {});

    return {
      layout,
      widgets: layout.widgets,
      actions,
      improvement: Number(improvement.toFixed(4)),
      score: this.calculateBalanceScore(layout.widgets, container),
      optimizer: 'BalanceOptimizer',
      optimizedAt: new Date().toISOString()
    };
  }
}