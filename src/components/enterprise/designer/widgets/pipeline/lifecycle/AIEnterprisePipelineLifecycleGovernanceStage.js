/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline Lifecycle Governance Stage
 *
 * Responsabilità:
 * - valutare dichiarativamente la governance associata alle definizioni Lifecycle;
 * - verificare ownership, responsabilità, autorità decisionali e approvazioni;
 * - verificare policy, segregazione delle responsabilità, escalation ed eccezioni;
 * - verificare la coerenza tra lifecycle, governance e controlli dichiarati;
 * - produrre findings, summary ed evaluation deterministici e immutabili.
 *
 * Il modulo:
 * - non orchestra la pipeline;
 * - non accede al Kernel;
 * - non esegue workflow o approvazioni;
 * - non modifica direttamente l'input;
 * - non produce side effect;
 * - non importa altri domini.
 */

const DEFAULT_CONFIGURATION = Object.freeze({
  stageId: 'enterprise.pipeline.lifecycle.governance',
  stageType: 'governance',
  stageVersion: '1.0.0',
  domain: 'lifecycle',

  input: Object.freeze({
    lifecycleCollections: Object.freeze([
      'definitions',
      'lifecycles',
      'items',
      'records',
      'entities',
    ]),
    registryCollections: Object.freeze([
      'registry',
      'lifecycleRegistry',
    ]),
  }),

  governance: Object.freeze({
    acceptedStatuses: Object.freeze([
      'draft',
      'proposed',
      'pending',
      'under-review',
      'approved',
      'active',
      'suspended',
      'deprecated',
      'retired',
      'rejected',
      'exception',
    ]),

    statusesRequiringApproval: Object.freeze([
      'approved',
      'active',
      'deprecated',
      'retired',
      'exception',
    ]),

    statusesRequiringDecisionAuthority: Object.freeze([
      'approved',
      'active',
      'suspended',
      'deprecated',
      'retired',
      'rejected',
      'exception',
    ]),

    statusesRequiringEscalation: Object.freeze([
      'suspended',
      'rejected',
      'exception',
    ]),

    requiredGovernanceFields: Object.freeze([
      'owner',
      'responsibilities',
      'policyReferences',
      'decisionAuthorities',
      'approvalRequirements',
      'status',
    ]),

    requireOwner: true,
    requireResponsibilities: true,
    requirePolicyReferences: true,
    requireDecisionAuthorities: true,
    requireApprovalRequirements: true,
    requireSegregationOfDuties: true,
    requireEscalationDefinition: false,
    requireExceptionDefinition: false,
    requireGovernanceStatus: true,

    allowOwnerAsApprover: false,
    allowOwnerAsDecisionAuthority: true,
    allowApproverAsDecisionAuthority: true,

    minimumOwners: 1,
    minimumResponsibilities: 1,
    minimumPolicyReferences: 1,
    minimumDecisionAuthorities: 1,
    minimumApprovalRequirements: 1,
    minimumApproversPerRequirement: 1,

    acceptedApprovalStatuses: Object.freeze([
      'not-required',
      'pending',
      'approved',
      'rejected',
      'expired',
      'revoked',
    ]),

    acceptedExceptionStatuses: Object.freeze([
      'requested',
      'under-review',
      'approved',
      'rejected',
      'expired',
      'revoked',
      'closed',
    ]),

    acceptedEscalationStatuses: Object.freeze([
      'not-required',
      'defined',
      'pending',
      'escalated',
      'resolved',
      'closed',
    ]),
  }),

  policy: Object.freeze({
    failOnErrors: true,
    failOnWarnings: false,
    failOnUnknownGovernanceStatus: true,
    failOnMissingRequiredGovernance: true,
    failOnUnresolvedPolicyReferences: false,
    failOnUnresolvedRoleReferences: false,
    failOnUnresolvedControlReferences: false,
    failOnSegregationConflict: true,
  }),

  severity: Object.freeze({
    missingGovernance: 'error',
    missingOwner: 'error',
    missingResponsibilities: 'error',
    missingPolicyReferences: 'error',
    missingDecisionAuthorities: 'error',
    missingApprovalRequirements: 'error',
    missingApprovalEvidence: 'error',
    missingSegregationOfDuties: 'error',
    segregationConflict: 'error',
    missingEscalation: 'warning',
    missingExceptionDefinition: 'warning',
    invalidGovernanceStatus: 'error',
    unresolvedPolicyReference: 'warning',
    unresolvedRoleReference: 'warning',
    unresolvedControlReference: 'warning',
    inconsistentGovernanceControl: 'error',
    duplicateGovernanceEntry: 'error',
    malformedGovernanceEntry: 'error',
  }),
});

const FINDING_CODES = Object.freeze({
  MISSING_GOVERNANCE: 'LIFECYCLE_GOVERNANCE_MISSING',
  MALFORMED_GOVERNANCE: 'LIFECYCLE_GOVERNANCE_MALFORMED',
  MISSING_REQUIRED_FIELD: 'LIFECYCLE_GOVERNANCE_REQUIRED_FIELD_MISSING',

  MISSING_OWNER: 'LIFECYCLE_GOVERNANCE_OWNER_MISSING',
  INSUFFICIENT_OWNERS: 'LIFECYCLE_GOVERNANCE_OWNER_COUNT_INSUFFICIENT',

  MISSING_RESPONSIBILITIES:
    'LIFECYCLE_GOVERNANCE_RESPONSIBILITIES_MISSING',
  INSUFFICIENT_RESPONSIBILITIES:
    'LIFECYCLE_GOVERNANCE_RESPONSIBILITY_COUNT_INSUFFICIENT',

  MISSING_POLICY_REFERENCES:
    'LIFECYCLE_GOVERNANCE_POLICY_REFERENCES_MISSING',
  INSUFFICIENT_POLICY_REFERENCES:
    'LIFECYCLE_GOVERNANCE_POLICY_REFERENCE_COUNT_INSUFFICIENT',
  UNRESOLVED_POLICY_REFERENCE:
    'LIFECYCLE_GOVERNANCE_POLICY_REFERENCE_UNRESOLVED',

  MISSING_DECISION_AUTHORITIES:
    'LIFECYCLE_GOVERNANCE_DECISION_AUTHORITIES_MISSING',
  INSUFFICIENT_DECISION_AUTHORITIES:
    'LIFECYCLE_GOVERNANCE_DECISION_AUTHORITY_COUNT_INSUFFICIENT',

  MISSING_APPROVAL_REQUIREMENTS:
    'LIFECYCLE_GOVERNANCE_APPROVAL_REQUIREMENTS_MISSING',
  INSUFFICIENT_APPROVAL_REQUIREMENTS:
    'LIFECYCLE_GOVERNANCE_APPROVAL_REQUIREMENT_COUNT_INSUFFICIENT',
  MISSING_APPROVERS:
    'LIFECYCLE_GOVERNANCE_APPROVERS_MISSING',
  INSUFFICIENT_APPROVERS:
    'LIFECYCLE_GOVERNANCE_APPROVER_COUNT_INSUFFICIENT',
  INVALID_APPROVAL_STATUS:
    'LIFECYCLE_GOVERNANCE_APPROVAL_STATUS_INVALID',
  REQUIRED_APPROVAL_NOT_SATISFIED:
    'LIFECYCLE_GOVERNANCE_REQUIRED_APPROVAL_NOT_SATISFIED',

  MISSING_SEGREGATION_OF_DUTIES:
    'LIFECYCLE_GOVERNANCE_SEGREGATION_OF_DUTIES_MISSING',
  OWNER_APPROVER_CONFLICT:
    'LIFECYCLE_GOVERNANCE_OWNER_APPROVER_CONFLICT',
  OWNER_DECISION_AUTHORITY_CONFLICT:
    'LIFECYCLE_GOVERNANCE_OWNER_DECISION_AUTHORITY_CONFLICT',
  APPROVER_DECISION_AUTHORITY_CONFLICT:
    'LIFECYCLE_GOVERNANCE_APPROVER_DECISION_AUTHORITY_CONFLICT',

  MISSING_ESCALATION:
    'LIFECYCLE_GOVERNANCE_ESCALATION_MISSING',
  INVALID_ESCALATION_STATUS:
    'LIFECYCLE_GOVERNANCE_ESCALATION_STATUS_INVALID',

  MISSING_EXCEPTION_DEFINITION:
    'LIFECYCLE_GOVERNANCE_EXCEPTION_DEFINITION_MISSING',
  INVALID_EXCEPTION_STATUS:
    'LIFECYCLE_GOVERNANCE_EXCEPTION_STATUS_INVALID',
  EXCEPTION_WITHOUT_APPROVAL:
    'LIFECYCLE_GOVERNANCE_EXCEPTION_WITHOUT_APPROVAL',

  INVALID_GOVERNANCE_STATUS:
    'LIFECYCLE_GOVERNANCE_STATUS_INVALID',

  UNRESOLVED_ROLE_REFERENCE:
    'LIFECYCLE_GOVERNANCE_ROLE_REFERENCE_UNRESOLVED',
  UNRESOLVED_CONTROL_REFERENCE:
    'LIFECYCLE_GOVERNANCE_CONTROL_REFERENCE_UNRESOLVED',
  INCONSISTENT_CONTROL:
    'LIFECYCLE_GOVERNANCE_CONTROL_INCONSISTENT',

  DUPLICATE_GOVERNANCE_ENTRY:
    'LIFECYCLE_GOVERNANCE_ENTRY_DUPLICATE',
});

const SEVERITY_ORDER = Object.freeze({
  error: 0,
  warning: 1,
  info: 2,
});

const isObject = (value) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value);

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const normalizeString = (value, fallback = '') =>
  isNonEmptyString(value) ? value.trim() : fallback;

const normalizeToken = (value, fallback = '') =>
  normalizeString(value, fallback).toLowerCase();

const normalizeIdentifier = (value, fallback = '') =>
  normalizeString(value, fallback);

const toArray = (value) => {
  if (Array.isArray(value)) {
    return [...value];
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
};

const uniqueSortedStrings = (values) =>
  Object.freeze(
    [...new Set(
      toArray(values)
        .map((value) => normalizeString(value))
        .filter(Boolean),
    )].sort((left, right) => left.localeCompare(right)),
  );

const normalizeReference = (value) => {
  if (isNonEmptyString(value)) {
    const id = normalizeIdentifier(value);

    return Object.freeze({
      id,
      type: '',
      status: '',
      source: '',
      metadata: Object.freeze({}),
    });
  }

  if (!isObject(value)) {
    return null;
  }

  const id = normalizeIdentifier(
    value.id ??
      value.referenceId ??
      value.policyId ??
      value.roleId ??
      value.controlId ??
      value.authorityId,
  );

  if (!id) {
    return null;
  }

  return Object.freeze({
    id,
    type: normalizeToken(value.type ?? value.referenceType),
    status: normalizeToken(value.status),
    source: normalizeString(value.source),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeReferences = (values) =>
  Object.freeze(
    toArray(values)
      .map(normalizeReference)
      .filter(Boolean)
      .sort((left, right) => {
        const idComparison = left.id.localeCompare(right.id);

        if (idComparison !== 0) {
          return idComparison;
        }

        return left.type.localeCompare(right.type);
      }),
  );

const cloneValue = (value, seen = new WeakMap()) => {
  if (
    value === null ||
    typeof value !== 'object'
  ) {
    return value;
  }

  if (value instanceof Date) {
    return new Date(value.getTime()).toISOString();
  }

  if (seen.has(value)) {
    return '[Circular]';
  }

  seen.set(value, true);

  if (Array.isArray(value)) {
    return value.map((entry) => cloneValue(entry, seen));
  }

  return Object.keys(value)
    .sort((left, right) => left.localeCompare(right))
    .reduce((accumulator, key) => {
      accumulator[key] = cloneValue(value[key], seen);
      return accumulator;
    }, {});
};

function deepFreeze(value, seen = new WeakSet()) {
  if (
    value === null ||
    typeof value !== 'object' ||
    seen.has(value)
  ) {
    return value;
  }

  seen.add(value);

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName], seen);
  });

  return Object.freeze(value);
}

function cloneAndFreeze(value) {
  return deepFreeze(cloneValue(value));
}

const mergeObjects = (base, override) => {
  if (!isObject(base)) {
    return cloneValue(
      override === undefined ? base : override,
    );
  }

  if (!isObject(override)) {
    return cloneValue(base);
  }

  const keys = [...new Set([
    ...Object.keys(base),
    ...Object.keys(override),
  ])].sort((left, right) => left.localeCompare(right));

  return keys.reduce((accumulator, key) => {
    const baseValue = base[key];
    const overrideValue = override[key];

    if (
      isObject(baseValue) &&
      isObject(overrideValue)
    ) {
      accumulator[key] = mergeObjects(
        baseValue,
        overrideValue,
      );
      return accumulator;
    }

    if (overrideValue !== undefined) {
      accumulator[key] = cloneValue(overrideValue);
      return accumulator;
    }

    accumulator[key] = cloneValue(baseValue);
    return accumulator;
  }, {});
};

const mergeConfiguration = (configuration) =>
  cloneAndFreeze(
    mergeObjects(
      DEFAULT_CONFIGURATION,
      isObject(configuration) ? configuration : {},
    ),
  );

const hasMinimumEntries = (entries, minimum) =>
  entries.length >= Math.max(0, Number(minimum) || 0);

const getFirstDefined = (source, keys) => {
  if (!isObject(source)) {
    return undefined;
  }

  for (const key of keys) {
    if (source[key] !== undefined) {
      return source[key];
    }
  }

  return undefined;
};

const extractCollection = (input, keys) => {
  if (!isObject(input)) {
    return [];
  }

  for (const key of keys) {
    if (Array.isArray(input[key])) {
      return [...input[key]];
    }
  }

  return [];
};

const extractLifecycleDefinitions = (input, configuration) => {
  const directDefinitions = extractCollection(
    input,
    configuration.input.lifecycleCollections,
  );

  if (directDefinitions.length > 0) {
    return directDefinitions;
  }

  const registryCandidates = configuration.input.registryCollections
    .map((key) => input?.[key])
    .filter(isObject);

  for (const registry of registryCandidates) {
    const registryEntries = extractCollection(
      registry,
      [
        'definitions',
        'entries',
        'items',
        'records',
        'lifecycles',
      ],
    );

    if (registryEntries.length > 0) {
      return registryEntries;
    }

    if (isObject(registry.byId)) {
      return Object.keys(registry.byId)
        .sort((left, right) => left.localeCompare(right))
        .map((key) => registry.byId[key]);
    }
  }

  return [];
};

const normalizeParty = (value, fallbackType = '') => {
  if (isNonEmptyString(value)) {
    return Object.freeze({
      id: normalizeIdentifier(value),
      name: '',
      type: normalizeToken(fallbackType),
      role: '',
      responsibilities: Object.freeze([]),
      metadata: Object.freeze({}),
    });
  }

  if (!isObject(value)) {
    return null;
  }

  const id = normalizeIdentifier(
    value.id ??
      value.partyId ??
      value.ownerId ??
      value.roleId ??
      value.authorityId ??
      value.approverId ??
      value.name,
  );

  if (!id) {
    return null;
  }

  return Object.freeze({
    id,
    name: normalizeString(value.name),
    type: normalizeToken(value.type, fallbackType),
    role: normalizeToken(value.role),
    responsibilities: uniqueSortedStrings(
      value.responsibilities ??
        value.responsibility ??
        value.duties,
    ),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeParties = (values, fallbackType = '') =>
  Object.freeze(
    toArray(values)
      .map((value) => normalizeParty(value, fallbackType))
      .filter(Boolean)
      .sort((left, right) => left.id.localeCompare(right.id)),
  );

const normalizeResponsibility = (value) => {
  if (isNonEmptyString(value)) {
    return Object.freeze({
      id: normalizeIdentifier(value),
      description: normalizeString(value),
      accountablePartyIds: Object.freeze([]),
      responsiblePartyIds: Object.freeze([]),
      consultedPartyIds: Object.freeze([]),
      informedPartyIds: Object.freeze([]),
      metadata: Object.freeze({}),
    });
  }

  if (!isObject(value)) {
    return null;
  }

  const description = normalizeString(
    value.description ??
      value.name ??
      value.responsibility,
  );

  const id = normalizeIdentifier(
    value.id ??
      value.responsibilityId ??
      description,
  );

  if (!id && !description) {
    return null;
  }

  return Object.freeze({
    id: id || description,
    description,
    accountablePartyIds: uniqueSortedStrings(
      value.accountablePartyIds ??
        value.accountable ??
        value.accountability,
    ),
    responsiblePartyIds: uniqueSortedStrings(
      value.responsiblePartyIds ??
        value.responsible ??
        value.owners,
    ),
    consultedPartyIds: uniqueSortedStrings(
      value.consultedPartyIds ??
        value.consulted,
    ),
    informedPartyIds: uniqueSortedStrings(
      value.informedPartyIds ??
        value.informed,
    ),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeResponsibilities = (values) =>
  Object.freeze(
    toArray(values)
      .map(normalizeResponsibility)
      .filter(Boolean)
      .sort((left, right) => left.id.localeCompare(right.id)),
  );

const normalizeApprovalRequirement = (value, index) => {
  if (isNonEmptyString(value)) {
    return Object.freeze({
      id: normalizeIdentifier(value),
      type: '',
      status: 'pending',
      required: true,
      approvers: Object.freeze([]),
      evidenceReferences: Object.freeze([]),
      policyReferences: Object.freeze([]),
      metadata: Object.freeze({}),
    });
  }

  if (!isObject(value)) {
    return null;
  }

  const id = normalizeIdentifier(
    value.id ??
      value.approvalId ??
      value.requirementId,
    `approval-${String(index + 1).padStart(4, '0')}`,
  );

  return Object.freeze({
    id,
    type: normalizeToken(
      value.type ??
        value.approvalType ??
        value.requirementType,
    ),
    status: normalizeToken(value.status, 'pending'),
    required: value.required !== false,
    approvers: normalizeParties(
      value.approvers ??
        value.approverIds ??
        value.authorizedApprovers,
      'approver',
    ),
    evidenceReferences: normalizeReferences(
      value.evidenceReferences ??
        value.evidence ??
        value.approvalEvidence,
    ),
    policyReferences: normalizeReferences(
      value.policyReferences ??
        value.policies,
    ),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeApprovalRequirements = (values) =>
  Object.freeze(
    toArray(values)
      .map(normalizeApprovalRequirement)
      .filter(Boolean)
      .sort((left, right) => left.id.localeCompare(right.id)),
  );

const normalizeSegregationOfDuties = (value) => {
  if (value === true) {
    return Object.freeze({
      defined: true,
      enforced: true,
      ownerCannotApprove: true,
      ownerCannotDecide: false,
      approverCannotDecide: false,
      incompatibleAssignments: Object.freeze([]),
      metadata: Object.freeze({}),
    });
  }

  if (!isObject(value)) {
    return Object.freeze({
      defined: false,
      enforced: false,
      ownerCannotApprove: false,
      ownerCannotDecide: false,
      approverCannotDecide: false,
      incompatibleAssignments: Object.freeze([]),
      metadata: Object.freeze({}),
    });
  }

  return Object.freeze({
    defined: value.defined !== false,
    enforced: value.enforced === true,
    ownerCannotApprove:
      value.ownerCannotApprove === true,
    ownerCannotDecide:
      value.ownerCannotDecide === true,
    approverCannotDecide:
      value.approverCannotDecide === true,
    incompatibleAssignments: Object.freeze(
      toArray(
        value.incompatibleAssignments ??
          value.conflicts ??
          value.segregationRules,
      )
        .map((entry, index) => {
          if (!isObject(entry)) {
            return null;
          }

          return Object.freeze({
            id: normalizeIdentifier(
              entry.id,
              `segregation-rule-${String(index + 1).padStart(
                4,
                '0',
              )}`,
            ),
            leftPartyId: normalizeIdentifier(
              entry.leftPartyId ??
                entry.sourcePartyId ??
                entry.partyA,
            ),
            rightPartyId: normalizeIdentifier(
              entry.rightPartyId ??
                entry.targetPartyId ??
                entry.partyB,
            ),
            leftRole: normalizeToken(
              entry.leftRole ??
                entry.sourceRole,
            ),
            rightRole: normalizeToken(
              entry.rightRole ??
                entry.targetRole,
            ),
            metadata: cloneAndFreeze(
              isObject(entry.metadata)
                ? entry.metadata
                : {},
            ),
          });
        })
        .filter(Boolean)
        .sort((left, right) =>
          left.id.localeCompare(right.id),
        ),
    ),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeEscalation = (value) => {
  if (!isObject(value)) {
    return Object.freeze({
      defined: false,
      status: 'not-required',
      authorities: Object.freeze([]),
      triggers: Object.freeze([]),
      targetLevels: Object.freeze([]),
      policyReferences: Object.freeze([]),
      metadata: Object.freeze({}),
    });
  }

  return Object.freeze({
    defined: value.defined !== false,
    status: normalizeToken(value.status, 'defined'),
    authorities: normalizeParties(
      value.authorities ??
        value.escalationAuthorities ??
        value.recipients,
      'escalation-authority',
    ),
    triggers: uniqueSortedStrings(
      value.triggers ??
        value.conditions ??
        value.escalationTriggers,
    ),
    targetLevels: uniqueSortedStrings(
      value.targetLevels ??
        value.levels ??
        value.escalationLevels,
    ),
    policyReferences: normalizeReferences(
      value.policyReferences ??
        value.policies,
    ),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeException = (value, index) => {
  if (!isObject(value)) {
    return null;
  }

  return Object.freeze({
    id: normalizeIdentifier(
      value.id ??
        value.exceptionId,
      `exception-${String(index + 1).padStart(4, '0')}`,
    ),
    status: normalizeToken(value.status, 'requested'),
    reason: normalizeString(
      value.reason ??
        value.justification,
    ),
    owner: normalizeParty(
      value.owner ??
        value.exceptionOwner,
      'exception-owner',
    ),
    approvers: normalizeParties(
      value.approvers ??
        value.approverIds,
      'exception-approver',
    ),
    approvalReferences: normalizeReferences(
      value.approvalReferences ??
        value.approvals,
    ),
    policyReferences: normalizeReferences(
      value.policyReferences ??
        value.policies,
    ),
    expiration: normalizeString(
      value.expiration ??
        value.expiresAt,
    ),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeExceptions = (values) =>
  Object.freeze(
    toArray(values)
      .map(normalizeException)
      .filter(Boolean)
      .sort((left, right) => left.id.localeCompare(right.id)),
  );

const normalizeGovernanceControl = (value, index) => {
  if (isNonEmptyString(value)) {
    return Object.freeze({
      id: normalizeIdentifier(value),
      type: '',
      status: '',
      mandatory: true,
      ownerIds: Object.freeze([]),
      policyReferences: Object.freeze([]),
      evidenceReferences: Object.freeze([]),
      metadata: Object.freeze({}),
    });
  }

  if (!isObject(value)) {
    return null;
  }

  return Object.freeze({
    id: normalizeIdentifier(
      value.id ??
        value.controlId,
      `governance-control-${String(index + 1).padStart(
        4,
        '0',
      )}`,
    ),
    type: normalizeToken(value.type ?? value.controlType),
    status: normalizeToken(value.status),
    mandatory: value.mandatory !== false,
    ownerIds: uniqueSortedStrings(
      value.ownerIds ??
        value.owners,
    ),
    policyReferences: normalizeReferences(
      value.policyReferences ??
        value.policies,
    ),
    evidenceReferences: normalizeReferences(
      value.evidenceReferences ??
        value.evidence,
    ),
    metadata: cloneAndFreeze(
      isObject(value.metadata) ? value.metadata : {},
    ),
  });
};

const normalizeGovernanceControls = (values) =>
  Object.freeze(
    toArray(values)
      .map(normalizeGovernanceControl)
      .filter(Boolean)
      .sort((left, right) => left.id.localeCompare(right.id)),
  );

const normalizeGovernance = (lifecycleDefinition) => {
  const governanceSource = getFirstDefined(
    lifecycleDefinition,
    [
      'governance',
      'governanceDefinition',
      'governanceMetadata',
      'lifecycleGovernance',
    ],
  );

  if (!isObject(governanceSource)) {
    return null;
  }

  const owners = normalizeParties(
    governanceSource.owners ??
      governanceSource.owner ??
      lifecycleDefinition.owner ??
      lifecycleDefinition.owners,
    'owner',
  );

  const decisionAuthorities = normalizeParties(
    governanceSource.decisionAuthorities ??
      governanceSource.decisionAuthority ??
      governanceSource.authorities,
    'decision-authority',
  );

  const responsibilities = normalizeResponsibilities(
    governanceSource.responsibilities ??
      governanceSource.responsibilityAssignments ??
      lifecycleDefinition.responsibilities,
  );

  const policyReferences = normalizeReferences(
    governanceSource.policyReferences ??
      governanceSource.policies ??
      lifecycleDefinition.policyReferences,
  );

  const approvalRequirements =
    normalizeApprovalRequirements(
      governanceSource.approvalRequirements ??
        governanceSource.approvals ??
        lifecycleDefinition.approvalRequirements,
    );

  const segregationOfDuties =
    normalizeSegregationOfDuties(
      governanceSource.segregationOfDuties ??
        governanceSource.segregation ??
        governanceSource.sod,
    );

  const escalation = normalizeEscalation(
    governanceSource.escalation ??
      governanceSource.escalationDefinition,
  );

  const exceptions = normalizeExceptions(
    governanceSource.exceptions ??
      governanceSource.exceptionDefinitions ??
      lifecycleDefinition.exceptions,
  );

  const controls = normalizeGovernanceControls(
    governanceSource.controls ??
      governanceSource.governanceControls ??
      lifecycleDefinition.governanceControls,
  );

  return Object.freeze({
    id: normalizeIdentifier(
      governanceSource.id ??
        governanceSource.governanceId,
    ),
    status: normalizeToken(
      governanceSource.status ??
        lifecycleDefinition.governanceStatus,
      'draft',
    ),
    owners,
    responsibilities,
    policyReferences,
    decisionAuthorities,
    approvalRequirements,
    segregationOfDuties,
    escalation,
    exceptions,
    controls,
    metadata: cloneAndFreeze(
      isObject(governanceSource.metadata)
        ? governanceSource.metadata
        : {},
    ),
  });
};

const normalizeLifecycleDefinition = (
  value,
  index,
) => {
  const source = isObject(value) ? value : {};

  const id = normalizeIdentifier(
    source.id ??
      source.lifecycleId ??
      source.definitionId ??
      source.key,
    `lifecycle-${String(index + 1).padStart(4, '0')}`,
  );

  return Object.freeze({
    id,
    type: normalizeToken(
      source.type ??
        source.lifecycleType ??
        source.definitionType,
    ),
    status: normalizeToken(
      source.status ??
        source.lifecycleStatus,
      'draft',
    ),
    name: normalizeString(
      source.name ??
        source.title,
    ),
    governance: normalizeGovernance(source),
    controlReferences: normalizeReferences(
      source.controlReferences ??
        source.controls,
    ),
    policyReferences: normalizeReferences(
      source.policyReferences ??
        source.policies,
    ),
    metadata: cloneAndFreeze(
      isObject(source.metadata) ? source.metadata : {},
    ),
  });
};

const normalizeLifecycleDefinitions = (
  definitions,
) =>
  Object.freeze(
    definitions
      .map(normalizeLifecycleDefinition)
      .sort((left, right) => left.id.localeCompare(right.id)),
  );

const extractReferenceIds = (
  input,
  collectionNames,
  objectNames = [],
) => {
  const identifiers = new Set();

  const visitValue = (value) => {
    if (isNonEmptyString(value)) {
      identifiers.add(normalizeIdentifier(value));
      return;
    }

    if (Array.isArray(value)) {
      value.forEach(visitValue);
      return;
    }

    if (!isObject(value)) {
      return;
    }

    const id = normalizeIdentifier(
      value.id ??
        value.referenceId ??
        value.policyId ??
        value.roleId ??
        value.controlId,
    );

    if (id) {
      identifiers.add(id);
    }
  };

  collectionNames.forEach((collectionName) => {
    visitValue(input?.[collectionName]);
  });

  objectNames.forEach((objectName) => {
    const objectValue = input?.[objectName];

    if (!isObject(objectValue)) {
      return;
    }

    Object.keys(objectValue)
      .sort((left, right) => left.localeCompare(right))
      .forEach((key) => {
        identifiers.add(normalizeIdentifier(key));
        visitValue(objectValue[key]);
      });
  });

  return Object.freeze(
    [...identifiers]
      .filter(Boolean)
      .sort((left, right) => left.localeCompare(right)),
  );
};

const buildReferenceContext = (input) =>
  Object.freeze({
    policyIds: extractReferenceIds(
      input,
      [
        'policies',
        'policyDefinitions',
        'policyRegistryEntries',
      ],
      [
        'policyRegistry',
        'policiesById',
      ],
    ),

    roleIds: extractReferenceIds(
      input,
      [
        'roles',
        'roleDefinitions',
        'authorities',
        'parties',
      ],
      [
        'roleRegistry',
        'rolesById',
        'authoritiesById',
      ],
    ),

    controlIds: extractReferenceIds(
      input,
      [
        'controls',
        'controlDefinitions',
        'governanceControls',
      ],
      [
        'controlRegistry',
        'controlsById',
      ],
    ),
  });

const createFinding = ({
  code,
  severity,
  lifecycleId,
  governanceId = '',
  path,
  message,
  expected = null,
  actual = null,
  referenceId = '',
  metadata = {},
}) =>
  Object.freeze({
    code: normalizeIdentifier(code),
    severity: normalizeToken(severity, 'warning'),
    lifecycleId: normalizeIdentifier(lifecycleId),
    governanceId: normalizeIdentifier(governanceId),
    path: normalizeString(path),
    message: normalizeString(message),
    expected: cloneAndFreeze(expected),
    actual: cloneAndFreeze(actual),
    referenceId: normalizeIdentifier(referenceId),
    metadata: cloneAndFreeze(metadata),
  });

const sortFindings = (findings) =>
  Object.freeze(
    [...findings].sort((left, right) => {
      const severityComparison =
        (SEVERITY_ORDER[left.severity] ?? 99) -
        (SEVERITY_ORDER[right.severity] ?? 99);

      if (severityComparison !== 0) {
        return severityComparison;
      }

      const lifecycleComparison =
        left.lifecycleId.localeCompare(right.lifecycleId);

      if (lifecycleComparison !== 0) {
        return lifecycleComparison;
      }

      const pathComparison =
        left.path.localeCompare(right.path);

      if (pathComparison !== 0) {
        return pathComparison;
      }

      const codeComparison =
        left.code.localeCompare(right.code);

      if (codeComparison !== 0) {
        return codeComparison;
      }

      return left.referenceId.localeCompare(
        right.referenceId,
      );
    }),
  );

const findDuplicateIds = (entries) => {
  const counts = entries.reduce((accumulator, entry) => {
    const id = normalizeIdentifier(entry?.id);

    if (!id) {
      return accumulator;
    }

    accumulator.set(id, (accumulator.get(id) ?? 0) + 1);
    return accumulator;
  }, new Map());

  return Object.freeze(
    [...counts.entries()]
      .filter(([, count]) => count > 1)
      .map(([id]) => id)
      .sort((left, right) => left.localeCompare(right)),
  );
};

const collectPartyIds = (parties) =>
  new Set(parties.map((party) => party.id));

const intersects = (leftSet, rightSet) =>
  [...leftSet].filter((value) => rightSet.has(value));

const getRequiredFieldValue = (governance, field) => {
  const aliases = {
    owner: governance.owners,
    owners: governance.owners,
    responsibilities: governance.responsibilities,
    policyReferences: governance.policyReferences,
    policies: governance.policyReferences,
    decisionAuthorities: governance.decisionAuthorities,
    authorities: governance.decisionAuthorities,
    approvalRequirements: governance.approvalRequirements,
    approvals: governance.approvalRequirements,
    segregationOfDuties: governance.segregationOfDuties,
    escalation: governance.escalation,
    exceptions: governance.exceptions,
    controls: governance.controls,
    status: governance.status,
  };

  return aliases[field] ?? governance[field];
};

const isRequiredFieldPresent = (value) => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isObject(value)) {
    return Object.keys(value).length > 0;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  return isNonEmptyString(value);
};

const evaluateRequiredFields = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;

  configuration.governance.requiredGovernanceFields
    .forEach((field) => {
      const value = getRequiredFieldValue(
        governance,
        field,
      );

      if (isRequiredFieldPresent(value)) {
        return;
      }

      findings.push(
        createFinding({
          code: FINDING_CODES.MISSING_REQUIRED_FIELD,
          severity:
            configuration.severity.missingGovernance,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path: `governance.${field}`,
          message:
            `Required Lifecycle governance field "${field}" is missing or empty.`,
          expected: 'defined',
          actual: value ?? null,
          metadata: {
            requiredField: field,
          },
        }),
      );
    });

  return findings;
};

const evaluateOwners = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;
  const owners = governance.owners;

  if (
    configuration.governance.requireOwner &&
    owners.length === 0
  ) {
    findings.push(
      createFinding({
        code: FINDING_CODES.MISSING_OWNER,
        severity: configuration.severity.missingOwner,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.owners',
        message:
          'Lifecycle governance does not define an owner.',
        expected: {
          minimumOwners:
            configuration.governance.minimumOwners,
        },
        actual: {
          ownerCount: owners.length,
        },
      }),
    );

    return findings;
  }

  if (
    !hasMinimumEntries(
      owners,
      configuration.governance.minimumOwners,
    )
  ) {
    findings.push(
      createFinding({
        code: FINDING_CODES.INSUFFICIENT_OWNERS,
        severity: configuration.severity.missingOwner,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.owners',
        message:
          'Lifecycle governance defines fewer owners than required.',
        expected: {
          minimumOwners:
            configuration.governance.minimumOwners,
        },
        actual: {
          ownerCount: owners.length,
        },
      }),
    );
  }

  return findings;
};

const evaluateResponsibilities = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;
  const responsibilities = governance.responsibilities;

  if (
    configuration.governance.requireResponsibilities &&
    responsibilities.length === 0
  ) {
    findings.push(
      createFinding({
        code: FINDING_CODES.MISSING_RESPONSIBILITIES,
        severity:
          configuration.severity.missingResponsibilities,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.responsibilities',
        message:
          'Lifecycle governance does not define responsibilities.',
        expected: {
          minimumResponsibilities:
            configuration.governance
              .minimumResponsibilities,
        },
        actual: {
          responsibilityCount: 0,
        },
      }),
    );

    return findings;
  }

  if (
    !hasMinimumEntries(
      responsibilities,
      configuration.governance
        .minimumResponsibilities,
    )
  ) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.INSUFFICIENT_RESPONSIBILITIES,
        severity:
          configuration.severity.missingResponsibilities,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.responsibilities',
        message:
          'Lifecycle governance defines fewer responsibilities than required.',
        expected: {
          minimumResponsibilities:
            configuration.governance
              .minimumResponsibilities,
        },
        actual: {
          responsibilityCount: responsibilities.length,
        },
      }),
    );
  }

  return findings;
};

const evaluatePolicyReferences = (
  definition,
  configuration,
  referenceContext,
) => {
  const findings = [];
  const governance = definition.governance;
  const references = governance.policyReferences;

  if (
    configuration.governance.requirePolicyReferences &&
    references.length === 0
  ) {
    findings.push(
      createFinding({
        code: FINDING_CODES.MISSING_POLICY_REFERENCES,
        severity:
          configuration.severity.missingPolicyReferences,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.policyReferences',
        message:
          'Lifecycle governance does not define policy references.',
        expected: {
          minimumPolicyReferences:
            configuration.governance
              .minimumPolicyReferences,
        },
        actual: {
          policyReferenceCount: 0,
        },
      }),
    );

    return findings;
  }

  if (
    !hasMinimumEntries(
      references,
      configuration.governance
        .minimumPolicyReferences,
    )
  ) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.INSUFFICIENT_POLICY_REFERENCES,
        severity:
          configuration.severity.missingPolicyReferences,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.policyReferences',
        message:
          'Lifecycle governance defines fewer policy references than required.',
        expected: {
          minimumPolicyReferences:
            configuration.governance
              .minimumPolicyReferences,
        },
        actual: {
          policyReferenceCount: references.length,
        },
      }),
    );
  }

  const knownPolicyIds = new Set(
    referenceContext.policyIds,
  );

  if (knownPolicyIds.size === 0) {
    return findings;
  }

  references.forEach((reference) => {
    if (knownPolicyIds.has(reference.id)) {
      return;
    }

    findings.push(
      createFinding({
        code:
          FINDING_CODES.UNRESOLVED_POLICY_REFERENCE,
        severity:
          configuration.severity
            .unresolvedPolicyReference,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.policyReferences',
        message:
          `Lifecycle governance references unknown policy "${reference.id}".`,
        expected: 'resolvable policy reference',
        actual: reference.id,
        referenceId: reference.id,
      }),
    );
  });

  return findings;
};

const evaluateDecisionAuthorities = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;
  const authorities = governance.decisionAuthorities;

  const statusRequiresAuthority =
    configuration.governance
      .statusesRequiringDecisionAuthority
      .includes(definition.status);

  const authorityRequired =
    configuration.governance
      .requireDecisionAuthorities ||
    statusRequiresAuthority;

  if (authorityRequired && authorities.length === 0) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.MISSING_DECISION_AUTHORITIES,
        severity:
          configuration.severity
            .missingDecisionAuthorities,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.decisionAuthorities',
        message:
          'Lifecycle governance does not define a decision authority.',
        expected: {
          minimumDecisionAuthorities:
            configuration.governance
              .minimumDecisionAuthorities,
          lifecycleStatus: definition.status,
        },
        actual: {
          decisionAuthorityCount: 0,
        },
      }),
    );

    return findings;
  }

  if (
    authorityRequired &&
    !hasMinimumEntries(
      authorities,
      configuration.governance
        .minimumDecisionAuthorities,
    )
  ) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.INSUFFICIENT_DECISION_AUTHORITIES,
        severity:
          configuration.severity
            .missingDecisionAuthorities,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.decisionAuthorities',
        message:
          'Lifecycle governance defines fewer decision authorities than required.',
        expected: {
          minimumDecisionAuthorities:
            configuration.governance
              .minimumDecisionAuthorities,
        },
        actual: {
          decisionAuthorityCount: authorities.length,
        },
      }),
    );
  }

  return findings;
};

const evaluateApprovalRequirements = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;
  const approvals = governance.approvalRequirements;

  const statusRequiresApproval =
    configuration.governance
      .statusesRequiringApproval
      .includes(definition.status);

  const approvalRequired =
    configuration.governance
      .requireApprovalRequirements ||
    statusRequiresApproval;

  if (approvalRequired && approvals.length === 0) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.MISSING_APPROVAL_REQUIREMENTS,
        severity:
          configuration.severity
            .missingApprovalRequirements,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.approvalRequirements',
        message:
          'Lifecycle governance does not define approval requirements.',
        expected: {
          minimumApprovalRequirements:
            configuration.governance
              .minimumApprovalRequirements,
          lifecycleStatus: definition.status,
        },
        actual: {
          approvalRequirementCount: 0,
        },
      }),
    );

    return findings;
  }

  if (
    approvalRequired &&
    !hasMinimumEntries(
      approvals,
      configuration.governance
        .minimumApprovalRequirements,
    )
  ) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.INSUFFICIENT_APPROVAL_REQUIREMENTS,
        severity:
          configuration.severity
            .missingApprovalRequirements,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.approvalRequirements',
        message:
          'Lifecycle governance defines fewer approval requirements than required.',
        expected: {
          minimumApprovalRequirements:
            configuration.governance
              .minimumApprovalRequirements,
        },
        actual: {
          approvalRequirementCount: approvals.length,
        },
      }),
    );
  }

  approvals.forEach((approval) => {
    if (
      !configuration.governance
        .acceptedApprovalStatuses
        .includes(approval.status)
    ) {
      findings.push(
        createFinding({
          code:
            FINDING_CODES.INVALID_APPROVAL_STATUS,
          severity:
            configuration.severity
              .missingApprovalRequirements,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.approvalRequirements.${approval.id}.status`,
          message:
            `Approval requirement "${approval.id}" has an unsupported status.`,
          expected:
            configuration.governance
              .acceptedApprovalStatuses,
          actual: approval.status,
          referenceId: approval.id,
        }),
      );
    }

    if (
      approval.required &&
      approval.approvers.length === 0
    ) {
      findings.push(
        createFinding({
          code: FINDING_CODES.MISSING_APPROVERS,
          severity:
            configuration.severity
              .missingApprovalRequirements,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.approvalRequirements.${approval.id}.approvers`,
          message:
            `Required approval "${approval.id}" does not define approvers.`,
          expected: {
            minimumApprovers:
              configuration.governance
                .minimumApproversPerRequirement,
          },
          actual: {
            approverCount: 0,
          },
          referenceId: approval.id,
        }),
      );
    } else if (
      approval.required &&
      !hasMinimumEntries(
        approval.approvers,
        configuration.governance
          .minimumApproversPerRequirement,
      )
    ) {
      findings.push(
        createFinding({
          code: FINDING_CODES.INSUFFICIENT_APPROVERS,
          severity:
            configuration.severity
              .missingApprovalRequirements,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.approvalRequirements.${approval.id}.approvers`,
          message:
            `Required approval "${approval.id}" defines fewer approvers than required.`,
          expected: {
            minimumApprovers:
              configuration.governance
                .minimumApproversPerRequirement,
          },
          actual: {
            approverCount:
              approval.approvers.length,
          },
          referenceId: approval.id,
        }),
      );
    }

    if (
      statusRequiresApproval &&
      approval.required &&
      approval.status !== 'approved'
    ) {
      findings.push(
        createFinding({
          code:
            FINDING_CODES.REQUIRED_APPROVAL_NOT_SATISFIED,
          severity:
            configuration.severity
              .missingApprovalEvidence,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.approvalRequirements.${approval.id}.status`,
          message:
            `Lifecycle status "${definition.status}" requires approval "${approval.id}" to be satisfied.`,
          expected: 'approved',
          actual: approval.status,
          referenceId: approval.id,
        }),
      );
    }
  });

  return findings;
};

const evaluateSegregationOfDuties = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;
  const segregation = governance.segregationOfDuties;

  if (
    configuration.governance
      .requireSegregationOfDuties &&
    !segregation.defined
  ) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.MISSING_SEGREGATION_OF_DUTIES,
        severity:
          configuration.severity
            .missingSegregationOfDuties,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.segregationOfDuties',
        message:
          'Lifecycle governance does not define segregation of duties.',
        expected: {
          defined: true,
        },
        actual: {
          defined: segregation.defined,
        },
      }),
    );
  }

  const ownerIds = collectPartyIds(governance.owners);
  const authorityIds = collectPartyIds(
    governance.decisionAuthorities,
  );

  const approverIds = new Set(
    governance.approvalRequirements.flatMap(
      (approval) =>
        approval.approvers.map(
          (approver) => approver.id,
        ),
    ),
  );

  const ownerApproverConflicts = intersects(
    ownerIds,
    approverIds,
  );

  const ownerDecisionConflicts = intersects(
    ownerIds,
    authorityIds,
  );

  const approverDecisionConflicts = intersects(
    approverIds,
    authorityIds,
  );

  const ownerCannotApprove =
    segregation.ownerCannotApprove ||
    !configuration.governance.allowOwnerAsApprover;

  const ownerCannotDecide =
    segregation.ownerCannotDecide ||
    !configuration.governance
      .allowOwnerAsDecisionAuthority;

  const approverCannotDecide =
    segregation.approverCannotDecide ||
    !configuration.governance
      .allowApproverAsDecisionAuthority;

  ownerApproverConflicts
    .filter(() => ownerCannotApprove)
    .sort((left, right) => left.localeCompare(right))
    .forEach((partyId) => {
      findings.push(
        createFinding({
          code:
            FINDING_CODES.OWNER_APPROVER_CONFLICT,
          severity:
            configuration.severity.segregationConflict,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path: 'governance.segregationOfDuties',
          message:
            `Party "${partyId}" is assigned as both Lifecycle owner and approver.`,
          expected: 'segregated assignments',
          actual: {
            partyId,
            assignments: ['owner', 'approver'],
          },
          referenceId: partyId,
        }),
      );
    });

  ownerDecisionConflicts
    .filter(() => ownerCannotDecide)
    .sort((left, right) => left.localeCompare(right))
    .forEach((partyId) => {
      findings.push(
        createFinding({
          code:
            FINDING_CODES
              .OWNER_DECISION_AUTHORITY_CONFLICT,
          severity:
            configuration.severity.segregationConflict,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path: 'governance.segregationOfDuties',
          message:
            `Party "${partyId}" is assigned as both Lifecycle owner and decision authority.`,
          expected: 'segregated assignments',
          actual: {
            partyId,
            assignments: [
              'owner',
              'decision-authority',
            ],
          },
          referenceId: partyId,
        }),
      );
    });

  approverDecisionConflicts
    .filter(() => approverCannotDecide)
    .sort((left, right) => left.localeCompare(right))
    .forEach((partyId) => {
      findings.push(
        createFinding({
          code:
            FINDING_CODES
              .APPROVER_DECISION_AUTHORITY_CONFLICT,
          severity:
            configuration.severity.segregationConflict,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path: 'governance.segregationOfDuties',
          message:
            `Party "${partyId}" is assigned as both approver and decision authority.`,
          expected: 'segregated assignments',
          actual: {
            partyId,
            assignments: [
              'approver',
              'decision-authority',
            ],
          },
          referenceId: partyId,
        }),
      );
    });

  segregation.incompatibleAssignments.forEach(
    (assignment) => {
      const sameParty =
        assignment.leftPartyId &&
        assignment.rightPartyId &&
        assignment.leftPartyId ===
          assignment.rightPartyId;

      if (!sameParty) {
        return;
      }

      findings.push(
        createFinding({
          code:
            FINDING_CODES.OWNER_APPROVER_CONFLICT,
          severity:
            configuration.severity.segregationConflict,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.segregationOfDuties.incompatibleAssignments.${assignment.id}`,
          message:
            `Segregation rule "${assignment.id}" assigns incompatible responsibilities to the same party.`,
          expected: 'different assigned parties',
          actual: {
            partyId: assignment.leftPartyId,
            leftRole: assignment.leftRole,
            rightRole: assignment.rightRole,
          },
          referenceId: assignment.id,
        }),
      );
    },
  );

  return findings;
};

const evaluateEscalation = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;
  const escalation = governance.escalation;

  const statusRequiresEscalation =
    configuration.governance
      .statusesRequiringEscalation
      .includes(definition.status);

  const escalationRequired =
    configuration.governance
      .requireEscalationDefinition ||
    statusRequiresEscalation;

  if (escalationRequired && !escalation.defined) {
    findings.push(
      createFinding({
        code: FINDING_CODES.MISSING_ESCALATION,
        severity:
          configuration.severity.missingEscalation,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.escalation',
        message:
          `Lifecycle status "${definition.status}" requires an escalation definition.`,
        expected: {
          defined: true,
        },
        actual: {
          defined: escalation.defined,
        },
      }),
    );

    return findings;
  }

  if (
    escalation.defined &&
    !configuration.governance
      .acceptedEscalationStatuses
      .includes(escalation.status)
  ) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.INVALID_ESCALATION_STATUS,
        severity:
          configuration.severity.missingEscalation,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.escalation.status',
        message:
          'Lifecycle governance escalation has an unsupported status.',
        expected:
          configuration.governance
            .acceptedEscalationStatuses,
        actual: escalation.status,
      }),
    );
  }

  return findings;
};

const evaluateExceptions = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;
  const exceptions = governance.exceptions;

  if (
    configuration.governance
      .requireExceptionDefinition &&
    exceptions.length === 0
  ) {
    findings.push(
      createFinding({
        code:
          FINDING_CODES.MISSING_EXCEPTION_DEFINITION,
        severity:
          configuration.severity
            .missingExceptionDefinition,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'governance.exceptions',
        message:
          'Lifecycle governance does not define an exception mechanism.',
        expected: 'at least one exception definition',
        actual: {
          exceptionCount: 0,
        },
      }),
    );
  }

  exceptions.forEach((exception) => {
    if (
      !configuration.governance
        .acceptedExceptionStatuses
        .includes(exception.status)
    ) {
      findings.push(
        createFinding({
          code:
            FINDING_CODES.INVALID_EXCEPTION_STATUS,
          severity:
            configuration.severity
              .missingExceptionDefinition,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.exceptions.${exception.id}.status`,
          message:
            `Lifecycle governance exception "${exception.id}" has an unsupported status.`,
          expected:
            configuration.governance
              .acceptedExceptionStatuses,
          actual: exception.status,
          referenceId: exception.id,
        }),
      );
    }

    if (
      exception.status === 'approved' &&
      exception.approvers.length === 0 &&
      exception.approvalReferences.length === 0
    ) {
      findings.push(
        createFinding({
          code:
            FINDING_CODES.EXCEPTION_WITHOUT_APPROVAL,
          severity:
            configuration.severity
              .missingApprovalEvidence,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.exceptions.${exception.id}`,
          message:
            `Approved exception "${exception.id}" does not declare approvers or approval references.`,
          expected:
            'approver or approval reference',
          actual: {
            approverCount:
              exception.approvers.length,
            approvalReferenceCount:
              exception.approvalReferences.length,
          },
          referenceId: exception.id,
        }),
      );
    }
  });

  return findings;
};

const evaluateGovernanceStatus = (
  definition,
  configuration,
) => {
  const governance = definition.governance;

  if (
    configuration.governance.acceptedStatuses.includes(
      governance.status,
    )
  ) {
    return [];
  }

  return [
    createFinding({
      code:
        FINDING_CODES.INVALID_GOVERNANCE_STATUS,
      severity:
        configuration.severity
          .invalidGovernanceStatus,
      lifecycleId: definition.id,
      governanceId: governance.id,
      path: 'governance.status',
      message:
        `Lifecycle governance status "${governance.status}" is not supported.`,
      expected:
        configuration.governance.acceptedStatuses,
      actual: governance.status,
    }),
  ];
};

const evaluateRoleReferences = (
  definition,
  configuration,
  referenceContext,
) => {
  if (referenceContext.roleIds.length === 0) {
    return [];
  }

  const findings = [];
  const knownRoleIds = new Set(referenceContext.roleIds);
  const governance = definition.governance;

  const parties = [
    ...governance.owners,
    ...governance.decisionAuthorities,
    ...governance.approvalRequirements.flatMap(
      (approval) => approval.approvers,
    ),
    ...governance.escalation.authorities,
    ...governance.exceptions.flatMap(
      (exception) => [
        ...(exception.owner
          ? [exception.owner]
          : []),
        ...exception.approvers,
      ],
    ),
  ];

  parties
    .filter(
      (party) =>
        party.role &&
        !knownRoleIds.has(party.role),
    )
    .sort((left, right) => {
      const roleComparison =
        left.role.localeCompare(right.role);

      if (roleComparison !== 0) {
        return roleComparison;
      }

      return left.id.localeCompare(right.id);
    })
    .forEach((party) => {
      findings.push(
        createFinding({
          code:
            FINDING_CODES.UNRESOLVED_ROLE_REFERENCE,
          severity:
            configuration.severity
              .unresolvedRoleReference,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path: 'governance.roles',
          message:
            `Lifecycle governance party "${party.id}" references unknown role "${party.role}".`,
          expected: 'resolvable role reference',
          actual: party.role,
          referenceId: party.role,
          metadata: {
            partyId: party.id,
          },
        }),
      );
    });

  return findings;
};

const evaluateControls = (
  definition,
  configuration,
  referenceContext,
) => {
  const findings = [];
  const governance = definition.governance;
  const knownControlIds = new Set(
    referenceContext.controlIds,
  );

  const controlsById = new Map(
    governance.controls.map((control) => [
      control.id,
      control,
    ]),
  );

  definition.controlReferences.forEach((reference) => {
    const locallyDefined =
      controlsById.has(reference.id);

    const externallyResolvable =
      knownControlIds.size === 0 ||
      knownControlIds.has(reference.id);

    if (locallyDefined || externallyResolvable) {
      return;
    }

    findings.push(
      createFinding({
        code:
          FINDING_CODES.UNRESOLVED_CONTROL_REFERENCE,
        severity:
          configuration.severity
            .unresolvedControlReference,
        lifecycleId: definition.id,
        governanceId: governance.id,
        path: 'controlReferences',
        message:
          `Lifecycle definition references unknown governance control "${reference.id}".`,
        expected:
          'locally defined or externally resolvable control',
        actual: reference.id,
        referenceId: reference.id,
      }),
    );
  });

  governance.controls.forEach((control) => {
    if (
      control.mandatory &&
      control.ownerIds.length === 0
    ) {
      findings.push(
        createFinding({
          code: FINDING_CODES.INCONSISTENT_CONTROL,
          severity:
            configuration.severity
              .inconsistentGovernanceControl,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.controls.${control.id}.ownerIds`,
          message:
            `Mandatory governance control "${control.id}" does not define an owner.`,
          expected: 'at least one control owner',
          actual: {
            ownerCount: 0,
          },
          referenceId: control.id,
        }),
      );
    }

    if (
      control.mandatory &&
      normalizeToken(control.status) ===
        'disabled' &&
      ['approved', 'active'].includes(
        definition.status,
      )
    ) {
      findings.push(
        createFinding({
          code: FINDING_CODES.INCONSISTENT_CONTROL,
          severity:
            configuration.severity
              .inconsistentGovernanceControl,
          lifecycleId: definition.id,
          governanceId: governance.id,
          path:
            `governance.controls.${control.id}.status`,
          message:
            `Mandatory governance control "${control.id}" is disabled while the Lifecycle definition is "${definition.status}".`,
          expected:
            'enabled or active mandatory control',
          actual: control.status,
          referenceId: control.id,
        }),
      );
    }
  });

  return findings;
};

const evaluateDuplicateGovernanceEntries = (
  definition,
  configuration,
) => {
  const findings = [];
  const governance = definition.governance;

  const collections = Object.freeze([
    Object.freeze({
      name: 'owners',
      entries: governance.owners,
    }),
    Object.freeze({
      name: 'responsibilities',
      entries: governance.responsibilities,
    }),
    Object.freeze({
      name: 'policyReferences',
      entries: governance.policyReferences,
    }),
    Object.freeze({
      name: 'decisionAuthorities',
      entries: governance.decisionAuthorities,
    }),
    Object.freeze({
      name: 'approvalRequirements',
      entries: governance.approvalRequirements,
    }),
    Object.freeze({
      name: 'exceptions',
      entries: governance.exceptions,
    }),
    Object.freeze({
      name: 'controls',
      entries: governance.controls,
    }),
  ]);

  collections.forEach((collection) => {
    findDuplicateIds(collection.entries).forEach(
      (duplicateId) => {
        findings.push(
          createFinding({
            code:
              FINDING_CODES.DUPLICATE_GOVERNANCE_ENTRY,
            severity:
              configuration.severity
                .duplicateGovernanceEntry,
            lifecycleId: definition.id,
            governanceId: governance.id,
            path: `governance.${collection.name}`,
            message:
              `Lifecycle governance collection "${collection.name}" contains duplicate identifier "${duplicateId}".`,
            expected: 'unique identifiers',
            actual: duplicateId,
            referenceId: duplicateId,
            metadata: {
              collection: collection.name,
            },
          }),
        );
      },
    );
  });

  return findings;
};

const evaluateLifecycleDefinition = (
  definition,
  configuration,
  referenceContext,
) => {
  if (!definition.governance) {
    return Object.freeze({
      lifecycleId: definition.id,
      governanceId: '',
      status: 'non-compliant',
      findings: Object.freeze([
        createFinding({
          code: FINDING_CODES.MISSING_GOVERNANCE,
          severity:
            configuration.severity.missingGovernance,
          lifecycleId: definition.id,
          path: 'governance',
          message:
            'Lifecycle definition does not contain a governance declaration.',
          expected: 'governance declaration',
          actual: null,
        }),
      ]),
      metrics: Object.freeze({
        ownerCount: 0,
        responsibilityCount: 0,
        policyReferenceCount: 0,
        decisionAuthorityCount: 0,
        approvalRequirementCount: 0,
        exceptionCount: 0,
        controlCount: 0,
        errorCount: 1,
        warningCount: 0,
        infoCount: 0,
      }),
    });
  }

  const findings = sortFindings([
    ...evaluateRequiredFields(
      definition,
      configuration,
    ),
    ...evaluateOwners(definition, configuration),
    ...evaluateResponsibilities(
      definition,
      configuration,
    ),
    ...evaluatePolicyReferences(
      definition,
      configuration,
      referenceContext,
    ),
    ...evaluateDecisionAuthorities(
      definition,
      configuration,
    ),
    ...evaluateApprovalRequirements(
      definition,
      configuration,
    ),
    ...evaluateSegregationOfDuties(
      definition,
      configuration,
    ),
    ...evaluateEscalation(
      definition,
      configuration,
    ),
    ...evaluateExceptions(
      definition,
      configuration,
    ),
    ...evaluateGovernanceStatus(
      definition,
      configuration,
    ),
    ...evaluateRoleReferences(
      definition,
      configuration,
      referenceContext,
    ),
    ...evaluateControls(
      definition,
      configuration,
      referenceContext,
    ),
    ...evaluateDuplicateGovernanceEntries(
      definition,
      configuration,
    ),
  ]);

  const errorCount = findings.filter(
    (finding) => finding.severity === 'error',
  ).length;

  const warningCount = findings.filter(
    (finding) => finding.severity === 'warning',
  ).length;

  const infoCount = findings.filter(
    (finding) => finding.severity === 'info',
  ).length;

  const status =
    errorCount > 0
      ? 'non-compliant'
      : warningCount > 0
        ? 'conditionally-compliant'
        : 'compliant';

  return Object.freeze({
    lifecycleId: definition.id,
    governanceId: definition.governance.id,
    status,
    findings,
    metrics: Object.freeze({
      ownerCount:
        definition.governance.owners.length,
      responsibilityCount:
        definition.governance.responsibilities.length,
      policyReferenceCount:
        definition.governance.policyReferences.length,
      decisionAuthorityCount:
        definition.governance
          .decisionAuthorities.length,
      approvalRequirementCount:
        definition.governance
          .approvalRequirements.length,
      exceptionCount:
        definition.governance.exceptions.length,
      controlCount:
        definition.governance.controls.length,
      errorCount,
      warningCount,
      infoCount,
    }),
  });
};

const buildGovernanceIndex = (evaluations) => {
  const byLifecycleId = {};
  const byGovernanceStatus = {
    compliant: [],
    'conditionally-compliant': [],
    'non-compliant': [],
  };

  evaluations.forEach((evaluation) => {
    byLifecycleId[evaluation.lifecycleId] = evaluation;

    if (!byGovernanceStatus[evaluation.status]) {
      byGovernanceStatus[evaluation.status] = [];
    }

    byGovernanceStatus[evaluation.status].push(
      evaluation.lifecycleId,
    );
  });

  Object.keys(byGovernanceStatus).forEach((status) => {
    byGovernanceStatus[status].sort((left, right) =>
      left.localeCompare(right),
    );
  });

  return Object.freeze({
    byLifecycleId: cloneAndFreeze(byLifecycleId),
    byGovernanceStatus:
      cloneAndFreeze(byGovernanceStatus),
  });
};

const buildSummary = (
  definitions,
  evaluations,
  findings,
) => {
  const totalDefinitions = definitions.length;

  const definitionsWithGovernance =
    definitions.filter(
      (definition) => definition.governance !== null,
    ).length;

  const compliantDefinitions =
    evaluations.filter(
      (evaluation) =>
        evaluation.status === 'compliant',
    ).length;

  const conditionallyCompliantDefinitions =
    evaluations.filter(
      (evaluation) =>
        evaluation.status ===
        'conditionally-compliant',
    ).length;

  const nonCompliantDefinitions =
    evaluations.filter(
      (evaluation) =>
        evaluation.status === 'non-compliant',
    ).length;

  const errorCount = findings.filter(
    (finding) => finding.severity === 'error',
  ).length;

  const warningCount = findings.filter(
    (finding) => finding.severity === 'warning',
  ).length;

  const infoCount = findings.filter(
    (finding) => finding.severity === 'info',
  ).length;

  const governanceCoverage =
    totalDefinitions === 0
      ? 1
      : definitionsWithGovernance / totalDefinitions;

  const complianceRatio =
    totalDefinitions === 0
      ? 1
      : compliantDefinitions / totalDefinitions;

  return Object.freeze({
    totalDefinitions,
    definitionsWithGovernance,
    definitionsWithoutGovernance:
      totalDefinitions - definitionsWithGovernance,
    compliantDefinitions,
    conditionallyCompliantDefinitions,
    nonCompliantDefinitions,
    governanceCoverage,
    complianceRatio,
    findingCount: findings.length,
    errorCount,
    warningCount,
    infoCount,
  });
};

const buildEvaluation = (
  summary,
  configuration,
) => {
  const errorFailure =
    configuration.policy.failOnErrors &&
    summary.errorCount > 0;

  const warningFailure =
    configuration.policy.failOnWarnings &&
    summary.warningCount > 0;

  const missingGovernanceFailure =
    configuration.policy
      .failOnMissingRequiredGovernance &&
    summary.definitionsWithoutGovernance > 0;

  const passed = !(
    errorFailure ||
    warningFailure ||
    missingGovernanceFailure
  );

  return Object.freeze({
    passed,
    status: passed ? 'passed' : 'failed',
    outcome: passed
      ? 'governance-compliant'
      : 'governance-non-compliant',
    blockingReasons: Object.freeze(
      [
        errorFailure
          ? 'error-findings-present'
          : '',
        warningFailure
          ? 'warning-findings-present'
          : '',
        missingGovernanceFailure
          ? 'required-governance-missing'
          : '',
      ].filter(Boolean),
    ),
  });
};

export class AIEnterprisePipelineLifecycleGovernanceStage {
  static get stageId() {
    return DEFAULT_CONFIGURATION.stageId;
  }

  static get stageType() {
    return DEFAULT_CONFIGURATION.stageType;
  }

  static get stageVersion() {
    return DEFAULT_CONFIGURATION.stageVersion;
  }

  static get domain() {
    return DEFAULT_CONFIGURATION.domain;
  }

  constructor(configuration = {}) {
    this.configuration = mergeConfiguration(configuration);

    Object.freeze(this);
  }

  execute(input = {}) {
    const normalizedInput = isObject(input)
      ? input
      : {};

    const rawDefinitions = extractLifecycleDefinitions(
      normalizedInput,
      this.configuration,
    );

    const definitions =
      normalizeLifecycleDefinitions(rawDefinitions);

    const referenceContext =
      buildReferenceContext(normalizedInput);

    const governanceEvaluations = Object.freeze(
      definitions
        .map((definition) =>
          evaluateLifecycleDefinition(
            definition,
            this.configuration,
            referenceContext,
          ),
        )
        .sort((left, right) =>
          left.lifecycleId.localeCompare(
            right.lifecycleId,
          ),
        ),
    );

    const findings = sortFindings(
      governanceEvaluations.flatMap(
        (evaluation) => evaluation.findings,
      ),
    );

    const governanceIndex =
      buildGovernanceIndex(governanceEvaluations);

    const summary = buildSummary(
      definitions,
      governanceEvaluations,
      findings,
    );

    const evaluation = buildEvaluation(
      summary,
      this.configuration,
    );

    return deepFreeze({
      stage: {
        id: this.configuration.stageId,
        type: this.configuration.stageType,
        version: this.configuration.stageVersion,
        domain: this.configuration.domain,
      },

      governance: {
        definitions,
        evaluations: governanceEvaluations,
        index: governanceIndex,
        referenceContext,
      },

      findings,
      summary,
      evaluation,

      metadata: {
        deterministic: true,
        immutable: true,
        sideEffectFree: true,
        configurationDriven: true,
        metadataDriven: true,
        policyAware: true,
        registryAware: true,
        governanceAware: true,
        complianceAware: true,
      },
    });
  }

  evaluate(input = {}) {
    return this.execute(input);
  }
}