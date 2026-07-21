/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIDecisionPolicyManager.js
 *
 * Responsibility:
 * Enterprise repository and metadata manager for Decision Layer policies.
 *
 * This manager does NOT evaluate, execute, approve, govern, audit, explain,
 * simulate, optimize, orchestrate, or apply policies.
 */

export class AIDecisionPolicyManager {
  constructor(options = {}) {
    this.managerId = options.managerId || 'inteliora-ai-decision-policy-manager';
    this.version = options.version || '2.0.0';
    this.environment = options.environment || 'enterprise';

    this.policies = new Map();
    this.policyVersions = new Map();
    this.policyCatalog = new Map();
    this.policyTemplates = new Map();
    this.policyPackages = new Map();
    this.policyBundles = new Map();

    this.tenantIndex = new Map();
    this.domainIndex = new Map();
    this.categoryIndex = new Map();
    this.providerIndex = new Map();
    this.engineIndex = new Map();
    this.tagIndex = new Map();
    this.labelIndex = new Map();
    this.statusIndex = new Map();
    this.scopeIndex = new Map();

    this.eventHandlers = new Map();

    this.metrics = {
      registeredPolicies: 0,
      activePolicies: 0,
      inactivePolicies: 0,
      archivedPolicies: 0,
      registeredTemplates: 0,
      registeredPackages: 0,
      registeredBundles: 0,
      imports: 0,
      exports: 0,
      structuralValidations: 0,
      failedStructuralValidations: 0,
      lastUpdatedAt: null
    };

    this.lockToken = Symbol('AIDecisionPolicyManagerLock');
  }

  registerPolicy(policyDefinition) {
    const policy = this.#normalizePolicy(policyDefinition);
    this.#validatePolicyStructure(policy);

    if (this.policies.has(policy.id)) {
      throw new Error(`Policy already registered: ${policy.id}`);
    }

    this.policies.set(policy.id, policy);
    this.#registerVersion(policy);
    this.#indexPolicy(policy);

    this.metrics.registeredPolicies += 1;
    this.#refreshPolicyCounters();
    this.#touch();

    this.#emit('policy.registered', this.#toPublicPolicy(policy));

    return this.#toPublicPolicy(policy);
  }

  upsertPolicy(policyDefinition) {
    const policy = this.#normalizePolicy(policyDefinition);
    this.#validatePolicyStructure(policy);

    const existing = this.policies.get(policy.id);

    if (existing) {
      this.#removeFromIndexes(existing);
    } else {
      this.metrics.registeredPolicies += 1;
    }

    this.policies.set(policy.id, policy);
    this.#registerVersion(policy);
    this.#indexPolicy(policy);

    this.#refreshPolicyCounters();
    this.#touch();

    this.#emit(existing ? 'policy.updated' : 'policy.registered', this.#toPublicPolicy(policy));

    return this.#toPublicPolicy(policy);
  }

  getPolicy(policyId) {
    const policy = this.policies.get(policyId);
    return policy ? this.#toPublicPolicy(policy) : null;
  }

  hasPolicy(policyId) {
    return this.policies.has(policyId);
  }

  removePolicy(policyId) {
    const policy = this.policies.get(policyId);

    if (!policy) {
      return false;
    }

    this.#removeFromIndexes(policy);
    this.policies.delete(policyId);

    this.#refreshPolicyCounters();
    this.#touch();

    this.#emit('policy.removed', this.#toPublicPolicy(policy));

    return true;
  }

  setPolicyStatus(policyId, status, metadata = {}) {
    const allowedStatuses = ['draft', 'active', 'inactive', 'deprecated', 'archived'];

    if (!allowedStatuses.includes(status)) {
      throw new Error(`Invalid policy status: ${status}`);
    }

    const policy = this.policies.get(policyId);

    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    this.#removeFromIndexes(policy);

    const updatedPolicy = {
      ...policy,
      status,
      lifecycle: {
        ...policy.lifecycle,
        status,
        updatedAt: this.#now(),
        statusMetadata: {
          ...(policy.lifecycle.statusMetadata || {}),
          [status]: {
            timestamp: this.#now(),
            metadata: this.#clone(metadata)
          }
        }
      }
    };

    if (status === 'active') {
      updatedPolicy.activation = {
        activatedAt: this.#now(),
        metadata: this.#clone(metadata)
      };
    }

    if (status === 'inactive' || status === 'archived' || status === 'deprecated') {
      updatedPolicy.deactivation = {
        deactivatedAt: this.#now(),
        reason: metadata.reason || null,
        metadata: this.#clone(metadata)
      };
    }

    this.policies.set(policyId, updatedPolicy);
    this.#indexPolicy(updatedPolicy);
    this.#registerVersion(updatedPolicy);

    this.#refreshPolicyCounters();
    this.#touch();

    this.#emit('policy.status.changed', this.#toPublicPolicy(updatedPolicy));

    return this.#toPublicPolicy(updatedPolicy);
  }

  classifyPolicy(policyId, classification = {}) {
    const policy = this.policies.get(policyId);

    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    this.#removeFromIndexes(policy);

    const updatedPolicy = {
      ...policy,
      classification: {
        ...policy.classification,
        domains: this.#uniqueArray(classification.domains || policy.classification.domains),
        categories: this.#uniqueArray(classification.categories || policy.classification.categories),
        tags: this.#uniqueArray(classification.tags || policy.classification.tags),
        labels: this.#uniqueArray(classification.labels || policy.classification.labels)
      },
      lifecycle: {
        ...policy.lifecycle,
        updatedAt: this.#now()
      }
    };

    this.policies.set(policyId, updatedPolicy);
    this.#indexPolicy(updatedPolicy);
    this.#registerVersion(updatedPolicy);

    this.#touch();
    this.#emit('policy.classified', this.#toPublicPolicy(updatedPolicy));

    return this.#toPublicPolicy(updatedPolicy);
  }

  registerTemplate(templateDefinition) {
    const template = this.#normalizeTemplate(templateDefinition);

    if (this.policyTemplates.has(template.id)) {
      throw new Error(`Policy template already registered: ${template.id}`);
    }

    this.policyTemplates.set(template.id, template);

    this.metrics.registeredTemplates = this.policyTemplates.size;
    this.#touch();

    this.#emit('policy.template.registered', this.#clone(template));

    return this.#clone(template);
  }

  getTemplate(templateId) {
    const template = this.policyTemplates.get(templateId);
    return template ? this.#clone(template) : null;
  }

  registerPackage(packageDefinition) {
    const policyPackage = this.#normalizePackage(packageDefinition);

    if (this.policyPackages.has(policyPackage.id)) {
      throw new Error(`Policy package already registered: ${policyPackage.id}`);
    }

    this.policyPackages.set(policyPackage.id, policyPackage);

    this.metrics.registeredPackages = this.policyPackages.size;
    this.#touch();

    this.#emit('policy.package.registered', this.#clone(policyPackage));

    return this.#clone(policyPackage);
  }

  getPackage(packageId) {
    const policyPackage = this.policyPackages.get(packageId);
    return policyPackage ? this.#clone(policyPackage) : null;
  }

  registerBundle(bundleDefinition) {
    const bundle = this.#normalizeBundle(bundleDefinition);

    if (this.policyBundles.has(bundle.id)) {
      throw new Error(`Policy bundle already registered: ${bundle.id}`);
    }

    this.policyBundles.set(bundle.id, bundle);

    this.metrics.registeredBundles = this.policyBundles.size;
    this.#touch();

    this.#emit('policy.bundle.registered', this.#clone(bundle));

    return this.#clone(bundle);
  }

  getBundle(bundleId) {
    const bundle = this.policyBundles.get(bundleId);
    return bundle ? this.#clone(bundle) : null;
  }

  searchPolicies(query = {}) {
    const results = [];

    for (const policy of this.policies.values()) {
      if (this.#matchesQuery(policy, query)) {
        results.push(this.#toPublicPolicy(policy));
      }
    }

    return this.#sortResults(results, query.sortBy, query.sortDirection);
  }

  listPolicies() {
    return Array.from(this.policies.values()).map((policy) => this.#toPublicPolicy(policy));
  }

  listPoliciesByTenant(tenantId) {
    return this.#listByIndex(this.tenantIndex, tenantId);
  }

  listPoliciesByDomain(domain) {
    return this.#listByIndex(this.domainIndex, domain);
  }

  listPoliciesByCategory(category) {
    return this.#listByIndex(this.categoryIndex, category);
  }

  listPoliciesByTag(tag) {
    return this.#listByIndex(this.tagIndex, tag);
  }

  listPoliciesByLabel(label) {
    return this.#listByIndex(this.labelIndex, label);
  }

  listPoliciesByStatus(status) {
    return this.#listByIndex(this.statusIndex, status);
  }

  listPoliciesByScope(scope) {
    return this.#listByIndex(this.scopeIndex, scope);
  }

  listPolicyVersions(policyId) {
    return this.#clone(this.policyVersions.get(policyId) || []);
  }

  getLatestPolicyVersion(policyId) {
    const versions = this.policyVersions.get(policyId) || [];
    return versions.length ? this.#clone(versions[versions.length - 1]) : null;
  }

  validatePolicyStructure(policyDefinition) {
    const policy = this.#normalizePolicy(policyDefinition);
    this.#validatePolicyStructure(policy);

    this.metrics.structuralValidations += 1;
    this.#touch();

    return {
      valid: true,
      policyId: policy.id,
      version: policy.version,
      validatedAt: this.#now()
    };
  }

  exportPolicies(format = 'json') {
    if (format !== 'json') {
      throw new Error(`Unsupported export format: ${format}`);
    }

    const payload = {
      managerId: this.managerId,
      version: this.version,
      exportedAt: this.#now(),
      policies: this.listPolicies(),
      templates: Array.from(this.policyTemplates.values()).map((item) => this.#clone(item)),
      packages: Array.from(this.policyPackages.values()).map((item) => this.#clone(item)),
      bundles: Array.from(this.policyBundles.values()).map((item) => this.#clone(item))
    };

    this.metrics.exports += 1;
    this.#touch();

    this.#emit('policy.exported', {
      format,
      totalPolicies: payload.policies.length,
      exportedAt: payload.exportedAt
    });

    return JSON.stringify(payload, null, 2);
  }

  importPolicies(serializedPayload, options = {}) {
    const parsed = typeof serializedPayload === 'string'
      ? JSON.parse(serializedPayload)
      : this.#clone(serializedPayload);

    if (!parsed || !Array.isArray(parsed.policies)) {
      throw new Error('Invalid policy import payload');
    }

    const imported = [];

    for (const policy of parsed.policies) {
      const result = options.upsert === true
        ? this.upsertPolicy(policy)
        : this.registerPolicy(policy);

      imported.push(result);
    }

    if (Array.isArray(parsed.templates)) {
      for (const template of parsed.templates) {
        if (options.upsert === true && this.policyTemplates.has(template.id)) {
          this.policyTemplates.set(template.id, this.#normalizeTemplate(template));
        } else if (!this.policyTemplates.has(template.id)) {
          this.registerTemplate(template);
        }
      }
    }

    if (Array.isArray(parsed.packages)) {
      for (const policyPackage of parsed.packages) {
        if (options.upsert === true && this.policyPackages.has(policyPackage.id)) {
          this.policyPackages.set(policyPackage.id, this.#normalizePackage(policyPackage));
        } else if (!this.policyPackages.has(policyPackage.id)) {
          this.registerPackage(policyPackage);
        }
      }
    }

    if (Array.isArray(parsed.bundles)) {
      for (const bundle of parsed.bundles) {
        if (options.upsert === true && this.policyBundles.has(bundle.id)) {
          this.policyBundles.set(bundle.id, this.#normalizeBundle(bundle));
        } else if (!this.policyBundles.has(bundle.id)) {
          this.registerBundle(bundle);
        }
      }
    }

    this.metrics.imports += 1;
    this.#touch();

    this.#emit('policy.imported', {
      importedPolicies: imported.length,
      importedAt: this.#now()
    });

    return {
      importedPolicies: imported.length,
      policies: imported
    };
  }

  serializePolicy(policyId) {
    const policy = this.policies.get(policyId);

    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    return JSON.stringify(this.#toPublicPolicy(policy), null, 2);
  }

  getCatalogSnapshot() {
    return {
      managerId: this.managerId,
      version: this.version,
      generatedAt: this.#now(),
      totalPolicies: this.policies.size,
      totalTemplates: this.policyTemplates.size,
      totalPackages: this.policyPackages.size,
      totalBundles: this.policyBundles.size,
      metrics: this.getMetrics(),
      policies: this.listPolicies()
    };
  }

  getMetrics() {
    return this.#clone(this.metrics);
  }

  getObservabilityMetadata() {
    return {
      managerId: this.managerId,
      version: this.version,
      environment: this.environment,
      metrics: this.getMetrics(),
      indexes: {
        tenants: this.tenantIndex.size,
        domains: this.domainIndex.size,
        categories: this.categoryIndex.size,
        providers: this.providerIndex.size,
        engines: this.engineIndex.size,
        tags: this.tagIndex.size,
        labels: this.labelIndex.size,
        statuses: this.statusIndex.size,
        scopes: this.scopeIndex.size
      },
      generatedAt: this.#now()
    };
  }

  on(eventName, handler) {
    if (typeof handler !== 'function') {
      throw new Error('Event handler must be a function');
    }

    if (!this.eventHandlers.has(eventName)) {
      this.eventHandlers.set(eventName, new Set());
    }

    this.eventHandlers.get(eventName).add(handler);

    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    const handlers = this.eventHandlers.get(eventName);

    if (!handlers) {
      return false;
    }

    return handlers.delete(handler);
  }

  clear() {
    this.policies.clear();
    this.policyVersions.clear();
    this.policyCatalog.clear();
    this.policyTemplates.clear();
    this.policyPackages.clear();
    this.policyBundles.clear();

    this.tenantIndex.clear();
    this.domainIndex.clear();
    this.categoryIndex.clear();
    this.providerIndex.clear();
    this.engineIndex.clear();
    this.tagIndex.clear();
    this.labelIndex.clear();
    this.statusIndex.clear();
    this.scopeIndex.clear();

    this.#refreshPolicyCounters();
    this.#touch();

    this.#emit('policy.manager.cleared', {
      managerId: this.managerId,
      clearedAt: this.#now()
    });
  }

  #normalizePolicy(policyDefinition) {
    if (!policyDefinition || typeof policyDefinition !== 'object') {
      throw new Error('Policy definition must be an object');
    }

    const now = this.#now();

    return {
      id: policyDefinition.id,
      name: policyDefinition.name,
      description: policyDefinition.description || '',
      version: policyDefinition.version || '1.0.0',
      status: policyDefinition.status || 'draft',
      scope: policyDefinition.scope || 'enterprise',
      tenantId: policyDefinition.tenantId || 'global',
      providerId: policyDefinition.providerId || null,
      engineId: policyDefinition.engineId || null,

      classification: {
        domains: this.#uniqueArray(policyDefinition.classification?.domains || policyDefinition.domains || []),
        categories: this.#uniqueArray(policyDefinition.classification?.categories || policyDefinition.categories || []),
        tags: this.#uniqueArray(policyDefinition.classification?.tags || policyDefinition.tags || []),
        labels: this.#uniqueArray(policyDefinition.classification?.labels || policyDefinition.labels || [])
      },

      metadata: this.#clone(policyDefinition.metadata || {}),

      context: {
        decisionContext: this.#clone(policyDefinition.context?.decisionContext || {}),
        executionContext: this.#clone(policyDefinition.context?.executionContext || {}),
        policyContext: this.#clone(policyDefinition.context?.policyContext || {})
      },

      dependencies: this.#uniqueArray(policyDefinition.dependencies || []),
      priorities: this.#clone(policyDefinition.priorities || {}),
      ordering: this.#clone(policyDefinition.ordering || {}),
      composition: this.#clone(policyDefinition.composition || {}),
      inheritance: this.#clone(policyDefinition.inheritance || {}),

      distribution: {
        channels: this.#uniqueArray(policyDefinition.distribution?.channels || []),
        targets: this.#uniqueArray(policyDefinition.distribution?.targets || []),
        metadata: this.#clone(policyDefinition.distribution?.metadata || {})
      },

      lifecycle: {
        status: policyDefinition.status || 'draft',
        createdAt: policyDefinition.lifecycle?.createdAt || now,
        updatedAt: now,
        createdBy: policyDefinition.lifecycle?.createdBy || policyDefinition.createdBy || 'system',
        updatedBy: policyDefinition.lifecycle?.updatedBy || policyDefinition.updatedBy || 'system',
        statusMetadata: this.#clone(policyDefinition.lifecycle?.statusMetadata || {})
      },

      activation: this.#clone(policyDefinition.activation || null),
      deactivation: this.#clone(policyDefinition.deactivation || null),

      observability: {
        logging: this.#clone(policyDefinition.observability?.logging || {}),
        monitoring: this.#clone(policyDefinition.observability?.monitoring || {}),
        metrics: this.#clone(policyDefinition.observability?.metrics || {}),
        telemetry: this.#clone(policyDefinition.observability?.telemetry || {})
      },

      serialization: {
        format: policyDefinition.serialization?.format || 'json',
        schemaVersion: policyDefinition.serialization?.schemaVersion || '1.0.0'
      }
    };
  }

  #normalizeTemplate(templateDefinition) {
    if (!templateDefinition || typeof templateDefinition !== 'object') {
      throw new Error('Policy template definition must be an object');
    }

    if (!templateDefinition.id || !templateDefinition.name) {
      throw new Error('Policy template requires id and name');
    }

    return {
      id: templateDefinition.id,
      name: templateDefinition.name,
      description: templateDefinition.description || '',
      version: templateDefinition.version || '1.0.0',
      scope: templateDefinition.scope || 'enterprise',
      metadata: this.#clone(templateDefinition.metadata || {}),
      structure: this.#clone(templateDefinition.structure || {}),
      createdAt: templateDefinition.createdAt || this.#now()
    };
  }

  #normalizePackage(packageDefinition) {
    if (!packageDefinition || typeof packageDefinition !== 'object') {
      throw new Error('Policy package definition must be an object');
    }

    if (!packageDefinition.id || !packageDefinition.name) {
      throw new Error('Policy package requires id and name');
    }

    return {
      id: packageDefinition.id,
      name: packageDefinition.name,
      description: packageDefinition.description || '',
      version: packageDefinition.version || '1.0.0',
      policyIds: this.#uniqueArray(packageDefinition.policyIds || []),
      metadata: this.#clone(packageDefinition.metadata || {}),
      createdAt: packageDefinition.createdAt || this.#now()
    };
  }

  #normalizeBundle(bundleDefinition) {
    if (!bundleDefinition || typeof bundleDefinition !== 'object') {
      throw new Error('Policy bundle definition must be an object');
    }

    if (!bundleDefinition.id || !bundleDefinition.name) {
      throw new Error('Policy bundle requires id and name');
    }

    return {
      id: bundleDefinition.id,
      name: bundleDefinition.name,
      description: bundleDefinition.description || '',
      version: bundleDefinition.version || '1.0.0',
      packageIds: this.#uniqueArray(bundleDefinition.packageIds || []),
      policyIds: this.#uniqueArray(bundleDefinition.policyIds || []),
      metadata: this.#clone(bundleDefinition.metadata || {}),
      createdAt: bundleDefinition.createdAt || this.#now()
    };
  }

  #validatePolicyStructure(policy) {
    this.metrics.structuralValidations += 1;

    const requiredFields = ['id', 'name', 'version', 'status', 'scope', 'tenantId'];

    for (const field of requiredFields) {
      if (!policy[field]) {
        this.metrics.failedStructuralValidations += 1;
        throw new Error(`Invalid policy structure. Missing field: ${field}`);
      }
    }

    const allowedStatuses = ['draft', 'active', 'inactive', 'deprecated', 'archived'];

    if (!allowedStatuses.includes(policy.status)) {
      this.metrics.failedStructuralValidations += 1;
      throw new Error(`Invalid policy status: ${policy.status}`);
    }

    return true;
  }

  #registerVersion(policy) {
    if (!this.policyVersions.has(policy.id)) {
      this.policyVersions.set(policy.id, []);
    }

    const versions = this.policyVersions.get(policy.id);

    versions.push({
      policyId: policy.id,
      version: policy.version,
      status: policy.status,
      snapshot: this.#toPublicPolicy(policy),
      registeredAt: this.#now()
    });
  }

  #indexPolicy(policy) {
    this.#addToIndex(this.tenantIndex, policy.tenantId, policy.id);
    this.#addToIndex(this.statusIndex, policy.status, policy.id);
    this.#addToIndex(this.scopeIndex, policy.scope, policy.id);

    if (policy.providerId) {
      this.#addToIndex(this.providerIndex, policy.providerId, policy.id);
    }

    if (policy.engineId) {
      this.#addToIndex(this.engineIndex, policy.engineId, policy.id);
    }

    for (const domain of policy.classification.domains) {
      this.#addToIndex(this.domainIndex, domain, policy.id);
    }

    for (const category of policy.classification.categories) {
      this.#addToIndex(this.categoryIndex, category, policy.id);
    }

    for (const tag of policy.classification.tags) {
      this.#addToIndex(this.tagIndex, tag, policy.id);
    }

    for (const label of policy.classification.labels) {
      this.#addToIndex(this.labelIndex, label, policy.id);
    }

    this.policyCatalog.set(policy.id, {
      id: policy.id,
      name: policy.name,
      version: policy.version,
      status: policy.status,
      scope: policy.scope,
      tenantId: policy.tenantId,
      providerId: policy.providerId,
      engineId: policy.engineId,
      classification: this.#clone(policy.classification),
      lifecycle: this.#clone(policy.lifecycle)
    });
  }

  #removeFromIndexes(policy) {
    this.#removeFromIndex(this.tenantIndex, policy.tenantId, policy.id);
    this.#removeFromIndex(this.statusIndex, policy.status, policy.id);
    this.#removeFromIndex(this.scopeIndex, policy.scope, policy.id);

    if (policy.providerId) {
      this.#removeFromIndex(this.providerIndex, policy.providerId, policy.id);
    }

    if (policy.engineId) {
      this.#removeFromIndex(this.engineIndex, policy.engineId, policy.id);
    }

    for (const domain of policy.classification.domains) {
      this.#removeFromIndex(this.domainIndex, domain, policy.id);
    }

    for (const category of policy.classification.categories) {
      this.#removeFromIndex(this.categoryIndex, category, policy.id);
    }

    for (const tag of policy.classification.tags) {
      this.#removeFromIndex(this.tagIndex, tag, policy.id);
    }

    for (const label of policy.classification.labels) {
      this.#removeFromIndex(this.labelIndex, label, policy.id);
    }

    this.policyCatalog.delete(policy.id);
  }

  #addToIndex(index, key, policyId) {
    if (!index.has(key)) {
      index.set(key, new Set());
    }

    index.get(key).add(policyId);
  }

  #removeFromIndex(index, key, policyId) {
    const bucket = index.get(key);

    if (!bucket) {
      return;
    }

    bucket.delete(policyId);

    if (bucket.size === 0) {
      index.delete(key);
    }
  }

  #listByIndex(index, key) {
    const bucket = index.get(key);

    if (!bucket) {
      return [];
    }

    return Array.from(bucket)
      .map((policyId) => this.getPolicy(policyId))
      .filter(Boolean);
  }

  #matchesQuery(policy, query) {
    if (query.id && policy.id !== query.id) return false;
    if (query.name && !policy.name.toLowerCase().includes(String(query.name).toLowerCase())) return false;
    if (query.status && policy.status !== query.status) return false;
    if (query.scope && policy.scope !== query.scope) return false;
    if (query.tenantId && policy.tenantId !== query.tenantId) return false;
    if (query.providerId && policy.providerId !== query.providerId) return false;
    if (query.engineId && policy.engineId !== query.engineId) return false;

    if (query.domain && !policy.classification.domains.includes(query.domain)) return false;
    if (query.category && !policy.classification.categories.includes(query.category)) return false;
    if (query.tag && !policy.classification.tags.includes(query.tag)) return false;
    if (query.label && !policy.classification.labels.includes(query.label)) return false;

    return true;
  }

  #sortResults(results, sortBy = 'name', sortDirection = 'asc') {
    const direction = sortDirection === 'desc' ? -1 : 1;

    return results.sort((a, b) => {
      const left = a[sortBy] || '';
      const right = b[sortBy] || '';

      if (left < right) return -1 * direction;
      if (left > right) return 1 * direction;

      return 0;
    });
  }

  #toPublicPolicy(policy) {
    return this.#clone(policy);
  }

  #refreshPolicyCounters() {
    let active = 0;
    let inactive = 0;
    let archived = 0;

    for (const policy of this.policies.values()) {
      if (policy.status === 'active') active += 1;
      if (policy.status === 'inactive') inactive += 1;
      if (policy.status === 'archived') archived += 1;
    }

    this.metrics.activePolicies = active;
    this.metrics.inactivePolicies = inactive;
    this.metrics.archivedPolicies = archived;
    this.metrics.registeredPolicies = this.policies.size;
  }

  #emit(eventName, payload) {
    const handlers = this.eventHandlers.get(eventName);

    if (!handlers) {
      return;
    }

    for (const handler of handlers) {
      handler(this.#clone(payload));
    }
  }

  #touch() {
    this.metrics.lastUpdatedAt = this.#now();
  }

  #now() {
    return new Date().toISOString();
  }

  #uniqueArray(value) {
    if (!Array.isArray(value)) {
      return [];
    }

    return Array.from(new Set(value.filter((item) => item !== null && item !== undefined)));
  }

  #clone(value) {
    if (value === null || value === undefined) {
      return value;
    }

    return JSON.parse(JSON.stringify(value));
  }
}

export default AIDecisionPolicyManager;