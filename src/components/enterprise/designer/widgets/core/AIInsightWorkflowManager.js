/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightWorkflowManager.js
 *
 * Enterprise Workflow Manager for AI Insight Layer.
 *
 * Responsibilities:
 * - Workflow definition lifecycle
 * - Workflow registry
 * - Workflow versioning
 * - Workflow metadata governance
 * - Workflow validation
 * - Workflow compilation
 * - Workflow serialization / deserialization
 * - Workflow import / export
 * - Workflow templates
 * - Workflow cloning
 * - Workflow publishing / deprecation / rollback
 * - Workflow search / filtering / discovery
 * - Workflow policies / permissions / ownership
 * - Workflow graph / DAG / branch / merge / rules / conditions
 *
 * This manager does NOT execute insights.
 * This manager does NOT orchestrate runtime execution.
 * This manager does NOT replace AIInsightEngine.
 * This manager does NOT replace AIInsightOrchestrationManager.
 * This manager does NOT replace AIInsightRegistry.
 * This manager does NOT replace AIInsightMetadataManager.
 * This manager does NOT replace AIInsightProviderManager.
 */

export class AIInsightWorkflowManager {
  static WORKFLOW_STATUS = Object.freeze({
    DRAFT: 'draft',
    VALIDATED: 'validated',
    COMPILED: 'compiled',
    PUBLISHED: 'published',
    DEPRECATED: 'deprecated',
    ARCHIVED: 'archived'
  });

  static TRIGGER_TYPES = Object.freeze({
    MANUAL: 'manual',
    API: 'api',
    EVENT: 'event',
    TIME: 'time',
    SCHEDULE: 'schedule',
    WEBHOOK: 'webhook',
    STREAM: 'stream'
  });

  static NODE_TYPES = Object.freeze({
    INSIGHT: 'insight',
    CONDITION: 'condition',
    RULE: 'rule',
    BRANCH: 'branch',
    MERGE: 'merge',
    TRANSFORM: 'transform',
    CHECKPOINT: 'checkpoint',
    VARIABLE: 'variable',
    INPUT: 'input',
    OUTPUT: 'output',
    DOCUMENTATION: 'documentation',
    EXTENSION: 'extension'
  });

  constructor(options = {}) {
    this.workflowStore = new Map();
    this.workflowVersions = new Map();
    this.workflowTemplates = new Map();
    this.workflowSnapshots = new Map();
    this.workflowAuditLog = new Map();
    this.workflowCompiledCache = new Map();
    this.workflowIndexes = {
      byTag: new Map(),
      byCategory: new Map(),
      byOwner: new Map(),
      byStatus: new Map(),
      byTrigger: new Map()
    };

    this.policies = options.policies || {};
    this.permissionResolver = options.permissionResolver || null;
    this.clock = options.clock || (() => new Date().toISOString());
    this.idFactory = options.idFactory || (() => crypto.randomUUID());
    this.extensions = new Map();

    this.defaultTenantId = options.defaultTenantId || 'default';
  }

  registerWorkflow(definition, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const normalized = this.normalizeWorkflowDefinition(definition, tenantId);

    this.assertWorkflowDoesNotExist(normalized.id, tenantId);
    this.validateWorkflowDefinition(normalized);

    const workflow = {
      ...normalized,
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.DRAFT,
      version: normalized.version || '1.0.0',
      createdAt: this.clock(),
      updatedAt: this.clock(),
      publishedAt: null,
      deprecatedAt: null,
      archivedAt: null
    };

    this.persistWorkflow(workflow);
    this.registerVersion(workflow);
    this.indexWorkflow(workflow);
    this.audit(workflow.id, tenantId, 'workflow.registered', context);

    return this.clone(workflow);
  }

  createWorkflow(payload, context = {}) {
    const definition = {
      id: payload.id || this.idFactory(),
      name: payload.name,
      description: payload.description || '',
      tenantId: this.resolveTenantId(context),
      owner: payload.owner || context.actor || 'system',
      category: payload.category || 'general',
      tags: payload.tags || [],
      metadata: payload.metadata || {},
      variables: payload.variables || {},
      parameters: payload.parameters || {},
      inputs: payload.inputs || [],
      outputs: payload.outputs || [],
      triggers: payload.triggers || [{ type: AIInsightWorkflowManager.TRIGGER_TYPES.MANUAL }],
      graph: payload.graph || { nodes: [], edges: [] },
      policies: payload.policies || {},
      permissions: payload.permissions || {},
      dependencies: payload.dependencies || [],
      documentation: payload.documentation || '',
      scheduling: payload.scheduling || null,
      analytics: payload.analytics || {},
      audit: payload.audit || {},
      cache: payload.cache || {},
      extensions: payload.extensions || {}
    };

    return this.registerWorkflow(definition, context);
  }

  updateWorkflow(workflowId, patch, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const current = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertWritable(current);
    this.assertPermission(current, context, 'workflow:update');

    const updated = {
      ...current,
      ...patch,
      id: current.id,
      tenantId: current.tenantId,
      version: patch.version || this.incrementPatchVersion(current.version),
      updatedAt: this.clock()
    };

    this.validateWorkflowDefinition(updated);

    this.removeIndexes(current);
    this.persistWorkflow(updated);
    this.registerVersion(updated);
    this.indexWorkflow(updated);
    this.invalidateCompiledCache(workflowId, tenantId);
    this.audit(workflowId, tenantId, 'workflow.updated', context);

    return this.clone(updated);
  }

  publishWorkflow(workflowId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(workflow, context, 'workflow:publish');

    const validation = this.validateWorkflowDefinition(workflow);
    if (!validation.valid) {
      throw new Error(`Workflow cannot be published: ${validation.errors.join('; ')}`);
    }

    const compiled = this.compileWorkflow(workflowId, context);

    const published = {
      ...workflow,
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.PUBLISHED,
      publishedAt: this.clock(),
      updatedAt: this.clock(),
      compiledRef: compiled.compiledId
    };

    this.removeIndexes(workflow);
    this.persistWorkflow(published);
    this.registerVersion(published);
    this.indexWorkflow(published);
    this.audit(workflowId, tenantId, 'workflow.published', context);

    return this.clone(published);
  }

  deprecateWorkflow(workflowId, reason = '', context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(workflow, context, 'workflow:deprecate');

    const deprecated = {
      ...workflow,
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.DEPRECATED,
      deprecatedAt: this.clock(),
      deprecationReason: reason,
      updatedAt: this.clock()
    };

    this.removeIndexes(workflow);
    this.persistWorkflow(deprecated);
    this.registerVersion(deprecated);
    this.indexWorkflow(deprecated);
    this.invalidateCompiledCache(workflowId, tenantId);
    this.audit(workflowId, tenantId, 'workflow.deprecated', context);

    return this.clone(deprecated);
  }

  archiveWorkflow(workflowId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(workflow, context, 'workflow:archive');

    const archived = {
      ...workflow,
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.ARCHIVED,
      archivedAt: this.clock(),
      updatedAt: this.clock()
    };

    this.removeIndexes(workflow);
    this.persistWorkflow(archived);
    this.registerVersion(archived);
    this.indexWorkflow(archived);
    this.invalidateCompiledCache(workflowId, tenantId);
    this.audit(workflowId, tenantId, 'workflow.archived', context);

    return this.clone(archived);
  }

  cloneWorkflow(workflowId, overrides = {}, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const source = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(source, context, 'workflow:clone');

    const cloned = {
      ...source,
      ...overrides,
      id: overrides.id || this.idFactory(),
      name: overrides.name || `${source.name} Copy`,
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.DRAFT,
      version: '1.0.0',
      createdAt: this.clock(),
      updatedAt: this.clock(),
      publishedAt: null,
      deprecatedAt: null,
      archivedAt: null,
      sourceWorkflowId: source.id
    };

    delete cloned.compiledRef;

    this.validateWorkflowDefinition(cloned);
    this.persistWorkflow(cloned);
    this.registerVersion(cloned);
    this.indexWorkflow(cloned);
    this.audit(cloned.id, tenantId, 'workflow.cloned', context);

    return this.clone(cloned);
  }

  registerTemplate(template, context = {}) {
    const tenantId = this.resolveTenantId(context);

    const normalized = {
      id: template.id || this.idFactory(),
      tenantId,
      name: template.name,
      description: template.description || '',
      category: template.category || 'general',
      tags: template.tags || [],
      definition: template.definition,
      createdAt: this.clock(),
      updatedAt: this.clock()
    };

    this.validateWorkflowDefinition({
      ...normalized.definition,
      id: normalized.definition.id || normalized.id,
      tenantId
    });

    this.workflowTemplates.set(this.key(normalized.id, tenantId), normalized);
    this.audit(normalized.id, tenantId, 'workflow.template.registered', context);

    return this.clone(normalized);
  }

  createWorkflowFromTemplate(templateId, overrides = {}, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const template = this.workflowTemplates.get(this.key(templateId, tenantId));

    if (!template) {
      throw new Error(`Workflow template not found: ${templateId}`);
    }

    const definition = {
      ...template.definition,
      ...overrides,
      id: overrides.id || this.idFactory(),
      tenantId,
      metadata: {
        ...(template.definition.metadata || {}),
        ...(overrides.metadata || {}),
        templateId
      }
    };

    return this.registerWorkflow(definition, context);
  }

  validateWorkflowDefinition(definition) {
    const errors = [];

    if (!definition.id) errors.push('Workflow id is required');
    if (!definition.name) errors.push('Workflow name is required');
    if (!definition.tenantId) errors.push('Workflow tenantId is required');
    if (!definition.owner) errors.push('Workflow owner is required');
    if (!definition.graph) errors.push('Workflow graph is required');

    if (definition.graph) {
      if (!Array.isArray(definition.graph.nodes)) errors.push('Workflow graph.nodes must be an array');
      if (!Array.isArray(definition.graph.edges)) errors.push('Workflow graph.edges must be an array');

      if (Array.isArray(definition.graph.nodes)) {
        const nodeIds = new Set();

        for (const node of definition.graph.nodes) {
          if (!node.id) errors.push('Workflow node id is required');
          if (!node.type) errors.push(`Workflow node type is required for node ${node.id || '<unknown>'}`);
          if (nodeIds.has(node.id)) errors.push(`Duplicate workflow node id: ${node.id}`);
          nodeIds.add(node.id);
        }

        if (Array.isArray(definition.graph.edges)) {
          for (const edge of definition.graph.edges) {
            if (!edge.from) errors.push('Workflow edge.from is required');
            if (!edge.to) errors.push('Workflow edge.to is required');
            if (edge.from && !nodeIds.has(edge.from)) errors.push(`Workflow edge references unknown source node: ${edge.from}`);
            if (edge.to && !nodeIds.has(edge.to)) errors.push(`Workflow edge references unknown target node: ${edge.to}`);
          }
        }

        if (errors.length === 0 && this.hasCycle(definition.graph)) {
          errors.push('Workflow graph must be a DAG and cannot contain cycles');
        }
      }
    }

    if (definition.triggers && !Array.isArray(definition.triggers)) {
      errors.push('Workflow triggers must be an array');
    }

    if (definition.inputs && !Array.isArray(definition.inputs)) {
      errors.push('Workflow inputs must be an array');
    }

    if (definition.outputs && !Array.isArray(definition.outputs)) {
      errors.push('Workflow outputs must be an array');
    }

    if (errors.length > 0) {
      throw new Error(`Invalid workflow definition: ${errors.join('; ')}`);
    }

    return {
      valid: true,
      errors: []
    };
  }

  compileWorkflow(workflowId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(workflow, context, 'workflow:compile');
    this.validateWorkflowDefinition(workflow);

    const compiledId = this.key(`${workflow.id}:${workflow.version}`, tenantId);

    const compiled = {
      compiledId,
      workflowId: workflow.id,
      tenantId,
      version: workflow.version,
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.COMPILED,
      topologicalOrder: this.topologicalSort(workflow.graph),
      graph: this.optimizeGraph(workflow.graph),
      inputs: workflow.inputs,
      outputs: workflow.outputs,
      variables: workflow.variables,
      parameters: workflow.parameters,
      triggers: workflow.triggers,
      dependencies: workflow.dependencies,
      policies: workflow.policies,
      permissions: workflow.permissions,
      metadata: workflow.metadata,
      compiledAt: this.clock()
    };

    this.workflowCompiledCache.set(compiledId, compiled);
    this.audit(workflowId, tenantId, 'workflow.compiled', context);

    return this.clone(compiled);
  }

  getCompiledWorkflow(workflowId, version, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const compiledId = this.key(`${workflowId}:${version}`, tenantId);
    const compiled = this.workflowCompiledCache.get(compiledId);

    return compiled ? this.clone(compiled) : null;
  }

  createSnapshot(workflowId, label = '', context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(workflow, context, 'workflow:snapshot');

    const snapshot = {
      id: this.idFactory(),
      workflowId,
      tenantId,
      label,
      version: workflow.version,
      definition: this.clone(workflow),
      createdAt: this.clock(),
      createdBy: context.actor || 'system'
    };

    const key = this.key(workflowId, tenantId);
    if (!this.workflowSnapshots.has(key)) {
      this.workflowSnapshots.set(key, []);
    }

    this.workflowSnapshots.get(key).push(snapshot);
    this.audit(workflowId, tenantId, 'workflow.snapshot.created', context);

    return this.clone(snapshot);
  }

  rollbackToSnapshot(workflowId, snapshotId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(workflow, context, 'workflow:rollback');

    const snapshots = this.workflowSnapshots.get(this.key(workflowId, tenantId)) || [];
    const snapshot = snapshots.find(item => item.id === snapshotId);

    if (!snapshot) {
      throw new Error(`Workflow snapshot not found: ${snapshotId}`);
    }

    const restored = {
      ...snapshot.definition,
      version: this.incrementPatchVersion(workflow.version),
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.DRAFT,
      updatedAt: this.clock()
    };

    this.removeIndexes(workflow);
    this.persistWorkflow(restored);
    this.registerVersion(restored);
    this.indexWorkflow(restored);
    this.invalidateCompiledCache(workflowId, tenantId);
    this.audit(workflowId, tenantId, 'workflow.rollback.completed', context);

    return this.clone(restored);
  }

  exportWorkflow(workflowId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.getWorkflowOrThrow(workflowId, tenantId);

    this.assertPermission(workflow, context, 'workflow:export');

    return this.serializeWorkflow(workflow);
  }

  importWorkflow(serializedWorkflow, context = {}) {
    const definition = this.deserializeWorkflow(serializedWorkflow);
    const tenantId = this.resolveTenantId(context);

    const imported = {
      ...definition,
      id: definition.id || this.idFactory(),
      tenantId,
      status: AIInsightWorkflowManager.WORKFLOW_STATUS.DRAFT,
      createdAt: this.clock(),
      updatedAt: this.clock()
    };

    return this.registerWorkflow(imported, context);
  }

  serializeWorkflow(workflow) {
    return JSON.stringify({
      schema: 'inteliora.ai.workflow.v1',
      exportedAt: this.clock(),
      workflow
    });
  }

  deserializeWorkflow(serializedWorkflow) {
    const payload = typeof serializedWorkflow === 'string'
      ? JSON.parse(serializedWorkflow)
      : serializedWorkflow;

    if (!payload || payload.schema !== 'inteliora.ai.workflow.v1') {
      throw new Error('Unsupported workflow serialization schema');
    }

    return payload.workflow;
  }

  searchWorkflows(criteria = {}, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflows = [];

    for (const workflow of this.workflowStore.values()) {
      if (workflow.tenantId !== tenantId) continue;
      if (criteria.status && workflow.status !== criteria.status) continue;
      if (criteria.owner && workflow.owner !== criteria.owner) continue;
      if (criteria.category && workflow.category !== criteria.category) continue;
      if (criteria.tag && !(workflow.tags || []).includes(criteria.tag)) continue;
      if (criteria.trigger && !(workflow.triggers || []).some(trigger => trigger.type === criteria.trigger)) continue;

      if (criteria.query) {
        const query = criteria.query.toLowerCase();
        const haystack = [
          workflow.name,
          workflow.description,
          workflow.category,
          ...(workflow.tags || [])
        ].join(' ').toLowerCase();

        if (!haystack.includes(query)) continue;
      }

      workflows.push(this.clone(workflow));
    }

    return workflows;
  }

  getWorkflow(workflowId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    const workflow = this.workflowStore.get(this.key(workflowId, tenantId));
    return workflow ? this.clone(workflow) : null;
  }

  listWorkflowVersions(workflowId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    return this.clone(this.workflowVersions.get(this.key(workflowId, tenantId)) || []);
  }

  getAuditLog(workflowId, context = {}) {
    const tenantId = this.resolveTenantId(context);
    return this.clone(this.workflowAuditLog.get(this.key(workflowId, tenantId)) || []);
  }

  registerExtension(name, extension) {
    if (!name || typeof name !== 'string') {
      throw new Error('Extension name is required');
    }

    if (!extension || typeof extension !== 'object') {
      throw new Error('Extension must be an object');
    }

    this.extensions.set(name, extension);
  }

  getExtension(name) {
    return this.extensions.get(name) || null;
  }

  normalizeWorkflowDefinition(definition, tenantId) {
    return {
      id: definition.id || this.idFactory(),
      tenantId: definition.tenantId || tenantId,
      name: definition.name,
      description: definition.description || '',
      owner: definition.owner || 'system',
      category: definition.category || 'general',
      tags: Array.isArray(definition.tags) ? definition.tags : [],
      metadata: definition.metadata || {},
      variables: definition.variables || {},
      parameters: definition.parameters || {},
      inputs: Array.isArray(definition.inputs) ? definition.inputs : [],
      outputs: Array.isArray(definition.outputs) ? definition.outputs : [],
      triggers: Array.isArray(definition.triggers)
        ? definition.triggers
        : [{ type: AIInsightWorkflowManager.TRIGGER_TYPES.MANUAL }],
      graph: definition.graph || { nodes: [], edges: [] },
      policies: definition.policies || {},
      permissions: definition.permissions || {},
      dependencies: Array.isArray(definition.dependencies) ? definition.dependencies : [],
      documentation: definition.documentation || '',
      scheduling: definition.scheduling || null,
      analytics: definition.analytics || {},
      audit: definition.audit || {},
      cache: definition.cache || {},
      extensions: definition.extensions || {},
      version: definition.version || '1.0.0'
    };
  }

  persistWorkflow(workflow) {
    this.workflowStore.set(this.key(workflow.id, workflow.tenantId), this.clone(workflow));
  }

  registerVersion(workflow) {
    const key = this.key(workflow.id, workflow.tenantId);

    if (!this.workflowVersions.has(key)) {
      this.workflowVersions.set(key, []);
    }

    this.workflowVersions.get(key).push({
      version: workflow.version,
      status: workflow.status,
      createdAt: workflow.createdAt,
      updatedAt: workflow.updatedAt,
      definition: this.clone(workflow)
    });
  }

  indexWorkflow(workflow) {
    this.addIndex(this.workflowIndexes.byStatus, workflow.status, workflow);
    this.addIndex(this.workflowIndexes.byOwner, workflow.owner, workflow);
    this.addIndex(this.workflowIndexes.byCategory, workflow.category, workflow);

    for (const tag of workflow.tags || []) {
      this.addIndex(this.workflowIndexes.byTag, tag, workflow);
    }

    for (const trigger of workflow.triggers || []) {
      this.addIndex(this.workflowIndexes.byTrigger, trigger.type, workflow);
    }
  }

  removeIndexes(workflow) {
    this.removeIndex(this.workflowIndexes.byStatus, workflow.status, workflow);
    this.removeIndex(this.workflowIndexes.byOwner, workflow.owner, workflow);
    this.removeIndex(this.workflowIndexes.byCategory, workflow.category, workflow);

    for (const tag of workflow.tags || []) {
      this.removeIndex(this.workflowIndexes.byTag, tag, workflow);
    }

    for (const trigger of workflow.triggers || []) {
      this.removeIndex(this.workflowIndexes.byTrigger, trigger.type, workflow);
    }
  }

  addIndex(index, value, workflow) {
    if (!index.has(value)) {
      index.set(value, new Set());
    }

    index.get(value).add(this.key(workflow.id, workflow.tenantId));
  }

  removeIndex(index, value, workflow) {
    if (!index.has(value)) return;

    index.get(value).delete(this.key(workflow.id, workflow.tenantId));

    if (index.get(value).size === 0) {
      index.delete(value);
    }
  }

  optimizeGraph(graph) {
    return {
      nodes: [...graph.nodes].sort((a, b) => String(a.id).localeCompare(String(b.id))),
      edges: [...graph.edges].sort((a, b) => `${a.from}:${a.to}`.localeCompare(`${b.from}:${b.to}`))
    };
  }

  topologicalSort(graph) {
    const adjacency = new Map();
    const indegree = new Map();

    for (const node of graph.nodes) {
      adjacency.set(node.id, []);
      indegree.set(node.id, 0);
    }

    for (const edge of graph.edges) {
      adjacency.get(edge.from).push(edge.to);
      indegree.set(edge.to, indegree.get(edge.to) + 1);
    }

    const queue = [];
    for (const [nodeId, degree] of indegree.entries()) {
      if (degree === 0) queue.push(nodeId);
    }

    const result = [];

    while (queue.length > 0) {
      const current = queue.shift();
      result.push(current);

      for (const next of adjacency.get(current)) {
        indegree.set(next, indegree.get(next) - 1);

        if (indegree.get(next) === 0) {
          queue.push(next);
        }
      }
    }

    if (result.length !== graph.nodes.length) {
      throw new Error('Workflow graph contains a cycle');
    }

    return result;
  }

  hasCycle(graph) {
    try {
      this.topologicalSort(graph);
      return false;
    } catch {
      return true;
    }
  }

  invalidateCompiledCache(workflowId, tenantId) {
    for (const key of this.workflowCompiledCache.keys()) {
      if (key.includes(`${tenantId}:${workflowId}:`) || key.includes(`${workflowId}:`)) {
        this.workflowCompiledCache.delete(key);
      }
    }
  }

  assertWorkflowDoesNotExist(workflowId, tenantId) {
    if (this.workflowStore.has(this.key(workflowId, tenantId))) {
      throw new Error(`Workflow already exists: ${workflowId}`);
    }
  }

  getWorkflowOrThrow(workflowId, tenantId) {
    const workflow = this.workflowStore.get(this.key(workflowId, tenantId));

    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    return this.clone(workflow);
  }

  assertWritable(workflow) {
    if (
      workflow.status === AIInsightWorkflowManager.WORKFLOW_STATUS.ARCHIVED ||
      workflow.status === AIInsightWorkflowManager.WORKFLOW_STATUS.DEPRECATED
    ) {
      throw new Error(`Workflow is not writable in status: ${workflow.status}`);
    }
  }

  assertPermission(workflow, context, permission) {
    if (!this.permissionResolver) return true;

    const allowed = this.permissionResolver({
      workflow,
      actor: context.actor || 'system',
      permission,
      context
    });

    if (!allowed) {
      throw new Error(`Permission denied: ${permission}`);
    }

    return true;
  }

  audit(workflowId, tenantId, event, context = {}) {
    const key = this.key(workflowId, tenantId);

    if (!this.workflowAuditLog.has(key)) {
      this.workflowAuditLog.set(key, []);
    }

    this.workflowAuditLog.get(key).push({
      event,
      workflowId,
      tenantId,
      actor: context.actor || 'system',
      timestamp: this.clock(),
      correlationId: context.correlationId || null,
      metadata: context.metadata || {}
    });
  }

  incrementPatchVersion(version) {
    const parts = String(version || '1.0.0').split('.').map(Number);
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;

    return `${major}.${minor}.${patch}`;
  }

  resolveTenantId(context = {}) {
    return context.tenantId || this.defaultTenantId;
  }

  key(id, tenantId) {
    return `${tenantId}:${id}`;
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIInsightWorkflowManager;