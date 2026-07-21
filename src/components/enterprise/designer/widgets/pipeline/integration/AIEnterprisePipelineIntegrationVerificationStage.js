const STAGE_ID = "enterprise.pipeline.integration.verification";
const STAGE_NAME = "Enterprise Integration Verification Stage";
const REPORT_TYPE = "enterprise-integration-verification-report";
const REPORT_VERSION = "1.0.0";

const VERIFICATION_STATUS = Object.freeze({
  VERIFIED: "verified",
  NOT_VERIFIED: "not-verified",
  INDETERMINATE: "indeterminate",
});

const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const asObject = (value) => (isPlainObject(value) ? value : EMPTY_OBJECT);

const asArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null) {
    return EMPTY_ARRAY;
  }

  return [value];
};

const firstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null);

const normalizeString = (value, fallback = "") => {
  if (typeof value !== "string") {
    return fallback;
  }

  const normalizedValue = value.trim();

  return normalizedValue || fallback;
};

const normalizeIdentifier = (value, fallback) =>
  normalizeString(value, fallback);

const normalizeBoolean = (value) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalizedValue = value.trim().toLowerCase();

    if (["true", "yes", "1", "verified", "passed", "complete"].includes(normalizedValue)) {
      return true;
    }

    if (
      [
        "false",
        "no",
        "0",
        "not-verified",
        "not_verified",
        "failed",
        "incomplete",
      ].includes(normalizedValue)
    ) {
      return false;
    }
  }

  return undefined;
};

const cloneDeterministic = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministic);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        const nestedValue = value[key];

        if (
          nestedValue !== undefined &&
          typeof nestedValue !== "function" &&
          typeof nestedValue !== "symbol"
        ) {
          result[key] = cloneDeterministic(nestedValue);
        }

        return result;
      }, {});
  }

  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  return null;
};

const deepFreeze = (value) => {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName]);
  });

  return Object.freeze(value);
};

const immutable = (value) => deepFreeze(cloneDeterministic(value));

const normalizeStatus = (value) => {
  if (typeof value === "boolean") {
    return value
      ? VERIFICATION_STATUS.VERIFIED
      : VERIFICATION_STATUS.NOT_VERIFIED;
  }

  const normalizedValue = normalizeString(value).toLowerCase();

  if (
    [
      "verified",
      "verify",
      "passed",
      "pass",
      "accepted",
      "approved",
      "complete",
      "completed",
      "compliant",
      "valid",
      "successful",
      "success",
    ].includes(normalizedValue)
  ) {
    return VERIFICATION_STATUS.VERIFIED;
  }

  if (
    [
      "not-verified",
      "not_verified",
      "unverified",
      "failed",
      "fail",
      "rejected",
      "incomplete",
      "non-compliant",
      "non_compliant",
      "invalid",
      "unsuccessful",
    ].includes(normalizedValue)
  ) {
    return VERIFICATION_STATUS.NOT_VERIFIED;
  }

  return VERIFICATION_STATUS.INDETERMINATE;
};

const collectIntegrations = (metadata, configuration, policy) => {
  const candidates = [
    ...asArray(metadata.integrations),
    ...asArray(configuration.integrations),
    ...asArray(policy.integrations),
  ];

  const integrationsByIdentifier = new Map();

  candidates.forEach((candidate, index) => {
    const integration = asObject(candidate);

    const identifier = normalizeIdentifier(
      firstDefined(
        integration.id,
        integration.integrationId,
        integration.key,
        integration.name,
      ),
      `integration-${index + 1}`,
    );

    const current = integrationsByIdentifier.get(identifier) ?? {};

    integrationsByIdentifier.set(identifier, {
      ...current,
      ...integration,
      id: identifier,
      metadata: {
        ...asObject(current.metadata),
        ...asObject(integration.metadata),
      },
      configuration: {
        ...asObject(current.configuration),
        ...asObject(integration.configuration),
      },
      policy: {
        ...asObject(current.policy),
        ...asObject(integration.policy),
      },
      verification: {
        ...asObject(current.verification),
        ...asObject(integration.verification),
      },
    });
  });

  return [...integrationsByIdentifier.values()].sort((left, right) =>
    left.id.localeCompare(right.id),
  );
};

const resolveVerificationDeclaration = (
  integration,
  metadata,
  configuration,
  policy,
) => {
  const integrationId = integration.id;

  const metadataVerification = asObject(
    firstDefined(
      integration.metadata.verification,
      metadata.verification?.integrations?.[integrationId],
      metadata.verification?.[integrationId],
    ),
  );

  const configurationVerification = asObject(
    firstDefined(
      integration.configuration.verification,
      configuration.verification?.integrations?.[integrationId],
      configuration.verification?.[integrationId],
    ),
  );

  const policyVerification = asObject(
    firstDefined(
      integration.policy.verification,
      policy.verification?.integrations?.[integrationId],
      policy.verification?.[integrationId],
    ),
  );

  return {
    ...metadataVerification,
    ...configurationVerification,
    ...policyVerification,
    ...asObject(integration.verification),
  };
};

const resolveVerificationStatus = (verification) => {
  const explicitStatus = firstDefined(
    verification.status,
    verification.verificationStatus,
    verification.state,
    verification.result,
    verification.outcome,
  );

  if (explicitStatus !== undefined && explicitStatus !== null) {
    return normalizeStatus(explicitStatus);
  }

  const explicitlyVerified = normalizeBoolean(
    firstDefined(
      verification.verified,
      verification.isVerified,
      verification.accepted,
      verification.passed,
    ),
  );

  if (explicitlyVerified === true) {
    return VERIFICATION_STATUS.VERIFIED;
  }

  if (explicitlyVerified === false) {
    return VERIFICATION_STATUS.NOT_VERIFIED;
  }

  const gaps = asArray(
    firstDefined(
      verification.gaps,
      verification.verificationGaps,
    ),
  );

  const failedCriteria = asArray(
    firstDefined(
      verification.failedCriteria,
      verification.unsatisfiedCriteria,
      verification.unmetCriteria,
    ),
  );

  if (gaps.length > 0 || failedCriteria.length > 0) {
    return VERIFICATION_STATUS.NOT_VERIFIED;
  }

  return VERIFICATION_STATUS.INDETERMINATE;
};

const pickDeclaration = (verification, keys) =>
  cloneDeterministic(
    firstDefined(...keys.map((key) => verification[key]), EMPTY_ARRAY),
  );

const createVerificationAssessment = (
  integration,
  metadata,
  configuration,
  policy,
) => {
  const verification = resolveVerificationDeclaration(
    integration,
    metadata,
    configuration,
    policy,
  );

  const status = resolveVerificationStatus(verification);

  return {
    integrationId: integration.id,
    integrationName: normalizeString(
      firstDefined(integration.name, integration.displayName, integration.id),
      integration.id,
    ),
    status,
    requirements: pickDeclaration(verification, [
      "requirements",
      "verificationRequirements",
    ]),
    levels: pickDeclaration(verification, [
      "levels",
      "verificationLevels",
      "level",
    ]),
    scopes: pickDeclaration(verification, [
      "scopes",
      "verificationScopes",
      "scope",
    ]),
    criteria: pickDeclaration(verification, [
      "criteria",
      "verificationCriteria",
    ]),
    rules: pickDeclaration(verification, [
      "rules",
      "verificationRules",
    ]),
    states: pickDeclaration(verification, [
      "states",
      "verificationStates",
      "state",
    ]),
    classifications: pickDeclaration(verification, [
      "classifications",
      "verificationClassifications",
      "classification",
    ]),
    evidence: pickDeclaration(verification, [
      "evidence",
      "verificationEvidence",
      "evidences",
    ]),
    methods: pickDeclaration(verification, [
      "methods",
      "verificationMethods",
    ]),
    procedures: pickDeclaration(verification, [
      "procedures",
      "verificationProcedures",
    ]),
    responsibilities: pickDeclaration(verification, [
      "responsibilities",
      "verificationResponsibilities",
      "owners",
    ]),
    constraints: pickDeclaration(verification, [
      "constraints",
      "verificationConstraints",
    ]),
    preconditions: pickDeclaration(verification, [
      "preconditions",
      "verificationPreconditions",
    ]),
    postconditions: pickDeclaration(verification, [
      "postconditions",
      "verificationPostconditions",
    ]),
    acceptanceCriteria: pickDeclaration(verification, [
      "acceptanceCriteria",
      "verificationAcceptanceCriteria",
    ]),
    completenessCriteria: pickDeclaration(verification, [
      "completenessCriteria",
      "verificationCompletenessCriteria",
    ]),
    consistencyCriteria: pickDeclaration(verification, [
      "consistencyCriteria",
      "verificationConsistencyCriteria",
    ]),
    compatibilityCriteria: pickDeclaration(verification, [
      "compatibilityCriteria",
      "verificationCompatibilityCriteria",
    ]),
    conformityCriteria: pickDeclaration(verification, [
      "conformityCriteria",
      "complianceCriteria",
      "verificationConformityCriteria",
    ]),
    dependencies: pickDeclaration(verification, [
      "dependencies",
      "verificationDependencies",
      "relevantDependencies",
    ]),
    controls: pickDeclaration(verification, [
      "controls",
      "verificationControls",
    ]),
    gaps: pickDeclaration(verification, [
      "gaps",
      "verificationGaps",
    ]),
    authorizedExceptions: pickDeclaration(verification, [
      "authorizedExceptions",
      "verificationExceptions",
      "exceptions",
    ]),
    improvementRequirements: pickDeclaration(verification, [
      "improvementRequirements",
      "verificationImprovementRequirements",
      "improvements",
    ]),
  };
};

const aggregateDeclarations = (assessments, propertyName) =>
  assessments.flatMap((assessment) =>
    asArray(assessment[propertyName]).map((declaration) => ({
      integrationId: assessment.integrationId,
      declaration: cloneDeterministic(declaration),
    })),
  );

const selectAssessmentsByStatus = (assessments, status) =>
  assessments
    .filter((assessment) => assessment.status === status)
    .map((assessment) => cloneDeterministic(assessment));

const createSummary = (assessments) => ({
  totalIntegrations: assessments.length,
  verifiedIntegrations: assessments.filter(
    ({ status }) => status === VERIFICATION_STATUS.VERIFIED,
  ).length,
  notVerifiedIntegrations: assessments.filter(
    ({ status }) => status === VERIFICATION_STATUS.NOT_VERIFIED,
  ).length,
  indeterminateIntegrations: assessments.filter(
    ({ status }) => status === VERIFICATION_STATUS.INDETERMINATE,
  ).length,
});

export class AIEnterprisePipelineIntegrationVerificationStage {
  static get stageId() {
    return STAGE_ID;
  }

  static get stageName() {
    return STAGE_NAME;
  }

  execute(input = EMPTY_OBJECT) {
    const normalizedInput = asObject(input);
    const metadata = asObject(normalizedInput.metadata);
    const configuration = asObject(normalizedInput.configuration);
    const policy = asObject(normalizedInput.policy);

    const integrations = collectIntegrations(
      metadata,
      configuration,
      policy,
    );

    const assessments = integrations.map((integration) =>
      createVerificationAssessment(
        integration,
        metadata,
        configuration,
        policy,
      ),
    );

    const report = {
      reportType: REPORT_TYPE,
      reportVersion: REPORT_VERSION,
      stage: {
        id: STAGE_ID,
        name: STAGE_NAME,
        domain: "integration",
        capability: "verification",
      },
      summary: createSummary(assessments),
      verifiedIntegrations: selectAssessmentsByStatus(
        assessments,
        VERIFICATION_STATUS.VERIFIED,
      ),
      notVerifiedIntegrations: selectAssessmentsByStatus(
        assessments,
        VERIFICATION_STATUS.NOT_VERIFIED,
      ),
      indeterminateIntegrations: selectAssessmentsByStatus(
        assessments,
        VERIFICATION_STATUS.INDETERMINATE,
      ),
      verificationRequirements: aggregateDeclarations(
        assessments,
        "requirements",
      ),
      verificationLevels: aggregateDeclarations(
        assessments,
        "levels",
      ),
      verificationScopes: aggregateDeclarations(
        assessments,
        "scopes",
      ),
      verificationCriteria: aggregateDeclarations(
        assessments,
        "criteria",
      ),
      verificationRules: aggregateDeclarations(
        assessments,
        "rules",
      ),
      verificationStates: aggregateDeclarations(
        assessments,
        "states",
      ),
      verificationClassifications: aggregateDeclarations(
        assessments,
        "classifications",
      ),
      verificationEvidence: aggregateDeclarations(
        assessments,
        "evidence",
      ),
      verificationMethods: aggregateDeclarations(
        assessments,
        "methods",
      ),
      verificationProcedures: aggregateDeclarations(
        assessments,
        "procedures",
      ),
      verificationResponsibilities: aggregateDeclarations(
        assessments,
        "responsibilities",
      ),
      verificationConstraints: aggregateDeclarations(
        assessments,
        "constraints",
      ),
      verificationPreconditions: aggregateDeclarations(
        assessments,
        "preconditions",
      ),
      verificationPostconditions: aggregateDeclarations(
        assessments,
        "postconditions",
      ),
      verificationAcceptanceCriteria: aggregateDeclarations(
        assessments,
        "acceptanceCriteria",
      ),
      verificationCompletenessCriteria: aggregateDeclarations(
        assessments,
        "completenessCriteria",
      ),
      verificationConsistencyCriteria: aggregateDeclarations(
        assessments,
        "consistencyCriteria",
      ),
      verificationCompatibilityCriteria: aggregateDeclarations(
        assessments,
        "compatibilityCriteria",
      ),
      verificationConformityCriteria: aggregateDeclarations(
        assessments,
        "conformityCriteria",
      ),
      verificationDependencies: aggregateDeclarations(
        assessments,
        "dependencies",
      ),
      verificationControls: aggregateDeclarations(
        assessments,
        "controls",
      ),
      verificationGaps: aggregateDeclarations(
        assessments,
        "gaps",
      ),
      authorizedVerificationExceptions: aggregateDeclarations(
        assessments,
        "authorizedExceptions",
      ),
      verificationImprovementRequirements: aggregateDeclarations(
        assessments,
        "improvementRequirements",
      ),
      assessments: assessments.map(cloneDeterministic),
    };

    return immutable(report);
  }
}