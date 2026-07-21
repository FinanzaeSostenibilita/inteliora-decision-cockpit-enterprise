/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline Integration Identity Stage
 *
 * Declarative, deterministic, immutable and side-effect-free evaluation
 * of the identity posture defined for Enterprise integrations.
 *
 * This stage consumes exclusively:
 * - metadata;
 * - configuration;
 * - policy.
 *
 * It does not access runtime systems, identity providers, directories,
 * access-management systems, external services or operational data.
 */

const STAGE_ID = "enterprise.pipeline.integration.identity";
const STAGE_NAME = "AIEnterprisePipelineIntegrationIdentityStage";
const STAGE_VERSION = "1.0.0";
const REPORT_TYPE = "ENTERPRISE_INTEGRATION_IDENTITY_REPORT";

const IDENTITY_SECTION_DEFINITIONS = Object.freeze({
  identityRequirements: Object.freeze([
    "identityRequirements",
    "requirements",
  ]),
  identityLevels: Object.freeze([
    "identityLevels",
    "levels",
  ]),
  identityScopes: Object.freeze([
    "identityScopes",
    "scopes",
  ]),
  identityCriteria: Object.freeze([
    "identityCriteria",
    "criteria",
  ]),
  identityRules: Object.freeze([
    "identityRules",
    "rules",
  ]),
  identityStates: Object.freeze([
    "identityStates",
    "states",
  ]),
  identityClassifications: Object.freeze([
    "identityClassifications",
    "classifications",
  ]),
  identityEvidence: Object.freeze([
    "identityEvidence",
    "evidence",
    "evidences",
  ]),
  identitySchemas: Object.freeze([
    "identitySchemas",
    "schemas",
  ]),
  identityModels: Object.freeze([
    "identityModels",
    "models",
  ]),
  identityTypes: Object.freeze([
    "identityTypes",
    "types",
  ]),
  identifiers: Object.freeze([
    "identifiers",
    "identityIdentifiers",
  ]),
  namespaces: Object.freeze([
    "namespaces",
    "identityNamespaces",
  ]),
  identityDomains: Object.freeze([
    "identityDomains",
    "domains",
  ]),
  identityAuthorities: Object.freeze([
    "identityAuthorities",
    "authorities",
  ]),
  identityProviders: Object.freeze([
    "identityProviders",
    "providers",
  ]),
  identitySources: Object.freeze([
    "identitySources",
    "sources",
  ]),
  identifiableSubjects: Object.freeze([
    "identifiableSubjects",
    "subjects",
  ]),
  humanIdentities: Object.freeze([
    "humanIdentities",
    "humanIdentity",
  ]),
  technicalIdentities: Object.freeze([
    "technicalIdentities",
    "technicalIdentity",
  ]),
  applicationIdentities: Object.freeze([
    "applicationIdentities",
    "applicationIdentity",
  ]),
  serviceIdentities: Object.freeze([
    "serviceIdentities",
    "serviceIdentity",
  ]),
  machineIdentities: Object.freeze([
    "machineIdentities",
    "machineIdentity",
  ]),
  federatedIdentities: Object.freeze([
    "federatedIdentities",
    "federatedIdentity",
  ]),
  externalIdentities: Object.freeze([
    "externalIdentities",
    "externalIdentity",
  ]),
  identityAttributes: Object.freeze([
    "identityAttributes",
    "attributes",
  ]),
  identityClaims: Object.freeze([
    "identityClaims",
    "claims",
  ]),
  credentialReferences: Object.freeze([
    "credentialReferences",
    "credentials",
    "credentialRefs",
  ]),
  identityRelationships: Object.freeze([
    "identityRelationships",
    "relationships",
  ]),
  identityMappings: Object.freeze([
    "identityMappings",
    "mappings",
  ]),
  identityCorrelations: Object.freeze([
    "identityCorrelations",
    "correlations",
  ]),
  identityProcedures: Object.freeze([
    "identityProcedures",
    "procedures",
  ]),
  identityResponsibilities: Object.freeze([
    "identityResponsibilities",
    "responsibilities",
  ]),
  identityOwnership: Object.freeze([
    "identityOwnership",
    "ownership",
    "owners",
  ]),
  identityConstraints: Object.freeze([
    "identityConstraints",
    "constraints",
  ]),
  identityPreconditions: Object.freeze([
    "identityPreconditions",
    "preconditions",
  ]),
  identityPostconditions: Object.freeze([
    "identityPostconditions",
    "postconditions",
  ]),
  uniquenessCriteria: Object.freeze([
    "uniquenessCriteria",
    "identityUniquenessCriteria",
  ]),
  completenessCriteria: Object.freeze([
    "completenessCriteria",
    "identityCompletenessCriteria",
  ]),
  consistencyCriteria: Object.freeze([
    "consistencyCriteria",
    "identityConsistencyCriteria",
  ]),
  validityCriteria: Object.freeze([
    "validityCriteria",
    "identityValidityCriteria",
  ]),
  eligibilityCriteria: Object.freeze([
    "eligibilityCriteria",
    "identityEligibilityCriteria",
  ]),
  acceptanceCriteria: Object.freeze([
    "acceptanceCriteria",
    "identityAcceptanceCriteria",
  ]),
  provisioningCriteria: Object.freeze([
    "provisioningCriteria",
    "identityProvisioningCriteria",
  ]),
  maintenanceCriteria: Object.freeze([
    "maintenanceCriteria",
    "identityMaintenanceCriteria",
  ]),
  updateCriteria: Object.freeze([
    "updateCriteria",
    "identityUpdateCriteria",
  ]),
  reconciliationCriteria: Object.freeze([
    "reconciliationCriteria",
    "identityReconciliationCriteria",
  ]),
  suspensionCriteria: Object.freeze([
    "suspensionCriteria",
    "identitySuspensionCriteria",
  ]),
  disablementCriteria: Object.freeze([
    "disablementCriteria",
    "identityDisablementCriteria",
    "disablingCriteria",
  ]),
  revocationCriteria: Object.freeze([
    "revocationCriteria",
    "identityRevocationCriteria",
  ]),
  deprovisioningCriteria: Object.freeze([
    "deprovisioningCriteria",
    "identityDeprovisioningCriteria",
  ]),
  validityPeriods: Object.freeze([
    "validityPeriods",
    "identityValidityPeriods",
  ]),
  identityDependencies: Object.freeze([
    "identityDependencies",
    "dependencies",
  ]),
  identityControls: Object.freeze([
    "identityControls",
    "controls",
  ]),
  identityGaps: Object.freeze([
    "identityGaps",
    "gaps",
  ]),
  authorizedIdentityExceptions: Object.freeze([
    "authorizedIdentityExceptions",
    "identityExceptions",
    "exceptions",
  ]),
  identityImprovementRequirements: Object.freeze([
    "identityImprovementRequirements",
    "improvementRequirements",
    "improvements",
  ]),
});

const IDENTITY_CONTAINER_KEYS = Object.freeze([
  "identity",
  "identities",
  "identityManagement",
  "identityDefinition",
  "integrationIdentity",
]);

const INTEGRATION_COLLECTION_KEYS = Object.freeze([
  "integrations",
  "integrationDefinitions",
  "integrationRegistry",
  "registeredIntegrations",
  "items",
]);

const IDENTIFIER_KEYS = Object.freeze([
  "integrationId",
  "id",
  "key",
  "code",
  "name",
]);

const DEFINED_STATUS_VALUES = Object.freeze([
  "defined",
  "declared",
  "configured",
  "enabled",
  "available",
  "active",
  "complete",
  "compliant",
  "valid",
]);

const UNDEFINED_STATUS_VALUES = Object.freeze([
  "undefined",
  "not-defined",
  "not_defined",
  "missing",
  "absent",
  "disabled",
  "none",
  "not-configured",
  "not_configured",
]);

const INDETERMINATE_STATUS_VALUES = Object.freeze([
  "indeterminate",
  "unknown",
  "undetermined",
  "pending",
  "partial",
  "incomplete",
  "not-assessed",
  "not_assessed",
]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const isMeaningfulValue = (value) => {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.some(isMeaningfulValue);
  }

  if (isPlainObject(value)) {
    return Object.values(value).some(isMeaningfulValue);
  }

  return true;
};

const normalizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeStatusValue = (value) =>
  normalizeString(value).toLowerCase();

const cloneDeterministically = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministically);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .reduce((result, key) => {
        result[key] = cloneDeterministically(value[key]);
        return result;
      }, {});
  }

  return value;
};

const deepFreeze = (value) => {
  if (
    value === null ||
    value === undefined ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.values(value).forEach(deepFreeze);

  return Object.freeze(value);
};

const toDeterministicArray = (value) => {
  if (!isMeaningfulValue(value)) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map(cloneDeterministically);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .map((key) => ({
        key,
        value: cloneDeterministically(value[key]),
      }));
  }

  return [cloneDeterministically(value)];
};

const firstMeaningfulValue = (source, keys) => {
  if (!isPlainObject(source)) {
    return undefined;
  }

  for (const key of keys) {
    if (isMeaningfulValue(source[key])) {
      return source[key];
    }
  }

  return undefined;
};

const collectMeaningfulValues = (sources, keys) =>
  sources.reduce((collected, source) => {
    const value = firstMeaningfulValue(source, keys);

    if (!isMeaningfulValue(value)) {
      return collected;
    }

    return collected.concat(toDeterministicArray(value));
  }, []);

const extractIdentityContainers = (source) => {
  if (!isPlainObject(source)) {
    return [];
  }

  const containers = IDENTITY_CONTAINER_KEYS.reduce((result, key) => {
    if (isPlainObject(source[key])) {
      result.push(source[key]);
    }

    return result;
  }, []);

  return [source, ...containers];
};

const normalizeCollection = (value) => {
  if (Array.isArray(value)) {
    return value.filter(isPlainObject);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .map((key) => {
        const item = value[key];

        if (isPlainObject(item)) {
          return {
            integrationId:
              firstMeaningfulValue(item, IDENTIFIER_KEYS) ?? key,
            ...item,
          };
        }

        return {
          integrationId: key,
          identity: item,
        };
      });
  }

  return [];
};

const extractIntegrationCollections = (source) => {
  if (!isPlainObject(source)) {
    return [];
  }

  const directCollections = INTEGRATION_COLLECTION_KEYS.reduce(
    (collections, key) => {
      if (isMeaningfulValue(source[key])) {
        collections.push(...normalizeCollection(source[key]));
      }

      return collections;
    },
    [],
  );

  if (directCollections.length > 0) {
    return directCollections;
  }

  if (
    IDENTIFIER_KEYS.some((key) => isMeaningfulValue(source[key])) ||
    IDENTITY_CONTAINER_KEYS.some((key) => isMeaningfulValue(source[key]))
  ) {
    return [source];
  }

  return [];
};

const resolveIntegrationId = (integration, index) => {
  const identifier = firstMeaningfulValue(integration, IDENTIFIER_KEYS);

  if (isMeaningfulValue(identifier)) {
    return String(identifier);
  }

  return `integration-${String(index + 1).padStart(4, "0")}`;
};

const mergeIntegrationSources = ({
  metadataIntegrations,
  configurationIntegrations,
  policyIntegrations,
}) => {
  const integrationMap = new Map();

  const addSource = (integrations, sourceName) => {
    integrations.forEach((integration, index) => {
      const integrationId = resolveIntegrationId(integration, index);

      if (!integrationMap.has(integrationId)) {
        integrationMap.set(integrationId, {
          integrationId,
          metadata: {},
          configuration: {},
          policy: {},
        });
      }

      integrationMap.get(integrationId)[sourceName] =
        cloneDeterministically(integration);
    });
  };

  addSource(metadataIntegrations, "metadata");
  addSource(configurationIntegrations, "configuration");
  addSource(policyIntegrations, "policy");

  return Array.from(integrationMap.values()).sort((left, right) =>
    left.integrationId.localeCompare(right.integrationId),
  );
};

const resolveExplicitIdentityStatus = (containers) => {
  const statusKeys = [
    "identityStatus",
    "status",
    "definitionStatus",
    "assessmentStatus",
  ];

  for (const container of containers) {
    const status = normalizeStatusValue(
      firstMeaningfulValue(container, statusKeys),
    );

    if (DEFINED_STATUS_VALUES.includes(status)) {
      return "DEFINED";
    }

    if (UNDEFINED_STATUS_VALUES.includes(status)) {
      return "UNDEFINED";
    }

    if (INDETERMINATE_STATUS_VALUES.includes(status)) {
      return "INDETERMINATE";
    }
  }

  return null;
};

const resolveBooleanIdentityStatus = (containers) => {
  const definitionKeys = [
    "identityDefined",
    "defined",
    "configured",
    "enabled",
  ];

  for (const container of containers) {
    for (const key of definitionKeys) {
      if (container[key] === true) {
        return "DEFINED";
      }

      if (container[key] === false) {
        return "UNDEFINED";
      }
    }
  }

  return null;
};

const buildDeclaredIdentitySections = (containers) =>
  Object.keys(IDENTITY_SECTION_DEFINITIONS).reduce(
    (sections, sectionName) => {
      sections[sectionName] = collectMeaningfulValues(
        containers,
        IDENTITY_SECTION_DEFINITIONS[sectionName],
      );

      return sections;
    },
    {},
  );

const hasDeclaredIdentityContent = (sections) =>
  Object.values(sections).some((section) => section.length > 0);

const resolveIdentityStatus = (containers, sections) => {
  const explicitStatus = resolveExplicitIdentityStatus(containers);

  if (explicitStatus) {
    return explicitStatus;
  }

  const booleanStatus = resolveBooleanIdentityStatus(containers);

  if (booleanStatus) {
    return booleanStatus;
  }

  if (hasDeclaredIdentityContent(sections)) {
    return "DEFINED";
  }

  const identityDeclarationExists = containers.some((container) =>
    IDENTITY_CONTAINER_KEYS.some((key) =>
      Object.prototype.hasOwnProperty.call(container, key),
    ),
  );

  return identityDeclarationExists ? "INDETERMINATE" : "UNDEFINED";
};

const evaluateIntegrationIdentity = (integration) => {
  const metadataContainers = extractIdentityContainers(
    integration.metadata,
  );
  const configurationContainers = extractIdentityContainers(
    integration.configuration,
  );
  const policyContainers = extractIdentityContainers(integration.policy);

  const containers = [
    ...metadataContainers,
    ...configurationContainers,
    ...policyContainers,
  ];

  const declaredIdentity = buildDeclaredIdentitySections(containers);
  const identityStatus = resolveIdentityStatus(
    containers,
    declaredIdentity,
  );

  return {
    integrationId: integration.integrationId,
    identityStatus,
    identityDefined: identityStatus === "DEFINED",
    identityIndeterminate: identityStatus === "INDETERMINATE",
    declaredIdentity,
    sourcePresence: {
      metadata: isMeaningfulValue(integration.metadata),
      configuration: isMeaningfulValue(integration.configuration),
      policy: isMeaningfulValue(integration.policy),
    },
  };
};

const buildAggregateDeclaredIdentity = (evaluations) =>
  Object.keys(IDENTITY_SECTION_DEFINITIONS).reduce(
    (aggregate, sectionName) => {
      aggregate[sectionName] = evaluations.reduce(
        (entries, evaluation) => {
          const integrationEntries =
            evaluation.declaredIdentity[sectionName];

          if (integrationEntries.length === 0) {
            return entries;
          }

          return entries.concat(
            integrationEntries.map((entry) => ({
              integrationId: evaluation.integrationId,
              declaration: cloneDeterministically(entry),
            })),
          );
        },
        [],
      );

      return aggregate;
    },
    {},
  );

const buildIdentityClassification = (evaluations) => ({
  integrationsWithIdentityDefined: evaluations
    .filter((evaluation) => evaluation.identityStatus === "DEFINED")
    .map((evaluation) => evaluation.integrationId),

  integrationsWithoutIdentityDefined: evaluations
    .filter((evaluation) => evaluation.identityStatus === "UNDEFINED")
    .map((evaluation) => evaluation.integrationId),

  integrationsWithIdentityIndeterminate: evaluations
    .filter(
      (evaluation) => evaluation.identityStatus === "INDETERMINATE",
    )
    .map((evaluation) => evaluation.integrationId),
});

const buildSummary = (evaluations, classification) => ({
  totalIntegrations: evaluations.length,
  integrationsWithIdentityDefined:
    classification.integrationsWithIdentityDefined.length,
  integrationsWithoutIdentityDefined:
    classification.integrationsWithoutIdentityDefined.length,
  integrationsWithIdentityIndeterminate:
    classification.integrationsWithIdentityIndeterminate.length,
});

const normalizeInput = (input = {}) => {
  const normalizedInput = isPlainObject(input) ? input : {};

  return {
    metadata: isPlainObject(normalizedInput.metadata)
      ? normalizedInput.metadata
      : {},
    configuration: isPlainObject(normalizedInput.configuration)
      ? normalizedInput.configuration
      : {},
    policy: isPlainObject(normalizedInput.policy)
      ? normalizedInput.policy
      : {},
  };
};

/**
 * Evaluates the declaratively defined identity posture of Enterprise
 * integrations and returns one immutable Enterprise Integration Identity
 * Report.
 *
 * @param {object} input
 * @param {object} input.metadata
 * @param {object} input.configuration
 * @param {object} input.policy
 * @returns {Readonly<object>}
 */
export const AIEnterprisePipelineIntegrationIdentityStage = (
  input = {},
) => {
  const { metadata, configuration, policy } =
    normalizeInput(input);

  const integrations = mergeIntegrationSources({
    metadataIntegrations: extractIntegrationCollections(metadata),
    configurationIntegrations:
      extractIntegrationCollections(configuration),
    policyIntegrations: extractIntegrationCollections(policy),
  });

  const evaluations = integrations.map(
    evaluateIntegrationIdentity,
  );

  const classification =
    buildIdentityClassification(evaluations);

  const report = {
    reportType: REPORT_TYPE,
    stage: {
      id: STAGE_ID,
      name: STAGE_NAME,
      version: STAGE_VERSION,
      domain: "integration",
      concern: "identity",
    },
    evaluationModel: {
      declarativeOnly: true,
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
      metadataDriven: true,
      configurationDriven: true,
      policyDriven: true,
      runtimeEvaluationPerformed: false,
      externalSystemsAccessed: false,
      identityOperationsPerformed: false,
    },
    summary: buildSummary(evaluations, classification),
    classification,
    declaredIdentity:
      buildAggregateDeclaredIdentity(evaluations),
    integrations: evaluations,
  };

  return deepFreeze(cloneDeterministically(report));
};

export default AIEnterprisePipelineIntegrationIdentityStage;