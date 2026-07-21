/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline Lifecycle Privacy Stage
 *
 * Responsabilità:
 * - valutare dichiarativamente i metadata e i requisiti privacy associati
 *   alle definizioni Lifecycle;
 * - normalizzare le dichiarazioni privacy in un registro canonico;
 * - verificare la coerenza con Registry, Governance, Compliance, Audit,
 *   Risk e Security;
 * - produrre valutazioni, indici, findings, summary ed evaluation
 *   deterministici e immutabili.
 *
 * Vincoli architetturali:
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
 * - risk-aware;
 * - security-aware;
 * - privacy-aware;
 * - nessun accesso al Kernel;
 * - nessuna orchestrazione della pipeline;
 * - nessuna importazione da altri domini;
 * - nessuna operazione runtime sui dati personali.
 */

const DEFAULT_CONFIGURATION = Object.freeze({
  stageId: "enterprise.pipeline.lifecycle.privacy",
  stageType: "lifecycle-privacy",
  stageVersion: "1.0.0",

  strict: true,
  requirePrivacyMetadata: true,
  requirePrivacyStatus: true,
  requirePrivacyOwner: true,
  requireDataClassification: true,
  requireDataSubjectCategories: true,
  requirePurposes: true,
  requireLegalBases: true,
  requireProcessingActivities: true,
  requireRecordsOfProcessing: true,
  requireRetentionRules: true,
  requireDataSubjectRights: true,
  requirePrivacyByDesign: true,
  requirePrivacyByDefault: true,
  requirePrivacyRiskAssessment: true,
  requireSecurityAlignment: true,

  requireConsentMetadataWhenApplicable: true,
  requireInternationalTransferSafeguards: true,
  requireThirdPartyGovernance: true,
  requireBreachManagementMetadata: true,
  requireReviewMetadata: true,

  allowUnknownReferences: false,
  allowUnclassifiedPersonalData: false,
  allowMissingLegalBasis: false,
  allowUndefinedRetention: false,
  allowExpiredAssessments: false,
  allowOpenHighPrivacyRisk: false,
  allowUnmitigatedCriticalPrivacyRisk: false,
  allowInternationalTransfersWithoutSafeguards: false,

  acceptedPrivacyStatuses: Object.freeze([
    "draft",
    "pending",
    "under-review",
    "approved",
    "active",
    "restricted",
    "suspended",
    "deprecated",
    "retired",
    "expired",
    "not-applicable"
  ]),

  acceptedDataClassifications: Object.freeze([
    "public",
    "internal",
    "confidential",
    "restricted",
    "personal",
    "sensitive-personal",
    "special-category",
    "criminal-conviction",
    "pseudonymized",
    "anonymized",
    "aggregated",
    "not-applicable"
  ]),

  acceptedLegalBases: Object.freeze([
    "consent",
    "contract",
    "legal-obligation",
    "vital-interests",
    "public-task",
    "legitimate-interests",
    "employment-law",
    "social-protection",
    "substantial-public-interest",
    "healthcare",
    "public-health",
    "archiving-research-statistics",
    "explicit-consent",
    "legal-claims",
    "not-applicable"
  ]),

  acceptedRiskLevels: Object.freeze([
    "none",
    "negligible",
    "low",
    "moderate",
    "medium",
    "high",
    "critical",
    "unknown",
    "not-assessed",
    "not-applicable"
  ]),

  acceptedReviewStatuses: Object.freeze([
    "not-required",
    "not-started",
    "planned",
    "pending",
    "in-progress",
    "completed",
    "approved",
    "rejected",
    "expired"
  ]),

  acceptedControlStatuses: Object.freeze([
    "not-applicable",
    "planned",
    "partially-implemented",
    "implemented",
    "verified",
    "ineffective",
    "suspended",
    "deprecated"
  ]),

  acceptedTransferMechanisms: Object.freeze([
    "adequacy-decision",
    "standard-contractual-clauses",
    "binding-corporate-rules",
    "approved-code-of-conduct",
    "approved-certification",
    "explicit-consent",
    "contract-necessity",
    "public-interest",
    "legal-claims",
    "vital-interests",
    "public-register",
    "limited-compelling-legitimate-interests",
    "local-processing-only",
    "not-applicable"
  ]),

  acceptedRightTypes: Object.freeze([
    "information",
    "access",
    "rectification",
    "erasure",
    "restriction",
    "portability",
    "objection",
    "withdraw-consent",
    "automated-decision-review",
    "complaint",
    "not-applicable"
  ]),

  severityWeights: Object.freeze({
    info: 0,
    low: 1,
    medium: 3,
    high: 7,
    critical: 15
  })
});

const FINDING_SEVERITY_ORDER = Object.freeze({
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4
});

const EVALUATION_STATUS_ORDER = Object.freeze({
  invalid: 0,
  non_compliant: 1,
  attention_required: 2,
  conditionally_compliant: 3,
  compliant: 4,
  not_applicable: 5
});

export class AIEnterprisePipelineLifecyclePrivacyStage {
  constructor(configuration = {}) {
    this.configuration = deepFreeze(
      mergeConfiguration(DEFAULT_CONFIGURATION, configuration)
    );

    Object.freeze(this);
  }

  /**
   * Esegue esclusivamente una valutazione dichiarativa.
   *
   * Non tratta dati personali.
   * Non modifica l'input.
   * Non esegue cancellazioni, anonimizzazioni, pseudonimizzazioni,
   * trasferimenti, notifiche, gestione consensi, gestione richieste,
   * incident response o remediation.
   *
   * @param {object} input
   * @returns {object}
   */
  execute(input = {}) {
    const source = normalizeObject(input);

    const context = this.#buildContext(source);
    const definitions = this.#extractDefinitions(source);
    const privacyDeclarations = this.#extractPrivacyDeclarations(source);

    const privacyRegistryResult = this.#buildPrivacyRegistry(
      definitions,
      privacyDeclarations,
      context
    );

    const definitionEvaluations = definitions.map((definition) =>
      this.#evaluateDefinition(
        definition,
        privacyRegistryResult.registry,
        context
      )
    );

    const findings = this.#buildFindings(
      privacyRegistryResult.findings,
      definitionEvaluations
    );

    const indices = this.#buildIndices(
      privacyRegistryResult.registry,
      definitionEvaluations,
      findings
    );

    const summary = this.#buildSummary(
      definitions,
      privacyRegistryResult.registry,
      definitionEvaluations,
      findings
    );

    const evaluation = this.#buildEvaluation(summary, findings);

    return deepFreeze({
      stage: {
        id: this.configuration.stageId,
        type: this.configuration.stageType,
        version: this.configuration.stageVersion
      },

      configuration: this.configuration,

      privacyRegistry: privacyRegistryResult.registry,
      definitionEvaluations,
      indices,
      findings,
      summary,
      evaluation
    });
  }

  #buildContext(source) {
    return {
      lifecycleRegistry: normalizeRegistry(
        firstDefined(
          source.registry,
          source.lifecycleRegistry,
          source.context?.registry,
          source.context?.lifecycleRegistry
        )
      ),

      governance: normalizeObject(
        firstDefined(
          source.governance,
          source.governanceEvaluation,
          source.context?.governance
        )
      ),

      compliance: normalizeObject(
        firstDefined(
          source.compliance,
          source.complianceEvaluation,
          source.context?.compliance
        )
      ),

      audit: normalizeObject(
        firstDefined(
          source.audit,
          source.auditEvaluation,
          source.context?.audit
        )
      ),

      risk: normalizeObject(
        firstDefined(
          source.risk,
          source.riskEvaluation,
          source.riskRegistry,
          source.context?.risk
        )
      ),

      security: normalizeObject(
        firstDefined(
          source.security,
          source.securityEvaluation,
          source.securityRegistry,
          source.context?.security
        )
      ),

      policies: normalizeReferenceCollection(
        firstDefined(
          source.policies,
          source.policyRegistry,
          source.context?.policies
        )
      ),

      standards: normalizeReferenceCollection(
        firstDefined(
          source.standards,
          source.standardRegistry,
          source.context?.standards
        )
      ),

      frameworks: normalizeReferenceCollection(
        firstDefined(
          source.frameworks,
          source.frameworkRegistry,
          source.context?.frameworks
        )
      ),

      regulations: normalizeReferenceCollection(
        firstDefined(
          source.regulations,
          source.regulationRegistry,
          source.context?.regulations
        )
      ),

      currentDate: normalizeDateValue(
        firstDefined(
          source.currentDate,
          source.evaluationDate,
          source.metadata?.evaluationDate
        )
      )
    };
  }

  #extractDefinitions(source) {
    const candidates = firstDefined(
      source.definitions,
      source.lifecycleDefinitions,
      source.lifecycle?.definitions,
      source.registry?.definitions,
      source.registry?.entries,
      source.items,
      []
    );

    return normalizeArray(candidates)
      .map((definition, index) => normalizeDefinition(definition, index))
      .sort(compareByCanonicalId);
  }

  #extractPrivacyDeclarations(source) {
    const candidates = firstDefined(
      source.privacyDeclarations,
      source.privacyRegistry?.entries,
      source.privacy?.entries,
      source.privacy?.declarations,
      source.metadata?.privacyDeclarations,
      []
    );

    return normalizeArray(candidates)
      .map((declaration, index) =>
        normalizePrivacyDeclaration(declaration, index)
      )
      .sort(compareByCanonicalId);
  }

  #buildPrivacyRegistry(definitions, standaloneDeclarations, context) {
    const findings = [];
    const entries = [];

    for (const definition of definitions) {
      const privacyMetadata = this.#extractDefinitionPrivacyMetadata(definition);

      if (privacyMetadata) {
        entries.push(
          this.#normalizePrivacyEntry(
            privacyMetadata,
            definition.id,
            definition,
            entries.length
          )
        );
      }
    }

    for (const declaration of standaloneDeclarations) {
      entries.push(
        this.#normalizePrivacyEntry(
          declaration,
          declaration.lifecycleDefinitionId,
          null,
          entries.length
        )
      );
    }

    const sortedEntries = entries.sort(compareByCanonicalId);
    const duplicateIds = findDuplicateValues(
      sortedEntries.map((entry) => entry.id)
    );

    for (const duplicateId of duplicateIds) {
      findings.push(
        createFinding({
          code: "LIFECYCLE_PRIVACY_DUPLICATE_ENTRY_ID",
          severity: "high",
          message: `Duplicate privacy entry identifier "${duplicateId}".`,
          subjectType: "privacy-entry",
          subjectId: duplicateId,
          path: "privacyRegistry.entries",
          details: {
            duplicateId
          }
        })
      );
    }

    const definitionIds = new Set(definitions.map((definition) => definition.id));

    for (const entry of sortedEntries) {
      if (
        entry.lifecycleDefinitionId &&
        !definitionIds.has(entry.lifecycleDefinitionId)
      ) {
        findings.push(
          createFinding({
            code: "LIFECYCLE_PRIVACY_UNKNOWN_DEFINITION_REFERENCE",
            severity: this.configuration.allowUnknownReferences
              ? "low"
              : "high",
            message:
              `Privacy entry "${entry.id}" references unknown Lifecycle ` +
              `definition "${entry.lifecycleDefinitionId}".`,
            subjectType: "privacy-entry",
            subjectId: entry.id,
            path: "lifecycleDefinitionId",
            details: {
              lifecycleDefinitionId: entry.lifecycleDefinitionId
            }
          })
        );
      }

      findings.push(
        ...this.#validatePrivacyEntryReferences(entry, context)
      );
    }

    const canonicalEntries = deduplicateById(sortedEntries);

    const byId = createObjectIndex(canonicalEntries, (entry) => entry.id);

    const byLifecycleDefinitionId = createGroupedIndex(
      canonicalEntries,
      (entry) => entry.lifecycleDefinitionId || "unassigned"
    );

    const byStatus = createGroupedIndex(
      canonicalEntries,
      (entry) => entry.status || "undefined"
    );

    const byDataClassification = createGroupedMultiValueIndex(
      canonicalEntries,
      (entry) =>
        entry.dataInventory.map(
          (dataItem) => dataItem.classification || "unclassified"
        )
    );

    const byDataSubjectCategory = createGroupedMultiValueIndex(
      canonicalEntries,
      (entry) => entry.dataSubjectCategories
    );

    const byLegalBasis = createGroupedMultiValueIndex(
      canonicalEntries,
      (entry) => entry.legalBases.map((legalBasis) => legalBasis.type)
    );

    const byPrivacyRiskLevel = createGroupedIndex(
      canonicalEntries,
      (entry) => entry.privacyRisk.level || "not-assessed"
    );

    const byInternationalTransfer = createGroupedIndex(
      canonicalEntries,
      (entry) =>
        entry.internationalTransfers.length > 0 ? "declared" : "not-declared"
    );

    return {
      registry: {
        entries: canonicalEntries,
        byId,
        byLifecycleDefinitionId,
        byStatus,
        byDataClassification,
        byDataSubjectCategory,
        byLegalBasis,
        byPrivacyRiskLevel,
        byInternationalTransfer
      },

      findings: sortFindings(findings)
    };
  }

  #extractDefinitionPrivacyMetadata(definition) {
    return firstDefined(
      definition.privacy,
      definition.metadata?.privacy,
      definition.lifecycle?.privacy,
      definition.controls?.privacy,
      null
    );
  }

  #normalizePrivacyEntry(rawEntry, lifecycleDefinitionId, definition, index) {
    const source = normalizeObject(rawEntry);

    const entryId = normalizeIdentifier(
      firstDefined(
        source.id,
        source.privacyId,
        source.identifier,
        lifecycleDefinitionId
          ? `${lifecycleDefinitionId}.privacy`
          : `privacy-entry-${index + 1}`
      )
    );

    const normalizedLifecycleDefinitionId = normalizeIdentifier(
      firstDefined(
        source.lifecycleDefinitionId,
        source.definitionId,
        source.lifecycleId,
        lifecycleDefinitionId
      )
    );

    const dataInventory = normalizeArray(
      firstDefined(
        source.dataInventory,
        source.personalData,
        source.dataCategories,
        source.dataAssets,
        []
      )
    )
      .map((dataItem, dataIndex) =>
        normalizeDataInventoryItem(dataItem, dataIndex)
      )
      .sort(compareByCanonicalId);

    const purposes = normalizeArray(
      firstDefined(
        source.purposes,
        source.processingPurposes,
        source.purpose,
        []
      )
    )
      .map((purpose, purposeIndex) =>
        normalizePurpose(purpose, purposeIndex)
      )
      .sort(compareByCanonicalId);

    const legalBases = normalizeArray(
      firstDefined(
        source.legalBases,
        source.legalBasis,
        source.lawfulBases,
        []
      )
    )
      .map((legalBasis, legalBasisIndex) =>
        normalizeLegalBasis(legalBasis, legalBasisIndex)
      )
      .sort(compareByCanonicalId);

    const processingActivities = normalizeArray(
      firstDefined(
        source.processingActivities,
        source.processing,
        source.activities,
        []
      )
    )
      .map((activity, activityIndex) =>
        normalizeProcessingActivity(activity, activityIndex)
      )
      .sort(compareByCanonicalId);

    const dataSubjectCategories = normalizeStringArray(
      firstDefined(
        source.dataSubjectCategories,
        source.dataSubjects,
        source.subjectCategories,
        []
      )
    );

    const roles = normalizePrivacyRoles(
      firstDefined(
        source.roles,
        source.privacyRoles,
        {
          controller: source.controller,
          processors: source.processors,
          jointControllers: source.jointControllers,
          authorizedSubjects: source.authorizedSubjects,
          dataProtectionOfficer: source.dataProtectionOfficer
        }
      )
    );

    const principles = normalizePrivacyPrinciples(
      firstDefined(source.principles, source.privacyPrinciples, {})
    );

    const recordsOfProcessing = normalizeReferenceList(
      firstDefined(
        source.recordsOfProcessing,
        source.processingRecords,
        source.ropaReferences,
        source.ropa,
        []
      )
    );

    const consent = normalizeConsentMetadata(
      firstDefined(
        source.consent,
        source.consentManagement,
        source.preferences,
        {}
      )
    );

    const dataSubjectRights = normalizeArray(
      firstDefined(
        source.dataSubjectRights,
        source.rights,
        source.subjectRights,
        []
      )
    )
      .map((right, rightIndex) =>
        normalizeDataSubjectRight(right, rightIndex)
      )
      .sort(compareByCanonicalId);

    const privacyByDesign = normalizeDesignControl(
      firstDefined(source.privacyByDesign, source.byDesign, {})
    );

    const privacyByDefault = normalizeDesignControl(
      firstDefined(source.privacyByDefault, source.byDefault, {})
    );

    const privacyRisk = normalizePrivacyRisk(
      firstDefined(
        source.privacyRisk,
        source.riskAssessment,
        source.dataProtectionRisk,
        {}
      )
    );

    const impactAssessments = normalizeArray(
      firstDefined(
        source.impactAssessments,
        source.dataProtectionImpactAssessments,
        source.dpias,
        source.dpia,
        []
      )
    )
      .map((assessment, assessmentIndex) =>
        normalizeImpactAssessment(assessment, assessmentIndex)
      )
      .sort(compareByCanonicalId);

    const internationalTransfers = normalizeArray(
      firstDefined(
        source.internationalTransfers,
        source.crossBorderTransfers,
        source.transfers,
        []
      )
    )
      .map((transfer, transferIndex) =>
        normalizeInternationalTransfer(transfer, transferIndex)
      )
      .sort(compareByCanonicalId);

    const retention = normalizeRetentionMetadata(
      firstDefined(
        source.retention,
        source.retentionPolicy,
        source.storageLimitation,
        {}
      )
    );

    const deletion = normalizeDeletionMetadata(
      firstDefined(
        source.deletion,
        source.erasure,
        source.disposal,
        {}
      )
    );

    const anonymization = normalizeTransformationMetadata(
      firstDefined(source.anonymization, source.anonymisation, {})
    );

    const pseudonymization = normalizeTransformationMetadata(
      firstDefined(
        source.pseudonymization,
        source.pseudonymisation,
        {}
      )
    );

    const recipients = normalizeArray(
      firstDefined(
        source.recipients,
        source.dataRecipients,
        source.disclosures,
        []
      )
    )
      .map((recipient, recipientIndex) =>
        normalizeRecipient(recipient, recipientIndex)
      )
      .sort(compareByCanonicalId);

    const thirdParties = normalizeArray(
      firstDefined(
        source.thirdParties,
        source.vendors,
        source.externalParties,
        []
      )
    )
      .map((thirdParty, thirdPartyIndex) =>
        normalizeThirdParty(thirdParty, thirdPartyIndex)
      )
      .sort(compareByCanonicalId);

    const breachManagement = normalizeBreachManagement(
      firstDefined(
        source.breachManagement,
        source.personalDataBreach,
        source.breachResponse,
        {}
      )
    );

    const exceptions = normalizeArray(
      firstDefined(
        source.exceptions,
        source.exemptions,
        source.derogations,
        []
      )
    )
      .map((exception, exceptionIndex) =>
        normalizeException(exception, exceptionIndex)
      )
      .sort(compareByCanonicalId);

    const policyReferences = normalizeReferenceList(
      firstDefined(
        source.policyReferences,
        source.policies,
        source.privacyPolicies,
        []
      )
    );

    const standardReferences = normalizeReferenceList(
      firstDefined(
        source.standardReferences,
        source.standards,
        []
      )
    );

    const frameworkReferences = normalizeReferenceList(
      firstDefined(
        source.frameworkReferences,
        source.frameworks,
        []
      )
    );

    const regulationReferences = normalizeReferenceList(
      firstDefined(
        source.regulationReferences,
        source.regulations,
        source.legalReferences,
        []
      )
    );

    const phaseReferences = normalizeReferenceList(
      firstDefined(
        source.phaseReferences,
        source.phases,
        definition?.phases,
        []
      )
    );

    const assetReferences = normalizeReferenceList(
      firstDefined(
        source.assetReferences,
        source.assets,
        definition?.assets,
        []
      )
    );

    const dependencyReferences = normalizeReferenceList(
      firstDefined(
        source.dependencyReferences,
        source.dependencies,
        definition?.dependencies,
        []
      )
    );

    const transitionReferences = normalizeReferenceList(
      firstDefined(
        source.transitionReferences,
        source.transitions,
        definition?.transitions,
        []
      )
    );

    const review = normalizeReviewMetadata(
      firstDefined(
        source.review,
        source.reviewMetadata,
        {
          status: source.reviewStatus,
          reviewedAt: source.reviewedAt,
          validFrom: source.validFrom,
          validUntil: source.validUntil,
          nextReviewAt: source.nextReviewAt,
          reviewer: source.reviewer
        }
      )
    );

    return {
      id: entryId,
      lifecycleDefinitionId: normalizedLifecycleDefinitionId,

      name: normalizeOptionalString(
        firstDefined(source.name, source.title, `${entryId} Privacy`)
      ),

      description: normalizeOptionalString(source.description),

      status: normalizeToken(
        firstDefined(source.status, source.privacyStatus, "draft")
      ),

      applicable: normalizeBoolean(
        firstDefined(source.applicable, source.isApplicable, true),
        true
      ),

      containsPersonalData: normalizeBoolean(
        firstDefined(
          source.containsPersonalData,
          source.personalDataPresent,
          dataInventory.length > 0
        ),
        dataInventory.length > 0
      ),

      containsSensitiveData: normalizeBoolean(
        firstDefined(
          source.containsSensitiveData,
          source.specialCategoryDataPresent,
          dataInventory.some((item) =>
            [
              "sensitive-personal",
              "special-category",
              "criminal-conviction"
            ].includes(item.classification)
          )
        ),
        false
      ),

      owner: normalizePartyReference(
        firstDefined(source.owner, source.privacyOwner)
      ),

      authority: normalizePartyReference(
        firstDefined(source.authority, source.privacyAuthority)
      ),

      roles,
      principles,
      dataInventory,
      dataSubjectCategories,
      purposes,
      legalBases,
      processingActivities,
      recordsOfProcessing,
      consent,
      dataSubjectRights,
      privacyByDesign,
      privacyByDefault,
      privacyRisk,
      impactAssessments,
      internationalTransfers,
      retention,
      deletion,
      anonymization,
      pseudonymization,
      recipients,
      thirdParties,
      breachManagement,
      exceptions,

      policyReferences,
      standardReferences,
      frameworkReferences,
      regulationReferences,

      phaseReferences,
      assetReferences,
      dependencyReferences,
      transitionReferences,

      governanceReference: normalizeOptionalString(
        firstDefined(
          source.governanceReference,
          source.governanceEvaluationId
        )
      ),

      complianceReference: normalizeOptionalString(
        firstDefined(
          source.complianceReference,
          source.complianceEvaluationId
        )
      ),

      auditReference: normalizeOptionalString(
        firstDefined(source.auditReference, source.auditEvaluationId)
      ),

      riskReference: normalizeOptionalString(
        firstDefined(source.riskReference, source.riskEvaluationId)
      ),

      securityReference: normalizeOptionalString(
        firstDefined(
          source.securityReference,
          source.securityEvaluationId
        )
      ),

      review,

      metadata: normalizeObject(source.metadata)
    };
  }

  #validatePrivacyEntryReferences(entry, context) {
    const findings = [];

    findings.push(
      ...validateReferenceCollection({
        entry,
        references: entry.policyReferences,
        availableReferences: context.policies,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_POLICY_REFERENCE",
        label: "policy",
        path: "policyReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );

    findings.push(
      ...validateReferenceCollection({
        entry,
        references: entry.standardReferences,
        availableReferences: context.standards,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_STANDARD_REFERENCE",
        label: "standard",
        path: "standardReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );

    findings.push(
      ...validateReferenceCollection({
        entry,
        references: entry.frameworkReferences,
        availableReferences: context.frameworks,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_FRAMEWORK_REFERENCE",
        label: "framework",
        path: "frameworkReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );

    findings.push(
      ...validateReferenceCollection({
        entry,
        references: entry.regulationReferences,
        availableReferences: context.regulations,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_REGULATION_REFERENCE",
        label: "regulation",
        path: "regulationReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );

    return findings;
  }

  #evaluateDefinition(definition, privacyRegistry, context) {
    const privacyEntries =
      privacyRegistry.byLifecycleDefinitionId[definition.id] || [];

    const findings = [];

    if (
      this.configuration.requirePrivacyMetadata &&
      privacyEntries.length === 0
    ) {
      findings.push(
        createFinding({
          code: "LIFECYCLE_PRIVACY_METADATA_MISSING",
          severity: "high",
          message:
            `Lifecycle definition "${definition.id}" does not declare ` +
            "privacy metadata.",
          subjectType: "lifecycle-definition",
          subjectId: definition.id,
          path: "metadata.privacy"
        })
      );
    }

    const entryEvaluations = privacyEntries.map((entry) =>
      this.#evaluatePrivacyEntry(entry, definition, context)
    );

    for (const entryEvaluation of entryEvaluations) {
      findings.push(...entryEvaluation.findings);
    }

    const sortedFindings = sortFindings(findings);
    const score = calculateScore(sortedFindings, this.configuration);
    const status = determineEvaluationStatus(
      sortedFindings,
      privacyEntries.length > 0,
      privacyEntries.every((entry) => entry.applicable === false)
    );

    return {
      definitionId: definition.id,
      privacyEntryIds: privacyEntries.map((entry) => entry.id).sort(),
      applicable: privacyEntries.some((entry) => entry.applicable),
      status,
      score,
      findingCounts: countFindingsBySeverity(sortedFindings),
      entryEvaluations,
      findings: sortedFindings
    };
  }

  #evaluatePrivacyEntry(entry, definition, context) {
    const findings = [];

    if (
      this.configuration.requirePrivacyStatus &&
      !entry.status
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_STATUS_MISSING",
          "high",
          "Privacy status is required.",
          "status"
        )
      );
    } else if (
      entry.status &&
      !this.configuration.acceptedPrivacyStatuses.includes(entry.status)
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_STATUS_INVALID",
          "high",
          `Privacy status "${entry.status}" is not accepted.`,
          "status",
          {
            acceptedStatuses: this.configuration.acceptedPrivacyStatuses
          }
        )
      );
    }

    if (!entry.applicable || entry.status === "not-applicable") {
      return {
        privacyEntryId: entry.id,
        definitionId: definition.id,
        applicable: false,
        status: "not_applicable",
        score: 100,
        findingCounts: countFindingsBySeverity(findings),
        findings: sortFindings(findings)
      };
    }

    this.#validateOwnership(entry, findings);
    this.#validatePersonalDataIdentification(entry, findings);
    this.#validateDataSubjects(entry, findings);
    this.#validatePurposesAndLegalBases(entry, findings);
    this.#validatePrivacyPrinciples(entry, findings);
    this.#validateProcessingActivities(entry, findings);
    this.#validateRecordsOfProcessing(entry, findings);
    this.#validateConsent(entry, findings);
    this.#validateDataSubjectRights(entry, findings);
    this.#validatePrivacyByDesignAndDefault(entry, findings);
    this.#validatePrivacyRiskAndImpactAssessments(entry, findings);
    this.#validateInternationalTransfers(entry, findings);
    this.#validateRetentionDeletionAndTransformation(entry, findings);
    this.#validateRecipientsAndThirdParties(entry, findings);
    this.#validateBreachManagement(entry, findings);
    this.#validateExceptions(entry, findings);
    this.#validateLifecycleReferences(entry, definition, findings);
    this.#validateCrossStageCoherence(entry, context, findings);
    this.#validateReviewAndValidity(entry, context, findings);

    const sortedFindings = sortFindings(findings);
    const score = calculateScore(sortedFindings, this.configuration);
    const status = determineEvaluationStatus(sortedFindings, true, false);

    return {
      privacyEntryId: entry.id,
      definitionId: definition.id,
      applicable: true,
      status,
      score,
      findingCounts: countFindingsBySeverity(sortedFindings),
      findings: sortedFindings
    };
  }

  #validateOwnership(entry, findings) {
    if (this.configuration.requirePrivacyOwner && !entry.owner.id) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_OWNER_MISSING",
          "high",
          "A privacy owner is required.",
          "owner"
        )
      );
    }

    const hasController =
      entry.roles.controllers.length > 0 ||
      entry.roles.jointControllers.length > 0;

    if (entry.containsPersonalData && !hasController) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_CONTROLLER_MISSING",
          "critical",
          "Personal-data processing requires a declared controller or joint controller.",
          "roles.controllers"
        )
      );
    }

    for (const processor of entry.roles.processors) {
      if (!processor.id) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_PROCESSOR_IDENTIFIER_MISSING",
            "medium",
            "A declared processor does not have a canonical identifier.",
            "roles.processors"
          )
        );
      }

      if (!processor.agreementReference) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_PROCESSOR_AGREEMENT_MISSING",
            "high",
            `Processor "${processor.id || "unknown"}" does not declare an agreement reference.`,
            "roles.processors",
            {
              processorId: processor.id
            }
          )
        );
      }
    }

    if (
      entry.roles.jointControllers.length > 0 &&
      entry.roles.jointControllers.some(
        (controller) => !controller.arrangementReference
      )
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_JOINT_CONTROLLER_ARRANGEMENT_MISSING",
          "high",
          "Joint-controller declarations require an arrangement reference.",
          "roles.jointControllers"
        )
      );
    }
  }

  #validatePersonalDataIdentification(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requireDataClassification &&
      entry.dataInventory.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_DATA_INVENTORY_MISSING",
          "critical",
          "Personal data is declared, but no data inventory is provided.",
          "dataInventory"
        )
      );
    }

    for (const dataItem of entry.dataInventory) {
      if (!dataItem.name) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_DATA_ITEM_NAME_MISSING",
            "medium",
            `Data item "${dataItem.id}" does not declare a name.`,
            `dataInventory.${dataItem.id}.name`
          )
        );
      }

      if (!dataItem.classification) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_DATA_CLASSIFICATION_MISSING",
            this.configuration.allowUnclassifiedPersonalData
              ? "medium"
              : "high",
            `Data item "${dataItem.id}" does not declare a classification.`,
            `dataInventory.${dataItem.id}.classification`
          )
        );
      } else if (
        !this.configuration.acceptedDataClassifications.includes(
          dataItem.classification
        )
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_DATA_CLASSIFICATION_INVALID",
            "high",
            `Data item "${dataItem.id}" uses unsupported classification ` +
              `"${dataItem.classification}".`,
            `dataInventory.${dataItem.id}.classification`
          )
        );
      }

      if (
        ["special-category", "criminal-conviction"].includes(
          dataItem.classification
        ) &&
        !dataItem.specialCondition
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_SPECIAL_DATA_CONDITION_MISSING",
            "critical",
            `Data item "${dataItem.id}" requires a declared special processing condition.`,
            `dataInventory.${dataItem.id}.specialCondition`
          )
        );
      }

      if (!dataItem.source) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_DATA_SOURCE_MISSING",
            "medium",
            `Data item "${dataItem.id}" does not declare its source.`,
            `dataInventory.${dataItem.id}.source`
          )
        );
      }
    }
  }

  #validateDataSubjects(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requireDataSubjectCategories &&
      entry.dataSubjectCategories.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_DATA_SUBJECT_CATEGORIES_MISSING",
          "high",
          "Categories of data subjects are required.",
          "dataSubjectCategories"
        )
      );
    }
  }

  #validatePurposesAndLegalBases(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requirePurposes &&
      entry.purposes.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_PURPOSES_MISSING",
          "critical",
          "Processing purposes are required.",
          "purposes"
        )
      );
    }

    if (
      entry.containsPersonalData &&
      this.configuration.requireLegalBases &&
      entry.legalBases.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_LEGAL_BASIS_MISSING",
          this.configuration.allowMissingLegalBasis
            ? "medium"
            : "critical",
          "At least one legal basis is required for personal-data processing.",
          "legalBases"
        )
      );
    }

    const legalBasisIds = new Set(
      entry.legalBases.map((legalBasis) => legalBasis.id)
    );

    for (const purpose of entry.purposes) {
      if (!purpose.description) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_PURPOSE_DESCRIPTION_MISSING",
            "high",
            `Purpose "${purpose.id}" does not declare a description.`,
            `purposes.${purpose.id}.description`
          )
        );
      }

      if (purpose.legalBasisReferences.length === 0) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_PURPOSE_LEGAL_BASIS_LINK_MISSING",
            "critical",
            `Purpose "${purpose.id}" is not linked to a legal basis.`,
            `purposes.${purpose.id}.legalBasisReferences`
          )
        );
      }

      for (const legalBasisReference of purpose.legalBasisReferences) {
        if (!legalBasisIds.has(legalBasisReference)) {
          findings.push(
            this.#entryFinding(
              entry,
              "LIFECYCLE_PRIVACY_PURPOSE_UNKNOWN_LEGAL_BASIS",
              "high",
              `Purpose "${purpose.id}" references unknown legal basis ` +
                `"${legalBasisReference}".`,
              `purposes.${purpose.id}.legalBasisReferences`,
              {
                purposeId: purpose.id,
                legalBasisReference
              }
            )
          );
        }
      }
    }

    for (const legalBasis of entry.legalBases) {
      if (
        !this.configuration.acceptedLegalBases.includes(legalBasis.type)
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_LEGAL_BASIS_INVALID",
            "critical",
            `Legal basis "${legalBasis.id}" uses unsupported type ` +
              `"${legalBasis.type}".`,
            `legalBases.${legalBasis.id}.type`
          )
        );
      }

      if (
        legalBasis.type === "legitimate-interests" &&
        !legalBasis.assessmentReference
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_LEGITIMATE_INTEREST_ASSESSMENT_MISSING",
            "high",
            `Legal basis "${legalBasis.id}" requires a legitimate-interest assessment reference.`,
            `legalBases.${legalBasis.id}.assessmentReference`
          )
        );
      }

      if (
        legalBasis.type === "consent" &&
        !entry.consent.applicable
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_CONSENT_BASIS_INCONSISTENT",
            "critical",
            `Legal basis "${legalBasis.id}" is consent, but consent metadata is not applicable.`,
            "consent.applicable"
          )
        );
      }
    }
  }

  #validatePrivacyPrinciples(entry, findings) {
    const requiredPrinciples = [
      ["lawfulness", "LIFECYCLE_PRIVACY_LAWFULNESS_UNDECLARED"],
      ["fairness", "LIFECYCLE_PRIVACY_FAIRNESS_UNDECLARED"],
      ["transparency", "LIFECYCLE_PRIVACY_TRANSPARENCY_UNDECLARED"],
      ["purposeLimitation", "LIFECYCLE_PRIVACY_PURPOSE_LIMITATION_UNDECLARED"],
      ["dataMinimization", "LIFECYCLE_PRIVACY_DATA_MINIMIZATION_UNDECLARED"],
      ["accuracy", "LIFECYCLE_PRIVACY_ACCURACY_UNDECLARED"],
      ["storageLimitation", "LIFECYCLE_PRIVACY_STORAGE_LIMITATION_UNDECLARED"],
      [
        "integrityAndConfidentiality",
        "LIFECYCLE_PRIVACY_INTEGRITY_CONFIDENTIALITY_UNDECLARED"
      ],
      ["accountability", "LIFECYCLE_PRIVACY_ACCOUNTABILITY_UNDECLARED"]
    ];

    for (const [principle, code] of requiredPrinciples) {
      if (!entry.principles[principle].declared) {
        findings.push(
          this.#entryFinding(
            entry,
            code,
            "high",
            `Privacy principle "${principle}" is not declared.`,
            `principles.${principle}`
          )
        );
      }

      if (
        entry.principles[principle].declared &&
        entry.principles[principle].evidenceReferences.length === 0
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            `${code}_EVIDENCE_MISSING`,
            "medium",
            `Privacy principle "${principle}" has no supporting evidence reference.`,
            `principles.${principle}.evidenceReferences`
          )
        );
      }
    }
  }

  #validateProcessingActivities(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requireProcessingActivities &&
      entry.processingActivities.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_PROCESSING_ACTIVITIES_MISSING",
          "high",
          "Personal-data processing activities are not declared.",
          "processingActivities"
        )
      );
    }

    const purposeIds = new Set(entry.purposes.map((purpose) => purpose.id));
    const dataItemIds = new Set(
      entry.dataInventory.map((dataItem) => dataItem.id)
    );

    for (const activity of entry.processingActivities) {
      if (!activity.operation) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_PROCESSING_OPERATION_MISSING",
            "high",
            `Processing activity "${activity.id}" does not declare an operation.`,
            `processingActivities.${activity.id}.operation`
          )
        );
      }

      if (activity.purposeReferences.length === 0) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_PROCESSING_PURPOSE_MISSING",
            "critical",
            `Processing activity "${activity.id}" is not linked to a purpose.`,
            `processingActivities.${activity.id}.purposeReferences`
          )
        );
      }

      for (const purposeReference of activity.purposeReferences) {
        if (!purposeIds.has(purposeReference)) {
          findings.push(
            this.#entryFinding(
              entry,
              "LIFECYCLE_PRIVACY_PROCESSING_UNKNOWN_PURPOSE",
              "high",
              `Processing activity "${activity.id}" references unknown purpose ` +
                `"${purposeReference}".`,
              `processingActivities.${activity.id}.purposeReferences`
            )
          );
        }
      }

      for (const dataReference of activity.dataReferences) {
        if (!dataItemIds.has(dataReference)) {
          findings.push(
            this.#entryFinding(
              entry,
              "LIFECYCLE_PRIVACY_PROCESSING_UNKNOWN_DATA_ITEM",
              "high",
              `Processing activity "${activity.id}" references unknown data item ` +
                `"${dataReference}".`,
              `processingActivities.${activity.id}.dataReferences`
            )
          );
        }
      }
    }
  }

  #validateRecordsOfProcessing(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requireRecordsOfProcessing &&
      entry.recordsOfProcessing.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_PROCESSING_RECORD_REFERENCE_MISSING",
          "high",
          "No record-of-processing reference is declared.",
          "recordsOfProcessing"
        )
      );
    }
  }

  #validateConsent(entry, findings) {
    const consentLegalBasisDeclared = entry.legalBases.some(
      (legalBasis) =>
        legalBasis.type === "consent" ||
        legalBasis.type === "explicit-consent"
    );

    if (
      consentLegalBasisDeclared &&
      this.configuration.requireConsentMetadataWhenApplicable
    ) {
      if (!entry.consent.applicable) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_CONSENT_METADATA_MISSING",
            "critical",
            "Consent is used as a legal basis, but consent management is not declared as applicable.",
            "consent"
          )
        );
      }

      if (!entry.consent.captureMethod) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_CONSENT_CAPTURE_METHOD_MISSING",
            "high",
            "Consent capture method is not declared.",
            "consent.captureMethod"
          )
        );
      }

      if (!entry.consent.evidenceReference) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_CONSENT_EVIDENCE_MISSING",
            "high",
            "Consent evidence reference is not declared.",
            "consent.evidenceReference"
          )
        );
      }

      if (!entry.consent.withdrawalSupported) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_CONSENT_WITHDRAWAL_UNSUPPORTED",
            "critical",
            "Consent withdrawal is not declared as supported.",
            "consent.withdrawalSupported"
          )
        );
      }

      if (!entry.consent.preferenceManagementDeclared) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_PREFERENCE_MANAGEMENT_UNDECLARED",
            "medium",
            "Preference management is not declared.",
            "consent.preferenceManagementDeclared"
          )
        );
      }
    }
  }

  #validateDataSubjectRights(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requireDataSubjectRights &&
      entry.dataSubjectRights.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_DATA_SUBJECT_RIGHTS_MISSING",
          "critical",
          "Data-subject rights are not declared.",
          "dataSubjectRights"
        )
      );
    }

    for (const right of entry.dataSubjectRights) {
      if (!this.configuration.acceptedRightTypes.includes(right.type)) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_DATA_SUBJECT_RIGHT_INVALID",
            "high",
            `Data-subject right "${right.id}" uses unsupported type ` +
              `"${right.type}".`,
            `dataSubjectRights.${right.id}.type`
          )
        );
      }

      if (right.applicable && !right.requestChannelDeclared) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_RIGHT_REQUEST_CHANNEL_MISSING",
            "high",
            `Data-subject right "${right.id}" has no declared request channel.`,
            `dataSubjectRights.${right.id}.requestChannelDeclared`
          )
        );
      }

      if (right.applicable && !right.responseTimeframe) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_RIGHT_RESPONSE_TIMEFRAME_MISSING",
            "medium",
            `Data-subject right "${right.id}" has no response timeframe.`,
            `dataSubjectRights.${right.id}.responseTimeframe`
          )
        );
      }

      if (right.applicable && !right.identityVerificationDeclared) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_RIGHT_IDENTITY_VERIFICATION_UNDECLARED",
            "high",
            `Data-subject right "${right.id}" does not declare identity verification.`,
            `dataSubjectRights.${right.id}.identityVerificationDeclared`
          )
        );
      }
    }
  }

  #validatePrivacyByDesignAndDefault(entry, findings) {
    if (
      this.configuration.requirePrivacyByDesign &&
      !entry.privacyByDesign.declared
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_BY_DESIGN_UNDECLARED",
          "high",
          "Privacy by design is not declared.",
          "privacyByDesign"
        )
      );
    }

    if (
      entry.privacyByDesign.declared &&
      entry.privacyByDesign.controlReferences.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_BY_DESIGN_CONTROLS_MISSING",
          "medium",
          "Privacy by design has no declared control references.",
          "privacyByDesign.controlReferences"
        )
      );
    }

    if (
      this.configuration.requirePrivacyByDefault &&
      !entry.privacyByDefault.declared
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_BY_DEFAULT_UNDECLARED",
          "high",
          "Privacy by default is not declared.",
          "privacyByDefault"
        )
      );
    }

    if (
      entry.privacyByDefault.declared &&
      entry.privacyByDefault.controlReferences.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_BY_DEFAULT_CONTROLS_MISSING",
          "medium",
          "Privacy by default has no declared control references.",
          "privacyByDefault.controlReferences"
        )
      );
    }
  }

  #validatePrivacyRiskAndImpactAssessments(entry, findings) {
    if (
      this.configuration.requirePrivacyRiskAssessment &&
      !entry.privacyRisk.assessed
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_RISK_NOT_ASSESSED",
          "critical",
          "Privacy risk has not been assessed.",
          "privacyRisk.assessed"
        )
      );
    }

    if (
      !this.configuration.acceptedRiskLevels.includes(
        entry.privacyRisk.level
      )
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_RISK_LEVEL_INVALID",
          "high",
          `Privacy risk level "${entry.privacyRisk.level}" is not accepted.`,
          "privacyRisk.level"
        )
      );
    }

    if (
      ["high", "critical"].includes(entry.privacyRisk.level) &&
      entry.impactAssessments.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_IMPACT_ASSESSMENT_MISSING",
          "critical",
          `Privacy risk level "${entry.privacyRisk.level}" requires an impact assessment.`,
          "impactAssessments"
        )
      );
    }

    if (
      entry.privacyRisk.level === "high" &&
      entry.privacyRisk.status !== "mitigated" &&
      !this.configuration.allowOpenHighPrivacyRisk
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_HIGH_RISK_OPEN",
          "high",
          "A high privacy risk remains open or unmitigated.",
          "privacyRisk.status"
        )
      );
    }

    if (
      entry.privacyRisk.level === "critical" &&
      entry.privacyRisk.status !== "mitigated" &&
      !this.configuration.allowUnmitigatedCriticalPrivacyRisk
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_CRITICAL_RISK_UNMITIGATED",
          "critical",
          "A critical privacy risk remains unmitigated.",
          "privacyRisk.status"
        )
      );
    }

    for (const assessment of entry.impactAssessments) {
      if (!assessment.status) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_IMPACT_ASSESSMENT_STATUS_MISSING",
            "high",
            `Impact assessment "${assessment.id}" has no status.`,
            `impactAssessments.${assessment.id}.status`
          )
        );
      }

      if (!assessment.owner.id) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_IMPACT_ASSESSMENT_OWNER_MISSING",
            "high",
            `Impact assessment "${assessment.id}" has no owner.`,
            `impactAssessments.${assessment.id}.owner`
          )
        );
      }

      if (
        assessment.required &&
        assessment.status !== "completed" &&
        assessment.status !== "approved"
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_REQUIRED_IMPACT_ASSESSMENT_INCOMPLETE",
            "critical",
            `Required impact assessment "${assessment.id}" is not completed or approved.`,
            `impactAssessments.${assessment.id}.status`
          )
        );
      }

      if (
        assessment.residualRiskLevel === "critical" &&
        assessment.approvalStatus !== "approved"
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_CRITICAL_RESIDUAL_RISK_UNAPPROVED",
            "critical",
            `Impact assessment "${assessment.id}" has critical residual risk without approval.`,
            `impactAssessments.${assessment.id}.approvalStatus`
          )
        );
      }
    }
  }

  #validateInternationalTransfers(entry, findings) {
    for (const transfer of entry.internationalTransfers) {
      if (!transfer.destination) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_TRANSFER_DESTINATION_MISSING",
            "high",
            `International transfer "${transfer.id}" has no destination.`,
            `internationalTransfers.${transfer.id}.destination`
          )
        );
      }

      if (!transfer.mechanism) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_TRANSFER_MECHANISM_MISSING",
            this.configuration.allowInternationalTransfersWithoutSafeguards
              ? "medium"
              : "critical",
            `International transfer "${transfer.id}" has no transfer mechanism.`,
            `internationalTransfers.${transfer.id}.mechanism`
          )
        );
      } else if (
        !this.configuration.acceptedTransferMechanisms.includes(
          transfer.mechanism
        )
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_TRANSFER_MECHANISM_INVALID",
            "high",
            `International transfer "${transfer.id}" uses unsupported mechanism ` +
              `"${transfer.mechanism}".`,
            `internationalTransfers.${transfer.id}.mechanism`
          )
        );
      }

      if (
        this.configuration.requireInternationalTransferSafeguards &&
        transfer.mechanism !== "adequacy-decision" &&
        transfer.mechanism !== "local-processing-only" &&
        transfer.mechanism !== "not-applicable" &&
        transfer.safeguardReferences.length === 0
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_TRANSFER_SAFEGUARDS_MISSING",
            "critical",
            `International transfer "${transfer.id}" has no safeguard reference.`,
            `internationalTransfers.${transfer.id}.safeguardReferences`
          )
        );
      }

      if (
        transfer.requiresTransferImpactAssessment &&
        !transfer.transferImpactAssessmentReference
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_TRANSFER_IMPACT_ASSESSMENT_MISSING",
            "high",
            `International transfer "${transfer.id}" requires a transfer-impact assessment.`,
            `internationalTransfers.${transfer.id}.transferImpactAssessmentReference`
          )
        );
      }
    }
  }

  #validateRetentionDeletionAndTransformation(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requireRetentionRules &&
      !entry.retention.declared
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_RETENTION_RULES_MISSING",
          this.configuration.allowUndefinedRetention
            ? "medium"
            : "critical",
          "Retention rules are not declared.",
          "retention"
        )
      );
    }

    if (
      entry.retention.declared &&
      !entry.retention.period &&
      !entry.retention.criteria
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_RETENTION_PERIOD_AND_CRITERIA_MISSING",
          "high",
          "Retention metadata declares neither a period nor retention criteria.",
          "retention"
        )
      );
    }

    if (
      entry.retention.declared &&
      !entry.retention.policyReference
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_RETENTION_POLICY_REFERENCE_MISSING",
          "medium",
          "Retention metadata has no policy reference.",
          "retention.policyReference"
        )
      );
    }

    if (
      entry.containsPersonalData &&
      !entry.deletion.declared
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_DELETION_RULES_MISSING",
          "high",
          "Deletion or erasure rules are not declared.",
          "deletion"
        )
      );
    }

    if (
      entry.deletion.declared &&
      entry.deletion.triggerReferences.length === 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_DELETION_TRIGGERS_MISSING",
          "medium",
          "Deletion metadata has no declared trigger.",
          "deletion.triggerReferences"
        )
      );
    }

    if (
      entry.anonymization.declared &&
      !entry.anonymization.methodReference
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_ANONYMIZATION_METHOD_MISSING",
          "high",
          "Anonymization is declared without a method reference.",
          "anonymization.methodReference"
        )
      );
    }

    if (
      entry.pseudonymization.declared &&
      !entry.pseudonymization.methodReference
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_PSEUDONYMIZATION_METHOD_MISSING",
          "high",
          "Pseudonymization is declared without a method reference.",
          "pseudonymization.methodReference"
        )
      );
    }
  }

  #validateRecipientsAndThirdParties(entry, findings) {
    for (const recipient of entry.recipients) {
      if (!recipient.purposeReference) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_RECIPIENT_PURPOSE_MISSING",
            "high",
            `Recipient "${recipient.id}" is not linked to a processing purpose.`,
            `recipients.${recipient.id}.purposeReference`
          )
        );
      }

      if (recipient.external && !recipient.legalBasisReference) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_EXTERNAL_RECIPIENT_LEGAL_BASIS_MISSING",
            "high",
            `External recipient "${recipient.id}" has no legal-basis reference.`,
            `recipients.${recipient.id}.legalBasisReference`
          )
        );
      }
    }

    if (
      this.configuration.requireThirdPartyGovernance &&
      entry.thirdParties.some(
        (thirdParty) =>
          thirdParty.processesPersonalData &&
          !thirdParty.assessmentReference
      )
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_THIRD_PARTY_ASSESSMENT_MISSING",
          "high",
          "One or more third parties process personal data without an assessment reference.",
          "thirdParties"
        )
      );
    }

    for (const thirdParty of entry.thirdParties) {
      if (
        thirdParty.processesPersonalData &&
        !thirdParty.agreementReference
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_THIRD_PARTY_AGREEMENT_MISSING",
            "critical",
            `Third party "${thirdParty.id}" processes personal data without an agreement reference.`,
            `thirdParties.${thirdParty.id}.agreementReference`
          )
        );
      }

      if (
        thirdParty.processesPersonalData &&
        !thirdParty.securityAssessmentReference
      ) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_THIRD_PARTY_SECURITY_ASSESSMENT_MISSING",
            "high",
            `Third party "${thirdParty.id}" has no security-assessment reference.`,
            `thirdParties.${thirdParty.id}.securityAssessmentReference`
          )
        );
      }
    }
  }

  #validateBreachManagement(entry, findings) {
    if (
      entry.containsPersonalData &&
      this.configuration.requireBreachManagementMetadata &&
      !entry.breachManagement.declared
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_BREACH_MANAGEMENT_UNDECLARED",
          "critical",
          "Personal-data breach management metadata is not declared.",
          "breachManagement"
        )
      );
    }

    if (
      entry.breachManagement.declared &&
      !entry.breachManagement.owner.id
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_BREACH_OWNER_MISSING",
          "high",
          "Personal-data breach management has no owner.",
          "breachManagement.owner"
        )
      );
    }

    if (
      entry.breachManagement.declared &&
      !entry.breachManagement.assessmentProcedureReference
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_BREACH_ASSESSMENT_PROCEDURE_MISSING",
          "high",
          "Personal-data breach assessment procedure is not referenced.",
          "breachManagement.assessmentProcedureReference"
        )
      );
    }

    if (
      entry.breachManagement.declared &&
      !entry.breachManagement.authorityNotificationCriteriaDeclared
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_AUTHORITY_NOTIFICATION_CRITERIA_MISSING",
          "high",
          "Authority-notification criteria are not declared.",
          "breachManagement.authorityNotificationCriteriaDeclared"
        )
      );
    }

    if (
      entry.breachManagement.declared &&
      !entry.breachManagement.dataSubjectNotificationCriteriaDeclared
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_SUBJECT_NOTIFICATION_CRITERIA_MISSING",
          "high",
          "Data-subject notification criteria are not declared.",
          "breachManagement.dataSubjectNotificationCriteriaDeclared"
        )
      );
    }
  }

  #validateExceptions(entry, findings) {
    for (const exception of entry.exceptions) {
      if (!exception.basis) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_EXCEPTION_BASIS_MISSING",
            "high",
            `Privacy exception "${exception.id}" has no declared basis.`,
            `exceptions.${exception.id}.basis`
          )
        );
      }

      if (!exception.owner.id) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_EXCEPTION_OWNER_MISSING",
            "high",
            `Privacy exception "${exception.id}" has no owner.`,
            `exceptions.${exception.id}.owner`
          )
        );
      }

      if (!exception.approvalReference) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_EXCEPTION_APPROVAL_MISSING",
            "critical",
            `Privacy exception "${exception.id}" has no approval reference.`,
            `exceptions.${exception.id}.approvalReference`
          )
        );
      }

      if (!exception.validUntil) {
        findings.push(
          this.#entryFinding(
            entry,
            "LIFECYCLE_PRIVACY_EXCEPTION_EXPIRY_MISSING",
            "medium",
            `Privacy exception "${exception.id}" has no validity end date.`,
            `exceptions.${exception.id}.validUntil`
          )
        );
      }
    }
  }

  #validateLifecycleReferences(entry, definition, findings) {
    const definitionPhaseIds = extractCanonicalIds(definition.phases);
    const definitionAssetIds = extractCanonicalIds(definition.assets);
    const definitionDependencyIds = extractCanonicalIds(
      definition.dependencies
    );
    const definitionTransitionIds = extractCanonicalIds(
      definition.transitions
    );

    findings.push(
      ...validateLocalReferences({
        entry,
        references: entry.phaseReferences,
        availableIds: definitionPhaseIds,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_PHASE_REFERENCE",
        label: "phase",
        path: "phaseReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );

    findings.push(
      ...validateLocalReferences({
        entry,
        references: entry.assetReferences,
        availableIds: definitionAssetIds,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_ASSET_REFERENCE",
        label: "asset",
        path: "assetReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );

    findings.push(
      ...validateLocalReferences({
        entry,
        references: entry.dependencyReferences,
        availableIds: definitionDependencyIds,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_DEPENDENCY_REFERENCE",
        label: "dependency",
        path: "dependencyReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );

    findings.push(
      ...validateLocalReferences({
        entry,
        references: entry.transitionReferences,
        availableIds: definitionTransitionIds,
        code: "LIFECYCLE_PRIVACY_UNKNOWN_TRANSITION_REFERENCE",
        label: "transition",
        path: "transitionReferences",
        allowUnknownReferences: this.configuration.allowUnknownReferences
      })
    );
  }

  #validateCrossStageCoherence(entry, context, findings) {
    const lifecycleEntry = findContextEntry(
      context.lifecycleRegistry,
      entry.lifecycleDefinitionId
    );

    if (
      context.lifecycleRegistry.hasEntries &&
      !lifecycleEntry
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_REGISTRY_INCONSISTENCY",
          "high",
          `Lifecycle definition "${entry.lifecycleDefinitionId}" is not present in the supplied registry context.`,
          "lifecycleDefinitionId"
        )
      );
    }

    this.#validateContextReference({
      entry,
      contextObject: context.governance,
      reference: entry.governanceReference,
      contextName: "governance",
      missingCode: "LIFECYCLE_PRIVACY_GOVERNANCE_ALIGNMENT_MISSING",
      inconsistentCode: "LIFECYCLE_PRIVACY_GOVERNANCE_INCONSISTENCY",
      findings
    });

    this.#validateContextReference({
      entry,
      contextObject: context.compliance,
      reference: entry.complianceReference,
      contextName: "compliance",
      missingCode: "LIFECYCLE_PRIVACY_COMPLIANCE_ALIGNMENT_MISSING",
      inconsistentCode: "LIFECYCLE_PRIVACY_COMPLIANCE_INCONSISTENCY",
      findings
    });

    this.#validateContextReference({
      entry,
      contextObject: context.audit,
      reference: entry.auditReference,
      contextName: "audit",
      missingCode: "LIFECYCLE_PRIVACY_AUDIT_ALIGNMENT_MISSING",
      inconsistentCode: "LIFECYCLE_PRIVACY_AUDIT_INCONSISTENCY",
      findings
    });

    this.#validateContextReference({
      entry,
      contextObject: context.risk,
      reference: entry.riskReference,
      contextName: "risk",
      missingCode: "LIFECYCLE_PRIVACY_RISK_ALIGNMENT_MISSING",
      inconsistentCode: "LIFECYCLE_PRIVACY_RISK_INCONSISTENCY",
      findings
    });

    this.#validateContextReference({
      entry,
      contextObject: context.security,
      reference: entry.securityReference,
      contextName: "security",
      missingCode: "LIFECYCLE_PRIVACY_SECURITY_ALIGNMENT_MISSING",
      inconsistentCode: "LIFECYCLE_PRIVACY_SECURITY_INCONSISTENCY",
      findings,
      required:
        this.configuration.requireSecurityAlignment &&
        entry.containsPersonalData
    });

    if (
      entry.containsPersonalData &&
      context.security.hasEntries &&
      isContextEvaluationNegative(context.security)
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_SECURITY_EVALUATION_NEGATIVE",
          "critical",
          "The supplied security context is not compliant or contains blocking findings.",
          "securityReference"
        )
      );
    }

    if (
      ["high", "critical"].includes(entry.privacyRisk.level) &&
      context.risk.hasEntries &&
      !contextContainsSubject(context.risk, entry.lifecycleDefinitionId)
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_HIGH_RISK_NOT_ALIGNED_WITH_RISK_STAGE",
          "high",
          "High or critical privacy risk is not represented in the supplied risk context.",
          "riskReference"
        )
      );
    }
  }

  #validateContextReference({
    entry,
    contextObject,
    reference,
    contextName,
    missingCode,
    inconsistentCode,
    findings,
    required = false
  }) {
    if (!contextObject.hasEntries) {
      return;
    }

    if (required && !reference) {
      findings.push(
        this.#entryFinding(
          entry,
          missingCode,
          "high",
          `A ${contextName} alignment reference is required.`,
          `${contextName}Reference`
        )
      );

      return;
    }

    if (
      reference &&
      !contextContainsReference(contextObject, reference)
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          inconsistentCode,
          "high",
          `${capitalize(contextName)} reference "${reference}" is not present in the supplied context.`,
          `${contextName}Reference`,
          {
            reference
          }
        )
      );
    }
  }

  #validateReviewAndValidity(entry, context, findings) {
    if (
      this.configuration.requireReviewMetadata &&
      !entry.review.status
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_REVIEW_STATUS_MISSING",
          "high",
          "Privacy review status is not declared.",
          "review.status"
        )
      );
    }

    if (
      entry.review.status &&
      !this.configuration.acceptedReviewStatuses.includes(
        entry.review.status
      )
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_REVIEW_STATUS_INVALID",
          "high",
          `Privacy review status "${entry.review.status}" is not accepted.`,
          "review.status"
        )
      );
    }

    if (
      ["active", "approved"].includes(entry.status) &&
      !["completed", "approved"].includes(entry.review.status)
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_ACTIVE_WITHOUT_COMPLETED_REVIEW",
          "high",
          `Privacy status "${entry.status}" is inconsistent with review status ` +
            `"${entry.review.status || "undefined"}".`,
          "review.status"
        )
      );
    }

    if (
      entry.review.validUntil &&
      context.currentDate &&
      compareIsoDates(entry.review.validUntil, context.currentDate) < 0 &&
      !this.configuration.allowExpiredAssessments
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_ASSESSMENT_EXPIRED",
          "critical",
          `Privacy assessment expired on "${entry.review.validUntil}".`,
          "review.validUntil",
          {
            currentDate: context.currentDate
          }
        )
      );
    }

    if (
      entry.review.validFrom &&
      entry.review.validUntil &&
      compareIsoDates(entry.review.validFrom, entry.review.validUntil) > 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_VALIDITY_RANGE_INVALID",
          "high",
          "Privacy assessment validity start is later than its validity end.",
          "review"
        )
      );
    }

    if (
      entry.review.nextReviewAt &&
      entry.review.reviewedAt &&
      compareIsoDates(
        entry.review.nextReviewAt,
        entry.review.reviewedAt
      ) < 0
    ) {
      findings.push(
        this.#entryFinding(
          entry,
          "LIFECYCLE_PRIVACY_NEXT_REVIEW_DATE_INVALID",
          "high",
          "Next review date is earlier than the latest review date.",
          "review.nextReviewAt"
        )
      );
    }
  }

  #entryFinding(
    entry,
    code,
    severity,
    message,
    path,
    details = {}
  ) {
    return createFinding({
      code,
      severity,
      message,
      subjectType: "privacy-entry",
      subjectId: entry.id,
      path,
      details: {
        lifecycleDefinitionId: entry.lifecycleDefinitionId,
        ...details
      }
    });
  }

  #buildFindings(registryFindings, definitionEvaluations) {
    const findings = [
      ...registryFindings,
      ...definitionEvaluations.flatMap(
        (evaluation) => evaluation.findings
      )
    ];

    return sortFindings(deduplicateFindings(findings));
  }

  #buildIndices(
    privacyRegistry,
    definitionEvaluations,
    findings
  ) {
    return {
      privacyEntriesById: privacyRegistry.byId,

      privacyEntriesByLifecycleDefinitionId:
        privacyRegistry.byLifecycleDefinitionId,

      privacyEntriesByStatus: privacyRegistry.byStatus,

      privacyEntriesByDataClassification:
        privacyRegistry.byDataClassification,

      privacyEntriesByDataSubjectCategory:
        privacyRegistry.byDataSubjectCategory,

      privacyEntriesByLegalBasis:
        privacyRegistry.byLegalBasis,

      privacyEntriesByRiskLevel:
        privacyRegistry.byPrivacyRiskLevel,

      privacyEntriesByInternationalTransfer:
        privacyRegistry.byInternationalTransfer,

      definitionEvaluationsById: createObjectIndex(
        definitionEvaluations,
        (evaluation) => evaluation.definitionId
      ),

      definitionEvaluationsByStatus: createGroupedIndex(
        definitionEvaluations,
        (evaluation) => evaluation.status
      ),

      findingsByCode: createGroupedIndex(
        findings,
        (finding) => finding.code
      ),

      findingsBySeverity: createGroupedIndex(
        findings,
        (finding) => finding.severity
      ),

      findingsBySubjectId: createGroupedIndex(
        findings,
        (finding) => finding.subjectId
      )
    };
  }

  #buildSummary(
    definitions,
    privacyRegistry,
    definitionEvaluations,
    findings
  ) {
    const applicableEntries = privacyRegistry.entries.filter(
      (entry) => entry.applicable
    );

    const personalDataEntries = applicableEntries.filter(
      (entry) => entry.containsPersonalData
    );

    const sensitiveDataEntries = applicableEntries.filter(
      (entry) => entry.containsSensitiveData
    );

    const internationalTransferEntries = applicableEntries.filter(
      (entry) => entry.internationalTransfers.length > 0
    );

    const highRiskEntries = applicableEntries.filter((entry) =>
      ["high", "critical"].includes(entry.privacyRisk.level)
    );

    const expiredEntries = applicableEntries.filter(
      (entry) =>
        entry.review.status === "expired" ||
        entry.status === "expired"
    );

    const findingCounts = countFindingsBySeverity(findings);

    return {
      totalDefinitions: definitions.length,
      totalPrivacyEntries: privacyRegistry.entries.length,
      applicablePrivacyEntries: applicableEntries.length,
      nonApplicablePrivacyEntries:
        privacyRegistry.entries.length - applicableEntries.length,

      definitionsWithPrivacyMetadata:
        definitionEvaluations.filter(
          (evaluation) => evaluation.privacyEntryIds.length > 0
        ).length,

      definitionsWithoutPrivacyMetadata:
        definitionEvaluations.filter(
          (evaluation) => evaluation.privacyEntryIds.length === 0
        ).length,

      entriesContainingPersonalData: personalDataEntries.length,
      entriesContainingSensitiveData: sensitiveDataEntries.length,
      entriesWithInternationalTransfers:
        internationalTransferEntries.length,
      entriesWithHighOrCriticalPrivacyRisk: highRiskEntries.length,
      expiredPrivacyEntries: expiredEntries.length,

      compliantDefinitions:
        definitionEvaluations.filter(
          (evaluation) => evaluation.status === "compliant"
        ).length,

      conditionallyCompliantDefinitions:
        definitionEvaluations.filter(
          (evaluation) =>
            evaluation.status === "conditionally_compliant"
        ).length,

      definitionsRequiringAttention:
        definitionEvaluations.filter(
          (evaluation) =>
            evaluation.status === "attention_required"
        ).length,

      nonCompliantDefinitions:
        definitionEvaluations.filter(
          (evaluation) =>
            evaluation.status === "non_compliant"
        ).length,

      invalidDefinitions:
        definitionEvaluations.filter(
          (evaluation) => evaluation.status === "invalid"
        ).length,

      notApplicableDefinitions:
        definitionEvaluations.filter(
          (evaluation) =>
            evaluation.status === "not_applicable"
        ).length,

      totalFindings: findings.length,
      findingCounts,

      averageDefinitionScore: calculateAverage(
        definitionEvaluations.map(
          (evaluation) => evaluation.score
        )
      )
    };
  }

  #buildEvaluation(summary, findings) {
    const status = determineOverallStatus(findings);

    const blockingFindingCodes = findings
      .filter((finding) =>
        ["critical", "high"].includes(finding.severity)
      )
      .map((finding) => finding.code)
      .filter(uniqueValue)
      .sort();

    return {
      status,
      valid: !findings.some(
        (finding) => finding.severity === "critical"
      ),
      compliant:
        findings.every(
          (finding) =>
            finding.severity === "info" ||
            finding.severity === "low"
        ) &&
        summary.definitionsWithoutPrivacyMetadata === 0,
      score: calculateScore(findings, this.configuration),
      blockingFindingCodes,
      evaluatedDefinitions: summary.totalDefinitions,
      evaluatedPrivacyEntries: summary.totalPrivacyEntries
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Normalizzazione                                                            */
/* -------------------------------------------------------------------------- */

function normalizeDefinition(definition, index) {
  const source = normalizeObject(definition);

  return {
    ...deepClone(source),

    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.definitionId,
        source.lifecycleId,
        source.identifier,
        `lifecycle-definition-${index + 1}`
      )
    ),

    type: normalizeToken(
      firstDefined(source.type, source.definitionType, "lifecycle")
    ),

    status: normalizeToken(
      firstDefined(source.status, source.lifecycleStatus, "draft")
    ),

    metadata: normalizeObject(source.metadata),

    phases: normalizeArray(source.phases),
    assets: normalizeArray(source.assets),
    dependencies: normalizeArray(source.dependencies),
    transitions: normalizeArray(source.transitions)
  };
}

function normalizePrivacyDeclaration(declaration, index) {
  const source = normalizeObject(declaration);

  return {
    ...deepClone(source),

    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.privacyId,
        source.identifier,
        `privacy-entry-${index + 1}`
      )
    ),

    lifecycleDefinitionId: normalizeIdentifier(
      firstDefined(
        source.lifecycleDefinitionId,
        source.definitionId,
        source.lifecycleId
      )
    )
  };
}

function normalizeDataInventoryItem(item, index) {
  const source =
    typeof item === "string"
      ? { id: item, name: item }
      : normalizeObject(item);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.dataId,
        source.identifier,
        source.name,
        `data-item-${index + 1}`
      )
    ),

    name: normalizeOptionalString(
      firstDefined(source.name, source.label)
    ),

    description: normalizeOptionalString(source.description),

    classification: normalizeToken(
      firstDefined(
        source.classification,
        source.dataClassification,
        source.category
      )
    ),

    personalData: normalizeBoolean(
      firstDefined(source.personalData, source.isPersonalData, true),
      true
    ),

    sensitive: normalizeBoolean(
      firstDefined(
        source.sensitive,
        source.isSensitive,
        source.specialCategory,
        false
      ),
      false
    ),

    specialCondition: normalizeOptionalString(
      firstDefined(
        source.specialCondition,
        source.processingCondition,
        source.article9Condition,
        source.article10Condition
      )
    ),

    source: normalizeOptionalString(
      firstDefined(source.source, source.origin)
    ),

    format: normalizeOptionalString(source.format),

    locationReferences: normalizeReferenceList(
      firstDefined(
        source.locationReferences,
        source.locations,
        source.storageLocations,
        []
      )
    ),

    owner: normalizePartyReference(source.owner),

    metadata: normalizeObject(source.metadata)
  };
}

function normalizePurpose(purpose, index) {
  const source =
    typeof purpose === "string"
      ? { id: purpose, description: purpose }
      : normalizeObject(purpose);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.purposeId,
        source.identifier,
        source.name,
        `purpose-${index + 1}`
      )
    ),

    name: normalizeOptionalString(
      firstDefined(source.name, source.title)
    ),

    description: normalizeOptionalString(
      firstDefined(source.description, source.purpose)
    ),

    compatible: normalizeBoolean(
      firstDefined(source.compatible, source.isCompatible, true),
      true
    ),

    legalBasisReferences: normalizeReferenceList(
      firstDefined(
        source.legalBasisReferences,
        source.legalBases,
        source.legalBasisIds,
        []
      )
    ),

    dataReferences: normalizeReferenceList(
      firstDefined(
        source.dataReferences,
        source.dataItems,
        source.dataCategories,
        []
      )
    ),

    phaseReferences: normalizeReferenceList(
      firstDefined(
        source.phaseReferences,
        source.phases,
        []
      )
    ),

    metadata: normalizeObject(source.metadata)
  };
}

function normalizeLegalBasis(legalBasis, index) {
  const source =
    typeof legalBasis === "string"
      ? { id: legalBasis, type: legalBasis }
      : normalizeObject(legalBasis);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.legalBasisId,
        source.identifier,
        source.type,
        `legal-basis-${index + 1}`
      )
    ),

    type: normalizeToken(
      firstDefined(source.type, source.basis, source.legalBasis)
    ),

    description: normalizeOptionalString(source.description),

    regulationReference: normalizeOptionalString(
      firstDefined(
        source.regulationReference,
        source.legalReference
      )
    ),

    assessmentReference: normalizeOptionalString(
      firstDefined(
        source.assessmentReference,
        source.balanceTestReference,
        source.liaReference
      )
    ),

    valid: normalizeBoolean(
      firstDefined(source.valid, source.isValid, true),
      true
    ),

    metadata: normalizeObject(source.metadata)
  };
}

function normalizeProcessingActivity(activity, index) {
  const source =
    typeof activity === "string"
      ? { id: activity, operation: activity }
      : normalizeObject(activity);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.activityId,
        source.identifier,
        source.name,
        `processing-activity-${index + 1}`
      )
    ),

    name: normalizeOptionalString(
      firstDefined(source.name, source.title)
    ),

    operation: normalizeToken(
      firstDefined(
        source.operation,
        source.processingOperation,
        source.type
      )
    ),

    purposeReferences: normalizeReferenceList(
      firstDefined(
        source.purposeReferences,
        source.purposes,
        []
      )
    ),

    legalBasisReferences: normalizeReferenceList(
      firstDefined(
        source.legalBasisReferences,
        source.legalBases,
        []
      )
    ),

    dataReferences: normalizeReferenceList(
      firstDefined(
        source.dataReferences,
        source.dataItems,
        []
      )
    ),

    phaseReferences: normalizeReferenceList(
      firstDefined(
        source.phaseReferences,
        source.phases,
        []
      )
    ),

    automated: normalizeBoolean(
      firstDefined(source.automated, source.isAutomated, false),
      false
    ),

    profiling: normalizeBoolean(
      firstDefined(source.profiling, source.includesProfiling, false),
      false
    ),

    automatedDecisionMaking: normalizeBoolean(
      firstDefined(
        source.automatedDecisionMaking,
        source.includesAutomatedDecisionMaking,
        false
      ),
      false
    ),

    metadata: normalizeObject(source.metadata)
  };
}

function normalizePrivacyRoles(roles) {
  const source = normalizeObject(roles);

  return {
    controllers: normalizePartyCollection(
      firstDefined(
        source.controllers,
        source.controller,
        []
      ),
      "controller"
    ),

    jointControllers: normalizePartyCollection(
      firstDefined(
        source.jointControllers,
        source.jointController,
        []
      ),
      "joint-controller"
    ),

    processors: normalizePartyCollection(
      firstDefined(
        source.processors,
        source.processor,
        []
      ),
      "processor"
    ),

    subProcessors: normalizePartyCollection(
      firstDefined(
        source.subProcessors,
        source.subProcessor,
        []
      ),
      "sub-processor"
    ),

    authorizedSubjects: normalizePartyCollection(
      firstDefined(
        source.authorizedSubjects,
        source.authorizedPersons,
        []
      ),
      "authorized-subject"
    ),

    dataProtectionOfficer: normalizePartyReference(
      firstDefined(
        source.dataProtectionOfficer,
        source.dpo
      )
    )
  };
}

function normalizePartyCollection(value, role) {
  return normalizeArray(value)
    .map((party) => ({
      ...normalizePartyReference(party),
      role,
      agreementReference: normalizeOptionalString(
        normalizeObject(party).agreementReference
      ),
      arrangementReference: normalizeOptionalString(
        normalizeObject(party).arrangementReference
      ),
      instructionReference: normalizeOptionalString(
        normalizeObject(party).instructionReference
      )
    }))
    .sort(compareByCanonicalId);
}

function normalizePrivacyPrinciples(principles) {
  const source = normalizeObject(principles);

  return {
    lawfulness: normalizePrinciple(source.lawfulness),
    fairness: normalizePrinciple(source.fairness),
    transparency: normalizePrinciple(source.transparency),

    purposeLimitation: normalizePrinciple(
      firstDefined(
        source.purposeLimitation,
        source.purpose_limitation
      )
    ),

    dataMinimization: normalizePrinciple(
      firstDefined(
        source.dataMinimization,
        source.dataMinimisation,
        source.data_minimization
      )
    ),

    accuracy: normalizePrinciple(source.accuracy),

    storageLimitation: normalizePrinciple(
      firstDefined(
        source.storageLimitation,
        source.storage_limitation
      )
    ),

    integrityAndConfidentiality: normalizePrinciple(
      firstDefined(
        source.integrityAndConfidentiality,
        source.integrityConfidentiality,
        source.integrity_and_confidentiality
      )
    ),

    accountability: normalizePrinciple(source.accountability)
  };
}

function normalizePrinciple(value) {
  if (typeof value === "boolean") {
    return {
      declared: value,
      status: value ? "declared" : "not-declared",
      controlReferences: [],
      evidenceReferences: []
    };
  }

  const source = normalizeObject(value);

  return {
    declared: normalizeBoolean(
      firstDefined(source.declared, source.applicable, source.enabled, false),
      false
    ),

    status: normalizeToken(
      firstDefined(source.status, source.state)
    ),

    controlReferences: normalizeReferenceList(
      firstDefined(
        source.controlReferences,
        source.controls,
        []
      )
    ),

    evidenceReferences: normalizeReferenceList(
      firstDefined(
        source.evidenceReferences,
        source.evidence,
        []
      )
    )
  };
}

function normalizeConsentMetadata(consent) {
  const source = normalizeObject(consent);

  return {
    applicable: normalizeBoolean(
      firstDefined(source.applicable, source.required, false),
      false
    ),

    captureMethod: normalizeOptionalString(
      firstDefined(source.captureMethod, source.collectionMethod)
    ),

    evidenceReference: normalizeOptionalString(
      firstDefined(
        source.evidenceReference,
        source.consentRecordReference
      )
    ),

    granular: normalizeBoolean(
      firstDefined(source.granular, source.isGranular, false),
      false
    ),

    informed: normalizeBoolean(
      firstDefined(source.informed, source.isInformed, false),
      false
    ),

    freelyGiven: normalizeBoolean(
      firstDefined(
        source.freelyGiven,
        source.isFreelyGiven,
        false
      ),
      false
    ),

    unambiguous: normalizeBoolean(
      firstDefined(
        source.unambiguous,
        source.isUnambiguous,
        false
      ),
      false
    ),

    withdrawalSupported: normalizeBoolean(
      firstDefined(
        source.withdrawalSupported,
        source.canWithdraw,
        false
      ),
      false
    ),

    preferenceManagementDeclared: normalizeBoolean(
      firstDefined(
        source.preferenceManagementDeclared,
        source.preferenceManagement,
        false
      ),
      false
    ),

    renewalRequired: normalizeBoolean(
      firstDefined(source.renewalRequired, false),
      false
    ),

    validUntil: normalizeDateValue(source.validUntil)
  };
}

function normalizeDataSubjectRight(right, index) {
  const source =
    typeof right === "string"
      ? { id: right, type: right }
      : normalizeObject(right);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.rightId,
        source.identifier,
        source.type,
        `data-subject-right-${index + 1}`
      )
    ),

    type: normalizeToken(
      firstDefined(source.type, source.right)
    ),

    applicable: normalizeBoolean(
      firstDefined(source.applicable, true),
      true
    ),

    requestChannelDeclared: normalizeBoolean(
      firstDefined(
        source.requestChannelDeclared,
        Boolean(source.requestChannel),
        false
      ),
      false
    ),

    requestChannel: normalizeOptionalString(source.requestChannel),

    responseTimeframe: normalizeOptionalString(
      firstDefined(
        source.responseTimeframe,
        source.timeframe,
        source.deadline
      )
    ),

    identityVerificationDeclared: normalizeBoolean(
      firstDefined(
        source.identityVerificationDeclared,
        Boolean(source.identityVerification),
        false
      ),
      false
    ),

    exceptionReferences: normalizeReferenceList(
      firstDefined(
        source.exceptionReferences,
        source.exceptions,
        []
      )
    ),

    procedureReference: normalizeOptionalString(
      firstDefined(
        source.procedureReference,
        source.workflowReference
      )
    )
  };
}

function normalizeDesignControl(control) {
  if (typeof control === "boolean") {
    return {
      declared: control,
      status: control ? "implemented" : "not-declared",
      controlReferences: [],
      evidenceReferences: []
    };
  }

  const source = normalizeObject(control);

  return {
    declared: normalizeBoolean(
      firstDefined(source.declared, source.applicable, false),
      false
    ),

    status: normalizeToken(
      firstDefined(source.status, source.state)
    ),

    controlReferences: normalizeReferenceList(
      firstDefined(
        source.controlReferences,
        source.controls,
        []
      )
    ),

    evidenceReferences: normalizeReferenceList(
      firstDefined(
        source.evidenceReferences,
        source.evidence,
        []
      )
    ),

    description: normalizeOptionalString(source.description)
  };
}

function normalizePrivacyRisk(risk) {
  const source = normalizeObject(risk);

  return {
    assessed: normalizeBoolean(
      firstDefined(
        source.assessed,
        source.isAssessed,
        Boolean(source.level),
        false
      ),
      false
    ),

    level: normalizeToken(
      firstDefined(
        source.level,
        source.riskLevel,
        "not-assessed"
      )
    ),

    inherentLevel: normalizeToken(
      firstDefined(
        source.inherentLevel,
        source.inherentRisk,
        "not-assessed"
      )
    ),

    residualLevel: normalizeToken(
      firstDefined(
        source.residualLevel,
        source.residualRisk,
        source.level,
        "not-assessed"
      )
    ),

    status: normalizeToken(
      firstDefined(source.status, source.treatmentStatus)
    ),

    owner: normalizePartyReference(source.owner),

    controlReferences: normalizeReferenceList(
      firstDefined(
        source.controlReferences,
        source.controls,
        []
      )
    ),

    treatmentReferences: normalizeReferenceList(
      firstDefined(
        source.treatmentReferences,
        source.treatments,
        []
      )
    ),

    assessmentReference: normalizeOptionalString(
      source.assessmentReference
    )
  };
}

function normalizeImpactAssessment(assessment, index) {
  const source =
    typeof assessment === "string"
      ? { id: assessment }
      : normalizeObject(assessment);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.assessmentId,
        source.dpiaId,
        source.identifier,
        `privacy-impact-assessment-${index + 1}`
      )
    ),

    type: normalizeToken(
      firstDefined(
        source.type,
        source.assessmentType,
        "data-protection-impact-assessment"
      )
    ),

    required: normalizeBoolean(
      firstDefined(source.required, source.mandatory, false),
      false
    ),

    status: normalizeToken(
      firstDefined(source.status, source.state)
    ),

    owner: normalizePartyReference(source.owner),

    approvalStatus: normalizeToken(
      firstDefined(
        source.approvalStatus,
        source.approval?.status
      )
    ),

    approvalReference: normalizeOptionalString(
      firstDefined(
        source.approvalReference,
        source.approval?.reference
      )
    ),

    residualRiskLevel: normalizeToken(
      firstDefined(
        source.residualRiskLevel,
        source.residualRisk,
        "not-assessed"
      )
    ),

    consultationRequired: normalizeBoolean(
      firstDefined(
        source.consultationRequired,
        source.priorConsultationRequired,
        false
      ),
      false
    ),

    consultationReference: normalizeOptionalString(
      firstDefined(
        source.consultationReference,
        source.priorConsultationReference
      )
    ),

    reviewedAt: normalizeDateValue(source.reviewedAt),
    validUntil: normalizeDateValue(source.validUntil),

    evidenceReferences: normalizeReferenceList(
      firstDefined(
        source.evidenceReferences,
        source.evidence,
        []
      )
    )
  };
}

function normalizeInternationalTransfer(transfer, index) {
  const source =
    typeof transfer === "string"
      ? { id: transfer, destination: transfer }
      : normalizeObject(transfer);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.transferId,
        source.identifier,
        `international-transfer-${index + 1}`
      )
    ),

    destination: normalizeOptionalString(
      firstDefined(
        source.destination,
        source.destinationCountry,
        source.country
      )
    ),

    recipientReference: normalizeOptionalString(
      firstDefined(
        source.recipientReference,
        source.recipientId
      )
    ),

    mechanism: normalizeToken(
      firstDefined(
        source.mechanism,
        source.transferMechanism,
        source.safeguardType
      )
    ),

    safeguardReferences: normalizeReferenceList(
      firstDefined(
        source.safeguardReferences,
        source.safeguards,
        []
      )
    ),

    requiresTransferImpactAssessment: normalizeBoolean(
      firstDefined(
        source.requiresTransferImpactAssessment,
        source.tiaRequired,
        false
      ),
      false
    ),

    transferImpactAssessmentReference: normalizeOptionalString(
      firstDefined(
        source.transferImpactAssessmentReference,
        source.tiaReference
      )
    ),

    onwardTransfersAllowed: normalizeBoolean(
      firstDefined(source.onwardTransfersAllowed, false),
      false
    ),

    status: normalizeToken(
      firstDefined(source.status, source.state)
    )
  };
}

function normalizeRetentionMetadata(retention) {
  const source = normalizeObject(retention);

  return {
    declared: normalizeBoolean(
      firstDefined(
        source.declared,
        source.applicable,
        Boolean(source.period || source.criteria),
        false
      ),
      false
    ),

    period: normalizeOptionalString(
      firstDefined(
        source.period,
        source.duration,
        source.retentionPeriod
      )
    ),

    criteria: normalizeOptionalString(
      firstDefined(
        source.criteria,
        source.retentionCriteria
      )
    ),

    policyReference: normalizeOptionalString(
      firstDefined(
        source.policyReference,
        source.retentionPolicyReference
      )
    ),

    legalHoldSupported: normalizeBoolean(
      firstDefined(source.legalHoldSupported, false),
      false
    ),

    reviewFrequency: normalizeOptionalString(
      source.reviewFrequency
    )
  };
}

function normalizeDeletionMetadata(deletion) {
  const source = normalizeObject(deletion);

  return {
    declared: normalizeBoolean(
      firstDefined(
        source.declared,
        source.applicable,
        Boolean(source.methodReference),
        false
      ),
      false
    ),

    methodReference: normalizeOptionalString(
      firstDefined(
        source.methodReference,
        source.deletionMethodReference
      )
    ),

    triggerReferences: normalizeReferenceList(
      firstDefined(
        source.triggerReferences,
        source.triggers,
        []
      )
    ),

    verificationDeclared: normalizeBoolean(
      firstDefined(
        source.verificationDeclared,
        source.verifiedDeletion,
        false
      ),
      false
    ),

    evidenceReferences: normalizeReferenceList(
      firstDefined(
        source.evidenceReferences,
        source.evidence,
        []
      )
    )
  };
}

function normalizeTransformationMetadata(transformation) {
  const source = normalizeObject(transformation);

  return {
    declared: normalizeBoolean(
      firstDefined(
        source.declared,
        source.applicable,
        Boolean(source.methodReference),
        false
      ),
      false
    ),

    methodReference: normalizeOptionalString(
      firstDefined(
        source.methodReference,
        source.techniqueReference
      )
    ),

    reversible: normalizeBoolean(
      firstDefined(source.reversible, false),
      false
    ),

    keyManagementReference: normalizeOptionalString(
      source.keyManagementReference
    ),

    validationReference: normalizeOptionalString(
      source.validationReference
    )
  };
}

function normalizeRecipient(recipient, index) {
  const source =
    typeof recipient === "string"
      ? { id: recipient, name: recipient }
      : normalizeObject(recipient);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.recipientId,
        source.identifier,
        source.name,
        `recipient-${index + 1}`
      )
    ),

    name: normalizeOptionalString(source.name),

    type: normalizeToken(
      firstDefined(source.type, source.recipientType)
    ),

    external: normalizeBoolean(
      firstDefined(source.external, source.isExternal, false),
      false
    ),

    purposeReference: normalizeOptionalString(
      firstDefined(
        source.purposeReference,
        source.purposeId
      )
    ),

    legalBasisReference: normalizeOptionalString(
      firstDefined(
        source.legalBasisReference,
        source.legalBasisId
      )
    ),

    dataReferences: normalizeReferenceList(
      firstDefined(
        source.dataReferences,
        source.dataItems,
        []
      )
    ),

    agreementReference: normalizeOptionalString(
      source.agreementReference
    )
  };
}

function normalizeThirdParty(thirdParty, index) {
  const source =
    typeof thirdParty === "string"
      ? { id: thirdParty, name: thirdParty }
      : normalizeObject(thirdParty);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.thirdPartyId,
        source.vendorId,
        source.identifier,
        source.name,
        `third-party-${index + 1}`
      )
    ),

    name: normalizeOptionalString(source.name),

    role: normalizeToken(
      firstDefined(source.role, source.type)
    ),

    processesPersonalData: normalizeBoolean(
      firstDefined(
        source.processesPersonalData,
        source.personalDataAccess,
        false
      ),
      false
    ),

    agreementReference: normalizeOptionalString(
      firstDefined(
        source.agreementReference,
        source.dataProcessingAgreementReference
      )
    ),

    assessmentReference: normalizeOptionalString(
      firstDefined(
        source.assessmentReference,
        source.privacyAssessmentReference
      )
    ),

    securityAssessmentReference: normalizeOptionalString(
      source.securityAssessmentReference
    ),

    transferReferences: normalizeReferenceList(
      firstDefined(
        source.transferReferences,
        source.internationalTransfers,
        []
      )
    ),

    status: normalizeToken(
      firstDefined(source.status, source.state)
    )
  };
}

function normalizeBreachManagement(breachManagement) {
  const source = normalizeObject(breachManagement);

  return {
    declared: normalizeBoolean(
      firstDefined(
        source.declared,
        source.applicable,
        Boolean(source.procedureReference),
        false
      ),
      false
    ),

    owner: normalizePartyReference(source.owner),

    procedureReference: normalizeOptionalString(
      firstDefined(
        source.procedureReference,
        source.breachProcedureReference
      )
    ),

    assessmentProcedureReference: normalizeOptionalString(
      firstDefined(
        source.assessmentProcedureReference,
        source.riskAssessmentProcedureReference
      )
    ),

    authorityNotificationCriteriaDeclared: normalizeBoolean(
      firstDefined(
        source.authorityNotificationCriteriaDeclared,
        Boolean(source.authorityNotificationCriteria),
        false
      ),
      false
    ),

    dataSubjectNotificationCriteriaDeclared: normalizeBoolean(
      firstDefined(
        source.dataSubjectNotificationCriteriaDeclared,
        Boolean(source.dataSubjectNotificationCriteria),
        false
      ),
      false
    ),

    escalationReference: normalizeOptionalString(
      source.escalationReference
    ),

    registerReference: normalizeOptionalString(
      firstDefined(
        source.registerReference,
        source.breachRegisterReference
      )
    ),

    evidenceReferences: normalizeReferenceList(
      firstDefined(
        source.evidenceReferences,
        source.evidence,
        []
      )
    )
  };
}

function normalizeException(exception, index) {
  const source =
    typeof exception === "string"
      ? { id: exception, basis: exception }
      : normalizeObject(exception);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.exceptionId,
        source.identifier,
        `privacy-exception-${index + 1}`
      )
    ),

    type: normalizeToken(
      firstDefined(source.type, source.exceptionType)
    ),

    basis: normalizeOptionalString(
      firstDefined(
        source.basis,
        source.legalBasis,
        source.justification
      )
    ),

    owner: normalizePartyReference(source.owner),

    approvalReference: normalizeOptionalString(
      firstDefined(
        source.approvalReference,
        source.authorizationReference
      )
    ),

    validFrom: normalizeDateValue(source.validFrom),
    validUntil: normalizeDateValue(source.validUntil),

    compensatingControlReferences: normalizeReferenceList(
      firstDefined(
        source.compensatingControlReferences,
        source.compensatingControls,
        []
      )
    ),

    status: normalizeToken(
      firstDefined(source.status, source.state)
    )
  };
}

function normalizeReviewMetadata(review) {
  const source = normalizeObject(review);

  return {
    status: normalizeToken(
      firstDefined(source.status, source.reviewStatus)
    ),

    reviewer: normalizePartyReference(source.reviewer),

    reviewedAt: normalizeDateValue(
      firstDefined(source.reviewedAt, source.reviewDate)
    ),

    validFrom: normalizeDateValue(source.validFrom),
    validUntil: normalizeDateValue(source.validUntil),

    nextReviewAt: normalizeDateValue(
      firstDefined(source.nextReviewAt, source.nextReviewDate)
    ),

    evidenceReferences: normalizeReferenceList(
      firstDefined(
        source.evidenceReferences,
        source.evidence,
        []
      )
    )
  };
}

/* -------------------------------------------------------------------------- */
/* Registry e contesti                                                        */
/* -------------------------------------------------------------------------- */

function normalizeRegistry(registry) {
  const source = normalizeObject(registry);

  const entries = normalizeArray(
    firstDefined(
      source.entries,
      source.definitions,
      source.items,
      source.registry,
      []
    )
  );

  return {
    hasEntries:
      entries.length > 0 ||
      Object.keys(normalizeObject(source.byId)).length > 0,

    entries: entries
      .map((entry, index) => ({
        ...normalizeObject(entry),
        id: normalizeIdentifier(
          firstDefined(
            normalizeObject(entry).id,
            normalizeObject(entry).definitionId,
            `registry-entry-${index + 1}`
          )
        )
      }))
      .sort(compareByCanonicalId),

    byId: normalizeObject(source.byId)
  };
}

function normalizeReferenceCollection(collection) {
  const source = normalizeObject(collection);

  const values = Array.isArray(collection)
    ? collection
    : normalizeArray(
        firstDefined(
          source.entries,
          source.items,
          source.definitions,
          source.references,
          []
        )
      );

  const ids = values
    .map((value) =>
      normalizeIdentifier(
        typeof value === "string"
          ? value
          : firstDefined(
              normalizeObject(value).id,
              normalizeObject(value).identifier,
              normalizeObject(value).reference
            )
      )
    )
    .filter(Boolean)
    .sort();

  return {
    hasEntries:
      ids.length > 0 ||
      Object.keys(normalizeObject(source.byId)).length > 0,

    ids,
    byId: normalizeObject(source.byId)
  };
}

function findContextEntry(registry, id) {
  if (!id) {
    return null;
  }

  if (registry.byId[id]) {
    return registry.byId[id];
  }

  return (
    registry.entries.find((entry) => entry.id === id) ||
    null
  );
}

function contextContainsReference(contextObject, reference) {
  if (!reference) {
    return false;
  }

  if (contextObject.byId?.[reference]) {
    return true;
  }

  return collectContextIds(contextObject).has(reference);
}

function contextContainsSubject(contextObject, subjectId) {
  if (!subjectId) {
    return false;
  }

  const entries = collectContextEntries(contextObject);

  return entries.some((entry) => {
    const source = normalizeObject(entry);

    return [
      source.id,
      source.subjectId,
      source.definitionId,
      source.lifecycleDefinitionId,
      source.riskId,
      source.securityId
    ]
      .map(normalizeIdentifier)
      .includes(subjectId);
  });
}

function isContextEvaluationNegative(contextObject) {
  const source = normalizeObject(contextObject);
  const evaluation = normalizeObject(
    firstDefined(
      source.evaluation,
      source.overallEvaluation,
      source.summary?.evaluation
    )
  );

  const status = normalizeToken(
    firstDefined(
      evaluation.status,
      source.status,
      source.summary?.status
    )
  );

  return [
    "invalid",
    "non-compliant",
    "non_compliant",
    "failed",
    "critical",
    "blocked"
  ].includes(status);
}

function collectContextEntries(contextObject) {
  const source = normalizeObject(contextObject);

  return normalizeArray(
    firstDefined(
      source.entries,
      source.evaluations,
      source.definitionEvaluations,
      source.riskEvaluations,
      source.securityEvaluations,
      source.registry?.entries,
      source.riskRegistry?.entries,
      source.securityRegistry?.entries,
      []
    )
  );
}

function collectContextIds(contextObject) {
  const ids = new Set();

  for (const entry of collectContextEntries(contextObject)) {
    const source = normalizeObject(entry);

    [
      source.id,
      source.subjectId,
      source.definitionId,
      source.lifecycleDefinitionId,
      source.evaluationId
    ]
      .map(normalizeIdentifier)
      .filter(Boolean)
      .forEach((id) => ids.add(id));
  }

  Object.keys(normalizeObject(contextObject.byId)).forEach((id) =>
    ids.add(id)
  );

  return ids;
}

/* -------------------------------------------------------------------------- */
/* Findings, indici ed evaluation                                             */
/* -------------------------------------------------------------------------- */

function createFinding({
  code,
  severity,
  message,
  subjectType,
  subjectId,
  path,
  details = {}
}) {
  return {
    id: normalizeIdentifier(
      `${code}.${subjectType}.${subjectId}.${path || "root"}`
    ),

    code: normalizeToken(code).toUpperCase().replace(/-/g, "_"),
    severity: normalizeToken(severity) || "medium",
    message: normalizeOptionalString(message),
    subjectType: normalizeToken(subjectType),
    subjectId: normalizeIdentifier(subjectId),
    path: normalizeOptionalString(path),
    details: normalizeObject(details)
  };
}

function sortFindings(findings) {
  return [...findings].sort((left, right) => {
    const severityComparison =
      (FINDING_SEVERITY_ORDER[left.severity] ?? 99) -
      (FINDING_SEVERITY_ORDER[right.severity] ?? 99);

    if (severityComparison !== 0) {
      return severityComparison;
    }

    const codeComparison = left.code.localeCompare(right.code);

    if (codeComparison !== 0) {
      return codeComparison;
    }

    const subjectComparison = left.subjectId.localeCompare(
      right.subjectId
    );

    if (subjectComparison !== 0) {
      return subjectComparison;
    }

    return (left.path || "").localeCompare(right.path || "");
  });
}

function deduplicateFindings(findings) {
  const findingsByKey = new Map();

  for (const finding of findings) {
    const key = [
      finding.code,
      finding.severity,
      finding.subjectType,
      finding.subjectId,
      finding.path
    ].join("|");

    if (!findingsByKey.has(key)) {
      findingsByKey.set(key, finding);
    }
  }

  return [...findingsByKey.values()];
}

function countFindingsBySeverity(findings) {
  return {
    critical: findings.filter(
      (finding) => finding.severity === "critical"
    ).length,

    high: findings.filter(
      (finding) => finding.severity === "high"
    ).length,

    medium: findings.filter(
      (finding) => finding.severity === "medium"
    ).length,

    low: findings.filter(
      (finding) => finding.severity === "low"
    ).length,

    info: findings.filter(
      (finding) => finding.severity === "info"
    ).length
  };
}

function calculateScore(findings, configuration) {
  const penalty = findings.reduce(
    (total, finding) =>
      total +
      (configuration.severityWeights[finding.severity] || 0),
    0
  );

  return Math.max(0, Math.min(100, 100 - penalty));
}

function calculateAverage(values) {
  if (values.length === 0) {
    return 100;
  }

  const total = values.reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  return Number((total / values.length).toFixed(2));
}

function determineEvaluationStatus(
  findings,
  hasPrivacyMetadata,
  notApplicable
) {
  if (notApplicable) {
    return "not_applicable";
  }

  if (!hasPrivacyMetadata) {
    return "invalid";
  }

  if (
    findings.some((finding) => finding.severity === "critical")
  ) {
    return "non_compliant";
  }

  if (findings.some((finding) => finding.severity === "high")) {
    return "attention_required";
  }

  if (
    findings.some((finding) => finding.severity === "medium")
  ) {
    return "conditionally_compliant";
  }

  return "compliant";
}

function determineOverallStatus(findings) {
  if (
    findings.some((finding) => finding.severity === "critical")
  ) {
    return "non_compliant";
  }

  if (findings.some((finding) => finding.severity === "high")) {
    return "attention_required";
  }

  if (
    findings.some((finding) => finding.severity === "medium")
  ) {
    return "conditionally_compliant";
  }

  return "compliant";
}

function createObjectIndex(items, keySelector) {
  const result = {};

  for (const item of [...items].sort(compareByCanonicalId)) {
    const key = normalizeIdentifier(keySelector(item));

    if (key && result[key] === undefined) {
      result[key] = item;
    }
  }

  return result;
}

function createGroupedIndex(items, keySelector) {
  const result = {};

  for (const item of items) {
    const key = normalizeIdentifier(
      keySelector(item) || "undefined"
    );

    if (!result[key]) {
      result[key] = [];
    }

    result[key].push(item);
  }

  for (const key of Object.keys(result)) {
    result[key] = result[key].sort(compareByCanonicalId);
  }

  return sortObjectKeys(result);
}

function createGroupedMultiValueIndex(items, valuesSelector) {
  const result = {};

  for (const item of items) {
    const values = normalizeStringArray(valuesSelector(item));

    for (const value of values) {
      const key = normalizeIdentifier(value || "undefined");

      if (!result[key]) {
        result[key] = [];
      }

      if (
        !result[key].some(
          (existingItem) =>
            canonicalItemId(existingItem) === canonicalItemId(item)
        )
      ) {
        result[key].push(item);
      }
    }
  }

  for (const key of Object.keys(result)) {
    result[key] = result[key].sort(compareByCanonicalId);
  }

  return sortObjectKeys(result);
}

/* -------------------------------------------------------------------------- */
/* Validazione riferimenti                                                    */
/* -------------------------------------------------------------------------- */

function validateReferenceCollection({
  entry,
  references,
  availableReferences,
  code,
  label,
  path,
  allowUnknownReferences
}) {
  if (!availableReferences.hasEntries) {
    return [];
  }

  const knownReferences = new Set([
    ...availableReferences.ids,
    ...Object.keys(availableReferences.byId)
  ]);

  return references
    .filter((reference) => !knownReferences.has(reference))
    .map((reference) =>
      createFinding({
        code,
        severity: allowUnknownReferences ? "low" : "high",
        message:
          `Privacy entry "${entry.id}" references unknown ${label} ` +
          `"${reference}".`,
        subjectType: "privacy-entry",
        subjectId: entry.id,
        path,
        details: {
          reference,
          lifecycleDefinitionId: entry.lifecycleDefinitionId
        }
      })
    );
}

function validateLocalReferences({
  entry,
  references,
  availableIds,
  code,
  label,
  path,
  allowUnknownReferences
}) {
  if (availableIds.size === 0) {
    return [];
  }

  return references
    .filter((reference) => !availableIds.has(reference))
    .map((reference) =>
      createFinding({
        code,
        severity: allowUnknownReferences ? "low" : "high",
        message:
          `Privacy entry "${entry.id}" references unknown Lifecycle ` +
          `${label} "${reference}".`,
        subjectType: "privacy-entry",
        subjectId: entry.id,
        path,
        details: {
          reference,
          lifecycleDefinitionId: entry.lifecycleDefinitionId
        }
      })
    );
}

/* -------------------------------------------------------------------------- */
/* Utility deterministiche e immutabili                                       */
/* -------------------------------------------------------------------------- */

function mergeConfiguration(baseConfiguration, customConfiguration) {
  const custom = normalizeObject(customConfiguration);

  return {
    ...deepClone(baseConfiguration),
    ...deepClone(custom),

    severityWeights: {
      ...deepClone(baseConfiguration.severityWeights),
      ...normalizeObject(custom.severityWeights)
    },

    acceptedPrivacyStatuses: normalizeConfiguredArray(
      custom.acceptedPrivacyStatuses,
      baseConfiguration.acceptedPrivacyStatuses
    ),

    acceptedDataClassifications: normalizeConfiguredArray(
      custom.acceptedDataClassifications,
      baseConfiguration.acceptedDataClassifications
    ),

    acceptedLegalBases: normalizeConfiguredArray(
      custom.acceptedLegalBases,
      baseConfiguration.acceptedLegalBases
    ),

    acceptedRiskLevels: normalizeConfiguredArray(
      custom.acceptedRiskLevels,
      baseConfiguration.acceptedRiskLevels
    ),

    acceptedReviewStatuses: normalizeConfiguredArray(
      custom.acceptedReviewStatuses,
      baseConfiguration.acceptedReviewStatuses
    ),

    acceptedControlStatuses: normalizeConfiguredArray(
      custom.acceptedControlStatuses,
      baseConfiguration.acceptedControlStatuses
    ),

    acceptedTransferMechanisms: normalizeConfiguredArray(
      custom.acceptedTransferMechanisms,
      baseConfiguration.acceptedTransferMechanisms
    ),

    acceptedRightTypes: normalizeConfiguredArray(
      custom.acceptedRightTypes,
      baseConfiguration.acceptedRightTypes
    )
  };
}

function normalizeConfiguredArray(customValue, defaultValue) {
  return normalizeStringArray(
    customValue === undefined ? defaultValue : customValue
  );
}

function normalizeObject(value) {
  if (
    value === null ||
    value === undefined ||
    Array.isArray(value) ||
    typeof value !== "object"
  ) {
    return {};
  }

  return value;
}

function normalizeArray(value) {
  if (value === null || value === undefined) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function normalizeStringArray(value) {
  return normalizeArray(value)
    .map((item) =>
      typeof item === "string"
        ? item
        : firstDefined(
            normalizeObject(item).id,
            normalizeObject(item).identifier,
            normalizeObject(item).reference,
            normalizeObject(item).name
          )
    )
    .map(normalizeIdentifier)
    .filter(Boolean)
    .filter(uniqueValue)
    .sort();
}

function normalizeReferenceList(value) {
  return normalizeStringArray(value);
}

function normalizePartyReference(value) {
  if (typeof value === "string") {
    return {
      id: normalizeIdentifier(value),
      name: normalizeOptionalString(value),
      type: "",
      authorityReference: ""
    };
  }

  const source = normalizeObject(value);

  return {
    id: normalizeIdentifier(
      firstDefined(
        source.id,
        source.partyId,
        source.identifier,
        source.reference,
        source.name
      )
    ),

    name: normalizeOptionalString(
      firstDefined(source.name, source.displayName)
    ),

    type: normalizeToken(
      firstDefined(source.type, source.partyType, source.role)
    ),

    authorityReference: normalizeOptionalString(
      firstDefined(
        source.authorityReference,
        source.authorizationReference
      )
    )
  };
}

function normalizeIdentifier(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[\s_/\\]+/g, "-")
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeToken(value) {
  return normalizeIdentifier(value);
}

function normalizeOptionalString(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function normalizeBoolean(value, fallback = false) {
  if (typeof value === "boolean") {
    return value;
  }

  if (value === "true" || value === 1 || value === "1") {
    return true;
  }

  if (value === "false" || value === 0 || value === "0") {
    return false;
  }

  return fallback;
}

function normalizeDateValue(value) {
  if (!value) {
    return "";
  }

  const stringValue = String(value).trim();
  const timestamp = Date.parse(stringValue);

  if (Number.isNaN(timestamp)) {
    return stringValue;
  }

  return new Date(timestamp).toISOString();
}

function compareIsoDates(left, right) {
  const leftTimestamp = Date.parse(left);
  const rightTimestamp = Date.parse(right);

  if (
    Number.isNaN(leftTimestamp) ||
    Number.isNaN(rightTimestamp)
  ) {
    return String(left).localeCompare(String(right));
  }

  return leftTimestamp - rightTimestamp;
}

function firstDefined(...values) {
  return values.find(
    (value) => value !== undefined && value !== null
  );
}

function extractCanonicalIds(values) {
  return new Set(
    normalizeArray(values)
      .map((value) =>
        normalizeIdentifier(
          typeof value === "string"
            ? value
            : firstDefined(
                normalizeObject(value).id,
                normalizeObject(value).identifier,
                normalizeObject(value).reference,
                normalizeObject(value).name
              )
        )
      )
      .filter(Boolean)
  );
}

function findDuplicateValues(values) {
  const occurrences = new Map();

  for (const value of values.filter(Boolean)) {
    occurrences.set(value, (occurrences.get(value) || 0) + 1);
  }

  return [...occurrences.entries()]
    .filter(([, count]) => count > 1)
    .map(([value]) => value)
    .sort();
}

function deduplicateById(items) {
  const result = [];
  const identifiers = new Set();

  for (const item of items) {
    if (!identifiers.has(item.id)) {
      identifiers.add(item.id);
      result.push(item);
    }
  }

  return result;
}

function canonicalItemId(item) {
  const source = normalizeObject(item);

  return normalizeIdentifier(
    firstDefined(
      source.id,
      source.definitionId,
      source.lifecycleDefinitionId,
      source.privacyEntryId,
      source.subjectId
    )
  );
}

function compareByCanonicalId(left, right) {
  const leftId = canonicalItemId(left);
  const rightId = canonicalItemId(right);

  const identifierComparison = leftId.localeCompare(rightId);

  if (identifierComparison !== 0) {
    return identifierComparison;
  }

  const leftStatus =
    EVALUATION_STATUS_ORDER[normalizeToken(left?.status)] ?? 99;

  const rightStatus =
    EVALUATION_STATUS_ORDER[normalizeToken(right?.status)] ?? 99;

  return leftStatus - rightStatus;
}

function sortObjectKeys(object) {
  return Object.keys(object)
    .sort()
    .reduce((result, key) => {
      result[key] = object[key];
      return result;
    }, {});
}

function uniqueValue(value, index, array) {
  return array.indexOf(value) === index;
}

function capitalize(value) {
  const stringValue = String(value || "");

  return stringValue
    ? `${stringValue.charAt(0).toUpperCase()}${stringValue.slice(1)}`
    : "";
}

function deepClone(value, seen = new WeakMap()) {
  if (
    value === null ||
    value === undefined ||
    typeof value !== "object"
  ) {
    return value;
  }

  if (seen.has(value)) {
    return seen.get(value);
  }

  if (Array.isArray(value)) {
    const clone = [];
    seen.set(value, clone);

    for (const item of value) {
      clone.push(deepClone(item, seen));
    }

    return clone;
  }

  const clone = {};
  seen.set(value, clone);

  for (const key of Object.keys(value).sort()) {
    clone[key] = deepClone(value[key], seen);
  }

  return clone;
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

  for (const key of Object.keys(value)) {
    deepFreeze(value[key], seen);
  }

  return Object.freeze(value);
}