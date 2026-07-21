/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Clipboard Security
 *
 * Path:
 * src/components/enterprise/designer/engine/clipboard/EnterpriseClipboardSecurity.js
 *
 * Enterprise-grade clipboard security layer:
 * - Security policy engine
 * - Clipboard sandbox
 * - XSS detection
 * - HTML sanitizer
 * - Script detection
 * - Prototype pollution detection
 * - Object poisoning detection
 * - MIME validator
 * - Payload risk scoring
 * - Safe clone
 * - URI sanitizer
 * - CSS sanitizer
 * - Audit/security report
 * - Quarantine payload
 * - Enterprise-safe public API
 */

const DEFAULT_ALLOWED_MIME_TYPES = Object.freeze([
  'application/json',
  'text/plain',
  'text/html',
  'application/x-inteliora-clipboard',
  'application/vnd.inteliora.clipboard+json',
]);

const DEFAULT_BLOCKED_URI_SCHEMES = Object.freeze([
  'javascript:',
  'vbscript:',
  'data:text/html',
  'data:application/javascript',
  'data:application/ecmascript',
  'file:',
  'filesystem:',
  'chrome:',
  'chrome-extension:',
  'moz-extension:',
]);

const DEFAULT_ALLOWED_URI_SCHEMES = Object.freeze([
  'http:',
  'https:',
  'mailto:',
  'tel:',
  'data:image/png',
  'data:image/jpeg',
  'data:image/gif',
  'data:image/webp',
  'data:image/svg+xml',
  '#',
  '/',
  './',
  '../',
]);

const DANGEROUS_KEYS = Object.freeze([
  '__proto__',
  'prototype',
  'constructor',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
]);

const DANGEROUS_HTML_TAGS = Object.freeze([
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'base',
  'meta',
  'link',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'style',
  'svg',
  'math',
]);

const DANGEROUS_HTML_ATTRIBUTES = Object.freeze([
  'onabort',
  'onafterprint',
  'onanimationend',
  'onanimationiteration',
  'onanimationstart',
  'onbeforecopy',
  'onbeforecut',
  'onbeforeinput',
  'onbeforematch',
  'onbeforepaste',
  'onbeforeprint',
  'onbeforetoggle',
  'onbeforeunload',
  'onbegin',
  'onblur',
  'oncancel',
  'oncanplay',
  'oncanplaythrough',
  'onchange',
  'onclick',
  'onclose',
  'oncontentvisibilityautostatechange',
  'oncontextlost',
  'oncontextmenu',
  'oncontextrestored',
  'oncopy',
  'oncuechange',
  'oncut',
  'ondblclick',
  'ondrag',
  'ondragend',
  'ondragenter',
  'ondragleave',
  'ondragover',
  'ondragstart',
  'ondrop',
  'ondurationchange',
  'onemptied',
  'onend',
  'onended',
  'onerror',
  'onfocus',
  'onfocusin',
  'onfocusout',
  'onformdata',
  'onfullscreenchange',
  'onfullscreenerror',
  'ongotpointercapture',
  'onhashchange',
  'oninput',
  'oninvalid',
  'onkeydown',
  'onkeypress',
  'onkeyup',
  'onlanguagechange',
  'onload',
  'onloadeddata',
  'onloadedmetadata',
  'onloadstart',
  'onlostpointercapture',
  'onmessage',
  'onmessageerror',
  'onmousedown',
  'onmouseenter',
  'onmouseleave',
  'onmousemove',
  'onmouseout',
  'onmouseover',
  'onmouseup',
  'onoffline',
  'ononline',
  'onpagehide',
  'onpageshow',
  'onpaste',
  'onpause',
  'onplay',
  'onplaying',
  'onpointercancel',
  'onpointerdown',
  'onpointerenter',
  'onpointerleave',
  'onpointermove',
  'onpointerout',
  'onpointerover',
  'onpointerrawupdate',
  'onpointerup',
  'onpopstate',
  'onprogress',
  'onratechange',
  'onreadystatechange',
  'onrejectionhandled',
  'onrepeat',
  'onreset',
  'onresize',
  'onscroll',
  'onscrollend',
  'onsecuritypolicyviolation',
  'onseeked',
  'onseeking',
  'onselect',
  'onselectionchange',
  'onselectstart',
  'onslotchange',
  'onstalled',
  'onstorage',
  'onsubmit',
  'onsuspend',
  'ontimeupdate',
  'ontoggle',
  'ontouchcancel',
  'ontouchend',
  'ontouchmove',
  'ontouchstart',
  'ontransitioncancel',
  'ontransitionend',
  'ontransitionrun',
  'ontransitionstart',
  'onunhandledrejection',
  'onunload',
  'onvolumechange',
  'onwaiting',
  'onwebkitanimationend',
  'onwebkitanimationiteration',
  'onwebkitanimationstart',
  'onwebkittransitionend',
  'onwheel',
]);

const DANGEROUS_CSS_PATTERNS = Object.freeze([
  /expression\s*\(/gi,
  /javascript\s*:/gi,
  /vbscript\s*:/gi,
  /behavior\s*:/gi,
  /-moz-binding\s*:/gi,
  /@import/gi,
  /url\s*\(\s*['"]?\s*(javascript:|vbscript:|data:text\/html|file:)/gi,
]);

const XSS_PATTERNS = Object.freeze([
  /<\s*script[\s>]/gi,
  /<\/\s*script\s*>/gi,
  /javascript\s*:/gi,
  /vbscript\s*:/gi,
  /on\w+\s*=/gi,
  /<\s*iframe[\s>]/gi,
  /<\s*object[\s>]/gi,
  /<\s*embed[\s>]/gi,
  /<\s*svg[\s>]/gi,
  /<\s*math[\s>]/gi,
  /srcdoc\s*=/gi,
  /document\s*\./gi,
  /window\s*\./gi,
  /eval\s*\(/gi,
  /Function\s*\(/gi,
  /setTimeout\s*\(\s*['"`]/gi,
  /setInterval\s*\(\s*['"`]/gi,
]);

const SECURITY_SEVERITY = Object.freeze({
  INFO: 'info',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

const SECURITY_DECISION = Object.freeze({
  ALLOW: 'allow',
  SANITIZE: 'sanitize',
  QUARANTINE: 'quarantine',
  BLOCK: 'block',
});

const RISK_LEVEL = Object.freeze({
  NONE: 'none',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

function nowISO() {
  return new Date().toISOString();
}

function createSecurityId(prefix = 'clipsec') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function isPlainObject(value) {
  if (!value || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function normalizeString(value) {
  return typeof value === 'string' ? value : '';
}

function normalizeMimeType(mimeType) {
  return normalizeString(mimeType).split(';')[0].trim().toLowerCase();
}

function escapeHtml(value) {
  return normalizeString(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function riskLevelFromScore(score) {
  if (score >= 90) return RISK_LEVEL.CRITICAL;
  if (score >= 70) return RISK_LEVEL.HIGH;
  if (score >= 40) return RISK_LEVEL.MEDIUM;
  if (score > 0) return RISK_LEVEL.LOW;
  return RISK_LEVEL.NONE;
}

function severityWeight(severity) {
  switch (severity) {
    case SECURITY_SEVERITY.CRITICAL:
      return 35;
    case SECURITY_SEVERITY.HIGH:
      return 25;
    case SECURITY_SEVERITY.MEDIUM:
      return 15;
    case SECURITY_SEVERITY.LOW:
      return 5;
    default:
      return 1;
  }
}

class EnterpriseClipboardSecurity {
  constructor(options = {}) {
    this.options = Object.freeze({
      maxPayloadSizeBytes: Number.isFinite(options.maxPayloadSizeBytes)
        ? options.maxPayloadSizeBytes
        : 5 * 1024 * 1024,

      maxDepth: Number.isFinite(options.maxDepth) ? options.maxDepth : 50,

      strictMode: options.strictMode !== false,

      allowHtml: options.allowHtml !== false,

      sanitizeHtml: options.sanitizeHtml !== false,

      sanitizeCss: options.sanitizeCss !== false,

      sanitizeUris: options.sanitizeUris !== false,

      quarantineEnabled: options.quarantineEnabled !== false,

      blockCriticalRisk: options.blockCriticalRisk !== false,

      allowUnknownMimeTypes: options.allowUnknownMimeTypes === true,

      allowedMimeTypes: Object.freeze([
        ...new Set([
          ...DEFAULT_ALLOWED_MIME_TYPES,
          ...(Array.isArray(options.allowedMimeTypes) ? options.allowedMimeTypes : []),
        ].map(normalizeMimeType).filter(Boolean)),
      ]),

      blockedUriSchemes: Object.freeze([
        ...new Set([
          ...DEFAULT_BLOCKED_URI_SCHEMES,
          ...(Array.isArray(options.blockedUriSchemes) ? options.blockedUriSchemes : []),
        ].map((item) => normalizeString(item).toLowerCase()).filter(Boolean)),
      ]),

      allowedUriSchemes: Object.freeze([
        ...new Set([
          ...DEFAULT_ALLOWED_URI_SCHEMES,
          ...(Array.isArray(options.allowedUriSchemes) ? options.allowedUriSchemes : []),
        ].map((item) => normalizeString(item).toLowerCase()).filter(Boolean)),
      ]),
    });

    this.quarantineStore = new Map();
    this.auditLog = [];
  }

  securePayload(payload, context = {}) {
    const audit = this.createAuditReport(payload, context);
    let securedPayload = payload;

    const mimeValidation = this.validateMimeType(
      context.mimeType ||
      payload?.mimeType ||
      payload?.type ||
      payload?.metadata?.mimeType
    );

    audit.checks.push(mimeValidation);

    if (!mimeValidation.valid) {
      audit.findings.push(this.createFinding(
        'mime_type_rejected',
        SECURITY_SEVERITY.HIGH,
        mimeValidation.reason,
        { mimeType: mimeValidation.mimeType }
      ));
    }

    const payloadSize = this.estimatePayloadSize(payload);
    if (payloadSize > this.options.maxPayloadSizeBytes) {
      audit.findings.push(this.createFinding(
        'payload_size_exceeded',
        SECURITY_SEVERITY.HIGH,
        'Clipboard payload exceeds the configured maximum size.',
        {
          payloadSize,
          maxPayloadSizeBytes: this.options.maxPayloadSizeBytes,
        }
      ));
    }

    const structuralReport = this.inspectStructure(payload);
    audit.checks.push(structuralReport);
    audit.findings.push(...structuralReport.findings);

    const textReport = this.detectTextThreats(payload);
    audit.checks.push(textReport);
    audit.findings.push(...textReport.findings);

    securedPayload = this.safeClone(payload, {
      sanitizeStrings: true,
      context,
      audit,
    });

    const score = this.scoreRisk(audit.findings, payloadSize);
    audit.riskScore = score;
    audit.riskLevel = riskLevelFromScore(score);
    audit.decision = this.decide(audit);

    if (audit.decision === SECURITY_DECISION.QUARANTINE) {
      const quarantineRecord = this.quarantinePayload(securedPayload, audit, context);
      audit.quarantineId = quarantineRecord.id;
      securedPayload = null;
    }

    if (audit.decision === SECURITY_DECISION.BLOCK) {
      securedPayload = null;
    }

    audit.completedAt = nowISO();
    audit.safe = audit.decision === SECURITY_DECISION.ALLOW || audit.decision === SECURITY_DECISION.SANITIZE;

    this.auditLog.push(this.safeClone(audit, { sanitizeStrings: false }));

    return Object.freeze({
      safe: audit.safe,
      decision: audit.decision,
      riskScore: audit.riskScore,
      riskLevel: audit.riskLevel,
      payload: securedPayload,
      audit,
    });
  }

  validatePayload(payload, context = {}) {
    const result = this.securePayload(payload, context);

    return Object.freeze({
      valid: result.safe,
      safe: result.safe,
      decision: result.decision,
      riskScore: result.riskScore,
      riskLevel: result.riskLevel,
      audit: result.audit,
    });
  }

  sanitizePayload(payload, context = {}) {
    return this.securePayload(payload, {
      ...context,
      forceSanitize: true,
    }).payload;
  }

  validateMimeType(mimeType) {
    const normalized = normalizeMimeType(mimeType);

    if (!normalized) {
      return Object.freeze({
        type: 'mime_validation',
        valid: this.options.allowUnknownMimeTypes,
        mimeType: '',
        reason: this.options.allowUnknownMimeTypes
          ? 'Missing MIME type allowed by policy.'
          : 'Missing MIME type rejected by policy.',
      });
    }

    const valid = this.options.allowedMimeTypes.includes(normalized);

    return Object.freeze({
      type: 'mime_validation',
      valid: valid || this.options.allowUnknownMimeTypes,
      mimeType: normalized,
      reason: valid
        ? 'MIME type accepted.'
        : this.options.allowUnknownMimeTypes
          ? 'Unknown MIME type accepted by policy.'
          : 'MIME type rejected by policy.',
    });
  }

  inspectStructure(payload) {
    const findings = [];
    const visited = new WeakSet();

    const walk = (value, path, depth) => {
      if (depth > this.options.maxDepth) {
        findings.push(this.createFinding(
          'max_depth_exceeded',
          SECURITY_SEVERITY.HIGH,
          'Payload nesting depth exceeds security policy.',
          { path, maxDepth: this.options.maxDepth }
        ));
        return;
      }

      if (!value || typeof value !== 'object') return;

      if (visited.has(value)) {
        findings.push(this.createFinding(
          'circular_reference',
          SECURITY_SEVERITY.MEDIUM,
          'Circular reference detected in clipboard payload.',
          { path }
        ));
        return;
      }

      visited.add(value);

      const prototype = Object.getPrototypeOf(value);
      if (
        prototype &&
        prototype !== Object.prototype &&
        prototype !== Array.prototype &&
        prototype !== Date.prototype &&
        prototype !== RegExp.prototype
      ) {
        findings.push(this.createFinding(
          'object_poisoning_suspected',
          SECURITY_SEVERITY.MEDIUM,
          'Payload contains object with non-standard prototype.',
          { path, prototypeName: prototype?.constructor?.name || 'unknown' }
        ));
      }

      for (const key of Object.keys(value)) {
        const childPath = path ? `${path}.${key}` : key;

        if (DANGEROUS_KEYS.includes(key)) {
          findings.push(this.createFinding(
            'prototype_pollution_key',
            SECURITY_SEVERITY.CRITICAL,
            'Dangerous prototype pollution key detected.',
            { path: childPath, key }
          ));
          continue;
        }

        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (descriptor && (typeof descriptor.get === 'function' || typeof descriptor.set === 'function')) {
          findings.push(this.createFinding(
            'accessor_descriptor_detected',
            SECURITY_SEVERITY.HIGH,
            'Accessor descriptor detected in clipboard payload.',
            { path: childPath, key }
          ));
        }

        walk(value[key], childPath, depth + 1);
      }
    };

    walk(payload, '', 0);

    return Object.freeze({
      type: 'structure_inspection',
      valid: !findings.some((finding) => finding.severity === SECURITY_SEVERITY.CRITICAL),
      findings,
    });
  }

  detectTextThreats(payload) {
    const findings = [];
    const strings = [];

    const collect = (value, path, visited = new WeakSet()) => {
      if (typeof value === 'string') {
        strings.push({ value, path });
        return;
      }

      if (!value || typeof value !== 'object') return;
      if (visited.has(value)) return;
      visited.add(value);

      if (Array.isArray(value)) {
        value.forEach((item, index) => collect(item, `${path}[${index}]`, visited));
        return;
      }

      Object.keys(value).forEach((key) => {
        if (!DANGEROUS_KEYS.includes(key)) {
          collect(value[key], path ? `${path}.${key}` : key, visited);
        }
      });
    };

    collect(payload, '');

    for (const item of strings) {
      const xssMatches = this.detectXss(item.value);
      if (xssMatches.length > 0) {
        findings.push(this.createFinding(
          'xss_pattern_detected',
          SECURITY_SEVERITY.HIGH,
          'Potential XSS pattern detected in clipboard text.',
          {
            path: item.path,
            matches: xssMatches,
          }
        ));
      }

      const scriptMatches = this.detectScripts(item.value);
      if (scriptMatches.length > 0) {
        findings.push(this.createFinding(
          'script_pattern_detected',
          SECURITY_SEVERITY.HIGH,
          'Potential script execution pattern detected.',
          {
            path: item.path,
            matches: scriptMatches,
          }
        ));
      }

      const uriReport = this.inspectUris(item.value);
      if (!uriReport.safe) {
        findings.push(this.createFinding(
          'unsafe_uri_detected',
          SECURITY_SEVERITY.HIGH,
          'Unsafe URI detected in clipboard text.',
          {
            path: item.path,
            uris: uriReport.unsafeUris,
          }
        ));
      }
    }

    return Object.freeze({
      type: 'text_threat_detection',
      valid: findings.length === 0,
      findings,
    });
  }

  detectXss(value) {
    const text = normalizeString(value);
    const matches = [];

    for (const pattern of XSS_PATTERNS) {
      pattern.lastIndex = 0;
      if (pattern.test(text)) {
        matches.push(pattern.source);
      }
    }

    return matches;
  }

  detectScripts(value) {
    const text = normalizeString(value);
    const patterns = [
      /<\s*script[\s\S]*?>[\s\S]*?<\s*\/\s*script\s*>/gi,
      /\beval\s*\(/gi,
      /\bnew\s+Function\s*\(/gi,
      /\bFunction\s*\(/gi,
      /\bimport\s*\(/gi,
      /\bdocument\.write\s*\(/gi,
      /\binnerHTML\s*=/gi,
      /\bouterHTML\s*=/gi,
      /\bsrcdoc\s*=/gi,
    ];

    return patterns
      .filter((pattern) => {
        pattern.lastIndex = 0;
        return pattern.test(text);
      })
      .map((pattern) => pattern.source);
  }

  sanitizeHtml(html) {
    if (!this.options.allowHtml) {
      return escapeHtml(html);
    }

    let sanitized = normalizeString(html);

    for (const tag of DANGEROUS_HTML_TAGS) {
      const paired = new RegExp(`<\\s*${tag}\\b[\\s\\S]*?<\\s*\\/\\s*${tag}\\s*>`, 'gi');
      const single = new RegExp(`<\\s*${tag}\\b[^>]*\\/?>`, 'gi');
      sanitized = sanitized.replace(paired, '');
      sanitized = sanitized.replace(single, '');
    }

    sanitized = sanitized.replace(/\s+(on[a-z0-9_-]+)\s*=\s*(['"])[\s\S]*?\2/gi, '');
    sanitized = sanitized.replace(/\s+(on[a-z0-9_-]+)\s*=\s*[^\s>]+/gi, '');
    sanitized = sanitized.replace(/\s+srcdoc\s*=\s*(['"])[\s\S]*?\1/gi, '');
    sanitized = sanitized.replace(/\s+srcdoc\s*=\s*[^\s>]+/gi, '');

    sanitized = sanitized.replace(
      /\s+(href|src|xlink:href|action|formaction|poster)\s*=\s*(['"])([\s\S]*?)\2/gi,
      (_match, attr, quote, uri) => {
        const safeUri = this.sanitizeUri(uri);
        return safeUri ? ` ${attr}=${quote}${safeUri}${quote}` : '';
      }
    );

    sanitized = sanitized.replace(
      /\s+style\s*=\s*(['"])([\s\S]*?)\1/gi,
      (_match, quote, css) => {
        const safeCss = this.sanitizeCss(css);
        return safeCss ? ` style=${quote}${safeCss}${quote}` : '';
      }
    );

    return sanitized;
  }

  sanitizeCss(css) {
    if (!this.options.sanitizeCss) return normalizeString(css);

    let sanitized = normalizeString(css);

    for (const pattern of DANGEROUS_CSS_PATTERNS) {
      sanitized = sanitized.replace(pattern, '');
    }

    sanitized = sanitized
      .split(';')
      .map((rule) => rule.trim())
      .filter(Boolean)
      .filter((rule) => {
        const lower = rule.toLowerCase();
        return !DANGEROUS_CSS_PATTERNS.some((pattern) => {
          pattern.lastIndex = 0;
          return pattern.test(lower);
        });
      })
      .join('; ');

    return sanitized;
  }

  sanitizeUri(uri) {
    if (!this.options.sanitizeUris) return normalizeString(uri).trim();

    const raw = normalizeString(uri).trim();
    const lowered = raw.replace(/\s+/g, '').toLowerCase();

    if (!raw) return '';

    if (this.options.blockedUriSchemes.some((scheme) => lowered.startsWith(scheme))) {
      return '';
    }

    if (raw.startsWith('#') || raw.startsWith('/') || raw.startsWith('./') || raw.startsWith('../')) {
      return raw;
    }

    try {
      const parsed = new URL(raw, 'https://inteliora.local');
      const protocol = parsed.protocol.toLowerCase();

      if (protocol === 'data:') {
        const allowedData = this.options.allowedUriSchemes.some((scheme) => lowered.startsWith(scheme));
        return allowedData ? raw : '';
      }

      if (!this.options.allowedUriSchemes.includes(protocol)) {
        return '';
      }

      return raw;
    } catch {
      return '';
    }
  }

  inspectUris(text) {
    const value = normalizeString(text);
    const uriPattern = /\b(?:[a-z][a-z0-9+.-]*:|\/\/|\/|\.\.?\/|#)[^\s"'<>)]*/gi;
    const matches = value.match(uriPattern) || [];
    const unsafeUris = [];

    for (const uri of matches) {
      if (!this.sanitizeUri(uri)) {
        unsafeUris.push(uri);
      }
    }

    return Object.freeze({
      safe: unsafeUris.length === 0,
      unsafeUris,
    });
  }

  safeClone(value, options = {}) {
    const visited = new WeakMap();

    const clone = (input, path, depth) => {
      if (depth > this.options.maxDepth) return null;

      if (
        input === null ||
        typeof input === 'undefined' ||
        typeof input === 'number' ||
        typeof input === 'boolean' ||
        typeof input === 'bigint'
      ) {
        return input;
      }

      if (typeof input === 'string') {
        if (!options.sanitizeStrings) return input;

        const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(input);
        if (looksLikeHtml && this.options.sanitizeHtml) {
          return this.sanitizeHtml(input);
        }

        return this.sanitizeUriEmbeddedText(input);
      }

      if (typeof input === 'function' || typeof input === 'symbol') {
        options.audit?.findings?.push(this.createFinding(
          'non_serializable_value_removed',
          SECURITY_SEVERITY.MEDIUM,
          'Function or symbol removed from clipboard payload.',
          { path }
        ));
        return undefined;
      }

      if (input instanceof Date) {
        return new Date(input.getTime());
      }

      if (input instanceof RegExp) {
        return new RegExp(input.source, input.flags);
      }

      if (visited.has(input)) {
        return visited.get(input);
      }

      if (Array.isArray(input)) {
        const output = [];
        visited.set(input, output);

        input.forEach((item, index) => {
          const child = clone(item, `${path}[${index}]`, depth + 1);
          if (typeof child !== 'undefined') output.push(child);
        });

        return Object.freeze(output);
      }

      const output = Object.create(null);
      visited.set(input, output);

      for (const key of Object.keys(input)) {
        if (DANGEROUS_KEYS.includes(key)) {
          options.audit?.findings?.push(this.createFinding(
            'dangerous_key_removed',
            SECURITY_SEVERITY.CRITICAL,
            'Dangerous object key removed during safe clone.',
            { path: path ? `${path}.${key}` : key, key }
          ));
          continue;
        }

        const descriptor = Object.getOwnPropertyDescriptor(input, key);
        if (!descriptor || typeof descriptor.get === 'function' || typeof descriptor.set === 'function') {
          options.audit?.findings?.push(this.createFinding(
            'unsafe_descriptor_removed',
            SECURITY_SEVERITY.HIGH,
            'Unsafe property descriptor removed during safe clone.',
            { path: path ? `${path}.${key}` : key }
          ));
          continue;
        }

        const child = clone(input[key], path ? `${path}.${key}` : key, depth + 1);
        if (typeof child !== 'undefined') {
          output[key] = child;
        }
      }

      return Object.freeze(output);
    };

    return clone(value, '', 0);
  }

  sanitizeUriEmbeddedText(text) {
    return normalizeString(text).replace(
      /\b(?:javascript:|vbscript:|data:text\/html|data:application\/javascript|file:)[^\s"'<>)]*/gi,
      ''
    );
  }

  scoreRisk(findings = [], payloadSize = 0) {
    let score = 0;

    for (const finding of findings) {
      score += severityWeight(finding.severity);
    }

    if (payloadSize > this.options.maxPayloadSizeBytes * 0.75) {
      score += 10;
    }

    return Math.max(0, Math.min(100, score));
  }

  decide(audit) {
    const hasCritical = audit.findings.some((finding) => finding.severity === SECURITY_SEVERITY.CRITICAL);
    const hasHigh = audit.findings.some((finding) => finding.severity === SECURITY_SEVERITY.HIGH);

    if (this.options.blockCriticalRisk && hasCritical) {
      return this.options.quarantineEnabled
        ? SECURITY_DECISION.QUARANTINE
        : SECURITY_DECISION.BLOCK;
    }

    if (audit.riskScore >= 90) {
      return this.options.quarantineEnabled
        ? SECURITY_DECISION.QUARANTINE
        : SECURITY_DECISION.BLOCK;
    }

    if (audit.riskScore >= 40 || hasHigh || audit.context?.forceSanitize) {
      return SECURITY_DECISION.SANITIZE;
    }

    return SECURITY_DECISION.ALLOW;
  }

  quarantinePayload(payload, audit, context = {}) {
    const record = Object.freeze({
      id: createSecurityId('quarantine'),
      createdAt: nowISO(),
      context: this.safeClone(context, { sanitizeStrings: true }),
      audit: this.safeClone(audit, { sanitizeStrings: false }),
      payload,
    });

    this.quarantineStore.set(record.id, record);
    return record;
  }

  getQuarantineRecord(id) {
    return this.quarantineStore.get(id) || null;
  }

  releaseQuarantineRecord(id, options = {}) {
    const record = this.quarantineStore.get(id);
    if (!record) return null;

    if (options.remove !== false) {
      this.quarantineStore.delete(id);
    }

    return this.safeClone(record.payload, { sanitizeStrings: true });
  }

  clearQuarantine() {
    const count = this.quarantineStore.size;
    this.quarantineStore.clear();
    return count;
  }

  createAuditReport(payload, context = {}) {
    return {
      id: createSecurityId('audit'),
      createdAt: nowISO(),
      completedAt: null,
      engine: 'EnterpriseClipboardSecurity',
      version: '2.0.0',
      context: this.safeClone(context, { sanitizeStrings: true }),
      payloadSummary: this.createPayloadSummary(payload),
      checks: [],
      findings: [],
      riskScore: 0,
      riskLevel: RISK_LEVEL.NONE,
      decision: SECURITY_DECISION.ALLOW,
      quarantineId: null,
      safe: false,
    };
  }

  createPayloadSummary(payload) {
    return Object.freeze({
      type: Array.isArray(payload) ? 'array' : typeof payload,
      isArray: Array.isArray(payload),
      isPlainObject: isPlainObject(payload),
      sizeBytes: this.estimatePayloadSize(payload),
      keys: isPlainObject(payload) ? Object.keys(payload).slice(0, 50) : [],
    });
  }

  createFinding(code, severity, message, details = {}) {
    return Object.freeze({
      id: createSecurityId('finding'),
      code,
      severity,
      message,
      details: this.safeClone(details, { sanitizeStrings: false }),
      createdAt: nowISO(),
    });
  }

  estimatePayloadSize(payload) {
    try {
      return new Blob([JSON.stringify(payload)]).size;
    } catch {
      try {
        return JSON.stringify(String(payload)).length;
      } catch {
        return 0;
      }
    }
  }

  getAuditLog(options = {}) {
    const limit = Number.isFinite(options.limit) ? options.limit : 100;
    return this.auditLog.slice(-limit).map((entry) => this.safeClone(entry, { sanitizeStrings: false }));
  }

  clearAuditLog() {
    const count = this.auditLog.length;
    this.auditLog = [];
    return count;
  }

  createSandbox(payload, context = {}) {
    const secured = this.securePayload(payload, context);

    return Object.freeze({
      id: createSecurityId('sandbox'),
      createdAt: nowISO(),
      safe: secured.safe,
      decision: secured.decision,
      riskScore: secured.riskScore,
      riskLevel: secured.riskLevel,
      payload: secured.payload,
      audit: secured.audit,

      read() {
        return secured.payload;
      },

      isBlocked() {
        return secured.decision === SECURITY_DECISION.BLOCK;
      },

      isQuarantined() {
        return secured.decision === SECURITY_DECISION.QUARANTINE;
      },
    });
  }

  getPolicy() {
    return Object.freeze({
      ...this.options,
      allowedMimeTypes: [...this.options.allowedMimeTypes],
      blockedUriSchemes: [...this.options.blockedUriSchemes],
      allowedUriSchemes: [...this.options.allowedUriSchemes],
    });
  }

  static create(options = {}) {
    return new EnterpriseClipboardSecurity(options);
  }

  static secure(payload, context = {}, options = {}) {
    return new EnterpriseClipboardSecurity(options).securePayload(payload, context);
  }

  static sanitizeHtml(html, options = {}) {
    return new EnterpriseClipboardSecurity(options).sanitizeHtml(html);
  }

  static sanitizeCss(css, options = {}) {
    return new EnterpriseClipboardSecurity(options).sanitizeCss(css);
  }

  static sanitizeUri(uri, options = {}) {
    return new EnterpriseClipboardSecurity(options).sanitizeUri(uri);
  }

  static safeClone(payload, options = {}) {
    return new EnterpriseClipboardSecurity(options).safeClone(payload, {
      sanitizeStrings: true,
    });
  }
}

export {
  EnterpriseClipboardSecurity,
  SECURITY_SEVERITY,
  SECURITY_DECISION,
  RISK_LEVEL,
};

export default EnterpriseClipboardSecurity;