'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeTaxonomyManager
 *
 * Centralized Enterprise registry for Knowledge Taxonomy structures,
 * controlled vocabularies, taxonomy metadata, hierarchy metadata,
 * lifecycle metadata, governance hooks, compliance hooks, security hooks,
 * privacy hooks, inventory, statistics, reports, and query APIs.
 *
 * Scope boundary:
 * - Does not classify content
 * - Does not infer semantics
 * - Does not call AI providers
 * - Does not use LLMs, prompts, RAG, embeddings, vector databases, NLP,
 *   semantic search, retrieval, or content mutation
 */

class AIKnowledgeTaxonomyManager {
  constructor(dependencies = {}) {
    this.registry = dependencies.registry || null;
    this.metadataManager = dependencies.metadataManager || null;
    this.governanceManager = dependencies.governanceManager || null;
    this.complianceManager = dependencies.complianceManager || null;
    this.securityManager = dependencies.securityManager || null;
    this.privacyManager = dependencies.privacyManager || null;
    this.auditManager = dependencies.auditManager || null;
    this.monitoringManager = dependencies.monitoringManager || null;
    this.observabilityManager = dependencies.observabilityManager || null;
    this.configurationManager = dependencies.configurationManager || null;

    this.clock = dependencies.clock || (() => new Date().toISOString());
    this.idFactory = dependencies.idFactory || this.#defaultIdFactory;

    this.taxonomies = new Map();
    this.domains = new Map();
    this.categories = new Map();
    this.nodes = new Map();
    this.vocabularies = new Map();
    this.labels = new Map();
    this.tags = new Map();
    this.hooks = new Map();

    this.eventHandlers = new Map();
    this.operationLocks = new Set();

    this.defaults = Object.freeze({
      taxonomyStatus: 'draft',
      nodeStatus: 'active',
      visibility: 'internal',
      version: '1.0.0',
      locale: 'en',
      environment: 'default',
      tenant: 'default',
      workspace: 'default'
    });
  }

  async initialize(context = {}) {
    await this.#emit('taxonomy.manager.initializing', { context });

    await this.#registerHookGroup('governance', this.governanceManager);
    await this.#registerHookGroup('compliance', this.complianceManager);
    await this.#registerHookGroup('security', this.securityManager);
    await this.#registerHookGroup('privacy', this.privacyManager);

    await this.#emit('taxonomy.manager.initialized', { context });

    return this.#result(true, 'AIKnowledgeTaxonomyManager initialized', {
      initializedAt: this.clock()
    });
  }

  async registerTaxonomy(payload, context = {}) {
    return this.#locked('registerTaxonomy', async () => {
      this.#assertObject(payload, 'taxonomy payload');

      const taxonomyId = payload.id || this.idFactory('taxonomy');
      this.#assertUnique(this.taxonomies, taxonomyId, 'taxonomy');

      const taxonomy = this.#normalizeTaxonomy(taxonomyId, payload, context);

      await this.#runHooks('security', 'beforeTaxonomyRegister', taxonomy, context);
      await this.#runHooks('privacy', 'beforeTaxonomyRegister', taxonomy, context);
      await this.#runHooks('governance', 'beforeTaxonomyRegister', taxonomy, context);
      await this.#runHooks('compliance', 'beforeTaxonomyRegister', taxonomy, context);

      this.#validateTaxonomy(taxonomy);

      this.taxonomies.set(taxonomyId, taxonomy);

      await this.#audit('taxonomy.registered', taxonomy, context);
      await this.#emit('taxonomy.registered', { taxonomy, context });

      return this.#result(true, 'Taxonomy registered', { taxonomy });
    });
  }

  async updateTaxonomyMetadata(taxonomyId, metadataPatch, context = {}) {
    return this.#locked(`updateTaxonomyMetadata:${taxonomyId}`, async () => {
      const taxonomy = this.#requireTaxonomy(taxonomyId);
      this.#assertObject(metadataPatch, 'metadata patch');

      const updated = this.#clone(taxonomy);
      updated.metadata = this.#deepMerge(updated.metadata, metadataPatch);
      updated.revision = this.#nextRevision(updated.revision);
      updated.updatedAt = this.clock();
      updated.updatedBy = context.actor || null;

      this.#validateTaxonomy(updated);

      this.taxonomies.set(taxonomyId, updated);

      await this.#audit('taxonomy.metadata.updated', updated, context);
      await this.#emit('taxonomy.metadata.updated', { taxonomy: updated, context });

      return this.#result(true, 'Taxonomy metadata updated', { taxonomy: updated });
    });
  }

  async registerNode(taxonomyId, payload, context = {}) {
    return this.#locked(`registerNode:${taxonomyId}`, async () => {
      const taxonomy = this.#requireTaxonomy(taxonomyId);
      this.#assertObject(payload, 'node payload');

      const nodeId = payload.id || this.idFactory('taxonomy-node');
      this.#assertUnique(this.nodes, nodeId, 'taxonomy node');

      const node = this.#normalizeNode(nodeId, taxonomyId, payload, context);

      this.#validateNode(node);
      this.#assertParentExists(node);

      this.nodes.set(nodeId, node);
      taxonomy.nodeIds.add(nodeId);

      if (node.parentId) {
        const parent = this.#requireNode(node.parentId);
        parent.childIds.add(nodeId);
        parent.updatedAt = this.clock();
      }

      taxonomy.revision = this.#nextRevision(taxonomy.revision);
      taxonomy.updatedAt = this.clock();

      await this.#audit('taxonomy.node.registered', node, context);
      await this.#emit('taxonomy.node.registered', { taxonomyId, node, context });

      return this.#result(true, 'Taxonomy node registered', { node });
    });
  }

  async updateNodeMetadata(nodeId, metadataPatch, context = {}) {
    return this.#locked(`updateNodeMetadata:${nodeId}`, async () => {
      const node = this.#requireNode(nodeId);
      this.#assertObject(metadataPatch, 'metadata patch');

      const updated = this.#cloneNode(node);
      updated.metadata = this.#deepMerge(updated.metadata, metadataPatch);
      updated.revision = this.#nextRevision(updated.revision);
      updated.updatedAt = this.clock();
      updated.updatedBy = context.actor || null;

      this.#validateNode(updated);
      this.nodes.set(nodeId, updated);

      const taxonomy = this.#requireTaxonomy(updated.taxonomyId);
      taxonomy.revision = this.#nextRevision(taxonomy.revision);
      taxonomy.updatedAt = this.clock();

      await this.#audit('taxonomy.node.metadata.updated', updated, context);
      await this.#emit('taxonomy.node.metadata.updated', { node: updated, context });

      return this.#result(true, 'Taxonomy node metadata updated', { node: updated });
    });
  }

  async removeNode(nodeId, context = {}) {
    return this.#locked(`removeNode:${nodeId}`, async () => {
      const node = this.#requireNode(nodeId);

      if (node.childIds.size > 0) {
        throw new Error(`Cannot remove taxonomy node "${nodeId}" because it has child relationships`);
      }

      const taxonomy = this.#requireTaxonomy(node.taxonomyId);

      if (node.parentId) {
        const parent = this.#requireNode(node.parentId);
        parent.childIds.delete(nodeId);
        parent.updatedAt = this.clock();
      }

      taxonomy.nodeIds.delete(nodeId);
      taxonomy.revision = this.#nextRevision(taxonomy.revision);
      taxonomy.updatedAt = this.clock();

      this.nodes.delete(nodeId);

      await this.#audit('taxonomy.node.removed', node, context);
      await this.#emit('taxonomy.node.removed', { node, context });

      return this.#result(true, 'Taxonomy node removed', { nodeId });
    });
  }

  async registerControlledVocabulary(payload, context = {}) {
    return this.#locked('registerControlledVocabulary', async () => {
      this.#assertObject(payload, 'controlled vocabulary payload');

      const vocabularyId = payload.id || this.idFactory('controlled-vocabulary');
      this.#assertUnique(this.vocabularies, vocabularyId, 'controlled vocabulary');

      const vocabulary = {
        id: vocabularyId,
        name: this.#requiredString(payload.name, 'vocabulary name'),
        description: payload.description || '',
        preferredTerms: this.#toStringSet(payload.preferredTerms),
        alternativeTerms: this.#toStringSet(payload.alternativeTerms),
        synonyms: this.#toStringSet(payload.synonyms),
        aliases: this.#toStringSet(payload.aliases),
        metadata: this.#clone(payload.metadata || {}),
        tenant: payload.tenant || context.tenant || this.defaults.tenant,
        workspace: payload.workspace || context.workspace || this.defaults.workspace,
        environment: payload.environment || context.environment || this.defaults.environment,
        version: payload.version || this.defaults.version,
        revision: 1,
        status: payload.status || 'active',
        createdAt: this.clock(),
        updatedAt: this.clock(),
        createdBy: context.actor || null,
        updatedBy: context.actor || null
      };

      this.vocabularies.set(vocabularyId, vocabulary);

      await this.#audit('taxonomy.vocabulary.registered', vocabulary, context);
      await this.#emit('taxonomy.vocabulary.registered', { vocabulary, context });

      return this.#result(true, 'Controlled vocabulary registered', { vocabulary });
    });
  }

  getTaxonomy(taxonomyId) {
    return this.#serializeTaxonomy(this.#requireTaxonomy(taxonomyId));
  }

  getNode(nodeId) {
    return this.#serializeNode(this.#requireNode(nodeId));
  }

  listTaxonomies(filter = {}) {
    return Array.from(this.taxonomies.values())
      .filter((taxonomy) => this.#matchesFilter(taxonomy, filter))
      .map((taxonomy) => this.#serializeTaxonomy(taxonomy));
  }

  listNodes(taxonomyId, filter = {}) {
    this.#requireTaxonomy(taxonomyId);

    return Array.from(this.nodes.values())
      .filter((node) => node.taxonomyId === taxonomyId)
      .filter((node) => this.#matchesFilter(node, filter))
      .map((node) => this.#serializeNode(node));
  }

  getTree(taxonomyId) {
    const taxonomy = this.#requireTaxonomy(taxonomyId);
    const taxonomyNodes = Array.from(taxonomy.nodeIds).map((id) => this.#requireNode(id));
    const roots = taxonomyNodes.filter((node) => !node.parentId);

    return {
      taxonomyId,
      roots: roots.map((root) => this.#buildTreeNode(root))
    };
  }

  queryTaxonomy(query = {}) {
    this.#assertObject(query, 'taxonomy query');

    const taxonomyId = query.taxonomyId || null;
    const type = query.type || null;
    const status = query.status || null;
    const label = query.label || null;
    const tag = query.tag || null;
    const tenant = query.tenant || null;
    const workspace = query.workspace || null;

    return Array.from(this.nodes.values())
      .filter((node) => !taxonomyId || node.taxonomyId === taxonomyId)
      .filter((node) => !type || node.type === type)
      .filter((node) => !status || node.status === status)
      .filter((node) => !label || node.labels.has(label))
      .filter((node) => !tag || node.tags.has(tag))
      .filter((node) => !tenant || node.tenant === tenant)
      .filter((node) => !workspace || node.workspace === workspace)
      .map((node) => this.#serializeNode(node));
  }

  searchTaxonomyMetadata(search = {}) {
    this.#assertObject(search, 'taxonomy metadata search');

    const term = String(search.term || '').toLowerCase();
    const scope = search.scope || 'all';

    if (!term) {
      return [];
    }

    const results = [];

    if (scope === 'all' || scope === 'taxonomies') {
      for (const taxonomy of this.taxonomies.values()) {
        if (this.#containsTerm(taxonomy, term)) {
          results.push({
            type: 'taxonomy',
            item: this.#serializeTaxonomy(taxonomy)
          });
        }
      }
    }

    if (scope === 'all' || scope === 'nodes') {
      for (const node of this.nodes.values()) {
        if (this.#containsTerm(node, term)) {
          results.push({
            type: 'node',
            item: this.#serializeNode(node)
          });
        }
      }
    }

    if (scope === 'all' || scope === 'vocabularies') {
      for (const vocabulary of this.vocabularies.values()) {
        if (this.#containsTerm(vocabulary, term)) {
          results.push({
            type: 'controlledVocabulary',
            item: this.#serializeVocabulary(vocabulary)
          });
        }
      }
    }

    return results;
  }

  getInventory() {
    return {
      taxonomies: this.taxonomies.size,
      nodes: this.nodes.size,
      vocabularies: this.vocabularies.size,
      labels: this.labels.size,
      tags: this.tags.size,
      generatedAt: this.clock()
    };
  }

  getStatistics() {
    const byType = {};
    const byStatus = {};
    const byTenant = {};

    for (const node of this.nodes.values()) {
      byType[node.type] = (byType[node.type] || 0) + 1;
      byStatus[node.status] = (byStatus[node.status] || 0) + 1;
      byTenant[node.tenant] = (byTenant[node.tenant] || 0) + 1;
    }

    return {
      inventory: this.getInventory(),
      nodesByType: byType,
      nodesByStatus: byStatus,
      nodesByTenant: byTenant,
      generatedAt: this.clock()
    };
  }

  generateReport(options = {}) {
    return {
      reportType: options.reportType || 'taxonomy.registry.report',
      generatedAt: this.clock(),
      inventory: this.getInventory(),
      statistics: this.getStatistics(),
      taxonomies: this.listTaxonomies(options.filter || {})
    };
  }

  exportState() {
    return {
      exportedAt: this.clock(),
      taxonomies: Array.from(this.taxonomies.values()).map((item) => this.#serializeTaxonomy(item)),
      nodes: Array.from(this.nodes.values()).map((item) => this.#serializeNode(item)),
      vocabularies: Array.from(this.vocabularies.values()).map((item) => this.#serializeVocabulary(item))
    };
  }

  importState(state, context = {}) {
    this.#assertObject(state, 'taxonomy state');

    const importedTaxonomies = Array.isArray(state.taxonomies) ? state.taxonomies : [];
    const importedNodes = Array.isArray(state.nodes) ? state.nodes : [];
    const importedVocabularies = Array.isArray(state.vocabularies) ? state.vocabularies : [];

    for (const taxonomy of importedTaxonomies) {
      const normalized = this.#normalizeTaxonomy(taxonomy.id, taxonomy, context);
      normalized.nodeIds = new Set(taxonomy.nodeIds || []);
      this.#validateTaxonomy(normalized);
      this.taxonomies.set(normalized.id, normalized);
    }

    for (const node of importedNodes) {
      const normalized = this.#normalizeNode(node.id, node.taxonomyId, node, context);
      normalized.childIds = new Set(node.childIds || []);
      this.#validateNode(normalized);
      this.nodes.set(normalized.id, normalized);
    }

    for (const vocabulary of importedVocabularies) {
      this.vocabularies.set(vocabulary.id, {
        ...vocabulary,
        preferredTerms: this.#toStringSet(vocabulary.preferredTerms),
        alternativeTerms: this.#toStringSet(vocabulary.alternativeTerms),
        synonyms: this.#toStringSet(vocabulary.synonyms),
        aliases: this.#toStringSet(vocabulary.aliases)
      });
    }

    return this.#result(true, 'Taxonomy state imported', this.getInventory());
  }

  on(eventName, handler) {
    if (typeof handler !== 'function') {
      throw new Error('Event handler must be a function');
    }

    if (!this.eventHandlers.has(eventName)) {
      this.eventHandlers.set(eventName, new Set());
    }

    this.eventHandlers.get(eventName).add(handler);

    return () => this.eventHandlers.get(eventName).delete(handler);
  }

  registerHook(group, hookName, handler) {
    if (!group || !hookName || typeof handler !== 'function') {
      throw new Error('Hook registration requires group, hookName and handler');
    }

    if (!this.hooks.has(group)) {
      this.hooks.set(group, new Map());
    }

    this.hooks.get(group).set(hookName, handler);

    return this.#result(true, 'Taxonomy hook registered', { group, hookName });
  }

  #normalizeTaxonomy(id, payload, context) {
    return {
      id: this.#requiredString(id, 'taxonomy id'),
      name: this.#requiredString(payload.name, 'taxonomy name'),
      description: payload.description || '',
      catalog: payload.catalog || null,
      domains: this.#toStringSet(payload.domains),
      labels: this.#toStringSet(payload.labels),
      tags: this.#toStringSet(payload.tags),
      nodeIds: new Set(payload.nodeIds || []),
      metadata: this.#clone(payload.metadata || {}),
      templatesMetadata: this.#clone(payload.templatesMetadata || {}),
      presetsMetadata: this.#clone(payload.presetsMetadata || {}),
      defaultsMetadata: this.#clone(payload.defaultsMetadata || {}),
      parametersMetadata: this.#clone(payload.parametersMetadata || {}),
      variablesMetadata: this.#clone(payload.variablesMetadata || {}),
      propertiesMetadata: this.#clone(payload.propertiesMetadata || {}),
      constraintsMetadata: this.#clone(payload.constraintsMetadata || {}),
      visibilityMetadata: this.#clone(payload.visibilityMetadata || {}),
      governanceMetadata: this.#clone(payload.governanceMetadata || {}),
      complianceMetadata: this.#clone(payload.complianceMetadata || {}),
      securityMetadata: this.#clone(payload.securityMetadata || {}),
      privacyMetadata: this.#clone(payload.privacyMetadata || {}),
      auditMetadata: this.#clone(payload.auditMetadata || {}),
      monitoringMetadata: this.#clone(payload.monitoringMetadata || {}),
      tenant: payload.tenant || context.tenant || this.defaults.tenant,
      workspace: payload.workspace || context.workspace || this.defaults.workspace,
      environment: payload.environment || context.environment || this.defaults.environment,
      version: payload.version || this.defaults.version,
      revision: payload.revision || 1,
      lifecycle: payload.lifecycle || 'managed',
      status: payload.status || this.defaults.taxonomyStatus,
      createdAt: payload.createdAt || this.clock(),
      updatedAt: payload.updatedAt || this.clock(),
      createdBy: payload.createdBy || context.actor || null,
      updatedBy: payload.updatedBy || context.actor || null
    };
  }

  #normalizeNode(id, taxonomyId, payload, context) {
    return {
      id: this.#requiredString(id, 'node id'),
      taxonomyId: this.#requiredString(taxonomyId, 'taxonomy id'),
      type: payload.type || 'concept',
      name: this.#requiredString(payload.name, 'node name'),
      code: payload.code || null,
      description: payload.description || '',
      parentId: payload.parentId || null,
      childIds: new Set(payload.childIds || []),
      labels: this.#toStringSet(payload.labels),
      tags: this.#toStringSet(payload.tags),
      preferredTerms: this.#toStringSet(payload.preferredTerms),
      alternativeTerms: this.#toStringSet(payload.alternativeTerms),
      synonyms: this.#toStringSet(payload.synonyms),
      aliases: this.#toStringSet(payload.aliases),
      metadata: this.#clone(payload.metadata || {}),
      hierarchyMetadata: this.#clone(payload.hierarchyMetadata || {}),
      classificationMetadata: this.#clone(payload.classificationMetadata || {}),
      classificationRulesMetadata: this.#clone(payload.classificationRulesMetadata || {}),
      classificationProfiles: this.#clone(payload.classificationProfiles || {}),
      relationshipMetadata: this.#clone(payload.relationshipMetadata || {}),
      dependencyMetadata: this.#clone(payload.dependencyMetadata || {}),
      ownershipMetadata: this.#clone(payload.ownershipMetadata || {}),
      assignmentMetadata: this.#clone(payload.assignmentMetadata || {}),
      approvalMetadata: this.#clone(payload.approvalMetadata || {}),
      reviewMetadata: this.#clone(payload.reviewMetadata || {}),
      validationMetadata: this.#clone(payload.validationMetadata || {}),
      consistencyMetadata: this.#clone(payload.consistencyMetadata || {}),
      integrityMetadata: this.#clone(payload.integrityMetadata || {}),
      compatibilityMetadata: this.#clone(payload.compatibilityMetadata || {}),
      tenant: payload.tenant || context.tenant || this.defaults.tenant,
      workspace: payload.workspace || context.workspace || this.defaults.workspace,
      environment: payload.environment || context.environment || this.defaults.environment,
      version: payload.version || this.defaults.version,
      revision: payload.revision || 1,
      status: payload.status || this.defaults.nodeStatus,
      visibility: payload.visibility || this.defaults.visibility,
      createdAt: payload.createdAt || this.clock(),
      updatedAt: payload.updatedAt || this.clock(),
      createdBy: payload.createdBy || context.actor || null,
      updatedBy: payload.updatedBy || context.actor || null
    };
  }

  #validateTaxonomy(taxonomy) {
    this.#requiredString(taxonomy.id, 'taxonomy id');
    this.#requiredString(taxonomy.name, 'taxonomy name');
    this.#requiredString(taxonomy.version, 'taxonomy version');
    this.#requiredString(taxonomy.status, 'taxonomy status');
    this.#requiredString(taxonomy.tenant, 'taxonomy tenant');
    this.#requiredString(taxonomy.workspace, 'taxonomy workspace');
    this.#requiredString(taxonomy.environment, 'taxonomy environment');
    return true;
  }

  #validateNode(node) {
    this.#requiredString(node.id, 'node id');
    this.#requiredString(node.taxonomyId, 'node taxonomy id');
    this.#requiredString(node.name, 'node name');
    this.#requiredString(node.type, 'node type');
    this.#requiredString(node.status, 'node status');

    const allowedTypes = new Set([
      'domain',
      'category',
      'subcategory',
      'topic',
      'subtopic',
      'concept',
      'label',
      'tag',
      'group',
      'section',
      'branch',
      'leaf'
    ]);

    if (!allowedTypes.has(node.type)) {
      throw new Error(`Unsupported taxonomy node type "${node.type}"`);
    }

    return true;
  }

  #assertParentExists(node) {
    if (!node.parentId) {
      return;
    }

    const parent = this.#requireNode(node.parentId);

    if (parent.taxonomyId !== node.taxonomyId) {
      throw new Error('Parent node belongs to a different taxonomy');
    }
  }

  #requireTaxonomy(taxonomyId) {
    const taxonomy = this.taxonomies.get(taxonomyId);

    if (!taxonomy) {
      throw new Error(`Taxonomy "${taxonomyId}" not found`);
    }

    return taxonomy;
  }

  #requireNode(nodeId) {
    const node = this.nodes.get(nodeId);

    if (!node) {
      throw new Error(`Taxonomy node "${nodeId}" not found`);
    }

    return node;
  }

  #assertUnique(map, id, entityName) {
    if (map.has(id)) {
      throw new Error(`${entityName} "${id}" already exists`);
    }
  }

  async #locked(lockKey, operation) {
    if (this.operationLocks.has(lockKey)) {
      throw new Error(`Concurrent taxonomy operation rejected for lock "${lockKey}"`);
    }

    this.operationLocks.add(lockKey);

    try {
      return await operation();
    } finally {
      this.operationLocks.delete(lockKey);
    }
  }

  async #registerHookGroup(group, manager) {
    if (!manager || typeof manager !== 'object') {
      return;
    }

    if (!this.hooks.has(group)) {
      this.hooks.set(group, new Map());
    }

    const hookNames = [
      'beforeTaxonomyRegister',
      'afterTaxonomyRegister',
      'beforeTaxonomyUpdate',
      'afterTaxonomyUpdate'
    ];

    for (const hookName of hookNames) {
      if (typeof manager[hookName] === 'function') {
        this.hooks.get(group).set(hookName, manager[hookName].bind(manager));
      }
    }
  }

  async #runHooks(group, hookName, payload, context) {
    const groupHooks = this.hooks.get(group);

    if (!groupHooks || !groupHooks.has(hookName)) {
      return;
    }

    await groupHooks.get(hookName)(payload, context);
  }

  async #audit(eventName, payload, context) {
    if (this.auditManager && typeof this.auditManager.record === 'function') {
      await this.auditManager.record({
        eventName,
        payload: this.#safeAuditPayload(payload),
        context,
        timestamp: this.clock()
      });
    }
  }

  async #emit(eventName, payload) {
    if (this.observabilityManager && typeof this.observabilityManager.emit === 'function') {
      await this.observabilityManager.emit(eventName, payload);
    }

    if (this.monitoringManager && typeof this.monitoringManager.recordEvent === 'function') {
      await this.monitoringManager.recordEvent(eventName, payload);
    }

    const handlers = this.eventHandlers.get(eventName);

    if (!handlers) {
      return;
    }

    for (const handler of handlers) {
      await handler(payload);
    }
  }

  #buildTreeNode(node) {
    return {
      ...this.#serializeNode(node),
      children: Array.from(node.childIds)
        .map((childId) => this.#requireNode(childId))
        .map((childNode) => this.#buildTreeNode(childNode))
    };
  }

  #serializeTaxonomy(taxonomy) {
    return {
      ...taxonomy,
      domains: Array.from(taxonomy.domains),
      labels: Array.from(taxonomy.labels),
      tags: Array.from(taxonomy.tags),
      nodeIds: Array.from(taxonomy.nodeIds)
    };
  }

  #serializeNode(node) {
    return {
      ...node,
      childIds: Array.from(node.childIds),
      labels: Array.from(node.labels),
      tags: Array.from(node.tags),
      preferredTerms: Array.from(node.preferredTerms),
      alternativeTerms: Array.from(node.alternativeTerms),
      synonyms: Array.from(node.synonyms),
      aliases: Array.from(node.aliases)
    };
  }

  #serializeVocabulary(vocabulary) {
    return {
      ...vocabulary,
      preferredTerms: Array.from(vocabulary.preferredTerms),
      alternativeTerms: Array.from(vocabulary.alternativeTerms),
      synonyms: Array.from(vocabulary.synonyms),
      aliases: Array.from(vocabulary.aliases)
    };
  }

  #cloneNode(node) {
    return {
      ...node,
      childIds: new Set(node.childIds),
      labels: new Set(node.labels),
      tags: new Set(node.tags),
      preferredTerms: new Set(node.preferredTerms),
      alternativeTerms: new Set(node.alternativeTerms),
      synonyms: new Set(node.synonyms),
      aliases: new Set(node.aliases),
      metadata: this.#clone(node.metadata)
    };
  }

  #matchesFilter(entity, filter) {
    for (const [key, value] of Object.entries(filter || {})) {
      if (value === undefined || value === null) {
        continue;
      }

      if (entity[key] !== value) {
        return false;
      }
    }

    return true;
  }

  #containsTerm(entity, term) {
    return JSON.stringify(this.#toSerializable(entity)).toLowerCase().includes(term);
  }

  #toSerializable(value) {
    if (value instanceof Set) {
      return Array.from(value);
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.#toSerializable(item));
    }

    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.#toSerializable(item)])
      );
    }

    return value;
  }

  #safeAuditPayload(payload) {
    return this.#toSerializable(payload);
  }

  #deepMerge(target, patch) {
    const output = this.#clone(target || {});

    for (const [key, value] of Object.entries(patch || {})) {
      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        !(value instanceof Set)
      ) {
        output[key] = this.#deepMerge(output[key] || {}, value);
      } else {
        output[key] = value;
      }
    }

    return output;
  }

  #clone(value) {
    if (value === undefined || value === null) {
      return value;
    }

    return JSON.parse(JSON.stringify(this.#toSerializable(value)));
  }

  #toStringSet(value) {
    if (!value) {
      return new Set();
    }

    if (value instanceof Set) {
      return new Set(Array.from(value).map(String));
    }

    if (Array.isArray(value)) {
      return new Set(value.map(String));
    }

    return new Set([String(value)]);
  }

  #requiredString(value, fieldName) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${fieldName} is required`);
    }

    return value.trim();
  }

  #assertObject(value, fieldName) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${fieldName} must be an object`);
    }
  }

  #nextRevision(currentRevision) {
    return Number(currentRevision || 0) + 1;
  }

  #result(success, message, data = {}) {
    return {
      success,
      message,
      data,
      timestamp: this.clock()
    };
  }

  #defaultIdFactory(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

module.exports = AIKnowledgeTaxonomyManager;