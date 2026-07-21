const STAGE_ID = "enterprise.pipeline.infrastructure.consistency";
const STAGE_VERSION = "1.0.0";

const SOURCE_REPORT_KEYS = Object.freeze([
  "infrastructureSnapshotReport",
  "infrastructureBaselineReport",
  "infrastructureDriftReport",
  "infrastructureReconciliationReport",
]);

const DEFAULT_CONFIGURATION = Object.freeze({
  minimumConsistencyScore: 80,
  maximumAcceptableDriftScore: 20,
  requireAllSourceReports: true,
  requireSuccessfulReconciliation: true,
});

const DEFAULT_POLICY = Object.freeze({
  missingSourceReportStatus: "inconsistent",
  unresolvedDriftStatus: "degraded",
  reconciliationFailureStatus: "inconsistent",
  consistentStatus: "consistent",
});

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const asFiniteNumber = (value, fallback = 0) => {
  const normalizedValue = Number(value);

  return Number.isFinite(normalizedValue)
    ? normalizedValue
    : fallback;
};

const clamp = (value, minimum = 0, maximum = 100) =>
  Math.min(maximum, Math.max(minimum, asFiniteNumber(value, minimum)));

const deepFreeze = (value) => {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }

  Object.freeze(value);

  Object.values(value).forEach((nestedValue) => {
    deepFreeze(nestedValue);
  });

  return value;
};

const normalizeConfiguration = (configuration = {}) =>
  deepFreeze({
    minimumConsistencyScore: clamp(
      configuration.minimumConsistencyScore,
      0,
      100
    ),
    maximumAcceptableDriftScore: clamp(
      configuration.maximumAcceptableDriftScore,
      0,
      100
    ),
    requireAllSourceReports:
      configuration.requireAllSourceReports !== false,
    requireSuccessfulReconciliation:
      configuration.requireSuccessfulReconciliation !== false,
  });

const normalizePolicy = (policy = {}) =>
  deepFreeze({
    missingSourceReportStatus:
      policy.missingSourceReportStatus ??
      DEFAULT_POLICY.missingSourceReportStatus,
    unresolvedDriftStatus:
      policy.unresolvedDriftStatus ??
      DEFAULT_POLICY.unresolvedDriftStatus,
    reconciliationFailureStatus:
      policy.reconciliationFailureStatus ??
      DEFAULT_POLICY.reconciliationFailureStatus,
    consistentStatus:
      policy.consistentStatus ??
      DEFAULT_POLICY.consistentStatus,
  });

const resolveScore = (report, candidateKeys, fallback = 0) => {
  if (!isObject(report)) {
    return fallback;
  }

  for (const key of candidateKeys) {
    if (Number.isFinite(Number(report[key]))) {
      return clamp(report[key]);
    }
  }

  return fallback;
};

const resolveBoolean = (report, candidateKeys, fallback = false) => {
  if (!isObject(report)) {
    return fallback;
  }

  for (const key of candidateKeys) {
    if (typeof report[key] === "boolean") {
      return report[key];
    }
  }

  return fallback;
};

const resolveStatus = (report, fallback = "unknown") => {
  if (!isObject(report)) {
    return fallback;
  }

  return (
    report.status ??
    report.state ??
    report.overallStatus ??
    fallback
  );
};

const buildSourceAvailability = (reports) =>
  deepFreeze(
    SOURCE_REPORT_KEYS.reduce(
      (availability, reportKey) => ({
        ...availability,
        [reportKey]: isObject(reports[reportKey]),
      }),
      {}
    )
  );

export class AIEnterprisePipelineInfrastructureConsistencyStage {
  static metadata = deepFreeze({
    id: STAGE_ID,
    name: "AIEnterprisePipelineInfrastructureConsistencyStage",
    domain: "infrastructure",
    type: "consistency",
    version: STAGE_VERSION,
    immutable: true,
    deterministic: true,
    sideEffectFree: true,
    metadataDriven: true,
    configurationDriven: true,
    policyDriven: true,
    kernelIndependent: true,
    inputReports: SOURCE_REPORT_KEYS,
    outputReport: "infrastructureConsistencyReport",
  });

  static defaultConfiguration = DEFAULT_CONFIGURATION;

  static defaultPolicy = DEFAULT_POLICY;

  constructor(options = {}) {
    const configuration = normalizeConfiguration({
      ...DEFAULT_CONFIGURATION,
      ...(isObject(options.configuration)
        ? options.configuration
        : {}),
    });

    const policy = normalizePolicy({
      ...DEFAULT_POLICY,
      ...(isObject(options.policy) ? options.policy : {}),
    });

    this.configuration = configuration;
    this.policy = policy;

    Object.freeze(this);
  }

  execute(input = {}) {
    const reports = deepFreeze({
      infrastructureSnapshotReport: isObject(
        input.infrastructureSnapshotReport
      )
        ? input.infrastructureSnapshotReport
        : null,

      infrastructureBaselineReport: isObject(
        input.infrastructureBaselineReport
      )
        ? input.infrastructureBaselineReport
        : null,

      infrastructureDriftReport: isObject(
        input.infrastructureDriftReport
      )
        ? input.infrastructureDriftReport
        : null,

      infrastructureReconciliationReport: isObject(
        input.infrastructureReconciliationReport
      )
        ? input.infrastructureReconciliationReport
        : null,
    });

    const sourceAvailability = buildSourceAvailability(reports);
    const availableSourceCount = Object.values(
      sourceAvailability
    ).filter(Boolean).length;

    const allSourcesAvailable =
      availableSourceCount === SOURCE_REPORT_KEYS.length;

    const snapshotScore = resolveScore(
      reports.infrastructureSnapshotReport,
      ["snapshotScore", "score", "healthScore", "integrityScore"],
      sourceAvailability.infrastructureSnapshotReport ? 100 : 0
    );

    const baselineScore = resolveScore(
      reports.infrastructureBaselineReport,
      ["baselineScore", "score", "complianceScore", "integrityScore"],
      sourceAvailability.infrastructureBaselineReport ? 100 : 0
    );

    const driftScore = resolveScore(
      reports.infrastructureDriftReport,
      ["driftScore", "score", "deviationScore"],
      0
    );

    const reconciliationScore = resolveScore(
      reports.infrastructureReconciliationReport,
      [
        "reconciliationScore",
        "score",
        "resolutionScore",
        "completionScore",
      ],
      sourceAvailability.infrastructureReconciliationReport ? 100 : 0
    );

    const reconciliationSuccessful = resolveBoolean(
      reports.infrastructureReconciliationReport,
      [
        "successful",
        "success",
        "reconciled",
        "completed",
        "isReconciled",
      ],
      reconciliationScore >=
        this.configuration.minimumConsistencyScore
    );

    const driftWithinPolicy =
      driftScore <=
      this.configuration.maximumAcceptableDriftScore;

    const sourceCompletenessScore = clamp(
      (availableSourceCount / SOURCE_REPORT_KEYS.length) * 100
    );

    const normalizedDriftScore = clamp(100 - driftScore);

    const consistencyScore = clamp(
      (
        snapshotScore +
        baselineScore +
        normalizedDriftScore +
        reconciliationScore +
        sourceCompletenessScore
      ) / 5
    );

    const requiredSourcesSatisfied =
      !this.configuration.requireAllSourceReports ||
      allSourcesAvailable;

    const reconciliationPolicySatisfied =
      !this.configuration.requireSuccessfulReconciliation ||
      reconciliationSuccessful;

    const consistent =
      requiredSourcesSatisfied &&
      driftWithinPolicy &&
      reconciliationPolicySatisfied &&
      consistencyScore >=
        this.configuration.minimumConsistencyScore;

    let status = this.policy.consistentStatus;

    if (!requiredSourcesSatisfied) {
      status = this.policy.missingSourceReportStatus;
    } else if (!driftWithinPolicy) {
      status = this.policy.unresolvedDriftStatus;
    } else if (!reconciliationPolicySatisfied) {
      status = this.policy.reconciliationFailureStatus;
    } else if (!consistent) {
      status = this.policy.unresolvedDriftStatus;
    }

    const infrastructureConsistencyReport = deepFreeze({
      metadata: AIEnterprisePipelineInfrastructureConsistencyStage.metadata,

      status,
      consistent,
      consistencyScore,

      sourceAvailability,
      availableSourceCount,
      requiredSourceCount: SOURCE_REPORT_KEYS.length,
      allSourcesAvailable,

      assessment: {
        snapshot: {
          status: resolveStatus(
            reports.infrastructureSnapshotReport
          ),
          score: snapshotScore,
        },

        baseline: {
          status: resolveStatus(
            reports.infrastructureBaselineReport
          ),
          score: baselineScore,
        },

        drift: {
          status: resolveStatus(
            reports.infrastructureDriftReport
          ),
          score: driftScore,
          normalizedScore: normalizedDriftScore,
          withinPolicy: driftWithinPolicy,
        },

        reconciliation: {
          status: resolveStatus(
            reports.infrastructureReconciliationReport
          ),
          score: reconciliationScore,
          successful: reconciliationSuccessful,
          policySatisfied: reconciliationPolicySatisfied,
        },
      },

      policyEvaluation: {
        requiredSourcesSatisfied,
        driftWithinPolicy,
        reconciliationPolicySatisfied,
        minimumConsistencyScoreSatisfied:
          consistencyScore >=
          this.configuration.minimumConsistencyScore,
      },

      configuration: this.configuration,
      policy: this.policy,
    });

    return deepFreeze({
      infrastructureConsistencyReport,
    });
  }
}

export default AIEnterprisePipelineInfrastructureConsistencyStage;