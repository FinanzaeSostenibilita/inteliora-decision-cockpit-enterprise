/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightRiskManager.js
 *
 * Enterprise Risk Manager centrale dell'AI Insight Layer.
 *
 * Responsabilità:
 * - Gestione enterprise dell'AI Risk
 * - Risk registry, profili, policy, metriche, score, snapshot e history
 * - Valutazione rischio decisionale, modello, provider, dati, workflow e compliance
 * - Predisposizione a Responsible AI, AI Act Risk, GDPR Risk, ISO/NIST AI Risk
 *
 * Nota architetturale:
 * Questo manager NON esegue insight, NON orchestra workflow, NON gestisce provider,
 * NON sostituisce Engine, Registry, Metadata, Policy, Governance, Compliance,
 * Audit, Explainability, Transparency o Trust Manager.
 */

class AIInsightRiskManager {
  constructor(config = {}) {
    this.config = Object.freeze({
      tenantId: config.tenantId || 'default',
      environment: config.environment || 'production',
      version: config.version || '1.0.0',
      strictMode: config.strictMode !== false,
      enableSnapshots: config.enableSnapshots !== false,
      enableHistory: config.enableHistory !== false,
      enableKPITracking: config.enableKPITracking !== false,
      defaultRiskLevel: config.defaultRiskLevel || 'medium',
      maxHistorySize: Number.isInteger(config.maxHistorySize) ? config.maxHistorySize : 1000,
      timestampProvider: config.timestampProvider || (() => new Date().toISOString())
    });

    this.riskRegistry = new Map();
    this.riskPolicies = new Map();
    this.riskRules = new Map();
    this.riskProfiles = new Map();
    this.riskFrameworks = new Map();
    this.riskCatalog = new Map();
    this.riskSnapshots = [];
    this.riskHistory = [];
    this.riskIndicators = new Map();
    this.riskKPIs = new Map();
    this.riskReports = new Map();
    this.riskDashboardMetadata = new Map();
    this.extensions = new Map();

    this.riskLevels = Object.freeze({
      negligible: { weight: 0, label: 'Negligible Risk' },
      low: { weight: 1, label: 'Low Risk' },
      medium: { weight: 2, label: 'Medium Risk' },
      high: { weight: 3, label: 'High Risk' },
      critical: { weight: 4, label: 'Critical Risk' }
    });

    this.riskDomains = Object.freeze([
      'decision',
      'model',
      'provider',
      'data',
      'source',
      'pipeline',
      'workflow',
      'operational',
      'compliance',
      'regulatory',
      'privacy',
      'security',
      'cyber',
      'bias',
      'ethical',
      'explainability',
      'transparency',
      'robustness',
      'drift',
      'hallucination',
      'confidence',
      'reliability',
      'safety'
    ]);

    this._initializeDefaultFramework();
  }

  _initializeDefaultFramework() {
    this.registerFramework({
      id: 'inteliora-enterprise-ai-risk-framework',
      name: 'Inteliora Enterprise AI Risk Framework',
      version: this.config.version,
      domains: this.riskDomains,
      levels: this.riskLevels,
      standards: [
        'Responsible AI',
        'Trusted AI',
        'AI Act Ready',
        'GDPR Risk Ready',
        'ISO AI Risk Ready',
        'NIST AI Risk Ready'
      ],
      metadata: {
        tenantId: this.config.tenantId,
        environment: this.config.environment,
        createdAt: this._now()
      }
    });
  }

  _now() {
    return this.config.timestampProvider();
  }

  _assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${name} must be a valid object`);
    }
  }

  _assertId(id, name = 'id') {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  _normalizeRiskLevel(level) {
    if (!level) return this.config.defaultRiskLevel;
    if (!Object.prototype.hasOwnProperty.call(this.riskLevels, level)) {
      if (this.config.strictMode) {
        throw new RangeError(`Unsupported risk level: ${level}`);
      }
      return this.config.defaultRiskLevel;
    }
    return level;
  }

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  _recordHistory(action, payload) {
    if (!this.config.enableHistory) return;

    const entry = Object.freeze({
      id: `risk-history-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      action,
      tenantId: this.config.tenantId,
      timestamp: this._now(),
      payload: this._clone(payload)
    });

    this.riskHistory.push(entry);

    if (this.riskHistory.length > this.config.maxHistorySize) {
      this.riskHistory.shift();
    }
  }

  registerFramework(framework) {
    this._assertObject(framework, 'framework');
    this._assertId(framework.id, 'framework.id');

    const record = Object.freeze({
      ...framework,
      type: 'risk-framework',
      tenantId: framework.tenantId || this.config.tenantId,
      createdAt: framework.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.riskFrameworks.set(record.id, record);
    this._recordHistory('framework.registered', record);

    return record;
  }

  registerRisk(risk) {
    this._assertObject(risk, 'risk');
    this._assertId(risk.id, 'risk.id');

    const domain = risk.domain || 'operational';

    if (!this.riskDomains.includes(domain)) {
      throw new RangeError(`Unsupported risk domain: ${domain}`);
    }

    const level = this._normalizeRiskLevel(risk.level);

    const record = Object.freeze({
      id: risk.id,
      name: risk.name || risk.id,
      description: risk.description || '',
      domain,
      level,
      score: this.calculateRiskScore({
        probability: risk.probability,
        impact: risk.impact,
        confidence: risk.confidence
      }),
      probability: Number.isFinite(risk.probability) ? risk.probability : 0.5,
      impact: Number.isFinite(risk.impact) ? risk.impact : 0.5,
      confidence: Number.isFinite(risk.confidence) ? risk.confidence : 0.75,
      owner: risk.owner || 'enterprise-risk',
      status: risk.status || 'active',
      controls: Array.isArray(risk.controls) ? risk.controls : [],
      mitigations: Array.isArray(risk.mitigations) ? risk.mitigations : [],
      metadata: risk.metadata || {},
      tenantId: risk.tenantId || this.config.tenantId,
      version: risk.version || '1.0.0',
      createdAt: risk.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.riskRegistry.set(record.id, record);
    this._recordHistory('risk.registered', record);

    return record;
  }

  registerPolicy(policy) {
    this._assertObject(policy, 'policy');
    this._assertId(policy.id, 'policy.id');

    const record = Object.freeze({
      ...policy,
      type: 'risk-policy',
      enabled: policy.enabled !== false,
      tenantId: policy.tenantId || this.config.tenantId,
      createdAt: policy.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.riskPolicies.set(record.id, record);
    this._recordHistory('policy.registered', record);

    return record;
  }

  registerRule(rule) {
    this._assertObject(rule, 'rule');
    this._assertId(rule.id, 'rule.id');

    const record = Object.freeze({
      ...rule,
      type: 'risk-rule',
      enabled: rule.enabled !== false,
      severity: this._normalizeRiskLevel(rule.severity || rule.level),
      tenantId: rule.tenantId || this.config.tenantId,
      createdAt: rule.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.riskRules.set(record.id, record);
    this._recordHistory('rule.registered', record);

    return record;
  }

  registerProfile(profile) {
    this._assertObject(profile, 'profile');
    this._assertId(profile.id, 'profile.id');

    const record = Object.freeze({
      ...profile,
      type: 'risk-profile',
      level: this._normalizeRiskLevel(profile.level),
      tenantId: profile.tenantId || this.config.tenantId,
      createdAt: profile.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.riskProfiles.set(record.id, record);
    this._recordHistory('profile.registered', record);

    return record;
  }

  registerIndicator(indicator) {
    this._assertObject(indicator, 'indicator');
    this._assertId(indicator.id, 'indicator.id');

    const record = Object.freeze({
      ...indicator,
      type: 'risk-indicator',
      domain: indicator.domain || 'operational',
      tenantId: indicator.tenantId || this.config.tenantId,
      createdAt: indicator.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.riskIndicators.set(record.id, record);
    this._recordHistory('indicator.registered', record);

    return record;
  }

  registerKPI(kpi) {
    this._assertObject(kpi, 'kpi');
    this._assertId(kpi.id, 'kpi.id');

    const record = Object.freeze({
      ...kpi,
      type: 'risk-kpi',
      tenantId: kpi.tenantId || this.config.tenantId,
      createdAt: kpi.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.riskKPIs.set(record.id, record);
    this._recordHistory('kpi.registered', record);

    return record;
  }

  calculateRiskScore(input = {}) {
    const probability = Number.isFinite(input.probability) ? Math.min(Math.max(input.probability, 0), 1) : 0.5;
    const impact = Number.isFinite(input.impact) ? Math.min(Math.max(input.impact, 0), 1) : 0.5;
    const confidence = Number.isFinite(input.confidence) ? Math.min(Math.max(input.confidence, 0), 1) : 0.75;

    return Number((probability * impact * confidence * 100).toFixed(2));
  }

  deriveRiskLevel(score) {
    if (!Number.isFinite(score)) return this.config.defaultRiskLevel;
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 35) return 'medium';
    if (score >= 15) return 'low';
    return 'negligible';
  }

  assessRisk(input = {}) {
    this._assertObject(input, 'input');

    const score = this.calculateRiskScore(input);
    const level = this.deriveRiskLevel(score);

    const assessment = Object.freeze({
      id: input.id || `risk-assessment-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      targetType: input.targetType || 'ai-insight',
      targetId: input.targetId || null,
      domain: input.domain || 'operational',
      score,
      level,
      probability: Number.isFinite(input.probability) ? input.probability : 0.5,
      impact: Number.isFinite(input.impact) ? input.impact : 0.5,
      confidence: Number.isFinite(input.confidence) ? input.confidence : 0.75,
      indicators: input.indicators || [],
      controls: input.controls || [],
      mitigations: input.mitigations || [],
      metadata: input.metadata || {},
      tenantId: input.tenantId || this.config.tenantId,
      assessedAt: this._now()
    });

    this._recordHistory('risk.assessed', assessment);

    return assessment;
  }

  assessDecisionRisk(decision = {}) {
    return this.assessRisk({
      ...decision,
      targetType: 'decision',
      domain: 'decision'
    });
  }

  assessModelRisk(model = {}) {
    return this.assessRisk({
      ...model,
      targetType: 'model',
      domain: 'model'
    });
  }

  assessProviderRisk(provider = {}) {
    return this.assessRisk({
      ...provider,
      targetType: 'provider',
      domain: 'provider'
    });
  }

  assessDataRisk(data = {}) {
    return this.assessRisk({
      ...data,
      targetType: 'data',
      domain: 'data'
    });
  }

  assessWorkflowRisk(workflow = {}) {
    return this.assessRisk({
      ...workflow,
      targetType: 'workflow',
      domain: 'workflow'
    });
  }

  assessComplianceRisk(compliance = {}) {
    return this.assessRisk({
      ...compliance,
      targetType: 'compliance',
      domain: 'compliance'
    });
  }

  createSnapshot(label = 'risk-snapshot') {
    const snapshot = Object.freeze({
      id: `risk-snapshot-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      label,
      tenantId: this.config.tenantId,
      createdAt: this._now(),
      registrySize: this.riskRegistry.size,
      policySize: this.riskPolicies.size,
      ruleSize: this.riskRules.size,
      profileSize: this.riskProfiles.size,
      indicatorSize: this.riskIndicators.size,
      kpiSize: this.riskKPIs.size,
      riskMatrix: this.getEnterpriseRiskMatrix(),
      metadata: {
        environment: this.config.environment,
        version: this.config.version
      }
    });

    if (this.config.enableSnapshots) {
      this.riskSnapshots.push(snapshot);
    }

    this._recordHistory('snapshot.created', snapshot);

    return snapshot;
  }

  getEnterpriseRiskMatrix() {
    const matrix = {};

    for (const domain of this.riskDomains) {
      matrix[domain] = {
        negligible: 0,
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
        total: 0
      };
    }

    for (const risk of this.riskRegistry.values()) {
      if (!matrix[risk.domain]) {
        matrix[risk.domain] = {
          negligible: 0,
          low: 0,
          medium: 0,
          high: 0,
          critical: 0,
          total: 0
        };
      }

      matrix[risk.domain][risk.level] += 1;
      matrix[risk.domain].total += 1;
    }

    return Object.freeze(this._clone(matrix));
  }

  getHeatmapMetadata() {
    return Object.freeze({
      tenantId: this.config.tenantId,
      generatedAt: this._now(),
      levels: this.riskLevels,
      domains: this.riskDomains,
      matrix: this.getEnterpriseRiskMatrix()
    });
  }

  getRiskTimeline(limit = 100) {
    return Object.freeze(
      this.riskHistory
        .slice(-Math.max(1, limit))
        .map((entry) => this._clone(entry))
    );
  }

  getExecutiveRiskSummary() {
    const matrix = this.getEnterpriseRiskMatrix();
    let total = 0;
    let weighted = 0;

    for (const domain of Object.values(matrix)) {
      total += domain.total;
      weighted +=
        domain.low * 1 +
        domain.medium * 2 +
        domain.high * 3 +
        domain.critical * 4;
    }

    const averageWeight = total === 0 ? 0 : weighted / total;
    const enterpriseLevel =
      averageWeight >= 3.5 ? 'critical' :
      averageWeight >= 2.5 ? 'high' :
      averageWeight >= 1.5 ? 'medium' :
      averageWeight >= 0.5 ? 'low' :
      'negligible';

    return Object.freeze({
      tenantId: this.config.tenantId,
      generatedAt: this._now(),
      totalRisks: total,
      enterpriseRiskLevel: enterpriseLevel,
      averageWeight: Number(averageWeight.toFixed(2)),
      matrix
    });
  }

  createRiskReportMetadata(report = {}) {
    this._assertObject(report, 'report');

    const id = report.id || `risk-report-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const record = Object.freeze({
      id,
      name: report.name || 'Enterprise AI Risk Report',
      type: report.type || 'enterprise-risk-report-metadata',
      scope: report.scope || 'ai-insight-layer',
      tenantId: report.tenantId || this.config.tenantId,
      summary: this.getExecutiveRiskSummary(),
      metadata: report.metadata || {},
      createdAt: this._now()
    });

    this.riskReports.set(id, record);
    this._recordHistory('report.metadata.created', record);

    return record;
  }

  createDashboardMetadata(dashboard = {}) {
    this._assertObject(dashboard, 'dashboard');

    const id = dashboard.id || `risk-dashboard-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const record = Object.freeze({
      id,
      name: dashboard.name || 'Enterprise AI Risk Dashboard',
      type: 'risk-dashboard-metadata',
      widgets: dashboard.widgets || [
        'enterprise-risk-level',
        'risk-matrix',
        'risk-heatmap',
        'risk-kpi-panel',
        'risk-timeline',
        'critical-risk-list'
      ],
      tenantId: dashboard.tenantId || this.config.tenantId,
      metadata: dashboard.metadata || {},
      createdAt: this._now()
    });

    this.riskDashboardMetadata.set(id, record);
    this._recordHistory('dashboard.metadata.created', record);

    return record;
  }

  registerExtension(extension) {
    this._assertObject(extension, 'extension');
    this._assertId(extension.id, 'extension.id');

    const record = Object.freeze({
      ...extension,
      type: 'risk-extension',
      enabled: extension.enabled !== false,
      tenantId: extension.tenantId || this.config.tenantId,
      createdAt: extension.createdAt || this._now(),
      updatedAt: this._now()
    });

    this.extensions.set(record.id, record);
    this._recordHistory('extension.registered', record);

    return record;
  }

  getRisk(id) {
    this._assertId(id);
    return this.riskRegistry.has(id) ? this._clone(this.riskRegistry.get(id)) : null;
  }

  listRisks(filter = {}) {
    const risks = Array.from(this.riskRegistry.values());

    return Object.freeze(
      risks
        .filter((risk) => !filter.domain || risk.domain === filter.domain)
        .filter((risk) => !filter.level || risk.level === filter.level)
        .filter((risk) => !filter.status || risk.status === filter.status)
        .map((risk) => this._clone(risk))
    );
  }

  serialize() {
    return JSON.stringify({
      config: this.config,
      risks: Array.from(this.riskRegistry.values()),
      policies: Array.from(this.riskPolicies.values()),
      rules: Array.from(this.riskRules.values()),
      profiles: Array.from(this.riskProfiles.values()),
      frameworks: Array.from(this.riskFrameworks.values()),
      indicators: Array.from(this.riskIndicators.values()),
      kpis: Array.from(this.riskKPIs.values()),
      reports: Array.from(this.riskReports.values()),
      dashboards: Array.from(this.riskDashboardMetadata.values()),
      snapshots: this.riskSnapshots,
      history: this.riskHistory,
      extensions: Array.from(this.extensions.values())
    });
  }

  static deserialize(serialized) {
    const data = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
    const manager = new AIInsightRiskManager(data.config || {});

    for (const item of data.risks || []) manager.riskRegistry.set(item.id, Object.freeze(item));
    for (const item of data.policies || []) manager.riskPolicies.set(item.id, Object.freeze(item));
    for (const item of data.rules || []) manager.riskRules.set(item.id, Object.freeze(item));
    for (const item of data.profiles || []) manager.riskProfiles.set(item.id, Object.freeze(item));
    for (const item of data.frameworks || []) manager.riskFrameworks.set(item.id, Object.freeze(item));
    for (const item of data.indicators || []) manager.riskIndicators.set(item.id, Object.freeze(item));
    for (const item of data.kpis || []) manager.riskKPIs.set(item.id, Object.freeze(item));
    for (const item of data.reports || []) manager.riskReports.set(item.id, Object.freeze(item));
    for (const item of data.dashboards || []) manager.riskDashboardMetadata.set(item.id, Object.freeze(item));
    for (const item of data.extensions || []) manager.extensions.set(item.id, Object.freeze(item));

    manager.riskSnapshots = data.snapshots || [];
    manager.riskHistory = data.history || [];

    return manager;
  }
}

export default AIInsightRiskManager;