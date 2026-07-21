const STAGE_ID = 'AIEnterprisePipelineKnowledgeComplianceStage';
const STAGE_DOMAIN = 'knowledge';
const STAGE_CAPABILITY = 'compliance';

const COMPLIANCE_DIMENSIONS = Object.freeze([
  'mandatoryRequirements',
  'applicableStandards',
  'applicableFrameworks',
  'applicablePolicies',
  'applicableControls',
  'declarativeObligations',
  'regulatoryConstraints',
  'organizationalConstraints',
  'complianceClassifications',
  'complianceCategories',
  'complianceTypes',
  'complianceScopes',
  'complianceOwnership',
  'complianceResponsibility',
  'complianceAccountability',
  'approvalAuthority',
  'declarativeEvidence',
  'declarativeAttestations',
  'declarativeApprovals',
  'authorizedExceptions',
  'authorizedExemptions',
  'authorizedDerogations',
  'complianceStatus',
  'requirementVersions',
  'requirementDependencies',
]);

const DEFAULT_REQUIRED_DIMENSIONS = Object.freeze([
  'mandatoryRequirements',
  'applicableStandards',
  'applicableFrameworks',
  'applicablePolicies',
  'applicableControls',
  'declarativeObligations',
  'complianceOwnership',
  'complianceResponsibility',
  'complianceAccountability',
  'approvalAuthority',
  'declarativeEvidence',
  'declarativeApprovals',
  'complianceStatus',
  'requirementVersions',
]);

const DEFAULT_COMPLIANCE_PATHS = Object.freeze({
  mandatoryRequirements: Object.freeze([
    'compliance.mandatoryRequirements',
    'compliance.requirements',
    'mandatoryRequirements',
    'requirements',
  ]),
  applicableStandards: Object.freeze([
    'compliance.applicableStandards',
    'compliance.standards',
    'applicableStandards',
    'standards',
  ]),
  applicableFrameworks: Object.freeze([
    'compliance.applicableFrameworks',
    'compliance.frameworks',
    'applicableFrameworks',
    'frameworks',
  ]),
  applicablePolicies: Object.freeze([
    'compliance.applicablePolicies',
    'compliance.policies',
    'applicablePolicies',
    'policies',
  ]),
  applicableControls: Object.freeze([
    'compliance.applicableControls',
    'compliance.controls',
    'applicableControls',
    'controls',
  ]),
  declarativeObligations: Object.freeze([
    'compliance.declarativeObligations',
    'compliance.obligations',
    'declarativeObligations',
    'obligations',
  ]),
  regulatoryConstraints: Object.freeze([
    'compliance.regulatoryConstraints',
    'compliance.regulatoryRequirements',
    'regulatoryConstraints',
    'regulatoryRequirements',
  ]),
  organizationalConstraints: Object.freeze([
    'compliance.organizationalConstraints',
    'compliance.organizationalRequirements',
    'organizationalConstraints',
    'organizationalRequirements',
  ]),
  complianceClassifications: Object.freeze([
    'compliance.classifications',
    'compliance.complianceClassifications',
    'complianceClassifications',
    'classifications',
  ]),
  complianceCategories: Object.freeze([
    'compliance.categories',
    'compliance.complianceCategories',
    'complianceCategories',
    'categories',
  ]),
  complianceTypes: Object.freeze([
    'compliance.types',
    'compliance.complianceTypes',
    'complianceTypes',
    'types',
  ]),
  complianceScopes: Object.freeze([
    'compliance.scopes',
    'compliance.complianceScopes',
    'complianceScopes',
    'scopes',
    'scope',
  ]),
  complianceOwnership: Object.freeze([
    'compliance.ownership',
    'compliance.owner',
    'complianceOwnership',
    'complianceOwner',
  ]),
  complianceResponsibility: Object.freeze([
    'compliance.responsibility',
    'compliance.responsibilities',
    'complianceResponsibility',
    'complianceResponsibilities',
  ]),
  complianceAccountability: Object.freeze([
    'compliance.accountability',
    'compliance.accountable',
    'complianceAccountability',
    'complianceAccountable',
  ]),
  approvalAuthority: Object.freeze([
    'compliance.approvalAuthority',
    'compliance.authority',
    'approvalAuthority',
    'complianceAuthority',
  ]),
  declarativeEvidence: Object.freeze([
    'compliance.declarativeEvidence',
    'compliance.evidence',
    'declarativeEvidence',
    'evidence',
  ]),
  declarativeAttestations: Object.freeze([
    'compliance.declarativeAttestations',
    'compliance.attestations',
    'declarativeAttestations',
    'attestations',
  ]),
  declarativeApprovals: Object.freeze([
    'compliance.declarativeApprovals',
    'compliance.approvals',
    'declarativeApprovals',
    'approvals',
  ]),
  authorizedExceptions: Object.freeze([
    'compliance.authorizedExceptions',
    'authorizedExceptions',
    'complianceExceptions',
    'exceptions',
  ]),
  authorizedExemptions: Object.freeze([
    'compliance.authorizedExemptions',
    'authorizedExemptions',
    'complianceExemptions',
    'exemptions',
  ]),
  authorizedDerogations: Object.freeze([
    'compliance.authorizedDerogations',
    'authorizedDerogations',
    'complianceDerogations',
    'derogations',
  ]),
  complianceStatus: Object.freeze([
    'compliance.status',
    'compliance.complianceStatus',
    'complianceStatus',
  ]),
  requirementVersions: Object.freeze([
    'compliance.requirementVersions',
    'compliance.versions',
    'requirementVersions',
    'complianceVersions',
  ]),
  requirementDependencies: Object.freeze([
    'compliance.requirementDependencies',
    'compliance.dependencies',
    'requirementDependencies',
    'complianceDependencies',
  ]),
});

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
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`)
      .join(',')}}`;
  }

  return JSON.stringify(value);
}

function valuesConflict(left, right) {
  return stableSerialize(left) !== stableSerialize(right);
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

function resolveComplianceConfiguration(configuration) {
  return asObject(
    configuration.knowledgeCompliance ??
      configuration.compliance ??
      configuration.knowledge?.compliance,
  );
}

function resolveCompliancePolicy(policy) {
  return asObject(
    policy.knowledgeCompliance ??
      policy.compliance ??
      policy.knowledge?.compliance,
  );
}

function resolveRequiredDimensions(complianceConfiguration, compliancePolicy) {
  const configured = normalizeStringArray(
    complianceConfiguration.requiredDimensions ??
      complianceConfiguration.requiredComplianceDimensions,
  );

  const mandated = normalizeStringArray(
    compliancePolicy.requiredDimensions ??
      compliancePolicy.mandatoryDimensions ??
      compliancePolicy.requiredComplianceDimensions,
  );

  const resolved = Array.from(new Set([...configured, ...mandated])).filter(
    (dimension) => COMPLIANCE_DIMENSIONS.includes(dimension),
  );

  return resolved.length > 0 ? resolved : DEFAULT_REQUIRED_DIMENSIONS.slice();
}

function resolveCompliancePaths(complianceConfiguration, compliancePolicy) {
  const configuredPaths = asObject(complianceConfiguration.paths);
  const policyPaths = asObject(compliancePolicy.paths);

  return COMPLIANCE_DIMENSIONS.reduce((resolved, dimension) => {
    const customPaths = normalizeStringArray([
      ...asArray(configuredPaths[dimension]),
      ...asArray(policyPaths[dimension]),
    ]);

    resolved[dimension] = Array.from(
      new Set([
        ...customPaths,
        ...(DEFAULT_COMPLIANCE_PATHS[dimension] ?? []),
      ]),
    );

    return resolved;
  }, {});
}

function resolveAllowedValues(complianceConfiguration, compliancePolicy) {
  const configured = asObject(complianceConfiguration.allowedValues);
  const mandated = asObject(compliancePolicy.allowedValues);

  return COMPLIANCE_DIMENSIONS.reduce((resolved, dimension) => {
    resolved[dimension] = normalizeStringArray([
      ...asArray(configured[dimension]),
      ...asArray(mandated[dimension]),
    ]);

    return resolved;
  }, {});
}

function resolveRequiredEvidenceFields(
  complianceConfiguration,
  compliancePolicy,
) {
  const configured = normalizeStringArray(
    complianceConfiguration.requiredEvidenceFields,
  );

  const mandated = normalizeStringArray(
    compliancePolicy.requiredEvidenceFields,
  );

  const resolved = Array.from(new Set([...configured, ...mandated]));

  return resolved.length > 0
    ? resolved
    : ['id', 'type', 'reference', 'status'];
}

function resolveRequiredApprovalFields(
  complianceConfiguration,
  compliancePolicy,
) {
  const configured = normalizeStringArray(
    complianceConfiguration.requiredApprovalFields,
  );

  const mandated = normalizeStringArray(
    compliancePolicy.requiredApprovalFields,
  );

  const resolved = Array.from(new Set([...configured, ...mandated]));

  return resolved.length > 0
    ? resolved
    : ['id', 'authority', 'status'];
}

function resolveRequiredAuthorizationFields(
  complianceConfiguration,
  compliancePolicy,
) {
  const configured = normalizeStringArray(
    complianceConfiguration.requiredAuthorizationFields,
  );

  const mandated = normalizeStringArray(
    compliancePolicy.requiredAuthorizationFields,
  );

  const resolved = Array.from(new Set([...configured, ...mandated]));

  return resolved.length > 0
    ? resolved
    : ['id', 'authority', 'rationale', 'scope', 'status'];
}

function resolveAuthorizedStatuses(
  complianceConfiguration,
  compliancePolicy,
) {
  const configured = normalizeStringArray(
    complianceConfiguration.authorizedStatuses,
  );

  const mandated = normalizeStringArray(
    compliancePolicy.authorizedStatuses,
  );

  const resolved = Array.from(new Set([...configured, ...mandated]));

  return resolved.length > 0
    ? resolved
    : ['approved', 'authorized', 'granted'];
}

function resolveCompliantStatuses(
  complianceConfiguration,
  compliancePolicy,
) {
  const configured = normalizeStringArray(
    complianceConfiguration.compliantStatuses,
  );

  const mandated = normalizeStringArray(
    compliancePolicy.compliantStatuses,
  );

  const resolved = Array.from(new Set([...configured, ...mandated]));

  return resolved.length > 0
    ? resolved
    : ['compliant', 'conformant', 'approved', 'satisfied'];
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

function extractReferenceIdentifier(value) {
  if (typeof value === 'string') {
    return normalizeString(value);
  }

  if (!isPlainObject(value)) {
    return '';
  }

  const candidates = [
    value.id,
    value.identifier,
    value.key,
    value.code,
    value.reference,
    value.name,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeString(candidate);

    if (normalized) {
      return normalized;
    }
  }

  return '';
}

function normalizeReferenceDeclarations(value) {
  return asArray(value)
    .map((item, index) => ({
      index,
      identifier: extractReferenceIdentifier(item),
      declaration: deepClone(item),
    }))
    .filter(({ declaration }) => isDeclared(declaration))
    .sort((left, right) => {
      const identifierComparison = left.identifier.localeCompare(
        right.identifier,
      );

      if (identifierComparison !== 0) {
        return identifierComparison;
      }

      return left.index - right.index;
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
      code: 'KNOWLEDGE_COMPLIANCE_DECLARATION_CONFLICT',
      severity: 'high',
      dimension,
      message: `Conflicting declarative values were found for the ${dimension} compliance dimension.`,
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
  if (!resolved || !isDeclared(resolved.value) || allowedValues.length === 0) {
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
      code: 'KNOWLEDGE_COMPLIANCE_VALUE_NOT_ALLOWED',
      severity: 'high',
      dimension,
      message: `The declared ${dimension} value is not permitted by the applicable compliance configuration or policy.`,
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

function evaluateStructuredDeclarations({
  definitionId,
  dimension,
  value,
  requiredFields,
  invalidCode,
  incompleteCode,
  declarationLabel,
}) {
  const declarations = asArray(value).filter((item) => isDeclared(item));
  const findings = [];

  declarations.forEach((declaration, index) => {
    const declarationObject = asObject(declaration);

    if (Object.keys(declarationObject).length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: invalidCode,
          severity: 'high',
          dimension,
          message: `A declared ${declarationLabel} is not a structured declaration.`,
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
          code: incompleteCode,
          severity: 'high',
          dimension,
          message: `A declared ${declarationLabel} omits mandatory declarative fields.`,
          evidence: [
            {
              declarationIndex: index,
              missingFields,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluateAuthorizationDeclarations({
  definitionId,
  dimension,
  value,
  declarationType,
  requiredFields,
  authorizedStatuses,
}) {
  const declarations = asArray(value).filter((item) => isDeclared(item));
  const findings = [];

  declarations.forEach((declaration, index) => {
    const declarationObject = asObject(declaration);

    if (Object.keys(declarationObject).length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: `KNOWLEDGE_COMPLIANCE_${declarationType}_INVALID`,
          severity: 'high',
          dimension,
          message: `A declared compliance ${declarationType.toLowerCase()} is not a structured declaration.`,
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
          code: `KNOWLEDGE_COMPLIANCE_${declarationType}_INCOMPLETE`,
          severity: 'high',
          dimension,
          message: `A declared compliance ${declarationType.toLowerCase()} omits mandatory authorization fields.`,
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
      authorizedStatuses.length > 0 &&
      !authorizedStatuses.includes(status)
    ) {
      findings.push(
        createFinding({
          definitionId,
          code: `KNOWLEDGE_COMPLIANCE_${declarationType}_NOT_AUTHORIZED`,
          severity: 'critical',
          dimension,
          message: `A declared compliance ${declarationType.toLowerCase()} does not have an authorized status.`,
          evidence: [
            {
              declarationIndex: index,
              status,
              authorizedStatuses,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluateDuplicateReferences({
  definitionId,
  dimension,
  value,
  referenceType,
}) {
  const references = normalizeReferenceDeclarations(value);
  const identifierCounts = references.reduce((counts, reference) => {
    if (!reference.identifier) {
      return counts;
    }

    counts[reference.identifier] = (counts[reference.identifier] ?? 0) + 1;

    return counts;
  }, {});

  return Object.keys(identifierCounts)
    .sort()
    .filter((identifier) => identifierCounts[identifier] > 1)
    .map((identifier) =>
      createFinding({
        definitionId,
        code: 'KNOWLEDGE_COMPLIANCE_REFERENCE_DUPLICATED',
        severity: 'medium',
        dimension,
        message: `The same ${referenceType} reference is declared more than once.`,
        evidence: [
          {
            identifier,
            occurrences: identifierCounts[identifier],
          },
        ],
      }),
    );
}

function evaluateRequirementDependencies({
  definitionId,
  resolvedDimensions,
}) {
  const requirements = normalizeReferenceDeclarations(
    resolvedDimensions.mandatoryRequirements?.value,
  );

  const dependencies = asArray(
    resolvedDimensions.requirementDependencies?.value,
  ).filter((dependency) => isDeclared(dependency));

  const requirementIdentifiers = requirements
    .map((requirement) => requirement.identifier)
    .filter(Boolean);

  const findings = [];

  dependencies.forEach((dependency, index) => {
    const dependencyObject = asObject(dependency);

    if (Object.keys(dependencyObject).length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_DEPENDENCY_INVALID',
          severity: 'high',
          dimension: 'requirementDependencies',
          message:
            'A declared requirement dependency is not a structured declaration.',
          evidence: [
            {
              dependencyIndex: index,
              value: deepClone(dependency),
            },
          ],
        }),
      );

      return;
    }

    const requirementId = normalizeString(
      dependencyObject.requirementId ??
        dependencyObject.requirement ??
        dependencyObject.source,
    );

    const dependencyId = normalizeString(
      dependencyObject.dependsOn ??
        dependencyObject.dependencyId ??
        dependencyObject.target,
    );

    const missingReferences = [];

    if (!requirementId) {
      missingReferences.push('requirementId');
    }

    if (!dependencyId) {
      missingReferences.push('dependsOn');
    }

    if (missingReferences.length > 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_DEPENDENCY_INCOMPLETE',
          severity: 'high',
          dimension: 'requirementDependencies',
          message:
            'A declared requirement dependency omits mandatory references.',
          evidence: [
            {
              dependencyIndex: index,
              missingReferences,
            },
          ],
        }),
      );

      return;
    }

    const unknownReferences = [requirementId, dependencyId].filter(
      (identifier) => !requirementIdentifiers.includes(identifier),
    );

    if (unknownReferences.length > 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_DEPENDENCY_UNRESOLVED',
          severity: 'high',
          dimension: 'requirementDependencies',
          message:
            'A declared requirement dependency references an undeclared mandatory requirement.',
          evidence: [
            {
              dependencyIndex: index,
              requirementId,
              dependencyId,
              unknownReferences,
            },
          ],
        }),
      );
    }

    if (requirementId === dependencyId) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_SELF_DEPENDENCY',
          severity: 'high',
          dimension: 'requirementDependencies',
          message:
            'A mandatory requirement cannot declaratively depend on itself.',
          evidence: [
            {
              dependencyIndex: index,
              requirementId,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluateRequirementVersions({
  definitionId,
  resolvedDimensions,
}) {
  const requirements = normalizeReferenceDeclarations(
    resolvedDimensions.mandatoryRequirements?.value,
  );

  const versions = normalizeReferenceDeclarations(
    resolvedDimensions.requirementVersions?.value,
  );

  const versionIdentifiers = versions
    .map((version) => version.identifier)
    .filter(Boolean);

  const findings = [];

  requirements.forEach((requirement) => {
    if (!requirement.identifier) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_IDENTIFIER_MISSING',
          severity: 'high',
          dimension: 'mandatoryRequirements',
          message:
            'A mandatory compliance requirement omits its declarative identifier.',
          evidence: [
            {
              requirementIndex: requirement.index,
              declaration: requirement.declaration,
            },
          ],
        }),
      );

      return;
    }

    const requirementObject = asObject(requirement.declaration);
    const declaredVersion = normalizeString(
      requirementObject.version ??
        requirementObject.requirementVersion ??
        requirementObject.versionId,
    );

    if (!declaredVersion) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_VERSION_MISSING',
          severity: 'high',
          dimension: 'requirementVersions',
          message:
            'A mandatory compliance requirement omits its declarative version.',
          evidence: [
            {
              requirementId: requirement.identifier,
              requirementIndex: requirement.index,
            },
          ],
        }),
      );

      return;
    }

    if (
      versionIdentifiers.length > 0 &&
      !versionIdentifiers.includes(declaredVersion)
    ) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_VERSION_UNRESOLVED',
          severity: 'high',
          dimension: 'requirementVersions',
          message:
            'A mandatory compliance requirement references an undeclared requirement version.',
          evidence: [
            {
              requirementId: requirement.identifier,
              declaredVersion,
              availableVersions: versionIdentifiers,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluateRequirementControlCoverage({
  definitionId,
  resolvedDimensions,
}) {
  const requirements = normalizeReferenceDeclarations(
    resolvedDimensions.mandatoryRequirements?.value,
  );

  const controls = normalizeReferenceDeclarations(
    resolvedDimensions.applicableControls?.value,
  );

  const findings = [];

  requirements.forEach((requirement) => {
    if (!requirement.identifier) {
      return;
    }

    const requirementObject = asObject(requirement.declaration);
    const declaredControls = normalizeStringArray(
      requirementObject.controls ??
        requirementObject.controlIds ??
        requirementObject.applicableControls,
    );

    const linkedControls = controls.filter((control) => {
      const controlObject = asObject(control.declaration);
      const linkedRequirements = normalizeStringArray(
        controlObject.requirements ??
          controlObject.requirementIds ??
          controlObject.satisfies,
      );

      return linkedRequirements.includes(requirement.identifier);
    });

    if (declaredControls.length === 0 && linkedControls.length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_CONTROL_MISSING',
          severity: 'critical',
          dimension: 'applicableControls',
          message:
            'A mandatory compliance requirement has no declared applicable control.',
          evidence: [
            {
              requirementId: requirement.identifier,
            },
          ],
        }),
      );
    }
  });

  controls.forEach((control) => {
    if (!control.identifier) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_CONTROL_IDENTIFIER_MISSING',
          severity: 'high',
          dimension: 'applicableControls',
          message:
            'An applicable compliance control omits its declarative identifier.',
          evidence: [
            {
              controlIndex: control.index,
              declaration: control.declaration,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluateRequirementEvidenceCoverage({
  definitionId,
  resolvedDimensions,
}) {
  const requirements = normalizeReferenceDeclarations(
    resolvedDimensions.mandatoryRequirements?.value,
  );

  const evidenceDeclarations = normalizeReferenceDeclarations(
    resolvedDimensions.declarativeEvidence?.value,
  );

  const findings = [];

  requirements.forEach((requirement) => {
    if (!requirement.identifier) {
      return;
    }

    const requirementObject = asObject(requirement.declaration);
    const declaredEvidence = normalizeStringArray(
      requirementObject.evidence ??
        requirementObject.evidenceIds ??
        requirementObject.requiredEvidence,
    );

    const linkedEvidence = evidenceDeclarations.filter((evidence) => {
      const evidenceObject = asObject(evidence.declaration);
      const linkedRequirements = normalizeStringArray(
        evidenceObject.requirements ??
          evidenceObject.requirementIds ??
          evidenceObject.supports,
      );

      return linkedRequirements.includes(requirement.identifier);
    });

    if (declaredEvidence.length === 0 && linkedEvidence.length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_EVIDENCE_MISSING',
          severity: 'critical',
          dimension: 'declarativeEvidence',
          message:
            'A mandatory compliance requirement has no declared compliance evidence.',
          evidence: [
            {
              requirementId: requirement.identifier,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluateRequirementApprovalCoverage({
  definitionId,
  resolvedDimensions,
}) {
  const requirements = normalizeReferenceDeclarations(
    resolvedDimensions.mandatoryRequirements?.value,
  );

  const approvals = normalizeReferenceDeclarations(
    resolvedDimensions.declarativeApprovals?.value,
  );

  const findings = [];

  requirements.forEach((requirement) => {
    if (!requirement.identifier) {
      return;
    }

    const requirementObject = asObject(requirement.declaration);
    const declaredApprovals = normalizeStringArray(
      requirementObject.approvals ??
        requirementObject.approvalIds ??
        requirementObject.requiredApprovals,
    );

    const linkedApprovals = approvals.filter((approval) => {
      const approvalObject = asObject(approval.declaration);
      const linkedRequirements = normalizeStringArray(
        approvalObject.requirements ??
          approvalObject.requirementIds ??
          approvalObject.approves,
      );

      return linkedRequirements.includes(requirement.identifier);
    });

    if (declaredApprovals.length === 0 && linkedApprovals.length === 0) {
      findings.push(
        createFinding({
          definitionId,
          code: 'KNOWLEDGE_COMPLIANCE_APPROVAL_MISSING',
          severity: 'critical',
          dimension: 'declarativeApprovals',
          message:
            'A mandatory compliance requirement has no declared compliance approval.',
          evidence: [
            {
              requirementId: requirement.identifier,
            },
          ],
        }),
      );
    }
  });

  return findings;
}

function evaluateRequirementConflicts({
  definitionId,
  resolvedDimensions,
}) {
  const requirements = normalizeReferenceDeclarations(
    resolvedDimensions.mandatoryRequirements?.value,
  );

  const requirementIdentifiers = requirements
    .map((requirement) => requirement.identifier)
    .filter(Boolean);

  const findings = [];
  const registeredConflictKeys = new Set();

  requirements.forEach((requirement) => {
    if (!requirement.identifier) {
      return;
    }

    const requirementObject = asObject(requirement.declaration);
    const conflictsWith = normalizeStringArray(
      requirementObject.conflictsWith ??
        requirementObject.conflictingRequirements ??
        requirementObject.conflicts,
    );

    conflictsWith.forEach((conflictingRequirementId) => {
      const conflictKey = [
        requirement.identifier,
        conflictingRequirementId,
      ]
        .sort()
        .join('::');

      if (registeredConflictKeys.has(conflictKey)) {
        return;
      }

      registeredConflictKeys.add(conflictKey);

      const unresolved = !requirementIdentifiers.includes(
        conflictingRequirementId,
      );

      findings.push(
        createFinding({
          definitionId,
          code: unresolved
            ? 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_CONFLICT_UNRESOLVED'
            : 'KNOWLEDGE_COMPLIANCE_REQUIREMENT_CONFLICT',
          severity: unresolved ? 'high' : 'critical',
          dimension: 'mandatoryRequirements',
          message: unresolved
            ? 'A compliance requirement declares a conflict with an undeclared requirement.'
            : 'A declarative conflict exists between mandatory compliance requirements.',
          evidence: [
            {
              requirementId: requirement.identifier,
              conflictingRequirementId,
            },
          ],
        }),
      );
    });
  });

  return findings;
}

function evaluateComplianceStatus({
  definitionId,
  resolvedDimensions,
  compliantStatuses,
}) {
  const resolvedStatus = resolvedDimensions.complianceStatus;

  if (!resolvedStatus || !isDeclared(resolvedStatus.value)) {
    return [];
  }

  const declaredStatuses = normalizeStringArray(
    Array.isArray(resolvedStatus.value)
      ? resolvedStatus.value
      : [resolvedStatus.value],
  );

  const nonCompliantStatuses = declaredStatuses.filter(
    (status) => !compliantStatuses.includes(status),
  );

  if (nonCompliantStatuses.length === 0) {
    return [];
  }

  return [
    createFinding({
      definitionId,
      code: 'KNOWLEDGE_COMPLIANCE_STATUS_NOT_COMPLIANT',
      severity: 'critical',
      dimension: 'complianceStatus',
      message:
        'The declared compliance status is not included among the compliant statuses authorized by configuration or policy.',
      evidence: [
        {
          path: resolvedStatus.path,
          declaredStatuses,
          compliantStatuses,
          nonCompliantStatuses,
        },
      ],
    }),
  ];
}

function determineComplianceStatus(findings) {
  if (findings.some((finding) => finding.severity === 'critical')) {
    return 'non-compliant';
  }

  if (findings.length > 0) {
    return 'partially-compliant';
  }

  return 'compliant';
}

function evaluateComplianceDefinition({
  definition,
  definitionId,
  requiredDimensions,
  compliancePaths,
  allowedValues,
  complianceConfiguration,
  compliancePolicy,
}) {
  const resolvedDimensions = COMPLIANCE_DIMENSIONS.reduce(
    (resolved, dimension) => {
      resolved[dimension] = resolveFirstDeclared(
        definition,
        compliancePaths[dimension] ?? [],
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
          code: 'KNOWLEDGE_COMPLIANCE_REQUIRED_DECLARATION_MISSING',
          severity: 'high',
          dimension,
          message: `The required ${dimension} compliance declaration is missing.`,
          evidence: [
            {
              candidatePaths: compliancePaths[dimension] ?? [],
            },
          ],
        }),
      );
    }
  });

  COMPLIANCE_DIMENSIONS.forEach((dimension) => {
    findings.push(
      ...evaluateDeclarationConflicts({
        definition,
        definitionId,
        dimension,
        candidatePaths: compliancePaths[dimension] ?? [],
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
  });

  const requiredEvidenceFields = resolveRequiredEvidenceFields(
    complianceConfiguration,
    compliancePolicy,
  );

  const requiredApprovalFields = resolveRequiredApprovalFields(
    complianceConfiguration,
    compliancePolicy,
  );

  const requiredAuthorizationFields = resolveRequiredAuthorizationFields(
    complianceConfiguration,
    compliancePolicy,
  );

  const authorizedStatuses = resolveAuthorizedStatuses(
    complianceConfiguration,
    compliancePolicy,
  );

  const compliantStatuses = resolveCompliantStatuses(
    complianceConfiguration,
    compliancePolicy,
  );

  findings.push(
    ...evaluateStructuredDeclarations({
      definitionId,
      dimension: 'declarativeEvidence',
      value: resolvedDimensions.declarativeEvidence?.value,
      requiredFields: requiredEvidenceFields,
      invalidCode: 'KNOWLEDGE_COMPLIANCE_EVIDENCE_INVALID',
      incompleteCode: 'KNOWLEDGE_COMPLIANCE_EVIDENCE_INCOMPLETE',
      declarationLabel: 'compliance evidence',
    }),
    ...evaluateStructuredDeclarations({
      definitionId,
      dimension: 'declarativeApprovals',
      value: resolvedDimensions.declarativeApprovals?.value,
      requiredFields: requiredApprovalFields,
      invalidCode: 'KNOWLEDGE_COMPLIANCE_APPROVAL_INVALID',
      incompleteCode: 'KNOWLEDGE_COMPLIANCE_APPROVAL_INCOMPLETE',
      declarationLabel: 'compliance approval',
    }),
    ...evaluateAuthorizationDeclarations({
      definitionId,
      dimension: 'authorizedExceptions',
      value: resolvedDimensions.authorizedExceptions?.value,
      declarationType: 'EXCEPTION',
      requiredFields: requiredAuthorizationFields,
      authorizedStatuses,
    }),
    ...evaluateAuthorizationDeclarations({
      definitionId,
      dimension: 'authorizedExemptions',
      value: resolvedDimensions.authorizedExemptions?.value,
      declarationType: 'EXEMPTION',
      requiredFields: requiredAuthorizationFields,
      authorizedStatuses,
    }),
    ...evaluateAuthorizationDeclarations({
      definitionId,
      dimension: 'authorizedDerogations',
      value: resolvedDimensions.authorizedDerogations?.value,
      declarationType: 'DEROGATION',
      requiredFields: requiredAuthorizationFields,
      authorizedStatuses,
    }),
  );

  [
    ['mandatoryRequirements', 'mandatory requirement'],
    ['applicableStandards', 'applicable standard'],
    ['applicableFrameworks', 'applicable framework'],
    ['applicablePolicies', 'applicable policy'],
    ['applicableControls', 'applicable control'],
    ['declarativeEvidence', 'compliance evidence'],
    ['declarativeAttestations', 'compliance attestation'],
    ['declarativeApprovals', 'compliance approval'],
  ].forEach(([dimension, referenceType]) => {
    findings.push(
      ...evaluateDuplicateReferences({
        definitionId,
        dimension,
        value: resolvedDimensions[dimension]?.value,
        referenceType,
      }),
    );
  });

  findings.push(
    ...evaluateRequirementDependencies({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateRequirementVersions({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateRequirementControlCoverage({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateRequirementEvidenceCoverage({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateRequirementApprovalCoverage({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateRequirementConflicts({
      definitionId,
      resolvedDimensions,
    }),
    ...evaluateComplianceStatus({
      definitionId,
      resolvedDimensions,
      compliantStatuses,
    }),
  );

  const sortedFindings = sortFindings(findings);

  const declaredDimensions = COMPLIANCE_DIMENSIONS.filter((dimension) =>
    isDeclared(resolvedDimensions[dimension]?.value),
  );

  const omittedDimensions = requiredDimensions.filter(
    (dimension) => !declaredDimensions.includes(dimension),
  );

  const conflictCount = sortedFindings.filter((finding) =>
    finding.code.includes('CONFLICT'),
  ).length;

  const missingRequirementCount = sortedFindings.filter(
    (finding) =>
      finding.code ===
        'KNOWLEDGE_COMPLIANCE_REQUIRED_DECLARATION_MISSING' &&
      finding.dimension === 'mandatoryRequirements',
  ).length;

  const missingControlCount = sortedFindings.filter(
    (finding) =>
      finding.code === 'KNOWLEDGE_COMPLIANCE_CONTROL_MISSING',
  ).length;

  const missingEvidenceCount = sortedFindings.filter(
    (finding) =>
      finding.code === 'KNOWLEDGE_COMPLIANCE_EVIDENCE_MISSING' ||
      finding.code === 'KNOWLEDGE_COMPLIANCE_EVIDENCE_INCOMPLETE',
  ).length;

  const missingApprovalCount = sortedFindings.filter(
    (finding) =>
      finding.code === 'KNOWLEDGE_COMPLIANCE_APPROVAL_MISSING' ||
      finding.code === 'KNOWLEDGE_COMPLIANCE_APPROVAL_INCOMPLETE',
  ).length;

  const complianceGapCount = sortedFindings.filter(
    (finding) =>
      finding.code ===
        'KNOWLEDGE_COMPLIANCE_REQUIRED_DECLARATION_MISSING' ||
      finding.code === 'KNOWLEDGE_COMPLIANCE_CONTROL_MISSING' ||
      finding.code === 'KNOWLEDGE_COMPLIANCE_EVIDENCE_MISSING' ||
      finding.code === 'KNOWLEDGE_COMPLIANCE_EVIDENCE_INCOMPLETE' ||
      finding.code === 'KNOWLEDGE_COMPLIANCE_APPROVAL_MISSING' ||
      finding.code === 'KNOWLEDGE_COMPLIANCE_APPROVAL_INCOMPLETE' ||
      finding.code ===
        'KNOWLEDGE_COMPLIANCE_REQUIREMENT_VERSION_MISSING' ||
      finding.code ===
        'KNOWLEDGE_COMPLIANCE_REQUIREMENT_DEPENDENCY_INCOMPLETE',
  ).length;

  return {
    definitionId,
    complianceStatus: determineComplianceStatus(sortedFindings),
    declaredDimensions,
    omittedDimensions,
    conflictCount,
    missingRequirementCount,
    missingControlCount,
    missingEvidenceCount,
    missingApprovalCount,
    complianceGapCount,
    resolvedDeclarations: COMPLIANCE_DIMENSIONS.reduce(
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
    'compliant',
    'partially-compliant',
    'non-compliant',
  ].reduce((counts, status) => {
    counts[status] = definitionReports.filter(
      (definitionReport) =>
        definitionReport.complianceStatus === status,
    ).length;

    return counts;
  }, {});

  return {
    definitionsEvaluated: definitionReports.length,
    findingsTotal: findings.length,
    complianceGapsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.complianceGapCount,
      0,
    ),
    complianceConflictsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.conflictCount,
      0,
    ),
    missingRequirementsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.missingRequirementCount,
      0,
    ),
    missingControlsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.missingControlCount,
      0,
    ),
    missingEvidenceTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.missingEvidenceCount,
      0,
    ),
    missingApprovalsTotal: definitionReports.reduce(
      (total, definitionReport) =>
        total + definitionReport.missingApprovalCount,
      0,
    ),
    countBySeverity,
    countByStatus,
  };
}

export class AIEnterprisePipelineKnowledgeComplianceStage {
  execute({ metadata = {}, configuration = {}, policy = {} } = {}) {
    const normalizedMetadata = asObject(metadata);
    const normalizedConfiguration = asObject(configuration);
    const normalizedPolicy = asObject(policy);

    const complianceConfiguration = resolveComplianceConfiguration(
      normalizedConfiguration,
    );

    const compliancePolicy = resolveCompliancePolicy(normalizedPolicy);

    const requiredDimensions = resolveRequiredDimensions(
      complianceConfiguration,
      compliancePolicy,
    );

    const compliancePaths = resolveCompliancePaths(
      complianceConfiguration,
      compliancePolicy,
    );

    const allowedValues = resolveAllowedValues(
      complianceConfiguration,
      compliancePolicy,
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
        evaluateComplianceDefinition({
          definition,
          definitionId,
          requiredDimensions,
          compliancePaths,
          allowedValues,
          complianceConfiguration,
          compliancePolicy,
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
        sources: ['metadata', 'configuration', 'policy'],
        requiredDimensions: requiredDimensions.slice(),
      },
      status:
        definitionReports.length === 0
          ? 'not-evaluable'
          : definitionReports.some(
                (definitionReport) =>
                  definitionReport.complianceStatus === 'non-compliant',
              )
            ? 'non-compliant'
            : definitionReports.some(
                  (definitionReport) =>
                    definitionReport.complianceStatus ===
                    'partially-compliant',
                )
              ? 'partially-compliant'
              : 'compliant',
      summary: buildSummary(definitionReports),
      definitions: definitionReports,
    };

    return deepFreeze(report);
  }
}