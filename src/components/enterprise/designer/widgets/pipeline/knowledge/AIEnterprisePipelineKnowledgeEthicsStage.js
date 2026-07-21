/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Pipeline
 * Declarative Ethics Evaluation Stage
 *
 * Architectural properties:
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 */

export class AIEnterprisePipelineKnowledgeEthicsStage {
  static get stageName() {
    return "AIEnterprisePipelineKnowledgeEthicsStage";
  }

  static get domainName() {
    return "knowledge";
  }

  static execute({
    metadata = {},
    configuration = {},
    policy = {}
  } = {}) {
    const normalizedInput = this.#normalizeInput({
      metadata,
      configuration,
      policy
    });

    const requirementDefinitions = this.#getRequirementDefinitions();

    const requirements = requirementDefinitions.map((definition) =>
      this.#evaluateRequirement(definition, normalizedInput)
    );

    const satisfiedRequirements = requirements.filter(
      (requirement) => requirement.satisfied
    );

    const missingRequirements = requirements.filter(
      (requirement) => !requirement.satisfied
    );

    const conflicts = this.#evaluateDeclarativeConflicts(normalizedInput);
    const inconsistencies =
      this.#evaluateDeclarativeInconsistencies(normalizedInput);

    const ethicsGaps = this.#buildEthicsGaps({
      missingRequirements,
      conflicts,
      inconsistencies
    });

    const report = {
      reportType: "enterprise-knowledge-ethics-report",
      stage: this.stageName,
      domain: this.domainName,
      evaluationMode: "declarative",
      deterministic: true,
      immutable: true,
      inputScope: Object.freeze([
        "metadata",
        "configuration",
        "policy"
      ]),
      subject: Object.freeze({
        type: "enterprise-knowledge-definitions",
        registered: this.#hasDeclarativeValue(normalizedInput, [
          "metadata.registration",
          "metadata.registry",
          "metadata.registered",
          "configuration.registration",
          "configuration.registry",
          "policy.registration",
          "policy.registry"
        ]),
        governed: this.#hasDeclarativeValue(normalizedInput, [
          "metadata.governance",
          "metadata.governed",
          "configuration.governance",
          "configuration.governed",
          "policy.governance",
          "policy.governed"
        ]),
        complianceEvaluated: this.#hasDeclarativeValue(normalizedInput, [
          "metadata.compliance",
          "metadata.compliant",
          "configuration.compliance",
          "configuration.compliant",
          "policy.compliance",
          "policy.compliant"
        ]),
        auditable: this.#hasDeclarativeValue(normalizedInput, [
          "metadata.audit",
          "metadata.auditability",
          "metadata.auditable",
          "configuration.audit",
          "configuration.auditability",
          "policy.audit",
          "policy.auditability"
        ]),
        riskEvaluated: this.#hasDeclarativeValue(normalizedInput, [
          "metadata.risk",
          "metadata.riskAssessment",
          "configuration.risk",
          "configuration.riskAssessment",
          "policy.risk",
          "policy.riskAssessment"
        ]),
        securityEvaluated: this.#hasDeclarativeValue(normalizedInput, [
          "metadata.security",
          "metadata.securityAssessment",
          "configuration.security",
          "configuration.securityAssessment",
          "policy.security",
          "policy.securityAssessment"
        ]),
        privacyEvaluated: this.#hasDeclarativeValue(normalizedInput, [
          "metadata.privacy",
          "metadata.privacyAssessment",
          "configuration.privacy",
          "configuration.privacyAssessment",
          "policy.privacy",
          "policy.privacyAssessment"
        ])
      }),
      ethics: Object.freeze({
        status: this.#deriveEthicsStatus({
          missingRequirements,
          conflicts,
          inconsistencies
        }),
        requirements,
        satisfiedRequirements,
        missingRequirements,
        conflicts,
        inconsistencies,
        gaps: ethicsGaps
      }),
      summary: Object.freeze({
        totalRequirements: requirements.length,
        satisfiedRequirements: satisfiedRequirements.length,
        missingRequirements: missingRequirements.length,
        conflictCount: conflicts.length,
        inconsistencyCount: inconsistencies.length,
        ethicsGapCount: ethicsGaps.length,
        complete:
          missingRequirements.length === 0 &&
          conflicts.length === 0 &&
          inconsistencies.length === 0
      })
    };

    return this.#deepFreeze(report);
  }

  static #getRequirementDefinitions() {
    return Object.freeze([
      {
        id: "knowledge-ethics-requirements-identification",
        category: "requirements",
        name: "Identificazione dei requisiti etici Knowledge",
        paths: [
          "metadata.ethics.requirements",
          "metadata.ethicalRequirements",
          "configuration.ethics.requirements",
          "configuration.ethicalRequirements",
          "policy.ethics.requirements",
          "policy.ethicalRequirements"
        ]
      },
      {
        id: "knowledge-ethics-classification",
        category: "classification",
        name: "Classificazione etica",
        paths: [
          "metadata.ethics.classification",
          "metadata.ethicalClassification",
          "configuration.ethics.classification",
          "configuration.ethicalClassification",
          "policy.ethics.classification",
          "policy.ethicalClassification"
        ]
      },
      {
        id: "knowledge-ethics-categories",
        category: "classification",
        name: "Categorie etiche",
        paths: [
          "metadata.ethics.categories",
          "metadata.ethicalCategories",
          "configuration.ethics.categories",
          "configuration.ethicalCategories",
          "policy.ethics.categories",
          "policy.ethicalCategories"
        ]
      },
      {
        id: "knowledge-ethics-types",
        category: "classification",
        name: "Tipologie etiche",
        paths: [
          "metadata.ethics.types",
          "metadata.ethicalTypes",
          "configuration.ethics.types",
          "configuration.ethicalTypes",
          "policy.ethics.types",
          "policy.ethicalTypes"
        ]
      },
      {
        id: "knowledge-ethics-scopes",
        category: "scope",
        name: "Ambiti etici",
        paths: [
          "metadata.ethics.scopes",
          "metadata.ethics.scope",
          "metadata.ethicalScopes",
          "configuration.ethics.scopes",
          "configuration.ethics.scope",
          "policy.ethics.scopes",
          "policy.ethics.scope"
        ]
      },
      {
        id: "knowledge-ethics-ownership",
        category: "accountability",
        name: "Ownership etica",
        paths: [
          "metadata.ethics.ownership",
          "metadata.ethics.owner",
          "metadata.ethicalOwnership",
          "configuration.ethics.ownership",
          "configuration.ethics.owner",
          "policy.ethics.ownership",
          "policy.ethics.owner"
        ]
      },
      {
        id: "knowledge-ethics-responsibilities",
        category: "accountability",
        name: "Responsabilità etiche",
        paths: [
          "metadata.ethics.responsibilities",
          "metadata.ethicalResponsibilities",
          "configuration.ethics.responsibilities",
          "configuration.ethicalResponsibilities",
          "policy.ethics.responsibilities",
          "policy.ethicalResponsibilities"
        ]
      },
      {
        id: "knowledge-ethics-accountability",
        category: "accountability",
        name: "Accountability etica",
        paths: [
          "metadata.ethics.accountability",
          "metadata.ethicalAccountability",
          "configuration.ethics.accountability",
          "configuration.ethicalAccountability",
          "policy.ethics.accountability",
          "policy.ethicalAccountability"
        ]
      },
      {
        id: "knowledge-ethics-authority",
        category: "accountability",
        name: "Autorità etica",
        paths: [
          "metadata.ethics.authority",
          "metadata.ethicalAuthority",
          "configuration.ethics.authority",
          "configuration.ethicalAuthority",
          "policy.ethics.authority",
          "policy.ethicalAuthority"
        ]
      },
      {
        id: "knowledge-ethics-applicable-policies",
        category: "governance",
        name: "Policy etiche applicabili",
        paths: [
          "metadata.ethics.applicablePolicies",
          "metadata.ethicalPolicies",
          "configuration.ethics.applicablePolicies",
          "configuration.ethicalPolicies",
          "policy.ethics.applicablePolicies",
          "policy.ethicalPolicies"
        ]
      },
      {
        id: "knowledge-ethics-applicable-standards",
        category: "governance",
        name: "Standard etici applicabili",
        paths: [
          "metadata.ethics.applicableStandards",
          "metadata.ethicalStandards",
          "configuration.ethics.applicableStandards",
          "configuration.ethicalStandards",
          "policy.ethics.applicableStandards",
          "policy.ethicalStandards"
        ]
      },
      {
        id: "knowledge-ethics-applicable-frameworks",
        category: "governance",
        name: "Framework etici applicabili",
        paths: [
          "metadata.ethics.applicableFrameworks",
          "metadata.ethicalFrameworks",
          "configuration.ethics.applicableFrameworks",
          "configuration.ethicalFrameworks",
          "policy.ethics.applicableFrameworks",
          "policy.ethicalFrameworks"
        ]
      },
      {
        id: "knowledge-ethics-applicable-controls",
        category: "controls",
        name: "Controlli etici applicabili",
        paths: [
          "metadata.ethics.applicableControls",
          "metadata.ethics.controls",
          "metadata.ethicalControls",
          "configuration.ethics.applicableControls",
          "configuration.ethics.controls",
          "policy.ethics.applicableControls",
          "policy.ethics.controls"
        ]
      },
      {
        id: "knowledge-ethics-applicable-principles",
        category: "principles",
        name: "Principi etici applicabili",
        paths: [
          "metadata.ethics.applicablePrinciples",
          "metadata.ethics.principles",
          "metadata.ethicalPrinciples",
          "configuration.ethics.applicablePrinciples",
          "configuration.ethics.principles",
          "policy.ethics.applicablePrinciples",
          "policy.ethics.principles"
        ]
      },
      {
        id: "knowledge-ethics-declared-values",
        category: "principles",
        name: "Valori etici dichiarati",
        paths: [
          "metadata.ethics.values",
          "metadata.ethicalValues",
          "configuration.ethics.values",
          "configuration.ethicalValues",
          "policy.ethics.values",
          "policy.ethicalValues"
        ]
      },
      {
        id: "knowledge-ethics-objectives",
        category: "requirements",
        name: "Obiettivi etici",
        paths: [
          "metadata.ethics.objectives",
          "metadata.ethicalObjectives",
          "configuration.ethics.objectives",
          "configuration.ethicalObjectives",
          "policy.ethics.objectives",
          "policy.ethicalObjectives"
        ]
      },
      {
        id: "knowledge-ethics-criteria",
        category: "requirements",
        name: "Criteri etici",
        paths: [
          "metadata.ethics.criteria",
          "metadata.ethicalCriteria",
          "configuration.ethics.criteria",
          "configuration.ethicalCriteria",
          "policy.ethics.criteria",
          "policy.ethicalCriteria"
        ]
      },
      {
        id: "knowledge-ethics-constraints",
        category: "requirements",
        name: "Vincoli etici",
        paths: [
          "metadata.ethics.constraints",
          "metadata.ethicalConstraints",
          "configuration.ethics.constraints",
          "configuration.ethicalConstraints",
          "policy.ethics.constraints",
          "policy.ethicalConstraints"
        ]
      },
      {
        id: "knowledge-ethics-integrity",
        category: "principles",
        name: "Integrità etica",
        paths: [
          "metadata.ethics.integrity",
          "metadata.ethicalIntegrity",
          "configuration.ethics.integrity",
          "configuration.ethicalIntegrity",
          "policy.ethics.integrity",
          "policy.ethicalIntegrity"
        ]
      },
      {
        id: "knowledge-ethics-fairness",
        category: "principles",
        name: "Equità dichiarativa",
        paths: [
          "metadata.ethics.fairness",
          "metadata.fairness",
          "configuration.ethics.fairness",
          "configuration.fairness",
          "policy.ethics.fairness",
          "policy.fairness"
        ]
      },
      {
        id: "knowledge-ethics-non-discrimination",
        category: "principles",
        name: "Non discriminazione dichiarativa",
        paths: [
          "metadata.ethics.nonDiscrimination",
          "metadata.nonDiscrimination",
          "configuration.ethics.nonDiscrimination",
          "configuration.nonDiscrimination",
          "policy.ethics.nonDiscrimination",
          "policy.nonDiscrimination"
        ]
      },
      {
        id: "knowledge-ethics-impartiality",
        category: "principles",
        name: "Imparzialità dichiarativa",
        paths: [
          "metadata.ethics.impartiality",
          "metadata.impartiality",
          "configuration.ethics.impartiality",
          "configuration.impartiality",
          "policy.ethics.impartiality",
          "policy.impartiality"
        ]
      },
      {
        id: "knowledge-ethics-inclusiveness",
        category: "principles",
        name: "Inclusività dichiarativa",
        paths: [
          "metadata.ethics.inclusiveness",
          "metadata.ethics.inclusion",
          "metadata.inclusiveness",
          "configuration.ethics.inclusiveness",
          "configuration.ethics.inclusion",
          "policy.ethics.inclusiveness",
          "policy.ethics.inclusion"
        ]
      },
      {
        id: "knowledge-ethics-accessibility",
        category: "principles",
        name: "Accessibilità dichiarativa",
        paths: [
          "metadata.ethics.accessibility",
          "metadata.accessibility",
          "configuration.ethics.accessibility",
          "configuration.accessibility",
          "policy.ethics.accessibility",
          "policy.accessibility"
        ]
      },
      {
        id: "knowledge-ethics-dignity",
        category: "human-values",
        name: "Rispetto della dignità",
        paths: [
          "metadata.ethics.dignity",
          "metadata.ethics.respectForDignity",
          "configuration.ethics.dignity",
          "configuration.ethics.respectForDignity",
          "policy.ethics.dignity",
          "policy.ethics.respectForDignity"
        ]
      },
      {
        id: "knowledge-ethics-autonomy",
        category: "human-values",
        name: "Rispetto dell'autonomia",
        paths: [
          "metadata.ethics.autonomy",
          "metadata.ethics.respectForAutonomy",
          "configuration.ethics.autonomy",
          "configuration.ethics.respectForAutonomy",
          "policy.ethics.autonomy",
          "policy.ethics.respectForAutonomy"
        ]
      },
      {
        id: "knowledge-ethics-rights",
        category: "human-values",
        name: "Rispetto dei diritti",
        paths: [
          "metadata.ethics.rights",
          "metadata.ethics.respectForRights",
          "configuration.ethics.rights",
          "configuration.ethics.respectForRights",
          "policy.ethics.rights",
          "policy.ethics.respectForRights"
        ]
      },
      {
        id: "knowledge-ethics-beneficence",
        category: "principles",
        name: "Beneficenza dichiarativa",
        paths: [
          "metadata.ethics.beneficence",
          "metadata.beneficence",
          "configuration.ethics.beneficence",
          "configuration.beneficence",
          "policy.ethics.beneficence",
          "policy.beneficence"
        ]
      },
      {
        id: "knowledge-ethics-non-maleficence",
        category: "principles",
        name: "Non maleficenza dichiarativa",
        paths: [
          "metadata.ethics.nonMaleficence",
          "metadata.nonMaleficence",
          "configuration.ethics.nonMaleficence",
          "configuration.nonMaleficence",
          "policy.ethics.nonMaleficence",
          "policy.nonMaleficence"
        ]
      },
      {
        id: "knowledge-ethics-proportionality",
        category: "principles",
        name: "Proporzionalità dichiarativa",
        paths: [
          "metadata.ethics.proportionality",
          "metadata.proportionality",
          "configuration.ethics.proportionality",
          "configuration.proportionality",
          "policy.ethics.proportionality",
          "policy.proportionality"
        ]
      },
      {
        id: "knowledge-ethics-necessity",
        category: "principles",
        name: "Necessità dichiarativa",
        paths: [
          "metadata.ethics.necessity",
          "metadata.necessity",
          "configuration.ethics.necessity",
          "configuration.necessity",
          "policy.ethics.necessity",
          "policy.necessity"
        ]
      },
      {
        id: "knowledge-ethics-social-responsibility",
        category: "social-impact",
        name: "Responsabilità sociale",
        paths: [
          "metadata.ethics.socialResponsibility",
          "metadata.socialResponsibility",
          "configuration.ethics.socialResponsibility",
          "configuration.socialResponsibility",
          "policy.ethics.socialResponsibility",
          "policy.socialResponsibility"
        ]
      },
      {
        id: "knowledge-ethics-stakeholder-impact",
        category: "stakeholders",
        name: "Impatto sugli stakeholder",
        paths: [
          "metadata.ethics.stakeholderImpact",
          "metadata.stakeholderImpact",
          "configuration.ethics.stakeholderImpact",
          "configuration.stakeholderImpact",
          "policy.ethics.stakeholderImpact",
          "policy.stakeholderImpact"
        ]
      },
      {
        id: "knowledge-ethics-stakeholder-categories",
        category: "stakeholders",
        name: "Categorie di stakeholder",
        paths: [
          "metadata.ethics.stakeholderCategories",
          "metadata.stakeholderCategories",
          "configuration.ethics.stakeholderCategories",
          "configuration.stakeholderCategories",
          "policy.ethics.stakeholderCategories",
          "policy.stakeholderCategories"
        ]
      },
      {
        id: "knowledge-ethics-stakeholder-interests",
        category: "stakeholders",
        name: "Interessi degli stakeholder",
        paths: [
          "metadata.ethics.stakeholderInterests",
          "metadata.stakeholderInterests",
          "configuration.ethics.stakeholderInterests",
          "configuration.stakeholderInterests",
          "policy.ethics.stakeholderInterests",
          "policy.stakeholderInterests"
        ]
      },
      {
        id: "knowledge-ethics-declared-conflicts-of-interest",
        category: "conflicts-of-interest",
        name: "Conflitti di interesse dichiarati",
        paths: [
          "metadata.ethics.conflictsOfInterest",
          "metadata.conflictsOfInterest",
          "configuration.ethics.conflictsOfInterest",
          "configuration.conflictsOfInterest",
          "policy.ethics.conflictsOfInterest",
          "policy.conflictsOfInterest"
        ]
      },
      {
        id: "knowledge-ethics-conflicts-of-interest-management",
        category: "conflicts-of-interest",
        name: "Gestione dei conflitti di interesse",
        paths: [
          "metadata.ethics.conflictOfInterestManagement",
          "metadata.conflictOfInterestManagement",
          "configuration.ethics.conflictOfInterestManagement",
          "configuration.conflictOfInterestManagement",
          "policy.ethics.conflictOfInterestManagement",
          "policy.conflictOfInterestManagement"
        ]
      },
      {
        id: "knowledge-ethics-trade-offs",
        category: "decision-boundaries",
        name: "Trade-off etici dichiarati",
        paths: [
          "metadata.ethics.tradeOffs",
          "metadata.ethicalTradeOffs",
          "configuration.ethics.tradeOffs",
          "configuration.ethicalTradeOffs",
          "policy.ethics.tradeOffs",
          "policy.ethicalTradeOffs"
        ]
      },
      {
        id: "knowledge-ethics-limits",
        category: "decision-boundaries",
        name: "Limiti etici dichiarati",
        paths: [
          "metadata.ethics.limits",
          "metadata.ethicalLimits",
          "configuration.ethics.limits",
          "configuration.ethicalLimits",
          "policy.ethics.limits",
          "policy.ethicalLimits"
        ]
      },
      {
        id: "knowledge-ethics-permitted-uses",
        category: "usage",
        name: "Usi consentiti",
        paths: [
          "metadata.ethics.permittedUses",
          "metadata.permittedUses",
          "configuration.ethics.permittedUses",
          "configuration.permittedUses",
          "policy.ethics.permittedUses",
          "policy.permittedUses"
        ]
      },
      {
        id: "knowledge-ethics-prohibited-uses",
        category: "usage",
        name: "Usi vietati",
        paths: [
          "metadata.ethics.prohibitedUses",
          "metadata.prohibitedUses",
          "configuration.ethics.prohibitedUses",
          "configuration.prohibitedUses",
          "policy.ethics.prohibitedUses",
          "policy.prohibitedUses"
        ]
      },
      {
        id: "knowledge-ethics-restricted-uses",
        category: "usage",
        name: "Usi limitati",
        paths: [
          "metadata.ethics.restrictedUses",
          "metadata.restrictedUses",
          "configuration.ethics.restrictedUses",
          "configuration.restrictedUses",
          "policy.ethics.restrictedUses",
          "policy.restrictedUses"
        ]
      },
      {
        id: "knowledge-ethics-conditions-of-use",
        category: "usage",
        name: "Condizioni di utilizzo",
        paths: [
          "metadata.ethics.conditionsOfUse",
          "metadata.conditionsOfUse",
          "configuration.ethics.conditionsOfUse",
          "configuration.conditionsOfUse",
          "policy.ethics.conditionsOfUse",
          "policy.conditionsOfUse"
        ]
      },
      {
        id: "knowledge-ethics-oversight",
        category: "oversight",
        name: "Supervisione etica dichiarativa",
        paths: [
          "metadata.ethics.oversight",
          "metadata.ethicalOversight",
          "configuration.ethics.oversight",
          "configuration.ethicalOversight",
          "policy.ethics.oversight",
          "policy.ethicalOversight"
        ]
      },
      {
        id: "knowledge-ethics-escalation",
        category: "oversight",
        name: "Escalation etica dichiarativa",
        paths: [
          "metadata.ethics.escalation",
          "metadata.ethicalEscalation",
          "configuration.ethics.escalation",
          "configuration.ethicalEscalation",
          "policy.ethics.escalation",
          "policy.ethicalEscalation"
        ]
      },
      {
        id: "knowledge-ethics-reviews",
        category: "oversight",
        name: "Revisioni etiche dichiarative",
        paths: [
          "metadata.ethics.reviews",
          "metadata.ethicalReviews",
          "configuration.ethics.reviews",
          "configuration.ethicalReviews",
          "policy.ethics.reviews",
          "policy.ethicalReviews"
        ]
      },
      {
        id: "knowledge-ethics-approvals",
        category: "oversight",
        name: "Approvazioni etiche dichiarative",
        paths: [
          "metadata.ethics.approvals",
          "metadata.ethicalApprovals",
          "configuration.ethics.approvals",
          "configuration.ethicalApprovals",
          "policy.ethics.approvals",
          "policy.ethicalApprovals"
        ]
      },
      {
        id: "knowledge-ethics-metadata-protection",
        category: "protection",
        name: "Protezione dei metadata",
        paths: [
          "metadata.ethics.protections.metadata",
          "metadata.ethics.metadataProtection",
          "configuration.ethics.protections.metadata",
          "configuration.ethics.metadataProtection",
          "policy.ethics.protections.metadata",
          "policy.ethics.metadataProtection"
        ]
      },
      {
        id: "knowledge-ethics-configuration-protection",
        category: "protection",
        name: "Protezione della configuration",
        paths: [
          "metadata.ethics.protections.configuration",
          "metadata.ethics.configurationProtection",
          "configuration.ethics.protections.configuration",
          "configuration.ethics.configurationProtection",
          "policy.ethics.protections.configuration",
          "policy.ethics.configurationProtection"
        ]
      },
      {
        id: "knowledge-ethics-policy-protection",
        category: "protection",
        name: "Protezione delle policy",
        paths: [
          "metadata.ethics.protections.policy",
          "metadata.ethics.policyProtection",
          "configuration.ethics.protections.policy",
          "configuration.ethics.policyProtection",
          "policy.ethics.protections.policy",
          "policy.ethics.policyProtection"
        ]
      },
      {
        id: "knowledge-ethics-by-design",
        category: "design",
        name: "Ethics by design dichiarativa",
        paths: [
          "metadata.ethics.byDesign",
          "metadata.ethics.ethicsByDesign",
          "configuration.ethics.byDesign",
          "configuration.ethics.ethicsByDesign",
          "policy.ethics.byDesign",
          "policy.ethics.ethicsByDesign"
        ]
      },
      {
        id: "knowledge-ethics-by-default",
        category: "design",
        name: "Ethics by default dichiarativa",
        paths: [
          "metadata.ethics.byDefault",
          "metadata.ethics.ethicsByDefault",
          "configuration.ethics.byDefault",
          "configuration.ethics.ethicsByDefault",
          "policy.ethics.byDefault",
          "policy.ethics.ethicsByDefault"
        ]
      },
      {
        id: "knowledge-ethics-preventive-controls",
        category: "controls",
        name: "Controlli preventivi",
        paths: [
          "metadata.ethics.controls.preventive",
          "metadata.ethics.preventiveControls",
          "configuration.ethics.controls.preventive",
          "configuration.ethics.preventiveControls",
          "policy.ethics.controls.preventive",
          "policy.ethics.preventiveControls"
        ]
      },
      {
        id: "knowledge-ethics-protective-controls",
        category: "controls",
        name: "Controlli protettivi",
        paths: [
          "metadata.ethics.controls.protective",
          "metadata.ethics.protectiveControls",
          "configuration.ethics.controls.protective",
          "configuration.ethics.protectiveControls",
          "policy.ethics.controls.protective",
          "policy.ethics.protectiveControls"
        ]
      },
      {
        id: "knowledge-ethics-detective-controls",
        category: "controls",
        name: "Controlli di rilevazione dichiarativi",
        paths: [
          "metadata.ethics.controls.detective",
          "metadata.ethics.detectiveControls",
          "configuration.ethics.controls.detective",
          "configuration.ethics.detectiveControls",
          "policy.ethics.controls.detective",
          "policy.ethics.detectiveControls"
        ]
      },
      {
        id: "knowledge-ethics-corrective-controls",
        category: "controls",
        name: "Controlli correttivi dichiarativi",
        paths: [
          "metadata.ethics.controls.corrective",
          "metadata.ethics.correctiveControls",
          "configuration.ethics.controls.corrective",
          "configuration.ethics.correctiveControls",
          "policy.ethics.controls.corrective",
          "policy.ethics.correctiveControls"
        ]
      },
      {
        id: "knowledge-ethics-measures",
        category: "measures",
        name: "Misure etiche",
        paths: [
          "metadata.ethics.measures",
          "metadata.ethicalMeasures",
          "configuration.ethics.measures",
          "configuration.ethicalMeasures",
          "policy.ethics.measures",
          "policy.ethicalMeasures"
        ]
      },
      {
        id: "knowledge-ethics-authorized-exceptions",
        category: "exceptions",
        name: "Eccezioni autorizzate",
        paths: [
          "metadata.ethics.authorizedExceptions",
          "metadata.ethics.exceptions",
          "configuration.ethics.authorizedExceptions",
          "configuration.ethics.exceptions",
          "policy.ethics.authorizedExceptions",
          "policy.ethics.exceptions"
        ]
      },
      {
        id: "knowledge-ethics-authorized-exemptions",
        category: "exceptions",
        name: "Esenzioni autorizzate",
        paths: [
          "metadata.ethics.authorizedExemptions",
          "metadata.ethics.exemptions",
          "configuration.ethics.authorizedExemptions",
          "configuration.ethics.exemptions",
          "policy.ethics.authorizedExemptions",
          "policy.ethics.exemptions"
        ]
      },
      {
        id: "knowledge-ethics-authorized-derogations",
        category: "exceptions",
        name: "Deroghe autorizzate",
        paths: [
          "metadata.ethics.authorizedDerogations",
          "metadata.ethics.derogations",
          "configuration.ethics.authorizedDerogations",
          "configuration.ethics.derogations",
          "policy.ethics.authorizedDerogations",
          "policy.ethics.derogations"
        ]
      },
      {
        id: "knowledge-ethics-statuses",
        category: "status",
        name: "Stati etici",
        paths: [
          "metadata.ethics.statuses",
          "metadata.ethics.status",
          "metadata.ethicalStatus",
          "configuration.ethics.statuses",
          "configuration.ethics.status",
          "policy.ethics.statuses",
          "policy.ethics.status"
        ]
      }
    ]);
  }

  static #evaluateRequirement(definition, input) {
    const declarations = definition.paths
      .map((path) => {
        const resolution = this.#resolvePath(input, path);

        return {
          path,
          declared: resolution.found,
          value: resolution.found
            ? this.#cloneValue(resolution.value)
            : null
        };
      })
      .filter((declaration) => declaration.declared);

    return this.#deepFreeze({
      id: definition.id,
      category: definition.category,
      name: definition.name,
      satisfied: declarations.length > 0,
      status: declarations.length > 0 ? "declared" : "missing",
      declarations
    });
  }

  static #evaluateDeclarativeConflicts(input) {
    const conflictDefinitions = Object.freeze([
      {
        id: "permitted-and-prohibited-use-conflict",
        name: "Conflitto tra usi consentiti e usi vietati",
        leftPaths: [
          "metadata.ethics.permittedUses",
          "metadata.permittedUses",
          "configuration.ethics.permittedUses",
          "configuration.permittedUses",
          "policy.ethics.permittedUses",
          "policy.permittedUses"
        ],
        rightPaths: [
          "metadata.ethics.prohibitedUses",
          "metadata.prohibitedUses",
          "configuration.ethics.prohibitedUses",
          "configuration.prohibitedUses",
          "policy.ethics.prohibitedUses",
          "policy.prohibitedUses"
        ]
      },
      {
        id: "permitted-and-restricted-use-conflict",
        name: "Conflitto tra usi consentiti e usi limitati",
        leftPaths: [
          "metadata.ethics.permittedUses",
          "metadata.permittedUses",
          "configuration.ethics.permittedUses",
          "configuration.permittedUses",
          "policy.ethics.permittedUses",
          "policy.permittedUses"
        ],
        rightPaths: [
          "metadata.ethics.restrictedUses",
          "metadata.restrictedUses",
          "configuration.ethics.restrictedUses",
          "configuration.restrictedUses",
          "policy.ethics.restrictedUses",
          "policy.restrictedUses"
        ]
      },
      {
        id: "prohibited-and-restricted-use-conflict",
        name: "Conflitto tra usi vietati e usi limitati",
        leftPaths: [
          "metadata.ethics.prohibitedUses",
          "metadata.prohibitedUses",
          "configuration.ethics.prohibitedUses",
          "configuration.prohibitedUses",
          "policy.ethics.prohibitedUses",
          "policy.prohibitedUses"
        ],
        rightPaths: [
          "metadata.ethics.restrictedUses",
          "metadata.restrictedUses",
          "configuration.ethics.restrictedUses",
          "configuration.restrictedUses",
          "policy.ethics.restrictedUses",
          "policy.restrictedUses"
        ]
      }
    ]);

    const conflicts = conflictDefinitions.flatMap((definition) => {
      const leftValues = this.#collectComparableValues(
        input,
        definition.leftPaths
      );

      const rightValues = this.#collectComparableValues(
        input,
        definition.rightPaths
      );

      const intersections = leftValues.filter((leftValue) =>
        rightValues.includes(leftValue)
      );

      if (intersections.length === 0) {
        return [];
      }

      return [
        this.#deepFreeze({
          id: definition.id,
          name: definition.name,
          status: "conflict",
          conflictingValues: [...new Set(intersections)].sort()
        })
      ];
    });

    return this.#deepFreeze(conflicts);
  }

  static #evaluateDeclarativeInconsistencies(input) {
    const consistencyDefinitions = Object.freeze([
      {
        id: "ethics-owner-consistency",
        name: "Coerenza dell'ownership etica",
        paths: [
          "metadata.ethics.owner",
          "metadata.ethics.ownership",
          "configuration.ethics.owner",
          "configuration.ethics.ownership",
          "policy.ethics.owner",
          "policy.ethics.ownership"
        ]
      },
      {
        id: "ethics-authority-consistency",
        name: "Coerenza dell'autorità etica",
        paths: [
          "metadata.ethics.authority",
          "configuration.ethics.authority",
          "policy.ethics.authority"
        ]
      },
      {
        id: "ethics-status-consistency",
        name: "Coerenza dello stato etico",
        paths: [
          "metadata.ethics.status",
          "metadata.ethicalStatus",
          "configuration.ethics.status",
          "policy.ethics.status"
        ]
      },
      {
        id: "ethics-by-design-consistency",
        name: "Coerenza Ethics by Design",
        paths: [
          "metadata.ethics.byDesign",
          "metadata.ethics.ethicsByDesign",
          "configuration.ethics.byDesign",
          "configuration.ethics.ethicsByDesign",
          "policy.ethics.byDesign",
          "policy.ethics.ethicsByDesign"
        ]
      },
      {
        id: "ethics-by-default-consistency",
        name: "Coerenza Ethics by Default",
        paths: [
          "metadata.ethics.byDefault",
          "metadata.ethics.ethicsByDefault",
          "configuration.ethics.byDefault",
          "configuration.ethics.ethicsByDefault",
          "policy.ethics.byDefault",
          "policy.ethics.ethicsByDefault"
        ]
      }
    ]);

    const inconsistencies = consistencyDefinitions.flatMap((definition) => {
      const declarations = definition.paths
        .map((path) => {
          const resolution = this.#resolvePath(input, path);

          if (!resolution.found) {
            return null;
          }

          return {
            path,
            value: this.#cloneValue(resolution.value),
            comparableValue: this.#toComparableValue(resolution.value)
          };
        })
        .filter(Boolean);

      const distinctValues = [
        ...new Set(
          declarations.map((declaration) => declaration.comparableValue)
        )
      ];

      if (distinctValues.length <= 1) {
        return [];
      }

      return [
        this.#deepFreeze({
          id: definition.id,
          name: definition.name,
          status: "inconsistent",
          declarations: declarations.map(
            ({ path, value }) => ({
              path,
              value
            })
          )
        })
      ];
    });

    return this.#deepFreeze(inconsistencies);
  }

  static #buildEthicsGaps({
    missingRequirements,
    conflicts,
    inconsistencies
  }) {
    const missingRequirementGaps = missingRequirements.map((requirement) =>
      this.#deepFreeze({
        id: `gap-${requirement.id}`,
        type: "missing-requirement",
        category: requirement.category,
        name: requirement.name,
        sourceRequirementId: requirement.id
      })
    );

    const conflictGaps = conflicts.map((conflict) =>
      this.#deepFreeze({
        id: `gap-${conflict.id}`,
        type: "declarative-conflict",
        category: "conflict",
        name: conflict.name,
        sourceConflictId: conflict.id
      })
    );

    const inconsistencyGaps = inconsistencies.map((inconsistency) =>
      this.#deepFreeze({
        id: `gap-${inconsistency.id}`,
        type: "declarative-inconsistency",
        category: "inconsistency",
        name: inconsistency.name,
        sourceInconsistencyId: inconsistency.id
      })
    );

    return this.#deepFreeze([
      ...missingRequirementGaps,
      ...conflictGaps,
      ...inconsistencyGaps
    ]);
  }

  static #deriveEthicsStatus({
    missingRequirements,
    conflicts,
    inconsistencies
  }) {
    if (
      missingRequirements.length === 0 &&
      conflicts.length === 0 &&
      inconsistencies.length === 0
    ) {
      return "complete";
    }

    if (
      conflicts.length > 0 ||
      inconsistencies.length > 0
    ) {
      return "attention-required";
    }

    return "incomplete";
  }

  static #normalizeInput({
    metadata,
    configuration,
    policy
  }) {
    return this.#deepFreeze({
      metadata: this.#normalizeDeclarativeObject(metadata),
      configuration: this.#normalizeDeclarativeObject(configuration),
      policy: this.#normalizeDeclarativeObject(policy)
    });
  }

  static #normalizeDeclarativeObject(value) {
    if (!this.#isPlainObject(value)) {
      return {};
    }

    return this.#cloneValue(value);
  }

  static #hasDeclarativeValue(input, paths) {
    return paths.some((path) => this.#resolvePath(input, path).found);
  }

  static #resolvePath(source, path) {
    const segments = path.split(".");
    let current = source;

    for (const segment of segments) {
      if (
        current === null ||
        typeof current !== "object" ||
        !Object.prototype.hasOwnProperty.call(current, segment)
      ) {
        return {
          found: false,
          value: undefined
        };
      }

      current = current[segment];
    }

    if (!this.#isDeclaredValue(current)) {
      return {
        found: false,
        value: current
      };
    }

    return {
      found: true,
      value: current
    };
  }

  static #isDeclaredValue(value) {
    if (value === undefined || value === null) {
      return false;
    }

    if (typeof value === "string") {
      return value.trim().length > 0;
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (this.#isPlainObject(value)) {
      return Object.keys(value).length > 0;
    }

    return true;
  }

  static #collectComparableValues(input, paths) {
    const values = paths.flatMap((path) => {
      const resolution = this.#resolvePath(input, path);

      if (!resolution.found) {
        return [];
      }

      return this.#flattenComparableValues(resolution.value);
    });

    return [...new Set(values)].sort();
  }

  static #flattenComparableValues(value) {
    if (Array.isArray(value)) {
      return value.flatMap((item) =>
        this.#flattenComparableValues(item)
      );
    }

    if (this.#isPlainObject(value)) {
      return Object.entries(value).flatMap(([key, item]) => {
        if (typeof item === "boolean") {
          return item ? [this.#normalizeComparableString(key)] : [];
        }

        return this.#flattenComparableValues(item);
      });
    }

    if (value === undefined || value === null) {
      return [];
    }

    return [this.#toComparableValue(value)];
  }

  static #toComparableValue(value) {
    if (typeof value === "string") {
      return this.#normalizeComparableString(value);
    }

    if (
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return String(value);
    }

    if (Array.isArray(value)) {
      return JSON.stringify(
        value
          .map((item) => this.#toComparableValue(item))
          .sort()
      );
    }

    if (this.#isPlainObject(value)) {
      const normalizedObject = Object.keys(value)
        .sort()
        .reduce((result, key) => {
          result[key] = this.#toComparableValue(value[key]);
          return result;
        }, {});

      return JSON.stringify(normalizedObject);
    }

    return String(value);
  }

  static #normalizeComparableString(value) {
    return value.trim().toLowerCase();
  }

  static #cloneValue(value) {
    if (Array.isArray(value)) {
      return value.map((item) => this.#cloneValue(item));
    }

    if (this.#isPlainObject(value)) {
      return Object.keys(value).reduce((result, key) => {
        result[key] = this.#cloneValue(value[key]);
        return result;
      }, {});
    }

    return value;
  }

  static #deepFreeze(value) {
    if (
      value === null ||
      typeof value !== "object" ||
      Object.isFrozen(value)
    ) {
      return value;
    }

    Object.getOwnPropertyNames(value).forEach((propertyName) => {
      this.#deepFreeze(value[propertyName]);
    });

    return Object.freeze(value);
  }

  static #isPlainObject(value) {
    if (
      value === null ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return (
      prototype === Object.prototype ||
      prototype === null
    );
  }
}