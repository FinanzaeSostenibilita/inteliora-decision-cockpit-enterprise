/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File: AIInsightEngine.js
 *
 * Central enterprise-grade engine for AI insight lifecycle, generation,
 * classification, scoring, ranking, evidence management, explainability,
 * traceability, catalog, search, export and integration.
 */

class AsyncMutex {
  constructor() {
    this.queue = Promise.resolve();
  }

  async runExclusive(operation) {
    const previous = this.queue;
    let release;
    this.queue = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }
}

const INSIGHT_TYPES = Object.freeze({
  BUSINESS: 'business',
  FINANCIAL: 'financial',
  CREDIT: 'credit',
  ESG: 'esg',
  CUSTOMER: 'customer',
  SUPPLIER: 'supplier',
  PORTFOLIO: 'portfolio',
  OPERATIONAL: 'operational',
  RISK: 'risk',
  COMPLIANCE: 'compliance',
  KPI: 'kpi',
  TREND: 'trend',
  ANOMALY: 'anomaly',
  PATTERN: 'pattern',
  PREDICTIVE: 'predictive',
  RECOMMENDATION: 'recommendation',
  EXECUTIVE: 'executive',
  DECISION: 'decision',
  ROOT_CAUSE: 'rootCause',
  IMPACT: 'impact',
  OPTIMIZATION: 'optimization',
  SCENARIO: 'scenario',
  FORECAST: 'forecast',
  WHAT_IF: 'whatIf',
  CROSS_DOMAIN: 'crossDomain',
  MULTI_SOURCE: 'multiSource'
});

const INSIGHT_STATUS = Object.freeze({
  DRAFT: 'draft',
  GENERATED: 'generated',
  VALIDATED: 'validated',
  REJECTED: 'rejected',
  PUBLISHED: 'published',
  ARCHIVED: 'archived'
});

const SEVERITY = Object.freeze({
  INFO: 'info',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
});

const DEFAULT_WEIGHTS = Object.freeze({
  confidence: 0.28,
  evidence: 0.22,
  severity: 0.18,
  importance: 0.16,
  businessImpact: 0.16
});

const SEVERITY_SCORE = Object.freeze({
  info: 0.1,
  low: 0.25,
  medium: 0.5,
  high: 0.75,
  critical: 1
});

export class AIInsightEngine {
  constructor(dependencies = {}) {
    this.idGenerator = dependencies.idGenerator || (() => crypto.randomUUID());
    this.clock = dependencies.clock || (() => new Date());
    this.logger = dependencies.logger || console;
    this.telemetry = dependencies.telemetry || null;
    this.audit = dependencies.audit || null;
    this.history = dependencies.history || null;
    this.monitoring = dependencies.monitoring || null;

    this.classifiers = new Map();
    this.generators = new Map();
    this.validators = new Map();
    this.enrichers = new Map();
    this.exporters = new Map();
    this.integrations = new Map();

    this.insights = new Map();
    this.catalog = new Map();
    this.evidenceRegistry = new Map();
    this.versions = new Map();
    this.historyLog = [];

    this.mutex = new AsyncMutex();
    this.weights = { ...DEFAULT_WEIGHTS };
  }

  registerGenerator(type, generator) {
    this.#assertType(type);
    this.#assertFunction(generator?.generate, 'generator.generate');
    this.generators.set(type, generator);
    return this;
  }

  registerClassifier(name, classifier) {
    this.#assertNonEmptyString(name, 'classifier name');
    this.#assertFunction(classifier?.classify, 'classifier.classify');
    this.classifiers.set(name, classifier);
    return this;
  }

  registerValidator(name, validator) {
    this.#assertNonEmptyString(name, 'validator name');
    this.#assertFunction(validator?.validate, 'validator.validate');
    this.validators.set(name, validator);
    return this;
  }

  registerEnricher(name, enricher) {
    this.#assertNonEmptyString(name, 'enricher name');
    this.#assertFunction(enricher?.enrich, 'enricher.enrich');
    this.enrichers.set(name, enricher);
    return this;
  }

  registerExporter(format, exporter) {
    this.#assertNonEmptyString(format, 'export format');
    this.#assertFunction(exporter?.export, 'exporter.export');
    this.exporters.set(format, exporter);
    return this;
  }

  registerIntegration(name, integration) {
    this.#assertNonEmptyString(name, 'integration name');
    this.#assertFunction(integration?.publish, 'integration.publish');
    this.integrations.set(name, integration);
    return this;
  }

  async generateInsight(request) {
    return this.mutex.runExclusive(async () => {
      this.#assertObject(request, 'insight request');
      this.#assertType(request.type);

      const generator = this.generators.get(request.type);
      if (!generator) {
        throw new Error(`No generator registered for insight type: ${request.type}`);
      }

      const now = this.clock().toISOString();
      const generated = await generator.generate({
        type: request.type,
        context: request.context || {},
        sources: request.sources || [],
        parameters: request.parameters || {},
        requestedAt: now
      });

      const insight = this.#normalizeInsight({
        ...generated,
        type: request.type,
        context: request.context || {},
        sources: request.sources || [],
        status: INSIGHT_STATUS.GENERATED,
        createdAt: now,
        updatedAt: now
      });

      const classified = await this.#classify(insight);
      const enriched = await this.#enrich(classified);
      const evaluated = this.#evaluate(enriched);
      const validated = await this.#validate(evaluated);

      this.#persist(validated);
      await this.#emitLifecycle('generated', validated);

      return structuredClone(validated);
    });
  }

  async createInsight(payload) {
    return this.mutex.runExclusive(async () => {
      const now = this.clock().toISOString();

      const insight = this.#normalizeInsight({
        ...payload,
        status: payload.status || INSIGHT_STATUS.GENERATED,
        createdAt: payload.createdAt || now,
        updatedAt: now
      });

      const evaluated = this.#evaluate(await this.#enrich(await this.#classify(insight)));
      const validated = await this.#validate(evaluated);

      this.#persist(validated);
      await this.#emitLifecycle('created', validated);

      return structuredClone(validated);
    });
  }

  async updateInsight(id, patch) {
    return this.mutex.runExclusive(async () => {
      this.#assertNonEmptyString(id, 'insight id');
      this.#assertObject(patch, 'patch');

      const existing = this.insights.get(id);
      if (!existing) {
        throw new Error(`Insight not found: ${id}`);
      }

      const next = this.#normalizeInsight({
        ...existing,
        ...patch,
        id,
        version: existing.version + 1,
        updatedAt: this.clock().toISOString()
      });

      const evaluated = this.#evaluate(await this.#enrich(await this.#classify(next)));
      const validated = await this.#validate(evaluated);

      this.#persist(validated, existing);
      await this.#emitLifecycle('updated', validated);

      return structuredClone(validated);
    });
  }

  async transitionInsight(id, status, reason = '') {
    this.#assertStatus(status);

    return this.updateInsight(id, {
      status,
      lifecycleReason: reason,
      lifecycleChangedAt: this.clock().toISOString()
    });
  }

  getInsight(id) {
    this.#assertNonEmptyString(id, 'insight id');
    const insight = this.insights.get(id);
    return insight ? structuredClone(insight) : null;
  }

  listInsights(filters = {}) {
    const result = Array.from(this.insights.values())
      .filter(insight => this.#matchesFilters(insight, filters))
      .sort((a, b) => b.rankScore - a.rankScore || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    return structuredClone(result);
  }

  searchInsights(query, options = {}) {
    this.#assertNonEmptyString(query, 'search query');

    const normalized = query.toLowerCase();
    const limit = Number.isFinite(options.limit) ? options.limit : 50;

    return this.listInsights(options.filters || {})
      .filter(insight => {
        const haystack = [
          insight.title,
          insight.summary,
          insight.type,
          insight.domain,
          insight.severity,
          insight.importance,
          ...insight.tags,
          ...Object.values(insight.metadata || {}).map(String)
        ].join(' ').toLowerCase();

        return haystack.includes(normalized);
      })
      .slice(0, limit);
  }

  correlateInsights(ids = []) {
    const selected = ids.length
      ? ids.map(id => this.insights.get(id)).filter(Boolean)
      : Array.from(this.insights.values());

    const groups = new Map();

    for (const insight of selected) {
      const key = [
        insight.type,
        insight.domain || 'general',
        insight.context?.entityId || insight.context?.portfolioId || 'enterprise'
      ].join(':');

      if (!groups.has(key)) {
        groups.set(key, []);
      }

      groups.get(key).push(insight);
    }

    return Array.from(groups.entries()).map(([key, insights]) => ({
      correlationId: this.idGenerator(),
      key,
      insightIds: insights.map(item => item.id),
      types: [...new Set(insights.map(item => item.type))],
      averageConfidence: this.#average(insights.map(item => item.confidenceScore)),
      maxSeverity: this.#maxSeverity(insights.map(item => item.severity)),
      evidenceCount: insights.reduce((sum, item) => sum + item.evidence.length, 0),
      generatedAt: this.clock().toISOString()
    }));
  }

  aggregateInsights(filters = {}) {
    const insights = this.listInsights(filters);

    return {
      total: insights.length,
      byType: this.#countBy(insights, 'type'),
      bySeverity: this.#countBy(insights, 'severity'),
      byStatus: this.#countBy(insights, 'status'),
      averageConfidence: this.#average(insights.map(item => item.confidenceScore)),
      averageQuality: this.#average(insights.map(item => item.qualityScore)),
      criticalInsights: insights.filter(item => item.severity === SEVERITY.CRITICAL).length,
      highPriorityInsights: insights.filter(item => item.rankScore >= 0.75).length,
      generatedAt: this.clock().toISOString()
    };
  }

  addEvidence(insightId, evidence) {
    this.#assertNonEmptyString(insightId, 'insight id');
    this.#assertObject(evidence, 'evidence');

    const insight = this.insights.get(insightId);
    if (!insight) {
      throw new Error(`Insight not found: ${insightId}`);
    }

    const normalizedEvidence = {
      id: evidence.id || this.idGenerator(),
      source: evidence.source || 'enterprise',
      type: evidence.type || 'data',
      value: evidence.value,
      confidence: this.#clamp(evidence.confidence ?? 0.5),
      validated: Boolean(evidence.validated),
      metadata: evidence.metadata || {},
      createdAt: this.clock().toISOString()
    };

    const current = this.evidenceRegistry.get(insightId) || [];
    current.push(normalizedEvidence);
    this.evidenceRegistry.set(insightId, current);

    return this.updateInsight(insightId, {
      evidence: [...insight.evidence, normalizedEvidence]
    });
  }

  async publishToIntegration(integrationName, insightId) {
    const integration = this.integrations.get(integrationName);
    if (!integration) {
      throw new Error(`Integration not registered: ${integrationName}`);
    }

    const insight = this.getInsight(insightId);
    if (!insight) {
      throw new Error(`Insight not found: ${insightId}`);
    }

    const result = await integration.publish(insight);
    await this.#emitLifecycle(`integration:${integrationName}`, insight, result);

    return result;
  }

  async exportInsights(format, filters = {}) {
    const exporter = this.exporters.get(format);
    if (!exporter) {
      throw new Error(`Exporter not registered: ${format}`);
    }

    const payload = {
      insights: this.listInsights(filters),
      aggregation: this.aggregateInsights(filters),
      exportedAt: this.clock().toISOString()
    };

    return exporter.export(payload);
  }

  getInsightHistory(id) {
    this.#assertNonEmptyString(id, 'insight id');
    return structuredClone(this.historyLog.filter(entry => entry.insightId === id));
  }

  getVersions(id) {
    this.#assertNonEmptyString(id, 'insight id');
    return structuredClone(this.versions.get(id) || []);
  }

  getCatalog() {
    return structuredClone(Array.from(this.catalog.values()));
  }

  getRegistrySnapshot() {
    return {
      generators: [...this.generators.keys()],
      classifiers: [...this.classifiers.keys()],
      validators: [...this.validators.keys()],
      enrichers: [...this.enrichers.keys()],
      exporters: [...this.exporters.keys()],
      integrations: [...this.integrations.keys()],
      insightTypes: Object.values(INSIGHT_TYPES),
      statuses: Object.values(INSIGHT_STATUS),
      severities: Object.values(SEVERITY)
    };
  }

  #normalizeInsight(payload) {
    this.#assertObject(payload, 'insight payload');
    this.#assertType(payload.type);

    const now = this.clock().toISOString();

    return {
      id: payload.id || this.idGenerator(),
      version: Number.isInteger(payload.version) ? payload.version : 1,
      type: payload.type,
      domain: payload.domain || payload.type,
      status: payload.status || INSIGHT_STATUS.GENERATED,
      title: payload.title || this.#titleFromType(payload.type),
      summary: payload.summary || '',
      description: payload.description || '',
      recommendation: payload.recommendation || '',
      severity: payload.severity || SEVERITY.INFO,
      importance: this.#clamp(payload.importance ?? 0.5),
      confidenceScore: this.#clamp(payload.confidenceScore ?? payload.confidence ?? 0.5),
      qualityScore: this.#clamp(payload.qualityScore ?? 0.5),
      rankScore: this.#clamp(payload.rankScore ?? 0.5),
      businessImpact: this.#clamp(payload.businessImpact ?? 0.5),
      evidence: Array.isArray(payload.evidence) ? payload.evidence : [],
      explanation: payload.explanation || {
        rationale: payload.rationale || '',
        drivers: payload.drivers || [],
        assumptions: payload.assumptions || [],
        limitations: payload.limitations || []
      },
      trace: payload.trace || {
        sourceIds: [],
        pipeline: [],
        generatedBy: 'AIInsightEngine',
        correlationIds: []
      },
      context: payload.context || {},
      metadata: payload.metadata || {},
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      sources: Array.isArray(payload.sources) ? payload.sources : [],
      createdAt: payload.createdAt || now,
      updatedAt: payload.updatedAt || now
    };
  }

  async #classify(insight) {
    let next = insight;

    for (const [name, classifier] of this.classifiers.entries()) {
      const classification = await classifier.classify(structuredClone(next));

      if (classification && typeof classification === 'object') {
        next = {
          ...next,
          ...classification,
          metadata: {
            ...next.metadata,
            classifications: {
              ...(next.metadata.classifications || {}),
              [name]: classification
            }
          }
        };
      }
    }

    return next;
  }

  async #enrich(insight) {
    let next = insight;

    for (const [name, enricher] of this.enrichers.entries()) {
      const enrichment = await enricher.enrich(structuredClone(next));

      if (enrichment && typeof enrichment === 'object') {
        next = {
          ...next,
          ...enrichment,
          metadata: {
            ...next.metadata,
            enrichments: {
              ...(next.metadata.enrichments || {}),
              [name]: enrichment.metadata || enrichment
            }
          }
        };
      }
    }

    return next;
  }

  async #validate(insight) {
    let validated = insight;
    const validationResults = [];

    for (const [name, validator] of this.validators.entries()) {
      const result = await validator.validate(structuredClone(validated));
      validationResults.push({ validator: name, ...result });
    }

    const failed = validationResults.filter(result => result.valid === false);

    validated = {
      ...validated,
      status: failed.length ? INSIGHT_STATUS.REJECTED : validated.status,
      metadata: {
        ...validated.metadata,
        validation: {
          valid: failed.length === 0,
          results: validationResults
        }
      }
    };

    return validated;
  }

  #evaluate(insight) {
    const evidenceScore = this.#average(
      insight.evidence.map(item => this.#clamp(item.confidence ?? 0.5))
    );

    const severityScore = SEVERITY_SCORE[insight.severity] ?? 0.1;

    const qualityScore = this.#clamp(
      evidenceScore * 0.35 +
      insight.confidenceScore * 0.35 +
      Number(Boolean(insight.explanation?.rationale)) * 0.15 +
      Number(insight.evidence.length > 0) * 0.15
    );

    const rankScore = this.#clamp(
      insight.confidenceScore * this.weights.confidence +
      evidenceScore * this.weights.evidence +
      severityScore * this.weights.severity +
      insight.importance * this.weights.importance +
      insight.businessImpact * this.weights.businessImpact
    );

    return {
      ...insight,
      qualityScore,
      rankScore,
      metadata: {
        ...insight.metadata,
        scoring: {
          evidenceScore,
          severityScore,
          qualityScore,
          rankScore,
          weights: { ...this.weights },
          evaluatedAt: this.clock().toISOString()
        }
      }
    };
  }

  #persist(insight, previous = null) {
    this.insights.set(insight.id, structuredClone(insight));
    this.catalog.set(insight.id, this.#catalogEntry(insight));

    const versions = this.versions.get(insight.id) || [];
    versions.push(structuredClone(insight));
    this.versions.set(insight.id, versions);

    this.historyLog.push({
      id: this.idGenerator(),
      insightId: insight.id,
      version: insight.version,
      previousVersion: previous?.version || null,
      status: insight.status,
      rankScore: insight.rankScore,
      confidenceScore: insight.confidenceScore,
      timestamp: this.clock().toISOString()
    });
  }

  async #emitLifecycle(event, insight, payload = null) {
    const envelope = {
      event,
      insightId: insight.id,
      type: insight.type,
      status: insight.status,
      payload,
      timestamp: this.clock().toISOString()
    };

    this.logger?.info?.('[AIInsightEngine]', envelope);
    this.telemetry?.track?.('ai.insight.lifecycle', envelope);
    this.audit?.record?.('ai.insight.lifecycle', envelope);
    this.history?.append?.(envelope);
    this.monitoring?.observe?.('ai.insight.lifecycle', envelope);
  }

  #catalogEntry(insight) {
    return {
      id: insight.id,
      type: insight.type,
      domain: insight.domain,
      status: insight.status,
      title: insight.title,
      severity: insight.severity,
      importance: insight.importance,
      confidenceScore: insight.confidenceScore,
      qualityScore: insight.qualityScore,
      rankScore: insight.rankScore,
      tags: insight.tags,
      updatedAt: insight.updatedAt
    };
  }

  #matchesFilters(insight, filters) {
    return Object.entries(filters).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(insight[key]);
      return insight[key] === value;
    });
  }

  #countBy(items, key) {
    return items.reduce((acc, item) => {
      const value = item[key] || 'unknown';
      acc[value] = (acc[value] || 0) + 1;
      return acc;
    }, {});
  }

  #average(values) {
    const clean = values.filter(Number.isFinite);
    if (!clean.length) return 0;
    return this.#clamp(clean.reduce((sum, value) => sum + value, 0) / clean.length);
  }

  #maxSeverity(values) {
    const order = Object.keys(SEVERITY_SCORE);
    return values.sort((a, b) => order.indexOf(b) - order.indexOf(a))[0] || SEVERITY.INFO;
  }

  #clamp(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    return Math.min(1, Math.max(0, number));
  }

  #titleFromType(type) {
    return `${type.replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase())} Insight`;
  }

  #assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object`);
    }
  }

  #assertNonEmptyString(value, name) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  #assertFunction(value, name) {
    if (typeof value !== 'function') {
      throw new TypeError(`${name} must be a function`);
    }
  }

  #assertType(type) {
    if (!Object.values(INSIGHT_TYPES).includes(type)) {
      throw new Error(`Unsupported insight type: ${type}`);
    }
  }

  #assertStatus(status) {
    if (!Object.values(INSIGHT_STATUS).includes(status)) {
      throw new Error(`Unsupported insight status: ${status}`);
    }
  }
}

export { INSIGHT_TYPES, INSIGHT_STATUS, SEVERITY };

export default AIInsightEngine;