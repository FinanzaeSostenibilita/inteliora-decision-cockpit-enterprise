/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineIntegrationAuditStage
 *
 * Enterprise Integration stage dedicated exclusively to the deterministic,
 * declarative and immutable evaluation of integration auditability.
 *
 * The stage consumes only:
 * - metadata;
 * - configuration;
 * - policy.
 *
 * The stage does not access operational systems, runtime audit trails,
 * infrastructure resources, logs, networks or external services.
 */

const AUDIT_READINESS = Object.freeze({
  READY: "audit-ready",
  NOT_READY: "not-audit-ready",
  INDETERMINATE: "auditability-indeterminate",
});

const DEFAULT_AUDIT_POLICY = Object.freeze({
  required: false,
  requireAuditMetadata: false,
  requireAuditConfiguration: false,
  requireAuditPolicy: false,
  requireAccountability: false,
  requireAuditScope: false,
  requireAuditCriteria: false,
  requireTraceability: false,
  requireEvidence: false,
  allowAuthorizedExceptions: true,
  failOnFindings: true,
  failOnGaps: true,
  failOnMissingRequirements: true,
});

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const asObject = (value) => (isObject(value) ? value : {});

const asArray = (value) => (Array.isArray(value) ? value : []);

const asString = (value, fallback = "") =>
  typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;

const asBoolean = (value, fallback = false) =>
  typeof value === "boolean" ? value : fallback;

const unique = (values) =>
  Array.from(
    new Set(
      asArray(values).filter(
        (value) => value !== undefined && value !== null,
      ),
    ),
  );

const deepFreeze = (value) => {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName]);
  });

  return Object.freeze(value);
};

const normalizeIdentifier = (value, fallback) =>
  asString(
    value?.id ??
      value?.integrationId ??
      value?.key ??
      value?.name ??
      value?.code,
    fallback,
  );

const normalizeRequirement = (requirement, index) => {
  const source = asObject(requirement);
  const status = asString(source.status, "indeterminate").toLowerCase();

  return {
    id: normalizeIdentifier(source, `audit-requirement-${index + 1}`),
    name: asString(
      source.name ?? source.title,
      `Audit requirement ${index + 1}`,
    ),
    description: asString(source.description),
    mandatory: asBoolean(source.mandatory, true),
    satisfied:
      typeof source.satisfied === "boolean"
        ? source.satisfied
        : status === "satisfied" || status === "compliant"
          ? true
          : status === "not-satisfied" ||
              status === "unsatisfied" ||
              status === "non-compliant"
            ? false
            : null,
    status,
    criteria: unique(source.criteria),
    evidenceReferences: unique(
      source.evidenceReferences ?? source.evidence,
    ),
  };
};

const normalizeControl = (control, index) => {
  const source = asObject(control);

  return {
    id: normalizeIdentifier(source, `audit-control-${index + 1}`),
    name: asString(source.name ?? source.title, `Audit control ${index + 1}`),
    description: asString(source.description),
    declared: asBoolean(source.declared, true),
    applicable: asBoolean(source.applicable, true),
    implemented:
      typeof source.implemented === "boolean" ? source.implemented : null,
    effectiveness: asString(source.effectiveness, "indeterminate"),
    evidenceReferences: unique(
      source.evidenceReferences ?? source.evidence,
    ),
  };
};

const normalizeEvidence = (evidence, index) => {
  const source = asObject(evidence);

  return {
    id: normalizeIdentifier(source, `audit-evidence-${index + 1}`),
    name: asString(
      source.name ?? source.title,
      `Audit evidence ${index + 1}`,
    ),
    description: asString(source.description),
    type: asString(source.type, "unspecified"),
    declared: asBoolean(source.declared, true),
    available:
      typeof source.available === "boolean" ? source.available : null,
    verifiable:
      typeof source.verifiable === "boolean" ? source.verifiable : null,
    sourceReference: asString(source.sourceReference ?? source.source),
    requirementReferences: unique(
      source.requirementReferences ?? source.requirements,
    ),
  };
};

const normalizeFinding = (finding, index) => {
  const source = asObject(finding);
  const status = asString(source.status, "open").toLowerCase();

  return {
    id: normalizeIdentifier(source, `audit-finding-${index + 1}`),
    name: asString(
      source.name ?? source.title,
      `Audit finding ${index + 1}`,
    ),
    description: asString(source.description),
    severity: asString(source.severity, "unspecified"),
    status,
    open: !["closed", "resolved", "accepted"].includes(status),
    authorized: asBoolean(source.authorized, false),
    requirementReferences: unique(
      source.requirementReferences ?? source.requirements,
    ),
    correctiveActionReferences: unique(
      source.correctiveActionReferences ?? source.correctiveActions,
    ),
  };
};

const normalizeException = (exception, index) => {
  const source = asObject(exception);

  return {
    id: normalizeIdentifier(source, `audit-exception-${index + 1}`),
    name: asString(
      source.name ?? source.title,
      `Audit exception ${index + 1}`,
    ),
    description: asString(source.description),
    authorized: asBoolean(source.authorized, false),
    approvalReference: asString(
      source.approvalReference ?? source.authorizationReference,
    ),
    scope: unique(source.scope),
    requirementReferences: unique(
      source.requirementReferences ?? source.requirements,
    ),
  };
};

const normalizeGap = (gap, index) => {
  const source = asObject(gap);

  return {
    id: normalizeIdentifier(source, `audit-gap-${index + 1}`),
    name: asString(source.name ?? source.title, `Audit gap ${index + 1}`),
    description: asString(source.description),
    severity: asString(source.severity, "unspecified"),
    resolved: asBoolean(source.resolved, false),
    authorized: asBoolean(source.authorized, false),
    requirementReferences: unique(
      source.requirementReferences ?? source.requirements,
    ),
    correctiveActionReferences: unique(
      source.correctiveActionReferences ?? source.correctiveActions,
    ),
  };
};

const normalizeCorrectiveAction = (action, index) => {
  const source = asObject(action);

  return {
    id: normalizeIdentifier(source, `corrective-action-${index + 1}`),
    name: asString(
      source.name ?? source.title,
      `Corrective action ${index + 1}`,
    ),
    description: asString(source.description),
    required: asBoolean(source.required, true),
    status: asString(source.status, "required"),
    owner: asString(source.owner),
    findingReferences: unique(
      source.findingReferences ?? source.findings,
    ),
    gapReferences: unique(source.gapReferences ?? source.gaps),
    requirementReferences: unique(
      source.requirementReferences ?? source.requirements,
    ),
  };
};

const extractIntegrations = (metadata, configuration, policy) => {
  const metadataIntegrations = asArray(asObject(metadata).integrations);
  const configurationIntegrations = asArray(
    asObject(configuration).integrations,
  );
  const policyIntegrations = asArray(asObject(policy).integrations);

  const identifiers = unique([
    ...metadataIntegrations.map((integration, index) =>
      normalizeIdentifier(integration, `integration-${index + 1}`),
    ),
    ...configurationIntegrations.map((integration, index) =>
      normalizeIdentifier(integration, `integration-${index + 1}`),
    ),
    ...policyIntegrations.map((integration, index) =>
      normalizeIdentifier(integration, `integration-${index + 1}`),
    ),
  ]);

  return identifiers.map((integrationId) => ({
    integrationId,
    metadata: asObject(
      metadataIntegrations.find(
        (integration, index) =>
          normalizeIdentifier(integration, `integration-${index + 1}`) ===
          integrationId,
      ),
    ),
    configuration: asObject(
      configurationIntegrations.find(
        (integration, index) =>
          normalizeIdentifier(integration, `integration-${index + 1}`) ===
          integrationId,
      ),
    ),
    policy: asObject(
      policyIntegrations.find(
        (integration, index) =>
          normalizeIdentifier(integration, `integration-${index + 1}`) ===
          integrationId,
      ),
    ),
  }));
};

const resolveAuditPolicy = (globalPolicy, integrationPolicy) => {
  const globalAuditPolicy = asObject(asObject(globalPolicy).audit);
  const localAuditPolicy = asObject(asObject(integrationPolicy).audit);

  return {
    ...DEFAULT_AUDIT_POLICY,
    ...globalAuditPolicy,
    ...localAuditPolicy,
  };
};

const evaluateIntegrationAudit = ({
  integrationId,
  metadata,
  configuration,
  policy,
  globalPolicy,
}) => {
  const auditMetadata = asObject(metadata.audit);
  const auditConfiguration = asObject(configuration.audit);
  const auditPolicyDeclaration = asObject(policy.audit);
  const effectivePolicy = resolveAuditPolicy(globalPolicy, policy);

  const requirements = asArray(
    auditPolicyDeclaration.requirements ??
      auditConfiguration.requirements ??
      auditMetadata.requirements,
  ).map(normalizeRequirement);

  const controls = asArray(
    auditPolicyDeclaration.controls ??
      auditConfiguration.controls ??
      auditMetadata.controls,
  ).map(normalizeControl);

  const evidence = asArray(
    auditMetadata.evidence ??
      auditConfiguration.evidence ??
      auditPolicyDeclaration.evidence,
  ).map(normalizeEvidence);

  const findings = asArray(
    auditMetadata.findings ??
      auditConfiguration.findings ??
      auditPolicyDeclaration.findings,
  ).map(normalizeFinding);

  const exceptions = asArray(
    auditPolicyDeclaration.exceptions ??
      auditConfiguration.exceptions ??
      auditMetadata.exceptions,
  ).map(normalizeException);

  const declaredGaps = asArray(
    auditMetadata.gaps ??
      auditConfiguration.gaps ??
      auditPolicyDeclaration.gaps,
  ).map(normalizeGap);

  const correctiveActions = asArray(
    auditPolicyDeclaration.correctiveActions ??
      auditConfiguration.correctiveActions ??
      auditMetadata.correctiveActions,
  ).map(normalizeCorrectiveAction);

  const accountability = asObject(
    auditMetadata.accountability ??
      auditConfiguration.accountability ??
      auditPolicyDeclaration.accountability,
  );

  const auditScope = unique(
    auditPolicyDeclaration.scope ??
      auditConfiguration.scope ??
      auditMetadata.scope,
  );

  const auditCriteria = unique(
    auditPolicyDeclaration.criteria ??
      auditConfiguration.criteria ??
      auditMetadata.criteria,
  );

  const traceability = asObject(
    auditMetadata.traceability ??
      auditConfiguration.traceability ??
      auditPolicyDeclaration.traceability,
  );

  const satisfiedRequirements = requirements.filter(
    (requirement) => requirement.satisfied === true,
  );

  const unsatisfiedRequirements = requirements.filter(
    (requirement) =>
      requirement.mandatory && requirement.satisfied === false,
  );

  const indeterminateRequirements = requirements.filter(
    (requirement) =>
      requirement.mandatory && requirement.satisfied === null,
  );

  const authorizedExceptions = exceptions.filter(
    (exception) => exception.authorized,
  );

  const unauthorizedExceptions = exceptions.filter(
    (exception) => !exception.authorized,
  );

  const openFindings = findings.filter((finding) => finding.open);

  const unresolvedDeclaredGaps = declaredGaps.filter((gap) => !gap.resolved);

  const derivedGaps = [
    ...(effectivePolicy.requireAuditMetadata &&
    Object.keys(auditMetadata).length === 0
      ? [
          {
            id: "missing-audit-metadata",
            name: "Missing audit metadata",
            description: "Required declarative audit metadata is not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
    ...(effectivePolicy.requireAuditConfiguration &&
    Object.keys(auditConfiguration).length === 0
      ? [
          {
            id: "missing-audit-configuration",
            name: "Missing audit configuration",
            description:
              "Required declarative audit configuration is not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
    ...(effectivePolicy.requireAuditPolicy &&
    Object.keys(auditPolicyDeclaration).length === 0
      ? [
          {
            id: "missing-audit-policy",
            name: "Missing audit policy",
            description: "Required declarative audit policy is not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
    ...(effectivePolicy.requireAccountability &&
    Object.keys(accountability).length === 0
      ? [
          {
            id: "missing-audit-accountability",
            name: "Missing audit accountability",
            description:
              "Required declarative audit accountability is not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
    ...(effectivePolicy.requireAuditScope && auditScope.length === 0
      ? [
          {
            id: "missing-audit-scope",
            name: "Missing audit scope",
            description: "Required declarative audit scope is not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
    ...(effectivePolicy.requireAuditCriteria && auditCriteria.length === 0
      ? [
          {
            id: "missing-audit-criteria",
            name: "Missing audit criteria",
            description:
              "Required declarative audit criteria are not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
    ...(effectivePolicy.requireTraceability &&
    Object.keys(traceability).length === 0
      ? [
          {
            id: "missing-audit-traceability",
            name: "Missing audit traceability",
            description:
              "Required declarative audit traceability is not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
    ...(effectivePolicy.requireEvidence && evidence.length === 0
      ? [
          {
            id: "missing-audit-evidence",
            name: "Missing audit evidence",
            description:
              "Required declarative audit evidence is not available.",
            severity: "mandatory",
            resolved: false,
            authorized: false,
            requirementReferences: [],
            correctiveActionReferences: [],
          },
        ]
      : []),
  ];

  const auditGaps = [...unresolvedDeclaredGaps, ...derivedGaps];

  const blockingFindings =
    effectivePolicy.failOnFindings === true ? openFindings : [];

  const blockingGaps =
    effectivePolicy.failOnGaps === true
      ? auditGaps.filter((gap) => !gap.authorized)
      : [];

  const blockingRequirements =
    effectivePolicy.failOnMissingRequirements === true
      ? unsatisfiedRequirements
      : [];

  const blockingExceptions =
    effectivePolicy.allowAuthorizedExceptions === true
      ? unauthorizedExceptions
      : exceptions;

  const hasAuditDeclaration =
    Object.keys(auditMetadata).length > 0 ||
    Object.keys(auditConfiguration).length > 0 ||
    Object.keys(auditPolicyDeclaration).length > 0;

  const hasBlockingConditions =
    blockingRequirements.length > 0 ||
    blockingFindings.length > 0 ||
    blockingGaps.length > 0 ||
    blockingExceptions.length > 0;

  const hasIndeterminateConditions =
    indeterminateRequirements.length > 0 ||
    controls.some(
      (control) =>
        control.applicable &&
        (control.implemented === null ||
          control.effectiveness === "indeterminate"),
    ) ||
    evidence.some(
      (item) => item.available === null || item.verifiable === null,
    );

  const readiness = !hasAuditDeclaration
    ? effectivePolicy.required
      ? AUDIT_READINESS.NOT_READY
      : AUDIT_READINESS.INDETERMINATE
    : hasBlockingConditions
      ? AUDIT_READINESS.NOT_READY
      : hasIndeterminateConditions
        ? AUDIT_READINESS.INDETERMINATE
        : AUDIT_READINESS.READY;

  return {
    integrationId,
    integrationName: asString(
      metadata.name ?? configuration.name ?? policy.name,
      integrationId,
    ),
    readiness,
    auditRequired: asBoolean(effectivePolicy.required, false),
    auditMetadataDeclared: Object.keys(auditMetadata).length > 0,
    auditConfigurationDeclared: Object.keys(auditConfiguration).length > 0,
    auditPolicyDeclared: Object.keys(auditPolicyDeclaration).length > 0,
    accountability,
    auditScope,
    auditCriteria,
    traceability,
    requirements,
    satisfiedRequirements,
    unsatisfiedRequirements,
    indeterminateRequirements,
    controls,
    evidence,
    findings,
    openFindings,
    exceptions,
    authorizedExceptions,
    unauthorizedExceptions,
    auditGaps,
    correctiveActionRequirements: correctiveActions.filter(
      (action) => action.required,
    ),
  };
};

export class AIEnterprisePipelineIntegrationAuditStage {
  static execute({
    metadata = {},
    configuration = {},
    policy = {},
  } = {}) {
    const normalizedMetadata = asObject(metadata);
    const normalizedConfiguration = asObject(configuration);
    const normalizedPolicy = asObject(policy);

    const integrationEvaluations = extractIntegrations(
      normalizedMetadata,
      normalizedConfiguration,
      normalizedPolicy,
    ).map((integration) =>
      evaluateIntegrationAudit({
        ...integration,
        globalPolicy: normalizedPolicy,
      }),
    );

    const auditReadyIntegrations = integrationEvaluations.filter(
      (integration) =>
        integration.readiness === AUDIT_READINESS.READY,
    );

    const nonAuditReadyIntegrations = integrationEvaluations.filter(
      (integration) =>
        integration.readiness === AUDIT_READINESS.NOT_READY,
    );

    const indeterminateAuditabilityIntegrations =
      integrationEvaluations.filter(
        (integration) =>
          integration.readiness === AUDIT_READINESS.INDETERMINATE,
      );

    const report = {
      reportType: "enterprise-integration-audit-report",
      reportVersion: "1.0",
      domain: "integration",
      stage: "audit",
      deterministic: true,
      immutable: true,
      sourceModel: {
        metadataDriven: true,
        configurationDriven: true,
        policyDriven: true,
      },
      summary: {
        totalIntegrations: integrationEvaluations.length,
        auditReadyIntegrations: auditReadyIntegrations.length,
        nonAuditReadyIntegrations: nonAuditReadyIntegrations.length,
        indeterminateAuditabilityIntegrations:
          indeterminateAuditabilityIntegrations.length,
        satisfiedAuditRequirements: integrationEvaluations.reduce(
          (total, integration) =>
            total + integration.satisfiedRequirements.length,
          0,
        ),
        unsatisfiedAuditRequirements: integrationEvaluations.reduce(
          (total, integration) =>
            total + integration.unsatisfiedRequirements.length,
          0,
        ),
        declaredEvidence: integrationEvaluations.reduce(
          (total, integration) => total + integration.evidence.length,
          0,
        ),
        auditFindings: integrationEvaluations.reduce(
          (total, integration) => total + integration.findings.length,
          0,
        ),
        authorizedAuditExceptions: integrationEvaluations.reduce(
          (total, integration) =>
            total + integration.authorizedExceptions.length,
          0,
        ),
        auditGaps: integrationEvaluations.reduce(
          (total, integration) => total + integration.auditGaps.length,
          0,
        ),
        correctiveActionRequirements: integrationEvaluations.reduce(
          (total, integration) =>
            total + integration.correctiveActionRequirements.length,
          0,
        ),
      },
      auditReadyIntegrations,
      nonAuditReadyIntegrations,
      indeterminateAuditabilityIntegrations,
      integrations: integrationEvaluations,
    };

    return deepFreeze(report);
  }
}