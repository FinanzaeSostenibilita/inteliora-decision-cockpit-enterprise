// src/components/enterprise/scoring/core/ScoringEngineIncidentEngine.js

export default class ScoringEngineIncidentEngine {
  constructor(dependencies = {}) {
    this.auditEngine = dependencies.auditEngine || null;
    this.historyEngine = dependencies.historyEngine || null;
    this.telemetryEngine = dependencies.telemetryEngine || null;
    this.loggingEngine = dependencies.loggingEngine || null;
    this.monitoringEngine = dependencies.monitoringEngine || null;
    this.notificationEngine = dependencies.notificationEngine || null;
    this.dashboardEngine = dependencies.dashboardEngine || null;
    this.reportingEngine = dependencies.reportingEngine || null;
    this.governanceEngine = dependencies.governanceEngine || null;
    this.complianceEngine = dependencies.complianceEngine || null;

    this.definitions = new Map();
    this.templates = new Map();
    this.incidents = new Map();
    this.alertIncidentIndex = new Map();
    this.correlationIndex = new Map();
    this.extensions = new Map();

    this.allowedTransitions = new Map([
      ['created', ['triaged', 'acknowledged', 'suppressed', 'closed']],
      ['triaged', ['assigned', 'acknowledged', 'escalated', 'resolved']],
      ['assigned', ['acknowledged', 'escalated', 'resolved']],
      ['acknowledged', ['investigating', 'escalated', 'resolved']],
      ['investigating', ['mitigating', 'escalated', 'resolved']],
      ['mitigating', ['resolved', 'escalated']],
      ['escalated', ['investigating', 'mitigating', 'resolved']],
      ['resolved', ['closed', 'reopened']],
      ['reopened', ['triaged', 'assigned', 'acknowledged']],
      ['suppressed', ['reopened', 'closed']],
      ['closed', []]
    ]);
  }

  registerDefinition(definition) {
    const normalized = this.#normalizeDefinition(definition);
    this.definitions.set(normalized.id, normalized);
    this.#emitGovernance('incident.definition.registered', normalized);
    return normalized;
  }

  registerTemplate(template) {
    const normalized = this.#normalizeTemplate(template);
    this.templates.set(normalized.id, normalized);
    this.#emitGovernance('incident.template.registered', normalized);
    return normalized;
  }

  createIncident(payload) {
    const incident = this.#buildIncident(payload);
    this.incidents.set(incident.id, incident);

    for (const alertId of incident.alertIds) {
      this.alertIncidentIndex.set(alertId, incident.id);
    }

    this.#indexCorrelation(incident);
    this.#recordTimeline(incident.id, 'incident.created', incident);
    this.#publish('incident.created', incident);

    return structuredClone(incident);
  }

  convertAlertToIncident(alert, options = {}) {
    if (!alert || !alert.id) {
      throw new Error('Alert payload with id is required');
    }

    const existingIncidentId = this.alertIncidentIndex.get(alert.id);
    if (existingIncidentId && !options.forceNew) {
      return this.attachAlert(existingIncidentId, alert);
    }

    const incident = this.createIncident({
      title: options.title || alert.title || `Incident from alert ${alert.id}`,
      description: options.description || alert.description || '',
      severity: options.severity || alert.severity || 'medium',
      priority: options.priority || alert.priority || 'p3',
      category: options.category || alert.category || 'scoring',
      source: options.source || 'alerting-engine',
      alertIds: [alert.id],
      evidence: [this.#evidenceFromAlert(alert)],
      correlationKeys: options.correlationKeys || this.#deriveCorrelationKeys(alert),
      service: alert.service || options.service || null,
      businessImpact: options.businessImpact || null,
      metadata: { alert }
    });

    return incident;
  }

  attachAlert(incidentId, alert) {
    const incident = this.#getIncident(incidentId);

    if (!alert || !alert.id) {
      throw new Error('Alert payload with id is required');
    }

    if (!incident.alertIds.includes(alert.id)) {
      incident.alertIds.push(alert.id);
      incident.evidence.push(this.#evidenceFromAlert(alert));
      this.alertIncidentIndex.set(alert.id, incident.id);
      this.#recordTimeline(incident.id, 'incident.alert.attached', { alertId: alert.id });
      this.#publish('incident.alert.attached', incident);
    }

    return structuredClone(incident);
  }

  transition(incidentId, nextState, actor = 'system', reason = '') {
    const incident = this.#getIncident(incidentId);
    const allowed = this.allowedTransitions.get(incident.state) || [];

    if (!allowed.includes(nextState)) {
      throw new Error(`Invalid incident transition: ${incident.state} -> ${nextState}`);
    }

    const previousState = incident.state;
    incident.state = nextState;
    incident.updatedAt = this.#now();

    incident.timeline.push({
      type: 'incident.transition',
      actor,
      reason,
      previousState,
      nextState,
      timestamp: this.#now()
    });

    this.#publish('incident.transitioned', incident);
    return structuredClone(incident);
  }

  assign(incidentId, assignee, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    incident.assignment = {
      assignee,
      assignedBy: actor,
      assignedAt: this.#now()
    };
    incident.owner = assignee;
    incident.updatedAt = this.#now();

    this.#recordTimeline(incident.id, 'incident.assigned', incident.assignment);
    this.#publish('incident.assigned', incident);

    return structuredClone(incident);
  }

  acknowledge(incidentId, actor = 'system', note = '') {
    const incident = this.#getIncident(incidentId);
    incident.acknowledgement = {
      acknowledgedBy: actor,
      acknowledgedAt: this.#now(),
      note
    };

    if (incident.state !== 'acknowledged') {
      this.transition(incidentId, 'acknowledged', actor, note);
    }

    return structuredClone(incident);
  }

  escalate(incidentId, policy = {}, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    const escalation = {
      policyId: policy.id || 'default',
      level: policy.level || 1,
      targets: Array.isArray(policy.targets) ? policy.targets : [],
      escalatedBy: actor,
      escalatedAt: this.#now()
    };

    incident.escalations.push(escalation);
    incident.updatedAt = this.#now();

    if (incident.state !== 'escalated') {
      this.transition(incidentId, 'escalated', actor, 'Escalation policy triggered');
    }

    this.#publish('incident.escalated', incident);
    return structuredClone(incident);
  }

  resolve(incidentId, resolution, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    incident.resolution = {
      summary: resolution.summary,
      rootCause: resolution.rootCause || null,
      correctiveActions: resolution.correctiveActions || [],
      resolvedBy: actor,
      resolvedAt: this.#now()
    };

    return this.transition(incidentId, 'resolved', actor, resolution.summary);
  }

  close(incidentId, closure = {}, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    incident.closure = {
      closedBy: actor,
      closedAt: this.#now(),
      reason: closure.reason || 'closed',
      postmortemRequired: Boolean(closure.postmortemRequired),
      postmortem: closure.postmortem || null
    };

    return this.transition(incidentId, 'closed', actor, closure.reason || 'closed');
  }

  addComment(incidentId, comment, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    const entry = {
      id: this.#id('comment'),
      actor,
      body: String(comment),
      createdAt: this.#now()
    };

    incident.comments.push(entry);
    incident.timeline.push({ type: 'incident.comment.added', ...entry });
    incident.updatedAt = this.#now();

    this.#publish('incident.comment.added', incident);
    return structuredClone(entry);
  }

  addTask(incidentId, task, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    const entry = {
      id: this.#id('task'),
      title: task.title,
      description: task.description || '',
      status: task.status || 'open',
      assignee: task.assignee || null,
      createdBy: actor,
      createdAt: this.#now(),
      dueAt: task.dueAt || null
    };

    incident.tasks.push(entry);
    incident.updatedAt = this.#now();

    this.#recordTimeline(incident.id, 'incident.task.added', entry);
    return structuredClone(entry);
  }

  addEvidence(incidentId, evidence, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    const entry = {
      id: this.#id('evidence'),
      type: evidence.type || 'generic',
      source: evidence.source || 'manual',
      payload: evidence.payload || evidence,
      addedBy: actor,
      addedAt: this.#now()
    };

    incident.evidence.push(entry);
    incident.updatedAt = this.#now();

    this.#recordTimeline(incident.id, 'incident.evidence.added', entry);
    return structuredClone(entry);
  }

  correlateIncident(incidentId) {
    const incident = this.#getIncident(incidentId);
    const matches = new Set();

    for (const key of incident.correlationKeys) {
      const linked = this.correlationIndex.get(key) || new Set();
      for (const candidate of linked) {
        if (candidate !== incidentId) matches.add(candidate);
      }
    }

    incident.linkedIncidents = [...new Set([...incident.linkedIncidents, ...matches])];
    incident.updatedAt = this.#now();

    return structuredClone({
      incidentId,
      correlatedIncidentIds: [...matches]
    });
  }

  suppress(incidentId, reason, actor = 'system') {
    const incident = this.#getIncident(incidentId);
    incident.suppression = {
      suppressedBy: actor,
      reason,
      suppressedAt: this.#now()
    };

    return this.transition(incidentId, 'suppressed', actor, reason);
  }

  getIncident(incidentId) {
    return structuredClone(this.#getIncident(incidentId));
  }

  listIncidents(filter = {}) {
    return [...this.incidents.values()]
      .filter((incident) => this.#matchesFilter(incident, filter))
      .map((incident) => structuredClone(incident));
  }

  getMetrics() {
    const incidents = [...this.incidents.values()];
    const byState = this.#groupCount(incidents, 'state');
    const bySeverity = this.#groupCount(incidents, 'severity');
    const byPriority = this.#groupCount(incidents, 'priority');

    return {
      total: incidents.length,
      open: incidents.filter((item) => !['resolved', 'closed', 'suppressed'].includes(item.state)).length,
      resolved: incidents.filter((item) => item.state === 'resolved').length,
      closed: incidents.filter((item) => item.state === 'closed').length,
      byState,
      bySeverity,
      byPriority,
      generatedAt: this.#now()
    };
  }

  registerExtension(name, extension) {
    if (!name || typeof extension !== 'object') {
      throw new Error('Extension name and implementation are required');
    }

    this.extensions.set(name, Object.freeze({ ...extension }));
    return { name, registered: true };
  }

  executeExtension(name, context) {
    const extension = this.extensions.get(name);

    if (!extension || typeof extension.execute !== 'function') {
      throw new Error(`Incident extension not found: ${name}`);
    }

    return extension.execute({
      context: structuredClone(context),
      engine: this.#extensionApi()
    });
  }

  #buildIncident(payload) {
    const now = this.#now();
    const template = payload.templateId ? this.templates.get(payload.templateId) : null;

    return {
      id: payload.id || this.#id('incident'),
      title: payload.title || template?.title,
      description: payload.description || template?.description || '',
      definitionId: payload.definitionId || template?.definitionId || null,
      templateId: payload.templateId || null,
      state: 'created',
      severity: payload.severity || template?.severity || 'medium',
      priority: payload.priority || template?.priority || 'p3',
      category: payload.category || template?.category || 'scoring',
      source: payload.source || 'scoring-engine',
      service: payload.service || null,
      owner: payload.owner || null,
      assignment: null,
      responders: payload.responders || template?.responders || [],
      teams: payload.teams || template?.teams || [],
      escalationPolicy: payload.escalationPolicy || template?.escalationPolicy || null,
      alertIds: [...new Set(payload.alertIds || [])],
      correlationKeys: [...new Set(payload.correlationKeys || [])],
      linkedIncidents: [],
      evidence: payload.evidence || [],
      artifacts: payload.artifacts || [],
      attachments: payload.attachments || [],
      comments: [],
      notes: payload.notes || [],
      tasks: [],
      approvals: [],
      timeline: [],
      acknowledgement: null,
      resolution: null,
      closure: null,
      suppression: null,
      sla: payload.sla || template?.sla || null,
      slo: payload.slo || template?.slo || null,
      kpis: payload.kpis || {},
      analytics: {},
      businessImpact: payload.businessImpact || null,
      dependencyImpact: payload.dependencyImpact || null,
      serviceMapping: payload.serviceMapping || null,
      rootCauseReadiness: Boolean(payload.rootCauseReadiness),
      impactAnalysisReadiness: Boolean(payload.impactAnalysisReadiness),
      metadata: payload.metadata || {},
      createdAt: now,
      updatedAt: now
    };
  }

  #normalizeDefinition(definition) {
    if (!definition || !definition.id || !definition.name) {
      throw new Error('Incident definition requires id and name');
    }

    return Object.freeze({
      id: definition.id,
      name: definition.name,
      description: definition.description || '',
      category: definition.category || 'scoring',
      severityModel: definition.severityModel || {},
      priorityModel: definition.priorityModel || {},
      lifecycle: definition.lifecycle || [...this.allowedTransitions.keys()],
      governance: definition.governance || {},
      compliance: definition.compliance || {},
      createdAt: definition.createdAt || this.#now()
    });
  }

  #normalizeTemplate(template) {
    if (!template || !template.id || !template.title) {
      throw new Error('Incident template requires id and title');
    }

    return Object.freeze({
      id: template.id,
      title: template.title,
      description: template.description || '',
      definitionId: template.definitionId || null,
      severity: template.severity || 'medium',
      priority: template.priority || 'p3',
      category: template.category || 'scoring',
      responders: template.responders || [],
      teams: template.teams || [],
      escalationPolicy: template.escalationPolicy || null,
      playbook: template.playbook || null,
      runbook: template.runbook || null,
      sla: template.sla || null,
      slo: template.slo || null,
      metadata: template.metadata || {},
      createdAt: template.createdAt || this.#now()
    });
  }

  #getIncident(incidentId) {
    const incident = this.incidents.get(incidentId);
    if (!incident) {
      throw new Error(`Incident not found: ${incidentId}`);
    }
    return incident;
  }

  #recordTimeline(incidentId, type, payload) {
    const incident = this.#getIncident(incidentId);
    incident.timeline.push({
      id: this.#id('timeline'),
      type,
      payload,
      timestamp: this.#now()
    });
    incident.updatedAt = this.#now();
  }

  #indexCorrelation(incident) {
    for (const key of incident.correlationKeys) {
      if (!this.correlationIndex.has(key)) {
        this.correlationIndex.set(key, new Set());
      }
      this.correlationIndex.get(key).add(incident.id);
    }
  }

  #deriveCorrelationKeys(alert) {
    return [
      alert.engineId,
      alert.scoringModelId,
      alert.service,
      alert.category,
      alert.entityId
    ].filter(Boolean);
  }

  #evidenceFromAlert(alert) {
    return {
      id: this.#id('evidence'),
      type: 'alert',
      source: 'alerting-engine',
      payload: alert,
      addedBy: 'system',
      addedAt: this.#now()
    };
  }

  #matchesFilter(incident, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (Array.isArray(value)) return value.includes(incident[key]);
      return incident[key] === value;
    });
  }

  #groupCount(items, key) {
    return items.reduce((acc, item) => {
      acc[item[key]] = (acc[item[key]] || 0) + 1;
      return acc;
    }, {});
  }

  #publish(eventName, payload) {
    this.#safeCall(this.loggingEngine, 'log', eventName, payload);
    this.#safeCall(this.telemetryEngine, 'track', eventName, payload);
    this.#safeCall(this.monitoringEngine, 'record', eventName, payload);
    this.#safeCall(this.notificationEngine, 'notify', eventName, payload);
    this.#safeCall(this.dashboardEngine, 'refresh', eventName, payload);
    this.#safeCall(this.reportingEngine, 'collect', eventName, payload);
    this.#safeCall(this.historyEngine, 'append', eventName, payload);
    this.#safeCall(this.auditEngine, 'record', eventName, payload);
  }

  #emitGovernance(eventName, payload) {
    this.#safeCall(this.governanceEngine, 'record', eventName, payload);
    this.#safeCall(this.complianceEngine, 'validate', eventName, payload);
    this.#safeCall(this.auditEngine, 'record', eventName, payload);
  }

  #safeCall(target, method, ...args) {
    if (target && typeof target[method] === 'function') {
      target[method](...args);
    }
  }

  #extensionApi() {
    return Object.freeze({
      getIncident: this.getIncident.bind(this),
      listIncidents: this.listIncidents.bind(this),
      addEvidence: this.addEvidence.bind(this),
      addTask: this.addTask.bind(this),
      transition: this.transition.bind(this),
      escalate: this.escalate.bind(this),
      resolve: this.resolve.bind(this),
      close: this.close.bind(this),
      getMetrics: this.getMetrics.bind(this)
    });
  }

  #id(prefix) {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  #now() {
    return new Date().toISOString();
  }
}