/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Pipeline
 * Knowledge Robustness Stage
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
 */

export class AIEnterprisePipelineKnowledgeRobustnessStage {
  static STAGE_ID =
    "AIEnterprisePipelineKnowledgeRobustnessStage";

  static STAGE_DOMAIN = "knowledge";

  static STAGE_NAME = "Knowledge Robustness";

  static STAGE_VERSION = "1.0.0";

  static REPORT_TYPE =
    "enterprise-knowledge-robustness-report";

  static ROBUSTNESS_DECLARATION_CATALOG = Object.freeze([
    Object.freeze({
      id: "knowledge-robustness-requirements",
      category: "requirements",
      paths: Object.freeze([
        "knowledge.robustness.requirements",
        "robustness.requirements",
        "knowledgeRobustnessRequirements",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-classification",
      category: "classification",
      paths: Object.freeze([
        "knowledge.robustness.classification",
        "robustness.classification",
        "knowledgeRobustnessClassification",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-categories",
      category: "classification",
      paths: Object.freeze([
        "knowledge.robustness.categories",
        "robustness.categories",
        "knowledgeRobustnessCategories",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-types",
      category: "classification",
      paths: Object.freeze([
        "knowledge.robustness.types",
        "robustness.types",
        "knowledgeRobustnessTypes",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-scope",
      category: "scope",
      paths: Object.freeze([
        "knowledge.robustness.scope",
        "robustness.scope",
        "knowledgeRobustnessScope",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-boundaries",
      category: "scope",
      paths: Object.freeze([
        "knowledge.robustness.boundaries",
        "robustness.boundaries",
        "knowledgeRobustnessBoundaries",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-limits",
      category: "scope",
      paths: Object.freeze([
        "knowledge.robustness.limits",
        "robustness.limits",
        "knowledgeRobustnessLimits",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-constraints",
      category: "scope",
      paths: Object.freeze([
        "knowledge.robustness.constraints",
        "robustness.constraints",
        "knowledgeRobustnessConstraints",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-ownership",
      category: "authority",
      paths: Object.freeze([
        "knowledge.robustness.ownership",
        "robustness.ownership",
        "knowledgeRobustnessOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-responsibilities",
      category: "authority",
      paths: Object.freeze([
        "knowledge.robustness.responsibilities",
        "robustness.responsibilities",
        "knowledgeRobustnessResponsibilities",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-accountability",
      category: "authority",
      paths: Object.freeze([
        "knowledge.robustness.accountability",
        "robustness.accountability",
        "knowledgeRobustnessAccountability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-authority",
      category: "authority",
      paths: Object.freeze([
        "knowledge.robustness.authority",
        "robustness.authority",
        "knowledgeRobustnessAuthority",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-decision-rights",
      category: "authority",
      paths: Object.freeze([
        "knowledge.robustness.decisionRights",
        "robustness.decisionRights",
        "knowledgeRobustnessDecisionRights",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-approval-authority",
      category: "authority",
      paths: Object.freeze([
        "knowledge.robustness.approvalAuthority",
        "robustness.approvalAuthority",
        "knowledgeRobustnessApprovalAuthority",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-delegated-authority",
      category: "authority",
      paths: Object.freeze([
        "knowledge.robustness.delegatedAuthority",
        "robustness.delegatedAuthority",
        "knowledgeRobustnessDelegatedAuthority",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-policies",
      category: "governance",
      paths: Object.freeze([
        "knowledge.robustness.policies",
        "robustness.policies",
        "knowledgeRobustnessPolicies",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-standards",
      category: "governance",
      paths: Object.freeze([
        "knowledge.robustness.standards",
        "robustness.standards",
        "knowledgeRobustnessStandards",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-frameworks",
      category: "governance",
      paths: Object.freeze([
        "knowledge.robustness.frameworks",
        "robustness.frameworks",
        "knowledgeRobustnessFrameworks",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-principles",
      category: "governance",
      paths: Object.freeze([
        "knowledge.robustness.principles",
        "robustness.principles",
        "knowledgeRobustnessPrinciples",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-objectives",
      category: "governance",
      paths: Object.freeze([
        "knowledge.robustness.objectives",
        "robustness.objectives",
        "knowledgeRobustnessObjectives",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-criteria",
      category: "governance",
      paths: Object.freeze([
        "knowledge.robustness.criteria",
        "robustness.criteria",
        "knowledgeRobustnessCriteria",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-controls",
      category: "controls",
      paths: Object.freeze([
        "knowledge.robustness.controls",
        "robustness.controls",
        "knowledgeRobustnessControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-preventive-controls",
      category: "controls",
      paths: Object.freeze([
        "knowledge.robustness.preventiveControls",
        "robustness.preventiveControls",
        "knowledgeRobustnessPreventiveControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-protective-controls",
      category: "controls",
      paths: Object.freeze([
        "knowledge.robustness.protectiveControls",
        "robustness.protectiveControls",
        "knowledgeRobustnessProtectiveControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-detective-controls",
      category: "controls",
      paths: Object.freeze([
        "knowledge.robustness.detectiveControls",
        "robustness.detectiveControls",
        "knowledgeRobustnessDetectiveControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-corrective-controls",
      category: "controls",
      paths: Object.freeze([
        "knowledge.robustness.correctiveControls",
        "robustness.correctiveControls",
        "knowledgeRobustnessCorrectiveControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-containment-controls",
      category: "controls",
      paths: Object.freeze([
        "knowledge.robustness.containmentControls",
        "robustness.containmentControls",
        "knowledgeRobustnessContainmentControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-recovery-controls",
      category: "controls",
      paths: Object.freeze([
        "knowledge.robustness.recoveryControls",
        "robustness.recoveryControls",
        "knowledgeRobustnessRecoveryControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-tolerance",
      category: "tolerance",
      paths: Object.freeze([
        "knowledge.robustness.tolerance",
        "robustness.tolerance",
        "knowledgeRobustnessTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-thresholds",
      category: "tolerance",
      paths: Object.freeze([
        "knowledge.robustness.thresholds",
        "robustness.thresholds",
        "knowledgeRobustnessThresholds",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-degradation-thresholds",
      category: "tolerance",
      paths: Object.freeze([
        "knowledge.robustness.degradationThresholds",
        "robustness.degradationThresholds",
        "knowledgeRobustnessDegradationThresholds",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-thresholds",
      category: "tolerance",
      paths: Object.freeze([
        "knowledge.robustness.failureThresholds",
        "robustness.failureThresholds",
        "knowledgeRobustnessFailureThresholds",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-acceptable-degradation",
      category: "tolerance",
      paths: Object.freeze([
        "knowledge.robustness.acceptableDegradation",
        "robustness.acceptableDegradation",
        "knowledgeRobustnessAcceptableDegradation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-unacceptable-degradation",
      category: "tolerance",
      paths: Object.freeze([
        "knowledge.robustness.unacceptableDegradation",
        "robustness.unacceptableDegradation",
        "knowledgeRobustnessUnacceptableDegradation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-operating-conditions",
      category: "conditions",
      paths: Object.freeze([
        "knowledge.robustness.operatingConditions",
        "robustness.operatingConditions",
        "knowledgeRobustnessOperatingConditions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-nominal-conditions",
      category: "conditions",
      paths: Object.freeze([
        "knowledge.robustness.nominalConditions",
        "robustness.nominalConditions",
        "knowledgeRobustnessNominalConditions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-adverse-conditions",
      category: "conditions",
      paths: Object.freeze([
        "knowledge.robustness.adverseConditions",
        "robustness.adverseConditions",
        "knowledgeRobustnessAdverseConditions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-edge-conditions",
      category: "conditions",
      paths: Object.freeze([
        "knowledge.robustness.edgeConditions",
        "robustness.edgeConditions",
        "knowledgeRobustnessEdgeConditions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-exceptional-conditions",
      category: "conditions",
      paths: Object.freeze([
        "knowledge.robustness.exceptionalConditions",
        "robustness.exceptionalConditions",
        "knowledgeRobustnessExceptionalConditions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-stress-conditions",
      category: "conditions",
      paths: Object.freeze([
        "knowledge.robustness.stressConditions",
        "robustness.stressConditions",
        "knowledgeRobustnessStressConditions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-perturbations",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.perturbations",
        "robustness.perturbations",
        "knowledgeRobustnessPerturbations",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-disruptions",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.disruptions",
        "robustness.disruptions",
        "knowledgeRobustnessDisruptions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-disturbances",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.disturbances",
        "robustness.disturbances",
        "knowledgeRobustnessDisturbances",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-noise",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.noise",
        "robustness.noise",
        "knowledgeRobustnessNoise",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-ambiguity",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.ambiguity",
        "robustness.ambiguity",
        "knowledgeRobustnessAmbiguity",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-incompleteness",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.incompleteness",
        "robustness.incompleteness",
        "knowledgeRobustnessIncompleteness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-inconsistency",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.inconsistency",
        "robustness.inconsistency",
        "knowledgeRobustnessInconsistency",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-conflicts",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.conflicts",
        "robustness.conflicts",
        "knowledgeRobustnessConflicts",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-corruption",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.corruption",
        "robustness.corruption",
        "knowledgeRobustnessCorruption",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-loss",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.loss",
        "robustness.loss",
        "knowledgeRobustnessLoss",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-unavailability",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.unavailability",
        "robustness.unavailability",
        "knowledgeRobustnessUnavailability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-adversarial-conditions",
      category: "resistance",
      paths: Object.freeze([
        "knowledge.robustness.adversarialConditions",
        "robustness.adversarialConditions",
        "knowledgeRobustnessAdversarialConditions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-input-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.inputVariation",
        "robustness.inputVariation",
        "knowledgeRobustnessInputVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-source-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.sourceVariation",
        "robustness.sourceVariation",
        "knowledgeRobustnessSourceVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-format-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.formatVariation",
        "robustness.formatVariation",
        "knowledgeRobustnessFormatVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-schema-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.schemaVariation",
        "robustness.schemaVariation",
        "knowledgeRobustnessSchemaVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-semantic-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.semanticVariation",
        "robustness.semanticVariation",
        "knowledgeRobustnessSemanticVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-context-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.contextVariation",
        "robustness.contextVariation",
        "knowledgeRobustnessContextVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-version-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.versionVariation",
        "robustness.versionVariation",
        "knowledgeRobustnessVersionVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-dependency-variation",
      category: "variation",
      paths: Object.freeze([
        "knowledge.robustness.dependencyVariation",
        "robustness.dependencyVariation",
        "knowledgeRobustnessDependencyVariation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-change-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.changeTolerance",
        "robustness.changeTolerance",
        "knowledgeRobustnessChangeTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-modification-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.modificationTolerance",
        "robustness.modificationTolerance",
        "knowledgeRobustnessModificationTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-versioning-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.versioningTolerance",
        "robustness.versioningTolerance",
        "knowledgeRobustnessVersioningTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-migration-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.migrationTolerance",
        "robustness.migrationTolerance",
        "knowledgeRobustnessMigrationTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-transformation-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.transformationTolerance",
        "robustness.transformationTolerance",
        "knowledgeRobustnessTransformationTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-distribution-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.distributionTolerance",
        "robustness.distributionTolerance",
        "knowledgeRobustnessDistributionTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-replication-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.replicationTolerance",
        "robustness.replicationTolerance",
        "knowledgeRobustnessReplicationTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-retention-tolerance",
      category: "change",
      paths: Object.freeze([
        "knowledge.robustness.retentionTolerance",
        "robustness.retentionTolerance",
        "knowledgeRobustnessRetentionTolerance",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-dependency-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.dependencyRobustness",
        "robustness.dependencyRobustness",
        "knowledgeRobustnessDependencyRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-source-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.sourceRobustness",
        "robustness.sourceRobustness",
        "knowledgeRobustnessSourceRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-schema-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.schemaRobustness",
        "robustness.schemaRobustness",
        "knowledgeRobustnessSchemaRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-taxonomy-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.taxonomyRobustness",
        "robustness.taxonomyRobustness",
        "knowledgeRobustnessTaxonomyRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-ontology-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.ontologyRobustness",
        "robustness.ontologyRobustness",
        "knowledgeRobustnessOntologyRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-reference-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.referenceRobustness",
        "robustness.referenceRobustness",
        "knowledgeRobustnessReferenceRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-linkage-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.linkageRobustness",
        "robustness.linkageRobustness",
        "knowledgeRobustnessLinkageRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-provenance-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.provenanceRobustness",
        "robustness.provenanceRobustness",
        "knowledgeRobustnessProvenanceRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-lineage-robustness",
      category: "dependencies",
      paths: Object.freeze([
        "knowledge.robustness.lineageRobustness",
        "robustness.lineageRobustness",
        "knowledgeRobustnessLineageRobustness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-integrity",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.integrity",
        "robustness.integrity",
        "knowledgeRobustnessIntegrity",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-consistency",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.consistency",
        "robustness.consistency",
        "knowledgeRobustnessConsistency",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-completeness",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.completeness",
        "robustness.completeness",
        "knowledgeRobustnessCompleteness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-validity",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.validity",
        "robustness.validity",
        "knowledgeRobustnessValidity",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-accuracy",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.accuracy",
        "robustness.accuracy",
        "knowledgeRobustnessAccuracy",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-stability",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.stability",
        "robustness.stability",
        "knowledgeRobustnessStability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-repeatability",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.repeatability",
        "robustness.repeatability",
        "knowledgeRobustnessRepeatability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-reproducibility",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.reproducibility",
        "robustness.reproducibility",
        "knowledgeRobustnessReproducibility",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-predictability",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.predictability",
        "robustness.predictability",
        "knowledgeRobustnessPredictability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-determinism",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.determinism",
        "robustness.determinism",
        "knowledgeRobustnessDeterminism",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-validation",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.validation",
        "robustness.validation",
        "knowledgeRobustnessValidation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-verification",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.verification",
        "robustness.verification",
        "knowledgeRobustnessVerification",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-testing",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.testing",
        "robustness.testing",
        "knowledgeRobustnessTesting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-stress-testing",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.stressTesting",
        "robustness.stressTesting",
        "knowledgeRobustnessStressTesting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-boundary-testing",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.boundaryTesting",
        "robustness.boundaryTesting",
        "knowledgeRobustnessBoundaryTesting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-adverse-condition-testing",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.adverseConditionTesting",
        "robustness.adverseConditionTesting",
        "knowledgeRobustnessAdverseConditionTesting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-testing",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.failureTesting",
        "robustness.failureTesting",
        "knowledgeRobustnessFailureTesting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-change-testing",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.changeTesting",
        "robustness.changeTesting",
        "knowledgeRobustnessChangeTesting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-regression-testing",
      category: "assurance",
      paths: Object.freeze([
        "knowledge.robustness.regressionTesting",
        "robustness.regressionTesting",
        "knowledgeRobustnessRegressionTesting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-evidence",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.evidence",
        "robustness.evidence",
        "knowledgeRobustnessEvidence",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-records",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.records",
        "robustness.records",
        "knowledgeRobustnessRecords",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-attestations",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.attestations",
        "robustness.attestations",
        "knowledgeRobustnessAttestations",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-acknowledgements",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.acknowledgements",
        "robustness.acknowledgements",
        "knowledgeRobustnessAcknowledgements",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-traceability",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.traceability",
        "robustness.traceability",
        "knowledgeRobustnessTraceability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-auditability",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.auditability",
        "robustness.auditability",
        "knowledgeRobustnessAuditability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-reviewability",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.reviewability",
        "robustness.reviewability",
        "knowledgeRobustnessReviewability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-explainability",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.explainability",
        "robustness.explainability",
        "knowledgeRobustnessExplainability",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-transparency",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.transparency",
        "robustness.transparency",
        "knowledgeRobustnessTransparency",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-accountability-evidence",
      category: "evidence",
      paths: Object.freeze([
        "knowledge.robustness.accountabilityEvidence",
        "robustness.accountabilityEvidence",
        "knowledgeRobustnessAccountabilityEvidence",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-review",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanReview",
        "robustness.humanReview",
        "knowledgeRobustnessHumanReview",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-validation",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanValidation",
        "robustness.humanValidation",
        "knowledgeRobustnessHumanValidation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-approval",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanApproval",
        "robustness.humanApproval",
        "knowledgeRobustnessHumanApproval",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-intervention",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanIntervention",
        "robustness.humanIntervention",
        "knowledgeRobustnessHumanIntervention",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-override",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanOverride",
        "robustness.humanOverride",
        "knowledgeRobustnessHumanOverride",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-stop-authority",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanStopAuthority",
        "robustness.humanStopAuthority",
        "knowledgeRobustnessHumanStopAuthority",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-correction-authority",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanCorrectionAuthority",
        "robustness.humanCorrectionAuthority",
        "knowledgeRobustnessHumanCorrectionAuthority",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-human-remediation-authority",
      category: "human-oversight",
      paths: Object.freeze([
        "knowledge.robustness.humanRemediationAuthority",
        "robustness.humanRemediationAuthority",
        "knowledgeRobustnessHumanRemediationAuthority",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-identification",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureIdentification",
        "robustness.failureIdentification",
        "knowledgeRobustnessFailureIdentification",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-classification",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureClassification",
        "robustness.failureClassification",
        "knowledgeRobustnessFailureClassification",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-categories",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureCategories",
        "robustness.failureCategories",
        "knowledgeRobustnessFailureCategories",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-ownership",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureOwnership",
        "robustness.failureOwnership",
        "knowledgeRobustnessFailureOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-responsibilities",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureResponsibilities",
        "robustness.failureResponsibilities",
        "knowledgeRobustnessFailureResponsibilities",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-containment",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureContainment",
        "robustness.failureContainment",
        "knowledgeRobustnessFailureContainment",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-recovery",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureRecovery",
        "robustness.failureRecovery",
        "knowledgeRobustnessFailureRecovery",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-remediation",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureRemediation",
        "robustness.failureRemediation",
        "knowledgeRobustnessFailureRemediation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-failure-escalation",
      category: "failure-management",
      paths: Object.freeze([
        "knowledge.robustness.failureEscalation",
        "robustness.failureEscalation",
        "knowledgeRobustnessFailureEscalation",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-exception-management",
      category: "exceptions",
      paths: Object.freeze([
        "knowledge.robustness.exceptionManagement",
        "robustness.exceptionManagement",
        "knowledgeRobustnessExceptionManagement",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-authorized-exceptions",
      category: "exceptions",
      paths: Object.freeze([
        "knowledge.robustness.authorizedExceptions",
        "robustness.authorizedExceptions",
        "knowledgeRobustnessAuthorizedExceptions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-authorized-exemptions",
      category: "exceptions",
      paths: Object.freeze([
        "knowledge.robustness.authorizedExemptions",
        "robustness.authorizedExemptions",
        "knowledgeRobustnessAuthorizedExemptions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-authorized-waivers",
      category: "exceptions",
      paths: Object.freeze([
        "knowledge.robustness.authorizedWaivers",
        "robustness.authorizedWaivers",
        "knowledgeRobustnessAuthorizedWaivers",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-escalation-procedures",
      category: "escalation",
      paths: Object.freeze([
        "knowledge.robustness.escalationProcedures",
        "robustness.escalationProcedures",
        "knowledgeRobustnessEscalationProcedures",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-escalation-criteria",
      category: "escalation",
      paths: Object.freeze([
        "knowledge.robustness.escalationCriteria",
        "robustness.escalationCriteria",
        "knowledgeRobustnessEscalationCriteria",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-escalation-levels",
      category: "escalation",
      paths: Object.freeze([
        "knowledge.robustness.escalationLevels",
        "robustness.escalationLevels",
        "knowledgeRobustnessEscalationLevels",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-escalation-routing",
      category: "escalation",
      paths: Object.freeze([
        "knowledge.robustness.escalationRouting",
        "robustness.escalationRouting",
        "knowledgeRobustnessEscalationRouting",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-by-design",
      category: "design",
      paths: Object.freeze([
        "knowledge.robustness.byDesign",
        "robustness.byDesign",
        "knowledgeRobustnessByDesign",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-by-default",
      category: "design",
      paths: Object.freeze([
        "knowledge.robustness.byDefault",
        "robustness.byDefault",
        "knowledgeRobustnessByDefault",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-metadata-protection",
      category: "design",
      paths: Object.freeze([
        "knowledge.robustness.metadataProtection",
        "robustness.metadataProtection",
        "knowledgeRobustnessMetadataProtection",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-configuration-protection",
      category: "design",
      paths: Object.freeze([
        "knowledge.robustness.configurationProtection",
        "robustness.configurationProtection",
        "knowledgeRobustnessConfigurationProtection",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-policy-protection",
      category: "design",
      paths: Object.freeze([
        "knowledge.robustness.policyProtection",
        "robustness.policyProtection",
        "knowledgeRobustnessPolicyProtection",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-measures",
      category: "status",
      paths: Object.freeze([
        "knowledge.robustness.measures",
        "robustness.measures",
        "knowledgeRobustnessMeasures",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-status",
      category: "status",
      paths: Object.freeze([
        "knowledge.robustness.status",
        "robustness.status",
        "knowledgeRobustnessStatus",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-readiness",
      category: "status",
      paths: Object.freeze([
        "knowledge.robustness.readiness",
        "robustness.readiness",
        "knowledgeRobustnessReadiness",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-monitoring-declarations",
      category: "review",
      paths: Object.freeze([
        "knowledge.robustness.monitoringDeclarations",
        "robustness.monitoringDeclarations",
        "knowledgeRobustnessMonitoringDeclarations",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-review-frequency",
      category: "review",
      paths: Object.freeze([
        "knowledge.robustness.reviewFrequency",
        "robustness.reviewFrequency",
        "knowledgeRobustnessReviewFrequency",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-review-triggers",
      category: "review",
      paths: Object.freeze([
        "knowledge.robustness.reviewTriggers",
        "robustness.reviewTriggers",
        "knowledgeRobustnessReviewTriggers",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-review-criteria",
      category: "review",
      paths: Object.freeze([
        "knowledge.robustness.reviewCriteria",
        "robustness.reviewCriteria",
        "knowledgeRobustnessReviewCriteria",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-review-outcomes",
      category: "review",
      paths: Object.freeze([
        "knowledge.robustness.reviewOutcomes",
        "robustness.reviewOutcomes",
        "knowledgeRobustnessReviewOutcomes",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-missing-requirements",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.missingRequirements",
        "robustness.missingRequirements",
        "knowledgeRobustnessMissingRequirements",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-missing-controls",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.missingControls",
        "robustness.missingControls",
        "knowledgeRobustnessMissingControls",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-missing-ownership",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.missingOwnership",
        "robustness.missingOwnership",
        "knowledgeRobustnessMissingOwnership",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-missing-responsibilities",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.missingResponsibilities",
        "robustness.missingResponsibilities",
        "knowledgeRobustnessMissingResponsibilities",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-missing-authority",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.missingAuthority",
        "robustness.missingAuthority",
        "knowledgeRobustnessMissingAuthority",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-missing-protections",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.missingProtections",
        "robustness.missingProtections",
        "knowledgeRobustnessMissingProtections",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-omissions",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.omissions",
        "robustness.omissions",
        "knowledgeRobustnessOmissions",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-declaration-conflicts",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.declarationConflicts",
        "robustness.declarationConflicts",
        "knowledgeRobustnessDeclarationConflicts",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-declaration-inconsistencies",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.declarationInconsistencies",
        "robustness.declarationInconsistencies",
        "knowledgeRobustnessDeclarationInconsistencies",
      ]),
    }),
    Object.freeze({
      id: "knowledge-robustness-gaps",
      category: "gaps",
      paths: Object.freeze([
        "knowledge.robustness.gaps",
        "robustness.gaps",
        "knowledgeRobustnessGaps",
      ]),
    }),
  ]);

  evaluate({
    metadata = Object.freeze({}),
    configuration = Object.freeze({}),
    policy = Object.freeze({}),
  } = Object.freeze({})) {
    const normalizedInput = this.#normalizeInput({
      metadata,
      configuration,
      policy,
    });

    const declarations =
      AIEnterprisePipelineKnowledgeRobustnessStage
        .ROBUSTNESS_DECLARATION_CATALOG.map((definition) =>
          this.#evaluateDeclaration(definition, normalizedInput),
        );

    const categories = this.#buildCategoryAssessments(declarations);

    const summary = this.#buildSummary(declarations, categories);

    const report = {
      reportType:
        AIEnterprisePipelineKnowledgeRobustnessStage.REPORT_TYPE,

      stage: {
        id: AIEnterprisePipelineKnowledgeRobustnessStage.STAGE_ID,
        domain:
          AIEnterprisePipelineKnowledgeRobustnessStage.STAGE_DOMAIN,
        name: AIEnterprisePipelineKnowledgeRobustnessStage.STAGE_NAME,
        version:
          AIEnterprisePipelineKnowledgeRobustnessStage.STAGE_VERSION,
      },

      scope: {
        domain: "knowledge",
        assessment: "declarative-knowledge-robustness",
        consumedSources: [
          "metadata",
          "configuration",
          "policy",
        ],
        excludedSources: [
          "runtime",
          "metrics",
          "logs",
          "traces",
          "kernel",
          "external-systems",
          "artificial-intelligence-systems",
          "large-language-models",
        ],
      },

      input: {
        metadataDeclared:
          this.#hasDeclaredContent(normalizedInput.metadata),
        configurationDeclared:
          this.#hasDeclaredContent(normalizedInput.configuration),
        policyDeclared:
          this.#hasDeclaredContent(normalizedInput.policy),
      },

      summary,

      categories,

      declarations,

      conclusions: {
        robustnessDeclared: summary.declaredDeclarations > 0,
        robustnessCoverageStatus: summary.coverageStatus,
        robustnessDeclarationStatus: summary.declarationStatus,
        missingDeclarationCount: summary.missingDeclarations,
        conflictingDeclarationCount:
          summary.conflictingDeclarations,
        emptyDeclarationCount: summary.emptyDeclarations,
        knowledgeRobustnessGapsIdentified:
          summary.missingDeclarations > 0 ||
          summary.conflictingDeclarations > 0 ||
          summary.emptyDeclarations > 0,
      },
    };

    return this.#deepFreeze(report);
  }

  #normalizeInput({ metadata, configuration, policy }) {
    return this.#deepFreeze({
      metadata: this.#normalizeRecord(metadata),
      configuration: this.#normalizeRecord(configuration),
      policy: this.#normalizeRecord(policy),
    });
  }

  #normalizeRecord(value) {
    if (!this.#isPlainObject(value)) {
      return {};
    }

    const normalized = {};

    Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .forEach((key) => {
        normalized[key] = this.#cloneDeterministically(value[key]);
      });

    return normalized;
  }

  #cloneDeterministically(value) {
    if (Array.isArray(value)) {
      return value.map((item) =>
        this.#cloneDeterministically(item),
      );
    }

    if (this.#isPlainObject(value)) {
      const cloned = {};

      Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .forEach((key) => {
          cloned[key] = this.#cloneDeterministically(value[key]);
        });

      return cloned;
    }

    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return value;
    }

    return undefined;
  }

  #evaluateDeclaration(definition, normalizedInput) {
    const metadataMatch = this.#resolveFirstDeclaredPath(
      normalizedInput.metadata,
      definition.paths,
    );

    const configurationMatch = this.#resolveFirstDeclaredPath(
      normalizedInput.configuration,
      definition.paths,
    );

    const policyMatch = this.#resolveFirstDeclaredPath(
      normalizedInput.policy,
      definition.paths,
    );

    const sourceMatches = [
      this.#createSourceMatch("metadata", metadataMatch),
      this.#createSourceMatch(
        "configuration",
        configurationMatch,
      ),
      this.#createSourceMatch("policy", policyMatch),
    ];

    const declaredMatches = sourceMatches.filter(
      (match) => match.declared,
    );

    const nonEmptyMatches = declaredMatches.filter(
      (match) => !match.empty,
    );

    const canonicalValues = nonEmptyMatches.map(
      (match) => match.canonicalValue,
    );

    const distinctCanonicalValues = [
      ...new Set(canonicalValues),
    ].sort((left, right) => left.localeCompare(right));

    const declared = declaredMatches.length > 0;
    const empty = declared && nonEmptyMatches.length === 0;
    const conflict = distinctCanonicalValues.length > 1;

    return this.#deepFreeze({
      id: definition.id,
      category: definition.category,
      evaluatedPaths: [...definition.paths],
      declared,
      empty,
      conflict,
      status: this.#resolveDeclarationStatus({
        declared,
        empty,
        conflict,
      }),
      declaredSources: declaredMatches
        .map((match) => match.source)
        .sort((left, right) => left.localeCompare(right)),
      sourceMatches,
    });
  }

  #createSourceMatch(source, resolvedMatch) {
    if (!resolvedMatch.declared) {
      return this.#deepFreeze({
        source,
        declared: false,
        path: null,
        empty: false,
        valueType: null,
        canonicalValue: null,
      });
    }

    const empty = this.#isEmptyDeclaration(resolvedMatch.value);

    return this.#deepFreeze({
      source,
      declared: true,
      path: resolvedMatch.path,
      empty,
      valueType: this.#getValueType(resolvedMatch.value),
      canonicalValue: empty
        ? null
        : this.#canonicalize(resolvedMatch.value),
    });
  }

  #resolveFirstDeclaredPath(record, paths) {
    for (const path of paths) {
      const resolution = this.#resolvePath(record, path);

      if (resolution.declared) {
        return {
          declared: true,
          path,
          value: resolution.value,
        };
      }
    }

    return {
      declared: false,
      path: null,
      value: undefined,
    };
  }

  #resolvePath(record, path) {
    const segments = path.split(".");
    let current = record;

    for (const segment of segments) {
      if (
        !this.#isPlainObject(current) ||
        !Object.prototype.hasOwnProperty.call(current, segment)
      ) {
        return {
          declared: false,
          value: undefined,
        };
      }

      current = current[segment];
    }

    return {
      declared: true,
      value: current,
    };
  }

  #buildCategoryAssessments(declarations) {
    const grouped = declarations.reduce((accumulator, declaration) => {
      if (!accumulator[declaration.category]) {
        accumulator[declaration.category] = [];
      }

      accumulator[declaration.category].push(declaration);

      return accumulator;
    }, {});

    return Object.keys(grouped)
      .sort((left, right) => left.localeCompare(right))
      .map((category) => {
        const categoryDeclarations = grouped[category];

        const totalDeclarations = categoryDeclarations.length;

        const declaredDeclarations = categoryDeclarations.filter(
          (declaration) => declaration.declared,
        ).length;

        const missingDeclarations =
          totalDeclarations - declaredDeclarations;

        const emptyDeclarations = categoryDeclarations.filter(
          (declaration) => declaration.empty,
        ).length;

        const conflictingDeclarations = categoryDeclarations.filter(
          (declaration) => declaration.conflict,
        ).length;

        const coverageRatio =
          totalDeclarations === 0
            ? 0
            : declaredDeclarations / totalDeclarations;

        return this.#deepFreeze({
          category,
          totalDeclarations,
          declaredDeclarations,
          missingDeclarations,
          emptyDeclarations,
          conflictingDeclarations,
          coverageRatio,
          coveragePercentage: this.#toPercentage(coverageRatio),
          status: this.#resolveCategoryStatus({
            totalDeclarations,
            declaredDeclarations,
            emptyDeclarations,
            conflictingDeclarations,
          }),
          declarationIds: categoryDeclarations
            .map((declaration) => declaration.id)
            .sort((left, right) => left.localeCompare(right)),
        });
      });
  }

  #buildSummary(declarations, categories) {
    const totalDeclarations = declarations.length;

    const declaredDeclarations = declarations.filter(
      (declaration) => declaration.declared,
    ).length;

    const missingDeclarations =
      totalDeclarations - declaredDeclarations;

    const emptyDeclarations = declarations.filter(
      (declaration) => declaration.empty,
    ).length;

    const conflictingDeclarations = declarations.filter(
      (declaration) => declaration.conflict,
    ).length;

    const completeDeclarations = declarations.filter(
      (declaration) =>
        declaration.status === "declared-consistent",
    ).length;

    const coverageRatio =
      totalDeclarations === 0
        ? 0
        : declaredDeclarations / totalDeclarations;

    return this.#deepFreeze({
      totalDeclarations,
      declaredDeclarations,
      completeDeclarations,
      missingDeclarations,
      emptyDeclarations,
      conflictingDeclarations,
      categoryCount: categories.length,
      coverageRatio,
      coveragePercentage: this.#toPercentage(coverageRatio),
      coverageStatus: this.#resolveCoverageStatus(coverageRatio),
      declarationStatus: this.#resolveOverallDeclarationStatus({
        totalDeclarations,
        declaredDeclarations,
        emptyDeclarations,
        conflictingDeclarations,
      }),
    });
  }

  #resolveDeclarationStatus({ declared, empty, conflict }) {
    if (!declared) {
      return "not-declared";
    }

    if (empty) {
      return "declared-empty";
    }

    if (conflict) {
      return "declared-conflicting";
    }

    return "declared-consistent";
  }

  #resolveCategoryStatus({
    totalDeclarations,
    declaredDeclarations,
    emptyDeclarations,
    conflictingDeclarations,
  }) {
    if (declaredDeclarations === 0) {
      return "not-declared";
    }

    if (
      declaredDeclarations === totalDeclarations &&
      emptyDeclarations === 0 &&
      conflictingDeclarations === 0
    ) {
      return "fully-declared";
    }

    if (
      emptyDeclarations > 0 ||
      conflictingDeclarations > 0
    ) {
      return "declared-with-gaps";
    }

    return "partially-declared";
  }

  #resolveOverallDeclarationStatus({
    totalDeclarations,
    declaredDeclarations,
    emptyDeclarations,
    conflictingDeclarations,
  }) {
    if (declaredDeclarations === 0) {
      return "not-declared";
    }

    if (
      declaredDeclarations === totalDeclarations &&
      emptyDeclarations === 0 &&
      conflictingDeclarations === 0
    ) {
      return "fully-declared";
    }

    if (
      emptyDeclarations > 0 ||
      conflictingDeclarations > 0
    ) {
      return "declared-with-gaps";
    }

    return "partially-declared";
  }

  #resolveCoverageStatus(coverageRatio) {
    if (coverageRatio === 0) {
      return "none";
    }

    if (coverageRatio < 0.5) {
      return "limited";
    }

    if (coverageRatio < 1) {
      return "partial";
    }

    return "complete";
  }

  #toPercentage(ratio) {
    return Number((ratio * 100).toFixed(2));
  }

  #hasDeclaredContent(record) {
    return Object.keys(record).length > 0;
  }

  #isEmptyDeclaration(value) {
    if (value === null || value === undefined) {
      return true;
    }

    if (typeof value === "string") {
      return value.trim().length === 0;
    }

    if (Array.isArray(value)) {
      return value.length === 0;
    }

    if (this.#isPlainObject(value)) {
      return Object.keys(value).length === 0;
    }

    return false;
  }

  #getValueType(value) {
    if (value === null) {
      return "null";
    }

    if (Array.isArray(value)) {
      return "array";
    }

    return typeof value;
  }

  #canonicalize(value) {
    if (value === null) {
      return "null";
    }

    if (Array.isArray(value)) {
      return `[${value
        .map((item) => this.#canonicalize(item))
        .join(",")}]`;
    }

    if (this.#isPlainObject(value)) {
      const entries = Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .map(
          (key) =>
            `${JSON.stringify(key)}:${this.#canonicalize(
              value[key],
            )}`,
        );

      return `{${entries.join(",")}}`;
    }

    if (typeof value === "string") {
      return JSON.stringify(value.trim());
    }

    if (
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return JSON.stringify(value);
    }

    return "undefined";
  }

  #isPlainObject(value) {
    if (
      value === null ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
  }

  #deepFreeze(value) {
    if (
      value === null ||
      typeof value !== "object" ||
      Object.isFrozen(value)
    ) {
      return value;
    }

    Object.getOwnPropertyNames(value).forEach((propertyName) => {
      const propertyValue = value[propertyName];

      if (
        propertyValue !== null &&
        typeof propertyValue === "object"
      ) {
        this.#deepFreeze(propertyValue);
      }
    });

    return Object.freeze(value);
  }
}