/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Security Stage
 *
 * Declarative, deterministic and side-effect-free security assessment stage
 * for the Enterprise Lifecycle pipeline domain.
 *
 * This module:
 * - does not execute technical security controls;
 * - does not authenticate or authorize identities;
 * - does not access credentials, secrets or cryptographic keys;
 * - does not perform vulnerability scanning or threat detection;
 * - does not execute remediation, escalation, notification or workflow logic;
 * - does not access the Enterprise Kernel;
 * - does not import or invoke other pipeline domains;
 * - does not mutate the supplied input;
 * - produces only deeply immutable declarative evaluation structures.
 */

const STAGE_ID = "inteliora.enterprise.pipeline.lifecycle.security";
const STAGE_NAME = "AIEnterprisePipelineLifecycleSecurityStage";
const STAGE_DOMAIN = "lifecycle";
const STAGE_CAPABILITY = "security";
const STAGE_VERSION = "2.0.0";
const STAGE_SCHEMA_VERSION = "1.0.0";

const DEFAULT_CONFIGURATION = {
  enabled: true,
  strictMode: true,
  requireMetadata: true,
  requireSecurityScope: true,
  requireSecurityClassification: true,
  requireSecurityPosture: true,
  requireApplicablePolicies: true,
  requireApplicableStandards: true,
  requireSecurityRequirements: true,
  requireSecurityControls: true,
  requireOwnership: true,
  requireResponsibilities: true,
  requireRoles: true,
  requireApprovals: true,
  requireDeclaredAssets: true,
  requireProtectedResources: true,
  requireConfidentiality: true,
  requireIntegrity: true,
  requireAvailability: true,
  requireAuthentication: true,
  requireAuthorization: true,
  requireAccessControl: true,
  requireLeastPrivilege: true,
  requireSegregationOfDuties: true,
  requireIdentityGovernance: true,
  requireCredentialManagement: true,
  requireSecretManagement: true,
  requireDataProtection: true,
  requireEncryption: true,
  requireKeyManagement: true,
  requireLogging: true,
  requireAuditability: true,
  requireSecurityMonitoring: true,
  requireVulnerabilityPosture: true,
  requireThreatPosture: true,
  requireIncidentReadiness: true,
  requireBusinessContinuityAlignment: true,
  requireDisasterRecoveryAlignment: true,
  requireExceptionManagement: true,
  requireWaiverManagement: true,
  requireValidity: true,
  requireVersioning: true,
  requireTraceability: true,
  requireProvenance: true,
  requireCompleteness: true,
  requireAccuracy: true,
  requireConsistency: true,
  requireRegistryAlignment: true,
  requireGovernanceAlignment: true,
  requireComplianceAlignment: true,
  requireSecurityAlignment: true,
  acceptedSecurityStatuses: [
    "declared",
    "reviewed",
    "approved",
    "conditionally-approved",
    "active",
  ],
  acceptedClassificationLevels: [
    "public",
    "internal",
    "confidential",
    "restricted",
    "critical",
  ],
  acceptedControlStatuses: [
    "declared",
    "planned",
    "implemented",
    "verified",
    "accepted",
    "not-applicable",
  ],
  acceptedRiskLevels: [
    "none",
    "low",
    "medium",
    "high",
    "critical",
  ],
  acceptedGapStatuses: [
    "identified",
    "assessed",
    "accepted",
    "planned",
    "in-progress",
    "resolved",
    "closed",
  ],
  acceptedExceptionStatuses: [
    "requested",
    "under-review",
    "approved",
    "rejected",
    "expired",
    "revoked",
    "closed",
  ],
  acceptedApprovalStatuses: [
    "pending",
    "approved",
    "conditionally-approved",
    "rejected",
    "expired",
    "revoked",
  ],
  acceptedActionStatuses: [
    "declared",
    "planned",
    "approved",
    "in-progress",
    "completed",
    "cancelled",
    "deferred",
  ],
  acceptedEscalationStatuses: [
    "declared",
    "pending",
    "acknowledged",
    "accepted",
    "resolved",
    "closed",
  ],
  acceptedContestStatuses: [
    "declared",
    "submitted",
    "under-review",
    "accepted",
    "rejected",
    "resolved",
    "closed",
  ],
  riskThresholds: {
    informational: 0,
    low: 1,
    medium: 3,
    high: 6,
    critical: 10,
  },
};

const REQUIREMENT_DEFINITIONS = [
  {
    configurationKey: "requireMetadata",
    path: "metadata",
    code: "SECURITY_METADATA_MISSING",
    message: "Security metadata must be declared.",
    category: "metadata",
    severity: "high",
  },
  {
    configurationKey: "requireSecurityScope",
    path: "scope",
    code: "SECURITY_SCOPE_MISSING",
    message: "The lifecycle security scope must be declared.",
    category: "scope",
    severity: "high",
  },
  {
    configurationKey: "requireSecurityClassification",
    path: "classification",
    code: "SECURITY_CLASSIFICATION_MISSING",
    message: "A lifecycle security classification must be declared.",
    category: "classification",
    severity: "high",
  },
  {
    configurationKey: "requireSecurityPosture",
    path: "posture",
    code: "SECURITY_POSTURE_MISSING",
    message: "The lifecycle security posture must be declared.",
    category: "posture",
    severity: "high",
  },
  {
    configurationKey: "requireApplicablePolicies",
    path: "policies",
    code: "SECURITY_POLICIES_MISSING",
    message: "Applicable security policies must be declared.",
    category: "policy",
    severity: "high",
  },
  {
    configurationKey: "requireApplicableStandards",
    path: "standards",
    code: "SECURITY_STANDARDS_MISSING",
    message: "Applicable security standards must be declared.",
    category: "standard",
    severity: "medium",
  },
  {
    configurationKey: "requireSecurityRequirements",
    path: "requirements",
    code: "SECURITY_REQUIREMENTS_MISSING",
    message: "Lifecycle security requirements must be declared.",
    category: "requirement",
    severity: "high",
  },
  {
    configurationKey: "requireSecurityControls",
    path: "controls",
    code: "SECURITY_CONTROLS_MISSING",
    message: "Lifecycle security controls must be declared.",
    category: "control",
    severity: "high",
  },
  {
    configurationKey: "requireOwnership",
    path: "ownership",
    code: "SECURITY_OWNERSHIP_MISSING",
    message: "Security ownership must be declared.",
    category: "ownership",
    severity: "high",
  },
  {
    configurationKey: "requireResponsibilities",
    path: "responsibilities",
    code: "SECURITY_RESPONSIBILITIES_MISSING",
    message: "Security responsibilities must be declared.",
    category: "responsibility",
    severity: "medium",
  },
  {
    configurationKey: "requireRoles",
    path: "roles",
    code: "SECURITY_ROLES_MISSING",
    message: "Security roles must be declared.",
    category: "role",
    severity: "medium",
  },
  {
    configurationKey: "requireApprovals",
    path: "approvals",
    code: "SECURITY_APPROVALS_MISSING",
    message: "Required security approvals must be declared.",
    category: "approval",
    severity: "high",
  },
  {
    configurationKey: "requireDeclaredAssets",
    path: "assets",
    code: "SECURITY_ASSETS_MISSING",
    message: "Lifecycle assets subject to security governance must be declared.",
    category: "asset",
    severity: "high",
  },
  {
    configurationKey: "requireProtectedResources",
    path: "protectedResources",
    code: "PROTECTED_RESOURCES_MISSING",
    message: "Protected lifecycle resources must be declared.",
    category: "resource",
    severity: "high",
  },
  {
    configurationKey: "requireConfidentiality",
    path: "securityProperties.confidentiality",
    code: "CONFIDENTIALITY_DECLARATION_MISSING",
    message: "Confidentiality requirements and posture must be declared.",
    category: "confidentiality",
    severity: "high",
  },
  {
    configurationKey: "requireIntegrity",
    path: "securityProperties.integrity",
    code: "INTEGRITY_DECLARATION_MISSING",
    message: "Integrity requirements and posture must be declared.",
    category: "integrity",
    severity: "high",
  },
  {
    configurationKey: "requireAvailability",
    path: "securityProperties.availability",
    code: "AVAILABILITY_DECLARATION_MISSING",
    message: "Availability requirements and posture must be declared.",
    category: "availability",
    severity: "high",
  },
  {
    configurationKey: "requireAuthentication",
    path: "identityAndAccess.authentication",
    code: "AUTHENTICATION_DECLARATION_MISSING",
    message: "The declared authentication posture must be provided.",
    category: "authentication",
    severity: "high",
  },
  {
    configurationKey: "requireAuthorization",
    path: "identityAndAccess.authorization",
    code: "AUTHORIZATION_DECLARATION_MISSING",
    message: "The declared authorization posture must be provided.",
    category: "authorization",
    severity: "high",
  },
  {
    configurationKey: "requireAccessControl",
    path: "identityAndAccess.accessControl",
    code: "ACCESS_CONTROL_DECLARATION_MISSING",
    message: "The declared access-control posture must be provided.",
    category: "access-control",
    severity: "high",
  },
  {
    configurationKey: "requireLeastPrivilege",
    path: "identityAndAccess.leastPrivilege",
    code: "LEAST_PRIVILEGE_DECLARATION_MISSING",
    message: "Least-privilege principles must be declared.",
    category: "least-privilege",
    severity: "high",
  },
  {
    configurationKey: "requireSegregationOfDuties",
    path: "identityAndAccess.segregationOfDuties",
    code: "SEGREGATION_OF_DUTIES_DECLARATION_MISSING",
    message: "Segregation-of-duties principles must be declared.",
    category: "segregation-of-duties",
    severity: "high",
  },
  {
    configurationKey: "requireIdentityGovernance",
    path: "identityAndAccess.identityGovernance",
    code: "IDENTITY_GOVERNANCE_DECLARATION_MISSING",
    message: "Identity governance must be declared.",
    category: "identity-governance",
    severity: "high",
  },
  {
    configurationKey: "requireCredentialManagement",
    path: "identityAndAccess.credentialManagement",
    code: "CREDENTIAL_MANAGEMENT_DECLARATION_MISSING",
    message: "Credential-management requirements must be declared.",
    category: "credential-management",
    severity: "high",
  },
  {
    configurationKey: "requireSecretManagement",
    path: "identityAndAccess.secretManagement",
    code: "SECRET_MANAGEMENT_DECLARATION_MISSING",
    message: "Secret-management requirements must be declared.",
    category: "secret-management",
    severity: "high",
  },
  {
    configurationKey: "requireDataProtection",
    path: "dataProtection",
    code: "DATA_PROTECTION_DECLARATION_MISSING",
    message: "Data-protection requirements and posture must be declared.",
    category: "data-protection",
    severity: "high",
  },
  {
    configurationKey: "requireEncryption",
    path: "cryptography.encryption",
    code: "ENCRYPTION_DECLARATION_MISSING",
    message: "Encryption requirements and posture must be declared.",
    category: "encryption",
    severity: "high",
  },
  {
    configurationKey: "requireKeyManagement",
    path: "cryptography.keyManagement",
    code: "KEY_MANAGEMENT_DECLARATION_MISSING",
    message: "Cryptographic key-management requirements must be declared.",
    category: "key-management",
    severity: "high",
  },
  {
    configurationKey: "requireLogging",
    path: "assurance.logging",
    code: "SECURITY_LOGGING_DECLARATION_MISSING",
    message: "Security logging requirements must be declared.",
    category: "logging",
    severity: "medium",
  },
  {
    configurationKey: "requireAuditability",
    path: "assurance.auditability",
    code: "SECURITY_AUDITABILITY_DECLARATION_MISSING",
    message: "Security auditability requirements must be declared.",
    category: "auditability",
    severity: "high",
  },
  {
    configurationKey: "requireSecurityMonitoring",
    path: "assurance.monitoring",
    code: "SECURITY_MONITORING_DECLARATION_MISSING",
    message: "The declarative security-monitoring posture must be provided.",
    category: "monitoring",
    severity: "medium",
  },
  {
    configurationKey: "requireVulnerabilityPosture",
    path: "exposure.vulnerabilityPosture",
    code: "VULNERABILITY_POSTURE_MISSING",
    message: "The declarative vulnerability posture must be provided.",
    category: "vulnerability",
    severity: "high",
  },
  {
    configurationKey: "requireThreatPosture",
    path: "exposure.threatPosture",
    code: "THREAT_POSTURE_MISSING",
    message: "The declarative threat posture must be provided.",
    category: "threat",
    severity: "high",
  },
  {
    configurationKey: "requireIncidentReadiness",
    path: "resilience.incidentReadiness",
    code: "INCIDENT_READINESS_DECLARATION_MISSING",
    message: "Incident readiness must be declared.",
    category: "incident-readiness",
    severity: "high",
  },
  {
    configurationKey: "requireBusinessContinuityAlignment",
    path: "resilience.businessContinuityAlignment",
    code: "BUSINESS_CONTINUITY_ALIGNMENT_MISSING",
    message: "Business-continuity alignment must be declared.",
    category: "business-continuity",
    severity: "high",
  },
  {
    configurationKey: "requireDisasterRecoveryAlignment",
    path: "resilience.disasterRecoveryAlignment",
    code: "DISASTER_RECOVERY_ALIGNMENT_MISSING",
    message: "Disaster-recovery alignment must be declared.",
    category: "disaster-recovery",
    severity: "high",
  },
  {
    configurationKey: "requireExceptionManagement",
    path: "exceptions",
    code: "SECURITY_EXCEPTION_MANAGEMENT_MISSING",
    message: "Security exception management must be declared.",
    category: "exception",
    severity: "medium",
  },
  {
    configurationKey: "requireWaiverManagement",
    path: "waivers",
    code: "SECURITY_WAIVER_MANAGEMENT_MISSING",
    message: "Security waiver management must be declared.",
    category: "waiver",
    severity: "medium",
  },
  {
    configurationKey: "requireValidity",
    path: "validity",
    code: "SECURITY_VALIDITY_MISSING",
    message: "Security validity and expiration information must be declared.",
    category: "validity",
    severity: "medium",
  },
  {
    configurationKey: "requireVersioning",
    path: "versioning",
    code: "SECURITY_VERSIONING_MISSING",
    message: "Security declaration versioning must be provided.",
    category: "versioning",
    severity: "medium",
  },
  {
    configurationKey: "requireTraceability",
    path: "traceability",
    code: "SECURITY_TRACEABILITY_MISSING",
    message: "Security traceability information must be declared.",
    category: "traceability",
    severity: "high",
  },
  {
    configurationKey: "requireProvenance",
    path: "provenance",
    code: "SECURITY_PROVENANCE_MISSING",
    message: "Security declaration provenance must be provided.",
    category: "provenance",
    severity: "high",
  },
  {
    configurationKey: "requireCompleteness",
    path: "quality.completeness",
    code: "SECURITY_COMPLETENESS_MISSING",
    message: "Security declaration completeness must be assessed.",
    category: "completeness",
    severity: "medium",
  },
  {
    configurationKey: "requireAccuracy",
    path: "quality.accuracy",
    code: "SECURITY_ACCURACY_MISSING",
    message: "Security declaration accuracy must be assessed.",
    category: "accuracy",
    severity: "medium",
  },
  {
    configurationKey: "requireConsistency",
    path: "quality.consistency",
    code: "SECURITY_CONSISTENCY_MISSING",
    message: "Security declaration consistency must be assessed.",
    category: "consistency",
    severity: "medium",
  },
  {
    configurationKey: "requireRegistryAlignment",
    path: "alignment.registry",
    code: "REGISTRY_ALIGNMENT_MISSING",
    message: "Alignment with the Lifecycle Registry stage must be declared.",
    category: "registry-alignment",
    severity: "high",
  },
  {
    configurationKey: "requireGovernanceAlignment",
    path: "alignment.governance",
    code: "GOVERNANCE_ALIGNMENT_MISSING",
    message: "Alignment with the Lifecycle Governance stage must be declared.",
    category: "governance-alignment",
    severity: "high",
  },
  {
    configurationKey: "requireComplianceAlignment",
    path: "alignment.compliance",
    code: "COMPLIANCE_ALIGNMENT_MISSING",
    message: "Alignment with the Lifecycle Compliance stage must be declared.",
    category: "compliance-alignment",
    severity: "high",
  },
  {
    configurationKey: "requireSecurityAlignment",
    path: "alignment.security",
    code: "SECURITY_ALIGNMENT_MISSING",
    message: "Internal lifecycle security alignment must be declared.",
    category: "security-alignment",
    severity: "high",
  },
];

const SEVERITY_WEIGHTS = {
  informational: 0,
  low: 1,
  medium: 3,
  high: 6,
  critical: 10,
};

const isPlainObject = (value) => {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
};

const deepClone = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item));
  }

  if (isPlainObject(value)) {
    return Object.keys(value).reduce((clone, key) => {
      clone[key] = deepClone(value[key]);
      return clone;
    }, {});
  }

  return value;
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

const immutableCopy = (value) => deepFreeze(deepClone(value));

const normalizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeToken = (value) =>
  normalizeString(value).toLowerCase().replace(/\s+/g, "-");

const normalizeBoolean = (value) => value === true;

const normalizeArray = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => deepClone(item));
};

const normalizeStringArray = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((item) => normalizeString(item))
        .filter((item) => item.length > 0),
    ),
  ).sort((left, right) => left.localeCompare(right));
};

const normalizeObject = (value) =>
  isPlainObject(value) ? deepClone(value) : {};

const hasMeaningfulValue = (value) => {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (typeof value === "boolean") {
    return true;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  return false;
};

const getValueAtPath = (source, path) => {
  if (!isPlainObject(source) || typeof path !== "string" || path.length === 0) {
    return undefined;
  }

  return path.split(".").reduce((current, segment) => {
    if (
      current === null ||
      current === undefined ||
      typeof current !== "object"
    ) {
      return undefined;
    }

    return current[segment];
  }, source);
};

const mergeConfiguration = (configuration) => {
  const suppliedConfiguration = normalizeObject(configuration);

  return {
    ...deepClone(DEFAULT_CONFIGURATION),
    ...suppliedConfiguration,
    acceptedSecurityStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedSecurityStatuses)
        .length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedSecurityStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedSecurityStatuses),
    acceptedClassificationLevels:
      normalizeStringArray(suppliedConfiguration.acceptedClassificationLevels)
        .length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedClassificationLevels,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedClassificationLevels),
    acceptedControlStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedControlStatuses)
        .length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedControlStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedControlStatuses),
    acceptedRiskLevels:
      normalizeStringArray(suppliedConfiguration.acceptedRiskLevels).length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedRiskLevels,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedRiskLevels),
    acceptedGapStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedGapStatuses).length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedGapStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedGapStatuses),
    acceptedExceptionStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedExceptionStatuses)
        .length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedExceptionStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedExceptionStatuses),
    acceptedApprovalStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedApprovalStatuses)
        .length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedApprovalStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedApprovalStatuses),
    acceptedActionStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedActionStatuses).length >
      0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedActionStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedActionStatuses),
    acceptedEscalationStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedEscalationStatuses)
        .length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedEscalationStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedEscalationStatuses),
    acceptedContestStatuses:
      normalizeStringArray(suppliedConfiguration.acceptedContestStatuses)
        .length > 0
        ? normalizeStringArray(
            suppliedConfiguration.acceptedContestStatuses,
          ).map(normalizeToken)
        : deepClone(DEFAULT_CONFIGURATION.acceptedContestStatuses),
    riskThresholds: {
      ...deepClone(DEFAULT_CONFIGURATION.riskThresholds),
      ...normalizeObject(suppliedConfiguration.riskThresholds),
    },
  };
};

const normalizeStatusCollection = (items) =>
  normalizeArray(items)
    .map((item, index) => {
      const normalizedItem = normalizeObject(item);

      return {
        index,
        id:
          normalizeString(normalizedItem.id) ||
          normalizeString(normalizedItem.code) ||
          `item-${index + 1}`,
        status: normalizeToken(normalizedItem.status),
        value: normalizedItem,
      };
    })
    .sort((left, right) => {
      const idComparison = left.id.localeCompare(right.id);

      return idComparison !== 0 ? idComparison : left.index - right.index;
    });

const createFinding = ({
  code,
  message,
  category,
  severity,
  path,
  expected = null,
  actual = null,
  source = STAGE_ID,
}) => ({
  code: normalizeString(code),
  message: normalizeString(message),
  category: normalizeToken(category),
  severity: normalizeToken(severity) || "medium",
  path: normalizeString(path),
  expected: deepClone(expected),
  actual: deepClone(actual),
  source: normalizeString(source),
});

const compareFindings = (left, right) => {
  const severityOrder = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
    informational: 4,
  };

  const severityComparison =
    (severityOrder[left.severity] ?? 99) -
    (severityOrder[right.severity] ?? 99);

  if (severityComparison !== 0) {
    return severityComparison;
  }

  const categoryComparison = left.category.localeCompare(right.category);

  if (categoryComparison !== 0) {
    return categoryComparison;
  }

  const codeComparison = left.code.localeCompare(right.code);

  if (codeComparison !== 0) {
    return codeComparison;
  }

  return left.path.localeCompare(right.path);
};

const evaluateRequiredDeclarations = (declaration, configuration) =>
  REQUIREMENT_DEFINITIONS.reduce((findings, requirement) => {
    if (!configuration[requirement.configurationKey]) {
      return findings;
    }

    const actualValue = getValueAtPath(declaration, requirement.path);

    if (!hasMeaningfulValue(actualValue)) {
      findings.push(
        createFinding({
          code: requirement.code,
          message: requirement.message,
          category: requirement.category,
          severity: requirement.severity,
          path: requirement.path,
          expected: "declared",
          actual: actualValue === undefined ? null : actualValue,
        }),
      );
    }

    return findings;
  }, []);

const evaluateAcceptedToken = ({
  value,
  acceptedValues,
  code,
  message,
  category,
  severity,
  path,
}) => {
  if (!hasMeaningfulValue(value)) {
    return [];
  }

  const normalizedValue = normalizeToken(value);

  if (acceptedValues.includes(normalizedValue)) {
    return [];
  }

  return [
    createFinding({
      code,
      message,
      category,
      severity,
      path,
      expected: acceptedValues,
      actual: normalizedValue,
    }),
  ];
};

const evaluateCollectionStatuses = ({
  collection,
  acceptedStatuses,
  code,
  message,
  category,
  severity,
  path,
}) =>
  normalizeStatusCollection(collection).reduce((findings, item) => {
    if (
      item.status.length > 0 &&
      !acceptedStatuses.includes(normalizeToken(item.status))
    ) {
      findings.push(
        createFinding({
          code,
          message,
          category,
          severity,
          path: `${path}.${item.id}.status`,
          expected: acceptedStatuses,
          actual: item.status,
        }),
      );
    }

    return findings;
  }, []);

const evaluateControlDeclarations = (declaration, configuration) => {
  const controls = normalizeStatusCollection(declaration.controls);
  const findings = [];

  controls.forEach((control) => {
    if (!hasMeaningfulValue(control.value.status)) {
      findings.push(
        createFinding({
          code: "SECURITY_CONTROL_STATUS_MISSING",
          message: "Each declared security control must declare its status.",
          category: "control",
          severity: "high",
          path: `controls.${control.id}.status`,
          expected: configuration.acceptedControlStatuses,
          actual: null,
        }),
      );
    } else if (
      !configuration.acceptedControlStatuses.includes(control.status)
    ) {
      findings.push(
        createFinding({
          code: "SECURITY_CONTROL_STATUS_INVALID",
          message:
            "A declared security control contains an unsupported status.",
          category: "control",
          severity: "medium",
          path: `controls.${control.id}.status`,
          expected: configuration.acceptedControlStatuses,
          actual: control.status,
        }),
      );
    }

    if (!hasMeaningfulValue(control.value.requirementIds)) {
      findings.push(
        createFinding({
          code: "SECURITY_CONTROL_REQUIREMENT_TRACEABILITY_MISSING",
          message:
            "Each declared security control must reference at least one security requirement.",
          category: "traceability",
          severity: "high",
          path: `controls.${control.id}.requirementIds`,
          expected: "one-or-more requirement identifiers",
          actual: control.value.requirementIds ?? null,
        }),
      );
    }

    if (!hasMeaningfulValue(control.value.owner)) {
      findings.push(
        createFinding({
          code: "SECURITY_CONTROL_OWNER_MISSING",
          message: "Each declared security control must identify an owner.",
          category: "ownership",
          severity: "medium",
          path: `controls.${control.id}.owner`,
          expected: "declared owner",
          actual: control.value.owner ?? null,
        }),
      );
    }
  });

  return findings;
};

const evaluateRiskDeclarations = (declaration, configuration) => {
  const risks = normalizeStatusCollection(declaration.risks);
  const findings = [];

  risks.forEach((risk) => {
    const riskLevel = normalizeToken(
      risk.value.level || risk.value.severity || risk.value.rating,
    );

    if (!hasMeaningfulValue(riskLevel)) {
      findings.push(
        createFinding({
          code: "SECURITY_RISK_LEVEL_MISSING",
          message: "Each declared security risk must provide a risk level.",
          category: "risk",
          severity: "high",
          path: `risks.${risk.id}.level`,
          expected: configuration.acceptedRiskLevels,
          actual: null,
        }),
      );
    } else if (!configuration.acceptedRiskLevels.includes(riskLevel)) {
      findings.push(
        createFinding({
          code: "SECURITY_RISK_LEVEL_INVALID",
          message:
            "A declared security risk contains an unsupported risk level.",
          category: "risk",
          severity: "medium",
          path: `risks.${risk.id}.level`,
          expected: configuration.acceptedRiskLevels,
          actual: riskLevel,
        }),
      );
    }

    if (!hasMeaningfulValue(risk.value.owner)) {
      findings.push(
        createFinding({
          code: "SECURITY_RISK_OWNER_MISSING",
          message: "Each declared security risk must identify an owner.",
          category: "ownership",
          severity: "high",
          path: `risks.${risk.id}.owner`,
          expected: "declared owner",
          actual: risk.value.owner ?? null,
        }),
      );
    }

    if (!hasMeaningfulValue(risk.value.treatment)) {
      findings.push(
        createFinding({
          code: "SECURITY_RISK_TREATMENT_MISSING",
          message:
            "Each declared security risk must provide a declarative treatment disposition.",
          category: "risk-treatment",
          severity: "high",
          path: `risks.${risk.id}.treatment`,
          expected: "declared treatment",
          actual: risk.value.treatment ?? null,
        }),
      );
    }
  });

  return findings;
};

const evaluateGapDeclarations = (declaration, configuration) => {
  const gaps = normalizeStatusCollection(declaration.gaps);
  const findings = [];

  gaps.forEach((gap) => {
    if (!hasMeaningfulValue(gap.value.status)) {
      findings.push(
        createFinding({
          code: "SECURITY_GAP_STATUS_MISSING",
          message: "Each declared security gap must provide a status.",
          category: "gap",
          severity: "high",
          path: `gaps.${gap.id}.status`,
          expected: configuration.acceptedGapStatuses,
          actual: null,
        }),
      );
    } else if (!configuration.acceptedGapStatuses.includes(gap.status)) {
      findings.push(
        createFinding({
          code: "SECURITY_GAP_STATUS_INVALID",
          message: "A declared security gap contains an unsupported status.",
          category: "gap",
          severity: "medium",
          path: `gaps.${gap.id}.status`,
          expected: configuration.acceptedGapStatuses,
          actual: gap.status,
        }),
      );
    }

    if (!hasMeaningfulValue(gap.value.owner)) {
      findings.push(
        createFinding({
          code: "SECURITY_GAP_OWNER_MISSING",
          message: "Each declared security gap must identify an owner.",
          category: "ownership",
          severity: "medium",
          path: `gaps.${gap.id}.owner`,
          expected: "declared owner",
          actual: gap.value.owner ?? null,
        }),
      );
    }

    if (
      !hasMeaningfulValue(gap.value.actionIds) &&
      !hasMeaningfulValue(gap.value.action)
    ) {
      findings.push(
        createFinding({
          code: "SECURITY_GAP_ACTION_MISSING",
          message:
            "Each declared security gap must reference a declarative action or action identifier.",
          category: "action",
          severity: "high",
          path: `gaps.${gap.id}.actionIds`,
          expected: "one-or-more actions",
          actual: gap.value.actionIds ?? gap.value.action ?? null,
        }),
      );
    }
  });

  return findings;
};

const evaluateTemporalDeclaration = ({
  collection,
  path,
  codePrefix,
  category,
}) =>
  normalizeStatusCollection(collection).reduce((findings, item) => {
    const validFrom = normalizeString(item.value.validFrom);
    const validUntil = normalizeString(
      item.value.validUntil ||
        item.value.expiresAt ||
        item.value.expirationDate,
    );

    if (
      validFrom.length > 0 &&
      validUntil.length > 0 &&
      validFrom > validUntil
    ) {
      findings.push(
        createFinding({
          code: `${codePrefix}_VALIDITY_RANGE_INVALID`,
          message:
            "The declared validity start must not be later than the declared validity end.",
          category,
          severity: "high",
          path: `${path}.${item.id}`,
          expected: {
            validFrom: "less-than-or-equal-to validUntil",
          },
          actual: {
            validFrom,
            validUntil,
          },
        }),
      );
    }

    return findings;
  }, []);

const calculateRiskScore = (findings) =>
  findings.reduce(
    (total, finding) =>
      total + (SEVERITY_WEIGHTS[finding.severity] ?? SEVERITY_WEIGHTS.medium),
    0,
  );

const determineRiskLevel = (riskScore, thresholds) => {
  const normalizedThresholds = {
    informational: Number.isFinite(thresholds.informational)
      ? thresholds.informational
      : DEFAULT_CONFIGURATION.riskThresholds.informational,
    low: Number.isFinite(thresholds.low)
      ? thresholds.low
      : DEFAULT_CONFIGURATION.riskThresholds.low,
    medium: Number.isFinite(thresholds.medium)
      ? thresholds.medium
      : DEFAULT_CONFIGURATION.riskThresholds.medium,
    high: Number.isFinite(thresholds.high)
      ? thresholds.high
      : DEFAULT_CONFIGURATION.riskThresholds.high,
    critical: Number.isFinite(thresholds.critical)
      ? thresholds.critical
      : DEFAULT_CONFIGURATION.riskThresholds.critical,
  };

  if (riskScore >= normalizedThresholds.critical) {
    return "critical";
  }

  if (riskScore >= normalizedThresholds.high) {
    return "high";
  }

  if (riskScore >= normalizedThresholds.medium) {
    return "medium";
  }

  if (riskScore >= normalizedThresholds.low) {
    return "low";
  }

  return "informational";
};

const calculateCompleteness = (declaration, configuration) => {
  const applicableRequirements = REQUIREMENT_DEFINITIONS.filter(
    (requirement) => configuration[requirement.configurationKey],
  );

  if (applicableRequirements.length === 0) {
    return {
      applicable: 0,
      satisfied: 0,
      missing: 0,
      ratio: 1,
      percentage: 100,
    };
  }

  const satisfied = applicableRequirements.reduce(
    (count, requirement) =>
      hasMeaningfulValue(getValueAtPath(declaration, requirement.path))
        ? count + 1
        : count,
    0,
  );

  const applicable = applicableRequirements.length;
  const missing = applicable - satisfied;
  const ratio = satisfied / applicable;

  return {
    applicable,
    satisfied,
    missing,
    ratio,
    percentage: Number((ratio * 100).toFixed(2)),
  };
};

const createCategorySummary = (findings) => {
  const summary = findings.reduce((accumulator, finding) => {
    const category = finding.category || "uncategorized";

    if (!accumulator[category]) {
      accumulator[category] = {
        category,
        total: 0,
        informational: 0,
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      };
    }

    accumulator[category].total += 1;

    if (Object.prototype.hasOwnProperty.call(accumulator[category], finding.severity)) {
      accumulator[category][finding.severity] += 1;
    }

    return accumulator;
  }, {});

  return Object.keys(summary)
    .sort((left, right) => left.localeCompare(right))
    .map((category) => summary[category]);
};

const createSeveritySummary = (findings) => ({
  total: findings.length,
  informational: findings.filter(
    (finding) => finding.severity === "informational",
  ).length,
  low: findings.filter((finding) => finding.severity === "low").length,
  medium: findings.filter((finding) => finding.severity === "medium").length,
  high: findings.filter((finding) => finding.severity === "high").length,
  critical: findings.filter((finding) => finding.severity === "critical")
    .length,
});

const normalizeSecurityDeclaration = (input) => {
  const source = normalizeObject(input);

  return {
    metadata: normalizeObject(source.metadata),
    scope: normalizeObject(source.scope),
    classification:
      typeof source.classification === "string"
        ? normalizeToken(source.classification)
        : normalizeObject(source.classification),
    posture:
      typeof source.posture === "string"
        ? normalizeToken(source.posture)
        : normalizeObject(source.posture),
    policies: normalizeArray(source.policies),
    standards: normalizeArray(source.standards),
    requirements: normalizeArray(source.requirements),
    controls: normalizeArray(source.controls),
    ownership: normalizeObject(source.ownership),
    responsibilities: normalizeArray(source.responsibilities),
    roles: normalizeArray(source.roles),
    approvals: normalizeArray(source.approvals),
    assets: normalizeArray(source.assets),
    protectedResources: normalizeArray(source.protectedResources),
    securityProperties: {
      confidentiality: normalizeObject(
        normalizeObject(source.securityProperties).confidentiality,
      ),
      integrity: normalizeObject(
        normalizeObject(source.securityProperties).integrity,
      ),
      availability: normalizeObject(
        normalizeObject(source.securityProperties).availability,
      ),
    },
    identityAndAccess: {
      authentication: normalizeObject(
        normalizeObject(source.identityAndAccess).authentication,
      ),
      authorization: normalizeObject(
        normalizeObject(source.identityAndAccess).authorization,
      ),
      accessControl: normalizeObject(
        normalizeObject(source.identityAndAccess).accessControl,
      ),
      leastPrivilege: normalizeObject(
        normalizeObject(source.identityAndAccess).leastPrivilege,
      ),
      segregationOfDuties: normalizeObject(
        normalizeObject(source.identityAndAccess).segregationOfDuties,
      ),
      identityGovernance: normalizeObject(
        normalizeObject(source.identityAndAccess).identityGovernance,
      ),
      credentialManagement: normalizeObject(
        normalizeObject(source.identityAndAccess).credentialManagement,
      ),
      secretManagement: normalizeObject(
        normalizeObject(source.identityAndAccess).secretManagement,
      ),
    },
    dataProtection: normalizeObject(source.dataProtection),
    cryptography: {
      encryption: normalizeObject(
        normalizeObject(source.cryptography).encryption,
      ),
      keyManagement: normalizeObject(
        normalizeObject(source.cryptography).keyManagement,
      ),
    },
    assurance: {
      logging: normalizeObject(normalizeObject(source.assurance).logging),
      auditability: normalizeObject(
        normalizeObject(source.assurance).auditability,
      ),
      monitoring: normalizeObject(
        normalizeObject(source.assurance).monitoring,
      ),
    },
    exposure: {
      vulnerabilityPosture: normalizeObject(
        normalizeObject(source.exposure).vulnerabilityPosture,
      ),
      threatPosture: normalizeObject(
        normalizeObject(source.exposure).threatPosture,
      ),
    },
    resilience: {
      incidentReadiness: normalizeObject(
        normalizeObject(source.resilience).incidentReadiness,
      ),
      businessContinuityAlignment: normalizeObject(
        normalizeObject(source.resilience).businessContinuityAlignment,
      ),
      disasterRecoveryAlignment: normalizeObject(
        normalizeObject(source.resilience).disasterRecoveryAlignment,
      ),
    },
    exceptions: normalizeArray(source.exceptions),
    waivers: normalizeArray(source.waivers),
    validity: normalizeObject(source.validity),
    versioning: normalizeObject(source.versioning),
    traceability: normalizeObject(source.traceability),
    provenance: normalizeObject(source.provenance),
    quality: {
      completeness: normalizeObject(
        normalizeObject(source.quality).completeness,
      ),
      accuracy: normalizeObject(normalizeObject(source.quality).accuracy),
      consistency: normalizeObject(
        normalizeObject(source.quality).consistency,
      ),
    },
    alignment: {
      registry: normalizeObject(normalizeObject(source.alignment).registry),
      governance: normalizeObject(
        normalizeObject(source.alignment).governance,
      ),
      compliance: normalizeObject(
        normalizeObject(source.alignment).compliance,
      ),
      security: normalizeObject(normalizeObject(source.alignment).security),
    },
    risks: normalizeArray(source.risks),
    gaps: normalizeArray(source.gaps || source.securityGaps),
    actions: normalizeArray(source.actions),
    escalations: normalizeArray(source.escalations),
    contests: normalizeArray(source.contests || source.contestations),
    extensions: normalizeObject(source.extensions),
  };
};

export class AIEnterprisePipelineLifecycleSecurityStage {
  static get stageId() {
    return STAGE_ID;
  }

  static get stageName() {
    return STAGE_NAME;
  }

  static get domain() {
    return STAGE_DOMAIN;
  }

  static get capability() {
    return STAGE_CAPABILITY;
  }

  static get version() {
    return STAGE_VERSION;
  }

  static get schemaVersion() {
    return STAGE_SCHEMA_VERSION;
  }

  constructor(configuration = {}) {
    this.configuration = immutableCopy(mergeConfiguration(configuration));
    this.metadata = immutableCopy({
      id: STAGE_ID,
      name: STAGE_NAME,
      domain: STAGE_DOMAIN,
      capability: STAGE_CAPABILITY,
      version: STAGE_VERSION,
      schemaVersion: STAGE_SCHEMA_VERSION,
      type: "enterprise-pipeline-lifecycle-stage",
      executionModel: "declarative-evaluation",
      characteristics: [
        "immutable",
        "deterministic",
        "side-effect-free",
        "metadata-driven",
        "configuration-driven",
        "policy-aware",
        "registry-aware",
        "governance-aware",
        "compliance-aware",
        "security-aware",
      ],
      prohibitedCapabilities: [
        "kernel-access",
        "cross-domain-import",
        "runtime-authentication",
        "runtime-authorization",
        "credential-verification",
        "secret-access",
        "cryptographic-operation",
        "security-scanning",
        "vulnerability-scanning",
        "threat-detection",
        "technical-control-execution",
        "workflow-execution",
        "runtime-remediation",
        "runtime-notification",
        "runtime-escalation",
        "external-access",
        "input-mutation",
      ],
      alignments: [
        "lifecycle-registry",
        "lifecycle-governance",
        "lifecycle-compliance",
        "lifecycle-security",
      ],
    });

    Object.freeze(this);
  }

  getMetadata() {
    return this.metadata;
  }

  getConfiguration() {
    return this.configuration;
  }

  evaluate(input = {}) {
    const declaration = normalizeSecurityDeclaration(input);

    if (!this.configuration.enabled) {
      return immutableCopy({
        stage: this.metadata,
        status: "disabled",
        outcome: "not-evaluated",
        securityState: "not-evaluated",
        compliant: null,
        complete: null,
        riskLevel: "informational",
        riskScore: 0,
        declaration,
        findings: [],
        gaps: [],
        risks: [],
        actions: declaration.actions,
        escalations: declaration.escalations,
        contests: declaration.contests,
        summary: {
          requirements: {
            applicable: 0,
            satisfied: 0,
            missing: 0,
            ratio: 1,
            percentage: 100,
          },
          findings: {
            total: 0,
            informational: 0,
            low: 0,
            medium: 0,
            high: 0,
            critical: 0,
          },
          categories: [],
        },
        alignment: declaration.alignment,
        traceability: declaration.traceability,
        provenance: declaration.provenance,
        versioning: declaration.versioning,
        validity: declaration.validity,
      });
    }

    const findings = [
      ...evaluateRequiredDeclarations(declaration, this.configuration),
      ...evaluateAcceptedToken({
        value:
          typeof declaration.classification === "string"
            ? declaration.classification
            : declaration.classification.level,
        acceptedValues: this.configuration.acceptedClassificationLevels,
        code: "SECURITY_CLASSIFICATION_INVALID",
        message:
          "The declared lifecycle security classification is not accepted by the stage configuration.",
        category: "classification",
        severity: "high",
        path: "classification",
      }),
      ...evaluateAcceptedToken({
        value:
          typeof declaration.posture === "string"
            ? declaration.posture
            : declaration.posture.status,
        acceptedValues: this.configuration.acceptedSecurityStatuses,
        code: "SECURITY_POSTURE_STATUS_INVALID",
        message:
          "The declared lifecycle security posture contains an unsupported status.",
        category: "posture",
        severity: "high",
        path: "posture.status",
      }),
      ...evaluateCollectionStatuses({
        collection: declaration.approvals,
        acceptedStatuses: this.configuration.acceptedApprovalStatuses,
        code: "SECURITY_APPROVAL_STATUS_INVALID",
        message: "A security approval contains an unsupported status.",
        category: "approval",
        severity: "medium",
        path: "approvals",
      }),
      ...evaluateCollectionStatuses({
        collection: declaration.exceptions,
        acceptedStatuses: this.configuration.acceptedExceptionStatuses,
        code: "SECURITY_EXCEPTION_STATUS_INVALID",
        message: "A security exception contains an unsupported status.",
        category: "exception",
        severity: "medium",
        path: "exceptions",
      }),
      ...evaluateCollectionStatuses({
        collection: declaration.waivers,
        acceptedStatuses: this.configuration.acceptedExceptionStatuses,
        code: "SECURITY_WAIVER_STATUS_INVALID",
        message: "A security waiver contains an unsupported status.",
        category: "waiver",
        severity: "medium",
        path: "waivers",
      }),
      ...evaluateCollectionStatuses({
        collection: declaration.actions,
        acceptedStatuses: this.configuration.acceptedActionStatuses,
        code: "SECURITY_ACTION_STATUS_INVALID",
        message: "A declarative security action contains an unsupported status.",
        category: "action",
        severity: "medium",
        path: "actions",
      }),
      ...evaluateCollectionStatuses({
        collection: declaration.escalations,
        acceptedStatuses: this.configuration.acceptedEscalationStatuses,
        code: "SECURITY_ESCALATION_STATUS_INVALID",
        message:
          "A declarative security escalation contains an unsupported status.",
        category: "escalation",
        severity: "medium",
        path: "escalations",
      }),
      ...evaluateCollectionStatuses({
        collection: declaration.contests,
        acceptedStatuses: this.configuration.acceptedContestStatuses,
        code: "SECURITY_CONTEST_STATUS_INVALID",
        message:
          "A declarative security contestation contains an unsupported status.",
        category: "contestation",
        severity: "medium",
        path: "contests",
      }),
      ...evaluateControlDeclarations(declaration, this.configuration),
      ...evaluateRiskDeclarations(declaration, this.configuration),
      ...evaluateGapDeclarations(declaration, this.configuration),
      ...evaluateTemporalDeclaration({
        collection: declaration.approvals,
        path: "approvals",
        codePrefix: "SECURITY_APPROVAL",
        category: "approval",
      }),
      ...evaluateTemporalDeclaration({
        collection: declaration.exceptions,
        path: "exceptions",
        codePrefix: "SECURITY_EXCEPTION",
        category: "exception",
      }),
      ...evaluateTemporalDeclaration({
        collection: declaration.waivers,
        path: "waivers",
        codePrefix: "SECURITY_WAIVER",
        category: "waiver",
      }),
      ...evaluateTemporalDeclaration({
        collection: declaration.actions,
        path: "actions",
        codePrefix: "SECURITY_ACTION",
        category: "action",
      }),
    ].sort(compareFindings);

    const completeness = calculateCompleteness(
      declaration,
      this.configuration,
    );
    const severitySummary = createSeveritySummary(findings);
    const categorySummary = createCategorySummary(findings);
    const riskScore = calculateRiskScore(findings);
    const riskLevel = determineRiskLevel(
      riskScore,
      this.configuration.riskThresholds,
    );

    const blockingFindings = findings.filter(
      (finding) =>
        finding.severity === "critical" || finding.severity === "high",
    );

    const compliant =
      blockingFindings.length === 0 &&
      (!this.configuration.strictMode || findings.length === 0);

    const securityState =
      findings.length === 0
        ? "secure-declaration-complete"
        : blockingFindings.length > 0
          ? "security-gaps-detected"
          : "security-review-required";

    const outcome = compliant
      ? "accepted"
      : blockingFindings.length > 0
        ? "rejected"
        : "conditionally-accepted";

    const declaredGapIdentifiers = normalizeStatusCollection(
      declaration.gaps,
    ).map((gap) => gap.id);

    const evaluatedGaps = findings.map((finding, index) => ({
      id: `evaluated-security-gap-${String(index + 1).padStart(3, "0")}`,
      code: finding.code,
      category: finding.category,
      severity: finding.severity,
      path: finding.path,
      status: "identified",
      source: STAGE_ID,
    }));

    const declaredRiskIdentifiers = normalizeStatusCollection(
      declaration.risks,
    ).map((risk) => risk.id);

    const result = {
      stage: this.metadata,
      status: "evaluated",
      outcome,
      securityState,
      compliant,
      complete: completeness.missing === 0,
      riskLevel,
      riskScore,
      declaration,
      findings,
      gaps: {
        declared: declaration.gaps,
        declaredIdentifiers: declaredGapIdentifiers,
        evaluated: evaluatedGaps,
        total: declaration.gaps.length + evaluatedGaps.length,
      },
      risks: {
        declared: declaration.risks,
        declaredIdentifiers: declaredRiskIdentifiers,
        evaluatedLevel: riskLevel,
        evaluatedScore: riskScore,
      },
      actions: declaration.actions,
      escalations: declaration.escalations,
      contests: declaration.contests,
      exceptions: declaration.exceptions,
      waivers: declaration.waivers,
      summary: {
        requirements: completeness,
        findings: severitySummary,
        categories: categorySummary,
        blockingFindings: blockingFindings.length,
        declaredControls: declaration.controls.length,
        declaredRequirements: declaration.requirements.length,
        declaredPolicies: declaration.policies.length,
        declaredStandards: declaration.standards.length,
        declaredAssets: declaration.assets.length,
        declaredProtectedResources: declaration.protectedResources.length,
        declaredRisks: declaration.risks.length,
        declaredGaps: declaration.gaps.length,
        declaredActions: declaration.actions.length,
        declaredEscalations: declaration.escalations.length,
        declaredContests: declaration.contests.length,
        declaredExceptions: declaration.exceptions.length,
        declaredWaivers: declaration.waivers.length,
      },
      alignment: declaration.alignment,
      traceability: declaration.traceability,
      provenance: declaration.provenance,
      versioning: declaration.versioning,
      validity: declaration.validity,
      guarantees: {
        deterministic: true,
        immutable: true,
        sideEffectFree: true,
        inputMutated: false,
        runtimeSecurityControlsExecuted: false,
        runtimeAuthenticationExecuted: false,
        runtimeAuthorizationExecuted: false,
        credentialsAccessed: false,
        secretsAccessed: false,
        vulnerabilityScanExecuted: false,
        threatDetectionExecuted: false,
        remediationExecuted: false,
        workflowExecuted: false,
        notificationExecuted: false,
        escalationExecuted: false,
        externalAccessPerformed: false,
        kernelAccessPerformed: false,
      },
    };

    return immutableCopy(result);
  }
}