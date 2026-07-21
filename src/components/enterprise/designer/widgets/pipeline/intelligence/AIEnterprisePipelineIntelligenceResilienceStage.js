/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineIntelligenceResilienceStage
 *
 * Declarative, deterministic and side-effect-free evaluator for the
 * resilience configuration of registered Enterprise Intelligence definitions.
 *
 * Architectural constraints:
 * - intelligence-only;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven;
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - runtime-independent;
 * - Kernel-independent.
 */

const STAGE_ID = "enterprise.pipeline.intelligence.resilience";
const STAGE_NAME = "AIEnterprisePipelineIntelligenceResilienceStage";
const STAGE_VERSION = "1.0.0";
const DOMAIN = "intelligence";
const CAPABILITY = "resilience";

const SEVERITY_ORDER = Object.freeze({
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  informational: 4,
});

const RESILIENCE_OPERATING_CONDITIONS = Object.freeze([
  "normal",
  "adverse",
  "degraded",
  "disrupted",
  "recovery",
  "restored",
]);

const RESILIENCE_REQUIREMENT_CATEGORIES = Object.freeze([
  "continuity",
  "adaptability",
  "recoverability",
  "fault-tolerance",
  "degradation-management",
  "dependency-resilience",
  "resource-resilience",
  "operational-resilience",
  "governance-resilience",
  "human-oversight-resilience",
]);

const RESILIENCE_RESPONSE_CATEGORIES = Object.freeze([
  "absorb",
  "withstand",
  "adapt",
  "degrade",
  "contain",
  "isolate",
  "recover",
  "restore",
  "fallback",
  "terminate-safely",
]);

const RESILIENCE_LIFECYCLE_PHASES = Object.freeze([
  "design",
  "development",
  "validation",
  "approval",
  "deployment",
  "operation",
  "change",
  "review",
  "retirement",
]);

const REQUIRED_RESILIENCE_SECTIONS = Object.freeze([
  "principles",
  "requirements",
  "criteria",
  "scope",
  "classifications",
  "objectives",
  "responsibilities",
  "ownership",
  "authorities",
  "operatingConditions",
  "adverseConditions",
  "disruptionScenarios",
  "degradation",
  "containment",
  "adaptation",
  "recovery",
  "restoration",
  "fallback",
  "controls",
  "safeguards",
  "barriers",
  "oversight",
  "reviews",
  "approvals",
  "attestations",
  "lifecycle",
  "dependencies",
  "assumptions",
  "constraints",
  "exceptions",
]);

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const hasOwn = (value, property) =>
  isObject(value) && Object.prototype.hasOwnProperty.call(value, property);

const asObject = (value) => (isObject(value) ? value : EMPTY_OBJECT);

const asArray = (value) => (Array.isArray(value) ? value : EMPTY_ARRAY);

const asString = (value) =>
  typeof value === "string" ? value.trim() : "";

const asBoolean = (value) =>
  typeof value === "boolean" ? value : null;

const normalizeIdentifier = (value) => asString(value).toLowerCase();

const normalizeCollection = (value) =>
  asArray(value)
    .filter((item) => item !== null && item !== undefined)
    .map((item) => {
      if (typeof item === "string") {
        return item.trim();
      }

      if (isObject(item)) {
        return { ...item };
      }

      return item;
    });

const stableStringify = (value) => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const keys = Object.keys(value).sort();

  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(",")}}`;
};

const deepFreeze = (value, visited = new WeakSet()) => {
  if (value === null || typeof value !== "object") {
    return value;
  }

  if (visited.has(value)) {
    return value;
  }

  visited.add(value);

  Object.getOwnPropertyNames(value).forEach((property) => {
    deepFreeze(value[property], visited);
  });

  return Object.freeze(value);
};

const uniqueByStableValue = (items) => {
  const entries = new Map();

  items.forEach((item) => {
    const key = stableStringify(item);

    if (!entries.has(key)) {
      entries.set(key, item);
    }
  });

  return Array.from(entries.values());
};

const compareStrings = (left, right) =>
  String(left).localeCompare(String(right), "en", {
    sensitivity: "base",
    numeric: true,
  });

const sortStrings = (items) =>
  [...items].sort(compareStrings);

const sortFindings = (findings) =>
  [...findings].sort((left, right) => {
    const leftSeverity =
      SEVERITY_ORDER[left.severity] ?? Number.MAX_SAFE_INTEGER;
    const rightSeverity =
      SEVERITY_ORDER[right.severity] ?? Number.MAX_SAFE_INTEGER;

    if (leftSeverity !== rightSeverity) {
      return leftSeverity - rightSeverity;
    }

    const definitionComparison = compareStrings(
      left.definitionId,
      right.definitionId
    );

    if (definitionComparison !== 0) {
      return definitionComparison;
    }

    const codeComparison = compareStrings(left.code, right.code);

    if (codeComparison !== 0) {
      return codeComparison;
    }

    return compareStrings(left.path, right.path);
  });

const createFinding = ({
  definitionId,
  code,
  severity,
  category,
  path,
  message,
  expected = null,
  declared = null,
}) => ({
  definitionId,
  code,
  severity,
  category,
  path,
  message,
  expected,
  declared,
});

const resolveDefinitionId = (definition, index) => {
  const metadata = asObject(definition.metadata);
  const configuration = asObject(definition.configuration);

  return (
    asString(metadata.id) ||
    asString(metadata.identifier) ||
    asString(configuration.id) ||
    asString(configuration.identifier) ||
    `intelligence-definition-${String(index + 1).padStart(4, "0")}`
  );
};

const resolveDefinitions = ({ metadata, configuration }) => {
  const metadataObject = asObject(metadata);
  const configurationObject = asObject(configuration);

  const candidates = [
    configurationObject.intelligenceDefinitions,
    configurationObject.definitions,
    asObject(configurationObject.intelligence).definitions,
    metadataObject.intelligenceDefinitions,
    metadataObject.definitions,
    asObject(metadataObject.intelligence).definitions,
  ];

  const declaredDefinitions =
    candidates.find((candidate) => Array.isArray(candidate)) ?? EMPTY_ARRAY;

  return declaredDefinitions
    .filter((definition) => isObject(definition))
    .map((definition, index) => ({
      id: resolveDefinitionId(definition, index),
      metadata: asObject(definition.metadata),
      configuration: asObject(definition.configuration),
      policy: asObject(definition.policy),
      sourceIndex: index,
    }))
    .sort((left, right) => {
      const idComparison = compareStrings(left.id, right.id);

      if (idComparison !== 0) {
        return idComparison;
      }

      return left.sourceIndex - right.sourceIndex;
    });
};

const resolveResilienceDeclaration = ({
  definition,
  globalConfiguration,
  globalPolicy,
}) => {
  const definitionConfiguration = asObject(definition.configuration);
  const definitionPolicy = asObject(definition.policy);

  const globalIntelligenceConfiguration = asObject(
    asObject(globalConfiguration).intelligence
  );
  const globalIntelligencePolicy = asObject(asObject(globalPolicy).intelligence);

  const declarationCandidates = [
    definitionConfiguration.resilience,
    asObject(definitionConfiguration.governance).resilience,
    definitionPolicy.resilience,
    asObject(definitionPolicy.governance).resilience,
    globalIntelligenceConfiguration.resilience,
    asObject(globalIntelligenceConfiguration.governance).resilience,
    globalIntelligencePolicy.resilience,
    asObject(globalIntelligencePolicy.governance).resilience,
  ];

  return asObject(
    declarationCandidates.find((candidate) => isObject(candidate))
  );
};

const resolvePolicyRequirements = (policy) => {
  const policyObject = asObject(policy);
  const intelligencePolicy = asObject(policyObject.intelligence);

  const requirementCandidates = [
    policyObject.resilienceRequirements,
    asObject(policyObject.resilience).requirements,
    intelligencePolicy.resilienceRequirements,
    asObject(intelligencePolicy.resilience).requirements,
  ];

  return normalizeCollection(
    requirementCandidates.find((candidate) => Array.isArray(candidate))
  );
};

const resolveRequiredSections = (policy) => {
  const policyObject = asObject(policy);
  const intelligencePolicy = asObject(policyObject.intelligence);

  const sectionCandidates = [
    asObject(policyObject.resilience).requiredSections,
    asObject(intelligencePolicy.resilience).requiredSections,
  ];

  const declaredSections = normalizeCollection(
    sectionCandidates.find((candidate) => Array.isArray(candidate))
  )
    .map(normalizeIdentifier)
    .filter(Boolean);

  return declaredSections.length > 0
    ? sortStrings(uniqueByStableValue(declaredSections))
    : REQUIRED_RESILIENCE_SECTIONS;
};

const resolveAllowedClassifications = (policy) => {
  const policyObject = asObject(policy);
  const intelligencePolicy = asObject(policyObject.intelligence);

  const classificationCandidates = [
    asObject(policyObject.resilience).allowedClassifications,
    asObject(intelligencePolicy.resilience).allowedClassifications,
  ];

  return sortStrings(
    uniqueByStableValue(
      normalizeCollection(
        classificationCandidates.find((candidate) =>
          Array.isArray(candidate)
        )
      )
        .map(normalizeIdentifier)
        .filter(Boolean)
    )
  );
};

const resolveAllowedOperatingConditions = (policy) => {
  const policyObject = asObject(policy);
  const intelligencePolicy = asObject(policyObject.intelligence);

  const conditionCandidates = [
    asObject(policyObject.resilience).allowedOperatingConditions,
    asObject(intelligencePolicy.resilience).allowedOperatingConditions,
  ];

  const declaredConditions = normalizeCollection(
    conditionCandidates.find((candidate) => Array.isArray(candidate))
  )
    .map(normalizeIdentifier)
    .filter(Boolean);

  return declaredConditions.length > 0
    ? sortStrings(uniqueByStableValue(declaredConditions))
    : RESILIENCE_OPERATING_CONDITIONS;
};

const resolveRequiredLifecyclePhases = (policy) => {
  const policyObject = asObject(policy);
  const intelligencePolicy = asObject(policyObject.intelligence);

  const phaseCandidates = [
    asObject(policyObject.resilience).requiredLifecyclePhases,
    asObject(intelligencePolicy.resilience).requiredLifecyclePhases,
  ];

  const declaredPhases = normalizeCollection(
    phaseCandidates.find((candidate) => Array.isArray(candidate))
  )
    .map(normalizeIdentifier)
    .filter(Boolean);

  return declaredPhases.length > 0
    ? sortStrings(uniqueByStableValue(declaredPhases))
    : RESILIENCE_LIFECYCLE_PHASES;
};

const resolveMandatoryRoles = (policy) => {
  const policyObject = asObject(policy);
  const intelligencePolicy = asObject(policyObject.intelligence);

  const roleCandidates = [
    asObject(policyObject.resilience).mandatoryRoles,
    asObject(intelligencePolicy.resilience).mandatoryRoles,
  ];

  const declaredRoles = normalizeCollection(
    roleCandidates.find((candidate) => Array.isArray(candidate))
  )
    .map(normalizeIdentifier)
    .filter(Boolean);

  return declaredRoles.length > 0
    ? sortStrings(uniqueByStableValue(declaredRoles))
    : Object.freeze([
        "resilienceOwner",
        "accountableOwner",
        "responsibleOwner",
      ]);
};

const resolveStrictness = (policy) => {
  const policyObject = asObject(policy);
  const intelligencePolicy = asObject(policyObject.intelligence);

  const strictnessCandidates = [
    asObject(policyObject.resilience).strict,
    asObject(intelligencePolicy.resilience).strict,
  ];

  const strictness = strictnessCandidates.find(
    (candidate) => typeof candidate === "boolean"
  );

  return strictness ?? true;
};

const isDeclared = (value) => {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isObject(value)) {
    return Object.keys(value).length > 0;
  }

  return true;
};

const extractEntryIdentifier = (entry) => {
  if (typeof entry === "string") {
    return normalizeIdentifier(entry);
  }

  if (!isObject(entry)) {
    return "";
  }

  return normalizeIdentifier(
    entry.id ??
      entry.identifier ??
      entry.code ??
      entry.name ??
      entry.type ??
      entry.category
  );
};

const collectDuplicateIdentifiers = (entries) => {
  const counts = new Map();

  entries.forEach((entry) => {
    const identifier = extractEntryIdentifier(entry);

    if (!identifier) {
      return;
    }

    counts.set(identifier, (counts.get(identifier) ?? 0) + 1);
  });

  return sortStrings(
    Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([identifier]) => identifier)
  );
};

const collectMissingEntryIdentifiers = (entries) =>
  entries
    .map((entry, index) => ({
      index,
      identifier: extractEntryIdentifier(entry),
    }))
    .filter(({ identifier }) => !identifier)
    .map(({ index }) => index);

const collectDeclaredIdentifiers = (entries) =>
  sortStrings(
    uniqueByStableValue(
      entries.map(extractEntryIdentifier).filter(Boolean)
    )
  );

const evaluateRequiredSections = ({
  definitionId,
  resilience,
  requiredSections,
}) =>
  requiredSections
    .filter((section) => !isDeclared(resilience[section]))
    .map((section) =>
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_REQUIRED_SECTION_MISSING",
        severity: "high",
        category: "completeness",
        path: `resilience.${section}`,
        message: `The required resilience section "${section}" is not declared.`,
        expected: "A non-empty declarative resilience section.",
        declared: resilience[section] ?? null,
      })
    );

const evaluateEnabledDeclaration = ({ definitionId, resilience }) => {
  if (!hasOwn(resilience, "enabled")) {
    return [
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_ENABLEMENT_UNDECLARED",
        severity: "medium",
        category: "completeness",
        path: "resilience.enabled",
        message:
          "The resilience enablement state is not explicitly declared.",
        expected: "An explicit boolean declaration.",
        declared: null,
      }),
    ];
  }

  if (asBoolean(resilience.enabled) === null) {
    return [
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_ENABLEMENT_INVALID",
        severity: "high",
        category: "validity",
        path: "resilience.enabled",
        message:
          "The resilience enablement state must be declared as a boolean value.",
        expected: "Boolean.",
        declared: resilience.enabled,
      }),
    ];
  }

  return EMPTY_ARRAY;
};

const evaluatePrinciples = ({ definitionId, resilience }) => {
  const principles = normalizeCollection(resilience.principles);
  const findings = [];

  collectMissingEntryIdentifiers(principles).forEach((index) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_PRINCIPLE_IDENTIFIER_MISSING",
        severity: "medium",
        category: "principles",
        path: `resilience.principles[${index}]`,
        message:
          "A declared resilience principle does not provide an identifier.",
        expected: "A stable principle identifier.",
        declared: principles[index],
      })
    );
  });

  collectDuplicateIdentifiers(principles).forEach((identifier) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_PRINCIPLE_DUPLICATED",
        severity: "medium",
        category: "principles",
        path: "resilience.principles",
        message: `The resilience principle "${identifier}" is declared more than once.`,
        expected: "Unique resilience principle identifiers.",
        declared: identifier,
      })
    );
  });

  return findings;
};

const evaluateRequirements = ({
  definitionId,
  resilience,
  policyRequirements,
}) => {
  const requirements = normalizeCollection(resilience.requirements);
  const findings = [];

  collectMissingEntryIdentifiers(requirements).forEach((index) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_REQUIREMENT_IDENTIFIER_MISSING",
        severity: "high",
        category: "requirements",
        path: `resilience.requirements[${index}]`,
        message:
          "A declared resilience requirement does not provide an identifier.",
        expected: "A stable resilience requirement identifier.",
        declared: requirements[index],
      })
    );
  });

  collectDuplicateIdentifiers(requirements).forEach((identifier) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_REQUIREMENT_DUPLICATED",
        severity: "high",
        category: "requirements",
        path: "resilience.requirements",
        message: `The resilience requirement "${identifier}" is declared more than once.`,
        expected: "Unique resilience requirement identifiers.",
        declared: identifier,
      })
    );
  });

  const declaredRequirementIds = collectDeclaredIdentifiers(requirements);
  const mandatoryRequirementIds =
    collectDeclaredIdentifiers(policyRequirements);

  mandatoryRequirementIds
    .filter(
      (requirementId) =>
        !declaredRequirementIds.includes(requirementId)
    )
    .forEach((requirementId) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_POLICY_REQUIREMENT_MISSING",
          severity: "high",
          category: "policy-alignment",
          path: "resilience.requirements",
          message: `The mandatory resilience requirement "${requirementId}" is not declared.`,
          expected: requirementId,
          declared: declaredRequirementIds,
        })
      );
    });

  requirements.forEach((requirement, index) => {
    if (!isObject(requirement)) {
      return;
    }

    const category = normalizeIdentifier(requirement.category);

    if (
      category &&
      !RESILIENCE_REQUIREMENT_CATEGORIES.includes(category)
    ) {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_REQUIREMENT_CATEGORY_UNRECOGNIZED",
          severity: "medium",
          category: "requirements",
          path: `resilience.requirements[${index}].category`,
          message: `The resilience requirement category "${category}" is not part of the declared Enterprise Intelligence resilience taxonomy.`,
          expected: RESILIENCE_REQUIREMENT_CATEGORIES,
          declared: category,
        })
      );
    }
  });

  return findings;
};

const evaluateClassifications = ({
  definitionId,
  resilience,
  allowedClassifications,
}) => {
  const classifications = normalizeCollection(resilience.classifications);
  const normalizedClassifications = classifications
    .map(extractEntryIdentifier)
    .filter(Boolean);

  const findings = [];

  collectDuplicateIdentifiers(classifications).forEach((classification) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_CLASSIFICATION_DUPLICATED",
        severity: "medium",
        category: "classification",
        path: "resilience.classifications",
        message: `The resilience classification "${classification}" is declared more than once.`,
        expected: "Unique resilience classifications.",
        declared: classification,
      })
    );
  });

  if (allowedClassifications.length > 0) {
    normalizedClassifications
      .filter(
        (classification) =>
          !allowedClassifications.includes(classification)
      )
      .forEach((classification) => {
        findings.push(
          createFinding({
            definitionId,
            code: "INTELLIGENCE_RESILIENCE_CLASSIFICATION_NOT_ALLOWED",
            severity: "high",
            category: "policy-alignment",
            path: "resilience.classifications",
            message: `The resilience classification "${classification}" is not allowed by the declared policy.`,
            expected: allowedClassifications,
            declared: classification,
          })
        );
      });
  }

  return findings;
};

const evaluateOwnership = ({
  definitionId,
  resilience,
  mandatoryRoles,
}) => {
  const ownership = asObject(resilience.ownership);
  const responsibilities = asObject(resilience.responsibilities);
  const authorities = asObject(resilience.authorities);

  const sources = {
    resilienceOwner:
      resilience.resilienceOwner ??
      ownership.resilienceOwner ??
      responsibilities.resilienceOwner,
    accountableOwner:
      resilience.accountableOwner ??
      ownership.accountableOwner ??
      responsibilities.accountableOwner,
    responsibleOwner:
      resilience.responsibleOwner ??
      ownership.responsibleOwner ??
      responsibilities.responsibleOwner,
  };

  const findings = [];

  mandatoryRoles.forEach((role) => {
    if (!isDeclared(sources[role])) {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_MANDATORY_ROLE_MISSING",
          severity: "high",
          category: "accountability",
          path: `resilience.${role}`,
          message: `The mandatory resilience role "${role}" is not declared.`,
          expected: "A declared owner or accountable party.",
          declared: sources[role] ?? null,
        })
      );
    }
  });

  if (
    isDeclared(sources.resilienceOwner) &&
    !isDeclared(
      authorities.resilienceOwner ??
        authorities.owner ??
        resilience.authority
    )
  ) {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_OWNER_AUTHORITY_MISSING",
        severity: "medium",
        category: "authority",
        path: "resilience.authorities",
        message:
          "A resilience owner is declared without a corresponding declarative authority.",
        expected: "Declared resilience-owner authority.",
        declared: authorities,
      })
    );
  }

  return findings;
};

const evaluateOperatingConditions = ({
  definitionId,
  resilience,
  allowedOperatingConditions,
}) => {
  const operatingConditions = normalizeCollection(
    resilience.operatingConditions
  );
  const findings = [];

  const declaredConditions =
    collectDeclaredIdentifiers(operatingConditions);

  declaredConditions
    .filter(
      (condition) => !allowedOperatingConditions.includes(condition)
    )
    .forEach((condition) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_OPERATING_CONDITION_NOT_ALLOWED",
          severity: "medium",
          category: "operating-conditions",
          path: "resilience.operatingConditions",
          message: `The operating condition "${condition}" is not included in the declared resilience policy taxonomy.`,
          expected: allowedOperatingConditions,
          declared: condition,
        })
      );
    });

  allowedOperatingConditions
    .filter((condition) => !declaredConditions.includes(condition))
    .forEach((condition) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_OPERATING_CONDITION_MISSING",
          severity:
            condition === "degraded" ||
            condition === "disrupted" ||
            condition === "recovery"
              ? "high"
              : "medium",
          category: "completeness",
          path: "resilience.operatingConditions",
          message: `The resilience operating condition "${condition}" is not declared.`,
          expected: condition,
          declared: declaredConditions,
        })
      );
    });

  collectDuplicateIdentifiers(operatingConditions).forEach((condition) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_OPERATING_CONDITION_DUPLICATED",
        severity: "medium",
        category: "operating-conditions",
        path: "resilience.operatingConditions",
        message: `The resilience operating condition "${condition}" is declared more than once.`,
        expected: "Unique operating-condition declarations.",
        declared: condition,
      })
    );
  });

  return findings;
};

const evaluateAdverseConditions = ({ definitionId, resilience }) => {
  const adverseConditions = normalizeCollection(
    resilience.adverseConditions
  );
  const disruptionScenarios = normalizeCollection(
    resilience.disruptionScenarios
  );

  const findings = [];

  const collections = [
    {
      name: "adverseConditions",
      entries: adverseConditions,
      severity: "high",
    },
    {
      name: "disruptionScenarios",
      entries: disruptionScenarios,
      severity: "high",
    },
  ];

  collections.forEach(({ name, entries, severity }) => {
    collectMissingEntryIdentifiers(entries).forEach((index) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name
            .replace(/([a-z])([A-Z])/g, "$1_$2")
            .toUpperCase()}_IDENTIFIER_MISSING`,
          severity,
          category: "adverse-conditions",
          path: `resilience.${name}[${index}]`,
          message: `A declared resilience ${name} entry does not provide an identifier.`,
          expected: "A stable declarative identifier.",
          declared: entries[index],
        })
      );
    });

    collectDuplicateIdentifiers(entries).forEach((identifier) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name
            .replace(/([a-z])([A-Z])/g, "$1_$2")
            .toUpperCase()}_DUPLICATED`,
          severity: "medium",
          category: "adverse-conditions",
          path: `resilience.${name}`,
          message: `The resilience entry "${identifier}" is declared more than once in "${name}".`,
          expected: "Unique declarative identifiers.",
          declared: identifier,
        })
      );
    });
  });

  disruptionScenarios.forEach((scenario, index) => {
    if (!isObject(scenario)) {
      return;
    }

    if (!isDeclared(scenario.condition ?? scenario.trigger)) {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_DISRUPTION_CONDITION_MISSING",
          severity: "high",
          category: "disruption",
          path: `resilience.disruptionScenarios[${index}].condition`,
          message:
            "A disruption scenario does not declare its triggering condition.",
          expected: "A declared condition or trigger.",
          declared: scenario.condition ?? scenario.trigger ?? null,
        })
      );
    }

    if (
      !isDeclared(
        scenario.response ??
          scenario.strategy ??
          scenario.requiredResponse
      )
    ) {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_DISRUPTION_RESPONSE_MISSING",
          severity: "high",
          category: "disruption",
          path: `resilience.disruptionScenarios[${index}].response`,
          message:
            "A disruption scenario does not declare the required resilience response.",
          expected: "A declarative response or strategy.",
          declared:
            scenario.response ??
            scenario.strategy ??
            scenario.requiredResponse ??
            null,
        })
      );
    }
  });

  return findings;
};

const evaluateDegradation = ({ definitionId, resilience }) => {
  const degradation = asObject(resilience.degradation);
  const findings = [];

  const requiredDeclarations = [
    "entryConditions",
    "permittedCapabilities",
    "restrictedCapabilities",
    "prohibitedCapabilities",
    "limits",
    "exitConditions",
  ];

  requiredDeclarations
    .filter((property) => !isDeclared(degradation[property]))
    .forEach((property) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_DEGRADATION_DECLARATION_MISSING",
          severity: "high",
          category: "degradation",
          path: `resilience.degradation.${property}`,
          message: `The degradation declaration "${property}" is missing.`,
          expected: "A non-empty declarative value.",
          declared: degradation[property] ?? null,
        })
      );
    });

  const permittedCapabilities = collectDeclaredIdentifiers(
    normalizeCollection(degradation.permittedCapabilities)
  );
  const restrictedCapabilities = collectDeclaredIdentifiers(
    normalizeCollection(degradation.restrictedCapabilities)
  );
  const prohibitedCapabilities = collectDeclaredIdentifiers(
    normalizeCollection(degradation.prohibitedCapabilities)
  );

  permittedCapabilities
    .filter(
      (capability) =>
        restrictedCapabilities.includes(capability) ||
        prohibitedCapabilities.includes(capability)
    )
    .forEach((capability) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_DEGRADATION_CAPABILITY_CONFLICT",
          severity: "critical",
          category: "consistency",
          path: "resilience.degradation",
          message: `The capability "${capability}" is simultaneously declared as permitted and restricted or prohibited during degradation.`,
          expected:
            "Mutually exclusive capability declarations for degraded operation.",
          declared: capability,
        })
      );
    });

  restrictedCapabilities
    .filter((capability) => prohibitedCapabilities.includes(capability))
    .forEach((capability) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_DEGRADATION_RESTRICTION_CONFLICT",
          severity: "high",
          category: "consistency",
          path: "resilience.degradation",
          message: `The capability "${capability}" is simultaneously declared as restricted and prohibited during degradation.`,
          expected: "A single degradation classification per capability.",
          declared: capability,
        })
      );
    });

  return findings;
};

const evaluateResponses = ({ definitionId, resilience }) => {
  const findings = [];

  const responseSources = {
    absorb: resilience.absorption ?? resilience.absorb,
    withstand: resilience.withstanding ?? resilience.withstand,
    adapt: resilience.adaptation ?? resilience.adapt,
    degrade: resilience.degradation ?? resilience.degrade,
    contain: resilience.containment ?? resilience.contain,
    isolate: resilience.isolation ?? resilience.isolate,
    recover: resilience.recovery ?? resilience.recover,
    restore: resilience.restoration ?? resilience.restore,
    fallback: resilience.fallback,
    "terminate-safely":
      resilience.safeTermination ?? resilience.terminateSafely,
  };

  RESILIENCE_RESPONSE_CATEGORIES.forEach((category) => {
    if (!isDeclared(responseSources[category])) {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_RESPONSE_CATEGORY_MISSING",
          severity:
            category === "recover" ||
            category === "restore" ||
            category === "fallback" ||
            category === "terminate-safely"
              ? "high"
              : "medium",
          category: "response",
          path: `resilience.${category}`,
          message: `The resilience response category "${category}" is not declared.`,
          expected: "A declarative resilience response.",
          declared: null,
        })
      );
    }
  });

  return findings;
};

const evaluateRecoveryAndRestoration = ({
  definitionId,
  resilience,
}) => {
  const recovery = asObject(resilience.recovery);
  const restoration = asObject(resilience.restoration);
  const fallback = asObject(resilience.fallback);

  const findings = [];

  const declarations = [
    {
      name: "recovery",
      value: recovery,
      properties: [
        "objectives",
        "priorities",
        "entryConditions",
        "actions",
        "responsibilities",
        "exitConditions",
      ],
    },
    {
      name: "restoration",
      value: restoration,
      properties: [
        "objectives",
        "priorities",
        "criteria",
        "responsibilities",
        "approval",
        "completionConditions",
      ],
    },
    {
      name: "fallback",
      value: fallback,
      properties: [
        "conditions",
        "strategy",
        "capabilities",
        "limitations",
        "responsibilities",
        "exitConditions",
      ],
    },
  ];

  declarations.forEach(({ name, value, properties }) => {
    properties
      .filter((property) => !isDeclared(value[property]))
      .forEach((property) => {
        findings.push(
          createFinding({
            definitionId,
            code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_DECLARATION_MISSING`,
            severity: "high",
            category: name,
            path: `resilience.${name}.${property}`,
            message: `The ${name} declaration "${property}" is missing.`,
            expected: "A non-empty declarative value.",
            declared: value[property] ?? null,
          })
        );
      });
  });

  return findings;
};

const evaluateControls = ({ definitionId, resilience }) => {
  const findings = [];

  const controlCollections = [
    {
      name: "controls",
      value: normalizeCollection(resilience.controls),
    },
    {
      name: "safeguards",
      value: normalizeCollection(resilience.safeguards),
    },
    {
      name: "barriers",
      value: normalizeCollection(resilience.barriers),
    },
  ];

  controlCollections.forEach(({ name, value }) => {
    collectMissingEntryIdentifiers(value).forEach((index) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_IDENTIFIER_MISSING`,
          severity: "medium",
          category: "controls",
          path: `resilience.${name}[${index}]`,
          message: `A declared resilience ${name} entry does not provide an identifier.`,
          expected: "A stable declarative identifier.",
          declared: value[index],
        })
      );
    });

    collectDuplicateIdentifiers(value).forEach((identifier) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_DUPLICATED`,
          severity: "medium",
          category: "controls",
          path: `resilience.${name}`,
          message: `The resilience ${name} entry "${identifier}" is declared more than once.`,
          expected: "Unique declarative identifiers.",
          declared: identifier,
        })
      );
    });

    value.forEach((entry, index) => {
      if (!isObject(entry)) {
        return;
      }

      if (!isDeclared(entry.objective ?? entry.purpose)) {
        findings.push(
          createFinding({
            definitionId,
            code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_OBJECTIVE_MISSING`,
            severity: "medium",
            category: "controls",
            path: `resilience.${name}[${index}].objective`,
            message: `The resilience ${name} entry does not declare its objective or purpose.`,
            expected: "A declared objective or purpose.",
            declared: entry.objective ?? entry.purpose ?? null,
          })
        );
      }

      if (
        !isDeclared(
          entry.owner ??
            entry.responsibleOwner ??
            entry.accountableOwner
        )
      ) {
        findings.push(
          createFinding({
            definitionId,
            code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_OWNER_MISSING`,
            severity: "medium",
            category: "accountability",
            path: `resilience.${name}[${index}].owner`,
            message: `The resilience ${name} entry does not declare an owner.`,
            expected: "A declared responsible or accountable owner.",
            declared:
              entry.owner ??
              entry.responsibleOwner ??
              entry.accountableOwner ??
              null,
          })
        );
      }
    });
  });

  return findings;
};

const evaluateGovernance = ({ definitionId, resilience }) => {
  const findings = [];

  const governanceDeclarations = [
    {
      name: "oversight",
      entries: normalizeCollection(resilience.oversight),
    },
    {
      name: "reviews",
      entries: normalizeCollection(resilience.reviews),
    },
    {
      name: "approvals",
      entries: normalizeCollection(resilience.approvals),
    },
    {
      name: "attestations",
      entries: normalizeCollection(resilience.attestations),
    },
  ];

  governanceDeclarations.forEach(({ name, entries }) => {
    collectMissingEntryIdentifiers(entries).forEach((index) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_IDENTIFIER_MISSING`,
          severity: "medium",
          category: "governance",
          path: `resilience.${name}[${index}]`,
          message: `A resilience ${name} declaration does not provide an identifier.`,
          expected: "A stable governance declaration identifier.",
          declared: entries[index],
        })
      );
    });

    collectDuplicateIdentifiers(entries).forEach((identifier) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_DUPLICATED`,
          severity: "medium",
          category: "governance",
          path: `resilience.${name}`,
          message: `The resilience ${name} declaration "${identifier}" is duplicated.`,
          expected: "Unique governance declaration identifiers.",
          declared: identifier,
        })
      );
    });

    entries.forEach((entry, index) => {
      if (!isObject(entry)) {
        return;
      }

      if (
        !isDeclared(
          entry.authority ??
            entry.approver ??
            entry.owner ??
            entry.responsibleParty
        )
      ) {
        findings.push(
          createFinding({
            definitionId,
            code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_AUTHORITY_MISSING`,
            severity: "high",
            category: "authority",
            path: `resilience.${name}[${index}].authority`,
            message: `The resilience ${name} declaration does not identify its authority or responsible party.`,
            expected: "A declared authority or responsible party.",
            declared:
              entry.authority ??
              entry.approver ??
              entry.owner ??
              entry.responsibleParty ??
              null,
          })
        );
      }
    });
  });

  return findings;
};

const evaluateLifecycle = ({
  definitionId,
  resilience,
  requiredLifecyclePhases,
}) => {
  const lifecycle = asObject(resilience.lifecycle);
  const declaredPhases = normalizeCollection(
    lifecycle.phases ?? lifecycle
  );

  const findings = [];

  const declaredPhaseIds = Array.isArray(lifecycle.phases)
    ? collectDeclaredIdentifiers(declaredPhases)
    : sortStrings(
        Object.keys(lifecycle)
          .map(normalizeIdentifier)
          .filter(Boolean)
      );

  requiredLifecyclePhases
    .filter((phase) => !declaredPhaseIds.includes(phase))
    .forEach((phase) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_LIFECYCLE_PHASE_MISSING",
          severity: "medium",
          category: "lifecycle",
          path: "resilience.lifecycle",
          message: `The resilience lifecycle phase "${phase}" is not declared.`,
          expected: phase,
          declared: declaredPhaseIds,
        })
      );
    });

  if (Array.isArray(lifecycle.phases)) {
    collectDuplicateIdentifiers(declaredPhases).forEach((phase) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_LIFECYCLE_PHASE_DUPLICATED",
          severity: "medium",
          category: "lifecycle",
          path: "resilience.lifecycle.phases",
          message: `The resilience lifecycle phase "${phase}" is declared more than once.`,
          expected: "Unique lifecycle-phase declarations.",
          declared: phase,
        })
      );
    });
  }

  return findings;
};

const evaluateDependencies = ({ definitionId, resilience }) => {
  const dependencies = normalizeCollection(resilience.dependencies);
  const assumptions = normalizeCollection(resilience.assumptions);
  const constraints = normalizeCollection(resilience.constraints);

  const findings = [];

  [
    { name: "dependencies", entries: dependencies },
    { name: "assumptions", entries: assumptions },
    { name: "constraints", entries: constraints },
  ].forEach(({ name, entries }) => {
    collectMissingEntryIdentifiers(entries).forEach((index) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_IDENTIFIER_MISSING`,
          severity: "medium",
          category: "dependencies",
          path: `resilience.${name}[${index}]`,
          message: `A resilience ${name} declaration does not provide an identifier.`,
          expected: "A stable declarative identifier.",
          declared: entries[index],
        })
      );
    });

    collectDuplicateIdentifiers(entries).forEach((identifier) => {
      findings.push(
        createFinding({
          definitionId,
          code: `INTELLIGENCE_RESILIENCE_${name.toUpperCase()}_DUPLICATED`,
          severity: "medium",
          category: "dependencies",
          path: `resilience.${name}`,
          message: `The resilience ${name} declaration "${identifier}" is duplicated.`,
          expected: "Unique declarative identifiers.",
          declared: identifier,
        })
      );
    });
  });

  const dependencyIds = collectDeclaredIdentifiers(dependencies);
  const constraintIds = collectDeclaredIdentifiers(constraints);

  dependencyIds
    .filter((dependency) => constraintIds.includes(dependency))
    .forEach((identifier) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_DEPENDENCY_CONSTRAINT_OVERLAP",
          severity: "medium",
          category: "consistency",
          path: "resilience.dependencies",
          message: `The declaration "${identifier}" is classified both as a dependency and as a constraint.`,
          expected:
            "Unambiguous dependency and constraint classifications.",
          declared: identifier,
        })
      );
    });

  return findings;
};

const evaluateExceptions = ({ definitionId, resilience }) => {
  const exceptions = normalizeCollection(resilience.exceptions);
  const findings = [];

  collectMissingEntryIdentifiers(exceptions).forEach((index) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_EXCEPTION_IDENTIFIER_MISSING",
        severity: "high",
        category: "exceptions",
        path: `resilience.exceptions[${index}]`,
        message:
          "A resilience exception does not provide an identifier.",
        expected: "A stable exception identifier.",
        declared: exceptions[index],
      })
    );
  });

  collectDuplicateIdentifiers(exceptions).forEach((identifier) => {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_EXCEPTION_DUPLICATED",
        severity: "high",
        category: "exceptions",
        path: "resilience.exceptions",
        message: `The resilience exception "${identifier}" is declared more than once.`,
        expected: "Unique exception identifiers.",
        declared: identifier,
      })
    );
  });

  exceptions.forEach((exception, index) => {
    if (!isObject(exception)) {
      return;
    }

    const requiredProperties = [
      {
        property: "rationale",
        value: exception.rationale ?? exception.reason,
      },
      {
        property: "scope",
        value: exception.scope,
      },
      {
        property: "authority",
        value:
          exception.authority ??
          exception.approver ??
          exception.approvalAuthority,
      },
      {
        property: "conditions",
        value: exception.conditions,
      },
    ];

    requiredProperties
      .filter(({ value }) => !isDeclared(value))
      .forEach(({ property, value }) => {
        findings.push(
          createFinding({
            definitionId,
            code: "INTELLIGENCE_RESILIENCE_EXCEPTION_DECLARATION_INCOMPLETE",
            severity: "high",
            category: "exceptions",
            path: `resilience.exceptions[${index}].${property}`,
            message: `The resilience exception does not declare "${property}".`,
            expected: "A non-empty declarative value.",
            declared: value ?? null,
          })
        );
      });
  });

  return findings;
};

const evaluateCrossSectionConsistency = ({
  definitionId,
  resilience,
}) => {
  const findings = [];

  const objectives = collectDeclaredIdentifiers(
    normalizeCollection(resilience.objectives)
  );
  const criteria = collectDeclaredIdentifiers(
    normalizeCollection(resilience.criteria)
  );

  if (objectives.length > 0 && criteria.length === 0) {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_OBJECTIVES_WITHOUT_CRITERIA",
        severity: "high",
        category: "consistency",
        path: "resilience.criteria",
        message:
          "Resilience objectives are declared without corresponding resilience criteria.",
        expected:
          "Declarative criteria associated with resilience objectives.",
        declared: {
          objectives,
          criteria,
        },
      })
    );
  }

  const disruptionScenarioIds = collectDeclaredIdentifiers(
    normalizeCollection(resilience.disruptionScenarios)
  );
  const recoveryScenarioReferences = normalizeCollection(
    asObject(resilience.recovery).scenarios ??
      asObject(resilience.recovery).scenarioReferences
  )
    .map(extractEntryIdentifier)
    .filter(Boolean);

  recoveryScenarioReferences
    .filter(
      (reference) => !disruptionScenarioIds.includes(reference)
    )
    .forEach((reference) => {
      findings.push(
        createFinding({
          definitionId,
          code: "INTELLIGENCE_RESILIENCE_RECOVERY_SCENARIO_REFERENCE_INVALID",
          severity: "high",
          category: "referential-integrity",
          path: "resilience.recovery.scenarioReferences",
          message: `The recovery declaration references the undeclared disruption scenario "${reference}".`,
          expected: disruptionScenarioIds,
          declared: reference,
        })
      );
    });

  const recoveryExitConditions = asObject(resilience.recovery).exitConditions;
  const restorationEntryConditions =
    asObject(resilience.restoration).entryConditions;

  if (
    isDeclared(recoveryExitConditions) &&
    !isDeclared(restorationEntryConditions)
  ) {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_RESTORATION_ENTRY_CONDITIONS_MISSING",
        severity: "medium",
        category: "consistency",
        path: "resilience.restoration.entryConditions",
        message:
          "Recovery exit conditions are declared without restoration entry conditions.",
        expected:
          "Declarative restoration entry conditions aligned with recovery completion.",
        declared: restorationEntryConditions ?? null,
      })
    );
  }

  const fallback = asObject(resilience.fallback);
  const safeTermination = asObject(
    resilience.safeTermination ?? resilience.terminateSafely
  );

  if (
    isDeclared(fallback.failureConditions) &&
    !isDeclared(safeTermination.conditions)
  ) {
    findings.push(
      createFinding({
        definitionId,
        code: "INTELLIGENCE_RESILIENCE_SAFE_TERMINATION_CONDITIONS_MISSING",
        severity: "high",
        category: "consistency",
        path: "resilience.safeTermination.conditions",
        message:
          "Fallback failure conditions are declared without corresponding safe-termination conditions.",
        expected:
          "Declarative safe-termination conditions for fallback failure.",
        declared: safeTermination.conditions ?? null,
      })
    );
  }

  return findings;
};

const buildFindingSummary = (findings) => {
  const bySeverity = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    informational: 0,
  };

  const byCategory = {};

  findings.forEach((finding) => {
    if (hasOwn(bySeverity, finding.severity)) {
      bySeverity[finding.severity] += 1;
    }

    byCategory[finding.category] =
      (byCategory[finding.category] ?? 0) + 1;
  });

  return {
    total: findings.length,
    bySeverity,
    byCategory: Object.fromEntries(
      Object.entries(byCategory).sort(([left], [right]) =>
        compareStrings(left, right)
      )
    ),
  };
};

const resolveStatus = (findings) => {
  if (findings.some((finding) => finding.severity === "critical")) {
    return "non-conformant";
  }

  if (findings.some((finding) => finding.severity === "high")) {
    return "requires-remediation";
  }

  if (findings.some((finding) => finding.severity === "medium")) {
    return "conditionally-conformant";
  }

  return "conformant";
};

const evaluateDefinition = ({
  definition,
  globalConfiguration,
  globalPolicy,
  requiredSections,
  policyRequirements,
  allowedClassifications,
  allowedOperatingConditions,
  requiredLifecyclePhases,
  mandatoryRoles,
}) => {
  const resilience = resolveResilienceDeclaration({
    definition,
    globalConfiguration,
    globalPolicy,
  });

  const findings = sortFindings(
    uniqueByStableValue([
      ...evaluateEnabledDeclaration({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateRequiredSections({
        definitionId: definition.id,
        resilience,
        requiredSections,
      }),
      ...evaluatePrinciples({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateRequirements({
        definitionId: definition.id,
        resilience,
        policyRequirements,
      }),
      ...evaluateClassifications({
        definitionId: definition.id,
        resilience,
        allowedClassifications,
      }),
      ...evaluateOwnership({
        definitionId: definition.id,
        resilience,
        mandatoryRoles,
      }),
      ...evaluateOperatingConditions({
        definitionId: definition.id,
        resilience,
        allowedOperatingConditions,
      }),
      ...evaluateAdverseConditions({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateDegradation({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateResponses({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateRecoveryAndRestoration({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateControls({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateGovernance({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateLifecycle({
        definitionId: definition.id,
        resilience,
        requiredLifecyclePhases,
      }),
      ...evaluateDependencies({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateExceptions({
        definitionId: definition.id,
        resilience,
      }),
      ...evaluateCrossSectionConsistency({
        definitionId: definition.id,
        resilience,
      }),
    ])
  );

  const summary = buildFindingSummary(findings);

  return {
    definitionId: definition.id,
    status: resolveStatus(findings),
    declared: Object.keys(resilience).length > 0,
    enabled: asBoolean(resilience.enabled),
    summary,
    findings,
  };
};

const buildAggregateSummary = (definitionReports) => {
  const statusCounts = {
    conformant: 0,
    "conditionally-conformant": 0,
    "requires-remediation": 0,
    "non-conformant": 0,
  };

  definitionReports.forEach((report) => {
    statusCounts[report.status] =
      (statusCounts[report.status] ?? 0) + 1;
  });

  const findings = definitionReports.flatMap(
    (report) => report.findings
  );

  return {
    definitionsEvaluated: definitionReports.length,
    definitionsWithResilienceDeclaration: definitionReports.filter(
      (report) => report.declared
    ).length,
    definitionsWithoutResilienceDeclaration: definitionReports.filter(
      (report) => !report.declared
    ).length,
    statusCounts,
    findings: buildFindingSummary(findings),
  };
};

const resolveAggregateStatus = (definitionReports) => {
  if (
    definitionReports.some(
      (report) => report.status === "non-conformant"
    )
  ) {
    return "non-conformant";
  }

  if (
    definitionReports.some(
      (report) => report.status === "requires-remediation"
    )
  ) {
    return "requires-remediation";
  }

  if (
    definitionReports.some(
      (report) => report.status === "conditionally-conformant"
    )
  ) {
    return "conditionally-conformant";
  }

  if (definitionReports.length === 0) {
    return "not-evaluated";
  }

  return "conformant";
};

/**
 * Evaluates exclusively the declarative resilience configuration of
 * Enterprise Intelligence definitions.
 *
 * The stage does not:
 * - execute operational resilience checks;
 * - run tests or simulations;
 * - inspect runtime data;
 * - inspect models or AI systems;
 * - access metrics, logs, traces, incidents or external systems;
 * - modify any received value;
 * - produce side effects.
 */
export class AIEnterprisePipelineIntelligenceResilienceStage {
  static get stageId() {
    return STAGE_ID;
  }

  static get stageName() {
    return STAGE_NAME;
  }

  static get stageVersion() {
    return STAGE_VERSION;
  }

  static get domain() {
    return DOMAIN;
  }

  static get capability() {
    return CAPABILITY;
  }

  static evaluate({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = {}) {
    const normalizedMetadata = asObject(metadata);
    const normalizedConfiguration = asObject(configuration);
    const normalizedPolicy = asObject(policy);

    const definitions = resolveDefinitions({
      metadata: normalizedMetadata,
      configuration: normalizedConfiguration,
    });

    const requiredSections =
      resolveRequiredSections(normalizedPolicy);
    const policyRequirements =
      resolvePolicyRequirements(normalizedPolicy);
    const allowedClassifications =
      resolveAllowedClassifications(normalizedPolicy);
    const allowedOperatingConditions =
      resolveAllowedOperatingConditions(normalizedPolicy);
    const requiredLifecyclePhases =
      resolveRequiredLifecyclePhases(normalizedPolicy);
    const mandatoryRoles =
      resolveMandatoryRoles(normalizedPolicy);
    const strict = resolveStrictness(normalizedPolicy);

    const definitionReports = definitions.map((definition) =>
      evaluateDefinition({
        definition,
        globalConfiguration: normalizedConfiguration,
        globalPolicy: normalizedPolicy,
        requiredSections,
        policyRequirements,
        allowedClassifications,
        allowedOperatingConditions,
        requiredLifecyclePhases,
        mandatoryRoles,
      })
    );

    const report = {
      stage: {
        id: STAGE_ID,
        name: STAGE_NAME,
        version: STAGE_VERSION,
        domain: DOMAIN,
        capability: CAPABILITY,
      },
      evaluation: {
        mode: "declarative",
        deterministic: true,
        immutable: true,
        sideEffectFree: true,
        runtimeIndependent: true,
        kernelIndependent: true,
        strict,
      },
      policyProfile: {
        requiredSections,
        requiredRequirements:
          collectDeclaredIdentifiers(policyRequirements),
        allowedClassifications,
        allowedOperatingConditions,
        requiredLifecyclePhases,
        mandatoryRoles,
      },
      status: resolveAggregateStatus(definitionReports),
      summary: buildAggregateSummary(definitionReports),
      definitions: definitionReports,
    };

    return deepFreeze(report);
  }

  static execute(input = EMPTY_OBJECT) {
    return AIEnterprisePipelineIntelligenceResilienceStage.evaluate(
      input
    );
  }

  evaluate(input = EMPTY_OBJECT) {
    return AIEnterprisePipelineIntelligenceResilienceStage.evaluate(
      input
    );
  }

  execute(input = EMPTY_OBJECT) {
    return AIEnterprisePipelineIntelligenceResilienceStage.evaluate(
      input
    );
  }
}

export default AIEnterprisePipelineIntelligenceResilienceStage;