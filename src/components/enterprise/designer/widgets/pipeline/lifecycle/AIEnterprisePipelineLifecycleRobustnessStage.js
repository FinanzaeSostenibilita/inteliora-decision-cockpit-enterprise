/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Robustness Stage
 *
 * Declarative Enterprise stage responsible for evaluating the declared
 * robustness posture of a Lifecycle pipeline subject.
 *
 * Architectural properties:
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-aware;
 * - registry-aware;
 * - governance-aware;
 * - compliance-aware;
 * - security-aware;
 * - transparency-aware;
 * - accountability-aware;
 * - human-oversight-aware;
 * - safety-aware;
 * - robustness-aware.
 *
 * This module:
 * - does not execute runtime controls;
 * - does not mutate the supplied input;
 * - does not activate remediation, fallback, recovery or fail-safe mechanisms;
 * - does not execute robustness tests;
 * - does not approve residual risks;
 * - does not assign authorities;
 * - does not modify registries;
 * - does not access external sources;
 * - does not access the Enterprise Kernel.
 */

const STAGE_ID = "inteliora.enterprise.pipeline.lifecycle.robustness";
const STAGE_NAME = "AIEnterprisePipelineLifecycleRobustnessStage";
const STAGE_DOMAIN = "lifecycle";
const STAGE_CAPABILITY = "robustness";
const STAGE_VERSION = "2.0.0";
const STAGE_SCHEMA_VERSION = "2.0.0";

const DEFAULT_CONFIGURATION = {
  enabled: true,
  strictMode: true,
  requireExplicitDeclarations: true,
  requireApplicablePolicies: true,
  requireApplicableStandards: true,
  requireAcceptanceAuthority: true,
  requireResidualRiskAcceptance: true,
  requireEvidence: true,
  requireTestCoverage: true,
  requireAcceptanceCriteria: true,
  requireAlignment: true,
  minimumCoveragePercentage: 100,
  acceptedDeclarationStates: [
    "declared",
    "defined",
    "documented",
    "verified",
    "validated",
    "approved",
    "accepted",
    "applicable",
    "implemented",
    "satisfied",
    "complete",
  ],
  acceptedRobustnessStates: [
    "declared",
    "assessed",
    "verified",
    "validated",
    "approved",
    "accepted",
    "robust",
  ],
  acceptedAlignmentStates: [
    "aligned",
    "verified",
    "validated",
    "approved",
    "satisfied",
  ],
  acceptedRiskStates: [
    "identified",
    "assessed",
    "treated",
    "accepted",
    "approved",
    "closed",
  ],
  acceptedExceptionStates: [
    "not-applicable",
    "declared",
    "approved",
    "accepted",
    "expired",
    "closed",
  ],
};

const DECLARATION_DEFINITIONS = [
  {
    key: "metadata",
    label: "Robustness metadata",
    category: "foundation",
    required: true,
  },
  {
    key: "scope",
    label: "Robustness scope",
    category: "foundation",
    required: true,
  },
  {
    key: "classification",
    label: "Robustness classification",
    category: "foundation",
    required: true,
  },
  {
    key: "posture",
    label: "Declared robustness posture",
    category: "foundation",
    required: true,
  },
  {
    key: "applicablePolicies",
    label: "Applicable robustness policies",
    category: "policy",
    required: true,
  },
  {
    key: "applicableStandards",
    label: "Applicable robustness standards",
    category: "policy",
    required: true,
  },
  {
    key: "requirements",
    label: "Robustness requirements",
    category: "requirements",
    required: true,
  },
  {
    key: "objectives",
    label: "Robustness objectives",
    category: "requirements",
    required: true,
  },
  {
    key: "criteria",
    label: "Robustness criteria",
    category: "requirements",
    required: true,
  },
  {
    key: "constraints",
    label: "Robustness constraints",
    category: "requirements",
    required: true,
  },
  {
    key: "assumptions",
    label: "Declared assumptions",
    category: "context",
    required: true,
  },
  {
    key: "dependencies",
    label: "Declared dependencies",
    category: "context",
    required: true,
  },
  {
    key: "operatingConditions",
    label: "Declared operating conditions",
    category: "context",
    required: true,
  },
  {
    key: "nominalConditions",
    label: "Nominal conditions",
    category: "conditions",
    required: true,
  },
  {
    key: "degradedConditions",
    label: "Degraded conditions",
    category: "conditions",
    required: true,
  },
  {
    key: "adverseConditions",
    label: "Adverse conditions",
    category: "conditions",
    required: true,
  },
  {
    key: "expectedPerturbations",
    label: "Expected perturbations",
    category: "conditions",
    required: true,
  },
  {
    key: "expectedVariations",
    label: "Expected variations",
    category: "conditions",
    required: true,
  },
  {
    key: "declaredUncertainties",
    label: "Declared uncertainties",
    category: "conditions",
    required: true,
  },
  {
    key: "declaredTolerances",
    label: "Declared tolerances",
    category: "thresholds",
    required: true,
  },
  {
    key: "declaredLimits",
    label: "Declared limits",
    category: "thresholds",
    required: true,
  },
  {
    key: "thresholds",
    label: "Robustness thresholds",
    category: "thresholds",
    required: true,
  },
  {
    key: "margins",
    label: "Robustness margins",
    category: "thresholds",
    required: true,
  },
  {
    key: "inputRobustness",
    label: "Input robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "dataRobustness",
    label: "Data robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "configurationRobustness",
    label: "Configuration robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "policyRobustness",
    label: "Policy robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "modelRobustness",
    label: "Model robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "decisionRobustness",
    label: "Decision robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "processRobustness",
    label: "Process robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "integrationRobustness",
    label: "Integration robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "dependencyRobustness",
    label: "Dependency robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "assetRobustness",
    label: "Asset robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "interfaceRobustness",
    label: "Interface robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "outputRobustness",
    label: "Output robustness",
    category: "subject-robustness",
    required: true,
  },
  {
    key: "missingDataRobustness",
    label: "Robustness against missing data",
    category: "data-conditions",
    required: true,
  },
  {
    key: "incompleteDataRobustness",
    label: "Robustness against incomplete data",
    category: "data-conditions",
    required: true,
  },
  {
    key: "inconsistentDataRobustness",
    label: "Robustness against inconsistent data",
    category: "data-conditions",
    required: true,
  },
  {
    key: "anomalousDataRobustness",
    label: "Robustness against anomalous data",
    category: "data-conditions",
    required: true,
  },
  {
    key: "unexpectedInputRobustness",
    label: "Robustness against unexpected inputs",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "declaredErrorRobustness",
    label: "Robustness against declared errors",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "declaredFailureRobustness",
    label: "Robustness against declared failures",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "perturbationRobustness",
    label: "Robustness against perturbations",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "changeRobustness",
    label: "Robustness against changes",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "declaredDriftRobustness",
    label: "Robustness against declared drift",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "degradedDependencyRobustness",
    label: "Robustness against degraded dependencies",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "declaredUnavailabilityRobustness",
    label: "Robustness against declared unavailability",
    category: "failure-conditions",
    required: true,
  },
  {
    key: "nominalScenarios",
    label: "Nominal scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "degradedScenarios",
    label: "Degraded scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "adverseScenarios",
    label: "Adverse scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "boundaryScenarios",
    label: "Boundary scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "exceptionalScenarios",
    label: "Exceptional scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "errorScenarios",
    label: "Error scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "failureScenarios",
    label: "Failure scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "recoveryScenarios",
    label: "Recovery scenarios",
    category: "scenarios",
    required: true,
  },
  {
    key: "preventiveControls",
    label: "Declared preventive controls",
    category: "controls",
    required: true,
  },
  {
    key: "protectiveControls",
    label: "Declared protective controls",
    category: "controls",
    required: true,
  },
  {
    key: "detectiveControls",
    label: "Declared detective controls",
    category: "controls",
    required: true,
  },
  {
    key: "correctiveControls",
    label: "Declared corrective controls",
    category: "controls",
    required: true,
  },
  {
    key: "containmentStrategies",
    label: "Declared containment strategies",
    category: "strategies",
    required: true,
  },
  {
    key: "controlledDegradationStrategies",
    label: "Controlled degradation strategies",
    category: "strategies",
    required: true,
  },
  {
    key: "fallbackStrategies",
    label: "Declared fallback strategies",
    category: "strategies",
    required: true,
  },
  {
    key: "recoveryStrategies",
    label: "Declared recovery strategies",
    category: "strategies",
    required: true,
  },
  {
    key: "failSafeMechanisms",
    label: "Declared fail-safe mechanisms",
    category: "strategies",
    required: true,
  },
  {
    key: "declaredSafeState",
    label: "Declared safe state",
    category: "assurance",
    required: true,
  },
  {
    key: "continuity",
    label: "Declared continuity",
    category: "assurance",
    required: true,
  },
  {
    key: "stability",
    label: "Declared stability",
    category: "assurance",
    required: true,
  },
  {
    key: "consistency",
    label: "Declared consistency",
    category: "assurance",
    required: true,
  },
  {
    key: "integrity",
    label: "Declared integrity",
    category: "assurance",
    required: true,
  },
  {
    key: "minimumPerformance",
    label: "Declared minimum performance",
    category: "minimum-service",
    required: true,
  },
  {
    key: "minimumQuality",
    label: "Declared minimum quality",
    category: "minimum-service",
    required: true,
  },
  {
    key: "minimumServiceLevels",
    label: "Declared minimum service levels",
    category: "minimum-service",
    required: true,
  },
  {
    key: "declaredTests",
    label: "Declared robustness tests",
    category: "verification",
    required: true,
  },
  {
    key: "evidence",
    label: "Robustness evidence",
    category: "verification",
    required: true,
  },
  {
    key: "testCoverage",
    label: "Test coverage",
    category: "verification",
    required: true,
  },
  {
    key: "acceptanceCriteria",
    label: "Acceptance criteria",
    category: "verification",
    required: true,
  },
  {
    key: "declaredResults",
    label: "Declared results",
    category: "verification",
    required: true,
  },
  {
    key: "knownLimitations",
    label: "Known limitations",
    category: "limitations",
    required: true,
  },
  {
    key: "gaps",
    label: "Robustness gaps",
    category: "limitations",
    required: true,
  },
  {
    key: "risks",
    label: "Robustness risks",
    category: "risk",
    required: true,
  },
  {
    key: "residualRisks",
    label: "Residual risks",
    category: "risk",
    required: true,
  },
  {
    key: "residualRiskAcceptance",
    label: "Residual risk acceptance",
    category: "risk",
    required: true,
  },
  {
    key: "acceptanceAuthority",
    label: "Acceptance authority",
    category: "risk",
    required: true,
  },
  {
    key: "exceptions",
    label: "Exceptions",
    category: "governance",
    required: true,
  },
  {
    key: "waivers",
    label: "Waivers",
    category: "governance",
    required: true,
  },
  {
    key: "conflicts",
    label: "Conflicts",
    category: "governance",
    required: true,
  },
  {
    key: "deadlines",
    label: "Deadlines",
    category: "lifecycle",
    required: true,
  },
  {
    key: "validity",
    label: "Validity",
    category: "lifecycle",
    required: true,
  },
  {
    key: "versioning",
    label: "Versioning",
    category: "lifecycle",
    required: true,
  },
  {
    key: "status",
    label: "Robustness status",
    category: "lifecycle",
    required: true,
  },
  {
    key: "declaredActions",
    label: "Declared actions",
    category: "response",
    required: true,
  },
  {
    key: "declaredEscalations",
    label: "Declared escalations",
    category: "response",
    required: true,
  },
];

const ALIGNMENT_DEFINITIONS = [
  {
    key: "registry",
    label: "Registry",
  },
  {
    key: "governance",
    label: "Governance",
  },
  {
    key: "compliance",
    label: "Compliance",
  },
  {
    key: "security",
    label: "Security",
  },
  {
    key: "transparency",
    label: "Transparency",
  },
  {
    key: "accountability",
    label: "Accountability",
  },
  {
    key: "humanOversight",
    label: "Human Oversight",
  },
  {
    key: "safety",
    label: "Safety",
  },
  {
    key: "robustness",
    label: "Robustness",
  },
];

const PROHIBITED_RUNTIME_CAPABILITIES = [
  "inputMutation",
  "dataMutation",
  "configurationMutation",
  "policyMutation",
  "modelMutation",
  "decisionMutation",
  "processMutation",
  "integrationMutation",
  "dependencyMutation",
  "assetMutation",
  "interfaceMutation",
  "outputMutation",
  "runtimeControlExecution",
  "runtimeTestExecution",
  "workflowExecution",
  "remediationExecution",
  "fallbackActivation",
  "recoveryActivation",
  "failSafeActivation",
  "operationalStateChange",
  "authorityAssignment",
  "residualRiskApproval",
  "runtimeEscalation",
  "notificationDispatch",
  "registryMutation",
  "externalSourceAccess",
  "kernelAccess",
];

const isPlainObject = (value) => {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
};

const isMeaningfulString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const normalizeString = (value) =>
  isMeaningfulString(value) ? value.trim() : null;

const normalizeState = (value) => {
  const normalizedValue = normalizeString(value);

  return normalizedValue === null ? null : normalizedValue.toLowerCase();
};

const stableClone = (value, visited = new WeakSet()) => {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (typeof value === "undefined") {
    return null;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (typeof value === "symbol" || typeof value === "function") {
    return null;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  if (typeof value === "object") {
    if (visited.has(value)) {
      return "[CircularReference]";
    }

    visited.add(value);
  }

  if (Array.isArray(value)) {
    const clonedArray = value.map((item) => stableClone(item, visited));
    visited.delete(value);

    return clonedArray;
  }

  if (isPlainObject(value)) {
    const clonedObject = {};

    Object.keys(value)
      .sort()
      .forEach((key) => {
        clonedObject[key] = stableClone(value[key], visited);
      });

    visited.delete(value);

    return clonedObject;
  }

  if (typeof value === "object") {
    visited.delete(value);

    return String(value);
  }

  return null;
};

const deepFreeze = (value, visited = new WeakSet()) => {
  if (
    value === null ||
    (typeof value !== "object" && typeof value !== "function")
  ) {
    return value;
  }

  if (visited.has(value)) {
    return value;
  }

  visited.add(value);

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key], visited);
  });

  return Object.freeze(value);
};

const mergeConfiguration = (configuration) => {
  const safeConfiguration = isPlainObject(configuration) ? configuration : {};

  const mergedConfiguration = {
    ...DEFAULT_CONFIGURATION,
    ...stableClone(safeConfiguration),
  };

  const normalizedAcceptedDeclarationStates = Array.isArray(
    mergedConfiguration.acceptedDeclarationStates,
  )
    ? mergedConfiguration.acceptedDeclarationStates
        .map(normalizeState)
        .filter(Boolean)
    : [...DEFAULT_CONFIGURATION.acceptedDeclarationStates];

  const normalizedAcceptedRobustnessStates = Array.isArray(
    mergedConfiguration.acceptedRobustnessStates,
  )
    ? mergedConfiguration.acceptedRobustnessStates
        .map(normalizeState)
        .filter(Boolean)
    : [...DEFAULT_CONFIGURATION.acceptedRobustnessStates];

  const normalizedAcceptedAlignmentStates = Array.isArray(
    mergedConfiguration.acceptedAlignmentStates,
  )
    ? mergedConfiguration.acceptedAlignmentStates
        .map(normalizeState)
        .filter(Boolean)
    : [...DEFAULT_CONFIGURATION.acceptedAlignmentStates];

  const normalizedAcceptedRiskStates = Array.isArray(
    mergedConfiguration.acceptedRiskStates,
  )
    ? mergedConfiguration.acceptedRiskStates.map(normalizeState).filter(Boolean)
    : [...DEFAULT_CONFIGURATION.acceptedRiskStates];

  const normalizedAcceptedExceptionStates = Array.isArray(
    mergedConfiguration.acceptedExceptionStates,
  )
    ? mergedConfiguration.acceptedExceptionStates
        .map(normalizeState)
        .filter(Boolean)
    : [...DEFAULT_CONFIGURATION.acceptedExceptionStates];

  const minimumCoveragePercentage =
    typeof mergedConfiguration.minimumCoveragePercentage === "number" &&
    Number.isFinite(mergedConfiguration.minimumCoveragePercentage)
      ? Math.min(
          100,
          Math.max(0, mergedConfiguration.minimumCoveragePercentage),
        )
      : DEFAULT_CONFIGURATION.minimumCoveragePercentage;

  return deepFreeze({
    enabled: mergedConfiguration.enabled !== false,
    strictMode: mergedConfiguration.strictMode !== false,
    requireExplicitDeclarations:
      mergedConfiguration.requireExplicitDeclarations !== false,
    requireApplicablePolicies:
      mergedConfiguration.requireApplicablePolicies !== false,
    requireApplicableStandards:
      mergedConfiguration.requireApplicableStandards !== false,
    requireAcceptanceAuthority:
      mergedConfiguration.requireAcceptanceAuthority !== false,
    requireResidualRiskAcceptance:
      mergedConfiguration.requireResidualRiskAcceptance !== false,
    requireEvidence: mergedConfiguration.requireEvidence !== false,
    requireTestCoverage: mergedConfiguration.requireTestCoverage !== false,
    requireAcceptanceCriteria:
      mergedConfiguration.requireAcceptanceCriteria !== false,
    requireAlignment: mergedConfiguration.requireAlignment !== false,
    minimumCoveragePercentage,
    acceptedDeclarationStates: normalizedAcceptedDeclarationStates,
    acceptedRobustnessStates: normalizedAcceptedRobustnessStates,
    acceptedAlignmentStates: normalizedAcceptedAlignmentStates,
    acceptedRiskStates: normalizedAcceptedRiskStates,
    acceptedExceptionStates: normalizedAcceptedExceptionStates,
  });
};

const isDeclaredValue = (value) => {
  if (value === null || typeof value === "undefined") {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (typeof value === "boolean") {
    return true;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  return false;
};

const extractDeclaredState = (value) => {
  if (isPlainObject(value)) {
    const candidateKeys = [
      "state",
      "status",
      "posture",
      "result",
      "classification",
      "decision",
    ];

    for (const candidateKey of candidateKeys) {
      if (hasOwn(value, candidateKey)) {
        const normalizedState = normalizeState(value[candidateKey]);

        if (normalizedState !== null) {
          return normalizedState;
        }
      }
    }
  }

  if (typeof value === "string") {
    return normalizeState(value);
  }

  return null;
};

const calculatePercentage = (numerator, denominator) => {
  if (denominator <= 0) {
    return 100;
  }

  return Number(((numerator / denominator) * 100).toFixed(2));
};

const buildFinding = ({
  id,
  type,
  severity,
  category,
  subject,
  message,
  expected,
  actual,
}) => ({
  id,
  type,
  severity,
  category,
  subject,
  message,
  expected: stableClone(expected),
  actual: stableClone(actual),
});

const evaluateDeclaration = ({
  definition,
  declarations,
  configuration,
}) => {
  const value = hasOwn(declarations, definition.key)
    ? declarations[definition.key]
    : null;

  const declared = isDeclaredValue(value);
  const state = extractDeclaredState(value);

  const acceptedStates =
    definition.key === "status" || definition.key === "posture"
      ? configuration.acceptedRobustnessStates
      : configuration.acceptedDeclarationStates;

  const stateRequired =
    configuration.strictMode &&
    isPlainObject(value) &&
    hasOwn(value, "state");

  const stateAccepted =
    state === null ? !stateRequired : acceptedStates.includes(state);

  const compliant =
    (!definition.required || declared) &&
    (!configuration.requireExplicitDeclarations || declared) &&
    stateAccepted;

  return {
    key: definition.key,
    label: definition.label,
    category: definition.category,
    required: definition.required,
    declared,
    state,
    stateAccepted,
    compliant,
    value: stableClone(value),
  };
};

const evaluateAlignment = ({
  definition,
  alignments,
  configuration,
}) => {
  const value = hasOwn(alignments, definition.key)
    ? alignments[definition.key]
    : null;

  const declared = isDeclaredValue(value);
  const state = extractDeclaredState(value);
  const stateAccepted =
    state !== null &&
    configuration.acceptedAlignmentStates.includes(state);

  const compliant = configuration.requireAlignment
    ? declared && stateAccepted
    : !declared || state === null || stateAccepted;

  return {
    key: definition.key,
    label: definition.label,
    required: configuration.requireAlignment,
    declared,
    state,
    stateAccepted,
    compliant,
    value: stableClone(value),
  };
};

const evaluateCoverageDeclaration = ({
  declarations,
  configuration,
}) => {
  const testCoverage = declarations.testCoverage;

  if (!configuration.requireTestCoverage) {
    return {
      required: false,
      declared: isDeclaredValue(testCoverage),
      percentage: null,
      threshold: configuration.minimumCoveragePercentage,
      compliant: true,
    };
  }

  if (!isDeclaredValue(testCoverage)) {
    return {
      required: true,
      declared: false,
      percentage: null,
      threshold: configuration.minimumCoveragePercentage,
      compliant: false,
    };
  }

  let percentage = null;

  if (typeof testCoverage === "number" && Number.isFinite(testCoverage)) {
    percentage = testCoverage;
  } else if (isPlainObject(testCoverage)) {
    const percentageCandidate =
      testCoverage.percentage ??
      testCoverage.coveragePercentage ??
      testCoverage.value;

    if (
      typeof percentageCandidate === "number" &&
      Number.isFinite(percentageCandidate)
    ) {
      percentage = percentageCandidate;
    } else if (
      typeof testCoverage.covered === "number" &&
      Number.isFinite(testCoverage.covered) &&
      typeof testCoverage.total === "number" &&
      Number.isFinite(testCoverage.total) &&
      testCoverage.total > 0
    ) {
      percentage = calculatePercentage(
        testCoverage.covered,
        testCoverage.total,
      );
    }
  }

  const normalizedPercentage =
    percentage === null ? null : Math.min(100, Math.max(0, percentage));

  return {
    required: true,
    declared: true,
    percentage: normalizedPercentage,
    threshold: configuration.minimumCoveragePercentage,
    compliant:
      normalizedPercentage !== null &&
      normalizedPercentage >= configuration.minimumCoveragePercentage,
  };
};

const evaluateResidualRisk = ({ declarations, configuration }) => {
  const residualRisks = declarations.residualRisks;
  const residualRiskAcceptance = declarations.residualRiskAcceptance;
  const acceptanceAuthority = declarations.acceptanceAuthority;

  const residualRisksDeclared = isDeclaredValue(residualRisks);
  const acceptanceDeclared = isDeclaredValue(residualRiskAcceptance);
  const authorityDeclared = isDeclaredValue(acceptanceAuthority);

  const acceptanceState = extractDeclaredState(residualRiskAcceptance);
  const riskState = extractDeclaredState(residualRisks);

  const riskStateAccepted =
    riskState === null || configuration.acceptedRiskStates.includes(riskState);

  const acceptanceStateAccepted =
    acceptanceState !== null &&
    configuration.acceptedRiskStates.includes(acceptanceState);

  const acceptanceCompliant = configuration.requireResidualRiskAcceptance
    ? acceptanceDeclared && acceptanceStateAccepted
    : !acceptanceDeclared || acceptanceState === null || acceptanceStateAccepted;

  const authorityCompliant = configuration.requireAcceptanceAuthority
    ? authorityDeclared
    : true;

  return {
    residualRisksDeclared,
    residualRiskState: riskState,
    residualRiskStateAccepted: riskStateAccepted,
    acceptanceRequired: configuration.requireResidualRiskAcceptance,
    acceptanceDeclared,
    acceptanceState,
    acceptanceStateAccepted,
    authorityRequired: configuration.requireAcceptanceAuthority,
    authorityDeclared,
    compliant:
      residualRisksDeclared &&
      riskStateAccepted &&
      acceptanceCompliant &&
      authorityCompliant,
  };
};

const evaluateExceptions = ({ declarations, configuration }) => {
  const exceptionSubjects = [
    {
      key: "exceptions",
      value: declarations.exceptions,
    },
    {
      key: "waivers",
      value: declarations.waivers,
    },
    {
      key: "conflicts",
      value: declarations.conflicts,
    },
  ];

  const results = exceptionSubjects.map(({ key, value }) => {
    const declared = isDeclaredValue(value);
    const state = extractDeclaredState(value);
    const stateAccepted =
      state === null ||
      configuration.acceptedExceptionStates.includes(state);

    return {
      key,
      declared,
      state,
      stateAccepted,
      compliant: declared && stateAccepted,
    };
  });

  return {
    items: results,
    compliant: results.every((result) => result.compliant),
  };
};

const evaluateRuntimeBoundary = (runtimeCapabilities) => {
  const safeRuntimeCapabilities = isPlainObject(runtimeCapabilities)
    ? runtimeCapabilities
    : {};

  const items = PROHIBITED_RUNTIME_CAPABILITIES.map((capability) => {
    const declaredValue = hasOwn(safeRuntimeCapabilities, capability)
      ? safeRuntimeCapabilities[capability]
      : false;

    const enabled =
      declaredValue === true ||
      normalizeState(declaredValue) === "enabled" ||
      normalizeState(declaredValue) === "active";

    return {
      capability,
      prohibited: true,
      declaredValue: stableClone(declaredValue),
      enabled,
      compliant: !enabled,
    };
  });

  return {
    items,
    compliant: items.every((item) => item.compliant),
  };
};

const buildFindings = ({
  declarationResults,
  alignmentResults,
  coverageEvaluation,
  residualRiskEvaluation,
  exceptionsEvaluation,
  runtimeBoundaryEvaluation,
  configuration,
}) => {
  const findings = [];

  declarationResults.forEach((result) => {
    if (!result.declared && result.required) {
      findings.push(
        buildFinding({
          id: `ROBUSTNESS-DECLARATION-MISSING-${result.key.toUpperCase()}`,
          type: "missing-declaration",
          severity: "high",
          category: result.category,
          subject: result.key,
          message: `${result.label} is not explicitly declared.`,
          expected: "Explicit declarative robustness information",
          actual: result.value,
        }),
      );

      return;
    }

    if (result.declared && !result.stateAccepted) {
      findings.push(
        buildFinding({
          id: `ROBUSTNESS-DECLARATION-STATE-${result.key.toUpperCase()}`,
          type: "unaccepted-declaration-state",
          severity: "medium",
          category: result.category,
          subject: result.key,
          message: `${result.label} declares a state that is not accepted by the stage configuration.`,
          expected:
            result.key === "status" || result.key === "posture"
              ? configuration.acceptedRobustnessStates
              : configuration.acceptedDeclarationStates,
          actual: result.state,
        }),
      );
    }
  });

  alignmentResults.forEach((result) => {
    if (!result.compliant) {
      findings.push(
        buildFinding({
          id: `ROBUSTNESS-ALIGNMENT-${result.key.toUpperCase()}`,
          type: "alignment-gap",
          severity: "high",
          category: "alignment",
          subject: result.key,
          message: `Robustness alignment with ${result.label} is missing or not in an accepted state.`,
          expected: configuration.acceptedAlignmentStates,
          actual: result.value,
        }),
      );
    }
  });

  if (!coverageEvaluation.compliant) {
    findings.push(
      buildFinding({
        id: "ROBUSTNESS-TEST-COVERAGE",
        type: "insufficient-test-coverage",
        severity: "high",
        category: "verification",
        subject: "testCoverage",
        message:
          "Declared robustness test coverage does not satisfy the configured minimum.",
        expected: {
          minimumPercentage: coverageEvaluation.threshold,
        },
        actual: {
          declared: coverageEvaluation.declared,
          percentage: coverageEvaluation.percentage,
        },
      }),
    );
  }

  if (!residualRiskEvaluation.compliant) {
    findings.push(
      buildFinding({
        id: "ROBUSTNESS-RESIDUAL-RISK",
        type: "residual-risk-governance-gap",
        severity: "critical",
        category: "risk",
        subject: "residualRiskAcceptance",
        message:
          "Residual robustness risk declarations, acceptance or acceptance authority are incomplete or not in an accepted state.",
        expected: {
          residualRisksDeclared: true,
          acceptanceRequired:
            residualRiskEvaluation.acceptanceRequired,
          authorityRequired: residualRiskEvaluation.authorityRequired,
          acceptedRiskStates: configuration.acceptedRiskStates,
        },
        actual: residualRiskEvaluation,
      }),
    );
  }

  exceptionsEvaluation.items.forEach((result) => {
    if (!result.compliant) {
      findings.push(
        buildFinding({
          id: `ROBUSTNESS-GOVERNANCE-${result.key.toUpperCase()}`,
          type: "governance-declaration-gap",
          severity: "medium",
          category: "governance",
          subject: result.key,
          message: `${result.key} are not explicitly declared or are not in an accepted state.`,
          expected: configuration.acceptedExceptionStates,
          actual: result,
        }),
      );
    }
  });

  runtimeBoundaryEvaluation.items.forEach((result) => {
    if (!result.compliant) {
      findings.push(
        buildFinding({
          id: `ROBUSTNESS-RUNTIME-BOUNDARY-${result.capability.toUpperCase()}`,
          type: "prohibited-runtime-capability",
          severity: "critical",
          category: "runtime-boundary",
          subject: result.capability,
          message: `${result.capability} is declared as enabled, but the Lifecycle Robustness Stage is strictly declarative.`,
          expected: false,
          actual: result.declaredValue,
        }),
      );
    }
  });

  return findings.sort((left, right) => left.id.localeCompare(right.id));
};

const buildCategorySummary = (declarationResults) => {
  const categoryAccumulator = declarationResults.reduce((accumulator, item) => {
    if (!hasOwn(accumulator, item.category)) {
      accumulator[item.category] = {
        category: item.category,
        total: 0,
        declared: 0,
        compliant: 0,
        nonCompliant: 0,
      };
    }

    accumulator[item.category].total += 1;

    if (item.declared) {
      accumulator[item.category].declared += 1;
    }

    if (item.compliant) {
      accumulator[item.category].compliant += 1;
    } else {
      accumulator[item.category].nonCompliant += 1;
    }

    return accumulator;
  }, {});

  return Object.keys(categoryAccumulator)
    .sort()
    .map((category) => {
      const summary = categoryAccumulator[category];

      return {
        ...summary,
        declarationCoveragePercentage: calculatePercentage(
          summary.declared,
          summary.total,
        ),
        compliancePercentage: calculatePercentage(
          summary.compliant,
          summary.total,
        ),
      };
    });
};

const buildAssessmentStatus = ({
  enabled,
  declarationCompliant,
  alignmentCompliant,
  coverageCompliant,
  residualRiskCompliant,
  exceptionsCompliant,
  runtimeBoundaryCompliant,
  findings,
}) => {
  if (!enabled) {
    return "not-evaluated";
  }

  if (findings.some((finding) => finding.severity === "critical")) {
    return "non-compliant";
  }

  if (
    declarationCompliant &&
    alignmentCompliant &&
    coverageCompliant &&
    residualRiskCompliant &&
    exceptionsCompliant &&
    runtimeBoundaryCompliant
  ) {
    return "compliant";
  }

  return "partially-compliant";
};

const STAGE_METADATA = deepFreeze({
  id: STAGE_ID,
  name: STAGE_NAME,
  domain: STAGE_DOMAIN,
  capability: STAGE_CAPABILITY,
  version: STAGE_VERSION,
  schemaVersion: STAGE_SCHEMA_VERSION,
  executionModel: "declarative-assessment",
  deterministic: true,
  immutable: true,
  sideEffectFree: true,
  runtimeExecution: false,
  externalDependencies: false,
  kernelAccess: false,
  registryMutation: false,
  supportedAlignments: ALIGNMENT_DEFINITIONS.map(
    (definition) => definition.label,
  ),
  prohibitedRuntimeCapabilities: [...PROHIBITED_RUNTIME_CAPABILITIES],
});

export class AIEnterprisePipelineLifecycleRobustnessStage {
  #configuration;

  constructor(configuration = {}) {
    this.#configuration = mergeConfiguration(configuration);

    Object.freeze(this);
  }

  getMetadata() {
    return STAGE_METADATA;
  }

  getConfiguration() {
    return this.#configuration;
  }

  evaluate(input = {}) {
    const safeInput = isPlainObject(input) ? input : {};
    const declarations = isPlainObject(safeInput.robustness)
      ? safeInput.robustness
      : {};
    const alignments = isPlainObject(safeInput.alignments)
      ? safeInput.alignments
      : {};
    const runtimeCapabilities = isPlainObject(safeInput.runtimeCapabilities)
      ? safeInput.runtimeCapabilities
      : {};

    if (!this.#configuration.enabled) {
      return deepFreeze({
        stage: STAGE_METADATA,
        assessment: {
          status: "not-evaluated",
          evaluated: false,
          reason: "stage-disabled-by-configuration",
        },
        subject: stableClone(safeInput.subject ?? null),
        declarations: [],
        alignments: [],
        verification: {
          testCoverage: {
            required: this.#configuration.requireTestCoverage,
            declared: false,
            percentage: null,
            threshold: this.#configuration.minimumCoveragePercentage,
            compliant: false,
          },
        },
        risk: {
          residualRisk: null,
        },
        governance: {
          exceptions: null,
        },
        runtimeBoundary: {
          items: [],
          compliant: true,
        },
        findings: [],
        summary: {
          declarationCount: 0,
          declaredCount: 0,
          compliantDeclarationCount: 0,
          nonCompliantDeclarationCount: 0,
          declarationCoveragePercentage: 0,
          declarationCompliancePercentage: 0,
          alignmentCount: 0,
          compliantAlignmentCount: 0,
          alignmentCompliancePercentage: 0,
          findingCount: 0,
          criticalFindingCount: 0,
          highFindingCount: 0,
          mediumFindingCount: 0,
          lowFindingCount: 0,
          categories: [],
        },
        actions: {
          executed: false,
          declared: stableClone(declarations.declaredActions ?? null),
        },
        escalations: {
          executed: false,
          declared: stableClone(declarations.declaredEscalations ?? null),
        },
      });
    }

    const declarationResults = DECLARATION_DEFINITIONS.map((definition) =>
      evaluateDeclaration({
        definition,
        declarations,
        configuration: this.#configuration,
      }),
    );

    const alignmentResults = ALIGNMENT_DEFINITIONS.map((definition) =>
      evaluateAlignment({
        definition,
        alignments,
        configuration: this.#configuration,
      }),
    );

    const coverageEvaluation = evaluateCoverageDeclaration({
      declarations,
      configuration: this.#configuration,
    });

    const residualRiskEvaluation = evaluateResidualRisk({
      declarations,
      configuration: this.#configuration,
    });

    const exceptionsEvaluation = evaluateExceptions({
      declarations,
      configuration: this.#configuration,
    });

    const runtimeBoundaryEvaluation =
      evaluateRuntimeBoundary(runtimeCapabilities);

    const findings = buildFindings({
      declarationResults,
      alignmentResults,
      coverageEvaluation,
      residualRiskEvaluation,
      exceptionsEvaluation,
      runtimeBoundaryEvaluation,
      configuration: this.#configuration,
    });

    const declaredCount = declarationResults.filter(
      (result) => result.declared,
    ).length;

    const compliantDeclarationCount = declarationResults.filter(
      (result) => result.compliant,
    ).length;

    const compliantAlignmentCount = alignmentResults.filter(
      (result) => result.compliant,
    ).length;

    const declarationCompliant = declarationResults.every(
      (result) => result.compliant,
    );

    const alignmentCompliant = alignmentResults.every(
      (result) => result.compliant,
    );

    const assessmentStatus = buildAssessmentStatus({
      enabled: this.#configuration.enabled,
      declarationCompliant,
      alignmentCompliant,
      coverageCompliant: coverageEvaluation.compliant,
      residualRiskCompliant: residualRiskEvaluation.compliant,
      exceptionsCompliant: exceptionsEvaluation.compliant,
      runtimeBoundaryCompliant: runtimeBoundaryEvaluation.compliant,
      findings,
    });

    const result = {
      stage: STAGE_METADATA,
      assessment: {
        status: assessmentStatus,
        evaluated: true,
        declarativeOnly: true,
        runtimeControlsExecuted: false,
        runtimeTestsExecuted: false,
        remediationExecuted: false,
        fallbackActivated: false,
        recoveryActivated: false,
        failSafeActivated: false,
        operationalStateChanged: false,
        authorityAssigned: false,
        residualRiskApproved: false,
        runtimeEscalationExecuted: false,
        notificationsDispatched: false,
        registriesModified: false,
        externalSourcesAccessed: false,
        kernelAccessed: false,
      },
      subject: stableClone(safeInput.subject ?? null),
      declarations: declarationResults,
      alignments: alignmentResults,
      verification: {
        testCoverage: coverageEvaluation,
        evidenceDeclared: isDeclaredValue(declarations.evidence),
        acceptanceCriteriaDeclared: isDeclaredValue(
          declarations.acceptanceCriteria,
        ),
        declaredTestsPresent: isDeclaredValue(declarations.declaredTests),
        declaredResultsPresent: isDeclaredValue(
          declarations.declaredResults,
        ),
      },
      risk: {
        residualRisk: residualRiskEvaluation,
      },
      governance: {
        exceptions: exceptionsEvaluation,
      },
      runtimeBoundary: runtimeBoundaryEvaluation,
      findings,
      summary: {
        declarationCount: declarationResults.length,
        declaredCount,
        compliantDeclarationCount,
        nonCompliantDeclarationCount:
          declarationResults.length - compliantDeclarationCount,
        declarationCoveragePercentage: calculatePercentage(
          declaredCount,
          declarationResults.length,
        ),
        declarationCompliancePercentage: calculatePercentage(
          compliantDeclarationCount,
          declarationResults.length,
        ),
        alignmentCount: alignmentResults.length,
        compliantAlignmentCount,
        alignmentCompliancePercentage: calculatePercentage(
          compliantAlignmentCount,
          alignmentResults.length,
        ),
        findingCount: findings.length,
        criticalFindingCount: findings.filter(
          (finding) => finding.severity === "critical",
        ).length,
        highFindingCount: findings.filter(
          (finding) => finding.severity === "high",
        ).length,
        mediumFindingCount: findings.filter(
          (finding) => finding.severity === "medium",
        ).length,
        lowFindingCount: findings.filter(
          (finding) => finding.severity === "low",
        ).length,
        categories: buildCategorySummary(declarationResults),
      },
      actions: {
        executed: false,
        declared: stableClone(declarations.declaredActions ?? null),
      },
      escalations: {
        executed: false,
        declared: stableClone(
          declarations.declaredEscalations ?? null,
        ),
      },
    };

    return deepFreeze(result);
  }
}