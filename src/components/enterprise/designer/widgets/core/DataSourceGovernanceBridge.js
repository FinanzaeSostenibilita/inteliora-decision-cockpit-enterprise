/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer Core
 *
 * File: DataSourceGovernanceBridge.js
 *
 * Enterprise bridge between the Data Layer and the Governance framework.
 */

export class DataSourceGovernanceBridge {
  constructor({
    eventBus,
    policyEngine,
    auditEngine,
    securityEngine,
    metadataEngine,
    lineageEngine,
    catalogEngine,
    qualityEngine,
    dependencyGraphEngine,
    telemetryEngine,
    tracingEngine,
    approvalWorkflowEngine,
    classificationEngine,
    retentionPolicyEngine,
    privacyPolicyEngine,
    consentManager,
    dataContractRegistry,
    cacheProvider,
    logger
  } = {}) {
    this.eventBus = eventBus || null;
    this.policyEngine = policyEngine || null;
    this.auditEngine = auditEngine || null;
    this.securityEngine = securityEngine || null;
    this.metadataEngine = metadataEngine || null;
    this.lineageEngine = lineageEngine || null;
    this.catalogEngine = catalogEngine || null;
    this.qualityEngine = qualityEngine || null;
    this.dependencyGraphEngine = dependencyGraphEngine || null;
    this.telemetryEngine = telemetryEngine || null;
    this.tracingEngine = tracingEngine || null;
    this.approvalWorkflowEngine = approvalWorkflowEngine || null;
    this.classificationEngine = classificationEngine || null;
    this.retentionPolicyEngine = retentionPolicyEngine || null;
    this.privacyPolicyEngine = privacyPolicyEngine || null;
    this.consentManager = consentManager || null;
    this.dataContractRegistry = dataContractRegistry || null;
    this.cacheProvider = cacheProvider || new Map();
    this.logger = logger || console;

    this.plugins = new Map();
    this.policyCache = new Map();
    this.hooks = new Map();

    Object.freeze(this);
  }

  registerPlugin(plugin) {
    this.#assertPlugin(plugin);

    const nextPlugins = new Map(this.plugins);
    nextPlugins.set(plugin.name, Object.freeze(plugin));

    return this.#clone({ plugins: nextPlugins });
  }

  unregisterPlugin(pluginName) {
    const nextPlugins = new Map(this.plugins);
    nextPlugins.delete(pluginName);

    return this.#clone({ plugins: nextPlugins });
  }

  registerHook(hookName, handler) {
    if (!hookName || typeof hookName !== 'string') {
      throw new Error('Governance hook name must be a non-empty string.');
    }

    if (typeof handler !== 'function') {
      throw new Error(`Governance hook "${hookName}" handler must be a function.`);
    }

    const nextHooks = new Map(this.hooks);
    const handlers = nextHooks.get(hookName) || [];
    nextHooks.set(hookName, Object.freeze([...handlers, handler]));

    return this.#clone({ hooks: nextHooks });
  }

  async evaluateAccess({ dataSourceId, action, actor, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action,
      actor,
      context
    });

    return this.#trace('governance.evaluateAccess', executionContext, async () => {
      await this.#runHooks('beforePolicyEvaluation', executionContext);

      const cacheKey = this.#policyCacheKey(executionContext);
      const cached = this.policyCache.get(cacheKey);

      if (cached) {
        await this.#emitGovernanceEvent('policy.cache.hit', executionContext, cached);
        return cached;
      }

      const policyResult = await this.#evaluatePolicies(executionContext);
      const securityResult = await this.#evaluateSecurity(executionContext);
      const consentResult = await this.#evaluateConsent(executionContext);
      const contractResult = await this.#evaluateDataContracts(executionContext);

      const result = Object.freeze({
        allowed:
          policyResult.allowed &&
          securityResult.allowed &&
          consentResult.allowed &&
          contractResult.allowed,
        policy: policyResult,
        security: securityResult,
        consent: consentResult,
        dataContracts: contractResult,
        evaluatedAt: new Date().toISOString(),
        policyVersion: policyResult.version || null
      });

      const nextPolicyCache = new Map(this.policyCache);
      nextPolicyCache.set(cacheKey, result);

      await this.#audit('DATA_SOURCE_POLICY_EVALUATED', executionContext, result);
      await this.#emitGovernanceEvent('policy.evaluated', executionContext, result);
      await this.#runHooks('afterPolicyEvaluation', executionContext, result);

      return result;
    });
  }

  async enforcePolicy({ dataSourceId, action, actor, context = {} }) {
    const result = await this.evaluateAccess({ dataSourceId, action, actor, context });

    if (!result.allowed) {
      const error = new Error(`Governance policy denied action "${action}" on data source "${dataSourceId}".`);
      error.code = 'DATA_SOURCE_GOVERNANCE_DENIED';
      error.details = result;
      throw error;
    }

    return result;
  }

  async synchronizeGovernanceState({ dataSourceId, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'synchronizeGovernanceState',
      actor: context.actor || null,
      context
    });

    return this.#trace('governance.synchronizeState', executionContext, async () => {
      await this.#runHooks('beforeGovernanceSynchronization', executionContext);

      const metadata = await this.#syncMetadata(dataSourceId, executionContext);
      const lineage = await this.#syncLineage(dataSourceId, executionContext);
      const catalog = await this.#syncCatalog(dataSourceId, executionContext);
      const quality = await this.#syncQuality(dataSourceId, executionContext);
      const dependencies = await this.#syncDependencies(dataSourceId, executionContext);
      const classification = await this.#syncClassification(dataSourceId, executionContext);

      const result = Object.freeze({
        dataSourceId,
        metadata,
        lineage,
        catalog,
        quality,
        dependencies,
        classification,
        synchronizedAt: new Date().toISOString()
      });

      await this.#audit('DATA_SOURCE_GOVERNANCE_SYNCHRONIZED', executionContext, result);
      await this.#emitGovernanceEvent('governance.state.synchronized', executionContext, result);
      await this.#runHooks('afterGovernanceSynchronization', executionContext, result);

      return result;
    });
  }

  async registerOwnership({
    dataSourceId,
    dataOwner,
    dataSteward,
    businessOwner,
    technicalOwner,
    context = {}
  }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'registerOwnership',
      actor: context.actor || null,
      context
    });

    const ownership = Object.freeze({
      dataSourceId,
      dataOwner,
      dataSteward,
      businessOwner,
      technicalOwner,
      registeredAt: new Date().toISOString()
    });

    await this.#runHooks('beforeOwnershipRegistration', executionContext, ownership);

    if (this.catalogEngine?.registerOwnership) {
      await this.catalogEngine.registerOwnership(ownership);
    }

    if (this.metadataEngine?.setOwnership) {
      await this.metadataEngine.setOwnership(ownership);
    }

    await this.#audit('DATA_SOURCE_OWNERSHIP_REGISTERED', executionContext, ownership);
    await this.#emitGovernanceEvent('ownership.registered', executionContext, ownership);
    await this.#runHooks('afterOwnershipRegistration', executionContext, ownership);

    return ownership;
  }

  async applyRetentionPolicies({ dataSourceId, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'applyRetentionPolicies',
      actor: context.actor || null,
      context
    });

    if (!this.retentionPolicyEngine?.evaluate) {
      return Object.freeze({
        dataSourceId,
        applied: false,
        reason: 'Retention policy engine unavailable.'
      });
    }

    const result = await this.retentionPolicyEngine.evaluate({
      dataSourceId,
      context: executionContext
    });

    await this.#audit('DATA_SOURCE_RETENTION_POLICY_APPLIED', executionContext, result);
    await this.#emitGovernanceEvent('retention.policy.applied', executionContext, result);

    return Object.freeze(result);
  }

  async applyPrivacyPolicies({ dataSourceId, actor, purpose, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'applyPrivacyPolicies',
      actor,
      context: { ...context, purpose }
    });

    if (!this.privacyPolicyEngine?.evaluate) {
      return Object.freeze({
        dataSourceId,
        applied: false,
        reason: 'Privacy policy engine unavailable.'
      });
    }

    const result = await this.privacyPolicyEngine.evaluate({
      dataSourceId,
      actor,
      purpose,
      context: executionContext
    });

    await this.#audit('DATA_SOURCE_PRIVACY_POLICY_APPLIED', executionContext, result);
    await this.#emitGovernanceEvent('privacy.policy.applied', executionContext, result);

    return Object.freeze(result);
  }

  async requestApproval({ dataSourceId, action, actor, approvers = [], context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action,
      actor,
      context
    });

    if (!this.approvalWorkflowEngine?.requestApproval) {
      return Object.freeze({
        approvalRequired: false,
        approvalRequested: false,
        reason: 'Approval workflow engine unavailable.'
      });
    }

    const approval = await this.approvalWorkflowEngine.requestApproval({
      dataSourceId,
      action,
      actor,
      approvers,
      context: executionContext
    });

    await this.#audit('DATA_SOURCE_APPROVAL_REQUESTED', executionContext, approval);
    await this.#emitGovernanceEvent('approval.requested', executionContext, approval);

    return Object.freeze(approval);
  }

  invalidatePolicyCache({ dataSourceId, policyVersion } = {}) {
    const nextPolicyCache = new Map();

    for (const [key, value] of this.policyCache.entries()) {
      const matchDataSource = dataSourceId ? key.includes(`dataSource:${dataSourceId}`) : true;
      const matchVersion = policyVersion ? value.policyVersion === policyVersion : true;

      if (!(matchDataSource && matchVersion)) {
        nextPolicyCache.set(key, value);
      }
    }

    return this.#clone({ policyCache: nextPolicyCache });
  }

  async propagateRules({ dataSourceId, rules, context = {} }) {
    const executionContext = this.#createImmutableContext({
      dataSourceId,
      action: 'propagateRules',
      actor: context.actor || null,
      context
    });

    const propagationResults = [];

    for (const plugin of this.plugins.values()) {
      if (typeof plugin.propagateRules === 'function') {
        const result = await plugin.propagateRules({
          dataSourceId,
          rules,
          context: executionContext
        });

        propagationResults.push(Object.freeze({
          plugin: plugin.name,
          result
        }));
      }
    }

    await this.#audit('DATA_SOURCE_RULES_PROPAGATED', executionContext, propagationResults);
    await this.#emitGovernanceEvent('rules.propagated', executionContext, propagationResults);

    return Object.freeze({
      dataSourceId,
      rules,
      propagationResults,
      propagatedAt: new Date().toISOString()
    });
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
    const instance = Object.create(DataSourceGovernanceBridge.prototype);

    Object.assign(instance, {
      eventBus: this.eventBus,
      policyEngine: this.policyEngine,
      auditEngine: this.auditEngine,
      securityEngine: this.securityEngine,
      metadataEngine: this.metadataEngine,
      lineageEngine: this.lineageEngine,
      catalogEngine: this.catalogEngine,
      qualityEngine: this.qualityEngine,
      dependencyGraphEngine: this.dependencyGraphEngine,
      telemetryEngine: this.telemetryEngine,
      tracingEngine: this.tracingEngine,
      approvalWorkflowEngine: this.approvalWorkflowEngine,
      classificationEngine: this.classificationEngine,
      retentionPolicyEngine: this.retentionPolicyEngine,
      privacyPolicyEngine: this.privacyPolicyEngine,
      consentManager: this.consentManager,
      dataContractRegistry: this.dataContractRegistry,
      cacheProvider: this.cacheProvider,
      logger: this.logger,
      plugins: this.plugins,
      policyCache: this.policyCache,
      hooks: this.hooks,
      ...overrides
    });

    Object.freeze(instance);
    return instance;
  }

  #createImmutableContext({ dataSourceId, action, actor, context }) {
    if (!dataSourceId || typeof dataSourceId !== 'string') {
      throw new Error('dataSourceId must be a non-empty string.');
    }

    if (!action || typeof action !== 'string') {
      throw new Error('Governance action must be a non-empty string.');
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

  async #evaluatePolicies(executionContext) {
    if (!this.policyEngine?.evaluate) {
      return Object.freeze({
        allowed: true,
        reason: 'No policy engine configured.',
        version: null
      });
    }

    const result = await this.policyEngine.evaluate(executionContext);
    return Object.freeze({
      allowed: Boolean(result.allowed),
      reason: result.reason || null,
      rules: Object.freeze(result.rules || []),
      version: result.version || null,
      raw: Object.freeze({ ...result })
    });
  }

  async #evaluateSecurity(executionContext) {
    if (!this.securityEngine?.authorize) {
      return Object.freeze({
        allowed: true,
        reason: 'No security engine configured.'
      });
    }

    const result = await this.securityEngine.authorize(executionContext);

    return Object.freeze({
      allowed: Boolean(result.allowed),
      reason: result.reason || null,
      raw: Object.freeze({ ...result })
    });
  }

  async #evaluateConsent(executionContext) {
    if (!this.consentManager?.verifyConsent) {
      return Object.freeze({
        allowed: true,
        reason: 'No consent manager configured.'
      });
    }

    const result = await this.consentManager.verifyConsent(executionContext);

    return Object.freeze({
      allowed: Boolean(result.allowed),
      reason: result.reason || null,
      raw: Object.freeze({ ...result })
    });
  }

  async #evaluateDataContracts(executionContext) {
    if (!this.dataContractRegistry?.validate) {
      return Object.freeze({
        allowed: true,
        reason: 'No data contract registry configured.'
      });
    }

    const result = await this.dataContractRegistry.validate(executionContext);

    return Object.freeze({
      allowed: Boolean(result.allowed),
      reason: result.reason || null,
      violations: Object.freeze(result.violations || []),
      raw: Object.freeze({ ...result })
    });
  }

  async #syncMetadata(dataSourceId, executionContext) {
    if (!this.metadataEngine?.synchronizeGovernanceMetadata) {
      return Object.freeze({ synchronized: false, reason: 'Metadata engine unavailable.' });
    }

    return Object.freeze(
      await this.metadataEngine.synchronizeGovernanceMetadata({
        dataSourceId,
        context: executionContext
      })
    );
  }

  async #syncLineage(dataSourceId, executionContext) {
    if (!this.lineageEngine?.synchronizeGovernanceLineage) {
      return Object.freeze({ synchronized: false, reason: 'Lineage engine unavailable.' });
    }

    return Object.freeze(
      await this.lineageEngine.synchronizeGovernanceLineage({
        dataSourceId,
        context: executionContext
      })
    );
  }

  async #syncCatalog(dataSourceId, executionContext) {
    if (!this.catalogEngine?.synchronizeGovernanceCatalog) {
      return Object.freeze({ synchronized: false, reason: 'Catalog engine unavailable.' });
    }

    return Object.freeze(
      await this.catalogEngine.synchronizeGovernanceCatalog({
        dataSourceId,
        context: executionContext
      })
    );
  }

  async #syncQuality(dataSourceId, executionContext) {
    if (!this.qualityEngine?.synchronizeGovernanceQuality) {
      return Object.freeze({ synchronized: false, reason: 'Quality engine unavailable.' });
    }

    return Object.freeze(
      await this.qualityEngine.synchronizeGovernanceQuality({
        dataSourceId,
        context: executionContext
      })
    );
  }

  async #syncDependencies(dataSourceId, executionContext) {
    if (!this.dependencyGraphEngine?.synchronizeGovernanceDependencies) {
      return Object.freeze({ synchronized: false, reason: 'Dependency graph engine unavailable.' });
    }

    return Object.freeze(
      await this.dependencyGraphEngine.synchronizeGovernanceDependencies({
        dataSourceId,
        context: executionContext
      })
    );
  }

  async #syncClassification(dataSourceId, executionContext) {
    if (!this.classificationEngine?.classifyDataSource) {
      return Object.freeze({ synchronized: false, reason: 'Classification engine unavailable.' });
    }

    return Object.freeze(
      await this.classificationEngine.classifyDataSource({
        dataSourceId,
        context: executionContext
      })
    );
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

  async #emitGovernanceEvent(type, executionContext, payload) {
    const event = Object.freeze({
      type,
      source: 'DataSourceGovernanceBridge',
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

  #policyCacheKey(executionContext) {
    const actorId =
      executionContext.actor?.id ||
      executionContext.actor?.email ||
      executionContext.actor?.username ||
      'anonymous';

    return [
      `dataSource:${executionContext.dataSourceId}`,
      `action:${executionContext.action}`,
      `actor:${actorId}`
    ].join('|');
  }

  #assertPlugin(plugin) {
    if (!plugin || typeof plugin !== 'object') {
      throw new Error('Governance plugin must be an object.');
    }

    if (!plugin.name || typeof plugin.name !== 'string') {
      throw new Error('Governance plugin must expose a non-empty name.');
    }
  }

  #generateCorrelationId() {
    return `gov-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export default DataSourceGovernanceBridge;