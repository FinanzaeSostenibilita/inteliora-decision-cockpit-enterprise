/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionSupportManager.js
 *
 * Scope:
 * Deterministic technical decision-support management over already-selected
 * Knowledge Objects available in the Knowledge Layer.
 *
 * Out of scope:
 * AI, LLM, prompts, RAG, embeddings, vector databases, NLP, semantic search,
 * primary scoring, primary ranking, primary selection, schema validation,
 * mapping, data transformation, and business logic.
 */

export class AIKnowledgeDecisionSupportManager {
  constructor({
    registry,
    eventBus,
    metrics,
    logger,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock,
    idGenerator,
    config = {},
  } = {}) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.metrics = metrics;
    this.logger = logger;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock || { now: () => new Date().toISOString() };
    this.idGenerator = idGenerator || (() => `kds_${Date.now()}_${Math.random().toString(36).slice(2)}`);

    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionSupportManager',
      componentVersion: '1.0.0',
      historyLimit: 500,
      enableHistory: true,
      enableMetrics: true,
      enableEvents: true,
      enableAudit: true,
      enableGovernance: true,
      enableCompliance: true,
      enableSecurity: true,
      enablePrivacy: true,
      defaultTenantId: 'default',
      ...config,
    });

    this.lifecycleState = 'created';
    this.profiles = new Map();
    this.policies = new Map();
    this.contexts = new Map();
    this.history = [];
    this.locked = false;
  }

  async initialize() {
    return this.#withLock(async () => {
      if (this.lifecycleState !== 'created' && this.lifecycleState !== 'stopped') {
        return this.#snapshot();
      }

      this.lifecycleState = 'initializing';
      await this.#emit('decisionSupport.initializing');

      this.lifecycleState = 'running';
      await this.#emit('decisionSupport.running');
      this.#metric('decision_support_manager_initialized', 1);

      return this.#snapshot();
    });
  }

  async stop() {
    return this.#withLock(async () => {
      if (this.lifecycleState === 'stopped') {
        return this.#snapshot();
      }

      this.lifecycleState = 'stopping';
      await this.#emit('decisionSupport.stopping');

      this.lifecycleState = 'stopped';
      await this.#emit('decisionSupport.stopped');
      this.#metric('decision_support_manager_stopped', 1);

      return this.#snapshot();
    });
  }

  registerProfile(profile = {}) {
    const normalized = this.#normalizeProfile(profile);
    this.profiles.set(this.#profileKey(normalized.tenantId, normalized.id), Object.freeze(normalized));

    this.#record('profile.registered', normalized);
    this.#metric('decision_support_profile_registered', 1);

    return normalized;
  }

  registerPolicy(policy = {}) {
    const normalized = this.#normalizePolicy(policy);
    this.policies.set(this.#policyKey(normalized.tenantId, normalized.id), Object.freeze(normalized));

    this.#record('policy.registered', normalized);
    this.#metric('decision_support_policy_registered', 1);

    return normalized;
  }

  createContext(context = {}) {
    const normalized = this.#normalizeContext(context);
    this.contexts.set(this.#contextKey(normalized.tenantId, normalized.id), Object.freeze(normalized));

    this.#record('context.created', normalized);
    this.#metric('decision_support_context_created', 1);

    return normalized;
  }

  getProfile({ tenantId = this.config.defaultTenantId, profileId }) {
    return this.profiles.get(this.#profileKey(tenantId, profileId)) || null;
  }

  getPolicy({ tenantId = this.config.defaultTenantId, policyId }) {
    return this.policies.get(this.#policyKey(tenantId, policyId)) || null;
  }

  getContext({ tenantId = this.config.defaultTenantId, contextId }) {
    return this.contexts.get(this.#contextKey(tenantId, contextId)) || null;
  }

  async generateDecisionSupport({
    tenantId = this.config.defaultTenantId,
    requestId = this.idGenerator(),
    contextId,
    profileId,
    policyId,
    knowledgeObjects = [],
    selectionCandidates = [],
    metadata = {},
  } = {}) {
    if (this.lifecycleState !== 'running') {
      throw new Error('AIKnowledgeDecisionSupportManager is not running.');
    }

    const startedAt = this.clock.now();

    const context = this.getContext({ tenantId, contextId }) || this.#normalizeContext({ tenantId, id: contextId });
    const profile = this.getProfile({ tenantId, profileId }) || this.#normalizeProfile({ tenantId, id: profileId });
    const policy = this.getPolicy({ tenantId, policyId }) || this.#normalizePolicy({ tenantId, id: policyId });

    await this.#executeHooks('beforeDecisionSupport', {
      tenantId,
      requestId,
      context,
      profile,
      policy,
      metadata,
    });

    const technicalItems = this.#buildTechnicalSupportItems({
      knowledgeObjects,
      selectionCandidates,
      profile,
      policy,
    });

    const output = Object.freeze({
      id: this.idGenerator(),
      requestId,
      tenantId,
      type: 'technical_decision_support_output',
      deterministic: true,
      generatedAt: this.clock.now(),
      startedAt,
      completedAt: this.clock.now(),
      context: this.#publicContext(context),
      profile: this.#publicProfile(profile),
      policy: this.#publicPolicy(policy),
      summary: Object.freeze({
        knowledgeObjectCount: knowledgeObjects.length,
        selectionCandidateCount: selectionCandidates.length,
        supportItemCount: technicalItems.length,
        status: technicalItems.length > 0 ? 'available' : 'empty',
      }),
      supportItems: Object.freeze(technicalItems),
      metadata: Object.freeze({ ...metadata }),
      version: this.config.componentVersion,
    });

    await this.#executeHooks('afterDecisionSupport', {
      tenantId,
      requestId,
      output,
      metadata,
    });

    this.#record('decisionSupport.generated', output);
    this.#metric('decision_support_output_generated', 1);
    this.#metric('decision_support_items_generated', technicalItems.length);

    await this.#emit('decisionSupport.generated', output);

    return output;
  }

  serialize() {
    return JSON.stringify({
      component: this.config.componentName,
      version: this.config.componentVersion,
      lifecycleState: this.lifecycleState,
      profiles: [...this.profiles.values()],
      policies: [...this.policies.values()],
      contexts: [...this.contexts.values()],
      history: this.history,
      serializedAt: this.clock.now(),
    });
  }

  static deserialize(serialized, dependencies = {}) {
    const parsed = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
    const manager = new AIKnowledgeDecisionSupportManager(dependencies);

    manager.lifecycleState = parsed.lifecycleState || 'created';

    for (const profile of parsed.profiles || []) {
      manager.profiles.set(manager.#profileKey(profile.tenantId, profile.id), Object.freeze(profile));
    }

    for (const policy of parsed.policies || []) {
      manager.policies.set(manager.#policyKey(policy.tenantId, policy.id), Object.freeze(policy));
    }

    for (const context of parsed.contexts || []) {
      manager.contexts.set(manager.#contextKey(context.tenantId, context.id), Object.freeze(context));
    }

    manager.history = Array.isArray(parsed.history) ? parsed.history : [];

    return manager;
  }

  #buildTechnicalSupportItems({ knowledgeObjects, selectionCandidates, profile, policy }) {
    const sourceItems = [
      ...knowledgeObjects.map((item) => ({ sourceType: 'knowledgeObject', item })),
      ...selectionCandidates.map((item) => ({ sourceType: 'selectionCandidate', item })),
    ];

    return sourceItems
      .filter(({ item }) => this.#passesPolicy(item, policy))
      .map(({ sourceType, item }, index) =>
        Object.freeze({
          id: this.idGenerator(),
          sourceType,
          sourceId: item?.id || item?.key || `item_${index}`,
          order: index,
          decisionSupportType: profile.supportType,
          technicalState: this.#resolveTechnicalState(item, policy),
          deterministicReasonCodes: Object.freeze(this.#reasonCodes(item, policy)),
          includedMetadataKeys: Object.freeze(this.#includedMetadataKeys(item, profile)),
          policyReferences: Object.freeze(policy.rules.map((rule) => rule.id)),
          generatedAt: this.clock.now(),
        }),
      );
  }

  #passesPolicy(item, policy) {
    return policy.rules.every((rule) => {
      if (rule.type === 'excludeWhenMetadataEquals') {
        return item?.metadata?.[rule.key] !== rule.value;
      }

      if (rule.type === 'includeWhenMetadataExists') {
        return Object.prototype.hasOwnProperty.call(item?.metadata || {}, rule.key);
      }

      return true;
    });
  }

  #resolveTechnicalState(item, policy) {
    const blocked = policy.rules.some(
      (rule) => rule.type === 'flagWhenMetadataEquals' && item?.metadata?.[rule.key] === rule.value,
    );

    return blocked ? 'attention_required' : 'technically_supported';
  }

  #reasonCodes(item, policy) {
    const codes = ['DETERMINISTIC_SUPPORT'];

    for (const rule of policy.rules) {
      if (rule.type === 'flagWhenMetadataEquals' && item?.metadata?.[rule.key] === rule.value) {
        codes.push(`POLICY_FLAG_${rule.id}`);
      }
    }

    return codes;
  }

  #includedMetadataKeys(item, profile) {
    const keys = Object.keys(item?.metadata || {});

    if (!profile.metadataKeys?.length) {
      return keys.sort();
    }

    return keys.filter((key) => profile.metadataKeys.includes(key)).sort();
  }

  #normalizeProfile(profile) {
    return {
      id: profile.id || 'default',
      tenantId: profile.tenantId || this.config.defaultTenantId,
      name: profile.name || 'Default Decision Support Profile',
      supportType: profile.supportType || 'technical',
      metadataKeys: Array.isArray(profile.metadataKeys) ? [...profile.metadataKeys] : [],
      enabled: profile.enabled !== false,
      version: profile.version || '1.0.0',
      createdAt: profile.createdAt || this.clock.now(),
      updatedAt: this.clock.now(),
    };
  }

  #normalizePolicy(policy) {
    return {
      id: policy.id || 'default',
      tenantId: policy.tenantId || this.config.defaultTenantId,
      name: policy.name || 'Default Decision Support Policy',
      rules: Array.isArray(policy.rules) ? policy.rules.map((rule) => ({ ...rule })) : [],
      enabled: policy.enabled !== false,
      version: policy.version || '1.0.0',
      createdAt: policy.createdAt || this.clock.now(),
      updatedAt: this.clock.now(),
    };
  }

  #normalizeContext(context) {
    return {
      id: context.id || this.idGenerator(),
      tenantId: context.tenantId || this.config.defaultTenantId,
      scope: context.scope || 'knowledge_layer',
      correlationId: context.correlationId || this.idGenerator(),
      metadata: Object.freeze({ ...(context.metadata || {}) }),
      createdAt: context.createdAt || this.clock.now(),
      updatedAt: this.clock.now(),
    };
  }

  #publicProfile(profile) {
    return Object.freeze({
      id: profile.id,
      tenantId: profile.tenantId,
      supportType: profile.supportType,
      version: profile.version,
    });
  }

  #publicPolicy(policy) {
    return Object.freeze({
      id: policy.id,
      tenantId: policy.tenantId,
      ruleCount: policy.rules.length,
      version: policy.version,
    });
  }

  #publicContext(context) {
    return Object.freeze({
      id: context.id,
      tenantId: context.tenantId,
      scope: context.scope,
      correlationId: context.correlationId,
    });
  }

  async #executeHooks(stage, payload) {
    const hooks = [
      ['security', this.config.enableSecurity, this.securityHook],
      ['privacy', this.config.enablePrivacy, this.privacyHook],
      ['governance', this.config.enableGovernance, this.governanceHook],
      ['compliance', this.config.enableCompliance, this.complianceHook],
      ['audit', this.config.enableAudit, this.auditHook],
    ];

    for (const [name, enabled, hook] of hooks) {
      if (enabled && typeof hook === 'function') {
        await hook({ stage, component: this.config.componentName, hook: name, payload });
      }
    }
  }

  async #emit(eventName, payload = {}) {
    if (!this.config.enableEvents || !this.eventBus?.emit) return;

    await this.eventBus.emit(eventName, {
      component: this.config.componentName,
      version: this.config.componentVersion,
      emittedAt: this.clock.now(),
      payload,
    });
  }

  #metric(name, value) {
    if (!this.config.enableMetrics || !this.metrics) return;

    if (typeof this.metrics.increment === 'function') {
      this.metrics.increment(name, value);
    } else if (typeof this.metrics.record === 'function') {
      this.metrics.record(name, value);
    }
  }

  #record(type, payload) {
    if (!this.config.enableHistory) return;

    this.history.push(
      Object.freeze({
        id: this.idGenerator(),
        type,
        recordedAt: this.clock.now(),
        payload,
      }),
    );

    if (this.history.length > this.config.historyLimit) {
      this.history.shift();
    }
  }

  async #withLock(operation) {
    if (this.locked) {
      throw new Error('AIKnowledgeDecisionSupportManager operation already in progress.');
    }

    this.locked = true;

    try {
      return await operation();
    } finally {
      this.locked = false;
    }
  }

  #snapshot() {
    return Object.freeze({
      component: this.config.componentName,
      version: this.config.componentVersion,
      lifecycleState: this.lifecycleState,
      profiles: this.profiles.size,
      policies: this.policies.size,
      contexts: this.contexts.size,
      historySize: this.history.length,
      timestamp: this.clock.now(),
    });
  }

  #profileKey(tenantId, profileId) {
    return `${tenantId}:${profileId}`;
  }

  #policyKey(tenantId, policyId) {
    return `${tenantId}:${policyId}`;
  }

  #contextKey(tenantId, contextId) {
    return `${tenantId}:${contextId}`;
  }
}

export default AIKnowledgeDecisionSupportManager;