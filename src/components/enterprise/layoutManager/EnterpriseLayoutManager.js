/**
 * EnterpriseLayoutManager
 * Sprint I.7
 *
 * Gestisce layout logici enterprise separati dal Dashboard Engine.
 * Non modifica business logic, cockpit o architettura esistente.
 */

const DEFAULT_CELL_WIDTH = 1;
const DEFAULT_CELL_HEIGHT = 1;

export class EnterpriseLayoutManager {
  constructor(initialLayout = []) {
    this.layout = this.normalizeLayout(initialLayout);
  }

  normalizeLayout(layout = []) {
    if (!Array.isArray(layout)) return [];

    return layout.map((item, index) => ({
      id: item.id || item.widgetId || `widget-${index}`,
      widgetId: item.widgetId || item.id || `widget-${index}`,
      x: Number.isFinite(item.x) ? item.x : 0,
      y: Number.isFinite(item.y) ? item.y : index,
      w: Number.isFinite(item.w) ? item.w : DEFAULT_CELL_WIDTH,
      h: Number.isFinite(item.h) ? item.h : DEFAULT_CELL_HEIGHT,
      locked: Boolean(item.locked),
      resizable: item.resizable !== false,
      draggable: item.draggable !== false,
      metadata: item.metadata || {},
    }));
  }

  getLayout() {
    return [...this.layout];
  }

  setLayout(nextLayout = []) {
    this.layout = this.normalizeLayout(nextLayout);
    return this.getLayout();
  }

  updateItem(widgetId, updates = {}) {
    this.layout = this.layout.map((item) => {
      if (item.widgetId !== widgetId && item.id !== widgetId) {
        return item;
      }

      return {
        ...item,
        ...updates,
        x: Number.isFinite(updates.x) ? updates.x : item.x,
        y: Number.isFinite(updates.y) ? updates.y : item.y,
        w: Number.isFinite(updates.w) ? updates.w : item.w,
        h: Number.isFinite(updates.h) ? updates.h : item.h,
      };
    });

    return this.getLayout();
  }

  resetLayout(defaultLayout = []) {
    this.layout = this.normalizeLayout(defaultLayout);
    return this.getLayout();
  }

  serialize() {
    return JSON.stringify(this.layout);
  }

  restore(serializedLayout) {
    try {
      const parsed = JSON.parse(serializedLayout);
      this.layout = this.normalizeLayout(parsed);
      return this.getLayout();
    } catch {
      return this.getLayout();
    }
  }
}

export default EnterpriseLayoutManager;