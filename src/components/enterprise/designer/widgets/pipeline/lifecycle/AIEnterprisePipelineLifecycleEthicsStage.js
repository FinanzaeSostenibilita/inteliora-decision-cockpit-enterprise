/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Lifecycle Ethics Stage
 *
 * Responsabilità:
 * - valutare dichiarativamente gli aspetti etici associati alle definizioni Lifecycle;
 * - normalizzare i metadata etici;
 * - verificare principi, finalità, impatti, rischi, controlli ed evidenze etiche;
 * - verificare la coerenza con Registry, Governance, Compliance, Audit, Risk,
 *   Security e Privacy;
 * - produrre un ethics registry, valutazioni, indici, findings, summary
 *   ed evaluation immutabili e deterministici.
 *
 * Vincoli:
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-aware;
 * - registry-aware;
 * - governance-aware;
 * - compliance-aware;
 * - audit-aware;
 * - risk-aware;
 * - security-aware;
 * - privacy-aware;
 * - ethics-aware;
 * - nessun accesso al Kernel;
 * - nessuna orchestrazione della pipeline;
 * - nessuna dipendenza da altri domini;
 * - nessuna modifica diretta dell'input;
 * - nessuna operazione runtime.
 */

export class AIEnterprisePipelineLifecycleEthicsStage {
  static STAGE_ID = 'enterprise.pipeline.lifecycle.ethics';

  static STAGE_TYPE = 'lifecycle-ethics';

  static STAGE_VERSION = '2.0.0';

  static DEFAULT_CONFIGURATION = Object.freeze({
    enabled: true,

    strictMode: true,

    requireEthicsMetadata: true,
    requirePrinciples: true,
    requirePurpose: true,
    requireIntendedUse: true,
    requireAffectedSubjects: true,
    requireImpactAssessment: true,
    requireEthicsOwner: true,
    requireEthicsStatus: true,
    requireReviewInformation: true,

    requireFairnessAssessment: true,
    requireBiasAssessment: true,
    requireHumanDignityAssessment: true,
    requireAutonomyAssessment: true,
    requireProportionalityAssessment: true,
    requireHarmPreventionAssessment: true,
    requireWellbeingAssessment: true,
    requireAccessibilityAssessment: true,
    requireVulnerableSubjectsAssessment: true,
    requireConflictOfInterestAssessment: true,
    requireDualUseAssessment: true,
    requireMisuseAssessment: true,
    requireManipulationAssessment: true,

    requireControlsForMaterialImpacts: true,
    requireEvidenceForImplementedControls: true,
    requireReviewBodyForHighImpactUse: true,
    requireEscalationForCriticalFindings: true,

    evaluateRegistryAlignment: true,
    evaluateGovernanceAlignment: true,
    evaluateComplianceAlignment: true,
    evaluateAuditAlignment: true,
    evaluateRiskAlignment: true,
    evaluateSecurityAlignment: true,
    evaluatePrivacyAlignment: true,

    allowedStatuses: Object.freeze([
      'draft',
      'pending-review',
      'under-review',
      'approved',
      'conditionally-approved',
      'rejected',
      'suspended',
      'expired',
      'not-applicable',
    ]),

    allowedImpactLevels: Object.freeze([
      'none',
      'negligible',
      'low',
      'moderate',
      'high',
      'critical',
      'unknown',
    ]),

    allowedRiskLevels: Object.freeze([
      'none',
      'negligible',
      'low',
      'moderate',
      'high',
      'critical',
      'unknown',
    ]),

    prohibitedUseStatuses: Object.freeze([
      'active',
      'approved',
      'implemented',
      'operational',
      'enabled',
    ]),

    acceptedBooleanValues: Object.freeze([
      true,
      false,
    ]),

    findingSeverityWeights: Object.freeze({
      info: 0,
      low: 1,
      medium: 3,
      high: 7,
      critical: 15,
    }),

    evaluationThresholds: Object.freeze({
      compliantMaximumScore: 0,
      conditionallyCompliantMaximumScore: 12,
      nonCompliantMinimumScore: 13,
    }),
  });

  constructor(configuration = {}) {
    this.configuration = AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze(
      AIEnterprisePipelineLifecycleEthicsStage.#mergeConfiguration(
        AIEnterprisePipelineLifecycleEthicsStage.DEFAULT_CONFIGURATION,
        configuration,
      ),
    );
  }

  /**
   * Esegue esclusivamente la valutazione dichiarativa dello stage.
   *
   * @param {object} input
   * @returns {Readonly<object>}
   */
  execute(input = {}) {
    const normalizedInput =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeInput(input);

    if (!this.configuration.enabled) {
      return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
        stage: this.#createStageDescriptor(),
        configuration: this.configuration,
        ethicsRegistry: this.#createEmptyEthicsRegistry(),
        definitionEvaluations: Object.freeze([]),
        indexes: this.#createEmptyIndexes(),
        findings: Object.freeze([]),
        summary: this.#createDisabledSummary(),
        evaluation: Object.freeze({
          status: 'disabled',
          outcome: 'not-evaluated',
          valid: true,
          score: 0,
          highestSeverity: 'none',
          message: 'Lifecycle Ethics Stage disabled by configuration.',
        }),
      });
    }

    const definitions = normalizedInput.definitions;

    const context = this.#createEvaluationContext(normalizedInput);

    const definitionEvaluations = definitions.map((definition, index) =>
      this.#evaluateDefinition(definition, index, context),
    );

    const sortedDefinitionEvaluations =
      AIEnterprisePipelineLifecycleEthicsStage.#sortByStableKeys(
        definitionEvaluations,
        ['definitionId', 'definitionType', 'sourceIndex'],
      );

    const ethicsRegistry = this.#buildEthicsRegistry(
      sortedDefinitionEvaluations,
    );

    const findings = this.#collectFindings(
      sortedDefinitionEvaluations,
      context,
    );

    const indexes = this.#buildIndexes(
      sortedDefinitionEvaluations,
      findings,
    );

    const summary = this.#buildSummary(
      sortedDefinitionEvaluations,
      findings,
      ethicsRegistry,
    );

    const evaluation = this.#buildOverallEvaluation(summary, findings);

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      stage: this.#createStageDescriptor(),
      configuration: this.configuration,
      ethicsRegistry,
      definitionEvaluations: sortedDefinitionEvaluations,
      indexes,
      findings,
      summary,
      evaluation,
    });
  }

  /**
   * Alias semantico di execute.
   *
   * @param {object} input
   * @returns {Readonly<object>}
   */
  evaluate(input = {}) {
    return this.execute(input);
  }

  #createStageDescriptor() {
    return Object.freeze({
      id: AIEnterprisePipelineLifecycleEthicsStage.STAGE_ID,
      type: AIEnterprisePipelineLifecycleEthicsStage.STAGE_TYPE,
      version: AIEnterprisePipelineLifecycleEthicsStage.STAGE_VERSION,
      domain: 'lifecycle',
      capability: 'ethics',
      executionModel: 'declarative',
      immutable: true,
      deterministic: true,
      sideEffectFree: true,
      metadataDriven: true,
      configurationDriven: true,
      policyAware: true,
      registryAware: true,
      governanceAware: true,
      complianceAware: true,
      auditAware: true,
      riskAware: true,
      securityAware: true,
      privacyAware: true,
      ethicsAware: true,
    });
  }

  #createEvaluationContext(input) {
    return Object.freeze({
      registry: AIEnterprisePipelineLifecycleEthicsStage.#normalizeContextMap(
        input.registry,
      ),

      governance:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeContextMap(
          input.governance,
        ),

      compliance:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeContextMap(
          input.compliance,
        ),

      audit: AIEnterprisePipelineLifecycleEthicsStage.#normalizeContextMap(
        input.audit,
      ),

      risk: AIEnterprisePipelineLifecycleEthicsStage.#normalizeContextMap(
        input.risk,
      ),

      security:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeContextMap(
          input.security,
        ),

      privacy:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeContextMap(
          input.privacy,
        ),

      policies:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          input.policies,
        ),

      standards:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          input.standards,
        ),

      frameworks:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          input.frameworks,
        ),

      evidence:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          input.evidence,
        ),

      metadata: AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
        input.metadata,
      ),
    });
  }

  #evaluateDefinition(definition, sourceIndex, context) {
    const normalizedDefinition = this.#normalizeDefinition(
      definition,
      sourceIndex,
    );

    const ethics = normalizedDefinition.ethics;

    const findings = [];

    this.#evaluateEthicsMetadata(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluatePrinciplesAndPolicies(
      normalizedDefinition,
      ethics,
      context,
      findings,
    );

    this.#evaluatePurposeAndUse(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateAffectedSubjects(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateImpacts(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateFairnessAndBias(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateHumanValues(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateProportionalityAndHarm(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateWellbeingAccessibilityAndVulnerability(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateConflictDualUseAndMisuse(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateManipulationCoercionExploitationAndDeception(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateOwnershipAndReview(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateControlsEvidenceAndAttestations(
      normalizedDefinition,
      ethics,
      context,
      findings,
    );

    this.#evaluateEscalationsObjectionsAndExceptions(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateStatusReviewAndValidity(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateLifecycleCoherence(
      normalizedDefinition,
      ethics,
      findings,
    );

    this.#evaluateCrossStageAlignment(
      normalizedDefinition,
      ethics,
      context,
      findings,
    );

    const sortedFindings =
      AIEnterprisePipelineLifecycleEthicsStage.#sortFindings(findings);

    const metrics = this.#calculateDefinitionMetrics(
      normalizedDefinition,
      ethics,
      sortedFindings,
    );

    const evaluation = this.#buildDefinitionEvaluation(
      metrics,
      sortedFindings,
    );

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      definitionId: normalizedDefinition.id,
      definitionType: normalizedDefinition.type,
      definitionStatus: normalizedDefinition.status,
      sourceIndex,

      ethicsRecord: this.#createEthicsRecord(
        normalizedDefinition,
        ethics,
      ),

      metrics,
      findings: sortedFindings,
      evaluation,
    });
  }

  #normalizeDefinition(definition, sourceIndex) {
    const normalized =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(definition);

    const metadata =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
        normalized.metadata,
      );

    const ethicsCandidate =
      normalized.ethics ??
      metadata.ethics ??
      normalized.ethical ??
      metadata.ethical ??
      {};

    const id =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
        normalized.id ??
          metadata.id ??
          normalized.definitionId ??
          `lifecycle-definition-${sourceIndex + 1}`,
      );

    const type =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        normalized.type ??
          metadata.type ??
          normalized.definitionType ??
          'lifecycle-definition',
      );

    const status =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        normalized.status ??
          metadata.status ??
          'unknown',
      );

    const lifecycle =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
        normalized.lifecycle,
      );

    const ethics = this.#normalizeEthicsMetadata(ethicsCandidate);

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      ...normalized,
      id,
      type,
      status,
      metadata,
      lifecycle,
      ethics,
    });
  }

  #normalizeEthicsMetadata(ethicsCandidate) {
    const ethics =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
        ethicsCandidate,
      );

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      id: AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
        ethics.id ?? ethics.ethicsId ?? '',
      ),

      status: AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        ethics.status ?? 'unknown',
      ),

      classification:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
          ethics.classification ?? ethics.ethicalClassification ?? 'unknown',
        ),

      principles:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.principles ??
            ethics.ethicalPrinciples ??
            ethics.values,
        ),

      values:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.values,
        ),

      policyReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.policyReferences ??
            ethics.policies ??
            ethics.ethicsPolicies,
        ),

      standardReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.standardReferences ??
            ethics.standards,
        ),

      frameworkReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.frameworkReferences ??
            ethics.frameworks,
        ),

      purpose: AIEnterprisePipelineLifecycleEthicsStage.#normalizeText(
        ethics.purpose ??
          ethics.declaredPurpose ??
          ethics.objective,
      ),

      intendedUse:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.intendedUse ??
            ethics.intendedUses ??
            ethics.permittedUses,
        ),

      prohibitedUses:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.prohibitedUses ??
            ethics.forbiddenUses,
        ),

      restrictedUses:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.restrictedUses ??
            ethics.limitedUses,
        ),

      highImpactUses:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.highImpactUses ??
            ethics.highRiskUses,
        ),

      beneficiaries:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.beneficiaries,
        ),

      affectedSubjects:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.affectedSubjects ??
            ethics.stakeholders ??
            ethics.affectedParties,
        ),

      vulnerableSubjects:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
          ethics.vulnerableSubjects ??
            ethics.vulnerableGroups,
        ),

      positiveImpacts:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.positiveImpacts,
        ),

      negativeImpacts:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.negativeImpacts,
        ),

      impactAssessment:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
          ethics.impactAssessment ??
            ethics.ethicalImpactAssessment,
        ),

      fairness:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.fairness ??
            ethics.equity,
        ),

      nonDiscrimination:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.nonDiscrimination ??
            ethics.nondiscrimination,
        ),

      inclusion:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.inclusion ??
            ethics.inclusiveness,
        ),

      bias:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.bias ??
            ethics.biasAssessment,
        ),

      dignity:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.dignity ??
            ethics.humanDignity,
        ),

      autonomy:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.autonomy ??
            ethics.humanAutonomy,
        ),

      freedom:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.freedom ??
            ethics.humanFreedom,
        ),

      proportionality:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.proportionality,
        ),

      necessity:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.necessity,
        ),

      harmPrevention:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.harmPrevention ??
            ethics.nonMaleficence,
        ),

      individualWellbeing:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.individualWellbeing,
        ),

      socialWellbeing:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.socialWellbeing,
        ),

      environmentalWellbeing:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.environmentalWellbeing ??
            ethics.environmentalImpact,
        ),

      accessibility:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.accessibility,
        ),

      vulnerableSubjectsProtection:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.vulnerableSubjectsProtection ??
            ethics.vulnerableGroupsProtection,
        ),

      conflictsOfInterest:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.conflictsOfInterest ??
            ethics.conflictOfInterest,
        ),

      dualUse:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.dualUse,
        ),

      misuse:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.misuse,
        ),

      manipulation:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.manipulation,
        ),

      coercion:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.coercion,
        ),

      exploitation:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.exploitation,
        ),

      deception:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeAssessment(
          ethics.deception,
        ),

      owner: AIEnterprisePipelineLifecycleEthicsStage.#normalizeReference(
        ethics.owner ??
          ethics.ethicsOwner,
      ),

      responsibleParties:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.responsibleParties ??
            ethics.responsibilities,
        ),

      authorities:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.authorities ??
            ethics.ethicsAuthorities,
        ),

      reviewBodies:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.reviewBodies ??
            ethics.ethicsCommittees ??
            ethics.ethicsBoards,
        ),

      reviewProcesses:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.reviewProcesses ??
            ethics.ethicsReviewProcesses,
        ),

      assessments:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.assessments ??
            ethics.ethicalAssessments,
        ),

      controls:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.controls ??
            ethics.ethicalControls,
        ),

      evidenceReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.evidenceReferences ??
            ethics.evidence,
        ),

      attestations:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.attestations,
        ),

      escalations:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.escalations,
        ),

      objections:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.objections ??
            ethics.contestations,
        ),

      exceptions:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeStructuredCollection(
          ethics.exceptions ??
            ethics.exemptions ??
            ethics.derogations,
        ),

      review:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
          ethics.review ??
            ethics.reviewInformation,
        ),

      validity:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
          ethics.validity,
        ),

      lifecycleReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.lifecycleReferences ??
            ethics.phaseReferences ??
            ethics.transitionReferences,
        ),

      registryReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.registryReferences,
        ),

      governanceReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.governanceReferences,
        ),

      complianceReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.complianceReferences,
        ),

      auditReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.auditReferences,
        ),

      riskReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.riskReferences,
        ),

      securityReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.securityReferences,
        ),

      privacyReferences:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
          ethics.privacyReferences,
        ),

      metadata: AIEnterprisePipelineLifecycleEthicsStage.#normalizeObject(
        ethics.metadata,
      ),
    });
  }

  #evaluateEthicsMetadata(definition, ethics, findings) {
    if (
      this.configuration.requireEthicsMetadata &&
      !this.#hasSubstantiveEthicsMetadata(ethics)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_METADATA_MISSING',
          severity: 'critical',
          category: 'metadata',
          message:
            'Lifecycle definition does not declare substantive ethics metadata.',
          path: 'ethics',
        }),
      );

      return;
    }

    if (!ethics.id) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_IDENTIFIER_MISSING',
          severity: 'medium',
          category: 'metadata',
          message: 'Ethics metadata does not declare a stable identifier.',
          path: 'ethics.id',
        }),
      );
    }

    if (!ethics.classification || ethics.classification === 'unknown') {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_CLASSIFICATION_MISSING',
          severity: 'medium',
          category: 'metadata',
          message:
            'Ethics metadata does not declare an ethical classification.',
          path: 'ethics.classification',
        }),
      );
    }
  }

  #evaluatePrinciplesAndPolicies(
    definition,
    ethics,
    context,
    findings,
  ) {
    if (
      this.configuration.requirePrinciples &&
      ethics.principles.length === 0 &&
      ethics.values.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICAL_PRINCIPLES_MISSING',
          severity: 'high',
          category: 'principles',
          message:
            'No ethical principles or values are declared for the Lifecycle definition.',
          path: 'ethics.principles',
        }),
      );
    }

    if (ethics.policyReferences.length === 0) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_POLICY_REFERENCES_MISSING',
          severity: 'medium',
          category: 'policy',
          message:
            'No ethics policy references are declared for the Lifecycle definition.',
          path: 'ethics.policyReferences',
        }),
      );
    }

    this.#evaluateReferenceResolution({
      definition,
      references: ethics.policyReferences,
      availableReferences: context.policies,
      findingCode: 'ETHICS_POLICY_REFERENCE_UNRESOLVED',
      category: 'policy',
      path: 'ethics.policyReferences',
      messagePrefix: 'Ethics policy reference cannot be resolved',
      findings,
    });

    this.#evaluateReferenceResolution({
      definition,
      references: ethics.standardReferences,
      availableReferences: context.standards,
      findingCode: 'ETHICS_STANDARD_REFERENCE_UNRESOLVED',
      category: 'standard',
      path: 'ethics.standardReferences',
      messagePrefix: 'Ethics standard reference cannot be resolved',
      findings,
    });

    this.#evaluateReferenceResolution({
      definition,
      references: ethics.frameworkReferences,
      availableReferences: context.frameworks,
      findingCode: 'ETHICS_FRAMEWORK_REFERENCE_UNRESOLVED',
      category: 'framework',
      path: 'ethics.frameworkReferences',
      messagePrefix: 'Ethics framework reference cannot be resolved',
      findings,
    });
  }

  #evaluatePurposeAndUse(definition, ethics, findings) {
    if (this.configuration.requirePurpose && !ethics.purpose) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICAL_PURPOSE_MISSING',
          severity: 'high',
          category: 'purpose',
          message:
            'The ethical purpose of the Lifecycle definition is not declared.',
          path: 'ethics.purpose',
        }),
      );
    }

    if (
      this.configuration.requireIntendedUse &&
      ethics.intendedUse.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'INTENDED_USE_MISSING',
          severity: 'high',
          category: 'use',
          message:
            'The intended use of the Lifecycle definition is not declared.',
          path: 'ethics.intendedUse',
        }),
      );
    }

    const useOverlap =
      AIEnterprisePipelineLifecycleEthicsStage.#intersection(
        ethics.intendedUse,
        ethics.prohibitedUses,
      );

    useOverlap.forEach((use) => {
      findings.push(
        this.#createFinding({
          definition,
          code: 'INTENDED_USE_PROHIBITED_USE_CONFLICT',
          severity: 'critical',
          category: 'use',
          message:
            `Declared intended use "${use}" is also declared as prohibited.`,
          path: 'ethics.intendedUse',
          relatedReference: use,
        }),
      );
    });

    const restrictedProhibitedOverlap =
      AIEnterprisePipelineLifecycleEthicsStage.#intersection(
        ethics.restrictedUses,
        ethics.prohibitedUses,
      );

    restrictedProhibitedOverlap.forEach((use) => {
      findings.push(
        this.#createFinding({
          definition,
          code: 'RESTRICTED_USE_PROHIBITED_USE_CONFLICT',
          severity: 'high',
          category: 'use',
          message:
            `Use "${use}" is simultaneously declared as restricted and prohibited.`,
          path: 'ethics.restrictedUses',
          relatedReference: use,
        }),
      );
    });

    const activeUseStatus =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        definition.status,
      );

    if (
      ethics.prohibitedUses.length > 0 &&
      this.configuration.prohibitedUseStatuses.includes(activeUseStatus) &&
      this.#definitionDeclaresAnyUse(
        definition,
        ethics.prohibitedUses,
      )
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'PROHIBITED_USE_DECLARED_AS_ACTIVE',
          severity: 'critical',
          category: 'use',
          message:
            'The Lifecycle definition appears active while declaring or referencing a prohibited use.',
          path: 'status',
        }),
      );
    }

    if (
      ethics.highImpactUses.length > 0 &&
      ethics.impactAssessment &&
      Object.keys(ethics.impactAssessment).length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'HIGH_IMPACT_USE_WITHOUT_IMPACT_ASSESSMENT',
          severity: 'critical',
          category: 'impact',
          message:
            'High-impact use is declared without a corresponding ethical impact assessment.',
          path: 'ethics.impactAssessment',
        }),
      );
    }
  }

  #evaluateAffectedSubjects(definition, ethics, findings) {
    if (
      this.configuration.requireAffectedSubjects &&
      ethics.affectedSubjects.length === 0 &&
      ethics.beneficiaries.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'AFFECTED_SUBJECTS_MISSING',
          severity: 'high',
          category: 'stakeholders',
          message:
            'Affected subjects and beneficiaries are not identified.',
          path: 'ethics.affectedSubjects',
        }),
      );
    }

    if (
      ethics.vulnerableSubjects.length > 0 &&
      !this.#isAssessmentDeclared(
        ethics.vulnerableSubjectsProtection,
      )
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'VULNERABLE_SUBJECTS_WITHOUT_PROTECTION_ASSESSMENT',
          severity: 'critical',
          category: 'vulnerability',
          message:
            'Vulnerable subjects are identified without a declared protection assessment.',
          path: 'ethics.vulnerableSubjectsProtection',
        }),
      );
    }
  }

  #evaluateImpacts(definition, ethics, findings) {
    const hasImpactAssessment =
      Object.keys(ethics.impactAssessment).length > 0;

    if (
      this.configuration.requireImpactAssessment &&
      !hasImpactAssessment
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICAL_IMPACT_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'impact',
          message:
            'No ethical impact assessment is declared.',
          path: 'ethics.impactAssessment',
        }),
      );
    }

    if (
      ethics.positiveImpacts.length === 0 &&
      ethics.negativeImpacts.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICAL_IMPACTS_NOT_IDENTIFIED',
          severity: 'medium',
          category: 'impact',
          message:
            'Neither positive nor negative ethical impacts are identified.',
          path: 'ethics.positiveImpacts',
        }),
      );
    }

    const materialNegativeImpacts = ethics.negativeImpacts.filter(
      (impact) => this.#isMaterialImpact(impact),
    );

    if (
      materialNegativeImpacts.length > 0 &&
      this.configuration.requireControlsForMaterialImpacts &&
      ethics.controls.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'MATERIAL_NEGATIVE_IMPACT_WITHOUT_CONTROLS',
          severity: 'critical',
          category: 'impact',
          message:
            'Material negative ethical impacts are declared without mitigating controls.',
          path: 'ethics.controls',
        }),
      );
    }

    if (
      this.#hasHighOrCriticalImpact(ethics) &&
      ethics.reviewBodies.length === 0 &&
      this.configuration.requireReviewBodyForHighImpactUse
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'HIGH_IMPACT_WITHOUT_ETHICS_REVIEW_BODY',
          severity: 'critical',
          category: 'review',
          message:
            'High or critical ethical impact is declared without an ethics review body.',
          path: 'ethics.reviewBodies',
        }),
      );
    }
  }

  #evaluateFairnessAndBias(definition, ethics, findings) {
    if (
      this.configuration.requireFairnessAssessment &&
      !this.#isAssessmentDeclared(ethics.fairness)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'FAIRNESS_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'fairness',
          message: 'No fairness assessment is declared.',
          path: 'ethics.fairness',
        }),
      );
    }

    if (!this.#isAssessmentDeclared(ethics.nonDiscrimination)) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'NON_DISCRIMINATION_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'fairness',
          message:
            'No non-discrimination assessment is declared.',
          path: 'ethics.nonDiscrimination',
        }),
      );
    }

    if (!this.#isAssessmentDeclared(ethics.inclusion)) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'INCLUSION_ASSESSMENT_MISSING',
          severity: 'medium',
          category: 'inclusion',
          message: 'No inclusion assessment is declared.',
          path: 'ethics.inclusion',
        }),
      );
    }

    if (
      this.configuration.requireBiasAssessment &&
      !this.#isAssessmentDeclared(ethics.bias)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'BIAS_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'bias',
          message: 'No bias assessment is declared.',
          path: 'ethics.bias',
        }),
      );
    }

    if (
      this.#assessmentIndicatesMaterialRisk(ethics.bias) &&
      !this.#assessmentDeclaresMitigations(ethics.bias) &&
      ethics.controls.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'MATERIAL_BIAS_WITHOUT_MITIGATION',
          severity: 'critical',
          category: 'bias',
          message:
            'Material bias risk is declared without mitigation measures or ethical controls.',
          path: 'ethics.bias',
        }),
      );
    }

    if (
      this.#assessmentHasNegativeOutcome(ethics.fairness) &&
      this.#assessmentHasPositiveOutcome(ethics.nonDiscrimination)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'FAIRNESS_NON_DISCRIMINATION_INCONSISTENCY',
          severity: 'high',
          category: 'fairness',
          message:
            'Fairness and non-discrimination assessments declare inconsistent outcomes.',
          path: 'ethics.fairness',
        }),
      );
    }
  }

  #evaluateHumanValues(definition, ethics, findings) {
    const requiredAssessments = [
      {
        enabled: this.configuration.requireHumanDignityAssessment,
        value: ethics.dignity,
        code: 'HUMAN_DIGNITY_ASSESSMENT_MISSING',
        category: 'dignity',
        path: 'ethics.dignity',
        message: 'No human dignity assessment is declared.',
      },
      {
        enabled: this.configuration.requireAutonomyAssessment,
        value: ethics.autonomy,
        code: 'AUTONOMY_ASSESSMENT_MISSING',
        category: 'autonomy',
        path: 'ethics.autonomy',
        message: 'No human autonomy assessment is declared.',
      },
    ];

    requiredAssessments.forEach((requirement) => {
      if (
        requirement.enabled &&
        !this.#isAssessmentDeclared(requirement.value)
      ) {
        findings.push(
          this.#createFinding({
            definition,
            code: requirement.code,
            severity: 'high',
            category: requirement.category,
            message: requirement.message,
            path: requirement.path,
          }),
        );
      }
    });

    if (!this.#isAssessmentDeclared(ethics.freedom)) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'HUMAN_FREEDOM_ASSESSMENT_MISSING',
          severity: 'medium',
          category: 'freedom',
          message: 'No human freedom assessment is declared.',
          path: 'ethics.freedom',
        }),
      );
    }

    const negativeHumanValueAssessments = [
      ['dignity', ethics.dignity],
      ['autonomy', ethics.autonomy],
      ['freedom', ethics.freedom],
    ].filter(([, assessment]) =>
      this.#assessmentHasNegativeOutcome(assessment),
    );

    negativeHumanValueAssessments.forEach(([name]) => {
      findings.push(
        this.#createFinding({
          definition,
          code: `NEGATIVE_${name.toUpperCase()}_OUTCOME`,
          severity: 'critical',
          category: name,
          message:
            `The declared ${name} assessment indicates a negative ethical outcome.`,
          path: `ethics.${name}`,
        }),
      );
    });
  }

  #evaluateProportionalityAndHarm(definition, ethics, findings) {
    if (
      this.configuration.requireProportionalityAssessment &&
      !this.#isAssessmentDeclared(ethics.proportionality)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'PROPORTIONALITY_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'proportionality',
          message: 'No proportionality assessment is declared.',
          path: 'ethics.proportionality',
        }),
      );
    }

    if (!this.#isAssessmentDeclared(ethics.necessity)) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'NECESSITY_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'necessity',
          message: 'No necessity assessment is declared.',
          path: 'ethics.necessity',
        }),
      );
    }

    if (
      this.configuration.requireHarmPreventionAssessment &&
      !this.#isAssessmentDeclared(ethics.harmPrevention)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'HARM_PREVENTION_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'harm-prevention',
          message: 'No harm-prevention assessment is declared.',
          path: 'ethics.harmPrevention',
        }),
      );
    }

    if (
      this.#assessmentHasNegativeOutcome(ethics.proportionality) ||
      this.#assessmentHasNegativeOutcome(ethics.necessity)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'PURPOSE_NOT_PROPORTIONATE_OR_NECESSARY',
          severity: 'critical',
          category: 'proportionality',
          message:
            'The declared purpose or use does not satisfy proportionality or necessity criteria.',
          path: 'ethics.proportionality',
        }),
      );
    }

    if (
      this.#assessmentIndicatesMaterialRisk(ethics.harmPrevention) &&
      ethics.controls.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'MATERIAL_HARM_RISK_WITHOUT_CONTROLS',
          severity: 'critical',
          category: 'harm-prevention',
          message:
            'Material harm risk is declared without preventive or mitigating controls.',
          path: 'ethics.controls',
        }),
      );
    }
  }

  #evaluateWellbeingAccessibilityAndVulnerability(
    definition,
    ethics,
    findings,
  ) {
    const wellbeingAssessments = [
      ethics.individualWellbeing,
      ethics.socialWellbeing,
      ethics.environmentalWellbeing,
    ];

    if (
      this.configuration.requireWellbeingAssessment &&
      wellbeingAssessments.every(
        (assessment) => !this.#isAssessmentDeclared(assessment),
      )
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'WELLBEING_ASSESSMENT_MISSING',
          severity: 'medium',
          category: 'wellbeing',
          message:
            'No individual, social or environmental wellbeing assessment is declared.',
          path: 'ethics.individualWellbeing',
        }),
      );
    }

    if (
      this.configuration.requireAccessibilityAssessment &&
      !this.#isAssessmentDeclared(ethics.accessibility)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ACCESSIBILITY_ASSESSMENT_MISSING',
          severity: 'medium',
          category: 'accessibility',
          message: 'No accessibility assessment is declared.',
          path: 'ethics.accessibility',
        }),
      );
    }

    if (
      this.configuration.requireVulnerableSubjectsAssessment &&
      ethics.vulnerableSubjects.length > 0 &&
      !this.#isAssessmentDeclared(
        ethics.vulnerableSubjectsProtection,
      )
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'VULNERABLE_SUBJECTS_PROTECTION_MISSING',
          severity: 'critical',
          category: 'vulnerability',
          message:
            'Protection measures for vulnerable subjects are not assessed.',
          path: 'ethics.vulnerableSubjectsProtection',
        }),
      );
    }

    [
      ['individual wellbeing', ethics.individualWellbeing],
      ['social wellbeing', ethics.socialWellbeing],
      ['environmental wellbeing', ethics.environmentalWellbeing],
      ['accessibility', ethics.accessibility],
    ].forEach(([name, assessment]) => {
      if (this.#assessmentHasNegativeOutcome(assessment)) {
        findings.push(
          this.#createFinding({
            definition,
            code:
              `${name.toUpperCase().replaceAll(' ', '_')}_NEGATIVE_OUTCOME`,
            severity: 'high',
            category: 'wellbeing',
            message:
              `The declared ${name} assessment indicates a negative outcome.`,
            path:
              `ethics.${name.replaceAll(' ', '')}`,
          }),
        );
      }
    });
  }

  #evaluateConflictDualUseAndMisuse(
    definition,
    ethics,
    findings,
  ) {
    if (
      this.configuration.requireConflictOfInterestAssessment &&
      ethics.conflictsOfInterest.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'CONFLICT_OF_INTEREST_ASSESSMENT_MISSING',
          severity: 'medium',
          category: 'conflict-of-interest',
          message:
            'No conflict-of-interest assessment or declaration is provided.',
          path: 'ethics.conflictsOfInterest',
        }),
      );
    }

    const unresolvedConflicts = ethics.conflictsOfInterest.filter(
      (conflict) => {
        const status =
          AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
            conflict.status ??
              conflict.resolutionStatus ??
              conflict.mitigationStatus,
          );

        return ![
          'resolved',
          'mitigated',
          'accepted',
          'closed',
          'not-applicable',
        ].includes(status);
      },
    );

    unresolvedConflicts.forEach((conflict) => {
      findings.push(
        this.#createFinding({
          definition,
          code: 'CONFLICT_OF_INTEREST_UNRESOLVED',
          severity: 'high',
          category: 'conflict-of-interest',
          message:
            `Conflict of interest "${this.#getRecordIdentifier(
              conflict,
            )}" is not resolved or mitigated.`,
          path: 'ethics.conflictsOfInterest',
          relatedReference: this.#getRecordIdentifier(conflict),
        }),
      );
    });

    if (
      this.configuration.requireDualUseAssessment &&
      !this.#isAssessmentDeclared(ethics.dualUse)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'DUAL_USE_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'dual-use',
          message: 'No dual-use assessment is declared.',
          path: 'ethics.dualUse',
        }),
      );
    }

    if (
      this.configuration.requireMisuseAssessment &&
      !this.#isAssessmentDeclared(ethics.misuse)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'MISUSE_ASSESSMENT_MISSING',
          severity: 'high',
          category: 'misuse',
          message: 'No misuse assessment is declared.',
          path: 'ethics.misuse',
        }),
      );
    }

    [
      ['DUAL_USE_MATERIAL_RISK', 'dual-use', ethics.dualUse],
      ['MISUSE_MATERIAL_RISK', 'misuse', ethics.misuse],
    ].forEach(([code, category, assessment]) => {
      if (
        this.#assessmentIndicatesMaterialRisk(assessment) &&
        !this.#assessmentDeclaresMitigations(assessment) &&
        ethics.controls.length === 0
      ) {
        findings.push(
          this.#createFinding({
            definition,
            code,
            severity: 'critical',
            category,
            message:
              `Material ${category} risk is declared without mitigation measures.`,
            path: `ethics.${category.replace('-', '')}`,
          }),
        );
      }
    });
  }

  #evaluateManipulationCoercionExploitationAndDeception(
    definition,
    ethics,
    findings,
  ) {
    const assessments = [
      ['manipulation', ethics.manipulation],
      ['coercion', ethics.coercion],
      ['exploitation', ethics.exploitation],
      ['deception', ethics.deception],
    ];

    if (
      this.configuration.requireManipulationAssessment &&
      assessments.every(
        ([, assessment]) => !this.#isAssessmentDeclared(assessment),
      )
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'INFLUENCE_AND_EXPLOITATION_ASSESSMENTS_MISSING',
          severity: 'high',
          category: 'human-agency',
          message:
            'Manipulation, coercion, exploitation and deception assessments are not declared.',
          path: 'ethics.manipulation',
        }),
      );
    }

    assessments.forEach(([name, assessment]) => {
      if (this.#assessmentIndicatesMaterialRisk(assessment)) {
        findings.push(
          this.#createFinding({
            definition,
            code: `${name.toUpperCase()}_MATERIAL_RISK`,
            severity: 'critical',
            category: name,
            message:
              `The ${name} assessment declares a material ethical risk.`,
            path: `ethics.${name}`,
          }),
        );

        if (
          !this.#assessmentDeclaresMitigations(assessment) &&
          ethics.controls.length === 0
        ) {
          findings.push(
            this.#createFinding({
              definition,
              code:
                `${name.toUpperCase()}_RISK_WITHOUT_MITIGATION`,
              severity: 'critical',
              category: name,
              message:
                `Material ${name} risk is declared without mitigation measures.`,
              path: `ethics.${name}`,
            }),
          );
        }
      }
    });
  }

  #evaluateOwnershipAndReview(definition, ethics, findings) {
    if (
      this.configuration.requireEthicsOwner &&
      !ethics.owner.id
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_OWNER_MISSING',
          severity: 'high',
          category: 'ownership',
          message: 'No ethics owner is declared.',
          path: 'ethics.owner',
        }),
      );
    }

    if (ethics.responsibleParties.length === 0) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_RESPONSIBILITIES_MISSING',
          severity: 'medium',
          category: 'responsibility',
          message:
            'No responsible parties are declared for ethical oversight.',
          path: 'ethics.responsibleParties',
        }),
      );
    }

    if (ethics.authorities.length === 0) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_AUTHORITY_MISSING',
          severity: 'medium',
          category: 'authority',
          message:
            'No authority responsible for ethical determinations is declared.',
          path: 'ethics.authorities',
        }),
      );
    }

    if (
      this.#hasHighOrCriticalImpact(ethics) &&
      ethics.reviewBodies.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_REVIEW_BODY_REQUIRED',
          severity: 'critical',
          category: 'review',
          message:
            'An ethics committee, board or equivalent review body is required for the declared impact level.',
          path: 'ethics.reviewBodies',
        }),
      );
    }

    if (
      ethics.reviewBodies.length > 0 &&
      ethics.reviewProcesses.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_REVIEW_PROCESS_MISSING',
          severity: 'high',
          category: 'review',
          message:
            'An ethics review body is declared without a corresponding review process.',
          path: 'ethics.reviewProcesses',
        }),
      );
    }
  }

  #evaluateControlsEvidenceAndAttestations(
    definition,
    ethics,
    context,
    findings,
  ) {
    const implementedControls = ethics.controls.filter((control) =>
      [
        'implemented',
        'effective',
        'active',
        'operational',
        'verified',
      ].includes(
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
          control.status ??
            control.implementationStatus ??
            control.effectivenessStatus,
        ),
      ),
    );

    if (
      implementedControls.length > 0 &&
      this.configuration.requireEvidenceForImplementedControls &&
      ethics.evidenceReferences.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'IMPLEMENTED_ETHICS_CONTROLS_WITHOUT_EVIDENCE',
          severity: 'high',
          category: 'evidence',
          message:
            'Implemented ethical controls are declared without evidence references.',
          path: 'ethics.evidenceReferences',
        }),
      );
    }

    this.#evaluateReferenceResolution({
      definition,
      references: ethics.evidenceReferences,
      availableReferences: context.evidence,
      findingCode: 'ETHICS_EVIDENCE_REFERENCE_UNRESOLVED',
      category: 'evidence',
      path: 'ethics.evidenceReferences',
      messagePrefix: 'Ethics evidence reference cannot be resolved',
      findings,
    });

    const controlsWithoutOwner = ethics.controls.filter(
      (control) =>
        !AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
          control.ownerId ??
            control.owner?.id ??
            control.owner,
        ),
    );

    controlsWithoutOwner.forEach((control) => {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_CONTROL_OWNER_MISSING',
          severity: 'medium',
          category: 'control',
          message:
            `Ethics control "${this.#getRecordIdentifier(
              control,
            )}" does not declare an owner.`,
          path: 'ethics.controls',
          relatedReference: this.#getRecordIdentifier(control),
        }),
      );
    });

    const invalidAttestations = ethics.attestations.filter(
      (attestation) => {
        const status =
          AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
            attestation.status,
          );

        return status &&
          ![
            'valid',
            'approved',
            'confirmed',
            'verified',
            'expired',
            'revoked',
            'pending',
          ].includes(status);
      },
    );

    invalidAttestations.forEach((attestation) => {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_ATTESTATION_STATUS_INVALID',
          severity: 'medium',
          category: 'attestation',
          message:
            `Ethics attestation "${this.#getRecordIdentifier(
              attestation,
            )}" declares an unsupported status.`,
          path: 'ethics.attestations',
          relatedReference: this.#getRecordIdentifier(attestation),
        }),
      );
    });
  }

  #evaluateEscalationsObjectionsAndExceptions(
    definition,
    ethics,
    findings,
  ) {
    const unresolvedObjections = ethics.objections.filter((objection) => {
      const status =
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
          objection.status,
        );

      return ![
        'resolved',
        'accepted',
        'rejected',
        'closed',
        'withdrawn',
      ].includes(status);
    });

    unresolvedObjections.forEach((objection) => {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICAL_OBJECTION_UNRESOLVED',
          severity: 'high',
          category: 'objection',
          message:
            `Ethical objection "${this.#getRecordIdentifier(
              objection,
            )}" is unresolved.`,
          path: 'ethics.objections',
          relatedReference: this.#getRecordIdentifier(objection),
        }),
      );
    });

    const invalidExceptions = ethics.exceptions.filter((exception) => {
      const status =
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
          exception.status,
        );

      const justification =
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeText(
          exception.justification ??
            exception.reason,
        );

      const authority =
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
          exception.authorityId ??
            exception.approvedBy ??
            exception.authority?.id,
        );

      return (
        !justification ||
        !authority ||
        ![
          'approved',
          'conditionally-approved',
          'pending',
          'expired',
          'rejected',
          'revoked',
        ].includes(status)
      );
    });

    invalidExceptions.forEach((exception) => {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_EXCEPTION_INVALID',
          severity: 'high',
          category: 'exception',
          message:
            `Ethics exception "${this.#getRecordIdentifier(
              exception,
            )}" is incomplete or invalid.`,
          path: 'ethics.exceptions',
          relatedReference: this.#getRecordIdentifier(exception),
        }),
      );
    });

    const criticalConditions =
      this.#hasHighOrCriticalImpact(ethics) ||
      this.#assessmentIndicatesMaterialRisk(ethics.bias) ||
      this.#assessmentIndicatesMaterialRisk(ethics.misuse) ||
      this.#assessmentIndicatesMaterialRisk(ethics.manipulation);

    if (
      criticalConditions &&
      this.configuration.requireEscalationForCriticalFindings &&
      ethics.escalations.length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_ESCALATION_PATH_MISSING',
          severity: 'high',
          category: 'escalation',
          message:
            'Material ethical conditions are declared without an escalation path.',
          path: 'ethics.escalations',
        }),
      );
    }
  }

  #evaluateStatusReviewAndValidity(definition, ethics, findings) {
    if (
      this.configuration.requireEthicsStatus &&
      (!ethics.status || ethics.status === 'unknown')
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_STATUS_MISSING',
          severity: 'high',
          category: 'status',
          message: 'Ethics evaluation status is not declared.',
          path: 'ethics.status',
        }),
      );
    } else if (
      ethics.status &&
      !this.configuration.allowedStatuses.includes(ethics.status)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_STATUS_INVALID',
          severity: 'high',
          category: 'status',
          message:
            `Ethics status "${ethics.status}" is not supported by the stage configuration.`,
          path: 'ethics.status',
          relatedReference: ethics.status,
        }),
      );
    }

    if (
      this.configuration.requireReviewInformation &&
      Object.keys(ethics.review).length === 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_REVIEW_INFORMATION_MISSING',
          severity: 'medium',
          category: 'review',
          message: 'Ethics review information is not declared.',
          path: 'ethics.review',
        }),
      );
    }

    if (Object.keys(ethics.review).length > 0) {
      const reviewStatus =
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
          ethics.review.status,
        );

      const reviewer =
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
          ethics.review.reviewerId ??
            ethics.review.reviewer?.id ??
            ethics.review.reviewedBy,
        );

      if (!reviewer) {
        findings.push(
          this.#createFinding({
            definition,
            code: 'ETHICS_REVIEWER_MISSING',
            severity: 'medium',
            category: 'review',
            message: 'Ethics review does not declare a reviewer.',
            path: 'ethics.review.reviewerId',
          }),
        );
      }

      if (
        reviewStatus &&
        ![
          'pending',
          'in-progress',
          'completed',
          'approved',
          'conditionally-approved',
          'rejected',
          'expired',
        ].includes(reviewStatus)
      ) {
        findings.push(
          this.#createFinding({
            definition,
            code: 'ETHICS_REVIEW_STATUS_INVALID',
            severity: 'medium',
            category: 'review',
            message:
              `Ethics review status "${reviewStatus}" is not supported.`,
            path: 'ethics.review.status',
          }),
        );
      }
    }

    const validFrom = AIEnterprisePipelineLifecycleEthicsStage.#normalizeDate(
      ethics.validity.validFrom ??
        ethics.review.validFrom,
    );

    const validUntil =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeDate(
        ethics.validity.validUntil ??
          ethics.validity.expiresAt ??
          ethics.review.validUntil,
      );

    if (
      validFrom &&
      validUntil &&
      validFrom.localeCompare(validUntil) > 0
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'ETHICS_VALIDITY_RANGE_INVALID',
          severity: 'high',
          category: 'validity',
          message:
            'Ethics validity start date occurs after its end date.',
          path: 'ethics.validity',
        }),
      );
    }

    if (
      ethics.status === 'expired' &&
      !validUntil
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'EXPIRED_ETHICS_WITHOUT_EXPIRATION_DATE',
          severity: 'medium',
          category: 'validity',
          message:
            'Ethics status is expired but no expiration date is declared.',
          path: 'ethics.validity.validUntil',
        }),
      );
    }
  }

  #evaluateLifecycleCoherence(definition, ethics, findings) {
    const lifecycleStatus =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        definition.lifecycle.status ??
          definition.status,
      );

    if (
      ['active', 'approved', 'operational', 'implemented'].includes(
        lifecycleStatus,
      ) &&
      [
        'draft',
        'pending-review',
        'under-review',
        'rejected',
        'suspended',
        'expired',
        'unknown',
      ].includes(ethics.status)
    ) {
      findings.push(
        this.#createFinding({
          definition,
          code: 'LIFECYCLE_ETHICS_STATUS_INCONSISTENT',
          severity: 'critical',
          category: 'coherence',
          message:
            `Lifecycle status "${lifecycleStatus}" is inconsistent with ethics status "${ethics.status}".`,
          path: 'ethics.status',
        }),
      );
    }

    const lifecyclePhases =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
        definition.lifecycle.phases ??
          definition.phases,
      );

    const lifecycleTransitions =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeReferenceCollection(
        definition.lifecycle.transitions ??
          definition.transitions,
      );

    const availableLifecycleReferences =
      AIEnterprisePipelineLifecycleEthicsStage.#uniqueSorted([
        ...lifecyclePhases.map((reference) => reference.id),
        ...lifecycleTransitions.map((reference) => reference.id),
      ]);

    ethics.lifecycleReferences.forEach((reference) => {
      if (
        availableLifecycleReferences.length > 0 &&
        !availableLifecycleReferences.includes(reference.id)
      ) {
        findings.push(
          this.#createFinding({
            definition,
            code: 'ETHICS_LIFECYCLE_REFERENCE_UNRESOLVED',
            severity: 'high',
            category: 'coherence',
            message:
              `Ethics Lifecycle reference "${reference.id}" cannot be resolved.`,
            path: 'ethics.lifecycleReferences',
            relatedReference: reference.id,
          }),
        );
      }
    });
  }

  #evaluateCrossStageAlignment(
    definition,
    ethics,
    context,
    findings,
  ) {
    const checks = [
      {
        enabled: this.configuration.evaluateRegistryAlignment,
        name: 'registry',
        references: ethics.registryReferences,
        context: context.registry,
      },
      {
        enabled: this.configuration.evaluateGovernanceAlignment,
        name: 'governance',
        references: ethics.governanceReferences,
        context: context.governance,
      },
      {
        enabled: this.configuration.evaluateComplianceAlignment,
        name: 'compliance',
        references: ethics.complianceReferences,
        context: context.compliance,
      },
      {
        enabled: this.configuration.evaluateAuditAlignment,
        name: 'audit',
        references: ethics.auditReferences,
        context: context.audit,
      },
      {
        enabled: this.configuration.evaluateRiskAlignment,
        name: 'risk',
        references: ethics.riskReferences,
        context: context.risk,
      },
      {
        enabled: this.configuration.evaluateSecurityAlignment,
        name: 'security',
        references: ethics.securityReferences,
        context: context.security,
      },
      {
        enabled: this.configuration.evaluatePrivacyAlignment,
        name: 'privacy',
        references: ethics.privacyReferences,
        context: context.privacy,
      },
    ];

    checks.forEach((check) => {
      if (!check.enabled) {
        return;
      }

      const contextualRecord = this.#resolveContextRecord(
        definition.id,
        check.context,
      );

      if (
        check.references.length > 0 &&
        Object.keys(check.context).length > 0
      ) {
        check.references.forEach((reference) => {
          if (!Object.hasOwn(check.context, reference.id)) {
            findings.push(
              this.#createFinding({
                definition,
                code:
                  `ETHICS_${check.name.toUpperCase()}_REFERENCE_UNRESOLVED`,
                severity: 'high',
                category: 'cross-stage-alignment',
                message:
                  `Ethics ${check.name} reference "${reference.id}" cannot be resolved.`,
                path: `ethics.${check.name}References`,
                relatedReference: reference.id,
              }),
            );
          }
        });
      }

      if (!contextualRecord) {
        if (
          this.configuration.strictMode &&
          Object.keys(check.context).length > 0
        ) {
          findings.push(
            this.#createFinding({
              definition,
              code:
                `ETHICS_${check.name.toUpperCase()}_ALIGNMENT_RECORD_MISSING`,
              severity: 'medium',
              category: 'cross-stage-alignment',
              message:
                `No ${check.name} evaluation record is available for the Lifecycle definition.`,
              path: check.name,
            }),
          );
        }

        return;
      }

      const contextualStatus =
        AIEnterprisePipelineLifecycleEthicsStage.#extractEvaluationStatus(
          contextualRecord,
        );

      if (
        [
          'non-compliant',
          'invalid',
          'failed',
          'critical',
          'rejected',
          'blocked',
        ].includes(contextualStatus) &&
        ['approved', 'conditionally-approved'].includes(ethics.status)
      ) {
        findings.push(
          this.#createFinding({
            definition,
            code:
              `ETHICS_${check.name.toUpperCase()}_STATUS_INCONSISTENT`,
            severity: 'critical',
            category: 'cross-stage-alignment',
            message:
              `Ethics status "${ethics.status}" is inconsistent with ${check.name} status "${contextualStatus}".`,
            path: 'ethics.status',
          }),
        );
      }
    });
  }

  #evaluateReferenceResolution({
    definition,
    references,
    availableReferences,
    findingCode,
    category,
    path,
    messagePrefix,
    findings,
  }) {
    if (
      references.length === 0 ||
      availableReferences.length === 0
    ) {
      return;
    }

    const availableIds = new Set(
      availableReferences.map((reference) => reference.id),
    );

    references.forEach((reference) => {
      if (!availableIds.has(reference.id)) {
        findings.push(
          this.#createFinding({
            definition,
            code: findingCode,
            severity: 'high',
            category,
            message: `${messagePrefix}: "${reference.id}".`,
            path,
            relatedReference: reference.id,
          }),
        );
      }
    });
  }

  #createEthicsRecord(definition, ethics) {
    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      id:
        ethics.id ||
        `${definition.id}:ethics`,

      definitionId: definition.id,
      definitionType: definition.type,
      definitionStatus: definition.status,

      status: ethics.status,
      classification: ethics.classification,

      principles: ethics.principles,
      values: ethics.values,

      purpose: ethics.purpose,
      intendedUse: ethics.intendedUse,
      prohibitedUses: ethics.prohibitedUses,
      restrictedUses: ethics.restrictedUses,
      highImpactUses: ethics.highImpactUses,

      beneficiaries: ethics.beneficiaries,
      affectedSubjects: ethics.affectedSubjects,
      vulnerableSubjects: ethics.vulnerableSubjects,

      positiveImpacts: ethics.positiveImpacts,
      negativeImpacts: ethics.negativeImpacts,

      owner: ethics.owner,
      responsibleParties: ethics.responsibleParties,
      authorities: ethics.authorities,
      reviewBodies: ethics.reviewBodies,

      controls: ethics.controls,
      evidenceReferences: ethics.evidenceReferences,
      attestations: ethics.attestations,

      policyReferences: ethics.policyReferences,
      standardReferences: ethics.standardReferences,
      frameworkReferences: ethics.frameworkReferences,

      lifecycleReferences: ethics.lifecycleReferences,
      registryReferences: ethics.registryReferences,
      governanceReferences: ethics.governanceReferences,
      complianceReferences: ethics.complianceReferences,
      auditReferences: ethics.auditReferences,
      riskReferences: ethics.riskReferences,
      securityReferences: ethics.securityReferences,
      privacyReferences: ethics.privacyReferences,

      review: ethics.review,
      validity: ethics.validity,
    });
  }

  #buildEthicsRegistry(definitionEvaluations) {
    const records = definitionEvaluations.map(
      (evaluation) => evaluation.ethicsRecord,
    );

    const byId = {};
    const byDefinitionId = {};
    const byStatus = {};
    const byClassification = {};
    const byPrinciple = {};
    const byOwner = {};

    records.forEach((record) => {
      byId[record.id] = record;
      byDefinitionId[record.definitionId] = record.id;

      this.#appendIndexValue(byStatus, record.status, record.id);
      this.#appendIndexValue(
        byClassification,
        record.classification,
        record.id,
      );

      record.principles.forEach((principle) => {
        this.#appendIndexValue(
          byPrinciple,
          principle,
          record.id,
        );
      });

      if (record.owner.id) {
        this.#appendIndexValue(
          byOwner,
          record.owner.id,
          record.id,
        );
      }
    });

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      records: AIEnterprisePipelineLifecycleEthicsStage.#sortByStableKeys(
        records,
        ['id', 'definitionId'],
      ),

      byId: AIEnterprisePipelineLifecycleEthicsStage.#sortObject(byId),
      byDefinitionId:
        AIEnterprisePipelineLifecycleEthicsStage.#sortObject(
          byDefinitionId,
        ),
      byStatus:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(byStatus),
      byClassification:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(
          byClassification,
        ),
      byPrinciple:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(
          byPrinciple,
        ),
      byOwner:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(byOwner),
    });
  }

  #buildIndexes(definitionEvaluations, findings) {
    const byDefinitionId = {};
    const byEvaluationStatus = {};
    const byFindingSeverity = {};
    const byFindingCategory = {};
    const byFindingCode = {};

    definitionEvaluations.forEach((definitionEvaluation) => {
      byDefinitionId[definitionEvaluation.definitionId] =
        definitionEvaluation;

      this.#appendIndexValue(
        byEvaluationStatus,
        definitionEvaluation.evaluation.status,
        definitionEvaluation.definitionId,
      );
    });

    findings.forEach((finding) => {
      this.#appendIndexValue(
        byFindingSeverity,
        finding.severity,
        finding.id,
      );

      this.#appendIndexValue(
        byFindingCategory,
        finding.category,
        finding.id,
      );

      this.#appendIndexValue(
        byFindingCode,
        finding.code,
        finding.id,
      );
    });

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      byDefinitionId:
        AIEnterprisePipelineLifecycleEthicsStage.#sortObject(
          byDefinitionId,
        ),

      byEvaluationStatus:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(
          byEvaluationStatus,
        ),

      byFindingSeverity:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(
          byFindingSeverity,
        ),

      byFindingCategory:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(
          byFindingCategory,
        ),

      byFindingCode:
        AIEnterprisePipelineLifecycleEthicsStage.#sortIndex(
          byFindingCode,
        ),
    });
  }

  #collectFindings(definitionEvaluations, context) {
    const findings = definitionEvaluations.flatMap(
      (definitionEvaluation) => definitionEvaluation.findings,
    );

    const duplicateEthicsIds = this.#findDuplicateEthicsIds(
      definitionEvaluations,
    );

    duplicateEthicsIds.forEach((duplicate) => {
      duplicate.definitionIds.forEach((definitionId) => {
        findings.push(
          AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
            id:
              `ethics-finding:${definitionId}:` +
              `ETHICS_IDENTIFIER_DUPLICATE:${duplicate.ethicsId}`,

            stageId:
              AIEnterprisePipelineLifecycleEthicsStage.STAGE_ID,

            definitionId,
            definitionType: 'lifecycle-definition',

            code: 'ETHICS_IDENTIFIER_DUPLICATE',
            severity: 'critical',
            category: 'registry',

            message:
              `Ethics identifier "${duplicate.ethicsId}" is used by multiple Lifecycle definitions.`,

            path: 'ethics.id',
            relatedReference: duplicate.ethicsId,

            declarative: true,
            runtimeActionRequired: false,
          }),
        );
      });
    });

    return AIEnterprisePipelineLifecycleEthicsStage.#sortFindings(
      findings,
    );
  }

  #findDuplicateEthicsIds(definitionEvaluations) {
    const occurrences = {};

    definitionEvaluations.forEach((definitionEvaluation) => {
      const ethicsId = definitionEvaluation.ethicsRecord.id;

      if (!occurrences[ethicsId]) {
        occurrences[ethicsId] = [];
      }

      occurrences[ethicsId].push(
        definitionEvaluation.definitionId,
      );
    });

    return Object.entries(occurrences)
      .filter(([, definitionIds]) => definitionIds.length > 1)
      .map(([ethicsId, definitionIds]) => ({
        ethicsId,
        definitionIds:
          AIEnterprisePipelineLifecycleEthicsStage.#uniqueSorted(
            definitionIds,
          ),
      }))
      .sort((left, right) =>
        left.ethicsId.localeCompare(right.ethicsId),
      );
  }

  #calculateDefinitionMetrics(definition, ethics, findings) {
    const severityCounts = {
      info: 0,
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    };

    findings.forEach((finding) => {
      if (Object.hasOwn(severityCounts, finding.severity)) {
        severityCounts[finding.severity] += 1;
      }
    });

    const score = findings.reduce(
      (total, finding) =>
        total +
        (
          this.configuration.findingSeverityWeights[
            finding.severity
          ] ?? 0
        ),
      0,
    );

    const declaredAssessmentCount = [
      ethics.fairness,
      ethics.nonDiscrimination,
      ethics.inclusion,
      ethics.bias,
      ethics.dignity,
      ethics.autonomy,
      ethics.freedom,
      ethics.proportionality,
      ethics.necessity,
      ethics.harmPrevention,
      ethics.individualWellbeing,
      ethics.socialWellbeing,
      ethics.environmentalWellbeing,
      ethics.accessibility,
      ethics.vulnerableSubjectsProtection,
      ethics.dualUse,
      ethics.misuse,
      ethics.manipulation,
      ethics.coercion,
      ethics.exploitation,
      ethics.deception,
    ].filter((assessment) =>
      this.#isAssessmentDeclared(assessment),
    ).length;

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      findingCount: findings.length,
      severityCounts,
      score,

      principleCount: ethics.principles.length,
      valueCount: ethics.values.length,

      intendedUseCount: ethics.intendedUse.length,
      prohibitedUseCount: ethics.prohibitedUses.length,
      restrictedUseCount: ethics.restrictedUses.length,
      highImpactUseCount: ethics.highImpactUses.length,

      beneficiaryCount: ethics.beneficiaries.length,
      affectedSubjectCount: ethics.affectedSubjects.length,
      vulnerableSubjectCount: ethics.vulnerableSubjects.length,

      positiveImpactCount: ethics.positiveImpacts.length,
      negativeImpactCount: ethics.negativeImpacts.length,

      declaredAssessmentCount,

      controlCount: ethics.controls.length,
      evidenceReferenceCount: ethics.evidenceReferences.length,
      attestationCount: ethics.attestations.length,
      exceptionCount: ethics.exceptions.length,
      unresolvedObjectionCount: ethics.objections.filter(
        (objection) =>
          ![
            'resolved',
            'accepted',
            'rejected',
            'closed',
            'withdrawn',
          ].includes(
            AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
              objection.status,
            ),
          ),
      ).length,

      definitionStatus: definition.status,
      ethicsStatus: ethics.status,
    });
  }

  #buildDefinitionEvaluation(metrics, findings) {
    const hasCriticalFinding =
      metrics.severityCounts.critical > 0;

    const hasHighFinding =
      metrics.severityCounts.high > 0;

    let status = 'compliant';
    let outcome = 'accepted';

    if (hasCriticalFinding) {
      status = 'non-compliant';
      outcome = 'rejected';
    } else if (
      metrics.score >=
      this.configuration.evaluationThresholds
        .nonCompliantMinimumScore
    ) {
      status = 'non-compliant';
      outcome = 'rejected';
    } else if (
      hasHighFinding ||
      metrics.score >
        this.configuration.evaluationThresholds
          .compliantMaximumScore
    ) {
      status = 'conditionally-compliant';
      outcome = 'accepted-with-conditions';
    }

    const highestSeverity =
      this.#resolveHighestSeverity(findings);

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      status,
      outcome,
      valid: status !== 'non-compliant',
      score: metrics.score,
      highestSeverity,

      findingCount: metrics.findingCount,

      message:
        status === 'compliant'
          ? 'Lifecycle ethics metadata satisfies the configured declarative evaluation criteria.'
          : status === 'conditionally-compliant'
            ? 'Lifecycle ethics metadata requires declared conditions or corrective actions before full ethical acceptance.'
            : 'Lifecycle ethics metadata does not satisfy the configured declarative evaluation criteria.',
    });
  }

  #buildSummary(
    definitionEvaluations,
    findings,
    ethicsRegistry,
  ) {
    const statusCounts = {};
    const severityCounts = {
      info: 0,
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    };

    definitionEvaluations.forEach((definitionEvaluation) => {
      const status = definitionEvaluation.evaluation.status;

      statusCounts[status] =
        (statusCounts[status] ?? 0) + 1;
    });

    findings.forEach((finding) => {
      if (Object.hasOwn(severityCounts, finding.severity)) {
        severityCounts[finding.severity] += 1;
      }
    });

    const totalScore = definitionEvaluations.reduce(
      (total, definitionEvaluation) =>
        total + definitionEvaluation.evaluation.score,
      0,
    );

    const compliantDefinitions =
      statusCounts.compliant ?? 0;

    const conditionallyCompliantDefinitions =
      statusCounts['conditionally-compliant'] ?? 0;

    const nonCompliantDefinitions =
      statusCounts['non-compliant'] ?? 0;

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      definitionCount: definitionEvaluations.length,
      ethicsRecordCount: ethicsRegistry.records.length,

      compliantDefinitions,
      conditionallyCompliantDefinitions,
      nonCompliantDefinitions,

      statusCounts:
        AIEnterprisePipelineLifecycleEthicsStage.#sortObject(
          statusCounts,
        ),

      findingCount: findings.length,
      severityCounts,

      totalScore,

      highestSeverity:
        this.#resolveHighestSeverity(findings),

      valid:
        nonCompliantDefinitions === 0 &&
        severityCounts.critical === 0,
    });
  }

  #buildOverallEvaluation(summary, findings) {
    let status = 'compliant';
    let outcome = 'accepted';

    if (
      summary.nonCompliantDefinitions > 0 ||
      summary.severityCounts.critical > 0
    ) {
      status = 'non-compliant';
      outcome = 'rejected';
    } else if (
      summary.conditionallyCompliantDefinitions > 0 ||
      summary.severityCounts.high > 0 ||
      summary.severityCounts.medium > 0
    ) {
      status = 'conditionally-compliant';
      outcome = 'accepted-with-conditions';
    }

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      status,
      outcome,
      valid: status !== 'non-compliant',
      score: summary.totalScore,
      highestSeverity:
        this.#resolveHighestSeverity(findings),

      message:
        status === 'compliant'
          ? 'Lifecycle ethics evaluation completed without declarative findings requiring conditions or rejection.'
          : status === 'conditionally-compliant'
            ? 'Lifecycle ethics evaluation completed with declarative findings requiring review or conditions.'
            : 'Lifecycle ethics evaluation identified declarative conditions incompatible with ethical acceptance.',
    });
  }

  #createFinding({
    definition,
    code,
    severity,
    category,
    message,
    path,
    relatedReference = null,
  }) {
    const normalizedReference =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
        relatedReference,
      );

    return AIEnterprisePipelineLifecycleEthicsStage.#deepFreeze({
      id:
        `ethics-finding:${definition.id}:${code}` +
        (
          normalizedReference
            ? `:${normalizedReference}`
            : ''
        ),

      stageId: AIEnterprisePipelineLifecycleEthicsStage.STAGE_ID,

      definitionId: definition.id,
      definitionType: definition.type,

      code:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeConstant(
          code,
        ),

      severity:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeSeverity(
          severity,
        ),

      category:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
          category,
        ),

      message:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeText(
          message,
        ),

      path:
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeText(
          path,
        ),

      relatedReference: normalizedReference || null,

      declarative: true,
      runtimeActionRequired: false,
    });
  }

  #hasSubstantiveEthicsMetadata(ethics) {
    return Boolean(
      ethics.id ||
        ethics.purpose ||
        ethics.principles.length ||
        ethics.values.length ||
        ethics.policyReferences.length ||
        ethics.intendedUse.length ||
        ethics.affectedSubjects.length ||
        ethics.positiveImpacts.length ||
        ethics.negativeImpacts.length ||
        ethics.owner.id ||
        ethics.controls.length ||
        ethics.assessments.length ||
        ethics.status !== 'unknown',
    );
  }

  #isAssessmentDeclared(assessment) {
    return Boolean(
      assessment &&
        (
          assessment.declared ||
          assessment.status !== 'unknown' ||
          assessment.level !== 'unknown' ||
          assessment.outcome !== 'unknown' ||
          assessment.description ||
          assessment.rationale ||
          assessment.findings.length ||
          assessment.measures.length
        ),
    );
  }

  #assessmentIndicatesMaterialRisk(assessment) {
    if (!assessment) {
      return false;
    }

    return [
      'high',
      'critical',
      'material',
      'severe',
      'unacceptable',
    ].includes(assessment.level) ||
      [
        'negative',
        'failed',
        'non-compliant',
        'unacceptable',
        'rejected',
      ].includes(assessment.outcome);
  }

  #assessmentHasNegativeOutcome(assessment) {
    if (!assessment) {
      return false;
    }

    return [
      'negative',
      'failed',
      'non-compliant',
      'unacceptable',
      'rejected',
      'not-satisfied',
      'insufficient',
    ].includes(assessment.outcome);
  }

  #assessmentHasPositiveOutcome(assessment) {
    if (!assessment) {
      return false;
    }

    return [
      'positive',
      'passed',
      'compliant',
      'acceptable',
      'approved',
      'satisfied',
      'adequate',
    ].includes(assessment.outcome);
  }

  #assessmentDeclaresMitigations(assessment) {
    return Boolean(
      assessment &&
        (
          assessment.measures.length > 0 ||
          assessment.controls.length > 0 ||
          assessment.mitigations.length > 0
        ),
    );
  }

  #isMaterialImpact(impact) {
    const level =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        impact.level ??
          impact.severity ??
          impact.impactLevel,
      );

    return [
      'moderate',
      'high',
      'critical',
      'material',
      'severe',
    ].includes(level);
  }

  #hasHighOrCriticalImpact(ethics) {
    const impactLevel =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        ethics.impactAssessment.level ??
          ethics.impactAssessment.impactLevel ??
          ethics.impactAssessment.severity,
      );

    return (
      ['high', 'critical', 'material', 'severe'].includes(
        impactLevel,
      ) ||
      ethics.highImpactUses.length > 0 ||
      ethics.negativeImpacts.some((impact) =>
        this.#isMaterialImpact(impact),
      )
    );
  }

  #definitionDeclaresAnyUse(definition, uses) {
    const declaredUses =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeStringCollection(
        definition.use ??
          definition.uses ??
          definition.intendedUse ??
          definition.lifecycle?.uses,
      );

    return (
      AIEnterprisePipelineLifecycleEthicsStage.#intersection(
        declaredUses,
        uses,
      ).length > 0
    );
  }

  #resolveContextRecord(definitionId, contextMap) {
    if (Object.hasOwn(contextMap, definitionId)) {
      return contextMap[definitionId];
    }

    const matchingRecord = Object.values(contextMap).find((record) => {
      const candidateId =
        AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
          record.definitionId ??
            record.id ??
            record.metadata?.definitionId,
        );

      return candidateId === definitionId;
    });

    return matchingRecord ?? null;
  }

  #resolveHighestSeverity(findings) {
    const hierarchy = [
      'critical',
      'high',
      'medium',
      'low',
      'info',
    ];

    return (
      hierarchy.find((severity) =>
        findings.some(
          (finding) => finding.severity === severity,
        ),
      ) ?? 'none'
    );
  }

  #getRecordIdentifier(record) {
    return (
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeIdentifier(
        record.id ??
          record.code ??
          record.name ??
          record.reference ??
          record.type,
      ) || 'unidentified-record'
    );
  }

  #appendIndexValue(index, key, value) {
    const normalizedKey =
      AIEnterprisePipelineLifecycleEthicsStage.#normalizeToken(
        key || 'unknown',
      );

    if (!index[normalizedKey]) {
      index[normalizedKey] = [];
    }

    index[normalizedKey].push(value);
  }

  #createEmptyEthicsRegistry() {
    return Object.freeze({
      records: Object.freeze([]),
      byId: Object.freeze({}),
      byDefinitionId: Object.freeze({}),
      byStatus: Object.freeze({}),
      byClassification: Object.freeze({}),
      byPrinciple: Object.freeze({}),
      byOwner: Object.freeze({}),
    });
  }

  #createEmptyIndexes() {
    return Object.freeze({
      byDefinitionId: Object.freeze({}),
      byEvaluationStatus: Object.freeze({}),
      byFindingSeverity: Object.freeze({}),
      byFindingCategory: Object.freeze({}),
      byFindingCode: Object.freeze({}),
    });
  }

  #createDisabledSummary() {
    return Object.freeze({
      definitionCount: 0,
      ethicsRecordCount: 0,
      compliantDefinitions: 0,
      conditionallyCompliantDefinitions: 0,
      nonCompliantDefinitions: 0,
      statusCounts: Object.freeze({}),
      findingCount: 0,
      severityCounts: Object.freeze({
        info: 0,
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      }),
      totalScore: 0,
      highestSeverity: 'none',
      valid: true,
    });
  }

  static #normalizeInput(input) {
    const normalized = this.#normalizeObject(input);

    const definitionsCandidate =
      normalized.definitions ??
      normalized.lifecycleDefinitions ??
      normalized.items ??
      normalized.records ??
      [];

    return this.#deepFreeze({
      definitions: this.#normalizeStructuredCollection(
        definitionsCandidate,
      ),

      registry:
        normalized.registry ??
        normalized.lifecycleRegistry ??
        normalized.registryResult ??
        {},

      governance:
        normalized.governance ??
        normalized.governanceEvaluations ??
        normalized.governanceResult ??
        {},

      compliance:
        normalized.compliance ??
        normalized.complianceEvaluations ??
        normalized.complianceResult ??
        {},

      audit:
        normalized.audit ??
        normalized.auditEvaluations ??
        normalized.auditResult ??
        {},

      risk:
        normalized.risk ??
        normalized.riskEvaluations ??
        normalized.riskResult ??
        {},

      security:
        normalized.security ??
        normalized.securityEvaluations ??
        normalized.securityResult ??
        {},

      privacy:
        normalized.privacy ??
        normalized.privacyEvaluations ??
        normalized.privacyResult ??
        {},

      policies:
        normalized.policies ??
        normalized.policyRegistry ??
        [],

      standards:
        normalized.standards ??
        normalized.standardRegistry ??
        [],

      frameworks:
        normalized.frameworks ??
        normalized.frameworkRegistry ??
        [],

      evidence:
        normalized.evidence ??
        normalized.evidenceRegistry ??
        [],

      metadata: this.#normalizeObject(normalized.metadata),
    });
  }

  static #normalizeAssessment(candidate) {
    const assessment = this.#normalizeObject(candidate);

    if (
      typeof candidate === 'boolean' ||
      typeof candidate === 'string' ||
      typeof candidate === 'number'
    ) {
      return this.#deepFreeze({
        declared: true,
        status:
          typeof candidate === 'boolean'
            ? candidate
              ? 'declared'
              : 'not-satisfied'
            : 'declared',
        level: 'unknown',
        outcome:
          typeof candidate === 'boolean'
            ? candidate
              ? 'satisfied'
              : 'not-satisfied'
            : this.#normalizeToken(candidate),
        description: '',
        rationale: '',
        findings: Object.freeze([]),
        measures: Object.freeze([]),
        controls: Object.freeze([]),
        mitigations: Object.freeze([]),
        metadata: Object.freeze({}),
      });
    }

    return this.#deepFreeze({
      declared:
        Object.keys(assessment).length > 0,

      status: this.#normalizeToken(
        assessment.status ?? 'unknown',
      ),

      level: this.#normalizeToken(
        assessment.level ??
          assessment.riskLevel ??
          assessment.impactLevel ??
          assessment.severity ??
          'unknown',
      ),

      outcome: this.#normalizeToken(
        assessment.outcome ??
          assessment.result ??
          assessment.evaluation ??
          'unknown',
      ),

      description: this.#normalizeText(
        assessment.description ??
          assessment.summary,
      ),

      rationale: this.#normalizeText(
        assessment.rationale ??
          assessment.justification,
      ),

      findings: this.#normalizeStructuredCollection(
        assessment.findings,
      ),

      measures: this.#normalizeStructuredCollection(
        assessment.measures ??
          assessment.actions,
      ),

      controls: this.#normalizeStructuredCollection(
        assessment.controls,
      ),

      mitigations: this.#normalizeStructuredCollection(
        assessment.mitigations ??
          assessment.mitigationMeasures,
      ),

      metadata: this.#normalizeObject(assessment.metadata),
    });
  }

  static #normalizeContextMap(candidate) {
    if (!candidate) {
      return Object.freeze({});
    }

    if (Array.isArray(candidate)) {
      const map = {};

      candidate.forEach((record, index) => {
        const normalizedRecord = this.#normalizeObject(record);

        const id =
          this.#normalizeIdentifier(
            normalizedRecord.definitionId ??
              normalizedRecord.id ??
              normalizedRecord.metadata?.definitionId ??
              `context-record-${index + 1}`,
          );

        map[id] = normalizedRecord;
      });

      return this.#deepFreeze(this.#sortObject(map));
    }

    const normalizedCandidate = this.#normalizeObject(candidate);

    const candidateRecords =
      normalizedCandidate.byDefinitionId ??
      normalizedCandidate.evaluations ??
      normalizedCandidate.records ??
      normalizedCandidate;

    if (Array.isArray(candidateRecords)) {
      return this.#normalizeContextMap(candidateRecords);
    }

    const result = {};

    Object.entries(this.#normalizeObject(candidateRecords)).forEach(
      ([key, value]) => {
        result[this.#normalizeIdentifier(key)] =
          this.#normalizeObject(value);
      },
    );

    return this.#deepFreeze(this.#sortObject(result));
  }

  static #normalizeReferenceCollection(candidate) {
    const collection = Array.isArray(candidate)
      ? candidate
      : candidate == null
        ? []
        : [candidate];

    const normalized = collection
      .map((reference) => this.#normalizeReference(reference))
      .filter((reference) => reference.id);

    const unique = new Map();

    normalized.forEach((reference) => {
      if (!unique.has(reference.id)) {
        unique.set(reference.id, reference);
      }
    });

    return this.#deepFreeze(
      [...unique.values()].sort((left, right) =>
        left.id.localeCompare(right.id),
      ),
    );
  }

  static #normalizeReference(reference) {
    if (
      typeof reference === 'string' ||
      typeof reference === 'number'
    ) {
      const id = this.#normalizeIdentifier(reference);

      return this.#deepFreeze({
        id,
        type: 'reference',
        status: 'unknown',
        version: '',
        source: '',
        metadata: Object.freeze({}),
      });
    }

    const normalized = this.#normalizeObject(reference);

    return this.#deepFreeze({
      id: this.#normalizeIdentifier(
        normalized.id ??
          normalized.referenceId ??
          normalized.code ??
          normalized.name,
      ),

      type: this.#normalizeToken(
        normalized.type ??
          normalized.referenceType ??
          'reference',
      ),

      status: this.#normalizeToken(
        normalized.status ??
          'unknown',
      ),

      version: this.#normalizeText(
        normalized.version,
      ),

      source: this.#normalizeText(
        normalized.source ??
          normalized.uri ??
          normalized.url,
      ),

      metadata: this.#normalizeObject(normalized.metadata),
    });
  }

  static #normalizeStructuredCollection(candidate) {
    const collection = Array.isArray(candidate)
      ? candidate
      : candidate == null
        ? []
        : [candidate];

    const normalized = collection.map((item, index) => {
      if (
        typeof item === 'string' ||
        typeof item === 'number' ||
        typeof item === 'boolean'
      ) {
        return {
          id:
            this.#normalizeIdentifier(item) ||
            `record-${index + 1}`,
          value: item,
        };
      }

      return this.#normalizeObject(item);
    });

    return this.#deepFreeze(
      this.#sortByStableKeys(normalized, [
        'id',
        'code',
        'name',
        'type',
      ]),
    );
  }

  static #normalizeStringCollection(candidate) {
    const collection = Array.isArray(candidate)
      ? candidate
      : candidate == null
        ? []
        : [candidate];

    return this.#deepFreeze(
      this.#uniqueSorted(
        collection
          .map((value) => this.#normalizeToken(value))
          .filter(Boolean),
      ),
    );
  }

  static #normalizeObject(candidate) {
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      Array.isArray(candidate)
    ) {
      return {};
    }

    return this.#clone(candidate);
  }

  static #normalizeIdentifier(value) {
    if (
      value === null ||
      value === undefined
    ) {
      return '';
    }

    return String(value)
      .trim()
      .replace(/\s+/g, '-')
      .toLowerCase();
  }

  static #normalizeToken(value) {
    if (
      value === null ||
      value === undefined
    ) {
      return '';
    }

    return String(value)
      .trim()
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-');
  }

  static #normalizeConstant(value) {
    if (
      value === null ||
      value === undefined
    ) {
      return '';
    }

    return String(value)
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_')
      .replace(/_+/g, '_');
  }

  static #normalizeText(value) {
    if (
      value === null ||
      value === undefined
    ) {
      return '';
    }

    return String(value)
      .trim()
      .replace(/\s+/g, ' ');
  }

  static #normalizeSeverity(value) {
    const severity = this.#normalizeToken(value);

    return [
      'info',
      'low',
      'medium',
      'high',
      'critical',
    ].includes(severity)
      ? severity
      : 'medium';
  }

  static #normalizeDate(value) {
    if (!value) {
      return '';
    }

    const normalized = String(value).trim();

    const dateMatch = normalized.match(
      /^(\d{4})-(\d{2})-(\d{2})/,
    );

    return dateMatch
      ? `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`
      : '';
  }

  static #extractEvaluationStatus(record) {
    return this.#normalizeToken(
      record.evaluation?.status ??
        record.status ??
        record.outcome ??
        record.result?.status ??
        'unknown',
    );
  }

  static #intersection(left, right) {
    const rightSet = new Set(right);

    return this.#uniqueSorted(
      left.filter((item) => rightSet.has(item)),
    );
  }

  static #uniqueSorted(values) {
    return [...new Set(values)].sort((left, right) =>
      String(left).localeCompare(String(right)),
    );
  }

  static #sortFindings(findings) {
    const severityOrder = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
      info: 4,
    };

    return this.#deepFreeze(
      [...findings].sort((left, right) => {
        const severityDifference =
          (severityOrder[left.severity] ?? 99) -
          (severityOrder[right.severity] ?? 99);

        if (severityDifference !== 0) {
          return severityDifference;
        }

        return (
          left.definitionId.localeCompare(
            right.definitionId,
          ) ||
          left.code.localeCompare(right.code) ||
          left.id.localeCompare(right.id)
        );
      }),
    );
  }

  static #sortByStableKeys(collection, keys) {
    return [...collection].sort((left, right) => {
      for (const key of keys) {
        const leftValue = this.#normalizeText(left?.[key]);
        const rightValue = this.#normalizeText(right?.[key]);

        const comparison = leftValue.localeCompare(rightValue);

        if (comparison !== 0) {
          return comparison;
        }
      }

      return this.#stableStringify(left).localeCompare(
        this.#stableStringify(right),
      );
    });
  }

  static #sortObject(candidate) {
    const result = {};

    Object.keys(candidate)
      .sort((left, right) => left.localeCompare(right))
      .forEach((key) => {
        result[key] = candidate[key];
      });

    return result;
  }

  static #sortIndex(index) {
    const result = {};

    Object.keys(index)
      .sort((left, right) => left.localeCompare(right))
      .forEach((key) => {
        result[key] = this.#uniqueSorted(index[key]);
      });

    return result;
  }

  static #stableStringify(value) {
    if (value === null || typeof value !== 'object') {
      return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
      return `[${value
        .map((item) => this.#stableStringify(item))
        .join(',')}]`;
    }

    const keys = Object.keys(value).sort((left, right) =>
      left.localeCompare(right),
    );

    return `{${keys
      .map(
        (key) =>
          `${JSON.stringify(key)}:${this.#stableStringify(
            value[key],
          )}`,
      )
      .join(',')}}`;
  }

  static #mergeConfiguration(base, override) {
    const normalizedOverride = this.#normalizeObject(override);

    const result = {
      ...this.#clone(base),
      ...normalizedOverride,

      findingSeverityWeights: {
        ...this.#clone(base.findingSeverityWeights),
        ...this.#normalizeObject(
          normalizedOverride.findingSeverityWeights,
        ),
      },

      evaluationThresholds: {
        ...this.#clone(base.evaluationThresholds),
        ...this.#normalizeObject(
          normalizedOverride.evaluationThresholds,
        ),
      },

      allowedStatuses:
        normalizedOverride.allowedStatuses
          ? this.#normalizeStringCollection(
              normalizedOverride.allowedStatuses,
            )
          : this.#clone(base.allowedStatuses),

      allowedImpactLevels:
        normalizedOverride.allowedImpactLevels
          ? this.#normalizeStringCollection(
              normalizedOverride.allowedImpactLevels,
            )
          : this.#clone(base.allowedImpactLevels),

      allowedRiskLevels:
        normalizedOverride.allowedRiskLevels
          ? this.#normalizeStringCollection(
              normalizedOverride.allowedRiskLevels,
            )
          : this.#clone(base.allowedRiskLevels),

      prohibitedUseStatuses:
        normalizedOverride.prohibitedUseStatuses
          ? this.#normalizeStringCollection(
              normalizedOverride.prohibitedUseStatuses,
            )
          : this.#clone(base.prohibitedUseStatuses),
    };

    return result;
  }

  static #clone(value, seen = new WeakMap()) {
    if (
      value === null ||
      typeof value !== 'object'
    ) {
      return value;
    }

    if (seen.has(value)) {
      return seen.get(value);
    }

    if (value instanceof Date) {
      return new Date(value.getTime());
    }

    if (Array.isArray(value)) {
      const clonedArray = [];

      seen.set(value, clonedArray);

      value.forEach((item) => {
        clonedArray.push(this.#clone(item, seen));
      });

      return clonedArray;
    }

    const clonedObject = {};

    seen.set(value, clonedObject);

    Object.keys(value).forEach((key) => {
      clonedObject[key] = this.#clone(value[key], seen);
    });

    return clonedObject;
  }

  static #deepFreeze(value, seen = new WeakSet()) {
    if (
      value === null ||
      typeof value !== 'object' ||
      seen.has(value)
    ) {
      return value;
    }

    seen.add(value);

    Reflect.ownKeys(value).forEach((key) => {
      this.#deepFreeze(value[key], seen);
    });

    return Object.freeze(value);
  }
}