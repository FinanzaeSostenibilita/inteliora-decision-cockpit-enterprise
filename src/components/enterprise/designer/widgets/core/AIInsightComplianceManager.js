//**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightComplianceManager.js
 *
 * Enterprise AI Insight Compliance Manager.
 *
 * Responsibility:
 * Manages compliance domains, frameworks, requirements, controls,
 * mappings, evidences, attestations, findings, waivers, breaches,
 * readiness, scoring, gap analysis, ownership, reviews, approvals,
 * monitoring metadata and enterprise compliance API for the AI Insight Layer.
 */

export default class AIInsightComplianceManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'ai-insight-compliance-manager';
    this.version = options.version || '1.0.0';
    this.tenantId = options.tenantId || 'default';

    this.policyManager = options.policyManager || null;
    this.governanceManager = options.governanceManager || null;
    this.metadataManager = options.metadataManager || null;
    this.logger = options.logger || console;
    this.clock = options.clock || (() => new Date().toISOString());

    this.domains = new Map();
    this.frameworks = new Map();
    this.requirements = new Map();
    this.obligations = new Map();
    this.controls = new Map();
    this.controlMappings = new Map();
    this.evidences = new Map();
    this.evidenceRegistry = new Map();
    this.attestations = new Map();
    this.certifications = new Map();
    this.policyReferences = new Map();
    this.governanceReferences = new Map();
    this.assessments = new Map();
    this.scores = new Map();
    this.readinessProfiles = new Map();
    this.gaps = new Map();
    this.remediationMetadata = new Map();
    this.exceptions = new Map();
    this.waivers = new Map();
    this.breaches = new Map();
    this.findings = new Map();
    this.riskMappings = new Map();
    this.ownership = new Map();
    this.accountability = new Map();
    this.reviews = new Map();
    this.approvals = new Map();
    this.monitoringRules = new Map();
    this.metrics = new Map();
    this.kpis = new Map();
    this.scorecards = new Map();
    this.reportMetadata = new Map();
    this.dashboardMetadata = new Map();
    this.auditReferences = new Map();
    this.documentation = new Map();
    this.versions = new Map();
    this.publishedItems = new Map();
    this.dependencies = new Map();
    this.extensions = new Map();

    this.auditTrail = [];
    this.locked = false;

    this.status = {
      initialized: true,
      tenantId: this.tenantId,
      managerId: this.managerId,
      version: this.version,
      createdAt: this.clock(),
      updatedAt: this.clock()
    };
  }

  ensureUnlocked() {
    if (this.locked) {
      throw new Error('AIInsightComplianceManager is locked for mutation.');
    }
  }

  createId(prefix, payload = {}) {
    const base = payload.id || payload.code || payload.name || `${prefix}-${Date.now()}`;
    return String(base).trim().toLowerCase().replace(/\s+/g, '-');
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  now() {
    return this.clock();
  }

  audit(action, entityType, entityId, payload = {}) {
    const record = {
      id: this.createId('audit', { id: `${action}-${entityType}-${entityId}-${Date.now()}` }),
      tenantId: this.tenantId,
      action,
      entityType,
      entityId,
      payload: this.clone(payload),
      timestamp: this.now()
    };

    this.auditTrail.push(record);
    this.status.updatedAt = record.timestamp;
    return record;
  }

  normalizeEntity(type, payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error(`${type} payload must be an object.`);
    }

    const id = this.createId(type, payload);

    return {
      id,
      tenantId: payload.tenantId || this.tenantId,
      type,
      name: payload.name || id,
      description: payload.description || '',
      status: payload.status || 'active',
      version: payload.version || '1.0.0',
      tags: Array.isArray(payload.tags) ? [...payload.tags] : [],
      metadata: payload.metadata ? this.clone(payload.metadata) : {},
      createdAt: payload.createdAt || this.now(),
      updatedAt: this.now(),
      ...payload,
      id
    };
  }

  upsert(map, type, payload) {
    this.ensureUnlocked();
    const entity = this.normalizeEntity(type, payload);
    map.set(entity.id, entity);
    this.audit('upsert', type, entity.id, entity);
    return this.clone(entity);
  }

  get(map, id, type) {
    if (!map.has(id)) {
      throw new Error(`${type} not found: ${id}`);
    }

    return this.clone(map.get(id));
  }

  list(map, filters = {}) {
    const items = Array.from(map.values());

    return items
      .filter((item) => {
        return Object.entries(filters).every(([key, value]) => {
          if (value === undefined || value === null || value === '') return true;
          if (Array.isArray(value)) return value.includes(item[key]);
          return item[key] === value;
        });
      })
      .map((item) => this.clone(item));
  }

  remove(map, id, type) {
    this.ensureUnlocked();

    if (!map.has(id)) {
      throw new Error(`${type} not found: ${id}`);
    }

    const entity = map.get(id);
    map.delete(id);
    this.audit('remove', type, id, entity);
    return true;
  }

  registerComplianceDomain(payload) {
    return this.upsert(this.domains, 'compliance-domain', payload);
  }

  registerComplianceFramework(payload) {
    return this.upsert(this.frameworks, 'compliance-framework', {
      requirements: [],
      controls: [],
      domains: [],
      ...payload
    });
  }

  registerRequirement(payload) {
    return this.upsert(this.requirements, 'compliance-requirement', payload);
  }

  registerObligation(payload) {
    return this.upsert(this.obligations, 'compliance-obligation', payload);
  }

  registerControl(payload) {
    return this.upsert(this.controls, 'compliance-control', {
      controlType: payload.controlType || 'preventive',
      frequency: payload.frequency || 'continuous',
      maturityLevel: payload.maturityLevel || 1,
      effectiveness: payload.effectiveness || 'unassessed',
      ...payload
    });
  }

  mapControlToRequirement(payload) {
    const mapping = this.upsert(this.controlMappings, 'compliance-control-mapping', {
      requirementId: payload.requirementId,
      controlId: payload.controlId,
      frameworkId: payload.frameworkId || null,
      coverage: payload.coverage || 'partial',
      rationale: payload.rationale || '',
      evidenceIds: payload.evidenceIds || []
    });

    return mapping;
  }

  registerEvidence(payload) {
    const evidence = this.upsert(this.evidences, 'compliance-evidence', {
      evidenceType: payload.evidenceType || 'document',
      source: payload.source || 'internal',
      validityStatus: payload.validityStatus || 'valid',
      collectedAt: payload.collectedAt || this.now(),
      expiresAt: payload.expiresAt || null,
      linkedControls: payload.linkedControls || [],
      linkedRequirements: payload.linkedRequirements || []
    });

    this.evidenceRegistry.set(evidence.id, {
      evidenceId: evidence.id,
      indexedAt: this.now(),
      tenantId: this.tenantId,
      searchableText: [
        evidence.name,
        evidence.description,
        evidence.evidenceType,
        evidence.source,
        ...(evidence.tags || [])
      ].join(' ').toLowerCase()
    });

    this.audit('index', 'compliance-evidence-registry', evidence.id, evidence);
    return evidence;
  }

  registerAttestation(payload) {
    return this.upsert(this.attestations, 'compliance-attestation', payload);
  }

  registerCertification(payload) {
    return this.upsert(this.certifications, 'compliance-certification', payload);
  }

  registerPolicyReference(payload) {
    return this.upsert(this.policyReferences, 'compliance-policy-reference', payload);
  }

  registerGovernanceReference(payload) {
    return this.upsert(this.governanceReferences, 'compliance-governance-reference', payload);
  }

  registerRiskMapping(payload) {
    return this.upsert(this.riskMappings, 'compliance-risk-mapping', payload);
  }

  registerOwnership(payload) {
    return this.upsert(this.ownership, 'compliance-ownership', payload);
  }

  registerAccountability(payload) {
    return this.upsert(this.accountability, 'compliance-accountability', payload);
  }

  registerReview(payload) {
    return this.upsert(this.reviews, 'compliance-review', {
      reviewStatus: payload.reviewStatus || 'pending',
      reviewer: payload.reviewer || null,
      reviewedAt: payload.reviewedAt || null,
      ...payload
    });
  }

  registerApproval(payload) {
    return this.upsert(this.approvals, 'compliance-approval', {
      approvalStatus: payload.approvalStatus || 'pending',
      approver: payload.approver || null,
      approvedAt: payload.approvedAt || null,
      ...payload
    });
  }

  registerFinding(payload) {
    return this.upsert(this.findings, 'compliance-finding', {
      severity: payload.severity || 'medium',
      status: payload.status || 'open',
      detectedAt: payload.detectedAt || this.now(),
      ...payload
    });
  }

  registerGap(payload) {
    return this.upsert(this.gaps, 'compliance-gap', {
      severity: payload.severity || 'medium',
      status: payload.status || 'open',
      remediationRequired: payload.remediationRequired !== false,
      ...payload
    });
  }

  registerRemediationMetadata(payload) {
    return this.upsert(this.remediationMetadata, 'compliance-remediation-metadata', payload);
  }

  registerException(payload) {
    return this.upsert(this.exceptions, 'compliance-exception', {
      status: payload.status || 'active',
      expiresAt: payload.expiresAt || null,
      ...payload
    });
  }

  registerWaiver(payload) {
    return this.upsert(this.waivers, 'compliance-waiver', {
      status: payload.status || 'active',
      approvedBy: payload.approvedBy || null,
      expiresAt: payload.expiresAt || null,
      ...payload
    });
  }

  registerBreach(payload) {
    return this.upsert(this.breaches, 'compliance-breach', {
      severity: payload.severity || 'high',
      status: payload.status || 'open',
      detectedAt: payload.detectedAt || this.now(),
      ...payload
    });
  }

  registerMonitoringRule(payload) {
    return this.upsert(this.monitoringRules, 'compliance-monitoring-rule', {
      enabled: payload.enabled !== false,
      frequency: payload.frequency || 'continuous',
      ...payload
    });
  }

  registerMetric(payload) {
    return this.upsert(this.metrics, 'compliance-metric', payload);
  }

  registerKPI(payload) {
    return this.upsert(this.kpis, 'compliance-kpi', payload);
  }

  registerScorecard(payload) {
    return this.upsert(this.scorecards, 'compliance-scorecard', payload);
  }

  registerReportMetadata(payload) {
    return this.upsert(this.reportMetadata, 'compliance-report-metadata', payload);
  }

  registerDashboardMetadata(payload) {
    return this.upsert(this.dashboardMetadata, 'compliance-dashboard-metadata', payload);
  }

  registerAuditReference(payload) {
    return this.upsert(this.auditReferences, 'compliance-audit-reference', payload);
  }

  registerDocumentation(payload) {
    return this.upsert(this.documentation, 'compliance-documentation', payload);
  }

  registerDependency(payload) {
    return this.upsert(this.dependencies, 'compliance-dependency', payload);
  }

  registerExtension(payload) {
    return this.upsert(this.extensions, 'compliance-extension', payload);
  }

  assessCompliance(scope = {}) {
    const controls = this.list(this.controls, scope.controlFilters || {});
    const mappings = this.list(this.controlMappings, scope.mappingFilters || {});
    const evidences = this.list(this.evidences, scope.evidenceFilters || {});
    const findings = this.list(this.findings, scope.findingFilters || {});
    const gaps = this.list(this.gaps, scope.gapFilters || {});
    const breaches = this.list(this.breaches, scope.breachFilters || {});

    const totalControls = controls.length;
    const mappedControls = controls.filter((control) =>
      mappings.some((mapping) => mapping.controlId === control.id)
    ).length;

    const controlsWithEvidence = controls.filter((control) =>
      evidences.some((evidence) => evidence.linkedControls?.includes(control.id))
    ).length;

    const openFindings = findings.filter((item) => item.status !== 'closed').length;
    const openGaps = gaps.filter((item) => item.status !== 'closed').length;
    const openBreaches = breaches.filter((item) => item.status !== 'closed').length;

    const mappingScore = totalControls === 0 ? 0 : mappedControls / totalControls;
    const evidenceScore = totalControls === 0 ? 0 : controlsWithEvidence / totalControls;
    const issuePenalty = Math.min(1, (openFindings + openGaps + openBreaches * 2) / 20);

    const score = Math.max(0, Math.round(((mappingScore * 0.4 + evidenceScore * 0.4 + (1 - issuePenalty) * 0.2) * 100)));

    const assessment = this.upsert(this.assessments, 'compliance-assessment', {
      id: scope.id || `assessment-${Date.now()}`,
      scope,
      totalControls,
      mappedControls,
      controlsWithEvidence,
      openFindings,
      openGaps,
      openBreaches,
      score,
      readiness: this.calculateReadinessLevel(score),
      assessedAt: this.now()
    });

    this.scores.set(assessment.id, {
      assessmentId: assessment.id,
      score,
      readiness: assessment.readiness,
      calculatedAt: this.now()
    });

    return assessment;
  }

  calculateReadinessLevel(score) {
    if (score >= 90) return 'enterprise-ready';
    if (score >= 75) return 'substantially-ready';
    if (score >= 60) return 'partially-ready';
    if (score >= 40) return 'at-risk';
    return 'non-compliant';
  }

  validateCompliance(scope = {}) {
    const assessment = this.assessCompliance(scope);

    return {
      valid: assessment.score >= 75 && assessment.openBreaches === 0,
      score: assessment.score,
      readiness: assessment.readiness,
      assessmentId: assessment.id,
      blockingIssues: {
        openBreaches: assessment.openBreaches,
        openGaps: assessment.openGaps,
        openFindings: assessment.openFindings
      }
    };
  }

  buildReadinessProfile(payload = {}) {
    const assessment = payload.assessmentId
      ? this.get(this.assessments, payload.assessmentId, 'compliance-assessment')
      : this.assessCompliance(payload.scope || {});

    return this.upsert(this.readinessProfiles, 'compliance-readiness-profile', {
      id: payload.id || `readiness-${assessment.id}`,
      assessmentId: assessment.id,
      score: assessment.score,
      readiness: assessment.readiness,
      targetFrameworks: payload.targetFrameworks || [],
      targetStandards: payload.targetStandards || [],
      gaps: this.list(this.gaps, { status: 'open' }),
      findings: this.list(this.findings, { status: 'open' }),
      generatedAt: this.now()
    });
  }

  searchCompliance(query = '') {
    const normalized = String(query).toLowerCase();

    return Array.from(this.evidenceRegistry.values())
      .filter((entry) => entry.searchableText.includes(normalized))
      .map((entry) => this.get(this.evidences, entry.evidenceId, 'compliance-evidence'));
  }

  filterComplianceEntities(type, filters = {}) {
    const map = this.resolveMap(type);
    return this.list(map, filters);
  }

  resolveMap(type) {
    const maps = {
      domains: this.domains,
      frameworks: this.frameworks,
      requirements: this.requirements,
      obligations: this.obligations,
      controls: this.controls,
      mappings: this.controlMappings,
      evidences: this.evidences,
      attestations: this.attestations,
      certifications: this.certifications,
      assessments: this.assessments,
      scores: this.scores,
      readiness: this.readinessProfiles,
      gaps: this.gaps,
      findings: this.findings,
      breaches: this.breaches,
      waivers: this.waivers,
      exceptions: this.exceptions,
      metrics: this.metrics,
      kpis: this.kpis,
      scorecards: this.scorecards
    };

    if (!maps[type]) {
      throw new Error(`Unsupported compliance entity type: ${type}`);
    }

    return maps[type];
  }

  publishComplianceItem(type, id, channel = 'internal') {
    this.ensureUnlocked();

    const map = this.resolveMap(type);
    const entity = this.get(map, id, type);

    const publication = {
      id: this.createId('publication', { id: `${type}-${id}-${channel}` }),
      type,
      entityId: id,
      channel,
      version: entity.version,
      publishedAt: this.now(),
      tenantId: this.tenantId
    };

    this.publishedItems.set(publication.id, publication);
    this.audit('publish', type, id, publication);

    return this.clone(publication);
  }

  versionComplianceItem(type, id, versionLabel) {
    this.ensureUnlocked();

    const map = this.resolveMap(type);
    const entity = this.get(map, id, type);

    const version = {
      id: this.createId('version', { id: `${type}-${id}-${versionLabel}` }),
      type,
      entityId: id,
      version: versionLabel,
      snapshot: entity,
      createdAt: this.now(),
      tenantId: this.tenantId
    };

    this.versions.set(version.id, version);
    this.audit('version', type, id, version);

    return this.clone(version);
  }

  getComplianceStatus() {
    return {
      ...this.clone(this.status),
      counts: {
        domains: this.domains.size,
        frameworks: this.frameworks.size,
        requirements: this.requirements.size,
        obligations: this.obligations.size,
        controls: this.controls.size,
        mappings: this.controlMappings.size,
        evidences: this.evidences.size,
        attestations: this.attestations.size,
        certifications: this.certifications.size,
        assessments: this.assessments.size,
        gaps: this.gaps.size,
        findings: this.findings.size,
        breaches: this.breaches.size,
        waivers: this.waivers.size,
        exceptions: this.exceptions.size,
        metrics: this.metrics.size,
        kpis: this.kpis.size,
        scorecards: this.scorecards.size,
        auditRecords: this.auditTrail.length
      }
    };
  }

  exportComplianceSnapshot() {
    return {
      status: this.getComplianceStatus(),
      domains: this.list(this.domains),
      frameworks: this.list(this.frameworks),
      requirements: this.list(this.requirements),
      obligations: this.list(this.obligations),
      controls: this.list(this.controls),
      controlMappings: this.list(this.controlMappings),
      evidences: this.list(this.evidences),
      attestations: this.list(this.attestations),
      certifications: this.list(this.certifications),
      policyReferences: this.list(this.policyReferences),
      governanceReferences: this.list(this.governanceReferences),
      assessments: this.list(this.assessments),
      readinessProfiles: this.list(this.readinessProfiles),
      gaps: this.list(this.gaps),
      remediationMetadata: this.list(this.remediationMetadata),
      exceptions: this.list(this.exceptions),
      waivers: this.list(this.waivers),
      breaches: this.list(this.breaches),
      findings: this.list(this.findings),
      riskMappings: this.list(this.riskMappings),
      ownership: this.list(this.ownership),
      accountability: this.list(this.accountability),
      reviews: this.list(this.reviews),
      approvals: this.list(this.approvals),
      monitoringRules: this.list(this.monitoringRules),
      metrics: this.list(this.metrics),
      kpis: this.list(this.kpis),
      scorecards: this.list(this.scorecards),
      reportMetadata: this.list(this.reportMetadata),
      dashboardMetadata: this.list(this.dashboardMetadata),
      auditReferences: this.list(this.auditReferences),
      documentation: this.list(this.documentation),
      versions: this.list(this.versions),
      publishedItems: this.list(this.publishedItems),
      dependencies: this.list(this.dependencies),
      extensions: this.list(this.extensions),
      auditTrail: this.clone(this.auditTrail)
    };
  }

  importComplianceSnapshot(snapshot = {}) {
    this.ensureUnlocked();

    const restore = (map, items = []) => {
      map.clear();
      items.forEach((item) => map.set(item.id, this.clone(item)));
    };

    restore(this.domains, snapshot.domains);
    restore(this.frameworks, snapshot.frameworks);
    restore(this.requirements, snapshot.requirements);
    restore(this.obligations, snapshot.obligations);
    restore(this.controls, snapshot.controls);
    restore(this.controlMappings, snapshot.controlMappings);
    restore(this.evidences, snapshot.evidences);
    restore(this.attestations, snapshot.attestations);
    restore(this.certifications, snapshot.certifications);
    restore(this.policyReferences, snapshot.policyReferences);
    restore(this.governanceReferences, snapshot.governanceReferences);
    restore(this.assessments, snapshot.assessments);
    restore(this.readinessProfiles, snapshot.readinessProfiles);
    restore(this.gaps, snapshot.gaps);
    restore(this.remediationMetadata, snapshot.remediationMetadata);
    restore(this.exceptions, snapshot.exceptions);
    restore(this.waivers, snapshot.waivers);
    restore(this.breaches, snapshot.breaches);
    restore(this.findings, snapshot.findings);
    restore(this.riskMappings, snapshot.riskMappings);
    restore(this.ownership, snapshot.ownership);
    restore(this.accountability, snapshot.accountability);
    restore(this.reviews, snapshot.reviews);
    restore(this.approvals, snapshot.approvals);
    restore(this.monitoringRules, snapshot.monitoringRules);
    restore(this.metrics, snapshot.metrics);
    restore(this.kpis, snapshot.kpis);
    restore(this.scorecards, snapshot.scorecards);
    restore(this.reportMetadata, snapshot.reportMetadata);
    restore(this.dashboardMetadata, snapshot.dashboardMetadata);
    restore(this.auditReferences, snapshot.auditReferences);
    restore(this.documentation, snapshot.documentation);
    restore(this.versions, snapshot.versions);
    restore(this.publishedItems, snapshot.publishedItems);
    restore(this.dependencies, snapshot.dependencies);
    restore(this.extensions, snapshot.extensions);

    this.auditTrail = Array.isArray(snapshot.auditTrail) ? this.clone(snapshot.auditTrail) : [];
    this.status.updatedAt = this.now();

    this.audit('import', 'compliance-snapshot', this.managerId, {
      importedAt: this.status.updatedAt
    });

    return this.getComplianceStatus();
  }

  lock() {
    this.locked = true;
    this.audit('lock', 'compliance-manager', this.managerId);
    return true;
  }

  unlock() {
    this.locked = false;
    this.audit('unlock', 'compliance-manager', this.managerId);
    return true;
  }
}