const STAGE_ID = 'AIEnterprisePipelineKnowledgeResilienceStage';
const STAGE_DOMAIN = 'knowledge';
const STAGE_CAPABILITY = 'resilience';

const RESILIENCE_DIMENSIONS = Object.freeze([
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
  'detectiveControls',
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
  'availability',
  'continuity',
  'consistency',
  'completeness',
  'integrity',
  'accuracy',
  'timeliness',
  'freshness',
  'validity',
  'stability',
  'repeatability',
  'reproducibility',
  'predictability',
  'determinism',
  'resilienceLevels',
  'resilienceTargets',
  'resilienceIndicators',
  'resilienceMeasures',
  'resilienceStates',
  'resilienceReadiness',
  'sourceResilience',
  'dependencyResilience',
  'schemaResilience',
  'taxonomyResilience',
  'ontologyResilience',
  'referenceResilience',
  'linkResilience',
  'provenanceResilience',
  'lineageResilience',
  'versionResilience',
  'replicationResilience',
  'distributionResilience',
  'retentionResilience',
  'transformationResilience',
  'migrationResilience',
  'changeResilience',
  'validation',
  'verification',
  'testing',
  'stressTesting',
  'boundaryTesting',
  'adverseConditionTesting',
  'failureTesting',
  'changeTesting',
  'regressionTesting',
  'evidence',
  'records',
  'attestations',
  'acknowledgements',
  'traceability',
  'auditability',
  'reviewability',
  'explainability',
  'transparency',
  'accountabilityEvidence',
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
  'resilienceByDesign',
  'resilienceByDefault',
  'metadataProtection',
  'configurationProtection',
  'policyProtection',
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
  'limits',
  'constraints',
  'ownership',
  'responsibility',
  'accountability',
  'authority',
  'decisionRights',
  'applicablePolicies',
  'objectives',
  'criteria',
  'controls',
  'tolerances',
  'thresholds',
  'degradationThresholds',
  'failureThresholds',
  'expectedBehavior',
  'continuity',
  'integrity',
  'availability',
  'recoveryControls',
  'resilienceTargets',
  'resilienceIndicators',
  'resilienceStates',
  'resilienceReadiness',
  'validation',
  'verification',
  'testing',
  'failureIdentification',
  'failureContainment',
  'failureRecovery',
  'failureRemediation',
  'failureEscalation',
  'exceptionManagement',
  'escalationProcedures',
  'resilienceByDesign',
  'resilienceByDefault',
  'metadataProtection',
  'configurationProtection',
  'policyProtection',
  'monitoringDeclarations',
  'reviewFrequencies',
  'reviewTriggers',
  'reviewCriteria',
]);

const DEFAULT_RESILIENCE_PATHS = Object.freeze(
  RESILIENCE_DIMENSIONS.reduce((paths, dimension) => {
    paths[dimension] = Object.freeze([
      `resilience.${dimension}`,
      `knowledgeResilience.${dimension}`,
      `knowledge.resilience.${dimension}`,
      dimension,
    ]);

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
      .sort()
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

function normalizeStringArray(value) {
  const normalized = asArray(value)
    .map((item) => normalizeString(item))
    .filter(Boolean);

  return Array.from(new Set(normalized)).sort((left, right) =>
    left.localeCompare(right),
  );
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

function resolveFirstDeclared(source, candidatePaths) {
  for (const path of candidatePaths) {
    const value = getByPath(source, path);

    if (isDeclared(value)) {
      return Object.freeze({
        path,
        value,
      });
    }
  }

  return Object.freeze({
    path: null,
    value: undefined,
  });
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

function resolveResilienceConfiguration(configuration) {
  return asObject(
    configuration.knowledgeResilience ??
      configuration.resilience ??
      configuration.knowledge?.resilience,
  );
}

function resolveResiliencePolicy(policy) {
  return asObject(
    policy.knowledgeResilience ??
      policy.resilience ??
      policy.knowledge?.resilience,
  );
}

function resolveRequiredDimensions(resilienceConfiguration, resiliencePolicy) {
  const configured = normalizeStringArray(
    resilienceConfiguration.requiredDimensions ??
      resilienceConfiguration.requiredResilienceDimensions,
  );

  const mandated = normalizeStringArray(
    resiliencePolicy.requiredDimensions ??
      resiliencePolicy.mandatoryDimensions ??
      resiliencePolicy.requiredResilienceDimensions,
  );

  const resolved = Array.from(new Set([...configured, ...mandated])).filter(
    (dimension) => RESILIENCE_DIMENSIONS.includes(dimension),
  );

  return resolved.length > 0
    ? resolved
    : DEFAULT_REQUIRED_DIMENSIONS.slice();
}

function resolveResiliencePaths(resilienceConfiguration, resiliencePolicy) {
  const configuredPaths = asObject(resilienceConfiguration.paths);
  const policyPaths = asObject(resiliencePolicy.paths);

  return RESILIENCE_DIMENSIONS.reduce((resolved, dimension) => {
    const customPaths = normalizeStringArray([
      ...asArray(configuredPaths[dimension]),
      ...asArray(policyPaths[dimension]),
    ]);

    resolved[dimension] = Array.from(
      new Set([
        ...customPaths,
        ...(DEFAULT_RESILIENCE_PATHS[dimension] ?? []),
      ]),
    );

    return resolved;
  }, {});
}

function resolveAllowedValues(resilienceConfiguration, resiliencePolicy) {
  const configured = asObject(resilienceConfiguration.allowedValues);
  const mandated = asObject(resiliencePolicy.allowedValues);

  return RESILIENCE_DIMENSIONS.reduce((resolved, dimension) => {
    resolved[dimension] = normalizeStringArray([
      ...asArray(configured[dimension]),
      ...asArray(mandated[dimension]),
    ]);

    return resolved;
  }, {});
}

function resolveRequiredFields(resilienceConfiguration, resiliencePolicy) {
  const configured = asObject(resilienceConfiguration.requiredFields);
  const mandated = asObject(resiliencePolicy.requiredFields);

  return RESILIENCE_DIMENSIONS.reduce((resolved, dimension) => {
    resolved[dimension] = normalizeStringArray([
      ...asArray(configured[dimension]),
      ...asArray(mandated[dimension]),
    ]);

    return resolved;
  }, {});
}

function stableSerialize(value) {
  if (value === null) {
    return 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }

  if (isPlainObject(value)) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`)
      .join(',')}}`;
  }

  return JSON.stringify(value);
}

function valuesConflict(left, right) {
  return stableSerialize(left) !== stableSerialize(right);
}

function collectDeclaredCandidates(definition, candidatePaths) {
  return candidatePaths
    .map((path) => ({
      path,
      value: getByPath(definition, path),
    }))
    .filter(({ value }) => isDeclared(value));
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

    const dimensionComparison = left.dimension.localeCompare(right.dimension);

    if (dimensionComparison !== 0) {
      return dimensionComparison;
    }

    return left.code.localeCompare(right.code);
  });
}

function evaluateDeclarationConflicts({
  definition,
  definitionId,
  dimension,
  candidatePaths,
}) {
  const candidates = collectDeclaredCandidates(definition, candidatePaths);

  if (candidates.length < 2) {
    return [];
  }

  const baseline = candidates[0];

  const conflictingCandidates = candidates.filter(({ value }) =>
    valuesConflict(baseline.value, value),
  );

  if (conflictingCandidates.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RESILIENCE_DECLARATION_CONFLICT',
      severity: 'high',
      dimension,
      message: `Conflicting declarative values were found for the ${dimension} resilience dimension.`,
      evidence: candidates.map(({ path, value }) => ({
        path,
        value: deepClone(value),
      })),
    }),
  ];
}

function evaluateAllowedValue({
  definitionId,
  dimension,
  resolved,
  allowedValues,
}) {
  if (!isDeclared(resolved.value) || allowedValues.length === 0) {
    return [];
  }

  const declaredValues = normalizeStringArray(
    Array.isArray(resolved.value) ? resolved.value : [resolved.value],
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
      code: 'KNOWLEDGE_RESILIENCE_VALUE_NOT_ALLOWED',
      severity: 'high',
      dimension,
      message: `The declared ${dimension} value is not permitted by the applicable resilience configuration or policy.`,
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

function evaluateRequiredFields({
  definitionId,
  dimension,
  resolved,
  requiredFields,
}) {
  if (
    !isDeclared(resolved.value) ||
    requiredFields.length === 0 ||
    !isPlainObject(resolved.value)
  ) {
    return [];
  }

  const missingFields = requiredFields.filter(
    (field) => !isDeclared(getByPath(resolved.value, field)),
  );

  if (missingFields.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RESILIENCE_DECLARATION_INCOMPLETE',
      severity: 'high',
      dimension,
      message: `The declared ${dimension} resilience structure omits required fields.`,
      evidence: [
        {
          path: resolved.path,
          missingFields,
        },
      ],
    }),
  ];
}

function normalizeComparableNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : null;
  }

  if (isPlainObject(value)) {
    const candidates = [
      value.value,
      value.threshold,
      value.limit,
      value.maximum,
      value.minimum,
      value.target,
    ];

    for (const candidate of candidates) {
      const normalized = normalizeComparableNumber(candidate);

      if (normalized !== null) {
        return normalized;
      }
    }
  }

  return null;
}

function evaluateThresholdCoherence({
  definitionId,
  resolvedDimensions,
}) {
  const degradationThreshold = normalizeComparableNumber(
    resolvedDimensions.degradationThresholds?.value,
  );

  const failureThreshold = normalizeComparableNumber(
    resolvedDimensions.failureThresholds?.value,
  );

  if (
    degradationThreshold === null ||
    failureThreshold === null ||
    degradationThreshold <= failureThreshold
  ) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RESILIENCE_THRESHOLD_INCOHERENCE',
      severity: 'critical',
      dimension: 'thresholds',
      message:
        'The declared degradation threshold exceeds the declared failure threshold.',
      evidence: [
        {
          degradationThreshold,
          degradationThresholdPath:
            resolvedDimensions.degradationThresholds?.path ?? null,
        },
        {
          failureThreshold,
          failureThresholdPath:
            resolvedDimensions.failureThresholds?.path ?? null,
        },
      ],
    }),
  ];
}

function evaluateRecoveryDeclaration({
  definitionId,
  resolvedDimensions,
}) {
  const failureDeclared = [
    resolvedDimensions.failureThresholds?.value,
    resolvedDimensions.failureIdentification?.value,
    resolvedDimensions.failureClassification?.value,
    resolvedDimensions.failureCategories?.value,
  ].some((value) => isDeclared(value));

  if (!failureDeclared) {
    return [];
  }

  const requiredRecoveryDimensions = [
    'failureContainment',
    'failureRecovery',
    'failureRemediation',
    'failureEscalation',
  ];

  const missingRecoveryDimensions = requiredRecoveryDimensions.filter(
    (dimension) => !isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (missingRecoveryDimensions.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RESILIENCE_FAILURE_RECOVERY_GAP',
      severity: 'critical',
      dimension: 'failureRecovery',
      message:
        'Failure declarations exist without a complete declarative containment, recovery, remediation and escalation model.',
      evidence: [
        {
          missingRecoveryDimensions,
        },
      ],
    }),
  ];
}

function evaluateProtectionCoverage({
  definitionId,
  resolvedDimensions,
}) {
  const protectionDimensions = [
    'metadataProtection',
    'configurationProtection',
    'policyProtection',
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

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RESILIENCE_PROTECTION_COVERAGE_GAP',
      severity: 'high',
      dimension: 'metadataProtection',
      message:
        'Resilience protection is declared for only part of the permitted declarative sources.',
      evidence: [
        {
          declaredProtections,
          missingProtections: protectionDimensions.filter(
            (dimension) => !declaredProtections.includes(dimension),
          ),
        },
      ],
    }),
  ];
}

function evaluateMonitoringReviewAlignment({
  definitionId,
  resolvedDimensions,
}) {
  const monitoringDeclared = isDeclared(
    resolvedDimensions.monitoringDeclarations?.value,
  );

  const reviewDimensions = [
    'reviewFrequencies',
    'reviewTriggers',
    'reviewCriteria',
  ];

  const missingReviewDimensions = reviewDimensions.filter(
    (dimension) => !isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (!monitoringDeclared || missingReviewDimensions.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RESILIENCE_REVIEW_MODEL_INCOMPLETE',
      severity: 'high',
      dimension: 'monitoringDeclarations',
      message:
        'Resilience monitoring is declared without a complete declarative review model.',
      evidence: [
        {
          missingReviewDimensions,
        },
      ],
    }),
  ];
}

function evaluateExceptionDeclarations({
  definitionId,
  resolvedDimensions,
  resiliencePolicy,
}) {
  const exceptionDimensions = [
    'authorizedExceptions',
    'authorizedExemptions',
    'authorizedDerogations',
  ];

  const requiredFields = normalizeStringArray(
    resiliencePolicy.exceptionRequiredFields ?? [
      'id',
      'authority',
      'rationale',
      'scope',
      'status',
    ],
  );

  const allowedStatuses = normalizeStringArray(
    resiliencePolicy.exceptionAllowedStatuses ?? [
      'approved',
      'authorized',
    ],
  );

  const findings = [];

  exceptionDimensions.forEach((dimension) => {
    const declarations = asArray(
      resolvedDimensions[dimension]?.value,
    ).filter((declaration) => isDeclared(declaration));

    declarations.forEach((declaration, index) => {
      const declarationObject = asObject(declaration);

      if (Object.keys(declarationObject).length === 0) {
        findings.push(
          createFinding({
            definitionId,
            code: 'KNOWLEDGE_RESILIENCE_EXCEPTION_INVALID',
            severity: 'high',
            dimension,
            message:
              'A declared resilience exception, exemption or derogation is not a structured declaration.',
            evidence: [
              {
                declarationIndex: index,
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
            code: 'KNOWLEDGE_RESILIENCE_EXCEPTION_INCOMPLETE',
            severity: 'high',
            dimension,
            message:
              'A declared resilience exception, exemption or derogation omits required authorization fields.',
            evidence: [
              {
                declarationIndex: index,
                missingFields,
              },
            ],
          }),
        );
      }

      const status = normalizeString(declarationObject.status);

      if (
        status &&
        allowedStatuses.length > 0 &&
        !allowedStatuses.includes(status)
      ) {
        findings.push(
          createFinding({
            definitionId,
            code: 'KNOWLEDGE_RESILIENCE_EXCEPTION_NOT_AUTHORIZED',
            severity: 'critical',
            dimension,
            message:
              'A declared resilience exception, exemption or derogation does not have an authorized status.',
            evidence: [
              {
                declarationIndex: index,
                status,
                allowedStatuses,
              },
            ],
          }),
        );
      }
    });
  });

  return findings;
}

function evaluateHumanAuthority({
  definitionId,
  resolvedDimensions,
}) {
  const humanControlDeclared = [
    resolvedDimensions.humanReview?.value,
    resolvedDimensions.humanValidation?.value,
    resolvedDimensions.humanApproval?.value,
    resolvedDimensions.humanIntervention?.value,
    resolvedDimensions.humanOverride?.value,
  ].some((value) => isDeclared(value));

  if (!humanControlDeclared) {
    return [];
  }

  const authorityDimensions = [
    'humanStopAuthority',
    'humanCorrectionAuthority',
    'humanRemediationAuthority',
  ];

  const missingAuthorityDimensions = authorityDimensions.filter(
    (dimension) => !isDeclared(resolvedDimensions[dimension]?.value),
  );

  if (missingAuthorityDimensions.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_RESILIENCE_HUMAN_AUTHORITY_GAP',
      severity: 'high',
      dimension: 'humanIntervention',
      message:
        'Human resilience controls are declared without complete stop, correction and remediation authority.',
      evidence: [
        {
          missingAuthorityDimensions,
        },
      ],
    }),
  ];
}

function evaluateResilienceDefinition({
  definition,
  definitionId,
  requiredDimensions,
  resiliencePaths,
  allowedValues,
  requiredFields,
  resiliencePolicy,
}) {
  const resolvedDimensions = RESILIENCE_DIMENSIONS.reduce(
    (resolved, dimension) => {
      resolved[dimension] = resolveFirstDeclared(
        definition,
        resiliencePaths[dimension] ?? [],
      );

      return resolved;
    },
    {},
  );

  const findings = [];

  requiredDimensions.forEach((dimension) => {
    const resolved = resolvedDimensions[dimension];

    if (!resolved || !isDeclared(resolved.value)) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_RESILIENCE_REQUIRED_DECLARATION_MISSING',
          severity: 'high',
          dimension,
          message: `The required ${dimension} resilience declaration is missing.`,
          evidence: [
            {
              candidatePaths: resiliencePaths[dimension] ?? [],
            },
          ],
        }),
      );
    }
  });

  RESILIENCE_DIMENSIONS.forEach((dimension) => {
    findings.push(
      ...evaluateDeclarationConflicts({
        definition,
        definitionId,
        dimension,
        candidatePaths: resiliencePaths[dimension] ?? [],
      }),
    );

    findings.push(
      ...evaluateAllowedValue({
        definitionId,
        dimension,
        resolved: resolvedDimensions[dimension],
        allowedValues: allowedValues[dimension] ?? [],
      }),
    );

    findings.push(
      ...evaluateRequiredFields({
        definitionId,
        dimension,
        resolved: resolvedDimensions[dimension],
        requiredFields: requiredFields[dimension] ?? [],
      }),
    );
  });

  findings.push(
    ...evaluateThresholdCoherence({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateRecoveryDeclaration({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateProtectionCoverage({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateMonitoringReviewAlignment({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateExceptionDeclarations({
      definitionId,
      resolvedDimensions,
      resiliencePolicy,
    }),
    ...evaluateHumanAuthority({
      definitionId,
      resolvedDimensions,
    }),
  );

  const sortedFindings = sortFindings(findings);

  const declaredDimensions = RESILIENCE_DIMENSIONS.filter((dimension) =>
    isDeclared(resolvedDimensions[dimension]?.value),
  );

  const omittedDimensions = requiredDimensions.filter(
    (dimension) => !declaredDimensions.includes(dimension),
  );

  const conflictCount = sortedFindings.filter(
    (finding) =>
      finding.code === 'KNOWLEDGE_RESILIENCE_DECLARATION_CONFLICT',
  ).length;

  const gapCount = sortedFindings.filter(
    (finding) =>
      finding.code ===
        'KNOWLEDGE_RESILIENCE_REQUIRED_DECLARATION_MISSING' ||
      finding.code ===
        'KNOWLEDGE_RESILIENCE_DECLARATION_INCOMPLETE' ||
      finding.code.endsWith('_GAP') ||
      finding.code ===
        'KNOWLEDGE_RESILIENCE_REVIEW_MODEL_INCOMPLETE',
  ).length;

  const criticalFindingPresent = sortedFindings.some(
    (finding) => finding.severity === 'critical',
  );

  return {
    definitionId,
    resilienceStatus: criticalFindingPresent
      ? 'non-resilient'
      : sortedFindings.length > 0
        ? 'partially-resilient'
        : 'resilient',
    declaredDimensions,
    omittedDimensions,
    conflictCount,
    resilienceGapCount: gapCount,
    resolvedDeclarations: RESILIENCE_DIMENSIONS.reduce(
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
    'resilient',
    'partially-resilient',
    'non-resilient',
  ].reduce((counts, status) => {
    counts[status] = definitionReports.filter(
      (definitionReport) =>
        definitionReport.resilienceStatus === status,
    ).length;

    return counts;
  }, {});

  return {
    definitionsEvaluated: definitionReports.length,
    findingsTotal: findings.length,
    resilienceGapsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.resilienceGapCount,
      0,
    ),
    resilienceConflictsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.conflictCount,
      0,
    ),
    countBySeverity,
    countByStatus,
  };
}

export class AIEnterprisePipelineKnowledgeResilienceStage {
  execute({ metadata = {}, configuration = {}, policy = {} } = {}) {
    const normalizedMetadata = asObject(metadata);
    const normalizedConfiguration = asObject(configuration);
    const normalizedPolicy = asObject(policy);

    const resilienceConfiguration = resolveResilienceConfiguration(
      normalizedConfiguration,
    );

    const resiliencePolicy = resolveResiliencePolicy(
      normalizedPolicy,
    );

    const requiredDimensions = resolveRequiredDimensions(
      resilienceConfiguration,
      resiliencePolicy,
    );

    const resiliencePaths = resolveResiliencePaths(
      resilienceConfiguration,
      resiliencePolicy,
    );

    const allowedValues = resolveAllowedValues(
      resilienceConfiguration,
      resiliencePolicy,
    );

    const requiredFields = resolveRequiredFields(
      resilienceConfiguration,
      resiliencePolicy,
    );

    const definitions = resolveDefinitions(normalizedMetadata);

    const definitionReports = definitions
      .map((definition, index) => ({
        definition,
        definitionId: normalizeDefinitionIdentifier(
          definition,
          index,
        ),
      }))
      .sort((left, right) =>
        left.definitionId.localeCompare(right.definitionId),
      )
      .map(({ definition, definitionId }) =>
        evaluateResilienceDefinition({
          definition,
          definitionId,
          requiredDimensions,
          resiliencePaths,
          allowedValues,
          requiredFields,
          resiliencePolicy,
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
        immutable: true,
        sideEffectFree: true,
        knowledgeOnly: true,
        sources: ['metadata', 'configuration', 'policy'],
        requiredDimensions: requiredDimensions.slice(),
      },
      status:
        definitionReports.length === 0
          ? 'not-evaluable'
          : definitionReports.some(
                (definitionReport) =>
                  definitionReport.resilienceStatus ===
                  'non-resilient',
              )
            ? 'non-resilient'
            : definitionReports.some(
                  (definitionReport) =>
                    definitionReport.resilienceStatus ===
                    'partially-resilient',
                )
              ? 'partially-resilient'
              : 'resilient',
      summary: buildSummary(definitionReports),
      definitions: definitionReports,
    };

    return deepFreeze(report);
  }
}