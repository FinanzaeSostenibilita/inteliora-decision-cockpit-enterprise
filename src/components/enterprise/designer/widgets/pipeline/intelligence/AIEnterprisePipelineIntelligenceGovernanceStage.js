/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Intelligence Governance Stage
 *
 * Responsabilità:
 * - valutare la governance dichiarativa delle definizioni Intelligence;
 * - verificare ownership, accountability e responsabilità;
 * - verificare classificazioni, autorità decisionali e ambiti di governo;
 * - verificare i processi dichiarati di approvazione, revisione,
 *   sospensione e dismissione;
 * - verificare vincoli di utilizzo e separazione delle responsabilità;
 * - rilevare omissioni, conflitti e incoerenze di governance;
 * - produrre un unico Enterprise Intelligence Governance Report immutable.
 *
 * Vincoli:
 * - intelligence-only;
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven;
 * - completamente disaccoppiato dal Kernel;
 * - nessun accesso a dati runtime, metriche, log o trace;
 * - nessuna chiamata di rete;
 * - nessun utilizzo di sistemi AI o modelli reali.
 */

const STAGE_ID = 'enterprise-intelligence-governance';
const STAGE_NAME = 'Enterprise Intelligence Governance Stage';
const STAGE_VERSION = '1.0.0';
const REPORT_TYPE = 'enterprise-intelligence-governance-report';

const DEFAULT_GOVERNANCE_POLICY = Object.freeze({
  requireOwner: true,
  requireAccountableParty: true,
  requireResponsibilities: true,
  requireClassification: true,
  requireDecisionAuthority: true,
  requireGovernanceScope: true,
  requireApprovalRules: true,
  requireReviewRules: true,
  requireSuspensionRules: true,
  requireRetirementRules: true,
  requireUsageConstraints: true,
  requireSeparationOfDuties: true,
  allowOwnerAndAccountablePartyCoincidence: false,
  allowApproverAndReviewerCoincidence: false,
  allowApproverAndSuspensionAuthorityCoincidence: true,
  allowedClassifications: Object.freeze([]),
  allowedDecisionAuthorities: Object.freeze([]),
  allowedGovernanceScopes: Object.freeze([]),
});

const ISSUE_SEVERITY = Object.freeze({
  ERROR: 'error',
  WARNING: 'warning',
  INFORMATION: 'information',
});

const ISSUE_CATEGORY = Object.freeze({
  INPUT: 'input',
  OWNERSHIP: 'ownership',
  ACCOUNTABILITY: 'accountability',
  RESPONSIBILITY: 'responsibility',
  CLASSIFICATION: 'classification',
  AUTHORITY: 'authority',
  SCOPE: 'scope',
  LIFECYCLE: 'lifecycle',
  USAGE: 'usage',
  SEPARATION_OF_DUTIES: 'separation-of-duties',
  CONSISTENCY: 'consistency',
});

const LIFECYCLE_ACTIONS = Object.freeze([
  'approval',
  'review',
  'suspension',
  'retirement',
]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const normalizeString = (value) =>
  isNonEmptyString(value) ? value.trim() : null;

const normalizeStringArray = (value) => {
  if (!Array.isArray(value)) {
    return Object.freeze([]);
  }

  return Object.freeze(
    [...new Set(value.map(normalizeString).filter(Boolean))].sort((left, right) =>
      left.localeCompare(right)
    )
  );
};

const normalizeBoolean = (value, fallback) =>
  typeof value === 'boolean' ? value : fallback;

const deepFreeze = (value, seen = new WeakSet()) => {
  if (
    value === null ||
    (typeof value !== 'object' && typeof value !== 'function') ||
    seen.has(value)
  ) {
    return value;
  }

  seen.add(value);

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key], seen);
  });

  return Object.freeze(value);
};

const stableClone = (value) => {
  if (Array.isArray(value)) {
    return value.map(stableClone);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .reduce((accumulator, key) => {
        accumulator[key] = stableClone(value[key]);
        return accumulator;
      }, {});
  }

  return value;
};

const createIssue = ({
  code,
  severity,
  category,
  definitionId = null,
  path,
  message,
  details = null,
}) =>
  Object.freeze({
    code,
    severity,
    category,
    definitionId,
    path,
    message,
    details: details === null ? null : deepFreeze(stableClone(details)),
  });

const getFirstDefinedValue = (sources, keys) => {
  for (const source of sources) {
    if (!isPlainObject(source)) {
      continue;
    }

    for (const key of keys) {
      if (source[key] !== undefined) {
        return source[key];
      }
    }
  }

  return undefined;
};

const extractDefinitions = ({ metadata, configuration, policy }) => {
  const candidate = getFirstDefinedValue(
    [metadata, configuration, policy],
    [
      'intelligenceDefinitions',
      'definitions',
      'registeredIntelligence',
      'intelligenceRegistry',
    ]
  );

  if (Array.isArray(candidate)) {
    return candidate;
  }

  if (isPlainObject(candidate)) {
    const nestedDefinitions = getFirstDefinedValue(
      [candidate],
      ['definitions', 'items', 'entries']
    );

    if (Array.isArray(nestedDefinitions)) {
      return nestedDefinitions;
    }
  }

  return [];
};

const extractGovernancePolicy = (policy) => {
  const governanceSource = isPlainObject(policy?.intelligenceGovernance)
    ? policy.intelligenceGovernance
    : isPlainObject(policy?.governance)
      ? policy.governance
      : {};

  return deepFreeze({
    requireOwner: normalizeBoolean(
      governanceSource.requireOwner,
      DEFAULT_GOVERNANCE_POLICY.requireOwner
    ),
    requireAccountableParty: normalizeBoolean(
      governanceSource.requireAccountableParty,
      DEFAULT_GOVERNANCE_POLICY.requireAccountableParty
    ),
    requireResponsibilities: normalizeBoolean(
      governanceSource.requireResponsibilities,
      DEFAULT_GOVERNANCE_POLICY.requireResponsibilities
    ),
    requireClassification: normalizeBoolean(
      governanceSource.requireClassification,
      DEFAULT_GOVERNANCE_POLICY.requireClassification
    ),
    requireDecisionAuthority: normalizeBoolean(
      governanceSource.requireDecisionAuthority,
      DEFAULT_GOVERNANCE_POLICY.requireDecisionAuthority
    ),
    requireGovernanceScope: normalizeBoolean(
      governanceSource.requireGovernanceScope,
      DEFAULT_GOVERNANCE_POLICY.requireGovernanceScope
    ),
    requireApprovalRules: normalizeBoolean(
      governanceSource.requireApprovalRules,
      DEFAULT_GOVERNANCE_POLICY.requireApprovalRules
    ),
    requireReviewRules: normalizeBoolean(
      governanceSource.requireReviewRules,
      DEFAULT_GOVERNANCE_POLICY.requireReviewRules
    ),
    requireSuspensionRules: normalizeBoolean(
      governanceSource.requireSuspensionRules,
      DEFAULT_GOVERNANCE_POLICY.requireSuspensionRules
    ),
    requireRetirementRules: normalizeBoolean(
      governanceSource.requireRetirementRules,
      DEFAULT_GOVERNANCE_POLICY.requireRetirementRules
    ),
    requireUsageConstraints: normalizeBoolean(
      governanceSource.requireUsageConstraints,
      DEFAULT_GOVERNANCE_POLICY.requireUsageConstraints
    ),
    requireSeparationOfDuties: normalizeBoolean(
      governanceSource.requireSeparationOfDuties,
      DEFAULT_GOVERNANCE_POLICY.requireSeparationOfDuties
    ),
    allowOwnerAndAccountablePartyCoincidence: normalizeBoolean(
      governanceSource.allowOwnerAndAccountablePartyCoincidence,
      DEFAULT_GOVERNANCE_POLICY.allowOwnerAndAccountablePartyCoincidence
    ),
    allowApproverAndReviewerCoincidence: normalizeBoolean(
      governanceSource.allowApproverAndReviewerCoincidence,
      DEFAULT_GOVERNANCE_POLICY.allowApproverAndReviewerCoincidence
    ),
    allowApproverAndSuspensionAuthorityCoincidence: normalizeBoolean(
      governanceSource.allowApproverAndSuspensionAuthorityCoincidence,
      DEFAULT_GOVERNANCE_POLICY.allowApproverAndSuspensionAuthorityCoincidence
    ),
    allowedClassifications: normalizeStringArray(
      governanceSource.allowedClassifications
    ),
    allowedDecisionAuthorities: normalizeStringArray(
      governanceSource.allowedDecisionAuthorities
    ),
    allowedGovernanceScopes: normalizeStringArray(
      governanceSource.allowedGovernanceScopes
    ),
  });
};

const normalizeParty = (value) => {
  if (isNonEmptyString(value)) {
    return Object.freeze({
      id: value.trim(),
      role: null,
      authority: null,
    });
  }

  if (!isPlainObject(value)) {
    return null;
  }

  const id = normalizeString(
    getFirstDefinedValue(
      [value],
      ['id', 'partyId', 'actorId', 'roleId', 'name', 'identifier']
    )
  );

  if (!id) {
    return null;
  }

  return Object.freeze({
    id,
    role: normalizeString(value.role),
    authority: normalizeString(value.authority),
  });
};

const normalizeResponsibilities = (value) => {
  if (!Array.isArray(value)) {
    return Object.freeze([]);
  }

  return Object.freeze(
    value
      .map((responsibility) => {
        if (isNonEmptyString(responsibility)) {
          return Object.freeze({
            id: responsibility.trim(),
            description: responsibility.trim(),
            assignedTo: null,
          });
        }

        if (!isPlainObject(responsibility)) {
          return null;
        }

        const id = normalizeString(
          getFirstDefinedValue(
            [responsibility],
            ['id', 'responsibilityId', 'name', 'type']
          )
        );

        const description = normalizeString(
          getFirstDefinedValue(
            [responsibility],
            ['description', 'statement', 'name']
          )
        );

        if (!id && !description) {
          return null;
        }

        return Object.freeze({
          id: id ?? description,
          description: description ?? id,
          assignedTo: normalizeParty(
            getFirstDefinedValue(
              [responsibility],
              ['assignedTo', 'owner', 'actor', 'party']
            )
          ),
        });
      })
      .filter(Boolean)
      .sort((left, right) => left.id.localeCompare(right.id))
  );
};

const normalizeLifecycleRule = (value) => {
  if (isNonEmptyString(value)) {
    return Object.freeze({
      authority: Object.freeze({
        id: value.trim(),
        role: null,
        authority: null,
      }),
      conditions: Object.freeze([]),
      required: true,
    });
  }

  if (!isPlainObject(value)) {
    return null;
  }

  return Object.freeze({
    authority: normalizeParty(
      getFirstDefinedValue(
        [value],
        ['authority', 'actor', 'party', 'responsibleParty', 'owner']
      )
    ),
    conditions: normalizeStringArray(
      getFirstDefinedValue(
        [value],
        ['conditions', 'criteria', 'requirements', 'rules']
      )
    ),
    required: normalizeBoolean(value.required, true),
  });
};

const normalizeGovernanceDefinition = (definition, index) => {
  const source = isPlainObject(definition) ? definition : {};
  const governance = isPlainObject(source.governance)
    ? source.governance
    : {};

  const lifecycle = isPlainObject(governance.lifecycle)
    ? governance.lifecycle
    : isPlainObject(source.lifecycleGovernance)
      ? source.lifecycleGovernance
      : {};

  const definitionId =
    normalizeString(
      getFirstDefinedValue(
        [source],
        ['id', 'definitionId', 'intelligenceId', 'identifier', 'name']
      )
    ) ?? `unidentified-definition-${index + 1}`;

  return deepFreeze({
    definitionId,
    sourceIndex: index,
    owner: normalizeParty(
      getFirstDefinedValue(
        [governance, source],
        ['owner', 'ownership', 'responsibleOwner']
      )
    ),
    accountableParty: normalizeParty(
      getFirstDefinedValue(
        [governance, source],
        ['accountableParty', 'accountability', 'accountable']
      )
    ),
    responsibilities: normalizeResponsibilities(
      getFirstDefinedValue(
        [governance, source],
        ['responsibilities', 'governanceResponsibilities']
      )
    ),
    classification: normalizeString(
      getFirstDefinedValue(
        [governance, source],
        ['classification', 'governanceClassification']
      )
    ),
    decisionAuthority: normalizeString(
      getFirstDefinedValue(
        [governance, source],
        ['decisionAuthority', 'authority', 'decisionRights']
      )
    ),
    governanceScope: normalizeString(
      getFirstDefinedValue(
        [governance, source],
        ['scope', 'governanceScope', 'domain']
      )
    ),
    lifecycle: Object.freeze({
      approval: normalizeLifecycleRule(
        getFirstDefinedValue(
          [lifecycle, governance, source],
          ['approval', 'approvalRule', 'approvalRules']
        )
      ),
      review: normalizeLifecycleRule(
        getFirstDefinedValue(
          [lifecycle, governance, source],
          ['review', 'reviewRule', 'reviewRules']
        )
      ),
      suspension: normalizeLifecycleRule(
        getFirstDefinedValue(
          [lifecycle, governance, source],
          ['suspension', 'suspensionRule', 'suspensionRules']
        )
      ),
      retirement: normalizeLifecycleRule(
        getFirstDefinedValue(
          [lifecycle, governance, source],
          [
            'retirement',
            'retirementRule',
            'retirementRules',
            'decommissioning',
            'decommissioningRule',
          ]
        )
      ),
    }),
    usageConstraints: normalizeStringArray(
      getFirstDefinedValue(
        [governance, source],
        ['usageConstraints', 'useConstraints', 'restrictions']
      )
    ),
    separationOfDuties: normalizeStringArray(
      getFirstDefinedValue(
        [governance, source],
        [
          'separationOfDuties',
          'segregationOfDuties',
          'responsibilitySeparation',
        ]
      )
    ),
  });
};

const validateRequiredParty = ({
  definition,
  party,
  required,
  code,
  category,
  path,
  label,
}) => {
  if (!required || party) {
    return [];
  }

  return [
    createIssue({
      code,
      severity: ISSUE_SEVERITY.ERROR,
      category,
      definitionId: definition.definitionId,
      path,
      message: `${label} is required but has not been declared.`,
    }),
  ];
};

const validateResponsibilities = (definition, governancePolicy) => {
  const issues = [];

  if (
    governancePolicy.requireResponsibilities &&
    definition.responsibilities.length === 0
  ) {
    issues.push(
      createIssue({
        code: 'INTELLIGENCE_GOVERNANCE_RESPONSIBILITIES_MISSING',
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.RESPONSIBILITY,
        definitionId: definition.definitionId,
        path: 'governance.responsibilities',
        message:
          'At least one governance responsibility must be declared.',
      })
    );

    return issues;
  }

  definition.responsibilities.forEach((responsibility, index) => {
    if (!responsibility.assignedTo) {
      issues.push(
        createIssue({
          code: 'INTELLIGENCE_GOVERNANCE_RESPONSIBILITY_UNASSIGNED',
          severity: ISSUE_SEVERITY.WARNING,
          category: ISSUE_CATEGORY.RESPONSIBILITY,
          definitionId: definition.definitionId,
          path: `governance.responsibilities[${index}].assignedTo`,
          message: `Responsibility "${responsibility.id}" has no declared assignee.`,
        })
      );
    }
  });

  return issues;
};

const validateControlledValue = ({
  definition,
  value,
  required,
  allowedValues,
  missingCode,
  invalidCode,
  category,
  path,
  label,
}) => {
  const issues = [];

  if (required && !value) {
    issues.push(
      createIssue({
        code: missingCode,
        severity: ISSUE_SEVERITY.ERROR,
        category,
        definitionId: definition.definitionId,
        path,
        message: `${label} is required but has not been declared.`,
      })
    );

    return issues;
  }

  if (
    value &&
    allowedValues.length > 0 &&
    !allowedValues.includes(value)
  ) {
    issues.push(
      createIssue({
        code: invalidCode,
        severity: ISSUE_SEVERITY.ERROR,
        category,
        definitionId: definition.definitionId,
        path,
        message: `${label} is not included in the allowed policy values.`,
        details: {
          declaredValue: value,
          allowedValues,
        },
      })
    );
  }

  return issues;
};

const validateLifecycleRule = ({
  definition,
  action,
  rule,
  required,
}) => {
  const issues = [];
  const actionLabel = action[0].toUpperCase() + action.slice(1);

  if (required && !rule) {
    issues.push(
      createIssue({
        code: `INTELLIGENCE_GOVERNANCE_${action.toUpperCase()}_RULE_MISSING`,
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.LIFECYCLE,
        definitionId: definition.definitionId,
        path: `governance.lifecycle.${action}`,
        message: `${actionLabel} governance rules are required but have not been declared.`,
      })
    );

    return issues;
  }

  if (rule && !rule.authority) {
    issues.push(
      createIssue({
        code: `INTELLIGENCE_GOVERNANCE_${action.toUpperCase()}_AUTHORITY_MISSING`,
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.AUTHORITY,
        definitionId: definition.definitionId,
        path: `governance.lifecycle.${action}.authority`,
        message: `${actionLabel} rules do not declare a responsible authority.`,
      })
    );
  }

  if (rule && rule.conditions.length === 0) {
    issues.push(
      createIssue({
        code: `INTELLIGENCE_GOVERNANCE_${action.toUpperCase()}_CONDITIONS_MISSING`,
        severity: ISSUE_SEVERITY.WARNING,
        category: ISSUE_CATEGORY.LIFECYCLE,
        definitionId: definition.definitionId,
        path: `governance.lifecycle.${action}.conditions`,
        message: `${actionLabel} rules do not declare any governing conditions.`,
      })
    );
  }

  return issues;
};

const validateUsageGovernance = (definition, governancePolicy) => {
  const issues = [];

  if (
    governancePolicy.requireUsageConstraints &&
    definition.usageConstraints.length === 0
  ) {
    issues.push(
      createIssue({
        code: 'INTELLIGENCE_GOVERNANCE_USAGE_CONSTRAINTS_MISSING',
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.USAGE,
        definitionId: definition.definitionId,
        path: 'governance.usageConstraints',
        message:
          'Governance usage constraints are required but have not been declared.',
      })
    );
  }

  if (
    governancePolicy.requireSeparationOfDuties &&
    definition.separationOfDuties.length === 0
  ) {
    issues.push(
      createIssue({
        code: 'INTELLIGENCE_GOVERNANCE_SEPARATION_OF_DUTIES_MISSING',
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.SEPARATION_OF_DUTIES,
        definitionId: definition.definitionId,
        path: 'governance.separationOfDuties',
        message:
          'Separation-of-duties constraints are required but have not been declared.',
      })
    );
  }

  return issues;
};

const validatePartyCoincidence = ({
  definition,
  firstParty,
  secondParty,
  coincidenceAllowed,
  code,
  path,
  message,
}) => {
  if (
    coincidenceAllowed ||
    !firstParty ||
    !secondParty ||
    firstParty.id !== secondParty.id
  ) {
    return [];
  }

  return [
    createIssue({
      code,
      severity: ISSUE_SEVERITY.ERROR,
      category: ISSUE_CATEGORY.SEPARATION_OF_DUTIES,
      definitionId: definition.definitionId,
      path,
      message,
      details: {
        partyId: firstParty.id,
      },
    }),
  ];
};

const validateGovernanceConsistency = (
  definition,
  governancePolicy
) => {
  const issues = [];

  issues.push(
    ...validatePartyCoincidence({
      definition,
      firstParty: definition.owner,
      secondParty: definition.accountableParty,
      coincidenceAllowed:
        governancePolicy.allowOwnerAndAccountablePartyCoincidence,
      code: 'INTELLIGENCE_GOVERNANCE_OWNER_ACCOUNTABILITY_CONFLICT',
      path: 'governance',
      message:
        'The declared owner and accountable party must be separated by policy.',
    })
  );

  issues.push(
    ...validatePartyCoincidence({
      definition,
      firstParty: definition.lifecycle.approval?.authority,
      secondParty: definition.lifecycle.review?.authority,
      coincidenceAllowed:
        governancePolicy.allowApproverAndReviewerCoincidence,
      code: 'INTELLIGENCE_GOVERNANCE_APPROVAL_REVIEW_CONFLICT',
      path: 'governance.lifecycle',
      message:
        'Approval and review authorities must be separated by policy.',
    })
  );

  issues.push(
    ...validatePartyCoincidence({
      definition,
      firstParty: definition.lifecycle.approval?.authority,
      secondParty: definition.lifecycle.suspension?.authority,
      coincidenceAllowed:
        governancePolicy.allowApproverAndSuspensionAuthorityCoincidence,
      code: 'INTELLIGENCE_GOVERNANCE_APPROVAL_SUSPENSION_CONFLICT',
      path: 'governance.lifecycle',
      message:
        'Approval and suspension authorities must be separated by policy.',
    })
  );

  const responsibilityIds = new Set();

  definition.responsibilities.forEach((responsibility, index) => {
    if (responsibilityIds.has(responsibility.id)) {
      issues.push(
        createIssue({
          code: 'INTELLIGENCE_GOVERNANCE_DUPLICATE_RESPONSIBILITY',
          severity: ISSUE_SEVERITY.ERROR,
          category: ISSUE_CATEGORY.CONSISTENCY,
          definitionId: definition.definitionId,
          path: `governance.responsibilities[${index}]`,
          message: `Governance responsibility "${responsibility.id}" is declared more than once.`,
        })
      );
    }

    responsibilityIds.add(responsibility.id);
  });

  return issues;
};

const validateDefinition = (definition, governancePolicy) => {
  const issues = [];

  issues.push(
    ...validateRequiredParty({
      definition,
      party: definition.owner,
      required: governancePolicy.requireOwner,
      code: 'INTELLIGENCE_GOVERNANCE_OWNER_MISSING',
      category: ISSUE_CATEGORY.OWNERSHIP,
      path: 'governance.owner',
      label: 'Governance owner',
    }),
    ...validateRequiredParty({
      definition,
      party: definition.accountableParty,
      required: governancePolicy.requireAccountableParty,
      code: 'INTELLIGENCE_GOVERNANCE_ACCOUNTABLE_PARTY_MISSING',
      category: ISSUE_CATEGORY.ACCOUNTABILITY,
      path: 'governance.accountableParty',
      label: 'Accountable party',
    }),
    ...validateResponsibilities(definition, governancePolicy),
    ...validateControlledValue({
      definition,
      value: definition.classification,
      required: governancePolicy.requireClassification,
      allowedValues: governancePolicy.allowedClassifications,
      missingCode: 'INTELLIGENCE_GOVERNANCE_CLASSIFICATION_MISSING',
      invalidCode: 'INTELLIGENCE_GOVERNANCE_CLASSIFICATION_NOT_ALLOWED',
      category: ISSUE_CATEGORY.CLASSIFICATION,
      path: 'governance.classification',
      label: 'Governance classification',
    }),
    ...validateControlledValue({
      definition,
      value: definition.decisionAuthority,
      required: governancePolicy.requireDecisionAuthority,
      allowedValues: governancePolicy.allowedDecisionAuthorities,
      missingCode: 'INTELLIGENCE_GOVERNANCE_DECISION_AUTHORITY_MISSING',
      invalidCode:
        'INTELLIGENCE_GOVERNANCE_DECISION_AUTHORITY_NOT_ALLOWED',
      category: ISSUE_CATEGORY.AUTHORITY,
      path: 'governance.decisionAuthority',
      label: 'Decision authority',
    }),
    ...validateControlledValue({
      definition,
      value: definition.governanceScope,
      required: governancePolicy.requireGovernanceScope,
      allowedValues: governancePolicy.allowedGovernanceScopes,
      missingCode: 'INTELLIGENCE_GOVERNANCE_SCOPE_MISSING',
      invalidCode: 'INTELLIGENCE_GOVERNANCE_SCOPE_NOT_ALLOWED',
      category: ISSUE_CATEGORY.SCOPE,
      path: 'governance.scope',
      label: 'Governance scope',
    }),
    ...validateLifecycleRule({
      definition,
      action: 'approval',
      rule: definition.lifecycle.approval,
      required: governancePolicy.requireApprovalRules,
    }),
    ...validateLifecycleRule({
      definition,
      action: 'review',
      rule: definition.lifecycle.review,
      required: governancePolicy.requireReviewRules,
    }),
    ...validateLifecycleRule({
      definition,
      action: 'suspension',
      rule: definition.lifecycle.suspension,
      required: governancePolicy.requireSuspensionRules,
    }),
    ...validateLifecycleRule({
      definition,
      action: 'retirement',
      rule: definition.lifecycle.retirement,
      required: governancePolicy.requireRetirementRules,
    }),
    ...validateUsageGovernance(definition, governancePolicy),
    ...validateGovernanceConsistency(definition, governancePolicy)
  );

  return issues;
};

const compareIssues = (left, right) => {
  const definitionComparison = String(left.definitionId ?? '').localeCompare(
    String(right.definitionId ?? '')
  );

  if (definitionComparison !== 0) {
    return definitionComparison;
  }

  const categoryComparison = left.category.localeCompare(right.category);

  if (categoryComparison !== 0) {
    return categoryComparison;
  }

  const pathComparison = left.path.localeCompare(right.path);

  if (pathComparison !== 0) {
    return pathComparison;
  }

  return left.code.localeCompare(right.code);
};

const createSummary = (definitions, issues) => {
  const errorCount = issues.filter(
    ({ severity }) => severity === ISSUE_SEVERITY.ERROR
  ).length;

  const warningCount = issues.filter(
    ({ severity }) => severity === ISSUE_SEVERITY.WARNING
  ).length;

  const informationCount = issues.filter(
    ({ severity }) => severity === ISSUE_SEVERITY.INFORMATION
  ).length;

  const nonCompliantDefinitionIds = new Set(
    issues
      .filter(({ severity }) => severity === ISSUE_SEVERITY.ERROR)
      .map(({ definitionId }) => definitionId)
      .filter(Boolean)
  );

  return Object.freeze({
    evaluatedDefinitionCount: definitions.length,
    compliantDefinitionCount:
      definitions.length - nonCompliantDefinitionIds.size,
    nonCompliantDefinitionCount: nonCompliantDefinitionIds.size,
    issueCount: issues.length,
    errorCount,
    warningCount,
    informationCount,
    governanceStatus:
      definitions.length > 0 && errorCount === 0
        ? 'governed'
        : 'governance-deficiencies-detected',
  });
};

const createDefinitionAssessment = (definition, issues) => {
  const definitionIssues = issues.filter(
    ({ definitionId }) => definitionId === definition.definitionId
  );

  return deepFreeze({
    definitionId: definition.definitionId,
    governanceStatus: definitionIssues.some(
      ({ severity }) => severity === ISSUE_SEVERITY.ERROR
    )
      ? 'non-compliant'
      : 'compliant',
    declaredGovernance: {
      owner: definition.owner,
      accountableParty: definition.accountableParty,
      responsibilities: definition.responsibilities,
      classification: definition.classification,
      decisionAuthority: definition.decisionAuthority,
      governanceScope: definition.governanceScope,
      lifecycle: definition.lifecycle,
      usageConstraints: definition.usageConstraints,
      separationOfDuties: definition.separationOfDuties,
    },
    issueCount: definitionIssues.length,
    issueCodes: Object.freeze(
      definitionIssues.map(({ code }) => code).sort((left, right) =>
        left.localeCompare(right)
      )
    ),
  });
};

/**
 * Valuta esclusivamente la governance dichiarativa del dominio Intelligence.
 *
 * @param {Object} input
 * @param {Object} input.metadata
 * @param {Object} input.configuration
 * @param {Object} input.policy
 * @returns {Readonly<Object>} Enterprise Intelligence Governance Report
 */
export const executeAIEnterprisePipelineIntelligenceGovernanceStage = ({
  metadata = {},
  configuration = {},
  policy = {},
} = {}) => {
  const inputIssues = [];

  if (!isPlainObject(metadata)) {
    inputIssues.push(
      createIssue({
        code: 'INTELLIGENCE_GOVERNANCE_METADATA_INVALID',
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.INPUT,
        path: 'metadata',
        message: 'Metadata must be provided as a plain object.',
      })
    );
  }

  if (!isPlainObject(configuration)) {
    inputIssues.push(
      createIssue({
        code: 'INTELLIGENCE_GOVERNANCE_CONFIGURATION_INVALID',
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.INPUT,
        path: 'configuration',
        message: 'Configuration must be provided as a plain object.',
      })
    );
  }

  if (!isPlainObject(policy)) {
    inputIssues.push(
      createIssue({
        code: 'INTELLIGENCE_GOVERNANCE_POLICY_INVALID',
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.INPUT,
        path: 'policy',
        message: 'Policy must be provided as a plain object.',
      })
    );
  }

  const safeMetadata = isPlainObject(metadata) ? metadata : {};
  const safeConfiguration = isPlainObject(configuration)
    ? configuration
    : {};
  const safePolicy = isPlainObject(policy) ? policy : {};

  const governancePolicy = extractGovernancePolicy(safePolicy);

  const definitions = extractDefinitions({
    metadata: safeMetadata,
    configuration: safeConfiguration,
    policy: safePolicy,
  })
    .map(normalizeGovernanceDefinition)
    .sort((left, right) =>
      left.definitionId.localeCompare(right.definitionId)
    );

  const governanceIssues = definitions.flatMap((definition) =>
    validateDefinition(definition, governancePolicy)
  );

  if (definitions.length === 0) {
    governanceIssues.push(
      createIssue({
        code: 'INTELLIGENCE_GOVERNANCE_DEFINITIONS_MISSING',
        severity: ISSUE_SEVERITY.ERROR,
        category: ISSUE_CATEGORY.INPUT,
        path: 'intelligenceDefinitions',
        message:
          'No registered Intelligence definitions are available for governance evaluation.',
      })
    );
  }

  const issues = Object.freeze(
    [...inputIssues, ...governanceIssues].sort(compareIssues)
  );

  const assessments = Object.freeze(
    definitions.map((definition) =>
      createDefinitionAssessment(definition, issues)
    )
  );

  return deepFreeze({
    reportType: REPORT_TYPE,
    stage: {
      id: STAGE_ID,
      name: STAGE_NAME,
      version: STAGE_VERSION,
      domain: 'intelligence',
      responsibility: 'declarative-intelligence-governance',
    },
    evaluationBasis: {
      metadataDriven: true,
      configurationDriven: true,
      policyDriven: true,
      runtimeDataConsumed: false,
      externalSystemsAccessed: false,
      inferencePerformed: false,
    },
    governancePolicy,
    summary: createSummary(definitions, issues),
    assessments,
    issues,
  });
};

export const AIEnterprisePipelineIntelligenceGovernanceStage =
  Object.freeze({
    id: STAGE_ID,
    name: STAGE_NAME,
    version: STAGE_VERSION,
    domain: 'intelligence',
    reportType: REPORT_TYPE,
    execute: executeAIEnterprisePipelineIntelligenceGovernanceStage,
  });

export default AIEnterprisePipelineIntelligenceGovernanceStage;