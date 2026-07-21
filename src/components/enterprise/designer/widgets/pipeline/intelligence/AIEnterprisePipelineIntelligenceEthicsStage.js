const ETHICS_STATUS = Object.freeze({
  CONFORMANT: "conformant",
  NON_CONFORMANT: "non-conformant",
  INDETERMINATE: "indeterminate",
});

const ETHICS_COLLECTION_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "ethicsRequirements",
    "ethicalRequirements",
    "requirements",
  ]),
  criteria: Object.freeze([
    "ethicsCriteria",
    "ethicalCriteria",
    "criteria",
  ]),
  principles: Object.freeze([
    "ethicsPrinciples",
    "ethicalPrinciples",
    "principles",
  ]),
  scopes: Object.freeze([
    "ethicsScopes",
    "ethicalScopes",
    "scopes",
    "scope",
  ]),
  classifications: Object.freeze([
    "ethicsClassifications",
    "ethicalClassifications",
    "classifications",
    "classification",
  ]),
  intendedPurposes: Object.freeze([
    "intendedPurposes",
    "declaredPurposes",
    "purposes",
    "purpose",
  ]),
  intendedUses: Object.freeze([
    "intendedUses",
    "permittedUses",
    "allowedUses",
  ]),
  prohibitedUses: Object.freeze([
    "prohibitedUses",
    "forbiddenUses",
    "restrictedUses",
  ]),
  ownership: Object.freeze([
    "ethicsOwnership",
    "ethicalOwnership",
    "ownership",
    "owners",
    "owner",
  ]),
  accountability: Object.freeze([
    "ethicsAccountability",
    "ethicalAccountability",
    "accountability",
    "accountabilities",
  ]),
  authorities: Object.freeze([
    "ethicsAuthorities",
    "ethicalAuthorities",
    "authorities",
    "authority",
  ]),
  responsibilities: Object.freeze([
    "ethicsResponsibilities",
    "ethicalResponsibilities",
    "responsibilities",
    "responsibility",
  ]),
  fairnessRules: Object.freeze([
    "fairnessRules",
    "equityRules",
    "fairness",
    "equity",
  ]),
  nonDiscriminationRules: Object.freeze([
    "nonDiscriminationRules",
    "nondiscriminationRules",
    "antiDiscriminationRules",
    "nonDiscrimination",
  ]),
  proportionalityRules: Object.freeze([
    "proportionalityRules",
    "proportionality",
  ]),
  oversightRules: Object.freeze([
    "oversightRules",
    "supervisionRules",
    "humanOversightRules",
    "oversight",
    "supervision",
  ]),
  impactCategories: Object.freeze([
    "ethicsImpactCategories",
    "ethicalImpactCategories",
    "impactCategories",
  ]),
  impactLevels: Object.freeze([
    "ethicsImpactLevels",
    "ethicalImpactLevels",
    "impactLevels",
  ]),
  impactDomains: Object.freeze([
    "ethicsImpactDomains",
    "ethicalImpactDomains",
    "impactDomains",
  ]),
  subjects: Object.freeze([
    "ethicsSubjects",
    "ethicalSubjects",
    "subjects",
    "affectedSubjects",
  ]),
  stakeholders: Object.freeze([
    "ethicsStakeholders",
    "ethicalStakeholders",
    "stakeholders",
  ]),
  interests: Object.freeze([
    "relevantInterests",
    "stakeholderInterests",
    "ethicalInterests",
    "interests",
  ]),
  controls: Object.freeze([
    "ethicsControls",
    "ethicalControls",
    "controls",
  ]),
  measures: Object.freeze([
    "ethicsMeasures",
    "ethicalMeasures",
    "measures",
  ]),
  safeguards: Object.freeze([
    "ethicsSafeguards",
    "ethicalSafeguards",
    "safeguards",
  ]),
  dependencies: Object.freeze([
    "ethicsDependencies",
    "ethicalDependencies",
    "dependencies",
  ]),
  assumptions: Object.freeze([
    "ethicsAssumptions",
    "ethicalAssumptions",
    "assumptions",
  ]),
  constraints: Object.freeze([
    "ethicsConstraints",
    "ethicalConstraints",
    "constraints",
  ]),
  conditions: Object.freeze([
    "ethicsConditions",
    "ethicalConditions",
    "conditions",
  ]),
  exceptions: Object.freeze([
    "authorizedEthicsExceptions",
    "authorizedEthicalExceptions",
    "ethicsExceptions",
    "ethicalExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),
  exclusions: Object.freeze([
    "ethicsExclusions",
    "ethicalExclusions",
    "exclusions",
  ]),
  derogations: Object.freeze([
    "ethicsDerogations",
    "ethicalDerogations",
    "derogations",
  ]),
  reviewRules: Object.freeze([
    "ethicsReviewRules",
    "ethicalReviewRules",
    "reviewRules",
    "reviews",
  ]),
  escalationRules: Object.freeze([
    "ethicsEscalationRules",
    "ethicalEscalationRules",
    "escalationRules",
    "escalations",
  ]),
  attestationRules: Object.freeze([
    "ethicsAttestationRules",
    "ethicalAttestationRules",
    "attestationRules",
    "attestations",
  ]),
  maintenanceRules: Object.freeze([
    "ethicsMaintenanceRules",
    "ethicalMaintenanceRules",
    "maintenanceRules",
    "maintenance",
  ]),
  omissions: Object.freeze([
    "ethicsOmissions",
    "ethicalOmissions",
    "omissions",
    "missingDeclarations",
  ]),
  conflicts: Object.freeze([
    "ethicsConflicts",
    "ethicalConflicts",
    "conflicts",
  ]),
  inconsistencies: Object.freeze([
    "ethicsInconsistencies",
    "ethicalInconsistencies",
    "inconsistencies",
  ]),
});

const EMPTY_OBJECT = Object.freeze({});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const deepFreeze = (value, visited = new WeakSet()) => {
  if (value === null || typeof value !== "object") {
    return value;
  }

  if (visited.has(value)) {
    return value;
  }

  visited.add(value);

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key], visited);
  });

  return Object.freeze(value);
};

const cloneDeterministicValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministicValue);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = cloneDeterministicValue(value[key]);
        return result;
      }, {});
  }

  return value;
};

const normalizeObject = (value) =>
  isPlainObject(value)
    ? cloneDeterministicValue(value)
    : {};

const normalizeCollection = (value) => {
  if (value === undefined || value === null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map(cloneDeterministicValue);
  }

  return [cloneDeterministicValue(value)];
};

const normalizeIdentifier = (value, fallback) => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (
    typeof value === "number" ||
    typeof value === "bigint" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return fallback;
};

const selectFirstDefinedValue = (source, candidateFields) => {
  for (const field of candidateFields) {
    if (source[field] !== undefined && source[field] !== null) {
      return source[field];
    }
  }

  return undefined;
};

const readEthicsSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const candidates = [
    source.ethics,
    source.ethical,
    source.intelligenceEthics,
    source.intelligence?.ethics,
    source.governance?.ethics,
  ];

  const selectedSection = candidates.find(isPlainObject);

  return selectedSection
    ? normalizeObject(selectedSection)
    : {};
};

const extractCollection = (sources, candidateFields) =>
  sources.flatMap((source) => {
    const normalizedSource = normalizeObject(source);
    const ethicsSection = readEthicsSection(normalizedSource);

    const directValue = selectFirstDefinedValue(
      normalizedSource,
      candidateFields,
    );

    const ethicsValue = selectFirstDefinedValue(
      ethicsSection,
      candidateFields,
    );

    return [
      ...normalizeCollection(directValue),
      ...normalizeCollection(ethicsValue),
    ];
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const normalizedSource = normalizeObject(source);
    const candidates = [
      readEthicsSection(normalizedSource),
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

const normalizeStatusValue = (value) =>
  typeof value === "string"
    ? value
        .trim()
        .toLowerCase()
        .replaceAll("_", "-")
        .replaceAll(" ", "-")
    : undefined;

const extractDeclaredStatus = (sources) => {
  const statusFields = [
    "ethicsStatus",
    "ethicalStatus",
    "status",
  ];

  for (const source of sources) {
    const normalizedSource = normalizeObject(source);
    const candidates = [
      readEthicsSection(normalizedSource),
      normalizedSource,
    ];

    for (const candidate of candidates) {
      const normalizedStatus = normalizeStatusValue(
        selectFirstDefinedValue(candidate, statusFields),
      );

      if (
        [
          "conformant",
          "compliant",
          "ethical",
          "approved",
          "acceptable",
          "sufficient",
        ].includes(normalizedStatus)
      ) {
        return ETHICS_STATUS.CONFORMANT;
      }

      if (
        [
          "non-conformant",
          "non-compliant",
          "unethical",
          "not-approved",
          "unacceptable",
          "insufficient",
        ].includes(normalizedStatus)
      ) {
        return ETHICS_STATUS.NON_CONFORMANT;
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
        return ETHICS_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const readDefinitionsCollection = (source) => {
  if (!isPlainObject(source)) {
    return [];
  }

  const candidateFields = [
    "intelligenceDefinitions",
    "definitions",
    "intelligence",
    "assets",
    "entries",
    "items",
  ];

  for (const field of candidateFields) {
    if (Array.isArray(source[field])) {
      return source[field];
    }
  }

  return [];
};

const normalizeIntelligenceEntry = (
  entry,
  sourceName,
  sourceIndex,
) => {
  const normalizedEntry = normalizeObject(entry);

  const identifier = normalizeIdentifier(
    selectFirstDefinedValue(normalizedEntry, [
      "identifier",
      "id",
      "key",
      "name",
      "code",
    ]),
    `${sourceName}-intelligence-${sourceIndex + 1}`,
  );

  return {
    identifier,
    metadata: sourceName === "metadata"
      ? normalizedEntry
      : {},
    configuration: sourceName === "configuration"
      ? normalizedEntry
      : {},
    policy: sourceName === "policy"
      ? normalizedEntry
      : {},
  };
};

const mergeIntelligenceEntries = (entries) => {
  const entriesByIdentifier = new Map();

  entries.forEach((entry) => {
    const existingEntry = entriesByIdentifier.get(
      entry.identifier,
    ) ?? {
      identifier: entry.identifier,
      metadata: {},
      configuration: {},
      policy: {},
    };

    entriesByIdentifier.set(entry.identifier, {
      identifier: entry.identifier,
      metadata: {
        ...existingEntry.metadata,
        ...entry.metadata,
      },
      configuration: {
        ...existingEntry.configuration,
        ...entry.configuration,
      },
      policy: {
        ...existingEntry.policy,
        ...entry.policy,
      },
    });
  });

  return [...entriesByIdentifier.values()].sort(
    (left, right) =>
      left.identifier.localeCompare(right.identifier),
  );
};

const buildIntelligenceRegistry = ({
  metadata,
  configuration,
  policy,
}) => {
  const normalizedSources = {
    metadata: normalizeObject(metadata),
    configuration: normalizeObject(configuration),
    policy: normalizeObject(policy),
  };

  const entries = Object.entries(normalizedSources).flatMap(
    ([sourceName, source]) =>
      readDefinitionsCollection(source).map(
        (entry, sourceIndex) =>
          normalizeIntelligenceEntry(
            entry,
            sourceName,
            sourceIndex,
          ),
      ),
  );

  if (entries.length > 0) {
    return mergeIntelligenceEntries(entries);
  }

  const hasRootDeclarations = Object.values(
    normalizedSources,
  ).some((source) => Object.keys(source).length > 0);

  if (!hasRootDeclarations) {
    return [];
  }

  return [
    {
      identifier: "enterprise-intelligence",
      metadata: normalizedSources.metadata,
      configuration: normalizedSources.configuration,
      policy: normalizedSources.policy,
    },
  ];
};

const determineEthicsStatus = ({
  sources,
  requirements,
  principles,
  intendedUses,
  prohibitedUses,
  ownership,
  accountability,
  controls,
  safeguards,
  omissions,
  conflicts,
  inconsistencies,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredConformance = extractDeclaredBoolean(
    sources,
    [
      "ethicallyConformant",
      "ethicsConformant",
      "ethicallyCompliant",
      "meetsEthicsRequirements",
    ],
  );

  if (declaredConformance === true) {
    return ETHICS_STATUS.CONFORMANT;
  }

  if (declaredConformance === false) {
    return ETHICS_STATUS.NON_CONFORMANT;
  }

  if (
    omissions.length > 0 ||
    conflicts.length > 0 ||
    inconsistencies.length > 0
  ) {
    return ETHICS_STATUS.NON_CONFORMANT;
  }

  const hasFoundationalDeclarations =
    requirements.length > 0 &&
    principles.length > 0 &&
    intendedUses.length > 0 &&
    ownership.length > 0 &&
    accountability.length > 0;

  const hasProtectiveDeclarations =
    prohibitedUses.length > 0 ||
    controls.length > 0 ||
    safeguards.length > 0;

  if (
    hasFoundationalDeclarations &&
    hasProtectiveDeclarations
  ) {
    return ETHICS_STATUS.CONFORMANT;
  }

  return ETHICS_STATUS.INDETERMINATE;
};

const evaluateIntelligenceEthics = (intelligence) => {
  const sources = [
    intelligence.metadata,
    intelligence.configuration,
    intelligence.policy,
  ];

  const requirements = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.requirements,
  );

  const criteria = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.criteria,
  );

  const principles = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.principles,
  );

  const scopes = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.scopes,
  );

  const classifications = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.classifications,
  );

  const intendedPurposes = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.intendedPurposes,
  );

  const intendedUses = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.intendedUses,
  );

  const prohibitedUses = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.prohibitedUses,
  );

  const ownership = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.ownership,
  );

  const accountability = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.accountability,
  );

  const authorities = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.authorities,
  );

  const responsibilities = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.responsibilities,
  );

  const fairnessRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.fairnessRules,
  );

  const nonDiscriminationRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.nonDiscriminationRules,
  );

  const proportionalityRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.proportionalityRules,
  );

  const oversightRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.oversightRules,
  );

  const impactCategories = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.impactCategories,
  );

  const impactLevels = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.impactLevels,
  );

  const impactDomains = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.impactDomains,
  );

  const subjects = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.subjects,
  );

  const stakeholders = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.stakeholders,
  );

  const interests = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.interests,
  );

  const controls = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.controls,
  );

  const measures = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.measures,
  );

  const safeguards = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.safeguards,
  );

  const dependencies = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.dependencies,
  );

  const assumptions = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.assumptions,
  );

  const constraints = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.constraints,
  );

  const conditions = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.conditions,
  );

  const exceptions = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.exceptions,
  );

  const exclusions = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.exclusions,
  );

  const derogations = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.derogations,
  );

  const reviewRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.reviewRules,
  );

  const escalationRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.escalationRules,
  );

  const attestationRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.attestationRules,
  );

  const maintenanceRules = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.maintenanceRules,
  );

  const omissions = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.omissions,
  );

  const conflicts = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.conflicts,
  );

  const inconsistencies = extractCollection(
    sources,
    ETHICS_COLLECTION_FIELDS.inconsistencies,
  );

  const status = determineEthicsStatus({
    sources,
    requirements,
    principles,
    intendedUses,
    prohibitedUses,
    ownership,
    accountability,
    controls,
    safeguards,
    omissions,
    conflicts,
    inconsistencies,
  });

  return {
    intelligenceId: intelligence.identifier,
    status,
    ethicsRequirements: requirements,
    ethicsCriteria: criteria,
    ethicsPrinciples: principles,
    ethicsScopes: scopes,
    ethicsClassifications: classifications,
    intendedPurposes,
    intendedUses,
    prohibitedUses,
    ethicsOwnership: ownership,
    ethicsAccountability: accountability,
    ethicsAuthorities: authorities,
    ethicsResponsibilities: responsibilities,
    fairnessRules,
    nonDiscriminationRules,
    proportionalityRules,
    oversightRules,
    ethicsImpactCategories: impactCategories,
    ethicsImpactLevels: impactLevels,
    ethicsImpactDomains: impactDomains,
    relevantSubjects: subjects,
    relevantStakeholders: stakeholders,
    relevantInterests: interests,
    ethicsControls: controls,
    ethicsMeasures: measures,
    ethicsSafeguards: safeguards,
    ethicsDependencies: dependencies,
    ethicsAssumptions: assumptions,
    ethicsConstraints: constraints,
    ethicsConditions: conditions,
    authorizedEthicsExceptions: exceptions,
    ethicsExclusions: exclusions,
    ethicsDerogations: derogations,
    ethicsReviewRules: reviewRules,
    ethicsEscalationRules: escalationRules,
    ethicsAttestationRules: attestationRules,
    ethicsMaintenanceRules: maintenanceRules,
    ethicsOmissions: omissions,
    ethicsConflicts: conflicts,
    ethicsInconsistencies: inconsistencies,
    declaredSources: {
      metadata: intelligence.metadata,
      configuration: intelligence.configuration,
      policy: intelligence.policy,
    },
  };
};

const selectIntelligenceByStatus = (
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
      value,
    })),
  );

const createEnterpriseIntelligenceEthicsReport = ({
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
    evaluateIntelligenceEthics,
  );

  const report = {
    reportType: "enterprise-intelligence-ethics-report",
    domain: "intelligence",
    stage: "ethics",
    evaluationMode: "declarative-only",
    deterministic: true,
    immutable: true,
    evaluatedIntelligenceCount: evaluations.length,
    summary: {
      conformantCount: selectIntelligenceByStatus(
        evaluations,
        ETHICS_STATUS.CONFORMANT,
      ).length,
      nonConformantCount: selectIntelligenceByStatus(
        evaluations,
        ETHICS_STATUS.NON_CONFORMANT,
      ).length,
      indeterminateCount: selectIntelligenceByStatus(
        evaluations,
        ETHICS_STATUS.INDETERMINATE,
      ).length,
    },
    intelligenceByStatus: {
      conformant: selectIntelligenceByStatus(
        evaluations,
        ETHICS_STATUS.CONFORMANT,
      ),
      nonConformant: selectIntelligenceByStatus(
        evaluations,
        ETHICS_STATUS.NON_CONFORMANT,
      ),
      indeterminate: selectIntelligenceByStatus(
        evaluations,
        ETHICS_STATUS.INDETERMINATE,
      ),
    },
    declaredEthicsFindings: {
      omissions: aggregateEvaluationCollection(
        evaluations,
        "ethicsOmissions",
      ),
      conflicts: aggregateEvaluationCollection(
        evaluations,
        "ethicsConflicts",
      ),
      inconsistencies: aggregateEvaluationCollection(
        evaluations,
        "ethicsInconsistencies",
      ),
      authorizedExceptions: aggregateEvaluationCollection(
        evaluations,
        "authorizedEthicsExceptions",
      ),
      exclusions: aggregateEvaluationCollection(
        evaluations,
        "ethicsExclusions",
      ),
      derogations: aggregateEvaluationCollection(
        evaluations,
        "ethicsDerogations",
      ),
    },
    evaluations,
    input: {
      metadata: normalizeObject(metadata),
      configuration: normalizeObject(configuration),
      policy: normalizeObject(policy),
    },
  };

  return deepFreeze(report);
};

export class AIEnterprisePipelineIntelligenceEthicsStage {
  constructor({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = {}) {
    this.metadata = normalizeObject(metadata);
    this.configuration = normalizeObject(configuration);
    this.policy = normalizeObject(policy);

    Object.freeze(this);
  }

  execute({
    metadata = this.metadata,
    configuration = this.configuration,
    policy = this.policy,
  } = {}) {
    return createEnterpriseIntelligenceEthicsReport({
      metadata,
      configuration,
      policy,
    });
  }
}