/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AI Enterprise Pipeline Intelligence Security Stage
 *
 * Responsabilità:
 * valuta esclusivamente la configurazione dichiarativa di sicurezza delle
 * definizioni Intelligence registrate e produce un unico Enterprise
 * Intelligence Security Report immutable.
 *
 * Caratteristiche architetturali:
 * - intelligence-only
 * - immutable
 * - deterministic
 * - side-effect free
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - completamente disaccoppiato dal Kernel
 */

const INTELLIGENCE_SECURITY_STAGE_ID =
  "ai-enterprise-pipeline-intelligence-security-stage";

const INTELLIGENCE_SECURITY_STAGE_TYPE = "intelligence-security";

const INTELLIGENCE_SECURITY_REPORT_TYPE =
  "enterprise-intelligence-security-report";

const SECURITY_SEVERITY = Object.freeze({
  ERROR: "error",
  WARNING: "warning",
  INFORMATION: "information",
});

const SECURITY_STATUS = Object.freeze({
  COMPLIANT: "compliant",
  PARTIALLY_COMPLIANT: "partially-compliant",
  NON_COMPLIANT: "non-compliant",
  NOT_DECLARED: "not-declared",
});

const SECURITY_CHECK_CATEGORY = Object.freeze({
  REQUIREMENTS: "security-requirements",
  SCOPE: "security-scope",
  CLASSIFICATION: "security-classification",
  ASSETS: "protected-assets",
  OWNERSHIP: "security-ownership",
  ACCESS: "access-control",
  AUTHORIZATION: "authorization",
  SEGREGATION: "segregation-of-duties",
  LEAST_PRIVILEGE: "least-privilege",
  PROTECTION: "protection-domains",
  CONTROLS: "security-controls",
  CONFIDENTIALITY: "confidentiality",
  INTEGRITY: "integrity",
  AVAILABILITY: "availability",
  DEPENDENCIES: "security-dependencies",
  ASSUMPTIONS: "security-assumptions",
  CONSTRAINTS: "security-constraints",
  CONDITIONS: "security-conditions",
  EXCEPTIONS: "security-exceptions",
  REVIEW: "security-review",
  ESCALATION: "security-escalation",
  ATTESTATION: "security-attestation",
  MAINTENANCE: "security-maintenance",
  CONSISTENCY: "security-consistency",
});

const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const asObject = (value) => (isPlainObject(value) ? value : EMPTY_OBJECT);

const asArray = (value) => (Array.isArray(value) ? value : EMPTY_ARRAY);

const asTrimmedString = (value) =>
  typeof value === "string" ? value.trim() : "";

const hasMeaningfulValue = (value) => {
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

const uniqueSortedStrings = (values) =>
  Object.freeze(
    [...new Set(asArray(values).map(asTrimmedString).filter(Boolean))].sort(
      (left, right) => left.localeCompare(right),
    ),
  );

const stableCompare = (left, right) =>
  JSON.stringify(left).localeCompare(JSON.stringify(right));

const deepFreeze = (value, visited = new WeakSet()) => {
  if (value === null || typeof value !== "object") {
    return value;
  }

  if (visited.has(value)) {
    return value;
  }

  visited.add(value);

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName], visited);
  });

  return Object.freeze(value);
};

const cloneDeterministically = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministically);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .reduce((result, key) => {
        result[key] = cloneDeterministically(value[key]);
        return result;
      }, {});
  }

  return value;
};

const selectFirstDeclaredValue = (...values) =>
  values.find(hasMeaningfulValue);

const readSecurityDeclaration = ({ metadata, configuration, policy }) => {
  const metadataObject = asObject(metadata);
  const configurationObject = asObject(configuration);
  const policyObject = asObject(policy);

  return asObject(
    selectFirstDeclaredValue(
      configurationObject.security,
      configurationObject.intelligenceSecurity,
      asObject(configurationObject.intelligence).security,
      policyObject.security,
      policyObject.intelligenceSecurity,
      asObject(policyObject.intelligence).security,
      metadataObject.security,
      metadataObject.intelligenceSecurity,
      asObject(metadataObject.intelligence).security,
    ),
  );
};

const readRegisteredDefinitions = ({ metadata, configuration, policy }) => {
  const metadataObject = asObject(metadata);
  const configurationObject = asObject(configuration);
  const policyObject = asObject(policy);

  const candidateDefinitions = selectFirstDeclaredValue(
    configurationObject.definitions,
    configurationObject.intelligenceDefinitions,
    asObject(configurationObject.intelligence).definitions,
    metadataObject.definitions,
    metadataObject.intelligenceDefinitions,
    asObject(metadataObject.intelligence).definitions,
    policyObject.definitions,
    policyObject.intelligenceDefinitions,
    asObject(policyObject.intelligence).definitions,
  );

  return asArray(candidateDefinitions);
};

const resolveDefinitionIdentifier = (definition, index) => {
  const definitionObject = asObject(definition);

  return (
    asTrimmedString(definitionObject.id) ||
    asTrimmedString(definitionObject.identifier) ||
    asTrimmedString(definitionObject.key) ||
    asTrimmedString(definitionObject.name) ||
    `intelligence-definition-${String(index + 1).padStart(4, "0")}`
  );
};

const resolveDefinitionSecurity = (definition) => {
  const definitionObject = asObject(definition);

  return asObject(
    selectFirstDeclaredValue(
      definitionObject.security,
      definitionObject.securityConfiguration,
      asObject(definitionObject.configuration).security,
      asObject(definitionObject.policy).security,
      asObject(definitionObject.metadata).security,
    ),
  );
};

const createFinding = ({
  code,
  category,
  severity,
  message,
  path,
  definitionId = null,
  expected = null,
  actual = null,
}) =>
  deepFreeze({
    code,
    category,
    severity,
    message,
    path,
    definitionId,
    expected: cloneDeterministically(expected),
    actual: cloneDeterministically(actual),
  });

const appendRequiredDeclarationFinding = ({
  findings,
  declaration,
  propertyNames,
  code,
  category,
  message,
  path,
  definitionId = null,
}) => {
  const declaredValue = propertyNames
    .map((propertyName) => declaration[propertyName])
    .find(hasMeaningfulValue);

  if (!hasMeaningfulValue(declaredValue)) {
    findings.push(
      createFinding({
        code,
        category,
        severity: SECURITY_SEVERITY.ERROR,
        message,
        path,
        definitionId,
        expected: "declared-value",
        actual: null,
      }),
    );
  }
};

const appendOptionalDeclarationFinding = ({
  findings,
  declaration,
  propertyNames,
  code,
  category,
  message,
  path,
  definitionId = null,
}) => {
  const declaredValue = propertyNames
    .map((propertyName) => declaration[propertyName])
    .find(hasMeaningfulValue);

  if (!hasMeaningfulValue(declaredValue)) {
    findings.push(
      createFinding({
        code,
        category,
        severity: SECURITY_SEVERITY.WARNING,
        message,
        path,
        definitionId,
        expected: "declared-value",
        actual: null,
      }),
    );
  }
};

const evaluateCoreSecurityDeclarations = ({
  securityDeclaration,
  findings,
}) => {
  const checks = [
    {
      propertyNames: ["requirements", "securityRequirements"],
      code: "INTELLIGENCE_SECURITY_REQUIREMENTS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.REQUIREMENTS,
      message: "I requisiti dichiarativi di sicurezza non sono stati definiti.",
      path: "security.requirements",
    },
    {
      propertyNames: ["criteria", "securityCriteria"],
      code: "INTELLIGENCE_SECURITY_CRITERIA_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.REQUIREMENTS,
      message: "I criteri dichiarativi di sicurezza non sono stati definiti.",
      path: "security.criteria",
    },
    {
      propertyNames: ["scope", "securityScope", "scopes"],
      code: "INTELLIGENCE_SECURITY_SCOPE_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.SCOPE,
      message: "L'ambito dichiarativo di sicurezza non è stato definito.",
      path: "security.scope",
    },
    {
      propertyNames: ["classification", "securityClassification"],
      code: "INTELLIGENCE_SECURITY_CLASSIFICATION_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.CLASSIFICATION,
      message:
        "La classificazione dichiarativa di sicurezza non è stata definita.",
      path: "security.classification",
    },
    {
      propertyNames: [
        "assets",
        "protectedAssets",
        "protectedResources",
        "protectedComponents",
      ],
      code: "INTELLIGENCE_SECURITY_ASSETS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.ASSETS,
      message:
        "Gli asset, le risorse, le informazioni o i componenti soggetti a protezione non sono stati dichiarati.",
      path: "security.assets",
    },
    {
      propertyNames: ["ownership", "owner", "securityOwner"],
      code: "INTELLIGENCE_SECURITY_OWNERSHIP_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.OWNERSHIP,
      message: "L'ownership dichiarativa di sicurezza non è stata definita.",
      path: "security.ownership",
    },
    {
      propertyNames: ["accountability", "accountableAuthority"],
      code: "INTELLIGENCE_SECURITY_ACCOUNTABILITY_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.OWNERSHIP,
      message:
        "L'accountability dichiarativa di sicurezza non è stata definita.",
      path: "security.accountability",
    },
    {
      propertyNames: ["authorities", "authority", "securityAuthorities"],
      code: "INTELLIGENCE_SECURITY_AUTHORITY_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.OWNERSHIP,
      message: "Le autorità dichiarative di sicurezza non sono state definite.",
      path: "security.authorities",
    },
    {
      propertyNames: ["responsibilities", "securityResponsibilities"],
      code: "INTELLIGENCE_SECURITY_RESPONSIBILITIES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.OWNERSHIP,
      message:
        "Le responsabilità dichiarative di sicurezza non sono state definite.",
      path: "security.responsibilities",
    },
    {
      propertyNames: ["accessRules", "access", "accessControl"],
      code: "INTELLIGENCE_SECURITY_ACCESS_RULES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.ACCESS,
      message:
        "Le regole dichiarative di accesso non sono state definite.",
      path: "security.accessRules",
    },
    {
      propertyNames: [
        "authorizationRules",
        "authorization",
        "authorizations",
      ],
      code: "INTELLIGENCE_SECURITY_AUTHORIZATION_RULES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.AUTHORIZATION,
      message:
        "Le regole dichiarative di autorizzazione non sono state definite.",
      path: "security.authorizationRules",
    },
    {
      propertyNames: [
        "segregationRules",
        "segregationOfDuties",
        "separationOfDuties",
      ],
      code: "INTELLIGENCE_SECURITY_SEGREGATION_RULES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.SEGREGATION,
      message:
        "Le regole dichiarative di segregazione delle responsabilità non sono state definite.",
      path: "security.segregationRules",
    },
    {
      propertyNames: [
        "leastPrivilege",
        "leastPrivilegeRules",
        "minimumPrivilege",
      ],
      code: "INTELLIGENCE_SECURITY_LEAST_PRIVILEGE_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.LEAST_PRIVILEGE,
      message:
        "Il principio dichiarativo del privilegio minimo non è stato definito.",
      path: "security.leastPrivilege",
    },
    {
      propertyNames: ["protectionLevels", "securityLevels", "levels"],
      code: "INTELLIGENCE_SECURITY_PROTECTION_LEVELS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.PROTECTION,
      message: "I livelli dichiarativi di protezione non sono stati definiti.",
      path: "security.protectionLevels",
    },
    {
      propertyNames: ["protectionDomains", "securityDomains", "domains"],
      code: "INTELLIGENCE_SECURITY_PROTECTION_DOMAINS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.PROTECTION,
      message: "I domini dichiarativi di protezione non sono stati definiti.",
      path: "security.protectionDomains",
    },
    {
      propertyNames: [
        "controls",
        "securityControls",
        "safeguards",
        "securityMeasures",
      ],
      code: "INTELLIGENCE_SECURITY_CONTROLS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.CONTROLS,
      message:
        "I controlli, le misure o le salvaguardie dichiarative di sicurezza non sono stati definiti.",
      path: "security.controls",
    },
    {
      propertyNames: [
        "confidentiality",
        "confidentialityRequirements",
      ],
      code: "INTELLIGENCE_SECURITY_CONFIDENTIALITY_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.CONFIDENTIALITY,
      message:
        "I requisiti dichiarativi di riservatezza non sono stati definiti.",
      path: "security.confidentiality",
    },
    {
      propertyNames: ["integrity", "integrityRequirements"],
      code: "INTELLIGENCE_SECURITY_INTEGRITY_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.INTEGRITY,
      message:
        "I requisiti dichiarativi di integrità non sono stati definiti.",
      path: "security.integrity",
    },
    {
      propertyNames: ["availability", "availabilityRequirements"],
      code: "INTELLIGENCE_SECURITY_AVAILABILITY_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.AVAILABILITY,
      message:
        "I requisiti dichiarativi di disponibilità non sono stati definiti.",
      path: "security.availability",
    },
    {
      propertyNames: ["reviewRules", "reviews", "review"],
      code: "INTELLIGENCE_SECURITY_REVIEW_RULES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.REVIEW,
      message:
        "Le regole dichiarative di riesame della sicurezza non sono state definite.",
      path: "security.reviewRules",
    },
    {
      propertyNames: ["escalationRules", "escalations", "escalation"],
      code: "INTELLIGENCE_SECURITY_ESCALATION_RULES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.ESCALATION,
      message:
        "Le regole dichiarative di escalation della sicurezza non sono state definite.",
      path: "security.escalationRules",
    },
    {
      propertyNames: [
        "attestationRules",
        "attestations",
        "attestation",
      ],
      code: "INTELLIGENCE_SECURITY_ATTESTATION_RULES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.ATTESTATION,
      message:
        "Le regole dichiarative di attestazione della sicurezza non sono state definite.",
      path: "security.attestationRules",
    },
    {
      propertyNames: [
        "maintenanceRules",
        "maintenance",
        "maintainingRules",
      ],
      code: "INTELLIGENCE_SECURITY_MAINTENANCE_RULES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.MAINTENANCE,
      message:
        "Le regole dichiarative di mantenimento della sicurezza non sono state definite.",
      path: "security.maintenanceRules",
    },
  ];

  checks.forEach((check) => {
    appendRequiredDeclarationFinding({
      findings,
      declaration: securityDeclaration,
      ...check,
    });
  });

  const optionalChecks = [
    {
      propertyNames: ["dependencies", "securityDependencies"],
      code: "INTELLIGENCE_SECURITY_DEPENDENCIES_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.DEPENDENCIES,
      message: "Le dipendenze dichiarative di sicurezza non sono state definite.",
      path: "security.dependencies",
    },
    {
      propertyNames: ["assumptions", "securityAssumptions"],
      code: "INTELLIGENCE_SECURITY_ASSUMPTIONS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.ASSUMPTIONS,
      message: "Le assunzioni dichiarative di sicurezza non sono state definite.",
      path: "security.assumptions",
    },
    {
      propertyNames: ["constraints", "securityConstraints"],
      code: "INTELLIGENCE_SECURITY_CONSTRAINTS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.CONSTRAINTS,
      message: "I vincoli dichiarativi di sicurezza non sono stati definiti.",
      path: "security.constraints",
    },
    {
      propertyNames: ["conditions", "securityConditions"],
      code: "INTELLIGENCE_SECURITY_CONDITIONS_NOT_DECLARED",
      category: SECURITY_CHECK_CATEGORY.CONDITIONS,
      message: "Le condizioni dichiarative di sicurezza non sono state definite.",
      path: "security.conditions",
    },
  ];

  optionalChecks.forEach((check) => {
    appendOptionalDeclarationFinding({
      findings,
      declaration: securityDeclaration,
      ...check,
    });
  });
};

const evaluateSecurityExceptions = ({
  securityDeclaration,
  findings,
  definitionId = null,
  pathPrefix = "security",
}) => {
  const exceptions = asArray(
    selectFirstDeclaredValue(
      securityDeclaration.exceptions,
      securityDeclaration.exclusions,
      securityDeclaration.waivers,
      securityDeclaration.derogations,
    ),
  );

  exceptions.forEach((exception, index) => {
    const exceptionObject = asObject(exception);
    const exceptionPath = `${pathPrefix}.exceptions[${index}]`;

    if (
      !hasMeaningfulValue(exceptionObject.id) &&
      !hasMeaningfulValue(exceptionObject.identifier) &&
      !hasMeaningfulValue(exceptionObject.name)
    ) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_SECURITY_EXCEPTION_IDENTIFIER_NOT_DECLARED",
          category: SECURITY_CHECK_CATEGORY.EXCEPTIONS,
          severity: SECURITY_SEVERITY.ERROR,
          message:
            "Un'eccezione, esclusione o deroga di sicurezza non dichiara un identificativo.",
          path: `${exceptionPath}.id`,
          definitionId,
          expected: "declared-identifier",
          actual: null,
        }),
      );
    }

    if (
      !hasMeaningfulValue(exceptionObject.authority) &&
      !hasMeaningfulValue(exceptionObject.approvingAuthority) &&
      !hasMeaningfulValue(exceptionObject.acceptanceAuthority)
    ) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_SECURITY_EXCEPTION_AUTHORITY_NOT_DECLARED",
          category: SECURITY_CHECK_CATEGORY.EXCEPTIONS,
          severity: SECURITY_SEVERITY.ERROR,
          message:
            "Un'eccezione, esclusione o deroga di sicurezza non dichiara la relativa autorità.",
          path: `${exceptionPath}.authority`,
          definitionId,
          expected: "declared-authority",
          actual: null,
        }),
      );
    }

    if (
      !hasMeaningfulValue(exceptionObject.rationale) &&
      !hasMeaningfulValue(exceptionObject.justification) &&
      !hasMeaningfulValue(exceptionObject.reason)
    ) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_SECURITY_EXCEPTION_RATIONALE_NOT_DECLARED",
          category: SECURITY_CHECK_CATEGORY.EXCEPTIONS,
          severity: SECURITY_SEVERITY.WARNING,
          message:
            "Un'eccezione, esclusione o deroga di sicurezza non dichiara la relativa motivazione.",
          path: `${exceptionPath}.rationale`,
          definitionId,
          expected: "declared-rationale",
          actual: null,
        }),
      );
    }

    if (
      !hasMeaningfulValue(exceptionObject.review) &&
      !hasMeaningfulValue(exceptionObject.reviewRule) &&
      !hasMeaningfulValue(exceptionObject.reviewCriteria)
    ) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_SECURITY_EXCEPTION_REVIEW_NOT_DECLARED",
          category: SECURITY_CHECK_CATEGORY.EXCEPTIONS,
          severity: SECURITY_SEVERITY.WARNING,
          message:
            "Un'eccezione, esclusione o deroga di sicurezza non dichiara una regola di riesame.",
          path: `${exceptionPath}.review`,
          definitionId,
          expected: "declared-review-rule",
          actual: null,
        }),
      );
    }
  });
};

const evaluateDefinitionSecurity = ({
  definitions,
  globalSecurityDeclaration,
  findings,
}) => {
  definitions.forEach((definition, index) => {
    const definitionId = resolveDefinitionIdentifier(definition, index);
    const definitionSecurity = resolveDefinitionSecurity(definition);
    const definitionPath = `definitions[${index}].security`;

    if (!hasMeaningfulValue(definitionSecurity)) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_DEFINITION_SECURITY_NOT_DECLARED",
          category: SECURITY_CHECK_CATEGORY.REQUIREMENTS,
          severity: SECURITY_SEVERITY.ERROR,
          message:
            "La definizione Intelligence registrata non dichiara una configurazione di sicurezza.",
          path: definitionPath,
          definitionId,
          expected: "declared-security-configuration",
          actual: null,
        }),
      );

      return;
    }

    const requiredDefinitionChecks = [
      {
        propertyNames: ["classification", "securityClassification"],
        code: "INTELLIGENCE_DEFINITION_SECURITY_CLASSIFICATION_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.CLASSIFICATION,
        message:
          "La definizione Intelligence non dichiara una classificazione di sicurezza.",
        path: `${definitionPath}.classification`,
      },
      {
        propertyNames: [
          "protectedAssets",
          "assets",
          "protectedResources",
          "protectedInformation",
          "protectedComponents",
        ],
        code: "INTELLIGENCE_DEFINITION_PROTECTED_ASSETS_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.ASSETS,
        message:
          "La definizione Intelligence non dichiara gli asset o le informazioni soggetti a protezione.",
        path: `${definitionPath}.protectedAssets`,
      },
      {
        propertyNames: ["owner", "ownership", "securityOwner"],
        code: "INTELLIGENCE_DEFINITION_SECURITY_OWNER_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.OWNERSHIP,
        message:
          "La definizione Intelligence non dichiara l'owner di sicurezza.",
        path: `${definitionPath}.owner`,
      },
      {
        propertyNames: ["accessRules", "access", "accessControl"],
        code: "INTELLIGENCE_DEFINITION_ACCESS_RULES_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.ACCESS,
        message:
          "La definizione Intelligence non dichiara le regole di accesso.",
        path: `${definitionPath}.accessRules`,
      },
      {
        propertyNames: [
          "authorizationRules",
          "authorization",
          "authorizations",
        ],
        code: "INTELLIGENCE_DEFINITION_AUTHORIZATION_RULES_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.AUTHORIZATION,
        message:
          "La definizione Intelligence non dichiara le regole di autorizzazione.",
        path: `${definitionPath}.authorizationRules`,
      },
      {
        propertyNames: ["controls", "securityControls", "safeguards"],
        code: "INTELLIGENCE_DEFINITION_SECURITY_CONTROLS_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.CONTROLS,
        message:
          "La definizione Intelligence non dichiara controlli o salvaguardie di sicurezza.",
        path: `${definitionPath}.controls`,
      },
      {
        propertyNames: [
          "confidentiality",
          "confidentialityRequirements",
        ],
        code: "INTELLIGENCE_DEFINITION_CONFIDENTIALITY_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.CONFIDENTIALITY,
        message:
          "La definizione Intelligence non dichiara requisiti di riservatezza.",
        path: `${definitionPath}.confidentiality`,
      },
      {
        propertyNames: ["integrity", "integrityRequirements"],
        code: "INTELLIGENCE_DEFINITION_INTEGRITY_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.INTEGRITY,
        message:
          "La definizione Intelligence non dichiara requisiti di integrità.",
        path: `${definitionPath}.integrity`,
      },
      {
        propertyNames: ["availability", "availabilityRequirements"],
        code: "INTELLIGENCE_DEFINITION_AVAILABILITY_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.AVAILABILITY,
        message:
          "La definizione Intelligence non dichiara requisiti di disponibilità.",
        path: `${definitionPath}.availability`,
      },
    ];

    requiredDefinitionChecks.forEach((check) => {
      appendRequiredDeclarationFinding({
        findings,
        declaration: definitionSecurity,
        definitionId,
        ...check,
      });
    });

    evaluateSecurityExceptions({
      securityDeclaration: definitionSecurity,
      findings,
      definitionId,
      pathPrefix: definitionPath,
    });

    const globalClassification = selectFirstDeclaredValue(
      globalSecurityDeclaration.classification,
      globalSecurityDeclaration.securityClassification,
    );

    const definitionClassification = selectFirstDeclaredValue(
      definitionSecurity.classification,
      definitionSecurity.securityClassification,
    );

    const allowedClassifications = uniqueSortedStrings(
      selectFirstDeclaredValue(
        globalSecurityDeclaration.allowedClassifications,
        globalSecurityDeclaration.classifications,
        asObject(globalSecurityDeclaration.classification).allowedValues,
      ),
    );

    if (
      hasMeaningfulValue(definitionClassification) &&
      allowedClassifications.length > 0 &&
      !allowedClassifications.includes(
        asTrimmedString(definitionClassification),
      )
    ) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_DEFINITION_SECURITY_CLASSIFICATION_UNRECOGNIZED",
          category: SECURITY_CHECK_CATEGORY.CONSISTENCY,
          severity: SECURITY_SEVERITY.ERROR,
          message:
            "La classificazione di sicurezza dichiarata dalla definizione Intelligence non appartiene alle classificazioni consentite.",
          path: `${definitionPath}.classification`,
          definitionId,
          expected: allowedClassifications,
          actual: definitionClassification,
        }),
      );
    }

    if (
      hasMeaningfulValue(globalClassification) &&
      hasMeaningfulValue(definitionSecurity.inheritedClassification) &&
      definitionSecurity.inheritedClassification !== globalClassification
    ) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_DEFINITION_SECURITY_CLASSIFICATION_CONFLICT",
          category: SECURITY_CHECK_CATEGORY.CONSISTENCY,
          severity: SECURITY_SEVERITY.ERROR,
          message:
            "La classificazione di sicurezza ereditata dalla definizione Intelligence è in conflitto con la classificazione globale dichiarata.",
          path: `${definitionPath}.inheritedClassification`,
          definitionId,
          expected: globalClassification,
          actual: definitionSecurity.inheritedClassification,
        }),
      );
    }
  });
};

const evaluateSecurityConsistency = ({
  securityDeclaration,
  findings,
}) => {
  const leastPrivilege = selectFirstDeclaredValue(
    securityDeclaration.leastPrivilege,
    securityDeclaration.leastPrivilegeRules,
    securityDeclaration.minimumPrivilege,
  );

  const unrestrictedAccess = selectFirstDeclaredValue(
    securityDeclaration.unrestrictedAccess,
    securityDeclaration.allowUnrestrictedAccess,
    asObject(securityDeclaration.access).unrestricted,
  );

  if (leastPrivilege === true && unrestrictedAccess === true) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_SECURITY_LEAST_PRIVILEGE_ACCESS_CONFLICT",
        category: SECURITY_CHECK_CATEGORY.CONSISTENCY,
        severity: SECURITY_SEVERITY.ERROR,
        message:
          "La dichiarazione del privilegio minimo è in conflitto con l'accesso senza restrizioni.",
        path: "security.access",
        expected: {
          leastPrivilege: true,
          unrestrictedAccess: false,
        },
        actual: {
          leastPrivilege,
          unrestrictedAccess,
        },
      }),
    );
  }

  const confidentialityRequired = selectFirstDeclaredValue(
    asObject(securityDeclaration.confidentiality).required,
    securityDeclaration.confidentialityRequired,
  );

  const publicDisclosureAllowed = selectFirstDeclaredValue(
    securityDeclaration.publicDisclosureAllowed,
    asObject(securityDeclaration.disclosure).publicAllowed,
  );

  if (confidentialityRequired === true && publicDisclosureAllowed === true) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_SECURITY_CONFIDENTIALITY_DISCLOSURE_CONFLICT",
        category: SECURITY_CHECK_CATEGORY.CONSISTENCY,
        severity: SECURITY_SEVERITY.ERROR,
        message:
          "Il requisito dichiarativo di riservatezza è in conflitto con la divulgazione pubblica consentita.",
        path: "security.confidentiality",
        expected: {
          confidentialityRequired: true,
          publicDisclosureAllowed: false,
        },
        actual: {
          confidentialityRequired,
          publicDisclosureAllowed,
        },
      }),
    );
  }

  const segregationRequired = selectFirstDeclaredValue(
    asObject(securityDeclaration.segregationOfDuties).required,
    securityDeclaration.segregationRequired,
  );

  const singleAuthorityAllowed = selectFirstDeclaredValue(
    securityDeclaration.singleAuthorityAllowed,
    asObject(securityDeclaration.authorities).singleAuthorityAllowed,
  );

  if (segregationRequired === true && singleAuthorityAllowed === true) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_SECURITY_SEGREGATION_AUTHORITY_CONFLICT",
        category: SECURITY_CHECK_CATEGORY.CONSISTENCY,
        severity: SECURITY_SEVERITY.ERROR,
        message:
          "La segregazione dichiarativa delle responsabilità è in conflitto con l'autorità unica consentita.",
        path: "security.segregationOfDuties",
        expected: {
          segregationRequired: true,
          singleAuthorityAllowed: false,
        },
        actual: {
          segregationRequired,
          singleAuthorityAllowed,
        },
      }),
    );
  }
};

const calculateStatus = (findings) => {
  const errorCount = findings.filter(
    (finding) => finding.severity === SECURITY_SEVERITY.ERROR,
  ).length;

  const warningCount = findings.filter(
    (finding) => finding.severity === SECURITY_SEVERITY.WARNING,
  ).length;

  if (errorCount > 0) {
    return SECURITY_STATUS.NON_COMPLIANT;
  }

  if (warningCount > 0) {
    return SECURITY_STATUS.PARTIALLY_COMPLIANT;
  }

  return SECURITY_STATUS.COMPLIANT;
};

const createSummary = ({ findings, definitions }) => {
  const severityCounts = findings.reduce(
    (counts, finding) => {
      counts[finding.severity] += 1;
      return counts;
    },
    {
      [SECURITY_SEVERITY.ERROR]: 0,
      [SECURITY_SEVERITY.WARNING]: 0,
      [SECURITY_SEVERITY.INFORMATION]: 0,
    },
  );

  const affectedDefinitions = uniqueSortedStrings(
    findings
      .map((finding) => finding.definitionId)
      .filter(hasMeaningfulValue),
  );

  return deepFreeze({
    evaluatedDefinitions: definitions.length,
    totalFindings: findings.length,
    errorCount: severityCounts[SECURITY_SEVERITY.ERROR],
    warningCount: severityCounts[SECURITY_SEVERITY.WARNING],
    informationCount: severityCounts[SECURITY_SEVERITY.INFORMATION],
    affectedDefinitionCount: affectedDefinitions.length,
    affectedDefinitions,
  });
};

/**
 * Valuta esclusivamente dichiarazioni statiche ricevute tramite metadata,
 * configuration e policy.
 *
 * Non legge dati runtime, vulnerabilità, incidenti, log, trace, metriche,
 * credenziali o sistemi esterni.
 *
 * @param {Object} input
 * @param {Object} input.metadata
 * @param {Object} input.configuration
 * @param {Object} input.policy
 * @returns {Readonly<Object>} Enterprise Intelligence Security Report
 */
const AIEnterprisePipelineIntelligenceSecurityStage = ({
  metadata = EMPTY_OBJECT,
  configuration = EMPTY_OBJECT,
  policy = EMPTY_OBJECT,
} = EMPTY_OBJECT) => {
  const normalizedInput = {
    metadata: asObject(metadata),
    configuration: asObject(configuration),
    policy: asObject(policy),
  };

  const securityDeclaration = readSecurityDeclaration(normalizedInput);
  const definitions = readRegisteredDefinitions(normalizedInput);
  const findings = [];

  if (!hasMeaningfulValue(securityDeclaration)) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_SECURITY_CONFIGURATION_NOT_DECLARED",
        category: SECURITY_CHECK_CATEGORY.REQUIREMENTS,
        severity: SECURITY_SEVERITY.ERROR,
        message:
          "La configurazione dichiarativa di sicurezza del dominio Intelligence non è stata definita.",
        path: "security",
        expected: "declared-security-configuration",
        actual: null,
      }),
    );
  } else {
    evaluateCoreSecurityDeclarations({
      securityDeclaration,
      findings,
    });

    evaluateSecurityExceptions({
      securityDeclaration,
      findings,
    });

    evaluateSecurityConsistency({
      securityDeclaration,
      findings,
    });
  }

  evaluateDefinitionSecurity({
    definitions,
    globalSecurityDeclaration: securityDeclaration,
    findings,
  });

  const orderedFindings = findings
    .map(cloneDeterministically)
    .sort((left, right) => {
      const pathComparison = asTrimmedString(left.path).localeCompare(
        asTrimmedString(right.path),
      );

      if (pathComparison !== 0) {
        return pathComparison;
      }

      const codeComparison = asTrimmedString(left.code).localeCompare(
        asTrimmedString(right.code),
      );

      if (codeComparison !== 0) {
        return codeComparison;
      }

      return stableCompare(left, right);
    });

  const report = {
    id: INTELLIGENCE_SECURITY_REPORT_TYPE,
    type: INTELLIGENCE_SECURITY_REPORT_TYPE,
    stage: {
      id: INTELLIGENCE_SECURITY_STAGE_ID,
      type: INTELLIGENCE_SECURITY_STAGE_TYPE,
      domain: "intelligence",
      responsibility: "declarative-security-evaluation",
    },
    status:
      hasMeaningfulValue(securityDeclaration) || definitions.length > 0
        ? calculateStatus(orderedFindings)
        : SECURITY_STATUS.NOT_DECLARED,
    scope: {
      inputSources: ["metadata", "configuration", "policy"],
      evaluationMode: "declarative-only",
      runtimeDataAccessed: false,
      externalSystemsAccessed: false,
      artificialIntelligenceSystemsUsed: false,
      inferencePerformed: false,
      sideEffectsProduced: false,
      deterministic: true,
      immutable: true,
    },
    summary: createSummary({
      findings: orderedFindings,
      definitions,
    }),
    findings: orderedFindings,
  };

  return deepFreeze(cloneDeterministically(report));
};

export {
  AIEnterprisePipelineIntelligenceSecurityStage,
  INTELLIGENCE_SECURITY_REPORT_TYPE,
  INTELLIGENCE_SECURITY_STAGE_ID,
  INTELLIGENCE_SECURITY_STAGE_TYPE,
  SECURITY_CHECK_CATEGORY,
  SECURITY_SEVERITY,
  SECURITY_STATUS,
};

export default AIEnterprisePipelineIntelligenceSecurityStage;