/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * EnterpriseCollisionDetectionEngine
 *
 * Engine indipendente per rilevamento collisioni tra widget,
 * canvas bounds e aree riservate.
 */

export function detectCollisions(activeWidget, widgets = [], options = {}) {
  if (!activeWidget) {
    return createCollisionResult();
  }

  const activeRect = normalizeCollisionRect(activeWidget);
  const collisions = [];

  widgets
    .filter((widget) => widget && widget.id !== activeWidget.id)
    .forEach((widget) => {
      const targetRect = normalizeCollisionRect(widget);

      if (rectsOverlap(activeRect, targetRect)) {
        collisions.push({
          type: 'widget',
          targetId: widget.id,
          target: widget,
          overlap: calculateOverlap(activeRect, targetRect),
        });
      }
    });

  if (options.canvas) {
    const canvasCollision = detectCanvasCollision(activeRect, options.canvas);

    if (canvasCollision.hasCollision) {
      collisions.push(canvasCollision);
    }
  }

  if (Array.isArray(options.reservedAreas)) {
    options.reservedAreas.forEach((area, index) => {
      const areaRect = normalizeCollisionRect({
        id: area.id ?? `reserved-area-${index}`,
        ...area,
      });

      if (rectsOverlap(activeRect, areaRect)) {
        collisions.push({
          type: 'reserved-area',
          targetId: areaRect.id,
          target: area,
          overlap: calculateOverlap(activeRect, areaRect),
        });
      }
    });
  }

  return createCollisionResult(collisions);
}

export function hasCollision(activeWidget, widgets = [], options = {}) {
  return detectCollisions(activeWidget, widgets, options).hasCollision;
}

export function rectsOverlap(a, b) {
  return !(
    a.right <= b.left ||
    a.left >= b.right ||
    a.bottom <= b.top ||
    a.top >= b.bottom
  );
}

export function calculateOverlap(a, b) {
  const left = Math.max(a.left, b.left);
  const right = Math.min(a.right, b.right);
  const top = Math.max(a.top, b.top);
  const bottom = Math.min(a.bottom, b.bottom);

  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);

  return {
    x: left,
    y: top,
    width,
    height,
    area: width * height,
  };
}

export function detectCanvasCollision(rect, canvas = {}) {
  const canvasRect = normalizeCanvasRect(canvas);

  const violations = {
    left: rect.left < canvasRect.left,
    right: rect.right > canvasRect.right,
    top: rect.top < canvasRect.top,
    bottom: rect.bottom > canvasRect.bottom,
  };

  const hasCollision = Object.values(violations).some(Boolean);

  return {
    type: 'canvas-bounds',
    targetId: canvasRect.id,
    target: canvas,
    hasCollision,
    violations,
    overlap: null,
  };
}

export function normalizeCollisionRect(widget = {}) {
  const x = Number(widget.x ?? widget.left ?? 0);
  const y = Number(widget.y ?? widget.top ?? 0);
  const width = Number(widget.width ?? widget.w ?? 0);
  const height = Number(widget.height ?? widget.h ?? 0);

  return {
    id: widget.id ?? null,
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
    raw: widget,
  };
}

export function normalizeCanvasRect(canvas = {}) {
  const width = Number(canvas.width ?? 0);
  const height = Number(canvas.height ?? 0);

  return {
    id: canvas.id ?? 'canvas',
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

export function createCollisionResult(collisions = []) {
  return {
    hasCollision: collisions.length > 0,
    count: collisions.length,
    collisions,
  };
}

export function filterCollidingWidgets(activeWidget, widgets = []) {
  return detectCollisions(activeWidget, widgets).collisions
    .filter((collision) => collision.type === 'widget')
    .map((collision) => collision.target);
}

export function getLargestCollision(activeWidget, widgets = [], options = {}) {
  const result = detectCollisions(activeWidget, widgets, options);

  if (!result.hasCollision) return null;

  return result.collisions.reduce((largest, current) => {
    const currentArea = current.overlap?.area ?? 0;
    const largestArea = largest.overlap?.area ?? 0;

    return currentArea > largestArea ? current : largest;
  }, result.collisions[0]);
}

export default {
  detectCollisions,
  hasCollision,
  rectsOverlap,
  calculateOverlap,
  detectCanvasCollision,
  normalizeCollisionRect,
  normalizeCanvasRect,
  createCollisionResult,
  filterCollidingWidgets,
  getLargestCollision,
};