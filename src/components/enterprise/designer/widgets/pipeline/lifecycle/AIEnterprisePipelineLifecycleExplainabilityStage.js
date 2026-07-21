/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Explainability Stage
 *
 * Declarative Enterprise stage responsible for the deterministic assessment
 * of lifecycle explainability metadata, controls, evidence and attestations.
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
 * - audit-aware
 * - risk-aware
 * - security-aware
 * - privacy-aware
 * - ethics-aware
 * - explainability-aware
 *
 * This module does not:
 * - execute runtime explanations;
 * - start workflows;
 * - perform remediation;
 * - access external services;
 * - access the Enterprise Kernel;
 * - mutate the supplied input;
 * - import or invoke other pipeline domains.
 */

export class AIEnterprisePipelineLifecycleExplainabilityStage {
  static #STAGE_ID =
    "inteliora.enterprise.pipeline.lifecycle.explainability";

  static #STAGE_NAME =
    "AIEnterprisePipelineLifecycleExplainabilityStage";

  static #STAGE_VERSION = "1.0.0";

  static #DOMAIN = "lifecycle";

  static #CAPABILITY = "explainability";

  static #DEFAULT_CONFIGURATION = Object.freeze({
    enabled: true,
    strict: true,
    requireMetadata: true,
    requireAudience: true,
    requirePurpose: true,
    requireExplanationLevels: true,
    requireGlobalExplanation: true,
    requireLocalExplanation: true,
    requireRationale: true,
    requireMotivations: true,
    requireDecisionFactors: true,
    requireEvidence: true,
    requireContributions: true,
    requireAssumptions: true,
    requireLimitations: true,
    requireUncertainties: true,
    requireTraceability: true,
    requireProvenance: true,
    requireVersioning: true,
    requireCompleteness: true,
    requireAccuracy: true,
    requireFidelity: true,
    requireComprehensibility: true,
    requireAccessibility: true,
    requireAvailability: true,
    requireControls: true,
    requireAttestations: true,
    requireExceptionManagement: true,
    requireEscalation: true,
    requireContestability: true,
    requireValidity: true,
    requireRegistryAlignment: true,
    requireGovernanceAlignment: true,
    requireComplianceAlignment: true,
    requireAuditAlignment: true,
    requireRiskAlignment: true,
    requireSecurityAlignment: true,
    requirePrivacyAlignment: true,
    requireEthicsAlignment: true,
    requireExplainabilityAlignment: true,
  });

  static #CHECK_DEFINITIONS = Object.freeze([
    Object.freeze({
      id: "lifecycle.explainability.metadata",
      category: "metadata",
      path: "explainability.metadata",
      requirement: "requireMetadata",
      description:
        "Lifecycle explainability metadata must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.audience",
      category: "audience",
      path: "explainability.audience",
      requirement: "requireAudience",
      description:
        "The intended recipients of lifecycle explanations must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.purpose",
      category: "purpose",
      path: "explainability.purpose",
      requirement: "requirePurpose",
      description:
        "The purpose of lifecycle explanations must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.levels",
      category: "explanation-levels",
      path: "explainability.levels",
      requirement: "requireExplanationLevels",
      description:
        "The supported lifecycle explanation levels must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.global-explanation",
      category: "global-explanation",
      path: "explainability.global",
      requirement: "requireGlobalExplanation",
      description:
        "A declarative global explanation specification must be available.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.local-explanation",
      category: "local-explanation",
      path: "explainability.local",
      requirement: "requireLocalExplanation",
      description:
        "A declarative local explanation specification must be available.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.rationale",
      category: "rationale",
      path: "explainability.rationale",
      requirement: "requireRationale",
      description:
        "Lifecycle rationale metadata must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.motivations",
      category: "motivations",
      path: "explainability.motivations",
      requirement: "requireMotivations",
      description:
        "Lifecycle decision motivations must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.decision-factors",
      category: "decision-factors",
      path: "explainability.decisionFactors",
      requirement: "requireDecisionFactors",
      description:
        "Material lifecycle decision factors must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.evidence",
      category: "evidence",
      path: "explainability.evidence",
      requirement: "requireEvidence",
      description:
        "Evidence supporting lifecycle explanations must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.contributions",
      category: "contributions",
      path: "explainability.contributions",
      requirement: "requireContributions",
      description:
        "Contributions to lifecycle decisions must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.assumptions",
      category: "assumptions",
      path: "explainability.assumptions",
      requirement: "requireAssumptions",
      description:
        "Lifecycle explanation assumptions must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.limitations",
      category: "limitations",
      path: "explainability.limitations",
      requirement: "requireLimitations",
      description:
        "Lifecycle explanation limitations must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.uncertainties",
      category: "uncertainties",
      path: "explainability.uncertainties",
      requirement: "requireUncertainties",
      description:
        "Lifecycle explanation uncertainties must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.traceability",
      category: "traceability",
      path: "explainability.traceability",
      requirement: "requireTraceability",
      description:
        "Lifecycle explanations must be traceable to their declared sources.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.provenance",
      category: "provenance",
      path: "explainability.provenance",
      requirement: "requireProvenance",
      description:
        "Lifecycle explanation provenance must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.versioning",
      category: "versioning",
      path: "explainability.versioning",
      requirement: "requireVersioning",
      description:
        "Lifecycle explanation artifacts must declare version information.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.completeness",
      category: "quality",
      path: "explainability.quality.completeness",
      requirement: "requireCompleteness",
      description:
        "Lifecycle explanation completeness must be explicitly assessed.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.accuracy",
      category: "quality",
      path: "explainability.quality.accuracy",
      requirement: "requireAccuracy",
      description:
        "Lifecycle explanation accuracy must be explicitly assessed.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.fidelity",
      category: "quality",
      path: "explainability.quality.fidelity",
      requirement: "requireFidelity",
      description:
        "Lifecycle explanation fidelity must be explicitly assessed.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.comprehensibility",
      category: "usability",
      path: "explainability.usability.comprehensibility",
      requirement: "requireComprehensibility",
      description:
        "Lifecycle explanations must declare comprehensibility controls.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.accessibility",
      category: "usability",
      path: "explainability.usability.accessibility",
      requirement: "requireAccessibility",
      description:
        "Lifecycle explanations must declare accessibility controls.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.availability",
      category: "availability",
      path: "explainability.availability",
      requirement: "requireAvailability",
      description:
        "Lifecycle explanation availability must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.controls",
      category: "controls",
      path: "explainability.controls",
      requirement: "requireControls",
      description:
        "Lifecycle explainability controls must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.attestations",
      category: "attestations",
      path: "explainability.attestations",
      requirement: "requireAttestations",
      description:
        "Lifecycle explainability attestations must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.exceptions",
      category: "exceptions",
      path: "explainability.exceptions",
      requirement: "requireExceptionManagement",
      description:
        "Lifecycle explainability exceptions must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.escalation",
      category: "escalation",
      path: "explainability.escalation",
      requirement: "requireEscalation",
      description:
        "Lifecycle explainability escalation criteria must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.contestability",
      category: "contestability",
      path: "explainability.contestability",
      requirement: "requireContestability",
      description:
        "Lifecycle explanation contestability mechanisms must be declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.validity",
      category: "validity",
      path: "explainability.validity",
      requirement: "requireValidity",
      description:
        "Lifecycle explanation validity must be explicitly declared.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.registry",
      category: "alignment",
      path: "alignments.registry",
      requirement: "requireRegistryAlignment",
      description:
        "Lifecycle explainability must be aligned with the Registry baseline.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.governance",
      category: "alignment",
      path: "alignments.governance",
      requirement: "requireGovernanceAlignment",
      description:
        "Lifecycle explainability must be aligned with Governance requirements.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.compliance",
      category: "alignment",
      path: "alignments.compliance",
      requirement: "requireComplianceAlignment",
      description:
        "Lifecycle explainability must be aligned with Compliance requirements.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.audit",
      category: "alignment",
      path: "alignments.audit",
      requirement: "requireAuditAlignment",
      description:
        "Lifecycle explainability must be aligned with Audit requirements.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.risk",
      category: "alignment",
      path: "alignments.risk",
      requirement: "requireRiskAlignment",
      description:
        "Lifecycle explainability must be aligned with Risk requirements.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.security",
      category: "alignment",
      path: "alignments.security",
      requirement: "requireSecurityAlignment",
      description:
        "Lifecycle explainability must be aligned with Security requirements.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.privacy",
      category: "alignment",
      path: "alignments.privacy",
      requirement: "requirePrivacyAlignment",
      description:
        "Lifecycle explainability must be aligned with Privacy requirements.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.ethics",
      category: "alignment",
      path: "alignments.ethics",
      requirement: "requireEthicsAlignment",
      description:
        "Lifecycle explainability must be aligned with Ethics requirements.",
    }),
    Object.freeze({
      id: "lifecycle.explainability.alignment.explainability",
      category: "alignment",
      path: "alignments.explainability",
      requirement: "requireExplainabilityAlignment",
      description:
        "Lifecycle explainability must be aligned with the approved Explainability baseline.",
    }),
  ]);

  #configuration;

  constructor(configuration = {}) {
    this.#configuration = AIEnterprisePipelineLifecycleExplainabilityStage.#deepFreeze(
      AIEnterprisePipelineLifecycleExplainabilityStage.#mergeConfiguration(
        AIEnterprisePipelineLifecycleExplainabilityStage.#DEFAULT_CONFIGURATION,
        configuration
      )
    );

    Object.freeze(this);
  }

  getMetadata() {
    return AIEnterprisePipelineLifecycleExplainabilityStage.#deepFreeze({
      id: AIEnterprisePipelineLifecycleExplainabilityStage.#STAGE_ID,
      name: AIEnterprisePipelineLifecycleExplainabilityStage.#STAGE_NAME,
      version: AIEnterprisePipelineLifecycleExplainabilityStage.#STAGE_VERSION,
      domain: AIEnterprisePipelineLifecycleExplainabilityStage.#DOMAIN,
      capability: AIEnterprisePipelineLifecycleExplainabilityStage.#CAPABILITY,
      executionModel: "declarative-assessment",
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
      runtimeExplanation: false,
      workflowExecution: false,
      remediationExecution: false,
      kernelAccess: false,
      externalDomainAccess: false,
    });
  }

  getConfiguration() {
    return this.#configuration;
  }

  evaluate(input = {}) {
    const normalizedInput =
      AIEnterprisePipelineLifecycleExplainabilityStage.#normalizeInput(input);

    const checks =
      AIEnterprisePipelineLifecycleExplainabilityStage.#CHECK_DEFINITIONS.map(
        (definition) =>
          this.#evaluateCheck(definition, normalizedInput)
      );

    const requiredChecks = checks.filter((check) => check.required);
    const satisfiedChecks = requiredChecks.filter(
      (check) => check.status === "satisfied"
    );
    const unsatisfiedChecks = requiredChecks.filter(
      (check) => check.status === "unsatisfied"
    );
    const notRequiredChecks = checks.filter(
      (check) => check.status === "not-required"
    );

    const valid =
      this.#configuration.enabled &&
      unsatisfiedChecks.length === 0;

    const status = !this.#configuration.enabled
      ? "disabled"
      : valid
        ? "conformant"
        : "non-conformant";

    return AIEnterprisePipelineLifecycleExplainabilityStage.#deepFreeze({
      stage: this.getMetadata(),
      configuration: this.#configuration,
      evaluation: {
        type: "declarative",
        status,
        valid,
        enabled: this.#configuration.enabled,
        strict: this.#configuration.strict,
        summary: {
          totalChecks: checks.length,
          requiredChecks: requiredChecks.length,
          satisfiedChecks: satisfiedChecks.length,
          unsatisfiedChecks: unsatisfiedChecks.length,
          notRequiredChecks: notRequiredChecks.length,
        },
        checks,
        findings: unsatisfiedChecks.map((check) =>
          AIEnterprisePipelineLifecycleExplainabilityStage.#deepFreeze({
            id: check.id,
            category: check.category,
            path: check.path,
            severity: this.#configuration.strict ? "error" : "warning",
            code: "LIFECYCLE_EXPLAINABILITY_REQUIREMENT_UNSATISFIED",
            message: check.description,
          })
        ),
      },
      declarations: {
        workflowExecuted: false,
        remediationExecuted: false,
        runtimeExplanationGenerated: false,
        inputMutated: false,
        kernelAccessed: false,
        externalDomainAccessed: false,
      },
    });
  }

  #evaluateCheck(definition, normalizedInput) {
    const required =
      this.#configuration[definition.requirement] === true;

    if (!required) {
      return AIEnterprisePipelineLifecycleExplainabilityStage.#deepFreeze({
        id: definition.id,
        category: definition.category,
        path: definition.path,
        requirement: definition.requirement,
        description: definition.description,
        required: false,
        declared: false,
        status: "not-required",
      });
    }

    const value =
      AIEnterprisePipelineLifecycleExplainabilityStage.#getPathValue(
        normalizedInput,
        definition.path
      );

    const declared =
      AIEnterprisePipelineLifecycleExplainabilityStage.#isDeclared(value);

    return AIEnterprisePipelineLifecycleExplainabilityStage.#deepFreeze({
      id: definition.id,
      category: definition.category,
      path: definition.path,
      requirement: definition.requirement,
      description: definition.description,
      required: true,
      declared,
      status: declared ? "satisfied" : "unsatisfied",
    });
  }

  static #normalizeInput(input) {
    if (!this.#isPlainObject(input)) {
      return Object.freeze({});
    }

    return this.#deepFreeze(this.#cloneValue(input));
  }

  static #mergeConfiguration(defaultConfiguration, configuration) {
    if (!this.#isPlainObject(configuration)) {
      return this.#cloneValue(defaultConfiguration);
    }

    const mergedConfiguration = {};

    for (const key of Object.keys(defaultConfiguration).sort()) {
      const defaultValue = defaultConfiguration[key];
      const suppliedValue = configuration[key];

      mergedConfiguration[key] =
        typeof suppliedValue === "boolean"
          ? suppliedValue
          : defaultValue;
    }

    return mergedConfiguration;
  }

  static #getPathValue(source, path) {
    if (!this.#isPlainObject(source) || typeof path !== "string") {
      return undefined;
    }

    return path.split(".").reduce((currentValue, segment) => {
      if (
        currentValue === null ||
        typeof currentValue !== "object" ||
        !Object.prototype.hasOwnProperty.call(currentValue, segment)
      ) {
        return undefined;
      }

      return currentValue[segment];
    }, source);
  }

  static #isDeclared(value) {
    if (value === undefined || value === null) {
      return false;
    }

    if (typeof value === "string") {
      return value.trim().length > 0;
    }

    if (typeof value === "boolean") {
      return value;
    }

    if (typeof value === "number") {
      return Number.isFinite(value);
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (this.#isPlainObject(value)) {
      if (
        Object.prototype.hasOwnProperty.call(value, "valid") &&
        value.valid === false
      ) {
        return false;
      }

      if (
        Object.prototype.hasOwnProperty.call(value, "enabled") &&
        value.enabled === false
      ) {
        return false;
      }

      if (
        Object.prototype.hasOwnProperty.call(value, "declared") &&
        value.declared === false
      ) {
        return false;
      }

      if (
        Object.prototype.hasOwnProperty.call(value, "status") &&
        typeof value.status === "string"
      ) {
        const normalizedStatus = value.status.trim().toLowerCase();

        if (
          [
            "absent",
            "disabled",
            "invalid",
            "missing",
            "non-compliant",
            "non-conformant",
            "not-declared",
            "rejected",
            "unsatisfied",
          ].includes(normalizedStatus)
        ) {
          return false;
        }
      }

      return Object.keys(value).length > 0;
    }

    return false;
  }

  static #cloneValue(value) {
    if (Array.isArray(value)) {
      return value.map((item) => this.#cloneValue(item));
    }

    if (this.#isPlainObject(value)) {
      const clone = {};

      for (const key of Object.keys(value).sort()) {
        clone[key] = this.#cloneValue(value[key]);
      }

      return clone;
    }

    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "boolean"
    ) {
      return value;
    }

    if (typeof value === "number") {
      return Number.isFinite(value) ? value : null;
    }

    return undefined;
  }

  static #deepFreeze(value) {
    if (
      value === null ||
      (typeof value !== "object" && typeof value !== "function") ||
      Object.isFrozen(value)
    ) {
      return value;
    }

    for (const key of Reflect.ownKeys(value)) {
      const nestedValue = value[key];

      if (
        nestedValue !== null &&
        (typeof nestedValue === "object" ||
          typeof nestedValue === "function")
      ) {
        this.#deepFreeze(nestedValue);
      }
    }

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