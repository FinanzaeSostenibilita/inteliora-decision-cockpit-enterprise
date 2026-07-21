/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineKnowledgeGovernanceStage
 *
 * Enterprise declarative governance evaluation stage for Knowledge definitions.
 *
 * Architectural characteristics:
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - Kernel-independent
 */

const STAGE_NAME = "AIEnterprisePipelineKnowledgeGovernanceStage";

const REPORT_TYPE = "ENTERPRISE_KNOWLEDGE_GOVERNANCE_REPORT";

const GOVERNANCE_STATUS = Object.freeze({
  COMPLIANT: "COMPLIANT",
  PARTIALLY_COMPLIANT: "PARTIALLY_COMPLIANT",
  NON_COMPLIANT: "NON_COMPLIANT",
  NOT_EVALUATED: "NOT_EVALUATED",
});

const FINDING_SEVERITY = Object.freeze({
  CRITICAL: "CRITICAL",
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
  INFORMATIONAL: "INFORMATIONAL",
});

const FINDING_CATEGORY = Object.freeze({
  OWNERSHIP: "OWNERSHIP",
  RESPONSIBILITY: "RESPONSIBILITY",
  ACCOUNTABILITY: "ACCOUNTABILITY",
  AUTHORITY: "AUTHORITY",
  DECISION_RIGHTS: "DECISION_RIGHTS",
  STEWARDSHIP: "STEWARDSHIP",
  CUSTODIANSHIP: "CUSTODIANSHIP",
  CLASSIFICATION: "CLASSIFICATION",
  CATEGORY: "CATEGORY",
  TYPE: "TYPE",
  SCOPE: "SCOPE",
  LIFECYCLE: "LIFECYCLE",
  STATE: "STATE",
  VERSION: "VERSION",
  APPROVAL: "APPROVAL",
  PUBLICATION: "PUBLICATION",
  MODIFICATION: "MODIFICATION",
  REVIEW: "REVIEW",
  DEPRECATION: "DEPRECATION",
  ARCHIVAL: "ARCHIVAL",
  DELETION: "DELETION",
  SEGREGATION_OF_DUTIES: "SEGREGATION_OF_DUTIES",
  POLICY: "POLICY",
  CONFIGURATION: "CONFIGURATION",
  EXCEPTION: "EXCEPTION",
  GOVERNANCE_OMISSION: "GOVERNANCE_OMISSION",
  GOVERNANCE_CONFLICT: "GOVERNANCE_CONFLICT",
  DECLARATIVE_INCONSISTENCY: "DECLARATIVE_INCONSISTENCY",
  GOVERNANCE_GAP: "GOVERNANCE_GAP",
});

const DEFAULT_REQUIRED_GOVERNANCE_FIELDS = Object.freeze([
  "ownership",
  "responsibilities",
  "accountability",
  "authority",
  "decisionRights",
  "stewardship",
  "custodianship",
  "classification",
  "category",
  "type",
  "scope",
  "lifecycle",
  "state",
  "version",
  "approvals",
  "publicationRules",
  "modificationRules",
  "reviewRules",
  "deprecationRules",
  "archivalRules",
  "deletionRules",
  "segregationOfDuties",
  "applicablePolicies",
  "applicableConfigurations",
]);

const GOVERNANCE_FIELD_CATEGORIES = Object.freeze({
  ownership: FINDING_CATEGORY.OWNERSHIP,
  responsibilities: FINDING_CATEGORY.RESPONSIBILITY,
  accountability: FINDING_CATEGORY.ACCOUNTABILITY,
  authority: FINDING_CATEGORY.AUTHORITY,
  decisionRights: FINDING_CATEGORY.DECISION_RIGHTS,
  stewardship: FINDING_CATEGORY.STEWARDSHIP,
  custodianship: FINDING_CATEGORY.CUSTODIANSHIP,
  classification: FINDING_CATEGORY.CLASSIFICATION,
  category: FINDING_CATEGORY.CATEGORY,
  type: FINDING_CATEGORY.TYPE,
  scope: FINDING_CATEGORY.SCOPE,
  lifecycle: FINDING_CATEGORY.LIFECYCLE,
  state: FINDING_CATEGORY.STATE,
  version: FINDING_CATEGORY.VERSION,
  approvals: FINDING_CATEGORY.APPROVAL,
  publicationRules: FINDING_CATEGORY.PUBLICATION,
  modificationRules: FINDING_CATEGORY.MODIFICATION,
  reviewRules: FINDING_CATEGORY.REVIEW,
  deprecationRules: FINDING_CATEGORY.DEPRECATION,
  archivalRules: FINDING_CATEGORY.ARCHIVAL,
  deletionRules: FINDING_CATEGORY.DELETION,
  segregationOfDuties: FINDING_CATEGORY.SEGREGATION_OF_DUTIES,
  applicablePolicies: FINDING_CATEGORY.POLICY,
  applicableConfigurations: FINDING_CATEGORY.CONFIGURATION,
});

function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonEmptyArray(value) {
  return Array.isArray(value) && value.length > 0;
}

function isMeaningfulValue(value) {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  return true;
}

function normalizeString(value) {
  return isNonEmptyString(value) ? value.trim() : "";
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(
    value
      .filter(isNonEmptyString)
      .map((entry) => entry.trim())
  )].sort((left, right) => left.localeCompare(right));
}

function cloneDeterministically(value) {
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

function readPath(source, path) {
  if (!isPlainObject(source) || !isNonEmptyString(path)) {
    return undefined;
  }

  return path.split(".").reduce((currentValue, segment) => {
    if (
      currentValue === null ||
      currentValue === undefined ||
      typeof currentValue !== "object"
    ) {
      return undefined;
    }

    return currentValue[segment];
  }, source);
}

function firstDefinedValue(source, paths) {
  for (const path of paths) {
    const value = readPath(source, path);

    if (value !== undefined) {
      return value;
    }
  }

  return undefined;
}

function normalizeDefinitionCollection(metadata) {
  const sourceDefinitions = firstDefinedValue(metadata, [
    "definitions",
    "knowledgeDefinitions",
    "registry.definitions",
    "knowledge.definitions",
  ]);

  let definitions = [];

  if (Array.isArray(sourceDefinitions)) {
    definitions = sourceDefinitions;
  } else if (isPlainObject(sourceDefinitions)) {
    definitions = Object.keys(sourceDefinitions).map((key) => ({
      declarativeKey: key,
      ...sourceDefinitions[key],
    }));
  }

  return definitions
    .filter(isPlainObject)
    .map((definition, index) => {
      const identifier =
        normalizeString(
          firstDefinedValue(definition, [
            "id",
            "identifier",
            "knowledgeId",
            "definitionId",
            "key",
            "declarativeKey",
          ])
        ) || `UNIDENTIFIED_DEFINITION_${String(index + 1).padStart(4, "0")}`;

      return {
        identifier,
        sourceIndex: index,
        definition: cloneDeterministically(definition),
      };
    })
    .sort((left, right) => {
      const identifierComparison = left.identifier.localeCompare(
        right.identifier
      );

      if (identifierComparison !== 0) {
        return identifierComparison;
      }

      return left.sourceIndex - right.sourceIndex;
    });
}

function normalizeRequiredFields(configuration, policy) {
  const configuredFields = firstDefinedValue(configuration, [
    "knowledgeGovernance.requiredFields",
    "governance.requiredFields",
    "requiredGovernanceFields",
  ]);

  const policyFields = firstDefinedValue(policy, [
    "knowledgeGovernance.requiredFields",
    "governance.requiredFields",
    "requiredGovernanceFields",
  ]);

  const normalizedConfiguredFields = normalizeStringArray(configuredFields);
  const normalizedPolicyFields = normalizeStringArray(policyFields);

  const mergedFields = [
    ...DEFAULT_REQUIRED_GOVERNANCE_FIELDS,
    ...normalizedConfiguredFields,
    ...normalizedPolicyFields,
  ];

  return [...new Set(mergedFields)].sort((left, right) =>
    left.localeCompare(right)
  );
}

function normalizeAllowedValues(configuration, policy, governanceArea) {
  const configurationValues = firstDefinedValue(configuration, [
    `knowledgeGovernance.allowedValues.${governanceArea}`,
    `governance.allowedValues.${governanceArea}`,
    `allowedValues.${governanceArea}`,
  ]);

  const policyValues = firstDefinedValue(policy, [
    `knowledgeGovernance.allowedValues.${governanceArea}`,
    `governance.allowedValues.${governanceArea}`,
    `allowedValues.${governanceArea}`,
  ]);

  return [
    ...new Set([
      ...normalizeStringArray(configurationValues),
      ...normalizeStringArray(policyValues),
    ]),
  ].sort((left, right) => left.localeCompare(right));
}

function normalizeApplicableReferences(value) {
  if (Array.isArray(value)) {
    return normalizeStringArray(
      value.map((entry) => {
        if (isNonEmptyString(entry)) {
          return entry;
        }

        if (isPlainObject(entry)) {
          return firstDefinedValue(entry, [
            "id",
            "identifier",
            "name",
            "reference",
            "key",
          ]);
        }

        return "";
      })
    );
  }

  if (isPlainObject(value)) {
    return Object.keys(value).sort((left, right) =>
      left.localeCompare(right)
    );
  }

  if (isNonEmptyString(value)) {
    return [value.trim()];
  }

  return [];
}

function resolveGovernanceValue(definition, field) {
  const pathsByField = {
    ownership: [
      "governance.ownership",
      "ownership",
      "owner",
      "governance.owner",
    ],
    responsibilities: [
      "governance.responsibilities",
      "responsibilities",
      "responsibility",
    ],
    accountability: [
      "governance.accountability",
      "accountability",
      "accountable",
    ],
    authority: [
      "governance.authority",
      "authority",
      "governance.approvalAuthority",
      "approvalAuthority",
    ],
    decisionRights: [
      "governance.decisionRights",
      "decisionRights",
      "governance.decisions",
    ],
    stewardship: [
      "governance.stewardship",
      "stewardship",
      "steward",
      "governance.steward",
    ],
    custodianship: [
      "governance.custodianship",
      "custodianship",
      "custodian",
      "governance.custodian",
    ],
    classification: [
      "governance.classification",
      "classification",
      "metadata.classification",
    ],
    category: [
      "governance.category",
      "category",
      "metadata.category",
    ],
    type: [
      "governance.type",
      "type",
      "metadata.type",
      "knowledgeType",
    ],
    scope: [
      "governance.scope",
      "scope",
      "metadata.scope",
      "domain",
    ],
    lifecycle: [
      "governance.lifecycle",
      "lifecycle",
      "metadata.lifecycle",
    ],
    state: [
      "governance.state",
      "state",
      "status",
      "lifecycle.state",
    ],
    version: [
      "governance.version",
      "version",
      "metadata.version",
    ],
    approvals: [
      "governance.approvals",
      "approvals",
      "approval",
    ],
    publicationRules: [
      "governance.publicationRules",
      "publicationRules",
      "rules.publication",
    ],
    modificationRules: [
      "governance.modificationRules",
      "modificationRules",
      "rules.modification",
    ],
    reviewRules: [
      "governance.reviewRules",
      "reviewRules",
      "rules.review",
    ],
    deprecationRules: [
      "governance.deprecationRules",
      "deprecationRules",
      "rules.deprecation",
    ],
    archivalRules: [
      "governance.archivalRules",
      "archivalRules",
      "rules.archival",
    ],
    deletionRules: [
      "governance.deletionRules",
      "deletionRules",
      "rules.deletion",
    ],
    segregationOfDuties: [
      "governance.segregationOfDuties",
      "segregationOfDuties",
      "governance.sod",
    ],
    applicablePolicies: [
      "governance.applicablePolicies",
      "applicablePolicies",
      "policies",
      "policyReferences",
    ],
    applicableConfigurations: [
      "governance.applicableConfigurations",
      "applicableConfigurations",
      "configurationReferences",
      "configurations",
    ],
  };

  return firstDefinedValue(definition, pathsByField[field] || [field]);
}

function resolveAuthorizedExceptions(definition) {
  const exceptions = firstDefinedValue(definition, [
    "governance.authorizedExceptions",
    "authorizedExceptions",
    "governance.exceptions",
    "exceptions",
  ]);

  if (Array.isArray(exceptions)) {
    return exceptions
      .filter((entry) => isPlainObject(entry) || isNonEmptyString(entry))
      .map((entry, index) => {
        if (isNonEmptyString(entry)) {
          return {
            identifier: entry.trim(),
            authorized: false,
            authority: "",
            rationale: "",
            scope: [],
            sourceIndex: index,
          };
        }

        return {
          identifier:
            normalizeString(
              firstDefinedValue(entry, [
                "id",
                "identifier",
                "exceptionId",
                "name",
              ])
            ) || `UNIDENTIFIED_EXCEPTION_${String(index + 1).padStart(4, "0")}`,
          authorized:
            firstDefinedValue(entry, [
              "authorized",
              "isAuthorized",
              "approved",
            ]) === true,
          authority: normalizeString(
            firstDefinedValue(entry, [
              "authority",
              "authorizedBy",
              "approvedBy",
            ])
          ),
          rationale: normalizeString(
            firstDefinedValue(entry, [
              "rationale",
              "reason",
              "justification",
            ])
          ),
          scope: normalizeStringArray(
            firstDefinedValue(entry, [
              "scope",
              "fields",
              "governanceAreas",
            ])
          ),
          sourceIndex: index,
        };
      })
      .sort((left, right) => {
        const identifierComparison = left.identifier.localeCompare(
          right.identifier
        );

        if (identifierComparison !== 0) {
          return identifierComparison;
        }

        return left.sourceIndex - right.sourceIndex;
      });
  }

  return [];
}

function createFinding({
  definitionIdentifier,
  category,
  code,
  severity,
  message,
  field = "",
  expected = null,
  actual = null,
  relatedReferences = [],
}) {
  return {
    definitionIdentifier,
    category,
    code,
    severity,
    field,
    message,
    expected: cloneDeterministically(expected),
    actual: cloneDeterministically(actual),
    relatedReferences: normalizeStringArray(relatedReferences),
  };
}

function evaluateRequiredFields({
  definitionIdentifier,
  definition,
  requiredFields,
}) {
  const findings = [];

  requiredFields.forEach((field) => {
    const value = resolveGovernanceValue(definition, field);

    if (!isMeaningfulValue(value)) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category:
            GOVERNANCE_FIELD_CATEGORIES[field] ||
            FINDING_CATEGORY.GOVERNANCE_OMISSION,
          code: "REQUIRED_GOVERNANCE_FIELD_MISSING",
          severity: FINDING_SEVERITY.HIGH,
          field,
          message: `The required declarative governance field "${field}" is missing or empty.`,
          expected: {
            required: true,
            meaningfulValue: true,
          },
          actual: value === undefined ? null : value,
        })
      );
    }
  });

  return findings;
}

function evaluateAllowedGovernanceValues({
  definitionIdentifier,
  definition,
  configuration,
  policy,
}) {
  const findings = [];

  const evaluatedAreas = [
    "classification",
    "category",
    "type",
    "scope",
    "lifecycle",
    "state",
  ];

  evaluatedAreas.forEach((area) => {
    const allowedValues = normalizeAllowedValues(
      configuration,
      policy,
      area
    );

    if (allowedValues.length === 0) {
      return;
    }

    const actualValue = resolveGovernanceValue(definition, area);

    if (!isMeaningfulValue(actualValue)) {
      return;
    }

    const actualValues = Array.isArray(actualValue)
      ? normalizeStringArray(actualValue)
      : [normalizeString(String(actualValue))].filter(Boolean);

    const invalidValues = actualValues.filter(
      (value) => !allowedValues.includes(value)
    );

    if (invalidValues.length > 0) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category:
            GOVERNANCE_FIELD_CATEGORIES[area] ||
            FINDING_CATEGORY.DECLARATIVE_INCONSISTENCY,
          code: "GOVERNANCE_VALUE_NOT_ALLOWED",
          severity: FINDING_SEVERITY.MEDIUM,
          field: area,
          message: `The declarative governance field "${area}" contains values that are not allowed by the applicable configuration or policy.`,
          expected: allowedValues,
          actual: invalidValues,
        })
      );
    }
  });

  return findings;
}

function evaluateDecisionRights({
  definitionIdentifier,
  definition,
}) {
  const decisionRights = resolveGovernanceValue(
    definition,
    "decisionRights"
  );

  if (!isPlainObject(decisionRights)) {
    return [];
  }

  const requiredRights = [
    "create",
    "approve",
    "publish",
    "modify",
    "review",
    "deprecate",
    "archive",
    "delete",
  ];

  const missingRights = requiredRights.filter(
    (right) => !isMeaningfulValue(decisionRights[right])
  );

  if (missingRights.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionIdentifier,
      category: FINDING_CATEGORY.DECISION_RIGHTS,
      code: "DECISION_RIGHTS_INCOMPLETE",
      severity: FINDING_SEVERITY.MEDIUM,
      field: "decisionRights",
      message:
        "The declared decision rights do not cover all required Knowledge governance operations.",
      expected: requiredRights,
      actual: Object.keys(decisionRights).sort((left, right) =>
        left.localeCompare(right)
      ),
      relatedReferences: missingRights,
    }),
  ];
}

function evaluateApprovals({
  definitionIdentifier,
  definition,
}) {
  const approvals = resolveGovernanceValue(definition, "approvals");

  if (!isMeaningfulValue(approvals)) {
    return [];
  }

  const normalizedApprovals = Array.isArray(approvals)
    ? approvals
    : [approvals];

  const findings = [];

  normalizedApprovals.forEach((approval, index) => {
    if (!isPlainObject(approval)) {
      return;
    }

    const authority = firstDefinedValue(approval, [
      "authority",
      "approvedBy",
      "approver",
      "role",
    ]);

    const state = firstDefinedValue(approval, [
      "state",
      "status",
      "approvalState",
    ]);

    if (!isMeaningfulValue(authority)) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category: FINDING_CATEGORY.APPROVAL,
          code: "APPROVAL_AUTHORITY_MISSING",
          severity: FINDING_SEVERITY.HIGH,
          field: `approvals[${index}].authority`,
          message:
            "A declared approval does not identify its approval authority.",
          expected: {
            meaningfulAuthority: true,
          },
          actual: null,
        })
      );
    }

    if (!isMeaningfulValue(state)) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category: FINDING_CATEGORY.APPROVAL,
          code: "APPROVAL_STATE_MISSING",
          severity: FINDING_SEVERITY.MEDIUM,
          field: `approvals[${index}].state`,
          message:
            "A declared approval does not identify its declarative state.",
          expected: {
            meaningfulState: true,
          },
          actual: null,
        })
      );
    }
  });

  return findings;
}

function evaluateSegregationOfDuties({
  definitionIdentifier,
  definition,
}) {
  const findings = [];

  const ownership = normalizeApplicableReferences(
    resolveGovernanceValue(definition, "ownership")
  );

  const accountability = normalizeApplicableReferences(
    resolveGovernanceValue(definition, "accountability")
  );

  const authority = normalizeApplicableReferences(
    resolveGovernanceValue(definition, "authority")
  );

  const stewardship = normalizeApplicableReferences(
    resolveGovernanceValue(definition, "stewardship")
  );

  const custodianship = normalizeApplicableReferences(
    resolveGovernanceValue(definition, "custodianship")
  );

  const segregationDeclaration = resolveGovernanceValue(
    definition,
    "segregationOfDuties"
  );

  const declaredRestrictions = isPlainObject(segregationDeclaration)
    ? firstDefinedValue(segregationDeclaration, [
        "restrictedRoleCombinations",
        "prohibitedCombinations",
        "conflicts",
      ])
    : undefined;

  const restrictedCombinations = Array.isArray(declaredRestrictions)
    ? declaredRestrictions
        .filter(Array.isArray)
        .map((combination) => normalizeStringArray(combination))
        .filter((combination) => combination.length > 1)
    : [
        ["ownership", "authority"],
        ["stewardship", "custodianship"],
        ["accountability", "authority"],
      ];

  const roleAssignments = {
    ownership,
    accountability,
    authority,
    stewardship,
    custodianship,
  };

  restrictedCombinations.forEach((combination) => {
    for (let leftIndex = 0; leftIndex < combination.length; leftIndex += 1) {
      for (
        let rightIndex = leftIndex + 1;
        rightIndex < combination.length;
        rightIndex += 1
      ) {
        const leftRole = combination[leftIndex];
        const rightRole = combination[rightIndex];

        const leftAssignments = roleAssignments[leftRole] || [];
        const rightAssignments = roleAssignments[rightRole] || [];

        const overlaps = leftAssignments.filter((assignment) =>
          rightAssignments.includes(assignment)
        );

        if (overlaps.length > 0) {
          findings.push(
            createFinding({
              definitionIdentifier,
              category: FINDING_CATEGORY.SEGREGATION_OF_DUTIES,
              code: "SEGREGATION_OF_DUTIES_CONFLICT",
              severity: FINDING_SEVERITY.HIGH,
              field: "segregationOfDuties",
              message: `The same declared actor is assigned to governance roles "${leftRole}" and "${rightRole}", which are configured as segregated.`,
              expected: {
                segregatedRoles: [leftRole, rightRole],
              },
              actual: {
                conflictingAssignments: overlaps,
              },
              relatedReferences: overlaps,
            })
          );
        }
      }
    }
  });

  return findings;
}

function evaluateLifecycleConsistency({
  definitionIdentifier,
  definition,
}) {
  const lifecycle = resolveGovernanceValue(definition, "lifecycle");
  const state = resolveGovernanceValue(definition, "state");

  if (!isPlainObject(lifecycle) || !isMeaningfulValue(state)) {
    return [];
  }

  const allowedStates = normalizeStringArray(
    firstDefinedValue(lifecycle, [
      "allowedStates",
      "states",
      "permittedStates",
    ])
  );

  if (allowedStates.length === 0) {
    return [];
  }

  const normalizedState = normalizeString(String(state));

  if (allowedStates.includes(normalizedState)) {
    return [];
  }

  return [
    createFinding({
      definitionIdentifier,
      category: FINDING_CATEGORY.DECLARATIVE_INCONSISTENCY,
      code: "STATE_NOT_ALLOWED_BY_LIFECYCLE",
      severity: FINDING_SEVERITY.HIGH,
      field: "state",
      message:
        "The declared Knowledge state is not included in the states allowed by the declared lifecycle.",
      expected: allowedStates,
      actual: normalizedState,
    }),
  ];
}

function evaluateVersionGovernance({
  definitionIdentifier,
  definition,
}) {
  const version = resolveGovernanceValue(definition, "version");

  if (!isMeaningfulValue(version)) {
    return [];
  }

  if (isNonEmptyString(version)) {
    return [];
  }

  if (isPlainObject(version)) {
    const identifier = firstDefinedValue(version, [
      "id",
      "identifier",
      "number",
      "value",
      "label",
    ]);

    if (isMeaningfulValue(identifier)) {
      return [];
    }
  }

  return [
    createFinding({
      definitionIdentifier,
      category: FINDING_CATEGORY.VERSION,
      code: "VERSION_DECLARATION_INVALID",
      severity: FINDING_SEVERITY.MEDIUM,
      field: "version",
      message:
        "The declared Knowledge version does not contain a deterministic version identifier.",
      expected: {
        stringOrObjectWithIdentifier: true,
      },
      actual: version,
    }),
  ];
}

function evaluatePolicyReferences({
  definitionIdentifier,
  definition,
  policy,
}) {
  const findings = [];

  const applicablePolicies = normalizeApplicableReferences(
    resolveGovernanceValue(definition, "applicablePolicies")
  );

  const availablePolicyDefinitions = firstDefinedValue(policy, [
    "definitions",
    "policies",
    "knowledgeGovernance.policies",
    "governance.policies",
  ]);

  if (!isPlainObject(availablePolicyDefinitions)) {
    return findings;
  }

  const availablePolicyIdentifiers = Object.keys(
    availablePolicyDefinitions
  ).sort((left, right) => left.localeCompare(right));

  const unresolvedPolicies = applicablePolicies.filter(
    (policyIdentifier) =>
      !availablePolicyIdentifiers.includes(policyIdentifier)
  );

  if (unresolvedPolicies.length > 0) {
    findings.push(
      createFinding({
        definitionIdentifier,
        category: FINDING_CATEGORY.POLICY,
        code: "APPLICABLE_POLICY_REFERENCE_UNRESOLVED",
        severity: FINDING_SEVERITY.HIGH,
        field: "applicablePolicies",
        message:
          "One or more declared applicable policy references cannot be resolved in the supplied policy input.",
        expected: availablePolicyIdentifiers,
        actual: unresolvedPolicies,
        relatedReferences: unresolvedPolicies,
      })
    );
  }

  return findings;
}

function evaluateConfigurationReferences({
  definitionIdentifier,
  definition,
  configuration,
}) {
  const findings = [];

  const applicableConfigurations = normalizeApplicableReferences(
    resolveGovernanceValue(definition, "applicableConfigurations")
  );

  const availableConfigurationDefinitions = firstDefinedValue(configuration, [
    "definitions",
    "configurations",
    "knowledgeGovernance.configurations",
    "governance.configurations",
  ]);

  if (!isPlainObject(availableConfigurationDefinitions)) {
    return findings;
  }

  const availableConfigurationIdentifiers = Object.keys(
    availableConfigurationDefinitions
  ).sort((left, right) => left.localeCompare(right));

  const unresolvedConfigurations = applicableConfigurations.filter(
    (configurationIdentifier) =>
      !availableConfigurationIdentifiers.includes(configurationIdentifier)
  );

  if (unresolvedConfigurations.length > 0) {
    findings.push(
      createFinding({
        definitionIdentifier,
        category: FINDING_CATEGORY.CONFIGURATION,
        code: "APPLICABLE_CONFIGURATION_REFERENCE_UNRESOLVED",
        severity: FINDING_SEVERITY.MEDIUM,
        field: "applicableConfigurations",
        message:
          "One or more declared applicable configuration references cannot be resolved in the supplied configuration input.",
        expected: availableConfigurationIdentifiers,
        actual: unresolvedConfigurations,
        relatedReferences: unresolvedConfigurations,
      })
    );
  }

  return findings;
}

function evaluateAuthorizedExceptions({
  definitionIdentifier,
  definition,
}) {
  const exceptions = resolveAuthorizedExceptions(definition);
  const findings = [];

  exceptions.forEach((exception) => {
    if (!exception.authorized) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category: FINDING_CATEGORY.EXCEPTION,
          code: "GOVERNANCE_EXCEPTION_NOT_AUTHORIZED",
          severity: FINDING_SEVERITY.HIGH,
          field: "authorizedExceptions",
          message:
            "A declared governance exception is not explicitly authorized.",
          expected: {
            authorized: true,
            authorityDeclared: true,
            rationaleDeclared: true,
          },
          actual: exception,
          relatedReferences: [exception.identifier],
        })
      );

      return;
    }

    if (!isNonEmptyString(exception.authority)) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category: FINDING_CATEGORY.EXCEPTION,
          code: "GOVERNANCE_EXCEPTION_AUTHORITY_MISSING",
          severity: FINDING_SEVERITY.HIGH,
          field: "authorizedExceptions.authority",
          message:
            "An authorized governance exception does not declare its authorizing authority.",
          expected: {
            meaningfulAuthority: true,
          },
          actual: exception,
          relatedReferences: [exception.identifier],
        })
      );
    }

    if (!isNonEmptyString(exception.rationale)) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category: FINDING_CATEGORY.EXCEPTION,
          code: "GOVERNANCE_EXCEPTION_RATIONALE_MISSING",
          severity: FINDING_SEVERITY.MEDIUM,
          field: "authorizedExceptions.rationale",
          message:
            "An authorized governance exception does not declare its rationale.",
          expected: {
            meaningfulRationale: true,
          },
          actual: exception,
          relatedReferences: [exception.identifier],
        })
      );
    }
  });

  return findings;
}

function detectDeclarativeConflicts({
  definitionIdentifier,
  definition,
}) {
  const findings = [];

  const state = normalizeString(
    String(resolveGovernanceValue(definition, "state") || "")
  ).toUpperCase();

  const publicationRules = resolveGovernanceValue(
    definition,
    "publicationRules"
  );

  const deletionRules = resolveGovernanceValue(
    definition,
    "deletionRules"
  );

  const archivalRules = resolveGovernanceValue(
    definition,
    "archivalRules"
  );

  const publicationAllowed = isPlainObject(publicationRules)
    ? firstDefinedValue(publicationRules, [
        "allowed",
        "enabled",
        "permitted",
      ])
    : undefined;

  const deletionAllowed = isPlainObject(deletionRules)
    ? firstDefinedValue(deletionRules, [
        "allowed",
        "enabled",
        "permitted",
      ])
    : undefined;

  const archivalRequired = isPlainObject(archivalRules)
    ? firstDefinedValue(archivalRules, [
        "requiredBeforeDeletion",
        "mandatoryBeforeDeletion",
      ])
    : undefined;

  if (
    ["DEPRECATED", "ARCHIVED", "DELETED"].includes(state) &&
    publicationAllowed === true
  ) {
    findings.push(
      createFinding({
        definitionIdentifier,
        category: FINDING_CATEGORY.GOVERNANCE_CONFLICT,
        code: "PUBLICATION_STATE_CONFLICT",
        severity: FINDING_SEVERITY.HIGH,
        field: "publicationRules",
        message:
          "The declared publication rule allows publication while the declared Knowledge state is deprecated, archived or deleted.",
        expected: {
          publicationAllowed: false,
          conflictingStates: ["DEPRECATED", "ARCHIVED", "DELETED"],
        },
        actual: {
          state,
          publicationAllowed,
        },
      })
    );
  }

  if (deletionAllowed === true && archivalRequired === true) {
    const archivalExecutionRequired = firstDefinedValue(deletionRules, [
      "requiresArchival",
      "archiveBeforeDeletion",
    ]);

    if (archivalExecutionRequired !== true) {
      findings.push(
        createFinding({
          definitionIdentifier,
          category: FINDING_CATEGORY.GOVERNANCE_CONFLICT,
          code: "DELETION_ARCHIVAL_RULE_CONFLICT",
          severity: FINDING_SEVERITY.HIGH,
          field: "deletionRules",
          message:
            "Deletion is allowed, but the deletion rule does not enforce the archival prerequisite declared by the archival rules.",
          expected: {
            archiveBeforeDeletion: true,
          },
          actual: {
            deletionAllowed,
            archivalRequired,
            archiveBeforeDeletion: archivalExecutionRequired,
          },
        })
      );
    }
  }

  return findings;
}

function sortFindings(findings) {
  return [...findings].sort((left, right) => {
    const definitionComparison =
      left.definitionIdentifier.localeCompare(
        right.definitionIdentifier
      );

    if (definitionComparison !== 0) {
      return definitionComparison;
    }

    const severityOrder = {
      [FINDING_SEVERITY.CRITICAL]: 0,
      [FINDING_SEVERITY.HIGH]: 1,
      [FINDING_SEVERITY.MEDIUM]: 2,
      [FINDING_SEVERITY.LOW]: 3,
      [FINDING_SEVERITY.INFORMATIONAL]: 4,
    };

    const severityComparison =
      severityOrder[left.severity] - severityOrder[right.severity];

    if (severityComparison !== 0) {
      return severityComparison;
    }

    const categoryComparison = left.category.localeCompare(
      right.category
    );

    if (categoryComparison !== 0) {
      return categoryComparison;
    }

    const codeComparison = left.code.localeCompare(right.code);

    if (codeComparison !== 0) {
      return codeComparison;
    }

    return left.field.localeCompare(right.field);
  });
}

function calculateDefinitionStatus(findings) {
  if (!Array.isArray(findings)) {
    return GOVERNANCE_STATUS.NOT_EVALUATED;
  }

  if (findings.length === 0) {
    return GOVERNANCE_STATUS.COMPLIANT;
  }

  const containsCriticalOrHigh = findings.some(
    (finding) =>
      finding.severity === FINDING_SEVERITY.CRITICAL ||
      finding.severity === FINDING_SEVERITY.HIGH
  );

  if (containsCriticalOrHigh) {
    return GOVERNANCE_STATUS.NON_COMPLIANT;
  }

  return GOVERNANCE_STATUS.PARTIALLY_COMPLIANT;
}

function calculateOverallStatus(definitionReports) {
  if (definitionReports.length === 0) {
    return GOVERNANCE_STATUS.NOT_EVALUATED;
  }

  if (
    definitionReports.some(
      (report) => report.status === GOVERNANCE_STATUS.NON_COMPLIANT
    )
  ) {
    return GOVERNANCE_STATUS.NON_COMPLIANT;
  }

  if (
    definitionReports.some(
      (report) =>
        report.status === GOVERNANCE_STATUS.PARTIALLY_COMPLIANT
    )
  ) {
    return GOVERNANCE_STATUS.PARTIALLY_COMPLIANT;
  }

  return GOVERNANCE_STATUS.COMPLIANT;
}

function countFindingsBySeverity(findings) {
  return Object.values(FINDING_SEVERITY).reduce(
    (counts, severity) => {
      counts[severity] = findings.filter(
        (finding) => finding.severity === severity
      ).length;

      return counts;
    },
    {}
  );
}

function countFindingsByCategory(findings) {
  return Object.values(FINDING_CATEGORY).reduce(
    (counts, category) => {
      const count = findings.filter(
        (finding) => finding.category === category
      ).length;

      if (count > 0) {
        counts[category] = count;
      }

      return counts;
    },
    {}
  );
}

function buildDefinitionGovernanceSnapshot(definition) {
  return Object.keys(GOVERNANCE_FIELD_CATEGORIES)
    .sort((left, right) => left.localeCompare(right))
    .reduce((snapshot, field) => {
      const value = resolveGovernanceValue(definition, field);

      snapshot[field] =
        value === undefined
          ? null
          : cloneDeterministically(value);

      return snapshot;
    }, {});
}

function evaluateDefinition({
  definitionIdentifier,
  definition,
  configuration,
  policy,
  requiredFields,
}) {
  const findings = sortFindings([
    ...evaluateRequiredFields({
      definitionIdentifier,
      definition,
      requiredFields,
    }),
    ...evaluateAllowedGovernanceValues({
      definitionIdentifier,
      definition,
      configuration,
      policy,
    }),
    ...evaluateDecisionRights({
      definitionIdentifier,
      definition,
    }),
    ...evaluateApprovals({
      definitionIdentifier,
      definition,
    }),
    ...evaluateSegregationOfDuties({
      definitionIdentifier,
      definition,
    }),
    ...evaluateLifecycleConsistency({
      definitionIdentifier,
      definition,
    }),
    ...evaluateVersionGovernance({
      definitionIdentifier,
      definition,
    }),
    ...evaluatePolicyReferences({
      definitionIdentifier,
      definition,
      policy,
    }),
    ...evaluateConfigurationReferences({
      definitionIdentifier,
      definition,
      configuration,
    }),
    ...evaluateAuthorizedExceptions({
      definitionIdentifier,
      definition,
    }),
    ...detectDeclarativeConflicts({
      definitionIdentifier,
      definition,
    }),
  ]);

  return {
    definitionIdentifier,
    status: calculateDefinitionStatus(findings),
    governanceSnapshot: buildDefinitionGovernanceSnapshot(definition),
    authorizedExceptions: resolveAuthorizedExceptions(definition).map(
      ({ sourceIndex, ...exception }) => exception
    ),
    findingCount: findings.length,
    findings,
  };
}

/**
 * Evaluates exclusively the declarative governance of Enterprise Knowledge
 * definitions supplied through metadata, configuration and policy.
 */
export class AIEnterprisePipelineKnowledgeGovernanceStage {
  /**
   * Executes the declarative Knowledge governance evaluation.
   *
   * @param {object} input
   * @param {object} input.metadata
   * @param {object} input.configuration
   * @param {object} input.policy
   * @returns {Readonly<object>} Immutable Enterprise Knowledge Governance Report.
   */
  execute({
    metadata = {},
    configuration = {},
    policy = {},
  } = {}) {
    const normalizedMetadata = isPlainObject(metadata)
      ? cloneDeterministically(metadata)
      : {};

    const normalizedConfiguration = isPlainObject(configuration)
      ? cloneDeterministically(configuration)
      : {};

    const normalizedPolicy = isPlainObject(policy)
      ? cloneDeterministically(policy)
      : {};

    const requiredFields = normalizeRequiredFields(
      normalizedConfiguration,
      normalizedPolicy
    );

    const normalizedDefinitions = normalizeDefinitionCollection(
      normalizedMetadata
    );

    const definitionReports = normalizedDefinitions.map(
      ({ identifier, definition }) =>
        evaluateDefinition({
          definitionIdentifier: identifier,
          definition,
          configuration: normalizedConfiguration,
          policy: normalizedPolicy,
          requiredFields,
        })
    );

    const findings = sortFindings(
      definitionReports.flatMap(
        (definitionReport) => definitionReport.findings
      )
    );

    const governedDefinitionCount = definitionReports.filter(
      (definitionReport) =>
        definitionReport.status === GOVERNANCE_STATUS.COMPLIANT
    ).length;

    const partiallyGovernedDefinitionCount = definitionReports.filter(
      (definitionReport) =>
        definitionReport.status ===
        GOVERNANCE_STATUS.PARTIALLY_COMPLIANT
    ).length;

    const nonGovernedDefinitionCount = definitionReports.filter(
      (definitionReport) =>
        definitionReport.status ===
        GOVERNANCE_STATUS.NON_COMPLIANT
    ).length;

    const report = {
      reportType: REPORT_TYPE,
      stage: STAGE_NAME,
      domain: "KNOWLEDGE",
      capability: "GOVERNANCE",
      characteristics: {
        knowledgeOnly: true,
        immutable: true,
        deterministic: true,
        metadataDriven: true,
        configurationDriven: true,
        policyDriven: true,
        sideEffectFree: true,
        kernelIndependent: true,
      },
      inputDeclaration: {
        metadataProvided: isPlainObject(metadata),
        configurationProvided: isPlainObject(configuration),
        policyProvided: isPlainObject(policy),
        consumedInputs: [
          "metadata",
          "configuration",
          "policy",
        ],
      },
      evaluationProfile: {
        requiredGovernanceFields: requiredFields,
        evaluatedGovernanceAreas: Object.keys(
          GOVERNANCE_FIELD_CATEGORIES
        ).sort((left, right) => left.localeCompare(right)),
      },
      summary: {
        status: calculateOverallStatus(definitionReports),
        evaluatedDefinitionCount: definitionReports.length,
        governedDefinitionCount,
        partiallyGovernedDefinitionCount,
        nonGovernedDefinitionCount,
        governanceGapCount: findings.length,
        findingsBySeverity: countFindingsBySeverity(findings),
        findingsByCategory: countFindingsByCategory(findings),
      },
      definitions: definitionReports,
      findings,
    };

    return deepFreeze(report);
  }
}