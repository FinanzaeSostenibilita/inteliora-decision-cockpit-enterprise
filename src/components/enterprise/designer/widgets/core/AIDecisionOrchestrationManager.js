/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * AIDecisionOrchestrationManager
 *
 * Enterprise-grade orchestration manager for coordinating Decision Layer components.
 * This class does not implement decision logic, policies, governance, compliance,
 * audit, explainability, approval, simulation or optimization.
 */

export class AIDecisionOrchestrationManager {
  constructor({
    engine = null,
    registry = null,
    metadataManager = null,
    providerManager = null,
    eventBus = null,
    logger = console,
    tenantResolver = null,
    clock = () => new Date(),
    config = {},
  } = {}) {
    this.engine = engine;
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.providerManager = providerManager;
    this.eventBus = eventBus;
    this.logger = logger;
    this.tenantResolver = tenantResolver;
    this.clock = clock;

    this.config = Object.freeze({
      defaultTimeoutMs: 30000,
      maxRetries: 0,
      executionMode: "sync",
      allowParallel: true,
      allowSequential: true,
      enableTelemetry: true,
      enableMetrics: true,
      enableEventRouting: true,
      enableContextPropagation: true,
      enableFailoverMetadata: true,
      enableRecoveryMetadata: true,
      ...config,
    });

    this.pipelines = new Map();
    this.flows = new Map();
    this.sessions = new Map();
    this.executionStates = new Map();
    this.executionQueue = [];
    this.metrics = new Map();
    this.telemetry = [];
    this.routingTable = new Map();
    this.lifecycleListeners = new Map();

    this.lock = Promise.resolve();

    this.managerMetadata = Object.freeze({
      name: "AIDecisionOrchestrationManager",
      layer: "AI_DECISION_LAYER",
      role: "ENTERPRISE_DECISION_ORCHESTRATION",
      version: "2.0.0",
      decisionLogic: false,
      policyLogic: false,
      governanceLogic: false,
      complianceLogic: false,
      auditLogic: false,
      simulationLogic: false,
      optimizationLogic: false,
      approvalLogic: false,
      explainabilityLogic: false,
      trustLogic: false,
      transparencyLogic: false,
      createdAt: this.clock().toISOString(),
    });
  }

  async withLock(operation) {
    const previous = this.lock;

    let release;
    this.lock = new Promise((resolve) => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }

  createId(prefix = "orch") {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }

  now() {
    return this.clock().toISOString();
  }

  registerPipeline(pipelineDefinition = {}) {
    this.assertObject(pipelineDefinition, "pipelineDefinition");

    const pipelineId = pipelineDefinition.id || this.createId("pipeline");

    const pipeline = Object.freeze({
      id: pipelineId,
      name: pipelineDefinition.name || pipelineId,
      version: pipelineDefinition.version || "1.0.0",
      description: pipelineDefinition.description || "",
      tenantScope: pipelineDefinition.tenantScope || "multi-tenant",
      executionMode: pipelineDefinition.executionMode || this.config.executionMode,
      ordering: pipelineDefinition.ordering || "declared",
      priority: Number.isFinite(pipelineDefinition.priority) ? pipelineDefinition.priority : 0,
      steps: Array.isArray(pipelineDefinition.steps) ? [...pipelineDefinition.steps] : [],
      dependencies: Array.isArray(pipelineDefinition.dependencies)
        ? [...pipelineDefinition.dependencies]
        : [],
      routing: pipelineDefinition.routing || {},
      metadata: {
        ...(pipelineDefinition.metadata || {}),
        registeredAt: this.now(),
        orchestrationManaged: true,
      },
    });

    this.validatePipeline(pipeline);
    this.pipelines.set(pipelineId, pipeline);

    this.emitInternalEvent("pipeline.registered", {
      pipelineId,
      metadata: pipeline.metadata,
    });

    return pipeline;
  }

  discoverPipelines(criteria = {}) {
    return [...this.pipelines.values()].filter((pipeline) => {
      if (criteria.id && pipeline.id !== criteria.id) return false;
      if (criteria.name && pipeline.name !== criteria.name) return false;
      if (criteria.version && pipeline.version !== criteria.version) return false;
      if (criteria.tenantScope && pipeline.tenantScope !== criteria.tenantScope) return false;
      if (criteria.executionMode && pipeline.executionMode !== criteria.executionMode) return false;
      return true;
    });
  }

  getPipeline(pipelineId) {
    return this.pipelines.get(pipelineId) || null;
  }

  validatePipeline(pipeline) {
    this.assertObject(pipeline, "pipeline");

    if (!pipeline.id) {
      throw new Error("Pipeline id is required.");
    }

    if (!Array.isArray(pipeline.steps)) {
      throw new Error("Pipeline steps must be an array.");
    }

    const stepIds = new Set();

    for (const step of pipeline.steps) {
      this.assertObject(step, "pipeline step");

      if (!step.id) {
        throw new Error(`Pipeline ${pipeline.id} contains a step without id.`);
      }

      if (stepIds.has(step.id)) {
        throw new Error(`Pipeline ${pipeline.id} contains duplicated step id: ${step.id}.`);
      }

      stepIds.add(step.id);

      if (!step.type) {
        throw new Error(`Pipeline step ${step.id} requires a type.`);
      }
    }

    return true;
  }

  registerFlow(flowDefinition = {}) {
    this.assertObject(flowDefinition, "flowDefinition");

    const flowId = flowDefinition.id || this.createId("flow");

    const flow = Object.freeze({
      id: flowId,
      name: flowDefinition.name || flowId,
      version: flowDefinition.version || "1.0.0",
      pipelineIds: Array.isArray(flowDefinition.pipelineIds)
        ? [...flowDefinition.pipelineIds]
        : [],
      executionScope: flowDefinition.executionScope || "standard",
      metadata: {
        ...(flowDefinition.metadata || {}),
        registeredAt: this.now(),
        orchestrationManaged: true,
      },
    });

    for (const pipelineId of flow.pipelineIds) {
      if (!this.pipelines.has(pipelineId)) {
        throw new Error(`Flow ${flowId} references unknown pipeline: ${pipelineId}.`);
      }
    }

    this.flows.set(flowId, flow);

    this.emitInternalEvent("flow.registered", {
      flowId,
      metadata: flow.metadata,
    });

    return flow;
  }

  discoverFlows(criteria = {}) {
    return [...this.flows.values()].filter((flow) => {
      if (criteria.id && flow.id !== criteria.id) return false;
      if (criteria.name && flow.name !== criteria.name) return false;
      if (criteria.version && flow.version !== criteria.version) return false;
      if (criteria.executionScope && flow.executionScope !== criteria.executionScope) return false;
      return true;
    });
  }

  createExecutionSession({
    tenantId = null,
    userId = null,
    correlationId = null,
    pipelineId = null,
    flowId = null,
    scope = "standard",
    priority = 0,
    context = {},
    metadata = {},
  } = {}) {
    const resolvedTenantId =
      tenantId ||
      (typeof this.tenantResolver === "function" ? this.tenantResolver(context) : null) ||
      "default";

    const sessionId = this.createId("decision_session");

    const session = {
      id: sessionId,
      tenantId: resolvedTenantId,
      userId,
      correlationId: correlationId || this.createId("correlation"),
      pipelineId,
      flowId,
      scope,
      priority,
      status: "created",
      context: this.clone(context),
      metadata: {
        ...metadata,
        createdAt: this.now(),
        orchestrationManager: this.managerMetadata.name,
      },
      lifecycle: [
        {
          status: "created",
          timestamp: this.now(),
        },
      ],
    };

    this.sessions.set(sessionId, session);
    this.executionStates.set(sessionId, this.createExecutionState(session));

    this.emitInternalEvent("execution.session.created", {
      sessionId,
      tenantId: resolvedTenantId,
      pipelineId,
      flowId,
    });

    return this.clone(session);
  }

  createExecutionState(session) {
    return {
      sessionId: session.id,
      status: "created",
      currentStep: null,
      completedSteps: [],
      failedSteps: [],
      skippedSteps: [],
      pendingSteps: [],
      executionOrder: [],
      startedAt: null,
      completedAt: null,
      cancelledAt: null,
      timeoutAt: null,
      retryMetadata: {
        attempts: 0,
        maxRetries: this.config.maxRetries,
      },
      timeoutMetadata: {
        defaultTimeoutMs: this.config.defaultTimeoutMs,
      },
      cancellationMetadata: {
        cancellable: true,
        requested: false,
      },
      recoveryMetadata: {
        enabled: this.config.enableRecoveryMetadata,
      },
      failoverMetadata: {
        enabled: this.config.enableFailoverMetadata,
      },
      telemetry: [],
      metrics: {},
    };
  }

  async orchestrate(input = {}) {
    this.assertObject(input, "input");

    const session =
      input.sessionId && this.sessions.has(input.sessionId)
        ? this.sessions.get(input.sessionId)
        : this.createExecutionSession(input);

    return this.withLock(async () => {
      this.updateSessionStatus(session.id, "running");

      const pipeline = this.resolvePipeline(input.pipelineId || session.pipelineId);
      const flow = this.resolveFlow(input.flowId || session.flowId);

      const executionPlan = this.buildExecutionPlan({
        pipeline,
        flow,
        session,
        input,
      });

      this.executionStates.get(session.id).executionOrder = executionPlan.map((step) => step.id);
      this.executionStates.get(session.id).pendingSteps = executionPlan.map((step) => step.id);

      this.emitInternalEvent("execution.started", {
        sessionId: session.id,
        executionOrder: executionPlan.map((step) => step.id),
      });

      const resultEnvelope = {
        sessionId: session.id,
        correlationId: session.correlationId,
        tenantId: session.tenantId,
        status: "completed",
        startedAt: this.now(),
        completedAt: null,
        pipelineId: pipeline?.id || null,
        flowId: flow?.id || null,
        orchestration: {
          executionMode: input.executionMode || pipeline?.executionMode || this.config.executionMode,
          priority: input.priority ?? session.priority,
          scope: input.scope || session.scope,
        },
        stepResults: [],
        metadata: {
          orchestrationManaged: true,
          decisionLogicExecutedByManager: false,
        },
      };

      try {
        if (resultEnvelope.orchestration.executionMode === "parallel") {
          resultEnvelope.stepResults = await this.coordinateParallelExecution(
            executionPlan,
            session,
            input
          );
        } else {
          resultEnvelope.stepResults = await this.coordinateSequentialExecution(
            executionPlan,
            session,
            input
          );
        }

        resultEnvelope.completedAt = this.now();
        this.updateSessionStatus(session.id, "completed");

        this.emitInternalEvent("execution.completed", {
          sessionId: session.id,
          status: resultEnvelope.status,
        });

        return resultEnvelope;
      } catch (error) {
        this.updateSessionStatus(session.id, "failed");

        this.emitInternalEvent("execution.failed", {
          sessionId: session.id,
          error: this.normalizeError(error),
        });

        throw error;
      }
    });
  }

  resolvePipeline(pipelineId) {
    if (!pipelineId) return null;

    const pipeline = this.pipelines.get(pipelineId);

    if (!pipeline) {
      throw new Error(`Unknown pipeline: ${pipelineId}.`);
    }

    return pipeline;
  }

  resolveFlow(flowId) {
    if (!flowId) return null;

    const flow = this.flows.get(flowId);

    if (!flow) {
      throw new Error(`Unknown flow: ${flowId}.`);
    }

    return flow;
  }

  buildExecutionPlan({ pipeline, flow, session, input }) {
    const steps = [];

    if (flow) {
      for (const pipelineId of flow.pipelineIds) {
        const flowPipeline = this.resolvePipeline(pipelineId);
        steps.push(...flowPipeline.steps);
      }
    }

    if (pipeline) {
      steps.push(...pipeline.steps);
    }

    if (Array.isArray(input.steps)) {
      steps.push(...input.steps);
    }

    return this.orderExecutionSteps(steps, session);
  }

  orderExecutionSteps(steps, session) {
    return [...steps].sort((a, b) => {
      const priorityA = Number.isFinite(a.priority) ? a.priority : session.priority || 0;
      const priorityB = Number.isFinite(b.priority) ? b.priority : session.priority || 0;
      return priorityB - priorityA;
    });
  }

  async coordinateSequentialExecution(steps, session, input) {
    const results = [];

    for (const step of steps) {
      const result = await this.coordinateStepExecution(step, session, input);
      results.push(result);
    }

    return results;
  }

  async coordinateParallelExecution(steps, session, input) {
    return Promise.all(
      steps.map((step) => this.coordinateStepExecution(step, session, input))
    );
  }

  async coordinateStepExecution(step, session, input) {
    const state = this.executionStates.get(session.id);

    state.currentStep = step.id;
    state.pendingSteps = state.pendingSteps.filter((id) => id !== step.id);

    this.emitInternalEvent("execution.step.started", {
      sessionId: session.id,
      stepId: step.id,
      stepType: step.type,
    });

    const routedComponent = this.routeComponent(step);
    const routedProvider = this.routeProvider(step, session, input);
    const routedMetadata = this.routeMetadata(step, session, input);
    const executionContext = this.createExecutionContext({
      step,
      session,
      input,
      routedProvider,
      routedMetadata,
    });

    const stepResult = {
      stepId: step.id,
      type: step.type,
      status: "coordinated",
      component: routedComponent?.name || routedComponent?.constructor?.name || null,
      provider: routedProvider?.id || routedProvider?.name || null,
      startedAt: this.now(),
      completedAt: null,
      metadata: {
        routed: true,
        contextPropagated: true,
        decisionLogicExecutedByManager: false,
      },
      output: null,
    };

    try {
      stepResult.output = await this.invokeComponent({
        component: routedComponent,
        step,
        executionContext,
      });

      stepResult.status = "completed";
      stepResult.completedAt = this.now();

      state.completedSteps.push(step.id);

      this.collectMetrics(session.id, stepResult);
      this.collectTelemetry(session.id, {
        event: "execution.step.completed",
        stepId: step.id,
        timestamp: this.now(),
      });

      this.emitInternalEvent("execution.step.completed", {
        sessionId: session.id,
        stepId: step.id,
      });

      return stepResult;
    } catch (error) {
      stepResult.status = "failed";
      stepResult.completedAt = this.now();
      stepResult.error = this.normalizeError(error);

      state.failedSteps.push(step.id);

      this.emitInternalEvent("execution.step.failed", {
        sessionId: session.id,
        stepId: step.id,
        error: stepResult.error,
      });

      throw error;
    }
  }

  routeComponent(step) {
    if (step.component) return step.component;

    if (step.componentName && this.routingTable.has(step.componentName)) {
      return this.routingTable.get(step.componentName);
    }

    switch (step.type) {
      case "engine":
        return this.engine;
      case "registry":
        return this.registry;
      case "metadata":
        return this.metadataManager;
      case "provider":
        return this.providerManager;
      default:
        return null;
    }
  }

  routeProvider(step, session, input) {
    if (!this.providerManager) return null;

    if (step.provider) return step.provider;

    if (typeof this.providerManager.resolveProvider === "function") {
      return this.providerManager.resolveProvider({
        tenantId: session.tenantId,
        step,
        context: input.context || session.context,
      });
    }

    if (typeof this.providerManager.getProvider === "function" && step.providerId) {
      return this.providerManager.getProvider(step.providerId);
    }

    return null;
  }

  routeMetadata(step, session, input) {
    const metadata = {
      stepMetadata: step.metadata || {},
      sessionMetadata: session.metadata || {},
      inputMetadata: input.metadata || {},
      timestamp: this.now(),
    };

    if (
      this.metadataManager &&
      typeof this.metadataManager.enrichMetadata === "function"
    ) {
      return this.metadataManager.enrichMetadata(metadata);
    }

    return metadata;
  }

  createExecutionContext({ step, session, input, routedProvider, routedMetadata }) {
    return Object.freeze({
      sessionId: session.id,
      tenantId: session.tenantId,
      userId: session.userId,
      correlationId: session.correlationId,
      scope: session.scope,
      priority: session.priority,
      step: this.clone(step),
      provider: routedProvider,
      context: this.clone(input.context || session.context || {}),
      metadata: routedMetadata,
      orchestration: {
        manager: this.managerMetadata.name,
        version: this.managerMetadata.version,
        createdAt: this.now(),
      },
    });
  }

  async invokeComponent({ component, step, executionContext }) {
    if (!component) {
      return {
        coordinated: true,
        componentAvailable: false,
        stepId: step.id,
      };
    }

    if (typeof step.handler === "function") {
      return step.handler({
        component,
        executionContext,
      });
    }

    if (typeof component.execute === "function") {
      return component.execute(executionContext);
    }

    if (typeof component.run === "function") {
      return component.run(executionContext);
    }

    if (typeof component.coordinate === "function") {
      return component.coordinate(executionContext);
    }

    return {
      coordinated: true,
      componentAvailable: true,
      callable: false,
      stepId: step.id,
    };
  }

  registerRoute(name, component) {
    if (!name) throw new Error("Route name is required.");
    if (!component) throw new Error("Route component is required.");

    this.routingTable.set(name, component);

    this.emitInternalEvent("route.registered", {
      name,
      component: component?.constructor?.name || "anonymous",
    });

    return true;
  }

  enqueueExecution(executionDescriptor = {}) {
    const item = {
      id: executionDescriptor.id || this.createId("queue"),
      priority: Number.isFinite(executionDescriptor.priority)
        ? executionDescriptor.priority
        : 0,
      scheduledAt: executionDescriptor.scheduledAt || this.now(),
      descriptor: this.clone(executionDescriptor),
      metadata: {
        queuedAt: this.now(),
      },
    };

    this.executionQueue.push(item);
    this.executionQueue.sort((a, b) => b.priority - a.priority);

    this.emitInternalEvent("execution.enqueued", {
      queueId: item.id,
      priority: item.priority,
    });

    return this.clone(item);
  }

  dequeueExecution() {
    const item = this.executionQueue.shift() || null;

    if (item) {
      this.emitInternalEvent("execution.dequeued", {
        queueId: item.id,
      });
    }

    return item;
  }

  cancelExecution(sessionId, reason = "cancelled") {
    const state = this.executionStates.get(sessionId);

    if (!state) {
      throw new Error(`Unknown execution session: ${sessionId}.`);
    }

    state.status = "cancelled";
    state.cancelledAt = this.now();
    state.cancellationMetadata = {
      ...state.cancellationMetadata,
      requested: true,
      reason,
    };

    this.updateSessionStatus(sessionId, "cancelled");

    this.emitInternalEvent("execution.cancelled", {
      sessionId,
      reason,
    });

    return this.clone(state);
  }

  updateSessionStatus(sessionId, status) {
    const session = this.sessions.get(sessionId);
    const state = this.executionStates.get(sessionId);

    if (!session || !state) {
      throw new Error(`Unknown execution session: ${sessionId}.`);
    }

    session.status = status;
    session.lifecycle.push({
      status,
      timestamp: this.now(),
    });

    state.status = status;

    if (status === "running" && !state.startedAt) {
      state.startedAt = this.now();
    }

    if (status === "completed") {
      state.completedAt = this.now();
    }
  }

  collectMetrics(sessionId, stepResult) {
    if (!this.config.enableMetrics) return;

    const current = this.metrics.get(sessionId) || {
      completedSteps: 0,
      failedSteps: 0,
      lastUpdatedAt: null,
    };

    if (stepResult.status === "completed") current.completedSteps += 1;
    if (stepResult.status === "failed") current.failedSteps += 1;

    current.lastUpdatedAt = this.now();

    this.metrics.set(sessionId, current);
  }

  collectTelemetry(sessionId, event) {
    if (!this.config.enableTelemetry) return;

    const telemetryEvent = {
      sessionId,
      ...event,
    };

    this.telemetry.push(telemetryEvent);

    const state = this.executionStates.get(sessionId);
    if (state) {
      state.telemetry.push(telemetryEvent);
    }
  }

  onLifecycleEvent(eventName, listener) {
    if (!this.lifecycleListeners.has(eventName)) {
      this.lifecycleListeners.set(eventName, new Set());
    }

    this.lifecycleListeners.get(eventName).add(listener);

    return () => {
      this.lifecycleListeners.get(eventName)?.delete(listener);
    };
  }

  emitInternalEvent(eventName, payload = {}) {
    const event = {
      eventName,
      payload,
      timestamp: this.now(),
      source: this.managerMetadata.name,
    };

    if (this.config.enableEventRouting && this.eventBus) {
      if (typeof this.eventBus.emit === "function") {
        this.eventBus.emit(eventName, event);
      } else if (typeof this.eventBus.publish === "function") {
        this.eventBus.publish(eventName, event);
      }
    }

    const listeners = this.lifecycleListeners.get(eventName);
    if (listeners) {
      for (const listener of listeners) {
        listener(event);
      }
    }

    return event;
  }

  getExecutionState(sessionId) {
    return this.clone(this.executionStates.get(sessionId) || null);
  }

  getExecutionSession(sessionId) {
    return this.clone(this.sessions.get(sessionId) || null);
  }

  queryExecutions(criteria = {}) {
    return [...this.sessions.values()]
      .filter((session) => {
        if (criteria.tenantId && session.tenantId !== criteria.tenantId) return false;
        if (criteria.status && session.status !== criteria.status) return false;
        if (criteria.pipelineId && session.pipelineId !== criteria.pipelineId) return false;
        if (criteria.flowId && session.flowId !== criteria.flowId) return false;
        if (criteria.correlationId && session.correlationId !== criteria.correlationId) return false;
        return true;
      })
      .map((session) => this.clone(session));
  }

  searchPipelines(searchText = "") {
    const query = String(searchText).toLowerCase();

    return [...this.pipelines.values()].filter((pipeline) => {
      return (
        pipeline.id.toLowerCase().includes(query) ||
        pipeline.name.toLowerCase().includes(query) ||
        pipeline.description.toLowerCase().includes(query)
      );
    });
  }

  exportState() {
    return {
      managerMetadata: this.managerMetadata,
      config: this.config,
      pipelines: [...this.pipelines.values()],
      flows: [...this.flows.values()],
      sessions: [...this.sessions.values()],
      executionStates: [...this.executionStates.values()],
      executionQueue: [...this.executionQueue],
      metrics: [...this.metrics.entries()],
      telemetry: [...this.telemetry],
      exportedAt: this.now(),
    };
  }

  importState(state = {}) {
    this.assertObject(state, "state");

    if (Array.isArray(state.pipelines)) {
      for (const pipeline of state.pipelines) {
        this.pipelines.set(pipeline.id, Object.freeze({ ...pipeline }));
      }
    }

    if (Array.isArray(state.flows)) {
      for (const flow of state.flows) {
        this.flows.set(flow.id, Object.freeze({ ...flow }));
      }
    }

    if (Array.isArray(state.sessions)) {
      for (const session of state.sessions) {
        this.sessions.set(session.id, { ...session });
      }
    }

    if (Array.isArray(state.executionStates)) {
      for (const executionState of state.executionStates) {
        this.executionStates.set(executionState.sessionId, { ...executionState });
      }
    }

    if (Array.isArray(state.executionQueue)) {
      this.executionQueue = [...state.executionQueue];
    }

    if (Array.isArray(state.metrics)) {
      this.metrics = new Map(state.metrics);
    }

    if (Array.isArray(state.telemetry)) {
      this.telemetry = [...state.telemetry];
    }

    this.emitInternalEvent("orchestration.state.imported", {
      importedAt: this.now(),
    });

    return true;
  }

  serialize() {
    return JSON.stringify(this.exportState());
  }

  static deserialize(serializedState, dependencies = {}) {
    const manager = new AIDecisionOrchestrationManager(dependencies);
    manager.importState(JSON.parse(serializedState));
    return manager;
  }

  getSDK() {
    return Object.freeze({
      registerPipeline: this.registerPipeline.bind(this),
      discoverPipelines: this.discoverPipelines.bind(this),
      registerFlow: this.registerFlow.bind(this),
      discoverFlows: this.discoverFlows.bind(this),
      createExecutionSession: this.createExecutionSession.bind(this),
      orchestrate: this.orchestrate.bind(this),
      enqueueExecution: this.enqueueExecution.bind(this),
      dequeueExecution: this.dequeueExecution.bind(this),
      cancelExecution: this.cancelExecution.bind(this),
      queryExecutions: this.queryExecutions.bind(this),
      getExecutionState: this.getExecutionState.bind(this),
      exportState: this.exportState.bind(this),
      importState: this.importState.bind(this),
      serialize: this.serialize.bind(this),
    });
  }

  normalizeError(error) {
    return {
      name: error?.name || "Error",
      message: error?.message || String(error),
      stack: error?.stack || null,
      timestamp: this.now(),
    };
  }

  clone(value) {
    if (value === null || value === undefined) return value;
    return JSON.parse(JSON.stringify(value));
  }

  assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${name} must be an object.`);
    }
  }
}

export default AIDecisionOrchestrationManager;