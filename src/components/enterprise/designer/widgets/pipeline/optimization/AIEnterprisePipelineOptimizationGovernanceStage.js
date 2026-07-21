/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline Optimization Governance Stage
 *
 * This module defines the governance stage for the Enterprise Optimization
 * pipeline domain.
 *
 * Architectural properties:
 * - autonomous;
 * - immutable-first;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven;
 * - registry-aware;
 * - governance-aware;
 * - compliance-aware;
 * - audit-aware;
 * - risk-aware;
 * - security-aware;
 * - privacy-aware;
 * - dependency-free;
 * - kernel-independent.
 */

const OPTIMIZATION_GOVERNANCE_STAGE_ID =
  "inteliora.enterprise.pipeline.optimization.governance";

const OPTIMIZATION_GOVERNANCE_STAGE_NAME =
  "AIEnterprisePipelineOptimizationGovernanceStage";

const OPTIMIZATION_GOVERNANCE_STAGE_VERSION = "2.0.0";

const OPTIMIZATION_GOVERNANCE_DOMAIN = "optimization";

const OPTIMIZATION_GOVERNANCE_CAPABILITY = "governance";

const OPTIMIZATION_GOVERNANCE_STATUS = Object.freeze({
  APPROVED: "approved",
  CONDITIONALLY_APPROVED: "conditionally-approved",
  REJECTED: "rejected",
  NOT_EVALUATED: "not-evaluated",
});

const OPTIMIZATION_GOVERNANCE_SEVERITY = Object.freeze({
  INFO: "info",
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
});

const OPTIMIZATION_GOVERNANCE_ENFORCEMENT = Object.freeze({
  ADVISORY: "advisory",
  REQUIRED: "required",
  BLOCKING: "blocking",
});

const OPTIMIZATION_GOVERNANCE_DECISION = Object.freeze({
  ALLOW: "allow",
  ALLOW_WITH_CONDITIONS: "allow-with-conditions",
  DENY: "deny",
  NOT_APPLICABLE: "not-applicable",
});

const DEFAULT_CONFIGURATION = deepFreeze({
  enabled: true,
  strictMode: true,
  failClosed: true,
  requireRegistryContext: true,
  requireGovernanceContext: true,
  requireOwner: true,
  requirePurpose: true,
  requireScope: true,
  requirePolicyReferences: true,
  requireDecisionAuthority: true,
  requireRiskClassification: true,
  requireAuditability: true,
  requireSecurityClassification: true,
  requirePrivacyClassification: true,
  requireHumanOversightForHighImpact: true,
  allowUnregisteredOptimization: false,
  allowUnownedOptimization: false,
  allowPolicyExceptions: false,
  maximumPolicyExceptions: 0,
  acceptedRiskClassifications: Object.freeze([
    "low",
    "medium",
    "high",
    "critical",
  ]),
  acceptedSecurityClassifications: Object.freeze([
    "public",
    "internal",
    "confidential",
    "restricted",
  ]),
  acceptedPrivacyClassifications: Object.freeze([
    "none",
    "non-personal",
    "personal",
    "sensitive",
    "restricted",
  ]),
  highImpactLevels: Object.freeze(["high", "critical"]),
  blockingSeverities: Object.freeze(["critical"]),
  conditionalSeverities: Object.freeze(["medium", "high"]),
});

const DEFAULT_METADATA = deepFreeze({
  id: OPTIMIZATION_GOVERNANCE_STAGE_ID,
  name: OPTIMIZATION_GOVERNANCE_STAGE_NAME,
  version: OPTIMIZATION_GOVERNANCE_STAGE_VERSION,
  domain: OPTIMIZATION_GOVERNANCE_DOMAIN,
  capability: OPTIMIZATION_GOVERNANCE_CAPABILITY,
  category: "enterprise-pipeline-stage",
  executionModel: "explicit",
  deterministic: true,
  immutable: true,
  sideEffectFree: true,
  kernelIndependent: true,
  externalDependencies: false,
  registryAware: true,
  governanceAware: true,
  complianceAware: true,
  auditAware: true,
  riskAware: true,
  securityAware: true,
  privacyAware: true,
});

const DEFAULT_POLICIES = deepFreeze([
  {
    id: "optimization-governance-registration",
    name: "Optimization registration",
    description:
      "Optimization initiatives must be represented by a valid registry reference.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.BLOCKING,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.CRITICAL,
    enabled: true,
    evaluator: "registry-reference",
  },
  {
    id: "optimization-governance-ownership",
    name: "Optimization ownership",
    description:
      "Optimization initiatives must identify an accountable business or technical owner.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.REQUIRED,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.HIGH,
    enabled: true,
    evaluator: "owner",
  },
  {
    id: "optimization-governance-purpose",
    name: "Optimization purpose",
    description:
      "Optimization initiatives must declare a clear and bounded purpose.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.REQUIRED,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.HIGH,
    enabled: true,
    evaluator: "purpose",
  },
  {
    id: "optimization-governance-scope",
    name: "Optimization scope",
    description:
      "Optimization initiatives must declare the assets, processes or decisions affected.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.REQUIRED,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.HIGH,
    enabled: true,
    evaluator: "scope",
  },
  {
    id: "optimization-governance-policy-alignment",
    name: "Policy alignment",
    description:
      "Optimization initiatives must reference the applicable Enterprise policies.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.REQUIRED,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.HIGH,
    enabled: true,
    evaluator: "policy-references",
  },
  {
    id: "optimization-governance-decision-authority",
    name: "Decision authority",
    description:
      "Optimization initiatives must identify the authority responsible for governance approval.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.REQUIRED,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.HIGH,
    enabled: true,
    evaluator: "decision-authority",
  },
  {
    id: "optimization-governance-risk-classification",
    name: "Risk classification",
    description:
      "Optimization initiatives must provide an accepted Enterprise risk classification.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.BLOCKING,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.CRITICAL,
    enabled: true,
    evaluator: "risk-classification",
  },
  {
    id: "optimization-governance-auditability",
    name: "Auditability",
    description:
      "Optimization decisions must remain traceable and reproducible.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.REQUIRED,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.HIGH,
    enabled: true,
    evaluator: "auditability",
  },
  {
    id: "optimization-governance-security-classification",
    name: "Security classification",
    description:
      "Optimization initiatives must declare the security classification of affected information and assets.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.BLOCKING,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.CRITICAL,
    enabled: true,
    evaluator: "security-classification",
  },
  {
    id: "optimization-governance-privacy-classification",
    name: "Privacy classification",
    description:
      "Optimization initiatives must declare the privacy classification of affected information.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.BLOCKING,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.CRITICAL,
    enabled: true,
    evaluator: "privacy-classification",
  },
  {
    id: "optimization-governance-human-oversight",
    name: "Human oversight",
    description:
      "High-impact optimization initiatives must define effective human oversight.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.BLOCKING,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.CRITICAL,
    enabled: true,
    evaluator: "human-oversight",
  },
  {
    id: "optimization-governance-policy-exceptions",
    name: "Policy exceptions",
    description:
      "Policy exceptions must remain within the explicitly configured Enterprise tolerance.",
    enforcement: OPTIMIZATION_GOVERNANCE_ENFORCEMENT.BLOCKING,
    severity: OPTIMIZATION_GOVERNANCE_SEVERITY.CRITICAL,
    enabled: true,
    evaluator: "policy-exceptions",
  },
]);

/**
 * Enterprise Optimization Governance Stage.
 *
 * The stage evaluates the governance posture of an optimization initiative
 * without mutating the supplied input or producing external side effects.
 */
export class AIEnterprisePipelineOptimizationGovernanceStage {
  /**
   * @param {Object} [options]
   * @param {Object} [options.configuration]
   * @param {Object} [options.metadata]
   * @param {Array<Object>} [options.policies]
   */
  constructor(options = {}) {
    const normalizedOptions = normalizeObject(options);

    this._configuration = deepFreeze(
      mergeConfiguration(
        DEFAULT_CONFIGURATION,
        normalizedOptions.configuration,
      ),
    );

    this._metadata = deepFreeze(
      mergeMetadata(DEFAULT_METADATA, normalizedOptions.metadata),
    );

    this._policies = deepFreeze(
      normalizePolicies(
        normalizedOptions.policies === undefined
          ? DEFAULT_POLICIES
          : normalizedOptions.policies,
      ),
    );

    Object.freeze(this);
  }

  /**
   * Returns immutable stage metadata.
   *
   * @returns {Object}
   */
  getMetadata() {
    return this._metadata;
  }

  /**
   * Returns immutable stage configuration.
   *
   * @returns {Object}
   */
  getConfiguration() {
    return this._configuration;
  }

  /**
   * Returns immutable governance policies.
   *
   * @returns {Array<Object>}
   */
  getPolicies() {
    return this._policies;
  }

  /**
   * Returns the stable stage identifier.
   *
   * @returns {string}
   */
  getId() {
    return this._metadata.id;
  }

  /**
   * Returns the stable stage name.
   *
   * @returns {string}
   */
  getName() {
    return this._metadata.name;
  }

  /**
   * Returns whether the stage is enabled.
   *
   * @returns {boolean}
   */
  isEnabled() {
    return this._configuration.enabled === true;
  }

  /**
   * Evaluates the governance posture of an optimization initiative.
   *
   * Input evaluation is explicit. Constructing the stage does not trigger
   * execution.
   *
   * @param {Object} input
   * @returns {Object}
   */
  execute(input = {}) {
    const normalizedInput = normalizeGovernanceInput(input);

    if (!this.isEnabled()) {
      return createDisabledResult({
        metadata: this._metadata,
        configuration: this._configuration,
        input: normalizedInput,
      });
    }

    const evaluations = this._policies
      .filter((policy) => policy.enabled)
      .map((policy) =>
        evaluatePolicy(policy, normalizedInput, this._configuration),
      );

    const summary = summarizeEvaluations(evaluations);

    const decision = resolveGovernanceDecision(
      summary,
      this._configuration,
    );

    const status = resolveGovernanceStatus(decision);

    const conditions = buildConditions(evaluations);

    const evidence = buildEvidence(normalizedInput);

    return deepFreeze({
      stage: this._metadata,
      domain: OPTIMIZATION_GOVERNANCE_DOMAIN,
      capability: OPTIMIZATION_GOVERNANCE_CAPABILITY,
      status,
      decision,
      approved:
        decision === OPTIMIZATION_GOVERNANCE_DECISION.ALLOW ||
        decision ===
          OPTIMIZATION_GOVERNANCE_DECISION.ALLOW_WITH_CONDITIONS,
      blocked: decision === OPTIMIZATION_GOVERNANCE_DECISION.DENY,
      input: normalizedInput,
      evaluations,
      summary,
      conditions,
      evidence,
      governance: {
        owner: normalizedInput.owner,
        purpose: normalizedInput.purpose,
        scope: normalizedInput.scope,
        decisionAuthority: normalizedInput.decisionAuthority,
        policyReferences: normalizedInput.policyReferences,
        policyExceptions: normalizedInput.policyExceptions,
        humanOversight: normalizedInput.humanOversight,
      },
      classifications: {
        impact: normalizedInput.impactClassification,
        risk: normalizedInput.riskClassification,
        security: normalizedInput.securityClassification,
        privacy: normalizedInput.privacyClassification,
      },
      controls: {
        strictMode: this._configuration.strictMode,
        failClosed: this._configuration.failClosed,
        registryRequired:
          this._configuration.requireRegistryContext,
        auditabilityRequired:
          this._configuration.requireAuditability,
        highImpactHumanOversightRequired:
          this._configuration.requireHumanOversightForHighImpact,
      },
    });
  }

  /**
   * Alias for explicit stage evaluation.
   *
   * @param {Object} input
   * @returns {Object}
   */
  evaluate(input = {}) {
    return this.execute(input);
  }

  /**
   * Returns a deterministic stage descriptor suitable for registries,
   * designers and pipeline orchestration metadata.
   *
   * @returns {Object}
   */
  describe() {
    return deepFreeze({
      metadata: this._metadata,
      configuration: this._configuration,
      policies: this._policies,
      contract: {
        input: "optimization-governance-context",
        output: "optimization-governance-decision",
        execution: "explicit",
        mutatesInput: false,
        producesSideEffects: false,
      },
    });
  }
}

/**
 * Evaluates a single governance policy.
 *
 * @param {Object} policy
 * @param {Object} input
 * @param {Object} configuration
 * @returns {Object}
 */
function evaluatePolicy(policy, input, configuration) {
  let result;

  switch (policy.evaluator) {
    case "registry-reference":
      result = evaluateRegistryReference(input, configuration);
      break;

    case "owner":
      result = evaluateRequiredText(
        input.owner,
        configuration.requireOwner,
        configuration.allowUnownedOptimization,
        "An accountable optimization owner is required.",
      );
      break;

    case "purpose":
      result = evaluateRequiredText(
        input.purpose,
        configuration.requirePurpose,
        false,
        "A clear optimization purpose is required.",
      );
      break;

    case "scope":
      result = evaluateScope(input.scope, configuration);
      break;

    case "policy-references":
      result = evaluatePolicyReferences(input, configuration);
      break;

    case "decision-authority":
      result = evaluateRequiredText(
        input.decisionAuthority,
        configuration.requireDecisionAuthority,
        false,
        "A governance decision authority is required.",
      );
      break;

    case "risk-classification":
      result = evaluateClassification(
        input.riskClassification,
        configuration.requireRiskClassification,
        configuration.acceptedRiskClassifications,
        "risk",
      );
      break;

    case "auditability":
      result = evaluateAuditability(input, configuration);
      break;

    case "security-classification":
      result = evaluateClassification(
        input.securityClassification,
        configuration.requireSecurityClassification,
        configuration.acceptedSecurityClassifications,
        "security",
      );
      break;

    case "privacy-classification":
      result = evaluateClassification(
        input.privacyClassification,
        configuration.requirePrivacyClassification,
        configuration.acceptedPrivacyClassifications,
        "privacy",
      );
      break;

    case "human-oversight":
      result = evaluateHumanOversight(input, configuration);
      break;

    case "policy-exceptions":
      result = evaluatePolicyExceptions(input, configuration);
      break;

    default:
      result = {
        passed: true,
        applicable: false,
        message: "No governance evaluator is required for this policy.",
        evidence: null,
      };
  }

  return deepFreeze({
    policy: {
      id: policy.id,
      name: policy.name,
      description: policy.description,
      enforcement: policy.enforcement,
      severity: policy.severity,
    },
    applicable: result.applicable,
    passed: result.passed,
    outcome: resolvePolicyOutcome(result),
    message: result.message,
    evidence: result.evidence,
  });
}

/**
 * @param {Object} input
 * @param {Object} configuration
 * @returns {Object}
 */
function evaluateRegistryReference(input, configuration) {
  if (!configuration.requireRegistryContext) {
    return {
      passed: true,
      applicable: false,
      message: "Registry context is not required by configuration.",
      evidence: null,
    };
  }

  const passed =
    isNonEmptyString(input.registryReference) ||
    configuration.allowUnregisteredOptimization;

  return {
    passed,
    applicable: true,
    message: passed
      ? "Optimization registry context is available."
      : "A valid optimization registry reference is required.",
    evidence: input.registryReference || null,
  };
}

/**
 * @param {*} value
 * @param {boolean} required
 * @param {boolean} bypass
 * @param {string} failureMessage
 * @returns {Object}
 */
function evaluateRequiredText(
  value,
  required,
  bypass,
  failureMessage,
) {
  if (!required) {
    return {
      passed: true,
      applicable: false,
      message: "The governance attribute is not required by configuration.",
      evidence: null,
    };
  }

  const passed = isNonEmptyString(value) || bypass;

  return {
    passed,
    applicable: true,
    message: passed
      ? "The required governance attribute is available."
      : failureMessage,
    evidence: isNonEmptyString(value) ? value : null,
  };
}

/**
 * @param {Array<string>} scope
 * @param {Object} configuration
 * @returns {Object}
 */
function evaluateScope(scope, configuration) {
  if (!configuration.requireScope) {
    return {
      passed: true,
      applicable: false,
      message: "Optimization scope is not required by configuration.",
      evidence: null,
    };
  }

  const passed = Array.isArray(scope) && scope.length > 0;

  return {
    passed,
    applicable: true,
    message: passed
      ? "Optimization scope is explicitly defined."
      : "At least one governed optimization scope element is required.",
    evidence: scope,
  };
}

/**
 * @param {Object} input
 * @param {Object} configuration
 * @returns {Object}
 */
function evaluatePolicyReferences(input, configuration) {
  if (!configuration.requirePolicyReferences) {
    return {
      passed: true,
      applicable: false,
      message: "Policy references are not required by configuration.",
      evidence: null,
    };
  }

  const passed =
    Array.isArray(input.policyReferences) &&
    input.policyReferences.length > 0;

  return {
    passed,
    applicable: true,
    message: passed
      ? "Applicable Enterprise policies are referenced."
      : "At least one applicable Enterprise policy reference is required.",
    evidence: input.policyReferences,
  };
}

/**
 * @param {Object} input
 * @param {Object} configuration
 * @returns {Object}
 */
function evaluateAuditability(input, configuration) {
  if (!configuration.requireAuditability) {
    return {
      passed: true,
      applicable: false,
      message: "Auditability is not required by configuration.",
      evidence: null,
    };
  }

  const auditContext = input.auditContext;

  const passed =
    isPlainObject(auditContext) &&
    isNonEmptyString(auditContext.correlationId) &&
    isNonEmptyString(auditContext.decisionId) &&
    Array.isArray(auditContext.evidenceReferences) &&
    auditContext.evidenceReferences.length > 0;

  return {
    passed,
    applicable: true,
    message: passed
      ? "Optimization governance is traceable and auditable."
      : "Audit context must include correlationId, decisionId and evidence references.",
    evidence: auditContext,
  };
}

/**
 * @param {string} value
 * @param {boolean} required
 * @param {Array<string>} acceptedValues
 * @param {string} classificationName
 * @returns {Object}
 */
function evaluateClassification(
  value,
  required,
  acceptedValues,
  classificationName,
) {
  if (!required) {
    return {
      passed: true,
      applicable: false,
      message: `${classificationName} classification is not required by configuration.`,
      evidence: null,
    };
  }

  const passed =
    isNonEmptyString(value) && acceptedValues.includes(value);

  return {
    passed,
    applicable: true,
    message: passed
      ? `The ${classificationName} classification is accepted.`
      : `A valid ${classificationName} classification is required.`,
    evidence: value || null,
  };
}

/**
 * @param {Object} input
 * @param {Object} configuration
 * @returns {Object}
 */
function evaluateHumanOversight(input, configuration) {
  const highImpact = configuration.highImpactLevels.includes(
    input.impactClassification,
  );

  if (
    !configuration.requireHumanOversightForHighImpact ||
    !highImpact
  ) {
    return {
      passed: true,
      applicable: false,
      message:
        "Mandatory human oversight is not applicable to the declared impact classification.",
      evidence: input.humanOversight,
    };
  }

  const oversight = input.humanOversight;

  const passed =
    isPlainObject(oversight) &&
    oversight.enabled === true &&
    isNonEmptyString(oversight.authority) &&
    Array.isArray(oversight.interventionPoints) &&
    oversight.interventionPoints.length > 0 &&
    oversight.overrideAvailable === true;

  return {
    passed,
    applicable: true,
    message: passed
      ? "Effective human oversight is defined for the high-impact optimization."
      : "High-impact optimization requires an enabled oversight authority, intervention points and an override mechanism.",
    evidence: oversight,
  };
}

/**
 * @param {Object} input
 * @param {Object} configuration
 * @returns {Object}
 */
function evaluatePolicyExceptions(input, configuration) {
  const exceptionCount = input.policyExceptions.length;

  if (exceptionCount === 0) {
    return {
      passed: true,
      applicable: true,
      message: "No policy exceptions are declared.",
      evidence: input.policyExceptions,
    };
  }

  const passed =
    configuration.allowPolicyExceptions &&
    exceptionCount <= configuration.maximumPolicyExceptions &&
    input.policyExceptions.every(isValidPolicyException);

  return {
    passed,
    applicable: true,
    message: passed
      ? "Declared policy exceptions are within the configured governance tolerance."
      : "Declared policy exceptions are not permitted or exceed the configured governance tolerance.",
    evidence: input.policyExceptions,
  };
}

/**
 * @param {Object} exception
 * @returns {boolean}
 */
function isValidPolicyException(exception) {
  return (
    isPlainObject(exception) &&
    isNonEmptyString(exception.id) &&
    isNonEmptyString(exception.policyReference) &&
    isNonEmptyString(exception.justification) &&
    isNonEmptyString(exception.approver)
  );
}

/**
 * @param {Object} result
 * @returns {string}
 */
function resolvePolicyOutcome(result) {
  if (!result.applicable) {
    return OPTIMIZATION_GOVERNANCE_DECISION.NOT_APPLICABLE;
  }

  return result.passed
    ? OPTIMIZATION_GOVERNANCE_DECISION.ALLOW
    : OPTIMIZATION_GOVERNANCE_DECISION.DENY;
}

/**
 * @param {Array<Object>} evaluations
 * @returns {Object}
 */
function summarizeEvaluations(evaluations) {
  const applicable = evaluations.filter(
    (evaluation) => evaluation.applicable,
  );

  const passed = applicable.filter(
    (evaluation) => evaluation.passed,
  );

  const failed = applicable.filter(
    (evaluation) => !evaluation.passed,
  );

  const blockingFailures = failed.filter(
    (evaluation) =>
      evaluation.policy.enforcement ===
        OPTIMIZATION_GOVERNANCE_ENFORCEMENT.BLOCKING ||
      evaluation.policy.severity ===
        OPTIMIZATION_GOVERNANCE_SEVERITY.CRITICAL,
  );

  const conditionalFailures = failed.filter(
    (evaluation) => !blockingFailures.includes(evaluation),
  );

  return deepFreeze({
    totalPolicies: evaluations.length,
    applicablePolicies: applicable.length,
    passedPolicies: passed.length,
    failedPolicies: failed.length,
    blockingFailures: blockingFailures.length,
    conditionalFailures: conditionalFailures.length,
    fullyCompliant: failed.length === 0,
  });
}

/**
 * @param {Object} summary
 * @param {Object} configuration
 * @returns {string}
 */
function resolveGovernanceDecision(summary, configuration) {
  if (summary.blockingFailures > 0) {
    return OPTIMIZATION_GOVERNANCE_DECISION.DENY;
  }

  if (summary.conditionalFailures > 0) {
    return configuration.strictMode
      ? OPTIMIZATION_GOVERNANCE_DECISION.DENY
      : OPTIMIZATION_GOVERNANCE_DECISION.ALLOW_WITH_CONDITIONS;
  }

  if (
    summary.applicablePolicies === 0 &&
    configuration.failClosed
  ) {
    return OPTIMIZATION_GOVERNANCE_DECISION.DENY;
  }

  return OPTIMIZATION_GOVERNANCE_DECISION.ALLOW;
}

/**
 * @param {string} decision
 * @returns {string}
 */
function resolveGovernanceStatus(decision) {
  switch (decision) {
    case OPTIMIZATION_GOVERNANCE_DECISION.ALLOW:
      return OPTIMIZATION_GOVERNANCE_STATUS.APPROVED;

    case OPTIMIZATION_GOVERNANCE_DECISION.ALLOW_WITH_CONDITIONS:
      return OPTIMIZATION_GOVERNANCE_STATUS.CONDITIONALLY_APPROVED;

    case OPTIMIZATION_GOVERNANCE_DECISION.DENY:
      return OPTIMIZATION_GOVERNANCE_STATUS.REJECTED;

    default:
      return OPTIMIZATION_GOVERNANCE_STATUS.NOT_EVALUATED;
  }
}

/**
 * @param {Array<Object>} evaluations
 * @returns {Array<Object>}
 */
function buildConditions(evaluations) {
  return deepFreeze(
    evaluations
      .filter(
        (evaluation) =>
          evaluation.applicable && !evaluation.passed,
      )
      .map((evaluation) => ({
        policyId: evaluation.policy.id,
        severity: evaluation.policy.severity,
        enforcement: evaluation.policy.enforcement,
        requirement: evaluation.message,
      })),
  );
}

/**
 * @param {Object} input
 * @returns {Object}
 */
function buildEvidence(input) {
  return deepFreeze({
    registryReference: input.registryReference || null,
    policyReferences: input.policyReferences,
    auditEvidenceReferences:
      input.auditContext.evidenceReferences,
    policyExceptionReferences: input.policyExceptions.map(
      (exception) => exception.id,
    ),
  });
}

/**
 * @param {Object} context
 * @returns {Object}
 */
function createDisabledResult(context) {
  return deepFreeze({
    stage: context.metadata,
    domain: OPTIMIZATION_GOVERNANCE_DOMAIN,
    capability: OPTIMIZATION_GOVERNANCE_CAPABILITY,
    status: OPTIMIZATION_GOVERNANCE_STATUS.NOT_EVALUATED,
    decision: OPTIMIZATION_GOVERNANCE_DECISION.NOT_APPLICABLE,
    approved: false,
    blocked: false,
    input: context.input,
    evaluations: [],
    summary: {
      totalPolicies: 0,
      applicablePolicies: 0,
      passedPolicies: 0,
      failedPolicies: 0,
      blockingFailures: 0,
      conditionalFailures: 0,
      fullyCompliant: false,
    },
    conditions: [],
    evidence: {},
    governance: {},
    classifications: {},
    controls: {
      strictMode: context.configuration.strictMode,
      failClosed: context.configuration.failClosed,
      registryRequired:
        context.configuration.requireRegistryContext,
      auditabilityRequired:
        context.configuration.requireAuditability,
      highImpactHumanOversightRequired:
        context.configuration.requireHumanOversightForHighImpact,
    },
  });
}

/**
 * @param {*} input
 * @returns {Object}
 */
function normalizeGovernanceInput(input) {
  const source = normalizeObject(input);

  return deepFreeze({
    registryReference: normalizeString(source.registryReference),
    optimizationId: normalizeString(source.optimizationId),
    owner: normalizeString(source.owner),
    purpose: normalizeString(source.purpose),
    scope: normalizeStringArray(source.scope),
    decisionAuthority: normalizeString(source.decisionAuthority),
    policyReferences: normalizeStringArray(
      source.policyReferences,
    ),
    policyExceptions: normalizePolicyExceptions(
      source.policyExceptions,
    ),
    impactClassification: normalizeLowercaseString(
      source.impactClassification,
    ),
    riskClassification: normalizeLowercaseString(
      source.riskClassification,
    ),
    securityClassification: normalizeLowercaseString(
      source.securityClassification,
    ),
    privacyClassification: normalizeLowercaseString(
      source.privacyClassification,
    ),
    auditContext: normalizeAuditContext(source.auditContext),
    humanOversight: normalizeHumanOversight(
      source.humanOversight,
    ),
    metadata: normalizeMetadataRecord(source.metadata),
    configuration: normalizeMetadataRecord(
      source.configuration,
    ),
    policyContext: normalizeMetadataRecord(
      source.policyContext,
    ),
    registryContext: normalizeMetadataRecord(
      source.registryContext,
    ),
    governanceContext: normalizeMetadataRecord(
      source.governanceContext,
    ),
    complianceContext: normalizeMetadataRecord(
      source.complianceContext,
    ),
    riskContext: normalizeMetadataRecord(source.riskContext),
    securityContext: normalizeMetadataRecord(
      source.securityContext,
    ),
    privacyContext: normalizeMetadataRecord(
      source.privacyContext,
    ),
  });
}

/**
 * @param {*} value
 * @returns {Object}
 */
function normalizeAuditContext(value) {
  const source = normalizeObject(value);

  return deepFreeze({
    correlationId: normalizeString(source.correlationId),
    decisionId: normalizeString(source.decisionId),
    evidenceReferences: normalizeStringArray(
      source.evidenceReferences,
    ),
  });
}

/**
 * @param {*} value
 * @returns {Object}
 */
function normalizeHumanOversight(value) {
  const source = normalizeObject(value);

  return deepFreeze({
    enabled: source.enabled === true,
    authority: normalizeString(source.authority),
    interventionPoints: normalizeStringArray(
      source.interventionPoints,
    ),
    overrideAvailable: source.overrideAvailable === true,
  });
}

/**
 * @param {*} value
 * @returns {Array<Object>}
 */
function normalizePolicyExceptions(value) {
  if (!Array.isArray(value)) {
    return deepFreeze([]);
  }

  return deepFreeze(
    value
      .filter(isPlainObject)
      .map((exception) => ({
        id: normalizeString(exception.id),
        policyReference: normalizeString(
          exception.policyReference,
        ),
        justification: normalizeString(
          exception.justification,
        ),
        approver: normalizeString(exception.approver),
      }))
      .sort(compareById),
  );
}

/**
 * @param {*} value
 * @returns {Object}
 */
function normalizeMetadataRecord(value) {
  if (!isPlainObject(value)) {
    return deepFreeze({});
  }

  return deepFreeze(sortObjectRecursively(value));
}

/**
 * @param {Array<Object>} policies
 * @returns {Array<Object>}
 */
function normalizePolicies(policies) {
  if (!Array.isArray(policies)) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: policies must be an array.`,
    );
  }

  const normalized = policies.map(normalizePolicy);

  const identifiers = new Set();

  normalized.forEach((policy) => {
    if (identifiers.has(policy.id)) {
      throw new TypeError(
        `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: duplicate policy identifier "${policy.id}".`,
      );
    }

    identifiers.add(policy.id);
  });

  return normalized.sort(compareById);
}

/**
 * @param {*} policy
 * @returns {Object}
 */
function normalizePolicy(policy) {
  if (!isPlainObject(policy)) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: every policy must be an object.`,
    );
  }

  const id = normalizeString(policy.id);
  const name = normalizeString(policy.name);
  const evaluator = normalizeString(policy.evaluator);
  const enforcement = normalizeLowercaseString(
    policy.enforcement,
  );
  const severity = normalizeLowercaseString(policy.severity);

  if (!id) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: policy id is required.`,
    );
  }

  if (!name) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: policy name is required.`,
    );
  }

  if (!evaluator) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: policy evaluator is required.`,
    );
  }

  if (
    !Object.values(
      OPTIMIZATION_GOVERNANCE_ENFORCEMENT,
    ).includes(enforcement)
  ) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: invalid policy enforcement "${enforcement}".`,
    );
  }

  if (
    !Object.values(OPTIMIZATION_GOVERNANCE_SEVERITY).includes(
      severity,
    )
  ) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: invalid policy severity "${severity}".`,
    );
  }

  return deepFreeze({
    id,
    name,
    description: normalizeString(policy.description),
    enforcement,
    severity,
    enabled: policy.enabled !== false,
    evaluator,
  });
}

/**
 * @param {Object} defaults
 * @param {*} overrides
 * @returns {Object}
 */
function mergeConfiguration(defaults, overrides) {
  if (overrides === undefined) {
    return defaults;
  }

  if (!isPlainObject(overrides)) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: configuration must be an object.`,
    );
  }

  const merged = {
    ...defaults,
    ...overrides,
  };

  validateConfiguration(merged);

  return {
    ...merged,
    acceptedRiskClassifications: normalizeStringArray(
      merged.acceptedRiskClassifications,
      true,
    ),
    acceptedSecurityClassifications: normalizeStringArray(
      merged.acceptedSecurityClassifications,
      true,
    ),
    acceptedPrivacyClassifications: normalizeStringArray(
      merged.acceptedPrivacyClassifications,
      true,
    ),
    highImpactLevels: normalizeStringArray(
      merged.highImpactLevels,
      true,
    ),
    blockingSeverities: normalizeStringArray(
      merged.blockingSeverities,
      true,
    ),
    conditionalSeverities: normalizeStringArray(
      merged.conditionalSeverities,
      true,
    ),
  };
}

/**
 * @param {Object} configuration
 * @returns {void}
 */
function validateConfiguration(configuration) {
  const booleanProperties = [
    "enabled",
    "strictMode",
    "failClosed",
    "requireRegistryContext",
    "requireGovernanceContext",
    "requireOwner",
    "requirePurpose",
    "requireScope",
    "requirePolicyReferences",
    "requireDecisionAuthority",
    "requireRiskClassification",
    "requireAuditability",
    "requireSecurityClassification",
    "requirePrivacyClassification",
    "requireHumanOversightForHighImpact",
    "allowUnregisteredOptimization",
    "allowUnownedOptimization",
    "allowPolicyExceptions",
  ];

  booleanProperties.forEach((property) => {
    if (typeof configuration[property] !== "boolean") {
      throw new TypeError(
        `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: configuration.${property} must be boolean.`,
      );
    }
  });

  if (
    !Number.isInteger(configuration.maximumPolicyExceptions) ||
    configuration.maximumPolicyExceptions < 0
  ) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: configuration.maximumPolicyExceptions must be a non-negative integer.`,
    );
  }
}

/**
 * @param {Object} defaults
 * @param {*} overrides
 * @returns {Object}
 */
function mergeMetadata(defaults, overrides) {
  if (overrides === undefined) {
    return defaults;
  }

  if (!isPlainObject(overrides)) {
    throw new TypeError(
      `${OPTIMIZATION_GOVERNANCE_STAGE_NAME}: metadata must be an object.`,
    );
  }

  return {
    ...defaults,
    ...sortObjectRecursively(overrides),
    id: defaults.id,
    name: defaults.name,
    version: defaults.version,
    domain: defaults.domain,
    capability: defaults.capability,
  };
}

/**
 * @param {*} value
 * @returns {Object}
 */
function normalizeObject(value) {
  return isPlainObject(value) ? value : {};
}

/**
 * @param {*} value
 * @returns {string}
 */
function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * @param {*} value
 * @returns {string}
 */
function normalizeLowercaseString(value) {
  return normalizeString(value).toLowerCase();
}

/**
 * @param {*} value
 * @param {boolean} [lowercase]
 * @returns {Array<string>}
 */
function normalizeStringArray(value, lowercase = false) {
  if (!Array.isArray(value)) {
    return deepFreeze([]);
  }

  const normalized = value
    .map((entry) =>
      lowercase
        ? normalizeLowercaseString(entry)
        : normalizeString(entry),
    )
    .filter(Boolean);

  return deepFreeze(
    [...new Set(normalized)].sort(compareStrings),
  );
}

/**
 * @param {*} value
 * @returns {boolean}
 */
function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * @param {*} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return (
    prototype === Object.prototype || prototype === null
  );
}

/**
 * @param {Object} left
 * @param {Object} right
 * @returns {number}
 */
function compareById(left, right) {
  return compareStrings(left.id, right.id);
}

/**
 * @param {string} left
 * @param {string} right
 * @returns {number}
 */
function compareStrings(left, right) {
  if (left < right) {
    return -1;
  }

  if (left > right) {
    return 1;
  }

  return 0;
}

/**
 * @param {*} value
 * @returns {*}
 */
function sortObjectRecursively(value) {
  if (Array.isArray(value)) {
    return value.map(sortObjectRecursively);
  }

  if (!isPlainObject(value)) {
    return value;
  }

  return Object.keys(value)
    .sort(compareStrings)
    .reduce((result, key) => {
      result[key] = sortObjectRecursively(value[key]);
      return result;
    }, {});
}

/**
 * Recursively freezes arrays and plain objects.
 *
 * @param {*} value
 * @param {WeakSet<Object>} [visited]
 * @returns {*}
 */
function deepFreeze(value, visited = new WeakSet()) {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  if (visited.has(value)) {
    return value;
  }

  visited.add(value);

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key], visited);
  });

  return Object.freeze(value);
}

export default AIEnterprisePipelineOptimizationGovernanceStage;