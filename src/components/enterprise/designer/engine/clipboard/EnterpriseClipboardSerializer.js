/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Clipboard Serializer
 *
 * Gestisce serializzazione, deserializzazione, normalizzazione,
 * validazione, versioning e migrazione dei payload clipboard.
 */

export default class EnterpriseClipboardSerializer {
  constructor(options = {}) {
    this.options = {
      schemaVersion: '2.0',
      namespace: 'inteliora.enterprise.clipboard',
      enableChecksum: true,
      enableCompression: false,
      maxPayloadSize: 10 * 1024 * 1024,
      allowedRootKeys: [
        'namespace',
        'schemaVersion',
        'type',
        'items',
        'metadata',
        'timestamp',
        'source',
        'checksum',
        'compressed',
      ],
      ...options,
    };

    this.migrations = new Map();
    this.registerDefaultMigrations();
  }

  serialize(clipboardState = {}) {
    const normalized = this.normalizeClipboardState(clipboardState);

    let payload = {
      namespace: this.options.namespace,
      schemaVersion: this.options.schemaVersion,
      type: normalized.type,
      items: normalized.items.map((item) => this.serializeWidget(item)),
      metadata: this.sanitizeObject(normalized.metadata),
      timestamp: normalized.timestamp || Date.now(),
      source: normalized.source || null,
      compressed: false,
    };

    if (this.options.enableCompression) {
      payload = this.compressPayload(payload);
    }

    if (this.options.enableChecksum) {
      payload.checksum = this.createChecksum(payload);
    }

    this.assertPayloadSize(payload);

    return payload;
  }

  deserialize(payload = {}) {
    const parsed = this.parsePayload(payload);
    const sanitized = this.sanitizePayload(parsed);

    this.validatePayload(sanitized);

    const migrated = this.migratePayload(sanitized);

    if (this.options.enableChecksum && migrated.checksum) {
      this.verifyChecksum(migrated);
    }

    const expanded = migrated.compressed
      ? this.decompressPayload(migrated)
      : migrated;

    return {
      type: expanded.type || null,
      items: Array.isArray(expanded.items)
        ? expanded.items.map((item) => this.deserializeWidget(item))
        : [],
      metadata: expanded.metadata || null,
      timestamp: expanded.timestamp || null,
      source: expanded.source || null,
      schemaVersion: expanded.schemaVersion || this.options.schemaVersion,
    };
  }

  exportToString(clipboardState = {}) {
    return JSON.stringify(this.serialize(clipboardState));
  }

  importFromString(value = '') {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error('Invalid clipboard import string.');
    }

    return this.deserialize(JSON.parse(value));
  }

  serializeWidget(widget = {}) {
    const sanitized = this.sanitizeWidget(widget);

    return {
      id: sanitized.id,
      type: sanitized.type,
      x: sanitized.x,
      y: sanitized.y,
      width: sanitized.width,
      height: sanitized.height,
      locked: sanitized.locked,
      visible: sanitized.visible,
      zIndex: sanitized.zIndex,
      props: this.sanitizeObject(sanitized.props),
      config: this.sanitizeObject(sanitized.config),
      data: this.sanitizeObject(sanitized.data),
      style: this.sanitizeObject(sanitized.style),
      constraints: this.sanitizeObject(sanitized.constraints),
      metadata: this.sanitizeObject(sanitized.metadata),
      createdAt: sanitized.createdAt,
      updatedAt: sanitized.updatedAt,
    };
  }

  deserializeWidget(serialized = {}) {
    const widget =
      typeof serialized === 'string' ? JSON.parse(serialized) : serialized;

    return this.sanitizeWidget(widget);
  }

  normalizeClipboardState(state = {}) {
    return {
      type: state.type || null,
      items: Array.isArray(state.items) ? state.items : [],
      metadata: state.metadata || null,
      timestamp: state.timestamp || Date.now(),
      source: state.source || null,
    };
  }

  sanitizeWidget(widget = {}) {
    const now = new Date().toISOString();

    return {
      id: this.safeString(widget.id),
      type: this.safeString(widget.type, 'widget'),
      x: this.safeNumber(widget.x),
      y: this.safeNumber(widget.y),
      width: this.safeNumber(widget.width, 240),
      height: this.safeNumber(widget.height, 160),
      locked: Boolean(widget.locked),
      visible: widget.visible !== false,
      zIndex: this.safeNumber(widget.zIndex),
      props: this.sanitizeObject(widget.props),
      config: this.sanitizeObject(widget.config),
      data: this.sanitizeObject(widget.data),
      style: this.sanitizeObject(widget.style),
      constraints: this.sanitizeObject(widget.constraints),
      metadata: this.sanitizeObject(widget.metadata),
      createdAt: widget.createdAt || now,
      updatedAt: widget.updatedAt || now,
    };
  }

  sanitizePayload(payload = {}) {
    const sanitized = {};

    for (const key of this.options.allowedRootKeys) {
      if (Object.prototype.hasOwnProperty.call(payload, key)) {
        sanitized[key] = payload[key];
      }
    }

    return sanitized;
  }

  sanitizeObject(value) {
    if (value === undefined || value === null) {
      return undefined;
    }

    if (Array.isArray(value)) {
      return value.map((entry) => this.sanitizeObject(entry));
    }

    if (typeof value === 'object') {
      const output = {};

      for (const [key, entry] of Object.entries(value)) {
        if (this.isUnsafeKey(key)) continue;
        if (typeof entry === 'function') continue;

        output[key] = this.sanitizeObject(entry);
      }

      return output;
    }

    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : 0;
    }

    return value;
  }

  parsePayload(payload) {
    if (typeof payload === 'string') {
      return JSON.parse(payload);
    }

    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid clipboard payload.');
    }

    return this.deepClone(payload);
  }

  validatePayload(payload = {}) {
    if (payload.namespace && payload.namespace !== this.options.namespace) {
      throw new Error(`Invalid clipboard namespace: ${payload.namespace}`);
    }

    if (!Array.isArray(payload.items)) {
      throw new Error('Invalid clipboard payload: items must be an array.');
    }

    if (payload.type && !['copy', 'cut', 'duplicate', null].includes(payload.type)) {
      throw new Error(`Invalid clipboard type: ${payload.type}`);
    }

    this.assertPayloadSize(payload);

    return true;
  }

  migratePayload(payload = {}) {
    const version = payload.schemaVersion || '1.0';

    if (version === this.options.schemaVersion) {
      return payload;
    }

    const migrationKey = `${version}->${this.options.schemaVersion}`;

    if (!this.migrations.has(migrationKey)) {
      return {
        ...payload,
        schemaVersion: this.options.schemaVersion,
      };
    }

    return this.migrations.get(migrationKey)(payload);
  }

  registerMigration(fromVersion, toVersion, migrationFn) {
    if (typeof migrationFn !== 'function') {
      throw new Error('Migration must be a function.');
    }

    this.migrations.set(`${fromVersion}->${toVersion}`, migrationFn);
  }

  registerDefaultMigrations() {
    this.registerMigration('1.0', '2.0', (payload) => ({
      namespace: this.options.namespace,
      schemaVersion: '2.0',
      type: payload.type || 'copy',
      items: Array.isArray(payload.items) ? payload.items : [],
      metadata: payload.metadata || null,
      timestamp: payload.timestamp || Date.now(),
      source: payload.source || null,
      compressed: false,
    }));
  }

  compressPayload(payload) {
    return {
      ...payload,
      compressed: false,
    };
  }

  decompressPayload(payload) {
    return {
      ...payload,
      compressed: false,
    };
  }

  createChecksum(payload = {}) {
    const clone = this.deepClone(payload);
    delete clone.checksum;

    const input = JSON.stringify(clone);
    let hash = 0;

    for (let index = 0; index < input.length; index += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(index);
      hash |= 0;
    }

    return `chk_${Math.abs(hash)}`;
  }

  verifyChecksum(payload = {}) {
    const expected = payload.checksum;
    const actual = this.createChecksum(payload);

    if (expected !== actual) {
      throw new Error('Clipboard checksum verification failed.');
    }

    return true;
  }

  assertPayloadSize(payload = {}) {
    const size = JSON.stringify(payload).length;

    if (size > this.options.maxPayloadSize) {
      throw new Error(
        `Clipboard payload exceeds maximum size: ${size}/${this.options.maxPayloadSize}`
      );
    }
  }

  safeString(value, fallback = '') {
    if (value === undefined || value === null) {
      return fallback;
    }

    return String(value);
  }

  safeNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
  }

  isUnsafeKey(key) {
    return ['__proto__', 'prototype', 'constructor'].includes(key);
  }

  deepClone(value) {
    if (value === undefined || value === null) {
      return value;
    }

    return JSON.parse(JSON.stringify(value));
  }
}