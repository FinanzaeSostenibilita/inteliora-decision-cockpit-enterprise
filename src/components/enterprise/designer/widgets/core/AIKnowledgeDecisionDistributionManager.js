/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionDistributionManager.js
 *
 * Technical responsibility:
 * Controlled technical distribution of already published decision-support outputs.
 */

class AIKnowledgeDecisionDistributionManager {
  constructor({
    tenantId,
    registry,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID()
  } = {}) {
    if (!tenantId) throw new Error("tenantId is required");

    this.tenantId = tenantId;
    this.registry = registry;
    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.records = new Map();
    this.contexts = new Map();
    this.profiles = new Map();
    this.policies = new Map();
    this.endpoints = new Map();
    this.targets = new Map();
    this.routes = new Map();
    this.queues = new Map();
    this.batches = new Map();
    this.jobs = new Map();
    this.history = [];
    this.metrics = {
      recordsCreated: 0,
      jobsCreated: 0,
      jobsQueued: 0,
      jobsCompleted: 0,
      jobsFailed: 0,
      batchesCreated: 0,
      routesCreated: 0
    };

    this.locked = false;
  }

  async withLock(operation) {
    while (this.locked) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }

    this.locked = true;
    try {
      return await operation();
    } finally {
      this.locked = false;
    }
  }

  now() {
    return this.clock().toISOString();
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  freeze(value) {
    if (value && typeof value === "object") {
      Object.freeze(value);
      Object.values(value).forEach(item => this.freeze(item));
    }
    return value;
  }

  createImmutableEntity(payload) {
    return this.freeze(this.clone(payload));
  }

  assertPublicationReference(publicationRecordRef) {
    if (!publicationRecordRef?.id) {
      throw new Error("publicationRecordRef is required");
    }
  }

  assertReferences(references = {}) {
    this.assertPublicationReference(references.publicationRecordRef);

    const allowed = [
      "knowledgeObjectRefs",
      "decisionSupportOutputRefs",
      "traceRecordRefs",
      "explainabilityRecordRefs",
      "feedbackRecordRefs",
      "reviewRecordRefs",
      "approvalRecordRefs",
      "publicationRecordRef"
    ];

    Object.keys(references).forEach(key => {
      if (!allowed.includes(key)) {
        throw new Error(`Unsupported reference type: ${key}`);
      }
    });
  }

  async emit(eventType, payload) {
    const event = this.createImmutableEntity({
      id: this.idGenerator(),
      tenantId: this.tenantId,
      type: eventType,
      timestamp: this.now(),
      payload
    });

    this.history.push(event);

    if (this.eventBus?.publish) {
      await this.eventBus.publish(eventType, event);
    }

    return event;
  }

  async runHooks(stage, payload) {
    const hookPayload = this.createImmutableEntity({
      tenantId: this.tenantId,
      stage,
      timestamp: this.now(),
      payload
    });

    if (this.securityHook) await this.securityHook(hookPayload);
    if (this.privacyHook) await this.privacyHook(hookPayload);
    if (this.complianceHook) await this.complianceHook(hookPayload);
    if (this.governanceHook) await this.governanceHook(hookPayload);
    if (this.auditHook) await this.auditHook(hookPayload);
  }

  async registerDistributionProfile(profile) {
    return this.withLock(async () => {
      const entity = this.createImmutableEntity({
        id: profile.id || this.idGenerator(),
        tenantId: this.tenantId,
        name: profile.name,
        version: profile.version || "1.0.0",
        metadata: profile.metadata || {},
        createdAt: this.now(),
        state: "ACTIVE"
      });

      this.profiles.set(entity.id, entity);
      await this.emit("knowledge.distribution.profile.registered", { profileId: entity.id });
      return entity;
    });
  }

  async registerDistributionPolicy(policy) {
    return this.withLock(async () => {
      const entity = this.createImmutableEntity({
        id: policy.id || this.idGenerator(),
        tenantId: this.tenantId,
        name: policy.name,
        version: policy.version || "1.0.0",
        controls: policy.controls || {},
        metadata: policy.metadata || {},
        createdAt: this.now(),
        state: "ACTIVE"
      });

      this.policies.set(entity.id, entity);
      await this.emit("knowledge.distribution.policy.registered", { policyId: entity.id });
      return entity;
    });
  }

  async registerDistributionEndpoint(endpoint) {
    return this.withLock(async () => {
      const entity = this.createImmutableEntity({
        id: endpoint.id || this.idGenerator(),
        tenantId: this.tenantId,
        name: endpoint.name,
        type: endpoint.type,
        technicalDescriptor: endpoint.technicalDescriptor || {},
        metadata: endpoint.metadata || {},
        createdAt: this.now(),
        state: "AVAILABLE"
      });

      this.endpoints.set(entity.id, entity);
      await this.emit("knowledge.distribution.endpoint.registered", { endpointId: entity.id });
      return entity;
    });
  }

  async registerDistributionTarget(target) {
    return this.withLock(async () => {
      const entity = this.createImmutableEntity({
        id: target.id || this.idGenerator(),
        tenantId: this.tenantId,
        name: target.name,
        endpointId: target.endpointId,
        metadata: target.metadata || {},
        createdAt: this.now(),
        state: "ACTIVE"
      });

      if (!this.endpoints.has(entity.endpointId)) {
        throw new Error("Referenced endpoint does not exist");
      }

      this.targets.set(entity.id, entity);
      await this.emit("knowledge.distribution.target.registered", { targetId: entity.id });
      return entity;
    });
  }

  async createDistributionRoute(route) {
    return this.withLock(async () => {
      if (!this.profiles.has(route.profileId)) throw new Error("profileId not registered");
      if (!this.policies.has(route.policyId)) throw new Error("policyId not registered");

      route.targetIds.forEach(targetId => {
        if (!this.targets.has(targetId)) throw new Error(`targetId not registered: ${targetId}`);
      });

      const entity = this.createImmutableEntity({
        id: route.id || this.idGenerator(),
        tenantId: this.tenantId,
        profileId: route.profileId,
        policyId: route.policyId,
        targetIds: route.targetIds,
        metadata: route.metadata || {},
        createdAt: this.now(),
        state: "ACTIVE"
      });

      this.routes.set(entity.id, entity);
      this.metrics.routesCreated += 1;

      await this.emit("knowledge.distribution.route.created", { routeId: entity.id });
      return entity;
    });
  }

  async createDistributionContext(context) {
    return this.withLock(async () => {
      this.assertReferences(context.references);

      const entity = this.createImmutableEntity({
        id: context.id || this.idGenerator(),
        tenantId: this.tenantId,
        routeId: context.routeId,
        references: context.references,
        metadata: context.metadata || {},
        createdAt: this.now(),
        state: "READY"
      });

      if (!this.routes.has(entity.routeId)) throw new Error("routeId not registered");

      this.contexts.set(entity.id, entity);
      await this.emit("knowledge.distribution.context.created", { contextId: entity.id });
      return entity;
    });
  }

  async createDistributionRecord({ contextId, metadata = {} }) {
    return this.withLock(async () => {
      const context = this.contexts.get(contextId);
      if (!context) throw new Error("Distribution context not found");

      await this.runHooks("BEFORE_DISTRIBUTION_RECORD_CREATE", { contextId });

      const entity = this.createImmutableEntity({
        id: this.idGenerator(),
        tenantId: this.tenantId,
        contextId,
        routeId: context.routeId,
        references: context.references,
        metadata,
        state: "CREATED",
        lifecycle: {
          createdAt: this.now(),
          queuedAt: null,
          distributedAt: null,
          failedAt: null
        },
        version: "1.0.0"
      });

      this.records.set(entity.id, entity);
      this.metrics.recordsCreated += 1;

      await this.runHooks("AFTER_DISTRIBUTION_RECORD_CREATE", { recordId: entity.id });
      await this.emit("knowledge.distribution.record.created", { recordId: entity.id });

      return entity;
    });
  }

  async createDistributionQueue(queue = {}) {
    return this.withLock(async () => {
      const entity = this.createImmutableEntity({
        id: queue.id || this.idGenerator(),
        tenantId: this.tenantId,
        name: queue.name || "default-distribution-queue",
        jobIds: [],
        metadata: queue.metadata || {},
        createdAt: this.now(),
        state: "OPEN"
      });

      this.queues.set(entity.id, entity);
      await this.emit("knowledge.distribution.queue.created", { queueId: entity.id });
      return entity;
    });
  }

  async createDistributionJob({ recordId, targetId, queueId, metadata = {} }) {
    return this.withLock(async () => {
      if (!this.records.has(recordId)) throw new Error("Distribution record not found");
      if (!this.targets.has(targetId)) throw new Error("Distribution target not found");
      if (!this.queues.has(queueId)) throw new Error("Distribution queue not found");

      const entity = this.createImmutableEntity({
        id: this.idGenerator(),
        tenantId: this.tenantId,
        recordId,
        targetId,
        queueId,
        metadata,
        state: "QUEUED",
        createdAt: this.now(),
        attempts: 0
      });

      const queue = this.queues.get(queueId);
      const updatedQueue = this.createImmutableEntity({
        ...queue,
        jobIds: [...queue.jobIds, entity.id],
        updatedAt: this.now()
      });

      this.jobs.set(entity.id, entity);
      this.queues.set(queueId, updatedQueue);

      this.metrics.jobsCreated += 1;
      this.metrics.jobsQueued += 1;

      await this.emit("knowledge.distribution.job.queued", {
        jobId: entity.id,
        recordId,
        targetId,
        queueId
      });

      return entity;
    });
  }

  async createDistributionBatch({ recordIds, queueId, metadata = {} }) {
    return this.withLock(async () => {
      if (!this.queues.has(queueId)) throw new Error("Distribution queue not found");

      recordIds.forEach(recordId => {
        if (!this.records.has(recordId)) throw new Error(`Distribution record not found: ${recordId}`);
      });

      const entity = this.createImmutableEntity({
        id: this.idGenerator(),
        tenantId: this.tenantId,
        recordIds,
        queueId,
        metadata,
        state: "CREATED",
        createdAt: this.now()
      });

      this.batches.set(entity.id, entity);
      this.metrics.batchesCreated += 1;

      await this.emit("knowledge.distribution.batch.created", { batchId: entity.id });
      return entity;
    });
  }

  async markJobCompleted(jobId, deliveryMetadata = {}) {
    return this.withLock(async () => {
      const job = this.jobs.get(jobId);
      if (!job) throw new Error("Distribution job not found");

      const updated = this.createImmutableEntity({
        ...job,
        state: "COMPLETED",
        completedAt: this.now(),
        deliveryMetadata
      });

      this.jobs.set(jobId, updated);
      this.metrics.jobsCompleted += 1;

      await this.runHooks("AFTER_DISTRIBUTION_JOB_COMPLETED", { jobId });
      await this.emit("knowledge.distribution.job.completed", { jobId });

      return updated;
    });
  }

  async markJobFailed(jobId, failure = {}) {
    return this.withLock(async () => {
      const job = this.jobs.get(jobId);
      if (!job) throw new Error("Distribution job not found");

      const updated = this.createImmutableEntity({
        ...job,
        state: "FAILED",
        failedAt: this.now(),
        failure: {
          code: failure.code || "DISTRIBUTION_FAILURE",
          reason: failure.reason || "Unspecified technical distribution failure"
        },
        attempts: job.attempts + 1
      });

      this.jobs.set(jobId, updated);
      this.metrics.jobsFailed += 1;

      await this.runHooks("AFTER_DISTRIBUTION_JOB_FAILED", { jobId });
      await this.emit("knowledge.distribution.job.failed", { jobId });

      return updated;
    });
  }

  getDistributionRecord(recordId) {
    const record = this.records.get(recordId);
    return record ? this.clone(record) : null;
  }

  getDistributionJob(jobId) {
    const job = this.jobs.get(jobId);
    return job ? this.clone(job) : null;
  }

  getMetrics() {
    return this.clone(this.metrics);
  }

  getHistory() {
    return this.clone(this.history);
  }

  serialize() {
    return this.clone({
      tenantId: this.tenantId,
      records: [...this.records.values()],
      contexts: [...this.contexts.values()],
      profiles: [...this.profiles.values()],
      policies: [...this.policies.values()],
      endpoints: [...this.endpoints.values()],
      targets: [...this.targets.values()],
      routes: [...this.routes.values()],
      queues: [...this.queues.values()],
      batches: [...this.batches.values()],
      jobs: [...this.jobs.values()],
      metrics: this.metrics,
      history: this.history
    });
  }
}

export default AIKnowledgeDecisionDistributionManager;