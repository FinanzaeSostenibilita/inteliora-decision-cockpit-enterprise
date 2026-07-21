/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeSelectionManager.js
 *
 * Role:
 * Central technical Selection Engine for Knowledge Objects and already-ranked results.
 *
 * Boundaries:
 * - Does not execute AI logic
 * - Does not call LLMs
 * - Does not use prompts, RAG, embeddings, vector databases, NLP or semantic search
 * - Does not calculate scores
 * - Does not perform primary ranking
 * - Does not validate schemas
 * - Does not transform or map Knowledge Objects
 * - Does not mutate Knowledge Objects
 * - Does not contain business logic
 */

'use strict';

class AIKnowledgeSelectionManager {
  constructor(dependencies = {}, configuration = {}) {
    this.dependencies = Object.freeze({
      eventBus: dependencies.eventBus || null,
      logger: dependencies.logger || console,
      governanceManager: dependencies.governanceManager || null,
      complianceManager: dependencies.complianceManager || null,
      securityManager: dependencies.securityManager || null,
      privacyManager: dependencies.privacyManager || null,
      cacheManager: dependencies.cacheManager || null,
      clock: dependencies.clock || (() => new Date())
    });

    this.configuration = Object.freeze({
      managerName: 'AIKnowledgeSelectionManager',
      version: '2.0.0',
      defaultTopN: configuration.defaultTopN ?? 10,
      defaultCandidateLimit: configuration.defaultCandidateLimit ?? 100,
      defaultFinalLimit: configuration.defaultFinalLimit ?? 25,
      defaultMinimumScore: configuration.defaultMinimumScore ?? null,
      enableEvents: configuration.enableEvents ?? true,
      enableHistory: configuration.enableHistory ?? true,
      enableCacheMetadata: configuration.enableCacheMetadata ?? true,
      maxHistorySize: configuration.maxHistorySize ?? 500,
      strictMode: configuration.strictMode ?? true,
      tenantIsolation: configuration.tenantIsolation ?? true,
      ...configuration
    });

    this.selectionProfiles = new Map();
    this.selectionPolicies = new Map();
    this.selectionRules = new Map();
    this.selectionSessions = new Map();
    this.selectionHistory = [];
    this.selectionCacheMetadata = new Map();

    this.status = {
      initialized: true,
      active: true,
      lastExecutionAt: null,
      totalSelections: 0,
      totalFailures: 0
    };
  }

  registerSelectionProfile(profile) {
    this.#assertObject(profile, 'Selection profile');
    this.#assertNonEmptyString(profile.id, 'Selection profile id');

    const normalizedProfile = Object.freeze({
      id: profile.id,
      name: profile.name || profile.id,
      description: profile.description || '',
      topN: profile.topN ?? this.configuration.defaultTopN,
      candidateLimit: profile.candidateLimit ?? this.configuration.defaultCandidateLimit,
      finalLimit: profile.finalLimit ?? this.configuration.defaultFinalLimit,
      minimumScore: profile.minimumScore ?? this.configuration.defaultMinimumScore,
      filters: Array.isArray(profile.filters) ? profile.filters : [],
      inclusions: Array.isArray(profile.inclusions) ? profile.inclusions : [],
      exclusions: Array.isArray(profile.exclusions) ? profile.exclusions : [],
      constraints: Array.isArray(profile.constraints) ? profile.constraints : [],
      fallbackPolicyId: profile.fallbackPolicyId || null,
      policyIds: Array.isArray(profile.policyIds) ? profile.policyIds : [],
      metadata: Object.freeze({ ...(profile.metadata || {}) }),
      createdAt: this.#nowIso()
    });

    this.selectionProfiles.set(normalizedProfile.id, normalizedProfile);
    this.#emit('selection.profile.registered', { profileId: normalizedProfile.id });

    return normalizedProfile;
  }

  registerSelectionPolicy(policy) {
    this.#assertObject(policy, 'Selection policy');
    this.#assertNonEmptyString(policy.id, 'Selection policy id');

    const normalizedPolicy = Object.freeze({
      id: policy.id,
      name: policy.name || policy.id,
      description: policy.description || '',
      rules: Array.isArray(policy.rules) ? policy.rules : [],
      fallback: policy.fallback || null,
      metadata: Object.freeze({ ...(policy.metadata || {}) }),
      createdAt: this.#nowIso()
    });

    this.selectionPolicies.set(normalizedPolicy.id, normalizedPolicy);
    this.#emit('selection.policy.registered', { policyId: normalizedPolicy.id });

    return normalizedPolicy;
  }

  registerSelectionRule(rule) {
    this.#assertObject(rule, 'Selection rule');
    this.#assertNonEmptyString(rule.id, 'Selection rule id');

    if (typeof rule.predicate !== 'function') {
      throw new TypeError('Selection rule predicate must be a function');
    }

    const normalizedRule = Object.freeze({
      id: rule.id,
      name: rule.name || rule.id,
      description: rule.description || '',
      predicate: rule.predicate,
      metadata: Object.freeze({ ...(rule.metadata || {}) }),
      createdAt: this.#nowIso()
    });

    this.selectionRules.set(normalizedRule.id, normalizedRule);
    this.#emit('selection.rule.registered', { ruleId: normalizedRule.id });

    return normalizedRule;
  }

  createSelectionSession(context = {}) {
    this.#assertObject(context, 'Selection context');

    const sessionId = context.sessionId || this.#createId('selection-session');

    const session = Object.freeze({
      id: sessionId,
      tenantId: context.tenantId || 'default',
      executionId: context.executionId || this.#createId('selection-execution'),
      decisionContext: Object.freeze({ ...(context.decisionContext || {}) }),
      metadata: Object.freeze({ ...(context.metadata || {}) }),
      createdAt: this.#nowIso(),
      status: 'created'
    });

    this.selectionSessions.set(sessionId, session);
    this.#emit('selection.session.created', { sessionId, tenantId: session.tenantId });

    return session;
  }

  select(input = {}) {
    const startedAt = this.#nowIso();

    try {
      this.#assertObject(input, 'Selection input');

      const session = input.session || this.createSelectionSession(input.context || {});
      const profile = this.#resolveProfile(input.profileId, input.profile);
      const rankingResults = this.#normalizeRankingResults(input.rankingResults || input.items || []);
      const selectionContext = this.#buildSelectionContext(input, session, profile);

      this.#runHooks('beforeSelection', selectionContext);

      const candidates = this.#buildCandidates(rankingResults, selectionContext);
      const filteredCandidates = this.#applySelectionFilters(candidates, selectionContext);
      const constrainedCandidates = this.#applySelectionConstraints(filteredCandidates, selectionContext);
      const includedCandidates = this.#applyInclusions(constrainedCandidates, selectionContext);
      const excludedCandidates = this.#applyExclusions(includedCandidates, selectionContext);
      const shortlist = this.#buildShortlist(excludedCandidates, selectionContext);
      const finalSet = this.#buildFinalSet(shortlist, selectionContext);
      const fallbackSet = finalSet.length > 0 ? [] : this.#buildFallbackSet(candidates, selectionContext);
      const selectionViews = this.#buildSelectionViews({
        candidates,
        filteredCandidates,
        constrainedCandidates,
        shortlist,
        finalSet,
        fallbackSet
      });

      const completedAt = this.#nowIso();

      const result = Object.freeze({
        selectionId: this.#createId('knowledge-selection'),
        sessionId: session.id,
        tenantId: session.tenantId,
        profileId: profile.id,
        status: 'completed',
        candidates,
        shortlist,
        finalSet,
        fallbackSet,
        activeSet: finalSet.length > 0 ? finalSet : fallbackSet,
        views: selectionViews,
        statistics: this.#calculateStatistics({
          candidates,
          filteredCandidates,
          constrainedCandidates,
          shortlist,
          finalSet,
          fallbackSet
        }),
        metrics: this.#calculateMetrics({
          candidates,
          shortlist,
          finalSet,
          fallbackSet
        }),
        summary: this.#buildSummary({
          candidates,
          shortlist,
          finalSet,
          fallbackSet
        }),
        startedAt,
        completedAt,
        metadata: Object.freeze({
          rankingAware: true,
          scoreAware: true,
          selectionOnly: true,
          primaryRankingPerformed: false,
          scoreCalculated: false,
          knowledgeObjectsMutated: false
        })
      });

      this.status.lastExecutionAt = completedAt;
      this.status.totalSelections += 1;

      this.#recordHistory(result);
      this.#recordCacheMetadata(result);
      this.#runHooks('afterSelection', result);
      this.#emit('selection.completed', {
        selectionId: result.selectionId,
        sessionId: result.sessionId,
        selectedCount: result.activeSet.length
      });

      return result;
    } catch (error) {
      this.status.totalFailures += 1;

      const failure = Object.freeze({
        status: 'failed',
        startedAt,
        failedAt: this.#nowIso(),
        error: {
          name: error.name,
          message: error.message
        }
      });

      this.#emit('selection.failed', failure);
      throw error;
    }
  }

  selectTopN(rankingResults = [], options = {}) {
    return this.select({
      rankingResults,
      profile: {
        id: options.profileId || 'top-n-selection',
        topN: options.topN ?? this.configuration.defaultTopN,
        finalLimit: options.topN ?? this.configuration.defaultTopN,
        minimumScore: options.minimumScore ?? this.configuration.defaultMinimumScore,
        filters: options.filters || [],
        inclusions: options.inclusions || [],
        exclusions: options.exclusions || [],
        constraints: options.constraints || []
      },
      context: options.context || {}
    });
  }

  selectCandidates(rankingResults = [], options = {}) {
    return this.select({
      rankingResults,
      profile: {
        id: options.profileId || 'candidate-selection',
        candidateLimit: options.limit ?? this.configuration.defaultCandidateLimit,
        finalLimit: options.limit ?? this.configuration.defaultCandidateLimit,
        minimumScore: options.minimumScore ?? null
      },
      context: options.context || {}
    });
  }

  selectShortlist(rankingResults = [], options = {}) {
    return this.select({
      rankingResults,
      profile: {
        id: options.profileId || 'shortlist-selection',
        topN: options.topN ?? this.configuration.defaultTopN,
        finalLimit: options.finalLimit ?? this.configuration.defaultFinalLimit,
        minimumScore: options.minimumScore ?? this.configuration.defaultMinimumScore,
        filters: options.filters || [],
        exclusions: options.exclusions || []
      },
      context: options.context || {}
    });
  }

  getSelectionProfile(profileId) {
    return this.selectionProfiles.get(profileId) || null;
  }

  getSelectionPolicy(policyId) {
    return this.selectionPolicies.get(policyId) || null;
  }

  getSelectionRule(ruleId) {
    return this.selectionRules.get(ruleId) || null;
  }

  getSelectionSession(sessionId) {
    return this.selectionSessions.get(sessionId) || null;
  }

  getSelectionHistory() {
    return Object.freeze([...this.selectionHistory]);
  }

  getSelectionStatistics() {
    return Object.freeze({
      registeredProfiles: this.selectionProfiles.size,
      registeredPolicies: this.selectionPolicies.size,
      registeredRules: this.selectionRules.size,
      activeSessions: this.selectionSessions.size,
      totalSelections: this.status.totalSelections,
      totalFailures: this.status.totalFailures,
      lastExecutionAt: this.status.lastExecutionAt
    });
  }

  serialize() {
    return JSON.stringify({
      configuration: this.configuration,
      status: this.status,
      profiles: [...this.selectionProfiles.values()].map(this.#withoutFunctions),
      policies: [...this.selectionPolicies.values()].map(this.#withoutFunctions),
      sessions: [...this.selectionSessions.values()],
      history: this.selectionHistory.map(this.#withoutFunctions)
    });
  }

  healthCheck() {
    return Object.freeze({
      manager: this.configuration.managerName,
      version: this.configuration.version,
      initialized: this.status.initialized,
      active: this.status.active,
      profiles: this.selectionProfiles.size,
      policies: this.selectionPolicies.size,
      rules: this.selectionRules.size,
      sessions: this.selectionSessions.size,
      historySize: this.selectionHistory.length,
      lastExecutionAt: this.status.lastExecutionAt
    });
  }

  #resolveProfile(profileId, inlineProfile) {
    if (profileId) {
      const profile = this.selectionProfiles.get(profileId);
      if (!profile) {
        throw new Error(`Selection profile not found: ${profileId}`);
      }
      return profile;
    }

    if (inlineProfile) {
      return {
        id: inlineProfile.id || 'inline-selection-profile',
        name: inlineProfile.name || inlineProfile.id || 'Inline Selection Profile',
        topN: inlineProfile.topN ?? this.configuration.defaultTopN,
        candidateLimit: inlineProfile.candidateLimit ?? this.configuration.defaultCandidateLimit,
        finalLimit: inlineProfile.finalLimit ?? this.configuration.defaultFinalLimit,
        minimumScore: inlineProfile.minimumScore ?? this.configuration.defaultMinimumScore,
        filters: Array.isArray(inlineProfile.filters) ? inlineProfile.filters : [],
        inclusions: Array.isArray(inlineProfile.inclusions) ? inlineProfile.inclusions : [],
        exclusions: Array.isArray(inlineProfile.exclusions) ? inlineProfile.exclusions : [],
        constraints: Array.isArray(inlineProfile.constraints) ? inlineProfile.constraints : [],
        fallbackPolicyId: inlineProfile.fallbackPolicyId || null,
        policyIds: Array.isArray(inlineProfile.policyIds) ? inlineProfile.policyIds : [],
        metadata: Object.freeze({ ...(inlineProfile.metadata || {}) })
      };
    }

    return {
      id: 'default-selection-profile',
      name: 'Default Selection Profile',
      topN: this.configuration.defaultTopN,
      candidateLimit: this.configuration.defaultCandidateLimit,
      finalLimit: this.configuration.defaultFinalLimit,
      minimumScore: this.configuration.defaultMinimumScore,
      filters: [],
      inclusions: [],
      exclusions: [],
      constraints: [],
      fallbackPolicyId: null,
      policyIds: [],
      metadata: Object.freeze({})
    };
  }

  #normalizeRankingResults(results) {
    if (!Array.isArray(results)) {
      throw new TypeError('Ranking results must be an array');
    }

    return results.map((entry, index) => {
      this.#assertObject(entry, `Ranking result at index ${index}`);

      const knowledgeObject = entry.knowledgeObject || entry.object || entry.item || entry;

      return Object.freeze({
        selectionCandidateId: entry.selectionCandidateId || this.#createId('selection-candidate'),
        knowledgeObject,
        rankingPosition: Number.isFinite(entry.rankingPosition) ? entry.rankingPosition : index + 1,
        rankingScore: Number.isFinite(entry.rankingScore) ? entry.rankingScore : null,
        score: Number.isFinite(entry.score) ? entry.score : entry.rankingScore ?? null,
        sourceRankingId: entry.sourceRankingId || entry.rankingId || null,
        metadata: Object.freeze({ ...(entry.metadata || {}) })
      });
    });
  }

  #buildSelectionContext(input, session, profile) {
    return Object.freeze({
      session,
      profile,
      tenantId: session.tenantId,
      executionId: session.executionId,
      context: Object.freeze({ ...(input.context || {}) }),
      options: Object.freeze({ ...(input.options || {}) }),
      createdAt: this.#nowIso()
    });
  }

  #buildCandidates(rankingResults, selectionContext) {
    const limit = selectionContext.profile.candidateLimit;

    return rankingResults
      .slice(0, limit)
      .map((candidate, index) => Object.freeze({
        ...candidate,
        selectionIndex: index + 1,
        selected: false,
        excluded: false,
        included: false
      }));
  }

  #applySelectionFilters(candidates, selectionContext) {
    const minimumScore = selectionContext.profile.minimumScore;

    let filtered = candidates;

    if (Number.isFinite(minimumScore)) {
      filtered = filtered.filter(candidate => {
        if (!Number.isFinite(candidate.score)) return false;
        return candidate.score >= minimumScore;
      });
    }

    for (const filter of selectionContext.profile.filters) {
      filtered = filtered.filter(candidate => this.#evaluateSelector(filter, candidate, selectionContext));
    }

    for (const policyId of selectionContext.profile.policyIds) {
      const policy = this.selectionPolicies.get(policyId);
      if (!policy) continue;

      for (const ruleId of policy.rules) {
        const rule = this.selectionRules.get(ruleId);
        if (!rule) continue;

        filtered = filtered.filter(candidate => rule.predicate(candidate, selectionContext) === true);
      }
    }

    return filtered;
  }

  #applySelectionConstraints(candidates, selectionContext) {
    let constrained = candidates;

    for (const constraint of selectionContext.profile.constraints) {
      constrained = constrained.filter(candidate => this.#evaluateSelector(constraint, candidate, selectionContext));
    }

    return constrained;
  }

  #applyInclusions(candidates, selectionContext) {
    if (!selectionContext.profile.inclusions.length) {
      return candidates;
    }

    const included = new Map(candidates.map(candidate => [candidate.selectionCandidateId, candidate]));

    for (const inclusion of selectionContext.profile.inclusions) {
      for (const candidate of candidates) {
        if (this.#evaluateSelector(inclusion, candidate, selectionContext)) {
          included.set(candidate.selectionCandidateId, Object.freeze({
            ...candidate,
            included: true
          }));
        }
      }
    }

    return [...included.values()];
  }

  #applyExclusions(candidates, selectionContext) {
    if (!selectionContext.profile.exclusions.length) {
      return candidates;
    }

    return candidates.filter(candidate => {
      return !selectionContext.profile.exclusions.some(exclusion =>
        this.#evaluateSelector(exclusion, candidate, selectionContext)
      );
    });
  }

  #buildShortlist(candidates, selectionContext) {
    return candidates
      .slice(0, selectionContext.profile.topN)
      .map(candidate => Object.freeze({
        ...candidate,
        selected: true,
        selectionStage: 'shortlist'
      }));
  }

  #buildFinalSet(shortlist, selectionContext) {
    return shortlist
      .slice(0, selectionContext.profile.finalLimit)
      .map(candidate => Object.freeze({
        ...candidate,
        selectionStage: 'final'
      }));
  }

  #buildFallbackSet(candidates, selectionContext) {
    const fallbackPolicyId = selectionContext.profile.fallbackPolicyId;

    if (fallbackPolicyId) {
      const policy = this.selectionPolicies.get(fallbackPolicyId);

      if (policy && Number.isFinite(policy.fallback?.limit)) {
        return candidates.slice(0, policy.fallback.limit).map(candidate => Object.freeze({
          ...candidate,
          selected: true,
          selectionStage: 'fallback'
        }));
      }
    }

    return candidates.slice(0, 1).map(candidate => Object.freeze({
      ...candidate,
      selected: true,
      selectionStage: 'fallback'
    }));
  }

  #buildSelectionViews(sets) {
    return Object.freeze({
      candidateView: Object.freeze([...sets.candidates]),
      filteredView: Object.freeze([...sets.filteredCandidates]),
      constrainedView: Object.freeze([...sets.constrainedCandidates]),
      shortlistView: Object.freeze([...sets.shortlist]),
      finalView: Object.freeze([...sets.finalSet]),
      fallbackView: Object.freeze([...sets.fallbackSet])
    });
  }

  #calculateStatistics(sets) {
    return Object.freeze({
      candidateCount: sets.candidates.length,
      filteredCount: sets.filteredCandidates.length,
      constrainedCount: sets.constrainedCandidates.length,
      shortlistCount: sets.shortlist.length,
      finalCount: sets.finalSet.length,
      fallbackCount: sets.fallbackSet.length
    });
  }

  #calculateMetrics(sets) {
    const activeSet = sets.finalSet.length > 0 ? sets.finalSet : sets.fallbackSet;

    return Object.freeze({
      selectionRatio: sets.candidates.length === 0 ? 0 : activeSet.length / sets.candidates.length,
      averageScore: this.#average(activeSet.map(item => item.score).filter(Number.isFinite)),
      highestScore: this.#max(activeSet.map(item => item.score).filter(Number.isFinite)),
      lowestScore: this.#min(activeSet.map(item => item.score).filter(Number.isFinite)),
      rankingPositions: Object.freeze(activeSet.map(item => item.rankingPosition))
    });
  }

  #buildSummary(sets) {
    const activeSet = sets.finalSet.length > 0 ? sets.finalSet : sets.fallbackSet;

    return Object.freeze({
      selectedObjects: activeSet.length,
      usedFallback: sets.finalSet.length === 0 && sets.fallbackSet.length > 0,
      selectionSource: sets.finalSet.length > 0 ? 'finalSet' : 'fallbackSet',
      emptySelection: activeSet.length === 0
    });
  }

  #evaluateSelector(selector, candidate, selectionContext) {
    if (typeof selector === 'function') {
      return selector(candidate, selectionContext) === true;
    }

    if (typeof selector === 'string') {
      const rule = this.selectionRules.get(selector);
      return rule ? rule.predicate(candidate, selectionContext) === true : true;
    }

    if (selector && typeof selector === 'object') {
      const field = selector.field;
      const operator = selector.operator || 'equals';
      const expected = selector.value;
      const actual = this.#readPath(candidate, field);

      switch (operator) {
        case 'equals':
          return actual === expected;
        case 'notEquals':
          return actual !== expected;
        case 'gte':
          return Number(actual) >= Number(expected);
        case 'gt':
          return Number(actual) > Number(expected);
        case 'lte':
          return Number(actual) <= Number(expected);
        case 'lt':
          return Number(actual) < Number(expected);
        case 'in':
          return Array.isArray(expected) && expected.includes(actual);
        case 'notIn':
          return Array.isArray(expected) && !expected.includes(actual);
        case 'exists':
          return actual !== undefined && actual !== null;
        default:
          if (this.configuration.strictMode) {
            throw new Error(`Unsupported selection operator: ${operator}`);
          }
          return true;
      }
    }

    return true;
  }

  #runHooks(hookName, payload) {
    const hookManagers = [
      this.dependencies.governanceManager,
      this.dependencies.complianceManager,
      this.dependencies.securityManager,
      this.dependencies.privacyManager
    ];

    for (const manager of hookManagers) {
      const hook = manager?.[hookName];
      if (typeof hook === 'function') {
        hook.call(manager, payload);
      }
    }
  }

  #recordHistory(result) {
    if (!this.configuration.enableHistory) return;

    this.selectionHistory.push(result);

    if (this.selectionHistory.length > this.configuration.maxHistorySize) {
      this.selectionHistory.shift();
    }
  }

  #recordCacheMetadata(result) {
    if (!this.configuration.enableCacheMetadata) return;

    this.selectionCacheMetadata.set(result.selectionId, Object.freeze({
      selectionId: result.selectionId,
      sessionId: result.sessionId,
      tenantId: result.tenantId,
      createdAt: result.completedAt,
      selectedCount: result.activeSet.length,
      cacheable: true
    }));
  }

  #emit(eventName, payload) {
    if (!this.configuration.enableEvents) return;

    if (this.dependencies.eventBus && typeof this.dependencies.eventBus.emit === 'function') {
      this.dependencies.eventBus.emit(eventName, payload);
      return;
    }

    if (this.dependencies.logger && typeof this.dependencies.logger.debug === 'function') {
      this.dependencies.logger.debug(`[${this.configuration.managerName}] ${eventName}`, payload);
    }
  }

  #readPath(source, path) {
    if (!path || typeof path !== 'string') return undefined;

    return path.split('.').reduce((current, key) => {
      if (current === undefined || current === null) return undefined;
      return current[key];
    }, source);
  }

  #average(values) {
    if (!values.length) return null;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  #max(values) {
    return values.length ? Math.max(...values) : null;
  }

  #min(values) {
    return values.length ? Math.min(...values) : null;
  }

  #nowIso() {
    return this.dependencies.clock().toISOString();
  }

  #createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #assertObject(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object`);
    }
  }

  #assertNonEmptyString(value, label) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new TypeError(`${label} must be a non-empty string`);
    }
  }

  #withoutFunctions(value) {
    return JSON.parse(JSON.stringify(value, (_, entryValue) => {
      if (typeof entryValue === 'function') {
        return '[Function]';
      }
      return entryValue;
    }));
  }
}

module.exports = AIKnowledgeSelectionManager;