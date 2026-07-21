/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineIntegrationRegistryStage
 *
 * Punto di ingresso deterministico del dominio Enterprise Integration.
 *
 * Proprietà architetturali:
 * - integration-only
 * - immutable
 * - deterministic
 * - side-effect free
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - kernel-independent
 */

const STAGE_ID = "enterprise.pipeline.integration.registry";
const STAGE_NAME = "AIEnterprisePipelineIntegrationRegistryStage";
const STAGE_DOMAIN = "integration";
const STAGE_TYPE = "registry";
const STAGE_VERSION = "2.0.0";

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const cloneDeterministically = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministically);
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
};

const deepFreeze = (value) => {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((property) => {
    deepFreeze(value[property]);
  });

  return Object.freeze(value);
};

const normalizeInput = (value) =>
  isPlainObject(value) ? cloneDeterministically(value) : {};

const resolveRegistryEntries = (metadata, configuration, policy) => {
  const metadataEntries = isPlainObject(metadata.integrations)
    ? metadata.integrations
    : {};

  const configurationEntries = isPlainObject(configuration.integrations)
    ? configuration.integrations
    : {};

  const policyEntries = isPlainObject(policy.integrations)
    ? policy.integrations
    : {};

  const integrationKeys = Array.from(
    new Set([
      ...Object.keys(metadataEntries),
      ...Object.keys(configurationEntries),
      ...Object.keys(policyEntries),
    ]),
  ).sort();

  return integrationKeys.map((integrationId) => {
    const integrationMetadata = normalizeInput(
      metadataEntries[integrationId],
    );

    const integrationConfiguration = normalizeInput(
      configurationEntries[integrationId],
    );

    const integrationPolicy = normalizeInput(policyEntries[integrationId]);

    const enabled =
      integrationConfiguration.enabled !== false &&
      integrationPolicy.enabled !== false;

    const permitted = integrationPolicy.permitted !== false;

    return {
      integrationId,
      enabled,
      permitted,
      registered: enabled && permitted,
      metadata: integrationMetadata,
      configuration: integrationConfiguration,
      policy: integrationPolicy,
    };
  });
};

export const AIEnterprisePipelineIntegrationRegistryStage = Object.freeze({
  id: STAGE_ID,
  name: STAGE_NAME,
  domain: STAGE_DOMAIN,
  type: STAGE_TYPE,
  version: STAGE_VERSION,

  execute(input = {}) {
    const normalizedInput = normalizeInput(input);

    const metadata = normalizeInput(normalizedInput.metadata);
    const configuration = normalizeInput(normalizedInput.configuration);
    const policy = normalizeInput(normalizedInput.policy);

    const registryEntries = resolveRegistryEntries(
      metadata,
      configuration,
      policy,
    );

    const registeredEntries = registryEntries.filter(
      (entry) => entry.registered,
    );

    const blockedEntries = registryEntries.filter(
      (entry) => !entry.registered,
    );

    return deepFreeze({
      reportType: "enterprise-integration-registry-report",
      stage: {
        id: STAGE_ID,
        name: STAGE_NAME,
        domain: STAGE_DOMAIN,
        type: STAGE_TYPE,
        version: STAGE_VERSION,
      },
      status: blockedEntries.length === 0 ? "compliant" : "restricted",
      summary: {
        discoveredIntegrations: registryEntries.length,
        registeredIntegrations: registeredEntries.length,
        blockedIntegrations: blockedEntries.length,
      },
      registry: registryEntries,
      evidence: {
        metadata,
        configuration,
        policy,
      },
    });
  },
});