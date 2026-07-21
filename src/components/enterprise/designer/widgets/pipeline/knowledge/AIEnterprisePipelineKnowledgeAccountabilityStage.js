/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Accountability Stage
 *
 * Domain:
 * src/components/enterprise/designer/widgets/pipeline/knowledge/
 *
 * Architectural properties:
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 * - runtime-independent
 *
 * The stage evaluates only declarative accountability properties associated
 * with Enterprise Knowledge definitions.
 */

export class AIEnterprisePipelineKnowledgeAccountabilityStage {
  static #STAGE_NAME =
    "AIEnterprisePipelineKnowledgeAccountabilityStage";

  static #STAGE_TYPE =
    "enterprise-knowledge-accountability";

  static #DOMAIN =
    "knowledge";

  static #REPORT_TYPE =
    "EnterpriseKnowledgeAccountabilityReport";

  static #REPORT_VERSION =
    "1.0.0";

  static #ACCOUNTABILITY_REQUIREMENTS = Object.freeze([
    Object.freeze({
      id: "accountability-requirements-identification",
      category: "requirements",
      description:
        "Identification of declarative Knowledge accountability requirements.",
      aliases: Object.freeze([
        "accountabilityRequirements",
        "knowledgeAccountabilityRequirements",
        "accountabilityRequirementIdentification",
        "accountabilityRequirementsIdentification",
      ]),
    }),
    Object.freeze({
      id: "accountability-classification",
      category: "classification",
      description:
        "Declarative classification of Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityClassification",
        "knowledgeAccountabilityClassification",
      ]),
    }),
    Object.freeze({
      id: "accountability-categories",
      category: "classification",
      description:
        "Declarative categories applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityCategories",
        "knowledgeAccountabilityCategories",
      ]),
    }),
    Object.freeze({
      id: "accountability-types",
      category: "classification",
      description:
        "Declarative types applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityTypes",
        "accountabilityTypologies",
        "knowledgeAccountabilityTypes",
      ]),
    }),
    Object.freeze({
      id: "accountability-scopes",
      category: "scope",
      description:
        "Declarative scopes applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityScope",
        "accountabilityScopes",
        "knowledgeAccountabilityScope",
      ]),
    }),
    Object.freeze({
      id: "accountability-ownership",
      category: "ownership",
      description:
        "Declarative ownership of Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityOwnership",
        "knowledgeAccountabilityOwnership",
        "accountabilityOwner",
        "accountabilityOwners",
      ]),
    }),
    Object.freeze({
      id: "accountability-responsibilities",
      category: "responsibility",
      description:
        "Declarative responsibilities for Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityResponsibilities",
        "knowledgeAccountabilityResponsibilities",
        "responsibilities",
      ]),
    }),
    Object.freeze({
      id: "accountable-parties",
      category: "responsibility",
      description:
        "Declarative identification of accountable Knowledge parties.",
      aliases: Object.freeze([
        "accountableParty",
        "accountableParties",
        "knowledgeAccountableParties",
      ]),
    }),
    Object.freeze({
      id: "responsible-parties",
      category: "responsibility",
      description:
        "Declarative identification of responsible Knowledge parties.",
      aliases: Object.freeze([
        "responsibleParty",
        "responsibleParties",
        "knowledgeResponsibleParties",
      ]),
    }),
    Object.freeze({
      id: "consulted-parties",
      category: "responsibility",
      description:
        "Declarative identification of consulted Knowledge parties.",
      aliases: Object.freeze([
        "consultedParty",
        "consultedParties",
        "knowledgeConsultedParties",
      ]),
    }),
    Object.freeze({
      id: "informed-parties",
      category: "responsibility",
      description:
        "Declarative identification of informed Knowledge parties.",
      aliases: Object.freeze([
        "informedParty",
        "informedParties",
        "knowledgeInformedParties",
      ]),
    }),
    Object.freeze({
      id: "accountability-authority",
      category: "authority",
      description:
        "Declarative authority governing Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityAuthority",
        "knowledgeAccountabilityAuthority",
        "accountabilityAuthorities",
      ]),
    }),
    Object.freeze({
      id: "decision-rights",
      category: "authority",
      description:
        "Declarative decision rights associated with Knowledge definitions.",
      aliases: Object.freeze([
        "decisionRights",
        "knowledgeDecisionRights",
        "accountabilityDecisionRights",
      ]),
    }),
    Object.freeze({
      id: "approval-authority",
      category: "authority",
      description:
        "Declarative approval authority for Knowledge definitions.",
      aliases: Object.freeze([
        "approvalAuthority",
        "approvalAuthorities",
        "knowledgeApprovalAuthority",
      ]),
    }),
    Object.freeze({
      id: "delegated-authority",
      category: "authority",
      description:
        "Declarative delegated authority for Knowledge accountability.",
      aliases: Object.freeze([
        "delegatedAuthority",
        "delegatedAuthorities",
        "knowledgeDelegatedAuthority",
      ]),
    }),
    Object.freeze({
      id: "accountability-policies",
      category: "policy",
      description:
        "Declarative policies applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityPolicy",
        "accountabilityPolicies",
        "knowledgeAccountabilityPolicy",
      ]),
    }),
    Object.freeze({
      id: "accountability-standards",
      category: "standard",
      description:
        "Declarative standards applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityStandard",
        "accountabilityStandards",
        "knowledgeAccountabilityStandards",
      ]),
    }),
    Object.freeze({
      id: "accountability-frameworks",
      category: "framework",
      description:
        "Declarative frameworks applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityFramework",
        "accountabilityFrameworks",
        "knowledgeAccountabilityFrameworks",
      ]),
    }),
    Object.freeze({
      id: "accountability-controls",
      category: "control",
      description:
        "Declarative controls applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityControl",
        "accountabilityControls",
        "knowledgeAccountabilityControls",
      ]),
    }),
    Object.freeze({
      id: "accountability-principles",
      category: "principle",
      description:
        "Declarative principles applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityPrinciple",
        "accountabilityPrinciples",
        "knowledgeAccountabilityPrinciples",
      ]),
    }),
    Object.freeze({
      id: "accountability-objectives",
      category: "objective",
      description:
        "Declarative objectives applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityObjective",
        "accountabilityObjectives",
        "knowledgeAccountabilityObjectives",
      ]),
    }),
    Object.freeze({
      id: "accountability-criteria",
      category: "criterion",
      description:
        "Declarative criteria applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityCriterion",
        "accountabilityCriteria",
        "knowledgeAccountabilityCriteria",
      ]),
    }),
    Object.freeze({
      id: "accountability-constraints",
      category: "constraint",
      description:
        "Declarative constraints applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityConstraint",
        "accountabilityConstraints",
        "knowledgeAccountabilityConstraints",
      ]),
    }),
    Object.freeze({
      id: "knowledge-definition-ownership",
      category: "ownership",
      description:
        "Declarative ownership of Enterprise Knowledge definitions.",
      aliases: Object.freeze([
        "knowledgeDefinitionOwner",
        "knowledgeDefinitionOwners",
        "knowledgeDefinitionOwnership",
        "definitionOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-source-ownership",
      category: "ownership",
      description:
        "Declarative ownership of Knowledge sources.",
      aliases: Object.freeze([
        "knowledgeSourceOwner",
        "knowledgeSourceOwners",
        "knowledgeSourceOwnership",
        "sourceOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-provenance-ownership",
      category: "ownership",
      description:
        "Declarative ownership of Knowledge provenance.",
      aliases: Object.freeze([
        "knowledgeProvenanceOwner",
        "knowledgeProvenanceOwnership",
        "provenanceOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-lineage-ownership",
      category: "ownership",
      description:
        "Declarative ownership of Knowledge lineage.",
      aliases: Object.freeze([
        "knowledgeLineageOwner",
        "knowledgeLineageOwnership",
        "lineageOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-transformation-ownership",
      category: "ownership",
      description:
        "Declarative ownership of Knowledge transformations.",
      aliases: Object.freeze([
        "knowledgeTransformationOwner",
        "knowledgeTransformationOwnership",
        "transformationOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-quality-accountability",
      category: "quality",
      description:
        "Declarative accountability for Knowledge quality.",
      aliases: Object.freeze([
        "knowledgeQualityAccountability",
        "qualityAccountability",
        "knowledgeQualityOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-validity-accountability",
      category: "validity",
      description:
        "Declarative accountability for Knowledge validity.",
      aliases: Object.freeze([
        "knowledgeValidityAccountability",
        "validityAccountability",
        "knowledgeValidityOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-accuracy-accountability",
      category: "quality",
      description:
        "Declarative accountability for Knowledge accuracy.",
      aliases: Object.freeze([
        "knowledgeAccuracyAccountability",
        "accuracyAccountability",
        "knowledgeAccuracyOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-completeness-accountability",
      category: "quality",
      description:
        "Declarative accountability for Knowledge completeness.",
      aliases: Object.freeze([
        "knowledgeCompletenessAccountability",
        "completenessAccountability",
        "knowledgeCompletenessOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-consistency-accountability",
      category: "quality",
      description:
        "Declarative accountability for Knowledge consistency.",
      aliases: Object.freeze([
        "knowledgeConsistencyAccountability",
        "consistencyAccountability",
        "knowledgeConsistencyOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-integrity-accountability",
      category: "integrity",
      description:
        "Declarative accountability for Knowledge integrity.",
      aliases: Object.freeze([
        "knowledgeIntegrityAccountability",
        "integrityAccountability",
        "knowledgeIntegrityOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-relevance-accountability",
      category: "quality",
      description:
        "Declarative accountability for Knowledge relevance.",
      aliases: Object.freeze([
        "knowledgeRelevanceAccountability",
        "relevanceAccountability",
        "knowledgeRelevanceOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-applicability-accountability",
      category: "applicability",
      description:
        "Declarative accountability for Knowledge applicability.",
      aliases: Object.freeze([
        "knowledgeApplicabilityAccountability",
        "applicabilityAccountability",
        "knowledgeApplicabilityOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-maintenance-accountability",
      category: "maintenance",
      description:
        "Declarative accountability for Knowledge maintenance.",
      aliases: Object.freeze([
        "knowledgeMaintenanceAccountability",
        "maintenanceAccountability",
        "knowledgeMaintainer",
        "knowledgeMaintainers",
      ]),
    }),
    Object.freeze({
      id: "knowledge-review-accountability",
      category: "review",
      description:
        "Declarative accountability for Knowledge reviews.",
      aliases: Object.freeze([
        "knowledgeReviewAccountability",
        "reviewAccountability",
        "knowledgeReviewer",
        "knowledgeReviewers",
      ]),
    }),
    Object.freeze({
      id: "knowledge-approval-accountability",
      category: "approval",
      description:
        "Declarative accountability for Knowledge approvals.",
      aliases: Object.freeze([
        "knowledgeApprovalAccountability",
        "approvalAccountability",
        "knowledgeApprover",
        "knowledgeApprovers",
      ]),
    }),
    Object.freeze({
      id: "knowledge-publication-accountability",
      category: "publication",
      description:
        "Declarative accountability for Knowledge publication.",
      aliases: Object.freeze([
        "knowledgePublicationAccountability",
        "publicationAccountability",
        "knowledgePublisher",
        "knowledgePublishers",
      ]),
    }),
    Object.freeze({
      id: "knowledge-disclosure-accountability",
      category: "disclosure",
      description:
        "Declarative accountability for Knowledge disclosure.",
      aliases: Object.freeze([
        "knowledgeDisclosureAccountability",
        "disclosureAccountability",
        "knowledgeDisclosureOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-access-accountability",
      category: "access",
      description:
        "Declarative accountability for Knowledge access decisions.",
      aliases: Object.freeze([
        "knowledgeAccessAccountability",
        "accessAccountability",
        "knowledgeAccessOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-retention-accountability",
      category: "retention",
      description:
        "Declarative accountability for Knowledge retention.",
      aliases: Object.freeze([
        "knowledgeRetentionAccountability",
        "retentionAccountability",
        "knowledgeRetentionOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-archival-accountability",
      category: "retention",
      description:
        "Declarative accountability for Knowledge archival.",
      aliases: Object.freeze([
        "knowledgeArchivalAccountability",
        "archivalAccountability",
        "knowledgeArchiveOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-disposal-accountability",
      category: "disposal",
      description:
        "Declarative accountability for Knowledge disposal.",
      aliases: Object.freeze([
        "knowledgeDisposalAccountability",
        "disposalAccountability",
        "knowledgeDisposalOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-change-accountability",
      category: "change",
      description:
        "Declarative accountability for Knowledge changes.",
      aliases: Object.freeze([
        "knowledgeChangeAccountability",
        "changeAccountability",
        "knowledgeChangeOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-version-accountability",
      category: "versioning",
      description:
        "Declarative accountability for Knowledge versioning.",
      aliases: Object.freeze([
        "knowledgeVersionAccountability",
        "versionAccountability",
        "knowledgeVersionOwner",
      ]),
    }),
    Object.freeze({
      id: "knowledge-exception-accountability",
      category: "exception",
      description:
        "Declarative accountability for authorized Knowledge exceptions.",
      aliases: Object.freeze([
        "knowledgeExceptionAccountability",
        "exceptionAccountability",
        "exceptionOwner",
        "exceptionOwners",
      ]),
    }),
    Object.freeze({
      id: "knowledge-exemption-accountability",
      category: "exception",
      description:
        "Declarative accountability for authorized Knowledge exemptions.",
      aliases: Object.freeze([
        "knowledgeExemptionAccountability",
        "exemptionAccountability",
        "exemptionOwner",
        "exemptionOwners",
      ]),
    }),
    Object.freeze({
      id: "knowledge-derogation-accountability",
      category: "exception",
      description:
        "Declarative accountability for authorized Knowledge derogations.",
      aliases: Object.freeze([
        "knowledgeDerogationAccountability",
        "derogationAccountability",
        "derogationOwner",
        "derogationOwners",
      ]),
    }),
    Object.freeze({
      id: "decision-accountability",
      category: "decision",
      description:
        "Declarative accountability for decisions concerning Knowledge.",
      aliases: Object.freeze([
        "decisionAccountability",
        "knowledgeDecisionAccountability",
        "accountabilityForDecisions",
      ]),
    }),
    Object.freeze({
      id: "selection-accountability",
      category: "decision",
      description:
        "Declarative accountability for Knowledge selections.",
      aliases: Object.freeze([
        "selectionAccountability",
        "knowledgeSelectionAccountability",
      ]),
    }),
    Object.freeze({
      id: "exclusion-accountability",
      category: "decision",
      description:
        "Declarative accountability for Knowledge exclusions.",
      aliases: Object.freeze([
        "exclusionAccountability",
        "knowledgeExclusionAccountability",
      ]),
    }),
    Object.freeze({
      id: "prioritization-accountability",
      category: "decision",
      description:
        "Declarative accountability for Knowledge prioritizations.",
      aliases: Object.freeze([
        "prioritizationAccountability",
        "knowledgePrioritizationAccountability",
      ]),
    }),
    Object.freeze({
      id: "classification-accountability",
      category: "decision",
      description:
        "Declarative accountability for Knowledge classifications.",
      aliases: Object.freeze([
        "classificationAccountability",
        "knowledgeClassificationAccountability",
      ]),
    }),
    Object.freeze({
      id: "decision-rationale-ownership",
      category: "decision",
      description:
        "Declarative ownership of rationales supporting Knowledge decisions.",
      aliases: Object.freeze([
        "decisionRationaleOwnership",
        "knowledgeDecisionRationaleOwnership",
        "rationaleOwner",
        "rationaleOwners",
      ]),
    }),
    Object.freeze({
      id: "escalation-accountability",
      category: "escalation",
      description:
        "Declarative accountability for Knowledge escalations.",
      aliases: Object.freeze([
        "escalationAccountability",
        "knowledgeEscalationAccountability",
        "escalationOwner",
        "escalationOwners",
      ]),
    }),
    Object.freeze({
      id: "remediation-accountability",
      category: "remediation",
      description:
        "Declarative accountability for Knowledge remediation.",
      aliases: Object.freeze([
        "remediationAccountability",
        "knowledgeRemediationAccountability",
        "remediationOwner",
        "remediationOwners",
      ]),
    }),
    Object.freeze({
      id: "corrective-action-accountability",
      category: "remediation",
      description:
        "Declarative accountability for corrective Knowledge actions.",
      aliases: Object.freeze([
        "correctiveActionAccountability",
        "knowledgeCorrectiveActionAccountability",
        "correctiveActionOwner",
      ]),
    }),
    Object.freeze({
      id: "accountability-traceability",
      category: "assurance",
      description:
        "Declarative traceability of Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityTraceability",
        "knowledgeAccountabilityTraceability",
      ]),
    }),
    Object.freeze({
      id: "accountability-verifiability",
      category: "assurance",
      description:
        "Declarative verifiability of Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityVerifiability",
        "knowledgeAccountabilityVerifiability",
      ]),
    }),
    Object.freeze({
      id: "accountability-reviewability",
      category: "assurance",
      description:
        "Declarative reviewability of Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityReviewability",
        "knowledgeAccountabilityReviewability",
      ]),
    }),
    Object.freeze({
      id: "accountability-auditability",
      category: "assurance",
      description:
        "Declarative auditability of Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityAuditability",
        "knowledgeAccountabilityAuditability",
      ]),
    }),
    Object.freeze({
      id: "accountability-evidence",
      category: "evidence",
      description:
        "Declarative evidence supporting Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityEvidence",
        "knowledgeAccountabilityEvidence",
        "evidenceOfAccountability",
      ]),
    }),
    Object.freeze({
      id: "accountability-records",
      category: "evidence",
      description:
        "Declarative records supporting Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityRecords",
        "knowledgeAccountabilityRecords",
      ]),
    }),
    Object.freeze({
      id: "accountability-attestations",
      category: "evidence",
      description:
        "Declarative attestations supporting Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityAttestation",
        "accountabilityAttestations",
        "knowledgeAccountabilityAttestations",
      ]),
    }),
    Object.freeze({
      id: "accountability-acknowledgements",
      category: "evidence",
      description:
        "Declarative acknowledgements of Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityAcknowledgement",
        "accountabilityAcknowledgements",
        "knowledgeAccountabilityAcknowledgements",
      ]),
    }),
    Object.freeze({
      id: "accountability-by-design",
      category: "design",
      description:
        "Declarative application of accountability by design.",
      aliases: Object.freeze([
        "accountabilityByDesign",
        "knowledgeAccountabilityByDesign",
      ]),
    }),
    Object.freeze({
      id: "accountability-by-default",
      category: "design",
      description:
        "Declarative application of accountability by default.",
      aliases: Object.freeze([
        "accountabilityByDefault",
        "knowledgeAccountabilityByDefault",
      ]),
    }),
    Object.freeze({
      id: "metadata-accountability-protection",
      category: "protection",
      description:
        "Declarative protection of accountability metadata.",
      aliases: Object.freeze([
        "metadataAccountabilityProtection",
        "accountabilityMetadataProtection",
        "protectAccountabilityMetadata",
      ]),
    }),
    Object.freeze({
      id: "configuration-accountability-protection",
      category: "protection",
      description:
        "Declarative protection of accountability configuration.",
      aliases: Object.freeze([
        "configurationAccountabilityProtection",
        "accountabilityConfigurationProtection",
        "protectAccountabilityConfiguration",
      ]),
    }),
    Object.freeze({
      id: "policy-accountability-protection",
      category: "protection",
      description:
        "Declarative protection of accountability policies.",
      aliases: Object.freeze([
        "policyAccountabilityProtection",
        "accountabilityPolicyProtection",
        "protectAccountabilityPolicies",
      ]),
    }),
    Object.freeze({
      id: "preventive-accountability-controls",
      category: "control",
      description:
        "Declarative preventive controls for Knowledge accountability.",
      aliases: Object.freeze([
        "preventiveAccountabilityControls",
        "accountabilityPreventiveControls",
      ]),
    }),
    Object.freeze({
      id: "protective-accountability-controls",
      category: "control",
      description:
        "Declarative protective controls for Knowledge accountability.",
      aliases: Object.freeze([
        "protectiveAccountabilityControls",
        "accountabilityProtectiveControls",
      ]),
    }),
    Object.freeze({
      id: "detective-accountability-controls",
      category: "control",
      description:
        "Declarative detective controls for Knowledge accountability.",
      aliases: Object.freeze([
        "detectiveAccountabilityControls",
        "accountabilityDetectiveControls",
      ]),
    }),
    Object.freeze({
      id: "corrective-accountability-controls",
      category: "control",
      description:
        "Declarative corrective controls for Knowledge accountability.",
      aliases: Object.freeze([
        "correctiveAccountabilityControls",
        "accountabilityCorrectiveControls",
      ]),
    }),
    Object.freeze({
      id: "accountability-measures",
      category: "measure",
      description:
        "Declarative measures applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityMeasure",
        "accountabilityMeasures",
        "knowledgeAccountabilityMeasures",
      ]),
    }),
    Object.freeze({
      id: "accountability-statuses",
      category: "status",
      description:
        "Declarative statuses applicable to Knowledge accountability.",
      aliases: Object.freeze([
        "accountabilityStatus",
        "accountabilityStatuses",
        "knowledgeAccountabilityStatus",
      ]),
    }),
    Object.freeze({
      id: "missing-accountability-requirements",
      category: "gap",
      description:
        "Declarative identification of missing accountability requirements.",
      aliases: Object.freeze([
        "missingAccountabilityRequirements",
        "accountabilityRequirementsMissing",
      ]),
    }),
    Object.freeze({
      id: "missing-accountability-controls",
      category: "gap",
      description:
        "Declarative identification of missing accountability controls.",
      aliases: Object.freeze([
        "missingAccountabilityControls",
        "accountabilityControlsMissing",
      ]),
    }),
    Object.freeze({
      id: "missing-accountability-ownership",
      category: "gap",
      description:
        "Declarative identification of missing accountability ownership.",
      aliases: Object.freeze([
        "missingAccountabilityOwnership",
        "accountabilityOwnershipMissing",
      ]),
    }),
    Object.freeze({
      id: "missing-accountability-responsibilities",
      category: "gap",
      description:
        "Declarative identification of missing accountability responsibilities.",
      aliases: Object.freeze([
        "missingAccountabilityResponsibilities",
        "accountabilityResponsibilitiesMissing",
      ]),
    }),
    Object.freeze({
      id: "missing-accountability-authority",
      category: "gap",
      description:
        "Declarative identification of missing accountability authority.",
      aliases: Object.freeze([
        "missingAccountabilityAuthority",
        "accountabilityAuthorityMissing",
      ]),
    }),
    Object.freeze({
      id: "missing-accountability-protections",
      category: "gap",
      description:
        "Declarative identification of missing accountability protections.",
      aliases: Object.freeze([
        "missingAccountabilityProtections",
        "accountabilityProtectionsMissing",
      ]),
    }),
    Object.freeze({
      id: "accountability-omissions",
      category: "gap",
      description:
        "Declarative identification of Knowledge accountability omissions.",
      aliases: Object.freeze([
        "accountabilityOmissions",
        "knowledgeAccountabilityOmissions",
      ]),
    }),
    Object.freeze({
      id: "accountability-conflicts",
      category: "gap",
      description:
        "Declarative identification of Knowledge accountability conflicts.",
      aliases: Object.freeze([
        "accountabilityConflicts",
        "knowledgeAccountabilityConflicts",
      ]),
    }),
    Object.freeze({
      id: "accountability-inconsistencies",
      category: "gap",
      description:
        "Declarative identification of Knowledge accountability inconsistencies.",
      aliases: Object.freeze([
        "accountabilityInconsistencies",
        "knowledgeAccountabilityInconsistencies",
      ]),
    }),
    Object.freeze({
      id: "accountability-gaps",
      category: "gap",
      description:
        "Declarative identification of Enterprise Knowledge accountability gaps.",
      aliases: Object.freeze([
        "accountabilityGaps",
        "knowledgeAccountabilityGaps",
      ]),
    }),
  ]);

  #metadata;

  #configuration;

  #policy;

  /**
   * Creates an isolated Enterprise Knowledge Accountability stage.
   *
   * No stage execution is performed by the constructor.
   *
   * @param {object} [input]
   * @param {object} [input.metadata]
   * @param {object} [input.configuration]
   * @param {object} [input.policy]
   */
  constructor({
    metadata = {},
    configuration = {},
    policy = {},
  } = {}) {
    AIEnterprisePipelineKnowledgeAccountabilityStage.#assertDeclarativeObject(
      metadata,
      "metadata"
    );

    AIEnterprisePipelineKnowledgeAccountabilityStage.#assertDeclarativeObject(
      configuration,
      "configuration"
    );

    AIEnterprisePipelineKnowledgeAccountabilityStage.#assertDeclarativeObject(
      policy,
      "policy"
    );

    this.#metadata =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#toImmutableDeclarativeValue(
        metadata
      );

    this.#configuration =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#toImmutableDeclarativeValue(
        configuration
      );

    this.#policy =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#toImmutableDeclarativeValue(
        policy
      );

    Object.freeze(this);
  }

  /**
   * Evaluates only declarative Enterprise Knowledge accountability.
   *
   * The method:
   * - does not mutate the supplied declarations;
   * - does not access runtime state;
   * - does not use timestamps;
   * - does not perform inference;
   * - does not orchestrate other stages;
   * - always produces the same report for the same declarations.
   *
   * @returns {object} immutable Enterprise Knowledge Accountability Report
   */
  evaluate() {
    const declarations = Object.freeze({
      metadata: this.#metadata,
      configuration: this.#configuration,
      policy: this.#policy,
    });

    const requiredRequirementIds =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#resolveRequiredRequirementIds(
        declarations
      );

    const evaluations =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#ACCOUNTABILITY_REQUIREMENTS.map(
        (requirement) =>
          AIEnterprisePipelineKnowledgeAccountabilityStage.#evaluateRequirement(
            requirement,
            declarations,
            requiredRequirementIds
          )
      );

    const requiredEvaluations = evaluations.filter(
      (evaluation) => evaluation.required
    );

    const declaredRequiredEvaluations = requiredEvaluations.filter(
      (evaluation) => evaluation.declared
    );

    const missingRequiredEvaluations = requiredEvaluations.filter(
      (evaluation) => !evaluation.declared
    );

    const optionalEvaluations = evaluations.filter(
      (evaluation) => !evaluation.required
    );

    const declaredOptionalEvaluations = optionalEvaluations.filter(
      (evaluation) => evaluation.declared
    );

    const categorySummaries =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#createCategorySummaries(
        evaluations
      );

    const sourceSummaries =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#createSourceSummaries(
        evaluations
      );

    const status =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#resolveReportStatus({
        requiredCount: requiredEvaluations.length,
        declaredRequiredCount: declaredRequiredEvaluations.length,
        missingRequiredCount: missingRequiredEvaluations.length,
      });

    const report = {
      reportType:
        AIEnterprisePipelineKnowledgeAccountabilityStage.#REPORT_TYPE,
      reportVersion:
        AIEnterprisePipelineKnowledgeAccountabilityStage.#REPORT_VERSION,
      stage:
        AIEnterprisePipelineKnowledgeAccountabilityStage.#STAGE_NAME,
      stageType:
        AIEnterprisePipelineKnowledgeAccountabilityStage.#STAGE_TYPE,
      domain:
        AIEnterprisePipelineKnowledgeAccountabilityStage.#DOMAIN,
      evaluationScope: "declarative-knowledge-accountability",
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
      inputSources: Object.freeze([
        "metadata",
        "configuration",
        "policy",
      ]),
      status,
      summary: {
        totalRequirements: evaluations.length,
        requiredRequirements: requiredEvaluations.length,
        declaredRequiredRequirements:
          declaredRequiredEvaluations.length,
        missingRequiredRequirements:
          missingRequiredEvaluations.length,
        optionalRequirements: optionalEvaluations.length,
        declaredOptionalRequirements:
          declaredOptionalEvaluations.length,
        declarationCoverage:
          AIEnterprisePipelineKnowledgeAccountabilityStage.#calculateCoverage(
            declaredRequiredEvaluations.length,
            requiredEvaluations.length
          ),
      },
      categorySummaries,
      sourceSummaries,
      requirements: evaluations,
      declaredRequirementIds: evaluations
        .filter((evaluation) => evaluation.declared)
        .map((evaluation) => evaluation.id),
      missingRequiredRequirementIds: missingRequiredEvaluations.map(
        (evaluation) => evaluation.id
      ),
      findings:
        AIEnterprisePipelineKnowledgeAccountabilityStage.#createFindings(
          missingRequiredEvaluations
        ),
      declarationAssessment: {
        accountabilityDeclared:
          declaredRequiredEvaluations.length > 0,
        accountabilityComplete:
          requiredEvaluations.length > 0 &&
          missingRequiredEvaluations.length === 0,
        accountabilityPartial:
          declaredRequiredEvaluations.length > 0 &&
          missingRequiredEvaluations.length > 0,
        accountabilityAbsent:
          requiredEvaluations.length > 0 &&
          declaredRequiredEvaluations.length === 0,
      },
    };

    return AIEnterprisePipelineKnowledgeAccountabilityStage.#deepFreeze(
      report
    );
  }

  static #evaluateRequirement(
    requirement,
    declarations,
    requiredRequirementIds
  ) {
    const evidence =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#collectEvidence(
        requirement.aliases,
        declarations
      );

    const declared = evidence.length > 0;
    const required = requiredRequirementIds.has(requirement.id);

    return {
      id: requirement.id,
      category: requirement.category,
      description: requirement.description,
      required,
      declared,
      status: declared
        ? "declared"
        : required
          ? "missing"
          : "not-declared",
      declaredIn: Array.from(
        new Set(evidence.map((item) => item.source))
      ).sort(),
      evidence,
    };
  }

  static #collectEvidence(aliases, declarations) {
    const normalizedAliases = new Set(
      aliases.map((alias) =>
        AIEnterprisePipelineKnowledgeAccountabilityStage.#normalizeKey(
          alias
        )
      )
    );

    const evidence = [];

    for (const source of [
      "metadata",
      "configuration",
      "policy",
    ]) {
      const sourceEvidence =
        AIEnterprisePipelineKnowledgeAccountabilityStage.#findDeclarations(
          declarations[source],
          normalizedAliases,
          source
        );

      evidence.push(...sourceEvidence);
    }

    return evidence.sort((left, right) => {
      const sourceComparison = left.source.localeCompare(right.source);

      if (sourceComparison !== 0) {
        return sourceComparison;
      }

      return left.path.localeCompare(right.path);
    });
  }

  static #findDeclarations(
    value,
    normalizedAliases,
    source,
    path = "",
    ancestors = new WeakSet()
  ) {
    if (
      value === null ||
      typeof value !== "object"
    ) {
      return [];
    }

    if (ancestors.has(value)) {
      return [];
    }

    ancestors.add(value);

    const evidence = [];

    if (Array.isArray(value)) {
      value.forEach((entry, index) => {
        const entryPath = path
          ? `${path}[${index}]`
          : `[${index}]`;

        evidence.push(
          ...AIEnterprisePipelineKnowledgeAccountabilityStage.#findDeclarations(
            entry,
            normalizedAliases,
            source,
            entryPath,
            ancestors
          )
        );
      });

      ancestors.delete(value);

      return evidence;
    }

    for (const key of Object.keys(value).sort()) {
      const currentPath = path
        ? `${path}.${key}`
        : key;

      const currentValue = value[key];
      const normalizedKey =
        AIEnterprisePipelineKnowledgeAccountabilityStage.#normalizeKey(
          key
        );

      if (
        normalizedAliases.has(normalizedKey) &&
        AIEnterprisePipelineKnowledgeAccountabilityStage.#isDeclaredValue(
          currentValue
        )
      ) {
        evidence.push({
          source,
          path: currentPath,
          declarationType:
            AIEnterprisePipelineKnowledgeAccountabilityStage.#resolveDeclarationType(
              currentValue
            ),
        });
      }

      evidence.push(
        ...AIEnterprisePipelineKnowledgeAccountabilityStage.#findDeclarations(
          currentValue,
          normalizedAliases,
          source,
          currentPath,
          ancestors
        )
      );
    }

    ancestors.delete(value);

    return evidence;
  }

  static #resolveRequiredRequirementIds(declarations) {
    const configuredRequirementIds =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#findConfiguredRequiredRequirementIds(
        declarations
      );

    if (configuredRequirementIds === null) {
      return new Set(
        AIEnterprisePipelineKnowledgeAccountabilityStage.#ACCOUNTABILITY_REQUIREMENTS.map(
          (requirement) => requirement.id
        )
      );
    }

    const knownRequirementIds = new Set(
      AIEnterprisePipelineKnowledgeAccountabilityStage.#ACCOUNTABILITY_REQUIREMENTS.map(
        (requirement) => requirement.id
      )
    );

    return new Set(
      configuredRequirementIds.filter((requirementId) =>
        knownRequirementIds.has(requirementId)
      )
    );
  }

  static #findConfiguredRequiredRequirementIds(declarations) {
    const candidatePaths = Object.freeze([
      Object.freeze([
        "knowledge",
        "accountability",
        "requiredRequirementIds",
      ]),
      Object.freeze([
        "knowledge",
        "accountability",
        "requiredRequirements",
      ]),
      Object.freeze([
        "accountability",
        "requiredRequirementIds",
      ]),
      Object.freeze([
        "accountability",
        "requiredRequirements",
      ]),
      Object.freeze([
        "knowledgeAccountability",
        "requiredRequirementIds",
      ]),
      Object.freeze([
        "knowledgeAccountability",
        "requiredRequirements",
      ]),
    ]);

    for (const source of [
      declarations.policy,
      declarations.configuration,
      declarations.metadata,
    ]) {
      for (const candidatePath of candidatePaths) {
        const candidateValue =
          AIEnterprisePipelineKnowledgeAccountabilityStage.#readPath(
            source,
            candidatePath
          );

        if (Array.isArray(candidateValue)) {
          return Array.from(
            new Set(
              candidateValue
                .filter((value) => typeof value === "string")
                .map((value) => value.trim())
                .filter((value) => value.length > 0)
            )
          ).sort();
        }
      }
    }

    return null;
  }

  static #readPath(source, path) {
    let current = source;

    for (const segment of path) {
      if (
        current === null ||
        typeof current !== "object" ||
        !Object.prototype.hasOwnProperty.call(current, segment)
      ) {
        return undefined;
      }

      current = current[segment];
    }

    return current;
  }

  static #createCategorySummaries(evaluations) {
    const categories = new Map();

    for (const evaluation of evaluations) {
      if (!categories.has(evaluation.category)) {
        categories.set(evaluation.category, {
          category: evaluation.category,
          totalRequirements: 0,
          requiredRequirements: 0,
          declaredRequirements: 0,
          declaredRequiredRequirements: 0,
          missingRequiredRequirements: 0,
        });
      }

      const category = categories.get(evaluation.category);

      category.totalRequirements += 1;

      if (evaluation.required) {
        category.requiredRequirements += 1;
      }

      if (evaluation.declared) {
        category.declaredRequirements += 1;
      }

      if (evaluation.required && evaluation.declared) {
        category.declaredRequiredRequirements += 1;
      }

      if (evaluation.required && !evaluation.declared) {
        category.missingRequiredRequirements += 1;
      }
    }

    return Array.from(categories.values())
      .sort((left, right) =>
        left.category.localeCompare(right.category)
      )
      .map((category) => ({
        ...category,
        declarationCoverage:
          AIEnterprisePipelineKnowledgeAccountabilityStage.#calculateCoverage(
            category.declaredRequiredRequirements,
            category.requiredRequirements
          ),
        status:
          AIEnterprisePipelineKnowledgeAccountabilityStage.#resolveReportStatus(
            {
              requiredCount: category.requiredRequirements,
              declaredRequiredCount:
                category.declaredRequiredRequirements,
              missingRequiredCount:
                category.missingRequiredRequirements,
            }
          ),
      }));
  }

  static #createSourceSummaries(evaluations) {
    return [
      "metadata",
      "configuration",
      "policy",
    ].map((source) => {
      const declaredRequirementIds = evaluations
        .filter((evaluation) =>
          evaluation.declaredIn.includes(source)
        )
        .map((evaluation) => evaluation.id)
        .sort();

      return {
        source,
        declaredRequirements: declaredRequirementIds.length,
        declaredRequirementIds,
      };
    });
  }

  static #createFindings(missingRequiredEvaluations) {
    if (missingRequiredEvaluations.length === 0) {
      return [
        {
          code: "KNOWLEDGE_ACCOUNTABILITY_DECLARATIONS_COMPLETE",
          severity: "none",
          category: "accountability",
          message:
            "All required Enterprise Knowledge accountability declarations are present.",
          requirementIds: [],
        },
      ];
    }

    return missingRequiredEvaluations.map((evaluation) => ({
      code: "KNOWLEDGE_ACCOUNTABILITY_REQUIREMENT_MISSING",
      severity: "declarative-gap",
      category: evaluation.category,
      message: `Required Enterprise Knowledge accountability declaration is missing: ${evaluation.id}.`,
      requirementIds: [evaluation.id],
    }));
  }

  static #resolveReportStatus({
    requiredCount,
    declaredRequiredCount,
    missingRequiredCount,
  }) {
    if (requiredCount === 0) {
      return "not-required";
    }

    if (missingRequiredCount === 0) {
      return "accountability-declared";
    }

    if (declaredRequiredCount === 0) {
      return "accountability-not-declared";
    }

    return "accountability-partially-declared";
  }

  static #calculateCoverage(declaredCount, totalCount) {
    if (totalCount === 0) {
      return {
        numerator: 0,
        denominator: 0,
        ratio: 1,
        percentage: 100,
      };
    }

    const ratio = declaredCount / totalCount;

    return {
      numerator: declaredCount,
      denominator: totalCount,
      ratio,
      percentage: Number((ratio * 100).toFixed(2)),
    };
  }

  static #isDeclaredValue(value) {
    if (value === null || value === undefined) {
      return false;
    }

    if (typeof value === "string") {
      return value.trim().length > 0;
    }

    if (typeof value === "boolean") {
      return true;
    }

    if (typeof value === "number") {
      return Number.isFinite(value);
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (typeof value === "object") {
      return Object.keys(value).length > 0;
    }

    return false;
  }

  static #resolveDeclarationType(value) {
    if (Array.isArray(value)) {
      return "array";
    }

    if (value === null) {
      return "null";
    }

    return typeof value;
  }

  static #normalizeKey(value) {
    return String(value)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }

  static #assertDeclarativeObject(value, sourceName) {
    if (
      value === null ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      throw new TypeError(
        `${sourceName} must be a declarative object.`
      );
    }

    AIEnterprisePipelineKnowledgeAccountabilityStage.#assertDeclarativeValue(
      value,
      sourceName,
      new WeakSet()
    );
  }

  static #assertDeclarativeValue(
    value,
    path,
    ancestors
  ) {
    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "boolean"
    ) {
      return;
    }

    if (typeof value === "number") {
      if (!Number.isFinite(value)) {
        throw new TypeError(
          `${path} contains a non-finite number.`
        );
      }

      return;
    }

    if (
      typeof value === "undefined" ||
      typeof value === "function" ||
      typeof value === "symbol" ||
      typeof value === "bigint"
    ) {
      throw new TypeError(
        `${path} contains a non-declarative value.`
      );
    }

    if (typeof value !== "object") {
      throw new TypeError(
        `${path} contains an unsupported value.`
      );
    }

    if (ancestors.has(value)) {
      throw new TypeError(
        `${path} contains a circular declaration.`
      );
    }

    const prototype = Object.getPrototypeOf(value);

    if (
      !Array.isArray(value) &&
      prototype !== Object.prototype &&
      prototype !== null
    ) {
      throw new TypeError(
        `${path} must contain only plain declarative objects and arrays.`
      );
    }

    ancestors.add(value);

    if (Array.isArray(value)) {
      value.forEach((entry, index) => {
        AIEnterprisePipelineKnowledgeAccountabilityStage.#assertDeclarativeValue(
          entry,
          `${path}[${index}]`,
          ancestors
        );
      });
    } else {
      for (const key of Object.keys(value)) {
        AIEnterprisePipelineKnowledgeAccountabilityStage.#assertDeclarativeValue(
          value[key],
          `${path}.${key}`,
          ancestors
        );
      }
    }

    ancestors.delete(value);
  }

  static #toImmutableDeclarativeValue(value) {
    const clonedValue =
      AIEnterprisePipelineKnowledgeAccountabilityStage.#cloneDeclarativeValue(
        value
      );

    return AIEnterprisePipelineKnowledgeAccountabilityStage.#deepFreeze(
      clonedValue
    );
  }

  static #cloneDeclarativeValue(value) {
    if (
      value === null ||
      typeof value !== "object"
    ) {
      return value;
    }

    if (Array.isArray(value)) {
      return value.map((entry) =>
        AIEnterprisePipelineKnowledgeAccountabilityStage.#cloneDeclarativeValue(
          entry
        )
      );
    }

    const clone = {};

    for (const key of Object.keys(value).sort()) {
      clone[key] =
        AIEnterprisePipelineKnowledgeAccountabilityStage.#cloneDeclarativeValue(
          value[key]
        );
    }

    return clone;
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
      AIEnterprisePipelineKnowledgeAccountabilityStage.#deepFreeze(
        value[key],
        visited
      );
    }

    return Object.freeze(value);
  }
}