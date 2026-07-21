/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeOrchestrationManager
 *
 * Centralized orchestration manager for Knowledge Layer workflows,
 * pipelines, stages, dependencies, coordination metadata, policies,
 * events, audit, serialization, snapshots and SDK access.
 *
 * This component does not perform AI inference, retrieval, embedding,
 * RAG, prompt handling, provider execution or business logic.
 */

class AIKnowledgeOrchestrationManager {
  static VERSION = "2.0.0";

  static ENTITY_TYPES = Object.freeze({
    PIPELINE: "pipeline",
    WORKFLOW: "workflow",
    STAGE: "stage",
    COMPONENT: "component",
    POLICY: "policy",
    EVENT: "event"
  });

  static LIFECYCLE_STATES = Object.freeze({
    DRAFT: "draft",
    REGISTERED: "registered",
    READY: "ready",
    ACTIVE: "active",
    PAUSED: "paused",
    COMPLETED: "completed",
    FAILED: "failed",
    DISABLED: "disabled",
    ARCHIVED: "archived"
  });

  static DEFAULT_CONFIG = Object.freeze({
    namespace: "inteliora.ai.knowledge.orchestration",
    maxAuditEntries: 5000,
    maxEventEntries: 5000,
    strictValidation: true,
    allowOverwrite: false,
    defaultTenantId: "default",
    defaultTimeoutMs: 30000,
    defaultRetryPolicy: {
      retries: 0,
      strategy: "none",
      delayMs: 0
    }
  });

  constructor(options = {}) {
    this.config = Object.freeze({
      ...AIKnowledgeOrchestrationManager.DEFAULT_CONFIG,
      ...(options.config || {})
    });

    this.clock = options.clock || (() => new Date().toISOString());
    this.idGenerator = options.idGenerator || (() => this.#generateId());
    this.logger = options.logger || console;
    this.eventBus = options.eventBus || null;
    this.auditSink = options.auditSink || null;

    this.pipelineRegistry = new Map();
    this.workflowRegistry = new Map();
    this.stageRegistry = new Map();
    this.componentRegistry = new Map();
    this.policyRegistry = new Map();

    this.executionContexts = new Map();
    this.decisionContexts = new Map();
    this.coordinationStates = new Map();
    this.dependencyGraph = new Map();

    this.events = [];
    this.auditTrail = [];

    this.statistics = {
      pipelinesRegistered: 0,
      workflowsRegistered: 0,
      stagesRegistered: 0,
      componentsRegistered: 0,
      policiesRegistered: 0,
      lifecycleTransitions: 0,
      dependencyLinks: 0,
      eventsEmitted: 0,
      snapshotsCreated: 0,
      restoresPerformed: 0,
      importsPerformed: 0,
      exportsPerformed: 0,
      queriesExecuted: 0,
      searchesExecuted: 0,
      validationErrors: 0
    };

    this.lockQueue = Promise.resolve();

    this.#audit("manager.initialized", {
      version: AIKnowledgeOrchestrationManager.VERSION,
      namespace: this.config.namespace
    });
  }

  async registerPipeline(definition) {
    return this.#withLock(async () => {
      const pipeline = this.#normalizeEntity(
        definition,
        AIKnowledgeOrchestrationManager.ENTITY_TYPES.PIPELINE
      );

      this.#assertEntityWritable(this.pipelineRegistry, pipeline.id, "pipeline");
      this.#validatePipeline(pipeline);

      pipeline.lifecycle = this.#buildLifecycle();
      pipeline.execution = this.#buildExecutionMetadata(definition.execution);
      pipeline.scheduling = this.#buildSchedulingMetadata(definition.scheduling);
      pipeline.retryPolicy = this.#buildRetryPolicy(definition.retryPolicy);
      pipeline.timeout = this.#buildTimeoutMetadata(definition.timeout);
      pipeline.transaction = this.#buildTransactionMetadata(definition.transaction);
      pipeline.governanceHooks = this.#normalizeHooks(definition.governanceHooks);
      pipeline.complianceHooks = this.#normalizeHooks(definition.complianceHooks);

      this.pipelineRegistry.set(pipeline.id, pipeline);
      this.#indexDependencies(pipeline.id, pipeline.dependencies);

      this.statistics.pipelinesRegistered += 1;

      this.#emit("pipeline.registered", { pipelineId: pipeline.id });
      this.#audit("pipeline.registered", { pipelineId: pipeline.id });

      return this.#clone(pipeline);
    });
  }

  async registerWorkflow(definition) {
    return this.#withLock(async () => {
      const workflow = this.#normalizeEntity(
        definition,
        AIKnowledgeOrchestrationManager.ENTITY_TYPES.WORKFLOW
      );

      this.#assertEntityWritable(this.workflowRegistry, workflow.id, "workflow");
      this.#validateWorkflow(workflow);

      workflow.lifecycle = this.#buildLifecycle();
      workflow.routing = this.#buildRoutingMetadata(definition.routing);
      workflow.execution = this.#buildExecutionMetadata(definition.execution);
      workflow.retryPolicy = this.#buildRetryPolicy(definition.retryPolicy);
      workflow.timeout = this.#buildTimeoutMetadata(definition.timeout);
      workflow.transaction = this.#buildTransactionMetadata(definition.transaction);
      workflow.contextPropagation = this.#buildContextPropagationMetadata(
        definition.contextPropagation
      );
      workflow.governanceHooks = this.#normalizeHooks(definition.governanceHooks);
      workflow.complianceHooks = this.#normalizeHooks(definition.complianceHooks);

      this.workflowRegistry.set(workflow.id, workflow);
      this.#indexDependencies(workflow.id, workflow.dependencies);

      this.statistics.workflowsRegistered += 1;

      this.#emit("workflow.registered", { workflowId: workflow.id });
      this.#audit("workflow.registered", { workflowId: workflow.id });

      return this.#clone(workflow);
    });
  }

  async registerStage(definition) {
    return this.#withLock(async () => {
      const stage = this.#normalizeEntity(
        definition,
        AIKnowledgeOrchestrationManager.ENTITY_TYPES.STAGE
      );

      this.#assertEntityWritable(this.stageRegistry, stage.id, "stage");
      this.#validateStage(stage);

      stage.lifecycle = this.#buildLifecycle();
      stage.execution = this.#buildExecutionMetadata(definition.execution);
      stage.retryPolicy = this.#buildRetryPolicy(definition.retryPolicy);
      stage.timeout = this.#buildTimeoutMetadata(definition.timeout);
      stage.synchronization = this.#buildSynchronizationMetadata(
        definition.synchronization
      );

      this.stageRegistry.set(stage.id, stage);
      this.#indexDependencies(stage.id, stage.dependencies);

      this.statistics.stagesRegistered += 1;

      this.#emit("stage.registered", { stageId: stage.id });
      this.#audit("stage.registered", { stageId: stage.id });

      return this.#clone(stage);
    });
  }

  async registerComponent(definition) {
    return this.#withLock(async () => {
      const component = this.#normalizeEntity(
        definition,
        AIKnowledgeOrchestrationManager.ENTITY_TYPES.COMPONENT
      );

      this.#assertEntityWritable(this.componentRegistry, component.id, "component");
      this.#validateComponent(component);

      component.lifecycle = this.#buildLifecycle();
      component.capabilities = Array.isArray(definition.capabilities)
        ? [...new Set(definition.capabilities)]
        : [];
      component.execution = this.#buildExecutionMetadata(definition.execution);

      this.componentRegistry.set(component.id, component);
      this.#indexDependencies(component.id, component.dependencies);

      this.statistics.componentsRegistered += 1;

      this.#emit("component.registered", { componentId: component.id });
      this.#audit("component.registered", { componentId: component.id });

      return this.#clone(component);
    });
  }

  async registerPolicy(definition) {
    return this.#withLock(async () => {
      const policy = this.#normalizeEntity(
        definition,
        AIKnowledgeOrchestrationManager.ENTITY_TYPES.POLICY
      );

      this.#assertEntityWritable(this.policyRegistry, policy.id, "policy");
      this.#validatePolicy(policy);

      policy.scope = definition.scope || "global";
      policy.rules = Array.isArray(definition.rules) ? definition.rules : [];
      policy.lifecycle = this.#buildLifecycle();

      this.policyRegistry.set(policy.id, policy);

      this.statistics.policiesRegistered += 1;

      this.#emit("policy.registered", { policyId: policy.id });
      this.#audit("policy.registered", { policyId: policy.id });

      return this.#clone(policy);
    });
  }

  async transitionLifecycle(entityType, entityId, nextState, reason = "unspecified") {
    return this.#withLock(async () => {
      const registry = this.#resolveRegistry(entityType);
      const entity = registry.get(entityId);

      if (!entity) {
        throw new Error(`Cannot transition missing ${entityType}: ${entityId}`);
      }

      this.#assertLifecycleState(nextState);

      const previousState = entity.lifecycle.state;

      entity.lifecycle.state = nextState;
      entity.lifecycle.updatedAt = this.clock();
      entity.lifecycle.history.push({
        from: previousState,
        to: nextState,
        reason,
        at: entity.lifecycle.updatedAt
      });

      this.statistics.lifecycleTransitions += 1;

      this.#emit(`${entityType}.lifecycle.transitioned`, {
        entityType,
        entityId,
        from: previousState,
        to: nextState,
        reason
      });

      this.#audit("lifecycle.transitioned", {
        entityType,
        entityId,
        from: previousState,
        to: nextState,
        reason
      });

      return this.#clone(entity.lifecycle);
    });
  }

  async createExecutionContext(context = {}) {
    return this.#withLock(async () => {
      const id = context.id || this.idGenerator();

      const executionContext = {
        id,
        tenantId: context.tenantId || this.config.defaultTenantId,
        correlationId: context.correlationId || this.idGenerator(),
        source: context.source || "knowledge-layer",
        metadata: this.#plainObject(context.metadata),
        decisionContextId: context.decisionContextId || null,
        createdAt: this.clock(),
        updatedAt: this.clock(),
        status: "created"
      };

      this.executionContexts.set(id, executionContext);

      this.#emit("executionContext.created", { executionContextId: id });
      this.#audit("executionContext.created", { executionContextId: id });

      return this.#clone(executionContext);
    });
  }

  async createDecisionContext(context = {}) {
    return this.#withLock(async () => {
      const id = context.id || this.idGenerator();

      const decisionContext = {
        id,
        tenantId: context.tenantId || this.config.defaultTenantId,
        decisionScope: context.decisionScope || "knowledge",
        metadata: this.#plainObject(context.metadata),
        createdAt: this.clock(),
        updatedAt: this.clock()
      };

      this.decisionContexts.set(id, decisionContext);

      this.#emit("decisionContext.created", { decisionContextId: id });
      this.#audit("decisionContext.created", { decisionContextId: id });

      return this.#clone(decisionContext);
    });
  }

  async updateCoordinationState(key, state = {}) {
    return this.#withLock(async () => {
      if (!key || typeof key !== "string") {
        throw new Error("Coordination state key must be a non-empty string");
      }

      const previous = this.coordinationStates.get(key) || {};

      const next = {
        ...previous,
        ...this.#plainObject(state),
        key,
        updatedAt: this.clock()
      };

      if (!previous.createdAt) {
        next.createdAt = next.updatedAt;
      }

      this.coordinationStates.set(key, next);

      this.#emit("coordinationState.updated", { key });
      this.#audit("coordinationState.updated", { key });

      return this.#clone(next);
    });
  }

  resolveDependencies(entityId) {
    this.statistics.queriesExecuted += 1;

    const visited = new Set();
    const resolved = [];
    const unresolved = [];

    const visit = currentId => {
      if (visited.has(currentId)) return;
      visited.add(currentId);

      const dependencies = this.dependencyGraph.get(currentId) || [];

      for (const dependency of dependencies) {
        const exists = this.#entityExists(dependency.id);

        if (!exists) {
          unresolved.push(dependency);
          continue;
        }

        resolved.push(dependency);
        visit(dependency.id);
      }
    };

    visit(entityId);

    return {
      entityId,
      resolved: this.#clone(resolved),
      unresolved: this.#clone(unresolved),
      generatedAt: this.clock()
    };
  }

  getDependencyGraph() {
    this.statistics.queriesExecuted += 1;

    return this.#clone({
      nodes: [...this.dependencyGraph.keys()],
      edges: [...this.dependencyGraph.entries()].flatMap(([from, dependencies]) =>
        dependencies.map(dependency => ({
          from,
          to: dependency.id,
          type: dependency.type || "generic",
          required: dependency.required !== false
        }))
      ),
      generatedAt: this.clock()
    });
  }

  query(criteria = {}) {
    this.statistics.queriesExecuted += 1;

    const registries = {
      pipelines: [...this.pipelineRegistry.values()],
      workflows: [...this.workflowRegistry.values()],
      stages: [...this.stageRegistry.values()],
      components: [...this.componentRegistry.values()],
      policies: [...this.policyRegistry.values()]
    };

    const filtered = {};

    for (const [key, items] of Object.entries(registries)) {
      filtered[key] = items.filter(item => this.#matchesCriteria(item, criteria));
    }

    return this.#clone({
      criteria,
      result: filtered,
      generatedAt: this.clock()
    });
  }

  search(term, options = {}) {
    this.statistics.searchesExecuted += 1;

    const normalizedTerm = String(term || "").trim().toLowerCase();

    if (!normalizedTerm) {
      return [];
    }

    const limit = Number.isInteger(options.limit) ? options.limit : 50;

    const allEntities = [
      ...this.pipelineRegistry.values(),
      ...this.workflowRegistry.values(),
      ...this.stageRegistry.values(),
      ...this.componentRegistry.values(),
      ...this.policyRegistry.values()
    ];

    return this.#clone(
      allEntities
        .filter(entity => {
          const searchable = [
            entity.id,
            entity.name,
            entity.description,
            entity.type,
            entity.tenantId,
            ...(entity.tags || [])
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          return searchable.includes(normalizedTerm);
        })
        .slice(0, limit)
    );
  }

  getStatistics() {
    return this.#clone({
      ...this.statistics,
      registrySizes: {
        pipelines: this.pipelineRegistry.size,
        workflows: this.workflowRegistry.size,
        stages: this.stageRegistry.size,
        components: this.componentRegistry.size,
        policies: this.policyRegistry.size,
        executionContexts: this.executionContexts.size,
        decisionContexts: this.decisionContexts.size,
        coordinationStates: this.coordinationStates.size
      },
      generatedAt: this.clock()
    });
  }

  createSnapshot(label = "snapshot") {
    const snapshot = {
      id: this.idGenerator(),
      label,
      version: AIKnowledgeOrchestrationManager.VERSION,
      namespace: this.config.namespace,
      createdAt: this.clock(),
      data: this.exportState()
    };

    this.statistics.snapshotsCreated += 1;

    this.#emit("snapshot.created", { snapshotId: snapshot.id, label });
    this.#audit("snapshot.created", { snapshotId: snapshot.id, label });

    return this.#clone(snapshot);
  }

  restoreSnapshot(snapshot) {
    if (!snapshot || !snapshot.data) {
      throw new Error("Invalid snapshot payload");
    }

    this.importState(snapshot.data, { mode: "replace" });

    this.statistics.restoresPerformed += 1;

    this.#emit("snapshot.restored", { snapshotId: snapshot.id || null });
    this.#audit("snapshot.restored", { snapshotId: snapshot.id || null });

    return {
      restored: true,
      snapshotId: snapshot.id || null,
      restoredAt: this.clock()
    };
  }

  exportState() {
    this.statistics.exportsPerformed += 1;

    return this.#clone({
      version: AIKnowledgeOrchestrationManager.VERSION,
      namespace: this.config.namespace,
      exportedAt: this.clock(),
      registries: {
        pipelines: [...this.pipelineRegistry.values()],
        workflows: [...this.workflowRegistry.values()],
        stages: [...this.stageRegistry.values()],
        components: [...this.componentRegistry.values()],
        policies: [...this.policyRegistry.values()]
      },
      contexts: {
        execution: [...this.executionContexts.values()],
        decision: [...this.decisionContexts.values()]
      },
      coordinationStates: [...this.coordinationStates.values()],
      dependencyGraph: [...this.dependencyGraph.entries()],
      statistics: this.statistics,
      events: this.events,
      auditTrail: this.auditTrail
    });
  }

  importState(payload, options = {}) {
    if (!payload || typeof payload !== "object") {
      throw new Error("Import payload must be an object");
    }

    const mode = options.mode || "merge";

    if (!["merge", "replace"].includes(mode)) {
      throw new Error(`Unsupported import mode: ${mode}`);
    }

    if (mode === "replace") {
      this.pipelineRegistry.clear();
      this.workflowRegistry.clear();
      this.stageRegistry.clear();
      this.componentRegistry.clear();
      this.policyRegistry.clear();
      this.executionContexts.clear();
      this.decisionContexts.clear();
      this.coordinationStates.clear();
      this.dependencyGraph.clear();
      this.events = [];
      this.auditTrail = [];
    }

    const registries = payload.registries || {};

    this.#importCollection(this.pipelineRegistry, registries.pipelines);
    this.#importCollection(this.workflowRegistry, registries.workflows);
    this.#importCollection(this.stageRegistry, registries.stages);
    this.#importCollection(this.componentRegistry, registries.components);
    this.#importCollection(this.policyRegistry, registries.policies);

    const contexts = payload.contexts || {};

    this.#importCollection(this.executionContexts, contexts.execution);
    this.#importCollection(this.decisionContexts, contexts.decision);
    this.#importCollection(this.coordinationStates, payload.coordinationStates);

    if (Array.isArray(payload.dependencyGraph)) {
      for (const [key, value] of payload.dependencyGraph) {
        this.dependencyGraph.set(key, Array.isArray(value) ? value : []);
      }
    }

    if (payload.statistics && typeof payload.statistics === "object") {
      this.statistics = {
        ...this.statistics,
        ...payload.statistics,
        importsPerformed: this.statistics.importsPerformed + 1
      };
    } else {
      this.statistics.importsPerformed += 1;
    }

    if (Array.isArray(payload.events)) {
      this.events = payload.events.slice(-this.config.maxEventEntries);
    }

    if (Array.isArray(payload.auditTrail)) {
      this.auditTrail = payload.auditTrail.slice(-this.config.maxAuditEntries);
    }

    this.#emit("state.imported", { mode });
    this.#audit("state.imported", { mode });

    return {
      imported: true,
      mode,
      importedAt: this.clock()
    };
  }

  getSDK() {
    return Object.freeze({
      registerPipeline: definition => this.registerPipeline(definition),
      registerWorkflow: definition => this.registerWorkflow(definition),
      registerStage: definition => this.registerStage(definition),
      registerComponent: definition => this.registerComponent(definition),
      registerPolicy: definition => this.registerPolicy(definition),
      transitionLifecycle: (type, id, state, reason) =>
        this.transitionLifecycle(type, id, state, reason),
      createExecutionContext: context => this.createExecutionContext(context),
      createDecisionContext: context => this.createDecisionContext(context),
      updateCoordinationState: (key, state) =>
        this.updateCoordinationState(key, state),
      resolveDependencies: id => this.resolveDependencies(id),
      getDependencyGraph: () => this.getDependencyGraph(),
      query: criteria => this.query(criteria),
      search: (term, options) => this.search(term, options),
      getStatistics: () => this.getStatistics(),
      createSnapshot: label => this.createSnapshot(label),
      restoreSnapshot: snapshot => this.restoreSnapshot(snapshot),
      exportState: () => this.exportState(),
      importState: (payload, options) => this.importState(payload, options)
    });
  }

  #normalizeEntity(definition, type) {
    if (!definition || typeof definition !== "object") {
      throw new Error(`${type} definition must be an object`);
    }

    const now = this.clock();

    return {
      id: definition.id || this.idGenerator(),
      type,
      name: definition.name || definition.id || `${type}-${now}`,
      description: definition.description || "",
      tenantId: definition.tenantId || this.config.defaultTenantId,
      version: definition.version || "1.0.0",
      tags: Array.isArray(definition.tags) ? [...new Set(definition.tags)] : [],
      metadata: this.#plainObject(definition.metadata),
      dependencies: Array.isArray(definition.dependencies)
        ? definition.dependencies.map(dep => this.#normalizeDependency(dep))
        : [],
      createdAt: definition.createdAt || now,
      updatedAt: now
    };
  }

  #normalizeDependency(dependency) {
    if (typeof dependency === "string") {
      return {
        id: dependency,
        type: "generic",
        required: true,
        metadata: {}
      };
    }

    if (!dependency || typeof dependency !== "object" || !dependency.id) {
      throw new Error("Dependency must be a string id or an object with id");
    }

    return {
      id: dependency.id,
      type: dependency.type || "generic",
      required: dependency.required !== false,
      metadata: this.#plainObject(dependency.metadata)
    };
  }

  #buildLifecycle() {
    const now = this.clock();

    return {
      state: AIKnowledgeOrchestrationManager.LIFECYCLE_STATES.REGISTERED,
      createdAt: now,
      updatedAt: now,
      history: [
        {
          from: null,
          to: AIKnowledgeOrchestrationManager.LIFECYCLE_STATES.REGISTERED,
          reason: "registered",
          at: now
        }
      ]
    };
  }

  #buildExecutionMetadata(execution = {}) {
    return {
      mode: execution.mode || "coordinated",
      priority: execution.priority || "normal",
      contextAware: execution.contextAware !== false,
      decisionContextAware: execution.decisionContextAware !== false,
      observable: execution.observable !== false,
      metadata: this.#plainObject(execution.metadata)
    };
  }

  #buildSchedulingMetadata(scheduling = {}) {
    return {
      enabled: Boolean(scheduling.enabled),
      strategy: scheduling.strategy || "manual",
      cron: scheduling.cron || null,
      timezone: scheduling.timezone || "UTC",
      metadata: this.#plainObject(scheduling.metadata)
    };
  }

  #buildRetryPolicy(retryPolicy = {}) {
    return {
      ...this.config.defaultRetryPolicy,
      ...retryPolicy,
      metadata: this.#plainObject(retryPolicy.metadata)
    };
  }

  #buildTimeoutMetadata(timeout = {}) {
    return {
      enabled: timeout.enabled !== false,
      timeoutMs: Number.isFinite(timeout.timeoutMs)
        ? timeout.timeoutMs
        : this.config.defaultTimeoutMs,
      strategy: timeout.strategy || "fail-fast",
      metadata: this.#plainObject(timeout.metadata)
    };
  }

  #buildTransactionMetadata(transaction = {}) {
    return {
      enabled: Boolean(transaction.enabled),
      mode: transaction.mode || "metadata-only",
      consistency: transaction.consistency || "best-effort",
      metadata: this.#plainObject(transaction.metadata)
    };
  }

  #buildRoutingMetadata(routing = {}) {
    return {
      strategy: routing.strategy || "static",
      routes: Array.isArray(routing.routes) ? routing.routes : [],
      metadata: this.#plainObject(routing.metadata)
    };
  }

  #buildContextPropagationMetadata(contextPropagation = {}) {
    return {
      enabled: contextPropagation.enabled !== false,
      includeExecutionContext: contextPropagation.includeExecutionContext !== false,
      includeDecisionContext: contextPropagation.includeDecisionContext !== false,
      includeTenantContext: contextPropagation.includeTenantContext !== false,
      metadata: this.#plainObject(contextPropagation.metadata)
    };
  }

  #buildSynchronizationMetadata(synchronization = {}) {
    return {
      strategy: synchronization.strategy || "none",
      barriers: Array.isArray(synchronization.barriers)
        ? synchronization.barriers
        : [],
      metadata: this.#plainObject(synchronization.metadata)
    };
  }

  #normalizeHooks(hooks = []) {
    if (!Array.isArray(hooks)) return [];

    return hooks.map(hook => {
      if (typeof hook === "string") {
        return {
          id: hook,
          enabled: true,
          metadata: {}
        };
      }

      return {
        id: hook.id || this.idGenerator(),
        enabled: hook.enabled !== false,
        metadata: this.#plainObject(hook.metadata)
      };
    });
  }

  #validatePipeline(pipeline) {
    this.#validateBaseEntity(pipeline, "pipeline");
  }

  #validateWorkflow(workflow) {
    this.#validateBaseEntity(workflow, "workflow");
  }

  #validateStage(stage) {
    this.#validateBaseEntity(stage, "stage");
  }

  #validateComponent(component) {
    this.#validateBaseEntity(component, "component");
  }

  #validatePolicy(policy) {
    this.#validateBaseEntity(policy, "policy");
  }

  #validateBaseEntity(entity, label) {
    const errors = [];

    if (!entity.id) errors.push(`${label}.id is required`);
    if (!entity.name) errors.push(`${label}.name is required`);
    if (!entity.tenantId) errors.push(`${label}.tenantId is required`);
    if (!entity.version) errors.push(`${label}.version is required`);

    if (errors.length > 0) {
      this.statistics.validationErrors += errors.length;

      if (this.config.strictValidation) {
        throw new Error(errors.join("; "));
      }
    }
  }

  #assertEntityWritable(registry, id, label) {
    if (registry.has(id) && !this.config.allowOverwrite) {
      throw new Error(`${label} already exists: ${id}`);
    }
  }

  #assertLifecycleState(state) {
    const allowed = Object.values(AIKnowledgeOrchestrationManager.LIFECYCLE_STATES);

    if (!allowed.includes(state)) {
      throw new Error(`Invalid lifecycle state: ${state}`);
    }
  }

  #resolveRegistry(entityType) {
    switch (entityType) {
      case AIKnowledgeOrchestrationManager.ENTITY_TYPES.PIPELINE:
        return this.pipelineRegistry;
      case AIKnowledgeOrchestrationManager.ENTITY_TYPES.WORKFLOW:
        return this.workflowRegistry;
      case AIKnowledgeOrchestrationManager.ENTITY_TYPES.STAGE:
        return this.stageRegistry;
      case AIKnowledgeOrchestrationManager.ENTITY_TYPES.COMPONENT:
        return this.componentRegistry;
      case AIKnowledgeOrchestrationManager.ENTITY_TYPES.POLICY:
        return this.policyRegistry;
      default:
        throw new Error(`Unsupported entity type: ${entityType}`);
    }
  }

  #indexDependencies(entityId, dependencies) {
    this.dependencyGraph.set(entityId, dependencies || []);
    this.statistics.dependencyLinks += dependencies ? dependencies.length : 0;
  }

  #entityExists(entityId) {
    return (
      this.pipelineRegistry.has(entityId) ||
      this.workflowRegistry.has(entityId) ||
      this.stageRegistry.has(entityId) ||
      this.componentRegistry.has(entityId) ||
      this.policyRegistry.has(entityId)
    );
  }

  #matchesCriteria(entity, criteria) {
    if (!criteria || Object.keys(criteria).length === 0) return true;

    if (criteria.type && entity.type !== criteria.type) return false;
    if (criteria.tenantId && entity.tenantId !== criteria.tenantId) return false;
    if (criteria.version && entity.version !== criteria.version) return false;

    if (criteria.tags && Array.isArray(criteria.tags)) {
      const entityTags = new Set(entity.tags || []);
      for (const tag of criteria.tags) {
        if (!entityTags.has(tag)) return false;
      }
    }

    if (criteria.lifecycleState && entity.lifecycle?.state !== criteria.lifecycleState) {
      return false;
    }

    return true;
  }

  #emit(type, payload = {}) {
    const event = {
      id: this.idGenerator(),
      type,
      payload: this.#plainObject(payload),
      namespace: this.config.namespace,
      timestamp: this.clock()
    };

    this.events.push(event);

    if (this.events.length > this.config.maxEventEntries) {
      this.events.shift();
    }

    this.statistics.eventsEmitted += 1;

    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(type, this.#clone(event));
    }

    return event;
  }

  #audit(action, payload = {}) {
    const entry = {
      id: this.idGenerator(),
      action,
      payload: this.#plainObject(payload),
      namespace: this.config.namespace,
      timestamp: this.clock()
    };

    this.auditTrail.push(entry);

    if (this.auditTrail.length > this.config.maxAuditEntries) {
      this.auditTrail.shift();
    }

    if (this.auditSink && typeof this.auditSink.write === "function") {
      this.auditSink.write(this.#clone(entry));
    }

    return entry;
  }

  async #withLock(operation) {
    const run = this.lockQueue.then(operation, operation);
    this.lockQueue = run.catch(() => undefined);
    return run;
  }

  #importCollection(registry, collection) {
    if (!Array.isArray(collection)) return;

    for (const item of collection) {
      if (item && item.id) {
        registry.set(item.id, this.#clone(item));
      }
    }
  }

  #plainObject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return {};
    }

    return { ...value };
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #generateId() {
    return `akorch_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export default AIKnowledgeOrchestrationManager;