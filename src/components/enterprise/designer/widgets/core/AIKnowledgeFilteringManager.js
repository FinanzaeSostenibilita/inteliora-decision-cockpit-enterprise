/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeFilteringManager.js
 *
 * Responsibility:
 * Technical filtering of Knowledge Objects, ranking results and selection candidates.
 *
 * Excludes:
 * AI, LLM, Prompting, RAG, Embeddings, Vector DB, NLP, Semantic Search,
 * primary scoring, primary ranking, schema validation, mapping,
 * data transformation and business logic.
 */

export class AIKnowledgeFilteringManager {
  constructor({
    tenantId,
    config = {},
    registry = null,
    metadataManager = null,
    policyManager = null,
    governanceManager = null,
    complianceManager = null,
    securityManager = null,
    privacyManager = null,
    auditManager = null,
    monitoringManager = null,
    observabilityManager = null,
    eventBus = null,
    logger = console,
    clock = () => new Date()
  } = {}) {
    if (!tenantId) {
      throw new Error('AIKnowledgeFilteringManager requires tenantId');
    }

    this.tenantId = tenantId;
    this.config = Object.freeze({
      enabled: true,
      strictMode: true,
      collectMetrics: true,
      retainHistory: true,
      maxHistorySize: 1000,
      defaultProfile: 'default',
      ...config
    });

    this.registry = registry;
    this.metadataManager = metadataManager;
    this.policyManager = policyManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.auditManager = auditManager;
    this.monitoringManager = monitoringManager;
    this.observabilityManager = observabilityManager;
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;

    this.lifecycleState = 'initialized';

    this.filterProfiles = new Map();
    this.filterPolicies = new Map();
    this.filterHandlers = new Map();
    this.history = [];
    this.metrics = this.#createEmptyMetrics();

    this.#registerDefaultHandlers();
    this.#registerDefaultProfile();
  }

  async start() {
    this.lifecycleState = 'started';
    await this.#emit('aiKnowledge.filtering.started', this.#baseEvent());
    return this.#snapshot();
  }

  async stop() {
    this.lifecycleState = 'stopped';
    await this.#emit('aiKnowledge.filtering.stopped', this.#baseEvent());
    return this.#snapshot();
  }

  registerFilterHandler(type, handler) {
    if (!type || typeof handler !== 'function') {
      throw new Error('Invalid filter handler registration');
    }

    this.filterHandlers.set(type, handler);
    return this;
  }

  registerProfile(profileName, profileDefinition = {}) {
    if (!profileName) {
      throw new Error('Filter profile name is required');
    }

    this.filterProfiles.set(profileName, Object.freeze({
      name: profileName,
      enabled: true,
      criteria: [],
      exclusions: [],
      inclusions: [],
      policyRefs: [],
      metadata: {},
      version: '1.0.0',
      ...profileDefinition
    }));

    return this;
  }

  registerPolicy(policyName, policyDefinition = {}) {
    if (!policyName) {
      throw new Error('Filter policy name is required');
    }

    this.filterPolicies.set(policyName, Object.freeze({
      name: policyName,
      enabled: true,
      conditions: [],
      effect: 'allow',
      metadata: {},
      version: '1.0.0',
      ...policyDefinition
    }));

    return this;
  }

  async filterKnowledgeObjects(objects = [], context = {}) {
    return this.#filterCollection({
      collection: objects,
      collectionType: 'knowledgeObjects',
      context
    });
  }

  async filterRankingResults(results = [], context = {}) {
    return this.#filterCollection({
      collection: results,
      collectionType: 'rankingResults',
      context
    });
  }

  async filterSelectionCandidates(candidates = [], context = {}) {
    return this.#filterCollection({
      collection: candidates,
      collectionType: 'selectionCandidates',
      context
    });
  }

  async #filterCollection({ collection, collectionType, context }) {
    const startedAt = this.clock();

    if (!Array.isArray(collection)) {
      throw new Error(`Expected array for ${collectionType}`);
    }

    if (!this.config.enabled) {
      return this.#buildResult({
        collectionType,
        input: collection,
        output: collection,
        excluded: [],
        context,
        startedAt,
        reason: 'filtering_disabled'
      });
    }

    const resolvedContext = await this.#resolveContext(context);
    const profile = this.#resolveProfile(resolvedContext.profileName);

    await this.#beforeGovernanceHook(collectionType, collection, resolvedContext, profile);

    let output = [];
    const excluded = [];

    for (const item of collection) {
      const decision = await this.#evaluateItem(item, profile, resolvedContext, collectionType);

      if (decision.allowed) {
        output.push(item);
      } else {
        excluded.push({
          item,
          reason: decision.reason,
          rule: decision.rule,
          timestamp: this.clock().toISOString()
        });
      }
    }

    const result = this.#buildResult({
      collectionType,
      input: collection,
      output,
      excluded,
      context: resolvedContext,
      startedAt,
      reason: 'filtered'
    });

    await this.#afterGovernanceHook(result);
    this.#recordHistory(result);
    this.#updateMetrics(result);
    await this.#emit('aiKnowledge.filtering.completed', result.event);

    return result;
  }

  async #evaluateItem(item, profile, context, collectionType) {
    const policiesDecision = await this.#evaluatePolicies(item, profile, context, collectionType);

    if (!policiesDecision.allowed) {
      return policiesDecision;
    }

    for (const inclusion of profile.inclusions || []) {
      const included = await this.#evaluateCondition(item, inclusion, context, collectionType);
      if (included) {
        return { allowed: true, reason: 'explicit_inclusion', rule: inclusion };
      }
    }

    for (const exclusion of profile.exclusions || []) {
      const excluded = await this.#evaluateCondition(item, exclusion, context, collectionType);
      if (excluded) {
        return { allowed: false, reason: 'explicit_exclusion', rule: exclusion };
      }
    }

    for (const criterion of profile.criteria || []) {
      const passed = await this.#evaluateCondition(item, criterion, context, collectionType);
      if (!passed) {
        return { allowed: false, reason: 'criterion_not_matched', rule: criterion };
      }
    }

    return { allowed: true, reason: 'all_filters_passed', rule: null };
  }

  async #evaluatePolicies(item, profile, context, collectionType) {
    const refs = profile.policyRefs || [];

    for (const policyRef of refs) {
      const policy = this.filterPolicies.get(policyRef);

      if (!policy || policy.enabled === false) {
        continue;
      }

      for (const condition of policy.conditions || []) {
        const matched = await this.#evaluateCondition(item, condition, context, collectionType);

        if (matched && policy.effect === 'deny') {
          return {
            allowed: false,
            reason: 'policy_denied',
            rule: policy
          };
        }

        if (!matched && policy.effect === 'require') {
          return {
            allowed: false,
            reason: 'policy_required_condition_not_matched',
            rule: policy
          };
        }
      }
    }

    return { allowed: true, reason: 'policies_passed', rule: null };
  }

  async #evaluateCondition(item, condition, context, collectionType) {
    if (!condition || condition.enabled === false) {
      return true;
    }

    const type = condition.type || 'field';
    const handler = this.filterHandlers.get(type);

    if (!handler) {
      if (this.config.strictMode) {
        throw new Error(`Unknown filter condition type: ${type}`);
      }
      return true;
    }

    return Boolean(await handler({
      item,
      condition,
      context,
      collectionType,
      tenantId: this.tenantId,
      manager: this
    }));
  }

  #registerDefaultHandlers() {
    this.registerFilterHandler('field', ({ item, condition }) => {
      const value = this.#getPath(item, condition.field);
      return this.#compare(value, condition.operator || 'eq', condition.value);
    });

    this.registerFilterHandler('metadata', ({ item, condition }) => {
      const value = this.#getPath(item?.metadata || {}, condition.field);
      return this.#compare(value, condition.operator || 'eq', condition.value);
    });

    this.registerFilterHandler('exists', ({ item, condition }) => {
      return this.#getPath(item, condition.field) !== undefined;
    });

    this.registerFilterHandler('tenant', ({ item, tenantId }) => {
      return !item?.tenantId || item.tenantId === tenantId;
    });

    this.registerFilterHandler('status', ({ item, condition }) => {
      return this.#compare(item?.status, condition.operator || 'in', condition.value);
    });

    this.registerFilterHandler('tags', ({ item, condition }) => {
      const tags = Array.isArray(item?.tags) ? item.tags : [];
      return this.#compare(tags, condition.operator || 'containsAny', condition.value);
    });

    this.registerFilterHandler('custom', async ({ item, condition, context }) => {
      if (typeof condition.predicate !== 'function') {
        if (this.config.strictMode) {
          throw new Error('Custom filter requires predicate function');
        }
        return true;
      }
      return condition.predicate(item, context);
    });
  }

  #registerDefaultProfile() {
    this.registerProfile('default', {
      criteria: [
        { type: 'tenant', enabled: true },
        { type: 'field', field: 'disabled', operator: 'neq', value: true, enabled: true },
        { type: 'field', field: 'deleted', operator: 'neq', value: true, enabled: true }
      ],
      exclusions: [],
      inclusions: [],
      policyRefs: []
    });
  }

  #compare(actual, operator, expected) {
    switch (operator) {
      case 'eq':
        return actual === expected;
      case 'neq':
        return actual !== expected;
      case 'gt':
        return Number(actual) > Number(expected);
      case 'gte':
        return Number(actual) >= Number(expected);
      case 'lt':
        return Number(actual) < Number(expected);
      case 'lte':
        return Number(actual) <= Number(expected);
      case 'in':
        return Array.isArray(expected) && expected.includes(actual);
      case 'notIn':
        return Array.isArray(expected) && !expected.includes(actual);
      case 'contains':
        return Array.isArray(actual)
          ? actual.includes(expected)
          : String(actual ?? '').includes(String(expected));
      case 'containsAny':
        return Array.isArray(actual) && Array.isArray(expected)
          ? expected.some(value => actual.includes(value))
          : false;
      case 'containsAll':
        return Array.isArray(actual) && Array.isArray(expected)
          ? expected.every(value => actual.includes(value))
          : false;
      case 'exists':
        return actual !== undefined && actual !== null;
      case 'notExists':
        return actual === undefined || actual === null;
      case 'regex':
        return new RegExp(expected).test(String(actual ?? ''));
      default:
        if (this.config.strictMode) {
          throw new Error(`Unsupported filter operator: ${operator}`);
        }
        return true;
    }
  }

  #getPath(source, path) {
    if (!path) return source;
    return String(path)
      .split('.')
      .reduce((acc, key) => (acc == null ? undefined : acc[key]), source);
  }

  async #resolveContext(context = {}) {
    return Object.freeze({
      tenantId: this.tenantId,
      profileName: context.profileName || this.config.defaultProfile,
      requestId: context.requestId || this.#createId('filter-request'),
      correlationId: context.correlationId || this.#createId('filter-correlation'),
      actor: context.actor || null,
      source: context.source || 'knowledge-layer',
      timestamp: this.clock().toISOString(),
      metadata: Object.freeze({ ...(context.metadata || {}) })
    });
  }

  #resolveProfile(profileName) {
    const profile = this.filterProfiles.get(profileName);

    if (!profile) {
      throw new Error(`Unknown filter profile: ${profileName}`);
    }

    if (profile.enabled === false) {
      throw new Error(`Filter profile disabled: ${profileName}`);
    }

    return profile;
  }

  async #beforeGovernanceHook(collectionType, collection, context, profile) {
    const payload = {
      tenantId: this.tenantId,
      collectionType,
      inputCount: collection.length,
      context,
      profileName: profile.name,
      timestamp: this.clock().toISOString()
    };

    await this.governanceManager?.beforeKnowledgeFiltering?.(payload);
    await this.complianceManager?.beforeKnowledgeFiltering?.(payload);
    await this.securityManager?.beforeKnowledgeFiltering?.(payload);
    await this.privacyManager?.beforeKnowledgeFiltering?.(payload);
    await this.auditManager?.record?.('AI_KNOWLEDGE_FILTERING_STARTED', payload);
  }

  async #afterGovernanceHook(result) {
    await this.governanceManager?.afterKnowledgeFiltering?.(result);
    await this.complianceManager?.afterKnowledgeFiltering?.(result);
    await this.securityManager?.afterKnowledgeFiltering?.(result);
    await this.privacyManager?.afterKnowledgeFiltering?.(result);
    await this.auditManager?.record?.('AI_KNOWLEDGE_FILTERING_COMPLETED', result.event);
  }

  #buildResult({ collectionType, input, output, excluded, context, startedAt, reason }) {
    const finishedAt = this.clock();
    const durationMs = finishedAt.getTime() - startedAt.getTime();

    return Object.freeze({
      tenantId: this.tenantId,
      collectionType,
      reason,
      inputCount: input.length,
      outputCount: output.length,
      excludedCount: excluded.length,
      output: Object.freeze([...output]),
      excluded: Object.freeze([...excluded]),
      context,
      metrics: Object.freeze({
        durationMs,
        passRate: input.length === 0 ? 1 : output.length / input.length,
        exclusionRate: input.length === 0 ? 0 : excluded.length / input.length
      }),
      event: Object.freeze({
        tenantId: this.tenantId,
        collectionType,
        reason,
        inputCount: input.length,
        outputCount: output.length,
        excludedCount: excluded.length,
        durationMs,
        requestId: context.requestId,
        correlationId: context.correlationId,
        timestamp: finishedAt.toISOString()
      })
    });
  }

  #recordHistory(result) {
    if (!this.config.retainHistory) return;

    this.history.push({
      tenantId: result.tenantId,
      collectionType: result.collectionType,
      inputCount: result.inputCount,
      outputCount: result.outputCount,
      excludedCount: result.excludedCount,
      metrics: result.metrics,
      context: result.context,
      timestamp: this.clock().toISOString()
    });

    if (this.history.length > this.config.maxHistorySize) {
      this.history.shift();
    }
  }

  #updateMetrics(result) {
    if (!this.config.collectMetrics) return;

    this.metrics.totalRuns += 1;
    this.metrics.totalInput += result.inputCount;
    this.metrics.totalOutput += result.outputCount;
    this.metrics.totalExcluded += result.excludedCount;
    this.metrics.totalDurationMs += result.metrics.durationMs;
    this.metrics.lastRunAt = this.clock().toISOString();

    const current = this.metrics.byCollectionType[result.collectionType] || {
      runs: 0,
      input: 0,
      output: 0,
      excluded: 0,
      durationMs: 0
    };

    current.runs += 1;
    current.input += result.inputCount;
    current.output += result.outputCount;
    current.excluded += result.excludedCount;
    current.durationMs += result.metrics.durationMs;

    this.metrics.byCollectionType[result.collectionType] = current;

    this.monitoringManager?.recordMetric?.('aiKnowledge.filtering.inputCount', result.inputCount, result.event);
    this.monitoringManager?.recordMetric?.('aiKnowledge.filtering.outputCount', result.outputCount, result.event);
    this.monitoringManager?.recordMetric?.('aiKnowledge.filtering.excludedCount', result.excludedCount, result.event);
    this.observabilityManager?.trace?.('aiKnowledge.filtering.completed', result.event);
  }

  #createEmptyMetrics() {
    return {
      totalRuns: 0,
      totalInput: 0,
      totalOutput: 0,
      totalExcluded: 0,
      totalDurationMs: 0,
      lastRunAt: null,
      byCollectionType: {}
    };
  }

  async #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      await this.eventBus.emit(eventName, payload);
    }
  }

  #baseEvent() {
    return {
      tenantId: this.tenantId,
      lifecycleState: this.lifecycleState,
      timestamp: this.clock().toISOString()
    };
  }

  #snapshot() {
    return Object.freeze({
      tenantId: this.tenantId,
      lifecycleState: this.lifecycleState,
      profiles: [...this.filterProfiles.keys()],
      policies: [...this.filterPolicies.keys()],
      handlers: [...this.filterHandlers.keys()],
      metrics: this.getMetrics(),
      timestamp: this.clock().toISOString()
    });
  }

  #createId(prefix) {
    return `${prefix}-${this.tenantId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  getMetrics() {
    return Object.freeze(JSON.parse(JSON.stringify(this.metrics)));
  }

  getHistory() {
    return Object.freeze([...this.history]);
  }

  serialize() {
    return Object.freeze({
      component: 'AIKnowledgeFilteringManager',
      version: '1.0.0',
      tenantId: this.tenantId,
      lifecycleState: this.lifecycleState,
      config: this.config,
      profiles: [...this.filterProfiles.values()],
      policies: [...this.filterPolicies.values()],
      metrics: this.getMetrics(),
      history: this.getHistory(),
      serializedAt: this.clock().toISOString()
    });
  }

  static deserialize(payload, dependencies = {}) {
    const manager = new AIKnowledgeFilteringManager({
      tenantId: payload.tenantId,
      config: payload.config,
      ...dependencies
    });

    for (const profile of payload.profiles || []) {
      manager.registerProfile(profile.name, profile);
    }

    for (const policy of payload.policies || []) {
      manager.registerPolicy(policy.name, policy);
    }

    manager.lifecycleState = payload.lifecycleState || 'initialized';
    manager.metrics = payload.metrics || manager.#createEmptyMetrics();
    manager.history = payload.history || [];

    return manager;
  }
}

export default AIKnowledgeFilteringManager;