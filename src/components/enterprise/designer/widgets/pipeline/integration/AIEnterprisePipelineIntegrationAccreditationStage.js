const ACCREDITATION_STATUS = Object.freeze({
  ACCREDITED: "accredited",
  NOT_ACCREDITED: "not-accredited",
  INDETERMINATE: "indeterminate",
});

const REPORT_TYPE = "enterprise-integration-accreditation-report";

const isObject = value =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const normalizeObject = value =>
  isObject(value) ? { ...value } : {};

const normalizeCollection = value => {
  if (Array.isArray(value)) {
    return value
      .filter(item => item !== undefined && item !== null)
      .map(item => {
        if (isObject(item)) {
          return { ...item };
        }

        return item;
      });
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [isObject(value) ? { ...value } : value];
};

const deepFreeze = value => {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach(propertyName => {
    deepFreeze(value[propertyName]);
  });

  return Object.freeze(value);
};

const normalizeStatusValue = value => {
  if (typeof value !== "string") {
    return undefined;
  }

  return value
    .trim()
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");
};

const getFirstDefinedValue = (source, fields) => {
  if (!isObject(source)) {
    return undefined;
  }

  for (const field of fields) {
    if (source[field] !== undefined) {
      return source[field];
    }
  }

  return undefined;
};

const getAccreditationSection = source => {
  if (!isObject(source)) {
    return {};
  }

  const section = getFirstDefinedValue(source, [
    "accreditation",
    "integrationAccreditation",
    "accreditationMetadata",
    "accreditationConfiguration",
    "accreditationPolicy",
  ]);

  return normalizeObject(section);
};

const collectDeclaredValues = (sources, fields) =>
  sources.flatMap(source => {
    const accreditationSection = getAccreditationSection(source);

    return [
      ...normalizeCollection(
        getFirstDefinedValue(accreditationSection, fields),
      ),
      ...normalizeCollection(
        getFirstDefinedValue(source, fields),
      ),
    ];
  });

const collectIntegrationDeclarations = source => {
  const normalizedSource = normalizeObject(source);
  const accreditationSection =
    getAccreditationSection(normalizedSource);

  const declaredIntegrations = [
    ...normalizeCollection(
      getFirstDefinedValue(normalizedSource, [
        "integrations",
        "integrationDefinitions",
        "registeredIntegrations",
        "accreditationIntegrations",
      ]),
    ),
    ...normalizeCollection(
      getFirstDefinedValue(accreditationSection, [
        "integrations",
        "integrationDefinitions",
        "subjects",
        "targets",
      ]),
    ),
  ];

  return declaredIntegrations.filter(isObject);
};

const buildIntegrationIdentity = (
  integration,
  sourceName,
  sourceIndex,
) => {
  const identifier = getFirstDefinedValue(integration, [
    "id",
    "integrationId",
    "key",
    "name",
    "code",
    "reference",
  ]);

  return identifier !== undefined &&
    identifier !== null &&
    String(identifier).trim().length > 0
    ? String(identifier)
    : `${sourceName}-integration-${sourceIndex + 1}`;
};

const createIntegrationKey = integration =>
  [
    integration.id,
    integration.name,
    integration.code,
    integration.reference,
  ]
    .filter(
      value =>
        value !== undefined &&
        value !== null &&
        String(value).trim().length > 0,
    )
    .map(value => String(value).trim().toLowerCase())
    .join("::");

const mergeIntegrationDeclarations = declarations => {
  const mergedDeclarations = [];
  const declarationIndexes = new Map();

  declarations.forEach(declaration => {
    const key = createIntegrationKey(declaration);

    if (!key || !declarationIndexes.has(key)) {
      declarationIndexes.set(
        key || `anonymous-${mergedDeclarations.length}`,
        mergedDeclarations.length,
      );

      mergedDeclarations.push({ ...declaration });
      return;
    }

    const declarationIndex = declarationIndexes.get(key);

    mergedDeclarations[declarationIndex] = {
      ...mergedDeclarations[declarationIndex],
      ...declaration,
      accreditation: {
        ...getAccreditationSection(
          mergedDeclarations[declarationIndex],
        ),
        ...getAccreditationSection(declaration),
      },
    };
  });

  return mergedDeclarations;
};

const extractDeclaredBoolean = (sources, fields) => {
  for (const source of sources) {
    const accreditationSection =
      getAccreditationSection(source);

    for (const candidate of [
      accreditationSection,
      source,
    ]) {
      for (const field of fields) {
        if (typeof candidate[field] === "boolean") {
          return candidate[field];
        }
      }
    }
  }

  return undefined;
};

const extractDeclaredStatus = sources => {
  const positiveStatuses = new Set([
    "accredited",
    "approved",
    "granted",
    "eligible-and-accredited",
    "active",
    "valid",
    "maintained",
    "renewed",
    "compliant",
  ]);

  const negativeStatuses = new Set([
    "not-accredited",
    "non-accredited",
    "unaccredited",
    "rejected",
    "denied",
    "not-granted",
    "ineligible",
    "suspended",
    "revoked",
    "expired",
    "invalid",
    "non-compliant",
  ]);

  const indeterminateStatuses = new Set([
    "indeterminate",
    "unknown",
    "undefined",
    "not-assessed",
    "not-evaluated",
    "pending",
    "under-review",
    "draft",
    "provisional",
  ]);

  for (const source of sources) {
    const accreditationSection =
      getAccreditationSection(source);

    for (const candidate of [
      accreditationSection,
      source,
    ]) {
      const declaredStatus = normalizeStatusValue(
        getFirstDefinedValue(candidate, [
          "accreditationStatus",
          "status",
          "accreditationState",
          "state",
          "classification",
        ]),
      );

      if (positiveStatuses.has(declaredStatus)) {
        return ACCREDITATION_STATUS.ACCREDITED;
      }

      if (negativeStatuses.has(declaredStatus)) {
        return ACCREDITATION_STATUS.NOT_ACCREDITED;
      }

      if (indeterminateStatuses.has(declaredStatus)) {
        return ACCREDITATION_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineAccreditationStatus = ({
  sources,
  requirements,
  evidence,
  controls,
  gaps,
  exceptions,
  improvementRequirements,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredAccredited = extractDeclaredBoolean(
    sources,
    [
      "accredited",
      "isAccredited",
      "accreditationGranted",
      "meetsAccreditationRequirements",
      "accreditationCompliant",
    ],
  );

  if (declaredAccredited === true) {
    return ACCREDITATION_STATUS.ACCREDITED;
  }

  if (declaredAccredited === false) {
    return ACCREDITATION_STATUS.NOT_ACCREDITED;
  }

  const declaredEligible = extractDeclaredBoolean(
    sources,
    [
      "eligible",
      "isEligible",
      "accreditationEligible",
      "meetsEligibilityCriteria",
    ],
  );

  const declaredAccepted = extractDeclaredBoolean(
    sources,
    [
      "accepted",
      "isAccepted",
      "accreditationAccepted",
      "meetsAcceptanceCriteria",
    ],
  );

  const declaredGranted = extractDeclaredBoolean(
    sources,
    [
      "granted",
      "isGranted",
      "accreditationApproved",
      "meetsGrantCriteria",
    ],
  );

  if (
    declaredEligible === false ||
    declaredAccepted === false ||
    declaredGranted === false
  ) {
    return ACCREDITATION_STATUS.NOT_ACCREDITED;
  }

  if (gaps.length > 0 && exceptions.length === 0) {
    return ACCREDITATION_STATUS.NOT_ACCREDITED;
  }

  if (
    improvementRequirements.length > 0 &&
    declaredGranted !== true
  ) {
    return ACCREDITATION_STATUS.NOT_ACCREDITED;
  }

  const hasAccreditationBasis =
    requirements.length > 0 &&
    (evidence.length > 0 || controls.length > 0);

  if (
    hasAccreditationBasis &&
    declaredEligible !== false &&
    declaredAccepted !== false &&
    declaredGranted !== false
  ) {
    return ACCREDITATION_STATUS.ACCREDITED;
  }

  return ACCREDITATION_STATUS.INDETERMINATE;
};

const normalizeIntegrationAccreditation = (
  integration,
  sourceName,
  sourceIndex,
) => {
  const normalizedIntegration =
    normalizeObject(integration);

  const accreditationSection =
    getAccreditationSection(normalizedIntegration);

  const sources = [
    normalizedIntegration,
    accreditationSection,
  ];

  const collect = fields =>
    collectDeclaredValues(sources, fields);

  const requirements = collect([
    "accreditationRequirements",
    "requirements",
  ]);

  const levels = collect([
    "accreditationLevels",
    "levels",
  ]);

  const scopes = collect([
    "accreditationScopes",
    "scopes",
    "scope",
  ]);

  const criteria = collect([
    "accreditationCriteria",
    "criteria",
  ]);

  const rules = collect([
    "accreditationRules",
    "rules",
  ]);

  const states = collect([
    "accreditationStates",
    "states",
  ]);

  const classifications = collect([
    "accreditationClassifications",
    "classifications",
  ]);

  const evidence = collect([
    "accreditationEvidence",
    "evidence",
    "evidences",
  ]);

  const schemes = collect([
    "accreditationSchemes",
    "schemes",
  ]);

  const standards = collect([
    "accreditationStandards",
    "standards",
  ]);

  const authorities = collect([
    "accreditationAuthorities",
    "authorities",
  ]);

  const bodies = collect([
    "accreditationBodies",
    "bodies",
    "organisms",
  ]);

  const procedures = collect([
    "accreditationProcedures",
    "procedures",
  ]);

  const responsibilities = collect([
    "accreditationResponsibilities",
    "responsibilities",
  ]);

  const constraints = collect([
    "accreditationConstraints",
    "constraints",
  ]);

  const preconditions = collect([
    "accreditationPreconditions",
    "preconditions",
  ]);

  const postconditions = collect([
    "accreditationPostconditions",
    "postconditions",
  ]);

  const eligibilityCriteria = collect([
    "eligibilityCriteria",
    "accreditationEligibilityCriteria",
  ]);

  const acceptanceCriteria = collect([
    "acceptanceCriteria",
    "accreditationAcceptanceCriteria",
  ]);

  const grantCriteria = collect([
    "grantCriteria",
    "accreditationGrantCriteria",
    "concessionCriteria",
  ]);

  const maintenanceCriteria = collect([
    "maintenanceCriteria",
    "accreditationMaintenanceCriteria",
  ]);

  const renewalCriteria = collect([
    "renewalCriteria",
    "accreditationRenewalCriteria",
  ]);

  const suspensionCriteria = collect([
    "suspensionCriteria",
    "accreditationSuspensionCriteria",
  ]);

  const revocationCriteria = collect([
    "revocationCriteria",
    "accreditationRevocationCriteria",
  ]);

  const validityPeriods = collect([
    "validityPeriods",
    "accreditationValidityPeriods",
    "validity",
  ]);

  const dependencies = collect([
    "accreditationDependencies",
    "dependencies",
  ]);

  const controls = collect([
    "accreditationControls",
    "controls",
  ]);

  const gaps = collect([
    "accreditationGaps",
    "gaps",
  ]);

  const authorizedExceptions = collect([
    "authorizedAccreditationExceptions",
    "accreditationExceptions",
    "authorizedExceptions",
    "exceptions",
  ]);

  const improvementRequirements = collect([
    "accreditationImprovementRequirements",
    "improvementRequirements",
    "requiredImprovements",
  ]);

  const status = determineAccreditationStatus({
    sources,
    requirements,
    evidence,
    controls,
    gaps,
    exceptions: authorizedExceptions,
    improvementRequirements,
  });

  return {
    id: buildIntegrationIdentity(
      normalizedIntegration,
      sourceName,
      sourceIndex,
    ),
    name:
      getFirstDefinedValue(normalizedIntegration, [
        "name",
        "integrationName",
        "displayName",
        "label",
      ]) ?? null,
    status,
    requirements,
    levels,
    scopes,
    criteria,
    rules,
    states,
    classifications,
    evidence,
    schemes,
    standards,
    authorities,
    bodies,
    procedures,
    responsibilities,
    constraints,
    preconditions,
    postconditions,
    eligibilityCriteria,
    acceptanceCriteria,
    grantCriteria,
    maintenanceCriteria,
    renewalCriteria,
    suspensionCriteria,
    revocationCriteria,
    validityPeriods,
    dependencies,
    controls,
    gaps,
    authorizedExceptions,
    improvementRequirements,
  };
};

const collectReportDeclarations = (
  sources,
  fields,
) => collectDeclaredValues(sources, fields);

export const AIEnterprisePipelineIntegrationAccreditationStage =
  Object.freeze({
    name: "AIEnterprisePipelineIntegrationAccreditationStage",
    domain: "integration",
    stage: "accreditation",
    reportType: REPORT_TYPE,

    execute(input = {}) {
      const normalizedInput = normalizeObject(input);

      const metadata = normalizeObject(
        normalizedInput.metadata,
      );

      const configuration = normalizeObject(
        normalizedInput.configuration,
      );

      const policy = normalizeObject(
        normalizedInput.policy,
      );

      const declaredSources = [
        metadata,
        configuration,
        policy,
      ];

      const integrationDeclarations =
        mergeIntegrationDeclarations([
          ...collectIntegrationDeclarations(metadata),
          ...collectIntegrationDeclarations(configuration),
          ...collectIntegrationDeclarations(policy),
        ]);

      const integrations = integrationDeclarations.map(
        (integration, index) =>
          normalizeIntegrationAccreditation(
            integration,
            "accreditation",
            index,
          ),
      );

      const accreditedIntegrations = integrations.filter(
        integration =>
          integration.status ===
          ACCREDITATION_STATUS.ACCREDITED,
      );

      const notAccreditedIntegrations =
        integrations.filter(
          integration =>
            integration.status ===
            ACCREDITATION_STATUS.NOT_ACCREDITED,
        );

      const indeterminateAccreditationIntegrations =
        integrations.filter(
          integration =>
            integration.status ===
            ACCREDITATION_STATUS.INDETERMINATE,
        );

      const report = {
        type: REPORT_TYPE,
        domain: "integration",
        stage: "accreditation",
        statusModel: ACCREDITATION_STATUS,
        summary: {
          totalIntegrations: integrations.length,
          accreditedIntegrations:
            accreditedIntegrations.length,
          notAccreditedIntegrations:
            notAccreditedIntegrations.length,
          indeterminateAccreditationIntegrations:
            indeterminateAccreditationIntegrations.length,
        },
        integrations,
        accreditedIntegrations,
        notAccreditedIntegrations,
        indeterminateAccreditationIntegrations,
        declaredAccreditationRequirements:
          collectReportDeclarations(declaredSources, [
            "accreditationRequirements",
            "requirements",
          ]),
        declaredAccreditationLevels:
          collectReportDeclarations(declaredSources, [
            "accreditationLevels",
            "levels",
          ]),
        declaredAccreditationScopes:
          collectReportDeclarations(declaredSources, [
            "accreditationScopes",
            "scopes",
            "scope",
          ]),
        declaredAccreditationCriteria:
          collectReportDeclarations(declaredSources, [
            "accreditationCriteria",
            "criteria",
          ]),
        declaredAccreditationRules:
          collectReportDeclarations(declaredSources, [
            "accreditationRules",
            "rules",
          ]),
        declaredAccreditationStates:
          collectReportDeclarations(declaredSources, [
            "accreditationStates",
            "states",
          ]),
        declaredAccreditationClassifications:
          collectReportDeclarations(declaredSources, [
            "accreditationClassifications",
            "classifications",
          ]),
        declaredAccreditationEvidence:
          collectReportDeclarations(declaredSources, [
            "accreditationEvidence",
            "evidence",
            "evidences",
          ]),
        declaredAccreditationSchemes:
          collectReportDeclarations(declaredSources, [
            "accreditationSchemes",
            "schemes",
          ]),
        declaredAccreditationStandards:
          collectReportDeclarations(declaredSources, [
            "accreditationStandards",
            "standards",
          ]),
        declaredAccreditationAuthorities:
          collectReportDeclarations(declaredSources, [
            "accreditationAuthorities",
            "authorities",
          ]),
        declaredAccreditationBodies:
          collectReportDeclarations(declaredSources, [
            "accreditationBodies",
            "bodies",
            "organisms",
          ]),
        declaredAccreditationProcedures:
          collectReportDeclarations(declaredSources, [
            "accreditationProcedures",
            "procedures",
          ]),
        declaredAccreditationResponsibilities:
          collectReportDeclarations(declaredSources, [
            "accreditationResponsibilities",
            "responsibilities",
          ]),
        declaredAccreditationConstraints:
          collectReportDeclarations(declaredSources, [
            "accreditationConstraints",
            "constraints",
          ]),
        declaredAccreditationPreconditions:
          collectReportDeclarations(declaredSources, [
            "accreditationPreconditions",
            "preconditions",
          ]),
        declaredAccreditationPostconditions:
          collectReportDeclarations(declaredSources, [
            "accreditationPostconditions",
            "postconditions",
          ]),
        declaredEligibilityCriteria:
          collectReportDeclarations(declaredSources, [
            "eligibilityCriteria",
            "accreditationEligibilityCriteria",
          ]),
        declaredAcceptanceCriteria:
          collectReportDeclarations(declaredSources, [
            "acceptanceCriteria",
            "accreditationAcceptanceCriteria",
          ]),
        declaredGrantCriteria:
          collectReportDeclarations(declaredSources, [
            "grantCriteria",
            "accreditationGrantCriteria",
            "concessionCriteria",
          ]),
        declaredMaintenanceCriteria:
          collectReportDeclarations(declaredSources, [
            "maintenanceCriteria",
            "accreditationMaintenanceCriteria",
          ]),
        declaredRenewalCriteria:
          collectReportDeclarations(declaredSources, [
            "renewalCriteria",
            "accreditationRenewalCriteria",
          ]),
        declaredSuspensionCriteria:
          collectReportDeclarations(declaredSources, [
            "suspensionCriteria",
            "accreditationSuspensionCriteria",
          ]),
        declaredRevocationCriteria:
          collectReportDeclarations(declaredSources, [
            "revocationCriteria",
            "accreditationRevocationCriteria",
          ]),
        declaredValidityPeriods:
          collectReportDeclarations(declaredSources, [
            "validityPeriods",
            "accreditationValidityPeriods",
            "validity",
          ]),
        declaredAccreditationDependencies:
          collectReportDeclarations(declaredSources, [
            "accreditationDependencies",
            "dependencies",
          ]),
        declaredAccreditationControls:
          collectReportDeclarations(declaredSources, [
            "accreditationControls",
            "controls",
          ]),
        accreditationGaps:
          collectReportDeclarations(declaredSources, [
            "accreditationGaps",
            "gaps",
          ]),
        authorizedAccreditationExceptions:
          collectReportDeclarations(declaredSources, [
            "authorizedAccreditationExceptions",
            "accreditationExceptions",
            "authorizedExceptions",
            "exceptions",
          ]),
        accreditationImprovementRequirements:
          collectReportDeclarations(declaredSources, [
            "accreditationImprovementRequirements",
            "improvementRequirements",
            "requiredImprovements",
          ]),
      };

      return deepFreeze(report);
    },
  });