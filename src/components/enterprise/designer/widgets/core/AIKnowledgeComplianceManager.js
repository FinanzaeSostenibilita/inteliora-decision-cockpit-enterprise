/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeComplianceManager.js
 *
 * Responsibility:
 * Centralized Compliance Manager for the Knowledge Layer.
 *
 * This manager does NOT perform AI inference, retrieval, embeddings, RAG,
 * provider execution, prompt handling, reasoning, or external AI calls.
 */

export default class AIKnowledgeComplianceManager {
  constructor({
    tenantId = "default",
    executionContext = {},
    decisionContext = {},
    logger = console,
    eventBus = null,
    clock = () => new Date(),
    initialState = null,
    config = {}
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });
    this.logger = logger;
    this.eventBus = eventBus;
    this.clock = clock;

    this.config = Object.freeze({
      strictValidation: true,
      allowOverwrite: false,
      auditEnabled: true,
      eventsEnabled: true,
      maxEventHistory: 10000,
      ...config
    });

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.domains = new Map();
    this.controls = new Map();
    this.obligations = new Map();
    this.requirements = new Map();
    this.evidenceMetadata = new Map();
    this.certificationMetadata = new Map();
    this.riskMappings = new Map();
    this.exceptions = new Map();
    this.waivers = new Map();

    this.auditLog = [];
    this.events = [];
    this.statistics = this.#createEmptyStatistics();

    this.version = 1;
    this.createdAt = this.#now();
    this.updatedAt = this.createdAt;

    if (initialState) {
      this.restore(initialState);
    }

    this.#emit("knowledge.compliance.manager.initialized", {
      tenantId: this.tenantId,
      version: this.version
    });
  }

  registerComplianceItem(item) {
    const normalized = this.#normalizeItem(item, "complianceItem");

    this.#assertUnique(this.registry, normalized.id, "Compliance item");

    this.registry.set(normalized.id, normalized);
    this.#touch();
    this.#increment("itemsRegistered");

    this.#audit("REGISTER_COMPLIANCE_ITEM", normalized.id, normalized);
    this.#emit("knowledge.compliance.item.registered", normalized);

    return normalized;
  }

  updateComplianceItem(id, patch = {}) {
    const current = this.#require(this.registry, id, "Compliance item");
    const updated = this.#normalizeItem(
      {
        ...current,
        ...patch,
        id,
        version: current.version + 1,
        updatedAt: this.#now()
      },
      "complianceItem"
    );

    this.registry.set(id, updated);
    this.#touch();
    this.#increment("itemsUpdated");

    this.#audit("UPDATE_COMPLIANCE_ITEM", id, { before: current, after: updated });
    this.#emit("knowledge.compliance.item.updated", updated);

    return updated;
  }

  removeComplianceItem(id, reason = "unspecified") {
    const current = this.#require(this.registry, id, "Compliance item");

    this.registry.delete(id);
    this.#touch();
    this.#increment("itemsRemoved");

    this.#audit("REMOVE_COMPLIANCE_ITEM", id, { item: current, reason });
    this.#emit("knowledge.compliance.item.removed", { id, reason });

    return current;
  }

  registerPolicy(policy) {
    return this.#registerEntity(this.policies, policy, "policy", "knowledge.compliance.policy.registered");
  }

  registerRule(rule) {
    return this.#registerEntity(this.rules, rule, "rule", "knowledge.compliance.rule.registered");
  }

  registerDomain(domain) {
    return this.#registerEntity(this.domains, domain, "domain", "knowledge.compliance.domain.registered");
  }

  registerControl(control) {
    return this.#registerEntity(this.controls, control, "control", "knowledge.compliance.control.registered");
  }

  registerObligation(obligation) {
    return this.#registerEntity(this.obligations, obligation, "obligation", "knowledge.compliance.obligation.registered");
  }

  registerRequirement(requirement) {
    return this.#registerEntity(this.requirements, requirement, "requirement", "knowledge.compliance.requirement.registered");
  }

  registerEvidenceMetadata(evidence) {
    return this.#registerEntity(this.evidenceMetadata, evidence, "evidenceMetadata", "knowledge.compliance.evidence.registered");
  }

  registerCertificationMetadata(certification) {
    return this.#registerEntity(this.certificationMetadata, certification, "certificationMetadata", "knowledge.compliance.certification.registered");
  }

  registerRiskMapping(mapping) {
    return this.#registerEntity(this.riskMappings, mapping, "riskMapping", "knowledge.compliance.riskMapping.registered");
  }

  registerException(exception) {
    return this.#registerEntity(this.exceptions, exception, "exception", "knowledge.compliance.exception.registered");
  }

  registerWaiver(waiver) {
    return this.#registerEntity(this.waivers, waiver, "waiver", "knowledge.compliance.waiver.registered");
  }

  validateComplianceItem(id) {
    const item = this.#require(this.registry, id, "Compliance item");

    const result = {
      id,
      valid: true,
      errors: [],
      warnings: [],
      checkedAt: this.#now(),
      tenantId: this.tenantId
    };

    if (!item.scope) result.errors.push("Missing compliance scope.");
    if (!item.domainId) result.errors.push("Missing compliance domain.");
    if (!item.policyIds.length) result.warnings.push("No policies linked.");
    if (!item.ruleIds.length) result.warnings.push("No rules linked.");
    if (!item.controlIds.length) result.warnings.push("No controls linked.");

    for (const domainId of [item.domainId].filter(Boolean)) {
      if (!this.domains.has(domainId)) result.errors.push(`Unknown domain: ${domainId}`);
    }

    this.#validateReferences(item.policyIds, this.policies, "policy", result);
    this.#validateReferences(item.ruleIds, this.rules, "rule", result);
    this.#validateReferences(item.controlIds, this.controls, "control", result);
    this.#validateReferences(item.requirementIds, this.requirements, "requirement", result);
    this.#validateReferences(item.obligationIds, this.obligations, "obligation", result);

    result.valid = result.errors.length === 0;

    this.#audit("VALIDATE_COMPLIANCE_ITEM", id, result);
    this.#emit("knowledge.compliance.item.validated", result);

    return result;
  }

  validateAll() {
    const results = [...this.registry.keys()].map((id) => this.validateComplianceItem(id));

    return {
      tenantId: this.tenantId,
      checkedAt: this.#now(),
      total: results.length,
      valid: results.filter((entry) => entry.valid).length,
      invalid: results.filter((entry) => !entry.valid).length,
      results
    };
  }

  search(criteria = {}) {
    const entries = [...this.registry.values()];

    return entries.filter((item) => {
      if (criteria.id && item.id !== criteria.id) return false;
      if (criteria.status && item.status !== criteria.status) return false;
      if (criteria.domainId && item.domainId !== criteria.domainId) return false;
      if (criteria.scope && item.scope !== criteria.scope) return false;
      if (criteria.riskLevel && item.riskLevel !== criteria.riskLevel) return false;
      if (criteria.tags?.length && !criteria.tags.every((tag) => item.tags.includes(tag))) return false;
      if (criteria.owner && item.owner !== criteria.owner) return false;
      return true;
    });
  }

  queryCompliance(query = {}) {
    return {
      tenantId: this.tenantId,
      queriedAt: this.#now(),
      criteria: query,
      results: this.search(query)
    };
  }

  getComplianceItem(id) {
    return this.#clone(this.#require(this.registry, id, "Compliance item"));
  }

  getPolicy(id) {
    return this.#clone(this.#require(this.policies, id, "Policy"));
  }

  getRule(id) {
    return this.#clone(this.#require(this.rules, id, "Rule"));
  }

  getStatistics() {
    return {
      ...this.statistics,
      tenantId: this.tenantId,
      registrySize: this.registry.size,
      policies: this.policies.size,
      rules: this.rules.size,
      domains: this.domains.size,
      controls: this.controls.size,
      obligations: this.obligations.size,
      requirements: this.requirements.size,
      evidenceMetadata: this.evidenceMetadata.size,
      certificationMetadata: this.certificationMetadata.size,
      riskMappings: this.riskMappings.size,
      exceptions: this.exceptions.size,
      waivers: this.waivers.size,
      version: this.version,
      updatedAt: this.updatedAt
    };
  }

  getAuditLog({ limit = 500 } = {}) {
    return this.auditLog.slice(-limit).map((entry) => this.#clone(entry));
  }

  getEvents({ limit = 500 } = {}) {
    return this.events.slice(-limit).map((entry) => this.#clone(entry));
  }

  snapshot() {
    return this.serialize();
  }

  restore(state) {
    if (!state || typeof state !== "object") {
      throw new Error("Invalid compliance state.");
    }

    this.tenantId = state.tenantId ?? this.tenantId;
    this.version = Number(state.version ?? 1);
    this.createdAt = state.createdAt ?? this.#now();
    this.updatedAt = this.#now();

    this.registry = this.#mapFromArray(state.registry);
    this.policies = this.#mapFromArray(state.policies);
    this.rules = this.#mapFromArray(state.rules);
    this.domains = this.#mapFromArray(state.domains);
    this.controls = this.#mapFromArray(state.controls);
    this.obligations = this.#mapFromArray(state.obligations);
    this.requirements = this.#mapFromArray(state.requirements);
    this.evidenceMetadata = this.#mapFromArray(state.evidenceMetadata);
    this.certificationMetadata = this.#mapFromArray(state.certificationMetadata);
    this.riskMappings = this.#mapFromArray(state.riskMappings);
    this.exceptions = this.#mapFromArray(state.exceptions);
    this.waivers = this.#mapFromArray(state.waivers);

    this.auditLog = Array.isArray(state.auditLog) ? state.auditLog : [];
    this.events = Array.isArray(state.events) ? state.events : [];
    this.statistics = {
      ...this.#createEmptyStatistics(),
      ...(state.statistics || {})
    };

    this.#audit("RESTORE_COMPLIANCE_STATE", "system", { version: this.version });
    this.#emit("knowledge.compliance.state.restored", { version: this.version });

    return this;
  }

  serialize() {
    return {
      tenantId: this.tenantId,
      version: this.version,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      registry: [...this.registry.values()],
      policies: [...this.policies.values()],
      rules: [...this.rules.values()],
      domains: [...this.domains.values()],
      controls: [...this.controls.values()],
      obligations: [...this.obligations.values()],
      requirements: [...this.requirements.values()],
      evidenceMetadata: [...this.evidenceMetadata.values()],
      certificationMetadata: [...this.certificationMetadata.values()],
      riskMappings: [...this.riskMappings.values()],
      exceptions: [...this.exceptions.values()],
      waivers: [...this.waivers.values()],
      statistics: this.getStatistics(),
      auditLog: this.getAuditLog({ limit: this.config.maxEventHistory }),
      events: this.getEvents({ limit: this.config.maxEventHistory })
    };
  }

  export() {
    return JSON.stringify(this.serialize(), null, 2);
  }

  import(payload) {
    const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
    return this.restore(parsed);
  }

  clear(reason = "manual-clear") {
    const previous = this.snapshot();

    this.registry.clear();
    this.policies.clear();
    this.rules.clear();
    this.domains.clear();
    this.controls.clear();
    this.obligations.clear();
    this.requirements.clear();
    this.evidenceMetadata.clear();
    this.certificationMetadata.clear();
    this.riskMappings.clear();
    this.exceptions.clear();
    this.waivers.clear();

    this.#touch();
    this.#audit("CLEAR_COMPLIANCE_STATE", "system", { reason, previousVersion: previous.version });
    this.#emit("knowledge.compliance.state.cleared", { reason });

    return previous;
  }

  createSDK() {
    return Object.freeze({
      registerComplianceItem: this.registerComplianceItem.bind(this),
      updateComplianceItem: this.updateComplianceItem.bind(this),
      removeComplianceItem: this.removeComplianceItem.bind(this),
      validateComplianceItem: this.validateComplianceItem.bind(this),
      validateAll: this.validateAll.bind(this),
      search: this.search.bind(this),
      queryCompliance: this.queryCompliance.bind(this),
      snapshot: this.snapshot.bind(this),
      restore: this.restore.bind(this),
      serialize: this.serialize.bind(this),
      export: this.export.bind(this),
      import: this.import.bind(this),
      getStatistics: this.getStatistics.bind(this),
      getAuditLog: this.getAuditLog.bind(this),
      getEvents: this.getEvents.bind(this)
    });
  }

  #registerEntity(store, entity, type, eventName) {
    const normalized = this.#normalizeEntity(entity, type);
    this.#assertUnique(store, normalized.id, type);

    store.set(normalized.id, normalized);
    this.#touch();
    this.#increment(`${type}sRegistered`);

    this.#audit(`REGISTER_${type.toUpperCase()}`, normalized.id, normalized);
    this.#emit(eventName, normalized);

    return normalized;
  }

  #normalizeItem(item, type) {
    const normalized = this.#normalizeEntity(item, type);

    return Object.freeze({
      ...normalized,
      domainId: item.domainId ?? null,
      scope: item.scope ?? null,
      status: item.status ?? "active",
      owner: item.owner ?? null,
      riskLevel: item.riskLevel ?? "unclassified",
      policyIds: this.#array(item.policyIds),
      ruleIds: this.#array(item.ruleIds),
      controlIds: this.#array(item.controlIds),
      obligationIds: this.#array(item.obligationIds),
      requirementIds: this.#array(item.requirementIds),
      evidenceIds: this.#array(item.evidenceIds),
      certificationIds: this.#array(item.certificationIds),
      exceptionIds: this.#array(item.exceptionIds),
      waiverIds: this.#array(item.waiverIds),
      monitoring: Object.freeze({ ...(item.monitoring || {}) }),
      governanceHooks: Object.freeze({ ...(item.governanceHooks || {}) }),
      auditHooks: Object.freeze({ ...(item.auditHooks || {}) })
    });
  }

  #normalizeEntity(entity, type) {
    if (!entity || typeof entity !== "object") {
      throw new Error(`Invalid ${type}.`);
    }

    if (!entity.id || typeof entity.id !== "string") {
      throw new Error(`${type} requires a string id.`);
    }

    const now = this.#now();

    return Object.freeze({
      id: entity.id,
      type,
      name: entity.name ?? entity.id,
      description: entity.description ?? "",
      metadata: Object.freeze({ ...(entity.metadata || {}) }),
      tags: Object.freeze(this.#array(entity.tags)),
      version: Number(entity.version ?? 1),
      tenantId: entity.tenantId ?? this.tenantId,
      createdAt: entity.createdAt ?? now,
      updatedAt: entity.updatedAt ?? now
    });
  }

  #validateReferences(ids, store, label, result) {
    for (const id of ids) {
      if (!store.has(id)) {
        result.errors.push(`Unknown ${label}: ${id}`);
      }
    }
  }

  #assertUnique(store, id, label) {
    if (store.has(id) && !this.config.allowOverwrite) {
      throw new Error(`${label} already exists: ${id}`);
    }
  }

  #require(store, id, label) {
    if (!store.has(id)) {
      throw new Error(`${label} not found: ${id}`);
    }

    return store.get(id);
  }

  #touch() {
    this.version += 1;
    this.updatedAt = this.#now();
  }

  #audit(action, targetId, payload = {}) {
    if (!this.config.auditEnabled) return;

    const entry = Object.freeze({
      action,
      targetId,
      payload: this.#clone(payload),
      tenantId: this.tenantId,
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      timestamp: this.#now(),
      version: this.version
    });

    this.auditLog.push(entry);
    this.#trim(this.auditLog);
  }

  #emit(type, payload = {}) {
    if (!this.config.eventsEnabled) return;

    const event = Object.freeze({
      type,
      payload: this.#clone(payload),
      tenantId: this.tenantId,
      timestamp: this.#now(),
      version: this.version
    });

    this.events.push(event);
    this.#trim(this.events);

    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(type, event);
    }
  }

  #increment(key) {
    this.statistics[key] = (this.statistics[key] || 0) + 1;
  }

  #createEmptyStatistics() {
    return {
      itemsRegistered: 0,
      itemsUpdated: 0,
      itemsRemoved: 0
    };
  }

  #mapFromArray(value) {
    const map = new Map();

    for (const entry of Array.isArray(value) ? value : []) {
      if (entry?.id) {
        map.set(entry.id, Object.freeze({ ...entry }));
      }
    }

    return map;
  }

  #array(value) {
    return Array.isArray(value) ? [...new Set(value.filter(Boolean))] : [];
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #trim(list) {
    if (list.length > this.config.maxEventHistory) {
      list.splice(0, list.length - this.config.maxEventHistory);
    }
  }

  #now() {
    return this.clock().toISOString();
  }
}