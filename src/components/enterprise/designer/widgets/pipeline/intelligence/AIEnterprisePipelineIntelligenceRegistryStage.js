/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineIntelligenceRegistryStage
 *
 * Punto di ingresso dichiarativo del dominio Enterprise Intelligence.
 *
 * Lo stage:
 * - consuma esclusivamente metadata, configuration e policy;
 * - censisce le definizioni Intelligence dichiarate;
 * - verifica identificativi, categorie, versioni e riferimenti logici;
 * - rileva duplicazioni, omissioni e incoerenze dichiarative;
 * - produce un unico Enterprise Intelligence Registry Report immutable;
 * - non accede al Kernel;
 * - non utilizza dati runtime;
 * - non effettua inferenze o chiamate verso sistemi AI;
 * - non produce side effect.
 */

const STAGE_ID = "enterprise.pipeline.intelligence.registry";
const STAGE_NAME = "AIEnterprisePipelineIntelligenceRegistryStage";
const STAGE_VERSION = "1.0.0";
const DOMAIN = "intelligence";
const REPORT_TYPE = "enterprise-intelligence-registry-report";

const DEFAULT_REQUIRED_FIELDS = Object.freeze([
  "id",
  "category",
  "version",
]);

const DEFAULT_COLLECTION_PATHS = Object.freeze([
  Object.freeze(["intelligence"]),
  Object.freeze(["intelligenceDefinitions"]),
  Object.freeze(["definitions"]),
  Object.freeze(["registry"]),
  Object.freeze(["intelligence", "definitions"]),
  Object.freeze(["intelligence", "registry"]),
]);

const IDENTIFIER_FIELDS = Object.freeze([
  "id",
  "intelligenceId",
  "definitionId",
  "key",
]);

const CATEGORY_FIELDS = Object.freeze([
  "category",
  "intelligenceCategory",
  "type",
]);

const VERSION_FIELDS = Object.freeze([
  "version",
  "intelligenceVersion",
  "schemaVersion",
]);

const REFERENCE_FIELDS = Object.freeze([
  "references",
  "dependencies",
  "relatedDefinitions",
  "relatedIntelligence",
  "requires",
]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype ||
    Object.getPrototypeOf(value) === null);

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const normalizeString = (value) =>
  isNonEmptyString(value) ? value.trim() : null;

const normalizeStringArray = (value) => {
  if (value === undefined || value === null) {
    return [];
  }

  const candidates = Array.isArray(value) ? value : [value];

  return candidates
    .map((candidate) => {
      if (isNonEmptyString(candidate)) {
        return candidate.trim();
      }

      if (isPlainObject(candidate)) {
        return normalizeString(
          candidate.id ??
            candidate.referenceId ??
            candidate.definitionId ??
            candidate.key,
        );
      }

      return null;
    })
    .filter((candidate) => candidate !== null);
};

const cloneDeterministically = (value, seen = new WeakMap()) => {
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (typeof value !== "object") {
    return null;
  }

  if (seen.has(value)) {
    return null;
  }

  if (Array.isArray(value)) {
    seen.set(value, true);

    const clonedArray = value.map((entry) =>
      cloneDeterministically(entry, seen),
    );

    seen.delete(value);

    return clonedArray;
  }

  seen.set(value, true);

  const clonedObject = Object.keys(value)
    .sort((left, right) => left.localeCompare(right))
    .reduce((result, key) => {
      result[key] = cloneDeterministically(value[key], seen);
      return result;
    }, {});

  seen.delete(value);

  return clonedObject;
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

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName], visited);
  });

  return Object.freeze(value);
};

const getValueAtPath = (source, path) => {
  if (!isPlainObject(source) && !Array.isArray(source)) {
    return undefined;
  }

  return path.reduce((currentValue, segment) => {
    if (
      currentValue === null ||
      currentValue === undefined ||
      (typeof currentValue !== "object" &&
        !Array.isArray(currentValue))
    ) {
      return undefined;
    }

    return currentValue[segment];
  }, source);
};

const firstDefinedValue = (source, fields) => {
  if (!isPlainObject(source)) {
    return undefined;
  }

  for (const field of fields) {
    if (source[field] !== undefined && source[field] !== null) {
      return source[field];
    }
  }

  return undefined;
};

const normalizeCollectionPaths = (configuration, policy) => {
  const configuredPaths =
    configuration?.intelligenceRegistry?.collectionPaths ??
    configuration?.registry?.collectionPaths;

  const policyPaths =
    policy?.intelligenceRegistry?.collectionPaths ??
    policy?.registry?.collectionPaths;

  const suppliedPaths = [
    ...(Array.isArray(configuredPaths) ? configuredPaths : []),
    ...(Array.isArray(policyPaths) ? policyPaths : []),
  ];

  const normalizedPaths = suppliedPaths
    .map((path) => {
      if (Array.isArray(path)) {
        const normalizedSegments = path
          .map(normalizeString)
          .filter((segment) => segment !== null);

        return normalizedSegments.length > 0
          ? normalizedSegments
          : null;
      }

      if (isNonEmptyString(path)) {
        const normalizedSegments = path
          .split(".")
          .map((segment) => segment.trim())
          .filter((segment) => segment.length > 0);

        return normalizedSegments.length > 0
          ? normalizedSegments
          : null;
      }

      return null;
    })
    .filter((path) => path !== null);

  const combinedPaths = [
    ...DEFAULT_COLLECTION_PATHS.map((path) => [...path]),
    ...normalizedPaths,
  ];

  const uniquePaths = new Map();

  combinedPaths.forEach((path) => {
    uniquePaths.set(path.join("."), path);
  });

  return [...uniquePaths.values()].sort((left, right) =>
    left.join(".").localeCompare(right.join(".")),
  );
};

const extractDefinitionsFromValue = (value) => {
  if (Array.isArray(value)) {
    return value.filter(isPlainObject);
  }

  if (!isPlainObject(value)) {
    return [];
  }

  if (Array.isArray(value.definitions)) {
    return value.definitions.filter(isPlainObject);
  }

  if (Array.isArray(value.entries)) {
    return value.entries.filter(isPlainObject);
  }

  if (Array.isArray(value.items)) {
    return value.items.filter(isPlainObject);
  }

  const entries = Object.entries(value);

  const appearsToBeSingleDefinition =
    IDENTIFIER_FIELDS.some((field) => value[field] !== undefined) ||
    CATEGORY_FIELDS.some((field) => value[field] !== undefined) ||
    VERSION_FIELDS.some((field) => value[field] !== undefined);

  if (appearsToBeSingleDefinition) {
    return [value];
  }

  return entries
    .filter(([, entryValue]) => isPlainObject(entryValue))
    .map(([entryKey, entryValue]) => ({
      ...entryValue,
      id:
        firstDefinedValue(entryValue, IDENTIFIER_FIELDS) ??
        entryKey,
    }));
};

const collectSourceDefinitions = ({
  sourceName,
  source,
  collectionPaths,
}) => {
  const collected = [];

  collectionPaths.forEach((path) => {
    const value = getValueAtPath(source, path);

    extractDefinitionsFromValue(value).forEach(
      (definition, position) => {
        collected.push({
          source: sourceName,
          sourcePath: path.join("."),
          sourcePosition: position,
          definition,
        });
      },
    );
  });

  return collected;
};

const normalizeDefinition = (entry, registryIndex) => {
  const { definition, source, sourcePath, sourcePosition } = entry;

  const id = normalizeString(
    firstDefinedValue(definition, IDENTIFIER_FIELDS),
  );

  const category = normalizeString(
    firstDefinedValue(definition, CATEGORY_FIELDS),
  );

  const version = normalizeString(
    firstDefinedValue(definition, VERSION_FIELDS),
  );

  const references = REFERENCE_FIELDS.reduce(
    (result, field) => [
      ...result,
      ...normalizeStringArray(definition[field]),
    ],
    [],
  );

  const normalizedReferences = [...new Set(references)].sort(
    (left, right) => left.localeCompare(right),
  );

  return {
    registryIndex,
    id,
    category,
    version,
    references: normalizedReferences,
    source,
    sourcePath,
    sourcePosition,
    declaration: cloneDeterministically(definition),
  };
};

const normalizeRequiredFields = (configuration, policy) => {
  const configuredRequiredFields =
    configuration?.intelligenceRegistry?.requiredFields ??
    configuration?.registry?.requiredFields;

  const policyRequiredFields =
    policy?.intelligenceRegistry?.requiredFields ??
    policy?.registry?.requiredFields;

  const fields = [
    ...DEFAULT_REQUIRED_FIELDS,
    ...normalizeStringArray(configuredRequiredFields),
    ...normalizeStringArray(policyRequiredFields),
  ];

  return [...new Set(fields)].sort((left, right) =>
    left.localeCompare(right),
  );
};

const resolveDefinitionField = (definition, field) => {
  if (field === "id") {
    return definition.id;
  }

  if (field === "category") {
    return definition.category;
  }

  if (field === "version") {
    return definition.version;
  }

  return definition.declaration?.[field];
};

const createMissingFieldFindings = (
  definitions,
  requiredFields,
) =>
  definitions.flatMap((definition) =>
    requiredFields
      .filter((field) => {
        const value = resolveDefinitionField(definition, field);

        return (
          value === undefined ||
          value === null ||
          (typeof value === "string" &&
            value.trim().length === 0)
        );
      })
      .map((field) => ({
        code: "INTELLIGENCE_REGISTRY_REQUIRED_FIELD_MISSING",
        severity: "error",
        definitionIndex: definition.registryIndex,
        definitionId: definition.id,
        field,
        source: definition.source,
        sourcePath: definition.sourcePath,
        message: `Required Intelligence registry field "${field}" is missing.`,
      })),
  );

const createDuplicateFindings = (definitions) => {
  const definitionsById = new Map();

  definitions.forEach((definition) => {
    if (definition.id === null) {
      return;
    }

    const currentDefinitions =
      definitionsById.get(definition.id) ?? [];

    currentDefinitions.push(definition);
    definitionsById.set(definition.id, currentDefinitions);
  });

  return [...definitionsById.entries()]
    .filter(([, groupedDefinitions]) =>
      groupedDefinitions.length > 1,
    )
    .map(([id, groupedDefinitions]) => ({
      code: "INTELLIGENCE_REGISTRY_DUPLICATE_IDENTIFIER",
      severity: "error",
      definitionId: id,
      occurrences: groupedDefinitions.map((definition) => ({
        definitionIndex: definition.registryIndex,
        source: definition.source,
        sourcePath: definition.sourcePath,
        sourcePosition: definition.sourcePosition,
      })),
      message: `Intelligence identifier "${id}" is declared more than once.`,
    }));
};

const createInconsistencyFindings = (definitions) => {
  const definitionsById = new Map();

  definitions.forEach((definition) => {
    if (definition.id === null) {
      return;
    }

    const currentDefinitions =
      definitionsById.get(definition.id) ?? [];

    currentDefinitions.push(definition);
    definitionsById.set(definition.id, currentDefinitions);
  });

  return [...definitionsById.entries()].flatMap(
    ([id, groupedDefinitions]) => {
      if (groupedDefinitions.length < 2) {
        return [];
      }

      const categories = [
        ...new Set(
          groupedDefinitions
            .map((definition) => definition.category)
            .filter((category) => category !== null),
        ),
      ].sort((left, right) => left.localeCompare(right));

      const versions = [
        ...new Set(
          groupedDefinitions
            .map((definition) => definition.version)
            .filter((version) => version !== null),
        ),
      ].sort((left, right) => left.localeCompare(right));

      const findings = [];

      if (categories.length > 1) {
        findings.push({
          code: "INTELLIGENCE_REGISTRY_CATEGORY_INCONSISTENCY",
          severity: "error",
          definitionId: id,
          declaredCategories: categories,
          message: `Intelligence identifier "${id}" declares inconsistent categories.`,
        });
      }

      if (versions.length > 1) {
        findings.push({
          code: "INTELLIGENCE_REGISTRY_VERSION_INCONSISTENCY",
          severity: "error",
          definitionId: id,
          declaredVersions: versions,
          message: `Intelligence identifier "${id}" declares inconsistent versions.`,
        });
      }

      return findings;
    },
  );
};

const createReferenceFindings = (definitions) => {
  const registeredIds = new Set(
    definitions
      .map((definition) => definition.id)
      .filter((id) => id !== null),
  );

  return definitions.flatMap((definition) =>
    definition.references
      .filter((reference) => !registeredIds.has(reference))
      .map((reference) => ({
        code: "INTELLIGENCE_REGISTRY_UNRESOLVED_REFERENCE",
        severity: "error",
        definitionIndex: definition.registryIndex,
        definitionId: definition.id,
        reference,
        source: definition.source,
        sourcePath: definition.sourcePath,
        message: `Logical Intelligence reference "${reference}" cannot be resolved in the declarative registry.`,
      })),
  );
};

const createSelfReferenceFindings = (definitions) =>
  definitions.flatMap((definition) => {
    if (
      definition.id === null ||
      !definition.references.includes(definition.id)
    ) {
      return [];
    }

    return [
      {
        code: "INTELLIGENCE_REGISTRY_SELF_REFERENCE",
        severity: "warning",
        definitionIndex: definition.registryIndex,
        definitionId: definition.id,
        reference: definition.id,
        source: definition.source,
        sourcePath: definition.sourcePath,
        message: `Intelligence definition "${definition.id}" contains a self-reference.`,
      },
    ];
  });

const sortFindings = (findings) =>
  [...findings].sort((left, right) => {
    const leftKey = [
      left.severity ?? "",
      left.code ?? "",
      left.definitionId ?? "",
      String(left.definitionIndex ?? ""),
      left.field ?? "",
      left.reference ?? "",
    ].join("|");

    const rightKey = [
      right.severity ?? "",
      right.code ?? "",
      right.definitionId ?? "",
      String(right.definitionIndex ?? ""),
      right.field ?? "",
      right.reference ?? "",
    ].join("|");

    return leftKey.localeCompare(rightKey);
  });

const createCategoryIndex = (definitions) => {
  const index = new Map();

  definitions.forEach((definition) => {
    if (definition.category === null) {
      return;
    }

    const identifiers = index.get(definition.category) ?? [];

    identifiers.push(definition.id);
    index.set(definition.category, identifiers);
  });

  return [...index.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, identifiers]) => ({
      category,
      definitionIds: identifiers
        .filter((identifier) => identifier !== null)
        .sort((left, right) => left.localeCompare(right)),
      count: identifiers.length,
    }));
};

const createVersionIndex = (definitions) => {
  const index = new Map();

  definitions.forEach((definition) => {
    if (definition.version === null) {
      return;
    }

    const identifiers = index.get(definition.version) ?? [];

    identifiers.push(definition.id);
    index.set(definition.version, identifiers);
  });

  return [...index.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([version, identifiers]) => ({
      version,
      definitionIds: identifiers
        .filter((identifier) => identifier !== null)
        .sort((left, right) => left.localeCompare(right)),
      count: identifiers.length,
    }));
};

const createReferenceIndex = (definitions) =>
  definitions
    .filter((definition) => definition.references.length > 0)
    .map((definition) => ({
      definitionId: definition.id,
      definitionIndex: definition.registryIndex,
      references: [...definition.references],
    }))
    .sort((left, right) => {
      const leftKey =
        left.definitionId ?? String(left.definitionIndex);
      const rightKey =
        right.definitionId ?? String(right.definitionIndex);

      return leftKey.localeCompare(rightKey);
    });

const normalizeInput = (input = {}) => {
  const normalizedInput = isPlainObject(input) ? input : {};

  return {
    metadata: isPlainObject(normalizedInput.metadata)
      ? normalizedInput.metadata
      : {},
    configuration: isPlainObject(
      normalizedInput.configuration,
    )
      ? normalizedInput.configuration
      : {},
    policy: isPlainObject(normalizedInput.policy)
      ? normalizedInput.policy
      : {},
  };
};

const buildRegistryReport = ({
  metadata,
  configuration,
  policy,
}) => {
  const collectionPaths = normalizeCollectionPaths(
    configuration,
    policy,
  );

  const requiredFields = normalizeRequiredFields(
    configuration,
    policy,
  );

  const collectedDefinitions = [
    ...collectSourceDefinitions({
      sourceName: "metadata",
      source: metadata,
      collectionPaths,
    }),
    ...collectSourceDefinitions({
      sourceName: "configuration",
      source: configuration,
      collectionPaths,
    }),
    ...collectSourceDefinitions({
      sourceName: "policy",
      source: policy,
      collectionPaths,
    }),
  ];

  const definitions = collectedDefinitions
    .map(normalizeDefinition)
    .sort((left, right) => {
      const leftKey = [
        left.id ?? "",
        left.category ?? "",
        left.version ?? "",
        left.source,
        left.sourcePath,
        String(left.sourcePosition),
      ].join("|");

      const rightKey = [
        right.id ?? "",
        right.category ?? "",
        right.version ?? "",
        right.source,
        right.sourcePath,
        String(right.sourcePosition),
      ].join("|");

      return leftKey.localeCompare(rightKey);
    })
    .map((definition, registryIndex) => ({
      ...definition,
      registryIndex,
    }));

  const findings = sortFindings([
    ...createMissingFieldFindings(
      definitions,
      requiredFields,
    ),
    ...createDuplicateFindings(definitions),
    ...createInconsistencyFindings(definitions),
    ...createReferenceFindings(definitions),
    ...createSelfReferenceFindings(definitions),
  ]);

  const errors = findings.filter(
    (finding) => finding.severity === "error",
  );

  const warnings = findings.filter(
    (finding) => finding.severity === "warning",
  );

  const definitionsWithErrors = new Set(
    errors
      .map((finding) => finding.definitionIndex)
      .filter(Number.isInteger),
  );

  const registeredDefinitions = definitions.filter(
    (definition) =>
      definition.id !== null &&
      !definitionsWithErrors.has(definition.registryIndex),
  );

  const invalidDefinitions = definitions.filter(
    (definition) =>
      definition.id === null ||
      definitionsWithErrors.has(definition.registryIndex),
  );

  const duplicateIdentifiers = findings
    .filter(
      (finding) =>
        finding.code ===
        "INTELLIGENCE_REGISTRY_DUPLICATE_IDENTIFIER",
    )
    .map((finding) => finding.definitionId)
    .sort((left, right) => left.localeCompare(right));

  const unresolvedReferences = findings
    .filter(
      (finding) =>
        finding.code ===
        "INTELLIGENCE_REGISTRY_UNRESOLVED_REFERENCE",
    )
    .map((finding) => ({
      definitionId: finding.definitionId,
      definitionIndex: finding.definitionIndex,
      reference: finding.reference,
    }));

  const report = {
    reportType: REPORT_TYPE,

    stage: {
      id: STAGE_ID,
      name: STAGE_NAME,
      version: STAGE_VERSION,
      domain: DOMAIN,
    },

    status:
      errors.length > 0
        ? "invalid"
        : warnings.length > 0
          ? "valid-with-warnings"
          : "valid",

    scope: {
      declarativeOnly: true,
      consumedInputs: [
        "metadata",
        "configuration",
        "policy",
      ],
      collectionPaths: collectionPaths.map((path) =>
        path.join("."),
      ),
      requiredFields,
    },

    summary: {
      declarationsDiscovered: definitions.length,
      registeredDefinitions: registeredDefinitions.length,
      invalidDefinitions: invalidDefinitions.length,
      duplicateIdentifiers: duplicateIdentifiers.length,
      unresolvedReferences: unresolvedReferences.length,
      errors: errors.length,
      warnings: warnings.length,
    },

    registry: {
      definitions,
      registeredDefinitions,
      invalidDefinitions,
      categoryIndex: createCategoryIndex(definitions),
      versionIndex: createVersionIndex(definitions),
      referenceIndex: createReferenceIndex(definitions),
    },

    diagnostics: {
      duplicateIdentifiers,
      unresolvedReferences,
      omissions: findings.filter(
        (finding) =>
          finding.code ===
          "INTELLIGENCE_REGISTRY_REQUIRED_FIELD_MISSING",
      ),
      inconsistencies: findings.filter((finding) =>
        [
          "INTELLIGENCE_REGISTRY_CATEGORY_INCONSISTENCY",
          "INTELLIGENCE_REGISTRY_VERSION_INCONSISTENCY",
        ].includes(finding.code),
      ),
      findings,
    },

    guarantees: {
      immutable: true,
      deterministic: true,
      sideEffectFree: true,
      metadataDriven: true,
      configurationDriven: true,
      policyDriven: true,
      kernelDecoupled: true,
      runtimeDataAccess: false,
      networkAccess: false,
      artificialIntelligenceInvocation: false,
      modelInvocation: false,
      inferenceExecution: false,
    },
  };

  return deepFreeze(report);
};

/**
 * Stage Enterprise dichiarativo per il censimento delle definizioni
 * appartenenti al dominio Intelligence.
 */
export class AIEnterprisePipelineIntelligenceRegistryStage {
  static get stageId() {
    return STAGE_ID;
  }

  static get stageName() {
    return STAGE_NAME;
  }

  static get stageVersion() {
    return STAGE_VERSION;
  }

  static execute(input = {}) {
    return buildRegistryReport(normalizeInput(input));
  }

  execute(input = {}) {
    return AIEnterprisePipelineIntelligenceRegistryStage.execute(
      input,
    );
  }
}

export default AIEnterprisePipelineIntelligenceRegistryStage;