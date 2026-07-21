const HUMAN_OVERSIGHT_STATUS = Object.freeze({
  ESTABLISHED: "established",
  PARTIALLY_ESTABLISHED: "partially-established",
  NOT_ESTABLISHED: "not-established",
  INDETERMINATE: "indeterminate",
});

const HUMAN_OVERSIGHT_REPORT_TYPE =
  "enterprise-intelligence-human-oversight-report";

const HUMAN_OVERSIGHT_SECTION_FIELDS = Object.freeze([
  "humanOversight",
  "human_oversight",
  "human-oversight",
  "intelligenceHumanOversight",
  "intelligenceOversight",
  "oversight",
]);

const HUMAN_OVERSIGHT_FIELDS = Object.freeze({
  principles: Object.freeze([
    "humanOversightPrinciples",
    "oversightPrinciples",
    "principles",
  ]),

  requirements: Object.freeze([
    "humanOversightRequirements",
    "oversightRequirements",
    "requirements",
  ]),

  criteria: Object.freeze([
    "humanOversightCriteria",
    "oversightCriteria",
    "criteria",
  ]),

  scopes: Object.freeze([
    "humanOversightScopes",
    "humanOversightScope",
    "oversightScopes",
    "oversightScope",
    "scopes",
    "scope",
  ]),

  classifications: Object.freeze([
    "humanOversightClassifications",
    "humanOversightClassification",
    "oversightClassifications",
    "oversightClassification",
    "classifications",
    "classification",
  ]),

  roles: Object.freeze([
    "humanOversightRoles",
    "oversightRoles",
    "supervisionRoles",
    "roles",
  ]),

  subjects: Object.freeze([
    "humanOversightSubjects",
    "oversightSubjects",
    "supervisors",
    "humanSupervisors",
    "subjects",
  ]),

  stakeholders: Object.freeze([
    "humanOversightStakeholders",
    "oversightStakeholders",
    "stakeholders",
  ]),

  authorities: Object.freeze([
    "humanOversightAuthorities",
    "oversightAuthorities",
    "supervisionAuthorities",
    "authorities",
  ]),

  responsibilities: Object.freeze([
    "humanOversightResponsibilities",
    "oversightResponsibilities",
    "supervisionResponsibilities",
    "responsibilities",
  ]),

  humanOversightOwners: Object.freeze([
    "humanOversightOwners",
    "humanOversightOwner",
    "oversightOwners",
    "oversightOwner",
  ]),

  accountableOwners: Object.freeze([
    "humanOversightAccountableOwners",
    "humanOversightAccountableOwner",
    "accountableOwners",
    "accountableOwner",
  ]),

  responsibleOwners: Object.freeze([
    "humanOversightResponsibleOwners",
    "humanOversightResponsibleOwner",
    "responsibleOwners",
    "responsibleOwner",
  ]),

  levels: Object.freeze([
    "humanOversightLevels",
    "humanOversightLevel",
    "oversightLevels",
    "oversightLevel",
    "levels",
    "level",
  ]),

  modes: Object.freeze([
    "humanOversightModes",
    "humanOversightMode",
    "oversightModes",
    "oversightMode",
    "modes",
    "mode",
  ]),

  conditions: Object.freeze([
    "humanOversightConditions",
    "oversightConditions",
    "interventionConditions",
    "conditions",
  ]),

  interventionPoints: Object.freeze([
    "humanInterventionPoints",
    "humanOversightInterventionPoints",
    "oversightInterventionPoints",
    "interventionPoints",
  ]),

  supervisionObligations: Object.freeze([
    "humanSupervisionObligations",
    "humanOversightSupervisionObligations",
    "supervisionObligations",
  ]),

  reviewObligations: Object.freeze([
    "humanReviewObligations",
    "humanOversightReviewObligations",
    "reviewObligations",
  ]),

  approvalObligations: Object.freeze([
    "humanApprovalObligations",
    "humanOversightApprovalObligations",
    "approvalObligations",
  ]),

  controlObligations: Object.freeze([
    "humanControlObligations",
    "humanOversightControlObligations",
    "controlObligations",
  ]),

  decisionRights: Object.freeze([
    "humanDecisionRights",
    "humanOversightDecisionRights",
    "decisionRights",
  ]),

  reviewRights: Object.freeze([
    "humanReviewRights",
    "humanOversightReviewRights",
    "reviewRights",
  ]),

  approvalRights: Object.freeze([
    "humanApprovalRights",
    "humanOversightApprovalRights",
    "approvalRights",
  ]),

  interventionRights: Object.freeze([
    "humanInterventionRights",
    "humanOversightInterventionRights",
    "interventionRights",
  ]),

  overrideRights: Object.freeze([
    "humanOverrideRights",
    "humanOversightOverrideRights",
    "overrideRights",
  ]),

  escalationRights: Object.freeze([
    "humanEscalationRights",
    "humanOversightEscalationRights",
    "escalationRights",
  ]),

  humanInTheLoopRequirements: Object.freeze([
    "humanInTheLoopRequirements",
    "humanInLoopRequirements",
    "hitlRequirements",
  ]),

  humanOnTheLoopRequirements: Object.freeze([
    "humanOnTheLoopRequirements",
    "humanOnLoopRequirements",
    "hotlRequirements",
  ]),

  humanInCommandRequirements: Object.freeze([
    "humanInCommandRequirements",
    "humanCommandRequirements",
    "hicRequirements",
  ]),

  capabilities: Object.freeze([
    "humanOversightCapabilities",
    "humanSupervisorCapabilities",
    "supervisorCapabilities",
    "capabilities",
  ]),

  competencies: Object.freeze([
    "humanOversightCompetencies",
    "humanSupervisorCompetencies",
    "supervisorCompetencies",
    "competencies",
  ]),

  independenceRequirements: Object.freeze([
    "humanOversightIndependenceRequirements",
    "supervisorIndependenceRequirements",
    "independenceRequirements",
  ]),

  authorityRequirements: Object.freeze([
    "humanOversightAuthorityRequirements",
    "supervisorAuthorityRequirements",
    "authorityRequirements",
  ]),

  interventionConditions: Object.freeze([
    "humanOversightInterventionConditions",
    "humanInterventionConditions",
    "interventionConditions",
  ]),

  suspensionConditions: Object.freeze([
    "humanOversightSuspensionConditions",
    "humanSuspensionConditions",
    "suspensionConditions",
  ]),

  overrideConditions: Object.freeze([
    "humanOversightOverrideConditions",
    "humanOverrideConditions",
    "overrideConditions",
  ]),

  escalationConditions: Object.freeze([
    "humanOversightEscalationConditions",
    "humanEscalationConditions",
    "escalationConditions",
  ]),

  reassessmentConditions: Object.freeze([
    "humanOversightReassessmentConditions",
    "humanReassessmentConditions",
    "reassessmentConditions",
    "reviewConditions",
  ]),

  lifecycleResponsibilities: Object.freeze([
    "humanOversightLifecycleResponsibilities",
    "humanSupervisionLifecycleResponsibilities",
    "lifecycleResponsibilities",
  ]),

  dependencies: Object.freeze([
    "humanOversightDependencies",
    "oversightDependencies",
    "dependencies",
  ]),

  assumptions: Object.freeze([
    "humanOversightAssumptions",
    "oversightAssumptions",
    "assumptions",
  ]),

  constraints: Object.freeze([
    "humanOversightConstraints",
    "oversightConstraints",
    "constraints",
  ]),

  controls: Object.freeze([
    "humanOversightControls",
    "oversightControls",
    "controls",
  ]),

  measures: Object.freeze([
    "humanOversightMeasures",
    "oversightMeasures",
    "measures",
  ]),

  safeguards: Object.freeze([
    "humanOversightSafeguards",
    "oversightSafeguards",
    "safeguards",
  ]),

  exceptions: Object.freeze([
    "humanOversightExceptions",
    "authorizedHumanOversightExceptions",
    "oversightExceptions",
    "authorizedExceptions",
    "exceptions",
  ]),

  exclusions: Object.freeze([
    "humanOversightExclusions",
    "oversightExclusions",
    "exclusions",
  ]),

  derogations: Object.freeze([
    "humanOversightDerogations",
    "oversightDerogations",
    "derogations",
  ]),

  exceptionAuthorities: Object.freeze([
    "humanOversightExceptionAuthorities",
    "oversightExceptionAuthorities",
    "exceptionAuthorities",
    "derogationAuthorities",
  ]),
});

const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const deepFreeze = (value, visited = new WeakSet()) => {
  if (value === null || typeof value !== "object") {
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
};

const cloneDeterministicValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(cloneDeterministicValue);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = cloneDeterministicValue(value[key]);
        return result;
      }, {});
  }

  return value;
};

const normalizeObject = (value) =>
  isPlainObject(value)
    ? cloneDeterministicValue(value)
    : {};

const normalizeCollection = (value) => {
  if (value === undefined || value === null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map(cloneDeterministicValue);
  }

  return [cloneDeterministicValue(value)];
};

const normalizeIdentifier = (value, fallback) => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (
    typeof value === "number" ||
    typeof value === "bigint" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return fallback;
};

const normalizeStatusValue = (value) => {
  if (typeof value !== "string") {
    return undefined;
  }

  return value
    .trim()
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");
};

const selectFirstDefinedValue = (source, candidateFields) => {
  if (!isPlainObject(source)) {
    return undefined;
  }

  for (const field of candidateFields) {
    if (source[field] !== undefined && source[field] !== null) {
      return source[field];
    }
  }

  return undefined;
};

const readHumanOversightSection = (source) => {
  if (!isPlainObject(source)) {
    return {};
  }

  const directSection = HUMAN_OVERSIGHT_SECTION_FIELDS
    .map((field) => source[field])
    .find(isPlainObject);

  if (directSection) {
    return normalizeObject(directSection);
  }

  const intelligenceSection = isPlainObject(source.intelligence)
    ? source.intelligence
    : EMPTY_OBJECT;

  const nestedSection = HUMAN_OVERSIGHT_SECTION_FIELDS
    .map((field) => intelligenceSection[field])
    .find(isPlainObject);

  return nestedSection
    ? normalizeObject(nestedSection)
    : {};
};

const getEvaluationCandidates = (source) => {
  if (!isPlainObject(source)) {
    return [EMPTY_OBJECT];
  }

  return [
    readHumanOversightSection(source),
    source,
  ];
};

const extractCollection = (sources, candidateFields) =>
  sources.flatMap((source) => {
    const values = getEvaluationCandidates(source).map((candidate) =>
      selectFirstDefinedValue(candidate, candidateFields),
    );

    return values.flatMap(normalizeCollection);
  });

const extractDeclaredBoolean = (sources, candidateFields) => {
  for (const source of sources) {
    for (const candidate of getEvaluationCandidates(source)) {
      for (const field of candidateFields) {
        if (typeof candidate[field] === "boolean") {
          return candidate[field];
        }
      }
    }
  }

  return undefined;
};

const extractDeclaredStatus = (sources) => {
  const statusFields = [
    "humanOversightStatus",
    "oversightStatus",
    "status",
  ];

  for (const source of sources) {
    for (const candidate of getEvaluationCandidates(source)) {
      const normalizedStatus = normalizeStatusValue(
        selectFirstDefinedValue(candidate, statusFields),
      );

      if (!normalizedStatus) {
        continue;
      }

      if (
        [
          "established",
          "defined",
          "compliant",
          "complete",
          "enabled",
          "adequate",
          "sufficient",
          "implemented",
        ].includes(normalizedStatus)
      ) {
        return HUMAN_OVERSIGHT_STATUS.ESTABLISHED;
      }

      if (
        [
          "partially-established",
          "partial",
          "partially-defined",
          "partially-compliant",
          "incomplete",
          "limited",
          "conditional",
        ].includes(normalizedStatus)
      ) {
        return HUMAN_OVERSIGHT_STATUS.PARTIALLY_ESTABLISHED;
      }

      if (
        [
          "not-established",
          "undefined",
          "non-compliant",
          "not-compliant",
          "absent",
          "missing",
          "disabled",
          "inadequate",
          "insufficient",
        ].includes(normalizedStatus)
      ) {
        return HUMAN_OVERSIGHT_STATUS.NOT_ESTABLISHED;
      }

      if (
        [
          "indeterminate",
          "unknown",
          "not-assessed",
          "not-evaluated",
          "undetermined",
        ].includes(normalizedStatus)
      ) {
        return HUMAN_OVERSIGHT_STATUS.INDETERMINATE;
      }
    }
  }

  return undefined;
};

const extractIntelligenceDefinitions = (source, sourceName) => {
  const normalizedSource = normalizeObject(source);

  const candidateCollections = [
    normalizedSource.intelligenceDefinitions,
    normalizedSource.definitions,
    normalizedSource.intelligenceRegistry,
    normalizedSource.registry,
    normalizedSource.intelligence?.definitions,
    normalizedSource.intelligence?.registry,
  ];

  const selectedCollection = candidateCollections.find(Array.isArray);

  if (selectedCollection) {
    return selectedCollection.map((definition, index) => ({
      definition,
      sourceName,
      sourceIndex: index,
    }));
  }

  const candidateDefinition = [
    normalizedSource.intelligenceDefinition,
    normalizedSource.definition,
    normalizedSource.intelligence,
  ].find(isPlainObject);

  if (candidateDefinition) {
    return [{
      definition: candidateDefinition,
      sourceName,
      sourceIndex: 0,
    }];
  }

  return [];
};

const buildIntelligenceRegistry = ({
  metadata,
  configuration,
  policy,
}) => {
  const sourceCollections = [
    ...extractIntelligenceDefinitions(metadata, "metadata"),
    ...extractIntelligenceDefinitions(configuration, "configuration"),
    ...extractIntelligenceDefinitions(policy, "policy"),
  ];

  const registry = new Map();

  sourceCollections.forEach((entry, registryIndex) => {
    const normalizedDefinition = normalizeObject(entry.definition);

    const identifier = normalizeIdentifier(
      normalizedDefinition.id ??
        normalizedDefinition.identifier ??
        normalizedDefinition.key ??
        normalizedDefinition.name,
      `${entry.sourceName}-intelligence-definition-${entry.sourceIndex}`,
    );

    const existingEntry = registry.get(identifier) ?? {
      identifier,
      registryIndex,
      metadata: {},
      configuration: {},
      policy: {},
    };

    existingEntry[entry.sourceName] = normalizedDefinition;
    registry.set(identifier, existingEntry);
  });

  if (registry.size === 0) {
    registry.set("enterprise-intelligence", {
      identifier: "enterprise-intelligence",
      registryIndex: 0,
      metadata: normalizeObject(metadata),
      configuration: normalizeObject(configuration),
      policy: normalizeObject(policy),
    });
  }

  return [...registry.values()].sort((left, right) =>
    left.identifier.localeCompare(right.identifier),
  );
};

const detectHumanOversightIssues = ({
  roles,
  subjects,
  authorities,
  responsibilities,
  humanOversightOwners,
  accountableOwners,
  responsibleOwners,
  interventionPoints,
  decisionRights,
  reviewRights,
  approvalRights,
  interventionRights,
  overrideRights,
  escalationRights,
  humanInTheLoopRequirements,
  humanOnTheLoopRequirements,
  humanInCommandRequirements,
  capabilities,
  competencies,
  independenceRequirements,
  authorityRequirements,
  interventionConditions,
  suspensionConditions,
  overrideConditions,
  escalationConditions,
  lifecycleResponsibilities,
  controls,
  safeguards,
  exceptions,
  exclusions,
  derogations,
  exceptionAuthorities,
}) => {
  const omissions = [];
  const conflicts = [];
  const overlaps = [];
  const inconsistencies = [];

  if (
    roles.length === 0 &&
    subjects.length === 0
  ) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_SUPERVISOR_NOT_DECLARED",
      field: "roles",
      message:
        "No human oversight role or human supervisor is declared.",
    });
  }

  if (humanOversightOwners.length === 0) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_OWNER_NOT_DECLARED",
      field: "humanOversightOwners",
      message: "No human oversight owner is declared.",
    });
  }

  if (accountableOwners.length === 0) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_ACCOUNTABLE_OWNER_NOT_DECLARED",
      field: "accountableOwners",
      message:
        "No accountable owner for human oversight is declared.",
    });
  }

  if (responsibleOwners.length === 0) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_RESPONSIBLE_OWNER_NOT_DECLARED",
      field: "responsibleOwners",
      message:
        "No responsible owner for human oversight is declared.",
    });
  }

  if (
    authorities.length === 0 &&
    authorityRequirements.length === 0
  ) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_AUTHORITY_NOT_DECLARED",
      field: "authorities",
      message:
        "No human oversight authority or authority requirement is declared.",
    });
  }

  if (responsibilities.length === 0) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_RESPONSIBILITIES_NOT_DECLARED",
      field: "responsibilities",
      message:
        "No human oversight responsibilities are declared.",
    });
  }

  if (interventionPoints.length === 0) {
    omissions.push({
      code: "HUMAN_INTERVENTION_POINTS_NOT_DECLARED",
      field: "interventionPoints",
      message:
        "No human intervention points are declared.",
    });
  }

  if (
    interventionRights.length === 0 &&
    overrideRights.length === 0 &&
    escalationRights.length === 0
  ) {
    omissions.push({
      code: "HUMAN_INTERVENTION_RIGHTS_NOT_DECLARED",
      field: "interventionRights",
      message:
        "No intervention, override or escalation rights are declared.",
    });
  }

  if (
    humanInTheLoopRequirements.length === 0 &&
    humanOnTheLoopRequirements.length === 0 &&
    humanInCommandRequirements.length === 0
  ) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_MODEL_NOT_DECLARED",
      field: "humanInTheLoopRequirements",
      message:
        "No human-in-the-loop, human-on-the-loop or human-in-command requirement is declared.",
    });
  }

  if (
    capabilities.length === 0 &&
    competencies.length === 0
  ) {
    omissions.push({
      code: "HUMAN_SUPERVISOR_COMPETENCE_NOT_DECLARED",
      field: "competencies",
      message:
        "No capability or competence requirement for human supervisors is declared.",
    });
  }

  if (independenceRequirements.length === 0) {
    omissions.push({
      code: "HUMAN_SUPERVISOR_INDEPENDENCE_NOT_DECLARED",
      field: "independenceRequirements",
      message:
        "No independence requirement for human supervisors is declared.",
    });
  }

  if (
    interventionConditions.length === 0 &&
    suspensionConditions.length === 0 &&
    overrideConditions.length === 0 &&
    escalationConditions.length === 0
  ) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_ACTION_CONDITIONS_NOT_DECLARED",
      field: "interventionConditions",
      message:
        "No intervention, suspension, override or escalation condition is declared.",
    });
  }

  if (lifecycleResponsibilities.length === 0) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_LIFECYCLE_RESPONSIBILITIES_NOT_DECLARED",
      field: "lifecycleResponsibilities",
      message:
        "No human oversight lifecycle responsibilities are declared.",
    });
  }

  if (
    controls.length === 0 &&
    safeguards.length === 0
  ) {
    omissions.push({
      code: "HUMAN_OVERSIGHT_CONTROLS_NOT_DECLARED",
      field: "controls",
      message:
        "No human oversight control or safeguard is declared.",
    });
  }

  if (
    overrideRights.length > 0 &&
    overrideConditions.length === 0
  ) {
    inconsistencies.push({
      code: "OVERRIDE_RIGHTS_WITHOUT_CONDITIONS",
      field: "overrideConditions",
      message:
        "Override rights are declared without corresponding override conditions.",
    });
  }

  if (
    escalationRights.length > 0 &&
    escalationConditions.length === 0
  ) {
    inconsistencies.push({
      code: "ESCALATION_RIGHTS_WITHOUT_CONDITIONS",
      field: "escalationConditions",
      message:
        "Escalation rights are declared without corresponding escalation conditions.",
    });
  }

  if (
    decisionRights.length > 0 &&
    authorities.length === 0 &&
    authorityRequirements.length === 0
  ) {
    inconsistencies.push({
      code: "DECISION_RIGHTS_WITHOUT_AUTHORITY",
      field: "decisionRights",
      message:
        "Decision rights are declared without corresponding human authority declarations.",
    });
  }

  if (
    approvalRights.length > 0 &&
    accountableOwners.length === 0
  ) {
    inconsistencies.push({
      code: "APPROVAL_RIGHTS_WITHOUT_ACCOUNTABLE_OWNER",
      field: "approvalRights",
      message:
        "Approval rights are declared without an accountable human oversight owner.",
    });
  }

  const declaredExceptionCount =
    exceptions.length +
    exclusions.length +
    derogations.length;

  if (
    declaredExceptionCount > 0 &&
    exceptionAuthorities.length === 0
  ) {
    inconsistencies.push({
      code: "HUMAN_OVERSIGHT_EXCEPTION_WITHOUT_AUTHORITY",
      field: "exceptionAuthorities",
      message:
        "Human oversight exceptions, exclusions or derogations are declared without corresponding authorities.",
    });
  }

  if (
    humanInTheLoopRequirements.length > 0 &&
    humanOnTheLoopRequirements.length > 0 &&
    humanInCommandRequirements.length === 0
  ) {
    overlaps.push({
      code: "MULTIPLE_OVERSIGHT_MODELS_WITHOUT_COMMAND_REQUIREMENT",
      field: "humanInCommandRequirements",
      message:
        "Multiple human oversight models are declared without a human-in-command requirement.",
    });
  }

  if (
    reviewRights.length > 0 &&
    approvalRights.length > 0 &&
    responsibilities.length === 0
  ) {
    conflicts.push({
      code: "REVIEW_APPROVAL_RIGHTS_WITHOUT_RESPONSIBILITY_ALLOCATION",
      field: "responsibilities",
      message:
        "Review and approval rights coexist without declared responsibility allocation.",
    });
  }

  return {
    omissions,
    conflicts,
    overlaps,
    inconsistencies,
  };
};

const determineHumanOversightStatus = ({
  sources,
  humanOversightOwners,
  accountableOwners,
  responsibleOwners,
  roles,
  subjects,
  interventionPoints,
  interventionRights,
  overrideRights,
  escalationRights,
  capabilities,
  competencies,
  controls,
  safeguards,
  issues,
}) => {
  const declaredStatus = extractDeclaredStatus(sources);

  if (declaredStatus !== undefined) {
    return declaredStatus;
  }

  const declaredEstablished = extractDeclaredBoolean(sources, [
    "humanOversightEstablished",
    "oversightEstablished",
    "humanOversightEnabled",
    "humanOversightCompliant",
    "meetsHumanOversightRequirements",
  ]);

  if (declaredEstablished === true) {
    return HUMAN_OVERSIGHT_STATUS.ESTABLISHED;
  }

  if (declaredEstablished === false) {
    return HUMAN_OVERSIGHT_STATUS.NOT_ESTABLISHED;
  }

  const issueCount =
    issues.omissions.length +
    issues.conflicts.length +
    issues.overlaps.length +
    issues.inconsistencies.length;

  const hasDeclaredOwnership =
    humanOversightOwners.length > 0 &&
    accountableOwners.length > 0 &&
    responsibleOwners.length > 0;

  const hasDeclaredSupervision =
    roles.length > 0 ||
    subjects.length > 0;

  const hasDeclaredIntervention =
    interventionPoints.length > 0 &&
    (
      interventionRights.length > 0 ||
      overrideRights.length > 0 ||
      escalationRights.length > 0
    );

  const hasDeclaredCompetence =
    capabilities.length > 0 ||
    competencies.length > 0;

  const hasDeclaredSafeguards =
    controls.length > 0 ||
    safeguards.length > 0;

  if (
    issueCount === 0 &&
    hasDeclaredOwnership &&
    hasDeclaredSupervision &&
    hasDeclaredIntervention &&
    hasDeclaredCompetence &&
    hasDeclaredSafeguards
  ) {
    return HUMAN_OVERSIGHT_STATUS.ESTABLISHED;
  }

  if (
    hasDeclaredOwnership ||
    hasDeclaredSupervision ||
    hasDeclaredIntervention ||
    hasDeclaredCompetence ||
    hasDeclaredSafeguards
  ) {
    return HUMAN_OVERSIGHT_STATUS.PARTIALLY_ESTABLISHED;
  }

  if (issueCount > 0) {
    return HUMAN_OVERSIGHT_STATUS.NOT_ESTABLISHED;
  }

  return HUMAN_OVERSIGHT_STATUS.INDETERMINATE;
};

const evaluateIntelligenceHumanOversight = (registryEntry) => {
  const metadata = normalizeObject(registryEntry.metadata);
  const configuration = normalizeObject(registryEntry.configuration);
  const policy = normalizeObject(registryEntry.policy);

  const sources = [
    metadata,
    configuration,
    policy,
  ];

  const principles = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.principles,
  );

  const requirements = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.requirements,
  );

  const criteria = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.criteria,
  );

  const scopes = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.scopes,
  );

  const classifications = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.classifications,
  );

  const roles = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.roles,
  );

  const subjects = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.subjects,
  );

  const stakeholders = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.stakeholders,
  );

  const authorities = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.authorities,
  );

  const responsibilities = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.responsibilities,
  );

  const humanOversightOwners = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.humanOversightOwners,
  );

  const accountableOwners = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.accountableOwners,
  );

  const responsibleOwners = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.responsibleOwners,
  );

  const levels = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.levels,
  );

  const modes = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.modes,
  );

  const conditions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.conditions,
  );

  const interventionPoints = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.interventionPoints,
  );

  const supervisionObligations = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.supervisionObligations,
  );

  const reviewObligations = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.reviewObligations,
  );

  const approvalObligations = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.approvalObligations,
  );

  const controlObligations = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.controlObligations,
  );

  const decisionRights = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.decisionRights,
  );

  const reviewRights = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.reviewRights,
  );

  const approvalRights = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.approvalRights,
  );

  const interventionRights = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.interventionRights,
  );

  const overrideRights = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.overrideRights,
  );

  const escalationRights = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.escalationRights,
  );

  const humanInTheLoopRequirements = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.humanInTheLoopRequirements,
  );

  const humanOnTheLoopRequirements = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.humanOnTheLoopRequirements,
  );

  const humanInCommandRequirements = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.humanInCommandRequirements,
  );

  const capabilities = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.capabilities,
  );

  const competencies = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.competencies,
  );

  const independenceRequirements = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.independenceRequirements,
  );

  const authorityRequirements = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.authorityRequirements,
  );

  const interventionConditions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.interventionConditions,
  );

  const suspensionConditions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.suspensionConditions,
  );

  const overrideConditions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.overrideConditions,
  );

  const escalationConditions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.escalationConditions,
  );

  const reassessmentConditions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.reassessmentConditions,
  );

  const lifecycleResponsibilities = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.lifecycleResponsibilities,
  );

  const dependencies = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.dependencies,
  );

  const assumptions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.assumptions,
  );

  const constraints = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.constraints,
  );

  const controls = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.controls,
  );

  const measures = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.measures,
  );

  const safeguards = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.safeguards,
  );

  const exceptions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.exceptions,
  );

  const exclusions = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.exclusions,
  );

  const derogations = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.derogations,
  );

  const exceptionAuthorities = extractCollection(
    sources,
    HUMAN_OVERSIGHT_FIELDS.exceptionAuthorities,
  );

  const issues = detectHumanOversightIssues({
    roles,
    subjects,
    authorities,
    responsibilities,
    humanOversightOwners,
    accountableOwners,
    responsibleOwners,
    interventionPoints,
    decisionRights,
    reviewRights,
    approvalRights,
    interventionRights,
    overrideRights,
    escalationRights,
    humanInTheLoopRequirements,
    humanOnTheLoopRequirements,
    humanInCommandRequirements,
    capabilities,
    competencies,
    independenceRequirements,
    authorityRequirements,
    interventionConditions,
    suspensionConditions,
    overrideConditions,
    escalationConditions,
    lifecycleResponsibilities,
    controls,
    safeguards,
    exceptions,
    exclusions,
    derogations,
    exceptionAuthorities,
  });

  const status = determineHumanOversightStatus({
    sources,
    humanOversightOwners,
    accountableOwners,
    responsibleOwners,
    roles,
    subjects,
    interventionPoints,
    interventionRights,
    overrideRights,
    escalationRights,
    capabilities,
    competencies,
    controls,
    safeguards,
    issues,
  });

  return {
    intelligenceDefinitionId: registryEntry.identifier,
    status,

    declaration: {
      principles,
      requirements,
      criteria,
      scopes,
      classifications,
    },

    supervision: {
      roles,
      subjects,
      stakeholders,
      authorities,
      responsibilities,
    },

    ownership: {
      humanOversightOwners,
      accountableOwners,
      responsibleOwners,
    },

    operatingModel: {
      levels,
      modes,
      conditions,
      interventionPoints,
    },

    obligations: {
      supervisionObligations,
      reviewObligations,
      approvalObligations,
      controlObligations,
    },

    rights: {
      decisionRights,
      reviewRights,
      approvalRights,
      interventionRights,
      overrideRights,
      escalationRights,
    },

    oversightModels: {
      humanInTheLoopRequirements,
      humanOnTheLoopRequirements,
      humanInCommandRequirements,
    },

    supervisorRequirements: {
      capabilities,
      competencies,
      independenceRequirements,
      authorityRequirements,
    },

    actionConditions: {
      interventionConditions,
      suspensionConditions,
      overrideConditions,
      escalationConditions,
      reassessmentConditions,
    },

    lifecycle: {
      responsibilities: lifecycleResponsibilities,
    },

    context: {
      dependencies,
      assumptions,
      constraints,
      conditions,
    },

    assurance: {
      controls,
      measures,
      safeguards,
    },

    exceptions: {
      exceptions,
      exclusions,
      derogations,
      authorities: exceptionAuthorities,
    },

    findings: issues,
  };
};

const buildSummary = (evaluations) => {
  const statusCounts = evaluations.reduce(
    (counts, evaluation) => {
      counts[evaluation.status] += 1;
      return counts;
    },
    {
      [HUMAN_OVERSIGHT_STATUS.ESTABLISHED]: 0,
      [HUMAN_OVERSIGHT_STATUS.PARTIALLY_ESTABLISHED]: 0,
      [HUMAN_OVERSIGHT_STATUS.NOT_ESTABLISHED]: 0,
      [HUMAN_OVERSIGHT_STATUS.INDETERMINATE]: 0,
    },
  );

  const findingCounts = evaluations.reduce(
    (counts, evaluation) => {
      counts.omissions += evaluation.findings.omissions.length;
      counts.conflicts += evaluation.findings.conflicts.length;
      counts.overlaps += evaluation.findings.overlaps.length;
      counts.inconsistencies +=
        evaluation.findings.inconsistencies.length;

      return counts;
    },
    {
      omissions: 0,
      conflicts: 0,
      overlaps: 0,
      inconsistencies: 0,
    },
  );

  return {
    evaluatedDefinitions: evaluations.length,
    statusCounts,
    findingCounts,
    totalFindings:
      findingCounts.omissions +
      findingCounts.conflicts +
      findingCounts.overlaps +
      findingCounts.inconsistencies,
  };
};

export class AIEnterprisePipelineIntelligenceHumanOversightStage {
  static stageName =
    "AIEnterprisePipelineIntelligenceHumanOversightStage";

  static domain = "intelligence";

  static responsibility = "human-oversight";

  execute({
    metadata = EMPTY_OBJECT,
    configuration = EMPTY_OBJECT,
    policy = EMPTY_OBJECT,
  } = EMPTY_OBJECT) {
    const normalizedInput = {
      metadata: normalizeObject(metadata),
      configuration: normalizeObject(configuration),
      policy: normalizeObject(policy),
    };

    const registry = buildIntelligenceRegistry(normalizedInput);

    const evaluations = registry
      .map(evaluateIntelligenceHumanOversight)
      .sort((left, right) =>
        left.intelligenceDefinitionId.localeCompare(
          right.intelligenceDefinitionId,
        ),
      );

    const report = {
      reportType: HUMAN_OVERSIGHT_REPORT_TYPE,
      reportName:
        "Enterprise Intelligence Human Oversight Report",
      domain: AIEnterprisePipelineIntelligenceHumanOversightStage.domain,
      stage:
        AIEnterprisePipelineIntelligenceHumanOversightStage.stageName,
      responsibility:
        AIEnterprisePipelineIntelligenceHumanOversightStage.responsibility,
      deterministic: true,
      immutable: true,
      declarativeOnly: true,
      inputScope: [
        "metadata",
        "configuration",
        "policy",
      ],
      summary: buildSummary(evaluations),
      evaluations,
    };

    return deepFreeze(report);
  }

  evaluate(input = EMPTY_OBJECT) {
    return this.execute(input);
  }

  run(input = EMPTY_OBJECT) {
    return this.execute(input);
  }
}

export default AIEnterprisePipelineIntelligenceHumanOversightStage;