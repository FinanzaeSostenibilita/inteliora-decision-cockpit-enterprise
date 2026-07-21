/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightOrchestrationManager.js
 *
 * Enterprise orchestration manager for AI Insight workflows.
 */

export class AIInsightOrchestrationManager {
  constructor({
    engine,
    registry,
    metadataManager,
    providerManager,
    logger = console,
    eventBus = null,
    metrics = null,
    telemetry = null,
    config = {}
  } = {}) {
    if (!engine) throw new Error('AIInsightOrchestrationManager requires AIInsightEngine.');
    if (!registry) throw new Error('AIInsightOrchestrationManager requires AIInsightRegistry.');
    if (!metadataManager) throw new Error('AIInsightOrchestrationManager requires AIInsightMetadataManager.');
    if (!providerManager) throw new Error('AIInsightOrchestrationManager requires AIInsightProviderManager.');

    this.engine = engine;
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.providerManager = providerManager;

    this.logger = logger;
    this.eventBus = eventBus;
    this.metrics = metrics;
    this.telemetry = telemetry;

    this.config = Object.freeze({
      defaultTimeoutMs: 60000,
      maxRetries: 3,
      retryDelayMs: 500,
      maxParallelism: 8,
      enableAuditTrail: true,
      enableTelemetry: true,
      enableMetrics: true,
      enableCircuitBreaker: true,
      circuitBreakerFailureThreshold: 5,
      circuitBreakerCooldownMs: 30000,
      ...config
    });

    this.sessions = new Map();
    this.executionPlans = new Map();
    this.workflowStates = new Map();
    this.circuitBreakers = new Map();
    this.queue = [];
    this.activeExecutions = new Set();
    this.listeners = new Map();
  }

  async orchestrateWorkflow(workflowDefinition, executionContext = {}) {
    this.#validateWorkflowDefinition(workflowDefinition);

    const session = this.#createSession(workflowDefinition, executionContext);
    const plan = await this.createExecutionPlan(workflowDefinition, session.context);

    this.sessions.set(session.id, session);
    this.executionPlans.set(plan.id, plan);
    this.workflowStates.set(session.id, {
      status: 'CREATED',
      currentStep: null,
      completedSteps: [],
      failedSteps: [],
      startedAt: null,
      completedAt: null
    });

    this.#emit('workflow.created', { session, plan });

    try {
      this.#updateState(session.id, { status: 'RUNNING', startedAt: new Date().toISOString() });

      const result = await this.#executePlan(plan, session);

      this.#updateState(session.id, {
        status: 'COMPLETED',
        completedAt: new Date().toISOString()
      });

      this.#audit(session, 'WORKFLOW_COMPLETED', { planId: plan.id });
      this.#emit('workflow.completed', { session, plan, result });

      return {
        sessionId: session.id,
        planId: plan.id,
        status: 'COMPLETED',
        result,
        auditTrail: session.auditTrail
      };
    } catch (error) {
      this.#updateState(session.id, {
        status: 'FAILED',
        completedAt: new Date().toISOString(),
        error: this.#normalizeError(error)
      });

      await this.#runCompensation(plan, session, error);

      this.#audit(session, 'WORKFLOW_FAILED', { error: this.#normalizeError(error) });
      this.#emit('workflow.failed', { session, plan, error });

      throw error;
    } finally {
      this.activeExecutions.delete(session.id);
    }
  }

  async createExecutionPlan(workflowDefinition, context = {}) {
    const nodes = await this.#resolveNodes(workflowDefinition, context);
    const graph = this.#buildExecutionGraph(nodes);
    const strategy = this.#resolveExecutionStrategy(workflowDefinition, graph);

    const plan = Object.freeze({
      id: this.#id('plan'),
      workflowId: workflowDefinition.id || this.#id('workflow'),
      name: workflowDefinition.name || 'AI Insight Workflow',
      strategy,
      graph,
      nodes,
      createdAt: new Date().toISOString(),
      tenantId: context.tenantId || null,
      priority: workflowDefinition.priority || 'NORMAL',
      timeoutMs: workflowDefinition.timeoutMs || this.config.defaultTimeoutMs
    });

    this.executionPlans.set(plan.id, plan);
    this.#emit('plan.created', { plan });

    return plan;
  }

  async cancelSession(sessionId, reason = 'Cancelled by request') {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Execution session not found: ${sessionId}`);

    session.cancelled = true;
    session.cancelReason = reason;

    this.#updateState(sessionId, {
      status: 'CANCELLED',
      completedAt: new Date().toISOString(),
      cancelReason: reason
    });

    this.#audit(session, 'SESSION_CANCELLED', { reason });
    this.#emit('session.cancelled', { sessionId, reason });

    return {
      sessionId,
      status: 'CANCELLED',
      reason
    };
  }

  getSession(sessionId) {
    return this.sessions.get(sessionId) || null;
  }

  getWorkflowState(sessionId) {
    return this.workflowStates.get(sessionId) || null;
  }

  getExecutionPlan(planId) {
    return this.executionPlans.get(planId) || null;
  }

  getHealth() {
    return {
      status: 'HEALTHY',
      activeExecutions: this.activeExecutions.size,
      queuedExecutions: this.queue.length,
      sessions: this.sessions.size,
      executionPlans: this.executionPlans.size,
      circuitBreakers: Array.from(this.circuitBreakers.entries()).map(([key, value]) => ({
        provider: key,
        state: value.state,
        failures: value.failures,
        lastFailureAt: value.lastFailureAt
      })),
      timestamp: new Date().toISOString()
    };
  }

  on(eventName, listener) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(listener);

    return () => {
      this.listeners.get(eventName)?.delete(listener);
    };
  }

  async #executePlan(plan, session) {
    this.activeExecutions.add(session.id);

    if (plan.strategy === 'SEQUENTIAL') {
      return this.#executeSequential(plan, session);
    }

    if (plan.strategy === 'PARALLEL') {
      return this.#executeParallel(plan, session);
    }

    if (plan.strategy === 'DAG') {
      return this.#executeDAG(plan, session);
    }

    throw new Error(`Unsupported execution strategy: ${plan.strategy}`);
  }

  async #executeSequential(plan, session) {
    const results = {};

    for (const node of plan.nodes) {
      this.#assertNotCancelled(session);
      this.#updateState(session.id, { currentStep: node.id });

      results[node.id] = await this.#executeNode(node, session, results);

      this.#markStepCompleted(session.id, node.id);
    }

    return results;
  }

  async #executeParallel(plan, session) {
    const results = {};
    const chunks = this.#chunk(plan.nodes, this.config.maxParallelism);

    for (const chunk of chunks) {
      this.#assertNotCancelled(session);

      const chunkResults = await Promise.all(
        chunk.map(async node => {
          const result = await this.#executeNode(node, session, results);
          this.#markStepCompleted(session.id, node.id);
          return [node.id, result];
        })
      );

      for (const [nodeId, result] of chunkResults) {
        results[nodeId] = result;
      }
    }

    return results;
  }

  async #executeDAG(plan, session) {
    const results = {};
    const completed = new Set();
    const remaining = new Map(plan.nodes.map(node => [node.id, node]));

    while (remaining.size > 0) {
      this.#assertNotCancelled(session);

      const ready = Array.from(remaining.values()).filter(node =>
        node.dependencies.every(dep => completed.has(dep))
      );

      if (ready.length === 0) {
        throw new Error('DAG execution deadlock detected. Check workflow dependencies.');
      }

      const chunkResults = await Promise.all(
        ready.slice(0, this.config.maxParallelism).map(async node => {
          const result = await this.#executeNode(node, session, results);
          return [node.id, result];
        })
      );

      for (const [nodeId, result] of chunkResults) {
        results[nodeId] = result;
        completed.add(nodeId);
        remaining.delete(nodeId);
        this.#markStepCompleted(session.id, nodeId);
      }
    }

    return results;
  }

  async #executeNode(node, session, previousResults) {
    const provider = await this.#resolveProvider(node, session.context);

    this.#guardCircuitBreaker(provider);

    const executionPayload = {
      insightType: node.insightType,
      input: node.input,
      context: {
        ...session.context,
        nodeId: node.id,
        workflowId: session.workflowId,
        sessionId: session.id,
        previousResults,
        provider
      },
      options: node.options || {}
    };

    return this.#executeWithRetry(
      async () => {
        const result = await this.#withTimeout(
          this.#delegateToEngine(executionPayload),
          node.timeoutMs || session.timeoutMs || this.config.defaultTimeoutMs
        );

        this.#recordProviderSuccess(provider);
        this.#collectMetrics('node.completed', { nodeId: node.id, provider });

        return result;
      },
      {
        retries: node.retries ?? this.config.maxRetries,
        provider,
        node,
        session
      }
    );
  }

  async #delegateToEngine(payload) {
    if (typeof this.engine.executeInsight === 'function') {
      return this.engine.executeInsight(payload);
    }

    if (typeof this.engine.execute === 'function') {
      return this.engine.execute(payload);
    }

    if (typeof this.engine.run === 'function') {
      return this.engine.run(payload);
    }

    throw new Error('AIInsightEngine does not expose a compatible execution method.');
  }

  async #resolveProvider(node, context) {
    const capability = node.capability || node.insightType;

    if (typeof this.providerManager.resolveProvider === 'function') {
      return this.providerManager.resolveProvider({
        capability,
        tenantId: context.tenantId,
        userId: context.userId,
        securityContext: context.securityContext,
        preferences: node.providerPreferences || {}
      });
    }

    if (typeof this.providerManager.selectProvider === 'function') {
      return this.providerManager.selectProvider(capability, context);
    }

    if (typeof this.providerManager.getProvider === 'function') {
      return this.providerManager.getProvider(capability);
    }

    throw new Error('AIInsightProviderManager does not expose a compatible provider resolution method.');
  }

  async #resolveNodes(workflowDefinition, context) {
    const rawNodes = workflowDefinition.nodes || workflowDefinition.steps || [];

    if (!Array.isArray(rawNodes) || rawNodes.length === 0) {
      throw new Error('Workflow definition must contain at least one node.');
    }

    return Promise.all(
      rawNodes.map(async (node, index) => {
        const insightType = node.insightType || node.type;

        if (!insightType) {
          throw new Error(`Workflow node at index ${index} requires an insightType.`);
        }

        await this.#validateInsightAvailability(insightType);

        return Object.freeze({
          id: node.id || this.#id(`node_${index}`),
          insightType,
          capability: node.capability || insightType,
          input: node.input || {},
          dependencies: Array.isArray(node.dependencies) ? node.dependencies : [],
          options: node.options || {},
          timeoutMs: node.timeoutMs,
          retries: node.retries,
          compensation: node.compensation || null,
          providerPreferences: node.providerPreferences || {},
          metadata: await this.#resolveMetadata(insightType, context)
        });
      })
    );
  }

  async #validateInsightAvailability(insightType) {
    if (typeof this.registry.has === 'function') {
      const exists = await this.registry.has(insightType);
      if (!exists) throw new Error(`Insight type not registered: ${insightType}`);
      return;
    }

    if (typeof this.registry.get === 'function') {
      const entry = await this.registry.get(insightType);
      if (!entry) throw new Error(`Insight type not registered: ${insightType}`);
    }
  }

  async #resolveMetadata(insightType, context) {
    if (typeof this.metadataManager.getMetadata === 'function') {
      return this.metadataManager.getMetadata(insightType, context);
    }

    if (typeof this.metadataManager.resolve === 'function') {
      return this.metadataManager.resolve(insightType, context);
    }

    return {};
  }

  #buildExecutionGraph(nodes) {
    const nodeIds = new Set(nodes.map(node => node.id));

    for (const node of nodes) {
      for (const dependency of node.dependencies) {
        if (!nodeIds.has(dependency)) {
          throw new Error(`Node ${node.id} depends on unknown node ${dependency}.`);
        }
      }
    }

    this.#assertAcyclic(nodes);

    return Object.freeze({
      nodes: nodes.map(node => node.id),
      edges: nodes.flatMap(node =>
        node.dependencies.map(dep => ({
          from: dep,
          to: node.id
        }))
      )
    });
  }

  #assertAcyclic(nodes) {
    const visiting = new Set();
    const visited = new Set();
    const byId = new Map(nodes.map(node => [node.id, node]));

    const visit = node => {
      if (visiting.has(node.id)) {
        throw new Error(`Circular dependency detected at node ${node.id}.`);
      }

      if (visited.has(node.id)) return;

      visiting.add(node.id);

      for (const depId of node.dependencies) {
        visit(byId.get(depId));
      }

      visiting.delete(node.id);
      visited.add(node.id);
    };

    nodes.forEach(visit);
  }

  #resolveExecutionStrategy(workflowDefinition, graph) {
    if (workflowDefinition.strategy) {
      return workflowDefinition.strategy;
    }

    if (graph.edges.length > 0) {
      return 'DAG';
    }

    if (workflowDefinition.parallel === true) {
      return 'PARALLEL';
    }

    return 'SEQUENTIAL';
  }

  async #executeWithRetry(operation, { retries, provider, node, session }) {
    let lastError;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        this.#audit(session, 'NODE_ATTEMPT_STARTED', {
          nodeId: node.id,
          provider,
          attempt
        });

        return await operation();
      } catch (error) {
        lastError = error;
        this.#recordProviderFailure(provider);

        this.#audit(session, 'NODE_ATTEMPT_FAILED', {
          nodeId: node.id,
          provider,
          attempt,
          error: this.#normalizeError(error)
        });

        if (attempt >= retries) break;

        await this.#delay(this.config.retryDelayMs * (attempt + 1));
      }
    }

    this.#markStepFailed(session.id, node.id, lastError);
    throw lastError;
  }

  async #runCompensation(plan, session, cause) {
    const completedSteps = this.workflowStates.get(session.id)?.completedSteps || [];
    const completedNodes = plan.nodes
      .filter(node => completedSteps.includes(node.id))
      .reverse();

    for (const node of completedNodes) {
      if (!node.compensation) continue;

      try {
        if (typeof node.compensation === 'function') {
          await node.compensation({
            session,
            node,
            cause,
            context: session.context
          });
        }

        this.#audit(session, 'COMPENSATION_COMPLETED', { nodeId: node.id });
      } catch (error) {
        this.#audit(session, 'COMPENSATION_FAILED', {
          nodeId: node.id,
          error: this.#normalizeError(error)
        });
      }
    }
  }

  #createSession(workflowDefinition, executionContext) {
    const now = new Date().toISOString();

    return {
      id: this.#id('session'),
      workflowId: workflowDefinition.id || this.#id('workflow'),
      createdAt: now,
      timeoutMs: workflowDefinition.timeoutMs || this.config.defaultTimeoutMs,
      cancelled: false,
      cancelReason: null,
      context: Object.freeze({
        tenantId: executionContext.tenantId || null,
        userId: executionContext.userId || null,
        securityContext: executionContext.securityContext || {},
        aiContext: executionContext.aiContext || {},
        requestContext: executionContext.requestContext || {},
        correlationId: executionContext.correlationId || this.#id('correlation')
      }),
      auditTrail: []
    };
  }

  #validateWorkflowDefinition(workflowDefinition) {
    if (!workflowDefinition || typeof workflowDefinition !== 'object') {
      throw new Error('Workflow definition must be an object.');
    }

    const nodes = workflowDefinition.nodes || workflowDefinition.steps;

    if (!Array.isArray(nodes) || nodes.length === 0) {
      throw new Error('Workflow definition requires nodes or steps.');
    }
  }

  #withTimeout(promise, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Execution timed out after ${timeoutMs}ms.`));
      }, timeoutMs);

      Promise.resolve(promise)
        .then(value => {
          clearTimeout(timeout);
          resolve(value);
        })
        .catch(error => {
          clearTimeout(timeout);
          reject(error);
        });
    });
  }

  #guardCircuitBreaker(provider) {
    if (!this.config.enableCircuitBreaker) return;

    const key = this.#providerKey(provider);
    const breaker = this.circuitBreakers.get(key);

    if (!breaker) return;

    if (breaker.state === 'OPEN') {
      const elapsed = Date.now() - breaker.lastFailureAt;

      if (elapsed < this.config.circuitBreakerCooldownMs) {
        throw new Error(`Circuit breaker is OPEN for provider ${key}.`);
      }

      breaker.state = 'HALF_OPEN';
    }
  }

  #recordProviderSuccess(provider) {
    const key = this.#providerKey(provider);

    this.circuitBreakers.set(key, {
      state: 'CLOSED',
      failures: 0,
      lastFailureAt: null
    });
  }

  #recordProviderFailure(provider) {
    if (!this.config.enableCircuitBreaker) return;

    const key = this.#providerKey(provider);
    const current = this.circuitBreakers.get(key) || {
      state: 'CLOSED',
      failures: 0,
      lastFailureAt: null
    };

    const failures = current.failures + 1;

    this.circuitBreakers.set(key, {
      state:
        failures >= this.config.circuitBreakerFailureThreshold
          ? 'OPEN'
          : current.state,
      failures,
      lastFailureAt: Date.now()
    });
  }

  #providerKey(provider) {
    if (typeof provider === 'string') return provider;
    return provider?.id || provider?.name || 'default-provider';
  }

  #updateState(sessionId, patch) {
    const current = this.workflowStates.get(sessionId) || {};

    this.workflowStates.set(sessionId, {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString()
    });

    this.#emit('state.updated', {
      sessionId,
      state: this.workflowStates.get(sessionId)
    });
  }

  #markStepCompleted(sessionId, nodeId) {
    const state = this.workflowStates.get(sessionId);

    this.workflowStates.set(sessionId, {
      ...state,
      currentStep: null,
      completedSteps: [...state.completedSteps, nodeId],
      updatedAt: new Date().toISOString()
    });
  }

  #markStepFailed(sessionId, nodeId, error) {
    const state = this.workflowStates.get(sessionId);

    this.workflowStates.set(sessionId, {
      ...state,
      currentStep: null,
      failedSteps: [
        ...state.failedSteps,
        {
          nodeId,
          error: this.#normalizeError(error),
          failedAt: new Date().toISOString()
        }
      ],
      updatedAt: new Date().toISOString()
    });
  }

  #assertNotCancelled(session) {
    if (session.cancelled) {
      throw new Error(`Execution session cancelled: ${session.cancelReason}`);
    }
  }

  #audit(session, action, payload = {}) {
    if (!this.config.enableAuditTrail) return;

    session.auditTrail.push({
      action,
      payload,
      timestamp: new Date().toISOString(),
      correlationId: session.context.correlationId,
      tenantId: session.context.tenantId,
      userId: session.context.userId
    });
  }

  #collectMetrics(name, payload = {}) {
    if (!this.config.enableMetrics || !this.metrics) return;

    if (typeof this.metrics.increment === 'function') {
      this.metrics.increment(name, payload);
    }

    if (typeof this.metrics.record === 'function') {
      this.metrics.record(name, payload);
    }
  }

  #emit(eventName, payload = {}) {
    const eventPayload = {
      eventName,
      payload,
      timestamp: new Date().toISOString()
    };

    if (this.eventBus?.publish) {
      this.eventBus.publish(eventName, eventPayload);
    }

    if (this.config.enableTelemetry && this.telemetry?.track) {
      this.telemetry.track(eventName, eventPayload);
    }

    const listeners = this.listeners.get(eventName);

    if (listeners) {
      for (const listener of listeners) {
        listener(eventPayload);
      }
    }
  }

  #normalizeError(error) {
    return {
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack || null
    };
  }

  #chunk(items, size) {
    const chunks = [];

    for (let index = 0; index < items.length; index += size) {
      chunks.push(items.slice(index, index + size));
    }

    return chunks;
  }

  #delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  #id(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default AIInsightOrchestrationManager;