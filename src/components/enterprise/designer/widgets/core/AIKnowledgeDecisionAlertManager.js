/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionAlertManager.js
 *
 * Scope:
 * Technical alert management after AIKnowledgeDecisionNotificationManager.
 *
 * Exclusions:
 * - No AI / LLM / Prompt / RAG / Embedding / Vector DB / NLP / Semantic Search
 * - No primary scoring / ranking / selection
 * - No business logic
 * - No modification of decision outputs, workflow, delivery, publication,
 *   distribution or notification records
 */

export class AIKnowledgeDecisionAlertManager {
  constructor({
    registry,
    config = {},
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    logger,
    clock = () => new Date(),
    idGenerator = () => crypto.randomUUID(),
  } = {}) {
    if (!registry) throw new Error('AIKnowledgeDecisionAlertManager requires registry');

    this.registry = registry;
    this.config = Object.freeze({
      component: 'AIKnowledgeDecisionAlertManager',
      version: '1.0.0',
      defaultSeverity: 'technical-info',
      allowedSeverities: [
        'technical-info',
        'technical-low',
        'technical-medium',
        'technical-high',
        'technical-critical',
      ],
      allowedStates: [
        'created',
        'triggered',
        'suppressed',
        'escalated',
        'acknowledged',
        'resolved',
        'archived',
      ],
      immutable: true,
      ...config,
    });

    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.alertRecords = new Map();
    this.history = new Map();
    this.metrics = {
      created: 0,
      triggered: 0,
      suppressed: 0,
      escalated: 0,
      acknowledged: 0,
      resolved: 0,
      archived: 0,
      failed: 0,
    };

    Object.freeze(this.metrics);
  }

  createAlert({
    tenantId,
    notificationReference,
    alertContext = {},
    alertProfile = {},
    alertPolicy = {},
    alertRule = {},
    category = 'technical-notification-state',
    severity,
    trigger = {},
    metadata = {},
  }) {
    this.#assertTenant(tenantId);
    this.#assertNotificationReference(notificationReference);

    const now = this.clock().toISOString();
    const alertId = this.idGenerator();
    const technicalSeverity = severity || this.config.defaultSeverity;

    this.#assertSeverity(technicalSeverity);

    const record = Object.freeze({
      id: alertId,
      tenantId,
      notificationReference: Object.freeze({ ...notificationReference }),
      context: Object.freeze({ ...alertContext }),
      profile: Object.freeze({ ...alertProfile }),
      policy: Object.freeze({ ...alertPolicy }),
      rule: Object.freeze({ ...alertRule }),
      category,
      severity: technicalSeverity,
      trigger: Object.freeze({ ...trigger }),
      state: 'created',
      metadata: Object.freeze({
        ...metadata,
        createdAt: now,
        updatedAt: now,
        component: this.config.component,
        version: this.config.version,
      }),
      acknowledgements: Object.freeze([]),
      suppressions: Object.freeze([]),
      escalations: Object.freeze([]),
      resolutions: Object.freeze([]),
    });

    this.alertRecords.set(alertId, record);
    this.#appendHistory(alertId, 'created', record);
    this.#emit('ai.knowledge.decision.alert.created', record);
    this.#runHooks('created', record);

    this.metrics = Object.freeze({
      ...this.metrics,
      created: this.metrics.created + 1,
    });

    return record;
  }

  triggerAlert(alertId, triggerMetadata = {}) {
    return this.#transition(alertId, 'triggered', {
      triggerMetadata,
      metric: 'triggered',
      event: 'ai.knowledge.decision.alert.triggered',
    });
  }

  suppressAlert(alertId, suppression = {}) {
    const record = this.#getAlert(alertId);
    const now = this.clock().toISOString();

    const next = Object.freeze({
      ...record,
      state: 'suppressed',
      suppressions: Object.freeze([
        ...record.suppressions,
        Object.freeze({
          id: this.idGenerator(),
          ...suppression,
          suppressedAt: now,
        }),
      ]),
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: now,
      }),
    });

    return this.#commit(alertId, next, 'suppressed', 'ai.knowledge.decision.alert.suppressed');
  }

  escalateAlert(alertId, escalation = {}) {
    const record = this.#getAlert(alertId);
    const now = this.clock().toISOString();

    const next = Object.freeze({
      ...record,
      state: 'escalated',
      escalations: Object.freeze([
        ...record.escalations,
        Object.freeze({
          id: this.idGenerator(),
          ...escalation,
          escalatedAt: now,
        }),
      ]),
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: now,
      }),
    });

    return this.#commit(alertId, next, 'escalated', 'ai.knowledge.decision.alert.escalated');
  }

  acknowledgeAlert(alertId, acknowledgement = {}) {
    const record = this.#getAlert(alertId);
    const now = this.clock().toISOString();

    const next = Object.freeze({
      ...record,
      state: 'acknowledged',
      acknowledgements: Object.freeze([
        ...record.acknowledgements,
        Object.freeze({
          id: this.idGenerator(),
          ...acknowledgement,
          acknowledgedAt: now,
        }),
      ]),
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: now,
      }),
    });

    return this.#commit(alertId, next, 'acknowledged', 'ai.knowledge.decision.alert.acknowledged');
  }

  resolveAlert(alertId, resolution = {}) {
    const record = this.#getAlert(alertId);
    const now = this.clock().toISOString();

    const next = Object.freeze({
      ...record,
      state: 'resolved',
      resolutions: Object.freeze([
        ...record.resolutions,
        Object.freeze({
          id: this.idGenerator(),
          ...resolution,
          resolvedAt: now,
        }),
      ]),
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: now,
      }),
    });

    return this.#commit(alertId, next, 'resolved', 'ai.knowledge.decision.alert.resolved');
  }

  archiveAlert(alertId, archiveMetadata = {}) {
    return this.#transition(alertId, 'archived', {
      archiveMetadata,
      metric: 'archived',
      event: 'ai.knowledge.decision.alert.archived',
    });
  }

  getAlert(alertId) {
    return this.#getAlert(alertId);
  }

  listAlerts({ tenantId, state, severity, category } = {}) {
    return [...this.alertRecords.values()].filter((record) => {
      if (tenantId && record.tenantId !== tenantId) return false;
      if (state && record.state !== state) return false;
      if (severity && record.severity !== severity) return false;
      if (category && record.category !== category) return false;
      return true;
    });
  }

  getAlertHistory(alertId) {
    return Object.freeze([...(this.history.get(alertId) || [])]);
  }

  getMetrics() {
    return Object.freeze({ ...this.metrics });
  }

  serialize() {
    return Object.freeze({
      component: this.config.component,
      version: this.config.version,
      alerts: [...this.alertRecords.values()],
      history: [...this.history.entries()],
      metrics: this.getMetrics(),
    });
  }

  #transition(alertId, nextState, { event, metric, ...metadata }) {
    const record = this.#getAlert(alertId);
    const now = this.clock().toISOString();

    const next = Object.freeze({
      ...record,
      state: nextState,
      metadata: Object.freeze({
        ...record.metadata,
        ...metadata,
        updatedAt: now,
      }),
    });

    return this.#commit(alertId, next, metric || nextState, event);
  }

  #commit(alertId, record, metric, event) {
    this.#assertState(record.state);

    this.alertRecords.set(alertId, record);
    this.#appendHistory(alertId, record.state, record);
    this.#emit(event, record);
    this.#runHooks(record.state, record);

    this.metrics = Object.freeze({
      ...this.metrics,
      [metric]: (this.metrics[metric] || 0) + 1,
    });

    return record;
  }

  #getAlert(alertId) {
    const record = this.alertRecords.get(alertId);
    if (!record) throw new Error(`Alert record not found: ${alertId}`);
    return record;
  }

  #appendHistory(alertId, action, snapshot) {
    const entry = Object.freeze({
      id: this.idGenerator(),
      action,
      timestamp: this.clock().toISOString(),
      snapshot,
    });

    const current = this.history.get(alertId) || [];
    this.history.set(alertId, Object.freeze([...current, entry]));
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, Object.freeze(payload));
    }

    if (this.logger?.info) {
      this.logger.info(eventName, {
        alertId: payload.id,
        tenantId: payload.tenantId,
        state: payload.state,
        severity: payload.severity,
      });
    }
  }

  #runHooks(action, record) {
    const hookPayload = Object.freeze({
      action,
      component: this.config.component,
      record,
    });

    this.auditHook?.(hookPayload);
    this.governanceHook?.(hookPayload);
    this.complianceHook?.(hookPayload);
    this.securityHook?.(hookPayload);
    this.privacyHook?.(hookPayload);
  }

  #assertTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('tenantId is required');
    }
  }

  #assertNotificationReference(notificationReference) {
    if (!notificationReference || !notificationReference.notificationId) {
      throw new Error('notificationReference.notificationId is required');
    }
  }

  #assertSeverity(severity) {
    if (!this.config.allowedSeverities.includes(severity)) {
      throw new Error(`Unsupported alert severity: ${severity}`);
    }
  }

  #assertState(state) {
    if (!this.config.allowedStates.includes(state)) {
      throw new Error(`Unsupported alert state: ${state}`);
    }
  }
}

export default AIKnowledgeDecisionAlertManager;