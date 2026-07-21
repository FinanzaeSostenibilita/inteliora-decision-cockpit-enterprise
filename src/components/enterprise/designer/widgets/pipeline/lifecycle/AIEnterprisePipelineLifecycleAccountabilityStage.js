/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Lifecycle Accountability Stage
 *
 * Declarative Enterprise stage responsible for deterministic assessment of
 * lifecycle accountability metadata, ownership, responsibility attribution,
 * evidence, traceability, governance alignment and declared accountability
 * gaps.
 *
 * Architectural guarantees:
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-aware;
 * - registry-aware;
 * - governance-aware;
 * - compliance-aware;
 * - security-aware;
 * - transparency-aware;
 * - accountability-aware;
 * - autonomous and dependency-free.
 *
 * This stage does not:
 * - assign runtime responsibilities;
 * - modify roles, mandates, delegations or authorities;
 * - execute approvals or workflows;
 * - activate runtime escalations;
 * - send notifications;
 * - mutate registries;
 * - access external sources;
 * - access the Enterprise Kernel.
 */

const LIFECYCLE_ACCOUNTABILITY_STAGE_NAME =
  "AIEnterprisePipelineLifecycleAccountabilityStage";

const LIFECYCLE_ACCOUNTABILITY_STAGE_VERSION = "2.0.0";

const LIFECYCLE_ACCOUNTABILITY_STAGE_DOMAIN = "lifecycle";

const LIFECYCLE_ACCOUNTABILITY_STAGE_CAPABILITY = "accountability";

const LIFECYCLE_ACCOUNTABILITY_STAGE_MODE = "declarative-assessment";

const DEFAULT_ACCOUNTABILITY_CONFIGURATION = Object.freeze({
  strict: true,

  acceptedAccountabilityPostures: Object.freeze([
    "defined",
    "established",
    "managed",
    "controlled",
    "assured",
    "monitored",
    "reviewed",
    "approved",
  ]),

  acceptedAccountabilityStatuses: Object.freeze([
    "draft",
    "defined",
    "active",
    "under-review",
    "approved",
    "conditionally-approved",
    "suspended",
    "expired",
    "retired",
  ]),

  acceptedClassifications: Object.freeze([
    "public",
    "internal",
    "confidential",
    "restricted",
    "regulated",
    "critical",
  ]),

  requiredMetadataFields: Object.freeze([
    "id",
    "name",
    "version",
    "status",
  ]),

  requiredAccountabilityFields: Object.freeze([
    "scope",
    "classification",
    "posture",
  ]),

  requiredOwnershipFields: Object.freeze([
    "accountableOwner",
    "responsibleOwner",
    "decisionOwner",
    "riskOwner",
    "controlOwner",
    "businessOwner",
    "technicalOwner",
  ]),

  extendedOwnershipFields: Object.freeze([
    "dataOwner",
    "modelOwner",
    "processOwner",
    "systemOwner",
    "serviceOwner",
    "governanceOwner",
    "complianceOwner",
    "securityOwner",
    "transparencyOwner",
    "humanOversightOwner",
  ]),

  requiredResponsibilityFields: Object.freeze([
    "roles",
    "responsibilities",
    "mandates",
    "authorities",
  ]),

  requiredAttributionFields: Object.freeze([
    "decisions",
    "actions",
    "outcomes",
    "impacts",
    "risks",
    "controls",
  ]),

  requiredEvidenceFields: Object.freeze([
    "evidence",
    "traceability",
    "provenance",
    "auditability",
  ]),

  requiredCriteriaFields: Object.freeze([
    "responsibility",
    "attribution",
    "approval",
    "escalation",
    "challenge",
  ]),

  requiredAlignmentCapabilities: Object.freeze([
    "registry",
    "governance",
    "compliance",
    "security",
    "transparency",
    "accountability",
  ]),

  criticalCheckIds: Object.freeze([
    "accountability-metadata",
    "accountability-scope",
    "accountability-posture",
    "accountable-owner",
    "responsible-owner",
    "decision-owner",
    "risk-owner",
    "control-owner",
    "responsibility-model",
    "attribution-model",
    "evidence-and-traceability",
    "accountability-status",
    "registry-alignment",
    "governance-alignment",
    "compliance-alignment",
    "security-alignment",
    "transparency-alignment",
    "accountability-alignment",
  ]),
});

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const normalizeString = (value) =>
  isNonEmptyString(value) ? value.trim() : null;

const normalizeToken = (value) => {
  const normalized = normalizeString(value);

  return normalized
    ? normalized.toLowerCase().replace(/[\s_]+/g, "-")
    : null;
};

const toArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === null || value === undefined) {
    return [];
  }

  return [value];
};

const hasDeclaredValue = (value) => {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.some(hasDeclaredValue);
  }

  if (isObject(value)) {
    return Object.keys(value).some((key) => hasDeclaredValue(value[key]));
  }

  return typeof value === "number" || typeof value === "boolean";
};

const stableUniqueStrings = (values) =>
  Object.freeze(
    Array.from(
      new Set(
        toArray(values)
          .map((value) => normalizeString(value))
          .filter(Boolean),
      ),
    ).sort((left, right) => left.localeCompare(right)),
  );

const stableUniqueTokens = (values) =>
  Object.freeze(
    Array.from(
      new Set(
        toArray(values)
          .map((value) => normalizeToken(value))
          .filter(Boolean),
      ),
    ).sort((left, right) => left.localeCompare(right)),
  );

const getPath = (source, path) => {
  if (!source || !isNonEmptyString(path)) {
    return undefined;
  }

  return path.split(".").reduce((current, segment) => {
    if (
      current === null ||
      current === undefined ||
      (typeof current !== "object" && !Array.isArray(current))
    ) {
      return undefined;
    }

    return current[segment];
  }, source);
};

const firstDeclared = (source, paths, fallback = undefined) => {
  for (const path of paths) {
    const value = getPath(source, path);

    if (hasDeclaredValue(value)) {
      return value;
    }
  }

  return fallback;
};

const collectDeclared = (source, paths) => {
  const values = [];

  for (const path of paths) {
    const value = getPath(source, path);

    if (Array.isArray(value)) {
      values.push(...value);
    } else if (hasDeclaredValue(value)) {
      values.push(value);
    }
  }

  return values;
};

const deterministicCopy = (value, seen = new WeakSet()) => {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value === undefined) {
    return null;
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) {
      return null;
    }

    seen.add(value);

    const copied = value.map((item) => deterministicCopy(item, seen));

    seen.delete(value);

    return copied;
  }

  if (isObject(value)) {
    if (seen.has(value)) {
      return null;
    }

    seen.add(value);

    const copied = Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .reduce((accumulator, key) => {
        const item = value[key];

        if (
          typeof item !== "function" &&
          typeof item !== "symbol" &&
          typeof item !== "bigint"
        ) {
          accumulator[key] = deterministicCopy(item, seen);
        }

        return accumulator;
      }, {});

    seen.delete(value);

    return copied;
  }

  return null;
};

const deepFreeze = (value, seen = new WeakSet()) => {
  if (
    value === null ||
    value === undefined ||
    (typeof value !== "object" && typeof value !== "function")
  ) {
    return value;
  }

  if (seen.has(value)) {
    return value;
  }

  seen.add(value);

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key], seen);
  });

  return Object.freeze(value);
};

const mergeConfiguration = (configuration) => {
  const safeConfiguration = isObject(configuration)
    ? deterministicCopy(configuration)
    : {};

  return deepFreeze({
    ...DEFAULT_ACCOUNTABILITY_CONFIGURATION,
    ...safeConfiguration,

    acceptedAccountabilityPostures: stableUniqueTokens(
      safeConfiguration.acceptedAccountabilityPostures ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.acceptedAccountabilityPostures,
    ),

    acceptedAccountabilityStatuses: stableUniqueTokens(
      safeConfiguration.acceptedAccountabilityStatuses ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.acceptedAccountabilityStatuses,
    ),

    acceptedClassifications: stableUniqueTokens(
      safeConfiguration.acceptedClassifications ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.acceptedClassifications,
    ),

    requiredMetadataFields: stableUniqueStrings(
      safeConfiguration.requiredMetadataFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredMetadataFields,
    ),

    requiredAccountabilityFields: stableUniqueStrings(
      safeConfiguration.requiredAccountabilityFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredAccountabilityFields,
    ),

    requiredOwnershipFields: stableUniqueStrings(
      safeConfiguration.requiredOwnershipFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredOwnershipFields,
    ),

    extendedOwnershipFields: stableUniqueStrings(
      safeConfiguration.extendedOwnershipFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.extendedOwnershipFields,
    ),

    requiredResponsibilityFields: stableUniqueStrings(
      safeConfiguration.requiredResponsibilityFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredResponsibilityFields,
    ),

    requiredAttributionFields: stableUniqueStrings(
      safeConfiguration.requiredAttributionFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredAttributionFields,
    ),

    requiredEvidenceFields: stableUniqueStrings(
      safeConfiguration.requiredEvidenceFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredEvidenceFields,
    ),

    requiredCriteriaFields: stableUniqueStrings(
      safeConfiguration.requiredCriteriaFields ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredCriteriaFields,
    ),

    requiredAlignmentCapabilities: stableUniqueTokens(
      safeConfiguration.requiredAlignmentCapabilities ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.requiredAlignmentCapabilities,
    ),

    criticalCheckIds: stableUniqueStrings(
      safeConfiguration.criticalCheckIds ??
        DEFAULT_ACCOUNTABILITY_CONFIGURATION.criticalCheckIds,
    ),
  });
};

const createCheck = ({
  id,
  category,
  label,
  declared,
  required = true,
  critical = false,
  evidence = [],
  details = {},
}) => {
  const normalizedEvidence = stableUniqueStrings(
    toArray(evidence).filter(
      (item) =>
        typeof item === "string" ||
        typeof item === "number" ||
        typeof item === "boolean",
    ),
  );

  const status = declared ? "satisfied" : required ? "missing" : "undeclared";

  return deepFreeze({
    id,
    category,
    label,
    required: Boolean(required),
    critical: Boolean(critical),
    declared: Boolean(declared),
    status,
    evidence: normalizedEvidence,
    details: deterministicCopy(details),
  });
};

const createDeclaredIssue = ({
  id,
  type,
  severity,
  category,
  message,
  relatedChecks = [],
  source = "lifecycle-accountability-assessment",
}) =>
  deepFreeze({
    id,
    type,
    severity,
    category,
    message,
    relatedChecks: stableUniqueStrings(relatedChecks),
    source,
    runtimeAction: false,
  });

const normalizeNamedEntries = (value) => {
  const entries = toArray(value)
    .map((entry) => {
      if (isNonEmptyString(entry)) {
        return {
          id: normalizeToken(entry),
          name: normalizeString(entry),
          status: "declared",
        };
      }

      if (!isObject(entry)) {
        return null;
      }

      const name = normalizeString(
        entry.name ??
          entry.id ??
          entry.code ??
          entry.title ??
          entry.role ??
          entry.owner,
      );

      if (!name) {
        return null;
      }

      return {
        ...deterministicCopy(entry),
        id: normalizeToken(entry.id ?? entry.code ?? name),
        name,
        status: normalizeToken(entry.status) ?? "declared",
      };
    })
    .filter(Boolean)
    .sort((left, right) => {
      const leftKey = `${left.id ?? ""}:${left.name ?? ""}`;
      const rightKey = `${right.id ?? ""}:${right.name ?? ""}`;

      return leftKey.localeCompare(rightKey);
    });

  return deepFreeze(entries);
};

const normalizeOwner = (value) => {
  if (isNonEmptyString(value)) {
    return deepFreeze({
      id: normalizeToken(value),
      name: normalizeString(value),
      role: null,
      mandate: null,
      authority: null,
      status: "declared",
    });
  }

  if (!isObject(value)) {
    return null;
  }

  const name = normalizeString(
    value.name ??
      value.id ??
      value.owner ??
      value.role ??
      value.title ??
      value.code,
  );

  if (!name) {
    return null;
  }

  return deepFreeze({
    id: normalizeToken(value.id ?? value.code ?? name),
    name,
    role: normalizeString(value.role ?? value.title),
    mandate: deterministicCopy(value.mandate ?? null),
    authority: deterministicCopy(value.authority ?? null),
    delegation: deterministicCopy(value.delegation ?? null),
    status: normalizeToken(value.status) ?? "declared",
    metadata: deterministicCopy(value.metadata ?? {}),
  });
};

const createOwnerMap = (accountability, configuration) => {
  const ownershipPaths = {
    accountableOwner: [
      "ownership.accountableOwner",
      "owners.accountableOwner",
      "raci.accountable",
      "accountableOwner",
      "accountabilityOwner",
    ],

    responsibleOwner: [
      "ownership.responsibleOwner",
      "owners.responsibleOwner",
      "raci.responsible",
      "responsibleOwner",
    ],

    consultedParties: [
      "ownership.consultedParties",
      "owners.consultedParties",
      "raci.consulted",
      "consultedParties",
    ],

    informedParties: [
      "ownership.informedParties",
      "owners.informedParties",
      "raci.informed",
      "informedParties",
    ],

    decisionOwner: [
      "ownership.decisionOwner",
      "owners.decisionOwner",
      "decisionOwner",
    ],

    riskOwner: [
      "ownership.riskOwner",
      "owners.riskOwner",
      "riskOwner",
    ],

    controlOwner: [
      "ownership.controlOwner",
      "owners.controlOwner",
      "controlOwner",
    ],

    dataOwner: [
      "ownership.dataOwner",
      "owners.dataOwner",
      "dataOwner",
    ],

    modelOwner: [
      "ownership.modelOwner",
      "owners.modelOwner",
      "modelOwner",
    ],

    processOwner: [
      "ownership.processOwner",
      "owners.processOwner",
      "processOwner",
    ],

    systemOwner: [
      "ownership.systemOwner",
      "owners.systemOwner",
      "systemOwner",
    ],

    serviceOwner: [
      "ownership.serviceOwner",
      "owners.serviceOwner",
      "serviceOwner",
    ],

    businessOwner: [
      "ownership.businessOwner",
      "owners.businessOwner",
      "businessOwner",
    ],

    technicalOwner: [
      "ownership.technicalOwner",
      "owners.technicalOwner",
      "technicalOwner",
    ],

    governanceOwner: [
      "ownership.governanceOwner",
      "owners.governanceOwner",
      "governanceOwner",
    ],

    complianceOwner: [
      "ownership.complianceOwner",
      "owners.complianceOwner",
      "complianceOwner",
    ],

    securityOwner: [
      "ownership.securityOwner",
      "owners.securityOwner",
      "securityOwner",
    ],

    transparencyOwner: [
      "ownership.transparencyOwner",
      "owners.transparencyOwner",
      "transparencyOwner",
    ],

    humanOversightOwner: [
      "ownership.humanOversightOwner",
      "owners.humanOversightOwner",
      "humanOversightOwner",
    ],
  };

  const owners = Object.keys(ownershipPaths)
    .sort((left, right) => left.localeCompare(right))
    .reduce((accumulator, ownerType) => {
      const value = firstDeclared(accountability, ownershipPaths[ownerType]);

      accumulator[ownerType] =
        ownerType === "consultedParties" || ownerType === "informedParties"
          ? normalizeNamedEntries(value)
          : normalizeOwner(value);

      return accumulator;
    }, {});

  const requiredOwnerTypes = new Set(configuration.requiredOwnershipFields);

  const extendedOwnerTypes = new Set(configuration.extendedOwnershipFields);

  const ownershipCoverage = Object.keys(owners)
    .sort((left, right) => left.localeCompare(right))
    .map((ownerType) => {
      const owner = owners[ownerType];

      return deepFreeze({
        ownerType,
        required: requiredOwnerTypes.has(ownerType),
        extended: extendedOwnerTypes.has(ownerType),
        declared: Array.isArray(owner)
          ? owner.length > 0
          : hasDeclaredValue(owner),
      });
    });

  return deepFreeze({
    owners,
    coverage: ownershipCoverage,
  });
};

const normalizeAlignment = (input, accountability) => {
  const declaredAlignment = firstDeclared(
    accountability,
    ["alignment", "alignments"],
    firstDeclared(input, [
      "alignment",
      "alignments",
      "metadata.alignment",
      "metadata.alignments",
    ]),
  );

  const source = isObject(declaredAlignment) ? declaredAlignment : {};

  const capabilityPaths = {
    registry: [
      "registry",
      "registryAlignment",
      "registry.alignment",
      "registry.status",
    ],

    governance: [
      "governance",
      "governanceAlignment",
      "governance.alignment",
      "governance.status",
    ],

    compliance: [
      "compliance",
      "complianceAlignment",
      "compliance.alignment",
      "compliance.status",
    ],

    security: [
      "security",
      "securityAlignment",
      "security.alignment",
      "security.status",
    ],

    transparency: [
      "transparency",
      "transparencyAlignment",
      "transparency.alignment",
      "transparency.status",
    ],

    accountability: [
      "accountability",
      "accountabilityAlignment",
      "accountability.alignment",
      "accountability.status",
    ],
  };

  return deepFreeze(
    Object.keys(capabilityPaths)
      .sort((left, right) => left.localeCompare(right))
      .reduce((accumulator, capability) => {
        const value = firstDeclared(source, capabilityPaths[capability]);

        accumulator[capability] = deepFreeze({
          capability,
          declared: hasDeclaredValue(value),
          status:
            normalizeToken(
              isObject(value)
                ? value.status ?? value.alignment ?? value.posture
                : value,
            ) ?? (hasDeclaredValue(value) ? "declared" : "undeclared"),
          evidence: normalizeNamedEntries(
            isObject(value)
              ? value.evidence ?? value.references ?? value.controls
              : [],
          ),
          declaration: deterministicCopy(value ?? null),
        });

        return accumulator;
      }, {}),
  );
};

const calculateCoverage = (checks) => {
  const requiredChecks = checks.filter((check) => check.required);
  const satisfiedRequiredChecks = requiredChecks.filter(
    (check) => check.declared,
  );

  const criticalChecks = checks.filter((check) => check.critical);
  const satisfiedCriticalChecks = criticalChecks.filter(
    (check) => check.declared,
  );

  const percentage =
    requiredChecks.length === 0
      ? 100
      : Number(
          (
            (satisfiedRequiredChecks.length / requiredChecks.length) *
            100
          ).toFixed(2),
        );

  const criticalPercentage =
    criticalChecks.length === 0
      ? 100
      : Number(
          (
            (satisfiedCriticalChecks.length / criticalChecks.length) *
            100
          ).toFixed(2),
        );

  return deepFreeze({
    totalChecks: checks.length,
    declaredChecks: checks.filter((check) => check.declared).length,
    missingChecks: checks.filter(
      (check) => check.required && !check.declared,
    ).length,
    requiredChecks: requiredChecks.length,
    satisfiedRequiredChecks: satisfiedRequiredChecks.length,
    criticalChecks: criticalChecks.length,
    satisfiedCriticalChecks: satisfiedCriticalChecks.length,
    percentage,
    criticalPercentage,
  });
};

const determineAssessmentStatus = ({
  checks,
  declaredGaps,
  declaredRisks,
  configuration,
}) => {
  const missingCriticalChecks = checks.filter(
    (check) => check.critical && !check.declared,
  );

  const missingRequiredChecks = checks.filter(
    (check) => check.required && !check.declared,
  );

  const highOrCriticalRisks = declaredRisks.filter((risk) =>
    ["high", "critical"].includes(normalizeToken(risk.severity)),
  );

  if (
    missingCriticalChecks.length > 0 ||
    highOrCriticalRisks.length > 0 ||
    (configuration.strict && declaredGaps.length > 0)
  ) {
    return "not-assured";
  }

  if (missingRequiredChecks.length > 0 || declaredRisks.length > 0) {
    return "partially-assured";
  }

  return "assured";
};

export class AIEnterprisePipelineLifecycleAccountabilityStage {
  #configuration;

  constructor(configuration = {}) {
    this.#configuration = mergeConfiguration(configuration);

    Object.freeze(this);
  }

  static get stageName() {
    return LIFECYCLE_ACCOUNTABILITY_STAGE_NAME;
  }

  static get stageVersion() {
    return LIFECYCLE_ACCOUNTABILITY_STAGE_VERSION;
  }

  static get domain() {
    return LIFECYCLE_ACCOUNTABILITY_STAGE_DOMAIN;
  }

  static get capability() {
    return LIFECYCLE_ACCOUNTABILITY_STAGE_CAPABILITY;
  }

  static get mode() {
    return LIFECYCLE_ACCOUNTABILITY_STAGE_MODE;
  }

  static get metadata() {
    return deepFreeze({
      name: LIFECYCLE_ACCOUNTABILITY_STAGE_NAME,
      version: LIFECYCLE_ACCOUNTABILITY_STAGE_VERSION,
      domain: LIFECYCLE_ACCOUNTABILITY_STAGE_DOMAIN,
      capability: LIFECYCLE_ACCOUNTABILITY_STAGE_CAPABILITY,
      mode: LIFECYCLE_ACCOUNTABILITY_STAGE_MODE,

      characteristics: Object.freeze([
        "immutable",
        "deterministic",
        "side-effect-free",
        "metadata-driven",
        "configuration-driven",
        "policy-aware",
        "registry-aware",
        "governance-aware",
        "compliance-aware",
        "security-aware",
        "transparency-aware",
        "accountability-aware",
      ]),

      runtimeEffects: false,
      externalAccess: false,
      kernelAccess: false,
      registryMutation: false,
      workflowExecution: false,
      responsibilityAssignment: false,
      authorityGranting: false,
      runtimeEscalation: false,
      notificationDispatch: false,
    });
  }

  get configuration() {
    return this.#configuration;
  }

  assess(input = {}) {
    const source = isObject(input) ? input : {};

    const metadataSource = firstDeclared(
      source,
      [
        "metadata",
        "lifecycle.metadata",
        "accountability.metadata",
        "declaration.metadata",
      ],
      {},
    );

    const accountabilitySource = firstDeclared(
      source,
      [
        "accountability",
        "lifecycle.accountability",
        "declaration.accountability",
      ],
      {},
    );

    const metadata = isObject(metadataSource)
      ? deterministicCopy(metadataSource)
      : {};

    const accountability = isObject(accountabilitySource)
      ? deterministicCopy(accountabilitySource)
      : {};

    const scope = firstDeclared(accountability, [
      "scope",
      "accountabilityScope",
      "metadata.scope",
    ]);

    const classification = normalizeToken(
      firstDeclared(accountability, [
        "classification",
        "accountabilityClassification",
        "metadata.classification",
      ]),
    );

    const posture = normalizeToken(
      firstDeclared(accountability, [
        "posture",
        "accountabilityPosture",
        "metadata.posture",
      ]),
    );

    const accountabilityStatus = normalizeToken(
      firstDeclared(accountability, [
        "status",
        "accountabilityStatus",
        "metadata.status",
      ]),
    );

    const policies = normalizeNamedEntries(
      collectDeclared(accountability, [
        "policies",
        "applicablePolicies",
        "policyReferences",
        "metadata.policies",
      ]),
    );

    const standards = normalizeNamedEntries(
      collectDeclared(accountability, [
        "standards",
        "applicableStandards",
        "standardReferences",
        "metadata.standards",
      ]),
    );

    const requirements = normalizeNamedEntries(
      collectDeclared(accountability, [
        "requirements",
        "accountabilityRequirements",
        "applicableRequirements",
        "metadata.requirements",
      ]),
    );

    const ownership = createOwnerMap(
      accountability,
      this.#configuration,
    );

    const roles = normalizeNamedEntries(
      collectDeclared(accountability, [
        "roles",
        "responsibilityModel.roles",
        "organization.roles",
      ]),
    );

    const responsibilities = normalizeNamedEntries(
      collectDeclared(accountability, [
        "responsibilities",
        "responsibilityModel.responsibilities",
        "organization.responsibilities",
      ]),
    );

    const mandates = normalizeNamedEntries(
      collectDeclared(accountability, [
        "mandates",
        "responsibilityModel.mandates",
        "organization.mandates",
      ]),
    );

    const authorities = normalizeNamedEntries(
      collectDeclared(accountability, [
        "authorities",
        "declaredAuthorities",
        "responsibilityModel.authorities",
      ]),
    );

    const delegations = normalizeNamedEntries(
      collectDeclared(accountability, [
        "delegations",
        "declaredDelegations",
        "responsibilityModel.delegations",
      ]),
    );

    const separationOfResponsibilities = deterministicCopy(
      firstDeclared(accountability, [
        "separationOfResponsibilities",
        "segregationOfDuties",
        "responsibilityModel.separationOfResponsibilities",
      ]),
    );

    const approvals = normalizeNamedEntries(
      collectDeclared(accountability, [
        "approvals",
        "declaredApprovals",
        "approvalModel.approvals",
      ]),
    );

    const stakeholders = normalizeNamedEntries(
      collectDeclared(accountability, [
        "stakeholders",
        "declaredStakeholders",
        "ownership.stakeholders",
      ]),
    );

    const obligations = normalizeNamedEntries(
      collectDeclared(accountability, [
        "obligations",
        "declaredObligations",
      ]),
    );

    const commitments = normalizeNamedEntries(
      collectDeclared(accountability, [
        "commitments",
        "declaredCommitments",
      ]),
    );

    const attribution = deepFreeze({
      decisions: normalizeNamedEntries(
        collectDeclared(accountability, [
          "attribution.decisions",
          "attributedDecisions",
          "decisions",
        ]),
      ),

      actions: normalizeNamedEntries(
        collectDeclared(accountability, [
          "attribution.actions",
          "attributedActions",
        ]),
      ),

      outcomes: normalizeNamedEntries(
        collectDeclared(accountability, [
          "attribution.outcomes",
          "attributedOutcomes",
          "results",
        ]),
      ),

      impacts: normalizeNamedEntries(
        collectDeclared(accountability, [
          "attribution.impacts",
          "attributedImpacts",
          "impacts",
        ]),
      ),

      risks: normalizeNamedEntries(
        collectDeclared(accountability, [
          "attribution.risks",
          "attributedRisks",
        ]),
      ),

      controls: normalizeNamedEntries(
        collectDeclared(accountability, [
          "attribution.controls",
          "attributedControls",
        ]),
      ),
    });

    const evidence = normalizeNamedEntries(
      collectDeclared(accountability, [
        "evidence",
        "declaredEvidence",
        "assurance.evidence",
      ]),
    );

    const traceability = deterministicCopy(
      firstDeclared(accountability, [
        "traceability",
        "assurance.traceability",
      ]),
    );

    const provenance = deterministicCopy(
      firstDeclared(accountability, [
        "provenance",
        "assurance.provenance",
      ]),
    );

    const auditability = deterministicCopy(
      firstDeclared(accountability, [
        "auditability",
        "assurance.auditability",
      ]),
    );

    const criteria = deepFreeze({
      responsibility: deterministicCopy(
        firstDeclared(accountability, [
          "criteria.responsibility",
          "responsibilityCriteria",
        ]),
      ),

      attribution: deterministicCopy(
        firstDeclared(accountability, [
          "criteria.attribution",
          "attributionCriteria",
        ]),
      ),

      approval: deterministicCopy(
        firstDeclared(accountability, [
          "criteria.approval",
          "approvalCriteria",
        ]),
      ),

      escalation: deterministicCopy(
        firstDeclared(accountability, [
          "criteria.escalation",
          "escalationCriteria",
        ]),
      ),

      challenge: deterministicCopy(
        firstDeclared(accountability, [
          "criteria.challenge",
          "challengeCriteria",
          "contestabilityCriteria",
        ]),
      ),
    });

    const recourseMechanisms = normalizeNamedEntries(
      collectDeclared(accountability, [
        "recourseMechanisms",
        "declaredRecourseMechanisms",
        "mechanisms.recourse",
      ]),
    );

    const reviewMechanisms = normalizeNamedEntries(
      collectDeclared(accountability, [
        "reviewMechanisms",
        "declaredReviewMechanisms",
        "mechanisms.review",
      ]),
    );

    const conflicts = normalizeNamedEntries(
      collectDeclared(accountability, [
        "conflicts",
        "declaredConflicts",
      ]),
    );

    const challenges = normalizeNamedEntries(
      collectDeclared(accountability, [
        "challenges",
        "contestations",
        "declaredChallenges",
        "declaredContestations",
      ]),
    );

    const exceptions = normalizeNamedEntries(
      collectDeclared(accountability, [
        "exceptions",
        "declaredExceptions",
      ]),
    );

    const waivers = normalizeNamedEntries(
      collectDeclared(accountability, [
        "waivers",
        "derogations",
        "declaredWaivers",
        "declaredDerogations",
      ]),
    );

    const deadlines = deterministicCopy(
      firstDeclared(accountability, [
        "deadlines",
        "accountabilityDeadlines",
        "validity.deadlines",
      ]),
    );

    const validity = deterministicCopy(
      firstDeclared(accountability, [
        "validity",
        "accountabilityValidity",
      ]),
    );

    const versioning = deterministicCopy(
      firstDeclared(accountability, [
        "versioning",
        "accountabilityVersioning",
        "metadata.versioning",
      ]),
    );

    const declaredGaps = normalizeNamedEntries(
      collectDeclared(accountability, [
        "gaps",
        "accountabilityGaps",
        "declaredGaps",
      ]),
    );

    const declaredRisks = normalizeNamedEntries(
      collectDeclared(accountability, [
        "risks",
        "accountabilityRisks",
        "declaredRisks",
      ]),
    );

    const declaredActions = normalizeNamedEntries(
      collectDeclared(accountability, [
        "actions",
        "accountabilityActions",
        "declaredActions",
      ]),
    );

    const declaredEscalations = normalizeNamedEntries(
      collectDeclared(accountability, [
        "escalations",
        "declaredEscalations",
      ]),
    );

    const alignment = normalizeAlignment(source, accountability);

    const criticalCheckIds = new Set(
      this.#configuration.criticalCheckIds,
    );

    const checks = [
      createCheck({
        id: "accountability-metadata",
        category: "metadata",
        label: "Accountability metadata",
        declared:
          isObject(metadata) &&
          this.#configuration.requiredMetadataFields.every((field) =>
            hasDeclaredValue(metadata[field]),
          ),
        critical: criticalCheckIds.has("accountability-metadata"),
        evidence: Object.keys(metadata),
        details: {
          requiredFields: this.#configuration.requiredMetadataFields,
          declaredFields: Object.keys(metadata).sort((left, right) =>
            left.localeCompare(right),
          ),
        },
      }),

      createCheck({
        id: "accountability-scope",
        category: "classification",
        label: "Accountability scope",
        declared: hasDeclaredValue(scope),
        critical: criticalCheckIds.has("accountability-scope"),
        evidence: hasDeclaredValue(scope) ? ["scope"] : [],
      }),

      createCheck({
        id: "accountability-classification",
        category: "classification",
        label: "Accountability classification",
        declared:
          Boolean(classification) &&
          this.#configuration.acceptedClassifications.includes(
            classification,
          ),
        evidence: classification ? [classification] : [],
        details: {
          declaredClassification: classification,
          acceptedClassifications:
            this.#configuration.acceptedClassifications,
        },
      }),

      createCheck({
        id: "accountability-posture",
        category: "classification",
        label: "Declared accountability posture",
        declared:
          Boolean(posture) &&
          this.#configuration.acceptedAccountabilityPostures.includes(
            posture,
          ),
        critical: criticalCheckIds.has("accountability-posture"),
        evidence: posture ? [posture] : [],
        details: {
          declaredPosture: posture,
          acceptedPostures:
            this.#configuration.acceptedAccountabilityPostures,
        },
      }),

      createCheck({
        id: "applicable-accountability-policies",
        category: "policy",
        label: "Applicable accountability policies",
        declared: policies.length > 0,
        evidence: policies.map((policy) => policy.name),
      }),

      createCheck({
        id: "applicable-accountability-standards",
        category: "standard",
        label: "Applicable accountability standards",
        declared: standards.length > 0,
        evidence: standards.map((standard) => standard.name),
      }),

      createCheck({
        id: "accountability-requirements",
        category: "requirement",
        label: "Accountability requirements",
        declared: requirements.length > 0,
        evidence: requirements.map((requirement) => requirement.name),
      }),

      createCheck({
        id: "accountable-owner",
        category: "ownership",
        label: "Accountable owner",
        declared: hasDeclaredValue(
          ownership.owners.accountableOwner,
        ),
        critical: criticalCheckIds.has("accountable-owner"),
        evidence: ownership.owners.accountableOwner
          ? [ownership.owners.accountableOwner.name]
          : [],
      }),

      createCheck({
        id: "responsible-owner",
        category: "ownership",
        label: "Responsible owner",
        declared: hasDeclaredValue(
          ownership.owners.responsibleOwner,
        ),
        critical: criticalCheckIds.has("responsible-owner"),
        evidence: ownership.owners.responsibleOwner
          ? [ownership.owners.responsibleOwner.name]
          : [],
      }),

      createCheck({
        id: "decision-owner",
        category: "ownership",
        label: "Decision owner",
        declared: hasDeclaredValue(ownership.owners.decisionOwner),
        critical: criticalCheckIds.has("decision-owner"),
        evidence: ownership.owners.decisionOwner
          ? [ownership.owners.decisionOwner.name]
          : [],
      }),

      createCheck({
        id: "risk-owner",
        category: "ownership",
        label: "Risk owner",
        declared: hasDeclaredValue(ownership.owners.riskOwner),
        critical: criticalCheckIds.has("risk-owner"),
        evidence: ownership.owners.riskOwner
          ? [ownership.owners.riskOwner.name]
          : [],
      }),

      createCheck({
        id: "control-owner",
        category: "ownership",
        label: "Control owner",
        declared: hasDeclaredValue(ownership.owners.controlOwner),
        critical: criticalCheckIds.has("control-owner"),
        evidence: ownership.owners.controlOwner
          ? [ownership.owners.controlOwner.name]
          : [],
      }),

      createCheck({
        id: "business-owner",
        category: "ownership",
        label: "Business owner",
        declared: hasDeclaredValue(ownership.owners.businessOwner),
        evidence: ownership.owners.businessOwner
          ? [ownership.owners.businessOwner.name]
          : [],
      }),

      createCheck({
        id: "technical-owner",
        category: "ownership",
        label: "Technical owner",
        declared: hasDeclaredValue(ownership.owners.technicalOwner),
        evidence: ownership.owners.technicalOwner
          ? [ownership.owners.technicalOwner.name]
          : [],
      }),

      createCheck({
        id: "extended-ownership",
        category: "ownership",
        label: "Extended ownership model",
        declared: this.#configuration.extendedOwnershipFields.every(
          (ownerType) =>
            hasDeclaredValue(ownership.owners[ownerType]),
        ),
        required: false,
        evidence: this.#configuration.extendedOwnershipFields.filter(
          (ownerType) =>
            hasDeclaredValue(ownership.owners[ownerType]),
        ),
        details: {
          expectedOwnerTypes:
            this.#configuration.extendedOwnershipFields,
        },
      }),

      createCheck({
        id: "consulted-parties",
        category: "stakeholder",
        label: "Consulted parties",
        declared: ownership.owners.consultedParties.length > 0,
        required: false,
        evidence: ownership.owners.consultedParties.map(
          (party) => party.name,
        ),
      }),

      createCheck({
        id: "informed-parties",
        category: "stakeholder",
        label: "Informed parties",
        declared: ownership.owners.informedParties.length > 0,
        required: false,
        evidence: ownership.owners.informedParties.map(
          (party) => party.name,
        ),
      }),

      createCheck({
        id: "responsibility-model",
        category: "responsibility",
        label: "Roles, responsibilities, mandates and authorities",
        declared:
          roles.length > 0 &&
          responsibilities.length > 0 &&
          mandates.length > 0 &&
          authorities.length > 0,
        critical: criticalCheckIds.has("responsibility-model"),
        evidence: [
          ...roles.map((entry) => entry.name),
          ...responsibilities.map((entry) => entry.name),
          ...mandates.map((entry) => entry.name),
          ...authorities.map((entry) => entry.name),
        ],
        details: {
          roles: roles.length,
          responsibilities: responsibilities.length,
          mandates: mandates.length,
          authorities: authorities.length,
        },
      }),

      createCheck({
        id: "delegation-model",
        category: "responsibility",
        label: "Declared delegations",
        declared: delegations.length > 0,
        required: false,
        evidence: delegations.map((entry) => entry.name),
      }),

      createCheck({
        id: "separation-of-responsibilities",
        category: "responsibility",
        label: "Separation of responsibilities",
        declared: hasDeclaredValue(separationOfResponsibilities),
        evidence: hasDeclaredValue(separationOfResponsibilities)
          ? ["separation-of-responsibilities"]
          : [],
      }),

      createCheck({
        id: "declared-approvals",
        category: "approval",
        label: "Declared approvals",
        declared: approvals.length > 0,
        evidence: approvals.map((entry) => entry.name),
      }),

      createCheck({
        id: "declared-stakeholders",
        category: "stakeholder",
        label: "Declared stakeholders",
        declared: stakeholders.length > 0,
        evidence: stakeholders.map((entry) => entry.name),
      }),

      createCheck({
        id: "declared-obligations",
        category: "obligation",
        label: "Declared obligations",
        declared: obligations.length > 0,
        evidence: obligations.map((entry) => entry.name),
      }),

      createCheck({
        id: "declared-commitments",
        category: "obligation",
        label: "Declared commitments",
        declared: commitments.length > 0,
        evidence: commitments.map((entry) => entry.name),
      }),

      createCheck({
        id: "attribution-model",
        category: "attribution",
        label:
          "Decision, action, outcome, impact, risk and control attribution",
        declared:
          attribution.decisions.length > 0 &&
          attribution.actions.length > 0 &&
          attribution.outcomes.length > 0 &&
          attribution.impacts.length > 0 &&
          attribution.risks.length > 0 &&
          attribution.controls.length > 0,
        critical: criticalCheckIds.has("attribution-model"),
        evidence: [
          ...attribution.decisions.map((entry) => entry.name),
          ...attribution.actions.map((entry) => entry.name),
          ...attribution.outcomes.map((entry) => entry.name),
          ...attribution.impacts.map((entry) => entry.name),
          ...attribution.risks.map((entry) => entry.name),
          ...attribution.controls.map((entry) => entry.name),
        ],
        details: {
          decisions: attribution.decisions.length,
          actions: attribution.actions.length,
          outcomes: attribution.outcomes.length,
          impacts: attribution.impacts.length,
          risks: attribution.risks.length,
          controls: attribution.controls.length,
        },
      }),

      createCheck({
        id: "evidence-and-traceability",
        category: "assurance",
        label: "Evidence, traceability, provenance and auditability",
        declared:
          evidence.length > 0 &&
          hasDeclaredValue(traceability) &&
          hasDeclaredValue(provenance) &&
          hasDeclaredValue(auditability),
        critical: criticalCheckIds.has(
          "evidence-and-traceability",
        ),
        evidence: evidence.map((entry) => entry.name),
        details: {
          evidenceCount: evidence.length,
          traceabilityDeclared: hasDeclaredValue(traceability),
          provenanceDeclared: hasDeclaredValue(provenance),
          auditabilityDeclared: hasDeclaredValue(auditability),
        },
      }),

      createCheck({
        id: "accountability-criteria",
        category: "criteria",
        label:
          "Responsibility, attribution, approval, escalation and challenge criteria",
        declared: Object.values(criteria).every(hasDeclaredValue),
        evidence: Object.keys(criteria).filter((key) =>
          hasDeclaredValue(criteria[key]),
        ),
      }),

      createCheck({
        id: "recourse-mechanisms",
        category: "contestability",
        label: "Declared recourse mechanisms",
        declared: recourseMechanisms.length > 0,
        evidence: recourseMechanisms.map((entry) => entry.name),
      }),

      createCheck({
        id: "review-mechanisms",
        category: "review",
        label: "Declared review mechanisms",
        declared: reviewMechanisms.length > 0,
        evidence: reviewMechanisms.map((entry) => entry.name),
      }),

      createCheck({
        id: "conflict-and-challenge-declarations",
        category: "exception",
        label: "Conflicts and challenges declaration",
        declared: conflicts.length > 0 || challenges.length > 0,
        required: false,
        evidence: [
          ...conflicts.map((entry) => entry.name),
          ...challenges.map((entry) => entry.name),
        ],
      }),

      createCheck({
        id: "exception-and-waiver-declarations",
        category: "exception",
        label: "Exceptions and waivers declaration",
        declared: exceptions.length > 0 || waivers.length > 0,
        required: false,
        evidence: [
          ...exceptions.map((entry) => entry.name),
          ...waivers.map((entry) => entry.name),
        ],
      }),

      createCheck({
        id: "accountability-validity",
        category: "lifecycle",
        label: "Deadlines and validity",
        declared:
          hasDeclaredValue(deadlines) && hasDeclaredValue(validity),
        evidence: [
          ...(hasDeclaredValue(deadlines) ? ["deadlines"] : []),
          ...(hasDeclaredValue(validity) ? ["validity"] : []),
        ],
      }),

      createCheck({
        id: "accountability-versioning",
        category: "lifecycle",
        label: "Accountability versioning",
        declared: hasDeclaredValue(versioning),
        evidence: hasDeclaredValue(versioning)
          ? ["versioning"]
          : [],
      }),

      createCheck({
        id: "accountability-status",
        category: "lifecycle",
        label: "Accountability status",
        declared:
          Boolean(accountabilityStatus) &&
          this.#configuration.acceptedAccountabilityStatuses.includes(
            accountabilityStatus,
          ),
        critical: criticalCheckIds.has("accountability-status"),
        evidence: accountabilityStatus
          ? [accountabilityStatus]
          : [],
        details: {
          declaredStatus: accountabilityStatus,
          acceptedStatuses:
            this.#configuration.acceptedAccountabilityStatuses,
        },
      }),

      ...this.#configuration.requiredAlignmentCapabilities.map(
        (capability) =>
          createCheck({
            id: `${capability}-alignment`,
            category: "alignment",
            label: `${capability} alignment`,
            declared: Boolean(alignment[capability]?.declared),
            critical: criticalCheckIds.has(
              `${capability}-alignment`,
            ),
            evidence:
              alignment[capability]?.evidence?.map(
                (entry) => entry.name,
              ) ?? [],
            details: {
              capability,
              status:
                alignment[capability]?.status ?? "undeclared",
            },
          }),
      ),
    ].sort((left, right) => left.id.localeCompare(right.id));

    const missingChecks = checks.filter(
      (check) => check.required && !check.declared,
    );

    const derivedGaps = missingChecks.map((check) =>
      createDeclaredIssue({
        id: `gap:${check.id}`,
        type: "accountability-gap",
        severity: check.critical ? "high" : "medium",
        category: check.category,
        message: `Required accountability declaration is missing: ${check.label}.`,
        relatedChecks: [check.id],
      }),
    );

    const derivedRisks = checks
      .filter((check) => check.critical && !check.declared)
      .map((check) =>
        createDeclaredIssue({
          id: `risk:${check.id}`,
          type: "accountability-risk",
          severity: "high",
          category: check.category,
          message: `Critical accountability condition is not declared: ${check.label}.`,
          relatedChecks: [check.id],
        }),
      );

    const derivedActions = missingChecks.map((check) =>
      createDeclaredIssue({
        id: `action:${check.id}`,
        type: "declared-action",
        severity: check.critical ? "high" : "medium",
        category: check.category,
        message: `Declare and validate the accountability information required by check ${check.id}.`,
        relatedChecks: [check.id],
      }),
    );

    const derivedEscalations = checks
      .filter((check) => check.critical && !check.declared)
      .map((check) =>
        createDeclaredIssue({
          id: `escalation:${check.id}`,
          type: "declared-escalation",
          severity: "high",
          category: check.category,
          message: `Escalation is declaratively recommended for unresolved critical accountability check ${check.id}.`,
          relatedChecks: [check.id],
        }),
      );

    const coverage = calculateCoverage(checks);

    const status = determineAssessmentStatus({
      checks,
      declaredGaps,
      declaredRisks,
      configuration: this.#configuration,
    });

    return deepFreeze({
      stage: AIEnterprisePipelineLifecycleAccountabilityStage.metadata,

      assessment: {
        status,
        mode: LIFECYCLE_ACCOUNTABILITY_STAGE_MODE,
        deterministic: true,
        declarative: true,
        runtimeEffects: false,
        inputMutation: false,
      },

      subject: {
        metadata,
        scope: deterministicCopy(scope ?? null),
        classification,
        posture,
        status: accountabilityStatus,
      },

      applicability: {
        policies,
        standards,
        requirements,
      },

      accountabilityModel: {
        ownership,
        roles,
        responsibilities,
        mandates,
        authorities,
        delegations,
        separationOfResponsibilities,
        approvals,
        stakeholders,
        obligations,
        commitments,
      },

      attribution,

      assurance: {
        evidence,
        traceability,
        provenance,
        auditability,
      },

      criteria,

      mechanisms: {
        recourse: recourseMechanisms,
        review: reviewMechanisms,
      },

      declarations: {
        conflicts,
        challenges,
        exceptions,
        waivers,
        deadlines,
        validity,
        versioning,
        gaps: declaredGaps,
        risks: declaredRisks,
        actions: declaredActions,
        escalations: declaredEscalations,
      },

      alignment,

      checks: deepFreeze(checks),

      coverage,

      findings: {
        gaps: deepFreeze(derivedGaps),
        risks: deepFreeze(derivedRisks),
        actions: deepFreeze(derivedActions),
        escalations: deepFreeze(derivedEscalations),
      },

      guarantees: {
        immutableOutput: true,
        deterministicOutput: true,
        sideEffectFree: true,
        externalAccess: false,
        kernelAccess: false,
        registryMutation: false,
        workflowExecution: false,
        remediationExecution: false,
        responsibilityAssignment: false,
        roleMutation: false,
        delegationMutation: false,
        authorityMutation: false,
        approvalExecution: false,
        runtimeEscalation: false,
        notificationDispatch: false,
      },
    });
  }

  evaluate(input = {}) {
    return this.assess(input);
  }
}