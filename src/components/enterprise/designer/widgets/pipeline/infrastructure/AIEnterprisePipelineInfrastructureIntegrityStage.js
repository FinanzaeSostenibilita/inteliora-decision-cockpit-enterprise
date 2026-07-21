const METADATA = Object.freeze({
    id: "enterprise.pipeline.infrastructure.integrity",
    name: "AIEnterprisePipelineInfrastructureIntegrityStage",
    domain: "infrastructure",
    type: "integrity",
    version: "1.0.0",
    immutable: true,
    deterministic: true,
    sideEffectFree: true,
    metadataDriven: true,
    configurationDriven: true,
    policyDriven: true,
    kernelIndependent: true,
    inputReports: Object.freeze([
        "infrastructureBaselineReport",
        "infrastructureDriftReport",
        "infrastructureReconciliationReport",
        "infrastructureConsistencyReport"
    ]),
    outputReport: "infrastructureIntegrityReport"
});

const DEFAULT_CONFIGURATION = Object.freeze({
    requiredReports: Object.freeze([
        "infrastructureBaselineReport",
        "infrastructureDriftReport",
        "infrastructureReconciliationReport",
        "infrastructureConsistencyReport"
    ]),
    integrityDimensions: Object.freeze([
        "baseline",
        "drift",
        "reconciliation",
        "consistency"
    ]),
    weights: Object.freeze({
        baseline: 0.2,
        drift: 0.25,
        reconciliation: 0.25,
        consistency: 0.3
    }),
    scorePrecision: 4
});

const DEFAULT_POLICY = Object.freeze({
    minimumIntegrityScore: 0.8,
    minimumDimensionScore: 0.6,
    requireAllReports: true,
    failOnCriticalDrift: true,
    failOnUnresolvedReconciliation: true,
    failOnInconsistency: true
});

const isObject = value =>
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);

const clamp = value => Math.min(1, Math.max(0, value));

const toFiniteNumber = (value, fallback = 0) => {
    const numericValue = Number(value);

    return Number.isFinite(numericValue)
        ? numericValue
        : fallback;
};

const normalizeScore = value => {
    const numericValue = toFiniteNumber(value, 0);

    return clamp(numericValue > 1 ? numericValue / 100 : numericValue);
};

const roundScore = (value, precision) => {
    const factor = 10 ** precision;

    return Math.round(value * factor) / factor;
};

const deepFreeze = value => {
    if (!isObject(value) && !Array.isArray(value)) {
        return value;
    }

    Object.values(value).forEach(entry => {
        if (
            (isObject(entry) || Array.isArray(entry)) &&
            !Object.isFrozen(entry)
        ) {
            deepFreeze(entry);
        }
    });

    return Object.freeze(value);
};

const normalizeStringArray = (value, fallback) =>
    Object.freeze(
        Array.from(
            new Set(
                (Array.isArray(value) ? value : fallback)
                    .filter(entry => typeof entry === "string")
                    .map(entry => entry.trim())
                    .filter(Boolean)
            )
        ).sort()
    );

const normalizeWeights = weights => {
    const source = isObject(weights)
        ? weights
        : DEFAULT_CONFIGURATION.weights;

    const normalized = {
        baseline: Math.max(
            0,
            toFiniteNumber(
                source.baseline,
                DEFAULT_CONFIGURATION.weights.baseline
            )
        ),
        drift: Math.max(
            0,
            toFiniteNumber(
                source.drift,
                DEFAULT_CONFIGURATION.weights.drift
            )
        ),
        reconciliation: Math.max(
            0,
            toFiniteNumber(
                source.reconciliation,
                DEFAULT_CONFIGURATION.weights.reconciliation
            )
        ),
        consistency: Math.max(
            0,
            toFiniteNumber(
                source.consistency,
                DEFAULT_CONFIGURATION.weights.consistency
            )
        )
    };

    const totalWeight = Object.values(normalized).reduce(
        (total, weight) => total + weight,
        0
    );

    if (totalWeight === 0) {
        return DEFAULT_CONFIGURATION.weights;
    }

    return Object.freeze(
        Object.fromEntries(
            Object.entries(normalized).map(([dimension, weight]) => [
                dimension,
                weight / totalWeight
            ])
        )
    );
};

const normalizeConfiguration = configuration => {
    const source = isObject(configuration)
        ? configuration
        : {};

    return Object.freeze({
        requiredReports: normalizeStringArray(
            source.requiredReports,
            DEFAULT_CONFIGURATION.requiredReports
        ),
        integrityDimensions: normalizeStringArray(
            source.integrityDimensions,
            DEFAULT_CONFIGURATION.integrityDimensions
        ),
        weights: normalizeWeights(source.weights),
        scorePrecision: Math.min(
            8,
            Math.max(
                0,
                Math.trunc(
                    toFiniteNumber(
                        source.scorePrecision,
                        DEFAULT_CONFIGURATION.scorePrecision
                    )
                )
            )
        )
    });
};

const normalizePolicy = policy => {
    const source = isObject(policy)
        ? policy
        : {};

    return Object.freeze({
        minimumIntegrityScore: normalizeScore(
            source.minimumIntegrityScore ??
                DEFAULT_POLICY.minimumIntegrityScore
        ),
        minimumDimensionScore: normalizeScore(
            source.minimumDimensionScore ??
                DEFAULT_POLICY.minimumDimensionScore
        ),
        requireAllReports:
            source.requireAllReports ??
            DEFAULT_POLICY.requireAllReports,
        failOnCriticalDrift:
            source.failOnCriticalDrift ??
            DEFAULT_POLICY.failOnCriticalDrift,
        failOnUnresolvedReconciliation:
            source.failOnUnresolvedReconciliation ??
            DEFAULT_POLICY.failOnUnresolvedReconciliation,
        failOnInconsistency:
            source.failOnInconsistency ??
            DEFAULT_POLICY.failOnInconsistency
    });
};

const getFirstDefinedValue = (source, paths, fallback = undefined) => {
    for (const path of paths) {
        const value = path
            .split(".")
            .reduce(
                (current, segment) =>
                    current !== null &&
                    current !== undefined &&
                    Object.prototype.hasOwnProperty.call(current, segment)
                        ? current[segment]
                        : undefined,
                source
            );

        if (value !== undefined && value !== null) {
            return value;
        }
    }

    return fallback;
};

const getBooleanValue = (source, paths, fallback = false) => {
    const value = getFirstDefinedValue(source, paths, fallback);

    if (typeof value === "boolean") {
        return value;
    }

    if (typeof value === "string") {
        return value.toLowerCase() === "true";
    }

    return Boolean(value);
};

const getCountValue = (source, paths) =>
    Math.max(
        0,
        Math.trunc(
            toFiniteNumber(
                getFirstDefinedValue(source, paths, 0),
                0
            )
        )
    );

const extractScore = (report, paths, fallback = 0) =>
    normalizeScore(
        getFirstDefinedValue(report, paths, fallback)
    );

const buildBaselineDimension = report => {
    const score = extractScore(
        report,
        [
            "baselineScore",
            "score",
            "summary.score",
            "summary.baselineScore",
            "assessment.score",
            "metrics.score"
        ],
        getBooleanValue(
            report,
            [
                "valid",
                "isValid",
                "established",
                "baselineEstablished",
                "summary.valid"
            ],
            false
        )
            ? 1
            : 0
    );

    const established = getBooleanValue(
        report,
        [
            "established",
            "baselineEstablished",
            "valid",
            "isValid",
            "summary.established",
            "summary.valid"
        ],
        score > 0
    );

    return Object.freeze({
        score,
        established
    });
};

const buildDriftDimension = report => {
    const criticalDriftCount = getCountValue(
        report,
        [
            "criticalDriftCount",
            "summary.criticalDriftCount",
            "metrics.criticalDriftCount",
            "drift.criticalCount",
            "findings.criticalCount"
        ]
    );

    const unresolvedDriftCount = getCountValue(
        report,
        [
            "unresolvedDriftCount",
            "summary.unresolvedDriftCount",
            "metrics.unresolvedDriftCount",
            "drift.unresolvedCount",
            "findings.unresolvedCount"
        ]
    );

    const explicitScore = getFirstDefinedValue(
        report,
        [
            "driftScore",
            "score",
            "summary.score",
            "summary.driftScore",
            "assessment.score",
            "metrics.score"
        ]
    );

    const score =
        explicitScore === undefined
            ? clamp(
                  1 -
                      criticalDriftCount * 0.25 -
                      unresolvedDriftCount * 0.05
              )
            : extractScore(
                  report,
                  [
                      "driftScore",
                      "score",
                      "summary.score",
                      "summary.driftScore",
                      "assessment.score",
                      "metrics.score"
                  ],
                  0
              );

    return Object.freeze({
        score,
        criticalDriftCount,
        unresolvedDriftCount
    });
};

const buildReconciliationDimension = report => {
    const unresolvedItemCount = getCountValue(
        report,
        [
            "unresolvedItemCount",
            "unresolvedCount",
            "summary.unresolvedItemCount",
            "summary.unresolvedCount",
            "metrics.unresolvedCount",
            "reconciliation.unresolvedCount"
        ]
    );

    const failedItemCount = getCountValue(
        report,
        [
            "failedItemCount",
            "failedCount",
            "summary.failedItemCount",
            "summary.failedCount",
            "metrics.failedCount",
            "reconciliation.failedCount"
        ]
    );

    const explicitScore = getFirstDefinedValue(
        report,
        [
            "reconciliationScore",
            "score",
            "summary.score",
            "summary.reconciliationScore",
            "assessment.score",
            "metrics.score"
        ]
    );

    const score =
        explicitScore === undefined
            ? clamp(
                  1 -
                      failedItemCount * 0.2 -
                      unresolvedItemCount * 0.05
              )
            : extractScore(
                  report,
                  [
                      "reconciliationScore",
                      "score",
                      "summary.score",
                      "summary.reconciliationScore",
                      "assessment.score",
                      "metrics.score"
                  ],
                  0
              );

    return Object.freeze({
        score,
        unresolvedItemCount,
        failedItemCount
    });
};

const buildConsistencyDimension = report => {
    const inconsistencyCount = getCountValue(
        report,
        [
            "inconsistencyCount",
            "summary.inconsistencyCount",
            "metrics.inconsistencyCount",
            "findings.inconsistencyCount",
            "consistency.inconsistencyCount"
        ]
    );

    const criticalInconsistencyCount = getCountValue(
        report,
        [
            "criticalInconsistencyCount",
            "summary.criticalInconsistencyCount",
            "metrics.criticalInconsistencyCount",
            "findings.criticalCount",
            "consistency.criticalCount"
        ]
    );

    const explicitScore = getFirstDefinedValue(
        report,
        [
            "consistencyScore",
            "score",
            "summary.score",
            "summary.consistencyScore",
            "assessment.score",
            "metrics.score"
        ]
    );

    const score =
        explicitScore === undefined
            ? clamp(
                  1 -
                      criticalInconsistencyCount * 0.25 -
                      inconsistencyCount * 0.05
              )
            : extractScore(
                  report,
                  [
                      "consistencyScore",
                      "score",
                      "summary.score",
                      "summary.consistencyScore",
                      "assessment.score",
                      "metrics.score"
                  ],
                  0
              );

    return Object.freeze({
        score,
        inconsistencyCount,
        criticalInconsistencyCount
    });
};

const buildReportPresence = (input, requiredReports) =>
    Object.freeze(
        Object.fromEntries(
            requiredReports.map(reportName => [
                reportName,
                isObject(input[reportName])
            ])
        )
    );

const buildViolations = ({
    reportsPresent,
    dimensions,
    integrityScore,
    policy
}) => {
    const violations = [];

    const missingReports = Object.entries(reportsPresent)
        .filter(([, present]) => !present)
        .map(([reportName]) => reportName)
        .sort();

    if (policy.requireAllReports && missingReports.length > 0) {
        violations.push({
            code: "MISSING_REQUIRED_REPORTS",
            severity: "critical",
            details: Object.freeze({
                reports: Object.freeze(missingReports)
            })
        });
    }

    Object.entries(dimensions)
        .sort(([left], [right]) => left.localeCompare(right))
        .forEach(([dimension, assessment]) => {
            if (assessment.score < policy.minimumDimensionScore) {
                violations.push({
                    code: "DIMENSION_SCORE_BELOW_THRESHOLD",
                    severity: "high",
                    details: Object.freeze({
                        dimension,
                        actualScore: assessment.score,
                        requiredScore: policy.minimumDimensionScore
                    })
                });
            }
        });

    if (integrityScore < policy.minimumIntegrityScore) {
        violations.push({
            code: "INTEGRITY_SCORE_BELOW_THRESHOLD",
            severity: "critical",
            details: Object.freeze({
                actualScore: integrityScore,
                requiredScore: policy.minimumIntegrityScore
            })
        });
    }

    if (
        policy.failOnCriticalDrift &&
        dimensions.drift.criticalDriftCount > 0
    ) {
        violations.push({
            code: "CRITICAL_DRIFT_DETECTED",
            severity: "critical",
            details: Object.freeze({
                count: dimensions.drift.criticalDriftCount
            })
        });
    }

    if (
        policy.failOnUnresolvedReconciliation &&
        (
            dimensions.reconciliation.unresolvedItemCount > 0 ||
            dimensions.reconciliation.failedItemCount > 0
        )
    ) {
        violations.push({
            code: "RECONCILIATION_INCOMPLETE",
            severity: "high",
            details: Object.freeze({
                unresolvedItemCount:
                    dimensions.reconciliation.unresolvedItemCount,
                failedItemCount:
                    dimensions.reconciliation.failedItemCount
            })
        });
    }

    if (
        policy.failOnInconsistency &&
        (
            dimensions.consistency.inconsistencyCount > 0 ||
            dimensions.consistency.criticalInconsistencyCount > 0
        )
    ) {
        violations.push({
            code: "INFRASTRUCTURE_INCONSISTENCY_DETECTED",
            severity: "high",
            details: Object.freeze({
                inconsistencyCount:
                    dimensions.consistency.inconsistencyCount,
                criticalInconsistencyCount:
                    dimensions.consistency.criticalInconsistencyCount
            })
        });
    }

    return Object.freeze(
        violations
            .sort((left, right) =>
                left.code.localeCompare(right.code)
            )
            .map(violation => deepFreeze(violation))
    );
};

export class AIEnterprisePipelineInfrastructureIntegrityStage {
    static metadata = METADATA;

    static defaultConfiguration = DEFAULT_CONFIGURATION;

    static defaultPolicy = DEFAULT_POLICY;

    constructor(options = {}) {
        const normalizedOptions = isObject(options)
            ? options
            : {};

        this.configuration = normalizeConfiguration(
            normalizedOptions.configuration
        );

        this.policy = normalizePolicy(
            normalizedOptions.policy
        );

        Object.freeze(this);
    }

    execute(input = {}) {
        const normalizedInput = isObject(input)
            ? input
            : {};

        const baselineReport = isObject(
            normalizedInput.infrastructureBaselineReport
        )
            ? normalizedInput.infrastructureBaselineReport
            : {};

        const driftReport = isObject(
            normalizedInput.infrastructureDriftReport
        )
            ? normalizedInput.infrastructureDriftReport
            : {};

        const reconciliationReport = isObject(
            normalizedInput.infrastructureReconciliationReport
        )
            ? normalizedInput.infrastructureReconciliationReport
            : {};

        const consistencyReport = isObject(
            normalizedInput.infrastructureConsistencyReport
        )
            ? normalizedInput.infrastructureConsistencyReport
            : {};

        const reportsPresent = buildReportPresence(
            normalizedInput,
            this.configuration.requiredReports
        );

        const dimensions = Object.freeze({
            baseline: buildBaselineDimension(baselineReport),
            consistency: buildConsistencyDimension(
                consistencyReport
            ),
            drift: buildDriftDimension(driftReport),
            reconciliation: buildReconciliationDimension(
                reconciliationReport
            )
        });

        const integrityScore = roundScore(
            Object.entries(this.configuration.weights).reduce(
                (total, [dimension, weight]) =>
                    total +
                    (
                        dimensions[dimension]?.score ??
                        0
                    ) *
                        weight,
                0
            ),
            this.configuration.scorePrecision
        );

        const violations = buildViolations({
            reportsPresent,
            dimensions,
            integrityScore,
            policy: this.policy
        });

        const missingReports = Object.entries(reportsPresent)
            .filter(([, present]) => !present)
            .map(([reportName]) => reportName)
            .sort();

        const infrastructureIntegrityReport = deepFreeze({
            metadata: AIEnterprisePipelineInfrastructureIntegrityStage.metadata,
            status:
                violations.length === 0
                    ? "integral"
                    : "compromised",
            compliant: violations.length === 0,
            integrityScore,
            thresholds: Object.freeze({
                minimumIntegrityScore:
                    this.policy.minimumIntegrityScore,
                minimumDimensionScore:
                    this.policy.minimumDimensionScore
            }),
            reports: Object.freeze({
                present: reportsPresent,
                missing: Object.freeze(missingReports),
                complete: missingReports.length === 0
            }),
            dimensions,
            violations,
            summary: Object.freeze({
                evaluatedDimensionCount:
                    Object.keys(dimensions).length,
                violationCount: violations.length,
                criticalViolationCount: violations.filter(
                    violation =>
                        violation.severity === "critical"
                ).length,
                highViolationCount: violations.filter(
                    violation =>
                        violation.severity === "high"
                ).length
            })
        });

        return Object.freeze({
            infrastructureIntegrityReport
        });
    }
}

export default AIEnterprisePipelineInfrastructureIntegrityStage;