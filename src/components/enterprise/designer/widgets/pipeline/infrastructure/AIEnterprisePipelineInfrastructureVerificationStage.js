/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Infrastructure Pipeline Stage:
 * AIEnterprisePipelineInfrastructureVerificationStage
 *
 * Responsibility:
 * Performs deterministic verification of completed Infrastructure validation
 * outputs against explicitly supplied verification metadata, configuration,
 * and policies.
 *
 * Architectural constraints:
 * - Infrastructure-only
 * - Immutable
 * - Deterministic
 * - Side-effect free
 * - Metadata-driven
 * - Configuration-driven
 * - Policy-driven
 * - Kernel-independent
 */

const STAGE_NAME = "AIEnterprisePipelineInfrastructureVerificationStage";
const STAGE_VERSION = "1.0.0";
const REPORT_TYPE = "enterprise.infrastructure.verification.report";

const DEFAULT_CONFIGURATION = Object.freeze({
    requireValidationReport: true,
    requireValidationSuccess: true,
    requireEvidence: false,
    failOnMissingRequiredField: true,
    failOnPolicyViolation: true
});

const DEFAULT_POLICIES = Object.freeze({
    requiredValidationFields: Object.freeze([
        "stage",
        "status"
    ]),
    acceptedValidationStatuses: Object.freeze([
        "valid",
        "validated",
        "success",
        "passed",
        "compliant"
    ]),
    requiredEvidenceTypes: Object.freeze([]),
    verificationRules: Object.freeze([])
});

function isPlainObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

function cloneValue(value) {
    if (Array.isArray(value)) {
        return value.map(cloneValue);
    }

    if (isPlainObject(value)) {
        return Object.keys(value).reduce((result, key) => {
            result[key] = cloneValue(value[key]);
            return result;
        }, {});
    }

    return value;
}

function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) {
        return value;
    }

    Object.getOwnPropertyNames(value).forEach((property) => {
        deepFreeze(value[property]);
    });

    return Object.freeze(value);
}

function normalizeObject(value) {
    return isPlainObject(value) ? cloneValue(value) : {};
}

function normalizeArray(value) {
    return Array.isArray(value) ? value.map(cloneValue) : [];
}

function normalizeString(value) {
    return typeof value === "string" ? value.trim() : "";
}

function normalizeStatus(value) {
    return normalizeString(value).toLowerCase();
}

function getPath(source, path) {
    if (!isPlainObject(source) || typeof path !== "string" || !path.trim()) {
        return undefined;
    }

    return path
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
}

function hasValue(value) {
    return (
        value !== undefined &&
        value !== null &&
        value !== ""
    );
}

function evaluateOperator(actual, operator, expected) {
    switch (operator) {
        case "exists":
            return hasValue(actual);

        case "notExists":
            return !hasValue(actual);

        case "equals":
            return actual === expected;

        case "notEquals":
            return actual !== expected;

        case "includes":
            return Array.isArray(actual)
                ? actual.includes(expected)
                : typeof actual === "string"
                    ? actual.includes(String(expected))
                    : false;

        case "in":
            return Array.isArray(expected) && expected.includes(actual);

        case "notIn":
            return Array.isArray(expected) && !expected.includes(actual);

        case "greaterThan":
            return (
                typeof actual === "number" &&
                typeof expected === "number" &&
                actual > expected
            );

        case "greaterThanOrEqual":
            return (
                typeof actual === "number" &&
                typeof expected === "number" &&
                actual >= expected
            );

        case "lessThan":
            return (
                typeof actual === "number" &&
                typeof expected === "number" &&
                actual < expected
            );

        case "lessThanOrEqual":
            return (
                typeof actual === "number" &&
                typeof expected === "number" &&
                actual <= expected
            );

        default:
            return false;
    }
}

function createFinding({
    code,
    severity,
    message,
    path = null,
    expected = null,
    actual = null,
    policyId = null
}) {
    return deepFreeze({
        code,
        severity,
        message,
        path,
        expected: cloneValue(expected),
        actual: cloneValue(actual),
        policyId
    });
}

export class AIEnterprisePipelineInfrastructureVerificationStage {
    static get stageName() {
        return STAGE_NAME;
    }

    static get version() {
        return STAGE_VERSION;
    }

    static execute(input = {}) {
        const normalizedInput = normalizeObject(input);

        const validationReport = isPlainObject(normalizedInput.validationReport)
            ? cloneValue(normalizedInput.validationReport)
            : null;

        const metadata = normalizeObject(normalizedInput.metadata);

        const configuration = {
            ...DEFAULT_CONFIGURATION,
            ...normalizeObject(normalizedInput.configuration)
        };

        const suppliedPolicies = normalizeObject(normalizedInput.policies);

        const policies = {
            ...DEFAULT_POLICIES,
            ...suppliedPolicies,
            requiredValidationFields:
                Array.isArray(suppliedPolicies.requiredValidationFields)
                    ? normalizeArray(suppliedPolicies.requiredValidationFields)
                    : [...DEFAULT_POLICIES.requiredValidationFields],
            acceptedValidationStatuses:
                Array.isArray(suppliedPolicies.acceptedValidationStatuses)
                    ? normalizeArray(
                        suppliedPolicies.acceptedValidationStatuses
                    ).map(normalizeStatus)
                    : [...DEFAULT_POLICIES.acceptedValidationStatuses],
            requiredEvidenceTypes:
                Array.isArray(suppliedPolicies.requiredEvidenceTypes)
                    ? normalizeArray(suppliedPolicies.requiredEvidenceTypes)
                    : [...DEFAULT_POLICIES.requiredEvidenceTypes],
            verificationRules:
                Array.isArray(suppliedPolicies.verificationRules)
                    ? normalizeArray(suppliedPolicies.verificationRules)
                    : [...DEFAULT_POLICIES.verificationRules]
        };

        const findings = [];

        if (
            configuration.requireValidationReport &&
            !validationReport
        ) {
            findings.push(
                createFinding({
                    code: "VERIFICATION_VALIDATION_REPORT_MISSING",
                    severity: "error",
                    message:
                        "The required Infrastructure validation report is missing.",
                    path: "validationReport",
                    expected: "object",
                    actual: validationReport
                })
            );
        }

        if (validationReport) {
            policies.requiredValidationFields.forEach((fieldPath) => {
                const actualValue = getPath(validationReport, fieldPath);

                if (!hasValue(actualValue)) {
                    findings.push(
                        createFinding({
                            code: "VERIFICATION_REQUIRED_FIELD_MISSING",
                            severity:
                                configuration.failOnMissingRequiredField
                                    ? "error"
                                    : "warning",
                            message:
                                `Required validation field "${fieldPath}" is missing.`,
                            path: fieldPath,
                            expected: "defined value",
                            actual: actualValue
                        })
                    );
                }
            });

            if (configuration.requireValidationSuccess) {
                const validationStatus = normalizeStatus(
                    validationReport.status
                );

                if (
                    !policies.acceptedValidationStatuses.includes(
                        validationStatus
                    )
                ) {
                    findings.push(
                        createFinding({
                            code: "VERIFICATION_VALIDATION_STATUS_REJECTED",
                            severity: "error",
                            message:
                                `Validation status "${validationStatus || "undefined"}" is not accepted.`,
                            path: "validationReport.status",
                            expected: policies.acceptedValidationStatuses,
                            actual: validationReport.status
                        })
                    );
                }
            }

            const evidence = Array.isArray(validationReport.evidence)
                ? validationReport.evidence
                : [];

            if (
                configuration.requireEvidence &&
                evidence.length === 0
            ) {
                findings.push(
                    createFinding({
                        code: "VERIFICATION_EVIDENCE_MISSING",
                        severity: "error",
                        message:
                            "Verification requires validation evidence, but none was provided.",
                        path: "validationReport.evidence",
                        expected: "non-empty array",
                        actual: evidence
                    })
                );
            }

            policies.requiredEvidenceTypes.forEach((requiredType) => {
                const evidenceExists = evidence.some(
                    (item) =>
                        isPlainObject(item) &&
                        item.type === requiredType
                );

                if (!evidenceExists) {
                    findings.push(
                        createFinding({
                            code: "VERIFICATION_REQUIRED_EVIDENCE_MISSING",
                            severity: "error",
                            message:
                                `Required evidence type "${requiredType}" is missing.`,
                            path: "validationReport.evidence",
                            expected: requiredType,
                            actual: evidence.map((item) =>
                                isPlainObject(item) ? item.type : null
                            )
                        })
                    );
                }
            });

            policies.verificationRules.forEach((rule, index) => {
                if (!isPlainObject(rule) || rule.enabled === false) {
                    return;
                }

                const ruleId =
                    normalizeString(rule.id) ||
                    `verification-rule-${index + 1}`;

                const path = normalizeString(rule.path);
                const operator =
                    normalizeString(rule.operator) || "equals";
                const actual = getPath(validationReport, path);
                const passed = evaluateOperator(
                    actual,
                    operator,
                    rule.expected
                );

                if (!passed) {
                    findings.push(
                        createFinding({
                            code:
                                normalizeString(rule.code) ||
                                "VERIFICATION_POLICY_RULE_FAILED",
                            severity:
                                normalizeString(rule.severity) ||
                                (
                                    configuration.failOnPolicyViolation
                                        ? "error"
                                        : "warning"
                                ),
                            message:
                                normalizeString(rule.message) ||
                                `Verification rule "${ruleId}" failed.`,
                            path,
                            expected: rule.expected,
                            actual,
                            policyId: ruleId
                        })
                    );
                }
            });
        }

        const errors = findings.filter(
            (finding) => finding.severity === "error"
        );

        const warnings = findings.filter(
            (finding) => finding.severity === "warning"
        );

        const verified = errors.length === 0;

        return deepFreeze({
            reportType: REPORT_TYPE,
            stage: STAGE_NAME,
            version: STAGE_VERSION,
            status: verified ? "verified" : "not_verified",
            verified,
            metadata,
            configuration: cloneValue(configuration),
            policies: cloneValue(policies),
            source: {
                validationStage:
                    validationReport?.stage || null,
                validationStatus:
                    validationReport?.status || null,
                validationVersion:
                    validationReport?.version || null
            },
            summary: {
                totalFindings: findings.length,
                errors: errors.length,
                warnings: warnings.length,
                rulesEvaluated:
                    policies.verificationRules.filter(
                        (rule) =>
                            isPlainObject(rule) &&
                            rule.enabled !== false
                    ).length,
                requiredFieldsEvaluated:
                    policies.requiredValidationFields.length,
                requiredEvidenceTypesEvaluated:
                    policies.requiredEvidenceTypes.length
            },
            findings
        });
    }
}

export default AIEnterprisePipelineInfrastructureVerificationStage;