'use strict';

const DEFAULT_TENANT = 'default';
const DEFAULT_NAMESPACE = 'global';
const REGISTRY_VERSION = '2.0.0';

const InsightCategory = Object.freeze({
  DOMAIN: 'domain',
  BUSINESS: 'business',
  FINANCIAL: 'financial',
  CREDIT: 'credit',
  ESG: 'esg',
  CUSTOMER: 'customer',
  SUPPLIER: 'supplier',
  PORTFOLIO: 'portfolio',
  OPERATIONAL: 'operational',
  RISK: 'risk',
  COMPLIANCE: 'compliance',
  KPI: 'kpi',
  TREND: 'trend',
  PATTERN: 'pattern',
  FORECAST: 'forecast',
  SCENARIO: 'scenario',
  RECOMMENDATION: 'recommendation',
  EXECUTIVE: 'executive',
  DECISION: 'decision',
  ROOT_CAUSE: 'rootCause',
  CROSS_DOMAIN: 'crossDomain',
  MULTI_SOURCE: 'multiSource',
  COMPOSITE: 'composite'
});

const AuditAction = Object.freeze({
  REGISTER: 'REGISTER',
  DEREGISTER: 'DEREGISTER',
  UPDATE: 'UPDATE',
  LOOKUP: 'LOOKUP',
  SNAPSHOT: 'SNAPSHOT',
  RESTORE: 'RESTORE',
  IMPORT: 'IMPORT',
  EXPORT: 'EXPORT',
  CACHE_CLEAR: 'CACHE_CLEAR'
});

class AIInsightRegistryError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = 'AIInsightRegistryError';
    this.code = code;
    this.details = details;
  }
}

class AIInsightRegistry {
  constructor(options = {}) {
    this.logger = options.logger || console;
    this.telemetry = options.telemetry || null;
    this.clock = options.clock || (() => new Date().toISOString());
    this.uuidFactory = options.uuidFactory || AIInsightRegistry.createUUID;

    this.insights = new Map();
    this.aliases = new Map();
    this.namespaces = new Map();
    this.tenants = new Map();
    this.history = [];
    this.audit = [];
    this.cache = new Map();

    this.indexes = {
      category: new Map(),
      tenant: new Map(),
      namespace: new Map(),
      domain: new Map(),
      businessKey: new Map(),
      tag: new Map(),
      label: new Map(),
      severity: new Map(),
      importance: new Map(),
      confidence: new Map(),
      quality: new Map(),
      parent: new Map(),
      child: new Map(),
      dependency: new Map(),
      correlation: new Map(),
      evidence: new Map(),
      knowledgeReference: new Map(),
      context: new Map(),
      version: new Map(),
      fullText: new Map()
    };

    this.relationships = {
      parents: new Map(),
      children: new Map(),
      dependencies: new Map(),
      correlations: new Map(),
      evidenceMappings: new Map(),
      knowledgeReferences: new Map(),
      contexts: new Map()
    };
  }

  register(insight, options = {}) {
    const normalized = this.normalizeInsight(insight, options);
    const registryKey = this.createRegistryKey(
      normalized.tenantId,
      normalized.namespace,
      normalized.id
    );

    if (this.insights.has(registryKey)) {
      throw new AIInsightRegistryError('Insight already registered.', 'INSIGHT_ALREADY_EXISTS', {
        id: normalized.id,
        tenantId: normalized.tenantId,
        namespace: normalized.namespace
      });
    }

    this.insights.set(registryKey, Object.freeze(normalized));
    this.registerTenant(normalized.tenantId);
    this.registerNamespace(normalized.tenantId, normalized.namespace);
    this.indexInsight(normalized, registryKey);
    this.recordHistory(AuditAction.REGISTER, normalized);
    this.recordAudit(AuditAction.REGISTER, normalized, options.actor);
    this.emitTelemetry('ai.insight.registry.registered', normalized);

    return normalized;
  }

  deregister(identifier, options = {}) {
    const resolved = this.resolve(identifier, options);

    if (!resolved) {
      return false;
    }

    this.insights.delete(resolved.registryKey);
    this.removeIndexes(resolved.insight, resolved.registryKey);
    this.removeAliasesForInsight(resolved.insight);
    this.cache.clear();

    this.recordHistory(AuditAction.DEREGISTER, resolved.insight);
    this.recordAudit(AuditAction.DEREGISTER, resolved.insight, options.actor);
    this.emitTelemetry('ai.insight.registry.deregistered', resolved.insight);

    return true;
  }

  update(identifier, patch, options = {}) {
    const resolved = this.resolve(identifier, options);

    if (!resolved) {
      throw new AIInsightRegistryError('Insight not found.', 'INSIGHT_NOT_FOUND', { identifier });
    }

    const updated = this.normalizeInsight(
      {
        ...resolved.insight,
        ...patch,
        metadata: {
          ...resolved.insight.metadata,
          ...(patch.metadata || {})
        },
        updatedAt: this.clock(),
        revision: resolved.insight.revision + 1
      },
      options
    );

    this.removeIndexes(resolved.insight, resolved.registryKey);
    this.insights.set(resolved.registryKey, Object.freeze(updated));
    this.indexInsight(updated, resolved.registryKey);
    this.cache.clear();

    this.recordHistory(AuditAction.UPDATE, updated);
    this.recordAudit(AuditAction.UPDATE, updated, options.actor);
    this.emitTelemetry('ai.insight.registry.updated', updated);

    return updated;
  }

  get(identifier, options = {}) {
    const resolved = this.resolve(identifier, options);
    if (!resolved) return null;

    this.recordAudit(AuditAction.LOOKUP, resolved.insight, options.actor);
    return resolved.insight;
  }

  has(identifier, options = {}) {
    return Boolean(this.resolve(identifier, options));
  }

  search(criteria = {}) {
    const cacheKey = JSON.stringify(criteria);
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

    let keys = new Set(this.insights.keys());

    keys = this.applyIndexFilter(keys, this.indexes.tenant, criteria.tenantId);
    keys = this.applyIndexFilter(keys, this.indexes.namespace, criteria.namespace);
    keys = this.applyIndexFilter(keys, this.indexes.category, criteria.category);
    keys = this.applyIndexFilter(keys, this.indexes.domain, criteria.domain);
    keys = this.applyIndexFilter(keys, this.indexes.businessKey, criteria.businessKey);
    keys = this.applyIndexFilter(keys, this.indexes.severity, criteria.severity);
    keys = this.applyIndexFilter(keys, this.indexes.importance, criteria.importance);
    keys = this.applyIndexFilter(keys, this.indexes.confidence, criteria.confidence);
    keys = this.applyIndexFilter(keys, this.indexes.quality, criteria.quality);

    if (criteria.tags?.length) {
      keys = this.applyMultiIndexFilter(keys, this.indexes.tag, criteria.tags);
    }

    if (criteria.labels?.length) {
      keys = this.applyMultiIndexFilter(keys, this.indexes.label, criteria.labels);
    }

    if (criteria.text) {
      keys = this.applyFullTextFilter(keys, criteria.text);
    }

    const results = [...keys]
      .map((key) => this.insights.get(key))
      .filter(Boolean)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    this.cache.set(cacheKey, results);
    return results;
  }

  catalog(criteria = {}) {
    return this.search(criteria).map((insight) => ({
      id: insight.id,
      uuid: insight.uuid,
      alias: insight.alias,
      tenantId: insight.tenantId,
      namespace: insight.namespace,
      category: insight.category,
      domain: insight.domain,
      businessKey: insight.businessKey,
      title: insight.title,
      severity: insight.severity,
      importance: insight.importance,
      confidence: insight.confidence,
      quality: insight.quality,
      version: insight.version,
      revision: insight.revision,
      createdAt: insight.createdAt,
      updatedAt: insight.updatedAt,
      tags: insight.tags,
      labels: insight.labels
    }));
  }

  snapshot() {
    const payload = {
      version: REGISTRY_VERSION,
      generatedAt: this.clock(),
      insights: [...this.insights.values()],
      aliases: [...this.aliases.entries()],
      tenants: [...this.tenants.entries()],
      namespaces: [...this.namespaces.entries()],
      history: this.history,
      audit: this.audit
    };

    this.recordAudit(AuditAction.SNAPSHOT, { id: 'registry-snapshot' });
    return JSON.stringify(payload);
  }

  restore(snapshot, options = {}) {
    const payload = typeof snapshot === 'string' ? JSON.parse(snapshot) : snapshot;

    this.clear();

    for (const insight of payload.insights || []) {
      this.register(insight, { ...options, preserveIdentity: true });
    }

    this.aliases = new Map(payload.aliases || []);
    this.tenants = new Map(payload.tenants || []);
    this.namespaces = new Map(payload.namespaces || []);
    this.history = payload.history || [];
    this.audit = payload.audit || [];

    this.recordAudit(AuditAction.RESTORE, { id: 'registry-restore' }, options.actor);
    return this.statistics();
  }

  export() {
    const exported = this.snapshot();
    this.recordAudit(AuditAction.EXPORT, { id: 'registry-export' });
    return exported;
  }

  import(payload, options = {}) {
    const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
    const imported = [];

    for (const insight of parsed.insights || []) {
      imported.push(this.register(insight, { ...options, preserveIdentity: true }));
    }

    this.recordAudit(AuditAction.IMPORT, { id: 'registry-import' }, options.actor);
    return imported;
  }

  statistics() {
    return {
      version: REGISTRY_VERSION,
      totalInsights: this.insights.size,
      tenants: this.tenants.size,
      namespaces: this.namespaces.size,
      aliases: this.aliases.size,
      historyEvents: this.history.length,
      auditEvents: this.audit.length,
      cacheEntries: this.cache.size,
      categories: this.countIndex(this.indexes.category),
      domains: this.countIndex(this.indexes.domain),
      severities: this.countIndex(this.indexes.severity),
      importance: this.countIndex(this.indexes.importance)
    };
  }

  health() {
    const orphanAliases = [...this.aliases.values()].filter((key) => !this.insights.has(key));

    return {
      status: orphanAliases.length === 0 ? 'healthy' : 'degraded',
      checkedAt: this.clock(),
      version: REGISTRY_VERSION,
      totalInsights: this.insights.size,
      orphanAliases: orphanAliases.length,
      cacheEntries: this.cache.size,
      indexes: Object.fromEntries(
        Object.entries(this.indexes).map(([name, index]) => [name, index.size])
      )
    };
  }

  clearCache() {
    this.cache.clear();
    this.recordAudit(AuditAction.CACHE_CLEAR, { id: 'registry-cache' });
  }

  clear() {
    this.insights.clear();
    this.aliases.clear();
    this.namespaces.clear();
    this.tenants.clear();
    this.history = [];
    this.audit = [];
    this.cache.clear();

    Object.values(this.indexes).forEach((index) => index.clear());
    Object.values(this.relationships).forEach((relation) => relation.clear());
  }

  normalizeInsight(insight, options = {}) {
    if (!insight || typeof insight !== 'object') {
      throw new AIInsightRegistryError('Invalid insight payload.', 'INVALID_INSIGHT');
    }

    const now = this.clock();
    const tenantId = insight.tenantId || options.tenantId || DEFAULT_TENANT;
    const namespace = insight.namespace || options.namespace || DEFAULT_NAMESPACE;
    const id = insight.id || this.uuidFactory();
    const uuid = options.preserveIdentity && insight.uuid ? insight.uuid : insight.uuid || this.uuidFactory();

    const normalized = {
      id,
      uuid,
      alias: insight.alias || null,
      tenantId,
      namespace,
      category: insight.category || InsightCategory.DOMAIN,
      domain: insight.domain || null,
      businessKey: insight.businessKey || null,
      title: insight.title || id,
      description: insight.description || '',
      content: insight.content || null,
      metadata: insight.metadata || {},
      tags: this.uniqueArray(insight.tags),
      labels: this.uniqueArray(insight.labels),
      severity: insight.severity || 'medium',
      importance: insight.importance || 'medium',
      confidence: insight.confidence || 'unknown',
      quality: insight.quality || 'unknown',
      version: insight.version || '1.0.0',
      revision: Number.isInteger(insight.revision) ? insight.revision : 1,
      parentIds: this.uniqueArray(insight.parentIds),
      childIds: this.uniqueArray(insight.childIds),
      dependencyIds: this.uniqueArray(insight.dependencyIds),
      correlationIds: this.uniqueArray(insight.correlationIds),
      evidenceIds: this.uniqueArray(insight.evidenceIds),
      knowledgeReferenceIds: this.uniqueArray(insight.knowledgeReferenceIds),
      contextIds: this.uniqueArray(insight.contextIds),
      sources: this.uniqueArray(insight.sources),
      traceability: insight.traceability || {},
      createdAt: insight.createdAt || now,
      updatedAt: insight.updatedAt || now
    };

    if (normalized.alias) {
      const aliasKey = this.createAliasKey(tenantId, namespace, normalized.alias);
      this.aliases.set(aliasKey, this.createRegistryKey(tenantId, namespace, id));
    }

    return normalized;
  }

  resolve(identifier, options = {}) {
    if (!identifier) return null;

    const tenantId = options.tenantId || DEFAULT_TENANT;
    const namespace = options.namespace || DEFAULT_NAMESPACE;

    const directKey = this.createRegistryKey(tenantId, namespace, identifier);
    const aliasKey = this.createAliasKey(tenantId, namespace, identifier);
    const registryKey = this.insights.has(directKey) ? directKey : this.aliases.get(aliasKey);

    if (!registryKey || !this.insights.has(registryKey)) return null;

    return {
      registryKey,
      insight: this.insights.get(registryKey)
    };
  }

  indexInsight(insight, key) {
    this.addIndex(this.indexes.category, insight.category, key);
    this.addIndex(this.indexes.tenant, insight.tenantId, key);
    this.addIndex(this.indexes.namespace, insight.namespace, key);
    this.addIndex(this.indexes.domain, insight.domain, key);
    this.addIndex(this.indexes.businessKey, insight.businessKey, key);
    this.addIndex(this.indexes.severity, insight.severity, key);
    this.addIndex(this.indexes.importance, insight.importance, key);
    this.addIndex(this.indexes.confidence, insight.confidence, key);
    this.addIndex(this.indexes.quality, insight.quality, key);
    this.addIndex(this.indexes.version, insight.version, key);

    insight.tags.forEach((tag) => this.addIndex(this.indexes.tag, tag, key));
    insight.labels.forEach((label) => this.addIndex(this.indexes.label, label, key));

    this.indexRelationship(this.indexes.parent, this.relationships.parents, insight.parentIds, key);
    this.indexRelationship(this.indexes.child, this.relationships.children, insight.childIds, key);
    this.indexRelationship(this.indexes.dependency, this.relationships.dependencies, insight.dependencyIds, key);
    this.indexRelationship(this.indexes.correlation, this.relationships.correlations, insight.correlationIds, key);
    this.indexRelationship(this.indexes.evidence, this.relationships.evidenceMappings, insight.evidenceIds, key);
    this.indexRelationship(
      this.indexes.knowledgeReference,
      this.relationships.knowledgeReferences,
      insight.knowledgeReferenceIds,
      key
    );
    this.indexRelationship(this.indexes.context, this.relationships.contexts, insight.contextIds, key);

    this.indexFullText(insight, key);
    this.cache.clear();
  }

  removeIndexes(insight, key) {
    Object.values(this.indexes).forEach((index) => {
      for (const [, keys] of index.entries()) {
        keys.delete(key);
      }
    });

    Object.values(this.relationships).forEach((relation) => relation.delete(key));
  }

  indexFullText(insight, key) {
    const text = [
      insight.id,
      insight.alias,
      insight.title,
      insight.description,
      insight.domain,
      insight.businessKey,
      ...insight.tags,
      ...insight.labels,
      JSON.stringify(insight.metadata)
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    for (const token of text.split(/[^a-zA-Z0-9À-ÿ]+/).filter(Boolean)) {
      this.addIndex(this.indexes.fullText, token, key);
    }
  }

  applyFullTextFilter(keys, text) {
    const tokens = String(text)
      .toLowerCase()
      .split(/[^a-zA-Z0-9À-ÿ]+/)
      .filter(Boolean);

    if (!tokens.length) return keys;

    return tokens.reduce(
      (current, token) => this.intersect(current, this.indexes.fullText.get(token) || new Set()),
      keys
    );
  }

  applyIndexFilter(keys, index, value) {
    if (!value) return keys;
    return this.intersect(keys, index.get(value) || new Set());
  }

  applyMultiIndexFilter(keys, index, values) {
    return values.reduce((current, value) => this.intersect(current, index.get(value) || new Set()), keys);
  }

  addIndex(index, value, key) {
    if (!value) return;
    if (!index.has(value)) index.set(value, new Set());
    index.get(value).add(key);
  }

  indexRelationship(index, relationStore, values, key) {
    relationStore.set(key, new Set(values));
    values.forEach((value) => this.addIndex(index, value, key));
  }

  intersect(a, b) {
    return new Set([...a].filter((value) => b.has(value)));
  }

  registerTenant(tenantId) {
    if (!this.tenants.has(tenantId)) {
      this.tenants.set(tenantId, {
        tenantId,
        createdAt: this.clock(),
        status: 'active'
      });
    }
  }

  registerNamespace(tenantId, namespace) {
    const key = `${tenantId}:${namespace}`;

    if (!this.namespaces.has(key)) {
      this.namespaces.set(key, {
        tenantId,
        namespace,
        createdAt: this.clock(),
        status: 'active'
      });
    }
  }

  removeAliasesForInsight(insight) {
    for (const [alias, key] of this.aliases.entries()) {
      if (key === this.createRegistryKey(insight.tenantId, insight.namespace, insight.id)) {
        this.aliases.delete(alias);
      }
    }
  }

  recordHistory(action, insight) {
    this.history.push({
      id: this.uuidFactory(),
      action,
      insightId: insight.id,
      tenantId: insight.tenantId,
      namespace: insight.namespace,
      version: insight.version,
      revision: insight.revision,
      timestamp: this.clock()
    });
  }

  recordAudit(action, insight, actor = 'system') {
    this.audit.push({
      id: this.uuidFactory(),
      action,
      actor,
      insightId: insight.id,
      timestamp: this.clock()
    });
  }

  emitTelemetry(event, insight) {
    if (this.telemetry?.emit) {
      this.telemetry.emit(event, {
        insightId: insight.id,
        tenantId: insight.tenantId,
        namespace: insight.namespace,
        category: insight.category,
        timestamp: this.clock()
      });
    }
  }

  countIndex(index) {
    return Object.fromEntries([...index.entries()].map(([key, values]) => [key, values.size]));
  }

  uniqueArray(value) {
    return Array.isArray(value) ? [...new Set(value.filter(Boolean))] : [];
  }

  createRegistryKey(tenantId, namespace, id) {
    return `${tenantId}:${namespace}:${id}`;
  }

  createAliasKey(tenantId, namespace, alias) {
    return `${tenantId}:${namespace}:alias:${alias}`;
  }

  static createUUID() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }

    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const random = Math.random() * 16 | 0;
      const value = char === 'x' ? random : (random & 0x3) | 0x8;
      return value.toString(16);
    });
  }
}

module.exports = {
  AIInsightRegistry,
  AIInsightRegistryError,
  InsightCategory,
  AuditAction,
  DEFAULT_TENANT,
  DEFAULT_NAMESPACE,
  REGISTRY_VERSION
};