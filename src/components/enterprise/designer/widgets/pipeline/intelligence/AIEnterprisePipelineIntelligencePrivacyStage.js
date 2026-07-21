const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

const PRIVACY_STATUS = Object.freeze({
  CONFORMANT: "conformant",
  NON_CONFORMANT: "non-conformant",
  INDETERMINATE: "indeterminate",
});

const PRIVACY_SEVERITY = Object.freeze({
  ERROR: "error",
  WARNING: "warning",
});

const PRIVACY_SECTION_FIELDS = Object.freeze([
  "privacy",
  "privacyConfiguration",
  "privacyPolicy",
  "dataPrivacy",
  "informationPrivacy",
]);

const INTELLIGENCE_COLLECTION_FIELDS = Object.freeze([
  "intelligence",
  "intelligenceDefinitions",
  "definitions",
  "registeredIntelligence",
  "registeredDefinitions",
  "entries",
  "items",
]);

const PRIVACY_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "requirements",
    "privacyRequirements",
  ]),
  criteria: Object.freeze([
    "criteria",
    "privacyCriteria",
  ]),
  scopes: Object.freeze([
    "scopes",
    "scope",
    "privacyScopes",
    "privacyScope",
  ]),
  classifications: Object.freeze([
    "classifications",
    "classification",
    "privacyClassifications",
    "privacyClassification",
  ]),
  informationCategories: Object.freeze([
    "informationCategories",
    "dataCategories",
    "categories",
    "privacyCategories",
  ]),
  purposes: Object.freeze([
    "purposes",
    "purpose",
    "processingPurposes",
    "declaredPurposes",
  ]),
  legalBases: Object.freeze([
    "legalBases",
    "legalBasis",
    "bases",
    "declaredBases",
    "processingBases",
  ]),
  owners: Object.freeze([
    "owners",
    "owner",
    "privacyOwners",
    "privacyOwner",
  ]),
  accountabilities: Object.freeze([
    "accountabilities",
    "accountability",
    "privacyAccountabilities",
  ]),
  authorities: Object.freeze([
    "authorities",
    "authority",
    "privacyAuthorities",
  ]),
  responsibilities: Object.freeze([
    "responsibilities",
    "responsibility",
    "privacyResponsibilities",
  ]),
  minimizationRules: Object.freeze([
    "minimizationRules",
    "dataMinimizationRules",
    "minimization",
  ]),
  purposeLimitationRules: Object.freeze([
    "purposeLimitationRules",
    "purposeLimitations",
    "purposeLimitation",
  ]),
  proportionalityRules: Object.freeze([
    "proportionalityRules",
    "proportionality",
  ]),
  privacyLevels: Object.freeze([
    "privacyLevels",
    "levels",
    "privacyLevel",
    "level",
  ]),
  privacyDomains: Object.freeze([
    "privacyDomains",
    "domains",
    "privacyDomain",
    "domain",
  ]),
  accessRules: Object.freeze([
    "accessRules",
    "privacyAccessRules",
    "access",
  ]),
  usageRules: Object.freeze([
    "usageRules",
    "useRules",
    "privacyUsageRules",
    "usage",
  ]),
  retentionRules: Object.freeze([
    "retentionRules",
    "privacyRetentionRules",
    "retention",
  ]),
  sharingRules: Object.freeze([
    "sharingRules",
    "privacySharingRules",
    "sharing",
  ]),
  deletionRules: Object.freeze([
    "deletionRules",
    "erasureRules",
    "privacyDeletionRules",
    "deletion",
  ]),
  controls: Object.freeze([
    "controls",
    "privacyControls",
  ]),
  measures: Object.freeze([
    "measures",
    "privacyMeasures",
  ]),
  safeguards: Object.freeze([
    "safeguards",
    "privacySafeguards",
  ]),
  dependencies: Object.freeze([
    "dependencies",
    "privacyDependencies",
  ]),
  assumptions: Object.freeze([
    "assumptions",
    "privacyAssumptions",
  ]),
  constraints: Object.freeze([
    "constraints",
    "privacyConstraints",
  ]),
  conditions: Object.freeze([
    "conditions",
    "privacyConditions",
  ]),
  exceptions: Object.freeze([
    "exceptions",
    "privacyExceptions",
  ]),
  exclusions: Object.freeze([
    "exclusions",
    "privacyExclusions",
  ]),
  derogations: Object.freeze([
    "derogations",
    "privacyDerogations",
    "waivers",
  ]),
  reviewRules: Object.freeze([
    "reviewRules",
    "privacyReviewRules",
    "reviews",
  ]),
  escalationRules: Object.freeze([
    "escalationRules",
    "privacyEscalationRules",
    "escalations",
  ]),
  attestationRules: Object.freeze([
    "attestationRules",
    "privacyAttestationRules",
    "attestations",
  ]),
  maintenanceRules: Object.freeze([
    "maintenanceRules",
    "privacyMaintenanceRules",
    "maintenance",
  ]),
});

const normalizeObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? value
    : EMPTY_OBJECT;

const normalizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeCollection = (value) => {
  if (Array.isArray(value)) {
    return value.filter(
      (entry) =>
        entry !== undefined &&
        entry !== null &&
        (!(typeof entry === "string") || entry.trim().length > 0),
    );
  }

  if (value === undefined || value === null || value === "") {
    return EMPTY_ARRAY;
  }

  return [value];
};

const deepFreeze = (value, visited = new WeakSet()) => {
  if (
    value === null ||
    typeof value !== "object" ||
    visited.has(value)
  ) {
    return value;
  }

  visited.add(value);

  Object.values(value).forEach((entry) => {
    deepFreeze(entry, visited);
  });

  return Object.freeze(value);
};

const stableSerialize = (value) => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(",")}]`;
  }

  return `{${Object.keys(value)
    .sort()
    .map(
      (key) =>
        `${JSON.stringify(key)}:${stableSerialize(value[key])}`,
    )
    .join(",")}}`;
};

const deduplicateCollection = (collection) => {
  const valuesBySignature = new Map();

  collection.forEach((value) => {
    const signature = stableSerialize(value);

    if (!valuesBySignature.has(signature)) {
      valuesBySignature.set(signature, value);
    }
  });

  return [...valuesBySignature.values()];
};

const selectFirstDefinedValue = (source, candidateFields) => {
  const normalizedSource = normalizeObject(source);

  for (const field of candidateFields) {
    if (
      Object.prototype.hasOwnProperty.call(normalizedSource, field) &&
      normalizedSource[field] !== undefined &&
      normalizedSource[field] !== null
    ) {
      return normalizedSource[field];
    }
  }

  return undefined;
};

const readPrivacySection = (source) => {
  const normalizedSource = normalizeObject(source);
  const section = selectFirstDefinedValue(
    normalizedSource,
    PRIVACY_SECTION_FIELDS,
  );

  return normalizeObject(section);
};

const extractCollection = (sources, candidateFields) => {
  const extractedValues = sources.flatMap((source) => {
    const normalizedSource = normalizeObject(source);
    const privacySection = readPrivacySection(normalizedSource);

    return [
      ...normalizeCollection(
        selectFirstDefinedValue(
          normalizedSource,
          candidateFields,
        ),
      ),
      ...normalizeCollection(
        selectFirstDefinedValue(
          privacySection,
          candidateFields,
        ),
      ),
    ];
  });

  return deduplicateCollection(extractedValues);
};

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const normalizedSource = normalizeObject(source);
    const candidates = [
      readPrivacySection(normalizedSource),
      normalizedSource,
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
  const candidateFields = [
    "privacyStatus",
    "status",
    "conformanceStatus",
    "complianceStatus",
  ];

  for (const source of sources) {
    const normalizedSource = normalizeObject(source);
    const candidates = [
      readPrivacySection(normalizedSource),
      normalizedSource,
    ];

    for (const candidate of candidates) {
      const declaredStatus = selectFirstDefinedValue(
        candidate,
        candidateFields,
      );

      if (typeof declaredStatus !== "string") {
        continue;
      }

      const normalizedStatus = declaredStatus
        .trim()
        .toLowerCase()
        .replaceAll("_", "-")
        .replaceAll(" ", "-");

      if (
        [
          "conformant",
          "compliant",
          "satisfied",
          "adequate",
          "approved",
          "protected",
        ].includes(normalizedStatus)
      ) {
        return PRIVACY_STATUS.CONFORMANT;
      }

      if (
        [
          "non-conformant",
          "non-compliant",
          "not-compliant",
          "unsatisfied",
          "inadequate",
          "rejected",
          "unprotected",
        ].includes(normalizedStatus)
      ) {
        return PRIVACY_STATUS.NON_CONFORMANT;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "undefined",
          "not-assessed",
          "not-evaluated",
        ].includes(normalizedStatus)
      ) {
        return PRIVACY_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const resolveIdentifier = (
  definition,
  sourceName,
  sourceIndex,
) => {
  const candidate = selectFirstDefinedValue(definition, [
    "id",
    "identifier",
    "intelligenceId",
    "definitionId",
    "key",
    "name",
  ]);

  const normalizedCandidate = normalizeString(candidate);

  return normalizedCandidate.length > 0
    ? normalizedCandidate
    : `${sourceName}-intelligence-${sourceIndex + 1}`;
};

const normalizeDefinition = (
  definition,
  sourceName,
  sourceIndex,
) => {
  const normalizedDefinition = normalizeObject(definition);

  return {
    identifier: resolveIdentifier(
      normalizedDefinition,
      sourceName,
      sourceIndex,
    ),
    metadata:
      sourceName === "metadata"
        ? normalizedDefinition
        : normalizeObject(normalizedDefinition.metadata),
    configuration:
      sourceName === "configuration"
        ? normalizedDefinition
        : normalizeObject(normalizedDefinition.configuration),
    policy:
      sourceName === "policy"
        ? normalizedDefinition
        : normalizeObject(normalizedDefinition.policy),
  };
};

const extractDefinitions = (source, sourceName) => {
  if (Array.isArray(source)) {
    return source.map((definition, index) =>
      normalizeDefinition(definition, sourceName, index),
    );
  }

  const normalizedSource = normalizeObject(source);

  for (const field of INTELLIGENCE_COLLECTION_FIELDS) {
    if (Array.isArray(normalizedSource[field])) {
      return normalizedSource[field].map((definition, index) =>
        normalizeDefinition(definition, sourceName, index),
      );
    }
  }

  if (Object.keys(normalizedSource).length === 0) {
    return EMPTY_ARRAY;
  }

  return [normalizeDefinition(normalizedSource, sourceName, 0)];
};

const mergeDefinition = (current, incoming) => ({
  identifier: current.identifier,
  metadata:
    Object.keys(incoming.metadata).length > 0
      ? incoming.metadata
      : current.metadata,
  configuration:
    Object.keys(incoming.configuration).length > 0
      ? incoming.configuration
      : current.configuration,
  policy:
    Object.keys(incoming.policy).length > 0
      ? incoming.policy
      : current.policy,
});

const buildIntelligenceRegistry = ({
  metadata,
  configuration,
  policy,
}) => {
  const definitions = [
    ...extractDefinitions(metadata, "metadata"),
    ...extractDefinitions(configuration, "configuration"),
    ...extractDefinitions(policy, "policy"),
  ];

  const registry = new Map();

  definitions.forEach((definition) => {
    const current = registry.get(definition.identifier);

    registry.set(
      definition.identifier,
      current
        ? mergeDefinition(current, definition)
        : definition,
    );
  });

  return [...registry.values()].sort((left, right) =>
    left.identifier.localeCompare(right.identifier),
  );
};

const createFinding = ({
  code,
  severity,
  field,
  message,
}) => ({
  code,
  severity,
  field,
  message,
});

const hasDeclaredValue = (collection) =>
  Array.isArray(collection) && collection.length > 0;

const evaluateRequiredDeclarations = ({
  privacyRequirements,
  privacyCriteria,
  privacyScopes,
  privacyClassifications,
  informationCategories,
  purposes,
  owners,
  accountabilities,
  authorities,
  responsibilities,
}) => {
  const findings = [];

  const requiredDeclarations = [
    {
      value: privacyRequirements,
      code: "PRIVACY_REQUIREMENTS_NOT_DECLARED",
      field: "privacyRequirements",
      message: "No privacy requirements are declared.",
    },
    {
      value: privacyCriteria,
      code: "PRIVACY_CRITERIA_NOT_DECLARED",
      field: "privacyCriteria",
      message: "No privacy evaluation criteria are declared.",
    },
    {
      value: privacyScopes,
      code: "PRIVACY_SCOPE_NOT_DECLARED",
      field: "privacyScopes",
      message: "No privacy scope is declared.",
    },
    {
      value: privacyClassifications,
      code: "PRIVACY_CLASSIFICATION_NOT_DECLARED",
      field: "privacyClassifications",
      message: "No privacy classification is declared.",
    },
    {
      value: informationCategories,
      code: "INFORMATION_CATEGORIES_NOT_DECLARED",
      field: "informationCategories",
      message: "No information categories are declared.",
    },
    {
      value: purposes,
      code: "PRIVACY_PURPOSES_NOT_DECLARED",
      field: "purposes",
      message: "No privacy purposes are declared.",
    },
  ];

  requiredDeclarations.forEach((declaration) => {
    if (!hasDeclaredValue(declaration.value)) {
      findings.push(
        createFinding({
          ...declaration,
          severity: PRIVACY_SEVERITY.ERROR,
        }),
      );
    }
  });

  if (
    !hasDeclaredValue(owners) &&
    !hasDeclaredValue(accountabilities) &&
    !hasDeclaredValue(authorities) &&
    !hasDeclaredValue(responsibilities)
  ) {
    findings.push(
      createFinding({
        code: "PRIVACY_ACCOUNTABILITY_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.ERROR,
        field: "privacyAccountability",
        message:
          "No privacy ownership, accountability, authority or responsibility is declared.",
      }),
    );
  }

  return findings;
};

const evaluatePurposeAndBasisConsistency = ({
  informationCategories,
  purposes,
  legalBases,
}) => {
  const findings = [];

  if (
    hasDeclaredValue(informationCategories) &&
    !hasDeclaredValue(purposes)
  ) {
    findings.push(
      createFinding({
        code: "INFORMATION_WITHOUT_DECLARED_PURPOSE",
        severity: PRIVACY_SEVERITY.ERROR,
        field: "purposes",
        message:
          "Information categories are declared without corresponding declared purposes.",
      }),
    );
  }

  if (
    hasDeclaredValue(legalBases) &&
    !hasDeclaredValue(purposes)
  ) {
    findings.push(
      createFinding({
        code: "LEGAL_BASIS_WITHOUT_DECLARED_PURPOSE",
        severity: PRIVACY_SEVERITY.ERROR,
        field: "legalBases",
        message:
          "Privacy bases are declared without corresponding declared purposes.",
      }),
    );
  }

  if (
    hasDeclaredValue(purposes) &&
    !hasDeclaredValue(informationCategories)
  ) {
    findings.push(
      createFinding({
        code: "PURPOSE_WITHOUT_INFORMATION_CATEGORY",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "informationCategories",
        message:
          "Privacy purposes are declared without corresponding information categories.",
      }),
    );
  }

  return findings;
};

const evaluatePrivacyPrinciples = ({
  minimizationRules,
  purposeLimitationRules,
  proportionalityRules,
}) => {
  const findings = [];

  if (!hasDeclaredValue(minimizationRules)) {
    findings.push(
      createFinding({
        code: "MINIMIZATION_RULES_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "minimizationRules",
        message: "No declarative minimization rules are present.",
      }),
    );
  }

  if (!hasDeclaredValue(purposeLimitationRules)) {
    findings.push(
      createFinding({
        code: "PURPOSE_LIMITATION_RULES_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "purposeLimitationRules",
        message:
          "No declarative purpose-limitation rules are present.",
      }),
    );
  }

  if (!hasDeclaredValue(proportionalityRules)) {
    findings.push(
      createFinding({
        code: "PROPORTIONALITY_RULES_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "proportionalityRules",
        message:
          "No declarative proportionality rules are present.",
      }),
    );
  }

  return findings;
};

const evaluateLifecycleRules = ({
  accessRules,
  usageRules,
  retentionRules,
  sharingRules,
  deletionRules,
}) => {
  const findings = [];

  const lifecycleDeclarations = [
    {
      value: accessRules,
      code: "PRIVACY_ACCESS_RULES_NOT_DECLARED",
      field: "accessRules",
      message: "No declarative privacy access rules are present.",
    },
    {
      value: usageRules,
      code: "PRIVACY_USAGE_RULES_NOT_DECLARED",
      field: "usageRules",
      message: "No declarative privacy usage rules are present.",
    },
    {
      value: retentionRules,
      code: "PRIVACY_RETENTION_RULES_NOT_DECLARED",
      field: "retentionRules",
      message:
        "No declarative privacy retention rules are present.",
    },
    {
      value: sharingRules,
      code: "PRIVACY_SHARING_RULES_NOT_DECLARED",
      field: "sharingRules",
      message:
        "No declarative privacy sharing rules are present.",
    },
    {
      value: deletionRules,
      code: "PRIVACY_DELETION_RULES_NOT_DECLARED",
      field: "deletionRules",
      message:
        "No declarative privacy deletion rules are present.",
    },
  ];

  lifecycleDeclarations.forEach((declaration) => {
    if (!hasDeclaredValue(declaration.value)) {
      findings.push(
        createFinding({
          ...declaration,
          severity: PRIVACY_SEVERITY.WARNING,
        }),
      );
    }
  });

  return findings;
};

const evaluateSafeguards = ({
  controls,
  measures,
  safeguards,
}) => {
  if (
    hasDeclaredValue(controls) ||
    hasDeclaredValue(measures) ||
    hasDeclaredValue(safeguards)
  ) {
    return EMPTY_ARRAY;
  }

  return [
    createFinding({
      code: "PRIVACY_SAFEGUARDS_NOT_DECLARED",
      severity: PRIVACY_SEVERITY.ERROR,
      field: "privacySafeguards",
      message:
        "No privacy controls, measures or safeguards are declared.",
    }),
  ];
};

const readAuthorityReference = (entry) => {
  const normalizedEntry = normalizeObject(entry);

  return selectFirstDefinedValue(normalizedEntry, [
    "authority",
    "authorizedBy",
    "approvedBy",
    "owner",
    "accountableParty",
  ]);
};

const evaluateAuthorizedDeviations = ({
  exceptions,
  exclusions,
  derogations,
}) => {
  const findings = [];

  [
    ...exceptions.map((entry) => ({
      type: "exception",
      entry,
    })),
    ...exclusions.map((entry) => ({
      type: "exclusion",
      entry,
    })),
    ...derogations.map((entry) => ({
      type: "derogation",
      entry,
    })),
  ].forEach(({ type, entry }) => {
    if (
      typeof entry !== "object" ||
      entry === null ||
      Array.isArray(entry)
    ) {
      findings.push(
        createFinding({
          code: `PRIVACY_${type.toUpperCase()}_AUTHORITY_NOT_VERIFIABLE`,
          severity: PRIVACY_SEVERITY.WARNING,
          field: `${type}s`,
          message:
            `The declared privacy ${type} does not expose a verifiable declarative authority.`,
        }),
      );

      return;
    }

    const authority = readAuthorityReference(entry);

    if (
      authority === undefined ||
      authority === null ||
      normalizeString(authority).length === 0
    ) {
      findings.push(
        createFinding({
          code: `PRIVACY_${type.toUpperCase()}_AUTHORITY_NOT_DECLARED`,
          severity: PRIVACY_SEVERITY.ERROR,
          field: `${type}s`,
          message:
            `A declared privacy ${type} has no corresponding declared authority.`,
        }),
      );
    }
  });

  return findings;
};

const evaluateMaintenanceRules = ({
  reviewRules,
  escalationRules,
  attestationRules,
  maintenanceRules,
}) => {
  const findings = [];

  if (!hasDeclaredValue(reviewRules)) {
    findings.push(
      createFinding({
        code: "PRIVACY_REVIEW_RULES_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "reviewRules",
        message:
          "No declarative privacy review rules are present.",
      }),
    );
  }

  if (!hasDeclaredValue(escalationRules)) {
    findings.push(
      createFinding({
        code: "PRIVACY_ESCALATION_RULES_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "escalationRules",
        message:
          "No declarative privacy escalation rules are present.",
      }),
    );
  }

  if (!hasDeclaredValue(attestationRules)) {
    findings.push(
      createFinding({
        code: "PRIVACY_ATTESTATION_RULES_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "attestationRules",
        message:
          "No declarative privacy attestation rules are present.",
      }),
    );
  }

  if (!hasDeclaredValue(maintenanceRules)) {
    findings.push(
      createFinding({
        code: "PRIVACY_MAINTENANCE_RULES_NOT_DECLARED",
        severity: PRIVACY_SEVERITY.WARNING,
        field: "maintenanceRules",
        message:
          "No declarative privacy maintenance rules are present.",
      }),
    );
  }

  return findings;
};

const determinePrivacyStatus = ({
  sources,
  findings,
  privacyRequirements,
  privacyCriteria,
  privacyScopes,
  privacyClassifications,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);
  const declaredConformance = extractDeclaredBoolean(sources, [
    "privacyConformant",
    "privacyCompliant",
    "meetsPrivacyRequirements",
    "privacyRequirementsSatisfied",
  ]);

  const hasErrors = findings.some(
    (finding) => finding.severity === PRIVACY_SEVERITY.ERROR,
  );

  if (
    declaredStatus === PRIVACY_STATUS.CONFORMANT &&
    hasErrors
  ) {
    return PRIVACY_STATUS.NON_CONFORMANT;
  }

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  if (declaredConformance === true) {
    return hasErrors
      ? PRIVACY_STATUS.NON_CONFORMANT
      : PRIVACY_STATUS.CONFORMANT;
  }

  if (declaredConformance === false || hasErrors) {
    return PRIVACY_STATUS.NON_CONFORMANT;
  }

  const hasMinimumDeclarationSet =
    hasDeclaredValue(privacyRequirements) &&
    hasDeclaredValue(privacyCriteria) &&
    hasDeclaredValue(privacyScopes) &&
    hasDeclaredValue(privacyClassifications);

  return hasMinimumDeclarationSet
    ? PRIVACY_STATUS.CONFORMANT
    : PRIVACY_STATUS.INDETERMINATE;
};

const evaluateIntelligencePrivacy = (definition) => {
  const sources = [
    definition.metadata,
    definition.configuration,
    definition.policy,
  ];

  const declarations = Object.fromEntries(
    Object.entries(PRIVACY_COLLECTION_FIELDS).map(
      ([field, candidateFields]) => [
        field,
        extractCollection(sources, candidateFields),
      ],
    ),
  );

  const findings = [
    ...evaluateRequiredDeclarations({
      privacyRequirements: declarations.requirements,
      privacyCriteria: declarations.criteria,
      privacyScopes: declarations.scopes,
      privacyClassifications: declarations.classifications,
      informationCategories: declarations.informationCategories,
      purposes: declarations.purposes,
      owners: declarations.owners,
      accountabilities: declarations.accountabilities,
      authorities: declarations.authorities,
      responsibilities: declarations.responsibilities,
    }),
    ...evaluatePurposeAndBasisConsistency({
      informationCategories: declarations.informationCategories,
      purposes: declarations.purposes,
      legalBases: declarations.legalBases,
    }),
    ...evaluatePrivacyPrinciples({
      minimizationRules: declarations.minimizationRules,
      purposeLimitationRules:
        declarations.purposeLimitationRules,
      proportionalityRules: declarations.proportionalityRules,
    }),
    ...evaluateLifecycleRules({
      accessRules: declarations.accessRules,
      usageRules: declarations.usageRules,
      retentionRules: declarations.retentionRules,
      sharingRules: declarations.sharingRules,
      deletionRules: declarations.deletionRules,
    }),
    ...evaluateSafeguards({
      controls: declarations.controls,
      measures: declarations.measures,
      safeguards: declarations.safeguards,
    }),
    ...evaluateAuthorizedDeviations({
      exceptions: declarations.exceptions,
      exclusions: declarations.exclusions,
      derogations: declarations.derogations,
    }),
    ...evaluateMaintenanceRules({
      reviewRules: declarations.reviewRules,
      escalationRules: declarations.escalationRules,
      attestationRules: declarations.attestationRules,
      maintenanceRules: declarations.maintenanceRules,
    }),
  ];

  const status = determinePrivacyStatus({
    sources,
    findings,
    privacyRequirements: declarations.requirements,
    privacyCriteria: declarations.criteria,
    privacyScopes: declarations.scopes,
    privacyClassifications: declarations.classifications,
  });

  return {
    intelligenceId: definition.identifier,
    status,
    privacyRequirements: declarations.requirements,
    privacyCriteria: declarations.criteria,
    privacyScopes: declarations.scopes,
    privacyClassifications: declarations.classifications,
    informationCategories: declarations.informationCategories,
    purposes: declarations.purposes,
    legalBases: declarations.legalBases,
    privacyOwnership: declarations.owners,
    privacyAccountabilities: declarations.accountabilities,
    privacyAuthorities: declarations.authorities,
    privacyResponsibilities: declarations.responsibilities,
    minimizationRules: declarations.minimizationRules,
    purposeLimitationRules:
      declarations.purposeLimitationRules,
    proportionalityRules: declarations.proportionalityRules,
    privacyLevels: declarations.privacyLevels,
    privacyDomains: declarations.privacyDomains,
    accessRules: declarations.accessRules,
    usageRules: declarations.usageRules,
    retentionRules: declarations.retentionRules,
    sharingRules: declarations.sharingRules,
    deletionRules: declarations.deletionRules,
    privacyControls: declarations.controls,
    privacyMeasures: declarations.measures,
    privacySafeguards: declarations.safeguards,
    privacyDependencies: declarations.dependencies,
    privacyAssumptions: declarations.assumptions,
    privacyConstraints: declarations.constraints,
    privacyConditions: declarations.conditions,
    privacyExceptions: declarations.exceptions,
    privacyExclusions: declarations.exclusions,
    privacyDerogations: declarations.derogations,
    reviewRules: declarations.reviewRules,
    escalationRules: declarations.escalationRules,
    attestationRules: declarations.attestationRules,
    maintenanceRules: declarations.maintenanceRules,
    findings,
    declaredSources: {
      metadata: definition.metadata,
      configuration: definition.configuration,
      policy: definition.policy,
    },
  };
};

const selectIntelligenceByStatus = (evaluations, status) =>
  evaluations
    .filter((evaluation) => evaluation.status === status)
    .map((evaluation) => evaluation.intelligenceId);

const aggregateFindings = (evaluations) =>
  evaluations.flatMap((evaluation) =>
    evaluation.findings.map((finding) => ({
      intelligenceId: evaluation.intelligenceId,
      ...finding,
    })),
  );

const countFindingsBySeverity = (findings, severity) =>
  findings.filter((finding) => finding.severity === severity)
    .length;

const createEnterpriseIntelligencePrivacyReport = ({
  metadata,
  configuration,
  policy,
}) => {
  const registry = buildIntelligenceRegistry({
    metadata,
    configuration,
    policy,
  });

  const evaluations = registry.map(evaluateIntelligencePrivacy);
  const findings = aggregateFindings(evaluations);

  const report = {
    reportType: "enterprise-intelligence-privacy-report",
    domain: "intelligence",
    stage: "privacy",
    deterministic: true,
    declarativeOnly: true,
    evaluatedIntelligenceCount: evaluations.length,
    summary: {
      conformantCount: selectIntelligenceByStatus(
        evaluations,
        PRIVACY_STATUS.CONFORMANT,
      ).length,
      nonConformantCount: selectIntelligenceByStatus(
        evaluations,
        PRIVACY_STATUS.NON_CONFORMANT,
      ).length,
      indeterminateCount: selectIntelligenceByStatus(
        evaluations,
        PRIVACY_STATUS.INDETERMINATE,
      ).length,
      errorCount: countFindingsBySeverity(
        findings,
        PRIVACY_SEVERITY.ERROR,
      ),
      warningCount: countFindingsBySeverity(
        findings,
        PRIVACY_SEVERITY.WARNING,
      ),
    },
    intelligenceByStatus: {
      conformant: selectIntelligenceByStatus(
        evaluations,
        PRIVACY_STATUS.CONFORMANT,
      ),
      nonConformant: selectIntelligenceByStatus(
        evaluations,
        PRIVACY_STATUS.NON_CONFORMANT,
      ),
      indeterminate: selectIntelligenceByStatus(
        evaluations,
        PRIVACY_STATUS.INDETERMINATE,
      ),
    },
    evaluations,
    findings,
  };

  return deepFreeze(report);
};

export class AIEnterprisePipelineIntelligencePrivacyStage {
  constructor() {
    Object.freeze(this);
  }

  execute({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = EMPTY_OBJECT) {
    return createEnterpriseIntelligencePrivacyReport({
      metadata,
      configuration,
      policy,
    });
  }

  evaluate(input = EMPTY_OBJECT) {
    return this.execute(input);
  }

  static execute({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = EMPTY_OBJECT) {
    return createEnterpriseIntelligencePrivacyReport({
      metadata,
      configuration,
      policy,
    });
  }

  static evaluate(input = EMPTY_OBJECT) {
    return AIEnterprisePipelineIntelligencePrivacyStage.execute(
      input,
    );
  }
}