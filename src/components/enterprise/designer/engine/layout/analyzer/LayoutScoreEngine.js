/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * LayoutScoreEngine
 *
 * Enterprise-grade scoring engine for dashboard layouts.
 * Independent, deterministic, modular and optimizer-ready.
 */

class LayoutScoreEngine {
  constructor(config = {}) {
    this.config = {
      scoreScale: config.scoreScale ?? 100,
      precision: config.precision ?? 2,

      weights: {
        alignment: config.weights?.alignment ?? 0.18,
        spacing: config.weights?.spacing ?? 0.16,
        density: config.weights?.density ?? 0.14,
        balance: config.weights?.balance ?? 0.14,
        collision: config.weights?.collision ?? 0.16,
        whitespace: config.weights?.whitespace ?? 0.12,
        containment: config.weights?.containment ?? 0.10
      },

      thresholds: {
        excellent: config.thresholds?.excellent ?? 90,
        good: config.thresholds?.good ?? 75,
        acceptable: config.thresholds?.acceptable ?? 60,
        poor: config.thresholds?.poor ?? 40
      },

      spacingTolerance: config.spacingTolerance ?? 8,
      alignmentTolerance: config.alignmentTolerance ?? 6,
      densityTarget: config.densityTarget ?? 0.68,
      densityTolerance: config.densityTolerance ?? 0.22,

      minimumWidgetWidth: config.minimumWidgetWidth ?? 80,
      minimumWidgetHeight: config.minimumWidgetHeight ?? 60
    };
  }

  score(layoutInput = {}) {
    const normalized = this.normalizeInput(layoutInput);
    const { widgets, container } = normalized;

    if (!widgets.length) {
      return this.buildEmptyScore();
    }

    const metrics = {
      alignment: this.scoreAlignment(widgets),
      spacing: this.scoreSpacing(widgets),
      density: this.scoreDensity(widgets, container),
      balance: this.scoreBalance(widgets, container),
      collision: this.scoreCollision(widgets),
      whitespace: this.scoreWhitespace(widgets, container),
      containment: this.scoreContainment(widgets, container)
    };

    const total = this.calculateWeightedScore(metrics);
    const grade = this.resolveGrade(total);
    const issues = this.detectIssues(metrics, widgets, container);
    const recommendations = this.buildRecommendations(metrics, issues);

    return {
      score: total,
      grade,
      status: this.resolveStatus(total),
      metrics,
      issues,
      recommendations,
      metadata: {
        widgetCount: widgets.length,
        container,
        weights: this.config.weights,
        generatedAt: new Date().toISOString()
      }
    };
  }

  normalizeInput(input) {
    const container = {
      x: Number(input.container?.x ?? 0),
      y: Number(input.container?.y ?? 0),
      width: Math.max(Number(input.container?.width ?? input.width ?? 1200), 1),
      height: Math.max(Number(input.container?.height ?? input.height ?? 800), 1)
    };

    const sourceWidgets = Array.isArray(input.widgets)
      ? input.widgets
      : Array.isArray(input.items)
        ? input.items
        : [];

    const widgets = sourceWidgets
      .map((widget, index) => this.normalizeWidget(widget, index))
      .filter(Boolean);

    return { widgets, container };
  }

  normalizeWidget(widget, index) {
    if (!widget || typeof widget !== "object") {
      return null;
    }

    const x = Number(widget.x ?? widget.left ?? widget.position?.x ?? 0);
    const y = Number(widget.y ?? widget.top ?? widget.position?.y ?? 0);
    const width = Number(widget.width ?? widget.w ?? widget.size?.width ?? 0);
    const height = Number(widget.height ?? widget.h ?? widget.size?.height ?? 0);

    return {
      id: widget.id ?? widget.key ?? `widget-${index}`,
      x,
      y,
      width: Math.max(width, this.config.minimumWidgetWidth),
      height: Math.max(height, this.config.minimumWidgetHeight),
      original: widget
    };
  }

  scoreAlignment(widgets) {
    const tolerance = this.config.alignmentTolerance;

    let alignedPairs = 0;
    let totalPairs = 0;

    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = i + 1; j < widgets.length; j += 1) {
        totalPairs += 1;

        const a = widgets[i];
        const b = widgets[j];

        const aligned =
          this.close(a.x, b.x, tolerance) ||
          this.close(a.y, b.y, tolerance) ||
          this.close(a.x + a.width, b.x + b.width, tolerance) ||
          this.close(a.y + a.height, b.y + b.height, tolerance) ||
          this.close(a.x + a.width / 2, b.x + b.width / 2, tolerance) ||
          this.close(a.y + a.height / 2, b.y + b.height / 2, tolerance);

        if (aligned) alignedPairs += 1;
      }
    }

    if (totalPairs === 0) return this.metric(100, "Single widget layout.");

    return this.metric((alignedPairs / totalPairs) * 100, `${alignedPairs}/${totalPairs} widget pairs aligned.`);
  }

  scoreSpacing(widgets) {
    if (widgets.length <= 1) {
      return this.metric(100, "Single widget layout.");
    }

    const gaps = this.calculateNearestGaps(widgets);

    if (!gaps.length) {
      return this.metric(100, "No measurable spacing variance.");
    }

    const average = this.average(gaps);
    const variance = this.average(gaps.map((gap) => Math.abs(gap - average)));
    const tolerance = this.config.spacingTolerance;

    const penalty = Math.min(variance / Math.max(tolerance, 1), 1);
    const score = 100 * (1 - penalty);

    return this.metric(score, `Average gap ${this.round(average)}px, variance ${this.round(variance)}px.`);
  }

  scoreDensity(widgets, container) {
    const usedArea = widgets.reduce((sum, widget) => sum + widget.width * widget.height, 0);
    const containerArea = container.width * container.height;
    const density = usedArea / containerArea;

    const distance = Math.abs(density - this.config.densityTarget);
    const penalty = Math.min(distance / this.config.densityTolerance, 1);
    const score = 100 * (1 - penalty);

    return this.metric(score, `Density ${this.round(density * 100)}%.`);
  }

  scoreBalance(widgets, container) {
    const centerX = container.x + container.width / 2;
    const centerY = container.y + container.height / 2;

    let leftArea = 0;
    let rightArea = 0;
    let topArea = 0;
    let bottomArea = 0;

    widgets.forEach((widget) => {
      const area = widget.width * widget.height;
      const widgetCenterX = widget.x + widget.width / 2;
      const widgetCenterY = widget.y + widget.height / 2;

      if (widgetCenterX < centerX) leftArea += area;
      else rightArea += area;

      if (widgetCenterY < centerY) topArea += area;
      else bottomArea += area;
    });

    const horizontalBalance = this.balanceRatio(leftArea, rightArea);
    const verticalBalance = this.balanceRatio(topArea, bottomArea);

    const score = ((horizontalBalance + verticalBalance) / 2) * 100;

    return this.metric(score, `Horizontal balance ${this.round(horizontalBalance * 100)}%, vertical balance ${this.round(verticalBalance * 100)}%.`);
  }

  scoreCollision(widgets) {
    const collisions = this.detectCollisions(widgets);

    if (!collisions.length) {
      return this.metric(100, "No collisions detected.");
    }

    const maxPairs = (widgets.length * (widgets.length - 1)) / 2;
    const collisionRatio = collisions.length / Math.max(maxPairs, 1);
    const score = 100 * (1 - Math.min(collisionRatio * 2, 1));

    return this.metric(score, `${collisions.length} collision(s) detected.`);
  }

  scoreWhitespace(widgets, container) {
    const boundingBox = this.calculateBoundingBox(widgets);

    if (!boundingBox) {
      return this.metric(100, "No whitespace pressure.");
    }

    const usedArea = widgets.reduce((sum, widget) => sum + widget.width * widget.height, 0);
    const boundingArea = boundingBox.width * boundingBox.height;
    const compactness = usedArea / Math.max(boundingArea, 1);

    const containerUsage = boundingArea / Math.max(container.width * container.height, 1);
    const whitespaceScore = compactness * 70 + Math.min(containerUsage, 1) * 30;

    return this.metric(whitespaceScore, `Compactness ${this.round(compactness * 100)}%.`);
  }

  scoreContainment(widgets, container) {
    const outsideWidgets = widgets.filter((widget) => !this.isInsideContainer(widget, container));

    if (!outsideWidgets.length) {
      return this.metric(100, "All widgets are inside container.");
    }

    const ratio = outsideWidgets.length / widgets.length;
    const score = 100 * (1 - ratio);

    return this.metric(score, `${outsideWidgets.length} widget(s) outside container.`);
  }

  calculateWeightedScore(metrics) {
    const weights = this.config.weights;

    const raw =
      metrics.alignment.value * weights.alignment +
      metrics.spacing.value * weights.spacing +
      metrics.density.value * weights.density +
      metrics.balance.value * weights.balance +
      metrics.collision.value * weights.collision +
      metrics.whitespace.value * weights.whitespace +
      metrics.containment.value * weights.containment;

    return this.round(raw);
  }

  detectIssues(metrics, widgets, container) {
    const issues = [];

    Object.entries(metrics).forEach(([key, metric]) => {
      if (metric.value < this.config.thresholds.acceptable) {
        issues.push({
          type: key,
          severity: this.resolveIssueSeverity(metric.value),
          score: metric.value,
          message: metric.message
        });
      }
    });

    const collisions = this.detectCollisions(widgets);
    collisions.forEach((collision) => {
      issues.push({
        type: "collision-detail",
        severity: "critical",
        widgets: [collision.a.id, collision.b.id],
        overlapArea: this.round(collision.overlapArea),
        message: `Widgets ${collision.a.id} and ${collision.b.id} overlap.`
      });
    });

    widgets.forEach((widget) => {
      if (!this.isInsideContainer(widget, container)) {
        issues.push({
          type: "containment-detail",
          severity: "high",
          widget: widget.id,
          message: `Widget ${widget.id} exceeds container bounds.`
        });
      }
    });

    return issues;
  }

  buildRecommendations(metrics, issues) {
    const recommendations = [];

    if (metrics.alignment.value < this.config.thresholds.good) {
      recommendations.push({
        target: "alignment",
        action: "Run AlignmentOptimizer to normalize left, right, center and baseline alignment."
      });
    }

    if (metrics.spacing.value < this.config.thresholds.good) {
      recommendations.push({
        target: "spacing",
        action: "Run GapOptimizer to equalize horizontal and vertical spacing."
      });
    }

    if (metrics.density.value < this.config.thresholds.good) {
      recommendations.push({
        target: "density",
        action: "Run SizeOptimizer or ResponsiveLayoutEngine to improve layout density."
      });
    }

    if (metrics.balance.value < this.config.thresholds.good) {
      recommendations.push({
        target: "balance",
        action: "Run BalanceOptimizer to redistribute visual weight across the canvas."
      });
    }

    if (metrics.collision.value < 100 || issues.some((issue) => issue.type === "collision-detail")) {
      recommendations.push({
        target: "collision",
        action: "Run CollisionRecoveryEngine before applying final layout persistence."
      });
    }

    if (metrics.whitespace.value < this.config.thresholds.good) {
      recommendations.push({
        target: "whitespace",
        action: "Run WhiteSpaceOptimizer to reduce unused or fragmented empty regions."
      });
    }

    if (metrics.containment.value < 100) {
      recommendations.push({
        target: "containment",
        action: "Run Auto Container Resize or ResponsiveLayoutEngine to restore containment."
      });
    }

    return recommendations;
  }

  detectCollisions(widgets) {
    const collisions = [];

    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = i + 1; j < widgets.length; j += 1) {
        const a = widgets[i];
        const b = widgets[j];

        const overlapWidth = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
        const overlapHeight = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
        const overlapArea = overlapWidth * overlapHeight;

        if (overlapArea > 0) {
          collisions.push({ a, b, overlapWidth, overlapHeight, overlapArea });
        }
      }
    }

    return collisions;
  }

  calculateNearestGaps(widgets) {
    const gaps = [];

    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = i + 1; j < widgets.length; j += 1) {
        const a = widgets[i];
        const b = widgets[j];

        const horizontalGap = this.horizontalGap(a, b);
        const verticalGap = this.verticalGap(a, b);

        if (horizontalGap !== null) gaps.push(horizontalGap);
        if (verticalGap !== null) gaps.push(verticalGap);
      }
    }

    return gaps.filter((gap) => Number.isFinite(gap) && gap >= 0);
  }

  horizontalGap(a, b) {
    const verticalOverlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

    if (verticalOverlap <= 0) return null;

    if (a.x + a.width <= b.x) return b.x - (a.x + a.width);
    if (b.x + b.width <= a.x) return a.x - (b.x + b.width);

    return 0;
  }

  verticalGap(a, b) {
    const horizontalOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);

    if (horizontalOverlap <= 0) return null;

    if (a.y + a.height <= b.y) return b.y - (a.y + a.height);
    if (b.y + b.height <= a.y) return a.y - (b.y + b.height);

    return 0;
  }

  calculateBoundingBox(widgets) {
    if (!widgets.length) return null;

    const minX = Math.min(...widgets.map((widget) => widget.x));
    const minY = Math.min(...widgets.map((widget) => widget.y));
    const maxX = Math.max(...widgets.map((widget) => widget.x + widget.width));
    const maxY = Math.max(...widgets.map((widget) => widget.y + widget.height));

    return {
      x: minX,
      y: minY,
      width: Math.max(maxX - minX, 1),
      height: Math.max(maxY - minY, 1)
    };
  }

  isInsideContainer(widget, container) {
    return (
      widget.x >= container.x &&
      widget.y >= container.y &&
      widget.x + widget.width <= container.x + container.width &&
      widget.y + widget.height <= container.y + container.height
    );
  }

  balanceRatio(a, b) {
    const total = a + b;

    if (total === 0) return 1;

    return 1 - Math.abs(a - b) / total;
  }

  close(a, b, tolerance) {
    return Math.abs(a - b) <= tolerance;
  }

  average(values) {
    if (!values.length) return 0;

    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  metric(value, message) {
    return {
      value: this.round(this.clamp(value, 0, this.config.scoreScale)),
      message
    };
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  round(value) {
    const factor = 10 ** this.config.precision;
    return Math.round(value * factor) / factor;
  }

  resolveGrade(score) {
    if (score >= this.config.thresholds.excellent) return "A";
    if (score >= this.config.thresholds.good) return "B";
    if (score >= this.config.thresholds.acceptable) return "C";
    if (score >= this.config.thresholds.poor) return "D";
    return "E";
  }

  resolveStatus(score) {
    if (score >= this.config.thresholds.excellent) return "excellent";
    if (score >= this.config.thresholds.good) return "good";
    if (score >= this.config.thresholds.acceptable) return "acceptable";
    if (score >= this.config.thresholds.poor) return "poor";
    return "critical";
  }

  resolveIssueSeverity(score) {
    if (score < this.config.thresholds.poor) return "critical";
    if (score < this.config.thresholds.acceptable) return "high";
    if (score < this.config.thresholds.good) return "medium";
    return "low";
  }

  buildEmptyScore() {
    return {
      score: 100,
      grade: "A",
      status: "excellent",
      metrics: {
        alignment: this.metric(100, "No widgets to align."),
        spacing: this.metric(100, "No widgets to space."),
        density: this.metric(100, "No widgets to evaluate."),
        balance: this.metric(100, "No widgets to balance."),
        collision: this.metric(100, "No collisions possible."),
        whitespace: this.metric(100, "No whitespace pressure."),
        containment: this.metric(100, "No containment issues.")
      },
      issues: [],
      recommendations: [],
      metadata: {
        widgetCount: 0,
        generatedAt: new Date().toISOString()
      }
    };
  }
}

export default LayoutScoreEngine;