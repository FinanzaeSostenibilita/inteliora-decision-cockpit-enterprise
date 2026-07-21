/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Intelligence Risk Stage
 *
 * Responsabilità:
 * - valutare esclusivamente la configurazione dichiarativa di rischio;
 * - verificare requisiti, criteri, classificazioni e responsabilità di rischio;
 * - rilevare omissioni, conflitti e incoerenze dichiarative;
 * - produrre un unico Enterprise Intelligence Risk Report immutable.
 *
 * Vincoli:
 * - intelligence-only;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven;
 * - deterministic;
 * - immutable;
 * - side-effect free;
 * - completamente disaccoppiato dal Kernel;
 * - nessun accesso a dati runtime, metriche, log, trace o sistemi esterni.
 */

const STAGE_ID = "enterprise-intelligence-risk";
const STAGE_NAME = "Enterprise Intelligence Risk";
const STAGE_VERSION = "1.0.0";
const REPORT_TYPE = "enterprise-intelligence-risk-report";

const RISK_SEVERITY_ORDER = Object.freeze([
  "informational",
  "low",
  "medium",
  "high",
  "critical",
]);

const RISK_FINDING_TYPES = Object.freeze({
  OMISSION: "omission",
  CONFLICT: "conflict",
  INCONSISTENCY: "inconsistency",
});

const RISK_FINDING_CODES = Object.freeze({
  DEFINITIONS_MISSING: "INTELLIGENCE_RISK_DEFINITIONS_MISSING",

  REQUIREMENTS_MISSING: "INTELLIGENCE_RISK_REQUIREMENTS_MISSING",
  CRITERIA_MISSING: "INTELLIGENCE_RISK_CRITERIA_MISSING",
  SCOPES_MISSING: "INTELLIGENCE_RISK_SCOPES_MISSING",
  CLASSIFICATIONS_MISSING: "INTELLIGENCE_RISK_CLASSIFICATIONS_MISSING",

  CATEGORIES_MISSING: "INTELLIGENCE_RISK_CATEGORIES_MISSING",
  SOURCES_MISSING: "INTELLIGENCE_RISK_SOURCES_MISSING",
  SCENARIOS_MISSING: "INTELLIGENCE_RISK_SCENARIOS_MISSING",
  FACTORS_MISSING: "INTELLIGENCE_RISK_FACTORS_MISSING",

  PROBABILITY_CRITERIA_MISSING:
    "INTELLIGENCE_RISK_PROBABILITY_CRITERIA_MISSING",
  IMPACT_CRITERIA_MISSING: "INTELLIGENCE_RISK_IMPACT_CRITERIA_MISSING",
  SEVERITY_CRITERIA_MISSING: "INTELLIGENCE_RISK_SEVERITY_CRITERIA_MISSING",
  PRIORITY_CRITERIA_MISSING: "INTELLIGENCE_RISK_PRIORITY_CRITERIA_MISSING",

  THRESHOLDS_MISSING: "INTELLIGENCE_RISK_THRESHOLDS_MISSING",
  LEVELS_MISSING: "INTELLIGENCE_RISK_LEVELS_MISSING",
  TOLERANCES_MISSING: "INTELLIGENCE_RISK_TOLERANCES_MISSING",
  APPETITE_MISSING: "INTELLIGENCE_RISK_APPETITE_MISSING",

  OWNERSHIP_MISSING: "INTELLIGENCE_RISK_OWNERSHIP_MISSING",
  ACCOUNTABILITY_MISSING: "INTELLIGENCE_RISK_ACCOUNTABILITY_MISSING",
  AUTHORITIES_MISSING: "INTELLIGENCE_RISK_AUTHORITIES_MISSING",
  RESPONSIBILITIES_MISSING: "INTELLIGENCE_RISK_RESPONSIBILITIES_MISSING",

  CONTROLS_MISSING: "INTELLIGENCE_RISK_CONTROLS_MISSING",
  MEASURES_MISSING: "INTELLIGENCE_RISK_MEASURES_MISSING",
  TREATMENTS_MISSING: "INTELLIGENCE_RISK_TREATMENTS_MISSING",
  MITIGATION_STRATEGIES_MISSING:
    "INTELLIGENCE_RISK_MITIGATION_STRATEGIES_MISSING",

  RESIDUAL_RISK_MISSING: "INTELLIGENCE_RESIDUAL_RISK_MISSING",
  ACCEPTED_RISK_MISSING: "INTELLIGENCE_ACCEPTED_RISK_MISSING",
  ACCEPTANCE_AUTHORITY_MISSING:
    "INTELLIGENCE_RISK_ACCEPTANCE_AUTHORITY_MISSING",

  DEPENDENCIES_MISSING: "INTELLIGENCE_RISK_DEPENDENCIES_MISSING",
  ASSUMPTIONS_MISSING: "INTELLIGENCE_RISK_ASSUMPTIONS_MISSING",
  CONSTRAINTS_MISSING: "INTELLIGENCE_RISK_CONSTRAINTS_MISSING",
  CONDITIONS_MISSING: "INTELLIGENCE_RISK_CONDITIONS_MISSING",

  EXCEPTIONS_AUTHORITY_MISSING:
    "INTELLIGENCE_RISK_EXCEPTIONS_AUTHORITY_MISSING",
  EXCLUSIONS_AUTHORITY_MISSING:
    "INTELLIGENCE_RISK_EXCLUSIONS_AUTHORITY_MISSING",
  WAIVERS_AUTHORITY_MISSING:
    "INTELLIGENCE_RISK_WAIVERS_AUTHORITY_MISSING",

  REVIEW_RULES_MISSING: "INTELLIGENCE_RISK_REVIEW_RULES_MISSING",
  ESCALATION_RULES_MISSING: "INTELLIGENCE_RISK_ESCALATION_RULES_MISSING",
  ATTESTATION_RULES_MISSING: "INTELLIGENCE_RISK_ATTESTATION_RULES_MISSING",
  MAINTENANCE_RULES_MISSING: "INTELLIGENCE_RISK_MAINTENANCE_RULES_MISSING",

  DUPLICATE_DEFINITION_ID: "INTELLIGENCE_RISK_DUPLICATE_DEFINITION_ID",
  INVALID_DEFINITION: "INTELLIGENCE_RISK_INVALID_DEFINITION",
  INVALID_CLASSIFICATION: "INTELLIGENCE_RISK_INVALID_CLASSIFICATION",
  INVALID_RISK_LEVEL: "INTELLIGENCE_RISK_INVALID_LEVEL",
  INVALID_THRESHOLD: "INTELLIGENCE_RISK_INVALID_THRESHOLD",

  THRESHOLD_CONFLICT: "INTELLIGENCE_RISK_THRESHOLD_CONFLICT",
  TOLERANCE_APPETITE_CONFLICT:
    "INTELLIGENCE_RISK_TOLERANCE_APPETITE_CONFLICT",
  OWNERSHIP_ACCOUNTABILITY_CONFLICT:
    "INTELLIGENCE_RISK_OWNERSHIP_ACCOUNTABILITY_CONFLICT",
  ACCEPTANCE_AUTHORITY_CONFLICT:
    "INTELLIGENCE_RISK_ACCEPTANCE_AUTHORITY_CONFLICT",
  MITIGATION_RESIDUAL_RISK_INCONSISTENCY:
    "INTELLIGENCE_RISK_MITIGATION_RESIDUAL_INCONSISTENCY",
});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const asArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
};

const asObject = (value) => (isPlainObject(value) ? value : {});

const hasDeclaredValue = (value) => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  return value !== undefined && value !== null;
};

const getFirstDeclaredValue = (sources, keys) => {
  for (const source of sources) {
    if (!isPlainObject(source)) {
      continue;
    }

    for (const key of keys) {
      if (hasDeclaredValue(source[key])) {
        return source[key];
      }
    }
  }

  return undefined;
};

const normalizeIdentifier = (value) =>
  isNonEmptyString(value) ? value.trim() : null;

const normalizeToken = (value) =>
  isNonEmptyString(value) ? value.trim().toLowerCase() : null;

const normalizeNumericValue = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (
    typeof value === "string" &&
    value.trim().length > 0 &&
    Number.isFinite(Number(value))
  ) {
    return Number(value);
  }

  return null;
};

const compareStableValues = (left, right) => {
  const normalizedLeft =
    typeof left === "string" ? left.toLowerCase() : String(left);
  const normalizedRight =
    typeof right === "string" ? right.toLowerCase() : String(right);

  return normalizedLeft.localeCompare(normalizedRight);
};

const stableSort = (values, selector = (value) => value) =>
  [...values].sort((left, right) =>
    compareStableValues(selector(left), selector(right)),
  );

const uniqueStrings = (values) =>
  stableSort(
    Array.from(
      new Set(
        asArray(values)
          .filter(isNonEmptyString)
          .map((value) => value.trim()),
      ),
    ),
  );

const deepFreeze = (value) => {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.freeze(value);

  Object.keys(value).forEach((key) => {
    deepFreeze(value[key]);
  });

  return value;
};

const createFinding = ({
  code,
  type,
  severity,
  definitionId,
  path,
  message,
  details = {},
}) => ({
  code,
  type,
  severity,
  definitionId: definitionId || null,
  path,
  message,
  details,
});

const resolveStageConfiguration = (configuration) => {
  const root = asObject(configuration);
  const intelligence = asObject(root.intelligence);
  const pipeline = asObject(root.pipeline);
  const pipelineIntelligence = asObject(pipeline.intelligence);

  return {
    root,
    intelligence,
    pipelineIntelligence,
    risk: asObject(
      getFirstDeclaredValue(
        [intelligence, pipelineIntelligence, root],
        ["risk", "riskConfiguration", "riskManagement"],
      ),
    ),
  };
};

const resolveStagePolicy = (policy) => {
  const root = asObject(policy);
  const intelligence = asObject(root.intelligence);
  const pipeline = asObject(root.pipeline);
  const pipelineIntelligence = asObject(pipeline.intelligence);

  return {
    root,
    intelligence,
    pipelineIntelligence,
    risk: asObject(
      getFirstDeclaredValue(
        [intelligence, pipelineIntelligence, root],
        ["risk", "riskPolicy", "riskManagement"],
      ),
    ),
  };
};

const resolveDefinitions = (metadata, configuration, policy) => {
  const metadataRoot = asObject(metadata);
  const configurationScope = resolveStageConfiguration(configuration);
  const policyScope = resolveStagePolicy(policy);

  const definitions = getFirstDeclaredValue(
    [
      metadataRoot,
      asObject(metadataRoot.intelligence),
      configurationScope.intelligence,
      configurationScope.pipelineIntelligence,
      configurationScope.risk,
      policyScope.intelligence,
      policyScope.pipelineIntelligence,
      policyScope.risk,
    ],
    [
      "definitions",
      "intelligenceDefinitions",
      "registeredDefinitions",
      "registry",
      "entries",
      "items",
    ],
  );

  if (Array.isArray(definitions)) {
    return definitions;
  }

  if (isPlainObject(definitions)) {
    return Object.entries(definitions).map(([key, value]) => {
      if (isPlainObject(value)) {
        return {
          id: value.id || key,
          ...value,
        };
      }

      return {
        id: key,
        value,
      };
    });
  }

  return [];
};

const resolveDefinitionId = (definition, index) =>
  normalizeIdentifier(
    getFirstDeclaredValue(
      [definition, asObject(definition.metadata)],
      ["id", "definitionId", "intelligenceId", "key", "name"],
    ),
  ) || `definition-${String(index + 1).padStart(4, "0")}`;

const resolveDefinitionRisk = (
  definition,
  configurationScope,
  policyScope,
) => {
  const definitionMetadata = asObject(definition.metadata);
  const definitionConfiguration = asObject(definition.configuration);
  const definitionPolicy = asObject(definition.policy);

  return asObject(
    getFirstDeclaredValue(
      [
        definition,
        definitionMetadata,
        definitionConfiguration,
        definitionPolicy,
        configurationScope.risk,
        policyScope.risk,
      ],
      ["risk", "riskConfiguration", "riskPolicy", "riskManagement"],
    ),
  );
};

const addRequiredDeclarationFinding = ({
  findings,
  sources,
  keys,
  code,
  definitionId,
  path,
  label,
  severity = "high",
}) => {
  const value = getFirstDeclaredValue(sources, keys);

  if (!hasDeclaredValue(value)) {
    findings.push(
      createFinding({
        code,
        type: RISK_FINDING_TYPES.OMISSION,
        severity,
        definitionId,
        path,
        message: `${label} non dichiarati per la definizione Intelligence.`,
        details: {
          expectedKeys: [...keys],
        },
      }),
    );
  }

  return value;
};

const evaluateDuplicateIdentifiers = (definitions) => {
  const occurrences = new Map();
  const findings = [];

  definitions.forEach((definition, index) => {
    const definitionId = resolveDefinitionId(asObject(definition), index);
    const normalizedId = definitionId.toLowerCase();

    if (!occurrences.has(normalizedId)) {
      occurrences.set(normalizedId, []);
    }

    occurrences.get(normalizedId).push(definitionId);
  });

  stableSort(Array.from(occurrences.entries()), ([key]) => key).forEach(
    ([, identifiers]) => {
      if (identifiers.length < 2) {
        return;
      }

      findings.push(
        createFinding({
          code: RISK_FINDING_CODES.DUPLICATE_DEFINITION_ID,
          type: RISK_FINDING_TYPES.CONFLICT,
          severity: "critical",
          definitionId: identifiers[0],
          path: "definitions",
          message:
            "Identificativo duplicato rilevato nelle definizioni Intelligence sottoposte alla valutazione dichiarativa di rischio.",
          details: {
            identifiers: stableSort(identifiers),
            occurrences: identifiers.length,
          },
        }),
      );
    },
  );

  return findings;
};

const evaluateRiskClassification = ({
  definitionId,
  risk,
  configurationRisk,
  policyRisk,
  findings,
}) => {
  const declaredClassification = getFirstDeclaredValue(
    [risk],
    ["classification", "riskClassification", "class"],
  );

  const allowedClassifications = uniqueStrings(
    getFirstDeclaredValue(
      [policyRisk, configurationRisk],
      [
        "allowedClassifications",
        "classifications",
        "riskClassifications",
        "classificationCatalogue",
      ],
    ),
  );

  if (
    hasDeclaredValue(declaredClassification) &&
    allowedClassifications.length > 0
  ) {
    const normalizedAllowed = new Set(
      allowedClassifications.map((value) => value.toLowerCase()),
    );

    asArray(declaredClassification)
      .filter(isNonEmptyString)
      .forEach((classification) => {
        if (!normalizedAllowed.has(classification.trim().toLowerCase())) {
          findings.push(
            createFinding({
              code: RISK_FINDING_CODES.INVALID_CLASSIFICATION,
              type: RISK_FINDING_TYPES.INCONSISTENCY,
              severity: "high",
              definitionId,
              path: "risk.classification",
              message:
                "La classificazione di rischio dichiarata non appartiene alle classificazioni consentite.",
              details: {
                declaredClassification: classification.trim(),
                allowedClassifications,
              },
            }),
          );
        }
      });
  }
};

const evaluateRiskLevel = ({
  definitionId,
  risk,
  configurationRisk,
  policyRisk,
  findings,
}) => {
  const declaredLevel = normalizeToken(
    getFirstDeclaredValue(
      [risk],
      ["level", "riskLevel", "inherentRiskLevel"],
    ),
  );

  const allowedLevels = uniqueStrings(
    getFirstDeclaredValue(
      [policyRisk, configurationRisk],
      ["allowedLevels", "levels", "riskLevels"],
    ),
  );

  if (declaredLevel && allowedLevels.length > 0) {
    const normalizedAllowedLevels = new Set(
      allowedLevels.map((value) => value.toLowerCase()),
    );

    if (!normalizedAllowedLevels.has(declaredLevel)) {
      findings.push(
        createFinding({
          code: RISK_FINDING_CODES.INVALID_RISK_LEVEL,
          type: RISK_FINDING_TYPES.INCONSISTENCY,
          severity: "high",
          definitionId,
          path: "risk.level",
          message:
            "Il livello di rischio dichiarato non appartiene ai livelli consentiti.",
          details: {
            declaredLevel,
            allowedLevels,
          },
        }),
      );
    }
  }
};

const evaluateThresholds = ({
  definitionId,
  risk,
  configurationRisk,
  policyRisk,
  findings,
}) => {
  const thresholds = asArray(
    getFirstDeclaredValue(
      [risk, configurationRisk, policyRisk],
      ["thresholds", "riskThresholds"],
    ),
  );

  thresholds.forEach((threshold, index) => {
    const thresholdObject = asObject(threshold);
    const minimum = normalizeNumericValue(
      getFirstDeclaredValue(
        [thresholdObject],
        ["minimum", "min", "lowerBound", "from"],
      ),
    );
    const maximum = normalizeNumericValue(
      getFirstDeclaredValue(
        [thresholdObject],
        ["maximum", "max", "upperBound", "to"],
      ),
    );

    if (
      (hasDeclaredValue(thresholdObject.minimum) ||
        hasDeclaredValue(thresholdObject.min) ||
        hasDeclaredValue(thresholdObject.lowerBound) ||
        hasDeclaredValue(thresholdObject.from)) &&
      minimum === null
    ) {
      findings.push(
        createFinding({
          code: RISK_FINDING_CODES.INVALID_THRESHOLD,
          type: RISK_FINDING_TYPES.INCONSISTENCY,
          severity: "high",
          definitionId,
          path: `risk.thresholds[${index}]`,
          message:
            "La soglia minima di rischio dichiarata non contiene un valore numerico valido.",
          details: {
            threshold: thresholdObject,
          },
        }),
      );
    }

    if (
      (hasDeclaredValue(thresholdObject.maximum) ||
        hasDeclaredValue(thresholdObject.max) ||
        hasDeclaredValue(thresholdObject.upperBound) ||
        hasDeclaredValue(thresholdObject.to)) &&
      maximum === null
    ) {
      findings.push(
        createFinding({
          code: RISK_FINDING_CODES.INVALID_THRESHOLD,
          type: RISK_FINDING_TYPES.INCONSISTENCY,
          severity: "high",
          definitionId,
          path: `risk.thresholds[${index}]`,
          message:
            "La soglia massima di rischio dichiarata non contiene un valore numerico valido.",
          details: {
            threshold: thresholdObject,
          },
        }),
      );
    }

    if (minimum !== null && maximum !== null && minimum > maximum) {
      findings.push(
        createFinding({
          code: RISK_FINDING_CODES.THRESHOLD_CONFLICT,
          type: RISK_FINDING_TYPES.CONFLICT,
          severity: "critical",
          definitionId,
          path: `risk.thresholds[${index}]`,
          message:
            "La soglia minima di rischio dichiarata è superiore alla soglia massima.",
          details: {
            minimum,
            maximum,
          },
        }),
      );
    }
  });
};

const evaluateToleranceAndAppetite = ({
  definitionId,
  risk,
  configurationRisk,
  policyRisk,
  findings,
}) => {
  const tolerance = normalizeNumericValue(
    getFirstDeclaredValue(
      [risk, configurationRisk],
      ["tolerance", "riskTolerance", "toleranceValue"],
    ),
  );

  const appetite = normalizeNumericValue(
    getFirstDeclaredValue(
      [risk, policyRisk, configurationRisk],
      ["appetite", "riskAppetite", "appetiteValue"],
    ),
  );

  const comparisonRule = normalizeToken(
    getFirstDeclaredValue(
      [policyRisk, configurationRisk],
      ["toleranceAppetiteRule", "appetiteToleranceRule"],
    ),
  );

  if (
    tolerance !== null &&
    appetite !== null &&
    comparisonRule === "tolerance-not-greater-than-appetite" &&
    tolerance > appetite
  ) {
    findings.push(
      createFinding({
        code: RISK_FINDING_CODES.TOLERANCE_APPETITE_CONFLICT,
        type: RISK_FINDING_TYPES.CONFLICT,
        severity: "critical",
        definitionId,
        path: "risk.tolerance",
        message:
          "La tolleranza al rischio dichiarata supera la propensione al rischio in violazione della regola dichiarata.",
        details: {
          tolerance,
          appetite,
          comparisonRule,
        },
      }),
    );
  }

  if (
    tolerance !== null &&
    appetite !== null &&
    comparisonRule === "tolerance-not-lower-than-appetite" &&
    tolerance < appetite
  ) {
    findings.push(
      createFinding({
        code: RISK_FINDING_CODES.TOLERANCE_APPETITE_CONFLICT,
        type: RISK_FINDING_TYPES.CONFLICT,
        severity: "critical",
        definitionId,
        path: "risk.tolerance",
        message:
          "La tolleranza al rischio dichiarata è inferiore alla propensione al rischio in violazione della regola dichiarata.",
        details: {
          tolerance,
          appetite,
          comparisonRule,
        },
      }),
    );
  }
};

const evaluateOwnershipAndAccountability = ({
  definitionId,
  risk,
  findings,
}) => {
  const owner = normalizeIdentifier(
    getFirstDeclaredValue(
      [risk],
      ["owner", "riskOwner", "ownership"],
    ),
  );

  const accountable = normalizeIdentifier(
    getFirstDeclaredValue(
      [risk],
      ["accountable", "riskAccountable", "accountability"],
    ),
  );

  const separationRequired =
    getFirstDeclaredValue(
      [risk],
      [
        "separationOfDutiesRequired",
        "ownershipAccountabilitySeparationRequired",
      ],
    ) === true;

  if (
    separationRequired &&
    owner &&
    accountable &&
    owner.toLowerCase() === accountable.toLowerCase()
  ) {
    findings.push(
      createFinding({
        code: RISK_FINDING_CODES.OWNERSHIP_ACCOUNTABILITY_CONFLICT,
        type: RISK_FINDING_TYPES.CONFLICT,
        severity: "high",
        definitionId,
        path: "risk.accountability",
        message:
          "Ownership e accountability del rischio coincidono nonostante sia dichiarata la separazione delle responsabilità.",
        details: {
          owner,
          accountable,
        },
      }),
    );
  }
};

const evaluateAcceptedRisk = ({
  definitionId,
  risk,
  findings,
}) => {
  const acceptedRisks = asArray(
    getFirstDeclaredValue(
      [risk],
      ["acceptedRisks", "riskAcceptances", "acceptedRisk"],
    ),
  );

  acceptedRisks.forEach((acceptedRisk, index) => {
    const acceptedRiskObject = asObject(acceptedRisk);
    const authority = getFirstDeclaredValue(
      [acceptedRiskObject],
      [
        "authority",
        "acceptanceAuthority",
        "approvedBy",
        "authorizedBy",
      ],
    );

    if (!hasDeclaredValue(authority)) {
      findings.push(
        createFinding({
          code: RISK_FINDING_CODES.ACCEPTANCE_AUTHORITY_MISSING,
          type: RISK_FINDING_TYPES.OMISSION,
          severity: "critical",
          definitionId,
          path: `risk.acceptedRisks[${index}].authority`,
          message:
            "Un rischio dichiarato come accettato non specifica l'autorità di accettazione.",
          details: {
            acceptedRiskIndex: index,
          },
        }),
      );
    }

    const acceptanceStatus = normalizeToken(
      getFirstDeclaredValue(
        [acceptedRiskObject],
        ["status", "acceptanceStatus"],
      ),
    );

    const authorityStatus = normalizeToken(
      getFirstDeclaredValue(
        [asObject(authority)],
        ["status", "authorizationStatus"],
      ),
    );

    if (
      acceptanceStatus === "accepted" &&
      authorityStatus === "unauthorized"
    ) {
      findings.push(
        createFinding({
          code: RISK_FINDING_CODES.ACCEPTANCE_AUTHORITY_CONFLICT,
          type: RISK_FINDING_TYPES.CONFLICT,
          severity: "critical",
          definitionId,
          path: `risk.acceptedRisks[${index}].authority`,
          message:
            "Il rischio risulta dichiarato come accettato da un'autorità dichiarata non autorizzata.",
          details: {
            acceptanceStatus,
            authorityStatus,
          },
        }),
      );
    }
  });
};

const evaluateExceptions = ({
  definitionId,
  risk,
  findings,
}) => {
  const exceptionGroups = [
    {
      key: "exceptions",
      aliases: ["exceptions", "riskExceptions"],
      code: RISK_FINDING_CODES.EXCEPTIONS_AUTHORITY_MISSING,
      label: "eccezione",
    },
    {
      key: "exclusions",
      aliases: ["exclusions", "riskExclusions"],
      code: RISK_FINDING_CODES.EXCLUSIONS_AUTHORITY_MISSING,
      label: "esclusione",
    },
    {
      key: "waivers",
      aliases: ["waivers", "derogations", "riskWaivers"],
      code: RISK_FINDING_CODES.WAIVERS_AUTHORITY_MISSING,
      label: "deroga",
    },
  ];

  exceptionGroups.forEach(({ key, aliases, code, label }) => {
    const declarations = asArray(
      getFirstDeclaredValue([risk], aliases),
    );

    declarations.forEach((declaration, index) => {
      const declarationObject = asObject(declaration);
      const authority = getFirstDeclaredValue(
        [declarationObject],
        [
          "authority",
          "approvalAuthority",
          "approvedBy",
          "authorizedBy",
        ],
      );

      if (!hasDeclaredValue(authority)) {
        findings.push(
          createFinding({
            code,
            type: RISK_FINDING_TYPES.OMISSION,
            severity: "high",
            definitionId,
            path: `risk.${key}[${index}].authority`,
            message: `La ${label} di rischio dichiarata non specifica la relativa autorità.`,
            details: {
              declarationIndex: index,
            },
          }),
        );
      }
    });
  });
};

const evaluateMitigationConsistency = ({
  definitionId,
  risk,
  findings,
}) => {
  const mitigationStatus = normalizeToken(
    getFirstDeclaredValue(
      [risk],
      ["mitigationStatus", "treatmentStatus"],
    ),
  );

  const residualRisk = getFirstDeclaredValue(
    [risk],
    ["residualRisk", "residualRisks", "residualAssessment"],
  );

  const residualRiskRequired =
    getFirstDeclaredValue(
      [risk],
      ["residualRiskRequired", "requireResidualRisk"],
    ) === true;

  if (
    residualRiskRequired &&
    ["completed", "implemented", "closed"].includes(mitigationStatus) &&
    !hasDeclaredValue(residualRisk)
  ) {
    findings.push(
      createFinding({
        code:
          RISK_FINDING_CODES.MITIGATION_RESIDUAL_RISK_INCONSISTENCY,
        type: RISK_FINDING_TYPES.INCONSISTENCY,
        severity: "high",
        definitionId,
        path: "risk.residualRisk",
        message:
          "La mitigazione risulta dichiarata come completata senza una valutazione dichiarativa del rischio residuo richiesta.",
        details: {
          mitigationStatus,
          residualRiskRequired,
        },
      }),
    );
  }
};

const evaluateDefinitionRisk = ({
  definition,
  definitionId,
  configurationRisk,
  policyRisk,
}) => {
  const findings = [];
  const risk = resolveDefinitionRisk(
    definition,
    { risk: configurationRisk },
    { risk: policyRisk },
  );

  const sources = [risk, configurationRisk, policyRisk];

  if (!hasDeclaredValue(risk)) {
    findings.push(
      createFinding({
        code: RISK_FINDING_CODES.REQUIREMENTS_MISSING,
        type: RISK_FINDING_TYPES.OMISSION,
        severity: "critical",
        definitionId,
        path: "risk",
        message:
          "La definizione Intelligence non presenta una configurazione dichiarativa di rischio.",
      }),
    );
  }

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["requirements", "riskRequirements"],
    code: RISK_FINDING_CODES.REQUIREMENTS_MISSING,
    definitionId,
    path: "risk.requirements",
    label: "Requisiti di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["criteria", "riskCriteria", "assessmentCriteria"],
    code: RISK_FINDING_CODES.CRITERIA_MISSING,
    definitionId,
    path: "risk.criteria",
    label: "Criteri di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["scopes", "scope", "riskScopes"],
    code: RISK_FINDING_CODES.SCOPES_MISSING,
    definitionId,
    path: "risk.scopes",
    label: "Ambiti di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["classifications", "classification", "riskClassifications"],
    code: RISK_FINDING_CODES.CLASSIFICATIONS_MISSING,
    definitionId,
    path: "risk.classifications",
    label: "Classificazioni di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["categories", "riskCategories"],
    code: RISK_FINDING_CODES.CATEGORIES_MISSING,
    definitionId,
    path: "risk.categories",
    label: "Categorie di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["sources", "riskSources"],
    code: RISK_FINDING_CODES.SOURCES_MISSING,
    definitionId,
    path: "risk.sources",
    label: "Fonti di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["scenarios", "riskScenarios"],
    code: RISK_FINDING_CODES.SCENARIOS_MISSING,
    definitionId,
    path: "risk.scenarios",
    label: "Scenari di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["factors", "riskFactors"],
    code: RISK_FINDING_CODES.FACTORS_MISSING,
    definitionId,
    path: "risk.factors",
    label: "Fattori di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["probabilityCriteria", "likelihoodCriteria", "probability"],
    code: RISK_FINDING_CODES.PROBABILITY_CRITERIA_MISSING,
    definitionId,
    path: "risk.probabilityCriteria",
    label: "Criteri dichiarativi di probabilità",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["impactCriteria", "impact"],
    code: RISK_FINDING_CODES.IMPACT_CRITERIA_MISSING,
    definitionId,
    path: "risk.impactCriteria",
    label: "Criteri dichiarativi di impatto",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["severityCriteria", "severity"],
    code: RISK_FINDING_CODES.SEVERITY_CRITERIA_MISSING,
    definitionId,
    path: "risk.severityCriteria",
    label: "Criteri dichiarativi di severità",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["priorityCriteria", "priority"],
    code: RISK_FINDING_CODES.PRIORITY_CRITERIA_MISSING,
    definitionId,
    path: "risk.priorityCriteria",
    label: "Criteri dichiarativi di priorità",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["thresholds", "riskThresholds"],
    code: RISK_FINDING_CODES.THRESHOLDS_MISSING,
    definitionId,
    path: "risk.thresholds",
    label: "Soglie di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["levels", "riskLevels", "level"],
    code: RISK_FINDING_CODES.LEVELS_MISSING,
    definitionId,
    path: "risk.levels",
    label: "Livelli di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["tolerances", "tolerance", "riskTolerance"],
    code: RISK_FINDING_CODES.TOLERANCES_MISSING,
    definitionId,
    path: "risk.tolerances",
    label: "Tolleranze di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["appetite", "riskAppetite"],
    code: RISK_FINDING_CODES.APPETITE_MISSING,
    definitionId,
    path: "risk.appetite",
    label: "Propensione al rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources: [risk],
    keys: ["owner", "ownership", "riskOwner"],
    code: RISK_FINDING_CODES.OWNERSHIP_MISSING,
    definitionId,
    path: "risk.owner",
    label: "Ownership di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources: [risk],
    keys: ["accountable", "accountability", "riskAccountable"],
    code: RISK_FINDING_CODES.ACCOUNTABILITY_MISSING,
    definitionId,
    path: "risk.accountability",
    label: "Accountability di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["authorities", "riskAuthorities"],
    code: RISK_FINDING_CODES.AUTHORITIES_MISSING,
    definitionId,
    path: "risk.authorities",
    label: "Autorità di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["responsibilities", "riskResponsibilities"],
    code: RISK_FINDING_CODES.RESPONSIBILITIES_MISSING,
    definitionId,
    path: "risk.responsibilities",
    label: "Responsabilità di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["controls", "riskControls"],
    code: RISK_FINDING_CODES.CONTROLS_MISSING,
    definitionId,
    path: "risk.controls",
    label: "Controlli di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["measures", "riskMeasures"],
    code: RISK_FINDING_CODES.MEASURES_MISSING,
    definitionId,
    path: "risk.measures",
    label: "Misure di rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["treatments", "riskTreatments"],
    code: RISK_FINDING_CODES.TREATMENTS_MISSING,
    definitionId,
    path: "risk.treatments",
    label: "Trattamenti del rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["mitigationStrategies", "mitigations", "strategies"],
    code: RISK_FINDING_CODES.MITIGATION_STRATEGIES_MISSING,
    definitionId,
    path: "risk.mitigationStrategies",
    label: "Strategie di mitigazione",
  });

  addRequiredDeclarationFinding({
    findings,
    sources: [risk],
    keys: ["residualRisk", "residualRisks", "residualAssessment"],
    code: RISK_FINDING_CODES.RESIDUAL_RISK_MISSING,
    definitionId,
    path: "risk.residualRisk",
    label: "Rischio residuo",
    severity: "medium",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["dependencies", "riskDependencies"],
    code: RISK_FINDING_CODES.DEPENDENCIES_MISSING,
    definitionId,
    path: "risk.dependencies",
    label: "Dipendenze di rischio",
    severity: "medium",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["assumptions", "riskAssumptions"],
    code: RISK_FINDING_CODES.ASSUMPTIONS_MISSING,
    definitionId,
    path: "risk.assumptions",
    label: "Assunzioni di rischio",
    severity: "medium",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["constraints", "riskConstraints"],
    code: RISK_FINDING_CODES.CONSTRAINTS_MISSING,
    definitionId,
    path: "risk.constraints",
    label: "Vincoli di rischio",
    severity: "medium",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["conditions", "riskConditions"],
    code: RISK_FINDING_CODES.CONDITIONS_MISSING,
    definitionId,
    path: "risk.conditions",
    label: "Condizioni di rischio",
    severity: "medium",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["reviewRules", "review", "riskReviewRules"],
    code: RISK_FINDING_CODES.REVIEW_RULES_MISSING,
    definitionId,
    path: "risk.reviewRules",
    label: "Regole di riesame del rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["escalationRules", "escalation", "riskEscalationRules"],
    code: RISK_FINDING_CODES.ESCALATION_RULES_MISSING,
    definitionId,
    path: "risk.escalationRules",
    label: "Regole di escalation del rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["attestationRules", "attestation", "riskAttestationRules"],
    code: RISK_FINDING_CODES.ATTESTATION_RULES_MISSING,
    definitionId,
    path: "risk.attestationRules",
    label: "Regole di attestazione del rischio",
  });

  addRequiredDeclarationFinding({
    findings,
    sources,
    keys: ["maintenanceRules", "maintenance", "riskMaintenanceRules"],
    code: RISK_FINDING_CODES.MAINTENANCE_RULES_MISSING,
    definitionId,
    path: "risk.maintenanceRules",
    label: "Regole di mantenimento del rischio",
  });

  evaluateRiskClassification({
    definitionId,
    risk,
    configurationRisk,
    policyRisk,
    findings,
  });

  evaluateRiskLevel({
    definitionId,
    risk,
    configurationRisk,
    policyRisk,
    findings,
  });

  evaluateThresholds({
    definitionId,
    risk,
    configurationRisk,
    policyRisk,
    findings,
  });

  evaluateToleranceAndAppetite({
    definitionId,
    risk,
    configurationRisk,
    policyRisk,
    findings,
  });

  evaluateOwnershipAndAccountability({
    definitionId,
    risk,
    findings,
  });

  evaluateAcceptedRisk({
    definitionId,
    risk,
    findings,
  });

  evaluateExceptions({
    definitionId,
    risk,
    findings,
  });

  evaluateMitigationConsistency({
    definitionId,
    risk,
    findings,
  });

  const sortedFindings = stableSort(findings, (finding) =>
    [
      finding.definitionId || "",
      finding.path,
      finding.code,
      finding.message,
    ].join("|"),
  );

  return {
    definitionId,
    status: sortedFindings.length === 0 ? "compliant" : "non-compliant",
    findingCount: sortedFindings.length,
    findings: sortedFindings,
  };
};

const buildSummary = (definitionAssessments, findings) => {
  const bySeverity = RISK_SEVERITY_ORDER.reduce(
    (summary, severity) => ({
      ...summary,
      [severity]: findings.filter(
        (finding) => finding.severity === severity,
      ).length,
    }),
    {},
  );

  const byType = Object.values(RISK_FINDING_TYPES).reduce(
    (summary, type) => ({
      ...summary,
      [type]: findings.filter((finding) => finding.type === type).length,
    }),
    {},
  );

  return {
    evaluatedDefinitions: definitionAssessments.length,
    compliantDefinitions: definitionAssessments.filter(
      (assessment) => assessment.status === "compliant",
    ).length,
    nonCompliantDefinitions: definitionAssessments.filter(
      (assessment) => assessment.status === "non-compliant",
    ).length,
    totalFindings: findings.length,
    findingsBySeverity: bySeverity,
    findingsByType: byType,
  };
};

/**
 * Valuta esclusivamente la configurazione dichiarativa di rischio delle
 * definizioni Intelligence ricevute attraverso metadata, configuration e policy.
 *
 * @param {Object} input
 * @param {Object} input.metadata
 * @param {Object} input.configuration
 * @param {Object} input.policy
 * @returns {Readonly<Object>} Enterprise Intelligence Risk Report immutable.
 */
export const AIEnterprisePipelineIntelligenceRiskStage = ({
  metadata = {},
  configuration = {},
  policy = {},
} = {}) => {
  const normalizedMetadata = asObject(metadata);
  const normalizedConfiguration = asObject(configuration);
  const normalizedPolicy = asObject(policy);

  const configurationScope = resolveStageConfiguration(
    normalizedConfiguration,
  );
  const policyScope = resolveStagePolicy(normalizedPolicy);

  const definitions = resolveDefinitions(
    normalizedMetadata,
    normalizedConfiguration,
    normalizedPolicy,
  );

  const globalFindings = [];

  if (definitions.length === 0) {
    globalFindings.push(
      createFinding({
        code: RISK_FINDING_CODES.DEFINITIONS_MISSING,
        type: RISK_FINDING_TYPES.OMISSION,
        severity: "critical",
        definitionId: null,
        path: "definitions",
        message:
          "Nessuna definizione Intelligence registrata è disponibile per la valutazione dichiarativa di rischio.",
      }),
    );
  }

  const validDefinitions = definitions
    .map((definition, index) => ({
      definition,
      index,
      normalizedDefinition: asObject(definition),
    }))
    .filter(({ definition, index }) => {
      if (isPlainObject(definition)) {
        return true;
      }

      globalFindings.push(
        createFinding({
          code: RISK_FINDING_CODES.INVALID_DEFINITION,
          type: RISK_FINDING_TYPES.INCONSISTENCY,
          severity: "critical",
          definitionId: `definition-${String(index + 1).padStart(4, "0")}`,
          path: `definitions[${index}]`,
          message:
            "La definizione Intelligence non presenta una struttura dichiarativa valida.",
          details: {
            receivedType: Array.isArray(definition)
              ? "array"
              : typeof definition,
          },
        }),
      );

      return false;
    });

  globalFindings.push(
    ...evaluateDuplicateIdentifiers(
      validDefinitions.map(
        ({ normalizedDefinition }) => normalizedDefinition,
      ),
    ),
  );

  const definitionAssessments = stableSort(
    validDefinitions.map(({ normalizedDefinition, index }) => {
      const definitionId = resolveDefinitionId(
        normalizedDefinition,
        index,
      );

      return evaluateDefinitionRisk({
        definition: normalizedDefinition,
        definitionId,
        configurationRisk: configurationScope.risk,
        policyRisk: policyScope.risk,
      });
    }),
    (assessment) => assessment.definitionId,
  );

  const findings = stableSort(
    [
      ...globalFindings,
      ...definitionAssessments.flatMap(
        (assessment) => assessment.findings,
      ),
    ],
    (finding) =>
      [
        finding.definitionId || "",
        finding.path,
        finding.code,
        finding.message,
      ].join("|"),
  );

  const summary = buildSummary(definitionAssessments, findings);

  const report = {
    reportType: REPORT_TYPE,
    stage: {
      id: STAGE_ID,
      name: STAGE_NAME,
      version: STAGE_VERSION,
      domain: "intelligence",
      responsibility: "declarative-risk-evaluation",
    },
    status: findings.length === 0 ? "compliant" : "non-compliant",
    deterministic: true,
    immutable: true,
    sideEffectFree: true,
    inputScope: {
      metadata: true,
      configuration: true,
      policy: true,
      runtimeData: false,
      metrics: false,
      logs: false,
      traces: false,
      externalSystems: false,
      kernel: false,
    },
    summary,
    definitionAssessments,
    findings,
  };

  return deepFreeze(report);
};

export default AIEnterprisePipelineIntelligenceRiskStage;