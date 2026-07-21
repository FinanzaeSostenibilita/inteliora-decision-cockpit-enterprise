/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * AIDecisionSimulationManager.js
 *
 * Enterprise metadata repository for AI decision simulation definitions.
 * This component does not execute simulations, scenarios, scoring, forecasts,
 * optimization, decisions, providers, workflows, or business logic.
 */

class AIDecisionSimulationManager {
  constructor(options = {}) {
    this.managerId = options.managerId || "aidl-simulation-manager";
    this.version = options.version || "1.0.0";
    this.namespace = options.namespace || "inteliora.ai.decision.simulation";

    this.clock = options.clock || (() => new Date().toISOString());
    this.idGenerator =
      options.idGenerator ||
      (() =>
        `sim_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 10)}`);

    this.logger = options.logger || null;
    this.eventBus = options.eventBus || null;
    this.telemetry = options.telemetry || null;

    this.state = {
      simulations: new Map(),
      catalog: new Map(),
      templates: new Map(),
      profiles: new Map(),
      scenarios: new Map(),
      contexts: new Map(),
      scopes: new Map(),
      configurations: new Map(),
      records: new Map(),
      sessions: new Map(),
      lifecycle: new Map(),
      versions: new Map(),
      ownership: new Map(),
      labels: new Map(),
      tags: new Map(),
      relationships: new Map(),
      dependencies: new Map(),
      activation: new Map(),
      observability: new Map(),
      monitoring: new Map(),
      metrics: new Map(),
      telemetry: new Map()
    };

    this.lock = Promise.resolve();

    this.defaultTenantId = options.defaultTenantId || "default";
    this.schemaVersion = options.schemaVersion || "2026.1";
  }

  async withLock(operation) {
    const previousLock = this.lock;
    let release;
    this.lock = new Promise(resolve => {
      release = resolve;
    });

    await previousLock;

    try {
      return await operation();
    } finally {
      release();
    }
  }

  now() {
    return this.clock();
  }

  createId(prefix = "sim") {
    const id = this.idGenerator();
    return id.startsWith(prefix) ? id : `${prefix}_${id}`;
  }

  normalizeTenantId(tenantId) {
    return tenantId || this.defaultTenantId;
  }

  createBaseMetadata(input = {}) {
    const timestamp = this.now();

    return {
      id: input.id || this.createId("simulation"),
      tenantId: this.normalizeTenantId(input.tenantId),
      name: input.name || "Unnamed Simulation Metadata",
      description: input.description || "",
      status: input.status || "draft",
      category: input.category || "general",
      type: input.type || "decision-simulation-metadata",
      schemaVersion: input.schemaVersion || this.schemaVersion,
      version: input.version || "1.0.0",
      active: input.active === true,
      locked: input.locked === true,
      owner: input.owner || null,
      labels: Array.isArray(input.labels) ? [...input.labels] : [],
      tags: Array.isArray(input.tags) ? [...input.tags] : [],
      attributes: this.clone(input.attributes || {}),
      metadata: this.clone(input.metadata || {}),
      createdAt: input.createdAt || timestamp,
      updatedAt: input.updatedAt || timestamp,
      createdBy: input.createdBy || "system",
      updatedBy: input.updatedBy || "system"
    };
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  assertObject(value, fieldName) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${fieldName} must be a plain object`);
    }
  }

  assertId(id, fieldName = "id") {
    if (!id || typeof id !== "string") {
      throw new TypeError(`${fieldName} must be a non-empty string`);
    }
  }

  getStore(storeName) {
    const store = this.state[storeName];

    if (!store) {
      throw new Error(`Unknown simulation metadata store: ${storeName}`);
    }

    return store;
  }

  validateSimulationMetadata(metadata) {
    this.assertObject(metadata, "simulation metadata");
    this.assertId(metadata.id, "simulation id");
    this.assertId(metadata.tenantId, "tenant id");

    if (!metadata.schemaVersion) {
      throw new Error("simulation metadata requires schemaVersion");
    }

    if (!metadata.version) {
      throw new Error("simulation metadata requires version");
    }

    return true;
  }

  validateReference(reference) {
    this.assertObject(reference, "reference");
    this.assertId(reference.sourceId, "reference.sourceId");
    this.assertId(reference.targetId, "reference.targetId");

    return true;
  }

  async registerSimulation(input = {}) {
    return this.withLock(async () => {
      const metadata = this.createBaseMetadata(input);
      this.validateSimulationMetadata(metadata);

      this.state.simulations.set(metadata.id, metadata);
      this.state.catalog.set(metadata.id, {
        id: metadata.id,
        tenantId: metadata.tenantId,
        name: metadata.name,
        category: metadata.category,
        type: metadata.type,
        active: metadata.active,
        version: metadata.version,
        updatedAt: metadata.updatedAt
      });

      this.state.versions.set(metadata.id, [
        {
          version: metadata.version,
          timestamp: metadata.createdAt,
          author: metadata.createdBy,
          metadata: this.clone(metadata)
        }
      ]);

      this.state.lifecycle.set(metadata.id, {
        id: metadata.id,
        tenantId: metadata.tenantId,
        state: metadata.status,
        history: [
          {
            state: metadata.status,
            timestamp: metadata.createdAt,
            actor: metadata.createdBy
          }
        ]
      });

      this.state.activation.set(metadata.id, {
        id: metadata.id,
        tenantId: metadata.tenantId,
        active: metadata.active,
        updatedAt: metadata.updatedAt,
        updatedBy: metadata.updatedBy
      });

      this.emit("simulation.metadata.registered", metadata);
      this.log("info", "Simulation metadata registered", { id: metadata.id });

      return this.clone(metadata);
    });
  }

  async updateSimulation(id, patch = {}, actor = "system") {
    this.assertId(id);

    return this.withLock(async () => {
      const existing = this.state.simulations.get(id);

      if (!existing) {
        throw new Error(`Simulation metadata not found: ${id}`);
      }

      if (existing.locked) {
        throw new Error(`Simulation metadata is locked: ${id}`);
      }

      const updated = {
        ...existing,
        ...this.clone(patch),
        id: existing.id,
        tenantId: existing.tenantId,
        updatedAt: this.now(),
        updatedBy: actor
      };

      this.validateSimulationMetadata(updated);

      this.state.simulations.set(id, updated);
      this.state.catalog.set(id, {
        id: updated.id,
        tenantId: updated.tenantId,
        name: updated.name,
        category: updated.category,
        type: updated.type,
        active: updated.active,
        version: updated.version,
        updatedAt: updated.updatedAt
      });

      const versions = this.state.versions.get(id) || [];
      versions.push({
        version: updated.version,
        timestamp: updated.updatedAt,
        author: actor,
        metadata: this.clone(updated)
      });
      this.state.versions.set(id, versions);

      this.emit("simulation.metadata.updated", updated);
      this.log("info", "Simulation metadata updated", { id });

      return this.clone(updated);
    });
  }

  async getSimulation(id) {
    this.assertId(id);
    const value = this.state.simulations.get(id);
    return value ? this.clone(value) : null;
  }

  async removeSimulation(id, actor = "system") {
    this.assertId(id);

    return this.withLock(async () => {
      const existing = this.state.simulations.get(id);

      if (!existing) {
        return false;
      }

      if (existing.locked) {
        throw new Error(`Simulation metadata is locked: ${id}`);
      }

      Object.values(this.state).forEach(store => {
        if (store instanceof Map) {
          store.delete(id);
        }
      });

      this.emit("simulation.metadata.removed", {
        id,
        tenantId: existing.tenantId,
        removedBy: actor,
        removedAt: this.now()
      });

      this.log("info", "Simulation metadata removed", { id });

      return true;
    });
  }

  async activateSimulation(id, actor = "system") {
    return this.updateActivation(id, true, actor);
  }

  async deactivateSimulation(id, actor = "system") {
    return this.updateActivation(id, false, actor);
  }

  async updateActivation(id, active, actor) {
    this.assertId(id);

    return this.withLock(async () => {
      const existing = this.state.simulations.get(id);

      if (!existing) {
        throw new Error(`Simulation metadata not found: ${id}`);
      }

      const timestamp = this.now();

      existing.active = active;
      existing.updatedAt = timestamp;
      existing.updatedBy = actor;

      this.state.simulations.set(id, existing);
      this.state.activation.set(id, {
        id,
        tenantId: existing.tenantId,
        active,
        updatedAt: timestamp,
        updatedBy: actor
      });

      this.emit("simulation.metadata.activation.changed", {
        id,
        tenantId: existing.tenantId,
        active
      });

      return this.clone(existing);
    });
  }

  async setTemplate(id, templateMetadata = {}) {
    return this.setMetadataStoreValue("templates", id, templateMetadata);
  }

  async setProfile(id, profileMetadata = {}) {
    return this.setMetadataStoreValue("profiles", id, profileMetadata);
  }

  async setScenarioMetadata(id, scenarioMetadata = {}) {
    return this.setMetadataStoreValue("scenarios", id, scenarioMetadata);
  }

  async setContextMetadata(id, contextMetadata = {}) {
    return this.setMetadataStoreValue("contexts", id, contextMetadata);
  }

  async setScopeMetadata(id, scopeMetadata = {}) {
    return this.setMetadataStoreValue("scopes", id, scopeMetadata);
  }

  async setConfigurationMetadata(id, configurationMetadata = {}) {
    return this.setMetadataStoreValue("configurations", id, configurationMetadata);
  }

  async setRecordMetadata(id, recordMetadata = {}) {
    return this.setMetadataStoreValue("records", id, recordMetadata);
  }

  async setSessionMetadata(id, sessionMetadata = {}) {
    return this.setMetadataStoreValue("sessions", id, sessionMetadata);
  }

  async setOwnershipMetadata(id, ownershipMetadata = {}) {
    return this.setMetadataStoreValue("ownership", id, ownershipMetadata);
  }

  async setObservabilityMetadata(id, observabilityMetadata = {}) {
    return this.setMetadataStoreValue("observability", id, observabilityMetadata);
  }

  async setMonitoringMetadata(id, monitoringMetadata = {}) {
    return this.setMetadataStoreValue("monitoring", id, monitoringMetadata);
  }

  async setMetricsMetadata(id, metricsMetadata = {}) {
    return this.setMetadataStoreValue("metrics", id, metricsMetadata);
  }

  async setTelemetryMetadata(id, telemetryMetadata = {}) {
    return this.setMetadataStoreValue("telemetry", id, telemetryMetadata);
  }

  async setMetadataStoreValue(storeName, id, value = {}) {
    this.assertId(id);
    this.assertObject(value, storeName);

    return this.withLock(async () => {
      const store = this.getStore(storeName);
      const payload = {
        id,
        ...this.clone(value),
        updatedAt: this.now()
      };

      store.set(id, payload);

      this.emit(`simulation.metadata.${storeName}.updated`, payload);

      return this.clone(payload);
    });
  }

  async addLabel(id, label) {
    return this.addCollectionValue("labels", id, label);
  }

  async addTag(id, tag) {
    return this.addCollectionValue("tags", id, tag);
  }

  async addCollectionValue(storeName, id, value) {
    this.assertId(id);

    if (!value || typeof value !== "string") {
      throw new TypeError(`${storeName} value must be a non-empty string`);
    }

    return this.withLock(async () => {
      const store = this.getStore(storeName);
      const values = new Set(store.get(id) || []);
      values.add(value);
      const output = [...values];

      store.set(id, output);

      const simulation = this.state.simulations.get(id);
      if (simulation) {
        simulation[storeName] = output;
        simulation.updatedAt = this.now();
        this.state.simulations.set(id, simulation);
      }

      return this.clone(output);
    });
  }

  async addRelationship(reference = {}) {
    this.validateReference(reference);

    return this.withLock(async () => {
      const id =
        reference.id ||
        `rel_${reference.sourceId}_${reference.targetId}_${Date.now()}`;

      const payload = {
        id,
        type: reference.type || "related",
        sourceId: reference.sourceId,
        targetId: reference.targetId,
        tenantId: this.normalizeTenantId(reference.tenantId),
        metadata: this.clone(reference.metadata || {}),
        createdAt: this.now()
      };

      this.state.relationships.set(id, payload);
      this.emit("simulation.metadata.relationship.added", payload);

      return this.clone(payload);
    });
  }

  async addDependency(reference = {}) {
    this.validateReference(reference);

    return this.withLock(async () => {
      const id =
        reference.id ||
        `dep_${reference.sourceId}_${reference.targetId}_${Date.now()}`;

      const payload = {
        id,
        type: reference.type || "metadata-dependency",
        sourceId: reference.sourceId,
        targetId: reference.targetId,
        tenantId: this.normalizeTenantId(reference.tenantId),
        required: reference.required !== false,
        metadata: this.clone(reference.metadata || {}),
        createdAt: this.now()
      };

      this.state.dependencies.set(id, payload);
      this.emit("simulation.metadata.dependency.added", payload);

      return this.clone(payload);
    });
  }

  async search(criteria = {}) {
    const tenantId = criteria.tenantId;
    const text = criteria.text ? String(criteria.text).toLowerCase() : null;
    const active =
      typeof criteria.active === "boolean" ? criteria.active : undefined;

    const items = [...this.state.simulations.values()].filter(item => {
      if (tenantId && item.tenantId !== tenantId) return false;
      if (active !== undefined && item.active !== active) return false;
      if (criteria.status && item.status !== criteria.status) return false;
      if (criteria.category && item.category !== criteria.category) return false;

      if (Array.isArray(criteria.tags) && criteria.tags.length) {
        const tags = new Set(item.tags || []);
        if (!criteria.tags.every(tag => tags.has(tag))) return false;
      }

      if (Array.isArray(criteria.labels) && criteria.labels.length) {
        const labels = new Set(item.labels || []);
        if (!criteria.labels.every(label => labels.has(label))) return false;
      }

      if (text) {
        const haystack = [
          item.id,
          item.name,
          item.description,
          item.category,
          item.type,
          ...(item.tags || []),
          ...(item.labels || [])
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(text)) return false;
      }

      return true;
    });

    return this.clone(items);
  }

  async query(selector = {}) {
    const storeName = selector.store || "simulations";
    const store = this.getStore(storeName);

    let values = [...store.values()];

    if (selector.tenantId) {
      values = values.filter(value => value.tenantId === selector.tenantId);
    }

    if (selector.id) {
      values = values.filter(value => value.id === selector.id);
    }

    if (selector.where && typeof selector.where === "object") {
      values = values.filter(value =>
        Object.entries(selector.where).every(([key, expected]) => {
          return value[key] === expected;
        })
      );
    }

    if (Number.isInteger(selector.limit)) {
      values = values.slice(0, selector.limit);
    }

    return this.clone(values);
  }

  async exportState() {
    const serializeMap = map => [...map.entries()];

    return {
      managerId: this.managerId,
      version: this.version,
      namespace: this.namespace,
      schemaVersion: this.schemaVersion,
      exportedAt: this.now(),
      state: Object.fromEntries(
        Object.entries(this.state).map(([key, value]) => [key, serializeMap(value)])
      )
    };
  }

  async importState(payload = {}, options = {}) {
    this.assertObject(payload, "import payload");
    this.assertObject(payload.state || {}, "import payload.state");

    return this.withLock(async () => {
      const merge = options.merge === true;

      if (!merge) {
        Object.keys(this.state).forEach(key => {
          this.state[key].clear();
        });
      }

      Object.entries(payload.state).forEach(([key, entries]) => {
        if (!this.state[key]) {
          throw new Error(`Unknown import store: ${key}`);
        }

        if (!Array.isArray(entries)) {
          throw new Error(`Invalid import entries for store: ${key}`);
        }

        entries.forEach(([entryKey, entryValue]) => {
          this.state[key].set(entryKey, entryValue);
        });
      });

      this.emit("simulation.metadata.imported", {
        merge,
        importedAt: this.now()
      });

      return true;
    });
  }

  async serialize() {
    return JSON.stringify(await this.exportState());
  }

  async deserialize(serialized, options = {}) {
    if (typeof serialized !== "string") {
      throw new TypeError("serialized payload must be a string");
    }

    return this.importState(JSON.parse(serialized), options);
  }

  getSDK() {
    return Object.freeze({
      register: this.registerSimulation.bind(this),
      update: this.updateSimulation.bind(this),
      get: this.getSimulation.bind(this),
      remove: this.removeSimulation.bind(this),
      search: this.search.bind(this),
      query: this.query.bind(this),
      activate: this.activateSimulation.bind(this),
      deactivate: this.deactivateSimulation.bind(this),
      export: this.exportState.bind(this),
      import: this.importState.bind(this),
      serialize: this.serialize.bind(this),
      deserialize: this.deserialize.bind(this)
    });
  }

  emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, payload);
    }

    if (this.telemetry && typeof this.telemetry.track === "function") {
      this.telemetry.track(eventName, {
        managerId: this.managerId,
        namespace: this.namespace,
        timestamp: this.now()
      });
    }
  }

  log(level, message, context = {}) {
    if (this.logger && typeof this.logger[level] === "function") {
      this.logger[level](message, {
        managerId: this.managerId,
        namespace: this.namespace,
        ...context
      });
    }
  }

  async health() {
    return {
      managerId: this.managerId,
      version: this.version,
      namespace: this.namespace,
      schemaVersion: this.schemaVersion,
      status: "healthy",
      stores: Object.fromEntries(
        Object.entries(this.state).map(([key, value]) => [key, value.size])
      ),
      checkedAt: this.now()
    };
  }
}

export default AIDecisionSimulationManager;