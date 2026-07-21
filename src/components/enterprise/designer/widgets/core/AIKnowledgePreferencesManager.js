/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgePreferencesManager.js
 *
 * Centralized Enterprise manager for Knowledge Layer Preferences Metadata.
 * This component manages metadata only. It does not apply preferences,
 * mutate runtime configuration, call AI providers, perform retrieval,
 * or execute business logic.
 */

export class AIKnowledgePreferencesManager {
  constructor({
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null,
    governanceHooks = [],
    complianceHooks = [],
    securityHooks = [],
    privacyHooks = [],
    initialRegistry = []
  } = {}) {
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => `pref_${crypto.randomUUID?.() || Math.random().toString(36).slice(2)}`);

    this.governanceHooks = [...governanceHooks];
    this.complianceHooks = [...complianceHooks];
    this.securityHooks = [...securityHooks];
    this.privacyHooks = [...privacyHooks];

    this.registry = new Map();
    this.history = new Map();
    this.catalog = new Map();
    this.metrics = {
      registered: 0,
      updated: 0,
      removed: 0,
      queries: 0,
      validationFailures: 0,
      hookFailures: 0
    };

    this.lock = Promise.resolve();

    initialRegistry.forEach((entry) => {
      const normalized = this.#normalize(entry, "initial-load");
      this.registry.set(normalized.id, Object.freeze(normalized));
      this.#index(normalized);
      this.history.set(normalized.id, [this.#snapshot(normalized, "initial-load")]);
    });
  }

  async register(metadata, context = {}) {
    return this.#withLock(async () => {
      const normalized = this.#normalize(metadata, "register", context);

      if (this.registry.has(normalized.id)) {
        throw this.#error("PREFERENCE_ALREADY_EXISTS", `Preference metadata already exists: ${normalized.id}`);
      }

      await this.#runHooks("beforeRegister", normalized, context);
      this.#validate(normalized);

      this.registry.set(normalized.id, Object.freeze(normalized));
      this.#index(normalized);
      this.history.set(normalized.id, [this.#snapshot(normalized, "registered", context)]);
      this.metrics.registered += 1;

      await this.#emit("knowledge.preferences.registered", normalized, context);
      return normalized;
    });
  }

  async update(id, patch, context = {}) {
    return this.#withLock(async () => {
      const current = this.registry.get(id);
      if (!current) {
        throw this.#error("PREFERENCE_NOT_FOUND", `Preference metadata not found: ${id}`);
      }

      const next = this.#normalize({
        ...current,
        ...patch,
        id,
        revision: current.revision + 1,
        version: patch.version || current.version,
        updatedAt: this.#now()
      }, "update", context);

      await this.#runHooks("beforeUpdate", next, context);
      this.#validate(next);

      this.#deindex(current);
      this.registry.set(id, Object.freeze(next));
      this.#index(next);

      const timeline = this.history.get(id) || [];
      timeline.push(this.#snapshot(next, "updated", context));
      this.history.set(id, timeline);

      this.metrics.updated += 1;
      await this.#emit("knowledge.preferences.updated", next, context);

      return next;
    });
  }

  async remove(id, context = {}) {
    return this.#withLock(async () => {
      const current = this.registry.get(id);
      if (!current) {
        throw this.#error("PREFERENCE_NOT_FOUND", `Preference metadata not found: ${id}`);
      }

      await this.#runHooks("beforeRemove", current, context);

      this.registry.delete(id);
      this.#deindex(current);

      const timeline = this.history.get(id) || [];
      timeline.push(this.#snapshot(current, "removed", context));
      this.history.set(id, timeline);

      this.metrics.removed += 1;
      await this.#emit("knowledge.preferences.removed", current, context);

      return true;
    });
  }

  get(id) {
    return this.registry.get(id) || null;
  }

  list(filters = {}) {
    this.metrics.queries += 1;

    return [...this.registry.values()].filter((item) => this.#matches(item, filters));
  }

  search(term, filters = {}) {
    this.metrics.queries += 1;

    const needle = String(term || "").toLowerCase();

    return this.list(filters).filter((item) => {
      const haystack = [
        item.id,
        item.key,
        item.name,
        item.description,
        item.domain,
        item.category,
        item.type,
        item.scope,
        item.namespace,
        ...item.tags
      ].join(" ").toLowerCase();

      return haystack.includes(needle);
    });
  }

  query(predicate) {
    if (typeof predicate !== "function") {
      throw this.#error("INVALID_QUERY", "Query predicate must be a function");
    }

    this.metrics.queries += 1;
    return [...this.registry.values()].filter(predicate);
  }

  getHistory(id) {
    return [...(this.history.get(id) || [])];
  }

  getInventory() {
    return {
      total: this.registry.size,
      byDomain: this.#groupBy("domain"),
      byCategory: this.#groupBy("category"),
      byType: this.#groupBy("type"),
      byScope: this.#groupBy("scope"),
      byStatus: this.#groupBy("status"),
      byTenant: this.#groupBy("tenantId")
    };
  }

  getReports() {
    return {
      inventory: this.getInventory(),
      metrics: this.getMetrics(),
      generatedAt: this.#now()
    };
  }

  getMetrics() {
    return {
      ...this.metrics,
      registrySize: this.registry.size,
      historySize: [...this.history.values()].reduce((sum, items) => sum + items.length, 0)
    };
  }

  exportRegistry() {
    return JSON.stringify({
      exportedAt: this.#now(),
      kind: "AIKnowledgePreferencesMetadataRegistry",
      entries: [...this.registry.values()],
      history: Object.fromEntries(this.history),
      metrics: this.getMetrics()
    }, null, 2);
  }

  importRegistry(serialized, context = {}) {
    const payload = typeof serialized === "string" ? JSON.parse(serialized) : serialized;

    if (!payload || !Array.isArray(payload.entries)) {
      throw this.#error("INVALID_IMPORT_PAYLOAD", "Import payload must contain an entries array");
    }

    payload.entries.forEach((entry) => {
      const normalized = this.#normalize(entry, "import", context);
      this.#validate(normalized);
      this.registry.set(normalized.id, Object.freeze(normalized));
      this.#index(normalized);
      this.history.set(normalized.id, [
        ...(this.history.get(normalized.id) || []),
        this.#snapshot(normalized, "imported", context)
      ]);
    });

    return this.getInventory();
  }

  createSDK() {
    return Object.freeze({
      get: this.get.bind(this),
      list: this.list.bind(this),
      search: this.search.bind(this),
      query: this.query.bind(this),
      getHistory: this.getHistory.bind(this),
      getInventory: this.getInventory.bind(this),
      getReports: this.getReports.bind(this)
    });
  }

  #normalize(input, operation, context = {}) {
    const now = this.#now();

    return {
      id: input.id || this.idGenerator(),
      key: this.#required(input.key, "key"),
      name: input.name || input.key,
      description: input.description || "",
      domain: input.domain || "knowledge",
      category: input.category || "general",
      classification: input.classification || "internal",
      taxonomy: input.taxonomy || [],
      type: input.type || "metadata",
      scope: input.scope || "global",
      context: input.context || {},
      profile: input.profile || null,
      template: input.template || null,
      preset: input.preset || null,
      defaultValue: Object.prototype.hasOwnProperty.call(input, "defaultValue") ? input.defaultValue : null,
      parameters: input.parameters || {},
      variables: input.variables || {},
      properties: input.properties || {},
      sections: input.sections || [],
      groups: input.groups || [],
      namespace: input.namespace || "inteliora.knowledge.preferences",
      valueMetadata: input.valueMetadata || {},
      constraints: input.constraints || {},
      visibility: input.visibility || "private",
      overrides: input.overrides || [],
      inheritance: input.inheritance || null,
      layering: input.layering || [],
      environment: input.environment || "all",
      tenantId: input.tenantId || context.tenantId || "global",
      workspaceId: input.workspaceId || context.workspaceId || "global",
      userId: input.userId || null,
      role: input.role || null,
      persona: input.persona || null,
      version: input.version || "1.0.0",
      revision: Number.isInteger(input.revision) ? input.revision : 1,
      lifecycle: input.lifecycle || "active",
      status: input.status || "enabled",
      validation: input.validation || {},
      consistency: input.consistency || {},
      integrity: input.integrity || {},
      compatibility: input.compatibility || {},
      dependencies: input.dependencies || [],
      relationships: input.relationships || [],
      ownership: input.ownership || {},
      assignment: input.assignment || {},
      approval: input.approval || {},
      review: input.review || {},
      audit: input.audit || {},
      governance: input.governance || {},
      compliance: input.compliance || {},
      security: input.security || {},
      privacy: input.privacy || {},
      monitoring: input.monitoring || {},
      statistics: input.statistics || {},
      reports: input.reports || {},
      tags: Array.isArray(input.tags) ? input.tags : [],
      createdAt: input.createdAt || now,
      updatedAt: operation === "update" ? now : input.updatedAt || now,
      createdBy: input.createdBy || context.actor || "system",
      updatedBy: operation === "update" ? context.actor || "system" : input.updatedBy || context.actor || "system"
    };
  }

  #validate(metadata) {
    const errors = [];

    if (!metadata.id) errors.push("id is required");
    if (!metadata.key) errors.push("key is required");
    if (!metadata.namespace) errors.push("namespace is required");
    if (!metadata.version) errors.push("version is required");
    if (!Number.isInteger(metadata.revision) || metadata.revision < 1) errors.push("revision must be a positive integer");
    if (!["enabled", "disabled", "deprecated", "archived"].includes(metadata.status)) errors.push("invalid status");
    if (!["public", "internal", "confidential", "restricted"].includes(metadata.classification)) errors.push("invalid classification");

    if (errors.length > 0) {
      this.metrics.validationFailures += 1;
      throw this.#error("PREFERENCE_METADATA_VALIDATION_FAILED", errors.join("; "));
    }

    return true;
  }

  async #runHooks(stage, metadata, context) {
    const hooks = [
      ...this.governanceHooks,
      ...this.complianceHooks,
      ...this.securityHooks,
      ...this.privacyHooks
    ];

    for (const hook of hooks) {
      if (typeof hook?.[stage] === "function") {
        try {
          await hook[stage](metadata, context);
        } catch (error) {
          this.metrics.hookFailures += 1;
          throw this.#error("PREFERENCE_HOOK_FAILED", `${stage}: ${error.message}`);
        }
      }
    }
  }

  #matches(item, filters) {
    return Object.entries(filters).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(item[key]);
      return item[key] === value;
    });
  }

  #index(item) {
    this.#addToCatalog("domain", item.domain, item.id);
    this.#addToCatalog("category", item.category, item.id);
    this.#addToCatalog("type", item.type, item.id);
    this.#addToCatalog("scope", item.scope, item.id);
    this.#addToCatalog("namespace", item.namespace, item.id);
    this.#addToCatalog("tenantId", item.tenantId, item.id);
  }

  #deindex(item) {
    for (const [dimension, value] of [
      ["domain", item.domain],
      ["category", item.category],
      ["type", item.type],
      ["scope", item.scope],
      ["namespace", item.namespace],
      ["tenantId", item.tenantId]
    ]) {
      const key = `${dimension}:${value}`;
      const set = this.catalog.get(key);
      if (set) {
        set.delete(item.id);
        if (set.size === 0) this.catalog.delete(key);
      }
    }
  }

  #addToCatalog(dimension, value, id) {
    const key = `${dimension}:${value}`;
    if (!this.catalog.has(key)) this.catalog.set(key, new Set());
    this.catalog.get(key).add(id);
  }

  #groupBy(field) {
    return [...this.registry.values()].reduce((acc, item) => {
      const key = item[field] || "undefined";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  #snapshot(metadata, action, context = {}) {
    return Object.freeze({
      action,
      at: this.#now(),
      actor: context.actor || "system",
      tenantId: context.tenantId || metadata.tenantId,
      workspaceId: context.workspaceId || metadata.workspaceId,
      revision: metadata.revision,
      version: metadata.version,
      metadata
    });
  }

  async #emit(type, payload, context) {
    if (this.eventBus?.emit) {
      await this.eventBus.emit(type, { payload, context, at: this.#now() });
    }
  }

  async #withLock(operation) {
    const next = this.lock.then(operation, operation);
    this.lock = next.catch(() => undefined);
    return next;
  }

  #required(value, field) {
    if (value === undefined || value === null || value === "") {
      throw this.#error("MISSING_REQUIRED_FIELD", `${field} is required`);
    }
    return value;
  }

  #now() {
    return this.clock().toISOString();
  }

  #error(code, message) {
    const error = new Error(message);
    error.code = code;
    error.component = "AIKnowledgePreferencesManager";
    return error;
  }
}

export default AIKnowledgePreferencesManager;