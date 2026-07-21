/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine - EnterpriseRuntimeSecurity.js
 */

const SECURITY_VERSION = '2.0.0';

const RuntimeSecurityLevels = Object.freeze({
  PUBLIC: 'public',
  INTERNAL: 'internal',
  CONFIDENTIAL: 'confidential',
  RESTRICTED: 'restricted',
  CRITICAL: 'critical'
});

const RuntimeSecurityDecision = Object.freeze({
  ALLOW: 'allow',
  DENY: 'deny',
  ABSTAIN: 'abstain'
});

const RuntimeSecurityEvent = Object.freeze({
  SECURITY_INITIALIZED: 'runtime.security.initialized',
  SECURITY_STARTED: 'runtime.security.started',
  SECURITY_STOPPED: 'runtime.security.stopped',
  AUTHENTICATION_SUCCEEDED: 'runtime.security.authentication.succeeded',
  AUTHENTICATION_FAILED: 'runtime.security.authentication.failed',
  AUTHORIZATION_ALLOWED: 'runtime.security.authorization.allowed',
  AUTHORIZATION_DENIED: 'runtime.security.authorization.denied',
  POLICY_REGISTERED: 'runtime.security.policy.registered',
  POLICY_REMOVED: 'runtime.security.policy.removed',
  THREAT_DETECTED: 'runtime.security.threat.detected',
  TAMPER_DETECTED: 'runtime.security.tamper.detected',
  INTEGRITY_VALIDATED: 'runtime.security.integrity.validated',
  SESSION_CREATED: 'runtime.security.session.created',
  SESSION_DESTROYED: 'runtime.security.session.destroyed',
  TOKEN_ISSUED: 'runtime.security.token.issued',
  TOKEN_REVOKED: 'runtime.security.token.revoked',
  AUDIT_RECORDED: 'runtime.security.audit.recorded'
});

class EnterpriseRuntimeSecurityError extends Error {
  constructor(message, code = 'RUNTIME_SECURITY_ERROR', details = {}) {
    super(message);
    this.name = 'EnterpriseRuntimeSecurityError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

class RuntimeIdentity {
  constructor({
    id,
    type = 'user',
    name = '',
    roles = [],
    permissions = [],
    attributes = {},
    authenticated = false,
    issuedAt = Date.now(),
    expiresAt = null
  } = {}) {
    this.id = id || `anonymous:${cryptoSafeRandomId()}`;
    this.type = type;
    this.name = name;
    this.roles = new Set(roles);
    this.permissions = new Set(permissions);
    this.attributes = Object.freeze({ ...attributes });
    this.authenticated = Boolean(authenticated);
    this.issuedAt = issuedAt;
    this.expiresAt = expiresAt;
    Object.freeze(this);
  }

  hasRole(role) {
    return this.roles.has(role);
  }

  hasPermission(permission) {
    return this.permissions.has(permission);
  }

  isExpired(now = Date.now()) {
    return this.expiresAt !== null && now >= this.expiresAt;
  }

  toJSON() {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      roles: [...this.roles],
      permissions: [...this.permissions],
      attributes: this.attributes,
      authenticated: this.authenticated,
      issuedAt: this.issuedAt,
      expiresAt: this.expiresAt
    };
  }
}

class RuntimeSecurityContext {
  constructor({
    identity = new RuntimeIdentity(),
    sessionId = null,
    scopeId = null,
    containerId = null,
    correlationId = null,
    metadata = {},
    createdAt = Date.now()
  } = {}) {
    this.identity = identity instanceof RuntimeIdentity ? identity : new RuntimeIdentity(identity);
    this.sessionId = sessionId;
    this.scopeId = scopeId;
    this.containerId = containerId;
    this.correlationId = correlationId || cryptoSafeRandomId();
    this.metadata = Object.freeze({ ...metadata });
    this.createdAt = createdAt;
    Object.freeze(this);
  }

  derive(overrides = {}) {
    return new RuntimeSecurityContext({
      identity: overrides.identity || this.identity,
      sessionId: overrides.sessionId ?? this.sessionId,
      scopeId: overrides.scopeId ?? this.scopeId,
      containerId: overrides.containerId ?? this.containerId,
      correlationId: overrides.correlationId ?? this.correlationId,
      metadata: { ...this.metadata, ...(overrides.metadata || {}) },
      createdAt: Date.now()
    });
  }

  toJSON() {
    return {
      identity: this.identity.toJSON(),
      sessionId: this.sessionId,
      scopeId: this.scopeId,
      containerId: this.containerId,
      correlationId: this.correlationId,
      metadata: this.metadata,
      createdAt: this.createdAt
    };
  }
}

class EnterpriseRuntimeSecurity {
  constructor(options = {}) {
    this.version = SECURITY_VERSION;
    this.options = Object.freeze({
      defaultDeny: true,
      sessionTtlMs: 30 * 60 * 1000,
      tokenTtlMs: 15 * 60 * 1000,
      enableAudit: true,
      enableMetrics: true,
      enableDiagnostics: true,
      enableIntegrity: true,
      enableThreatDetection: true,
      enableSecureResolution: true,
      ...options
    });

    this.runtime = null;
    this.container = null;
    this.scope = null;
    this.lifecycle = null;
    this.scheduler = null;
    this.monitor = null;
    this.events = null;
    this.metrics = null;
    this.diagnostics = null;
    this.persistence = null;
    this.logger = null;
    this.audit = null;
    this.serviceDiscovery = null;

    this.started = false;
    this.destroyed = false;

    this.roles = new Map();
    this.permissions = new Map();
    this.policies = new Map();
    this.sessions = new Map();
    this.tokens = new Map();
    this.signatures = new Map();
    this.threatHooks = new Set();
    this.integrityHooks = new Set();

    this._lock = Promise.resolve();
    this._shutdownHandlers = new Set();

    this.anonymousContext = new RuntimeSecurityContext({
      identity: new RuntimeIdentity({
        id: 'anonymous',
        type: 'anonymous',
        name: 'Anonymous',
        roles: ['anonymous'],
        authenticated: false
      })
    });

    this.registerRole('anonymous', []);
    this.registerRole('runtime:user', ['runtime:read']);
    this.registerRole('runtime:admin', ['runtime:*', 'security:*']);
  }

  async initialize(integrations = {}) {
    this._assertAlive();

    this.runtime = integrations.runtime || this.runtime;
    this.container = integrations.container || this.container;
    this.scope = integrations.scope || this.scope;
    this.lifecycle = integrations.lifecycle || this.lifecycle;
    this.scheduler = integrations.scheduler || this.scheduler;
    this.monitor = integrations.monitor || this.monitor;
    this.events = integrations.events || this.events;
    this.metrics = integrations.metrics || this.metrics;
    this.diagnostics = integrations.diagnostics || this.diagnostics;
    this.persistence = integrations.persistence || this.persistence;
    this.logger = integrations.logger || console;
    this.audit = integrations.audit || null;
    this.serviceDiscovery = integrations.serviceDiscovery || null;

    this._registerLifecycleHooks();
    this._registerDefaultPolicies();

    await this._emit(RuntimeSecurityEvent.SECURITY_INITIALIZED, {
      version: this.version
    });

    return this;
  }

  async start() {
    return this._atomic(async () => {
      this._assertAlive();
      if (this.started) return this;

      this.started = true;

      if (this.scheduler?.schedulePeriodic) {
        const handler = this.scheduler.schedulePeriodic(
          'runtime-security-session-sweeper',
          () => this.sweepExpiredSessions(),
          60_000
        );
        this._shutdownHandlers.add(handler);
      }

      await this._emit(RuntimeSecurityEvent.SECURITY_STARTED, {});
      this._metric('runtime.security.started', 1);

      return this;
    });
  }

  async stop() {
    return this._atomic(async () => {
      if (!this.started) return this;

      for (const handler of this._shutdownHandlers) {
        try {
          if (typeof handler === 'function') handler();
          else if (handler?.cancel) handler.cancel();
          else if (handler?.dispose) handler.dispose();
        } catch (error) {
          this._log('warn', 'Security shutdown handler failed', { error });
        }
      }

      this._shutdownHandlers.clear();
      this.started = false;

      await this._emit(RuntimeSecurityEvent.SECURITY_STOPPED, {});
      this._metric('runtime.security.stopped', 1);

      return this;
    });
  }

  async dispose() {
    await this.stop();
    this.destroyed = true;
    this.sessions.clear();
    this.tokens.clear();
    this.policies.clear();
    this.threatHooks.clear();
    this.integrityHooks.clear();
  }

  registerRole(role, permissions = []) {
    this._assertString(role, 'role');
    this.roles.set(role, new Set(permissions));
    return this;
  }

  registerPermission(permission, metadata = {}) {
    this._assertString(permission, 'permission');
    this.permissions.set(permission, Object.freeze({ ...metadata }));
    return this;
  }

  registerPolicy(name, evaluator, metadata = {}) {
    this._assertString(name, 'policy name');
    if (typeof evaluator !== 'function') {
      throw new EnterpriseRuntimeSecurityError(
        'Policy evaluator must be a function',
        'INVALID_POLICY'
      );
    }

    this.policies.set(name, Object.freeze({
      name,
      evaluator,
      metadata: Object.freeze({ ...metadata }),
      registeredAt: Date.now()
    }));

    this._emit(RuntimeSecurityEvent.POLICY_REGISTERED, { name, metadata });
    return this;
  }

  removePolicy(name) {
    const removed = this.policies.delete(name);
    if (removed) {
      this._emit(RuntimeSecurityEvent.POLICY_REMOVED, { name });
    }
    return removed;
  }

  async authenticate(credentials = {}, provider = null) {
    this._assertAlive();

    try {
      const identity = provider
        ? await provider(credentials)
        : await this._defaultAuthenticate(credentials);

      const runtimeIdentity = identity instanceof RuntimeIdentity
        ? identity
        : new RuntimeIdentity(identity);

      if (!runtimeIdentity.authenticated || runtimeIdentity.isExpired()) {
        throw new EnterpriseRuntimeSecurityError(
          'Authentication failed',
          'AUTHENTICATION_FAILED'
        );
      }

      await this._emit(RuntimeSecurityEvent.AUTHENTICATION_SUCCEEDED, {
        identityId: runtimeIdentity.id,
        type: runtimeIdentity.type
      });

      this._audit('authentication.succeeded', { identityId: runtimeIdentity.id });
      this._metric('runtime.security.authentication.succeeded', 1);

      return runtimeIdentity;
    } catch (error) {
      await this._emit(RuntimeSecurityEvent.AUTHENTICATION_FAILED, {
        reason: error.message
      });

      this._audit('authentication.failed', { reason: error.message });
      this._metric('runtime.security.authentication.failed', 1);

      throw error;
    }
  }

  async authorize(context, action, resource = {}, options = {}) {
    this._assertAlive();
    this._assertString(action, 'action');

    const securityContext = this.normalizeContext(context);

    if (securityContext.identity.isExpired()) {
      return this._deny(securityContext, action, resource, 'identity_expired');
    }

    if (this._hasPermission(securityContext.identity, action)) {
      return this._allow(securityContext, action, resource, 'permission_match');
    }

    for (const policy of this.policies.values()) {
      const result = await policy.evaluator({
        context: securityContext,
        identity: securityContext.identity,
        action,
        resource,
        options,
        security: this
      });

      if (result === true || result === RuntimeSecurityDecision.ALLOW) {
        return this._allow(securityContext, action, resource, `policy:${policy.name}`);
      }

      if (result === false || result === RuntimeSecurityDecision.DENY) {
        return this._deny(securityContext, action, resource, `policy:${policy.name}`);
      }
    }

    return this.options.defaultDeny
      ? this._deny(securityContext, action, resource, 'default_deny')
      : this._allow(securityContext, action, resource, 'default_allow');
  }

  async assertAuthorized(context, action, resource = {}, options = {}) {
    const result = await this.authorize(context, action, resource, options);

    if (!result.allowed) {
      throw new EnterpriseRuntimeSecurityError(
        `Authorization denied for action "${action}"`,
        'AUTHORIZATION_DENIED',
        result
      );
    }

    return result;
  }

  async secureResolve(context, serviceName, resolver, metadata = {}) {
    await this.assertAuthorized(context, `service:resolve:${serviceName}`, {
      type: 'service',
      name: serviceName,
      metadata
    });

    if (typeof resolver !== 'function') {
      throw new EnterpriseRuntimeSecurityError(
        'Secure resolver must be a function',
        'INVALID_SECURE_RESOLVER'
      );
    }

    return resolver();
  }

  secureContainer(container, context) {
    const security = this;

    return new Proxy(container, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver);

        if (['resolve', 'get', 'make'].includes(String(property))) {
          return async function secureContainerResolution(serviceName, ...args) {
            await security.assertAuthorized(context, `service:resolve:${String(serviceName)}`, {
              type: 'container-service',
              name: String(serviceName)
            });

            return value.call(target, serviceName, ...args);
          };
        }

        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  }

  secureEventBus(eventBus, context) {
    const security = this;

    return new Proxy(eventBus, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver);

        if (['publish', 'emit', 'dispatch'].includes(String(property))) {
          return async function securePublish(eventName, payload, ...args) {
            await security.assertAuthorized(context, `event:publish:${String(eventName)}`, {
              type: 'event',
              name: String(eventName),
              payload
            });

            return value.call(target, eventName, payload, ...args);
          };
        }

        if (['subscribe', 'on'].includes(String(property))) {
          return async function secureSubscribe(eventName, handler, ...args) {
            await security.assertAuthorized(context, `event:subscribe:${String(eventName)}`, {
              type: 'event',
              name: String(eventName)
            });

            return value.call(target, eventName, handler, ...args);
          };
        }

        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  }

  secureScheduler(scheduler, context) {
    const security = this;

    return new Proxy(scheduler, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver);

        if (String(property).startsWith('schedule')) {
          return async function secureSchedule(...args) {
            await security.assertAuthorized(context, `scheduler:${String(property)}`, {
              type: 'scheduler-task',
              args: sanitizeArgs(args)
            });

            return value.call(target, ...args);
          };
        }

        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  }

  createSession(identity, metadata = {}) {
    const runtimeIdentity = identity instanceof RuntimeIdentity
      ? identity
      : new RuntimeIdentity(identity);

    const sessionId = cryptoSafeRandomId();
    const now = Date.now();

    const session = Object.freeze({
      id: sessionId,
      identity: runtimeIdentity,
      metadata: Object.freeze({ ...metadata }),
      createdAt: now,
      updatedAt: now,
      expiresAt: now + this.options.sessionTtlMs
    });

    this.sessions.set(sessionId, session);

    this._emit(RuntimeSecurityEvent.SESSION_CREATED, {
      sessionId,
      identityId: runtimeIdentity.id
    });

    this._audit('session.created', { sessionId, identityId: runtimeIdentity.id });

    return session;
  }

  getSession(sessionId) {
    const session = this.sessions.get(sessionId);

    if (!session) return null;

    if (session.expiresAt <= Date.now()) {
      this.destroySession(sessionId);
      return null;
    }

    return session;
  }

  destroySession(sessionId) {
    const session = this.sessions.get(sessionId);
    const removed = this.sessions.delete(sessionId);

    if (removed) {
      this._emit(RuntimeSecurityEvent.SESSION_DESTROYED, {
        sessionId,
        identityId: session?.identity?.id
      });

      this._audit('session.destroyed', { sessionId });
    }

    return removed;
  }

  sweepExpiredSessions(now = Date.now()) {
    let removed = 0;

    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.expiresAt <= now) {
        this.sessions.delete(sessionId);
        removed += 1;
      }
    }

    if (removed > 0) {
      this._metric('runtime.security.sessions.expired', removed);
    }

    return removed;
  }

  issueToken(identity, claims = {}, ttlMs = this.options.tokenTtlMs) {
    const runtimeIdentity = identity instanceof RuntimeIdentity
      ? identity
      : new RuntimeIdentity(identity);

    const tokenId = cryptoSafeRandomId();
    const now = Date.now();

    const token = Object.freeze({
      id: tokenId,
      subject: runtimeIdentity.id,
      claims: Object.freeze({ ...claims }),
      issuedAt: now,
      expiresAt: now + ttlMs,
      revoked: false
    });

    this.tokens.set(tokenId, token);

    this._emit(RuntimeSecurityEvent.TOKEN_ISSUED, {
      tokenId,
      subject: runtimeIdentity.id
    });

    return token;
  }

  validateToken(tokenId) {
    const token = this.tokens.get(tokenId);

    if (!token || token.revoked || token.expiresAt <= Date.now()) {
      return null;
    }

    return token;
  }

  revokeToken(tokenId) {
    const token = this.tokens.get(tokenId);
    if (!token) return false;

    this.tokens.set(tokenId, Object.freeze({ ...token, revoked: true }));

    this._emit(RuntimeSecurityEvent.TOKEN_REVOKED, {
      tokenId,
      subject: token.subject
    });

    return true;
  }

  registerSignature(resourceId, signature) {
    this._assertString(resourceId, 'resourceId');
    this._assertString(signature, 'signature');

    this.signatures.set(resourceId, signature);
    return this;
  }

  verifySignature(resourceId, value) {
    const expected = this.signatures.get(resourceId);
    if (!expected) return false;

    const actual = stableHash(value);
    return timingSafeEqual(String(expected), String(actual));
  }

  async validateIntegrity(resourceId, value) {
    if (!this.options.enableIntegrity) {
      return { valid: true, skipped: true };
    }

    const valid = this.verifySignature(resourceId, value);

    for (const hook of this.integrityHooks) {
      await hook({ resourceId, value, valid, security: this });
    }

    if (!valid) {
      await this._emit(RuntimeSecurityEvent.TAMPER_DETECTED, {
        resourceId
      });

      this._audit('integrity.tamper_detected', { resourceId });
      this._metric('runtime.security.tamper.detected', 1);

      return { valid: false, reason: 'signature_mismatch' };
    }

    await this._emit(RuntimeSecurityEvent.INTEGRITY_VALIDATED, {
      resourceId
    });

    return { valid: true };
  }

  addThreatHook(hook) {
    if (typeof hook !== 'function') {
      throw new EnterpriseRuntimeSecurityError('Threat hook must be a function', 'INVALID_THREAT_HOOK');
    }

    this.threatHooks.add(hook);
    return () => this.threatHooks.delete(hook);
  }

  addIntegrityHook(hook) {
    if (typeof hook !== 'function') {
      throw new EnterpriseRuntimeSecurityError('Integrity hook must be a function', 'INVALID_INTEGRITY_HOOK');
    }

    this.integrityHooks.add(hook);
    return () => this.integrityHooks.delete(hook);
  }

  async detectThreat(signal = {}) {
    if (!this.options.enableThreatDetection) {
      return { detected: false, skipped: true };
    }

    const findings = [];

    for (const hook of this.threatHooks) {
      const result = await hook({ signal, security: this });
      if (result) findings.push(result);
    }

    const detected = findings.length > 0;

    if (detected) {
      await this._emit(RuntimeSecurityEvent.THREAT_DETECTED, {
        signal: sanitizeSignal(signal),
        findings
      });

      this._audit('threat.detected', {
        signal: sanitizeSignal(signal),
        findings
      });

      this._metric('runtime.security.threat.detected', 1);
    }

    return { detected, findings };
  }

  normalizeContext(context) {
    if (!context) return this.anonymousContext;

    if (context instanceof RuntimeSecurityContext) return context;

    return new RuntimeSecurityContext(context);
  }

  createContext(input = {}) {
    return new RuntimeSecurityContext(input);
  }

  getSecuritySnapshot() {
    return Object.freeze({
      version: this.version,
      started: this.started,
      destroyed: this.destroyed,
      roles: [...this.roles.keys()],
      permissions: [...this.permissions.keys()],
      policies: [...this.policies.keys()],
      sessions: this.sessions.size,
      tokens: this.tokens.size,
      signatures: this.signatures.size,
      options: {
        defaultDeny: this.options.defaultDeny,
        enableAudit: this.options.enableAudit,
        enableMetrics: this.options.enableMetrics,
        enableDiagnostics: this.options.enableDiagnostics,
        enableIntegrity: this.options.enableIntegrity,
        enableThreatDetection: this.options.enableThreatDetection,
        enableSecureResolution: this.options.enableSecureResolution
      }
    });
  }

  _registerDefaultPolicies() {
    if (this.policies.has('runtime-admin-wildcard')) return;

    this.registerPolicy('runtime-admin-wildcard', ({ identity, action }) => {
      if (identity.hasPermission('*')) return RuntimeSecurityDecision.ALLOW;
      if (identity.hasPermission('runtime:*') && action.startsWith('runtime:')) return RuntimeSecurityDecision.ALLOW;
      if (identity.hasPermission('security:*') && action.startsWith('security:')) return RuntimeSecurityDecision.ALLOW;
      return RuntimeSecurityDecision.ABSTAIN;
    });

    this.registerPolicy('anonymous-read-only', ({ identity, action }) => {
      if (identity.type === 'anonymous' && !action.endsWith(':read') && !action.includes(':read:')) {
        return RuntimeSecurityDecision.DENY;
      }

      return RuntimeSecurityDecision.ABSTAIN;
    });
  }

  _registerLifecycleHooks() {
    if (this.lifecycle?.onShutdown) {
      const unregister = this.lifecycle.onShutdown(() => this.stop());
      this._shutdownHandlers.add(unregister);
    }

    if (this.monitor?.registerHealthCheck) {
      this.monitor.registerHealthCheck('runtime-security', () => ({
        status: this.started && !this.destroyed ? 'healthy' : 'inactive',
        snapshot: this.getSecuritySnapshot()
      }));
    }

    if (this.diagnostics?.registerProvider) {
      this.diagnostics.registerProvider('runtime-security', () => this.getSecuritySnapshot());
    }

    if (this.serviceDiscovery?.register) {
      this.serviceDiscovery.register('runtime.security', this);
    }
  }

  _hasPermission(identity, action) {
    if (identity.hasPermission(action) || identity.hasPermission('*')) {
      return true;
    }

    for (const permission of identity.permissions) {
      if (permission.endsWith('*') && action.startsWith(permission.slice(0, -1))) {
        return true;
      }
    }

    for (const role of identity.roles) {
      const permissions = this.roles.get(role);
      if (!permissions) continue;

      if (permissions.has(action) || permissions.has('*')) {
        return true;
      }

      for (const permission of permissions) {
        if (permission.endsWith('*') && action.startsWith(permission.slice(0, -1))) {
          return true;
        }
      }
    }

    return false;
  }

  async _allow(context, action, resource, reason) {
    const result = Object.freeze({
      allowed: true,
      decision: RuntimeSecurityDecision.ALLOW,
      reason,
      action,
      resource: sanitizeResource(resource),
      identityId: context.identity.id,
      timestamp: Date.now()
    });

    await this._emit(RuntimeSecurityEvent.AUTHORIZATION_ALLOWED, result);
    this._audit('authorization.allowed', result);
    this._metric('runtime.security.authorization.allowed', 1);

    return result;
  }

  async _deny(context, action, resource, reason) {
    const result = Object.freeze({
      allowed: false,
      decision: RuntimeSecurityDecision.DENY,
      reason,
      action,
      resource: sanitizeResource(resource),
      identityId: context.identity.id,
      timestamp: Date.now()
    });

    await this._emit(RuntimeSecurityEvent.AUTHORIZATION_DENIED, result);
    this._audit('authorization.denied', result);
    this._metric('runtime.security.authorization.denied', 1);

    return result;
  }

  async _defaultAuthenticate(credentials) {
    if (credentials?.identity) {
      return new RuntimeIdentity({
        ...credentials.identity,
        authenticated: true
      });
    }

    throw new EnterpriseRuntimeSecurityError(
      'No authentication provider configured',
      'AUTHENTICATION_PROVIDER_MISSING'
    );
  }

  async _emit(eventName, payload) {
    try {
      if (this.events?.emit) await this.events.emit(eventName, payload);
      else if (this.events?.publish) await this.events.publish(eventName, payload);
    } catch (error) {
      this._log('warn', 'Security event emission failed', { eventName, error });
    }
  }

  _metric(name, value, tags = {}) {
    if (!this.options.enableMetrics) return;

    try {
      if (this.metrics?.increment) this.metrics.increment(name, value, tags);
      else if (this.metrics?.record) this.metrics.record(name, value, tags);
    } catch (error) {
      this._log('warn', 'Security metric failed', { name, error });
    }
  }

  _audit(action, payload = {}) {
    if (!this.options.enableAudit) return;

    try {
      const entry = {
        action,
        payload,
        source: 'EnterpriseRuntimeSecurity',
        timestamp: new Date().toISOString()
      };

      if (this.audit?.record) this.audit.record(entry);
      if (this.persistence?.appendAudit) this.persistence.appendAudit(entry);

      this._emit(RuntimeSecurityEvent.AUDIT_RECORDED, entry);
    } catch (error) {
      this._log('warn', 'Security audit failed', { action, error });
    }
  }

  _log(level, message, metadata = {}) {
    const logger = this.logger || console;
    const fn = logger[level] || logger.log || console.log;
    fn.call(logger, `[RuntimeSecurity] ${message}`, metadata);
  }

  _assertAlive() {
    if (this.destroyed) {
      throw new EnterpriseRuntimeSecurityError(
        'Runtime security engine has been destroyed',
        'SECURITY_DESTROYED'
      );
    }
  }

  _assertString(value, name) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new EnterpriseRuntimeSecurityError(
        `${name} must be a non-empty string`,
        'INVALID_ARGUMENT',
        { name }
      );
    }
  }

  _atomic(operation) {
    const next = this._lock.then(operation, operation);
    this._lock = next.catch(() => {});
    return next;
  }
}

function cryptoSafeRandomId() {
  const cryptoObj = globalThis.crypto;

  if (cryptoObj?.randomUUID) {
    return cryptoObj.randomUUID();
  }

  if (cryptoObj?.getRandomValues) {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  return `${Date.now().toString(36)}:${Math.random().toString(36).slice(2)}`;
}

function stableHash(value) {
  const input = stableStringify(value);
  let hash = 5381;

  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
  }

  return `sha-lite:${(hash >>> 0).toString(16)}`;
}

function stableStringify(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(',')}}`;
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;

  let result = 0;

  for (let i = 0; i < a.length; i += 1) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

function sanitizeResource(resource) {
  if (!resource || typeof resource !== 'object') return resource;

  const clone = { ...resource };

  delete clone.secret;
  delete clone.password;
  delete clone.token;
  delete clone.accessToken;
  delete clone.refreshToken;
  delete clone.privateKey;

  return clone;
}

function sanitizeSignal(signal) {
  return sanitizeResource(signal);
}

function sanitizeArgs(args) {
  return args.map((arg) => {
    if (typeof arg === 'function') return '[Function]';
    return sanitizeResource(arg);
  });
}

export {
  EnterpriseRuntimeSecurity,
  EnterpriseRuntimeSecurityError,
  RuntimeIdentity,
  RuntimeSecurityContext,
  RuntimeSecurityLevels,
  RuntimeSecurityDecision,
  RuntimeSecurityEvent
};

export default EnterpriseRuntimeSecurity;