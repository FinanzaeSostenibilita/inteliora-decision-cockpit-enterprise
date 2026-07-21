/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Lifecycle Pipeline
 * Lifecycle Risk Stage
 *
 * Responsabilità:
 * valutare dichiarativamente i rischi associati alle definizioni, alle fasi,
 * alle dipendenze e alle transizioni Lifecycle ricevute in input.
 *
 * Proprietà architetturali:
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-aware;
 * - registry-aware;
 * - governance-aware;
 * - compliance-aware;
 * - audit-aware;
 * - risk-aware.
 *
 * Esclusioni:
 * - nessun monitoraggio runtime;
 * - nessun calcolo su dati operativi;
 * - nessuna attivazione di controlli;
 * - nessuna modifica del risk register;
 * - nessuna orchestrazione della pipeline;
 * - nessun accesso al Kernel;
 * - nessuna remediation;
 * - nessun workflow operativo.
 */

const DEFAULT_CONFIGURATION = Object.freeze({
  strictMode: true,

  requireRiskMetadata: true,
  requireRiskIdentification: true,
  requireRiskClassification: true,
  requireRiskCategories: true,
  requireRiskSources: true,
  requireRiskCauses: true,
  requireAffectedSubjects: true,
  requireProbability: true,
  requireImpact: true,
  requireInherentRisk: true,
  requireControls: true,
  requireMitigations: true,
  requireResidualRisk: true,
  requireRiskOwner: true,
  requireRiskAuthority: true,
  requireRiskAppetite: true,
  requireRiskTolerance: true,
  requireRiskThresholds: true,
  requireMonitoringCriteria: true,
  requireReviewMetadata: true,
  requireValidityMetadata: true,

  validateLifecycleReferences: true,
  validateRegistryAlignment: true,
  validateGovernanceAlignment: true,
  validateComplianceAlignment: true,
  validateAuditAlignment: true,

  validateRiskDependencies: true,
  validateRiskCorrelations: true,
  validateRiskAggregations: true,
  validateRiskTreatments: true,
  validateRiskExceptions: true,
  validateRiskStatus: true,
  validateRiskTemporalCoherence: true,
  validateInherentResidualCoherence: true,
  validateControlMitigationCoherence: true,

  acceptedLifecycleStatuses: Object.freeze([
    "draft",
    "proposed",
    "active",
    "approved",
    "suspended",
    "deprecated",
    "retired",
    "archived"
  ]),

  acceptedRiskStatuses: Object.freeze([
    "identified",
    "assessed",
    "open",
    "monitoring",
    "treated",
    "accepted",
    "transferred",
    "mitigated",
    "closed",
    "expired"
  ]),

  acceptedRiskCategories: Object.freeze([
    "strategic",
    "operational",
    "financial",
    "regulatory",
    "compliance",
    "security",
    "privacy",
    "ethical",
    "legal",
    "technology",
    "data",
    "model",
    "third-party",
    "reputational",
    "continuity",
    "resilience",
    "lifecycle",
    "dependency",
    "transition",
    "execution",
    "governance",
    "audit"
  ]),

  acceptedRiskLevels: Object.freeze([
    "negligible",
    "low",
    "moderate",
    "medium",
    "high",
    "critical",
    "severe",
    "extreme"
  ]),

  acceptedProbabilityLevels: Object.freeze([
    "rare",
    "unlikely",
    "possible",
    "likely",
    "almost-certain"
  ]),

  acceptedImpactLevels: Object.freeze([
    "insignificant",
    "minor",
    "moderate",
    "major",
    "severe",
    "critical",
    "catastrophic"
  ]),

  acceptedTreatmentTypes: Object.freeze([
    "avoid",
    "mitigate",
    "reduce",
    "accept",
    "transfer",
    "share",
    "monitor",
    "terminate"
  ]),

  acceptedControlStatuses: Object.freeze([
    "planned",
    "designed",
    "implemented",
    "effective",
    "partially-effective",
    "ineffective",
    "suspended",
    "retired"
  ]),

  severityWeights: Object.freeze({
    info: 0,
    low: 1,
    medium: 2,
    high: 3,
    critical: 4
  }),

  evaluationThresholds: Object.freeze({
    compliantMaximumScore: 0,
    partiallyCompliantMaximumScore: 8
  })
});

const FINDING_SEVERITIES = Object.freeze({
  INFO: "info",
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical"
});

const EVALUATION_STATUSES = Object.freeze({
  COMPLIANT: "compliant",
  PARTIALLY_COMPLIANT: "partially-compliant",
  NON_COMPLIANT: "non-compliant"
});

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const hasOwn = (value, property) =>
  isObject(value) &&
  Object.prototype.hasOwnProperty.call(value, property);

const isNonEmptyString = (value) =>
  typeof value === "string" &&
  value.trim().length > 0;

const normalizeString = (value) =>
  isNonEmptyString(value)
    ? value.trim()
    : null;

const normalizeIdentifier = (value) => {
  const normalized = normalizeString(value);

  return normalized
    ? normalized.toLowerCase()
    : null;
};

const normalizeArray = (value) => {
  if (Array.isArray(value)) {
    return value.slice();
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
};

const normalizeStringArray = (value) =>
  Array.from(
    new Set(
      normalizeArray(value)
        .map(normalizeString)
        .filter(Boolean)
    )
  ).sort((left, right) => left.localeCompare(right));

const normalizeIdentifierArray = (value) =>
  Array.from(
    new Set(
      normalizeArray(value)
        .map(normalizeIdentifier)
        .filter(Boolean)
    )
  ).sort((left, right) => left.localeCompare(right));

const normalizeBoolean = (value, fallback = null) => {
  if (typeof value === "boolean") {
    return value;
  }

  return fallback;
};

const normalizeFiniteNumber = (value) => {
  if (
    typeof value === "number" &&
    Number.isFinite(value)
  ) {
    return value;
  }

  if (
    typeof value === "string" &&
    value.trim() !== ""
  ) {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
};

const normalizeDate = (value) => {
  const normalized = normalizeString(value);

  if (!normalized) {
    return null;
  }

  const timestamp = Date.parse(normalized);

  if (Number.isNaN(timestamp)) {
    return null;
  }

  return new Date(timestamp).toISOString();
};

const sortObjectsByKey = (items, key) =>
  items
    .slice()
    .sort((left, right) => {
      const leftValue = normalizeString(left?.[key]) ?? "";
      const rightValue = normalizeString(right?.[key]) ?? "";

      return leftValue.localeCompare(rightValue);
    });

const deepFreeze = (value, visited = new WeakSet()) => {
  if (
    value === null ||
    typeof value !== "object" ||
    visited.has(value)
  ) {
    return value;
  }

  visited.add(value);

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key], visited);
  });

  return Object.freeze(value);
};

const cloneValue = (value, visited = new WeakMap()) => {
  if (
    value === null ||
    typeof value !== "object"
  ) {
    return value;
  }

  if (visited.has(value)) {
    return visited.get(value);
  }

  if (Array.isArray(value)) {
    const arrayClone = [];

    visited.set(value, arrayClone);

    value.forEach((item) => {
      arrayClone.push(cloneValue(item, visited));
    });

    return arrayClone;
  }

  const objectClone = {};

  visited.set(value, objectClone);

  Reflect.ownKeys(value).forEach((key) => {
    objectClone[key] = cloneValue(value[key], visited);
  });

  return objectClone;
};

const mergeConfiguration = (base, override) => {
  if (!isObject(override)) {
    return deepFreeze(cloneValue(base));
  }

  const merged = {
    ...cloneValue(base),
    ...cloneValue(override),
    severityWeights: {
      ...cloneValue(base.severityWeights),
      ...(isObject(override.severityWeights)
        ? cloneValue(override.severityWeights)
        : {})
    },
    evaluationThresholds: {
      ...cloneValue(base.evaluationThresholds),
      ...(isObject(override.evaluationThresholds)
        ? cloneValue(override.evaluationThresholds)
        : {})
    }
  };

  [
    "acceptedLifecycleStatuses",
    "acceptedRiskStatuses",
    "acceptedRiskCategories",
    "acceptedRiskLevels",
    "acceptedProbabilityLevels",
    "acceptedImpactLevels",
    "acceptedTreatmentTypes",
    "acceptedControlStatuses"
  ].forEach((property) => {
    if (hasOwn(override, property)) {
      merged[property] = normalizeIdentifierArray(override[property]);
    }
  });

  return deepFreeze(merged);
};

const firstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null);

const firstObject = (...values) =>
  values.find(isObject) ?? {};

const readIdentifier = (value, fallback = null) =>
  normalizeIdentifier(
    firstDefined(
      value?.id,
      value?.identifier,
      value?.key,
      value?.code,
      value?.name,
      fallback
    )
  );

const readReferenceIdentifiers = (value) =>
  normalizeIdentifierArray(
    normalizeArray(value).map((entry) => {
      if (isObject(entry)) {
        return firstDefined(
          entry.id,
          entry.identifier,
          entry.key,
          entry.code,
          entry.reference,
          entry.ref,
          entry.name
        );
      }

      return entry;
    })
  );

const createIndex = (items, keySelector) => {
  const index = {};

  items.forEach((item) => {
    const key = keySelector(item);

    if (!key) {
      return;
    }

    if (!index[key]) {
      index[key] = [];
    }

    index[key].push(item.id);
  });

  Object.keys(index).forEach((key) => {
    index[key] = Array.from(new Set(index[key])).sort();
  });

  return index;
};

const deriveRiskMetadata = (definition) =>
  firstObject(
    definition?.risk,
    definition?.risksMetadata,
    definition?.riskMetadata,
    definition?.metadata?.risk,
    definition?.metadata?.risks,
    definition?.metadata?.riskManagement
  );

const deriveDefinitionRisks = (definition, definitionId) => {
  const riskMetadata = deriveRiskMetadata(definition);

  const candidates = firstDefined(
    riskMetadata.risks,
    riskMetadata.items,
    riskMetadata.entries,
    riskMetadata.register,
    definition?.risks,
    definition?.riskRegister,
    []
  );

  return normalizeArray(candidates)
    .map((risk, index) => {
      const source = isObject(risk)
        ? risk
        : { id: risk };

      return {
        ...cloneValue(source),
        __definitionId: definitionId,
        __position: index
      };
    });
};

const normalizeControl = (control, riskId, position) => {
  const source = isObject(control)
    ? control
    : { id: control };

  const id =
    readIdentifier(source) ??
    `${riskId}:control:${String(position + 1).padStart(4, "0")}`;

  return {
    id,
    name: normalizeString(source.name),
    type: normalizeIdentifier(source.type),
    status: normalizeIdentifier(source.status),
    owner: normalizeString(
      firstDefined(
        source.owner,
        source.ownerId,
        source.responsibleParty
      )
    ),
    effectiveness: normalizeIdentifier(
      firstDefined(
        source.effectiveness,
        source.effectivenessStatus,
        source.rating
      )
    ),
    evidenceReferences: readReferenceIdentifiers(
      firstDefined(
        source.evidenceReferences,
        source.evidence,
        source.evidences
      )
    ),
    policyReferences: readReferenceIdentifiers(
      firstDefined(
        source.policyReferences,
        source.policies,
        source.policyRefs
      )
    ),
    raw: cloneValue(source)
  };
};

const normalizeTreatment = (treatment, riskId, position) => {
  const source = isObject(treatment)
    ? treatment
    : { type: treatment };

  const id =
    readIdentifier(source) ??
    `${riskId}:treatment:${String(position + 1).padStart(4, "0")}`;

  return {
    id,
    type: normalizeIdentifier(
      firstDefined(
        source.type,
        source.strategy,
        source.action
      )
    ),
    status: normalizeIdentifier(source.status),
    owner: normalizeString(
      firstDefined(
        source.owner,
        source.ownerId,
        source.responsibleParty
      )
    ),
    dueAt: normalizeDate(
      firstDefined(
        source.dueAt,
        source.dueDate,
        source.deadline
      )
    ),
    acceptanceAuthority: normalizeString(
      firstDefined(
        source.acceptanceAuthority,
        source.authority,
        source.approver
      )
    ),
    raw: cloneValue(source)
  };
};

const normalizeException = (exception, riskId, position) => {
  const source = isObject(exception)
    ? exception
    : { id: exception };

  const id =
    readIdentifier(source) ??
    `${riskId}:exception:${String(position + 1).padStart(4, "0")}`;

  return {
    id,
    type: normalizeIdentifier(source.type),
    status: normalizeIdentifier(source.status),
    justification: normalizeString(
      firstDefined(
        source.justification,
        source.reason,
        source.rationale
      )
    ),
    authority: normalizeString(
      firstDefined(
        source.authority,
        source.approver,
        source.approvedBy
      )
    ),
    validFrom: normalizeDate(source.validFrom),
    validUntil: normalizeDate(
      firstDefined(
        source.validUntil,
        source.expiresAt,
        source.expirationDate
      )
    ),
    raw: cloneValue(source)
  };
};

const normalizeRisk = (risk, definitionId, position) => {
  const source = isObject(risk)
    ? risk
    : {};

  const generatedId = `${definitionId}:risk:${String(
    position + 1
  ).padStart(4, "0")}`;

  const id = readIdentifier(source, generatedId);

  const classification = firstObject(
    source.classification,
    source.riskClassification
  );

  const assessment = firstObject(
    source.assessment,
    source.riskAssessment
  );

  const inherent = firstObject(
    source.inherentRisk,
    source.inherent,
    assessment.inherentRisk,
    assessment.inherent
  );

  const residual = firstObject(
    source.residualRisk,
    source.residual,
    assessment.residualRisk,
    assessment.residual
  );

  const ownership = firstObject(
    source.ownership,
    source.accountability
  );

  const appetite = firstObject(
    source.appetite,
    source.riskAppetite
  );

  const monitoring = firstObject(
    source.monitoring,
    source.monitoringCriteria,
    source.indicators
  );

  const temporal = firstObject(
    source.temporal,
    source.validity,
    source.review
  );

  const controls = normalizeArray(
    firstDefined(
      source.controls,
      source.mitigatingControls,
      source.controlMeasures
    )
  )
    .map((control, controlPosition) =>
      normalizeControl(control, id, controlPosition)
    )
    .sort((left, right) => left.id.localeCompare(right.id));

  const mitigations = normalizeArray(
    firstDefined(
      source.mitigations,
      source.mitigationMeasures,
      source.measures
    )
  ).map((mitigation) => cloneValue(mitigation));

  const treatments = normalizeArray(
    firstDefined(
      source.treatments,
      source.treatment,
      source.responseStrategies
    )
  )
    .map((treatment, treatmentPosition) =>
      normalizeTreatment(treatment, id, treatmentPosition)
    )
    .sort((left, right) => left.id.localeCompare(right.id));

  const exceptions = normalizeArray(
    firstDefined(
      source.exceptions,
      source.exemptions,
      source.waivers
    )
  )
    .map((exception, exceptionPosition) =>
      normalizeException(exception, id, exceptionPosition)
    )
    .sort((left, right) => left.id.localeCompare(right.id));

  return {
    id,
    definitionId,

    name: normalizeString(source.name),
    description: normalizeString(source.description),

    status: normalizeIdentifier(source.status),

    classification: {
      category: normalizeIdentifier(
        firstDefined(
          source.category,
          classification.category
        )
      ),
      type: normalizeIdentifier(
        firstDefined(
          source.type,
          source.riskType,
          classification.type
        )
      ),
      taxonomyReference: normalizeString(
        firstDefined(
          source.taxonomyReference,
          classification.taxonomyReference,
          classification.taxonomy
        )
      )
    },

    sources: normalizeStringArray(
      firstDefined(
        source.sources,
        source.riskSources,
        source.source
      )
    ),

    causes: normalizeStringArray(
      firstDefined(
        source.causes,
        source.riskCauses,
        source.cause
      )
    ),

    factors: normalizeStringArray(
      firstDefined(
        source.factors,
        source.riskFactors,
        source.drivers
      )
    ),

    affected: {
      assetReferences: readReferenceIdentifiers(
        firstDefined(
          source.assetReferences,
          source.assets,
          source.affectedAssets
        )
      ),
      processReferences: readReferenceIdentifiers(
        firstDefined(
          source.processReferences,
          source.processes,
          source.affectedProcesses
        )
      ),
      lifecyclePhaseReferences: readReferenceIdentifiers(
        firstDefined(
          source.lifecyclePhaseReferences,
          source.phaseReferences,
          source.phases,
          source.affectedPhases
        )
      ),
      transitionReferences: readReferenceIdentifiers(
        firstDefined(
          source.transitionReferences,
          source.transitions,
          source.affectedTransitions
        )
      ),
      dependencyReferences: readReferenceIdentifiers(
        firstDefined(
          source.dependencyReferences,
          source.dependencies,
          source.affectedDependencies
        )
      )
    },

    probability: {
      level: normalizeIdentifier(
        firstDefined(
          source.probability,
          source.likelihood,
          assessment.probability,
          assessment.likelihood
        )
      ),
      score: normalizeFiniteNumber(
        firstDefined(
          source.probabilityScore,
          source.likelihoodScore,
          assessment.probabilityScore,
          assessment.likelihoodScore
        )
      )
    },

    impact: {
      level: normalizeIdentifier(
        firstDefined(
          source.impact,
          source.impactLevel,
          assessment.impact,
          assessment.impactLevel
        )
      ),
      score: normalizeFiniteNumber(
        firstDefined(
          source.impactScore,
          assessment.impactScore
        )
      )
    },

    inherentRisk: {
      level: normalizeIdentifier(
        firstDefined(
          source.inherentRiskLevel,
          inherent.level,
          inherent.rating
        )
      ),
      score: normalizeFiniteNumber(
        firstDefined(
          source.inherentRiskScore,
          inherent.score
        )
      )
    },

    residualRisk: {
      level: normalizeIdentifier(
        firstDefined(
          source.residualRiskLevel,
          residual.level,
          residual.rating
        )
      ),
      score: normalizeFiniteNumber(
        firstDefined(
          source.residualRiskScore,
          residual.score
        )
      )
    },

    controls,
    mitigations,
    treatments,
    exceptions,

    ownership: {
      owner: normalizeString(
        firstDefined(
          source.owner,
          source.riskOwner,
          ownership.owner,
          ownership.riskOwner
        )
      ),
      authority: normalizeString(
        firstDefined(
          source.authority,
          source.riskAuthority,
          ownership.authority,
          ownership.riskAuthority
        )
      )
    },

    appetite: {
      level: normalizeIdentifier(
        firstDefined(
          source.appetiteLevel,
          appetite.level,
          appetite.rating
        )
      ),
      statementReference: normalizeString(
        firstDefined(
          source.appetiteStatementReference,
          appetite.statementReference,
          appetite.reference
        )
      ),
      tolerance: normalizeIdentifier(
        firstDefined(
          source.tolerance,
          source.riskTolerance,
          appetite.tolerance
        )
      ),
      thresholds: normalizeArray(
        firstDefined(
          source.thresholds,
          source.riskThresholds,
          appetite.thresholds
        )
      ).map((threshold) => cloneValue(threshold))
    },

    monitoring: {
      indicators: normalizeArray(
        firstDefined(
          source.indicators,
          source.riskIndicators,
          monitoring.indicators
        )
      ).map((indicator) => cloneValue(indicator)),
      criteria: normalizeArray(
        firstDefined(
          source.monitoringCriteria,
          monitoring.criteria
        )
      ).map((criterion) => cloneValue(criterion)),
      frequency: normalizeString(
        firstDefined(
          source.monitoringFrequency,
          monitoring.frequency
        )
      )
    },

    relationships: {
      dependencies: readReferenceIdentifiers(
        firstDefined(
          source.riskDependencies,
          source.dependsOnRisks,
          source.dependencies
        )
      ),
      correlations: readReferenceIdentifiers(
        firstDefined(
          source.correlatedRisks,
          source.correlations
        )
      ),
      aggregationReferences: readReferenceIdentifiers(
        firstDefined(
          source.aggregationReferences,
          source.aggregations,
          source.aggregateRisks
        )
      )
    },

    temporal: {
      assessedAt: normalizeDate(
        firstDefined(
          source.assessedAt,
          source.assessmentDate,
          temporal.assessedAt
        )
      ),
      reviewedAt: normalizeDate(
        firstDefined(
          source.reviewedAt,
          source.reviewDate,
          temporal.reviewedAt
        )
      ),
      nextReviewAt: normalizeDate(
        firstDefined(
          source.nextReviewAt,
          source.nextReviewDate,
          temporal.nextReviewAt
        )
      ),
      validFrom: normalizeDate(
        firstDefined(
          source.validFrom,
          temporal.validFrom
        )
      ),
      validUntil: normalizeDate(
        firstDefined(
          source.validUntil,
          source.expiresAt,
          temporal.validUntil
        )
      )
    },

    references: {
      policyReferences: readReferenceIdentifiers(
        firstDefined(
          source.policyReferences,
          source.policies
        )
      ),
      governanceReferences: readReferenceIdentifiers(
        firstDefined(
          source.governanceReferences,
          source.governance
        )
      ),
      complianceReferences: readReferenceIdentifiers(
        firstDefined(
          source.complianceReferences,
          source.compliance
        )
      ),
      auditReferences: readReferenceIdentifiers(
        firstDefined(
          source.auditReferences,
          source.audit
        )
      ),
      registryReferences: readReferenceIdentifiers(
        firstDefined(
          source.registryReferences,
          source.registry
        )
      ),
      evidenceReferences: readReferenceIdentifiers(
        firstDefined(
          source.evidenceReferences,
          source.evidence,
          source.evidences
        )
      )
    },

    accepted: normalizeBoolean(
      firstDefined(
        source.accepted,
        source.riskAccepted
      )
    ),

    raw: cloneValue(source)
  };
};

const normalizeDefinition = (definition, position) => {
  const source = isObject(definition)
    ? definition
    : {};

  const generatedId = `lifecycle-definition:${String(
    position + 1
  ).padStart(4, "0")}`;

  const id = readIdentifier(source, generatedId);

  const lifecycleMetadata = firstObject(
    source.lifecycle,
    source.lifecycleMetadata,
    source.metadata?.lifecycle
  );

  const phases = normalizeArray(
    firstDefined(
      source.phases,
      source.stages,
      lifecycleMetadata.phases,
      lifecycleMetadata.stages
    )
  );

  const transitions = normalizeArray(
    firstDefined(
      source.transitions,
      lifecycleMetadata.transitions
    )
  );

  const dependencies = normalizeArray(
    firstDefined(
      source.dependencies,
      lifecycleMetadata.dependencies
    )
  );

  return {
    id,
    type: normalizeIdentifier(
      firstDefined(
        source.type,
        source.definitionType,
        lifecycleMetadata.type
      )
    ),
    status: normalizeIdentifier(
      firstDefined(
        source.status,
        lifecycleMetadata.status
      )
    ),
    version: normalizeString(
      firstDefined(
        source.version,
        source.metadata?.version
      )
    ),
    riskMetadata: cloneValue(deriveRiskMetadata(source)),
    phases: phases.map((phase) => cloneValue(phase)),
    transitions: transitions.map((transition) => cloneValue(transition)),
    dependencies: dependencies.map((dependency) => cloneValue(dependency)),
    raw: cloneValue(source)
  };
};

const createFinding = ({
  code,
  severity,
  message,
  definitionId = null,
  riskId = null,
  path = null,
  details = null
}) => ({
  id: [
    "lifecycle-risk",
    normalizeIdentifier(code) ?? "finding",
    definitionId ?? "global",
    riskId ?? "none",
    path ?? "root"
  ].join(":"),

  code,
  severity,
  message,
  definitionId,
  riskId,
  path,
  details: details === null
    ? null
    : cloneValue(details)
});

const hasRiskMetadata = (definition) =>
  isObject(definition.riskMetadata) &&
  Object.keys(definition.riskMetadata).length > 0;

const containsAcceptedValue = (acceptedValues, value) =>
  value !== null &&
  acceptedValues.includes(value);

const hasAffectedSubjects = (risk) =>
  Object.values(risk.affected).some(
    (references) =>
      Array.isArray(references) &&
      references.length > 0
  );

const hasMonitoringCriteria = (risk) =>
  risk.monitoring.indicators.length > 0 ||
  risk.monitoring.criteria.length > 0 ||
  isNonEmptyString(risk.monitoring.frequency);

const hasValidRiskLevel = (riskLevel, configuration) =>
  containsAcceptedValue(
    configuration.acceptedRiskLevels,
    riskLevel.level
  ) ||
  riskLevel.score !== null;

const compareRiskScores = (inherentRisk, residualRisk) => {
  if (
    inherentRisk.score === null ||
    residualRisk.score === null
  ) {
    return null;
  }

  return residualRisk.score <= inherentRisk.score;
};

const compareRiskLevels = (
  inherentRisk,
  residualRisk,
  acceptedRiskLevels
) => {
  if (
    !inherentRisk.level ||
    !residualRisk.level
  ) {
    return null;
  }

  const inherentIndex = acceptedRiskLevels.indexOf(
    inherentRisk.level
  );

  const residualIndex = acceptedRiskLevels.indexOf(
    residualRisk.level
  );

  if (
    inherentIndex < 0 ||
    residualIndex < 0
  ) {
    return null;
  }

  return residualIndex <= inherentIndex;
};

const calculateFindingScore = (
  findings,
  severityWeights
) =>
  findings.reduce(
    (score, finding) =>
      score +
      (severityWeights[finding.severity] ?? 0),
    0
  );

const determineEvaluationStatus = (
  score,
  thresholds
) => {
  if (
    score <= thresholds.compliantMaximumScore
  ) {
    return EVALUATION_STATUSES.COMPLIANT;
  }

  if (
    score <=
    thresholds.partiallyCompliantMaximumScore
  ) {
    return EVALUATION_STATUSES.PARTIALLY_COMPLIANT;
  }

  return EVALUATION_STATUSES.NON_COMPLIANT;
};

const getInputDefinitions = (input) => {
  if (Array.isArray(input)) {
    return input;
  }

  if (!isObject(input)) {
    return [];
  }

  return normalizeArray(
    firstDefined(
      input.definitions,
      input.lifecycleDefinitions,
      input.items,
      input.entries,
      input.lifecycle?.definitions,
      input.registry?.definitions,
      []
    )
  );
};

const getContext = (input) => {
  if (!isObject(input)) {
    return {};
  }

  return firstObject(
    input.context,
    input.pipelineContext,
    input.enterpriseContext
  );
};

const buildKnownReferenceSet = (...sources) => {
  const identifiers = [];

  sources.forEach((source) => {
    if (Array.isArray(source)) {
      source.forEach((entry) => {
        if (isObject(entry)) {
          const identifier = readIdentifier(entry);

          if (identifier) {
            identifiers.push(identifier);
          }
        } else {
          const identifier = normalizeIdentifier(entry);

          if (identifier) {
            identifiers.push(identifier);
          }
        }
      });

      return;
    }

    if (isObject(source)) {
      Object.keys(source).forEach((key) => {
        const identifier = normalizeIdentifier(key);

        if (identifier) {
          identifiers.push(identifier);
        }
      });
    }
  });

  return new Set(identifiers);
};

export class AIEnterprisePipelineLifecycleRiskStage {
  static get stageName() {
    return "AIEnterprisePipelineLifecycleRiskStage";
  }

  static get stageType() {
    return "enterprise.lifecycle.risk";
  }

  static get stageVersion() {
    return "1.0.0";
  }

  static get capabilities() {
    return deepFreeze({
      immutable: true,
      deterministic: true,
      sideEffectFree: true,
      metadataDriven: true,
      configurationDriven: true,
      policyAware: true,
      registryAware: true,
      governanceAware: true,
      complianceAware: true,
      auditAware: true,
      riskAware: true,
      runtimeMonitoring: false,
      operationalRiskCalculation: false,
      controlActivation: false,
      workflowExecution: false,
      remediationExecution: false,
      kernelAccess: false,
      crossDomainImport: false
    });
  }

  constructor(configuration = {}) {
    this.configuration = mergeConfiguration(
      DEFAULT_CONFIGURATION,
      configuration
    );

    deepFreeze(this);
  }

  execute(input = {}) {
    const immutableInput = cloneValue(input);
    const context = getContext(immutableInput);

    const definitions = getInputDefinitions(immutableInput)
      .map((definition, position) =>
        normalizeDefinition(definition, position)
      )
      .sort((left, right) =>
        left.id.localeCompare(right.id)
      );

    const risks = definitions
      .flatMap((definition) =>
        deriveDefinitionRisks(
          definition.raw,
          definition.id
        ).map((risk, position) =>
          normalizeRisk(
            risk,
            definition.id,
            position
          )
        )
      )
      .sort((left, right) =>
        left.id.localeCompare(right.id)
      );

    const referenceContext =
      this.#buildReferenceContext(
        immutableInput,
        context,
        definitions,
        risks
      );

    const findings = [
      ...this.#evaluateDefinitions(
        definitions,
        risks
      ),
      ...this.#evaluateRisks(
        risks,
        referenceContext
      ),
      ...this.#evaluateDuplicateRiskIdentifiers(
        risks
      ),
      ...this.#evaluateRiskRelationships(
        risks
      )
    ].sort((left, right) => {
      const severityComparison =
        (
          this.configuration.severityWeights[
            right.severity
          ] ?? 0
        ) -
        (
          this.configuration.severityWeights[
            left.severity
          ] ?? 0
        );

      if (severityComparison !== 0) {
        return severityComparison;
      }

      return left.id.localeCompare(right.id);
    });

    const evaluations = risks
      .map((risk) =>
        this.#buildRiskEvaluation(
          risk,
          findings.filter(
            (finding) =>
              finding.riskId === risk.id
          )
        )
      )
      .sort((left, right) =>
        left.riskId.localeCompare(right.riskId)
      );

    const definitionEvaluations = definitions
      .map((definition) =>
        this.#buildDefinitionEvaluation(
          definition,
          risks.filter(
            (risk) =>
              risk.definitionId === definition.id
          ),
          findings.filter(
            (finding) =>
              finding.definitionId ===
              definition.id
          )
        )
      )
      .sort((left, right) =>
        left.definitionId.localeCompare(
          right.definitionId
        )
      );

    const score = calculateFindingScore(
      findings,
      this.configuration.severityWeights
    );

    const evaluationStatus =
      determineEvaluationStatus(
        score,
        this.configuration
          .evaluationThresholds
      );

    const result = {
      stage: {
        name:
          AIEnterprisePipelineLifecycleRiskStage.stageName,
        type:
          AIEnterprisePipelineLifecycleRiskStage.stageType,
        version:
          AIEnterprisePipelineLifecycleRiskStage.stageVersion,
        capabilities:
          AIEnterprisePipelineLifecycleRiskStage.capabilities
      },

      riskRegistry: {
        risks,
        indexes: this.#buildIndexes(risks)
      },

      evaluations,
      definitionEvaluations,
      findings,

      summary: this.#buildSummary({
        definitions,
        risks,
        findings,
        evaluations,
        definitionEvaluations,
        score,
        evaluationStatus
      }),

      evaluation: {
        status: evaluationStatus,
        score,
        valid:
          evaluationStatus !==
          EVALUATION_STATUSES.NON_COMPLIANT,
        deterministic: true,
        immutable: true,
        declarativeOnly: true
      }
    };

    return deepFreeze(result);
  }

  evaluate(input = {}) {
    return this.execute(input);
  }

  #buildReferenceContext(
    input,
    context,
    definitions,
    risks
  ) {
    const registry = firstObject(
      input.registry,
      context.registry
    );

    const governance = firstObject(
      input.governance,
      context.governance
    );

    const compliance = firstObject(
      input.compliance,
      context.compliance
    );

    const audit = firstObject(
      input.audit,
      context.audit
    );

    return {
      definitionIds: new Set(
        definitions.map(
          (definition) => definition.id
        )
      ),

      riskIds: new Set(
        risks.map((risk) => risk.id)
      ),

      registryReferences: buildKnownReferenceSet(
        registry.entries,
        registry.definitions,
        registry.items,
        registry.byId,
        registry.indexes?.byId
      ),

      governanceReferences: buildKnownReferenceSet(
        governance.evaluations,
        governance.items,
        governance.byId,
        governance.indexes?.byId
      ),

      complianceReferences: buildKnownReferenceSet(
        compliance.evaluations,
        compliance.items,
        compliance.byId,
        compliance.indexes?.byId
      ),

      auditReferences: buildKnownReferenceSet(
        audit.evaluations,
        audit.items,
        audit.byId,
        audit.indexes?.byId
      )
    };
  }

  #evaluateDefinitions(definitions, risks) {
    const findings = [];

    definitions.forEach((definition) => {
      const definitionRisks = risks.filter(
        (risk) =>
          risk.definitionId === definition.id
      );

      if (
        this.configuration.requireRiskMetadata &&
        !hasRiskMetadata(definition)
      ) {
        findings.push(
          createFinding({
            code: "LIFECYCLE_RISK_METADATA_MISSING",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "La definizione Lifecycle non dichiara metadata di rischio.",
            definitionId: definition.id,
            path: "metadata.risk"
          })
        );
      }

      if (
        this.configuration
          .requireRiskIdentification &&
        definitionRisks.length === 0
      ) {
        findings.push(
          createFinding({
            code: "LIFECYCLE_RISKS_NOT_IDENTIFIED",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "La definizione Lifecycle non identifica rischi dichiarativi.",
            definitionId: definition.id,
            path: "risk.risks"
          })
        );
      }

      if (
        definition.status &&
        !containsAcceptedValue(
          this.configuration
            .acceptedLifecycleStatuses,
          definition.status
        )
      ) {
        findings.push(
          createFinding({
            code: "LIFECYCLE_STATUS_UNRECOGNIZED",
            severity: FINDING_SEVERITIES.MEDIUM,
            message:
              "Lo stato della definizione Lifecycle non appartiene alla baseline configurata.",
            definitionId: definition.id,
            path: "status",
            details: {
              status: definition.status
            }
          })
        );
      }
    });

    return findings;
  }

  #evaluateRisks(risks, referenceContext) {
    return risks.flatMap((risk) => [
      ...this.#evaluateRiskIdentity(risk),
      ...this.#evaluateRiskClassification(risk),
      ...this.#evaluateRiskSourcesAndAffectedSubjects(
        risk
      ),
      ...this.#evaluateRiskAssessment(risk),
      ...this.#evaluateRiskControls(risk),
      ...this.#evaluateRiskOwnership(risk),
      ...this.#evaluateRiskAppetite(risk),
      ...this.#evaluateRiskMonitoring(risk),
      ...this.#evaluateRiskTreatments(risk),
      ...this.#evaluateRiskExceptions(risk),
      ...this.#evaluateRiskTemporalMetadata(risk),
      ...this.#evaluateRiskContextAlignment(
        risk,
        referenceContext
      )
    ]);
  }

  #evaluateRiskIdentity(risk) {
    const findings = [];

    if (
      this.configuration
        .requireRiskIdentification &&
      !isNonEmptyString(risk.name) &&
      !isNonEmptyString(risk.description)
    ) {
      findings.push(
        createFinding({
          code: "RISK_DESCRIPTION_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "Il rischio non presenta un nome o una descrizione dichiarativa.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.name"
        })
      );
    }

    if (
      this.configuration
        .validateRiskStatus &&
      !risk.status
    ) {
      findings.push(
        createFinding({
          code: "RISK_STATUS_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Lo stato del rischio non è dichiarato.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.status"
        })
      );
    } else if (
      this.configuration
        .validateRiskStatus &&
      !containsAcceptedValue(
        this.configuration.acceptedRiskStatuses,
        risk.status
      )
    ) {
      findings.push(
        createFinding({
          code: "RISK_STATUS_UNRECOGNIZED",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Lo stato del rischio non appartiene alla baseline configurata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.status",
          details: {
            status: risk.status
          }
        })
      );
    }

    return findings;
  }

  #evaluateRiskClassification(risk) {
    const findings = [];

    if (
      this.configuration
        .requireRiskClassification &&
      !risk.classification.category &&
      !risk.classification.type
    ) {
      findings.push(
        createFinding({
          code: "RISK_CLASSIFICATION_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "La classificazione del rischio non è dichiarata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.classification"
        })
      );
    }

    if (
      this.configuration.requireRiskCategories &&
      !risk.classification.category
    ) {
      findings.push(
        createFinding({
          code: "RISK_CATEGORY_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "La categoria del rischio non è dichiarata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.classification.category"
        })
      );
    } else if (
      risk.classification.category &&
      !containsAcceptedValue(
        this.configuration
          .acceptedRiskCategories,
        risk.classification.category
      )
    ) {
      findings.push(
        createFinding({
          code: "RISK_CATEGORY_UNRECOGNIZED",
          severity: FINDING_SEVERITIES.LOW,
          message:
            "La categoria del rischio non appartiene alla tassonomia configurata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.classification.category",
          details: {
            category:
              risk.classification.category
          }
        })
      );
    }

    return findings;
  }

  #evaluateRiskSourcesAndAffectedSubjects(risk) {
    const findings = [];

    if (
      this.configuration.requireRiskSources &&
      risk.sources.length === 0
    ) {
      findings.push(
        createFinding({
          code: "RISK_SOURCES_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Le fonti del rischio non sono dichiarate.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.sources"
        })
      );
    }

    if (
      this.configuration.requireRiskCauses &&
      risk.causes.length === 0 &&
      risk.factors.length === 0
    ) {
      findings.push(
        createFinding({
          code: "RISK_CAUSES_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Le cause o i fattori del rischio non sono dichiarati.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.causes"
        })
      );
    }

    if (
      this.configuration
        .requireAffectedSubjects &&
      !hasAffectedSubjects(risk)
    ) {
      findings.push(
        createFinding({
          code: "RISK_AFFECTED_SUBJECTS_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "Il rischio non identifica asset, processi, fasi, transizioni o dipendenze Lifecycle interessate.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.affected"
        })
      );
    }

    return findings;
  }

  #evaluateRiskAssessment(risk) {
    const findings = [];

    if (
      this.configuration.requireProbability &&
      !risk.probability.level &&
      risk.probability.score === null
    ) {
      findings.push(
        createFinding({
          code: "RISK_PROBABILITY_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "La probabilità del rischio non è dichiarata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.probability"
        })
      );
    }

    if (
      risk.probability.level &&
      !containsAcceptedValue(
        this.configuration
          .acceptedProbabilityLevels,
        risk.probability.level
      )
    ) {
      findings.push(
        createFinding({
          code: "RISK_PROBABILITY_UNRECOGNIZED",
          severity: FINDING_SEVERITIES.LOW,
          message:
            "Il livello di probabilità non appartiene alla scala configurata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.probability.level",
          details: {
            probability:
              risk.probability.level
          }
        })
      );
    }

    if (
      this.configuration.requireImpact &&
      !risk.impact.level &&
      risk.impact.score === null
    ) {
      findings.push(
        createFinding({
          code: "RISK_IMPACT_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "L'impatto del rischio non è dichiarato.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.impact"
        })
      );
    }

    if (
      risk.impact.level &&
      !containsAcceptedValue(
        this.configuration.acceptedImpactLevels,
        risk.impact.level
      )
    ) {
      findings.push(
        createFinding({
          code: "RISK_IMPACT_UNRECOGNIZED",
          severity: FINDING_SEVERITIES.LOW,
          message:
            "Il livello di impatto non appartiene alla scala configurata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.impact.level",
          details: {
            impact: risk.impact.level
          }
        })
      );
    }

    if (
      this.configuration.requireInherentRisk &&
      !hasValidRiskLevel(
        risk.inherentRisk,
        this.configuration
      )
    ) {
      findings.push(
        createFinding({
          code: "INHERENT_RISK_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "Il livello di rischio inerente non è dichiarato.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.inherentRisk"
        })
      );
    }

    if (
      this.configuration.requireResidualRisk &&
      !hasValidRiskLevel(
        risk.residualRisk,
        this.configuration
      )
    ) {
      findings.push(
        createFinding({
          code: "RESIDUAL_RISK_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "Il livello di rischio residuo non è dichiarato.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.residualRisk"
        })
      );
    }

    if (
      this.configuration
        .validateInherentResidualCoherence
    ) {
      const scoreCoherence =
        compareRiskScores(
          risk.inherentRisk,
          risk.residualRisk
        );

      const levelCoherence =
        compareRiskLevels(
          risk.inherentRisk,
          risk.residualRisk,
          this.configuration.acceptedRiskLevels
        );

      if (
        scoreCoherence === false ||
        levelCoherence === false
      ) {
        findings.push(
          createFinding({
            code:
              "RESIDUAL_RISK_EXCEEDS_INHERENT_RISK",
            severity:
              FINDING_SEVERITIES.HIGH,
            message:
              "Il rischio residuo dichiarato supera il rischio inerente senza una giustificazione esplicita.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: "risk.residualRisk",
            details: {
              inherentRisk:
                risk.inherentRisk,
              residualRisk:
                risk.residualRisk
            }
          })
        );
      }
    }

    return findings;
  }

  #evaluateRiskControls(risk) {
    const findings = [];

    if (
      this.configuration.requireControls &&
      risk.controls.length === 0
    ) {
      findings.push(
        createFinding({
          code: "RISK_CONTROLS_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "Il rischio non dichiara controlli associati.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.controls"
        })
      );
    }

    if (
      this.configuration.requireMitigations &&
      risk.mitigations.length === 0 &&
      risk.treatments.length === 0
    ) {
      findings.push(
        createFinding({
          code: "RISK_MITIGATIONS_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Il rischio non dichiara misure di mitigazione o trattamenti.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.mitigations"
        })
      );
    }

    risk.controls.forEach((control) => {
      if (!control.status) {
        findings.push(
          createFinding({
            code: "RISK_CONTROL_STATUS_MISSING",
            severity:
              FINDING_SEVERITIES.MEDIUM,
            message:
              "Lo stato del controllo di rischio non è dichiarato.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.controls.${control.id}.status`
          })
        );
      } else if (
        !containsAcceptedValue(
          this.configuration
            .acceptedControlStatuses,
          control.status
        )
      ) {
        findings.push(
          createFinding({
            code:
              "RISK_CONTROL_STATUS_UNRECOGNIZED",
            severity: FINDING_SEVERITIES.LOW,
            message:
              "Lo stato del controllo non appartiene alla baseline configurata.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.controls.${control.id}.status`,
            details: {
              controlId: control.id,
              status: control.status
            }
          })
        );
      }

      if (!control.owner) {
        findings.push(
          createFinding({
            code: "RISK_CONTROL_OWNER_MISSING",
            severity:
              FINDING_SEVERITIES.MEDIUM,
            message:
              "Il controllo di rischio non dichiara un owner.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.controls.${control.id}.owner`
          })
        );
      }
    });

    if (
      this.configuration
        .validateControlMitigationCoherence &&
      hasValidRiskLevel(
        risk.residualRisk,
        this.configuration
      ) &&
      risk.controls.length === 0 &&
      risk.mitigations.length === 0 &&
      risk.treatments.length === 0
    ) {
      findings.push(
        createFinding({
          code:
            "RESIDUAL_RISK_WITHOUT_CONTROLS_OR_TREATMENT",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "È dichiarato un rischio residuo senza controlli, mitigazioni o trattamenti associati.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.residualRisk"
        })
      );
    }

    return findings;
  }

  #evaluateRiskOwnership(risk) {
    const findings = [];

    if (
      this.configuration.requireRiskOwner &&
      !risk.ownership.owner
    ) {
      findings.push(
        createFinding({
          code: "RISK_OWNER_MISSING",
          severity: FINDING_SEVERITIES.HIGH,
          message:
            "L'owner del rischio non è dichiarato.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.ownership.owner"
        })
      );
    }

    if (
      this.configuration.requireRiskAuthority &&
      !risk.ownership.authority
    ) {
      findings.push(
        createFinding({
          code: "RISK_AUTHORITY_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "L'autorità responsabile del rischio non è dichiarata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.ownership.authority"
        })
      );
    }

    return findings;
  }

  #evaluateRiskAppetite(risk) {
    const findings = [];

    if (
      this.configuration.requireRiskAppetite &&
      !risk.appetite.level &&
      !risk.appetite.statementReference
    ) {
      findings.push(
        createFinding({
          code: "RISK_APPETITE_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "L'appetito al rischio o il relativo riferimento non è dichiarato.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.appetite"
        })
      );
    }

    if (
      this.configuration.requireRiskTolerance &&
      !risk.appetite.tolerance
    ) {
      findings.push(
        createFinding({
          code: "RISK_TOLERANCE_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "La tolleranza al rischio non è dichiarata.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.appetite.tolerance"
        })
      );
    }

    if (
      this.configuration.requireRiskThresholds &&
      risk.appetite.thresholds.length === 0
    ) {
      findings.push(
        createFinding({
          code: "RISK_THRESHOLDS_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Le soglie di rischio non sono dichiarate.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.appetite.thresholds"
        })
      );
    }

    return findings;
  }

  #evaluateRiskMonitoring(risk) {
    if (
      this.configuration
        .requireMonitoringCriteria &&
      !hasMonitoringCriteria(risk)
    ) {
      return [
        createFinding({
          code: "RISK_MONITORING_CRITERIA_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Indicatori, criteri o frequenza di monitoraggio non sono dichiarati.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.monitoring"
        })
      ];
    }

    return [];
  }

  #evaluateRiskTreatments(risk) {
    const findings = [];

    if (
      !this.configuration
        .validateRiskTreatments
    ) {
      return findings;
    }

    risk.treatments.forEach((treatment) => {
      if (!treatment.type) {
        findings.push(
          createFinding({
            code: "RISK_TREATMENT_TYPE_MISSING",
            severity:
              FINDING_SEVERITIES.MEDIUM,
            message:
              "La tipologia del trattamento del rischio non è dichiarata.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.treatments.${treatment.id}.type`
          })
        );
      } else if (
        !containsAcceptedValue(
          this.configuration
            .acceptedTreatmentTypes,
          treatment.type
        )
      ) {
        findings.push(
          createFinding({
            code:
              "RISK_TREATMENT_TYPE_UNRECOGNIZED",
            severity: FINDING_SEVERITIES.LOW,
            message:
              "La tipologia del trattamento non appartiene alla baseline configurata.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.treatments.${treatment.id}.type`,
            details: {
              treatmentId: treatment.id,
              type: treatment.type
            }
          })
        );
      }

      if (!treatment.owner) {
        findings.push(
          createFinding({
            code:
              "RISK_TREATMENT_OWNER_MISSING",
            severity:
              FINDING_SEVERITIES.MEDIUM,
            message:
              "Il trattamento del rischio non dichiara un owner.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.treatments.${treatment.id}.owner`
          })
        );
      }

      if (
        treatment.type === "accept" &&
        !treatment.acceptanceAuthority &&
        !risk.ownership.authority
      ) {
        findings.push(
          createFinding({
            code:
              "RISK_ACCEPTANCE_AUTHORITY_MISSING",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "L'accettazione del rischio non dichiara un'autorità competente.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.treatments.${treatment.id}.acceptanceAuthority`
          })
        );
      }
    });

    return findings;
  }

  #evaluateRiskExceptions(risk) {
    const findings = [];

    if (
      !this.configuration
        .validateRiskExceptions
    ) {
      return findings;
    }

    risk.exceptions.forEach((exception) => {
      if (!exception.justification) {
        findings.push(
          createFinding({
            code:
              "RISK_EXCEPTION_JUSTIFICATION_MISSING",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "L'eccezione di rischio non presenta una giustificazione.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.exceptions.${exception.id}.justification`
          })
        );
      }

      if (!exception.authority) {
        findings.push(
          createFinding({
            code:
              "RISK_EXCEPTION_AUTHORITY_MISSING",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "L'eccezione di rischio non dichiara un'autorità competente.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.exceptions.${exception.id}.authority`
          })
        );
      }

      if (
        exception.validFrom &&
        exception.validUntil &&
        Date.parse(exception.validUntil) <
          Date.parse(exception.validFrom)
      ) {
        findings.push(
          createFinding({
            code:
              "RISK_EXCEPTION_VALIDITY_INCOHERENT",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "La fine della validità dell'eccezione precede il suo inizio.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: `risk.exceptions.${exception.id}.validity`
          })
        );
      }
    });

    return findings;
  }

  #evaluateRiskTemporalMetadata(risk) {
    const findings = [];

    if (
      this.configuration.requireReviewMetadata &&
      !risk.temporal.reviewedAt &&
      !risk.temporal.nextReviewAt
    ) {
      findings.push(
        createFinding({
          code: "RISK_REVIEW_METADATA_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Le informazioni di revisione del rischio non sono dichiarate.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.temporal.review"
        })
      );
    }

    if (
      this.configuration.requireValidityMetadata &&
      !risk.temporal.validFrom &&
      !risk.temporal.validUntil
    ) {
      findings.push(
        createFinding({
          code: "RISK_VALIDITY_METADATA_MISSING",
          severity: FINDING_SEVERITIES.MEDIUM,
          message:
            "Le informazioni di validità della valutazione del rischio non sono dichiarate.",
          definitionId: risk.definitionId,
          riskId: risk.id,
          path: "risk.temporal.validity"
        })
      );
    }

    if (
      this.configuration
        .validateRiskTemporalCoherence
    ) {
      if (
        risk.temporal.validFrom &&
        risk.temporal.validUntil &&
        Date.parse(risk.temporal.validUntil) <
          Date.parse(risk.temporal.validFrom)
      ) {
        findings.push(
          createFinding({
            code: "RISK_VALIDITY_INCOHERENT",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "La fine della validità della valutazione del rischio precede il suo inizio.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: "risk.temporal.validity"
          })
        );
      }

      if (
        risk.temporal.reviewedAt &&
        risk.temporal.nextReviewAt &&
        Date.parse(risk.temporal.nextReviewAt) <
          Date.parse(risk.temporal.reviewedAt)
      ) {
        findings.push(
          createFinding({
            code:
              "RISK_REVIEW_SEQUENCE_INCOHERENT",
            severity: FINDING_SEVERITIES.HIGH,
            message:
              "La prossima revisione precede la revisione già effettuata.",
            definitionId: risk.definitionId,
            riskId: risk.id,
            path: "risk.temporal.review"
          })
        );
      }
    }

    return findings;
  }

  #evaluateRiskContextAlignment(
    risk,
    referenceContext
  ) {
    const findings = [];

    const validateReferences = ({
      enabled,
      references,
      knownReferences,
      code,
      path,
      label
    }) => {
      if (!enabled || references.length === 0) {
        return;
      }

      if (knownReferences.size === 0) {
        findings.push(
          createFinding({
            code: `${code}_CONTEXT_UNAVAILABLE`,
            severity: FINDING_SEVERITIES.LOW,
            message:
              `Sono presenti riferimenti ${label}, ma il relativo contesto non è disponibile per la verifica dichiarativa.`,
            definitionId: risk.definitionId,
            riskId: risk.id,
            path,
            details: {
              references
            }
          })
        );

        return;
      }

      references
        .filter(
          (reference) =>
            !knownReferences.has(reference)
        )
        .forEach((reference) => {
          findings.push(
            createFinding({
              code: `${code}_REFERENCE_UNRESOLVED`,
              severity:
                FINDING_SEVERITIES.HIGH,
              message:
                `Il riferimento ${label} del rischio non è risolvibile nel contesto ricevuto.`,
              definitionId: risk.definitionId,
              riskId: risk.id,
              path,
              details: {
                reference
              }
            })
          );
        });
    };

    validateReferences({
      enabled:
        this.configuration
          .validateRegistryAlignment,
      references:
        risk.references.registryReferences,
      knownReferences:
        referenceContext.registryReferences,
      code: "RISK_REGISTRY",
      path: "risk.references.registryReferences",
      label: "Registry"
    });

    validateReferences({
      enabled:
        this.configuration
          .validateGovernanceAlignment,
      references:
        risk.references.governanceReferences,
      knownReferences:
        referenceContext.governanceReferences,
      code: "RISK_GOVERNANCE",
      path:
        "risk.references.governanceReferences",
      label: "Governance"
    });

    validateReferences({
      enabled:
        this.configuration
          .validateComplianceAlignment,
      references:
        risk.references.complianceReferences,
      knownReferences:
        referenceContext.complianceReferences,
      code: "RISK_COMPLIANCE",
      path:
        "risk.references.complianceReferences",
      label: "Compliance"
    });

    validateReferences({
      enabled:
        this.configuration
          .validateAuditAlignment,
      references:
        risk.references.auditReferences,
      knownReferences:
        referenceContext.auditReferences,
      code: "RISK_AUDIT",
      path: "risk.references.auditReferences",
      label: "Audit"
    });

    return findings;
  }

  #evaluateDuplicateRiskIdentifiers(risks) {
    const occurrences = new Map();

    risks.forEach((risk) => {
      const current =
        occurrences.get(risk.id) ?? [];

      current.push(risk.definitionId);
      occurrences.set(risk.id, current);
    });

    return Array.from(occurrences.entries())
      .filter(([, definitionIds]) =>
        definitionIds.length > 1
      )
      .map(([riskId, definitionIds]) =>
        createFinding({
          code: "DUPLICATE_RISK_IDENTIFIER",
          severity: FINDING_SEVERITIES.CRITICAL,
          message:
            "Lo stesso identificativo di rischio è dichiarato più volte.",
          riskId,
          path: "risk.id",
          details: {
            definitionIds:
              definitionIds.slice().sort()
          }
        })
      );
  }

  #evaluateRiskRelationships(risks) {
    const findings = [];
    const riskIds = new Set(
      risks.map((risk) => risk.id)
    );

    risks.forEach((risk) => {
      const relationshipGroups = [
        {
          enabled:
            this.configuration
              .validateRiskDependencies,
          references:
            risk.relationships.dependencies,
          code:
            "RISK_DEPENDENCY_REFERENCE_UNRESOLVED",
          path:
            "risk.relationships.dependencies",
          message:
            "La dipendenza di rischio dichiarata non è risolvibile."
        },
        {
          enabled:
            this.configuration
              .validateRiskCorrelations,
          references:
            risk.relationships.correlations,
          code:
            "RISK_CORRELATION_REFERENCE_UNRESOLVED",
          path:
            "risk.relationships.correlations",
          message:
            "La correlazione di rischio dichiarata non è risolvibile."
        },
        {
          enabled:
            this.configuration
              .validateRiskAggregations,
          references:
            risk.relationships
              .aggregationReferences,
          code:
            "RISK_AGGREGATION_REFERENCE_UNRESOLVED",
          path:
            "risk.relationships.aggregationReferences",
          message:
            "Il riferimento di aggregazione del rischio non è risolvibile."
        }
      ];

      relationshipGroups.forEach((group) => {
        if (!group.enabled) {
          return;
        }

        group.references.forEach((reference) => {
          if (!riskIds.has(reference)) {
            findings.push(
              createFinding({
                code: group.code,
                severity:
                  FINDING_SEVERITIES.HIGH,
                message: group.message,
                definitionId:
                  risk.definitionId,
                riskId: risk.id,
                path: group.path,
                details: {
                  reference
                }
              })
            );
          }

          if (reference === risk.id) {
            findings.push(
              createFinding({
                code:
                  "RISK_SELF_REFERENCE_DETECTED",
                severity:
                  FINDING_SEVERITIES.MEDIUM,
                message:
                  "Il rischio presenta un riferimento relazionale verso se stesso.",
                definitionId:
                  risk.definitionId,
                riskId: risk.id,
                path: group.path
              })
            );
          }
        });
      });
    });

    return findings;
  }

  #buildRiskEvaluation(risk, findings) {
    const score = calculateFindingScore(
      findings,
      this.configuration.severityWeights
    );

    return {
      riskId: risk.id,
      definitionId: risk.definitionId,
      status: determineEvaluationStatus(
        score,
        this.configuration
          .evaluationThresholds
      ),
      score,
      findingCount: findings.length,
      severityCounts:
        this.#countFindingsBySeverity(findings),
      assessed: {
        identity: Boolean(
          risk.id &&
          (risk.name || risk.description)
        ),
        classification: Boolean(
          risk.classification.category ||
          risk.classification.type
        ),
        probability: Boolean(
          risk.probability.level ||
          risk.probability.score !== null
        ),
        impact: Boolean(
          risk.impact.level ||
          risk.impact.score !== null
        ),
        inherentRisk: hasValidRiskLevel(
          risk.inherentRisk,
          this.configuration
        ),
        residualRisk: hasValidRiskLevel(
          risk.residualRisk,
          this.configuration
        ),
        ownership: Boolean(
          risk.ownership.owner &&
          risk.ownership.authority
        ),
        controls:
          risk.controls.length > 0,
        monitoring:
          hasMonitoringCriteria(risk),
        temporalValidity: Boolean(
          risk.temporal.validFrom ||
          risk.temporal.validUntil
        )
      }
    };
  }

  #buildDefinitionEvaluation(
    definition,
    risks,
    findings
  ) {
    const score = calculateFindingScore(
      findings,
      this.configuration.severityWeights
    );

    return {
      definitionId: definition.id,
      riskCount: risks.length,
      status: determineEvaluationStatus(
        score,
        this.configuration
          .evaluationThresholds
      ),
      score,
      findingCount: findings.length,
      severityCounts:
        this.#countFindingsBySeverity(findings)
    };
  }

  #buildIndexes(risks) {
    return {
      byId: risks.reduce(
        (index, risk) => ({
          ...index,
          [risk.id]: risk
        }),
        {}
      ),

      byDefinitionId: createIndex(
        risks,
        (risk) => risk.definitionId
      ),

      byCategory: createIndex(
        risks,
        (risk) =>
          risk.classification.category
      ),

      byType: createIndex(
        risks,
        (risk) =>
          risk.classification.type
      ),

      byStatus: createIndex(
        risks,
        (risk) => risk.status
      ),

      byOwner: createIndex(
        risks,
        (risk) =>
          normalizeIdentifier(
            risk.ownership.owner
          )
      ),

      byInherentRiskLevel: createIndex(
        risks,
        (risk) =>
          risk.inherentRisk.level
      ),

      byResidualRiskLevel: createIndex(
        risks,
        (risk) =>
          risk.residualRisk.level
      )
    };
  }

  #countFindingsBySeverity(findings) {
    return Object.values(FINDING_SEVERITIES)
      .reduce(
        (counts, severity) => ({
          ...counts,
          [severity]: findings.filter(
            (finding) =>
              finding.severity === severity
          ).length
        }),
        {}
      );
  }

  #buildSummary({
    definitions,
    risks,
    findings,
    evaluations,
    definitionEvaluations,
    score,
    evaluationStatus
  }) {
    const risksByStatus = createIndex(
      risks,
      (risk) => risk.status
    );

    const risksByCategory = createIndex(
      risks,
      (risk) =>
        risk.classification.category
    );

    return {
      definitionCount: definitions.length,
      riskCount: risks.length,
      findingCount: findings.length,
      score,
      status: evaluationStatus,

      severityCounts:
        this.#countFindingsBySeverity(findings),

      riskStatusCounts: Object.keys(
        risksByStatus
      )
        .sort()
        .reduce(
          (counts, status) => ({
            ...counts,
            [status]:
              risksByStatus[status].length
          }),
          {}
        ),

      riskCategoryCounts: Object.keys(
        risksByCategory
      )
        .sort()
        .reduce(
          (counts, category) => ({
            ...counts,
            [category]:
              risksByCategory[category].length
          }),
          {}
        ),

      evaluationCounts: Object.values(
        EVALUATION_STATUSES
      ).reduce(
        (counts, status) => ({
          ...counts,
          [status]: evaluations.filter(
            (evaluation) =>
              evaluation.status === status
          ).length
        }),
        {}
      ),

      definitionEvaluationCounts:
        Object.values(
          EVALUATION_STATUSES
        ).reduce(
          (counts, status) => ({
            ...counts,
            [status]:
              definitionEvaluations.filter(
                (evaluation) =>
                  evaluation.status ===
                  status
              ).length
          }),
          {}
        )
    };
  }
}