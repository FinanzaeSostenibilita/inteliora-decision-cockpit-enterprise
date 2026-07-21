/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline Optimization Compliance Stage
 *
 * Declarative, immutable, deterministic and side-effect-free compliance
 * evaluation for Enterprise Optimization definitions.
 *
 * This stage:
 * - does not execute compliance controls;
 * - does not certify optimization processes;
 * - does not generate operational attestations;
 * - does not start workflows;
 * - does not apply remediation;
 * - does not mutate the supplied input;
 * - does not access the Enterprise Kernel;
 * - does not orchestrate the Enterprise Pipeline;
 * - does not import modules from other domains.
 */

const STAGE_ID =
  "inteliora.enterprise.pipeline.optimization.compliance";

const STAGE_NAME =
  "AIEnterprisePipelineOptimizationComplianceStage";

const STAGE_VERSION = "2.0.0";

const STAGE_DOMAIN = "optimization";

const STAGE_TYPE = "compliance";

const DEFAULT_CONFIGURATION = deepFreeze({
  enabled: true,

  strict: true,

  requireComplianceMetadata: true,
  requireComplianceStatus: true,
  requireApplicableRequirements: true,
  requireRequirementIdentifiers: true,
  requireRequirementSources: true,
  requireControlReferences: true,
  requireEvidenceReferences: true,
  requirePolicyReferences: true,
  requireGovernanceAlignment: true,
  requireRegistryAlignment: true,

  requireAttestations: false,
  requireValidityPeriod: false,
  requireReviewDate: false,
  requireExpirationDate: false,

  allowExceptions: true,
  allowExemptions: true,
  allowWaivers: true,

  acceptedComplianceStatuses: [
    "compliant",
    "conditionally-compliant",
    "partially-compliant",
    "non-compliant",
    "not-applicable",
    "pending",
    "under-review",
    "unknown",
  ],

  acceptedRequirementStatuses: [
    "satisfied",
    "partially-satisfied",
    "not-satisfied",
    "not-applicable",
    "pending",
    "under-review",
    "unknown",
  ],

  acceptedControlStatuses: [
    "implemented",
    "partially-implemented",
    "not-implemented",
    "not-applicable",
    "planned",
    "under-review",
    "unknown",
  ],

  acceptedEvidenceStatuses: [
    "valid",
    "expired",
    "pending",
    "missing",
    "rejected",
    "under-review",
    "unknown",
  ],

  acceptedAttestationStatuses: [
    "valid",
    "expired",
    "pending",
    "withdrawn",
    "rejected",
    "under-review",
    "unknown",
  ],

  acceptedExceptionStatuses: [
    "approved",
    "pending",
    "rejected",
    "expired",
    "withdrawn",
    "under-review",
    "unknown",
  ],

  failOnMissingMetadata: true,
  failOnMissingRequirements: true,
  failOnMissingRequirementIdentifiers: true,
  failOnMissingRequirementSources: true,
  failOnMissingControls: true,
  failOnMissingEvidence: true,
  failOnInvalidStatus: true,
  failOnExpiredEvidence: true,
  failOnExpiredAttestations: false,
  failOnUnapprovedExceptions: true,
  failOnRegistryMisalignment: true,
  failOnGovernanceMisalignment: true,

  includeInformationalFindings: true,
  includeNormalizedDefinitions: true,
  includeIndexes: true,
});

const DEFAULT_POLICY = deepFreeze({
  id: "inteliora.enterprise.pipeline.optimization.compliance.default-policy",
  version: "2.0.0",
  domain: STAGE_DOMAIN,
  type: STAGE_TYPE,

  principles: [
    "lawfulness",
    "regulatory-alignment",
    "organizational-alignment",
    "policy-conformance",
    "control-traceability",
    "evidence-traceability",
    "attestation-verifiability",
    "exception-governance",
    "registry-consistency",
    "governance-consistency",
    "determinism",
    "immutability",
  ],

  severityByFindingType: {
    invalidInput: "critical",
    missingDefinitionIdentifier: "error",
    duplicateDefinitionIdentifier: "error",
    missingComplianceMetadata: "error",
    missingComplianceStatus: "error",
    invalidComplianceStatus: "error",
    missingRequirements: "error",
    missingRequirementIdentifier: "error",
    duplicateRequirementIdentifier: "error",
    missingRequirementSource: "error",
    invalidRequirementStatus: "error",
    unsatisfiedRequirement: "error",
    partiallySatisfiedRequirement: "warning",
    missingControls: "error",
    missingControlIdentifier: "error",
    duplicateControlIdentifier: "error",
    invalidControlStatus: "error",
    unimplementedControl: "error",
    partiallyImplementedControl: "warning",
    missingEvidence: "error",
    missingEvidenceIdentifier: "error",
    duplicateEvidenceIdentifier: "error",
    invalidEvidenceStatus: "error",
    expiredEvidence: "error",
    missingAttestations: "warning",
    invalidAttestationStatus: "error",
    expiredAttestation: "warning",
    missingPolicyReferences: "error",
    missingRegistryReference: "error",
    unknownRegistryReference: "error",
    missingGovernanceReference: "error",
    governanceMisalignment: "error",
    missingExceptionIdentifier: "error",
    invalidExceptionStatus: "error",
    unapprovedException: "error",
    expiredException: "error",
    invalidValidityPeriod: "error",
    expiredComplianceDeclaration: "error",
    futureEffectiveDate: "warning",
    missingReviewDate: "warning",
    overdueReview: "warning",
    missingExpirationDate: "warning",
    internallyInconsistentStatus: "error",
    informational: "info",
  },
});

const STAGE_METADATA = deepFreeze({
  id: STAGE_ID,
  name: STAGE_NAME,
  version: STAGE_VERSION,
  domain: STAGE_DOMAIN,
  type: STAGE_TYPE,

  position: 3,

  responsibilities: [
    "normalize optimization compliance declarations",
    "evaluate compliance metadata",
    "evaluate applicable requirements",
    "evaluate regulatory references",
    "evaluate policy and standard references",
    "evaluate declared compliance controls",
    "evaluate evidence references",
    "evaluate attestations",
    "evaluate exceptions, exemptions and waivers",
    "evaluate declared validity and review periods",
    "evaluate registry alignment",
    "evaluate governance alignment",
    "produce deterministic compliance findings",
    "produce immutable compliance evaluations",
  ],

  characteristics: {
    immutable: true,
    deterministic: true,
    sideEffectFree: true,
    metadataDriven: true,
    configurationDriven: true,
    policyDriven: true,
    registryAware: true,
    governanceAware: true,
    complianceAware: true,
    auditAware: false,
    riskAware: false,
    securityAware: false,
    privacyAware: false,
  },

  boundaries: {
    executesRuntimeControls: false,
    performsCertification: false,
    issuesAttestations: false,
    startsWorkflows: false,
    appliesRemediation: false,
    mutatesInput: false,
    accessesKernel: false,
    orchestratesPipeline: false,
    importsOtherDomains: false,
  },
});

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function asTrimmedString(value, fallback = "") {
  return isNonEmptyString(value) ? value.trim() : fallback;
}

function asArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
}

function uniqueStrings(values) {
  return Array.from(
    new Set(
      asArray(values)
        .filter(isNonEmptyString)
        .map((value) => value.trim())
    )
  ).sort(compareStrings);
}

function compareStrings(left, right) {
  return String(left).localeCompare(String(right), "en", {
    sensitivity: "base",
    numeric: true,
  });
}

function sortByIdentifier(left, right) {
  return compareStrings(
    left?.id ?? left?.key ?? left?.name ?? "",
    right?.id ?? right?.key ?? right?.name ?? ""
  );
}

function normalizeBoolean(value, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}

function normalizeDate(value) {
  if (!isNonEmptyString(value)) {
    return null;
  }

  const normalized = value.trim();
  const timestamp = Date.parse(normalized);

  return Number.isNaN(timestamp)
    ? normalized
    : new Date(timestamp).toISOString();
}

function isValidDate(value) {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value));
}

function isDateBefore(left, right) {
  if (!isValidDate(left) || !isValidDate(right)) {
    return false;
  }

  return Date.parse(left) < Date.parse(right);
}

function isDateAfter(left, right) {
  if (!isValidDate(left) || !isValidDate(right)) {
    return false;
  }

  return Date.parse(left) > Date.parse(right);
}

function cloneValue(value, seen = new WeakMap()) {
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value instanceof Date) {
    return new Date(value.getTime()).toISOString();
  }

  if (typeof value !== "object") {
    return String(value);
  }

  if (seen.has(value)) {
    return "[Circular]";
  }

  seen.set(value, true);

  if (Array.isArray(value)) {
    return value.map((item) => cloneValue(item, seen));
  }

  const result = {};

  Object.keys(value)
    .sort(compareStrings)
    .forEach((key) => {
      result[key] = cloneValue(value[key], seen);
    });

  return result;
}

function deepFreeze(value, seen = new WeakSet()) {
  if (
    value === null ||
    value === undefined ||
    typeof value !== "object" ||
    seen.has(value)
  ) {
    return value;
  }

  seen.add(value);

  Object.getOwnPropertyNames(value).forEach((propertyName) => {
    deepFreeze(value[propertyName], seen);
  });

  return Object.freeze(value);
}

function mergeConfiguration(base, override) {
  if (!isObject(override)) {
    return cloneValue(base);
  }

  const merged = cloneValue(base);

  Object.keys(override).forEach((key) => {
    const overrideValue = override[key];

    if (isObject(overrideValue) && isObject(merged[key])) {
      merged[key] = mergeConfiguration(merged[key], overrideValue);
      return;
    }

    merged[key] = cloneValue(overrideValue);
  });

  return merged;
}

function normalizeStatus(value, fallback = "unknown") {
  return asTrimmedString(value, fallback).toLowerCase();
}

function normalizeReference(reference, index, prefix) {
  if (isNonEmptyString(reference)) {
    const value = reference.trim();

    return {
      id: value,
      type: "reference",
      source: value,
      status: "declared",
      metadata: {},
    };
  }

  const source = isObject(reference) ? reference : {};

  return {
    id: asTrimmedString(
      source.id ??
        source.referenceId ??
        source.key ??
        source.code ??
        source.name,
      `${prefix}-${index + 1}`
    ),

    type: asTrimmedString(
      source.type ?? source.referenceType ?? source.category,
      "reference"
    ).toLowerCase(),

    source: asTrimmedString(
      source.source ??
        source.uri ??
        source.url ??
        source.location ??
        source.name
    ),

    status: normalizeStatus(source.status, "declared"),

    version: asTrimmedString(source.version),

    effectiveDate: normalizeDate(
      source.effectiveDate ?? source.validFrom
    ),

    expirationDate: normalizeDate(
      source.expirationDate ?? source.expiresAt ?? source.validUntil
    ),

    metadata: cloneValue(source.metadata ?? {}),
  };
}

function normalizeRequirement(requirement, index) {
  const source = isObject(requirement)
    ? requirement
    : isNonEmptyString(requirement)
      ? { id: requirement, source: requirement }
      : {};

  return {
    id: asTrimmedString(
      source.id ??
        source.requirementId ??
        source.key ??
        source.code,
      `requirement-${index + 1}`
    ),

    name: asTrimmedString(
      source.name ?? source.title ?? source.label
    ),

    description: asTrimmedString(source.description),

    category: asTrimmedString(
      source.category ?? source.type,
      "unspecified"
    ).toLowerCase(),

    source: asTrimmedString(
      source.source ??
        source.authority ??
        source.regulation ??
        source.standard ??
        source.framework
    ),

    sourceType: asTrimmedString(
      source.sourceType ??
        source.authorityType ??
        source.referenceType,
      "unspecified"
    ).toLowerCase(),

    status: normalizeStatus(
      source.status ?? source.complianceStatus,
      "unknown"
    ),

    mandatory: normalizeBoolean(
      source.mandatory ?? source.required,
      true
    ),

    applicable: normalizeBoolean(source.applicable, true),

    applicability: cloneValue(source.applicability ?? {}),

    controlReferences: uniqueStrings(
      source.controlReferences ??
        source.controls ??
        source.controlIds
    ),

    evidenceReferences: uniqueStrings(
      source.evidenceReferences ??
        source.evidence ??
        source.evidenceIds
    ),

    policyReferences: uniqueStrings(
      source.policyReferences ??
        source.policies ??
        source.policyIds
    ),

    effectiveDate: normalizeDate(
      source.effectiveDate ?? source.validFrom
    ),

    expirationDate: normalizeDate(
      source.expirationDate ??
        source.expiresAt ??
        source.validUntil
    ),

    reviewDate: normalizeDate(
      source.reviewDate ?? source.nextReviewDate
    ),

    metadata: cloneValue(source.metadata ?? {}),
  };
}

function normalizeControl(control, index) {
  const source = isObject(control)
    ? control
    : isNonEmptyString(control)
      ? { id: control }
      : {};

  return {
    id: asTrimmedString(
      source.id ??
        source.controlId ??
        source.key ??
        source.code,
      `control-${index + 1}`
    ),

    name: asTrimmedString(
      source.name ?? source.title ?? source.label
    ),

    description: asTrimmedString(source.description),

    category: asTrimmedString(
      source.category ?? source.type,
      "unspecified"
    ).toLowerCase(),

    status: normalizeStatus(
      source.status ?? source.implementationStatus,
      "unknown"
    ),

    owner: asTrimmedString(
      source.owner ??
        source.controlOwner ??
        source.responsibleParty
    ),

    requirementReferences: uniqueStrings(
      source.requirementReferences ??
        source.requirements ??
        source.requirementIds
    ),

    evidenceReferences: uniqueStrings(
      source.evidenceReferences ??
        source.evidence ??
        source.evidenceIds
    ),

    policyReferences: uniqueStrings(
      source.policyReferences ??
        source.policies ??
        source.policyIds
    ),

    effectiveDate: normalizeDate(
      source.effectiveDate ?? source.validFrom
    ),

    expirationDate: normalizeDate(
      source.expirationDate ??
        source.expiresAt ??
        source.validUntil
    ),

    reviewDate: normalizeDate(
      source.reviewDate ?? source.nextReviewDate
    ),

    metadata: cloneValue(source.metadata ?? {}),
  };
}

function normalizeEvidence(evidence, index) {
  const source = isObject(evidence)
    ? evidence
    : isNonEmptyString(evidence)
      ? { id: evidence, reference: evidence }
      : {};

  return {
    id: asTrimmedString(
      source.id ??
        source.evidenceId ??
        source.key ??
        source.code,
      `evidence-${index + 1}`
    ),

    name: asTrimmedString(
      source.name ?? source.title ?? source.label
    ),

    type: asTrimmedString(
      source.type ?? source.evidenceType,
      "unspecified"
    ).toLowerCase(),

    status: normalizeStatus(source.status, "unknown"),

    reference: asTrimmedString(
      source.reference ??
        source.source ??
        source.uri ??
        source.url ??
        source.location
    ),

    issuer: asTrimmedString(
      source.issuer ?? source.authority ?? source.provider
    ),

    requirementReferences: uniqueStrings(
      source.requirementReferences ??
        source.requirements ??
        source.requirementIds
    ),

    controlReferences: uniqueStrings(
      source.controlReferences ??
        source.controls ??
        source.controlIds
    ),

    issuedAt: normalizeDate(
      source.issuedAt ?? source.issueDate ?? source.createdAt
    ),

    effectiveDate: normalizeDate(
      source.effectiveDate ?? source.validFrom
    ),

    expirationDate: normalizeDate(
      source.expirationDate ??
        source.expiresAt ??
        source.validUntil
    ),

    metadata: cloneValue(source.metadata ?? {}),
  };
}

function normalizeAttestation(attestation, index) {
  const source = isObject(attestation)
    ? attestation
    : isNonEmptyString(attestation)
      ? { id: attestation }
      : {};

  return {
    id: asTrimmedString(
      source.id ??
        source.attestationId ??
        source.key ??
        source.code,
      `attestation-${index + 1}`
    ),

    name: asTrimmedString(
      source.name ?? source.title ?? source.label
    ),

    type: asTrimmedString(
      source.type ?? source.attestationType,
      "unspecified"
    ).toLowerCase(),

    status: normalizeStatus(source.status, "unknown"),

    issuer: asTrimmedString(
      source.issuer ??
        source.authority ??
        source.attestedBy
    ),

    scope: cloneValue(source.scope ?? {}),

    evidenceReferences: uniqueStrings(
      source.evidenceReferences ??
        source.evidence ??
        source.evidenceIds
    ),

    issuedAt: normalizeDate(
      source.issuedAt ?? source.issueDate
    ),

    effectiveDate: normalizeDate(
      source.effectiveDate ?? source.validFrom
    ),

    expirationDate: normalizeDate(
      source.expirationDate ??
        source.expiresAt ??
        source.validUntil
    ),

    metadata: cloneValue(source.metadata ?? {}),
  };
}

function normalizeException(exception, index) {
  const source = isObject(exception)
    ? exception
    : isNonEmptyString(exception)
      ? { id: exception }
      : {};

  return {
    id: asTrimmedString(
      source.id ??
        source.exceptionId ??
        source.waiverId ??
        source.exemptionId ??
        source.key ??
        source.code,
      `exception-${index + 1}`
    ),

    type: asTrimmedString(
      source.type ??
        source.exceptionType ??
        source.category,
      "exception"
    ).toLowerCase(),

    status: normalizeStatus(
      source.status ?? source.approvalStatus,
      "unknown"
    ),

    reason: asTrimmedString(
      source.reason ??
        source.justification ??
        source.description
    ),

    authority: asTrimmedString(
      source.authority ??
        source.approvedBy ??
        source.owner
    ),

    requirementReferences: uniqueStrings(
      source.requirementReferences ??
        source.requirements ??
        source.requirementIds
    ),

    controlReferences: uniqueStrings(
      source.controlReferences ??
        source.controls ??
        source.controlIds
    ),

    effectiveDate: normalizeDate(
      source.effectiveDate ?? source.validFrom
    ),

    expirationDate: normalizeDate(
      source.expirationDate ??
        source.expiresAt ??
        source.validUntil
    ),

    reviewDate: normalizeDate(
      source.reviewDate ?? source.nextReviewDate
    ),

    metadata: cloneValue(source.metadata ?? {}),
  };
}

function extractDefinitions(input) {
  if (Array.isArray(input)) {
    return input;
  }

  if (!isObject(input)) {
    return [];
  }

  const candidates = [
    input.definitions,
    input.optimizations,
    input.optimizationDefinitions,
    input.items,
    input.entries,
    input.registry?.entries,
    input.registry?.definitions,
  ];

  const selected = candidates.find(Array.isArray);

  if (selected) {
    return selected;
  }

  if (
    input.id ||
    input.optimizationId ||
    input.name ||
    input.compliance
  ) {
    return [input];
  }

  return [];
}

function normalizeDefinition(definition, index) {
  const source = isObject(definition) ? definition : {};

  const compliance = isObject(source.compliance)
    ? source.compliance
    : isObject(source.metadata?.compliance)
      ? source.metadata.compliance
      : {};

  const requirements = asArray(
    compliance.requirements ??
      compliance.applicableRequirements ??
      source.complianceRequirements
  )
    .map(normalizeRequirement)
    .sort(sortByIdentifier);

  const controls = asArray(
    compliance.controls ??
      compliance.complianceControls ??
      source.complianceControls
  )
    .map(normalizeControl)
    .sort(sortByIdentifier);

  const evidence = asArray(
    compliance.evidence ??
      compliance.evidences ??
      compliance.evidenceReferences ??
      source.complianceEvidence
  )
    .map(normalizeEvidence)
    .sort(sortByIdentifier);

  const attestations = asArray(
    compliance.attestations ??
      compliance.certifications ??
      source.complianceAttestations
  )
    .map(normalizeAttestation)
    .sort(sortByIdentifier);

  const exceptions = asArray(
    compliance.exceptions ??
      compliance.exemptions ??
      compliance.waivers ??
      source.complianceExceptions
  )
    .map(normalizeException)
    .sort(sortByIdentifier);

  const policyReferences = asArray(
    compliance.policyReferences ??
      compliance.policies ??
      source.policyReferences ??
      source.governance?.policyReferences
  )
    .map((item, itemIndex) =>
      normalizeReference(item, itemIndex, "policy")
    )
    .sort(sortByIdentifier);

  const standardReferences = asArray(
    compliance.standardReferences ??
      compliance.standards
  )
    .map((item, itemIndex) =>
      normalizeReference(item, itemIndex, "standard")
    )
    .sort(sortByIdentifier);

  const frameworkReferences = asArray(
    compliance.frameworkReferences ??
      compliance.frameworks
  )
    .map((item, itemIndex) =>
      normalizeReference(item, itemIndex, "framework")
    )
    .sort(sortByIdentifier);

  const regulationReferences = asArray(
    compliance.regulationReferences ??
      compliance.regulations ??
      compliance.regulatoryReferences
  )
    .map((item, itemIndex) =>
      normalizeReference(item, itemIndex, "regulation")
    )
    .sort(sortByIdentifier);

  return {
    id: asTrimmedString(
      source.id ??
        source.optimizationId ??
        source.key ??
        source.code,
      `optimization-${index + 1}`
    ),

    name: asTrimmedString(
      source.name ?? source.title ?? source.label
    ),

    type: asTrimmedString(
      source.type ?? source.optimizationType,
      "optimization"
    ).toLowerCase(),

    status: normalizeStatus(
      source.status ?? source.lifecycleStatus,
      "unknown"
    ),

    version: asTrimmedString(
      source.version ?? source.metadata?.version
    ),

    registryReference: asTrimmedString(
      source.registryReference ??
        source.registryId ??
        compliance.registryReference
    ),

    governanceReference: asTrimmedString(
      source.governanceReference ??
        source.governanceId ??
        compliance.governanceReference
    ),

    governanceStatus: normalizeStatus(
      source.governanceStatus ??
        source.governance?.status ??
        compliance.governanceStatus,
      "unknown"
    ),

    compliance: {
      declared:
        isObject(source.compliance) ||
        isObject(source.metadata?.compliance),

      status: normalizeStatus(
        compliance.status ??
          compliance.complianceStatus ??
          source.complianceStatus,
        "unknown"
      ),

      applicable: normalizeBoolean(
        compliance.applicable,
        true
      ),

      scope: cloneValue(compliance.scope ?? {}),

      authority: asTrimmedString(
        compliance.authority ??
          compliance.owner ??
          compliance.responsibleParty
      ),

      requirements,
      controls,
      evidence,
      attestations,
      exceptions,

      policyReferences,
      standardReferences,
      frameworkReferences,
      regulationReferences,

      effectiveDate: normalizeDate(
        compliance.effectiveDate ??
          compliance.validFrom
      ),

      expirationDate: normalizeDate(
        compliance.expirationDate ??
          compliance.expiresAt ??
          compliance.validUntil
      ),

      reviewDate: normalizeDate(
        compliance.reviewDate ??
          compliance.nextReviewDate
      ),

      metadata: cloneValue(compliance.metadata ?? {}),
    },

    metadata: cloneValue(source.metadata ?? {}),
  };
}

function createFinding({
  type,
  severity,
  code,
  message,
  definitionId = null,
  entityType = null,
  entityId = null,
  path = null,
  details = {},
}) {
  return {
    type,
    severity,
    code,
    message,
    definitionId,
    entityType,
    entityId,
    path,
    details: cloneValue(details),
  };
}

function countBy(values, selector) {
  return values.reduce((accumulator, value) => {
    const key = selector(value);

    accumulator[key] = (accumulator[key] ?? 0) + 1;

    return accumulator;
  }, {});
}

function buildIdentifierIndex(items) {
  return items.reduce((index, item) => {
    if (!isNonEmptyString(item.id)) {
      return index;
    }

    index[item.id] = item;

    return index;
  }, {});
}

function findDuplicateIdentifiers(items) {
  const counts = countBy(
    items.filter((item) => isNonEmptyString(item.id)),
    (item) => item.id
  );

  return Object.keys(counts)
    .filter((identifier) => counts[identifier] > 1)
    .sort(compareStrings);
}

function normalizeRegistryReferences(input) {
  if (!isObject(input)) {
    return [];
  }

  const registry = input.registry;

  if (Array.isArray(registry)) {
    return uniqueStrings(
      registry.map((item) =>
        isObject(item)
          ? item.id ?? item.key ?? item.code
          : item
      )
    );
  }

  if (!isObject(registry)) {
    return uniqueStrings(
      input.registryReferences ?? input.registryIds
    );
  }

  if (isObject(registry.byId)) {
    return uniqueStrings(Object.keys(registry.byId));
  }

  return uniqueStrings(
    asArray(
      registry.entries ??
        registry.definitions ??
        registry.items ??
        registry.references
    ).map((item) =>
      isObject(item)
        ? item.id ?? item.key ?? item.code
        : item
    )
  );
}

function normalizeGovernanceReferences(input) {
  if (!isObject(input)) {
    return [];
  }

  const governance =
    input.governanceEvaluations ??
    input.governance?.evaluations ??
    input.governance ??
    [];

  if (Array.isArray(governance)) {
    return uniqueStrings(
      governance.map((item) =>
        isObject(item)
          ? item.definitionId ??
            item.id ??
            item.governanceReference
          : item
      )
    );
  }

  if (isObject(governance.byDefinitionId)) {
    return uniqueStrings(
      Object.keys(governance.byDefinitionId)
    );
  }

  return uniqueStrings(
    input.governanceReferences ??
      input.governanceIds
  );
}

function severityRank(severity) {
  const ranks = {
    info: 0,
    warning: 1,
    error: 2,
    critical: 3,
  };

  return ranks[severity] ?? 0;
}

function determineEvaluationStatus(findings) {
  const highestSeverity = findings.reduce(
    (highest, finding) =>
      Math.max(highest, severityRank(finding.severity)),
    0
  );

  if (highestSeverity >= severityRank("critical")) {
    return "invalid";
  }

  if (highestSeverity >= severityRank("error")) {
    return "non-compliant";
  }

  if (highestSeverity >= severityRank("warning")) {
    return "conditionally-compliant";
  }

  return "compliant";
}

function isFailingFinding(finding) {
  return (
    finding.severity === "critical" ||
    finding.severity === "error"
  );
}

function compareFindings(left, right) {
  return (
    compareStrings(left.definitionId ?? "", right.definitionId ?? "") ||
    compareStrings(left.entityType ?? "", right.entityType ?? "") ||
    compareStrings(left.entityId ?? "", right.entityId ?? "") ||
    compareStrings(left.code ?? "", right.code ?? "") ||
    compareStrings(left.message ?? "", right.message ?? "")
  );
}

export class AIEnterprisePipelineOptimizationComplianceStage {
  static get metadata() {
    return STAGE_METADATA;
  }

  static get defaultConfiguration() {
    return DEFAULT_CONFIGURATION;
  }

  static get defaultPolicy() {
    return DEFAULT_POLICY;
  }

  constructor(options = {}) {
    const normalizedOptions = isObject(options) ? options : {};

    this.configuration = deepFreeze(
      mergeConfiguration(
        DEFAULT_CONFIGURATION,
        normalizedOptions.configuration ??
          normalizedOptions.config ??
          {}
      )
    );

    this.policy = deepFreeze(
      mergeConfiguration(
        DEFAULT_POLICY,
        normalizedOptions.policy ?? {}
      )
    );

    this.metadata = STAGE_METADATA;

    Object.freeze(this);
  }

  describe() {
    return deepFreeze({
      metadata: cloneValue(this.metadata),
      configuration: cloneValue(this.configuration),
      policy: cloneValue(this.policy),
    });
  }

  evaluate(input = {}) {
    if (!this.configuration.enabled) {
      return deepFreeze({
        stage: cloneValue(this.metadata),

        configuration: cloneValue(this.configuration),

        policy: cloneValue(this.policy),

        definitions: [],

        complianceEvaluations: [],

        indexes: {
          byDefinitionId: {},
          byComplianceStatus: {},
          byEvaluationStatus: {},
          byRequirementId: {},
          byControlId: {},
          byEvidenceId: {},
        },

        findings: [],

        summary: {
          enabled: false,
          processedDefinitions: 0,
          compliantDefinitions: 0,
          conditionallyCompliantDefinitions: 0,
          nonCompliantDefinitions: 0,
          invalidDefinitions: 0,
          totalFindings: 0,
          criticalFindings: 0,
          errorFindings: 0,
          warningFindings: 0,
          informationalFindings: 0,
        },

        evaluation: {
          status: "disabled",
          compliant: true,
          deterministic: true,
          immutable: true,
        },
      });
    }

    const normalizedInput = cloneValue(input);

    const rawDefinitions = extractDefinitions(normalizedInput);

    const definitions = rawDefinitions
      .map(normalizeDefinition)
      .sort(sortByIdentifier);

    const registryReferences =
      normalizeRegistryReferences(normalizedInput);

    const governanceReferences =
      normalizeGovernanceReferences(normalizedInput);

    const evaluationDate = normalizeDate(
      normalizedInput.evaluationDate ??
        normalizedInput.asOf ??
        normalizedInput.context?.evaluationDate
    );

    const findings = [];

    if (
      !Array.isArray(input) &&
      !isObject(input)
    ) {
      findings.push(
        this.#finding(
          "invalidInput",
          "OPT-COMP-001",
          "The Optimization Compliance Stage input must be an object or an array."
        )
      );
    }

    const duplicateDefinitionIdentifiers =
      findDuplicateIdentifiers(definitions);

    duplicateDefinitionIdentifiers.forEach(
      (definitionId) => {
        findings.push(
          this.#finding(
            "duplicateDefinitionIdentifier",
            "OPT-COMP-002",
            `Duplicate optimization definition identifier "${definitionId}".`,
            {
              definitionId,
              entityType: "optimization-definition",
              entityId: definitionId,
              path: "definitions",
            }
          )
        );
      }
    );

    const complianceEvaluations = definitions.map(
      (definition) =>
        this.#evaluateDefinition({
          definition,
          registryReferences,
          governanceReferences,
          evaluationDate,
          findings,
        })
    );

    const sortedFindings = findings.sort(compareFindings);

    const indexes = this.configuration.includeIndexes
      ? this.#buildIndexes(
          definitions,
          complianceEvaluations
        )
      : {
          byDefinitionId: {},
          byComplianceStatus: {},
          byEvaluationStatus: {},
          byRequirementId: {},
          byControlId: {},
          byEvidenceId: {},
        };

    const summary = this.#buildSummary({
      definitions,
      complianceEvaluations,
      findings: sortedFindings,
    });

    const overallStatus =
      determineEvaluationStatus(sortedFindings);

    const result = {
      stage: cloneValue(this.metadata),

      configuration: cloneValue(this.configuration),

      policy: cloneValue(this.policy),

      definitions:
        this.configuration.includeNormalizedDefinitions
          ? definitions
          : [],

      complianceEvaluations,

      indexes,

      findings: sortedFindings,

      summary,

      evaluation: {
        status: overallStatus,

        compliant:
          overallStatus === "compliant" ||
          overallStatus ===
            "conditionally-compliant",

        strictlyCompliant:
          overallStatus === "compliant",

        hasFailures:
          sortedFindings.some(isFailingFinding),

        evaluatedAt: evaluationDate,

        deterministic: true,
        immutable: true,
        sideEffectFree: true,
      },
    };

    return deepFreeze(result);
  }

  execute(input = {}) {
    return this.evaluate(input);
  }

  #evaluateDefinition({
    definition,
    registryReferences,
    governanceReferences,
    evaluationDate,
    findings,
  }) {
    const definitionFindings = [];

    const addFinding = (
      type,
      code,
      message,
      context = {}
    ) => {
      const finding = this.#finding(
        type,
        code,
        message,
        {
          definitionId: definition.id,
          ...context,
        }
      );

      definitionFindings.push(finding);
      findings.push(finding);
    };

    if (!isNonEmptyString(definition.id)) {
      addFinding(
        "missingDefinitionIdentifier",
        "OPT-COMP-100",
        "The optimization definition does not declare an identifier.",
        {
          entityType: "optimization-definition",
          path: "definition.id",
        }
      );
    }

    const compliance = definition.compliance;

    if (
      this.configuration.requireComplianceMetadata &&
      !compliance.declared
    ) {
      addFinding(
        "missingComplianceMetadata",
        "OPT-COMP-101",
        `Optimization definition "${definition.id}" does not declare compliance metadata.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance",
        }
      );
    }

    if (
      this.configuration.requireComplianceStatus &&
      (!isNonEmptyString(compliance.status) ||
        compliance.status === "unknown")
    ) {
      addFinding(
        "missingComplianceStatus",
        "OPT-COMP-102",
        `Optimization definition "${definition.id}" does not declare a determinate compliance status.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.status",
        }
      );
    }

    if (
      isNonEmptyString(compliance.status) &&
      !this.configuration.acceptedComplianceStatuses.includes(
        compliance.status
      )
    ) {
      addFinding(
        "invalidComplianceStatus",
        "OPT-COMP-103",
        `Optimization definition "${definition.id}" declares unsupported compliance status "${compliance.status}".`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.status",
          details: {
            acceptedStatuses:
              this.configuration
                .acceptedComplianceStatuses,
          },
        }
      );
    }

    this.#evaluateRequirements({
      definition,
      addFinding,
    });

    this.#evaluateControls({
      definition,
      addFinding,
    });

    this.#evaluateEvidence({
      definition,
      evaluationDate,
      addFinding,
    });

    this.#evaluateAttestations({
      definition,
      evaluationDate,
      addFinding,
    });

    this.#evaluateReferences({
      definition,
      addFinding,
    });

    this.#evaluateExceptions({
      definition,
      evaluationDate,
      addFinding,
    });

    this.#evaluateValidity({
      definition,
      evaluationDate,
      addFinding,
    });

    this.#evaluateRegistryAlignment({
      definition,
      registryReferences,
      addFinding,
    });

    this.#evaluateGovernanceAlignment({
      definition,
      governanceReferences,
      addFinding,
    });

    this.#evaluateInternalConsistency({
      definition,
      addFinding,
    });

    const evaluationStatus =
      determineEvaluationStatus(definitionFindings);

    return {
      definitionId: definition.id,

      declaredComplianceStatus:
        compliance.status,

      applicable: compliance.applicable,

      evaluationStatus,

      compliant:
        evaluationStatus === "compliant" ||
        evaluationStatus ===
          "conditionally-compliant",

      strictlyCompliant:
        evaluationStatus === "compliant",

      requirementSummary: {
        total: compliance.requirements.length,

        satisfied:
          compliance.requirements.filter(
            (requirement) =>
              requirement.status === "satisfied"
          ).length,

        partiallySatisfied:
          compliance.requirements.filter(
            (requirement) =>
              requirement.status ===
              "partially-satisfied"
          ).length,

        notSatisfied:
          compliance.requirements.filter(
            (requirement) =>
              requirement.status ===
              "not-satisfied"
          ).length,

        notApplicable:
          compliance.requirements.filter(
            (requirement) =>
              requirement.status ===
              "not-applicable"
          ).length,
      },

      controlSummary: {
        total: compliance.controls.length,

        implemented:
          compliance.controls.filter(
            (control) =>
              control.status === "implemented"
          ).length,

        partiallyImplemented:
          compliance.controls.filter(
            (control) =>
              control.status ===
              "partially-implemented"
          ).length,

        notImplemented:
          compliance.controls.filter(
            (control) =>
              control.status ===
              "not-implemented"
          ).length,
      },

      evidenceSummary: {
        total: compliance.evidence.length,

        valid:
          compliance.evidence.filter(
            (evidence) =>
              evidence.status === "valid"
          ).length,

        expired:
          compliance.evidence.filter(
            (evidence) =>
              evidence.status === "expired"
          ).length,

        missing:
          compliance.evidence.filter(
            (evidence) =>
              evidence.status === "missing"
          ).length,
      },

      exceptionSummary: {
        total: compliance.exceptions.length,

        approved:
          compliance.exceptions.filter(
            (exception) =>
              exception.status === "approved"
          ).length,

        pending:
          compliance.exceptions.filter(
            (exception) =>
              exception.status === "pending"
          ).length,

        rejected:
          compliance.exceptions.filter(
            (exception) =>
              exception.status === "rejected"
          ).length,

        expired:
          compliance.exceptions.filter(
            (exception) =>
              exception.status === "expired"
          ).length,
      },

      findingCount:
        definitionFindings.length,

      failureCount:
        definitionFindings.filter(
          isFailingFinding
        ).length,
    };
  }

  #evaluateRequirements({
    definition,
    addFinding,
  }) {
    const requirements =
      definition.compliance.requirements;

    if (
      this.configuration
        .requireApplicableRequirements &&
      definition.compliance.applicable &&
      requirements.length === 0
    ) {
      addFinding(
        "missingRequirements",
        "OPT-COMP-200",
        `Optimization definition "${definition.id}" does not declare applicable compliance requirements.`,
        {
          entityType: "requirement",
          path: "definition.compliance.requirements",
        }
      );
    }

    findDuplicateIdentifiers(requirements).forEach(
      (requirementId) => {
        addFinding(
          "duplicateRequirementIdentifier",
          "OPT-COMP-201",
          `Optimization definition "${definition.id}" contains duplicate requirement identifier "${requirementId}".`,
          {
            entityType: "requirement",
            entityId: requirementId,
            path: "definition.compliance.requirements",
          }
        );
      }
    );

    requirements.forEach((requirement) => {
      if (
        this.configuration
          .requireRequirementIdentifiers &&
        !isNonEmptyString(requirement.id)
      ) {
        addFinding(
          "missingRequirementIdentifier",
          "OPT-COMP-202",
          `Optimization definition "${definition.id}" contains a compliance requirement without an identifier.`,
          {
            entityType: "requirement",
            path: "definition.compliance.requirements",
          }
        );
      }

      if (
        this.configuration
          .requireRequirementSources &&
        requirement.applicable &&
        !isNonEmptyString(requirement.source)
      ) {
        addFinding(
          "missingRequirementSource",
          "OPT-COMP-203",
          `Compliance requirement "${requirement.id}" does not declare its regulatory, policy, standard or organizational source.`,
          {
            entityType: "requirement",
            entityId: requirement.id,
            path: "definition.compliance.requirements.source",
          }
        );
      }

      if (
        !this.configuration
          .acceptedRequirementStatuses.includes(
            requirement.status
          )
      ) {
        addFinding(
          "invalidRequirementStatus",
          "OPT-COMP-204",
          `Compliance requirement "${requirement.id}" declares unsupported status "${requirement.status}".`,
          {
            entityType: "requirement",
            entityId: requirement.id,
            path: "definition.compliance.requirements.status",
          }
        );
      }

      if (
        requirement.applicable &&
        requirement.mandatory &&
        requirement.status === "not-satisfied"
      ) {
        addFinding(
          "unsatisfiedRequirement",
          "OPT-COMP-205",
          `Mandatory compliance requirement "${requirement.id}" is not satisfied.`,
          {
            entityType: "requirement",
            entityId: requirement.id,
            path: "definition.compliance.requirements.status",
          }
        );
      }

      if (
        requirement.applicable &&
        requirement.mandatory &&
        requirement.status ===
          "partially-satisfied"
      ) {
        addFinding(
          "partiallySatisfiedRequirement",
          "OPT-COMP-206",
          `Mandatory compliance requirement "${requirement.id}" is only partially satisfied.`,
          {
            entityType: "requirement",
            entityId: requirement.id,
            path: "definition.compliance.requirements.status",
          }
        );
      }
    });
  }

  #evaluateControls({
    definition,
    addFinding,
  }) {
    const compliance = definition.compliance;
    const controls = compliance.controls;

    const requirementsNeedingControls =
      compliance.requirements.filter(
        (requirement) =>
          requirement.applicable &&
          requirement.mandatory &&
          requirement.status !==
            "not-applicable"
      );

    if (
      this.configuration
        .requireControlReferences &&
      requirementsNeedingControls.length > 0 &&
      controls.length === 0
    ) {
      addFinding(
        "missingControls",
        "OPT-COMP-300",
        `Optimization definition "${definition.id}" declares applicable requirements but no compliance controls.`,
        {
          entityType: "control",
          path: "definition.compliance.controls",
        }
      );
    }

    findDuplicateIdentifiers(controls).forEach(
      (controlId) => {
        addFinding(
          "duplicateControlIdentifier",
          "OPT-COMP-301",
          `Optimization definition "${definition.id}" contains duplicate control identifier "${controlId}".`,
          {
            entityType: "control",
            entityId: controlId,
            path: "definition.compliance.controls",
          }
        );
      }
    );

    controls.forEach((control) => {
      if (!isNonEmptyString(control.id)) {
        addFinding(
          "missingControlIdentifier",
          "OPT-COMP-302",
          `Optimization definition "${definition.id}" contains a compliance control without an identifier.`,
          {
            entityType: "control",
            path: "definition.compliance.controls",
          }
        );
      }

      if (
        !this.configuration
          .acceptedControlStatuses.includes(
            control.status
          )
      ) {
        addFinding(
          "invalidControlStatus",
          "OPT-COMP-303",
          `Compliance control "${control.id}" declares unsupported status "${control.status}".`,
          {
            entityType: "control",
            entityId: control.id,
            path: "definition.compliance.controls.status",
          }
        );
      }

      if (
        control.status === "not-implemented"
      ) {
        addFinding(
          "unimplementedControl",
          "OPT-COMP-304",
          `Compliance control "${control.id}" is not implemented.`,
          {
            entityType: "control",
            entityId: control.id,
            path: "definition.compliance.controls.status",
          }
        );
      }

      if (
        control.status ===
        "partially-implemented"
      ) {
        addFinding(
          "partiallyImplementedControl",
          "OPT-COMP-305",
          `Compliance control "${control.id}" is only partially implemented.`,
          {
            entityType: "control",
            entityId: control.id,
            path: "definition.compliance.controls.status",
          }
        );
      }
    });
  }

  #evaluateEvidence({
    definition,
    evaluationDate,
    addFinding,
  }) {
    const compliance = definition.compliance;
    const evidence = compliance.evidence;

    const evidenceRequired =
      compliance.requirements.some(
        (requirement) =>
          requirement.applicable &&
          requirement.mandatory
      ) ||
      compliance.controls.some(
        (control) =>
          control.status === "implemented" ||
          control.status ===
            "partially-implemented"
      );

    if (
      this.configuration
        .requireEvidenceReferences &&
      evidenceRequired &&
      evidence.length === 0
    ) {
      addFinding(
        "missingEvidence",
        "OPT-COMP-400",
        `Optimization definition "${definition.id}" does not declare compliance evidence.`,
        {
          entityType: "evidence",
          path: "definition.compliance.evidence",
        }
      );
    }

    findDuplicateIdentifiers(evidence).forEach(
      (evidenceId) => {
        addFinding(
          "duplicateEvidenceIdentifier",
          "OPT-COMP-401",
          `Optimization definition "${definition.id}" contains duplicate evidence identifier "${evidenceId}".`,
          {
            entityType: "evidence",
            entityId: evidenceId,
            path: "definition.compliance.evidence",
          }
        );
      }
    );

    evidence.forEach((item) => {
      if (!isNonEmptyString(item.id)) {
        addFinding(
          "missingEvidenceIdentifier",
          "OPT-COMP-402",
          `Optimization definition "${definition.id}" contains compliance evidence without an identifier.`,
          {
            entityType: "evidence",
            path: "definition.compliance.evidence",
          }
        );
      }

      if (
        !this.configuration
          .acceptedEvidenceStatuses.includes(
            item.status
          )
      ) {
        addFinding(
          "invalidEvidenceStatus",
          "OPT-COMP-403",
          `Compliance evidence "${item.id}" declares unsupported status "${item.status}".`,
          {
            entityType: "evidence",
            entityId: item.id,
            path: "definition.compliance.evidence.status",
          }
        );
      }

      const explicitlyExpired =
        item.status === "expired";

      const chronologicallyExpired =
        evaluationDate &&
        item.expirationDate &&
        isDateBefore(
          item.expirationDate,
          evaluationDate
        );

      if (
        explicitlyExpired ||
        chronologicallyExpired
      ) {
        addFinding(
          "expiredEvidence",
          "OPT-COMP-404",
          `Compliance evidence "${item.id}" is expired.`,
          {
            entityType: "evidence",
            entityId: item.id,
            path: "definition.compliance.evidence.expirationDate",
            details: {
              evaluationDate,
              expirationDate:
                item.expirationDate,
            },
          }
        );
      }
    });
  }

  #evaluateAttestations({
    definition,
    evaluationDate,
    addFinding,
  }) {
    const attestations =
      definition.compliance.attestations;

    if (
      this.configuration.requireAttestations &&
      attestations.length === 0
    ) {
      addFinding(
        "missingAttestations",
        "OPT-COMP-500",
        `Optimization definition "${definition.id}" does not declare compliance attestations.`,
        {
          entityType: "attestation",
          path: "definition.compliance.attestations",
        }
      );
    }

    attestations.forEach((attestation) => {
      if (
        !this.configuration
          .acceptedAttestationStatuses.includes(
            attestation.status
          )
      ) {
        addFinding(
          "invalidAttestationStatus",
          "OPT-COMP-501",
          `Compliance attestation "${attestation.id}" declares unsupported status "${attestation.status}".`,
          {
            entityType: "attestation",
            entityId: attestation.id,
            path: "definition.compliance.attestations.status",
          }
        );
      }

      const explicitlyExpired =
        attestation.status === "expired";

      const chronologicallyExpired =
        evaluationDate &&
        attestation.expirationDate &&
        isDateBefore(
          attestation.expirationDate,
          evaluationDate
        );

      if (
        explicitlyExpired ||
        chronologicallyExpired
      ) {
        addFinding(
          "expiredAttestation",
          "OPT-COMP-502",
          `Compliance attestation "${attestation.id}" is expired.`,
          {
            entityType: "attestation",
            entityId: attestation.id,
            path: "definition.compliance.attestations.expirationDate",
            details: {
              evaluationDate,
              expirationDate:
                attestation.expirationDate,
            },
          }
        );
      }
    });
  }

  #evaluateReferences({
    definition,
    addFinding,
  }) {
    const compliance = definition.compliance;

    const allReferences = [
      ...compliance.policyReferences,
      ...compliance.standardReferences,
      ...compliance.frameworkReferences,
      ...compliance.regulationReferences,
    ];

    if (
      this.configuration
        .requirePolicyReferences &&
      compliance.applicable &&
      allReferences.length === 0
    ) {
      addFinding(
        "missingPolicyReferences",
        "OPT-COMP-600",
        `Optimization definition "${definition.id}" does not declare references to policies, standards, frameworks or regulations.`,
        {
          entityType: "compliance-reference",
          path: "definition.compliance",
        }
      );
    }
  }

  #evaluateExceptions({
    definition,
    evaluationDate,
    addFinding,
  }) {
    const exceptions =
      definition.compliance.exceptions;

    exceptions.forEach((exception) => {
      if (!isNonEmptyString(exception.id)) {
        addFinding(
          "missingExceptionIdentifier",
          "OPT-COMP-700",
          `Optimization definition "${definition.id}" contains a compliance exception without an identifier.`,
          {
            entityType: "exception",
            path: "definition.compliance.exceptions",
          }
        );
      }

      if (
        !this.configuration
          .acceptedExceptionStatuses.includes(
            exception.status
          )
      ) {
        addFinding(
          "invalidExceptionStatus",
          "OPT-COMP-701",
          `Compliance exception "${exception.id}" declares unsupported status "${exception.status}".`,
          {
            entityType: "exception",
            entityId: exception.id,
            path: "definition.compliance.exceptions.status",
          }
        );
      }

      if (
        this.configuration
          .failOnUnapprovedExceptions &&
        ![
          "approved",
          "expired",
          "withdrawn",
          "rejected",
        ].includes(exception.status)
      ) {
        addFinding(
          "unapprovedException",
          "OPT-COMP-702",
          `Compliance exception "${exception.id}" is not approved.`,
          {
            entityType: "exception",
            entityId: exception.id,
            path: "definition.compliance.exceptions.status",
          }
        );
      }

      const explicitlyExpired =
        exception.status === "expired";

      const chronologicallyExpired =
        evaluationDate &&
        exception.expirationDate &&
        isDateBefore(
          exception.expirationDate,
          evaluationDate
        );

      if (
        explicitlyExpired ||
        chronologicallyExpired
      ) {
        addFinding(
          "expiredException",
          "OPT-COMP-703",
          `Compliance exception "${exception.id}" is expired.`,
          {
            entityType: "exception",
            entityId: exception.id,
            path: "definition.compliance.exceptions.expirationDate",
            details: {
              evaluationDate,
              expirationDate:
                exception.expirationDate,
            },
          }
        );
      }
    });
  }

  #evaluateValidity({
    definition,
    evaluationDate,
    addFinding,
  }) {
    const compliance = definition.compliance;

    if (
      compliance.effectiveDate &&
      compliance.expirationDate &&
      isDateAfter(
        compliance.effectiveDate,
        compliance.expirationDate
      )
    ) {
      addFinding(
        "invalidValidityPeriod",
        "OPT-COMP-800",
        `Optimization definition "${definition.id}" declares a compliance effective date after its expiration date.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance",
          details: {
            effectiveDate:
              compliance.effectiveDate,
            expirationDate:
              compliance.expirationDate,
          },
        }
      );
    }

    if (
      evaluationDate &&
      compliance.expirationDate &&
      isDateBefore(
        compliance.expirationDate,
        evaluationDate
      )
    ) {
      addFinding(
        "expiredComplianceDeclaration",
        "OPT-COMP-801",
        `The compliance declaration for optimization definition "${definition.id}" is expired.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.expirationDate",
          details: {
            evaluationDate,
            expirationDate:
              compliance.expirationDate,
          },
        }
      );
    }

    if (
      evaluationDate &&
      compliance.effectiveDate &&
      isDateAfter(
        compliance.effectiveDate,
        evaluationDate
      )
    ) {
      addFinding(
        "futureEffectiveDate",
        "OPT-COMP-802",
        `The compliance declaration for optimization definition "${definition.id}" is not yet effective.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.effectiveDate",
          details: {
            evaluationDate,
            effectiveDate:
              compliance.effectiveDate,
          },
        }
      );
    }

    if (
      this.configuration.requireReviewDate &&
      !compliance.reviewDate
    ) {
      addFinding(
        "missingReviewDate",
        "OPT-COMP-803",
        `Optimization definition "${definition.id}" does not declare a compliance review date.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.reviewDate",
        }
      );
    }

    if (
      evaluationDate &&
      compliance.reviewDate &&
      isDateBefore(
        compliance.reviewDate,
        evaluationDate
      )
    ) {
      addFinding(
        "overdueReview",
        "OPT-COMP-804",
        `The compliance review for optimization definition "${definition.id}" is overdue.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.reviewDate",
          details: {
            evaluationDate,
            reviewDate: compliance.reviewDate,
          },
        }
      );
    }

    if (
      this.configuration.requireExpirationDate &&
      !compliance.expirationDate
    ) {
      addFinding(
        "missingExpirationDate",
        "OPT-COMP-805",
        `Optimization definition "${definition.id}" does not declare a compliance expiration date.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.expirationDate",
        }
      );
    }
  }

  #evaluateRegistryAlignment({
    definition,
    registryReferences,
    addFinding,
  }) {
    if (
      !this.configuration
        .requireRegistryAlignment
    ) {
      return;
    }

    if (
      !isNonEmptyString(
        definition.registryReference
      )
    ) {
      addFinding(
        "missingRegistryReference",
        "OPT-COMP-900",
        `Optimization definition "${definition.id}" does not declare a registry reference.`,
        {
          entityType: "registry-reference",
          path: "definition.registryReference",
        }
      );

      return;
    }

    if (
      registryReferences.length > 0 &&
      !registryReferences.includes(
        definition.registryReference
      )
    ) {
      addFinding(
        "unknownRegistryReference",
        "OPT-COMP-901",
        `Optimization definition "${definition.id}" references unknown registry entry "${definition.registryReference}".`,
        {
          entityType: "registry-reference",
          entityId:
            definition.registryReference,
          path: "definition.registryReference",
          details: {
            availableRegistryReferences:
              registryReferences,
          },
        }
      );
    }
  }

  #evaluateGovernanceAlignment({
    definition,
    governanceReferences,
    addFinding,
  }) {
    if (
      !this.configuration
        .requireGovernanceAlignment
    ) {
      return;
    }

    if (
      !isNonEmptyString(
        definition.governanceReference
      )
    ) {
      addFinding(
        "missingGovernanceReference",
        "OPT-COMP-910",
        `Optimization definition "${definition.id}" does not declare a governance reference.`,
        {
          entityType: "governance-reference",
          path: "definition.governanceReference",
        }
      );
    } else if (
      governanceReferences.length > 0 &&
      !governanceReferences.includes(
        definition.governanceReference
      ) &&
      !governanceReferences.includes(
        definition.id
      )
    ) {
      addFinding(
        "governanceMisalignment",
        "OPT-COMP-911",
        `Optimization definition "${definition.id}" is not aligned with the supplied governance evaluations.`,
        {
          entityType: "governance-reference",
          entityId:
            definition.governanceReference,
          path: "definition.governanceReference",
          details: {
            availableGovernanceReferences:
              governanceReferences,
          },
        }
      );
    }

    if (
      [
        "rejected",
        "non-compliant",
        "invalid",
        "unauthorized",
      ].includes(definition.governanceStatus)
    ) {
      addFinding(
        "governanceMisalignment",
        "OPT-COMP-912",
        `Optimization definition "${definition.id}" declares governance status "${definition.governanceStatus}", which is incompatible with compliance approval.`,
        {
          entityType: "governance",
          entityId: definition.id,
          path: "definition.governanceStatus",
        }
      );
    }
  }

  #evaluateInternalConsistency({
    definition,
    addFinding,
  }) {
    const compliance = definition.compliance;

    const hasUnsatisfiedMandatoryRequirement =
      compliance.requirements.some(
        (requirement) =>
          requirement.applicable &&
          requirement.mandatory &&
          requirement.status ===
            "not-satisfied"
      );

    const hasUnimplementedControl =
      compliance.controls.some(
        (control) =>
          control.status === "not-implemented"
      );

    const hasInvalidEvidence =
      compliance.evidence.some(
        (evidence) =>
          [
            "expired",
            "missing",
            "rejected",
          ].includes(evidence.status)
      );

    const hasUnapprovedException =
      compliance.exceptions.some(
        (exception) =>
          ![
            "approved",
            "not-applicable",
          ].includes(exception.status)
      );

    if (
      compliance.status === "compliant" &&
      (
        hasUnsatisfiedMandatoryRequirement ||
        hasUnimplementedControl ||
        hasInvalidEvidence ||
        hasUnapprovedException
      )
    ) {
      addFinding(
        "internallyInconsistentStatus",
        "OPT-COMP-950",
        `Optimization definition "${definition.id}" declares status "compliant" while its requirements, controls, evidence or exceptions contain incompatible states.`,
        {
          entityType: "compliance",
          entityId: definition.id,
          path: "definition.compliance.status",
          details: {
            hasUnsatisfiedMandatoryRequirement,
            hasUnimplementedControl,
            hasInvalidEvidence,
            hasUnapprovedException,
          },
        }
      );
    }
  }

  #finding(
    type,
    code,
    message,
    context = {}
  ) {
    const configuredSeverity =
      this.policy.severityByFindingType?.[
        type
      ] ?? "warning";

    let severity = configuredSeverity;

    if (
      type === "missingComplianceMetadata" &&
      !this.configuration.failOnMissingMetadata
    ) {
      severity = "warning";
    }

    if (
      type === "missingRequirements" &&
      !this.configuration
        .failOnMissingRequirements
    ) {
      severity = "warning";
    }

    if (
      type === "missingRequirementIdentifier" &&
      !this.configuration
        .failOnMissingRequirementIdentifiers
    ) {
      severity = "warning";
    }

    if (
      type === "missingRequirementSource" &&
      !this.configuration
        .failOnMissingRequirementSources
    ) {
      severity = "warning";
    }

    if (
      type === "missingControls" &&
      !this.configuration.failOnMissingControls
    ) {
      severity = "warning";
    }

    if (
      type === "missingEvidence" &&
      !this.configuration.failOnMissingEvidence
    ) {
      severity = "warning";
    }

    if (
      [
        "invalidComplianceStatus",
        "invalidRequirementStatus",
        "invalidControlStatus",
        "invalidEvidenceStatus",
        "invalidAttestationStatus",
        "invalidExceptionStatus",
      ].includes(type) &&
      !this.configuration.failOnInvalidStatus
    ) {
      severity = "warning";
    }

    if (
      type === "expiredEvidence" &&
      !this.configuration.failOnExpiredEvidence
    ) {
      severity = "warning";
    }

    if (
      type === "expiredAttestation" &&
      this.configuration
        .failOnExpiredAttestations
    ) {
      severity = "error";
    }

    if (
      type === "unapprovedException" &&
      !this.configuration
        .failOnUnapprovedExceptions
    ) {
      severity = "warning";
    }

    if (
      [
        "missingRegistryReference",
        "unknownRegistryReference",
      ].includes(type) &&
      !this.configuration
        .failOnRegistryMisalignment
    ) {
      severity = "warning";
    }

    if (
      [
        "missingGovernanceReference",
        "governanceMisalignment",
      ].includes(type) &&
      !this.configuration
        .failOnGovernanceMisalignment
    ) {
      severity = "warning";
    }

    return createFinding({
      type,
      severity,
      code,
      message,
      definitionId:
        context.definitionId ?? null,
      entityType: context.entityType ?? null,
      entityId: context.entityId ?? null,
      path: context.path ?? null,
      details: context.details ?? {},
    });
  }

  #buildIndexes(
    definitions,
    complianceEvaluations
  ) {
    const byDefinitionId =
      buildIdentifierIndex(definitions);

    const byComplianceStatus = {};

    definitions.forEach((definition) => {
      const status =
        definition.compliance.status;

      if (!byComplianceStatus[status]) {
        byComplianceStatus[status] = [];
      }

      byComplianceStatus[status].push(
        definition.id
      );
    });

    Object.keys(byComplianceStatus).forEach(
      (status) => {
        byComplianceStatus[status].sort(
          compareStrings
        );
      }
    );

    const byEvaluationStatus = {};

    complianceEvaluations.forEach(
      (evaluation) => {
        const status =
          evaluation.evaluationStatus;

        if (!byEvaluationStatus[status]) {
          byEvaluationStatus[status] = [];
        }

        byEvaluationStatus[status].push(
          evaluation.definitionId
        );
      }
    );

    Object.keys(byEvaluationStatus).forEach(
      (status) => {
        byEvaluationStatus[status].sort(
          compareStrings
        );
      }
    );

    const requirements = definitions.flatMap(
      (definition) =>
        definition.compliance.requirements.map(
          (requirement) => ({
            ...requirement,
            definitionId: definition.id,
          })
        )
    );

    const controls = definitions.flatMap(
      (definition) =>
        definition.compliance.controls.map(
          (control) => ({
            ...control,
            definitionId: definition.id,
          })
        )
    );

    const evidence = definitions.flatMap(
      (definition) =>
        definition.compliance.evidence.map(
          (item) => ({
            ...item,
            definitionId: definition.id,
          })
        )
    );

    return {
      byDefinitionId,

      byComplianceStatus,

      byEvaluationStatus,

      byRequirementId:
        buildIdentifierIndex(requirements),

      byControlId:
        buildIdentifierIndex(controls),

      byEvidenceId:
        buildIdentifierIndex(evidence),
    };
  }

  #buildSummary({
    definitions,
    complianceEvaluations,
    findings,
  }) {
    const findingCounts = countBy(
      findings,
      (finding) => finding.severity
    );

    const evaluationCounts = countBy(
      complianceEvaluations,
      (evaluation) =>
        evaluation.evaluationStatus
    );

    return {
      enabled: true,

      processedDefinitions:
        definitions.length,

      compliantDefinitions:
        evaluationCounts.compliant ?? 0,

      conditionallyCompliantDefinitions:
        evaluationCounts[
          "conditionally-compliant"
        ] ?? 0,

      nonCompliantDefinitions:
        evaluationCounts[
          "non-compliant"
        ] ?? 0,

      invalidDefinitions:
        evaluationCounts.invalid ?? 0,

      declaredComplianceStatuses:
        countBy(
          definitions,
          (definition) =>
            definition.compliance.status
        ),

      totalRequirements:
        definitions.reduce(
          (total, definition) =>
            total +
            definition.compliance
              .requirements.length,
          0
        ),

      totalControls:
        definitions.reduce(
          (total, definition) =>
            total +
            definition.compliance.controls
              .length,
          0
        ),

      totalEvidence:
        definitions.reduce(
          (total, definition) =>
            total +
            definition.compliance.evidence
              .length,
          0
        ),

      totalAttestations:
        definitions.reduce(
          (total, definition) =>
            total +
            definition.compliance
              .attestations.length,
          0
        ),

      totalExceptions:
        definitions.reduce(
          (total, definition) =>
            total +
            definition.compliance
              .exceptions.length,
          0
        ),

      totalFindings: findings.length,

      criticalFindings:
        findingCounts.critical ?? 0,

      errorFindings:
        findingCounts.error ?? 0,

      warningFindings:
        findingCounts.warning ?? 0,

      informationalFindings:
        findingCounts.info ?? 0,
    };
  }
}