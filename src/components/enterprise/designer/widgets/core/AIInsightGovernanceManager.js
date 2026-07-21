/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File: AIInsightGovernanceManager.js
 *
 * Enterprise Governance Manager for the AI Insight Layer.
 *
 * Responsibilities:
 * - Governs the AI Insight ecosystem without executing insights.
 * - Coordinates governance domains, rules, standards, controls, risks,
 *   compliance mappings, ownership, approvals, exceptions, monitoring metadata,
 *   reporting metadata, scorecards and audit references.
 * - Integrates with existing AI Insight managers through dependency injection.
 *
 * Non-responsibilities:
 * - Does not execute AI Insights.
 * - Does not orchestrate executions.
 * - Does not manage workflows directly.
 * - Does not define or enforce low-level policies directly.
 * - Does not replace Engine, Registry, Metadata, Provider, Orchestration,
 *   Workflow or Policy managers.
 */

class AIInsightGovernanceManager {
  constructor(options = {}) {
    this._validateConstructorOptions(options);

    this.engine = options.engine || null;
    this.registry = options.registry || null;
    this.metadataManager = options.metadataManager || null;
    this.providerManager = options.providerManager || null;
    this.orchestrationManager = options.orchestrationManager || null;
    this.workflowManager = options.workflowManager || null;
    this.policyManager = options.policyManager || null;

    this.tenantId = options.tenantId || 'default';
    this.environment = options.environment || 'production';
    this.namespace = options.namespace || 'inteliora.ai.insight.governance';

    this.clock = options.clock || (() => new Date());
    this.idGenerator = options.idGenerator || AIInsightGovernanceManager.defaultIdGenerator;

    this.registryStore = new Map();
    this.domainStore = new Map();
    this.frameworkStore = new Map();
    this.modelStore = new Map();
    this.ruleStore = new Map();
    this.standardStore = new Map();
    this.guidelineStore = new Map();
    this.policyReferenceStore = new Map();
    this.controlStore = new Map();
    this.ownerStore = new Map();
    this.committeeStore = new Map();
    this.reviewStore = new Map();
    this.approvalStore = new Map();
    this.exceptionStore = new Map();
    this.escalationStore = new Map();
    this.riskStore = new Map();
    this.complianceStore = new Map();
    this.metricStore = new Map();
    this.kpiStore = new Map();
    this.scorecardStore = new Map();
    this.reportStore = new Map();
    this.dashboardMetadataStore = new Map();
    this.auditReferenceStore = new Map();
    this.documentationStore = new Map();
    this.versionStore = new Map();
    this.dependencyStore = new Map();
    this.extensionStore = new Map();
    this.decisionStore = new Map();

    this.lifecycleEvents = [];
    this.governanceEvents = [];
    this.enforcementEvents = [];
    this.healthSnapshots = [];

    this.status = 'initialized';
    this.createdAt = this._now();
    this.updatedAt = this.createdAt;

    Object.seal(this);
  }

  static defaultIdGenerator(prefix = 'gov') {
    const random = Math.random().toString(36).slice(2, 12);
    const time = Date.now().toString(36);
    return `${prefix}_${time}_${random}`;
  }

  initialize(config = {}) {
    this._assertObject(config, 'config');

    const initializationRecord = this._createRecord('governance_initialization', {
      tenantId: this.tenantId,
      environment: this.environment,
      namespace: this.namespace,
      config: this._safeClone(config),
      dependencies: this.getDependencyStatus()
    });

    this.status = 'active';
    this.updatedAt = this._now();
    this.lifecycleEvents.push(initializationRecord);

    return initializationRecord;
  }

  registerGovernanceDomain(domain) {
    const record = this._normalizeGovernanceEntity(domain, 'governance_domain');
    this._requireFields(record, ['name', 'scope']);

    record.status = record.status || 'active';
    record.controls = Array.isArray(record.controls) ? record.controls : [];
    record.risks = Array.isArray(record.risks) ? record.risks : [];
    record.policyReferences = Array.isArray(record.policyReferences) ? record.policyReferences : [];
    record.standards = Array.isArray(record.standards) ? record.standards : [];
    record.guidelines = Array.isArray(record.guidelines) ? record.guidelines : [];

    this.domainStore.set(record.id, record);
    this._recordGovernanceEvent('domain_registered', record);

    return record;
  }

  registerGovernanceFramework(framework) {
    const record = this._normalizeGovernanceEntity(framework, 'governance_framework');
    this._requireFields(record, ['name', 'version']);

    record.domains = Array.isArray(record.domains) ? record.domains : [];
    record.rules = Array.isArray(record.rules) ? record.rules : [];
    record.controls = Array.isArray(record.controls) ? record.controls : [];
    record.complianceMappings = Array.isArray(record.complianceMappings) ? record.complianceMappings : [];

    this.frameworkStore.set(record.id, record);
    this._recordGovernanceEvent('framework_registered', record);

    return record;
  }

  registerGovernanceModel(model) {
    const record = this._normalizeGovernanceEntity(model, 'governance_model');
    this._requireFields(record, ['name', 'modelType']);

    record.decisionCriteria = Array.isArray(record.decisionCriteria) ? record.decisionCriteria : [];
    record.evaluationDimensions = Array.isArray(record.evaluationDimensions) ? record.evaluationDimensions : [];
    record.controlReferences = Array.isArray(record.controlReferences) ? record.controlReferences : [];

    this.modelStore.set(record.id, record);
    this._recordGovernanceEvent('model_registered', record);

    return record;
  }

  registerGovernanceRule(rule) {
    const record = this._normalizeGovernanceEntity(rule, 'governance_rule');
    this._requireFields(record, ['name', 'domainId', 'severity']);

    record.conditions = Array.isArray(record.conditions) ? record.conditions : [];
    record.actions = Array.isArray(record.actions) ? record.actions : [];
    record.policyReferences = Array.isArray(record.policyReferences) ? record.policyReferences : [];
    record.enforcementMode = record.enforcementMode || 'advisory';

    this.ruleStore.set(record.id, record);
    this._recordGovernanceEvent('rule_registered', record);

    return record;
  }

  registerGovernanceStandard(standard) {
    const record = this._normalizeGovernanceEntity(standard, 'governance_standard');
    this._requireFields(record, ['name', 'standardType']);

    record.requirements = Array.isArray(record.requirements) ? record.requirements : [];
    record.applicableDomains = Array.isArray(record.applicableDomains) ? record.applicableDomains : [];

    this.standardStore.set(record.id, record);
    this._recordGovernanceEvent('standard_registered', record);

    return record;
  }

  registerGovernanceGuideline(guideline) {
    const record = this._normalizeGovernanceEntity(guideline, 'governance_guideline');
    this._requireFields(record, ['name', 'domainId']);

    record.recommendations = Array.isArray(guideline.recommendations) ? guideline.recommendations : [];

    this.guidelineStore.set(record.id, record);
    this._recordGovernanceEvent('guideline_registered', record);

    return record;
  }

  registerPolicyReference(reference) {
    const record = this._normalizeGovernanceEntity(reference, 'governance_policy_reference');
    this._requireFields(record, ['name', 'policyId']);

    record.source = record.source || 'AIInsightPolicyManager';
    record.relationship = record.relationship || 'referenced';

    this.policyReferenceStore.set(record.id, record);
    this._recordGovernanceEvent('policy_reference_registered', record);

    return record;
  }

  registerGovernanceControl(control) {
    const record = this._normalizeGovernanceEntity(control, 'governance_control');
    this._requireFields(record, ['name', 'controlType', 'domainId']);

    record.frequency = record.frequency || 'continuous';
    record.ownerId = record.ownerId || null;
    record.evidenceRequirements = Array.isArray(record.evidenceRequirements) ? record.evidenceRequirements : [];
    record.status = record.status || 'active';

    this.controlStore.set(record.id, record);
    this._recordGovernanceEvent('control_registered', record);

    return record;
  }

  registerGovernanceOwner(owner) {
    const record = this._normalizeGovernanceEntity(owner, 'governance_owner');
    this._requireFields(record, ['name', 'ownershipType']);

    record.responsibilities = Array.isArray(record.responsibilities) ? record.responsibilities : [];
    record.accountabilities = Array.isArray(record.accountabilities) ? record.accountabilities : [];
    record.delegations = Array.isArray(record.delegations) ? record.delegations : [];

    this.ownerStore.set(record.id, record);
    this._recordGovernanceEvent('owner_registered', record);

    return record;
  }

  registerGovernanceCommittee(committee) {
    const record = this._normalizeGovernanceEntity(committee, 'governance_committee');
    this._requireFields(record, ['name']);

    record.members = Array.isArray(record.members) ? record.members : [];
    record.mandate = record.mandate || '';
    record.approvalAuthority = Boolean(record.approvalAuthority);

    this.committeeStore.set(record.id, record);
    this._recordGovernanceEvent('committee_registered', record);

    return record;
  }

  createGovernanceDecision(decision) {
    const record = this._normalizeGovernanceEntity(decision, 'governance_decision');
    this._requireFields(record, ['name', 'decisionType']);

    record.status = record.status || 'draft';
    record.criteria = Array.isArray(record.criteria) ? record.criteria : [];
    record.outcome = record.outcome || null;
    record.rationale = record.rationale || '';
    record.approverIds = Array.isArray(record.approverIds) ? record.approverIds : [];

    this.decisionStore.set(record.id, record);
    this._recordGovernanceEvent('decision_created', record);

    return record;
  }

  submitGovernanceReview(review) {
    const record = this._normalizeGovernanceEntity(review, 'governance_review');
    this._requireFields(record, ['name', 'targetType', 'targetId']);

    record.status = record.status || 'submitted';
    record.findings = Array.isArray(record.findings) ? record.findings : [];
    record.recommendations = Array.isArray(record.recommendations) ? record.recommendations : [];

    this.reviewStore.set(record.id, record);
    this._recordGovernanceEvent('review_submitted', record);

    return record;
  }

  approveGovernanceItem(approval) {
    const record = this._normalizeGovernanceEntity(approval, 'governance_approval');
    this._requireFields(record, ['targetType', 'targetId', 'approverId']);

    record.status = record.status || 'approved';
    record.approvedAt = this._now();

    this.approvalStore.set(record.id, record);
    this._recordGovernanceEvent('item_approved', record);

    return record;
  }

  registerGovernanceException(exception) {
    const record = this._normalizeGovernanceEntity(exception, 'governance_exception');
    this._requireFields(record, ['targetType', 'targetId', 'reason']);

    record.status = record.status || 'open';
    record.riskAcceptance = record.riskAcceptance || null;
    record.expiresAt = record.expiresAt || null;

    this.exceptionStore.set(record.id, record);
    this._recordGovernanceEvent('exception_registered', record);

    return record;
  }

  registerGovernanceEscalation(escalation) {
    const record = this._normalizeGovernanceEntity(escalation, 'governance_escalation');
    this._requireFields(record, ['targetType', 'targetId', 'severity']);

    record.status = record.status || 'open';
    record.assignedTo = record.assignedTo || null;

    this.escalationStore.set(record.id, record);
    this._recordGovernanceEvent('escalation_registered', record);

    return record;
  }

  registerGovernanceRisk(risk) {
    const record = this._normalizeGovernanceEntity(risk, 'governance_risk');
    this._requireFields(record, ['name', 'riskType', 'classification']);

    record.likelihood = record.likelihood || 'medium';
    record.impact = record.impact || 'medium';
    record.mitigationControls = Array.isArray(record.mitigationControls) ? record.mitigationControls : [];
    record.status = record.status || 'active';

    this.riskStore.set(record.id, record);
    this._recordGovernanceEvent('risk_registered', record);

    return record;
  }

  registerComplianceMapping(mapping) {
    const record = this._normalizeGovernanceEntity(mapping, 'governance_compliance_mapping');
    this._requireFields(record, ['name', 'standardId']);

    record.requirements = Array.isArray(record.requirements) ? record.requirements : [];
    record.controlMappings = Array.isArray(record.controlMappings) ? record.controlMappings : [];
    record.status = record.status || 'mapped';

    this.complianceStore.set(record.id, record);
    this._recordGovernanceEvent('compliance_mapping_registered', record);

    return record;
  }

  registerGovernanceMetric(metric) {
    const record = this._normalizeGovernanceEntity(metric, 'governance_metric');
    this._requireFields(record, ['name', 'metricType']);

    record.calculation = record.calculation || null;
    record.unit = record.unit || 'count';
    record.target = Object.prototype.hasOwnProperty.call(record, 'target') ? record.target : null;

    this.metricStore.set(record.id, record);
    this._recordGovernanceEvent('metric_registered', record);

    return record;
  }

  registerGovernanceKPI(kpi) {
    const record = this._normalizeGovernanceEntity(kpi, 'governance_kpi');
    this._requireFields(record, ['name']);

    record.metrics = Array.isArray(record.metrics) ? record.metrics : [];
    record.thresholds = record.thresholds || {};
    record.status = record.status || 'active';

    this.kpiStore.set(record.id, record);
    this._recordGovernanceEvent('kpi_registered', record);

    return record;
  }

  createGovernanceScorecard(scorecard) {
    const record = this._normalizeGovernanceEntity(scorecard, 'governance_scorecard');
    this._requireFields(record, ['name']);

    record.kpis = Array.isArray(record.kpis) ? record.kpis : [];
    record.metrics = Array.isArray(record.metrics) ? record.metrics : [];
    record.period = record.period || 'current';

    this.scorecardStore.set(record.id, record);
    this._recordGovernanceEvent('scorecard_created', record);

    return record;
  }

  createGovernanceReportMetadata(report) {
    const record = this._normalizeGovernanceEntity(report, 'governance_report_metadata');
    this._requireFields(record, ['name', 'reportType']);

    record.sections = Array.isArray(record.sections) ? record.sections : [];
    record.audience = Array.isArray(record.audience) ? record.audience : [];
    record.refreshPolicy = record.refreshPolicy || 'manual';

    this.reportStore.set(record.id, record);
    this._recordGovernanceEvent('report_metadata_created', record);

    return record;
  }

  createDashboardMetadata(dashboard) {
    const record = this._normalizeGovernanceEntity(dashboard, 'governance_dashboard_metadata');
    this._requireFields(record, ['name']);

    record.widgets = Array.isArray(record.widgets) ? record.widgets : [];
    record.filters = Array.isArray(record.filters) ? record.filters : [];
    record.permissions = Array.isArray(record.permissions) ? record.permissions : [];

    this.dashboardMetadataStore.set(record.id, record);
    this._recordGovernanceEvent('dashboard_metadata_created', record);

    return record;
  }

  registerAuditReference(reference) {
    const record = this._normalizeGovernanceEntity(reference, 'governance_audit_reference');
    this._requireFields(record, ['targetType', 'targetId']);

    record.auditType = record.auditType || 'governance';
    record.evidence = Array.isArray(record.evidence) ? record.evidence : [];

    this.auditReferenceStore.set(record.id, record);
    this._recordGovernanceEvent('audit_reference_registered', record);

    return record;
  }

  registerDocumentation(documentation) {
    const record = this._normalizeGovernanceEntity(documentation, 'governance_documentation');
    this._requireFields(record, ['name', 'documentType']);

    record.uri = record.uri || null;
    record.contentHash = record.contentHash || null;
    record.status = record.status || 'published';

    this.documentationStore.set(record.id, record);
    this._recordGovernanceEvent('documentation_registered', record);

    return record;
  }

  publishGovernanceVersion(version) {
    const record = this._normalizeGovernanceEntity(version, 'governance_version');
    this._requireFields(record, ['name', 'version']);

    record.status = record.status || 'published';
    record.publishedAt = this._now();
    record.changeSet = Array.isArray(record.changeSet) ? record.changeSet : [];

    this.versionStore.set(record.id, record);
    this._recordGovernanceEvent('version_published', record);

    return record;
  }

  registerGovernanceDependency(dependency) {
    const record = this._normalizeGovernanceEntity(dependency, 'governance_dependency');
    this._requireFields(record, ['sourceType', 'sourceId', 'targetType', 'targetId']);

    record.relationship = record.relationship || 'depends_on';

    this.dependencyStore.set(record.id, record);
    this._recordGovernanceEvent('dependency_registered', record);

    return record;
  }

  registerGovernanceExtension(extension) {
    const record = this._normalizeGovernanceEntity(extension, 'governance_extension');
    this._requireFields(record, ['name', 'extensionType']);

    record.capabilities = Array.isArray(record.capabilities) ? record.capabilities : [];
    record.status = record.status || 'available';

    this.extensionStore.set(record.id, record);
    this._recordGovernanceEvent('extension_registered', record);

    return record;
  }

  validateGovernanceState() {
    const findings = [];

    this.ruleStore.forEach((rule) => {
      if (rule.domainId && !this.domainStore.has(rule.domainId)) {
        findings.push(this._finding('missing_domain', 'high', 'Rule references a missing governance domain.', rule));
      }
    });

    this.controlStore.forEach((control) => {
      if (control.domainId && !this.domainStore.has(control.domainId)) {
        findings.push(this._finding('missing_domain', 'high', 'Control references a missing governance domain.', control));
      }

      if (control.ownerId && !this.ownerStore.has(control.ownerId)) {
        findings.push(this._finding('missing_owner', 'medium', 'Control references a missing owner.', control));
      }
    });

    this.complianceStore.forEach((mapping) => {
      if (mapping.standardId && !this.standardStore.has(mapping.standardId)) {
        findings.push(this._finding('missing_standard', 'high', 'Compliance mapping references a missing standard.', mapping));
      }
    });

    this.dependencyStore.forEach((dependency) => {
      if (dependency.sourceId === dependency.targetId && dependency.sourceType === dependency.targetType) {
        findings.push(this._finding('self_dependency', 'critical', 'Governance dependency cannot target itself.', dependency));
      }
    });

    const validation = this._createRecord('governance_validation', {
      valid: findings.length === 0,
      findings
    });

    this.lifecycleEvents.push(validation);
    return validation;
  }

  enforceGovernance(context = {}) {
    this._assertObject(context, 'context');

    const validation = this.validateGovernanceState();
    const activeRules = this.listGovernanceRules({ status: 'active' });

    const enforcement = this._createRecord('governance_enforcement', {
      context: this._safeClone(context),
      validation,
      evaluatedRules: activeRules.length,
      mode: 'metadata_enforcement',
      result: validation.valid ? 'passed' : 'requires_attention'
    });

    this.enforcementEvents.push(enforcement);
    this._recordGovernanceEvent('governance_enforced', enforcement);

    return enforcement;
  }

  assessGovernanceHealth() {
    const validation = this.validateGovernanceState();

    const snapshot = this._createRecord('governance_health_snapshot', {
      status: validation.valid ? 'healthy' : 'degraded',
      domains: this.domainStore.size,
      frameworks: this.frameworkStore.size,
      rules: this.ruleStore.size,
      controls: this.controlStore.size,
      risks: this.riskStore.size,
      complianceMappings: this.complianceStore.size,
      exceptions: this.exceptionStore.size,
      escalations: this.escalationStore.size,
      findings: validation.payload.findings.length
    });

    this.healthSnapshots.push(snapshot);
    return snapshot;
  }

  discoverGovernanceCatalog() {
    return {
      tenantId: this.tenantId,
      environment: this.environment,
      namespace: this.namespace,
      domains: this.listGovernanceDomains(),
      frameworks: this.listGovernanceFrameworks(),
      models: this.listGovernanceModels(),
      rules: this.listGovernanceRules(),
      standards: this.listGovernanceStandards(),
      guidelines: this.listGovernanceGuidelines(),
      policyReferences: this.listPolicyReferences(),
      controls: this.listGovernanceControls(),
      owners: this.listGovernanceOwners(),
      committees: this.listGovernanceCommittees(),
      risks: this.listGovernanceRisks(),
      complianceMappings: this.listComplianceMappings(),
      kpis: this.listGovernanceKPIs(),
      metrics: this.listGovernanceMetrics(),
      scorecards: this.listGovernanceScorecards(),
      reports: this.listGovernanceReports(),
      dashboards: this.listGovernanceDashboardMetadata(),
      extensions: this.listGovernanceExtensions()
    };
  }

  searchGovernance(query = {}) {
    this._assertObject(query, 'query');

    const stores = this._getSearchableStores();
    const results = [];

    stores.forEach(({ type, store }) => {
      store.forEach((item) => {
        if (this._matchesQuery(item, query)) {
          results.push({
            type,
            item: this._safeClone(item)
          });
        }
      });
    });

    return results;
  }

  filterGovernance(predicate) {
    if (typeof predicate !== 'function') {
      throw new TypeError('predicate must be a function');
    }

    return this.searchGovernance({}).filter((entry) => predicate(entry.item, entry.type));
  }

  getGovernanceAnalyticsMetadata() {
    return {
      tenantId: this.tenantId,
      generatedAt: this._now(),
      dimensions: [
        'domain',
        'framework',
        'rule',
        'control',
        'risk',
        'compliance',
        'owner',
        'exception',
        'escalation',
        'approval',
        'review'
      ],
      measures: [
        'count',
        'activeCount',
        'openExceptions',
        'openEscalations',
        'criticalRisks',
        'validationFindings',
        'controlsCoverage',
        'complianceCoverage'
      ],
      stores: {
        domains: this.domainStore.size,
        frameworks: this.frameworkStore.size,
        rules: this.ruleStore.size,
        controls: this.controlStore.size,
        risks: this.riskStore.size,
        complianceMappings: this.complianceStore.size,
        metrics: this.metricStore.size,
        kpis: this.kpiStore.size
      }
    };
  }

  getDependencyStatus() {
    return {
      engine: Boolean(this.engine),
      registry: Boolean(this.registry),
      metadataManager: Boolean(this.metadataManager),
      providerManager: Boolean(this.providerManager),
      orchestrationManager: Boolean(this.orchestrationManager),
      workflowManager: Boolean(this.workflowManager),
      policyManager: Boolean(this.policyManager)
    };
  }

  exportGovernanceState() {
    return {
      tenantId: this.tenantId,
      environment: this.environment,
      namespace: this.namespace,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      stores: {
        registry: this._mapToArray(this.registryStore),
        domains: this._mapToArray(this.domainStore),
        frameworks: this._mapToArray(this.frameworkStore),
        models: this._mapToArray(this.modelStore),
        rules: this._mapToArray(this.ruleStore),
        standards: this._mapToArray(this.standardStore),
        guidelines: this._mapToArray(this.guidelineStore),
        policyReferences: this._mapToArray(this.policyReferenceStore),
        controls: this._mapToArray(this.controlStore),
        owners: this._mapToArray(this.ownerStore),
        committees: this._mapToArray(this.committeeStore),
        reviews: this._mapToArray(this.reviewStore),
        approvals: this._mapToArray(this.approvalStore),
        exceptions: this._mapToArray(this.exceptionStore),
        escalations: this._mapToArray(this.escalationStore),
        risks: this._mapToArray(this.riskStore),
        compliance: this._mapToArray(this.complianceStore),
        metrics: this._mapToArray(this.metricStore),
        kpis: this._mapToArray(this.kpiStore),
        scorecards: this._mapToArray(this.scorecardStore),
        reports: this._mapToArray(this.reportStore),
        dashboardMetadata: this._mapToArray(this.dashboardMetadataStore),
        auditReferences: this._mapToArray(this.auditReferenceStore),
        documentation: this._mapToArray(this.documentationStore),
        versions: this._mapToArray(this.versionStore),
        dependencies: this._mapToArray(this.dependencyStore),
        extensions: this._mapToArray(this.extensionStore),
        decisions: this._mapToArray(this.decisionStore)
      },
      lifecycleEvents: this._safeClone(this.lifecycleEvents),
      governanceEvents: this._safeClone(this.governanceEvents),
      enforcementEvents: this._safeClone(this.enforcementEvents),
      healthSnapshots: this._safeClone(this.healthSnapshots)
    };
  }

  importGovernanceState(state) {
    this._assertObject(state, 'state');

    if (!state.stores || typeof state.stores !== 'object') {
      throw new Error('Invalid governance state: missing stores.');
    }

    this.registryStore = this._arrayToMap(state.stores.registry);
    this.domainStore = this._arrayToMap(state.stores.domains);
    this.frameworkStore = this._arrayToMap(state.stores.frameworks);
    this.modelStore = this._arrayToMap(state.stores.models);
    this.ruleStore = this._arrayToMap(state.stores.rules);
    this.standardStore = this._arrayToMap(state.stores.standards);
    this.guidelineStore = this._arrayToMap(state.stores.guidelines);
    this.policyReferenceStore = this._arrayToMap(state.stores.policyReferences);
    this.controlStore = this._arrayToMap(state.stores.controls);
    this.ownerStore = this._arrayToMap(state.stores.owners);
    this.committeeStore = this._arrayToMap(state.stores.committees);
    this.reviewStore = this._arrayToMap(state.stores.reviews);
    this.approvalStore = this._arrayToMap(state.stores.approvals);
    this.exceptionStore = this._arrayToMap(state.stores.exceptions);
    this.escalationStore = this._arrayToMap(state.stores.escalations);
    this.riskStore = this._arrayToMap(state.stores.risks);
    this.complianceStore = this._arrayToMap(state.stores.compliance);
    this.metricStore = this._arrayToMap(state.stores.metrics);
    this.kpiStore = this._arrayToMap(state.stores.kpis);
    this.scorecardStore = this._arrayToMap(state.stores.scorecards);
    this.reportStore = this._arrayToMap(state.stores.reports);
    this.dashboardMetadataStore = this._arrayToMap(state.stores.dashboardMetadata);
    this.auditReferenceStore = this._arrayToMap(state.stores.auditReferences);
    this.documentationStore = this._arrayToMap(state.stores.documentation);
    this.versionStore = this._arrayToMap(state.stores.versions);
    this.dependencyStore = this._arrayToMap(state.stores.dependencies);
    this.extensionStore = this._arrayToMap(state.stores.extensions);
    this.decisionStore = this._arrayToMap(state.stores.decisions);

    this.lifecycleEvents = Array.isArray(state.lifecycleEvents) ? state.lifecycleEvents : [];
    this.governanceEvents = Array.isArray(state.governanceEvents) ? state.governanceEvents : [];
    this.enforcementEvents = Array.isArray(state.enforcementEvents) ? state.enforcementEvents : [];
    this.healthSnapshots = Array.isArray(state.healthSnapshots) ? state.healthSnapshots : [];

    this.status = state.status || 'active';
    this.updatedAt = this._now();

    return this.exportGovernanceState();
  }

  listGovernanceDomains(filter = {}) {
    return this._list(this.domainStore, filter);
  }

  listGovernanceFrameworks(filter = {}) {
    return this._list(this.frameworkStore, filter);
  }

  listGovernanceModels(filter = {}) {
    return this._list(this.modelStore, filter);
  }

  listGovernanceRules(filter = {}) {
    return this._list(this.ruleStore, filter);
  }

  listGovernanceStandards(filter = {}) {
    return this._list(this.standardStore, filter);
  }

  listGovernanceGuidelines(filter = {}) {
    return this._list(this.guidelineStore, filter);
  }

  listPolicyReferences(filter = {}) {
    return this._list(this.policyReferenceStore, filter);
  }

  listGovernanceControls(filter = {}) {
    return this._list(this.controlStore, filter);
  }

  listGovernanceOwners(filter = {}) {
    return this._list(this.ownerStore, filter);
  }

  listGovernanceCommittees(filter = {}) {
    return this._list(this.committeeStore, filter);
  }

  listGovernanceRisks(filter = {}) {
    return this._list(this.riskStore, filter);
  }

  listComplianceMappings(filter = {}) {
    return this._list(this.complianceStore, filter);
  }

  listGovernanceMetrics(filter = {}) {
    return this._list(this.metricStore, filter);
  }

  listGovernanceKPIs(filter = {}) {
    return this._list(this.kpiStore, filter);
  }

  listGovernanceScorecards(filter = {}) {
    return this._list(this.scorecardStore, filter);
  }

  listGovernanceReports(filter = {}) {
    return this._list(this.reportStore, filter);
  }

  listGovernanceDashboardMetadata(filter = {}) {
    return this._list(this.dashboardMetadataStore, filter);
  }

  listGovernanceExtensions(filter = {}) {
    return this._list(this.extensionStore, filter);
  }

  getGovernanceItem(storeName, id) {
    if (!id || typeof id !== 'string') {
      throw new TypeError('id must be a non-empty string');
    }

    const store = this._resolveStore(storeName);
    const item = store.get(id);

    return item ? this._safeClone(item) : null;
  }

  updateGovernanceItem(storeName, id, patch = {}) {
    this._assertObject(patch, 'patch');

    const store = this._resolveStore(storeName);
    const existing = store.get(id);

    if (!existing) {
      throw new Error(`Governance item not found: ${storeName}/${id}`);
    }

    const updated = {
      ...existing,
      ...this._safeClone(patch),
      id: existing.id,
      type: existing.type,
      tenantId: existing.tenantId,
      createdAt: existing.createdAt,
      updatedAt: this._now()
    };

    store.set(id, updated);
    this._recordGovernanceEvent('item_updated', updated);

    return this._safeClone(updated);
  }

  removeGovernanceItem(storeName, id) {
    const store = this._resolveStore(storeName);
    const existing = store.get(id);

    if (!existing) {
      return false;
    }

    store.delete(id);
    this._recordGovernanceEvent('item_removed', existing);

    return true;
  }

  _normalizeGovernanceEntity(entity, type) {
    this._assertObject(entity, type);

    const now = this._now();

    return {
      ...this._safeClone(entity),
      id: entity.id || this.idGenerator(type),
      type,
      tenantId: entity.tenantId || this.tenantId,
      environment: entity.environment || this.environment,
      namespace: entity.namespace || this.namespace,
      version: entity.version || '1.0.0',
      tags: Array.isArray(entity.tags) ? entity.tags : [],
      metadata: entity.metadata && typeof entity.metadata === 'object' ? entity.metadata : {},
      createdAt: entity.createdAt || now,
      updatedAt: now
    };
  }

  _createRecord(type, payload) {
    return {
      id: this.idGenerator(type),
      type,
      tenantId: this.tenantId,
      environment: this.environment,
      namespace: this.namespace,
      payload: this._safeClone(payload),
      createdAt: this._now()
    };
  }

  _recordGovernanceEvent(eventType, payload) {
    const event = this._createRecord(eventType, payload);
    this.governanceEvents.push(event);
    this.updatedAt = this._now();
    return event;
  }

  _finding(code, severity, message, target) {
    return {
      code,
      severity,
      message,
      targetType: target.type,
      targetId: target.id,
      createdAt: this._now()
    };
  }

  _list(store, filter = {}) {
    this._assertObject(filter, 'filter');

    return Array.from(store.values())
      .filter((item) => this._matchesQuery(item, filter))
      .map((item) => this._safeClone(item));
  }

  _matchesQuery(item, query) {
    const keys = Object.keys(query);

    if (keys.length === 0) {
      return true;
    }

    return keys.every((key) => {
      const expected = query[key];

      if (expected === undefined || expected === null || expected === '') {
        return true;
      }

      const actual = item[key];

      if (Array.isArray(expected)) {
        return expected.includes(actual);
      }

      if (key === 'text') {
        const haystack = JSON.stringify(item).toLowerCase();
        return haystack.includes(String(expected).toLowerCase());
      }

      return actual === expected;
    });
  }

  _getSearchableStores() {
    return [
      { type: 'registry', store: this.registryStore },
      { type: 'domain', store: this.domainStore },
      { type: 'framework', store: this.frameworkStore },
      { type: 'model', store: this.modelStore },
      { type: 'rule', store: this.ruleStore },
      { type: 'standard', store: this.standardStore },
      { type: 'guideline', store: this.guidelineStore },
      { type: 'policyReference', store: this.policyReferenceStore },
      { type: 'control', store: this.controlStore },
      { type: 'owner', store: this.ownerStore },
      { type: 'committee', store: this.committeeStore },
      { type: 'review', store: this.reviewStore },
      { type: 'approval', store: this.approvalStore },
      { type: 'exception', store: this.exceptionStore },
      { type: 'escalation', store: this.escalationStore },
      { type: 'risk', store: this.riskStore },
      { type: 'compliance', store: this.complianceStore },
      { type: 'metric', store: this.metricStore },
      { type: 'kpi', store: this.kpiStore },
      { type: 'scorecard', store: this.scorecardStore },
      { type: 'report', store: this.reportStore },
      { type: 'dashboardMetadata', store: this.dashboardMetadataStore },
      { type: 'auditReference', store: this.auditReferenceStore },
      { type: 'documentation', store: this.documentationStore },
      { type: 'version', store: this.versionStore },
      { type: 'dependency', store: this.dependencyStore },
      { type: 'extension', store: this.extensionStore },
      { type: 'decision', store: this.decisionStore }
    ];
  }

  _resolveStore(storeName) {
    const stores = {
      registry: this.registryStore,
      domains: this.domainStore,
      frameworks: this.frameworkStore,
      models: this.modelStore,
      rules: this.ruleStore,
      standards: this.standardStore,
      guidelines: this.guidelineStore,
      policyReferences: this.policyReferenceStore,
      controls: this.controlStore,
      owners: this.ownerStore,
      committees: this.committeeStore,
      reviews: this.reviewStore,
      approvals: this.approvalStore,
      exceptions: this.exceptionStore,
      escalations: this.escalationStore,
      risks: this.riskStore,
      compliance: this.complianceStore,
      metrics: this.metricStore,
      kpis: this.kpiStore,
      scorecards: this.scorecardStore,
      reports: this.reportStore,
      dashboardMetadata: this.dashboardMetadataStore,
      auditReferences: this.auditReferenceStore,
      documentation: this.documentationStore,
      versions: this.versionStore,
      dependencies: this.dependencyStore,
      extensions: this.extensionStore,
      decisions: this.decisionStore
    };

    const store = stores[storeName];

    if (!store) {
      throw new Error(`Unknown governance store: ${storeName}`);
    }

    return store;
  }

  _validateConstructorOptions(options) {
    this._assertObject(options, 'options');

    if (options.tenantId && typeof options.tenantId !== 'string') {
      throw new TypeError('tenantId must be a string');
    }

    if (options.environment && typeof options.environment !== 'string') {
      throw new TypeError('environment must be a string');
    }

    if (options.namespace && typeof options.namespace !== 'string') {
      throw new TypeError('namespace must be a string');
    }

    if (options.clock && typeof options.clock !== 'function') {
      throw new TypeError('clock must be a function');
    }

    if (options.idGenerator && typeof options.idGenerator !== 'function') {
      throw new TypeError('idGenerator must be a function');
    }
  }

  _requireFields(object, fields) {
    fields.forEach((field) => {
      if (
        !Object.prototype.hasOwnProperty.call(object, field) ||
        object[field] === undefined ||
        object[field] === null ||
        object[field] === ''
      ) {
        throw new Error(`Missing required field: ${field}`);
      }
    });
  }

  _assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object`);
    }
  }

  _safeClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  _mapToArray(map) {
    return Array.from(map.values()).map((item) => this._safeClone(item));
  }

  _arrayToMap(items) {
    const map = new Map();

    if (!Array.isArray(items)) {
      return map;
    }

    items.forEach((item) => {
      if (item && item.id) {
        map.set(item.id, this._safeClone(item));
      }
    });

    return map;
  }

  _now() {
    const value = this.clock();
    return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
  }
}

export default AIInsightGovernanceManager;