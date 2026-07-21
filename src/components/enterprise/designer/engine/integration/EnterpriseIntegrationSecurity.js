/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Integration Security Engine
 *
 * Path:
 * src/components/enterprise/designer/engine/integration/EnterpriseIntegrationSecurity.js
 *
 * Enterprise-grade security framework for integration connectors, pipelines,
 * tokens, secrets, credentials, encryption, masking, audit, compliance and events.
 */

const crypto = require('crypto');

/**
 * @typedef {Object} SecurityContext
 * @property {string} subject
 * @property {string[]} roles
 * @property {string[]} permissions
 * @property {Object<string, any>} attributes
 * @property {Object<string, any>} metadata
 */

/**
 * @typedef {Object} SecurityDecision
 * @property {boolean} allowed
 * @property {string} reason
 * @property {Object<string, any>} details
 */

/**
 * Enterprise Integration Security Engine.
 */
class EnterpriseIntegrationSecurity {
  constructor(options = {}) {
    this.options = {
      issuer: options.issuer || 'inteliora-enterprise-integration',
      audience: options.audience || 'inteliora-decision-cockpit',
      jwtTTL: options.jwtTTL || 3600,
      apiKeyPrefix: options.apiKeyPrefix || 'int_sec',
      encryptionAlgorithm: options.encryptionAlgorithm || 'aes-256-gcm',
      hashAlgorithm: options.hashAlgorithm || 'sha256',
      signatureAlgorithm: options.signatureAlgorithm || 'RSA-SHA256',
      piiPatterns: options.piiPatterns || EnterpriseIntegrationSecurity.defaultPIIPatterns(),
      gdprEnabled: options.gdprEnabled !== false,
      strictMode: options.strictMode !== false,
      ...options
    };

    this.rbacPolicies = new Map();
    this.abacPolicies = new Map();
    this.apiKeys = new Map();
    this.oauthClients = new Map();
    this.jwtSecrets = new Map();
    this.secretVault = new Map();
    this.certificates = new Map();
    this.securityRules = new Map();
    this.securityPolicies = new Map();
    this.connectorPolicies = new Map();
    this.pipelinePolicies = new Map();
    this.auditLog = [];
    this.metrics = this.createMetrics();
    this.eventHooks = new Map();
    this.intrusionHooks = new Set();

    this.masterKey = this.deriveMasterKey(options.masterSecret || 'inteliora-default-master-secret');
  }

  /**
   * Creates default metrics.
   * @returns {Object<string, number>}
   */
  createMetrics() {
    return {
      authentications: 0,
      failedAuthentications: 0,
      authorizations: 0,
      deniedAuthorizations: 0,
      apiKeyValidations: 0,
      jwtValidations: 0,
      oauthValidations: 0,
      secretsStored: 0,
      secretsRetrieved: 0,
      encryptions: 0,
      decryptions: 0,
      hashes: 0,
      signatures: 0,
      verifications: 0,
      maskingOperations: 0,
      redactionOperations: 0,
      threatsDetected: 0,
      auditEvents: 0,
      complianceChecks: 0,
      gdprChecks: 0
    };
  }

  /**
   * Returns default PII regex patterns.
   * @returns {Object<string, RegExp>}
   */
  static defaultPIIPatterns() {
    return {
      email: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      phone: /\b(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}\b/g,
      fiscalCode: /\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/gi,
      iban: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/gi,
      creditCard: /\b(?:\d[ -]*?){13,19}\b/g,
      ipAddress: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g
    };
  }

  /**
   * Derives a 256-bit master key.
   * @param {string} secret
   * @returns {Buffer}
   */
  deriveMasterKey(secret) {
    return crypto.createHash('sha256').update(String(secret)).digest();
  }

  /**
   * Registers an event hook.
   * @param {string} event
   * @param {Function} handler
   */
  on(event, handler) {
    if (!this.eventHooks.has(event)) this.eventHooks.set(event, new Set());
    this.eventHooks.get(event).add(handler);
  }

  /**
   * Emits a security event.
   * @param {string} event
   * @param {Object} payload
   */
  emit(event, payload = {}) {
    const handlers = this.eventHooks.get(event);
    if (!handlers) return;

    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (error) {
        this.audit('security.event_hook_error', { event, error: error.message });
      }
    }
  }

  /**
   * Writes an audit event.
   * @param {string} action
   * @param {Object} details
   */
  audit(action, details = {}) {
    const entry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      action,
      details
    };

    this.auditLog.push(entry);
    this.metrics.auditEvents += 1;
    this.emit('audit', entry);
    return entry;
  }

  /**
   * Registers RBAC role permissions.
   * @param {string} role
   * @param {string[]} permissions
   */
  registerRole(role, permissions = []) {
    this.rbacPolicies.set(role, new Set(permissions));
    this.audit('rbac.role_registered', { role, permissions });
  }

  /**
   * Checks RBAC permission.
   * @param {SecurityContext} context
   * @param {string} permission
   * @returns {SecurityDecision}
   */
  authorizeRBAC(context, permission) {
    this.metrics.authorizations += 1;

    for (const role of context.roles || []) {
      const permissions = this.rbacPolicies.get(role);
      if (permissions?.has(permission) || permissions?.has('*')) {
        return { allowed: true, reason: 'RBAC_PERMISSION_GRANTED', details: { role, permission } };
      }
    }

    this.metrics.deniedAuthorizations += 1;
    return { allowed: false, reason: 'RBAC_PERMISSION_DENIED', details: { permission } };
  }

  /**
   * Registers an ABAC policy.
   * @param {string} name
   * @param {Function} evaluator
   */
  registerABACPolicy(name, evaluator) {
    this.abacPolicies.set(name, evaluator);
    this.audit('abac.policy_registered', { name });
  }

  /**
   * Evaluates ABAC policies.
   * @param {SecurityContext} context
   * @param {Object} resource
   * @param {string} action
   * @returns {SecurityDecision}
   */
  authorizeABAC(context, resource, action) {
    this.metrics.authorizations += 1;

    for (const [name, evaluator] of this.abacPolicies.entries()) {
      const allowed = evaluator(context, resource, action);
      if (allowed === false) {
        this.metrics.deniedAuthorizations += 1;
        return { allowed: false, reason: 'ABAC_POLICY_DENIED', details: { policy: name, action } };
      }
    }

    return { allowed: true, reason: 'ABAC_POLICIES_GRANTED', details: { action } };
  }

  /**
   * Full authorization combining RBAC and ABAC.
   * @param {SecurityContext} context
   * @param {Object} resource
   * @param {string} action
   * @param {string} permission
   * @returns {SecurityDecision}
   */
  authorize(context, resource, action, permission) {
    const rbac = this.authorizeRBAC(context, permission || action);
    if (!rbac.allowed) return rbac;

    const abac = this.authorizeABAC(context, resource, action);
    if (!abac.allowed) return abac;

    return { allowed: true, reason: 'AUTHORIZATION_GRANTED', details: { action, permission } };
  }

  /**
   * Creates an API key.
   * @param {Object} metadata
   * @returns {string}
   */
  createAPIKey(metadata = {}) {
    const raw = `${this.options.apiKeyPrefix}_${crypto.randomBytes(32).toString('hex')}`;
    const hash = this.hash(raw);

    this.apiKeys.set(hash, {
      id: crypto.randomUUID(),
      hash,
      metadata,
      revoked: false,
      createdAt: new Date().toISOString(),
      lastUsedAt: null
    });

    this.audit('apikey.created', { metadata });
    return raw;
  }

  /**
   * Validates an API key.
   * @param {string} apiKey
   * @returns {SecurityDecision}
   */
  validateAPIKey(apiKey) {
    this.metrics.apiKeyValidations += 1;
    const hash = this.hash(apiKey);
    const record = this.apiKeys.get(hash);

    if (!record || record.revoked) {
      this.metrics.failedAuthentications += 1;
      return { allowed: false, reason: 'API_KEY_INVALID', details: {} };
    }

    record.lastUsedAt = new Date().toISOString();
    this.metrics.authentications += 1;
    return { allowed: true, reason: 'API_KEY_VALID', details: { id: record.id, metadata: record.metadata } };
  }

  /**
   * Revokes an API key.
   * @param {string} apiKey
   */
  revokeAPIKey(apiKey) {
    const hash = this.hash(apiKey);
    const record = this.apiKeys.get(hash);
    if (record) {
      record.revoked = true;
      this.audit('apikey.revoked', { id: record.id });
    }
  }

  /**
   * Registers OAuth2 client metadata.
   * @param {string} clientId
   * @param {Object} config
   */
  registerOAuthClient(clientId, config = {}) {
    this.oauthClients.set(clientId, {
      clientId,
      clientSecretHash: config.clientSecret ? this.hash(config.clientSecret) : null,
      scopes: new Set(config.scopes || []),
      redirectUris: new Set(config.redirectUris || []),
      createdAt: new Date().toISOString()
    });

    this.audit('oauth.client_registered', { clientId });
  }

  /**
   * Validates OAuth2 scope.
   * @param {string} clientId
   * @param {string|string[]} scopes
   * @returns {SecurityDecision}
   */
  validateOAuthScopes(clientId, scopes = []) {
    this.metrics.oauthValidations += 1;

    const client = this.oauthClients.get(clientId);
    if (!client) return { allowed: false, reason: 'OAUTH_CLIENT_UNKNOWN', details: { clientId } };

    const requiredScopes = Array.isArray(scopes) ? scopes : [scopes];
    const missing = requiredScopes.filter(scope => !client.scopes.has(scope));

    if (missing.length) {
      return { allowed: false, reason: 'OAUTH_SCOPE_DENIED', details: { missing } };
    }

    return { allowed: true, reason: 'OAUTH_SCOPE_GRANTED', details: { clientId, scopes: requiredScopes } };
  }

  /**
   * Signs a JWT.
   * @param {Object} payload
   * @param {string} secretId
   * @returns {string}
   */
  signJWT(payload, secretId = 'default') {
    const secret = this.getJWTSecret(secretId);
    const header = { alg: 'HS256', typ: 'JWT' };
    const now = Math.floor(Date.now() / 1000);

    const body = {
      iss: this.options.issuer,
      aud: this.options.audience,
      iat: now,
      exp: now + this.options.jwtTTL,
      ...payload
    };

    const encodedHeader = this.base64url(JSON.stringify(header));
    const encodedBody = this.base64url(JSON.stringify(body));
    const signature = this.hmac(`${encodedHeader}.${encodedBody}`, secret);

    return `${encodedHeader}.${encodedBody}.${signature}`;
  }

  /**
   * Validates a JWT.
   * @param {string} token
   * @param {string} secretId
   * @returns {SecurityDecision}
   */
  validateJWT(token, secretId = 'default') {
    this.metrics.jwtValidations += 1;

    try {
      const [header, body, signature] = String(token).split('.');
      if (!header || !body || !signature) throw new Error('Malformed JWT');

      const secret = this.getJWTSecret(secretId);
      const expected = this.hmac(`${header}.${body}`, secret);

      if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
        throw new Error('Invalid JWT signature');
      }

      const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
      const now = Math.floor(Date.now() / 1000);

      if (payload.exp && payload.exp < now) throw new Error('JWT expired');
      if (payload.iss !== this.options.issuer) throw new Error('Invalid issuer');
      if (payload.aud !== this.options.audience) throw new Error('Invalid audience');

      this.metrics.authentications += 1;
      return { allowed: true, reason: 'JWT_VALID', details: { payload } };
    } catch (error) {
      this.metrics.failedAuthentications += 1;
      return { allowed: false, reason: 'JWT_INVALID', details: { error: error.message } };
    }
  }

  /**
   * Gets or creates a JWT secret.
   * @param {string} secretId
   * @returns {string}
   */
  getJWTSecret(secretId) {
    if (!this.jwtSecrets.has(secretId)) {
      this.jwtSecrets.set(secretId, crypto.randomBytes(32).toString('hex'));
    }
    return this.jwtSecrets.get(secretId);
  }

  /**
   * Stores a secret in the encrypted credential vault.
   * @param {string} key
   * @param {any} value
   * @param {Object} metadata
   */
  storeSecret(key, value, metadata = {}) {
    const encrypted = this.encrypt(JSON.stringify(value));
    this.secretVault.set(key, {
      encrypted,
      metadata,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    this.metrics.secretsStored += 1;
    this.audit('vault.secret_stored', { key, metadata });
  }

  /**
   * Retrieves a secret from the encrypted credential vault.
   * @param {string} key
   * @returns {any}
   */
  retrieveSecret(key) {
    const record = this.secretVault.get(key);
    if (!record) return null;

    this.metrics.secretsRetrieved += 1;
    this.audit('vault.secret_retrieved', { key });

    return JSON.parse(this.decrypt(record.encrypted));
  }

  /**
   * Deletes a secret.
   * @param {string} key
   */
  deleteSecret(key) {
    this.secretVault.delete(key);
    this.audit('vault.secret_deleted', { key });
  }

  /**
   * Encrypts data using AES-256-GCM.
   * @param {string|Buffer} data
   * @returns {Object}
   */
  encrypt(data) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(this.options.encryptionAlgorithm, this.masterKey, iv);

    const encrypted = Buffer.concat([cipher.update(String(data), 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    this.metrics.encryptions += 1;

    return {
      algorithm: this.options.encryptionAlgorithm,
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
      data: encrypted.toString('base64')
    };
  }

  /**
   * Decrypts AES-256-GCM payload.
   * @param {Object} payload
   * @returns {string}
   */
  decrypt(payload) {
    const decipher = crypto.createDecipheriv(
      payload.algorithm || this.options.encryptionAlgorithm,
      this.masterKey,
      Buffer.from(payload.iv, 'base64')
    );

    decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(payload.data, 'base64')),
      decipher.final()
    ]);

    this.metrics.decryptions += 1;
    return decrypted.toString('utf8');
  }

  /**
   * Encrypts with RSA public key.
   * @param {string|Buffer} data
   * @param {string|Buffer} publicKey
   * @returns {string}
   */
  encryptRSA(data, publicKey) {
    return crypto.publicEncrypt(publicKey, Buffer.from(String(data))).toString('base64');
  }

  /**
   * Decrypts with RSA private key.
   * @param {string} encrypted
   * @param {string|Buffer} privateKey
   * @returns {string}
   */
  decryptRSA(encrypted, privateKey) {
    return crypto.privateDecrypt(privateKey, Buffer.from(encrypted, 'base64')).toString('utf8');
  }

  /**
   * Hashes a value.
   * @param {string} value
   * @returns {string}
   */
  hash(value) {
    this.metrics.hashes += 1;
    return crypto.createHash(this.options.hashAlgorithm).update(String(value)).digest('hex');
  }

  /**
   * Creates HMAC.
   * @param {string} value
   * @param {string} secret
   * @returns {string}
   */
  hmac(value, secret) {
    return crypto.createHmac('sha256', secret).update(String(value)).digest('base64url');
  }

  /**
   * Signs data with private key.
   * @param {string|Buffer} data
   * @param {string|Buffer} privateKey
   * @returns {string}
   */
  sign(data, privateKey) {
    const signer = crypto.createSign(this.options.signatureAlgorithm);
    signer.update(data);
    signer.end();

    this.metrics.signatures += 1;
    return signer.sign(privateKey, 'base64');
  }

  /**
   * Verifies digital signature.
   * @param {string|Buffer} data
   * @param {string} signature
   * @param {string|Buffer} publicKey
   * @returns {boolean}
   */
  verifySignature(data, signature, publicKey) {
    const verifier = crypto.createVerify(this.options.signatureAlgorithm);
    verifier.update(data);
    verifier.end();

    this.metrics.verifications += 1;
    return verifier.verify(publicKey, signature, 'base64');
  }

  /**
   * Registers certificate metadata.
   * @param {string} id
   * @param {Object} certificate
   */
  registerCertificate(id, certificate) {
    this.certificates.set(id, {
      id,
      certificate,
      registeredAt: new Date().toISOString()
    });

    this.audit('certificate.registered', { id });
  }

  /**
   * Gets TLS configuration.
   * @param {Object} overrides
   * @returns {Object}
   */
  getTLSConfiguration(overrides = {}) {
    return {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
      requestCert: true,
      honorCipherOrder: true,
      ...overrides
    };
  }

  /**
   * Registers a secure connector policy.
   * @param {string} connectorType
   * @param {Object} policy
   */
  registerConnectorPolicy(connectorType, policy) {
    this.connectorPolicies.set(connectorType, policy);
    this.audit('connector.policy_registered', { connectorType });
  }

  /**
   * Validates connector security.
   * @param {string} connectorType
   * @param {Object} connectorConfig
   * @returns {SecurityDecision}
   */
  validateConnectorSecurity(connectorType, connectorConfig = {}) {
    const policy = this.connectorPolicies.get(connectorType);
    if (!policy) {
      return this.options.strictMode
        ? { allowed: false, reason: 'CONNECTOR_POLICY_MISSING', details: { connectorType } }
        : { allowed: true, reason: 'CONNECTOR_POLICY_NOT_REQUIRED', details: { connectorType } };
    }

    const violations = [];

    if (policy.requireTLS && !connectorConfig.tls) violations.push('TLS_REQUIRED');
    if (policy.requireAuthentication && !connectorConfig.authentication) violations.push('AUTHENTICATION_REQUIRED');
    if (policy.allowedHosts && !policy.allowedHosts.includes(connectorConfig.host)) violations.push('HOST_NOT_ALLOWED');
    if (policy.disallowPlainSecrets && this.containsPlainSecrets(connectorConfig)) violations.push('PLAIN_SECRET_DETECTED');

    return violations.length
      ? { allowed: false, reason: 'CONNECTOR_SECURITY_VIOLATION', details: { violations } }
      : { allowed: true, reason: 'CONNECTOR_SECURITY_VALID', details: { connectorType } };
  }

  /**
   * Registers a secure pipeline policy.
   * @param {string} pipelineType
   * @param {Object} policy
   */
  registerPipelinePolicy(pipelineType, policy) {
    this.pipelinePolicies.set(pipelineType, policy);
    this.audit('pipeline.policy_registered', { pipelineType });
  }

  /**
   * Validates pipeline security.
   * @param {string} pipelineType
   * @param {Object} pipelineConfig
   * @returns {SecurityDecision}
   */
  validatePipelineSecurity(pipelineType, pipelineConfig = {}) {
    const policy = this.pipelinePolicies.get(pipelineType);
    if (!policy) {
      return this.options.strictMode
        ? { allowed: false, reason: 'PIPELINE_POLICY_MISSING', details: { pipelineType } }
        : { allowed: true, reason: 'PIPELINE_POLICY_NOT_REQUIRED', details: { pipelineType } };
    }

    const violations = [];

    if (policy.requireEncryption && !pipelineConfig.encryption) violations.push('ENCRYPTION_REQUIRED');
    if (policy.requireAudit && !pipelineConfig.audit) violations.push('AUDIT_REQUIRED');
    if (policy.requireMasking && !pipelineConfig.masking) violations.push('MASKING_REQUIRED');

    return violations.length
      ? { allowed: false, reason: 'PIPELINE_SECURITY_VIOLATION', details: { violations } }
      : { allowed: true, reason: 'PIPELINE_SECURITY_VALID', details: { pipelineType } };
  }

  /**
   * Detects plain secrets in config.
   * @param {Object} config
   * @returns {boolean}
   */
  containsPlainSecrets(config) {
    const serialized = JSON.stringify(config || {});
    return /(password|secret|token|apikey|api_key)\s*["':=]/i.test(serialized);
  }

  /**
   * Masks sensitive values.
   * @param {any} input
   * @returns {any}
   */
  maskData(input) {
    this.metrics.maskingOperations += 1;

    if (typeof input === 'string') {
      let output = input;
      for (const pattern of Object.values(this.options.piiPatterns)) {
        output = output.replace(pattern, value => this.maskValue(value));
      }
      return output;
    }

    if (Array.isArray(input)) return input.map(item => this.maskData(item));

    if (input && typeof input === 'object') {
      return Object.fromEntries(
        Object.entries(input).map(([key, value]) => [
          key,
          this.isSensitiveField(key) ? this.maskValue(String(value)) : this.maskData(value)
        ])
      );
    }

    return input;
  }

  /**
   * Redacts sensitive data.
   * @param {any} input
   * @returns {any}
   */
  redactData(input) {
    this.metrics.redactionOperations += 1;

    if (typeof input === 'string') {
      let output = input;
      for (const pattern of Object.values(this.options.piiPatterns)) {
        output = output.replace(pattern, '[REDACTED]');
      }
      return output;
    }

    if (Array.isArray(input)) return input.map(item => this.redactData(item));

    if (input && typeof input === 'object') {
      return Object.fromEntries(
        Object.entries(input).map(([key, value]) => [
          key,
          this.isSensitiveField(key) ? '[REDACTED]' : this.redactData(value)
        ])
      );
    }

    return input;
  }

  /**
   * Checks if field name is sensitive.
   * @param {string} key
   * @returns {boolean}
   */
  isSensitiveField(key) {
    return /(password|secret|token|apikey|api_key|authorization|credential|iban|email|phone|fiscal|tax)/i.test(key);
  }

  /**
   * Masks a single value.
   * @param {string} value
   * @returns {string}
   */
  maskValue(value) {
    if (!value || value.length <= 4) return '****';
    return `${value.slice(0, 2)}${'*'.repeat(Math.max(4, value.length - 4))}${value.slice(-2)}`;
  }

  /**
   * Registers a security rule.
   * @param {string} name
   * @param {Function} evaluator
   */
  registerSecurityRule(name, evaluator) {
    this.securityRules.set(name, evaluator);
    this.audit('security.rule_registered', { name });
  }

  /**
   * Registers a security policy.
   * @param {string} name
   * @param {Object} policy
   */
  registerSecurityPolicy(name, policy) {
    this.securityPolicies.set(name, policy);
    this.audit('security.policy_registered', { name });
  }

  /**
   * Evaluates security rules.
   * @param {Object} payload
   * @returns {SecurityDecision}
   */
  evaluateSecurityRules(payload) {
    const violations = [];

    for (const [name, evaluator] of this.securityRules.entries()) {
      const result = evaluator(payload);
      if (result === false) violations.push(name);
    }

    return violations.length
      ? { allowed: false, reason: 'SECURITY_RULE_VIOLATION', details: { violations } }
      : { allowed: true, reason: 'SECURITY_RULES_VALID', details: {} };
  }

  /**
   * Detects basic threats.
   * @param {Object|string} payload
   * @returns {Object}
   */
  detectThreats(payload) {
    const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
    const threats = [];

    const signatures = {
      sqlInjection: /(\bUNION\b|\bSELECT\b|\bDROP\b|\bINSERT\b|\bDELETE\b).*(\bFROM\b|\bTABLE\b|\bWHERE\b)/i,
      xss: /<script\b[^>]*>|javascript:|onerror=|onload=/i,
      pathTraversal: /\.\.[\\/]/,
      commandInjection: /(;|\|\||&&)\s*(rm|cat|curl|wget|nc|bash|sh)\b/i,
      secretLeak: /(private_key|client_secret|access_token|refresh_token|password)/i
    };

    for (const [name, pattern] of Object.entries(signatures)) {
      if (pattern.test(serialized)) threats.push(name);
    }

    if (threats.length) {
      this.metrics.threatsDetected += threats.length;
      const event = this.audit('threat.detected', { threats });
      this.emit('threat', event);

      for (const hook of this.intrusionHooks) {
        try {
          hook({ threats, payload });
        } catch (error) {
          this.audit('intrusion.hook_error', { error: error.message });
        }
      }
    }

    return { threats, detected: threats.length > 0 };
  }

  /**
   * Registers intrusion detection hook.
   * @param {Function} hook
   */
  registerIntrusionDetectionHook(hook) {
    this.intrusionHooks.add(hook);
    this.audit('intrusion.hook_registered', {});
  }

  /**
   * Performs compliance validation.
   * @param {Object} payload
   * @param {Object} requirements
   * @returns {Object}
   */
  validateCompliance(payload = {}, requirements = {}) {
    this.metrics.complianceChecks += 1;

    const violations = [];

    if (requirements.requireEncryption && !payload.encrypted) violations.push('ENCRYPTION_REQUIRED');
    if (requirements.requireAuditTrail && !payload.auditTrail) violations.push('AUDIT_TRAIL_REQUIRED');
    if (requirements.requireRetentionPolicy && !payload.retentionPolicy) violations.push('RETENTION_POLICY_REQUIRED');
    if (requirements.requireConsent && !payload.consent) violations.push('CONSENT_REQUIRED');
    if (requirements.requireDataMinimization && payload.excessiveData === true) violations.push('DATA_MINIMIZATION_REQUIRED');

    return {
      compliant: violations.length === 0,
      violations,
      checkedAt: new Date().toISOString()
    };
  }

  /**
   * Performs GDPR-oriented validation.
   * @param {Object} payload
   * @returns {Object}
   */
  validateGDPR(payload = {}) {
    this.metrics.gdprChecks += 1;

    if (!this.options.gdprEnabled) {
      return { compliant: true, skipped: true, reason: 'GDPR_DISABLED' };
    }

    const violations = [];

    if (payload.containsPII && !payload.legalBasis) violations.push('LEGAL_BASIS_REQUIRED');
    if (payload.containsPII && !payload.purpose) violations.push('PURPOSE_REQUIRED');
    if (payload.containsPII && !payload.retentionPolicy) violations.push('RETENTION_POLICY_REQUIRED');
    if (payload.crossBorderTransfer && !payload.transferSafeguards) violations.push('TRANSFER_SAFEGUARDS_REQUIRED');
    if (payload.subjectRequest && !payload.subjectRequestWorkflow) violations.push('DATA_SUBJECT_RIGHTS_WORKFLOW_REQUIRED');

    return {
      compliant: violations.length === 0,
      violations,
      checkedAt: new Date().toISOString()
    };
  }

  /**
   * Authenticates using supported strategies.
   * @param {Object} request
   * @returns {SecurityDecision}
   */
  authenticate(request = {}) {
    if (request.apiKey) return this.validateAPIKey(request.apiKey);
    if (request.jwt) return this.validateJWT(request.jwt, request.secretId);
    if (request.oauthClientId && request.scopes) {
      return this.validateOAuthScopes(request.oauthClientId, request.scopes);
    }

    this.metrics.failedAuthentications += 1;
    return { allowed: false, reason: 'AUTHENTICATION_METHOD_MISSING', details: {} };
  }

  /**
   * Secures connector request.
   * @param {string} connectorType
   * @param {Object} connectorConfig
   * @param {Object} request
   * @returns {Object}
   */
  secureConnectorRequest(connectorType, connectorConfig, request = {}) {
    const connectorDecision = this.validateConnectorSecurity(connectorType, connectorConfig);
    if (!connectorDecision.allowed) return { allowed: false, decision: connectorDecision };

    const authDecision = this.authenticate(request);
    if (!authDecision.allowed) return { allowed: false, decision: authDecision };

    const threat = this.detectThreats(request.payload || request);
    if (threat.detected) {
      return { allowed: false, decision: { allowed: false, reason: 'THREAT_DETECTED', details: threat } };
    }

    return {
      allowed: true,
      decision: { allowed: true, reason: 'CONNECTOR_REQUEST_SECURED', details: {} },
      sanitizedPayload: this.maskData(request.payload || {})
    };
  }

  /**
   * Secures pipeline execution.
   * @param {string} pipelineType
   * @param {Object} pipelineConfig
   * @param {Object} payload
   * @returns {Object}
   */
  securePipelineExecution(pipelineType, pipelineConfig, payload = {}) {
    const pipelineDecision = this.validatePipelineSecurity(pipelineType, pipelineConfig);
    if (!pipelineDecision.allowed) return { allowed: false, decision: pipelineDecision };

    const ruleDecision = this.evaluateSecurityRules(payload);
    if (!ruleDecision.allowed) return { allowed: false, decision: ruleDecision };

    const threat = this.detectThreats(payload);
    if (threat.detected) {
      return { allowed: false, decision: { allowed: false, reason: 'THREAT_DETECTED', details: threat } };
    }

    return {
      allowed: true,
      decision: { allowed: true, reason: 'PIPELINE_EXECUTION_SECURED', details: {} },
      protectedPayload: pipelineConfig.masking ? this.maskData(payload) : payload
    };
  }

  /**
   * Encodes base64url.
   * @param {string} value
   * @returns {string}
   */
  base64url(value) {
    return Buffer.from(value).toString('base64url');
  }

  /**
   * Returns security metrics.
   * @returns {Object}
   */
  getMetrics() {
    return {
      ...this.metrics,
      apiKeys: this.apiKeys.size,
      oauthClients: this.oauthClients.size,
      secrets: this.secretVault.size,
      certificates: this.certificates.size,
      rbacRoles: this.rbacPolicies.size,
      abacPolicies: this.abacPolicies.size,
      securityRules: this.securityRules.size,
      securityPolicies: this.securityPolicies.size
    };
  }

  /**
   * Returns audit log.
   * @param {Object} filter
   * @returns {Object[]}
   */
  getAuditLog(filter = {}) {
    return this.auditLog.filter(entry => {
      if (filter.action && entry.action !== filter.action) return false;
      if (filter.from && new Date(entry.timestamp) < new Date(filter.from)) return false;
      if (filter.to && new Date(entry.timestamp) > new Date(filter.to)) return false;
      return true;
    });
  }

  /**
   * Clears audit log.
   */
  clearAuditLog() {
    this.auditLog = [];
    this.audit('audit.cleared', {});
  }

  /**
   * Exports complete security state without raw secrets.
   * @returns {Object}
   */
  exportState() {
    return {
      options: {
        issuer: this.options.issuer,
        audience: this.options.audience,
        jwtTTL: this.options.jwtTTL,
        encryptionAlgorithm: this.options.encryptionAlgorithm,
        hashAlgorithm: this.options.hashAlgorithm,
        gdprEnabled: this.options.gdprEnabled,
        strictMode: this.options.strictMode
      },
      metrics: this.getMetrics(),
      rbacPolicies: Array.from(this.rbacPolicies.entries()).map(([role, permissions]) => ({
        role,
        permissions: Array.from(permissions)
      })),
      oauthClients: Array.from(this.oauthClients.keys()),
      certificates: Array.from(this.certificates.keys()),
      connectorPolicies: Array.from(this.connectorPolicies.keys()),
      pipelinePolicies: Array.from(this.pipelinePolicies.keys()),
      securityPolicies: Array.from(this.securityPolicies.keys()),
      auditLog: this.auditLog
    };
  }
}

module.exports = {
  EnterpriseIntegrationSecurity
};