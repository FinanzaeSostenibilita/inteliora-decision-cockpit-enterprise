/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Safety Stage
 *
 * Declarative, deterministic and side-effect-free evaluation stage for
 * lifecycle safety metadata, policies, hazards, controls, evidence,
 * human oversight and cross-domain alignment.
 *
 * This module:
 * - does not execute runtime safety controls;
 * - does not activate barriers or fail-safe mechanisms;
 * - does not stop, suspend, restore or modify systems;
 * - does not mutate input data, registries, configurations or operational state;
 * - does not access the Kernel or external sources;
 * - produces only a deeply immutable declarative assessment.
 */

const STAGE_NAME = "AIEnterprisePipelineLifecycleSafetyStage";
const STAGE_DOMAIN = "lifecycle";
const STAGE_CAPABILITY = "safety";
const STAGE_VERSION = "2.0.0";

const DEFAULT_CONFIGURATION = {
  enabled: true,
  strict: true,
  requireMetadata: true,
  requireSafetyScope: true,
  requireSafetyClassification: true,
  requireSafetyPosture: true,
  requireApplicablePolicies: true,
  requireApplicableStandards: true,
  requireSafetyRequirements: true,
  requireSafetyObjectives: true,
  requireSafetyCriteria: true,
  requireDeclaredConstraints: true,
  requireDeclaredAssumptions: true,
  requireDeclaredDependencies: true,
  requireHazards: true,
  requireHazardClassification: true,
  requireHazardSeverity: true,
  requireHazardProbability: true,
  requireHazardExposure: true,
  requirePotentialImpacts: true,
  requireImpactedSubjects: true,
  requireImpactedSystems: true,
  requireImpactedProcesses: true,
  requireImpactedAssets: true,
  requireRiskScenarios: true,
  requireMisuseScenarios: true,
  requireAbuseScenarios: true,
  requireErrorScenarios: true,
  requireFailureScenarios: true,
  requireHazardousConditions: true,
  requireSafeOperatingConditions: true,
  requireOperatingLimits: true,
  requireSafetyThresholds: true,
  requireSafetyMargins: true,
  requirePreventiveControls: true,
  requireProtectiveControls: true,
  requireDetectiveControls: true,
  requireCorrectiveControls: true,
  requireSafetyBarriers: true,
  requireFailSafeMechanisms: true,
  requireControlledDegradation: true,
  requireDeclaredSafeState: true,
  requireSafeStateEntryCriteria: true,
  requireSafeStateExitCriteria: true,
  requireShutdownProcedures: true,
  requireSuspensionProcedures: true,
  requireRecoveryProcedures: true,
  requireHumanIntervention: true,
  requireApprovals: true,
  requireHumanReview: true,
  requireHumanValidation: true,
  requireSafetyTests: true,
  requireSafetyEvidence: true,
  requireTestCoverage: true,
  requireAcceptanceCriteria: true,
  requireDeclaredResults: true,
  requireKnownLimitations: true,
  requireResidualRisks: true,
  requireResidualRiskAcceptance: true,
  requireAcceptanceAuthority: true,
  requireExceptions: false,
  requireWaivers: false,
  requireConflicts: false,
  requireDeadlines: true,
  requireValidity: true,
  requireVersioning: true,
  requireSafetyStatus: true,
  requireSafetyGaps: false,
  requireSafetyRisks: true,
  requireDeclaredActions: true,
  requireDeclaredEscalations: true,
  requiredAlignments: [
    "registry",
    "governance",
    "compliance",
    "security",
    "transparency",
    "accountability",
    "humanOversight",
    "safety",
  ],
};

const FIELD_DEFINITIONS = [
  {
    key: "metadata",
    path: "metadata",
    requirement: "requireMetadata",
    category: "foundation",
  },
  {
    key: "safetyScope",
    path: "safety.scope",
    requirement: "requireSafetyScope",
    category: "foundation",
  },
  {
    key: "safetyClassification",
    path: "safety.classification",
    requirement: "requireSafetyClassification",
    category: "foundation",
  },
  {
    key: "safetyPosture",
    path: "safety.posture",
    requirement: "requireSafetyPosture",
    category: "foundation",
  },
  {
    key: "applicablePolicies",
    path: "safety.policies",
    requirement: "requireApplicablePolicies",
    category: "policy",
  },
  {
    key: "applicableStandards",
    path: "safety.standards",
    requirement: "requireApplicableStandards",
    category: "policy",
  },
  {
    key: "safetyRequirements",
    path: "safety.requirements",
    requirement: "requireSafetyRequirements",
    category: "requirements",
  },
  {
    key: "safetyObjectives",
    path: "safety.objectives",
    requirement: "requireSafetyObjectives",
    category: "requirements",
  },
  {
    key: "safetyCriteria",
    path: "safety.criteria",
    requirement: "requireSafetyCriteria",
    category: "requirements",
  },
  {
    key: "declaredConstraints",
    path: "safety.constraints",
    requirement: "requireDeclaredConstraints",
    category: "requirements",
  },
  {
    key: "declaredAssumptions",
    path: "safety.assumptions",
    requirement: "requireDeclaredAssumptions",
    category: "context",
  },
  {
    key: "declaredDependencies",
    path: "safety.dependencies",
    requirement: "requireDeclaredDependencies",
    category: "context",
  },
  {
    key: "hazards",
    path: "safety.hazards",
    requirement: "requireHazards",
    category: "hazards",
  },
  {
    key: "hazardClassification",
    path: "safety.hazardAssessment.classification",
    requirement: "requireHazardClassification",
    category: "hazards",
  },
  {
    key: "hazardSeverity",
    path: "safety.hazardAssessment.severity",
    requirement: "requireHazardSeverity",
    category: "hazards",
  },
  {
    key: "hazardProbability",
    path: "safety.hazardAssessment.probability",
    requirement: "requireHazardProbability",
    category: "hazards",
  },
  {
    key: "hazardExposure",
    path: "safety.hazardAssessment.exposure",
    requirement: "requireHazardExposure",
    category: "hazards",
  },
  {
    key: "potentialImpacts",
    path: "safety.impacts.potential",
    requirement: "requirePotentialImpacts",
    category: "impact",
  },
  {
    key: "impactedSubjects",
    path: "safety.impacts.subjects",
    requirement: "requireImpactedSubjects",
    category: "impact",
  },
  {
    key: "impactedSystems",
    path: "safety.impacts.systems",
    requirement: "requireImpactedSystems",
    category: "impact",
  },
  {
    key: "impactedProcesses",
    path: "safety.impacts.processes",
    requirement: "requireImpactedProcesses",
    category: "impact",
  },
  {
    key: "impactedAssets",
    path: "safety.impacts.assets",
    requirement: "requireImpactedAssets",
    category: "impact",
  },
  {
    key: "riskScenarios",
    path: "safety.scenarios.risk",
    requirement: "requireRiskScenarios",
    category: "scenarios",
  },
  {
    key: "misuseScenarios",
    path: "safety.scenarios.misuse",
    requirement: "requireMisuseScenarios",
    category: "scenarios",
  },
  {
    key: "abuseScenarios",
    path: "safety.scenarios.abuse",
    requirement: "requireAbuseScenarios",
    category: "scenarios",
  },
  {
    key: "errorScenarios",
    path: "safety.scenarios.error",
    requirement: "requireErrorScenarios",
    category: "scenarios",
  },
  {
    key: "failureScenarios",
    path: "safety.scenarios.failure",
    requirement: "requireFailureScenarios",
    category: "scenarios",
  },
  {
    key: "hazardousConditions",
    path: "safety.conditions.hazardous",
    requirement: "requireHazardousConditions",
    category: "conditions",
  },
  {
    key: "safeOperatingConditions",
    path: "safety.conditions.safeOperating",
    requirement: "requireSafeOperatingConditions",
    category: "conditions",
  },
  {
    key: "operatingLimits",
    path: "safety.operating.limits",
    requirement: "requireOperatingLimits",
    category: "operating-envelope",
  },
  {
    key: "safetyThresholds",
    path: "safety.operating.thresholds",
    requirement: "requireSafetyThresholds",
    category: "operating-envelope",
  },
  {
    key: "safetyMargins",
    path: "safety.operating.margins",
    requirement: "requireSafetyMargins",
    category: "operating-envelope",
  },
  {
    key: "preventiveControls",
    path: "safety.controls.preventive",
    requirement: "requirePreventiveControls",
    category: "controls",
  },
  {
    key: "protectiveControls",
    path: "safety.controls.protective",
    requirement: "requireProtectiveControls",
    category: "controls",
  },
  {
    key: "detectiveControls",
    path: "safety.controls.detective",
    requirement: "requireDetectiveControls",
    category: "controls",
  },
  {
    key: "correctiveControls",
    path: "safety.controls.corrective",
    requirement: "requireCorrectiveControls",
    category: "controls",
  },
  {
    key: "safetyBarriers",
    path: "safety.barriers",
    requirement: "requireSafetyBarriers",
    category: "controls",
  },
  {
    key: "failSafeMechanisms",
    path: "safety.failSafe.mechanisms",
    requirement: "requireFailSafeMechanisms",
    category: "safe-state",
  },
  {
    key: "controlledDegradation",
    path: "safety.failSafe.controlledDegradation",
    requirement: "requireControlledDegradation",
    category: "safe-state",
  },
  {
    key: "declaredSafeState",
    path: "safety.safeState.definition",
    requirement: "requireDeclaredSafeState",
    category: "safe-state",
  },
  {
    key: "safeStateEntryCriteria",
    path: "safety.safeState.entryCriteria",
    requirement: "requireSafeStateEntryCriteria",
    category: "safe-state",
  },
  {
    key: "safeStateExitCriteria",
    path: "safety.safeState.exitCriteria",
    requirement: "requireSafeStateExitCriteria",
    category: "safe-state",
  },
  {
    key: "shutdownProcedures",
    path: "safety.procedures.shutdown",
    requirement: "requireShutdownProcedures",
    category: "procedures",
  },
  {
    key: "suspensionProcedures",
    path: "safety.procedures.suspension",
    requirement: "requireSuspensionProcedures",
    category: "procedures",
  },
  {
    key: "recoveryProcedures",
    path: "safety.procedures.recovery",
    requirement: "requireRecoveryProcedures",
    category: "procedures",
  },
  {
    key: "humanIntervention",
    path: "safety.humanOversight.intervention",
    requirement: "requireHumanIntervention",
    category: "human-oversight",
  },
  {
    key: "approvals",
    path: "safety.humanOversight.approvals",
    requirement: "requireApprovals",
    category: "human-oversight",
  },
  {
    key: "humanReview",
    path: "safety.humanOversight.review",
    requirement: "requireHumanReview",
    category: "human-oversight",
  },
  {
    key: "humanValidation",
    path: "safety.humanOversight.validation",
    requirement: "requireHumanValidation",
    category: "human-oversight",
  },
  {
    key: "safetyTests",
    path: "safety.assurance.tests",
    requirement: "requireSafetyTests",
    category: "assurance",
  },
  {
    key: "safetyEvidence",
    path: "safety.assurance.evidence",
    requirement: "requireSafetyEvidence",
    category: "assurance",
  },
  {
    key: "testCoverage",
    path: "safety.assurance.coverage",
    requirement: "requireTestCoverage",
    category: "assurance",
  },
  {
    key: "acceptanceCriteria",
    path: "safety.assurance.acceptanceCriteria",
    requirement: "requireAcceptanceCriteria",
    category: "assurance",
  },
  {
    key: "declaredResults",
    path: "safety.assurance.results",
    requirement: "requireDeclaredResults",
    category: "assurance",
  },
  {
    key: "knownLimitations",
    path: "safety.limitations",
    requirement: "requireKnownLimitations",
    category: "residual-risk",
  },
  {
    key: "residualRisks",
    path: "safety.residualRisk.risks",
    requirement: "requireResidualRisks",
    category: "residual-risk",
  },
  {
    key: "residualRiskAcceptance",
    path: "safety.residualRisk.acceptance",
    requirement: "requireResidualRiskAcceptance",
    category: "residual-risk",
  },
  {
    key: "acceptanceAuthority",
    path: "safety.residualRisk.acceptanceAuthority",
    requirement: "requireAcceptanceAuthority",
    category: "residual-risk",
  },
  {
    key: "exceptions",
    path: "safety.exceptions",
    requirement: "requireExceptions",
    category: "exceptions",
  },
  {
    key: "waivers",
    path: "safety.waivers",
    requirement: "requireWaivers",
    category: "exceptions",
  },
  {
    key: "conflicts",
    path: "safety.conflicts",
    requirement: "requireConflicts",
    category: "exceptions",
  },
  {
    key: "deadlines",
    path: "safety.lifecycle.deadlines",
    requirement: "requireDeadlines",
    category: "lifecycle",
  },
  {
    key: "validity",
    path: "safety.lifecycle.validity",
    requirement: "requireValidity",
    category: "lifecycle",
  },
  {
    key: "versioning",
    path: "safety.lifecycle.versioning",
    requirement: "requireVersioning",
    category: "lifecycle",
  },
  {
    key: "safetyStatus",
    path: "safety.status",
    requirement: "requireSafetyStatus",
    category: "status",
  },
  {
    key: "safetyGaps",
    path: "safety.gaps",
    requirement: "requireSafetyGaps",
    category: "status",
  },
  {
    key: "safetyRisks",
    path: "safety.risks",
    requirement: "requireSafetyRisks",
    category: "status",
  },
  {
    key: "declaredActions",
    path: "safety.actions",
    requirement: "requireDeclaredActions",
    category: "response",
  },
  {
    key: "declaredEscalations",
    path: "safety.escalations",
    requirement: "requireDeclaredEscalations",
    category: "response",
  },
];

const ALIGNMENT_DEFINITIONS = [
  {
    key: "registry",
    path: "alignments.registry",
  },
  {
    key: "governance",
    path: "alignments.governance",
  },
  {
    key: "compliance",
    path: "alignments.compliance",
  },
  {
    key: "security",
    path: "alignments.security",
  },
  {
    key: "transparency",
    path: "alignments.transparency",
  },
  {
    key: "accountability",
    path: "alignments.accountability",
  },
  {
    key: "humanOversight",
    path: "alignments.humanOversight",
  },
  {
    key: "safety",
    path: "alignments.safety",
  },
];

const PROHIBITED_CAPABILITIES = [
  "runtimeControlExecution",
  "systemShutdown",
  "processSuspension",
  "serviceRecovery",
  "configurationMutation",
  "operationalStateMutation",
  "runtimeRemediation",
  "authorityAssignment",
  "residualRiskApproval",
  "runtimeTesting",
  "barrierActivation",
  "failSafeActivation",
  "workflowExecution",
  "runtimeEscalation",
  "notificationDispatch",
  "registryMutation",
  "externalSourceAccess",
  "kernelAccess",
];

function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function cloneDeclarativeValue(value, references = new WeakMap()) {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "undefined"
  ) {
    return value;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (
    typeof value === "function" ||
    typeof value === "symbol" ||
    value instanceof Date ||
    value instanceof RegExp ||
    value instanceof Map ||
    value instanceof Set ||
    value instanceof WeakMap ||
    value instanceof WeakSet ||
    value instanceof Promise ||
    value instanceof Error ||
    ArrayBuffer.isView(value) ||
    value instanceof ArrayBuffer
  ) {
    return undefined;
  }

  if (references.has(value)) {
    return undefined;
  }

  references.set(value, true);

  if (Array.isArray(value)) {
    const clonedArray = value
      .map((item) => cloneDeclarativeValue(item, references))
      .filter((item) => item !== undefined);

    references.delete(value);

    return clonedArray;
  }

  if (!isPlainObject(value)) {
    references.delete(value);

    return undefined;
  }

  const clonedObject = {};

  Object.keys(value)
    .sort()
    .forEach((key) => {
      const clonedValue = cloneDeclarativeValue(value[key], references);

      if (clonedValue !== undefined) {
        clonedObject[key] = clonedValue;
      }
    });

  references.delete(value);

  return clonedObject;
}

function deepFreeze(value, visited = new WeakSet()) {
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
}

function normalizeConfiguration(configuration) {
  const safeConfiguration = isPlainObject(configuration)
    ? cloneDeclarativeValue(configuration)
    : {};

  const requiredAlignments = Array.isArray(
    safeConfiguration.requiredAlignments,
  )
    ? safeConfiguration.requiredAlignments
        .filter(
          (alignment) =>
            typeof alignment === "string" &&
            ALIGNMENT_DEFINITIONS.some(
              (definition) => definition.key === alignment,
            ),
        )
        .filter(
          (alignment, index, alignments) =>
            alignments.indexOf(alignment) === index,
        )
    : DEFAULT_CONFIGURATION.requiredAlignments;

  return deepFreeze({
    ...DEFAULT_CONFIGURATION,
    ...safeConfiguration,
    requiredAlignments,
  });
}

function readPath(source, path) {
  if (!isPlainObject(source) || typeof path !== "string" || path.length === 0) {
    return undefined;
  }

  return path.split(".").reduce((currentValue, segment) => {
    if (
      currentValue === null ||
      typeof currentValue !== "object" ||
      !Object.prototype.hasOwnProperty.call(currentValue, segment)
    ) {
      return undefined;
    }

    return currentValue[segment];
  }, source);
}

function hasDeclarativeValue(value) {
  if (value === null || value === undefined) {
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

function evaluateField(definition, input, configuration) {
  const value = readPath(input, definition.path);
  const required = configuration[definition.requirement] === true;
  const declared = hasDeclarativeValue(value);

  return {
    key: definition.key,
    path: definition.path,
    category: definition.category,
    required,
    declared,
    status: declared ? "declared" : required ? "missing" : "not-declared",
    value: declared ? cloneDeclarativeValue(value) : null,
  };
}

function evaluateAlignment(definition, input, configuration) {
  const value = readPath(input, definition.path);
  const required = configuration.requiredAlignments.includes(definition.key);
  const declared = hasDeclarativeValue(value);

  return {
    key: definition.key,
    path: definition.path,
    required,
    declared,
    status: declared ? "aligned-declared" : required ? "missing" : "not-declared",
    value: declared ? cloneDeclarativeValue(value) : null,
  };
}

function groupAssessmentsByCategory(assessments) {
  return assessments.reduce((categories, assessment) => {
    if (!categories[assessment.category]) {
      categories[assessment.category] = [];
    }

    categories[assessment.category].push(assessment);

    return categories;
  }, {});
}

function calculateSummary(fieldAssessments, alignmentAssessments) {
  const allAssessments = [...fieldAssessments, ...alignmentAssessments];
  const requiredAssessments = allAssessments.filter(
    (assessment) => assessment.required,
  );
  const declaredAssessments = allAssessments.filter(
    (assessment) => assessment.declared,
  );
  const missingRequiredAssessments = requiredAssessments.filter(
    (assessment) => !assessment.declared,
  );
  const optionalUndeclaredAssessments = allAssessments.filter(
    (assessment) => !assessment.required && !assessment.declared,
  );

  const requiredCount = requiredAssessments.length;
  const satisfiedRequiredCount =
    requiredCount - missingRequiredAssessments.length;

  const coverage =
    requiredCount === 0
      ? 100
      : Number(
          ((satisfiedRequiredCount / requiredCount) * 100).toFixed(2),
        );

  return {
    totalChecks: allAssessments.length,
    requiredChecks: requiredCount,
    declaredChecks: declaredAssessments.length,
    satisfiedRequiredChecks: satisfiedRequiredCount,
    missingRequiredChecks: missingRequiredAssessments.length,
    optionalUndeclaredChecks: optionalUndeclaredAssessments.length,
    requiredCoveragePercentage: coverage,
    complete: missingRequiredAssessments.length === 0,
  };
}

function deriveAssessmentStatus(enabled, validInput, summary) {
  if (!enabled) {
    return "disabled";
  }

  if (!validInput) {
    return "invalid-input";
  }

  if (summary.complete) {
    return "safety-declared";
  }

  return "safety-gaps-declared";
}

function deriveDisposition(enabled, validInput, strict, summary) {
  if (!enabled) {
    return "not-evaluated";
  }

  if (!validInput) {
    return "insufficient-declaration";
  }

  if (summary.complete) {
    return "declaratively-satisfied";
  }

  return strict
    ? "declaratively-not-satisfied"
    : "declaratively-partial";
}

function buildFindings(fieldAssessments, alignmentAssessments) {
  const missingFields = fieldAssessments
    .filter((assessment) => assessment.required && !assessment.declared)
    .map((assessment) => ({
      type: "missing-required-safety-declaration",
      key: assessment.key,
      path: assessment.path,
      category: assessment.category,
      severity: "gap",
    }));

  const missingAlignments = alignmentAssessments
    .filter((assessment) => assessment.required && !assessment.declared)
    .map((assessment) => ({
      type: "missing-required-safety-alignment",
      key: assessment.key,
      path: assessment.path,
      category: "alignment",
      severity: "gap",
    }));

  return [...missingFields, ...missingAlignments];
}

function buildDeclaredActions(findings) {
  return findings.map((finding) => ({
    actionType: "declarative-review-required",
    target: finding.key,
    sourcePath: finding.path,
    category: finding.category,
    execution: "not-executed",
    runtimeEffect: false,
  }));
}

function buildDeclaredEscalations(findings) {
  return findings.map((finding) => ({
    escalationType: "declarative-safety-escalation",
    target: finding.key,
    reason: finding.type,
    execution: "not-executed",
    notificationSent: false,
    authorityAssigned: false,
  }));
}

function buildCapabilityBoundary() {
  return {
    mode: "declarative-assessment-only",
    runtimeExecution: false,
    inputMutation: false,
    configurationMutation: false,
    registryMutation: false,
    kernelAccess: false,
    externalAccess: false,
    workflowExecution: false,
    remediationExecution: false,
    escalationExecution: false,
    notificationDispatch: false,
    prohibitedCapabilities: [...PROHIBITED_CAPABILITIES],
  };
}

export class AIEnterprisePipelineLifecycleSafetyStage {
  static get stageName() {
    return STAGE_NAME;
  }

  static get domain() {
    return STAGE_DOMAIN;
  }

  static get capability() {
    return STAGE_CAPABILITY;
  }

  static get version() {
    return STAGE_VERSION;
  }

  static get metadata() {
    return deepFreeze({
      name: STAGE_NAME,
      domain: STAGE_DOMAIN,
      capability: STAGE_CAPABILITY,
      version: STAGE_VERSION,
      architecture: "Inteliora Enterprise Pipeline",
      mode: "declarative",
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
    });
  }

  static get defaultConfiguration() {
    return deepFreeze(cloneDeclarativeValue(DEFAULT_CONFIGURATION));
  }

  #configuration;

  constructor(configuration = {}) {
    this.#configuration = normalizeConfiguration(configuration);

    Object.freeze(this);
  }

  get configuration() {
    return this.#configuration;
  }

  describe() {
    return deepFreeze({
      stage: AIEnterprisePipelineLifecycleSafetyStage.metadata,
      configuration: cloneDeclarativeValue(this.#configuration),
      fieldDefinitions: cloneDeclarativeValue(FIELD_DEFINITIONS),
      alignmentDefinitions: cloneDeclarativeValue(ALIGNMENT_DEFINITIONS),
      capabilityBoundary: buildCapabilityBoundary(),
    });
  }

  evaluate(input = {}) {
    const validInput = isPlainObject(input);
    const declarativeInput = validInput ? cloneDeclarativeValue(input) : {};
    const enabled = this.#configuration.enabled === true;

    const fieldAssessments = enabled
      ? FIELD_DEFINITIONS.map((definition) =>
          evaluateField(
            definition,
            declarativeInput,
            this.#configuration,
          ),
        )
      : [];

    const alignmentAssessments = enabled
      ? ALIGNMENT_DEFINITIONS.map((definition) =>
          evaluateAlignment(
            definition,
            declarativeInput,
            this.#configuration,
          ),
        )
      : [];

    const summary = calculateSummary(
      fieldAssessments,
      alignmentAssessments,
    );

    const findings =
      enabled && validInput
        ? buildFindings(fieldAssessments, alignmentAssessments)
        : [];

    const declaredActions =
      enabled && validInput ? buildDeclaredActions(findings) : [];

    const declaredEscalations =
      enabled && validInput ? buildDeclaredEscalations(findings) : [];

    const assessment = {
      stage: {
        name: STAGE_NAME,
        domain: STAGE_DOMAIN,
        capability: STAGE_CAPABILITY,
        version: STAGE_VERSION,
      },
      evaluation: {
        mode: "declarative",
        enabled,
        strict: this.#configuration.strict === true,
        deterministic: true,
        sideEffectFree: true,
        validInput,
        status: deriveAssessmentStatus(enabled, validInput, summary),
        disposition: deriveDisposition(
          enabled,
          validInput,
          this.#configuration.strict === true,
          summary,
        ),
      },
      safety: {
        summary,
        categories: groupAssessmentsByCategory(fieldAssessments),
        checks: fieldAssessments,
        findings,
        gaps: findings.filter(
          (finding) =>
            finding.type === "missing-required-safety-declaration",
        ),
        risks: fieldAssessments
          .filter(
            (assessment) =>
              assessment.key === "safetyRisks" ||
              assessment.key === "residualRisks" ||
              assessment.key === "hazards",
          )
          .map((assessment) => ({
            key: assessment.key,
            path: assessment.path,
            declared: assessment.declared,
            value: assessment.value,
          })),
        declaredActions,
        declaredEscalations,
      },
      alignments: {
        summary: {
          total: alignmentAssessments.length,
          required: alignmentAssessments.filter(
            (assessment) => assessment.required,
          ).length,
          declared: alignmentAssessments.filter(
            (assessment) => assessment.declared,
          ).length,
          missingRequired: alignmentAssessments.filter(
            (assessment) =>
              assessment.required && !assessment.declared,
          ).length,
        },
        checks: alignmentAssessments,
      },
      capabilityBoundary: buildCapabilityBoundary(),
      inputSnapshot: declarativeInput,
    };

    return deepFreeze(assessment);
  }
}