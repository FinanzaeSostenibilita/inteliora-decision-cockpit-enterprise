/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer Core
 *
 * File: DataSourceSecurityBridge.js
 *
 * Enterprise bridge between the Data Layer and the Security framework.
 */

export class DataSourceSecurityBridge {
  constructor({
    eventBus,
    identityProvider,
    accessControlEngine,
    permissionEngine,
    roleEngine,
    attributePolicyEngine,
    tokenValidator,
    encryptionEngine,
    secretsManager,
    auditEngine,
    telemetryEngine,
    tracingEngine,
    governanceBridge,
    policyCache,
    logger
  } = {}) {
    this.eventBus = eventBus || null;
    this.identityProvider = identityProvider || null;
    this.accessControlEngine = accessControlEngine || null;
    this.permissionEngine = permissionEngine || null;
    this.roleEngine = roleEngine || null;
    this.attributePolicyEngine = attributePolicyEngine || null;
    this.tokenValidator = tokenValidator || null;
    this.encryptionEngine = encryptionEngine || null;
    this.secretsManager = secretsManager || null;
    this.auditEngine = auditEngine || null;
    this.telemetryEngine = telemetryEngine || null;
    this.tracingEngine = tracingEngine || null;
    this.governanceBridge = governanceBridge || null;
    this.policyCache = policyCache || new Map();
    this.logger = logger || console;

    this.plugins = new Map();
    this.hooks = new Map();

    Object.freeze(this);
  }

  registerPlugin(plugin) {
    this.#assertPlugin(plugin);

    const nextPlugins = new Map(this.plugins);
    nextPlugins.set(plugin.name, Object.freeze(plugin));

    return this.#clone({ plugins: nextPlugins });
  }

  registerHook(hookName, handler) {
    if (!hookName || typeof hookName !== 'string') {
      throw new Error('Security hook name must be a non-empty string.');
    }

    if (typeof handler !== 'function') {
      throw new Error(`Security hook "${hookName}" handler must be a function.`);
    }

    const nextHooks = new Map(this.hooks);
    const handlers = nextHooks.get(hookName) || [];
    nextHooks.set(hookName, Object.freeze([...handlers, handler]));

    return this.#clone({ hooks: nextHooks });
  }

  async authenticate({ credentials, context = {} }) {
    const executionContext = this.#createImmutableContext({
      action: 'authenticate',
      actor: null,
      dataSourceId: context.dataSourceId || null,
      context
    });

    return this.#trace('security.authenticate', executionContext, async () => {
      await this.#runHooks('beforeAuthentication', executionContext, credentials);

      let identity;

      if (this.identityProvider?.authenticate) {
        identity = await this.identityProvider.authenticate({
          credentials,
          context: executionContext
        });
      } else if (this.tokenValidator?.validate) {
        identity = await this.tokenValidator.validate({
          token: credentials?.token,
          context: executionContext
        });
      } else {
        throw new Error('No identity provider or token validator configured.');
      }

      const result = Object.freeze({
        authenticated: Boolean(identity),
        identity: identity ? Object.freeze({ ...identity }) : null,
        authenticatedAt: new Date().toISOString()
      });

      await this.#audit('DATA_SOURCE_AUTHENTICATION_COMPLETED', executionContext, result);
      await this.#emitSecurityEvent('security.authentication.completed', executionContext, result);
      await this.#runHooks('afterAuthentication', executionContext, result);

      return result;
    });
  }

  async authorize({ dataSourceId, action, actor, resource = {}, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action,
      actor,
      context
    });

    return this.#trace('security.authorize', executionContext, async () => {
      await this.#runHooks('beforeAuthorization', executionContext, resource);

      const cacheKey = this.#authorizationCacheKey(executionContext, resource);
      const cached = this.policyCache.get(cacheKey);

      if (cached) {
        await this.#emitSecurityEvent('security.authorization.cache.hit', executionContext, cached);
        return cached;
      }

      const roleResult = await this.#evaluateRoles(executionContext);
      const permissionResult = await this.#evaluatePermissions(executionContext, resource);
      const accessResult = await this.#evaluateAccessControl(executionContext, resource);
      const attributeResult = await this.#evaluateAttributes(executionContext, resource);
      const governanceResult = await this.#evaluateGovernance(executionContext);

      const result = Object.freeze({
        allowed:
          roleResult.allowed &&
          permissionResult.allowed &&
          accessResult.allowed &&
          attributeResult.allowed &&
          governanceResult.allowed,
        role: roleResult,
        permission: permissionResult,
        accessControl: accessResult,
        attributes: attributeResult,
        governance: governanceResult,
        evaluatedAt: new Date().toISOString()
      });

      const nextCache = new Map(this.policyCache);
      nextCache.set(cacheKey, result);
      this.policyCache = nextCache;

      await this.#audit('DATA_SOURCE_AUTHORIZATION_EVALUATED', executionContext, result);
      await this.#emitSecurityEvent('security.authorization.evaluated', executionContext, result);
      await this.#runHooks('afterAuthorization', executionContext, result);

      return result;
    });
  }

  async enforceAuthorization({ dataSourceId, action, actor, resource = {}, context = {} }) {
    const result = await this.authorize({
      dataSourceId,
      action,
      actor,
      resource,
      context
    });

    if (!result.allowed) {
      const error = new Error(`Security authorization denied for action "${action}" on data source "${dataSourceId}".`);
      error.code = 'DATA_SOURCE_SECURITY_DENIED';
      error.details = result;
      throw error;
    }

    return result;
  }

  async secureConnection({ dataSourceId, connectionConfig, actor, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'secureConnection',
      actor,
      context
    });

    await this.#runHooks('beforeConnectionSecurity', executionContext, connectionConfig);

    const sanitizedConfig = this.#sanitizeConnectionConfig(connectionConfig);
    const encryptedConfig = await this.#encryptSensitiveConfig(sanitizedConfig, executionContext);
    const resolvedSecrets = await this.#resolveSecrets(encryptedConfig, executionContext);

    const result = Object.freeze({
      dataSourceId,
      secure: true,
      connectionConfig: resolvedSecrets,
      securedAt: new Date().toISOString()
    });

    await this.#audit('DATA_SOURCE_CONNECTION_SECURED', executionContext, {
      dataSourceId,
      secure: true
    });

    await this.#emitSecurityEvent('security.connection.secured', executionContext, {
      dataSourceId,
      secure: true
    });

    await this.#runHooks('afterConnectionSecurity', executionContext, result);

    return result;
  }

  async maskSensitiveData({ dataSourceId, records, actor, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'maskSensitiveData',
      actor,
      context
    });

    if (!Array.isArray(records)) {
      throw new Error('Records must be an array.');
    }

    const maskedRecords = await Promise.all(
      records.map(async record => this.#applyMaskingRules(record, executionContext))
    );

    const result = Object.freeze({
      dataSourceId,
      records: Object.freeze(maskedRecords),
      maskedAt: new Date().toISOString()
    });

    await this.#audit('DATA_SOURCE_SENSITIVE_DATA_MASKED', executionContext, {
      recordCount: records.length
    });

    await this.#emitSecurityEvent('security.data.masked', executionContext, {
      dataSourceId,
      recordCount: records.length
    });

    return result;
  }

  async encryptPayload({ dataSourceId, payload, actor, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'encryptPayload',
      actor,
      context
    });

    if (!this.encryptionEngine?.encrypt) {
      return Object.freeze({
        encrypted: false,
        payload,
        reason: 'Encryption engine unavailable.'
      });
    }

    const encryptedPayload = await this.encryptionEngine.encrypt({
      payload,
      context: executionContext
    });

    await this.#audit('DATA_SOURCE_PAYLOAD_ENCRYPTED', executionContext, {
      dataSourceId
    });

    return Object.freeze({
      encrypted: true,
      payload: encryptedPayload,
      encryptedAt: new Date().toISOString()
    });
  }

  async decryptPayload({ dataSourceId, payload, actor, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'decryptPayload',
      actor,
      context
    });

    await this.enforceAuthorization({
      dataSourceId,
      action: 'decryptPayload',
      actor,
      resource: { dataSourceId },
      context
    });

    if (!this.encryptionEngine?.decrypt) {
      throw new Error('Encryption engine unavailable.');
    }

    const decryptedPayload = await this.encryptionEngine.decrypt({
      payload,
      context: executionContext
    });

    await this.#audit('DATA_SOURCE_PAYLOAD_DECRYPTED', executionContext, {
      dataSourceId
    });

    return Object.freeze({
      decrypted: true,
      payload: decryptedPayload,
      decryptedAt: new Date().toISOString()
    });
  }

  invalidateSecurityCache({ dataSourceId, actorId } = {}) {
    const nextCache = new Map();

    for (const [key, value] of this.policyCache.entries()) {
      const matchDataSource = dataSourceId ? key.includes(`dataSource:${dataSourceId}`) : true;
      const matchActor = actorId ? key.includes(`actor:${actorId}`) : true;

      if (!(matchDataSource && matchActor)) {
        nextCache.set(key, value);
      }
    }

    return this.#clone({ policyCache: nextCache });
  }

  async collectTelemetry({ dataSourceId, event, payload = {}, context = {} }) {
    const telemetryPayload = Object.freeze({
      dataSourceId,
      event,
      payload: Object.freeze({ ...payload }),
      context: Object.freeze({ ...context }),
      timestamp: new Date().toISOString()
    });

    if (this.telemetryEngine?.record) {
      await this.telemetryEngine.record(telemetryPayload);
    }

    return telemetryPayload;
  }

  #clone(overrides = {}) {
    const instance = Object.create(DataSourceSecurityBridge.prototype);

    Object.assign(instance, {
      eventBus: this.eventBus,
      identityProvider: this.identityProvider,
      accessControlEngine: this.accessControlEngine,
      permissionEngine: this.permissionEngine,
      roleEngine: this.roleEngine,
      attributePolicyEngine: this.attributePolicyEngine,
      tokenValidator: this.tokenValidator,
      encryptionEngine: this.encryptionEngine,
      secretsManager: this.secretsManager,
      auditEngine: this.auditEngine,
      telemetryEngine: this.telemetryEngine,
      tracingEngine: this.tracingEngine,
      governanceBridge: this.governanceBridge,
      policyCache: this.policyCache,
      logger: this.logger,
      plugins: this.plugins,
      hooks: this.hooks,
      ...overrides
    });

    Object.freeze(instance);
    return instance;
  }

  #createImmutableContext({ dataSourceId, action, actor, context }) {
    if (!action || typeof action !== 'string') {
      throw new Error('Security action must be a non-empty string.');
    }

    if (dataSourceId !== null && dataSourceId !== undefined && typeof dataSourceId !== 'string') {
      throw new Error('dataSourceId must be a string when provided.');
    }

    return Object.freeze({
      dataSourceId,
      action,
      actor: actor ? Object.freeze({ ...actor }) : null,
      context: Object.freeze({ ...context }),
      correlationId: context?.correlationId || this.#generateCorrelationId(),
      createdAt: new Date().toISOString()
    });
  }

  async #evaluateRoles(executionContext) {
    if (!this.roleEngine?.evaluate) {
      return Object.freeze({
        allowed: true,
        reason: 'No role engine configured.'
      });
    }

    const result = await this.roleEngine.evaluate(executionContext);

    return Object.freeze({
      allowed: Boolean(result.allowed),
      roles: Object.freeze(result.roles || []),
      reason: result.reason || null,
      raw: Object.freeze({ ...result })
    });
  }

  async #evaluatePermissions(executionContext, resource) {
    if (!this.permissionEngine?.evaluate) {
      return Object.freeze({
        allowed: true,
        reason: 'No permission engine configured.'
      });
    }

    const result = await this.permissionEngine.evaluate({
      context: executionContext,
      resource
    });

    return Object.freeze({
      allowed: Boolean(result.allowed),
      permissions: Object.freeze(result.permissions || []),
      reason: result.reason || null,
      raw: Object.freeze({ ...result })
    });
  }

  async #evaluateAccessControl(executionContext, resource) {
    if (!this.accessControlEngine?.authorize) {
      return Object.freeze({
        allowed: true,
        reason: 'No access control engine configured.'
      });
    }

    const result = await this.accessControlEngine.authorize({
      context: executionContext,
      resource
    });

    return Object.freeze({
      allowed: Boolean(result.allowed),
      reason: result.reason || null,
      raw: Object.freeze({ ...result })
    });
  }

  async #evaluateAttributes(executionContext, resource) {
    if (!this.attributePolicyEngine?.evaluate) {
      return Object.freeze({
        allowed: true,
        reason: 'No attribute policy engine configured.'
      });
    }

    const result = await this.attributePolicyEngine.evaluate({
      context: executionContext,
      resource
    });

    return Object.freeze({
      allowed: Boolean(result.allowed),
      attributes: Object.freeze(result.attributes || {}),
      reason: result.reason || null,
      raw: Object.freeze({ ...result })
    });
  }

  async #evaluateGovernance(executionContext) {
    if (!this.governanceBridge?.evaluateAccess) {
      return Object.freeze({
        allowed: true,
        reason: 'Governance bridge unavailable.'
      });
    }

    const result = await this.governanceBridge.evaluateAccess({
      dataSourceId: executionContext.dataSourceId,
      action: executionContext.action,
      actor: executionContext.actor,
      context: executionContext.context
    });

    return Object.freeze({
      allowed: Boolean(result.allowed),
      reason: result.reason || null,
      raw: Object.freeze({ ...result })
    });
  }

  #sanitizeConnectionConfig(connectionConfig) {
    if (!connectionConfig || typeof connectionConfig !== 'object') {
      throw new Error('Connection configuration must be an object.');
    }

    return Object.freeze({ ...connectionConfig });
  }

  async #encryptSensitiveConfig(connectionConfig, executionContext) {
    if (!this.encryptionEngine?.encryptFields) {
      return connectionConfig;
    }

    return Object.freeze(
      await this.encryptionEngine.encryptFields({
        payload: connectionConfig,
        fields: ['password', 'secret', 'token', 'apiKey', 'clientSecret'],
        context: executionContext
      })
    );
  }

  async #resolveSecrets(connectionConfig, executionContext) {
    if (!this.secretsManager?.resolve) {
      return connectionConfig;
    }

    return Object.freeze(
      await this.secretsManager.resolve({
        payload: connectionConfig,
        context: executionContext
      })
    );
  }

  async #applyMaskingRules(record, executionContext) {
    let nextRecord = Object.freeze({ ...record });

    for (const plugin of this.plugins.values()) {
      if (typeof plugin.maskRecord === 'function') {
        nextRecord = Object.freeze(
          await plugin.maskRecord({
            record: nextRecord,
            context: executionContext
          })
        );
      }
    }

    return nextRecord;
  }

  async #runHooks(hookName, executionContext, payload = null) {
    const handlers = this.hooks.get(hookName) || [];

    for (const handler of handlers) {
      await handler({
        context: executionContext,
        payload
      });
    }

    for (const plugin of this.plugins.values()) {
      const pluginHook = plugin.hooks?.[hookName];

      if (typeof pluginHook === 'function') {
        await pluginHook({
          context: executionContext,
          payload
        });
      }
    }
  }

  async #audit(eventType, executionContext, payload) {
    if (!this.auditEngine?.record) {
      return;
    }

    await this.auditEngine.record({
      eventType,
      dataSourceId: executionContext.dataSourceId,
      action: executionContext.action,
      actor: executionContext.actor,
      correlationId: executionContext.correlationId,
      payload,
      timestamp: new Date().toISOString()
    });
  }

  async #emitSecurityEvent(type, executionContext, payload) {
    const event = Object.freeze({
      type,
      source: 'DataSourceSecurityBridge',
      dataSourceId: executionContext.dataSourceId,
      action: executionContext.action,
      actor: executionContext.actor,
      correlationId: executionContext.correlationId,
      payload,
      timestamp: new Date().toISOString()
    });

    if (this.eventBus?.publish) {
      await this.eventBus.publish(event);
    }

    return event;
  }

  async #trace(spanName, executionContext, operation) {
    if (!this.tracingEngine?.trace) {
      return operation();
    }

    return this.tracingEngine.trace({
      spanName,
      correlationId: executionContext.correlationId,
      attributes: {
        dataSourceId: executionContext.dataSourceId,
        action: executionContext.action
      },
      operation
    });
  }

  #authorizationCacheKey(executionContext, resource) {
    const actorId =
      executionContext.actor?.id ||
      executionContext.actor?.email ||
      executionContext.actor?.username ||
      'anonymous';

    const resourceId =
      resource?.id ||
      resource?.name ||
      resource?.type ||
      'default';

    return [
      `dataSource:${executionContext.dataSourceId}`,
      `action:${executionContext.action}`,
      `actor:${actorId}`,
      `resource:${resourceId}`
    ].join('|');
  }

  #assertPlugin(plugin) {
    if (!plugin || typeof plugin !== 'object') {
      throw new Error('Security plugin must be an object.');
    }

    if (!plugin.name || typeof plugin.name !== 'string') {
      throw new Error('Security plugin must expose a non-empty name.');
    }
  }

  #generateCorrelationId() {
    return `sec-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export default DataSourceSecurityBridge;