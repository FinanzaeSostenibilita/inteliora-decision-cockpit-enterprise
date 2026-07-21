/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Pipeline Lifecycle Registry Stage
 *
 * Responsibilities:
 * - validate declarative lifecycle registry input;
 * - normalize lifecycle definitions into a canonical representation;
 * - detect deterministic registry findings;
 * - return an immutable lifecycle registry report.
 *
 * Architectural constraints:
 * - immutable;
 * - deterministic;
 * - side-effect free;
 * - metadata-driven;
 * - configuration-driven;
 * - policy-aware;
 * - registry-aware;
 * - governance-aware;
 * - compliance-aware;
 * - kernel-independent;
 * - runtime-independent.
 */

const STAGE_ID = 'enterprise.pipeline.lifecycle.registry';
const STAGE_NAME = 'AIEnterprisePipelineLifecycleRegistryStage';
const STAGE_DOMAIN = 'lifecycle';
const STAGE_CAPABILITY = 'registry';
const STAGE_VERSION = '1.0.0';

const DEFAULT_CONFIGURATION = Object.freeze({
  enabled: true,
  strict: true,
  rejectUnknownFields: false,
  normalizeIdentifiers: true,
  normalizeText: true,
  sortEntries: true,
  deduplicateReferences: true,
  requireLifecycleEntries: false,
  allowedStatuses: Object.freeze([
    'draft',
    'planned',
    'active',
    'suspended',
    'deprecated',
    'retired',
    'archived',
  ]),
});

const DEFAULT_POLICY = Object.freeze({
  requireEntryId: true,
  requireEntryType: true,
  requireEntryStatus: true,
  requireOwner: false,
  requireVersion: false,
  requireGovernanceReference: false,
  requireComplianceReference: false,
  allowDuplicateIds: false,
  allowSelfReferences: false,
  allowUnknownStatuses: false,
});

const ROOT_FIELDS = Object.freeze([
  'metadata',
  'configuration',
  'policy',
  'lifecycle',
]);

const ENTRY_FIELDS = Object.freeze([
  'id',
  'type',
  'name',
  'description',
  'status',
  'version',
  'owner',
  'phase',
  'transitions',
  'dependencies',
  'governanceReferences',
  'complianceReferences',
  'metadata',
  'configuration',
  'policy',
]);

export class AIEnterprisePipelineLifecycleRegistryStage {
  static get descriptor() {
    return Object.freeze({
      id: STAGE_ID,
      name: STAGE_NAME,
      domain: STAGE_DOMAIN,
      capability: STAGE_CAPABILITY,
      version: STAGE_VERSION,
      deterministic: true,
      immutable: true,
      sideEffectFree: true,
    });
  }

  execute(input = {}) {
    const source = this.#asPlainObject(input);
    const configuration = this.#resolveConfiguration(source.configuration);
    const policy = this.#resolvePolicy(source.policy);
    const metadata = this.#normalizeMetadata(source.metadata, configuration);
    const lifecycleEntries = this.#extractLifecycleEntries(source.lifecycle);

    const findings = [
      ...this.#validateRoot(source, configuration),
      ...this.#validateLifecycleEntries(
        lifecycleEntries,
        configuration,
        policy,
      ),
    ];

    const normalizedEntries = lifecycleEntries.map((entry, index) =>
      this.#normalizeLifecycleEntry(entry, index, configuration),
    );

    const registryEntries = configuration.sortEntries
      ? this.#sortEntries(normalizedEntries)
      : normalizedEntries;

    const registry = this.#buildRegistry(registryEntries);
    const normalizedFindings = this.#sortFindings(findings);
    const summary = this.#buildSummary(registryEntries, normalizedFindings);
    const evaluation = this.#buildEvaluation(
      normalizedFindings,
      configuration,
    );

    return this.#deepFreeze({
      stage: AIEnterprisePipelineLifecycleRegistryStage.descriptor,
      metadata,
      configuration,
      policy,
      registry,
      findings: normalizedFindings,
      summary,
      evaluation,
    });
  }

  #resolveConfiguration(configuration) {
    const supplied = this.#asPlainObject(configuration);
    const allowedStatuses = Array.isArray(supplied.allowedStatuses)
      ? supplied.allowedStatuses
      : DEFAULT_CONFIGURATION.allowedStatuses;

    return this.#deepFreeze({
      ...DEFAULT_CONFIGURATION,
      ...supplied,
      allowedStatuses: this.#normalizeStringArray(
        allowedStatuses,
        true,
      ),
    });
  }

  #resolvePolicy(policy) {
    return this.#deepFreeze({
      ...DEFAULT_POLICY,
      ...this.#asPlainObject(policy),
    });
  }

  #normalizeMetadata(metadata, configuration) {
    return this.#normalizeValue(
      this.#asPlainObject(metadata),
      configuration,
    );
  }

  #extractLifecycleEntries(lifecycle) {
    if (Array.isArray(lifecycle)) {
      return lifecycle.map((entry) => this.#asPlainObject(entry));
    }

    const lifecycleObject = this.#asPlainObject(lifecycle);

    if (Array.isArray(lifecycleObject.entries)) {
      return lifecycleObject.entries.map((entry) =>
        this.#asPlainObject(entry),
      );
    }

    return [];
  }

  #validateRoot(source, configuration) {
    const findings = [];

    if (!this.#isPlainObject(source)) {
      findings.push(
        this.#createFinding({
          code: 'LIFECYCLE_REGISTRY_INVALID_INPUT',
          severity: 'error',
          path: '$',
          message: 'Lifecycle registry input must be a plain object.',
        }),
      );

      return findings;
    }

    if (configuration.rejectUnknownFields) {
      Object.keys(source)
        .filter((field) => !ROOT_FIELDS.includes(field))
        .sort((left, right) => left.localeCompare(right))
        .forEach((field) => {
          findings.push(
            this.#createFinding({
              code: 'LIFECYCLE_REGISTRY_UNKNOWN_ROOT_FIELD',
              severity: configuration.strict ? 'error' : 'warning',
              path: `$.${field}`,
              message: `Unknown lifecycle registry root field: ${field}.`,
            }),
          );
        });
    }

    return findings;
  }

  #validateLifecycleEntries(entries, configuration, policy) {
    const findings = [];
    const identifiers = new Map();
    const normalizedIds = entries.map((entry) =>
      this.#normalizeIdentifier(entry.id, configuration),
    );
    const knownIds = new Set(normalizedIds.filter(Boolean));

    if (configuration.requireLifecycleEntries && entries.length === 0) {
      findings.push(
        this.#createFinding({
          code: 'LIFECYCLE_REGISTRY_ENTRIES_REQUIRED',
          severity: 'error',
          path: '$.lifecycle',
          message: 'At least one lifecycle entry is required.',
        }),
      );
    }

    entries.forEach((entry, index) => {
      const basePath = `$.lifecycle.entries[${index}]`;
      const normalizedId = normalizedIds[index];

      if (policy.requireEntryId && !normalizedId) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_ENTRY_ID_REQUIRED',
            severity: 'error',
            path: `${basePath}.id`,
            message: 'Lifecycle entry id is required.',
          }),
        );
      }

      if (policy.requireEntryType && !this.#hasText(entry.type)) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_ENTRY_TYPE_REQUIRED',
            severity: 'error',
            path: `${basePath}.type`,
            message: 'Lifecycle entry type is required.',
          }),
        );
      }

      if (policy.requireEntryStatus && !this.#hasText(entry.status)) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_ENTRY_STATUS_REQUIRED',
            severity: 'error',
            path: `${basePath}.status`,
            message: 'Lifecycle entry status is required.',
          }),
        );
      }

      if (policy.requireOwner && !this.#hasText(entry.owner)) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_ENTRY_OWNER_REQUIRED',
            severity: 'error',
            path: `${basePath}.owner`,
            message: 'Lifecycle entry owner is required by policy.',
          }),
        );
      }

      if (policy.requireVersion && !this.#hasText(entry.version)) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_ENTRY_VERSION_REQUIRED',
            severity: 'error',
            path: `${basePath}.version`,
            message: 'Lifecycle entry version is required by policy.',
          }),
        );
      }

      const normalizedStatus = this.#normalizeText(
        entry.status,
        configuration,
      ).toLowerCase();

      if (
        normalizedStatus &&
        !configuration.allowedStatuses.includes(normalizedStatus) &&
        !policy.allowUnknownStatuses
      ) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_STATUS_NOT_ALLOWED',
            severity: configuration.strict ? 'error' : 'warning',
            path: `${basePath}.status`,
            message: `Lifecycle status is not allowed: ${normalizedStatus}.`,
          }),
        );
      }

      if (normalizedId) {
        const occurrenceCount = identifiers.get(normalizedId) ?? 0;
        identifiers.set(normalizedId, occurrenceCount + 1);
      }

      if (configuration.rejectUnknownFields) {
        Object.keys(entry)
          .filter((field) => !ENTRY_FIELDS.includes(field))
          .sort((left, right) => left.localeCompare(right))
          .forEach((field) => {
            findings.push(
              this.#createFinding({
                code: 'LIFECYCLE_REGISTRY_UNKNOWN_ENTRY_FIELD',
                severity: configuration.strict ? 'error' : 'warning',
                path: `${basePath}.${field}`,
                message: `Unknown lifecycle entry field: ${field}.`,
              }),
            );
          });
      }

      const governanceReferences = this.#normalizeStringArray(
        entry.governanceReferences,
        configuration.deduplicateReferences,
      );

      const complianceReferences = this.#normalizeStringArray(
        entry.complianceReferences,
        configuration.deduplicateReferences,
      );

      if (
        policy.requireGovernanceReference &&
        governanceReferences.length === 0
      ) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_GOVERNANCE_REFERENCE_REQUIRED',
            severity: 'error',
            path: `${basePath}.governanceReferences`,
            message: 'A governance reference is required by policy.',
          }),
        );
      }

      if (
        policy.requireComplianceReference &&
        complianceReferences.length === 0
      ) {
        findings.push(
          this.#createFinding({
            code: 'LIFECYCLE_REGISTRY_COMPLIANCE_REFERENCE_REQUIRED',
            severity: 'error',
            path: `${basePath}.complianceReferences`,
            message: 'A compliance reference is required by policy.',
          }),
        );
      }

      const references = [
        ...this.#normalizeStringArray(
          entry.dependencies,
          configuration.deduplicateReferences,
        ),
        ...this.#normalizeStringArray(
          entry.transitions,
          configuration.deduplicateReferences,
        ),
      ];

      references.forEach((reference) => {
        const normalizedReference = this.#normalizeIdentifier(
          reference,
          configuration,
        );

        if (
          !policy.allowSelfReferences &&
          normalizedId &&
          normalizedReference === normalizedId
        ) {
          findings.push(
            this.#createFinding({
              code: 'LIFECYCLE_REGISTRY_SELF_REFERENCE_NOT_ALLOWED',
              severity: 'error',
              path: basePath,
              message: `Lifecycle entry cannot reference itself: ${normalizedId}.`,
            }),
          );
        }

        if (normalizedReference && !knownIds.has(normalizedReference)) {
          findings.push(
            this.#createFinding({
              code: 'LIFECYCLE_REGISTRY_REFERENCE_NOT_REGISTERED',
              severity: configuration.strict ? 'error' : 'warning',
              path: basePath,
              message: `Lifecycle reference is not registered: ${normalizedReference}.`,
            }),
          );
        }
      });
    });

    if (!policy.allowDuplicateIds) {
      [...identifiers.entries()]
        .filter(([, count]) => count > 1)
        .sort(([left], [right]) => left.localeCompare(right))
        .forEach(([identifier, count]) => {
          findings.push(
            this.#createFinding({
              code: 'LIFECYCLE_REGISTRY_DUPLICATE_ENTRY_ID',
              severity: 'error',
              path: '$.lifecycle.entries',
              message: `Lifecycle entry id is duplicated ${count} times: ${identifier}.`,
            }),
          );
        });
    }

    return findings;
  }

  #normalizeLifecycleEntry(entry, index, configuration) {
    const source = this.#asPlainObject(entry);

    return this.#deepFreeze({
      id: this.#normalizeIdentifier(source.id, configuration),
      type: this.#normalizeText(source.type, configuration),
      name: this.#normalizeText(source.name, configuration),
      description: this.#normalizeText(
        source.description,
        configuration,
      ),
      status: this.#normalizeText(
        source.status,
        configuration,
      ).toLowerCase(),
      version: this.#normalizeText(source.version, configuration),
      owner: this.#normalizeText(source.owner, configuration),
      phase: this.#normalizeText(source.phase, configuration),
      transitions: this.#normalizeStringArray(
        source.transitions,
        configuration.deduplicateReferences,
      ).map((value) => this.#normalizeIdentifier(value, configuration)),
      dependencies: this.#normalizeStringArray(
        source.dependencies,
        configuration.deduplicateReferences,
      ).map((value) => this.#normalizeIdentifier(value, configuration)),
      governanceReferences: this.#normalizeStringArray(
        source.governanceReferences,
        configuration.deduplicateReferences,
      ),
      complianceReferences: this.#normalizeStringArray(
        source.complianceReferences,
        configuration.deduplicateReferences,
      ),
      metadata: this.#normalizeValue(source.metadata, configuration),
      configuration: this.#normalizeValue(
        source.configuration,
        configuration,
      ),
      policy: this.#normalizeValue(source.policy, configuration),
      registry: Object.freeze({
        ordinal: index,
        registered: true,
      }),
    });
  }

  #buildRegistry(entries) {
    const byId = {};
    const byType = {};
    const byStatus = {};

    entries.forEach((entry) => {
      if (
        entry.id &&
        !Object.prototype.hasOwnProperty.call(byId, entry.id)
      ) {
        byId[entry.id] = entry;
      }

      this.#appendIndex(byType, entry.type || 'unspecified', entry.id);
      this.#appendIndex(
        byStatus,
        entry.status || 'unspecified',
        entry.id,
      );
    });

    return this.#deepFreeze({
      entries,
      indexes: {
        byId,
        byType: this.#sortIndex(byType),
        byStatus: this.#sortIndex(byStatus),
      },
    });
  }

  #buildSummary(entries, findings) {
    const severityCounts = findings.reduce(
      (counts, finding) => ({
        ...counts,
        [finding.severity]:
          (counts[finding.severity] ?? 0) + 1,
      }),
      {},
    );

    return this.#deepFreeze({
      totalEntries: entries.length,
      registeredEntries: entries.filter(
        (entry) => entry.registry.registered,
      ).length,
      uniqueEntryIds: new Set(
        entries.map((entry) => entry.id).filter(Boolean),
      ).size,
      totalFindings: findings.length,
      findingsBySeverity: severityCounts,
    });
  }

  #buildEvaluation(findings, configuration) {
    const errorCount = findings.filter(
      (finding) => finding.severity === 'error',
    ).length;

    const warningCount = findings.filter(
      (finding) => finding.severity === 'warning',
    ).length;

    const status = !configuration.enabled
      ? 'disabled'
      : errorCount > 0
        ? 'rejected'
        : warningCount > 0
          ? 'accepted-with-findings'
          : 'accepted';

    return this.#deepFreeze({
      status,
      accepted:
        status === 'accepted' ||
        status === 'accepted-with-findings',
      errors: errorCount,
      warnings: warningCount,
    });
  }

  #createFinding({ code, severity, path, message }) {
    return this.#deepFreeze({
      code,
      severity,
      path,
      message,
      domain: STAGE_DOMAIN,
      capability: STAGE_CAPABILITY,
    });
  }

  #appendIndex(index, key, value) {
    if (!Object.prototype.hasOwnProperty.call(index, key)) {
      index[key] = [];
    }

    if (value && !index[key].includes(value)) {
      index[key].push(value);
    }
  }

  #sortIndex(index) {
    return Object.keys(index)
      .sort((left, right) => left.localeCompare(right))
      .reduce((sortedIndex, key) => {
        sortedIndex[key] = [...index[key]].sort((left, right) =>
          left.localeCompare(right),
        );

        return sortedIndex;
      }, {});
  }

  #sortEntries(entries) {
    return [...entries].sort((left, right) => {
      const idComparison = left.id.localeCompare(right.id);

      if (idComparison !== 0) {
        return idComparison;
      }

      const typeComparison = left.type.localeCompare(right.type);

      if (typeComparison !== 0) {
        return typeComparison;
      }

      return left.registry.ordinal - right.registry.ordinal;
    });
  }

  #sortFindings(findings) {
    const severityOrder = Object.freeze({
      error: 0,
      warning: 1,
      information: 2,
    });

    return [...findings].sort((left, right) => {
      const severityComparison =
        (severityOrder[left.severity] ??
          Number.MAX_SAFE_INTEGER) -
        (severityOrder[right.severity] ??
          Number.MAX_SAFE_INTEGER);

      if (severityComparison !== 0) {
        return severityComparison;
      }

      const pathComparison = left.path.localeCompare(right.path);

      if (pathComparison !== 0) {
        return pathComparison;
      }

      return left.code.localeCompare(right.code);
    });
  }

  #normalizeIdentifier(value, configuration) {
    const normalized = this.#normalizeText(value, configuration);

    if (!configuration.normalizeIdentifiers) {
      return normalized;
    }

    return normalized
      .toLowerCase()
      .replace(/[^a-z0-9._:-]+/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^-|-$/g, '');
  }

  #normalizeText(value, configuration) {
    if (typeof value !== 'string') {
      return '';
    }

    return configuration.normalizeText
      ? value.trim().replace(/\s+/g, ' ')
      : value;
  }

  #normalizeStringArray(value, deduplicate) {
    const values = Array.isArray(value) ? value : [];

    const normalized = values
      .filter((item) => typeof item === 'string')
      .map((item) => item.trim().replace(/\s+/g, ' '))
      .filter(Boolean);

    const result = deduplicate
      ? [...new Set(normalized)]
      : normalized;

    return Object.freeze(
      [...result].sort((left, right) =>
        left.localeCompare(right),
      ),
    );
  }

  #normalizeValue(value, configuration) {
    if (Array.isArray(value)) {
      return Object.freeze(
        value.map((item) =>
          this.#normalizeValue(item, configuration),
        ),
      );
    }

    if (this.#isPlainObject(value)) {
      return this.#deepFreeze(
        Object.keys(value)
          .sort((left, right) => left.localeCompare(right))
          .reduce((normalized, key) => {
            normalized[key] = this.#normalizeValue(
              value[key],
              configuration,
            );

            return normalized;
          }, {}),
      );
    }

    if (typeof value === 'string') {
      return this.#normalizeText(value, configuration);
    }

    if (
      value === null ||
      typeof value === 'boolean' ||
      typeof value === 'number'
    ) {
      return value;
    }

    return null;
  }

  #asPlainObject(value) {
    return this.#isPlainObject(value) ? value : {};
  }

  #isPlainObject(value) {
    if (value === null || typeof value !== 'object') {
      return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return (
      prototype === Object.prototype ||
      prototype === null
    );
  }

  #hasText(value) {
    return (
      typeof value === 'string' &&
      value.trim().length > 0
    );
  }

  #deepFreeze(value) {
    if (
      value === null ||
      typeof value !== 'object' ||
      Object.isFrozen(value)
    ) {
      return value;
    }

    Object.getOwnPropertyNames(value).forEach((property) => {
      this.#deepFreeze(value[property]);
    });

    return Object.freeze(value);
  }
}