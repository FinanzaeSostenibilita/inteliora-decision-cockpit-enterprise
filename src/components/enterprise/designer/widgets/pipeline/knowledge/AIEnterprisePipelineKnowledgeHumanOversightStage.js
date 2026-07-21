/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Human Oversight Stage
 *
 * Valuta esclusivamente dichiarazioni di human oversight Knowledge presenti in:
 *
 * - metadata
 * - configuration
 * - policy
 *
 * Lo stage è:
 *
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - completamente disaccoppiato dal Kernel
 *
 * Non esegue inferenze.
 * Non accede al runtime.
 * Non legge metriche, log o trace.
 * Non effettua chiamate esterne.
 * Non modifica i dati ricevuti.
 * Non utilizza timestamp o valori non deterministici.
 */

const STAGE_NAME = "AIEnterprisePipelineKnowledgeHumanOversightStage";

const STAGE_DOMAIN = "knowledge";

const STAGE_CAPABILITY = "human-oversight";

const REPORT_TYPE = "enterprise-knowledge-human-oversight-report";

const SUPPORTED_DECLARATIVE_SOURCES = Object.freeze([
    "metadata",
    "configuration",
    "policy"
]);

const HUMAN_OVERSIGHT_REQUIREMENTS = Object.freeze([
    Object.freeze({
        id: "human-oversight-requirements",
        category: "requirements",
        description: "Identificazione dei requisiti di human oversight Knowledge",
        paths: Object.freeze([
            "humanOversight.requirements",
            "humanOversightRequirements",
            "oversight.requirements"
        ])
    }),
    Object.freeze({
        id: "human-oversight-classification",
        category: "classification",
        description: "Classificazione dell'human oversight",
        paths: Object.freeze([
            "humanOversight.classification",
            "humanOversightClassification",
            "oversight.classification"
        ])
    }),
    Object.freeze({
        id: "human-oversight-categories",
        category: "classification",
        description: "Categorie di human oversight",
        paths: Object.freeze([
            "humanOversight.categories",
            "humanOversightCategories",
            "oversight.categories"
        ])
    }),
    Object.freeze({
        id: "human-oversight-types",
        category: "classification",
        description: "Tipologie di human oversight",
        paths: Object.freeze([
            "humanOversight.types",
            "humanOversightTypes",
            "oversight.types"
        ])
    }),
    Object.freeze({
        id: "human-oversight-scopes",
        category: "scope",
        description: "Ambiti di human oversight",
        paths: Object.freeze([
            "humanOversight.scopes",
            "humanOversightScopes",
            "oversight.scopes"
        ])
    }),
    Object.freeze({
        id: "human-oversight-ownership",
        category: "accountability",
        description: "Ownership dell'human oversight",
        paths: Object.freeze([
            "humanOversight.ownership",
            "humanOversightOwnership",
            "oversight.ownership"
        ])
    }),
    Object.freeze({
        id: "human-oversight-responsibilities",
        category: "accountability",
        description: "Responsabilità dell'human oversight",
        paths: Object.freeze([
            "humanOversight.responsibilities",
            "humanOversightResponsibilities",
            "oversight.responsibilities"
        ])
    }),
    Object.freeze({
        id: "human-oversight-accountability",
        category: "accountability",
        description: "Accountability dell'human oversight",
        paths: Object.freeze([
            "humanOversight.accountability",
            "humanOversightAccountability",
            "oversight.accountability"
        ])
    }),
    Object.freeze({
        id: "human-oversight-authority",
        category: "authority",
        description: "Autorità dell'human oversight",
        paths: Object.freeze([
            "humanOversight.authority",
            "humanOversightAuthority",
            "oversight.authority"
        ])
    }),
    Object.freeze({
        id: "human-oversight-decision-rights",
        category: "authority",
        description: "Diritti decisionali dell'human oversight",
        paths: Object.freeze([
            "humanOversight.decisionRights",
            "humanOversightDecisionRights",
            "oversight.decisionRights"
        ])
    }),
    Object.freeze({
        id: "human-oversight-approval-authority",
        category: "authority",
        description: "Autorità di approvazione dell'human oversight",
        paths: Object.freeze([
            "humanOversight.approvalAuthority",
            "humanOversightApprovalAuthority",
            "oversight.approvalAuthority"
        ])
    }),
    Object.freeze({
        id: "human-oversight-delegated-authority",
        category: "authority",
        description: "Autorità delegate per l'human oversight",
        paths: Object.freeze([
            "humanOversight.delegatedAuthority",
            "humanOversightDelegatedAuthority",
            "oversight.delegatedAuthority"
        ])
    }),
    Object.freeze({
        id: "human-oversight-policies",
        category: "governance",
        description: "Policy di human oversight applicabili",
        paths: Object.freeze([
            "humanOversight.policies",
            "humanOversightPolicies",
            "oversight.policies"
        ])
    }),
    Object.freeze({
        id: "human-oversight-standards",
        category: "governance",
        description: "Standard di human oversight applicabili",
        paths: Object.freeze([
            "humanOversight.standards",
            "humanOversightStandards",
            "oversight.standards"
        ])
    }),
    Object.freeze({
        id: "human-oversight-frameworks",
        category: "governance",
        description: "Framework di human oversight applicabili",
        paths: Object.freeze([
            "humanOversight.frameworks",
            "humanOversightFrameworks",
            "oversight.frameworks"
        ])
    }),
    Object.freeze({
        id: "human-oversight-controls",
        category: "controls",
        description: "Controlli di human oversight applicabili",
        paths: Object.freeze([
            "humanOversight.controls",
            "humanOversightControls",
            "oversight.controls"
        ])
    }),
    Object.freeze({
        id: "human-oversight-principles",
        category: "governance",
        description: "Principi di human oversight",
        paths: Object.freeze([
            "humanOversight.principles",
            "humanOversightPrinciples",
            "oversight.principles"
        ])
    }),
    Object.freeze({
        id: "human-oversight-objectives",
        category: "governance",
        description: "Obiettivi di human oversight",
        paths: Object.freeze([
            "humanOversight.objectives",
            "humanOversightObjectives",
            "oversight.objectives"
        ])
    }),
    Object.freeze({
        id: "human-oversight-criteria",
        category: "governance",
        description: "Criteri di human oversight",
        paths: Object.freeze([
            "humanOversight.criteria",
            "humanOversightCriteria",
            "oversight.criteria"
        ])
    }),
    Object.freeze({
        id: "human-oversight-constraints",
        category: "governance",
        description: "Vincoli di human oversight",
        paths: Object.freeze([
            "humanOversight.constraints",
            "humanOversightConstraints",
            "oversight.constraints"
        ])
    }),
    Object.freeze({
        id: "human-oversight-roles",
        category: "roles",
        description: "Ruoli umani di oversight Knowledge",
        paths: Object.freeze([
            "humanOversight.roles",
            "humanOversightRoles",
            "oversight.roles"
        ])
    }),
    Object.freeze({
        id: "human-reviewers",
        category: "roles",
        description: "Revisori umani delle definizioni Knowledge",
        paths: Object.freeze([
            "humanOversight.reviewers",
            "humanReviewers",
            "oversight.reviewers"
        ])
    }),
    Object.freeze({
        id: "human-approvers",
        category: "roles",
        description: "Approvatori umani delle definizioni Knowledge",
        paths: Object.freeze([
            "humanOversight.approvers",
            "humanApprovers",
            "oversight.approvers"
        ])
    }),
    Object.freeze({
        id: "human-supervisors",
        category: "roles",
        description: "Supervisori umani delle definizioni Knowledge",
        paths: Object.freeze([
            "humanOversight.supervisors",
            "humanSupervisors",
            "oversight.supervisors"
        ])
    }),
    Object.freeze({
        id: "human-escalation-authorities",
        category: "roles",
        description: "Autorità umane di escalation",
        paths: Object.freeze([
            "humanOversight.escalationAuthorities",
            "humanEscalationAuthorities",
            "oversight.escalationAuthorities"
        ])
    }),
    Object.freeze({
        id: "human-competence-requirements",
        category: "competence",
        description: "Requisiti di competenza per l'human oversight",
        paths: Object.freeze([
            "humanOversight.competenceRequirements",
            "humanCompetenceRequirements",
            "oversight.competenceRequirements"
        ])
    }),
    Object.freeze({
        id: "human-qualification-requirements",
        category: "competence",
        description: "Requisiti di qualificazione per l'human oversight",
        paths: Object.freeze([
            "humanOversight.qualificationRequirements",
            "humanQualificationRequirements",
            "oversight.qualificationRequirements"
        ])
    }),
    Object.freeze({
        id: "human-training-requirements",
        category: "competence",
        description: "Requisiti di formazione per l'human oversight",
        paths: Object.freeze([
            "humanOversight.trainingRequirements",
            "humanTrainingRequirements",
            "oversight.trainingRequirements"
        ])
    }),
    Object.freeze({
        id: "human-independence-requirements",
        category: "independence",
        description: "Requisiti di indipendenza dell'human oversight",
        paths: Object.freeze([
            "humanOversight.independenceRequirements",
            "humanIndependenceRequirements",
            "oversight.independenceRequirements"
        ])
    }),
    Object.freeze({
        id: "human-impartiality-requirements",
        category: "independence",
        description: "Requisiti di imparzialità dell'human oversight",
        paths: Object.freeze([
            "humanOversight.impartialityRequirements",
            "humanImpartialityRequirements",
            "oversight.impartialityRequirements"
        ])
    }),
    Object.freeze({
        id: "human-conflict-of-interest-controls",
        category: "independence",
        description: "Controlli dichiarativi sui conflitti di interesse",
        paths: Object.freeze([
            "humanOversight.conflictOfInterestControls",
            "humanConflictOfInterestControls",
            "oversight.conflictOfInterestControls"
        ])
    }),
    Object.freeze({
        id: "knowledge-review-requirements",
        category: "review",
        description: "Requisiti di revisione umana delle definizioni Knowledge",
        paths: Object.freeze([
            "humanOversight.knowledgeReviewRequirements",
            "knowledgeReviewRequirements",
            "oversight.knowledgeReviewRequirements"
        ])
    }),
    Object.freeze({
        id: "knowledge-validation-requirements",
        category: "review",
        description: "Requisiti di validazione umana delle definizioni Knowledge",
        paths: Object.freeze([
            "humanOversight.knowledgeValidationRequirements",
            "knowledgeValidationRequirements",
            "oversight.knowledgeValidationRequirements"
        ])
    }),
    Object.freeze({
        id: "knowledge-approval-requirements",
        category: "review",
        description: "Requisiti di approvazione umana delle definizioni Knowledge",
        paths: Object.freeze([
            "humanOversight.knowledgeApprovalRequirements",
            "knowledgeApprovalRequirements",
            "oversight.knowledgeApprovalRequirements"
        ])
    }),
    Object.freeze({
        id: "knowledge-publication-approval",
        category: "review",
        description: "Approvazione umana della pubblicazione Knowledge",
        paths: Object.freeze([
            "humanOversight.publicationApproval",
            "knowledgePublicationApproval",
            "oversight.publicationApproval"
        ])
    }),
    Object.freeze({
        id: "knowledge-disclosure-approval",
        category: "review",
        description: "Approvazione umana della disclosure Knowledge",
        paths: Object.freeze([
            "humanOversight.disclosureApproval",
            "knowledgeDisclosureApproval",
            "oversight.disclosureApproval"
        ])
    }),
    Object.freeze({
        id: "knowledge-change-approval",
        category: "change-management",
        description: "Approvazione umana delle modifiche Knowledge",
        paths: Object.freeze([
            "humanOversight.changeApproval",
            "knowledgeChangeApproval",
            "oversight.changeApproval"
        ])
    }),
    Object.freeze({
        id: "knowledge-version-approval",
        category: "change-management",
        description: "Approvazione umana del versionamento Knowledge",
        paths: Object.freeze([
            "humanOversight.versionApproval",
            "knowledgeVersionApproval",
            "oversight.versionApproval"
        ])
    }),
    Object.freeze({
        id: "knowledge-retirement-approval",
        category: "lifecycle",
        description: "Approvazione umana del ritiro delle definizioni Knowledge",
        paths: Object.freeze([
            "humanOversight.retirementApproval",
            "knowledgeRetirementApproval",
            "oversight.retirementApproval"
        ])
    }),
    Object.freeze({
        id: "knowledge-disposition-approval",
        category: "lifecycle",
        description: "Approvazione umana della disposizione Knowledge",
        paths: Object.freeze([
            "humanOversight.dispositionApproval",
            "knowledgeDispositionApproval",
            "oversight.dispositionApproval"
        ])
    }),
    Object.freeze({
        id: "human-intervention-rights",
        category: "intervention",
        description: "Diritti di intervento umano",
        paths: Object.freeze([
            "humanOversight.interventionRights",
            "humanInterventionRights",
            "oversight.interventionRights"
        ])
    }),
    Object.freeze({
        id: "human-modification-rights",
        category: "intervention",
        description: "Diritti di modifica umana",
        paths: Object.freeze([
            "humanOversight.modificationRights",
            "humanModificationRights",
            "oversight.modificationRights"
        ])
    }),
    Object.freeze({
        id: "human-suspension-rights",
        category: "intervention",
        description: "Diritti di sospensione umana",
        paths: Object.freeze([
            "humanOversight.suspensionRights",
            "humanSuspensionRights",
            "oversight.suspensionRights"
        ])
    }),
    Object.freeze({
        id: "human-rejection-rights",
        category: "intervention",
        description: "Diritti di rifiuto umano",
        paths: Object.freeze([
            "humanOversight.rejectionRights",
            "humanRejectionRights",
            "oversight.rejectionRights"
        ])
    }),
    Object.freeze({
        id: "human-revocation-rights",
        category: "intervention",
        description: "Diritti di revoca umana",
        paths: Object.freeze([
            "humanOversight.revocationRights",
            "humanRevocationRights",
            "oversight.revocationRights"
        ])
    }),
    Object.freeze({
        id: "human-override-rights",
        category: "intervention",
        description: "Diritti di override umano",
        paths: Object.freeze([
            "humanOversight.overrideRights",
            "humanOverrideRights",
            "oversight.overrideRights"
        ])
    }),
    Object.freeze({
        id: "human-stop-authority",
        category: "intervention",
        description: "Autorità umana di arresto",
        paths: Object.freeze([
            "humanOversight.stopAuthority",
            "humanStopAuthority",
            "oversight.stopAuthority"
        ])
    }),
    Object.freeze({
        id: "human-correction-authority",
        category: "intervention",
        description: "Autorità umana di correzione",
        paths: Object.freeze([
            "humanOversight.correctionAuthority",
            "humanCorrectionAuthority",
            "oversight.correctionAuthority"
        ])
    }),
    Object.freeze({
        id: "human-remediation-authority",
        category: "intervention",
        description: "Autorità umana di remediation",
        paths: Object.freeze([
            "humanOversight.remediationAuthority",
            "humanRemediationAuthority",
            "oversight.remediationAuthority"
        ])
    }),
    Object.freeze({
        id: "human-escalation-procedures",
        category: "escalation",
        description: "Procedure dichiarative di escalation umana",
        paths: Object.freeze([
            "humanOversight.escalationProcedures",
            "humanEscalationProcedures",
            "oversight.escalationProcedures"
        ])
    }),
    Object.freeze({
        id: "human-escalation-criteria",
        category: "escalation",
        description: "Criteri dichiarativi di escalation umana",
        paths: Object.freeze([
            "humanOversight.escalationCriteria",
            "humanEscalationCriteria",
            "oversight.escalationCriteria"
        ])
    }),
    Object.freeze({
        id: "human-escalation-levels",
        category: "escalation",
        description: "Livelli dichiarativi di escalation umana",
        paths: Object.freeze([
            "humanOversight.escalationLevels",
            "humanEscalationLevels",
            "oversight.escalationLevels"
        ])
    }),
    Object.freeze({
        id: "human-escalation-routing",
        category: "escalation",
        description: "Instradamento dichiarativo delle escalation umane",
        paths: Object.freeze([
            "humanOversight.escalationRouting",
            "humanEscalationRouting",
            "oversight.escalationRouting"
        ])
    }),
    Object.freeze({
        id: "human-review-frequency",
        category: "review",
        description: "Frequenza dichiarativa delle revisioni umane",
        paths: Object.freeze([
            "humanOversight.reviewFrequency",
            "humanReviewFrequency",
            "oversight.reviewFrequency"
        ])
    }),
    Object.freeze({
        id: "human-review-triggers",
        category: "review",
        description: "Trigger dichiarativi delle revisioni umane",
        paths: Object.freeze([
            "humanOversight.reviewTriggers",
            "humanReviewTriggers",
            "oversight.reviewTriggers"
        ])
    }),
    Object.freeze({
        id: "human-review-criteria",
        category: "review",
        description: "Criteri dichiarativi delle revisioni umane",
        paths: Object.freeze([
            "humanOversight.reviewCriteria",
            "humanReviewCriteria",
            "oversight.reviewCriteria"
        ])
    }),
    Object.freeze({
        id: "human-review-outcomes",
        category: "review",
        description: "Esiti dichiarativi delle revisioni umane",
        paths: Object.freeze([
            "humanOversight.reviewOutcomes",
            "humanReviewOutcomes",
            "oversight.reviewOutcomes"
        ])
    }),
    Object.freeze({
        id: "human-review-evidence",
        category: "evidence",
        description: "Evidenze dichiarative delle revisioni umane",
        paths: Object.freeze([
            "humanOversight.reviewEvidence",
            "humanReviewEvidence",
            "oversight.reviewEvidence"
        ])
    }),
    Object.freeze({
        id: "human-review-records",
        category: "evidence",
        description: "Registrazioni dichiarative delle revisioni umane",
        paths: Object.freeze([
            "humanOversight.reviewRecords",
            "humanReviewRecords",
            "oversight.reviewRecords"
        ])
    }),
    Object.freeze({
        id: "human-decisions-traceability",
        category: "traceability",
        description: "Tracciabilità delle decisioni umane",
        paths: Object.freeze([
            "humanOversight.decisionTraceability",
            "humanDecisionTraceability",
            "oversight.decisionTraceability"
        ])
    }),
    Object.freeze({
        id: "human-decisions-rationale",
        category: "traceability",
        description: "Motivazioni dichiarative delle decisioni umane",
        paths: Object.freeze([
            "humanOversight.decisionRationale",
            "humanDecisionRationale",
            "oversight.decisionRationale"
        ])
    }),
    Object.freeze({
        id: "human-decisions-verifiability",
        category: "assurance",
        description: "Verificabilità delle decisioni umane",
        paths: Object.freeze([
            "humanOversight.decisionVerifiability",
            "humanDecisionVerifiability",
            "oversight.decisionVerifiability"
        ])
    }),
    Object.freeze({
        id: "human-oversight-reviewability",
        category: "assurance",
        description: "Revisionabilità dell'human oversight",
        paths: Object.freeze([
            "humanOversight.reviewability",
            "humanOversightReviewability",
            "oversight.reviewability"
        ])
    }),
    Object.freeze({
        id: "human-oversight-auditability",
        category: "assurance",
        description: "Auditabilità dell'human oversight",
        paths: Object.freeze([
            "humanOversight.auditability",
            "humanOversightAuditability",
            "oversight.auditability"
        ])
    }),
    Object.freeze({
        id: "human-oversight-attestations",
        category: "evidence",
        description: "Attestazioni dell'human oversight",
        paths: Object.freeze([
            "humanOversight.attestations",
            "humanOversightAttestations",
            "oversight.attestations"
        ])
    }),
    Object.freeze({
        id: "human-oversight-acknowledgements",
        category: "evidence",
        description: "Acknowledgement dell'human oversight",
        paths: Object.freeze([
            "humanOversight.acknowledgements",
            "humanOversightAcknowledgements",
            "oversight.acknowledgements"
        ])
    }),
    Object.freeze({
        id: "human-oversight-exceptions",
        category: "exceptions",
        description: "Eccezioni autorizzate all'human oversight",
        paths: Object.freeze([
            "humanOversight.authorizedExceptions",
            "humanOversightExceptions",
            "oversight.authorizedExceptions"
        ])
    }),
    Object.freeze({
        id: "human-oversight-exemptions",
        category: "exceptions",
        description: "Esenzioni autorizzate dall'human oversight",
        paths: Object.freeze([
            "humanOversight.authorizedExemptions",
            "humanOversightExemptions",
            "oversight.authorizedExemptions"
        ])
    }),
    Object.freeze({
        id: "human-oversight-waivers",
        category: "exceptions",
        description: "Deroghe autorizzate all'human oversight",
        paths: Object.freeze([
            "humanOversight.authorizedWaivers",
            "humanOversightWaivers",
            "oversight.authorizedWaivers"
        ])
    }),
    Object.freeze({
        id: "human-oversight-by-design",
        category: "design",
        description: "Human oversight by design dichiarativo",
        paths: Object.freeze([
            "humanOversight.byDesign",
            "humanOversightByDesign",
            "oversight.byDesign"
        ])
    }),
    Object.freeze({
        id: "human-oversight-by-default",
        category: "design",
        description: "Human oversight by default dichiarativo",
        paths: Object.freeze([
            "humanOversight.byDefault",
            "humanOversightByDefault",
            "oversight.byDefault"
        ])
    }),
    Object.freeze({
        id: "human-oversight-metadata-protection",
        category: "protection",
        description: "Protezione dei metadata di human oversight",
        paths: Object.freeze([
            "humanOversight.protections.metadata",
            "humanOversightMetadataProtection",
            "oversight.protections.metadata"
        ])
    }),
    Object.freeze({
        id: "human-oversight-configuration-protection",
        category: "protection",
        description: "Protezione della configuration di human oversight",
        paths: Object.freeze([
            "humanOversight.protections.configuration",
            "humanOversightConfigurationProtection",
            "oversight.protections.configuration"
        ])
    }),
    Object.freeze({
        id: "human-oversight-policy-protection",
        category: "protection",
        description: "Protezione delle policy di human oversight",
        paths: Object.freeze([
            "humanOversight.protections.policy",
            "humanOversightPolicyProtection",
            "oversight.protections.policy"
        ])
    }),
    Object.freeze({
        id: "human-oversight-preventive-controls",
        category: "controls",
        description: "Controlli preventivi di human oversight",
        paths: Object.freeze([
            "humanOversight.controls.preventive",
            "humanOversightPreventiveControls",
            "oversight.controls.preventive"
        ])
    }),
    Object.freeze({
        id: "human-oversight-protective-controls",
        category: "controls",
        description: "Controlli protettivi di human oversight",
        paths: Object.freeze([
            "humanOversight.controls.protective",
            "humanOversightProtectiveControls",
            "oversight.controls.protective"
        ])
    }),
    Object.freeze({
        id: "human-oversight-detective-controls",
        category: "controls",
        description: "Controlli di rilevazione dell'human oversight",
        paths: Object.freeze([
            "humanOversight.controls.detective",
            "humanOversightDetectiveControls",
            "oversight.controls.detective"
        ])
    }),
    Object.freeze({
        id: "human-oversight-corrective-controls",
        category: "controls",
        description: "Controlli correttivi di human oversight",
        paths: Object.freeze([
            "humanOversight.controls.corrective",
            "humanOversightCorrectiveControls",
            "oversight.controls.corrective"
        ])
    }),
    Object.freeze({
        id: "human-oversight-measures",
        category: "measures",
        description: "Misure dichiarative di human oversight",
        paths: Object.freeze([
            "humanOversight.measures",
            "humanOversightMeasures",
            "oversight.measures"
        ])
    }),
    Object.freeze({
        id: "human-oversight-status",
        category: "status",
        description: "Stati dichiarativi di human oversight",
        paths: Object.freeze([
            "humanOversight.status",
            "humanOversightStatus",
            "oversight.status"
        ])
    }),
    Object.freeze({
        id: "missing-human-oversight-requirements",
        category: "gaps",
        description: "Requisiti di human oversight mancanti",
        paths: Object.freeze([
            "humanOversight.gaps.missingRequirements",
            "missingHumanOversightRequirements",
            "oversight.gaps.missingRequirements"
        ])
    }),
    Object.freeze({
        id: "missing-human-oversight-controls",
        category: "gaps",
        description: "Controlli di human oversight mancanti",
        paths: Object.freeze([
            "humanOversight.gaps.missingControls",
            "missingHumanOversightControls",
            "oversight.gaps.missingControls"
        ])
    }),
    Object.freeze({
        id: "missing-human-oversight-ownership",
        category: "gaps",
        description: "Ownership dell'human oversight mancante",
        paths: Object.freeze([
            "humanOversight.gaps.missingOwnership",
            "missingHumanOversightOwnership",
            "oversight.gaps.missingOwnership"
        ])
    }),
    Object.freeze({
        id: "missing-human-oversight-responsibilities",
        category: "gaps",
        description: "Responsabilità dell'human oversight mancanti",
        paths: Object.freeze([
            "humanOversight.gaps.missingResponsibilities",
            "missingHumanOversightResponsibilities",
            "oversight.gaps.missingResponsibilities"
        ])
    }),
    Object.freeze({
        id: "missing-human-oversight-authority",
        category: "gaps",
        description: "Autorità dell'human oversight mancante",
        paths: Object.freeze([
            "humanOversight.gaps.missingAuthority",
            "missingHumanOversightAuthority",
            "oversight.gaps.missingAuthority"
        ])
    }),
    Object.freeze({
        id: "missing-human-oversight-protections",
        category: "gaps",
        description: "Protezioni dell'human oversight mancanti",
        paths: Object.freeze([
            "humanOversight.gaps.missingProtections",
            "missingHumanOversightProtections",
            "oversight.gaps.missingProtections"
        ])
    }),
    Object.freeze({
        id: "human-oversight-omissions",
        category: "gaps",
        description: "Omissioni di human oversight",
        paths: Object.freeze([
            "humanOversight.gaps.omissions",
            "humanOversightOmissions",
            "oversight.gaps.omissions"
        ])
    }),
    Object.freeze({
        id: "human-oversight-conflicts",
        category: "gaps",
        description: "Conflitti di human oversight",
        paths: Object.freeze([
            "humanOversight.gaps.conflicts",
            "humanOversightConflicts",
            "oversight.gaps.conflicts"
        ])
    }),
    Object.freeze({
        id: "human-oversight-inconsistencies",
        category: "gaps",
        description: "Incoerenze di human oversight",
        paths: Object.freeze([
            "humanOversight.gaps.inconsistencies",
            "humanOversightInconsistencies",
            "oversight.gaps.inconsistencies"
        ])
    }),
    Object.freeze({
        id: "human-oversight-gaps",
        category: "gaps",
        description: "Human oversight gaps",
        paths: Object.freeze([
            "humanOversight.gaps",
            "humanOversightGaps",
            "oversight.gaps"
        ])
    })
]);

const isRecord = (value) => (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
);

const cloneDeclarativeValue = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => cloneDeclarativeValue(item));
    }

    if (isRecord(value)) {
        return Object.keys(value)
            .sort()
            .reduce((result, key) => {
                result[key] = cloneDeclarativeValue(value[key]);
                return result;
            }, {});
    }

    return value;
};

const deepFreeze = (value) => {
    if (
        value === null ||
        typeof value !== "object" ||
        Object.isFrozen(value)
    ) {
        return value;
    }

    Object.keys(value).forEach((key) => {
        deepFreeze(value[key]);
    });

    return Object.freeze(value);
};

const normalizeSource = (source) => {
    if (!isRecord(source)) {
        return Object.freeze({});
    }

    return deepFreeze(cloneDeclarativeValue(source));
};

const hasDeclarativeValue = (value) => {
    if (value === undefined || value === null) {
        return false;
    }

    if (typeof value === "string") {
        return value.trim().length > 0;
    }

    if (Array.isArray(value)) {
        return value.length > 0;
    }

    if (isRecord(value)) {
        return Object.keys(value).length > 0;
    }

    return true;
};

const readPath = (source, path) => {
    const segments = path.split(".");

    let currentValue = source;

    for (const segment of segments) {
        if (!isRecord(currentValue) && !Array.isArray(currentValue)) {
            return undefined;
        }

        if (!Object.prototype.hasOwnProperty.call(currentValue, segment)) {
            return undefined;
        }

        currentValue = currentValue[segment];
    }

    return currentValue;
};

const inspectRequirementAgainstSource = (
    requirement,
    sourceName,
    source
) => {
    const matchedPaths = requirement.paths
        .filter((path) => hasDeclarativeValue(readPath(source, path)))
        .sort();

    return deepFreeze({
        source: sourceName,
        declared: matchedPaths.length > 0,
        matchedPaths
    });
};

const inspectRequirement = (
    requirement,
    declarativeSources
) => {
    const sourceEvaluations = SUPPORTED_DECLARATIVE_SOURCES.map(
        (sourceName) => inspectRequirementAgainstSource(
            requirement,
            sourceName,
            declarativeSources[sourceName]
        )
    );

    const declaredSources = sourceEvaluations
        .filter((evaluation) => evaluation.declared)
        .map((evaluation) => evaluation.source);

    const matchedPaths = sourceEvaluations
        .flatMap((evaluation) => evaluation.matchedPaths)
        .filter((path, index, paths) => paths.indexOf(path) === index)
        .sort();

    return deepFreeze({
        id: requirement.id,
        category: requirement.category,
        description: requirement.description,
        declared: declaredSources.length > 0,
        declaredSources,
        matchedPaths,
        sourceEvaluations
    });
};

const buildCategorySummary = (evaluations) => {
    const categories = evaluations
        .map((evaluation) => evaluation.category)
        .filter((category, index, allCategories) => (
            allCategories.indexOf(category) === index
        ))
        .sort();

    return categories.map((category) => {
        const categoryEvaluations = evaluations.filter(
            (evaluation) => evaluation.category === category
        );

        const declaredCount = categoryEvaluations.filter(
            (evaluation) => evaluation.declared
        ).length;

        const missingCount = categoryEvaluations.length - declaredCount;

        return deepFreeze({
            category,
            requirementCount: categoryEvaluations.length,
            declaredCount,
            missingCount,
            complete: missingCount === 0
        });
    });
};

const buildSourceSummary = (evaluations) => (
    SUPPORTED_DECLARATIVE_SOURCES.map((sourceName) => {
        const declaredRequirementIds = evaluations
            .filter((evaluation) => (
                evaluation.declaredSources.includes(sourceName)
            ))
            .map((evaluation) => evaluation.id)
            .sort();

        return deepFreeze({
            source: sourceName,
            declaredRequirementCount: declaredRequirementIds.length,
            declaredRequirementIds
        });
    })
);

const buildHumanOversightReport = (
    metadata,
    configuration,
    policy
) => {
    const declarativeSources = deepFreeze({
        metadata: normalizeSource(metadata),
        configuration: normalizeSource(configuration),
        policy: normalizeSource(policy)
    });

    const evaluations = HUMAN_OVERSIGHT_REQUIREMENTS.map(
        (requirement) => inspectRequirement(
            requirement,
            declarativeSources
        )
    );

    const declaredRequirements = evaluations
        .filter((evaluation) => evaluation.declared)
        .map((evaluation) => evaluation.id)
        .sort();

    const missingRequirements = evaluations
        .filter((evaluation) => !evaluation.declared)
        .map((evaluation) => evaluation.id)
        .sort();

    const categorySummary = buildCategorySummary(evaluations);

    const sourceSummary = buildSourceSummary(evaluations);

    const report = {
        reportType: REPORT_TYPE,
        stage: STAGE_NAME,
        domain: STAGE_DOMAIN,
        capability: STAGE_CAPABILITY,
        declarativeOnly: true,
        immutable: true,
        deterministic: true,
        sideEffectFree: true,
        supportedSources: [...SUPPORTED_DECLARATIVE_SOURCES],
        summary: {
            requirementCount: evaluations.length,
            declaredRequirementCount: declaredRequirements.length,
            missingRequirementCount: missingRequirements.length,
            categoryCount: categorySummary.length,
            complete: missingRequirements.length === 0
        },
        declaredRequirements,
        missingRequirements,
        categorySummary,
        sourceSummary,
        evaluations
    };

    return deepFreeze(report);
};

/**
 * Enterprise Knowledge Human Oversight Stage.
 *
 * Lo stage consuma esclusivamente metadata, configuration e policy e
 * restituisce un unico Enterprise Knowledge Human Oversight Report immutable.
 */
export class AIEnterprisePipelineKnowledgeHumanOversightStage {
    /**
     * Identificativo stabile dello stage.
     *
     * @returns {string}
     */
    static get stageName() {
        return STAGE_NAME;
    }

    /**
     * Dominio Enterprise dello stage.
     *
     * @returns {string}
     */
    static get domain() {
        return STAGE_DOMAIN;
    }

    /**
     * Capability dichiarativa valutata.
     *
     * @returns {string}
     */
    static get capability() {
        return STAGE_CAPABILITY;
    }

    /**
     * Tipologia stabile del report prodotto.
     *
     * @returns {string}
     */
    static get reportType() {
        return REPORT_TYPE;
    }

    /**
     * Sorgenti dichiarative supportate.
     *
     * @returns {readonly string[]}
     */
    static get supportedSources() {
        return SUPPORTED_DECLARATIVE_SOURCES;
    }

    /**
     * Requisiti dichiarativi verificati dallo stage.
     *
     * @returns {readonly object[]}
     */
    static get requirements() {
        return HUMAN_OVERSIGHT_REQUIREMENTS;
    }

    /**
     * Valuta l'human oversight dichiarativo Knowledge.
     *
     * @param {object} input
     * @param {object} input.metadata
     * @param {object} input.configuration
     * @param {object} input.policy
     * @returns {object} Enterprise Knowledge Human Oversight Report immutable
     */
    evaluate({
        metadata = {},
        configuration = {},
        policy = {}
    } = {}) {
        return buildHumanOversightReport(
            metadata,
            configuration,
            policy
        );
    }
}