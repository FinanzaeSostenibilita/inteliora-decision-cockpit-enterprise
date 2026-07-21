const STAGE_ID = 'AIEnterprisePipelineKnowledgeReliabilityStage';
const STAGE_DOMAIN = 'knowledge';
const STAGE_CAPABILITY = 'reliability';

const RELIABILITY_DIMENSIONS = Object.freeze([
  'requirements',
  'classification',
  'categories',
  'types',
  'scope',
  'boundaries',
  'limits',
  'constraints',
  'ownership',
  'responsibility',
  'accountability',
  'authority',
  'decisionRights',
  'approvalAuthority',
  'delegatedAuthority',
  'applicablePolicies',
  'applicableStandards',
  'applicableFrameworks',
  'principles',
  'objectives',
  'criteria',
  'controls',
  'preventiveControls',
  'protectiveControls',
  'detectionControls',
  'correctiveControls',
  'containmentControls',
  'recoveryControls',
  'tolerances',
  'thresholds',
  'degradationThresholds',
  'failureThresholds',
  'acceptableDegradation',
  'unacceptableDegradation',
  'operatingConditions',
  'nominalConditions',
  'adverseConditions',
  'boundaryConditions',
  'exceptionalConditions',
  'stressConditions',
  'expectedBehavior',
  'expectedAvailability',
  'expectedContinuity',
  'expectedConsistency',
  'expectedCompleteness',
  'expectedIntegrity',
  'expectedAccuracy',
  'expectedTimeliness',
  'expectedFreshness',
  'expectedValidity',
  'expectedStability',
  'expectedRepeatability',
  'expectedReproducibility',
  'expectedPredictability',
  'expectedDeterminism',
  'serviceLevels',
  'reliabilityLevels',
  'reliabilityTargets',
  'reliabilityIndicators',
  'reliabilityMeasures',
  'reliabilityStates',
  'reliabilityReadiness',
  'sourceReliability',
  'dependencyReliability',
  'schemaReliability',
  'taxonomyReliability',
  'ontologyReliability',
  'referenceReliability',
  'linkReliability',
  'provenanceReliability',
  'lineageReliability',
  'versionReliability',
  'replicationReliability',
  'distributionReliability',
  'retentionReliability',
  'transformationReliability',
  'migrationReliability',
  'changeReliability',
  'reliabilityValidation',
  'reliabilityVerification',
  'reliabilityTesting',
  'stressTesting',
  'boundaryTesting',
  'adverseConditionTesting',
  'failureTesting',
  'changeTesting',
  'regressionTesting',
  'reliabilityEvidence',
  'reliabilityRecords',
  'reliabilityAttestations',
  'reliabilityAcknowledgements',
  'reliabilityTraceability',
  'reliabilityAuditability',
  'reliabilityReviewability',
  'reliabilityExplainability',
  'reliabilityTransparency',
  'reliabilityAccountabilityEvidence',
  'humanReview',
  'humanValidation',
  'humanApproval',
  'humanIntervention',
  'humanOverride',
  'humanStopAuthority',
  'humanCorrectionAuthority',
  'humanRemediationAuthority',
  'failureIdentification',
  'failureClassification',
  'failureCategories',
  'failureOwnership',
  'failureResponsibility',
  'failureContainment',
  'failureRecovery',
  'failureRemediation',
  'failureEscalation',
  'exceptionManagement',
  'authorizedExceptions',
  'authorizedExemptions',
  'authorizedDerogations',
  'escalationProcedures',
  'escalationCriteria',
  'escalationLevels',
  'escalationRouting',
  'reliabilityByDesign',
  'reliabilityByDefault',
  'metadataReliabilityProtection',
  'configurationReliabilityProtection',
  'policyReliabilityProtection',
  'monitoringDeclarations',
  'reviewFrequencies',
  'reviewTriggers',
  'reviewCriteria',
  'reviewOutcomes',
]);

const DEFAULT_REQUIRED_DIMENSIONS = Object.freeze([
  'requirements',
  'classification',
  'scope',
  'boundaries',
  'constraints',
  'ownership',
  'responsibility',
  'accountability',
  'authority',
  'applicablePolicies',
  'objectives',
  'criteria',
  'controls',
  'tolerances',
  'thresholds',
  'failureThresholds',
  'expectedBehavior',
  'expectedAvailability',
  'expectedContinuity',
  'expectedConsistency',
  'expectedCompleteness',
  'expectedIntegrity',
  'expectedAccuracy',
  'expectedValidity',
  'expectedStability',
  'reliabilityLevels',
  'reliabilityTargets',
  'sourceReliability',
  'dependencyReliability',
  'reliabilityValidation',
  'reliabilityVerification',
  'reliabilityTesting',
  'reliabilityEvidence',
  'reliabilityTraceability',
  'failureIdentification',
  'failureContainment',
  'failureRecovery',
  'failureRemediation',
  'escalationProcedures',
  'reliabilityByDesign',
  'reliabilityByDefault',
  'metadataReliabilityProtection',
  'configurationReliabilityProtection',
  'policyReliabilityProtection',
  'reviewFrequencies',
  'reviewTriggers',
  'reviewCriteria',
]);

const DEFAULT_RELIABILITY_PATHS = deepFreeze(
  RELIABILITY_DIMENSIONS.reduce((paths, dimension) => {
    const snakeCaseDimension = toSnakeCase(dimension);

    paths[dimension] = [
      `reliability.${dimension}`,
      `reliability.${snakeCaseDimension}`,
      `knowledgeReliability.${dimension}`,
      `knowledgeReliability.${snakeCaseDimension}`,
      dimension,
      snakeCaseDimension,
    ];

    return paths;
  }, {}),
);

const SEVERITY_RANK = Object.freeze({
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  informational: 4,
});

const RELIABILITY_STATUS_RANK = Object.freeze({
  unreliable: 0,
  'partially-reliable': 1,
  reliable: 2,
});

function toSnakeCase(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function deepClone(value) {
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item));
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .reduce((clone, key) => {
        clone[key] = deepClone(value[key]);
        return clone;
      }, {});
  }

  return value;
}

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName]);
  });

  return Object.freeze(value);
}

function asObject(value) {
  return isPlainObject(value) ? value : {};
}

function asArray(value) {
  if (Array.isArray(value)) {
    return value.slice();
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeComparableString(value) {
  return normalizeString(value).toLowerCase();
}

function normalizeStringArray(value) {
  const normalized = asArray(value)
    .map((item) => normalizeString(item))
    .filter(Boolean);

  return Array.from(new Set(normalized)).sort((left, right) =>
    left.localeCompare(right),
  );
}

function normalizeComparableStringArray(value) {
  const normalized = asArray(value)
    .map((item) => normalizeComparableString(item))
    .filter(Boolean);

  return Array.from(new Set(normalized)).sort((left, right) =>
    left.localeCompare(right),
  );
}

function normalizeFiniteNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function isDeclared(value) {
  if (value === undefined || value === null) {
    return false;
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  return true;
}

function getByPath(source, path) {
  return path.split('.').reduce((current, segment) => {
    if (current === undefined || current === null) {
      return undefined;
    }

    return current[segment];
  }, source);
}

function stableSerialize(value) {
  if (value === undefined) {
    return 'undefined';
  }

  if (value === null) {
    return 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }

  if (isPlainObject(value)) {
    return `{${Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`)
      .join(',')}}`;
  }

  return JSON.stringify(value);
}

function valuesConflict(left, right) {
  return stableSerialize(left) !== stableSerialize(right);
}

function resolveFirstDeclared(source, candidatePaths) {
  for (const path of candidatePaths) {
    const value = getByPath(source, path);

    if (isDeclared(value)) {
      return {
        path,
        value,
      };
    }
  }

  return {
    path: null,
    value: undefined,
  };
}

function collectDeclaredCandidates(source, candidatePaths) {
  return candidatePaths
    .map((path) => ({
      path,
      value: getByPath(source, path),
    }))
    .filter(({ value }) => isDeclared(value));
}

function normalizeDefinitionIdentifier(definition, index) {
  const candidates = [
    definition.id,
    definition.identifier,
    definition.key,
    definition.name,
    definition.metadata?.id,
    definition.metadata?.identifier,
    definition.metadata?.key,
    definition.metadata?.name,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeString(candidate);

    if (normalized) {
      return normalized;
    }
  }

  return `knowledge-definition-${String(index + 1).padStart(4, '0')}`;
}

function resolveDefinitions(metadata) {
  const candidates = [
    metadata.knowledgeDefinitions,
    metadata.definitions,
    metadata.knowledge?.definitions,
    metadata.registry?.definitions,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate.map((definition) => asObject(definition));
    }
  }

  if (isPlainObject(metadata.definition)) {
    return [metadata.definition];
  }

  if (isPlainObject(metadata.knowledgeDefinition)) {
    return [metadata.knowledgeDefinition];
  }

  return [];
}

function resolveReliabilityConfiguration(configuration) {
  return asObject(
    configuration.knowledgeReliability ??
      configuration.reliability ??
      configuration.knowledge?.reliability,
  );
}

function resolveReliabilityPolicy(policy) {
  return asObject(
    policy.knowledgeReliability ??
      policy.reliability ??
      policy.knowledge?.reliability,
  );
}

function resolveRequiredDimensions(
  reliabilityConfiguration,
  reliabilityPolicy,
) {
  const configuredDimensions = normalizeStringArray(
    reliabilityConfiguration.requiredDimensions ??
      reliabilityConfiguration.requiredReliabilityDimensions,
  );

  const policyDimensions = normalizeStringArray(
    reliabilityPolicy.requiredDimensions ??
      reliabilityPolicy.mandatoryDimensions ??
      reliabilityPolicy.requiredReliabilityDimensions,
  );

  const resolvedDimensions = Array.from(
    new Set([...configuredDimensions, ...policyDimensions]),
  ).filter((dimension) => RELIABILITY_DIMENSIONS.includes(dimension));

  return resolvedDimensions.length > 0
    ? resolvedDimensions.sort((left, right) => left.localeCompare(right))
    : DEFAULT_REQUIRED_DIMENSIONS.slice();
}

function resolveReliabilityPaths(
  reliabilityConfiguration,
  reliabilityPolicy,
) {
  const configurationPaths = asObject(reliabilityConfiguration.paths);
  const policyPaths = asObject(reliabilityPolicy.paths);

  return RELIABILITY_DIMENSIONS.reduce((resolvedPaths, dimension) => {
    const customPaths = normalizeStringArray([
      ...asArray(configurationPaths[dimension]),
      ...asArray(policyPaths[dimension]),
    ]);

    resolvedPaths[dimension] = Array.from(
      new Set([
        ...customPaths,
        ...(DEFAULT_RELIABILITY_PATHS[dimension] ?? []),
      ]),
    );

    return resolvedPaths;
  }, {});
}

function resolveAllowedValues(
  reliabilityConfiguration,
  reliabilityPolicy,
) {
  const configurationAllowedValues = asObject(
    reliabilityConfiguration.allowedValues,
  );

  const policyAllowedValues = asObject(reliabilityPolicy.allowedValues);

  return RELIABILITY_DIMENSIONS.reduce((resolvedValues, dimension) => {
    resolvedValues[dimension] = normalizeComparableStringArray([
      ...asArray(configurationAllowedValues[dimension]),
      ...asArray(policyAllowedValues[dimension]),
    ]);

    return resolvedValues;
  }, {});
}

function resolveNumericConstraints(
  reliabilityConfiguration,
  reliabilityPolicy,
) {
  const configuredConstraints = asObject(
    reliabilityConfiguration.numericConstraints ??
      reliabilityConfiguration.thresholdConstraints,
  );

  const policyConstraints = asObject(
    reliabilityPolicy.numericConstraints ??
      reliabilityPolicy.thresholdConstraints,
  );

  return RELIABILITY_DIMENSIONS.reduce((resolvedConstraints, dimension) => {
    const configured = asObject(configuredConstraints[dimension]);
    const mandated = asObject(policyConstraints[dimension]);

    const minimum = normalizeFiniteNumber(
      mandated.minimum ??
        mandated.min ??
        configured.minimum ??
        configured.min,
    );

    const maximum = normalizeFiniteNumber(
      mandated.maximum ??
        mandated.max ??
        configured.maximum ??
        configured.max,
    );

    resolvedConstraints[dimension] = {
      minimum,
      maximum,
    };

    return resolvedConstraints;
  }, {});
}

function resolveRequiredStructuredFields(
  reliabilityConfiguration,
  reliabilityPolicy,
) {
  const configuredFields = asObject(
    reliabilityConfiguration.requiredStructuredFields,
  );

  const policyFields = asObject(
    reliabilityPolicy.requiredStructuredFields,
  );

  return RELIABILITY_DIMENSIONS.reduce((resolvedFields, dimension) => {
    resolvedFields[dimension] = normalizeStringArray([
      ...asArray(configuredFields[dimension]),
      ...asArray(policyFields[dimension]),
    ]);

    return resolvedFields;
  }, {});
}

function resolvePrerequisiteDimensions(
  reliabilityConfiguration,
  reliabilityPolicy,
) {
  const configuredPrerequisites = asObject(
    reliabilityConfiguration.prerequisites ??
      reliabilityConfiguration.dimensionPrerequisites,
  );

  const policyPrerequisites = asObject(
    reliabilityPolicy.prerequisites ??
      reliabilityPolicy.dimensionPrerequisites,
  );

  return RELIABILITY_DIMENSIONS.reduce(
    (resolvedPrerequisites, dimension) => {
      resolvedPrerequisites[dimension] = normalizeStringArray([
        ...asArray(configuredPrerequisites[dimension]),
        ...asArray(policyPrerequisites[dimension]),
      ]).filter((prerequisite) =>
        RELIABILITY_DIMENSIONS.includes(prerequisite),
      );

      return resolvedPrerequisites;
    },
    {},
  );
}

function createFinding({
  definitionId,
  code,
  severity,
  dimension,
  message,
  evidence = [],
}) {
  return {
    definitionId,
    code,
    severity,
    dimension,
    message,
    evidence: deepClone(evidence),
  };
}

function sortFindings(findings) {
  return findings.slice().sort((left, right) => {
    const definitionComparison = left.definitionId.localeCompare(
      right.definitionId,
    );

    if (definitionComparison !== 0) {
      return definitionComparison;
    }

    const severityComparison =
      (SEVERITY_RANK[left.severity] ?? Number.MAX_SAFE_INTEGER) -
      (SEVERITY_RANK[right.severity] ?? Number.MAX_SAFE_INTEGER);

    if (severityComparison !== 0) {
      return severityComparison;
    }

    const dimensionComparison = left.dimension.localeCompare(
      right.dimension,
    );

    if (dimensionComparison !== 0) {
      return dimensionComparison;
    }

    return left.code.localeCompare(right.code);
  });
}

function evaluateRequiredDeclaration({
  definitionId,
  dimension,
  resolved,
  candidatePaths,
}) {
  if (resolved && isDeclared(resolved.value)) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_REQUIRED_DECLARATION_MISSING',
      severity: 'high',
      dimension,
      message: `The required ${dimension} reliability declaration is missing.`,
      evidence: [
        {
          candidatePaths: candidatePaths.slice(),
        },
      ],
    }),
  ];
}

function evaluateDeclarationConflicts({
  definition,
  definitionId,
  dimension,
  candidatePaths,
}) {
  const declaredCandidates = collectDeclaredCandidates(
    definition,
    candidatePaths,
  );

  if (declaredCandidates.length < 2) {
    return [];
  }

  const baselineCandidate = declaredCandidates[0];
  const conflictingCandidates = declaredCandidates.filter(({ value }) =>
    valuesConflict(baselineCandidate.value, value),
  );

  if (conflictingCandidates.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_DECLARATION_CONFLICT',
      severity: 'high',
      dimension,
      message: `Conflicting declarative values were found for the ${dimension} reliability dimension.`,
      evidence: declaredCandidates.map(({ path, value }) => ({
        path,
        value: deepClone(value),
      })),
    }),
  ];
}

function evaluateAllowedValues({
  definitionId,
  dimension,
  resolved,
  allowedValues,
}) {
  if (!resolved || !isDeclared(resolved.value) || allowedValues.length === 0) {
    return [];
  }

  const declaredValues = normalizeComparableStringArray(
    Array.isArray(resolved.value)
      ? resolved.value
      : isPlainObject(resolved.value)
        ? resolved.value.value ??
          resolved.value.level ??
          resolved.value.status ??
          resolved.value.classification
        : resolved.value,
  );

  if (declaredValues.length === 0) {
    return [];
  }

  const invalidValues = declaredValues.filter(
    (value) => !allowedValues.includes(value),
  );

  if (invalidValues.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_VALUE_NOT_ALLOWED',
      severity: 'high',
      dimension,
      message: `The declared ${dimension} value is not permitted by the applicable reliability configuration or policy.`,
      evidence: [
        {
          path: resolved.path,
          declaredValues,
        },
        {
          allowedValues,
        },
        {
          invalidValues,
        },
      ],
    }),
  ];
}

function resolveNumericDeclaration(value) {
  const directValue = normalizeFiniteNumber(value);

  if (directValue !== null) {
    return directValue;
  }

  if (!isPlainObject(value)) {
    return null;
  }

  const candidates = [
    value.value,
    value.level,
    value.target,
    value.threshold,
    value.minimum,
    value.maximum,
    value.percentage,
    value.rate,
    value.score,
  ];

  for (const candidate of candidates) {
    const normalizedCandidate = normalizeFiniteNumber(candidate);

    if (normalizedCandidate !== null) {
      return normalizedCandidate;
    }
  }

  return null;
}

function evaluateNumericConstraint({
  definitionId,
  dimension,
  resolved,
  numericConstraint,
}) {
  if (!resolved || !isDeclared(resolved.value)) {
    return [];
  }

  const minimum = numericConstraint.minimum;
  const maximum = numericConstraint.maximum;

  if (minimum === null && maximum === null) {
    return [];
  }

  const declaredNumericValue = resolveNumericDeclaration(resolved.value);

  if (declaredNumericValue === null) {
    return [
      createFinding({
        definitionId,
        code: 'KNOWLEDGE_RELIABILITY_NUMERIC_DECLARATION_INVALID',
        severity: 'medium',
        dimension,
        message: `The ${dimension} reliability declaration cannot be evaluated against its numeric constraints.`,
        evidence: [
          {
            path: resolved.path,
            value: deepClone(resolved.value),
          },
          {
            minimum,
            maximum,
          },
        ],
      }),
    ];
  }

  const findings = [];

  if (minimum !== null && declaredNumericValue < minimum) {
    findings.push(
      createFinding({
        definitionId,
        code: 'KNOWLEDGE_RELIABILITY_MINIMUM_NOT_MET',
        severity: 'high',
        dimension,
        message: `The declared ${dimension} reliability value is below the required minimum.`,
        evidence: [
          {
            path: resolved.path,
            declaredValue: declaredNumericValue,
            requiredMinimum: minimum,
          },
        ],
      }),
    );
  }

  if (maximum !== null && declaredNumericValue > maximum) {
    findings.push(
      createFinding({
        definitionId,
        code: 'KNOWLEDGE_RELIABILITY_MAXIMUM_EXCEEDED',
        severity: 'high',
        dimension,
        message: `The declared ${dimension} reliability value exceeds the permitted maximum.`,
        evidence: [
          {
            path: resolved.path,
            declaredValue: declaredNumericValue,
            permittedMaximum: maximum,
          },
        ],
      }),
    );
  }

  return findings;
}

function evaluateStructuredFields({
  definitionId,
  dimension,
  resolved,
  requiredFields,
}) {
  if (
    !resolved ||
    !isDeclared(resolved.value) ||
    requiredFields.length === 0
  ) {
    return [];
  }

  const declarations = asArray(resolved.value);
  const findings = [];

  declarations.forEach((declaration, declarationIndex) => {
    const declarationObject = asObject(declaration);

    if (Object.keys(declarationObject).length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_RELIABILITY_STRUCTURED_DECLARATION_INVALID',
          severity: 'medium',
          dimension,
          message: `A ${dimension} reliability declaration is not structured as required.`,
          evidence: [
            {
              path: resolved.path,
              declarationIndex,
              value: deepClone(declaration),
            },
          ],
        }),
      );

      return;
    }

    const missingFields = requiredFields.filter(
      (field) => !isDeclared(getByPath(declarationObject, field)),
    );

    if (missingFields.length > 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_RELIABILITY_STRUCTURED_FIELDS_MISSING',
          severity: 'high',
          dimension,
          message: `A ${dimension} reliability declaration omits required fields.`,
          evidence: [
            {
              path: resolved.path,
              declarationIndex,
              missingFields,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluatePrerequisites({
  definitionId,
  dimension,
  resolvedDimensions,
  prerequisites,
}) {
  const resolvedDimension = resolvedDimensions[dimension];

  if (
    !resolvedDimension ||
    !isDeclared(resolvedDimension.value) ||
    prerequisites.length === 0
  ) {
    return [];
  }

  const missingPrerequisites = prerequisites.filter(
    (prerequisite) =>
      !isDeclared(resolvedDimensions[prerequisite]?.value),
  );

  if (missingPrerequisites.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_PREREQUISITE_MISSING',
      severity: 'high',
      dimension,
      message: `The ${dimension} reliability declaration is present without its required prerequisite declarations.`,
      evidence: [
        {
          missingPrerequisites,
        },
      ],
    }),
  ];
}

function evaluateThresholdCoherence({
  definitionId,
  resolvedDimensions,
}) {
  const findings = [];

  const degradationThreshold = resolveNumericDeclaration(
    resolvedDimensions.degradationThresholds?.value,
  );

  const failureThreshold = resolveNumericDeclaration(
    resolvedDimensions.failureThresholds?.value,
  );

  if (
    degradationThreshold !== null &&
    failureThreshold !== null &&
    degradationThreshold > failureThreshold
  ) {
    findings.push(
      createFinding({
        definitionId,
        code: 'KNOWLEDGE_RELIABILITY_THRESHOLD_INCOHERENCE',
        severity: 'critical',
        dimension: 'thresholds',
        message:
          'The declared degradation threshold exceeds the declared failure threshold.',
        evidence: [
          {
            degradationThreshold,
            failureThreshold,
          },
        ],
      }),
    );
  }

  const acceptableDegradation = resolveNumericDeclaration(
    resolvedDimensions.acceptableDegradation?.value,
  );

  const unacceptableDegradation = resolveNumericDeclaration(
    resolvedDimensions.unacceptableDegradation?.value,
  );

  if (
    acceptableDegradation !== null &&
    unacceptableDegradation !== null &&
    acceptableDegradation > unacceptableDegradation
  ) {
    findings.push(
      createFinding({
        definitionId,
        code: 'KNOWLEDGE_RELIABILITY_DEGRADATION_INCOHERENCE',
        severity: 'critical',
        dimension: 'acceptableDegradation',
        message:
          'The declared acceptable degradation exceeds the declared unacceptable degradation boundary.',
        evidence: [
          {
            acceptableDegradation,
            unacceptableDegradation,
          },
        ],
      }),
    );
  }

  return findings;
}

function evaluateTargetEvidenceAlignment({
  definitionId,
  resolvedDimensions,
}) {
  const reliabilityTargetDeclared = isDeclared(
    resolvedDimensions.reliabilityTargets?.value,
  );

  const evidenceDeclared = isDeclared(
    resolvedDimensions.reliabilityEvidence?.value,
  );

  const validationDeclared = isDeclared(
    resolvedDimensions.reliabilityValidation?.value,
  );

  const verificationDeclared = isDeclared(
    resolvedDimensions.reliabilityVerification?.value,
  );

  const testingDeclared = isDeclared(
    resolvedDimensions.reliabilityTesting?.value,
  );

  if (!reliabilityTargetDeclared) {
    return [];
  }

  const missingSupportingDeclarations = [];

  if (!evidenceDeclared) {
    missingSupportingDeclarations.push('reliabilityEvidence');
  }

  if (!validationDeclared) {
    missingSupportingDeclarations.push('reliabilityValidation');
  }

  if (!verificationDeclared) {
    missingSupportingDeclarations.push('reliabilityVerification');
  }

  if (!testingDeclared) {
    missingSupportingDeclarations.push('reliabilityTesting');
  }

  if (missingSupportingDeclarations.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_TARGET_NOT_SUBSTANTIATED',
      severity: 'high',
      dimension: 'reliabilityTargets',
      message:
        'Declared reliability targets are not fully supported by validation, verification, testing and evidence declarations.',
      evidence: [
        {
          missingSupportingDeclarations,
        },
      ],
    }),
  ];
}

function evaluateFailureManagement({
  definitionId,
  resolvedDimensions,
}) {
  const failureDeclarationDimensions = [
    'failureIdentification',
    'failureClassification',
    'failureCategories',
    'failureOwnership',
    'failureResponsibility',
    'failureContainment',
    'failureRecovery',
    'failureRemediation',
    'failureEscalation',
  ];

  const declaredFailureDimensions = failureDeclarationDimensions.filter(
    (dimension) => isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (declaredFailureDimensions.length === 0) {
    return [];
  }

  const mandatoryFailureDimensions = [
    'failureIdentification',
    'failureOwnership',
    'failureResponsibility',
    'failureContainment',
    'failureRecovery',
    'failureRemediation',
    'failureEscalation',
  ];

  const missingFailureDimensions = mandatoryFailureDimensions.filter(
    (dimension) => !isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (missingFailureDimensions.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_FAILURE_MANAGEMENT_INCOMPLETE',
      severity: 'critical',
      dimension: 'failureIdentification',
      message:
        'The declared reliability failure-management model is incomplete.',
      evidence: [
        {
          declaredFailureDimensions,
          missingFailureDimensions,
        },
      ],
    }),
  ];
}

function evaluateProtectionCompleteness({
  definitionId,
  resolvedDimensions,
}) {
  const protectionDimensions = [
    'metadataReliabilityProtection',
    'configurationReliabilityProtection',
    'policyReliabilityProtection',
  ];

  const declaredProtections = protectionDimensions.filter((dimension) =>
    isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (
    declaredProtections.length === 0 ||
    declaredProtections.length === protectionDimensions.length
  ) {
    return [];
  }

  const missingProtections = protectionDimensions.filter(
    (dimension) => !declaredProtections.includes(dimension),
  );

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_PROTECTION_INCOMPLETE',
      severity: 'high',
      dimension: 'metadataReliabilityProtection',
      message:
        'Reliability protection is declared for only a subset of metadata, configuration and policy.',
      evidence: [
        {
          declaredProtections,
          missingProtections,
        },
      ],
    }),
  ];
}

function evaluateReviewModel({
  definitionId,
  resolvedDimensions,
}) {
  const reviewDimensions = [
    'reviewFrequencies',
    'reviewTriggers',
    'reviewCriteria',
    'reviewOutcomes',
  ];

  const declaredReviewDimensions = reviewDimensions.filter((dimension) =>
    isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (declaredReviewDimensions.length === 0) {
    return [];
  }

  const missingReviewDimensions = reviewDimensions.filter(
    (dimension) => !declaredReviewDimensions.includes(dimension),
  );

  if (missingReviewDimensions.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_REVIEW_MODEL_INCOMPLETE',
      severity: 'medium',
      dimension: 'reviewCriteria',
      message:
        'The declared reliability review model does not include all required review elements.',
      evidence: [
        {
          declaredReviewDimensions,
          missingReviewDimensions,
        },
      ],
    }),
  ];
}

function evaluateHumanAuthority({
  definitionId,
  resolvedDimensions,
}) {
  const interventionDimensions = [
    'humanIntervention',
    'humanOverride',
    'humanStopAuthority',
    'humanCorrectionAuthority',
    'humanRemediationAuthority',
  ];

  const humanInterventionDeclared = interventionDimensions.some(
    (dimension) => isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (!humanInterventionDeclared) {
    return [];
  }

  const missingGovernanceDeclarations = [
    'responsibility',
    'authority',
    'decisionRights',
  ].filter(
    (dimension) => !isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (missingGovernanceDeclarations.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RELIABILITY_HUMAN_AUTHORITY_UNDEFINED',
      severity: 'high',
      dimension: 'humanIntervention',
      message:
        'Human reliability intervention is declared without complete responsibility, authority and decision-right declarations.',
      evidence: [
        {
          missingGovernanceDeclarations,
        },
      ],
    }),
  ];
}

function evaluateAuthorizedDeclarations({
  definitionId,
  dimension,
  resolved,
  reliabilityPolicy,
}) {
  if (!resolved || !isDeclared(resolved.value)) {
    return [];
  }

  const declarations = asArray(resolved.value);
  const findings = [];

  const requiredFields = normalizeStringArray(
    reliabilityPolicy.authorizationRequiredFields ?? [
      'id',
      'authority',
      'rationale',
      'scope',
      'status',
    ],
  );

  const allowedStatuses = normalizeComparableStringArray(
    reliabilityPolicy.authorizationAllowedStatuses ?? [
      'approved',
      'authorized',
    ],
  );

  declarations.forEach((declaration, declarationIndex) => {
    const declarationObject = asObject(declaration);

    if (Object.keys(declarationObject).length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_RELIABILITY_AUTHORIZATION_INVALID',
          severity: 'high',
          dimension,
          message: `A declared reliability ${dimension} is not a structured authorization declaration.`,
          evidence: [
            {
              declarationIndex,
              value: deepClone(declaration),
            },
          ],
        }),
      );

      return;
    }

    const missingFields = requiredFields.filter(
      (field) => !isDeclared(getByPath(declarationObject, field)),
    );

    if (missingFields.length > 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_RELIABILITY_AUTHORIZATION_INCOMPLETE',
          severity: 'high',
          dimension,
          message: `A declared reliability ${dimension} omits required authorization fields.`,
          evidence: [
            {
              declarationIndex,
              missingFields,
            },
          ],
        }),
      );
    }

    const status = normalizeComparableString(declarationObject.status);

    if (
      status &&
      allowedStatuses.length > 0 &&
      !allowedStatuses.includes(status)
    ) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_RELIABILITY_AUTHORIZATION_STATUS_INVALID',
          severity: 'critical',
          dimension,
          message: `A declared reliability ${dimension} does not have an authorized status.`,
          evidence: [
            {
              declarationIndex,
              status,
              allowedStatuses,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function resolveReliabilityStatus(findings) {
  if (findings.some((finding) => finding.severity === 'critical')) {
    return 'unreliable';
  }

  if (findings.length > 0) {
    return 'partially-reliable';
  }

  return 'reliable';
}

function evaluateReliabilityDefinition({
  definition,
  definitionId,
  requiredDimensions,
  reliabilityPaths,
  allowedValues,
  numericConstraints,
  requiredStructuredFields,
  prerequisiteDimensions,
  reliabilityPolicy,
}) {
  const resolvedDimensions = RELIABILITY_DIMENSIONS.reduce(
    (resolvedDeclarations, dimension) => {
      resolvedDeclarations[dimension] = resolveFirstDeclared(
        definition,
        reliabilityPaths[dimension] ?? [],
      );

      return resolvedDeclarations;
    },
    {},
  );

  const findings = [];

  requiredDimensions.forEach((dimension) => {
    findings.push(
      ...evaluateRequiredDeclaration({
        definitionId,
        dimension,
        resolved: resolvedDimensions[dimension],
        candidatePaths: reliabilityPaths[dimension] ?? [],
      }),
    );
  });

  RELIABILITY_DIMENSIONS.forEach((dimension) => {
    findings.push(
      ...evaluateDeclarationConflicts({
        definition,
        definitionId,
        dimension,
        candidatePaths: reliabilityPaths[dimension] ?? [],
      }),
    );

    findings.push(
      ...evaluateAllowedValues({
        definitionId,
        dimension,
        resolved: resolvedDimensions[dimension],
        allowedValues: allowedValues[dimension] ?? [],
      }),
    );

    findings.push(
      ...evaluateNumericConstraint({
        definitionId,
        dimension,
        resolved: resolvedDimensions[dimension],
        numericConstraint: numericConstraints[dimension] ?? {
          minimum: null,
          maximum: null,
        },
      }),
    );

    findings.push(
      ...evaluateStructuredFields({
        definitionId,
        dimension,
        resolved: resolvedDimensions[dimension],
        requiredFields: requiredStructuredFields[dimension] ?? [],
      }),
    );

    findings.push(
      ...evaluatePrerequisites({
        definitionId,
        dimension,
        resolvedDimensions,
        prerequisites: prerequisiteDimensions[dimension] ?? [],
      }),
    );
  });

  findings.push(
    ...evaluateThresholdCoherence({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateTargetEvidenceAlignment({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateFailureManagement({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateProtectionCompleteness({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateReviewModel({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateHumanAuthority({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateAuthorizedDeclarations({
      definitionId,
      dimension: 'authorizedExceptions',
      resolved: resolvedDimensions.authorizedExceptions,
      reliabilityPolicy,
    }),
    ...evaluateAuthorizedDeclarations({
      definitionId,
      dimension: 'authorizedExemptions',
      resolved: resolvedDimensions.authorizedExemptions,
      reliabilityPolicy,
    }),
    ...evaluateAuthorizedDeclarations({
      definitionId,
      dimension: 'authorizedDerogations',
      resolved: resolvedDimensions.authorizedDerogations,
      reliabilityPolicy,
    }),
  );

  const sortedFindings = sortFindings(findings);

  const declaredDimensions = RELIABILITY_DIMENSIONS.filter((dimension) =>
    isDeclared(resolvedDimensions[dimension]?.value),
  );

  const omittedDimensions = requiredDimensions.filter(
    (dimension) => !declaredDimensions.includes(dimension),
  );

  const conflictCount = sortedFindings.filter((finding) =>
    finding.code.includes('CONFLICT'),
  ).length;

  const gapCount = sortedFindings.filter(
    (finding) =>
      finding.code ===
        'KNOWLEDGE_RELIABILITY_REQUIRED_DECLARATION_MISSING' ||
      finding.code ===
        'KNOWLEDGE_RELIABILITY_STRUCTURED_FIELDS_MISSING' ||
      finding.code ===
        'KNOWLEDGE_RELIABILITY_PREREQUISITE_MISSING' ||
      finding.code ===
        'KNOWLEDGE_RELIABILITY_TARGET_NOT_SUBSTANTIATED' ||
      finding.code ===
        'KNOWLEDGE_RELIABILITY_FAILURE_MANAGEMENT_INCOMPLETE' ||
      finding.code ===
        'KNOWLEDGE_RELIABILITY_PROTECTION_INCOMPLETE' ||
      finding.code ===
        'KNOWLEDGE_RELIABILITY_REVIEW_MODEL_INCOMPLETE',
  ).length;

  return {
    definitionId,
    reliabilityStatus: resolveReliabilityStatus(sortedFindings),
    declaredDimensions,
    omittedDimensions,
    conflictCount,
    reliabilityGapCount: gapCount,
    resolvedDeclarations: RELIABILITY_DIMENSIONS.reduce(
      (declarations, dimension) => {
        const resolved = resolvedDimensions[dimension];

        declarations[dimension] = {
          declared: isDeclared(resolved?.value),
          sourcePath: resolved?.path ?? null,
          value: isDeclared(resolved?.value)
            ? deepClone(resolved.value)
            : null,
        };

        return declarations;
      },
      {},
    ),
    findings: sortedFindings,
  };
}

function buildSummary(definitionReports) {
  const findings = definitionReports.flatMap(
    (definitionReport) => definitionReport.findings,
  );

  const countBySeverity = Object.keys(SEVERITY_RANK).reduce(
    (counts, severity) => {
      counts[severity] = findings.filter(
        (finding) => finding.severity === severity,
      ).length;

      return counts;
    },
    {},
  );

  const countByStatus = [
    'reliable',
    'partially-reliable',
    'unreliable',
  ].reduce((counts, status) => {
    counts[status] = definitionReports.filter(
      (definitionReport) =>
        definitionReport.reliabilityStatus === status,
    ).length;

    return counts;
  }, {});

  return {
    definitionsEvaluated: definitionReports.length,
    findingsTotal: findings.length,
    reliabilityGapsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.reliabilityGapCount,
      0,
    ),
    reliabilityConflictsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.conflictCount,
      0,
    ),
    countBySeverity,
    countByStatus,
  };
}

function resolveReportStatus(definitionReports) {
  if (definitionReports.length === 0) {
    return 'not-evaluable';
  }

  return definitionReports
    .map((definitionReport) => definitionReport.reliabilityStatus)
    .sort(
      (left, right) =>
        (RELIABILITY_STATUS_RANK[left] ?? Number.MAX_SAFE_INTEGER) -
        (RELIABILITY_STATUS_RANK[right] ?? Number.MAX_SAFE_INTEGER),
    )[0];
}

export class AIEnterprisePipelineKnowledgeReliabilityStage {
  execute({ metadata = {}, configuration = {}, policy = {} } = {}) {
    const normalizedMetadata = asObject(metadata);
    const normalizedConfiguration = asObject(configuration);
    const normalizedPolicy = asObject(policy);

    const reliabilityConfiguration = resolveReliabilityConfiguration(
      normalizedConfiguration,
    );

    const reliabilityPolicy = resolveReliabilityPolicy(normalizedPolicy);

    const requiredDimensions = resolveRequiredDimensions(
      reliabilityConfiguration,
      reliabilityPolicy,
    );

    const reliabilityPaths = resolveReliabilityPaths(
      reliabilityConfiguration,
      reliabilityPolicy,
    );

    const allowedValues = resolveAllowedValues(
      reliabilityConfiguration,
      reliabilityPolicy,
    );

    const numericConstraints = resolveNumericConstraints(
      reliabilityConfiguration,
      reliabilityPolicy,
    );

    const requiredStructuredFields = resolveRequiredStructuredFields(
      reliabilityConfiguration,
      reliabilityPolicy,
    );

    const prerequisiteDimensions = resolvePrerequisiteDimensions(
      reliabilityConfiguration,
      reliabilityPolicy,
    );

    const definitions = resolveDefinitions(normalizedMetadata);

    const definitionReports = definitions
      .map((definition, index) => ({
        definition,
        definitionId: normalizeDefinitionIdentifier(definition, index),
      }))
      .sort((left, right) =>
        left.definitionId.localeCompare(right.definitionId),
      )
      .map(({ definition, definitionId }) =>
        evaluateReliabilityDefinition({
          definition,
          definitionId,
          requiredDimensions,
          reliabilityPaths,
          allowedValues,
          numericConstraints,
          requiredStructuredFields,
          prerequisiteDimensions,
          reliabilityPolicy,
        }),
      );

    const report = {
      stage: {
        id: STAGE_ID,
        domain: STAGE_DOMAIN,
        capability: STAGE_CAPABILITY,
      },
      evaluation: {
        deterministic: true,
        sideEffectFree: true,
        sources: ['metadata', 'configuration', 'policy'],
        requiredDimensions: requiredDimensions.slice(),
      },
      status: resolveReportStatus(definitionReports),
      summary: buildSummary(definitionReports),
      definitions: definitionReports,
    };

    return deepFreeze(report);
  }
}