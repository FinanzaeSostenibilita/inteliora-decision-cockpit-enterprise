/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline — Lifecycle Domain
 * Lifecycle Compliance Stage
 *
 * This module performs a deterministic, declarative and side-effect-free
 * compliance assessment of lifecycle metadata.
 *
 * Architectural guarantees:
 * - immutable
 * - deterministic
 * - side-effect free
 * - metadata-driven
 * - configuration-driven
 * - policy-aware
 * - registry-aware
 * - governance-aware
 * - compliance-aware
 *
 * The stage does not:
 * - execute workflows;
 * - perform remediation;
 * - send notifications;
 * - trigger runtime escalations;
 * - access external systems;
 * - access the Enterprise Kernel;
 * - mutate the provided input;
 * - import or invoke other pipeline domains.
 */

const STAGE_NAME = 'AIEnterprisePipelineLifecycleComplianceStage';
const STAGE_DOMAIN = 'lifecycle';
const STAGE_TYPE = 'compliance';
const STAGE_VERSION = '1.0.0';

const COMPLIANCE_STATUS = Object.freeze({
  COMPLIANT: 'compliant',
  PARTIALLY_COMPLIANT: 'partially-compliant',
  NON_COMPLIANT: 'non-compliant',
  NOT_ASSESSABLE: 'not-assessable',
});

const FINDING_SEVERITY = Object.freeze({
  INFORMATIONAL: 'informational',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

const REQUIREMENT_STATUS = Object.freeze({
  SATISFIED: 'satisfied',
  PARTIALLY_SATISFIED: 'partially-satisfied',
  NOT_SATISFIED: 'not-satisfied',
  NOT_APPLICABLE: 'not-applicable',
  NOT_ASSESSABLE: 'not-assessable',
});

const ALIGNMENT_STATUS = Object.freeze({
  ALIGNED: 'aligned',
  PARTIALLY_ALIGNED: 'partially-aligned',
  NOT_ALIGNED: 'not-aligned',
  NOT_ASSESSABLE: 'not-assessable',
});

const DEFAULT_CONFIGURATION = Object.freeze({
  strictMode: true,
  requireComplianceMetadata: true,
  requireRegulatoryScope: true,
  requireApplicableFrameworks: true,
  requireApplicablePolicies: true,
  requireApplicableStandards: false,
  requireObligations: true,
  requireRequirements: true,
  requireControls: true,
  requireEvidence: true,
  requireAttestations: false,
  requireResponsibilities: true,
  requireOwnership: true,
  requireRoles: true,
  requireApprovals: true,
  requireExceptionManagement: true,
  requireDeadlines: true,
  requireValidity: true,
  requireVersioning: true,
  requireTraceability: true,
  requireProvenance: true,
  requireMonitoringDeclaration: true,
  requireRegistryAlignment: true,
  requireGovernanceAlignment: true,
  requireComplianceAlignment: true,
  allowDeclaredExceptions: true,
  allowDeclaredWaivers: true,
  allowOpenNonConformities: false,
  allowExpiredEvidence: false,
  allowExpiredAttestations: false,
  allowExpiredApprovals: false,
  allowUnownedRequirements: false,
  allowUnassignedControls: false,
  allowMissingEvidenceReferences: false,
  minimumCompletenessScore: 1,
  minimumAccuracyScore: 1,
  minimumConsistencyScore: 1,
  minimumTraceabilityScore: 1,
  criticalFindingThreshold: 1,
  highFindingThreshold: 1,
});

const REQUIRED_METADATA_FIELDS = Object.freeze([
  'id',
  'name',
  'version',
  'status',
]);

const REQUIRED_ALIGNMENT_TARGETS = Object.freeze([
  'registry',
  'governance',
  'compliance',
]);

const COLLECTION_DEFINITIONS = Object.freeze([
  Object.freeze({
    key: 'frameworks',
    label: 'Applicable frameworks',
    configurationFlag: 'requireApplicableFrameworks',
  }),
  Object.freeze({
    key: 'policies',
    label: 'Applicable policies',
    configurationFlag: 'requireApplicablePolicies',
  }),
  Object.freeze({
    key: 'standards',
    label: 'Applicable standards',
    configurationFlag: 'requireApplicableStandards',
  }),
  Object.freeze({
    key: 'obligations',
    label: 'Compliance obligations',
    configurationFlag: 'requireObligations',
  }),
  Object.freeze({
    key: 'requirements',
    label: 'Compliance requirements',
    configurationFlag: 'requireRequirements',
  }),
  Object.freeze({
    key: 'controls',
    label: 'Compliance controls',
    configurationFlag: 'requireControls',
  }),
  Object.freeze({
    key: 'evidence',
    label: 'Compliance evidence',
    configurationFlag: 'requireEvidence',
  }),
  Object.freeze({
    key: 'attestations',
    label: 'Compliance attestations',
    configurationFlag: 'requireAttestations',
  }),
  Object.freeze({
    key: 'responsibilities',
    label: 'Compliance responsibilities',
    configurationFlag: 'requireResponsibilities',
  }),
  Object.freeze({
    key: 'roles',
    label: 'Compliance roles',
    configurationFlag: 'requireRoles',
  }),
  Object.freeze({
    key: 'approvals',
    label: 'Compliance approvals',
    configurationFlag: 'requireApprovals',
  }),
  Object.freeze({
    key: 'exceptions',
    label: 'Compliance exceptions',
    configurationFlag: 'requireExceptionManagement',
  }),
  Object.freeze({
    key: 'waivers',
    label: 'Compliance waivers',
    configurationFlag: 'requireExceptionManagement',
  }),
  Object.freeze({
    key: 'nonConformities',
    label: 'Compliance non-conformities',
    configurationFlag: null,
  }),
  Object.freeze({
    key: 'risks',
    label: 'Compliance risks',
    configurationFlag: null,
  }),
  Object.freeze({
    key: 'actions',
    label: 'Declared compliance actions',
    configurationFlag: null,
  }),
  Object.freeze({
    key: 'escalations',
    label: 'Declared compliance escalations',
    configurationFlag: null,
  }),
  Object.freeze({
    key: 'disputes',
    label: 'Compliance disputes',
    configurationFlag: null,
  }),
]);

const IDENTIFIER_FIELDS = Object.freeze([
  'id',
  'key',
  'code',
  'name',
  'reference',
]);

const OWNER_FIELDS = Object.freeze([
  'owner',
  'ownerId',
  'responsible',
  'responsibleId',
  'accountable',
  'accountableId',
]);

const VERSION_FIELDS = Object.freeze([
  'version',
  'revision',
]);

const STATUS_FIELDS = Object.freeze([
  'status',
  'state',
]);

const EVIDENCE_REFERENCE_FIELDS = Object.freeze([
  'evidence',
  'evidenceId',
  'evidenceIds',
  'evidenceReference',
  'evidenceReferences',
]);

const DEADLINE_FIELDS = Object.freeze([
  'deadline',
  'dueDate',
  'expiresAt',
  'expirationDate',
  'validUntil',
]);

const PROVENANCE_FIELDS = Object.freeze([
  'provenance',
  'source',
  'sourceId',
  'origin',
  'originId',
]);

const TRACEABILITY_FIELDS = Object.freeze([
  'traceability',
  'traceId',
  'correlationId',
  'sourceReference',
  'registryReference',
]);

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isBoolean(value) {
  return typeof value === 'boolean';
}

function hasOwn(object, property) {
  return Object.prototype.hasOwnProperty.call(object, property);
}

function hasMeaningfulValue(value) {
  if (value === null || value === undefined) {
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

function hasAnyMeaningfulField(object, fields) {
  if (!isPlainObject(object)) {
    return false;
  }

  return fields.some(
    (field) => hasOwn(object, field) && hasMeaningfulValue(object[field]),
  );
}

function toTrimmedString(value) {
  return isNonEmptyString(value) ? value.trim() : null;
}

function normalizeString(value) {
  const normalized = toTrimmedString(value);

  return normalized === null ? null : normalized.toLowerCase();
}

function normalizeBoolean(value, fallback = false) {
  return isBoolean(value) ? value : fallback;
}

function normalizeScore(value, fallback = 0) {
  if (!isFiniteNumber(value)) {
    return fallback;
  }

  if (value < 0) {
    return 0;
  }

  if (value > 1) {
    return 1;
  }

  return value;
}

function normalizeThreshold(value, fallback) {
  if (!Number.isInteger(value) || value < 0) {
    return fallback;
  }

  return value;
}

function normalizeCollection(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeObject(value) {
  return isPlainObject(value) ? value : {};
}

function comparePrimitiveValues(left, right) {
  const leftValue = left === null || left === undefined ? '' : String(left);
  const rightValue = right === null || right === undefined ? '' : String(right);

  return leftValue.localeCompare(rightValue, 'en', {
    sensitivity: 'base',
    numeric: true,
  });
}

function getStableIdentifier(value, fallbackIndex = 0) {
  if (!isPlainObject(value)) {
    return `item-${String(fallbackIndex + 1).padStart(4, '0')}`;
  }

  for (const field of IDENTIFIER_FIELDS) {
    if (hasMeaningfulValue(value[field])) {
      return String(value[field]).trim();
    }
  }

  return `item-${String(fallbackIndex + 1).padStart(4, '0')}`;
}

function sortCollectionDeterministically(collection) {
  return collection
    .map((item, index) => ({
      item,
      originalIndex: index,
      stableIdentifier: getStableIdentifier(item, index),
    }))
    .sort((left, right) => {
      const identifierComparison = comparePrimitiveValues(
        left.stableIdentifier,
        right.stableIdentifier,
      );

      if (identifierComparison !== 0) {
        return identifierComparison;
      }

      return left.originalIndex - right.originalIndex;
    })
    .map((entry) => entry.item);
}

function deepCloneDeterministically(value, seen = new WeakMap()) {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (typeof value === 'symbol' || typeof value === 'function') {
    return undefined;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) {
      return '[Circular]';
    }

    const clonedArray = [];
    seen.set(value, clonedArray);

    for (const item of value) {
      const clonedItem = deepCloneDeterministically(item, seen);

      if (clonedItem !== undefined) {
        clonedArray.push(clonedItem);
      }
    }

    return clonedArray;
  }

  if (isPlainObject(value)) {
    if (seen.has(value)) {
      return '[Circular]';
    }

    const clonedObject = {};
    seen.set(value, clonedObject);

    const keys = Object.keys(value).sort(comparePrimitiveValues);

    for (const key of keys) {
      const clonedValue = deepCloneDeterministically(value[key], seen);

      if (clonedValue !== undefined) {
        clonedObject[key] = clonedValue;
      }
    }

    return clonedObject;
  }

  return String(value);
}

function deepFreeze(value, seen = new WeakSet()) {
  if (
    value === null ||
    value === undefined ||
    (typeof value !== 'object' && typeof value !== 'function')
  ) {
    return value;
  }

  if (seen.has(value)) {
    return value;
  }

  seen.add(value);

  for (const key of Reflect.ownKeys(value)) {
    const nestedValue = value[key];

    if (
      nestedValue !== null &&
      nestedValue !== undefined &&
      (typeof nestedValue === 'object' ||
        typeof nestedValue === 'function')
    ) {
      deepFreeze(nestedValue, seen);
    }
  }

  return Object.freeze(value);
}

function cloneAndFreeze(value) {
  return deepFreeze(deepCloneDeterministically(value));
}

function mergeConfiguration(configuration) {
  const providedConfiguration = normalizeObject(configuration);

  return deepFreeze({
    strictMode: normalizeBoolean(
      providedConfiguration.strictMode,
      DEFAULT_CONFIGURATION.strictMode,
    ),
    requireComplianceMetadata: normalizeBoolean(
      providedConfiguration.requireComplianceMetadata,
      DEFAULT_CONFIGURATION.requireComplianceMetadata,
    ),
    requireRegulatoryScope: normalizeBoolean(
      providedConfiguration.requireRegulatoryScope,
      DEFAULT_CONFIGURATION.requireRegulatoryScope,
    ),
    requireApplicableFrameworks: normalizeBoolean(
      providedConfiguration.requireApplicableFrameworks,
      DEFAULT_CONFIGURATION.requireApplicableFrameworks,
    ),
    requireApplicablePolicies: normalizeBoolean(
      providedConfiguration.requireApplicablePolicies,
      DEFAULT_CONFIGURATION.requireApplicablePolicies,
    ),
    requireApplicableStandards: normalizeBoolean(
      providedConfiguration.requireApplicableStandards,
      DEFAULT_CONFIGURATION.requireApplicableStandards,
    ),
    requireObligations: normalizeBoolean(
      providedConfiguration.requireObligations,
      DEFAULT_CONFIGURATION.requireObligations,
    ),
    requireRequirements: normalizeBoolean(
      providedConfiguration.requireRequirements,
      DEFAULT_CONFIGURATION.requireRequirements,
    ),
    requireControls: normalizeBoolean(
      providedConfiguration.requireControls,
      DEFAULT_CONFIGURATION.requireControls,
    ),
    requireEvidence: normalizeBoolean(
      providedConfiguration.requireEvidence,
      DEFAULT_CONFIGURATION.requireEvidence,
    ),
    requireAttestations: normalizeBoolean(
      providedConfiguration.requireAttestations,
      DEFAULT_CONFIGURATION.requireAttestations,
    ),
    requireResponsibilities: normalizeBoolean(
      providedConfiguration.requireResponsibilities,
      DEFAULT_CONFIGURATION.requireResponsibilities,
    ),
    requireOwnership: normalizeBoolean(
      providedConfiguration.requireOwnership,
      DEFAULT_CONFIGURATION.requireOwnership,
    ),
    requireRoles: normalizeBoolean(
      providedConfiguration.requireRoles,
      DEFAULT_CONFIGURATION.requireRoles,
    ),
    requireApprovals: normalizeBoolean(
      providedConfiguration.requireApprovals,
      DEFAULT_CONFIGURATION.requireApprovals,
    ),
    requireExceptionManagement: normalizeBoolean(
      providedConfiguration.requireExceptionManagement,
      DEFAULT_CONFIGURATION.requireExceptionManagement,
    ),
    requireDeadlines: normalizeBoolean(
      providedConfiguration.requireDeadlines,
      DEFAULT_CONFIGURATION.requireDeadlines,
    ),
    requireValidity: normalizeBoolean(
      providedConfiguration.requireValidity,
      DEFAULT_CONFIGURATION.requireValidity,
    ),
    requireVersioning: normalizeBoolean(
      providedConfiguration.requireVersioning,
      DEFAULT_CONFIGURATION.requireVersioning,
    ),
    requireTraceability: normalizeBoolean(
      providedConfiguration.requireTraceability,
      DEFAULT_CONFIGURATION.requireTraceability,
    ),
    requireProvenance: normalizeBoolean(
      providedConfiguration.requireProvenance,
      DEFAULT_CONFIGURATION.requireProvenance,
    ),
    requireMonitoringDeclaration: normalizeBoolean(
      providedConfiguration.requireMonitoringDeclaration,
      DEFAULT_CONFIGURATION.requireMonitoringDeclaration,
    ),
    requireRegistryAlignment: normalizeBoolean(
      providedConfiguration.requireRegistryAlignment,
      DEFAULT_CONFIGURATION.requireRegistryAlignment,
    ),
    requireGovernanceAlignment: normalizeBoolean(
      providedConfiguration.requireGovernanceAlignment,
      DEFAULT_CONFIGURATION.requireGovernanceAlignment,
    ),
    requireComplianceAlignment: normalizeBoolean(
      providedConfiguration.requireComplianceAlignment,
      DEFAULT_CONFIGURATION.requireComplianceAlignment,
    ),
    allowDeclaredExceptions: normalizeBoolean(
      providedConfiguration.allowDeclaredExceptions,
      DEFAULT_CONFIGURATION.allowDeclaredExceptions,
    ),
    allowDeclaredWaivers: normalizeBoolean(
      providedConfiguration.allowDeclaredWaivers,
      DEFAULT_CONFIGURATION.allowDeclaredWaivers,
    ),
    allowOpenNonConformities: normalizeBoolean(
      providedConfiguration.allowOpenNonConformities,
      DEFAULT_CONFIGURATION.allowOpenNonConformities,
    ),
    allowExpiredEvidence: normalizeBoolean(
      providedConfiguration.allowExpiredEvidence,
      DEFAULT_CONFIGURATION.allowExpiredEvidence,
    ),
    allowExpiredAttestations: normalizeBoolean(
      providedConfiguration.allowExpiredAttestations,
      DEFAULT_CONFIGURATION.allowExpiredAttestations,
    ),
    allowExpiredApprovals: normalizeBoolean(
      providedConfiguration.allowExpiredApprovals,
      DEFAULT_CONFIGURATION.allowExpiredApprovals,
    ),
    allowUnownedRequirements: normalizeBoolean(
      providedConfiguration.allowUnownedRequirements,
      DEFAULT_CONFIGURATION.allowUnownedRequirements,
    ),
    allowUnassignedControls: normalizeBoolean(
      providedConfiguration.allowUnassignedControls,
      DEFAULT_CONFIGURATION.allowUnassignedControls,
    ),
    allowMissingEvidenceReferences: normalizeBoolean(
      providedConfiguration.allowMissingEvidenceReferences,
      DEFAULT_CONFIGURATION.allowMissingEvidenceReferences,
    ),
    minimumCompletenessScore: normalizeScore(
      providedConfiguration.minimumCompletenessScore,
      DEFAULT_CONFIGURATION.minimumCompletenessScore,
    ),
    minimumAccuracyScore: normalizeScore(
      providedConfiguration.minimumAccuracyScore,
      DEFAULT_CONFIGURATION.minimumAccuracyScore,
    ),
    minimumConsistencyScore: normalizeScore(
      providedConfiguration.minimumConsistencyScore,
      DEFAULT_CONFIGURATION.minimumConsistencyScore,
    ),
    minimumTraceabilityScore: normalizeScore(
      providedConfiguration.minimumTraceabilityScore,
      DEFAULT_CONFIGURATION.minimumTraceabilityScore,
    ),
    criticalFindingThreshold: normalizeThreshold(
      providedConfiguration.criticalFindingThreshold,
      DEFAULT_CONFIGURATION.criticalFindingThreshold,
    ),
    highFindingThreshold: normalizeThreshold(
      providedConfiguration.highFindingThreshold,
      DEFAULT_CONFIGURATION.highFindingThreshold,
    ),
  });
}

function createFinding({
  code,
  severity,
  category,
  message,
  path = null,
  subjectId = null,
  expected = null,
  actual = null,
}) {
  return {
    code,
    severity,
    category,
    message,
    path,
    subjectId,
    expected,
    actual,
  };
}

function getDeclaredStatus(item) {
  if (!isPlainObject(item)) {
    return null;
  }

  for (const field of STATUS_FIELDS) {
    const status = normalizeString(item[field]);

    if (status !== null) {
      return status;
    }
  }

  return null;
}

function isStatusOneOf(status, acceptedStatuses) {
  return status !== null && acceptedStatuses.includes(status);
}

function isDeclaredActive(item) {
  const status = getDeclaredStatus(item);

  if (status === null) {
    return true;
  }

  return !isStatusOneOf(status, [
    'inactive',
    'disabled',
    'retired',
    'archived',
    'cancelled',
    'canceled',
    'superseded',
    'not-applicable',
    'not_applicable',
  ]);
}

function isDeclaredExpired(item) {
  if (!isPlainObject(item)) {
    return false;
  }

  if (item.expired === true || item.isExpired === true) {
    return true;
  }

  const status = getDeclaredStatus(item);

  return isStatusOneOf(status, [
    'expired',
    'lapsed',
    'invalid',
    'outdated',
  ]);
}

function isDeclaredApproved(item) {
  if (!isPlainObject(item)) {
    return false;
  }

  if (item.approved === true || item.isApproved === true) {
    return true;
  }

  const status = getDeclaredStatus(item);

  return isStatusOneOf(status, [
    'approved',
    'accepted',
    'authorized',
    'authorised',
    'validated',
    'confirmed',
  ]);
}

function isDeclaredOpen(item) {
  if (!isPlainObject(item)) {
    return false;
  }

  if (item.open === true || item.isOpen === true) {
    return true;
  }

  const status = getDeclaredStatus(item);

  return isStatusOneOf(status, [
    'open',
    'active',
    'pending',
    'unresolved',
    'identified',
    'under-review',
    'under_review',
    'in-progress',
    'in_progress',
    'escalated',
    'contested',
  ]);
}

function isDeclaredResolved(item) {
  if (!isPlainObject(item)) {
    return false;
  }

  if (item.resolved === true || item.isResolved === true) {
    return true;
  }

  const status = getDeclaredStatus(item);

  return isStatusOneOf(status, [
    'resolved',
    'closed',
    'completed',
    'remediated',
    'accepted',
    'waived',
    'dismissed',
  ]);
}

function getRequirementStatus(requirement) {
  if (!isPlainObject(requirement)) {
    return REQUIREMENT_STATUS.NOT_ASSESSABLE;
  }

  if (
    requirement.applicable === false ||
    requirement.isApplicable === false
  ) {
    return REQUIREMENT_STATUS.NOT_APPLICABLE;
  }

  if (
    requirement.satisfied === true ||
    requirement.compliant === true ||
    requirement.fulfilled === true
  ) {
    return REQUIREMENT_STATUS.SATISFIED;
  }

  if (
    requirement.partiallySatisfied === true ||
    requirement.partiallyCompliant === true
  ) {
    return REQUIREMENT_STATUS.PARTIALLY_SATISFIED;
  }

  if (
    requirement.satisfied === false ||
    requirement.compliant === false ||
    requirement.fulfilled === false
  ) {
    return REQUIREMENT_STATUS.NOT_SATISFIED;
  }

  const status = getDeclaredStatus(requirement);

  if (
    isStatusOneOf(status, [
      'satisfied',
      'compliant',
      'fulfilled',
      'implemented',
      'effective',
      'passed',
      'complete',
      'completed',
    ])
  ) {
    return REQUIREMENT_STATUS.SATISFIED;
  }

  if (
    isStatusOneOf(status, [
      'partially-satisfied',
      'partially_satisfied',
      'partially-compliant',
      'partially_compliant',
      'partially-implemented',
      'partially_implemented',
      'in-progress',
      'in_progress',
    ])
  ) {
    return REQUIREMENT_STATUS.PARTIALLY_SATISFIED;
  }

  if (
    isStatusOneOf(status, [
      'not-satisfied',
      'not_satisfied',
      'non-compliant',
      'non_compliant',
      'failed',
      'missing',
      'not-implemented',
      'not_implemented',
      'ineffective',
      'overdue',
    ])
  ) {
    return REQUIREMENT_STATUS.NOT_SATISFIED;
  }

  if (
    isStatusOneOf(status, [
      'not-applicable',
      'not_applicable',
      'excluded',
    ])
  ) {
    return REQUIREMENT_STATUS.NOT_APPLICABLE;
  }

  return REQUIREMENT_STATUS.NOT_ASSESSABLE;
}

function getAlignmentStatus(alignment) {
  if (!isPlainObject(alignment)) {
    return ALIGNMENT_STATUS.NOT_ASSESSABLE;
  }

  if (
    alignment.aligned === true ||
    alignment.isAligned === true
  ) {
    return ALIGNMENT_STATUS.ALIGNED;
  }

  if (
    alignment.partiallyAligned === true ||
    alignment.isPartiallyAligned === true
  ) {
    return ALIGNMENT_STATUS.PARTIALLY_ALIGNED;
  }

  if (
    alignment.aligned === false ||
    alignment.isAligned === false
  ) {
    return ALIGNMENT_STATUS.NOT_ALIGNED;
  }

  const status = getDeclaredStatus(alignment);

  if (
    isStatusOneOf(status, [
      'aligned',
      'compliant',
      'consistent',
      'validated',
      'verified',
      'approved',
    ])
  ) {
    return ALIGNMENT_STATUS.ALIGNED;
  }

  if (
    isStatusOneOf(status, [
      'partially-aligned',
      'partially_aligned',
      'partially-compliant',
      'partially_compliant',
      'under-review',
      'under_review',
    ])
  ) {
    return ALIGNMENT_STATUS.PARTIALLY_ALIGNED;
  }

  if (
    isStatusOneOf(status, [
      'not-aligned',
      'not_aligned',
      'misaligned',
      'non-compliant',
      'non_compliant',
      'inconsistent',
      'failed',
    ])
  ) {
    return ALIGNMENT_STATUS.NOT_ALIGNED;
  }

  return ALIGNMENT_STATUS.NOT_ASSESSABLE;
}

function calculateRatio(numerator, denominator) {
  if (!Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }

  const ratio = numerator / denominator;

  return Number(ratio.toFixed(6));
}

function calculateAverage(values) {
  const validValues = values.filter(isFiniteNumber);

  if (validValues.length === 0) {
    return 0;
  }

  const total = validValues.reduce((sum, value) => sum + value, 0);

  return Number((total / validValues.length).toFixed(6));
}

function evaluateMetadata(metadata, configuration) {
  const findings = [];

  if (!configuration.requireComplianceMetadata) {
    return {
      assessable: true,
      complete: true,
      score: 1,
      missingFields: [],
      findings,
    };
  }

  if (!isPlainObject(metadata) || Object.keys(metadata).length === 0) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_METADATA_MISSING',
        severity: FINDING_SEVERITY.HIGH,
        category: 'metadata',
        message: 'Compliance metadata is required but was not declared.',
        path: 'compliance.metadata',
        expected: 'non-empty object',
        actual: metadata === null ? 'null' : typeof metadata,
      }),
    );

    return {
      assessable: false,
      complete: false,
      score: 0,
      missingFields: [...REQUIRED_METADATA_FIELDS],
      findings,
    };
  }

  const missingFields = REQUIRED_METADATA_FIELDS.filter(
    (field) => !hasMeaningfulValue(metadata[field]),
  );

  for (const field of missingFields) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_METADATA_FIELD_MISSING',
        severity: FINDING_SEVERITY.MEDIUM,
        category: 'metadata',
        message: `Required compliance metadata field "${field}" is missing.`,
        path: `compliance.metadata.${field}`,
        expected: 'meaningful value',
        actual: hasOwn(metadata, field) ? metadata[field] : 'undefined',
      }),
    );
  }

  const satisfiedFields =
    REQUIRED_METADATA_FIELDS.length - missingFields.length;

  return {
    assessable: true,
    complete: missingFields.length === 0,
    score: calculateRatio(
      satisfiedFields,
      REQUIRED_METADATA_FIELDS.length,
    ),
    missingFields,
    findings,
  };
}

function evaluateRegulatoryScope(scope, configuration) {
  const findings = [];

  if (!configuration.requireRegulatoryScope) {
    return {
      declared: hasMeaningfulValue(scope),
      valid: true,
      findings,
    };
  }

  if (!isPlainObject(scope) || Object.keys(scope).length === 0) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_REGULATORY_SCOPE_MISSING',
        severity: FINDING_SEVERITY.HIGH,
        category: 'regulatory-scope',
        message: 'The regulatory scope is required but was not declared.',
        path: 'compliance.regulatoryScope',
        expected: 'non-empty object',
        actual: scope === null ? 'null' : typeof scope,
      }),
    );

    return {
      declared: false,
      valid: false,
      findings,
    };
  }

  const hasJurisdiction = hasAnyMeaningfulField(scope, [
    'jurisdiction',
    'jurisdictions',
    'territory',
    'territories',
  ]);

  const hasApplicability = hasAnyMeaningfulField(scope, [
    'applicability',
    'applicableTo',
    'scope',
    'boundaries',
  ]);

  if (!hasJurisdiction) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_JURISDICTION_MISSING',
        severity: FINDING_SEVERITY.MEDIUM,
        category: 'regulatory-scope',
        message: 'No jurisdiction was declared in the regulatory scope.',
        path: 'compliance.regulatoryScope',
        expected: 'jurisdiction declaration',
        actual: 'missing',
      }),
    );
  }

  if (!hasApplicability) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_APPLICABILITY_MISSING',
        severity: FINDING_SEVERITY.MEDIUM,
        category: 'regulatory-scope',
        message: 'No applicability boundary was declared.',
        path: 'compliance.regulatoryScope',
        expected: 'applicability declaration',
        actual: 'missing',
      }),
    );
  }

  return {
    declared: true,
    valid: hasJurisdiction && hasApplicability,
    findings,
  };
}

function evaluateRequiredCollections(compliance, configuration) {
  const findings = [];
  const collections = {};

  for (const definition of COLLECTION_DEFINITIONS) {
    const collection = normalizeCollection(compliance[definition.key]);
    const sortedCollection = sortCollectionDeterministically(collection);
    const required =
      definition.configurationFlag === null
        ? false
        : configuration[definition.configurationFlag] === true;

    collections[definition.key] = {
      required,
      declared: collection.length > 0,
      count: collection.length,
      items: sortedCollection,
    };

    if (required && collection.length === 0) {
      findings.push(
        createFinding({
          code: `LIFECYCLE_COMPLIANCE_${definition.key
            .replace(/([a-z])([A-Z])/g, '$1_$2')
            .toUpperCase()}_MISSING`,
          severity: FINDING_SEVERITY.HIGH,
          category: definition.key,
          message: `${definition.label} are required but were not declared.`,
          path: `compliance.${definition.key}`,
          expected: 'non-empty array',
          actual: 'empty or missing',
        }),
      );
    }
  }

  return {
    collections,
    findings,
  };
}

function evaluateRequirementOwnership(requirements, configuration) {
  const findings = [];
  const results = [];

  for (let index = 0; index < requirements.length; index += 1) {
    const requirement = requirements[index];
    const subjectId = getStableIdentifier(requirement, index);
    const hasOwner = hasAnyMeaningfulField(requirement, OWNER_FIELDS);
    const requirementStatus = getRequirementStatus(requirement);

    results.push({
      id: subjectId,
      hasOwner,
      status: requirementStatus,
    });

    if (
      configuration.requireOwnership &&
      !configuration.allowUnownedRequirements &&
      requirementStatus !== REQUIREMENT_STATUS.NOT_APPLICABLE &&
      !hasOwner
    ) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_REQUIREMENT_OWNER_MISSING',
          severity: FINDING_SEVERITY.HIGH,
          category: 'ownership',
          message: `Compliance requirement "${subjectId}" has no declared owner.`,
          path: `compliance.requirements[${index}]`,
          subjectId,
          expected: 'declared owner or accountable party',
          actual: 'missing',
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateControlAssignments(controls, configuration) {
  const findings = [];
  const results = [];

  for (let index = 0; index < controls.length; index += 1) {
    const control = controls[index];
    const subjectId = getStableIdentifier(control, index);
    const assigned = hasAnyMeaningfulField(control, OWNER_FIELDS);
    const active = isDeclaredActive(control);

    results.push({
      id: subjectId,
      assigned,
      active,
    });

    if (
      active &&
      !configuration.allowUnassignedControls &&
      !assigned
    ) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_CONTROL_ASSIGNMENT_MISSING',
          severity: FINDING_SEVERITY.HIGH,
          category: 'controls',
          message: `Compliance control "${subjectId}" has no declared assignment.`,
          path: `compliance.controls[${index}]`,
          subjectId,
          expected: 'declared owner, responsible party or accountable party',
          actual: 'missing',
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateEvidenceReferences(
  requirements,
  controls,
  configuration,
) {
  const findings = [];
  const results = [];

  const subjects = [
    ...requirements.map((item, index) => ({
      item,
      index,
      collection: 'requirements',
    })),
    ...controls.map((item, index) => ({
      item,
      index,
      collection: 'controls',
    })),
  ];

  for (const subject of subjects) {
    const subjectId = getStableIdentifier(subject.item, subject.index);
    const active = isDeclaredActive(subject.item);
    const hasEvidenceReference = hasAnyMeaningfulField(
      subject.item,
      EVIDENCE_REFERENCE_FIELDS,
    );

    results.push({
      id: subjectId,
      collection: subject.collection,
      active,
      hasEvidenceReference,
    });

    if (
      configuration.requireEvidence &&
      !configuration.allowMissingEvidenceReferences &&
      active &&
      !hasEvidenceReference
    ) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_EVIDENCE_REFERENCE_MISSING',
          severity: FINDING_SEVERITY.HIGH,
          category: 'evidence',
          message: `Active compliance ${subject.collection.slice(
            0,
            -1,
          )} "${subjectId}" has no declared evidence reference.`,
          path: `compliance.${subject.collection}[${subject.index}]`,
          subjectId,
          expected: 'evidence reference',
          actual: 'missing',
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateValidityCollection({
  collection,
  collectionName,
  allowExpired,
  requireValidity,
}) {
  const findings = [];
  const results = [];

  for (let index = 0; index < collection.length; index += 1) {
    const item = collection[index];
    const subjectId = getStableIdentifier(item, index);
    const expired = isDeclaredExpired(item);
    const hasValidity = hasAnyMeaningfulField(item, DEADLINE_FIELDS);

    results.push({
      id: subjectId,
      expired,
      hasValidity,
    });

    if (requireValidity && !hasValidity) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_VALIDITY_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: collectionName,
          message: `Compliance ${collectionName.slice(
            0,
            -1,
          )} "${subjectId}" has no declared validity boundary.`,
          path: `compliance.${collectionName}[${index}]`,
          subjectId,
          expected: 'validity or expiration declaration',
          actual: 'missing',
        }),
      );
    }

    if (expired && !allowExpired) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_ITEM_EXPIRED',
          severity: FINDING_SEVERITY.HIGH,
          category: collectionName,
          message: `Compliance ${collectionName.slice(
            0,
            -1,
          )} "${subjectId}" is declared as expired.`,
          path: `compliance.${collectionName}[${index}]`,
          subjectId,
          expected: 'valid item',
          actual: 'expired',
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateApprovals(approvals, configuration) {
  const findings = [];
  const results = [];

  for (let index = 0; index < approvals.length; index += 1) {
    const approval = approvals[index];
    const subjectId = getStableIdentifier(approval, index);
    const approved = isDeclaredApproved(approval);
    const expired = isDeclaredExpired(approval);
    const hasApprover = hasAnyMeaningfulField(approval, [
      'approver',
      'approverId',
      'approvedBy',
      ...OWNER_FIELDS,
    ]);

    results.push({
      id: subjectId,
      approved,
      expired,
      hasApprover,
    });

    if (!hasApprover) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_APPROVER_MISSING',
          severity: FINDING_SEVERITY.HIGH,
          category: 'approvals',
          message: `Approval "${subjectId}" has no declared approver.`,
          path: `compliance.approvals[${index}]`,
          subjectId,
          expected: 'declared approver',
          actual: 'missing',
        }),
      );
    }

    if (!approved) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_APPROVAL_NOT_CONFIRMED',
          severity: FINDING_SEVERITY.HIGH,
          category: 'approvals',
          message: `Approval "${subjectId}" is not declared as approved.`,
          path: `compliance.approvals[${index}]`,
          subjectId,
          expected: 'approved status',
          actual: getDeclaredStatus(approval) || 'not declared',
        }),
      );
    }

    if (expired && !configuration.allowExpiredApprovals) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_APPROVAL_EXPIRED',
          severity: FINDING_SEVERITY.HIGH,
          category: 'approvals',
          message: `Approval "${subjectId}" is declared as expired.`,
          path: `compliance.approvals[${index}]`,
          subjectId,
          expected: 'valid approval',
          actual: 'expired',
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateExceptions(
  exceptions,
  waivers,
  configuration,
) {
  const findings = [];
  const results = [];

  const declaredItems = [
    ...exceptions.map((item, index) => ({
      item,
      index,
      type: 'exception',
      collection: 'exceptions',
      allowed: configuration.allowDeclaredExceptions,
    })),
    ...waivers.map((item, index) => ({
      item,
      index,
      type: 'waiver',
      collection: 'waivers',
      allowed: configuration.allowDeclaredWaivers,
    })),
  ];

  for (const declaredItem of declaredItems) {
    const subjectId = getStableIdentifier(
      declaredItem.item,
      declaredItem.index,
    );

    const hasReason = hasAnyMeaningfulField(declaredItem.item, [
      'reason',
      'rationale',
      'justification',
    ]);

    const hasApproval = hasAnyMeaningfulField(declaredItem.item, [
      'approval',
      'approvalId',
      'approvedBy',
      'approver',
    ]);

    const hasValidity = hasAnyMeaningfulField(
      declaredItem.item,
      DEADLINE_FIELDS,
    );

    const hasOwner = hasAnyMeaningfulField(
      declaredItem.item,
      OWNER_FIELDS,
    );

    const expired = isDeclaredExpired(declaredItem.item);
    const open = isDeclaredOpen(declaredItem.item);
    const resolved = isDeclaredResolved(declaredItem.item);

    results.push({
      id: subjectId,
      type: declaredItem.type,
      allowed: declaredItem.allowed,
      hasReason,
      hasApproval,
      hasValidity,
      hasOwner,
      expired,
      open,
      resolved,
    });

    if (!declaredItem.allowed) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_EXCEPTION_NOT_ALLOWED',
          severity: FINDING_SEVERITY.HIGH,
          category: declaredItem.collection,
          message: `Declared ${declaredItem.type} "${subjectId}" is not permitted by stage configuration.`,
          path: `compliance.${declaredItem.collection}[${declaredItem.index}]`,
          subjectId,
          expected: 'no declared exception or waiver',
          actual: declaredItem.type,
        }),
      );
    }

    if (!hasReason) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_EXCEPTION_REASON_MISSING',
          severity: FINDING_SEVERITY.HIGH,
          category: declaredItem.collection,
          message: `Declared ${declaredItem.type} "${subjectId}" has no rationale.`,
          path: `compliance.${declaredItem.collection}[${declaredItem.index}]`,
          subjectId,
          expected: 'reason or justification',
          actual: 'missing',
        }),
      );
    }

    if (!hasApproval) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_EXCEPTION_APPROVAL_MISSING',
          severity: FINDING_SEVERITY.HIGH,
          category: declaredItem.collection,
          message: `Declared ${declaredItem.type} "${subjectId}" has no approval reference.`,
          path: `compliance.${declaredItem.collection}[${declaredItem.index}]`,
          subjectId,
          expected: 'approval reference',
          actual: 'missing',
        }),
      );
    }

    if (configuration.requireOwnership && !hasOwner) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_EXCEPTION_OWNER_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: declaredItem.collection,
          message: `Declared ${declaredItem.type} "${subjectId}" has no owner.`,
          path: `compliance.${declaredItem.collection}[${declaredItem.index}]`,
          subjectId,
          expected: 'declared owner',
          actual: 'missing',
        }),
      );
    }

    if (configuration.requireValidity && !hasValidity) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_EXCEPTION_VALIDITY_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: declaredItem.collection,
          message: `Declared ${declaredItem.type} "${subjectId}" has no validity boundary.`,
          path: `compliance.${declaredItem.collection}[${declaredItem.index}]`,
          subjectId,
          expected: 'validity or expiration declaration',
          actual: 'missing',
        }),
      );
    }

    if (expired && open && !resolved) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_EXCEPTION_EXPIRED_OPEN',
          severity: FINDING_SEVERITY.HIGH,
          category: declaredItem.collection,
          message: `Declared ${declaredItem.type} "${subjectId}" is expired and remains open.`,
          path: `compliance.${declaredItem.collection}[${declaredItem.index}]`,
          subjectId,
          expected: 'valid or resolved exception',
          actual: 'expired and open',
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateNonConformities(
  nonConformities,
  configuration,
) {
  const findings = [];
  const results = [];

  for (let index = 0; index < nonConformities.length; index += 1) {
    const nonConformity = nonConformities[index];
    const subjectId = getStableIdentifier(nonConformity, index);
    const open = isDeclaredOpen(nonConformity);
    const resolved = isDeclaredResolved(nonConformity);
    const severity =
      normalizeString(nonConformity.severity) ||
      FINDING_SEVERITY.HIGH;

    results.push({
      id: subjectId,
      open,
      resolved,
      severity,
    });

    if (
      open &&
      !resolved &&
      !configuration.allowOpenNonConformities
    ) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_OPEN_NON_CONFORMITY',
          severity:
            severity === FINDING_SEVERITY.CRITICAL
              ? FINDING_SEVERITY.CRITICAL
              : FINDING_SEVERITY.HIGH,
          category: 'non-conformities',
          message: `Non-conformity "${subjectId}" remains open.`,
          path: `compliance.nonConformities[${index}]`,
          subjectId,
          expected: 'resolved or explicitly permitted non-conformity',
          actual: getDeclaredStatus(nonConformity) || 'open',
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateDeadlines(compliance, configuration) {
  const findings = [];
  const results = [];

  if (!configuration.requireDeadlines) {
    return {
      declared: true,
      results,
      findings,
    };
  }

  const deadlineSubjects = [
    ...normalizeCollection(compliance.obligations).map(
      (item, index) => ({
        item,
        index,
        collection: 'obligations',
      }),
    ),
    ...normalizeCollection(compliance.requirements).map(
      (item, index) => ({
        item,
        index,
        collection: 'requirements',
      }),
    ),
    ...normalizeCollection(compliance.actions).map(
      (item, index) => ({
        item,
        index,
        collection: 'actions',
      }),
    ),
  ];

  for (const subject of deadlineSubjects) {
    const subjectId = getStableIdentifier(subject.item, subject.index);
    const active = isDeclaredActive(subject.item);
    const hasDeadline = hasAnyMeaningfulField(
      subject.item,
      DEADLINE_FIELDS,
    );

    results.push({
      id: subjectId,
      collection: subject.collection,
      active,
      hasDeadline,
    });

    if (active && !hasDeadline) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_DEADLINE_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'deadlines',
          message: `Active compliance ${subject.collection.slice(
            0,
            -1,
          )} "${subjectId}" has no declared deadline or validity boundary.`,
          path: `compliance.${subject.collection}[${subject.index}]`,
          subjectId,
          expected: 'deadline or validity declaration',
          actual: 'missing',
        }),
      );
    }
  }

  return {
    declared:
      deadlineSubjects.length === 0 ||
      results.every((result) => !result.active || result.hasDeadline),
    results,
    findings,
  };
}

function evaluateVersioning(compliance, configuration) {
  const findings = [];
  const subjects = [
    {
      value: compliance.metadata,
      path: 'compliance.metadata',
      id: 'compliance-metadata',
    },
    ...normalizeCollection(compliance.frameworks).map(
      (value, index) => ({
        value,
        path: `compliance.frameworks[${index}]`,
        id: getStableIdentifier(value, index),
      }),
    ),
    ...normalizeCollection(compliance.policies).map(
      (value, index) => ({
        value,
        path: `compliance.policies[${index}]`,
        id: getStableIdentifier(value, index),
      }),
    ),
    ...normalizeCollection(compliance.standards).map(
      (value, index) => ({
        value,
        path: `compliance.standards[${index}]`,
        id: getStableIdentifier(value, index),
      }),
    ),
  ];

  const results = subjects.map((subject) => {
    const versioned = hasAnyMeaningfulField(
      normalizeObject(subject.value),
      VERSION_FIELDS,
    );

    if (configuration.requireVersioning && !versioned) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_VERSION_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'versioning',
          message: `Compliance subject "${subject.id}" has no declared version.`,
          path: subject.path,
          subjectId: subject.id,
          expected: 'version or revision declaration',
          actual: 'missing',
        }),
      );
    }

    return {
      id: subject.id,
      path: subject.path,
      versioned,
    };
  });

  return {
    results,
    findings,
  };
}

function evaluateTraceabilityAndProvenance(
  compliance,
  configuration,
) {
  const findings = [];
  const subjects = [
    ...normalizeCollection(compliance.obligations).map(
      (item, index) => ({
        item,
        index,
        collection: 'obligations',
      }),
    ),
    ...normalizeCollection(compliance.requirements).map(
      (item, index) => ({
        item,
        index,
        collection: 'requirements',
      }),
    ),
    ...normalizeCollection(compliance.controls).map(
      (item, index) => ({
        item,
        index,
        collection: 'controls',
      }),
    ),
    ...normalizeCollection(compliance.evidence).map(
      (item, index) => ({
        item,
        index,
        collection: 'evidence',
      }),
    ),
  ];

  const results = [];

  for (const subject of subjects) {
    const subjectId = getStableIdentifier(subject.item, subject.index);
    const traceable = hasAnyMeaningfulField(
      subject.item,
      TRACEABILITY_FIELDS,
    );

    const provenanceDeclared = hasAnyMeaningfulField(
      subject.item,
      PROVENANCE_FIELDS,
    );

    results.push({
      id: subjectId,
      collection: subject.collection,
      traceable,
      provenanceDeclared,
    });

    if (configuration.requireTraceability && !traceable) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_TRACEABILITY_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'traceability',
          message: `Compliance ${subject.collection.slice(
            0,
            -1,
          )} "${subjectId}" has no traceability declaration.`,
          path: `compliance.${subject.collection}[${subject.index}]`,
          subjectId,
          expected: 'traceability reference',
          actual: 'missing',
        }),
      );
    }

    if (configuration.requireProvenance && !provenanceDeclared) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_PROVENANCE_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'provenance',
          message: `Compliance ${subject.collection.slice(
            0,
            -1,
          )} "${subjectId}" has no provenance declaration.`,
          path: `compliance.${subject.collection}[${subject.index}]`,
          subjectId,
          expected: 'provenance or source declaration',
          actual: 'missing',
        }),
      );
    }
  }

  const traceabilityScore =
    subjects.length === 0
      ? 0
      : calculateRatio(
          results.filter((result) => result.traceable).length,
          results.length,
        );

  const provenanceScore =
    subjects.length === 0
      ? 0
      : calculateRatio(
          results.filter((result) => result.provenanceDeclared).length,
          results.length,
        );

  return {
    results,
    traceabilityScore,
    provenanceScore,
    findings,
  };
}

function evaluateQuality(compliance, configuration) {
  const quality = normalizeObject(compliance.quality);

  const completenessScore = normalizeScore(
    quality.completenessScore,
    hasMeaningfulValue(quality.completeness)
      ? normalizeScore(quality.completeness, 0)
      : 0,
  );

  const accuracyScore = normalizeScore(
    quality.accuracyScore,
    hasMeaningfulValue(quality.accuracy)
      ? normalizeScore(quality.accuracy, 0)
      : 0,
  );

  const consistencyScore = normalizeScore(
    quality.consistencyScore,
    hasMeaningfulValue(quality.consistency)
      ? normalizeScore(quality.consistency, 0)
      : 0,
  );

  const traceabilityScore = normalizeScore(
    quality.traceabilityScore,
    hasMeaningfulValue(quality.traceability)
      ? normalizeScore(quality.traceability, 0)
      : 0,
  );

  const findings = [];

  const qualityDimensions = [
    {
      key: 'completeness',
      score: completenessScore,
      minimum: configuration.minimumCompletenessScore,
    },
    {
      key: 'accuracy',
      score: accuracyScore,
      minimum: configuration.minimumAccuracyScore,
    },
    {
      key: 'consistency',
      score: consistencyScore,
      minimum: configuration.minimumConsistencyScore,
    },
    {
      key: 'traceability',
      score: traceabilityScore,
      minimum: configuration.minimumTraceabilityScore,
    },
  ];

  for (const dimension of qualityDimensions) {
    if (dimension.score < dimension.minimum) {
      findings.push(
        createFinding({
          code: `LIFECYCLE_COMPLIANCE_${dimension.key.toUpperCase()}_BELOW_THRESHOLD`,
          severity: FINDING_SEVERITY.HIGH,
          category: 'quality',
          message: `Declared compliance ${dimension.key} score is below the configured minimum.`,
          path: `compliance.quality.${dimension.key}Score`,
          expected: dimension.minimum,
          actual: dimension.score,
        }),
      );
    }
  }

  return {
    completenessScore,
    accuracyScore,
    consistencyScore,
    traceabilityScore,
    aggregateScore: calculateAverage([
      completenessScore,
      accuracyScore,
      consistencyScore,
      traceabilityScore,
    ]),
    findings,
  };
}

function evaluateMonitoring(compliance, configuration) {
  const monitoring = normalizeObject(compliance.monitoring);
  const findings = [];

  if (!configuration.requireMonitoringDeclaration) {
    return {
      declared: hasMeaningfulValue(monitoring),
      complete: true,
      findings,
    };
  }

  if (Object.keys(monitoring).length === 0) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_MONITORING_MISSING',
        severity: FINDING_SEVERITY.MEDIUM,
        category: 'monitoring',
        message: 'Declarative compliance monitoring metadata is missing.',
        path: 'compliance.monitoring',
        expected: 'monitoring declaration',
        actual: 'missing',
      }),
    );

    return {
      declared: false,
      complete: false,
      findings,
    };
  }

  const hasCadence = hasAnyMeaningfulField(monitoring, [
    'cadence',
    'frequency',
    'interval',
    'schedule',
  ]);

  const hasOwnership = hasAnyMeaningfulField(
    monitoring,
    OWNER_FIELDS,
  );

  const hasScope = hasAnyMeaningfulField(monitoring, [
    'scope',
    'targets',
    'subjects',
    'coverage',
  ]);

  if (!hasCadence) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_MONITORING_CADENCE_MISSING',
        severity: FINDING_SEVERITY.MEDIUM,
        category: 'monitoring',
        message: 'Compliance monitoring cadence is not declared.',
        path: 'compliance.monitoring',
        expected: 'cadence or frequency declaration',
        actual: 'missing',
      }),
    );
  }

  if (configuration.requireOwnership && !hasOwnership) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_MONITORING_OWNER_MISSING',
        severity: FINDING_SEVERITY.MEDIUM,
        category: 'monitoring',
        message: 'Compliance monitoring ownership is not declared.',
        path: 'compliance.monitoring',
        expected: 'monitoring owner',
        actual: 'missing',
      }),
    );
  }

  if (!hasScope) {
    findings.push(
      createFinding({
        code: 'LIFECYCLE_COMPLIANCE_MONITORING_SCOPE_MISSING',
        severity: FINDING_SEVERITY.MEDIUM,
        category: 'monitoring',
        message: 'Compliance monitoring scope is not declared.',
        path: 'compliance.monitoring',
        expected: 'monitoring scope',
        actual: 'missing',
      }),
    );
  }

  return {
    declared: true,
    complete:
      hasCadence &&
      hasScope &&
      (!configuration.requireOwnership || hasOwnership),
    findings,
  };
}

function evaluateAlignment(compliance, configuration) {
  const alignments = normalizeObject(compliance.alignments);
  const findings = [];
  const results = {};

  const requiredMap = {
    registry: configuration.requireRegistryAlignment,
    governance: configuration.requireGovernanceAlignment,
    compliance: configuration.requireComplianceAlignment,
  };

  for (const target of REQUIRED_ALIGNMENT_TARGETS) {
    const alignment = normalizeObject(alignments[target]);
    const required = requiredMap[target];
    const status = getAlignmentStatus(alignment);
    const declared = Object.keys(alignment).length > 0;

    results[target] = {
      required,
      declared,
      status,
      reference:
        toTrimmedString(alignment.reference) ||
        toTrimmedString(alignment.id) ||
        toTrimmedString(alignment.registryReference) ||
        null,
    };

    if (required && !declared) {
      findings.push(
        createFinding({
          code: `LIFECYCLE_COMPLIANCE_${target.toUpperCase()}_ALIGNMENT_MISSING`,
          severity: FINDING_SEVERITY.HIGH,
          category: 'alignment',
          message: `Alignment with ${target} is required but was not declared.`,
          path: `compliance.alignments.${target}`,
          expected: 'alignment declaration',
          actual: 'missing',
        }),
      );

      continue;
    }

    if (
      required &&
      status === ALIGNMENT_STATUS.NOT_ASSESSABLE
    ) {
      findings.push(
        createFinding({
          code: `LIFECYCLE_COMPLIANCE_${target.toUpperCase()}_ALIGNMENT_NOT_ASSESSABLE`,
          severity: FINDING_SEVERITY.HIGH,
          category: 'alignment',
          message: `Alignment with ${target} cannot be assessed from the declared metadata.`,
          path: `compliance.alignments.${target}`,
          expected: 'assessable alignment status',
          actual: 'not assessable',
        }),
      );
    }

    if (status === ALIGNMENT_STATUS.PARTIALLY_ALIGNED) {
      findings.push(
        createFinding({
          code: `LIFECYCLE_COMPLIANCE_${target.toUpperCase()}_PARTIAL_ALIGNMENT`,
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'alignment',
          message: `Alignment with ${target} is only partially declared.`,
          path: `compliance.alignments.${target}`,
          expected: ALIGNMENT_STATUS.ALIGNED,
          actual: ALIGNMENT_STATUS.PARTIALLY_ALIGNED,
        }),
      );
    }

    if (status === ALIGNMENT_STATUS.NOT_ALIGNED) {
      findings.push(
        createFinding({
          code: `LIFECYCLE_COMPLIANCE_${target.toUpperCase()}_NOT_ALIGNED`,
          severity: FINDING_SEVERITY.HIGH,
          category: 'alignment',
          message: `Alignment with ${target} is declared as not aligned.`,
          path: `compliance.alignments.${target}`,
          expected: ALIGNMENT_STATUS.ALIGNED,
          actual: ALIGNMENT_STATUS.NOT_ALIGNED,
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateRequirementStatuses(requirements) {
  const results = [];
  const findings = [];

  for (let index = 0; index < requirements.length; index += 1) {
    const requirement = requirements[index];
    const subjectId = getStableIdentifier(requirement, index);
    const status = getRequirementStatus(requirement);

    results.push({
      id: subjectId,
      status,
    });

    if (status === REQUIREMENT_STATUS.PARTIALLY_SATISFIED) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_REQUIREMENT_PARTIALLY_SATISFIED',
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'requirements',
          message: `Compliance requirement "${subjectId}" is only partially satisfied.`,
          path: `compliance.requirements[${index}]`,
          subjectId,
          expected: REQUIREMENT_STATUS.SATISFIED,
          actual: REQUIREMENT_STATUS.PARTIALLY_SATISFIED,
        }),
      );
    }

    if (status === REQUIREMENT_STATUS.NOT_SATISFIED) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_REQUIREMENT_NOT_SATISFIED',
          severity: FINDING_SEVERITY.HIGH,
          category: 'requirements',
          message: `Compliance requirement "${subjectId}" is not satisfied.`,
          path: `compliance.requirements[${index}]`,
          subjectId,
          expected: REQUIREMENT_STATUS.SATISFIED,
          actual: REQUIREMENT_STATUS.NOT_SATISFIED,
        }),
      );
    }

    if (
      status === REQUIREMENT_STATUS.NOT_ASSESSABLE &&
      isDeclaredActive(requirement)
    ) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_REQUIREMENT_NOT_ASSESSABLE',
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'requirements',
          message: `Compliance requirement "${subjectId}" has no assessable conformity status.`,
          path: `compliance.requirements[${index}]`,
          subjectId,
          expected: 'declared requirement status',
          actual: REQUIREMENT_STATUS.NOT_ASSESSABLE,
        }),
      );
    }
  }

  return {
    results,
    findings,
  };
}

function evaluateResponsibilitiesAndRoles(
  responsibilities,
  roles,
  configuration,
) {
  const findings = [];

  const responsibilityResults = responsibilities.map(
    (responsibility, index) => {
      const id = getStableIdentifier(responsibility, index);
      const hasOwner = hasAnyMeaningfulField(
        responsibility,
        OWNER_FIELDS,
      );

      const hasScope = hasAnyMeaningfulField(responsibility, [
        'scope',
        'duties',
        'responsibilities',
        'accountabilities',
      ]);

      if (configuration.requireOwnership && !hasOwner) {
        findings.push(
          createFinding({
            code: 'LIFECYCLE_COMPLIANCE_RESPONSIBILITY_OWNER_MISSING',
            severity: FINDING_SEVERITY.HIGH,
            category: 'responsibilities',
            message: `Compliance responsibility "${id}" has no declared owner.`,
            path: `compliance.responsibilities[${index}]`,
            subjectId: id,
            expected: 'declared owner',
            actual: 'missing',
          }),
        );
      }

      if (!hasScope) {
        findings.push(
          createFinding({
            code: 'LIFECYCLE_COMPLIANCE_RESPONSIBILITY_SCOPE_MISSING',
            severity: FINDING_SEVERITY.MEDIUM,
            category: 'responsibilities',
            message: `Compliance responsibility "${id}" has no declared scope.`,
            path: `compliance.responsibilities[${index}]`,
            subjectId: id,
            expected: 'responsibility scope',
            actual: 'missing',
          }),
        );
      }

      return {
        id,
        hasOwner,
        hasScope,
      };
    },
  );

  const roleResults = roles.map((role, index) => {
    const id = getStableIdentifier(role, index);
    const hasResponsibilities = hasAnyMeaningfulField(role, [
      'responsibilities',
      'duties',
      'permissions',
      'accountabilities',
    ]);

    if (!hasResponsibilities) {
      findings.push(
        createFinding({
          code: 'LIFECYCLE_COMPLIANCE_ROLE_RESPONSIBILITIES_MISSING',
          severity: FINDING_SEVERITY.MEDIUM,
          category: 'roles',
          message: `Compliance role "${id}" has no declared responsibilities.`,
          path: `compliance.roles[${index}]`,
          subjectId: id,
          expected: 'declared responsibilities',
          actual: 'missing',
        }),
      );
    }

    return {
      id,
      hasResponsibilities,
    };
  });

  return {
    responsibilityResults,
    roleResults,
    findings,
  };
}

function countFindingsBySeverity(findings) {
  const counts = {
    informational: 0,
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };

  for (const finding of findings) {
    if (hasOwn(counts, finding.severity)) {
      counts[finding.severity] += 1;
    }
  }

  return counts;
}

function sortFindingsDeterministically(findings) {
  const severityOrder = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
    informational: 4,
  };

  return [...findings].sort((left, right) => {
    const severityComparison =
      severityOrder[left.severity] - severityOrder[right.severity];

    if (severityComparison !== 0) {
      return severityComparison;
    }

    const codeComparison = comparePrimitiveValues(
      left.code,
      right.code,
    );

    if (codeComparison !== 0) {
      return codeComparison;
    }

    const pathComparison = comparePrimitiveValues(
      left.path,
      right.path,
    );

    if (pathComparison !== 0) {
      return pathComparison;
    }

    return comparePrimitiveValues(
      left.subjectId,
      right.subjectId,
    );
  });
}

function determineComplianceStatus({
  assessable,
  findingsBySeverity,
  requirementResults,
  configuration,
}) {
  if (!assessable) {
    return COMPLIANCE_STATUS.NOT_ASSESSABLE;
  }

  const criticalThresholdReached =
    findingsBySeverity.critical >=
    configuration.criticalFindingThreshold;

  const highThresholdReached =
    findingsBySeverity.high >= configuration.highFindingThreshold;

  const unsatisfiedRequirements = requirementResults.filter(
    (result) =>
      result.status === REQUIREMENT_STATUS.NOT_SATISFIED,
  ).length;

  const partiallySatisfiedRequirements = requirementResults.filter(
    (result) =>
      result.status ===
      REQUIREMENT_STATUS.PARTIALLY_SATISFIED,
  ).length;

  if (
    criticalThresholdReached ||
    highThresholdReached ||
    unsatisfiedRequirements > 0
  ) {
    return COMPLIANCE_STATUS.NON_COMPLIANT;
  }

  if (
    findingsBySeverity.medium > 0 ||
    findingsBySeverity.low > 0 ||
    partiallySatisfiedRequirements > 0
  ) {
    return COMPLIANCE_STATUS.PARTIALLY_COMPLIANT;
  }

  return COMPLIANCE_STATUS.COMPLIANT;
}

function deriveComplianceMetrics({
  collections,
  requirementStatuses,
  findings,
  quality,
  traceabilityAndProvenance,
}) {
  const requirements = requirementStatuses.results;
  const applicableRequirements = requirements.filter(
    (result) =>
      result.status !== REQUIREMENT_STATUS.NOT_APPLICABLE,
  );

  const satisfiedRequirements = requirements.filter(
    (result) =>
      result.status === REQUIREMENT_STATUS.SATISFIED,
  );

  const partiallySatisfiedRequirements = requirements.filter(
    (result) =>
      result.status ===
      REQUIREMENT_STATUS.PARTIALLY_SATISFIED,
  );

  const unsatisfiedRequirements = requirements.filter(
    (result) =>
      result.status === REQUIREMENT_STATUS.NOT_SATISFIED,
  );

  const nonAssessableRequirements = requirements.filter(
    (result) =>
      result.status === REQUIREMENT_STATUS.NOT_ASSESSABLE,
  );

  const totalDeclaredItems = Object.values(collections).reduce(
    (total, collection) => total + collection.count,
    0,
  );

  return {
    totalDeclaredItems,
    totalRequirements: requirements.length,
    applicableRequirements: applicableRequirements.length,
    satisfiedRequirements: satisfiedRequirements.length,
    partiallySatisfiedRequirements:
      partiallySatisfiedRequirements.length,
    unsatisfiedRequirements: unsatisfiedRequirements.length,
    nonAssessableRequirements: nonAssessableRequirements.length,
    requirementSatisfactionRatio: calculateRatio(
      satisfiedRequirements.length,
      applicableRequirements.length,
    ),
    totalFindings: findings.length,
    declaredQualityScore: quality.aggregateScore,
    traceabilityScore:
      traceabilityAndProvenance.traceabilityScore,
    provenanceScore:
      traceabilityAndProvenance.provenanceScore,
  };
}

function getCompliancePayload(input) {
  if (!isPlainObject(input)) {
    return {};
  }

  if (isPlainObject(input.compliance)) {
    return input.compliance;
  }

  if (
    isPlainObject(input.lifecycle) &&
    isPlainObject(input.lifecycle.compliance)
  ) {
    return input.lifecycle.compliance;
  }

  if (
    isPlainObject(input.metadata) ||
    Array.isArray(input.requirements) ||
    Array.isArray(input.controls)
  ) {
    return input;
  }

  return {};
}

export class AIEnterprisePipelineLifecycleComplianceStage {
  static get stageName() {
    return STAGE_NAME;
  }

  static get domain() {
    return STAGE_DOMAIN;
  }

  static get type() {
    return STAGE_TYPE;
  }

  static get version() {
    return STAGE_VERSION;
  }

  static get statuses() {
    return COMPLIANCE_STATUS;
  }

  static get requirementStatuses() {
    return REQUIREMENT_STATUS;
  }

  static get alignmentStatuses() {
    return ALIGNMENT_STATUS;
  }

  static get defaultConfiguration() {
    return DEFAULT_CONFIGURATION;
  }

  constructor(configuration = {}) {
    this.configuration = mergeConfiguration(configuration);

    deepFreeze(this);
  }

  describe() {
    return cloneAndFreeze({
      name: STAGE_NAME,
      domain: STAGE_DOMAIN,
      type: STAGE_TYPE,
      version: STAGE_VERSION,
      executionModel: 'declarative-assessment',
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
      metadataDriven: true,
      configurationDriven: true,
      policyAware: true,
      registryAware: true,
      governanceAware: true,
      complianceAware: true,
      runtimeExecution: false,
      externalAccess: false,
      kernelAccess: false,
      supportedAssessmentAreas: [
        'compliance-metadata',
        'regulatory-scope',
        'applicable-frameworks',
        'applicable-policies',
        'applicable-standards',
        'obligations',
        'requirements',
        'controls',
        'evidence',
        'attestations',
        'responsibilities',
        'ownership',
        'roles',
        'approvals',
        'exceptions',
        'waivers',
        'deadlines',
        'validity',
        'versioning',
        'traceability',
        'provenance',
        'completeness',
        'accuracy',
        'consistency',
        'compliance-status',
        'non-conformities',
        'compliance-risks',
        'declared-actions',
        'declared-escalations',
        'disputes',
        'declarative-monitoring',
        'registry-alignment',
        'governance-alignment',
        'compliance-alignment',
      ],
      prohibitedOperations: [
        'workflow-execution',
        'runtime-remediation',
        'runtime-notification',
        'runtime-escalation',
        'external-control-execution',
        'external-system-access',
        'kernel-access',
        'input-mutation',
      ],
      configuration: this.configuration,
    });
  }

  assess(input = {}) {
    const clonedInput = deepCloneDeterministically(input);
    const compliance = getCompliancePayload(clonedInput);

    const metadataAssessment = evaluateMetadata(
      compliance.metadata,
      this.configuration,
    );

    const regulatoryScopeAssessment = evaluateRegulatoryScope(
      compliance.regulatoryScope,
      this.configuration,
    );

    const collectionAssessment = evaluateRequiredCollections(
      compliance,
      this.configuration,
    );

    const requirements =
      collectionAssessment.collections.requirements.items;

    const controls =
      collectionAssessment.collections.controls.items;

    const evidence =
      collectionAssessment.collections.evidence.items;

    const attestations =
      collectionAssessment.collections.attestations.items;

    const approvals =
      collectionAssessment.collections.approvals.items;

    const exceptions =
      collectionAssessment.collections.exceptions.items;

    const waivers =
      collectionAssessment.collections.waivers.items;

    const nonConformities =
      collectionAssessment.collections.nonConformities.items;

    const responsibilities =
      collectionAssessment.collections.responsibilities.items;

    const roles =
      collectionAssessment.collections.roles.items;

    const requirementStatuses =
      evaluateRequirementStatuses(requirements);

    const requirementOwnership =
      evaluateRequirementOwnership(
        requirements,
        this.configuration,
      );

    const controlAssignments = evaluateControlAssignments(
      controls,
      this.configuration,
    );

    const evidenceReferences = evaluateEvidenceReferences(
      requirements,
      controls,
      this.configuration,
    );

    const evidenceValidity = evaluateValidityCollection({
      collection: evidence,
      collectionName: 'evidence',
      allowExpired: this.configuration.allowExpiredEvidence,
      requireValidity: this.configuration.requireValidity,
    });

    const attestationValidity = evaluateValidityCollection({
      collection: attestations,
      collectionName: 'attestations',
      allowExpired: this.configuration.allowExpiredAttestations,
      requireValidity: this.configuration.requireValidity,
    });

    const approvalAssessment = evaluateApprovals(
      approvals,
      this.configuration,
    );

    const exceptionAssessment = evaluateExceptions(
      exceptions,
      waivers,
      this.configuration,
    );

    const nonConformityAssessment = evaluateNonConformities(
      nonConformities,
      this.configuration,
    );

    const deadlineAssessment = evaluateDeadlines(
      compliance,
      this.configuration,
    );

    const versioningAssessment = evaluateVersioning(
      compliance,
      this.configuration,
    );

    const traceabilityAndProvenance =
      evaluateTraceabilityAndProvenance(
        compliance,
        this.configuration,
      );

    const qualityAssessment = evaluateQuality(
      compliance,
      this.configuration,
    );

    const monitoringAssessment = evaluateMonitoring(
      compliance,
      this.configuration,
    );

    const alignmentAssessment = evaluateAlignment(
      compliance,
      this.configuration,
    );

    const responsibilityAndRoleAssessment =
      evaluateResponsibilitiesAndRoles(
        responsibilities,
        roles,
        this.configuration,
      );

    const findings = sortFindingsDeterministically([
      ...metadataAssessment.findings,
      ...regulatoryScopeAssessment.findings,
      ...collectionAssessment.findings,
      ...requirementStatuses.findings,
      ...requirementOwnership.findings,
      ...controlAssignments.findings,
      ...evidenceReferences.findings,
      ...evidenceValidity.findings,
      ...attestationValidity.findings,
      ...approvalAssessment.findings,
      ...exceptionAssessment.findings,
      ...nonConformityAssessment.findings,
      ...deadlineAssessment.findings,
      ...versioningAssessment.findings,
      ...traceabilityAndProvenance.findings,
      ...qualityAssessment.findings,
      ...monitoringAssessment.findings,
      ...alignmentAssessment.findings,
      ...responsibilityAndRoleAssessment.findings,
    ]);

    const findingsBySeverity =
      countFindingsBySeverity(findings);

    const assessable =
      Object.keys(compliance).length > 0 &&
      metadataAssessment.assessable;

    const status = determineComplianceStatus({
      assessable,
      findingsBySeverity,
      requirementResults: requirementStatuses.results,
      configuration: this.configuration,
    });

    const metrics = deriveComplianceMetrics({
      collections: collectionAssessment.collections,
      requirementStatuses,
      findings,
      quality: qualityAssessment,
      traceabilityAndProvenance,
    });

    const result = {
      stage: {
        name: STAGE_NAME,
        domain: STAGE_DOMAIN,
        type: STAGE_TYPE,
        version: STAGE_VERSION,
      },
      evaluation: {
        mode: 'declarative',
        deterministic: true,
        immutable: true,
        sideEffectFree: true,
        runtimeExecuted: false,
        workflowExecuted: false,
        remediationExecuted: false,
        notificationExecuted: false,
        escalationExecuted: false,
        externalControlsExecuted: false,
        kernelAccessed: false,
      },
      compliance: {
        assessable,
        status,
        compliant: status === COMPLIANCE_STATUS.COMPLIANT,
        partiallyCompliant:
          status === COMPLIANCE_STATUS.PARTIALLY_COMPLIANT,
        nonCompliant:
          status === COMPLIANCE_STATUS.NON_COMPLIANT,
        metadata: {
          assessable: metadataAssessment.assessable,
          complete: metadataAssessment.complete,
          score: metadataAssessment.score,
          missingFields: metadataAssessment.missingFields,
        },
        regulatoryScope: {
          declared: regulatoryScopeAssessment.declared,
          valid: regulatoryScopeAssessment.valid,
        },
        collections: Object.fromEntries(
          Object.entries(collectionAssessment.collections).map(
            ([key, value]) => [
              key,
              {
                required: value.required,
                declared: value.declared,
                count: value.count,
              },
            ],
          ),
        ),
        requirements: {
          results: requirementStatuses.results,
          ownership: requirementOwnership.results,
        },
        controls: {
          assignments: controlAssignments.results,
        },
        evidence: {
          references: evidenceReferences.results,
          validity: evidenceValidity.results,
        },
        attestations: {
          validity: attestationValidity.results,
        },
        approvals: {
          results: approvalAssessment.results,
        },
        exceptions: {
          results: exceptionAssessment.results,
        },
        nonConformities: {
          results: nonConformityAssessment.results,
        },
        responsibilities: {
          results:
            responsibilityAndRoleAssessment.responsibilityResults,
        },
        roles: {
          results: responsibilityAndRoleAssessment.roleResults,
        },
        deadlines: {
          declared: deadlineAssessment.declared,
          results: deadlineAssessment.results,
        },
        versioning: {
          results: versioningAssessment.results,
        },
        traceability: {
          score: traceabilityAndProvenance.traceabilityScore,
          results: traceabilityAndProvenance.results,
        },
        provenance: {
          score: traceabilityAndProvenance.provenanceScore,
          results: traceabilityAndProvenance.results,
        },
        quality: {
          completenessScore:
            qualityAssessment.completenessScore,
          accuracyScore: qualityAssessment.accuracyScore,
          consistencyScore:
            qualityAssessment.consistencyScore,
          traceabilityScore:
            qualityAssessment.traceabilityScore,
          aggregateScore: qualityAssessment.aggregateScore,
        },
        monitoring: {
          declared: monitoringAssessment.declared,
          complete: monitoringAssessment.complete,
        },
        alignments: alignmentAssessment.results,
        findings,
        findingsBySeverity,
        metrics,
      },
      declarations: {
        risks: collectionAssessment.collections.risks.items,
        actions: collectionAssessment.collections.actions.items,
        escalations:
          collectionAssessment.collections.escalations.items,
        disputes:
          collectionAssessment.collections.disputes.items,
      },
      configuration: this.configuration,
    };

    return cloneAndFreeze(result);
  }

  evaluate(input = {}) {
    return this.assess(input);
  }
}