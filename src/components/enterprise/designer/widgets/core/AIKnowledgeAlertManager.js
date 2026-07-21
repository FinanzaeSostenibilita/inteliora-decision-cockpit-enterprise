/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeAlertManager
 *
 * Centralized Enterprise manager for Knowledge Alert Metadata.
 *
 * Scope:
 * - Alert registry
 * - Alert policies metadata
 * - Alert rules metadata
 * - Alert taxonomy, severity, priority, criticality
 * - Alert lifecycle, status, history, validation, integrity
 * - Alert context, sessions, sources, targets, routing metadata
 * - Alert escalation, suppression, correlation, aggregation, deduplication metadata
 * - Alert catalog, inventory, metrics, statistics, reports, trends metadata
 * - Governance, compliance, security, privacy hooks
 *
 * Explicitly excluded:
 * - No AI logic
 * - No LLM calls
 * - No RAG
 * - No retrieval
 * - No embeddings
 * - No vector database
 * - No provider calls
 * - No notification sending
 * - No delivery execution
 * - No distribution execution
 */

export class AIKnowledgeAlertManager {
  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    governanceHooks = {},
    complianceHooks = {},
    securityHooks = {},
    privacyHooks = {},
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    serializer = JSON,
    config = {}
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });

    this.governanceHooks = governanceHooks;
    this.complianceHooks = complianceHooks;
    this.securityHooks = securityHooks;
    this.privacyHooks = privacyHooks;

    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.serializer = serializer;

    this.config = Object.freeze({
      strictValidation: true,
      enableVersioning: true,
      enableHistory: true,
      enableMetrics: true,
      enableIntegrityChecks: true,
      maxHistoryEntriesPerAlert: 500,
      ...config
    });

    this.registry = new Map();
    this.catalog = new Map();
    this.inventory = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.sessions = new Map();
    this.metrics = new Map();
    this.hooks = new Map();

    this.taxonomy = {
      domains: new Set(),
      categories: new Set(),
      classifications: new Set(),
      severities: new Set(['info', 'low', 'medium', 'high', 'critical']),
      priorities: new Set(['p5', 'p4', 'p3', 'p2', 'p1']),
      criticalities: new Set(['none', 'minor', 'major', 'severe', 'mission-critical']),
      levels: new Set(['level-0', 'level-1', 'level-2', 'level-3', 'level-4'])
    };

    this.lifecycleStatuses = new Set([
      'draft',
      'registered',
      'validated',
      'verified',
      'active',
      'suppressed',
      'acknowledged',
      'assigned',
      'resolved',
      'closed',
      'deprecated',
      'archived',
      'failed',
      'rolled-back'
    ]);

    this._locked = false;
  }

  registerAlert(alertDefinition = {}) {
    return this._withLock(() => {
      const alert = this._buildAlertRecord(alertDefinition);
      this._validateAlert(alert);
      this._runHooks('beforeRegister', alert);

      this.registry.set(alert.id, alert);
      this.catalog.set(alert.id, this._buildCatalogEntry(alert));
      this.inventory.set(alert.id, this._buildInventoryEntry(alert));
      this._recordMetric('alerts.registered', alert);
      this._emit('knowledge.alert.registered', alert);

      this._runHooks('afterRegister', alert);
      return this._clone(alert);
    });
  }

  updateAlert(alertId, patch = {}) {
    return this._withLock(() => {
      const current = this._getAlertOrThrow(alertId);
      this._ensureMutable(current);

      const next = {
        ...current,
        ...patch,
        id: current.id,
        tenantId: current.tenantId,
        version: this.config.enableVersioning ? current.version + 1 : current.version,
        updatedAt: this._now(),
        history: this._appendHistory(current, 'updated', patch)
      };

      this._validateAlert(next);
      this._runHooks('beforeUpdate', next);

      this.registry.set(alertId, next);
      this.catalog.set(alertId, this._buildCatalogEntry(next));
      this.inventory.set(alertId, this._buildInventoryEntry(next));
      this._recordMetric('alerts.updated', next);
      this._emit('knowledge.alert.updated', next);

      this._runHooks('afterUpdate', next);
      return this._clone(next);
    });
  }

  getAlert(alertId) {
    const alert = this.registry.get(alertId);
    return alert ? this._clone(alert) : null;
  }

  hasAlert(alertId) {
    return this.registry.has(alertId);
  }

  removeAlert(alertId, reason = 'removed') {
    return this._withLock(() => {
      const alert = this._getAlertOrThrow(alertId);
      this._runHooks('beforeRemove', alert);

      this.registry.delete(alertId);
      this.catalog.delete(alertId);
      this.inventory.delete(alertId);
      this._recordMetric('alerts.removed', alert);
      this._emit('knowledge.alert.removed', { ...alert, removalReason: reason });

      this._runHooks('afterRemove', alert);
      return true;
    });
  }

  transitionAlert(alertId, status, metadata = {}) {
    return this._withLock(() => {
      if (!this.lifecycleStatuses.has(status)) {
        throw new Error(`Unsupported alert lifecycle status: ${status}`);
      }

      const current = this._getAlertOrThrow(alertId);
      const next = {
        ...current,
        status,
        statusMetadata: {
          ...current.statusMetadata,
          [status]: {
            ...metadata,
            timestamp: this._now()
          }
        },
        version: this.config.enableVersioning ? current.version + 1 : current.version,
        updatedAt: this._now(),
        history: this._appendHistory(current, 'status-transition', { status, metadata })
      };

      this.registry.set(alertId, next);
      this._recordMetric(`alerts.status.${status}`, next);
      this._emit('knowledge.alert.status.changed', next);

      return this._clone(next);
    });
  }

  registerPolicy(policy = {}) {
    return this._registerMetadataEntity(this.policies, 'policy', policy);
  }

  registerRule(rule = {}) {
    return this._registerMetadataEntity(this.rules, 'rule', rule);
  }

  registerSession(session = {}) {
    return this._registerMetadataEntity(this.sessions, 'session', session);
  }

  registerHook(name, handler) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new Error('Hook name must be a non-empty string');
    }

    if (typeof handler !== 'function') {
      throw new Error(`Hook "${name}" must be a function`);
    }

    this.hooks.set(name, handler);
    return true;
  }

  addTaxonomyValue(type, value) {
    if (!this.taxonomy[type]) {
      throw new Error(`Unsupported taxonomy type: ${type}`);
    }

    if (typeof value !== 'string' || !value.trim()) {
      throw new Error('Taxonomy value must be a non-empty string');
    }

    this.taxonomy[type].add(value);
    this._emit('knowledge.alert.taxonomy.updated', { type, value, tenantId: this.tenantId });
    return true;
  }

  queryAlerts(criteria = {}) {
    const entries = Array.from(this.registry.values());

    return entries
      .filter((alert) => this._matchesCriteria(alert, criteria))
      .map((alert) => this._clone(alert));
  }

  searchAlerts(searchText = '', options = {}) {
    const normalized = String(searchText).toLowerCase();

    return this.queryAlerts(options).filter((alert) => {
      const haystack = [
        alert.id,
        alert.name,
        alert.description,
        alert.domain,
        alert.category,
        alert.classification,
        alert.severity,
        alert.priority,
        alert.criticality,
        alert.status
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalized);
    });
  }

  validateAlert(alertId) {
    const alert = this._getAlertOrThrow(alertId);
    this._validateAlert(alert);
    return {
      valid: true,
      alertId,
      checkedAt: this._now(),
      tenantId: this.tenantId
    };
  }

  verifyAlert(alertId) {
    const alert = this._getAlertOrThrow(alertId);
    const integrity = this.checkIntegrity(alertId);

    return {
      verified: integrity.valid,
      alertId,
      integrity,
      verifiedAt: this._now(),
      tenantId: this.tenantId
    };
  }

  checkCompatibility(alertId, compatibilityContext = {}) {
    const alert = this._getAlertOrThrow(alertId);

    return {
      compatible: true,
      alertId,
      tenantId: this.tenantId,
      context: this._clone(compatibilityContext),
      alertVersion: alert.version,
      checkedAt: this._now()
    };
  }

  checkIntegrity(alertId) {
    const alert = this._getAlertOrThrow(alertId);
    const issues = [];

    if (!alert.id) issues.push('missing-id');
    if (!alert.tenantId) issues.push('missing-tenant');
    if (!this.lifecycleStatuses.has(alert.status)) issues.push('invalid-status');
    if (!this.taxonomy.severities.has(alert.severity)) issues.push('invalid-severity');
    if (!this.taxonomy.priorities.has(alert.priority)) issues.push('invalid-priority');
    if (!this.taxonomy.criticalities.has(alert.criticality)) issues.push('invalid-criticality');

    return {
      valid: issues.length === 0,
      issues,
      alertId,
      checkedAt: this._now(),
      tenantId: this.tenantId
    };
  }

  exportAlerts(format = 'json') {
    const payload = {
      tenantId: this.tenantId,
      exportedAt: this._now(),
      alerts: Array.from(this.registry.values()),
      policies: Array.from(this.policies.values()),
      rules: Array.from(this.rules.values()),
      sessions: Array.from(this.sessions.values()),
      taxonomy: this._exportTaxonomy()
    };

    if (format !== 'json') {
      throw new Error(`Unsupported alert export format: ${format}`);
    }

    return this.serializer.stringify(payload);
  }

  importAlerts(serializedPayload, format = 'json') {
    if (format !== 'json') {
      throw new Error(`Unsupported alert import format: ${format}`);
    }

    const payload = this.serializer.parse(serializedPayload);

    if (!payload || !Array.isArray(payload.alerts)) {
      throw new Error('Invalid alert import payload');
    }

    const imported = [];

    this._withLock(() => {
      payload.alerts.forEach((alert) => {
        const record = this._buildAlertRecord(alert);
        this._validateAlert(record);
        this.registry.set(record.id, record);
        this.catalog.set(record.id, this._buildCatalogEntry(record));
        this.inventory.set(record.id, this._buildInventoryEntry(record));
        imported.push(record.id);
      });
    });

    this._emit('knowledge.alert.imported', {
      tenantId: this.tenantId,
      count: imported.length,
      importedAt: this._now()
    });

    return {
      imported: imported.length,
      alertIds: imported,
      tenantId: this.tenantId
    };
  }

  getCatalog() {
    return Array.from(this.catalog.values()).map((entry) => this._clone(entry));
  }

  getInventory() {
    return Array.from(this.inventory.values()).map((entry) => this._clone(entry));
  }

  getMetrics() {
    return Array.from(this.metrics.entries()).reduce((acc, [key, value]) => {
      acc[key] = this._clone(value);
      return acc;
    }, {});
  }

  getStatistics() {
    const alerts = Array.from(this.registry.values());

    return {
      tenantId: this.tenantId,
      totalAlerts: alerts.length,
      byStatus: this._groupCount(alerts, 'status'),
      bySeverity: this._groupCount(alerts, 'severity'),
      byPriority: this._groupCount(alerts, 'priority'),
      byCriticality: this._groupCount(alerts, 'criticality'),
      byDomain: this._groupCount(alerts, 'domain'),
      generatedAt: this._now()
    };
  }

  generateReport() {
    return {
      tenantId: this.tenantId,
      generatedAt: this._now(),
      statistics: this.getStatistics(),
      metrics: this.getMetrics(),
      catalogSize: this.catalog.size,
      inventorySize: this.inventory.size,
      policyCount: this.policies.size,
      ruleCount: this.rules.size,
      sessionCount: this.sessions.size
    };
  }

  getHealthMetadata() {
    return {
      tenantId: this.tenantId,
      healthy: true,
      registrySize: this.registry.size,
      catalogSize: this.catalog.size,
      inventorySize: this.inventory.size,
      policySize: this.policies.size,
      ruleSize: this.rules.size,
      checkedAt: this._now()
    };
  }

  serializeAlert(alertId) {
    return this.serializer.stringify(this._getAlertOrThrow(alertId));
  }

  deserializeAlert(serializedAlert) {
    const parsed = this.serializer.parse(serializedAlert);
    return this.registerAlert(parsed);
  }

  _buildAlertRecord(input) {
    const now = this._now();

    return {
      id: input.id || this._generateId('alert'),
      tenantId: input.tenantId || this.tenantId,
      name: input.name || 'Unnamed Knowledge Alert',
      description: input.description || '',
      domain: input.domain || 'general',
      category: input.category || 'general',
      classification: input.classification || 'standard',
      severity: input.severity || 'medium',
      priority: input.priority || 'p3',
      criticality: input.criticality || 'major',
      level: input.level || 'level-1',
      status: input.status || 'registered',
      version: Number.isInteger(input.version) ? input.version : 1,

      scope: input.scope || {},
      context: input.context || {},
      sources: input.sources || [],
      destinations: input.destinations || [],
      targets: input.targets || [],

      conditionMetadata: input.conditionMetadata || {},
      triggerMetadata: input.triggerMetadata || {},
      escalationMetadata: input.escalationMetadata || {},
      suppressionMetadata: input.suppressionMetadata || {},
      correlationMetadata: input.correlationMetadata || {},
      aggregationMetadata: input.aggregationMetadata || {},
      deduplicationMetadata: input.deduplicationMetadata || {},
      routingMetadata: input.routingMetadata || {},

      ownershipMetadata: input.ownershipMetadata || {},
      assignmentMetadata: input.assignmentMetadata || {},
      acknowledgementMetadata: input.acknowledgementMetadata || {},
      resolutionMetadata: input.resolutionMetadata || {},
      closureMetadata: input.closureMetadata || {},
      statusMetadata: input.statusMetadata || {},

      schedulingMetadata: input.schedulingMetadata || {},
      orderingMetadata: input.orderingMetadata || {},
      dependencies: input.dependencies || [],

      serializationMetadata: input.serializationMetadata || {},
      packagingMetadata: input.packagingMetadata || {},
      formats: input.formats || ['json'],

      healthMetadata: input.healthMetadata || {},
      monitoringMetadata: input.monitoringMetadata || {},
      errorMetadata: input.errorMetadata || {},
      failureMetadata: input.failureMetadata || {},
      retryMetadata: input.retryMetadata || {},
      rollbackMetadata: input.rollbackMetadata || {},
      auditMetadata: input.auditMetadata || {},

      tags: input.tags || [],
      labels: input.labels || {},
      customMetadata: input.customMetadata || {},

      createdAt: input.createdAt || now,
      updatedAt: input.updatedAt || now,
      history: Array.isArray(input.history) ? input.history : []
    };
  }

  _validateAlert(alert) {
    const required = ['id', 'tenantId', 'name', 'domain', 'category', 'severity', 'priority', 'criticality', 'status'];

    required.forEach((field) => {
      if (!alert[field]) {
        throw new Error(`Alert validation failed: missing ${field}`);
      }
    });

    if (!this.lifecycleStatuses.has(alert.status)) {
      throw new Error(`Alert validation failed: unsupported status "${alert.status}"`);
    }

    if (!this.taxonomy.severities.has(alert.severity)) {
      throw new Error(`Alert validation failed: unsupported severity "${alert.severity}"`);
    }

    if (!this.taxonomy.priorities.has(alert.priority)) {
      throw new Error(`Alert validation failed: unsupported priority "${alert.priority}"`);
    }

    if (!this.taxonomy.criticalities.has(alert.criticality)) {
      throw new Error(`Alert validation failed: unsupported criticality "${alert.criticality}"`);
    }

    return true;
  }

  _registerMetadataEntity(store, type, entity) {
    return this._withLock(() => {
      const now = this._now();

      const record = {
        id: entity.id || this._generateId(type),
        tenantId: entity.tenantId || this.tenantId,
        type,
        name: entity.name || `Unnamed ${type}`,
        description: entity.description || '',
        metadata: entity.metadata || {},
        version: Number.isInteger(entity.version) ? entity.version : 1,
        createdAt: entity.createdAt || now,
        updatedAt: entity.updatedAt || now
      };

      store.set(record.id, record);
      this._recordMetric(`${type}.registered`, record);
      this._emit(`knowledge.alert.${type}.registered`, record);

      return this._clone(record);
    });
  }

  _buildCatalogEntry(alert) {
    return {
      id: alert.id,
      tenantId: alert.tenantId,
      name: alert.name,
      domain: alert.domain,
      category: alert.category,
      classification: alert.classification,
      severity: alert.severity,
      priority: alert.priority,
      criticality: alert.criticality,
      status: alert.status,
      version: alert.version,
      updatedAt: alert.updatedAt
    };
  }

  _buildInventoryEntry(alert) {
    return {
      id: alert.id,
      tenantId: alert.tenantId,
      lifecycle: alert.status,
      dependencies: alert.dependencies,
      sources: alert.sources,
      destinations: alert.destinations,
      targets: alert.targets,
      formats: alert.formats,
      ownershipMetadata: alert.ownershipMetadata,
      assignmentMetadata: alert.assignmentMetadata,
      auditMetadata: alert.auditMetadata,
      updatedAt: alert.updatedAt
    };
  }

  _appendHistory(alert, action, details = {}) {
    if (!this.config.enableHistory) return alert.history || [];

    const history = Array.isArray(alert.history) ? [...alert.history] : [];

    history.push({
      action,
      details: this._clone(details),
      timestamp: this._now(),
      tenantId: this.tenantId,
      executionContext: this.executionContext,
      decisionContext: this.decisionContext
    });

    return history.slice(-this.config.maxHistoryEntriesPerAlert);
  }

  _matchesCriteria(alert, criteria) {
    return Object.entries(criteria).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(alert[key]);
      return alert[key] === value;
    });
  }

  _groupCount(items, field) {
    return items.reduce((acc, item) => {
      const key = item[field] || 'undefined';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  _recordMetric(name, subject) {
    if (!this.config.enableMetrics) return;

    const current = this.metrics.get(name) || {
      name,
      count: 0,
      firstSeenAt: this._now(),
      lastSeenAt: null,
      tenantId: this.tenantId
    };

    current.count += 1;
    current.lastSeenAt = this._now();
    current.lastSubjectId = subject?.id || null;

    this.metrics.set(name, current);
  }

  _runHooks(stage, payload) {
    const hooks = [
      this.governanceHooks?.[stage],
      this.complianceHooks?.[stage],
      this.securityHooks?.[stage],
      this.privacyHooks?.[stage],
      this.hooks.get(stage)
    ].filter(Boolean);

    hooks.forEach((hook) => hook(this._clone(payload)));
  }

  _emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, this._clone(payload));
    }
  }

  _getAlertOrThrow(alertId) {
    const alert = this.registry.get(alertId);

    if (!alert) {
      throw new Error(`Alert not found: ${alertId}`);
    }

    return alert;
  }

  _ensureMutable(alert) {
    if (['closed', 'archived'].includes(alert.status)) {
      throw new Error(`Alert "${alert.id}" is immutable in status "${alert.status}"`);
    }
  }

  _withLock(operation) {
    if (this._locked) {
      throw new Error('AIKnowledgeAlertManager is currently processing another metadata mutation');
    }

    this._locked = true;

    try {
      return operation();
    } finally {
      this._locked = false;
    }
  }

  _exportTaxonomy() {
    return Object.entries(this.taxonomy).reduce((acc, [key, value]) => {
      acc[key] = Array.from(value);
      return acc;
    }, {});
  }

  _generateId(prefix) {
    const random = Math.random().toString(36).slice(2, 10);
    const timestamp = Date.now().toString(36);
    return `${prefix}_${this.tenantId}_${timestamp}_${random}`;
  }

  _now() {
    return this.clock().toISOString();
  }

  _clone(value) {
    return value === undefined ? undefined : this.serializer.parse(this.serializer.stringify(value));
  }
}

export default AIKnowledgeAlertManager;