/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeConfigurationManager.js
 *
 * Centralized enterprise registry for Knowledge Layer configuration metadata.
 * This manager does not apply, mutate, deploy, distribute, or activate runtime configuration.
 */

class AIKnowledgeConfigurationManager {
  constructor(dependencies = {}) {
    this.eventBus = dependencies.eventBus || null;
    this.auditManager = dependencies.auditManager || null;
    this.governanceManager = dependencies.governanceManager || null;
    this.complianceManager = dependencies.complianceManager || null;
    this.securityManager = dependencies.securityManager || null;
    this.privacyManager = dependencies.privacyManager || null;
    this.logger = dependencies.logger || console;

    this.registry = new Map();
    this.history = new Map();
    this.indexes = this.#createIndexes();
    this.metrics = this.#createMetrics();
    this.lock = false;
  }

  registerConfiguration(metadata, context = {}) {
    this.#assertWritable();
    const normalized = this.#normalizeConfiguration(metadata, context);
    this.#validateConfiguration(normalized);

    if (this.registry.has(normalized.id)) {
      throw new Error(`Configuration metadata already registered: ${normalized.id}`);
    }

    this.registry.set(normalized.id, normalized);
    this.history.set(normalized.id, [this.#snapshot(normalized, "REGISTERED", context)]);
    this.#index(normalized);
    this.#recordMetric("registered");
    this.#emit("configuration.registered", normalized, context);
    this.#audit("REGISTER_CONFIGURATION_METADATA", normalized, context);

    return this.#clone(normalized);
  }

  updateConfigurationMetadata(id, patch, context = {}) {
    this.#assertWritable();
    const current = this.#getRequired(id);

    const updated = {
      ...current,
      ...patch,
      id: current.id,
      revision: current.revision + 1,
      updatedAt: this.#now(),
      updatedBy: context.actor || "system"
    };

    this.#validateConfiguration(updated);
    this.#deindex(current);
    this.registry.set(id, updated);
    this.#index(updated);

    this.history.get(id).push(this.#snapshot(updated, "UPDATED", context));
    this.#recordMetric("updated");
    this.#emit("configuration.updated", updated, context);
    this.#audit("UPDATE_CONFIGURATION_METADATA", updated, context);

    return this.#clone(updated);
  }

  registerProfile(configurationId, profileMetadata, context = {}) {
    const configuration = this.#getRequired(configurationId);
    const profiles = { ...configuration.profiles };

    const profile = this.#normalizeProfile(profileMetadata, context);
    profiles[profile.name] = profile;

    return this.updateConfigurationMetadata(configurationId, { profiles }, context);
  }

  registerOverride(configurationId, overrideMetadata, context = {}) {
    const configuration = this.#getRequired(configurationId);
    const overrides = [...configuration.overrides, this.#normalizeOverride(overrideMetadata, context)];

    return this.updateConfigurationMetadata(configurationId, { overrides }, context);
  }

  registerInheritance(configurationId, inheritanceMetadata, context = {}) {
    const configuration = this.#getRequired(configurationId);
    const inheritance = [...configuration.inheritance, this.#normalizeInheritance(inheritanceMetadata, context)];

    return this.updateConfigurationMetadata(configurationId, { inheritance }, context);
  }

  validateConfigurationMetadata(id, context = {}) {
    const configuration = this.#getRequired(id);
    const validation = this.#buildValidationResult(configuration);

    this.#emit("configuration.validated", { id, validation }, context);
    this.#audit("VALIDATE_CONFIGURATION_METADATA", { id, validation }, context);

    return validation;
  }

  approveConfigurationMetadata(id, approval = {}, context = {}) {
    const configuration = this.#getRequired(id);

    const approvals = [
      ...configuration.approvals,
      {
        id: this.#createId("approval"),
        status: approval.status || "APPROVED",
        approver: approval.approver || context.actor || "system",
        reason: approval.reason || null,
        approvedAt: this.#now()
      }
    ];

    return this.updateConfigurationMetadata(id, {
      approvals,
      lifecycleStatus: "APPROVED"
    }, context);
  }

  reviewConfigurationMetadata(id, review = {}, context = {}) {
    const configuration = this.#getRequired(id);

    const reviews = [
      ...configuration.reviews,
      {
        id: this.#createId("review"),
        reviewer: review.reviewer || context.actor || "system",
        outcome: review.outcome || "REVIEWED",
        notes: review.notes || null,
        reviewedAt: this.#now()
      }
    ];

    return this.updateConfigurationMetadata(id, { reviews }, context);
  }

  getConfigurationMetadata(id) {
    return this.#clone(this.#getRequired(id));
  }

  listConfigurationMetadata(filter = {}) {
    return [...this.registry.values()]
      .filter(item => this.#matchesFilter(item, filter))
      .map(item => this.#clone(item));
  }

  searchConfigurations(query = {}) {
    const text = String(query.text || "").toLowerCase();

    return this.listConfigurationMetadata(query.filter || {}).filter(item => {
      if (!text) return true;

      return [
        item.id,
        item.name,
        item.domain,
        item.category,
        item.type,
        item.scope,
        item.namespace,
        ...item.tags
      ].some(value => String(value || "").toLowerCase().includes(text));
    });
  }

  getConfigurationHistory(id) {
    this.#getRequired(id);
    return this.#clone(this.history.get(id));
  }

  getConfigurationInventory() {
    return {
      total: this.registry.size,
      byDomain: this.#countIndex(this.indexes.byDomain),
      byCategory: this.#countIndex(this.indexes.byCategory),
      byType: this.#countIndex(this.indexes.byType),
      byStatus: this.#countIndex(this.indexes.byStatus),
      byTenant: this.#countIndex(this.indexes.byTenant),
      generatedAt: this.#now()
    };
  }

  getConfigurationMetrics() {
    return this.#clone(this.metrics);
  }

  generateConfigurationReport(filter = {}) {
    const items = this.listConfigurationMetadata(filter);

    return {
      reportType: "KNOWLEDGE_CONFIGURATION_METADATA_REPORT",
      generatedAt: this.#now(),
      totalConfigurations: items.length,
      configurations: items.map(item => ({
        id: item.id,
        name: item.name,
        version: item.version,
        revision: item.revision,
        domain: item.domain,
        category: item.category,
        type: item.type,
        scope: item.scope,
        lifecycleStatus: item.lifecycleStatus,
        complianceStatus: item.compliance.status,
        governanceStatus: item.governance.status,
        securityClassification: item.security.classification,
        privacyClassification: item.privacy.classification
      }))
    };
  }

  exportSerializableState() {
    return {
      registry: [...this.registry.values()].map(item => this.#clone(item)),
      history: [...this.history.entries()].map(([id, entries]) => [id, this.#clone(entries)]),
      metrics: this.#clone(this.metrics),
      exportedAt: this.#now()
    };
  }

  importSerializableState(state, context = {}) {
    this.#assertWritable();

    if (!state || !Array.isArray(state.registry)) {
      throw new Error("Invalid configuration metadata state.");
    }

    this.registry.clear();
    this.history.clear();
    this.indexes = this.#createIndexes();

    for (const item of state.registry) {
      this.#validateConfiguration(item);
      this.registry.set(item.id, this.#clone(item));
      this.history.set(item.id, []);
      this.#index(item);
    }

    if (Array.isArray(state.history)) {
      for (const [id, entries] of state.history) {
        if (this.registry.has(id)) {
          this.history.set(id, this.#clone(entries));
        }
      }
    }

    this.metrics = state.metrics || this.#createMetrics();
    this.#emit("configuration.state.imported", { total: this.registry.size }, context);
    this.#audit("IMPORT_CONFIGURATION_METADATA_STATE", { total: this.registry.size }, context);

    return this.getConfigurationInventory();
  }

  #normalizeConfiguration(metadata, context) {
    const now = this.#now();

    return {
      id: metadata.id || this.#createId("cfg"),
      name: metadata.name,
      description: metadata.description || null,

      domain: metadata.domain || "knowledge",
      category: metadata.category || "general",
      classification: metadata.classification || "INTERNAL",
      taxonomy: metadata.taxonomy || [],
      type: metadata.type || "METADATA",
      scope: metadata.scope || "KNOWLEDGE_LAYER",
      context: metadata.context || {},

      namespace: metadata.namespace || "inteliora.ai.knowledge.configuration",
      key: metadata.key || metadata.name,
      valueMetadata: metadata.valueMetadata || {},

      profiles: metadata.profiles || {},
      templates: metadata.templates || {},
      presets: metadata.presets || {},
      parameters: metadata.parameters || {},
      variables: metadata.variables || {},
      properties: metadata.properties || {},
      sections: metadata.sections || {},
      groups: metadata.groups || {},

      overrides: metadata.overrides || [],
      inheritance: metadata.inheritance || [],
      layering: metadata.layering || [],

      environment: metadata.environment || "agnostic",
      tenant: metadata.tenant || context.tenant || "global",
      workspace: metadata.workspace || context.workspace || "default",

      version: metadata.version || "1.0.0",
      revision: Number.isInteger(metadata.revision) ? metadata.revision : 1,
      lifecycleStatus: metadata.lifecycleStatus || "DRAFT",
      status: metadata.status || "ACTIVE",

      validation: metadata.validation || { status: "NOT_VALIDATED", rules: [] },
      consistency: metadata.consistency || { status: "UNKNOWN" },
      integrity: metadata.integrity || { status: "UNKNOWN" },
      compatibility: metadata.compatibility || { status: "UNKNOWN" },
      dependencies: metadata.dependencies || [],
      relationships: metadata.relationships || [],

      owner: metadata.owner || context.actor || "system",
      assignments: metadata.assignments || [],
      approvals: metadata.approvals || [],
      reviews: metadata.reviews || [],

      governance: metadata.governance || { status: "GOVERNANCE_READY", hooks: [] },
      compliance: metadata.compliance || { status: "COMPLIANCE_READY", frameworks: [] },
      security: metadata.security || { classification: "INTERNAL", controls: [] },
      privacy: metadata.privacy || { classification: "NON_PERSONAL", controls: [] },
      monitoring: metadata.monitoring || { enabled: true, metrics: [] },

      tags: metadata.tags || [],
      createdAt: metadata.createdAt || now,
      updatedAt: metadata.updatedAt || now,
      createdBy: metadata.createdBy || context.actor || "system",
      updatedBy: metadata.updatedBy || context.actor || "system"
    };
  }

  #normalizeProfile(profile, context) {
    return {
      id: profile.id || this.#createId("profile"),
      name: profile.name,
      description: profile.description || null,
      scope: profile.scope || "CONFIGURATION_PROFILE",
      tenant: profile.tenant || context.tenant || "global",
      metadata: profile.metadata || {},
      createdAt: profile.createdAt || this.#now(),
      createdBy: profile.createdBy || context.actor || "system"
    };
  }

  #normalizeOverride(override, context) {
    return {
      id: override.id || this.#createId("override"),
      name: override.name,
      source: override.source,
      target: override.target,
      precedence: override.precedence || 0,
      scope: override.scope || "CONFIGURATION_OVERRIDE",
      metadata: override.metadata || {},
      createdAt: override.createdAt || this.#now(),
      createdBy: override.createdBy || context.actor || "system"
    };
  }

  #normalizeInheritance(inheritance, context) {
    return {
      id: inheritance.id || this.#createId("inheritance"),
      parentConfigurationId: inheritance.parentConfigurationId,
      childConfigurationId: inheritance.childConfigurationId,
      strategy: inheritance.strategy || "MERGE_METADATA",
      metadata: inheritance.metadata || {},
      createdAt: inheritance.createdAt || this.#now(),
      createdBy: inheritance.createdBy || context.actor || "system"
    };
  }

  #validateConfiguration(configuration) {
    const required = ["id", "name", "domain", "category", "type", "scope", "namespace", "key", "version"];

    for (const field of required) {
      if (!configuration[field]) {
        throw new Error(`Missing required configuration metadata field: ${field}`);
      }
    }

    if (!Number.isInteger(configuration.revision) || configuration.revision < 1) {
      throw new Error("Configuration metadata revision must be a positive integer.");
    }

    if (!Array.isArray(configuration.dependencies)) {
      throw new Error("Configuration metadata dependencies must be an array.");
    }

    if (!Array.isArray(configuration.relationships)) {
      throw new Error("Configuration metadata relationships must be an array.");
    }

    return true;
  }

  #buildValidationResult(configuration) {
    const issues = [];

    if (!configuration.owner) issues.push("Missing configuration owner.");
    if (!configuration.security?.classification) issues.push("Missing security classification.");
    if (!configuration.privacy?.classification) issues.push("Missing privacy classification.");
    if (!configuration.governance?.status) issues.push("Missing governance status.");
    if (!configuration.compliance?.status) issues.push("Missing compliance status.");

    return {
      id: configuration.id,
      status: issues.length === 0 ? "VALID" : "INVALID",
      issues,
      checkedAt: this.#now()
    };
  }

  #matchesFilter(item, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(item[key]);
      return item[key] === value;
    });
  }

  #getRequired(id) {
    const configuration = this.registry.get(id);
    if (!configuration) {
      throw new Error(`Configuration metadata not found: ${id}`);
    }
    return configuration;
  }

  #createIndexes() {
    return {
      byDomain: new Map(),
      byCategory: new Map(),
      byType: new Map(),
      byStatus: new Map(),
      byTenant: new Map()
    };
  }

  #index(item) {
    this.#addToIndex(this.indexes.byDomain, item.domain, item.id);
    this.#addToIndex(this.indexes.byCategory, item.category, item.id);
    this.#addToIndex(this.indexes.byType, item.type, item.id);
    this.#addToIndex(this.indexes.byStatus, item.status, item.id);
    this.#addToIndex(this.indexes.byTenant, item.tenant, item.id);
  }

  #deindex(item) {
    this.#removeFromIndex(this.indexes.byDomain, item.domain, item.id);
    this.#removeFromIndex(this.indexes.byCategory, item.category, item.id);
    this.#removeFromIndex(this.indexes.byType, item.type, item.id);
    this.#removeFromIndex(this.indexes.byStatus, item.status, item.id);
    this.#removeFromIndex(this.indexes.byTenant, item.tenant, item.id);
  }

  #addToIndex(index, key, id) {
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(id);
  }

  #removeFromIndex(index, key, id) {
    if (!index.has(key)) return;
    index.get(key).delete(id);
    if (index.get(key).size === 0) index.delete(key);
  }

  #countIndex(index) {
    return Object.fromEntries([...index.entries()].map(([key, set]) => [key, set.size]));
  }

  #snapshot(payload, action, context) {
    return {
      action,
      revision: payload.revision,
      timestamp: this.#now(),
      actor: context.actor || "system",
      tenant: context.tenant || payload.tenant || "global",
      payload: this.#clone(payload)
    };
  }

  #createMetrics() {
    return {
      registered: 0,
      updated: 0,
      validationRuns: 0,
      lastUpdatedAt: null
    };
  }

  #recordMetric(metric) {
    if (!Object.prototype.hasOwnProperty.call(this.metrics, metric)) {
      this.metrics[metric] = 0;
    }
    this.metrics[metric] += 1;
    this.metrics.lastUpdatedAt = this.#now();
  }

  #audit(action, payload, context) {
    const event = {
      action,
      payload: this.#clone(payload),
      context: this.#clone(context),
      timestamp: this.#now()
    };

    if (this.auditManager?.record) {
      this.auditManager.record(event);
    }
  }

  #emit(type, payload, context) {
    const event = {
      type,
      payload: this.#clone(payload),
      context: this.#clone(context),
      timestamp: this.#now()
    };

    if (this.eventBus?.emit) {
      this.eventBus.emit(type, event);
    }
  }

  #assertWritable() {
    if (this.lock) {
      throw new Error("Configuration metadata registry is locked.");
    }
  }

  #createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return new Date().toISOString();
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

module.exports = AIKnowledgeConfigurationManager;