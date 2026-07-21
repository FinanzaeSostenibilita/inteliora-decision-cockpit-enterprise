/**
 * CollisionRecoveryEngine
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise recovery engine for resolving widget collisions after layout,
 * drag, resize, template application, responsive reflow, and optimizer passes.
 */

export default class CollisionRecoveryEngine {
  constructor(options = {}) {
    this.options = {
      gridSize: options.gridSize ?? 8,
      containerPadding: options.containerPadding ?? 16,
      minWidgetWidth: options.minWidgetWidth ?? 80,
      minWidgetHeight: options.minWidgetHeight ?? 60,
      maxIterations: options.maxIterations ?? 250,
      recoveryStep: options.recoveryStep ?? 8,
      allowVerticalExpansion: options.allowVerticalExpansion ?? true,
      allowHorizontalExpansion: options.allowHorizontalExpansion ?? false,
      preserveOriginalOrder: options.preserveOriginalOrder ?? true,
      strictContainerBounds: options.strictContainerBounds ?? true,
      collisionTolerance: options.collisionTolerance ?? 0,
      priorityKey: options.priorityKey ?? "priority",
      lockedKey: options.lockedKey ?? "locked",
      fixedKey: options.fixedKey ?? "fixed",
      debug: options.debug ?? false,
    };
  }

  recover(input = {}) {
    const context = this.normalizeContext(input);
    const widgets = this.prepareWidgets(context.widgets);

    if (widgets.length <= 1) {
      return this.buildResult(widgets, context, []);
    }

    let recoveredWidgets = this.snapWidgetsToGrid(widgets);
    recoveredWidgets = this.enforceMinimumSizes(recoveredWidgets);
    recoveredWidgets = this.enforceContainerBounds(recoveredWidgets, context);

    const recoveryLog = [];
    let iteration = 0;

    while (iteration < this.options.maxIterations) {
      const collisions = this.detectCollisions(recoveredWidgets);

      if (collisions.length === 0) {
        break;
      }

      const collision = collisions[0];
      const resolution = this.resolveCollision(recoveredWidgets, collision, context);

      recoveredWidgets = resolution.widgets;
      recoveryLog.push(resolution.log);

      iteration += 1;
    }

    recoveredWidgets = this.finalizeWidgets(recoveredWidgets, context);

    return this.buildResult(recoveredWidgets, context, recoveryLog);
  }

  normalizeContext(input) {
    const container = input.container || {};

    return {
      widgets: Array.isArray(input.widgets) ? input.widgets : [],
      container: {
        x: Number.isFinite(container.x) ? container.x : 0,
        y: Number.isFinite(container.y) ? container.y : 0,
        width: Number.isFinite(container.width) ? container.width : 1200,
        height: Number.isFinite(container.height) ? container.height : 800,
      },
      metadata: input.metadata || {},
    };
  }

  prepareWidgets(widgets) {
    return widgets
      .filter(Boolean)
      .map((widget, index) => {
        const width = this.getWidgetWidth(widget);
        const height = this.getWidgetHeight(widget);

        return {
          ...widget,
          id: widget.id ?? `widget-${index}`,
          x: this.safeNumber(widget.x, 0),
          y: this.safeNumber(widget.y, 0),
          width,
          height,
          _recoveryIndex: index,
          _originalX: this.safeNumber(widget.x, 0),
          _originalY: this.safeNumber(widget.y, 0),
          _originalWidth: width,
          _originalHeight: height,
        };
      })
      .sort((a, b) => this.compareWidgetPriority(a, b));
  }

  compareWidgetPriority(a, b) {
    const aLocked = this.isWidgetLocked(a);
    const bLocked = this.isWidgetLocked(b);

    if (aLocked && !bLocked) return -1;
    if (!aLocked && bLocked) return 1;

    const priorityKey = this.options.priorityKey;
    const aPriority = Number.isFinite(a[priorityKey]) ? a[priorityKey] : 0;
    const bPriority = Number.isFinite(b[priorityKey]) ? b[priorityKey] : 0;

    if (bPriority !== aPriority) {
      return bPriority - aPriority;
    }

    if (this.options.preserveOriginalOrder) {
      return a._recoveryIndex - b._recoveryIndex;
    }

    if (a.y !== b.y) return a.y - b.y;
    return a.x - b.x;
  }

  snapWidgetsToGrid(widgets) {
    return widgets.map((widget) => ({
      ...widget,
      x: this.snap(widget.x),
      y: this.snap(widget.y),
      width: this.snap(widget.width),
      height: this.snap(widget.height),
    }));
  }

  enforceMinimumSizes(widgets) {
    return widgets.map((widget) => ({
      ...widget,
      width: Math.max(widget.width, this.options.minWidgetWidth),
      height: Math.max(widget.height, this.options.minWidgetHeight),
    }));
  }

  enforceContainerBounds(widgets, context) {
    const { container } = context;
    const padding = this.options.containerPadding;

    return widgets.map((widget) => {
      if (this.isWidgetLocked(widget)) {
        return widget;
      }

      const maxX = container.width - padding - widget.width;
      const maxY = container.height - padding - widget.height;

      return {
        ...widget,
        x: this.clamp(widget.x, padding, Math.max(padding, maxX)),
        y: this.clamp(widget.y, padding, Math.max(padding, maxY)),
      };
    });
  }

  detectCollisions(widgets) {
    const collisions = [];

    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = i + 1; j < widgets.length; j += 1) {
        const a = widgets[i];
        const b = widgets[j];

        if (this.areColliding(a, b)) {
          collisions.push({
            a,
            b,
            overlap: this.calculateOverlap(a, b),
            severity: this.calculateCollisionSeverity(a, b),
          });
        }
      }
    }

    collisions.sort((c1, c2) => c2.severity - c1.severity);

    return collisions;
  }

  areColliding(a, b) {
    const tolerance = this.options.collisionTolerance;

    return !(
      a.x + a.width <= b.x + tolerance ||
      b.x + b.width <= a.x + tolerance ||
      a.y + a.height <= b.y + tolerance ||
      b.y + b.height <= a.y + tolerance
    );
  }

  calculateOverlap(a, b) {
    const xOverlap = Math.max(
      0,
      Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
    );

    const yOverlap = Math.max(
      0,
      Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
    );

    return {
      x: xOverlap,
      y: yOverlap,
      area: xOverlap * yOverlap,
    };
  }

  calculateCollisionSeverity(a, b) {
    const overlap = this.calculateOverlap(a, b);
    const minArea = Math.max(
      1,
      Math.min(a.width * a.height, b.width * b.height)
    );

    return overlap.area / minArea;
  }

  resolveCollision(widgets, collision, context) {
    const movable = this.selectMovableWidget(collision.a, collision.b);
    const anchor = movable.id === collision.a.id ? collision.b : collision.a;

    if (!movable || this.isWidgetLocked(movable)) {
      return {
        widgets,
        log: this.createLog("skipped_locked_collision", collision, null),
      };
    }

    const candidates = this.generateRecoveryCandidates(movable, anchor, context);
    const bestCandidate = this.findBestCandidate(widgets, movable, candidates, context);

    if (!bestCandidate) {
      const fallback = this.forceVerticalRecovery(widgets, movable, context);

      return {
        widgets: fallback.widgets,
        log: this.createLog("fallback_vertical_recovery", collision, fallback.widget),
      };
    }

    const recoveredWidgets = widgets.map((widget) =>
      widget.id === movable.id
        ? {
            ...widget,
            x: bestCandidate.x,
            y: bestCandidate.y,
          }
        : widget
    );

    return {
      widgets: recoveredWidgets,
      log: this.createLog("collision_recovered", collision, {
        id: movable.id,
        x: bestCandidate.x,
        y: bestCandidate.y,
      }),
    };
  }

  selectMovableWidget(a, b) {
    const aLocked = this.isWidgetLocked(a);
    const bLocked = this.isWidgetLocked(b);

    if (aLocked && !bLocked) return b;
    if (!aLocked && bLocked) return a;
    if (aLocked && bLocked) return null;

    const priorityKey = this.options.priorityKey;
    const aPriority = Number.isFinite(a[priorityKey]) ? a[priorityKey] : 0;
    const bPriority = Number.isFinite(b[priorityKey]) ? b[priorityKey] : 0;

    if (aPriority !== bPriority) {
      return aPriority < bPriority ? a : b;
    }

    if (a._recoveryIndex !== b._recoveryIndex) {
      return a._recoveryIndex > b._recoveryIndex ? a : b;
    }

    return a.y >= b.y ? a : b;
  }

  generateRecoveryCandidates(widget, anchor, context) {
    const step = this.options.recoveryStep;
    const gap = this.options.gridSize;
    const candidates = [];

    candidates.push({
      x: widget.x,
      y: anchor.y + anchor.height + gap,
      direction: "below",
    });

    candidates.push({
      x: anchor.x + anchor.width + gap,
      y: widget.y,
      direction: "right",
    });

    candidates.push({
      x: Math.max(this.options.containerPadding, anchor.x - widget.width - gap),
      y: widget.y,
      direction: "left",
    });

    candidates.push({
      x: widget.x,
      y: Math.max(this.options.containerPadding, anchor.y - widget.height - gap),
      direction: "above",
    });

    const radiusLimit = Math.max(
      context.container.width,
      context.container.height
    );

    for (let radius = step; radius <= radiusLimit; radius += step) {
      candidates.push(
        { x: widget.x, y: widget.y + radius, direction: "scan-down" },
        { x: widget.x + radius, y: widget.y, direction: "scan-right" },
        { x: widget.x - radius, y: widget.y, direction: "scan-left" },
        { x: widget.x, y: widget.y - radius, direction: "scan-up" },
        { x: widget.x + radius, y: widget.y + radius, direction: "scan-diagonal-down-right" },
        { x: widget.x - radius, y: widget.y + radius, direction: "scan-diagonal-down-left" }
      );
    }

    return candidates
      .map((candidate) => ({
        ...candidate,
        x: this.snap(candidate.x),
        y: this.snap(candidate.y),
      }))
      .filter((candidate, index, array) => {
        return (
          array.findIndex(
            (item) => item.x === candidate.x && item.y === candidate.y
          ) === index
        );
      });
  }

  findBestCandidate(widgets, movable, candidates, context) {
    const validCandidates = candidates
      .map((candidate) => this.normalizeCandidate(candidate, movable, context))
      .filter((candidate) =>
        this.isCandidateValid(widgets, movable, candidate, context)
      )
      .map((candidate) => ({
        ...candidate,
        score: this.scoreCandidate(movable, candidate, context),
      }))
      .sort((a, b) => a.score - b.score);

    return validCandidates[0] || null;
  }

  normalizeCandidate(candidate, widget, context) {
    const padding = this.options.containerPadding;
    const maxX = context.container.width - padding - widget.width;
    const maxY = context.container.height - padding - widget.height;

    let x = candidate.x;
    let y = candidate.y;

    if (this.options.strictContainerBounds) {
      x = this.clamp(x, padding, Math.max(padding, maxX));

      if (!this.options.allowVerticalExpansion) {
        y = this.clamp(y, padding, Math.max(padding, maxY));
      } else {
        y = Math.max(padding, y);
      }
    }

    return {
      ...candidate,
      x: this.snap(x),
      y: this.snap(y),
    };
  }

  isCandidateValid(widgets, movable, candidate, context) {
    const candidateWidget = {
      ...movable,
      x: candidate.x,
      y: candidate.y,
    };

    if (!this.isInsideHorizontalBounds(candidateWidget, context)) {
      return false;
    }

    if (!this.options.allowVerticalExpansion && !this.isInsideVerticalBounds(candidateWidget, context)) {
      return false;
    }

    return widgets.every((widget) => {
      if (widget.id === movable.id) return true;
      return !this.areColliding(candidateWidget, widget);
    });
  }

  scoreCandidate(widget, candidate, context) {
    const originalDistance =
      Math.abs(candidate.x - widget._originalX) +
      Math.abs(candidate.y - widget._originalY);

    const currentDistance =
      Math.abs(candidate.x - widget.x) +
      Math.abs(candidate.y - widget.y);

    const verticalPenalty = candidate.y > context.container.height ? 500 : 0;
    const horizontalPenalty = candidate.x < widget.x ? 80 : 0;

    return originalDistance * 1.5 + currentDistance + verticalPenalty + horizontalPenalty;
  }

  forceVerticalRecovery(widgets, movable, context) {
    const padding = this.options.containerPadding;
    const gap = this.options.gridSize;

    const maxBottom = widgets
      .filter((widget) => widget.id !== movable.id)
      .reduce((bottom, widget) => {
        return Math.max(bottom, widget.y + widget.height);
      }, padding);

    const recoveredWidget = {
      ...movable,
      x: this.snap(padding),
      y: this.snap(maxBottom + gap),
    };

    const recoveredWidgets = widgets.map((widget) =>
      widget.id === movable.id ? recoveredWidget : widget
    );

    return {
      widgets: recoveredWidgets,
      widget: recoveredWidget,
    };
  }

  finalizeWidgets(widgets, context) {
    let finalized = this.snapWidgetsToGrid(widgets);
    finalized = this.enforceMinimumSizes(finalized);

    if (this.options.strictContainerBounds) {
      finalized = finalized.map((widget) => {
        if (this.options.allowVerticalExpansion) {
          return {
            ...widget,
            x: this.clamp(
              widget.x,
              this.options.containerPadding,
              Math.max(
                this.options.containerPadding,
                context.container.width - this.options.containerPadding - widget.width
              )
            ),
            y: Math.max(this.options.containerPadding, widget.y),
          };
        }

        return widget;
      });
    }

    return finalized
      .sort((a, b) => a._recoveryIndex - b._recoveryIndex)
      .map((widget) => {
        const cleanWidget = { ...widget };

        delete cleanWidget._recoveryIndex;
        delete cleanWidget._originalX;
        delete cleanWidget._originalY;
        delete cleanWidget._originalWidth;
        delete cleanWidget._originalHeight;

        return cleanWidget;
      });
  }

  buildResult(widgets, context, recoveryLog) {
    const collisions = this.detectCollisions(
      widgets.map((widget, index) => ({
        ...widget,
        _recoveryIndex: index,
      }))
    );

    const requiredHeight = widgets.reduce((height, widget) => {
      return Math.max(height, widget.y + widget.height + this.options.containerPadding);
    }, context.container.height);

    return {
      widgets,
      success: collisions.length === 0,
      remainingCollisions: collisions.length,
      requiredContainerHeight: requiredHeight,
      recoveryLog: this.options.debug ? recoveryLog : [],
      metadata: {
        engine: "CollisionRecoveryEngine",
        recoveredAt: new Date().toISOString(),
        widgetCount: widgets.length,
        collisionFree: collisions.length === 0,
      },
    };
  }

  createLog(type, collision, widget) {
    return {
      type,
      widget,
      collision: {
        a: collision?.a?.id ?? null,
        b: collision?.b?.id ?? null,
        overlap: collision?.overlap ?? null,
        severity: collision?.severity ?? null,
      },
      timestamp: new Date().toISOString(),
    };
  }

  isWidgetLocked(widget) {
    return Boolean(widget?.[this.options.lockedKey] || widget?.[this.options.fixedKey]);
  }

  isInsideHorizontalBounds(widget, context) {
    const padding = this.options.containerPadding;

    if (this.options.allowHorizontalExpansion) {
      return widget.x >= padding;
    }

    return (
      widget.x >= padding &&
      widget.x + widget.width <= context.container.width - padding
    );
  }

  isInsideVerticalBounds(widget, context) {
    const padding = this.options.containerPadding;

    return (
      widget.y >= padding &&
      widget.y + widget.height <= context.container.height - padding
    );
  }

  getWidgetWidth(widget) {
    return this.safeNumber(
      widget.width ?? widget.w ?? widget.size?.width,
      this.options.minWidgetWidth
    );
  }

  getWidgetHeight(widget) {
    return this.safeNumber(
      widget.height ?? widget.h ?? widget.size?.height,
      this.options.minWidgetHeight
    );
  }

  safeNumber(value, fallback) {
    return Number.isFinite(Number(value)) ? Number(value) : fallback;
  }

  snap(value) {
    const grid = this.options.gridSize;

    if (!grid || grid <= 1) {
      return Math.round(value);
    }

    return Math.round(value / grid) * grid;
  }

  clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }
}