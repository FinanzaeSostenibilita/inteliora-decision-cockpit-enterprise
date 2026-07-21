/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Validation Stage
 *
 * Valuta esclusivamente informazioni dichiarative provenienti da:
 * - metadata;
 * - configuration;
 * - policy.
 *
 * Il modulo è:
 * - integration-only;
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven;
 * - completamente disaccoppiato dal Kernel.
 */

const VALIDATION_STATUS = Object.freeze({
  VALIDATED: "validated",
  NOT_VALIDATED: "not-validated",
  INDETERMINATE: "indeterminate",
});

const VALIDATION_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const VALIDATION_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "validationRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "validationLevels",
    "levels",
  ]),
  scopes: Object.freeze([
    "validationScopes",
    "validationScope",
    "scopes",
    "scope",
  ]),
  criteria: Object.freeze([
    "validationCriteria",
    "criteria",
  ]),
  rules: Object.freeze([
    "validationRules",
    "rules",
  ]),
  states: Object.freeze([
    "validationStates",
    "validationState",
    "states",
  ]),
  classifications: Object.freeze([
    "validationClassifications",
    "validationClassification",
    "classifications",
    "classification",
  ]),
  schemas: Object.freeze([
    "declaredSchemas",
    "validationSchemas",
    "schemas",
    "schema",
  ]),
  contracts: Object.freeze([
    "declaredContracts",
    "validationContracts",
    "contracts",
    "contract",
  ]),
  constraints: Object.freeze([
    "declaredConstraints",
    "validationConstraints",
    "constraints",
  ]),
  preconditions: Object.freeze([
    "declaredPreconditions",
    "validationPreconditions",
    "preconditions",
  ]),
  postconditions: Object.freeze([
    "declaredPostconditions",
    "validationPostconditions",
    "postconditions",
  ]),
  acceptanceCriteria: Object.freeze([
    "acceptanceCriteria",
    "validationAcceptanceCriteria",
  ]),
  completenessCriteria: Object.freeze([
    "completenessCriteria",
    "validationCompletenessCriteria",
  ]),
  consistencyCriteria: Object.freeze([
    "consistencyCriteria",
    "validationConsistencyCriteria",
  ]),
  compatibilityCriteria: Object.freeze([
    "compatibilityCriteria",
    "validationCompatibilityCriteria",
  ]),
  conformityCriteria: Object.freeze([
    "conformityCriteria",
    "validationConformityCriteria",
    "complianceCriteria",
  ]),
  dependencies: Object.freeze([
    "validationDependencies",
    "relevantValidationDependencies",
    "dependencies",
  ]),
  controls: Object.freeze([
    "validationControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "validationGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedValidationExceptions",
    "validationExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  improvementRequirements: Object.freeze([
    "validationImprovementRequirements",
    "improvementRequirements",
    "remediationRequirements",
  ]),
});

const EMPTY_OBJECT = Object.freeze({});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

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

const selectFirstDefinedValue = (source, candidateFields) => {
  for (const field of candidateFields) {
    if (source[field] !== undefined && source[field] !== null) {
      return source[field];
    }
  }

  return undefined;
};

const readValidationSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.validation,
    source.integrationValidation,
    source.integration?.validation,
  ];

  const selectedSection = candidates.find(isPlainObject);

  return selectedSection
    ? normalizeObject(selectedSection)
    : {};
};

const extractCollection = (sources, candidateFields) =>
  sources.flatMap((source) => {
    const directValue = selectFirstDefinedValue(
      source,
      candidateFields,
    );

    const validationValue = selectFirstDefinedValue(
      readValidationSection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(validationValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const validationSection = readValidationSection(source);
    const candidates = [validationSection, source];

    for (const candidate of candidates) {
      for (const field of candidateFields) {
        if (typeof candidate[field] === "boolean") {
          return candidate[field];
        }
      }
    }
  }

  return undefined;
};

const extractDeclaredStatus = (sources) => {
  const statusFields = [
    "validationStatus",
    "status",
    "validationState",
    "state",
    "validationClassification",
    "classification",
  ];

  for (const source of sources) {
    const candidates = [readValidationSection(source), source];

    for (const candidate of candidates) {
      const declaredStatus = selectFirstDefinedValue(
        candidate,
        statusFields,
      );

      if (typeof declaredStatus !== "string") {
        continue;
      }

      const normalizedStatus = declaredStatus
        .trim()
        .toLowerCase()
        .replaceAll("_", "-")
        .replaceAll(" ", "-");

      if (
        [
          "validated",
          "valid",
          "approved",
          "accepted",
          "compliant",
          "conformant",
          "complete",
          "passed",
          "satisfied",
        ].includes(normalizedStatus)
      ) {
        return VALIDATION_STATUS.VALIDATED;
      }

      if (
        [
          "not-validated",
          "invalid",
          "rejected",
          "not-approved",
          "not-accepted",
          "non-compliant",
          "non-conformant",
          "incomplete",
          "failed",
          "not-satisfied",
        ].includes(normalizedStatus)
      ) {
        return VALIDATION_STATUS.NOT_VALIDATED;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "undefined",
          "not-assessed",
          "not-evaluated",
          "pending",
          "unverified",
        ].includes(normalizedStatus)
      ) {
        return VALIDATION_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineValidationStatus = ({
  sources,
  requirements,
  criteria,
  rules,
  schemas,
  contracts,
  acceptanceCriteria,
  completenessCriteria,
  consistencyCriteria,
  compatibilityCriteria,
  conformityCriteria,
  controls,
  gaps,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredValidated = extractDeclaredBoolean(sources, [
    "validated",
    "isValidated",
    "validationPassed",
    "meetsValidationRequirements",
    "validationRequirementsSatisfied",
  ]);

  if (declaredValidated === true) {
    return VALIDATION_STATUS.VALIDATED;
  }

  if (declaredValidated === false) {
    return VALIDATION_STATUS.NOT_VALIDATED;
  }

  if (gaps.length > 0) {
    return VALIDATION_STATUS.NOT_VALIDATED;
  }

  const hasDeclaredValidationDefinition =
    requirements.length > 0 ||
    criteria.length > 0 ||
    rules.length > 0 ||
    schemas.length > 0 ||
    contracts.length > 0 ||
    acceptanceCriteria.length > 0 ||
    completenessCriteria.length > 0 ||
    consistencyCriteria.length > 0 ||
    compatibilityCriteria.length > 0 ||
    conformityCriteria.length > 0;

  if (
    hasDeclaredValidationDefinition &&
    controls.length > 0
  ) {
    return VALIDATION_STATUS.VALIDATED;
  }

  return VALIDATION_STATUS.INDETERMINATE;
};

const normalizeIntegrationEntry = (
  integration,
  sourceName,
  sourceIndex,
) => {
  const normalizedIntegration = normalizeObject(integration);

  const identifier = normalizeIdentifier(
    normalizedIntegration.id ??
      normalizedIntegration.integrationId ??
      normalizedIntegration.key ??
      normalizedIntegration.name,
    `${sourceName}-integration-${sourceIndex + 1}`,
  );

  return {
    identifier,
    sourceName,
    value: normalizedIntegration,
  };
};

const extractIntegrationEntries = (source, sourceName) => {
  if (!isPlainObject(source)) {
    return [];
  }

  const candidates = [
    source.integrations,
    source.integrationRegistry,
    source.integrationDefinitions,
    source.integration,
  ];

  const collection = candidates.find(Array.isArray);

  if (collection) {
    return collection.map((integration, index) =>
      normalizeIntegrationEntry(
        integration,
        sourceName,
        index,
      ),
    );
  }

  if (isPlainObject(source.integration)) {
    return [
      normalizeIntegrationEntry(
        source.integration,
        sourceName,
        0,
      ),
    ];
  }

  return [];
};

const buildIntegrationRegistry = ({
  metadata,
  configuration,
  policy,
}) => {
  const entries = [
    ...extractIntegrationEntries(metadata, "metadata"),
    ...extractIntegrationEntries(
      configuration,
      "configuration",
    ),
    ...extractIntegrationEntries(policy, "policy"),
  ];

  const registry = new Map();

  entries.forEach(({ identifier, sourceName, value }) => {
    const current = registry.get(identifier) ?? {
      identifier,
      metadata: {},
      configuration: {},
      policy: {},
    };

    current[sourceName] = value;
    registry.set(identifier, current);
  });

  return [...registry.values()].sort((left, right) =>
    left.identifier.localeCompare(right.identifier),
  );
};

const evaluateIntegrationValidation = (integration) => {
  const sources = VALIDATION_SOURCE_NAMES.map(
    (sourceName) => integration[sourceName] ?? EMPTY_OBJECT,
  );

  const requirements = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.requirements,
  );

  const levels = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.levels,
  );

  const scopes = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.scopes,
  );

  const criteria = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.criteria,
  );

  const rules = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.rules,
  );

  const states = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.states,
  );

  const classifications = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.classifications,
  );

  const schemas = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.schemas,
  );

  const contracts = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.contracts,
  );

  const constraints = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.constraints,
  );

  const preconditions = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.preconditions,
  );

  const postconditions = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.postconditions,
  );

  const acceptanceCriteria = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.acceptanceCriteria,
  );

  const completenessCriteria = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.completenessCriteria,
  );

  const consistencyCriteria = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.consistencyCriteria,
  );

  const compatibilityCriteria = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.compatibilityCriteria,
  );

  const conformityCriteria = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.conformityCriteria,
  );

  const dependencies = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.dependencies,
  );

  const controls = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.controls,
  );

  const gaps = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.gaps,
  );

  const authorizedExceptions = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.authorizedExceptions,
  );

  const improvementRequirements = extractCollection(
    sources,
    VALIDATION_COLLECTION_FIELDS.improvementRequirements,
  );

  const status = determineValidationStatus({
    sources,
    requirements,
    criteria,
    rules,
    schemas,
    contracts,
    acceptanceCriteria,
    completenessCriteria,
    consistencyCriteria,
    compatibilityCriteria,
    conformityCriteria,
    controls,
    gaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    validationRequirements: requirements,
    validationLevels: levels,
    validationScopes: scopes,
    validationCriteria: criteria,
    validationRules: rules,
    validationStates: states,
    validationClassifications: classifications,
    declaredSchemas: schemas,
    declaredContracts: contracts,
    declaredConstraints: constraints,
    declaredPreconditions: preconditions,
    declaredPostconditions: postconditions,
    acceptanceCriteria,
    completenessCriteria,
    consistencyCriteria,
    compatibilityCriteria,
    conformityCriteria,
    validationDependencies: dependencies,
    validationControls: controls,
    validationGaps: gaps,
    authorizedValidationExceptions: authorizedExceptions,
    validationImprovementRequirements:
      improvementRequirements,
    declaredSources: {
      metadata: integration.metadata,
      configuration: integration.configuration,
      policy: integration.policy,
    },
  };
};

const selectIntegrationsByStatus = (evaluations, status) =>
  evaluations
    .filter((evaluation) => evaluation.status === status)
    .map((evaluation) => evaluation.integrationId);

const aggregateEvaluationCollection = (
  evaluations,
  collectionField,
) =>
  evaluations.flatMap((evaluation) =>
    evaluation[collectionField].map((value) => ({
      integrationId: evaluation.integrationId,
      value,
    })),
  );

const createEnterpriseIntegrationValidationReport = ({
  metadata,
  configuration,
  policy,
}) => {
  const integrations = buildIntegrationRegistry({
    metadata,
    configuration,
    policy,
  });

  const evaluations = integrations.map(
    evaluateIntegrationValidation,
  );

  const validatedIntegrations = selectIntegrationsByStatus(
    evaluations,
    VALIDATION_STATUS.VALIDATED,
  );

  const notValidatedIntegrations = selectIntegrationsByStatus(
    evaluations,
    VALIDATION_STATUS.NOT_VALIDATED,
  );

  const indeterminateValidationIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      VALIDATION_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType: "enterprise-integration-validation-report",
    domain: "integration",
    stage: "validation",
    deterministic: true,
    immutable: true,
    evaluatedIntegrationCount: evaluations.length,
    validatedIntegrationCount: validatedIntegrations.length,
    notValidatedIntegrationCount:
      notValidatedIntegrations.length,
    indeterminateValidationIntegrationCount:
      indeterminateValidationIntegrations.length,
    validatedIntegrations,
    notValidatedIntegrations,
    indeterminateValidationIntegrations,
    validationRequirements: aggregateEvaluationCollection(
      evaluations,
      "validationRequirements",
    ),
    validationLevels: aggregateEvaluationCollection(
      evaluations,
      "validationLevels",
    ),
    validationScopes: aggregateEvaluationCollection(
      evaluations,
      "validationScopes",
    ),
    validationCriteria: aggregateEvaluationCollection(
      evaluations,
      "validationCriteria",
    ),
    validationRules: aggregateEvaluationCollection(
      evaluations,
      "validationRules",
    ),
    validationStates: aggregateEvaluationCollection(
      evaluations,
      "validationStates",
    ),
    validationClassifications: aggregateEvaluationCollection(
      evaluations,
      "validationClassifications",
    ),
    declaredSchemas: aggregateEvaluationCollection(
      evaluations,
      "declaredSchemas",
    ),
    declaredContracts: aggregateEvaluationCollection(
      evaluations,
      "declaredContracts",
    ),
    declaredConstraints: aggregateEvaluationCollection(
      evaluations,
      "declaredConstraints",
    ),
    declaredPreconditions: aggregateEvaluationCollection(
      evaluations,
      "declaredPreconditions",
    ),
    declaredPostconditions: aggregateEvaluationCollection(
      evaluations,
      "declaredPostconditions",
    ),
    acceptanceCriteria: aggregateEvaluationCollection(
      evaluations,
      "acceptanceCriteria",
    ),
    completenessCriteria: aggregateEvaluationCollection(
      evaluations,
      "completenessCriteria",
    ),
    consistencyCriteria: aggregateEvaluationCollection(
      evaluations,
      "consistencyCriteria",
    ),
    compatibilityCriteria: aggregateEvaluationCollection(
      evaluations,
      "compatibilityCriteria",
    ),
    conformityCriteria: aggregateEvaluationCollection(
      evaluations,
      "conformityCriteria",
    ),
    validationDependencies: aggregateEvaluationCollection(
      evaluations,
      "validationDependencies",
    ),
    validationControls: aggregateEvaluationCollection(
      evaluations,
      "validationControls",
    ),
    validationGaps: aggregateEvaluationCollection(
      evaluations,
      "validationGaps",
    ),
    authorizedValidationExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedValidationExceptions",
      ),
    validationImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "validationImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationValidationStage {
  constructor({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = {}) {
    this.metadata = deepFreeze(normalizeObject(metadata));
    this.configuration = deepFreeze(
      normalizeObject(configuration),
    );
    this.policy = deepFreeze(normalizeObject(policy));

    Object.freeze(this);
  }

  execute() {
    return createEnterpriseIntegrationValidationReport({
      metadata: this.metadata,
      configuration: this.configuration,
      policy: this.policy,
    });
  }

  static execute({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = {}) {
    return createEnterpriseIntegrationValidationReport({
      metadata: deepFreeze(normalizeObject(metadata)),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(normalizeObject(policy)),
    });
  }
}