/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineIntegrationComplianceStage
 *
 * Enterprise Integration stage dedicated exclusively to the deterministic,
 * declarative and immutable evaluation of integration compliance.
 *
 * The stage consumes only:
 * - metadata;
 * - configuration;
 * - policy.
 *
 * The stage does not perform network calls, external-system access,
 * infrastructure checks, operational controls, automatic remediation
 * or side effects.
 */

const COMPLIANCE_STATUS = Object.freeze({
  COMPLIANT: "compliant",
  NON_COMPLIANT: "non-compliant",
  INDETERMINATE: "indeterminate",
});

const REQUIREMENT_STATUS = Object.freeze({
  SATISFIED: "satisfied",
  NOT_SATISFIED: "not-satisfied",
  INDETERMINATE: "indeterminate",
});

const DEFAULT_COMPLIANCE_CONFIGURATION = Object.freeze({
  enabled: true,
  requireDeclaredCompliance: true,
  requireApplicableControls: false,
  requireDeclaredStandards: false,
  requireDeclaredRegulatoryConstraints: false,
  allowAuthorizedExceptions: true,
  treatAuthorizedExceptionsAsCompliant: true,
  treatMissingEvidenceAsNonCompliant: false,
});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const asObject = (value) => (isPlainObject(value) ? value : {});

const asArray = (value) => (Array.isArray(value) ? value : []);

const asBoolean = (value, fallback = false) =>
  typeof value === "boolean" ? value : fallback;

const asNonEmptyString = (value, fallback = "") =>
  typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;

const uniqueSortedStrings = (values) =>
  Object.freeze(
    Array.from(
      new Set(
        asArray(values)
          .map((value) => asNonEmptyString(value))
          .filter(Boolean),
      ),
    ).sort((left, right) => left.localeCompare(right)),
  );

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

const stableCompare = (left, right) =>
  String(left).localeCompare(String(right));

const normalizeIdentifier = (value, fallback) =>
  asNonEmptyString(value, fallback);

const normalizeEvidence = (value) =>
  uniqueSortedStrings(
    asArray(value).map((entry) => {
      if (typeof entry === "string") {
        return entry;
      }

      if (isPlainObject(entry)) {
        return (
          asNonEmptyString(entry.id) ||
          asNonEmptyString(entry.reference) ||
          asNonEmptyString(entry.name)
        );
      }

      return "";
    }),
  );

const normalizeRequirement = (requirement, index, source) => {
  const normalizedRequirement = asObject(requirement);

  const id = normalizeIdentifier(
    normalizedRequirement.id,
    `${source}-requirement-${index + 1}`,
  );

  return deepFreeze({
    id,
    source,
    name: asNonEmptyString(normalizedRequirement.name, id),
    description: asNonEmptyString(normalizedRequirement.description),
    mandatory: asBoolean(normalizedRequirement.mandatory, true),
    applicable:
      normalizedRequirement.applicable === undefined
        ? true
        : asBoolean(normalizedRequirement.applicable, true),
    satisfied:
      typeof normalizedRequirement.satisfied === "boolean"
        ? normalizedRequirement.satisfied
        : null,
    evidence: normalizeEvidence(normalizedRequirement.evidence),
    controls: uniqueSortedStrings(normalizedRequirement.controls),
    standards: uniqueSortedStrings(normalizedRequirement.standards),
    regulatoryConstraints: uniqueSortedStrings(
      normalizedRequirement.regulatoryConstraints,
    ),
    remediationRequirements: uniqueSortedStrings(
      normalizedRequirement.remediationRequirements,
    ),
  });
};

const normalizeControl = (control, index, source) => {
  const normalizedControl = asObject(control);

  const id = normalizeIdentifier(
    normalizedControl.id,
    `${source}-control-${index + 1}`,
  );

  return deepFreeze({
    id,
    source,
    name: asNonEmptyString(normalizedControl.name, id),
    description: asNonEmptyString(normalizedControl.description),
    mandatory: asBoolean(normalizedControl.mandatory, true),
    applicable:
      normalizedControl.applicable === undefined
        ? true
        : asBoolean(normalizedControl.applicable, true),
    satisfied:
      typeof normalizedControl.satisfied === "boolean"
        ? normalizedControl.satisfied
        : null,
    evidence: normalizeEvidence(normalizedControl.evidence),
    remediationRequirements: uniqueSortedStrings(
      normalizedControl.remediationRequirements,
    ),
  });
};

const normalizeException = (exception, index, source) => {
  const normalizedException = asObject(exception);

  const id = normalizeIdentifier(
    normalizedException.id,
    `${source}-exception-${index + 1}`,
  );

  return deepFreeze({
    id,
    source,
    name: asNonEmptyString(normalizedException.name, id),
    description: asNonEmptyString(normalizedException.description),
    requirementIds: uniqueSortedStrings(
      normalizedException.requirementIds ??
        normalizedException.requirements,
    ),
    controlIds: uniqueSortedStrings(
      normalizedException.controlIds ?? normalizedException.controls,
    ),
    authorized: asBoolean(normalizedException.authorized, false),
    authorizationReference: asNonEmptyString(
      normalizedException.authorizationReference,
    ),
    constraints: uniqueSortedStrings(normalizedException.constraints),
  });
};

const normalizeViolation = (violation, index, source) => {
  const normalizedViolation = asObject(violation);

  const id = normalizeIdentifier(
    normalizedViolation.id,
    `${source}-violation-${index + 1}`,
  );

  return deepFreeze({
    id,
    source,
    name: asNonEmptyString(normalizedViolation.name, id),
    description: asNonEmptyString(normalizedViolation.description),
    severity: asNonEmptyString(
      normalizedViolation.severity,
      "unspecified",
    ),
    requirementIds: uniqueSortedStrings(
      normalizedViolation.requirementIds ??
        normalizedViolation.requirements,
    ),
    controlIds: uniqueSortedStrings(
      normalizedViolation.controlIds ?? normalizedViolation.controls,
    ),
    remediationRequirements: uniqueSortedStrings(
      normalizedViolation.remediationRequirements,
    ),
  });
};

const normalizeComplianceConfiguration = (configuration) => {
  const rootConfiguration = asObject(configuration);
  const complianceConfiguration = asObject(
    rootConfiguration.integrationCompliance ??
      rootConfiguration.compliance,
  );

  return deepFreeze({
    enabled: asBoolean(
      complianceConfiguration.enabled,
      DEFAULT_COMPLIANCE_CONFIGURATION.enabled,
    ),
    requireDeclaredCompliance: asBoolean(
      complianceConfiguration.requireDeclaredCompliance,
      DEFAULT_COMPLIANCE_CONFIGURATION.requireDeclaredCompliance,
    ),
    requireApplicableControls: asBoolean(
      complianceConfiguration.requireApplicableControls,
      DEFAULT_COMPLIANCE_CONFIGURATION.requireApplicableControls,
    ),
    requireDeclaredStandards: asBoolean(
      complianceConfiguration.requireDeclaredStandards,
      DEFAULT_COMPLIANCE_CONFIGURATION.requireDeclaredStandards,
    ),
    requireDeclaredRegulatoryConstraints: asBoolean(
      complianceConfiguration.requireDeclaredRegulatoryConstraints,
      DEFAULT_COMPLIANCE_CONFIGURATION.requireDeclaredRegulatoryConstraints,
    ),
    allowAuthorizedExceptions: asBoolean(
      complianceConfiguration.allowAuthorizedExceptions,
      DEFAULT_COMPLIANCE_CONFIGURATION.allowAuthorizedExceptions,
    ),
    treatAuthorizedExceptionsAsCompliant: asBoolean(
      complianceConfiguration.treatAuthorizedExceptionsAsCompliant,
      DEFAULT_COMPLIANCE_CONFIGURATION.treatAuthorizedExceptionsAsCompliant,
    ),
    treatMissingEvidenceAsNonCompliant: asBoolean(
      complianceConfiguration.treatMissingEvidenceAsNonCompliant,
      DEFAULT_COMPLIANCE_CONFIGURATION.treatMissingEvidenceAsNonCompliant,
    ),
  });
};

const extractIntegrationDefinitions = (metadata) => {
  const normalizedMetadata = asObject(metadata);

  const candidates =
    normalizedMetadata.integrations ??
    normalizedMetadata.integrationRegistry ??
    normalizedMetadata.integrationDefinitions ??
    [];

  if (Array.isArray(candidates)) {
    return candidates;
  }

  if (isPlainObject(candidates)) {
    return Object.entries(candidates).map(([id, definition]) => ({
      id,
      ...asObject(definition),
    }));
  }

  return [];
};

const extractComplianceSection = (integration) => {
  const normalizedIntegration = asObject(integration);

  return asObject(
    normalizedIntegration.compliance ??
      asObject(normalizedIntegration.metadata).compliance,
  );
};

const extractPolicyCompliance = (policy) => {
  const normalizedPolicy = asObject(policy);

  return asObject(
    normalizedPolicy.integrationCompliance ??
      normalizedPolicy.compliance,
  );
};

const buildRequirementSet = (
  complianceMetadata,
  compliancePolicy,
) => {
  const metadataRequirements = asArray(
    complianceMetadata.requirements,
  ).map((requirement, index) =>
    normalizeRequirement(requirement, index, "metadata"),
  );

  const policyRequirements = asArray(
    compliancePolicy.requirements,
  ).map((requirement, index) =>
    normalizeRequirement(requirement, index, "policy"),
  );

  const requirementsById = new Map();

  [...policyRequirements, ...metadataRequirements].forEach(
    (requirement) => {
      requirementsById.set(requirement.id, requirement);
    },
  );

  return Object.freeze(
    Array.from(requirementsById.values()).sort((left, right) =>
      stableCompare(left.id, right.id),
    ),
  );
};

const buildControlSet = (
  complianceMetadata,
  compliancePolicy,
) => {
  const metadataControls = asArray(
    complianceMetadata.controls,
  ).map((control, index) =>
    normalizeControl(control, index, "metadata"),
  );

  const policyControls = asArray(
    compliancePolicy.controls,
  ).map((control, index) =>
    normalizeControl(control, index, "policy"),
  );

  const controlsById = new Map();

  [...policyControls, ...metadataControls].forEach((control) => {
    controlsById.set(control.id, control);
  });

  return Object.freeze(
    Array.from(controlsById.values()).sort((left, right) =>
      stableCompare(left.id, right.id),
    ),
  );
};

const evaluateRequirement = (
  requirement,
  complianceConfiguration,
  authorizedExceptionRequirementIds,
) => {
  const exceptionAuthorized =
    authorizedExceptionRequirementIds.has(requirement.id);

  let status = REQUIREMENT_STATUS.INDETERMINATE;
  let reason = "requirement-outcome-not-declared";

  if (!requirement.applicable) {
    status = REQUIREMENT_STATUS.SATISFIED;
    reason = "requirement-not-applicable";
  } else if (requirement.satisfied === true) {
    status = REQUIREMENT_STATUS.SATISFIED;
    reason = "requirement-declared-satisfied";
  } else if (
    exceptionAuthorized &&
    complianceConfiguration.allowAuthorizedExceptions &&
    complianceConfiguration.treatAuthorizedExceptionsAsCompliant
  ) {
    status = REQUIREMENT_STATUS.SATISFIED;
    reason = "authorized-exception-accepted";
  } else if (requirement.satisfied === false) {
    status = REQUIREMENT_STATUS.NOT_SATISFIED;
    reason = "requirement-declared-not-satisfied";
  } else if (
    complianceConfiguration.treatMissingEvidenceAsNonCompliant &&
    requirement.evidence.length === 0
  ) {
    status = REQUIREMENT_STATUS.NOT_SATISFIED;
    reason = "required-evidence-not-declared";
  }

  return deepFreeze({
    ...requirement,
    status,
    reason,
    exceptionAuthorized,
  });
};

const evaluateControl = (
  control,
  complianceConfiguration,
  authorizedExceptionControlIds,
) => {
  const exceptionAuthorized =
    authorizedExceptionControlIds.has(control.id);

  let status = REQUIREMENT_STATUS.INDETERMINATE;
  let reason = "control-outcome-not-declared";

  if (!control.applicable) {
    status = REQUIREMENT_STATUS.SATISFIED;
    reason = "control-not-applicable";
  } else if (control.satisfied === true) {
    status = REQUIREMENT_STATUS.SATISFIED;
    reason = "control-declared-satisfied";
  } else if (
    exceptionAuthorized &&
    complianceConfiguration.allowAuthorizedExceptions &&
    complianceConfiguration.treatAuthorizedExceptionsAsCompliant
  ) {
    status = REQUIREMENT_STATUS.SATISFIED;
    reason = "authorized-exception-accepted";
  } else if (control.satisfied === false) {
    status = REQUIREMENT_STATUS.NOT_SATISFIED;
    reason = "control-declared-not-satisfied";
  } else if (
    complianceConfiguration.treatMissingEvidenceAsNonCompliant &&
    control.evidence.length === 0
  ) {
    status = REQUIREMENT_STATUS.NOT_SATISFIED;
    reason = "required-evidence-not-declared";
  }

  return deepFreeze({
    ...control,
    status,
    reason,
    exceptionAuthorized,
  });
};

const collectRemediationRequirements = ({
  evaluatedRequirements,
  evaluatedControls,
  violations,
  declaredRemediationRequirements,
}) =>
  uniqueSortedStrings([
    ...asArray(declaredRemediationRequirements),
    ...evaluatedRequirements
      .filter(
        (requirement) =>
          requirement.status ===
          REQUIREMENT_STATUS.NOT_SATISFIED,
      )
      .flatMap(
        (requirement) => requirement.remediationRequirements,
      ),
    ...evaluatedControls
      .filter(
        (control) =>
          control.status === REQUIREMENT_STATUS.NOT_SATISFIED,
      )
      .flatMap((control) => control.remediationRequirements),
    ...violations.flatMap(
      (violation) => violation.remediationRequirements,
    ),
  ]);

const evaluateIntegrationCompliance = ({
  integration,
  index,
  complianceConfiguration,
  compliancePolicy,
}) => {
  const normalizedIntegration = asObject(integration);

  const integrationId = normalizeIdentifier(
    normalizedIntegration.id ??
      normalizedIntegration.integrationId ??
      normalizedIntegration.key,
    `integration-${index + 1}`,
  );

  const complianceMetadata =
    extractComplianceSection(normalizedIntegration);

  const declaredStandards = uniqueSortedStrings([
    ...asArray(compliancePolicy.standards),
    ...asArray(complianceMetadata.standards),
  ]);

  const regulatoryConstraints = uniqueSortedStrings([
    ...asArray(compliancePolicy.regulatoryConstraints),
    ...asArray(complianceMetadata.regulatoryConstraints),
  ]);

  const complianceCriteria = uniqueSortedStrings([
    ...asArray(compliancePolicy.criteria),
    ...asArray(complianceMetadata.criteria),
  ]);

  const requirements = buildRequirementSet(
    complianceMetadata,
    compliancePolicy,
  );

  const controls = buildControlSet(
    complianceMetadata,
    compliancePolicy,
  );

  const exceptions = Object.freeze(
    [
      ...asArray(compliancePolicy.exceptions).map(
        (exception, exceptionIndex) =>
          normalizeException(exception, exceptionIndex, "policy"),
      ),
      ...asArray(complianceMetadata.exceptions).map(
        (exception, exceptionIndex) =>
          normalizeException(exception, exceptionIndex, "metadata"),
      ),
    ].sort((left, right) => stableCompare(left.id, right.id)),
  );

  const authorizedExceptions = Object.freeze(
    exceptions.filter((exception) => exception.authorized),
  );

  const authorizedExceptionRequirementIds = new Set(
    authorizedExceptions.flatMap(
      (exception) => exception.requirementIds,
    ),
  );

  const authorizedExceptionControlIds = new Set(
    authorizedExceptions.flatMap(
      (exception) => exception.controlIds,
    ),
  );

  const evaluatedRequirements = Object.freeze(
    requirements.map((requirement) =>
      evaluateRequirement(
        requirement,
        complianceConfiguration,
        authorizedExceptionRequirementIds,
      ),
    ),
  );

  const evaluatedControls = Object.freeze(
    controls.map((control) =>
      evaluateControl(
        control,
        complianceConfiguration,
        authorizedExceptionControlIds,
      ),
    ),
  );

  const declaredViolations = Object.freeze(
    [
      ...asArray(compliancePolicy.violations).map(
        (violation, violationIndex) =>
          normalizeViolation(
            violation,
            violationIndex,
            "policy",
          ),
      ),
      ...asArray(complianceMetadata.violations).map(
        (violation, violationIndex) =>
          normalizeViolation(
            violation,
            violationIndex,
            "metadata",
          ),
      ),
    ].sort((left, right) => stableCompare(left.id, right.id)),
  );

  const generatedRequirementViolations =
    evaluatedRequirements
      .filter(
        (requirement) =>
          requirement.applicable &&
          requirement.mandatory &&
          requirement.status ===
            REQUIREMENT_STATUS.NOT_SATISFIED,
      )
      .map((requirement) =>
        deepFreeze({
          id: `requirement-violation:${requirement.id}`,
          source: "evaluation",
          name: `Unsatisfied requirement: ${requirement.name}`,
          description: requirement.description,
          severity: "unspecified",
          requirementIds: Object.freeze([requirement.id]),
          controlIds: Object.freeze([]),
          remediationRequirements:
            requirement.remediationRequirements,
        }),
      );

  const generatedControlViolations = evaluatedControls
    .filter(
      (control) =>
        control.applicable &&
        control.mandatory &&
        control.status ===
          REQUIREMENT_STATUS.NOT_SATISFIED,
    )
    .map((control) =>
      deepFreeze({
        id: `control-violation:${control.id}`,
        source: "evaluation",
        name: `Unsatisfied control: ${control.name}`,
        description: control.description,
        severity: "unspecified",
        requirementIds: Object.freeze([]),
        controlIds: Object.freeze([control.id]),
        remediationRequirements:
          control.remediationRequirements,
      }),
    );

  const violations = Object.freeze(
    [
      ...declaredViolations,
      ...generatedRequirementViolations,
      ...generatedControlViolations,
    ].sort((left, right) => stableCompare(left.id, right.id)),
  );

  const satisfiedRequirements = Object.freeze(
    evaluatedRequirements.filter(
      (requirement) =>
        requirement.status === REQUIREMENT_STATUS.SATISFIED,
    ),
  );

  const unsatisfiedRequirements = Object.freeze(
    evaluatedRequirements.filter(
      (requirement) =>
        requirement.status ===
        REQUIREMENT_STATUS.NOT_SATISFIED,
    ),
  );

  const indeterminateRequirements = Object.freeze(
    evaluatedRequirements.filter(
      (requirement) =>
        requirement.status ===
        REQUIREMENT_STATUS.INDETERMINATE,
    ),
  );

  const satisfiedControls = Object.freeze(
    evaluatedControls.filter(
      (control) =>
        control.status === REQUIREMENT_STATUS.SATISFIED,
    ),
  );

  const unsatisfiedControls = Object.freeze(
    evaluatedControls.filter(
      (control) =>
        control.status === REQUIREMENT_STATUS.NOT_SATISFIED,
    ),
  );

  const indeterminateControls = Object.freeze(
    evaluatedControls.filter(
      (control) =>
        control.status === REQUIREMENT_STATUS.INDETERMINATE,
    ),
  );

  const remediationRequirements =
    collectRemediationRequirements({
      evaluatedRequirements,
      evaluatedControls,
      violations,
      declaredRemediationRequirements:
        complianceMetadata.remediationRequirements,
    });

  const complianceDeclared =
    Object.keys(complianceMetadata).length > 0;

  const mandatoryRequirementFailure =
    unsatisfiedRequirements.some(
      (requirement) =>
        requirement.applicable && requirement.mandatory,
    );

  const mandatoryControlFailure = unsatisfiedControls.some(
    (control) => control.applicable && control.mandatory,
  );

  const mandatoryRequirementIndeterminate =
    indeterminateRequirements.some(
      (requirement) =>
        requirement.applicable && requirement.mandatory,
    );

  const mandatoryControlIndeterminate =
    indeterminateControls.some(
      (control) => control.applicable && control.mandatory,
    );

  const standardsMissing =
    complianceConfiguration.requireDeclaredStandards &&
    declaredStandards.length === 0;

  const regulatoryConstraintsMissing =
    complianceConfiguration.requireDeclaredRegulatoryConstraints &&
    regulatoryConstraints.length === 0;

  const applicableControlsMissing =
    complianceConfiguration.requireApplicableControls &&
    evaluatedControls.filter((control) => control.applicable)
      .length === 0;

  const complianceDeclarationMissing =
    complianceConfiguration.requireDeclaredCompliance &&
    !complianceDeclared;

  let status = COMPLIANCE_STATUS.COMPLIANT;
  let determinationReason = "all-applicable-criteria-satisfied";

  if (!complianceConfiguration.enabled) {
    status = COMPLIANCE_STATUS.INDETERMINATE;
    determinationReason = "compliance-evaluation-disabled";
  } else if (
    mandatoryRequirementFailure ||
    mandatoryControlFailure ||
    violations.length > 0
  ) {
    status = COMPLIANCE_STATUS.NON_COMPLIANT;
    determinationReason =
      "mandatory-requirement-control-or-violation-failure";
  } else if (
    complianceDeclarationMissing ||
    standardsMissing ||
    regulatoryConstraintsMissing ||
    applicableControlsMissing ||
    mandatoryRequirementIndeterminate ||
    mandatoryControlIndeterminate
  ) {
    status = COMPLIANCE_STATUS.INDETERMINATE;
    determinationReason =
      "insufficient-declarative-compliance-information";
  }

  return deepFreeze({
    integrationId,
    integrationName: asNonEmptyString(
      normalizedIntegration.name,
      integrationId,
    ),
    status,
    determinationReason,
    complianceDeclared,
    standards: declaredStandards,
    regulatoryConstraints,
    complianceCriteria,
    requirements: evaluatedRequirements,
    controls: evaluatedControls,
    satisfiedRequirements,
    unsatisfiedRequirements,
    indeterminateRequirements,
    satisfiedControls,
    unsatisfiedControls,
    indeterminateControls,
    authorizedExceptions,
    violations,
    remediationRequirements,
  });
};

/**
 * Produces one immutable Enterprise Integration Compliance Report.
 *
 * @param {object} input
 * @param {object} input.metadata
 * @param {object} input.configuration
 * @param {object} input.policy
 * @returns {Readonly<object>}
 */
export function AIEnterprisePipelineIntegrationComplianceStage(
  {
    metadata = {},
    configuration = {},
    policy = {},
  } = {},
) {
  const normalizedMetadata = asObject(metadata);
  const normalizedConfiguration = asObject(configuration);
  const normalizedPolicy = asObject(policy);

  const complianceConfiguration =
    normalizeComplianceConfiguration(normalizedConfiguration);

  const compliancePolicy =
    extractPolicyCompliance(normalizedPolicy);

  const integrations = extractIntegrationDefinitions(
    normalizedMetadata,
  )
    .map((integration, index) => ({
      integration,
      index,
      integrationId: normalizeIdentifier(
        asObject(integration).id ??
          asObject(integration).integrationId ??
          asObject(integration).key,
        `integration-${index + 1}`,
      ),
    }))
    .sort((left, right) =>
      stableCompare(left.integrationId, right.integrationId),
    )
    .map(({ integration, index }) =>
      evaluateIntegrationCompliance({
        integration,
        index,
        complianceConfiguration,
        compliancePolicy,
      }),
    );

  const compliantIntegrations = Object.freeze(
    integrations.filter(
      (integration) =>
        integration.status === COMPLIANCE_STATUS.COMPLIANT,
    ),
  );

  const nonCompliantIntegrations = Object.freeze(
    integrations.filter(
      (integration) =>
        integration.status ===
        COMPLIANCE_STATUS.NON_COMPLIANT,
    ),
  );

  const indeterminateIntegrations = Object.freeze(
    integrations.filter(
      (integration) =>
        integration.status ===
        COMPLIANCE_STATUS.INDETERMINATE,
    ),
  );

  const satisfiedRequirements = Object.freeze(
    integrations.flatMap((integration) =>
      integration.satisfiedRequirements.map((requirement) =>
        deepFreeze({
          integrationId: integration.integrationId,
          ...requirement,
        }),
      ),
    ),
  );

  const unsatisfiedRequirements = Object.freeze(
    integrations.flatMap((integration) =>
      integration.unsatisfiedRequirements.map((requirement) =>
        deepFreeze({
          integrationId: integration.integrationId,
          ...requirement,
        }),
      ),
    ),
  );

  const authorizedExceptions = Object.freeze(
    integrations.flatMap((integration) =>
      integration.authorizedExceptions.map((exception) =>
        deepFreeze({
          integrationId: integration.integrationId,
          ...exception,
        }),
      ),
    ),
  );

  const violations = Object.freeze(
    integrations.flatMap((integration) =>
      integration.violations.map((violation) =>
        deepFreeze({
          integrationId: integration.integrationId,
          ...violation,
        }),
      ),
    ),
  );

  const remediationRequirements = Object.freeze(
    integrations.flatMap((integration) =>
      integration.remediationRequirements.map((requirement) =>
        deepFreeze({
          integrationId: integration.integrationId,
          requirement,
        }),
      ),
    ),
  );

  return deepFreeze({
    reportType: "enterprise-integration-compliance-report",
    stage:
      "AIEnterprisePipelineIntegrationComplianceStage",
    domain: "integration",
    deterministic: true,
    immutable: true,
    sideEffectFree: true,
    inputs: Object.freeze([
      "metadata",
      "configuration",
      "policy",
    ]),
    configuration: complianceConfiguration,
    summary: deepFreeze({
      totalIntegrations: integrations.length,
      compliantIntegrations: compliantIntegrations.length,
      nonCompliantIntegrations:
        nonCompliantIntegrations.length,
      indeterminateIntegrations:
        indeterminateIntegrations.length,
      satisfiedRequirements: satisfiedRequirements.length,
      unsatisfiedRequirements: unsatisfiedRequirements.length,
      authorizedExceptions: authorizedExceptions.length,
      violations: violations.length,
      remediationRequirements:
        remediationRequirements.length,
    }),
    integrations: Object.freeze(integrations),
    compliantIntegrations,
    nonCompliantIntegrations,
    indeterminateIntegrations,
    satisfiedRequirements,
    unsatisfiedRequirements,
    authorizedExceptions,
    violations,
    remediationRequirements,
  });
}