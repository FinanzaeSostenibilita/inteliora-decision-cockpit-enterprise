const ACCOUNTABILITY_STATUS = Object.freeze({
  ACCOUNTABLE: "accountable",
  NOT_ACCOUNTABLE: "not-accountable",
  PARTIALLY_ACCOUNTABLE: "partially-accountable",
  INDETERMINATE: "indeterminate",
});

const SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const EMPTY_OBJECT = Object.freeze({});

const ACCOUNTABILITY_COLLECTION_FIELDS = Object.freeze({
  principles: Object.freeze([
    "accountabilityPrinciples",
    "principles",
  ]),
  requirements: Object.freeze([
    "accountabilityRequirements",
    "requirements",
  ]),
  criteria: Object.freeze([
    "accountabilityCriteria",
    "criteria",
  ]),
  scopes: Object.freeze([
    "accountabilityScopes",
    "accountabilityScope",
    "scopes",
    "scope",
    "applicabilityScopes",
  ]),
  classifications: Object.freeze([
    "accountabilityClassifications",
    "accountabilityClassification",
    "classifications",
    "classification",
  ]),
  ownership: Object.freeze([
    "accountabilityOwnership",
    "ownership",
    "owners",
  ]),
  accountableOwners: Object.freeze([
    "accountableOwners",
    "accountableOwner",
    "accountabilityOwners",
    "accountabilityOwner",
  ]),
  responsibleOwners: Object.freeze([
    "responsibleOwners",
    "responsibleOwner",
    "responsibilityOwners",
    "responsibilityOwner",
  ]),
  authorities: Object.freeze([
    "accountabilityAuthorities",
    "authorities",
    "authority",
  ]),
  responsibilities: Object.freeze([
    "accountabilityResponsibilities",
    "responsibilities",
    "responsibility",
  ]),
  roles: Object.freeze([
    "accountabilityRoles",
    "roles",
  ]),
  subjects: Object.freeze([
    "accountabilitySubjects",
    "subjects",
    "actors",
    "parties",
  ]),
  stakeholders: Object.freeze([
    "accountabilityStakeholders",
    "stakeholders",
  ]),
  functions: Object.freeze([
    "accountabilityFunctions",
    "functions",
    "organizationalFunctions",
  ]),
  bodies: Object.freeze([
    "accountabilityBodies",
    "bodies",
    "committees",
    "boards",
    "oversightBodies",
  ]),
  responsibilityMatrices: Object.freeze([
    "responsibilityMatrices",
    "responsibilityMatrix",
    "accountabilityMatrices",
    "accountabilityMatrix",
    "raciMatrices",
    "raciMatrix",
  ]),
  segregationOfDuties: Object.freeze([
    "segregationOfDuties",
    "separationOfDuties",
    "dutySegregation",
    "dutySeparation",
  ]),
  assignments: Object.freeze([
    "accountabilityAssignments",
    "responsibilityAssignments",
    "roleAssignments",
    "assignments",
    "attributions",
  ]),
  decisionRights: Object.freeze([
    "decisionRights",
    "accountabilityDecisionRights",
  ]),
  approvalRights: Object.freeze([
    "approvalRights",
    "accountabilityApprovalRights",
  ]),
  reviewRights: Object.freeze([
    "reviewRights",
    "accountabilityReviewRights",
  ]),
  escalationRights: Object.freeze([
    "escalationRights",
    "accountabilityEscalationRights",
  ]),
  supervisionObligations: Object.freeze([
    "supervisionObligations",
    "oversightObligations",
    "accountabilitySupervisionObligations",
  ]),
  attestationObligations: Object.freeze([
    "attestationObligations",
    "accountabilityAttestationObligations",
  ]),
  reviewObligations: Object.freeze([
    "reviewObligations",
    "reassessmentObligations",
    "accountabilityReviewObligations",
  ]),
  maintenanceObligations: Object.freeze([
    "maintenanceObligations",
    "accountabilityMaintenanceObligations",
  ]),
  lifecycleResponsibilities: Object.freeze([
    "lifecycleResponsibilities",
    "accountabilityLifecycleResponsibilities",
    "responsibilitiesByLifecycle",
    "lifecycleAccountability",
  ]),
  dependencies: Object.freeze([
    "accountabilityDependencies",
    "dependencies",
  ]),
  assumptions: Object.freeze([
    "accountabilityAssumptions",
    "assumptions",
  ]),
  constraints: Object.freeze([
    "accountabilityConstraints",
    "constraints",
  ]),
  conditions: Object.freeze([
    "accountabilityConditions",
    "conditions",
    "preconditions",
  ]),
  controls: Object.freeze([
    "accountabilityControls",
    "controls",
  ]),
  measures: Object.freeze([
    "accountabilityMeasures",
    "measures",
  ]),
  safeguards: Object.freeze([
    "accountabilitySafeguards",
    "safeguards",
  ]),
  exceptions: Object.freeze([
    "accountabilityExceptions",
    "exceptions",
  ]),
  exclusions: Object.freeze([
    "accountabilityExclusions",
    "exclusions",
  ]),
  derogations: Object.freeze([
    "accountabilityDerogations",
    "derogations",
    "waivers",
  ]),
  exceptionAuthorities: Object.freeze([
    "exceptionAuthorities",
    "exceptionAuthority",
    "derogationAuthorities",
    "derogationAuthority",
    "waiverAuthorities",
    "waiverAuthority",
  ]),
  escalationRules: Object.freeze([
    "accountabilityEscalationRules",
    "escalationRules",
  ]),
  attestationRules: Object.freeze([
    "accountabilityAttestationRules",
    "attestationRules",
  ]),
  reviewRules: Object.freeze([
    "accountabilityReviewRules",
    "reviewRules",
    "reassessmentRules",
  ]),
  maintenanceRules: Object.freeze([
    "accountabilityMaintenanceRules",
    "maintenanceRules",
  ]),
  omissions: Object.freeze([
    "accountabilityOmissions",
    "omissions",
    "missingAccountabilities",
    "missingResponsibilities",
  ]),
  conflicts: Object.freeze([
    "accountabilityConflicts",
    "responsibilityConflicts",
    "conflicts",
  ]),
  overlaps: Object.freeze([
    "accountabilityOverlaps",
    "responsibilityOverlaps",
    "overlaps",
  ]),
  inconsistencies: Object.freeze([
    "accountabilityInconsistencies",
    "responsibilityInconsistencies",
    "inconsistencies",
  ]),
});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const normalizeObject = (value) =>
  isPlainObject(value) ? value : EMPTY_OBJECT;

const cloneValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneValue);
  }

  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entryValue]) => [
        key,
        cloneValue(entryValue),
      ]),
    );
  }

  return value;
};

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

const normalizeCollection = (value) => {
  if (value === undefined || value === null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value
      .filter((entry) => entry !== undefined && entry !== null)
      .map(cloneValue);
  }

  return [cloneValue(value)];
};

const normalizeIdentifier = (value, fallback) => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (
    typeof value === "number" ||
    typeof value === "bigint"
  ) {
    return String(value);
  }

  return fallback;
};

const normalizeStatusValue = (value) => {
  if (typeof value !== "string") {
    return undefined;
  }

  return value
    .trim()
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");
};

const selectFirstDefinedValue = (source, candidateFields) => {
  if (!isPlainObject(source)) {
    return undefined;
  }

  for (const field of candidateFields) {
    if (source[field] !== undefined) {
      return source[field];
    }
  }

  return undefined;
};

const readAccountabilitySection = (source) => {
  if (!isPlainObject(source)) {
    return EMPTY_OBJECT;
  }

  const candidates = [
    source.accountability,
    source.intelligenceAccountability,
    source.accountabilityConfiguration,
    source.accountabilityPolicy,
    source.governance?.accountability,
  ];

  return (
    candidates.find(isPlainObject) ??
    EMPTY_OBJECT
  );
};

const extractCollection = (sources, candidateFields) =>
  sources.flatMap((source) => {
    const directValue = selectFirstDefinedValue(
      source,
      candidateFields,
    );

    const accountabilityValue = selectFirstDefinedValue(
      readAccountabilitySection(source),
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(accountabilityValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const candidates = [
      readAccountabilitySection(source),
      source,
    ];

    for (const candidate of candidates) {
      for (const field of candidateFields) {
        if (typeof candidate[field] === "boolean") {
          return candidate[field];
        }
      }
    }
  }

  return undefined;
};

const extractDeclaredStatus = (sources) => {
  const statusFields = [
    "accountabilityStatus",
    "status",
    "classification",
  ];

  for (const source of sources) {
    const candidates = [
      readAccountabilitySection(source),
      source,
    ];

    for (const candidate of candidates) {
      const declaredStatus = selectFirstDefinedValue(
        candidate,
        statusFields,
      );

      const normalizedStatus =
        normalizeStatusValue(declaredStatus);

      if (!normalizedStatus) {
        continue;
      }

      if (
        [
          "accountable",
          "fully-accountable",
          "complete",
          "compliant",
          "satisfied",
          "established",
          "defined",
        ].includes(normalizedStatus)
      ) {
        return ACCOUNTABILITY_STATUS.ACCOUNTABLE;
      }

      if (
        [
          "not-accountable",
          "non-accountable",
          "unaccountable",
          "incomplete",
          "not-compliant",
          "unsatisfied",
          "missing",
          "undefined-accountability",
        ].includes(normalizedStatus)
      ) {
        return ACCOUNTABILITY_STATUS.NOT_ACCOUNTABLE;
      }

      if (
        [
          "partially-accountable",
          "partial",
          "partially-compliant",
          "partially-defined",
          "limited",
        ].includes(normalizedStatus)
      ) {
        return ACCOUNTABILITY_STATUS.PARTIALLY_ACCOUNTABLE;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "undefined",
          "not-assessed",
          "not-evaluated",
          "undetermined",
        ].includes(normalizedStatus)
      ) {
        return ACCOUNTABILITY_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineAccountabilityStatus = ({
  sources,
  requirements,
  ownership,
  accountableOwners,
  responsibleOwners,
  responsibilities,
  roles,
  decisionRights,
  controls,
  omissions,
  conflicts,
  overlaps,
  inconsistencies,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredAccountable = extractDeclaredBoolean(
    sources,
    [
      "accountable",
      "isAccountable",
      "accountabilityEstablished",
      "meetsAccountabilityRequirements",
    ],
  );

  if (declaredAccountable === true) {
    return ACCOUNTABILITY_STATUS.ACCOUNTABLE;
  }

  if (declaredAccountable === false) {
    return ACCOUNTABILITY_STATUS.NOT_ACCOUNTABLE;
  }

  const issueCount =
    omissions.length +
    conflicts.length +
    overlaps.length +
    inconsistencies.length;

  const ownerCount =
    ownership.length +
    accountableOwners.length +
    responsibleOwners.length;

  const responsibilityDefinitionCount =
    responsibilities.length +
    roles.length +
    decisionRights.length +
    controls.length;

  if (
    issueCount > 0 &&
    ownerCount === 0 &&
    responsibilityDefinitionCount === 0
  ) {
    return ACCOUNTABILITY_STATUS.NOT_ACCOUNTABLE;
  }

  if (issueCount > 0) {
    return ACCOUNTABILITY_STATUS.PARTIALLY_ACCOUNTABLE;
  }

  if (
    requirements.length > 0 &&
    ownerCount > 0 &&
    responsibilityDefinitionCount > 0
  ) {
    return ACCOUNTABILITY_STATUS.ACCOUNTABLE;
  }

  if (
    ownerCount > 0 ||
    responsibilityDefinitionCount > 0
  ) {
    return ACCOUNTABILITY_STATUS.PARTIALLY_ACCOUNTABLE;
  }

  return ACCOUNTABILITY_STATUS.INDETERMINATE;
};

const normalizeIntelligenceEntry = (
  intelligenceDefinition,
  sourceName,
  sourceIndex,
) => {
  const normalizedDefinition = normalizeObject(
    intelligenceDefinition,
  );

  const identifier = normalizeIdentifier(
    normalizedDefinition.id ??
      normalizedDefinition.intelligenceId ??
      normalizedDefinition.definitionId ??
      normalizedDefinition.key ??
      normalizedDefinition.name,
    `${sourceName}-intelligence-${sourceIndex + 1}`,
  );

  return {
    identifier,
    sourceName,
    value: cloneValue(normalizedDefinition),
  };
};

const extractIntelligenceEntries = (source, sourceName) => {
  if (!isPlainObject(source)) {
    return [];
  }

  const candidates = [
    source.intelligenceDefinitions,
    source.intelligenceRegistry,
    source.definitions,
    source.intelligence,
  ];

  const collection = candidates.find(Array.isArray);

  if (collection) {
    return collection.map((definition, index) =>
      normalizeIntelligenceEntry(
        definition,
        sourceName,
        index,
      ),
    );
  }

  const objectDefinition = candidates.find(isPlainObject);

  if (objectDefinition) {
    return [
      normalizeIntelligenceEntry(
        objectDefinition,
        sourceName,
        0,
      ),
    ];
  }

  return [];
};

const buildIntelligenceRegistry = ({
  metadata,
  configuration,
  policy,
}) => {
  const entries = SOURCE_NAMES.flatMap((sourceName) =>
    extractIntelligenceEntries(
      {
        metadata,
        configuration,
        policy,
      }[sourceName],
      sourceName,
    ),
  );

  const registry = new Map();

  entries.forEach(({ identifier, sourceName, value }) => {
    const current = registry.get(identifier) ?? {
      identifier,
      metadata: EMPTY_OBJECT,
      configuration: EMPTY_OBJECT,
      policy: EMPTY_OBJECT,
    };

    registry.set(identifier, {
      ...current,
      [sourceName]: value,
    });
  });

  return [...registry.values()]
    .sort((left, right) =>
      left.identifier.localeCompare(right.identifier),
    )
    .map((entry) => ({
      identifier: entry.identifier,
      metadata: cloneValue(entry.metadata),
      configuration: cloneValue(entry.configuration),
      policy: cloneValue(entry.policy),
    }));
};

const evaluateIntelligenceAccountability = (
  intelligenceDefinition,
) => {
  const sources = [
    normalizeObject(intelligenceDefinition.metadata),
    normalizeObject(intelligenceDefinition.configuration),
    normalizeObject(intelligenceDefinition.policy),
  ];

  const principles = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.principles,
  );

  const requirements = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.requirements,
  );

  const criteria = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.criteria,
  );

  const scopes = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.scopes,
  );

  const classifications = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.classifications,
  );

  const ownership = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.ownership,
  );

  const accountableOwners = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.accountableOwners,
  );

  const responsibleOwners = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.responsibleOwners,
  );

  const authorities = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.authorities,
  );

  const responsibilities = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.responsibilities,
  );

  const roles = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.roles,
  );

  const subjects = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.subjects,
  );

  const stakeholders = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.stakeholders,
  );

  const functions = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.functions,
  );

  const bodies = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.bodies,
  );

  const responsibilityMatrices = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.responsibilityMatrices,
  );

  const segregationOfDuties = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.segregationOfDuties,
  );

  const assignments = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.assignments,
  );

  const decisionRights = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.decisionRights,
  );

  const approvalRights = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.approvalRights,
  );

  const reviewRights = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.reviewRights,
  );

  const escalationRights = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.escalationRights,
  );

  const supervisionObligations = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.supervisionObligations,
  );

  const attestationObligations = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.attestationObligations,
  );

  const reviewObligations = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.reviewObligations,
  );

  const maintenanceObligations = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.maintenanceObligations,
  );

  const lifecycleResponsibilities = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.lifecycleResponsibilities,
  );

  const dependencies = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.dependencies,
  );

  const assumptions = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.assumptions,
  );

  const constraints = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.constraints,
  );

  const conditions = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.conditions,
  );

  const controls = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.controls,
  );

  const measures = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.measures,
  );

  const safeguards = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.safeguards,
  );

  const exceptions = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.exceptions,
  );

  const exclusions = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.exclusions,
  );

  const derogations = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.derogations,
  );

  const exceptionAuthorities = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.exceptionAuthorities,
  );

  const escalationRules = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.escalationRules,
  );

  const attestationRules = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.attestationRules,
  );

  const reviewRules = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.reviewRules,
  );

  const maintenanceRules = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.maintenanceRules,
  );

  const omissions = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.omissions,
  );

  const conflicts = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.conflicts,
  );

  const overlaps = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.overlaps,
  );

  const inconsistencies = extractCollection(
    sources,
    ACCOUNTABILITY_COLLECTION_FIELDS.inconsistencies,
  );

  const status = determineAccountabilityStatus({
    sources,
    requirements,
    ownership,
    accountableOwners,
    responsibleOwners,
    responsibilities,
    roles,
    decisionRights,
    controls,
    omissions,
    conflicts,
    overlaps,
    inconsistencies,
  });

  return {
    intelligenceId: intelligenceDefinition.identifier,
    status,
    accountabilityPrinciples: principles,
    accountabilityRequirements: requirements,
    accountabilityCriteria: criteria,
    accountabilityScopes: scopes,
    accountabilityClassifications: classifications,
    accountabilityOwnership: ownership,
    accountableOwners,
    responsibleOwners,
    accountabilityAuthorities: authorities,
    accountabilityResponsibilities: responsibilities,
    accountabilityRoles: roles,
    accountabilitySubjects: subjects,
    accountabilityStakeholders: stakeholders,
    accountabilityFunctions: functions,
    accountabilityBodies: bodies,
    responsibilityMatrices,
    segregationOfDuties,
    accountabilityAssignments: assignments,
    decisionRights,
    approvalRights,
    reviewRights,
    escalationRights,
    supervisionObligations,
    attestationObligations,
    reviewObligations,
    maintenanceObligations,
    lifecycleResponsibilities,
    accountabilityDependencies: dependencies,
    accountabilityAssumptions: assumptions,
    accountabilityConstraints: constraints,
    accountabilityConditions: conditions,
    accountabilityControls: controls,
    accountabilityMeasures: measures,
    accountabilitySafeguards: safeguards,
    accountabilityExceptions: exceptions,
    accountabilityExclusions: exclusions,
    accountabilityDerogations: derogations,
    exceptionAuthorities,
    accountabilityEscalationRules: escalationRules,
    accountabilityAttestationRules: attestationRules,
    accountabilityReviewRules: reviewRules,
    accountabilityMaintenanceRules: maintenanceRules,
    accountabilityOmissions: omissions,
    accountabilityConflicts: conflicts,
    accountabilityOverlaps: overlaps,
    accountabilityInconsistencies: inconsistencies,
    declaredSources: {
      metadata: cloneValue(intelligenceDefinition.metadata),
      configuration: cloneValue(
        intelligenceDefinition.configuration,
      ),
      policy: cloneValue(intelligenceDefinition.policy),
    },
  };
};

const selectIntelligenceDefinitionsByStatus = (
  evaluations,
  status,
) =>
  evaluations
    .filter((evaluation) => evaluation.status === status)
    .map((evaluation) => evaluation.intelligenceId);

const aggregateEvaluationCollection = (
  evaluations,
  collectionField,
) =>
  evaluations.flatMap((evaluation) =>
    evaluation[collectionField].map((value) => ({
      intelligenceId: evaluation.intelligenceId,
      value: cloneValue(value),
    })),
  );

const createEnterpriseIntelligenceAccountabilityReport = ({
  metadata,
  configuration,
  policy,
}) => {
  const intelligenceDefinitions = buildIntelligenceRegistry({
    metadata,
    configuration,
    policy,
  });

  const evaluations = intelligenceDefinitions.map(
    evaluateIntelligenceAccountability,
  );

  const accountableIntelligenceDefinitions =
    selectIntelligenceDefinitionsByStatus(
      evaluations,
      ACCOUNTABILITY_STATUS.ACCOUNTABLE,
    );

  const notAccountableIntelligenceDefinitions =
    selectIntelligenceDefinitionsByStatus(
      evaluations,
      ACCOUNTABILITY_STATUS.NOT_ACCOUNTABLE,
    );

  const partiallyAccountableIntelligenceDefinitions =
    selectIntelligenceDefinitionsByStatus(
      evaluations,
      ACCOUNTABILITY_STATUS.PARTIALLY_ACCOUNTABLE,
    );

  const indeterminateAccountabilityIntelligenceDefinitions =
    selectIntelligenceDefinitionsByStatus(
      evaluations,
      ACCOUNTABILITY_STATUS.INDETERMINATE,
    );

  return deepFreeze({
    reportType:
      "enterprise-intelligence-accountability-report",
    domain: "intelligence",
    stage: "accountability",
    deterministic: true,
    immutable: true,
    declarativeOnly: true,
    evaluatedIntelligenceCount: evaluations.length,
    accountableIntelligenceCount:
      accountableIntelligenceDefinitions.length,
    notAccountableIntelligenceCount:
      notAccountableIntelligenceDefinitions.length,
    partiallyAccountableIntelligenceCount:
      partiallyAccountableIntelligenceDefinitions.length,
    indeterminateAccountabilityIntelligenceCount:
      indeterminateAccountabilityIntelligenceDefinitions.length,
    accountableIntelligenceDefinitions,
    notAccountableIntelligenceDefinitions,
    partiallyAccountableIntelligenceDefinitions,
    indeterminateAccountabilityIntelligenceDefinitions,
    accountabilityPrinciples: aggregateEvaluationCollection(
      evaluations,
      "accountabilityPrinciples",
    ),
    accountabilityRequirements: aggregateEvaluationCollection(
      evaluations,
      "accountabilityRequirements",
    ),
    accountabilityCriteria: aggregateEvaluationCollection(
      evaluations,
      "accountabilityCriteria",
    ),
    accountabilityScopes: aggregateEvaluationCollection(
      evaluations,
      "accountabilityScopes",
    ),
    accountabilityClassifications:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityClassifications",
      ),
    accountabilityOwnership: aggregateEvaluationCollection(
      evaluations,
      "accountabilityOwnership",
    ),
    accountableOwners: aggregateEvaluationCollection(
      evaluations,
      "accountableOwners",
    ),
    responsibleOwners: aggregateEvaluationCollection(
      evaluations,
      "responsibleOwners",
    ),
    accountabilityAuthorities: aggregateEvaluationCollection(
      evaluations,
      "accountabilityAuthorities",
    ),
    accountabilityResponsibilities:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityResponsibilities",
      ),
    accountabilityRoles: aggregateEvaluationCollection(
      evaluations,
      "accountabilityRoles",
    ),
    accountabilitySubjects: aggregateEvaluationCollection(
      evaluations,
      "accountabilitySubjects",
    ),
    accountabilityStakeholders:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityStakeholders",
      ),
    accountabilityFunctions: aggregateEvaluationCollection(
      evaluations,
      "accountabilityFunctions",
    ),
    accountabilityBodies: aggregateEvaluationCollection(
      evaluations,
      "accountabilityBodies",
    ),
    responsibilityMatrices: aggregateEvaluationCollection(
      evaluations,
      "responsibilityMatrices",
    ),
    segregationOfDuties: aggregateEvaluationCollection(
      evaluations,
      "segregationOfDuties",
    ),
    accountabilityAssignments: aggregateEvaluationCollection(
      evaluations,
      "accountabilityAssignments",
    ),
    decisionRights: aggregateEvaluationCollection(
      evaluations,
      "decisionRights",
    ),
    approvalRights: aggregateEvaluationCollection(
      evaluations,
      "approvalRights",
    ),
    reviewRights: aggregateEvaluationCollection(
      evaluations,
      "reviewRights",
    ),
    escalationRights: aggregateEvaluationCollection(
      evaluations,
      "escalationRights",
    ),
    supervisionObligations: aggregateEvaluationCollection(
      evaluations,
      "supervisionObligations",
    ),
    attestationObligations: aggregateEvaluationCollection(
      evaluations,
      "attestationObligations",
    ),
    reviewObligations: aggregateEvaluationCollection(
      evaluations,
      "reviewObligations",
    ),
    maintenanceObligations: aggregateEvaluationCollection(
      evaluations,
      "maintenanceObligations",
    ),
    lifecycleResponsibilities:
      aggregateEvaluationCollection(
        evaluations,
        "lifecycleResponsibilities",
      ),
    accountabilityDependencies:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityDependencies",
      ),
    accountabilityAssumptions: aggregateEvaluationCollection(
      evaluations,
      "accountabilityAssumptions",
    ),
    accountabilityConstraints: aggregateEvaluationCollection(
      evaluations,
      "accountabilityConstraints",
    ),
    accountabilityConditions: aggregateEvaluationCollection(
      evaluations,
      "accountabilityConditions",
    ),
    accountabilityControls: aggregateEvaluationCollection(
      evaluations,
      "accountabilityControls",
    ),
    accountabilityMeasures: aggregateEvaluationCollection(
      evaluations,
      "accountabilityMeasures",
    ),
    accountabilitySafeguards: aggregateEvaluationCollection(
      evaluations,
      "accountabilitySafeguards",
    ),
    accountabilityExceptions: aggregateEvaluationCollection(
      evaluations,
      "accountabilityExceptions",
    ),
    accountabilityExclusions: aggregateEvaluationCollection(
      evaluations,
      "accountabilityExclusions",
    ),
    accountabilityDerogations: aggregateEvaluationCollection(
      evaluations,
      "accountabilityDerogations",
    ),
    exceptionAuthorities: aggregateEvaluationCollection(
      evaluations,
      "exceptionAuthorities",
    ),
    accountabilityEscalationRules:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityEscalationRules",
      ),
    accountabilityAttestationRules:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityAttestationRules",
      ),
    accountabilityReviewRules: aggregateEvaluationCollection(
      evaluations,
      "accountabilityReviewRules",
    ),
    accountabilityMaintenanceRules:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityMaintenanceRules",
      ),
    accountabilityOmissions: aggregateEvaluationCollection(
      evaluations,
      "accountabilityOmissions",
    ),
    accountabilityConflicts: aggregateEvaluationCollection(
      evaluations,
      "accountabilityConflicts",
    ),
    accountabilityOverlaps: aggregateEvaluationCollection(
      evaluations,
      "accountabilityOverlaps",
    ),
    accountabilityInconsistencies:
      aggregateEvaluationCollection(
        evaluations,
        "accountabilityInconsistencies",
      ),
    evaluations,
  });
};

export class AIEnterprisePipelineIntelligenceAccountabilityStage {
  execute({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = {}) {
    return createEnterpriseIntelligenceAccountabilityReport({
      metadata: normalizeObject(metadata),
      configuration: normalizeObject(configuration),
      policy: normalizeObject(policy),
    });
  }
}