/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline Lifecycle Audit Stage
 *
 * Responsabilità:
 * - valutare dichiarativamente l'auditabilità delle definizioni Lifecycle;
 * - verificare metadata, policy, framework, requisiti, trail, eventi,
 *   evidenze, responsabilità, frequenze, findings, eccezioni e stato;
 * - verificare la coerenza dichiarata con Registry, Governance e Compliance;
 * - produrre esclusivamente risultati deterministici e immutabili.
 *
 * Il modulo:
 * - non esegue audit runtime;
 * - non acquisisce log;
 * - non registra eventi;
 * - non modifica evidenze;
 * - non avvia workflow;
 * - non applica remediation;
 * - non accede al Kernel;
 * - non orchestra la pipeline;
 * - non importa altri domini;
 * - non modifica direttamente l'input.
 */

const LIFECYCLE_AUDIT_STAGE_ID =
  'enterprise.pipeline.lifecycle.audit';

const LIFECYCLE_AUDIT_STAGE_NAME =
  'AIEnterprisePipelineLifecycleAuditStage';

const LIFECYCLE_AUDIT_STAGE_VERSION = '1.0.0';

const DEFAULT_AUDIT_STATUSES = Object.freeze([
  'not-assessed',
  'planned',
  'scheduled',
  'in-progress',
  'completed',
  'reviewed',
  'approved',
  'conditionally-approved',
  'observation',
  'non-compliant',
  'failed',
  'suspended',
  'expired',
  'waived',
  'exempted',
  'closed',
  'unknown',
]);

const DEFAULT_FINDING_STATUSES = Object.freeze([
  'open',
  'acknowledged',
  'accepted',
  'in-remediation',
  'resolved',
  'verified',
  'closed',
  'waived',
  'expired',
  'unknown',
]);

const DEFAULT_SEVERITY_LEVELS = Object.freeze([
  'info',
  'low',
  'medium',
  'high',
  'critical',
]);

const DEFAULT_EVIDENCE_INTEGRITY_STATUSES = Object.freeze([
  'verified',
  'declared',
  'partially-verified',
  'unverified',
  'compromised',
  'unknown',
]);

const DEFAULT_EVIDENCE_COMPLETENESS_STATUSES = Object.freeze([
  'complete',
  'substantially-complete',
  'partial',
  'incomplete',
  'unknown',
]);

const DEFAULT_RETENTION_STATUSES = Object.freeze([
  'defined',
  'active',
  'expiring',
  'expired',
  'undefined',
  'unknown',
]);

const DEFAULT_REQUIREMENT_STATUSES = Object.freeze([
  'satisfied',
  'partially-satisfied',
  'not-satisfied',
  'not-applicable',
  'waived',
  'unknown',
]);

const DEFAULT_AUDIT_TYPES = Object.freeze([
  'internal',
  'external',
  'independent',
  'regulatory',
  'compliance',
  'security',
  'privacy',
  'operational',
  'financial',
  'quality',
  'governance',
  'lifecycle',
  'continuous',
  'periodic',
  'ad-hoc',
  'unknown',
]);

const DEFAULT_REVIEW_FREQUENCIES = Object.freeze([
  'continuous',
  'event-driven',
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'semi-annual',
  'annual',
  'biennial',
  'ad-hoc',
  'not-defined',
  'unknown',
]);

const DEFAULT_REQUIRED_AUDIT_METADATA = Object.freeze([
  'status',
  'policyReferences',
  'frameworkReferences',
  'requirements',
  'trail',
  'evidence',
  'responsibilities',
]);

const DEFAULT_CONFIGURATION = deepFreeze({
  strict: false,

  metadata: {
    requiredAuditMetadata: DEFAULT_REQUIRED_AUDIT_METADATA,
    requireAuditMetadataObject: true,
    requireAuditStatus: true,
    requireAuditPolicyReferences: true,
    requireAuditFrameworkReferences: true,
    requireAuditRequirements: true,
    requireAuditTrail: true,
    requireAuditableEvents: true,
    requireAuditableRecords: true,
    requireEvidence: true,
    requireEvidenceSources: true,
    requireEvidenceIntegrity: true,
    requireEvidenceCompleteness: true,
    requireEvidenceRetention: true,
    requireAuditResponsibilities: true,
    requireAuditAuthority: true,
    requireReviewFrequency: true,
    requireReviewPeriod: true,
    requireFindingsDeclaration: false,
    requireExceptionsDeclaration: false,
  },

  validation: {
    allowedAuditStatuses: DEFAULT_AUDIT_STATUSES,
    allowedFindingStatuses: DEFAULT_FINDING_STATUSES,
    allowedSeverityLevels: DEFAULT_SEVERITY_LEVELS,
    allowedEvidenceIntegrityStatuses:
      DEFAULT_EVIDENCE_INTEGRITY_STATUSES,
    allowedEvidenceCompletenessStatuses:
      DEFAULT_EVIDENCE_COMPLETENESS_STATUSES,
    allowedRetentionStatuses: DEFAULT_RETENTION_STATUSES,
    allowedRequirementStatuses: DEFAULT_REQUIREMENT_STATUSES,
    allowedAuditTypes: DEFAULT_AUDIT_TYPES,
    allowedReviewFrequencies: DEFAULT_REVIEW_FREQUENCIES,

    requireDefinitionId: true,
    requireDefinitionType: true,
    requireDefinitionStatus: true,
    requireRegistryReference: true,
    requireGovernanceReference: true,
    requireComplianceReference: true,

    validatePolicyReferenceIdentifiers: true,
    validateFrameworkReferenceIdentifiers: true,
    validateRequirementIdentifiers: true,
    validateTrailIdentifiers: true,
    validateEventIdentifiers: true,
    validateRecordIdentifiers: true,
    validateEvidenceIdentifiers: true,
    validateEvidenceSourceIdentifiers: true,
    validateResponsibilityIdentifiers: true,
    validateFindingIdentifiers: true,
    validateExceptionIdentifiers: true,

    rejectDuplicateRequirementIds: true,
    rejectDuplicateTrailIds: true,
    rejectDuplicateEventIds: true,
    rejectDuplicateRecordIds: true,
    rejectDuplicateEvidenceIds: true,
    rejectDuplicateFindingIds: true,
    rejectDuplicateExceptionIds: true,
  },

  consistency: {
    requireRegistryAlignment: true,
    requireGovernanceAlignment: true,
    requireComplianceAlignment: true,
    requireLifecycleAlignment: true,

    requireAuditOwnerGovernanceAlignment: true,
    requireAuditAuthorityGovernanceAlignment: true,
    requireAuditRequirementComplianceAlignment: true,
    requireAuditPolicyGovernanceAlignment: true,
    requireAuditEvidenceComplianceAlignment: false,

    requireCompletedAuditEvidence: true,
    requireCompletedAuditTrail: true,
    requireCompletedAuditPeriod: true,
    requireCompletedAuditFindingsDeclaration: true,

    permitOpenCriticalFindingsForApprovedStatus: false,
    permitExpiredEvidenceForCompletedStatus: false,
    permitCompromisedEvidenceForCompletedStatus: false,
    permitIncompleteEvidenceForCompletedStatus: false,
  },

  scoring: {
    enabled: true,
    initialScore: 100,
    minimumScore: 0,
    maximumScore: 100,

    weights: {
      error: 20,
      warning: 8,
      observation: 3,
      info: 0,
    },

    thresholds: {
      conformant: 90,
      partiallyConformant: 70,
      nonConformant: 0,
    },
  },

  output: {
    includeNormalizedDefinitions: true,
    includeIndexes: true,
    includeFindings: true,
    includeSummary: true,
    includeEvaluation: true,
  },
});

/**
 * Stage Enterprise per la valutazione dichiarativa dell'auditabilità
 * delle definizioni Lifecycle.
 */
export class AIEnterprisePipelineLifecycleAuditStage {
  /**
   * @param {object} [configuration={}]
   */
  constructor(configuration = {}) {
    this.configuration = deepFreeze(
      mergeConfiguration(DEFAULT_CONFIGURATION, configuration)
    );

    this.metadata = deepFreeze({
      id: LIFECYCLE_AUDIT_STAGE_ID,
      name: LIFECYCLE_AUDIT_STAGE_NAME,
      version: LIFECYCLE_AUDIT_STAGE_VERSION,
      domain: 'lifecycle',
      stage: 'audit',
      category: 'enterprise-pipeline-stage',
      responsibility:
        'Declarative evaluation of lifecycle auditability',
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
      runtimeAuditExecution: false,
      logAcquisition: false,
      eventRecording: false,
      evidenceMutation: false,
      workflowExecution: false,
      remediationExecution: false,
      kernelAccess: false,
      pipelineOrchestration: false,
      crossDomainImports: false,
    });
  }

  /**
   * Restituisce i metadata immutabili dello stage.
   *
   * @returns {object}
   */
  getMetadata() {
    return this.metadata;
  }

  /**
   * Restituisce la configurazione immutabile dello stage.
   *
   * @returns {object}
   */
  getConfiguration() {
    return this.configuration;
  }

  /**
   * Alias semantico dell'esecuzione dichiarativa.
   *
   * @param {object} [input={}]
   * @returns {object}
   */
  evaluate(input = {}) {
    return this.execute(input);
  }

  /**
   * Esegue esclusivamente la valutazione dichiarativa dell'auditabilità.
   *
   * @param {object} [input={}]
   * @returns {object}
   */
  execute(input = {}) {
    const normalizedInput = normalizeInput(input);
    const context = buildEvaluationContext(normalizedInput);

    const normalizedDefinitions = normalizeDefinitions(
      normalizedInput.definitions
    );

    const evaluations = normalizedDefinitions.map((definition) =>
      evaluateLifecycleDefinition({
        definition,
        context,
        configuration: this.configuration,
      })
    );

    const indexes = buildAuditIndexes(evaluations);
    const findings = sortFindings(
      evaluations.flatMap((evaluation) => evaluation.findings)
    );

    const summary = buildSummary({
      definitions: normalizedDefinitions,
      evaluations,
      findings,
    });

    const evaluation = buildOverallEvaluation({
      findings,
      summary,
      configuration: this.configuration,
    });

    const result = {
      stage: this.metadata,
      input: {
        definitionCount: normalizedDefinitions.length,
        hasRegistryContext: context.registry.available,
        hasGovernanceContext: context.governance.available,
        hasComplianceContext: context.compliance.available,
        hasAuditContext: context.audit.available,
      },
      evaluations,
      ...(this.configuration.output.includeNormalizedDefinitions
        ? { definitions: normalizedDefinitions }
        : {}),
      ...(this.configuration.output.includeIndexes ? { indexes } : {}),
      ...(this.configuration.output.includeFindings ? { findings } : {}),
      ...(this.configuration.output.includeSummary ? { summary } : {}),
      ...(this.configuration.output.includeEvaluation
        ? { evaluation }
        : {}),
    };

    return deepFreeze(result);
  }
}

/**
 * Valuta una singola definizione Lifecycle.
 *
 * @param {object} parameters
 * @returns {object}
 */
function evaluateLifecycleDefinition({
  definition,
  context,
  configuration,
}) {
  const findings = [];

  evaluateLifecycleIdentity({
    definition,
    findings,
    configuration,
  });

  evaluateAuditMetadataPresence({
    definition,
    findings,
    configuration,
  });

  evaluateAuditPoliciesAndFrameworks({
    definition,
    findings,
    configuration,
  });

  evaluateAuditRequirements({
    definition,
    findings,
    configuration,
  });

  evaluateAuditTrail({
    definition,
    findings,
    configuration,
  });

  evaluateAuditableEvents({
    definition,
    findings,
    configuration,
  });

  evaluateAuditableRecords({
    definition,
    findings,
    configuration,
  });

  evaluateAuditEvidence({
    definition,
    findings,
    configuration,
  });

  evaluateAuditResponsibilities({
    definition,
    findings,
    configuration,
  });

  evaluateAuditReviewSchedule({
    definition,
    findings,
    configuration,
  });

  evaluateDeclaredFindings({
    definition,
    findings,
    configuration,
  });

  evaluateDeclaredExceptions({
    definition,
    findings,
    configuration,
  });

  evaluateAuditStatus({
    definition,
    findings,
    configuration,
  });

  evaluateRegistryConsistency({
    definition,
    context,
    findings,
    configuration,
  });

  evaluateGovernanceConsistency({
    definition,
    context,
    findings,
    configuration,
  });

  evaluateComplianceConsistency({
    definition,
    context,
    findings,
    configuration,
  });

  evaluateLifecycleAuditConsistency({
    definition,
    findings,
    configuration,
  });

  const sortedFindings = sortFindings(findings);

  const findingSummary = summarizeFindings(sortedFindings);

  const score = calculateScore(sortedFindings, configuration.scoring);

  const status = determineEvaluationStatus({
    findings: sortedFindings,
    score,
    scoringConfiguration: configuration.scoring,
  });

  return deepFreeze({
    definitionId: definition.id,
    definitionType: definition.type,
    definitionStatus: definition.status,
    auditStatus: definition.audit.status,
    status,
    score,
    auditable: status !== 'non-conformant',
    traceability: buildTraceabilityEvaluation(definition),
    auditability: buildAuditabilityEvaluation(definition),
    findingSummary,
    findings: sortedFindings,
  });
}

/**
 * Verifica identificabilità e tracciabilità della definizione.
 */
function evaluateLifecycleIdentity({
  definition,
  findings,
  configuration,
}) {
  const validation = configuration.validation;

  if (validation.requireDefinitionId && !definition.id) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_DEFINITION_ID_MISSING',
        severity: 'error',
        category: 'identity',
        path: 'id',
        message:
          'La definizione Lifecycle non dichiara un identificativo auditabile.',
      })
    );
  }

  if (validation.requireDefinitionType && !definition.type) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_DEFINITION_TYPE_MISSING',
        severity: 'error',
        category: 'identity',
        path: 'type',
        message:
          'La definizione Lifecycle non dichiara un tipo identificabile.',
      })
    );
  }

  if (validation.requireDefinitionStatus && !definition.status) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_DEFINITION_STATUS_MISSING',
        severity: 'error',
        category: 'identity',
        path: 'status',
        message:
          'La definizione Lifecycle non dichiara uno stato tracciabile.',
      })
    );
  }

  if (!definition.version) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_DEFINITION_VERSION_MISSING',
        severity: 'warning',
        category: 'traceability',
        path: 'version',
        message:
          'La definizione Lifecycle non dichiara una versione.',
      })
    );
  }

  if (!definition.audit.traceability.correlationId) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_CORRELATION_ID_MISSING',
        severity: 'warning',
        category: 'traceability',
        path: 'audit.traceability.correlationId',
        message:
          'Non è dichiarato un correlationId per la tracciabilità di audit.',
      })
    );
  }

  if (!definition.audit.traceability.sourceReference) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_SOURCE_REFERENCE_MISSING',
        severity: 'warning',
        category: 'traceability',
        path: 'audit.traceability.sourceReference',
        message:
          'Non è dichiarato il riferimento alla fonte della definizione Lifecycle.',
      })
    );
  }

  if (!definition.audit.traceability.changeReference) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_CHANGE_REFERENCE_MISSING',
        severity: 'observation',
        category: 'traceability',
        path: 'audit.traceability.changeReference',
        message:
          'Non è dichiarato un riferimento alla modifica o revisione della definizione.',
      })
    );
  }
}

/**
 * Verifica la presenza dei metadata di audit.
 */
function evaluateAuditMetadataPresence({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;

  if (
    metadataConfiguration.requireAuditMetadataObject &&
    !definition.audit.declared
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_METADATA_MISSING',
        severity: 'error',
        category: 'metadata',
        path: 'audit',
        message:
          'La definizione Lifecycle non contiene metadata di audit dichiarati.',
      })
    );

    return;
  }

  const requiredMetadata =
    metadataConfiguration.requiredAuditMetadata;

  requiredMetadata.forEach((metadataName) => {
    if (!hasRequiredAuditMetadata(definition.audit, metadataName)) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: `LIFECYCLE_AUDIT_METADATA_${toCodeToken(
            metadataName
          )}_MISSING`,
          severity: 'warning',
          category: 'metadata',
          path: `audit.${metadataName}`,
          message: `Il metadata di audit "${metadataName}" non è dichiarato o è vuoto.`,
        })
      );
    }
  });
}

/**
 * Verifica policy e framework di audit.
 */
function evaluateAuditPoliciesAndFrameworks({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;

  if (
    metadataConfiguration.requireAuditPolicyReferences &&
    definition.audit.policyReferences.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_POLICY_REFERENCES_MISSING',
        severity: 'error',
        category: 'policy',
        path: 'audit.policyReferences',
        message:
          'Non sono dichiarati riferimenti a policy di audit.',
      })
    );
  }

  if (validation.validatePolicyReferenceIdentifiers) {
    definition.audit.policyReferences.forEach(
      (policyReference, index) => {
        if (!policyReference.id) {
          findings.push(
            createFinding({
              definitionId: definition.id,
              code: 'LIFECYCLE_AUDIT_POLICY_REFERENCE_ID_MISSING',
              severity: 'warning',
              category: 'policy',
              path: `audit.policyReferences[${index}].id`,
              message:
                'Un riferimento a policy di audit non dichiara un identificativo.',
            })
          );
        }
      }
    );
  }

  if (
    metadataConfiguration.requireAuditFrameworkReferences &&
    definition.audit.frameworkReferences.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_FRAMEWORK_REFERENCES_MISSING',
        severity: 'error',
        category: 'framework',
        path: 'audit.frameworkReferences',
        message:
          'Non sono dichiarati riferimenti a framework o standard di audit.',
      })
    );
  }

  if (validation.validateFrameworkReferenceIdentifiers) {
    definition.audit.frameworkReferences.forEach(
      (frameworkReference, index) => {
        if (!frameworkReference.id) {
          findings.push(
            createFinding({
              definitionId: definition.id,
              code:
                'LIFECYCLE_AUDIT_FRAMEWORK_REFERENCE_ID_MISSING',
              severity: 'warning',
              category: 'framework',
              path: `audit.frameworkReferences[${index}].id`,
              message:
                'Un riferimento a framework di audit non dichiara un identificativo.',
            })
          );
        }
      }
    );
  }
}

/**
 * Verifica i requisiti di audit applicabili.
 */
function evaluateAuditRequirements({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const requirements = definition.audit.requirements;

  if (
    metadataConfiguration.requireAuditRequirements &&
    requirements.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REQUIREMENTS_MISSING',
        severity: 'error',
        category: 'requirement',
        path: 'audit.requirements',
        message:
          'Non sono dichiarati requisiti di audit applicabili.',
      })
    );

    return;
  }

  if (
    validation.rejectDuplicateRequirementIds &&
    hasDuplicateIdentifiers(requirements)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REQUIREMENT_DUPLICATE_ID',
        severity: 'error',
        category: 'requirement',
        path: 'audit.requirements',
        message:
          'Sono presenti identificativi duplicati nei requisiti di audit.',
      })
    );
  }

  requirements.forEach((requirement, index) => {
    if (
      validation.validateRequirementIdentifiers &&
      !requirement.id
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_REQUIREMENT_ID_MISSING',
          severity: 'warning',
          category: 'requirement',
          path: `audit.requirements[${index}].id`,
          message:
            'Un requisito di audit non dichiara un identificativo.',
        })
      );
    }

    if (!requirement.sourceReference) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_REQUIREMENT_SOURCE_REFERENCE_MISSING',
          severity: 'warning',
          category: 'requirement',
          path: `audit.requirements[${index}].sourceReference`,
          message:
            'Un requisito di audit non dichiara la propria fonte.',
        })
      );
    }

    if (
      requirement.status &&
      !includesNormalized(
        validation.allowedRequirementStatuses,
        requirement.status
      )
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_REQUIREMENT_STATUS_INVALID',
          severity: 'warning',
          category: 'requirement',
          path: `audit.requirements[${index}].status`,
          message: `Lo stato del requisito di audit "${requirement.status}" non è riconosciuto.`,
        })
      );
    }
  });
}

/**
 * Verifica gli audit trail dichiarati.
 */
function evaluateAuditTrail({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const trails = definition.audit.trail;

  if (
    metadataConfiguration.requireAuditTrail &&
    trails.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_TRAIL_MISSING',
        severity: 'error',
        category: 'audit-trail',
        path: 'audit.trail',
        message:
          'Non è dichiarato alcun audit trail per la definizione Lifecycle.',
      })
    );

    return;
  }

  if (
    validation.rejectDuplicateTrailIds &&
    hasDuplicateIdentifiers(trails)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_TRAIL_DUPLICATE_ID',
        severity: 'error',
        category: 'audit-trail',
        path: 'audit.trail',
        message:
          'Sono presenti identificativi duplicati negli audit trail dichiarati.',
      })
    );
  }

  trails.forEach((trail, index) => {
    if (validation.validateTrailIdentifiers && !trail.id) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_TRAIL_ID_MISSING',
          severity: 'warning',
          category: 'audit-trail',
          path: `audit.trail[${index}].id`,
          message:
            'Un audit trail dichiarato non possiede un identificativo.',
        })
      );
    }

    if (!trail.sourceReference) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_TRAIL_SOURCE_MISSING',
          severity: 'warning',
          category: 'audit-trail',
          path: `audit.trail[${index}].sourceReference`,
          message:
            'Un audit trail non dichiara la propria fonte.',
        })
      );
    }

    if (!trail.retentionReference && !trail.retentionPeriod) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_TRAIL_RETENTION_MISSING',
          severity: 'warning',
          category: 'retention',
          path: `audit.trail[${index}]`,
          message:
            'Un audit trail non dichiara riferimenti o periodi di conservazione.',
        })
      );
    }

    if (trail.immutable === false) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_TRAIL_NOT_IMMUTABLE',
          severity: 'error',
          category: 'integrity',
          path: `audit.trail[${index}].immutable`,
          message:
            'Un audit trail è dichiarato esplicitamente come modificabile.',
        })
      );
    }
  });
}

/**
 * Verifica gli eventi sottoposti ad audit.
 */
function evaluateAuditableEvents({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const events = definition.audit.events;

  if (
    metadataConfiguration.requireAuditableEvents &&
    events.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_EVENTS_MISSING',
        severity: 'error',
        category: 'event',
        path: 'audit.events',
        message:
          'Non sono dichiarati eventi Lifecycle sottoposti ad audit.',
      })
    );

    return;
  }

  if (
    validation.rejectDuplicateEventIds &&
    hasDuplicateIdentifiers(events)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_EVENT_DUPLICATE_ID',
        severity: 'error',
        category: 'event',
        path: 'audit.events',
        message:
          'Sono presenti identificativi duplicati negli eventi sottoposti ad audit.',
      })
    );
  }

  events.forEach((event, index) => {
    if (validation.validateEventIdentifiers && !event.id) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVENT_ID_MISSING',
          severity: 'warning',
          category: 'event',
          path: `audit.events[${index}].id`,
          message:
            'Un evento sottoposto ad audit non dichiara un identificativo.',
        })
      );
    }

    if (!event.type) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVENT_TYPE_MISSING',
          severity: 'warning',
          category: 'event',
          path: `audit.events[${index}].type`,
          message:
            'Un evento sottoposto ad audit non dichiara il proprio tipo.',
        })
      );
    }

    if (!event.lifecyclePhase) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVENT_PHASE_MISSING',
          severity: 'observation',
          category: 'lifecycle',
          path: `audit.events[${index}].lifecyclePhase`,
          message:
            'Un evento di audit non dichiara la fase Lifecycle di appartenenza.',
        })
      );
    }
  });
}

/**
 * Verifica i record sottoposti ad audit.
 */
function evaluateAuditableRecords({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const records = definition.audit.records;

  if (
    metadataConfiguration.requireAuditableRecords &&
    records.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_RECORDS_MISSING',
        severity: 'error',
        category: 'record',
        path: 'audit.records',
        message:
          'Non sono dichiarati record Lifecycle sottoposti ad audit.',
      })
    );

    return;
  }

  if (
    validation.rejectDuplicateRecordIds &&
    hasDuplicateIdentifiers(records)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_RECORD_DUPLICATE_ID',
        severity: 'error',
        category: 'record',
        path: 'audit.records',
        message:
          'Sono presenti identificativi duplicati nei record sottoposti ad audit.',
      })
    );
  }

  records.forEach((record, index) => {
    if (validation.validateRecordIdentifiers && !record.id) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_RECORD_ID_MISSING',
          severity: 'warning',
          category: 'record',
          path: `audit.records[${index}].id`,
          message:
            'Un record sottoposto ad audit non dichiara un identificativo.',
        })
      );
    }

    if (!record.sourceReference) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_RECORD_SOURCE_MISSING',
          severity: 'warning',
          category: 'record',
          path: `audit.records[${index}].sourceReference`,
          message:
            'Un record sottoposto ad audit non dichiara la propria fonte.',
        })
      );
    }

    if (!record.retentionReference && !record.retentionPeriod) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_RECORD_RETENTION_MISSING',
          severity: 'warning',
          category: 'retention',
          path: `audit.records[${index}]`,
          message:
            'Un record sottoposto ad audit non dichiara criteri di conservazione.',
        })
      );
    }
  });
}

/**
 * Verifica fonti, integrità, completezza e conservazione delle evidenze.
 */
function evaluateAuditEvidence({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const evidenceItems = definition.audit.evidence;

  if (
    metadataConfiguration.requireEvidence &&
    evidenceItems.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_EVIDENCE_MISSING',
        severity: 'error',
        category: 'evidence',
        path: 'audit.evidence',
        message:
          'Non sono dichiarate evidenze di audit.',
      })
    );

    return;
  }

  if (
    validation.rejectDuplicateEvidenceIds &&
    hasDuplicateIdentifiers(evidenceItems)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_EVIDENCE_DUPLICATE_ID',
        severity: 'error',
        category: 'evidence',
        path: 'audit.evidence',
        message:
          'Sono presenti identificativi duplicati nelle evidenze di audit.',
      })
    );
  }

  evidenceItems.forEach((evidence, index) => {
    const path = `audit.evidence[${index}]`;

    if (validation.validateEvidenceIdentifiers && !evidence.id) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVIDENCE_ID_MISSING',
          severity: 'warning',
          category: 'evidence',
          path: `${path}.id`,
          message:
            'Un elemento di evidenza non dichiara un identificativo.',
        })
      );
    }

    if (
      metadataConfiguration.requireEvidenceSources &&
      evidence.sources.length === 0
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVIDENCE_SOURCE_MISSING',
          severity: 'error',
          category: 'evidence',
          path: `${path}.sources`,
          message:
            'Un elemento di evidenza non dichiara le proprie fonti.',
        })
      );
    }

    if (validation.validateEvidenceSourceIdentifiers) {
      evidence.sources.forEach((source, sourceIndex) => {
        if (!source.id) {
          findings.push(
            createFinding({
              definitionId: definition.id,
              code:
                'LIFECYCLE_AUDIT_EVIDENCE_SOURCE_ID_MISSING',
              severity: 'warning',
              category: 'evidence',
              path: `${path}.sources[${sourceIndex}].id`,
              message:
                'Una fonte di evidenza non dichiara un identificativo.',
            })
          );
        }
      });
    }

    if (
      metadataConfiguration.requireEvidenceIntegrity &&
      !evidence.integrity.status
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVIDENCE_INTEGRITY_MISSING',
          severity: 'error',
          category: 'integrity',
          path: `${path}.integrity.status`,
          message:
            'Un elemento di evidenza non dichiara il proprio stato di integrità.',
        })
      );
    } else if (
      evidence.integrity.status &&
      !includesNormalized(
        validation.allowedEvidenceIntegrityStatuses,
        evidence.integrity.status
      )
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVIDENCE_INTEGRITY_INVALID',
          severity: 'warning',
          category: 'integrity',
          path: `${path}.integrity.status`,
          message: `Lo stato di integrità "${evidence.integrity.status}" non è riconosciuto.`,
        })
      );
    }

    if (
      metadataConfiguration.requireEvidenceCompleteness &&
      !evidence.completeness.status
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_EVIDENCE_COMPLETENESS_MISSING',
          severity: 'error',
          category: 'completeness',
          path: `${path}.completeness.status`,
          message:
            'Un elemento di evidenza non dichiara il proprio stato di completezza.',
        })
      );
    } else if (
      evidence.completeness.status &&
      !includesNormalized(
        validation.allowedEvidenceCompletenessStatuses,
        evidence.completeness.status
      )
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_EVIDENCE_COMPLETENESS_INVALID',
          severity: 'warning',
          category: 'completeness',
          path: `${path}.completeness.status`,
          message: `Lo stato di completezza "${evidence.completeness.status}" non è riconosciuto.`,
        })
      );
    }

    if (
      metadataConfiguration.requireEvidenceRetention &&
      !evidence.retention.status &&
      !evidence.retention.period &&
      !evidence.retention.policyReference
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVIDENCE_RETENTION_MISSING',
          severity: 'error',
          category: 'retention',
          path: `${path}.retention`,
          message:
            'Un elemento di evidenza non dichiara criteri di conservazione.',
        })
      );
    }

    if (
      evidence.retention.status &&
      !includesNormalized(
        validation.allowedRetentionStatuses,
        evidence.retention.status
      )
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVIDENCE_RETENTION_INVALID',
          severity: 'warning',
          category: 'retention',
          path: `${path}.retention.status`,
          message: `Lo stato di conservazione "${evidence.retention.status}" non è riconosciuto.`,
        })
      );
    }

    if (evidence.integrity.status === 'compromised') {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_EVIDENCE_INTEGRITY_COMPROMISED',
          severity: 'error',
          category: 'integrity',
          path: `${path}.integrity.status`,
          message:
            'Un elemento di evidenza è dichiarato con integrità compromessa.',
        })
      );
    }

    if (evidence.completeness.status === 'incomplete') {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_EVIDENCE_DECLARED_INCOMPLETE',
          severity: 'error',
          category: 'completeness',
          path: `${path}.completeness.status`,
          message:
            'Un elemento di evidenza è dichiarato incompleto.',
        })
      );
    }

    if (evidence.retention.status === 'expired') {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EVIDENCE_RETENTION_EXPIRED',
          severity: 'warning',
          category: 'retention',
          path: `${path}.retention.status`,
          message:
            'Un elemento di evidenza è dichiarato con conservazione scaduta.',
        })
      );
    }
  });
}

/**
 * Verifica responsabilità, owner e autorità di audit.
 */
function evaluateAuditResponsibilities({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const responsibilities = definition.audit.responsibilities;

  if (
    metadataConfiguration.requireAuditResponsibilities &&
    responsibilities.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_RESPONSIBILITIES_MISSING',
        severity: 'error',
        category: 'responsibility',
        path: 'audit.responsibilities',
        message:
          'Non sono dichiarate responsabilità di audit.',
      })
    );

    return;
  }

  responsibilities.forEach((responsibility, index) => {
    if (
      validation.validateResponsibilityIdentifiers &&
      !responsibility.id
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_RESPONSIBILITY_ID_MISSING',
          severity: 'warning',
          category: 'responsibility',
          path: `audit.responsibilities[${index}].id`,
          message:
            'Una responsabilità di audit non dichiara un identificativo.',
        })
      );
    }

    if (!responsibility.ownerReference) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_RESPONSIBILITY_OWNER_MISSING',
          severity: 'error',
          category: 'responsibility',
          path: `audit.responsibilities[${index}].ownerReference`,
          message:
            'Una responsabilità di audit non dichiara il relativo owner.',
        })
      );
    }

    if (
      metadataConfiguration.requireAuditAuthority &&
      !responsibility.authorityReference
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_RESPONSIBILITY_AUTHORITY_MISSING',
          severity: 'error',
          category: 'authority',
          path: `audit.responsibilities[${index}].authorityReference`,
          message:
            'Una responsabilità di audit non dichiara l’autorità competente.',
        })
      );
    }

    if (!responsibility.role) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_RESPONSIBILITY_ROLE_MISSING',
          severity: 'warning',
          category: 'responsibility',
          path: `audit.responsibilities[${index}].role`,
          message:
            'Una responsabilità di audit non dichiara il ruolo assegnato.',
        })
      );
    }
  });
}

/**
 * Verifica frequenza, periodo e riferimenti temporali dichiarati.
 */
function evaluateAuditReviewSchedule({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const review = definition.audit.review;

  if (
    metadataConfiguration.requireReviewFrequency &&
    !review.frequency
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REVIEW_FREQUENCY_MISSING',
        severity: 'error',
        category: 'review',
        path: 'audit.review.frequency',
        message:
          'Non è dichiarata la frequenza di revisione dell’audit.',
      })
    );
  } else if (
    review.frequency &&
    !includesNormalized(
      validation.allowedReviewFrequencies,
      review.frequency
    )
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REVIEW_FREQUENCY_INVALID',
        severity: 'warning',
        category: 'review',
        path: 'audit.review.frequency',
        message: `La frequenza di revisione "${review.frequency}" non è riconosciuta.`,
      })
    );
  }

  if (
    metadataConfiguration.requireReviewPeriod &&
    !review.period.start &&
    !review.period.end &&
    !review.period.reference
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REVIEW_PERIOD_MISSING',
        severity: 'error',
        category: 'review',
        path: 'audit.review.period',
        message:
          'Non è dichiarato il periodo di riferimento dell’audit.',
      })
    );
  }

  if (
    review.period.start &&
    review.period.end &&
    compareDeterministicValues(
      review.period.start,
      review.period.end
    ) > 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REVIEW_PERIOD_INVALID',
        severity: 'error',
        category: 'review',
        path: 'audit.review.period',
        message:
          'L’inizio del periodo di audit risulta successivo alla fine dichiarata.',
      })
    );
  }

  if (
    review.lastReview &&
    review.nextReview &&
    compareDeterministicValues(
      review.lastReview,
      review.nextReview
    ) > 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REVIEW_SEQUENCE_INVALID',
        severity: 'error',
        category: 'review',
        path: 'audit.review',
        message:
          'La prossima revisione risulta precedente all’ultima revisione dichiarata.',
      })
    );
  }
}

/**
 * Verifica findings e osservazioni dichiarate.
 */
function evaluateDeclaredFindings({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const declaredFindings = definition.audit.findings;

  if (
    metadataConfiguration.requireFindingsDeclaration &&
    !definition.audit.findingsDeclared
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_FINDINGS_DECLARATION_MISSING',
        severity: 'warning',
        category: 'finding',
        path: 'audit.findings',
        message:
          'Non è presente una dichiarazione esplicita dei findings di audit.',
      })
    );
  }

  if (
    validation.rejectDuplicateFindingIds &&
    hasDuplicateIdentifiers(declaredFindings)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_FINDING_DUPLICATE_ID',
        severity: 'error',
        category: 'finding',
        path: 'audit.findings',
        message:
          'Sono presenti identificativi duplicati nei findings dichiarati.',
      })
    );
  }

  declaredFindings.forEach((declaredFinding, index) => {
    if (
      validation.validateFindingIdentifiers &&
      !declaredFinding.id
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_FINDING_ID_MISSING',
          severity: 'warning',
          category: 'finding',
          path: `audit.findings[${index}].id`,
          message:
            'Un finding dichiarato non possiede un identificativo.',
        })
      );
    }

    if (
      declaredFinding.status &&
      !includesNormalized(
        validation.allowedFindingStatuses,
        declaredFinding.status
      )
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_FINDING_STATUS_INVALID',
          severity: 'warning',
          category: 'finding',
          path: `audit.findings[${index}].status`,
          message: `Lo stato del finding "${declaredFinding.status}" non è riconosciuto.`,
        })
      );
    }

    if (
      declaredFinding.severity &&
      !includesNormalized(
        validation.allowedSeverityLevels,
        declaredFinding.severity
      )
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_FINDING_SEVERITY_INVALID',
          severity: 'warning',
          category: 'finding',
          path: `audit.findings[${index}].severity`,
          message: `La severità del finding "${declaredFinding.severity}" non è riconosciuta.`,
        })
      );
    }

    if (!declaredFinding.description) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_FINDING_DESCRIPTION_MISSING',
          severity: 'warning',
          category: 'finding',
          path: `audit.findings[${index}].description`,
          message:
            'Un finding dichiarato non contiene una descrizione.',
        })
      );
    }
  });
}

/**
 * Verifica eccezioni, deroghe ed esenzioni dichiarate.
 */
function evaluateDeclaredExceptions({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;
  const exceptions = definition.audit.exceptions;

  if (
    metadataConfiguration.requireExceptionsDeclaration &&
    !definition.audit.exceptionsDeclared
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_EXCEPTIONS_DECLARATION_MISSING',
        severity: 'warning',
        category: 'exception',
        path: 'audit.exceptions',
        message:
          'Non è presente una dichiarazione esplicita delle eccezioni di audit.',
      })
    );
  }

  if (
    validation.rejectDuplicateExceptionIds &&
    hasDuplicateIdentifiers(exceptions)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_EXCEPTION_DUPLICATE_ID',
        severity: 'error',
        category: 'exception',
        path: 'audit.exceptions',
        message:
          'Sono presenti identificativi duplicati nelle eccezioni dichiarate.',
      })
    );
  }

  exceptions.forEach((exception, index) => {
    if (
      validation.validateExceptionIdentifiers &&
      !exception.id
    ) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EXCEPTION_ID_MISSING',
          severity: 'warning',
          category: 'exception',
          path: `audit.exceptions[${index}].id`,
          message:
            'Un’eccezione di audit non possiede un identificativo.',
        })
      );
    }

    if (!exception.reason) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code: 'LIFECYCLE_AUDIT_EXCEPTION_REASON_MISSING',
          severity: 'warning',
          category: 'exception',
          path: `audit.exceptions[${index}].reason`,
          message:
            'Un’eccezione di audit non dichiara la propria motivazione.',
        })
      );
    }

    if (!exception.authorityReference) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_EXCEPTION_AUTHORITY_MISSING',
          severity: 'warning',
          category: 'exception',
          path: `audit.exceptions[${index}].authorityReference`,
          message:
            'Un’eccezione di audit non dichiara l’autorità che l’ha autorizzata.',
        })
      );
    }

    if (!exception.expiration && !exception.validityReference) {
      findings.push(
        createFinding({
          definitionId: definition.id,
          code:
            'LIFECYCLE_AUDIT_EXCEPTION_VALIDITY_MISSING',
          severity: 'observation',
          category: 'exception',
          path: `audit.exceptions[${index}]`,
          message:
            'Un’eccezione di audit non dichiara scadenza o validità.',
        })
      );
    }
  });
}

/**
 * Verifica lo stato di audit dichiarato.
 */
function evaluateAuditStatus({
  definition,
  findings,
  configuration,
}) {
  const metadataConfiguration = configuration.metadata;
  const validation = configuration.validation;

  if (
    metadataConfiguration.requireAuditStatus &&
    !definition.audit.status
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_STATUS_MISSING',
        severity: 'error',
        category: 'status',
        path: 'audit.status',
        message:
          'La definizione Lifecycle non dichiara uno stato di audit.',
      })
    );

    return;
  }

  if (
    definition.audit.status &&
    !includesNormalized(
      validation.allowedAuditStatuses,
      definition.audit.status
    )
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_STATUS_INVALID',
        severity: 'error',
        category: 'status',
        path: 'audit.status',
        message: `Lo stato di audit "${definition.audit.status}" non è riconosciuto.`,
      })
    );
  }

  if (
    definition.audit.type &&
    !includesNormalized(
      validation.allowedAuditTypes,
      definition.audit.type
    )
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_TYPE_INVALID',
        severity: 'warning',
        category: 'status',
        path: 'audit.type',
        message: `Il tipo di audit "${definition.audit.type}" non è riconosciuto.`,
      })
    );
  }
}

/**
 * Verifica la coerenza dichiarata con il Registry Lifecycle.
 */
function evaluateRegistryConsistency({
  definition,
  context,
  findings,
  configuration,
}) {
  const validation = configuration.validation;
  const consistency = configuration.consistency;

  if (
    validation.requireRegistryReference &&
    !definition.references.registry
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REGISTRY_REFERENCE_MISSING',
        severity: 'error',
        category: 'registry',
        path: 'references.registry',
        message:
          'La definizione Lifecycle non dichiara un riferimento al Registry.',
      })
    );
  }

  if (!consistency.requireRegistryAlignment) {
    return;
  }

  if (!context.registry.available) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REGISTRY_CONTEXT_UNAVAILABLE',
        severity: 'observation',
        category: 'registry',
        path: 'context.registry',
        message:
          'Il contesto Registry non è disponibile per la verifica dichiarativa di coerenza.',
      })
    );

    return;
  }

  if (
    definition.id &&
    context.registry.definitionIds.size > 0 &&
    !context.registry.definitionIds.has(definition.id)
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REGISTRY_DEFINITION_NOT_FOUND',
        severity: 'error',
        category: 'registry',
        path: 'id',
        message:
          'La definizione Lifecycle non risulta presente nell’indice Registry dichiarato.',
      })
    );
  }

  if (
    definition.references.registry &&
    context.registry.referenceIds.size > 0 &&
    !context.registry.referenceIds.has(
      definition.references.registry
    )
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code: 'LIFECYCLE_AUDIT_REGISTRY_REFERENCE_NOT_FOUND',
        severity: 'error',
        category: 'registry',
        path: 'references.registry',
        message:
          'Il riferimento Registry dichiarato non risulta disponibile nel contesto ricevuto.',
      })
    );
  }
}

/**
 * Verifica la coerenza dichiarata con la Governance Lifecycle.
 */
function evaluateGovernanceConsistency({
  definition,
  context,
  findings,
  configuration,
}) {
  const validation = configuration.validation;
  const consistency = configuration.consistency;

  if (
    validation.requireGovernanceReference &&
    !definition.references.governance
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_GOVERNANCE_REFERENCE_MISSING',
        severity: 'error',
        category: 'governance',
        path: 'references.governance',
        message:
          'La definizione Lifecycle non dichiara un riferimento alla Governance.',
      })
    );
  }

  if (!consistency.requireGovernanceAlignment) {
    return;
  }

  if (!context.governance.available) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_GOVERNANCE_CONTEXT_UNAVAILABLE',
        severity: 'observation',
        category: 'governance',
        path: 'context.governance',
        message:
          'Il contesto Governance non è disponibile per la verifica dichiarativa di coerenza.',
      })
    );

    return;
  }

  if (
    definition.references.governance &&
    context.governance.referenceIds.size > 0 &&
    !context.governance.referenceIds.has(
      definition.references.governance
    )
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_GOVERNANCE_REFERENCE_NOT_FOUND',
        severity: 'error',
        category: 'governance',
        path: 'references.governance',
        message:
          'Il riferimento Governance dichiarato non risulta disponibile nel contesto ricevuto.',
      })
    );
  }

  if (consistency.requireAuditOwnerGovernanceAlignment) {
    const governanceOwnerIds = context.governance.ownerIds;

    definition.audit.responsibilities.forEach(
      (responsibility, index) => {
        if (
          responsibility.ownerReference &&
          governanceOwnerIds.size > 0 &&
          !governanceOwnerIds.has(responsibility.ownerReference)
        ) {
          findings.push(
            createFinding({
              definitionId: definition.id,
              code:
                'LIFECYCLE_AUDIT_OWNER_GOVERNANCE_MISMATCH',
              severity: 'error',
              category: 'governance',
              path: `audit.responsibilities[${index}].ownerReference`,
              message:
                'L’owner di audit dichiarato non risulta allineato con la Governance ricevuta.',
            })
          );
        }
      }
    );
  }

  if (consistency.requireAuditAuthorityGovernanceAlignment) {
    const governanceAuthorityIds =
      context.governance.authorityIds;

    definition.audit.responsibilities.forEach(
      (responsibility, index) => {
        if (
          responsibility.authorityReference &&
          governanceAuthorityIds.size > 0 &&
          !governanceAuthorityIds.has(
            responsibility.authorityReference
          )
        ) {
          findings.push(
            createFinding({
              definitionId: definition.id,
              code:
                'LIFECYCLE_AUDIT_AUTHORITY_GOVERNANCE_MISMATCH',
              severity: 'error',
              category: 'governance',
              path: `audit.responsibilities[${index}].authorityReference`,
              message:
                'L’autorità di audit dichiarata non risulta allineata con la Governance ricevuta.',
            })
          );
        }
      }
    );
  }

  if (consistency.requireAuditPolicyGovernanceAlignment) {
    const governancePolicyIds = context.governance.policyIds;

    definition.audit.policyReferences.forEach(
      (policyReference, index) => {
        if (
          policyReference.id &&
          governancePolicyIds.size > 0 &&
          !governancePolicyIds.has(policyReference.id)
        ) {
          findings.push(
            createFinding({
              definitionId: definition.id,
              code:
                'LIFECYCLE_AUDIT_POLICY_GOVERNANCE_MISMATCH',
              severity: 'warning',
              category: 'governance',
              path: `audit.policyReferences[${index}].id`,
              message:
                'Una policy di audit dichiarata non risulta allineata con la Governance ricevuta.',
            })
          );
        }
      }
    );
  }
}

/**
 * Verifica la coerenza dichiarata con la Compliance Lifecycle.
 */
function evaluateComplianceConsistency({
  definition,
  context,
  findings,
  configuration,
}) {
  const validation = configuration.validation;
  const consistency = configuration.consistency;

  if (
    validation.requireComplianceReference &&
    !definition.references.compliance
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLIANCE_REFERENCE_MISSING',
        severity: 'error',
        category: 'compliance',
        path: 'references.compliance',
        message:
          'La definizione Lifecycle non dichiara un riferimento alla Compliance.',
      })
    );
  }

  if (!consistency.requireComplianceAlignment) {
    return;
  }

  if (!context.compliance.available) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLIANCE_CONTEXT_UNAVAILABLE',
        severity: 'observation',
        category: 'compliance',
        path: 'context.compliance',
        message:
          'Il contesto Compliance non è disponibile per la verifica dichiarativa di coerenza.',
      })
    );

    return;
  }

  if (
    definition.references.compliance &&
    context.compliance.referenceIds.size > 0 &&
    !context.compliance.referenceIds.has(
      definition.references.compliance
    )
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLIANCE_REFERENCE_NOT_FOUND',
        severity: 'error',
        category: 'compliance',
        path: 'references.compliance',
        message:
          'Il riferimento Compliance dichiarato non risulta disponibile nel contesto ricevuto.',
      })
    );
  }

  if (consistency.requireAuditRequirementComplianceAlignment) {
    const complianceRequirementIds =
      context.compliance.requirementIds;

    definition.audit.requirements.forEach(
      (requirement, index) => {
        const complianceReference =
          requirement.complianceReference || requirement.id;

        if (
          complianceReference &&
          complianceRequirementIds.size > 0 &&
          !complianceRequirementIds.has(complianceReference)
        ) {
          findings.push(
            createFinding({
              definitionId: definition.id,
              code:
                'LIFECYCLE_AUDIT_REQUIREMENT_COMPLIANCE_MISMATCH',
              severity: 'warning',
              category: 'compliance',
              path: `audit.requirements[${index}]`,
              message:
                'Un requisito di audit non risulta allineato con i requisiti Compliance ricevuti.',
            })
          );
        }
      }
    );
  }

  if (consistency.requireAuditEvidenceComplianceAlignment) {
    const complianceEvidenceIds = context.compliance.evidenceIds;

    definition.audit.evidence.forEach((evidence, index) => {
      if (
        evidence.id &&
        complianceEvidenceIds.size > 0 &&
        !complianceEvidenceIds.has(evidence.id)
      ) {
        findings.push(
          createFinding({
            definitionId: definition.id,
            code:
              'LIFECYCLE_AUDIT_EVIDENCE_COMPLIANCE_MISMATCH',
            severity: 'warning',
            category: 'compliance',
            path: `audit.evidence[${index}].id`,
            message:
              'Un’evidenza di audit non risulta allineata con le evidenze Compliance ricevute.',
          })
        );
      }
    });
  }
}

/**
 * Verifica coerenze interne tra stato Lifecycle e stato Audit.
 */
function evaluateLifecycleAuditConsistency({
  definition,
  findings,
  configuration,
}) {
  const consistency = configuration.consistency;
  const auditStatus = definition.audit.status;

  if (!consistency.requireLifecycleAlignment) {
    return;
  }

  const completedStatuses = new Set([
    'completed',
    'reviewed',
    'approved',
    'conditionally-approved',
    'closed',
  ]);

  const approvedStatuses = new Set([
    'approved',
    'conditionally-approved',
    'closed',
  ]);

  if (
    consistency.requireCompletedAuditEvidence &&
    completedStatuses.has(auditStatus) &&
    definition.audit.evidence.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLETED_WITHOUT_EVIDENCE',
        severity: 'error',
        category: 'consistency',
        path: 'audit.evidence',
        message:
          'Lo stato di audit è conclusivo, ma non sono dichiarate evidenze.',
      })
    );
  }

  if (
    consistency.requireCompletedAuditTrail &&
    completedStatuses.has(auditStatus) &&
    definition.audit.trail.length === 0
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLETED_WITHOUT_TRAIL',
        severity: 'error',
        category: 'consistency',
        path: 'audit.trail',
        message:
          'Lo stato di audit è conclusivo, ma non è dichiarato alcun audit trail.',
      })
    );
  }

  if (
    consistency.requireCompletedAuditPeriod &&
    completedStatuses.has(auditStatus) &&
    !definition.audit.review.period.start &&
    !definition.audit.review.period.end &&
    !definition.audit.review.period.reference
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLETED_WITHOUT_PERIOD',
        severity: 'error',
        category: 'consistency',
        path: 'audit.review.period',
        message:
          'Lo stato di audit è conclusivo, ma non è dichiarato il periodo di riferimento.',
      })
    );
  }

  if (
    consistency.requireCompletedAuditFindingsDeclaration &&
    completedStatuses.has(auditStatus) &&
    !definition.audit.findingsDeclared
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLETED_WITHOUT_FINDINGS_DECLARATION',
        severity: 'error',
        category: 'consistency',
        path: 'audit.findings',
        message:
          'Lo stato di audit è conclusivo, ma manca la dichiarazione esplicita dei findings.',
      })
    );
  }

  const hasOpenCriticalFindings = definition.audit.findings.some(
    (finding) =>
      finding.severity === 'critical' &&
      !['resolved', 'verified', 'closed', 'waived'].includes(
        finding.status
      )
  );

  if (
    !consistency.permitOpenCriticalFindingsForApprovedStatus &&
    approvedStatuses.has(auditStatus) &&
    hasOpenCriticalFindings
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_APPROVED_WITH_OPEN_CRITICAL_FINDINGS',
        severity: 'error',
        category: 'consistency',
        path: 'audit.findings',
        message:
          'Lo stato di audit è approvato, ma risultano findings critici ancora aperti.',
      })
    );
  }

  const hasExpiredEvidence = definition.audit.evidence.some(
    (evidence) => evidence.retention.status === 'expired'
  );

  if (
    !consistency.permitExpiredEvidenceForCompletedStatus &&
    completedStatuses.has(auditStatus) &&
    hasExpiredEvidence
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLETED_WITH_EXPIRED_EVIDENCE',
        severity: 'error',
        category: 'consistency',
        path: 'audit.evidence',
        message:
          'Lo stato di audit è conclusivo, ma almeno un’evidenza risulta scaduta.',
      })
    );
  }

  const hasCompromisedEvidence = definition.audit.evidence.some(
    (evidence) => evidence.integrity.status === 'compromised'
  );

  if (
    !consistency.permitCompromisedEvidenceForCompletedStatus &&
    completedStatuses.has(auditStatus) &&
    hasCompromisedEvidence
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLETED_WITH_COMPROMISED_EVIDENCE',
        severity: 'error',
        category: 'consistency',
        path: 'audit.evidence',
        message:
          'Lo stato di audit è conclusivo, ma almeno un’evidenza presenta integrità compromessa.',
      })
    );
  }

  const hasIncompleteEvidence = definition.audit.evidence.some(
    (evidence) => evidence.completeness.status === 'incomplete'
  );

  if (
    !consistency.permitIncompleteEvidenceForCompletedStatus &&
    completedStatuses.has(auditStatus) &&
    hasIncompleteEvidence
  ) {
    findings.push(
      createFinding({
        definitionId: definition.id,
        code:
          'LIFECYCLE_AUDIT_COMPLETED_WITH_INCOMPLETE_EVIDENCE',
        severity: 'error',
        category: 'consistency',
        path: 'audit.evidence',
        message:
          'Lo stato di audit è conclusivo, ma almeno un’evidenza risulta incompleta.',
      })
    );
  }
}

/**
 * Normalizza l'input senza modificarlo.
 */
function normalizeInput(input) {
  const safeInput = isPlainObject(input) ? input : {};

  const definitions =
    firstArray(
      safeInput.definitions,
      safeInput.lifecycleDefinitions,
      safeInput.items,
      safeInput.entries,
      safeInput.registry?.definitions,
      safeInput.registry?.entries,
      safeInput.registry?.items,
      safeInput.payload?.definitions,
      safeInput.payload?.lifecycleDefinitions
    ) || [];

  return {
    definitions,
    registry:
      safeInput.registryContext ||
      safeInput.registry ||
      safeInput.context?.registry ||
      {},
    governance:
      safeInput.governanceContext ||
      safeInput.governance ||
      safeInput.context?.governance ||
      {},
    compliance:
      safeInput.complianceContext ||
      safeInput.compliance ||
      safeInput.context?.compliance ||
      {},
    audit:
      safeInput.auditContext ||
      safeInput.context?.audit ||
      {},
  };
}

/**
 * Normalizza e ordina deterministicamente le definizioni Lifecycle.
 */
function normalizeDefinitions(definitions) {
  return definitions
    .map((definition, index) =>
      normalizeLifecycleDefinition(definition, index)
    )
    .sort(compareDefinitions);
}

/**
 * Normalizza una definizione Lifecycle.
 */
function normalizeLifecycleDefinition(definition, index) {
  const source = isPlainObject(definition) ? definition : {};
  const metadata = isPlainObject(source.metadata)
    ? source.metadata
    : {};

  const auditSource = resolveAuditSource(source, metadata);

  const normalized = {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.definitionId,
        source.lifecycleId,
        metadata.id
      )
    ),
    type: normalizeToken(
      firstDefined(
        source.type,
        source.definitionType,
        source.lifecycleType,
        metadata.type,
        'unknown'
      )
    ),
    status: normalizeToken(
      firstDefined(
        source.status,
        source.lifecycleStatus,
        metadata.status,
        'unknown'
      )
    ),
    version: normalizeText(
      firstDefined(source.version, metadata.version)
    ),
    name: normalizeText(
      firstDefined(
        source.name,
        source.title,
        metadata.name,
        metadata.title
      )
    ),
    description: normalizeText(
      firstDefined(source.description, metadata.description)
    ),
    lifecyclePhase: normalizeToken(
      firstDefined(
        source.lifecyclePhase,
        source.phase,
        metadata.lifecyclePhase,
        metadata.phase
      )
    ),
    sourceIndex: index,

    references: {
      registry: normalizeIdentifier(
        firstDefined(
          source.registryReference,
          source.references?.registry,
          metadata.registryReference,
          auditSource.registryReference
        )
      ),
      governance: normalizeIdentifier(
        firstDefined(
          source.governanceReference,
          source.references?.governance,
          metadata.governanceReference,
          auditSource.governanceReference
        )
      ),
      compliance: normalizeIdentifier(
        firstDefined(
          source.complianceReference,
          source.references?.compliance,
          metadata.complianceReference,
          auditSource.complianceReference
        )
      ),
      audit: normalizeIdentifier(
        firstDefined(
          source.auditReference,
          source.references?.audit,
          metadata.auditReference,
          auditSource.reference
        )
      ),
    },

    audit: normalizeAuditMetadata(auditSource),
  };

  return deepFreeze(normalized);
}

/**
 * Individua i metadata Audit nelle strutture di input supportate.
 */
function resolveAuditSource(source, metadata) {
  const candidates = [
    source.audit,
    source.auditMetadata,
    source.auditability,
    metadata.audit,
    metadata.auditMetadata,
    metadata.auditability,
    source.controls?.audit,
    source.lifecycle?.audit,
  ];

  const auditSource = candidates.find(isPlainObject);

  return auditSource || {};
}

/**
 * Normalizza i metadata Audit.
 */
function normalizeAuditMetadata(auditSource) {
  const source = isPlainObject(auditSource) ? auditSource : {};

  const rawFindings = firstArray(
    source.findings,
    source.observations,
    source.auditFindings
  );

  const rawExceptions = firstArray(
    source.exceptions,
    source.exemptions,
    source.waivers,
    source.derogations
  );

  return deepFreeze({
    declared: Object.keys(source).length > 0,
    status: normalizeToken(
      firstDefined(source.status, source.auditStatus)
    ),
    type: normalizeToken(
      firstDefined(source.type, source.auditType)
    ),
    reference: normalizeIdentifier(
      firstDefined(source.id, source.reference, source.auditId)
    ),

    policyReferences: normalizeReferenceArray(
      firstArray(
        source.policyReferences,
        source.policies,
        source.auditPolicies
      )
    ),

    frameworkReferences: normalizeReferenceArray(
      firstArray(
        source.frameworkReferences,
        source.frameworks,
        source.standards,
        source.auditFrameworks
      )
    ),

    requirements: normalizeRequirements(
      firstArray(
        source.requirements,
        source.auditRequirements,
        source.applicableRequirements
      )
    ),

    trail: normalizeAuditTrails(
      firstArray(
        source.trail,
        source.trails,
        source.auditTrail,
        source.auditTrails
      )
    ),

    events: normalizeAuditableEvents(
      firstArray(
        source.events,
        source.auditableEvents,
        source.auditEvents
      )
    ),

    records: normalizeAuditableRecords(
      firstArray(
        source.records,
        source.auditableRecords,
        source.auditRecords
      )
    ),

    evidence: normalizeEvidence(
      firstArray(
        source.evidence,
        source.evidences,
        source.auditEvidence,
        source.evidenceItems
      )
    ),

    responsibilities: normalizeResponsibilities(
      firstArray(
        source.responsibilities,
        source.auditResponsibilities,
        source.roles,
        source.owners
      )
    ),

    review: normalizeReview(
      firstDefined(
        source.review,
        source.reviewSchedule,
        source.auditSchedule,
        {}
      )
    ),

    findingsDeclared:
      rawFindings !== undefined ||
      source.findingsDeclared === true ||
      source.noFindings === true,

    findings: normalizeDeclaredFindings(rawFindings || []),

    exceptionsDeclared:
      rawExceptions !== undefined ||
      source.exceptionsDeclared === true ||
      source.noExceptions === true,

    exceptions: normalizeExceptions(rawExceptions || []),

    traceability: normalizeTraceability(
      firstDefined(
        source.traceability,
        source.auditTraceability,
        {}
      )
    ),
  });
}

function normalizeReferenceArray(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        const identifier = normalizeIdentifier(value);

        return {
          id: identifier,
          type: '',
          version: '',
          status: '',
          sourceReference: '',
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(
            source.id,
            source.reference,
            source.policyId,
            source.frameworkId,
            source.standardId
          )
        ),
        type: normalizeToken(source.type),
        version: normalizeText(source.version),
        status: normalizeToken(source.status),
        sourceReference: normalizeIdentifier(
          firstDefined(
            source.sourceReference,
            source.source,
            source.uri
          )
        ),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeRequirements(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          description: '',
          status: '',
          sourceReference: '',
          complianceReference: '',
          lifecyclePhases: [],
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(
            source.id,
            source.requirementId,
            source.reference
          )
        ),
        description: normalizeText(
          firstDefined(source.description, source.name)
        ),
        status: normalizeToken(source.status),
        sourceReference: normalizeIdentifier(
          firstDefined(
            source.sourceReference,
            source.source,
            source.policyReference,
            source.frameworkReference
          )
        ),
        complianceReference: normalizeIdentifier(
          firstDefined(
            source.complianceReference,
            source.complianceRequirementId
          )
        ),
        lifecyclePhases: normalizeTokenArray(
          firstArray(
            source.lifecyclePhases,
            source.phases,
            source.applicablePhases
          )
        ),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeAuditTrails(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          type: '',
          sourceReference: '',
          retentionReference: '',
          retentionPeriod: '',
          immutable: null,
          complete: null,
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(source.id, source.trailId, source.reference)
        ),
        type: normalizeToken(source.type),
        sourceReference: normalizeIdentifier(
          firstDefined(
            source.sourceReference,
            source.source,
            source.logReference
          )
        ),
        retentionReference: normalizeIdentifier(
          firstDefined(
            source.retentionReference,
            source.retentionPolicyReference
          )
        ),
        retentionPeriod: normalizeText(
          firstDefined(
            source.retentionPeriod,
            source.retention
          )
        ),
        immutable: normalizeNullableBoolean(
          firstDefined(source.immutable, source.tamperProof)
        ),
        complete: normalizeNullableBoolean(source.complete),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeAuditableEvents(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          type: '',
          lifecyclePhase: '',
          sourceReference: '',
          recordReference: '',
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(source.id, source.eventId, source.reference)
        ),
        type: normalizeToken(
          firstDefined(source.type, source.eventType)
        ),
        lifecyclePhase: normalizeToken(
          firstDefined(
            source.lifecyclePhase,
            source.phase
          )
        ),
        sourceReference: normalizeIdentifier(
          firstDefined(
            source.sourceReference,
            source.source
          )
        ),
        recordReference: normalizeIdentifier(
          firstDefined(
            source.recordReference,
            source.auditRecordReference
          )
        ),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeAuditableRecords(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          type: '',
          sourceReference: '',
          retentionReference: '',
          retentionPeriod: '',
          evidenceReferences: [],
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(source.id, source.recordId, source.reference)
        ),
        type: normalizeToken(
          firstDefined(source.type, source.recordType)
        ),
        sourceReference: normalizeIdentifier(
          firstDefined(
            source.sourceReference,
            source.source
          )
        ),
        retentionReference: normalizeIdentifier(
          firstDefined(
            source.retentionReference,
            source.retentionPolicyReference
          )
        ),
        retentionPeriod: normalizeText(
          firstDefined(
            source.retentionPeriod,
            source.retention
          )
        ),
        evidenceReferences: normalizeIdentifierArray(
          firstArray(
            source.evidenceReferences,
            source.evidenceIds
          )
        ),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeEvidence(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          type: '',
          description: '',
          sources: [],
          integrity: {
            status: '',
            method: '',
            reference: '',
          },
          completeness: {
            status: '',
            reference: '',
          },
          retention: {
            status: '',
            period: '',
            policyReference: '',
          },
        };
      }

      const source = isPlainObject(value) ? value : {};
      const integrity = isPlainObject(source.integrity)
        ? source.integrity
        : {};
      const completeness = isPlainObject(source.completeness)
        ? source.completeness
        : {};
      const retention = isPlainObject(source.retention)
        ? source.retention
        : {};

      return {
        id: normalizeIdentifier(
          firstDefined(
            source.id,
            source.evidenceId,
            source.reference
          )
        ),
        type: normalizeToken(
          firstDefined(source.type, source.evidenceType)
        ),
        description: normalizeText(
          firstDefined(source.description, source.name)
        ),
        sources: normalizeReferenceArray(
          firstArray(
            source.sources,
            source.sourceReferences,
            source.evidenceSources
          )
        ),
        integrity: {
          status: normalizeToken(
            firstDefined(
              integrity.status,
              source.integrityStatus
            )
          ),
          method: normalizeToken(
            firstDefined(
              integrity.method,
              source.integrityMethod
            )
          ),
          reference: normalizeIdentifier(
            firstDefined(
              integrity.reference,
              source.integrityReference,
              source.hashReference
            )
          ),
        },
        completeness: {
          status: normalizeToken(
            firstDefined(
              completeness.status,
              source.completenessStatus
            )
          ),
          reference: normalizeIdentifier(
            firstDefined(
              completeness.reference,
              source.completenessReference
            )
          ),
        },
        retention: {
          status: normalizeToken(
            firstDefined(
              retention.status,
              source.retentionStatus
            )
          ),
          period: normalizeText(
            firstDefined(
              retention.period,
              source.retentionPeriod
            )
          ),
          policyReference: normalizeIdentifier(
            firstDefined(
              retention.policyReference,
              source.retentionPolicyReference
            )
          ),
        },
      };
    })
    .sort(compareByIdentifier);
}

function normalizeResponsibilities(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          role: '',
          ownerReference: normalizeIdentifier(value),
          authorityReference: '',
          independenceDeclared: null,
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(
            source.id,
            source.responsibilityId,
            source.reference
          )
        ),
        role: normalizeToken(
          firstDefined(source.role, source.type)
        ),
        ownerReference: normalizeIdentifier(
          firstDefined(
            source.ownerReference,
            source.ownerId,
            source.owner
          )
        ),
        authorityReference: normalizeIdentifier(
          firstDefined(
            source.authorityReference,
            source.authorityId,
            source.authority
          )
        ),
        independenceDeclared: normalizeNullableBoolean(
          firstDefined(
            source.independenceDeclared,
            source.independent
          )
        ),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeReview(value) {
  const source = isPlainObject(value) ? value : {};
  const period = isPlainObject(source.period)
    ? source.period
    : {};

  return {
    frequency: normalizeToken(
      firstDefined(
        source.frequency,
        source.reviewFrequency,
        source.cadence
      )
    ),
    period: {
      start: normalizeText(
        firstDefined(
          period.start,
          source.periodStart,
          source.start
        )
      ),
      end: normalizeText(
        firstDefined(
          period.end,
          source.periodEnd,
          source.end
        )
      ),
      reference: normalizeIdentifier(
        firstDefined(
          period.reference,
          source.periodReference
        )
      ),
    },
    lastReview: normalizeText(
      firstDefined(
        source.lastReview,
        source.lastReviewedAt
      )
    ),
    nextReview: normalizeText(
      firstDefined(
        source.nextReview,
        source.nextReviewAt
      )
    ),
    reviewerReference: normalizeIdentifier(
      firstDefined(
        source.reviewerReference,
        source.reviewerId,
        source.reviewer
      )
    ),
  };
}

function normalizeDeclaredFindings(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          severity: '',
          status: '',
          description: '',
          observation: '',
          requirementReference: '',
          evidenceReferences: [],
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(source.id, source.findingId, source.reference)
        ),
        severity: normalizeToken(source.severity),
        status: normalizeToken(source.status),
        description: normalizeText(
          firstDefined(source.description, source.title)
        ),
        observation: normalizeText(source.observation),
        requirementReference: normalizeIdentifier(
          firstDefined(
            source.requirementReference,
            source.requirementId
          )
        ),
        evidenceReferences: normalizeIdentifierArray(
          firstArray(
            source.evidenceReferences,
            source.evidenceIds
          )
        ),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeExceptions(values) {
  return normalizeArray(values)
    .map((value) => {
      if (isPrimitive(value)) {
        return {
          id: normalizeIdentifier(value),
          type: '',
          reason: '',
          status: '',
          authorityReference: '',
          expiration: '',
          validityReference: '',
        };
      }

      const source = isPlainObject(value) ? value : {};

      return {
        id: normalizeIdentifier(
          firstDefined(
            source.id,
            source.exceptionId,
            source.exemptionId,
            source.waiverId,
            source.reference
          )
        ),
        type: normalizeToken(source.type),
        reason: normalizeText(
          firstDefined(
            source.reason,
            source.justification,
            source.description
          )
        ),
        status: normalizeToken(source.status),
        authorityReference: normalizeIdentifier(
          firstDefined(
            source.authorityReference,
            source.authorityId,
            source.approvedBy
          )
        ),
        expiration: normalizeText(
          firstDefined(
            source.expiration,
            source.expiresAt,
            source.validUntil
          )
        ),
        validityReference: normalizeIdentifier(
          firstDefined(
            source.validityReference,
            source.approvalReference
          )
        ),
      };
    })
    .sort(compareByIdentifier);
}

function normalizeTraceability(value) {
  const source = isPlainObject(value) ? value : {};

  return {
    correlationId: normalizeIdentifier(
      firstDefined(
        source.correlationId,
        source.traceId,
        source.transactionId
      )
    ),
    sourceReference: normalizeIdentifier(
      firstDefined(
        source.sourceReference,
        source.originReference,
        source.source
      )
    ),
    changeReference: normalizeIdentifier(
      firstDefined(
        source.changeReference,
        source.changeId,
        source.revisionReference
      )
    ),
    lineageReferences: normalizeIdentifierArray(
      firstArray(
        source.lineageReferences,
        source.lineage,
        source.parentReferences
      )
    ),
  };
}

/**
 * Costruisce il contesto dichiarativo Registry/Governance/Compliance/Audit.
 */
function buildEvaluationContext(input) {
  return {
    registry: buildRegistryContext(input.registry),
    governance: buildGovernanceContext(input.governance),
    compliance: buildComplianceContext(input.compliance),
    audit: buildAuditContext(input.audit),
  };
}

function buildRegistryContext(value) {
  const source = isPlainObject(value) ? value : {};
  const definitions =
    firstArray(
      source.definitions,
      source.entries,
      source.items,
      source.registry
    ) || [];

  const referenceIds = collectIdentifiers([
    source.id,
    source.reference,
    source.registryId,
    ...normalizeArray(source.references),
  ]);

  const definitionIds = collectIdentifiers(
    definitions.map((item) =>
      isPlainObject(item)
        ? firstDefined(
            item.id,
            item.definitionId,
            item.lifecycleId
          )
        : item
    )
  );

  return {
    available: Object.keys(source).length > 0,
    referenceIds,
    definitionIds,
  };
}

function buildGovernanceContext(value) {
  const source = isPlainObject(value) ? value : {};

  return {
    available: Object.keys(source).length > 0,

    referenceIds: collectIdentifiers([
      source.id,
      source.reference,
      source.governanceId,
      ...normalizeArray(source.references),
    ]),

    ownerIds: collectIdentifiers([
      ...normalizeArray(source.owners),
      ...normalizeArray(source.ownerReferences),
      ...normalizeArray(source.accountabilities),
      ...extractFieldValues(
        source.responsibilities,
        ['ownerReference', 'ownerId', 'id']
      ),
    ]),

    authorityIds: collectIdentifiers([
      ...normalizeArray(source.authorities),
      ...normalizeArray(source.authorityReferences),
      ...extractFieldValues(
        source.decisionAuthorities,
        ['authorityReference', 'authorityId', 'id']
      ),
    ]),

    policyIds: collectIdentifiers([
      ...normalizeArray(source.policies),
      ...normalizeArray(source.policyReferences),
      ...extractFieldValues(
        source.controls,
        ['policyReference', 'policyId', 'id']
      ),
    ]),
  };
}

function buildComplianceContext(value) {
  const source = isPlainObject(value) ? value : {};

  return {
    available: Object.keys(source).length > 0,

    referenceIds: collectIdentifiers([
      source.id,
      source.reference,
      source.complianceId,
      ...normalizeArray(source.references),
    ]),

    requirementIds: collectIdentifiers([
      ...normalizeArray(source.requirements),
      ...normalizeArray(source.requirementReferences),
      ...extractFieldValues(
        source.evaluations,
        [
          'requirementReference',
          'requirementId',
          'id',
        ]
      ),
    ]),

    evidenceIds: collectIdentifiers([
      ...normalizeArray(source.evidence),
      ...normalizeArray(source.evidenceReferences),
      ...extractFieldValues(
        source.attestations,
        ['evidenceReference', 'evidenceId', 'id']
      ),
    ]),
  };
}

function buildAuditContext(value) {
  const source = isPlainObject(value) ? value : {};

  return {
    available: Object.keys(source).length > 0,
    referenceIds: collectIdentifiers([
      source.id,
      source.reference,
      source.auditId,
      ...normalizeArray(source.references),
    ]),
  };
}

/**
 * Costruisce gli indici immutabili del risultato Audit.
 */
function buildAuditIndexes(evaluations) {
  const byDefinitionId = {};
  const byAuditStatus = {};
  const byEvaluationStatus = {};
  const byFindingSeverity = {
    error: [],
    warning: [],
    observation: [],
    info: [],
  };

  evaluations.forEach((evaluation) => {
    const definitionKey =
      evaluation.definitionId || '__unidentified__';

    byDefinitionId[definitionKey] = {
      status: evaluation.status,
      score: evaluation.score,
      auditStatus: evaluation.auditStatus,
      findingCount: evaluation.findings.length,
    };

    const auditStatusKey =
      evaluation.auditStatus || 'not-declared';

    if (!byAuditStatus[auditStatusKey]) {
      byAuditStatus[auditStatusKey] = [];
    }

    byAuditStatus[auditStatusKey].push(definitionKey);

    if (!byEvaluationStatus[evaluation.status]) {
      byEvaluationStatus[evaluation.status] = [];
    }

    byEvaluationStatus[evaluation.status].push(definitionKey);

    evaluation.findings.forEach((finding) => {
      if (!byFindingSeverity[finding.severity]) {
        byFindingSeverity[finding.severity] = [];
      }

      byFindingSeverity[finding.severity].push({
        definitionId: definitionKey,
        code: finding.code,
      });
    });
  });

  sortObjectArrayValues(byAuditStatus);
  sortObjectArrayValues(byEvaluationStatus);
  sortObjectArrayValues(byFindingSeverity, compareFindingReference);

  return deepFreeze({
    byDefinitionId: sortObjectKeys(byDefinitionId),
    byAuditStatus: sortObjectKeys(byAuditStatus),
    byEvaluationStatus: sortObjectKeys(byEvaluationStatus),
    byFindingSeverity: sortObjectKeys(byFindingSeverity),
  });
}

/**
 * Costruisce il riepilogo complessivo.
 */
function buildSummary({
  definitions,
  evaluations,
  findings,
}) {
  const findingSummary = summarizeFindings(findings);

  const conformant = evaluations.filter(
    (evaluation) => evaluation.status === 'conformant'
  ).length;

  const partiallyConformant = evaluations.filter(
    (evaluation) =>
      evaluation.status === 'partially-conformant'
  ).length;

  const nonConformant = evaluations.filter(
    (evaluation) => evaluation.status === 'non-conformant'
  ).length;

  const notEvaluated = evaluations.filter(
    (evaluation) => evaluation.status === 'not-evaluated'
  ).length;

  const totalScore = evaluations.reduce(
    (sum, evaluation) => sum + evaluation.score,
    0
  );

  const averageScore =
    evaluations.length > 0
      ? roundNumber(totalScore / evaluations.length, 2)
      : 0;

  return deepFreeze({
    definitionCount: definitions.length,
    evaluatedDefinitionCount: evaluations.length,
    conformant,
    partiallyConformant,
    nonConformant,
    notEvaluated,
    auditableDefinitionCount: evaluations.filter(
      (evaluation) => evaluation.auditable
    ).length,
    averageScore,
    findingCount: findings.length,
    findings: findingSummary,
  });
}

/**
 * Costruisce la valutazione complessiva del dominio ricevuto.
 */
function buildOverallEvaluation({
  findings,
  summary,
  configuration,
}) {
  if (summary.definitionCount === 0) {
    return deepFreeze({
      status: 'not-evaluated',
      score: 0,
      conformant: false,
      auditable: false,
      reason: 'no-lifecycle-definitions',
    });
  }

  const score = calculateScore(
    findings,
    configuration.scoring
  );

  const status = determineEvaluationStatus({
    findings,
    score,
    scoringConfiguration: configuration.scoring,
  });

  return deepFreeze({
    status,
    score,
    conformant: status === 'conformant',
    auditable: status !== 'non-conformant',
    reason:
      status === 'conformant'
        ? 'auditability-requirements-satisfied'
        : status === 'partially-conformant'
          ? 'auditability-requirements-partially-satisfied'
          : 'auditability-requirements-not-satisfied',
  });
}

/**
 * Costruisce la valutazione sintetica della tracciabilità.
 */
function buildTraceabilityEvaluation(definition) {
  const declaredAttributes = [
    definition.id,
    definition.version,
    definition.references.registry,
    definition.references.governance,
    definition.references.compliance,
    definition.audit.traceability.correlationId,
    definition.audit.traceability.sourceReference,
    definition.audit.traceability.changeReference,
  ].filter(Boolean).length;

  const totalAttributes = 8;

  return deepFreeze({
    identifiable: Boolean(definition.id),
    versioned: Boolean(definition.version),
    registryReferenced: Boolean(
      definition.references.registry
    ),
    governanceReferenced: Boolean(
      definition.references.governance
    ),
    complianceReferenced: Boolean(
      definition.references.compliance
    ),
    correlationDeclared: Boolean(
      definition.audit.traceability.correlationId
    ),
    sourceDeclared: Boolean(
      definition.audit.traceability.sourceReference
    ),
    changeDeclared: Boolean(
      definition.audit.traceability.changeReference
    ),
    lineageReferenceCount:
      definition.audit.traceability.lineageReferences.length,
    coverage: roundNumber(
      (declaredAttributes / totalAttributes) * 100,
      2
    ),
  });
}

/**
 * Costruisce la valutazione sintetica dell'auditabilità.
 */
function buildAuditabilityEvaluation(definition) {
  return deepFreeze({
    auditMetadataDeclared: definition.audit.declared,
    auditStatusDeclared: Boolean(definition.audit.status),
    auditTypeDeclared: Boolean(definition.audit.type),
    policyReferenceCount:
      definition.audit.policyReferences.length,
    frameworkReferenceCount:
      definition.audit.frameworkReferences.length,
    requirementCount: definition.audit.requirements.length,
    auditTrailCount: definition.audit.trail.length,
    auditableEventCount: definition.audit.events.length,
    auditableRecordCount: definition.audit.records.length,
    evidenceCount: definition.audit.evidence.length,
    responsibilityCount:
      definition.audit.responsibilities.length,
    declaredFindingCount: definition.audit.findings.length,
    declaredExceptionCount:
      definition.audit.exceptions.length,
    findingsDeclared: definition.audit.findingsDeclared,
    exceptionsDeclared:
      definition.audit.exceptionsDeclared,
    reviewFrequencyDeclared: Boolean(
      definition.audit.review.frequency
    ),
    reviewPeriodDeclared: Boolean(
      definition.audit.review.period.start ||
        definition.audit.review.period.end ||
        definition.audit.review.period.reference
    ),
  });
}

/**
 * Crea un finding deterministico.
 */
function createFinding({
  definitionId,
  code,
  severity,
  category,
  path,
  message,
}) {
  return deepFreeze({
    id: buildFindingId({
      definitionId,
      code,
      path,
    }),
    definitionId: definitionId || '',
    code,
    severity,
    category,
    path,
    message,
  });
}

function buildFindingId({ definitionId, code, path }) {
  const seed = [
    normalizeIdentifier(definitionId) || 'unidentified',
    normalizeToken(code) || 'finding',
    normalizeToken(path) || 'root',
  ].join(':');

  return stableHash(seed);
}

/**
 * Calcola lo score senza dipendenze temporali o casuali.
 */
function calculateScore(findings, scoringConfiguration) {
  if (!scoringConfiguration.enabled) {
    return scoringConfiguration.initialScore;
  }

  const weights = scoringConfiguration.weights;

  const deduction = findings.reduce((total, finding) => {
    const findingWeight =
      typeof weights[finding.severity] === 'number'
        ? weights[finding.severity]
        : 0;

    return total + findingWeight;
  }, 0);

  return clampNumber(
    scoringConfiguration.initialScore - deduction,
    scoringConfiguration.minimumScore,
    scoringConfiguration.maximumScore
  );
}

/**
 * Determina lo stato valutativo.
 */
function determineEvaluationStatus({
  findings,
  score,
  scoringConfiguration,
}) {
  if (!Array.isArray(findings)) {
    return 'not-evaluated';
  }

  const hasErrors = findings.some(
    (finding) => finding.severity === 'error'
  );

  if (hasErrors) {
    return 'non-conformant';
  }

  if (score >= scoringConfiguration.thresholds.conformant) {
    return 'conformant';
  }

  if (
    score >=
    scoringConfiguration.thresholds.partiallyConformant
  ) {
    return 'partially-conformant';
  }

  return 'non-conformant';
}

/**
 * Riepiloga i findings per severità.
 */
function summarizeFindings(findings) {
  return deepFreeze({
    error: findings.filter(
      (finding) => finding.severity === 'error'
    ).length,
    warning: findings.filter(
      (finding) => finding.severity === 'warning'
    ).length,
    observation: findings.filter(
      (finding) => finding.severity === 'observation'
    ).length,
    info: findings.filter(
      (finding) => finding.severity === 'info'
    ).length,
  });
}

/**
 * Verifica la presenza di un metadata Audit richiesto.
 */
function hasRequiredAuditMetadata(audit, metadataName) {
  const value = audit[metadataName];

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.values(value).some((entry) => {
      if (Array.isArray(entry)) {
        return entry.length > 0;
      }

      return entry !== '' && entry !== null && entry !== undefined;
    });
  }

  return value !== '' && value !== null && value !== undefined;
}

/**
 * Merge immutabile e deterministico della configurazione.
 */
function mergeConfiguration(base, override) {
  if (!isPlainObject(override)) {
    return cloneValue(base);
  }

  const output = {};

  const keys = Array.from(
    new Set([
      ...Object.keys(base || {}),
      ...Object.keys(override || {}),
    ])
  ).sort(compareStrings);

  keys.forEach((key) => {
    const baseValue = base?.[key];
    const overrideValue = override?.[key];

    if (
      isPlainObject(baseValue) &&
      isPlainObject(overrideValue)
    ) {
      output[key] = mergeConfiguration(
        baseValue,
        overrideValue
      );

      return;
    }

    if (overrideValue !== undefined) {
      output[key] = cloneValue(overrideValue);

      return;
    }

    output[key] = cloneValue(baseValue);
  });

  return output;
}

/**
 * Deep clone per strutture dichiarative supportate.
 */
function cloneValue(value) {
  if (Array.isArray(value)) {
    return value.map(cloneValue);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort(compareStrings)
      .reduce((output, key) => {
        output[key] = cloneValue(value[key]);
        return output;
      }, {});
  }

  return value;
}

/**
 * Deep freeze ricorsivo.
 */
function deepFreeze(value) {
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
}

function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function isPrimitive(value) {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function firstDefined(...values) {
  return values.find(
    (value) => value !== undefined && value !== null
  );
}

function firstArray(...values) {
  return values.find(Array.isArray);
}

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeText(value) {
  if (value === undefined || value === null) {
    return '';
  }

  return String(value).trim();
}

function normalizeIdentifier(value) {
  return normalizeText(value);
}

function normalizeToken(value) {
  return normalizeText(value)
    .toLowerCase()
    .replace(/[_\s]+/g, '-')
    .replace(/-+/g, '-');
}

function normalizeNullableBoolean(value) {
  if (value === true || value === false) {
    return value;
  }

  return null;
}

function normalizeIdentifierArray(values) {
  return Array.from(
    new Set(
      normalizeArray(values)
        .map((value) => {
          if (isPlainObject(value)) {
            return normalizeIdentifier(
              firstDefined(
                value.id,
                value.reference,
                value.value
              )
            );
          }

          return normalizeIdentifier(value);
        })
        .filter(Boolean)
    )
  ).sort(compareStrings);
}

function normalizeTokenArray(values) {
  return Array.from(
    new Set(
      normalizeArray(values)
        .map(normalizeToken)
        .filter(Boolean)
    )
  ).sort(compareStrings);
}

function collectIdentifiers(values) {
  return new Set(
    normalizeArray(values)
      .flatMap((value) => {
        if (Array.isArray(value)) {
          return value;
        }

        return [value];
      })
      .map((value) => {
        if (isPlainObject(value)) {
          return normalizeIdentifier(
            firstDefined(
              value.id,
              value.reference,
              value.value,
              value.ownerReference,
              value.authorityReference
            )
          );
        }

        return normalizeIdentifier(value);
      })
      .filter(Boolean)
      .sort(compareStrings)
  );
}

function extractFieldValues(values, fields) {
  return normalizeArray(values).flatMap((value) => {
    if (!isPlainObject(value)) {
      return [value];
    }

    return fields
      .map((field) => value[field])
      .filter(
        (fieldValue) =>
          fieldValue !== undefined && fieldValue !== null
      );
  });
}

function hasDuplicateIdentifiers(values) {
  const identifiers = normalizeArray(values)
    .map((value) => normalizeIdentifier(value?.id))
    .filter(Boolean);

  return new Set(identifiers).size !== identifiers.length;
}

function includesNormalized(values, candidate) {
  const normalizedCandidate = normalizeToken(candidate);

  return normalizeArray(values)
    .map(normalizeToken)
    .includes(normalizedCandidate);
}

function compareDefinitions(left, right) {
  return (
    compareStrings(left.id, right.id) ||
    compareStrings(left.type, right.type) ||
    compareStrings(left.status, right.status) ||
    left.sourceIndex - right.sourceIndex
  );
}

function compareByIdentifier(left, right) {
  return (
    compareStrings(left.id, right.id) ||
    compareStrings(
      stableSerialize(left),
      stableSerialize(right)
    )
  );
}

function compareFindingReference(left, right) {
  return (
    compareStrings(left.definitionId, right.definitionId) ||
    compareStrings(left.code, right.code)
  );
}

function sortFindings(findings) {
  const severityOrder = {
    error: 0,
    warning: 1,
    observation: 2,
    info: 3,
  };

  return [...findings].sort((left, right) => {
    return (
      (severityOrder[left.severity] ?? 99) -
        (severityOrder[right.severity] ?? 99) ||
      compareStrings(left.definitionId, right.definitionId) ||
      compareStrings(left.category, right.category) ||
      compareStrings(left.code, right.code) ||
      compareStrings(left.path, right.path) ||
      compareStrings(left.id, right.id)
    );
  });
}

function compareStrings(left, right) {
  return String(left ?? '').localeCompare(
    String(right ?? ''),
    'en',
    {
      sensitivity: 'base',
      numeric: true,
    }
  );
}

function compareDeterministicValues(left, right) {
  return compareStrings(
    normalizeText(left),
    normalizeText(right)
  );
}

function sortObjectKeys(value) {
  return Object.keys(value)
    .sort(compareStrings)
    .reduce((output, key) => {
      output[key] = value[key];
      return output;
    }, {});
}

function sortObjectArrayValues(
  value,
  comparator = compareStrings
) {
  Object.keys(value).forEach((key) => {
    if (Array.isArray(value[key])) {
      value[key].sort(comparator);
    }
  });
}

function stableSerialize(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(',')}]`;
  }

  if (isPlainObject(value)) {
    const entries = Object.keys(value)
      .sort(compareStrings)
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableSerialize(value[key])}`
      );

    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value);
}

/**
 * Hash deterministico FNV-1a a 32 bit.
 */
function stableHash(value) {
  const text = String(value);
  let hash = 0x811c9dc5;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);

    hash =
      (hash +
        ((hash << 1) +
          (hash << 4) +
          (hash << 7) +
          (hash << 8) +
          (hash << 24))) >>>
      0;
  }

  return `audit-${hash.toString(16).padStart(8, '0')}`;
}

function toCodeToken(value) {
  return normalizeText(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

function clampNumber(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

function roundNumber(value, decimalPlaces) {
  const factor = 10 ** decimalPlaces;
  return Math.round(value * factor) / factor;
}