'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeRankingManager
 *
 * Central Enterprise Ranking Engine for Knowledge Objects.
 *
 * Scope:
 * - Consumes existing scores only
 * - Produces deterministic technical rankings
 * - Does not calculate scores
 * - Does not validate, transform, map, infer, enrich, or mutate Knowledge Objects
 * - Does not use AI, LLM, RAG, embeddings, NLP, semantic search, or vector databases
 */

class AIKnowledgeRankingManager {
  constructor(dependencies = {}) {
    this.managerName = 'AIKnowledgeRankingManager';
    this.managerVersion = '1.0.0';

    this.config = Object.freeze({
      defaultProfileId: dependencies.defaultProfileId || 'default-ranking-profile',
      defaultPolicyId: dependencies.defaultPolicyId || 'default-ranking-policy',
      maxHistorySize: Number.isInteger(dependencies.maxHistorySize)
        ? dependencies.maxHistorySize
        : 500,
      cacheEnabled: dependencies.cacheEnabled !== false,
      cacheTtlMs: Number.isInteger(dependencies.cacheTtlMs)
        ? dependencies.cacheTtlMs
        : 300000
    });

    this.eventBus = dependencies.eventBus || null;
    this.logger = dependencies.logger || console;
    this.governanceManager = dependencies.governanceManager || null;
    this.complianceManager = dependencies.complianceManager || null;
    this.securityManager = dependencies.securityManager || null;
    this.privacyManager = dependencies.privacyManager || null;

    this.rankingProfiles = new Map();
    this.rankingPolicies = new Map();
    this.rankingRules = new Map();
    this.rankingSessions = new Map();
    this.rankingResults = new Map();
    this.rankingHistory = [];
    this.rankingCache = new Map();

    this.metrics = {
      totalRankings: 0,
      successfulRankings: 0,
      failedRankings: 0,
      cachedRankings: 0,
      comparedObjects: 0,
      generatedResults: 0,
      lastExecutionAt: null
    };

    this.registerDefaultProfile();
    this.registerDefaultPolicy();
  }

  registerDefaultProfile() {
    return this.registerRankingProfile({
      id: this.config.defaultProfileId,
      name: 'Default Technical Ranking Profile',
      version: '1.0.0',
      scoreField: 'score',
      direction: 'desc',
      tieBreakers: [
        { field: 'updatedAt', direction: 'desc' },
        { field: 'createdAt', direction: 'desc' },
        { field: 'id', direction: 'asc' }
      ],
      filters: [],
      buckets: [],
      metadata: {
        system: true,
        rankingOnly: true,
        scoreConsumerOnly: true
      }
    });
  }

  registerDefaultPolicy() {
    return this.registerRankingPolicy({
      id: this.config.defaultPolicyId,
      name: 'Default Ranking Policy',
      version: '1.0.0',
      enabled: true,
      allowMissingScores: false,
      missingScorePosition: 'exclude',
      stableOrdering: true,
      includeOriginalObject: false,
      includeScoreSnapshot: true,
      includeRankingMetadata: true,
      metadata: {
        system: true
      }
    });
  }

  registerRankingProfile(profile) {
    this.assertObject(profile, 'rankingProfile');
    this.assertNonEmptyString(profile.id, 'rankingProfile.id');

    const normalizedProfile = Object.freeze({
      id: profile.id,
      name: profile.name || profile.id,
      version: profile.version || '1.0.0',
      scoreField: profile.scoreField || 'score',
      direction: profile.direction === 'asc' ? 'asc' : 'desc',
      tieBreakers: Array.isArray(profile.tieBreakers) ? profile.tieBreakers.slice() : [],
      filters: Array.isArray(profile.filters) ? profile.filters.slice() : [],
      buckets: Array.isArray(profile.buckets) ? profile.buckets.slice() : [],
      categories: Array.isArray(profile.categories) ? profile.categories.slice() : [],
      metadata: Object.freeze({ ...(profile.metadata || {}) }),
      createdAt: profile.createdAt || new Date().toISOString()
    });

    this.rankingProfiles.set(normalizedProfile.id, normalizedProfile);
    this.emitEvent('ranking.profile.registered', normalizedProfile);

    return normalizedProfile;
  }

  registerRankingPolicy(policy) {
    this.assertObject(policy, 'rankingPolicy');
    this.assertNonEmptyString(policy.id, 'rankingPolicy.id');

    const normalizedPolicy = Object.freeze({
      id: policy.id,
      name: policy.name || policy.id,
      version: policy.version || '1.0.0',
      enabled: policy.enabled !== false,
      allowMissingScores: policy.allowMissingScores === true,
      missingScorePosition: policy.missingScorePosition || 'exclude',
      stableOrdering: policy.stableOrdering !== false,
      includeOriginalObject: policy.includeOriginalObject === true,
      includeScoreSnapshot: policy.includeScoreSnapshot !== false,
      includeRankingMetadata: policy.includeRankingMetadata !== false,
      metadata: Object.freeze({ ...(policy.metadata || {}) }),
      createdAt: policy.createdAt || new Date().toISOString()
    });

    this.rankingPolicies.set(normalizedPolicy.id, normalizedPolicy);
    this.emitEvent('ranking.policy.registered', normalizedPolicy);

    return normalizedPolicy;
  }

  registerRankingRule(rule) {
    this.assertObject(rule, 'rankingRule');
    this.assertNonEmptyString(rule.id, 'rankingRule.id');

    const normalizedRule = Object.freeze({
      id: rule.id,
      name: rule.name || rule.id,
      version: rule.version || '1.0.0',
      enabled: rule.enabled !== false,
      priority: Number.isFinite(rule.priority) ? rule.priority : 100,
      comparator: typeof rule.comparator === 'function' ? rule.comparator : null,
      metadata: Object.freeze({ ...(rule.metadata || {}) }),
      createdAt: rule.createdAt || new Date().toISOString()
    });

    this.rankingRules.set(normalizedRule.id, normalizedRule);
    this.emitEvent('ranking.rule.registered', normalizedRule);

    return normalizedRule;
  }

  createRankingSession(context = {}) {
    const sessionId = context.sessionId || this.createId('ranking-session');

    const session = Object.freeze({
      id: sessionId,
      tenantId: context.tenantId || 'default',
      profileId: context.profileId || this.config.defaultProfileId,
      policyId: context.policyId || this.config.defaultPolicyId,
      decisionContext: Object.freeze({ ...(context.decisionContext || {}) }),
      executionContext: Object.freeze({ ...(context.executionContext || {}) }),
      status: 'created',
      createdAt: new Date().toISOString()
    });

    this.rankingSessions.set(session.id, session);
    this.emitEvent('ranking.session.created', session);

    return session;
  }

  rankKnowledgeObjects(knowledgeObjects = [], options = {}) {
    const startedAt = Date.now();
    const session = this.createRankingSession(options);

    this.metrics.totalRankings += 1;
    this.metrics.lastExecutionAt = new Date().toISOString();

    try {
      this.runHooks('beforeRanking', { session, options });

      const profile = this.getRankingProfile(session.profileId);
      const policy = this.getRankingPolicy(session.policyId);

      if (!policy.enabled) {
        throw new Error(`Ranking policy is disabled: ${policy.id}`);
      }

      const cacheKey = this.createCacheKey(knowledgeObjects, profile, policy, options);

      if (this.config.cacheEnabled && this.rankingCache.has(cacheKey)) {
        const cached = this.getCachedResult(cacheKey);
        if (cached) {
          this.metrics.cachedRankings += 1;
          this.emitEvent('ranking.result.cacheHit', cached);
          return cached;
        }
      }

      const eligibleObjects = this.applyTechnicalFilters(
        knowledgeObjects,
        profile,
        policy
      );

      const orderedObjects = eligibleObjects
        .map((item, index) => ({
          object: item,
          originalIndex: index,
          score: this.readScore(item, profile.scoreField)
        }))
        .sort((a, b) => this.compareRankingEntries(a, b, profile, policy));

      const rankedEntries = orderedObjects.map((entry, index) =>
        this.createRankingEntry(entry, index + 1, profile, policy)
      );

      const result = Object.freeze({
        id: this.createId('ranking-result'),
        sessionId: session.id,
        tenantId: session.tenantId,
        profileId: profile.id,
        policyId: policy.id,
        status: 'completed',
        entries: Object.freeze(rankedEntries),
        summary: Object.freeze(this.createSummary(rankedEntries)),
        statistics: Object.freeze(this.createStatistics(rankedEntries)),
        buckets: Object.freeze(this.createBuckets(rankedEntries, profile)),
        groups: Object.freeze(this.createGroups(rankedEntries, profile)),
        metrics: Object.freeze({
          inputCount: knowledgeObjects.length,
          rankedCount: rankedEntries.length,
          excludedCount: knowledgeObjects.length - rankedEntries.length,
          durationMs: Date.now() - startedAt
        }),
        metadata: Object.freeze({
          rankingOnly: true,
          scoreConsumerOnly: true,
          generatedAt: new Date().toISOString(),
          manager: this.managerName,
          managerVersion: this.managerVersion
        })
      });

      this.rankingResults.set(result.id, result);
      this.appendHistory(result);

      if (this.config.cacheEnabled) {
        this.rankingCache.set(cacheKey, {
          expiresAt: Date.now() + this.config.cacheTtlMs,
          result
        });
      }

      this.metrics.successfulRankings += 1;
      this.metrics.generatedResults += 1;
      this.metrics.comparedObjects += knowledgeObjects.length;

      this.runHooks('afterRanking', { session, result });
      this.emitEvent('ranking.result.completed', result);

      return result;
    } catch (error) {
      this.metrics.failedRankings += 1;

      const failure = Object.freeze({
        id: this.createId('ranking-failure'),
        sessionId: session.id,
        status: 'failed',
        error: error.message,
        failedAt: new Date().toISOString()
      });

      this.emitEvent('ranking.result.failed', failure);
      this.logError(error);

      throw error;
    }
  }

  applyTechnicalFilters(knowledgeObjects, profile, policy) {
    if (!Array.isArray(knowledgeObjects)) {
      throw new TypeError('knowledgeObjects must be an array');
    }

    return knowledgeObjects.filter((object) => {
      const score = this.readScore(object, profile.scoreField);

      if (!Number.isFinite(score)) {
        return policy.allowMissingScores && policy.missingScorePosition !== 'exclude';
      }

      for (const filter of profile.filters) {
        if (!this.evaluateFilter(object, filter)) {
          return false;
        }
      }

      return true;
    });
  }

  evaluateFilter(object, filter) {
    if (!filter || typeof filter !== 'object') {
      return true;
    }

    const value = this.readPath(object, filter.field);

    switch (filter.operator) {
      case 'eq':
        return value === filter.value;
      case 'neq':
        return value !== filter.value;
      case 'gt':
        return value > filter.value;
      case 'gte':
        return value >= filter.value;
      case 'lt':
        return value < filter.value;
      case 'lte':
        return value <= filter.value;
      case 'in':
        return Array.isArray(filter.value) && filter.value.includes(value);
      case 'exists':
        return value !== undefined && value !== null;
      default:
        return true;
    }
  }

  compareRankingEntries(a, b, profile, policy) {
    const primary = this.compareValues(
      a.score,
      b.score,
      profile.direction,
      policy
    );

    if (primary !== 0) {
      return primary;
    }

    for (const tieBreaker of profile.tieBreakers) {
      const result = this.compareValues(
        this.readPath(a.object, tieBreaker.field),
        this.readPath(b.object, tieBreaker.field),
        tieBreaker.direction || 'asc',
        policy
      );

      if (result !== 0) {
        return result;
      }
    }

    const ruleComparators = Array.from(this.rankingRules.values())
      .filter((rule) => rule.enabled && rule.comparator)
      .sort((x, y) => x.priority - y.priority);

    for (const rule of ruleComparators) {
      const comparison = rule.comparator(a.object, b.object, {
        profile,
        policy
      });

      if (Number.isFinite(comparison) && comparison !== 0) {
        return comparison;
      }
    }

    return policy.stableOrdering ? a.originalIndex - b.originalIndex : 0;
  }

  compareValues(a, b, direction, policy) {
    const aMissing = a === undefined || a === null || Number.isNaN(a);
    const bMissing = b === undefined || b === null || Number.isNaN(b);

    if (aMissing && bMissing) return 0;

    if (aMissing) {
      return policy.missingScorePosition === 'first' ? -1 : 1;
    }

    if (bMissing) {
      return policy.missingScorePosition === 'first' ? 1 : -1;
    }

    if (a < b) return direction === 'desc' ? 1 : -1;
    if (a > b) return direction === 'desc' ? -1 : 1;

    return 0;
  }

  createRankingEntry(entry, position, profile, policy) {
    const objectId = this.resolveObjectId(entry.object);

    return Object.freeze({
      position,
      objectId,
      score: policy.includeScoreSnapshot ? entry.score : undefined,
      rankingCategory: this.resolveCategory(entry.score, profile),
      rankingMetadata: policy.includeRankingMetadata
        ? Object.freeze({
            originalIndex: entry.originalIndex,
            scoreField: profile.scoreField,
            rankedAt: new Date().toISOString()
          })
        : undefined,
      object: policy.includeOriginalObject ? entry.object : undefined
    });
  }

  createSummary(entries) {
    return {
      totalEntries: entries.length,
      topObjectId: entries[0] ? entries[0].objectId : null,
      lowestObjectId: entries.length ? entries[entries.length - 1].objectId : null,
      generatedAt: new Date().toISOString()
    };
  }

  createStatistics(entries) {
    const scores = entries
      .map((entry) => entry.score)
      .filter((score) => Number.isFinite(score));

    if (!scores.length) {
      return {
        count: entries.length,
        scoredCount: 0,
        minScore: null,
        maxScore: null,
        averageScore: null
      };
    }

    const total = scores.reduce((sum, score) => sum + score, 0);

    return {
      count: entries.length,
      scoredCount: scores.length,
      minScore: Math.min(...scores),
      maxScore: Math.max(...scores),
      averageScore: total / scores.length
    };
  }

  createBuckets(entries, profile) {
    if (!Array.isArray(profile.buckets) || !profile.buckets.length) {
      return [];
    }

    return profile.buckets.map((bucket) => {
      const bucketEntries = entries.filter((entry) => {
        const score = entry.score;
        const min = Number.isFinite(bucket.min) ? bucket.min : -Infinity;
        const max = Number.isFinite(bucket.max) ? bucket.max : Infinity;
        return Number.isFinite(score) && score >= min && score <= max;
      });

      return Object.freeze({
        id: bucket.id,
        name: bucket.name || bucket.id,
        count: bucketEntries.length,
        positions: Object.freeze(bucketEntries.map((entry) => entry.position))
      });
    });
  }

  createGroups(entries, profile) {
    if (!Array.isArray(profile.categories) || !profile.categories.length) {
      return [];
    }

    return profile.categories.map((category) => {
      const groupEntries = entries.filter(
        (entry) => entry.rankingCategory === category.id
      );

      return Object.freeze({
        id: category.id,
        name: category.name || category.id,
        count: groupEntries.length,
        positions: Object.freeze(groupEntries.map((entry) => entry.position))
      });
    });
  }

  resolveCategory(score, profile) {
    if (!Number.isFinite(score)) {
      return 'unscored';
    }

    const category = profile.categories.find((item) => {
      const min = Number.isFinite(item.min) ? item.min : -Infinity;
      const max = Number.isFinite(item.max) ? item.max : Infinity;
      return score >= min && score <= max;
    });

    return category ? category.id : 'default';
  }

  compareKnowledgeObjects(leftObject, rightObject, options = {}) {
    const result = this.rankKnowledgeObjects([leftObject, rightObject], options);

    return Object.freeze({
      winner: result.entries[0] || null,
      loser: result.entries[1] || null,
      resultId: result.id,
      comparedAt: new Date().toISOString()
    });
  }

  queryRankingResult(resultId) {
    this.assertNonEmptyString(resultId, 'resultId');
    return this.rankingResults.get(resultId) || null;
  }

  listRankingResults(filter = {}) {
    return Array.from(this.rankingResults.values()).filter((result) => {
      if (filter.tenantId && result.tenantId !== filter.tenantId) return false;
      if (filter.profileId && result.profileId !== filter.profileId) return false;
      if (filter.policyId && result.policyId !== filter.policyId) return false;
      if (filter.status && result.status !== filter.status) return false;
      return true;
    });
  }

  getRankingProfile(profileId) {
    const profile = this.rankingProfiles.get(profileId);
    if (!profile) {
      throw new Error(`Ranking profile not found: ${profileId}`);
    }
    return profile;
  }

  getRankingPolicy(policyId) {
    const policy = this.rankingPolicies.get(policyId);
    if (!policy) {
      throw new Error(`Ranking policy not found: ${policyId}`);
    }
    return policy;
  }

  getMetrics() {
    return Object.freeze({ ...this.metrics });
  }

  getHistory() {
    return Object.freeze(this.rankingHistory.slice());
  }

  clearExpiredCache() {
    const now = Date.now();

    for (const [key, value] of this.rankingCache.entries()) {
      if (value.expiresAt <= now) {
        this.rankingCache.delete(key);
      }
    }

    return this.rankingCache.size;
  }

  appendHistory(result) {
    this.rankingHistory.push({
      resultId: result.id,
      sessionId: result.sessionId,
      tenantId: result.tenantId,
      profileId: result.profileId,
      policyId: result.policyId,
      rankedCount: result.entries.length,
      createdAt: result.metadata.generatedAt
    });

    if (this.rankingHistory.length > this.config.maxHistorySize) {
      this.rankingHistory.shift();
    }
  }

  readScore(object, scoreField) {
    return this.readPath(object, scoreField);
  }

  readPath(object, path) {
    if (!object || !path) {
      return undefined;
    }

    return String(path)
      .split('.')
      .reduce((current, key) => {
        if (current === undefined || current === null) {
          return undefined;
        }
        return current[key];
      }, object);
  }

  resolveObjectId(object) {
    return (
      object?.id ||
      object?.knowledgeObjectId ||
      object?.metadata?.id ||
      object?.metadata?.knowledgeObjectId ||
      null
    );
  }

  createCacheKey(objects, profile, policy, options) {
    const ids = objects.map((object) => this.resolveObjectId(object)).join('|');

    return [
      profile.id,
      profile.version,
      policy.id,
      policy.version,
      options.tenantId || 'default',
      ids
    ].join('::');
  }

  getCachedResult(cacheKey) {
    const cached = this.rankingCache.get(cacheKey);

    if (!cached) {
      return null;
    }

    if (cached.expiresAt <= Date.now()) {
      this.rankingCache.delete(cacheKey);
      return null;
    }

    return cached.result;
  }

  runHooks(hookName, payload) {
    const hooks = [
      this.governanceManager,
      this.complianceManager,
      this.securityManager,
      this.privacyManager
    ];

    for (const hook of hooks) {
      if (hook && typeof hook[hookName] === 'function') {
        hook[hookName](payload);
      }
    }
  }

  emitEvent(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, payload);
    }
  }

  logError(error) {
    if (this.logger && typeof this.logger.error === 'function') {
      this.logger.error(`[${this.managerName}] ${error.message}`, error);
    }
  }

  createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object`);
    }
  }

  assertNonEmptyString(value, name) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  serialize() {
    return Object.freeze({
      managerName: this.managerName,
      managerVersion: this.managerVersion,
      config: this.config,
      profiles: Array.from(this.rankingProfiles.values()),
      policies: Array.from(this.rankingPolicies.values()),
      rules: Array.from(this.rankingRules.values()).map((rule) => ({
        id: rule.id,
        name: rule.name,
        version: rule.version,
        enabled: rule.enabled,
        priority: rule.priority,
        metadata: rule.metadata,
        createdAt: rule.createdAt
      })),
      metrics: this.getMetrics(),
      history: this.getHistory()
    });
  }
}

module.exports = AIKnowledgeRankingManager;