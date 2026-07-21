const AUTHENTICATION_STATUS = Object.freeze({
  AUTHENTICATED: "authenticated",
  NOT_AUTHENTICATED: "not-authenticated",
  INDETERMINATE: "indeterminate",
});

const AUTHENTICATION_COLLECTIONS = Object.freeze({
  authenticationRequirements: Object.freeze([
    "authenticationRequirements",
    "requirements",
  ]),
  authenticationLevels: Object.freeze([
    "authenticationLevels",
    "levels",
  ]),
  authenticationScopes: Object.freeze([
    "authenticationScopes",
    "scopes",
  ]),
  authenticationCriteria: Object.freeze([
    "authenticationCriteria",
    "criteria",
  ]),
  authenticationRules: Object.freeze([
    "authenticationRules",
    "rules",
  ]),
  authenticationStates: Object.freeze([
    "authenticationStates",
    "states",
  ]),
  authenticationClassifications: Object.freeze([
    "authenticationClassifications",
    "classifications",
  ]),
  authenticationEvidence: Object.freeze([
    "authenticationEvidence",
    "evidence",
    "evidences",
  ]),
  authenticationSchemes: Object.freeze([
    "authenticationSchemes",
    "schemes",
  ]),
  authenticationModels: Object.freeze([
    "authenticationModels",
    "models",
  ]),
  authenticationMethods: Object.freeze([
    "authenticationMethods",
    "methods",
  ]),
  authenticationMechanisms: Object.freeze([
    "authenticationMechanisms",
    "mechanisms",
  ]),
  authenticationFactors: Object.freeze([
    "authenticationFactors",
    "factors",
  ]),
  authenticationAuthorities: Object.freeze([
    "authenticationAuthorities",
    "authorities",
  ]),
  identityProviders: Object.freeze([
    "identityProviders",
    "providers",
  ]),
  authenticatableSubjects: Object.freeze([
    "authenticatableSubjects",
    "subjects",
  ]),
  identities: Object.freeze([
    "identities",
    "declaredIdentities",
  ]),
  credentials: Object.freeze([
    "credentials",
    "declaredCredentials",
  ]),
  authenticationProcedures: Object.freeze([
    "authenticationProcedures",
    "procedures",
  ]),
  authenticationResponsibilities: Object.freeze([
    "authenticationResponsibilities",
    "responsibilities",
  ]),
  authenticationConstraints: Object.freeze([
    "authenticationConstraints",
    "constraints",
  ]),
  authenticationPreconditions: Object.freeze([
    "authenticationPreconditions",
    "preconditions",
  ]),
  authenticationPostconditions: Object.freeze([
    "authenticationPostconditions",
    "postconditions",
  ]),
  eligibilityCriteria: Object.freeze([
    "eligibilityCriteria",
  ]),
  acceptanceCriteria: Object.freeze([
    "acceptanceCriteria",
  ]),
  authenticationExecutionCriteria: Object.freeze([
    "authenticationExecutionCriteria",
    "authenticationCriteria",
  ]),
  maintenanceCriteria: Object.freeze([
    "maintenanceCriteria",
  ]),
  renewalCriteria: Object.freeze([
    "renewalCriteria",
  ]),
  suspensionCriteria: Object.freeze([
    "suspensionCriteria",
  ]),
  revocationCriteria: Object.freeze([
    "revocationCriteria",
  ]),
  validityPeriods: Object.freeze([
    "validityPeriods",
    "validity",
  ]),
  authenticationDependencies: Object.freeze([
    "authenticationDependencies",
    "dependencies",
  ]),
  authenticationControls: Object.freeze([
    "authenticationControls",
    "controls",
  ]),
  authenticationGaps: Object.freeze([
    "authenticationGaps",
    "gaps",
  ]),
  authorizedAuthenticationExceptions: Object.freeze([
    "authorizedAuthenticationExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  authenticationImprovementRequirements: Object.freeze([
    "authenticationImprovementRequirements",
    "improvementRequirements",
  ]),
});

const POSITIVE_STATUS_VALUES = Object.freeze(
  new Set([
    "authenticated",
    "authentication-approved",
    "authentication-complete",
    "authentication-compliant",
    "approved",
    "complete",
    "compliant",
    "enabled",
    "valid",
    "verified",
    "true",
  ]),
);

const NEGATIVE_STATUS_VALUES = Object.freeze(
  new Set([
    "not-authenticated",
    "unauthenticated",
    "authentication-denied",
    "authentication-failed",
    "authentication-rejected",
    "denied",
    "disabled",
    "failed",
    "invalid",
    "rejected",
    "revoked",
    "suspended",
    "false",
  ]),
);

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const toArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
};

const normalizeText = (value) =>
  typeof value === "string"
    ? value.trim().toLowerCase().replaceAll("_", "-").replaceAll(" ", "-")
    : "";

const cloneDeclarativeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeclarativeValue);
  }

  if (isObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        cloneDeclarativeValue(item),
      ]),
    );
  }

  return value;
};

const deepFreeze = (value, visited = new WeakSet()) => {
  if (
    value === null ||
    typeof value !== "object" ||
    visited.has(value)
  ) {
    return value;
  }

  visited.add(value);

  for (const property of Reflect.ownKeys(value)) {
    deepFreeze(value[property], visited);
  }

  return Object.freeze(value);
};

const stableSerialize = (value) => {
  if (value === null) {
    return "null";
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(",")}]`;
  }

  if (isObject(value)) {
    return `{${Object.keys(value)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableSerialize(value[key])}`,
      )
      .join(",")}}`;
  }

  return JSON.stringify(value);
};

const uniqueDeclarativeValues = (values) => {
  const uniqueValues = new Map();

  for (const value of values) {
    const clonedValue = cloneDeclarativeValue(value);
    const serializedValue = stableSerialize(clonedValue);

    if (!uniqueValues.has(serializedValue)) {
      uniqueValues.set(serializedValue, clonedValue);
    }
  }

  return [...uniqueValues.values()];
};

const getAuthenticationSection = (source) => {
  if (!isObject(source)) {
    return {};
  }

  if (isObject(source.authentication)) {
    return source.authentication;
  }

  if (isObject(source.integrationAuthentication)) {
    return source.integrationAuthentication;
  }

  return source;
};

const getIntegrations = (source) => {
  if (!isObject(source)) {
    return [];
  }

  const candidates = [
    source.integrations,
    source.integrationDefinitions,
    source.integrationRegistry,
    source.items,
  ];

  const collection = candidates.find(Array.isArray);

  return collection ?? [];
};

const getIntegrationIdentifier = (integration, index) => {
  const candidates = [
    integration?.id,
    integration?.integrationId,
    integration?.key,
    integration?.name,
    integration?.code,
  ];

  const identifier = candidates.find(
    (candidate) =>
      typeof candidate === "string" ||
      typeof candidate === "number",
  );

  return identifier !== undefined
    ? String(identifier)
    : `integration-${index + 1}`;
};

const createIntegrationMap = (source) =>
  new Map(
    getIntegrations(source).map((integration, index) => [
      getIntegrationIdentifier(integration, index),
      integration,
    ]),
  );

const collectIntegrationIdentifiers = (...maps) =>
  [...new Set(maps.flatMap((map) => [...map.keys()]))].sort((left, right) =>
    left.localeCompare(right),
  );

const readFirstDeclaredValue = (sources, paths) => {
  for (const source of sources) {
    const authentication = getAuthenticationSection(source);

    for (const path of paths) {
      if (
        Object.prototype.hasOwnProperty.call(authentication, path) &&
        authentication[path] !== undefined
      ) {
        return authentication[path];
      }

      if (
        isObject(source) &&
        Object.prototype.hasOwnProperty.call(source, path) &&
        source[path] !== undefined
      ) {
        return source[path];
      }
    }
  }

  return undefined;
};

const collectDeclaredValues = (sources, paths) => {
  const values = [];

  for (const source of sources) {
    if (!isObject(source)) {
      continue;
    }

    const authentication = getAuthenticationSection(source);

    for (const path of paths) {
      if (
        Object.prototype.hasOwnProperty.call(authentication, path) &&
        authentication[path] !== undefined
      ) {
        values.push(...toArray(authentication[path]));
      }

      if (
        authentication !== source &&
        Object.prototype.hasOwnProperty.call(source, path) &&
        source[path] !== undefined
      ) {
        values.push(...toArray(source[path]));
      }
    }
  }

  return uniqueDeclarativeValues(values);
};

const determineAuthenticationStatus = (sources) => {
  const explicitStatus = readFirstDeclaredValue(sources, [
    "authenticationStatus",
    "status",
    "state",
    "result",
  ]);

  if (typeof explicitStatus === "boolean") {
    return explicitStatus
      ? AUTHENTICATION_STATUS.AUTHENTICATED
      : AUTHENTICATION_STATUS.NOT_AUTHENTICATED;
  }

  const normalizedStatus = normalizeText(explicitStatus);

  if (POSITIVE_STATUS_VALUES.has(normalizedStatus)) {
    return AUTHENTICATION_STATUS.AUTHENTICATED;
  }

  if (NEGATIVE_STATUS_VALUES.has(normalizedStatus)) {
    return AUTHENTICATION_STATUS.NOT_AUTHENTICATED;
  }

  const explicitAuthenticated = readFirstDeclaredValue(sources, [
    "authenticated",
    "isAuthenticated",
    "authenticationSatisfied",
    "authenticationApproved",
  ]);

  if (explicitAuthenticated === true) {
    return AUTHENTICATION_STATUS.AUTHENTICATED;
  }

  if (explicitAuthenticated === false) {
    return AUTHENTICATION_STATUS.NOT_AUTHENTICATED;
  }

  return AUTHENTICATION_STATUS.INDETERMINATE;
};

const buildAuthenticationDeclaration = (sources) =>
  Object.fromEntries(
    Object.entries(AUTHENTICATION_COLLECTIONS).map(
      ([reportProperty, sourceProperties]) => [
        reportProperty,
        collectDeclaredValues(sources, sourceProperties),
      ],
    ),
  );

const buildIntegrationAuthenticationAssessment = ({
  integrationId,
  metadata,
  configuration,
  policy,
}) => {
  const sources = [metadata, configuration, policy].filter(isObject);
  const declaration = buildAuthenticationDeclaration(sources);

  return {
    integrationId,
    authenticationStatus: determineAuthenticationStatus(sources),
    declaration,
    sources: {
      metadataDeclared: isObject(metadata),
      configurationDeclared: isObject(configuration),
      policyDeclared: isObject(policy),
    },
  };
};

const aggregateDeclarations = (assessments) =>
  Object.fromEntries(
    Object.keys(AUTHENTICATION_COLLECTIONS).map((property) => [
      property,
      uniqueDeclarativeValues(
        assessments.flatMap(
          (assessment) => assessment.declaration[property],
        ),
      ),
    ]),
  );

export const AIEnterprisePipelineIntegrationAuthenticationStage = ({
  metadata = {},
  configuration = {},
  policy = {},
} = {}) => {
  const metadataIntegrations = createIntegrationMap(metadata);
  const configurationIntegrations = createIntegrationMap(configuration);
  const policyIntegrations = createIntegrationMap(policy);

  const integrationIdentifiers = collectIntegrationIdentifiers(
    metadataIntegrations,
    configurationIntegrations,
    policyIntegrations,
  );

  const assessments = integrationIdentifiers.map((integrationId) =>
    buildIntegrationAuthenticationAssessment({
      integrationId,
      metadata: metadataIntegrations.get(integrationId),
      configuration: configurationIntegrations.get(integrationId),
      policy: policyIntegrations.get(integrationId),
    }),
  );

  const authenticatedIntegrations = assessments.filter(
    ({ authenticationStatus }) =>
      authenticationStatus === AUTHENTICATION_STATUS.AUTHENTICATED,
  );

  const notAuthenticatedIntegrations = assessments.filter(
    ({ authenticationStatus }) =>
      authenticationStatus === AUTHENTICATION_STATUS.NOT_AUTHENTICATED,
  );

  const indeterminateAuthenticationIntegrations = assessments.filter(
    ({ authenticationStatus }) =>
      authenticationStatus === AUTHENTICATION_STATUS.INDETERMINATE,
  );

  const report = {
    reportType: "enterprise-integration-authentication-report",
    stage: "integration-authentication",
    domain: "integration",
    deterministic: true,
    immutable: true,
    inputScope: Object.freeze([
      "metadata",
      "configuration",
      "policy",
    ]),
    summary: {
      totalIntegrations: assessments.length,
      authenticatedIntegrations: authenticatedIntegrations.length,
      notAuthenticatedIntegrations: notAuthenticatedIntegrations.length,
      indeterminateAuthenticationIntegrations:
        indeterminateAuthenticationIntegrations.length,
    },
    authenticatedIntegrations,
    notAuthenticatedIntegrations,
    indeterminateAuthenticationIntegrations,
    declarations: aggregateDeclarations(assessments),
    assessments,
  };

  return deepFreeze(report);
};