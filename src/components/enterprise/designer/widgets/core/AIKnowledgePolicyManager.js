/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgePolicyManager.js
 *
 * Enterprise manager for centralized Knowledge Layer policy governance.
 * No AI execution, no inference, no retrieval, no embeddings, no RAG.
 */

export class AIKnowledgePolicyManager {
  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    eventBus = null,
    auditManager = null,
    governanceHooks = [],
    complianceHooks = [],
    logger = console,
    clock = () => new Date()
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = executionContext;
    this.decisionContext = decisionContext;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.governanceHooks = Array.isArray(governanceHooks) ? governanceHooks : [];
    this.complianceHooks = Array.isArray(complianceHooks) ? complianceHooks : [];
    this.logger = logger;
    this.clock = clock;

    this.registry = new Map();
    this.templates = new Map();
    this.categories = new Map();
    this.snapshots = new Map();
    this.auditTrail = [];
    this.eventLog = [];

    this.statistics = {
      created: 0,
      updated: 0,
      deleted: 0,
      restored: 0,
      imported: 0,
      exported: 0,
      validationErrors: 0,
      events: 0
    };

    Object.seal(this);
  }

  createPolicy(definition = {}) {
    const now = this.#now();

    const policy = {
      id: this.#requireString(definition.id, 'Policy id is required'),
      tenantId: definition.tenantId || this.tenantId,
      name: this.#requireString(definition.name, 'Policy name is required'),
      description: definition.description || '',
      category: definition.category || 'general',
      version: definition.version || '1.0.0',
      status: definition.status || 'draft',
      enabled: definition.enabled !== false,

      rulesMetadata: definition.rulesMetadata || {},
      scopeMetadata: definition.scopeMetadata || {},
      contextMetadata: definition.contextMetadata || {},
      visibilityMetadata: definition.visibilityMetadata || {},
      accessMetadata: definition.accessMetadata || {},
      classificationMetadata: definition.classificationMetadata || {},
      retentionMetadata: definition.retentionMetadata || {},
      securityMetadata: definition.securityMetadata || {},
      monitoringMetadata: definition.monitoringMetadata || {},

      metadata: definition.metadata || {},
      tags: Array.isArray(definition.tags) ? [...definition.tags] : [],

      lifecycle: {
        createdAt: now,
        updatedAt: now,
        createdBy: definition.createdBy || this.executionContext.actor || 'system',
        updatedBy: definition.updatedBy || this.executionContext.actor || 'system'
      },

      versions: [],
      audit: []
    };

    this.validatePolicy(policy);

    if (this.registry.has(this.#key(policy.tenantId, policy.id))) {
      throw new Error(`Policy already exists: ${policy.id}`);
    }

    this.#runGovernanceHooks('create', policy);
    this.#runComplianceHooks('create', policy);

    this.registry.set(this.#key(policy.tenantId, policy.id), policy);
    this.#registerCategory(policy.category);
    this.statistics.created++;

    this.#record('policy.created', policy);

    return this.#clone(policy);
  }

  updatePolicy(policyId, updates = {}, tenantId = this.tenantId) {
    const policy = this.#getPolicyRef(policyId, tenantId);
    const previous = this.#clone(policy);

    policy.versions.push({
      version: policy.version,
      snapshot: previous,
      createdAt: this.#now()
    });

    Object.assign(policy, {
      ...updates,
      id: policy.id,
      tenantId: policy.tenantId,
      lifecycle: {
        ...policy.lifecycle,
        updatedAt: this.#now(),
        updatedBy: updates.updatedBy || this.executionContext.actor || 'system'
      }
    });

    this.validatePolicy(policy);

    this.#runGovernanceHooks('update', policy);
    this.#runComplianceHooks('update', policy);

    this.statistics.updated++;
    this.#record('policy.updated', policy, { previous });

    return this.#clone(policy);
  }

  deletePolicy(policyId, tenantId = this.tenantId) {
    const policy = this.#getPolicyRef(policyId, tenantId);

    this.#runGovernanceHooks('delete', policy);
    this.#runComplianceHooks('delete', policy);

    this.registry.delete(this.#key(tenantId, policyId));
    this.statistics.deleted++;

    this.#record('policy.deleted', policy);

    return true;
  }

  getPolicy(policyId, tenantId = this.tenantId) {
    return this.#clone(this.#getPolicyRef(policyId, tenantId));
  }

  listPolicies({ tenantId = this.tenantId, category, status, enabled, tags = [] } = {}) {
    return [...this.registry.values()]
      .filter(policy => policy.tenantId === tenantId)
      .filter(policy => !category || policy.category === category)
      .filter(policy => !status || policy.status === status)
      .filter(policy => enabled === undefined || policy.enabled === enabled)
      .filter(policy => tags.every(tag => policy.tags.includes(tag)))
      .map(policy => this.#clone(policy));
  }

  searchPolicies(query = '', options = {}) {
    const normalized = String(query).toLowerCase();

    return this.listPolicies(options).filter(policy => {
      return (
        policy.id.toLowerCase().includes(normalized) ||
        policy.name.toLowerCase().includes(normalized) ||
        policy.description.toLowerCase().includes(normalized) ||
        policy.category.toLowerCase().includes(normalized) ||
        policy.tags.some(tag => String(tag).toLowerCase().includes(normalized))
      );
    });
  }

  queryPolicies(predicate, options = {}) {
    if (typeof predicate !== 'function') {
      throw new Error('Policy query predicate must be a function');
    }

    return this.listPolicies(options).filter(predicate);
  }

  validatePolicy(policy) {
    const errors = [];

    if (!policy.id || typeof policy.id !== 'string') errors.push('id must be a non-empty string');
    if (!policy.name || typeof policy.name !== 'string') errors.push('name must be a non-empty string');
    if (!policy.tenantId || typeof policy.tenantId !== 'string') errors.push('tenantId must be a non-empty string');
    if (!policy.version || typeof policy.version !== 'string') errors.push('version must be a non-empty string');
    if (!policy.status || typeof policy.status !== 'string') errors.push('status must be a non-empty string');

    const metadataFields = [
      'rulesMetadata',
      'scopeMetadata',
      'contextMetadata',
      'visibilityMetadata',
      'accessMetadata',
      'classificationMetadata',
      'retentionMetadata',
      'securityMetadata',
      'monitoringMetadata',
      'metadata'
    ];

    for (const field of metadataFields) {
      if (!this.#isPlainObject(policy[field])) {
        errors.push(`${field} must be an object`);
      }
    }

    if (!Array.isArray(policy.tags)) errors.push('tags must be an array');

    if (errors.length > 0) {
      this.statistics.validationErrors++;
      throw new Error(`Invalid policy definition: ${errors.join('; ')}`);
    }

    return true;
  }

  registerTemplate(template = {}) {
    const id = this.#requireString(template.id, 'Template id is required');

    const normalized = {
      id,
      name: template.name || id,
      description: template.description || '',
      category: template.category || 'general',
      defaults: template.defaults || {},
      metadata: template.metadata || {},
      createdAt: this.#now()
    };

    this.templates.set(id, normalized);
    this.#record('policy.template.registered', normalized);

    return this.#clone(normalized);
  }

  createFromTemplate(templateId, overrides = {}) {
    const template = this.templates.get(templateId);

    if (!template) {
      throw new Error(`Policy template not found: ${templateId}`);
    }

    return this.createPolicy({
      ...template.defaults,
      ...overrides,
      category: overrides.category || template.category,
      metadata: {
        ...template.metadata,
        ...(overrides.metadata || {}),
        templateId
      }
    });
  }

  createSnapshot(snapshotId = `snapshot-${Date.now()}`) {
    const snapshot = {
      id: snapshotId,
      tenantId: this.tenantId,
      createdAt: this.#now(),
      registry: this.serialize(),
      statistics: this.#clone(this.statistics)
    };

    this.snapshots.set(snapshotId, snapshot);
    this.#record('policy.snapshot.created', snapshot);

    return this.#clone(snapshot);
  }

  restoreSnapshot(snapshotId) {
    const snapshot = this.snapshots.get(snapshotId);

    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    this.import(snapshot.registry, { replace: true });
    this.statistics.restored++;
    this.#record('policy.snapshot.restored', snapshot);

    return true;
  }

  serialize() {
    return {
      tenantId: this.tenantId,
      exportedAt: this.#now(),
      policies: [...this.registry.values()].map(policy => this.#clone(policy)),
      templates: [...this.templates.values()].map(template => this.#clone(template)),
      categories: [...this.categories.values()].map(category => this.#clone(category)),
      statistics: this.#clone(this.statistics)
    };
  }

  export() {
    this.statistics.exported++;
    const payload = this.serialize();
    this.#record('policy.exported', payload);
    return payload;
  }

  import(payload, { replace = false } = {}) {
    if (!payload || !Array.isArray(payload.policies)) {
      throw new Error('Invalid import payload');
    }

    if (replace) {
      this.registry.clear();
      this.templates.clear();
      this.categories.clear();
    }

    for (const policy of payload.policies) {
      this.validatePolicy(policy);
      this.registry.set(this.#key(policy.tenantId, policy.id), this.#clone(policy));
      this.#registerCategory(policy.category);
    }

    if (Array.isArray(payload.templates)) {
      for (const template of payload.templates) {
        this.templates.set(template.id, this.#clone(template));
      }
    }

    if (Array.isArray(payload.categories)) {
      for (const category of payload.categories) {
        this.categories.set(category.id, this.#clone(category));
      }
    }

    this.statistics.imported++;
    this.#record('policy.imported', { count: payload.policies.length, replace });

    return true;
  }

  getStatistics() {
    return {
      ...this.#clone(this.statistics),
      totalPolicies: this.registry.size,
      totalTemplates: this.templates.size,
      totalCategories: this.categories.size,
      totalSnapshots: this.snapshots.size
    };
  }

  getAuditTrail() {
    return this.#clone(this.auditTrail);
  }

  getEvents() {
    return this.#clone(this.eventLog);
  }

  getSDK() {
    return Object.freeze({
      createPolicy: this.createPolicy.bind(this),
      updatePolicy: this.updatePolicy.bind(this),
      deletePolicy: this.deletePolicy.bind(this),
      getPolicy: this.getPolicy.bind(this),
      listPolicies: this.listPolicies.bind(this),
      searchPolicies: this.searchPolicies.bind(this),
      queryPolicies: this.queryPolicies.bind(this),
      registerTemplate: this.registerTemplate.bind(this),
      createFromTemplate: this.createFromTemplate.bind(this),
      createSnapshot: this.createSnapshot.bind(this),
      restoreSnapshot: this.restoreSnapshot.bind(this),
      export: this.export.bind(this),
      import: this.import.bind(this),
      getStatistics: this.getStatistics.bind(this),
      getAuditTrail: this.getAuditTrail.bind(this),
      getEvents: this.getEvents.bind(this)
    });
  }

  #getPolicyRef(policyId, tenantId) {
    const policy = this.registry.get(this.#key(tenantId, policyId));

    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    return policy;
  }

  #registerCategory(categoryId) {
    if (!this.categories.has(categoryId)) {
      this.categories.set(categoryId, {
        id: categoryId,
        name: categoryId,
        createdAt: this.#now()
      });
    }
  }

  #runGovernanceHooks(action, policy) {
    for (const hook of this.governanceHooks) {
      if (typeof hook === 'function') {
        hook({ action, policy: this.#clone(policy), context: this.executionContext });
      }
    }
  }

  #runComplianceHooks(action, policy) {
    for (const hook of this.complianceHooks) {
      if (typeof hook === 'function') {
        hook({ action, policy: this.#clone(policy), context: this.decisionContext });
      }
    }
  }

  #record(type, subject, extra = {}) {
    const event = {
      id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      type,
      tenantId: this.tenantId,
      timestamp: this.#now(),
      subject: this.#clone(subject),
      executionContext: this.#clone(this.executionContext),
      decisionContext: this.#clone(this.decisionContext),
      ...extra
    };

    this.eventLog.push(event);
    this.auditTrail.push(event);
    this.statistics.events++;

    if (this.auditManager && typeof this.auditManager.record === 'function') {
      this.auditManager.record(event);
    }

    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, event);
    }

    return event;
  }

  #key(tenantId, policyId) {
    return `${tenantId}:${policyId}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #requireString(value, message) {
    if (!value || typeof value !== 'string') {
      throw new Error(message);
    }

    return value;
  }

  #isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

export default AIKnowledgePolicyManager;