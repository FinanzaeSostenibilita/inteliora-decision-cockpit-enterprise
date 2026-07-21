/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * AIDecisionScenarioManager.js
 *
 * Enterprise metadata repository for AI Decision Scenarios.
 * This manager does not execute, simulate, score, optimize, forecast,
 * orchestrate, or decide. It manages scenario metadata only.
 */

export class AIDecisionScenarioManager {
  constructor({
    tenantId = "default",
    namespace = "inteliora.ai.decision.scenarios",
    logger = console,
    eventBus = null,
    clock = () => new Date(),
    idGenerator = null,
  } = {}) {
    this.tenantId = tenantId;
    this.namespace = namespace;
    this.logger = logger;
    this.eventBus = eventBus;
    this.clock = clock;
    this.idGenerator =
      idGenerator ||
      (() =>
        `scenario_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`);

    this.registry = new Map();
    this.catalog = new Map();
    this.templates = new Map();
    this.profiles = new Map();
    this.relationships = new Map();
    this.dependencies = new Map();
    this.metrics = new Map();

    this.locked = false;
  }

  acquireLock() {
    if (this.locked) {
      throw new Error("AIDecisionScenarioManager is currently locked.");
    }
    this.locked = true;
  }

  releaseLock() {
    this.locked = false;
  }

  now() {
    return this.clock().toISOString();
  }

  emit(eventType, payload = {}) {
    const event = {
      namespace: this.namespace,
      tenantId: this.tenantId,
      type: eventType,
      timestamp: this.now(),
      payload,
    };

    if (this.eventBus?.emit) {
      this.eventBus.emit(eventType, event);
    }

    this.logger?.info?.(`[${this.namespace}] ${eventType}`, event);
  }

  createScenario(metadata = {}) {
    this.acquireLock();

    try {
      const scenarioId = metadata.id || this.idGenerator();

      if (this.registry.has(scenarioId)) {
        throw new Error(`Scenario already exists: ${scenarioId}`);
      }

      const scenario = this.normalizeScenario({
        ...metadata,
        id: scenarioId,
        tenantId: metadata.tenantId || this.tenantId,
        lifecycle: {
          status: "draft",
          createdAt: this.now(),
          updatedAt: this.now(),
          activatedAt: null,
          deactivatedAt: null,
          ...(metadata.lifecycle || {}),
        },
        version: {
          major: 1,
          minor: 0,
          patch: 0,
          revision: 1,
          ...(metadata.version || {}),
        },
      });

      this.validateScenario(scenario);

      this.registry.set(scenarioId, scenario);
      this.catalog.set(scenarioId, this.toCatalogEntry(scenario));

      this.emit("scenario.created", { scenarioId });

      return this.clone(scenario);
    } finally {
      this.releaseLock();
    }
  }

  updateScenario(scenarioId, patch = {}) {
    this.acquireLock();

    try {
      const existing = this.getScenarioOrThrow(scenarioId);

      const updated = this.normalizeScenario({
        ...existing,
        ...patch,
        id: existing.id,
        tenantId: existing.tenantId,
        lifecycle: {
          ...existing.lifecycle,
          ...(patch.lifecycle || {}),
          updatedAt: this.now(),
        },
        version: this.incrementRevision(existing.version),
      });

      this.validateScenario(updated);

      this.registry.set(scenarioId, updated);
      this.catalog.set(scenarioId, this.toCatalogEntry(updated));

      this.emit("scenario.updated", { scenarioId });

      return this.clone(updated);
    } finally {
      this.releaseLock();
    }
  }

  getScenario(scenarioId) {
    const scenario = this.registry.get(scenarioId);
    return scenario ? this.clone(scenario) : null;
  }

  getScenarioOrThrow(scenarioId) {
    const scenario = this.registry.get(scenarioId);

    if (!scenario) {
      throw new Error(`Scenario not found: ${scenarioId}`);
    }

    return scenario;
  }

  deleteScenario(scenarioId) {
    this.acquireLock();

    try {
      this.getScenarioOrThrow(scenarioId);

      this.registry.delete(scenarioId);
      this.catalog.delete(scenarioId);
      this.relationships.delete(scenarioId);
      this.dependencies.delete(scenarioId);
      this.metrics.delete(scenarioId);

      this.emit("scenario.deleted", { scenarioId });

      return true;
    } finally {
      this.releaseLock();
    }
  }

  activateScenario(scenarioId) {
    const scenario = this.getScenarioOrThrow(scenarioId);

    return this.updateScenario(scenarioId, {
      lifecycle: {
        ...scenario.lifecycle,
        status: "active",
        activatedAt: this.now(),
        deactivatedAt: null,
      },
    });
  }

  deactivateScenario(scenarioId, reason = null) {
    const scenario = this.getScenarioOrThrow(scenarioId);

    return this.updateScenario(scenarioId, {
      lifecycle: {
        ...scenario.lifecycle,
        status: "inactive",
        deactivatedAt: this.now(),
        deactivationReason: reason,
      },
    });
  }

  registerTemplate(template = {}) {
    const templateId = template.id || this.idGenerator();

    const normalized = {
      id: templateId,
      tenantId: template.tenantId || this.tenantId,
      name: template.name || "Unnamed Scenario Template",
      description: template.description || "",
      schema: template.schema || {},
      defaults: template.defaults || {},
      labels: template.labels || [],
      tags: template.tags || [],
      createdAt: template.createdAt || this.now(),
      updatedAt: this.now(),
    };

    this.templates.set(templateId, this.clone(normalized));
    this.emit("scenario.template.registered", { templateId });

    return this.clone(normalized);
  }

  getTemplate(templateId) {
    const template = this.templates.get(templateId);
    return template ? this.clone(template) : null;
  }

  listTemplates() {
    return Array.from(this.templates.values()).map((template) =>
      this.clone(template)
    );
  }

  registerProfile(profile = {}) {
    const profileId = profile.id || this.idGenerator();

    const normalized = {
      id: profileId,
      tenantId: profile.tenantId || this.tenantId,
      name: profile.name || "Unnamed Scenario Profile",
      description: profile.description || "",
      context: profile.context || {},
      scope: profile.scope || {},
      configuration: profile.configuration || {},
      labels: profile.labels || [],
      tags: profile.tags || [],
      createdAt: profile.createdAt || this.now(),
      updatedAt: this.now(),
    };

    this.profiles.set(profileId, this.clone(normalized));
    this.emit("scenario.profile.registered", { profileId });

    return this.clone(normalized);
  }

  getProfile(profileId) {
    const profile = this.profiles.get(profileId);
    return profile ? this.clone(profile) : null;
  }

  listProfiles() {
    return Array.from(this.profiles.values()).map((profile) =>
      this.clone(profile)
    );
  }

  addRelationship(scenarioId, relationship = {}) {
    this.getScenarioOrThrow(scenarioId);

    const existing = this.relationships.get(scenarioId) || [];

    const normalized = {
      id: relationship.id || this.idGenerator(),
      type: relationship.type || "related",
      targetScenarioId: relationship.targetScenarioId,
      metadata: relationship.metadata || {},
      createdAt: relationship.createdAt || this.now(),
    };

    if (!normalized.targetScenarioId) {
      throw new Error("Relationship targetScenarioId is required.");
    }

    this.relationships.set(scenarioId, [...existing, normalized]);
    this.emit("scenario.relationship.added", {
      scenarioId,
      relationshipId: normalized.id,
    });

    return this.clone(normalized);
  }

  addDependency(scenarioId, dependency = {}) {
    this.getScenarioOrThrow(scenarioId);

    const existing = this.dependencies.get(scenarioId) || [];

    const normalized = {
      id: dependency.id || this.idGenerator(),
      type: dependency.type || "metadata",
      target: dependency.target,
      required: dependency.required !== false,
      metadata: dependency.metadata || {},
      createdAt: dependency.createdAt || this.now(),
    };

    if (!normalized.target) {
      throw new Error("Dependency target is required.");
    }

    this.dependencies.set(scenarioId, [...existing, normalized]);
    this.emit("scenario.dependency.added", {
      scenarioId,
      dependencyId: normalized.id,
    });

    return this.clone(normalized);
  }

  listScenarios() {
    return Array.from(this.registry.values()).map((scenario) =>
      this.clone(scenario)
    );
  }

  listCatalog() {
    return Array.from(this.catalog.values()).map((entry) =>
      this.clone(entry)
    );
  }

  search(criteria = {}) {
    const {
      text = "",
      status = null,
      labels = [],
      tags = [],
      owner = null,
      tenantId = this.tenantId,
    } = criteria;

    const query = text.toLowerCase();

    return this.listScenarios().filter((scenario) => {
      const matchesTenant = scenario.tenantId === tenantId;
      const matchesStatus = !status || scenario.lifecycle.status === status;
      const matchesOwner = !owner || scenario.ownership.owner === owner;

      const matchesLabels =
        labels.length === 0 ||
        labels.every((label) => scenario.labels.includes(label));

      const matchesTags =
        tags.length === 0 || tags.every((tag) => scenario.tags.includes(tag));

      const matchesText =
        !query ||
        scenario.name.toLowerCase().includes(query) ||
        scenario.description.toLowerCase().includes(query) ||
        scenario.tags.some((tag) => tag.toLowerCase().includes(query)) ||
        scenario.labels.some((label) => label.toLowerCase().includes(query));

      return (
        matchesTenant &&
        matchesStatus &&
        matchesOwner &&
        matchesLabels &&
        matchesTags &&
        matchesText
      );
    });
  }

  query(predicate) {
    if (typeof predicate !== "function") {
      throw new Error("Query predicate must be a function.");
    }

    return this.listScenarios().filter(predicate);
  }

  recordMetric(scenarioId, metric = {}) {
    this.getScenarioOrThrow(scenarioId);

    const existing = this.metrics.get(scenarioId) || [];

    const normalized = {
      name: metric.name,
      value: metric.value,
      unit: metric.unit || null,
      metadata: metric.metadata || {},
      timestamp: metric.timestamp || this.now(),
    };

    if (!normalized.name) {
      throw new Error("Metric name is required.");
    }

    this.metrics.set(scenarioId, [...existing, normalized]);

    return this.clone(normalized);
  }

  getObservabilityMetadata(scenarioId) {
    this.getScenarioOrThrow(scenarioId);

    return {
      scenarioId,
      metrics: this.clone(this.metrics.get(scenarioId) || []),
      relationships: this.clone(this.relationships.get(scenarioId) || []),
      dependencies: this.clone(this.dependencies.get(scenarioId) || []),
      monitoring: {
        enabled: true,
        namespace: this.namespace,
        tenantId: this.tenantId,
      },
      telemetry: {
        collectedAt: this.now(),
      },
    };
  }

  export() {
    return this.serialize({
      tenantId: this.tenantId,
      namespace: this.namespace,
      exportedAt: this.now(),
      scenarios: this.listScenarios(),
      catalog: this.listCatalog(),
      templates: this.listTemplates(),
      profiles: this.listProfiles(),
      relationships: Object.fromEntries(this.relationships),
      dependencies: Object.fromEntries(this.dependencies),
      metrics: Object.fromEntries(this.metrics),
    });
  }

  import(serializedPayload) {
    this.acquireLock();

    try {
      const payload =
        typeof serializedPayload === "string"
          ? JSON.parse(serializedPayload)
          : serializedPayload;

      if (!payload || typeof payload !== "object") {
        throw new Error("Invalid import payload.");
      }

      for (const scenario of payload.scenarios || []) {
        const normalized = this.normalizeScenario(scenario);
        this.validateScenario(normalized);
        this.registry.set(normalized.id, normalized);
        this.catalog.set(normalized.id, this.toCatalogEntry(normalized));
      }

      for (const template of payload.templates || []) {
        this.templates.set(template.id, this.clone(template));
      }

      for (const profile of payload.profiles || []) {
        this.profiles.set(profile.id, this.clone(profile));
      }

      this.relationships = new Map(
        Object.entries(payload.relationships || {})
      );

      this.dependencies = new Map(Object.entries(payload.dependencies || {}));
      this.metrics = new Map(Object.entries(payload.metrics || {}));

      this.emit("scenario.import.completed", {
        scenarios: this.registry.size,
        templates: this.templates.size,
        profiles: this.profiles.size,
      });

      return true;
    } finally {
      this.releaseLock();
    }
  }

  serialize(payload) {
    return JSON.stringify(payload, null, 2);
  }

  normalizeScenario(metadata) {
    return {
      id: metadata.id,
      tenantId: metadata.tenantId || this.tenantId,
      name: metadata.name || "Unnamed Scenario",
      description: metadata.description || "",
      category: metadata.category || "general",
      type: metadata.type || "decision-scenario-metadata",
      labels: Array.isArray(metadata.labels) ? metadata.labels : [],
      tags: Array.isArray(metadata.tags) ? metadata.tags : [],
      context: metadata.context || {},
      scope: metadata.scope || {},
      configuration: metadata.configuration || {},
      ownership: {
        owner: metadata.ownership?.owner || "system",
        team: metadata.ownership?.team || null,
        department: metadata.ownership?.department || null,
        contacts: metadata.ownership?.contacts || [],
      },
      lifecycle: metadata.lifecycle || {},
      version: metadata.version || {},
      governance: metadata.governance || {},
      compliance: metadata.compliance || {},
      observability: metadata.observability || {},
      logging: metadata.logging || {},
      monitoring: metadata.monitoring || {},
      telemetry: metadata.telemetry || {},
      metadata: metadata.metadata || {},
    };
  }

  validateScenario(scenario) {
    const required = ["id", "tenantId", "name", "type"];

    for (const field of required) {
      if (!scenario[field]) {
        throw new Error(`Scenario validation failed. Missing field: ${field}`);
      }
    }

    if (!scenario.lifecycle?.status) {
      throw new Error("Scenario lifecycle.status is required.");
    }

    if (!scenario.version?.revision) {
      throw new Error("Scenario version.revision is required.");
    }

    return true;
  }

  toCatalogEntry(scenario) {
    return {
      id: scenario.id,
      tenantId: scenario.tenantId,
      name: scenario.name,
      description: scenario.description,
      category: scenario.category,
      type: scenario.type,
      status: scenario.lifecycle.status,
      version: scenario.version,
      labels: scenario.labels,
      tags: scenario.tags,
      owner: scenario.ownership.owner,
      updatedAt: scenario.lifecycle.updatedAt,
    };
  }

  incrementRevision(version = {}) {
    return {
      major: version.major || 1,
      minor: version.minor || 0,
      patch: version.patch || 0,
      revision: (version.revision || 1) + 1,
    };
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIDecisionScenarioManager;