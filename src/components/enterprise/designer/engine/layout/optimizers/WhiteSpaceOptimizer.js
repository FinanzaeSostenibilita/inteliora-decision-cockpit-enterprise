/**
 * WhiteSpaceOptimizer.js
 *
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * Enterprise-grade optimizer for whitespace normalization, density balancing,
 * visual breathing room, and layout compactness refinement.
 */

export default class WhiteSpaceOptimizer {
  constructor(options = {}) {
    this.options = {
      minGap: 12,
      preferredGap: 20,
      maxGap: 48,
      containerPadding: 24,
      densityTarget: 0.72,
      maxIterations: 8,
      enableCompaction: true,
      enableGapReduction: true,
      enableBreathingRoom: true,
      enableDensityBalancing: true,
      enableEdgeNormalization: true,
      preserveOrder: true,
      tolerance: 4,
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

    const initialScore = this.calculateWhiteSpaceScore(widgets, container);

    for (let iteration = 0; iteration < this.options.maxIterations; iteration++) {
      const before = JSON.stringify(widgets);

      if (this.options.enableEdgeNormalization) {
        const result = this.normalizeEdges(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableGapReduction) {
        const result = this.reduceExcessiveGaps(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableCompaction) {
        const result = this.compactWhiteSpace(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableBreathingRoom) {
        const result = this.restoreBreathingRoom(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      if (this.options.enableDensityBalancing) {
        const result = this.balanceDensity(widgets, container);
        widgets = result.widgets;
        actions.push(...result.actions);
      }

      widgets = this.preventCollisions(widgets);

      if (before === JSON.stringify(widgets)) {
        break;
      }
    }

    const finalScore = this.calculateWhiteSpaceScore(widgets, container);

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
      height: Math.max(this.toNumber(safeWidget.height, 100), 1)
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
      padding: this.options.containerPadding
    };
  }

  normalizeEdges(widgets, container) {
    const actions = [];
    const bounds = this.getBounds(widgets);

    let dx = 0;
    let dy = 0;

    if (bounds.left < container.padding) {
      dx = container.padding - bounds.left;
    }

    if (bounds.top < container.padding) {
      dy = container.padding - bounds.top;
    }

    if (!dx && !dy) {
      return { widgets, actions };
    }

    const updated = widgets.map(widget => ({
      ...widget,
      x: widget.x + dx,
      y: widget.y + dy
    }));

    actions.push({
      type: 'EDGE_NORMALIZATION',
      dx,
      dy,
      reason: 'Widgets moved inside container padding boundary.'
    });

    return { widgets: updated, actions };
  }

  reduceExcessiveGaps(widgets, container) {
    let updated = this.cloneWidgets(widgets);
    const actions = [];

    const rows = this.groupRows(updated);
    for (const row of rows) {
      const sorted = [...row].sort((a, b) => a.x - b.x);

      for (let i = 1; i < sorted.length; i++) {
        const previous = sorted[i - 1];
        const current = sorted[i];

        const gap = current.x - (previous.x + previous.width);

        if (gap > this.options.maxGap) {
          const reduction = gap - this.options.preferredGap;
          updated = this.moveWidget(updated, current.id, -reduction, 0);

          actions.push({
            type: 'HORIZONTAL_WHITESPACE_REDUCTION',
            widgetId: current.id,
            reduction,
            previousGap: gap,
            targetGap: this.options.preferredGap
          });
        }
      }
    }

    const columns = this.groupColumns(updated);
    for (const column of columns) {
      const sorted = [...column].sort((a, b) => a.y - b.y);

      for (let i = 1; i < sorted.length; i++) {
        const previous = sorted[i - 1];
        const current = sorted[i];

        const gap = current.y - (previous.y + previous.height);

        if (gap > this.options.maxGap) {
          const reduction = gap - this.options.preferredGap;
          updated = this.moveWidget(updated, current.id, 0, -reduction);

          actions.push({
            type: 'VERTICAL_WHITESPACE_REDUCTION',
            widgetId: current.id,
            reduction,
            previousGap: gap,
            targetGap: this.options.preferredGap
          });
        }
      }
    }

    updated = this.keepInsideContainer(updated, container);

    return { widgets: updated, actions };
  }

  compactWhiteSpace(widgets, container) {
    let updated = this.cloneWidgets(widgets);
    const actions = [];

    const sorted = [...updated].sort((a, b) => {
      if (this.options.preserveOrder) {
        return a.y === b.y ? a.x - b.x : a.y - b.y;
      }

      return b.width * b.height - a.width * a.height;
    });

    for (const widget of sorted) {
      const current = updated.find(item => item.id === widget.id);
      if (!current) continue;

      const targetX = this.findCompactX(current, updated, container);
      const targetY = this.findCompactY({ ...current, x: targetX }, updated, container);

      const dx = targetX - current.x;
      const dy = targetY - current.y;

      if (Math.abs(dx) > this.options.tolerance || Math.abs(dy) > this.options.tolerance) {
        updated = this.updateWidget(updated, current.id, {
          x: targetX,
          y: targetY
        });

        actions.push({
          type: 'WHITESPACE_COMPACTION',
          widgetId: current.id,
          dx,
          dy,
          reason: 'Widget moved toward nearest compact position.'
        });
      }
    }

    return { widgets: updated, actions };
  }

  restoreBreathingRoom(widgets, container) {
    let updated = this.cloneWidgets(widgets);
    const actions = [];

    for (const widget of [...updated]) {
      const neighbors = this.getNearbyWidgets(widget, updated);

      for (const neighbor of neighbors) {
        const horizontalGap = this.horizontalGap(widget, neighbor);
        const verticalGap = this.verticalGap(widget, neighbor);

        if (this.overlapsVertically(widget, neighbor) && horizontalGap >= 0 && horizontalGap < this.options.minGap) {
          const shift = this.options.minGap - horizontalGap;
          const moveRight = widget.x <= neighbor.x ? neighbor.id : widget.id;

          updated = this.moveWidget(updated, moveRight, shift, 0);

          actions.push({
            type: 'BREATHING_ROOM_HORIZONTAL',
            widgetId: moveRight,
            shift,
            reason: 'Minimum horizontal breathing room restored.'
          });
        }

        if (this.overlapsHorizontally(widget, neighbor) && verticalGap >= 0 && verticalGap < this.options.minGap) {
          const shift = this.options.minGap - verticalGap;
          const moveDown = widget.y <= neighbor.y ? neighbor.id : widget.id;

          updated = this.moveWidget(updated, moveDown, 0, shift);

          actions.push({
            type: 'BREATHING_ROOM_VERTICAL',
            widgetId: moveDown,
            shift,
            reason: 'Minimum vertical breathing room restored.'
          });
        }
      }
    }

    updated = this.keepInsideContainer(updated, container);

    return { widgets: updated, actions };
  }

  balanceDensity(widgets, container) {
    const actions = [];
    let updated = this.cloneWidgets(widgets);

    const density = this.calculateDensity(updated, container);

    if (density > this.options.densityTarget + 0.12) {
      const result = this.expandLowWhitespaceAreas(updated, container);
      updated = result.widgets;
      actions.push(...result.actions);
    }

    if (density < this.options.densityTarget - 0.18) {
      const result = this.compressSparseAreas(updated, container);
      updated = result.widgets;
      actions.push(...result.actions);
    }

    return { widgets: updated, actions };
  }

  expandLowWhitespaceAreas(widgets, container) {
    let updated = this.cloneWidgets(widgets);
    const actions = [];

    const center = {
      x: container.width / 2,
      y: container.height / 2
    };

    for (const widget of updated) {
      const widgetCenter = this.getCenter(widget);
      const vector = {
        x: widgetCenter.x - center.x,
        y: widgetCenter.y - center.y
      };

      const length = Math.sqrt(vector.x * vector.x + vector.y * vector.y) || 1;
      const dx = Math.round((vector.x / length) * 6);
      const dy = Math.round((vector.y / length) * 6);

      updated = this.moveWidget(updated, widget.id, dx, dy);

      actions.push({
        type: 'DENSITY_EXPANSION',
        widgetId: widget.id,
        dx,
        dy,
        reason: 'Dense layout expanded to recover visual whitespace.'
      });
    }

    updated = this.keepInsideContainer(updated, container);

    return { widgets: updated, actions };
  }

  compressSparseAreas(widgets, container) {
    let updated = this.cloneWidgets(widgets);
    const actions = [];

    const bounds = this.getBounds(updated);
    const targetX = Math.max(container.padding, bounds.left);
    const targetY = Math.max(container.padding, bounds.top);

    for (const widget of updated) {
      const dx = widget.x > targetX ? -Math.min(10, widget.x - targetX) : 0;
      const dy = widget.y > targetY ? -Math.min(10, widget.y - targetY) : 0;

      if (dx || dy) {
        updated = this.moveWidget(updated, widget.id, dx, dy);

        actions.push({
          type: 'SPARSE_AREA_COMPRESSION',
          widgetId: widget.id,
          dx,
          dy,
          reason: 'Sparse layout compressed toward active content region.'
        });
      }
    }

    return { widgets: updated, actions };
  }

  findCompactX(widget, widgets, container) {
    let candidateX = container.padding;

    const blockers = widgets
      .filter(item => item.id !== widget.id && this.overlapsVertically(widget, item))
      .sort((a, b) => a.x - b.x);

    for (const blocker of blockers) {
      const proposed = blocker.x + blocker.width + this.options.preferredGap;

      if (proposed <= widget.x && proposed + widget.width <= container.width - container.padding) {
        candidateX = Math.max(candidateX, proposed);
      }
    }

    const candidate = {
      ...widget,
      x: candidateX
    };

    if (this.collidesWithAny(candidate, widgets)) {
      return widget.x;
    }

    return candidateX;
  }

  findCompactY(widget, widgets, container) {
    let candidateY = container.padding;

    const blockers = widgets
      .filter(item => item.id !== widget.id && this.overlapsHorizontally(widget, item))
      .sort((a, b) => a.y - b.y);

    for (const blocker of blockers) {
      const proposed = blocker.y + blocker.height + this.options.preferredGap;

      if (proposed <= widget.y && proposed + widget.height <= container.height - container.padding) {
        candidateY = Math.max(candidateY, proposed);
      }
    }

    const candidate = {
      ...widget,
      y: candidateY
    };

    if (this.collidesWithAny(candidate, widgets)) {
      return widget.y;
    }

    return candidateY;
  }

  preventCollisions(widgets) {
    let updated = this.cloneWidgets(widgets);
    let changed = true;
    let guard = 0;

    while (changed && guard < 20) {
      changed = false;
      guard++;

      for (let i = 0; i < updated.length; i++) {
        for (let j = i + 1; j < updated.length; j++) {
          const a = updated[i];
          const b = updated[j];

          if (this.intersects(a, b)) {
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
    }

    return updated;
  }

  keepInsideContainer(widgets, container) {
    return widgets.map(widget => ({
      ...widget,
      x: Math.min(
        Math.max(widget.x, container.padding),
        Math.max(container.padding, container.width - container.padding - widget.width)
      ),
      y: Math.min(
        Math.max(widget.y, container.padding),
        Math.max(container.padding, container.height - container.padding - widget.height)
      )
    }));
  }

  groupRows(widgets) {
    const rows = [];

    const sorted = [...widgets].sort((a, b) => a.y - b.y);

    for (const widget of sorted) {
      const row = rows.find(group =>
        group.some(item => this.overlapsVertically(widget, item))
      );

      if (row) {
        row.push(widget);
      } else {
        rows.push([widget]);
      }
    }

    return rows;
  }

  groupColumns(widgets) {
    const columns = [];

    const sorted = [...widgets].sort((a, b) => a.x - b.x);

    for (const widget of sorted) {
      const column = columns.find(group =>
        group.some(item => this.overlapsHorizontally(widget, item))
      );

      if (column) {
        column.push(widget);
      } else {
        columns.push([widget]);
      }
    }

    return columns;
  }

  getNearbyWidgets(widget, widgets) {
    return widgets.filter(item => {
      if (item.id === widget.id) return false;

      const dx = Math.abs(this.getCenter(widget).x - this.getCenter(item).x);
      const dy = Math.abs(this.getCenter(widget).y - this.getCenter(item).y);

      return dx <= widget.width + item.width + this.options.maxGap &&
        dy <= widget.height + item.height + this.options.maxGap;
    });
  }

  calculateWhiteSpaceScore(widgets, container) {
    if (!widgets.length) return 1;

    const density = this.calculateDensity(widgets, container);
    const densityScore = 1 - Math.abs(this.options.densityTarget - density);

    const gaps = this.collectGaps(widgets);
    const gapScore = gaps.length
      ? gaps.reduce((sum, gap) => {
          const distance = Math.abs(gap - this.options.preferredGap);
          return sum + Math.max(0, 1 - distance / this.options.maxGap);
        }, 0) / gaps.length
      : 1;

    const bounds = this.getBounds(widgets);
    const edgeScore = Math.max(
      0,
      1 -
        (
          Math.abs(bounds.left - container.padding) +
          Math.abs(bounds.top - container.padding)
        ) /
          (container.width + container.height)
    );

    return Number(((densityScore * 0.45) + (gapScore * 0.35) + (edgeScore * 0.2)).toFixed(4));
  }

  calculateDensity(widgets, container) {
    const widgetArea = widgets.reduce((sum, widget) => {
      return sum + widget.width * widget.height;
    }, 0);

    const availableArea = Math.max(
      1,
      (container.width - container.padding * 2) *
        (container.height - container.padding * 2)
    );

    return Math.min(1, widgetArea / availableArea);
  }

  collectGaps(widgets) {
    const gaps = [];

    for (const row of this.groupRows(widgets)) {
      const sorted = [...row].sort((a, b) => a.x - b.x);

      for (let i = 1; i < sorted.length; i++) {
        const gap = sorted[i].x - (sorted[i - 1].x + sorted[i - 1].width);
        if (gap >= 0) gaps.push(gap);
      }
    }

    for (const column of this.groupColumns(widgets)) {
      const sorted = [...column].sort((a, b) => a.y - b.y);

      for (let i = 1; i < sorted.length; i++) {
        const gap = sorted[i].y - (sorted[i - 1].y + sorted[i - 1].height);
        if (gap >= 0) gaps.push(gap);
      }
    }

    return gaps;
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

  getCenter(widget) {
    return {
      x: widget.x + widget.width / 2,
      y: widget.y + widget.height / 2
    };
  }

  horizontalGap(a, b) {
    if (a.x + a.width <= b.x) {
      return b.x - (a.x + a.width);
    }

    if (b.x + b.width <= a.x) {
      return a.x - (b.x + b.width);
    }

    return -1;
  }

  verticalGap(a, b) {
    if (a.y + a.height <= b.y) {
      return b.y - (a.y + a.height);
    }

    if (b.y + b.height <= a.y) {
      return a.y - (b.y + b.height);
    }

    return -1;
  }

  overlapsHorizontally(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x;
  }

  overlapsVertically(a, b) {
    return a.y < b.y + b.height && a.y + a.height > b.y;
  }

  intersects(a, b) {
    return this.overlapsHorizontally(a, b) && this.overlapsVertically(a, b);
  }

  collidesWithAny(widget, widgets) {
    return widgets.some(item => item.id !== widget.id && this.intersects(widget, item));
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

  updateWidget(widgets, widgetId, patch) {
    return widgets.map(widget => {
      if (widget.id !== widgetId) return widget;

      return {
        ...widget,
        ...patch
      };
    });
  }

  cloneWidgets(widgets) {
    return widgets.map(widget => ({ ...widget }));
  }

  toNumber(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  createResult(layout, actions, improvement) {
    return {
      layout,
      widgets: layout.widgets,
      actions,
      improvement: Number(improvement.toFixed(4)),
      score: this.calculateWhiteSpaceScore(
        layout.widgets,
        this.resolveContainer(layout, {})
      ),
      optimizer: 'WhiteSpaceOptimizer',
      optimizedAt: new Date().toISOString()
    };
  }
}