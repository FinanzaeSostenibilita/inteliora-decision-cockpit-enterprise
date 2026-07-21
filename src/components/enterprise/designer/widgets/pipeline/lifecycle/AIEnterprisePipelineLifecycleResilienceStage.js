/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Resilience Stage
 *
 * Declarative Enterprise lifecycle-resilience assessment stage.
 *
 * Architectural properties:
 * - immutable
 * - deterministic
 * - side-effect free
 * - metadata-driven
 * - configuration-driven
 * - policy-aware
 * - registry-aware
 * - governance-aware
 * - compliance-aware
 * - security-aware
 * - transparency-aware
 * - accountability-aware
 * - human-oversight-aware
 * - safety-aware
 * - robustness-aware
 * - reliability-aware
 * - resilience-aware
 *
 * This module performs no runtime enforcement, remediation, workflow
 * execution, fallback, recovery, restore, failover, fail-safe activation,
 * escalation, notification, registry mutation, external access or Kernel
 * interaction.
 */

const STAGE_ID = "enterprise.pipeline.lifecycle.resilience";
const STAGE_NAME = "AIEnterprisePipelineLifecycleResilienceStage";
const STAGE_DOMAIN = "lifecycle";
const STAGE_CAPABILITY = "resilience";
const STAGE_VERSION = "2.0.0";
const STAGE_SCHEMA_VERSION = "1.0.0";

const ASSESSMENT_STATUS = Object.freeze({
  CONFORMANT: "conformant",
  PARTIALLY_CONFORMANT: "partially-conformant",
  NON_CONFORMANT: "non-conformant",
  NOT_ASSESSED: "not-assessed",
});

const CHECK_STATUS = Object.freeze({
  SATISFIED: "satisfied",
  PARTIALLY_SATISFIED: "partially-satisfied",
  NOT_SATISFIED: "not-satisfied",
  NOT_DECLARED: "not-declared",
  NOT_APPLICABLE: "not-applicable",
});

const SEVERITY = Object.freeze({
  INFO: "info",
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
});

const DEFAULT_CONFIGURATION = deepFreeze({
  enabled: true,
  strict: true,
  requireExplicitDeclarations: true,
  allowNotApplicable: true,
  requireNotApplicableJustification: true,
  requireResidualRiskAcceptance: true,
  requireAcceptanceAuthority: true,
  requireEvidenceReferences: true,
  requireVersioning: true,
  requireValidity: true,
  requireScenarioCoverage: true,
  requireControlCoverage: true,
  requireTestCoverage: true,
  requireAlignmentDeclarations: true,
  minimumCoverageRatio: 1,
  minimumEvidenceCount: 1,
  minimumScenarioCount: 1,
  minimumControlCount: 1,
  minimumTestCount: 1,
  acceptedDeclarationStates: [
    "declared",
    "defined",
    "documented",
    "approved",
    "verified",
    "validated",
    "implemented",
    "assessed",
    "accepted",
    "active",
    "applicable",
    "satisfied",
    "conformant",
  ],
  acceptedPositiveBooleanValues: [true],
});

const CHECK_DEFINITIONS = deepFreeze([
  createCheckDefinition(
    "resilienceMetadata",
    "metadata",
    "Resilience metadata",
    "metadata",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceScope",
    "scope",
    "Resilience scope",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceClassification",
    "classification",
    "Resilience classification",
    "declaration",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "declaredResiliencePosture",
    "posture",
    "Declared resilience posture",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "applicableResiliencePolicies",
    "policies",
    "Applicable resilience policies",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "applicableStandards",
    "standards",
    "Applicable standards",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceRequirements",
    "requirements",
    "Resilience requirements",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceObjectives",
    "objectives",
    "Resilience objectives",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceCriteria",
    "criteria",
    "Resilience criteria",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceConstraints",
    "constraints",
    "Resilience constraints",
    "collection",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "declaredAssumptions",
    "assumptions",
    "Declared assumptions",
    "collection",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "declaredDependencies",
    "dependencies",
    "Declared dependencies",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredOperatingConditions",
    "operatingConditions",
    "Declared operating conditions",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "nominalConditions",
    "conditions.nominal",
    "Nominal conditions",
    "declaration",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "degradedConditions",
    "conditions.degraded",
    "Degraded conditions",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "adverseConditions",
    "conditions.adverse",
    "Adverse conditions",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredAbsorptionCapacity",
    "capacities.absorption",
    "Declared absorption capacity",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredAdaptationCapacity",
    "capacities.adaptation",
    "Declared adaptation capacity",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredContinuityCapacity",
    "capacities.continuity",
    "Declared continuity capacity",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredRecoveryCapacity",
    "capacities.recovery",
    "Declared recovery capacity",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredRestorationCapacity",
    "capacities.restoration",
    "Declared restoration capacity",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredTransformationCapacity",
    "capacities.transformation",
    "Declared transformation capacity",
    "declaration",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "inputResilience",
    "dimensions.inputs",
    "Input resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "dataResilience",
    "dimensions.data",
    "Data resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "configurationResilience",
    "dimensions.configurations",
    "Configuration resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "policyResilience",
    "dimensions.policies",
    "Policy resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "modelResilience",
    "dimensions.models",
    "Model resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "decisionResilience",
    "dimensions.decisions",
    "Decision resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "processResilience",
    "dimensions.processes",
    "Process resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "integrationResilience",
    "dimensions.integrations",
    "Integration resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "dependencyResilience",
    "dimensions.dependencies",
    "Dependency resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "assetResilience",
    "dimensions.assets",
    "Asset resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "interfaceResilience",
    "dimensions.interfaces",
    "Interface resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "outputResilience",
    "dimensions.outputs",
    "Output resilience",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredRedundancy",
    "mechanisms.redundancy",
    "Declared redundancy",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredDiversity",
    "mechanisms.diversity",
    "Declared diversity",
    "declaration",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "declaredIsolation",
    "mechanisms.isolation",
    "Declared isolation",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredSegmentation",
    "mechanisms.segmentation",
    "Declared segmentation",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredControlledDegradation",
    "mechanisms.controlledDegradation",
    "Declared controlled degradation",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredOperationalContinuity",
    "mechanisms.operationalContinuity",
    "Declared operational continuity",
    "declaration",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredFaultTolerance",
    "faultManagement.tolerance",
    "Declared fault tolerance",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredFaultContainment",
    "faultManagement.containment",
    "Declared fault containment",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredFaultDetection",
    "faultManagement.detection",
    "Declared fault detection",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredFaultDiagnosis",
    "faultManagement.diagnosis",
    "Declared fault diagnosis",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredRecoverability",
    "recovery.recoverability",
    "Declared recoverability",
    "declaration",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredRestorability",
    "recovery.restorability",
    "Declared restorability",
    "declaration",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredRecoveryTimes",
    "recovery.times",
    "Declared recovery times",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredRecoveryObjectives",
    "recovery.objectives",
    "Declared recovery objectives",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredFallbackStrategies",
    "strategies.fallback",
    "Declared fallback strategies",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredRecoveryStrategies",
    "strategies.recovery",
    "Declared recovery strategies",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredRestoreStrategies",
    "strategies.restore",
    "Declared restore strategies",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredFailoverStrategies",
    "strategies.failover",
    "Declared failover strategies",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredFailSafeMechanisms",
    "mechanisms.failSafe",
    "Declared fail-safe mechanisms",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredSafeState",
    "mechanisms.safeState",
    "Declared safe state",
    "declaration",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "nominalScenarios",
    "scenarios.nominal",
    "Nominal scenarios",
    "collection",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "degradedScenarios",
    "scenarios.degraded",
    "Degraded scenarios",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "adverseScenarios",
    "scenarios.adverse",
    "Adverse scenarios",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "boundaryScenarios",
    "scenarios.boundary",
    "Boundary scenarios",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "exceptionalScenarios",
    "scenarios.exceptional",
    "Exceptional scenarios",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "errorScenarios",
    "scenarios.error",
    "Error scenarios",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "faultScenarios",
    "scenarios.fault",
    "Fault scenarios",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "crisisScenarios",
    "scenarios.crisis",
    "Crisis scenarios",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "interruptionScenarios",
    "scenarios.interruption",
    "Interruption scenarios",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "recoveryScenarios",
    "scenarios.recovery",
    "Recovery scenarios",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "restorationScenarios",
    "scenarios.restoration",
    "Restoration scenarios",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredPreventiveControls",
    "controls.preventive",
    "Declared preventive controls",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredProtectiveControls",
    "controls.protective",
    "Declared protective controls",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredDetectiveControls",
    "controls.detective",
    "Declared detective controls",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredCorrectiveControls",
    "controls.corrective",
    "Declared corrective controls",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredAdaptiveControls",
    "controls.adaptive",
    "Declared adaptive controls",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceMetrics",
    "measurement.metrics",
    "Resilience metrics",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceIndicators",
    "measurement.indicators",
    "Resilience indicators",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceThresholds",
    "measurement.thresholds",
    "Resilience thresholds",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceTolerances",
    "measurement.tolerances",
    "Resilience tolerances",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceLimits",
    "measurement.limits",
    "Resilience limits",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "minimumServiceLevels",
    "minimums.serviceLevels",
    "Minimum service levels",
    "collection",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "declaredMinimumPerformance",
    "minimums.performance",
    "Declared minimum performance",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredMinimumQuality",
    "minimums.quality",
    "Declared minimum quality",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredResilienceTests",
    "assurance.tests",
    "Declared resilience tests",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceEvidence",
    "assurance.evidence",
    "Resilience evidence",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "testCoverage",
    "assurance.testCoverage",
    "Test coverage",
    "coverage",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "acceptanceCriteria",
    "assurance.acceptanceCriteria",
    "Acceptance criteria",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredResults",
    "assurance.results",
    "Declared results",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "knownLimitations",
    "limitations",
    "Known limitations",
    "collection",
    true,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "resilienceGaps",
    "gaps",
    "Resilience gaps",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceRisks",
    "risks",
    "Resilience risks",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "residualRisks",
    "residualRisk.risks",
    "Residual risks",
    "collection",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "residualRiskAcceptance",
    "residualRisk.acceptance",
    "Residual risk acceptance",
    "declaration",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "acceptanceAuthority",
    "residualRisk.acceptanceAuthority",
    "Acceptance authority",
    "declaration",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "exceptions",
    "exceptions",
    "Exceptions",
    "collection",
    false,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "waivers",
    "waivers",
    "Waivers",
    "collection",
    false,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "conflicts",
    "conflicts",
    "Conflicts",
    "collection",
    false,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "deadlines",
    "deadlines",
    "Deadlines",
    "collection",
    false,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "validity",
    "validity",
    "Validity",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "versioning",
    "versioning",
    "Versioning",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "resilienceState",
    "state",
    "Resilience state",
    "declaration",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "declaredActions",
    "actions",
    "Declared actions",
    "collection",
    false,
    SEVERITY.MEDIUM
  ),
  createCheckDefinition(
    "declaredEscalations",
    "escalations",
    "Declared escalations",
    "collection",
    false,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "registryAlignment",
    "alignment.registry",
    "Registry alignment",
    "alignment",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "governanceAlignment",
    "alignment.governance",
    "Governance alignment",
    "alignment",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "complianceAlignment",
    "alignment.compliance",
    "Compliance alignment",
    "alignment",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "securityAlignment",
    "alignment.security",
    "Security alignment",
    "alignment",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "transparencyAlignment",
    "alignment.transparency",
    "Transparency alignment",
    "alignment",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "accountabilityAlignment",
    "alignment.accountability",
    "Accountability alignment",
    "alignment",
    true,
    SEVERITY.HIGH
  ),
  createCheckDefinition(
    "humanOversightAlignment",
    "alignment.humanOversight",
    "Human Oversight alignment",
    "alignment",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "safetyAlignment",
    "alignment.safety",
    "Safety alignment",
    "alignment",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "robustnessAlignment",
    "alignment.robustness",
    "Robustness alignment",
    "alignment",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "reliabilityAlignment",
    "alignment.reliability",
    "Reliability alignment",
    "alignment",
    true,
    SEVERITY.CRITICAL
  ),
  createCheckDefinition(
    "resilienceAlignment",
    "alignment.resilience",
    "Resilience alignment",
    "alignment",
    true,
    SEVERITY.CRITICAL
  ),
]);

const DECLARATIVE_BOUNDARIES = deepFreeze({
  performsRuntimeControls: false,
  modifiesInput: false,
  modifiesData: false,
  modifiesConfiguration: false,
  modifiesPolicies: false,
  modifiesModels: false,
  modifiesDecisions: false,
  modifiesProcesses: false,
  modifiesIntegrations: false,
  modifiesDependencies: false,
  modifiesAssets: false,
  modifiesInterfaces: false,
  modifiesOutputs: false,
  executesWorkflows: false,
  executesRemediation: false,
  activatesFallback: false,
  activatesRecovery: false,
  activatesRestore: false,
  activatesFailover: false,
  activatesFailSafe: false,
  changesOperationalState: false,
  executesRuntimeTests: false,
  assignsAuthority: false,
  approvesResidualRisk: false,
  executesRuntimeEscalation: false,
  sendsNotifications: false,
  modifiesRegistries: false,
  accessesExternalSources: false,
  accessesKernel: false,
});

function createCheckDefinition(
  id,
  path,
  label,
  evaluator,
  required,
  severity
) {
  return Object.freeze({
    id,
    path,
    label,
    evaluator,
    required,
    severity,
  });
}

function isObjectLike(value) {
  return value !== null && typeof value === "object";
}

function isPlainObject(value) {
  if (!isObjectLike(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function deepFreeze(value, visited = new WeakSet()) {
  if (!isObjectLike(value) || Object.isFrozen(value)) {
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
}

function cloneDeterministically(value, visited = new WeakMap()) {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (
    typeof value === "undefined" ||
    typeof value === "function" ||
    typeof value === "symbol" ||
    typeof value === "bigint"
  ) {
    return null;
  }

  if (visited.has(value)) {
    return "[Circular]";
  }

  if (Array.isArray(value)) {
    const clone = [];
    visited.set(value, clone);

    value.forEach((item) => {
      clone.push(cloneDeterministically(item, visited));
    });

    return clone;
  }

  if (value instanceof Date) {
    const time = value.getTime();

    return Number.isFinite(time) ? value.toISOString() : null;
  }

  if (value instanceof RegExp) {
    return value.toString();
  }

  if (value instanceof Set) {
    const normalizedValues = Array.from(value, (item) =>
      cloneDeterministically(item, visited)
    );

    return normalizedValues.sort(compareCanonicalValues);
  }

  if (value instanceof Map) {
    const normalizedEntries = Array.from(value.entries(), ([key, item]) => [
      String(key),
      cloneDeterministically(item, visited),
    ]).sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey));

    return normalizedEntries.reduce((accumulator, [key, item]) => {
      accumulator[key] = item;
      return accumulator;
    }, {});
  }

  const clone = {};
  visited.set(value, clone);

  Object.keys(value)
    .sort((left, right) => left.localeCompare(right))
    .forEach((key) => {
      clone[key] = cloneDeterministically(value[key], visited);
    });

  return clone;
}

function compareCanonicalValues(left, right) {
  return canonicalStringify(left).localeCompare(canonicalStringify(right));
}

function canonicalStringify(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(canonicalStringify).join(",")}]`;
  }

  const keys = Object.keys(value).sort((left, right) =>
    left.localeCompare(right)
  );

  return `{${keys
    .map(
      (key) =>
        `${JSON.stringify(key)}:${canonicalStringify(value[key])}`
    )
    .join(",")}}`;
}

function normalizeConfiguration(configuration) {
  const source = isPlainObject(configuration) ? configuration : {};

  const acceptedDeclarationStates = normalizeStringCollection(
    source.acceptedDeclarationStates,
    DEFAULT_CONFIGURATION.acceptedDeclarationStates
  );

  const acceptedPositiveBooleanValues = Array.isArray(
    source.acceptedPositiveBooleanValues
  )
    ? source.acceptedPositiveBooleanValues.filter(
        (value) => typeof value === "boolean"
      )
    : DEFAULT_CONFIGURATION.acceptedPositiveBooleanValues;

  return deepFreeze({
    enabled: normalizeBoolean(
      source.enabled,
      DEFAULT_CONFIGURATION.enabled
    ),
    strict: normalizeBoolean(source.strict, DEFAULT_CONFIGURATION.strict),
    requireExplicitDeclarations: normalizeBoolean(
      source.requireExplicitDeclarations,
      DEFAULT_CONFIGURATION.requireExplicitDeclarations
    ),
    allowNotApplicable: normalizeBoolean(
      source.allowNotApplicable,
      DEFAULT_CONFIGURATION.allowNotApplicable
    ),
    requireNotApplicableJustification: normalizeBoolean(
      source.requireNotApplicableJustification,
      DEFAULT_CONFIGURATION.requireNotApplicableJustification
    ),
    requireResidualRiskAcceptance: normalizeBoolean(
      source.requireResidualRiskAcceptance,
      DEFAULT_CONFIGURATION.requireResidualRiskAcceptance
    ),
    requireAcceptanceAuthority: normalizeBoolean(
      source.requireAcceptanceAuthority,
      DEFAULT_CONFIGURATION.requireAcceptanceAuthority
    ),
    requireEvidenceReferences: normalizeBoolean(
      source.requireEvidenceReferences,
      DEFAULT_CONFIGURATION.requireEvidenceReferences
    ),
    requireVersioning: normalizeBoolean(
      source.requireVersioning,
      DEFAULT_CONFIGURATION.requireVersioning
    ),
    requireValidity: normalizeBoolean(
      source.requireValidity,
      DEFAULT_CONFIGURATION.requireValidity
    ),
    requireScenarioCoverage: normalizeBoolean(
      source.requireScenarioCoverage,
      DEFAULT_CONFIGURATION.requireScenarioCoverage
    ),
    requireControlCoverage: normalizeBoolean(
      source.requireControlCoverage,
      DEFAULT_CONFIGURATION.requireControlCoverage
    ),
    requireTestCoverage: normalizeBoolean(
      source.requireTestCoverage,
      DEFAULT_CONFIGURATION.requireTestCoverage
    ),
    requireAlignmentDeclarations: normalizeBoolean(
      source.requireAlignmentDeclarations,
      DEFAULT_CONFIGURATION.requireAlignmentDeclarations
    ),
    minimumCoverageRatio: normalizeRatio(
      source.minimumCoverageRatio,
      DEFAULT_CONFIGURATION.minimumCoverageRatio
    ),
    minimumEvidenceCount: normalizeNonNegativeInteger(
      source.minimumEvidenceCount,
      DEFAULT_CONFIGURATION.minimumEvidenceCount
    ),
    minimumScenarioCount: normalizeNonNegativeInteger(
      source.minimumScenarioCount,
      DEFAULT_CONFIGURATION.minimumScenarioCount
    ),
    minimumControlCount: normalizeNonNegativeInteger(
      source.minimumControlCount,
      DEFAULT_CONFIGURATION.minimumControlCount
    ),
    minimumTestCount: normalizeNonNegativeInteger(
      source.minimumTestCount,
      DEFAULT_CONFIGURATION.minimumTestCount
    ),
    acceptedDeclarationStates,
    acceptedPositiveBooleanValues: deepFreeze(
      [...new Set(acceptedPositiveBooleanValues)].sort()
    ),
  });
}

function normalizeBoolean(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function normalizeRatio(value, fallback) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(1, Math.max(0, value));
}

function normalizeNonNegativeInteger(value, fallback) {
  if (!Number.isInteger(value) || value < 0) {
    return fallback;
  }

  return value;
}

function normalizeStringCollection(value, fallback = []) {
  const source = Array.isArray(value) ? value : fallback;

  return deepFreeze(
    [...new Set(
      source
        .filter((item) => typeof item === "string")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
    )].sort((left, right) => left.localeCompare(right))
  );
}

function getValueAtPath(source, path) {
  if (!isObjectLike(source) || typeof path !== "string" || !path) {
    return undefined;
  }

  return path.split(".").reduce((current, segment) => {
    if (!isObjectLike(current)) {
      return undefined;
    }

    return Object.prototype.hasOwnProperty.call(current, segment)
      ? current[segment]
      : undefined;
  }, source);
}

function hasMeaningfulValue(value) {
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
}

function normalizeDeclarationState(value) {
  if (typeof value === "string") {
    return value.trim().toLowerCase();
  }

  if (isPlainObject(value)) {
    const stateCandidates = [
      value.status,
      value.state,
      value.result,
      value.outcome,
      value.classification,
    ];

    for (const candidate of stateCandidates) {
      if (typeof candidate === "string" && candidate.trim()) {
        return candidate.trim().toLowerCase();
      }
    }
  }

  return null;
}

function isExplicitlyNotApplicable(value) {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    return (
      normalized === "not-applicable" ||
      normalized === "not_applicable" ||
      normalized === "n/a"
    );
  }

  if (!isPlainObject(value)) {
    return false;
  }

  const state = normalizeDeclarationState(value);

  return (
    value.applicable === false ||
    state === "not-applicable" ||
    state === "not_applicable" ||
    state === "n/a"
  );
}

function hasNotApplicableJustification(value) {
  if (!isPlainObject(value)) {
    return false;
  }

  return [
    value.justification,
    value.rationale,
    value.reason,
    value.explanation,
  ].some(hasMeaningfulValue);
}

function evaluateMetadata(value) {
  if (!isPlainObject(value)) {
    return createEvaluation(
      CHECK_STATUS.NOT_DECLARED,
      false,
      "Resilience metadata is not declared as an object."
    );
  }

  const requiredMetadataFields = [
    "id",
    "name",
    "owner",
    "version",
    "status",
  ];

  const missingFields = requiredMetadataFields.filter(
    (field) => !hasMeaningfulValue(value[field])
  );

  if (missingFields.length === 0) {
    return createEvaluation(
      CHECK_STATUS.SATISFIED,
      true,
      "Resilience metadata is declared.",
      {
        missingFields: [],
      }
    );
  }

  return createEvaluation(
    CHECK_STATUS.PARTIALLY_SATISFIED,
    false,
    "Resilience metadata is incomplete.",
    {
      missingFields,
    }
  );
}

function evaluateDeclaration(value, configuration) {
  const notApplicableEvaluation = evaluateNotApplicable(
    value,
    configuration
  );

  if (notApplicableEvaluation) {
    return notApplicableEvaluation;
  }

  if (!hasMeaningfulValue(value)) {
    return createEvaluation(
      CHECK_STATUS.NOT_DECLARED,
      false,
      "Required resilience declaration is absent."
    );
  }

  if (typeof value === "boolean") {
    const satisfied =
      configuration.acceptedPositiveBooleanValues.includes(value);

    return createEvaluation(
      satisfied
        ? CHECK_STATUS.SATISFIED
        : CHECK_STATUS.NOT_SATISFIED,
      satisfied,
      satisfied
        ? "Positive resilience declaration is present."
        : "Resilience declaration is explicitly negative."
    );
  }

  const declarationState = normalizeDeclarationState(value);

  if (
    declarationState &&
    configuration.acceptedDeclarationStates.includes(declarationState)
  ) {
    return createEvaluation(
      CHECK_STATUS.SATISFIED,
      true,
      "Accepted resilience declaration state is present.",
      {
        declarationState,
      }
    );
  }

  if (
    isPlainObject(value) &&
    Object.prototype.hasOwnProperty.call(value, "satisfied")
  ) {
    const satisfied = value.satisfied === true;

    return createEvaluation(
      satisfied
        ? CHECK_STATUS.SATISFIED
        : CHECK_STATUS.NOT_SATISFIED,
      satisfied,
      satisfied
        ? "Resilience declaration is marked as satisfied."
        : "Resilience declaration is marked as not satisfied.",
      {
        declarationState,
      }
    );
  }

  if (
    configuration.requireExplicitDeclarations &&
    (isPlainObject(value) || typeof value === "string")
  ) {
    return createEvaluation(
      CHECK_STATUS.PARTIALLY_SATISFIED,
      false,
      "Resilience information is present without an accepted explicit declaration state.",
      {
        declarationState,
      }
    );
  }

  return createEvaluation(
    CHECK_STATUS.SATISFIED,
    true,
    "Resilience declaration is present.",
    {
      declarationState,
    }
  );
}

function evaluateCollection(value, configuration) {
  const notApplicableEvaluation = evaluateNotApplicable(
    value,
    configuration
  );

  if (notApplicableEvaluation) {
    return notApplicableEvaluation;
  }

  if (!hasMeaningfulValue(value)) {
    return createEvaluation(
      CHECK_STATUS.NOT_DECLARED,
      false,
      "Required resilience collection is absent or empty.",
      {
        itemCount: 0,
      }
    );
  }

  const items = Array.isArray(value)
    ? value
    : isPlainObject(value) && Array.isArray(value.items)
      ? value.items
      : isPlainObject(value)
        ? Object.values(value)
        : [value];

  const meaningfulItems = items.filter(hasMeaningfulValue);

  if (meaningfulItems.length === 0) {
    return createEvaluation(
      CHECK_STATUS.NOT_DECLARED,
      false,
      "Required resilience collection contains no meaningful declarations.",
      {
        itemCount: 0,
      }
    );
  }

  const explicitlyNegativeItems = meaningfulItems.filter((item) => {
    if (item === false) {
      return true;
    }

    if (!isPlainObject(item)) {
      return false;
    }

    return (
      item.satisfied === false ||
      item.compliant === false ||
      item.conformant === false ||
      item.accepted === false
    );
  });

  if (explicitlyNegativeItems.length > 0) {
    return createEvaluation(
      CHECK_STATUS.PARTIALLY_SATISFIED,
      false,
      "Resilience collection is declared but contains negatively assessed items.",
      {
        itemCount: meaningfulItems.length,
        negativeItemCount: explicitlyNegativeItems.length,
      }
    );
  }

  return createEvaluation(
    CHECK_STATUS.SATISFIED,
    true,
    "Resilience collection is declared.",
    {
      itemCount: meaningfulItems.length,
      negativeItemCount: 0,
    }
  );
}

function evaluateCoverage(value, configuration) {
  const notApplicableEvaluation = evaluateNotApplicable(
    value,
    configuration
  );

  if (notApplicableEvaluation) {
    return notApplicableEvaluation;
  }

  if (!hasMeaningfulValue(value)) {
    return createEvaluation(
      CHECK_STATUS.NOT_DECLARED,
      false,
      "Resilience coverage is not declared."
    );
  }

  const ratio = deriveCoverageRatio(value);

  if (ratio === null) {
    return createEvaluation(
      CHECK_STATUS.PARTIALLY_SATISFIED,
      false,
      "Resilience coverage is declared but cannot be deterministically quantified."
    );
  }

  const satisfied = ratio >= configuration.minimumCoverageRatio;

  return createEvaluation(
    satisfied
      ? CHECK_STATUS.SATISFIED
      : CHECK_STATUS.NOT_SATISFIED,
    satisfied,
    satisfied
      ? "Declared resilience coverage meets the configured minimum."
      : "Declared resilience coverage is below the configured minimum.",
    {
      ratio,
      minimumRequiredRatio: configuration.minimumCoverageRatio,
    }
  );
}

function evaluateAlignment(value, configuration) {
  const evaluation = evaluateDeclaration(value, configuration);

  if (
    evaluation.status === CHECK_STATUS.NOT_APPLICABLE &&
    configuration.requireAlignmentDeclarations
  ) {
    return createEvaluation(
      CHECK_STATUS.NOT_SATISFIED,
      false,
      "Required Enterprise alignment cannot be declared not applicable."
    );
  }

  return evaluation;
}

function evaluateNotApplicable(value, configuration) {
  if (!isExplicitlyNotApplicable(value)) {
    return null;
  }

  if (!configuration.allowNotApplicable) {
    return createEvaluation(
      CHECK_STATUS.NOT_SATISFIED,
      false,
      "The declaration is marked not applicable, but not-applicable declarations are disabled."
    );
  }

  if (
    configuration.requireNotApplicableJustification &&
    !hasNotApplicableJustification(value)
  ) {
    return createEvaluation(
      CHECK_STATUS.PARTIALLY_SATISFIED,
      false,
      "The declaration is marked not applicable without the required justification."
    );
  }

  return createEvaluation(
    CHECK_STATUS.NOT_APPLICABLE,
    true,
    "The declaration is explicitly marked not applicable."
  );
}

function deriveCoverageRatio(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value > 1 && value <= 100) {
      return value / 100;
    }

    if (value >= 0 && value <= 1) {
      return value;
    }

    return null;
  }

  if (!isPlainObject(value)) {
    return null;
  }

  const directCandidates = [
    value.ratio,
    value.coverageRatio,
    value.percentage,
    value.percent,
  ];

  for (const candidate of directCandidates) {
    const ratio = deriveCoverageRatio(candidate);

    if (ratio !== null) {
      return ratio;
    }
  }

  const covered = firstFiniteNumber([
    value.covered,
    value.completed,
    value.assessed,
    value.passed,
  ]);

  const total = firstFiniteNumber([
    value.total,
    value.expected,
    value.required,
    value.applicable,
  ]);

  if (
    covered !== null &&
    total !== null &&
    total > 0 &&
    covered >= 0
  ) {
    return Math.min(1, covered / total);
  }

  return null;
}

function firstFiniteNumber(values) {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }

  return null;
}

function createEvaluation(status, satisfied, message, details = {}) {
  return deepFreeze({
    status,
    satisfied,
    message,
    details: cloneAndFreeze(details),
  });
}

function cloneAndFreeze(value) {
  return deepFreeze(cloneDeterministically(value));
}

function evaluateCheck(definition, source, configuration) {
  const value = getValueAtPath(source, definition.path);
  let evaluation;

  switch (definition.evaluator) {
    case "metadata":
      evaluation = evaluateMetadata(value);
      break;

    case "collection":
      evaluation = evaluateCollection(value, configuration);
      break;

    case "coverage":
      evaluation = evaluateCoverage(value, configuration);
      break;

    case "alignment":
      evaluation = evaluateAlignment(value, configuration);
      break;

    case "declaration":
    default:
      evaluation = evaluateDeclaration(value, configuration);
      break;
  }

  if (
    !definition.required &&
    evaluation.status === CHECK_STATUS.NOT_DECLARED
  ) {
    evaluation = createEvaluation(
      CHECK_STATUS.NOT_APPLICABLE,
      true,
      "Optional resilience declaration is not present."
    );
  }

  return deepFreeze({
    id: definition.id,
    label: definition.label,
    path: definition.path,
    required: definition.required,
    severity: definition.severity,
    status: evaluation.status,
    satisfied: evaluation.satisfied,
    message: evaluation.message,
    details: evaluation.details,
  });
}

function createNotAssessedCheck(definition, reason) {
  return deepFreeze({
    id: definition.id,
    label: definition.label,
    path: definition.path,
    required: definition.required,
    severity: definition.severity,
    status: CHECK_STATUS.NOT_ASSESSED,
    satisfied: false,
    message: reason,
    details: deepFreeze({}),
  });
}

function deriveSummary(checks) {
  const counters = {
    total: checks.length,
    required: 0,
    optional: 0,
    satisfied: 0,
    partiallySatisfied: 0,
    notSatisfied: 0,
    notDeclared: 0,
    notApplicable: 0,
    notAssessed: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    informationalFindings: 0,
  };

  checks.forEach((check) => {
    if (check.required) {
      counters.required += 1;
    } else {
      counters.optional += 1;
    }

    switch (check.status) {
      case CHECK_STATUS.SATISFIED:
        counters.satisfied += 1;
        break;

      case CHECK_STATUS.PARTIALLY_SATISFIED:
        counters.partiallySatisfied += 1;
        incrementSeverityCounter(counters, check.severity);
        break;

      case CHECK_STATUS.NOT_SATISFIED:
        counters.notSatisfied += 1;
        incrementSeverityCounter(counters, check.severity);
        break;

      case CHECK_STATUS.NOT_DECLARED:
        counters.notDeclared += 1;
        incrementSeverityCounter(counters, check.severity);
        break;

      case CHECK_STATUS.NOT_APPLICABLE:
        counters.notApplicable += 1;
        break;

      case CHECK_STATUS.NOT_ASSESSED:
      default:
        counters.notAssessed += 1;
        incrementSeverityCounter(counters, check.severity);
        break;
    }
  });

  const applicableChecks = checks.filter(
    (check) => check.status !== CHECK_STATUS.NOT_APPLICABLE
  );

  const satisfiedApplicableChecks = applicableChecks.filter(
    (check) => check.status === CHECK_STATUS.SATISFIED
  );

  const coverageRatio =
    applicableChecks.length === 0
      ? 1
      : satisfiedApplicableChecks.length / applicableChecks.length;

  const requiredFailures = checks.filter(
    (check) =>
      check.required &&
      check.status !== CHECK_STATUS.SATISFIED &&
      check.status !== CHECK_STATUS.NOT_APPLICABLE
  ).length;

  const criticalFailures = checks.filter(
    (check) =>
      check.severity === SEVERITY.CRITICAL &&
      check.status !== CHECK_STATUS.SATISFIED &&
      check.status !== CHECK_STATUS.NOT_APPLICABLE
  ).length;

  return deepFreeze({
    ...counters,
    applicable: applicableChecks.length,
    coverageRatio,
    requiredFailures,
    criticalFailures,
  });
}

function incrementSeverityCounter(counters, severity) {
  switch (severity) {
    case SEVERITY.CRITICAL:
      counters.criticalFindings += 1;
      break;

    case SEVERITY.HIGH:
      counters.highFindings += 1;
      break;

    case SEVERITY.MEDIUM:
      counters.mediumFindings += 1;
      break;

    case SEVERITY.LOW:
      counters.lowFindings += 1;
      break;

    case SEVERITY.INFO:
    default:
      counters.informationalFindings += 1;
      break;
  }
}

function deriveAssessmentStatus(summary, configuration) {
  if (summary.notAssessed === summary.total) {
    return ASSESSMENT_STATUS.NOT_ASSESSED;
  }

  if (
    summary.requiredFailures === 0 &&
    summary.criticalFailures === 0 &&
    summary.coverageRatio >= configuration.minimumCoverageRatio
  ) {
    return ASSESSMENT_STATUS.CONFORMANT;
  }

  if (
    summary.criticalFailures > 0 ||
    (configuration.strict && summary.notSatisfied > 0)
  ) {
    return ASSESSMENT_STATUS.NON_CONFORMANT;
  }

  return ASSESSMENT_STATUS.PARTIALLY_CONFORMANT;
}

function deriveFindings(checks) {
  return deepFreeze(
    checks
      .filter(
        (check) =>
          check.status !== CHECK_STATUS.SATISFIED &&
          check.status !== CHECK_STATUS.NOT_APPLICABLE
      )
      .map((check) =>
        deepFreeze({
          id: `finding.${check.id}`,
          checkId: check.id,
          path: check.path,
          severity: check.severity,
          status: check.status,
          message: check.message,
          required: check.required,
        })
      )
      .sort(compareFindings)
  );
}

function compareFindings(left, right) {
  const severityDifference =
    severityRank(left.severity) - severityRank(right.severity);

  if (severityDifference !== 0) {
    return severityDifference;
  }

  return left.checkId.localeCompare(right.checkId);
}

function severityRank(severity) {
  switch (severity) {
    case SEVERITY.CRITICAL:
      return 0;

    case SEVERITY.HIGH:
      return 1;

    case SEVERITY.MEDIUM:
      return 2;

    case SEVERITY.LOW:
      return 3;

    case SEVERITY.INFO:
    default:
      return 4;
  }
}

function deriveDeclaredActions(source) {
  const actions = getValueAtPath(source, "actions");

  if (!hasMeaningfulValue(actions)) {
    return deepFreeze([]);
  }

  const normalized = Array.isArray(actions) ? actions : [actions];

  return cloneAndFreeze(normalized);
}

function deriveDeclaredEscalations(source) {
  const escalations = getValueAtPath(source, "escalations");

  if (!hasMeaningfulValue(escalations)) {
    return deepFreeze([]);
  }

  const normalized = Array.isArray(escalations)
    ? escalations
    : [escalations];

  return cloneAndFreeze(normalized);
}

function createStageMetadata(configuration) {
  return deepFreeze({
    id: STAGE_ID,
    name: STAGE_NAME,
    domain: STAGE_DOMAIN,
    capability: STAGE_CAPABILITY,
    version: STAGE_VERSION,
    schemaVersion: STAGE_SCHEMA_VERSION,
    mode: "declarative-assessment",
    deterministic: true,
    immutable: true,
    sideEffectFree: true,
    metadataDriven: true,
    configurationDriven: true,
    policyAware: true,
    registryAware: true,
    governanceAware: true,
    complianceAware: true,
    securityAware: true,
    transparencyAware: true,
    accountabilityAware: true,
    humanOversightAware: true,
    safetyAware: true,
    robustnessAware: true,
    reliabilityAware: true,
    resilienceAware: true,
    enabled: configuration.enabled,
  });
}

function resolveAssessmentSource(input) {
  if (!isPlainObject(input)) {
    return deepFreeze({});
  }

  const candidatePaths = [
    "lifecycle.resilience",
    "resilience",
    "assessment.lifecycle.resilience",
    "declarations.lifecycle.resilience",
  ];

  for (const path of candidatePaths) {
    const candidate = getValueAtPath(input, path);

    if (isPlainObject(candidate)) {
      return cloneAndFreeze(candidate);
    }
  }

  return cloneAndFreeze(input);
}

function createDisabledAssessment(configuration) {
  const checks = CHECK_DEFINITIONS.map((definition) =>
    createNotAssessedCheck(
      definition,
      "Lifecycle Resilience Stage is disabled by configuration."
    )
  );

  const summary = deriveSummary(checks);

  return deepFreeze({
    stage: createStageMetadata(configuration),
    assessment: deepFreeze({
      status: ASSESSMENT_STATUS.NOT_ASSESSED,
      assessed: false,
      declarativeOnly: true,
      summary,
      checks: deepFreeze(checks),
      findings: deriveFindings(checks),
      declaredActions: deepFreeze([]),
      declaredEscalations: deepFreeze([]),
    }),
    boundaries: DECLARATIVE_BOUNDARIES,
  });
}

/**
 * Declarative Lifecycle Resilience assessment stage.
 *
 * The class does not retain mutable execution state. Configuration is
 * normalized, cloned and deeply frozen during construction. Every assessment
 * returns a newly created, deterministic and deeply immutable result.
 */
export class AIEnterprisePipelineLifecycleResilienceStage {
  #configuration;

  constructor(configuration = {}) {
    this.#configuration = normalizeConfiguration(configuration);

    Object.freeze(this);
  }

  /**
   * Returns the immutable normalized stage configuration.
   *
   * @returns {Readonly<object>}
   */
  getConfiguration() {
    return this.#configuration;
  }

  /**
   * Returns immutable descriptive metadata for this stage.
   *
   * @returns {Readonly<object>}
   */
  getMetadata() {
    return createStageMetadata(this.#configuration);
  }

  /**
   * Returns the immutable declarative boundaries enforced by the module.
   *
   * @returns {Readonly<object>}
   */
  getBoundaries() {
    return DECLARATIVE_BOUNDARIES;
  }

  /**
   * Returns the immutable check catalogue used by the assessment.
   *
   * @returns {ReadonlyArray<object>}
   */
  getCheckDefinitions() {
    return CHECK_DEFINITIONS;
  }

  /**
   * Produces a deterministic, declarative and deeply immutable resilience
   * assessment.
   *
   * No input object is modified. No runtime control, remediation, workflow,
   * fallback, recovery, restore, failover, fail-safe, escalation, notification,
   * registry mutation, external access or Kernel access is performed.
   *
   * @param {object} input Declarative lifecycle-resilience information.
   * @returns {Readonly<object>} Immutable resilience assessment.
   */
  assess(input = {}) {
    if (!this.#configuration.enabled) {
      return createDisabledAssessment(this.#configuration);
    }

    const source = resolveAssessmentSource(input);

    const checks = deepFreeze(
      CHECK_DEFINITIONS.map((definition) =>
        evaluateCheck(definition, source, this.#configuration)
      )
    );

    const summary = deriveSummary(checks);
    const status = deriveAssessmentStatus(
      summary,
      this.#configuration
    );

    return deepFreeze({
      stage: createStageMetadata(this.#configuration),
      assessment: deepFreeze({
        status,
        assessed: true,
        declarativeOnly: true,
        summary,
        checks,
        findings: deriveFindings(checks),
        declaredActions: deriveDeclaredActions(source),
        declaredEscalations: deriveDeclaredEscalations(source),
      }),
      boundaries: DECLARATIVE_BOUNDARIES,
    });
  }

  /**
   * Alias semantico di assess(), mantenuto privo di logica runtime.
   *
   * @param {object} input Declarative lifecycle-resilience information.
   * @returns {Readonly<object>} Immutable resilience assessment.
   */
  evaluate(input = {}) {
    return this.assess(input);
  }

  /**
   * Alias di integrazione pipeline. Non esegue workflow o controlli runtime.
   *
   * @param {object} input Declarative lifecycle-resilience information.
   * @returns {Readonly<object>} Immutable resilience assessment.
   */
  execute(input = {}) {
    return this.assess(input);
  }
}