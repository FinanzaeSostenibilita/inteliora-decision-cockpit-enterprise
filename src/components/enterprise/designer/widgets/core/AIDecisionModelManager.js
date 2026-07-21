/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * AIDecisionModelManager
 *
 * Enterprise repository for AI model metadata.
 * This component never executes, invokes, scores, simulates, optimizes,
 * prompts, or orchestrates AI models/providers.
 */

export class AIDecisionModelManager {
  constructor({
    tenantId = "default",
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null,
    strictValidation = true,
    readOnly = false
  } = {}) {
    this.tenantId = this.#assertString(tenantId, "tenantId");
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => crypto.randomUUID());
    this.strictValidation = Boolean(strictValidation);
    this.readOnly = Boolean(readOnly);

    this.models = new Map();
    this.catalog = new Map();
    this.families = new Map();
    this.types = new Map();
    this.relationships = new Map();
    this.dependencies = new Map();
    this.versionIndex = new Map();
    this.tagIndex = new Map();
    this.labelIndex = new Map();
    this.providerIndex = new Map();
    this.statusIndex = new Map();

    this.metrics = {
      registered: 0,
      updated: 0,
      activated: 0,
      deactivated: 0,
      removed: 0,
      imports: 0,
      exports: 0,
      validationErrors: 0,
      queries: 0
    };

    this.locked = false;
  }

  registerModel(modelMetadata, context = {}) {
    this.#ensureWritable();
    return this.#withLock(() => {
      const normalized = this.#normalizeModel(modelMetadata, context);
      this.#validateModel(normalized);

      if (this.models.has(normalized.id)) {
        throw new Error(`Model already registered: ${normalized.id}`);
      }

      this.models.set(normalized.id, Object.freeze(normalized));
      this.#indexModel(normalized);
      this.metrics.registered += 1;

      this.#emit("ai.decision.model.registered", normalized, context);
      return normalized;
    });
  }

  updateModel(modelId, patch, context = {}) {
    this.#ensureWritable();
    return this.#withLock(() => {
      const current = this.getModel(modelId);
      const updated = this.#deepMerge(current, {
        ...patch,
        audit: this.#appendAudit(current.audit, "updated", context),
        updatedAt: this.#now()
      });

      const normalized = this.#normalizeModel(updated, context, false);
      this.#validateModel(normalized);

      this.#deindexModel(current);
      this.models.set(modelId, Object.freeze(normalized));
      this.#indexModel(normalized);
      this.metrics.updated += 1;

      this.#emit("ai.decision.model.updated", normalized, context);
      return normalized;
    });
  }

  activateModel(modelId, context = {}) {
    return this.updateModel(
      modelId,
      {
        lifecycle: {
          status: "active",
          activatedAt: this.#now(),
          deactivatedAt: null
        }
      },
      context
    );
  }

  deactivateModel(modelId, reason = "deactivated", context = {}) {
    return this.updateModel(
      modelId,
      {
        lifecycle: {
          status: "inactive",
          deactivatedAt: this.#now(),
          deactivationReason: reason
        }
      },
      context
    );
  }

  removeModel(modelId, context = {}) {
    this.#ensureWritable();
    return this.#withLock(() => {
      const model = this.getModel(modelId);
      this.#deindexModel(model);
      this.models.delete(modelId);
      this.metrics.removed += 1;

      this.#emit("ai.decision.model.removed", model, context);
      return true;
    });
  }

  getModel(modelId) {
    const id = this.#assertString(modelId, "modelId");
    const model = this.models.get(id);

    if (!model) {
      throw new Error(`Model not found: ${id}`);
    }

    return this.#clone(model);
  }

  hasModel(modelId) {
    return this.models.has(modelId);
  }

  listModels({ includeInactive = true } = {}) {
    const models = [...this.models.values()];

    return models
      .filter((model) => includeInactive || model.lifecycle.status === "active")
      .map((model) => this.#clone(model));
  }

  searchModels(query = {}) {
    this.metrics.queries += 1;

    const {
      text,
      family,
      type,
      provider,
      status,
      tags = [],
      labels = [],
      capabilities = [],
      compliance = [],
      riskLevel,
      deploymentTarget,
      tenantId = this.tenantId
    } = query;

    const normalizedText = text ? String(text).toLowerCase() : null;

    return [...this.models.values()]
      .filter((model) => model.tenantId === tenantId)
      .filter((model) => !family || model.family === family)
      .filter((model) => !type || model.type === type)
      .filter((model) => !provider || model.provider?.id === provider)
      .filter((model) => !status || model.lifecycle.status === status)
      .filter((model) => !riskLevel || model.risk?.level === riskLevel)
      .filter((model) => !deploymentTarget || model.deployment?.target === deploymentTarget)
      .filter((model) => tags.every((tag) => model.tags.includes(tag)))
      .filter((model) => labels.every((label) => model.labels.includes(label)))
      .filter((model) => capabilities.every((cap) => model.capabilities.includes(cap)))
      .filter((model) => compliance.every((item) => model.compliance?.standards?.includes(item)))
      .filter((model) => {
        if (!normalizedText) return true;

        const haystack = [
          model.id,
          model.name,
          model.description,
          model.family,
          model.type,
          model.provider?.name,
          ...model.tags,
          ...model.labels,
          ...model.capabilities
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(normalizedText);
      })
      .map((model) => this.#clone(model));
  }

  queryModels(predicate) {
    if (typeof predicate !== "function") {
      throw new TypeError("predicate must be a function");
    }

    this.metrics.queries += 1;

    return [...this.models.values()]
      .filter((model) => predicate(this.#clone(model)))
      .map((model) => this.#clone(model));
  }

  registerFamily(familyMetadata, context = {}) {
    this.#ensureWritable();

    const family = this.#normalizeEntity(familyMetadata, "family");
    this.families.set(family.id, Object.freeze(family));
    this.#emit("ai.decision.model.family.registered", family, context);

    return this.#clone(family);
  }

  registerType(typeMetadata, context = {}) {
    this.#ensureWritable();

    const type = this.#normalizeEntity(typeMetadata, "type");
    this.types.set(type.id, Object.freeze(type));
    this.#emit("ai.decision.model.type.registered", type, context);

    return this.#clone(type);
  }

  createProfile(modelId) {
    const model = this.getModel(modelId);

    return {
      id: model.id,
      name: model.name,
      version: model.version,
      family: model.family,
      type: model.type,
      provider: model.provider,
      lifecycle: model.lifecycle,
      capabilities: model.capabilities,
      constraints: model.constraints,
      runtimeRequirements: model.runtimeRequirements,
      compatibility: model.compatibility,
      governance: model.governance,
      compliance: model.compliance,
      security: model.security,
      privacy: model.privacy,
      explainability: model.explainability,
      transparency: model.transparency,
      trust: model.trust,
      risk: model.risk,
      cost: model.cost,
      licensing: model.licensing,
      observability: model.observability
    };
  }

  addRelationship(sourceModelId, targetModelId, relationshipType, metadata = {}, context = {}) {
    this.#ensureWritable();

    const source = this.getModel(sourceModelId);
    const target = this.getModel(targetModelId);
    const type = this.#assertString(relationshipType, "relationshipType");

    const relationship = Object.freeze({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      sourceModelId: source.id,
      targetModelId: target.id,
      type,
      metadata: this.#clone(metadata),
      createdAt: this.#now(),
      createdBy: context.actor || "system"
    });

    this.relationships.set(relationship.id, relationship);
    this.#emit("ai.decision.model.relationship.added", relationship, context);

    return this.#clone(relationship);
  }

  addDependency(modelId, dependency, context = {}) {
    this.#ensureWritable();

    const model = this.getModel(modelId);
    const normalized = this.#normalizeEntity(dependency, "dependency");

    const existing = this.dependencies.get(model.id) || [];
    existing.push(Object.freeze(normalized));
    this.dependencies.set(model.id, existing);

    this.#emit("ai.decision.model.dependency.added", { modelId, dependency: normalized }, context);

    return this.#clone(normalized);
  }

  validateModel(modelMetadata) {
    const normalized = this.#normalizeModel(modelMetadata, {}, false);
    this.#validateModel(normalized);

    return {
      valid: true,
      modelId: normalized.id,
      validatedAt: this.#now()
    };
  }

  exportModels({ format = "json", includeIndexes = false } = {}) {
    this.metrics.exports += 1;

    const payload = {
      schema: "inteliora.ai.decision.models.v1",
      tenantId: this.tenantId,
      exportedAt: this.#now(),
      models: this.listModels(),
      families: [...this.families.values()].map((item) => this.#clone(item)),
      types: [...this.types.values()].map((item) => this.#clone(item)),
      relationships: [...this.relationships.values()].map((item) => this.#clone(item)),
      dependencies: [...this.dependencies.entries()].map(([modelId, deps]) => ({
        modelId,
        dependencies: deps.map((dep) => this.#clone(dep))
      })),
      metrics: this.getMetrics()
    };

    if (includeIndexes) {
      payload.indexes = this.#snapshotIndexes();
    }

    if (format === "object") return payload;
    if (format === "json") return JSON.stringify(payload, null, 2);

    throw new Error(`Unsupported export format: ${format}`);
  }

  importModels(payload, { mode = "merge", context = {} } = {}) {
    this.#ensureWritable();

    const data = typeof payload === "string" ? JSON.parse(payload) : payload;

    if (!data || data.schema !== "inteliora.ai.decision.models.v1") {
      throw new Error("Invalid model import schema");
    }

    if (mode === "replace") {
      this.#clear();
    }

    const imported = [];

    for (const family of data.families || []) {
      this.registerFamily(family, context);
    }

    for (const type of data.types || []) {
      this.registerType(type, context);
    }

    for (const model of data.models || []) {
      if (this.models.has(model.id)) {
        imported.push(this.updateModel(model.id, model, context));
      } else {
        imported.push(this.registerModel(model, context));
      }
    }

    for (const relationship of data.relationships || []) {
      this.relationships.set(relationship.id, Object.freeze(this.#clone(relationship)));
    }

    for (const dependencyGroup of data.dependencies || []) {
      this.dependencies.set(
        dependencyGroup.modelId,
        dependencyGroup.dependencies.map((dep) => Object.freeze(this.#clone(dep)))
      );
    }

    this.metrics.imports += 1;
    this.#emit("ai.decision.model.imported", { count: imported.length, mode }, context);

    return {
      imported: imported.length,
      mode,
      importedAt: this.#now()
    };
  }

  serialize() {
    return this.exportModels({ format: "json", includeIndexes: true });
  }

  static deserialize(serialized, options = {}) {
    const manager = new AIDecisionModelManager(options);
    manager.importModels(serialized, { mode: "replace" });
    return manager;
  }

  getCatalog() {
    return this.listModels().map((model) => ({
      id: model.id,
      name: model.name,
      version: model.version,
      family: model.family,
      type: model.type,
      provider: model.provider,
      lifecycle: model.lifecycle,
      tags: model.tags,
      labels: model.labels
    }));
  }

  getMetrics() {
    return {
      ...this.metrics,
      totalModels: this.models.size,
      totalFamilies: this.families.size,
      totalTypes: this.types.size,
      totalRelationships: this.relationships.size,
      totalDependencyGroups: this.dependencies.size,
      capturedAt: this.#now()
    };
  }

  #normalizeModel(input, context = {}, createDefaults = true) {
    if (!input || typeof input !== "object") {
      throw new TypeError("modelMetadata must be an object");
    }

    const now = this.#now();
    const id = input.id || this.idGenerator();

    return {
      id,
      tenantId: input.tenantId || this.tenantId,
      name: this.#assertString(input.name || id, "model.name"),
      description: input.description || "",
      version: input.version || "1.0.0",
      family: input.family || "generic",
      type: input.type || "metadata-only",
      capabilities: this.#array(input.capabilities),
      constraints: this.#object(input.constraints),
      configuration: this.#object(input.configuration),
      parameters: this.#object(input.parameters),
      context: this.#object(input.context),
      compatibility: this.#object(input.compatibility),
      provider: this.#object(input.provider),
      deployment: this.#object(input.deployment),
      runtimeRequirements: this.#object(input.runtimeRequirements),
      lifecycle: {
        status: input.lifecycle?.status || "draft",
        createdAt: input.lifecycle?.createdAt || input.createdAt || now,
        updatedAt: now,
        activatedAt: input.lifecycle?.activatedAt || null,
        deactivatedAt: input.lifecycle?.deactivatedAt || null,
        deactivationReason: input.lifecycle?.deactivationReason || null,
        stage: input.lifecycle?.stage || "metadata"
      },
      ownership: this.#object(input.ownership),
      governance: this.#object(input.governance),
      compliance: this.#object(input.compliance),
      security: this.#object(input.security),
      privacy: this.#object(input.privacy),
      explainability: this.#object(input.explainability),
      transparency: this.#object(input.transparency),
      trust: this.#object(input.trust),
      risk: this.#object(input.risk),
      cost: this.#object(input.cost),
      licensing: this.#object(input.licensing),
      observability: this.#object(input.observability),
      logging: this.#object(input.logging),
      monitoring: this.#object(input.monitoring),
      metricsMetadata: this.#object(input.metricsMetadata),
      telemetry: this.#object(input.telemetry),
      tags: this.#array(input.tags),
      labels: this.#array(input.labels),
      templates: this.#array(input.templates),
      metadata: this.#object(input.metadata),
      audit: createDefaults
        ? this.#appendAudit(input.audit || [], "registered", context)
        : this.#array(input.audit),
      createdAt: input.createdAt || now,
      updatedAt: now
    };
  }

  #validateModel(model) {
    const errors = [];

    if (!model.id) errors.push("id is required");
    if (!model.name) errors.push("name is required");
    if (!model.version) errors.push("version is required");
    if (!model.family) errors.push("family is required");
    if (!model.type) errors.push("type is required");

    const allowedStatuses = ["draft", "active", "inactive", "deprecated", "archived"];
    if (!allowedStatuses.includes(model.lifecycle.status)) {
      errors.push(`invalid lifecycle status: ${model.lifecycle.status}`);
    }

    if (model.provider && model.provider.id && typeof model.provider.id !== "string") {
      errors.push("provider.id must be a string");
    }

    if (errors.length > 0) {
      this.metrics.validationErrors += 1;

      if (this.strictValidation) {
        throw new Error(`Invalid model metadata: ${errors.join("; ")}`);
      }
    }

    return true;
  }

  #indexModel(model) {
    this.#addToIndex(this.versionIndex, `${model.id}:${model.version}`, model.id);
    this.#addToIndex(this.statusIndex, model.lifecycle.status, model.id);

    if (model.provider?.id) {
      this.#addToIndex(this.providerIndex, model.provider.id, model.id);
    }

    for (const tag of model.tags) this.#addToIndex(this.tagIndex, tag, model.id);
    for (const label of model.labels) this.#addToIndex(this.labelIndex, label, model.id);

    this.catalog.set(model.id, {
      id: model.id,
      name: model.name,
      version: model.version,
      family: model.family,
      type: model.type,
      status: model.lifecycle.status
    });
  }

  #deindexModel(model) {
    this.#removeFromIndex(this.versionIndex, `${model.id}:${model.version}`, model.id);
    this.#removeFromIndex(this.statusIndex, model.lifecycle.status, model.id);

    if (model.provider?.id) {
      this.#removeFromIndex(this.providerIndex, model.provider.id, model.id);
    }

    for (const tag of model.tags) this.#removeFromIndex(this.tagIndex, tag, model.id);
    for (const label of model.labels) this.#removeFromIndex(this.labelIndex, label, model.id);

    this.catalog.delete(model.id);
  }

  #addToIndex(index, key, value) {
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(value);
  }

  #removeFromIndex(index, key, value) {
    if (!index.has(key)) return;
    index.get(key).delete(value);
    if (index.get(key).size === 0) index.delete(key);
  }

  #snapshotIndexes() {
    const serializeIndex = (index) =>
      [...index.entries()].map(([key, values]) => [key, [...values]]);

    return {
      versionIndex: serializeIndex(this.versionIndex),
      tagIndex: serializeIndex(this.tagIndex),
      labelIndex: serializeIndex(this.labelIndex),
      providerIndex: serializeIndex(this.providerIndex),
      statusIndex: serializeIndex(this.statusIndex)
    };
  }

  #normalizeEntity(input, type) {
    if (!input || typeof input !== "object") {
      throw new TypeError(`${type} metadata must be an object`);
    }

    const now = this.#now();

    return {
      id: input.id || this.idGenerator(),
      tenantId: input.tenantId || this.tenantId,
      name: input.name || input.id || type,
      description: input.description || "",
      metadata: this.#object(input.metadata),
      tags: this.#array(input.tags),
      labels: this.#array(input.labels),
      createdAt: input.createdAt || now,
      updatedAt: now
    };
  }

  #appendAudit(audit = [], action, context = {}) {
    return [
      ...this.#array(audit),
      {
        action,
        actor: context.actor || "system",
        tenantId: context.tenantId || this.tenantId,
        decisionContextId: context.decisionContextId || null,
        executionContextId: context.executionContextId || null,
        timestamp: this.#now()
      }
    ];
  }

  #emit(eventName, payload, context = {}) {
    const event = {
      eventName,
      tenantId: this.tenantId,
      payload: this.#clone(payload),
      context: this.#clone(context),
      emittedAt: this.#now()
    };

    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, event);
    }

    if (this.logger?.debug) {
      this.logger.debug(`[AIDecisionModelManager] ${eventName}`, event);
    }
  }

  #withLock(operation) {
    if (this.locked) {
      throw new Error("AIDecisionModelManager is currently locked");
    }

    this.locked = true;

    try {
      return operation();
    } finally {
      this.locked = false;
    }
  }

  #ensureWritable() {
    if (this.readOnly) {
      throw new Error("AIDecisionModelManager is in read-only mode");
    }
  }

  #clear() {
    this.models.clear();
    this.catalog.clear();
    this.families.clear();
    this.types.clear();
    this.relationships.clear();
    this.dependencies.clear();
    this.versionIndex.clear();
    this.tagIndex.clear();
    this.labelIndex.clear();
    this.providerIndex.clear();
    this.statusIndex.clear();
  }

  #now() {
    return this.clock().toISOString();
  }

  #assertString(value, field) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(`${field} must be a non-empty string`);
    }

    return value.trim();
  }

  #array(value) {
    if (!value) return [];
    if (!Array.isArray(value)) return [value];
    return value.map((item) => (typeof item === "string" ? item.trim() : item)).filter(Boolean);
  }

  #object(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return this.#clone(value);
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #deepMerge(target, source) {
    const output = this.#clone(target);

    for (const [key, value] of Object.entries(source || {})) {
      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        output[key] &&
        typeof output[key] === "object" &&
        !Array.isArray(output[key])
      ) {
        output[key] = this.#deepMerge(output[key], value);
      } else {
        output[key] = value;
      }
    }

    return output;
  }
}

export default AIDecisionModelManager;