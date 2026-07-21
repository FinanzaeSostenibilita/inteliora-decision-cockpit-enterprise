/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightTrustManager.js
 *
 * Enterprise AI Trust Manager
 */

class AIInsightTrustManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'ai-insight-trust-manager';
    this.version = options.version || '1.0.0';
    this.tenantId = options.tenantId || 'default';

    this.trustRegistry = new Map();
    this.trustProfiles = new Map();
    this.trustPolicies = new Map();
    this.trustRules = new Map();
    this.trustFrameworks = new Map();
    this.trustCatalog = new Map();

    this.trustSnapshots = [];
    this.trustHistory = [];
    this.trustTimeline = [];

    this.metrics = {
      totalEvaluations: 0,
      totalRegisteredEntities: 0,
      averageTrustScore: 0,
      lastEvaluationAt: null,
      lastSnapshotAt: null
    };

    this.thresholds = {
      minimumTrustScore: options.minimumTrustScore ?? 70,
      minimumConfidenceScore: options.minimumConfidenceScore ?? 65,
      minimumReliabilityScore: options.minimumReliabilityScore ?? 70,
      minimumIntegrityScore: options.minimumIntegrityScore ?? 75,
      minimumFairnessScore: options.minimumFairnessScore ?? 70,
      minimumRobustnessScore: options.minimumRobustnessScore ?? 65,
      minimumSafetyScore: options.minimumSafetyScore ?? 75,
      minimumSecurityScore: options.minimumSecurityScore ?? 75
    };

    this.weights = {
      confidence: 0.15,
      reliability: 0.18,
      robustness: 0.12,
      integrity: 0.15,
      fairness: 0.12,
      safety: 0.14,
      security: 0.14
    };

    this.auditEnabled = options.auditEnabled ?? true;
    this.complianceMode = options.complianceMode ?? 'enterprise';
    this.initialized = false;
    this.locked = false;
  }

  initialize() {
    if (this.initialized) return this.getStatus();

    this.registerDefaultFrameworks();
    this.registerDefaultPolicies();
    this.registerDefaultRules();

    this.initialized = true;
    this.recordTimelineEvent('TRUST_MANAGER_INITIALIZED', {
      managerId: this.managerId,
      tenantId: this.tenantId,
      version: this.version
    });

    return this.getStatus();
  }

  registerTrustEntity(entity = {}) {
    this.ensureInitialized();
    this.assertUnlocked();

    const entityId = this.requireString(entity.id, 'entity.id');

    const record = {
      id: entityId,
      tenantId: entity.tenantId || this.tenantId,
      type: entity.type || 'generic',
      name: entity.name || entityId,
      category: entity.category || 'ai-insight',
      owner: entity.owner || null,
      provider: entity.provider || null,
      model: entity.model || null,
      source: entity.source || null,
      workflow: entity.workflow || null,
      metadata: entity.metadata || {},
      trustProfileId: entity.trustProfileId || 'default-enterprise-trust-profile',
      status: 'registered',
      createdAt: this.now(),
      updatedAt: this.now(),
      version: 1
    };

    this.trustRegistry.set(entityId, record);
    this.metrics.totalRegisteredEntities = this.trustRegistry.size;

    this.recordTimelineEvent('TRUST_ENTITY_REGISTERED', {
      entityId,
      type: record.type,
      category: record.category
    });

    return this.clone(record);
  }

  evaluateTrust(entityId, evidence = {}) {
    this.ensureInitialized();

    const entity = this.getTrustEntity(entityId);
    const profile = this.getTrustProfile(entity.trustProfileId);

    const indicators = this.calculateIndicators(evidence, profile);
    const scores = this.calculateScores(indicators);
    const trustScore = this.calculateWeightedTrustScore(scores);
    const level = this.resolveTrustLevel(trustScore);
    const policyResult = this.evaluatePolicies(entity, scores, trustScore, evidence);

    const evaluation = {
      evaluationId: this.createId('trust-evaluation'),
      tenantId: entity.tenantId,
      entityId,
      entityType: entity.type,
      trustScore,
      trustLevel: level,
      scores,
      indicators,
      policyResult,
      confidenceMetadata: this.buildConfidenceMetadata(scores, evidence),
      reliabilityMetadata: this.buildReliabilityMetadata(scores, evidence),
      regulatoryTrust: this.buildRegulatoryTrust(policyResult),
      technicalTrust: this.buildTechnicalTrust(scores),
      executiveTrust: this.buildExecutiveTrust(trustScore, level, policyResult),
      evaluatedAt: this.now(),
      version: entity.version
    };

    this.trustHistory.push(evaluation);
    this.metrics.totalEvaluations += 1;
    this.metrics.lastEvaluationAt = evaluation.evaluatedAt;
    this.metrics.averageTrustScore = this.calculateAverageTrustScore();

    this.recordTimelineEvent('TRUST_EVALUATED', {
      entityId,
      trustScore,
      trustLevel: level
    });

    return this.clone(evaluation);
  }

  createTrustSnapshot(label = 'snapshot') {
    this.ensureInitialized();

    const snapshot = {
      snapshotId: this.createId('trust-snapshot'),
      tenantId: this.tenantId,
      label,
      registrySize: this.trustRegistry.size,
      evaluations: this.trustHistory.length,
      averageTrustScore: this.metrics.averageTrustScore,
      entities: Array.from(this.trustRegistry.values()).map((entity) => this.clone(entity)),
      createdAt: this.now(),
      version: this.version
    };

    this.trustSnapshots.push(snapshot);
    this.metrics.lastSnapshotAt = snapshot.createdAt;

    this.recordTimelineEvent('TRUST_SNAPSHOT_CREATED', {
      snapshotId: snapshot.snapshotId,
      label
    });

    return this.clone(snapshot);
  }

  registerTrustProfile(profile = {}) {
    this.assertUnlocked();

    const profileId = this.requireString(profile.id, 'profile.id');

    const record = {
      id: profileId,
      name: profile.name || profileId,
      description: profile.description || '',
      weights: profile.weights || this.weights,
      thresholds: profile.thresholds || this.thresholds,
      policyIds: profile.policyIds || ['default-enterprise-trust-policy'],
      metadata: profile.metadata || {},
      createdAt: this.now(),
      updatedAt: this.now(),
      version: 1
    };

    this.trustProfiles.set(profileId, record);

    this.recordTimelineEvent('TRUST_PROFILE_REGISTERED', {
      profileId
    });

    return this.clone(record);
  }

  registerTrustPolicy(policy = {}) {
    this.assertUnlocked();

    const policyId = this.requireString(policy.id, 'policy.id');

    const record = {
      id: policyId,
      name: policy.name || policyId,
      description: policy.description || '',
      severity: policy.severity || 'medium',
      enabled: policy.enabled ?? true,
      rules: Array.isArray(policy.rules) ? policy.rules : [],
      metadata: policy.metadata || {},
      createdAt: this.now(),
      updatedAt: this.now(),
      version: 1
    };

    this.trustPolicies.set(policyId, record);

    this.recordTimelineEvent('TRUST_POLICY_REGISTERED', {
      policyId
    });

    return this.clone(record);
  }

  registerTrustRule(rule = {}) {
    this.assertUnlocked();

    const ruleId = this.requireString(rule.id, 'rule.id');

    const record = {
      id: ruleId,
      name: rule.name || ruleId,
      metric: rule.metric,
      operator: rule.operator || 'gte',
      value: rule.value,
      severity: rule.severity || 'medium',
      enabled: rule.enabled ?? true,
      metadata: rule.metadata || {},
      createdAt: this.now(),
      updatedAt: this.now(),
      version: 1
    };

    this.trustRules.set(ruleId, record);

    this.recordTimelineEvent('TRUST_RULE_REGISTERED', {
      ruleId
    });

    return this.clone(record);
  }

  registerTrustFramework(framework = {}) {
    this.assertUnlocked();

    const frameworkId = this.requireString(framework.id, 'framework.id');

    const record = {
      id: frameworkId,
      name: framework.name || frameworkId,
      domain: framework.domain || 'enterprise-ai-trust',
      standards: framework.standards || [],
      controls: framework.controls || [],
      metadata: framework.metadata || {},
      createdAt: this.now(),
      updatedAt: this.now(),
      version: 1
    };

    this.trustFrameworks.set(frameworkId, record);

    this.recordTimelineEvent('TRUST_FRAMEWORK_REGISTERED', {
      frameworkId
    });

    return this.clone(record);
  }

  getTrustEntity(entityId) {
    const entity = this.trustRegistry.get(entityId);
    if (!entity) {
      throw new Error(`Trust entity not found: ${entityId}`);
    }
    return this.clone(entity);
  }

  getTrustProfile(profileId) {
    const profile = this.trustProfiles.get(profileId);
    if (!profile) {
      throw new Error(`Trust profile not found: ${profileId}`);
    }
    return this.clone(profile);
  }

  getTrustHistory(entityId = null) {
    const history = entityId
      ? this.trustHistory.filter((item) => item.entityId === entityId)
      : this.trustHistory;

    return this.clone(history);
  }

  getTrustTimeline() {
    return this.clone(this.trustTimeline);
  }

  getTrustMetrics() {
    return this.clone(this.metrics);
  }

  getTrustDashboardMetadata() {
    return {
      managerId: this.managerId,
      tenantId: this.tenantId,
      version: this.version,
      registrySize: this.trustRegistry.size,
      policies: this.trustPolicies.size,
      rules: this.trustRules.size,
      frameworks: this.trustFrameworks.size,
      evaluations: this.trustHistory.length,
      snapshots: this.trustSnapshots.length,
      averageTrustScore: this.metrics.averageTrustScore,
      lastEvaluationAt: this.metrics.lastEvaluationAt,
      lastSnapshotAt: this.metrics.lastSnapshotAt
    };
  }

  getTrustReportMetadata() {
    return {
      reportId: this.createId('trust-report-metadata'),
      generatedAt: this.now(),
      tenantId: this.tenantId,
      complianceMode: this.complianceMode,
      auditEnabled: this.auditEnabled,
      trustLevels: this.getTrustLevels(),
      thresholds: this.clone(this.thresholds),
      weights: this.clone(this.weights),
      metrics: this.getTrustMetrics()
    };
  }

  exportState() {
    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      initialized: this.initialized,
      complianceMode: this.complianceMode,
      auditEnabled: this.auditEnabled,
      thresholds: this.clone(this.thresholds),
      weights: this.clone(this.weights),
      trustRegistry: Array.from(this.trustRegistry.entries()),
      trustProfiles: Array.from(this.trustProfiles.entries()),
      trustPolicies: Array.from(this.trustPolicies.entries()),
      trustRules: Array.from(this.trustRules.entries()),
      trustFrameworks: Array.from(this.trustFrameworks.entries()),
      trustCatalog: Array.from(this.trustCatalog.entries()),
      trustSnapshots: this.clone(this.trustSnapshots),
      trustHistory: this.clone(this.trustHistory),
      trustTimeline: this.clone(this.trustTimeline),
      metrics: this.clone(this.metrics)
    };
  }

  importState(state = {}) {
    this.assertUnlocked();

    this.managerId = state.managerId || this.managerId;
    this.version = state.version || this.version;
    this.tenantId = state.tenantId || this.tenantId;
    this.initialized = state.initialized ?? this.initialized;
    this.complianceMode = state.complianceMode || this.complianceMode;
    this.auditEnabled = state.auditEnabled ?? this.auditEnabled;
    this.thresholds = state.thresholds || this.thresholds;
    this.weights = state.weights || this.weights;

    this.trustRegistry = new Map(state.trustRegistry || []);
    this.trustProfiles = new Map(state.trustProfiles || []);
    this.trustPolicies = new Map(state.trustPolicies || []);
    this.trustRules = new Map(state.trustRules || []);
    this.trustFrameworks = new Map(state.trustFrameworks || []);
    this.trustCatalog = new Map(state.trustCatalog || []);

    this.trustSnapshots = state.trustSnapshots || [];
    this.trustHistory = state.trustHistory || [];
    this.trustTimeline = state.trustTimeline || [];
    this.metrics = state.metrics || this.metrics;

    this.recordTimelineEvent('TRUST_STATE_IMPORTED', {
      registrySize: this.trustRegistry.size
    });

    return this.getStatus();
  }

  lock() {
    this.locked = true;
    this.recordTimelineEvent('TRUST_MANAGER_LOCKED', {});
  }

  unlock() {
    this.locked = false;
    this.recordTimelineEvent('TRUST_MANAGER_UNLOCKED', {});
  }

  getStatus() {
    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      initialized: this.initialized,
      locked: this.locked,
      complianceMode: this.complianceMode,
      auditEnabled: this.auditEnabled,
      registrySize: this.trustRegistry.size,
      profileCount: this.trustProfiles.size,
      policyCount: this.trustPolicies.size,
      ruleCount: this.trustRules.size,
      frameworkCount: this.trustFrameworks.size
    };
  }

  calculateIndicators(evidence = {}, profile = {}) {
    return {
      dataCompleteness: this.normalize(evidence.dataCompleteness, 80),
      sourceReputation: this.normalize(evidence.sourceReputation, 80),
      modelStability: this.normalize(evidence.modelStability, 80),
      explainabilityCoverage: this.normalize(evidence.explainabilityCoverage, 75),
      auditCoverage: this.normalize(evidence.auditCoverage, 80),
      complianceCoverage: this.normalize(evidence.complianceCoverage, 80),
      biasRisk: this.normalize(evidence.biasRisk, 20),
      securityRisk: this.normalize(evidence.securityRisk, 20),
      driftRisk: this.normalize(evidence.driftRisk, 20),
      incidentRisk: this.normalize(evidence.incidentRisk, 15),
      humanOversight: this.normalize(evidence.humanOversight, 75),
      policyAlignment: this.normalize(evidence.policyAlignment, 80),
      profileId: profile.id
    };
  }

  calculateScores(indicators) {
    return {
      confidence: Math.round((indicators.dataCompleteness + indicators.explainabilityCoverage + indicators.policyAlignment) / 3),
      reliability: Math.round((indicators.sourceReputation + indicators.modelStability + indicators.auditCoverage) / 3),
      robustness: Math.round((indicators.modelStability + (100 - indicators.driftRisk)) / 2),
      integrity: Math.round((indicators.auditCoverage + indicators.complianceCoverage + indicators.sourceReputation) / 3),
      fairness: Math.round((100 - indicators.biasRisk + indicators.humanOversight) / 2),
      safety: Math.round((100 - indicators.incidentRisk + indicators.humanOversight + indicators.policyAlignment) / 3),
      security: Math.round((100 - indicators.securityRisk + indicators.auditCoverage) / 2)
    };
  }

  calculateWeightedTrustScore(scores) {
    const total =
      scores.confidence * this.weights.confidence +
      scores.reliability * this.weights.reliability +
      scores.robustness * this.weights.robustness +
      scores.integrity * this.weights.integrity +
      scores.fairness * this.weights.fairness +
      scores.safety * this.weights.safety +
      scores.security * this.weights.security;

    return Math.round(total);
  }

  evaluatePolicies(entity, scores, trustScore, evidence) {
    const violations = [];

    if (trustScore < this.thresholds.minimumTrustScore) {
      violations.push({
        code: 'TRUST_SCORE_BELOW_THRESHOLD',
        severity: 'high',
        expected: this.thresholds.minimumTrustScore,
        actual: trustScore
      });
    }

    Object.entries({
      confidence: this.thresholds.minimumConfidenceScore,
      reliability: this.thresholds.minimumReliabilityScore,
      robustness: this.thresholds.minimumRobustnessScore,
      integrity: this.thresholds.minimumIntegrityScore,
      fairness: this.thresholds.minimumFairnessScore,
      safety: this.thresholds.minimumSafetyScore,
      security: this.thresholds.minimumSecurityScore
    }).forEach(([metric, threshold]) => {
      if (scores[metric] < threshold) {
        violations.push({
          code: `${metric.toUpperCase()}_SCORE_BELOW_THRESHOLD`,
          severity: 'medium',
          expected: threshold,
          actual: scores[metric]
        });
      }
    });

    return {
      compliant: violations.length === 0,
      violations,
      evaluatedPolicies: Array.from(this.trustPolicies.keys()),
      evidenceHash: this.hashObject(evidence),
      entityType: entity.type
    };
  }

  resolveTrustLevel(score) {
    if (score >= 90) return 'excellent';
    if (score >= 80) return 'high';
    if (score >= 70) return 'controlled';
    if (score >= 60) return 'limited';
    return 'critical';
  }

  getTrustLevels() {
    return ['excellent', 'high', 'controlled', 'limited', 'critical'];
  }

  buildConfidenceMetadata(scores, evidence) {
    return {
      score: scores.confidence,
      level: this.resolveTrustLevel(scores.confidence),
      evidenceCompleteness: this.normalize(evidence.dataCompleteness, 80),
      explainabilityCoverage: this.normalize(evidence.explainabilityCoverage, 75)
    };
  }

  buildReliabilityMetadata(scores, evidence) {
    return {
      score: scores.reliability,
      level: this.resolveTrustLevel(scores.reliability),
      sourceReputation: this.normalize(evidence.sourceReputation, 80),
      modelStability: this.normalize(evidence.modelStability, 80)
    };
  }

  buildRegulatoryTrust(policyResult) {
    return {
      compliant: policyResult.compliant,
      complianceMode: this.complianceMode,
      violationCount: policyResult.violations.length,
      severity: policyResult.violations.some((v) => v.severity === 'high') ? 'high' : 'controlled'
    };
  }

  buildTechnicalTrust(scores) {
    return {
      robustness: scores.robustness,
      integrity: scores.integrity,
      security: scores.security,
      safety: scores.safety
    };
  }

  buildExecutiveTrust(trustScore, level, policyResult) {
    return {
      score: trustScore,
      level,
      status: policyResult.compliant ? 'approved' : 'review-required',
      summary:
        policyResult.compliant
          ? 'AI trust level aligned with enterprise thresholds.'
          : 'AI trust level requires governance review.'
    };
  }

  registerDefaultFrameworks() {
    this.registerTrustFramework({
      id: 'enterprise-ai-trust-framework',
      name: 'Enterprise AI Trust Framework',
      standards: [
        'Responsible AI',
        'AI Governance',
        'AI Risk Management',
        'AI Transparency',
        'AI Accountability'
      ],
      controls: [
        'confidence-control',
        'reliability-control',
        'robustness-control',
        'integrity-control',
        'fairness-control',
        'safety-control',
        'security-control'
      ]
    });
  }

  registerDefaultPolicies() {
    this.registerTrustProfile({
      id: 'default-enterprise-trust-profile',
      name: 'Default Enterprise Trust Profile',
      weights: this.weights,
      thresholds: this.thresholds,
      policyIds: ['default-enterprise-trust-policy']
    });

    this.registerTrustPolicy({
      id: 'default-enterprise-trust-policy',
      name: 'Default Enterprise Trust Policy',
      severity: 'high',
      rules: [
        'minimum-trust-score',
        'minimum-confidence-score',
        'minimum-reliability-score',
        'minimum-integrity-score',
        'minimum-safety-score',
        'minimum-security-score'
      ]
    });
  }

  registerDefaultRules() {
    this.registerTrustRule({
      id: 'minimum-trust-score',
      metric: 'trustScore',
      operator: 'gte',
      value: this.thresholds.minimumTrustScore,
      severity: 'high'
    });

    this.registerTrustRule({
      id: 'minimum-confidence-score',
      metric: 'confidence',
      operator: 'gte',
      value: this.thresholds.minimumConfidenceScore,
      severity: 'medium'
    });

    this.registerTrustRule({
      id: 'minimum-reliability-score',
      metric: 'reliability',
      operator: 'gte',
      value: this.thresholds.minimumReliabilityScore,
      severity: 'medium'
    });

    this.registerTrustRule({
      id: 'minimum-integrity-score',
      metric: 'integrity',
      operator: 'gte',
      value: this.thresholds.minimumIntegrityScore,
      severity: 'medium'
    });

    this.registerTrustRule({
      id: 'minimum-safety-score',
      metric: 'safety',
      operator: 'gte',
      value: this.thresholds.minimumSafetyScore,
      severity: 'high'
    });

    this.registerTrustRule({
      id: 'minimum-security-score',
      metric: 'security',
      operator: 'gte',
      value: this.thresholds.minimumSecurityScore,
      severity: 'high'
    });
  }

  recordTimelineEvent(type, payload) {
    if (!this.auditEnabled) return;

    this.trustTimeline.push({
      eventId: this.createId('trust-event'),
      type,
      payload: this.clone(payload),
      tenantId: this.tenantId,
      createdAt: this.now()
    });
  }

  calculateAverageTrustScore() {
    if (this.trustHistory.length === 0) return 0;

    const total = this.trustHistory.reduce((sum, item) => sum + item.trustScore, 0);
    return Math.round(total / this.trustHistory.length);
  }

  ensureInitialized() {
    if (!this.initialized) {
      this.initialize();
    }
  }

  assertUnlocked() {
    if (this.locked) {
      throw new Error('AIInsightTrustManager is locked');
    }
  }

  requireString(value, fieldName) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`${fieldName} must be a non-empty string`);
    }
    return value.trim();
  }

  normalize(value, fallback) {
    const numeric = Number.isFinite(value) ? value : fallback;
    return Math.max(0, Math.min(100, Math.round(numeric)));
  }

  hashObject(value) {
    const serialized = JSON.stringify(value || {});
    let hash = 0;

    for (let i = 0; i < serialized.length; i += 1) {
      hash = (hash << 5) - hash + serialized.charCodeAt(i);
      hash |= 0;
    }

    return `hash-${Math.abs(hash)}`;
  }

  createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  now() {
    return new Date().toISOString();
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIInsightTrustManager;