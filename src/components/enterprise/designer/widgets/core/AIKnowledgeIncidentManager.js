'use strict';

const crypto = require('crypto');

class AIKnowledgeIncidentManager {
  constructor(dependencies = {}, options = {}) {
    this.logger = dependencies.logger || console;
    this.eventBus = dependencies.eventBus || null;
    this.governanceHooks = dependencies.governanceHooks || [];
    this.complianceHooks = dependencies.complianceHooks || [];
    this.securityHooks = dependencies.securityHooks || [];
    this.privacyHooks = dependencies.privacyHooks || [];

    this.options = Object.freeze({
      componentName: 'AIKnowledgeIncidentManager',
      version: '1.0.0',
      defaultTenantId: options.defaultTenantId || 'default',
      maxHistoryEntries: Number.isInteger(options.maxHistoryEntries) ? options.maxHistoryEntries : 500,
      strictValidation: options.strictValidation !== false
    });

    this.incidents = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.domains = new Map();
    this.categories = new Map();
    this.taxonomies = new Map();
    this.sessions = new Map();

    this.writeQueue = Promise.resolve();

    this.allowedStatuses = new Set([
      'registered',
      'classified',
      'acknowledged',
      'assigned',
      'investigating',
      'contained',
      'mitigating',
      'remediating',
      'resolved',
      'closed',
      'suppressed',
      'reopened'
    ]);

    this.allowedSeverities = new Set(['informational', 'low', 'medium', 'high', 'critical']);
    this.allowedPriorities = new Set(['p5', 'p4', 'p3', 'p2', 'p1']);
    this.allowedCriticalities = new Set(['none', 'minor', 'major', 'severe', 'systemic']);
  }

  async registerIncident(input = {}, context = {}) {
    return this.#enqueueWrite(async () => {
      const tenantId = this.#resolveTenantId(context);
      const now = this.#now();

      const incident = {
        id: input.id || this.#createId('incident'),
        tenantId,
        version: 1,
        status: 'registered',
        domain: input.domain || 'general',
        category: input.category || 'uncategorized',
        classification: input.classification || 'unclassified',
        taxonomy: input.taxonomy || null,
        severity: input.severity || 'medium',
        priority: input.priority || 'p3',
        criticality: input.criticality || 'major',
        scope: this.#object(input.scope),
        context: this.#object(input.context),
        session: this.#object(input.session),
        source: this.#object(input.source),
        target: this.#object(input.target),
        impact: this.#object(input.impact),
        urgency: this.#object(input.urgency),
        conditions: this.#object(input.conditions),
        trigger: this.#object(input.trigger),
        escalation: this.#object(input.escalation),
        suppression: this.#object(input.suppression),
        correlation: this.#object(input.correlation),
        aggregation: this.#object(input.aggregation),
        deduplication: this.#object(input.deduplication),
        routing: this.#object(input.routing),
        ownership: this.#object(input.ownership),
        assignment: this.#object(input.assignment),
        acknowledgement: this.#object(input.acknowledgement),
        investigation: this.#object(input.investigation),
        containment: this.#object(input.containment),
        mitigation: this.#object(input.mitigation),
        remediation: this.#object(input.remediation),
        resolution: this.#object(input.resolution),
        closure: this.#object(input.closure),
        scheduling: this.#object(input.scheduling),
        ordering: this.#object(input.ordering),
        dependencies: Array.isArray(input.dependencies) ? [...input.dependencies] : [],
        serialization: this.#object(input.serialization),
        packaging: this.#object(input.packaging),
        formats: Array.isArray(input.formats) ? [...input.formats] : [],
        health: this.#object(input.health),
        metrics: this.#object(input.metrics),
        statistics: this.#object(input.statistics),
        reports: this.#object(input.reports),
        trends: this.#object(input.trends),
        monitoring: this.#object(input.monitoring),
        error: this.#object(input.error),
        failure: this.#object(input.failure),
        retry: this.#object(input.retry),
        rollback: this.#object(input.rollback),
        audit: this.#object(input.audit),
        metadata: this.#object(input.metadata),
        timeline: [],
        history: [],
        createdAt: now,
        updatedAt: now,
        createdBy: context.actor || 'system',
        updatedBy: context.actor || 'system'
      };

      this.#validateIncident(incident);
      await this.#runHooks('beforeRegisterIncident', incident, context);

      incident.timeline.push(this.#timelineEntry('registered', context, now));
      incident.history.push(this.#historyEntry('created', null, incident, context, now));

      this.incidents.set(this.#key(tenantId, incident.id), incident);

      await this.#runHooks('afterRegisterIncident', incident, context);
      this.#emit('knowledge.incident.registered', incident);

      return this.#clone(incident);
    });
  }

  async updateIncident(id, patch = {}, context = {}) {
    return this.#enqueueWrite(async () => {
      const incident = this.#requireIncident(id, context);
      const before = this.#clone(incident);

      const protectedFields = new Set(['id', 'tenantId', 'createdAt', 'createdBy']);
      for (const [key, value] of Object.entries(patch)) {
        if (!protectedFields.has(key)) {
          incident[key] = this.#clone(value);
        }
      }

      incident.version += 1;
      incident.updatedAt = this.#now();
      incident.updatedBy = context.actor || 'system';

      this.#validateIncident(incident);
      await this.#runHooks('beforeUpdateIncident', incident, context);

      this.#appendHistory(incident, 'updated', before, incident, context);
      await this.#runHooks('afterUpdateIncident', incident, context);

      this.#emit('knowledge.incident.updated', incident);
      return this.#clone(incident);
    });
  }

  async classifyIncident(id, classification = {}, context = {}) {
    return this.updateIncident(id, {
      status: 'classified',
      classification: classification.name || classification.classification || 'classified',
      taxonomy: classification.taxonomy || null,
      domain: classification.domain,
      category: classification.category,
      severity: classification.severity,
      priority: classification.priority,
      criticality: classification.criticality
    }, context);
  }

  async transitionIncident(id, status, metadata = {}, context = {}) {
    if (!this.allowedStatuses.has(status)) {
      throw new Error(`Invalid incident status: ${status}`);
    }

    return this.#enqueueWrite(async () => {
      const incident = this.#requireIncident(id, context);
      const before = this.#clone(incident);
      const now = this.#now();

      incident.status = status;
      incident.statusMetadata = this.#object(metadata);
      incident.version += 1;
      incident.updatedAt = now;
      incident.updatedBy = context.actor || 'system';

      incident.timeline.push(this.#timelineEntry(status, context, now, metadata));
      this.#trim(incident.timeline, this.options.maxHistoryEntries);
      this.#appendHistory(incident, `status:${status}`, before, incident, context);

      await this.#runHooks('afterTransitionIncident', incident, context);
      this.#emit('knowledge.incident.status.changed', incident);

      return this.#clone(incident);
    });
  }

  async acknowledgeIncident(id, acknowledgement = {}, context = {}) {
    return this.updateIncident(id, {
      status: 'acknowledged',
      acknowledgement: {
        ...this.#object(acknowledgement),
        acknowledgedAt: this.#now(),
        acknowledgedBy: context.actor || acknowledgement.acknowledgedBy || 'system'
      }
    }, context);
  }

  async assignIncident(id, assignment = {}, context = {}) {
    return this.updateIncident(id, {
      status: 'assigned',
      assignment: {
        ...this.#object(assignment),
        assignedAt: this.#now(),
        assignedBy: context.actor || assignment.assignedBy || 'system'
      }
    }, context);
  }

  async verifyIncident(id, verification = {}, context = {}) {
    return this.updateIncident(id, {
      verification: {
        ...this.#object(verification),
        verifiedAt: this.#now(),
        verifiedBy: context.actor || verification.verifiedBy || 'system'
      }
    }, context);
  }

  async closeIncident(id, closure = {}, context = {}) {
    return this.updateIncident(id, {
      status: 'closed',
      closure: {
        ...this.#object(closure),
        closedAt: this.#now(),
        closedBy: context.actor || closure.closedBy || 'system'
      }
    }, context);
  }

  getIncident(id, context = {}) {
    return this.#clone(this.#requireIncident(id, context));
  }

  listIncidents(filter = {}, context = {}) {
    const tenantId = this.#resolveTenantId(context);
    return [...this.incidents.values()]
      .filter(item => item.tenantId === tenantId)
      .filter(item => this.#matches(item, filter))
      .map(item => this.#clone(item));
  }

  searchIncidents(query = {}, context = {}) {
    return this.listIncidents(query, context);
  }

  queryIncidents(predicate, context = {}) {
    if (typeof predicate !== 'function') {
      throw new Error('Incident query predicate must be a function');
    }

    const tenantId = this.#resolveTenantId(context);
    return [...this.incidents.values()]
      .filter(item => item.tenantId === tenantId)
      .filter(predicate)
      .map(item => this.#clone(item));
  }

  deleteIncident(id, context = {}) {
    const tenantId = this.#resolveTenantId(context);
    return this.incidents.delete(this.#key(tenantId, id));
  }

  registerPolicy(policy = {}, context = {}) {
    return this.#registerMetadataRecord(this.policies, 'policy', policy, context);
  }

  registerRule(rule = {}, context = {}) {
    return this.#registerMetadataRecord(this.rules, 'rule', rule, context);
  }

  registerDomain(domain = {}, context = {}) {
    return this.#registerMetadataRecord(this.domains, 'domain', domain, context);
  }

  registerCategory(category = {}, context = {}) {
    return this.#registerMetadataRecord(this.categories, 'category', category, context);
  }

  registerTaxonomy(taxonomy = {}, context = {}) {
    return this.#registerMetadataRecord(this.taxonomies, 'taxonomy', taxonomy, context);
  }

  registerSession(session = {}, context = {}) {
    return this.#registerMetadataRecord(this.sessions, 'session', session, context);
  }

  exportIncidents(context = {}) {
    const tenantId = this.#resolveTenantId(context);
    return {
      component: this.options.componentName,
      version: this.options.version,
      tenantId,
      exportedAt: this.#now(),
      incidents: this.listIncidents({}, context),
      policies: this.#exportRegistry(this.policies, tenantId),
      rules: this.#exportRegistry(this.rules, tenantId),
      domains: this.#exportRegistry(this.domains, tenantId),
      categories: this.#exportRegistry(this.categories, tenantId),
      taxonomies: this.#exportRegistry(this.taxonomies, tenantId),
      sessions: this.#exportRegistry(this.sessions, tenantId)
    };
  }

  async importIncidents(payload = {}, context = {}) {
    return this.#enqueueWrite(async () => {
      if (!Array.isArray(payload.incidents)) {
        throw new Error('Incident import payload must contain incidents array');
      }

      const tenantId = this.#resolveTenantId(context);
      let imported = 0;

      for (const incident of payload.incidents) {
        const normalized = {
          ...this.#clone(incident),
          tenantId,
          updatedAt: this.#now(),
          updatedBy: context.actor || 'system'
        };

        this.#validateIncident(normalized);
        this.incidents.set(this.#key(tenantId, normalized.id), normalized);
        imported += 1;
      }

      this.#emit('knowledge.incident.imported', { tenantId, imported });
      return { tenantId, imported };
    });
  }

  getMetrics(context = {}) {
    const incidents = this.listIncidents({}, context);
    const byStatus = {};
    const bySeverity = {};
    const byPriority = {};
    const byCriticality = {};

    for (const incident of incidents) {
      byStatus[incident.status] = (byStatus[incident.status] || 0) + 1;
      bySeverity[incident.severity] = (bySeverity[incident.severity] || 0) + 1;
      byPriority[incident.priority] = (byPriority[incident.priority] || 0) + 1;
      byCriticality[incident.criticality] = (byCriticality[incident.criticality] || 0) + 1;
    }

    return {
      total: incidents.length,
      byStatus,
      bySeverity,
      byPriority,
      byCriticality,
      generatedAt: this.#now()
    };
  }

  validateCompatibility(record = {}) {
    return {
      compatible: Boolean(record && typeof record === 'object'),
      component: this.options.componentName,
      version: this.options.version,
      checkedAt: this.#now()
    };
  }

  #registerMetadataRecord(registry, type, record, context) {
    const tenantId = this.#resolveTenantId(context);
    const now = this.#now();

    const normalized = {
      id: record.id || this.#createId(type),
      tenantId,
      type,
      name: record.name || record.id || `${type}-${now}`,
      version: record.version || 1,
      enabled: record.enabled !== false,
      metadata: this.#object(record.metadata),
      createdAt: record.createdAt || now,
      updatedAt: now,
      createdBy: record.createdBy || context.actor || 'system',
      updatedBy: context.actor || 'system'
    };

    registry.set(this.#key(tenantId, normalized.id), normalized);
    this.#emit(`knowledge.incident.${type}.registered`, normalized);
    return this.#clone(normalized);
  }

  #validateIncident(incident) {
    if (!incident.id) throw new Error('Incident id is required');
    if (!incident.tenantId) throw new Error('Incident tenantId is required');
    if (!this.allowedStatuses.has(incident.status)) throw new Error(`Invalid incident status: ${incident.status}`);
    if (!this.allowedSeverities.has(incident.severity)) throw new Error(`Invalid incident severity: ${incident.severity}`);
    if (!this.allowedPriorities.has(incident.priority)) throw new Error(`Invalid incident priority: ${incident.priority}`);
    if (!this.allowedCriticalities.has(incident.criticality)) throw new Error(`Invalid incident criticality: ${incident.criticality}`);
    if (!Number.isInteger(incident.version) || incident.version < 1) throw new Error('Incident version must be a positive integer');
    return true;
  }

  #requireIncident(id, context) {
    const tenantId = this.#resolveTenantId(context);
    const incident = this.incidents.get(this.#key(tenantId, id));
    if (!incident) throw new Error(`Incident not found: ${id}`);
    return incident;
  }

  #matches(item, filter) {
    return Object.entries(filter).every(([key, expected]) => {
      if (expected === undefined || expected === null) return true;
      if (Array.isArray(expected)) return expected.includes(item[key]);
      if (typeof expected === 'object') {
        return JSON.stringify(item[key] || {}).includes(JSON.stringify(expected).replace(/[{}"]/g, ''));
      }
      return item[key] === expected;
    });
  }

  async #runHooks(name, incident, context) {
    const hookGroups = [
      this.governanceHooks,
      this.complianceHooks,
      this.securityHooks,
      this.privacyHooks
    ];

    for (const group of hookGroups) {
      for (const hook of group) {
        if (hook && typeof hook[name] === 'function') {
          await hook[name](this.#clone(incident), this.#clone(context));
        }
      }
    }
  }

  #appendHistory(incident, action, before, after, context, at = this.#now()) {
    incident.history.push(this.#historyEntry(action, before, after, context, at));
    this.#trim(incident.history, this.options.maxHistoryEntries);
  }

  #historyEntry(action, before, after, context, at) {
    return {
      id: this.#createId('history'),
      action,
      actor: context.actor || 'system',
      at,
      before,
      after
    };
  }

  #timelineEntry(event, context, at, metadata = {}) {
    return {
      id: this.#createId('timeline'),
      event,
      actor: context.actor || 'system',
      at,
      metadata: this.#object(metadata)
    };
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, this.#clone(payload));
    }
  }

  #enqueueWrite(operation) {
    this.writeQueue = this.writeQueue.then(operation, operation);
    return this.writeQueue;
  }

  #resolveTenantId(context = {}) {
    return context.tenantId || this.options.defaultTenantId;
  }

  #key(tenantId, id) {
    return `${tenantId}:${id}`;
  }

  #createId(prefix) {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  #now() {
    return new Date().toISOString();
  }

  #object(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? this.#clone(value) : {};
  }

  #clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  #trim(array, max) {
    if (array.length > max) {
      array.splice(0, array.length - max);
    }
  }

  #exportRegistry(registry, tenantId) {
    return [...registry.values()]
      .filter(item => item.tenantId === tenantId)
      .map(item => this.#clone(item));
  }
}

module.exports = AIKnowledgeIncidentManager;