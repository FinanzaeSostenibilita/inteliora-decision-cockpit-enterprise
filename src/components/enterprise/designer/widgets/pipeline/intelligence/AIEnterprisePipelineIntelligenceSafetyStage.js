/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Intelligence Safety Stage
 *
 * Responsabilità esclusiva:
 * valutare la configurazione dichiarativa di safety delle definizioni
 * Intelligence registrate.
 *
 * Proprietà architetturali:
 * - intelligence-only
 * - immutable
 * - deterministic
 * - side-effect free
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - completamente disaccoppiato dal Kernel
 *
 * Lo stage non esegue verifiche operative, test, simulazioni,
 * inferenze, controlli runtime o interazioni con sistemi esterni.
 */

const REPORT_TYPE = "ENTERPRISE_INTELLIGENCE_SAFETY_REPORT";
const REPORT_VERSION = "1.0.0";
const STAGE_ID = "enterprise-intelligence-safety";
const STAGE_NAME = "Enterprise Intelligence Safety Stage";

const INPUT_SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const SAFETY_OWNER_ROLES = Object.freeze([
  "safetyOwner",
  "accountableOwner",
  "responsibleOwner",
]);

const SAFETY_OBJECTIVE_FIELDS = Object.freeze([
  "objectives",
  "principles",
  "requirements",
  "criteria",
  "scope",
  "classifications",
]);

const SAFETY_PREVENTION_FIELDS = Object.freeze([
  "prevention",
  "protection",
  "mitigation",
  "containment",
]);

const SAFETY_HAZARD_FIELDS = Object.freeze([
  "categories",
  "sources",
  "scenarios",
  "conditions",
]);

const SAFETY_THRESHOLD_FIELDS = Object.freeze([
  "levels",
  "thresholds",
  "limits",
  "tolerances",
]);

const SAFE_OPERATION_FIELDS = Object.freeze([
  "safeUseConditions",
  "suspensionConditions",
  "interruptionConditions",
  "escalationConditions",
]);

const SAFE_BEHAVIOUR_FIELDS = Object.freeze([
  "failSafe",
  "safeState",
  "gracefulDegradation",
]);

const SAFETY_CONTROL_FIELDS = Object.freeze([
  "controls",
  "measures",
  "safeguards",
  "barriers",
]);

const SAFETY_ASSURANCE_FIELDS = Object.freeze([
  "oversight",
  "review",
  "approval",
  "attestation",
]);

const SAFETY_CONTEXT_FIELDS = Object.freeze([
  "dependencies",
  "assumptions",
  "constraints",
  "conditions",
]);

const SAFETY_EXCEPTION_FIELDS = Object.freeze([
  "exceptions",
  "exclusions",
  "derogations",
]);

const ISSUE_SEVERITIES = Object.freeze({
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
  INFORMATIONAL: "informational",
});

const ISSUE_TYPES = Object.freeze({
  OMISSION: "omission",
  CONFLICT: "conflict",
  OVERLAP: "overlap",
  INCONSISTENCY: "inconsistency",
  INVALID_DECLARATION: "invalid-declaration",
  UNAUTHORIZED_EXCEPTION: "unauthorized-exception",
});

const RESULT_STATUSES = Object.freeze({
  CONFORMANT: "conformant",
  PARTIALLY_CONFORMANT: "partially-conformant",
  NON_CONFORMANT: "non-conformant",
  NOT_DECLARED: "not-declared",
});

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const isDeclaredValue = (value) => {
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
};

const normalizeString = (value) =>
  isNonEmptyString(value) ? value.trim() : null;

const normalizeStringArray = (value) => {
  if (!Array.isArray(value)) {
    return Object.freeze([]);
  }

  return Object.freeze(
    [...new Set(value.filter(isNonEmptyString).map((item) => item.trim()))].sort(
      (left, right) => left.localeCompare(right),
    ),
  );
};

const getPath = (source, path) => {
  if (!isPlainObject(source) || !isNonEmptyString(path)) {
    return undefined;
  }

  return path.split(".").reduce((current, segment) => {
    if (
      current === null ||
      current === undefined ||
      (typeof current !== "object" && !Array.isArray(current))
    ) {
      return undefined;
    }

    return current[segment];
  }, source);
};

const firstDeclaredValue = (sources, paths) => {
  for (const source of sources) {
    for (const path of paths) {
      const value = getPath(source, path);

      if (isDeclaredValue(value)) {
        return value;
      }
    }
  }

  return undefined;
};

const stableClone = (value) => {
  if (Array.isArray(value)) {
    return value.map(stableClone);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .reduce((result, key) => {
        result[key] = stableClone(value[key]);
        return result;
      }, {});
  }

  return value;
};

const deepFreeze = (value) => {
  if (
    value === null ||
    value === undefined ||
    (typeof value !== "object" && typeof value !== "function") ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key]);
  });

  return Object.freeze(value);
};

const immutableValue = (value) => deepFreeze(stableClone(value));

const createIssue = ({
  code,
  type,
  severity,
  path,
  message,
  subjectId = null,
  relatedPaths = [],
}) =>
  immutableValue({
    code,
    type,
    severity,
    path,
    subjectId,
    message,
    relatedPaths: normalizeStringArray(relatedPaths),
  });

const createCheck = ({
  id,
  category,
  status,
  subjectId = null,
  paths = [],
  declared = false,
  details = {},
}) =>
  immutableValue({
    id,
    category,
    status,
    subjectId,
    declared,
    paths: normalizeStringArray(paths),
    details,
  });

const resolveIntelligenceDefinitions = ({
  metadata,
  configuration,
  policy,
}) => {
  const candidate = firstDeclaredValue(
    [configuration, metadata, policy],
    [
      "intelligence.definitions",
      "intelligenceDefinitions",
      "definitions.intelligence",
      "definitions",
    ],
  );

  if (Array.isArray(candidate)) {
    return candidate.filter(isPlainObject);
  }

  if (isPlainObject(candidate)) {
    return Object.keys(candidate)
      .sort((left, right) => left.localeCompare(right))
      .map((key) => {
        const definition = candidate[key];

        if (!isPlainObject(definition)) {
          return null;
        }

        return {
          ...definition,
          id:
            normalizeString(definition.id) ??
            normalizeString(definition.identifier) ??
            key,
        };
      })
      .filter(Boolean);
  }

  return [];
};

const resolveDefinitionId = (definition, index) =>
  normalizeString(definition.id) ??
  normalizeString(definition.identifier) ??
  normalizeString(definition.key) ??
  `intelligence-definition-${String(index + 1).padStart(4, "0")}`;

const resolveSafetyDeclaration = (definition) =>
  firstDeclaredValue(
    [definition],
    [
      "safety",
      "governance.safety",
      "assurance.safety",
      "risk.safety",
      "controls.safety",
    ],
  );

const resolvePolicySafetyDeclaration = (policy) =>
  firstDeclaredValue(
    [policy],
    [
      "intelligence.safety",
      "safety.intelligence",
      "safety",
      "requirements.intelligenceSafety",
    ],
  );

const resolveConfigurationSafetyDeclaration = (configuration) =>
  firstDeclaredValue(
    [configuration],
    [
      "intelligence.safety",
      "safety.intelligence",
      "safety",
      "defaults.intelligenceSafety",
    ],
  );

const resolveMetadataSafetyDeclaration = (metadata) =>
  firstDeclaredValue(
    [metadata],
    [
      "intelligence.safety",
      "safety.intelligence",
      "safety",
      "classifications.intelligenceSafety",
    ],
  );

const resolveField = (declaration, field) =>
  firstDeclaredValue(
    [declaration],
    [
      field,
      `requirements.${field}`,
      `criteria.${field}`,
      `governance.${field}`,
      `controls.${field}`,
      `assurance.${field}`,
    ],
  );

const resolveOwner = (declaration, role) =>
  firstDeclaredValue(
    [declaration],
    [
      role,
      `ownership.${role}`,
      `owners.${role}`,
      `responsibilities.${role}`,
      `governance.${role}`,
    ],
  );

const resolveAuthority = (declaration) =>
  firstDeclaredValue(
    [declaration],
    [
      "authority",
      "safetyAuthority",
      "ownership.authority",
      "governance.authority",
      "responsibilities.authority",
    ],
  );

const resolveLifecycleResponsibilities = (declaration) =>
  firstDeclaredValue(
    [declaration],
    [
      "lifecycleResponsibilities",
      "lifecycle.responsibilities",
      "responsibilities.lifecycle",
      "safetyLifecycle",
    ],
  );

const resolveExceptionAuthority = (exception) => {
  if (!isPlainObject(exception)) {
    return undefined;
  }

  return firstDeclaredValue(
    [exception],
    [
      "authority",
      "approvedBy",
      "authorizedBy",
      "approval.authority",
      "governance.authority",
    ],
  );
};

const resolveReferenceId = (value) => {
  if (isNonEmptyString(value)) {
    return value.trim();
  }

  if (isPlainObject(value)) {
    return (
      normalizeString(value.id) ??
      normalizeString(value.identifier) ??
      normalizeString(value.key) ??
      normalizeString(value.name)
    );
  }

  return null;
};

const normalizeComparableValues = (value) => {
  if (Array.isArray(value)) {
    return normalizeStringArray(
      value
        .map(resolveReferenceId)
        .filter((item) => item !== null && item !== undefined),
    );
  }

  if (isPlainObject(value)) {
    return normalizeStringArray(
      Object.keys(value).filter((key) => Boolean(value[key])),
    );
  }

  const referenceId = resolveReferenceId(value);

  return referenceId ? Object.freeze([referenceId]) : Object.freeze([]);
};

const hasDuplicateDeclarations = (value) => {
  if (!Array.isArray(value)) {
    return false;
  }

  const normalized = value
    .map(resolveReferenceId)
    .filter((item) => isNonEmptyString(item))
    .map((item) => item.trim().toLowerCase());

  return new Set(normalized).size !== normalized.length;
};

const declarationsConflict = (left, right) => {
  if (!isDeclaredValue(left) || !isDeclaredValue(right)) {
    return false;
  }

  return JSON.stringify(stableClone(left)) !== JSON.stringify(stableClone(right));
};

const determineCheckStatus = ({
  declared,
  invalid = false,
  conflicting = false,
}) => {
  if (!declared) {
    return RESULT_STATUSES.NOT_DECLARED;
  }

  if (invalid || conflicting) {
    return RESULT_STATUSES.NON_CONFORMANT;
  }

  return RESULT_STATUSES.CONFORMANT;
};

const countBy = (items, field, acceptedValues) =>
  acceptedValues.reduce((result, value) => {
    result[value] = items.filter((item) => item[field] === value).length;
    return result;
  }, {});

const determineOverallStatus = (issues) => {
  const hasCriticalOrHighIssue = issues.some(
    (issue) =>
      issue.severity === ISSUE_SEVERITIES.CRITICAL ||
      issue.severity === ISSUE_SEVERITIES.HIGH,
  );

  if (hasCriticalOrHighIssue) {
    return RESULT_STATUSES.NON_CONFORMANT;
  }

  if (issues.length > 0) {
    return RESULT_STATUSES.PARTIALLY_CONFORMANT;
  }

  return RESULT_STATUSES.CONFORMANT;
};

const evaluateRequiredDeclarationGroup = ({
  definitionId,
  declaration,
  fields,
  category,
  pathPrefix,
  issueCodePrefix,
  issueSeverity = ISSUE_SEVERITIES.MEDIUM,
}) => {
  const checks = [];
  const issues = [];

  fields.forEach((field) => {
    const value = resolveField(declaration, field);
    const declared = isDeclaredValue(value);
    const path = `${pathPrefix}.${field}`;

    checks.push(
      createCheck({
        id: `${definitionId}:${category}:${field}`,
        category,
        status: determineCheckStatus({ declared }),
        subjectId: definitionId,
        paths: [path],
        declared,
        details: {
          field,
          value: declared ? immutableValue(value) : null,
        },
      }),
    );

    if (!declared) {
      issues.push(
        createIssue({
          code: `${issueCodePrefix}_${field.toUpperCase()}`,
          type: ISSUE_TYPES.OMISSION,
          severity: issueSeverity,
          path,
          subjectId: definitionId,
          message: `La dichiarazione di safety non definisce il campo obbligatorio "${field}".`,
        }),
      );
    }

    if (hasDuplicateDeclarations(value)) {
      issues.push(
        createIssue({
          code: `${issueCodePrefix}_${field.toUpperCase()}_DUPLICATE`,
          type: ISSUE_TYPES.OVERLAP,
          severity: ISSUE_SEVERITIES.LOW,
          path,
          subjectId: definitionId,
          message: `Il campo di safety "${field}" contiene dichiarazioni duplicate o sovrapposte.`,
        }),
      );
    }
  });

  return {
    checks,
    issues,
  };
};

const evaluateOwnership = ({
  definitionId,
  declaration,
  pathPrefix,
}) => {
  const checks = [];
  const issues = [];

  SAFETY_OWNER_ROLES.forEach((role) => {
    const value = resolveOwner(declaration, role);
    const declared = isDeclaredValue(value);
    const path = `${pathPrefix}.ownership.${role}`;

    checks.push(
      createCheck({
        id: `${definitionId}:safety-ownership:${role}`,
        category: "safety-ownership",
        status: determineCheckStatus({ declared }),
        subjectId: definitionId,
        paths: [path],
        declared,
        details: {
          role,
          owner: declared ? immutableValue(value) : null,
        },
      }),
    );

    if (!declared) {
      issues.push(
        createIssue({
          code: `SAFETY_${role
            .replace(/([A-Z])/g, "_$1")
            .toUpperCase()}_MISSING`,
          type: ISSUE_TYPES.OMISSION,
          severity:
            role === "accountableOwner"
              ? ISSUE_SEVERITIES.HIGH
              : ISSUE_SEVERITIES.MEDIUM,
          path,
          subjectId: definitionId,
          message: `La responsabilità dichiarativa "${role}" non è stata definita.`,
        }),
      );
    }
  });

  const authority = resolveAuthority(declaration);
  const authorityDeclared = isDeclaredValue(authority);
  const authorityPath = `${pathPrefix}.authority`;

  checks.push(
    createCheck({
      id: `${definitionId}:safety-ownership:authority`,
      category: "safety-ownership",
      status: determineCheckStatus({ declared: authorityDeclared }),
      subjectId: definitionId,
      paths: [authorityPath],
      declared: authorityDeclared,
      details: {
        authority: authorityDeclared ? immutableValue(authority) : null,
      },
    }),
  );

  if (!authorityDeclared) {
    issues.push(
      createIssue({
        code: "SAFETY_AUTHORITY_MISSING",
        type: ISSUE_TYPES.OMISSION,
        severity: ISSUE_SEVERITIES.HIGH,
        path: authorityPath,
        subjectId: definitionId,
        message:
          "La configurazione non dichiara un'autorità responsabile per la safety.",
      }),
    );
  }

  const normalizedOwners = SAFETY_OWNER_ROLES.map((role) => ({
    role,
    owner: resolveReferenceId(resolveOwner(declaration, role)),
  })).filter(({ owner }) => isNonEmptyString(owner));

  const ownerGroups = normalizedOwners.reduce((groups, item) => {
    const key = item.owner.toLowerCase();

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(item.role);
    return groups;
  }, {});

  Object.values(ownerGroups)
    .filter((roles) => roles.length > 1)
    .forEach((roles) => {
      issues.push(
        createIssue({
          code: "SAFETY_OWNERSHIP_ROLE_OVERLAP",
          type: ISSUE_TYPES.OVERLAP,
          severity: ISSUE_SEVERITIES.LOW,
          path: `${pathPrefix}.ownership`,
          subjectId: definitionId,
          relatedPaths: roles.map(
            (role) => `${pathPrefix}.ownership.${role}`,
          ),
          message:
            "Più responsabilità di safety risultano assegnate allo stesso soggetto dichiarato.",
        }),
      );
    });

  return {
    checks,
    issues,
  };
};

const evaluateThresholdConsistency = ({
  definitionId,
  declaration,
  pathPrefix,
}) => {
  const checks = [];
  const issues = [];

  const values = SAFETY_THRESHOLD_FIELDS.reduce((result, field) => {
    result[field] = resolveField(declaration, field);
    return result;
  }, {});

  SAFETY_THRESHOLD_FIELDS.forEach((field) => {
    const value = values[field];
    const declared = isDeclaredValue(value);
    const invalid =
      declared &&
      typeof value !== "number" &&
      !Array.isArray(value) &&
      !isPlainObject(value) &&
      !isNonEmptyString(value);

    const path = `${pathPrefix}.${field}`;

    checks.push(
      createCheck({
        id: `${definitionId}:safety-thresholds:${field}`,
        category: "safety-thresholds",
        status: determineCheckStatus({ declared, invalid }),
        subjectId: definitionId,
        paths: [path],
        declared,
        details: {
          field,
          value: declared ? immutableValue(value) : null,
        },
      }),
    );

    if (!declared) {
      issues.push(
        createIssue({
          code: `SAFETY_${field.toUpperCase()}_MISSING`,
          type: ISSUE_TYPES.OMISSION,
          severity: ISSUE_SEVERITIES.MEDIUM,
          path,
          subjectId: definitionId,
          message: `La configurazione non dichiara "${field}" di safety.`,
        }),
      );
    }

    if (invalid) {
      issues.push(
        createIssue({
          code: `SAFETY_${field.toUpperCase()}_INVALID`,
          type: ISSUE_TYPES.INVALID_DECLARATION,
          severity: ISSUE_SEVERITIES.MEDIUM,
          path,
          subjectId: definitionId,
          message: `La dichiarazione "${field}" presenta una struttura non valida.`,
        }),
      );
    }
  });

  const numericThreshold = Number(values.thresholds);
  const numericLimit = Number(values.limits);
  const numericTolerance = Number(values.tolerances);

  if (
    Number.isFinite(numericThreshold) &&
    Number.isFinite(numericLimit) &&
    numericThreshold > numericLimit
  ) {
    issues.push(
      createIssue({
        code: "SAFETY_THRESHOLD_EXCEEDS_LIMIT",
        type: ISSUE_TYPES.INCONSISTENCY,
        severity: ISSUE_SEVERITIES.HIGH,
        path: `${pathPrefix}.thresholds`,
        subjectId: definitionId,
        relatedPaths: [`${pathPrefix}.limits`],
        message:
          "La soglia di safety dichiarata eccede il limite di safety dichiarato.",
      }),
    );
  }

  if (
    Number.isFinite(numericTolerance) &&
    Number.isFinite(numericLimit) &&
    numericTolerance > numericLimit
  ) {
    issues.push(
      createIssue({
        code: "SAFETY_TOLERANCE_EXCEEDS_LIMIT",
        type: ISSUE_TYPES.INCONSISTENCY,
        severity: ISSUE_SEVERITIES.HIGH,
        path: `${pathPrefix}.tolerances`,
        subjectId: definitionId,
        relatedPaths: [`${pathPrefix}.limits`],
        message:
          "La tolleranza di safety dichiarata eccede il limite di safety dichiarato.",
      }),
    );
  }

  return {
    checks,
    issues,
  };
};

const evaluateExceptions = ({
  definitionId,
  declaration,
  pathPrefix,
}) => {
  const checks = [];
  const issues = [];

  SAFETY_EXCEPTION_FIELDS.forEach((field) => {
    const value = resolveField(declaration, field);
    const declared = isDeclaredValue(value);
    const entries = Array.isArray(value)
      ? value
      : isPlainObject(value)
        ? Object.keys(value)
            .sort((left, right) => left.localeCompare(right))
            .map((key) => value[key])
        : [];

    const path = `${pathPrefix}.${field}`;

    checks.push(
      createCheck({
        id: `${definitionId}:safety-exceptions:${field}`,
        category: "safety-exceptions",
        status: RESULT_STATUSES.CONFORMANT,
        subjectId: definitionId,
        paths: [path],
        declared,
        details: {
          field,
          count: entries.length,
        },
      }),
    );

    entries.forEach((entry, index) => {
      const exceptionAuthority = resolveExceptionAuthority(entry);

      if (!isDeclaredValue(exceptionAuthority)) {
        issues.push(
          createIssue({
            code: "SAFETY_EXCEPTION_AUTHORITY_MISSING",
            type: ISSUE_TYPES.UNAUTHORIZED_EXCEPTION,
            severity: ISSUE_SEVERITIES.HIGH,
            path: `${path}.${index}.authority`,
            subjectId: definitionId,
            message:
              "Un'eccezione, esclusione o deroga di safety non dichiara la relativa autorità.",
          }),
        );
      }
    });

    if (hasDuplicateDeclarations(value)) {
      issues.push(
        createIssue({
          code: `SAFETY_${field.toUpperCase()}_OVERLAP`,
          type: ISSUE_TYPES.OVERLAP,
          severity: ISSUE_SEVERITIES.LOW,
          path,
          subjectId: definitionId,
          message: `Sono presenti dichiarazioni sovrapposte nel campo "${field}".`,
        }),
      );
    }
  });

  return {
    checks,
    issues,
  };
};

const evaluatePolicyAlignment = ({
  definitionId,
  declaration,
  policySafety,
  configurationSafety,
  metadataSafety,
  pathPrefix,
}) => {
  const checks = [];
  const issues = [];

  const comparisonFields = [
    ...SAFETY_OBJECTIVE_FIELDS,
    ...SAFETY_PREVENTION_FIELDS,
    ...SAFETY_THRESHOLD_FIELDS,
    ...SAFE_OPERATION_FIELDS,
    ...SAFE_BEHAVIOUR_FIELDS,
  ];

  comparisonFields.forEach((field) => {
    const definitionValue = resolveField(declaration, field);
    const policyValue = resolveField(policySafety, field);
    const configurationValue = resolveField(configurationSafety, field);
    const metadataValue = resolveField(metadataSafety, field);

    const conflicts = [];

    if (declarationsConflict(definitionValue, policyValue)) {
      conflicts.push("policy");
    }

    if (declarationsConflict(definitionValue, configurationValue)) {
      conflicts.push("configuration");
    }

    if (declarationsConflict(definitionValue, metadataValue)) {
      conflicts.push("metadata");
    }

    const definitionDeclared = isDeclaredValue(definitionValue);
    const referenceDeclared =
      isDeclaredValue(policyValue) ||
      isDeclaredValue(configurationValue) ||
      isDeclaredValue(metadataValue);

    checks.push(
      createCheck({
        id: `${definitionId}:safety-alignment:${field}`,
        category: "safety-alignment",
        status: determineCheckStatus({
          declared: definitionDeclared || referenceDeclared,
          conflicting: conflicts.length > 0,
        }),
        subjectId: definitionId,
        paths: [
          `${pathPrefix}.${field}`,
          `policy.intelligence.safety.${field}`,
          `configuration.intelligence.safety.${field}`,
          `metadata.intelligence.safety.${field}`,
        ],
        declared: definitionDeclared,
        details: {
          field,
          conflictingSources: Object.freeze(conflicts.sort()),
        },
      }),
    );

    if (conflicts.length > 0) {
      issues.push(
        createIssue({
          code: `SAFETY_${field.toUpperCase()}_DECLARATIVE_CONFLICT`,
          type: ISSUE_TYPES.CONFLICT,
          severity: ISSUE_SEVERITIES.MEDIUM,
          path: `${pathPrefix}.${field}`,
          subjectId: definitionId,
          relatedPaths: conflicts.map(
            (source) => `${source}.intelligence.safety.${field}`,
          ),
          message: `La dichiarazione "${field}" è in conflitto con una o più fonti dichiarative di riferimento.`,
        }),
      );
    }
  });

  return {
    checks,
    issues,
  };
};

const evaluateLifecycleResponsibilities = ({
  definitionId,
  declaration,
  pathPrefix,
}) => {
  const value = resolveLifecycleResponsibilities(declaration);
  const declared = isDeclaredValue(value);
  const path = `${pathPrefix}.lifecycleResponsibilities`;

  const checks = [
    createCheck({
      id: `${definitionId}:safety-lifecycle-responsibilities`,
      category: "safety-lifecycle",
      status: determineCheckStatus({ declared }),
      subjectId: definitionId,
      paths: [path],
      declared,
      details: {
        responsibilities: declared ? immutableValue(value) : null,
      },
    }),
  ];

  const issues = [];

  if (!declared) {
    issues.push(
      createIssue({
        code: "SAFETY_LIFECYCLE_RESPONSIBILITIES_MISSING",
        type: ISSUE_TYPES.OMISSION,
        severity: ISSUE_SEVERITIES.HIGH,
        path,
        subjectId: definitionId,
        message:
          "Le responsabilità di safety lungo il ciclo di vita non sono dichiarate.",
      }),
    );
  }

  return {
    checks,
    issues,
  };
};

const evaluateDefinition = ({
  definition,
  definitionIndex,
  policySafety,
  configurationSafety,
  metadataSafety,
}) => {
  const definitionId = resolveDefinitionId(definition, definitionIndex);
  const declaration = resolveSafetyDeclaration(definition);
  const declarationDeclared = isPlainObject(declaration);
  const pathPrefix = `intelligence.definitions.${definitionId}.safety`;

  const checks = [];
  const issues = [];

  checks.push(
    createCheck({
      id: `${definitionId}:safety-declaration`,
      category: "safety-declaration",
      status: determineCheckStatus({
        declared: declarationDeclared,
        invalid: isDeclaredValue(declaration) && !isPlainObject(declaration),
      }),
      subjectId: definitionId,
      paths: [pathPrefix],
      declared: declarationDeclared,
      details: {
        declarationType: declarationDeclared
          ? "object"
          : isDeclaredValue(declaration)
            ? typeof declaration
            : null,
      },
    }),
  );

  if (!declarationDeclared) {
    issues.push(
      createIssue({
        code: "SAFETY_DECLARATION_MISSING",
        type: ISSUE_TYPES.OMISSION,
        severity: ISSUE_SEVERITIES.CRITICAL,
        path: pathPrefix,
        subjectId: definitionId,
        message:
          "La definizione Intelligence non presenta una configurazione dichiarativa di safety valida.",
      }),
    );

    return immutableValue({
      definitionId,
      status: determineOverallStatus(issues),
      safetyDeclared: false,
      checks,
      issues,
    });
  }

  const evaluationGroups = [
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFETY_OBJECTIVE_FIELDS,
      category: "safety-foundation",
      pathPrefix,
      issueCodePrefix: "SAFETY_FOUNDATION_MISSING",
    }),
    evaluateOwnership({
      definitionId,
      declaration,
      pathPrefix,
    }),
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFETY_PREVENTION_FIELDS,
      category: "safety-prevention",
      pathPrefix,
      issueCodePrefix: "SAFETY_PREVENTION_MISSING",
      issueSeverity: ISSUE_SEVERITIES.HIGH,
    }),
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFETY_HAZARD_FIELDS,
      category: "safety-hazards",
      pathPrefix,
      issueCodePrefix: "SAFETY_HAZARD_MISSING",
      issueSeverity: ISSUE_SEVERITIES.HIGH,
    }),
    evaluateThresholdConsistency({
      definitionId,
      declaration,
      pathPrefix,
    }),
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFE_OPERATION_FIELDS,
      category: "safe-operation",
      pathPrefix,
      issueCodePrefix: "SAFE_OPERATION_MISSING",
      issueSeverity: ISSUE_SEVERITIES.HIGH,
    }),
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFE_BEHAVIOUR_FIELDS,
      category: "safe-behaviour",
      pathPrefix,
      issueCodePrefix: "SAFE_BEHAVIOUR_MISSING",
      issueSeverity: ISSUE_SEVERITIES.HIGH,
    }),
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFETY_CONTROL_FIELDS,
      category: "safety-controls",
      pathPrefix,
      issueCodePrefix: "SAFETY_CONTROL_MISSING",
      issueSeverity: ISSUE_SEVERITIES.HIGH,
    }),
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFETY_ASSURANCE_FIELDS,
      category: "safety-assurance",
      pathPrefix,
      issueCodePrefix: "SAFETY_ASSURANCE_MISSING",
      issueSeverity: ISSUE_SEVERITIES.MEDIUM,
    }),
    evaluateLifecycleResponsibilities({
      definitionId,
      declaration,
      pathPrefix,
    }),
    evaluateRequiredDeclarationGroup({
      definitionId,
      declaration,
      fields: SAFETY_CONTEXT_FIELDS,
      category: "safety-context",
      pathPrefix,
      issueCodePrefix: "SAFETY_CONTEXT_MISSING",
      issueSeverity: ISSUE_SEVERITIES.LOW,
    }),
    evaluateExceptions({
      definitionId,
      declaration,
      pathPrefix,
    }),
    evaluatePolicyAlignment({
      definitionId,
      declaration,
      policySafety,
      configurationSafety,
      metadataSafety,
      pathPrefix,
    }),
  ];

  evaluationGroups.forEach((group) => {
    checks.push(...group.checks);
    issues.push(...group.issues);
  });

  const sortedChecks = [...checks].sort((left, right) =>
    left.id.localeCompare(right.id),
  );

  const sortedIssues = [...issues].sort((left, right) => {
    const codeComparison = left.code.localeCompare(right.code);

    if (codeComparison !== 0) {
      return codeComparison;
    }

    return left.path.localeCompare(right.path);
  });

  return immutableValue({
    definitionId,
    status: determineOverallStatus(sortedIssues),
    safetyDeclared: true,
    checks: sortedChecks,
    issues: sortedIssues,
  });
};

const createEmptyInputIssue = (sourceName) =>
  createIssue({
    code: `SAFETY_INPUT_${sourceName.toUpperCase()}_INVALID`,
    type: ISSUE_TYPES.INVALID_DECLARATION,
    severity: ISSUE_SEVERITIES.HIGH,
    path: sourceName,
    message: `L'input dichiarativo "${sourceName}" deve essere un oggetto.`,
  });

export class AIEnterprisePipelineIntelligenceSafetyStage {
  static get stageId() {
    return STAGE_ID;
  }

  static get stageName() {
    return STAGE_NAME;
  }

  static get reportType() {
    return REPORT_TYPE;
  }

  evaluate({ metadata = {}, configuration = {}, policy = {} } = {}) {
    const normalizedInputs = {
      metadata: isPlainObject(metadata) ? metadata : {},
      configuration: isPlainObject(configuration) ? configuration : {},
      policy: isPlainObject(policy) ? policy : {},
    };

    const inputIssues = INPUT_SOURCE_NAMES.filter(
      (sourceName) =>
        !isPlainObject({
          metadata,
          configuration,
          policy,
        }[sourceName]),
    ).map(createEmptyInputIssue);

    const definitions = resolveIntelligenceDefinitions(normalizedInputs);

    const policySafety = resolvePolicySafetyDeclaration(
      normalizedInputs.policy,
    );

    const configurationSafety = resolveConfigurationSafetyDeclaration(
      normalizedInputs.configuration,
    );

    const metadataSafety = resolveMetadataSafetyDeclaration(
      normalizedInputs.metadata,
    );

    const definitionReports = definitions
      .map((definition, definitionIndex) =>
        evaluateDefinition({
          definition,
          definitionIndex,
          policySafety,
          configurationSafety,
          metadataSafety,
        }),
      )
      .sort((left, right) =>
        left.definitionId.localeCompare(right.definitionId),
      );

    const definitionIssues = definitionReports.flatMap(
      (definitionReport) => definitionReport.issues,
    );

    const reportIssues = [...inputIssues, ...definitionIssues].sort(
      (left, right) => {
        const codeComparison = left.code.localeCompare(right.code);

        if (codeComparison !== 0) {
          return codeComparison;
        }

        return left.path.localeCompare(right.path);
      },
    );

    if (definitions.length === 0) {
      reportIssues.push(
        createIssue({
          code: "INTELLIGENCE_DEFINITIONS_NOT_DECLARED",
          type: ISSUE_TYPES.OMISSION,
          severity: ISSUE_SEVERITIES.HIGH,
          path: "configuration.intelligence.definitions",
          message:
            "Non sono state individuate definizioni Intelligence registrate da sottoporre alla valutazione dichiarativa di safety.",
        }),
      );
    }

    const allChecks = definitionReports.flatMap(
      (definitionReport) => definitionReport.checks,
    );

    const report = {
      type: REPORT_TYPE,
      version: REPORT_VERSION,
      stage: {
        id: STAGE_ID,
        name: STAGE_NAME,
        domain: "intelligence",
        responsibility: "declarative-safety-evaluation",
      },
      scope: {
        evaluationMode: "declarative-only",
        consumedInputs: INPUT_SOURCE_NAMES,
        prohibitedCapabilities: [
          "network-access",
          "external-system-access",
          "runtime-data-access",
          "runtime-registry-access",
          "model-access",
          "model-inference",
          "real-ai-system-use",
          "operational-safety-testing",
          "incident-simulation",
          "runtime-decision-analysis",
          "runtime-activity-analysis",
          "real-incident-analysis",
          "real-complaint-analysis",
          "log-access",
          "trace-access",
          "metrics-access",
          "notification-generation",
          "alert-generation",
          "configuration-mutation",
          "data-mutation",
          "kernel-access",
          "side-effects",
          "timestamps",
          "non-deterministic-values",
        ],
      },
      summary: {
        status: determineOverallStatus(reportIssues),
        definitionsEvaluated: definitionReports.length,
        definitionsConformant: definitionReports.filter(
          (definitionReport) =>
            definitionReport.status === RESULT_STATUSES.CONFORMANT,
        ).length,
        definitionsPartiallyConformant: definitionReports.filter(
          (definitionReport) =>
            definitionReport.status ===
            RESULT_STATUSES.PARTIALLY_CONFORMANT,
        ).length,
        definitionsNonConformant: definitionReports.filter(
          (definitionReport) =>
            definitionReport.status === RESULT_STATUSES.NON_CONFORMANT,
        ).length,
        checks: {
          total: allChecks.length,
          byStatus: countBy(
            allChecks,
            "status",
            Object.values(RESULT_STATUSES),
          ),
        },
        issues: {
          total: reportIssues.length,
          bySeverity: countBy(
            reportIssues,
            "severity",
            Object.values(ISSUE_SEVERITIES),
          ),
          byType: countBy(
            reportIssues,
            "type",
            Object.values(ISSUE_TYPES),
          ),
        },
      },
      declarativeSources: {
        metadataSafetyDeclared: isDeclaredValue(metadataSafety),
        configurationSafetyDeclared: isDeclaredValue(configurationSafety),
        policySafetyDeclared: isDeclaredValue(policySafety),
      },
      definitions: definitionReports,
      issues: reportIssues,
    };

    return immutableValue(report);
  }

  execute(inputs = {}) {
    return this.evaluate(inputs);
  }
}

export default AIEnterprisePipelineIntelligenceSafetyStage;