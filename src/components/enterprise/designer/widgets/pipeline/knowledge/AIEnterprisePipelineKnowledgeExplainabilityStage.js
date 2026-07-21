/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Explainability Stage
 *
 * This stage performs an exclusively declarative assessment of the
 * explainability requirements associated with Enterprise Knowledge
 * definitions.
 *
 * Architectural guarantees:
 *
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 * - runtime-independent
 * - orchestration-free
 */

const STAGE_NAME = "AIEnterprisePipelineKnowledgeExplainabilityStage";

const STAGE_DOMAIN = "knowledge";

const STAGE_CAPABILITY = "explainability";

const REPORT_TYPE = "enterprise-knowledge-explainability-report";

const INPUT_SOURCES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const EXPLAINABILITY_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: "explainability-requirements-identification",
    category: "requirements",
    paths: Object.freeze([
      "explainability.requirements.identified",
      "knowledge.explainability.requirements.identified",
      "requirements.explainability.identified",
    ]),
  }),
  Object.freeze({
    id: "explainability-classification",
    category: "classification",
    paths: Object.freeze([
      "explainability.classification",
      "knowledge.explainability.classification",
    ]),
  }),
  Object.freeze({
    id: "explainability-categories",
    category: "classification",
    paths: Object.freeze([
      "explainability.categories",
      "knowledge.explainability.categories",
    ]),
  }),
  Object.freeze({
    id: "explainability-types",
    category: "classification",
    paths: Object.freeze([
      "explainability.types",
      "knowledge.explainability.types",
    ]),
  }),
  Object.freeze({
    id: "explainability-scopes",
    category: "scope",
    paths: Object.freeze([
      "explainability.scopes",
      "knowledge.explainability.scopes",
    ]),
  }),
  Object.freeze({
    id: "explainability-ownership",
    category: "accountability",
    paths: Object.freeze([
      "explainability.ownership",
      "knowledge.explainability.ownership",
    ]),
  }),
  Object.freeze({
    id: "explainability-responsibilities",
    category: "accountability",
    paths: Object.freeze([
      "explainability.responsibilities",
      "knowledge.explainability.responsibilities",
    ]),
  }),
  Object.freeze({
    id: "explainability-accountability",
    category: "accountability",
    paths: Object.freeze([
      "explainability.accountability",
      "knowledge.explainability.accountability",
    ]),
  }),
  Object.freeze({
    id: "explainability-authority",
    category: "accountability",
    paths: Object.freeze([
      "explainability.authority",
      "knowledge.explainability.authority",
    ]),
  }),
  Object.freeze({
    id: "applicable-explainability-policies",
    category: "governance",
    paths: Object.freeze([
      "explainability.applicablePolicies",
      "explainability.policies",
      "knowledge.explainability.applicablePolicies",
    ]),
  }),
  Object.freeze({
    id: "applicable-explainability-standards",
    category: "governance",
    paths: Object.freeze([
      "explainability.applicableStandards",
      "explainability.standards",
      "knowledge.explainability.applicableStandards",
    ]),
  }),
  Object.freeze({
    id: "applicable-explainability-frameworks",
    category: "governance",
    paths: Object.freeze([
      "explainability.applicableFrameworks",
      "explainability.frameworks",
      "knowledge.explainability.applicableFrameworks",
    ]),
  }),
  Object.freeze({
    id: "applicable-explainability-controls",
    category: "controls",
    paths: Object.freeze([
      "explainability.applicableControls",
      "explainability.controls",
      "knowledge.explainability.applicableControls",
    ]),
  }),
  Object.freeze({
    id: "explainability-principles",
    category: "principles",
    paths: Object.freeze([
      "explainability.principles",
      "knowledge.explainability.principles",
    ]),
  }),
  Object.freeze({
    id: "explainability-objectives",
    category: "objectives",
    paths: Object.freeze([
      "explainability.objectives",
      "knowledge.explainability.objectives",
    ]),
  }),
  Object.freeze({
    id: "explainability-criteria",
    category: "criteria",
    paths: Object.freeze([
      "explainability.criteria",
      "knowledge.explainability.criteria",
    ]),
  }),
  Object.freeze({
    id: "explainability-constraints",
    category: "constraints",
    paths: Object.freeze([
      "explainability.constraints",
      "knowledge.explainability.constraints",
    ]),
  }),
  Object.freeze({
    id: "knowledge-definition-description",
    category: "description",
    paths: Object.freeze([
      "explainability.knowledgeDefinitionDescription",
      "knowledge.explainability.definitionDescription",
      "knowledge.description",
    ]),
  }),
  Object.freeze({
    id: "knowledge-purpose-description",
    category: "description",
    paths: Object.freeze([
      "explainability.knowledgePurposeDescription",
      "knowledge.explainability.purposeDescription",
      "knowledge.purpose",
    ]),
  }),
  Object.freeze({
    id: "knowledge-scope-description",
    category: "description",
    paths: Object.freeze([
      "explainability.knowledgeScopeDescription",
      "knowledge.explainability.scopeDescription",
      "knowledge.scope",
    ]),
  }),
  Object.freeze({
    id: "knowledge-context-description",
    category: "description",
    paths: Object.freeze([
      "explainability.knowledgeContextDescription",
      "knowledge.explainability.contextDescription",
      "knowledge.context",
    ]),
  }),
  Object.freeze({
    id: "knowledge-origin-description",
    category: "provenance",
    paths: Object.freeze([
      "explainability.knowledgeOriginDescription",
      "knowledge.explainability.originDescription",
      "knowledge.origin",
    ]),
  }),
  Object.freeze({
    id: "knowledge-source-description",
    category: "provenance",
    paths: Object.freeze([
      "explainability.knowledgeSourceDescription",
      "knowledge.explainability.sourceDescription",
      "knowledge.sources",
    ]),
  }),
  Object.freeze({
    id: "knowledge-provenance-description",
    category: "provenance",
    paths: Object.freeze([
      "explainability.knowledgeProvenanceDescription",
      "knowledge.explainability.provenanceDescription",
      "knowledge.provenance",
    ]),
  }),
  Object.freeze({
    id: "knowledge-lineage-description",
    category: "lineage",
    paths: Object.freeze([
      "explainability.knowledgeLineageDescription",
      "knowledge.explainability.lineageDescription",
      "knowledge.lineage",
    ]),
  }),
  Object.freeze({
    id: "knowledge-transformation-description",
    category: "transformation",
    paths: Object.freeze([
      "explainability.knowledgeTransformationDescription",
      "knowledge.explainability.transformationDescription",
      "knowledge.transformations",
    ]),
  }),
  Object.freeze({
    id: "knowledge-dependency-description",
    category: "dependencies",
    paths: Object.freeze([
      "explainability.knowledgeDependencyDescription",
      "knowledge.explainability.dependencyDescription",
      "knowledge.dependencies",
    ]),
  }),
  Object.freeze({
    id: "knowledge-relationship-description",
    category: "relationships",
    paths: Object.freeze([
      "explainability.knowledgeRelationshipDescription",
      "knowledge.explainability.relationshipDescription",
      "knowledge.relationships",
    ]),
  }),
  Object.freeze({
    id: "knowledge-assumption-description",
    category: "assumptions",
    paths: Object.freeze([
      "explainability.knowledgeAssumptionDescription",
      "knowledge.explainability.assumptionDescription",
      "knowledge.assumptions",
    ]),
  }),
  Object.freeze({
    id: "knowledge-limitation-description",
    category: "limitations",
    paths: Object.freeze([
      "explainability.knowledgeLimitationDescription",
      "knowledge.explainability.limitationDescription",
      "knowledge.limitations",
    ]),
  }),
  Object.freeze({
    id: "knowledge-constraint-description",
    category: "constraints",
    paths: Object.freeze([
      "explainability.knowledgeConstraintDescription",
      "knowledge.explainability.constraintDescription",
      "knowledge.constraints",
    ]),
  }),
  Object.freeze({
    id: "knowledge-uncertainty-description",
    category: "uncertainty",
    paths: Object.freeze([
      "explainability.knowledgeUncertaintyDescription",
      "knowledge.explainability.uncertaintyDescription",
      "knowledge.uncertainty",
    ]),
  }),
  Object.freeze({
    id: "knowledge-confidence-description",
    category: "confidence",
    paths: Object.freeze([
      "explainability.knowledgeConfidenceDescription",
      "knowledge.explainability.confidenceDescription",
      "knowledge.confidence",
    ]),
  }),
  Object.freeze({
    id: "knowledge-quality-description",
    category: "quality",
    paths: Object.freeze([
      "explainability.knowledgeQualityDescription",
      "knowledge.explainability.qualityDescription",
      "knowledge.quality",
    ]),
  }),
  Object.freeze({
    id: "knowledge-validity-description",
    category: "validity",
    paths: Object.freeze([
      "explainability.knowledgeValidityDescription",
      "knowledge.explainability.validityDescription",
      "knowledge.validity",
    ]),
  }),
  Object.freeze({
    id: "knowledge-applicability-description",
    category: "applicability",
    paths: Object.freeze([
      "explainability.knowledgeApplicabilityDescription",
      "knowledge.explainability.applicabilityDescription",
      "knowledge.applicability",
    ]),
  }),
  Object.freeze({
    id: "knowledge-interpretation-guidance",
    category: "interpretation",
    paths: Object.freeze([
      "explainability.interpretationGuidance",
      "knowledge.explainability.interpretationGuidance",
      "knowledge.interpretationGuidance",
    ]),
  }),
  Object.freeze({
    id: "knowledge-usage-guidance",
    category: "usage",
    paths: Object.freeze([
      "explainability.usageGuidance",
      "knowledge.explainability.usageGuidance",
      "knowledge.usageGuidance",
    ]),
  }),
  Object.freeze({
    id: "knowledge-consumer-guidance",
    category: "stakeholders",
    paths: Object.freeze([
      "explainability.consumerGuidance",
      "knowledge.explainability.consumerGuidance",
    ]),
  }),
  Object.freeze({
    id: "stakeholder-specific-explanations",
    category: "stakeholders",
    paths: Object.freeze([
      "explainability.stakeholderSpecificExplanations",
      "knowledge.explainability.stakeholderSpecificExplanations",
    ]),
  }),
  Object.freeze({
    id: "audience-identification",
    category: "audience",
    paths: Object.freeze([
      "explainability.audiences",
      "explainability.audienceIdentification",
      "knowledge.explainability.audiences",
    ]),
  }),
  Object.freeze({
    id: "audience-appropriate-language",
    category: "audience",
    paths: Object.freeze([
      "explainability.audienceAppropriateLanguage",
      "knowledge.explainability.audienceAppropriateLanguage",
    ]),
  }),
  Object.freeze({
    id: "explanation-levels",
    category: "explanation",
    paths: Object.freeze([
      "explainability.explanationLevels",
      "knowledge.explainability.explanationLevels",
    ]),
  }),
  Object.freeze({
    id: "explanation-formats",
    category: "explanation",
    paths: Object.freeze([
      "explainability.explanationFormats",
      "knowledge.explainability.explanationFormats",
    ]),
  }),
  Object.freeze({
    id: "explanation-structures",
    category: "explanation",
    paths: Object.freeze([
      "explainability.explanationStructures",
      "knowledge.explainability.explanationStructures",
    ]),
  }),
  Object.freeze({
    id: "explanation-content",
    category: "explanation",
    paths: Object.freeze([
      "explainability.explanationContent",
      "knowledge.explainability.explanationContent",
    ]),
  }),
  Object.freeze({
    id: "explanation-completeness",
    category: "quality",
    paths: Object.freeze([
      "explainability.explanationCompleteness",
      "knowledge.explainability.explanationCompleteness",
    ]),
  }),
  Object.freeze({
    id: "explanation-correctness",
    category: "quality",
    paths: Object.freeze([
      "explainability.explanationCorrectness",
      "knowledge.explainability.explanationCorrectness",
    ]),
  }),
  Object.freeze({
    id: "explanation-consistency",
    category: "quality",
    paths: Object.freeze([
      "explainability.explanationConsistency",
      "knowledge.explainability.explanationConsistency",
    ]),
  }),
  Object.freeze({
    id: "explanation-clarity",
    category: "quality",
    paths: Object.freeze([
      "explainability.explanationClarity",
      "knowledge.explainability.explanationClarity",
    ]),
  }),
  Object.freeze({
    id: "explanation-understandability",
    category: "quality",
    paths: Object.freeze([
      "explainability.explanationUnderstandability",
      "knowledge.explainability.explanationUnderstandability",
    ]),
  }),
  Object.freeze({
    id: "explanation-relevance",
    category: "quality",
    paths: Object.freeze([
      "explainability.explanationRelevance",
      "knowledge.explainability.explanationRelevance",
    ]),
  }),
  Object.freeze({
    id: "explanation-specificity",
    category: "quality",
    paths: Object.freeze([
      "explainability.explanationSpecificity",
      "knowledge.explainability.explanationSpecificity",
    ]),
  }),
  Object.freeze({
    id: "explanation-accessibility",
    category: "accessibility",
    paths: Object.freeze([
      "explainability.explanationAccessibility",
      "knowledge.explainability.explanationAccessibility",
    ]),
  }),
  Object.freeze({
    id: "explanation-traceability",
    category: "traceability",
    paths: Object.freeze([
      "explainability.explanationTraceability",
      "knowledge.explainability.explanationTraceability",
    ]),
  }),
  Object.freeze({
    id: "explanation-verifiability",
    category: "verification",
    paths: Object.freeze([
      "explainability.explanationVerifiability",
      "knowledge.explainability.explanationVerifiability",
    ]),
  }),
  Object.freeze({
    id: "explanation-reviewability",
    category: "review",
    paths: Object.freeze([
      "explainability.explanationReviewability",
      "knowledge.explainability.explanationReviewability",
    ]),
  }),
  Object.freeze({
    id: "explanation-auditability",
    category: "audit",
    paths: Object.freeze([
      "explainability.explanationAuditability",
      "knowledge.explainability.explanationAuditability",
    ]),
  }),
  Object.freeze({
    id: "decision-rationale-description",
    category: "rationale",
    paths: Object.freeze([
      "explainability.decisionRationaleDescription",
      "knowledge.explainability.decisionRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "selection-rationale-description",
    category: "rationale",
    paths: Object.freeze([
      "explainability.selectionRationaleDescription",
      "knowledge.explainability.selectionRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "exclusion-rationale-description",
    category: "rationale",
    paths: Object.freeze([
      "explainability.exclusionRationaleDescription",
      "knowledge.explainability.exclusionRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "prioritization-rationale-description",
    category: "rationale",
    paths: Object.freeze([
      "explainability.prioritizationRationaleDescription",
      "knowledge.explainability.prioritizationRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "classification-rationale-description",
    category: "rationale",
    paths: Object.freeze([
      "explainability.classificationRationaleDescription",
      "knowledge.explainability.classificationRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "exception-rationale-description",
    category: "exceptions",
    paths: Object.freeze([
      "explainability.exceptionRationaleDescription",
      "knowledge.explainability.exceptionRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "exemption-rationale-description",
    category: "exceptions",
    paths: Object.freeze([
      "explainability.exemptionRationaleDescription",
      "knowledge.explainability.exemptionRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "derogation-rationale-description",
    category: "exceptions",
    paths: Object.freeze([
      "explainability.derogationRationaleDescription",
      "knowledge.explainability.derogationRationaleDescription",
    ]),
  }),
  Object.freeze({
    id: "counterfactual-explanations-declared",
    category: "explanation",
    paths: Object.freeze([
      "explainability.counterfactualExplanations",
      "knowledge.explainability.counterfactualExplanations",
    ]),
  }),
  Object.freeze({
    id: "alternative-explanations-declared",
    category: "explanation",
    paths: Object.freeze([
      "explainability.alternativeExplanations",
      "knowledge.explainability.alternativeExplanations",
    ]),
  }),
  Object.freeze({
    id: "causal-explanations-declared",
    category: "explanation",
    paths: Object.freeze([
      "explainability.causalExplanations",
      "knowledge.explainability.causalExplanations",
    ]),
  }),
  Object.freeze({
    id: "factor-contribution-description",
    category: "factors",
    paths: Object.freeze([
      "explainability.factorContributionDescription",
      "knowledge.explainability.factorContributionDescription",
    ]),
  }),
  Object.freeze({
    id: "factor-importance-description",
    category: "factors",
    paths: Object.freeze([
      "explainability.factorImportanceDescription",
      "knowledge.explainability.factorImportanceDescription",
    ]),
  }),
  Object.freeze({
    id: "factor-interaction-description",
    category: "factors",
    paths: Object.freeze([
      "explainability.factorInteractionDescription",
      "knowledge.explainability.factorInteractionDescription",
    ]),
  }),
  Object.freeze({
    id: "explainability-by-design",
    category: "design",
    paths: Object.freeze([
      "explainability.byDesign",
      "knowledge.explainability.byDesign",
    ]),
  }),
  Object.freeze({
    id: "explainability-by-default",
    category: "design",
    paths: Object.freeze([
      "explainability.byDefault",
      "knowledge.explainability.byDefault",
    ]),
  }),
  Object.freeze({
    id: "metadata-explainability-protection",
    category: "protection",
    paths: Object.freeze([
      "explainability.protections.metadata",
      "knowledge.explainability.protections.metadata",
    ]),
  }),
  Object.freeze({
    id: "configuration-explainability-protection",
    category: "protection",
    paths: Object.freeze([
      "explainability.protections.configuration",
      "knowledge.explainability.protections.configuration",
    ]),
  }),
  Object.freeze({
    id: "policy-explainability-protection",
    category: "protection",
    paths: Object.freeze([
      "explainability.protections.policy",
      "knowledge.explainability.protections.policy",
    ]),
  }),
  Object.freeze({
    id: "preventive-explainability-controls",
    category: "controls",
    paths: Object.freeze([
      "explainability.controls.preventive",
      "knowledge.explainability.controls.preventive",
    ]),
  }),
  Object.freeze({
    id: "protective-explainability-controls",
    category: "controls",
    paths: Object.freeze([
      "explainability.controls.protective",
      "knowledge.explainability.controls.protective",
    ]),
  }),
  Object.freeze({
    id: "detective-explainability-controls",
    category: "controls",
    paths: Object.freeze([
      "explainability.controls.detective",
      "knowledge.explainability.controls.detective",
    ]),
  }),
  Object.freeze({
    id: "corrective-explainability-controls",
    category: "controls",
    paths: Object.freeze([
      "explainability.controls.corrective",
      "knowledge.explainability.controls.corrective",
    ]),
  }),
  Object.freeze({
    id: "explainability-measures",
    category: "measures",
    paths: Object.freeze([
      "explainability.measures",
      "knowledge.explainability.measures",
    ]),
  }),
  Object.freeze({
    id: "authorized-explainability-exceptions",
    category: "exceptions",
    paths: Object.freeze([
      "explainability.authorizedExceptions",
      "knowledge.explainability.authorizedExceptions",
    ]),
  }),
  Object.freeze({
    id: "authorized-explainability-exemptions",
    category: "exceptions",
    paths: Object.freeze([
      "explainability.authorizedExemptions",
      "knowledge.explainability.authorizedExemptions",
    ]),
  }),
  Object.freeze({
    id: "authorized-explainability-derogations",
    category: "exceptions",
    paths: Object.freeze([
      "explainability.authorizedDerogations",
      "knowledge.explainability.authorizedDerogations",
    ]),
  }),
  Object.freeze({
    id: "explainability-statuses",
    category: "status",
    paths: Object.freeze([
      "explainability.statuses",
      "explainability.status",
      "knowledge.explainability.statuses",
    ]),
  }),
  Object.freeze({
    id: "missing-explainability-requirements",
    category: "gaps",
    paths: Object.freeze([
      "explainability.gaps.missingRequirements",
      "knowledge.explainability.gaps.missingRequirements",
    ]),
  }),
  Object.freeze({
    id: "missing-explainability-controls",
    category: "gaps",
    paths: Object.freeze([
      "explainability.gaps.missingControls",
      "knowledge.explainability.gaps.missingControls",
    ]),
  }),
  Object.freeze({
    id: "missing-explainability-ownership",
    category: "gaps",
    paths: Object.freeze([
      "explainability.gaps.missingOwnership",
      "knowledge.explainability.gaps.missingOwnership",
    ]),
  }),
  Object.freeze({
    id: "missing-explainability-protections",
    category: "gaps",
    paths: Object.freeze([
      "explainability.gaps.missingProtections",
      "knowledge.explainability.gaps.missingProtections",
    ]),
  }),
  Object.freeze({
    id: "explainability-omissions",
    category: "gaps",
    paths: Object.freeze([
      "explainability.gaps.omissions",
      "knowledge.explainability.gaps.omissions",
    ]),
  }),
  Object.freeze({
    id: "explainability-declarative-conflicts",
    category: "conflicts",
    paths: Object.freeze([
      "explainability.conflicts",
      "knowledge.explainability.conflicts",
    ]),
  }),
  Object.freeze({
    id: "explainability-declarative-inconsistencies",
    category: "inconsistencies",
    paths: Object.freeze([
      "explainability.inconsistencies",
      "knowledge.explainability.inconsistencies",
    ]),
  }),
  Object.freeze({
    id: "explainability-gaps",
    category: "gaps",
    paths: Object.freeze([
      "explainability.gaps",
      "knowledge.explainability.gaps",
    ]),
  }),
]);

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const cloneImmutableValue = (value) => {
  if (Array.isArray(value)) {
    return Object.freeze(value.map((entry) => cloneImmutableValue(entry)));
  }

  if (isObject(value)) {
    return Object.freeze(
      Object.keys(value)
        .sort()
        .reduce((accumulator, key) => {
          accumulator[key] = cloneImmutableValue(value[key]);
          return accumulator;
        }, {})
    );
  }

  return value;
};

const deepFreeze = (value) => {
  if (!isObject(value) && !Array.isArray(value)) {
    return value;
  }

  Object.keys(value).forEach((key) => {
    const nestedValue = value[key];

    if (
      (isObject(nestedValue) || Array.isArray(nestedValue)) &&
      !Object.isFrozen(nestedValue)
    ) {
      deepFreeze(nestedValue);
    }
  });

  return Object.freeze(value);
};

const normalizeSource = (source) =>
  isObject(source) ? cloneImmutableValue(source) : Object.freeze({});

const readPath = (source, path) => {
  const segments = path.split(".");
  let currentValue = source;

  for (const segment of segments) {
    if (
      currentValue === null ||
      currentValue === undefined ||
      (!isObject(currentValue) && !Array.isArray(currentValue)) ||
      !Object.prototype.hasOwnProperty.call(currentValue, segment)
    ) {
      return Object.freeze({
        declared: false,
        value: undefined,
      });
    }

    currentValue = currentValue[segment];
  }

  return Object.freeze({
    declared: true,
    value: currentValue,
  });
};

const hasDeclarativeContent = (value) => {
  if (value === undefined || value === null) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isObject(value)) {
    return Object.keys(value).length > 0;
  }

  return true;
};

const evaluateRequirementAgainstSource = (sourceName, source, requirement) => {
  for (const path of requirement.paths) {
    const result = readPath(source, path);

    if (result.declared && hasDeclarativeContent(result.value)) {
      return deepFreeze({
        source: sourceName,
        path,
        declared: true,
        value: cloneImmutableValue(result.value),
      });
    }
  }

  return deepFreeze({
    source: sourceName,
    path: null,
    declared: false,
    value: null,
  });
};

const evaluateRequirement = (requirement, sources) => {
  const declarations = INPUT_SOURCES.map((sourceName) =>
    evaluateRequirementAgainstSource(
      sourceName,
      sources[sourceName],
      requirement
    )
  );

  const declaredSources = declarations
    .filter((declaration) => declaration.declared)
    .map((declaration) => declaration.source);

  return deepFreeze({
    id: requirement.id,
    category: requirement.category,
    declared: declaredSources.length > 0,
    declaredSources: Object.freeze(declaredSources),
    declarations: Object.freeze(declarations),
  });
};

const buildCategorySummary = (assessments) => {
  const categoryAccumulator = assessments.reduce((accumulator, assessment) => {
    if (!Object.prototype.hasOwnProperty.call(accumulator, assessment.category)) {
      accumulator[assessment.category] = {
        category: assessment.category,
        total: 0,
        declared: 0,
        missing: 0,
      };
    }

    accumulator[assessment.category].total += 1;

    if (assessment.declared) {
      accumulator[assessment.category].declared += 1;
    } else {
      accumulator[assessment.category].missing += 1;
    }

    return accumulator;
  }, {});

  return Object.freeze(
    Object.keys(categoryAccumulator)
      .sort()
      .map((category) => deepFreeze(categoryAccumulator[category]))
  );
};

const buildSourceSummary = (assessments) =>
  Object.freeze(
    INPUT_SOURCES.map((sourceName) => {
      const declared = assessments.filter((assessment) =>
        assessment.declaredSources.includes(sourceName)
      ).length;

      return deepFreeze({
        source: sourceName,
        declared,
        undeclared: assessments.length - declared,
        total: assessments.length,
      });
    })
  );

const buildSummary = (assessments) => {
  const declared = assessments.filter(
    (assessment) => assessment.declared
  ).length;

  const missing = assessments.length - declared;

  return deepFreeze({
    totalRequirements: assessments.length,
    declaredRequirements: declared,
    missingRequirements: missing,
    fullyDeclared: missing === 0,
    partiallyDeclared: declared > 0 && missing > 0,
    undeclared: declared === 0,
  });
};

const buildFindings = (assessments) =>
  Object.freeze(
    assessments
      .filter((assessment) => !assessment.declared)
      .map((assessment) =>
        deepFreeze({
          type: "missing-declarative-explainability-requirement",
          requirementId: assessment.id,
          category: assessment.category,
          severity: "declarative-gap",
        })
      )
  );

const buildInputDescriptor = (sources) =>
  deepFreeze({
    acceptedSources: INPUT_SOURCES,
    suppliedSources: Object.freeze(
      INPUT_SOURCES.filter(
        (sourceName) => Object.keys(sources[sourceName]).length > 0
      )
    ),
  });

export class AIEnterprisePipelineKnowledgeExplainabilityStage {
  execute({
    metadata = {},
    configuration = {},
    policy = {},
  } = {}) {
    const sources = deepFreeze({
      metadata: normalizeSource(metadata),
      configuration: normalizeSource(configuration),
      policy: normalizeSource(policy),
    });

    const assessments = Object.freeze(
      EXPLAINABILITY_REQUIREMENTS.map((requirement) =>
        evaluateRequirement(requirement, sources)
      )
    );

    const report = {
      reportType: REPORT_TYPE,
      stage: deepFreeze({
        name: STAGE_NAME,
        domain: STAGE_DOMAIN,
        capability: STAGE_CAPABILITY,
      }),
      input: buildInputDescriptor(sources),
      summary: buildSummary(assessments),
      sourceSummary: buildSourceSummary(assessments),
      categorySummary: buildCategorySummary(assessments),
      assessments,
      findings: buildFindings(assessments),
    };

    return deepFreeze(report);
  }
}