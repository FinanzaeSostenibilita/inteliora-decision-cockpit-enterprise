/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineIntelligenceTransparencyStage
 *
 * Enterprise declarative transparency assessment stage for the Intelligence
 * pipeline domain.
 *
 * Architectural constraints:
 * - intelligence-only;
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven;
 * - completely decoupled from the Kernel;
 * - no runtime data access;
 * - no model access;
 * - no external system access.
 */

const REPORT_TYPE = 'enterprise-intelligence-transparency-report';
const REPORT_VERSION = '1.0.0';
const STAGE_ID = 'enterprise-intelligence-transparency';
const STAGE_NAME = 'AIEnterprisePipelineIntelligenceTransparencyStage';

const SEVERITY = Object.freeze({
  ERROR: 'error',
  WARNING: 'warning',
  INFORMATION: 'information',
});

const STATUS = Object.freeze({
  COMPLIANT: 'compliant',
  PARTIALLY_COMPLIANT: 'partially-compliant',
  NON_COMPLIANT: 'non-compliant',
  NOT_DECLARED: 'not-declared',
  NOT_APPLICABLE: 'not-applicable',
});

const TRANSPARENCY_AREAS = Object.freeze([
  'requirements',
  'criteria',
  'principles',
  'scopes',
  'classifications',
  'purposes',
  'recipients',
  'contexts',
  'ownership',
  'accountability',
  'authorities',
  'responsibilities',
  'levels',
  'categories',
  'formats',
  'modalities',
  'clarity',
  'understandability',
  'accessibility',
  'proportionality',
  'stakeholders',
  'roles',
  'information',
  'elements',
  'limitations',
  'statements',
  'disclosures',
  'notices',
  'documentation',
  'communications',
  'controls',
  'measures',
  'safeguards',
  'dependencies',
  'assumptions',
  'constraints',
  'conditions',
  'exceptions',
  'exclusions',
  'derogations',
  'review',
  'escalation',
  'attestation',
  'maintenance',
]);

const TRANSPARENCY_COLLECTION_AREAS = Object.freeze([
  'requirements',
  'criteria',
  'principles',
  'scopes',
  'classifications',
  'purposes',
  'recipients',
  'contexts',
  'authorities',
  'responsibilities',
  'levels',
  'categories',
  'formats',
  'modalities',
  'stakeholders',
  'roles',
  'information',
  'elements',
  'limitations',
  'statements',
  'disclosures',
  'notices',
  'documentation',
  'communications',
  'controls',
  'measures',
  'safeguards',
  'dependencies',
  'assumptions',
  'constraints',
  'conditions',
  'exceptions',
  'exclusions',
  'derogations',
]);

const TRANSPARENCY_QUALITY_AREAS = Object.freeze([
  'clarity',
  'understandability',
  'accessibility',
  'proportionality',
]);

const TRANSPARENCY_LIFECYCLE_AREAS = Object.freeze([
  'review',
  'escalation',
  'attestation',
  'maintenance',
]);

const TRANSPARENCY_AUTHORITY_AREAS = Object.freeze([
  'ownership',
  'accountability',
]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const asObject = (value) => (isPlainObject(value) ? value : {});

const asArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
};

const asNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : null;

const stableUnique = (values) => {
  const normalizedValues = values
    .map((value) => {
      if (typeof value === 'string') {
        return value.trim();
      }

      return value;
    })
    .filter(
      (value) =>
        value !== undefined &&
        value !== null &&
        value !== '',
    );

  return normalizedValues.filter(
    (value, index) =>
      normalizedValues.findIndex(
        (candidate) =>
          JSON.stringify(candidate) === JSON.stringify(value),
      ) === index,
  );
};

const stableSortByString = (values) =>
  [...values].sort((left, right) =>
    String(left).localeCompare(String(right)),
  );

const deepClone = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item));
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = deepClone(value[key]);
        return result;
      }, {});
  }

  return value;
};

const deepFreeze = (value) => {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName]);
  });

  return Object.freeze(value);
};

const normalizeIdentifier = (value, fallback) =>
  asNonEmptyString(value) || fallback;

const normalizeDeclarativeEntry = (entry, index, area) => {
  if (typeof entry === 'string') {
    return {
      id: `${area}-${index + 1}`,
      value: entry.trim(),
      enabled: true,
      mandatory: false,
      source: null,
      authority: null,
      classification: null,
      scope: [],
      metadata: {},
    };
  }

  if (!isPlainObject(entry)) {
    return {
      id: `${area}-${index + 1}`,
      value: entry,
      enabled: true,
      mandatory: false,
      source: null,
      authority: null,
      classification: null,
      scope: [],
      metadata: {},
    };
  }

  return {
    id: normalizeIdentifier(
      entry.id || entry.identifier || entry.key || entry.name,
      `${area}-${index + 1}`,
    ),
    value:
      entry.value ??
      entry.name ??
      entry.description ??
      entry.statement ??
      null,
    enabled: entry.enabled !== false,
    mandatory: entry.mandatory === true || entry.required === true,
    source: asNonEmptyString(entry.source),
    authority: asNonEmptyString(
      entry.authority || entry.approvingAuthority,
    ),
    classification: asNonEmptyString(
      entry.classification || entry.type || entry.category,
    ),
    scope: stableUnique(
      asArray(entry.scope || entry.scopes).map((item) =>
        typeof item === 'string' ? item.trim() : deepClone(item),
      ),
    ),
    metadata: deepClone(asObject(entry.metadata)),
  };
};

const normalizeDeclarativeCollection = (value, area) =>
  asArray(value).map((entry, index) =>
    normalizeDeclarativeEntry(entry, index, area),
  );

const resolveTransparencyConfiguration = (configuration) => {
  const normalizedConfiguration = asObject(configuration);

  return asObject(
    normalizedConfiguration.transparency ||
      asObject(normalizedConfiguration.intelligence).transparency ||
      asObject(normalizedConfiguration.governance).transparency,
  );
};

const resolveTransparencyPolicy = (policy) => {
  const normalizedPolicy = asObject(policy);

  return asObject(
    normalizedPolicy.transparency ||
      asObject(normalizedPolicy.intelligence).transparency ||
      asObject(normalizedPolicy.governance).transparency,
  );
};

const resolveRegisteredDefinitions = (metadata) => {
  const normalizedMetadata = asObject(metadata);
  const intelligenceMetadata = asObject(
    normalizedMetadata.intelligence,
  );

  const candidateDefinitions =
    normalizedMetadata.definitions ||
    normalizedMetadata.registeredDefinitions ||
    intelligenceMetadata.definitions ||
    intelligenceMetadata.registeredDefinitions ||
    [];

  return asArray(candidateDefinitions).map((definition, index) => {
    const normalizedDefinition = asObject(definition);

    return {
      id: normalizeIdentifier(
        normalizedDefinition.id ||
          normalizedDefinition.identifier ||
          normalizedDefinition.key ||
          normalizedDefinition.name,
        `intelligence-definition-${index + 1}`,
      ),
      name:
        asNonEmptyString(normalizedDefinition.name) ||
        asNonEmptyString(normalizedDefinition.label),
      category:
        asNonEmptyString(normalizedDefinition.category) ||
        asNonEmptyString(normalizedDefinition.type),
      classification: asNonEmptyString(
        normalizedDefinition.classification,
      ),
      version: asNonEmptyString(normalizedDefinition.version),
      transparency: deepClone(
        asObject(normalizedDefinition.transparency),
      ),
      metadata: deepClone(normalizedDefinition),
    };
  });
};

const createFinding = ({
  code,
  severity,
  area,
  message,
  definitionId = null,
  path = null,
  expected = null,
  actual = null,
}) => ({
  code,
  severity,
  area,
  message,
  definitionId,
  path,
  expected: deepClone(expected),
  actual: deepClone(actual),
});

const hasMeaningfulDeclaration = (value) => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  return value !== undefined && value !== null;
};

const normalizePolicyRequirement = (requirement, index) => {
  if (typeof requirement === 'string') {
    return {
      id: requirement.trim() || `policy-requirement-${index + 1}`,
      area: null,
      mandatory: true,
      expectedValue: null,
      applicableClassifications: [],
      applicableCategories: [],
      authority: null,
    };
  }

  const normalizedRequirement = asObject(requirement);

  return {
    id: normalizeIdentifier(
      normalizedRequirement.id ||
        normalizedRequirement.identifier ||
        normalizedRequirement.key ||
        normalizedRequirement.name,
      `policy-requirement-${index + 1}`,
    ),
    area: asNonEmptyString(
      normalizedRequirement.area ||
        normalizedRequirement.field ||
        normalizedRequirement.target,
    ),
    mandatory: normalizedRequirement.mandatory !== false,
    expectedValue:
      normalizedRequirement.expectedValue ??
      normalizedRequirement.expected ??
      null,
    applicableClassifications: stableUnique(
      asArray(
        normalizedRequirement.applicableClassifications ||
          normalizedRequirement.classifications,
      ),
    ),
    applicableCategories: stableUnique(
      asArray(
        normalizedRequirement.applicableCategories ||
          normalizedRequirement.categories,
      ),
    ),
    authority: asNonEmptyString(
      normalizedRequirement.authority ||
        normalizedRequirement.approvingAuthority,
    ),
  };
};

const isRequirementApplicable = (requirement, definition) => {
  const classificationApplicable =
    requirement.applicableClassifications.length === 0 ||
    requirement.applicableClassifications.includes(
      definition.classification,
    );

  const categoryApplicable =
    requirement.applicableCategories.length === 0 ||
    requirement.applicableCategories.includes(definition.category);

  return classificationApplicable && categoryApplicable;
};

const valuesConflict = (left, right) => {
  if (
    left === undefined ||
    left === null ||
    right === undefined ||
    right === null
  ) {
    return false;
  }

  return JSON.stringify(left) !== JSON.stringify(right);
};

const determineDefinitionStatus = (findings) => {
  const hasErrors = findings.some(
    (finding) => finding.severity === SEVERITY.ERROR,
  );

  if (hasErrors) {
    return STATUS.NON_COMPLIANT;
  }

  const hasWarnings = findings.some(
    (finding) => finding.severity === SEVERITY.WARNING,
  );

  if (hasWarnings) {
    return STATUS.PARTIALLY_COMPLIANT;
  }

  return STATUS.COMPLIANT;
};

const determineOverallStatus = (definitionReports, findings) => {
  if (
    definitionReports.length === 0 &&
    findings.some(
      (finding) =>
        finding.code ===
        'TRANSPARENCY_REGISTERED_DEFINITIONS_NOT_DECLARED',
    )
  ) {
    return STATUS.NOT_DECLARED;
  }

  if (
    definitionReports.some(
      (definitionReport) =>
        definitionReport.status === STATUS.NON_COMPLIANT,
    ) ||
    findings.some(
      (finding) => finding.severity === SEVERITY.ERROR,
    )
  ) {
    return STATUS.NON_COMPLIANT;
  }

  if (
    definitionReports.some(
      (definitionReport) =>
        definitionReport.status === STATUS.PARTIALLY_COMPLIANT,
    ) ||
    findings.some(
      (finding) => finding.severity === SEVERITY.WARNING,
    )
  ) {
    return STATUS.PARTIALLY_COMPLIANT;
  }

  return STATUS.COMPLIANT;
};

const countFindingsBySeverity = (findings) => ({
  error: findings.filter(
    (finding) => finding.severity === SEVERITY.ERROR,
  ).length,
  warning: findings.filter(
    (finding) => finding.severity === SEVERITY.WARNING,
  ).length,
  information: findings.filter(
    (finding) => finding.severity === SEVERITY.INFORMATION,
  ).length,
});

const evaluateMandatoryArea = ({
  definition,
  definitionTransparency,
  area,
  mandatoryAreas,
  findings,
}) => {
  if (
    mandatoryAreas.includes(area) &&
    !hasMeaningfulDeclaration(definitionTransparency[area])
  ) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_MANDATORY_DECLARATION_MISSING',
        severity: SEVERITY.ERROR,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}`,
        message: `The mandatory declarative transparency area "${area}" is not declared.`,
        expected: 'A non-empty declarative transparency configuration.',
        actual: definitionTransparency[area] ?? null,
      }),
    );
  }
};

const evaluateCollectionEntries = ({
  definition,
  area,
  entries,
  findings,
}) => {
  const identifiers = entries.map((entry) => entry.id);
  const duplicateIdentifiers = stableUnique(
    identifiers.filter(
      (identifier, index) =>
        identifiers.indexOf(identifier) !== index,
    ),
  );

  duplicateIdentifiers.forEach((identifier) => {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_DUPLICATE_DECLARATION_IDENTIFIER',
        severity: SEVERITY.ERROR,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}`,
        message: `The transparency declaration identifier "${identifier}" is duplicated.`,
        expected: 'Unique identifiers within the transparency area.',
        actual: identifier,
      }),
    );
  });

  entries.forEach((entry) => {
    if (entry.enabled && !hasMeaningfulDeclaration(entry.value)) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_DECLARATION_VALUE_MISSING',
          severity: entry.mandatory
            ? SEVERITY.ERROR
            : SEVERITY.WARNING,
          area,
          definitionId: definition.id,
          path: `metadata.definitions.${definition.id}.transparency.${area}.${entry.id}`,
          message: `The enabled transparency declaration "${entry.id}" does not declare a value.`,
          expected: 'A declarative transparency value.',
          actual: entry.value,
        }),
      );
    }

    if (entry.mandatory && !entry.enabled) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_MANDATORY_DECLARATION_DISABLED',
          severity: SEVERITY.ERROR,
          area,
          definitionId: definition.id,
          path: `metadata.definitions.${definition.id}.transparency.${area}.${entry.id}.enabled`,
          message: `The mandatory transparency declaration "${entry.id}" is disabled.`,
          expected: true,
          actual: false,
        }),
      );
    }
  });
};

const evaluateQualityArea = ({
  definition,
  area,
  declaration,
  requiredQualityAreas,
  findings,
}) => {
  const normalizedDeclaration = asObject(declaration);
  const isRequired = requiredQualityAreas.includes(area);

  if (isRequired && !hasMeaningfulDeclaration(declaration)) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_QUALITY_REQUIREMENT_MISSING',
        severity: SEVERITY.ERROR,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}`,
        message: `The required transparency quality declaration "${area}" is missing.`,
        expected: 'A declared transparency quality requirement.',
        actual: declaration ?? null,
      }),
    );

    return;
  }

  if (
    hasMeaningfulDeclaration(declaration) &&
    normalizedDeclaration.required === true &&
    normalizedDeclaration.enabled === false
  ) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_REQUIRED_QUALITY_DISABLED',
        severity: SEVERITY.ERROR,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}.enabled`,
        message: `The required transparency quality declaration "${area}" is disabled.`,
        expected: true,
        actual: false,
      }),
    );
  }

  if (
    hasMeaningfulDeclaration(declaration) &&
    normalizedDeclaration.level !== undefined &&
    normalizedDeclaration.allowedLevels !== undefined &&
    !asArray(normalizedDeclaration.allowedLevels).includes(
      normalizedDeclaration.level,
    )
  ) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_QUALITY_LEVEL_NOT_ALLOWED',
        severity: SEVERITY.ERROR,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}.level`,
        message: `The declared transparency quality level for "${area}" is not allowed.`,
        expected: asArray(normalizedDeclaration.allowedLevels),
        actual: normalizedDeclaration.level,
      }),
    );
  }
};

const evaluateAuthorityArea = ({
  definition,
  area,
  declaration,
  requiredAuthorityAreas,
  findings,
}) => {
  const normalizedDeclaration = asObject(declaration);

  if (
    requiredAuthorityAreas.includes(area) &&
    !hasMeaningfulDeclaration(declaration)
  ) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_AUTHORITY_DECLARATION_MISSING',
        severity: SEVERITY.ERROR,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}`,
        message: `The required transparency authority area "${area}" is not declared.`,
        expected: 'A declared owner, accountable role or authority.',
        actual: declaration ?? null,
      }),
    );

    return;
  }

  if (
    hasMeaningfulDeclaration(declaration) &&
    !asNonEmptyString(
      normalizedDeclaration.id ||
        normalizedDeclaration.role ||
        normalizedDeclaration.owner ||
        normalizedDeclaration.authority ||
        normalizedDeclaration.name,
    )
  ) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_AUTHORITY_IDENTIFIER_MISSING',
        severity: SEVERITY.WARNING,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}`,
        message: `The transparency authority declaration "${area}" does not identify a role or authority.`,
        expected: 'A stable declarative role or authority identifier.',
        actual: declaration,
      }),
    );
  }
};

const evaluateLifecycleArea = ({
  definition,
  area,
  declaration,
  requiredLifecycleAreas,
  findings,
}) => {
  const normalizedDeclaration = asObject(declaration);

  if (
    requiredLifecycleAreas.includes(area) &&
    !hasMeaningfulDeclaration(declaration)
  ) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_LIFECYCLE_RULE_MISSING',
        severity: SEVERITY.ERROR,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}`,
        message: `The required transparency lifecycle rule "${area}" is not declared.`,
        expected: 'A declarative lifecycle rule.',
        actual: declaration ?? null,
      }),
    );

    return;
  }

  if (
    hasMeaningfulDeclaration(declaration) &&
    normalizedDeclaration.required === true &&
    normalizedDeclaration.authority === undefined &&
    normalizedDeclaration.owner === undefined &&
    normalizedDeclaration.role === undefined
  ) {
    findings.push(
      createFinding({
        code: 'TRANSPARENCY_LIFECYCLE_AUTHORITY_MISSING',
        severity: SEVERITY.WARNING,
        area,
        definitionId: definition.id,
        path: `metadata.definitions.${definition.id}.transparency.${area}`,
        message: `The required transparency lifecycle rule "${area}" does not declare an authority.`,
        expected: 'A declarative authority, owner or responsible role.',
        actual: declaration,
      }),
    );
  }
};

const evaluateExceptions = ({
  definition,
  definitionTransparency,
  findings,
}) => {
  const exceptions = [
    ...normalizeDeclarativeCollection(
      definitionTransparency.exceptions,
      'exceptions',
    ),
    ...normalizeDeclarativeCollection(
      definitionTransparency.exclusions,
      'exclusions',
    ),
    ...normalizeDeclarativeCollection(
      definitionTransparency.derogations,
      'derogations',
    ),
  ];

  exceptions.forEach((exception) => {
    if (!asNonEmptyString(exception.authority)) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_EXCEPTION_AUTHORITY_MISSING',
          severity: SEVERITY.ERROR,
          area: exception.classification || 'exceptions',
          definitionId: definition.id,
          path: `metadata.definitions.${definition.id}.transparency`,
          message: `The transparency exception, exclusion or derogation "${exception.id}" does not declare an authority.`,
          expected: 'A declarative approving authority.',
          actual: exception.authority,
        }),
      );
    }

    if (!hasMeaningfulDeclaration(exception.value)) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_EXCEPTION_JUSTIFICATION_MISSING',
          severity: SEVERITY.ERROR,
          area: exception.classification || 'exceptions',
          definitionId: definition.id,
          path: `metadata.definitions.${definition.id}.transparency`,
          message: `The transparency exception, exclusion or derogation "${exception.id}" does not declare a justification or condition.`,
          expected: 'A declarative justification, condition or statement.',
          actual: exception.value,
        }),
      );
    }
  });
};

const evaluatePolicyRequirements = ({
  definition,
  definitionTransparency,
  policyRequirements,
  findings,
}) => {
  policyRequirements
    .filter((requirement) =>
      isRequirementApplicable(requirement, definition),
    )
    .forEach((requirement) => {
      if (!requirement.area) {
        findings.push(
          createFinding({
            code: 'TRANSPARENCY_POLICY_REQUIREMENT_AREA_MISSING',
            severity: SEVERITY.WARNING,
            area: 'policy',
            definitionId: definition.id,
            path: `policy.transparency.requirements.${requirement.id}`,
            message: `The transparency policy requirement "${requirement.id}" does not declare a target area.`,
            expected: 'A transparency declaration area.',
            actual: requirement.area,
          }),
        );

        return;
      }

      const declaredValue =
        definitionTransparency[requirement.area];

      if (
        requirement.mandatory &&
        !hasMeaningfulDeclaration(declaredValue)
      ) {
        findings.push(
          createFinding({
            code: 'TRANSPARENCY_POLICY_REQUIREMENT_UNSATISFIED',
            severity: SEVERITY.ERROR,
            area: requirement.area,
            definitionId: definition.id,
            path: `metadata.definitions.${definition.id}.transparency.${requirement.area}`,
            message: `The mandatory transparency policy requirement "${requirement.id}" is not satisfied.`,
            expected:
              requirement.expectedValue ??
              'A non-empty declarative value.',
            actual: declaredValue ?? null,
          }),
        );

        return;
      }

      if (
        requirement.expectedValue !== null &&
        requirement.expectedValue !== undefined &&
        valuesConflict(
          declaredValue,
          requirement.expectedValue,
        )
      ) {
        findings.push(
          createFinding({
            code: 'TRANSPARENCY_POLICY_VALUE_CONFLICT',
            severity: SEVERITY.ERROR,
            area: requirement.area,
            definitionId: definition.id,
            path: `metadata.definitions.${definition.id}.transparency.${requirement.area}`,
            message: `The transparency declaration conflicts with policy requirement "${requirement.id}".`,
            expected: requirement.expectedValue,
            actual: declaredValue,
          }),
        );
      }
    });
};

const evaluateConfigurationPolicyConflicts = ({
  transparencyConfiguration,
  transparencyPolicy,
  findings,
}) => {
  TRANSPARENCY_AREAS.forEach((area) => {
    const configuredValue = transparencyConfiguration[area];
    const policyValue = transparencyPolicy[area];

    if (
      hasMeaningfulDeclaration(configuredValue) &&
      hasMeaningfulDeclaration(policyValue) &&
      valuesConflict(configuredValue, policyValue)
    ) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_CONFIGURATION_POLICY_CONFLICT',
          severity: SEVERITY.WARNING,
          area,
          path: `configuration.transparency.${area}`,
          message: `The transparency configuration for "${area}" differs from the corresponding policy declaration.`,
          expected: policyValue,
          actual: configuredValue,
        }),
      );
    }
  });
};

const buildAreaAssessment = (
  definitionTransparency,
  mandatoryAreas,
) =>
  TRANSPARENCY_AREAS.map((area) => {
    const declaration = definitionTransparency[area];
    const declared = hasMeaningfulDeclaration(declaration);

    return {
      area,
      mandatory: mandatoryAreas.includes(area),
      declared,
      status: declared
        ? STATUS.COMPLIANT
        : mandatoryAreas.includes(area)
          ? STATUS.NON_COMPLIANT
          : STATUS.NOT_DECLARED,
      declaration: deepClone(declaration ?? null),
    };
  });

export class AIEnterprisePipelineIntelligenceTransparencyStage {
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
    const normalizedMetadata = deepClone(asObject(metadata));
    const normalizedConfiguration = deepClone(
      asObject(configuration),
    );
    const normalizedPolicy = deepClone(asObject(policy));

    const transparencyConfiguration =
      resolveTransparencyConfiguration(normalizedConfiguration);

    const transparencyPolicy =
      resolveTransparencyPolicy(normalizedPolicy);

    const registeredDefinitions =
      resolveRegisteredDefinitions(normalizedMetadata);

    const findings = [];

    if (registeredDefinitions.length === 0) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_REGISTERED_DEFINITIONS_NOT_DECLARED',
          severity: SEVERITY.WARNING,
          area: 'registry',
          path: 'metadata.definitions',
          message:
            'No registered Intelligence definitions were provided for declarative transparency assessment.',
          expected:
            'At least one registered declarative Intelligence definition.',
          actual: [],
        }),
      );
    }

    if (!hasMeaningfulDeclaration(transparencyConfiguration)) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_CONFIGURATION_NOT_DECLARED',
          severity: SEVERITY.WARNING,
          area: 'configuration',
          path: 'configuration.transparency',
          message:
            'No enterprise transparency configuration was declared.',
          expected:
            'A declarative enterprise transparency configuration.',
          actual: transparencyConfiguration,
        }),
      );
    }

    if (!hasMeaningfulDeclaration(transparencyPolicy)) {
      findings.push(
        createFinding({
          code: 'TRANSPARENCY_POLICY_NOT_DECLARED',
          severity: SEVERITY.WARNING,
          area: 'policy',
          path: 'policy.transparency',
          message:
            'No enterprise transparency policy was declared.',
          expected: 'A declarative enterprise transparency policy.',
          actual: transparencyPolicy,
        }),
      );
    }

    evaluateConfigurationPolicyConflicts({
      transparencyConfiguration,
      transparencyPolicy,
      findings,
    });

    const mandatoryAreas = stableUnique([
      ...asArray(transparencyConfiguration.mandatoryAreas),
      ...asArray(transparencyPolicy.mandatoryAreas),
      ...asArray(transparencyPolicy.requiredAreas),
    ]).filter((area) => TRANSPARENCY_AREAS.includes(area));

    const requiredQualityAreas = stableUnique([
      ...asArray(
        transparencyConfiguration.requiredQualityAreas,
      ),
      ...asArray(transparencyPolicy.requiredQualityAreas),
    ]).filter((area) =>
      TRANSPARENCY_QUALITY_AREAS.includes(area),
    );

    const requiredAuthorityAreas = stableUnique([
      ...asArray(
        transparencyConfiguration.requiredAuthorityAreas,
      ),
      ...asArray(transparencyPolicy.requiredAuthorityAreas),
    ]).filter((area) =>
      TRANSPARENCY_AUTHORITY_AREAS.includes(area),
    );

    const requiredLifecycleAreas = stableUnique([
      ...asArray(
        transparencyConfiguration.requiredLifecycleAreas,
      ),
      ...asArray(transparencyPolicy.requiredLifecycleAreas),
    ]).filter((area) =>
      TRANSPARENCY_LIFECYCLE_AREAS.includes(area),
    );

    const policyRequirements = asArray(
      transparencyPolicy.requirements,
    ).map((requirement, index) =>
      normalizePolicyRequirement(requirement, index),
    );

    const definitionReports = registeredDefinitions.map(
      (definition) => {
        const definitionTransparency = asObject(
          definition.transparency,
        );

        const definitionFindings = [];

        if (!hasMeaningfulDeclaration(definitionTransparency)) {
          definitionFindings.push(
            createFinding({
              code: 'TRANSPARENCY_DEFINITION_CONFIGURATION_MISSING',
              severity: SEVERITY.ERROR,
              area: 'definition',
              definitionId: definition.id,
              path: `metadata.definitions.${definition.id}.transparency`,
              message: `The registered Intelligence definition "${definition.id}" does not declare a transparency configuration.`,
              expected:
                'A declarative transparency configuration.',
              actual: definitionTransparency,
            }),
          );
        }

        mandatoryAreas.forEach((area) => {
          evaluateMandatoryArea({
            definition,
            definitionTransparency,
            area,
            mandatoryAreas,
            findings: definitionFindings,
          });
        });

        TRANSPARENCY_COLLECTION_AREAS.forEach((area) => {
          const entries = normalizeDeclarativeCollection(
            definitionTransparency[area],
            area,
          );

          evaluateCollectionEntries({
            definition,
            area,
            entries,
            findings: definitionFindings,
          });
        });

        TRANSPARENCY_QUALITY_AREAS.forEach((area) => {
          evaluateQualityArea({
            definition,
            area,
            declaration: definitionTransparency[area],
            requiredQualityAreas,
            findings: definitionFindings,
          });
        });

        TRANSPARENCY_AUTHORITY_AREAS.forEach((area) => {
          evaluateAuthorityArea({
            definition,
            area,
            declaration: definitionTransparency[area],
            requiredAuthorityAreas,
            findings: definitionFindings,
          });
        });

        TRANSPARENCY_LIFECYCLE_AREAS.forEach((area) => {
          evaluateLifecycleArea({
            definition,
            area,
            declaration: definitionTransparency[area],
            requiredLifecycleAreas,
            findings: definitionFindings,
          });
        });

        evaluateExceptions({
          definition,
          definitionTransparency,
          findings: definitionFindings,
        });

        evaluatePolicyRequirements({
          definition,
          definitionTransparency,
          policyRequirements,
          findings: definitionFindings,
        });

        const normalizedDefinitionFindings =
          definitionFindings.map((finding) =>
            deepClone(finding),
          );

        findings.push(...normalizedDefinitionFindings);

        const areaAssessment = buildAreaAssessment(
          definitionTransparency,
          mandatoryAreas,
        );

        return {
          definitionId: definition.id,
          name: definition.name,
          category: definition.category,
          classification: definition.classification,
          version: definition.version,
          status: determineDefinitionStatus(
            normalizedDefinitionFindings,
          ),
          declaredAreas: stableSortByString(
            areaAssessment
              .filter((assessment) => assessment.declared)
              .map((assessment) => assessment.area),
          ),
          missingMandatoryAreas: stableSortByString(
            areaAssessment
              .filter(
                (assessment) =>
                  assessment.mandatory &&
                  !assessment.declared,
              )
              .map((assessment) => assessment.area),
          ),
          areaAssessment,
          findings: normalizedDefinitionFindings,
          findingSummary: countFindingsBySeverity(
            normalizedDefinitionFindings,
          ),
        };
      },
    );

    const normalizedFindings = findings.map((finding) =>
      deepClone(finding),
    );

    const overallStatus = determineOverallStatus(
      definitionReports,
      normalizedFindings,
    );

    const report = {
      reportType: REPORT_TYPE,
      reportVersion: REPORT_VERSION,
      stage: {
        id: STAGE_ID,
        name: STAGE_NAME,
        domain: 'intelligence',
        responsibility: 'declarative-transparency-assessment',
      },
      status: overallStatus,
      scope: {
        assessmentMode: 'declarative-only',
        registeredDefinitionCount:
          registeredDefinitions.length,
        assessedDefinitionCount: definitionReports.length,
        transparencyAreas: [...TRANSPARENCY_AREAS],
        mandatoryAreas: stableSortByString(mandatoryAreas),
        requiredQualityAreas: stableSortByString(
          requiredQualityAreas,
        ),
        requiredAuthorityAreas: stableSortByString(
          requiredAuthorityAreas,
        ),
        requiredLifecycleAreas: stableSortByString(
          requiredLifecycleAreas,
        ),
        policyRequirementCount: policyRequirements.length,
      },
      declarations: {
        configurationDeclared: hasMeaningfulDeclaration(
          transparencyConfiguration,
        ),
        policyDeclared: hasMeaningfulDeclaration(
          transparencyPolicy,
        ),
        configuration: deepClone(transparencyConfiguration),
        policy: deepClone(transparencyPolicy),
      },
      definitions: definitionReports,
      findings: normalizedFindings,
      summary: {
        status: overallStatus,
        compliantDefinitions: definitionReports.filter(
          (definitionReport) =>
            definitionReport.status === STATUS.COMPLIANT,
        ).length,
        partiallyCompliantDefinitions:
          definitionReports.filter(
            (definitionReport) =>
              definitionReport.status ===
              STATUS.PARTIALLY_COMPLIANT,
          ).length,
        nonCompliantDefinitions: definitionReports.filter(
          (definitionReport) =>
            definitionReport.status ===
            STATUS.NON_COMPLIANT,
        ).length,
        findingCount: normalizedFindings.length,
        findingsBySeverity:
          countFindingsBySeverity(normalizedFindings),
      },
      guarantees: {
        immutable: true,
        deterministic: true,
        sideEffectFree: true,
        metadataDriven: true,
        configurationDriven: true,
        policyDriven: true,
        runtimeDataAccessed: false,
        externalSystemsAccessed: false,
        modelsAccessed: false,
        inferencePerformed: false,
        communicationsGenerated: false,
        disclosuresPublished: false,
        noticesSent: false,
        transparencyControlsApplied: false,
        kernelAccessed: false,
      },
    };

    return deepFreeze(report);
  }

  execute(input = {}) {
    return this.evaluate(input);
  }
}

export default AIEnterprisePipelineIntelligenceTransparencyStage;