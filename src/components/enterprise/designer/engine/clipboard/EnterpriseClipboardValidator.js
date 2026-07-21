/**
 * EnterpriseClipboardValidator.js
 *
 * Enterprise-grade clipboard payload validator for Inteliora® Decision Cockpit Enterprise 2.0.
 */

export class EnterpriseClipboardValidationError extends Error {
  constructor(message, report = null) {
    super(message);
    this.name = 'EnterpriseClipboardValidationError';
    this.report = report;
  }
}

export class EnterpriseClipboardValidator {
  static DEFAULT_SCHEMA_VERSION = '1.0.0';

  static DEFAULT_NAMESPACE = 'inteliora.enterprise.designer.clipboard';

  static DEFAULT_LIMITS = Object.freeze({
    maxPayloadBytes: 2_500_000,
    maxWidgets: 250,
    maxDepth: 12,
    maxMetadataKeys: 50,
    maxStringLength: 20_000,
    maxWidgetWidth: 100_000,
    maxWidgetHeight: 100_000,
    minWidgetWidth: 1,
    minWidgetHeight: 1,
    maxCoordinateAbs: 1_000_000,
    maxReferencesPerWidget: 100,
  });

  constructor(options = {}) {
    this.schemaVersion = options.schemaVersion || EnterpriseClipboardValidator.DEFAULT_SCHEMA_VERSION;
    this.namespace = options.namespace || EnterpriseClipboardValidator.DEFAULT_NAMESPACE;

    this.limits = {
      ...EnterpriseClipboardValidator.DEFAULT_LIMITS,
      ...(options.limits || {}),
    };

    this.registry = new Map();
    this.securityPatterns = this.createSecurityPatterns();

    this.registerDefaultRules();

    if (Array.isArray(options.rules)) {
      options.rules.forEach((rule) => this.registerRule(rule));
    }
  }

  validate(payload, options = {}) {
    const context = this.createContext(payload, options);

    this.runRuleGroup('payload', payload, context);
    this.runRuleGroup('schema', payload, context);
    this.runRuleGroup('namespace', payload, context);
    this.runRuleGroup('metadata', payload, context);
    this.runRuleGroup('structure', payload, context);
    this.runRuleGroup('widgets', payload, context);
    this.runRuleGroup('references', payload, context);
    this.runRuleGroup('dimensions', payload, context);
    this.runRuleGroup('security', payload, context);
    this.runRuleGroup('integrity', payload, context);

    const report = this.createReport(context);

    if (options.throwOnError && !report.valid) {
      throw new EnterpriseClipboardValidationError('Clipboard payload validation failed.', report);
    }

    return report;
  }

  assertValid(payload, options = {}) {
    return this.validate(payload, {
      ...options,
      throwOnError: true,
    });
  }

  isValid(payload, options = {}) {
    return this.validate(payload, options).valid;
  }

  registerRule(rule) {
    if (!rule || typeof rule !== 'object') {
      throw new TypeError('Validator rule must be an object.');
    }

    if (!rule.name || typeof rule.name !== 'string') {
      throw new TypeError('Validator rule must define a string name.');
    }

    if (!rule.group || typeof rule.group !== 'string') {
      throw new TypeError(`Validator rule "${rule.name}" must define a string group.`);
    }

    if (typeof rule.validate !== 'function') {
      throw new TypeError(`Validator rule "${rule.name}" must define a validate function.`);
    }

    if (!this.registry.has(rule.group)) {
      this.registry.set(rule.group, []);
    }

    this.registry.get(rule.group).push({
      severity: 'error',
      enabled: true,
      priority: 100,
      ...rule,
    });

    this.registry.get(rule.group).sort((a, b) => a.priority - b.priority);

    return this;
  }

  unregisterRule(name) {
    for (const [group, rules] of this.registry.entries()) {
      const filtered = rules.filter((rule) => rule.name !== name);
      this.registry.set(group, filtered);
    }

    return this;
  }

  getRegisteredRules() {
    return Array.from(this.registry.entries()).reduce((accumulator, [group, rules]) => {
      accumulator[group] = rules.map((rule) => ({
        name: rule.name,
        group: rule.group,
        severity: rule.severity,
        enabled: rule.enabled,
        priority: rule.priority,
      }));
      return accumulator;
    }, {});
  }

  registerDefaultRules() {
    this.registerRule({
      group: 'payload',
      name: 'payload.mustBeObject',
      priority: 1,
      validate: (payload, context) => {
        if (!this.isPlainObject(payload)) {
          context.error('PAYLOAD_INVALID_TYPE', 'Clipboard payload must be a plain object.', '$');
        }
      },
    });

    this.registerRule({
      group: 'payload',
      name: 'payload.sizeLimit',
      priority: 2,
      validate: (payload, context) => {
        const bytes = this.byteSize(payload);
        context.metrics.payloadBytes = bytes;

        if (bytes > this.limits.maxPayloadBytes) {
          context.error(
            'PAYLOAD_SIZE_EXCEEDED',
            `Clipboard payload exceeds maximum size of ${this.limits.maxPayloadBytes} bytes.`,
            '$',
            { bytes, limit: this.limits.maxPayloadBytes },
          );
        }
      },
    });

    this.registerRule({
      group: 'schema',
      name: 'schema.version',
      validate: (payload, context) => {
        if (!this.isPlainObject(payload)) return;

        const version = payload.schemaVersion || payload.version;

        if (!version || typeof version !== 'string') {
          context.error('SCHEMA_VERSION_MISSING', 'Clipboard payload must include a schemaVersion string.', '$.schemaVersion');
          return;
        }

        if (!this.isSupportedSchemaVersion(version)) {
          context.error(
            'SCHEMA_VERSION_UNSUPPORTED',
            `Unsupported clipboard schema version "${version}".`,
            '$.schemaVersion',
            { expected: this.schemaVersion, actual: version },
          );
        }
      },
    });

    this.registerRule({
      group: 'namespace',
      name: 'namespace.required',
      validate: (payload, context) => {
        if (!this.isPlainObject(payload)) return;

        if (payload.namespace !== this.namespace) {
          context.error(
            'NAMESPACE_INVALID',
            `Clipboard namespace must be "${this.namespace}".`,
            '$.namespace',
            { expected: this.namespace, actual: payload.namespace },
          );
        }
      },
    });

    this.registerRule({
      group: 'metadata',
      name: 'metadata.structure',
      validate: (payload, context) => {
        if (!this.isPlainObject(payload)) return;

        if (!this.isPlainObject(payload.metadata)) {
          context.error('METADATA_INVALID', 'Clipboard metadata must be a plain object.', '$.metadata');
          return;
        }

        const keys = Object.keys(payload.metadata);
        if (keys.length > this.limits.maxMetadataKeys) {
          context.error(
            'METADATA_TOO_MANY_KEYS',
            `Clipboard metadata exceeds ${this.limits.maxMetadataKeys} keys.`,
            '$.metadata',
            { count: keys.length, limit: this.limits.maxMetadataKeys },
          );
        }

        this.validateMetadata(payload.metadata, context);
      },
    });

    this.registerRule({
      group: 'structure',
      name: 'structure.widgetsArray',
      validate: (payload, context) => {
        if (!this.isPlainObject(payload)) return;

        if (!Array.isArray(payload.widgets)) {
          context.error('WIDGETS_INVALID', 'Clipboard payload must include widgets as an array.', '$.widgets');
          return;
        }

        context.metrics.widgetCount = payload.widgets.length;

        if (payload.widgets.length === 0) {
          context.warning('WIDGETS_EMPTY', 'Clipboard payload contains no widgets.', '$.widgets');
        }

        if (payload.widgets.length > this.limits.maxWidgets) {
          context.error(
            'WIDGET_COUNT_EXCEEDED',
            `Clipboard payload exceeds maximum widget count of ${this.limits.maxWidgets}.`,
            '$.widgets',
            { count: payload.widgets.length, limit: this.limits.maxWidgets },
          );
        }
      },
    });

    this.registerRule({
      group: 'widgets',
      name: 'widgets.validation',
      validate: (payload, context) => {
        if (!Array.isArray(payload?.widgets)) return;

        const ids = new Set();

        payload.widgets.forEach((widget, index) => {
          const path = `$.widgets[${index}]`;

          if (!this.isPlainObject(widget)) {
            context.error('WIDGET_INVALID_TYPE', 'Widget must be a plain object.', path);
            return;
          }

          this.validateWidget(widget, path, context);

          if (typeof widget.id === 'string') {
            if (ids.has(widget.id)) {
              context.error('WIDGET_DUPLICATE_ID', `Duplicate widget id "${widget.id}".`, `${path}.id`);
            }
            ids.add(widget.id);
          }
        });

        context.state.widgetIds = ids;
      },
    });

    this.registerRule({
      group: 'references',
      name: 'references.integrity',
      validate: (payload, context) => {
        if (!Array.isArray(payload?.widgets)) return;

        const ids = context.state.widgetIds || new Set(payload.widgets.map((widget) => widget?.id).filter(Boolean));

        payload.widgets.forEach((widget, index) => {
          if (!this.isPlainObject(widget)) return;

          const references = this.extractReferences(widget);

          if (references.length > this.limits.maxReferencesPerWidget) {
            context.error(
              'WIDGET_TOO_MANY_REFERENCES',
              `Widget "${widget.id || index}" exceeds maximum reference count.`,
              `$.widgets[${index}]`,
              { count: references.length, limit: this.limits.maxReferencesPerWidget },
            );
          }

          references.forEach((reference) => {
            if (!ids.has(reference.value)) {
              context.error(
                'REFERENCE_MISSING_TARGET',
                `Widget reference "${reference.value}" does not point to an existing widget.`,
                `$.widgets[${index}]${reference.path}`,
                { reference: reference.value },
              );
            }
          });
        });
      },
    });

    this.registerRule({
      group: 'dimensions',
      name: 'dimensions.bounds',
      validate: (payload, context) => {
        if (!Array.isArray(payload?.widgets)) return;

        payload.widgets.forEach((widget, index) => {
          if (!this.isPlainObject(widget)) return;
          this.validateWidgetDimensions(widget, `$.widgets[${index}]`, context);
        });
      },
    });

    this.registerRule({
      group: 'security',
      name: 'security.deepScan',
      validate: (payload, context) => {
        this.scanSecurity(payload, '$', context, 0);
      },
    });

    this.registerRule({
      group: 'integrity',
      name: 'integrity.checksum',
      validate: (payload, context) => {
        if (!this.isPlainObject(payload)) return;

        const checksum = payload.checksum || payload.integrity?.checksum;

        if (!checksum) {
          context.warning('CHECKSUM_MISSING', 'Clipboard payload does not include an integrity checksum.', '$.checksum');
          return;
        }

        if (typeof checksum !== 'string' || checksum.length < 16) {
          context.error('CHECKSUM_INVALID', 'Clipboard checksum must be a valid string.', '$.checksum');
        }
      },
    });

    this.registerRule({
      group: 'integrity',
      name: 'integrity.depth',
      validate: (payload, context) => {
        const depth = this.objectDepth(payload);
        context.metrics.depth = depth;

        if (depth > this.limits.maxDepth) {
          context.error(
            'PAYLOAD_DEPTH_EXCEEDED',
            `Clipboard payload exceeds maximum object depth of ${this.limits.maxDepth}.`,
            '$',
            { depth, limit: this.limits.maxDepth },
          );
        }
      },
    });
  }

  validateMetadata(metadata, context) {
    const requiredStringFields = ['createdAt', 'source'];

    requiredStringFields.forEach((field) => {
      if (metadata[field] !== undefined && typeof metadata[field] !== 'string') {
        context.error('METADATA_FIELD_INVALID', `Metadata field "${field}" must be a string.`, `$.metadata.${field}`);
      }
    });

    if (metadata.createdAt && Number.isNaN(Date.parse(metadata.createdAt))) {
      context.error('METADATA_CREATED_AT_INVALID', 'Metadata createdAt must be a valid ISO-compatible date.', '$.metadata.createdAt');
    }

    if (metadata.widgetCount !== undefined && !this.isNonNegativeInteger(metadata.widgetCount)) {
      context.error('METADATA_WIDGET_COUNT_INVALID', 'Metadata widgetCount must be a non-negative integer.', '$.metadata.widgetCount');
    }

    if (metadata.widgetCount !== undefined && Array.isArray(context.payload?.widgets) && metadata.widgetCount !== context.payload.widgets.length) {
      context.warning(
        'METADATA_WIDGET_COUNT_MISMATCH',
        'Metadata widgetCount does not match actual widgets length.',
        '$.metadata.widgetCount',
        { metadataWidgetCount: metadata.widgetCount, actualWidgetCount: context.payload.widgets.length },
      );
    }
  }

  validateWidget(widget, path, context) {
    if (!widget.id || typeof widget.id !== 'string') {
      context.error('WIDGET_ID_INVALID', 'Widget must include a non-empty string id.', `${path}.id`);
    }

    if (!widget.type || typeof widget.type !== 'string') {
      context.error('WIDGET_TYPE_INVALID', 'Widget must include a non-empty string type.', `${path}.type`);
    }

    if (widget.namespace !== undefined && typeof widget.namespace !== 'string') {
      context.error('WIDGET_NAMESPACE_INVALID', 'Widget namespace must be a string when provided.', `${path}.namespace`);
    }

    if (widget.metadata !== undefined && !this.isPlainObject(widget.metadata)) {
      context.error('WIDGET_METADATA_INVALID', 'Widget metadata must be a plain object when provided.', `${path}.metadata`);
    }

    if (widget.props !== undefined && !this.isPlainObject(widget.props)) {
      context.error('WIDGET_PROPS_INVALID', 'Widget props must be a plain object when provided.', `${path}.props`);
    }

    if (widget.data !== undefined && !this.isSerializableValue(widget.data)) {
      context.error('WIDGET_DATA_INVALID', 'Widget data must be JSON-serializable.', `${path}.data`);
    }

    const layout = widget.layout || widget.position || widget.bounds;

    if (!this.isPlainObject(layout)) {
      context.error('WIDGET_LAYOUT_MISSING', 'Widget must include layout, position, or bounds object.', path);
      return;
    }

    ['x', 'y', 'width', 'height'].forEach((field) => {
      if (!this.isFiniteNumber(layout[field])) {
        context.error('WIDGET_LAYOUT_FIELD_INVALID', `Widget layout field "${field}" must be a finite number.`, `${path}.layout.${field}`);
      }
    });
  }

  validateWidgetDimensions(widget, path, context) {
    const layout = widget.layout || widget.position || widget.bounds;
    if (!this.isPlainObject(layout)) return;

    const { x, y, width, height } = layout;

    if (this.isFiniteNumber(width)) {
      if (width < this.limits.minWidgetWidth) {
        context.error('WIDGET_WIDTH_TOO_SMALL', 'Widget width is below the minimum allowed value.', `${path}.layout.width`);
      }

      if (width > this.limits.maxWidgetWidth) {
        context.error('WIDGET_WIDTH_TOO_LARGE', 'Widget width exceeds the maximum allowed value.', `${path}.layout.width`);
      }
    }

    if (this.isFiniteNumber(height)) {
      if (height < this.limits.minWidgetHeight) {
        context.error('WIDGET_HEIGHT_TOO_SMALL', 'Widget height is below the minimum allowed value.', `${path}.layout.height`);
      }

      if (height > this.limits.maxWidgetHeight) {
        context.error('WIDGET_HEIGHT_TOO_LARGE', 'Widget height exceeds the maximum allowed value.', `${path}.layout.height`);
      }
    }

    if (this.isFiniteNumber(x) && Math.abs(x) > this.limits.maxCoordinateAbs) {
      context.error('WIDGET_X_OUT_OF_RANGE', 'Widget x coordinate exceeds allowed bounds.', `${path}.layout.x`);
    }

    if (this.isFiniteNumber(y) && Math.abs(y) > this.limits.maxCoordinateAbs) {
      context.error('WIDGET_Y_OUT_OF_RANGE', 'Widget y coordinate exceeds allowed bounds.', `${path}.layout.y`);
    }
  }

  extractReferences(widget) {
    const references = [];

    const collect = (value, path) => {
      if (typeof value === 'string' && value.trim()) {
        references.push({ value, path });
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => collect(item, `${path}[${index}]`));
      } else if (this.isPlainObject(value)) {
        Object.entries(value).forEach(([key, item]) => collect(item, `${path}.${key}`));
      }
    };

    if (widget.parentId) collect(widget.parentId, '.parentId');
    if (widget.containerId) collect(widget.containerId, '.containerId');
    if (widget.references) collect(widget.references, '.references');
    if (widget.dependencies) collect(widget.dependencies, '.dependencies');

    return references.filter((reference) => reference.value !== widget.id);
  }

  scanSecurity(value, path, context, depth) {
    if (depth > this.limits.maxDepth) return;

    if (typeof value === 'string') {
      if (value.length > this.limits.maxStringLength) {
        context.error(
          'STRING_LENGTH_EXCEEDED',
          'String value exceeds maximum allowed length.',
          path,
          { length: value.length, limit: this.limits.maxStringLength },
        );
      }

      for (const pattern of this.securityPatterns) {
        if (pattern.regex.test(value)) {
          context.error(pattern.code, pattern.message, path);
        }
      }

      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item, index) => this.scanSecurity(item, `${path}[${index}]`, context, depth + 1));
      return;
    }

    if (this.isPlainObject(value)) {
      Object.entries(value).forEach(([key, item]) => {
        if (this.isDangerousKey(key)) {
          context.error('DANGEROUS_OBJECT_KEY', `Dangerous object key "${key}" is not allowed.`, `${path}.${key}`);
        }

        this.scanSecurity(item, `${path}.${key}`, context, depth + 1);
      });
    }
  }

  createSecurityPatterns() {
    return [
      {
        code: 'SCRIPT_INJECTION_DETECTED',
        message: 'Potential script injection detected.',
        regex: /<\s*script[\s>]/i,
      },
      {
        code: 'JAVASCRIPT_URL_DETECTED',
        message: 'javascript: URLs are not allowed.',
        regex: /javascript\s*:/i,
      },
      {
        code: 'INLINE_EVENT_HANDLER_DETECTED',
        message: 'Inline event handlers are not allowed.',
        regex: /\bon[a-z]+\s*=/i,
      },
      {
        code: 'DATA_HTML_DETECTED',
        message: 'data:text/html payloads are not allowed.',
        regex: /data\s*:\s*text\/html/i,
      },
    ];
  }

  runRuleGroup(group, payload, context) {
    const rules = this.registry.get(group) || [];

    rules.forEach((rule) => {
      if (!rule.enabled) return;

      try {
        rule.validate(payload, context, this);
      } catch (error) {
        context.error(
          'VALIDATOR_RULE_FAILURE',
          `Validator rule "${rule.name}" failed: ${error.message}`,
          '$',
          { rule: rule.name, group },
        );
      }
    });
  }

  createContext(payload, options) {
    const errors = [];
    const warnings = [];

    return {
      payload,
      options,
      state: {},
      metrics: {
        payloadBytes: 0,
        widgetCount: 0,
        depth: 0,
      },
      error: (code, message, path = '$', details = {}) => {
        errors.push({
          severity: 'error',
          code,
          message,
          path,
          details,
          timestamp: new Date().toISOString(),
        });
      },
      warning: (code, message, path = '$', details = {}) => {
        warnings.push({
          severity: 'warning',
          code,
          message,
          path,
          details,
          timestamp: new Date().toISOString(),
        });
      },
      get errors() {
        return errors;
      },
      get warnings() {
        return warnings;
      },
    };
  }

  createReport(context) {
    return {
      valid: context.errors.length === 0,
      schemaVersion: this.schemaVersion,
      namespace: this.namespace,
      errors: context.errors,
      warnings: context.warnings,
      metrics: context.metrics,
      summary: {
        errorCount: context.errors.length,
        warningCount: context.warnings.length,
        widgetCount: context.metrics.widgetCount,
        payloadBytes: context.metrics.payloadBytes,
        depth: context.metrics.depth,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  isSupportedSchemaVersion(version) {
    if (version === this.schemaVersion) return true;

    const expectedMajor = String(this.schemaVersion).split('.')[0];
    const actualMajor = String(version).split('.')[0];

    return expectedMajor === actualMajor;
  }

  isPlainObject(value) {
    return Object.prototype.toString.call(value) === '[object Object]';
  }

  isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  isNonNegativeInteger(value) {
    return Number.isInteger(value) && value >= 0;
  }

  isDangerousKey(key) {
    return key === '__proto__' || key === 'prototype' || key === 'constructor';
  }

  isSerializableValue(value) {
    try {
      JSON.stringify(value);
      return true;
    } catch {
      return false;
    }
  }

  byteSize(value) {
    try {
      return new TextEncoder().encode(JSON.stringify(value)).length;
    } catch {
      return Number.POSITIVE_INFINITY;
    }
  }

  objectDepth(value, currentDepth = 0, visited = new WeakSet()) {
    if (value === null || typeof value !== 'object') return currentDepth;

    if (visited.has(value)) return currentDepth;
    visited.add(value);

    if (Array.isArray(value)) {
      if (value.length === 0) return currentDepth + 1;
      return Math.max(...value.map((item) => this.objectDepth(item, currentDepth + 1, visited)));
    }

    const values = Object.values(value);
    if (values.length === 0) return currentDepth + 1;

    return Math.max(...values.map((item) => this.objectDepth(item, currentDepth + 1, visited)));
  }
}

export default EnterpriseClipboardValidator;