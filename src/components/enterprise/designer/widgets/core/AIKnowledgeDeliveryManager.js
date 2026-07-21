/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDeliveryManager
 *
 * Centralized Enterprise manager for Knowledge Delivery metadata,
 * policies, rules, lifecycle, sessions, targets, recipients, channels,
 * endpoints, scheduling, status, acknowledgements, confirmations,
 * receipts, metrics, reporting, audit metadata and governance hooks.
 *
 * This component does not perform AI inference, retrieval, embeddings,
 * RAG, prompt handling or external AI provider calls.
 */

export default class AIKnowledgeDeliveryManager {
  constructor({
    tenantId = "default",
    executionContext = {},
    decisionContext = {},
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    governanceHooks = {},
    complianceHooks = {},
    securityHooks = {},
    privacyHooks = {},
    initialPolicies = [],
    initialRules = [],
    initialChannels = [],
    initialEndpoints = [],
    initialFormats = []
  } = {}) {
    this.managerName = "AIKnowledgeDeliveryManager";
    this.managerVersion = "1.0.0";

    this.tenantId = this.#assertString(tenantId, "tenantId");
    this.executionContext = this.#clone(executionContext);
    this.decisionContext = this.#clone(decisionContext);

    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;

    this.governanceHooks = governanceHooks;
    this.complianceHooks = complianceHooks;
    this.securityHooks = securityHooks;
    this.privacyHooks = privacyHooks;

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.domains = new Map();
    this.categories = new Map();
    this.classifications = new Map();
    this.taxonomy = new Map();
    this.levels = new Map();
    this.sessions = new Map();
    this.sources = new Map();
    this.destinations = new Map();
    this.channels = new Map();
    this.endpoints = new Map();
    this.recipients = new Map();
    this.targets = new Map();
    this.formats = new Map();
    this.catalog = new Map();
    this.inventory = new Map();
    this.auditTrail = [];

    this.metrics = {
      registeredDeliveries: 0,
      validatedDeliveries: 0,
      verifiedDeliveries: 0,
      scheduledDeliveries: 0,
      dispatchedDeliveries: 0,
      acknowledgedDeliveries: 0,
      confirmedDeliveries: 0,
      failedDeliveries: 0,
      retriedDeliveries: 0,
      rolledBackDeliveries: 0,
      exportedDeliveries: 0,
      importedDeliveries: 0,
      lastUpdatedAt: this.#now()
    };

    this.lockState = {
      activeMutations: 0,
      lastMutationAt: null
    };

    initialPolicies.forEach((policy) => this.registerPolicy(policy));
    initialRules.forEach((rule) => this.registerRule(rule));
    initialChannels.forEach((channel) => this.registerChannel(channel));
    initialEndpoints.forEach((endpoint) => this.registerEndpoint(endpoint));
    initialFormats.forEach((format) => this.registerFormat(format));

    this.#emit("knowledge.delivery.manager.initialized", this.getHealthMetadata());
  }

  registerDelivery(deliveryDefinition = {}) {
    const delivery = this.#normalizeDelivery(deliveryDefinition);
    this.#runHooks("beforeRegisterDelivery", delivery);

    this.#mutation(() => {
      if (this.registry.has(delivery.id)) {
        throw new Error(`Delivery already registered: ${delivery.id}`);
      }

      delivery.lifecycle.status = "REGISTERED";
      delivery.lifecycle.registeredAt = this.#now();
      delivery.versioning.version = delivery.versioning.version || "1.0.0";

      this.registry.set(delivery.id, delivery);
      this.catalog.set(delivery.id, this.#catalogEntry(delivery));
      this.inventory.set(delivery.id, this.#inventoryEntry(delivery));

      this.metrics.registeredDeliveries += 1;
      this.#touchMetrics();
      this.#audit("DELIVERY_REGISTERED", delivery.id, delivery.metadata);
    });

    this.#emit("knowledge.delivery.registered", delivery);
    this.#runHooks("afterRegisterDelivery", delivery);

    return this.getDelivery(delivery.id);
  }

  updateDelivery(deliveryId, patch = {}) {
    const id = this.#assertString(deliveryId, "deliveryId");

    return this.#mutation(() => {
      const current = this.#requireDelivery(id);
      const updated = this.#deepMerge(current, patch);

      updated.id = current.id;
      updated.tenantId = current.tenantId;
      updated.versioning = this.#nextVersion(current.versioning);
      updated.lifecycle.updatedAt = this.#now();

      const normalized = this.#normalizeDelivery(updated, true);

      this.registry.set(id, normalized);
      this.catalog.set(id, this.#catalogEntry(normalized));
      this.inventory.set(id, this.#inventoryEntry(normalized));

      this.#touchMetrics();
      this.#audit("DELIVERY_UPDATED", id, patch);
      this.#emit("knowledge.delivery.updated", normalized);

      return this.getDelivery(id);
    });
  }

  unregisterDelivery(deliveryId, reason = "UNSPECIFIED") {
    const id = this.#assertString(deliveryId, "deliveryId");

    return this.#mutation(() => {
      const delivery = this.#requireDelivery(id);

      delivery.lifecycle.status = "UNREGISTERED";
      delivery.lifecycle.unregisteredAt = this.#now();
      delivery.lifecycle.reason = reason;

      this.registry.delete(id);
      this.catalog.delete(id);
      this.inventory.delete(id);

      this.#audit("DELIVERY_UNREGISTERED", id, { reason });
      this.#emit("knowledge.delivery.unregistered", { id, reason });

      return true;
    });
  }

  getDelivery(deliveryId) {
    return this.#clone(this.#requireDelivery(deliveryId));
  }

  listDeliveries(filter = {}) {
    return Array.from(this.registry.values())
      .filter((delivery) => this.#matchesFilter(delivery, filter))
      .map((delivery) => this.#clone(delivery));
  }

  searchDeliveries(query = {}) {
    const normalizedQuery = this.#clone(query);

    return this.listDeliveries().filter((delivery) => {
      if (normalizedQuery.text) {
        const text = String(normalizedQuery.text).toLowerCase();
        const haystack = [
          delivery.id,
          delivery.name,
          delivery.description,
          delivery.domain,
          delivery.category,
          delivery.classification,
          delivery.scope,
          delivery.context?.name
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(text)) return false;
      }

      return this.#matchesFilter(delivery, normalizedQuery);
    });
  }

  queryDeliveries(predicate) {
    if (typeof predicate !== "function") {
      throw new TypeError("predicate must be a function");
    }

    return this.listDeliveries().filter(predicate);
  }

  registerPolicy(policy = {}) {
    const normalized = this.#normalizeEntity(policy, "policy");
    this.policies.set(normalized.id, normalized);
    this.#audit("DELIVERY_POLICY_REGISTERED", normalized.id, normalized);
    this.#emit("knowledge.delivery.policy.registered", normalized);
    return this.#clone(normalized);
  }

  registerRule(rule = {}) {
    const normalized = this.#normalizeEntity(rule, "rule");
    this.rules.set(normalized.id, normalized);
    this.#audit("DELIVERY_RULE_REGISTERED", normalized.id, normalized);
    this.#emit("knowledge.delivery.rule.registered", normalized);
    return this.#clone(normalized);
  }

  registerDomain(domain = {}) {
    return this.#registerDictionaryEntity(this.domains, domain, "domain");
  }

  registerCategory(category = {}) {
    return this.#registerDictionaryEntity(this.categories, category, "category");
  }

  registerClassification(classification = {}) {
    return this.#registerDictionaryEntity(this.classifications, classification, "classification");
  }

  registerTaxonomyNode(node = {}) {
    return this.#registerDictionaryEntity(this.taxonomy, node, "taxonomy");
  }

  registerLevel(level = {}) {
    return this.#registerDictionaryEntity(this.levels, level, "level");
  }

  registerSource(source = {}) {
    return this.#registerDictionaryEntity(this.sources, source, "source");
  }

  registerDestination(destination = {}) {
    return this.#registerDictionaryEntity(this.destinations, destination, "destination");
  }

  registerChannel(channel = {}) {
    return this.#registerDictionaryEntity(this.channels, channel, "channel");
  }

  registerEndpoint(endpoint = {}) {
    return this.#registerDictionaryEntity(this.endpoints, endpoint, "endpoint");
  }

  registerRecipient(recipient = {}) {
    return this.#registerDictionaryEntity(this.recipients, recipient, "recipient");
  }

  registerTarget(target = {}) {
    return this.#registerDictionaryEntity(this.targets, target, "target");
  }

  registerFormat(format = {}) {
    return this.#registerDictionaryEntity(this.formats, format, "format");
  }

  createSession(session = {}) {
    const normalized = this.#normalizeEntity(session, "session");
    normalized.status = "OPEN";
    normalized.openedAt = this.#now();
    normalized.tenantId = this.tenantId;
    normalized.executionContext = this.#clone(this.executionContext);
    normalized.decisionContext = this.#clone(this.decisionContext);

    this.sessions.set(normalized.id, normalized);
    this.#audit("DELIVERY_SESSION_OPENED", normalized.id, normalized);
    this.#emit("knowledge.delivery.session.opened", normalized);

    return this.#clone(normalized);
  }

  closeSession(sessionId, status = "CLOSED") {
    const id = this.#assertString(sessionId, "sessionId");
    const session = this.sessions.get(id);

    if (!session) {
      throw new Error(`Delivery session not found: ${id}`);
    }

    session.status = status;
    session.closedAt = this.#now();

    this.#audit("DELIVERY_SESSION_CLOSED", id, { status });
    this.#emit("knowledge.delivery.session.closed", this.#clone(session));

    return this.#clone(session);
  }

  validateDelivery(deliveryId) {
    const delivery = this.#requireDelivery(deliveryId);
    const errors = [];

    if (!delivery.name) errors.push("Delivery name is required");
    if (!delivery.scope) errors.push("Delivery scope is required");
    if (!delivery.mode) errors.push("Delivery mode is required");
    if (!Array.isArray(delivery.targets)) errors.push("Delivery targets must be an array");
    if (!Array.isArray(delivery.recipients)) errors.push("Delivery recipients must be an array");
    if (!Array.isArray(delivery.channels)) errors.push("Delivery channels must be an array");
    if (!delivery.format) errors.push("Delivery format is required");

    const result = {
      deliveryId: delivery.id,
      valid: errors.length === 0,
      errors,
      validatedAt: this.#now()
    };

    delivery.validation = result;
    delivery.lifecycle.status = result.valid ? "VALIDATED" : "VALIDATION_FAILED";

    if (result.valid) this.metrics.validatedDeliveries += 1;

    this.#touchMetrics();
    this.#audit("DELIVERY_VALIDATED", delivery.id, result);
    this.#emit("knowledge.delivery.validated", result);

    return this.#clone(result);
  }

  verifyDelivery(deliveryId) {
    const delivery = this.#requireDelivery(deliveryId);

    const compatibility = this.checkCompatibility(delivery.id);
    const consistency = this.checkConsistency(delivery.id);
    const integrity = this.checkIntegrity(delivery.id);

    const verified = compatibility.compatible && consistency.consistent && integrity.intact;

    const result = {
      deliveryId: delivery.id,
      verified,
      compatibility,
      consistency,
      integrity,
      verifiedAt: this.#now()
    };

    delivery.verification = result;
    delivery.lifecycle.status = verified ? "VERIFIED" : "VERIFICATION_FAILED";

    if (verified) this.metrics.verifiedDeliveries += 1;

    this.#touchMetrics();
    this.#audit("DELIVERY_VERIFIED", delivery.id, result);
    this.#emit("knowledge.delivery.verified", result);

    return this.#clone(result);
  }

  checkCompatibility(deliveryId) {
    const delivery = this.#requireDelivery(deliveryId);
    const issues = [];

    delivery.channels.forEach((channelId) => {
      if (!this.channels.has(channelId)) issues.push(`Unknown channel: ${channelId}`);
    });

    delivery.endpoints.forEach((endpointId) => {
      if (!this.endpoints.has(endpointId)) issues.push(`Unknown endpoint: ${endpointId}`);
    });

    if (delivery.format && !this.formats.has(delivery.format)) {
      issues.push(`Unknown format: ${delivery.format}`);
    }

    return {
      deliveryId: delivery.id,
      compatible: issues.length === 0,
      issues,
      checkedAt: this.#now()
    };
  }

  checkConsistency(deliveryId) {
    const delivery = this.#requireDelivery(deliveryId);
    const issues = [];

    if (delivery.scheduling?.enabled && !delivery.scheduling?.strategy) {
      issues.push("Scheduling enabled without strategy");
    }

    if (delivery.ordering?.enabled && !delivery.ordering?.strategy) {
      issues.push("Ordering enabled without strategy");
    }

    if (delivery.dependencies?.length) {
      delivery.dependencies.forEach((dependencyId) => {
        if (!this.registry.has(dependencyId)) {
          issues.push(`Missing dependency delivery: ${dependencyId}`);
        }
      });
    }

    return {
      deliveryId: delivery.id,
      consistent: issues.length === 0,
      issues,
      checkedAt: this.#now()
    };
  }

  checkIntegrity(deliveryId) {
    const delivery = this.#requireDelivery(deliveryId);
    const fingerprint = this.#fingerprint(delivery);

    return {
      deliveryId: delivery.id,
      intact: delivery.integrity?.fingerprint
        ? delivery.integrity.fingerprint === fingerprint
        : true,
      fingerprint,
      checkedAt: this.#now()
    };
  }

  sealIntegrity(deliveryId) {
    const delivery = this.#requireDelivery(deliveryId);
    delivery.integrity = {
      fingerprint: this.#fingerprint(delivery),
      sealedAt: this.#now(),
      algorithm: "stable-json-checksum"
    };

    this.#audit("DELIVERY_INTEGRITY_SEALED", delivery.id, delivery.integrity);
    this.#emit("knowledge.delivery.integrity.sealed", delivery.integrity);

    return this.#clone(delivery.integrity);
  }

  scheduleDelivery(deliveryId, schedule = {}) {
    const delivery = this.#requireDelivery(deliveryId);

    delivery.scheduling = {
      enabled: true,
      strategy: schedule.strategy || "MANUAL",
      scheduledAt: schedule.scheduledAt || this.#now(),
      timezone: schedule.timezone || "UTC",
      window: schedule.window || null,
      constraints: schedule.constraints || {},
      metadata: schedule.metadata || {}
    };

    delivery.lifecycle.status = "SCHEDULED";
    this.metrics.scheduledDeliveries += 1;

    this.#touchMetrics();
    this.#audit("DELIVERY_SCHEDULED", delivery.id, delivery.scheduling);
    this.#emit("knowledge.delivery.scheduled", this.#clone(delivery.scheduling));

    return this.#clone(delivery.scheduling);
  }

  markDispatched(deliveryId, dispatchMetadata = {}) {
    return this.#markStatus(deliveryId, "DISPATCHED", "dispatchedDeliveries", {
      dispatch: {
        dispatchedAt: this.#now(),
        ...dispatchMetadata
      }
    });
  }

  markAcknowledged(deliveryId, acknowledgementMetadata = {}) {
    return this.#markStatus(deliveryId, "ACKNOWLEDGED", "acknowledgedDeliveries", {
      acknowledgement: {
        acknowledgedAt: this.#now(),
        ...acknowledgementMetadata
      }
    });
  }

  markConfirmed(deliveryId, confirmationMetadata = {}) {
    return this.#markStatus(deliveryId, "CONFIRMED", "confirmedDeliveries", {
      confirmation: {
        confirmedAt: this.#now(),
        ...confirmationMetadata
      }
    });
  }

  markReceived(deliveryId, receiptMetadata = {}) {
    return this.#markStatus(deliveryId, "RECEIVED", null, {
      receipt: {
        receivedAt: this.#now(),
        ...receiptMetadata
      }
    });
  }

  markFailed(deliveryId, failureMetadata = {}) {
    return this.#markStatus(deliveryId, "FAILED", "failedDeliveries", {
      failure: {
        failedAt: this.#now(),
        ...failureMetadata
      }
    });
  }

  registerRetry(deliveryId, retryMetadata = {}) {
    const delivery = this.#requireDelivery(deliveryId);

    delivery.retry = {
      attempts: (delivery.retry?.attempts || 0) + 1,
      lastRetryAt: this.#now(),
      strategy: retryMetadata.strategy || "STANDARD",
      reason: retryMetadata.reason || "UNSPECIFIED",
      metadata: retryMetadata.metadata || {}
    };

    delivery.lifecycle.status = "RETRY_REGISTERED";
    this.metrics.retriedDeliveries += 1;

    this.#touchMetrics();
    this.#audit("DELIVERY_RETRY_REGISTERED", delivery.id, delivery.retry);
    this.#emit("knowledge.delivery.retry.registered", this.#clone(delivery.retry));

    return this.#clone(delivery.retry);
  }

  registerRollback(deliveryId, rollbackMetadata = {}) {
    const delivery = this.#requireDelivery(deliveryId);

    delivery.rollback = {
      rollbackAt: this.#now(),
      reason: rollbackMetadata.reason || "UNSPECIFIED",
      scope: rollbackMetadata.scope || "DELIVERY_METADATA",
      metadata: rollbackMetadata.metadata || {}
    };

    delivery.lifecycle.status = "ROLLBACK_REGISTERED";
    this.metrics.rolledBackDeliveries += 1;

    this.#touchMetrics();
    this.#audit("DELIVERY_ROLLBACK_REGISTERED", delivery.id, delivery.rollback);
    this.#emit("knowledge.delivery.rollback.registered", this.#clone(delivery.rollback));

    return this.#clone(delivery.rollback);
  }

  exportDelivery(deliveryId) {
    const delivery = this.#requireDelivery(deliveryId);

    const payload = {
      exportedAt: this.#now(),
      manager: this.managerName,
      managerVersion: this.managerVersion,
      tenantId: this.tenantId,
      delivery: this.#clone(delivery)
    };

    this.metrics.exportedDeliveries += 1;
    this.#touchMetrics();
    this.#audit("DELIVERY_EXPORTED", delivery.id, { exportedAt: payload.exportedAt });
    this.#emit("knowledge.delivery.exported", payload);

    return payload;
  }

  importDelivery(payload = {}) {
    if (!payload.delivery) {
      throw new Error("Invalid delivery import payload");
    }

    const imported = this.#normalizeDelivery(payload.delivery, true);
    imported.lifecycle.importedAt = this.#now();
    imported.lifecycle.status = "IMPORTED";

    this.registry.set(imported.id, imported);
    this.catalog.set(imported.id, this.#catalogEntry(imported));
    this.inventory.set(imported.id, this.#inventoryEntry(imported));

    this.metrics.importedDeliveries += 1;
    this.#touchMetrics();
    this.#audit("DELIVERY_IMPORTED", imported.id, { importedAt: imported.lifecycle.importedAt });
    this.#emit("knowledge.delivery.imported", imported);

    return this.getDelivery(imported.id);
  }

  getCatalog() {
    return Array.from(this.catalog.values()).map((entry) => this.#clone(entry));
  }

  getInventory() {
    return Array.from(this.inventory.values()).map((entry) => this.#clone(entry));
  }

  getMetrics() {
    return this.#clone(this.metrics);
  }

  getStatistics() {
    const deliveries = Array.from(this.registry.values());

    return {
      tenantId: this.tenantId,
      totalDeliveries: deliveries.length,
      byStatus: this.#groupCount(deliveries, (item) => item.lifecycle.status),
      byDomain: this.#groupCount(deliveries, (item) => item.domain),
      byCategory: this.#groupCount(deliveries, (item) => item.category),
      byClassification: this.#groupCount(deliveries, (item) => item.classification),
      byMode: this.#groupCount(deliveries, (item) => item.mode),
      byFormat: this.#groupCount(deliveries, (item) => item.format),
      generatedAt: this.#now()
    };
  }

  getReport() {
    return {
      manager: this.managerName,
      managerVersion: this.managerVersion,
      tenantId: this.tenantId,
      health: this.getHealthMetadata(),
      metrics: this.getMetrics(),
      statistics: this.getStatistics(),
      catalogSize: this.catalog.size,
      inventorySize: this.inventory.size,
      auditEvents: this.auditTrail.length,
      generatedAt: this.#now()
    };
  }

  getTrendMetadata() {
    return {
      tenantId: this.tenantId,
      metricsSnapshot: this.getMetrics(),
      statusDistribution: this.getStatistics().byStatus,
      capturedAt: this.#now()
    };
  }

  getMonitoringMetadata() {
    return {
      tenantId: this.tenantId,
      activeSessions: Array.from(this.sessions.values()).filter((s) => s.status === "OPEN").length,
      registeredDeliveries: this.registry.size,
      policies: this.policies.size,
      rules: this.rules.size,
      channels: this.channels.size,
      endpoints: this.endpoints.size,
      lastMutationAt: this.lockState.lastMutationAt,
      capturedAt: this.#now()
    };
  }

  getHealthMetadata() {
    return {
      manager: this.managerName,
      managerVersion: this.managerVersion,
      tenantId: this.tenantId,
      status: "HEALTHY",
      registrySize: this.registry.size,
      catalogSize: this.catalog.size,
      inventorySize: this.inventory.size,
      activeMutations: this.lockState.activeMutations,
      timestamp: this.#now()
    };
  }

  getAuditTrail(filter = {}) {
    return this.auditTrail
      .filter((entry) => this.#matchesFilter(entry, filter))
      .map((entry) => this.#clone(entry));
  }

  getSDK() {
    return Object.freeze({
      registerDelivery: this.registerDelivery.bind(this),
      updateDelivery: this.updateDelivery.bind(this),
      getDelivery: this.getDelivery.bind(this),
      listDeliveries: this.listDeliveries.bind(this),
      searchDeliveries: this.searchDeliveries.bind(this),
      queryDeliveries: this.queryDeliveries.bind(this),
      validateDelivery: this.validateDelivery.bind(this),
      verifyDelivery: this.verifyDelivery.bind(this),
      checkCompatibility: this.checkCompatibility.bind(this),
      checkConsistency: this.checkConsistency.bind(this),
      checkIntegrity: this.checkIntegrity.bind(this),
      scheduleDelivery: this.scheduleDelivery.bind(this),
      markDispatched: this.markDispatched.bind(this),
      markAcknowledged: this.markAcknowledged.bind(this),
      markConfirmed: this.markConfirmed.bind(this),
      markReceived: this.markReceived.bind(this),
      markFailed: this.markFailed.bind(this),
      registerRetry: this.registerRetry.bind(this),
      registerRollback: this.registerRollback.bind(this),
      exportDelivery: this.exportDelivery.bind(this),
      importDelivery: this.importDelivery.bind(this),
      getCatalog: this.getCatalog.bind(this),
      getInventory: this.getInventory.bind(this),
      getMetrics: this.getMetrics.bind(this),
      getStatistics: this.getStatistics.bind(this),
      getReport: this.getReport.bind(this),
      getHealthMetadata: this.getHealthMetadata.bind(this)
    });
  }

  serialize() {
    return JSON.stringify({
      manager: this.managerName,
      managerVersion: this.managerVersion,
      tenantId: this.tenantId,
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      registry: Array.from(this.registry.entries()),
      policies: Array.from(this.policies.entries()),
      rules: Array.from(this.rules.entries()),
      domains: Array.from(this.domains.entries()),
      categories: Array.from(this.categories.entries()),
      classifications: Array.from(this.classifications.entries()),
      taxonomy: Array.from(this.taxonomy.entries()),
      levels: Array.from(this.levels.entries()),
      sessions: Array.from(this.sessions.entries()),
      sources: Array.from(this.sources.entries()),
      destinations: Array.from(this.destinations.entries()),
      channels: Array.from(this.channels.entries()),
      endpoints: Array.from(this.endpoints.entries()),
      recipients: Array.from(this.recipients.entries()),
      targets: Array.from(this.targets.entries()),
      formats: Array.from(this.formats.entries()),
      catalog: Array.from(this.catalog.entries()),
      inventory: Array.from(this.inventory.entries()),
      metrics: this.metrics,
      auditTrail: this.auditTrail,
      serializedAt: this.#now()
    });
  }

  static deserialize(serialized, dependencies = {}) {
    const data = typeof serialized === "string" ? JSON.parse(serialized) : serialized;

    const manager = new AIKnowledgeDeliveryManager({
      ...dependencies,
      tenantId: data.tenantId,
      executionContext: data.executionContext,
      decisionContext: data.decisionContext
    });

    [
      "registry",
      "policies",
      "rules",
      "domains",
      "categories",
      "classifications",
      "taxonomy",
      "levels",
      "sessions",
      "sources",
      "destinations",
      "channels",
      "endpoints",
      "recipients",
      "targets",
      "formats",
      "catalog",
      "inventory"
    ].forEach((key) => {
      manager[key] = new Map(data[key] || []);
    });

    manager.metrics = data.metrics || manager.metrics;
    manager.auditTrail = data.auditTrail || [];

    return manager;
  }

  #normalizeDelivery(input, allowExisting = false) {
    const now = this.#now();

    const delivery = {
      id: input.id || this.#generateId("delivery"),
      tenantId: input.tenantId || this.tenantId,
      name: input.name || input.id || "Knowledge Delivery",
      description: input.description || "",
      domain: input.domain || "default",
      category: input.category || "general",
      classification: input.classification || "internal",
      taxonomy: input.taxonomy || [],
      level: input.level || "standard",
      scope: input.scope || "knowledge-delivery",
      context: input.context || {},
      sessionId: input.sessionId || null,
      source: input.source || null,
      destination: input.destination || null,
      channels: Array.isArray(input.channels) ? input.channels : [],
      endpoints: Array.isArray(input.endpoints) ? input.endpoints : [],
      recipients: Array.isArray(input.recipients) ? input.recipients : [],
      targets: Array.isArray(input.targets) ? input.targets : [],
      mode: input.mode || "CONTROLLED",
      queueMetadata: input.queueMetadata || {},
      dispatch: input.dispatch || {},
      acknowledgement: input.acknowledgement || {},
      confirmation: input.confirmation || {},
      receipt: input.receipt || {},
      statusMetadata: input.statusMetadata || {},
      attempts: input.attempts || {},
      scheduling: input.scheduling || { enabled: false },
      ordering: input.ordering || { enabled: false },
      dependencies: Array.isArray(input.dependencies) ? input.dependencies : [],
      packaging: input.packaging || {},
      serialization: input.serialization || {},
      format: input.format || "json",
      validation: input.validation || null,
      verification: input.verification || null,
      compatibility: input.compatibility || null,
      consistency: input.consistency || null,
      integrity: input.integrity || {},
      health: input.health || {},
      error: input.error || null,
      failure: input.failure || null,
      retry: input.retry || null,
      rollback: input.rollback || null,
      audit: input.audit || {},
      metadata: input.metadata || {},
      policies: Array.isArray(input.policies) ? input.policies : [],
      rules: Array.isArray(input.rules) ? input.rules : [],
      lifecycle: {
        status: input.lifecycle?.status || "DRAFT",
        createdAt: input.lifecycle?.createdAt || now,
        updatedAt: input.lifecycle?.updatedAt || now,
        registeredAt: input.lifecycle?.registeredAt || null,
        importedAt: input.lifecycle?.importedAt || null,
        unregisteredAt: input.lifecycle?.unregisteredAt || null,
        reason: input.lifecycle?.reason || null
      },
      versioning: {
        version: input.versioning?.version || "1.0.0",
        revision: input.versioning?.revision || 0,
        previousVersion: input.versioning?.previousVersion || null,
        updatedAt: input.versioning?.updatedAt || now
      }
    };

    if (!allowExisting && this.registry.has(delivery.id)) {
      throw new Error(`Delivery already exists: ${delivery.id}`);
    }

    return delivery;
  }

  #normalizeEntity(input, type) {
    const now = this.#now();

    return {
      id: input.id || this.#generateId(type),
      tenantId: input.tenantId || this.tenantId,
      name: input.name || input.id || type,
      description: input.description || "",
      enabled: input.enabled !== false,
      metadata: input.metadata || {},
      createdAt: input.createdAt || now,
      updatedAt: now,
      version: input.version || "1.0.0"
    };
  }

  #registerDictionaryEntity(store, entity, type) {
    const normalized = this.#normalizeEntity(entity, type);
    store.set(normalized.id, normalized);
    this.#audit(`DELIVERY_${type.toUpperCase()}_REGISTERED`, normalized.id, normalized);
    this.#emit(`knowledge.delivery.${type}.registered`, normalized);
    return this.#clone(normalized);
  }

  #markStatus(deliveryId, status, metricKey, metadataPatch) {
    const delivery = this.#requireDelivery(deliveryId);

    delivery.lifecycle.status = status;
    delivery.statusMetadata = {
      status,
      updatedAt: this.#now()
    };

    Object.assign(delivery, metadataPatch);

    if (metricKey) this.metrics[metricKey] += 1;

    this.#touchMetrics();
    this.#audit(`DELIVERY_${status}`, delivery.id, metadataPatch);
    this.#emit(`knowledge.delivery.${status.toLowerCase()}`, this.#clone(delivery));

    return this.getDelivery(delivery.id);
  }

  #catalogEntry(delivery) {
    return {
      id: delivery.id,
      name: delivery.name,
      domain: delivery.domain,
      category: delivery.category,
      classification: delivery.classification,
      level: delivery.level,
      mode: delivery.mode,
      format: delivery.format,
      version: delivery.versioning.version,
      status: delivery.lifecycle.status,
      updatedAt: delivery.lifecycle.updatedAt
    };
  }

  #inventoryEntry(delivery) {
    return {
      id: delivery.id,
      tenantId: delivery.tenantId,
      source: delivery.source,
      destination: delivery.destination,
      channels: delivery.channels,
      endpoints: delivery.endpoints,
      recipients: delivery.recipients,
      targets: delivery.targets,
      dependencies: delivery.dependencies,
      status: delivery.lifecycle.status,
      registeredAt: delivery.lifecycle.registeredAt,
      updatedAt: delivery.lifecycle.updatedAt
    };
  }

  #requireDelivery(deliveryId) {
    const id = this.#assertString(deliveryId, "deliveryId");
    const delivery = this.registry.get(id);

    if (!delivery) {
      throw new Error(`Delivery not found: ${id}`);
    }

    return delivery;
  }

  #matchesFilter(item, filter = {}) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null || key === "text") return true;
      if (Array.isArray(value)) return value.includes(item[key]);
      return item[key] === value;
    });
  }

  #runHooks(name, payload) {
    [
      this.governanceHooks?.[name],
      this.complianceHooks?.[name],
      this.securityHooks?.[name],
      this.privacyHooks?.[name]
    ]
      .filter((hook) => typeof hook === "function")
      .forEach((hook) => hook(this.#clone(payload)));
  }

  #audit(action, subjectId, details = {}) {
    this.auditTrail.push({
      id: this.#generateId("audit"),
      tenantId: this.tenantId,
      action,
      subjectId,
      details: this.#clone(details),
      executionContext: this.#clone(this.executionContext),
      decisionContext: this.#clone(this.decisionContext),
      timestamp: this.#now()
    });
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, this.#clone(payload));
    }
  }

  #mutation(callback) {
    this.lockState.activeMutations += 1;

    try {
      return callback();
    } finally {
      this.lockState.activeMutations -= 1;
      this.lockState.lastMutationAt = this.#now();
    }
  }

  #touchMetrics() {
    this.metrics.lastUpdatedAt = this.#now();
  }

  #nextVersion(versioning = {}) {
    const revision = Number(versioning.revision || 0) + 1;

    return {
      version: versioning.version || "1.0.0",
      revision,
      previousVersion: versioning.version || null,
      updatedAt: this.#now()
    };
  }

  #groupCount(items, selector) {
    return items.reduce((acc, item) => {
      const key = selector(item) || "undefined";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  #fingerprint(value) {
    const stable = this.#stableStringify({
      ...value,
      integrity: undefined,
      validation: undefined,
      verification: undefined
    });

    let hash = 0;

    for (let i = 0; i < stable.length; i += 1) {
      hash = (hash << 5) - hash + stable.charCodeAt(i);
      hash |= 0;
    }

    return `chk_${Math.abs(hash)}`;
  }

  #stableStringify(value) {
    if (value === null || typeof value !== "object") {
      return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
      return `[${value.map((item) => this.#stableStringify(item)).join(",")}]`;
    }

    return `{${Object.keys(value)
      .sort()
      .filter((key) => value[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${this.#stableStringify(value[key])}`)
      .join(",")}}`;
  }

  #deepMerge(target, source) {
    const output = this.#clone(target);

    Object.entries(source || {}).forEach(([key, value]) => {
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
        output[key] = this.#clone(value);
      }
    });

    return output;
  }

  #assertString(value, fieldName) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(`${fieldName} must be a non-empty string`);
    }

    return value.trim();
  }

  #generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }
}