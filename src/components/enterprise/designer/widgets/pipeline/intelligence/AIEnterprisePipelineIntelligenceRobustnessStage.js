/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Intelligence Robustness Stage
 *
 * Path:
 * src/components/enterprise/designer/widgets/pipeline/intelligence/
 * AIEnterprisePipelineIntelligenceRobustnessStage.js
 *
 * Scope:
 * Declarative Intelligence robustness assessment only.
 *
 * Inputs:
 * - metadata
 * - configuration
 * - policy
 *
 * Characteristics:
 * - intelligence-only
 * - immutable
 * - deterministic
 * - side-effect free
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - kernel-independent
 */

const STAGE_NAME =
  "AIEnterprisePipelineIntelligenceRobustnessStage";

const STAGE_VERSION = "2.0.0";

const REPORT_TYPE =
  "enterprise-intelligence-robustness-report";

const ROBUSTNESS_FIELDS = Object.freeze({
  principles: Object.freeze([
    "robustnessPrinciples",
    "principles",
  ]),

  requirements: Object.freeze([
    "robustnessRequirements",
    "requirements",
  ]),

  criteria: Object.freeze([
    "robustnessCriteria",
    "criteria",
  ]),

  scopes: Object.freeze([
    "robustnessScopes",
    "scopes",
    "scope",
  ]),

  classifications: Object.freeze([
    "robustnessClassifications",
    "classifications",
    "classification",
  ]),

  objectives: Object.freeze([
    "robustnessObjectives",
    "objectives",
  ]),

  responsibilities: Object.freeze([
    "robustnessResponsibilities",
    "responsibilities",
  ]),

  ownership: Object.freeze([
    "robustnessOwnership",
    "ownership",
  ]),

  authorities: Object.freeze([
    "robustnessAuthorities",
    "authorities",
    "authority",
  ]),

  robustnessOwner: Object.freeze([
    "robustnessOwner",
    "owner",
  ]),

  accountableOwner: Object.freeze([
    "robustnessAccountableOwner",
    "accountableOwner",
  ]),

  responsibleOwner: Object.freeze([
    "robustnessResponsibleOwner",
    "responsibleOwner",
  ]),

  stabilityRequirements: Object.freeze([
    "stabilityRequirements",
    "robustnessStabilityRequirements",
  ]),

  resistanceRequirements: Object.freeze([
    "resistanceRequirements",
    "robustnessResistanceRequirements",
  ]),

  toleranceRequirements: Object.freeze([
    "toleranceRequirements",
    "robustnessToleranceRequirements",
  ]),

  controlledAdaptabilityRequirements: Object.freeze([
    "controlledAdaptabilityRequirements",
    "adaptabilityRequirements",
    "robustnessAdaptabilityRequirements",
  ]),

  perturbationCategories: Object.freeze([
    "perturbationCategories",
    "robustnessPerturbationCategories",
  ]),

  perturbationSources: Object.freeze([
    "perturbationSources",
    "robustnessPerturbationSources",
  ]),

  perturbationScenarios: Object.freeze([
    "perturbationScenarios",
    "robustnessPerturbationScenarios",
  ]),

  perturbationConditions: Object.freeze([
    "perturbationConditions",
    "robustnessPerturbationConditions",
  ]),

  risks: Object.freeze([
    "robustnessRisks",
    "risks",
  ]),

  impacts: Object.freeze([
    "robustnessImpacts",
    "impacts",
  ]),

  levels: Object.freeze([
    "robustnessLevels",
    "levels",
  ]),

  thresholds: Object.freeze([
    "robustnessThresholds",
    "thresholds",
  ]),

  limits: Object.freeze([
    "robustnessLimits",
    "limits",
  ]),

  tolerances: Object.freeze([
    "robustnessTolerances",
    "tolerances",
  ]),

  nominalConditions: Object.freeze([
    "nominalOperatingConditions",
    "nominalConditions",
  ]),

  degradedConditions: Object.freeze([
    "degradedOperatingConditions",
    "degradedConditions",
  ]),

  limitedConditions: Object.freeze([
    "limitedOperatingConditions",
    "limitedConditions",
  ]),

  unavailableConditions: Object.freeze([
    "unavailableOperatingConditions",
    "unavailableConditions",
  ]),

  faultToleranceRequirements: Object.freeze([
    "faultToleranceRequirements",
    "robustnessFaultToleranceRequirements",
  ]),

  disturbanceToleranceRequirements: Object.freeze([
    "disturbanceToleranceRequirements",
    "robustnessDisturbanceToleranceRequirements",
  ]),

  controlledDegradationRequirements: Object.freeze([
    "controlledDegradationRequirements",
    "robustnessControlledDegradationRequirements",
  ]),

  controls: Object.freeze([
    "robustnessControls",
    "controls",
  ]),

  measures: Object.freeze([
    "robustnessMeasures",
    "measures",
  ]),

  safeguards: Object.freeze([
    "robustnessSafeguards",
    "safeguards",
  ]),

  barriers: Object.freeze([
    "robustnessBarriers",
    "barriers",
  ]),

  supervisionRequirements: Object.freeze([
    "robustnessSupervisionRequirements",
    "supervisionRequirements",
  ]),

  reviewRequirements: Object.freeze([
    "robustnessReviewRequirements",
    "reviewRequirements",
  ]),

  approvalRequirements: Object.freeze([
    "robustnessApprovalRequirements",
    "approvalRequirements",
  ]),

  attestationRequirements: Object.freeze([
    "robustnessAttestationRequirements",
    "attestationRequirements",
  ]),

  lifecycleResponsibilities: Object.freeze([
    "robustnessLifecycleResponsibilities",
    "lifecycleResponsibilities",
  ]),

  dependencies: Object.freeze([
    "robustnessDependencies",
    "dependencies",
  ]),

  assumptions: Object.freeze([
    "robustnessAssumptions",
    "assumptions",
  ]),

  constraints: Object.freeze([
    "robustnessConstraints",
    "constraints",
  ]),

  conditions: Object.freeze([
    "robustnessConditions",
    "conditions",
  ]),

  exceptions: Object.freeze([
    "robustnessExceptions",
    "exceptions",
  ]),

  exclusions: Object.freeze([
    "robustnessExclusions",
    "exclusions",
  ]),

  derogations: Object.freeze([
    "robustnessDerogations",
    "derogations",
  ]),

  exceptionAuthorities: Object.freeze([
    "robustnessExceptionAuthorities",
    "exceptionAuthorities",
  ]),
});

const EMPTY_OBJECT = Object.freeze({});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const cloneDeterministicValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministicValue);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = cloneDeterministicValue(value[key]);
        return result;
      }, {});
  }

  return value;
};

const deepFreeze = (value, visited = new WeakSet()) => {
  if (value === null || typeof value !== "object") {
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

const normalizeObject = (value) =>
  isPlainObject(value)
    ? cloneDeterministicValue(value)
    : {};

const normalizeCollection = (value) => {
  if (value === undefined || value === null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map(cloneDeterministicValue);
  }

  return [cloneDeterministicValue(value)];
};

const normalizeIdentifier = (value, fallback) => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (
    typeof value === "number" ||
    typeof value === "bigint" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return fallback;
};

const selectFirstDefinedValue = (
  source,
  candidateFields,
) => {
  for (const field of candidateFields) {
    if (
      source[field] !== undefined &&
      source[field] !== null
    ) {
      return source[field];
    }
  }

  return undefined;
};

const readRobustnessSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.robustness,
    source.intelligenceRobustness,
    source.intelligence?.robustness,
  ];

  const selectedSection = candidates.find(isPlainObject);

  return selectedSection
    ? normalizeObject(selectedSection)
    : {};
};

const extractCollection = (
  sources,
  candidateFields,
) => {
  for (const source of sources) {
    const selectedValue = selectFirstDefinedValue(
      source,
      candidateFields,
    );

    if (
      selectedValue !== undefined &&
      selectedValue !== null
    ) {
      return normalizeCollection(selectedValue);
    }
  }

  return [];
};

const extractScalar = (
  sources,
  candidateFields,
) => {
  for (const source of sources) {
    const selectedValue = selectFirstDefinedValue(
      source,
      candidateFields,
    );

    if (
      selectedValue !== undefined &&
      selectedValue !== null
    ) {
      return cloneDeterministicValue(selectedValue);
    }
  }

  return null;
};

const hasDeclaredValue = (value) => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  return value !== undefined && value !== null;
};

const canonicalizeValue = (value) =>
  JSON.stringify(cloneDeterministicValue(value));

const containsEquivalentValue = (
  collection,
  candidate,
) => {
  const canonicalCandidate = canonicalizeValue(candidate);

  return collection.some(
    (item) =>
      canonicalizeValue(item) === canonicalCandidate,
  );
};

const findDuplicateValues = (collection) => {
  const occurrences = new Map();

  collection.forEach((item) => {
    const canonicalValue = canonicalizeValue(item);
    const current = occurrences.get(canonicalValue);

    if (current) {
      current.count += 1;
    } else {
      occurrences.set(canonicalValue, {
        value: cloneDeterministicValue(item),
        count: 1,
      });
    }
  });

  return Array.from(occurrences.values())
    .filter((entry) => entry.count > 1)
    .sort((left, right) =>
      canonicalizeValue(left.value).localeCompare(
        canonicalizeValue(right.value),
      ),
    );
};

const evaluateDeclaredConsistency = ({
  field,
  metadataValue,
  configurationValue,
  policyValue,
}) => {
  const declaredValues = [
    {
      source: "metadata",
      value: metadataValue,
    },
    {
      source: "configuration",
      value: configurationValue,
    },
    {
      source: "policy",
      value: policyValue,
    },
  ].filter(({ value }) => hasDeclaredValue(value));

  if (declaredValues.length < 2) {
    return null;
  }

  const canonicalValues = new Set(
    declaredValues.map(({ value }) =>
      canonicalizeValue(value),
    ),
  );

  if (canonicalValues.size <= 1) {
    return null;
  }

  return {
    type: "declarative-conflict",
    field,
    sources: declaredValues.map(({ source }) => source),
    declaredValues: declaredValues.reduce(
      (result, entry) => {
        result[entry.source] = cloneDeterministicValue(
          entry.value,
        );

        return result;
      },
      {},
    ),
  };
};

const collectDeclaredFields = ({
  metadataSection,
  configurationSection,
  policySection,
}) =>
  Object.keys(ROBUSTNESS_FIELDS)
    .sort()
    .reduce((result, field) => {
      const candidateFields = ROBUSTNESS_FIELDS[field];

      const metadataValue = selectFirstDefinedValue(
        metadataSection,
        candidateFields,
      );

      const configurationValue =
        selectFirstDefinedValue(
          configurationSection,
          candidateFields,
        );

      const policyValue = selectFirstDefinedValue(
        policySection,
        candidateFields,
      );

      result[field] = {
        metadata: cloneDeterministicValue(
          metadataValue,
        ),
        configuration: cloneDeterministicValue(
          configurationValue,
        ),
        policy: cloneDeterministicValue(policyValue),
      };

      return result;
    }, {});

const evaluateOmissions = (evaluation) => {
  const requiredFields = [
    "principles",
    "requirements",
    "criteria",
    "scopes",
    "classifications",
    "objectives",
    "responsibilities",
    "ownership",
    "authorities",
    "robustnessOwner",
    "accountableOwner",
    "responsibleOwner",
    "stabilityRequirements",
    "resistanceRequirements",
    "toleranceRequirements",
    "controlledAdaptabilityRequirements",
    "perturbationCategories",
    "perturbationSources",
    "perturbationScenarios",
    "perturbationConditions",
    "risks",
    "impacts",
    "levels",
    "thresholds",
    "limits",
    "tolerances",
    "nominalConditions",
    "degradedConditions",
    "limitedConditions",
    "unavailableConditions",
    "faultToleranceRequirements",
    "disturbanceToleranceRequirements",
    "controlledDegradationRequirements",
    "controls",
    "measures",
    "safeguards",
    "barriers",
    "supervisionRequirements",
    "reviewRequirements",
    "approvalRequirements",
    "attestationRequirements",
    "lifecycleResponsibilities",
    "dependencies",
    "assumptions",
    "constraints",
    "conditions",
  ];

  return requiredFields
    .filter(
      (field) =>
        !hasDeclaredValue(evaluation[field]),
    )
    .map((field) => ({
      type: "declarative-omission",
      field,
    }));
};

const evaluateConflicts = ({
  metadataSection,
  configurationSection,
  policySection,
}) =>
  Object.keys(ROBUSTNESS_FIELDS)
    .sort()
    .map((field) =>
      evaluateDeclaredConsistency({
        field,
        metadataValue: selectFirstDefinedValue(
          metadataSection,
          ROBUSTNESS_FIELDS[field],
        ),
        configurationValue:
          selectFirstDefinedValue(
            configurationSection,
            ROBUSTNESS_FIELDS[field],
          ),
        policyValue: selectFirstDefinedValue(
          policySection,
          ROBUSTNESS_FIELDS[field],
        ),
      }),
    )
    .filter(Boolean);

const evaluateOverlaps = (evaluation) => {
  const collectionFields = Object.keys(evaluation)
    .sort()
    .filter((field) =>
      Array.isArray(evaluation[field]),
    );

  const internalDuplicates = collectionFields.flatMap(
    (field) =>
      findDuplicateValues(evaluation[field]).map(
        (duplicate) => ({
          type: "internal-declarative-overlap",
          field,
          value: duplicate.value,
          occurrences: duplicate.count,
        }),
      ),
  );

  const crossFieldOverlaps = [];

  for (
    let leftIndex = 0;
    leftIndex < collectionFields.length;
    leftIndex += 1
  ) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < collectionFields.length;
      rightIndex += 1
    ) {
      const leftField = collectionFields[leftIndex];
      const rightField = collectionFields[rightIndex];

      evaluation[leftField].forEach((item) => {
        if (
          containsEquivalentValue(
            evaluation[rightField],
            item,
          )
        ) {
          crossFieldOverlaps.push({
            type: "cross-field-declarative-overlap",
            fields: [leftField, rightField],
            value: cloneDeterministicValue(item),
          });
        }
      });
    }
  }

  return [
    ...internalDuplicates,
    ...crossFieldOverlaps,
  ];
};

const evaluateInconsistencies = (evaluation) => {
  const inconsistencies = [];

  if (
    hasDeclaredValue(evaluation.exceptions) &&
    !hasDeclaredValue(
      evaluation.exceptionAuthorities,
    )
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "exceptions",
      relatedField: "exceptionAuthorities",
      reason:
        "Robustness exceptions are declared without corresponding authorities.",
    });
  }

  if (
    hasDeclaredValue(evaluation.derogations) &&
    !hasDeclaredValue(
      evaluation.exceptionAuthorities,
    )
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "derogations",
      relatedField: "exceptionAuthorities",
      reason:
        "Robustness derogations are declared without corresponding authorities.",
    });
  }

  if (
    hasDeclaredValue(evaluation.exclusions) &&
    !hasDeclaredValue(
      evaluation.exceptionAuthorities,
    )
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "exclusions",
      relatedField: "exceptionAuthorities",
      reason:
        "Robustness exclusions are declared without corresponding authorities.",
    });
  }

  if (
    hasDeclaredValue(evaluation.thresholds) &&
    !hasDeclaredValue(evaluation.levels)
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "thresholds",
      relatedField: "levels",
      reason:
        "Robustness thresholds are declared without robustness levels.",
    });
  }

  if (
    hasDeclaredValue(evaluation.tolerances) &&
    !hasDeclaredValue(evaluation.limits)
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "tolerances",
      relatedField: "limits",
      reason:
        "Robustness tolerances are declared without robustness limits.",
    });
  }

  if (
    hasDeclaredValue(
      evaluation.controlledDegradationRequirements,
    ) &&
    !hasDeclaredValue(
      evaluation.degradedConditions,
    )
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "controlledDegradationRequirements",
      relatedField: "degradedConditions",
      reason:
        "Controlled degradation requirements are declared without degraded operating conditions.",
    });
  }

  if (
    hasDeclaredValue(
      evaluation.faultToleranceRequirements,
    ) &&
    !hasDeclaredValue(evaluation.controls)
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "faultToleranceRequirements",
      relatedField: "controls",
      reason:
        "Fault tolerance requirements are declared without robustness controls.",
    });
  }

  if (
    hasDeclaredValue(
      evaluation.disturbanceToleranceRequirements,
    ) &&
    !hasDeclaredValue(
      evaluation.perturbationScenarios,
    )
  ) {
    inconsistencies.push({
      type: "declarative-inconsistency",
      field: "disturbanceToleranceRequirements",
      relatedField: "perturbationScenarios",
      reason:
        "Disturbance tolerance requirements are declared without perturbation scenarios.",
    });
  }

  return inconsistencies;
};

const determineEvaluationStatus = ({
  evaluation,
  omissions,
  conflicts,
  inconsistencies,
}) => {
  const hasDeclaration = Object.values(
    evaluation,
  ).some(hasDeclaredValue);

  if (!hasDeclaration) {
    return "indeterminate";
  }

  if (
    conflicts.length > 0 ||
    inconsistencies.length > 0
  ) {
    return "not-robust";
  }

  if (omissions.length > 0) {
    return "indeterminate";
  }

  return "robust";
};

const evaluateIntelligenceDefinition = ({
  definition,
  index,
}) => {
  const metadata = normalizeObject(
    definition.metadata,
  );

  const configuration = normalizeObject(
    definition.configuration,
  );

  const policy = normalizeObject(definition.policy);

  const metadataSection =
    readRobustnessSection(metadata);

  const configurationSection =
    readRobustnessSection(configuration);

  const policySection =
    readRobustnessSection(policy);

  const sources = [
    policySection,
    configurationSection,
    metadataSection,
  ];

  const evaluation = Object.keys(
    ROBUSTNESS_FIELDS,
  )
    .sort()
    .reduce((result, field) => {
      const candidateFields =
        ROBUSTNESS_FIELDS[field];

      const scalarFields = new Set([
        "robustnessOwner",
        "accountableOwner",
        "responsibleOwner",
      ]);

      result[field] = scalarFields.has(field)
        ? extractScalar(sources, candidateFields)
        : extractCollection(
            sources,
            candidateFields,
          );

      return result;
    }, {});

  const declaredFields = collectDeclaredFields({
    metadataSection,
    configurationSection,
    policySection,
  });

  const omissions = evaluateOmissions(evaluation);

  const conflicts = evaluateConflicts({
    metadataSection,
    configurationSection,
    policySection,
  });

  const overlaps = evaluateOverlaps(evaluation);

  const inconsistencies =
    evaluateInconsistencies(evaluation);

  const status = determineEvaluationStatus({
    evaluation,
    omissions,
    conflicts,
    inconsistencies,
  });

  const definitionId = normalizeIdentifier(
    definition.id ??
      definition.identifier ??
      metadata.id ??
      metadata.identifier ??
      configuration.id ??
      configuration.identifier,
    `intelligence-definition-${index + 1}`,
  );

  return deepFreeze({
    definitionId,
    status,
    robustness: evaluation,
    declaredFields,
    findings: {
      omissions,
      conflicts,
      overlaps,
      inconsistencies,
    },
  });
};

const readRegisteredDefinitions = ({
  metadata,
  configuration,
  policy,
}) => {
  const candidates = [
    configuration.intelligenceDefinitions,
    configuration.registeredIntelligenceDefinitions,
    configuration.intelligence?.definitions,
    metadata.intelligenceDefinitions,
    metadata.registeredIntelligenceDefinitions,
    metadata.intelligence?.definitions,
    policy.intelligenceDefinitions,
    policy.registeredIntelligenceDefinitions,
    policy.intelligence?.definitions,
  ];

  const selectedDefinitions = candidates.find(
    Array.isArray,
  );

  if (selectedDefinitions) {
    return selectedDefinitions.map((definition) => {
      if (!isPlainObject(definition)) {
        return {
          metadata: {},
          configuration: {},
          policy: {},
        };
      }

      return {
        ...normalizeObject(definition),
        metadata: normalizeObject(
          definition.metadata,
        ),
        configuration: normalizeObject(
          definition.configuration,
        ),
        policy: normalizeObject(
          definition.policy,
        ),
      };
    });
  }

  const hasDirectDefinition =
    isPlainObject(metadata.intelligence) ||
    isPlainObject(configuration.intelligence) ||
    isPlainObject(policy.intelligence) ||
    isPlainObject(metadata.robustness) ||
    isPlainObject(configuration.robustness) ||
    isPlainObject(policy.robustness);

  if (!hasDirectDefinition) {
    return [];
  }

  return [
    {
      id:
        metadata.id ??
        configuration.id ??
        policy.id ??
        "intelligence-definition-1",
      metadata,
      configuration,
      policy,
    },
  ];
};

const aggregateEvaluationCollection = (
  evaluations,
  field,
) =>
  evaluations.flatMap((evaluation) =>
    normalizeCollection(
      evaluation.robustness[field],
    ),
  );

const createEnterpriseIntelligenceRobustnessReport = ({
  metadata,
  configuration,
  policy,
}) => {
  const normalizedMetadata = normalizeObject(metadata);
  const normalizedConfiguration =
    normalizeObject(configuration);
  const normalizedPolicy = normalizeObject(policy);

  const definitions = readRegisteredDefinitions({
    metadata: normalizedMetadata,
    configuration: normalizedConfiguration,
    policy: normalizedPolicy,
  });

  const evaluations = definitions.map(
    (definition, index) =>
      evaluateIntelligenceDefinition({
        definition,
        index,
      }),
  );

  const robustDefinitions = evaluations.filter(
    ({ status }) => status === "robust",
  );

  const notRobustDefinitions = evaluations.filter(
    ({ status }) => status === "not-robust",
  );

  const indeterminateDefinitions =
    evaluations.filter(
      ({ status }) => status === "indeterminate",
    );

  const report = {
    reportType: REPORT_TYPE,
    stage: STAGE_NAME,
    stageVersion: STAGE_VERSION,
    domain: "intelligence",
    capability: "robustness",
    assessmentMode: "declarative-only",

    summary: {
      registeredDefinitions: evaluations.length,
      robustDefinitions: robustDefinitions.length,
      notRobustDefinitions:
        notRobustDefinitions.length,
      indeterminateDefinitions:
        indeterminateDefinitions.length,
      declaredOmissions: evaluations.reduce(
        (total, evaluation) =>
          total +
          evaluation.findings.omissions.length,
        0,
      ),
      declaredConflicts: evaluations.reduce(
        (total, evaluation) =>
          total +
          evaluation.findings.conflicts.length,
        0,
      ),
      declaredOverlaps: evaluations.reduce(
        (total, evaluation) =>
          total +
          evaluation.findings.overlaps.length,
        0,
      ),
      declaredInconsistencies:
        evaluations.reduce(
          (total, evaluation) =>
            total +
            evaluation.findings
              .inconsistencies.length,
          0,
        ),
    },

    robustDefinitions: robustDefinitions.map(
      ({ definitionId }) => definitionId,
    ),

    notRobustDefinitions:
      notRobustDefinitions.map(
        ({ definitionId }) => definitionId,
      ),

    indeterminateDefinitions:
      indeterminateDefinitions.map(
        ({ definitionId }) => definitionId,
      ),

    principles: aggregateEvaluationCollection(
      evaluations,
      "principles",
    ),

    requirements: aggregateEvaluationCollection(
      evaluations,
      "requirements",
    ),

    criteria: aggregateEvaluationCollection(
      evaluations,
      "criteria",
    ),

    scopes: aggregateEvaluationCollection(
      evaluations,
      "scopes",
    ),

    classifications:
      aggregateEvaluationCollection(
        evaluations,
        "classifications",
      ),

    objectives: aggregateEvaluationCollection(
      evaluations,
      "objectives",
    ),

    responsibilities:
      aggregateEvaluationCollection(
        evaluations,
        "responsibilities",
      ),

    ownership: aggregateEvaluationCollection(
      evaluations,
      "ownership",
    ),

    authorities: aggregateEvaluationCollection(
      evaluations,
      "authorities",
    ),

    robustnessOwners: evaluations
      .map(
        ({ robustness }) =>
          robustness.robustnessOwner,
      )
      .filter(hasDeclaredValue),

    accountableOwners: evaluations
      .map(
        ({ robustness }) =>
          robustness.accountableOwner,
      )
      .filter(hasDeclaredValue),

    responsibleOwners: evaluations
      .map(
        ({ robustness }) =>
          robustness.responsibleOwner,
      )
      .filter(hasDeclaredValue),

    stabilityRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "stabilityRequirements",
      ),

    resistanceRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "resistanceRequirements",
      ),

    toleranceRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "toleranceRequirements",
      ),

    controlledAdaptabilityRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "controlledAdaptabilityRequirements",
      ),

    perturbationCategories:
      aggregateEvaluationCollection(
        evaluations,
        "perturbationCategories",
      ),

    perturbationSources:
      aggregateEvaluationCollection(
        evaluations,
        "perturbationSources",
      ),

    perturbationScenarios:
      aggregateEvaluationCollection(
        evaluations,
        "perturbationScenarios",
      ),

    perturbationConditions:
      aggregateEvaluationCollection(
        evaluations,
        "perturbationConditions",
      ),

    robustnessRisks:
      aggregateEvaluationCollection(
        evaluations,
        "risks",
      ),

    robustnessImpacts:
      aggregateEvaluationCollection(
        evaluations,
        "impacts",
      ),

    robustnessLevels:
      aggregateEvaluationCollection(
        evaluations,
        "levels",
      ),

    robustnessThresholds:
      aggregateEvaluationCollection(
        evaluations,
        "thresholds",
      ),

    robustnessLimits:
      aggregateEvaluationCollection(
        evaluations,
        "limits",
      ),

    robustnessTolerances:
      aggregateEvaluationCollection(
        evaluations,
        "tolerances",
      ),

    nominalOperatingConditions:
      aggregateEvaluationCollection(
        evaluations,
        "nominalConditions",
      ),

    degradedOperatingConditions:
      aggregateEvaluationCollection(
        evaluations,
        "degradedConditions",
      ),

    limitedOperatingConditions:
      aggregateEvaluationCollection(
        evaluations,
        "limitedConditions",
      ),

    unavailableOperatingConditions:
      aggregateEvaluationCollection(
        evaluations,
        "unavailableConditions",
      ),

    faultToleranceRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "faultToleranceRequirements",
      ),

    disturbanceToleranceRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "disturbanceToleranceRequirements",
      ),

    controlledDegradationRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "controlledDegradationRequirements",
      ),

    robustnessControls:
      aggregateEvaluationCollection(
        evaluations,
        "controls",
      ),

    robustnessMeasures:
      aggregateEvaluationCollection(
        evaluations,
        "measures",
      ),

    robustnessSafeguards:
      aggregateEvaluationCollection(
        evaluations,
        "safeguards",
      ),

    robustnessBarriers:
      aggregateEvaluationCollection(
        evaluations,
        "barriers",
      ),

    supervisionRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "supervisionRequirements",
      ),

    reviewRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "reviewRequirements",
      ),

    approvalRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "approvalRequirements",
      ),

    attestationRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "attestationRequirements",
      ),

    lifecycleResponsibilities:
      aggregateEvaluationCollection(
        evaluations,
        "lifecycleResponsibilities",
      ),

    robustnessDependencies:
      aggregateEvaluationCollection(
        evaluations,
        "dependencies",
      ),

    robustnessAssumptions:
      aggregateEvaluationCollection(
        evaluations,
        "assumptions",
      ),

    robustnessConstraints:
      aggregateEvaluationCollection(
        evaluations,
        "constraints",
      ),

    robustnessConditions:
      aggregateEvaluationCollection(
        evaluations,
        "conditions",
      ),

    robustnessExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "exceptions",
      ),

    robustnessExclusions:
      aggregateEvaluationCollection(
        evaluations,
        "exclusions",
      ),

    robustnessDerogations:
      aggregateEvaluationCollection(
        evaluations,
        "derogations",
      ),

    exceptionAuthorities:
      aggregateEvaluationCollection(
        evaluations,
        "exceptionAuthorities",
      ),

    intelligenceEvaluations: evaluations,

    declaredInput: {
      metadata: normalizedMetadata,
      configuration: normalizedConfiguration,
      policy: normalizedPolicy,
    },
  };

  return deepFreeze(report);
};

export class AIEnterprisePipelineIntelligenceRobustnessStage {
  constructor({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = {}) {
    this.metadata = deepFreeze(
      normalizeObject(metadata),
    );

    this.configuration = deepFreeze(
      normalizeObject(configuration),
    );

    this.policy = deepFreeze(
      normalizeObject(policy),
    );

    Object.freeze(this);
  }

  execute() {
    return createEnterpriseIntelligenceRobustnessReport(
      {
        metadata: this.metadata,
        configuration: this.configuration,
        policy: this.policy,
      },
    );
  }

  static execute({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = {}) {
    return createEnterpriseIntelligenceRobustnessReport(
      {
        metadata: deepFreeze(
          normalizeObject(metadata),
        ),
        configuration: deepFreeze(
          normalizeObject(configuration),
        ),
        policy: deepFreeze(
          normalizeObject(policy),
        ),
      },
    );
  }
}