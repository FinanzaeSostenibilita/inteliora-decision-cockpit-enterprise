/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Integration Governance Stage
 *
 * Responsabilità:
 * - applicare governance dichiarativa alle integrazioni;
 * - determinare ownership, classificazioni e responsabilità;
 * - valutare autorizzazioni, vincoli e regole di approvazione;
 * - produrre un unico Enterprise Integration Governance Report;
 * - garantire determinismo, immutabilità e assenza di side effect.
 *
 * Lo stage non effettua:
 * - chiamate di rete;
 * - connessioni a sistemi esterni;
 * - operazioni di persistenza;
 * - mutazioni degli input;
 * - accessi al Kernel;
 * - generazione di timestamp o valori non deterministici.
 */

const STAGE_DEFINITION = Object.freeze({
  id: "enterprise.pipeline.integration.governance",
  name: "AIEnterprisePipelineIntegrationGovernanceStage",
  domain: "integration",
  type: "governance",
  version: "2.0.0",
});

const DEFAULT_GOVERNANCE_CLASSIFICATION = "unclassified";
const DEFAULT_OWNERSHIP = "unassigned";
const DEFAULT_RESPONSIBILITY = "undefined";
const DEFAULT_AUTHORIZATION = "restricted";
const DEFAULT_APPROVAL_STATUS = "required";

function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function cloneDeterministically(value) {
  if (Array.isArray(value)) {
    return value.map((item) => cloneDeterministically(item));
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = cloneDeterministically(value[key]);
        return result;
      }, {});
  }

  return value;
}

function deepFreeze(value) {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.keys(value).forEach((key) => {
    deepFreeze(value[key]);
  });

  return Object.freeze(value);
}

function normalizeInput(value) {
  return isPlainObject(value)
    ? cloneDeterministically(value)
    : {};
}

function normalizeCollection(value) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => isPlainObject(item))
      .map((item) => cloneDeterministically(item));
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .map((key) => {
        const item = value[key];

        return isPlainObject(item)
          ? {
              id: key,
              ...cloneDeterministically(item),
            }
          : {
              id: key,
              value: cloneDeterministically(item),
            };
      });
  }

  return [];
}

function normalizeStringCollection(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(
    value.filter(
      (item) => typeof item === "string" && item.trim().length > 0,
    ),
  )].sort();
}

function resolveIntegrationId(integration, index) {
  const candidateIds = [
    integration.id,
    integration.integrationId,
    integration.key,
    integration.name,
  ];

  const resolvedId = candidateIds.find(
    (candidate) =>
      typeof candidate === "string" &&
      candidate.trim().length > 0,
  );

  return resolvedId || `integration-${String(index + 1).padStart(4, "0")}`;
}

function resolveNamedRule(collection, integrationId) {
  if (Array.isArray(collection)) {
    return (
      collection.find((item) => {
        if (!isPlainObject(item)) {
          return false;
        }

        return (
          item.integrationId === integrationId ||
          item.id === integrationId ||
          item.key === integrationId
        );
      }) || {}
    );
  }

  if (isPlainObject(collection)) {
    const candidate = collection[integrationId];
    return isPlainObject(candidate) ? candidate : {};
  }

  return {};
}

function resolveGovernanceRecord({
  integration,
  integrationId,
  governanceMetadata,
  governanceConfiguration,
  governancePolicy,
}) {
  const metadataRule = resolveNamedRule(
    governanceMetadata.integrations,
    integrationId,
  );

  const configurationRule = resolveNamedRule(
    governanceConfiguration.integrations,
    integrationId,
  );

  const policyRule = resolveNamedRule(
    governancePolicy.integrations,
    integrationId,
  );

  const ownership =
    policyRule.owner ??
    configurationRule.owner ??
    metadataRule.owner ??
    integration.owner ??
    governancePolicy.defaultOwner ??
    governanceConfiguration.defaultOwner ??
    governanceMetadata.defaultOwner ??
    DEFAULT_OWNERSHIP;

  const classification =
    policyRule.classification ??
    configurationRule.classification ??
    metadataRule.classification ??
    integration.classification ??
    governancePolicy.defaultClassification ??
    governanceConfiguration.defaultClassification ??
    governanceMetadata.defaultClassification ??
    DEFAULT_GOVERNANCE_CLASSIFICATION;

  const responsibility =
    policyRule.responsibility ??
    configurationRule.responsibility ??
    metadataRule.responsibility ??
    integration.responsibility ??
    governancePolicy.defaultResponsibility ??
    governanceConfiguration.defaultResponsibility ??
    governanceMetadata.defaultResponsibility ??
    DEFAULT_RESPONSIBILITY;

  const authorization =
    policyRule.authorization ??
    configurationRule.authorization ??
    metadataRule.authorization ??
    integration.authorization ??
    governancePolicy.defaultAuthorization ??
    governanceConfiguration.defaultAuthorization ??
    governanceMetadata.defaultAuthorization ??
    DEFAULT_AUTHORIZATION;

  const approvalStatus =
    policyRule.approvalStatus ??
    configurationRule.approvalStatus ??
    metadataRule.approvalStatus ??
    integration.approvalStatus ??
    governancePolicy.defaultApprovalStatus ??
    governanceConfiguration.defaultApprovalStatus ??
    governanceMetadata.defaultApprovalStatus ??
    DEFAULT_APPROVAL_STATUS;

  const usageConstraints = normalizeStringCollection([
    ...normalizeStringCollection(integration.usageConstraints),
    ...normalizeStringCollection(metadataRule.usageConstraints),
    ...normalizeStringCollection(configurationRule.usageConstraints),
    ...normalizeStringCollection(policyRule.usageConstraints),
  ]);

  const approvalRules = normalizeStringCollection([
    ...normalizeStringCollection(integration.approvalRules),
    ...normalizeStringCollection(metadataRule.approvalRules),
    ...normalizeStringCollection(configurationRule.approvalRules),
    ...normalizeStringCollection(policyRule.approvalRules),
  ]);

  const responsibilities = normalizeStringCollection([
    ...normalizeStringCollection(integration.responsibilities),
    ...normalizeStringCollection(metadataRule.responsibilities),
    ...normalizeStringCollection(configurationRule.responsibilities),
    ...normalizeStringCollection(policyRule.responsibilities),
  ]);

  const authorizationRules = normalizeStringCollection([
    ...normalizeStringCollection(integration.authorizationRules),
    ...normalizeStringCollection(metadataRule.authorizationRules),
    ...normalizeStringCollection(configurationRule.authorizationRules),
    ...normalizeStringCollection(policyRule.authorizationRules),
  ]);

  const hasAssignedOwner =
    typeof ownership === "string" &&
    ownership !== DEFAULT_OWNERSHIP &&
    ownership.trim().length > 0;

  const isClassified =
    typeof classification === "string" &&
    classification !== DEFAULT_GOVERNANCE_CLASSIFICATION &&
    classification.trim().length > 0;

  const isAuthorized =
    authorization === "authorized" ||
    authorization === "approved" ||
    authorization === "permitted";

  const isApproved =
    approvalStatus === "approved" ||
    approvalStatus === "not-required";

  const governanceStatus =
    hasAssignedOwner &&
    isClassified &&
    isAuthorized &&
    isApproved
      ? "governed"
      : "restricted";

  return {
    integrationId,
    governanceStatus,
    ownership,
    classification,
    responsibility,
    authorization,
    approvalStatus,
    responsibilities,
    authorizationRules,
    usageConstraints,
    approvalRules,
    source: {
      metadataDriven: Object.keys(metadataRule).length > 0,
      configurationDriven: Object.keys(configurationRule).length > 0,
      policyDriven: Object.keys(policyRule).length > 0,
    },
  };
}

function resolveGovernedIntegrations(
  metadata,
  configuration,
  policy,
) {
  const metadataIntegrations = normalizeCollection(
    metadata.integrations ??
      metadata.registry ??
      metadata.integrationRegistry,
  );

  const configurationIntegrations = normalizeCollection(
    configuration.integrations ??
      configuration.registry ??
      configuration.integrationRegistry,
  );

  const policyIntegrations = normalizeCollection(
    policy.integrations ??
      policy.registry ??
      policy.integrationRegistry,
  );

  const integrationMap = new Map();

  [
    ...metadataIntegrations,
    ...configurationIntegrations,
    ...policyIntegrations,
  ].forEach((integration, index) => {
    const integrationId = resolveIntegrationId(integration, index);

    const currentIntegration = integrationMap.get(integrationId) || {};

    integrationMap.set(integrationId, {
      ...currentIntegration,
      ...integration,
      id: integrationId,
    });
  });

  const governanceMetadata = normalizeInput(
    metadata.governance ?? metadata.integrationGovernance,
  );

  const governanceConfiguration = normalizeInput(
    configuration.governance ??
      configuration.integrationGovernance,
  );

  const governancePolicy = normalizeInput(
    policy.governance ?? policy.integrationGovernance,
  );

  return [...integrationMap.entries()]
    .sort(([leftId], [rightId]) => leftId.localeCompare(rightId))
    .map(([integrationId, integration]) =>
      resolveGovernanceRecord({
        integration,
        integrationId,
        governanceMetadata,
        governanceConfiguration,
        governancePolicy,
      }),
    );
}

function createSummary(governedIntegrations) {
  return governedIntegrations.reduce(
    (summary, integration) => {
      summary.totalIntegrations += 1;

      if (integration.governanceStatus === "governed") {
        summary.governedIntegrations += 1;
      } else {
        summary.restrictedIntegrations += 1;
      }

      if (integration.ownership === DEFAULT_OWNERSHIP) {
        summary.unassignedOwnership += 1;
      }

      if (
        integration.classification ===
        DEFAULT_GOVERNANCE_CLASSIFICATION
      ) {
        summary.unclassifiedIntegrations += 1;
      }

      if (
        integration.authorization !== "authorized" &&
        integration.authorization !== "approved" &&
        integration.authorization !== "permitted"
      ) {
        summary.authorizationRestrictions += 1;
      }

      if (
        integration.approvalStatus !== "approved" &&
        integration.approvalStatus !== "not-required"
      ) {
        summary.pendingApprovals += 1;
      }

      return summary;
    },
    {
      totalIntegrations: 0,
      governedIntegrations: 0,
      restrictedIntegrations: 0,
      unassignedOwnership: 0,
      unclassifiedIntegrations: 0,
      authorizationRestrictions: 0,
      pendingApprovals: 0,
    },
  );
}

export const AIEnterprisePipelineIntegrationGovernanceStage =
  Object.freeze({
    ...STAGE_DEFINITION,

    execute(input = {}) {
      const normalizedInput = normalizeInput(input);

      const metadata = normalizeInput(normalizedInput.metadata);
      const configuration = normalizeInput(
        normalizedInput.configuration,
      );
      const policy = normalizeInput(normalizedInput.policy);

      const governedIntegrations = resolveGovernedIntegrations(
        metadata,
        configuration,
        policy,
      );

      const summary = createSummary(governedIntegrations);

      const report = {
        reportType: "enterprise-integration-governance-report",

        stage: {
          ...STAGE_DEFINITION,
        },

        status:
          summary.totalIntegrations > 0 &&
          summary.restrictedIntegrations === 0
            ? "compliant"
            : "restricted",

        summary,

        governance: {
          integrations: governedIntegrations,
          criteria: {
            ownershipRequired: true,
            classificationRequired: true,
            authorizationRequired: true,
            approvalRequired: true,
          },
        },

        inputs: {
          metadata,
          configuration,
          policy,
        },
      };

      return deepFreeze(cloneDeterministically(report));
    },
  });