/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDecisionIncidentManager
 *
 * Enterprise technical manager for incident records generated after
 * technical alert records related to decision support output delivery states.
 *
 * This component is strictly post-alert and reference-only.
 */

'use strict';

class AIKnowledgeDecisionIncidentManager {
  constructor({
    registry,
    eventBus,
    metadataManager,
    auditManager,
    governanceManager,
    complianceManager,
    securityManager,
    privacyManager,
    metricsManager,
    logger,
    config = {}
  } = {}) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.metadataManager = metadataManager;
    this.auditManager = auditManager;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.metricsManager = metricsManager;
    this.logger = logger;
    this.config = Object.freeze({
      componentName: 'AIKnowledgeDecisionIncidentManager',
      version: '1.0.0',
      immutable: true,
      multiTenant: true,
      referenceOnly: true,
      ...config
    });

    this.incidentRecords = new Map();
    this.incidentHistory = new Map();
    this.incidentMetrics = new Map();

    Object.freeze(this.config);
  }

  createIncident({
    tenantId,
    alertRef,
    notificationRef,
    deliveryRef,
    distributionRef,
    publicationRef,
    decisionSupportOutputRef,
    context = {},
    profile = {},
    policy = {},
    classification = 'TECHNICAL_DELIVERY_INCIDENT',
    priority = 'MEDIUM',
    severity = 'WARNING',
    ownership = {},
    assignment = {},
    metadata = {}
  }) {
    this.#assertTenant(tenantId);
    this.#assertReference(alertRef, 'alertRef');

    const now = new Date().toISOString();
    const incidentId = this.#generateIncidentId(tenantId);

    const record = Object.freeze({
      id: incidentId,
      tenantId,
      type: 'DECISION_DELIVERY_TECHNICAL_INCIDENT',
      state: 'OPEN',
      classification,
      priority,
      severity,
      context: Object.freeze({ ...context }),
      profile: Object.freeze({ ...profile }),
      policy: Object.freeze({ ...policy }),
      ownership: Object.freeze({ ...ownership }),
      assignment: Object.freeze({ ...assignment }),
      references: Object.freeze({
        alertRef,
        notificationRef,
        deliveryRef,
        distributionRef,
        publicationRef,
        decisionSupportOutputRef
      }),
      acknowledgements: Object.freeze([]),
      escalations: Object.freeze([]),
      resolutions: Object.freeze([]),
      closures: Object.freeze([]),
      metadata: Object.freeze({
        createdAt: now,
        updatedAt: now,
        version: 1,
        sourceComponent: 'AIKnowledgeDecisionAlertManager',
        managedBy: this.config.componentName,
        ...metadata
      })
    });

    this.incidentRecords.set(incidentId, record);
    this.#appendHistory(incidentId, 'INCIDENT_CREATED', record);
    this.#emit('incident.created', record);
    this.#audit('CREATE_INCIDENT', record);
    this.#metric(tenantId, 'incident.created');

    return record;
  }

  acknowledgeIncident({ tenantId, incidentId, acknowledgedBy, metadata = {} }) {
    const current = this.#getIncidentForTenant(tenantId, incidentId);
    const acknowledgement = Object.freeze({
      acknowledgedBy,
      acknowledgedAt: new Date().toISOString(),
      metadata: Object.freeze({ ...metadata })
    });

    const updated = this.#transition(current, {
      state: 'ACKNOWLEDGED',
      acknowledgements: Object.freeze([
        ...current.acknowledgements,
        acknowledgement
      ])
    });

    this.#saveTransition(incidentId, updated, 'INCIDENT_ACKNOWLEDGED');
    return updated;
  }

  assignIncident({ tenantId, incidentId, assignment = {}, metadata = {} }) {
    const current = this.#getIncidentForTenant(tenantId, incidentId);

    const updated = this.#transition(current, {
      assignment: Object.freeze({
        ...current.assignment,
        ...assignment,
        assignedAt: new Date().toISOString(),
        metadata: Object.freeze({ ...metadata })
      })
    });

    this.#saveTransition(incidentId, updated, 'INCIDENT_ASSIGNED');
    return updated;
  }

  escalateIncident({ tenantId, incidentId, escalation = {}, metadata = {} }) {
    const current = this.#getIncidentForTenant(tenantId, incidentId);

    const escalationRecord = Object.freeze({
      ...escalation,
      escalatedAt: new Date().toISOString(),
      metadata: Object.freeze({ ...metadata })
    });

    const updated = this.#transition(current, {
      state: 'ESCALATED',
      escalations: Object.freeze([
        ...current.escalations,
        escalationRecord
      ])
    });

    this.#saveTransition(incidentId, updated, 'INCIDENT_ESCALATED');
    return updated;
  }

  resolveIncident({ tenantId, incidentId, resolution = {}, metadata = {} }) {
    const current = this.#getIncidentForTenant(tenantId, incidentId);

    const resolutionRecord = Object.freeze({
      ...resolution,
      resolvedAt: new Date().toISOString(),
      metadata: Object.freeze({ ...metadata })
    });

    const updated = this.#transition(current, {
      state: 'RESOLVED',
      resolutions: Object.freeze([
        ...current.resolutions,
        resolutionRecord
      ])
    });

    this.#saveTransition(incidentId, updated, 'INCIDENT_RESOLVED');
    return updated;
  }

  closeIncident({ tenantId, incidentId, closure = {}, metadata = {} }) {
    const current = this.#getIncidentForTenant(tenantId, incidentId);

    const closureRecord = Object.freeze({
      ...closure,
      closedAt: new Date().toISOString(),
      metadata: Object.freeze({ ...metadata })
    });

    const updated = this.#transition(current, {
      state: 'CLOSED',
      closures: Object.freeze([
        ...current.closures,
        closureRecord
      ])
    });

    this.#saveTransition(incidentId, updated, 'INCIDENT_CLOSED');
    return updated;
  }

  getIncident({ tenantId, incidentId }) {
    return this.#getIncidentForTenant(tenantId, incidentId);
  }

  listIncidents({ tenantId, state, severity, priority, classification } = {}) {
    this.#assertTenant(tenantId);

    return Object.freeze(
      Array.from(this.incidentRecords.values()).filter((record) => {
        return (
          record.tenantId === tenantId &&
          (!state || record.state === state) &&
          (!severity || record.severity === severity) &&
          (!priority || record.priority === priority) &&
          (!classification || record.classification === classification)
        );
      })
    );
  }

  getIncidentHistory({ tenantId, incidentId }) {
    this.#getIncidentForTenant(tenantId, incidentId);
    return Object.freeze([...(this.incidentHistory.get(incidentId) || [])]);
  }

  getMetrics({ tenantId }) {
    this.#assertTenant(tenantId);
    return Object.freeze({ ...(this.incidentMetrics.get(tenantId) || {}) });
  }

  serialize() {
    return Object.freeze({
      component: this.config.componentName,
      version: this.config.version,
      incidents: Array.from(this.incidentRecords.values()),
      history: Array.from(this.incidentHistory.entries()),
      metrics: Array.from(this.incidentMetrics.entries())
    });
  }

  #transition(current, patch) {
    return Object.freeze({
      ...current,
      ...patch,
      metadata: Object.freeze({
        ...current.metadata,
        updatedAt: new Date().toISOString(),
        version: current.metadata.version + 1
      })
    });
  }

  #saveTransition(incidentId, updated, eventType) {
    this.incidentRecords.set(incidentId, updated);
    this.#appendHistory(incidentId, eventType, updated);
    this.#emit(`incident.${eventType.toLowerCase()}`, updated);
    this.#audit(eventType, updated);
    this.#metric(updated.tenantId, eventType.toLowerCase());
  }

  #appendHistory(incidentId, eventType, snapshot) {
    const history = this.incidentHistory.get(incidentId) || [];
    this.incidentHistory.set(
      incidentId,
      Object.freeze([
        ...history,
        Object.freeze({
          eventType,
          timestamp: new Date().toISOString(),
          snapshot
        })
      ])
    );
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, Object.freeze({ ...payload }));
    }
  }

  #audit(action, record) {
    if (this.auditManager?.record) {
      this.auditManager.record({
        component: this.config.componentName,
        action,
        tenantId: record.tenantId,
        recordId: record.id,
        timestamp: new Date().toISOString()
      });
    }
  }

  #metric(tenantId, key) {
    const current = this.incidentMetrics.get(tenantId) || {};
    this.incidentMetrics.set(
      tenantId,
      Object.freeze({
        ...current,
        [key]: (current[key] || 0) + 1
      })
    );

    if (this.metricsManager?.increment) {
      this.metricsManager.increment(`${this.config.componentName}.${key}`, {
        tenantId
      });
    }
  }

  #getIncidentForTenant(tenantId, incidentId) {
    this.#assertTenant(tenantId);

    const record = this.incidentRecords.get(incidentId);
    if (!record || record.tenantId !== tenantId) {
      throw new Error(`Incident not found for tenant: ${incidentId}`);
    }

    return record;
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('tenantId is required');
    }
  }

  #assertReference(reference, name) {
    if (!reference) {
      throw new Error(`${name} is required`);
    }
  }

  #generateIncidentId(tenantId) {
    return `${tenantId}:decision-incident:${Date.now()}:${Math.random()
      .toString(36)
      .slice(2, 12)}`;
  }
}

module.exports = AIKnowledgeDecisionIncidentManager;