const STAGE_ID =
  "enterprise.pipeline.intelligence.explainability";

const STAGE_NAME =
  "AIEnterprisePipelineIntelligenceExplainabilityStage";

const STAGE_VERSION = "1.0.0";

const REPORT_TYPE =
  "Enterprise Intelligence Explainability Report";

const EXPLAINABILITY_STATUS = Object.freeze({
  DECLARED: "declared",
  INCOMPLETE: "incomplete",
  CONFLICTING: "conflicting",
  INDETERMINATE: "indeterminate",
});

const FINDING_SEVERITY = Object.freeze({
  ERROR: "error",
  WARNING: "warning",
  INFORMATION: "information",
});

const SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const DEFINITION_COLLECTION_FIELDS = Object.freeze([
  "intelligenceDefinitions",
  "intelligenceRegistry",
  "definitions",
  "intelligence",
]);

const DEFINITION_IDENTIFIER_FIELDS = Object.freeze([
  "id",
  "identifier",
  "intelligenceId",
  "definitionId",
  "key",
  "name",
]);

const EXPLAINABILITY_SECTION_FIELDS = Object.freeze([
  "explainability",
  "intelligenceExplainability",
  "explanation",
  "explanations",
]);

const EXPLAINABILITY_FIELDS = Object.freeze({
  requirements: Object.freeze([
    "requirements",
    "explainabilityRequirements",
    "explanationRequirements",
  ]),

  criteria: Object.freeze([
    "criteria",
    "explainabilityCriteria",
    "explanationCriteria",
  ]),

  principles: Object.freeze([
    "principles",
    "explainabilityPrinciples",
    "explanationPrinciples",
  ]),

  scopes: Object.freeze([
    "scopes",
    "scope",
    "explainabilityScopes",
    "explainabilityScope",
  ]),

  classifications: Object.freeze([
    "classifications",
    "classification",
    "explainabilityClassifications",
    "explainabilityClassification",
  ]),

  purposes: Object.freeze([
    "purposes",
    "purpose",
    "explanationPurposes",
    "explainabilityPurposes",
  ]),

  audiences: Object.freeze([
    "audiences",
    "audience",
    "recipients",
    "explanationRecipients",
    "explainabilityRecipients",
  ]),

  contexts: Object.freeze([
    "contexts",
    "context",
    "explanationContexts",
    "explainabilityContexts",
  ]),

  ownership: Object.freeze([
    "ownership",
    "owner",
    "owners",
    "explainabilityOwnership",
    "explainabilityOwner",
  ]),

  accountability: Object.freeze([
    "accountability",
    "accountableParties",
    "explainabilityAccountability",
  ]),

  authorities: Object.freeze([
    "authorities",
    "authority",
    "explainabilityAuthorities",
    "explainabilityAuthority",
  ]),

  responsibilities: Object.freeze([
    "responsibilities",
    "responsibility",
    "explainabilityResponsibilities",
  ]),

  levels: Object.freeze([
    "levels",
    "level",
    "explainabilityLevels",
    "explainabilityLevel",
  ]),

  categories: Object.freeze([
    "categories",
    "category",
    "explainabilityCategories",
    "explainabilityCategory",
  ]),

  formats: Object.freeze([
    "formats",
    "format",
    "explanationFormats",
    "explainabilityFormats",
  ]),

  modalities: Object.freeze([
    "modalities",
    "modality",
    "modes",
    "mode",
    "explanationModalities",
    "explainabilityModalities",
  ]),

  comprehensibilityRequirements: Object.freeze([
    "comprehensibilityRequirements",
    "understandabilityRequirements",
    "clarityRequirements",
  ]),

  adequacyRequirements: Object.freeze([
    "adequacyRequirements",
    "sufficiencyRequirements",
    "explanationAdequacyRequirements",
  ]),

  accessibilityRequirements: Object.freeze([
    "accessibilityRequirements",
    "explanationAccessibilityRequirements",
  ]),

  proportionalityRequirements: Object.freeze([
    "proportionalityRequirements",
    "explanationProportionalityRequirements",
  ]),

  stakeholders: Object.freeze([
    "stakeholders",
    "subjects",
    "interestedParties",
    "explanationStakeholders",
  ]),

  recipientRoles: Object.freeze([
    "recipientRoles",
    "audienceRoles",
    "stakeholderRoles",
    "explanationRecipientRoles",
  ]),

  explainableInformation: Object.freeze([
    "explainableInformation",
    "informationToExplain",
    "explanationInformation",
  ]),

  explainableElements: Object.freeze([
    "explainableElements",
    "elementsToExplain",
    "explanationElements",
  ]),

  motivations: Object.freeze([
    "motivations",
    "reasons",
    "reasoningStatements",
    "declaredMotivations",
  ]),

  limitations: Object.freeze([
    "limitations",
    "explanationLimitations",
    "explainabilityLimitations",
  ]),

  controls: Object.freeze([
    "controls",
    "explainabilityControls",
    "explanationControls",
  ]),

  measures: Object.freeze([
    "measures",
    "explainabilityMeasures",
    "explanationMeasures",
  ]),

  safeguards: Object.freeze([
    "safeguards",
    "explainabilitySafeguards",
    "explanationSafeguards",
  ]),

  dependencies: Object.freeze([
    "dependencies",
    "explainabilityDependencies",
    "explanationDependencies",
  ]),

  assumptions: Object.freeze([
    "assumptions",
    "explainabilityAssumptions",
    "explanationAssumptions",
  ]),

  constraints: Object.freeze([
    "constraints",
    "explainabilityConstraints",
    "explanationConstraints",
  ]),

  conditions: Object.freeze([
    "conditions",
    "explainabilityConditions",
    "explanationConditions",
  ]),

  exceptions: Object.freeze([
    "exceptions",
    "explainabilityExceptions",
    "explanationExceptions",
  ]),

  exclusions: Object.freeze([
    "exclusions",
    "explainabilityExclusions",
    "explanationExclusions",
  ]),

  derogations: Object.freeze([
    "derogations",
    "waivers",
    "explainabilityDerogations",
    "explainabilityWaivers",
  ]),

  exceptionAuthorities: Object.freeze([
    "exceptionAuthorities",
    "derogationAuthorities",
    "waiverAuthorities",
  ]),

  reviewRules: Object.freeze([
    "reviewRules",
    "explainabilityReviewRules",
    "explanationReviewRules",
  ]),

  escalationRules: Object.freeze([
    "escalationRules",
    "explainabilityEscalationRules",
    "explanationEscalationRules",
  ]),

  attestationRules: Object.freeze([
    "attestationRules",
    "explainabilityAttestationRules",
    "explanationAttestationRules",
  ]),

  maintenanceRules: Object.freeze([
    "maintenanceRules",
    "maintainingRules",
    "explainabilityMaintenanceRules",
  ]),
});

const REQUIRED_DECLARATIVE_AREAS = Object.freeze([
  Object.freeze({
    key: "requirements",
    code: "EXPLAINABILITY_REQUIREMENTS_NOT_DECLARED",
    message:
      "Explainability requirements are not declared.",
  }),
  Object.freeze({
    key: "purposes",
    code: "EXPLAINABILITY_PURPOSES_NOT_DECLARED",
    message:
      "Explainability purposes are not declared.",
  }),
  Object.freeze({
    key: "audiences",
    code: "EXPLAINABILITY_AUDIENCES_NOT_DECLARED",
    message:
      "Explainability audiences or recipients are not declared.",
  }),
  Object.freeze({
    key: "ownership",
    code: "EXPLAINABILITY_OWNERSHIP_NOT_DECLARED",
    message:
      "Explainability ownership is not declared.",
  }),
  Object.freeze({
    key: "responsibilities",
    code: "EXPLAINABILITY_RESPONSIBILITIES_NOT_DECLARED",
    message:
      "Explainability responsibilities are not declared.",
  }),
  Object.freeze({
    key: "levels",
    code: "EXPLAINABILITY_LEVELS_NOT_DECLARED",
    message:
      "Explainability levels are not declared.",
  }),
  Object.freeze({
    key: "formats",
    code: "EXPLAINABILITY_FORMATS_NOT_DECLARED",
    message:
      "Explanation formats are not declared.",
  }),
  Object.freeze({
    key: "explainableInformation",
    code: "EXPLAINABLE_INFORMATION_NOT_DECLARED",
    message:
      "The information subject to explanation is not declared.",
  }),
  Object.freeze({
    key: "limitations",
    code: "EXPLAINABILITY_LIMITATIONS_NOT_DECLARED",
    message:
      "Explainability limitations are not declared.",
  }),
  Object.freeze({
    key: "controls",
    code: "EXPLAINABILITY_CONTROLS_NOT_DECLARED",
    message:
      "Explainability controls are not declared.",
  }),
  Object.freeze({
    key: "reviewRules",
    code: "EXPLAINABILITY_REVIEW_RULES_NOT_DECLARED",
    message:
      "Explainability review rules are not declared.",
  }),
]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const hasOwn = (value, property) =>
  Object.prototype.hasOwnProperty.call(value, property);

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

const normalizeComparableString = (value) =>
  typeof value === "string"
    ? value.trim().toLowerCase().replaceAll("_", "-").replaceAll(" ", "-")
    : "";

const stableSerialize = (value) =>
  JSON.stringify(cloneDeterministicValue(value));

const compareByIdentifier = (left, right) =>
  left.identifier.localeCompare(right.identifier);

const compareFindings = (left, right) => {
  const definitionComparison =
    left.definitionIdentifier.localeCompare(
      right.definitionIdentifier,
    );

  if (definitionComparison !== 0) {
    return definitionComparison;
  }

  const severityComparison =
    left.severity.localeCompare(right.severity);

  if (severityComparison !== 0) {
    return severityComparison;
  }

  return left.code.localeCompare(right.code);
};

const selectFirstDefinedValue = (
  source,
  candidateFields,
) => {
  if (!isPlainObject(source)) {
    return undefined;
  }

  for (const field of candidateFields) {
    if (
      hasOwn(source, field) &&
      source[field] !== undefined &&
      source[field] !== null
    ) {
      return source[field];
    }
  }

  return undefined;
};

const readExplainabilitySection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  for (const field of EXPLAINABILITY_SECTION_FIELDS) {
    if (isPlainObject(source[field])) {
      return normalizeObject(source[field]);
    }
  }

  if (
    isPlainObject(source.intelligence) &&
    isPlainObject(source.intelligence.explainability)
  ) {
    return normalizeObject(
      source.intelligence.explainability,
    );
  }

  return {};
};

const extractDefinitionCollection = (source) => {
  if (!isPlainObject(source)) {
    return [];
  }

  for (const field of DEFINITION_COLLECTION_FIELDS) {
    const candidate = source[field];

    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  if (isPlainObject(source.intelligence)) {
    const nestedCandidates = [
      source.intelligence.definitions,
      source.intelligence.registry,
      source.intelligence.entries,
    ];

    const nestedCollection =
      nestedCandidates.find(Array.isArray);

    if (nestedCollection) {
      return nestedCollection;
    }
  }

  const hasDefinitionIdentifier =
    DEFINITION_IDENTIFIER_FIELDS.some(
      (field) => source[field] !== undefined,
    );

  return hasDefinitionIdentifier ? [source] : [];
};

const normalizeDefinitionEntry = (
  definition,
  sourceName,
  sourceIndex,
) => {
  const normalizedDefinition =
    normalizeObject(definition);

  const identifierValue =
    selectFirstDefinedValue(
      normalizedDefinition,
      DEFINITION_IDENTIFIER_FIELDS,
    );

  const identifier = normalizeIdentifier(
    identifierValue,
    `${sourceName}-intelligence-definition-${sourceIndex + 1}`,
  );

  return {
    identifier,
    sourceName,
    sourceIndex,
    definition: normalizedDefinition,
  };
};

const extractDefinitionEntries = (
  source,
  sourceName,
) =>
  extractDefinitionCollection(source).map(
    (definition, sourceIndex) =>
      normalizeDefinitionEntry(
        definition,
        sourceName,
        sourceIndex,
      ),
  );

const buildDefinitionRegistry = ({
  metadata,
  configuration,
  policy,
}) => {
  const entries = [
    ...extractDefinitionEntries(
      metadata,
      "metadata",
    ),
    ...extractDefinitionEntries(
      configuration,
      "configuration",
    ),
    ...extractDefinitionEntries(
      policy,
      "policy",
    ),
  ];

  const registry = new Map();

  entries.forEach((entry) => {
    const current =
      registry.get(entry.identifier) ?? {
        identifier: entry.identifier,
        metadata: {},
        configuration: {},
        policy: {},
        declaredSources: [],
      };

    current[entry.sourceName] =
      entry.definition;

    current.declaredSources.push(
      entry.sourceName,
    );

    registry.set(entry.identifier, current);
  });

  return [...registry.values()]
    .map((entry) => ({
      ...entry,
      declaredSources: [
        ...new Set(entry.declaredSources),
      ].sort(),
    }))
    .sort(compareByIdentifier);
};

const extractDeclaredCollection = (
  definitionSources,
  candidateFields,
) => {
  const values = [];

  definitionSources.forEach((source) => {
    const explainabilitySection =
      readExplainabilitySection(source);

    const directValue =
      selectFirstDefinedValue(
        source,
        candidateFields,
      );

    const sectionValue =
      selectFirstDefinedValue(
        explainabilitySection,
        candidateFields,
      );

    values.push(
      ...normalizeCollection(directValue),
      ...normalizeCollection(sectionValue),
    );
  });

  const uniqueValues = new Map();

  values.forEach((value) => {
    uniqueValues.set(
      stableSerialize(value),
      cloneDeterministicValue(value),
    );
  });

  return [...uniqueValues.values()].sort(
    (left, right) =>
      stableSerialize(left).localeCompare(
        stableSerialize(right),
      ),
  );
};

const collectExplainabilityDeclaration = (
  definition,
) => {
  const definitionSources = SOURCE_NAMES
    .map((sourceName) => definition[sourceName])
    .filter(isPlainObject);

  return Object.keys(EXPLAINABILITY_FIELDS)
    .sort()
    .reduce((declaration, key) => {
      declaration[key] =
        extractDeclaredCollection(
          definitionSources,
          EXPLAINABILITY_FIELDS[key],
        );

      return declaration;
    }, {});
};

const collectSourceExplainabilityDeclarations = (
  definition,
) =>
  SOURCE_NAMES.reduce(
    (result, sourceName) => {
      const source = definition[sourceName];

      if (!isPlainObject(source)) {
        result[sourceName] = {};
        return result;
      }

      const section =
        readExplainabilitySection(source);

      result[sourceName] =
        normalizeObject(section);

      return result;
    },
    {},
  );

const createFinding = ({
  definitionIdentifier,
  severity,
  code,
  area,
  message,
  sources = [],
  declaredValues = [],
}) => ({
  definitionIdentifier,
  severity,
  code,
  area,
  message,
  sources: [...sources].sort(),
  declaredValues:
    cloneDeterministicValue(
      declaredValues,
    ),
});

const detectOmissions = ({
  definitionIdentifier,
  declaration,
}) =>
  REQUIRED_DECLARATIVE_AREAS
    .filter(
      ({ key }) =>
        declaration[key].length === 0,
    )
    .map(({ key, code, message }) =>
      createFinding({
        definitionIdentifier,
        severity:
          FINDING_SEVERITY.WARNING,
        code,
        area: key,
        message,
      }),
    );

const detectSourceConflicts = ({
  definitionIdentifier,
  sourceDeclarations,
}) => {
  const findings = [];

  Object.keys(EXPLAINABILITY_FIELDS)
    .sort()
    .forEach((area) => {
      const candidateFields =
        EXPLAINABILITY_FIELDS[area];

      const declaredBySource =
        SOURCE_NAMES.map((sourceName) => {
          const sourceDeclaration =
            sourceDeclarations[sourceName];

          const declaredValue =
            selectFirstDefinedValue(
              sourceDeclaration,
              candidateFields,
            );

          return {
            sourceName,
            declaredValue,
          };
        }).filter(
          ({ declaredValue }) =>
            declaredValue !== undefined,
        );

      const distinctValues =
        new Map();

      declaredBySource.forEach(
        ({ sourceName, declaredValue }) => {
          const serialized =
            stableSerialize(
              declaredValue,
            );

          const current =
            distinctValues.get(
              serialized,
            ) ?? {
              value:
                cloneDeterministicValue(
                  declaredValue,
                ),
              sources: [],
            };

          current.sources.push(
            sourceName,
          );

          distinctValues.set(
            serialized,
            current,
          );
        },
      );

      if (distinctValues.size <= 1) {
        return;
      }

      findings.push(
        createFinding({
          definitionIdentifier,
          severity:
            FINDING_SEVERITY.ERROR,
          code:
            "EXPLAINABILITY_DECLARATION_CONFLICT",
          area,
          message:
            `Conflicting explainability declarations were found for "${area}".`,
          sources: declaredBySource.map(
            ({ sourceName }) =>
              sourceName,
          ),
          declaredValues: [
            ...distinctValues.values(),
          ].map(({ value, sources }) => ({
            value,
            sources: [...sources].sort(),
          })),
        }),
      );
    });

  return findings;
};

const detectExceptionAuthorityOmissions = ({
  definitionIdentifier,
  declaration,
}) => {
  const hasExceptions =
    declaration.exceptions.length > 0 ||
    declaration.exclusions.length > 0 ||
    declaration.derogations.length > 0;

  if (
    !hasExceptions ||
    declaration.exceptionAuthorities.length >
      0
  ) {
    return [];
  }

  return [
    createFinding({
      definitionIdentifier,
      severity:
        FINDING_SEVERITY.ERROR,
      code:
        "EXPLAINABILITY_EXCEPTION_AUTHORITY_NOT_DECLARED",
      area: "exceptionAuthorities",
      message:
        "Explainability exceptions, exclusions or derogations are declared without a corresponding authority.",
    }),
  ];
};

const detectAudienceRoleOmissions = ({
  definitionIdentifier,
  declaration,
}) => {
  const hasRecipients =
    declaration.audiences.length > 0 ||
    declaration.stakeholders.length > 0;

  if (
    !hasRecipients ||
    declaration.recipientRoles.length > 0
  ) {
    return [];
  }

  return [
    createFinding({
      definitionIdentifier,
      severity:
        FINDING_SEVERITY.WARNING,
      code:
        "EXPLAINABILITY_RECIPIENT_ROLES_NOT_DECLARED",
      area: "recipientRoles",
      message:
        "Explanation recipients are declared without corresponding recipient roles.",
    }),
  ];
};

const detectFormatAccessibilityOmissions = ({
  definitionIdentifier,
  declaration,
}) => {
  if (
    declaration.formats.length === 0 ||
    declaration.accessibilityRequirements
      .length > 0
  ) {
    return [];
  }

  return [
    createFinding({
      definitionIdentifier,
      severity:
        FINDING_SEVERITY.WARNING,
      code:
        "EXPLAINABILITY_ACCESSIBILITY_REQUIREMENTS_NOT_DECLARED",
      area: "accessibilityRequirements",
      message:
        "Explanation formats are declared without accessibility requirements.",
    }),
  ];
};

const detectExplainabilityStatusConflict = ({
  definitionIdentifier,
  definition,
}) => {
  const declaredStatuses = [];

  SOURCE_NAMES.forEach((sourceName) => {
    const source = definition[sourceName];

    if (!isPlainObject(source)) {
      return;
    }

    const section =
      readExplainabilitySection(source);

    const value =
      selectFirstDefinedValue(
        section,
        [
          "status",
          "explainabilityStatus",
          "declarationStatus",
        ],
      ) ??
      selectFirstDefinedValue(
        source,
        [
          "explainabilityStatus",
          "explanationStatus",
        ],
      );

    if (
      typeof value === "string" &&
      value.trim().length > 0
    ) {
      declaredStatuses.push({
        sourceName,
        value:
          normalizeComparableString(value),
      });
    }
  });

  const distinctStatuses = [
    ...new Set(
      declaredStatuses.map(
        ({ value }) => value,
      ),
    ),
  ];

  if (distinctStatuses.length <= 1) {
    return [];
  }

  return [
    createFinding({
      definitionIdentifier,
      severity:
        FINDING_SEVERITY.ERROR,
      code:
        "EXPLAINABILITY_STATUS_CONFLICT",
      area: "status",
      message:
        "Conflicting explainability statuses are declared.",
      sources: declaredStatuses.map(
        ({ sourceName }) =>
          sourceName,
      ),
      declaredValues:
        declaredStatuses,
    }),
  ];
};

const determineExplainabilityStatus = ({
  declaration,
  findings,
}) => {
  const hasConflicts =
    findings.some(
      ({ severity }) =>
        severity ===
        FINDING_SEVERITY.ERROR,
    );

  if (hasConflicts) {
    return EXPLAINABILITY_STATUS.CONFLICTING;
  }

  const hasOmissions =
    findings.some(
      ({ severity }) =>
        severity ===
        FINDING_SEVERITY.WARNING,
    );

  if (hasOmissions) {
    return EXPLAINABILITY_STATUS.INCOMPLETE;
  }

  const hasExplainabilityDeclaration =
    Object.values(declaration).some(
      (values) => values.length > 0,
    );

  return hasExplainabilityDeclaration
    ? EXPLAINABILITY_STATUS.DECLARED
    : EXPLAINABILITY_STATUS.INDETERMINATE;
};

const evaluateDefinition = (
  definition,
) => {
  const declaration =
    collectExplainabilityDeclaration(
      definition,
    );

  const sourceDeclarations =
    collectSourceExplainabilityDeclarations(
      definition,
    );

  const findings = [
    ...detectOmissions({
      definitionIdentifier:
        definition.identifier,
      declaration,
    }),

    ...detectSourceConflicts({
      definitionIdentifier:
        definition.identifier,
      sourceDeclarations,
    }),

    ...detectExceptionAuthorityOmissions({
      definitionIdentifier:
        definition.identifier,
      declaration,
    }),

    ...detectAudienceRoleOmissions({
      definitionIdentifier:
        definition.identifier,
      declaration,
    }),

    ...detectFormatAccessibilityOmissions({
      definitionIdentifier:
        definition.identifier,
      declaration,
    }),

    ...detectExplainabilityStatusConflict({
      definitionIdentifier:
        definition.identifier,
      definition,
    }),
  ].sort(compareFindings);

  const status =
    determineExplainabilityStatus({
      declaration,
      findings,
    });

  return {
    identifier:
      definition.identifier,

    declaredSources:
      [...definition.declaredSources],

    status,

    declaration,

    findings,
  };
};

const createSummary = (evaluations) => {
  const summary = {
    totalDefinitions:
      evaluations.length,

    declaredDefinitions: 0,
    incompleteDefinitions: 0,
    conflictingDefinitions: 0,
    indeterminateDefinitions: 0,

    errorFindings: 0,
    warningFindings: 0,
    informationFindings: 0,
  };

  evaluations.forEach((evaluation) => {
    if (
      evaluation.status ===
      EXPLAINABILITY_STATUS.DECLARED
    ) {
      summary.declaredDefinitions += 1;
    }

    if (
      evaluation.status ===
      EXPLAINABILITY_STATUS.INCOMPLETE
    ) {
      summary.incompleteDefinitions += 1;
    }

    if (
      evaluation.status ===
      EXPLAINABILITY_STATUS.CONFLICTING
    ) {
      summary.conflictingDefinitions += 1;
    }

    if (
      evaluation.status ===
      EXPLAINABILITY_STATUS.INDETERMINATE
    ) {
      summary.indeterminateDefinitions += 1;
    }

    evaluation.findings.forEach(
      ({ severity }) => {
        if (
          severity ===
          FINDING_SEVERITY.ERROR
        ) {
          summary.errorFindings += 1;
        }

        if (
          severity ===
          FINDING_SEVERITY.WARNING
        ) {
          summary.warningFindings += 1;
        }

        if (
          severity ===
          FINDING_SEVERITY.INFORMATION
        ) {
          summary.informationFindings += 1;
        }
      },
    );
  });

  return summary;
};

const createAggregatedDeclarations = (
  evaluations,
) =>
  Object.keys(EXPLAINABILITY_FIELDS)
    .sort()
    .reduce((result, area) => {
      result[area] =
        evaluations.flatMap(
          (evaluation) =>
            evaluation.declaration[area].map(
              (value) => ({
                definitionIdentifier:
                  evaluation.identifier,
                value:
                  cloneDeterministicValue(
                    value,
                  ),
              }),
            ),
        );

      return result;
    }, {});

const createEnterpriseIntelligenceExplainabilityReport =
  ({
    metadata,
    configuration,
    policy,
  }) => {
    const normalizedInput = {
      metadata:
        normalizeObject(metadata),
      configuration:
        normalizeObject(configuration),
      policy:
        normalizeObject(policy),
    };

    const definitionRegistry =
      buildDefinitionRegistry(
        normalizedInput,
      );

    const evaluations =
      definitionRegistry
        .map(evaluateDefinition)
        .sort(compareByIdentifier);

    const findings =
      evaluations
        .flatMap(
          (evaluation) =>
            evaluation.findings,
        )
        .sort(compareFindings);

    const report = {
      reportType: REPORT_TYPE,

      stage: {
        id: STAGE_ID,
        name: STAGE_NAME,
        version: STAGE_VERSION,
        domain: "intelligence",
        responsibility:
          "declarative-explainability-evaluation",
      },

      execution: {
        deterministic: true,
        immutable: true,
        sideEffectFree: true,
        runtimeDataAccessed: false,
        externalSystemsAccessed: false,
        modelInferencePerformed: false,
        realExplanationGenerated: false,
        realOutputExplained: false,
        explainabilityTechniqueExecuted: false,
      },

      inputContract: {
        acceptedInputs: [
          "metadata",
          "configuration",
          "policy",
        ],
        evaluationMode:
          "declarative-only",
      },

      summary:
        createSummary(evaluations),

      definitions: evaluations,

      declarations:
        createAggregatedDeclarations(
          evaluations,
        ),

      findings,
    };

    return deepFreeze(report);
  };

export class AIEnterprisePipelineIntelligenceExplainabilityStage {
  static get stageId() {
    return STAGE_ID;
  }

  static get stageName() {
    return STAGE_NAME;
  }

  static get stageVersion() {
    return STAGE_VERSION;
  }

  static execute({
    metadata = {},
    configuration = {},
    policy = {},
  } = {}) {
    return createEnterpriseIntelligenceExplainabilityReport(
      {
        metadata,
        configuration,
        policy,
      },
    );
  }

  execute({
    metadata = {},
    configuration = {},
    policy = {},
  } = {}) {
    return AIEnterprisePipelineIntelligenceExplainabilityStage.execute(
      {
        metadata,
        configuration,
        policy,
      },
    );
  }
}