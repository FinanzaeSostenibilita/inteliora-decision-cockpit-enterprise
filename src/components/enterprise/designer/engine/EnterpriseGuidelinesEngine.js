/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * EnterpriseGuidelinesEngine
 *
 * Engine indipendente per la generazione di guide visuali enterprise
 * durante operazioni di drag, move, resize e alignment.
 *
 * Non dipende da cockpit, runtime, dashboard engine, repository,
 * business logic o data layer.
 */

const DEFAULT_GUIDELINE_CONFIG = {
  enabled: true,
  tolerance: 6,
  showCenterGuides: true,
  showEdgeGuides: true,
  showSpacingGuides: true,
  includeCanvasCenter: true,
};

export class EnterpriseGuidelinesEngine {
  constructor(config = {}) {
    this.config = {
      ...DEFAULT_GUIDELINE_CONFIG,
      ...config,
    };
  }

  configure(config = {}) {
    this.config = {
      ...this.config,
      ...config,
    };

    return this;
  }

  getConfig() {
    return { ...this.config };
  }

  generateGuidelines({
    activeItem,
    items = [],
    canvas = null,
  } = {}) {
    if (!this.config.enabled || !activeItem) {
      return this.createEmptyGuidelines();
    }

    const activeRect = this.normalizeRect(activeItem);
    const otherItems = items
      .filter((item) => item && item.id !== activeItem.id)
      .map((item) => this.normalizeRect(item));

    const guidelines = [];

    if (this.config.showEdgeGuides) {
      guidelines.push(
        ...this.generateEdgeGuidelines(activeRect, otherItems)
      );
    }

    if (this.config.showCenterGuides) {
      guidelines.push(
        ...this.generateCenterGuidelines(activeRect, otherItems)
      );
    }

    if (this.config.includeCanvasCenter && canvas) {
      guidelines.push(
        ...this.generateCanvasGuidelines(activeRect, canvas)
      );
    }

    if (this.config.showSpacingGuides) {
      guidelines.push(
        ...this.generateSpacingGuidelines(activeRect, otherItems)
      );
    }

    return {
      activeItemId: activeItem.id,
      guidelines,
      hasGuidelines: guidelines.length > 0,
    };
  }

  generateEdgeGuidelines(activeRect, items) {
    const guidelines = [];

    items.forEach((item) => {
      this.matchVerticalGuide(guidelines, activeRect.left, item.left, item, 'left');
      this.matchVerticalGuide(guidelines, activeRect.right, item.right, item, 'right');
      this.matchVerticalGuide(guidelines, activeRect.left, item.right, item, 'left-to-right');
      this.matchVerticalGuide(guidelines, activeRect.right, item.left, item, 'right-to-left');

      this.matchHorizontalGuide(guidelines, activeRect.top, item.top, item, 'top');
      this.matchHorizontalGuide(guidelines, activeRect.bottom, item.bottom, item, 'bottom');
      this.matchHorizontalGuide(guidelines, activeRect.top, item.bottom, item, 'top-to-bottom');
      this.matchHorizontalGuide(guidelines, activeRect.bottom, item.top, item, 'bottom-to-top');
    });

    return guidelines;
  }

  generateCenterGuidelines(activeRect, items) {
    const guidelines = [];

    items.forEach((item) => {
      this.matchVerticalGuide(
        guidelines,
        activeRect.centerX,
        item.centerX,
        item,
        'center-x'
      );

      this.matchHorizontalGuide(
        guidelines,
        activeRect.centerY,
        item.centerY,
        item,
        'center-y'
      );
    });

    return guidelines;
  }

  generateCanvasGuidelines(activeRect, canvas) {
    const canvasRect = this.normalizeCanvas(canvas);
    const guidelines = [];

    this.matchVerticalGuide(
      guidelines,
      activeRect.centerX,
      canvasRect.centerX,
      canvasRect,
      'canvas-center-x',
      'canvas'
    );

    this.matchHorizontalGuide(
      guidelines,
      activeRect.centerY,
      canvasRect.centerY,
      canvasRect,
      'canvas-center-y',
      'canvas'
    );

    return guidelines;
  }

  generateSpacingGuidelines(activeRect, items) {
    const guidelines = [];

    items.forEach((item) => {
      const horizontalGapLeft = activeRect.left - item.right;
      const horizontalGapRight = item.left - activeRect.right;
      const verticalGapTop = activeRect.top - item.bottom;
      const verticalGapBottom = item.top - activeRect.bottom;

      if (horizontalGapLeft >= 0) {
        guidelines.push(
          this.createSpacingGuide('horizontal-spacing', horizontalGapLeft, item.id)
        );
      }

      if (horizontalGapRight >= 0) {
        guidelines.push(
          this.createSpacingGuide('horizontal-spacing', horizontalGapRight, item.id)
        );
      }

      if (verticalGapTop >= 0) {
        guidelines.push(
          this.createSpacingGuide('vertical-spacing', verticalGapTop, item.id)
        );
      }

      if (verticalGapBottom >= 0) {
        guidelines.push(
          this.createSpacingGuide('vertical-spacing', verticalGapBottom, item.id)
        );
      }
    });

    return guidelines;
  }

  matchVerticalGuide(
    guidelines,
    activeValue,
    targetValue,
    target,
    reason,
    scope = 'widget'
  ) {
    const distance = Math.abs(activeValue - targetValue);

    if (distance <= this.config.tolerance) {
      guidelines.push({
        type: 'vertical',
        axis: 'x',
        position: targetValue,
        reason,
        scope,
        targetId: target.id || null,
        distance,
      });
    }
  }

  matchHorizontalGuide(
    guidelines,
    activeValue,
    targetValue,
    target,
    reason,
    scope = 'widget'
  ) {
    const distance = Math.abs(activeValue - targetValue);

    if (distance <= this.config.tolerance) {
      guidelines.push({
        type: 'horizontal',
        axis: 'y',
        position: targetValue,
        reason,
        scope,
        targetId: target.id || null,
        distance,
      });
    }
  }

  createSpacingGuide(type, spacing, targetId = null) {
    return {
      type,
      axis: type === 'horizontal-spacing' ? 'x' : 'y',
      spacing,
      targetId,
      scope: 'spacing',
    };
  }

  normalizeRect(item) {
    const x = Number(item.x ?? item.left ?? 0);
    const y = Number(item.y ?? item.top ?? 0);
    const width = Number(item.width ?? item.w ?? 0);
    const height = Number(item.height ?? item.h ?? 0);

    return {
      id: item.id,
      x,
      y,
      width,
      height,
      left: x,
      top: y,
      right: x + width,
      bottom: y + height,
      centerX: x + width / 2,
      centerY: y + height / 2,
      raw: item,
    };
  }

  normalizeCanvas(canvas) {
    const width = Number(canvas.width ?? 0);
    const height = Number(canvas.height ?? 0);

    return {
      id: canvas.id || 'canvas',
      x: 0,
      y: 0,
      width,
      height,
      left: 0,
      top: 0,
      right: width,
      bottom: height,
      centerX: width / 2,
      centerY: height / 2,
      raw: canvas,
    };
  }

  createEmptyGuidelines() {
    return {
      activeItemId: null,
      guidelines: [],
      hasGuidelines: false,
    };
  }
}

export default EnterpriseGuidelinesEngine;