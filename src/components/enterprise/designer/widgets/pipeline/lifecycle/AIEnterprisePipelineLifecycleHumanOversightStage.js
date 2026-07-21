/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Human Oversight Stage
 *
 * Modulo Enterprise autonomo, deterministico, dichiarativo e side-effect free.
 *
 * Il modulo valuta esclusivamente la configurazione dichiarata della
 * supervisione umana nel dominio Lifecycle.
 *
 * Non assegna supervisori.
 * Non modifica ruoli, deleghe, mandati o autorità.
 * Non esegue approvazioni, override, arresti, sospensioni o ripristini.
 * Non attiva workflow, escalation, notifiche o remediation.
 * Non accede a registri esterni, altri domini, Kernel o fonti runtime.
 */

export class AIEnterprisePipelineLifecycleHumanOversightStage {
  static #STAGE_ID =
    "ai-enterprise-pipeline-lifecycle-human-oversight-stage";

  static #STAGE_NAME =
    "AIEnterprisePipelineLifecycleHumanOversightStage";

  static #STAGE_VERSION = "2.0.0";

  static #DOMAIN = "lifecycle";

  static #CAPABILITY = "human-oversight";

  static #SUPPORTED_POSTURES = Object.freeze([
    "undefined",
    "unassessed",
    "advisory",
    "supervisory",
    "approval-required",
    "human-in-the-loop",
    "human-on-the-loop",
    "human-in-command",
    "restricted",
    "suspended",
  ]);

  static #SUPPORTED_CLASSIFICATIONS = Object.freeze([
    "undefined",
    "unclassified",
    "informational",
    "standard",
    "controlled",
    "critical",
    "high-impact",
    "regulated",
  ]);

  static #SUPPORTED_STATUSES = Object.freeze([
    "undefined",
    "draft",
    "proposed",
    "active",
    "restricted",
    "suspended",
    "expired",
    "retired",
  ]);

  static #SUPPORTED_INTERVENTION_LEVELS = Object.freeze([
    "none",
    "observe",
    "review",
    "challenge",
    "approve",
    "reject",
    "override",
    "suspend",
    "stop",
    "restore",
  ]);

  static #SUPPORTED_ALIGNMENT_DOMAINS = Object.freeze([
    "registry",
    "governance",
    "compliance",
    "security",
    "transparency",
    "accountability",
    "humanOversight",
  ]);

  static #DEFAULT_CONFIGURATION = AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze(
    {
      strictMode: true,
      requireMetadata: true,
      requireScope: true,
      requireClassification: true,
      requirePosture: true,
      requirePolicies: true,
      requireStandards: true,
      requireRequirements: true,
      requireSupervisionModel: true,
      requireOversightRoles: true,
      requireResponsibilities: true,
      requireAuthorities: true,
      requireMandates: true,
      requireCompetencies: true,
      requireQualifications: true,
      requireSupervisorIndependence: true,
      requireSeparationOfResponsibilities: true,
      requireSupervisorAvailability: true,
      requireDeclaredOperationalCapacity: true,
      requireInformationAccess: true,
      requireEvidenceAccess: true,
      requireExplanationAccess: true,
      requireProvenanceAccess: true,
      requireTraceabilityAccess: true,
      requireDecisionVisibility: true,
      requireActionVisibility: true,
      requireOutcomeVisibility: true,
      requireImpactVisibility: true,
      requireRiskVisibility: true,
      requireControlVisibility: true,
      requireInterventionPoints: true,
      requireInterventionConditions: true,
      requireInterventionCriteria: true,
      requireInterventionLevels: true,
      requireInterventionModes: true,
      requireOverrideDefinition: true,
      requireOverrideCriteria: true,
      requireOverrideLimitations: true,
      requireRequiredApprovals: true,
      requireHumanReview: true,
      requireHumanValidation: true,
      requireHumanChallenge: true,
      requireHumanAppeal: true,
      requireEscalations: true,
      requireEscalationCriteria: true,
      requireStopDefinition: true,
      requireSuspensionDefinition: true,
      requireRestorationDefinition: true,
      requireOversightContinuity: true,
      requireTemporalCoverage: true,
      requireOrganizationalCoverage: true,
      requireOperationalCoverage: true,
      requireConflictManagement: true,
      requireExceptionManagement: true,
      requireWaiverManagement: true,
      requireDeadlines: true,
      requireValidity: true,
      requireVersioning: true,
      requireOversightStatus: true,
      requireDeclaredActions: true,
      requireAlignment: true,
      recognizedClassifications:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_CLASSIFICATIONS,
      recognizedPostures:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_POSTURES,
      recognizedStatuses:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_STATUSES,
      recognizedInterventionLevels:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_INTERVENTION_LEVELS,
      requiredAlignmentDomains:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_ALIGNMENT_DOMAINS,
    },
  );

  #configuration;

  /**
   * @param {object} [configuration={}]
   */
  constructor(configuration = {}) {
    const normalizedConfiguration =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        configuration,
      );

    this.#configuration =
      AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
        ...AIEnterprisePipelineLifecycleHumanOversightStage.#DEFAULT_CONFIGURATION,
        ...normalizedConfiguration,
        recognizedClassifications:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeStringArray(
            normalizedConfiguration.recognizedClassifications ??
              AIEnterprisePipelineLifecycleHumanOversightStage
                .#DEFAULT_CONFIGURATION.recognizedClassifications,
          ),
        recognizedPostures:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeStringArray(
            normalizedConfiguration.recognizedPostures ??
              AIEnterprisePipelineLifecycleHumanOversightStage
                .#DEFAULT_CONFIGURATION.recognizedPostures,
          ),
        recognizedStatuses:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeStringArray(
            normalizedConfiguration.recognizedStatuses ??
              AIEnterprisePipelineLifecycleHumanOversightStage
                .#DEFAULT_CONFIGURATION.recognizedStatuses,
          ),
        recognizedInterventionLevels:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeStringArray(
            normalizedConfiguration.recognizedInterventionLevels ??
              AIEnterprisePipelineLifecycleHumanOversightStage
                .#DEFAULT_CONFIGURATION.recognizedInterventionLevels,
          ),
        requiredAlignmentDomains:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeStringArray(
            normalizedConfiguration.requiredAlignmentDomains ??
              AIEnterprisePipelineLifecycleHumanOversightStage
                .#DEFAULT_CONFIGURATION.requiredAlignmentDomains,
          ),
      });

    Object.freeze(this);
  }

  /**
   * Restituisce la descrizione immutabile dello stage.
   *
   * @returns {Readonly<object>}
   */
  describe() {
    return AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
      id: AIEnterprisePipelineLifecycleHumanOversightStage.#STAGE_ID,
      name: AIEnterprisePipelineLifecycleHumanOversightStage.#STAGE_NAME,
      version: AIEnterprisePipelineLifecycleHumanOversightStage.#STAGE_VERSION,
      domain: AIEnterprisePipelineLifecycleHumanOversightStage.#DOMAIN,
      capability: AIEnterprisePipelineLifecycleHumanOversightStage.#CAPABILITY,
      executionModel: "declarative-assessment-only",
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
      runtimeActionsAllowed: false,
      externalAccessAllowed: false,
      kernelAccessAllowed: false,
      registryMutationAllowed: false,
      supportedClassifications:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_CLASSIFICATIONS,
      supportedPostures:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_POSTURES,
      supportedStatuses:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_STATUSES,
      supportedInterventionLevels:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_INTERVENTION_LEVELS,
      alignmentDomains:
        AIEnterprisePipelineLifecycleHumanOversightStage.#SUPPORTED_ALIGNMENT_DOMAINS,
    });
  }

  /**
   * Restituisce la configurazione effettiva dello stage.
   *
   * @returns {Readonly<object>}
   */
  getConfiguration() {
    return this.#configuration;
  }

  /**
   * Produce una valutazione esclusivamente dichiarativa della supervisione
   * umana configurata per il Lifecycle.
   *
   * L'input non viene modificato.
   *
   * @param {object} [input={}]
   * @returns {Readonly<object>}
   */
  evaluate(input = {}) {
    const source =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(input);

    const oversight =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        source.humanOversight ?? source.oversight,
      );

    const metadata =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.metadata ?? source.metadata,
      );

    const policies =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.policies,
      );

    const standards =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.standards,
      );

    const requirements =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.requirements,
      );

    const roles =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.roles,
      );

    const responsibilities =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.responsibilities,
      );

    const authorities =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.authorities,
      );

    const mandates =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.mandates,
      );

    const competencies =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.competencies,
      );

    const qualifications =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.qualifications,
      );

    const access =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.access,
      );

    const visibility =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.visibility,
      );

    const intervention =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.intervention,
      );

    const override =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.override,
      );

    const humanControl =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.humanControl,
      );

    const escalation =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.escalation,
      );

    const lifecycleControl =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.lifecycleControl,
      );

    const continuity =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.continuity,
      );

    const coverage =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.coverage,
      );

    const exceptionManagement =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.exceptionManagement,
      );

    const validity =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.validity,
      );

    const alignment =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        oversight.alignment ?? source.alignment,
      );

    const classification =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeToken(
        oversight.classification,
        "undefined",
      );

    const posture =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeToken(
        oversight.posture,
        "undefined",
      );

    const status =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeToken(
        oversight.status,
        "undefined",
      );

    const checks = [
      this.#presenceCheck(
        "metadata",
        "Human oversight metadata",
        metadata,
        this.#configuration.requireMetadata,
      ),
      this.#presenceCheck(
        "scope",
        "Human oversight scope",
        oversight.scope,
        this.#configuration.requireScope,
      ),
      this.#enumCheck(
        "classification",
        "Human oversight classification",
        classification,
        this.#configuration.recognizedClassifications,
        this.#configuration.requireClassification,
      ),
      this.#enumCheck(
        "posture",
        "Declared human oversight posture",
        posture,
        this.#configuration.recognizedPostures,
        this.#configuration.requirePosture,
      ),
      this.#presenceCheck(
        "policies",
        "Applicable human oversight policies",
        policies,
        this.#configuration.requirePolicies,
      ),
      this.#presenceCheck(
        "standards",
        "Applicable human oversight standards",
        standards,
        this.#configuration.requireStandards,
      ),
      this.#presenceCheck(
        "requirements",
        "Human oversight requirements",
        requirements,
        this.#configuration.requireRequirements,
      ),
      this.#presenceCheck(
        "supervision-model",
        "Human supervision model",
        oversight.supervisionModel,
        this.#configuration.requireSupervisionModel,
      ),
      this.#presenceCheck(
        "roles",
        "Human oversight roles",
        roles,
        this.#configuration.requireOversightRoles,
      ),
      this.#presenceCheck(
        "responsibilities",
        "Oversight responsibilities",
        responsibilities,
        this.#configuration.requireResponsibilities,
      ),
      this.#presenceCheck(
        "authorities",
        "Declared oversight authorities",
        authorities,
        this.#configuration.requireAuthorities,
      ),
      this.#presenceCheck(
        "mandates",
        "Declared oversight mandates",
        mandates,
        this.#configuration.requireMandates,
      ),
      this.#presenceCheck(
        "competencies",
        "Required oversight competencies",
        competencies,
        this.#configuration.requireCompetencies,
      ),
      this.#presenceCheck(
        "qualifications",
        "Required oversight qualifications",
        qualifications,
        this.#configuration.requireQualifications,
      ),
      this.#booleanDeclarationCheck(
        "supervisor-independence",
        "Supervisor independence",
        oversight.supervisorIndependence,
        this.#configuration.requireSupervisorIndependence,
      ),
      this.#booleanDeclarationCheck(
        "separation-of-responsibilities",
        "Separation of oversight responsibilities",
        oversight.separationOfResponsibilities,
        this.#configuration.requireSeparationOfResponsibilities,
      ),
      this.#presenceCheck(
        "supervisor-availability",
        "Supervisor availability",
        oversight.supervisorAvailability,
        this.#configuration.requireSupervisorAvailability,
      ),
      this.#presenceCheck(
        "operational-capacity",
        "Declared human oversight operational capacity",
        oversight.operationalCapacity,
        this.#configuration.requireDeclaredOperationalCapacity,
      ),
      this.#booleanDeclarationCheck(
        "information-access",
        "Access to information",
        access.information,
        this.#configuration.requireInformationAccess,
      ),
      this.#booleanDeclarationCheck(
        "evidence-access",
        "Access to evidence",
        access.evidence,
        this.#configuration.requireEvidenceAccess,
      ),
      this.#booleanDeclarationCheck(
        "explanation-access",
        "Access to explanations",
        access.explanations,
        this.#configuration.requireExplanationAccess,
      ),
      this.#booleanDeclarationCheck(
        "provenance-access",
        "Access to provenance",
        access.provenance,
        this.#configuration.requireProvenanceAccess,
      ),
      this.#booleanDeclarationCheck(
        "traceability-access",
        "Access to traceability",
        access.traceability,
        this.#configuration.requireTraceabilityAccess,
      ),
      this.#booleanDeclarationCheck(
        "decision-visibility",
        "Visibility over decisions",
        visibility.decisions,
        this.#configuration.requireDecisionVisibility,
      ),
      this.#booleanDeclarationCheck(
        "action-visibility",
        "Visibility over actions",
        visibility.actions,
        this.#configuration.requireActionVisibility,
      ),
      this.#booleanDeclarationCheck(
        "outcome-visibility",
        "Visibility over outcomes",
        visibility.outcomes,
        this.#configuration.requireOutcomeVisibility,
      ),
      this.#booleanDeclarationCheck(
        "impact-visibility",
        "Visibility over impacts",
        visibility.impacts,
        this.#configuration.requireImpactVisibility,
      ),
      this.#booleanDeclarationCheck(
        "risk-visibility",
        "Visibility over risks",
        visibility.risks,
        this.#configuration.requireRiskVisibility,
      ),
      this.#booleanDeclarationCheck(
        "control-visibility",
        "Visibility over controls",
        visibility.controls,
        this.#configuration.requireControlVisibility,
      ),
      this.#presenceCheck(
        "intervention-points",
        "Declared human intervention points",
        intervention.points,
        this.#configuration.requireInterventionPoints,
      ),
      this.#presenceCheck(
        "intervention-conditions",
        "Human intervention conditions",
        intervention.conditions,
        this.#configuration.requireInterventionConditions,
      ),
      this.#presenceCheck(
        "intervention-criteria",
        "Human intervention criteria",
        intervention.criteria,
        this.#configuration.requireInterventionCriteria,
      ),
      this.#enumArrayCheck(
        "intervention-levels",
        "Human intervention levels",
        intervention.levels,
        this.#configuration.recognizedInterventionLevels,
        this.#configuration.requireInterventionLevels,
      ),
      this.#presenceCheck(
        "intervention-modes",
        "Human intervention modes",
        intervention.modes,
        this.#configuration.requireInterventionModes,
      ),
      this.#presenceCheck(
        "override-definition",
        "Declared human override",
        override.definition ?? override.enabled,
        this.#configuration.requireOverrideDefinition,
      ),
      this.#presenceCheck(
        "override-criteria",
        "Human override criteria",
        override.criteria,
        this.#configuration.requireOverrideCriteria,
      ),
      this.#presenceCheck(
        "override-limitations",
        "Human override limitations",
        override.limitations,
        this.#configuration.requireOverrideLimitations,
      ),
      this.#presenceCheck(
        "required-approvals",
        "Required human approvals",
        override.requiredApprovals ?? oversight.requiredApprovals,
        this.#configuration.requireRequiredApprovals,
      ),
      this.#presenceCheck(
        "human-review",
        "Human review",
        humanControl.review,
        this.#configuration.requireHumanReview,
      ),
      this.#presenceCheck(
        "human-validation",
        "Human validation",
        humanControl.validation,
        this.#configuration.requireHumanValidation,
      ),
      this.#presenceCheck(
        "human-challenge",
        "Human challenge",
        humanControl.challenge,
        this.#configuration.requireHumanChallenge,
      ),
      this.#presenceCheck(
        "human-appeal",
        "Human appeal",
        humanControl.appeal,
        this.#configuration.requireHumanAppeal,
      ),
      this.#presenceCheck(
        "escalations",
        "Declared human oversight escalations",
        escalation.paths ?? escalation.definitions,
        this.#configuration.requireEscalations,
      ),
      this.#presenceCheck(
        "escalation-criteria",
        "Human oversight escalation criteria",
        escalation.criteria,
        this.#configuration.requireEscalationCriteria,
      ),
      this.#presenceCheck(
        "stop-definition",
        "Declared stop control",
        lifecycleControl.stop,
        this.#configuration.requireStopDefinition,
      ),
      this.#presenceCheck(
        "suspension-definition",
        "Declared suspension control",
        lifecycleControl.suspension,
        this.#configuration.requireSuspensionDefinition,
      ),
      this.#presenceCheck(
        "restoration-definition",
        "Declared restoration control",
        lifecycleControl.restoration,
        this.#configuration.requireRestorationDefinition,
      ),
      this.#presenceCheck(
        "oversight-continuity",
        "Continuity of human oversight",
        continuity,
        this.#configuration.requireOversightContinuity,
      ),
      this.#presenceCheck(
        "temporal-coverage",
        "Temporal oversight coverage",
        coverage.temporal,
        this.#configuration.requireTemporalCoverage,
      ),
      this.#presenceCheck(
        "organizational-coverage",
        "Organizational oversight coverage",
        coverage.organizational,
        this.#configuration.requireOrganizationalCoverage,
      ),
      this.#presenceCheck(
        "operational-coverage",
        "Operational oversight coverage",
        coverage.operational,
        this.#configuration.requireOperationalCoverage,
      ),
      this.#presenceCheck(
        "conflicts",
        "Human oversight conflicts",
        exceptionManagement.conflicts,
        this.#configuration.requireConflictManagement,
      ),
      this.#presenceCheck(
        "exceptions",
        "Human oversight exceptions",
        exceptionManagement.exceptions,
        this.#configuration.requireExceptionManagement,
      ),
      this.#presenceCheck(
        "waivers",
        "Human oversight waivers",
        exceptionManagement.waivers,
        this.#configuration.requireWaiverManagement,
      ),
      this.#presenceCheck(
        "deadlines",
        "Human oversight deadlines",
        validity.deadlines,
        this.#configuration.requireDeadlines,
      ),
      this.#presenceCheck(
        "validity",
        "Human oversight validity",
        validity.period ?? validity,
        this.#configuration.requireValidity,
      ),
      this.#presenceCheck(
        "versioning",
        "Human oversight versioning",
        oversight.versioning ?? metadata.version,
        this.#configuration.requireVersioning,
      ),
      this.#enumCheck(
        "oversight-status",
        "Human oversight status",
        status,
        this.#configuration.recognizedStatuses,
        this.#configuration.requireOversightStatus,
      ),
      this.#presenceCheck(
        "declared-actions",
        "Declared human oversight actions",
        oversight.actions,
        this.#configuration.requireDeclaredActions,
      ),
      ...this.#buildAlignmentChecks(alignment),
    ];

    const orderedChecks =
      AIEnterprisePipelineLifecycleHumanOversightStage.#sortById(checks);

    const gaps =
      AIEnterprisePipelineLifecycleHumanOversightStage.#deriveGaps(
        orderedChecks,
      );

    const declaredRisks =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.risks,
      );

    const derivedRisks =
      AIEnterprisePipelineLifecycleHumanOversightStage.#deriveRisks(gaps);

    const risks =
      AIEnterprisePipelineLifecycleHumanOversightStage.#mergeEntities(
        declaredRisks,
        derivedRisks,
      );

    const declaredActions =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        oversight.actions,
      );

    const derivedActions =
      AIEnterprisePipelineLifecycleHumanOversightStage.#deriveActions(gaps);

    const actions =
      AIEnterprisePipelineLifecycleHumanOversightStage.#mergeEntities(
        declaredActions,
        derivedActions,
      );

    const declaredEscalations =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeEntityArray(
        escalation.paths ?? escalation.definitions,
      );

    const derivedEscalations =
      AIEnterprisePipelineLifecycleHumanOversightStage.#deriveEscalations(
        gaps,
      );

    const escalations =
      AIEnterprisePipelineLifecycleHumanOversightStage.#mergeEntities(
        declaredEscalations,
        derivedEscalations,
      );

    const summary =
      AIEnterprisePipelineLifecycleHumanOversightStage.#buildSummary(
        orderedChecks,
        gaps,
        risks,
      );

    const assessmentStatus =
      AIEnterprisePipelineLifecycleHumanOversightStage.#deriveAssessmentStatus(
        summary,
        this.#configuration.strictMode,
      );

    return AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
      stage: this.describe(),
      assessment: {
        status: assessmentStatus,
        declarativeOnly: true,
        runtimeInterventionPerformed: false,
        runtimeOverridePerformed: false,
        runtimeStopPerformed: false,
        runtimeSuspensionPerformed: false,
        runtimeRestorationPerformed: false,
        runtimeEscalationPerformed: false,
        supervisorAssignmentPerformed: false,
        roleMutationPerformed: false,
        authorityMutationPerformed: false,
        registryMutationPerformed: false,
        externalAccessPerformed: false,
        kernelAccessPerformed: false,
      },
      humanOversight: {
        metadata,
        scope:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(
            oversight.scope,
          ),
        classification,
        posture,
        status,
        policies,
        standards,
        requirements,
        supervisionModel:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(
            oversight.supervisionModel,
          ),
        roles,
        responsibilities,
        authorities,
        mandates,
        competencies,
        qualifications,
        supervisorIndependence:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeOptionalBoolean(
            oversight.supervisorIndependence,
          ),
        separationOfResponsibilities:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeOptionalBoolean(
            oversight.separationOfResponsibilities,
          ),
        supervisorAvailability:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(
            oversight.supervisorAvailability,
          ),
        operationalCapacity:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(
            oversight.operationalCapacity,
          ),
        access,
        visibility,
        intervention,
        override,
        humanControl,
        escalation,
        lifecycleControl,
        continuity,
        coverage,
        exceptionManagement,
        validity,
        versioning:
          AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(
            oversight.versioning ?? metadata.version,
          ),
        alignment,
      },
      checks: orderedChecks,
      gaps,
      risks,
      actions,
      escalations,
      summary,
    });
  }

  #buildAlignmentChecks(alignment) {
    if (!this.#configuration.requireAlignment) {
      return [];
    }

    return this.#configuration.requiredAlignmentDomains.map((domain) => {
      const value = alignment[domain];

      return this.#presenceCheck(
        `alignment-${domain}`,
        `Alignment with ${domain}`,
        value,
        true,
      );
    });
  }

  #presenceCheck(id, label, value, required) {
    const present =
      AIEnterprisePipelineLifecycleHumanOversightStage.#hasMeaningfulValue(
        value,
      );

    return AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
      id,
      label,
      required: Boolean(required),
      status: present ? "satisfied" : required ? "gap" : "not-declared",
      declared: present,
      valid: present || !required,
      value:
        AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(value),
      reason: present
        ? "The required declaration is present."
        : required
          ? "The required declaration is absent or empty."
          : "The optional declaration is absent.",
    });
  }

  #booleanDeclarationCheck(id, label, value, required) {
    const normalized =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeOptionalBoolean(
        value,
      );

    const declared = normalized !== null;

    return AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
      id,
      label,
      required: Boolean(required),
      status: declared ? "satisfied" : required ? "gap" : "not-declared",
      declared,
      valid: declared || !required,
      value: normalized,
      reason: declared
        ? "The boolean declaration is explicitly defined."
        : required
          ? "The required boolean declaration is undefined."
          : "The optional boolean declaration is undefined.",
    });
  }

  #enumCheck(id, label, value, recognizedValues, required) {
    const normalized =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeToken(
        value,
        "undefined",
      );

    const declared = normalized !== "undefined";
    const recognized = recognizedValues.includes(normalized);
    const valid = recognized && (declared || !required);

    let status = "satisfied";
    let reason = "The declared value is recognized.";

    if (!declared && required) {
      status = "gap";
      reason = "The required declaration is undefined.";
    } else if (!recognized) {
      status = "gap";
      reason = "The declared value is not recognized.";
    } else if (!declared) {
      status = "not-declared";
      reason = "The optional declaration is undefined.";
    }

    return AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
      id,
      label,
      required: Boolean(required),
      status,
      declared,
      recognized,
      valid,
      value: normalized,
      recognizedValues,
      reason,
    });
  }

  #enumArrayCheck(id, label, value, recognizedValues, required) {
    const normalized =
      AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeStringArray(
        value,
      );

    const declared = normalized.length > 0;
    const unrecognizedValues = normalized.filter(
      (item) => !recognizedValues.includes(item),
    );

    const recognized = unrecognizedValues.length === 0;
    const valid = recognized && (declared || !required);

    let status = "satisfied";
    let reason = "All declared values are recognized.";

    if (!declared && required) {
      status = "gap";
      reason = "The required declaration is absent or empty.";
    } else if (!recognized) {
      status = "gap";
      reason = "One or more declared values are not recognized.";
    } else if (!declared) {
      status = "not-declared";
      reason = "The optional declaration is absent.";
    }

    return AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
      id,
      label,
      required: Boolean(required),
      status,
      declared,
      recognized,
      valid,
      value: normalized,
      recognizedValues,
      unrecognizedValues,
      reason,
    });
  }

  static #buildSummary(checks, gaps, risks) {
    const satisfied = checks.filter(
      (check) => check.status === "satisfied",
    ).length;

    const notDeclared = checks.filter(
      (check) => check.status === "not-declared",
    ).length;

    const total = checks.length;
    const required = checks.filter((check) => check.required).length;
    const requiredSatisfied = checks.filter(
      (check) => check.required && check.status === "satisfied",
    ).length;

    const completionRatio =
      total === 0
        ? 1
        : Number((satisfied / total).toFixed(6));

    const requiredCompletionRatio =
      required === 0
        ? 1
        : Number((requiredSatisfied / required).toFixed(6));

    return AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze({
      totalChecks: total,
      satisfiedChecks: satisfied,
      gapChecks: gaps.length,
      notDeclaredChecks: notDeclared,
      requiredChecks: required,
      requiredSatisfiedChecks: requiredSatisfied,
      completionRatio,
      requiredCompletionRatio,
      declaredRiskCount: risks.length,
      complete: gaps.length === 0,
    });
  }

  static #deriveAssessmentStatus(summary, strictMode) {
    if (summary.gapChecks === 0) {
      return "aligned";
    }

    if (!strictMode && summary.requiredCompletionRatio >= 0.8) {
      return "partially-aligned";
    }

    return "not-aligned";
  }

  static #deriveGaps(checks) {
    return checks
      .filter((check) => check.status === "gap")
      .map((check) => ({
        id: `human-oversight-gap:${check.id}`,
        sourceCheckId: check.id,
        category: "human-oversight",
        severity: check.required ? "high" : "medium",
        status: "declared",
        title: `${check.label} gap`,
        description: check.reason,
        runtimeActionRequired: false,
      }));
  }

  static #deriveRisks(gaps) {
    return gaps.map((gap) => ({
      id: `human-oversight-risk:${gap.sourceCheckId}`,
      sourceGapId: gap.id,
      category: "human-oversight",
      severity: gap.severity,
      status: "identified",
      title: `Risk associated with ${gap.sourceCheckId}`,
      description:
        "The absence or invalidity of the declared human oversight control may reduce effective human supervision.",
      runtimeActionRequired: false,
    }));
  }

  static #deriveActions(gaps) {
    return gaps.map((gap) => ({
      id: `human-oversight-action:${gap.sourceCheckId}`,
      sourceGapId: gap.id,
      category: "human-oversight",
      priority: gap.severity === "high" ? "high" : "medium",
      status: "recommended",
      actionType: "declarative-correction",
      description:
        "Review and complete the relevant human oversight declaration through the authorized governance process.",
      runtimeExecutionAllowed: false,
    }));
  }

  static #deriveEscalations(gaps) {
    return gaps
      .filter((gap) => gap.severity === "high")
      .map((gap) => ({
        id: `human-oversight-escalation:${gap.sourceCheckId}`,
        sourceGapId: gap.id,
        category: "human-oversight",
        severity: gap.severity,
        status: "recommended",
        destination: "authorized-human-oversight-governance",
        description:
          "Submit the declared gap for human review through the applicable authorized escalation process.",
        runtimeEscalationAllowed: false,
      }));
  }

  static #mergeEntities(primary, secondary) {
    const entities = [...primary, ...secondary];
    const indexed = new Map();

    for (const entity of entities) {
      const normalized =
        AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
          entity,
        );

      const key =
        AIEnterprisePipelineLifecycleHumanOversightStage.#entityKey(
          normalized,
        );

      if (!indexed.has(key)) {
        indexed.set(key, normalized);
      }
    }

    return [...indexed.values()].sort((left, right) =>
      AIEnterprisePipelineLifecycleHumanOversightStage.#entityKey(
        left,
      ).localeCompare(
        AIEnterprisePipelineLifecycleHumanOversightStage.#entityKey(right),
      ),
    );
  }

  static #entityKey(entity) {
    const candidate =
      entity.id ??
      entity.code ??
      entity.name ??
      entity.title ??
      AIEnterprisePipelineLifecycleHumanOversightStage.#stableSerialize(
        entity,
      );

    return String(candidate).trim().toLowerCase();
  }

  static #normalizeEntityArray(value) {
    const source = Array.isArray(value)
      ? value
      : AIEnterprisePipelineLifecycleHumanOversightStage.#hasMeaningfulValue(
            value,
          )
        ? [value]
        : [];

    const normalized = source
      .map((item) => {
        if (
          item !== null &&
          typeof item === "object" &&
          !Array.isArray(item)
        ) {
          return AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
            item,
          );
        }

        return {
          value:
            AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(
              item,
            ),
        };
      })
      .filter((item) =>
        AIEnterprisePipelineLifecycleHumanOversightStage.#hasMeaningfulValue(
          item,
        ),
      );

    return AIEnterprisePipelineLifecycleHumanOversightStage.#mergeEntities(
      normalized,
      [],
    );
  }

  static #normalizeRecord(value) {
    if (
      value === null ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      return {};
    }

    const normalized = {};

    for (const key of Object.keys(value).sort((left, right) =>
      left.localeCompare(right),
    )) {
      normalized[key] =
        AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(
          value[key],
        );
    }

    return normalized;
  }

  static #normalizeValue(value) {
    if (value === undefined || value === null) {
      return null;
    }

    if (Array.isArray(value)) {
      return value.map((item) =>
        AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeValue(item),
      );
    }

    if (typeof value === "object") {
      return AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeRecord(
        value,
      );
    }

    if (typeof value === "string") {
      return value.trim();
    }

    if (
      typeof value === "boolean" ||
      typeof value === "number"
    ) {
      return value;
    }

    return String(value);
  }

  static #normalizeToken(value, fallback) {
    if (typeof value !== "string" || value.trim() === "") {
      return fallback;
    }

    return value.trim().toLowerCase().replace(/[\s_]+/g, "-");
  }

  static #normalizeStringArray(value) {
    const source = Array.isArray(value)
      ? value
      : AIEnterprisePipelineLifecycleHumanOversightStage.#hasMeaningfulValue(
            value,
          )
        ? [value]
        : [];

    return [
      ...new Set(
        source
          .map((item) =>
            AIEnterprisePipelineLifecycleHumanOversightStage.#normalizeToken(
              item,
              "",
            ),
          )
          .filter(Boolean),
      ),
    ].sort((left, right) => left.localeCompare(right));
  }

  static #normalizeOptionalBoolean(value) {
    if (typeof value === "boolean") {
      return value;
    }

    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();

      if (["true", "yes", "enabled", "declared"].includes(normalized)) {
        return true;
      }

      if (["false", "no", "disabled", "not-declared"].includes(normalized)) {
        return false;
      }
    }

    return null;
  }

  static #hasMeaningfulValue(value) {
    if (value === undefined || value === null) {
      return false;
    }

    if (typeof value === "string") {
      return value.trim().length > 0;
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (typeof value === "object") {
      return Object.keys(value).length > 0;
    }

    return true;
  }

  static #sortById(items) {
    return [...items].sort((left, right) =>
      String(left.id).localeCompare(String(right.id)),
    );
  }

  static #stableSerialize(value) {
    if (value === null || typeof value !== "object") {
      return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
      return `[${value
        .map((item) =>
          AIEnterprisePipelineLifecycleHumanOversightStage.#stableSerialize(
            item,
          ),
        )
        .join(",")}]`;
    }

    return `{${Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .map(
        (key) =>
          `${JSON.stringify(
            key,
          )}:${AIEnterprisePipelineLifecycleHumanOversightStage.#stableSerialize(
            value[key],
          )}`,
      )
      .join(",")}}`;
  }

  static #deepFreeze(value, visited = new WeakSet()) {
    if (
      value === null ||
      typeof value !== "object" ||
      visited.has(value)
    ) {
      return value;
    }

    visited.add(value);

    for (const key of Reflect.ownKeys(value)) {
      AIEnterprisePipelineLifecycleHumanOversightStage.#deepFreeze(
        value[key],
        visited,
      );
    }

    return Object.freeze(value);
  }
}