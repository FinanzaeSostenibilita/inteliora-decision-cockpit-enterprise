/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Telemetry Stage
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

const TELEMETRY_STATUS = Object.freeze({
  TELEMETRY_READY: "telemetry-ready",
  NOT_TELEMETRY_READY: "not-telemetry-ready",
  INDETERMINATE: "indeterminate",
});

const TELEMETRY_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const TELEMETRY_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "telemetryRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "telemetryLevels",
    "levels",
  ]),
  scopes: Object.freeze([
    "telemetryScopes",
    "scopes",
  ]),
  sources: Object.freeze([
    "telemetrySources",
    "sources",
  ]),
  types: Object.freeze([
    "telemetryTypes",
    "types",
  ]),
  events: Object.freeze([
    "telemetryEvents",
    "telemetricEvents",
    "events",
  ]),
  metrics: Object.freeze([
    "telemetryMetrics",
    "telemetricMetrics",
    "metrics",
  ]),
  traces: Object.freeze([
    "telemetryTraces",
    "telemetricTraces",
    "traces",
  ]),
  logs: Object.freeze([
    "telemetryLogs",
    "telemetricLogs",
    "logs",
  ]),
  attributes: Object.freeze([
    "telemetryAttributes",
    "telemetricAttributes",
    "attributes",
  ]),
  correlationIdentifiers: Object.freeze([
    "telemetryCorrelationIdentifiers",
    "correlationIdentifiers",
    "correlationIds",
  ]),
  formats: Object.freeze([
    "telemetryFormats",
    "formats",
  ]),
  protocols: Object.freeze([
    "telemetryProtocols",
    "protocols",
  ]),
  destinations: Object.freeze([
    "telemetryDestinations",
    "destinations",
  ]),
  retentionRequirements: Object.freeze([
    "telemetryRetentionRequirements",
    "retentionRequirements",
    "retention",
  ]),
  protectionRequirements: Object.freeze([
    "telemetryProtectionRequirements",
    "protectionRequirements",
    "protection",
  ]),
  controls: Object.freeze([
    "telemetryControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "telemetryGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedTelemetryExceptions",
    "telemetryExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  improvementRequirements: Object.freeze([
    "telemetryImprovementRequirements",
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

const readTelemetrySection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.telemetry,
    source.integrationTelemetry,
    source.integration?.telemetry,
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

    const telemetryValue = selectFirstDefinedValue(
      readTelemetrySection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(telemetryValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const telemetrySection = readTelemetrySection(source);
    const candidates = [telemetrySection, source];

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
    "telemetryStatus",
    "status",
    "classification",
  ];

  for (const source of sources) {
    const candidates = [readTelemetrySection(source), source];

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
          "telemetry-ready",
          "ready",
          "compliant",
          "enabled",
          "sufficient",
          "configured",
        ].includes(normalizedStatus)
      ) {
        return TELEMETRY_STATUS.TELEMETRY_READY;
      }

      if (
        [
          "not-telemetry-ready",
          "telemetry-not-ready",
          "not-ready",
          "non-compliant",
          "not-compliant",
          "disabled",
          "insufficient",
          "not-configured",
          "unconfigured",
        ].includes(normalizedStatus)
      ) {
        return TELEMETRY_STATUS.NOT_TELEMETRY_READY;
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
        return TELEMETRY_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineTelemetryStatus = ({
  sources,
  requirements,
  telemetrySources,
  telemetryTypes,
  events,
  metrics,
  traces,
  logs,
  gaps,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredTelemetryReady = extractDeclaredBoolean(sources, [
    "telemetryReady",
    "isTelemetryReady",
    "telemetryEnabled",
    "meetsTelemetryRequirements",
  ]);

  if (declaredTelemetryReady === true) {
    return TELEMETRY_STATUS.TELEMETRY_READY;
  }

  if (declaredTelemetryReady === false) {
    return TELEMETRY_STATUS.NOT_TELEMETRY_READY;
  }

  if (gaps.length > 0) {
    return TELEMETRY_STATUS.NOT_TELEMETRY_READY;
  }

  const hasDeclaredTelemetryDefinition =
    telemetrySources.length > 0 ||
    telemetryTypes.length > 0 ||
    events.length > 0 ||
    metrics.length > 0 ||
    traces.length > 0 ||
    logs.length > 0;

  if (
    requirements.length > 0 &&
    hasDeclaredTelemetryDefinition
  ) {
    return TELEMETRY_STATUS.TELEMETRY_READY;
  }

  return TELEMETRY_STATUS.INDETERMINATE;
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

const evaluateIntegrationTelemetry = (integration) => {
  const sources = TELEMETRY_SOURCE_NAMES.map(
    (sourceName) => integration[sourceName] ?? EMPTY_OBJECT,
  );

  const requirements = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.requirements,
  );

  const levels = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.levels,
  );

  const scopes = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.scopes,
  );

  const telemetrySources = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.sources,
  );

  const telemetryTypes = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.types,
  );

  const events = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.events,
  );

  const metrics = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.metrics,
  );

  const traces = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.traces,
  );

  const logs = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.logs,
  );

  const attributes = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.attributes,
  );

  const correlationIdentifiers = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.correlationIdentifiers,
  );

  const formats = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.formats,
  );

  const protocols = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.protocols,
  );

  const destinations = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.destinations,
  );

  const retentionRequirements = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.retentionRequirements,
  );

  const protectionRequirements = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.protectionRequirements,
  );

  const controls = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.controls,
  );

  const gaps = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.gaps,
  );

  const authorizedExceptions = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.authorizedExceptions,
  );

  const improvementRequirements = extractCollection(
    sources,
    TELEMETRY_COLLECTION_FIELDS.improvementRequirements,
  );

  const status = determineTelemetryStatus({
    sources,
    requirements,
    telemetrySources,
    telemetryTypes,
    events,
    metrics,
    traces,
    logs,
    gaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    telemetryRequirements: requirements,
    telemetryLevels: levels,
    telemetryScopes: scopes,
    telemetrySources,
    telemetryTypes,
    telemetryEvents: events,
    telemetryMetrics: metrics,
    telemetryTraces: traces,
    telemetryLogs: logs,
    telemetryAttributes: attributes,
    telemetryCorrelationIdentifiers:
      correlationIdentifiers,
    telemetryFormats: formats,
    telemetryProtocols: protocols,
    telemetryDestinations: destinations,
    telemetryRetentionRequirements:
      retentionRequirements,
    telemetryProtectionRequirements:
      protectionRequirements,
    telemetryControls: controls,
    telemetryGaps: gaps,
    authorizedTelemetryExceptions:
      authorizedExceptions,
    telemetryImprovementRequirements:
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

const createEnterpriseIntegrationTelemetryReport = ({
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
    evaluateIntegrationTelemetry,
  );

  const telemetryReadyIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      TELEMETRY_STATUS.TELEMETRY_READY,
    );

  const notTelemetryReadyIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      TELEMETRY_STATUS.NOT_TELEMETRY_READY,
    );

  const indeterminateTelemetryIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      TELEMETRY_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType: "enterprise-integration-telemetry-report",
    domain: "integration",
    stage: "telemetry",
    deterministic: true,
    immutable: true,
    evaluatedIntegrationCount: evaluations.length,
    telemetryReadyIntegrationCount:
      telemetryReadyIntegrations.length,
    notTelemetryReadyIntegrationCount:
      notTelemetryReadyIntegrations.length,
    indeterminateTelemetryIntegrationCount:
      indeterminateTelemetryIntegrations.length,
    telemetryReadyIntegrations,
    notTelemetryReadyIntegrations,
    indeterminateTelemetryIntegrations,
    telemetryRequirements: aggregateEvaluationCollection(
      evaluations,
      "telemetryRequirements",
    ),
    telemetryLevels: aggregateEvaluationCollection(
      evaluations,
      "telemetryLevels",
    ),
    telemetryScopes: aggregateEvaluationCollection(
      evaluations,
      "telemetryScopes",
    ),
    telemetrySources: aggregateEvaluationCollection(
      evaluations,
      "telemetrySources",
    ),
    telemetryTypes: aggregateEvaluationCollection(
      evaluations,
      "telemetryTypes",
    ),
    telemetryEvents: aggregateEvaluationCollection(
      evaluations,
      "telemetryEvents",
    ),
    telemetryMetrics: aggregateEvaluationCollection(
      evaluations,
      "telemetryMetrics",
    ),
    telemetryTraces: aggregateEvaluationCollection(
      evaluations,
      "telemetryTraces",
    ),
    telemetryLogs: aggregateEvaluationCollection(
      evaluations,
      "telemetryLogs",
    ),
    telemetryAttributes: aggregateEvaluationCollection(
      evaluations,
      "telemetryAttributes",
    ),
    telemetryCorrelationIdentifiers:
      aggregateEvaluationCollection(
        evaluations,
        "telemetryCorrelationIdentifiers",
      ),
    telemetryFormats: aggregateEvaluationCollection(
      evaluations,
      "telemetryFormats",
    ),
    telemetryProtocols: aggregateEvaluationCollection(
      evaluations,
      "telemetryProtocols",
    ),
    telemetryDestinations: aggregateEvaluationCollection(
      evaluations,
      "telemetryDestinations",
    ),
    telemetryRetentionRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "telemetryRetentionRequirements",
      ),
    telemetryProtectionRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "telemetryProtectionRequirements",
      ),
    telemetryControls: aggregateEvaluationCollection(
      evaluations,
      "telemetryControls",
    ),
    telemetryGaps: aggregateEvaluationCollection(
      evaluations,
      "telemetryGaps",
    ),
    authorizedTelemetryExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedTelemetryExceptions",
      ),
    telemetryImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "telemetryImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationTelemetryStage {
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
    return createEnterpriseIntegrationTelemetryReport({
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
    return createEnterpriseIntegrationTelemetryReport({
      metadata: deepFreeze(normalizeObject(metadata)),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(normalizeObject(policy)),
    });
  }
}