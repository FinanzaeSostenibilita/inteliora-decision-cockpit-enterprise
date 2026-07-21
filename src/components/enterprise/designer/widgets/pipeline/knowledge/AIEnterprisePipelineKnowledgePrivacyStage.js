/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Pipeline
 * Privacy Stage
 *
 * This stage performs an exclusively declarative privacy assessment of
 * Enterprise Knowledge definitions.
 *
 * Architectural properties:
 *
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 * - runtime-independent
 *
 * The stage does not:
 *
 * - access the Enterprise Kernel;
 * - import or orchestrate other pipeline domains;
 * - execute network requests;
 * - invoke AI systems or language models;
 * - inspect runtime state, logs, traces or metrics;
 * - generate timestamps or non-deterministic values;
 * - modify the supplied declarative definitions;
 * - execute automatically.
 */

const STAGE_ID = "enterprise.pipeline.knowledge.privacy";

const STAGE_NAME = "AIEnterprisePipelineKnowledgePrivacyStage";

const STAGE_DOMAIN = "knowledge";

const STAGE_CAPABILITY = "privacy";

const REPORT_TYPE = "EnterpriseKnowledgePrivacyReport";

const REPORT_VERSION = "1.0.0";

const PRIVACY_REQUIREMENT_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: "privacy-requirements-identification",
        category: "requirements",
        label: "Knowledge privacy requirements identification",
        paths: Object.freeze([
            "privacy.requirements",
            "privacy.privacyRequirements",
            "knowledgePrivacy.requirements",
            "requirements.privacy"
        ])
    }),
    Object.freeze({
        id: "privacy-classification",
        category: "classification",
        label: "Privacy classification",
        paths: Object.freeze([
            "privacy.classification",
            "privacy.privacyClassification",
            "knowledgePrivacy.classification"
        ])
    }),
    Object.freeze({
        id: "privacy-categories",
        category: "classification",
        label: "Privacy categories",
        paths: Object.freeze([
            "privacy.categories",
            "privacy.privacyCategories",
            "knowledgePrivacy.categories"
        ])
    }),
    Object.freeze({
        id: "privacy-types",
        category: "classification",
        label: "Privacy types",
        paths: Object.freeze([
            "privacy.types",
            "privacy.privacyTypes",
            "knowledgePrivacy.types"
        ])
    }),
    Object.freeze({
        id: "privacy-scopes",
        category: "scope",
        label: "Privacy scopes",
        paths: Object.freeze([
            "privacy.scopes",
            "privacy.scope",
            "privacy.privacyScopes",
            "knowledgePrivacy.scopes"
        ])
    }),
    Object.freeze({
        id: "privacy-ownership",
        category: "accountability",
        label: "Privacy ownership",
        paths: Object.freeze([
            "privacy.ownership",
            "privacy.owner",
            "privacy.privacyOwnership",
            "knowledgePrivacy.ownership"
        ])
    }),
    Object.freeze({
        id: "privacy-responsibilities",
        category: "accountability",
        label: "Privacy responsibilities",
        paths: Object.freeze([
            "privacy.responsibilities",
            "privacy.privacyResponsibilities",
            "knowledgePrivacy.responsibilities"
        ])
    }),
    Object.freeze({
        id: "privacy-accountability",
        category: "accountability",
        label: "Privacy accountability",
        paths: Object.freeze([
            "privacy.accountability",
            "privacy.privacyAccountability",
            "knowledgePrivacy.accountability"
        ])
    }),
    Object.freeze({
        id: "privacy-authority",
        category: "accountability",
        label: "Privacy authority",
        paths: Object.freeze([
            "privacy.authority",
            "privacy.privacyAuthority",
            "knowledgePrivacy.authority"
        ])
    }),
    Object.freeze({
        id: "applicable-privacy-policies",
        category: "governance",
        label: "Applicable privacy policies",
        paths: Object.freeze([
            "privacy.applicablePolicies",
            "privacy.policies",
            "privacy.privacyPolicies",
            "knowledgePrivacy.policies"
        ])
    }),
    Object.freeze({
        id: "applicable-privacy-standards",
        category: "governance",
        label: "Applicable privacy standards",
        paths: Object.freeze([
            "privacy.applicableStandards",
            "privacy.standards",
            "privacy.privacyStandards",
            "knowledgePrivacy.standards"
        ])
    }),
    Object.freeze({
        id: "applicable-privacy-frameworks",
        category: "governance",
        label: "Applicable privacy frameworks",
        paths: Object.freeze([
            "privacy.applicableFrameworks",
            "privacy.frameworks",
            "privacy.privacyFrameworks",
            "knowledgePrivacy.frameworks"
        ])
    }),
    Object.freeze({
        id: "applicable-privacy-controls",
        category: "controls",
        label: "Applicable privacy controls",
        paths: Object.freeze([
            "privacy.applicableControls",
            "privacy.controls",
            "privacy.privacyControls",
            "knowledgePrivacy.controls"
        ])
    }),
    Object.freeze({
        id: "privacy-objectives",
        category: "governance",
        label: "Privacy objectives",
        paths: Object.freeze([
            "privacy.objectives",
            "privacy.privacyObjectives",
            "knowledgePrivacy.objectives"
        ])
    }),
    Object.freeze({
        id: "privacy-criteria",
        category: "governance",
        label: "Privacy criteria",
        paths: Object.freeze([
            "privacy.criteria",
            "privacy.privacyCriteria",
            "knowledgePrivacy.criteria"
        ])
    }),
    Object.freeze({
        id: "privacy-constraints",
        category: "governance",
        label: "Privacy constraints",
        paths: Object.freeze([
            "privacy.constraints",
            "privacy.privacyConstraints",
            "knowledgePrivacy.constraints"
        ])
    }),
    Object.freeze({
        id: "declared-data-categories",
        category: "data",
        label: "Declared data categories",
        paths: Object.freeze([
            "privacy.dataCategories",
            "privacy.declaredDataCategories",
            "data.categories",
            "knowledgePrivacy.dataCategories"
        ])
    }),
    Object.freeze({
        id: "declared-data-subject-categories",
        category: "data-subjects",
        label: "Declared data subject categories",
        paths: Object.freeze([
            "privacy.dataSubjectCategories",
            "privacy.subjectCategories",
            "privacy.declaredDataSubjectCategories",
            "knowledgePrivacy.dataSubjectCategories"
        ])
    }),
    Object.freeze({
        id: "declared-purposes",
        category: "processing",
        label: "Declared processing purposes",
        paths: Object.freeze([
            "privacy.purposes",
            "privacy.processingPurposes",
            "privacy.declaredPurposes",
            "knowledgePrivacy.purposes"
        ])
    }),
    Object.freeze({
        id: "declared-legal-bases",
        category: "processing",
        label: "Declared legal bases",
        paths: Object.freeze([
            "privacy.legalBases",
            "privacy.lawfulBases",
            "privacy.declaredLegalBases",
            "knowledgePrivacy.legalBases"
        ])
    }),
    Object.freeze({
        id: "data-minimization",
        category: "principles",
        label: "Data minimization principles",
        paths: Object.freeze([
            "privacy.dataMinimization",
            "privacy.minimization",
            "privacy.principles.dataMinimization",
            "knowledgePrivacy.dataMinimization"
        ])
    }),
    Object.freeze({
        id: "purpose-limitation",
        category: "principles",
        label: "Purpose limitation",
        paths: Object.freeze([
            "privacy.purposeLimitation",
            "privacy.principles.purposeLimitation",
            "knowledgePrivacy.purposeLimitation"
        ])
    }),
    Object.freeze({
        id: "storage-limitation",
        category: "principles",
        label: "Storage limitation",
        paths: Object.freeze([
            "privacy.storageLimitation",
            "privacy.retentionLimitation",
            "privacy.principles.storageLimitation",
            "knowledgePrivacy.storageLimitation"
        ])
    }),
    Object.freeze({
        id: "declarative-accuracy",
        category: "principles",
        label: "Declarative accuracy",
        paths: Object.freeze([
            "privacy.accuracy",
            "privacy.declarativeAccuracy",
            "privacy.principles.accuracy",
            "knowledgePrivacy.accuracy"
        ])
    }),
    Object.freeze({
        id: "privacy-transparency",
        category: "transparency",
        label: "Privacy transparency",
        paths: Object.freeze([
            "privacy.transparency",
            "privacy.privacyTransparency",
            "knowledgePrivacy.transparency"
        ])
    }),
    Object.freeze({
        id: "data-subject-rights",
        category: "rights",
        label: "Data subject rights",
        paths: Object.freeze([
            "privacy.dataSubjectRights",
            "privacy.subjectRights",
            "privacy.rights",
            "knowledgePrivacy.dataSubjectRights"
        ])
    }),
    Object.freeze({
        id: "declared-consent",
        category: "consent",
        label: "Declared consent",
        paths: Object.freeze([
            "privacy.consent",
            "privacy.declaredConsent",
            "knowledgePrivacy.consent"
        ])
    }),
    Object.freeze({
        id: "consent-withdrawal",
        category: "consent",
        label: "Consent withdrawal",
        paths: Object.freeze([
            "privacy.consentWithdrawal",
            "privacy.withdrawalOfConsent",
            "privacy.consent.withdrawal",
            "knowledgePrivacy.consentWithdrawal"
        ])
    }),
    Object.freeze({
        id: "privacy-preferences",
        category: "preferences",
        label: "Privacy preferences",
        paths: Object.freeze([
            "privacy.preferences",
            "privacy.privacyPreferences",
            "knowledgePrivacy.preferences"
        ])
    }),
    Object.freeze({
        id: "processing-restrictions",
        category: "processing",
        label: "Processing restrictions",
        paths: Object.freeze([
            "privacy.processingRestrictions",
            "privacy.restrictions",
            "knowledgePrivacy.processingRestrictions"
        ])
    }),
    Object.freeze({
        id: "declared-transfers",
        category: "transfers",
        label: "Declared data transfers",
        paths: Object.freeze([
            "privacy.transfers",
            "privacy.dataTransfers",
            "privacy.declaredTransfers",
            "knowledgePrivacy.transfers"
        ])
    }),
    Object.freeze({
        id: "declared-sharing",
        category: "sharing",
        label: "Declared data sharing",
        paths: Object.freeze([
            "privacy.sharing",
            "privacy.dataSharing",
            "privacy.declaredSharing",
            "knowledgePrivacy.sharing"
        ])
    }),
    Object.freeze({
        id: "declared-retention",
        category: "lifecycle",
        label: "Declared retention",
        paths: Object.freeze([
            "privacy.retention",
            "privacy.retentionRules",
            "privacy.declaredRetention",
            "knowledgePrivacy.retention"
        ])
    }),
    Object.freeze({
        id: "declared-deletion",
        category: "lifecycle",
        label: "Declared deletion",
        paths: Object.freeze([
            "privacy.deletion",
            "privacy.deletionRules",
            "privacy.declaredDeletion",
            "knowledgePrivacy.deletion"
        ])
    }),
    Object.freeze({
        id: "declared-anonymization",
        category: "protection",
        label: "Declared anonymization",
        paths: Object.freeze([
            "privacy.anonymization",
            "privacy.anonymisation",
            "privacy.declaredAnonymization",
            "knowledgePrivacy.anonymization"
        ])
    }),
    Object.freeze({
        id: "declared-pseudonymization",
        category: "protection",
        label: "Declared pseudonymization",
        paths: Object.freeze([
            "privacy.pseudonymization",
            "privacy.pseudonymisation",
            "privacy.declaredPseudonymization",
            "knowledgePrivacy.pseudonymization"
        ])
    }),
    Object.freeze({
        id: "metadata-protection",
        category: "protection",
        label: "Metadata protection",
        paths: Object.freeze([
            "privacy.protection.metadata",
            "privacy.metadataProtection",
            "protection.metadata.privacy",
            "knowledgePrivacy.metadataProtection"
        ])
    }),
    Object.freeze({
        id: "configuration-protection",
        category: "protection",
        label: "Configuration protection",
        paths: Object.freeze([
            "privacy.protection.configuration",
            "privacy.configurationProtection",
            "protection.configuration.privacy",
            "knowledgePrivacy.configurationProtection"
        ])
    }),
    Object.freeze({
        id: "policy-protection",
        category: "protection",
        label: "Policy protection",
        paths: Object.freeze([
            "privacy.protection.policy",
            "privacy.policyProtection",
            "protection.policy.privacy",
            "knowledgePrivacy.policyProtection"
        ])
    }),
    Object.freeze({
        id: "privacy-by-design",
        category: "design",
        label: "Declarative privacy by design",
        paths: Object.freeze([
            "privacy.byDesign",
            "privacy.privacyByDesign",
            "privacy.design.byDesign",
            "knowledgePrivacy.privacyByDesign"
        ])
    }),
    Object.freeze({
        id: "privacy-by-default",
        category: "design",
        label: "Declarative privacy by default",
        paths: Object.freeze([
            "privacy.byDefault",
            "privacy.privacyByDefault",
            "privacy.design.byDefault",
            "knowledgePrivacy.privacyByDefault"
        ])
    }),
    Object.freeze({
        id: "preventive-privacy-controls",
        category: "controls",
        label: "Preventive privacy controls",
        paths: Object.freeze([
            "privacy.controls.preventive",
            "privacy.preventiveControls",
            "knowledgePrivacy.controls.preventive"
        ])
    }),
    Object.freeze({
        id: "protective-privacy-controls",
        category: "controls",
        label: "Protective privacy controls",
        paths: Object.freeze([
            "privacy.controls.protective",
            "privacy.protectiveControls",
            "knowledgePrivacy.controls.protective"
        ])
    }),
    Object.freeze({
        id: "declarative-detective-privacy-controls",
        category: "controls",
        label: "Declarative detective privacy controls",
        paths: Object.freeze([
            "privacy.controls.detective",
            "privacy.detectiveControls",
            "knowledgePrivacy.controls.detective"
        ])
    }),
    Object.freeze({
        id: "declarative-corrective-privacy-controls",
        category: "controls",
        label: "Declarative corrective privacy controls",
        paths: Object.freeze([
            "privacy.controls.corrective",
            "privacy.correctiveControls",
            "knowledgePrivacy.controls.corrective"
        ])
    }),
    Object.freeze({
        id: "privacy-measures",
        category: "measures",
        label: "Privacy measures",
        paths: Object.freeze([
            "privacy.measures",
            "privacy.privacyMeasures",
            "knowledgePrivacy.measures"
        ])
    }),
    Object.freeze({
        id: "authorized-privacy-exceptions",
        category: "exceptions",
        label: "Authorized privacy exceptions",
        paths: Object.freeze([
            "privacy.exceptions",
            "privacy.authorizedExceptions",
            "knowledgePrivacy.exceptions"
        ])
    }),
    Object.freeze({
        id: "authorized-privacy-exemptions",
        category: "exceptions",
        label: "Authorized privacy exemptions",
        paths: Object.freeze([
            "privacy.exemptions",
            "privacy.authorizedExemptions",
            "knowledgePrivacy.exemptions"
        ])
    }),
    Object.freeze({
        id: "authorized-privacy-derogations",
        category: "exceptions",
        label: "Authorized privacy derogations",
        paths: Object.freeze([
            "privacy.derogations",
            "privacy.authorizedDerogations",
            "knowledgePrivacy.derogations"
        ])
    }),
    Object.freeze({
        id: "privacy-states",
        category: "status",
        label: "Privacy states",
        paths: Object.freeze([
            "privacy.states",
            "privacy.status",
            "privacy.privacyStates",
            "knowledgePrivacy.states"
        ])
    })
]);

const DECLARED_ISSUE_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: "missing-privacy-requirements",
        category: "missing-requirements",
        label: "Missing privacy requirements",
        paths: Object.freeze([
            "privacy.missingRequirements",
            "privacy.gaps.missingRequirements",
            "knowledgePrivacy.missingRequirements"
        ])
    }),
    Object.freeze({
        id: "missing-privacy-controls",
        category: "missing-controls",
        label: "Missing privacy controls",
        paths: Object.freeze([
            "privacy.missingControls",
            "privacy.gaps.missingControls",
            "knowledgePrivacy.missingControls"
        ])
    }),
    Object.freeze({
        id: "missing-privacy-ownership",
        category: "missing-ownership",
        label: "Missing privacy ownership",
        paths: Object.freeze([
            "privacy.missingOwnership",
            "privacy.gaps.missingOwnership",
            "knowledgePrivacy.missingOwnership"
        ])
    }),
    Object.freeze({
        id: "missing-privacy-protections",
        category: "missing-protections",
        label: "Missing privacy protections",
        paths: Object.freeze([
            "privacy.missingProtections",
            "privacy.gaps.missingProtections",
            "knowledgePrivacy.missingProtections"
        ])
    }),
    Object.freeze({
        id: "privacy-omissions",
        category: "omissions",
        label: "Privacy omissions",
        paths: Object.freeze([
            "privacy.omissions",
            "privacy.gaps.omissions",
            "knowledgePrivacy.omissions"
        ])
    }),
    Object.freeze({
        id: "declarative-privacy-conflicts",
        category: "conflicts",
        label: "Declarative privacy conflicts",
        paths: Object.freeze([
            "privacy.conflicts",
            "privacy.declarativeConflicts",
            "privacy.gaps.conflicts",
            "knowledgePrivacy.conflicts"
        ])
    }),
    Object.freeze({
        id: "declarative-privacy-inconsistencies",
        category: "inconsistencies",
        label: "Declarative privacy inconsistencies",
        paths: Object.freeze([
            "privacy.inconsistencies",
            "privacy.declarativeInconsistencies",
            "privacy.gaps.inconsistencies",
            "knowledgePrivacy.inconsistencies"
        ])
    }),
    Object.freeze({
        id: "privacy-gaps",
        category: "gaps",
        label: "Privacy gaps",
        paths: Object.freeze([
            "privacy.gaps",
            "privacy.privacyGaps",
            "knowledgePrivacy.gaps"
        ])
    })
]);

const DECLARATIVE_SOURCES = Object.freeze([
    "metadata",
    "configuration",
    "policy"
]);

const isPlainObject = (value) => {
    if (value === null || typeof value !== "object") {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
};

const deepClone = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => deepClone(item));
    }

    if (isPlainObject(value)) {
        return Object.keys(value)
            .sort()
            .reduce((clone, key) => {
                clone[key] = deepClone(value[key]);
                return clone;
            }, {});
    }

    return value;
};

const deepFreeze = (value) => {
    if (
        value === null ||
        typeof value !== "object" ||
        Object.isFrozen(value)
    ) {
        return value;
    }

    Object.getOwnPropertyNames(value).forEach((propertyName) => {
        deepFreeze(value[propertyName]);
    });

    return Object.freeze(value);
};

const normalizeDeclarativeSource = (source) => {
    return isPlainObject(source)
        ? deepClone(source)
        : {};
};

const normalizeInput = (input) => {
    const source = isPlainObject(input) ? input : {};

    return deepFreeze({
        metadata: normalizeDeclarativeSource(source.metadata),
        configuration: normalizeDeclarativeSource(source.configuration),
        policy: normalizeDeclarativeSource(source.policy)
    });
};

const readPath = (source, path) => {
    if (!isPlainObject(source) || typeof path !== "string" || path.length === 0) {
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
};

const isDeclaredValue = (value) => {
    if (value === undefined || value === null) {
        return false;
    }

    if (typeof value === "string") {
        return value.trim().length > 0;
    }

    if (typeof value === "boolean") {
        return true;
    }

    if (typeof value === "number") {
        return Number.isFinite(value);
    }

    if (Array.isArray(value)) {
        return value.length > 0;
    }

    if (isPlainObject(value)) {
        return Object.keys(value).length > 0;
    }

    return false;
};

const normalizeEvidenceValue = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => normalizeEvidenceValue(item));
    }

    if (isPlainObject(value)) {
        return Object.keys(value)
            .sort()
            .reduce((normalized, key) => {
                normalized[key] = normalizeEvidenceValue(value[key]);
                return normalized;
            }, {});
    }

    return value;
};

const collectEvidence = (input, paths) => {
    return DECLARATIVE_SOURCES.flatMap((sourceName) => {
        return paths.flatMap((path) => {
            const value = readPath(input[sourceName], path);

            if (!isDeclaredValue(value)) {
                return [];
            }

            return [
                {
                    source: sourceName,
                    path,
                    value: normalizeEvidenceValue(value)
                }
            ];
        });
    }).sort((left, right) => {
        const sourceComparison = left.source.localeCompare(right.source);

        if (sourceComparison !== 0) {
            return sourceComparison;
        }

        return left.path.localeCompare(right.path);
    });
};

const createRequirementAssessment = (input, definition) => {
    const evidence = collectEvidence(input, definition.paths);
    const declared = evidence.length > 0;

    return {
        id: definition.id,
        category: definition.category,
        label: definition.label,
        status: declared ? "declared" : "not-declared",
        declared,
        evidence
    };
};

const createDeclaredIssueAssessment = (input, definition) => {
    const evidence = collectEvidence(input, definition.paths);
    const declared = evidence.length > 0;

    return {
        id: definition.id,
        category: definition.category,
        label: definition.label,
        status: declared ? "declared" : "not-declared",
        declared,
        evidence
    };
};

const groupAssessmentsByCategory = (assessments) => {
    return assessments.reduce((groups, assessment) => {
        if (!Object.prototype.hasOwnProperty.call(groups, assessment.category)) {
            groups[assessment.category] = [];
        }

        groups[assessment.category].push(assessment);

        return groups;
    }, {});
};

const calculateRequirementSummary = (assessments) => {
    const declared = assessments.filter(
        (assessment) => assessment.declared
    ).length;

    const notDeclared = assessments.length - declared;

    return {
        total: assessments.length,
        declared,
        notDeclared,
        declarationCoverage:
            assessments.length === 0
                ? 0
                : declared / assessments.length
    };
};

const calculateIssueSummary = (assessments) => {
    const declared = assessments.filter(
        (assessment) => assessment.declared
    ).length;

    return {
        totalIssueTypes: assessments.length,
        declaredIssueTypes: declared,
        undeclaredIssueTypes: assessments.length - declared,
        hasDeclaredIssues: declared > 0
    };
};

const determinePrivacyStatus = (requirementSummary, issueSummary) => {
    if (
        requirementSummary.declared === requirementSummary.total &&
        !issueSummary.hasDeclaredIssues
    ) {
        return "privacy-declared";
    }

    if (
        requirementSummary.declared === 0 &&
        !issueSummary.hasDeclaredIssues
    ) {
        return "privacy-not-declared";
    }

    if (issueSummary.hasDeclaredIssues) {
        return "privacy-gaps-declared";
    }

    return "privacy-partially-declared";
};

const createMissingRequirementGaps = (assessments) => {
    return assessments
        .filter((assessment) => !assessment.declared)
        .map((assessment) => ({
            id: `missing-${assessment.id}`,
            type: "missing-declaration",
            category: assessment.category,
            requirementId: assessment.id,
            label: assessment.label,
            status: "open"
        }));
};

const createDeclaredIssueGaps = (assessments) => {
    return assessments
        .filter((assessment) => assessment.declared)
        .map((assessment) => ({
            id: `declared-${assessment.id}`,
            type: "declared-privacy-issue",
            category: assessment.category,
            issueId: assessment.id,
            label: assessment.label,
            status: "declared",
            evidence: assessment.evidence
        }));
};

const sortById = (items) => {
    return [...items].sort((left, right) => left.id.localeCompare(right.id));
};

/**
 * Evaluates the declarative privacy posture of Enterprise Knowledge
 * definitions.
 *
 * The class does not create instances automatically and does not execute
 * without an explicit invocation of evaluate().
 */
export class AIEnterprisePipelineKnowledgePrivacyStage {
    constructor() {
        Object.defineProperties(this, {
            stageId: {
                value: STAGE_ID,
                enumerable: true,
                configurable: false,
                writable: false
            },
            stageName: {
                value: STAGE_NAME,
                enumerable: true,
                configurable: false,
                writable: false
            },
            domain: {
                value: STAGE_DOMAIN,
                enumerable: true,
                configurable: false,
                writable: false
            },
            capability: {
                value: STAGE_CAPABILITY,
                enumerable: true,
                configurable: false,
                writable: false
            }
        });

        Object.freeze(this);
    }

    /**
     * Produces one immutable Enterprise Knowledge Privacy Report.
     *
     * @param {object} input
     * @param {object} input.metadata
     * @param {object} input.configuration
     * @param {object} input.policy
     *
     * @returns {Readonly<object>}
     */
    evaluate(input = {}) {
        const normalizedInput = normalizeInput(input);

        const requirementAssessments = PRIVACY_REQUIREMENT_DEFINITIONS.map(
            (definition) => {
                return createRequirementAssessment(
                    normalizedInput,
                    definition
                );
            }
        );

        const declaredIssueAssessments = DECLARED_ISSUE_DEFINITIONS.map(
            (definition) => {
                return createDeclaredIssueAssessment(
                    normalizedInput,
                    definition
                );
            }
        );

        const requirementSummary = calculateRequirementSummary(
            requirementAssessments
        );

        const issueSummary = calculateIssueSummary(
            declaredIssueAssessments
        );

        const missingRequirementGaps = createMissingRequirementGaps(
            requirementAssessments
        );

        const declaredIssueGaps = createDeclaredIssueGaps(
            declaredIssueAssessments
        );

        const gaps = sortById([
            ...missingRequirementGaps,
            ...declaredIssueGaps
        ]);

        const report = {
            reportType: REPORT_TYPE,
            reportVersion: REPORT_VERSION,
            stage: {
                id: STAGE_ID,
                name: STAGE_NAME,
                domain: STAGE_DOMAIN,
                capability: STAGE_CAPABILITY
            },
            assessmentScope: {
                mode: "declarative",
                sources: [...DECLARATIVE_SOURCES],
                knowledgeOnly: true,
                runtimeIndependent: true,
                kernelIndependent: true
            },
            status: determinePrivacyStatus(
                requirementSummary,
                issueSummary
            ),
            summary: {
                requirements: requirementSummary,
                declaredIssues: issueSummary,
                totalPrivacyGaps: gaps.length
            },
            requirements: sortById(requirementAssessments),
            requirementsByCategory: groupAssessmentsByCategory(
                sortById(requirementAssessments)
            ),
            declaredIssues: sortById(declaredIssueAssessments),
            declaredIssuesByCategory: groupAssessmentsByCategory(
                sortById(declaredIssueAssessments)
            ),
            gaps,
            sourceDeclarationState: {
                metadataDeclared:
                    Object.keys(normalizedInput.metadata).length > 0,
                configurationDeclared:
                    Object.keys(normalizedInput.configuration).length > 0,
                policyDeclared:
                    Object.keys(normalizedInput.policy).length > 0
            }
        };

        return deepFreeze(report);
    }
}