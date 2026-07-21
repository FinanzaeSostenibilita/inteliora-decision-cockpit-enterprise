const INTELLIGENCE_COMPLIANCE_STAGE_ID =
  "enterprise.pipeline.intelligence.compliance";

const INTELLIGENCE_COMPLIANCE_REPORT_TYPE =
  "enterprise-intelligence-compliance-report";

const COMPLIANCE_STATUS = Object.freeze({
  COMPLIANT: "compliant",
  NON_COMPLIANT: "non-compliant",
  PARTIALLY_COMPLIANT: "partially-compliant",
  INDETERMINATE: "indeterminate",
});

const FINDING_SEVERITY = Object.freeze({
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
  INFORMATIONAL: "informational",
});

const SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const INTELLIGENCE_COLLECTION_FIELDS = Object.freeze([
  "intelligence",
  "intelligenceDefinitions",
  "definitions",
  "capabilities",
  "models",
  "services",
  "components",
  "entries",
  "items",
]);

const COMPLIANCE_SECTION_FIELDS = Object.freeze([
  "compliance",
  "regulatoryCompliance",
  "intelligenceCompliance",
  "conformity",
]);

const DECLARATIVE_FIELDS = Object.freeze({
  requirements: [
    "requirements",
    "complianceRequirements",
    "regulatoryRequirements",
    "obligations",
  ],
  obligations: [
    "obligations",
    "complianceObligations",
    "regulatoryObligations",
    "mandatoryObligations",
  ],
  controls: [
    "controls",
    "complianceControls",
    "regulatoryControls",
    "controlRequirements",
  ],
  policies: [
    "policies",
    "policyReferences",
    "applicablePolicies",
    "compliancePolicies",
  ],
  standards: [
    "standards",
    "standardReferences",
    "applicableStandards",
    "complianceStandards",
  ],
  frameworks: [
    "frameworks",
    "frameworkReferences",
    "applicableFrameworks",
    "complianceFrameworks",
  ],
  classifications: [
    "classifications",
    "complianceClassifications",
    "regulatoryClassifications",
    "applicableClassifications",
  ],
  usageConstraints: [
    "usageConstraints",
    "useConstraints",
    "permittedUses",
    "prohibitedUses",
  ],
  treatmentConstraints: [
    "treatmentConstraints",
    "processingConstraints",
    "handlingConstraints",
    "dataTreatmentConstraints",
  ],
  supervisionConstraints: [
    "supervisionConstraints",
    "oversightRequirements",
    "humanOversight",
    "supervisionRequirements",
  ],
  authorizationConstraints: [
    "authorizationConstraints",
    "authorizationRequirements",
    "approvalRequirements",
    "accessConstraints",
  ],
  evidence: [
    "evidence",
    "complianceEvidence",
    "attestations",
    "supportingEvidence",
  ],
  exceptions: [
    "exceptions",
    "complianceExceptions",
    "authorizedExceptions",
  ],
  derogations: [
    "derogations",
    "waivers",
    "complianceDerogations",
  ],
  exceptionAuthorities: [
    "exceptionAuthorities",
    "derogationAuthorities",
    "waiverAuthorities",
    "approvalAuthorities",
  ],
  attestationRules: [
    "attestationRules",
    "attestationRequirements",
    "certificationRules",
  ],
  reviewRules: [
    "reviewRules",
    "reassessmentRules",
    "complianceReviewRules",
    "renewalRules",
  ],
  maintenanceRules: [
    "maintenanceRules",
    "complianceMaintenanceRules",
    "continuingComplianceRules",
  ],
  gaps: [
    "gaps",
    "complianceGaps",
    "nonConformities",
    "nonComplianceItems",
  ],
});

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const normalizeObject = (value) =>
  isObject(value) ? value : {};

const normalizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeIdentifier = (value) =>
  normalizeString(value)
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");

const normalizeCollection = (value) => {
  if (value === undefined || value === null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.filter(
      (item) =>
        item !== undefined &&
        item !== null &&
        (!(typeof item === "string") || item.trim().length > 0),
    );
  }

  if (isObject(value)) {
    return Object.entries(value).map(([key, item]) => {
      if (isObject(item)) {
        return {
          key,
          ...item,
        };
      }

      return {
        key,
        value: item,
      };
    });
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return [value.trim()];
  }

  return [value];
};

const stableSerialize = (value) => {
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(",")}]`;
  }

  if (isObject(value)) {
    return `{${Object.keys(value)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableSerialize(value[key])}`,
      )
      .join(",")}}`;
  }

  return JSON.stringify(value);
};

const deduplicateCollection = (collection) => {
  const seen = new Set();

  return collection.filter((item) => {
    const signature = stableSerialize(item);

    if (seen.has(signature)) {
      return false;
    }

    seen.add(signature);
    return true;
  });
};

const sortCollection = (collection) =>
  [...collection].sort((left, right) =>
    stableSerialize(left).localeCompare(stableSerialize(right)),
  );

const normalizeDeclarativeCollection = (collection) =>
  sortCollection(deduplicateCollection(normalizeCollection(collection)));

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

const selectFirstDefinedValue = (source, candidateFields) => {
  const normalizedSource = normalizeObject(source);

  for (const field of candidateFields) {
    if (
      Object.prototype.hasOwnProperty.call(
        normalizedSource,
        field,
      ) &&
      normalizedSource[field] !== undefined &&
      normalizedSource[field] !== null
    ) {
      return normalizedSource[field];
    }
  }

  return undefined;
};

const readComplianceSection = (source) => {
  const normalizedSource = normalizeObject(source);

  for (const field of COMPLIANCE_SECTION_FIELDS) {
    if (isObject(normalizedSource[field])) {
      return normalizedSource[field];
    }
  }

  return {};
};

const extractDeclarativeCollection = (
  sources,
  candidateFields,
) =>
  normalizeDeclarativeCollection(
    sources.flatMap((source) => {
      const directValue = selectFirstDefinedValue(
        source,
        candidateFields,
      );

      const complianceValue = selectFirstDefinedValue(
        readComplianceSection(source),
        candidateFields,
      );

      return [
        ...normalizeCollection(directValue),
        ...normalizeCollection(complianceValue),
      ];
    }),
  );

const resolveDefinitionIdentifier = (
  definition,
  sourceName,
  sourceIndex,
) => {
  const candidateIdentifier = selectFirstDefinedValue(definition, [
    "id",
    "identifier",
    "key",
    "name",
    "code",
    "reference",
  ]);

  const normalizedIdentifier =
    normalizeString(candidateIdentifier);

  return normalizedIdentifier.length > 0
    ? normalizedIdentifier
    : `${sourceName}.intelligence.${sourceIndex + 1}`;
};

const extractIntelligenceDefinitions = (
  source,
  sourceName,
) => {
  const normalizedSource = normalizeObject(source);

  for (const field of INTELLIGENCE_COLLECTION_FIELDS) {
    const declaredCollection = normalizeCollection(
      normalizedSource[field],
    );

    if (declaredCollection.length > 0) {
      return declaredCollection.map((definition, index) => ({
        definition: normalizeObject(definition),
        sourceName,
        sourceIndex: index,
      }));
    }
  }

  return [];
};

const mergeDefinitionFragments = (fragments) => {
  const fragmentsByIdentifier = new Map();

  fragments.forEach(
    ({ definition, sourceName, sourceIndex }) => {
      const identifier = resolveDefinitionIdentifier(
        definition,
        sourceName,
        sourceIndex,
      );

      const currentEntry =
        fragmentsByIdentifier.get(identifier) ?? {
          identifier,
          fragments: [],
        };

      currentEntry.fragments.push({
        sourceName,
        sourceIndex,
        definition,
      });

      fragmentsByIdentifier.set(identifier, currentEntry);
    },
  );

  return [...fragmentsByIdentifier.values()]
    .map((entry) => ({
      ...entry,
      fragments: [...entry.fragments].sort(
        (left, right) => {
          const sourceComparison =
            SOURCE_NAMES.indexOf(left.sourceName) -
            SOURCE_NAMES.indexOf(right.sourceName);

          return sourceComparison !== 0
            ? sourceComparison
            : left.sourceIndex - right.sourceIndex;
        },
      ),
    }))
    .sort((left, right) =>
      left.identifier.localeCompare(right.identifier),
    );
};

const createFinding = ({
  code,
  severity,
  category,
  message,
  field = null,
  details = {},
}) => ({
  code,
  severity,
  category,
  message,
  field,
  details,
});

const hasNamedAuthority = (authority) => {
  if (typeof authority === "string") {
    return authority.trim().length > 0;
  }

  if (!isObject(authority)) {
    return false;
  }

  return [
    "id",
    "name",
    "role",
    "authority",
    "owner",
    "approver",
  ].some(
    (field) =>
      typeof authority[field] === "string" &&
      authority[field].trim().length > 0,
  );
};

const hasDeclaredReference = (reference) => {
  if (typeof reference === "string") {
    return reference.trim().length > 0;
  }

  if (!isObject(reference)) {
    return false;
  }

  return [
    "id",
    "key",
    "name",
    "code",
    "reference",
    "uri",
    "version",
  ].some(
    (field) =>
      reference[field] !== undefined &&
      reference[field] !== null &&
      normalizeString(String(reference[field])).length > 0,
  );
};

const collectReferenceFindings = ({
  collection,
  field,
  category,
  identifier,
}) =>
  collection.flatMap((reference, referenceIndex) => {
    if (hasDeclaredReference(reference)) {
      return [];
    }

    return [
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_REFERENCE_INCOMPLETE",
        severity: FINDING_SEVERITY.MEDIUM,
        category,
        field,
        message:
          `The Intelligence definition "${identifier}" declares an incomplete ${category} reference.`,
        details: {
          referenceIndex,
        },
      }),
    ];
  });

const evaluateExceptionAuthorities = ({
  identifier,
  exceptions,
  derogations,
  exceptionAuthorities,
}) => {
  const findings = [];
  const hasExceptions =
    exceptions.length > 0 || derogations.length > 0;

  if (!hasExceptions) {
    return findings;
  }

  if (exceptionAuthorities.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_EXCEPTION_AUTHORITY_MISSING",
        severity: FINDING_SEVERITY.HIGH,
        category: "exceptions",
        field: "exceptionAuthorities",
        message:
          `The Intelligence definition "${identifier}" declares exceptions or derogations without a declared authority.`,
      }),
    );

    return findings;
  }

  exceptionAuthorities.forEach((authority, authorityIndex) => {
    if (!hasNamedAuthority(authority)) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_COMPLIANCE_EXCEPTION_AUTHORITY_INVALID",
          severity: FINDING_SEVERITY.HIGH,
          category: "exceptions",
          field: "exceptionAuthorities",
          message:
            `The Intelligence definition "${identifier}" declares an incomplete exception or derogation authority.`,
          details: {
            authorityIndex,
          },
        }),
      );
    }
  });

  return findings;
};

const evaluateComplianceCompleteness = ({
  identifier,
  requirements,
  obligations,
  controls,
  policies,
  standards,
  frameworks,
  classifications,
  evidence,
  attestationRules,
  reviewRules,
  maintenanceRules,
}) => {
  const findings = [];

  if (requirements.length === 0 && obligations.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_REQUIREMENTS_MISSING",
        severity: FINDING_SEVERITY.HIGH,
        category: "requirements",
        field: "requirements",
        message:
          `The Intelligence definition "${identifier}" declares no compliance requirements or obligations.`,
      }),
    );
  }

  if (controls.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_CONTROLS_MISSING",
        severity: FINDING_SEVERITY.HIGH,
        category: "controls",
        field: "controls",
        message:
          `The Intelligence definition "${identifier}" declares no compliance controls.`,
      }),
    );
  }

  if (
    policies.length === 0 &&
    standards.length === 0 &&
    frameworks.length === 0
  ) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_REFERENCES_MISSING",
        severity: FINDING_SEVERITY.MEDIUM,
        category: "references",
        field: "policies",
        message:
          `The Intelligence definition "${identifier}" declares no applicable policy, standard or framework reference.`,
      }),
    );
  }

  if (classifications.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_CLASSIFICATION_MISSING",
        severity: FINDING_SEVERITY.MEDIUM,
        category: "classification",
        field: "classifications",
        message:
          `The Intelligence definition "${identifier}" declares no applicable compliance classification.`,
      }),
    );
  }

  if (evidence.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_EVIDENCE_MISSING",
        severity: FINDING_SEVERITY.MEDIUM,
        category: "evidence",
        field: "evidence",
        message:
          `The Intelligence definition "${identifier}" declares no compliance evidence.`,
      }),
    );
  }

  if (attestationRules.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_ATTESTATION_RULES_MISSING",
        severity: FINDING_SEVERITY.MEDIUM,
        category: "attestation",
        field: "attestationRules",
        message:
          `The Intelligence definition "${identifier}" declares no compliance attestation rules.`,
      }),
    );
  }

  if (reviewRules.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_REVIEW_RULES_MISSING",
        severity: FINDING_SEVERITY.MEDIUM,
        category: "review",
        field: "reviewRules",
        message:
          `The Intelligence definition "${identifier}" declares no compliance review or reassessment rules.`,
      }),
    );
  }

  if (maintenanceRules.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_MAINTENANCE_RULES_MISSING",
        severity: FINDING_SEVERITY.LOW,
        category: "maintenance",
        field: "maintenanceRules",
        message:
          `The Intelligence definition "${identifier}" declares no continuing compliance maintenance rules.`,
      }),
    );
  }

  return findings;
};

const evaluateConstraintConsistency = ({
  identifier,
  usageConstraints,
  treatmentConstraints,
  supervisionConstraints,
  authorizationConstraints,
}) => {
  const findings = [];

  const normalizedUsageConstraints = usageConstraints.map(
    normalizeIdentifier,
  );

  const conflictingUsagePairs = [
    ["unrestricted", "restricted"],
    ["permitted", "prohibited"],
    ["public-use", "internal-only"],
    ["autonomous-use", "human-approval-required"],
  ];

  conflictingUsagePairs.forEach(([left, right]) => {
    if (
      normalizedUsageConstraints.includes(left) &&
      normalizedUsageConstraints.includes(right)
    ) {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_COMPLIANCE_USAGE_CONFLICT",
          severity: FINDING_SEVERITY.HIGH,
          category: "constraints",
          field: "usageConstraints",
          message:
            `The Intelligence definition "${identifier}" declares conflicting usage constraints "${left}" and "${right}".`,
        }),
      );
    }
  });

  const hasSensitiveTreatment =
    treatmentConstraints.some((constraint) =>
      [
        "sensitive",
        "restricted",
        "confidential",
        "regulated",
        "special-category",
      ].some((keyword) =>
        normalizeIdentifier(
          typeof constraint === "string"
            ? constraint
            : stableSerialize(constraint),
        ).includes(keyword),
      ),
    );

  if (
    hasSensitiveTreatment &&
    authorizationConstraints.length === 0
  ) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_AUTHORIZATION_CONSTRAINT_MISSING",
        severity: FINDING_SEVERITY.HIGH,
        category: "constraints",
        field: "authorizationConstraints",
        message:
          `The Intelligence definition "${identifier}" declares sensitive or regulated treatment constraints without authorization constraints.`,
      }),
    );
  }

  const requiresOversight =
    usageConstraints.some((constraint) =>
      [
        "high-impact",
        "critical",
        "human-approval-required",
        "supervised",
      ].some((keyword) =>
        normalizeIdentifier(
          typeof constraint === "string"
            ? constraint
            : stableSerialize(constraint),
        ).includes(keyword),
      ),
    );

  if (requiresOversight && supervisionConstraints.length === 0) {
    findings.push(
      createFinding({
        code: "INTELLIGENCE_COMPLIANCE_SUPERVISION_CONSTRAINT_MISSING",
        severity: FINDING_SEVERITY.HIGH,
        category: "constraints",
        field: "supervisionConstraints",
        message:
          `The Intelligence definition "${identifier}" requires oversight but declares no supervision constraints.`,
      }),
    );
  }

  return findings;
};

const extractDeclaredComplianceStatus = (sources) => {
  const statusFields = [
    "complianceStatus",
    "conformityStatus",
    "status",
  ];

  for (const source of sources) {
    const candidateSources = [
      readComplianceSection(source),
      source,
    ];

    for (const candidateSource of candidateSources) {
      const statusValue = selectFirstDefinedValue(
        candidateSource,
        statusFields,
      );

      if (typeof statusValue !== "string") {
        continue;
      }

      const normalizedStatus = normalizeIdentifier(statusValue);

      if (
        [
          "compliant",
          "conformant",
          "approved",
          "satisfied",
        ].includes(normalizedStatus)
      ) {
        return COMPLIANCE_STATUS.COMPLIANT;
      }

      if (
        [
          "non-compliant",
          "noncompliant",
          "not-compliant",
          "non-conformant",
          "rejected",
        ].includes(normalizedStatus)
      ) {
        return COMPLIANCE_STATUS.NON_COMPLIANT;
      }

      if (
        [
          "partially-compliant",
          "partial",
          "conditional",
          "conditionally-compliant",
        ].includes(normalizedStatus)
      ) {
        return COMPLIANCE_STATUS.PARTIALLY_COMPLIANT;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "undefined",
          "not-assessed",
          "not-evaluated",
        ].includes(normalizedStatus)
      ) {
        return COMPLIANCE_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const determineComplianceStatus = ({
  declaredStatus,
  findings,
  gaps,
  requirements,
  obligations,
  controls,
}) => {
  const hasCriticalOrHighFindings = findings.some(
    (finding) =>
      finding.severity === FINDING_SEVERITY.CRITICAL ||
      finding.severity === FINDING_SEVERITY.HIGH,
  );

  const hasMediumFindings = findings.some(
    (finding) =>
      finding.severity === FINDING_SEVERITY.MEDIUM,
  );

  if (
    declaredStatus === COMPLIANCE_STATUS.NON_COMPLIANT ||
    hasCriticalOrHighFindings ||
    gaps.length > 0
  ) {
    return COMPLIANCE_STATUS.NON_COMPLIANT;
  }

  if (
    declaredStatus === COMPLIANCE_STATUS.PARTIALLY_COMPLIANT ||
    hasMediumFindings
  ) {
    return COMPLIANCE_STATUS.PARTIALLY_COMPLIANT;
  }

  if (
    declaredStatus === COMPLIANCE_STATUS.COMPLIANT &&
    findings.length === 0
  ) {
    return COMPLIANCE_STATUS.COMPLIANT;
  }

  const hasComplianceBasis =
    (requirements.length > 0 || obligations.length > 0) &&
    controls.length > 0;

  if (hasComplianceBasis && findings.length === 0) {
    return COMPLIANCE_STATUS.COMPLIANT;
  }

  return COMPLIANCE_STATUS.INDETERMINATE;
};

const evaluateIntelligenceDefinition = (entry) => {
  const sources = entry.fragments.map(
    ({ definition }) => definition,
  );

  const requirements = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.requirements,
  );

  const obligations = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.obligations,
  );

  const controls = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.controls,
  );

  const policies = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.policies,
  );

  const standards = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.standards,
  );

  const frameworks = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.frameworks,
  );

  const classifications = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.classifications,
  );

  const usageConstraints = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.usageConstraints,
  );

  const treatmentConstraints = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.treatmentConstraints,
  );

  const supervisionConstraints = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.supervisionConstraints,
  );

  const authorizationConstraints =
    extractDeclarativeCollection(
      sources,
      DECLARATIVE_FIELDS.authorizationConstraints,
    );

  const evidence = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.evidence,
  );

  const exceptions = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.exceptions,
  );

  const derogations = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.derogations,
  );

  const exceptionAuthorities = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.exceptionAuthorities,
  );

  const attestationRules = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.attestationRules,
  );

  const reviewRules = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.reviewRules,
  );

  const maintenanceRules = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.maintenanceRules,
  );

  const gaps = extractDeclarativeCollection(
    sources,
    DECLARATIVE_FIELDS.gaps,
  );

  const findings = [
    ...evaluateComplianceCompleteness({
      identifier: entry.identifier,
      requirements,
      obligations,
      controls,
      policies,
      standards,
      frameworks,
      classifications,
      evidence,
      attestationRules,
      reviewRules,
      maintenanceRules,
    }),
    ...evaluateConstraintConsistency({
      identifier: entry.identifier,
      usageConstraints,
      treatmentConstraints,
      supervisionConstraints,
      authorizationConstraints,
    }),
    ...evaluateExceptionAuthorities({
      identifier: entry.identifier,
      exceptions,
      derogations,
      exceptionAuthorities,
    }),
    ...collectReferenceFindings({
      collection: policies,
      field: "policies",
      category: "policy",
      identifier: entry.identifier,
    }),
    ...collectReferenceFindings({
      collection: standards,
      field: "standards",
      category: "standard",
      identifier: entry.identifier,
    }),
    ...collectReferenceFindings({
      collection: frameworks,
      field: "frameworks",
      category: "framework",
      identifier: entry.identifier,
    }),
  ].sort((left, right) => {
    const severityOrder = {
      [FINDING_SEVERITY.CRITICAL]: 0,
      [FINDING_SEVERITY.HIGH]: 1,
      [FINDING_SEVERITY.MEDIUM]: 2,
      [FINDING_SEVERITY.LOW]: 3,
      [FINDING_SEVERITY.INFORMATIONAL]: 4,
    };

    const severityComparison =
      severityOrder[left.severity] -
      severityOrder[right.severity];

    return severityComparison !== 0
      ? severityComparison
      : left.code.localeCompare(right.code);
  });

  const declaredStatus =
    extractDeclaredComplianceStatus(sources);

  const complianceStatus = determineComplianceStatus({
    declaredStatus,
    findings,
    gaps,
    requirements,
    obligations,
    controls,
  });

  return {
    intelligenceIdentifier: entry.identifier,
    complianceStatus,
    declaredComplianceStatus:
      declaredStatus ?? COMPLIANCE_STATUS.INDETERMINATE,
    sourceDeclarations: entry.fragments.map(
      ({ sourceName, sourceIndex }) => ({
        sourceName,
        sourceIndex,
      }),
    ),
    declarations: {
      requirements,
      obligations,
      controls,
      references: {
        policies,
        standards,
        frameworks,
        classifications,
      },
      constraints: {
        usage: usageConstraints,
        treatment: treatmentConstraints,
        supervision: supervisionConstraints,
        authorization: authorizationConstraints,
      },
      evidence,
      exceptions,
      derogations,
      exceptionAuthorities,
      lifecycle: {
        attestationRules,
        reviewRules,
        maintenanceRules,
      },
      gaps,
    },
    findings,
    summary: {
      requirementCount: requirements.length,
      obligationCount: obligations.length,
      controlCount: controls.length,
      policyReferenceCount: policies.length,
      standardReferenceCount: standards.length,
      frameworkReferenceCount: frameworks.length,
      classificationCount: classifications.length,
      evidenceCount: evidence.length,
      exceptionCount: exceptions.length,
      derogationCount: derogations.length,
      gapCount: gaps.length,
      findingCount: findings.length,
    },
  };
};

const createReportSummary = (assessments) => {
  const statusCounts = {
    [COMPLIANCE_STATUS.COMPLIANT]: 0,
    [COMPLIANCE_STATUS.NON_COMPLIANT]: 0,
    [COMPLIANCE_STATUS.PARTIALLY_COMPLIANT]: 0,
    [COMPLIANCE_STATUS.INDETERMINATE]: 0,
  };

  const severityCounts = {
    [FINDING_SEVERITY.CRITICAL]: 0,
    [FINDING_SEVERITY.HIGH]: 0,
    [FINDING_SEVERITY.MEDIUM]: 0,
    [FINDING_SEVERITY.LOW]: 0,
    [FINDING_SEVERITY.INFORMATIONAL]: 0,
  };

  let totalFindings = 0;
  let totalGaps = 0;
  let totalExceptions = 0;
  let totalDerogations = 0;

  assessments.forEach((assessment) => {
    statusCounts[assessment.complianceStatus] += 1;

    totalFindings += assessment.findings.length;
    totalGaps += assessment.summary.gapCount;
    totalExceptions += assessment.summary.exceptionCount;
    totalDerogations += assessment.summary.derogationCount;

    assessment.findings.forEach((finding) => {
      severityCounts[finding.severity] += 1;
    });
  });

  return {
    assessedIntelligenceDefinitionCount: assessments.length,
    compliantDefinitionCount:
      statusCounts[COMPLIANCE_STATUS.COMPLIANT],
    nonCompliantDefinitionCount:
      statusCounts[COMPLIANCE_STATUS.NON_COMPLIANT],
    partiallyCompliantDefinitionCount:
      statusCounts[
        COMPLIANCE_STATUS.PARTIALLY_COMPLIANT
      ],
    indeterminateDefinitionCount:
      statusCounts[COMPLIANCE_STATUS.INDETERMINATE],
    totalFindingCount: totalFindings,
    totalGapCount: totalGaps,
    totalExceptionCount: totalExceptions,
    totalDerogationCount: totalDerogations,
    statusCounts,
    severityCounts,
  };
};

const determineReportStatus = (summary) => {
  if (
    summary.nonCompliantDefinitionCount > 0 ||
    summary.severityCounts[FINDING_SEVERITY.CRITICAL] > 0 ||
    summary.severityCounts[FINDING_SEVERITY.HIGH] > 0
  ) {
    return COMPLIANCE_STATUS.NON_COMPLIANT;
  }

  if (summary.partiallyCompliantDefinitionCount > 0) {
    return COMPLIANCE_STATUS.PARTIALLY_COMPLIANT;
  }

  if (
    summary.assessedIntelligenceDefinitionCount > 0 &&
    summary.compliantDefinitionCount ===
      summary.assessedIntelligenceDefinitionCount
  ) {
    return COMPLIANCE_STATUS.COMPLIANT;
  }

  return COMPLIANCE_STATUS.INDETERMINATE;
};

export const AIEnterprisePipelineIntelligenceComplianceStage =
  Object.freeze({
    id: INTELLIGENCE_COMPLIANCE_STAGE_ID,
    domain: "intelligence",
    stage: "compliance",
    deterministic: true,
    immutable: true,
    sideEffectFree: true,
    consumedInputs: Object.freeze([
      "metadata",
      "configuration",
      "policy",
    ]),

    execute({
      metadata = {},
      configuration = {},
      policy = {},
    } = {}) {
      const normalizedInputs = {
        metadata: normalizeObject(metadata),
        configuration: normalizeObject(configuration),
        policy: normalizeObject(policy),
      };

      const declarationFragments = SOURCE_NAMES.flatMap(
        (sourceName) =>
          extractIntelligenceDefinitions(
            normalizedInputs[sourceName],
            sourceName,
          ),
      );

      const intelligenceDefinitions =
        mergeDefinitionFragments(declarationFragments);

      const assessments = intelligenceDefinitions.map(
        evaluateIntelligenceDefinition,
      );

      const summary = createReportSummary(assessments);

      const report = {
        reportType: INTELLIGENCE_COMPLIANCE_REPORT_TYPE,
        reportVersion: "1.0.0",
        stageId: INTELLIGENCE_COMPLIANCE_STAGE_ID,
        domain: "intelligence",
        stage: "compliance",
        status: determineReportStatus(summary),
        inputContract: {
          consumedInputs: [...SOURCE_NAMES],
          ignoredRuntimeData: true,
          kernelIndependent: true,
        },
        summary,
        assessments,
      };

      return deepFreeze(report);
    },
  });

export default AIEnterprisePipelineIntelligenceComplianceStage;