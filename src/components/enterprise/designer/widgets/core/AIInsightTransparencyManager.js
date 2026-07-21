/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightTransparencyManager.js
 *
 * Enterprise Transparency Manager centrale per la trasparenza completa
 * degli AI Insight, delle decisioni, dei modelli, delle fonti dati,
 * dei processi elaborativi e della data lineage.
 */

class AIInsightTransparencyManager {
  constructor({
    tenantId = 'default',
    policies = {},
    rules = [],
    profiles = {},
    levels = {},
    catalog = {},
    governance = null,
    compliance = null,
    audit = null,
    explainability = null,
    logger = console,
    clock = () => new Date()
  } = {}) {
    this.tenantId = tenantId;
    this.logger = logger;
    this.clock = clock;

    this.policies = new Map(Object.entries(policies));
    this.rules = new Map();
    this.profiles = new Map(Object.entries(profiles));
    this.levels = new Map(Object.entries(levels));
    this.catalog = new Map(Object.entries(catalog));

    this.governance = governance;
    this.compliance = compliance;
    this.audit = audit;
    this.explainability = explainability;

    this.transparencyRegistry = new Map();
    this.transparencyMetadata = new Map();
    this.transparencySnapshots = new Map();
    this.transparencyHistory = new Map();
    this.lineageRegistry = new Map();
    this.provenanceRegistry = new Map();
    this.traceabilityRegistry = new Map();
    this.disclosureRegistry = new Map();
    this.metricRegistry = new Map();
    this.reportMetadataRegistry = new Map();
    this.dashboardMetadataRegistry = new Map();
    this.apiRegistry = new Map();
    this.extensionRegistry = new Map();

    this.version = '1.0.0';
    this.status = 'active';

    rules.forEach((rule) => this.registerTransparencyRule(rule));
  }

  createTransparencyRecord({
    insightId,
    decisionId = null,
    modelId = null,
    workflowId = null,
    executionId = null,
    input = {},
    output = {},
    processing = {},
    sources = [],
    dataLineage = [],
    provenance = {},
    profile = 'default',
    transparencyLevel = 'standard',
    metadata = {}
  }) {
    this.#assertRequired(insightId, 'insightId');

    const timestamp = this.#timestamp();
    const recordId = this.#buildId('transparency', insightId);

    const record = Object.freeze({
      id: recordId,
      tenantId: this.tenantId,
      insightId,
      decisionId,
      modelId,
      workflowId,
      executionId,
      profile,
      transparencyLevel,
      inputTransparency: this.#normalizeInputTransparency(input),
      outputTransparency: this.#normalizeOutputTransparency(output),
      processingTransparency: this.#normalizeProcessingTransparency(processing),
      sourceDisclosure: this.#normalizeSources(sources),
      dataLineage: this.#normalizeLineage(dataLineage),
      dataProvenance: this.#normalizeProvenance(provenance),
      metadata: this.#normalizeMetadata(metadata),
      createdAt: timestamp,
      updatedAt: timestamp,
      version: this.version,
      status: 'registered'
    });

    this.transparencyRegistry.set(recordId, record);
    this.transparencyMetadata.set(recordId, record.metadata);
    this.lineageRegistry.set(recordId, record.dataLineage);
    this.provenanceRegistry.set(recordId, record.dataProvenance);

    this.#appendHistory(recordId, {
      action: 'TRANSPARENCY_RECORD_CREATED',
      timestamp,
      payload: record
    });

    this.#emitAudit('transparency.record.created', record);

    return record;
  }

  registerTransparencyRule(rule) {
    this.#assertRequired(rule?.id, 'rule.id');

    const normalizedRule = Object.freeze({
      id: rule.id,
      name: rule.name || rule.id,
      description: rule.description || '',
      severity: rule.severity || 'medium',
      scope: rule.scope || 'global',
      enabled: rule.enabled !== false,
      evaluator: typeof rule.evaluator === 'function' ? rule.evaluator : null,
      metadata: this.#normalizeMetadata(rule.metadata || {}),
      createdAt: rule.createdAt || this.#timestamp(),
      updatedAt: this.#timestamp()
    });

    this.rules.set(normalizedRule.id, normalizedRule);
    return normalizedRule;
  }

  registerTransparencyProfile(profileId, profile = {}) {
    this.#assertRequired(profileId, 'profileId');

    const normalizedProfile = Object.freeze({
      id: profileId,
      name: profile.name || profileId,
      audience: profile.audience || 'enterprise',
      level: profile.level || 'standard',
      disclosureDepth: profile.disclosureDepth || 'balanced',
      includeTechnicalDetails: Boolean(profile.includeTechnicalDetails),
      includeRegulatoryDetails: Boolean(profile.includeRegulatoryDetails),
      includeExecutiveSummary: profile.includeExecutiveSummary !== false,
      metadata: this.#normalizeMetadata(profile.metadata || {}),
      updatedAt: this.#timestamp()
    });

    this.profiles.set(profileId, normalizedProfile);
    return normalizedProfile;
  }

  generateDisclosure(recordId, {
    audience = 'enterprise',
    format = 'structured',
    includeLineage = true,
    includeProvenance = true,
    includeProcessing = true,
    includeSources = true,
    includeModel = true,
    includeDecision = true
  } = {}) {
    const record = this.#getRecord(recordId);

    const disclosure = Object.freeze({
      id: this.#buildId('disclosure', recordId),
      tenantId: this.tenantId,
      recordId,
      insightId: record.insightId,
      audience,
      format,
      decisionDisclosure: includeDecision ? this.#buildDecisionDisclosure(record) : null,
      aiUsageDisclosure: this.#buildAIUsageDisclosure(record),
      modelDisclosure: includeModel ? this.#buildModelDisclosure(record) : null,
      sourceDisclosure: includeSources ? record.sourceDisclosure : [],
      dataDisclosure: {
        input: record.inputTransparency,
        output: record.outputTransparency
      },
      processingDisclosure: includeProcessing ? record.processingTransparency : null,
      lineageDisclosure: includeLineage ? record.dataLineage : [],
      provenanceDisclosure: includeProvenance ? record.dataProvenance : {},
      humanReadableSummary: this.#buildHumanReadableSummary(record, audience),
      generatedAt: this.#timestamp(),
      version: this.version
    });

    this.disclosureRegistry.set(disclosure.id, disclosure);

    this.#appendHistory(recordId, {
      action: 'DISCLOSURE_GENERATED',
      timestamp: disclosure.generatedAt,
      payload: disclosure
    });

    this.#emitAudit('transparency.disclosure.generated', disclosure);

    return disclosure;
  }

  createTransparencySnapshot(recordId, label = 'snapshot') {
    const record = this.#getRecord(recordId);

    const snapshot = Object.freeze({
      id: this.#buildId('snapshot', recordId),
      tenantId: this.tenantId,
      recordId,
      label,
      record,
      lineage: this.lineageRegistry.get(recordId) || [],
      provenance: this.provenanceRegistry.get(recordId) || {},
      traceability: this.traceabilityRegistry.get(recordId) || {},
      disclosures: this.#getDisclosuresByRecord(recordId),
      metrics: this.metricRegistry.get(recordId) || {},
      createdAt: this.#timestamp(),
      version: this.version
    });

    if (!this.transparencySnapshots.has(recordId)) {
      this.transparencySnapshots.set(recordId, []);
    }

    this.transparencySnapshots.get(recordId).push(snapshot);

    this.#appendHistory(recordId, {
      action: 'TRANSPARENCY_SNAPSHOT_CREATED',
      timestamp: snapshot.createdAt,
      payload: snapshot
    });

    return snapshot;
  }

  registerTraceability(recordId, traceability = {}) {
    this.#getRecord(recordId);

    const normalized = Object.freeze({
      inputTraceability: traceability.inputTraceability || [],
      outputTraceability: traceability.outputTraceability || [],
      processingTraceability: traceability.processingTraceability || [],
      executionTraceability: traceability.executionTraceability || [],
      sourceTraceability: traceability.sourceTraceability || [],
      updatedAt: this.#timestamp()
    });

    this.traceabilityRegistry.set(recordId, normalized);

    this.#appendHistory(recordId, {
      action: 'TRACEABILITY_REGISTERED',
      timestamp: normalized.updatedAt,
      payload: normalized
    });

    return normalized;
  }

  evaluateTransparency(recordId) {
    const record = this.#getRecord(recordId);
    const findings = [];

    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      const passed = rule.evaluator
        ? Boolean(rule.evaluator(record))
        : this.#defaultRuleEvaluation(rule, record);

      findings.push({
        ruleId: rule.id,
        name: rule.name,
        severity: rule.severity,
        passed,
        evaluatedAt: this.#timestamp()
      });
    }

    const metrics = Object.freeze({
      recordId,
      completenessScore: this.#calculateCompletenessScore(record),
      lineageCoverage: this.#calculateLineageCoverage(record),
      provenanceCoverage: this.#calculateProvenanceCoverage(record),
      sourceCoverage: this.#calculateSourceCoverage(record),
      processingCoverage: this.#calculateProcessingCoverage(record),
      disclosureReadiness: this.#calculateDisclosureReadiness(record),
      findings,
      evaluatedAt: this.#timestamp()
    });

    this.metricRegistry.set(recordId, metrics);

    this.#appendHistory(recordId, {
      action: 'TRANSPARENCY_EVALUATED',
      timestamp: metrics.evaluatedAt,
      payload: metrics
    });

    return metrics;
  }

  createReportMetadata(recordId, report = {}) {
    this.#getRecord(recordId);

    const metadata = Object.freeze({
      id: this.#buildId('transparency-report', recordId),
      tenantId: this.tenantId,
      recordId,
      title: report.title || 'AI Insight Transparency Report',
      audience: report.audience || 'enterprise',
      format: report.format || 'pdf',
      sections: report.sections || [
        'executive-summary',
        'ai-usage-disclosure',
        'decision-disclosure',
        'model-disclosure',
        'data-lineage',
        'data-provenance',
        'processing-transparency',
        'source-traceability',
        'regulatory-transparency'
      ],
      metadata: this.#normalizeMetadata(report.metadata || {}),
      createdAt: this.#timestamp(),
      version: this.version
    });

    this.reportMetadataRegistry.set(metadata.id, metadata);
    return metadata;
  }

  createDashboardMetadata(recordId, dashboard = {}) {
    this.#getRecord(recordId);

    const metadata = Object.freeze({
      id: this.#buildId('transparency-dashboard', recordId),
      tenantId: this.tenantId,
      recordId,
      title: dashboard.title || 'Enterprise Transparency Dashboard',
      widgets: dashboard.widgets || [
        'transparency-score',
        'lineage-map',
        'provenance-map',
        'source-traceability',
        'processing-timeline',
        'disclosure-readiness',
        'regulatory-view'
      ],
      refreshPolicy: dashboard.refreshPolicy || 'on-demand',
      metadata: this.#normalizeMetadata(dashboard.metadata || {}),
      createdAt: this.#timestamp(),
      version: this.version
    });

    this.dashboardMetadataRegistry.set(metadata.id, metadata);
    return metadata;
  }

  registerTransparencyAPI(apiId, definition = {}) {
    this.#assertRequired(apiId, 'apiId');

    const api = Object.freeze({
      id: apiId,
      name: definition.name || apiId,
      version: definition.version || this.version,
      methods: definition.methods || [],
      scopes: definition.scopes || [],
      enabled: definition.enabled !== false,
      metadata: this.#normalizeMetadata(definition.metadata || {}),
      registeredAt: this.#timestamp()
    });

    this.apiRegistry.set(apiId, api);
    return api;
  }

  registerExtension(extensionId, extension = {}) {
    this.#assertRequired(extensionId, 'extensionId');

    const normalized = Object.freeze({
      id: extensionId,
      name: extension.name || extensionId,
      type: extension.type || 'transparency-extension',
      version: extension.version || this.version,
      capabilities: extension.capabilities || [],
      enabled: extension.enabled !== false,
      metadata: this.#normalizeMetadata(extension.metadata || {}),
      registeredAt: this.#timestamp()
    });

    this.extensionRegistry.set(extensionId, normalized);
    return normalized;
  }

  getTransparencyRecord(recordId) {
    return this.#getRecord(recordId);
  }

  getTransparencyHistory(recordId) {
    return Object.freeze([...(this.transparencyHistory.get(recordId) || [])]);
  }

  getTransparencySnapshots(recordId) {
    return Object.freeze([...(this.transparencySnapshots.get(recordId) || [])]);
  }

  getTransparencyMetrics(recordId) {
    return this.metricRegistry.get(recordId) || null;
  }

  getTransparencyCatalog() {
    return Object.freeze(Array.from(this.catalog.values()));
  }

  exportTransparencyState() {
    return Object.freeze({
      tenantId: this.tenantId,
      version: this.version,
      status: this.status,
      transparencyRegistry: Array.from(this.transparencyRegistry.entries()),
      transparencyMetadata: Array.from(this.transparencyMetadata.entries()),
      transparencySnapshots: Array.from(this.transparencySnapshots.entries()),
      transparencyHistory: Array.from(this.transparencyHistory.entries()),
      lineageRegistry: Array.from(this.lineageRegistry.entries()),
      provenanceRegistry: Array.from(this.provenanceRegistry.entries()),
      traceabilityRegistry: Array.from(this.traceabilityRegistry.entries()),
      disclosureRegistry: Array.from(this.disclosureRegistry.entries()),
      metricRegistry: Array.from(this.metricRegistry.entries()),
      reportMetadataRegistry: Array.from(this.reportMetadataRegistry.entries()),
      dashboardMetadataRegistry: Array.from(this.dashboardMetadataRegistry.entries()),
      apiRegistry: Array.from(this.apiRegistry.entries()),
      extensionRegistry: Array.from(this.extensionRegistry.entries()),
      exportedAt: this.#timestamp()
    });
  }

  #getRecord(recordId) {
    this.#assertRequired(recordId, 'recordId');

    const record = this.transparencyRegistry.get(recordId);

    if (!record) {
      throw new Error(`Transparency record not found: ${recordId}`);
    }

    return record;
  }

  #normalizeInputTransparency(input) {
    return Object.freeze({
      schema: input.schema || null,
      fields: input.fields || [],
      sensitivity: input.sensitivity || 'unspecified',
      validationStatus: input.validationStatus || 'unknown',
      transformations: input.transformations || [],
      metadata: this.#normalizeMetadata(input.metadata || {})
    });
  }

  #normalizeOutputTransparency(output) {
    return Object.freeze({
      schema: output.schema || null,
      fields: output.fields || [],
      confidence: output.confidence ?? null,
      uncertainty: output.uncertainty ?? null,
      decisionImpact: output.decisionImpact || 'unspecified',
      limitations: output.limitations || [],
      metadata: this.#normalizeMetadata(output.metadata || {})
    });
  }

  #normalizeProcessingTransparency(processing) {
    return Object.freeze({
      pipelineId: processing.pipelineId || null,
      stages: processing.stages || [],
      algorithms: processing.algorithms || [],
      transformations: processing.transformations || [],
      validationSteps: processing.validationSteps || [],
      executionMetadata: processing.executionMetadata || {},
      processingTimeMs: processing.processingTimeMs ?? null,
      metadata: this.#normalizeMetadata(processing.metadata || {})
    });
  }

  #normalizeSources(sources) {
    return Object.freeze(
      sources.map((source) =>
        Object.freeze({
          id: source.id || this.#buildId('source', 'anonymous'),
          name: source.name || 'Unnamed Source',
          type: source.type || 'unknown',
          origin: source.origin || 'unspecified',
          freshness: source.freshness || 'unknown',
          reliability: source.reliability || 'unrated',
          license: source.license || 'unspecified',
          metadata: this.#normalizeMetadata(source.metadata || {})
        })
      )
    );
  }

  #normalizeLineage(lineage) {
    return Object.freeze(
      lineage.map((node) =>
        Object.freeze({
          id: node.id || this.#buildId('lineage-node', 'anonymous'),
          parentId: node.parentId || null,
          type: node.type || 'data-node',
          name: node.name || 'Unnamed Lineage Node',
          operation: node.operation || 'unspecified',
          timestamp: node.timestamp || this.#timestamp(),
          metadata: this.#normalizeMetadata(node.metadata || {})
        })
      )
    );
  }

  #normalizeProvenance(provenance) {
    return Object.freeze({
      origin: provenance.origin || 'unspecified',
      owner: provenance.owner || null,
      acquisitionMethod: provenance.acquisitionMethod || 'unspecified',
      acquisitionTimestamp: provenance.acquisitionTimestamp || null,
      sourceSystem: provenance.sourceSystem || null,
      chainOfCustody: provenance.chainOfCustody || [],
      metadata: this.#normalizeMetadata(provenance.metadata || {})
    });
  }

  #normalizeMetadata(metadata) {
    return Object.freeze({
      ...metadata,
      tenantId: metadata.tenantId || this.tenantId
    });
  }

  #buildDecisionDisclosure(record) {
    return Object.freeze({
      decisionId: record.decisionId,
      insightId: record.insightId,
      outputSummary: record.outputTransparency,
      decisionImpact: record.outputTransparency.decisionImpact,
      limitations: record.outputTransparency.limitations
    });
  }

  #buildAIUsageDisclosure(record) {
    return Object.freeze({
      aiUsed: true,
      insightId: record.insightId,
      modelId: record.modelId,
      workflowId: record.workflowId,
      executionId: record.executionId,
      transparencyLevel: record.transparencyLevel,
      profile: record.profile
    });
  }

  #buildModelDisclosure(record) {
    return Object.freeze({
      modelId: record.modelId,
      algorithms: record.processingTransparency.algorithms,
      validationSteps: record.processingTransparency.validationSteps,
      confidence: record.outputTransparency.confidence,
      uncertainty: record.outputTransparency.uncertainty
    });
  }

  #buildHumanReadableSummary(record, audience) {
    return {
      audience,
      summary: `AI Insight ${record.insightId} processed with transparency level ${record.transparencyLevel}. Data sources, lineage, provenance, input, output and processing metadata are available for enterprise disclosure.`,
      generatedAt: this.#timestamp()
    };
  }

  #calculateCompletenessScore(record) {
    const checks = [
      Boolean(record.inputTransparency),
      Boolean(record.outputTransparency),
      Boolean(record.processingTransparency),
      record.sourceDisclosure.length > 0,
      record.dataLineage.length > 0,
      Boolean(record.dataProvenance.origin)
    ];

    return this.#percentage(checks.filter(Boolean).length, checks.length);
  }

  #calculateLineageCoverage(record) {
    return record.dataLineage.length > 0 ? 100 : 0;
  }

  #calculateProvenanceCoverage(record) {
    return record.dataProvenance.origin !== 'unspecified' ? 100 : 0;
  }

  #calculateSourceCoverage(record) {
    return record.sourceDisclosure.length > 0 ? 100 : 0;
  }

  #calculateProcessingCoverage(record) {
    const processing = record.processingTransparency;

    const checks = [
      processing.stages.length > 0,
      processing.algorithms.length > 0,
      processing.transformations.length > 0,
      processing.validationSteps.length > 0
    ];

    return this.#percentage(checks.filter(Boolean).length, checks.length);
  }

  #calculateDisclosureReadiness(record) {
    const checks = [
      record.sourceDisclosure.length > 0,
      record.dataLineage.length > 0,
      record.dataProvenance.origin !== 'unspecified',
      Boolean(record.outputTransparency),
      Boolean(record.processingTransparency)
    ];

    return this.#percentage(checks.filter(Boolean).length, checks.length);
  }

  #defaultRuleEvaluation(rule, record) {
    if (rule.scope === 'lineage') return record.dataLineage.length > 0;
    if (rule.scope === 'provenance') return record.dataProvenance.origin !== 'unspecified';
    if (rule.scope === 'sources') return record.sourceDisclosure.length > 0;
    if (rule.scope === 'processing') return record.processingTransparency.stages.length > 0;
    return true;
  }

  #percentage(value, total) {
    if (total === 0) return 0;
    return Number(((value / total) * 100).toFixed(2));
  }

  #getDisclosuresByRecord(recordId) {
    return Array.from(this.disclosureRegistry.values()).filter(
      (disclosure) => disclosure.recordId === recordId
    );
  }

  #appendHistory(recordId, event) {
    if (!this.transparencyHistory.has(recordId)) {
      this.transparencyHistory.set(recordId, []);
    }

    this.transparencyHistory.get(recordId).push(Object.freeze(event));
  }

  #emitAudit(eventType, payload) {
    if (this.audit && typeof this.audit.record === 'function') {
      this.audit.record({
        eventType,
        tenantId: this.tenantId,
        payload,
        timestamp: this.#timestamp()
      });
      return;
    }

    if (this.logger && typeof this.logger.debug === 'function') {
      this.logger.debug(`[AIInsightTransparencyManager] ${eventType}`, payload);
    }
  }

  #buildId(prefix, seed) {
    return `${prefix}_${seed}_${this.clock().getTime()}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }

  #timestamp() {
    return this.clock().toISOString();
  }

  #assertRequired(value, fieldName) {
    if (value === undefined || value === null || value === '') {
      throw new Error(`Missing required field: ${fieldName}`);
    }
  }
}

export default AIInsightTransparencyManager;