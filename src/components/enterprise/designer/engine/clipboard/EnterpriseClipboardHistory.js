/**
 * EnterpriseClipboardSecurity.js
 *
 * Enterprise-grade security layer for clipboard operations.
 */

export class EnterpriseClipboardSecurity {
  constructor(options = {}) {
    this.version = '2.0.0';

    this.policy = this.#buildPolicy(options.policy);
    this.trustedSources = new Set(options.trustedSources || ['internal', 'enterprise-designer']);
    this.namespaceWhitelist = new Set(options.namespaceWhitelist || []);
    this.namespaceBlacklist = new Set(options.namespaceBlacklist || [
      '__proto__',
      'prototype',
      'constructor',
      'eval',
      'Function',
      'window',
      'document',
      'globalThis',
      'process'
    ]);

    this.rules = new Map();
    this.auditTrail = [];
    this.securityEvents = [];

    this.registerDefaultRules();
  }

  #buildPolicy(policy = {}) {
    return {
      strictMode: policy.strictMode ?? true,
      allowHtml: policy.allowHtml ?? false,
      allowBinary: policy.allowBinary ?? true,
      allowExternalSources: policy.allowExternalSources ?? false,
      requireChecksum: policy.requireChecksum ?? true,
      requireSignature: policy.requireSignature ?? false,
      maxPayloadSize: policy.maxPayloadSize ?? 10 * 1024 * 1024,
      maxBinarySize: policy.maxBinarySize ?? 25 * 1024 * 1024,
      allowedMimeTypes: policy.allowedMimeTypes || [
        'application/json',
        'text/plain',
        'text/html',
        'application/octet-stream'
      ],
      blockedHtmlTags: policy.blockedHtmlTags || [
        'script',
        'iframe',
        'object',
        'embed',
        'link',
        'meta',
        'base',
        'form'
      ],
      blockedHtmlAttributes: policy.blockedHtmlAttributes || [
        'onerror',
        'onload',
        'onclick',
        'onmouseover',
        'onfocus',
        'onblur',
        'onsubmit',
        'srcdoc'
      ],
      blockedProtocols: policy.blockedProtocols || [
        'javascript:',
        'data:text/html',
        'vbscript:',
        'file:'
      ],
      severityThreshold: policy.severityThreshold || 'medium',
      auditLimit: policy.auditLimit || 1000
    };
  }

  registerDefaultRules() {
    this.registerRule('mime-validator', this.validateMimeType.bind(this));
    this.registerRule('namespace-validator', this.validateNamespaces.bind(this));
    this.registerRule('prototype-pollution', this.detectPrototypePollution.bind(this));
    this.registerRule('object-poisoning', this.detectObjectPoisoning.bind(this));
    this.registerRule('xss-detection', this.detectXSS.bind(this));
    this.registerRule('script-detection', this.detectScripts.bind(this));
    this.registerRule('checksum-verification', this.verifyChecksum.bind(this));
    this.registerRule('signature-verification', this.verifySignature.bind(this));
    this.registerRule('binary-validation', this.validateBinaryPayload.bind(this));
    this.registerRule('trusted-source', this.validateTrustedSource.bind(this));
    this.registerRule('payload-size', this.validatePayloadSize.bind(this));
  }

  registerRule(name, handler, config = {}) {
    if (!name || typeof handler !== 'function') {
      throw new Error('Security rule requires a valid name and handler.');
    }

    this.rules.set(name, {
      name,
      handler,
      enabled: config.enabled ?? true,
      severity: config.severity || 'medium'
    });

    return this;
  }

  unregisterRule(name) {
    this.rules.delete(name);
    return this;
  }

  setPolicy(nextPolicy = {}) {
    this.policy = this.#buildPolicy({
      ...this.policy,
      ...nextPolicy
    });

    return this;
  }

  addTrustedSource(source) {
    if (source) this.trustedSources.add(source);
    return this;
  }

  removeTrustedSource(source) {
    this.trustedSources.delete(source);
    return this;
  }

  addNamespaceToWhitelist(namespace) {
    if (namespace) this.namespaceWhitelist.add(namespace);
    return this;
  }

  addNamespaceToBlacklist(namespace) {
    if (namespace) this.namespaceBlacklist.add(namespace);
    return this;
  }

  secureExport(payload, context = {}) {
    const sandboxed = this.createSandbox(payload);
    const report = this.inspectPayload(sandboxed, {
      ...context,
      direction: 'export'
    });

    if (!report.allowed) {
      this.#recordEvent('export-blocked', 'high', report);
      throw new Error(`Clipboard export blocked: ${report.summary}`);
    }

    return {
      payload: sandboxed,
      report,
      security: {
        version: this.version,
        checksum: this.generateChecksum(sandboxed),
        source: context.source || 'internal',
        createdAt: new Date().toISOString()
      }
    };
  }

  secureImport(payload, context = {}) {
    const sandboxed = this.createSandbox(payload);
    const report = this.inspectPayload(sandboxed, {
      ...context,
      direction: 'import'
    });

    if (!report.allowed) {
      this.#recordEvent('import-blocked', 'critical', report);
      throw new Error(`Clipboard import blocked: ${report.summary}`);
    }

    return {
      payload: sandboxed,
      report
    };
  }

  inspectPayload(payload, context = {}) {
    const findings = [];

    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      const result = rule.handler(payload, context);

      if (Array.isArray(result)) {
        findings.push(...result);
      } else if (result) {
        findings.push(result);
      }
    }

    const normalizedFindings = findings
      .filter(Boolean)
      .map((finding) => this.#normalizeFinding(finding));

    const highestSeverity = this.#getHighestSeverity(normalizedFindings);
    const allowed = !normalizedFindings.some((finding) => finding.blocking);

    const report = {
      allowed,
      version: this.version,
      checkedAt: new Date().toISOString(),
      direction: context.direction || 'unknown',
      source: context.source || 'unknown',
      severity: highestSeverity,
      summary: this.#buildSummary(normalizedFindings),
      findings: normalizedFindings,
      auditId: this.#createAuditId()
    };

    this.#recordAudit(report);
    return report;
  }

  createSandbox(payload) {
    return this.#deepCloneSafe(payload);
  }

  sanitizeHtml(html = '') {
    if (typeof html !== 'string') return '';

    let sanitized = html;

    for (const tag of this.policy.blockedHtmlTags) {
      const tagPattern = new RegExp(`<\\s*${tag}[^>]*>[\\s\\S]*?<\\s*\\/\\s*${tag}\\s*>`, 'gi');
      const selfClosingPattern = new RegExp(`<\\s*${tag}[^>]*\\/?>`, 'gi');
      sanitized = sanitized.replace(tagPattern, '').replace(selfClosingPattern, '');
    }

    for (const attr of this.policy.blockedHtmlAttributes) {
      const attrPattern = new RegExp(`\\s${attr}\\s*=\\s*(".*?"|'.*?'|[^\\s>]+)`, 'gi');
      sanitized = sanitized.replace(attrPattern, '');
    }

    for (const protocol of this.policy.blockedProtocols) {
      const protocolPattern = new RegExp(protocol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      sanitized = sanitized.replace(protocolPattern, '');
    }

    return sanitized;
  }

  detectXSS(payload) {
    const findings = [];
    const strings = this.#collectStrings(payload);

    const xssPatterns = [
      /<script[\s\S]*?>[\s\S]*?<\/script>/i,
      /javascript\s*:/i,
      /vbscript\s*:/i,
      /on\w+\s*=/i,
      /srcdoc\s*=/i,
      /<iframe/i,
      /<object/i,
      /<embed/i,
      /data:text\/html/i
    ];

    strings.forEach(({ path, value }) => {
      if (xssPatterns.some((pattern) => pattern.test(value))) {
        findings.push({
          code: 'XSS_DETECTED',
          severity: 'critical',
          blocking: true,
          path,
          message: 'Potential XSS vector detected.'
        });
      }
    });

    return findings;
  }

  detectScripts(payload) {
    const findings = [];
    const strings = this.#collectStrings(payload);

    const scriptPatterns = [
      /\beval\s*\(/i,
      /\bFunction\s*\(/i,
      /\bsetTimeout\s*\(\s*["'`]/i,
      /\bsetInterval\s*\(\s*["'`]/i,
      /\bdocument\.write\s*\(/i,
      /\bimport\s*\(/i
    ];

    strings.forEach(({ path, value }) => {
      if (scriptPatterns.some((pattern) => pattern.test(value))) {
        findings.push({
          code: 'SCRIPT_DETECTED',
          severity: 'critical',
          blocking: true,
          path,
          message: 'Executable script pattern detected.'
        });
      }
    });

    return findings;
  }

  detectPrototypePollution(payload) {
    const findings = [];
    const dangerousKeys = ['__proto__', 'prototype', 'constructor'];

    this.#walk(payload, (value, path, key) => {
      if (dangerousKeys.includes(String(key))) {
        findings.push({
          code: 'PROTOTYPE_POLLUTION_KEY',
          severity: 'critical',
          blocking: true,
          path,
          message: `Dangerous prototype pollution key "${key}" detected.`
        });
      }
    });

    return findings;
  }

  detectObjectPoisoning(payload) {
    const findings = [];

    this.#walk(payload, (value, path, key) => {
      if (typeof value === 'function') {
        findings.push({
          code: 'FUNCTION_PAYLOAD',
          severity: 'critical',
          blocking: true,
          path,
          message: 'Function value is not allowed inside clipboard payload.'
        });
      }

      if (typeof key === 'string' && /^toString|valueOf|hasOwnProperty|__defineGetter__|__defineSetter__$/.test(key)) {
        findings.push({
          code: 'OBJECT_POISONING_KEY',
          severity: 'high',
          blocking: true,
          path,
          message: `Object poisoning key "${key}" detected.`
        });
      }
    });

    return findings;
  }

  validateMimeType(payload, context = {}) {
    const mimeType = context.mimeType || payload?.mimeType || payload?.type;

    if (!mimeType) {
      return {
        code: 'MIME_MISSING',
        severity: 'medium',
        blocking: this.policy.strictMode,
        message: 'Clipboard MIME type is missing.'
      };
    }

    if (!this.policy.allowedMimeTypes.includes(mimeType)) {
      return {
        code: 'MIME_BLOCKED',
        severity: 'high',
        blocking: true,
        message: `Clipboard MIME type "${mimeType}" is not allowed.`
      };
    }

    return null;
  }

  validateNamespaces(payload) {
    const findings = [];

    this.#walk(payload, (value, path, key) => {
      const keyName = String(key);

      if (this.namespaceBlacklist.has(keyName)) {
        findings.push({
          code: 'NAMESPACE_BLACKLISTED',
          severity: 'critical',
          blocking: true,
          path,
          message: `Blacklisted namespace "${keyName}" detected.`
        });
      }

      if (this.namespaceWhitelist.size > 0 && path === keyName && !this.namespaceWhitelist.has(keyName)) {
        findings.push({
          code: 'NAMESPACE_NOT_WHITELISTED',
          severity: 'high',
          blocking: true,
          path,
          message: `Namespace "${keyName}" is not whitelisted.`
        });
      }
    });

    return findings;
  }

  validateTrustedSource(payload, context = {}) {
    const source = context.source || payload?.source || payload?.metadata?.source;

    if (!source) {
      return {
        code: 'SOURCE_MISSING',
        severity: 'medium',
        blocking: this.policy.strictMode,
        message: 'Clipboard source is missing.'
      };
    }

    if (!this.policy.allowExternalSources && !this.trustedSources.has(source)) {
      return {
        code: 'UNTRUSTED_SOURCE',
        severity: 'high',
        blocking: true,
        message: `Clipboard source "${source}" is not trusted.`
      };
    }

    return null;
  }

  validatePayloadSize(payload) {
    const size = this.#estimateSize(payload);

    if (size > this.policy.maxPayloadSize) {
      return {
        code: 'PAYLOAD_TOO_LARGE',
        severity: 'high',
        blocking: true,
        message: `Clipboard payload exceeds maximum size of ${this.policy.maxPayloadSize} bytes.`,
        details: { size }
      };
    }

    return null;
  }

  validateBinaryPayload(payload) {
    const binary = payload?.binary || payload?.data?.binary;

    if (!binary) return null;

    if (!this.policy.allowBinary) {
      return {
        code: 'BINARY_BLOCKED',
        severity: 'high',
        blocking: true,
        message: 'Binary clipboard payloads are disabled by policy.'
      };
    }

    const size = binary.byteLength || binary.length || 0;

    if (size > this.policy.maxBinarySize) {
      return {
        code: 'BINARY_TOO_LARGE',
        severity: 'high',
        blocking: true,
        message: `Binary payload exceeds maximum size of ${this.policy.maxBinarySize} bytes.`,
        details: { size }
      };
    }

    return null;
  }

  verifyChecksum(payload, context = {}) {
    if (!this.policy.requireChecksum) return null;

    const expected = context.checksum || payload?.security?.checksum || payload?.checksum;

    if (!expected) {
      return {
        code: 'CHECKSUM_MISSING',
        severity: 'medium',
        blocking: this.policy.strictMode,
        message: 'Checksum is required but missing.'
      };
    }

    const cleanPayload = this.#withoutSecurityFields(payload);
    const actual = this.generateChecksum(cleanPayload);

    if (expected !== actual) {
      return {
        code: 'CHECKSUM_MISMATCH',
        severity: 'critical',
        blocking: true,
        message: 'Clipboard checksum verification failed.',
        details: { expected, actual }
      };
    }

    return null;
  }

  verifySignature(payload, context = {}) {
    if (!this.policy.requireSignature) return null;

    const signature = context.signature || payload?.security?.signature || payload?.signature;

    if (!signature) {
      return {
        code: 'SIGNATURE_MISSING',
        severity: 'high',
        blocking: true,
        message: 'Payload signature is required but missing.'
      };
    }

    if (typeof signature !== 'string' || signature.length < 32) {
      return {
        code: 'SIGNATURE_INVALID',
        severity: 'critical',
        blocking: true,
        message: 'Payload signature format is invalid.'
      };
    }

    return null;
  }

  generateChecksum(payload) {
    const input = this.#stableStringify(payload);
    let hash = 2166136261;

    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }

    return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
  }

  getAuditTrail(limit = 100) {
    return this.auditTrail.slice(-limit);
  }

  getSecurityEvents(limit = 100) {
    return this.securityEvents.slice(-limit);
  }

  clearAuditTrail() {
    this.auditTrail = [];
    return this;
  }

  clearSecurityEvents() {
    this.securityEvents = [];
    return this;
  }

  generateSecurityReport(payload, context = {}) {
    return this.inspectPayload(payload, context);
  }

  #recordAudit(report) {
    this.auditTrail.push(report);

    if (this.auditTrail.length > this.policy.auditLimit) {
      this.auditTrail.shift();
    }
  }

  #recordEvent(type, severity, payload) {
    this.securityEvents.push({
      id: this.#createAuditId(),
      type,
      severity,
      createdAt: new Date().toISOString(),
      payload
    });

    if (this.securityEvents.length > this.policy.auditLimit) {
      this.securityEvents.shift();
    }
  }

  #normalizeFinding(finding) {
    return {
      code: finding.code || 'SECURITY_FINDING',
      severity: finding.severity || 'medium',
      blocking: finding.blocking ?? this.#severityRank(finding.severity || 'medium') >= this.#severityRank(this.policy.severityThreshold),
      path: finding.path || '',
      message: finding.message || 'Security rule produced a finding.',
      details: finding.details || {}
    };
  }

  #getHighestSeverity(findings) {
    if (!findings.length) return 'none';

    return findings.reduce((highest, finding) => (
      this.#severityRank(finding.severity) > this.#severityRank(highest)
        ? finding.severity
        : highest
    ), 'none');
  }

  #severityRank(severity) {
    const ranks = {
      none: 0,
      low: 1,
      medium: 2,
      high: 3,
      critical: 4
    };

    return ranks[severity] ?? 2;
  }

  #buildSummary(findings) {
    if (!findings.length) return 'Clipboard payload passed all security checks.';

    const blocking = findings.filter((finding) => finding.blocking).length;
    const total = findings.length;

    return `${total} security finding(s), ${blocking} blocking.`;
  }

  #createAuditId() {
    return `clipsec-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #collectStrings(payload) {
    const values = [];

    this.#walk(payload, (value, path) => {
      if (typeof value === 'string') {
        values.push({ path, value });
      }
    });

    return values;
  }

  #walk(value, visitor, path = '', seen = new WeakSet()) {
    if (value === null || value === undefined) return;

    if (typeof value !== 'object') {
      visitor(value, path, path.split('.').pop());
      return;
    }

    if (seen.has(value)) return;
    seen.add(value);

    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        const nextPath = path ? `${path}[${index}]` : `[${index}]`;
        visitor(item, nextPath, index);
        this.#walk(item, visitor, nextPath, seen);
      });
      return;
    }

    Object.keys(value).forEach((key) => {
      const nextPath = path ? `${path}.${key}` : key;
      visitor(value[key], nextPath, key);
      this.#walk(value[key], visitor, nextPath, seen);
    });
  }

  #deepCloneSafe(value, seen = new WeakMap()) {
    if (value === null || typeof value !== 'object') return value;

    if (seen.has(value)) return seen.get(value);

    if (ArrayBuffer.isView(value)) {
      return value.slice ? value.slice() : new value.constructor(value);
    }

    if (value instanceof ArrayBuffer) {
      return value.slice(0);
    }

    if (value instanceof Date) {
      return new Date(value.getTime());
    }

    if (Array.isArray(value)) {
      const arr = [];
      seen.set(value, arr);
      value.forEach((item) => arr.push(this.#deepCloneSafe(item, seen)));
      return arr;
    }

    const clone = Object.create(null);
    seen.set(value, clone);

    Object.keys(value).forEach((key) => {
      if (!this.namespaceBlacklist.has(key)) {
        clone[key] = this.#deepCloneSafe(value[key], seen);
      }
    });

    return clone;
  }

  #estimateSize(payload) {
    try {
      return new Blob([this.#stableStringify(payload)]).size;
    } catch {
      return this.#stableStringify(payload).length;
    }
  }

  #withoutSecurityFields(payload) {
    const clone = this.#deepCloneSafe(payload);

    if (clone && typeof clone === 'object') {
      delete clone.security;
      delete clone.checksum;
      delete clone.signature;
    }

    return clone;
  }

  #stableStringify(value) {
    const normalize = (input) => {
      if (input === null || typeof input !== 'object') return input;

      if (Array.isArray(input)) {
        return input.map(normalize);
      }

      if (ArrayBuffer.isView(input)) {
        return Array.from(input);
      }

      if (input instanceof ArrayBuffer) {
        return Array.from(new Uint8Array(input));
      }

      return Object.keys(input)
        .sort()
        .reduce((acc, key) => {
          acc[key] = normalize(input[key]);
          return acc;
        }, {});
    };

    return JSON.stringify(normalize(value));
  }
}

export default EnterpriseClipboardSecurity;