/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Observability Stage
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

const OBSERVABILITY_STATUS = Object.freeze({
  OBSERVABLE: "observable",
  NOT_OBSERVABLE: "not-observable",
  INDETERMINATE: "indeterminate",
});

const OBSERVABILITY_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const OBSERVABILITY_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "observabilityRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "observabilityLevels",
    "levels",
  ]),
  loggingCapabilities: Object.freeze([
    "loggingCapabilities",
    "logging",
  ]),
  tracingCapabilities: Object.freeze([
    "tracingCapabilities",
    "tracing",
  ]),
  metricsCollectionCapabilities: Object.freeze([
    "metricsCollectionCapabilities",
    "metricsCapabilities",
    "metricsCollection",
    "metrics",
  ]),
  correlations: Object.freeze([
    "correlations",
    "correlation",
  ]),
  correlationIdentifiers: Object.freeze([
    "correlationIdentifiers",
    "correlationIds",
  ]),
  flowVisibility: Object.freeze([
    "flowVisibility",
    "flowsVisibility",
  ]),
  errorVisibility: Object.freeze([
    "errorVisibility",
    "errorsVisibility",
  ]),
  dependencyVisibility: Object.freeze([
    "dependencyVisibility",
    "dependenciesVisibility",
  ]),
  telemetry: Object.freeze([
    "telemetry",
    "declaredTelemetry",
  ]),
  observableEvents: Object.freeze([
    "observableEvents",
    "observabilityEvents",
    "events",
  ]),
  controls: Object.freeze([
    "observabilityControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "observabilityGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedObservabilityExceptions",
    "observabilityExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  improvementRequirements: Object.freeze([
    "observabilityImprovementRequirements",
    "improvementRequirements",
    "remediationRequirements",
  ]),
});

const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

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

const readObservabilitySection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.observability,
    source.integrationObservability,
    source.integration?.observability,
  ];

  const selectedSection = candidates.find(isPlainObject);

  return selectedSection
    ? normalizeObject(selectedSection)
    : {};
};

const extractCollection = (sources, candidateFields) =>
  sources.flatMap((source) => {
    const directValue = selectFirstDefinedValue(source, candidateFields);
    const observabilityValue = selectFirstDefinedValue(
      readObservabilitySection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(observabilityValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const observabilitySection = readObservabilitySection(source);
    const candidates = [observabilitySection, source];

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
    "observabilityStatus",
    "status",
    "classification",
  ];

  for (const source of sources) {
    const candidates = [readObservabilitySection(source), source];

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
          "observable",
          "observed",
          "compliant",
          "enabled",
          "sufficient",
        ].includes(normalizedStatus)
      ) {
        return OBSERVABILITY_STATUS.OBSERVABLE;
      }

      if (
        [
          "not-observable",
          "unobservable",
          "non-observable",
          "not-compliant",
          "disabled",
          "insufficient",
        ].includes(normalizedStatus)
      ) {
        return OBSERVABILITY_STATUS.NOT_OBSERVABLE;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "undefined",
          "not-assessed",
          "not-evaluated",
        ].includes(normalizedStatus)
      ) {
        return OBSERVABILITY_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineObservabilityStatus = ({
  sources,
  requirements,
  loggingCapabilities,
  tracingCapabilities,
  metricsCollectionCapabilities,
  gaps,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredObservable = extractDeclaredBoolean(sources, [
    "observable",
    "isObservable",
    "observabilityEnabled",
    "meetsObservabilityRequirements",
  ]);

  if (declaredObservable === true) {
    return OBSERVABILITY_STATUS.OBSERVABLE;
  }

  if (declaredObservable === false) {
    return OBSERVABILITY_STATUS.NOT_OBSERVABLE;
  }

  if (gaps.length > 0) {
    return OBSERVABILITY_STATUS.NOT_OBSERVABLE;
  }

  const hasDeclaredCapabilities =
    loggingCapabilities.length > 0 ||
    tracingCapabilities.length > 0 ||
    metricsCollectionCapabilities.length > 0;

  if (requirements.length > 0 && hasDeclaredCapabilities) {
    return OBSERVABILITY_STATUS.OBSERVABLE;
  }

  return OBSERVABILITY_STATUS.INDETERMINATE;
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
    ...extractIntegrationEntries(configuration, "configuration"),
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

const evaluateIntegrationObservability = (integration) => {
  const sources = OBSERVABILITY_SOURCE_NAMES.map(
    (sourceName) => integration[sourceName] ?? EMPTY_OBJECT,
  );

  const requirements = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.requirements,
  );

  const levels = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.levels,
  );

  const loggingCapabilities = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.loggingCapabilities,
  );

  const tracingCapabilities = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.tracingCapabilities,
  );

  const metricsCollectionCapabilities = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.metricsCollectionCapabilities,
  );

  const correlations = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.correlations,
  );

  const correlationIdentifiers = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.correlationIdentifiers,
  );

  const flowVisibility = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.flowVisibility,
  );

  const errorVisibility = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.errorVisibility,
  );

  const dependencyVisibility = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.dependencyVisibility,
  );

  const telemetry = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.telemetry,
  );

  const observableEvents = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.observableEvents,
  );

  const controls = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.controls,
  );

  const gaps = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.gaps,
  );

  const authorizedExceptions = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.authorizedExceptions,
  );

  const improvementRequirements = extractCollection(
    sources,
    OBSERVABILITY_COLLECTION_FIELDS.improvementRequirements,
  );

  const status = determineObservabilityStatus({
    sources,
    requirements,
    loggingCapabilities,
    tracingCapabilities,
    metricsCollectionCapabilities,
    gaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    observabilityRequirements: requirements,
    observabilityLevels: levels,
    loggingCapabilities,
    tracingCapabilities,
    metricsCollectionCapabilities,
    correlations,
    correlationIdentifiers,
    flowVisibility,
    errorVisibility,
    dependencyVisibility,
    telemetry,
    observableEvents,
    observabilityControls: controls,
    observabilityGaps: gaps,
    authorizedObservabilityExceptions: authorizedExceptions,
    observabilityImprovementRequirements: improvementRequirements,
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

const createEnterpriseIntegrationObservabilityReport = ({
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
    evaluateIntegrationObservability,
  );

  const observableIntegrations = selectIntegrationsByStatus(
    evaluations,
    OBSERVABILITY_STATUS.OBSERVABLE,
  );

  const notObservableIntegrations = selectIntegrationsByStatus(
    evaluations,
    OBSERVABILITY_STATUS.NOT_OBSERVABLE,
  );

  const indeterminateObservabilityIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      OBSERVABILITY_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType: "enterprise-integration-observability-report",
    domain: "integration",
    stage: "observability",
    deterministic: true,
    immutable: true,
    evaluatedIntegrationCount: evaluations.length,
    observableIntegrationCount: observableIntegrations.length,
    notObservableIntegrationCount:
      notObservableIntegrations.length,
    indeterminateObservabilityIntegrationCount:
      indeterminateObservabilityIntegrations.length,
    observableIntegrations,
    notObservableIntegrations,
    indeterminateObservabilityIntegrations,
    observabilityRequirements: aggregateEvaluationCollection(
      evaluations,
      "observabilityRequirements",
    ),
    observabilityLevels: aggregateEvaluationCollection(
      evaluations,
      "observabilityLevels",
    ),
    loggingCapabilities: aggregateEvaluationCollection(
      evaluations,
      "loggingCapabilities",
    ),
    tracingCapabilities: aggregateEvaluationCollection(
      evaluations,
      "tracingCapabilities",
    ),
    metricsCollectionCapabilities: aggregateEvaluationCollection(
      evaluations,
      "metricsCollectionCapabilities",
    ),
    correlations: aggregateEvaluationCollection(
      evaluations,
      "correlations",
    ),
    correlationIdentifiers: aggregateEvaluationCollection(
      evaluations,
      "correlationIdentifiers",
    ),
    flowVisibility: aggregateEvaluationCollection(
      evaluations,
      "flowVisibility",
    ),
    errorVisibility: aggregateEvaluationCollection(
      evaluations,
      "errorVisibility",
    ),
    dependencyVisibility: aggregateEvaluationCollection(
      evaluations,
      "dependencyVisibility",
    ),
    telemetry: aggregateEvaluationCollection(
      evaluations,
      "telemetry",
    ),
    observableEvents: aggregateEvaluationCollection(
      evaluations,
      "observableEvents",
    ),
    observabilityControls: aggregateEvaluationCollection(
      evaluations,
      "observabilityControls",
    ),
    observabilityGaps: aggregateEvaluationCollection(
      evaluations,
      "observabilityGaps",
    ),
    authorizedObservabilityExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedObservabilityExceptions",
      ),
    observabilityImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "observabilityImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationObservabilityStage {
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
    return createEnterpriseIntegrationObservabilityReport({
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
    return createEnterpriseIntegrationObservabilityReport({
      metadata: deepFreeze(normalizeObject(metadata)),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(normalizeObject(policy)),
    });
  }
}