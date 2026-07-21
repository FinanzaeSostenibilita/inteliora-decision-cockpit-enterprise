// src/components/enterprise/ai/core/AIDecisionAuditManager.js

export default class AIDecisionAuditManager {
  constructor(config = {}) {
    this.managerId = config.managerId || "inteliora-ai-decision-audit-manager";
    this.version = config.version || "2.0.0";
    this.tenantId = config.tenantId || "default";

    this.auditRegistry = new Map();
    this.auditCatalog = new Map();
    this.auditMetadata = new Map();
    this.auditModels = new Map();
    this.auditDomains = new Map();
    this.auditScopes = new Map();
    this.auditContexts = new Map();
    this.auditStandards = new Map();
    this.auditRegulations = new Map();
    this.auditControls = new Map();
    this.auditEvents = new Map();
    this.auditSessions = new Map();
    this.auditTrails = new Map();
    this.auditRecords = new Map();
    this.auditEvidence = new Map();
    this.auditFindings = new Map();
    this.auditTemplates = new Map();
    this.auditPackages = new Map();
    this.auditBundles = new Map();

    this.auditCategories = new Map();
    this.auditLabels = new Map();
    this.auditTags = new Map();

    this.auditOwnership = new Map();
    this.auditResponsibilities = new Map();
    this.auditAuthorities = new Map();
    this.auditRoles = new Map();
    this.auditCommittees = new Map();

    this.auditDependencies = new Map();
    this.auditRelationships = new Map();

    this.observabilityMetadata = new Map();
    this.loggingMetadata = new Map();
    this.monitoringMetadata = new Map();
    this.metricsMetadata = new Map();
    this.telemetryMetadata = new Map();

    this.auditLifecycle = new Map();
    this.auditVersions = new Map();
    this.auditStatus = new Map();
    this.auditActivation = new Map();
    this.auditDeactivation = new Map();

    this.createdAt = new Date().toISOString();
    this.updatedAt = this.createdAt;
  }

  _touch() {
    this.updatedAt = new Date().toISOString();
  }

  _normalizeId(id) {
    if (!id || typeof id !== "string") {
      throw new Error("AIDecisionAuditManager: invalid id.");
    }
    return id.trim();
  }

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  _upsert(store, id, payload = {}) {
    const normalizedId = this._normalizeId(id);

    const record = {
      id: normalizedId,
      tenantId: payload.tenantId || this.tenantId,
      version: payload.version || "1.0.0",
      status: payload.status || "draft",
      active: payload.active ?? true,
      metadata: payload.metadata || {},
      classification: payload.classification || null,
      category: payload.category || null,
      labels: Array.isArray(payload.labels) ? payload.labels : [],
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      owner: payload.owner || null,
      context: payload.context || {},
      dependencies: Array.isArray(payload.dependencies) ? payload.dependencies : [],
      relationships: Array.isArray(payload.relationships) ? payload.relationships : [],
      createdAt: payload.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    store.set(normalizedId, record);
    this._touch();
    return this._clone(record);
  }

  _get(store, id) {
    const normalizedId = this._normalizeId(id);
    const record = store.get(normalizedId);
    return record ? this._clone(record) : null;
  }

  _remove(store, id) {
    const normalizedId = this._normalizeId(id);
    const deleted = store.delete(normalizedId);
    this._touch();
    return deleted;
  }

  _list(store, filter = {}) {
    return Array.from(store.values())
      .filter((item) => {
        if (filter.tenantId && item.tenantId !== filter.tenantId) return false;
        if (filter.status && item.status !== filter.status) return false;
        if (filter.active !== undefined && item.active !== filter.active) return false;
        if (filter.category && item.category !== filter.category) return false;
        if (filter.label && !item.labels.includes(filter.label)) return false;
        if (filter.tag && !item.tags.includes(filter.tag)) return false;
        return true;
      })
      .map((item) => this._clone(item));
  }

  registerAudit(id, payload = {}) {
    return this._upsert(this.auditRegistry, id, payload);
  }

  getAudit(id) {
    return this._get(this.auditRegistry, id);
  }

  listAudits(filter = {}) {
    return this._list(this.auditRegistry, filter);
  }

  removeAudit(id) {
    return this._remove(this.auditRegistry, id);
  }

  registerCatalogItem(id, payload = {}) {
    return this._upsert(this.auditCatalog, id, payload);
  }

  registerMetadata(id, payload = {}) {
    return this._upsert(this.auditMetadata, id, payload);
  }

  registerModel(id, payload = {}) {
    return this._upsert(this.auditModels, id, payload);
  }

  registerDomain(id, payload = {}) {
    return this._upsert(this.auditDomains, id, payload);
  }

  registerScope(id, payload = {}) {
    return this._upsert(this.auditScopes, id, payload);
  }

  registerContext(id, payload = {}) {
    return this._upsert(this.auditContexts, id, payload);
  }

  registerStandard(id, payload = {}) {
    return this._upsert(this.auditStandards, id, payload);
  }

  registerRegulation(id, payload = {}) {
    return this._upsert(this.auditRegulations, id, payload);
  }

  registerControl(id, payload = {}) {
    return this._upsert(this.auditControls, id, payload);
  }

  registerEventMetadata(id, payload = {}) {
    return this._upsert(this.auditEvents, id, payload);
  }

  registerSessionMetadata(id, payload = {}) {
    return this._upsert(this.auditSessions, id, payload);
  }

  registerTrailMetadata(id, payload = {}) {
    return this._upsert(this.auditTrails, id, payload);
  }

  registerRecordMetadata(id, payload = {}) {
    return this._upsert(this.auditRecords, id, payload);
  }

  registerEvidenceMetadata(id, payload = {}) {
    return this._upsert(this.auditEvidence, id, payload);
  }

  registerFindingMetadata(id, payload = {}) {
    return this._upsert(this.auditFindings, id, payload);
  }

  registerTemplate(id, payload = {}) {
    return this._upsert(this.auditTemplates, id, payload);
  }

  registerPackage(id, payload = {}) {
    return this._upsert(this.auditPackages, id, payload);
  }

  registerBundle(id, payload = {}) {
    return this._upsert(this.auditBundles, id, payload);
  }

  registerCategory(id, payload = {}) {
    return this._upsert(this.auditCategories, id, payload);
  }

  registerLabel(id, payload = {}) {
    return this._upsert(this.auditLabels, id, payload);
  }

  registerTag(id, payload = {}) {
    return this._upsert(this.auditTags, id, payload);
  }

  registerOwnership(id, payload = {}) {
    return this._upsert(this.auditOwnership, id, payload);
  }

  registerResponsibility(id, payload = {}) {
    return this._upsert(this.auditResponsibilities, id, payload);
  }

  registerAuthority(id, payload = {}) {
    return this._upsert(this.auditAuthorities, id, payload);
  }

  registerRole(id, payload = {}) {
    return this._upsert(this.auditRoles, id, payload);
  }

  registerCommittee(id, payload = {}) {
    return this._upsert(this.auditCommittees, id, payload);
  }

  registerDependency(id, payload = {}) {
    return this._upsert(this.auditDependencies, id, payload);
  }

  registerRelationship(id, payload = {}) {
    return this._upsert(this.auditRelationships, id, payload);
  }

  registerObservabilityMetadata(id, payload = {}) {
    return this._upsert(this.observabilityMetadata, id, payload);
  }

  registerLoggingMetadata(id, payload = {}) {
    return this._upsert(this.loggingMetadata, id, payload);
  }

  registerMonitoringMetadata(id, payload = {}) {
    return this._upsert(this.monitoringMetadata, id, payload);
  }

  registerMetricsMetadata(id, payload = {}) {
    return this._upsert(this.metricsMetadata, id, payload);
  }

  registerTelemetryMetadata(id, payload = {}) {
    return this._upsert(this.telemetryMetadata, id, payload);
  }

  setLifecycle(id, payload = {}) {
    return this._upsert(this.auditLifecycle, id, payload);
  }

  setVersion(id, payload = {}) {
    return this._upsert(this.auditVersions, id, payload);
  }

  setStatus(id, status, metadata = {}) {
    const normalizedId = this._normalizeId(id);
    const record = {
      id: normalizedId,
      tenantId: this.tenantId,
      status,
      metadata,
      updatedAt: new Date().toISOString()
    };

    this.auditStatus.set(normalizedId, record);
    this._touch();
    return this._clone(record);
  }

  activate(id, metadata = {}) {
    const normalizedId = this._normalizeId(id);
    const record = {
      id: normalizedId,
      tenantId: this.tenantId,
      active: true,
      metadata,
      activatedAt: new Date().toISOString()
    };

    this.auditActivation.set(normalizedId, record);
    this._touch();
    return this._clone(record);
  }

  deactivate(id, metadata = {}) {
    const normalizedId = this._normalizeId(id);
    const record = {
      id: normalizedId,
      tenantId: this.tenantId,
      active: false,
      metadata,
      deactivatedAt: new Date().toISOString()
    };

    this.auditDeactivation.set(normalizedId, record);
    this._touch();
    return this._clone(record);
  }

  search(query = {}) {
    const stores = this._allStores();
    const results = [];

    Object.entries(stores).forEach(([storeName, store]) => {
      this._list(store, query).forEach((record) => {
        results.push({
          store: storeName,
          ...record
        });
      });
    });

    return results;
  }

  query(storeName, filter = {}) {
    const stores = this._allStores();
    const store = stores[storeName];

    if (!store) {
      throw new Error(`AIDecisionAuditManager: unknown store "${storeName}".`);
    }

    return this._list(store, filter);
  }

  validateStructure(payload = {}) {
    const errors = [];

    if (!payload.id || typeof payload.id !== "string") {
      errors.push("Missing or invalid id.");
    }

    if (payload.labels && !Array.isArray(payload.labels)) {
      errors.push("labels must be an array.");
    }

    if (payload.tags && !Array.isArray(payload.tags)) {
      errors.push("tags must be an array.");
    }

    if (payload.dependencies && !Array.isArray(payload.dependencies)) {
      errors.push("dependencies must be an array.");
    }

    if (payload.relationships && !Array.isArray(payload.relationships)) {
      errors.push("relationships must be an array.");
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  export() {
    const exported = {};

    Object.entries(this._allStores()).forEach(([name, store]) => {
      exported[name] = Array.from(store.values()).map((item) => this._clone(item));
    });

    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      data: exported
    };
  }

  import(payload = {}) {
    if (!payload.data || typeof payload.data !== "object") {
      throw new Error("AIDecisionAuditManager: invalid import payload.");
    }

    const stores = this._allStores();

    Object.entries(payload.data).forEach(([name, records]) => {
      if (!stores[name] || !Array.isArray(records)) return;

      records.forEach((record) => {
        if (record && record.id) {
          stores[name].set(record.id, this._clone(record));
        }
      });
    });

    this._touch();

    return {
      imported: true,
      importedAt: new Date().toISOString()
    };
  }

  serialize() {
    return JSON.stringify(this.export());
  }

  static deserialize(serialized) {
    const payload = JSON.parse(serialized);
    const manager = new AIDecisionAuditManager({
      managerId: payload.managerId,
      version: payload.version,
      tenantId: payload.tenantId
    });

    manager.import(payload);
    return manager;
  }

  getSDK() {
    return Object.freeze({
      registerAudit: this.registerAudit.bind(this),
      getAudit: this.getAudit.bind(this),
      listAudits: this.listAudits.bind(this),
      search: this.search.bind(this),
      query: this.query.bind(this),
      export: this.export.bind(this),
      serialize: this.serialize.bind(this)
    });
  }

  getSummary() {
    const stores = this._allStores();
    const summary = {};

    Object.entries(stores).forEach(([name, store]) => {
      summary[name] = store.size;
    });

    return {
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      stores: summary
    };
  }

  _allStores() {
    return {
      auditRegistry: this.auditRegistry,
      auditCatalog: this.auditCatalog,
      auditMetadata: this.auditMetadata,
      auditModels: this.auditModels,
      auditDomains: this.auditDomains,
      auditScopes: this.auditScopes,
      auditContexts: this.auditContexts,
      auditStandards: this.auditStandards,
      auditRegulations: this.auditRegulations,
      auditControls: this.auditControls,
      auditEvents: this.auditEvents,
      auditSessions: this.auditSessions,
      auditTrails: this.auditTrails,
      auditRecords: this.auditRecords,
      auditEvidence: this.auditEvidence,
      auditFindings: this.auditFindings,
      auditTemplates: this.auditTemplates,
      auditPackages: this.auditPackages,
      auditBundles: this.auditBundles,
      auditCategories: this.auditCategories,
      auditLabels: this.auditLabels,
      auditTags: this.auditTags,
      auditOwnership: this.auditOwnership,
      auditResponsibilities: this.auditResponsibilities,
      auditAuthorities: this.auditAuthorities,
      auditRoles: this.auditRoles,
      auditCommittees: this.auditCommittees,
      auditDependencies: this.auditDependencies,
      auditRelationships: this.auditRelationships,
      observabilityMetadata: this.observabilityMetadata,
      loggingMetadata: this.loggingMetadata,
      monitoringMetadata: this.monitoringMetadata,
      metricsMetadata: this.metricsMetadata,
      telemetryMetadata: this.telemetryMetadata,
      auditLifecycle: this.auditLifecycle,
      auditVersions: this.auditVersions,
      auditStatus: this.auditStatus,
      auditActivation: this.auditActivation,
      auditDeactivation: this.auditDeactivation
    };
  }
}