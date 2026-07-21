const STAGE_NAME = "AIEnterprisePipelineIntelligenceReliabilityStage";

const REPORT_TYPE = "EnterpriseIntelligenceReliabilityReport";

const RELIABILITY_STATUS = Object.freeze({
  RELIABLE: "reliable",
  CONDITIONALLY_RELIABLE: "conditionally-reliable",
  NOT_RELIABLE: "not-reliable",
  INDETERMINATE: "indeterminate",
});

const RELIABILITY_SEVERITY = Object.freeze({
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
  INFORMATIONAL: "informational",
});

const RELIABILITY_OPERATING_CONDITIONS = Object.freeze([
  "reliable",
  "degraded",
  "limited",
  "unavailable",
]);

const RELIABILITY_RESPONSIBILITY_ROLES = Object.freeze([
  "reliabilityOwner",
  "accountableOwner",
  "responsibleOwner",
]);

const RELIABILITY_CAPABILITY_FIELDS = Object.freeze([
  "continuity",
  "consistency",
  "availability",
  "predictability",
]);

const RELIABILITY_FAILURE_MANAGEMENT_FIELDS = Object.freeze([
  "faultHandling",
  "recovery",
  "fallback",
  "controlledFailure",
]);

const RELIABILITY_LIFECYCLE_PHASES = Object.freeze([
  "design",
  "development",
  "validation",
  "approval",
  "deployment",
  "operation",
  "maintenance",
  "change",
  "retirement",
]);

const RELIABILITY_SECTION_FIELDS = Object.freeze([
  "reliability",
  "intelligenceReliability",
  "enterpriseReliability",
  "reliabilityConfiguration",
  "reliabilityPolicy",
]);

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const normalizeObject = (value) => (isObject(value) ? value : {});

const normalizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeToken = (value) =>
  normalizeString(value)
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");

const normalizeArray = (value) => {
  if (Array.isArray(value)) {
    return value.filter((entry) => entry !== undefined && entry !== null);
  }

  if (value === undefined || value === null || value === "") {
    return [];
  }

  return [value];
};

const stableCompare = (left, right) =>
  String(left).localeCompare(String(right), "en", {
    sensitivity: "base",
    numeric: true,
  });

const uniqueSortedStrings = (value) =>
  Object.freeze(
    [...new Set(normalizeArray(value).map(normalizeString).filter(Boolean))].sort(
      stableCompare,
    ),
  );

const deepFreeze = (value, visited = new WeakSet()) => {
  if (
    value === null ||
    typeof value !== "object" ||
    visited.has(value)
  ) {
    return value;
  }

  visited.add(value);

  for (const key of Object.keys(value)) {
    deepFreeze(value[key], visited);
  }

  return Object.freeze(value);
};

const cloneDeterministically = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministically);
  }

  if (!isObject(value)) {
    return value;
  }

  return Object.keys(value)
    .sort(stableCompare)
    .reduce((result, key) => {
      result[key] = cloneDeterministically(value[key]);
      return result;
    }, {});
};

const readFirstDefined = (source, fields) => {
  const normalizedSource = normalizeObject(source);

  for (const field of fields) {
    if (normalizedSource[field] !== undefined) {
      return normalizedSource[field];
    }
  }

  return undefined;
};

const readReliabilitySection = (source) => {
  const normalizedSource = normalizeObject(source);

  for (const field of RELIABILITY_SECTION_FIELDS) {
    if (isObject(normalizedSource[field])) {
      return normalizedSource[field];
    }
  }

  return {};
};

const collectCandidateSections = (metadata, configuration, policy) => {
  const sources = [
    {
      sourceName: "metadata",
      source: normalizeObject(metadata),
    },
    {
      sourceName: "configuration",
      source: normalizeObject(configuration),
    },
    {
      sourceName: "policy",
      source: normalizeObject(policy),
    },
  ];

  return sources.map(({ sourceName, source }) => ({
    sourceName,
    root: source,
    reliability: readReliabilitySection(source),
  }));
};

const extractCollection = (sections, fields) => {
  const values = [];

  for (const section of sections) {
    const candidates = [section.reliability, section.root];

    for (const candidate of candidates) {
      const declaredValue = readFirstDefined(candidate, fields);
      values.push(...normalizeArray(declaredValue));
    }
  }

  return values;
};

const extractObjectCollection = (sections, fields) =>
  extractCollection(sections, fields)
    .map((entry) => {
      if (isObject(entry)) {
        return cloneDeterministically(entry);
      }

      const value = normalizeString(entry);

      return value
        ? {
            id: value,
            name: value,
          }
        : null;
    })
    .filter(Boolean);

const extractStringCollection = (sections, fields) =>
  uniqueSortedStrings(extractCollection(sections, fields));

const extractDeclaredBoolean = (sections, fields) => {
  for (const section of sections) {
    const candidates = [section.reliability, section.root];

    for (const candidate of candidates) {
      for (const field of fields) {
        if (typeof candidate[field] === "boolean") {
          return candidate[field];
        }
      }
    }
  }

  return undefined;
};

const extractDeclaredValue = (sections, fields) => {
  for (const section of sections) {
    const candidates = [section.reliability, section.root];

    for (const candidate of candidates) {
      const value = readFirstDefined(candidate, fields);

      if (value !== undefined) {
        return cloneDeterministically(value);
      }
    }
  }

  return undefined;
};

const normalizeDefinition = (definition, index) => {
  const normalizedDefinition = normalizeObject(definition);

  const id =
    normalizeString(
      readFirstDefined(normalizedDefinition, [
        "id",
        "definitionId",
        "intelligenceId",
        "key",
        "name",
      ]),
    ) || `intelligence-definition-${String(index + 1).padStart(4, "0")}`;

  const name =
    normalizeString(
      readFirstDefined(normalizedDefinition, [
        "name",
        "displayName",
        "title",
        "label",
      ]),
    ) || id;

  return {
    id,
    name,
    definition: normalizedDefinition,
  };
};

const extractRegisteredDefinitions = (metadata, configuration, policy) => {
  const candidates = [
    metadata?.intelligenceDefinitions,
    metadata?.definitions,
    metadata?.registry?.definitions,
    metadata?.intelligenceRegistry?.definitions,
    configuration?.intelligenceDefinitions,
    configuration?.definitions,
    configuration?.registry?.definitions,
    configuration?.intelligenceRegistry?.definitions,
    policy?.intelligenceDefinitions,
    policy?.definitions,
    policy?.registry?.definitions,
    policy?.intelligenceRegistry?.definitions,
  ];

  const definitions = candidates.find(Array.isArray) ?? [];

  return definitions
    .map(normalizeDefinition)
    .sort((left, right) => stableCompare(left.id, right.id));
};

const createFinding = ({
  code,
  severity,
  category,
  message,
  field,
  evidence = [],
}) =>
  deepFreeze({
    code,
    severity,
    category,
    message,
    field,
    evidence: uniqueSortedStrings(evidence),
  });

const createMissingFinding = ({
  code,
  category,
  field,
  message,
  severity = RELIABILITY_SEVERITY.HIGH,
}) =>
  createFinding({
    code,
    severity,
    category,
    field,
    message,
  });

const evaluateRequiredCollection = ({
  findings,
  collection,
  code,
  category,
  field,
  message,
  severity,
}) => {
  if (collection.length === 0) {
    findings.push(
      createMissingFinding({
        code,
        category,
        field,
        message,
        severity,
      }),
    );
  }
};

const evaluateRequiredValue = ({
  findings,
  value,
  code,
  category,
  field,
  message,
  severity,
}) => {
  const missing =
    value === undefined ||
    value === null ||
    normalizeString(value) === "";

  if (missing) {
    findings.push(
      createMissingFinding({
        code,
        category,
        field,
        message,
        severity,
      }),
    );
  }
};

const evaluateOwners = ({ findings, owners }) => {
  for (const role of RELIABILITY_RESPONSIBILITY_ROLES) {
    const value = owners[role];

    if (!normalizeString(value)) {
      findings.push(
        createMissingFinding({
          code: `RELIABILITY_${role
            .replace(/([A-Z])/g, "_$1")
            .toUpperCase()}_MISSING`,
          severity: RELIABILITY_SEVERITY.HIGH,
          category: "ownership",
          field: role,
          message: `The declared reliability ${role} is missing.`,
        }),
      );
    }
  }

  const declaredOwners = RELIABILITY_RESPONSIBILITY_ROLES.map((role) =>
    normalizeString(owners[role]),
  ).filter(Boolean);

  if (
    declaredOwners.length === RELIABILITY_RESPONSIBILITY_ROLES.length &&
    new Set(declaredOwners).size === 1
  ) {
    findings.push(
      createFinding({
        code: "RELIABILITY_OWNERSHIP_CONCENTRATION",
        severity: RELIABILITY_SEVERITY.MEDIUM,
        category: "ownership",
        field: "owners",
        message:
          "All declared reliability ownership roles are assigned to the same owner.",
        evidence: declaredOwners,
      }),
    );
  }
};

const evaluateCapabilityRequirements = ({ findings, capabilities }) => {
  for (const field of RELIABILITY_CAPABILITY_FIELDS) {
    const capability = capabilities[field];

    if (
      capability === undefined ||
      capability === null ||
      (Array.isArray(capability) && capability.length === 0) ||
      (isObject(capability) && Object.keys(capability).length === 0) ||
      normalizeString(capability) === ""
    ) {
      findings.push(
        createMissingFinding({
          code: `RELIABILITY_${field.toUpperCase()}_REQUIREMENT_MISSING`,
          severity: RELIABILITY_SEVERITY.HIGH,
          category: "capability",
          field,
          message: `The declared reliability requirement for ${field} is missing.`,
        }),
      );
    }
  }
};

const evaluateFailureManagement = ({
  findings,
  failureManagement,
}) => {
  for (const field of RELIABILITY_FAILURE_MANAGEMENT_FIELDS) {
    const capability = failureManagement[field];

    if (
      capability === undefined ||
      capability === null ||
      (Array.isArray(capability) && capability.length === 0) ||
      (isObject(capability) && Object.keys(capability).length === 0) ||
      normalizeString(capability) === ""
    ) {
      findings.push(
        createMissingFinding({
          code: `RELIABILITY_${field.toUpperCase()}_MISSING`,
          severity: RELIABILITY_SEVERITY.HIGH,
          category: "failure-management",
          field,
          message: `The declared reliability ${field} requirements are missing.`,
        }),
      );
    }
  }
};

const evaluateOperatingConditions = ({
  findings,
  operatingConditions,
}) => {
  const declaredConditions = new Set(
    operatingConditions.map((entry) => {
      if (isObject(entry)) {
        return normalizeToken(
          readFirstDefined(entry, [
            "condition",
            "state",
            "status",
            "name",
            "id",
          ]),
        );
      }

      return normalizeToken(entry);
    }),
  );

  for (const requiredCondition of RELIABILITY_OPERATING_CONDITIONS) {
    if (!declaredConditions.has(requiredCondition)) {
      findings.push(
        createMissingFinding({
          code: `RELIABILITY_OPERATING_CONDITION_${requiredCondition.toUpperCase()}_MISSING`,
          severity:
            requiredCondition === "reliable"
              ? RELIABILITY_SEVERITY.HIGH
              : RELIABILITY_SEVERITY.MEDIUM,
          category: "operating-condition",
          field: "operatingConditions",
          message: `The ${requiredCondition} reliability operating condition is not declared.`,
        }),
      );
    }
  }
};

const evaluateLifecycleResponsibilities = ({
  findings,
  lifecycleResponsibilities,
}) => {
  const declaredPhases = new Set(
    lifecycleResponsibilities.map((entry) => {
      if (isObject(entry)) {
        return normalizeToken(
          readFirstDefined(entry, [
            "phase",
            "lifecyclePhase",
            "stage",
            "name",
            "id",
          ]),
        );
      }

      return normalizeToken(entry);
    }),
  );

  if (declaredPhases.size === 0) {
    findings.push(
      createMissingFinding({
        code: "RELIABILITY_LIFECYCLE_RESPONSIBILITIES_MISSING",
        severity: RELIABILITY_SEVERITY.HIGH,
        category: "lifecycle",
        field: "lifecycleResponsibilities",
        message:
          "Reliability responsibilities across the Intelligence lifecycle are not declared.",
      }),
    );

    return;
  }

  for (const phase of RELIABILITY_LIFECYCLE_PHASES) {
    if (!declaredPhases.has(phase)) {
      findings.push(
        createFinding({
          code: `RELIABILITY_LIFECYCLE_PHASE_${phase.toUpperCase()}_MISSING`,
          severity: RELIABILITY_SEVERITY.MEDIUM,
          category: "lifecycle",
          field: "lifecycleResponsibilities",
          message: `Reliability responsibility for the ${phase} lifecycle phase is not declared.`,
        }),
      );
    }
  }
};

const evaluateThresholdConsistency = ({
  findings,
  levels,
  thresholds,
  limits,
  tolerances,
}) => {
  const hasLevels = levels.length > 0;
  const hasThresholds = thresholds.length > 0;
  const hasLimits = limits.length > 0;
  const hasTolerances = tolerances.length > 0;

  if (
    hasLevels &&
    !hasThresholds &&
    !hasLimits &&
    !hasTolerances
  ) {
    findings.push(
      createFinding({
        code: "RELIABILITY_LEVELS_WITHOUT_BOUNDARIES",
        severity: RELIABILITY_SEVERITY.HIGH,
        category: "threshold",
        field: "levels",
        message:
          "Reliability levels are declared without thresholds, limits or tolerances.",
      }),
    );
  }

  if (
    (hasThresholds || hasLimits || hasTolerances) &&
    !hasLevels
  ) {
    findings.push(
      createFinding({
        code: "RELIABILITY_BOUNDARIES_WITHOUT_LEVELS",
        severity: RELIABILITY_SEVERITY.MEDIUM,
        category: "threshold",
        field: "levels",
        message:
          "Reliability thresholds, limits or tolerances are declared without reliability levels.",
      }),
    );
  }
};

const evaluateExceptions = ({ findings, exceptions }) => {
  for (const [index, exception] of exceptions.entries()) {
    const normalizedException = normalizeObject(exception);

    const authority = normalizeString(
      readFirstDefined(normalizedException, [
        "authority",
        "approvedBy",
        "authorizedBy",
        "approvalAuthority",
        "exceptionAuthority",
        "waiverAuthority",
      ]),
    );

    const rationale = normalizeString(
      readFirstDefined(normalizedException, [
        "rationale",
        "reason",
        "justification",
        "description",
      ]),
    );

    if (!authority) {
      findings.push(
        createFinding({
          code: "RELIABILITY_EXCEPTION_AUTHORITY_MISSING",
          severity: RELIABILITY_SEVERITY.HIGH,
          category: "exception",
          field: `exceptions[${index}].authority`,
          message:
            "A declared reliability exception, exclusion or waiver has no declared authority.",
        }),
      );
    }

    if (!rationale) {
      findings.push(
        createFinding({
          code: "RELIABILITY_EXCEPTION_RATIONALE_MISSING",
          severity: RELIABILITY_SEVERITY.MEDIUM,
          category: "exception",
          field: `exceptions[${index}].rationale`,
          message:
            "A declared reliability exception, exclusion or waiver has no declared rationale.",
        }),
      );
    }
  }
};

const evaluateDeclaredConflicts = ({
  findings,
  conflicts,
  overlaps,
  inconsistencies,
}) => {
  for (const conflict of conflicts) {
    findings.push(
      createFinding({
        code: "RELIABILITY_DECLARED_CONFLICT",
        severity: RELIABILITY_SEVERITY.HIGH,
        category: "consistency",
        field: "conflicts",
        message: "A reliability conflict is explicitly declared.",
        evidence: [isObject(conflict) ? JSON.stringify(conflict) : conflict],
      }),
    );
  }

  for (const overlap of overlaps) {
    findings.push(
      createFinding({
        code: "RELIABILITY_DECLARED_OVERLAP",
        severity: RELIABILITY_SEVERITY.MEDIUM,
        category: "consistency",
        field: "overlaps",
        message: "A reliability overlap is explicitly declared.",
        evidence: [isObject(overlap) ? JSON.stringify(overlap) : overlap],
      }),
    );
  }

  for (const inconsistency of inconsistencies) {
    findings.push(
      createFinding({
        code: "RELIABILITY_DECLARED_INCONSISTENCY",
        severity: RELIABILITY_SEVERITY.HIGH,
        category: "consistency",
        field: "inconsistencies",
        message: "A reliability inconsistency is explicitly declared.",
        evidence: [
          isObject(inconsistency)
            ? JSON.stringify(inconsistency)
            : inconsistency,
        ],
      }),
    );
  }
};

const countFindingsBySeverity = (findings) => {
  const counts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    informational: 0,
  };

  for (const finding of findings) {
    if (Object.hasOwn(counts, finding.severity)) {
      counts[finding.severity] += 1;
    }
  }

  return deepFreeze(counts);
};

const determineReliabilityStatus = ({
  findings,
  declaredStatus,
  declaredReliable,
}) => {
  const normalizedStatus = normalizeToken(declaredStatus);

  if (
    [
      "reliable",
      "compliant",
      "approved",
      "satisfied",
      "meets-requirements",
    ].includes(normalizedStatus)
  ) {
    return RELIABILITY_STATUS.RELIABLE;
  }

  if (
    [
      "conditionally-reliable",
      "conditional",
      "partially-reliable",
      "degraded",
      "limited",
    ].includes(normalizedStatus)
  ) {
    return RELIABILITY_STATUS.CONDITIONALLY_RELIABLE;
  }

  if (
    [
      "not-reliable",
      "unreliable",
      "non-compliant",
      "rejected",
      "failed",
      "unavailable",
    ].includes(normalizedStatus)
  ) {
    return RELIABILITY_STATUS.NOT_RELIABLE;
  }

  if (declaredReliable === true) {
    return RELIABILITY_STATUS.RELIABLE;
  }

  if (declaredReliable === false) {
    return RELIABILITY_STATUS.NOT_RELIABLE;
  }

  const severities = countFindingsBySeverity(findings);

  if (severities.critical > 0 || severities.high > 0) {
    return RELIABILITY_STATUS.NOT_RELIABLE;
  }

  if (severities.medium > 0 || severities.low > 0) {
    return RELIABILITY_STATUS.CONDITIONALLY_RELIABLE;
  }

  if (findings.length === 0) {
    return RELIABILITY_STATUS.RELIABLE;
  }

  return RELIABILITY_STATUS.INDETERMINATE;
};

const calculateDeclarativeCompleteness = ({
  principles,
  requirements,
  criteria,
  scopes,
  classifications,
  objectives,
  owners,
  capabilities,
  failureCategories,
  failureSources,
  failureScenarios,
  failureConditions,
  risks,
  impacts,
  levels,
  thresholds,
  limits,
  tolerances,
  operatingConditions,
  failureManagement,
  controls,
  measures,
  safeguards,
  barriers,
  supervisionRequirements,
  reviewRequirements,
  approvalRequirements,
  attestationRequirements,
  lifecycleResponsibilities,
  dependencies,
  assumptions,
  constraints,
  conditions,
}) => {
  const checks = [
    principles.length > 0,
    requirements.length > 0,
    criteria.length > 0,
    scopes.length > 0,
    classifications.length > 0,
    objectives.length > 0,
    Boolean(normalizeString(owners.reliabilityOwner)),
    Boolean(normalizeString(owners.accountableOwner)),
    Boolean(normalizeString(owners.responsibleOwner)),
    capabilities.continuity !== undefined,
    capabilities.consistency !== undefined,
    capabilities.availability !== undefined,
    capabilities.predictability !== undefined,
    failureCategories.length > 0,
    failureSources.length > 0,
    failureScenarios.length > 0,
    failureConditions.length > 0,
    risks.length > 0,
    impacts.length > 0,
    levels.length > 0,
    thresholds.length > 0 || limits.length > 0 || tolerances.length > 0,
    operatingConditions.length > 0,
    failureManagement.faultHandling !== undefined,
    failureManagement.recovery !== undefined,
    failureManagement.fallback !== undefined,
    failureManagement.controlledFailure !== undefined,
    controls.length > 0,
    measures.length > 0,
    safeguards.length > 0,
    barriers.length > 0,
    supervisionRequirements.length > 0,
    reviewRequirements.length > 0,
    approvalRequirements.length > 0,
    attestationRequirements.length > 0,
    lifecycleResponsibilities.length > 0,
    dependencies.length > 0,
    assumptions.length > 0,
    constraints.length > 0,
    conditions.length > 0,
  ];

  const completedChecks = checks.filter(Boolean).length;

  return deepFreeze({
    declaredElements: completedChecks,
    expectedElements: checks.length,
    ratio:
      checks.length === 0
        ? 0
        : Number((completedChecks / checks.length).toFixed(4)),
  });
};

const evaluateDefinitionReliability = ({
  id,
  name,
  definition,
  metadata,
  configuration,
  policy,
}) => {
  const sections = collectCandidateSections(
    {
      ...normalizeObject(metadata),
      definition,
    },
    configuration,
    policy,
  );

  const principles = extractStringCollection(sections, [
    "principles",
    "reliabilityPrinciples",
  ]);

  const requirements = extractObjectCollection(sections, [
    "requirements",
    "reliabilityRequirements",
  ]);

  const criteria = extractObjectCollection(sections, [
    "criteria",
    "reliabilityCriteria",
  ]);

  const scopes = extractStringCollection(sections, [
    "scopes",
    "scope",
    "reliabilityScopes",
    "reliabilityScope",
  ]);

  const classifications = extractStringCollection(sections, [
    "classifications",
    "classification",
    "reliabilityClassifications",
    "reliabilityClassification",
  ]);

  const objectives = extractObjectCollection(sections, [
    "objectives",
    "reliabilityObjectives",
  ]);

  const responsibilities = extractObjectCollection(sections, [
    "responsibilities",
    "reliabilityResponsibilities",
  ]);

  const authorities = extractObjectCollection(sections, [
    "authorities",
    "authority",
    "reliabilityAuthorities",
    "reliabilityAuthority",
  ]);

  const owners = {
    reliabilityOwner: extractDeclaredValue(sections, [
      "reliabilityOwner",
      "owner",
    ]),
    accountableOwner: extractDeclaredValue(sections, [
      "accountableOwner",
      "accountable",
    ]),
    responsibleOwner: extractDeclaredValue(sections, [
      "responsibleOwner",
      "responsible",
    ]),
  };

  const capabilities = {
    continuity: extractDeclaredValue(sections, [
      "continuity",
      "continuityRequirements",
      "reliabilityContinuity",
    ]),
    consistency: extractDeclaredValue(sections, [
      "consistency",
      "consistencyRequirements",
      "reliabilityConsistency",
    ]),
    availability: extractDeclaredValue(sections, [
      "availability",
      "availabilityRequirements",
      "reliabilityAvailability",
    ]),
    predictability: extractDeclaredValue(sections, [
      "predictability",
      "predictableBehavior",
      "predictableBehaviour",
      "behaviorPredictability",
      "behaviourPredictability",
    ]),
  };

  const failureCategories = extractObjectCollection(sections, [
    "failureCategories",
    "failureCategory",
    "categories",
  ]);

  const failureSources = extractObjectCollection(sections, [
    "failureSources",
    "failureSource",
    "sources",
  ]);

  const failureScenarios = extractObjectCollection(sections, [
    "failureScenarios",
    "failureScenario",
    "scenarios",
  ]);

  const failureConditions = extractObjectCollection(sections, [
    "failureConditions",
    "failureCondition",
  ]);

  const risks = extractObjectCollection(sections, [
    "risks",
    "reliabilityRisks",
  ]);

  const impacts = extractObjectCollection(sections, [
    "impacts",
    "reliabilityImpacts",
  ]);

  const levels = extractObjectCollection(sections, [
    "levels",
    "reliabilityLevels",
  ]);

  const thresholds = extractObjectCollection(sections, [
    "thresholds",
    "reliabilityThresholds",
  ]);

  const limits = extractObjectCollection(sections, [
    "limits",
    "reliabilityLimits",
  ]);

  const tolerances = extractObjectCollection(sections, [
    "tolerances",
    "reliabilityTolerances",
  ]);

  const operatingConditions = extractObjectCollection(sections, [
    "operatingConditions",
    "reliabilityOperatingConditions",
    "operationalStates",
    "reliabilityStates",
  ]);

  const failureManagement = {
    faultHandling: extractDeclaredValue(sections, [
      "faultHandling",
      "faultHandlingRequirements",
    ]),
    recovery: extractDeclaredValue(sections, [
      "recovery",
      "recoveryRequirements",
    ]),
    fallback: extractDeclaredValue(sections, [
      "fallback",
      "fallbackRequirements",
    ]),
    controlledFailure: extractDeclaredValue(sections, [
      "controlledFailure",
      "controlledFailureRequirements",
    ]),
  };

  const controls = extractObjectCollection(sections, [
    "controls",
    "reliabilityControls",
  ]);

  const measures = extractObjectCollection(sections, [
    "measures",
    "reliabilityMeasures",
  ]);

  const safeguards = extractObjectCollection(sections, [
    "safeguards",
    "reliabilitySafeguards",
  ]);

  const barriers = extractObjectCollection(sections, [
    "barriers",
    "reliabilityBarriers",
  ]);

  const supervisionRequirements = extractObjectCollection(sections, [
    "supervisionRequirements",
    "reliabilitySupervisionRequirements",
  ]);

  const reviewRequirements = extractObjectCollection(sections, [
    "reviewRequirements",
    "reliabilityReviewRequirements",
  ]);

  const approvalRequirements = extractObjectCollection(sections, [
    "approvalRequirements",
    "reliabilityApprovalRequirements",
  ]);

  const attestationRequirements = extractObjectCollection(sections, [
    "attestationRequirements",
    "reliabilityAttestationRequirements",
  ]);

  const lifecycleResponsibilities = extractObjectCollection(sections, [
    "lifecycleResponsibilities",
    "reliabilityLifecycleResponsibilities",
  ]);

  const dependencies = extractObjectCollection(sections, [
    "dependencies",
    "reliabilityDependencies",
  ]);

  const assumptions = extractObjectCollection(sections, [
    "assumptions",
    "reliabilityAssumptions",
  ]);

  const constraints = extractObjectCollection(sections, [
    "constraints",
    "reliabilityConstraints",
  ]);

  const conditions = extractObjectCollection(sections, [
    "conditions",
    "reliabilityConditions",
  ]);

  const exceptions = extractObjectCollection(sections, [
    "exceptions",
    "reliabilityExceptions",
  ]);

  const exclusions = extractObjectCollection(sections, [
    "exclusions",
    "reliabilityExclusions",
  ]);

  const waivers = extractObjectCollection(sections, [
    "waivers",
    "derogations",
    "reliabilityWaivers",
    "reliabilityDerogations",
  ]);

  const omissions = extractObjectCollection(sections, [
    "omissions",
    "reliabilityOmissions",
  ]);

  const conflicts = extractObjectCollection(sections, [
    "conflicts",
    "reliabilityConflicts",
  ]);

  const overlaps = extractObjectCollection(sections, [
    "overlaps",
    "reliabilityOverlaps",
  ]);

  const inconsistencies = extractObjectCollection(sections, [
    "inconsistencies",
    "reliabilityInconsistencies",
  ]);

  const findings = [];

  evaluateRequiredCollection({
    findings,
    collection: principles,
    code: "RELIABILITY_PRINCIPLES_MISSING",
    category: "principle",
    field: "principles",
    message: "Reliability principles are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: requirements,
    code: "RELIABILITY_REQUIREMENTS_MISSING",
    category: "requirement",
    field: "requirements",
    message: "Reliability requirements are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: criteria,
    code: "RELIABILITY_CRITERIA_MISSING",
    category: "criterion",
    field: "criteria",
    message: "Reliability criteria are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: scopes,
    code: "RELIABILITY_SCOPE_MISSING",
    category: "scope",
    field: "scopes",
    message: "The reliability scope is not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: classifications,
    code: "RELIABILITY_CLASSIFICATION_MISSING",
    category: "classification",
    field: "classifications",
    message: "Reliability classifications are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: objectives,
    code: "RELIABILITY_OBJECTIVES_MISSING",
    category: "objective",
    field: "objectives",
    message: "Reliability objectives are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: responsibilities,
    code: "RELIABILITY_RESPONSIBILITIES_MISSING",
    category: "responsibility",
    field: "responsibilities",
    message: "Reliability responsibilities are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: authorities,
    code: "RELIABILITY_AUTHORITIES_MISSING",
    category: "authority",
    field: "authorities",
    message: "Reliability authorities are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateOwners({
    findings,
    owners,
  });

  evaluateCapabilityRequirements({
    findings,
    capabilities,
  });

  evaluateRequiredCollection({
    findings,
    collection: failureCategories,
    code: "RELIABILITY_FAILURE_CATEGORIES_MISSING",
    category: "failure",
    field: "failureCategories",
    message: "Reliability failure categories are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: failureSources,
    code: "RELIABILITY_FAILURE_SOURCES_MISSING",
    category: "failure",
    field: "failureSources",
    message: "Reliability failure sources are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: failureScenarios,
    code: "RELIABILITY_FAILURE_SCENARIOS_MISSING",
    category: "failure",
    field: "failureScenarios",
    message: "Reliability failure scenarios are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: failureConditions,
    code: "RELIABILITY_FAILURE_CONDITIONS_MISSING",
    category: "failure",
    field: "failureConditions",
    message: "Reliability failure conditions are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: risks,
    code: "RELIABILITY_RISKS_MISSING",
    category: "risk",
    field: "risks",
    message: "Reliability risks are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: impacts,
    code: "RELIABILITY_IMPACTS_MISSING",
    category: "impact",
    field: "impacts",
    message: "Reliability impacts are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateThresholdConsistency({
    findings,
    levels,
    thresholds,
    limits,
    tolerances,
  });

  evaluateOperatingConditions({
    findings,
    operatingConditions,
  });

  evaluateFailureManagement({
    findings,
    failureManagement,
  });

  evaluateRequiredCollection({
    findings,
    collection: controls,
    code: "RELIABILITY_CONTROLS_MISSING",
    category: "control",
    field: "controls",
    message: "Reliability controls are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: measures,
    code: "RELIABILITY_MEASURES_MISSING",
    category: "measure",
    field: "measures",
    message: "Reliability measures are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: safeguards,
    code: "RELIABILITY_SAFEGUARDS_MISSING",
    category: "safeguard",
    field: "safeguards",
    message: "Reliability safeguards are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: barriers,
    code: "RELIABILITY_BARRIERS_MISSING",
    category: "barrier",
    field: "barriers",
    message: "Reliability barriers are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: supervisionRequirements,
    code: "RELIABILITY_SUPERVISION_REQUIREMENTS_MISSING",
    category: "supervision",
    field: "supervisionRequirements",
    message: "Reliability supervision requirements are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: reviewRequirements,
    code: "RELIABILITY_REVIEW_REQUIREMENTS_MISSING",
    category: "review",
    field: "reviewRequirements",
    message: "Reliability review requirements are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: approvalRequirements,
    code: "RELIABILITY_APPROVAL_REQUIREMENTS_MISSING",
    category: "approval",
    field: "approvalRequirements",
    message: "Reliability approval requirements are not declared.",
    severity: RELIABILITY_SEVERITY.HIGH,
  });

  evaluateRequiredCollection({
    findings,
    collection: attestationRequirements,
    code: "RELIABILITY_ATTESTATION_REQUIREMENTS_MISSING",
    category: "attestation",
    field: "attestationRequirements",
    message: "Reliability attestation requirements are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateLifecycleResponsibilities({
    findings,
    lifecycleResponsibilities,
  });

  evaluateRequiredCollection({
    findings,
    collection: dependencies,
    code: "RELIABILITY_DEPENDENCIES_MISSING",
    category: "dependency",
    field: "dependencies",
    message: "Reliability dependencies are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: assumptions,
    code: "RELIABILITY_ASSUMPTIONS_MISSING",
    category: "assumption",
    field: "assumptions",
    message: "Reliability assumptions are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: constraints,
    code: "RELIABILITY_CONSTRAINTS_MISSING",
    category: "constraint",
    field: "constraints",
    message: "Reliability constraints are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateRequiredCollection({
    findings,
    collection: conditions,
    code: "RELIABILITY_CONDITIONS_MISSING",
    category: "condition",
    field: "conditions",
    message: "Reliability conditions are not declared.",
    severity: RELIABILITY_SEVERITY.MEDIUM,
  });

  evaluateExceptions({
    findings,
    exceptions: [...exceptions, ...exclusions, ...waivers],
  });

  for (const omission of omissions) {
    findings.push(
      createFinding({
        code: "RELIABILITY_DECLARED_OMISSION",
        severity: RELIABILITY_SEVERITY.HIGH,
        category: "completeness",
        field: "omissions",
        message: "A reliability omission is explicitly declared.",
        evidence: [isObject(omission) ? JSON.stringify(omission) : omission],
      }),
    );
  }

  evaluateDeclaredConflicts({
    findings,
    conflicts,
    overlaps,
    inconsistencies,
  });

  findings.sort((left, right) => {
    const severityOrder = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
      informational: 4,
    };

    return (
      severityOrder[left.severity] - severityOrder[right.severity] ||
      stableCompare(left.code, right.code) ||
      stableCompare(left.field, right.field)
    );
  });

  const declaredStatus = extractDeclaredValue(sections, [
    "reliabilityStatus",
    "status",
    "assessmentStatus",
  ]);

  const declaredReliable = extractDeclaredBoolean(sections, [
    "reliable",
    "isReliable",
    "reliabilitySatisfied",
    "meetsReliabilityRequirements",
  ]);

  const completeness = calculateDeclarativeCompleteness({
    principles,
    requirements,
    criteria,
    scopes,
    classifications,
    objectives,
    owners,
    capabilities,
    failureCategories,
    failureSources,
    failureScenarios,
    failureConditions,
    risks,
    impacts,
    levels,
    thresholds,
    limits,
    tolerances,
    operatingConditions,
    failureManagement,
    controls,
    measures,
    safeguards,
    barriers,
    supervisionRequirements,
    reviewRequirements,
    approvalRequirements,
    attestationRequirements,
    lifecycleResponsibilities,
    dependencies,
    assumptions,
    constraints,
    conditions,
  });

  const status = determineReliabilityStatus({
    findings,
    declaredStatus,
    declaredReliable,
  });

  return deepFreeze({
    definitionId: id,
    definitionName: name,
    status,
    completeness,
    declaration: {
      principles,
      requirements: deepFreeze(requirements),
      criteria: deepFreeze(criteria),
      scopes,
      classifications,
      objectives: deepFreeze(objectives),
      responsibilities: deepFreeze(responsibilities),
      authorities: deepFreeze(authorities),
      owners: deepFreeze(cloneDeterministically(owners)),
      capabilities: deepFreeze(cloneDeterministically(capabilities)),
      failureCategories: deepFreeze(failureCategories),
      failureSources: deepFreeze(failureSources),
      failureScenarios: deepFreeze(failureScenarios),
      failureConditions: deepFreeze(failureConditions),
      risks: deepFreeze(risks),
      impacts: deepFreeze(impacts),
      levels: deepFreeze(levels),
      thresholds: deepFreeze(thresholds),
      limits: deepFreeze(limits),
      tolerances: deepFreeze(tolerances),
      operatingConditions: deepFreeze(operatingConditions),
      failureManagement: deepFreeze(
        cloneDeterministically(failureManagement),
      ),
      controls: deepFreeze(controls),
      measures: deepFreeze(measures),
      safeguards: deepFreeze(safeguards),
      barriers: deepFreeze(barriers),
      supervisionRequirements: deepFreeze(supervisionRequirements),
      reviewRequirements: deepFreeze(reviewRequirements),
      approvalRequirements: deepFreeze(approvalRequirements),
      attestationRequirements: deepFreeze(attestationRequirements),
      lifecycleResponsibilities: deepFreeze(lifecycleResponsibilities),
      dependencies: deepFreeze(dependencies),
      assumptions: deepFreeze(assumptions),
      constraints: deepFreeze(constraints),
      conditions: deepFreeze(conditions),
      exceptions: deepFreeze(exceptions),
      exclusions: deepFreeze(exclusions),
      waivers: deepFreeze(waivers),
      omissions: deepFreeze(omissions),
      conflicts: deepFreeze(conflicts),
      overlaps: deepFreeze(overlaps),
      inconsistencies: deepFreeze(inconsistencies),
    },
    findings: deepFreeze(findings),
    findingSummary: countFindingsBySeverity(findings),
  });
};

const buildAggregateStatus = (evaluations) => {
  if (evaluations.length === 0) {
    return RELIABILITY_STATUS.INDETERMINATE;
  }

  if (
    evaluations.some(
      ({ status }) => status === RELIABILITY_STATUS.NOT_RELIABLE,
    )
  ) {
    return RELIABILITY_STATUS.NOT_RELIABLE;
  }

  if (
    evaluations.some(
      ({ status }) =>
        status === RELIABILITY_STATUS.CONDITIONALLY_RELIABLE,
    )
  ) {
    return RELIABILITY_STATUS.CONDITIONALLY_RELIABLE;
  }

  if (
    evaluations.every(
      ({ status }) => status === RELIABILITY_STATUS.RELIABLE,
    )
  ) {
    return RELIABILITY_STATUS.RELIABLE;
  }

  return RELIABILITY_STATUS.INDETERMINATE;
};

const buildAggregateFindingSummary = (evaluations) => {
  const aggregate = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    informational: 0,
  };

  for (const evaluation of evaluations) {
    for (const severity of Object.keys(aggregate)) {
      aggregate[severity] +=
        evaluation.findingSummary[severity] ?? 0;
    }
  }

  return deepFreeze(aggregate);
};

const buildAggregateCompleteness = (evaluations) => {
  const declaredElements = evaluations.reduce(
    (total, evaluation) =>
      total + evaluation.completeness.declaredElements,
    0,
  );

  const expectedElements = evaluations.reduce(
    (total, evaluation) =>
      total + evaluation.completeness.expectedElements,
    0,
  );

  return deepFreeze({
    declaredElements,
    expectedElements,
    ratio:
      expectedElements === 0
        ? 0
        : Number((declaredElements / expectedElements).toFixed(4)),
  });
};

export class AIEnterprisePipelineIntelligenceReliabilityStage {
  static stageName = STAGE_NAME;

  static reportName = REPORT_TYPE;

  static evaluate({
    metadata = {},
    configuration = {},
    policy = {},
  } = {}) {
    const normalizedMetadata = normalizeObject(metadata);
    const normalizedConfiguration = normalizeObject(configuration);
    const normalizedPolicy = normalizeObject(policy);

    const definitions = extractRegisteredDefinitions(
      normalizedMetadata,
      normalizedConfiguration,
      normalizedPolicy,
    );

    const evaluations =
      definitions.length > 0
        ? definitions.map(({ id, name, definition }) =>
            evaluateDefinitionReliability({
              id,
              name,
              definition,
              metadata: normalizedMetadata,
              configuration: normalizedConfiguration,
              policy: normalizedPolicy,
            }),
          )
        : [
            evaluateDefinitionReliability({
              id: "enterprise-intelligence",
              name: "Enterprise Intelligence",
              definition: {},
              metadata: normalizedMetadata,
              configuration: normalizedConfiguration,
              policy: normalizedPolicy,
            }),
          ];

    const status = buildAggregateStatus(evaluations);

    const report = {
      reportType: REPORT_TYPE,
      stage: STAGE_NAME,
      domain: "intelligence",
      concern: "reliability",
      evaluationMode: "declarative-only",
      status,
      summary: {
        evaluatedDefinitions: evaluations.length,
        reliableDefinitions: evaluations.filter(
          ({ status: definitionStatus }) =>
            definitionStatus === RELIABILITY_STATUS.RELIABLE,
        ).length,
        conditionallyReliableDefinitions: evaluations.filter(
          ({ status: definitionStatus }) =>
            definitionStatus ===
            RELIABILITY_STATUS.CONDITIONALLY_RELIABLE,
        ).length,
        notReliableDefinitions: evaluations.filter(
          ({ status: definitionStatus }) =>
            definitionStatus ===
            RELIABILITY_STATUS.NOT_RELIABLE,
        ).length,
        indeterminateDefinitions: evaluations.filter(
          ({ status: definitionStatus }) =>
            definitionStatus ===
            RELIABILITY_STATUS.INDETERMINATE,
        ).length,
        findings: buildAggregateFindingSummary(evaluations),
        completeness: buildAggregateCompleteness(evaluations),
      },
      evaluations,
      constraints: {
        consumesOnly: Object.freeze([
          "metadata",
          "configuration",
          "policy",
        ]),
        declarativeOnly: true,
        runtimeDataAccessed: false,
        operationalReliabilityVerified: false,
        modelsQueried: false,
        inferencePerformed: false,
        externalSystemsAccessed: false,
        networkCallsPerformed: false,
        testsExecuted: false,
        failuresSimulated: false,
        configurationsModified: false,
        thresholdsModified: false,
        alertsGenerated: false,
        sideEffectsProduced: false,
        timestampsUsed: false,
        nondeterministicValuesUsed: false,
        kernelAccessed: false,
      },
    };

    return deepFreeze(report);
  }

  evaluate(input = {}) {
    return AIEnterprisePipelineIntelligenceReliabilityStage.evaluate(input);
  }

  execute(input = {}) {
    return this.evaluate(input);
  }

  run(input = {}) {
    return this.evaluate(input);
  }
}