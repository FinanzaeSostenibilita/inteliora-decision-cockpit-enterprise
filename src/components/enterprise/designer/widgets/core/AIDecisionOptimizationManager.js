/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIDecisionOptimizationManager.js
 *
 * Scope:
 * Enterprise metadata repository for Decision Optimization structures.
 *
 * This manager does not execute optimization logic, does not calculate scores,
 * does not run algorithms, and does not make decisions.
 */

export class AIDecisionOptimizationManager {
  constructor(options = {}) {
    this.managerId = options.managerId || "inteliora-ai-decision-optimization-manager";
    this.version = options.version || "1.0.0";
    this.tenantId = options.tenantId || "default";

    this.registry = new Map();
    this.catalog = new Map();
    this.profiles = new Map();
    this.domains = new Map();
    this.templates = new Map();
    this.packages = new Map();
    this.bundles = new Map();
    this.sessions = new Map();
    this.records = new Map();

    this.relationships = new Map();
    this.dependencies = new Map();
    this.labels = new Map();
    this.tags = new Map();

    this.lifecycle = new Map();
    this.versions = new Map();
    this.ownership = new Map();
    this.activation = new Map();
    this.deactivation = new Map();

    this.observability = {
      logs: [],
      metrics: new Map(),
      telemetry: new Map(),
      monitoring: new Map()
    };

    this.createdAt = new Date().toISOString();
    this.updatedAt = this.createdAt;
    Object.seal(this);
  }

  registerOptimizationDefinition(definition) {
    const normalized = this.#normalizeDefinition(definition);
    this.#validateDefinition(normalized);

    this.registry.set(normalized.id, normalized);
    this.catalog.set(normalized.id, this.#buildCatalogEntry(normalized));
    this.lifecycle.set(normalized.id, this.#createLifecycleMetadata(normalized));
    this.versions.set(normalized.id, [this.#createVersionMetadata(normalized)]);
    this.ownership.set(normalized.id, normalized.ownership || {});
    this.activation.set(normalized.id, normalized.activation || { active: false });
    this.deactivation.set(normalized.id, normalized.deactivation || { inactive: true });

    this.#touch();
    this.#log("optimization.definition.registered", normalized.id);

    return this.getOptimizationDefinition(normalized.id);
  }

  updateOptimizationDefinition(id, patch = {}) {
    this.#assertId(id);
    this.#assertExists(this.registry, id, "Optimization definition");

    const current = this.registry.get(id);
    const updated = this.#normalizeDefinition({
      ...current,
      ...patch,
      id,
      metadata: {
        ...current.metadata,
        ...(patch.metadata || {})
      }
    });

    this.#validateDefinition(updated);

    this.registry.set(id, updated);
    this.catalog.set(id, this.#buildCatalogEntry(updated));
    this.versions.set(id, [
      ...(this.versions.get(id) || []),
      this.#createVersionMetadata(updated)
    ]);

    this.#touch();
    this.#log("optimization.definition.updated", id);

    return this.getOptimizationDefinition(id);
  }

  getOptimizationDefinition(id) {
    this.#assertId(id);
    this.#assertExists(this.registry, id, "Optimization definition");
    return this.#clone(this.registry.get(id));
  }

  removeOptimizationDefinition(id) {
    this.#assertId(id);
    this.#assertExists(this.registry, id, "Optimization definition");

    this.registry.delete(id);
    this.catalog.delete(id);
    this.profiles.delete(id);
    this.domains.delete(id);
    this.templates.delete(id);
    this.packages.delete(id);
    this.bundles.delete(id);
    this.sessions.delete(id);
    this.records.delete(id);
    this.relationships.delete(id);
    this.dependencies.delete(id);
    this.labels.delete(id);
    this.tags.delete(id);
    this.lifecycle.delete(id);
    this.versions.delete(id);
    this.ownership.delete(id);
    this.activation.delete(id);
    this.deactivation.delete(id);

    this.#touch();
    this.#log("optimization.definition.removed", id);

    return true;
  }

  listOptimizationDefinitions(filters = {}) {
    return this.#filterCollection([...this.registry.values()], filters);
  }

  searchOptimizationDefinitions(query = "") {
    const q = String(query).toLowerCase().trim();

    return [...this.registry.values()]
      .filter((item) => {
        const searchable = [
          item.id,
          item.name,
          item.description,
          item.scope,
          item.domain,
          item.category,
          item.type,
          ...(item.labels || []),
          ...(item.tags || [])
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(q);
      })
      .map((item) => this.#clone(item));
  }

  registerProfile(definitionId, profile) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    const normalized = this.#normalizeMetadataEntity(profile, "profile");
    this.#upsertNestedMap(this.profiles, definitionId, normalized.id, normalized);

    this.#touch();
    this.#log("optimization.profile.registered", definitionId);

    return this.#clone(normalized);
  }

  registerDomain(definitionId, domain) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    const normalized = this.#normalizeMetadataEntity(domain, "domain");
    this.#upsertNestedMap(this.domains, definitionId, normalized.id, normalized);

    this.#touch();
    this.#log("optimization.domain.registered", definitionId);

    return this.#clone(normalized);
  }

  registerTemplate(definitionId, template) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    const normalized = this.#normalizeMetadataEntity(template, "template");
    this.#upsertNestedMap(this.templates, definitionId, normalized.id, normalized);

    this.#touch();
    this.#log("optimization.template.registered", definitionId);

    return this.#clone(normalized);
  }

  registerPackage(definitionId, optimizationPackage) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    const normalized = this.#normalizeMetadataEntity(optimizationPackage, "package");
    this.#upsertNestedMap(this.packages, definitionId, normalized.id, normalized);

    this.#touch();
    this.#log("optimization.package.registered", definitionId);

    return this.#clone(normalized);
  }

  registerBundle(definitionId, bundle) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    const normalized = this.#normalizeMetadataEntity(bundle, "bundle");
    this.#upsertNestedMap(this.bundles, definitionId, normalized.id, normalized);

    this.#touch();
    this.#log("optimization.bundle.registered", definitionId);

    return this.#clone(normalized);
  }

  registerSessionMetadata(definitionId, session) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    const normalized = this.#normalizeMetadataEntity(session, "session");
    this.#upsertNestedMap(this.sessions, definitionId, normalized.id, normalized);

    this.#touch();
    this.#log("optimization.session.metadata.registered", definitionId);

    return this.#clone(normalized);
  }

  registerRecordMetadata(definitionId, record) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    const normalized = this.#normalizeMetadataEntity(record, "record");
    this.#upsertNestedMap(this.records, definitionId, normalized.id, normalized);

    this.#touch();
    this.#log("optimization.record.metadata.registered", definitionId);

    return this.#clone(normalized);
  }

  setRelationships(definitionId, relationships = []) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    this.relationships.set(definitionId, this.#clone(relationships));
    this.#touch();
    this.#log("optimization.relationships.updated", definitionId);

    return this.#clone(relationships);
  }

  setDependencies(definitionId, dependencies = []) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    this.dependencies.set(definitionId, this.#clone(dependencies));
    this.#touch();
    this.#log("optimization.dependencies.updated", definitionId);

    return this.#clone(dependencies);
  }

  setLabels(definitionId, labels = []) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    this.labels.set(definitionId, [...new Set(labels.map(String))]);
    this.#touch();
    this.#log("optimization.labels.updated", definitionId);

    return this.#clone(this.labels.get(definitionId));
  }

  setTags(definitionId, tags = []) {
    this.#assertExists(this.registry, definitionId, "Optimization definition");

    this.tags.set(definitionId, [...new Set(tags.map(String))]);
    this.#touch();
    this.#log("optimization.tags.updated", definitionId);

    return this.#clone(this.tags.get(definitionId));
  }

  validateStructure() {
    const errors = [];

    for (const [id, definition] of this.registry.entries()) {
      try {
        this.#validateDefinition(definition);
      } catch (error) {
        errors.push({
          id,
          message: error.message
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      checkedAt: new Date().toISOString()
    };
  }

  exportState() {
    return this.#clone({
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      registry: [...this.registry.entries()],
      catalog: [...this.catalog.entries()],
      profiles: this.#mapToEntries(this.profiles),
      domains: this.#mapToEntries(this.domains),
      templates: this.#mapToEntries(this.templates),
      packages: this.#mapToEntries(this.packages),
      bundles: this.#mapToEntries(this.bundles),
      sessions: this.#mapToEntries(this.sessions),
      records: this.#mapToEntries(this.records),
      relationships: [...this.relationships.entries()],
      dependencies: [...this.dependencies.entries()],
      labels: [...this.labels.entries()],
      tags: [...this.tags.entries()],
      lifecycle: [...this.lifecycle.entries()],
      versions: [...this.versions.entries()],
      ownership: [...this.ownership.entries()],
      activation: [...this.activation.entries()],
      deactivation: [...this.deactivation.entries()],
      observability: {
        logs: this.observability.logs,
        metrics: [...this.observability.metrics.entries()],
        telemetry: [...this.observability.telemetry.entries()],
        monitoring: [...this.observability.monitoring.entries()]
      }
    });
  }

  importState(state) {
    if (!state || typeof state !== "object") {
      throw new TypeError("Invalid optimization manager state.");
    }

    this.registry = new Map(state.registry || []);
    this.catalog = new Map(state.catalog || []);
    this.profiles = this.#entriesToNestedMap(state.profiles || []);
    this.domains = this.#entriesToNestedMap(state.domains || []);
    this.templates = this.#entriesToNestedMap(state.templates || []);
    this.packages = this.#entriesToNestedMap(state.packages || []);
    this.bundles = this.#entriesToNestedMap(state.bundles || []);
    this.sessions = this.#entriesToNestedMap(state.sessions || []);
    this.records = this.#entriesToNestedMap(state.records || []);
    this.relationships = new Map(state.relationships || []);
    this.dependencies = new Map(state.dependencies || []);
    this.labels = new Map(state.labels || []);
    this.tags = new Map(state.tags || []);
    this.lifecycle = new Map(state.lifecycle || []);
    this.versions = new Map(state.versions || []);
    this.ownership = new Map(state.ownership || []);
    this.activation = new Map(state.activation || []);
    this.deactivation = new Map(state.deactivation || []);

    this.observability = {
      logs: state.observability?.logs || [],
      metrics: new Map(state.observability?.metrics || []),
      telemetry: new Map(state.observability?.telemetry || []),
      monitoring: new Map(state.observability?.monitoring || [])
    };

    const validation = this.validateStructure();
    if (!validation.valid) {
      throw new Error(`Invalid imported optimization metadata: ${JSON.stringify(validation.errors)}`);
    }

    this.#touch();
    this.#log("optimization.state.imported", this.managerId);

    return true;
  }

  getCatalog() {
    return this.#clone([...this.catalog.values()]);
  }

  getObservabilityMetadata() {
    return this.#clone(this.observability);
  }

  #normalizeDefinition(definition) {
    if (!definition || typeof definition !== "object") {
      throw new TypeError("Optimization definition must be an object.");
    }

    const now = new Date().toISOString();

    return {
      id: String(definition.id || "").trim(),
      name: String(definition.name || "").trim(),
      description: String(definition.description || "").trim(),
      domain: definition.domain || "general",
      scope: definition.scope || "enterprise",
      category: definition.category || "metadata",
      type: definition.type || "optimization-metadata",
      strategyMetadata: definition.strategyMetadata || {},
      policyMetadata: definition.policyMetadata || {},
      constraintMetadata: definition.constraintMetadata || {},
      objectiveMetadata: definition.objectiveMetadata || {},
      configurationMetadata: definition.configurationMetadata || {},
      contextMetadata: definition.contextMetadata || {},
      taxonomyMetadata: definition.taxonomyMetadata || {},
      modelMetadata: definition.modelMetadata || {},
      frameworkMetadata: definition.frameworkMetadata || {},
      labels: Array.isArray(definition.labels) ? definition.labels.map(String) : [],
      tags: Array.isArray(definition.tags) ? definition.tags.map(String) : [],
      ownership: definition.ownership || {},
      activation: definition.activation || { active: false },
      deactivation: definition.deactivation || { inactive: true },
      metadata: definition.metadata || {},
      createdAt: definition.createdAt || now,
      updatedAt: now
    };
  }

  #validateDefinition(definition) {
    if (!definition.id) {
      throw new Error("Optimization definition id is required.");
    }

    if (!definition.name) {
      throw new Error(`Optimization definition name is required for ${definition.id}.`);
    }

    if (!definition.scope) {
      throw new Error(`Optimization scope is required for ${definition.id}.`);
    }

    if (!definition.type) {
      throw new Error(`Optimization type metadata is required for ${definition.id}.`);
    }

    return true;
  }

  #normalizeMetadataEntity(entity, fallbackType) {
    if (!entity || typeof entity !== "object") {
      throw new TypeError(`${fallbackType} metadata must be an object.`);
    }

    const now = new Date().toISOString();

    return {
      id: String(entity.id || `${fallbackType}-${crypto.randomUUID()}`).trim(),
      name: String(entity.name || fallbackType).trim(),
      type: entity.type || fallbackType,
      metadata: entity.metadata || {},
      labels: Array.isArray(entity.labels) ? entity.labels.map(String) : [],
      tags: Array.isArray(entity.tags) ? entity.tags.map(String) : [],
      createdAt: entity.createdAt || now,
      updatedAt: now
    };
  }

  #buildCatalogEntry(definition) {
    return {
      id: definition.id,
      name: definition.name,
      domain: definition.domain,
      scope: definition.scope,
      category: definition.category,
      type: definition.type,
      labels: definition.labels,
      tags: definition.tags,
      updatedAt: definition.updatedAt
    };
  }

  #createLifecycleMetadata(definition) {
    return {
      id: definition.id,
      status: "registered",
      createdAt: definition.createdAt,
      updatedAt: definition.updatedAt
    };
  }

  #createVersionMetadata(definition) {
    return {
      id: definition.id,
      version: definition.metadata?.version || this.version,
      updatedAt: definition.updatedAt
    };
  }

  #filterCollection(collection, filters) {
    return collection
      .filter((item) =>
        Object.entries(filters).every(([key, value]) => {
          if (value === undefined || value === null || value === "") return true;
          return item[key] === value;
        })
      )
      .map((item) => this.#clone(item));
  }

  #upsertNestedMap(parentMap, parentId, childId, value) {
    const nested = parentMap.get(parentId) || new Map();
    nested.set(childId, value);
    parentMap.set(parentId, nested);
  }

  #mapToEntries(map) {
    return [...map.entries()].map(([key, nested]) => [key, [...nested.entries()]]);
  }

  #entriesToNestedMap(entries) {
    return new Map(entries.map(([key, nested]) => [key, new Map(nested)]));
  }

  #assertId(id) {
    if (!id || typeof id !== "string") {
      throw new TypeError("A valid string id is required.");
    }
  }

  #assertExists(map, id, label) {
    if (!map.has(id)) {
      throw new Error(`${label} not found: ${id}`);
    }
  }

  #touch() {
    this.updatedAt = new Date().toISOString();
  }

  #log(event, referenceId) {
    this.observability.logs.push({
      event,
      referenceId,
      tenantId: this.tenantId,
      timestamp: new Date().toISOString()
    });
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIDecisionOptimizationManager;