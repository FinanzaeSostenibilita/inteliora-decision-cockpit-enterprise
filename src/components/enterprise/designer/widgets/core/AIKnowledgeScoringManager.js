// src/components/enterprise/ai/core/AIKnowledgeScoringManager.js

'use strict';

class AIKnowledgeScoringManager {
  constructor({
    registryManager = null,
    metadataManager = null,
    qualityManager = null,
    governanceManager = null,
    complianceManager = null,
    securityManager = null,
    privacyManager = null,
    auditManager = null,
    monitoringManager = null,
    observabilityManager = null,
    configuration = {}
  } = {}) {
    this.registryManager = registryManager;
    this.metadataManager = metadataManager;
    this.qualityManager = qualityManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.auditManager = auditManager;
    this.monitoringManager = monitoringManager;
    this.observabilityManager = observabilityManager;

    this.configuration = Object.freeze({
      version: '1.0.0',
      defaultTenantId: 'default',
      defaultProfileId: 'standard',
      scoreScale: { min: 0, max: 100 },
      cacheEnabled: true,
      cacheTtlMs: 300000,
      historyLimit: 1000,
      strictMode: true,
      ...configuration
    });

    this.profiles = new Map();
    this.rules = new Map();
    this.policies = new Map();
    this.thresholds = new Map();
    this.sessions = new Map();
    this.results = new Map();
    this.history = [];
    this.cache = new Map();
    this.events = [];

    this._initializeDefaultProfiles();
    this._initializeDefaultThresholds();
  }

  _initializeDefaultProfiles() {
    this.registerProfile({
      id: 'standard',
      name: 'Standard Knowledge Scoring Profile',
      description: 'Default technical scoring profile for Knowledge Layer objects.',
      weights: {
        quality: 0.35,
        completeness: 0.2,
        consistency: 0.15,
        freshness: 0.1,
        reliability: 0.1,
        governance: 0.05,
        compliance: 0.03,
        security: 0.01,
        privacy: 0.01
      },
      normalization: 'weighted-average',
      classification: 'standard-bands',
      active: true
    });
  }

  _initializeDefaultThresholds() {
    this.registerThresholdSet({
      id: 'standard-bands',
      bands: [
        { id: 'critical', label: 'Critical', min: 0, max: 39.999 },
        { id: 'weak', label: 'Weak', min: 40, max: 59.999 },
        { id: 'adequate', label: 'Adequate', min: 60, max: 74.999 },
        { id: 'strong', label: 'Strong', min: 75, max: 89.999 },
        { id: 'excellent', label: 'Excellent', min: 90, max: 100 }
      ]
    });
  }

  registerProfile(profile) {
    this._assertObject(profile, 'profile');
    this._assertString(profile.id, 'profile.id');
    this._assertObject(profile.weights, 'profile.weights');

    const totalWeight = Object.values(profile.weights).reduce((sum, value) => sum + this._toFiniteNumber(value, 0), 0);

    if (totalWeight <= 0) {
      throw new Error('Score profile weights must have a positive total value.');
    }

    const normalizedProfile = Object.freeze({
      ...profile,
      weights: Object.freeze({ ...profile.weights }),
      active: profile.active !== false,
      createdAt: profile.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    this.profiles.set(profile.id, normalizedProfile);
    this._emitEvent('score.profile.registered', { profileId: profile.id });

    return normalizedProfile;
  }

  registerRule(rule) {
    this._assertObject(rule, 'rule');
    this._assertString(rule.id, 'rule.id');

    const normalizedRule = Object.freeze({
      id: rule.id,
      name: rule.name || rule.id,
      metric: rule.metric || null,
      min: this._toNullableNumber(rule.min),
      max: this._toNullableNumber(rule.max),
      weight: this._toFiniteNumber(rule.weight, 1),
      active: rule.active !== false,
      metadata: Object.freeze({ ...(rule.metadata || {}) }),
      createdAt: rule.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    this.rules.set(rule.id, normalizedRule);
    this._emitEvent('score.rule.registered', { ruleId: rule.id });

    return normalizedRule;
  }

  registerPolicy(policy) {
    this._assertObject(policy, 'policy');
    this._assertString(policy.id, 'policy.id');

    const normalizedPolicy = Object.freeze({
      ...policy,
      active: policy.active !== false,
      createdAt: policy.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    this.policies.set(policy.id, normalizedPolicy);
    this._emitEvent('score.policy.registered', { policyId: policy.id });

    return normalizedPolicy;
  }

  registerThresholdSet(thresholdSet) {
    this._assertObject(thresholdSet, 'thresholdSet');
    this._assertString(thresholdSet.id, 'thresholdSet.id');

    if (!Array.isArray(thresholdSet.bands) || thresholdSet.bands.length === 0) {
      throw new Error('thresholdSet.bands must be a non-empty array.');
    }

    const bands = thresholdSet.bands.map((band) => Object.freeze({
      id: band.id,
      label: band.label || band.id,
      min: this._toFiniteNumber(band.min, 0),
      max: this._toFiniteNumber(band.max, 100)
    }));

    const normalizedThresholdSet = Object.freeze({
      id: thresholdSet.id,
      bands: Object.freeze(bands),
      createdAt: thresholdSet.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    this.thresholds.set(thresholdSet.id, normalizedThresholdSet);
    this._emitEvent('score.thresholds.registered', { thresholdSetId: thresholdSet.id });

    return normalizedThresholdSet;
  }

  createSession(context = {}) {
    const sessionId = context.sessionId || this._createId('score-session');

    const session = Object.freeze({
      id: sessionId,
      tenantId: context.tenantId || this.configuration.defaultTenantId,
      profileId: context.profileId || this.configuration.defaultProfileId,
      decisionContext: Object.freeze({ ...(context.decisionContext || {}) }),
      executionContext: Object.freeze({ ...(context.executionContext || {}) }),
      status: 'active',
      createdAt: new Date().toISOString()
    });

    this.sessions.set(sessionId, session);
    this._emitEvent('score.session.created', { sessionId });

    return session;
  }

  calculateScore({
    target,
    targetType = 'knowledge-object',
    metrics = {},
    qualityResult = null,
    profileId = this.configuration.defaultProfileId,
    tenantId = this.configuration.defaultTenantId,
    context = {}
  }) {
    this._assertObject(target, 'target');

    const profile = this._getActiveProfile(profileId);
    const scoreInput = this._buildScoreInput(metrics, qualityResult);
    const normalizedMetrics = this._normalizeMetrics(scoreInput);
    const score = this._aggregateScore(normalizedMetrics, profile.weights);
    const classification = this.classifyScore(score, profile.classification);
    const resultId = this._createId('score-result');

    const result = Object.freeze({
      id: resultId,
      tenantId,
      targetId: target.id || target.key || resultId,
      targetType,
      profileId: profile.id,
      score,
      classification,
      metrics: Object.freeze(normalizedMetrics),
      weights: profile.weights,
      status: 'completed',
      context: Object.freeze({ ...context }),
      auditMetadata: this._createAuditMetadata(context),
      lifecycle: Object.freeze({
        createdAt: new Date().toISOString(),
        version: this.configuration.version
      })
    });

    this.results.set(resultId, result);
    this._appendHistory(result);
    this._cacheResult(result);
    this._emitEvent('score.result.created', {
      resultId,
      tenantId,
      targetId: result.targetId,
      targetType,
      score,
      classification: classification.id
    });

    this._notifyGovernanceHooks(result);
    this._notifyComplianceHooks(result);
    this._notifySecurityHooks(result);
    this._notifyPrivacyHooks(result);

    return result;
  }

  calculateBatchScore({ items = [], profileId, tenantId, context = {} }) {
    if (!Array.isArray(items)) {
      throw new Error('items must be an array.');
    }

    const session = this.createSession({ profileId, tenantId, ...context });

    const results = items.map((item) => this.calculateScore({
      target: item.target,
      targetType: item.targetType,
      metrics: item.metrics,
      qualityResult: item.qualityResult,
      profileId: profileId || session.profileId,
      tenantId: tenantId || session.tenantId,
      context: {
        ...context,
        sessionId: session.id
      }
    }));

    const summary = this.createSummary(results);

    this._emitEvent('score.batch.completed', {
      sessionId: session.id,
      count: results.length,
      averageScore: summary.averageScore
    });

    return Object.freeze({
      session,
      results: Object.freeze(results),
      summary
    });
  }

  consumeQualityResult({ target, qualityResult, profileId, tenantId, context = {} }) {
    this._assertObject(qualityResult, 'qualityResult');

    return this.calculateScore({
      target,
      targetType: context.targetType || 'knowledge-quality-result',
      metrics: context.metrics || {},
      qualityResult,
      profileId,
      tenantId,
      context
    });
  }

  classifyScore(score, thresholdSetId = 'standard-bands') {
    const thresholdSet = this.thresholds.get(thresholdSetId) || this.thresholds.get('standard-bands');
    const boundedScore = this._boundScore(score);

    const band = thresholdSet.bands.find((entry) => boundedScore >= entry.min && boundedScore <= entry.max);

    return Object.freeze({
      id: band ? band.id : 'unclassified',
      label: band ? band.label : 'Unclassified',
      thresholdSetId,
      score: boundedScore
    });
  }

  createSummary(results = []) {
    if (!Array.isArray(results)) {
      throw new Error('results must be an array.');
    }

    const scores = results.map((result) => this._toFiniteNumber(result.score, 0));
    const count = scores.length;
    const total = scores.reduce((sum, score) => sum + score, 0);
    const averageScore = count === 0 ? 0 : this._round(total / count);

    const classifications = results.reduce((accumulator, result) => {
      const key = result.classification?.id || 'unclassified';
      accumulator[key] = (accumulator[key] || 0) + 1;
      return accumulator;
    }, {});

    return Object.freeze({
      count,
      averageScore,
      minScore: count ? Math.min(...scores) : 0,
      maxScore: count ? Math.max(...scores) : 0,
      classifications: Object.freeze(classifications),
      generatedAt: new Date().toISOString()
    });
  }

  createReport({ tenantId = null, profileId = null, targetType = null } = {}) {
    const results = this.queryResults({ tenantId, profileId, targetType });

    return Object.freeze({
      id: this._createId('score-report'),
      tenantId,
      profileId,
      targetType,
      summary: this.createSummary(results),
      results: Object.freeze(results),
      statistics: this.getStatistics(results),
      generatedAt: new Date().toISOString(),
      version: this.configuration.version
    });
  }

  getStatistics(results = null) {
    const source = results || Array.from(this.results.values());
    const scores = source.map((result) => this._toFiniteNumber(result.score, 0));

    if (scores.length === 0) {
      return Object.freeze({
        count: 0,
        average: 0,
        median: 0,
        variance: 0,
        standardDeviation: 0
      });
    }

    const sorted = [...scores].sort((a, b) => a - b);
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const median = sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];

    const variance = scores.reduce((sum, score) => sum + Math.pow(score - average, 2), 0) / scores.length;

    return Object.freeze({
      count: scores.length,
      average: this._round(average),
      median: this._round(median),
      variance: this._round(variance),
      standardDeviation: this._round(Math.sqrt(variance))
    });
  }

  queryResults({ tenantId = null, profileId = null, targetId = null, targetType = null, classification = null } = {}) {
    return Array.from(this.results.values()).filter((result) => {
      if (tenantId && result.tenantId !== tenantId) return false;
      if (profileId && result.profileId !== profileId) return false;
      if (targetId && result.targetId !== targetId) return false;
      if (targetType && result.targetType !== targetType) return false;
      if (classification && result.classification?.id !== classification) return false;
      return true;
    });
  }

  getResult(resultId) {
    return this.results.get(resultId) || null;
  }

  getHistory({ tenantId = null, targetId = null, limit = 100 } = {}) {
    return this.history
      .filter((entry) => {
        if (tenantId && entry.tenantId !== tenantId) return false;
        if (targetId && entry.targetId !== targetId) return false;
        return true;
      })
      .slice(-Math.max(1, limit));
  }

  getEvents({ type = null, limit = 100 } = {}) {
    return this.events
      .filter((event) => !type || event.type === type)
      .slice(-Math.max(1, limit));
  }

  clearExpiredCache() {
    const now = Date.now();
    let cleared = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt <= now) {
        this.cache.delete(key);
        cleared += 1;
      }
    }

    this._emitEvent('score.cache.cleared', { cleared });
    return cleared;
  }

  serialize() {
    return JSON.stringify({
      configuration: this.configuration,
      profiles: Array.from(this.profiles.values()),
      rules: Array.from(this.rules.values()),
      policies: Array.from(this.policies.values()),
      thresholds: Array.from(this.thresholds.values()),
      sessions: Array.from(this.sessions.values()),
      results: Array.from(this.results.values()),
      history: this.history,
      events: this.events
    });
  }

  _buildScoreInput(metrics, qualityResult) {
    const input = { ...(metrics || {}) };

    if (qualityResult) {
      if (typeof qualityResult.score === 'number') input.quality = qualityResult.score;
      if (typeof qualityResult.completeness === 'number') input.completeness = qualityResult.completeness;
      if (typeof qualityResult.consistency === 'number') input.consistency = qualityResult.consistency;
      if (typeof qualityResult.freshness === 'number') input.freshness = qualityResult.freshness;
      if (typeof qualityResult.reliability === 'number') input.reliability = qualityResult.reliability;
    }

    return input;
  }

  _normalizeMetrics(metrics) {
    const normalized = {};

    for (const [key, value] of Object.entries(metrics || {})) {
      normalized[key] = this._boundScore(this._toFiniteNumber(value, 0));
    }

    return normalized;
  }

  _aggregateScore(metrics, weights) {
    let weightedTotal = 0;
    let effectiveWeight = 0;

    for (const [metric, weight] of Object.entries(weights)) {
      const numericWeight = this._toFiniteNumber(weight, 0);

      if (numericWeight <= 0) continue;

      const metricValue = Object.prototype.hasOwnProperty.call(metrics, metric)
        ? this._toFiniteNumber(metrics[metric], 0)
        : 0;

      weightedTotal += metricValue * numericWeight;
      effectiveWeight += numericWeight;
    }

    if (effectiveWeight <= 0) return 0;

    return this._boundScore(this._round(weightedTotal / effectiveWeight));
  }

  _getActiveProfile(profileId) {
    const profile = this.profiles.get(profileId);

    if (!profile || profile.active === false) {
      throw new Error(`Score profile not available or inactive: ${profileId}`);
    }

    return profile;
  }

  _cacheResult(result) {
    if (!this.configuration.cacheEnabled) return;

    this.cache.set(result.id, Object.freeze({
      result,
      expiresAt: Date.now() + this.configuration.cacheTtlMs
    }));
  }

  _appendHistory(result) {
    this.history.push(Object.freeze({
      resultId: result.id,
      tenantId: result.tenantId,
      targetId: result.targetId,
      targetType: result.targetType,
      profileId: result.profileId,
      score: result.score,
      classification: result.classification.id,
      createdAt: result.lifecycle.createdAt
    }));

    if (this.history.length > this.configuration.historyLimit) {
      this.history.splice(0, this.history.length - this.configuration.historyLimit);
    }
  }

  _createAuditMetadata(context) {
    return Object.freeze({
      correlationId: context.correlationId || this._createId('score-correlation'),
      actorId: context.actorId || null,
      source: context.source || 'AIKnowledgeScoringManager',
      createdAt: new Date().toISOString()
    });
  }

  _notifyGovernanceHooks(result) {
    this._safeHook(this.governanceManager, 'onKnowledgeScoreCreated', result);
  }

  _notifyComplianceHooks(result) {
    this._safeHook(this.complianceManager, 'onKnowledgeScoreCreated', result);
  }

  _notifySecurityHooks(result) {
    this._safeHook(this.securityManager, 'onKnowledgeScoreCreated', result);
  }

  _notifyPrivacyHooks(result) {
    this._safeHook(this.privacyManager, 'onKnowledgeScoreCreated', result);
  }

  _safeHook(manager, method, payload) {
    if (manager && typeof manager[method] === 'function') {
      manager[method](payload);
    }
  }

  _emitEvent(type, payload = {}) {
    const event = Object.freeze({
      id: this._createId('score-event'),
      type,
      payload: Object.freeze({ ...payload }),
      timestamp: new Date().toISOString()
    });

    this.events.push(event);

    if (this.monitoringManager && typeof this.monitoringManager.recordEvent === 'function') {
      this.monitoringManager.recordEvent(event);
    }

    if (this.observabilityManager && typeof this.observabilityManager.trace === 'function') {
      this.observabilityManager.trace(event);
    }

    if (this.auditManager && typeof this.auditManager.record === 'function') {
      this.auditManager.record(event);
    }

    return event;
  }

  _boundScore(value) {
    const min = this.configuration.scoreScale.min;
    const max = this.configuration.scoreScale.max;
    return Math.min(max, Math.max(min, this._round(value)));
  }

  _round(value) {
    return Number.parseFloat(Number(value).toFixed(4));
  }

  _toFiniteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  _toNullableNumber(value) {
    if (value === null || value === undefined) return null;
    return this._toFiniteNumber(value, null);
  }

  _assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${name} must be an object.`);
    }
  }

  _assertString(value, name) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${name} must be a non-empty string.`);
    }
  }

  _createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

module.exports = AIKnowledgeScoringManager;