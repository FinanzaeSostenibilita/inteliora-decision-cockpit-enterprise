// src/components/enterprise/designer/widgets/pipeline/infrastructure/AIEnterprisePipelineInfrastructureValidationStage.js

const DEFAULT_CONFIGURATION = Object.freeze({
    enabled: true,
    strictMode: true,
    requireConsistencyReport: true,
    requireIntegrityReport: true,
    minimumConsistencyScore: 0.95,
    minimumIntegrityScore: 0.95,
    minimumValidationScore: 0.95,
    dimensionWeights: Object.freeze({
        consistency: 0.5,
        integrity: 0.5
    })
});

const DEFAULT_POLICY = Object.freeze({
    failOnMissingRequiredReport: true,
    failOnInvalidReport: true,
    failOnThresholdViolation: true,
    requireConsistentInfrastructure: true,
    requireIntegrityPreserved: true,
    requireZeroCriticalViolations: true
});

const isPlainObject = value =>
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);

const isFiniteNumber = value =>
    typeof value === "number" &&
    Number.isFinite(value);

const clamp = (value, minimum = 0, maximum = 1) =>
    Math.min(maximum, Math.max(minimum, value));

const normalizeScore = value => {
    if (!isFiniteNumber(value)) {
        return 0;
    }

    return clamp(value);
};

const normalizeBoolean = (value, fallback = false) =>
    typeof value === "boolean" ? value : fallback;

const normalizeString = (value, fallback = "") =>
    typeof value === "string" && value.trim().length > 0
        ? value.trim()
        : fallback;

const normalizeArray = value =>
    Array.isArray(value) ? value.slice() : [];

const normalizeObject = value =>
    isPlainObject(value) ? { ...value } : {};

const deepFreeze = value => {
    if (
        value === null ||
        typeof value !== "object" ||
        Object.isFrozen(value)
    ) {
        return value;
    }

    Object.keys(value).forEach(key => deepFreeze(value[key]));

    return Object.freeze(value);
};

const mergeConfiguration = configuration => {
    const candidate = normalizeObject(configuration);

    return deepFreeze({
        ...DEFAULT_CONFIGURATION,
        ...candidate,
        dimensionWeights: {
            ...DEFAULT_CONFIGURATION.dimensionWeights,
            ...normalizeObject(candidate.dimensionWeights)
        }
    });
};

const mergePolicy = policy =>
    deepFreeze({
        ...DEFAULT_POLICY,
        ...normalizeObject(policy)
    });

const resolveReport = (input, reportName) => {
    const source = normalizeObject(input);

    if (isPlainObject(source[reportName])) {
        return source[reportName];
    }

    if (
        isPlainObject(source.reports) &&
        isPlainObject(source.reports[reportName])
    ) {
        return source.reports[reportName];
    }

    if (
        isPlainObject(source.infrastructure) &&
        isPlainObject(source.infrastructure[reportName])
    ) {
        return source.infrastructure[reportName];
    }

    return null;
};

const resolveScore = (report, candidates) => {
    if (!isPlainObject(report)) {
        return 0;
    }

    for (const candidate of candidates) {
        const path = candidate.split(".");
        let currentValue = report;

        for (const segment of path) {
            if (!isPlainObject(currentValue) && !Array.isArray(currentValue)) {
                currentValue = undefined;
                break;
            }

            currentValue = currentValue[segment];
        }

        if (isFiniteNumber(currentValue)) {
            return normalizeScore(currentValue);
        }
    }

    return 0;
};

const resolveStatus = report => {
    if (!isPlainObject(report)) {
        return "missing";
    }

    const directStatus = normalizeString(report.status);

    if (directStatus) {
        return directStatus.toLowerCase();
    }

    const summaryStatus = normalizeString(
        normalizeObject(report.summary).status
    );

    if (summaryStatus) {
        return summaryStatus.toLowerCase();
    }

    return "unknown";
};

const resolveViolations = report => {
    if (!isPlainObject(report)) {
        return [];
    }

    const directViolations = normalizeArray(report.violations);
    const summaryViolations = normalizeArray(
        normalizeObject(report.summary).violations
    );

    return [...directViolations, ...summaryViolations].map(
        (violation, index) => {
            const normalizedViolation = normalizeObject(violation);

            return deepFreeze({
                id: normalizeString(
                    normalizedViolation.id,
                    `violation-${index + 1}`
                ),
                code: normalizeString(
                    normalizedViolation.code,
                    "UNSPECIFIED_VIOLATION"
                ),
                severity: normalizeString(
                    normalizedViolation.severity,
                    "unknown"
                ).toLowerCase(),
                message: normalizeString(
                    normalizedViolation.message,
                    "Unspecified infrastructure violation."
                ),
                source: normalizeString(
                    normalizedViolation.source,
                    "infrastructure"
                )
            });
        }
    );
};

const normalizeWeight = value =>
    isFiniteNumber(value) && value >= 0 ? value : 0;

const calculateWeightedScore = (dimensions, weights) => {
    const normalizedWeights = dimensions.map(dimension =>
        normalizeWeight(weights[dimension.id])
    );

    const totalWeight = normalizedWeights.reduce(
        (total, weight) => total + weight,
        0
    );

    if (totalWeight === 0) {
        return 0;
    }

    const weightedScore = dimensions.reduce(
        (total, dimension, index) =>
            total + dimension.score * normalizedWeights[index],
        0
    );

    return normalizeScore(weightedScore / totalWeight);
};

const buildDimension = ({
    id,
    report,
    score,
    threshold,
    required,
    validStatuses
}) => {
    const available = isPlainObject(report);
    const status = resolveStatus(report);
    const thresholdSatisfied = score >= threshold;
    const statusSatisfied =
        available &&
        (
            validStatuses.length === 0 ||
            validStatuses.includes(status)
        );

    return deepFreeze({
        id,
        required,
        available,
        status,
        score,
        threshold,
        thresholdSatisfied,
        statusSatisfied,
        valid: available && thresholdSatisfied && statusSatisfied
    });
};

const buildValidationViolations = ({
    dimensions,
    upstreamViolations,
    configuration,
    policy
}) => {
    const missingReportViolations = dimensions
        .filter(dimension => dimension.required && !dimension.available)
        .map(dimension =>
            deepFreeze({
                id: `validation-${dimension.id}-report-missing`,
                code: "REQUIRED_INFRASTRUCTURE_REPORT_MISSING",
                severity: policy.failOnMissingRequiredReport
                    ? "critical"
                    : "warning",
                message:
                    `Required infrastructure ${dimension.id} report is missing.`,
                source: dimension.id
            })
        );

    const invalidReportViolations = dimensions
        .filter(
            dimension =>
                dimension.available &&
                !dimension.statusSatisfied
        )
        .map(dimension =>
            deepFreeze({
                id: `validation-${dimension.id}-report-invalid`,
                code: "INFRASTRUCTURE_REPORT_INVALID",
                severity: policy.failOnInvalidReport
                    ? "critical"
                    : "warning",
                message:
                    `Infrastructure ${dimension.id} report has an invalid status.`,
                source: dimension.id
            })
        );

    const thresholdViolations = dimensions
        .filter(
            dimension =>
                dimension.available &&
                !dimension.thresholdSatisfied
        )
        .map(dimension =>
            deepFreeze({
                id: `validation-${dimension.id}-threshold`,
                code: "INFRASTRUCTURE_VALIDATION_THRESHOLD_VIOLATION",
                severity: policy.failOnThresholdViolation
                    ? "critical"
                    : "warning",
                message:
                    `Infrastructure ${dimension.id} score is below the configured threshold.`,
                source: dimension.id
            })
        );

    const criticalUpstreamViolations = policy.requireZeroCriticalViolations
        ? upstreamViolations
            .filter(violation => violation.severity === "critical")
            .map((violation, index) =>
                deepFreeze({
                    id: `validation-upstream-critical-${index + 1}`,
                    code: "CRITICAL_UPSTREAM_INFRASTRUCTURE_VIOLATION",
                    severity: "critical",
                    message: violation.message,
                    source: violation.source
                })
            )
        : [];

    const disabledViolation = configuration.enabled
        ? []
        : [
            deepFreeze({
                id: "validation-stage-disabled",
                code: "INFRASTRUCTURE_VALIDATION_DISABLED",
                severity: "warning",
                message:
                    "Infrastructure validation is disabled by configuration.",
                source: "validation"
            })
        ];

    return deepFreeze([
        ...missingReportViolations,
        ...invalidReportViolations,
        ...thresholdViolations,
        ...criticalUpstreamViolations,
        ...disabledViolation
    ]);
};

const determineValidationStatus = ({
    enabled,
    dimensions,
    validationScore,
    violations,
    configuration
}) => {
    if (!enabled) {
        return "disabled";
    }

    const hasCriticalViolation = violations.some(
        violation => violation.severity === "critical"
    );

    const allRequiredDimensionsValid = dimensions
        .filter(dimension => dimension.required)
        .every(dimension => dimension.valid);

    if (
        hasCriticalViolation ||
        !allRequiredDimensionsValid ||
        validationScore < configuration.minimumValidationScore
    ) {
        return "failed";
    }

    const hasWarning = violations.some(
        violation => violation.severity === "warning"
    );

    return hasWarning ? "validated-with-warnings" : "validated";
};

export default class AIEnterprisePipelineInfrastructureValidationStage {
    static get stageName() {
        return "AIEnterprisePipelineInfrastructureValidationStage";
    }

    static get reportName() {
        return "infrastructureValidationReport";
    }

    static execute(input = {}, options = {}) {
        const normalizedOptions = normalizeObject(options);

        const configuration = mergeConfiguration(
            normalizedOptions.configuration
        );

        const policy = mergePolicy(normalizedOptions.policy);

        const consistencyReport = resolveReport(
            input,
            "infrastructureConsistencyReport"
        );

        const integrityReport = resolveReport(
            input,
            "infrastructureIntegrityReport"
        );

        const consistencyScore = resolveScore(consistencyReport, [
            "consistencyScore",
            "score",
            "summary.consistencyScore",
            "summary.score",
            "metrics.consistencyScore",
            "metrics.score"
        ]);

        const integrityScore = resolveScore(integrityReport, [
            "integrityScore",
            "score",
            "summary.integrityScore",
            "summary.score",
            "metrics.integrityScore",
            "metrics.score"
        ]);

        const dimensions = deepFreeze([
            buildDimension({
                id: "consistency",
                report: consistencyReport,
                score: consistencyScore,
                threshold: normalizeScore(
                    configuration.minimumConsistencyScore
                ),
                required: normalizeBoolean(
                    configuration.requireConsistencyReport,
                    true
                ),
                validStatuses: [
                    "consistent",
                    "validated",
                    "compliant",
                    "healthy",
                    "passed"
                ]
            }),
            buildDimension({
                id: "integrity",
                report: integrityReport,
                score: integrityScore,
                threshold: normalizeScore(
                    configuration.minimumIntegrityScore
                ),
                required: normalizeBoolean(
                    configuration.requireIntegrityReport,
                    true
                ),
                validStatuses: [
                    "intact",
                    "integrity-preserved",
                    "validated",
                    "compliant",
                    "healthy",
                    "passed"
                ]
            })
        ]);

        const validationScore = calculateWeightedScore(
            dimensions,
            configuration.dimensionWeights
        );

        const upstreamViolations = deepFreeze([
            ...resolveViolations(consistencyReport),
            ...resolveViolations(integrityReport)
        ]);

        const violations = buildValidationViolations({
            dimensions,
            upstreamViolations,
            configuration,
            policy
        });

        const status = determineValidationStatus({
            enabled: configuration.enabled,
            dimensions,
            validationScore,
            violations,
            configuration
        });

        const criticalViolationCount = violations.filter(
            violation => violation.severity === "critical"
        ).length;

        const warningViolationCount = violations.filter(
            violation => violation.severity === "warning"
        ).length;

        const infrastructureValidationReport = {
            reportType: "infrastructure-validation",
            reportName:
                AIEnterprisePipelineInfrastructureValidationStage.reportName,
            stage:
                AIEnterprisePipelineInfrastructureValidationStage.stageName,
            version: "1.0.0",
            status,
            valid: status === "validated",
            validationScore,
            threshold: normalizeScore(
                configuration.minimumValidationScore
            ),
            dimensions,
            violations,
            summary: {
                totalDimensions: dimensions.length,
                validDimensions: dimensions.filter(
                    dimension => dimension.valid
                ).length,
                invalidDimensions: dimensions.filter(
                    dimension => !dimension.valid
                ).length,
                totalViolations: violations.length,
                criticalViolations: criticalViolationCount,
                warningViolations: warningViolationCount,
                upstreamViolations: upstreamViolations.length,
                strictMode: configuration.strictMode
            },
            metadata: {
                domain: "infrastructure",
                category: "validation",
                deterministic: true,
                immutable: true,
                sideEffectFree: true,
                metadataDriven: true,
                configurationDriven: true,
                policyDriven: true,
                kernelIndependent: true,
                consumedReports: [
                    "infrastructureConsistencyReport",
                    "infrastructureIntegrityReport"
                ]
            },
            configuration,
            policy
        };

        return deepFreeze({
            infrastructureValidationReport
        });
    }
}