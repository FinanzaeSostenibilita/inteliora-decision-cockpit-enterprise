const REPORT_TYPE = "enterprise-intelligence-audit-report";
const REPORT_VERSION = "1.0.0";
const DOMAIN = "intelligence";
const STAGE = "audit";

const AUDIT_STATUS = Object.freeze({
  AUDITABLE: "auditable",
  PARTIALLY_AUDITABLE: "partially-auditable",
  NOT_AUDITABLE: "not-auditable",
  NOT_DECLARED: "not-declared",
});

const FINDING_SEVERITY = Object.freeze({
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
});

const FINDING_CATEGORY = Object.freeze({
  REQUIREMENTS: "audit-requirements",
  SCOPE: "audit-scope",
  CONTROLS: "audit-controls",
  SUBJECTS: "audit-subjects",
  TRACEABILITY: "audit-traceability",
  ATTRIBUTION: "audit-attribution",
  RECONSTRUCTABILITY: "audit-reconstructability",
  CLASSIFICATION: "audit-classification",
  AUTHORITY: "audit-authority",
  OWNERSHIP: "audit-ownership",
  RESPONSIBILITY: "audit-responsibility",
  EVIDENCE_RETENTION: "audit-evidence-retention",
  EVIDENCE_PROTECTION: "audit-evidence-protection",
  EVIDENCE_ACCESSIBILITY: "audit-evidence-accessibility",
  EXCEPTIONS: "audit-exceptions",
  REVIEW: "audit-review",
  ATTESTATION: "audit-attestation",
  MAINTENANCE: "auditability-maintenance",
  CONFLICT: "audit-conflict",
});

const SOURCE_NAMES = Object.freeze([
  "metadata",
  "configuration",
  "policy",
]);

const AUDIT_SECTION_FIELDS = Object.freeze([
  "audit",
  "auditing",
  "auditability",
  "auditConfiguration",
  "intelligenceAudit",
  "intelligenceAuditing",
  "intelligenceAuditability",
]);

const INTELLIGENCE_COLLECTION_FIELDS = Object.freeze([
  "intelligence",
  "intelligenceDefinitions",
  "definitions",
  "registeredIntelligence",
  "registry",
  "items",
  "entries",
]);

const IDENTIFIER_FIELDS = Object.freeze([
  "id",
  "identifier",
  "intelligenceId",
  "definitionId",
  "key",
  "name",
]);

const AUDIT_REQUIREMENT_FIELDS = Object.freeze([
  "requirements",
  "auditRequirements",
  "auditabilityRequirements",
  "obligations",
  "auditObligations",
]);

const AUDIT_SCOPE_FIELDS = Object.freeze([
  "scope",
  "scopes",
  "auditScope",
  "auditScopes",
  "boundaries",
  "auditBoundaries",
  "coverage",
  "auditCoverage",
]);

const AUDIT_CONTROL_FIELDS = Object.freeze([
  "controls",
  "auditControls",
  "auditabilityControls",
  "controlRequirements",
]);

const AUDIT_SUBJECT_FIELDS = Object.freeze([
  "subjects",
  "auditSubjects",
  "objects",
  "auditObjects",
  "operations",
  "auditedOperations",
  "decisions",
  "auditedDecisions",
]);

const TRACEABILITY_FIELDS = Object.freeze([
  "traceability",
  "auditTraceability",
  "traceabilityRules",
  "auditTrailRequirements",
  "auditTrail",
]);

const ATTRIBUTION_FIELDS = Object.freeze([
  "attribution",
  "auditAttribution",
  "attributionRules",
  "actorAttribution",
  "decisionAttribution",
]);

const RECONSTRUCTABILITY_FIELDS = Object.freeze([
  "reconstructability",
  "reconstruction",
  "auditReconstructability",
  "reconstructabilityRules",
  "reconstructionRules",
]);

const CLASSIFICATION_FIELDS = Object.freeze([
  "classification",
  "classifications",
  "auditClassification",
  "auditClassifications",
]);

const AUTHORITY_FIELDS = Object.freeze([
  "authority",
  "authorities",
  "auditAuthority",
  "auditAuthorities",
  "approvalAuthority",
]);

const OWNERSHIP_FIELDS = Object.freeze([
  "owner",
  "owners",
  "ownership",
  "auditOwner",
  "auditOwners",
  "auditOwnership",
]);

const RESPONSIBILITY_FIELDS = Object.freeze([
  "responsibility",
  "responsibilities",
  "auditResponsibility",
  "auditResponsibilities",
  "accountability",
]);

const RETENTION_FIELDS = Object.freeze([
  "retention",
  "retentionRules",
  "evidenceRetention",
  "auditEvidenceRetention",
  "retentionRequirements",
]);

const PROTECTION_FIELDS = Object.freeze([
  "protection",
  "protectionRules",
  "evidenceProtection",
  "auditEvidenceProtection",
  "integrityProtection",
]);

const ACCESSIBILITY_FIELDS = Object.freeze([
  "accessibility",
  "accessRules",
  "evidenceAccessibility",
  "auditEvidenceAccessibility",
  "evidenceAccess",
]);

const EXCEPTION_FIELDS = Object.freeze([
  "exceptions",
  "auditExceptions",
  "exclusions",
  "auditExclusions",
  "derogations",
  "auditDerogations",
]);

const REVIEW_FIELDS = Object.freeze([
  "review",
  "reviews",
  "reviewRules",
  "auditReview",
  "auditReviews",
  "auditReviewRules",
]);

const ATTESTATION_FIELDS = Object.freeze([
  "attestation",
  "attestations",
  "attestationRules",
  "auditAttestation",
  "auditAttestations",
]);

const MAINTENANCE_FIELDS = Object.freeze([
  "maintenance",
  "maintenanceRules",
  "auditabilityMaintenance",
  "auditMaintenance",
  "continuousAuditability",
]);

const DECLARED_STATUS_FIELDS = Object.freeze([
  "status",
  "auditStatus",
  "auditabilityStatus",
  "classification",
]);

const DECLARED_AUDITABLE_FIELDS = Object.freeze([
  "auditable",
  "isAuditable",
  "auditEnabled",
  "auditabilityEnabled",
  "meetsAuditRequirements",
]);

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const normalizeObject = (value) => (isObject(value) ? value : {});

const normalizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeToken = (value) =>
  normalizeString(value)
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");

const normalizeCollection = (value) => {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined && item !== null);
  }

  if (value === undefined || value === null || value === "") {
    return [];
  }

  return [value];
};

const stableSerialize = (value) => {
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(",")}]`;
  }

  if (isObject(value)) {
    const keys = Object.keys(value).sort();

    return `{${keys
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableSerialize(value[key])}`,
      )
      .join(",")}}`;
  }

  return JSON.stringify(value);
};

const uniqueCollection = (values) => {
  const seen = new Set();

  return values.filter((value) => {
    const serializedValue = stableSerialize(value);

    if (seen.has(serializedValue)) {
      return false;
    }

    seen.add(serializedValue);
    return true;
  });
};

const deepFreeze = (value) => {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.freeze(value);

  Object.values(value).forEach((nestedValue) => {
    deepFreeze(nestedValue);
  });

  return value;
};

const selectFirstDefinedValue = (source, fields) => {
  const normalizedSource = normalizeObject(source);

  for (const field of fields) {
    if (
      Object.prototype.hasOwnProperty.call(normalizedSource, field) &&
      normalizedSource[field] !== undefined &&
      normalizedSource[field] !== null
    ) {
      return normalizedSource[field];
    }
  }

  return undefined;
};

const readAuditSection = (source) => {
  const normalizedSource = normalizeObject(source);
  const auditSection = selectFirstDefinedValue(
    normalizedSource,
    AUDIT_SECTION_FIELDS,
  );

  return normalizeObject(auditSection);
};

const extractCollection = (sources, candidateFields) =>
  uniqueCollection(
    sources.flatMap((source) => {
      const normalizedSource = normalizeObject(source);
      const auditSection = readAuditSection(normalizedSource);

      const directValue = selectFirstDefinedValue(
        normalizedSource,
        candidateFields,
      );

      const auditValue = selectFirstDefinedValue(
        auditSection,
        candidateFields,
      );

      return [
        ...normalizeCollection(directValue),
        ...normalizeCollection(auditValue),
      ];
    }),
  );

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    const normalizedSource = normalizeObject(source);
    const auditSection = readAuditSection(normalizedSource);

    for (const candidate of [auditSection, normalizedSource]) {
      for (const field of candidateFields) {
        if (typeof candidate[field] === "boolean") {
          return candidate[field];
        }
      }
    }
  }

  return undefined;
};

const extractDeclaredStatus = (sources) => {
  for (const source of sources) {
    const normalizedSource = normalizeObject(source);
    const auditSection = readAuditSection(normalizedSource);

    for (const candidate of [auditSection, normalizedSource]) {
      const declaredStatus = selectFirstDefinedValue(
        candidate,
        DECLARED_STATUS_FIELDS,
      );

      const normalizedStatus = normalizeToken(declaredStatus);

      if (
        [
          "auditable",
          "audit-ready",
          "compliant",
          "enabled",
          "complete",
        ].includes(normalizedStatus)
      ) {
        return AUDIT_STATUS.AUDITABLE;
      }

      if (
        [
          "partially-auditable",
          "partial",
          "partially-compliant",
          "incomplete",
        ].includes(normalizedStatus)
      ) {
        return AUDIT_STATUS.PARTIALLY_AUDITABLE;
      }

      if (
        [
          "not-auditable",
          "unauditable",
          "non-auditable",
          "not-compliant",
          "disabled",
        ].includes(normalizedStatus)
      ) {
        return AUDIT_STATUS.NOT_AUDITABLE;
      }

      if (
        [
          "not-declared",
          "unknown",
          "undefined",
          "not-assessed",
          "not-evaluated",
          "indeterminate",
        ].includes(normalizedStatus)
      ) {
        return AUDIT_STATUS.NOT_DECLARED;
      }
    }
  }

  return undefined;
};

const extractIdentifier = (entry, fallbackIdentifier) => {
  const identifier = selectFirstDefinedValue(
    normalizeObject(entry),
    IDENTIFIER_FIELDS,
  );

  const normalizedIdentifier = normalizeString(identifier);

  return normalizedIdentifier || fallbackIdentifier;
};

const extractIntelligenceEntries = (source, sourceName) => {
  const normalizedSource = normalizeObject(source);
  const directCollection = selectFirstDefinedValue(
    normalizedSource,
    INTELLIGENCE_COLLECTION_FIELDS,
  );

  if (Array.isArray(directCollection)) {
    return directCollection.map((entry, index) => ({
      entry: normalizeObject(entry),
      sourceName,
      sourceIndex: index,
    }));
  }

  if (isObject(directCollection)) {
    return Object.entries(directCollection).map(
      ([key, entry], index) => ({
        entry: {
          ...normalizeObject(entry),
          id:
            extractIdentifier(entry, "") ||
            normalizeString(key),
        },
        sourceName,
        sourceIndex: index,
      }),
    );
  }

  return [];
};

const buildSourceEntries = ({
  metadata,
  configuration,
  policy,
}) => {
  const sourceMap = {
    metadata: normalizeObject(metadata),
    configuration: normalizeObject(configuration),
    policy: normalizeObject(policy),
  };

  const extractedEntries = SOURCE_NAMES.flatMap((sourceName) =>
    extractIntelligenceEntries(
      sourceMap[sourceName],
      sourceName,
    ),
  );

  if (extractedEntries.length > 0) {
    return extractedEntries;
  }

  return SOURCE_NAMES.map((sourceName, sourceIndex) => ({
    entry: sourceMap[sourceName],
    sourceName,
    sourceIndex,
  })).filter(({ entry }) => Object.keys(entry).length > 0);
};

const groupEntriesByIdentifier = (sourceEntries) => {
  const groupedEntries = new Map();

  sourceEntries.forEach(
    ({ entry, sourceName, sourceIndex }) => {
      const identifier = extractIdentifier(
        entry,
        `${sourceName}-intelligence-${sourceIndex + 1}`,
      );

      if (!groupedEntries.has(identifier)) {
        groupedEntries.set(identifier, []);
      }

      groupedEntries.get(identifier).push({
        entry,
        sourceName,
        sourceIndex,
      });
    },
  );

  return [...groupedEntries.entries()]
    .sort(([leftIdentifier], [rightIdentifier]) =>
      leftIdentifier.localeCompare(rightIdentifier),
    )
    .map(([identifier, entries]) => ({
      identifier,
      entries,
    }));
};

const createFinding = ({
  code,
  category,
  severity,
  message,
  subject,
  sources = [],
}) => ({
  code,
  category,
  severity,
  message,
  subject,
  sources: [...sources].sort(),
});

const hasDeclaredValue = (values) => values.length > 0;

const hasAuthorityReference = (exception) => {
  if (!isObject(exception)) {
    return false;
  }

  return Boolean(
    normalizeString(
      selectFirstDefinedValue(exception, [
        "authority",
        "authorizedBy",
        "approvedBy",
        "approvalAuthority",
        "derogationAuthority",
        "exceptionAuthority",
      ]),
    ),
  );
};

const evaluateRequiredDeclaration = ({
  values,
  findings,
  code,
  category,
  severity,
  message,
  subject,
  sources,
}) => {
  if (!hasDeclaredValue(values)) {
    findings.push(
      createFinding({
        code,
        category,
        severity,
        message,
        subject,
        sources,
      }),
    );
  }
};

const detectConflictingScalarValues = ({
  entries,
  candidateFields,
  category,
  code,
  message,
  subject,
}) => {
  const declarations = entries.flatMap(
    ({ entry, sourceName }) => {
      const auditSection = readAuditSection(entry);

      return [entry, auditSection].flatMap((candidate) => {
        const value = selectFirstDefinedValue(
          candidate,
          candidateFields,
        );

        if (
          value === undefined ||
          value === null ||
          isObject(value) ||
          Array.isArray(value)
        ) {
          return [];
        }

        const normalizedValue =
          typeof value === "string"
            ? normalizeToken(value)
            : stableSerialize(value);

        return normalizedValue
          ? [{ sourceName, value: normalizedValue }]
          : [];
      });
    },
  );

  const uniqueValues = [
    ...new Set(declarations.map(({ value }) => value)),
  ];

  if (uniqueValues.length <= 1) {
    return [];
  }

  return [
    createFinding({
      code,
      category,
      severity: FINDING_SEVERITY.HIGH,
      message,
      subject,
      sources: declarations.map(
        ({ sourceName }) => sourceName,
      ),
    }),
  ];
};

const determineAuditStatus = ({
  sources,
  findings,
  requirements,
  scopes,
  controls,
  traceabilityRules,
  attributionRules,
  reconstructabilityRules,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredAuditable = extractDeclaredBoolean(
    sources,
    DECLARED_AUDITABLE_FIELDS,
  );

  if (declaredAuditable === false) {
    return AUDIT_STATUS.NOT_AUDITABLE;
  }

  const criticalOrHighFindings = findings.filter(
    ({ severity }) =>
      severity === FINDING_SEVERITY.CRITICAL ||
      severity === FINDING_SEVERITY.HIGH,
  );

  if (criticalOrHighFindings.length > 0) {
    return AUDIT_STATUS.NOT_AUDITABLE;
  }

  if (findings.length > 0) {
    return AUDIT_STATUS.PARTIALLY_AUDITABLE;
  }

  const hasCoreAuditDeclarations =
    requirements.length > 0 &&
    scopes.length > 0 &&
    controls.length > 0 &&
    traceabilityRules.length > 0 &&
    attributionRules.length > 0 &&
    reconstructabilityRules.length > 0;

  if (
    declaredAuditable === true ||
    hasCoreAuditDeclarations
  ) {
    return AUDIT_STATUS.AUDITABLE;
  }

  return AUDIT_STATUS.NOT_DECLARED;
};

const evaluateIntelligenceAudit = ({
  identifier,
  entries,
}) => {
  const sources = entries.map(({ entry }) => entry);
  const sourceNames = [
    ...new Set(entries.map(({ sourceName }) => sourceName)),
  ].sort();

  const requirements = extractCollection(
    sources,
    AUDIT_REQUIREMENT_FIELDS,
  );

  const scopes = extractCollection(
    sources,
    AUDIT_SCOPE_FIELDS,
  );

  const controls = extractCollection(
    sources,
    AUDIT_CONTROL_FIELDS,
  );

  const subjects = extractCollection(
    sources,
    AUDIT_SUBJECT_FIELDS,
  );

  const traceabilityRules = extractCollection(
    sources,
    TRACEABILITY_FIELDS,
  );

  const attributionRules = extractCollection(
    sources,
    ATTRIBUTION_FIELDS,
  );

  const reconstructabilityRules = extractCollection(
    sources,
    RECONSTRUCTABILITY_FIELDS,
  );

  const classifications = extractCollection(
    sources,
    CLASSIFICATION_FIELDS,
  );

  const authorities = extractCollection(
    sources,
    AUTHORITY_FIELDS,
  );

  const ownership = extractCollection(
    sources,
    OWNERSHIP_FIELDS,
  );

  const responsibilities = extractCollection(
    sources,
    RESPONSIBILITY_FIELDS,
  );

  const retentionRequirements = extractCollection(
    sources,
    RETENTION_FIELDS,
  );

  const protectionRequirements = extractCollection(
    sources,
    PROTECTION_FIELDS,
  );

  const accessibilityRequirements = extractCollection(
    sources,
    ACCESSIBILITY_FIELDS,
  );

  const exceptions = extractCollection(
    sources,
    EXCEPTION_FIELDS,
  );

  const reviewRules = extractCollection(
    sources,
    REVIEW_FIELDS,
  );

  const attestationRules = extractCollection(
    sources,
    ATTESTATION_FIELDS,
  );

  const maintenanceRules = extractCollection(
    sources,
    MAINTENANCE_FIELDS,
  );

  const findings = [];

  evaluateRequiredDeclaration({
    values: requirements,
    findings,
    code: "INTELLIGENCE_AUDIT_REQUIREMENTS_NOT_DECLARED",
    category: FINDING_CATEGORY.REQUIREMENTS,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "No declarative audit requirements are defined for the registered Intelligence definition.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: scopes,
    findings,
    code: "INTELLIGENCE_AUDIT_SCOPE_NOT_DECLARED",
    category: FINDING_CATEGORY.SCOPE,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "No declarative audit scope or audit boundary is defined.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: controls,
    findings,
    code: "INTELLIGENCE_AUDIT_CONTROLS_NOT_DECLARED",
    category: FINDING_CATEGORY.CONTROLS,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "No declarative audit controls are defined.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: subjects,
    findings,
    code: "INTELLIGENCE_AUDIT_SUBJECTS_NOT_DECLARED",
    category: FINDING_CATEGORY.SUBJECTS,
    severity: FINDING_SEVERITY.MEDIUM,
    message:
      "Objects, operations, decisions or responsibilities subject to audit are not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: traceabilityRules,
    findings,
    code: "INTELLIGENCE_AUDIT_TRACEABILITY_NOT_DECLARED",
    category: FINDING_CATEGORY.TRACEABILITY,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "Declarative traceability rules are not defined.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: attributionRules,
    findings,
    code: "INTELLIGENCE_AUDIT_ATTRIBUTION_NOT_DECLARED",
    category: FINDING_CATEGORY.ATTRIBUTION,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "Declarative attribution rules are not defined.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: reconstructabilityRules,
    findings,
    code: "INTELLIGENCE_AUDIT_RECONSTRUCTABILITY_NOT_DECLARED",
    category: FINDING_CATEGORY.RECONSTRUCTABILITY,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "Declarative reconstructability rules are not defined.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: classifications,
    findings,
    code: "INTELLIGENCE_AUDIT_CLASSIFICATION_NOT_DECLARED",
    category: FINDING_CATEGORY.CLASSIFICATION,
    severity: FINDING_SEVERITY.MEDIUM,
    message:
      "No audit classification is declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: authorities,
    findings,
    code: "INTELLIGENCE_AUDIT_AUTHORITY_NOT_DECLARED",
    category: FINDING_CATEGORY.AUTHORITY,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "No audit authority is declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: ownership,
    findings,
    code: "INTELLIGENCE_AUDIT_OWNERSHIP_NOT_DECLARED",
    category: FINDING_CATEGORY.OWNERSHIP,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "Audit ownership is not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: responsibilities,
    findings,
    code: "INTELLIGENCE_AUDIT_RESPONSIBILITIES_NOT_DECLARED",
    category: FINDING_CATEGORY.RESPONSIBILITY,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "Audit responsibilities and accountability are not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: retentionRequirements,
    findings,
    code: "INTELLIGENCE_AUDIT_EVIDENCE_RETENTION_NOT_DECLARED",
    category: FINDING_CATEGORY.EVIDENCE_RETENTION,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "Evidence retention requirements are not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: protectionRequirements,
    findings,
    code: "INTELLIGENCE_AUDIT_EVIDENCE_PROTECTION_NOT_DECLARED",
    category: FINDING_CATEGORY.EVIDENCE_PROTECTION,
    severity: FINDING_SEVERITY.HIGH,
    message:
      "Evidence protection and integrity requirements are not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: accessibilityRequirements,
    findings,
    code: "INTELLIGENCE_AUDIT_EVIDENCE_ACCESSIBILITY_NOT_DECLARED",
    category: FINDING_CATEGORY.EVIDENCE_ACCESSIBILITY,
    severity: FINDING_SEVERITY.MEDIUM,
    message:
      "Evidence accessibility requirements are not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: reviewRules,
    findings,
    code: "INTELLIGENCE_AUDIT_REVIEW_RULES_NOT_DECLARED",
    category: FINDING_CATEGORY.REVIEW,
    severity: FINDING_SEVERITY.MEDIUM,
    message:
      "Audit review rules are not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: attestationRules,
    findings,
    code: "INTELLIGENCE_AUDIT_ATTESTATION_RULES_NOT_DECLARED",
    category: FINDING_CATEGORY.ATTESTATION,
    severity: FINDING_SEVERITY.MEDIUM,
    message:
      "Audit attestation rules are not declared.",
    subject: identifier,
    sources: sourceNames,
  });

  evaluateRequiredDeclaration({
    values: maintenanceRules,
    findings,
    code: "INTELLIGENCE_AUDITABILITY_MAINTENANCE_NOT_DECLARED",
    category: FINDING_CATEGORY.MAINTENANCE,
    severity: FINDING_SEVERITY.MEDIUM,
    message:
      "Rules for maintaining declarative auditability are not defined.",
    subject: identifier,
    sources: sourceNames,
  });

  exceptions
    .filter(
      (exception) =>
        isObject(exception) &&
        !hasAuthorityReference(exception),
    )
    .forEach(() => {
      findings.push(
        createFinding({
          code: "INTELLIGENCE_AUDIT_EXCEPTION_WITHOUT_AUTHORITY",
          category: FINDING_CATEGORY.EXCEPTIONS,
          severity: FINDING_SEVERITY.HIGH,
          message:
            "An audit exception, exclusion or derogation is declared without an associated authority.",
          subject: identifier,
          sources: sourceNames,
        }),
      );
    });

  findings.push(
    ...detectConflictingScalarValues({
      entries,
      candidateFields: DECLARED_STATUS_FIELDS,
      category: FINDING_CATEGORY.CONFLICT,
      code: "INTELLIGENCE_AUDIT_STATUS_CONFLICT",
      message:
        "Conflicting declarative audit statuses were detected.",
      subject: identifier,
    }),
  );

  findings.push(
    ...detectConflictingScalarValues({
      entries,
      candidateFields: DECLARED_AUDITABLE_FIELDS,
      category: FINDING_CATEGORY.CONFLICT,
      code: "INTELLIGENCE_AUDITABILITY_DECLARATION_CONFLICT",
      message:
        "Conflicting declarative auditability values were detected.",
      subject: identifier,
    }),
  );

  const orderedFindings = findings
    .map((finding, index) => ({
      ...finding,
      sequence: index + 1,
    }))
    .sort((leftFinding, rightFinding) => {
      const categoryComparison =
        leftFinding.category.localeCompare(
          rightFinding.category,
        );

      if (categoryComparison !== 0) {
        return categoryComparison;
      }

      return leftFinding.code.localeCompare(rightFinding.code);
    })
    .map((finding, index) => ({
      ...finding,
      sequence: index + 1,
    }));

  const status = determineAuditStatus({
    sources,
    findings: orderedFindings,
    requirements,
    scopes,
    controls,
    traceabilityRules,
    attributionRules,
    reconstructabilityRules,
  });

  return {
    intelligenceIdentifier: identifier,
    status,
    declarations: {
      requirements,
      scopes,
      controls,
      subjects,
      traceabilityRules,
      attributionRules,
      reconstructabilityRules,
      classifications,
      authorities,
      ownership,
      responsibilities,
      evidence: {
        retentionRequirements,
        protectionRequirements,
        accessibilityRequirements,
      },
      exceptions,
      reviewRules,
      attestationRules,
      maintenanceRules,
    },
    findings: orderedFindings,
    summary: {
      sourceCount: sourceNames.length,
      requirementCount: requirements.length,
      scopeCount: scopes.length,
      controlCount: controls.length,
      subjectCount: subjects.length,
      exceptionCount: exceptions.length,
      findingCount: orderedFindings.length,
      criticalFindingCount: orderedFindings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.CRITICAL,
      ).length,
      highFindingCount: orderedFindings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.HIGH,
      ).length,
      mediumFindingCount: orderedFindings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.MEDIUM,
      ).length,
      lowFindingCount: orderedFindings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.LOW,
      ).length,
    },
    evaluatedSources: sourceNames,
  };
};

const buildAggregateStatus = (evaluations) => {
  if (evaluations.length === 0) {
    return AUDIT_STATUS.NOT_DECLARED;
  }

  if (
    evaluations.some(
      ({ status }) => status === AUDIT_STATUS.NOT_AUDITABLE,
    )
  ) {
    return AUDIT_STATUS.NOT_AUDITABLE;
  }

  if (
    evaluations.some(
      ({ status }) =>
        status === AUDIT_STATUS.PARTIALLY_AUDITABLE,
    )
  ) {
    return AUDIT_STATUS.PARTIALLY_AUDITABLE;
  }

  if (
    evaluations.every(
      ({ status }) => status === AUDIT_STATUS.AUDITABLE,
    )
  ) {
    return AUDIT_STATUS.AUDITABLE;
  }

  return AUDIT_STATUS.NOT_DECLARED;
};

export const AIEnterprisePipelineIntelligenceAuditStage = ({
  metadata = {},
  configuration = {},
  policy = {},
} = {}) => {
  const normalizedInput = {
    metadata: normalizeObject(metadata),
    configuration: normalizeObject(configuration),
    policy: normalizeObject(policy),
  };

  const sourceEntries = buildSourceEntries(normalizedInput);
  const groupedEntries = groupEntriesByIdentifier(sourceEntries);

  const evaluations = groupedEntries.map(
    evaluateIntelligenceAudit,
  );

  const findings = evaluations
    .flatMap(({ findings }) => findings)
    .sort((leftFinding, rightFinding) => {
      const subjectComparison =
        leftFinding.subject.localeCompare(
          rightFinding.subject,
        );

      if (subjectComparison !== 0) {
        return subjectComparison;
      }

      const categoryComparison =
        leftFinding.category.localeCompare(
          rightFinding.category,
        );

      if (categoryComparison !== 0) {
        return categoryComparison;
      }

      return leftFinding.code.localeCompare(rightFinding.code);
    })
    .map((finding, index) => ({
      ...finding,
      sequence: index + 1,
    }));

  const report = {
    type: REPORT_TYPE,
    version: REPORT_VERSION,
    domain: DOMAIN,
    stage: STAGE,
    status: buildAggregateStatus(evaluations),
    input: {
      sources: SOURCE_NAMES,
      metadataProvided:
        Object.keys(normalizedInput.metadata).length > 0,
      configurationProvided:
        Object.keys(normalizedInput.configuration).length > 0,
      policyProvided:
        Object.keys(normalizedInput.policy).length > 0,
    },
    summary: {
      evaluatedIntelligenceCount: evaluations.length,
      auditableCount: evaluations.filter(
        ({ status }) => status === AUDIT_STATUS.AUDITABLE,
      ).length,
      partiallyAuditableCount: evaluations.filter(
        ({ status }) =>
          status === AUDIT_STATUS.PARTIALLY_AUDITABLE,
      ).length,
      notAuditableCount: evaluations.filter(
        ({ status }) =>
          status === AUDIT_STATUS.NOT_AUDITABLE,
      ).length,
      notDeclaredCount: evaluations.filter(
        ({ status }) =>
          status === AUDIT_STATUS.NOT_DECLARED,
      ).length,
      findingCount: findings.length,
      criticalFindingCount: findings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.CRITICAL,
      ).length,
      highFindingCount: findings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.HIGH,
      ).length,
      mediumFindingCount: findings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.MEDIUM,
      ).length,
      lowFindingCount: findings.filter(
        ({ severity }) =>
          severity === FINDING_SEVERITY.LOW,
      ).length,
    },
    evaluations,
    findings,
  };

  return deepFreeze(report);
};