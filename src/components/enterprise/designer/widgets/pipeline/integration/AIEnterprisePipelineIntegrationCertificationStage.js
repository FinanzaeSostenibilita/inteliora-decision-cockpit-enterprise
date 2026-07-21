const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

const CERTIFICATION_STATUS = Object.freeze({
  CERTIFIED: "certified",
  NOT_CERTIFIED: "not-certified",
  INDETERMINATE: "indeterminate",
});

const CERTIFIED_STATUS_VALUES = Object.freeze([
  "certified",
  "approved",
  "issued",
  "valid",
  "active",
  "compliant",
  "eligible",
  "accepted",
  "released",
]);

const NOT_CERTIFIED_STATUS_VALUES = Object.freeze([
  "not-certified",
  "not_certified",
  "uncertified",
  "rejected",
  "denied",
  "invalid",
  "expired",
  "suspended",
  "revoked",
  "non-compliant",
  "non_compliant",
  "ineligible",
]);

const CERTIFICATION_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "certificationRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "certificationLevels",
    "levels",
  ]),
  scopes: Object.freeze([
    "certificationScopes",
    "scopes",
  ]),
  criteria: Object.freeze([
    "certificationCriteria",
    "criteria",
  ]),
  rules: Object.freeze([
    "certificationRules",
    "rules",
  ]),
  states: Object.freeze([
    "certificationStates",
    "states",
  ]),
  classifications: Object.freeze([
    "certificationClassifications",
    "classifications",
  ]),
  evidence: Object.freeze([
    "certificationEvidence",
    "certificationEvidences",
    "evidence",
    "evidences",
  ]),
  schemes: Object.freeze([
    "certificationSchemes",
    "schemes",
  ]),
  standards: Object.freeze([
    "certificationStandards",
    "standards",
  ]),
  authorities: Object.freeze([
    "certificationAuthorities",
    "authorities",
  ]),
  bodies: Object.freeze([
    "certificationBodies",
    "certificationOrganizations",
    "bodies",
    "organizations",
  ]),
  procedures: Object.freeze([
    "certificationProcedures",
    "procedures",
  ]),
  responsibilities: Object.freeze([
    "certificationResponsibilities",
    "responsibilities",
  ]),
  constraints: Object.freeze([
    "certificationConstraints",
    "constraints",
  ]),
  preconditions: Object.freeze([
    "certificationPreconditions",
    "preconditions",
  ]),
  postconditions: Object.freeze([
    "certificationPostconditions",
    "postconditions",
  ]),
  eligibilityCriteria: Object.freeze([
    "certificationEligibilityCriteria",
    "eligibilityCriteria",
  ]),
  acceptanceCriteria: Object.freeze([
    "certificationAcceptanceCriteria",
    "acceptanceCriteria",
  ]),
  issuanceCriteria: Object.freeze([
    "certificationIssuanceCriteria",
    "issuanceCriteria",
    "releaseCriteria",
  ]),
  renewalCriteria: Object.freeze([
    "certificationRenewalCriteria",
    "renewalCriteria",
  ]),
  suspensionCriteria: Object.freeze([
    "certificationSuspensionCriteria",
    "suspensionCriteria",
  ]),
  revocationCriteria: Object.freeze([
    "certificationRevocationCriteria",
    "revocationCriteria",
  ]),
  validityPeriods: Object.freeze([
    "certificationValidityPeriods",
    "validityPeriods",
  ]),
  dependencies: Object.freeze([
    "certificationDependencies",
    "dependencies",
  ]),
  controls: Object.freeze([
    "certificationControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "certificationGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedCertificationExceptions",
    "certificationExceptions",
    "authorizedExceptions",
  ]),
  improvementRequirements: Object.freeze([
    "certificationImprovementRequirements",
    "improvementRequirements",
  ]),
});

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const normalizeObject = (value) =>
  isObject(value) ? value : EMPTY_OBJECT;

const normalizeArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null) {
    return EMPTY_ARRAY;
  }

  return [value];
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

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key], visited);
  });

  return Object.freeze(value);
};

const normalizeIdentifier = (value, fallback) => {
  if (
    typeof value === "string" &&
    value.trim().length > 0
  ) {
    return value.trim();
  }

  if (
    typeof value === "number" &&
    Number.isFinite(value)
  ) {
    return String(value);
  }

  return fallback;
};

const resolveIntegrationIdentifier = (
  integration,
  fallback,
) =>
  normalizeIdentifier(
    integration.id ??
      integration.integrationId ??
      integration.identifier ??
      integration.key ??
      integration.name,
    fallback,
  );

const resolveDeclaredIntegrations = (source) => {
  const normalizedSource = normalizeObject(source);

  if (Array.isArray(normalizedSource.integrations)) {
    return normalizedSource.integrations;
  }

  if (
    isObject(normalizedSource.integrationRegistry) &&
    Array.isArray(
      normalizedSource.integrationRegistry.integrations,
    )
  ) {
    return normalizedSource.integrationRegistry.integrations;
  }

  if (
    isObject(normalizedSource.registry) &&
    Array.isArray(normalizedSource.registry.integrations)
  ) {
    return normalizedSource.registry.integrations;
  }

  return EMPTY_ARRAY;
};

const indexIntegrationsByIdentifier = (
  integrations,
  sourceName,
) =>
  normalizeArray(integrations).reduce(
    (index, integration, position) => {
      const normalizedIntegration =
        normalizeObject(integration);

      const identifier = resolveIntegrationIdentifier(
        normalizedIntegration,
        `${sourceName}-integration-${position + 1}`,
      );

      if (!index.has(identifier)) {
        index.set(identifier, normalizedIntegration);
      }

      return index;
    },
    new Map(),
  );

const buildIntegrationRegistry = ({
  metadata,
  configuration,
  policy,
}) => {
  const metadataIntegrations =
    resolveDeclaredIntegrations(metadata);

  const configurationIntegrations =
    resolveDeclaredIntegrations(configuration);

  const policyIntegrations =
    resolveDeclaredIntegrations(policy);

  const metadataIndex = indexIntegrationsByIdentifier(
    metadataIntegrations,
    "metadata",
  );

  const configurationIndex =
    indexIntegrationsByIdentifier(
      configurationIntegrations,
      "configuration",
    );

  const policyIndex = indexIntegrationsByIdentifier(
    policyIntegrations,
    "policy",
  );

  const identifiers = [];

  [
    ...metadataIndex.keys(),
    ...configurationIndex.keys(),
    ...policyIndex.keys(),
  ].forEach((identifier) => {
    if (!identifiers.includes(identifier)) {
      identifiers.push(identifier);
    }
  });

  return identifiers.map((identifier) => ({
    identifier,
    metadata:
      metadataIndex.get(identifier) ?? EMPTY_OBJECT,
    configuration:
      configurationIndex.get(identifier) ?? EMPTY_OBJECT,
    policy: policyIndex.get(identifier) ?? EMPTY_OBJECT,
  }));
};

const resolveCertificationSection = (source) => {
  const normalizedSource = normalizeObject(source);

  const candidates = [
    normalizedSource.certification,
    normalizedSource.integrationCertification,
    normalizedSource.certificationPolicy,
    normalizedSource.certificationConfiguration,
    normalizedSource.certificationMetadata,
  ];

  const section = candidates.find(isObject);

  return section ?? normalizedSource;
};

const buildCertificationSources = (integration) => [
  resolveCertificationSection(integration.metadata),
  resolveCertificationSection(integration.configuration),
  resolveCertificationSection(integration.policy),
];

const extractCollection = (sources, fieldNames) =>
  sources.flatMap((source) => {
    const normalizedSource = normalizeObject(source);

    const matchingField = fieldNames.find(
      (fieldName) =>
        normalizedSource[fieldName] !== undefined &&
        normalizedSource[fieldName] !== null,
    );

    if (!matchingField) {
      return EMPTY_ARRAY;
    }

    return normalizeArray(normalizedSource[matchingField]);
  });

const normalizeStatusValue = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  const normalizedValue = value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");

  return normalizedValue.length > 0
    ? normalizedValue
    : null;
};

const extractDeclaredStatusValues = (sources) =>
  sources.flatMap((source) => {
    const normalizedSource = normalizeObject(source);

    return [
      normalizedSource.certificationStatus,
      normalizedSource.status,
      normalizedSource.state,
      normalizedSource.certificationState,
    ]
      .map(normalizeStatusValue)
      .filter((value) => value !== null);
  });

const extractDeclaredCertifiedValues = (sources) =>
  sources
    .flatMap((source) => {
      const normalizedSource = normalizeObject(source);

      return [
        normalizedSource.certified,
        normalizedSource.isCertified,
        normalizedSource.certificationApproved,
        normalizedSource.certificationIssued,
      ];
    })
    .filter((value) => typeof value === "boolean");

const hasCertifiedStatus = (statusValues) =>
  statusValues.some((status) =>
    CERTIFIED_STATUS_VALUES.includes(status),
  );

const hasNotCertifiedStatus = (statusValues) =>
  statusValues.some((status) =>
    NOT_CERTIFIED_STATUS_VALUES.includes(status),
  );

const determineCertificationStatus = ({
  sources,
  requirements,
  criteria,
  evidence,
  controls,
  gaps,
}) => {
  const declaredStatuses =
    extractDeclaredStatusValues(sources);

  const declaredCertifiedValues =
    extractDeclaredCertifiedValues(sources);

  const hasExplicitCertified =
    declaredCertifiedValues.includes(true) ||
    hasCertifiedStatus(declaredStatuses);

  const hasExplicitNotCertified =
    declaredCertifiedValues.includes(false) ||
    hasNotCertifiedStatus(declaredStatuses);

  if (hasExplicitNotCertified || gaps.length > 0) {
    return CERTIFICATION_STATUS.NOT_CERTIFIED;
  }

  if (
    hasExplicitCertified &&
    requirements.length > 0 &&
    criteria.length > 0 &&
    evidence.length > 0 &&
    controls.length > 0
  ) {
    return CERTIFICATION_STATUS.CERTIFIED;
  }

  return CERTIFICATION_STATUS.INDETERMINATE;
};

const evaluateIntegrationCertification = (
  integration,
) => {
  const sources = buildCertificationSources(integration);

  const requirements = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.requirements,
  );

  const levels = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.levels,
  );

  const scopes = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.scopes,
  );

  const criteria = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.criteria,
  );

  const rules = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.rules,
  );

  const states = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.states,
  );

  const classifications = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.classifications,
  );

  const evidence = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.evidence,
  );

  const schemes = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.schemes,
  );

  const standards = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.standards,
  );

  const authorities = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.authorities,
  );

  const bodies = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.bodies,
  );

  const procedures = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.procedures,
  );

  const responsibilities = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.responsibilities,
  );

  const constraints = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.constraints,
  );

  const preconditions = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.preconditions,
  );

  const postconditions = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.postconditions,
  );

  const eligibilityCriteria = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.eligibilityCriteria,
  );

  const acceptanceCriteria = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.acceptanceCriteria,
  );

  const issuanceCriteria = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.issuanceCriteria,
  );

  const renewalCriteria = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.renewalCriteria,
  );

  const suspensionCriteria = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.suspensionCriteria,
  );

  const revocationCriteria = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.revocationCriteria,
  );

  const validityPeriods = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.validityPeriods,
  );

  const dependencies = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.dependencies,
  );

  const controls = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.controls,
  );

  const gaps = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.gaps,
  );

  const authorizedExceptions = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.authorizedExceptions,
  );

  const improvementRequirements = extractCollection(
    sources,
    CERTIFICATION_COLLECTION_FIELDS.improvementRequirements,
  );

  const status = determineCertificationStatus({
    sources,
    requirements,
    criteria,
    evidence,
    controls,
    gaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    certificationRequirements: requirements,
    certificationLevels: levels,
    certificationScopes: scopes,
    certificationCriteria: criteria,
    certificationRules: rules,
    certificationStates: states,
    certificationClassifications: classifications,
    certificationEvidence: evidence,
    certificationSchemes: schemes,
    certificationStandards: standards,
    certificationAuthorities: authorities,
    certificationBodies: bodies,
    certificationProcedures: procedures,
    certificationResponsibilities: responsibilities,
    certificationConstraints: constraints,
    certificationPreconditions: preconditions,
    certificationPostconditions: postconditions,
    certificationEligibilityCriteria:
      eligibilityCriteria,
    certificationAcceptanceCriteria:
      acceptanceCriteria,
    certificationIssuanceCriteria: issuanceCriteria,
    certificationRenewalCriteria: renewalCriteria,
    certificationSuspensionCriteria:
      suspensionCriteria,
    certificationRevocationCriteria:
      revocationCriteria,
    certificationValidityPeriods: validityPeriods,
    certificationDependencies: dependencies,
    certificationControls: controls,
    certificationGaps: gaps,
    authorizedCertificationExceptions:
      authorizedExceptions,
    certificationImprovementRequirements:
      improvementRequirements,
    declaredSources: {
      metadata: integration.metadata,
      configuration: integration.configuration,
      policy: integration.policy,
    },
  };
};

const selectIntegrationsByStatus = (
  evaluations,
  status,
) =>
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

const createEnterpriseIntegrationCertificationReport = ({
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
    evaluateIntegrationCertification,
  );

  return deepFreeze({
    reportType:
      "enterprise-integration-certification-report",
    domain: "integration",
    stage: "certification",
    statusModel: CERTIFICATION_STATUS,
    certifiedIntegrations: selectIntegrationsByStatus(
      evaluations,
      CERTIFICATION_STATUS.CERTIFIED,
    ),
    notCertifiedIntegrations: selectIntegrationsByStatus(
      evaluations,
      CERTIFICATION_STATUS.NOT_CERTIFIED,
    ),
    indeterminateCertificationIntegrations:
      selectIntegrationsByStatus(
        evaluations,
        CERTIFICATION_STATUS.INDETERMINATE,
      ),
    certificationRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "certificationRequirements",
      ),
    certificationLevels: aggregateEvaluationCollection(
      evaluations,
      "certificationLevels",
    ),
    certificationScopes: aggregateEvaluationCollection(
      evaluations,
      "certificationScopes",
    ),
    certificationCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "certificationCriteria",
      ),
    certificationRules: aggregateEvaluationCollection(
      evaluations,
      "certificationRules",
    ),
    certificationStates: aggregateEvaluationCollection(
      evaluations,
      "certificationStates",
    ),
    certificationClassifications:
      aggregateEvaluationCollection(
        evaluations,
        "certificationClassifications",
      ),
    certificationEvidence:
      aggregateEvaluationCollection(
        evaluations,
        "certificationEvidence",
      ),
    certificationSchemes:
      aggregateEvaluationCollection(
        evaluations,
        "certificationSchemes",
      ),
    certificationStandards:
      aggregateEvaluationCollection(
        evaluations,
        "certificationStandards",
      ),
    certificationAuthorities:
      aggregateEvaluationCollection(
        evaluations,
        "certificationAuthorities",
      ),
    certificationBodies:
      aggregateEvaluationCollection(
        evaluations,
        "certificationBodies",
      ),
    certificationProcedures:
      aggregateEvaluationCollection(
        evaluations,
        "certificationProcedures",
      ),
    certificationResponsibilities:
      aggregateEvaluationCollection(
        evaluations,
        "certificationResponsibilities",
      ),
    certificationConstraints:
      aggregateEvaluationCollection(
        evaluations,
        "certificationConstraints",
      ),
    certificationPreconditions:
      aggregateEvaluationCollection(
        evaluations,
        "certificationPreconditions",
      ),
    certificationPostconditions:
      aggregateEvaluationCollection(
        evaluations,
        "certificationPostconditions",
      ),
    certificationEligibilityCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "certificationEligibilityCriteria",
      ),
    certificationAcceptanceCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "certificationAcceptanceCriteria",
      ),
    certificationIssuanceCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "certificationIssuanceCriteria",
      ),
    certificationRenewalCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "certificationRenewalCriteria",
      ),
    certificationSuspensionCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "certificationSuspensionCriteria",
      ),
    certificationRevocationCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "certificationRevocationCriteria",
      ),
    certificationValidityPeriods:
      aggregateEvaluationCollection(
        evaluations,
        "certificationValidityPeriods",
      ),
    certificationDependencies:
      aggregateEvaluationCollection(
        evaluations,
        "certificationDependencies",
      ),
    certificationControls:
      aggregateEvaluationCollection(
        evaluations,
        "certificationControls",
      ),
    certificationGaps: aggregateEvaluationCollection(
      evaluations,
      "certificationGaps",
    ),
    authorizedCertificationExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedCertificationExceptions",
      ),
    certificationImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "certificationImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationCertificationStage {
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
    return createEnterpriseIntegrationCertificationReport({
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
    return createEnterpriseIntegrationCertificationReport({
      metadata: deepFreeze(
        normalizeObject(metadata),
      ),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(
        normalizeObject(policy),
      ),
    });
  }
}