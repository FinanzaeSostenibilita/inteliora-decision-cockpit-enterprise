/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Readiness Stage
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

const READINESS_STATUS = Object.freeze({
  READY: "ready",
  NOT_READY: "not-ready",
  INDETERMINATE: "indeterminate",
});

const READINESS_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const READINESS_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "readinessRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "readinessLevels",
    "levels",
  ]),
  scopes: Object.freeze([
    "readinessScopes",
    "readinessAreas",
    "scopes",
    "areas",
  ]),
  criteria: Object.freeze([
    "readinessCriteria",
    "criteria",
  ]),
  indicators: Object.freeze([
    "readinessIndicators",
    "indicators",
  ]),
  conditions: Object.freeze([
    "readinessConditions",
    "conditions",
  ]),
  states: Object.freeze([
    "readinessStates",
    "states",
  ]),
  classifications: Object.freeze([
    "readinessClassifications",
    "classifications",
  ]),
  relevantDependencies: Object.freeze([
    "readinessRelevantDependencies",
    "relevantReadinessDependencies",
    "relevantDependencies",
    "dependencies",
  ]),
  prerequisites: Object.freeze([
    "readinessPrerequisites",
    "prerequisites",
  ]),
  requiredCapabilities: Object.freeze([
    "requiredReadinessCapabilities",
    "readinessRequiredCapabilities",
    "requiredCapabilities",
  ]),
  requiredConfigurations: Object.freeze([
    "requiredReadinessConfigurations",
    "readinessRequiredConfigurations",
    "requiredConfigurations",
  ]),
  preliminaryControls: Object.freeze([
    "readinessPreliminaryControls",
    "preliminaryReadinessControls",
    "preliminaryControls",
  ]),
  eligibilityCriteria: Object.freeze([
    "readinessEligibilityCriteria",
    "eligibilityCriteria",
  ]),
  completionCriteria: Object.freeze([
    "readinessCompletionCriteria",
    "completionCriteria",
  ]),
  blockingCriteria: Object.freeze([
    "readinessBlockingCriteria",
    "blockingCriteria",
    "blockCriteria",
  ]),
  evaluationRules: Object.freeze([
    "readinessEvaluationRules",
    "evaluationRules",
  ]),
  controls: Object.freeze([
    "readinessControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "readinessGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedReadinessExceptions",
    "readinessExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  improvementRequirements: Object.freeze([
    "readinessImprovementRequirements",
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

const readReadinessSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.readiness,
    source.integrationReadiness,
    source.integration?.readiness,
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

    const readinessValue = selectFirstDefinedValue(
      readReadinessSection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(readinessValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const readinessSection = readReadinessSection(source);
    const candidates = [readinessSection, source];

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

const normalizeDeclaredStatus = (value) => {
  if (typeof value !== "string") {
    return undefined;
  }

  return value
    .trim()
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");
};

const extractDeclaredStatus = (sources) => {
  const statusFields = [
    "readinessStatus",
    "status",
    "readinessState",
    "state",
    "classification",
  ];

  for (const source of sources) {
    const candidates = [readReadinessSection(source), source];

    for (const candidate of candidates) {
      const declaredStatus = normalizeDeclaredStatus(
        selectFirstDefinedValue(candidate, statusFields),
      );

      if (declaredStatus === undefined) {
        continue;
      }

      if (
        [
          "ready",
          "integration-ready",
          "eligible",
          "admissible",
          "complete",
          "completed",
          "approved",
          "sufficient",
          "enabled",
          "available",
        ].includes(declaredStatus)
      ) {
        return READINESS_STATUS.READY;
      }

      if (
        [
          "not-ready",
          "unready",
          "non-ready",
          "ineligible",
          "not-eligible",
          "not-admissible",
          "incomplete",
          "blocked",
          "blocking",
          "rejected",
          "insufficient",
          "disabled",
          "unavailable",
        ].includes(declaredStatus)
      ) {
        return READINESS_STATUS.NOT_READY;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "undefined",
          "not-assessed",
          "not-evaluated",
          "pending",
          "undetermined",
        ].includes(declaredStatus)
      ) {
        return READINESS_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineReadinessStatus = ({
  sources,
  requirements,
  criteria,
  indicators,
  conditions,
  prerequisites,
  requiredCapabilities,
  requiredConfigurations,
  preliminaryControls,
  eligibilityCriteria,
  completionCriteria,
  blockingCriteria,
  controls,
  gaps,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredReady = extractDeclaredBoolean(sources, [
    "ready",
    "isReady",
    "readinessSatisfied",
    "meetsReadinessRequirements",
    "readinessRequirementsSatisfied",
    "readinessApproved",
  ]);

  if (declaredReady === true) {
    return READINESS_STATUS.READY;
  }

  if (declaredReady === false) {
    return READINESS_STATUS.NOT_READY;
  }

  const declaredBlocked = extractDeclaredBoolean(sources, [
    "blocked",
    "isBlocked",
    "readinessBlocked",
    "hasBlockingConditions",
  ]);

  if (declaredBlocked === true) {
    return READINESS_STATUS.NOT_READY;
  }

  if (gaps.length > 0 || blockingCriteria.length > 0) {
    return READINESS_STATUS.NOT_READY;
  }

  const hasDeclaredReadinessBasis =
    requirements.length > 0 ||
    criteria.length > 0 ||
    indicators.length > 0 ||
    conditions.length > 0 ||
    prerequisites.length > 0 ||
    requiredCapabilities.length > 0 ||
    requiredConfigurations.length > 0 ||
    preliminaryControls.length > 0 ||
    eligibilityCriteria.length > 0 ||
    completionCriteria.length > 0 ||
    controls.length > 0;

  if (hasDeclaredReadinessBasis) {
    return READINESS_STATUS.READY;
  }

  return READINESS_STATUS.INDETERMINATE;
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

const evaluateIntegrationReadiness = (integration) => {
  const sources = READINESS_SOURCE_NAMES.map(
    (sourceName) => integration[sourceName] ?? EMPTY_OBJECT,
  );

  const requirements = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.requirements,
  );

  const levels = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.levels,
  );

  const scopes = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.scopes,
  );

  const criteria = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.criteria,
  );

  const indicators = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.indicators,
  );

  const conditions = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.conditions,
  );

  const states = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.states,
  );

  const classifications = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.classifications,
  );

  const relevantDependencies = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.relevantDependencies,
  );

  const prerequisites = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.prerequisites,
  );

  const requiredCapabilities = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.requiredCapabilities,
  );

  const requiredConfigurations = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.requiredConfigurations,
  );

  const preliminaryControls = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.preliminaryControls,
  );

  const eligibilityCriteria = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.eligibilityCriteria,
  );

  const completionCriteria = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.completionCriteria,
  );

  const blockingCriteria = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.blockingCriteria,
  );

  const evaluationRules = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.evaluationRules,
  );

  const controls = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.controls,
  );

  const gaps = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.gaps,
  );

  const authorizedExceptions = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.authorizedExceptions,
  );

  const improvementRequirements = extractCollection(
    sources,
    READINESS_COLLECTION_FIELDS.improvementRequirements,
  );

  const status = determineReadinessStatus({
    sources,
    requirements,
    criteria,
    indicators,
    conditions,
    prerequisites,
    requiredCapabilities,
    requiredConfigurations,
    preliminaryControls,
    eligibilityCriteria,
    completionCriteria,
    blockingCriteria,
    controls,
    gaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    readinessRequirements: requirements,
    readinessLevels: levels,
    readinessScopes: scopes,
    readinessCriteria: criteria,
    readinessIndicators: indicators,
    readinessConditions: conditions,
    readinessStates: states,
    readinessClassifications: classifications,
    readinessRelevantDependencies: relevantDependencies,
    readinessPrerequisites: prerequisites,
    requiredReadinessCapabilities: requiredCapabilities,
    requiredReadinessConfigurations:
      requiredConfigurations,
    readinessPreliminaryControls: preliminaryControls,
    readinessEligibilityCriteria: eligibilityCriteria,
    readinessCompletionCriteria: completionCriteria,
    readinessBlockingCriteria: blockingCriteria,
    readinessEvaluationRules: evaluationRules,
    readinessControls: controls,
    readinessGaps: gaps,
    authorizedReadinessExceptions: authorizedExceptions,
    readinessImprovementRequirements:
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

const createEnterpriseIntegrationReadinessReport = ({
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
    evaluateIntegrationReadiness,
  );

  const readyIntegrations = selectIntegrationsByStatus(
    evaluations,
    READINESS_STATUS.READY,
  );

  const notReadyIntegrations = selectIntegrationsByStatus(
    evaluations,
    READINESS_STATUS.NOT_READY,
  );

  const indeterminateReadinessIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      READINESS_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType: "enterprise-integration-readiness-report",
    domain: "integration",
    stage: "readiness",
    deterministic: true,
    immutable: true,
    evaluatedIntegrationCount: evaluations.length,
    readyIntegrationCount: readyIntegrations.length,
    notReadyIntegrationCount: notReadyIntegrations.length,
    indeterminateReadinessIntegrationCount:
      indeterminateReadinessIntegrations.length,
    readyIntegrations,
    notReadyIntegrations,
    indeterminateReadinessIntegrations,
    readinessRequirements: aggregateEvaluationCollection(
      evaluations,
      "readinessRequirements",
    ),
    readinessLevels: aggregateEvaluationCollection(
      evaluations,
      "readinessLevels",
    ),
    readinessScopes: aggregateEvaluationCollection(
      evaluations,
      "readinessScopes",
    ),
    readinessCriteria: aggregateEvaluationCollection(
      evaluations,
      "readinessCriteria",
    ),
    readinessIndicators: aggregateEvaluationCollection(
      evaluations,
      "readinessIndicators",
    ),
    readinessConditions: aggregateEvaluationCollection(
      evaluations,
      "readinessConditions",
    ),
    readinessStates: aggregateEvaluationCollection(
      evaluations,
      "readinessStates",
    ),
    readinessClassifications: aggregateEvaluationCollection(
      evaluations,
      "readinessClassifications",
    ),
    readinessRelevantDependencies:
      aggregateEvaluationCollection(
        evaluations,
        "readinessRelevantDependencies",
      ),
    readinessPrerequisites: aggregateEvaluationCollection(
      evaluations,
      "readinessPrerequisites",
    ),
    requiredReadinessCapabilities:
      aggregateEvaluationCollection(
        evaluations,
        "requiredReadinessCapabilities",
      ),
    requiredReadinessConfigurations:
      aggregateEvaluationCollection(
        evaluations,
        "requiredReadinessConfigurations",
      ),
    readinessPreliminaryControls:
      aggregateEvaluationCollection(
        evaluations,
        "readinessPreliminaryControls",
      ),
    readinessEligibilityCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "readinessEligibilityCriteria",
      ),
    readinessCompletionCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "readinessCompletionCriteria",
      ),
    readinessBlockingCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "readinessBlockingCriteria",
      ),
    readinessEvaluationRules:
      aggregateEvaluationCollection(
        evaluations,
        "readinessEvaluationRules",
      ),
    readinessControls: aggregateEvaluationCollection(
      evaluations,
      "readinessControls",
    ),
    readinessGaps: aggregateEvaluationCollection(
      evaluations,
      "readinessGaps",
    ),
    authorizedReadinessExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedReadinessExceptions",
      ),
    readinessImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "readinessImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationReadinessStage {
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
    return createEnterpriseIntegrationReadinessReport({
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
    return createEnterpriseIntegrationReadinessReport({
      metadata: deepFreeze(normalizeObject(metadata)),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(normalizeObject(policy)),
    });
  }
}