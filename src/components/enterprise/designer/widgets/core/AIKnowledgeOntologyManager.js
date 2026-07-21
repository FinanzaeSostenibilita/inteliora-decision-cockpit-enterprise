/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeOntologyManager.js
 *
 * Responsibility:
 * Centralized enterprise registry for Knowledge Ontology structures, entities,
 * classes, relationships, properties and ontology metadata.
 *
 * Explicitly excluded:
 * AI, LLM, prompt, RAG, embeddings, retrieval, NLP, semantic search,
 * ontology reasoning, inference, automatic classification, content mutation.
 */

export class AIKnowledgeOntologyManager {
  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    registry = null,
    metadataManager = null,
    governanceManager = null,
    complianceManager = null,
    securityManager = null,
    privacyManager = null,
    auditManager = null,
    observabilityManager = null,
    configuration = {}
  } = {}) {
    this.managerId = 'AIKnowledgeOntologyManager';
    this.version = '1.0.0';

    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });

    this.registry = registry;
    this.metadataManager = metadataManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.auditManager = auditManager;
    this.observabilityManager = observabilityManager;

    this.configuration = Object.freeze({
      enableAudit: true,
      enableValidation: true,
      enableHooks: true,
      maxHistoryEntries: 5000,
      ...configuration
    });

    this.domains = new Map();
    this.entities = new Map();
    this.classes = new Map();
    this.properties = new Map();
    this.relationships = new Map();
    this.profiles = new Map();
    this.templates = new Map();
    this.presets = new Map();

    this.history = [];
    this.hooks = {
      governance: new Set(),
      compliance: new Set(),
      security: new Set(),
      privacy: new Set()
    };

    this.metrics = {
      domains: 0,
      entities: 0,
      classes: 0,
      properties: 0,
      relationships: 0,
      profiles: 0,
      templates: 0,
      presets: 0,
      revisions: 0,
      validations: 0,
      integrityChecks: 0,
      lastUpdatedAt: null
    };

    this.status = 'initialized';
    this.createdAt = new Date().toISOString();
    this.updatedAt = this.createdAt;
  }

  registerDomain(domainId, metadata = {}) {
    this.#assertId(domainId, 'domainId');

    return this.#write('register_domain', () => {
      const domain = this.#record(domainId, 'ontology_domain', metadata);
      this.domains.set(domainId, domain);
      this.#syncMetrics();
      return domain;
    });
  }

  registerEntity(entityId, metadata = {}) {
    this.#assertId(entityId, 'entityId');

    return this.#write('register_entity', () => {
      const entity = this.#record(entityId, 'ontology_entity', metadata);
      this.entities.set(entityId, entity);
      this.#syncMetrics();
      return entity;
    });
  }

  registerClass(classId, metadata = {}) {
    this.#assertId(classId, 'classId');

    return this.#write('register_class', () => {
      const ontologyClass = this.#record(classId, 'ontology_class', metadata);
      this.classes.set(classId, ontologyClass);
      this.#syncMetrics();
      return ontologyClass;
    });
  }

  registerProperty(propertyId, metadata = {}) {
    this.#assertId(propertyId, 'propertyId');

    const allowedTypes = new Set([
      'object_property',
      'data_property',
      'annotation_property',
      'generic_property'
    ]);

    const propertyType = metadata.propertyType || 'generic_property';

    if (!allowedTypes.has(propertyType)) {
      throw new Error(`Unsupported ontology property type: ${propertyType}`);
    }

    return this.#write('register_property', () => {
      const property = this.#record(propertyId, propertyType, metadata);
      this.properties.set(propertyId, property);
      this.#syncMetrics();
      return property;
    });
  }

  registerRelationship(relationshipId, metadata = {}) {
    this.#assertId(relationshipId, 'relationshipId');

    const { sourceId, targetId, relationshipType } = metadata;

    this.#assertId(sourceId, 'relationship.sourceId');
    this.#assertId(targetId, 'relationship.targetId');
    this.#assertId(relationshipType, 'relationship.relationshipType');

    return this.#write('register_relationship', () => {
      const relationship = this.#record(relationshipId, 'ontology_relationship', {
        ...metadata,
        sourceId,
        targetId,
        relationshipType
      });

      this.relationships.set(relationshipId, relationship);
      this.#syncMetrics();
      return relationship;
    });
  }

  registerProfile(profileId, metadata = {}) {
    this.#assertId(profileId, 'profileId');

    return this.#write('register_profile', () => {
      const profile = this.#record(profileId, 'ontology_profile', metadata);
      this.profiles.set(profileId, profile);
      this.#syncMetrics();
      return profile;
    });
  }

  registerTemplate(templateId, metadata = {}) {
    this.#assertId(templateId, 'templateId');

    return this.#write('register_template', () => {
      const template = this.#record(templateId, 'ontology_template', metadata);
      this.templates.set(templateId, template);
      this.#syncMetrics();
      return template;
    });
  }

  registerPreset(presetId, metadata = {}) {
    this.#assertId(presetId, 'presetId');

    return this.#write('register_preset', () => {
      const preset = this.#record(presetId, 'ontology_preset', metadata);
      this.presets.set(presetId, preset);
      this.#syncMetrics();
      return preset;
    });
  }

  updateMetadata(collectionName, recordId, metadata = {}) {
    const collection = this.#collection(collectionName);
    this.#assertId(recordId, 'recordId');

    if (!collection.has(recordId)) {
      throw new Error(`Ontology record not found: ${collectionName}.${recordId}`);
    }

    return this.#write('update_metadata', () => {
      const current = collection.get(recordId);
      const updated = Object.freeze({
        ...current,
        metadata: Object.freeze({
          ...current.metadata,
          ...metadata
        }),
        revision: current.revision + 1,
        updatedAt: new Date().toISOString()
      });

      collection.set(recordId, updated);
      this.#syncMetrics();
      return updated;
    });
  }

  getDomain(domainId) {
    return this.#clone(this.domains.get(domainId));
  }

  getEntity(entityId) {
    return this.#clone(this.entities.get(entityId));
  }

  getClass(classId) {
    return this.#clone(this.classes.get(classId));
  }

  getProperty(propertyId) {
    return this.#clone(this.properties.get(propertyId));
  }

  getRelationship(relationshipId) {
    return this.#clone(this.relationships.get(relationshipId));
  }

  listDomains() {
    return this.#list(this.domains);
  }

  listEntities() {
    return this.#list(this.entities);
  }

  listClasses() {
    return this.#list(this.classes);
  }

  listProperties() {
    return this.#list(this.properties);
  }

  listRelationships() {
    return this.#list(this.relationships);
  }

  getParentRelationships(targetId) {
    this.#assertId(targetId, 'targetId');

    return this.#list(this.relationships).filter(
      item =>
        item.metadata?.targetId === targetId &&
        ['parent', 'superclass', 'contains', 'depends_on'].includes(
          item.metadata?.relationshipType
        )
    );
  }

  getChildRelationships(sourceId) {
    this.#assertId(sourceId, 'sourceId');

    return this.#list(this.relationships).filter(
      item =>
        item.metadata?.sourceId === sourceId &&
        ['child', 'subclass', 'contains', 'has_part'].includes(
          item.metadata?.relationshipType
        )
    );
  }

  getAssociations(entityId) {
    this.#assertId(entityId, 'entityId');

    return this.#list(this.relationships).filter(
      item =>
        item.metadata?.sourceId === entityId ||
        item.metadata?.targetId === entityId
    );
  }

  query({ collection, filters = {} } = {}) {
    const source = this.#collection(collection);
    const entries = this.#list(source);

    return entries.filter(record =>
      Object.entries(filters).every(([key, value]) => {
        if (record[key] === value) return true;
        if (record.metadata?.[key] === value) return true;
        return false;
      })
    );
  }

  search({ collection, text = '' } = {}) {
    const source = this.#collection(collection);
    const normalized = String(text).toLowerCase();

    return this.#list(source).filter(record => {
      const searchable = [
        record.id,
        record.type,
        record.status,
        record.metadata?.name,
        record.metadata?.label,
        record.metadata?.description,
        record.metadata?.domain,
        record.metadata?.owner
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(normalized);
    });
  }

  validate() {
    return this.#write('validate_ontology_registry', () => {
      const issues = [];

      for (const relationship of this.relationships.values()) {
        const { sourceId, targetId } = relationship.metadata;

        if (!this.#recordExists(sourceId)) {
          issues.push({
            severity: 'error',
            code: 'MISSING_RELATIONSHIP_SOURCE',
            relationshipId: relationship.id,
            sourceId
          });
        }

        if (!this.#recordExists(targetId)) {
          issues.push({
            severity: 'error',
            code: 'MISSING_RELATIONSHIP_TARGET',
            relationshipId: relationship.id,
            targetId
          });
        }
      }

      this.metrics.validations += 1;

      return Object.freeze({
        valid: issues.length === 0,
        issues: Object.freeze(issues),
        checkedAt: new Date().toISOString()
      });
    });
  }

  checkIntegrity() {
    return this.#write('check_ontology_integrity', () => {
      const validation = this.validate();

      this.metrics.integrityChecks += 1;

      return Object.freeze({
        consistent: validation.valid,
        compatible: true,
        immutableArchitecture: true,
        reasoningPerformed: false,
        inferencePerformed: false,
        contentMutationPerformed: false,
        issues: validation.issues,
        checkedAt: new Date().toISOString()
      });
    });
  }

  getInventory() {
    return Object.freeze({
      tenantId: this.tenantId,
      status: this.status,
      metrics: Object.freeze({ ...this.metrics }),
      domains: this.domains.size,
      entities: this.entities.size,
      classes: this.classes.size,
      properties: this.properties.size,
      relationships: this.relationships.size,
      profiles: this.profiles.size,
      templates: this.templates.size,
      presets: this.presets.size,
      updatedAt: this.updatedAt
    });
  }

  getStatistics() {
    return Object.freeze({
      ...this.getInventory(),
      relationshipTypes: this.#groupByMetadata(this.relationships, 'relationshipType'),
      propertyTypes: this.#groupByType(this.properties),
      entityDomains: this.#groupByMetadata(this.entities, 'domain'),
      classDomains: this.#groupByMetadata(this.classes, 'domain')
    });
  }

  generateReport() {
    return Object.freeze({
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      status: this.status,
      inventory: this.getInventory(),
      statistics: this.getStatistics(),
      validation: this.validate(),
      generatedAt: new Date().toISOString()
    });
  }

  addHook(type, hook) {
    if (!this.hooks[type]) {
      throw new Error(`Unsupported ontology hook type: ${type}`);
    }

    if (typeof hook !== 'function') {
      throw new Error('Ontology hook must be a function');
    }

    this.hooks[type].add(hook);

    return Object.freeze({
      type,
      registered: true,
      count: this.hooks[type].size
    });
  }

  removeHook(type, hook) {
    if (!this.hooks[type]) {
      throw new Error(`Unsupported ontology hook type: ${type}`);
    }

    const removed = this.hooks[type].delete(hook);

    return Object.freeze({
      type,
      removed,
      count: this.hooks[type].size
    });
  }

  serialize() {
    return JSON.stringify(this.toJSON());
  }

  toJSON() {
    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      configuration: this.configuration,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      metrics: { ...this.metrics },
      domains: this.#list(this.domains),
      entities: this.#list(this.entities),
      classes: this.#list(this.classes),
      properties: this.#list(this.properties),
      relationships: this.#list(this.relationships),
      profiles: this.#list(this.profiles),
      templates: this.#list(this.templates),
      presets: this.#list(this.presets),
      history: [...this.history]
    };
  }

  static deserialize(serialized, dependencies = {}) {
    const payload =
      typeof serialized === 'string' ? JSON.parse(serialized) : serialized;

    const manager = new AIKnowledgeOntologyManager({
      ...dependencies,
      tenantId: payload.tenantId,
      executionContext: payload.executionContext,
      decisionContext: payload.decisionContext,
      configuration: payload.configuration
    });

    manager.status = payload.status;
    manager.createdAt = payload.createdAt;
    manager.updatedAt = payload.updatedAt;
    manager.metrics = { ...payload.metrics };
    manager.history = [...(payload.history || [])];

    manager.#hydrate(manager.domains, payload.domains);
    manager.#hydrate(manager.entities, payload.entities);
    manager.#hydrate(manager.classes, payload.classes);
    manager.#hydrate(manager.properties, payload.properties);
    manager.#hydrate(manager.relationships, payload.relationships);
    manager.#hydrate(manager.profiles, payload.profiles);
    manager.#hydrate(manager.templates, payload.templates);
    manager.#hydrate(manager.presets, payload.presets);

    return manager;
  }

  #write(action, operation) {
    this.#runHooks(action);

    const result = operation();

    this.updatedAt = new Date().toISOString();
    this.metrics.lastUpdatedAt = this.updatedAt;
    this.metrics.revisions += 1;

    this.#recordHistory(action, result);

    return this.#clone(result);
  }

  #record(id, type, metadata = {}) {
    const now = new Date().toISOString();

    return Object.freeze({
      id,
      type,
      tenantId: this.tenantId,
      metadata: Object.freeze({ ...metadata }),
      status: metadata.status || 'active',
      version: metadata.version || '1.0.0',
      revision: 1,
      lifecycle: Object.freeze({
        createdAt: now,
        updatedAt: now,
        createdBy: metadata.createdBy || 'system',
        owner: metadata.owner || null,
        approvalStatus: metadata.approvalStatus || 'not_required',
        reviewStatus: metadata.reviewStatus || 'not_required'
      }),
      governance: Object.freeze(metadata.governance || {}),
      compliance: Object.freeze(metadata.compliance || {}),
      security: Object.freeze(metadata.security || {}),
      privacy: Object.freeze(metadata.privacy || {}),
      audit: Object.freeze({
        auditable: true,
        source: this.managerId
      }),
      createdAt: now,
      updatedAt: now
    });
  }

  #collection(name) {
    const collections = {
      domains: this.domains,
      entities: this.entities,
      classes: this.classes,
      properties: this.properties,
      relationships: this.relationships,
      profiles: this.profiles,
      templates: this.templates,
      presets: this.presets
    };

    if (!collections[name]) {
      throw new Error(`Unsupported ontology collection: ${name}`);
    }

    return collections[name];
  }

  #recordExists(id) {
    return (
      this.domains.has(id) ||
      this.entities.has(id) ||
      this.classes.has(id) ||
      this.properties.has(id) ||
      this.relationships.has(id) ||
      this.profiles.has(id) ||
      this.templates.has(id) ||
      this.presets.has(id)
    );
  }

  #syncMetrics() {
    this.metrics.domains = this.domains.size;
    this.metrics.entities = this.entities.size;
    this.metrics.classes = this.classes.size;
    this.metrics.properties = this.properties.size;
    this.metrics.relationships = this.relationships.size;
    this.metrics.profiles = this.profiles.size;
    this.metrics.templates = this.templates.size;
    this.metrics.presets = this.presets.size;
  }

  #runHooks(action) {
    if (!this.configuration.enableHooks) return;

    const payload = Object.freeze({
      managerId: this.managerId,
      tenantId: this.tenantId,
      action,
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      timestamp: new Date().toISOString()
    });

    for (const hookSet of Object.values(this.hooks)) {
      for (const hook of hookSet) {
        hook(payload);
      }
    }
  }

  #recordHistory(action, result) {
    if (!this.configuration.enableAudit) return;

    this.history.push(
      Object.freeze({
        action,
        recordId: result?.id || null,
        recordType: result?.type || null,
        tenantId: this.tenantId,
        timestamp: new Date().toISOString()
      })
    );

    if (this.history.length > this.configuration.maxHistoryEntries) {
      this.history.shift();
    }
  }

  #groupByMetadata(collection, key) {
    const grouped = {};

    for (const item of collection.values()) {
      const value = item.metadata?.[key] || 'unassigned';
      grouped[value] = (grouped[value] || 0) + 1;
    }

    return Object.freeze(grouped);
  }

  #groupByType(collection) {
    const grouped = {};

    for (const item of collection.values()) {
      grouped[item.type] = (grouped[item.type] || 0) + 1;
    }

    return Object.freeze(grouped);
  }

  #hydrate(collection, records = []) {
    for (const record of records) {
      collection.set(record.id, Object.freeze(record));
    }
  }

  #list(collection) {
    return [...collection.values()].map(item => this.#clone(item));
  }

  #clone(value) {
    if (value === undefined || value === null) return null;
    return JSON.parse(JSON.stringify(value));
  }

  #assertId(value, name) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`Invalid ontology identifier: ${name}`);
    }
  }
}

export default AIKnowledgeOntologyManager;