// src/components/enterprise/scoring/core/ScoringEngineRemediationEngine.js

export class ScoringEngineRemediationEngine {
  constructor({
    historyEngine,
    auditEngine,
    governanceEngine,
    notificationEngine,
    dashboardEngine,
    reportingEngine,
    logger,
    clock = () => new Date(),
  } = {}) {
    this.historyEngine = historyEngine;
    this.auditEngine = auditEngine;
    this.governanceEngine = governanceEngine;
    this.notificationEngine = notificationEngine;
    this.dashboardEngine = dashboardEngine;
    this.reportingEngine = reportingEngine;
    this.logger = logger;
    this.clock = clock;

    this.definitions = new Map();
    this.templates = new Map();
    this.plans = new Map();
    this.instances = new Map();
    this.extensions = new Map();
    this.executionLocks = new Set();

    Object.seal(this);
  }

  registerDefinition(definition) {
    this.#assertObject(definition, "definition");
    this.#assertString(definition.id, "definition.id");

    const normalized = Object.freeze({
      id: definition.id,
      name: definition.name ?? definition.id,
      domain: definition.domain ?? "enterprise",
      severity: definition.severity ?? "medium",
      lifecycle: definition.lifecycle ?? "standard",
      actions: Array.isArray(definition.actions) ? definition.actions : [],
      validations: Array.isArray(definition.validations) ? definition.validations : [],
      rollback: definition.rollback ?? null,
      governance: definition.governance ?? {},
      sla: definition.sla ?? {},
      metadata: definition.metadata ?? {},
      createdAt: this.#now(),
    });

    this.definitions.set(normalized.id, normalized);
    this.#record("remediation.definition.registered", normalized);
    return normalized;
  }

  registerTemplate(template) {
    this.#assertObject(template, "template");
    this.#assertString(template.id, "template.id");

    const normalized = Object.freeze({
      id: template.id,
      name: template.name ?? template.id,
      definitionId: template.definitionId ?? null,
      scope: template.scope ?? "global",
      planFactory: template.planFactory,
      defaultActions: Array.isArray(template.defaultActions) ? template.defaultActions : [],
      defaultCheckpoints: Array.isArray(template.defaultCheckpoints) ? template.defaultCheckpoints : [],
      metadata: template.metadata ?? {},
      createdAt: this.#now(),
    });

    this.templates.set(normalized.id, normalized);
    this.#record("remediation.template.registered", normalized);
    return normalized;
  }

  createPlan({
    id,
    definitionId,
    templateId,
    incident,
    rootCause,
    impact,
    risk,
    domain = "enterprise",
    actions = [],
    rollbackActions = [],
    approvals = [],
    checkpoints = [],
    validations = [],
    metadata = {},
  }) {
    this.#assertString(id, "plan.id");

    const definition = definitionId ? this.definitions.get(definitionId) : null;
    const template = templateId ? this.templates.get(templateId) : null;

    if (definitionId && !definition) throw new Error(`Unknown remediation definition: ${definitionId}`);
    if (templateId && !template) throw new Error(`Unknown remediation template: ${templateId}`);

    const templateActions = template?.defaultActions ?? [];
    const templateCheckpoints = template?.defaultCheckpoints ?? [];
    const definitionActions = definition?.actions ?? [];
    const definitionValidations = definition?.validations ?? [];

    const plan = Object.freeze({
      id,
      definitionId: definitionId ?? null,
      templateId: templateId ?? null,
      domain,
      incident: incident ?? null,
      rootCause: rootCause ?? null,
      impact: impact ?? null,
      risk: risk ?? null,
      actions: this.#normalizeActions([...definitionActions, ...templateActions, ...actions]),
      rollbackActions: this.#normalizeActions(rollbackActions.length ? rollbackActions : definition?.rollback?.actions ?? []),
      approvals,
      checkpoints: [...templateCheckpoints, ...checkpoints],
      validations: [...definitionValidations, ...validations],
      metadata,
      status: "planned",
      createdAt: this.#now(),
    });

    this.plans.set(id, plan);
    this.#record("remediation.plan.created", plan);
    return plan;
  }

  async startInstance({ id, planId, context = {}, requestedBy = "system" }) {
    this.#assertString(id, "instance.id");
    this.#assertString(planId, "planId");

    const plan = this.plans.get(planId);
    if (!plan) throw new Error(`Unknown remediation plan: ${planId}`);
    if (this.instances.has(id)) throw new Error(`Remediation instance already exists: ${id}`);

    await this.#govern("remediation.start", { plan, context, requestedBy });

    const instance = {
      id,
      planId,
      status: "running",
      phase: "started",
      context,
      requestedBy,
      progress: 0,
      checkpoints: [],
      results: [],
      errors: [],
      metrics: {
        startedAt: this.#now(),
        completedAt: null,
        durationMs: null,
        actionsTotal: plan.actions.length,
        actionsCompleted: 0,
        rollbackExecuted: false,
        slaBreached: false,
      },
      createdAt: this.#now(),
      updatedAt: this.#now(),
    };

    this.instances.set(id, instance);
    this.#record("remediation.instance.started", instance);
    await this.#notify("remediation.started", instance);

    return this.executeInstance(id);
  }

  async executeInstance(instanceId) {
    const instance = this.#getInstance(instanceId);
    const plan = this.#getPlan(instance.planId);

    if (this.executionLocks.has(instanceId)) {
      throw new Error(`Remediation instance is already executing: ${instanceId}`);
    }

    this.executionLocks.add(instanceId);

    try {
      await this.#runApprovals(plan, instance);
      await this.#runValidations("pre", plan, instance);

      for (const action of plan.actions) {
        await this.#executeAction(action, plan, instance);
        await this.#checkpoint(action, plan, instance);
      }

      await this.#runValidations("post", plan, instance);

      instance.status = "completed";
      instance.phase = "completed";
      instance.progress = 100;
      instance.metrics.completedAt = this.#now();
      instance.metrics.durationMs = this.#duration(instance.metrics.startedAt, instance.metrics.completedAt);
      instance.updatedAt = this.#now();

      this.#record("remediation.instance.completed", instance);
      await this.#notify("remediation.completed", instance);
      await this.#publishDashboards(instance, plan);
      await this.#publishReports(instance, plan);

      return Object.freeze({ ...instance });
    } catch (error) {
      instance.status = "failed";
      instance.phase = "failed";
      instance.errors.push(this.#serializeError(error));
      instance.updatedAt = this.#now();

      this.#record("remediation.instance.failed", instance);

      if (plan.rollbackActions.length > 0) {
        await this.rollbackInstance(instanceId, error);
      }

      await this.#notify("remediation.failed", instance);
      throw error;
    } finally {
      this.executionLocks.delete(instanceId);
    }
  }

  async rollbackInstance(instanceId, reason = null) {
    const instance = this.#getInstance(instanceId);
    const plan = this.#getPlan(instance.planId);

    instance.phase = "rollback";
    instance.metrics.rollbackExecuted = true;
    instance.updatedAt = this.#now();

    await this.#govern("remediation.rollback", { plan, instance, reason });

    for (const action of plan.rollbackActions) {
      await this.#executeAction(action, plan, instance, "rollback");
    }

    await this.#runValidations("rollback", plan, instance);

    instance.status = "rolled_back";
    instance.phase = "rolled_back";
    instance.updatedAt = this.#now();

    this.#record("remediation.instance.rolled_back", instance);
    await this.#notify("remediation.rolled_back", instance);

    return Object.freeze({ ...instance });
  }

  registerExtension(name, extension) {
    this.#assertString(name, "extension.name");
    this.#assertObject(extension, "extension");

    this.extensions.set(name, Object.freeze({ name, extension, registeredAt: this.#now() }));
    this.#record("remediation.extension.registered", { name });
    return true;
  }

  getRemediationKpis() {
    const instances = [...this.instances.values()];
    const completed = instances.filter((item) => item.status === "completed").length;
    const failed = instances.filter((item) => item.status === "failed").length;
    const rolledBack = instances.filter((item) => item.status === "rolled_back").length;

    return Object.freeze({
      totalInstances: instances.length,
      completed,
      failed,
      rolledBack,
      successRate: instances.length ? completed / instances.length : 0,
      activeInstances: instances.filter((item) => item.status === "running").length,
      generatedAt: this.#now(),
    });
  }

  getPlan(id) {
    return this.plans.get(id) ?? null;
  }

  getInstance(id) {
    const instance = this.instances.get(id);
    return instance ? Object.freeze({ ...instance }) : null;
  }

  listDefinitions() {
    return Object.freeze([...this.definitions.values()]);
  }

  listTemplates() {
    return Object.freeze([...this.templates.values()]);
  }

  listPlans() {
    return Object.freeze([...this.plans.values()]);
  }

  listInstances() {
    return Object.freeze([...this.instances.values()].map((item) => Object.freeze({ ...item })));
  }

  #normalizeActions(actions) {
    return actions.map((action, index) => {
      this.#assertObject(action, `action[${index}]`);
      this.#assertString(action.id ?? `action-${index}`, `action[${index}].id`);

      return Object.freeze({
        id: action.id ?? `action-${index}`,
        type: action.type ?? "corrective",
        domain: action.domain ?? "enterprise",
        target: action.target ?? null,
        executor: action.executor,
        timeoutMs: action.timeoutMs ?? 300000,
        critical: action.critical !== false,
        metadata: action.metadata ?? {},
      });
    });
  }

  async #executeAction(action, plan, instance, mode = "forward") {
    if (typeof action.executor !== "function") {
      throw new Error(`Remediation action has no executable handler: ${action.id}`);
    }

    instance.phase = `${mode}:${action.id}`;
    instance.updatedAt = this.#now();

    const startedAt = this.#now();

    const result = await action.executor({
      action,
      plan,
      instance: Object.freeze({ ...instance }),
      context: instance.context,
      mode,
      extensions: this.#extensionApi(),
    });

    const completedAt = this.#now();

    instance.results.push({
      actionId: action.id,
      mode,
      status: "completed",
      result: result ?? null,
      startedAt,
      completedAt,
      durationMs: this.#duration(startedAt, completedAt),
    });

    if (mode === "forward") {
      instance.metrics.actionsCompleted += 1;
      instance.progress = Math.round((instance.metrics.actionsCompleted / Math.max(1, plan.actions.length)) * 100);
    }

    this.#record("remediation.action.completed", { instanceId: instance.id, actionId: action.id, mode });
  }

  async #runApprovals(plan, instance) {
    if (!plan.approvals.length) return;

    await this.#govern("remediation.approval", { plan, instance });

    for (const approval of plan.approvals) {
      if (typeof approval.validate === "function") {
        const approved = await approval.validate({ plan, instance });
        if (!approved) throw new Error(`Remediation approval rejected: ${approval.id ?? "approval"}`);
      }
    }
  }

  async #runValidations(stage, plan, instance) {
    const validations = plan.validations.filter((validation) => !validation.stage || validation.stage === stage);

    for (const validation of validations) {
      if (typeof validation.validate !== "function") continue;

      const valid = await validation.validate({
        stage,
        plan,
        instance: Object.freeze({ ...instance }),
        context: instance.context,
      });

      if (!valid) {
        throw new Error(`Remediation validation failed at stage ${stage}: ${validation.id ?? "validation"}`);
      }
    }

    this.#record("remediation.validation.completed", { instanceId: instance.id, stage });
  }

  async #checkpoint(action, plan, instance) {
    const checkpoint = {
      id: `${instance.id}:${action.id}`,
      actionId: action.id,
      progress: instance.progress,
      createdAt: this.#now(),
    };

    instance.checkpoints.push(checkpoint);

    for (const item of plan.checkpoints) {
      if (typeof item.onCheckpoint === "function") {
        await item.onCheckpoint({ checkpoint, action, plan, instance });
      }
    }

    this.#record("remediation.checkpoint.created", checkpoint);
  }

  #extensionApi() {
    return Object.freeze({
      get: (name) => this.extensions.get(name)?.extension ?? null,
      list: () => [...this.extensions.keys()],
    });
  }

  async #govern(event, payload) {
    if (this.governanceEngine?.authorize) {
      const allowed = await this.governanceEngine.authorize(event, payload);
      if (!allowed) throw new Error(`Governance denied operation: ${event}`);
    }

    if (this.auditEngine?.record) {
      await this.auditEngine.record(event, payload);
    }
  }

  async #notify(event, payload) {
    if (this.notificationEngine?.publish) {
      await this.notificationEngine.publish(event, payload);
    }
  }

  async #publishDashboards(instance, plan) {
    if (this.dashboardEngine?.updateRemediationStatus) {
      await this.dashboardEngine.updateRemediationStatus({ instance, plan, kpis: this.getRemediationKpis() });
    }
  }

  async #publishReports(instance, plan) {
    if (this.reportingEngine?.publishRemediationReport) {
      await this.reportingEngine.publishRemediationReport({ instance, plan, kpis: this.getRemediationKpis() });
    }
  }

  #record(event, payload) {
    const record = {
      event,
      payload,
      timestamp: this.#now(),
    };

    this.historyEngine?.record?.(record);
    this.logger?.info?.(event, payload);
  }

  #getInstance(id) {
    const instance = this.instances.get(id);
    if (!instance) throw new Error(`Unknown remediation instance: ${id}`);
    return instance;
  }

  #getPlan(id) {
    const plan = this.plans.get(id);
    if (!plan) throw new Error(`Unknown remediation plan: ${id}`);
    return plan;
  }

  #assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object`);
    }
  }

  #assertString(value, name) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  #serializeError(error) {
    return {
      name: error?.name ?? "Error",
      message: error?.message ?? String(error),
      stack: error?.stack ?? null,
      timestamp: this.#now(),
    };
  }

  #duration(start, end) {
    return new Date(end).getTime() - new Date(start).getTime();
  }

  #now() {
    return this.clock().toISOString();
  }
}

export default ScoringEngineRemediationEngine;