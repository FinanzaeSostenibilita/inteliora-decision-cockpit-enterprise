/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeWorkflowManager
 *
 * Centralized Enterprise manager for Knowledge Layer workflow definitions,
 * lifecycle, metadata, validation, versioning, composition, governance hooks,
 * compliance hooks, monitoring metadata, statistics, audit, events, snapshots,
 * import/export, query APIs and SDK access.
 *
 * This component does not execute AI logic.
 * It does not perform inference, retrieval, embeddings, RAG, prompt handling,
 * vector operations or provider execution.
 */

export class AIKnowledgeWorkflowManager {
  static DEFAULT_TENANT_ID = 'default';

  static WORKFLOW_STATUSES = Object.freeze({
    DRAFT: 'draft',
    ACTIVE: 'active',
    PAUSED: 'paused',
    DEPRECATED: 'deprecated',
    ARCHIVED: 'archived',
    DISABLED: 'disabled'
  });

  static WORKFLOW_EVENTS = Object.freeze({
    REGISTERED: 'workflow.registered',
    UPDATED: 'workflow.updated',
    VERSION_CREATED: 'workflow.version.created',
    STATUS_CHANGED: 'workflow.status.changed',
    VALIDATED: 'workflow.validated',
    REMOVED: 'workflow.removed',
    SNAPSHOT_CREATED: 'workflow.snapshot.created',
    RESTORED: 'workflow.restored',
    IMPORTED: 'workflow.imported',
    EXPORTED: 'workflow.exported'
  });

  constructor({
    tenantId = AIKnowledgeWorkflowManager.DEFAULT_TENANT_ID,
    logger = console,
    eventBus = null,
    clock = () => new Date(),
    idGenerator = null,
    governanceHooks = [],
    complianceHooks = [],
    maxAuditEntries = 5000,
    strictValidation = true
  } = {}) {
    this.tenantId = tenantId;
    this.logger = logger;
    this.eventBus = eventBus;
    this.clock = clock;
    this.idGenerator = idGenerator || this.#defaultIdGenerator;
    this.governanceHooks = Array.isArray(governanceHooks) ? governanceHooks : [];
    this.complianceHooks = Array.isArray(complianceHooks) ? complianceHooks : [];
    this.maxAuditEntries = maxAuditEntries;
    this.strictValidation = strictValidation;

    this.workflows = new Map();
    this.templates = new Map();
    this.versions = new Map();
    this.auditLog = [];
    this.statistics = this.#createEmptyStatistics();
    this.locked = false;
  }

  registerWorkflow(definition = {}, options = {}) {
    this.#assertWritable();

    const workflow = this.#normalizeWorkflowDefinition(definition, options);
    this.#validateWorkflowOrThrow(workflow);

    if (this.workflows.has(workflow.id)) {
      throw new Error(`Workflow already registered: ${workflow.id}`);
    }

    this.#runGovernanceHooks('register', workflow);
    this.#runComplianceHooks('register', workflow);

    this.workflows.set(workflow.id, workflow);
    this.versions.set(workflow.id, [this.#createVersionRecord(workflow, 'initial')]);

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.REGISTERED, workflow.id, {
      version: workflow.version,
      status: workflow.status
    });

    this.#emit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.REGISTERED, workflow);

    return this.#clone(workflow);
  }

  updateWorkflow(workflowId, patch = {}, options = {}) {
    this.#assertWritable();

    const existing = this.#getWorkflowOrThrow(workflowId);
    const updated = this.#mergeWorkflow(existing, patch, options);

    this.#validateWorkflowOrThrow(updated);
    this.#runGovernanceHooks('update', updated);
    this.#runComplianceHooks('update', updated);

    this.workflows.set(workflowId, updated);

    if (options.createVersion !== false) {
      const versionRecord = this.#createVersionRecord(updated, options.reason || 'update');
      this.versions.get(workflowId).push(versionRecord);
      this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.VERSION_CREATED, workflowId, {
        version: updated.version,
        reason: versionRecord.reason
      });
    }

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.UPDATED, workflowId, {
      version: updated.version
    });

    this.#emit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.UPDATED, updated);

    return this.#clone(updated);
  }

  removeWorkflow(workflowId, options = {}) {
    this.#assertWritable();

    const existing = this.#getWorkflowOrThrow(workflowId);

    if (options.archiveInstead !== false) {
      return this.changeWorkflowStatus(
        workflowId,
        AIKnowledgeWorkflowManager.WORKFLOW_STATUSES.ARCHIVED,
        { reason: options.reason || 'archive-before-remove' }
      );
    }

    this.workflows.delete(workflowId);

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.REMOVED, workflowId, {
      previousStatus: existing.status
    });

    this.#emit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.REMOVED, existing);

    return true;
  }

  getWorkflow(workflowId) {
    const workflow = this.workflows.get(workflowId);
    return workflow ? this.#clone(workflow) : null;
  }

  listWorkflows(filter = {}) {
    return Array.from(this.workflows.values())
      .filter((workflow) => this.#matchesFilter(workflow, filter))
      .map((workflow) => this.#clone(workflow));
  }

  searchWorkflows(query = '') {
    const normalized = String(query).toLowerCase().trim();

    if (!normalized) {
      return this.listWorkflows();
    }

    return Array.from(this.workflows.values())
      .filter((workflow) => {
        const searchable = [
          workflow.id,
          workflow.name,
          workflow.description,
          workflow.status,
          workflow.version,
          ...(workflow.tags || [])
        ]
          .join(' ')
          .toLowerCase();

        return searchable.includes(normalized);
      })
      .map((workflow) => this.#clone(workflow));
  }

  queryWorkflows(predicate) {
    if (typeof predicate !== 'function') {
      throw new TypeError('Workflow query predicate must be a function');
    }

    return Array.from(this.workflows.values())
      .filter((workflow) => predicate(this.#clone(workflow)))
      .map((workflow) => this.#clone(workflow));
  }

  validateWorkflow(workflowId) {
    const workflow = this.#getWorkflowOrThrow(workflowId);
    const result = this.#validateWorkflow(workflow);

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.VALIDATED, workflowId, {
      valid: result.valid,
      errorCount: result.errors.length,
      warningCount: result.warnings.length
    });

    this.#emit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.VALIDATED, {
      workflowId,
      result
    });

    return result;
  }

  changeWorkflowStatus(workflowId, nextStatus, options = {}) {
    this.#assertWritable();

    const workflow = this.#getWorkflowOrThrow(workflowId);
    const previousStatus = workflow.status;

    this.#assertValidStatus(nextStatus);
    this.#assertValidTransition(previousStatus, nextStatus);

    const updated = {
      ...workflow,
      status: nextStatus,
      lifecycle: {
        ...workflow.lifecycle,
        previousStatus,
        statusChangedAt: this.#now(),
        statusChangedBy: options.actor || null,
        reason: options.reason || null
      },
      updatedAt: this.#now()
    };

    this.workflows.set(workflowId, updated);

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.STATUS_CHANGED, workflowId, {
      previousStatus,
      nextStatus,
      reason: options.reason || null
    });

    this.#emit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.STATUS_CHANGED, updated);

    return this.#clone(updated);
  }

  registerTemplate(template = {}) {
    this.#assertWritable();

    const normalized = {
      id: template.id || this.idGenerator('knowledge-workflow-template'),
      name: template.name || 'Unnamed Workflow Template',
      description: template.description || '',
      version: template.version || '1.0.0',
      metadata: template.metadata || {},
      workflowDefinition: template.workflowDefinition || {},
      tags: Array.isArray(template.tags) ? template.tags : [],
      createdAt: this.#now(),
      updatedAt: this.#now(),
      tenantId: template.tenantId || this.tenantId
    };

    if (this.templates.has(normalized.id)) {
      throw new Error(`Workflow template already registered: ${normalized.id}`);
    }

    this.templates.set(normalized.id, normalized);

    return this.#clone(normalized);
  }

  createWorkflowFromTemplate(templateId, overrides = {}) {
    const template = this.templates.get(templateId);

    if (!template) {
      throw new Error(`Workflow template not found: ${templateId}`);
    }

    return this.registerWorkflow({
      ...template.workflowDefinition,
      ...overrides,
      metadata: {
        ...(template.workflowDefinition.metadata || {}),
        ...(overrides.metadata || {}),
        templateId
      }
    });
  }

  getWorkflowVersions(workflowId) {
    this.#getWorkflowOrThrow(workflowId);
    return this.#clone(this.versions.get(workflowId) || []);
  }

  restoreWorkflowVersion(workflowId, version) {
    this.#assertWritable();

    const versionRecord = (this.versions.get(workflowId) || []).find(
      (entry) => entry.version === version
    );

    if (!versionRecord) {
      throw new Error(`Workflow version not found: ${workflowId}@${version}`);
    }

    const restored = {
      ...this.#clone(versionRecord.workflow),
      updatedAt: this.#now(),
      lifecycle: {
        ...versionRecord.workflow.lifecycle,
        restoredAt: this.#now(),
        restoredFromVersion: version
      }
    };

    this.workflows.set(workflowId, restored);

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.RESTORED, workflowId, {
      restoredFromVersion: version
    });

    this.#emit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.RESTORED, restored);

    return this.#clone(restored);
  }

  createSnapshot(label = 'snapshot') {
    const snapshot = {
      id: this.idGenerator('knowledge-workflow-snapshot'),
      label,
      tenantId: this.tenantId,
      createdAt: this.#now(),
      workflows: Array.from(this.workflows.entries()),
      templates: Array.from(this.templates.entries()),
      versions: Array.from(this.versions.entries()),
      auditLog: this.auditLog,
      statistics: this.statistics
    };

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.SNAPSHOT_CREATED, snapshot.id, {
      label
    });

    return this.#clone(snapshot);
  }

  restoreSnapshot(snapshot) {
    this.#assertWritable();

    if (!snapshot || !Array.isArray(snapshot.workflows)) {
      throw new Error('Invalid workflow snapshot');
    }

    this.workflows = new Map(snapshot.workflows);
    this.templates = new Map(snapshot.templates || []);
    this.versions = new Map(snapshot.versions || []);
    this.auditLog = Array.isArray(snapshot.auditLog) ? snapshot.auditLog : [];
    this.statistics = snapshot.statistics || this.#createEmptyStatistics();

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.RESTORED, snapshot.id, {
      source: 'snapshot'
    });

    return true;
  }

  exportWorkflows() {
    const payload = {
      tenantId: this.tenantId,
      exportedAt: this.#now(),
      workflows: this.listWorkflows(),
      templates: Array.from(this.templates.values()).map((template) => this.#clone(template)),
      versions: Array.from(this.versions.entries()).map(([workflowId, entries]) => ({
        workflowId,
        entries: this.#clone(entries)
      }))
    };

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.EXPORTED, 'export', {
      workflowCount: payload.workflows.length
    });

    return payload;
  }

  importWorkflows(payload = {}, options = {}) {
    this.#assertWritable();

    if (!Array.isArray(payload.workflows)) {
      throw new Error('Invalid import payload: workflows array is required');
    }

    const imported = [];

    for (const workflow of payload.workflows) {
      const normalized = this.#normalizeWorkflowDefinition(workflow, {
        preserveId: true,
        imported: true
      });

      this.#validateWorkflowOrThrow(normalized);

      if (this.workflows.has(normalized.id) && options.overwrite !== true) {
        continue;
      }

      this.workflows.set(normalized.id, normalized);

      if (!this.versions.has(normalized.id) || options.overwrite === true) {
        this.versions.set(normalized.id, [
          this.#createVersionRecord(normalized, 'import')
        ]);
      }

      imported.push(normalized.id);
    }

    this.#recordAudit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.IMPORTED, 'import', {
      importedCount: imported.length
    });

    this.#emit(AIKnowledgeWorkflowManager.WORKFLOW_EVENTS.IMPORTED, {
      imported
    });

    return imported;
  }

  getStatistics() {
    const statusCounters = {};

    for (const status of Object.values(AIKnowledgeWorkflowManager.WORKFLOW_STATUSES)) {
      statusCounters[status] = 0;
    }

    for (const workflow of this.workflows.values()) {
      statusCounters[workflow.status] = (statusCounters[workflow.status] || 0) + 1;
    }

    return {
      ...this.#clone(this.statistics),
      tenantId: this.tenantId,
      workflowCount: this.workflows.size,
      templateCount: this.templates.size,
      versionedWorkflowCount: this.versions.size,
      statusCounters,
      auditEntries: this.auditLog.length
    };
  }

  getAuditLog(filter = {}) {
    return this.auditLog
      .filter((entry) => this.#matchesAuditFilter(entry, filter))
      .map((entry) => this.#clone(entry));
  }

  getSDK() {
    return Object.freeze({
      register: this.registerWorkflow.bind(this),
      update: this.updateWorkflow.bind(this),
      remove: this.removeWorkflow.bind(this),
      get: this.getWorkflow.bind(this),
      list: this.listWorkflows.bind(this),
      search: this.searchWorkflows.bind(this),
      query: this.queryWorkflows.bind(this),
      validate: this.validateWorkflow.bind(this),
      changeStatus: this.changeWorkflowStatus.bind(this),
      versions: this.getWorkflowVersions.bind(this),
      restoreVersion: this.restoreWorkflowVersion.bind(this),
      snapshot: this.createSnapshot.bind(this),
      restoreSnapshot: this.restoreSnapshot.bind(this),
      export: this.exportWorkflows.bind(this),
      import: this.importWorkflows.bind(this),
      statistics: this.getStatistics.bind(this),
      audit: this.getAuditLog.bind(this)
    });
  }

  lock() {
    this.locked = true;
  }

  unlock() {
    this.locked = false;
  }

  #normalizeWorkflowDefinition(definition, options = {}) {
    const now = this.#now();

    const id =
      options.preserveId && definition.id
        ? definition.id
        : definition.id || this.idGenerator('knowledge-workflow');

    const version = definition.version || '1.0.0';

    return {
      id,
      tenantId: definition.tenantId || this.tenantId,
      name: definition.name || 'Unnamed Knowledge Workflow',
      description: definition.description || '',
      version,
      status:
        definition.status ||
        AIKnowledgeWorkflowManager.WORKFLOW_STATUSES.DRAFT,
      tags: Array.isArray(definition.tags) ? definition.tags : [],
      definition: definition.definition || {},
      steps: Array.isArray(definition.steps) ? definition.steps : [],
      composition: definition.composition || {
        mode: 'sequential',
        children: []
      },
      dependencies: definition.dependencies || [],
      contextMetadata: definition.contextMetadata || {},
      executionMetadata: definition.executionMetadata || {},
      routingMetadata: definition.routingMetadata || {},
      schedulingMetadata: definition.schedulingMetadata || {},
      retryMetadata: definition.retryMetadata || {},
      timeoutMetadata: definition.timeoutMetadata || {},
      transactionMetadata: definition.transactionMetadata || {},
      synchronizationMetadata: definition.synchronizationMetadata || {},
      coordinationMetadata: definition.coordinationMetadata || {},
      governanceMetadata: definition.governanceMetadata || {},
      complianceMetadata: definition.complianceMetadata || {},
      monitoringMetadata: definition.monitoringMetadata || {},
      metadata: definition.metadata || {},
      lifecycle: {
        createdBy: definition.lifecycle?.createdBy || null,
        updatedBy: definition.lifecycle?.updatedBy || null,
        createdAt: definition.lifecycle?.createdAt || now,
        updatedAt: definition.lifecycle?.updatedAt || now,
        previousStatus: definition.lifecycle?.previousStatus || null,
        statusChangedAt: definition.lifecycle?.statusChangedAt || null,
        restoredAt: definition.lifecycle?.restoredAt || null,
        restoredFromVersion: definition.lifecycle?.restoredFromVersion || null
      },
      createdAt: definition.createdAt || now,
      updatedAt: definition.updatedAt || now
    };
  }

  #mergeWorkflow(existing, patch, options) {
    const nextVersion =
      options.version ||
      patch.version ||
      this.#incrementPatchVersion(existing.version);

    return {
      ...existing,
      ...patch,
      id: existing.id,
      tenantId: existing.tenantId,
      version: nextVersion,
      lifecycle: {
        ...existing.lifecycle,
        ...(patch.lifecycle || {}),
        updatedAt: this.#now(),
        updatedBy: options.actor || patch.lifecycle?.updatedBy || null
      },
      updatedAt: this.#now()
    };
  }

  #validateWorkflow(workflow) {
    const errors = [];
    const warnings = [];

    if (!workflow.id) errors.push('Workflow id is required');
    if (!workflow.name) errors.push('Workflow name is required');
    if (!workflow.tenantId) errors.push('Workflow tenantId is required');

    if (!Object.values(AIKnowledgeWorkflowManager.WORKFLOW_STATUSES).includes(workflow.status)) {
      errors.push(`Invalid workflow status: ${workflow.status}`);
    }

    if (!Array.isArray(workflow.steps)) {
      errors.push('Workflow steps must be an array');
    }

    if (!Array.isArray(workflow.dependencies)) {
      errors.push('Workflow dependencies must be an array');
    }

    if (workflow.steps.length === 0) {
      warnings.push('Workflow has no declared steps');
    }

    const stepIds = new Set();

    for (const step of workflow.steps) {
      if (!step || typeof step !== 'object') {
        errors.push('Each workflow step must be an object');
        continue;
      }

      if (!step.id) {
        errors.push('Each workflow step requires an id');
      }

      if (step.id && stepIds.has(step.id)) {
        errors.push(`Duplicate workflow step id: ${step.id}`);
      }

      if (step.id) {
        stepIds.add(step.id);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  #validateWorkflowOrThrow(workflow) {
    const result = this.#validateWorkflow(workflow);

    if (!result.valid && this.strictValidation) {
      throw new Error(`Invalid workflow definition: ${result.errors.join('; ')}`);
    }

    return result;
  }

  #assertValidStatus(status) {
    if (!Object.values(AIKnowledgeWorkflowManager.WORKFLOW_STATUSES).includes(status)) {
      throw new Error(`Invalid workflow status: ${status}`);
    }
  }

  #assertValidTransition(previousStatus, nextStatus) {
    const allowedTransitions = {
      draft: ['active', 'archived', 'disabled'],
      active: ['paused', 'deprecated', 'archived', 'disabled'],
      paused: ['active', 'archived', 'disabled'],
      deprecated: ['archived', 'disabled'],
      archived: ['disabled'],
      disabled: ['draft']
    };

    if (!allowedTransitions[previousStatus]?.includes(nextStatus)) {
      throw new Error(`Invalid workflow status transition: ${previousStatus} -> ${nextStatus}`);
    }
  }

  #matchesFilter(workflow, filter) {
    if (filter.tenantId && workflow.tenantId !== filter.tenantId) return false;
    if (filter.status && workflow.status !== filter.status) return false;
    if (filter.version && workflow.version !== filter.version) return false;

    if (Array.isArray(filter.tags) && filter.tags.length > 0) {
      const workflowTags = new Set(workflow.tags || []);
      return filter.tags.every((tag) => workflowTags.has(tag));
    }

    return true;
  }

  #matchesAuditFilter(entry, filter) {
    if (filter.event && entry.event !== filter.event) return false;
    if (filter.workflowId && entry.workflowId !== filter.workflowId) return false;
    if (filter.tenantId && entry.tenantId !== filter.tenantId) return false;
    return true;
  }

  #createVersionRecord(workflow, reason) {
    return {
      id: this.idGenerator('knowledge-workflow-version'),
      workflowId: workflow.id,
      version: workflow.version,
      reason,
      createdAt: this.#now(),
      workflow: this.#clone(workflow)
    };
  }

  #recordAudit(event, workflowId, details = {}) {
    const entry = {
      id: this.idGenerator('knowledge-workflow-audit'),
      event,
      workflowId,
      tenantId: this.tenantId,
      details,
      timestamp: this.#now()
    };

    this.auditLog.push(entry);

    if (this.auditLog.length > this.maxAuditEntries) {
      this.auditLog.splice(0, this.auditLog.length - this.maxAuditEntries);
    }

    this.statistics.auditEvents += 1;
    this.statistics.lastEventAt = entry.timestamp;
  }

  #emit(event, payload) {
    this.statistics.emittedEvents += 1;

    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(event, this.#clone(payload));
    }
  }

  #runGovernanceHooks(action, workflow) {
    for (const hook of this.governanceHooks) {
      if (typeof hook === 'function') {
        hook({
          action,
          workflow: this.#clone(workflow),
          tenantId: this.tenantId,
          timestamp: this.#now()
        });
      }
    }
  }

  #runComplianceHooks(action, workflow) {
    for (const hook of this.complianceHooks) {
      if (typeof hook === 'function') {
        hook({
          action,
          workflow: this.#clone(workflow),
          tenantId: this.tenantId,
          timestamp: this.#now()
        });
      }
    }
  }

  #getWorkflowOrThrow(workflowId) {
    const workflow = this.workflows.get(workflowId);

    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    return workflow;
  }

  #assertWritable() {
    if (this.locked) {
      throw new Error('AIKnowledgeWorkflowManager is locked');
    }
  }

  #createEmptyStatistics() {
    return {
      auditEvents: 0,
      emittedEvents: 0,
      lastEventAt: null
    };
  }

  #incrementPatchVersion(version) {
    const parts = String(version || '1.0.0').split('.').map((value) => Number(value));
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;

    return `${major}.${minor}.${patch}`;
  }

  #defaultIdGenerator(prefix = 'id') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIKnowledgeWorkflowManager;