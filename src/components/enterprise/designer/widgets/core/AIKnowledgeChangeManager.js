/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeChangeManager
 *
 * Centralized Enterprise manager for Knowledge Layer Change Metadata.
 * No AI logic, no inference, no LLM, no RAG, no retrieval, no remediation.
 */

const DEFAULT_MANAGER_VERSION = "2.0.0";

const CHANGE_STATUSES = Object.freeze({
  DRAFT: "draft",
  REGISTERED: "registered",
  SCHEDULED: "scheduled",
  IN_REVIEW: "in_review",
  APPROVED: "approved",
  REJECTED: "rejected",
  VALIDATED: "validated",
  VERIFIED: "verified",
  CANCELLED: "cancelled",
  CLOSED: "closed",
  ARCHIVED: "archived",
});

const CHANGE_TYPES = Object.freeze({
  CONFIGURATION: "configuration",
  METADATA: "metadata",
  POLICY: "policy",
  GOVERNANCE: "governance",
  COMPLIANCE: "compliance",
  SECURITY: "security",
  PRIVACY: "privacy",
  SCHEMA: "schema",
  VERSION: "version",
  DEPENDENCY: "dependency",
  RELATIONSHIP: "relationship",
  CATALOG: "catalog",
});

const CHANGE_PRIORITIES = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
});

const CHANGE_RISK_LEVELS = Object.freeze({
  NONE: "none",
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
});

const DEFAULT_CONFIG = Object.freeze({
  tenantId: "default",
  contextId: "default",
  maxHistoryEntries: 500,
  enableEvents: true,
  enableAuditTrail: true,
  enableStrictValidation: true,
  serializationFormat: "json",
  immutableSnapshots: true,
});

function nowIso() {
  return new Date().toISOString();
}

function createId(prefix = "change") {
  const entropy =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

  return `${prefix}-${entropy}`;
}

function deepClone(value) {
  if (value === null || value === undefined) return value;

  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }

  return JSON.parse(JSON.stringify(value));
}

function freezeDeep(value) {
  if (!value || typeof value !== "object") return value;

  Object.freeze(value);

  Object.keys(value).forEach((key) => {
    const child = value[key];
    if (child && typeof child === "object" && !Object.isFrozen(child)) {
      freezeDeep(child);
    }
  });

  return value;
}

function normalizeArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function normalizeString(value, fallback = "") {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim();
  return normalized || fallback;
}

function assertPlainObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${label} must be a plain object.`);
  }
}

class EnterpriseEventBus {
  constructor({ enabled = true } = {}) {
    this.enabled = Boolean(enabled);
    this.listeners = new Map();
  }

  on(eventName, handler) {
    if (typeof handler !== "function") {
      throw new TypeError("Event handler must be a function.");
    }

    const listeners = this.listeners.get(eventName) || new Set();
    listeners.add(handler);
    this.listeners.set(eventName, listeners);

    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    const listeners = this.listeners.get(eventName);
    if (!listeners) return false;

    const removed = listeners.delete(handler);
    if (listeners.size === 0) this.listeners.delete(eventName);

    return removed;
  }

  emit(eventName, payload) {
    if (!this.enabled) return;

    const listeners = this.listeners.get(eventName);
    if (!listeners) return;

    for (const handler of listeners) {
      handler(deepClone(payload));
    }
  }
}

class ChangeValidationService {
  constructor({ strict = true } = {}) {
    this.strict = Boolean(strict);
  }

  validateCreatePayload(payload) {
    assertPlainObject(payload, "Change payload");

    const title = normalizeString(payload.title);
    const domain = normalizeString(payload.domain);
    const category = normalizeString(payload.category);
    const type = normalizeString(payload.type);

    if (!title) throw new Error("Change title is required.");
    if (!domain) throw new Error("Change domain is required.");
    if (!category) throw new Error("Change category is required.");
    if (!type) throw new Error("Change type is required.");

    if (this.strict && !Object.values(CHANGE_TYPES).includes(type)) {
      throw new Error(`Unsupported change type: ${type}`);
    }

    return true;
  }

  validateStatusTransition(currentStatus, nextStatus) {
    const transitions = {
      [CHANGE_STATUSES.DRAFT]: [
        CHANGE_STATUSES.REGISTERED,
        CHANGE_STATUSES.CANCELLED,
      ],
      [CHANGE_STATUSES.REGISTERED]: [
        CHANGE_STATUSES.SCHEDULED,
        CHANGE_STATUSES.IN_REVIEW,
        CHANGE_STATUSES.CANCELLED,
      ],
      [CHANGE_STATUSES.SCHEDULED]: [
        CHANGE_STATUSES.IN_REVIEW,
        CHANGE_STATUSES.CANCELLED,
      ],
      [CHANGE_STATUSES.IN_REVIEW]: [
        CHANGE_STATUSES.APPROVED,
        CHANGE_STATUSES.REJECTED,
        CHANGE_STATUSES.CANCELLED,
      ],
      [CHANGE_STATUSES.APPROVED]: [
        CHANGE_STATUSES.VALIDATED,
        CHANGE_STATUSES.CANCELLED,
      ],
      [CHANGE_STATUSES.REJECTED]: [
        CHANGE_STATUSES.IN_REVIEW,
        CHANGE_STATUSES.CANCELLED,
        CHANGE_STATUSES.ARCHIVED,
      ],
      [CHANGE_STATUSES.VALIDATED]: [
        CHANGE_STATUSES.VERIFIED,
        CHANGE_STATUSES.CANCELLED,
      ],
      [CHANGE_STATUSES.VERIFIED]: [
        CHANGE_STATUSES.CLOSED,
        CHANGE_STATUSES.ARCHIVED,
      ],
      [CHANGE_STATUSES.CANCELLED]: [CHANGE_STATUSES.ARCHIVED],
      [CHANGE_STATUSES.CLOSED]: [CHANGE_STATUSES.ARCHIVED],
      [CHANGE_STATUSES.ARCHIVED]: [],
    };

    const allowed = transitions[currentStatus] || [];

    if (!allowed.includes(nextStatus)) {
      throw new Error(
        `Invalid change status transition from "${currentStatus}" to "${nextStatus}".`
      );
    }

    return true;
  }

  validateConsistency(change) {
    assertPlainObject(change, "Change");

    if (!change.id) throw new Error("Change id is required.");
    if (!change.metadata) throw new Error("Change metadata is required.");
    if (!change.lifecycle) throw new Error("Change lifecycle is required.");
    if (!change.audit) throw new Error("Change audit metadata is required.");

    return true;
  }
}

class ChangePolicyService {
  constructor({ policies = [] } = {}) {
    this.policies = new Map();

    normalizeArray(policies).forEach((policy) => {
      this.registerPolicy(policy);
    });
  }

  registerPolicy(policy) {
    assertPlainObject(policy, "Change policy");

    const id = normalizeString(policy.id, createId("policy"));

    const normalized = {
      id,
      name: normalizeString(policy.name, id),
      enabled: policy.enabled !== false,
      priority: policy.priority || CHANGE_PRIORITIES.MEDIUM,
      domains: normalizeArray(policy.domains).map(String),
      categories: normalizeArray(policy.categories).map(String),
      types: normalizeArray(policy.types).map(String),
      rules: normalizeArray(policy.rules),
      metadata: deepClone(policy.metadata || {}),
      createdAt: policy.createdAt || nowIso(),
      updatedAt: nowIso(),
    };

    this.policies.set(id, normalized);

    return deepClone(normalized);
  }

  listPolicies(filter = {}) {
    return Array.from(this.policies.values())
      .filter((policy) => {
        if (filter.enabled !== undefined && policy.enabled !== filter.enabled) {
          return false;
        }

        if (filter.domain && policy.domains.length > 0) {
          return policy.domains.includes(filter.domain);
        }

        if (filter.category && policy.categories.length > 0) {
          return policy.categories.includes(filter.category);
        }

        if (filter.type && policy.types.length > 0) {
          return policy.types.includes(filter.type);
        }

        return true;
      })
      .map(deepClone);
  }

  evaluate(change) {
    const applicablePolicies = this.listPolicies({
      enabled: true,
      domain: change.metadata.domain,
      category: change.metadata.category,
      type: change.metadata.type,
    });

    const violations = [];

    for (const policy of applicablePolicies) {
      for (const rule of policy.rules) {
        if (typeof rule?.validate === "function") {
          const result = rule.validate(deepClone(change));

          if (result !== true) {
            violations.push({
              policyId: policy.id,
              ruleId: rule.id || "anonymous-rule",
              message:
                typeof result === "string"
                  ? result
                  : rule.message || "Policy rule violation.",
            });
          }
        }
      }
    }

    return {
      allowed: violations.length === 0,
      policies: applicablePolicies.map((policy) => policy.id),
      violations,
      evaluatedAt: nowIso(),
    };
  }
}

class ChangeRegistry {
  constructor() {
    this.records = new Map();
    this.lockVersion = 0;
  }

  save(change) {
    this.lockVersion += 1;
    const normalized = deepClone(change);
    normalized.registryVersion = this.lockVersion;
    this.records.set(normalized.id, normalized);
    return deepClone(normalized);
  }

  get(id) {
    const record = this.records.get(id);
    return record ? deepClone(record) : null;
  }

  has(id) {
    return this.records.has(id);
  }

  delete(id) {
    return this.records.delete(id);
  }

  list() {
    return Array.from(this.records.values()).map(deepClone);
  }

  clear() {
    this.records.clear();
    this.lockVersion += 1;
  }

  size() {
    return this.records.size;
  }
}

export default class AIKnowledgeChangeManager {
  constructor({
    config = {},
    registry,
    eventBus,
    validationService,
    policyService,
    governanceHooks = [],
    complianceHooks = [],
    securityHooks = [],
    privacyHooks = [],
    logger = console,
  } = {}) {
    this.config = Object.freeze({
      ...DEFAULT_CONFIG,
      ...config,
    });

    this.registry = registry || new ChangeRegistry();
    this.eventBus =
      eventBus ||
      new EnterpriseEventBus({
        enabled: this.config.enableEvents,
      });

    this.validationService =
      validationService ||
      new ChangeValidationService({
        strict: this.config.enableStrictValidation,
      });

    this.policyService = policyService || new ChangePolicyService();

    this.hooks = {
      governance: normalizeArray(governanceHooks),
      compliance: normalizeArray(complianceHooks),
      security: normalizeArray(securityHooks),
      privacy: normalizeArray(privacyHooks),
    };

    this.logger = logger;
    this.managerId = createId("ai-knowledge-change-manager");
    this.version = DEFAULT_MANAGER_VERSION;
  }

  createChange(payload, executionContext = {}) {
    this.validationService.validateCreatePayload(payload);

    const timestamp = nowIso();
    const id = normalizeString(payload.id, createId("knowledge-change"));

    if (this.registry.has(id)) {
      throw new Error(`Change already exists: ${id}`);
    }

    const change = {
      id,
      tenantId: payload.tenantId || executionContext.tenantId || this.config.tenantId,
      contextId:
        payload.contextId || executionContext.contextId || this.config.contextId,

      metadata: {
        title: normalizeString(payload.title),
        description: normalizeString(payload.description),
        domain: normalizeString(payload.domain),
        category: normalizeString(payload.category),
        classification: normalizeString(payload.classification, "standard"),
        taxonomy: deepClone(payload.taxonomy || {}),
        type: normalizeString(payload.type),
        scope: deepClone(payload.scope || {}),
        context: deepClone(payload.context || {}),
        priority: payload.priority || CHANGE_PRIORITIES.MEDIUM,
        status: CHANGE_STATUSES.DRAFT,
        tags: normalizeArray(payload.tags).map(String),
        labels: deepClone(payload.labels || {}),
      },

      ownership: {
        owner: normalizeString(payload.owner),
        assignee: normalizeString(payload.assignee),
        reviewers: normalizeArray(payload.reviewers).map(String),
        approvers: normalizeArray(payload.approvers).map(String),
        accountableUnit: normalizeString(payload.accountableUnit),
      },

      scheduling: {
        plannedStartAt: payload.plannedStartAt || null,
        plannedEndAt: payload.plannedEndAt || null,
        changeWindow: deepClone(payload.changeWindow || null),
        freezeWindow: deepClone(payload.freezeWindow || null),
        calendarRef: payload.calendarRef || null,
        timezone: payload.timezone || "UTC",
      },

      impact: {
        level: payload.impact?.level || "undetermined",
        assets: normalizeArray(payload.impact?.assets),
        domains: normalizeArray(payload.impact?.domains),
        dependencies: normalizeArray(payload.impact?.dependencies),
        relationships: normalizeArray(payload.impact?.relationships),
        compatibility: deepClone(payload.impact?.compatibility || {}),
      },

      risk: {
        level: payload.risk?.level || CHANGE_RISK_LEVELS.NONE,
        factors: normalizeArray(payload.risk?.factors),
        mitigations: normalizeArray(payload.risk?.mitigations),
        residualRisk: payload.risk?.residualRisk || CHANGE_RISK_LEVELS.NONE,
      },

      sourceTarget: {
        source: deepClone(payload.source || {}),
        target: deepClone(payload.target || {}),
      },

      versioning: {
        version: payload.version || "1.0.0",
        previousVersion: payload.previousVersion || null,
        nextVersion: payload.nextVersion || null,
        revision: 1,
      },

      lifecycle: {
        status: CHANGE_STATUSES.DRAFT,
        createdAt: timestamp,
        updatedAt: timestamp,
        registeredAt: null,
        scheduledAt: null,
        reviewedAt: null,
        approvedAt: null,
        rejectedAt: null,
        validatedAt: null,
        verifiedAt: null,
        closedAt: null,
        archivedAt: null,
      },

      workflow: {
        workflowId: payload.workflowId || null,
        stage: payload.stage || "initial",
        steps: normalizeArray(payload.steps),
        sessionId: payload.sessionId || createId("change-session"),
        orderingKey: payload.orderingKey || timestamp,
      },

      packaging: {
        packageId: payload.packageId || null,
        format: payload.format || this.config.serializationFormat,
        serialization: payload.serialization || "canonical-json",
        importRef: payload.importRef || null,
        exportRef: payload.exportRef || null,
      },

      catalog: {
        inventoryRefs: normalizeArray(payload.inventoryRefs),
        catalogRefs: normalizeArray(payload.catalogRefs),
      },

      monitoring: {
        metrics: deepClone(payload.metrics || {}),
        statistics: {},
        trends: {},
        monitoringRefs: normalizeArray(payload.monitoringRefs),
      },

      audit: {
        createdBy: executionContext.actor || payload.createdBy || "system",
        updatedBy: executionContext.actor || payload.createdBy || "system",
        history: [],
        auditRefs: normalizeArray(payload.auditRefs),
      },

      hooks: {
        governance: {},
        compliance: {},
        security: {},
        privacy: {},
      },
    };

    this.appendHistory(change, "created", {
      actor: change.audit.createdBy,
      status: CHANGE_STATUSES.DRAFT,
    });

    this.validationService.validateConsistency(change);

    const policyEvaluation = this.policyService.evaluate(change);
    change.policy = policyEvaluation;

    this.executeHooks(change, executionContext);

    const saved = this.persist(change);

    this.emit("knowledge.change.created", saved);

    return saved;
  }

  registerChange(changeId, executionContext = {}) {
    return this.transition(changeId, CHANGE_STATUSES.REGISTERED, executionContext);
  }

  scheduleChange(changeId, schedulingMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.scheduling = {
      ...change.scheduling,
      ...deepClone(schedulingMetadata),
    };

    change.lifecycle.scheduledAt = nowIso();

    this.appendHistory(change, "scheduling_updated", {
      actor: executionContext.actor || "system",
      scheduling: change.scheduling,
    });

    const saved = this.persist(change);

    this.emit("knowledge.change.scheduled.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.SCHEDULED, executionContext);
  }

  submitForReview(changeId, reviewMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.review = {
      ...(change.review || {}),
      ...deepClone(reviewMetadata),
      submittedAt: nowIso(),
      submittedBy: executionContext.actor || "system",
    };

    this.appendHistory(change, "review_submitted", {
      actor: executionContext.actor || "system",
      review: change.review,
    });

    this.persist(change);

    return this.transition(changeId, CHANGE_STATUSES.IN_REVIEW, executionContext);
  }

  approveChange(changeId, approvalMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.approval = {
      ...(change.approval || {}),
      ...deepClone(approvalMetadata),
      approvedAt: nowIso(),
      approvedBy: executionContext.actor || "system",
    };

    const saved = this.persist(change);

    this.emit("knowledge.change.approval.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.APPROVED, executionContext);
  }

  rejectChange(changeId, rejectionMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.rejection = {
      ...(change.rejection || {}),
      ...deepClone(rejectionMetadata),
      rejectedAt: nowIso(),
      rejectedBy: executionContext.actor || "system",
    };

    const saved = this.persist(change);

    this.emit("knowledge.change.rejection.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.REJECTED, executionContext);
  }

  validateChange(changeId, validationMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.validation = {
      ...(change.validation || {}),
      ...deepClone(validationMetadata),
      validatedAt: nowIso(),
      validatedBy: executionContext.actor || "system",
      consistent: true,
      integrityChecked: true,
    };

    this.validationService.validateConsistency(change);

    const saved = this.persist(change);

    this.emit("knowledge.change.validation.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.VALIDATED, executionContext);
  }

  verifyChange(changeId, verificationMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.verification = {
      ...(change.verification || {}),
      ...deepClone(verificationMetadata),
      verifiedAt: nowIso(),
      verifiedBy: executionContext.actor || "system",
      compatibilityChecked: true,
    };

    const saved = this.persist(change);

    this.emit("knowledge.change.verification.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.VERIFIED, executionContext);
  }

  closeChange(changeId, closeMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.closure = {
      ...(change.closure || {}),
      ...deepClone(closeMetadata),
      closedAt: nowIso(),
      closedBy: executionContext.actor || "system",
    };

    const saved = this.persist(change);

    this.emit("knowledge.change.closure.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.CLOSED, executionContext);
  }

  cancelChange(changeId, cancelMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.cancellation = {
      ...(change.cancellation || {}),
      ...deepClone(cancelMetadata),
      cancelledAt: nowIso(),
      cancelledBy: executionContext.actor || "system",
    };

    const saved = this.persist(change);

    this.emit("knowledge.change.cancellation.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.CANCELLED, executionContext);
  }

  archiveChange(changeId, archiveMetadata = {}, executionContext = {}) {
    const change = this.requireChange(changeId);

    change.archive = {
      ...(change.archive || {}),
      ...deepClone(archiveMetadata),
      archivedAt: nowIso(),
      archivedBy: executionContext.actor || "system",
    };

    const saved = this.persist(change);

    this.emit("knowledge.change.archive.metadata.updated", saved);

    return this.transition(changeId, CHANGE_STATUSES.ARCHIVED, executionContext);
  }

  updateChangeMetadata(changeId, metadataPatch = {}, executionContext = {}) {
    assertPlainObject(metadataPatch, "Metadata patch");

    const change = this.requireChange(changeId);

    change.metadata = {
      ...change.metadata,
      ...deepClone(metadataPatch),
    };

    change.versioning.revision += 1;

    this.appendHistory(change, "metadata_updated", {
      actor: executionContext.actor || "system",
      patch: metadataPatch,
    });

    const policyEvaluation = this.policyService.evaluate(change);
    change.policy = policyEvaluation;

    this.executeHooks(change, executionContext);

    const saved = this.persist(change);

    this.emit("knowledge.change.metadata.updated", saved);

    return saved;
  }

  updateOwnership(changeId, ownershipPatch = {}, executionContext = {}) {
    assertPlainObject(ownershipPatch, "Ownership patch");

    const change = this.requireChange(changeId);

    change.ownership = {
      ...change.ownership,
      ...deepClone(ownershipPatch),
    };

    this.appendHistory(change, "ownership_updated", {
      actor: executionContext.actor || "system",
      patch: ownershipPatch,
    });

    const saved = this.persist(change);

    this.emit("knowledge.change.ownership.updated", saved);

    return saved;
  }

  updateImpactMetadata(changeId, impactPatch = {}, executionContext = {}) {
    assertPlainObject(impactPatch, "Impact patch");

    const change = this.requireChange(changeId);

    change.impact = {
      ...change.impact,
      ...deepClone(impactPatch),
    };

    this.appendHistory(change, "impact_metadata_updated", {
      actor: executionContext.actor || "system",
      patch: impactPatch,
    });

    const saved = this.persist(change);

    this.emit("knowledge.change.impact.updated", saved);

    return saved;
  }

  updateRiskMetadata(changeId, riskPatch = {}, executionContext = {}) {
    assertPlainObject(riskPatch, "Risk patch");

    const change = this.requireChange(changeId);

    change.risk = {
      ...change.risk,
      ...deepClone(riskPatch),
    };

    this.appendHistory(change, "risk_metadata_updated", {
      actor: executionContext.actor || "system",
      patch: riskPatch,
    });

    const saved = this.persist(change);

    this.emit("knowledge.change.risk.updated", saved);

    return saved;
  }

  transition(changeId, nextStatus, executionContext = {}) {
    const change = this.requireChange(changeId);

    this.validationService.validateStatusTransition(
      change.lifecycle.status,
      nextStatus
    );

    const previousStatus = change.lifecycle.status;
    const timestamp = nowIso();

    change.lifecycle.status = nextStatus;
    change.metadata.status = nextStatus;
    change.lifecycle.updatedAt = timestamp;

    if (nextStatus === CHANGE_STATUSES.REGISTERED) {
      change.lifecycle.registeredAt = timestamp;
    }

    if (nextStatus === CHANGE_STATUSES.APPROVED) {
      change.lifecycle.approvedAt = timestamp;
    }

    if (nextStatus === CHANGE_STATUSES.REJECTED) {
      change.lifecycle.rejectedAt = timestamp;
    }

    if (nextStatus === CHANGE_STATUSES.VALIDATED) {
      change.lifecycle.validatedAt = timestamp;
    }

    if (nextStatus === CHANGE_STATUSES.VERIFIED) {
      change.lifecycle.verifiedAt = timestamp;
    }

    if (nextStatus === CHANGE_STATUSES.CLOSED) {
      change.lifecycle.closedAt = timestamp;
    }

    if (nextStatus === CHANGE_STATUSES.ARCHIVED) {
      change.lifecycle.archivedAt = timestamp;
    }

    this.appendHistory(change, "status_transition", {
      actor: executionContext.actor || "system",
      previousStatus,
      nextStatus,
    });

    const saved = this.persist(change);

    this.emit("knowledge.change.status.changed", saved);

    return saved;
  }

  getChange(changeId) {
    return this.registry.get(changeId);
  }

  requireChange(changeId) {
    const change = this.getChange(changeId);

    if (!change) {
      throw new Error(`Change not found: ${changeId}`);
    }

    return change;
  }

  listChanges(filter = {}) {
    return this.registry.list().filter((change) => this.matchesFilter(change, filter));
  }

  searchChanges(query = {}) {
    assertPlainObject(query, "Change query");

    return this.listChanges(query).sort((a, b) =>
      String(a.workflow.orderingKey).localeCompare(String(b.workflow.orderingKey))
    );
  }

  getChangesByStatus(status) {
    return this.listChanges({ status });
  }

  getChangesByDomain(domain) {
    return this.listChanges({ domain });
  }

  getChangesByCategory(category) {
    return this.listChanges({ category });
  }

  getChangeHistory(changeId) {
    const change = this.requireChange(changeId);
    return deepClone(change.audit.history);
  }

  registerPolicy(policy) {
    const saved = this.policyService.registerPolicy(policy);

    this.emit("knowledge.change.policy.registered", saved);

    return saved;
  }

  listPolicies(filter = {}) {
    return this.policyService.listPolicies(filter);
  }

  exportChanges(filter = {}) {
    const records = this.listChanges(filter);

    return {
      format: this.config.serializationFormat,
      exportedAt: nowIso(),
      managerVersion: this.version,
      tenantId: this.config.tenantId,
      count: records.length,
      records,
    };
  }

  importChanges(packagePayload, executionContext = {}) {
    assertPlainObject(packagePayload, "Import package");

    const records = normalizeArray(packagePayload.records);
    const imported = [];

    for (const record of records) {
      this.validationService.validateConsistency(record);

      const change = deepClone(record);
      change.audit.updatedBy = executionContext.actor || "system";

      this.appendHistory(change, "imported", {
        actor: executionContext.actor || "system",
        packageFormat: packagePayload.format || this.config.serializationFormat,
      });

      imported.push(this.persist(change));
    }

    this.emit("knowledge.change.import.completed", {
      importedAt: nowIso(),
      count: imported.length,
      records: imported,
    });

    return imported;
  }

  serializeChange(changeId) {
    const change = this.requireChange(changeId);

    return JSON.stringify({
      format: this.config.serializationFormat,
      serializedAt: nowIso(),
      record: change,
    });
  }

  deserializeChange(serializedPayload, executionContext = {}) {
    const parsed =
      typeof serializedPayload === "string"
        ? JSON.parse(serializedPayload)
        : deepClone(serializedPayload);

    assertPlainObject(parsed, "Serialized change payload");

    const record = parsed.record || parsed;
    this.validationService.validateConsistency(record);

    record.audit.updatedBy = executionContext.actor || "system";

    this.appendHistory(record, "deserialized", {
      actor: executionContext.actor || "system",
      sourceFormat: parsed.format || this.config.serializationFormat,
    });

    return this.persist(record);
  }

  getInventory() {
    const changes = this.registry.list();

    return {
      generatedAt: nowIso(),
      total: changes.length,
      byStatus: this.groupCount(changes, (change) => change.lifecycle.status),
      byDomain: this.groupCount(changes, (change) => change.metadata.domain),
      byCategory: this.groupCount(changes, (change) => change.metadata.category),
      byType: this.groupCount(changes, (change) => change.metadata.type),
      byRisk: this.groupCount(changes, (change) => change.risk.level),
    };
  }

  getMetrics() {
    const changes = this.registry.list();
    const closed = changes.filter(
      (change) => change.lifecycle.status === CHANGE_STATUSES.CLOSED
    );

    return {
      generatedAt: nowIso(),
      totalChanges: changes.length,
      openChanges: changes.filter((change) =>
        [
          CHANGE_STATUSES.DRAFT,
          CHANGE_STATUSES.REGISTERED,
          CHANGE_STATUSES.SCHEDULED,
          CHANGE_STATUSES.IN_REVIEW,
          CHANGE_STATUSES.APPROVED,
          CHANGE_STATUSES.VALIDATED,
          CHANGE_STATUSES.VERIFIED,
        ].includes(change.lifecycle.status)
      ).length,
      closedChanges: closed.length,
      archivedChanges: changes.filter(
        (change) => change.lifecycle.status === CHANGE_STATUSES.ARCHIVED
      ).length,
      rejectedChanges: changes.filter(
        (change) => change.lifecycle.status === CHANGE_STATUSES.REJECTED
      ).length,
      cancelledChanges: changes.filter(
        (change) => change.lifecycle.status === CHANGE_STATUSES.CANCELLED
      ).length,
      registrySize: this.registry.size(),
      policyCount: this.policyService.listPolicies().length,
    };
  }

  generateReport(filter = {}) {
    const records = this.listChanges(filter);

    return {
      reportId: createId("change-report"),
      generatedAt: nowIso(),
      managerVersion: this.version,
      filter: deepClone(filter),
      summary: {
        total: records.length,
        byStatus: this.groupCount(records, (change) => change.lifecycle.status),
        byPriority: this.groupCount(records, (change) => change.metadata.priority),
        byRisk: this.groupCount(records, (change) => change.risk.level),
      },
      records: records.map((change) => ({
        id: change.id,
        title: change.metadata.title,
        domain: change.metadata.domain,
        category: change.metadata.category,
        type: change.metadata.type,
        status: change.lifecycle.status,
        priority: change.metadata.priority,
        risk: change.risk.level,
        owner: change.ownership.owner,
        assignee: change.ownership.assignee,
        createdAt: change.lifecycle.createdAt,
        updatedAt: change.lifecycle.updatedAt,
      })),
    };
  }

  on(eventName, handler) {
    return this.eventBus.on(eventName, handler);
  }

  emit(eventName, payload) {
    this.eventBus.emit(eventName, {
      managerId: this.managerId,
      managerVersion: this.version,
      emittedAt: nowIso(),
      payload,
    });
  }

  executeHooks(change, executionContext) {
    const hookTypes = ["governance", "compliance", "security", "privacy"];

    for (const hookType of hookTypes) {
      for (const hook of this.hooks[hookType]) {
        if (typeof hook !== "function") continue;

        const result = hook(deepClone(change), deepClone(executionContext));

        change.hooks[hookType] = {
          ...(change.hooks[hookType] || {}),
          lastEvaluatedAt: nowIso(),
          result: result === undefined ? true : deepClone(result),
        };
      }
    }
  }

  appendHistory(change, action, details = {}) {
    if (!this.config.enableAuditTrail) return;

    const entry = {
      id: createId("change-history"),
      action,
      details: deepClone(details),
      timestamp: nowIso(),
    };

    change.audit.history = normalizeArray(change.audit.history);
    change.audit.history.push(entry);

    if (change.audit.history.length > this.config.maxHistoryEntries) {
      change.audit.history = change.audit.history.slice(
        change.audit.history.length - this.config.maxHistoryEntries
      );
    }
  }

  persist(change) {
    change.lifecycle.updatedAt = nowIso();
    change.audit.updatedAt = change.lifecycle.updatedAt;

    this.validationService.validateConsistency(change);

    const saved = this.registry.save(change);

    return this.config.immutableSnapshots ? freezeDeep(saved) : saved;
  }

  matchesFilter(change, filter = {}) {
    if (filter.id && change.id !== filter.id) return false;
    if (filter.tenantId && change.tenantId !== filter.tenantId) return false;
    if (filter.contextId && change.contextId !== filter.contextId) return false;
    if (filter.status && change.lifecycle.status !== filter.status) return false;
    if (filter.domain && change.metadata.domain !== filter.domain) return false;
    if (filter.category && change.metadata.category !== filter.category) return false;
    if (filter.type && change.metadata.type !== filter.type) return false;
    if (filter.priority && change.metadata.priority !== filter.priority) return false;
    if (filter.risk && change.risk.level !== filter.risk) return false;
    if (filter.owner && change.ownership.owner !== filter.owner) return false;
    if (filter.assignee && change.ownership.assignee !== filter.assignee) {
      return false;
    }

    if (filter.tag && !change.metadata.tags.includes(filter.tag)) {
      return false;
    }

    if (filter.text) {
      const text = String(filter.text).toLowerCase();
      const haystack = [
        change.id,
        change.metadata.title,
        change.metadata.description,
        change.metadata.domain,
        change.metadata.category,
        change.metadata.type,
        change.ownership.owner,
        change.ownership.assignee,
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(text)) return false;
    }

    return true;
  }

  groupCount(records, selector) {
    return records.reduce((accumulator, record) => {
      const key = selector(record) || "unclassified";
      accumulator[key] = (accumulator[key] || 0) + 1;
      return accumulator;
    }, {});
  }

  getManagerMetadata() {
    return {
      managerId: this.managerId,
      name: "AIKnowledgeChangeManager",
      version: this.version,
      scope: "AI Knowledge Layer Change Metadata Management",
      tenantId: this.config.tenantId,
      contextId: this.config.contextId,
      capabilities: [
        "change-registry",
        "change-metadata",
        "change-lifecycle",
        "change-policy-metadata",
        "change-validation",
        "change-verification",
        "change-scheduling",
        "change-audit",
        "change-search",
        "change-import-export",
        "change-reporting",
        "governance-hooks",
        "compliance-hooks",
        "security-hooks",
        "privacy-hooks",
      ],
      exclusions: [
        "ai-logic",
        "llm",
        "rag",
        "retrieval",
        "embedding",
        "vector-database",
        "remediation",
        "operational-change-application",
        "business-decisioning",
      ],
      generatedAt: nowIso(),
    };
  }
}

export {
  CHANGE_STATUSES,
  CHANGE_TYPES,
  CHANGE_PRIORITIES,
  CHANGE_RISK_LEVELS,
  ChangeRegistry,
  ChangeValidationService,
  ChangePolicyService,
};