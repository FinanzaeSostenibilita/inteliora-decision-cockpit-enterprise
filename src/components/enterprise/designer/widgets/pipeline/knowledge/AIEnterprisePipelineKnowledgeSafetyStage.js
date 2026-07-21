/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline Knowledge Safety Stage
 *
 * Domain:
 * src/components/enterprise/designer/widgets/pipeline/knowledge/
 *
 * Architectural characteristics:
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 *
 * The stage evaluates exclusively the declarative safety posture associated
 * with Enterprise Knowledge definitions.
 *
 * It does not:
 * - access runtime state;
 * - access metrics, logs or traces;
 * - perform external calls;
 * - invoke AI systems or LLMs;
 * - perform probabilistic inference;
 * - orchestrate pipeline stages;
 * - modify input data;
 * - create automatic instances;
 * - execute automatically.
 */

const KNOWLEDGE_SAFETY_STAGE_ID =
    "inteliora.enterprise.pipeline.knowledge.safety";

const KNOWLEDGE_SAFETY_STAGE_NAME =
    "AIEnterprisePipelineKnowledgeSafetyStage";

const KNOWLEDGE_SAFETY_STAGE_VERSION = "1.0.0";

const KNOWLEDGE_SAFETY_REPORT_TYPE =
    "EnterpriseKnowledgeSafetyReport";

const KNOWLEDGE_SAFETY_DOMAIN = "knowledge";

const KNOWLEDGE_SAFETY_DIMENSIONS = Object.freeze([
    "safetyRequirements",
    "safetyClassification",
    "safetyCategories",
    "safetyTypes",
    "safetyScopes",
    "safetyOwnership",
    "safetyResponsibilities",
    "safetyAccountability",
    "safetyAuthority",
    "safetyDecisionRights",
    "safetyApprovalAuthority",
    "safetyDelegatedAuthority",
    "safetyPolicies",
    "safetyStandards",
    "safetyFrameworks",
    "safetyControls",
    "safetyPrinciples",
    "safetyObjectives",
    "safetyCriteria",
    "safetyConstraints",
    "safetyBoundaries",
    "safetyLimits",
    "safetyThresholds",
    "safetyConditions",
    "safeOperatingConditions",
    "unsafeOperatingConditions",
    "prohibitedKnowledgeUses",
    "restrictedKnowledgeUses",
    "authorizedKnowledgeUses",
    "safetyCriticalKnowledge",
    "safetySensitiveKnowledge",
    "safetyImpactClassification",
    "safetyImpactAssessment",
    "safetyHazardIdentification",
    "safetyHazardClassification",
    "safetyHazardCategories",
    "safetyHazardOwnership",
    "safetyHazardResponsibilities",
    "safetyHazardControls",
    "safetyHazardMitigations",
    "safetyHazardAcceptance",
    "safetyHazardEscalation",
    "safetyRiskIdentification",
    "safetyRiskClassification",
    "safetyRiskAssessment",
    "safetyRiskTreatment",
    "safetyRiskAcceptance",
    "safetyRiskEscalation",
    "safetyRiskControls",
    "safetyRiskMitigations",
    "harmIdentification",
    "harmClassification",
    "harmCategories",
    "harmAssessment",
    "harmPrevention",
    "harmReduction",
    "harmContainment",
    "harmRemediation",
    "harmEscalation",
    "affectedStakeholders",
    "protectedStakeholders",
    "vulnerableStakeholders",
    "stakeholderSafetyRequirements",
    "stakeholderProtectionMeasures",
    "knowledgeMisuseIdentification",
    "knowledgeMisuseClassification",
    "knowledgeMisusePrevention",
    "knowledgeMisuseDetection",
    "knowledgeMisuseContainment",
    "knowledgeMisuseRemediation",
    "knowledgeAbuseIdentification",
    "knowledgeAbuseClassification",
    "knowledgeAbusePrevention",
    "knowledgeAbuseDetection",
    "knowledgeAbuseContainment",
    "knowledgeAbuseRemediation",
    "knowledgeExposureSafety",
    "knowledgeDisclosureSafety",
    "knowledgePublicationSafety",
    "knowledgeDistributionSafety",
    "knowledgeConsumptionSafety",
    "knowledgeModificationSafety",
    "knowledgeVersioningSafety",
    "knowledgeRetentionSafety",
    "knowledgeWithdrawalSafety",
    "knowledgeDisposalSafety",
    "safetyReview",
    "safetyValidation",
    "safetyVerification",
    "safetyApproval",
    "safetyAttestation",
    "safetyAcknowledgement",
    "safetyEvidence",
    "safetyRecords",
    "safetyTraceability",
    "safetyAuditability",
    "safetyReviewability",
    "safetyExplainability",
    "safetyTransparency",
    "safetyAccountabilityEvidence",
    "humanSafetyReview",
    "humanSafetyValidation",
    "humanSafetyApproval",
    "humanSafetyIntervention",
    "humanSafetyOverride",
    "humanSafetyStopAuthority",
    "humanSafetyCorrectionAuthority",
    "humanSafetyRemediationAuthority",
    "safetyEscalationProcedures",
    "safetyEscalationCriteria",
    "safetyEscalationLevels",
    "safetyEscalationRouting",
    "safetyIncidentIdentification",
    "safetyIncidentClassification",
    "safetyIncidentReporting",
    "safetyIncidentEscalation",
    "safetyIncidentContainment",
    "safetyIncidentInvestigation",
    "safetyIncidentRemediation",
    "safetyIncidentClosure",
    "safetyExceptionManagement",
    "authorizedSafetyExceptions",
    "authorizedSafetyExemptions",
    "authorizedSafetyWaivers",
    "safetyByDesign",
    "safetyByDefault",
    "metadataSafetyProtection",
    "configurationSafetyProtection",
    "policySafetyProtection",
    "preventiveSafetyControls",
    "protectiveSafetyControls",
    "detectiveSafetyControls",
    "correctiveSafetyControls",
    "containmentSafetyControls",
    "recoverySafetyControls",
    "safetyMeasures",
    "safetyStates",
    "safetyReadiness",
    "safetyMonitoringDeclarations",
    "safetyReviewFrequency",
    "safetyReviewTriggers",
    "safetyReviewCriteria",
    "safetyReviewOutcomes",
    "missingSafetyRequirements",
    "missingSafetyControls",
    "missingSafetyOwnership",
    "missingSafetyResponsibilities",
    "missingSafetyAuthority",
    "missingSafetyProtections",
    "safetyOmissions",
    "safetyConflicts",
    "safetyInconsistencies",
    "safetyGaps"
]);

const KNOWLEDGE_SAFETY_CRITICAL_DIMENSIONS = Object.freeze([
    "safetyRequirements",
    "safetyOwnership",
    "safetyResponsibilities",
    "safetyPolicies",
    "safetyControls",
    "safetyHazardIdentification",
    "safetyRiskAssessment",
    "harmPrevention",
    "knowledgeMisusePrevention",
    "safetyValidation",
    "safetyApproval",
    "safetyEscalationProcedures",
    "safetyIncidentReporting",
    "safetyByDesign",
    "safetyByDefault"
]);

const KNOWLEDGE_SAFETY_SOURCE_NAMES = Object.freeze([
    "metadata",
    "configuration",
    "policy"
]);

const isPlainObject = (value) =>
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype;

const deepFreeze = (value) => {
    if (
        value === null ||
        typeof value !== "object" ||
        Object.isFrozen(value)
    ) {
        return value;
    }

    Object.freeze(value);

    Object.getOwnPropertyNames(value).forEach((propertyName) => {
        deepFreeze(value[propertyName]);
    });

    return value;
};

const cloneDeclarativeValue = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => cloneDeclarativeValue(item));
    }

    if (isPlainObject(value)) {
        return Object.keys(value)
            .sort()
            .reduce((result, key) => {
                result[key] = cloneDeclarativeValue(value[key]);
                return result;
            }, {});
    }

    if (
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
    ) {
        return value;
    }

    return undefined;
};

const normalizeDeclarativeSource = (source) => {
    if (!isPlainObject(source)) {
        return {};
    }

    return Object.keys(source)
        .sort()
        .reduce((result, key) => {
            const clonedValue = cloneDeclarativeValue(source[key]);

            if (clonedValue !== undefined) {
                result[key] = clonedValue;
            }

            return result;
        }, {});
};

const hasDeclarativeValue = (value) => {
    if (value === null || value === undefined) {
        return false;
    }

    if (typeof value === "string") {
        return value.trim().length > 0;
    }

    if (typeof value === "number" || typeof value === "boolean") {
        return true;
    }

    if (Array.isArray(value)) {
        return value.length > 0;
    }

    if (isPlainObject(value)) {
        return Object.keys(value).length > 0;
    }

    return false;
};

const findDimensionDeclaration = (source, dimension) => {
    if (!isPlainObject(source)) {
        return Object.freeze({
            declared: false,
            declarationPath: null,
            declarationValue: null
        });
    }

    const directCandidates = [
        dimension,
        `knowledge${dimension.charAt(0).toUpperCase()}${dimension.slice(1)}`
    ];

    for (const candidate of directCandidates) {
        if (
            Object.prototype.hasOwnProperty.call(source, candidate) &&
            hasDeclarativeValue(source[candidate])
        ) {
            return Object.freeze({
                declared: true,
                declarationPath: candidate,
                declarationValue: cloneDeclarativeValue(source[candidate])
            });
        }
    }

    const containers = [
        "knowledge",
        "safety",
        "knowledgeSafety",
        "enterpriseKnowledge",
        "enterpriseKnowledgeSafety",
        "controls",
        "requirements",
        "governance"
    ];

    for (const containerName of containers) {
        const container = source[containerName];

        if (!isPlainObject(container)) {
            continue;
        }

        for (const candidate of directCandidates) {
            if (
                Object.prototype.hasOwnProperty.call(container, candidate) &&
                hasDeclarativeValue(container[candidate])
            ) {
                return Object.freeze({
                    declared: true,
                    declarationPath: `${containerName}.${candidate}`,
                    declarationValue: cloneDeclarativeValue(
                        container[candidate]
                    )
                });
            }
        }
    }

    return Object.freeze({
        declared: false,
        declarationPath: null,
        declarationValue: null
    });
};

const evaluateDimension = ({
    dimension,
    metadata,
    configuration,
    policy
}) => {
    const metadataDeclaration = findDimensionDeclaration(
        metadata,
        dimension
    );

    const configurationDeclaration = findDimensionDeclaration(
        configuration,
        dimension
    );

    const policyDeclaration = findDimensionDeclaration(
        policy,
        dimension
    );

    const declaredSources = [];

    if (metadataDeclaration.declared) {
        declaredSources.push("metadata");
    }

    if (configurationDeclaration.declared) {
        declaredSources.push("configuration");
    }

    if (policyDeclaration.declared) {
        declaredSources.push("policy");
    }

    const declared = declaredSources.length > 0;
    const critical =
        KNOWLEDGE_SAFETY_CRITICAL_DIMENSIONS.includes(dimension);

    return deepFreeze({
        dimension,
        critical,
        declared,
        status: declared ? "declared" : "not-declared",
        declaredSources,
        declarations: {
            metadata: metadataDeclaration,
            configuration: configurationDeclaration,
            policy: policyDeclaration
        }
    });
};

const calculateSafetyStatus = ({
    criticalDeclaredCount,
    criticalDimensionCount,
    declaredDimensionCount
}) => {
    if (declaredDimensionCount === 0) {
        return "not-declared";
    }

    if (criticalDeclaredCount === 0) {
        return "critical-safety-declarations-missing";
    }

    if (criticalDeclaredCount < criticalDimensionCount) {
        return "partially-declared";
    }

    return "declared";
};

const buildSourceSummary = (dimensionEvaluations) => {
    const sourceSummary = {
        metadata: 0,
        configuration: 0,
        policy: 0
    };

    dimensionEvaluations.forEach((evaluation) => {
        KNOWLEDGE_SAFETY_SOURCE_NAMES.forEach((sourceName) => {
            if (evaluation.declaredSources.includes(sourceName)) {
                sourceSummary[sourceName] += 1;
            }
        });
    });

    return deepFreeze(sourceSummary);
};

/**
 * Evaluates exclusively declarative Enterprise Knowledge safety definitions.
 *
 * Input contract:
 * {
 *     metadata: Object,
 *     configuration: Object,
 *     policy: Object
 * }
 *
 * Output:
 * A single immutable Enterprise Knowledge Safety Report.
 */
export class AIEnterprisePipelineKnowledgeSafetyStage {
    constructor() {
        Object.defineProperties(this, {
            stageId: {
                value: KNOWLEDGE_SAFETY_STAGE_ID,
                enumerable: true,
                writable: false,
                configurable: false
            },
            stageName: {
                value: KNOWLEDGE_SAFETY_STAGE_NAME,
                enumerable: true,
                writable: false,
                configurable: false
            },
            stageVersion: {
                value: KNOWLEDGE_SAFETY_STAGE_VERSION,
                enumerable: true,
                writable: false,
                configurable: false
            },
            domain: {
                value: KNOWLEDGE_SAFETY_DOMAIN,
                enumerable: true,
                writable: false,
                configurable: false
            }
        });

        Object.freeze(this);
    }

    execute({
        metadata = {},
        configuration = {},
        policy = {}
    } = {}) {
        const normalizedMetadata =
            normalizeDeclarativeSource(metadata);

        const normalizedConfiguration =
            normalizeDeclarativeSource(configuration);

        const normalizedPolicy =
            normalizeDeclarativeSource(policy);

        const dimensionEvaluations =
            KNOWLEDGE_SAFETY_DIMENSIONS.map((dimension) =>
                evaluateDimension({
                    dimension,
                    metadata: normalizedMetadata,
                    configuration: normalizedConfiguration,
                    policy: normalizedPolicy
                })
            );

        const declaredDimensions = dimensionEvaluations
            .filter((evaluation) => evaluation.declared)
            .map((evaluation) => evaluation.dimension);

        const missingDimensions = dimensionEvaluations
            .filter((evaluation) => !evaluation.declared)
            .map((evaluation) => evaluation.dimension);

        const declaredCriticalDimensions = dimensionEvaluations
            .filter(
                (evaluation) =>
                    evaluation.critical && evaluation.declared
            )
            .map((evaluation) => evaluation.dimension);

        const missingCriticalDimensions = dimensionEvaluations
            .filter(
                (evaluation) =>
                    evaluation.critical && !evaluation.declared
            )
            .map((evaluation) => evaluation.dimension);

        const safetyStatus = calculateSafetyStatus({
            criticalDeclaredCount:
                declaredCriticalDimensions.length,
            criticalDimensionCount:
                KNOWLEDGE_SAFETY_CRITICAL_DIMENSIONS.length,
            declaredDimensionCount: declaredDimensions.length
        });

        const report = {
            reportType: KNOWLEDGE_SAFETY_REPORT_TYPE,
            stage: {
                id: this.stageId,
                name: this.stageName,
                version: this.stageVersion,
                domain: this.domain
            },
            scope: {
                domain: KNOWLEDGE_SAFETY_DOMAIN,
                evaluationType: "declarative",
                knowledgeOnly: true,
                metadataDriven: true,
                configurationDriven: true,
                policyDriven: true,
                runtimeIndependent: true,
                kernelIndependent: true
            },
            status: safetyStatus,
            summary: {
                totalDimensions:
                    KNOWLEDGE_SAFETY_DIMENSIONS.length,
                declaredDimensions: declaredDimensions.length,
                missingDimensions: missingDimensions.length,
                totalCriticalDimensions:
                    KNOWLEDGE_SAFETY_CRITICAL_DIMENSIONS.length,
                declaredCriticalDimensions:
                    declaredCriticalDimensions.length,
                missingCriticalDimensions:
                    missingCriticalDimensions.length,
                sourceDeclarations:
                    buildSourceSummary(dimensionEvaluations)
            },
            findings: {
                declaredDimensions,
                missingDimensions,
                declaredCriticalDimensions,
                missingCriticalDimensions
            },
            evaluations: dimensionEvaluations,
            input: {
                metadata: normalizedMetadata,
                configuration: normalizedConfiguration,
                policy: normalizedPolicy
            }
        };

        return deepFreeze(report);
    }
}