// src/components/enterprise/ai/core/AIDecisionGovernanceManager.js

class AIDecisionGovernanceManager {
  constructor({
    tenantId = 'default',
    context = {},
    logger = console,
    telemetry = null,
    clock = () => new Date()
  } = {}) {
    this.tenantId = tenantId;
    this.context = Object.freeze({ ...context });
    this.logger = logger;
    this.telemetry = telemetry;
    this.clock = clock;

    this.governanceRegistry = new Map();
    this.governanceCatalog = new Map();
    this.governanceRepository = new Map();
    this.governanceTemplates = new Map();
    this.governancePackages = new Map();
    this.governanceBundles = new Map();

    this.relationships = new Map();
    this.dependencies = new Map();
    this.indexes = {
      byDomain: new Map(),
      byLevel: new Map(),
      byStatus: new Map(),
      byCategory: new Map(),
      byTag: new Map(),
      byOwner: new Map(),
      byTenant: new Map()
    };

    this.version = '1.0.0';
    this.initialized = false;
  }

  initialize() {
    if (this.initialized) {
      return this.getState();
    }

    this.initialized = true;
    this.log('info', 'AIDecisionGovernanceManager initialized', {
      tenantId: this.tenantId,
      version: this.version
    });

    return this.getState();
  }

  registerGovernanceModel(model = {}) {
    const normalized = this.normalizeGovernanceModel(model);
    this.validateGovernanceStructure(normalized);

    this.governanceRegistry.set(normalized.id, normalized);
    this.governanceCatalog.set(normalized.id, this.createCatalogEntry(normalized));
    this.governanceRepository.set(normalized.id, normalized);

    this.updateIndexes(normalized);
    this.emitMetric('governance.model.registered', {
      id: normalized.id,
      tenantId: normalized.tenantId
    });

    return normalized;
  }

  registerTemplate(template = {}) {
    const normalized = this.normalizeGovernanceArtifact(template, 'template');
    this.governanceTemplates.set(normalized.id, normalized);
    return normalized;
  }

  registerPackage(pkg = {}) {
    const normalized = this.normalizeGovernanceArtifact(pkg, 'package');
    this.governancePackages.set(normalized.id, normalized);
    return normalized;
  }

  registerBundle(bundle = {}) {
    const normalized = this.normalizeGovernanceArtifact(bundle, 'bundle');
    this.governanceBundles.set(normalized.id, normalized);
    return normalized;
  }

  getGovernanceModel(id) {
    return this.clone(this.governanceRepository.get(id) || null);
  }

  listGovernanceModels(filters = {}) {
    let values = Array.from(this.governanceRepository.values());

    if (filters.tenantId) {
      values = values.filter(item => item.tenantId === filters.tenantId);
    }

    if (filters.domain) {
      values = values.filter(item => item.domain === filters.domain);
    }

    if (filters.level) {
      values = values.filter(item => item.level === filters.level);
    }

    if (filters.status) {
      values = values.filter(item => item.status === filters.status);
    }

    if (filters.category) {
      values = values.filter(item => item.classification.categories.includes(filters.category));
    }

    if (filters.tag) {
      values = values.filter(item => item.classification.tags.includes(filters.tag));
    }

    if (filters.owner) {
      values = values.filter(item => item.ownership.owner === filters.owner);
    }

    return this.clone(values);
  }

  searchGovernanceModels(query = '') {
    const needle = String(query).toLowerCase();

    return this.clone(
      Array.from(this.governanceRepository.values()).filter(item => {
        const searchable = [
          item.id,
          item.name,
          item.description,
          item.domain,
          item.level,
          item.status,
          ...item.classification.categories,
          ...item.classification.tags,
          ...item.classification.labels
        ]
          .join(' ')
          .toLowerCase();

        return searchable.includes(needle);
      })
    );
  }

  addRelationship(sourceId, targetId, type, metadata = {}) {
    this.ensureModelExists(sourceId);
    this.ensureModelExists(targetId);

    const relationship = Object.freeze({
      id: this.createId('gov_rel'),
      sourceId,
      targetId,
      type,
      metadata: Object.freeze({ ...metadata }),
      createdAt: this.now()
    });

    this.relationships.set(relationship.id, relationship);
    return relationship;
  }

  addDependency(sourceId, dependencyId, metadata = {}) {
    this.ensureModelExists(sourceId);
    this.ensureModelExists(dependencyId);

    const dependency = Object.freeze({
      id: this.createId('gov_dep'),
      sourceId,
      dependencyId,
      metadata: Object.freeze({ ...metadata }),
      createdAt: this.now()
    });

    this.dependencies.set(dependency.id, dependency);
    return dependency;
  }

  exportGovernanceState() {
    return {
      manager: 'AIDecisionGovernanceManager',
      version: this.version,
      tenantId: this.tenantId,
      exportedAt: this.now(),
      registry: Array.from(this.governanceRegistry.values()),
      catalog: Array.from(this.governanceCatalog.values()),
      repository: Array.from(this.governanceRepository.values()),
      templates: Array.from(this.governanceTemplates.values()),
      packages: Array.from(this.governancePackages.values()),
      bundles: Array.from(this.governanceBundles.values()),
      relationships: Array.from(this.relationships.values()),
      dependencies: Array.from(this.dependencies.values())
    };
  }

  importGovernanceState(payload = {}) {
    if (!payload || typeof payload !== 'object') {
      throw new TypeError('Invalid governance import payload');
    }

    const repository = Array.isArray(payload.repository) ? payload.repository : [];

    repository.forEach(model => {
      this.registerGovernanceModel(model);
    });

    this.importArtifacts(payload.templates, this.governanceTemplates, 'template');
    this.importArtifacts(payload.packages, this.governancePackages, 'package');
    this.importArtifacts(payload.bundles, this.governanceBundles, 'bundle');

    return this.getState();
  }

  serialize() {
    return JSON.stringify(this.exportGovernanceState());
  }

  deserialize(serialized) {
    return this.importGovernanceState(JSON.parse(serialized));
  }

  getState() {
    return Object.freeze({
      initialized: this.initialized,
      tenantId: this.tenantId,
      version: this.version,
      governanceModels: this.governanceRepository.size,
      templates: this.governanceTemplates.size,
      packages: this.governancePackages.size,
      bundles: this.governanceBundles.size,
      relationships: this.relationships.size,
      dependencies: this.dependencies.size
    });
  }

  normalizeGovernanceModel(model) {
    const now = this.now();

    return Object.freeze({
      id: model.id || this.createId('gov_model'),
      tenantId: model.tenantId || this.tenantId,
      name: model.name || 'Unnamed Governance Model',
      description: model.description || '',
      domain: model.domain || 'enterprise',
      scope: Object.freeze(model.scope || {}),
      context: Object.freeze({
        ...this.context,
        ...(model.context || {})
      }),
      level: model.level || 'enterprise',
      status: model.status || 'draft',
      version: model.version || '1.0.0',

      hierarchy: Object.freeze(model.hierarchy || {}),
      structure: Object.freeze(model.structure || {}),
      units: Object.freeze(model.units || {}),
      roles: Object.freeze(model.roles || {}),
      responsibilities: Object.freeze(model.responsibilities || {}),
      ownership: Object.freeze({
        owner: model.ownership?.owner || model.owner || null,
        delegates: Object.freeze(model.ownership?.delegates || []),
        authorities: Object.freeze(model.ownership?.authorities || [])
      }),

      committees: Object.freeze(model.committees || []),
      boards: Object.freeze(model.boards || []),
      decisionDomains: Object.freeze(model.decisionDomains || []),

      policyReferences: Object.freeze(model.policyReferences || []),
      standards: Object.freeze(model.standards || []),
      principles: Object.freeze(model.principles || []),
      objectives: Object.freeze(model.objectives || []),
      controls: Object.freeze(model.controls || []),
      capabilities: Object.freeze(model.capabilities || []),

      lifecycle: Object.freeze({
        createdAt: model.lifecycle?.createdAt || now,
        updatedAt: now,
        activatedAt: model.lifecycle?.activatedAt || null,
        deactivatedAt: model.lifecycle?.deactivatedAt || null
      }),

      classification: Object.freeze({
        categories: Object.freeze(model.classification?.categories || model.categories || []),
        tags: Object.freeze(model.classification?.tags || model.tags || []),
        labels: Object.freeze(model.classification?.labels || model.labels || [])
      }),

      observability: Object.freeze({
        logging: Object.freeze(model.observability?.logging || {}),
        monitoring: Object.freeze(model.observability?.monitoring || {}),
        metrics: Object.freeze(model.observability?.metrics || {}),
        telemetry: Object.freeze(model.observability?.telemetry || {})
      }),

      metadata: Object.freeze(model.metadata || {})
    });
  }

  normalizeGovernanceArtifact(artifact, type) {
    return Object.freeze({
      id: artifact.id || this.createId(`gov_${type}`),
      tenantId: artifact.tenantId || this.tenantId,
      type,
      name: artifact.name || `Unnamed Governance ${type}`,
      description: artifact.description || '',
      version: artifact.version || '1.0.0',
      status: artifact.status || 'draft',
      content: Object.freeze(artifact.content || {}),
      metadata: Object.freeze(artifact.metadata || {}),
      createdAt: artifact.createdAt || this.now(),
      updatedAt: this.now()
    });
  }

  validateGovernanceStructure(model) {
    const required = ['id', 'tenantId', 'name', 'domain', 'level', 'status', 'version'];

    required.forEach(field => {
      if (!model[field]) {
        throw new Error(`Invalid governance model: missing ${field}`);
      }
    });

    if (!model.ownership || typeof model.ownership !== 'object') {
      throw new Error('Invalid governance model: ownership metadata is required');
    }

    if (!model.classification || typeof model.classification !== 'object') {
      throw new Error('Invalid governance model: classification metadata is required');
    }

    return true;
  }

  createCatalogEntry(model) {
    return Object.freeze({
      id: model.id,
      tenantId: model.tenantId,
      name: model.name,
      domain: model.domain,
      level: model.level,
      status: model.status,
      version: model.version,
      categories: model.classification.categories,
      tags: model.classification.tags,
      labels: model.classification.labels,
      owner: model.ownership.owner,
      updatedAt: model.lifecycle.updatedAt
    });
  }

  updateIndexes(model) {
    this.addToIndex(this.indexes.byDomain, model.domain, model.id);
    this.addToIndex(this.indexes.byLevel, model.level, model.id);
    this.addToIndex(this.indexes.byStatus, model.status, model.id);
    this.addToIndex(this.indexes.byTenant, model.tenantId, model.id);

    if (model.ownership.owner) {
      this.addToIndex(this.indexes.byOwner, model.ownership.owner, model.id);
    }

    model.classification.categories.forEach(category => {
      this.addToIndex(this.indexes.byCategory, category, model.id);
    });

    model.classification.tags.forEach(tag => {
      this.addToIndex(this.indexes.byTag, tag, model.id);
    });
  }

  addToIndex(index, key, id) {
    if (!index.has(key)) {
      index.set(key, new Set());
    }

    index.get(key).add(id);
  }

  importArtifacts(items, target, type) {
    if (!Array.isArray(items)) {
      return;
    }

    items.forEach(item => {
      const normalized = this.normalizeGovernanceArtifact(item, type);
      target.set(normalized.id, normalized);
    });
  }

  ensureModelExists(id) {
    if (!this.governanceRepository.has(id)) {
      throw new Error(`Governance model not found: ${id}`);
    }
  }

  createId(prefix) {
    return `${prefix}_${this.tenantId}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }

  now() {
    return this.clock().toISOString();
  }

  clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  log(level, message, metadata = {}) {
    if (this.logger && typeof this.logger[level] === 'function') {
      this.logger[level](message, metadata);
    }
  }

  emitMetric(name, payload = {}) {
    if (this.telemetry && typeof this.telemetry.emit === 'function') {
      this.telemetry.emit(name, {
        ...payload,
        tenantId: this.tenantId,
        emittedAt: this.now()
      });
    }
  }
}

export default AIDecisionGovernanceManager;