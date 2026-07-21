/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Risk Stage
 *
 * Valuta esclusivamente informazioni dichiarative relative ai rischi
 * associati alle integrazioni Enterprise.
 *
 * Lo stage è:
 *
 * - integration-only;
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven;
 * - completamente disaccoppiato dal Kernel;
 * - privo di dipendenze runtime, infrastrutturali o operative.
 */

const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

const RISK_ACCEPTANCE_STATUS = Object.freeze({
  ACCEPTABLE: "acceptable",
  UNACCEPTABLE: "unacceptable",
  INDETERMINATE: "indeterminate",
});

const RISK_THRESHOLD_STATUS = Object.freeze({
  WITHIN_THRESHOLD: "within-threshold",
  ABOVE_THRESHOLD: "above-threshold",
  INDETERMINATE: "indeterminate",
});

const RISK_LEVEL_ORDER = Object.freeze({
  negligible: 0,
  veryLow: 1,
  low: 2,
  moderate: 3,
  medium: 3,
  significant: 4,
  high: 5,
  veryHigh: 6,
  critical: 7,
});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const asObject = (value) =>
  isPlainObject(value) ? value : EMPTY_OBJECT;

const asArray = (value) =>
  Array.isArray(value) ? value : EMPTY_ARRAY;

const asString = (value) =>
  typeof value === "string" ? value.trim() : "";

const asBoolean = (value) =>
  typeof value === "boolean" ? value : null;

const asFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value)
    ? value
    : null;

const normalizeIdentifier = (value, fallback) => {
  const identifier = asString(value);

  return identifier || fallback;
};

const normalizeRiskLevel = (value) => {
  const level = asString(value);

  if (!level) {
    return null;
  }

  const normalizedLevel = level
    .replace(/[\s_-]+(.)?/g, (_, character) =>
      character ? character.toUpperCase() : "",
    )
    .replace(/^(.)/, (character) => character.toLowerCase());

  return Object.prototype.hasOwnProperty.call(
    RISK_LEVEL_ORDER,
    normalizedLevel,
  )
    ? normalizedLevel
    : null;
};

const deepFreeze = (value, visited = new WeakSet()) => {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value) ||
    visited.has(value)
  ) {
    return value;
  }

  visited.add(value);

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName], visited);
  });

  return Object.freeze(value);
};

const cloneDeclarativeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeclarativeValue);
  }

  if (isPlainObject(value)) {
    return Object.keys(value).reduce((result, key) => {
      result[key] = cloneDeclarativeValue(value[key]);
      return result;
    }, {});
  }

  return value;
};

const firstDefinedValue = (...values) =>
  values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      value !== "",
  );

const collectDeclarativeArray = (...values) =>
  values.flatMap((value) => asArray(value));

const normalizeReferenceCollection = (
  entries,
  referencePrefix,
) =>
  entries.map((entry, index) => {
    const source = asObject(entry);

    return {
      id: normalizeIdentifier(
        firstDefinedValue(
          source.id,
          source.identifier,
          source.code,
          source.key,
        ),
        `${referencePrefix}-${index + 1}`,
      ),
      type: asString(
        firstDefinedValue(
          source.type,
          source.category,
          source.classification,
        ),
      ) || null,
      name: asString(
        firstDefinedValue(
          source.name,
          source.label,
          source.title,
        ),
      ) || null,
      description: asString(source.description) || null,
      status: asString(source.status) || null,
      required:
        asBoolean(source.required) ??
        asBoolean(source.mandatory),
      authorized:
        asBoolean(source.authorized) ??
        asBoolean(source.approved),
      details: cloneDeclarativeValue(source),
    };
  });

const resolveIntegrationSources = ({
  metadata,
  configuration,
  policy,
}) => {
  const metadataObject = asObject(metadata);
  const configurationObject = asObject(configuration);
  const policyObject = asObject(policy);

  return collectDeclarativeArray(
    metadataObject.integrations,
    asObject(metadataObject.integration).items,
    configurationObject.integrations,
    asObject(configurationObject.integration).items,
    policyObject.integrations,
    asObject(policyObject.integration).items,
  );
};

const resolveRiskPolicy = (policy) => {
  const policyObject = asObject(policy);

  return asObject(
    firstDefinedValue(
      policyObject.integrationRisk,
      policyObject.risk,
      asObject(policyObject.integration).risk,
    ),
  );
};

const resolveRiskConfiguration = (configuration) => {
  const configurationObject = asObject(configuration);

  return asObject(
    firstDefinedValue(
      configurationObject.integrationRisk,
      configurationObject.risk,
      asObject(configurationObject.integration).risk,
    ),
  );
};

const resolveGlobalThreshold = ({
  configuration,
  policy,
}) => {
  const riskConfiguration =
    resolveRiskConfiguration(configuration);
  const riskPolicy = resolveRiskPolicy(policy);

  return firstDefinedValue(
    riskPolicy.threshold,
    riskPolicy.maximumAcceptedRisk,
    riskPolicy.maxAcceptedRisk,
    riskPolicy.acceptanceThreshold,
    riskConfiguration.threshold,
    riskConfiguration.maximumAcceptedRisk,
    riskConfiguration.maxAcceptedRisk,
    riskConfiguration.acceptanceThreshold,
  );
};

const compareRiskAgainstThreshold = ({
  declaredRiskLevel,
  declaredRiskScore,
  threshold,
}) => {
  const numericThreshold = asFiniteNumber(threshold);
  const numericRiskScore =
    asFiniteNumber(declaredRiskScore);

  if (
    numericRiskScore !== null &&
    numericThreshold !== null
  ) {
    return numericRiskScore <= numericThreshold
      ? RISK_THRESHOLD_STATUS.WITHIN_THRESHOLD
      : RISK_THRESHOLD_STATUS.ABOVE_THRESHOLD;
  }

  const normalizedRiskLevel =
    normalizeRiskLevel(declaredRiskLevel);
  const normalizedThreshold =
    normalizeRiskLevel(threshold);

  if (
    normalizedRiskLevel &&
    normalizedThreshold
  ) {
    return (
      RISK_LEVEL_ORDER[normalizedRiskLevel] <=
      RISK_LEVEL_ORDER[normalizedThreshold]
    )
      ? RISK_THRESHOLD_STATUS.WITHIN_THRESHOLD
      : RISK_THRESHOLD_STATUS.ABOVE_THRESHOLD;
  }

  return RISK_THRESHOLD_STATUS.INDETERMINATE;
};

const resolveAcceptanceStatus = ({
  explicitlyAccepted,
  explicitlyAcceptable,
  explicitlyRejected,
  explicitlyUnacceptable,
  thresholdStatus,
  residualRiskAccepted,
  exceptionAuthorized,
}) => {
  if (
    explicitlyRejected === true ||
    explicitlyUnacceptable === true
  ) {
    return RISK_ACCEPTANCE_STATUS.UNACCEPTABLE;
  }

  if (
    explicitlyAccepted === true ||
    explicitlyAcceptable === true ||
    residualRiskAccepted === true ||
    exceptionAuthorized === true
  ) {
    return RISK_ACCEPTANCE_STATUS.ACCEPTABLE;
  }

  if (
    thresholdStatus ===
    RISK_THRESHOLD_STATUS.WITHIN_THRESHOLD
  ) {
    return RISK_ACCEPTANCE_STATUS.ACCEPTABLE;
  }

  if (
    thresholdStatus ===
    RISK_THRESHOLD_STATUS.ABOVE_THRESHOLD
  ) {
    return RISK_ACCEPTANCE_STATUS.UNACCEPTABLE;
  }

  return RISK_ACCEPTANCE_STATUS.INDETERMINATE;
};

const normalizeRiskEntry = ({
  entry,
  index,
  integrationId,
  globalThreshold,
}) => {
  const source = asObject(entry);

  const declaredRiskLevel = firstDefinedValue(
    source.riskLevel,
    source.level,
    source.declaredRiskLevel,
    source.classification,
  );

  const declaredRiskScore = firstDefinedValue(
    source.riskScore,
    source.score,
    source.declaredRiskScore,
  );

  const threshold = firstDefinedValue(
    source.threshold,
    source.riskThreshold,
    source.acceptanceThreshold,
    globalThreshold,
  );

  const controls = normalizeReferenceCollection(
    collectDeclarativeArray(
      source.controls,
      source.declaredControls,
    ),
    `${integrationId}-risk-${index + 1}-control`,
  );

  const mitigations = normalizeReferenceCollection(
    collectDeclarativeArray(
      source.mitigations,
      source.declaredMitigations,
    ),
    `${integrationId}-risk-${index + 1}-mitigation`,
  );

  const residualRisks = normalizeReferenceCollection(
    collectDeclarativeArray(
      source.residualRisks,
      source.residualRisk,
    ),
    `${integrationId}-risk-${index + 1}-residual`,
  );

  const authorizedExceptions =
    normalizeReferenceCollection(
      collectDeclarativeArray(
        source.authorizedExceptions,
        source.riskExceptions,
        source.exceptions,
      ).filter((exception) => {
        const exceptionObject = asObject(exception);

        return (
          asBoolean(exceptionObject.authorized) === true ||
          asBoolean(exceptionObject.approved) === true
        );
      }),
      `${integrationId}-risk-${index + 1}-exception`,
    );

  const riskGaps = normalizeReferenceCollection(
    collectDeclarativeArray(
      source.riskGaps,
      source.gaps,
    ),
    `${integrationId}-risk-${index + 1}-gap`,
  );

  const treatmentRequirements =
    normalizeReferenceCollection(
      collectDeclarativeArray(
        source.treatmentRequirements,
        source.treatments,
        source.requirements,
      ),
      `${integrationId}-risk-${index + 1}-treatment`,
    );

  const thresholdStatus =
    compareRiskAgainstThreshold({
      declaredRiskLevel,
      declaredRiskScore,
      threshold,
    });

  const residualRiskAccepted =
    asBoolean(source.residualRiskAccepted) ??
    asBoolean(
      asObject(source.residualRisk).accepted,
    );

  const acceptanceStatus =
    resolveAcceptanceStatus({
      explicitlyAccepted:
        asBoolean(source.accepted),
      explicitlyAcceptable:
        asBoolean(source.acceptable),
      explicitlyRejected:
        asBoolean(source.rejected),
      explicitlyUnacceptable:
        asBoolean(source.unacceptable),
      thresholdStatus,
      residualRiskAccepted,
      exceptionAuthorized:
        authorizedExceptions.length > 0,
    });

  return {
    id: normalizeIdentifier(
      firstDefinedValue(
        source.id,
        source.identifier,
        source.code,
        source.key,
      ),
      `${integrationId}-risk-${index + 1}`,
    ),
    integrationId,
    category: asString(
      firstDefinedValue(
        source.category,
        source.riskCategory,
        source.type,
      ),
    ) || null,
    factors: cloneDeclarativeValue(
      collectDeclarativeArray(
        source.factors,
        source.riskFactors,
      ),
    ),
    probability: cloneDeclarativeValue(
      firstDefinedValue(
        source.probability,
        source.likelihood,
        source.declaredProbability,
      ) ?? null,
    ),
    impact: cloneDeclarativeValue(
      firstDefinedValue(
        source.impact,
        source.declaredImpact,
      ) ?? null,
    ),
    declaredRiskLevel:
      cloneDeclarativeValue(
        declaredRiskLevel ?? null,
      ),
    declaredRiskScore:
      cloneDeclarativeValue(
        declaredRiskScore ?? null,
      ),
    classificationCriteria:
      cloneDeclarativeValue(
        firstDefinedValue(
          source.classificationCriteria,
          source.riskClassificationCriteria,
          source.criteria,
        ) ?? null,
      ),
    threshold:
      cloneDeclarativeValue(threshold ?? null),
    thresholdStatus,
    riskAppetite:
      cloneDeclarativeValue(
        firstDefinedValue(
          source.riskAppetite,
          source.appetite,
        ) ?? null,
      ),
    riskTolerance:
      cloneDeclarativeValue(
        firstDefinedValue(
          source.riskTolerance,
          source.tolerance,
        ) ?? null,
      ),
    controls,
    mitigations,
    residualRisks,
    residualRiskAccepted,
    authorizedExceptions,
    riskGaps,
    treatmentRequirements,
    acceptanceStatus,
    description:
      asString(source.description) || null,
    source: cloneDeclarativeValue(source),
  };
};

const normalizeIntegration = ({
  integration,
  index,
  globalThreshold,
}) => {
  const source = asObject(integration);

  const integrationId = normalizeIdentifier(
    firstDefinedValue(
      source.id,
      source.integrationId,
      source.identifier,
      source.code,
      source.key,
    ),
    `integration-${index + 1}`,
  );

  const riskObject = asObject(
    firstDefinedValue(
      source.risk,
      source.integrationRisk,
    ),
  );

  const riskEntries = collectDeclarativeArray(
    source.risks,
    source.riskEntries,
    riskObject.risks,
    riskObject.items,
  );

  const normalizedRiskEntries =
    riskEntries.map((entry, riskIndex) =>
      normalizeRiskEntry({
        entry,
        index: riskIndex,
        integrationId,
        globalThreshold,
      }),
    );

  const acceptableRisks =
    normalizedRiskEntries.filter(
      ({ acceptanceStatus }) =>
        acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.ACCEPTABLE,
    );

  const unacceptableRisks =
    normalizedRiskEntries.filter(
      ({ acceptanceStatus }) =>
        acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.UNACCEPTABLE,
    );

  const indeterminateRisks =
    normalizedRiskEntries.filter(
      ({ acceptanceStatus }) =>
        acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.INDETERMINATE,
    );

  const integrationAcceptanceStatus =
    unacceptableRisks.length > 0
      ? RISK_ACCEPTANCE_STATUS.UNACCEPTABLE
      : indeterminateRisks.length > 0 ||
          normalizedRiskEntries.length === 0
        ? RISK_ACCEPTANCE_STATUS.INDETERMINATE
        : RISK_ACCEPTANCE_STATUS.ACCEPTABLE;

  return {
    id: integrationId,
    name: asString(
      firstDefinedValue(
        source.name,
        source.label,
        source.title,
      ),
    ) || null,
    type: asString(
      firstDefinedValue(
        source.type,
        source.integrationType,
        source.category,
      ),
    ) || null,
    acceptanceStatus:
      integrationAcceptanceStatus,
    risks: normalizedRiskEntries,
    acceptableRisks,
    unacceptableRisks,
    indeterminateRisks,
    source: cloneDeclarativeValue(source),
  };
};

const createEmptySummary = () => ({
  totalIntegrations: 0,
  acceptableIntegrations: 0,
  unacceptableIntegrations: 0,
  indeterminateIntegrations: 0,
  totalIdentifiedRisks: 0,
  acceptableRisks: 0,
  unacceptableRisks: 0,
  indeterminateRisks: 0,
  risksWithinThreshold: 0,
  risksAboveThreshold: 0,
  risksWithIndeterminateThreshold: 0,
  declaredControls: 0,
  declaredMitigations: 0,
  residualRisks: 0,
  authorizedRiskExceptions: 0,
  riskGaps: 0,
  treatmentRequirements: 0,
});

const buildSummary = (integrations) =>
  integrations.reduce((summary, integration) => {
    summary.totalIntegrations += 1;

    if (
      integration.acceptanceStatus ===
      RISK_ACCEPTANCE_STATUS.ACCEPTABLE
    ) {
      summary.acceptableIntegrations += 1;
    } else if (
      integration.acceptanceStatus ===
      RISK_ACCEPTANCE_STATUS.UNACCEPTABLE
    ) {
      summary.unacceptableIntegrations += 1;
    } else {
      summary.indeterminateIntegrations += 1;
    }

    integration.risks.forEach((risk) => {
      summary.totalIdentifiedRisks += 1;

      if (
        risk.acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.ACCEPTABLE
      ) {
        summary.acceptableRisks += 1;
      } else if (
        risk.acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.UNACCEPTABLE
      ) {
        summary.unacceptableRisks += 1;
      } else {
        summary.indeterminateRisks += 1;
      }

      if (
        risk.thresholdStatus ===
        RISK_THRESHOLD_STATUS.WITHIN_THRESHOLD
      ) {
        summary.risksWithinThreshold += 1;
      } else if (
        risk.thresholdStatus ===
        RISK_THRESHOLD_STATUS.ABOVE_THRESHOLD
      ) {
        summary.risksAboveThreshold += 1;
      } else {
        summary.risksWithIndeterminateThreshold += 1;
      }

      summary.declaredControls +=
        risk.controls.length;
      summary.declaredMitigations +=
        risk.mitigations.length;
      summary.residualRisks +=
        risk.residualRisks.length;
      summary.authorizedRiskExceptions +=
        risk.authorizedExceptions.length;
      summary.riskGaps += risk.riskGaps.length;
      summary.treatmentRequirements +=
        risk.treatmentRequirements.length;
    });

    return summary;
  }, createEmptySummary());

const buildReportCollections = (integrations) => {
  const identifiedRisks = integrations.flatMap(
    ({ risks }) => risks,
  );

  return {
    acceptableIntegrations: integrations.filter(
      ({ acceptanceStatus }) =>
        acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.ACCEPTABLE,
    ),
    unacceptableIntegrations: integrations.filter(
      ({ acceptanceStatus }) =>
        acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.UNACCEPTABLE,
    ),
    indeterminateIntegrations: integrations.filter(
      ({ acceptanceStatus }) =>
        acceptanceStatus ===
        RISK_ACCEPTANCE_STATUS.INDETERMINATE,
    ),
    identifiedRisks,
    risksWithinThreshold: identifiedRisks.filter(
      ({ thresholdStatus }) =>
        thresholdStatus ===
        RISK_THRESHOLD_STATUS.WITHIN_THRESHOLD,
    ),
    risksAboveThreshold: identifiedRisks.filter(
      ({ thresholdStatus }) =>
        thresholdStatus ===
        RISK_THRESHOLD_STATUS.ABOVE_THRESHOLD,
    ),
    risksWithIndeterminateThreshold:
      identifiedRisks.filter(
        ({ thresholdStatus }) =>
          thresholdStatus ===
          RISK_THRESHOLD_STATUS.INDETERMINATE,
      ),
    declaredControls: identifiedRisks.flatMap(
      ({ controls }) => controls,
    ),
    declaredMitigations: identifiedRisks.flatMap(
      ({ mitigations }) => mitigations,
    ),
    residualRisks: identifiedRisks.flatMap(
      ({ residualRisks }) => residualRisks,
    ),
    authorizedRiskExceptions:
      identifiedRisks.flatMap(
        ({ authorizedExceptions }) =>
          authorizedExceptions,
      ),
    riskGaps: identifiedRisks.flatMap(
      ({ riskGaps }) => riskGaps,
    ),
    treatmentRequirements:
      identifiedRisks.flatMap(
        ({ treatmentRequirements }) =>
          treatmentRequirements,
      ),
  };
};

/**
 * Produce un unico Enterprise Integration Risk Report immutable.
 *
 * @param {Object} input
 * @param {Object} [input.metadata]
 * @param {Object} [input.configuration]
 * @param {Object} [input.policy]
 * @returns {Readonly<Object>}
 */
export const AIEnterprisePipelineIntegrationRiskStage = ({
  metadata = EMPTY_OBJECT,
  configuration = EMPTY_OBJECT,
  policy = EMPTY_OBJECT,
} = EMPTY_OBJECT) => {
  const normalizedMetadata = asObject(metadata);
  const normalizedConfiguration =
    asObject(configuration);
  const normalizedPolicy = asObject(policy);

  const globalThreshold = resolveGlobalThreshold({
    configuration: normalizedConfiguration,
    policy: normalizedPolicy,
  });

  const integrations = resolveIntegrationSources({
    metadata: normalizedMetadata,
    configuration: normalizedConfiguration,
    policy: normalizedPolicy,
  }).map((integration, index) =>
    normalizeIntegration({
      integration,
      index,
      globalThreshold,
    }),
  );

  const collections =
    buildReportCollections(integrations);

  const report = {
    reportType:
      "enterprise-integration-risk-report",
    domain: "integration",
    stage: "risk",
    immutable: true,
    deterministic: true,
    evaluationMode: "declarative",
    dataSources: [
      "metadata",
      "configuration",
      "policy",
    ],
    criteria: {
      globalThreshold:
        cloneDeclarativeValue(
          globalThreshold ?? null,
        ),
      riskPolicy: cloneDeclarativeValue(
        resolveRiskPolicy(normalizedPolicy),
      ),
      riskConfiguration: cloneDeclarativeValue(
        resolveRiskConfiguration(
          normalizedConfiguration,
        ),
      ),
    },
    summary: buildSummary(integrations),
    integrations,
    ...collections,
  };

  return deepFreeze(report);
};