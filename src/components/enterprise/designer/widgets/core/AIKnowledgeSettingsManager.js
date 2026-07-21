/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeSettingsManager
 *
 * Centralized Enterprise registry for Knowledge Layer Settings Metadata.
 * This manager handles settings metadata only.
 * It does not apply runtime settings, mutate operational configuration,
 * deploy settings, execute AI logic, perform retrieval, or call providers.
 */

export class AIKnowledgeSettingsManager {
  constructor({
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null,
    governanceHooks = [],
    complianceHooks = [],
    securityHooks = [],
    privacyHooks = []
  } = {}) {
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => `ksm_${Date.now()}_${Math.random().toString(36).slice(2)}`);

    this.registry = new Map();
    this.indexes = this.#createIndexes();

    this.governanceHooks = [...governanceHooks];
    this.complianceHooks = [...complianceHooks];
    this.securityHooks = [...securityHooks];
    this.privacyHooks = [...privacyHooks];

    this.metrics = {
      registered: 0,
      updated: 0,
      removed: 0,
      queried: 0,
      validationFailures: 0,
      consistencyFailures: 0,
      integrityFailures: 0,
      hookFailures: 0,
      lastMutationAt: null,
      lastQueryAt: null
    };

    this.lock = Promise.resolve();
  }

  async registerSettingsMetadata(metadata, context = {}) {
    return this.#withLock(async () => {
      const normalized = this.#normalizeMetadata(metadata, context, false);
      await this.#runHooks("beforeRegister", normalized, context);

      this.#validateMetadata(normalized);
      this.#assertNotExisting(normalized.key);

      this.registry.set(normalized.key, normalized);
      this.#index(normalized);

      this.metrics.registered += 1;
      this.metrics.lastMutationAt = this.#now();

      await this.#emit("knowledge.settings.metadata.registered", normalized, context);
      await this.#runHooks("afterRegister", normalized, context);

      return this.#clone(normalized);
    });
  }

  async updateSettingsMetadata(key, patch, context = {}) {
    return this.#withLock(async () => {
      const current = this.registry.get(key);
      if (!current) {
        throw this.#error("SETTINGS_METADATA_NOT_FOUND", `Settings metadata not found: ${key}`);
      }

      const next = this.#normalizeMetadata(
        {
          ...current,
          ...patch,
          key,
          revision: current.revision + 1,
          history: [
            ...current.history,
            {
              revision: current.revision,
              changedAt: this.#now(),
              changedBy: context.actor || "system",
              snapshot: this.#clone(current)
            }
          ]
        },
        context,
        true
      );

      await this.#runHooks("beforeUpdate", next, context);

      this.#validateMetadata(next);
      this.#deindex(current);
      this.registry.set(key, next);
      this.#index(next);

      this.metrics.updated += 1;
      this.metrics.lastMutationAt = this.#now();

      await this.#emit("knowledge.settings.metadata.updated", next, context);
      await this.#runHooks("afterUpdate", next, context);

      return this.#clone(next);
    });
  }

  async removeSettingsMetadata(key, context = {}) {
    return this.#withLock(async () => {
      const current = this.registry.get(key);
      if (!current) {
        throw this.#error("SETTINGS_METADATA_NOT_FOUND", `Settings metadata not found: ${key}`);
      }

      await this.#runHooks("beforeRemove", current, context);

      this.registry.delete(key);
      this.#deindex(current);

      this.metrics.removed += 1;
      this.metrics.lastMutationAt = this.#now();

      await this.#emit("knowledge.settings.metadata.removed", current, context);
      await this.#runHooks("afterRemove", current, context);

      return this.#clone(current);
    });
  }

  getSettingsMetadata(key) {
    const value = this.registry.get(key);
    return value ? this.#clone(value) : null;
  }

  hasSettingsMetadata(key) {
    return this.registry.has(key);
  }

  querySettingsMetadata(query = {}) {
    this.metrics.queried += 1;
    this.metrics.lastQueryAt = this.#now();

    const results = [...this.registry.values()].filter((item) => {
      return this.#matches(item, query);
    });

    return results
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((item) => this.#clone(item));
  }

  searchSettingsMetadata(text, options = {}) {
    const needle = String(text || "").trim().toLowerCase();

    if (!needle) {
      return this.querySettingsMetadata(options);
    }

    return this.querySettingsMetadata(options).filter((item) => {
      return [
        item.key,
        item.name,
        item.description,
        item.domain,
        item.category,
        item.type,
        item.namespace,
        ...item.tags
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }

  getCatalog() {
    return this.querySettingsMetadata().map((item) => ({
      key: item.key,
      name: item.name,
      domain: item.domain,
      category: item.category,
      type: item.type,
      scope: item.scope,
      status: item.status,
      version: item.version,
      revision: item.revision,
      visibility: item.visibility,
      tenant: item.tenant,
      workspace: item.workspace,
      environment: item.environment
    }));
  }

  getInventory() {
    return {
      total: this.registry.size,
      byDomain: this.#countBy("domain"),
      byCategory: this.#countBy("category"),
      byType: this.#countBy("type"),
      byScope: this.#countBy("scope"),
      byStatus: this.#countBy("status"),
      byEnvironment: this.#countBy("environment"),
      byTenant: this.#countBy("tenant"),
      byWorkspace: this.#countBy("workspace")
    };
  }

  getStatistics() {
    return {
      ...this.metrics,
      inventory: this.getInventory()
    };
  }

  getReport() {
    return {
      generatedAt: this.#now(),
      manager: "AIKnowledgeSettingsManager",
      responsibility: "Knowledge Layer Settings Metadata Registry",
      registrySize: this.registry.size,
      inventory: this.getInventory(),
      metrics: { ...this.metrics },
      integrity: this.validateIntegrity(),
      consistency: this.validateConsistency()
    };
  }

  validateIntegrity() {
    const errors = [];

    for (const item of this.registry.values()) {
      try {
        this.#validateMetadata(item);
      } catch (error) {
        errors.push({
          key: item.key,
          code: error.code || "VALIDATION_ERROR",
          message: error.message
        });
      }
    }

    if (errors.length > 0) {
      this.metrics.integrityFailures += errors.length;
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  validateConsistency() {
    const errors = [];

    for (const item of this.registry.values()) {
      for (const dependency of item.dependencies) {
        if (!this.registry.has(dependency)) {
          errors.push({
            key: item.key,
            code: "MISSING_DEPENDENCY",
            message: `Missing dependency metadata: ${dependency}`
          });
        }
      }

      for (const related of item.relationships) {
        if (related.key && !this.registry.has(related.key)) {
          errors.push({
            key: item.key,
            code: "MISSING_RELATIONSHIP_TARGET",
            message: `Missing relationship target metadata: ${related.key}`
          });
        }
      }
    }

    if (errors.length > 0) {
      this.metrics.consistencyFailures += errors.length;
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  serialize() {
    return JSON.stringify({
      exportedAt: this.#now(),
      manager: "AIKnowledgeSettingsManager",
      version: "1.0.0",
      metadata: [...this.registry.values()]
    });
  }

  async import(serialized, context = {}) {
    const payload = typeof serialized === "string" ? JSON.parse(serialized) : serialized;

    if (!payload || !Array.isArray(payload.metadata)) {
      throw this.#error("INVALID_SETTINGS_METADATA_IMPORT", "Invalid settings metadata import payload.");
    }

    const imported = [];

    for (const item of payload.metadata) {
      if (this.registry.has(item.key)) {
        imported.push(await this.updateSettingsMetadata(item.key, item, context));
      } else {
        imported.push(await this.registerSettingsMetadata(item, context));
      }
    }

    return imported;
  }

  createSDK() {
    return Object.freeze({
      get: (key) => this.getSettingsMetadata(key),
      has: (key) => this.hasSettingsMetadata(key),
      query: (query) => this.querySettingsMetadata(query),
      search: (text, options) => this.searchSettingsMetadata(text, options),
      catalog: () => this.getCatalog(),
      inventory: () => this.getInventory(),
      statistics: () => this.getStatistics(),
      report: () => this.getReport()
    });
  }

  #normalizeMetadata(input, context, preserveCreatedAt) {
    if (!input || typeof input !== "object") {
      throw this.#error("INVALID_SETTINGS_METADATA", "Settings metadata must be an object.");
    }

    const now = this.#now();

    return {
      id: input.id || this.idGenerator(),
      key: this.#requiredString(input.key, "key"),
      name: input.name || input.key,
      description: input.description || "",
      domain: input.domain || "knowledge",
      category: input.category || "general",
      classification: input.classification || "internal",
      taxonomy: input.taxonomy || [],
      type: input.type || "metadata",
      scope: input.scope || "knowledge-layer",
      context: input.context || {},
      profile: input.profile || null,
      template: input.template || null,
      preset: input.preset || null,
      default: input.default ?? null,
      parameters: input.parameters || {},
      variables: input.variables || {},
      properties: input.properties || {},
      sections: input.sections || [],
      groups: input.groups || [],
      namespace: input.namespace || "inteliora.knowledge.settings",
      valueMetadata: input.valueMetadata || {},
      constraints: input.constraints || {},
      visibility: input.visibility || "internal",
      overrides: input.overrides || [],
      inheritance: input.inheritance || {},
      layering: input.layering || {},
      environment: input.environment || "all",
      tenant: input.tenant || "global",
      workspace: input.workspace || "global",
      version: input.version || "1.0.0",
      revision: Number.isInteger(input.revision) ? input.revision : 1,
      lifecycle: input.lifecycle || "active",
      status: input.status || "registered",
      validation: input.validation || {},
      consistency: input.consistency || {},
      integrity: input.integrity || {},
      compatibility: input.compatibility || {},
      dependencies: Array.isArray(input.dependencies) ? input.dependencies : [],
      relationships: Array.isArray(input.relationships) ? input.relationships : [],
      ownership: input.ownership || {},
      assignment: input.assignment || {},
      approval: input.approval || {},
      review: input.review || {},
      audit: {
        createdAt: preserveCreatedAt ? input.audit?.createdAt || now : now,
        createdBy: preserveCreatedAt ? input.audit?.createdBy || context.actor || "system" : context.actor || "system",
        updatedAt: now,
        updatedBy: context.actor || "system",
        source: context.source || input.audit?.source || "AIKnowledgeSettingsManager"
      },
      governance: input.governance || {},
      compliance: input.compliance || {},
      security: input.security || {},
      privacy: input.privacy || {},
      monitoring: input.monitoring || {},
      metrics: input.metrics || {},
      tags: Array.isArray(input.tags) ? input.tags : [],
      history: Array.isArray(input.history) ? input.history : []
    };
  }

  #validateMetadata(item) {
    const required = ["id", "key", "name", "domain", "category", "type", "scope", "namespace", "version", "status"];

    for (const field of required) {
      if (!item[field] || typeof item[field] !== "string") {
        this.metrics.validationFailures += 1;
        throw this.#error("INVALID_SETTINGS_METADATA_FIELD", `Invalid settings metadata field: ${field}`);
      }
    }

    if (!/^[a-zA-Z0-9._:-]+$/.test(item.key)) {
      this.metrics.validationFailures += 1;
      throw this.#error("INVALID_SETTINGS_KEY", `Invalid settings key: ${item.key}`);
    }

    if (!Number.isInteger(item.revision) || item.revision < 1) {
      this.metrics.validationFailures += 1;
      throw this.#error("INVALID_SETTINGS_REVISION", "Settings revision must be a positive integer.");
    }
  }

  #matches(item, query) {
    return Object.entries(query).every(([field, expected]) => {
      if (expected === undefined || expected === null || expected === "") return true;

      const actual = item[field];

      if (Array.isArray(expected)) {
        return expected.includes(actual);
      }

      if (typeof expected === "object") {
        return Object.entries(expected).every(([nestedKey, nestedValue]) => {
          return actual && actual[nestedKey] === nestedValue;
        });
      }

      return actual === expected;
    });
  }

  #createIndexes() {
    return {
      domain: new Map(),
      category: new Map(),
      type: new Map(),
      scope: new Map(),
      status: new Map(),
      environment: new Map(),
      tenant: new Map(),
      workspace: new Map(),
      namespace: new Map()
    };
  }

  #index(item) {
    for (const field of Object.keys(this.indexes)) {
      const value = item[field] || "undefined";
      if (!this.indexes[field].has(value)) {
        this.indexes[field].set(value, new Set());
      }
      this.indexes[field].get(value).add(item.key);
    }
  }

  #deindex(item) {
    for (const field of Object.keys(this.indexes)) {
      const value = item[field] || "undefined";
      const bucket = this.indexes[field].get(value);
      if (bucket) {
        bucket.delete(item.key);
        if (bucket.size === 0) {
          this.indexes[field].delete(value);
        }
      }
    }
  }

  #countBy(field) {
    const counts = {};
    for (const item of this.registry.values()) {
      const value = item[field] || "undefined";
      counts[value] = (counts[value] || 0) + 1;
    }
    return counts;
  }

  #assertNotExisting(key) {
    if (this.registry.has(key)) {
      throw this.#error("SETTINGS_METADATA_ALREADY_EXISTS", `Settings metadata already exists: ${key}`);
    }
  }

  async #runHooks(stage, metadata, context) {
    const groups = [
      ...this.governanceHooks,
      ...this.complianceHooks,
      ...this.securityHooks,
      ...this.privacyHooks
    ];

    for (const hook of groups) {
      if (hook && typeof hook[stage] === "function") {
        try {
          await hook[stage](this.#clone(metadata), { ...context });
        } catch (error) {
          this.metrics.hookFailures += 1;
          throw this.#error("SETTINGS_METADATA_HOOK_FAILED", error.message);
        }
      }
    }
  }

  async #emit(type, payload, context) {
    if (!this.eventBus) return;

    const event = {
      id: this.idGenerator(),
      type,
      occurredAt: this.#now(),
      payload: this.#clone(payload),
      context: { ...context }
    };

    if (typeof this.eventBus.emit === "function") {
      await this.eventBus.emit(type, event);
    } else if (typeof this.eventBus.publish === "function") {
      await this.eventBus.publish(type, event);
    }
  }

  async #withLock(operation) {
    const run = this.lock.then(operation, operation);
    this.lock = run.catch(() => undefined);
    return run;
  }

  #requiredString(value, field) {
    if (!value || typeof value !== "string") {
      throw this.#error("INVALID_SETTINGS_METADATA_FIELD", `Missing required settings metadata field: ${field}`);
    }
    return value;
  }

  #now() {
    return this.clock().toISOString();
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #error(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
  }
}

export default AIKnowledgeSettingsManager;