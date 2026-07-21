const STAGE_ID = "AIEnterprisePipelineKnowledgeRegistryStage";
const STAGE_DOMAIN = "knowledge";
const STAGE_TYPE = "registry";

const KNOWLEDGE_DEFINITION_COLLECTION_KEYS = Object.freeze([
    "knowledgeDefinitions",
    "definitions",
    "knowledgeRegistry"
]);

const REQUIRED_DECLARATIVE_FIELDS = Object.freeze([
    "id",
    "name",
    "classification",
    "category",
    "type",
    "owner",
    "responsibility",
    "authority",
    "lifecycle",
    "version"
]);

const DECLARATIVE_ARRAY_FIELDS = Object.freeze([
    "dependencies",
    "references"
]);

const isPlainObject = (value) =>
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype;

const isNonEmptyString = (value) =>
    typeof value === "string" && value.trim().length > 0;

const normalizeString = (value) =>
    isNonEmptyString(value) ? value.trim() : null;

const normalizeStringArray = (value) => {
    if (!Array.isArray(value)) {
        return Object.freeze([]);
    }

    return Object.freeze(
        value
            .filter(isNonEmptyString)
            .map((item) => item.trim())
            .sort((left, right) => left.localeCompare(right))
    );
};

const cloneDeclarativeValue = (value) => {
    if (Array.isArray(value)) {
        return value.map(cloneDeclarativeValue);
    }

    if (isPlainObject(value)) {
        return Object.keys(value)
            .sort((left, right) => left.localeCompare(right))
            .reduce((result, key) => {
                result[key] = cloneDeclarativeValue(value[key]);
                return result;
            }, {});
    }

    return value;
};

const deepFreeze = (value) => {
    if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
        return value;
    }

    Object.getOwnPropertyNames(value).forEach((propertyName) => {
        deepFreeze(value[propertyName]);
    });

    return Object.freeze(value);
};

const createIssue = ({
    code,
    severity,
    definitionId = null,
    field = null,
    relatedDefinitionIds = [],
    message
}) =>
    deepFreeze({
        code,
        severity,
        definitionId,
        field,
        relatedDefinitionIds: normalizeStringArray(relatedDefinitionIds),
        message
    });

const sortIssues = (issues) =>
    issues.sort((left, right) => {
        const leftKey = [
            left.severity,
            left.code,
            left.definitionId ?? "",
            left.field ?? "",
            left.message
        ].join("|");

        const rightKey = [
            right.severity,
            right.code,
            right.definitionId ?? "",
            right.field ?? "",
            right.message
        ].join("|");

        return leftKey.localeCompare(rightKey);
    });

const getKnowledgeDefinitions = (metadata) => {
    if (!isPlainObject(metadata)) {
        return [];
    }

    for (const collectionKey of KNOWLEDGE_DEFINITION_COLLECTION_KEYS) {
        if (Array.isArray(metadata[collectionKey])) {
            return metadata[collectionKey];
        }
    }

    if (
        isPlainObject(metadata.knowledge) &&
        Array.isArray(metadata.knowledge.definitions)
    ) {
        return metadata.knowledge.definitions;
    }

    return [];
};

const normalizeDefinition = (definition, index) => {
    const source = isPlainObject(definition) ? definition : {};

    return deepFreeze({
        registryIndex: index,
        id: normalizeString(source.id),
        name: normalizeString(source.name),
        description: normalizeString(source.description),
        classification: normalizeString(source.classification),
        category: normalizeString(source.category),
        type: normalizeString(source.type),
        owner: normalizeString(source.owner),
        responsibility: normalizeString(source.responsibility),
        authority: normalizeString(source.authority),
        lifecycle: normalizeString(source.lifecycle),
        version: normalizeString(source.version),
        dependencies: normalizeStringArray(source.dependencies),
        references: normalizeStringArray(source.references),
        configuration: isPlainObject(source.configuration)
            ? cloneDeclarativeValue(source.configuration)
            : {},
        policy: isPlainObject(source.policy)
            ? cloneDeclarativeValue(source.policy)
            : {},
        metadata: isPlainObject(source.metadata)
            ? cloneDeclarativeValue(source.metadata)
            : {}
    });
};

const getAllowedValues = (configuration, policy, field) => {
    const configurationValues =
        isPlainObject(configuration.allowedValues) &&
        Array.isArray(configuration.allowedValues[field])
            ? configuration.allowedValues[field]
            : [];

    const policyValues =
        isPlainObject(policy.allowedValues) &&
        Array.isArray(policy.allowedValues[field])
            ? policy.allowedValues[field]
            : [];

    return normalizeStringArray([
        ...configurationValues,
        ...policyValues
    ]);
};

const getRequiredFields = (configuration, policy) => {
    const configuredRequiredFields = Array.isArray(
        configuration.requiredFields
    )
        ? configuration.requiredFields
        : [];

    const policyRequiredFields = Array.isArray(policy.requiredFields)
        ? policy.requiredFields
        : [];

    return normalizeStringArray([
        ...REQUIRED_DECLARATIVE_FIELDS,
        ...configuredRequiredFields,
        ...policyRequiredFields
    ]);
};

const validateInputEnvelope = (metadata, configuration, policy) => {
    const issues = [];

    if (!isPlainObject(metadata)) {
        issues.push(
            createIssue({
                code: "KNOWLEDGE_REGISTRY_INVALID_METADATA",
                severity: "error",
                field: "metadata",
                message:
                    "Knowledge Registry metadata must be a declarative plain object."
            })
        );
    }

    if (!isPlainObject(configuration)) {
        issues.push(
            createIssue({
                code: "KNOWLEDGE_REGISTRY_INVALID_CONFIGURATION",
                severity: "error",
                field: "configuration",
                message:
                    "Knowledge Registry configuration must be a declarative plain object."
            })
        );
    }

    if (!isPlainObject(policy)) {
        issues.push(
            createIssue({
                code: "KNOWLEDGE_REGISTRY_INVALID_POLICY",
                severity: "error",
                field: "policy",
                message:
                    "Knowledge Registry policy must be a declarative plain object."
            })
        );
    }

    return issues;
};

const validateDefinitionShape = (
    rawDefinition,
    normalizedDefinition,
    requiredFields
) => {
    const issues = [];

    if (!isPlainObject(rawDefinition)) {
        issues.push(
            createIssue({
                code: "KNOWLEDGE_REGISTRY_INVALID_DEFINITION",
                severity: "error",
                definitionId: normalizedDefinition.id,
                message:
                    "Each Knowledge definition must be a declarative plain object."
            })
        );

        return issues;
    }

    requiredFields.forEach((field) => {
        const fieldValue = normalizedDefinition[field];

        if (
            fieldValue === null ||
            fieldValue === undefined ||
            fieldValue === "" ||
            (Array.isArray(fieldValue) && fieldValue.length === 0)
        ) {
            issues.push(
                createIssue({
                    code: "KNOWLEDGE_REGISTRY_REQUIRED_FIELD_OMISSION",
                    severity: "error",
                    definitionId: normalizedDefinition.id,
                    field,
                    message: `Knowledge definition is missing the required declarative field "${field}".`
                })
            );
        }
    });

    DECLARATIVE_ARRAY_FIELDS.forEach((field) => {
        if (
            rawDefinition[field] !== undefined &&
            !Array.isArray(rawDefinition[field])
        ) {
            issues.push(
                createIssue({
                    code: "KNOWLEDGE_REGISTRY_INVALID_ARRAY_FIELD",
                    severity: "error",
                    definitionId: normalizedDefinition.id,
                    field,
                    message: `Knowledge definition field "${field}" must be a declarative array.`
                })
            );
        }
    });

    if (
        rawDefinition.configuration !== undefined &&
        !isPlainObject(rawDefinition.configuration)
    ) {
        issues.push(
            createIssue({
                code: "KNOWLEDGE_REGISTRY_INVALID_DEFINITION_CONFIGURATION",
                severity: "error",
                definitionId: normalizedDefinition.id,
                field: "configuration",
                message:
                    "Knowledge definition configuration must be a declarative plain object."
            })
        );
    }

    if (
        rawDefinition.policy !== undefined &&
        !isPlainObject(rawDefinition.policy)
    ) {
        issues.push(
            createIssue({
                code: "KNOWLEDGE_REGISTRY_INVALID_DEFINITION_POLICY",
                severity: "error",
                definitionId: normalizedDefinition.id,
                field: "policy",
                message:
                    "Knowledge definition policy must be a declarative plain object."
            })
        );
    }

    return issues;
};

const validateControlledValues = (
    definition,
    configuration,
    policy
) => {
    const issues = [];

    [
        "classification",
        "category",
        "type",
        "lifecycle",
        "owner",
        "responsibility",
        "authority"
    ].forEach((field) => {
        const allowedValues = getAllowedValues(
            configuration,
            policy,
            field
        );

        const declaredValue = definition[field];

        if (
            declaredValue !== null &&
            allowedValues.length > 0 &&
            !allowedValues.includes(declaredValue)
        ) {
            issues.push(
                createIssue({
                    code: "KNOWLEDGE_REGISTRY_UNAUTHORIZED_DECLARATIVE_VALUE",
                    severity: "error",
                    definitionId: definition.id,
                    field,
                    message: `Declared value "${declaredValue}" for "${field}" is not permitted by Knowledge Registry configuration or policy.`
                })
            );
        }
    });

    return issues;
};

const validateIdentityDuplicates = (definitions) => {
    const issues = [];
    const definitionsByIdentity = new Map();

    definitions.forEach((definition) => {
        if (!definition.id) {
            return;
        }

        const identityKey = definition.id;

        if (!definitionsByIdentity.has(identityKey)) {
            definitionsByIdentity.set(identityKey, []);
        }

        definitionsByIdentity.get(identityKey).push(definition);
    });

    definitionsByIdentity.forEach((matchingDefinitions, identityKey) => {
        if (matchingDefinitions.length < 2) {
            return;
        }

        const relatedDefinitionIds = matchingDefinitions
            .map((definition) => definition.id)
            .filter(Boolean);

        issues.push(
            createIssue({
                code: "KNOWLEDGE_REGISTRY_DUPLICATE_IDENTITY",
                severity: "error",
                definitionId: identityKey,
                field: "id",
                relatedDefinitionIds,
                message: `Knowledge identity "${identityKey}" is declared more than once.`
            })
        );

        const versions = matchingDefinitions
            .map((definition) => definition.version)
            .filter(Boolean);

        if (new Set(versions).size !== versions.length) {
            issues.push(
                createIssue({
                    code: "KNOWLEDGE_REGISTRY_DUPLICATE_VERSION",
                    severity: "error",
                    definitionId: identityKey,
                    field: "version",
                    relatedDefinitionIds,
                    message: `Knowledge identity "${identityKey}" contains duplicate version declarations.`
                })
            );
        }
    });

    return issues;
};

const validateDeclarativeConflicts = (definitions) => {
    const issues = [];
    const definitionsByIdentityAndVersion = new Map();

    definitions.forEach((definition) => {
        if (!definition.id || !definition.version) {
            return;
        }

        const identityAndVersionKey = `${definition.id}::${definition.version}`;

        if (!definitionsByIdentityAndVersion.has(identityAndVersionKey)) {
            definitionsByIdentityAndVersion.set(
                identityAndVersionKey,
                []
            );
        }

        definitionsByIdentityAndVersion
            .get(identityAndVersionKey)
            .push(definition);
    });

    definitionsByIdentityAndVersion.forEach(
        (matchingDefinitions, identityAndVersionKey) => {
            if (matchingDefinitions.length < 2) {
                return;
            }

            const serializedDefinitions = matchingDefinitions.map(
                (definition) =>
                    JSON.stringify({
                        name: definition.name,
                        classification: definition.classification,
                        category: definition.category,
                        type: definition.type,
                        owner: definition.owner,
                        responsibility: definition.responsibility,
                        authority: definition.authority,
                        lifecycle: definition.lifecycle,
                        dependencies: definition.dependencies,
                        references: definition.references,
                        configuration: definition.configuration,
                        policy: definition.policy
                    })
            );

            if (new Set(serializedDefinitions).size > 1) {
                issues.push(
                    createIssue({
                        code: "KNOWLEDGE_REGISTRY_DECLARATIVE_CONFLICT",
                        severity: "error",
                        definitionId: identityAndVersionKey,
                        relatedDefinitionIds: matchingDefinitions
                            .map((definition) => definition.id)
                            .filter(Boolean),
                        message: `Knowledge identity and version "${identityAndVersionKey}" contain conflicting declarative definitions.`
                    })
                );
            }
        }
    );

    return issues;
};

const validateDependenciesAndReferences = (definitions) => {
    const issues = [];
    const declaredIdentities = new Set(
        definitions
            .map((definition) => definition.id)
            .filter(Boolean)
    );

    definitions.forEach((definition) => {
        definition.dependencies.forEach((dependencyId) => {
            if (dependencyId === definition.id) {
                issues.push(
                    createIssue({
                        code: "KNOWLEDGE_REGISTRY_SELF_DEPENDENCY",
                        severity: "error",
                        definitionId: definition.id,
                        field: "dependencies",
                        relatedDefinitionIds: [dependencyId],
                        message: `Knowledge definition "${definition.id}" declares itself as a dependency.`
                    })
                );

                return;
            }

            if (!declaredIdentities.has(dependencyId)) {
                issues.push(
                    createIssue({
                        code: "KNOWLEDGE_REGISTRY_UNRESOLVED_DEPENDENCY",
                        severity: "error",
                        definitionId: definition.id,
                        field: "dependencies",
                        relatedDefinitionIds: [dependencyId],
                        message: `Knowledge dependency "${dependencyId}" is not declared in the registry.`
                    })
                );
            }
        });

        definition.references.forEach((referenceId) => {
            if (!declaredIdentities.has(referenceId)) {
                issues.push(
                    createIssue({
                        code: "KNOWLEDGE_REGISTRY_UNRESOLVED_REFERENCE",
                        severity: "warning",
                        definitionId: definition.id,
                        field: "references",
                        relatedDefinitionIds: [referenceId],
                        message: `Knowledge reference "${referenceId}" is not declared in the registry.`
                    })
                );
            }
        });
    });

    return issues;
};

const validateDependencyCycles = (definitions) => {
    const issues = [];
    const dependenciesByIdentity = new Map();

    definitions.forEach((definition) => {
        if (definition.id) {
            dependenciesByIdentity.set(
                definition.id,
                definition.dependencies
            );
        }
    });

    const visited = new Set();
    const activePath = new Set();
    const reportedCycles = new Set();

    const visit = (identity, traversalPath) => {
        if (activePath.has(identity)) {
            const cycleStartIndex = traversalPath.indexOf(identity);
            const cycle = traversalPath
                .slice(cycleStartIndex)
                .concat(identity);

            const normalizedCycle = [...new Set(cycle)].sort(
                (left, right) => left.localeCompare(right)
            );

            const cycleKey = normalizedCycle.join("|");

            if (!reportedCycles.has(cycleKey)) {
                reportedCycles.add(cycleKey);

                issues.push(
                    createIssue({
                        code: "KNOWLEDGE_REGISTRY_CYCLIC_DEPENDENCY",
                        severity: "error",
                        definitionId: identity,
                        field: "dependencies",
                        relatedDefinitionIds: normalizedCycle,
                        message: `Knowledge definitions contain a cyclic declarative dependency involving "${normalizedCycle.join(
                            '", "'
                        )}".`
                    })
                );
            }

            return;
        }

        if (visited.has(identity)) {
            return;
        }

        activePath.add(identity);

        const dependencies =
            dependenciesByIdentity.get(identity) ?? [];

        dependencies
            .filter((dependencyId) =>
                dependenciesByIdentity.has(dependencyId)
            )
            .forEach((dependencyId) => {
                visit(dependencyId, [...traversalPath, identity]);
            });

        activePath.delete(identity);
        visited.add(identity);
    };

    [...dependenciesByIdentity.keys()]
        .sort((left, right) => left.localeCompare(right))
        .forEach((identity) => visit(identity, []));

    return issues;
};

const buildRegistryEntries = (definitions) =>
    definitions
        .map((definition) =>
            deepFreeze({
                id: definition.id,
                name: definition.name,
                description: definition.description,
                classification: definition.classification,
                category: definition.category,
                type: definition.type,
                owner: definition.owner,
                responsibility: definition.responsibility,
                authority: definition.authority,
                lifecycle: definition.lifecycle,
                version: definition.version,
                dependencies: definition.dependencies,
                references: definition.references,
                configuration: deepFreeze(
                    cloneDeclarativeValue(definition.configuration)
                ),
                policy: deepFreeze(
                    cloneDeclarativeValue(definition.policy)
                ),
                metadata: deepFreeze(
                    cloneDeclarativeValue(definition.metadata)
                )
            })
        )
        .sort((left, right) => {
            const leftKey = `${left.id ?? ""}|${left.version ?? ""}`;
            const rightKey = `${right.id ?? ""}|${right.version ?? ""}`;

            return leftKey.localeCompare(rightKey);
        });

const buildSummary = (definitions, issues) => {
    const errorCount = issues.filter(
        (issue) => issue.severity === "error"
    ).length;

    const warningCount = issues.filter(
        (issue) => issue.severity === "warning"
    ).length;

    const omissionCount = issues.filter((issue) =>
        issue.code.includes("OMISSION")
    ).length;

    const duplicationCount = issues.filter((issue) =>
        issue.code.includes("DUPLICATE")
    ).length;

    const conflictCount = issues.filter(
        (issue) =>
            issue.code.includes("CONFLICT") ||
            issue.code.includes("CYCLIC")
    ).length;

    const inconsistencyCount = issues.filter(
        (issue) =>
            issue.code.includes("INVALID") ||
            issue.code.includes("UNAUTHORIZED") ||
            issue.code.includes("UNRESOLVED") ||
            issue.code.includes("SELF_DEPENDENCY")
    ).length;

    return deepFreeze({
        definitionCount: definitions.length,
        registeredDefinitionCount: definitions.filter(
            (definition) => definition.id !== null
        ).length,
        issueCount: issues.length,
        errorCount,
        warningCount,
        omissionCount,
        duplicationCount,
        conflictCount,
        inconsistencyCount,
        registryValid: errorCount === 0
    });
};

export class AIEnterprisePipelineKnowledgeRegistryStage {
    static execute({
        metadata = {},
        configuration = {},
        policy = {}
    } = {}) {
        const safeMetadata = isPlainObject(metadata) ? metadata : {};
        const safeConfiguration = isPlainObject(configuration)
            ? configuration
            : {};
        const safePolicy = isPlainObject(policy) ? policy : {};

        const rawDefinitions = getKnowledgeDefinitions(safeMetadata);

        const normalizedDefinitions = rawDefinitions.map(
            normalizeDefinition
        );

        const requiredFields = getRequiredFields(
            safeConfiguration,
            safePolicy
        );

        const issues = [
            ...validateInputEnvelope(
                metadata,
                configuration,
                policy
            )
        ];

        if (rawDefinitions.length === 0) {
            issues.push(
                createIssue({
                    code: "KNOWLEDGE_REGISTRY_EMPTY",
                    severity: "warning",
                    field: "knowledgeDefinitions",
                    message:
                        "No declarative Knowledge definitions are registered."
                })
            );
        }

        rawDefinitions.forEach((rawDefinition, index) => {
            const normalizedDefinition =
                normalizedDefinitions[index];

            issues.push(
                ...validateDefinitionShape(
                    rawDefinition,
                    normalizedDefinition,
                    requiredFields
                ),
                ...validateControlledValues(
                    normalizedDefinition,
                    safeConfiguration,
                    safePolicy
                )
            );
        });

        issues.push(
            ...validateIdentityDuplicates(normalizedDefinitions),
            ...validateDeclarativeConflicts(
                normalizedDefinitions
            ),
            ...validateDependenciesAndReferences(
                normalizedDefinitions
            ),
            ...validateDependencyCycles(normalizedDefinitions)
        );

        const sortedIssues = sortIssues(issues);
        const registryEntries = buildRegistryEntries(
            normalizedDefinitions
        );
        const summary = buildSummary(
            normalizedDefinitions,
            sortedIssues
        );

        return deepFreeze({
            stage: deepFreeze({
                id: STAGE_ID,
                domain: STAGE_DOMAIN,
                type: STAGE_TYPE
            }),
            status: summary.registryValid
                ? "valid"
                : "invalid",
            registry: deepFreeze(registryEntries),
            findings: deepFreeze(sortedIssues),
            summary,
            evaluation: deepFreeze({
                metadataDriven: true,
                configurationDriven: true,
                policyDriven: true,
                deterministic: true,
                immutable: true,
                sideEffectFree: true,
                runtimeIndependent: true,
                kernelIndependent: true
            })
        });
    }
}