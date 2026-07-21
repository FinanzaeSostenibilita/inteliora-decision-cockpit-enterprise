/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeDiagnosticsManager
 *
 * Centralized Enterprise manager for Knowledge Layer diagnostics.
 * No AI inference, no retrieval, no embeddings, no RAG, no provider execution.
 */

export default class AIKnowledgeDiagnosticsManager {
  constructor({
    tenantId = "default",
    context = {},
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    governanceHook = null,
    complianceHook = null,
    securityHook = null,
    privacyHook = null,
    initialPolicies = [],
    initialRules = [],
    initialDomains = [],
    initialCategories = []
  } = {}) {
    this.tenantId = tenantId;
    this.context = Object.freeze({ ...context });
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;

    this.hooks = Object.freeze({
      governance: governanceHook,
      compliance: complianceHook,
      security: securityHook,
      privacy: privacyHook
    });

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.domains = new Map();
    this.categories = new Map();
    this.sessions = new Map();
    this.snapshots = new Map();

    this.version = 1;
    this.status = "initialized";

    initialPolicies.forEach((policy) => this.registerPolicy(policy));
    initialRules.forEach((rule) => this.registerRule(rule));
    initialDomains.forEach((domain) => this.registerDomain(domain));
    initialCategories.forEach((category) => this.registerCategory(category));

    this.emit("knowledge.diagnostics.initialized", this.buildSystemMetadata());
  }

  registerDiagnostic(definition) {
    const diagnostic = this.normalizeDiagnostic(definition);
    this.assertUnique(this.registry, diagnostic.id, "Diagnostic");

    this.runHooks("registerDiagnostic", diagnostic);
    this.registry.set(diagnostic.id, diagnostic);
    this.bumpVersion();

    this.emit("knowledge.diagnostics.registered", diagnostic);
    return diagnostic;
  }

  updateDiagnostic(id, patch = {}) {
    const current = this.requireDiagnostic(id);
    const updated = this.normalizeDiagnostic({
      ...current,
      ...patch,
      id,
      version: current.version + 1,
      updatedAt: this.now()
    });

    this.runHooks("updateDiagnostic", updated);
    this.registry.set(id, updated);
    this.bumpVersion();

    this.emit("knowledge.diagnostics.updated", updated);
    return updated;
  }

  unregisterDiagnostic(id) {
    const diagnostic = this.requireDiagnostic(id);

    this.runHooks("unregisterDiagnostic", diagnostic);
    this.registry.delete(id);
    this.bumpVersion();

    this.emit("knowledge.diagnostics.unregistered", diagnostic);
    return diagnostic;
  }

  getDiagnostic(id) {
    return this.registry.get(id) || null;
  }

  listDiagnostics(filter = {}) {
    return [...this.registry.values()].filter((item) => this.matchesFilter(item, filter));
  }

  registerPolicy(policy) {
    const normalized = this.normalizePolicy(policy);
    this.assertUnique(this.policies, normalized.id, "Diagnostics policy");

    this.policies.set(normalized.id, normalized);
    this.bumpVersion();

    this.emit("knowledge.diagnostics.policy.registered", normalized);
    return normalized;
  }

  registerRule(rule) {
    const normalized = this.normalizeRule(rule);
    this.assertUnique(this.rules, normalized.id, "Diagnostics rule");

    this.rules.set(normalized.id, normalized);
    this.bumpVersion();

    this.emit("knowledge.diagnostics.rule.registered", normalized);
    return normalized;
  }

  registerDomain(domain) {
    const normalized = this.normalizeDomain(domain);
    this.assertUnique(this.domains, normalized.id, "Diagnostics domain");

    this.domains.set(normalized.id, normalized);
    this.bumpVersion();

    this.emit("knowledge.diagnostics.domain.registered", normalized);
    return normalized;
  }

  registerCategory(category) {
    const normalized = this.normalizeCategory(category);
    this.assertUnique(this.categories, normalized.id, "Diagnostics category");

    this.categories.set(normalized.id, normalized);
    this.bumpVersion();

    this.emit("knowledge.diagnostics.category.registered", normalized);
    return normalized;
  }

  startSession({
    id = this.createId("diag-session"),
    scope = {},
    context = {},
    source = null,
    target = null,
    metadata = {}
  } = {}) {
    const session = Object.freeze({
      id,
      tenantId: this.tenantId,
      status: "active",
      scope: Object.freeze({ ...scope }),
      context: Object.freeze({ ...this.context, ...context }),
      source,
      target,
      metadata: Object.freeze({ ...metadata }),
      startedAt: this.now(),
      completedAt: null,
      timeline: Object.freeze([])
    });

    this.assertUnique(this.sessions, id, "Diagnostics session");
    this.runHooks("startSession", session);

    this.sessions.set(id, session);
    this.emit("knowledge.diagnostics.session.started", session);

    return session;
  }

  completeSession(id, completion = {}) {
    const current = this.requireSession(id);

    const session = Object.freeze({
      ...current,
      status: completion.status || "completed",
      completedAt: this.now(),
      metadata: Object.freeze({
        ...current.metadata,
        ...completion.metadata
      }),
      timeline: Object.freeze([
        ...current.timeline,
        this.createTimelineEvent("session.completed", completion)
      ])
    });

    this.runHooks("completeSession", session);
    this.sessions.set(id, session);
    this.emit("knowledge.diagnostics.session.completed", session);

    return session;
  }

  recordEvent(sessionId, event) {
    const session = this.requireSession(sessionId);
    const normalizedEvent = this.normalizeEvent(event);

    const updated = Object.freeze({
      ...session,
      timeline: Object.freeze([...session.timeline, normalizedEvent])
    });

    this.sessions.set(sessionId, updated);
    this.emit("knowledge.diagnostics.event.recorded", {
      sessionId,
      event: normalizedEvent
    });

    return normalizedEvent;
  }

  validateDiagnostic(id) {
    const diagnostic = this.requireDiagnostic(id);
    const issues = [];

    if (!this.domains.has(diagnostic.domain)) {
      issues.push(this.issue("domain.missing", "Diagnostic domain is not registered", "error"));
    }

    if (!this.categories.has(diagnostic.category)) {
      issues.push(this.issue("category.missing", "Diagnostic category is not registered", "error"));
    }

    diagnostic.ruleIds.forEach((ruleId) => {
      if (!this.rules.has(ruleId)) {
        issues.push(this.issue("rule.missing", `Rule '${ruleId}' is not registered`, "error"));
      }
    });

    diagnostic.policyIds.forEach((policyId) => {
      if (!this.policies.has(policyId)) {
        issues.push(this.issue("policy.missing", `Policy '${policyId}' is not registered`, "error"));
      }
    });

    return Object.freeze({
      diagnosticId: id,
      valid: issues.every((item) => item.level !== "error"),
      issues: Object.freeze(issues),
      validatedAt: this.now()
    });
  }

  buildReport(filter = {}) {
    const diagnostics = this.listDiagnostics(filter);
    const validations = diagnostics.map((item) => this.validateDiagnostic(item.id));

    return Object.freeze({
      tenantId: this.tenantId,
      generatedAt: this.now(),
      version: this.version,
      status: this.status,
      totalDiagnostics: diagnostics.length,
      totalPolicies: this.policies.size,
      totalRules: this.rules.size,
      totalDomains: this.domains.size,
      totalCategories: this.categories.size,
      totalSessions: this.sessions.size,
      diagnostics: Object.freeze(diagnostics),
      validations: Object.freeze(validations),
      statistics: this.getStatistics(diagnostics),
      trends: this.getTrends()
    });
  }

  getStatistics(diagnostics = [...this.registry.values()]) {
    const byLevel = {};
    const byDomain = {};
    const byCategory = {};
    const byStatus = {};

    diagnostics.forEach((item) => {
      byLevel[item.level] = (byLevel[item.level] || 0) + 1;
      byDomain[item.domain] = (byDomain[item.domain] || 0) + 1;
      byCategory[item.category] = (byCategory[item.category] || 0) + 1;
      byStatus[item.status] = (byStatus[item.status] || 0) + 1;
    });

    return Object.freeze({
      byLevel: Object.freeze(byLevel),
      byDomain: Object.freeze(byDomain),
      byCategory: Object.freeze(byCategory),
      byStatus: Object.freeze(byStatus)
    });
  }

  getTrends() {
    const sessions = [...this.sessions.values()];
    const timelineEvents = sessions.flatMap((session) => session.timeline);

    return Object.freeze({
      totalEvents: timelineEvents.length,
      activeSessions: sessions.filter((session) => session.status === "active").length,
      completedSessions: sessions.filter((session) => session.status === "completed").length,
      failedSessions: sessions.filter((session) => session.status === "failed").length,
      generatedAt: this.now()
    });
  }

  createSnapshot(label = "snapshot") {
    const snapshot = Object.freeze({
      id: this.createId("diag-snapshot"),
      label,
      tenantId: this.tenantId,
      version: this.version,
      createdAt: this.now(),
      payload: this.serialize()
    });

    this.snapshots.set(snapshot.id, snapshot);
    this.emit("knowledge.diagnostics.snapshot.created", snapshot);

    return snapshot;
  }

  restoreSnapshot(snapshotId) {
    const snapshot = this.snapshots.get(snapshotId);

    if (!snapshot) {
      throw new Error(`Diagnostics snapshot '${snapshotId}' not found`);
    }

    this.import(snapshot.payload);
    this.emit("knowledge.diagnostics.snapshot.restored", snapshot);

    return snapshot;
  }

  serialize() {
    return Object.freeze({
      tenantId: this.tenantId,
      context: this.context,
      version: this.version,
      status: this.status,
      diagnostics: [...this.registry.values()],
      policies: [...this.policies.values()],
      rules: [...this.rules.values()],
      domains: [...this.domains.values()],
      categories: [...this.categories.values()],
      sessions: [...this.sessions.values()],
      exportedAt: this.now()
    });
  }

  export() {
    return JSON.stringify(this.serialize(), null, 2);
  }

  import(payload) {
    const data = typeof payload === "string" ? JSON.parse(payload) : payload;

    this.registry = new Map((data.diagnostics || []).map((item) => [item.id, Object.freeze(item)]));
    this.policies = new Map((data.policies || []).map((item) => [item.id, Object.freeze(item)]));
    this.rules = new Map((data.rules || []).map((item) => [item.id, Object.freeze(item)]));
    this.domains = new Map((data.domains || []).map((item) => [item.id, Object.freeze(item)]));
    this.categories = new Map((data.categories || []).map((item) => [item.id, Object.freeze(item)]));
    this.sessions = new Map((data.sessions || []).map((item) => [item.id, Object.freeze(item)]));

    this.version = Number(data.version || this.version) + 1;
    this.status = data.status || "imported";

    this.emit("knowledge.diagnostics.imported", this.buildSystemMetadata());
    return this.serialize();
  }

  search(query = "") {
    const normalized = String(query).toLowerCase();

    return [...this.registry.values()].filter((item) => {
      const searchable = [
        item.id,
        item.name,
        item.description,
        item.domain,
        item.category,
        item.level,
        item.status,
        ...item.tags
      ].join(" ").toLowerCase();

      return searchable.includes(normalized);
    });
  }

  query(predicate) {
    if (typeof predicate !== "function") {
      throw new TypeError("Diagnostics query requires a predicate function");
    }

    return [...this.registry.values()].filter(predicate);
  }

  sdk() {
    return Object.freeze({
      register: this.registerDiagnostic.bind(this),
      update: this.updateDiagnostic.bind(this),
      remove: this.unregisterDiagnostic.bind(this),
      get: this.getDiagnostic.bind(this),
      list: this.listDiagnostics.bind(this),
      search: this.search.bind(this),
      query: this.query.bind(this),
      validate: this.validateDiagnostic.bind(this),
      report: this.buildReport.bind(this),
      snapshot: this.createSnapshot.bind(this),
      restore: this.restoreSnapshot.bind(this),
      export: this.export.bind(this),
      import: this.import.bind(this)
    });
  }

  normalizeDiagnostic(definition = {}) {
    this.requireObject(definition, "Diagnostic definition");

    const id = this.requireString(definition.id, "Diagnostic id");
    const now = this.now();

    return Object.freeze({
      id,
      tenantId: definition.tenantId || this.tenantId,
      name: this.requireString(definition.name, "Diagnostic name"),
      description: definition.description || "",
      domain: this.requireString(definition.domain, "Diagnostic domain"),
      category: this.requireString(definition.category, "Diagnostic category"),
      classification: definition.classification || "operational",
      taxonomy: Object.freeze({ ...(definition.taxonomy || {}) }),
      level: definition.level || "info",
      lifecycle: definition.lifecycle || "active",
      status: definition.status || "enabled",
      scope: Object.freeze({ ...(definition.scope || {}) }),
      context: Object.freeze({ ...(definition.context || {}) }),
      sources: Object.freeze([...(definition.sources || [])]),
      targets: Object.freeze([...(definition.targets || [])]),
      components: Object.freeze([...(definition.components || [])]),
      services: Object.freeze([...(definition.services || [])]),
      resources: Object.freeze([...(definition.resources || [])]),
      ruleIds: Object.freeze([...(definition.ruleIds || [])]),
      policyIds: Object.freeze([...(definition.policyIds || [])]),
      metadata: Object.freeze({ ...(definition.metadata || {}) }),
      healthMetadata: Object.freeze({ ...(definition.healthMetadata || {}) }),
      statusMetadata: Object.freeze({ ...(definition.statusMetadata || {}) }),
      errorMetadata: Object.freeze({ ...(definition.errorMetadata || {}) }),
      warningMetadata: Object.freeze({ ...(definition.warningMetadata || {}) }),
      failureMetadata: Object.freeze({ ...(definition.failureMetadata || {}) }),
      recoveryMetadata: Object.freeze({ ...(definition.recoveryMetadata || {}) }),
      resolutionMetadata: Object.freeze({ ...(definition.resolutionMetadata || {}) }),
      rootCauseMetadata: Object.freeze({ ...(definition.rootCauseMetadata || {}) }),
      incidentMetadata: Object.freeze({ ...(definition.incidentMetadata || {}) }),
      eventMetadata: Object.freeze({ ...(definition.eventMetadata || {}) }),
      timelineMetadata: Object.freeze({ ...(definition.timelineMetadata || {}) }),
      executionMetadata: Object.freeze({ ...(definition.executionMetadata || {}) }),
      trendMetadata: Object.freeze({ ...(definition.trendMetadata || {}) }),
      tags: Object.freeze([...(definition.tags || [])]),
      version: Number(definition.version || 1),
      createdAt: definition.createdAt || now,
      updatedAt: definition.updatedAt || now
    });
  }

  normalizePolicy(policy = {}) {
    this.requireObject(policy, "Diagnostics policy");

    return Object.freeze({
      id: this.requireString(policy.id, "Policy id"),
      name: this.requireString(policy.name, "Policy name"),
      status: policy.status || "enabled",
      scope: Object.freeze({ ...(policy.scope || {}) }),
      metadata: Object.freeze({ ...(policy.metadata || {}) }),
      version: Number(policy.version || 1),
      createdAt: policy.createdAt || this.now()
    });
  }

  normalizeRule(rule = {}) {
    this.requireObject(rule, "Diagnostics rule");

    return Object.freeze({
      id: this.requireString(rule.id, "Rule id"),
      name: this.requireString(rule.name, "Rule name"),
      level: rule.level || "info",
      status: rule.status || "enabled",
      scope: Object.freeze({ ...(rule.scope || {}) }),
      criteria: Object.freeze({ ...(rule.criteria || {}) }),
      metadata: Object.freeze({ ...(rule.metadata || {}) }),
      version: Number(rule.version || 1),
      createdAt: rule.createdAt || this.now()
    });
  }

  normalizeDomain(domain = {}) {
    this.requireObject(domain, "Diagnostics domain");

    return Object.freeze({
      id: this.requireString(domain.id, "Domain id"),
      name: this.requireString(domain.name, "Domain name"),
      description: domain.description || "",
      metadata: Object.freeze({ ...(domain.metadata || {}) }),
      createdAt: domain.createdAt || this.now()
    });
  }

  normalizeCategory(category = {}) {
    this.requireObject(category, "Diagnostics category");

    return Object.freeze({
      id: this.requireString(category.id, "Category id"),
      name: this.requireString(category.name, "Category name"),
      domain: category.domain || null,
      description: category.description || "",
      metadata: Object.freeze({ ...(category.metadata || {}) }),
      createdAt: category.createdAt || this.now()
    });
  }

  normalizeEvent(event = {}) {
    this.requireObject(event, "Diagnostics event");

    return Object.freeze({
      id: event.id || this.createId("diag-event"),
      type: this.requireString(event.type, "Event type"),
      level: event.level || "info",
      message: event.message || "",
      metadata: Object.freeze({ ...(event.metadata || {}) }),
      createdAt: event.createdAt || this.now()
    });
  }

  createTimelineEvent(type, metadata = {}) {
    return this.normalizeEvent({
      type,
      level: metadata.level || "info",
      message: metadata.message || "",
      metadata
    });
  }

  issue(code, message, level = "warning") {
    return Object.freeze({
      code,
      message,
      level,
      createdAt: this.now()
    });
  }

  matchesFilter(item, filter = {}) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(item[key]);
      return item[key] === value;
    });
  }

  requireDiagnostic(id) {
    const diagnostic = this.registry.get(id);

    if (!diagnostic) {
      throw new Error(`Diagnostic '${id}' not found`);
    }

    return diagnostic;
  }

  requireSession(id) {
    const session = this.sessions.get(id);

    if (!session) {
      throw new Error(`Diagnostics session '${id}' not found`);
    }

    return session;
  }

  requireObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object`);
    }
  }

  requireString(value, label) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new TypeError(`${label} must be a non-empty string`);
    }

    return value.trim();
  }

  assertUnique(map, id, label) {
    if (map.has(id)) {
      throw new Error(`${label} '${id}' already exists`);
    }
  }

  runHooks(action, payload) {
    Object.entries(this.hooks).forEach(([name, hook]) => {
      if (typeof hook === "function") {
        hook({
          action,
          payload,
          tenantId: this.tenantId,
          context: this.context,
          timestamp: this.now(),
          manager: "AIKnowledgeDiagnosticsManager",
          hook: name
        });
      }
    });
  }

  emit(type, payload) {
    const event = Object.freeze({
      type,
      tenantId: this.tenantId,
      payload,
      timestamp: this.now(),
      manager: "AIKnowledgeDiagnosticsManager"
    });

    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(type, event);
    }

    if (this.logger && typeof this.logger.debug === "function") {
      this.logger.debug(type, event);
    }

    return event;
  }

  buildSystemMetadata() {
    return Object.freeze({
      tenantId: this.tenantId,
      version: this.version,
      status: this.status,
      diagnostics: this.registry.size,
      policies: this.policies.size,
      rules: this.rules.size,
      domains: this.domains.size,
      categories: this.categories.size,
      sessions: this.sessions.size,
      generatedAt: this.now()
    });
  }

  bumpVersion() {
    this.version += 1;
    this.status = "active";
  }

  now() {
    return this.clock().toISOString();
  }

  createId(prefix) {
    return `${prefix}-${this.tenantId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}