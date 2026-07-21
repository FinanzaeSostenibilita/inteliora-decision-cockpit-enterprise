'use strict';

class AIDecisionModelDeploymentManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'ai-decision-model-deployment-manager';
    this.tenantId = options.tenantId || 'default';
    this.version = options.version || '1.0.0';

    this.deployments = new Map();
    this.catalog = new Map();
    this.events = [];
    this.subscribers = new Map();

    this.allowedEnvironments = new Set([
      'development',
      'testing',
      'qa',
      'staging',
      'production',
      'sandbox'
    ]);

    this.allowedStrategies = new Set([
      'rolling',
      'blue-green',
      'canary',
      'shadow',
      'progressive'
    ]);

    this.allowedStatuses = new Set([
      'draft',
      'registered',
      'configured',
      'validated',
      'scheduled',
      'deploying',
      'active',
      'deactivating',
      'inactive',
      'rolling_back',
      'rolled_back',
      'failed',
      'archived'
    ]);
  }

  registerDeployment(input = {}, context = {}) {
    const deployment = this.#normalizeDeployment(input, context);
    this.#validateDeploymentStructure(deployment);

    if (this.deployments.has(deployment.id)) {
      throw new Error(`Deployment already exists: ${deployment.id}`);
    }

    this.deployments.set(deployment.id, Object.freeze(deployment));
    this.catalog.set(deployment.id, {
      id: deployment.id,
      modelId: deployment.modelId,
      modelVersionId: deployment.modelVersionId,
      environment: deployment.environment,
      strategy: deployment.strategy,
      status: deployment.status,
      tenantId: deployment.tenantId,
      createdAt: deployment.createdAt,
      updatedAt: deployment.updatedAt
    });

    this.#emit('deployment.registered', deployment, context);
    return deployment;
  }

  updateDeployment(id, patch = {}, context = {}) {
    const current = this.#getRequired(id);

    const updated = {
      ...current,
      ...patch,
      id: current.id,
      tenantId: current.tenantId,
      updatedAt: this.#now(),
      history: this.#appendHistory(current, 'updated', patch, context)
    };

    this.#validateDeploymentStructure(updated);
    this.deployments.set(id, Object.freeze(updated));
    this.#refreshCatalog(updated);
    this.#emit('deployment.updated', updated, context);

    return updated;
  }

  setStatus(id, status, metadata = {}, context = {}) {
    if (!this.allowedStatuses.has(status)) {
      throw new Error(`Invalid deployment status: ${status}`);
    }

    const current = this.#getRequired(id);

    const updated = {
      ...current,
      status,
      statusMetadata: {
        ...current.statusMetadata,
        [status]: {
          metadata,
          changedAt: this.#now(),
          changedBy: context.actor || 'system'
        }
      },
      updatedAt: this.#now(),
      history: this.#appendHistory(current, `status.${status}`, metadata, context)
    };

    this.deployments.set(id, Object.freeze(updated));
    this.#refreshCatalog(updated);
    this.#emit(`deployment.status.${status}`, updated, context);

    return updated;
  }

  activateDeployment(id, metadata = {}, context = {}) {
    return this.setStatus(id, 'active', {
      activationMetadata: metadata
    }, context);
  }

  deactivateDeployment(id, metadata = {}, context = {}) {
    return this.setStatus(id, 'inactive', {
      deactivationMetadata: metadata
    }, context);
  }

  rollbackDeployment(id, metadata = {}, context = {}) {
    return this.setStatus(id, 'rolled_back', {
      rollbackMetadata: metadata
    }, context);
  }

  promoteDeployment(id, targetEnvironment, metadata = {}, context = {}) {
    if (!this.allowedEnvironments.has(targetEnvironment)) {
      throw new Error(`Invalid target environment: ${targetEnvironment}`);
    }

    const current = this.#getRequired(id);

    const promoted = {
      ...current,
      environment: targetEnvironment,
      promotionMetadata: {
        ...current.promotionMetadata,
        [targetEnvironment]: {
          metadata,
          promotedAt: this.#now(),
          promotedBy: context.actor || 'system'
        }
      },
      updatedAt: this.#now(),
      history: this.#appendHistory(current, 'promoted', {
        targetEnvironment,
        metadata
      }, context)
    };

    this.deployments.set(id, Object.freeze(promoted));
    this.#refreshCatalog(promoted);
    this.#emit('deployment.promoted', promoted, context);

    return promoted;
  }

  getDeployment(id) {
    return this.deployments.get(id) || null;
  }

  listDeployments(filter = {}) {
    return Array.from(this.deployments.values()).filter((deployment) => {
      return Object.entries(filter).every(([key, value]) => deployment[key] === value);
    });
  }

  searchDeployments(query = '') {
    const q = String(query).toLowerCase();

    return Array.from(this.deployments.values()).filter((deployment) => {
      return [
        deployment.id,
        deployment.name,
        deployment.modelId,
        deployment.modelVersionId,
        deployment.environment,
        deployment.strategy,
        deployment.status,
        deployment.owner?.name,
        deployment.owner?.team
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }

  queryDeployments(predicate) {
    if (typeof predicate !== 'function') {
      throw new Error('queryDeployments requires a predicate function');
    }

    return Array.from(this.deployments.values()).filter(predicate);
  }

  getCatalog() {
    return Array.from(this.catalog.values());
  }

  getHistory(id) {
    return this.#getRequired(id).history;
  }

  getEvents() {
    return [...this.events];
  }

  subscribe(eventName, handler) {
    if (typeof handler !== 'function') {
      throw new Error('Subscriber handler must be a function');
    }

    if (!this.subscribers.has(eventName)) {
      this.subscribers.set(eventName, new Set());
    }

    this.subscribers.get(eventName).add(handler);

    return () => {
      this.subscribers.get(eventName)?.delete(handler);
    };
  }

  exportDeployment(id) {
    return JSON.stringify(this.#getRequired(id), null, 2);
  }

  importDeployment(serialized, context = {}) {
    const parsed = typeof serialized === 'string'
      ? JSON.parse(serialized)
      : serialized;

    return this.registerDeployment(parsed, context);
  }

  serialize() {
    return JSON.stringify({
      managerId: this.managerId,
      tenantId: this.tenantId,
      version: this.version,
      deployments: Array.from(this.deployments.values()),
      events: this.events
    }, null, 2);
  }

  static deserialize(serialized, options = {}) {
    const parsed = typeof serialized === 'string'
      ? JSON.parse(serialized)
      : serialized;

    const manager = new AIDecisionModelDeploymentManager({
      ...options,
      managerId: parsed.managerId,
      tenantId: parsed.tenantId,
      version: parsed.version
    });

    for (const deployment of parsed.deployments || []) {
      manager.deployments.set(deployment.id, Object.freeze(deployment));
      manager.#refreshCatalog(deployment);
    }

    manager.events = parsed.events || [];
    return manager;
  }

  validateDeployment(id) {
    const deployment = this.#getRequired(id);
    this.#validateDeploymentStructure(deployment);
    return {
      valid: true,
      deploymentId: id,
      validatedAt: this.#now()
    };
  }

  #normalizeDeployment(input, context) {
    const now = this.#now();

    return {
      id: input.id || this.#id('deployment'),
      name: input.name || 'Unnamed Deployment',
      tenantId: input.tenantId || this.tenantId,

      modelId: input.modelId,
      modelVersionId: input.modelVersionId,

      environment: input.environment || 'development',
      strategy: input.strategy || 'rolling',
      status: input.status || 'registered',

      deploymentMetadata: input.deploymentMetadata || {},
      activationMetadata: input.activationMetadata || {},
      deactivationMetadata: input.deactivationMetadata || {},
      rolloutMetadata: input.rolloutMetadata || {},
      rollbackMetadata: input.rollbackMetadata || {},
      promotionMetadata: input.promotionMetadata || {},
      releaseMetadata: input.releaseMetadata || {},
      environmentMetadata: input.environmentMetadata || {},
      configurationMetadata: input.configurationMetadata || {},

      versionMapping: input.versionMapping || {},
      dependencies: input.dependencies || [],
      compatibilityMetadata: input.compatibilityMetadata || {},

      infrastructureMetadata: input.infrastructureMetadata || {},
      runtimeRequirementsMetadata: input.runtimeRequirementsMetadata || {},
      resourceAllocationMetadata: input.resourceAllocationMetadata || {},

      availabilityMetadata: input.availabilityMetadata || {},
      highAvailabilityMetadata: input.highAvailabilityMetadata || {},
      scalabilityMetadata: input.scalabilityMetadata || {},
      resilienceMetadata: input.resilienceMetadata || {},

      healthMetadata: input.healthMetadata || {},
      monitoringMetadata: input.monitoringMetadata || {},
      loggingMetadata: input.loggingMetadata || {},
      metricsMetadata: input.metricsMetadata || {},
      telemetryMetadata: input.telemetryMetadata || {},
      observabilityMetadata: input.observabilityMetadata || {},

      governanceMetadata: input.governanceMetadata || {},
      complianceMetadata: input.complianceMetadata || {},
      securityMetadata: input.securityMetadata || {},
      privacyMetadata: input.privacyMetadata || {},
      riskMetadata: input.riskMetadata || {},
      auditMetadata: input.auditMetadata || {},

      costMetadata: input.costMetadata || {},
      slaMetadata: input.slaMetadata || {},
      owner: input.owner || {},

      timeline: input.timeline || [],
      statusMetadata: input.statusMetadata || {},

      createdAt: input.createdAt || now,
      updatedAt: input.updatedAt || now,
      createdBy: input.createdBy || context.actor || 'system',

      context: {
        executionContextId: context.executionContextId || null,
        decisionContextId: context.decisionContextId || null,
        correlationId: context.correlationId || this.#id('correlation')
      },

      history: input.history || [{
        action: 'created',
        at: now,
        by: context.actor || 'system',
        metadata: {}
      }]
    };
  }

  #validateDeploymentStructure(deployment) {
    if (!deployment.id) throw new Error('Deployment id is required');
    if (!deployment.modelId) throw new Error('modelId is required');
    if (!deployment.modelVersionId) throw new Error('modelVersionId is required');

    if (!this.allowedEnvironments.has(deployment.environment)) {
      throw new Error(`Unsupported environment: ${deployment.environment}`);
    }

    if (!this.allowedStrategies.has(deployment.strategy)) {
      throw new Error(`Unsupported deployment strategy: ${deployment.strategy}`);
    }

    if (!this.allowedStatuses.has(deployment.status)) {
      throw new Error(`Unsupported deployment status: ${deployment.status}`);
    }

    if (!Array.isArray(deployment.dependencies)) {
      throw new Error('dependencies must be an array');
    }

    if (!Array.isArray(deployment.timeline)) {
      throw new Error('timeline must be an array');
    }

    if (!Array.isArray(deployment.history)) {
      throw new Error('history must be an array');
    }

    return true;
  }

  #getRequired(id) {
    const deployment = this.deployments.get(id);

    if (!deployment) {
      throw new Error(`Deployment not found: ${id}`);
    }

    return deployment;
  }

  #refreshCatalog(deployment) {
    this.catalog.set(deployment.id, {
      id: deployment.id,
      modelId: deployment.modelId,
      modelVersionId: deployment.modelVersionId,
      environment: deployment.environment,
      strategy: deployment.strategy,
      status: deployment.status,
      tenantId: deployment.tenantId,
      createdAt: deployment.createdAt,
      updatedAt: deployment.updatedAt
    });
  }

  #appendHistory(current, action, metadata, context) {
    return [
      ...current.history,
      {
        action,
        at: this.#now(),
        by: context.actor || 'system',
        metadata
      }
    ];
  }

  #emit(eventName, payload, context) {
    const event = {
      id: this.#id('event'),
      eventName,
      tenantId: this.tenantId,
      deploymentId: payload.id,
      at: this.#now(),
      context: {
        actor: context.actor || 'system',
        executionContextId: context.executionContextId || null,
        decisionContextId: context.decisionContextId || null,
        correlationId: context.correlationId || payload.context?.correlationId || null
      },
      payload
    };

    this.events.push(Object.freeze(event));

    const handlers = this.subscribers.get(eventName) || new Set();
    const wildcardHandlers = this.subscribers.get('*') || new Set();

    for (const handler of [...handlers, ...wildcardHandlers]) {
      handler(event);
    }

    return event;
  }

  #id(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return new Date().toISOString();
  }
}

module.exports = AIDecisionModelDeploymentManager;