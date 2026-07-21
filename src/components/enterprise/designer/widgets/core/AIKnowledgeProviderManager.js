/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeProviderManager.js
 *
 * Responsibility:
 * Centralized enterprise management of Knowledge Providers.
 *
 * This manager does NOT execute AI logic, Retrieval, RAG, Embeddings,
 * Vector Store operations, Prompting, Reasoning, or external AI calls.
 */

class AIKnowledgeProviderManager {
  constructor(options = {}) {
    this.managerId = options.managerId || "ai-knowledge-provider-manager";
    this.version = options.version || "1.0.0";

    this.providers = new Map();
    this.providerVersions = new Map();
    this.providerEvents = [];
    this.providerSnapshots = new Map();

    this.defaultTenantId = options.defaultTenantId || "default";
    this.eventBus = options.eventBus || null;
    this.auditLogger = options.auditLogger || null;
    this.clock = options.clock || (() => new Date().toISOString());

    this.statuses = Object.freeze({
      REGISTERED: "registered",
      ACTIVE: "active",
      INACTIVE: "inactive",
      DEGRADED: "degraded",
      SUSPENDED: "suspended",
      DEPRECATED: "deprecated",
      REMOVED: "removed"
    });

    this.lifecycleStages = Object.freeze({
      CREATED: "created",
      CONFIGURED: "configured",
      VALIDATED: "validated",
      ENABLED: "enabled",
      DISABLED: "disabled",
      RETIRED: "retired"
    });
  }

  registerProvider(providerDefinition, context = {}) {
    const provider = this.#normalizeProvider(providerDefinition, context);

    if (this.providers.has(provider.id)) {
      throw new Error(`Knowledge provider already registered: ${provider.id}`);
    }

    this.#validateProvider(provider);

    this.providers.set(provider.id, provider);
    this.providerVersions.set(provider.id, [this.#createVersionRecord(provider, "registered", context)]);

    this.#emit("provider.registered", provider, context);

    return this.getProvider(provider.id, context);
  }

  upsertProvider(providerDefinition, context = {}) {
    const providerId = providerDefinition?.id;

    if (!providerId || !this.providers.has(providerId)) {
      return this.registerProvider(providerDefinition, context);
    }

    return this.updateProvider(providerId, providerDefinition, context);
  }

  updateProvider(providerId, updates = {}, context = {}) {
    const existing = this.#requireProvider(providerId);
    this.#assertTenantAccess(existing, context);

    const updated = this.#deepFreeze({
      ...existing,
      ...updates,
      id: existing.id,
      tenantId: existing.tenantId,
      metadata: {
        ...existing.metadata,
        ...(updates.metadata || {})
      },
      capabilities: {
        ...existing.capabilities,
        ...(updates.capabilities || {})
      },
      configuration: {
        ...existing.configuration,
        ...(updates.configuration || {})
      },
      governance: {
        ...existing.governance,
        ...(updates.governance || {})
      },
      compliance: {
        ...existing.compliance,
        ...(updates.compliance || {})
      },
      security: {
        ...existing.security,
        ...(updates.security || {})
      },
      routing: {
        ...existing.routing,
        ...(updates.routing || {})
      },
      monitoring: {
        ...existing.monitoring,
        ...(updates.monitoring || {})
      },
      dependencies: Array.isArray(updates.dependencies)
        ? [...updates.dependencies]
        : existing.dependencies,
      compatibility: {
        ...existing.compatibility,
        ...(updates.compatibility || {})
      },
      updatedAt: this.clock()
    });

    this.#validateProvider(updated);

    this.providers.set(providerId, updated);
    this.#appendVersion(providerId, updated, "updated", context);
    this.#emit("provider.updated", updated, context);

    return this.getProvider(providerId, context);
  }

  removeProvider(providerId, context = {}) {
    const provider = this.#requireProvider(providerId);
    this.#assertTenantAccess(provider, context);

    const removed = {
      ...provider,
      status: this.statuses.REMOVED,
      lifecycleStage: this.lifecycleStages.RETIRED,
      updatedAt: this.clock()
    };

    this.providers.set(providerId, this.#deepFreeze(removed));
    this.#appendVersion(providerId, removed, "removed", context);
    this.#emit("provider.removed", removed, context);

    return true;
  }

  setProviderStatus(providerId, status, context = {}) {
    if (!Object.values(this.statuses).includes(status)) {
      throw new Error(`Invalid provider status: ${status}`);
    }

    return this.updateProvider(providerId, { status }, context);
  }

  setProviderLifecycleStage(providerId, lifecycleStage, context = {}) {
    if (!Object.values(this.lifecycleStages).includes(lifecycleStage)) {
      throw new Error(`Invalid provider lifecycle stage: ${lifecycleStage}`);
    }

    return this.updateProvider(providerId, { lifecycleStage }, context);
  }

  getProvider(providerId, context = {}) {
    const provider = this.#requireProvider(providerId);
    this.#assertTenantAccess(provider, context);
    return this.#clone(provider);
  }

  hasProvider(providerId, context = {}) {
    const provider = this.providers.get(providerId);
    if (!provider) return false;

    try {
      this.#assertTenantAccess(provider, context);
      return provider.status !== this.statuses.REMOVED;
    } catch {
      return false;
    }
  }

  listProviders(context = {}) {
    return Array.from(this.providers.values())
      .filter(provider => provider.status !== this.statuses.REMOVED)
      .filter(provider => this.#canAccessTenant(provider, context))
      .map(provider => this.#clone(provider));
  }

  discoverProviders(criteria = {}, context = {}) {
    return this.searchProviders(criteria, context);
  }

  searchProviders(criteria = {}, context = {}) {
    const providers = this.listProviders(context);

    return providers.filter(provider => {
      if (criteria.tenantId && provider.tenantId !== criteria.tenantId) return false;
      if (criteria.status && provider.status !== criteria.status) return false;
      if (criteria.lifecycleStage && provider.lifecycleStage !== criteria.lifecycleStage) return false;
      if (criteria.type && provider.type !== criteria.type) return false;
      if (criteria.category && provider.category !== criteria.category) return false;

      if (criteria.capability) {
        const capabilityValue = provider.capabilities?.[criteria.capability];
        if (!capabilityValue) return false;
      }

      if (criteria.tag) {
        if (!provider.metadata?.tags?.includes(criteria.tag)) return false;
      }

      if (criteria.compatibleWith) {
        const compatibleTargets = provider.compatibility?.compatibleWith || [];
        if (!compatibleTargets.includes(criteria.compatibleWith)) return false;
      }

      return true;
    });
  }

  queryProviders(query = {}, context = {}) {
    const results = this.searchProviders(query.filters || {}, context);

    const sorted = [...results].sort((a, b) => {
      const priorityA = Number(a.routing?.priority || 0);
      const priorityB = Number(b.routing?.priority || 0);
      return priorityB - priorityA;
    });

    if (Number.isInteger(query.limit)) {
      return sorted.slice(0, query.limit);
    }

    return sorted;
  }

  getProviderCapabilities(providerId, context = {}) {
    return this.getProvider(providerId, context).capabilities;
  }

  getProviderConfiguration(providerId, context = {}) {
    return this.getProvider(providerId, context).configuration;
  }

  updateProviderConfiguration(providerId, configuration = {}, context = {}) {
    return this.updateProvider(providerId, { configuration }, context);
  }

  getProviderRoutingMetadata(providerId, context = {}) {
    return this.getProvider(providerId, context).routing;
  }

  updateProviderRoutingMetadata(providerId, routing = {}, context = {}) {
    return this.updateProvider(providerId, { routing }, context);
  }

  getProviderPolicies(providerId, context = {}) {
    return this.getProvider(providerId, context).policies;
  }

  updateProviderPolicies(providerId, policies = [], context = {}) {
    if (!Array.isArray(policies)) {
      throw new Error("Provider policies must be an array.");
    }

    return this.updateProvider(providerId, { policies }, context);
  }

  getProviderStatistics(providerId, context = {}) {
    return this.getProvider(providerId, context).statistics;
  }

  updateProviderStatistics(providerId, statistics = {}, context = {}) {
    return this.updateProvider(providerId, {
      statistics: {
        ...this.getProvider(providerId, context).statistics,
        ...statistics,
        updatedAt: this.clock()
      }
    }, context);
  }

  updateProviderHealth(providerId, health = {}, context = {}) {
    return this.updateProvider(providerId, {
      health: {
        status: health.status || "unknown",
        availability: health.availability ?? null,
        latencyClass: health.latencyClass || null,
        lastCheckedAt: this.clock(),
        details: health.details || {}
      }
    }, context);
  }

  getProviderHealth(providerId, context = {}) {
    return this.getProvider(providerId, context).health;
  }

  getProviderVersions(providerId, context = {}) {
    const provider = this.#requireProvider(providerId);
    this.#assertTenantAccess(provider, context);
    return this.#clone(this.providerVersions.get(providerId) || []);
  }

  createSnapshot(snapshotId, context = {}) {
    if (!snapshotId) {
      throw new Error("Snapshot id is required.");
    }

    const snapshot = {
      id: snapshotId,
      createdAt: this.clock(),
      createdBy: context.actorId || null,
      tenantId: context.tenantId || null,
      providers: this.listProviders(context)
    };

    this.providerSnapshots.set(snapshotId, this.#deepFreeze(snapshot));
    this.#emit("provider.snapshot.created", snapshot, context);

    return this.#clone(snapshot);
  }

  restoreSnapshot(snapshotId, context = {}) {
    const snapshot = this.providerSnapshots.get(snapshotId);

    if (!snapshot) {
      throw new Error(`Provider snapshot not found: ${snapshotId}`);
    }

    for (const provider of snapshot.providers) {
      this.providers.set(provider.id, this.#deepFreeze({
        ...provider,
        updatedAt: this.clock()
      }));
      this.#appendVersion(provider.id, provider, "restored", context);
    }

    this.#emit("provider.snapshot.restored", snapshot, context);

    return this.listProviders(context);
  }

  exportProviders(context = {}) {
    return {
      managerId: this.managerId,
      version: this.version,
      exportedAt: this.clock(),
      providers: this.listProviders(context)
    };
  }

  importProviders(payload, context = {}) {
    if (!payload || !Array.isArray(payload.providers)) {
      throw new Error("Invalid provider import payload.");
    }

    const imported = [];

    for (const provider of payload.providers) {
      imported.push(this.upsertProvider(provider, context));
    }

    this.#emit("provider.import.completed", {
      count: imported.length,
      importedAt: this.clock()
    }, context);

    return imported;
  }

  serialize(context = {}) {
    return JSON.stringify(this.exportProviders(context));
  }

  static deserialize(serialized, options = {}) {
    const payload = typeof serialized === "string"
      ? JSON.parse(serialized)
      : serialized;

    const manager = new AIKnowledgeProviderManager(options);
    manager.importProviders(payload, {
      actorId: "system",
      tenantId: options.defaultTenantId || "default"
    });

    return manager;
  }

  getAuditTrail(context = {}) {
    return this.providerEvents
      .filter(event => !context.tenantId || event.tenantId === context.tenantId)
      .map(event => this.#clone(event));
  }

  createSDK(context = {}) {
    return Object.freeze({
      register: provider => this.registerProvider(provider, context),
      upsert: provider => this.upsertProvider(provider, context),
      update: (providerId, updates) => this.updateProvider(providerId, updates, context),
      remove: providerId => this.removeProvider(providerId, context),
      get: providerId => this.getProvider(providerId, context),
      list: () => this.listProviders(context),
      search: criteria => this.searchProviders(criteria, context),
      query: query => this.queryProviders(query, context),
      setStatus: (providerId, status) => this.setProviderStatus(providerId, status, context),
      updateHealth: (providerId, health) => this.updateProviderHealth(providerId, health, context),
      snapshot: snapshotId => this.createSnapshot(snapshotId, context),
      export: () => this.exportProviders(context)
    });
  }

  #normalizeProvider(providerDefinition, context) {
    if (!providerDefinition || typeof providerDefinition !== "object") {
      throw new Error("Provider definition must be an object.");
    }

    const now = this.clock();

    return this.#deepFreeze({
      id: providerDefinition.id,
      name: providerDefinition.name,
      type: providerDefinition.type || "knowledge-provider",
      category: providerDefinition.category || "generic",
      tenantId: providerDefinition.tenantId || context.tenantId || this.defaultTenantId,

      status: providerDefinition.status || this.statuses.REGISTERED,
      lifecycleStage: providerDefinition.lifecycleStage || this.lifecycleStages.CREATED,

      metadata: {
        description: null,
        owner: null,
        tags: [],
        labels: {},
        ...providerDefinition.metadata
      },

      capabilities: {
        readable: false,
        writable: false,
        searchable: false,
        versioned: false,
        subscribable: false,
        auditable: true,
        ...providerDefinition.capabilities
      },

      configuration: {
        enabled: true,
        environment: "production",
        region: null,
        namespace: null,
        settings: {},
        ...providerDefinition.configuration
      },

      routing: {
        priority: 0,
        weight: 1,
        routingKey: null,
        fallbackProviderIds: [],
        decisionContextAware: true,
        executionContextAware: true,
        ...providerDefinition.routing
      },

      policies: Array.isArray(providerDefinition.policies)
        ? [...providerDefinition.policies]
        : [],

      governance: {
        governed: true,
        approvalRequired: false,
        dataClassification: "internal",
        retentionPolicyRef: null,
        ownershipPolicyRef: null,
        ...providerDefinition.governance
      },

      compliance: {
        compliant: true,
        frameworks: [],
        controls: [],
        evidenceRefs: [],
        ...providerDefinition.compliance
      },

      security: {
        authenticationRef: null,
        authorizationRef: null,
        credentialRef: null,
        secretRef: null,
        tenantIsolation: true,
        encryptionRequired: true,
        ...providerDefinition.security
      },

      compatibility: {
        compatibleWith: [],
        minPlatformVersion: null,
        maxPlatformVersion: null,
        providerApiVersion: providerDefinition.version || "1.0.0",
        ...providerDefinition.compatibility
      },

      dependencies: Array.isArray(providerDefinition.dependencies)
        ? [...providerDefinition.dependencies]
        : [],

      monitoring: {
        observable: true,
        metricsEnabled: true,
        healthCheckEnabled: true,
        alertsEnabled: false,
        monitorRef: null,
        ...providerDefinition.monitoring
      },

      health: {
        status: "unknown",
        availability: null,
        latencyClass: null,
        lastCheckedAt: null,
        details: {}
      },

      statistics: {
        registeredAt: now,
        updatedAt: now,
        usageCount: 0,
        errorCount: 0,
        lastUsedAt: null
      },

      createdAt: providerDefinition.createdAt || now,
      updatedAt: providerDefinition.updatedAt || now,
      createdBy: providerDefinition.createdBy || context.actorId || null,
      updatedBy: context.actorId || null
    });
  }

  #validateProvider(provider) {
    if (!provider.id || typeof provider.id !== "string") {
      throw new Error("Provider id is required.");
    }

    if (!provider.name || typeof provider.name !== "string") {
      throw new Error(`Provider name is required for provider: ${provider.id}`);
    }

    if (!provider.tenantId || typeof provider.tenantId !== "string") {
      throw new Error(`Provider tenantId is required for provider: ${provider.id}`);
    }

    if (!Object.values(this.statuses).includes(provider.status)) {
      throw new Error(`Invalid provider status for provider ${provider.id}: ${provider.status}`);
    }

    if (!Object.values(this.lifecycleStages).includes(provider.lifecycleStage)) {
      throw new Error(
        `Invalid provider lifecycle stage for provider ${provider.id}: ${provider.lifecycleStage}`
      );
    }

    if (!provider.security?.tenantIsolation) {
      throw new Error(`Provider must enforce tenant isolation: ${provider.id}`);
    }
  }

  #requireProvider(providerId) {
    const provider = this.providers.get(providerId);

    if (!provider || provider.status === this.statuses.REMOVED) {
      throw new Error(`Knowledge provider not found: ${providerId}`);
    }

    return provider;
  }

  #canAccessTenant(provider, context) {
    if (!context.tenantId) return true;
    return provider.tenantId === context.tenantId;
  }

  #assertTenantAccess(provider, context) {
    if (!this.#canAccessTenant(provider, context)) {
      throw new Error(`Tenant access denied for provider: ${provider.id}`);
    }
  }

  #createVersionRecord(provider, action, context) {
    return this.#deepFreeze({
      providerId: provider.id,
      action,
      version: provider.compatibility?.providerApiVersion || "1.0.0",
      timestamp: this.clock(),
      actorId: context.actorId || null,
      tenantId: provider.tenantId,
      provider: this.#clone(provider)
    });
  }

  #appendVersion(providerId, provider, action, context) {
    const versions = this.providerVersions.get(providerId) || [];
    versions.push(this.#createVersionRecord(provider, action, context));
    this.providerVersions.set(providerId, versions);
  }

  #emit(type, payload, context) {
    const event = this.#deepFreeze({
      type,
      managerId: this.managerId,
      timestamp: this.clock(),
      tenantId: payload?.tenantId || context.tenantId || null,
      actorId: context.actorId || null,
      payload: this.#clone(payload)
    });

    this.providerEvents.push(event);

    if (this.auditLogger && typeof this.auditLogger.log === "function") {
      this.auditLogger.log(event);
    }

    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(type, event);
    }
  }

  #clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  #deepFreeze(value) {
    if (!value || typeof value !== "object") return value;

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      const nested = value[key];

      if (nested && typeof nested === "object" && !Object.isFrozen(nested)) {
        this.#deepFreeze(nested);
      }
    }

    return value;
  }
}

export default AIKnowledgeProviderManager;