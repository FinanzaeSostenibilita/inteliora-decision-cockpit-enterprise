/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Monitoring Stage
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

const MONITORING_STATUS = Object.freeze({
  MONITORABLE: "monitorable",
  NOT_MONITORABLE: "not-monitorable",
  INDETERMINATE: "indeterminate",
});

const MONITORING_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const MONITORING_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "monitoringRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "monitoringLevels",
    "levels",
  ]),
  scopes: Object.freeze([
    "monitoringScopes",
    "monitoringScope",
    "scopes",
    "scope",
  ]),
  monitoredComponents: Object.freeze([
    "monitoredComponents",
    "monitoringComponents",
    "components",
  ]),
  monitoredFlows: Object.freeze([
    "monitoredFlows",
    "monitoringFlows",
    "flows",
  ]),
  monitoredDependencies: Object.freeze([
    "monitoredDependencies",
    "monitoringDependencies",
    "dependencies",
  ]),
  monitoredConditions: Object.freeze([
    "monitoredConditions",
    "monitoringConditions",
    "conditions",
  ]),
  monitoredIndicators: Object.freeze([
    "monitoredIndicators",
    "monitoringIndicators",
    "indicators",
  ]),
  thresholds: Object.freeze([
    "monitoringThresholds",
    "thresholds",
  ]),
  alertingRules: Object.freeze([
    "alertingRules",
    "monitoringAlertingRules",
    "alertRules",
    "alerts",
  ]),
  escalations: Object.freeze([
    "monitoringEscalations",
    "escalations",
    "escalationRules",
  ]),
  controls: Object.freeze([
    "monitoringControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "monitoringGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedMonitoringExceptions",
    "monitoringExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  improvementRequirements: Object.freeze([
    "monitoringImprovementRequirements",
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

const readMonitoringSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.monitoring,
    source.integrationMonitoring,
    source.integration?.monitoring,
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

    const monitoringValue = selectFirstDefinedValue(
      readMonitoringSection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(monitoringValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const monitoringSection = readMonitoringSection(source);
    const candidates = [monitoringSection, source];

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
    "monitoringStatus",
    "status",
    "classification",
  ];

  for (const source of sources) {
    const candidates = [readMonitoringSection(source), source];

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
          "monitorable",
          "monitored",
          "monitoring-enabled",
          "enabled",
          "compliant",
          "sufficient",
        ].includes(normalizedStatus)
      ) {
        return MONITORING_STATUS.MONITORABLE;
      }

      if (
        [
          "not-monitorable",
          "unmonitorable",
          "non-monitorable",
          "not-monitored",
          "monitoring-disabled",
          "disabled",
          "not-compliant",
          "insufficient",
        ].includes(normalizedStatus)
      ) {
        return MONITORING_STATUS.NOT_MONITORABLE;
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
        return MONITORING_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineMonitoringStatus = ({
  sources,
  requirements,
  scopes,
  monitoredComponents,
  monitoredFlows,
  monitoredDependencies,
  monitoredConditions,
  monitoredIndicators,
  thresholds,
  alertingRules,
  escalations,
  controls,
  gaps,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredMonitorable = extractDeclaredBoolean(sources, [
    "monitorable",
    "isMonitorable",
    "monitoringEnabled",
    "isMonitoringEnabled",
    "meetsMonitoringRequirements",
  ]);

  if (declaredMonitorable === true) {
    return MONITORING_STATUS.MONITORABLE;
  }

  if (declaredMonitorable === false) {
    return MONITORING_STATUS.NOT_MONITORABLE;
  }

  if (gaps.length > 0) {
    return MONITORING_STATUS.NOT_MONITORABLE;
  }

  const hasDeclaredMonitoringDefinition =
    scopes.length > 0 ||
    monitoredComponents.length > 0 ||
    monitoredFlows.length > 0 ||
    monitoredDependencies.length > 0 ||
    monitoredConditions.length > 0 ||
    monitoredIndicators.length > 0 ||
    thresholds.length > 0 ||
    alertingRules.length > 0 ||
    escalations.length > 0 ||
    controls.length > 0;

  if (
    requirements.length > 0 &&
    hasDeclaredMonitoringDefinition
  ) {
    return MONITORING_STATUS.MONITORABLE;
  }

  return MONITORING_STATUS.INDETERMINATE;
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

const evaluateIntegrationMonitoring = (integration) => {
  const sources = MONITORING_SOURCE_NAMES.map(
    (sourceName) => integration[sourceName] ?? EMPTY_OBJECT,
  );

  const requirements = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.requirements,
  );

  const levels = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.levels,
  );

  const scopes = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.scopes,
  );

  const monitoredComponents = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.monitoredComponents,
  );

  const monitoredFlows = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.monitoredFlows,
  );

  const monitoredDependencies = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.monitoredDependencies,
  );

  const monitoredConditions = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.monitoredConditions,
  );

  const monitoredIndicators = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.monitoredIndicators,
  );

  const thresholds = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.thresholds,
  );

  const alertingRules = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.alertingRules,
  );

  const escalations = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.escalations,
  );

  const controls = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.controls,
  );

  const gaps = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.gaps,
  );

  const authorizedExceptions = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.authorizedExceptions,
  );

  const improvementRequirements = extractCollection(
    sources,
    MONITORING_COLLECTION_FIELDS.improvementRequirements,
  );

  const status = determineMonitoringStatus({
    sources,
    requirements,
    scopes,
    monitoredComponents,
    monitoredFlows,
    monitoredDependencies,
    monitoredConditions,
    monitoredIndicators,
    thresholds,
    alertingRules,
    escalations,
    controls,
    gaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    monitoringRequirements: requirements,
    monitoringLevels: levels,
    monitoringScopes: scopes,
    monitoredComponents,
    monitoredFlows,
    monitoredDependencies,
    monitoredConditions,
    monitoredIndicators,
    monitoringThresholds: thresholds,
    alertingRules,
    monitoringEscalations: escalations,
    monitoringControls: controls,
    monitoringGaps: gaps,
    authorizedMonitoringExceptions: authorizedExceptions,
    monitoringImprovementRequirements:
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

const createEnterpriseIntegrationMonitoringReport = ({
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
    evaluateIntegrationMonitoring,
  );

  const monitorableIntegrations = selectIntegrationsByStatus(
    evaluations,
    MONITORING_STATUS.MONITORABLE,
  );

  const notMonitorableIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      MONITORING_STATUS.NOT_MONITORABLE,
    );

  const indeterminateMonitoringIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      MONITORING_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType: "enterprise-integration-monitoring-report",
    domain: "integration",
    stage: "monitoring",
    deterministic: true,
    immutable: true,
    evaluatedIntegrationCount: evaluations.length,
    monitorableIntegrationCount:
      monitorableIntegrations.length,
    notMonitorableIntegrationCount:
      notMonitorableIntegrations.length,
    indeterminateMonitoringIntegrationCount:
      indeterminateMonitoringIntegrations.length,
    monitorableIntegrations,
    notMonitorableIntegrations,
    indeterminateMonitoringIntegrations,
    monitoringRequirements: aggregateEvaluationCollection(
      evaluations,
      "monitoringRequirements",
    ),
    monitoringLevels: aggregateEvaluationCollection(
      evaluations,
      "monitoringLevels",
    ),
    monitoringScopes: aggregateEvaluationCollection(
      evaluations,
      "monitoringScopes",
    ),
    monitoredComponents: aggregateEvaluationCollection(
      evaluations,
      "monitoredComponents",
    ),
    monitoredFlows: aggregateEvaluationCollection(
      evaluations,
      "monitoredFlows",
    ),
    monitoredDependencies: aggregateEvaluationCollection(
      evaluations,
      "monitoredDependencies",
    ),
    monitoredConditions: aggregateEvaluationCollection(
      evaluations,
      "monitoredConditions",
    ),
    monitoredIndicators: aggregateEvaluationCollection(
      evaluations,
      "monitoredIndicators",
    ),
    monitoringThresholds: aggregateEvaluationCollection(
      evaluations,
      "monitoringThresholds",
    ),
    alertingRules: aggregateEvaluationCollection(
      evaluations,
      "alertingRules",
    ),
    monitoringEscalations: aggregateEvaluationCollection(
      evaluations,
      "monitoringEscalations",
    ),
    monitoringControls: aggregateEvaluationCollection(
      evaluations,
      "monitoringControls",
    ),
    monitoringGaps: aggregateEvaluationCollection(
      evaluations,
      "monitoringGaps",
    ),
    authorizedMonitoringExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedMonitoringExceptions",
      ),
    monitoringImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "monitoringImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationMonitoringStage {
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
    return createEnterpriseIntegrationMonitoringReport({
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
    return createEnterpriseIntegrationMonitoringReport({
      metadata: deepFreeze(normalizeObject(metadata)),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(normalizeObject(policy)),
    });
  }
}