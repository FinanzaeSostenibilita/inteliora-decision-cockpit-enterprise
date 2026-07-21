/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Pipeline — Optimization Domain
 * Stage: Registry
 *
 * Responsibilities:
 * - establish the canonical registry representation for the Optimization domain;
 * - validate and normalize Optimization registry descriptors;
 * - preserve immutable, deterministic and side-effect-free execution;
 * - expose registry metadata, configuration and policy evaluation results;
 * - provide the authoritative registration boundary for subsequent
 *   Optimization pipeline stages.
 *
 * Architectural constraints:
 * - no external dependencies;
 * - no imports from other Enterprise domains;
 * - no direct Kernel access;
 * - no automatic execution;
 * - immutable-first;
 * - deterministic;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-driven.
 */

const STAGE_NAME = "AIEnterprisePipelineOptimizationRegistryStage";
const STAGE_DOMAIN = "optimization";
const STAGE_TYPE = "registry";
const STAGE_VERSION = "2.0.0";

const DEFAULT_CONFIGURATION = Object.freeze({
  enabled: true,
  strict: true,
  allowEmptyRegistry: true,
  allowDuplicateIdentifiers: false,
  requireUniqueIdentifiers: true,
  requireMetadata: false,
  preserveUnknownProperties: true,
  normalizeIdentifiers: true,
  normalizeEntries: true,
  rejectInvalidEntries: true,
  maximumEntries: 10000
});

const DEFAULT_POLICY = Object.freeze({
  registryRequired: true,
  governanceRequired: true,
  complianceRequired: true,
  auditRequired: true,
  riskRequired: true,
  securityRequired: true,
  privacyRequired: true,
  deterministicRegistration: true,
  immutableRegistration: true
});

const STAGE_METADATA = Object.freeze({
  name: STAGE_NAME,
  domain: STAGE_DOMAIN,
  type: STAGE_TYPE,
  version: STAGE_VERSION,
  immutable: true,
  deterministic: true,
  sideEffectFree: true,
  metadataDriven: true,
  configurationDriven: true,
  policyDriven: true,
  registryAware: true,
  governanceAware: true,
  complianceAware: true,
  auditAware: true,
  riskAware: true,
  securityAware: true,
  privacyAware: true
});

const isPlainObject = (value) => {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
};

const cloneValue = (value, references = new WeakMap()) => {
  if (value === null || typeof value !== "object") {
    return value;
  }

  if (references.has(value)) {
    return references.get(value);
  }

  if (Array.isArray(value)) {
    const clone = [];
    references.set(value, clone);

    for (const item of value) {
      clone.push(cloneValue(item, references));
    }

    return clone;
  }

  if (value instanceof Date) {
    return new Date(value.getTime());
  }

  if (value instanceof RegExp) {
    return new RegExp(value.source, value.flags);
  }

  const clone = {};
  references.set(value, clone);

  for (const key of Object.keys(value)) {
    clone[key] = cloneValue(value[key], references);
  }

  return clone;
};

const deepFreeze = (value, references = new WeakSet()) => {
  if (value === null || typeof value !== "object") {
    return value;
  }

  if (references.has(value)) {
    return value;
  }

  references.add(value);

  for (const key of Reflect.ownKeys(value)) {
    deepFreeze(value[key], references);
  }

  return Object.freeze(value);
};

const createImmutableCopy = (value) => deepFreeze(cloneValue(value));

const normalizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const normalizeIdentifier = (value) => {
  const identifier = normalizeString(value);

  if (!identifier) {
    return "";
  }

  return identifier
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._:-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
};

const mergePlainObjects = (base, override) => {
  const result = cloneValue(base);

  if (!isPlainObject(override)) {
    return result;
  }

  for (const [key, value] of Object.entries(override)) {
    if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = mergePlainObjects(result[key], value);
    } else {
      result[key] = cloneValue(value);
    }
  }

  return result;
};

const compareStrings = (left, right) =>
  String(left).localeCompare(String(right), "en", {
    sensitivity: "base",
    numeric: true
  });

const sortObjectKeys = (value) => {
  if (Array.isArray(value)) {
    return value.map(sortObjectKeys);
  }

  if (!isPlainObject(value)) {
    return value;
  }

  return Object.keys(value)
    .sort(compareStrings)
    .reduce((result, key) => {
      result[key] = sortObjectKeys(value[key]);
      return result;
    }, {});
};

const createIssue = ({
  code,
  message,
  severity = "error",
  path = "",
  details = null
}) =>
  Object.freeze({
    code,
    message,
    severity,
    path,
    details: details === null ? null : createImmutableCopy(details)
  });

const createExecutionContext = (context) => {
  const source = isPlainObject(context) ? context : {};

  return {
    executionId: normalizeString(source.executionId),
    correlationId: normalizeString(source.correlationId),
    tenantId: normalizeString(source.tenantId),
    actorId: normalizeString(source.actorId),
    requestId: normalizeString(source.requestId),
    timestamp:
      typeof source.timestamp === "string"
        ? source.timestamp
        : source.timestamp instanceof Date
          ? source.timestamp.toISOString()
          : null,
    metadata: isPlainObject(source.metadata)
      ? sortObjectKeys(cloneValue(source.metadata))
      : {}
  };
};

const createAwarenessState = (input) => {
  const awareness = isPlainObject(input.awareness) ? input.awareness : {};

  const resolve = (property, fallbackProperty) => {
    if (typeof awareness[property] === "boolean") {
      return awareness[property];
    }

    if (typeof input[fallbackProperty] === "boolean") {
      return input[fallbackProperty];
    }

    return false;
  };

  return {
    registryAware: true,
    governanceAware: resolve("governanceAware", "governanceAware"),
    complianceAware: resolve("complianceAware", "complianceAware"),
    auditAware: resolve("auditAware", "auditAware"),
    riskAware: resolve("riskAware", "riskAware"),
    securityAware: resolve("securityAware", "securityAware"),
    privacyAware: resolve("privacyAware", "privacyAware")
  };
};

const normalizeEntry = (entry, index, configuration) => {
  const source = isPlainObject(entry) ? cloneValue(entry) : {};

  const rawIdentifier =
    source.id ??
    source.identifier ??
    source.key ??
    source.name ??
    `optimization-entry-${index + 1}`;

  const identifier = configuration.normalizeIdentifiers
    ? normalizeIdentifier(rawIdentifier)
    : normalizeString(rawIdentifier);

  const name =
    normalizeString(source.name) ||
    normalizeString(source.label) ||
    identifier;

  const type =
    normalizeString(source.type) ||
    normalizeString(source.kind) ||
    "optimization-capability";

  const status = normalizeString(source.status) || "registered";
  const enabled =
    typeof source.enabled === "boolean" ? source.enabled : true;

  const metadata = isPlainObject(source.metadata)
    ? sortObjectKeys(cloneValue(source.metadata))
    : {};

  const configurationValue = isPlainObject(source.configuration)
    ? sortObjectKeys(cloneValue(source.configuration))
    : {};

  const policy = isPlainObject(source.policy)
    ? sortObjectKeys(cloneValue(source.policy))
    : {};

  const normalized = {
    id: identifier,
    name,
    type,
    status,
    enabled,
    metadata,
    configuration: configurationValue,
    policy
  };

  if (configuration.preserveUnknownProperties) {
    const knownProperties = new Set([
      "id",
      "identifier",
      "key",
      "name",
      "label",
      "type",
      "kind",
      "status",
      "enabled",
      "metadata",
      "configuration",
      "policy"
    ]);

    const extensions = Object.keys(source)
      .filter((key) => !knownProperties.has(key))
      .sort(compareStrings)
      .reduce((result, key) => {
        result[key] = sortObjectKeys(cloneValue(source[key]));
        return result;
      }, {});

    if (Object.keys(extensions).length > 0) {
      normalized.extensions = extensions;
    }
  }

  return normalized;
};

const calculateRegistryFingerprint = (entries) => {
  const serialized = JSON.stringify(sortObjectKeys(entries));

  let hash = 2166136261;

  for (let index = 0; index < serialized.length; index += 1) {
    hash ^= serialized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return `opt-reg-${(hash >>> 0).toString(16).padStart(8, "0")}`;
};

export class AIEnterprisePipelineOptimizationRegistryStage {
  constructor(options = {}) {
    const source = isPlainObject(options) ? options : {};

    this._configuration = createImmutableCopy(
      mergePlainObjects(DEFAULT_CONFIGURATION, source.configuration)
    );

    this._policy = createImmutableCopy(
      mergePlainObjects(DEFAULT_POLICY, source.policy)
    );

    this._metadata = createImmutableCopy(
      mergePlainObjects(STAGE_METADATA, source.metadata)
    );

    Object.freeze(this);
  }

  get name() {
    return STAGE_NAME;
  }

  get domain() {
    return STAGE_DOMAIN;
  }

  get type() {
    return STAGE_TYPE;
  }

  get version() {
    return STAGE_VERSION;
  }

  get metadata() {
    return this._metadata;
  }

  get configuration() {
    return this._configuration;
  }

  get policy() {
    return this._policy;
  }

  describe() {
    return createImmutableCopy({
      metadata: this._metadata,
      configuration: this._configuration,
      policy: this._policy
    });
  }

  validate(input = {}) {
    const source = isPlainObject(input) ? input : {};
    const issues = [];

    if (!isPlainObject(input)) {
      issues.push(
        createIssue({
          code: "OPTIMIZATION_REGISTRY_INPUT_INVALID",
          message: "Optimization registry input must be a plain object.",
          path: "$"
        })
      );
    }

    const registrySource =
      source.registry ??
      source.entries ??
      source.items ??
      source.capabilities ??
      [];

    if (!Array.isArray(registrySource)) {
      issues.push(
        createIssue({
          code: "OPTIMIZATION_REGISTRY_COLLECTION_INVALID",
          message: "Optimization registry entries must be provided as an array.",
          path: "$.registry"
        })
      );

      return createImmutableCopy({
        valid: false,
        issues
      });
    }

    if (
      !this._configuration.allowEmptyRegistry &&
      registrySource.length === 0
    ) {
      issues.push(
        createIssue({
          code: "OPTIMIZATION_REGISTRY_EMPTY",
          message: "Optimization registry cannot be empty.",
          path: "$.registry"
        })
      );
    }

    if (
      Number.isInteger(this._configuration.maximumEntries) &&
      this._configuration.maximumEntries >= 0 &&
      registrySource.length > this._configuration.maximumEntries
    ) {
      issues.push(
        createIssue({
          code: "OPTIMIZATION_REGISTRY_LIMIT_EXCEEDED",
          message: `Optimization registry exceeds the configured limit of ${this._configuration.maximumEntries} entries.`,
          path: "$.registry",
          details: {
            maximumEntries: this._configuration.maximumEntries,
            actualEntries: registrySource.length
          }
        })
      );
    }

    const identifiers = new Map();

    registrySource.forEach((entry, index) => {
      const path = `$.registry[${index}]`;

      if (!isPlainObject(entry)) {
        issues.push(
          createIssue({
            code: "OPTIMIZATION_REGISTRY_ENTRY_INVALID",
            message: "Each Optimization registry entry must be a plain object.",
            path
          })
        );

        return;
      }

      const normalized = normalizeEntry(
        entry,
        index,
        this._configuration
      );

      if (!normalized.id) {
        issues.push(
          createIssue({
            code: "OPTIMIZATION_REGISTRY_IDENTIFIER_REQUIRED",
            message: "Each Optimization registry entry requires an identifier.",
            path: `${path}.id`
          })
        );
      }

      if (
        this._configuration.requireMetadata &&
        Object.keys(normalized.metadata).length === 0
      ) {
        issues.push(
          createIssue({
            code: "OPTIMIZATION_REGISTRY_METADATA_REQUIRED",
            message: "Optimization registry entry metadata is required.",
            path: `${path}.metadata`
          })
        );
      }

      if (normalized.id) {
        const occurrences = identifiers.get(normalized.id) ?? [];
        occurrences.push(index);
        identifiers.set(normalized.id, occurrences);
      }
    });

    if (
      this._configuration.requireUniqueIdentifiers ||
      !this._configuration.allowDuplicateIdentifiers
    ) {
      for (const [identifier, indexes] of identifiers.entries()) {
        if (indexes.length > 1) {
          issues.push(
            createIssue({
              code: "OPTIMIZATION_REGISTRY_IDENTIFIER_DUPLICATE",
              message: `Duplicate Optimization registry identifier: ${identifier}.`,
              path: "$.registry",
              details: {
                identifier,
                indexes
              }
            })
          );
        }
      }
    }

    const errors = issues.filter(
      (issue) => issue.severity === "error"
    );

    return createImmutableCopy({
      valid: errors.length === 0,
      issues
    });
  }

  normalize(input = {}) {
    const source = isPlainObject(input) ? input : {};

    const registrySource =
      source.registry ??
      source.entries ??
      source.items ??
      source.capabilities ??
      [];

    const entries = Array.isArray(registrySource)
      ? registrySource
          .filter((entry) => isPlainObject(entry))
          .map((entry, index) =>
            normalizeEntry(entry, index, this._configuration)
          )
      : [];

    entries.sort((left, right) => {
      const identifierComparison = compareStrings(left.id, right.id);

      if (identifierComparison !== 0) {
        return identifierComparison;
      }

      const typeComparison = compareStrings(left.type, right.type);

      if (typeComparison !== 0) {
        return typeComparison;
      }

      return compareStrings(left.name, right.name);
    });

    const registryMetadata = isPlainObject(source.metadata)
      ? sortObjectKeys(cloneValue(source.metadata))
      : {};

    const awareness = createAwarenessState(source);
    const context = createExecutionContext(source.context);

    return createImmutableCopy({
      domain: STAGE_DOMAIN,
      stage: STAGE_NAME,
      version: STAGE_VERSION,
      entries,
      metadata: registryMetadata,
      awareness,
      context
    });
  }

  evaluatePolicy(registry) {
    const source = isPlainObject(registry) ? registry : {};
    const awareness = isPlainObject(source.awareness)
      ? source.awareness
      : {};

    const evaluations = [
      {
        policy: "registryRequired",
        required: this._policy.registryRequired,
        satisfied: Array.isArray(source.entries)
      },
      {
        policy: "governanceRequired",
        required: this._policy.governanceRequired,
        satisfied: awareness.governanceAware === true
      },
      {
        policy: "complianceRequired",
        required: this._policy.complianceRequired,
        satisfied: awareness.complianceAware === true
      },
      {
        policy: "auditRequired",
        required: this._policy.auditRequired,
        satisfied: awareness.auditAware === true
      },
      {
        policy: "riskRequired",
        required: this._policy.riskRequired,
        satisfied: awareness.riskAware === true
      },
      {
        policy: "securityRequired",
        required: this._policy.securityRequired,
        satisfied: awareness.securityAware === true
      },
      {
        policy: "privacyRequired",
        required: this._policy.privacyRequired,
        satisfied: awareness.privacyAware === true
      },
      {
        policy: "deterministicRegistration",
        required: this._policy.deterministicRegistration,
        satisfied: true
      },
      {
        policy: "immutableRegistration",
        required: this._policy.immutableRegistration,
        satisfied: true
      }
    ].map((evaluation) => ({
      ...evaluation,
      compliant:
        evaluation.required === false || evaluation.satisfied === true
    }));

    const violations = evaluations
      .filter((evaluation) => !evaluation.compliant)
      .map((evaluation) =>
        createIssue({
          code: `OPTIMIZATION_REGISTRY_POLICY_${evaluation.policy
            .replace(/([a-z])([A-Z])/g, "$1_$2")
            .toUpperCase()}`,
          message: `Optimization registry policy requirement not satisfied: ${evaluation.policy}.`,
          path: "$.awareness",
          details: evaluation
        })
      );

    return createImmutableCopy({
      compliant: violations.length === 0,
      evaluations,
      violations
    });
  }

  execute(input = {}) {
    if (!this._configuration.enabled) {
      return createImmutableCopy({
        stage: STAGE_NAME,
        domain: STAGE_DOMAIN,
        version: STAGE_VERSION,
        status: "disabled",
        successful: true,
        registry: {
          entries: [],
          metadata: {},
          awareness: {
            registryAware: true,
            governanceAware: false,
            complianceAware: false,
            auditAware: false,
            riskAware: false,
            securityAware: false,
            privacyAware: false
          },
          context: createExecutionContext({})
        },
        validation: {
          valid: true,
          issues: []
        },
        policyEvaluation: {
          compliant: true,
          evaluations: [],
          violations: []
        },
        fingerprint: calculateRegistryFingerprint([])
      });
    }

    const validation = this.validate(input);

    if (
      !validation.valid &&
      this._configuration.strict &&
      this._configuration.rejectInvalidEntries
    ) {
      return createImmutableCopy({
        stage: STAGE_NAME,
        domain: STAGE_DOMAIN,
        version: STAGE_VERSION,
        status: "rejected",
        successful: false,
        registry: null,
        validation,
        policyEvaluation: {
          compliant: false,
          evaluations: [],
          violations: validation.issues
        },
        fingerprint: null
      });
    }

    const registry = this.normalize(input);
    const policyEvaluation = this.evaluatePolicy(registry);
    const successful =
      validation.valid &&
      (!this._configuration.strict || policyEvaluation.compliant);

    return createImmutableCopy({
      stage: STAGE_NAME,
      domain: STAGE_DOMAIN,
      version: STAGE_VERSION,
      status: successful ? "completed" : "non-compliant",
      successful,
      registry,
      validation,
      policyEvaluation,
      fingerprint: calculateRegistryFingerprint(registry.entries)
    });
  }

  run(input = {}) {
    return this.execute(input);
  }
}

export default AIEnterprisePipelineOptimizationRegistryStage;