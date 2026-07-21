/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Authorization Stage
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

const AUTHORIZATION_STATUS = Object.freeze({
  AUTHORIZED: "authorized",
  NOT_AUTHORIZED: "not-authorized",
  INDETERMINATE: "indeterminate",
});

const AUTHORIZATION_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const AUTHORIZATION_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "authorizationRequirements",
    "requirements",
  ]),
  levels: Object.freeze([
    "authorizationLevels",
    "levels",
  ]),
  scopes: Object.freeze([
    "authorizationScopes",
    "scopes",
  ]),
  criteria: Object.freeze([
    "authorizationCriteria",
    "criteria",
  ]),
  rules: Object.freeze([
    "authorizationRules",
    "rules",
  ]),
  states: Object.freeze([
    "authorizationStates",
    "states",
  ]),
  classifications: Object.freeze([
    "authorizationClassifications",
    "classifications",
  ]),
  evidence: Object.freeze([
    "authorizationEvidence",
    "evidence",
  ]),
  schemes: Object.freeze([
    "authorizationSchemes",
    "schemes",
  ]),
  models: Object.freeze([
    "authorizationModels",
    "models",
  ]),
  authorities: Object.freeze([
    "authorizationAuthorities",
    "authorities",
  ]),
  authorizingSubjects: Object.freeze([
    "authorizingSubjects",
    "authorizationSubjects",
    "approvers",
  ]),
  procedures: Object.freeze([
    "authorizationProcedures",
    "procedures",
  ]),
  responsibilities: Object.freeze([
    "authorizationResponsibilities",
    "responsibilities",
  ]),
  roles: Object.freeze([
    "authorizationRoles",
    "roles",
  ]),
  permissions: Object.freeze([
    "permissions",
    "declaredPermissions",
    "authorizationPermissions",
  ]),
  privileges: Object.freeze([
    "privileges",
    "declaredPrivileges",
    "authorizationPrivileges",
  ]),
  constraints: Object.freeze([
    "authorizationConstraints",
    "constraints",
  ]),
  preconditions: Object.freeze([
    "authorizationPreconditions",
    "preconditions",
  ]),
  postconditions: Object.freeze([
    "authorizationPostconditions",
    "postconditions",
  ]),
  eligibilityCriteria: Object.freeze([
    "authorizationEligibilityCriteria",
    "eligibilityCriteria",
  ]),
  acceptanceCriteria: Object.freeze([
    "authorizationAcceptanceCriteria",
    "acceptanceCriteria",
  ]),
  grantCriteria: Object.freeze([
    "authorizationGrantCriteria",
    "grantCriteria",
    "concessionCriteria",
  ]),
  maintenanceCriteria: Object.freeze([
    "authorizationMaintenanceCriteria",
    "maintenanceCriteria",
  ]),
  renewalCriteria: Object.freeze([
    "authorizationRenewalCriteria",
    "renewalCriteria",
  ]),
  suspensionCriteria: Object.freeze([
    "authorizationSuspensionCriteria",
    "suspensionCriteria",
  ]),
  revocationCriteria: Object.freeze([
    "authorizationRevocationCriteria",
    "revocationCriteria",
  ]),
  validityPeriods: Object.freeze([
    "authorizationValidityPeriods",
    "validityPeriods",
  ]),
  dependencies: Object.freeze([
    "authorizationDependencies",
    "relevantAuthorizationDependencies",
    "dependencies",
  ]),
  controls: Object.freeze([
    "authorizationControls",
    "controls",
  ]),
  gaps: Object.freeze([
    "authorizationGaps",
    "gaps",
  ]),
  authorizedExceptions: Object.freeze([
    "authorizedAuthorizationExceptions",
    "authorizationExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  improvementRequirements: Object.freeze([
    "authorizationImprovementRequirements",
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

const normalizeStatusValue = (value) =>
  typeof value === "string"
    ? value
        .trim()
        .toLowerCase()
        .replaceAll("_", "-")
        .replaceAll(" ", "-")
    : undefined;

const selectFirstDefinedValue = (source, candidateFields) => {
  for (const field of candidateFields) {
    if (source[field] !== undefined && source[field] !== null) {
      return source[field];
    }
  }

  return undefined;
};

const readAuthorizationSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.authorization,
    source.integrationAuthorization,
    source.integration?.authorization,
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

    const authorizationValue = selectFirstDefinedValue(
      readAuthorizationSection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(authorizationValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const authorizationSection =
      readAuthorizationSection(source);

    const candidates = [authorizationSection, source];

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
    "authorizationStatus",
    "status",
    "classification",
  ];

  for (const source of sources) {
    const candidates = [
      readAuthorizationSection(source),
      source,
    ];

    for (const candidate of candidates) {
      const declaredStatus = normalizeStatusValue(
        selectFirstDefinedValue(candidate, statusFields),
      );

      if (!declaredStatus) {
        continue;
      }

      if (
        [
          "authorized",
          "authorised",
          "approved",
          "granted",
          "permitted",
          "eligible",
          "accepted",
          "active",
          "valid",
          "compliant",
        ].includes(declaredStatus)
      ) {
        return AUTHORIZATION_STATUS.AUTHORIZED;
      }

      if (
        [
          "not-authorized",
          "not-authorised",
          "unauthorized",
          "unauthorised",
          "denied",
          "rejected",
          "not-granted",
          "not-permitted",
          "ineligible",
          "suspended",
          "revoked",
          "expired",
          "invalid",
          "not-compliant",
        ].includes(declaredStatus)
      ) {
        return AUTHORIZATION_STATUS.NOT_AUTHORIZED;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "undefined",
          "pending",
          "not-assessed",
          "not-evaluated",
          "not-declared",
        ].includes(declaredStatus)
      ) {
        return AUTHORIZATION_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineAuthorizationStatus = ({
  sources,
  requirements,
  rules,
  evidence,
  authorizingSubjects,
  roles,
  permissions,
  privileges,
  grantCriteria,
  controls,
  gaps,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredAuthorized = extractDeclaredBoolean(sources, [
    "authorized",
    "authorised",
    "isAuthorized",
    "isAuthorised",
    "authorizationGranted",
    "authorizationApproved",
    "meetsAuthorizationRequirements",
  ]);

  if (declaredAuthorized === true) {
    return AUTHORIZATION_STATUS.AUTHORIZED;
  }

  if (declaredAuthorized === false) {
    return AUTHORIZATION_STATUS.NOT_AUTHORIZED;
  }

  if (gaps.length > 0) {
    return AUTHORIZATION_STATUS.NOT_AUTHORIZED;
  }

  const hasAuthorizationDefinition =
    rules.length > 0 ||
    authorizingSubjects.length > 0 ||
    roles.length > 0 ||
    permissions.length > 0 ||
    privileges.length > 0 ||
    grantCriteria.length > 0 ||
    controls.length > 0;

  if (
    requirements.length > 0 &&
    evidence.length > 0 &&
    hasAuthorizationDefinition
  ) {
    return AUTHORIZATION_STATUS.AUTHORIZED;
  }

  return AUTHORIZATION_STATUS.INDETERMINATE;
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

const evaluateIntegrationAuthorization = (integration) => {
  const sources = AUTHORIZATION_SOURCE_NAMES.map(
    (sourceName) => integration[sourceName] ?? EMPTY_OBJECT,
  );

  const authorizationRequirements = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.requirements,
  );

  const authorizationLevels = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.levels,
  );

  const authorizationScopes = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.scopes,
  );

  const authorizationCriteria = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.criteria,
  );

  const authorizationRules = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.rules,
  );

  const authorizationStates = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.states,
  );

  const authorizationClassifications = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.classifications,
  );

  const authorizationEvidence = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.evidence,
  );

  const authorizationSchemes = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.schemes,
  );

  const authorizationModels = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.models,
  );

  const authorizationAuthorities = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.authorities,
  );

  const authorizingSubjects = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.authorizingSubjects,
  );

  const authorizationProcedures = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.procedures,
  );

  const authorizationResponsibilities = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.responsibilities,
  );

  const authorizationRoles = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.roles,
  );

  const permissions = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.permissions,
  );

  const privileges = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.privileges,
  );

  const authorizationConstraints = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.constraints,
  );

  const authorizationPreconditions = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.preconditions,
  );

  const authorizationPostconditions = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.postconditions,
  );

  const authorizationEligibilityCriteria =
    extractCollection(
      sources,
      AUTHORIZATION_COLLECTION_FIELDS.eligibilityCriteria,
    );

  const authorizationAcceptanceCriteria =
    extractCollection(
      sources,
      AUTHORIZATION_COLLECTION_FIELDS.acceptanceCriteria,
    );

  const authorizationGrantCriteria = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.grantCriteria,
  );

  const authorizationMaintenanceCriteria =
    extractCollection(
      sources,
      AUTHORIZATION_COLLECTION_FIELDS.maintenanceCriteria,
    );

  const authorizationRenewalCriteria = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.renewalCriteria,
  );

  const authorizationSuspensionCriteria =
    extractCollection(
      sources,
      AUTHORIZATION_COLLECTION_FIELDS.suspensionCriteria,
    );

  const authorizationRevocationCriteria =
    extractCollection(
      sources,
      AUTHORIZATION_COLLECTION_FIELDS.revocationCriteria,
    );

  const authorizationValidityPeriods = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.validityPeriods,
  );

  const authorizationDependencies = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.dependencies,
  );

  const authorizationControls = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.controls,
  );

  const authorizationGaps = extractCollection(
    sources,
    AUTHORIZATION_COLLECTION_FIELDS.gaps,
  );

  const authorizedAuthorizationExceptions =
    extractCollection(
      sources,
      AUTHORIZATION_COLLECTION_FIELDS.authorizedExceptions,
    );

  const authorizationImprovementRequirements =
    extractCollection(
      sources,
      AUTHORIZATION_COLLECTION_FIELDS.improvementRequirements,
    );

  const status = determineAuthorizationStatus({
    sources,
    requirements: authorizationRequirements,
    rules: authorizationRules,
    evidence: authorizationEvidence,
    authorizingSubjects,
    roles: authorizationRoles,
    permissions,
    privileges,
    grantCriteria: authorizationGrantCriteria,
    controls: authorizationControls,
    gaps: authorizationGaps,
  });

  return {
    integrationId: integration.identifier,
    status,
    authorizationRequirements,
    authorizationLevels,
    authorizationScopes,
    authorizationCriteria,
    authorizationRules,
    authorizationStates,
    authorizationClassifications,
    authorizationEvidence,
    authorizationSchemes,
    authorizationModels,
    authorizationAuthorities,
    authorizingSubjects,
    authorizationProcedures,
    authorizationResponsibilities,
    authorizationRoles,
    permissions,
    privileges,
    authorizationConstraints,
    authorizationPreconditions,
    authorizationPostconditions,
    authorizationEligibilityCriteria,
    authorizationAcceptanceCriteria,
    authorizationGrantCriteria,
    authorizationMaintenanceCriteria,
    authorizationRenewalCriteria,
    authorizationSuspensionCriteria,
    authorizationRevocationCriteria,
    authorizationValidityPeriods,
    authorizationDependencies,
    authorizationControls,
    authorizationGaps,
    authorizedAuthorizationExceptions,
    authorizationImprovementRequirements,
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

const createEnterpriseIntegrationAuthorizationReport = ({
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
    evaluateIntegrationAuthorization,
  );

  const authorizedIntegrations = selectIntegrationsByStatus(
    evaluations,
    AUTHORIZATION_STATUS.AUTHORIZED,
  );

  const notAuthorizedIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      AUTHORIZATION_STATUS.NOT_AUTHORIZED,
    );

  const indeterminateAuthorizationIntegrations =
    selectIntegrationsByStatus(
      evaluations,
      AUTHORIZATION_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType:
      "enterprise-integration-authorization-report",
    domain: "integration",
    stage: "authorization",
    deterministic: true,
    immutable: true,
    evaluatedIntegrationCount: evaluations.length,
    authorizedIntegrationCount:
      authorizedIntegrations.length,
    notAuthorizedIntegrationCount:
      notAuthorizedIntegrations.length,
    indeterminateAuthorizationIntegrationCount:
      indeterminateAuthorizationIntegrations.length,
    authorizedIntegrations,
    notAuthorizedIntegrations,
    indeterminateAuthorizationIntegrations,
    authorizationRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationRequirements",
      ),
    authorizationLevels: aggregateEvaluationCollection(
      evaluations,
      "authorizationLevels",
    ),
    authorizationScopes: aggregateEvaluationCollection(
      evaluations,
      "authorizationScopes",
    ),
    authorizationCriteria: aggregateEvaluationCollection(
      evaluations,
      "authorizationCriteria",
    ),
    authorizationRules: aggregateEvaluationCollection(
      evaluations,
      "authorizationRules",
    ),
    authorizationStates: aggregateEvaluationCollection(
      evaluations,
      "authorizationStates",
    ),
    authorizationClassifications:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationClassifications",
      ),
    authorizationEvidence: aggregateEvaluationCollection(
      evaluations,
      "authorizationEvidence",
    ),
    authorizationSchemes: aggregateEvaluationCollection(
      evaluations,
      "authorizationSchemes",
    ),
    authorizationModels: aggregateEvaluationCollection(
      evaluations,
      "authorizationModels",
    ),
    authorizationAuthorities:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationAuthorities",
      ),
    authorizingSubjects: aggregateEvaluationCollection(
      evaluations,
      "authorizingSubjects",
    ),
    authorizationProcedures:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationProcedures",
      ),
    authorizationResponsibilities:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationResponsibilities",
      ),
    authorizationRoles: aggregateEvaluationCollection(
      evaluations,
      "authorizationRoles",
    ),
    permissions: aggregateEvaluationCollection(
      evaluations,
      "permissions",
    ),
    privileges: aggregateEvaluationCollection(
      evaluations,
      "privileges",
    ),
    authorizationConstraints:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationConstraints",
      ),
    authorizationPreconditions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationPreconditions",
      ),
    authorizationPostconditions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationPostconditions",
      ),
    authorizationEligibilityCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationEligibilityCriteria",
      ),
    authorizationAcceptanceCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationAcceptanceCriteria",
      ),
    authorizationGrantCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationGrantCriteria",
      ),
    authorizationMaintenanceCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationMaintenanceCriteria",
      ),
    authorizationRenewalCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationRenewalCriteria",
      ),
    authorizationSuspensionCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationSuspensionCriteria",
      ),
    authorizationRevocationCriteria:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationRevocationCriteria",
      ),
    authorizationValidityPeriods:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationValidityPeriods",
      ),
    authorizationDependencies:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationDependencies",
      ),
    authorizationControls:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationControls",
      ),
    authorizationGaps: aggregateEvaluationCollection(
      evaluations,
      "authorizationGaps",
    ),
    authorizedAuthorizationExceptions:
      aggregateEvaluationCollection(
        evaluations,
        "authorizedAuthorizationExceptions",
      ),
    authorizationImprovementRequirements:
      aggregateEvaluationCollection(
        evaluations,
        "authorizationImprovementRequirements",
      ),
    integrationEvaluations: evaluations,
    declaredInput: {
      metadata,
      configuration,
      policy,
    },
  });
};

export class AIEnterprisePipelineIntegrationAuthorizationStage {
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
    return createEnterpriseIntegrationAuthorizationReport({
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
    return createEnterpriseIntegrationAuthorizationReport({
      metadata: deepFreeze(normalizeObject(metadata)),
      configuration: deepFreeze(
        normalizeObject(configuration),
      ),
      policy: deepFreeze(normalizeObject(policy)),
    });
  }
}