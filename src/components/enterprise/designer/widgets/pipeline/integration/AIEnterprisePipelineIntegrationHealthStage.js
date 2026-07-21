/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Health Stage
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

const HEALTH_STATUS = Object.freeze({
  HEALTHY: "healthy",
  UNHEALTHY: "unhealthy",
  INDETERMINATE: "indeterminate",
});

const HEALTH_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const HEALTH_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "healthRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "healthLevels",
    "levels",
  ]),
  scopes: Object.freeze([
    "healthScopes",
    "healthScope",
    "scopes",
    "scope",
  ]),
  criteria: Object.freeze([
    "healthCriteria",
    "criteria",
  ]),
  indicators: Object.freeze([
    "healthIndicators",
    "indicators",
  ]),
  signals: Object.freeze([
    "healthSignals",
    "signals",
  ]),
  conditions: Object.freeze([
    "healthConditions",
    "conditions",
  ]),
  states: Object.freeze([
    "healthStates",
    "states",
  ]),
  classifications: Object.freeze([
    "healthClassifications",
    "classifications",
  ]),
  dependencies: Object.freeze([
    "healthDependencies",
    "relevantHealthDependencies",
    "dependencies",
  ]),
  checks: Object.freeze([
    "healthChecks",
    "declaredHealthChecks",
    "checks",
  ]),
  thresholds: Object.freeze([
    "healthThresholds",
    "thresholds",
  ]),
  evaluationRules: Object.freeze([
    "healthEvaluationRules",
    "evaluationRules",
  ]),
  degradationRules: Object.freeze([
    "healthDegradationRules",
    "degradationRules",
  ]),
  recoveryRules: Object.freeze([
    "healthRecoveryRules",
    "recoveryRules",
    "restorationRules",
  ]),
  controls: Object.freeze([
    "healthControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "healthGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedHealthExceptions",
    "healthExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  improvementRequirements: Object.freeze([
    "healthImprovementRequirements",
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

const readHealthSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.health,
    source.integrationHealth,
    source.integration?.health,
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

    const healthValue = selectFirstDefinedValue(
      readHealthSection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(healthValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const healthSection = readHealthSection(source);
    const candidates = [healthSection, source];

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
    "healthStatus",
    "status",
    "classification",
    "state",
  ];

  for (const source of sources) {
    const candidates = [readHealthSection(source), source];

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
          "healthy",
          "available",
          "operational",
          "compliant",
          "enabled",
          "sufficient",
          "ready",
          "normal",
          "nominal",
          "passed",
          "passing",
          "up",
        ].includes(normalizedStatus)
      ) {
        return HEALTH_STATUS.HEALTHY;
      }

      if (
        [
          "unhealthy",
          "not-healthy",
          "degraded",
          "unavailable",
          "non-operational",
          "not-operational",
          "not-compliant",
          "disabled",
          "insufficient",
          "failed",
          "failing",
          "critical",
          "down",
        ].includes(normalizedStatus)
      ) {
        return HEALTH_STATUS.UNHEALTHY;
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
        ].includes(normalizedStatus)
      ) {
        return HEALTH_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineHealthStatus = ({
  sources,
  requirements,
  criteria,
  indicators,
  checks,
  gaps,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredHealthy = extractDeclaredBoolean(sources, [
    "healthy",
    "isHealthy",
    "healthEnabled",
    "meetsHealthRequirements",
    "healthRequirementsMet",
  ]);

  if (declaredHealthy === true) {
    return HEALTH_STATUS.HEALTHY;
  }

  if (declaredHealthy === false) {
    return HEALTH_STATUS.UNHEALTHY;
  }

  if (gaps.length > 0) {
    return HEALTH_STATUS.UNHEALTHY;
  }

  const hasDeclaredAssessmentBasis =
    criteria.length > 0 ||
    indicators.length > 0 ||
    checks.length > 0;

  if (
    requirements.length > 0 &&
    hasDeclaredAssessmentBasis
  ) {
    return HEALTH_STATUS.HEALTHY;
  }

  return HEALTH_STATUS.INDETERMINATE;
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

const evaluateIntegrationHealth = (integration) => {
  const sources = HEALTH_SOURCE_NAMES.map(
    (sourceName) => integration[sourceName] ?? EMPTY_OBJECT,
  );

  const requirements = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.requirements,
  );

  const levels = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.levels,
  );

  const scopes = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.scopes,
  );

  const criteria = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.criteria,
  );

  const indicators = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.indicators,
  );

  const signals = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.signals,
  );

  const conditions = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.conditions,
  );

  const states = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.states,
  );

  const classifications = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.classifications,
  );

  const dependencies = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.dependencies,
  );

  const checks = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.checks,
  );

  const thresholds = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.thresholds,
  );

  const evaluationRules = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.evaluationRules,
  );

  const degradationRules = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.degradationRules,
  );

  const recoveryRules = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.recoveryRules,
  );

  const controls = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.controls,
  );

  const gaps = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.gaps,
  );

  const authorizedExceptions = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.authorizedExceptions,
  );

  const improvementRequirements = extractCollection(
    sources,
    HEALTH_COLLECTION_FIELDS.improvementRequirements,
  );

  const status = determineHealthStatus({
    sources,
    requirements,
    criteria,
    indicators,
    checks,
    gaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    healthRequirements: requirements,
    healthLevels: levels,
    healthScopes: scopes,
    healthCriteria: criteria,
    healthIndicators: indicators,
    healthSignals: signals,
    healthConditions: conditions,
    healthStates: states,
    healthClassifications: classifications,
    healthDependencies: dependencies,
    healthChecks: checks,
    healthThresholds: thresholds,
    healthEvaluationRules: evaluationRules,
    healthDegradationRules: degradationRules,
    healthRecoveryRules: recoveryRules,
    healthControls: controls,
    healthGaps: gaps,
    authorizedHealthExceptions: authorizedExceptions,
    healthImprovementRequirements: improvementRequirements,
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

const createEnterpriseIntegrationHealthReport = ({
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
    evaluateIntegrationHealth,
  );

  const healthyIntegrations = selectIntegrationsByStatus(
    evaluations,
    HEALTH_STATUS.HEALTHY,
  );

  const unhealthyIntegrations = selectIntegrationsByStatus(
    evaluations,
    HEALTH_STATUS.UNHEALTHY,
  );

  const indeterminateHealthIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      HEALTH_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType: "enterprise-integration-health-report",
    domain: "integration",
    stage: "health",
    deterministic: true,
    immutable: true,
    evaluatedIntegrationCount: evaluations.length,
    healthyIntegrationCount: healthyIntegrations.length,
    unhealthyIntegrationCount: unhealthyIntegrations.length,
    indeterminateHealthIntegrationCount:
      indeterminateHealthIntegrations.length,
    healthyIntegrations,
    unhealthyIntegrations,
    indeterminateHealthIntegrations,
    healthRequirements: aggregateEvaluationCollection(
      evaluations,
      "healthRequirements",
    ),
    healthLevels: aggregateEvaluationCollection(
      evaluations,
      "healthLevels",
    ),
    healthScopes: aggregateEvaluationCollection(
      evaluations,
      "healthScopes",
    ),
    healthCriteria: aggregateEvaluationCollection(
      evaluations,
      "healthCriteria",
    ),
    healthIndicators: aggregateEvaluationCollection(
      evaluations,
      "healthIndicators",
    ),
    healthSignals: aggregateEvaluationCollection(
      evaluations,
      "healthSignals",
    ),
    healthConditions: aggregateEvaluationCollection(
      evaluations,
      "healthConditions",
    ),
    healthStates: aggregateEvaluationCollection(
      evaluations,
      "healthStates",
    ),
    healthClassifications: aggregateEvaluationCollection(
      evaluations,
      "healthClassifications",
    ),
    healthDependencies: aggregateEvaluationCollection(
      evaluations,
      "healthDependencies",
    ),
    healthChecks: aggregateEvaluationCollection(
      evaluations,
      "healthChecks",
    ),
    healthThresholds: aggregateEvaluationCollection(
      evaluations,
      "healthThresholds",
    ),
    healthEvaluationRules: aggregateEvaluationCollection(
      evaluations,
      "healthEvaluationRules",
    ),
    healthDegradationRules: aggregateEvaluationCollection(
      evaluations,
      "healthDegradationRules",
    ),
    healthRecoveryRules: aggregateEvaluationCollection(
      evaluations,
      "healthRecoveryRules",
    ),
    healthControls: aggregateEvaluationCollection(
      evaluations,
      "healthControls",
    ),
    healthGaps: aggregateEvaluationCollection(
      evaluations,
      "healthGaps",
    ),
    authorizedHealthExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedHealthExceptions",
      ),
    healthImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "healthImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationHealthStage {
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
    return createEnterpriseIntegrationHealthReport({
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
    return createEnterpriseIntegrationHealthReport({
      metadata: deepFreeze(normalizeObject(metadata)),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(normalizeObject(policy)),
    });
  }
}