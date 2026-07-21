/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Reliability Stage
 *
 * Declarative, deterministic and side-effect-free assessment of the
 * reliability posture associated with an Enterprise pipeline lifecycle
 * definition.
 *
 * This stage:
 * - does not execute runtime controls;
 * - does not modify the supplied input;
 * - does not activate remediation, fallback, recovery or fail-safe actions;
 * - does not execute tests or workflows;
 * - does not approve risks or assign authorities;
 * - does not access external systems, registries, domains or the Kernel;
 * - returns only deeply immutable declarative assessment structures.
 */

export class AIEnterprisePipelineLifecycleReliabilityStage {
  static get STAGE_ID() {
    return "inteliora.enterprise.pipeline.lifecycle.reliability";
  }

  static get STAGE_NAME() {
    return "AIEnterprisePipelineLifecycleReliabilityStage";
  }

  static get STAGE_DOMAIN() {
    return "lifecycle";
  }

  static get STAGE_CAPABILITY() {
    return "reliability";
  }

  static get STAGE_VERSION() {
    return "2.0.0";
  }

  static get STAGE_KIND() {
    return "declarative-assessment";
  }

  static get ASSESSMENT_SCHEMA_VERSION() {
    return "2.0.0";
  }

  static get SUPPORTED_STATUSES() {
    return this.#deepFreeze([
      "DECLARED",
      "PARTIALLY_DECLARED",
      "NOT_DECLARED",
      "NOT_APPLICABLE"
    ]);
  }

  static get SUPPORTED_POSTURES() {
    return this.#deepFreeze([
      "UNSPECIFIED",
      "INITIAL",
      "DEFINED",
      "MANAGED",
      "MEASURED",
      "ASSURED"
    ]);
  }

  static get ALIGNMENT_CAPABILITIES() {
    return this.#deepFreeze([
      "registry",
      "governance",
      "compliance",
      "security",
      "transparency",
      "accountability",
      "humanOversight",
      "safety",
      "robustness",
      "reliability"
    ]);
  }

  static get RELIABILITY_DIMENSIONS() {
    return this.#deepFreeze({
      metadata: {
        label: "Reliability metadata",
        paths: [
          "reliability.metadata",
          "metadata.reliability",
          "lifecycle.reliability.metadata"
        ]
      },

      scope: {
        label: "Reliability scope",
        paths: [
          "reliability.scope",
          "lifecycle.reliability.scope"
        ]
      },

      classification: {
        label: "Reliability classification",
        paths: [
          "reliability.classification",
          "lifecycle.reliability.classification"
        ]
      },

      posture: {
        label: "Declared reliability posture",
        paths: [
          "reliability.posture",
          "lifecycle.reliability.posture"
        ]
      },

      applicablePolicies: {
        label: "Applicable reliability policies",
        paths: [
          "reliability.policies",
          "reliability.applicablePolicies",
          "policies.reliability",
          "lifecycle.reliability.policies"
        ]
      },

      applicableStandards: {
        label: "Applicable reliability standards",
        paths: [
          "reliability.standards",
          "reliability.applicableStandards",
          "standards.reliability",
          "lifecycle.reliability.standards"
        ]
      },

      requirements: {
        label: "Reliability requirements",
        paths: [
          "reliability.requirements",
          "requirements.reliability",
          "lifecycle.reliability.requirements"
        ]
      },

      objectives: {
        label: "Reliability objectives",
        paths: [
          "reliability.objectives",
          "objectives.reliability",
          "lifecycle.reliability.objectives"
        ]
      },

      criteria: {
        label: "Reliability criteria",
        paths: [
          "reliability.criteria",
          "criteria.reliability",
          "lifecycle.reliability.criteria"
        ]
      },

      constraints: {
        label: "Reliability constraints",
        paths: [
          "reliability.constraints",
          "constraints.reliability",
          "lifecycle.reliability.constraints"
        ]
      },

      assumptions: {
        label: "Declared assumptions",
        paths: [
          "reliability.assumptions",
          "assumptions.reliability",
          "lifecycle.reliability.assumptions"
        ]
      },

      dependencies: {
        label: "Declared dependencies",
        paths: [
          "reliability.dependencies",
          "dependencies.reliability",
          "lifecycle.reliability.dependencies"
        ]
      },

      operatingConditions: {
        label: "Declared operating conditions",
        paths: [
          "reliability.operatingConditions",
          "operatingConditions",
          "lifecycle.reliability.operatingConditions"
        ]
      },

      nominalConditions: {
        label: "Nominal conditions",
        paths: [
          "reliability.conditions.nominal",
          "operatingConditions.nominal",
          "lifecycle.reliability.conditions.nominal"
        ]
      },

      degradedConditions: {
        label: "Degraded conditions",
        paths: [
          "reliability.conditions.degraded",
          "operatingConditions.degraded",
          "lifecycle.reliability.conditions.degraded"
        ]
      },

      adverseConditions: {
        label: "Adverse conditions",
        paths: [
          "reliability.conditions.adverse",
          "operatingConditions.adverse",
          "lifecycle.reliability.conditions.adverse"
        ]
      },

      inputReliability: {
        label: "Input reliability",
        paths: [
          "reliability.subjects.inputs",
          "reliability.inputs",
          "inputs.reliability"
        ]
      },

      dataReliability: {
        label: "Data reliability",
        paths: [
          "reliability.subjects.data",
          "reliability.data",
          "data.reliability"
        ]
      },

      configurationReliability: {
        label: "Configuration reliability",
        paths: [
          "reliability.subjects.configurations",
          "reliability.configurations",
          "configuration.reliability"
        ]
      },

      policyReliability: {
        label: "Policy reliability",
        paths: [
          "reliability.subjects.policies",
          "reliability.policyReliability",
          "policies.reliabilityAssessment"
        ]
      },

      modelReliability: {
        label: "Model reliability",
        paths: [
          "reliability.subjects.models",
          "reliability.models",
          "models.reliability"
        ]
      },

      decisionReliability: {
        label: "Decision reliability",
        paths: [
          "reliability.subjects.decisions",
          "reliability.decisions",
          "decisions.reliability"
        ]
      },

      processReliability: {
        label: "Process reliability",
        paths: [
          "reliability.subjects.processes",
          "reliability.processes",
          "processes.reliability"
        ]
      },

      integrationReliability: {
        label: "Integration reliability",
        paths: [
          "reliability.subjects.integrations",
          "reliability.integrations",
          "integrations.reliability"
        ]
      },

      dependencyReliability: {
        label: "Dependency reliability",
        paths: [
          "reliability.subjects.dependencies",
          "reliability.dependencyReliability",
          "dependencies.reliabilityAssessment"
        ]
      },

      assetReliability: {
        label: "Asset reliability",
        paths: [
          "reliability.subjects.assets",
          "reliability.assets",
          "assets.reliability"
        ]
      },

      interfaceReliability: {
        label: "Interface reliability",
        paths: [
          "reliability.subjects.interfaces",
          "reliability.interfaces",
          "interfaces.reliability"
        ]
      },

      outputReliability: {
        label: "Output reliability",
        paths: [
          "reliability.subjects.outputs",
          "reliability.outputs",
          "outputs.reliability"
        ]
      },

      accuracy: {
        label: "Declared accuracy",
        paths: [
          "reliability.attributes.accuracy",
          "reliability.accuracy",
          "quality.accuracy"
        ]
      },

      precision: {
        label: "Declared precision",
        paths: [
          "reliability.attributes.precision",
          "reliability.precision",
          "quality.precision"
        ]
      },

      consistency: {
        label: "Declared consistency",
        paths: [
          "reliability.attributes.consistency",
          "reliability.consistency",
          "quality.consistency"
        ]
      },

      integrity: {
        label: "Declared integrity",
        paths: [
          "reliability.attributes.integrity",
          "reliability.integrity",
          "quality.integrity"
        ]
      },

      completeness: {
        label: "Declared completeness",
        paths: [
          "reliability.attributes.completeness",
          "reliability.completeness",
          "quality.completeness"
        ]
      },

      availability: {
        label: "Declared availability",
        paths: [
          "reliability.attributes.availability",
          "reliability.availability",
          "service.availability"
        ]
      },

      continuity: {
        label: "Declared continuity",
        paths: [
          "reliability.attributes.continuity",
          "reliability.continuity",
          "service.continuity"
        ]
      },

      stability: {
        label: "Declared stability",
        paths: [
          "reliability.attributes.stability",
          "reliability.stability",
          "quality.stability"
        ]
      },

      repeatability: {
        label: "Declared repeatability",
        paths: [
          "reliability.attributes.repeatability",
          "reliability.repeatability"
        ]
      },

      reproducibility: {
        label: "Declared reproducibility",
        paths: [
          "reliability.attributes.reproducibility",
          "reliability.reproducibility"
        ]
      },

      predictability: {
        label: "Declared predictability",
        paths: [
          "reliability.attributes.predictability",
          "reliability.predictability"
        ]
      },

      determinism: {
        label: "Declared determinism",
        paths: [
          "reliability.attributes.determinism",
          "reliability.determinism"
        ]
      },

      failureFrequency: {
        label: "Declared failure frequency",
        paths: [
          "reliability.failure.frequency",
          "reliability.failures.frequency"
        ]
      },

      failureProbability: {
        label: "Declared failure probability",
        paths: [
          "reliability.failure.probability",
          "reliability.failures.probability"
        ]
      },

      failureModes: {
        label: "Declared failure modes",
        paths: [
          "reliability.failure.modes",
          "reliability.failures.modes"
        ]
      },

      failureCauses: {
        label: "Declared failure causes",
        paths: [
          "reliability.failure.causes",
          "reliability.failures.causes"
        ]
      },

      failureEffects: {
        label: "Declared failure effects",
        paths: [
          "reliability.failure.effects",
          "reliability.failures.effects"
        ]
      },

      failureCriticality: {
        label: "Declared failure criticality",
        paths: [
          "reliability.failure.criticality",
          "reliability.failures.criticality"
        ]
      },

      faultTolerance: {
        label: "Declared fault tolerance",
        paths: [
          "reliability.failure.faultTolerance",
          "reliability.faultTolerance"
        ]
      },

      faultIsolation: {
        label: "Declared fault isolation",
        paths: [
          "reliability.failure.isolation",
          "reliability.faultIsolation"
        ]
      },

      faultContainment: {
        label: "Declared fault containment",
        paths: [
          "reliability.failure.containment",
          "reliability.faultContainment"
        ]
      },

      faultDetection: {
        label: "Declared fault detection",
        paths: [
          "reliability.failure.detection",
          "reliability.faultDetection"
        ]
      },

      faultDiagnosis: {
        label: "Declared fault diagnosis",
        paths: [
          "reliability.failure.diagnosis",
          "reliability.faultDiagnosis"
        ]
      },

      recoverability: {
        label: "Declared recoverability",
        paths: [
          "reliability.recovery.recoverability",
          "reliability.recoverability"
        ]
      },

      restorability: {
        label: "Declared restorability",
        paths: [
          "reliability.recovery.restorability",
          "reliability.restorability"
        ]
      },

      recoveryTimes: {
        label: "Declared recovery times",
        paths: [
          "reliability.recovery.times",
          "reliability.recoveryTimes"
        ]
      },

      recoveryObjectives: {
        label: "Declared recovery objectives",
        paths: [
          "reliability.recovery.objectives",
          "reliability.recoveryObjectives"
        ]
      },

      fallbackStrategies: {
        label: "Declared fallback strategies",
        paths: [
          "reliability.recovery.fallbackStrategies",
          "reliability.fallbackStrategies"
        ]
      },

      recoveryStrategies: {
        label: "Declared recovery strategies",
        paths: [
          "reliability.recovery.strategies",
          "reliability.recoveryStrategies"
        ]
      },

      failSafeMechanisms: {
        label: "Declared fail-safe mechanisms",
        paths: [
          "reliability.recovery.failSafeMechanisms",
          "reliability.failSafeMechanisms"
        ]
      },

      safeState: {
        label: "Declared safe state",
        paths: [
          "reliability.recovery.safeState",
          "reliability.safeState",
          "safety.safeState"
        ]
      },

      nominalScenarios: {
        label: "Nominal scenarios",
        paths: [
          "reliability.scenarios.nominal",
          "scenarios.reliability.nominal"
        ]
      },

      degradedScenarios: {
        label: "Degraded scenarios",
        paths: [
          "reliability.scenarios.degraded",
          "scenarios.reliability.degraded"
        ]
      },

      adverseScenarios: {
        label: "Adverse scenarios",
        paths: [
          "reliability.scenarios.adverse",
          "scenarios.reliability.adverse"
        ]
      },

      boundaryScenarios: {
        label: "Boundary scenarios",
        paths: [
          "reliability.scenarios.boundary",
          "reliability.scenarios.limit",
          "scenarios.reliability.boundary"
        ]
      },

      exceptionalScenarios: {
        label: "Exceptional scenarios",
        paths: [
          "reliability.scenarios.exceptional",
          "scenarios.reliability.exceptional"
        ]
      },

      errorScenarios: {
        label: "Error scenarios",
        paths: [
          "reliability.scenarios.error",
          "scenarios.reliability.error"
        ]
      },

      failureScenarios: {
        label: "Failure scenarios",
        paths: [
          "reliability.scenarios.failure",
          "scenarios.reliability.failure"
        ]
      },

      recoveryScenarios: {
        label: "Recovery scenarios",
        paths: [
          "reliability.scenarios.recovery",
          "scenarios.reliability.recovery"
        ]
      },

      preventiveControls: {
        label: "Declared preventive controls",
        paths: [
          "reliability.controls.preventive",
          "controls.reliability.preventive"
        ]
      },

      protectiveControls: {
        label: "Declared protective controls",
        paths: [
          "reliability.controls.protective",
          "controls.reliability.protective"
        ]
      },

      detectiveControls: {
        label: "Declared detective controls",
        paths: [
          "reliability.controls.detective",
          "controls.reliability.detective"
        ]
      },

      correctiveControls: {
        label: "Declared corrective controls",
        paths: [
          "reliability.controls.corrective",
          "controls.reliability.corrective"
        ]
      },

      metrics: {
        label: "Reliability metrics",
        paths: [
          "reliability.metrics",
          "metrics.reliability"
        ]
      },

      indicators: {
        label: "Reliability indicators",
        paths: [
          "reliability.indicators",
          "indicators.reliability"
        ]
      },

      thresholds: {
        label: "Reliability thresholds",
        paths: [
          "reliability.thresholds",
          "thresholds.reliability"
        ]
      },

      tolerances: {
        label: "Reliability tolerances",
        paths: [
          "reliability.tolerances",
          "tolerances.reliability"
        ]
      },

      limits: {
        label: "Reliability limits",
        paths: [
          "reliability.limits",
          "limits.reliability"
        ]
      },

      minimumServiceLevels: {
        label: "Minimum service levels",
        paths: [
          "reliability.minimumServiceLevels",
          "reliability.serviceLevels.minimum",
          "serviceLevels.reliability.minimum"
        ]
      },

      minimumPerformance: {
        label: "Declared minimum performance",
        paths: [
          "reliability.minimumPerformance",
          "reliability.performance.minimum",
          "performance.reliability.minimum"
        ]
      },

      minimumQuality: {
        label: "Declared minimum quality",
        paths: [
          "reliability.minimumQuality",
          "reliability.quality.minimum",
          "quality.reliability.minimum"
        ]
      },

      declaredTests: {
        label: "Declared reliability tests",
        paths: [
          "reliability.tests",
          "tests.reliability"
        ]
      },

      evidence: {
        label: "Reliability evidence",
        paths: [
          "reliability.evidence",
          "evidence.reliability"
        ]
      },

      testCoverage: {
        label: "Declared test coverage",
        paths: [
          "reliability.testCoverage",
          "reliability.tests.coverage",
          "tests.reliability.coverage"
        ]
      },

      acceptanceCriteria: {
        label: "Acceptance criteria",
        paths: [
          "reliability.acceptanceCriteria",
          "reliability.tests.acceptanceCriteria",
          "acceptanceCriteria.reliability"
        ]
      },

      declaredResults: {
        label: "Declared reliability results",
        paths: [
          "reliability.results",
          "results.reliability"
        ]
      },

      knownLimitations: {
        label: "Known limitations",
        paths: [
          "reliability.limitations",
          "limitations.reliability"
        ]
      },

      gaps: {
        label: "Reliability gaps",
        paths: [
          "reliability.gaps",
          "gaps.reliability"
        ]
      },

      risks: {
        label: "Reliability risks",
        paths: [
          "reliability.risks",
          "risks.reliability"
        ]
      },

      residualRisks: {
        label: "Residual reliability risks",
        paths: [
          "reliability.residualRisks",
          "risks.reliability.residual"
        ]
      },

      residualRiskAcceptance: {
        label: "Residual risk acceptance",
        paths: [
          "reliability.residualRiskAcceptance",
          "reliability.riskAcceptance",
          "riskAcceptance.reliability"
        ]
      },

      acceptanceAuthority: {
        label: "Declared acceptance authority",
        paths: [
          "reliability.acceptanceAuthority",
          "authorities.reliabilityAcceptance"
        ]
      },

      exceptions: {
        label: "Reliability exceptions",
        paths: [
          "reliability.exceptions",
          "exceptions.reliability"
        ]
      },

      waivers: {
        label: "Reliability waivers",
        paths: [
          "reliability.waivers",
          "waivers.reliability"
        ]
      },

      conflicts: {
        label: "Reliability conflicts",
        paths: [
          "reliability.conflicts",
          "conflicts.reliability"
        ]
      },

      deadlines: {
        label: "Reliability deadlines",
        paths: [
          "reliability.deadlines",
          "deadlines.reliability"
        ]
      },

      validity: {
        label: "Reliability validity",
        paths: [
          "reliability.validity",
          "validity.reliability"
        ]
      },

      versioning: {
        label: "Reliability versioning",
        paths: [
          "reliability.versioning",
          "reliability.version",
          "versioning.reliability"
        ]
      },

      state: {
        label: "Reliability state",
        paths: [
          "reliability.state",
          "reliability.status",
          "status.reliability"
        ]
      },

      declaredActions: {
        label: "Declared reliability actions",
        paths: [
          "reliability.actions",
          "actions.reliability"
        ]
      },

      declaredEscalations: {
        label: "Declared reliability escalations",
        paths: [
          "reliability.escalations",
          "escalations.reliability"
        ]
      }
    });
  }

  #configuration;

  constructor(configuration = {}) {
    const normalizedConfiguration =
      AIEnterprisePipelineLifecycleReliabilityStage.#normalizeConfiguration(
        configuration
      );

    this.#configuration =
      AIEnterprisePipelineLifecycleReliabilityStage.#deepFreeze(
        normalizedConfiguration
      );

    Object.freeze(this);
  }

  get metadata() {
    return AIEnterprisePipelineLifecycleReliabilityStage.#deepFreeze({
      id: AIEnterprisePipelineLifecycleReliabilityStage.STAGE_ID,
      name: AIEnterprisePipelineLifecycleReliabilityStage.STAGE_NAME,
      domain: AIEnterprisePipelineLifecycleReliabilityStage.STAGE_DOMAIN,
      capability:
        AIEnterprisePipelineLifecycleReliabilityStage.STAGE_CAPABILITY,
      version: AIEnterprisePipelineLifecycleReliabilityStage.STAGE_VERSION,
      kind: AIEnterprisePipelineLifecycleReliabilityStage.STAGE_KIND,
      schemaVersion:
        AIEnterprisePipelineLifecycleReliabilityStage
          .ASSESSMENT_SCHEMA_VERSION,
      immutable: true,
      deterministic: true,
      sideEffectFree: true,
      metadataDriven: true,
      configurationDriven: true,
      policyAware: true,
      registryAware: true,
      governanceAware: true,
      complianceAware: true,
      securityAware: true,
      transparencyAware: true,
      accountabilityAware: true,
      humanOversightAware: true,
      safetyAware: true,
      robustnessAware: true,
      reliabilityAware: true,
      runtimeExecution: false
    });
  }

  get configuration() {
    return this.#configuration;
  }

  /**
   * Produces a deterministic declarative reliability assessment.
   *
   * The supplied input is never modified. No runtime verification, testing,
   * remediation, workflow, escalation, fallback, recovery or fail-safe action
   * is performed.
   *
   * @param {unknown} input
   * @returns {Readonly<object>}
   */
  assess(input = {}) {
    const source =
      AIEnterprisePipelineLifecycleReliabilityStage.#normalizeInput(input);

    const dimensions =
      AIEnterprisePipelineLifecycleReliabilityStage.#assessDimensions(source);

    const alignment =
      AIEnterprisePipelineLifecycleReliabilityStage.#assessAlignment(source);

    const summary =
      AIEnterprisePipelineLifecycleReliabilityStage.#createSummary(
        dimensions,
        alignment
      );

    const declaredPosture =
      AIEnterprisePipelineLifecycleReliabilityStage.#resolveDeclaredPosture(
        source
      );

    const assessment = {
      stage: this.metadata,

      assessment: {
        schemaVersion:
          AIEnterprisePipelineLifecycleReliabilityStage
            .ASSESSMENT_SCHEMA_VERSION,

        mode: "DECLARATIVE",

        execution: {
          runtimeControlsExecuted: false,
          runtimeTestsExecuted: false,
          workflowsExecuted: false,
          remediationApplied: false,
          fallbackActivated: false,
          recoveryActivated: false,
          failSafeActivated: false,
          operationalStateChanged: false,
          authorityAssigned: false,
          residualRiskApproved: false,
          runtimeEscalationActivated: false,
          notificationsSent: false,
          registriesModified: false,
          externalSourcesAccessed: false,
          kernelAccessed: false
        },

        declaredPosture,

        configuration: this.#configuration,

        summary,

        dimensions,

        alignment,

        declarations: {
          evaluationOnly: true,
          inputPreserved: true,
          deterministicResult: true,
          deeplyImmutableResult: true,
          externalDependenciesUsed: false,
          externalCallsPerformed: false,
          sideEffectsProduced: false
        }
      }
    };

    return AIEnterprisePipelineLifecycleReliabilityStage.#deepFreeze(
      assessment
    );
  }

  /**
   * Alias semantically aligned with pipeline stage conventions.
   *
   * @param {unknown} input
   * @returns {Readonly<object>}
   */
  evaluate(input = {}) {
    return this.assess(input);
  }

  static #normalizeConfiguration(configuration) {
    const source = this.#isPlainObject(configuration)
      ? configuration
      : {};

    return {
      strictDeclarationMode:
        source.strictDeclarationMode === true,

      includeResolvedValues:
        source.includeResolvedValues !== false,

      acceptedEmptyCollections:
        source.acceptedEmptyCollections === true,

      acceptedNullDeclarations:
        source.acceptedNullDeclarations === true,

      requiredAlignmentCapabilities:
        this.#normalizeStringArray(
          source.requiredAlignmentCapabilities,
          this.ALIGNMENT_CAPABILITIES
        ),

      postureScale:
        this.#normalizeStringArray(
          source.postureScale,
          this.SUPPORTED_POSTURES
        )
    };
  }

  static #normalizeInput(input) {
    if (!this.#isObjectLike(input)) {
      return {};
    }

    return input;
  }

  static #assessDimensions(source) {
    const definitions = this.RELIABILITY_DIMENSIONS;

    return this.#deepFreeze(
      Object.keys(definitions)
        .sort()
        .reduce((result, dimensionKey) => {
          const definition = definitions[dimensionKey];

          result[dimensionKey] = this.#assessDeclaration(
            source,
            dimensionKey,
            definition
          );

          return result;
        }, {})
    );
  }

  static #assessDeclaration(source, dimensionKey, definition) {
    const resolutions = definition.paths.map((path) =>
      this.#resolvePath(source, path)
    );

    const declaredResolutions = resolutions.filter(
      (resolution) => resolution.exists
    );

    const populatedResolutions = declaredResolutions.filter(
      (resolution) => this.#isPopulatedDeclaration(resolution.value)
    );

    const declarationStatus = this.#resolveDeclarationStatus(
      declaredResolutions.length,
      populatedResolutions.length
    );

    const primaryResolution =
      populatedResolutions[0] ??
      declaredResolutions[0] ??
      null;

    return this.#deepFreeze({
      key: dimensionKey,
      label: definition.label,
      status: declarationStatus,
      declared: declaredResolutions.length > 0,
      populated: populatedResolutions.length > 0,
      matchedPath: primaryResolution?.path ?? null,
      declaredPaths: declaredResolutions.map(
        (resolution) => resolution.path
      ),
      candidatePaths: [...definition.paths],
      value: primaryResolution
        ? this.#cloneDeclarativeValue(primaryResolution.value)
        : null
    });
  }

  static #assessAlignment(source) {
    return this.#deepFreeze(
      this.ALIGNMENT_CAPABILITIES.reduce(
        (result, capability) => {
          const definition = {
            label: `${this.#toDisplayLabel(capability)} alignment`,
            paths: this.#alignmentPaths(capability)
          };

          result[capability] = this.#assessDeclaration(
            source,
            capability,
            definition
          );

          return result;
        },
        {}
      )
    );
  }

  static #alignmentPaths(capability) {
    const kebabCase = capability.replace(
      /([a-z0-9])([A-Z])/g,
      "$1-$2"
    ).toLowerCase();

    const snakeCase = capability.replace(
      /([a-z0-9])([A-Z])/g,
      "$1_$2"
    ).toLowerCase();

    return [
      `reliability.alignment.${capability}`,
      `reliability.alignments.${capability}`,
      `alignment.${capability}`,
      `alignments.${capability}`,
      `lifecycle.reliability.alignment.${capability}`,
      `reliability.alignment.${kebabCase}`,
      `reliability.alignment.${snakeCase}`
    ];
  }

  static #createSummary(dimensions, alignment) {
    const dimensionEntries = Object.values(dimensions);
    const alignmentEntries = Object.values(alignment);
    const allEntries = [...dimensionEntries, ...alignmentEntries];

    const counts = allEntries.reduce(
      (result, entry) => {
        result.total += 1;

        if (entry.status === "DECLARED") {
          result.declared += 1;
        } else if (entry.status === "PARTIALLY_DECLARED") {
          result.partiallyDeclared += 1;
        } else if (entry.status === "NOT_APPLICABLE") {
          result.notApplicable += 1;
        } else {
          result.notDeclared += 1;
        }

        return result;
      },
      {
        total: 0,
        declared: 0,
        partiallyDeclared: 0,
        notDeclared: 0,
        notApplicable: 0
      }
    );

    const applicableTotal =
      counts.total - counts.notApplicable;

    const declarationRatio =
      applicableTotal === 0
        ? 1
        : (
            counts.declared +
            counts.partiallyDeclared * 0.5
          ) / applicableTotal;

    const declarationPercentage =
      Number((declarationRatio * 100).toFixed(2));

    const posture = this.#deriveAssessmentPosture(
      declarationPercentage
    );

    return this.#deepFreeze({
      ...counts,
      declarationPercentage,
      assessmentPosture: posture,
      complete:
        counts.notDeclared === 0 &&
        counts.partiallyDeclared === 0,
      declarativeOnly: true
    });
  }

  static #deriveAssessmentPosture(percentage) {
    if (percentage >= 95) {
      return "ASSURED";
    }

    if (percentage >= 80) {
      return "MEASURED";
    }

    if (percentage >= 60) {
      return "MANAGED";
    }

    if (percentage >= 35) {
      return "DEFINED";
    }

    if (percentage > 0) {
      return "INITIAL";
    }

    return "UNSPECIFIED";
  }

  static #resolveDeclaredPosture(source) {
    const candidatePaths = [
      "reliability.posture",
      "lifecycle.reliability.posture",
      "metadata.reliability.posture"
    ];

    for (const path of candidatePaths) {
      const resolution = this.#resolvePath(source, path);

      if (!resolution.exists) {
        continue;
      }

      const normalizedValue = this.#normalizePosture(
        resolution.value
      );

      return this.#deepFreeze({
        declared: true,
        matchedPath: path,
        value: normalizedValue,
        rawValue: this.#cloneDeclarativeValue(
          resolution.value
        )
      });
    }

    return this.#deepFreeze({
      declared: false,
      matchedPath: null,
      value: "UNSPECIFIED",
      rawValue: null
    });
  }

  static #normalizePosture(value) {
    if (typeof value !== "string") {
      return "UNSPECIFIED";
    }

    const normalized = value
      .trim()
      .replace(/[\s-]+/g, "_")
      .toUpperCase();

    return this.SUPPORTED_POSTURES.includes(normalized)
      ? normalized
      : "UNSPECIFIED";
  }

  static #resolveDeclarationStatus(
    declaredCount,
    populatedCount
  ) {
    if (declaredCount === 0) {
      return "NOT_DECLARED";
    }

    if (populatedCount === 0) {
      return "PARTIALLY_DECLARED";
    }

    return "DECLARED";
  }

  static #resolvePath(source, path) {
    const segments = path
      .split(".")
      .filter((segment) => segment.length > 0);

    let current = source;

    for (const segment of segments) {
      if (!this.#isObjectLike(current)) {
        return {
          exists: false,
          path,
          value: undefined
        };
      }

      if (
        !Object.prototype.hasOwnProperty.call(
          current,
          segment
        )
      ) {
        return {
          exists: false,
          path,
          value: undefined
        };
      }

      current = current[segment];
    }

    return {
      exists: true,
      path,
      value: current
    };
  }

  static #isPopulatedDeclaration(value) {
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

  static #cloneDeclarativeValue(value, seen = new WeakMap()) {
    if (
      value === null ||
      value === undefined ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      typeof value === "bigint"
    ) {
      return value;
    }

    if (typeof value === "symbol") {
      return value.description ?? null;
    }

    if (typeof value === "function") {
      return "[Function declaration omitted]";
    }

    if (value instanceof Date) {
      return Number.isNaN(value.getTime())
        ? null
        : value.toISOString();
    }

    if (value instanceof RegExp) {
      return value.toString();
    }

    if (seen.has(value)) {
      return "[Circular reference omitted]";
    }

    if (Array.isArray(value)) {
      const clone = [];
      seen.set(value, clone);

      for (const item of value) {
        clone.push(this.#cloneDeclarativeValue(item, seen));
      }

      return clone;
    }

    if (value instanceof Map) {
      const clone = {};
      seen.set(value, clone);

      const entries = [...value.entries()]
        .map(([key, item]) => [
          String(key),
          this.#cloneDeclarativeValue(item, seen)
        ])
        .sort(([leftKey], [rightKey]) =>
          leftKey.localeCompare(rightKey)
        );

      for (const [key, item] of entries) {
        clone[key] = item;
      }

      return clone;
    }

    if (value instanceof Set) {
      const clone = [...value.values()].map((item) =>
        this.#cloneDeclarativeValue(item, seen)
      );

      seen.set(value, clone);

      return clone;
    }

    if (this.#isObjectLike(value)) {
      const clone = {};
      seen.set(value, clone);

      for (const key of Object.keys(value).sort()) {
        clone[key] = this.#cloneDeclarativeValue(
          value[key],
          seen
        );
      }

      return clone;
    }

    return String(value);
  }

  static #normalizeStringArray(value, fallback) {
    const source = Array.isArray(value)
      ? value
      : fallback;

    return [...new Set(
      source
        .filter((entry) => typeof entry === "string")
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0)
    )].sort();
  }

  static #toDisplayLabel(value) {
    return value
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (character) =>
        character.toUpperCase()
      );
  }

  static #isObjectLike(value) {
    return (
      value !== null &&
      (typeof value === "object" ||
        typeof value === "function")
    );
  }

  static #isPlainObject(value) {
    if (
      value === null ||
      typeof value !== "object"
    ) {
      return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return (
      prototype === Object.prototype ||
      prototype === null
    );
  }

  static #deepFreeze(value, seen = new WeakSet()) {
    if (!this.#isObjectLike(value)) {
      return value;
    }

    if (seen.has(value)) {
      return value;
    }

    seen.add(value);

    for (const key of Reflect.ownKeys(value)) {
      const descriptor =
        Object.getOwnPropertyDescriptor(value, key);

      if (
        descriptor &&
        Object.prototype.hasOwnProperty.call(
          descriptor,
          "value"
        )
      ) {
        this.#deepFreeze(descriptor.value, seen);
      }
    }

    return Object.freeze(value);
  }
}