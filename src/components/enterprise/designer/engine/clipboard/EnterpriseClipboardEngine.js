/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Clipboard Engine
 *
 * Modulo Clipboard enterprise-grade per designer visuale.
 */

export default class EnterpriseClipboardEngine {
  constructor(options = {}) {
    this.options = {
      namespace: 'inteliora.enterprise.clipboard',
      pasteOffset: 24,
      maxClipboardItems: 100,
      preserveIdsOnCopy: false,
      generateIdPrefix: 'widget',
      enableLocalStorage: true,
      storageKey: 'inteliora.enterprise.clipboard',
      ...options,
    };

    this.clipboard = {
      type: null,
      items: [],
      metadata: null,
      timestamp: null,
      source: null,
    };

    this.listeners = new Map();
    this.idCounter = 0;

    if (this.options.enableLocalStorage) {
      this.restoreFromStorage();
    }
  }

  copy(selection = [], context = {}) {
    const items = this.normalizeSelection(selection);

    if (!items.length) {
      return this.clear();
    }

    this.clipboard = {
      type: 'copy',
      items: this.serializeItems(items),
      metadata: this.createMetadata(items, context),
      timestamp: Date.now(),
      source: context.source || null,
    };

    this.persist();
    this.emit('copy', this.getClipboardState());

    return this.getClipboardState();
  }

  cut(selection = [], context = {}) {
    const items = this.normalizeSelection(selection);

    if (!items.length) {
      return this.clear();
    }

    this.clipboard = {
      type: 'cut',
      items: this.serializeItems(items),
      metadata: this.createMetadata(items, context),
      timestamp: Date.now(),
      source: context.source || null,
    };

    this.persist();
    this.emit('cut', this.getClipboardState());

    return this.getClipboardState();
  }

  paste(context = {}) {
    if (!this.hasContent()) {
      return [];
    }

    const offset = this.resolvePasteOffset(context);
    const pastedItems = this.clipboard.items.map((item, index) => {
      const cloned = this.deserializeItem(item);

      cloned.id = this.options.preserveIdsOnCopy
        ? cloned.id
        : this.generateWidgetId(cloned, context, index);

      cloned.x = this.safeNumber(cloned.x) + offset.x;
      cloned.y = this.safeNumber(cloned.y) + offset.y;

      cloned.selected = false;
      cloned.locked = Boolean(cloned.locked);
      cloned.createdAt = cloned.createdAt || new Date().toISOString();
      cloned.updatedAt = new Date().toISOString();

      cloned.clipboard = {
        pasted: true,
        sourceType: this.clipboard.type,
        sourceTimestamp: this.clipboard.timestamp,
      };

      return cloned;
    });

    this.emit('paste', {
      items: pastedItems,
      clipboard: this.getClipboardState(),
      context,
    });

    if (this.clipboard.type === 'cut' && context.clearCutAfterPaste !== false) {
      this.clear();
    }

    return pastedItems;
  }

  duplicate(selection = [], context = {}) {
    const previousClipboard = this.getClipboardState();

    this.copy(selection, {
      ...context,
      source: 'duplicate',
    });

    const duplicated = this.paste({
      ...context,
      offset: context.offset || {
        x: this.options.pasteOffset,
        y: this.options.pasteOffset,
      },
      clearCutAfterPaste: false,
    });

    this.clipboard = previousClipboard;
    this.persist();

    this.emit('duplicate', {
      items: duplicated,
      context,
    });

    return duplicated;
  }

  clear() {
    this.clipboard = {
      type: null,
      items: [],
      metadata: null,
      timestamp: null,
      source: null,
    };

    this.persist();
    this.emit('clear', this.getClipboardState());

    return this.getClipboardState();
  }

  hasContent() {
    return Array.isArray(this.clipboard.items) && this.clipboard.items.length > 0;
  }

  getClipboardState() {
    return {
      type: this.clipboard.type,
      items: this.clipboard.items.map((item) => this.deserializeItem(item)),
      metadata: this.clipboard.metadata ? { ...this.clipboard.metadata } : null,
      timestamp: this.clipboard.timestamp,
      source: this.clipboard.source,
      hasContent: this.hasContent(),
    };
  }

  getClipboardSummary() {
    return {
      type: this.clipboard.type,
      count: this.clipboard.items.length,
      timestamp: this.clipboard.timestamp,
      source: this.clipboard.source,
      bounds: this.clipboard.metadata?.bounds || null,
    };
  }

  normalizeSelection(selection) {
    if (!selection) return [];

    const list = Array.isArray(selection) ? selection : [selection];

    return list
      .filter(Boolean)
      .slice(0, this.options.maxClipboardItems)
      .map((item) => this.normalizeWidget(item));
  }

  normalizeWidget(widget) {
    return {
      ...widget,
      id: widget.id ?? this.generateWidgetId(widget),
      x: this.safeNumber(widget.x),
      y: this.safeNumber(widget.y),
      width: this.safeNumber(widget.width, 240),
      height: this.safeNumber(widget.height, 160),
      type: widget.type || 'widget',
      props: widget.props ? this.deepClone(widget.props) : {},
      config: widget.config ? this.deepClone(widget.config) : {},
      data: widget.data ? this.deepClone(widget.data) : undefined,
    };
  }

  serializeItems(items) {
    return items.map((item) => JSON.stringify(this.deepClone(item)));
  }

  deserializeItem(serialized) {
    if (typeof serialized === 'string') {
      return JSON.parse(serialized);
    }

    return this.deepClone(serialized);
  }

  createMetadata(items, context = {}) {
    const bounds = this.calculateBounds(items);

    return {
      count: items.length,
      bounds,
      context: {
        canvasId: context.canvasId || null,
        dashboardId: context.dashboardId || null,
        userId: context.userId || null,
      },
      schemaVersion: '2.0',
    };
  }

  calculateBounds(items) {
    if (!items.length) {
      return null;
    }

    const minX = Math.min(...items.map((item) => this.safeNumber(item.x)));
    const minY = Math.min(...items.map((item) => this.safeNumber(item.y)));
    const maxX = Math.max(
      ...items.map((item) => this.safeNumber(item.x) + this.safeNumber(item.width))
    );
    const maxY = Math.max(
      ...items.map((item) => this.safeNumber(item.y) + this.safeNumber(item.height))
    );

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  resolvePasteOffset(context = {}) {
    if (context.offset) {
      return {
        x: this.safeNumber(context.offset.x),
        y: this.safeNumber(context.offset.y),
      };
    }

    if (context.pointer && this.clipboard.metadata?.bounds) {
      return {
        x: this.safeNumber(context.pointer.x) - this.clipboard.metadata.bounds.x,
        y: this.safeNumber(context.pointer.y) - this.clipboard.metadata.bounds.y,
      };
    }

    return {
      x: this.options.pasteOffset,
      y: this.options.pasteOffset,
    };
  }

  generateWidgetId(widget = {}, context = {}, index = 0) {
    const prefix =
      widget.type ||
      context.prefix ||
      this.options.generateIdPrefix ||
      'widget';

    this.idCounter += 1;

    return `${prefix}_${Date.now()}_${index}_${this.idCounter}`;
  }

  persist() {
    if (!this.options.enableLocalStorage || typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(
        this.options.storageKey,
        JSON.stringify(this.clipboard)
      );
    } catch (error) {
      this.emit('error', {
        operation: 'persist',
        error,
      });
    }
  }

  restoreFromStorage() {
    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      const stored = localStorage.getItem(this.options.storageKey);

      if (!stored) return;

      const parsed = JSON.parse(stored);

      if (this.isValidClipboardPayload(parsed)) {
        this.clipboard = parsed;
        this.emit('restore', this.getClipboardState());
      }
    } catch (error) {
      this.emit('error', {
        operation: 'restore',
        error,
      });
    }
  }

  isValidClipboardPayload(payload) {
    return (
      payload &&
      typeof payload === 'object' &&
      Array.isArray(payload.items) &&
      ('type' in payload)
    );
  }

  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    return () => this.off(eventName, callback);
  }

  off(eventName, callback) {
    if (!this.listeners.has(eventName)) return;

    this.listeners.get(eventName).delete(callback);
  }

  emit(eventName, payload) {
    if (!this.listeners.has(eventName)) return;

    for (const callback of this.listeners.get(eventName)) {
      try {
        callback(payload);
      } catch (error) {
        console.error(`[EnterpriseClipboardEngine] listener error: ${eventName}`, error);
      }
    }
  }

  deepClone(value) {
    if (value === undefined || value === null) {
      return value;
    }

    return JSON.parse(JSON.stringify(value));
  }

  safeNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
  }

  destroy() {
    this.listeners.clear();
    this.clear();
  }
}