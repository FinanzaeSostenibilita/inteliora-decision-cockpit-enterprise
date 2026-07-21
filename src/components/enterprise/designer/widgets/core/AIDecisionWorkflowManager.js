/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIDecisionWorkflowManager.js
 *
 * Enterprise Workflow Manager for the AI Decision Layer.
 *
 * This component manages workflow definitions, lifecycle metadata,
 * workflow state, routing metadata, dependencies, priorities,
 * scheduling metadata, execution context propagation, observability
 * metadata, import/export and enterprise query APIs.
 *
 * It does not execute decisions.
 * It does not apply policies.
 * It does not perform governance, compliance, audit, explainability,
 * trust, transparency, simulations or optimizations.
 */

class AIDecisionWorkflowManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'inteliora-ai-decision-workflow-manager';
    this.version = options.version || '1.0.0';
    this.tenantId = options.tenantId || 'default';

    this.clock = options.clock || (() => new Date().toISOString());
    this.idGenerator =
      options.idGenerator ||
      (() =>
        `workflow_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`);

    this.eventBus = options.eventBus || null;
    this.logger = options.logger || console;
    this.telemetry = options.telemetry || null;

    this.workflows = new Map();
    this.workflowVersions = new Map();
    this.workflowTemplates = new Map();
    this.workflowSessions = new Map();
    this.workflowStates = new Map();
    this.workflowQueues = new Map();
    this.workflowIndexes = {
      byTenant: new Map(),
      byStatus: new Map(),
      byScope: new Map(),
      byProvider: new Map(),
      byEngine: new Map(),
      byTag: new Map()
    };

    this.defaultTimeoutMs = options.defaultTimeoutMs || 300000;
    this.defaultRetryPolicy = Object.freeze({
      maxRetries: 0,
      retryDelayMs: 0,
      backoffStrategy: 'none'
    });

    this.statuses = Object.freeze({
      REGISTERED: 'registered',
      READY: 'ready',
      SCHEDULED: 'scheduled',
      QUEUED: 'queued',
      RUNNING: 'running',
      PAUSED: 'paused',
      COMPLETED: 'completed',
      CANCELLED: 'cancelled',
      FAILED: 'failed',
      RECOVERING: 'recovering',
      FAILED_OVER: 'failed_over'
    });

    this.executionModes = Object.freeze({
      SEQUENTIAL: 'sequential',
      PARALLEL: 'parallel',
      ASYNC: 'async',
      SYNC: 'sync',
      HYBRID: 'hybrid'
    });

    Object.seal(this);
  }

  registerWorkflow(definition = {}) {
    const normalized = this.#normalizeWorkflowDefinition(definition);
    this.#validateWorkflowDefinition(normalized);

    const workflowId = normalized.workflowId || this.idGenerator();
    const now = this.clock();

    const workflow = Object.freeze({
      ...normalized,
      workflowId,
      tenantId: normalized.tenantId || this.tenantId,
      version: normalized.version || '1.0.0',
      status: this.statuses.REGISTERED,
      lifecycle: Object.freeze({
        createdAt: now,
        updatedAt: now,
        registeredAt: now,
        activatedAt: null,
        retiredAt: null
      }),
      executionMetadata: Object.freeze({
        mode: normalized.executionMode || this.executionModes.SEQUENTIAL,
        timeoutMs: normalized.timeoutMs || this.defaultTimeoutMs,
        retryPolicy: Object.freeze({
          ...this.defaultRetryPolicy,
          ...(normalized.retryPolicy || {})
        }),
        cancellation: Object.freeze(normalized.cancellation || {}),
        recovery: Object.freeze(normalized.recovery || {}),
        failover: Object.freeze(normalized.failover || {})
      }),
      observability: Object.freeze({
        logging: Object.freeze(normalized.logging || {}),
        monitoring: Object.freeze(normalized.monitoring || {}),
        metrics: Object.freeze(normalized.metrics || {}),
        telemetry: Object.freeze(normalized.telemetry || {})
      })
    });

    this.workflows.set(workflowId, workflow);
    this.#indexWorkflow(workflow);
    this.#registerVersion(workflow);
    this.#emit('workflow.registered', { workflowId, tenantId: workflow.tenantId });

    return workflow;
  }

  registerTemplate(template = {}) {
    if (!template.templateId && !template.name) {
      throw new Error('Workflow template requires templateId or name.');
    }

    const templateId = template.templateId || this.idGenerator();
    const now = this.clock();

    const normalizedTemplate = Object.freeze({
      templateId,
      tenantId: template.tenantId || this.tenantId,
      name: template.name || templateId,
      description: template.description || '',
      version: template.version || '1.0.0',
      definition: Object.freeze(template.definition || {}),
      metadata: Object.freeze(template.metadata || {}),
      tags: Object.freeze(Array.isArray(template.tags) ? template.tags : []),
      createdAt: now,
      updatedAt: now
    });

    this.workflowTemplates.set(templateId, normalizedTemplate);
    this.#emit('workflow.template.registered', { templateId });

    return normalizedTemplate;
  }

  createWorkflowFromTemplate(templateId, overrides = {}) {
    const template = this.workflowTemplates.get(templateId);

    if (!template) {
      throw new Error(`Workflow template not found: ${templateId}`);
    }

    return this.registerWorkflow({
      ...template.definition,
      ...overrides,
      metadata: {
        ...(template.metadata || {}),
        ...(overrides.metadata || {}),
        sourceTemplateId: templateId
      }
    });
  }

  activateWorkflow(workflowId) {
    return this.#transitionWorkflow(workflowId, this.statuses.READY, {
      activatedAt: this.clock()
    });
  }

  scheduleWorkflow(workflowId, schedulingMetadata = {}) {
    const workflow = this.#getWorkflowOrThrow(workflowId);

    const scheduled = this.#replaceWorkflow(workflowId, {
      ...workflow,
      status: this.statuses.SCHEDULED,
      scheduling: Object.freeze({
        ...(workflow.scheduling || {}),
        ...schedulingMetadata,
        scheduledAt: this.clock()
      }),
      lifecycle: Object.freeze({
        ...workflow.lifecycle,
        updatedAt: this.clock()
      })
    });

    this.#emit('workflow.scheduled', { workflowId });

    return scheduled;
  }

  enqueueWorkflow(workflowId, queueName = 'default', queueMetadata = {}) {
    const workflow = this.#getWorkflowOrThrow(workflowId);
    const queueKey = `${workflow.tenantId}:${queueName}`;

    if (!this.workflowQueues.has(queueKey)) {
      this.workflowQueues.set(queueKey, []);
    }

    const queueItem = Object.freeze({
      workflowId,
      queueName,
      tenantId: workflow.tenantId,
      priority: workflow.priority || 0,
      metadata: Object.freeze(queueMetadata),
      queuedAt: this.clock()
    });

    const queue = this.workflowQueues.get(queueKey);
    queue.push(queueItem);
    queue.sort((a, b) => b.priority - a.priority);

    this.#transitionWorkflow(workflowId, this.statuses.QUEUED);
    this.#emit('workflow.queued', { workflowId, queueName });

    return queueItem;
  }

  createSession(workflowId, context = {}) {
    const workflow = this.#getWorkflowOrThrow(workflowId);
    const sessionId = this.idGenerator();
    const now = this.clock();

    const session = Object.freeze({
      sessionId,
      workflowId,
      tenantId: workflow.tenantId,
      context: Object.freeze({
        workflowContext: Object.freeze(context.workflowContext || {}),
        executionContext: Object.freeze(context.executionContext || {}),
        providerContext: Object.freeze(context.providerContext || {}),
        engineContext: Object.freeze(context.engineContext || {}),
        correlationId: context.correlationId || sessionId
      }),
      status: this.statuses.READY,
      progress: Object.freeze({
        percentage: 0,
        currentStep: null,
        completedSteps: Object.freeze([]),
        pendingSteps: Object.freeze(workflow.steps || [])
      }),
      createdAt: now,
      updatedAt: now
    });

    this.workflowSessions.set(sessionId, session);
    this.workflowStates.set(sessionId, Object.freeze({}));

    this.#emit('workflow.session.created', { workflowId, sessionId });

    return session;
  }

  updateSessionState(sessionId, statePatch = {}, progressPatch = {}) {
    const session = this.workflowSessions.get(sessionId);

    if (!session) {
      throw new Error(`Workflow session not found: ${sessionId}`);
    }

    const previousState = this.workflowStates.get(sessionId) || {};
    const nextState = Object.freeze({
      ...previousState,
      ...statePatch,
      updatedAt: this.clock()
    });

    const nextSession = Object.freeze({
      ...session,
      progress: Object.freeze({
        ...session.progress,
        ...progressPatch
      }),
      updatedAt: this.clock()
    });

    this.workflowStates.set(sessionId, nextState);
    this.workflowSessions.set(sessionId, nextSession);

    this.#emit('workflow.session.state.updated', {
      workflowId: session.workflowId,
      sessionId
    });

    return {
      session: nextSession,
      state: nextState
    };
  }

  markSessionStatus(sessionId, status, metadata = {}) {
    const session = this.workflowSessions.get(sessionId);

    if (!session) {
      throw new Error(`Workflow session not found: ${sessionId}`);
    }

    if (!Object.values(this.statuses).includes(status)) {
      throw new Error(`Unsupported workflow session status: ${status}`);
    }

    const updated = Object.freeze({
      ...session,
      status,
      statusMetadata: Object.freeze(metadata),
      updatedAt: this.clock()
    });

    this.workflowSessions.set(sessionId, updated);

    this.#emit('workflow.session.status.changed', {
      workflowId: session.workflowId,
      sessionId,
      status
    });

    return updated;
  }

  cancelWorkflow(workflowId, cancellationMetadata = {}) {
    return this.#transitionWorkflow(workflowId, this.statuses.CANCELLED, {
      cancellationMetadata: Object.freeze({
        ...cancellationMetadata,
        cancelledAt: this.clock()
      })
    });
  }

  markWorkflowFailed(workflowId, failureMetadata = {}) {
    return this.#transitionWorkflow(workflowId, this.statuses.FAILED, {
      failureMetadata: Object.freeze({
        ...failureMetadata,
        failedAt: this.clock()
      })
    });
  }

  markWorkflowCompleted(workflowId, completionMetadata = {}) {
    return this.#transitionWorkflow(workflowId, this.statuses.COMPLETED, {
      completionMetadata: Object.freeze({
        ...completionMetadata,
        completedAt: this.clock()
      })
    });
  }

  getWorkflow(workflowId) {
    return this.workflows.get(workflowId) || null;
  }

  getSession(sessionId) {
    return this.workflowSessions.get(sessionId) || null;
  }

  getSessionState(sessionId) {
    return this.workflowStates.get(sessionId) || null;
  }

  listWorkflows(filter = {}) {
    return Array.from(this.workflows.values()).filter((workflow) =>
      this.#matchesFilter(workflow, filter)
    );
  }

  searchWorkflows(query = '') {
    const normalizedQuery = String(query).toLowerCase();

    return Array.from(this.workflows.values()).filter((workflow) => {
      const searchable = [
        workflow.workflowId,
        workflow.name,
        workflow.description,
        workflow.scope,
        workflow.status,
        ...(workflow.tags || [])
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(normalizedQuery);
    });
  }

  getWorkflowVersions(workflowName) {
    return this.workflowVersions.get(workflowName) || [];
  }

  getQueue(queueName = 'default', tenantId = this.tenantId) {
    return Object.freeze([
      ...(this.workflowQueues.get(`${tenantId}:${queueName}`) || [])
    ]);
  }

  exportWorkflow(workflowId) {
    const workflow = this.#getWorkflowOrThrow(workflowId);

    return JSON.stringify(
      {
        exportedAt: this.clock(),
        managerId: this.managerId,
        managerVersion: this.version,
        workflow
      },
      null,
      2
    );
  }

  importWorkflow(serializedWorkflow) {
    const parsed =
      typeof serializedWorkflow === 'string'
        ? JSON.parse(serializedWorkflow)
        : serializedWorkflow;

    const definition = parsed.workflow || parsed;

    return this.registerWorkflow({
      ...definition,
      workflowId: definition.workflowId || this.idGenerator(),
      importedAt: this.clock()
    });
  }

  serialize() {
    return JSON.stringify(
      {
        managerId: this.managerId,
        version: this.version,
        tenantId: this.tenantId,
        exportedAt: this.clock(),
        workflows: Array.from(this.workflows.values()),
        templates: Array.from(this.workflowTemplates.values()),
        sessions: Array.from(this.workflowSessions.values()),
        states: Array.from(this.workflowStates.entries())
      },
      null,
      2
    );
  }

  hydrate(serializedState) {
    const parsed =
      typeof serializedState === 'string'
        ? JSON.parse(serializedState)
        : serializedState;

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid workflow manager serialized state.');
    }

    this.workflows.clear();
    this.workflowTemplates.clear();
    this.workflowSessions.clear();
    this.workflowStates.clear();
    this.workflowVersions.clear();
    this.#resetIndexes();

    for (const workflow of parsed.workflows || []) {
      const frozen = Object.freeze(workflow);
      this.workflows.set(frozen.workflowId, frozen);
      this.#indexWorkflow(frozen);
      this.#registerVersion(frozen);
    }

    for (const template of parsed.templates || []) {
      this.workflowTemplates.set(template.templateId, Object.freeze(template));
    }

    for (const session of parsed.sessions || []) {
      this.workflowSessions.set(session.sessionId, Object.freeze(session));
    }

    for (const [sessionId, state] of parsed.states || []) {
      this.workflowStates.set(sessionId, Object.freeze(state));
    }

    this.#emit('workflow.manager.hydrated', {
      workflowCount: this.workflows.size,
      templateCount: this.workflowTemplates.size,
      sessionCount: this.workflowSessions.size
    });

    return this.getManagerSnapshot();
  }

  getManagerSnapshot() {
    return Object.freeze({
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      workflowCount: this.workflows.size,
      templateCount: this.workflowTemplates.size,
      sessionCount: this.workflowSessions.size,
      queueCount: this.workflowQueues.size,
      generatedAt: this.clock()
    });
  }

  getMetrics() {
    const workflows = Array.from(this.workflows.values());

    return Object.freeze({
      totalWorkflows: workflows.length,
      totalTemplates: this.workflowTemplates.size,
      totalSessions: this.workflowSessions.size,
      byStatus: this.#countBy(workflows, 'status'),
      byScope: this.#countBy(workflows, 'scope'),
      byTenant: this.#countBy(workflows, 'tenantId'),
      generatedAt: this.clock()
    });
  }

  #normalizeWorkflowDefinition(definition) {
    return {
      workflowId: definition.workflowId,
      tenantId: definition.tenantId,
      name: definition.name,
      description: definition.description || '',
      version: definition.version || '1.0.0',
      scope: definition.scope || 'enterprise',
      priority: Number.isFinite(definition.priority) ? definition.priority : 0,
      tags: Array.isArray(definition.tags) ? definition.tags : [],
      providers: Array.isArray(definition.providers) ? definition.providers : [],
      engines: Array.isArray(definition.engines) ? definition.engines : [],
      steps: Array.isArray(definition.steps) ? definition.steps : [],
      dependencies: Array.isArray(definition.dependencies)
        ? definition.dependencies
        : [],
      routing: definition.routing || {},
      ordering: definition.ordering || {},
      scheduling: definition.scheduling || {},
      synchronization: definition.synchronization || {},
      resources: definition.resources || {},
      cache: definition.cache || {},
      metadata: definition.metadata || {},
      executionMode: definition.executionMode,
      timeoutMs: definition.timeoutMs,
      retryPolicy: definition.retryPolicy,
      cancellation: definition.cancellation,
      recovery: definition.recovery,
      failover: definition.failover,
      logging: definition.logging,
      monitoring: definition.monitoring,
      metrics: definition.metrics,
      telemetry: definition.telemetry
    };
  }

  #validateWorkflowDefinition(definition) {
    if (!definition.name || typeof definition.name !== 'string') {
      throw new Error('Workflow definition requires a valid name.');
    }

    if (!Array.isArray(definition.steps)) {
      throw new Error('Workflow definition steps must be an array.');
    }

    if (!Array.isArray(definition.dependencies)) {
      throw new Error('Workflow definition dependencies must be an array.');
    }

    if (
      definition.executionMode &&
      !Object.values(this.executionModes).includes(definition.executionMode)
    ) {
      throw new Error(`Unsupported workflow execution mode: ${definition.executionMode}`);
    }

    return true;
  }

  #transitionWorkflow(workflowId, status, patch = {}) {
    const workflow = this.#getWorkflowOrThrow(workflowId);

    const updated = this.#replaceWorkflow(workflowId, {
      ...workflow,
      ...patch,
      status,
      lifecycle: Object.freeze({
        ...workflow.lifecycle,
        updatedAt: this.clock(),
        ...(patch.activatedAt ? { activatedAt: patch.activatedAt } : {})
      })
    });

    this.#emit('workflow.status.changed', {
      workflowId,
      previousStatus: workflow.status,
      status
    });

    return updated;
  }

  #replaceWorkflow(workflowId, nextWorkflow) {
    const previous = this.#getWorkflowOrThrow(workflowId);

    this.#deindexWorkflow(previous);

    const frozen = Object.freeze(nextWorkflow);
    this.workflows.set(workflowId, frozen);
    this.#indexWorkflow(frozen);
    this.#registerVersion(frozen);

    return frozen;
  }

  #getWorkflowOrThrow(workflowId) {
    const workflow = this.workflows.get(workflowId);

    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    return workflow;
  }

  #registerVersion(workflow) {
    const key = workflow.name;

    if (!this.workflowVersions.has(key)) {
      this.workflowVersions.set(key, []);
    }

    const versions = this.workflowVersions.get(key);
    const exists = versions.some(
      (entry) =>
        entry.workflowId === workflow.workflowId && entry.version === workflow.version
    );

    if (!exists) {
      versions.push(
        Object.freeze({
          workflowId: workflow.workflowId,
          version: workflow.version,
          registeredAt: workflow.lifecycle?.registeredAt || this.clock()
        })
      );
    }
  }

  #indexWorkflow(workflow) {
    this.#addIndexValue(this.workflowIndexes.byTenant, workflow.tenantId, workflow.workflowId);
    this.#addIndexValue(this.workflowIndexes.byStatus, workflow.status, workflow.workflowId);
    this.#addIndexValue(this.workflowIndexes.byScope, workflow.scope, workflow.workflowId);

    for (const provider of workflow.providers || []) {
      this.#addIndexValue(this.workflowIndexes.byProvider, provider, workflow.workflowId);
    }

    for (const engine of workflow.engines || []) {
      this.#addIndexValue(this.workflowIndexes.byEngine, engine, workflow.workflowId);
    }

    for (const tag of workflow.tags || []) {
      this.#addIndexValue(this.workflowIndexes.byTag, tag, workflow.workflowId);
    }
  }

  #deindexWorkflow(workflow) {
    this.#removeIndexValue(this.workflowIndexes.byTenant, workflow.tenantId, workflow.workflowId);
    this.#removeIndexValue(this.workflowIndexes.byStatus, workflow.status, workflow.workflowId);
    this.#removeIndexValue(this.workflowIndexes.byScope, workflow.scope, workflow.workflowId);

    for (const provider of workflow.providers || []) {
      this.#removeIndexValue(this.workflowIndexes.byProvider, provider, workflow.workflowId);
    }

    for (const engine of workflow.engines || []) {
      this.#removeIndexValue(this.workflowIndexes.byEngine, engine, workflow.workflowId);
    }

    for (const tag of workflow.tags || []) {
      this.#removeIndexValue(this.workflowIndexes.byTag, tag, workflow.workflowId);
    }
  }

  #addIndexValue(index, key, workflowId) {
    if (!key) return;

    if (!index.has(key)) {
      index.set(key, new Set());
    }

    index.get(key).add(workflowId);
  }

  #removeIndexValue(index, key, workflowId) {
    if (!key || !index.has(key)) return;

    index.get(key).delete(workflowId);

    if (index.get(key).size === 0) {
      index.delete(key);
    }
  }

  #resetIndexes() {
    this.workflowIndexes.byTenant.clear();
    this.workflowIndexes.byStatus.clear();
    this.workflowIndexes.byScope.clear();
    this.workflowIndexes.byProvider.clear();
    this.workflowIndexes.byEngine.clear();
    this.workflowIndexes.byTag.clear();
  }

  #matchesFilter(workflow, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null) return true;

      if (Array.isArray(value)) {
        return value.includes(workflow[key]);
      }

      return workflow[key] === value;
    });
  }

  #countBy(items, key) {
    return Object.freeze(
      items.reduce((acc, item) => {
        const value = item[key] || 'undefined';
        acc[value] = (acc[value] || 0) + 1;
        return acc;
      }, {})
    );
  }

  #emit(eventName, payload = {}) {
    const event = Object.freeze({
      eventName,
      managerId: this.managerId,
      tenantId: this.tenantId,
      timestamp: this.clock(),
      payload: Object.freeze(payload)
    });

    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, event);
    }

    if (this.telemetry && typeof this.telemetry.track === 'function') {
      this.telemetry.track(eventName, event);
    }

    if (this.logger && typeof this.logger.debug === 'function') {
      this.logger.debug(`[AIDecisionWorkflowManager] ${eventName}`, event);
    }

    return event;
  }
}

export default AIDecisionWorkflowManager;