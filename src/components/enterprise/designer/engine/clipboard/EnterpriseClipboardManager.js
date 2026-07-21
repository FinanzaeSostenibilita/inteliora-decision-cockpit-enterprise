/**
 * EnterpriseClipboardManager.js
 *
 * Path:
 * src/components/enterprise/designer/engine/clipboard/EnterpriseClipboardManager.js
 */

import EnterpriseClipboardEngine from './EnterpriseClipboardEngine';
import EnterpriseClipboardSerializer from './EnterpriseClipboardSerializer';
import EnterpriseClipboardValidator from './EnterpriseClipboardValidator';
import EnterpriseClipboardSecurity from './EnterpriseClipboardSecurity';

export default class EnterpriseClipboardManager {
  static STATES = Object.freeze({
    IDLE: 'idle',
    COPYING: 'copying',
    CUTTING: 'cutting',
    PASTING: 'pasting',
    DUPLICATING: 'duplicating',
    IMPORTING: 'importing',
    EXPORTING: 'exporting',
    ERROR: 'error',
    ROLLBACK: 'rollback',
    DISPOSED: 'disposed',
  });

  static EVENTS = Object.freeze({
    STATE_CHANGED: 'clipboard:state-changed',
    COPY_STARTED: 'clipboard:copy-started',
    COPY_COMPLETED: 'clipboard:copy-completed',
    CUT_STARTED: 'clipboard:cut-started',
    CUT_COMPLETED: 'clipboard:cut-completed',
    PASTE_STARTED: 'clipboard:paste-started',
    PASTE_COMPLETED: 'clipboard:paste-completed',
    DUPLICATE_STARTED: 'clipboard:duplicate-started',
    DUPLICATE_COMPLETED: 'clipboard:duplicate-completed',
    IMPORT_COMPLETED: 'clipboard:import-completed',
    EXPORT_COMPLETED: 'clipboard:export-completed',
    ERROR: 'clipboard:error',
    ROLLBACK_COMPLETED: 'clipboard:rollback-completed',
    CLEARED: 'clipboard:cleared',
    SESSION_STARTED: 'clipboard:session-started',
    SESSION_ENDED: 'clipboard:session-ended',
    CACHE_UPDATED: 'clipboard:cache-updated',
    TELEMETRY: 'clipboard:telemetry',
    AUDIT: 'clipboard:audit',
  });

  constructor(options = {}) {
    this.options = {
      maxItems: 250,
      maxCacheEntries: 100,
      maxHistoryEntries: 100,
      enableTelemetry: true,
      enableAudit: true,
      enableNativeClipboard: false,
      defaultPasteOffset: { x: 24, y: 24 },
      sessionTimeoutMs: 30 * 60 * 1000,
      ...options,
    };

    this.engine = options.engine || new EnterpriseClipboardEngine(options.engineOptions || {});
    this.serializer = options.serializer || new EnterpriseClipboardSerializer(options.serializerOptions || {});
    this.validator = options.validator || new EnterpriseClipboardValidator(options.validatorOptions || {});
    this.security = options.security || new EnterpriseClipboardSecurity(options.securityOptions || {});

    this.state = EnterpriseClipboardManager.STATES.IDLE;
    this.previousState = null;

    this.listeners = new Map();
    this.plugins = new Set();
    this.cache = new Map();
    this.items = [];
    this.metadata = new Map();
    this.sessions = new Map();
    this.transactions = new Map();
    this.auditTrail = [];
    this.metrics = this.createMetrics();

    this.activeSessionId = null;
    this.activeTransactionId = null;
    this.disposed = false;
  }

  /**
   * Copies one or more items into the enterprise clipboard.
   *
   * @param {Array|Object} sourceItems
   * @param {Object} context
   * @returns {Promise<Object>}
   */
  async copy(sourceItems, context = {}) {
    return this.runOperation('copy', EnterpriseClipboardManager.STATES.COPYING, async transaction => {
      this.dispatch(EnterpriseClipboardManager.EVENTS.COPY_STARTED, { sourceItems, context });

      const normalizedItems = this.normalizeItems(sourceItems);
      const session = this.ensureSession(context);

      const validated = await this.runValidationPipeline(normalizedItems, context);
      const secured = await this.runSecurityPipeline(validated.items, context);
      const serialized = await this.runSerializationPipeline(secured.items, {
        ...context,
        operation: 'copy',
      });

      const clipboardItem = this.createClipboardRecord({
        type: 'copy',
        items: secured.items,
        serialized,
        context,
        sessionId: session.id,
      });

      this.commitClipboardRecord(clipboardItem);
      transaction.rollbackStack.push(() => this.removeClipboardRecord(clipboardItem.id));

      await this.writeToNativeClipboardIfEnabled(serialized);

      this.dispatch(EnterpriseClipboardManager.EVENTS.COPY_COMPLETED, {
        clipboardItem,
        count: secured.items.length,
      });

      return clipboardItem;
    }, context);
  }

  /**
   * Cuts one or more items into the enterprise clipboard.
   *
   * @param {Array|Object} sourceItems
   * @param {Object} context
   * @returns {Promise<Object>}
   */
  async cut(sourceItems, context = {}) {
    return this.runOperation('cut', EnterpriseClipboardManager.STATES.CUTTING, async transaction => {
      this.dispatch(EnterpriseClipboardManager.EVENTS.CUT_STARTED, { sourceItems, context });

      const normalizedItems = this.normalizeItems(sourceItems);
      const session = this.ensureSession(context);

      const validated = await this.runValidationPipeline(normalizedItems, context);
      const secured = await this.runSecurityPipeline(validated.items, context);
      const serialized = await this.runSerializationPipeline(secured.items, {
        ...context,
        operation: 'cut',
      });

      const clipboardItem = this.createClipboardRecord({
        type: 'cut',
        items: secured.items,
        serialized,
        context,
        sessionId: session.id,
      });

      this.commitClipboardRecord(clipboardItem);
      transaction.rollbackStack.push(() => this.removeClipboardRecord(clipboardItem.id));

      if (typeof context.onCutCommit === 'function') {
        await context.onCutCommit(secured.items, context);
        transaction.rollbackStack.push(async () => {
          if (typeof context.onCutRollback === 'function') {
            await context.onCutRollback(secured.items, context);
          }
        });
      }

      this.dispatch(EnterpriseClipboardManager.EVENTS.CUT_COMPLETED, {
        clipboardItem,
        count: secured.items.length,
      });

      return clipboardItem;
    }, context);
  }

  /**
   * Pastes the active clipboard item.
   *
   * @param {Object} targetContext
   * @returns {Promise<Object>}
   */
  async paste(targetContext = {}) {
    return this.runOperation('paste', EnterpriseClipboardManager.STATES.PASTING, async transaction => {
      const clipboardItem = this.resolveClipboardItem(targetContext.clipboardItemId);

      this.dispatch(EnterpriseClipboardManager.EVENTS.PASTE_STARTED, {
        clipboardItem,
        targetContext,
      });

      const deserialized = await this.deserializeClipboardItem(clipboardItem, targetContext);
      const transformed = await this.prepareItemsForPaste(deserialized.items, clipboardItem, targetContext);

      const validated = await this.runValidationPipeline(transformed, {
        ...targetContext,
        operation: 'paste',
      });

      const secured = await this.runSecurityPipeline(validated.items, {
        ...targetContext,
        operation: 'paste',
      });

      let result;
      if (typeof targetContext.onPasteCommit === 'function') {
        result = await targetContext.onPasteCommit(secured.items, targetContext, clipboardItem);
        transaction.rollbackStack.push(async () => {
          if (typeof targetContext.onPasteRollback === 'function') {
            await targetContext.onPasteRollback(result, secured.items, targetContext);
          }
        });
      } else if (this.engine && typeof this.engine.paste === 'function') {
        result = await this.engine.paste(secured.items, targetContext);
      } else {
        result = { pastedItems: secured.items };
      }

      clipboardItem.lastPastedAt = Date.now();
      clipboardItem.pasteCount += 1;
      this.updateCache(clipboardItem.id, clipboardItem);

      this.dispatch(EnterpriseClipboardManager.EVENTS.PASTE_COMPLETED, {
        clipboardItem,
        result,
        count: secured.items.length,
      });

      return result;
    }, targetContext);
  }

  /**
   * Duplicates items by copy + paste orchestration without mutating the active clipboard.
   *
   * @param {Array|Object} sourceItems
   * @param {Object} context
   * @returns {Promise<Object>}
   */
  async duplicate(sourceItems, context = {}) {
    return this.runOperation('duplicate', EnterpriseClipboardManager.STATES.DUPLICATING, async transaction => {
      this.dispatch(EnterpriseClipboardManager.EVENTS.DUPLICATE_STARTED, { sourceItems, context });

      const snapshot = this.getActiveClipboardItem();
      const copied = await this.copy(sourceItems, {
        ...context,
        operation: 'duplicate-copy',
        silentAudit: true,
      });

      transaction.rollbackStack.push(() => {
        if (snapshot) this.commitClipboardRecord(snapshot, true);
      });

      const result = await this.paste({
        ...context,
        clipboardItemId: copied.id,
        operation: 'duplicate-paste',
      });

      if (snapshot) {
        this.commitClipboardRecord(snapshot, true);
      }

      this.dispatch(EnterpriseClipboardManager.EVENTS.DUPLICATE_COMPLETED, {
        result,
        clipboardItem: copied,
      });

      return result;
    }, context);
  }

  /**
   * Imports clipboard data from serialized payload.
   *
   * @param {string|Object} payload
   * @param {Object} context
   * @returns {Promise<Object>}
   */
  async importClipboard(payload, context = {}) {
    return this.runOperation('import', EnterpriseClipboardManager.STATES.IMPORTING, async transaction => {
      const deserialized = await this.deserializePayload(payload, context);
      const validated = await this.runValidationPipeline(deserialized.items, {
        ...context,
        operation: 'import',
      });
      const secured = await this.runSecurityPipeline(validated.items, {
        ...context,
        operation: 'import',
      });

      const record = this.createClipboardRecord({
        type: 'import',
        items: secured.items,
        serialized: payload,
        context,
        sessionId: this.ensureSession(context).id,
      });

      this.commitClipboardRecord(record);
      transaction.rollbackStack.push(() => this.removeClipboardRecord(record.id));

      this.dispatch(EnterpriseClipboardManager.EVENTS.IMPORT_COMPLETED, { record });

      return record;
    }, context);
  }

  /**
   * Exports the active clipboard item.
   *
   * @param {Object} context
   * @returns {Promise<Object>}
   */
  async exportClipboard(context = {}) {
    return this.runOperation('export', EnterpriseClipboardManager.STATES.EXPORTING, async () => {
      const clipboardItem = this.resolveClipboardItem(context.clipboardItemId);
      const payload = await this.runSerializationPipeline(clipboardItem.items, {
        ...context,
        operation: 'export',
      });

      const result = {
        id: clipboardItem.id,
        type: clipboardItem.type,
        createdAt: clipboardItem.createdAt,
        metadata: clipboardItem.metadata,
        payload,
      };

      this.dispatch(EnterpriseClipboardManager.EVENTS.EXPORT_COMPLETED, result);

      return result;
    }, context);
  }

  clear(context = {}) {
    this.assertUsable();

    const previousItems = [...this.items];

    this.items = [];
    this.metadata.clear();
    this.cache.clear();

    this.dispatch(EnterpriseClipboardManager.EVENTS.CLEARED, { previousItems, context });
    this.audit('clear', { count: previousItems.length, context });

    return true;
  }

  getActiveClipboardItem() {
    return this.items[0] || null;
  }

  getClipboardItems() {
    return this.items.map(item => this.clone(item));
  }

  getClipboardMetadata(id) {
    if (!id) {
      const active = this.getActiveClipboardItem();
      return active ? this.clone(active.metadata) : null;
    }

    return this.clone(this.metadata.get(id) || null);
  }

  startSession(context = {}) {
    this.assertUsable();

    const id = this.createId('clip_session');

    const session = {
      id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: Date.now() + this.options.sessionTimeoutMs,
      context: this.clone(context),
      operationCount: 0,
    };

    this.sessions.set(id, session);
    this.activeSessionId = id;

    this.dispatch(EnterpriseClipboardManager.EVENTS.SESSION_STARTED, session);
    this.audit('session_started', session);

    return this.clone(session);
  }

  endSession(sessionId = this.activeSessionId) {
    if (!sessionId || !this.sessions.has(sessionId)) return false;

    const session = this.sessions.get(sessionId);
    this.sessions.delete(sessionId);

    if (this.activeSessionId === sessionId) {
      this.activeSessionId = null;
    }

    this.dispatch(EnterpriseClipboardManager.EVENTS.SESSION_ENDED, session);
    this.audit('session_ended', session);

    return true;
  }

  registerPlugin(plugin) {
    this.assertUsable();

    if (!plugin || typeof plugin !== 'object') {
      throw new TypeError('Clipboard plugin must be an object.');
    }

    this.plugins.add(plugin);

    if (typeof plugin.onRegister === 'function') {
      plugin.onRegister(this);
    }

    return () => this.unregisterPlugin(plugin);
  }

  unregisterPlugin(plugin) {
    if (!this.plugins.has(plugin)) return false;

    if (typeof plugin.onUnregister === 'function') {
      plugin.onUnregister(this);
    }

    return this.plugins.delete(plugin);
  }

  on(eventName, listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('Clipboard event listener must be a function.');
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(listener);

    return () => this.off(eventName, listener);
  }

  off(eventName, listener) {
    const bucket = this.listeners.get(eventName);
    if (!bucket) return false;

    return bucket.delete(listener);
  }

  getState() {
    return {
      state: this.state,
      previousState: this.previousState,
      activeSessionId: this.activeSessionId,
      activeTransactionId: this.activeTransactionId,
      clipboardItemCount: this.items.length,
      cacheSize: this.cache.size,
      metrics: this.getMetrics(),
    };
  }

  getMetrics() {
    return this.clone(this.metrics);
  }

  getAuditTrail() {
    return this.auditTrail.map(entry => this.clone(entry));
  }

  dispose() {
    if (this.disposed) return true;

    this.clear({ reason: 'dispose' });
    this.listeners.clear();
    this.plugins.clear();
    this.sessions.clear();
    this.transactions.clear();

    this.setState(EnterpriseClipboardManager.STATES.DISPOSED);
    this.disposed = true;

    return true;
  }

  async runOperation(operation, state, executor, context = {}) {
    this.assertUsable();

    const startedAt = performance.now();
    const transaction = this.beginTransaction(operation, context);

    try {
      await this.invokeHook('beforeOperation', { operation, context, transaction });

      this.setState(state, { operation, transactionId: transaction.id });

      const result = await executor(transaction);

      this.commitTransaction(transaction.id);

      this.recordMetric(operation, performance.now() - startedAt, true);
      this.audit(operation, { context, result });

      await this.invokeHook('afterOperation', {
        operation,
        context,
        transaction,
        result,
      });

      this.setState(EnterpriseClipboardManager.STATES.IDLE, { operation });

      return result;
    } catch (error) {
      this.setState(EnterpriseClipboardManager.STATES.ERROR, {
        operation,
        error: this.normalizeError(error),
      });

      await this.rollbackTransaction(transaction.id, error);

      this.recordMetric(operation, performance.now() - startedAt, false);
      this.dispatch(EnterpriseClipboardManager.EVENTS.ERROR, {
        operation,
        error: this.normalizeError(error),
      });

      this.audit('error', {
        operation,
        error: this.normalizeError(error),
        context,
      });

      this.setState(EnterpriseClipboardManager.STATES.IDLE, { operation });

      throw error;
    }
  }

  beginTransaction(operation, context = {}) {
    const id = this.createId('clip_tx');

    const transaction = {
      id,
      operation,
      context: this.clone(context),
      createdAt: Date.now(),
      rollbackStack: [],
      status: 'active',
    };

    this.transactions.set(id, transaction);
    this.activeTransactionId = id;

    return transaction;
  }

  commitTransaction(transactionId) {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) return false;

    transaction.status = 'committed';
    transaction.committedAt = Date.now();

    this.transactions.delete(transactionId);

    if (this.activeTransactionId === transactionId) {
      this.activeTransactionId = null;
    }

    return true;
  }

  async rollbackTransaction(transactionId, cause) {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) return false;

    this.setState(EnterpriseClipboardManager.STATES.ROLLBACK, {
      transactionId,
      cause: this.normalizeError(cause),
    });

    transaction.status = 'rolling_back';

    while (transaction.rollbackStack.length) {
      const rollback = transaction.rollbackStack.pop();
      await rollback();
    }

    transaction.status = 'rolled_back';
    transaction.rolledBackAt = Date.now();

    this.transactions.delete(transactionId);

    if (this.activeTransactionId === transactionId) {
      this.activeTransactionId = null;
    }

    this.dispatch(EnterpriseClipboardManager.EVENTS.ROLLBACK_COMPLETED, {
      transactionId,
      cause: this.normalizeError(cause),
    });

    return true;
  }

  async runValidationPipeline(items, context = {}) {
    await this.invokeHook('beforeValidation', { items, context });

    let result;

    if (this.validator && typeof this.validator.validate === 'function') {
      result = await this.validator.validate(items, context);
    } else if (this.validator && typeof this.validator.validateClipboardPayload === 'function') {
      result = await this.validator.validateClipboardPayload(items, context);
    } else {
      result = { valid: true, items };
    }

    if (result === false || result?.valid === false) {
      throw new Error(result?.message || 'Clipboard validation failed.');
    }

    const normalized = {
      valid: true,
      items: Array.isArray(result?.items) ? result.items : items,
      details: result?.details || null,
    };

    await this.invokeHook('afterValidation', { result: normalized, context });

    return normalized;
  }

  async runSecurityPipeline(items, context = {}) {
    await this.invokeHook('beforeSecurity', { items, context });

    let result;

    if (this.security && typeof this.security.secure === 'function') {
      result = await this.security.secure(items, context);
    } else if (this.security && typeof this.security.inspect === 'function') {
      result = await this.security.inspect(items, context);
    } else if (this.security && typeof this.security.sanitize === 'function') {
      result = await this.security.sanitize(items, context);
    } else {
      result = { allowed: true, items };
    }

    if (result === false || result?.allowed === false || result?.safe === false) {
      throw new Error(result?.message || 'Clipboard security policy rejected the payload.');
    }

    const normalized = {
      allowed: true,
      items: Array.isArray(result?.items) ? result.items : items,
      details: result?.details || null,
    };

    await this.invokeHook('afterSecurity', { result: normalized, context });

    return normalized;
  }

  async runSerializationPipeline(items, context = {}) {
    await this.invokeHook('beforeSerialization', { items, context });

    let serialized;

    if (this.serializer && typeof this.serializer.serialize === 'function') {
      serialized = await this.serializer.serialize(items, context);
    } else if (this.serializer && typeof this.serializer.serializeClipboard === 'function') {
      serialized = await this.serializer.serializeClipboard(items, context);
    } else {
      serialized = JSON.stringify({
        version: 1,
        createdAt: Date.now(),
        items,
      });
    }

    await this.invokeHook('afterSerialization', { serialized, context });

    return serialized;
  }

  async deserializeClipboardItem(clipboardItem, context = {}) {
    return this.deserializePayload(clipboardItem.serialized, context, clipboardItem.items);
  }

  async deserializePayload(payload, context = {}, fallbackItems = null) {
    if (this.serializer && typeof this.serializer.deserialize === 'function') {
      const result = await this.serializer.deserialize(payload, context);
      return {
        items: Array.isArray(result?.items) ? result.items : Array.isArray(result) ? result : fallbackItems || [],
        raw: result,
      };
    }

    if (this.serializer && typeof this.serializer.deserializeClipboard === 'function') {
      const result = await this.serializer.deserializeClipboard(payload, context);
      return {
        items: Array.isArray(result?.items) ? result.items : Array.isArray(result) ? result : fallbackItems || [],
        raw: result,
      };
    }

    if (typeof payload === 'string') {
      const parsed = JSON.parse(payload);
      return {
        items: Array.isArray(parsed?.items) ? parsed.items : fallbackItems || [],
        raw: parsed,
      };
    }

    return {
      items: Array.isArray(payload?.items) ? payload.items : fallbackItems || [],
      raw: payload,
    };
  }

  async prepareItemsForPaste(items, clipboardItem, context = {}) {
    let prepared = items.map(item => this.clone(item));

    const offset = context.offset || this.options.defaultPasteOffset;

    prepared = prepared.map(item => {
      const next = this.clone(item);

      next.id = context.preserveIds ? next.id : this.createId(next.type || 'widget');

      if (next.position && typeof next.position === 'object') {
        next.position = {
          ...next.position,
          x: Number(next.position.x || 0) + Number(offset.x || 0),
          y: Number(next.position.y || 0) + Number(offset.y || 0),
        };
      }

      next.__clipboard = {
        sourceClipboardId: clipboardItem.id,
        sourceOperation: clipboardItem.type,
        pastedAt: Date.now(),
      };

      return next;
    });

    const hookResult = await this.invokeHook('transformPasteItems', {
      items: prepared,
      clipboardItem,
      context,
    });

    if (Array.isArray(hookResult)) {
      prepared = hookResult;
    }

    return prepared;
  }

  createClipboardRecord({ type, items, serialized, context, sessionId }) {
    const id = this.createId('clip_item');

    return {
      id,
      type,
      items: this.clone(items),
      serialized,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastPastedAt: null,
      pasteCount: 0,
      size: this.estimateSize(serialized),
      itemCount: items.length,
      sessionId,
      metadata: {
        source: context.source || 'designer',
        userId: context.userId || null,
        workspaceId: context.workspaceId || null,
        dashboardId: context.dashboardId || null,
        selectionId: context.selectionId || null,
        mimeType: context.mimeType || 'application/vnd.inteliora.clipboard+json',
        tags: Array.isArray(context.tags) ? [...context.tags] : [],
      },
    };
  }

  commitClipboardRecord(record, restore = false) {
    const cloned = this.clone(record);
    cloned.updatedAt = Date.now();

    this.items = this.items.filter(item => item.id !== cloned.id);

    if (restore) {
      this.items.unshift(cloned);
    } else {
      this.items.unshift(cloned);
      this.items = this.items.slice(0, this.options.maxItems);
    }

    this.metadata.set(cloned.id, this.clone(cloned.metadata));
    this.updateCache(cloned.id, cloned);

    this.dispatch(EnterpriseClipboardManager.EVENTS.CACHE_UPDATED, {
      id: cloned.id,
      cacheSize: this.cache.size,
    });

    return cloned;
  }

  removeClipboardRecord(id) {
    const before = this.items.length;

    this.items = this.items.filter(item => item.id !== id);
    this.metadata.delete(id);
    this.cache.delete(id);

    return before !== this.items.length;
  }

  resolveClipboardItem(id) {
    const item = id
      ? this.items.find(entry => entry.id === id) || this.cache.get(id)
      : this.getActiveClipboardItem();

    if (!item) {
      throw new Error('No clipboard item is available.');
    }

    return this.clone(item);
  }

  updateCache(key, value) {
    this.cache.set(key, this.clone(value));

    while (this.cache.size > this.options.maxCacheEntries) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
  }

  ensureSession(context = {}) {
    const requestedId = context.sessionId || this.activeSessionId;

    if (requestedId && this.sessions.has(requestedId)) {
      const session = this.sessions.get(requestedId);
      session.updatedAt = Date.now();
      session.expiresAt = Date.now() + this.options.sessionTimeoutMs;
      session.operationCount += 1;
      return session;
    }

    return this.startSession(context);
  }

  async writeToNativeClipboardIfEnabled(serialized) {
    if (!this.options.enableNativeClipboard) return false;

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(
        typeof serialized === 'string' ? serialized : JSON.stringify(serialized)
      );
      return true;
    }

    return false;
  }

  normalizeItems(sourceItems) {
    if (sourceItems == null) {
      throw new TypeError('Clipboard source items cannot be null or undefined.');
    }

    const items = Array.isArray(sourceItems) ? sourceItems : [sourceItems];

    if (!items.length) {
      throw new Error('Clipboard source items cannot be empty.');
    }

    if (items.length > this.options.maxItems) {
      throw new Error(`Clipboard item limit exceeded. Maximum allowed: ${this.options.maxItems}.`);
    }

    return items.map(item => this.clone(item));
  }

  async invokeHook(name, payload) {
    let lastResult;

    for (const plugin of this.plugins) {
      if (typeof plugin[name] === 'function') {
        lastResult = await plugin[name](payload, this);
      }
    }

    return lastResult;
  }

  dispatch(eventName, payload = {}) {
    const event = {
      type: eventName,
      timestamp: Date.now(),
      state: this.state,
      payload: this.clone(payload),
    };

    const listeners = this.listeners.get(eventName);
    const wildcard = this.listeners.get('*');

    if (listeners) {
      for (const listener of listeners) {
        listener(event);
      }
    }

    if (wildcard) {
      for (const listener of wildcard) {
        listener(event);
      }
    }

    if (this.options.enableTelemetry) {
      this.emitTelemetry(eventName, payload);
    }

    return event;
  }

  emitTelemetry(eventName, payload = {}) {
    const telemetry = {
      event: eventName,
      timestamp: Date.now(),
      state: this.state,
      clipboardItemCount: this.items.length,
      cacheSize: this.cache.size,
      payloadSummary: this.summarizePayload(payload),
    };

    const listeners = this.listeners.get(EnterpriseClipboardManager.EVENTS.TELEMETRY);

    if (listeners) {
      for (const listener of listeners) {
        listener({
          type: EnterpriseClipboardManager.EVENTS.TELEMETRY,
          timestamp: Date.now(),
          payload: telemetry,
        });
      }
    }

    return telemetry;
  }

  audit(action, data = {}) {
    if (!this.options.enableAudit || data?.context?.silentAudit) return null;

    const entry = {
      id: this.createId('clip_audit'),
      action,
      timestamp: Date.now(),
      state: this.state,
      data: this.summarizePayload(data),
    };

    this.auditTrail.unshift(entry);
    this.auditTrail = this.auditTrail.slice(0, this.options.maxHistoryEntries);

    this.dispatch(EnterpriseClipboardManager.EVENTS.AUDIT, entry);

    return entry;
  }

  setState(nextState, details = {}) {
    this.previousState = this.state;
    this.state = nextState;

    this.dispatch(EnterpriseClipboardManager.EVENTS.STATE_CHANGED, {
      previousState: this.previousState,
      nextState,
      details,
    });
  }

  recordMetric(operation, durationMs, success) {
    if (!this.metrics.operations[operation]) {
      this.metrics.operations[operation] = {
        count: 0,
        success: 0,
        failure: 0,
        totalDurationMs: 0,
        avgDurationMs: 0,
      };
    }

    const metric = this.metrics.operations[operation];

    metric.count += 1;
    metric.success += success ? 1 : 0;
    metric.failure += success ? 0 : 1;
    metric.totalDurationMs += durationMs;
    metric.avgDurationMs = metric.totalDurationMs / metric.count;

    this.metrics.totalOperations += 1;
    this.metrics.lastOperationAt = Date.now();
  }

  createMetrics() {
    return {
      createdAt: Date.now(),
      totalOperations: 0,
      lastOperationAt: null,
      operations: {},
    };
  }

  summarizePayload(payload) {
    if (payload == null) return payload;

    if (Array.isArray(payload)) {
      return {
        type: 'array',
        length: payload.length,
      };
    }

    if (typeof payload === 'object') {
      const summary = {};

      for (const [key, value] of Object.entries(payload)) {
        if (Array.isArray(value)) {
          summary[key] = { type: 'array', length: value.length };
        } else if (value && typeof value === 'object') {
          summary[key] = {
            type: 'object',
            keys: Object.keys(value).slice(0, 20),
          };
        } else {
          summary[key] = value;
        }
      }

      return summary;
    }

    return payload;
  }

  estimateSize(value) {
    try {
      const text = typeof value === 'string' ? value : JSON.stringify(value);
      return new Blob([text]).size;
    } catch {
      const text = String(value || '');
      return text.length;
    }
  }

  normalizeError(error) {
    return {
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack || null,
    };
  }

  clone(value) {
    if (value == null) return value;

    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));
  }

  createId(prefix = 'id') {
    const random =
      typeof crypto !== 'undefined' && crypto.getRandomValues
        ? Array.from(crypto.getRandomValues(new Uint32Array(2)))
            .map(v => v.toString(36))
            .join('')
        : Math.random().toString(36).slice(2);

    return `${prefix}_${Date.now().toString(36)}_${random}`;
  }

  assertUsable() {
    if (this.disposed || this.state === EnterpriseClipboardManager.STATES.DISPOSED) {
      throw new Error('EnterpriseClipboardManager has been disposed.');
    }
  }
}