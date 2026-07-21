/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Transparency Stage
 *
 * Declarative Enterprise stage responsible for the deterministic assessment
 * of lifecycle transparency metadata, policies, requirements, disclosures,
 * evidence, traceability, declared risks, gaps and cross-domain alignment.
 *
 * Architectural properties:
 * - immutable
 * - deterministic
 * - side-effect free
 * - metadata-driven
 * - configuration-driven
 * - policy-aware
 * - registry-aware
 * - governance-aware
 * - compliance-aware
 * - security-aware
 * - transparency-aware
 *
 * This module:
 * - does not publish information;
 * - does not modify visibility or permissions;
 * - does not grant access;
 * - does not generate documents;
 * - does not send notifications;
 * - does not execute workflows;
 * - does not execute remediation;
 * - does not activate runtime escalation;
 * - does not access external sources;
 * - does not access the Enterprise Kernel.
 */

export class AIEnterprisePipelineLifecycleTransparencyStage {
  static get stageMetadata() {
    return this.#deepFreeze({
      id: "inteliora.enterprise.pipeline.lifecycle.transparency",
      name: "AIEnterprisePipelineLifecycleTransparencyStage",
      domain: "lifecycle",
      capability: "transparency",
      version: "2.0.0",
      executionModel: "declarative-assessment",
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
      runtimeExecution: false,
      externalAccess: false,
      kernelAccess: false,
      responsibilities: [
        "transparency-metadata-assessment",
        "transparency-scope-assessment",
        "transparency-classification-assessment",
        "transparency-policy-assessment",
        "transparency-requirement-assessment",
        "information-disclosure-assessment",
        "information-quality-assessment",
        "traceability-assessment",
        "provenance-assessment",
        "evidence-assessment",
        "transparency-gap-identification",
        "transparency-risk-identification",
        "cross-capability-alignment-assessment"
      ]
    });
  }

  static get defaultConfiguration() {
    return this.#deepFreeze({
      strictMode: true,
      requireExplicitApplicability: false,
      requireExplicitOwnership: true,
      requireExplicitApproval: true,
      requireDeclaredStakeholders: true,
      requireDeclaredRecipients: true,
      requireDeclaredObjectives: true,
      requireDeclaredInformationClassification: true,
      requireDisclosureCriteria: true,
      requireNonDisclosureCriteria: true,
      requireTraceability: true,
      requireProvenance: true,
      requireEvidence: true,
      requireVersioning: true,
      requireValidity: true,
      requireGapDeclaration: true,
      requireRiskDeclaration: true,
      allowImplicitPositiveAssessment: false,
      acceptedStatuses: [
        "draft",
        "planned",
        "defined",
        "reviewed",
        "approved",
        "active",
        "monitored",
        "restricted",
        "suspended",
        "expired",
        "retired"
      ],
      acceptedClassifications: [
        "public",
        "internal",
        "confidential",
        "restricted",
        "regulated",
        "mixed",
        "unspecified"
      ],
      acceptedVisibilityLevels: [
        "public",
        "organization",
        "business-unit",
        "team",
        "role-based",
        "need-to-know",
        "restricted",
        "confidential",
        "regulated",
        "not-disclosed"
      ],
      assessmentWeights: {
        metadata: 1,
        scopeAndClassification: 1,
        policyAndRequirements: 1,
        ownershipAndAccountability: 1,
        stakeholdersAndRecipients: 1,
        informationDisclosure: 1,
        informationQuality: 1,
        traceabilityAndProvenance: 1,
        evidenceAndMethodology: 1,
        decisionsAndOutcomes: 1,
        risksAndExceptions: 1,
        lifecycleControl: 1,
        actionsAndEscalations: 1,
        enterpriseAlignment: 1
      }
    });
  }

  static get assessmentDimensions() {
    return this.#deepFreeze([
      {
        id: "metadata",
        label: "Transparency metadata",
        required: true,
        fields: [
          "transparency.metadata",
          "metadata.transparency",
          "transparencyMetadata"
        ]
      },
      {
        id: "scope",
        label: "Transparency scope",
        required: true,
        fields: [
          "transparency.scope",
          "transparencyScope"
        ]
      },
      {
        id: "classification",
        label: "Transparency classification",
        required: true,
        fields: [
          "transparency.classification",
          "transparencyClassification",
          "classification.transparency"
        ]
      },
      {
        id: "posture",
        label: "Declared transparency posture",
        required: true,
        fields: [
          "transparency.posture",
          "transparencyPosture"
        ]
      },
      {
        id: "policies",
        label: "Applicable transparency policies",
        required: true,
        fields: [
          "transparency.policies",
          "policies.transparency",
          "transparencyPolicies"
        ]
      },
      {
        id: "standards",
        label: "Applicable transparency standards",
        required: true,
        fields: [
          "transparency.standards",
          "standards.transparency",
          "transparencyStandards"
        ]
      },
      {
        id: "requirements",
        label: "Transparency requirements",
        required: true,
        fields: [
          "transparency.requirements",
          "requirements.transparency",
          "transparencyRequirements"
        ]
      },
      {
        id: "ownership",
        label: "Transparency ownership",
        required: true,
        fields: [
          "transparency.ownership",
          "ownership.transparency",
          "transparencyOwner"
        ]
      },
      {
        id: "responsibilities",
        label: "Transparency responsibilities",
        required: true,
        fields: [
          "transparency.responsibilities",
          "responsibilities.transparency",
          "transparencyResponsibilities"
        ]
      },
      {
        id: "roles",
        label: "Transparency roles",
        required: true,
        fields: [
          "transparency.roles",
          "roles.transparency",
          "transparencyRoles"
        ]
      },
      {
        id: "approvals",
        label: "Transparency approvals",
        required: true,
        fields: [
          "transparency.approvals",
          "approvals.transparency",
          "transparencyApprovals"
        ]
      },
      {
        id: "stakeholders",
        label: "Declared stakeholders",
        required: true,
        fields: [
          "transparency.stakeholders",
          "stakeholders",
          "declaredStakeholders"
        ]
      },
      {
        id: "recipients",
        label: "Information recipients",
        required: true,
        fields: [
          "transparency.recipients",
          "information.recipients",
          "informationRecipients"
        ]
      },
      {
        id: "objectives",
        label: "Transparency objectives",
        required: true,
        fields: [
          "transparency.objectives",
          "objectives.transparency",
          "transparencyObjectives"
        ]
      },
      {
        id: "declaredInformation",
        label: "Declared information",
        required: true,
        fields: [
          "transparency.information.declared",
          "information.declared",
          "declaredInformation"
        ]
      },
      {
        id: "publishableInformation",
        label: "Publishable information",
        required: true,
        fields: [
          "transparency.information.publishable",
          "information.publishable",
          "publishableInformation"
        ]
      },
      {
        id: "confidentialInformation",
        label: "Confidential information",
        required: true,
        fields: [
          "transparency.information.confidential",
          "information.confidential",
          "confidentialInformation"
        ]
      },
      {
        id: "disclosureCriteria",
        label: "Disclosure criteria",
        required: true,
        fields: [
          "transparency.disclosure.criteria",
          "disclosure.criteria",
          "disclosureCriteria"
        ]
      },
      {
        id: "nonDisclosureCriteria",
        label: "Non-disclosure criteria",
        required: true,
        fields: [
          "transparency.nonDisclosure.criteria",
          "nonDisclosure.criteria",
          "nonDisclosureCriteria"
        ]
      },
      {
        id: "visibilityLevels",
        label: "Visibility levels",
        required: true,
        fields: [
          "transparency.visibility.levels",
          "visibility.levels",
          "visibilityLevels"
        ]
      },
      {
        id: "accessibility",
        label: "Declared accessibility",
        required: true,
        fields: [
          "transparency.accessibility",
          "information.accessibility",
          "declaredAccessibility"
        ]
      },
      {
        id: "understandability",
        label: "Declared understandability",
        required: true,
        fields: [
          "transparency.understandability",
          "information.understandability",
          "declaredUnderstandability"
        ]
      },
      {
        id: "clarity",
        label: "Declared clarity",
        required: true,
        fields: [
          "transparency.clarity",
          "information.clarity",
          "declaredClarity"
        ]
      },
      {
        id: "completeness",
        label: "Information completeness",
        required: true,
        fields: [
          "transparency.quality.completeness",
          "information.quality.completeness",
          "informationCompleteness"
        ]
      },
      {
        id: "accuracy",
        label: "Information accuracy",
        required: true,
        fields: [
          "transparency.quality.accuracy",
          "information.quality.accuracy",
          "informationAccuracy"
        ]
      },
      {
        id: "consistency",
        label: "Information consistency",
        required: true,
        fields: [
          "transparency.quality.consistency",
          "information.quality.consistency",
          "informationConsistency"
        ]
      },
      {
        id: "timeliness",
        label: "Information timeliness",
        required: true,
        fields: [
          "transparency.quality.timeliness",
          "information.quality.timeliness",
          "informationTimeliness"
        ]
      },
      {
        id: "availability",
        label: "Information availability",
        required: true,
        fields: [
          "transparency.quality.availability",
          "information.quality.availability",
          "informationAvailability"
        ]
      },
      {
        id: "traceability",
        label: "Transparency traceability",
        required: true,
        fields: [
          "transparency.traceability",
          "traceability.transparency",
          "traceability"
        ]
      },
      {
        id: "provenance",
        label: "Information provenance",
        required: true,
        fields: [
          "transparency.provenance",
          "information.provenance",
          "provenance"
        ]
      },
      {
        id: "sources",
        label: "Declared sources",
        required: true,
        fields: [
          "transparency.sources",
          "information.sources",
          "declaredSources"
        ]
      },
      {
        id: "evidence",
        label: "Declared evidence",
        required: true,
        fields: [
          "transparency.evidence",
          "evidence.transparency",
          "declaredEvidence"
        ]
      },
      {
        id: "assumptions",
        label: "Declared assumptions",
        required: true,
        fields: [
          "transparency.assumptions",
          "assumptions",
          "declaredAssumptions"
        ]
      },
      {
        id: "limitations",
        label: "Declared limitations",
        required: true,
        fields: [
          "transparency.limitations",
          "limitations",
          "declaredLimitations"
        ]
      },
      {
        id: "dependencies",
        label: "Declared dependencies",
        required: true,
        fields: [
          "transparency.dependencies",
          "dependencies",
          "declaredDependencies"
        ]
      },
      {
        id: "methodologies",
        label: "Declared methodologies",
        required: true,
        fields: [
          "transparency.methodologies",
          "methodologies",
          "declaredMethodologies"
        ]
      },
      {
        id: "decisionCriteria",
        label: "Decision criteria",
        required: true,
        fields: [
          "transparency.decision.criteria",
          "decision.criteria",
          "decisionCriteria"
        ]
      },
      {
        id: "declaredLogic",
        label: "Declared logic",
        required: true,
        fields: [
          "transparency.logic",
          "decision.logic",
          "declaredLogic"
        ]
      },
      {
        id: "rationale",
        label: "Declared rationale",
        required: true,
        fields: [
          "transparency.rationale",
          "decision.rationale",
          "declaredRationale"
        ]
      },
      {
        id: "results",
        label: "Declared results",
        required: true,
        fields: [
          "transparency.results",
          "results",
          "declaredResults"
        ]
      },
      {
        id: "impacts",
        label: "Declared impacts",
        required: true,
        fields: [
          "transparency.impacts",
          "impacts",
          "declaredImpacts"
        ]
      },
      {
        id: "risks",
        label: "Declared transparency risks",
        required: true,
        fields: [
          "transparency.risks",
          "risks.transparency",
          "transparencyRisks"
        ]
      },
      {
        id: "conflicts",
        label: "Declared conflicts",
        required: true,
        fields: [
          "transparency.conflicts",
          "conflicts",
          "declaredConflicts"
        ]
      },
      {
        id: "challenges",
        label: "Transparency challenges",
        required: true,
        fields: [
          "transparency.challenges",
          "challenges",
          "contestations"
        ]
      },
      {
        id: "exceptions",
        label: "Transparency exceptions",
        required: true,
        fields: [
          "transparency.exceptions",
          "exceptions.transparency",
          "transparencyExceptions"
        ]
      },
      {
        id: "waivers",
        label: "Transparency waivers",
        required: true,
        fields: [
          "transparency.waivers",
          "waivers.transparency",
          "transparencyWaivers"
        ]
      },
      {
        id: "deadlines",
        label: "Transparency deadlines",
        required: true,
        fields: [
          "transparency.deadlines",
          "deadlines.transparency",
          "transparencyDeadlines"
        ]
      },
      {
        id: "validity",
        label: "Transparency validity",
        required: true,
        fields: [
          "transparency.validity",
          "validity.transparency",
          "transparencyValidity"
        ]
      },
      {
        id: "versioning",
        label: "Transparency versioning",
        required: true,
        fields: [
          "transparency.versioning",
          "versioning.transparency",
          "transparencyVersioning"
        ]
      },
      {
        id: "status",
        label: "Transparency status",
        required: true,
        fields: [
          "transparency.status",
          "status.transparency",
          "transparencyStatus"
        ]
      },
      {
        id: "gaps",
        label: "Transparency gaps",
        required: true,
        fields: [
          "transparency.gaps",
          "gaps.transparency",
          "transparencyGaps"
        ]
      },
      {
        id: "actions",
        label: "Declared transparency actions",
        required: true,
        fields: [
          "transparency.actions",
          "actions.transparency",
          "transparencyActions"
        ]
      },
      {
        id: "escalations",
        label: "Declared transparency escalations",
        required: true,
        fields: [
          "transparency.escalations",
          "escalations.transparency",
          "transparencyEscalations"
        ]
      }
    ]);
  }

  static get alignmentCapabilities() {
    return this.#deepFreeze([
      {
        id: "registry",
        label: "Registry",
        fields: [
          "alignment.registry",
          "transparency.alignment.registry",
          "registryAlignment"
        ]
      },
      {
        id: "governance",
        label: "Governance",
        fields: [
          "alignment.governance",
          "transparency.alignment.governance",
          "governanceAlignment"
        ]
      },
      {
        id: "compliance",
        label: "Compliance",
        fields: [
          "alignment.compliance",
          "transparency.alignment.compliance",
          "complianceAlignment"
        ]
      },
      {
        id: "security",
        label: "Security",
        fields: [
          "alignment.security",
          "transparency.alignment.security",
          "securityAlignment"
        ]
      },
      {
        id: "transparency",
        label: "Transparency",
        fields: [
          "alignment.transparency",
          "transparency.alignment.transparency",
          "transparencyAlignment"
        ]
      }
    ]);
  }

  #configuration;

  constructor(configuration = {}) {
    const normalizedConfiguration =
      AIEnterprisePipelineLifecycleTransparencyStage.#normalizeConfiguration(
        configuration
      );

    this.#configuration =
      AIEnterprisePipelineLifecycleTransparencyStage.#deepFreeze(
        normalizedConfiguration
      );

    Object.freeze(this);
  }

  get metadata() {
    return AIEnterprisePipelineLifecycleTransparencyStage.stageMetadata;
  }

  get configuration() {
    return this.#configuration;
  }

  /**
   * Produces a deterministic, declarative and deeply immutable transparency
   * assessment.
   *
   * No input object is mutated.
   * No runtime action is executed.
   *
   * @param {object} input Declarative lifecycle transparency input.
   * @returns {object} Deeply immutable assessment result.
   */
  evaluate(input = {}) {
    const Stage = AIEnterprisePipelineLifecycleTransparencyStage;
    const normalizedInput = Stage.#normalizeInput(input);

    const dimensionAssessments = Stage.assessmentDimensions.map((dimension) =>
      Stage.#assessDimension(
        normalizedInput,
        dimension,
        this.#configuration
      )
    );

    const alignmentAssessments = Stage.alignmentCapabilities.map((capability) =>
      Stage.#assessAlignment(normalizedInput, capability)
    );

    const semanticAssessments = Stage.#assessSemanticConstraints(
      normalizedInput,
      this.#configuration
    );

    const findings = Stage.#buildFindings(
      dimensionAssessments,
      alignmentAssessments,
      semanticAssessments
    );

    const declaredGaps = Stage.#normalizeCollection(
      Stage.#resolveFirst(normalizedInput, [
        "transparency.gaps",
        "gaps.transparency",
        "transparencyGaps"
      ])
    );

    const declaredRisks = Stage.#normalizeCollection(
      Stage.#resolveFirst(normalizedInput, [
        "transparency.risks",
        "risks.transparency",
        "transparencyRisks"
      ])
    );

    const declaredActions = Stage.#normalizeCollection(
      Stage.#resolveFirst(normalizedInput, [
        "transparency.actions",
        "actions.transparency",
        "transparencyActions"
      ])
    );

    const declaredEscalations = Stage.#normalizeCollection(
      Stage.#resolveFirst(normalizedInput, [
        "transparency.escalations",
        "escalations.transparency",
        "transparencyEscalations"
      ])
    );

    const assessmentSummary = Stage.#buildSummary(
      dimensionAssessments,
      alignmentAssessments,
      semanticAssessments,
      findings,
      this.#configuration
    );

    const assessmentBasis = {
      inputFingerprint: Stage.#fingerprint(normalizedInput),
      configurationFingerprint: Stage.#fingerprint(this.#configuration),
      assessedDimensionCount: dimensionAssessments.length,
      assessedAlignmentCount: alignmentAssessments.length,
      semanticConstraintCount: semanticAssessments.length,
      evaluationModel: "deterministic-declarative",
      evaluatedAtRuntime: false
    };

    const result = {
      stage: Stage.stageMetadata,
      assessmentId: Stage.#createAssessmentId(
        normalizedInput,
        this.#configuration
      ),
      outcome: assessmentSummary.outcome,
      status: assessmentSummary.status,
      compliant: assessmentSummary.compliant,
      complete: assessmentSummary.complete,
      score: assessmentSummary.score,
      summary: assessmentSummary,
      dimensions: dimensionAssessments,
      semanticConstraints: semanticAssessments,
      alignment: {
        registry: Stage.#findAssessment(
          alignmentAssessments,
          "registry"
        ),
        governance: Stage.#findAssessment(
          alignmentAssessments,
          "governance"
        ),
        compliance: Stage.#findAssessment(
          alignmentAssessments,
          "compliance"
        ),
        security: Stage.#findAssessment(
          alignmentAssessments,
          "security"
        ),
        transparency: Stage.#findAssessment(
          alignmentAssessments,
          "transparency"
        ),
        assessments: alignmentAssessments
      },
      declarations: {
        gaps: declaredGaps,
        risks: declaredRisks,
        actions: declaredActions,
        escalations: declaredEscalations
      },
      findings,
      assessmentBasis,
      runtimeEffects: {
        informationPublished: false,
        visibilityModified: false,
        permissionsModified: false,
        accessGranted: false,
        documentGenerated: false,
        notificationSent: false,
        workflowExecuted: false,
        remediationExecuted: false,
        escalationActivated: false,
        externalSourceAccessed: false,
        kernelAccessed: false
      }
    };

    return Stage.#deepFreeze(result);
  }

  /**
   * Alias maintained as a declarative stage-oriented API.
   *
   * @param {object} input Declarative lifecycle transparency input.
   * @returns {object} Deeply immutable assessment result.
   */
  assess(input = {}) {
    return this.evaluate(input);
  }

  static #normalizeConfiguration(configuration) {
    const safeConfiguration = this.#isPlainObject(configuration)
      ? this.#clone(configuration)
      : {};

    const defaults = this.defaultConfiguration;

    const assessmentWeights = this.#isPlainObject(
      safeConfiguration.assessmentWeights
    )
      ? {
          ...defaults.assessmentWeights,
          ...safeConfiguration.assessmentWeights
        }
      : defaults.assessmentWeights;

    return {
      ...defaults,
      ...safeConfiguration,
      acceptedStatuses: this.#normalizeStringCollection(
        safeConfiguration.acceptedStatuses ?? defaults.acceptedStatuses
      ),
      acceptedClassifications: this.#normalizeStringCollection(
        safeConfiguration.acceptedClassifications ??
          defaults.acceptedClassifications
      ),
      acceptedVisibilityLevels: this.#normalizeStringCollection(
        safeConfiguration.acceptedVisibilityLevels ??
          defaults.acceptedVisibilityLevels
      ),
      assessmentWeights: this.#normalizeWeights(assessmentWeights)
    };
  }

  static #normalizeInput(input) {
    if (!this.#isPlainObject(input)) {
      return {};
    }

    return this.#deepFreeze(this.#clone(input));
  }

  static #assessDimension(input, dimension, configuration) {
    const resolved = this.#resolveFirstWithPath(input, dimension.fields);
    const applicable = this.#resolveApplicability(
      input,
      dimension.id,
      resolved.value,
      configuration
    );

    if (!applicable) {
      return this.#deepFreeze({
        id: dimension.id,
        label: dimension.label,
        required: dimension.required,
        applicable: false,
        status: "not-applicable",
        present: resolved.present,
        sourcePath: resolved.path,
        valueType: this.#valueType(resolved.value),
        completeness: 1,
        findings: []
      });
    }

    const present = this.#isMeaningfullyDeclared(resolved.value);
    const completeness = this.#calculateValueCompleteness(resolved.value);
    const status = present
      ? completeness >= 1
        ? "satisfied"
        : "partial"
      : dimension.required
        ? "missing"
        : "not-declared";

    const findings = [];

    if (!present && dimension.required) {
      findings.push({
        code: `TRANSPARENCY_${this.#toConstant(dimension.id)}_MISSING`,
        severity: "high",
        category: "transparency-completeness",
        message: `${dimension.label} is not explicitly declared.`,
        dimension: dimension.id,
        sourcePath: resolved.path
      });
    } else if (present && completeness < 1) {
      findings.push({
        code: `TRANSPARENCY_${this.#toConstant(dimension.id)}_PARTIAL`,
        severity: "medium",
        category: "transparency-completeness",
        message: `${dimension.label} is only partially declared.`,
        dimension: dimension.id,
        sourcePath: resolved.path
      });
    }

    return this.#deepFreeze({
      id: dimension.id,
      label: dimension.label,
      required: dimension.required,
      applicable: true,
      status,
      present,
      sourcePath: resolved.path,
      valueType: this.#valueType(resolved.value),
      completeness,
      findings
    });
  }

  static #assessAlignment(input, capability) {
    const resolved = this.#resolveFirstWithPath(input, capability.fields);
    const present = this.#isMeaningfullyDeclared(resolved.value);
    const normalizedValue = this.#normalizeAlignmentValue(resolved.value);

    let status = "missing";
    let aligned = false;

    if (present) {
      if (normalizedValue === true) {
        status = "aligned";
        aligned = true;
      } else if (normalizedValue === false) {
        status = "not-aligned";
      } else {
        status = "declared";
        aligned = this.#isPositiveDeclaration(resolved.value);
      }
    }

    const findings = [];

    if (!present) {
      findings.push({
        code: `TRANSPARENCY_ALIGNMENT_${this.#toConstant(
          capability.id
        )}_MISSING`,
        severity: "high",
        category: "enterprise-alignment",
        message: `${capability.label} alignment is not explicitly declared.`,
        capability: capability.id,
        sourcePath: resolved.path
      });
    } else if (!aligned) {
      findings.push({
        code: `TRANSPARENCY_ALIGNMENT_${this.#toConstant(
          capability.id
        )}_NOT_CONFIRMED`,
        severity: "high",
        category: "enterprise-alignment",
        message: `${capability.label} alignment is declared but not positively confirmed.`,
        capability: capability.id,
        sourcePath: resolved.path
      });
    }

    return this.#deepFreeze({
      id: capability.id,
      label: capability.label,
      present,
      aligned,
      status,
      sourcePath: resolved.path,
      findings
    });
  }

  static #assessSemanticConstraints(input, configuration) {
    const assessments = [
      this.#assessClassification(input, configuration),
      this.#assessVisibilityLevels(input, configuration),
      this.#assessTransparencyStatus(input, configuration),
      this.#assessDisclosureSeparation(input),
      this.#assessOwnershipAndApproval(input, configuration),
      this.#assessTraceabilityAndProvenance(input, configuration),
      this.#assessValidityAndVersioning(input, configuration),
      this.#assessDeclaredGapsAndRisks(input, configuration)
    ];

    return this.#deepFreeze(assessments);
  }

  static #assessClassification(input, configuration) {
    const resolved = this.#resolveFirstWithPath(input, [
      "transparency.classification",
      "transparencyClassification",
      "classification.transparency"
    ]);

    const values = this.#normalizeStringCollection(resolved.value);
    const accepted = configuration.acceptedClassifications;
    const invalidValues = values.filter((value) => !accepted.includes(value));
    const present = values.length > 0;
    const satisfied = present && invalidValues.length === 0;

    const findings = [];

    if (!present) {
      findings.push({
        code: "TRANSPARENCY_CLASSIFICATION_NOT_DECLARED",
        severity: "high",
        category: "classification",
        message: "Transparency classification is not declared.",
        sourcePath: resolved.path
      });
    }

    if (invalidValues.length > 0) {
      findings.push({
        code: "TRANSPARENCY_CLASSIFICATION_UNRECOGNIZED",
        severity: "high",
        category: "classification",
        message:
          "One or more transparency classifications are not accepted by the configured baseline.",
        sourcePath: resolved.path,
        details: {
          invalidValues
        }
      });
    }

    return this.#deepFreeze({
      id: "classification-validity",
      label: "Transparency classification validity",
      status: satisfied ? "satisfied" : present ? "failed" : "missing",
      satisfied,
      sourcePath: resolved.path,
      declaredValues: values,
      acceptedValues: accepted,
      invalidValues,
      findings
    });
  }

  static #assessVisibilityLevels(input, configuration) {
    const resolved = this.#resolveFirstWithPath(input, [
      "transparency.visibility.levels",
      "visibility.levels",
      "visibilityLevels"
    ]);

    const values = this.#normalizeStringCollection(resolved.value);
    const accepted = configuration.acceptedVisibilityLevels;
    const invalidValues = values.filter((value) => !accepted.includes(value));
    const present = values.length > 0;
    const satisfied = present && invalidValues.length === 0;

    const findings = [];

    if (!present) {
      findings.push({
        code: "TRANSPARENCY_VISIBILITY_LEVELS_NOT_DECLARED",
        severity: "high",
        category: "visibility",
        message: "Transparency visibility levels are not declared.",
        sourcePath: resolved.path
      });
    }

    if (invalidValues.length > 0) {
      findings.push({
        code: "TRANSPARENCY_VISIBILITY_LEVELS_UNRECOGNIZED",
        severity: "high",
        category: "visibility",
        message:
          "One or more declared visibility levels are not accepted by the configured baseline.",
        sourcePath: resolved.path,
        details: {
          invalidValues
        }
      });
    }

    return this.#deepFreeze({
      id: "visibility-level-validity",
      label: "Visibility level validity",
      status: satisfied ? "satisfied" : present ? "failed" : "missing",
      satisfied,
      sourcePath: resolved.path,
      declaredValues: values,
      acceptedValues: accepted,
      invalidValues,
      findings
    });
  }

  static #assessTransparencyStatus(input, configuration) {
    const resolved = this.#resolveFirstWithPath(input, [
      "transparency.status",
      "status.transparency",
      "transparencyStatus"
    ]);

    const normalizedStatus =
      typeof resolved.value === "string"
        ? resolved.value.trim().toLowerCase()
        : "";

    const present = normalizedStatus.length > 0;
    const accepted =
      present &&
      configuration.acceptedStatuses.includes(normalizedStatus);

    const findings = [];

    if (!present) {
      findings.push({
        code: "TRANSPARENCY_STATUS_NOT_DECLARED",
        severity: "high",
        category: "lifecycle-status",
        message: "Transparency status is not declared.",
        sourcePath: resolved.path
      });
    } else if (!accepted) {
      findings.push({
        code: "TRANSPARENCY_STATUS_UNRECOGNIZED",
        severity: "medium",
        category: "lifecycle-status",
        message:
          "The declared transparency status is not accepted by the configured baseline.",
        sourcePath: resolved.path,
        details: {
          declaredStatus: normalizedStatus,
          acceptedStatuses: configuration.acceptedStatuses
        }
      });
    }

    return this.#deepFreeze({
      id: "transparency-status-validity",
      label: "Transparency status validity",
      status: accepted ? "satisfied" : present ? "failed" : "missing",
      satisfied: accepted,
      sourcePath: resolved.path,
      declaredStatus: normalizedStatus || null,
      acceptedStatuses: configuration.acceptedStatuses,
      findings
    });
  }

  static #assessDisclosureSeparation(input) {
    const publishable = this.#normalizeComparableCollection(
      this.#resolveFirst(input, [
        "transparency.information.publishable",
        "information.publishable",
        "publishableInformation"
      ])
    );

    const confidential = this.#normalizeComparableCollection(
      this.#resolveFirst(input, [
        "transparency.information.confidential",
        "information.confidential",
        "confidentialInformation"
      ])
    );

    const overlaps = publishable.filter((item) =>
      confidential.includes(item)
    );

    const declarationsPresent =
      publishable.length > 0 || confidential.length > 0;

    const satisfied = declarationsPresent && overlaps.length === 0;
    const findings = [];

    if (!declarationsPresent) {
      findings.push({
        code: "TRANSPARENCY_INFORMATION_CLASSIFICATION_NOT_DECLARED",
        severity: "high",
        category: "information-disclosure",
        message:
          "Publishable and confidential information classifications are not declared."
      });
    }

    if (overlaps.length > 0) {
      findings.push({
        code: "TRANSPARENCY_DISCLOSURE_CLASSIFICATION_CONFLICT",
        severity: "critical",
        category: "information-disclosure",
        message:
          "One or more information items are simultaneously declared as publishable and confidential.",
        details: {
          overlaps
        }
      });
    }

    return this.#deepFreeze({
      id: "disclosure-classification-separation",
      label: "Disclosure classification separation",
      status: satisfied
        ? "satisfied"
        : overlaps.length > 0
          ? "failed"
          : "missing",
      satisfied,
      publishableDeclarationCount: publishable.length,
      confidentialDeclarationCount: confidential.length,
      overlaps,
      findings
    });
  }

  static #assessOwnershipAndApproval(input, configuration) {
    const ownership = this.#resolveFirstWithPath(input, [
      "transparency.ownership",
      "ownership.transparency",
      "transparencyOwner"
    ]);

    const approvals = this.#resolveFirstWithPath(input, [
      "transparency.approvals",
      "approvals.transparency",
      "transparencyApprovals"
    ]);

    const ownershipPresent = this.#isMeaningfullyDeclared(ownership.value);
    const approvalPresent = this.#isMeaningfullyDeclared(approvals.value);

    const ownershipSatisfied =
      !configuration.requireExplicitOwnership || ownershipPresent;

    const approvalSatisfied =
      !configuration.requireExplicitApproval || approvalPresent;

    const satisfied = ownershipSatisfied && approvalSatisfied;
    const findings = [];

    if (!ownershipSatisfied) {
      findings.push({
        code: "TRANSPARENCY_OWNERSHIP_REQUIRED",
        severity: "high",
        category: "ownership",
        message:
          "Explicit transparency ownership is required but not declared.",
        sourcePath: ownership.path
      });
    }

    if (!approvalSatisfied) {
      findings.push({
        code: "TRANSPARENCY_APPROVAL_REQUIRED",
        severity: "high",
        category: "approval",
        message:
          "Explicit transparency approval is required but not declared.",
        sourcePath: approvals.path
      });
    }

    return this.#deepFreeze({
      id: "ownership-and-approval",
      label: "Ownership and approval",
      status: satisfied ? "satisfied" : "failed",
      satisfied,
      ownershipPresent,
      approvalPresent,
      ownershipSourcePath: ownership.path,
      approvalSourcePath: approvals.path,
      findings
    });
  }

  static #assessTraceabilityAndProvenance(input, configuration) {
    const traceability = this.#resolveFirstWithPath(input, [
      "transparency.traceability",
      "traceability.transparency",
      "traceability"
    ]);

    const provenance = this.#resolveFirstWithPath(input, [
      "transparency.provenance",
      "information.provenance",
      "provenance"
    ]);

    const evidence = this.#resolveFirstWithPath(input, [
      "transparency.evidence",
      "evidence.transparency",
      "declaredEvidence"
    ]);

    const traceabilityPresent = this.#isMeaningfullyDeclared(
      traceability.value
    );

    const provenancePresent = this.#isMeaningfullyDeclared(provenance.value);
    const evidencePresent = this.#isMeaningfullyDeclared(evidence.value);

    const traceabilitySatisfied =
      !configuration.requireTraceability || traceabilityPresent;

    const provenanceSatisfied =
      !configuration.requireProvenance || provenancePresent;

    const evidenceSatisfied =
      !configuration.requireEvidence || evidencePresent;

    const satisfied =
      traceabilitySatisfied &&
      provenanceSatisfied &&
      evidenceSatisfied;

    const findings = [];

    if (!traceabilitySatisfied) {
      findings.push({
        code: "TRANSPARENCY_TRACEABILITY_REQUIRED",
        severity: "high",
        category: "traceability",
        message:
          "Transparency traceability is required but not declared.",
        sourcePath: traceability.path
      });
    }

    if (!provenanceSatisfied) {
      findings.push({
        code: "TRANSPARENCY_PROVENANCE_REQUIRED",
        severity: "high",
        category: "provenance",
        message:
          "Information provenance is required but not declared.",
        sourcePath: provenance.path
      });
    }

    if (!evidenceSatisfied) {
      findings.push({
        code: "TRANSPARENCY_EVIDENCE_REQUIRED",
        severity: "high",
        category: "evidence",
        message:
          "Transparency evidence is required but not declared.",
        sourcePath: evidence.path
      });
    }

    return this.#deepFreeze({
      id: "traceability-provenance-evidence",
      label: "Traceability, provenance and evidence",
      status: satisfied ? "satisfied" : "failed",
      satisfied,
      traceabilityPresent,
      provenancePresent,
      evidencePresent,
      traceabilitySourcePath: traceability.path,
      provenanceSourcePath: provenance.path,
      evidenceSourcePath: evidence.path,
      findings
    });
  }

  static #assessValidityAndVersioning(input, configuration) {
    const validity = this.#resolveFirstWithPath(input, [
      "transparency.validity",
      "validity.transparency",
      "transparencyValidity"
    ]);

    const versioning = this.#resolveFirstWithPath(input, [
      "transparency.versioning",
      "versioning.transparency",
      "transparencyVersioning"
    ]);

    const validityPresent = this.#isMeaningfullyDeclared(validity.value);
    const versioningPresent = this.#isMeaningfullyDeclared(versioning.value);

    const validitySatisfied =
      !configuration.requireValidity || validityPresent;

    const versioningSatisfied =
      !configuration.requireVersioning || versioningPresent;

    const satisfied = validitySatisfied && versioningSatisfied;
    const findings = [];

    if (!validitySatisfied) {
      findings.push({
        code: "TRANSPARENCY_VALIDITY_REQUIRED",
        severity: "high",
        category: "lifecycle-control",
        message:
          "Transparency validity is required but not declared.",
        sourcePath: validity.path
      });
    }

    if (!versioningSatisfied) {
      findings.push({
        code: "TRANSPARENCY_VERSIONING_REQUIRED",
        severity: "high",
        category: "lifecycle-control",
        message:
          "Transparency versioning is required but not declared.",
        sourcePath: versioning.path
      });
    }

    return this.#deepFreeze({
      id: "validity-and-versioning",
      label: "Validity and versioning",
      status: satisfied ? "satisfied" : "failed",
      satisfied,
      validityPresent,
      versioningPresent,
      validitySourcePath: validity.path,
      versioningSourcePath: versioning.path,
      findings
    });
  }

  static #assessDeclaredGapsAndRisks(input, configuration) {
    const gaps = this.#resolveFirstWithPath(input, [
      "transparency.gaps",
      "gaps.transparency",
      "transparencyGaps"
    ]);

    const risks = this.#resolveFirstWithPath(input, [
      "transparency.risks",
      "risks.transparency",
      "transparencyRisks"
    ]);

    const gapsDeclared = this.#isExplicitlyDeclared(gaps.value);
    const risksDeclared = this.#isExplicitlyDeclared(risks.value);

    const gapsSatisfied =
      !configuration.requireGapDeclaration || gapsDeclared;

    const risksSatisfied =
      !configuration.requireRiskDeclaration || risksDeclared;

    const satisfied = gapsSatisfied && risksSatisfied;
    const findings = [];

    if (!gapsSatisfied) {
      findings.push({
        code: "TRANSPARENCY_GAPS_DECLARATION_REQUIRED",
        severity: "medium",
        category: "gap-management",
        message:
          "A transparency gaps declaration is required, including an explicit empty declaration when no gaps are known.",
        sourcePath: gaps.path
      });
    }

    if (!risksSatisfied) {
      findings.push({
        code: "TRANSPARENCY_RISKS_DECLARATION_REQUIRED",
        severity: "medium",
        category: "risk-management",
        message:
          "A transparency risks declaration is required, including an explicit empty declaration when no risks are known.",
        sourcePath: risks.path
      });
    }

    return this.#deepFreeze({
      id: "declared-gaps-and-risks",
      label: "Declared gaps and risks",
      status: satisfied ? "satisfied" : "failed",
      satisfied,
      gapsDeclared,
      risksDeclared,
      gapCount: this.#normalizeCollection(gaps.value).length,
      riskCount: this.#normalizeCollection(risks.value).length,
      gapsSourcePath: gaps.path,
      risksSourcePath: risks.path,
      findings
    });
  }

  static #buildFindings(
    dimensionAssessments,
    alignmentAssessments,
    semanticAssessments
  ) {
    const findings = [
      ...dimensionAssessments.flatMap(
        (assessment) => assessment.findings ?? []
      ),
      ...alignmentAssessments.flatMap(
        (assessment) => assessment.findings ?? []
      ),
      ...semanticAssessments.flatMap(
        (assessment) => assessment.findings ?? []
      )
    ];

    return this.#deepFreeze(
      findings
        .map((finding) => this.#clone(finding))
        .sort((left, right) => {
          const severityDifference =
            this.#severityRank(right.severity) -
            this.#severityRank(left.severity);

          if (severityDifference !== 0) {
            return severityDifference;
          }

          return String(left.code).localeCompare(String(right.code));
        })
    );
  }

  static #buildSummary(
    dimensionAssessments,
    alignmentAssessments,
    semanticAssessments,
    findings,
    configuration
  ) {
    const applicableDimensions = dimensionAssessments.filter(
      (assessment) => assessment.applicable
    );

    const satisfiedDimensions = applicableDimensions.filter(
      (assessment) => assessment.status === "satisfied"
    );

    const partialDimensions = applicableDimensions.filter(
      (assessment) => assessment.status === "partial"
    );

    const missingDimensions = applicableDimensions.filter(
      (assessment) => assessment.status === "missing"
    );

    const alignedCapabilities = alignmentAssessments.filter(
      (assessment) => assessment.aligned
    );

    const satisfiedSemanticConstraints = semanticAssessments.filter(
      (assessment) => assessment.satisfied
    );

    const criticalFindings = findings.filter(
      (finding) => finding.severity === "critical"
    );

    const highFindings = findings.filter(
      (finding) => finding.severity === "high"
    );

    const mediumFindings = findings.filter(
      (finding) => finding.severity === "medium"
    );

    const lowFindings = findings.filter(
      (finding) => finding.severity === "low"
    );

    const dimensionScore = this.#ratio(
      satisfiedDimensions.length +
        partialDimensions.length * 0.5,
      applicableDimensions.length
    );

    const alignmentScore = this.#ratio(
      alignedCapabilities.length,
      alignmentAssessments.length
    );

    const semanticScore = this.#ratio(
      satisfiedSemanticConstraints.length,
      semanticAssessments.length
    );

    const weightedScore = this.#round(
      (dimensionScore * 0.6 +
        alignmentScore * 0.2 +
        semanticScore * 0.2) *
        100,
      2
    );

    const complete =
      missingDimensions.length === 0 &&
      partialDimensions.length === 0;

    const compliant =
      criticalFindings.length === 0 &&
      highFindings.length === 0 &&
      alignedCapabilities.length === alignmentAssessments.length &&
      satisfiedSemanticConstraints.length === semanticAssessments.length;

    let outcome = "non-conformant";
    let status = "failed";

    if (compliant && complete) {
      outcome = "conformant";
      status = "passed";
    } else if (
      criticalFindings.length === 0 &&
      weightedScore >= 70
    ) {
      outcome = "partially-conformant";
      status = "review-required";
    }

    if (
      configuration.strictMode &&
      (missingDimensions.length > 0 ||
        highFindings.length > 0 ||
        criticalFindings.length > 0)
    ) {
      outcome = "non-conformant";
      status = "failed";
    }

    return this.#deepFreeze({
      outcome,
      status,
      compliant,
      complete,
      score: weightedScore,
      applicableDimensionCount: applicableDimensions.length,
      satisfiedDimensionCount: satisfiedDimensions.length,
      partialDimensionCount: partialDimensions.length,
      missingDimensionCount: missingDimensions.length,
      alignedCapabilityCount: alignedCapabilities.length,
      assessedCapabilityCount: alignmentAssessments.length,
      satisfiedSemanticConstraintCount:
        satisfiedSemanticConstraints.length,
      assessedSemanticConstraintCount: semanticAssessments.length,
      findingCount: findings.length,
      criticalFindingCount: criticalFindings.length,
      highFindingCount: highFindings.length,
      mediumFindingCount: mediumFindings.length,
      lowFindingCount: lowFindings.length,
      strictMode: configuration.strictMode
    });
  }

  static #resolveApplicability(
    input,
    dimensionId,
    resolvedValue,
    configuration
  ) {
    const applicabilityValue = this.#resolveFirst(input, [
      `transparency.applicability.${dimensionId}`,
      `applicability.transparency.${dimensionId}`,
      `applicability.${dimensionId}`
    ]);

    if (typeof applicabilityValue === "boolean") {
      return applicabilityValue;
    }

    if (
      typeof applicabilityValue === "string" &&
      applicabilityValue.trim().length > 0
    ) {
      const normalized = applicabilityValue.trim().toLowerCase();

      if (
        ["false", "not-applicable", "not_applicable", "n/a", "na"].includes(
          normalized
        )
      ) {
        return false;
      }

      if (
        ["true", "applicable", "required"].includes(normalized)
      ) {
        return true;
      }
    }

    if (configuration.requireExplicitApplicability) {
      return this.#isExplicitlyDeclared(resolvedValue);
    }

    return true;
  }

  static #resolveFirst(source, paths) {
    return this.#resolveFirstWithPath(source, paths).value;
  }

  static #resolveFirstWithPath(source, paths) {
    for (const path of paths) {
      const resolved = this.#resolvePath(source, path);

      if (resolved.present) {
        return {
          present: true,
          path,
          value: resolved.value
        };
      }
    }

    return {
      present: false,
      path: paths[0] ?? null,
      value: undefined
    };
  }

  static #resolvePath(source, path) {
    if (!this.#isPlainObject(source) || typeof path !== "string") {
      return {
        present: false,
        value: undefined
      };
    }

    const segments = path.split(".").filter(Boolean);
    let current = source;

    for (const segment of segments) {
      if (
        current === null ||
        typeof current !== "object" ||
        !Object.prototype.hasOwnProperty.call(current, segment)
      ) {
        return {
          present: false,
          value: undefined
        };
      }

      current = current[segment];
    }

    return {
      present: true,
      value: current
    };
  }

  static #normalizeAlignmentValue(value) {
    if (typeof value === "boolean") {
      return value;
    }

    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();

      if (
        [
          "aligned",
          "compliant",
          "confirmed",
          "satisfied",
          "approved",
          "true",
          "yes"
        ].includes(normalized)
      ) {
        return true;
      }

      if (
        [
          "not-aligned",
          "non-compliant",
          "rejected",
          "failed",
          "false",
          "no"
        ].includes(normalized)
      ) {
        return false;
      }
    }

    if (this.#isPlainObject(value)) {
      const explicitValue =
        value.aligned ??
        value.compliant ??
        value.confirmed ??
        value.satisfied ??
        value.approved;

      if (typeof explicitValue === "boolean") {
        return explicitValue;
      }

      if (typeof value.status === "string") {
        return this.#normalizeAlignmentValue(value.status);
      }
    }

    return null;
  }

  static #isPositiveDeclaration(value) {
    if (value === true) {
      return true;
    }

    if (typeof value === "string") {
      return [
        "aligned",
        "compliant",
        "confirmed",
        "satisfied",
        "approved",
        "active",
        "defined",
        "reviewed",
        "true",
        "yes"
      ].includes(value.trim().toLowerCase());
    }

    if (this.#isPlainObject(value)) {
      return [
        value.aligned,
        value.compliant,
        value.confirmed,
        value.satisfied,
        value.approved
      ].some((candidate) => candidate === true);
    }

    return false;
  }

  static #isExplicitlyDeclared(value) {
    return value !== undefined;
  }

  static #isMeaningfullyDeclared(value) {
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

  static #calculateValueCompleteness(value) {
    if (!this.#isMeaningfullyDeclared(value)) {
      return 0;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return 0;
      }

      const declaredItems = value.filter((item) =>
        this.#isMeaningfullyDeclared(item)
      ).length;

      return this.#round(declaredItems / value.length, 4);
    }

    if (this.#isPlainObject(value)) {
      const keys = Object.keys(value);

      if (keys.length === 0) {
        return 0;
      }

      const declaredProperties = keys.filter((key) =>
        this.#isMeaningfullyDeclared(value[key])
      ).length;

      return this.#round(declaredProperties / keys.length, 4);
    }

    return 1;
  }

  static #normalizeCollection(value) {
    if (value === undefined || value === null) {
      return [];
    }

    const collection = Array.isArray(value) ? value : [value];

    return this.#deepFreeze(
      collection
        .filter((item) => item !== undefined && item !== null)
        .map((item) => this.#clone(item))
        .sort((left, right) =>
          this.#stableStringify(left).localeCompare(
            this.#stableStringify(right)
          )
        )
    );
  }

  static #normalizeComparableCollection(value) {
    return this.#normalizeCollection(value)
      .map((item) => this.#stableStringify(item).toLowerCase())
      .filter((item, index, collection) =>
        collection.indexOf(item) === index
      )
      .sort((left, right) => left.localeCompare(right));
  }

  static #normalizeStringCollection(value) {
    if (value === undefined || value === null) {
      return [];
    }

    const values = Array.isArray(value) ? value : [value];

    return Object.freeze(
      values
        .filter((item) => typeof item === "string")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
        .filter((item, index, collection) =>
          collection.indexOf(item) === index
        )
        .sort((left, right) => left.localeCompare(right))
    );
  }

  static #normalizeWeights(weights) {
    const normalized = {};

    Object.keys(weights)
      .sort((left, right) => left.localeCompare(right))
      .forEach((key) => {
        const candidate = Number(weights[key]);

        normalized[key] =
          Number.isFinite(candidate) && candidate >= 0
            ? candidate
            : 1;
      });

    return normalized;
  }

  static #findAssessment(assessments, id) {
    return (
      assessments.find((assessment) => assessment.id === id) ??
      this.#deepFreeze({
        id,
        label: id,
        present: false,
        aligned: false,
        status: "missing",
        sourcePath: null,
        findings: []
      })
    );
  }

  static #valueType(value) {
    if (value === null) {
      return "null";
    }

    if (Array.isArray(value)) {
      return "array";
    }

    return typeof value;
  }

  static #severityRank(severity) {
    const ranks = {
      critical: 4,
      high: 3,
      medium: 2,
      low: 1,
      informational: 0
    };

    return ranks[severity] ?? 0;
  }

  static #ratio(numerator, denominator) {
    if (!Number.isFinite(denominator) || denominator <= 0) {
      return 1;
    }

    return this.#round(numerator / denominator, 6);
  }

  static #round(value, decimals = 2) {
    const factor = 10 ** decimals;
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  static #createAssessmentId(input, configuration) {
    const fingerprint = this.#fingerprint({
      stage: this.stageMetadata.id,
      stageVersion: this.stageMetadata.version,
      input,
      configuration
    });

    return `lifecycle-transparency-${fingerprint}`;
  }

  static #fingerprint(value) {
    const serialized = this.#stableStringify(value);
    let hash = 2166136261;

    for (let index = 0; index < serialized.length; index += 1) {
      hash ^= serialized.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }

    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  static #stableStringify(value) {
    if (value === null) {
      return "null";
    }

    if (value === undefined) {
      return '"[undefined]"';
    }

    if (typeof value === "number") {
      if (Number.isNaN(value)) {
        return '"[NaN]"';
      }

      if (value === Infinity) {
        return '"[Infinity]"';
      }

      if (value === -Infinity) {
        return '"[-Infinity]"';
      }

      return JSON.stringify(value);
    }

    if (
      typeof value === "string" ||
      typeof value === "boolean"
    ) {
      return JSON.stringify(value);
    }

    if (typeof value === "bigint") {
      return JSON.stringify(value.toString());
    }

    if (Array.isArray(value)) {
      return `[${value
        .map((item) => this.#stableStringify(item))
        .join(",")}]`;
    }

    if (this.#isPlainObject(value)) {
      const properties = Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .map(
          (key) =>
            `${JSON.stringify(key)}:${this.#stableStringify(value[key])}`
        );

      return `{${properties.join(",")}}`;
    }

    return JSON.stringify(String(value));
  }

  static #toConstant(value) {
    return String(value)
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toUpperCase();
  }

  static #clone(value, seen = new WeakMap()) {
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

      value.forEach((item) => {
        clone.push(this.#clone(item, seen));
      });

      return clone;
    }

    if (this.#isPlainObject(value)) {
      const clone = {};
      seen.set(value, clone);

      Object.keys(value)
        .sort((left, right) => left.localeCompare(right))
        .forEach((key) => {
          clone[key] = this.#clone(value[key], seen);
        });

      return clone;
    }

    return String(value);
  }

  static #deepFreeze(value, seen = new WeakSet()) {
    if (
      value === null ||
      value === undefined ||
      typeof value !== "object" ||
      seen.has(value)
    ) {
      return value;
    }

    seen.add(value);

    Reflect.ownKeys(value).forEach((key) => {
      this.#deepFreeze(value[key], seen);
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

    return prototype === Object.prototype || prototype === null;
  }
}