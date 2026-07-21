/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * AIEnterprisePipelineKnowledgeSecurityStage
 *
 * Enterprise declarative Knowledge Security evaluation stage.
 *
 * Architectural properties:
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 * - runtime-independent
 */

const KNOWLEDGE_SECURITY_STAGE_NAME =
    "AIEnterprisePipelineKnowledgeSecurityStage";

const KNOWLEDGE_SECURITY_REPORT_TYPE =
    "AIEnterpriseKnowledgeSecurityReport";

const KNOWLEDGE_SECURITY_STAGE_VERSION = "1.0.0";

const SECURITY_REQUIREMENT_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: "securityRequirements",
        label: "Knowledge security requirements",
        paths: Object.freeze([
            "security.requirements",
            "knowledgeSecurity.requirements",
            "requirements.security"
        ])
    }),
    Object.freeze({
        id: "securityClassification",
        label: "Knowledge security classification",
        paths: Object.freeze([
            "security.classification",
            "knowledgeSecurity.classification",
            "classification.security"
        ])
    }),
    Object.freeze({
        id: "securityCategories",
        label: "Knowledge security categories",
        paths: Object.freeze([
            "security.categories",
            "knowledgeSecurity.categories"
        ])
    }),
    Object.freeze({
        id: "securityTypes",
        label: "Knowledge security types",
        paths: Object.freeze([
            "security.types",
            "knowledgeSecurity.types"
        ])
    }),
    Object.freeze({
        id: "securityScopes",
        label: "Knowledge security scopes",
        paths: Object.freeze([
            "security.scopes",
            "security.scope",
            "knowledgeSecurity.scopes",
            "knowledgeSecurity.scope"
        ])
    }),
    Object.freeze({
        id: "securityOwnership",
        label: "Knowledge security ownership",
        paths: Object.freeze([
            "security.ownership",
            "security.owner",
            "knowledgeSecurity.ownership",
            "knowledgeSecurity.owner"
        ])
    }),
    Object.freeze({
        id: "securityResponsibilities",
        label: "Knowledge security responsibilities",
        paths: Object.freeze([
            "security.responsibilities",
            "knowledgeSecurity.responsibilities"
        ])
    }),
    Object.freeze({
        id: "securityAccountability",
        label: "Knowledge security accountability",
        paths: Object.freeze([
            "security.accountability",
            "knowledgeSecurity.accountability"
        ])
    }),
    Object.freeze({
        id: "securityAuthority",
        label: "Knowledge security authority",
        paths: Object.freeze([
            "security.authority",
            "security.authorities",
            "knowledgeSecurity.authority",
            "knowledgeSecurity.authorities"
        ])
    }),
    Object.freeze({
        id: "applicableSecurityPolicies",
        label: "Applicable security policies",
        paths: Object.freeze([
            "security.policies",
            "security.applicablePolicies",
            "knowledgeSecurity.policies",
            "applicableSecurityPolicies"
        ])
    }),
    Object.freeze({
        id: "applicableSecurityStandards",
        label: "Applicable security standards",
        paths: Object.freeze([
            "security.standards",
            "security.applicableStandards",
            "knowledgeSecurity.standards",
            "applicableSecurityStandards"
        ])
    }),
    Object.freeze({
        id: "applicableSecurityFrameworks",
        label: "Applicable security frameworks",
        paths: Object.freeze([
            "security.frameworks",
            "security.applicableFrameworks",
            "knowledgeSecurity.frameworks",
            "applicableSecurityFrameworks"
        ])
    }),
    Object.freeze({
        id: "applicableSecurityControls",
        label: "Applicable security controls",
        paths: Object.freeze([
            "security.controls",
            "security.applicableControls",
            "knowledgeSecurity.controls",
            "applicableSecurityControls"
        ])
    }),
    Object.freeze({
        id: "securityObjectives",
        label: "Knowledge security objectives",
        paths: Object.freeze([
            "security.objectives",
            "knowledgeSecurity.objectives"
        ])
    }),
    Object.freeze({
        id: "securityCriteria",
        label: "Knowledge security criteria",
        paths: Object.freeze([
            "security.criteria",
            "knowledgeSecurity.criteria"
        ])
    }),
    Object.freeze({
        id: "securityConstraints",
        label: "Knowledge security constraints",
        paths: Object.freeze([
            "security.constraints",
            "knowledgeSecurity.constraints"
        ])
    }),
    Object.freeze({
        id: "confidentialityRequirements",
        label: "Confidentiality requirements",
        paths: Object.freeze([
            "security.confidentiality",
            "security.requirements.confidentiality",
            "knowledgeSecurity.confidentiality"
        ])
    }),
    Object.freeze({
        id: "integrityRequirements",
        label: "Integrity requirements",
        paths: Object.freeze([
            "security.integrity",
            "security.requirements.integrity",
            "knowledgeSecurity.integrity"
        ])
    }),
    Object.freeze({
        id: "availabilityRequirements",
        label: "Availability requirements",
        paths: Object.freeze([
            "security.availability",
            "security.requirements.availability",
            "knowledgeSecurity.availability"
        ])
    }),
    Object.freeze({
        id: "authenticityRequirements",
        label: "Authenticity requirements",
        paths: Object.freeze([
            "security.authenticity",
            "security.requirements.authenticity",
            "knowledgeSecurity.authenticity"
        ])
    }),
    Object.freeze({
        id: "authorizationRequirements",
        label: "Authorization requirements",
        paths: Object.freeze([
            "security.authorization",
            "security.requirements.authorization",
            "knowledgeSecurity.authorization"
        ])
    }),
    Object.freeze({
        id: "accessRequirements",
        label: "Access requirements",
        paths: Object.freeze([
            "security.access",
            "security.accessRequirements",
            "security.requirements.access",
            "knowledgeSecurity.access"
        ])
    }),
    Object.freeze({
        id: "accessClassifications",
        label: "Access classifications",
        paths: Object.freeze([
            "security.accessClassifications",
            "security.access.classifications",
            "knowledgeSecurity.accessClassifications"
        ])
    }),
    Object.freeze({
        id: "accessRestrictions",
        label: "Access restrictions",
        paths: Object.freeze([
            "security.accessRestrictions",
            "security.access.restrictions",
            "knowledgeSecurity.accessRestrictions"
        ])
    }),
    Object.freeze({
        id: "accessSegregation",
        label: "Access segregation",
        paths: Object.freeze([
            "security.accessSegregation",
            "security.access.segregation",
            "knowledgeSecurity.accessSegregation"
        ])
    }),
    Object.freeze({
        id: "leastPrivilege",
        label: "Least privilege principle",
        paths: Object.freeze([
            "security.leastPrivilege",
            "security.access.leastPrivilege",
            "knowledgeSecurity.leastPrivilege"
        ])
    }),
    Object.freeze({
        id: "separationOfDuties",
        label: "Separation of duties",
        paths: Object.freeze([
            "security.separationOfDuties",
            "security.responsibilities.separationOfDuties",
            "knowledgeSecurity.separationOfDuties"
        ])
    }),
    Object.freeze({
        id: "knowledgeDefinitionProtection",
        label: "Knowledge definition protection",
        paths: Object.freeze([
            "security.protection.knowledgeDefinitions",
            "security.knowledgeDefinitionProtection",
            "knowledgeSecurity.protection.knowledgeDefinitions"
        ])
    }),
    Object.freeze({
        id: "metadataProtection",
        label: "Metadata protection",
        paths: Object.freeze([
            "security.protection.metadata",
            "security.metadataProtection",
            "knowledgeSecurity.protection.metadata"
        ])
    }),
    Object.freeze({
        id: "configurationProtection",
        label: "Configuration protection",
        paths: Object.freeze([
            "security.protection.configuration",
            "security.configurationProtection",
            "knowledgeSecurity.protection.configuration"
        ])
    }),
    Object.freeze({
        id: "policyProtection",
        label: "Policy protection",
        paths: Object.freeze([
            "security.protection.policy",
            "security.protection.policies",
            "security.policyProtection",
            "knowledgeSecurity.protection.policy"
        ])
    }),
    Object.freeze({
        id: "preventiveControls",
        label: "Preventive security controls",
        paths: Object.freeze([
            "security.controls.preventive",
            "security.preventiveControls",
            "knowledgeSecurity.controls.preventive"
        ])
    }),
    Object.freeze({
        id: "protectiveControls",
        label: "Protective security controls",
        paths: Object.freeze([
            "security.controls.protective",
            "security.protectiveControls",
            "knowledgeSecurity.controls.protective"
        ])
    }),
    Object.freeze({
        id: "detectiveControls",
        label: "Declarative detective security controls",
        paths: Object.freeze([
            "security.controls.detective",
            "security.detectiveControls",
            "knowledgeSecurity.controls.detective"
        ])
    }),
    Object.freeze({
        id: "correctiveControls",
        label: "Declarative corrective security controls",
        paths: Object.freeze([
            "security.controls.corrective",
            "security.correctiveControls",
            "knowledgeSecurity.controls.corrective"
        ])
    }),
    Object.freeze({
        id: "securityMeasures",
        label: "Knowledge security measures",
        paths: Object.freeze([
            "security.measures",
            "knowledgeSecurity.measures"
        ])
    }),
    Object.freeze({
        id: "authorizedExceptions",
        label: "Authorized security exceptions",
        paths: Object.freeze([
            "security.exceptions",
            "security.authorizedExceptions",
            "knowledgeSecurity.exceptions"
        ])
    }),
    Object.freeze({
        id: "authorizedExemptions",
        label: "Authorized security exemptions",
        paths: Object.freeze([
            "security.exemptions",
            "security.authorizedExemptions",
            "knowledgeSecurity.exemptions"
        ])
    }),
    Object.freeze({
        id: "authorizedWaivers",
        label: "Authorized security waivers",
        paths: Object.freeze([
            "security.waivers",
            "security.authorizedWaivers",
            "security.derogations",
            "knowledgeSecurity.waivers"
        ])
    }),
    Object.freeze({
        id: "securityStates",
        label: "Knowledge security states",
        paths: Object.freeze([
            "security.states",
            "security.status",
            "knowledgeSecurity.states",
            "knowledgeSecurity.status"
        ])
    })
]);

const SECURITY_CONFLICT_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: "unrestrictedAccessWithRestrictions",
        label: "Unrestricted access conflicts with declared access restrictions",
        leftPaths: Object.freeze([
            "security.unrestrictedAccess",
            "knowledgeSecurity.unrestrictedAccess"
        ]),
        rightPaths: Object.freeze([
            "security.accessRestrictions",
            "security.access.restrictions",
            "knowledgeSecurity.accessRestrictions"
        ])
    }),
    Object.freeze({
        id: "anonymousAccessWithAuthorization",
        label: "Anonymous access conflicts with authorization requirements",
        leftPaths: Object.freeze([
            "security.anonymousAccess",
            "knowledgeSecurity.anonymousAccess"
        ]),
        rightPaths: Object.freeze([
            "security.authorization",
            "security.requirements.authorization",
            "knowledgeSecurity.authorization"
        ])
    }),
    Object.freeze({
        id: "sharedPrivilegesWithLeastPrivilege",
        label: "Shared privileges conflict with the least privilege principle",
        leftPaths: Object.freeze([
            "security.sharedPrivileges",
            "security.access.sharedPrivileges",
            "knowledgeSecurity.sharedPrivileges"
        ]),
        rightPaths: Object.freeze([
            "security.leastPrivilege",
            "security.access.leastPrivilege",
            "knowledgeSecurity.leastPrivilege"
        ])
    }),
    Object.freeze({
        id: "combinedResponsibilitiesWithSeparationOfDuties",
        label: "Combined responsibilities conflict with separation of duties",
        leftPaths: Object.freeze([
            "security.combinedResponsibilities",
            "security.responsibilities.combined",
            "knowledgeSecurity.combinedResponsibilities"
        ]),
        rightPaths: Object.freeze([
            "security.separationOfDuties",
            "security.responsibilities.separationOfDuties",
            "knowledgeSecurity.separationOfDuties"
        ])
    }),
    Object.freeze({
        id: "disabledProtectionWithProtectionRequirements",
        label: "Disabled protection conflicts with declared protection requirements",
        leftPaths: Object.freeze([
            "security.protection.disabled",
            "knowledgeSecurity.protection.disabled"
        ]),
        rightPaths: Object.freeze([
            "security.protection",
            "knowledgeSecurity.protection"
        ])
    })
]);

function isPlainObject(value) {
    if (value === null || typeof value !== "object") {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
}

function deepClone(value) {
    if (Array.isArray(value)) {
        return value.map((item) => deepClone(item));
    }

    if (isPlainObject(value)) {
        return Object.keys(value).reduce((clone, key) => {
            clone[key] = deepClone(value[key]);
            return clone;
        }, {});
    }

    return value;
}

function deepFreeze(value) {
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
}

function normalizeDeclarativeSource(value) {
    return isPlainObject(value) ? deepClone(value) : {};
}

function getValueByPath(source, path) {
    if (!isPlainObject(source) || typeof path !== "string" || path.length === 0) {
        return undefined;
    }

    const segments = path.split(".");

    return segments.reduce((currentValue, segment) => {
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

function isDeclared(value) {
    if (value === undefined || value === null) {
        return false;
    }

    if (typeof value === "string") {
        return value.trim().length > 0;
    }

    if (Array.isArray(value)) {
        return value.length > 0;
    }

    if (isPlainObject(value)) {
        return Object.keys(value).length > 0;
    }

    return true;
}

function isAffirmative(value) {
    if (value === true) {
        return true;
    }

    if (typeof value === "string") {
        return [
            "true",
            "yes",
            "enabled",
            "active",
            "required",
            "mandatory",
            "allowed"
        ].includes(value.trim().toLowerCase());
    }

    return false;
}

function findDeclaration(sources, paths) {
    for (const sourceEntry of sources) {
        for (const path of paths) {
            const value = getValueByPath(sourceEntry.value, path);

            if (isDeclared(value)) {
                return {
                    declared: true,
                    source: sourceEntry.name,
                    path,
                    value: deepClone(value)
                };
            }
        }
    }

    return {
        declared: false,
        source: null,
        path: null,
        value: null
    };
}

function createRequirementAssessment(definition, sources) {
    const declaration = findDeclaration(sources, definition.paths);

    return {
        id: definition.id,
        label: definition.label,
        declared: declaration.declared,
        source: declaration.source,
        path: declaration.path,
        value: declaration.value
    };
}

function createConflictAssessment(definition, sources) {
    const leftDeclaration = findDeclaration(sources, definition.leftPaths);
    const rightDeclaration = findDeclaration(sources, definition.rightPaths);

    const conflictDetected =
        leftDeclaration.declared &&
        rightDeclaration.declared &&
        isAffirmative(leftDeclaration.value) &&
        isAffirmative(rightDeclaration.value);

    return {
        id: definition.id,
        label: definition.label,
        detected: conflictDetected,
        leftDeclaration,
        rightDeclaration
    };
}

function collectExplicitFindings(sources, paths) {
    const collectedFindings = [];

    sources.forEach((sourceEntry) => {
        paths.forEach((path) => {
            const value = getValueByPath(sourceEntry.value, path);

            if (!isDeclared(value)) {
                return;
            }

            const values = Array.isArray(value) ? value : [value];

            values.forEach((item) => {
                collectedFindings.push({
                    source: sourceEntry.name,
                    path,
                    value: deepClone(item)
                });
            });
        });
    });

    return collectedFindings;
}

function createMissingFinding(assessment, category) {
    return {
        id: assessment.id,
        category,
        severity: "undeclared",
        label: assessment.label,
        description: `${assessment.label} is not declaratively defined in metadata, configuration or policy.`
    };
}

function determineSecurityStatus({
    requirementAssessments,
    conflictAssessments,
    explicitSecurityGaps
}) {
    const declaredRequirements = requirementAssessments.filter(
        (assessment) => assessment.declared
    ).length;

    const totalRequirements = requirementAssessments.length;

    const detectedConflicts = conflictAssessments.filter(
        (assessment) => assessment.detected
    ).length;

    if (declaredRequirements === 0) {
        return "UNDECLARED";
    }

    if (detectedConflicts > 0 || explicitSecurityGaps.length > 0) {
        return "GAPS_DETECTED";
    }

    if (declaredRequirements < totalRequirements) {
        return "PARTIALLY_DECLARED";
    }

    return "DECLARED";
}

function calculateCoverage(requirementAssessments) {
    const total = requirementAssessments.length;

    const declared = requirementAssessments.filter(
        (assessment) => assessment.declared
    ).length;

    const missing = total - declared;

    return {
        total,
        declared,
        missing,
        complete: total > 0 && declared === total
    };
}

function categorizeMissingRequirements(requirementAssessments) {
    const missingAssessments = requirementAssessments.filter(
        (assessment) => !assessment.declared
    );

    const controlIds = new Set([
        "applicableSecurityControls",
        "preventiveControls",
        "protectiveControls",
        "detectiveControls",
        "correctiveControls"
    ]);

    const ownershipIds = new Set([
        "securityOwnership",
        "securityResponsibilities",
        "securityAccountability",
        "securityAuthority"
    ]);

    const protectionIds = new Set([
        "knowledgeDefinitionProtection",
        "metadataProtection",
        "configurationProtection",
        "policyProtection"
    ]);

    return {
        missingSecurityRequirements: missingAssessments
            .filter(
                (assessment) =>
                    !controlIds.has(assessment.id) &&
                    !ownershipIds.has(assessment.id) &&
                    !protectionIds.has(assessment.id)
            )
            .map((assessment) =>
                createMissingFinding(
                    assessment,
                    "MISSING_SECURITY_REQUIREMENT"
                )
            ),

        missingSecurityControls: missingAssessments
            .filter((assessment) => controlIds.has(assessment.id))
            .map((assessment) =>
                createMissingFinding(
                    assessment,
                    "MISSING_SECURITY_CONTROL"
                )
            ),

        missingSecurityOwnership: missingAssessments
            .filter((assessment) => ownershipIds.has(assessment.id))
            .map((assessment) =>
                createMissingFinding(
                    assessment,
                    "MISSING_SECURITY_OWNERSHIP"
                )
            ),

        missingSecurityProtections: missingAssessments
            .filter((assessment) => protectionIds.has(assessment.id))
            .map((assessment) =>
                createMissingFinding(
                    assessment,
                    "MISSING_SECURITY_PROTECTION"
                )
            )
    };
}

function createDeclarativeOmissions({
    missingSecurityRequirements,
    missingSecurityControls,
    missingSecurityOwnership,
    missingSecurityProtections
}) {
    return [
        ...missingSecurityRequirements,
        ...missingSecurityControls,
        ...missingSecurityOwnership,
        ...missingSecurityProtections
    ].map((finding) => ({
        id: finding.id,
        category: "SECURITY_OMISSION",
        sourceCategory: finding.category,
        severity: finding.severity,
        label: finding.label,
        description: finding.description
    }));
}

function createSecurityGaps({
    missingSecurityRequirements,
    missingSecurityControls,
    missingSecurityOwnership,
    missingSecurityProtections,
    detectedConflicts,
    explicitSecurityGaps
}) {
    const derivedGaps = [
        ...missingSecurityRequirements,
        ...missingSecurityControls,
        ...missingSecurityOwnership,
        ...missingSecurityProtections
    ].map((finding) => ({
        id: finding.id,
        category: "DERIVED_SECURITY_GAP",
        sourceCategory: finding.category,
        severity: finding.severity,
        label: finding.label,
        description: finding.description
    }));

    const conflictGaps = detectedConflicts.map((conflict) => ({
        id: conflict.id,
        category: "DECLARATIVE_SECURITY_CONFLICT",
        severity: "conflict",
        label: conflict.label,
        description: conflict.label,
        evidence: {
            leftDeclaration: conflict.leftDeclaration,
            rightDeclaration: conflict.rightDeclaration
        }
    }));

    const declaredGaps = explicitSecurityGaps.map((gap, index) => ({
        id: `explicitSecurityGap:${index + 1}`,
        category: "EXPLICIT_SECURITY_GAP",
        severity: "declared",
        label: "Explicitly declared security gap",
        description: "A security gap is explicitly declared.",
        evidence: gap
    }));

    return [...derivedGaps, ...conflictGaps, ...declaredGaps];
}

export class AIEnterprisePipelineKnowledgeSecurityStage {
    static get stageName() {
        return KNOWLEDGE_SECURITY_STAGE_NAME;
    }

    static get stageVersion() {
        return KNOWLEDGE_SECURITY_STAGE_VERSION;
    }

    static get reportType() {
        return KNOWLEDGE_SECURITY_REPORT_TYPE;
    }

    execute({ metadata = {}, configuration = {}, policy = {} } = {}) {
        const normalizedMetadata = normalizeDeclarativeSource(metadata);

        const normalizedConfiguration =
            normalizeDeclarativeSource(configuration);

        const normalizedPolicy = normalizeDeclarativeSource(policy);

        const declarativeSources = [
            {
                name: "metadata",
                value: normalizedMetadata
            },
            {
                name: "configuration",
                value: normalizedConfiguration
            },
            {
                name: "policy",
                value: normalizedPolicy
            }
        ];

        const requirementAssessments =
            SECURITY_REQUIREMENT_DEFINITIONS.map((definition) =>
                createRequirementAssessment(
                    definition,
                    declarativeSources
                )
            );

        const conflictAssessments =
            SECURITY_CONFLICT_DEFINITIONS.map((definition) =>
                createConflictAssessment(
                    definition,
                    declarativeSources
                )
            );

        const explicitInconsistencies = collectExplicitFindings(
            declarativeSources,
            [
                "security.inconsistencies",
                "security.declarativeInconsistencies",
                "knowledgeSecurity.inconsistencies"
            ]
        );

        const explicitConflicts = collectExplicitFindings(
            declarativeSources,
            [
                "security.conflicts",
                "security.declarativeConflicts",
                "knowledgeSecurity.conflicts"
            ]
        );

        const explicitSecurityGaps = collectExplicitFindings(
            declarativeSources,
            [
                "security.gaps",
                "security.securityGaps",
                "knowledgeSecurity.gaps"
            ]
        );

        const missingFindings =
            categorizeMissingRequirements(requirementAssessments);

        const declarativeOmissions = createDeclarativeOmissions(
            missingFindings
        );

        const detectedConflicts = conflictAssessments.filter(
            (assessment) => assessment.detected
        );

        const securityGaps = createSecurityGaps({
            ...missingFindings,
            detectedConflicts,
            explicitSecurityGaps
        });

        const coverage = calculateCoverage(requirementAssessments);

        const securityStatus = determineSecurityStatus({
            requirementAssessments,
            conflictAssessments,
            explicitSecurityGaps
        });

        const report = {
            reportType: KNOWLEDGE_SECURITY_REPORT_TYPE,

            stage: {
                name: KNOWLEDGE_SECURITY_STAGE_NAME,
                version: KNOWLEDGE_SECURITY_STAGE_VERSION,
                domain: "knowledge",
                capability: "security",
                executionModel: "declarative",
                deterministic: true,
                immutable: true,
                sideEffectFree: true
            },

            inputContract: {
                acceptedSources: [
                    "metadata",
                    "configuration",
                    "policy"
                ],
                runtimeDataConsumed: false,
                metricsConsumed: false,
                logsConsumed: false,
                tracesConsumed: false,
                externalSystemsAccessed: false,
                kernelAccessed: false,
                artificialIntelligenceInvoked: false
            },

            securityAssessment: {
                status: securityStatus,
                coverage,
                requirements: requirementAssessments
            },

            securityFindings: {
                missingSecurityRequirements:
                    missingFindings.missingSecurityRequirements,

                missingSecurityControls:
                    missingFindings.missingSecurityControls,

                missingSecurityOwnership:
                    missingFindings.missingSecurityOwnership,

                missingSecurityProtections:
                    missingFindings.missingSecurityProtections,

                securityOmissions: declarativeOmissions,

                declarativeConflicts: {
                    derived: detectedConflicts,
                    explicit: explicitConflicts
                },

                declarativeInconsistencies:
                    explicitInconsistencies,

                securityGaps
            },

            summary: {
                securityStatus,
                totalSecurityRequirements: coverage.total,
                declaredSecurityRequirements: coverage.declared,
                missingSecurityRequirements: coverage.missing,

                missingControlCount:
                    missingFindings.missingSecurityControls.length,

                missingOwnershipCount:
                    missingFindings.missingSecurityOwnership.length,

                missingProtectionCount:
                    missingFindings.missingSecurityProtections.length,

                declarativeOmissionCount:
                    declarativeOmissions.length,

                derivedConflictCount:
                    detectedConflicts.length,

                explicitConflictCount:
                    explicitConflicts.length,

                declarativeInconsistencyCount:
                    explicitInconsistencies.length,

                securityGapCount:
                    securityGaps.length,

                securityDeclarationComplete:
                    coverage.complete &&
                    detectedConflicts.length === 0 &&
                    explicitConflicts.length === 0 &&
                    explicitInconsistencies.length === 0 &&
                    explicitSecurityGaps.length === 0
            }
        };

        return deepFreeze(report);
    }
}