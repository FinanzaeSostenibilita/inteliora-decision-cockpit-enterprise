/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Pipeline
 * Knowledge Audit Stage
 *
 * This stage evaluates exclusively the declarative auditability of
 * Enterprise Knowledge definitions through metadata, configuration and policy.
 *
 * Architectural properties:
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - Kernel-independent
 */

const STAGE_ID = "enterprise.pipeline.knowledge.audit";
const STAGE_NAME = "AIEnterprisePipelineKnowledgeAuditStage";
const STAGE_DOMAIN = "knowledge";
const STAGE_TYPE = "audit";
const STAGE_VERSION = "1.0.0";

const REPORT_ID = "enterprise.pipeline.knowledge.audit.report";
const REPORT_TYPE = "enterprise-knowledge-audit-report";
const REPORT_VERSION = "1.0.0";

const AUDIT_DIMENSIONS = Object.freeze([
  Object.freeze({
    id: "auditability",
    label: "Auditability",
    aliases: Object.freeze([
      "auditability",
      "auditable",
      "auditEnabled",
      "auditReady"
    ])
  }),
  Object.freeze({
    id: "auditRequirements",
    label: "Audit requirements",
    aliases: Object.freeze([
      "auditRequirements",
      "requirements",
      "requiredAuditRequirements"
    ])
  }),
  Object.freeze({
    id: "auditPolicies",
    label: "Applicable audit policies",
    aliases: Object.freeze([
      "auditPolicies",
      "applicableAuditPolicies",
      "policies"
    ])
  }),
  Object.freeze({
    id: "auditStandards",
    label: "Applicable audit standards",
    aliases: Object.freeze([
      "auditStandards",
      "applicableAuditStandards",
      "standards"
    ])
  }),
  Object.freeze({
    id: "auditFrameworks",
    label: "Applicable audit frameworks",
    aliases: Object.freeze([
      "auditFrameworks",
      "applicableAuditFrameworks",
      "frameworks"
    ])
  }),
  Object.freeze({
    id: "auditControls",
    label: "Applicable audit controls",
    aliases: Object.freeze([
      "auditControls",
      "applicableAuditControls",
      "controls"
    ])
  }),
  Object.freeze({
    id: "auditScopes",
    label: "Audit scopes",
    aliases: Object.freeze([
      "auditScopes",
      "scopes",
      "auditDomains"
    ])
  }),
  Object.freeze({
    id: "auditableClassifications",
    label: "Classifications subject to audit",
    aliases: Object.freeze([
      "auditableClassifications",
      "auditClassifications",
      "classifications"
    ])
  }),
  Object.freeze({
    id: "auditableCategories",
    label: "Categories subject to audit",
    aliases: Object.freeze([
      "auditableCategories",
      "auditCategories",
      "categories"
    ])
  }),
  Object.freeze({
    id: "auditableTypes",
    label: "Types subject to audit",
    aliases: Object.freeze([
      "auditableTypes",
      "auditTypes",
      "types"
    ])
  }),
  Object.freeze({
    id: "auditOwnership",
    label: "Audit ownership",
    aliases: Object.freeze([
      "auditOwnership",
      "ownership",
      "owner"
    ])
  }),
  Object.freeze({
    id: "auditResponsibilities",
    label: "Audit responsibilities",
    aliases: Object.freeze([
      "auditResponsibilities",
      "responsibilities",
      "responsibleParties"
    ])
  }),
  Object.freeze({
    id: "auditAccountability",
    label: "Audit accountability",
    aliases: Object.freeze([
      "auditAccountability",
      "accountability",
      "accountableParties"
    ])
  }),
  Object.freeze({
    id: "auditAuthorities",
    label: "Audit authorities",
    aliases: Object.freeze([
      "auditAuthorities",
      "authorities",
      "auditAuthority"
    ])
  }),
  Object.freeze({
    id: "auditIndependence",
    label: "Audit independence",
    aliases: Object.freeze([
      "auditIndependence",
      "independence",
      "independentAudit"
    ])
  }),
  Object.freeze({
    id: "auditSegregation",
    label: "Segregation of audit responsibilities",
    aliases: Object.freeze([
      "auditSegregation",
      "segregationOfDuties",
      "segregationOfResponsibilities",
      "auditResponsibilitySegregation"
    ])
  }),
  Object.freeze({
    id: "auditCriteria",
    label: "Audit criteria",
    aliases: Object.freeze([
      "auditCriteria",
      "criteria"
    ])
  }),
  Object.freeze({
    id: "auditObjectives",
    label: "Audit objectives",
    aliases: Object.freeze([
      "auditObjectives",
      "objectives"
    ])
  }),
  Object.freeze({
    id: "auditEvidence",
    label: "Declarative audit evidence",
    aliases: Object.freeze([
      "auditEvidence",
      "evidence",
      "declarativeEvidence"
    ])
  }),
  Object.freeze({
    id: "auditAttestations",
    label: "Declarative audit attestations",
    aliases: Object.freeze([
      "auditAttestations",
      "attestations",
      "declarativeAttestations"
    ])
  }),
  Object.freeze({
    id: "auditApprovals",
    label: "Declarative audit approvals",
    aliases: Object.freeze([
      "auditApprovals",
      "approvals",
      "declarativeApprovals"
    ])
  }),
  Object.freeze({
    id: "auditRecords",
    label: "Declarative audit records",
    aliases: Object.freeze([
      "auditRecords",
      "records",
      "declarativeRecords"
    ])
  }),
  Object.freeze({
    id: "declarativeAuditTrail",
    label: "Declarative audit trail",
    aliases: Object.freeze([
      "declarativeAuditTrail",
      "auditTrail",
      "trail"
    ])
  }),
  Object.freeze({
    id: "declarativeTraceability",
    label: "Declarative traceability",
    aliases: Object.freeze([
      "declarativeTraceability",
      "traceability",
      "auditTraceability"
    ])
  }),
  Object.freeze({
    id: "auditRequirementVersions",
    label: "Audit requirement versions",
    aliases: Object.freeze([
      "auditRequirementVersions",
      "requirementVersions",
      "versions"
    ])
  }),
  Object.freeze({
    id: "auditRequirementDependencies",
    label: "Audit requirement dependencies",
    aliases: Object.freeze([
      "auditRequirementDependencies",
      "requirementDependencies",
      "dependencies"
    ])
  }),
  Object.freeze({
    id: "authorizedAuditExceptions",
    label: "Authorized audit exceptions",
    aliases: Object.freeze([
      "authorizedAuditExceptions",
      "auditExceptions",
      "exceptions"
    ])
  }),
  Object.freeze({
    id: "authorizedAuditExemptions",
    label: "Authorized audit exemptions",
    aliases: Object.freeze([
      "authorizedAuditExemptions",
      "auditExemptions",
      "exemptions"
    ])
  }),
  Object.freeze({
    id: "authorizedAuditDerogations",
    label: "Authorized audit derogations",
    aliases: Object.freeze([
      "authorizedAuditDerogations",
      "auditDerogations",
      "derogations",
      "waivers"
    ])
  }),
  Object.freeze({
    id: "auditStatuses",
    label: "Audit statuses",
    aliases: Object.freeze([
      "auditStatuses",
      "statuses",
      "auditStatus"
    ])
  })
]);

const GAP_DIMENSIONS = Object.freeze([
  Object.freeze({
    id: "missingAuditRequirements",
    label: "Missing audit requirements",
    aliases: Object.freeze([
      "missingAuditRequirements",
      "auditRequirementsMissing"
    ])
  }),
  Object.freeze({
    id: "missingAuditControls",
    label: "Missing audit controls",
    aliases: Object.freeze([
      "missingAuditControls",
      "auditControlsMissing"
    ])
  }),
  Object.freeze({
    id: "missingAuditEvidence",
    label: "Missing audit evidence",
    aliases: Object.freeze([
      "missingAuditEvidence",
      "auditEvidenceMissing"
    ])
  }),
  Object.freeze({
    id: "missingAuditApprovals",
    label: "Missing audit approvals",
    aliases: Object.freeze([
      "missingAuditApprovals",
      "auditApprovalsMissing"
    ])
  }),
  Object.freeze({
    id: "declarativeConflicts",
    label: "Declarative conflicts",
    aliases: Object.freeze([
      "declarativeConflicts",
      "auditConflicts",
      "conflicts"
    ])
  }),
  Object.freeze({
    id: "auditOmissions",
    label: "Audit omissions",
    aliases: Object.freeze([
      "auditOmissions",
      "omissions"
    ])
  }),
  Object.freeze({
    id: "declarativeInconsistencies",
    label: "Declarative inconsistencies",
    aliases: Object.freeze([
      "declarativeInconsistencies",
      "auditInconsistencies",
      "inconsistencies"
    ])
  }),
  Object.freeze({
    id: "auditGaps",
    label: "Audit gaps",
    aliases: Object.freeze([
      "auditGaps",
      "gaps"
    ])
  })
]);

const AUDIT_SOURCE_KEYS = Object.freeze([
  "audit",
  "knowledgeAudit",
  "auditability"
]);

const STATUS_PRIORITY = Object.freeze({
  notDeclared: 0,
  declared: 1,
  partiallyAuditable: 2,
  auditable: 3,
  auditGap: 4,
  conflicted: 5
});

function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function deepFreeze(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName]);
  });

  return Object.freeze(value);
}

function cloneDeterministically(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => cloneDeterministically(entry));
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((clone, key) => {
        clone[key] = cloneDeterministically(value[key]);
        return clone;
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

  return undefined;
}

function normalizeObject(value) {
  if (!isPlainObject(value)) {
    return {};
  }

  const clone = cloneDeterministically(value);

  return isPlainObject(clone) ? clone : {};
}

function normalizeInput(input) {
  const normalizedInput = isPlainObject(input) ? input : {};

  return {
    metadata: normalizeObject(normalizedInput.metadata),
    configuration: normalizeObject(normalizedInput.configuration),
    policy: normalizeObject(normalizedInput.policy)
  };
}

function hasDeclarativeValue(value) {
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
    return value.some((entry) => hasDeclarativeValue(entry));
  }

  if (isPlainObject(value)) {
    return Object.keys(value).some((key) => hasDeclarativeValue(value[key]));
  }

  return false;
}

function normalizeComparableValue(value) {
  if (Array.isArray(value)) {
    return value
      .map((entry) => normalizeComparableValue(entry))
      .filter((entry) => entry !== undefined)
      .sort((left, right) =>
        JSON.stringify(left).localeCompare(JSON.stringify(right))
      );
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((normalized, key) => {
        const normalizedValue = normalizeComparableValue(value[key]);

        if (normalizedValue !== undefined) {
          normalized[key] = normalizedValue;
        }

        return normalized;
      }, {});
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (
    value === null ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  return undefined;
}

function createValueSignature(value) {
  return JSON.stringify(normalizeComparableValue(value));
}

function collectNestedAuditSources(source) {
  if (!isPlainObject(source)) {
    return [];
  }

  return AUDIT_SOURCE_KEYS.reduce(
    (sources, key) => {
      if (isPlainObject(source[key])) {
        sources.push({
          path: key,
          value: source[key]
        });
      }

      return sources;
    },
    [
      {
        path: "root",
        value: source
      }
    ]
  );
}

function findAliasDeclarations(sourceName, source, aliases) {
  const auditSources = collectNestedAuditSources(source);

  return auditSources.reduce((declarations, auditSource) => {
    aliases.forEach((alias) => {
      if (
        Object.prototype.hasOwnProperty.call(auditSource.value, alias) &&
        hasDeclarativeValue(auditSource.value[alias])
      ) {
        declarations.push({
          source: sourceName,
          path:
            auditSource.path === "root"
              ? alias
              : `${auditSource.path}.${alias}`,
          alias,
          value: cloneDeterministically(auditSource.value[alias])
        });
      }
    });

    return declarations;
  }, []);
}

function collectDimensionDeclarations(dimension, sources) {
  return [
    ...findAliasDeclarations(
      "metadata",
      sources.metadata,
      dimension.aliases
    ),
    ...findAliasDeclarations(
      "configuration",
      sources.configuration,
      dimension.aliases
    ),
    ...findAliasDeclarations(
      "policy",
      sources.policy,
      dimension.aliases
    )
  ];
}

function hasConflictingDeclarations(declarations) {
  const signatures = declarations.reduce((uniqueSignatures, declaration) => {
    const signature = createValueSignature(declaration.value);

    if (!uniqueSignatures.includes(signature)) {
      uniqueSignatures.push(signature);
    }

    return uniqueSignatures;
  }, []);

  return signatures.length > 1;
}

function evaluateDimension(dimension, sources) {
  const declarations = collectDimensionDeclarations(dimension, sources);
  const declaredSources = Array.from(
    new Set(declarations.map((declaration) => declaration.source))
  ).sort();
  const conflicting = hasConflictingDeclarations(declarations);

  return {
    id: dimension.id,
    label: dimension.label,
    status: declarations.length === 0
      ? "notDeclared"
      : conflicting
        ? "conflicted"
        : "declared",
    declared: declarations.length > 0,
    conflicting,
    declarationCount: declarations.length,
    declaredSources,
    declarations
  };
}

function normalizeReferenceCollection(value) {
  if (!hasDeclarativeValue(value)) {
    return [];
  }

  const values = Array.isArray(value) ? value : [value];

  const normalizedValues = values
    .map((entry) => normalizeComparableValue(entry))
    .filter((entry) => entry !== undefined);

  const uniqueValues = normalizedValues.reduce((entries, entry) => {
    const signature = JSON.stringify(entry);

    if (!entries.signatures.includes(signature)) {
      entries.signatures.push(signature);
      entries.values.push(entry);
    }

    return entries;
  }, {
    signatures: [],
    values: []
  });

  return uniqueValues.values.sort((left, right) =>
    JSON.stringify(left).localeCompare(JSON.stringify(right))
  );
}

function aggregateDeclaredValues(evaluation) {
  return normalizeReferenceCollection(
    evaluation.declarations.map((declaration) => declaration.value)
  );
}

function createGapEntry(evaluation) {
  return {
    id: evaluation.id,
    label: evaluation.label,
    declared: evaluation.declared,
    conflicting: evaluation.conflicting,
    declarationCount: evaluation.declarationCount,
    declaredSources: evaluation.declaredSources,
    entries: aggregateDeclaredValues(evaluation)
  };
}

function resolveExplicitAuditability(sources) {
  const declarations = [
    ...findAliasDeclarations("metadata", sources.metadata, [
      "auditability",
      "auditable",
      "auditEnabled",
      "auditReady"
    ]),
    ...findAliasDeclarations("configuration", sources.configuration, [
      "auditability",
      "auditable",
      "auditEnabled",
      "auditReady"
    ]),
    ...findAliasDeclarations("policy", sources.policy, [
      "auditability",
      "auditable",
      "auditEnabled",
      "auditReady"
    ])
  ];

  const booleanDeclarations = declarations.filter(
    (declaration) => typeof declaration.value === "boolean"
  );

  const enabled = booleanDeclarations.some(
    (declaration) => declaration.value === true
  );

  const disabled = booleanDeclarations.some(
    (declaration) => declaration.value === false
  );

  return {
    declared: declarations.length > 0,
    enabled,
    disabled,
    conflicted: enabled && disabled,
    declarations
  };
}

function resolveAuditStatus({
  auditDimensionEvaluations,
  gapDimensionEvaluations,
  explicitAuditability
}) {
  const declaredAuditDimensions = auditDimensionEvaluations.filter(
    (evaluation) => evaluation.declared
  );

  const conflictedAuditDimensions = auditDimensionEvaluations.filter(
    (evaluation) => evaluation.conflicting
  );

  const declaredGapDimensions = gapDimensionEvaluations.filter(
    (evaluation) => evaluation.declared
  );

  const conflictedGapDimensions = gapDimensionEvaluations.filter(
    (evaluation) => evaluation.conflicting
  );

  if (
    explicitAuditability.conflicted ||
    conflictedAuditDimensions.length > 0 ||
    conflictedGapDimensions.length > 0
  ) {
    return "conflicted";
  }

  if (declaredGapDimensions.length > 0) {
    return "auditGap";
  }

  if (
    explicitAuditability.enabled &&
    declaredAuditDimensions.length === AUDIT_DIMENSIONS.length
  ) {
    return "auditable";
  }

  if (
    explicitAuditability.enabled ||
    declaredAuditDimensions.length > 0
  ) {
    return declaredAuditDimensions.length === AUDIT_DIMENSIONS.length
      ? "auditable"
      : "partiallyAuditable";
  }

  if (explicitAuditability.disabled) {
    return "notDeclared";
  }

  return "notDeclared";
}

function createAuditSummary({
  auditStatus,
  auditDimensionEvaluations,
  gapDimensionEvaluations,
  explicitAuditability
}) {
  const declaredAuditDimensions = auditDimensionEvaluations.filter(
    (evaluation) => evaluation.declared
  );

  const missingAuditDimensions = auditDimensionEvaluations.filter(
    (evaluation) => !evaluation.declared
  );

  const conflictedAuditDimensions = auditDimensionEvaluations.filter(
    (evaluation) => evaluation.conflicting
  );

  const declaredGapDimensions = gapDimensionEvaluations.filter(
    (evaluation) => evaluation.declared
  );

  const conflictedGapDimensions = gapDimensionEvaluations.filter(
    (evaluation) => evaluation.conflicting
  );

  return {
    status: auditStatus,
    priority: STATUS_PRIORITY[auditStatus],
    explicitlyDeclared: explicitAuditability.declared,
    explicitlyEnabled: explicitAuditability.enabled,
    explicitlyDisabled: explicitAuditability.disabled,
    explicitDeclarationConflict: explicitAuditability.conflicted,
    totalAuditDimensions: AUDIT_DIMENSIONS.length,
    declaredAuditDimensions: declaredAuditDimensions.length,
    missingAuditDimensions: missingAuditDimensions.length,
    conflictedAuditDimensions: conflictedAuditDimensions.length,
    totalGapDimensions: GAP_DIMENSIONS.length,
    declaredGapDimensions: declaredGapDimensions.length,
    conflictedGapDimensions: conflictedGapDimensions.length,
    auditCoverageRatio:
      AUDIT_DIMENSIONS.length === 0
        ? 0
        : declaredAuditDimensions.length / AUDIT_DIMENSIONS.length,
    hasAuditGaps: declaredGapDimensions.length > 0,
    hasDeclarativeConflicts:
      explicitAuditability.conflicted ||
      conflictedAuditDimensions.length > 0 ||
      conflictedGapDimensions.length > 0
  };
}

function createFindings({
  auditDimensionEvaluations,
  gapDimensionEvaluations,
  explicitAuditability
}) {
  const missingDeclarations = auditDimensionEvaluations
    .filter((evaluation) => !evaluation.declared)
    .map((evaluation) => ({
      id: evaluation.id,
      label: evaluation.label,
      findingType: "missingDeclaration"
    }));

  const declarativeConflicts = [
    ...auditDimensionEvaluations,
    ...gapDimensionEvaluations
  ]
    .filter((evaluation) => evaluation.conflicting)
    .map((evaluation) => ({
      id: evaluation.id,
      label: evaluation.label,
      findingType: "declarativeConflict",
      declarations: evaluation.declarations
    }));

  const explicitAuditabilityConflicts = explicitAuditability.conflicted
    ? [
        {
          id: "explicitAuditability",
          label: "Explicit auditability",
          findingType: "declarativeConflict",
          declarations: explicitAuditability.declarations
        }
      ]
    : [];

  const declaredGaps = gapDimensionEvaluations
    .filter((evaluation) => evaluation.declared)
    .map((evaluation) => ({
      id: evaluation.id,
      label: evaluation.label,
      findingType: "declaredAuditGap",
      entries: aggregateDeclaredValues(evaluation)
    }));

  return {
    missingDeclarations,
    declarativeConflicts: [
      ...explicitAuditabilityConflicts,
      ...declarativeConflicts
    ],
    declaredGaps
  };
}

function createAuditReport(sources) {
  const auditDimensionEvaluations = AUDIT_DIMENSIONS.map((dimension) =>
    evaluateDimension(dimension, sources)
  );

  const gapDimensionEvaluations = GAP_DIMENSIONS.map((dimension) =>
    evaluateDimension(dimension, sources)
  );

  const explicitAuditability = resolveExplicitAuditability(sources);

  const auditStatus = resolveAuditStatus({
    auditDimensionEvaluations,
    gapDimensionEvaluations,
    explicitAuditability
  });

  const summary = createAuditSummary({
    auditStatus,
    auditDimensionEvaluations,
    gapDimensionEvaluations,
    explicitAuditability
  });

  const findings = createFindings({
    auditDimensionEvaluations,
    gapDimensionEvaluations,
    explicitAuditability
  });

  return {
    report: {
      id: REPORT_ID,
      type: REPORT_TYPE,
      version: REPORT_VERSION,
      domain: STAGE_DOMAIN,
      stage: STAGE_TYPE
    },
    stage: {
      id: STAGE_ID,
      name: STAGE_NAME,
      domain: STAGE_DOMAIN,
      type: STAGE_TYPE,
      version: STAGE_VERSION
    },
    evaluation: {
      mode: "declarative",
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
      knowledgeOnly: true,
      sources: [
        "metadata",
        "configuration",
        "policy"
      ]
    },
    audit: {
      status: auditStatus,
      summary,
      explicitAuditability,
      dimensions: auditDimensionEvaluations,
      gaps: gapDimensionEvaluations.map((evaluation) =>
        createGapEntry(evaluation)
      ),
      findings
    },
    sourceDeclarations: {
      metadata: cloneDeterministically(sources.metadata),
      configuration: cloneDeterministically(sources.configuration),
      policy: cloneDeterministically(sources.policy)
    }
  };
}

/**
 * Enterprise Knowledge Audit Stage.
 *
 * The stage performs only a deterministic declarative evaluation of the
 * metadata, configuration and policy supplied by the caller.
 *
 * It does not instantiate itself, execute automatically, access runtime
 * resources, orchestrate pipelines or mutate the supplied declarations.
 */
export class AIEnterprisePipelineKnowledgeAuditStage {
  static execute(input = {}) {
    const normalizedInput = normalizeInput(input);
    const report = createAuditReport(normalizedInput);

    return deepFreeze(report);
  }
}