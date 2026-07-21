/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Resilience Stage
 *
 * Responsabilità:
 * - valutare esclusivamente dichiarazioni di resilienza delle integrazioni;
 * - consumare soltanto metadata, configuration e policy;
 * - produrre un unico Enterprise Integration Resilience Report;
 * - mantenere comportamento immutable, deterministic e side-effect free.
 *
 * Lo stage non esegue:
 * - controlli runtime;
 * - chiamate di rete;
 * - test di resilienza;
 * - verifiche operative;
 * - attivazioni di fallback o failover;
 * - modifiche dei dati ricevuti.
 */

const RESILIENCE_STATUS = Object.freeze({
  RESILIENT: "resilient",
  NOT_RESILIENT: "not-resilient",
  INDETERMINATE: "indeterminate",
});

const RESILIENCE_LEVEL = Object.freeze({
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
  UNDECLARED: "undeclared",
});

const RESILIENCE_REPORT_TYPE =
  "enterprise-integration-resilience-report";

const RESILIENCE_STAGE_ID =
  "enterprise-pipeline-integration-resilience";

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const deepFreeze = (value) => {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName]);
  });

  return Object.freeze(value);
};

const cloneValue = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => cloneValue(item));
  }

  if (isPlainObject(value)) {
    return Object.keys(value).reduce((result, key) => {
      result[key] = cloneValue(value[key]);
      return result;
    }, {});
  }

  return value;
};

const normalizeObject = (value) =>
  isPlainObject(value) ? cloneValue(value) : {};

const normalizeArray = (value) =>
  Array.isArray(value)
    ? value.map((item) => cloneValue(item))
    : [];

const normalizeString = (value, fallback = "") =>
  typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;

const normalizeBoolean = (value) =>
  typeof value === "boolean" ? value : null;

const normalizeIdentifier = (value, fallback) =>
  normalizeString(value, fallback);

const normalizeStringArray = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((item) => normalizeString(item))
        .filter((item) => item.length > 0),
    ),
  ).sort((left, right) => left.localeCompare(right));
};

const normalizeDeclaredCollection = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item, index) => {
      if (typeof item === "string") {
        return {
          id: item,
          name: item,
          description: "",
          required: null,
          satisfied: null,
          authorized: null,
          sourceIndex: index,
        };
      }

      if (!isPlainObject(item)) {
        return null;
      }

      const fallbackIdentifier = `item-${String(index + 1).padStart(
        4,
        "0",
      )}`;

      return {
        ...cloneValue(item),

        id: normalizeIdentifier(
          item.id ??
            item.key ??
            item.code ??
            item.name,
          fallbackIdentifier,
        ),

        name: normalizeString(
          item.name ??
            item.label ??
            item.title ??
            item.id,
          fallbackIdentifier,
        ),

        description: normalizeString(item.description),

        required: normalizeBoolean(
          item.required ??
            item.mandatory,
        ),

        satisfied: normalizeBoolean(
          item.satisfied ??
            item.met ??
            item.compliant ??
            item.fulfilled,
        ),

        authorized: normalizeBoolean(
          item.authorized ??
            item.approved,
        ),

        sourceIndex: index,
      };
    })
    .filter(Boolean)
    .sort((left, right) => {
      const idComparison = left.id.localeCompare(right.id);

      if (idComparison !== 0) {
        return idComparison;
      }

      return left.sourceIndex - right.sourceIndex;
    })
    .map(({ sourceIndex, ...item }) => item);
};

const normalizeResilienceLevel = (value) => {
  const normalizedValue = normalizeString(value)
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");

  switch (normalizedValue) {
    case "critical":
      return RESILIENCE_LEVEL.CRITICAL;

    case "high":
      return RESILIENCE_LEVEL.HIGH;

    case "medium":
    case "moderate":
      return RESILIENCE_LEVEL.MEDIUM;

    case "low":
      return RESILIENCE_LEVEL.LOW;

    default:
      return RESILIENCE_LEVEL.UNDECLARED;
  }
};

const normalizeExplicitStatus = (value) => {
  const normalizedValue = normalizeString(value)
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");

  switch (normalizedValue) {
    case "resilient":
    case "compliant":
    case "satisfied":
    case "adequate":
    case "pass":
    case "passed":
      return RESILIENCE_STATUS.RESILIENT;

    case "not-resilient":
    case "non-resilient":
    case "not-compliant":
    case "non-compliant":
    case "unsatisfied":
    case "inadequate":
    case "fail":
    case "failed":
      return RESILIENCE_STATUS.NOT_RESILIENT;

    case "indeterminate":
    case "unknown":
    case "undetermined":
    case "not-assessed":
      return RESILIENCE_STATUS.INDETERMINATE;

    default:
      return null;
  }
};

const resolveIntegrationCollections = ({
  metadata,
  configuration,
  policy,
}) => {
  const candidateCollections = [
    metadata.integrations,
    metadata.integrationRegistry,
    metadata.entries,
    configuration.integrations,
    configuration.integrationRegistry,
    configuration.entries,
    policy.integrations,
    policy.integrationRegistry,
    policy.entries,
  ];

  return candidateCollections.filter(Array.isArray);
};

const resolveIntegrationIdentifiers = (collections) => {
  const identifiers = new Set();

  collections.forEach((collection) => {
    collection.forEach((integration, index) => {
      if (!isPlainObject(integration)) {
        return;
      }

      const identifier = normalizeIdentifier(
        integration.id ??
          integration.integrationId ??
          integration.key ??
          integration.code ??
          integration.name,
        `integration-${String(index + 1).padStart(4, "0")}`,
      );

      identifiers.add(identifier);
    });
  });

  return Array.from(identifiers).sort((left, right) =>
    left.localeCompare(right),
  );
};

const findIntegrationDeclaration = (
  collection,
  integrationId,
) => {
  if (!Array.isArray(collection)) {
    return {};
  }

  const declaration = collection.find((item, index) => {
    if (!isPlainObject(item)) {
      return false;
    }

    const candidateId = normalizeIdentifier(
      item.id ??
        item.integrationId ??
        item.key ??
        item.code ??
        item.name,
      `integration-${String(index + 1).padStart(4, "0")}`,
    );

    return candidateId === integrationId;
  });

  return normalizeObject(declaration);
};

const resolveScopedDeclaration = (
  source,
  integrationId,
) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const directCollections = [
    source.integrations,
    source.integrationRegistry,
    source.entries,
  ];

  for (const collection of directCollections) {
    const declaration = findIntegrationDeclaration(
      collection,
      integrationId,
    );

    if (Object.keys(declaration).length > 0) {
      return declaration;
    }
  }

  const keyedDeclarations =
    source.integrationResilience ??
    source.resilienceByIntegration ??
    source.integrationPolicies ??
    source.integrationConfigurations;

  if (
    isPlainObject(keyedDeclarations) &&
    isPlainObject(keyedDeclarations[integrationId])
  ) {
    return normalizeObject(
      keyedDeclarations[integrationId],
    );
  }

  return {};
};

const resolveResilienceDeclaration = (...sources) => {
  const declaration = sources.find((source) => {
    if (!isPlainObject(source)) {
      return false;
    }

    return [
      source.resilience,
      source.integrationResilience,
      source.resilienceDeclaration,
    ].some(isPlainObject);
  });

  if (!declaration) {
    return {};
  }

  return normalizeObject(
    declaration.resilience ??
      declaration.integrationResilience ??
      declaration.resilienceDeclaration,
  );
};

const resolveCollection = (sources, keys) => {
  for (const source of sources) {
    if (!isPlainObject(source)) {
      continue;
    }

    for (const key of keys) {
      if (Array.isArray(source[key])) {
        return normalizeDeclaredCollection(source[key]);
      }
    }
  }

  return [];
};

const resolveStringCollection = (sources, keys) => {
  for (const source of sources) {
    if (!isPlainObject(source)) {
      continue;
    }

    for (const key of keys) {
      if (Array.isArray(source[key])) {
        return normalizeStringArray(source[key]);
      }
    }
  }

  return [];
};

const hasUnsatisfiedRequiredItems = (items) =>
  items.some(
    (item) =>
      item.required === true &&
      item.satisfied !== true,
  );

const hasExplicitNegativeItems = (items) =>
  items.some((item) => item.satisfied === false);

const hasUnresolvedSinglePointsOfFailure = (items) =>
  items.some((item) => {
    const resolved =
      normalizeBoolean(item.resolved) ??
      normalizeBoolean(item.mitigated) ??
      normalizeBoolean(item.controlled);

    return resolved !== true;
  });

const hasUnauthorizedExceptions = (items) =>
  items.some((item) => item.authorized !== true);

const resolveEvaluationStatus = ({
  explicitStatus,
  resilienceDeclared,
  requirements,
  singlePointsOfFailure,
  controls,
  gaps,
  exceptions,
  continuityStrategies,
  recoveryStrategies,
  redundancies,
  fallbacks,
  failovers,
}) => {
  if (explicitStatus) {
    return explicitStatus;
  }

  const negativeCondition =
    hasUnsatisfiedRequiredItems(requirements) ||
    hasExplicitNegativeItems(requirements) ||
    hasExplicitNegativeItems(controls) ||
    hasUnresolvedSinglePointsOfFailure(
      singlePointsOfFailure,
    ) ||
    gaps.length > 0 ||
    hasUnauthorizedExceptions(exceptions);

  if (negativeCondition) {
    return RESILIENCE_STATUS.NOT_RESILIENT;
  }

  const positiveEvidence =
    resilienceDeclared === true ||
    requirements.some((item) => item.satisfied === true) ||
    controls.some((item) => item.satisfied === true) ||
    continuityStrategies.length > 0 ||
    recoveryStrategies.length > 0 ||
    redundancies.length > 0 ||
    fallbacks.length > 0 ||
    failovers.length > 0;

  if (positiveEvidence) {
    return RESILIENCE_STATUS.RESILIENT;
  }

  return RESILIENCE_STATUS.INDETERMINATE;
};

const resolveEvaluationReasons = ({
  status,
  explicitStatus,
  resilienceDeclared,
  requirements,
  singlePointsOfFailure,
  controls,
  gaps,
  exceptions,
}) => {
  const reasons = [];

  if (explicitStatus) {
    reasons.push(
      `Explicit resilience status declared as "${explicitStatus}".`,
    );
  }

  if (resilienceDeclared === true) {
    reasons.push(
      "Resilience is explicitly declared.",
    );
  }

  if (resilienceDeclared === false) {
    reasons.push(
      "Resilience is explicitly declared as not satisfied.",
    );
  }

  if (hasUnsatisfiedRequiredItems(requirements)) {
    reasons.push(
      "One or more mandatory resilience requirements are not declared as satisfied.",
    );
  }

  if (hasExplicitNegativeItems(controls)) {
    reasons.push(
      "One or more resilience controls are explicitly declared as unsatisfied.",
    );
  }

  if (
    hasUnresolvedSinglePointsOfFailure(
      singlePointsOfFailure,
    )
  ) {
    reasons.push(
      "One or more declared single points of failure are not declared as resolved, mitigated or controlled.",
    );
  }

  if (gaps.length > 0) {
    reasons.push(
      "One or more resilience gaps are declared.",
    );
  }

  if (hasUnauthorizedExceptions(exceptions)) {
    reasons.push(
      "One or more resilience exceptions are not declared as authorized.",
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      status === RESILIENCE_STATUS.INDETERMINATE
        ? "Insufficient declarative evidence is available to determine resilience."
        : "Declarative resilience evidence satisfies the applicable evaluation criteria.",
    );
  }

  return reasons.sort((left, right) =>
    left.localeCompare(right),
  );
};

const buildIntegrationAssessment = ({
  integrationId,
  metadata,
  configuration,
  policy,
}) => {
  const metadataDeclaration =
    resolveScopedDeclaration(metadata, integrationId);

  const configurationDeclaration =
    resolveScopedDeclaration(
      configuration,
      integrationId,
    );

  const policyDeclaration =
    resolveScopedDeclaration(policy, integrationId);

  const metadataResilience =
    resolveResilienceDeclaration(
      metadataDeclaration,
      metadata,
    );

  const configurationResilience =
    resolveResilienceDeclaration(
      configurationDeclaration,
      configuration,
    );

  const policyResilience =
    resolveResilienceDeclaration(
      policyDeclaration,
      policy,
    );

  const sources = [
    metadataResilience,
    configurationResilience,
    policyResilience,
    metadataDeclaration,
    configurationDeclaration,
    policyDeclaration,
  ];

  const requirements = resolveCollection(sources, [
    "requirements",
    "resilienceRequirements",
  ]);

  const criticalDependencies = resolveCollection(
    sources,
    [
      "criticalDependencies",
      "dependencies",
      "declaredCriticalDependencies",
    ],
  );

  const singlePointsOfFailure = resolveCollection(
    sources,
    [
      "singlePointsOfFailure",
      "singlePointOfFailures",
      "spofs",
    ],
  );

  const continuityStrategies = resolveCollection(
    sources,
    [
      "continuityStrategies",
      "businessContinuityStrategies",
    ],
  );

  const recoveryStrategies = resolveCollection(
    sources,
    [
      "recoveryStrategies",
      "restorationStrategies",
    ],
  );

  const controlledDegradationCapabilities =
    resolveCollection(sources, [
      "controlledDegradationCapabilities",
      "degradationCapabilities",
      "gracefulDegradation",
    ]);

  const redundancies = resolveCollection(sources, [
    "redundancies",
    "redundancyStrategies",
  ]);

  const fallbacks = resolveCollection(sources, [
    "fallbacks",
    "fallbackStrategies",
  ]);

  const failovers = resolveCollection(sources, [
    "failovers",
    "failoverStrategies",
  ]);

  const controls = resolveCollection(sources, [
    "controls",
    "resilienceControls",
  ]);

  const gaps = resolveCollection(sources, [
    "gaps",
    "resilienceGaps",
  ]);

  const exceptions = resolveCollection(sources, [
    "exceptions",
    "authorizedExceptions",
    "resilienceExceptions",
  ]);

  const improvementRequirements = resolveCollection(
    sources,
    [
      "improvementRequirements",
      "resilienceImprovementRequirements",
      "remediationRequirements",
    ],
  );

  const declaredLevels = resolveStringCollection(
    sources,
    [
      "declaredLevels",
      "resilienceLevels",
      "levels",
    ],
  );

  const resilienceLevel = normalizeResilienceLevel(
    sources
      .map(
        (source) =>
          source.level ??
          source.resilienceLevel ??
          source.declaredResilienceLevel,
      )
      .find(
        (value) =>
          typeof value === "string" &&
          value.trim().length > 0,
      ),
  );

  const explicitStatus = normalizeExplicitStatus(
    sources
      .map(
        (source) =>
          source.status ??
          source.resilienceStatus ??
          source.assessmentStatus,
      )
      .find(
        (value) =>
          typeof value === "string" &&
          value.trim().length > 0,
      ),
  );

  const resilienceDeclared = sources
    .map(
      (source) =>
        normalizeBoolean(source.resilient) ??
        normalizeBoolean(
          source.resilienceSatisfied,
        ) ??
        normalizeBoolean(source.satisfied),
    )
    .find((value) => value !== null);

  const status = resolveEvaluationStatus({
    explicitStatus,
    resilienceDeclared,
    requirements,
    singlePointsOfFailure,
    controls,
    gaps,
    exceptions,
    continuityStrategies,
    recoveryStrategies,
    redundancies,
    fallbacks,
    failovers,
  });

  const integrationName = normalizeString(
    metadataDeclaration.name ??
      configurationDeclaration.name ??
      policyDeclaration.name,
    integrationId,
  );

  return {
    integrationId,
    integrationName,

    status,
    resilienceLevel,
    declaredLevels,

    resilienceDeclared:
      resilienceDeclared ?? null,

    requirements,
    criticalDependencies,
    singlePointsOfFailure,
    continuityStrategies,
    recoveryStrategies,
    controlledDegradationCapabilities,
    redundancies,
    fallbacks,
    failovers,
    controls,
    gaps,
    exceptions,
    improvementRequirements,

    evaluationReasons: resolveEvaluationReasons({
      status,
      explicitStatus,
      resilienceDeclared,
      requirements,
      singlePointsOfFailure,
      controls,
      gaps,
      exceptions,
    }),

    declarativeSources: {
      metadata:
        Object.keys(metadataResilience).length > 0 ||
        Object.keys(metadataDeclaration).length > 0,

      configuration:
        Object.keys(configurationResilience).length > 0 ||
        Object.keys(configurationDeclaration).length > 0,

      policy:
        Object.keys(policyResilience).length > 0 ||
        Object.keys(policyDeclaration).length > 0,
    },
  };
};

const flattenAssessmentCollection = (
  assessments,
  propertyName,
) =>
  assessments.flatMap((assessment) =>
    assessment[propertyName].map((item) => ({
      integrationId: assessment.integrationId,
      integrationName: assessment.integrationName,
      ...cloneValue(item),
    })),
  );

const buildSummary = (assessments) => {
  const resilientIntegrations = assessments
    .filter(
      (assessment) =>
        assessment.status ===
        RESILIENCE_STATUS.RESILIENT,
    )
    .map((assessment) => assessment.integrationId);

  const nonResilientIntegrations = assessments
    .filter(
      (assessment) =>
        assessment.status ===
        RESILIENCE_STATUS.NOT_RESILIENT,
    )
    .map((assessment) => assessment.integrationId);

  const indeterminateIntegrations = assessments
    .filter(
      (assessment) =>
        assessment.status ===
        RESILIENCE_STATUS.INDETERMINATE,
    )
    .map((assessment) => assessment.integrationId);

  return {
    totalIntegrations: assessments.length,

    resilientIntegrationsCount:
      resilientIntegrations.length,

    nonResilientIntegrationsCount:
      nonResilientIntegrations.length,

    indeterminateIntegrationsCount:
      indeterminateIntegrations.length,

    resilientIntegrations,
    nonResilientIntegrations,
    indeterminateIntegrations,

    resilienceDetermined:
      indeterminateIntegrations.length === 0,

    allIntegrationsResilient:
      assessments.length > 0 &&
      nonResilientIntegrations.length === 0 &&
      indeterminateIntegrations.length === 0,
  };
};

const normalizeInput = (input) => {
  const source = isPlainObject(input) ? input : {};

  return {
    metadata: normalizeObject(source.metadata),
    configuration: normalizeObject(
      source.configuration,
    ),
    policy: normalizeObject(source.policy),
  };
};

const execute = (input = {}) => {
  const normalizedInput = normalizeInput(input);

  const {
    metadata,
    configuration,
    policy,
  } = normalizedInput;

  const integrationCollections =
    resolveIntegrationCollections({
      metadata,
      configuration,
      policy,
    });

  const integrationIdentifiers =
    resolveIntegrationIdentifiers(
      integrationCollections,
    );

  const assessments = integrationIdentifiers
    .map((integrationId) =>
      buildIntegrationAssessment({
        integrationId,
        metadata,
        configuration,
        policy,
      }),
    )
    .sort((left, right) =>
      left.integrationId.localeCompare(
        right.integrationId,
      ),
    );

  const report = {
    reportType: RESILIENCE_REPORT_TYPE,
    stageId: RESILIENCE_STAGE_ID,
    domain: "integration",
    capability: "resilience",
    evaluationMode: "declarative",

    deterministic: true,
    immutable: true,
    sideEffectFree: true,

    inputScope: {
      metadata: true,
      configuration: true,
      policy: true,
      runtimeData: false,
      operationalMetrics: false,
      externalSystems: false,
    },

    summary: buildSummary(assessments),

    assessments,

    resilientIntegrations: assessments.filter(
      (assessment) =>
        assessment.status ===
        RESILIENCE_STATUS.RESILIENT,
    ),

    nonResilientIntegrations: assessments.filter(
      (assessment) =>
        assessment.status ===
        RESILIENCE_STATUS.NOT_RESILIENT,
    ),

    indeterminateIntegrations: assessments.filter(
      (assessment) =>
        assessment.status ===
        RESILIENCE_STATUS.INDETERMINATE,
    ),

    declaredResilienceRequirements:
      flattenAssessmentCollection(
        assessments,
        "requirements",
      ),

    declaredCriticalDependencies:
      flattenAssessmentCollection(
        assessments,
        "criticalDependencies",
      ),

    declaredSinglePointsOfFailure:
      flattenAssessmentCollection(
        assessments,
        "singlePointsOfFailure",
      ),

    declaredContinuityStrategies:
      flattenAssessmentCollection(
        assessments,
        "continuityStrategies",
      ),

    declaredRecoveryStrategies:
      flattenAssessmentCollection(
        assessments,
        "recoveryStrategies",
      ),

    declaredControlledDegradationCapabilities:
      flattenAssessmentCollection(
        assessments,
        "controlledDegradationCapabilities",
      ),

    declaredRedundancies:
      flattenAssessmentCollection(
        assessments,
        "redundancies",
      ),

    declaredFallbacks:
      flattenAssessmentCollection(
        assessments,
        "fallbacks",
      ),

    declaredFailovers:
      flattenAssessmentCollection(
        assessments,
        "failovers",
      ),

    declaredResilienceControls:
      flattenAssessmentCollection(
        assessments,
        "controls",
      ),

    resilienceGaps: flattenAssessmentCollection(
      assessments,
      "gaps",
    ),

    authorizedResilienceExceptions:
      flattenAssessmentCollection(
        assessments,
        "exceptions",
      ).filter(
        (exception) =>
          exception.authorized === true,
      ),

    resilienceImprovementRequirements:
      flattenAssessmentCollection(
        assessments,
        "improvementRequirements",
      ),
  };

  return deepFreeze(report);
};

export const AIEnterprisePipelineIntegrationResilienceStage =
  deepFreeze({
    stageId: RESILIENCE_STAGE_ID,
    stageType: "integration-resilience",
    domain: "integration",
    execute,
  });