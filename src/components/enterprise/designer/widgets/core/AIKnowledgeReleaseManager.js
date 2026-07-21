'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeReleaseManager
 *
 * Centralized Enterprise manager for Knowledge Layer Release Metadata.
 * No AI, no LLM, no retrieval, no deployment, no remediation, no business logic.
 */

class AIKnowledgeReleaseManager {
  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    policies = {},
    hooks = {},
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    idGenerator = null
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });
    this.policies = Object.freeze({ ...policies });
    this.hooks = Object.freeze({ ...hooks });
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator || (() => `kl-release-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

    this.registry = new Map();
    this.history = new Map();
    this.sessions = new Map();
    this.catalog = new Map();
    this.metrics = {
      created: 0,
      updated: 0,
      approved: 0,
      rejected: 0,
      archived: 0,
      exported: 0,
      imported: 0,
      validationFailures: 0
    };

    Object.freeze(this.executionContext);
    Object.freeze(this.decisionContext);
  }

  createRelease(metadata = {}) {
    const now = this._now();
    const release = this._normalizeRelease({
      id: metadata.id || this.idGenerator(),
      tenantId: metadata.tenantId || this.tenantId,
      name: metadata.name,
      description: metadata.description || '',
      type: metadata.type || 'standard',
      category: metadata.category || 'knowledge-layer',
      domain: metadata.domain || 'ai-knowledge-layer',
      classification: metadata.classification || 'internal',
      taxonomy: metadata.taxonomy || [],
      scope: metadata.scope || {},
      context: metadata.context || {},
      status: metadata.status || 'draft',
      lifecycle: metadata.lifecycle || 'created',
      version: metadata.version || '0.1.0',
      semanticVersion: this._parseSemVer(metadata.version || '0.1.0'),
      package: metadata.package || {},
      artifacts: metadata.artifacts || [],
      formats: metadata.formats || [],
      source: metadata.source || {},
      target: metadata.target || {},
      dependencies: metadata.dependencies || [],
      relationships: metadata.relationships || [],
      compatibility: metadata.compatibility || {},
      impact: metadata.impact || {},
      risk: metadata.risk || {},
      policies: metadata.policies || {},
      rules: metadata.rules || [],
      scheduling: metadata.scheduling || {},
      windows: metadata.windows || [],
      freeze: metadata.freeze || {},
      calendar: metadata.calendar || {},
      ownership: metadata.ownership || {},
      assignment: metadata.assignment || {},
      approvals: metadata.approvals || [],
      reviews: metadata.reviews || [],
      validation: metadata.validation || {},
      verification: metadata.verification || {},
      consistency: metadata.consistency || {},
      integrity: metadata.integrity || {},
      monitoring: metadata.monitoring || {},
      audit: metadata.audit || {},
      createdAt: now,
      updatedAt: now,
      createdBy: metadata.createdBy || this.executionContext.actor || 'system',
      updatedBy: metadata.updatedBy || this.executionContext.actor || 'system'
    });

    this._validateRelease(release);
    this._assertUnique(release.id);

    this.registry.set(release.id, Object.freeze(release));
    this.history.set(release.id, [this._historyEntry('created', release)]);
    this.catalog.set(release.id, this._catalogEntry(release));

    this.metrics.created += 1;
    this._emit('release.created', release);

    return release;
  }

  updateRelease(id, patch = {}) {
    const current = this._get(id);
    const updated = this._normalizeRelease({
      ...current,
      ...patch,
      id: current.id,
      tenantId: current.tenantId,
      updatedAt: this._now(),
      updatedBy: patch.updatedBy || this.executionContext.actor || 'system',
      semanticVersion: patch.version ? this._parseSemVer(patch.version) : current.semanticVersion
    });

    this._validateRelease(updated);

    this.registry.set(id, Object.freeze(updated));
    this._appendHistory(id, 'updated', updated, patch);
    this.catalog.set(id, this._catalogEntry(updated));

    this.metrics.updated += 1;
    this._emit('release.updated', updated);

    return updated;
  }

  approveRelease(id, approval = {}) {
    const release = this._get(id);
    const approvals = [
      ...release.approvals,
      {
        id: approval.id || this.idGenerator(),
        status: 'approved',
        approver: approval.approver || this.executionContext.actor || 'system',
        role: approval.role || 'release-approver',
        comment: approval.comment || '',
        approvedAt: this._now()
      }
    ];

    const updated = this.updateRelease(id, {
      approvals,
      status: 'approved',
      lifecycle: 'approved'
    });

    this.metrics.approved += 1;
    this._emit('release.approved', updated);

    return updated;
  }

  rejectRelease(id, rejection = {}) {
    const release = this._get(id);
    const reviews = [
      ...release.reviews,
      {
        id: rejection.id || this.idGenerator(),
        status: 'rejected',
        reviewer: rejection.reviewer || this.executionContext.actor || 'system',
        reason: rejection.reason || 'Release rejected',
        reviewedAt: this._now()
      }
    ];

    const updated = this.updateRelease(id, {
      reviews,
      status: 'rejected',
      lifecycle: 'rejected'
    });

    this.metrics.rejected += 1;
    this._emit('release.rejected', updated);

    return updated;
  }

  archiveRelease(id, reason = 'Release archived') {
    const updated = this.updateRelease(id, {
      status: 'archived',
      lifecycle: 'archived',
      audit: {
        ...this._get(id).audit,
        archivedAt: this._now(),
        archiveReason: reason
      }
    });

    this.metrics.archived += 1;
    this._emit('release.archived', updated);

    return updated;
  }

  getRelease(id) {
    return this._clone(this._get(id));
  }

  hasRelease(id) {
    return this.registry.has(id);
  }

  listReleases(filter = {}) {
    return Array.from(this.registry.values())
      .filter((release) => this._matches(release, filter))
      .map((release) => this._clone(release));
  }

  queryReleases(predicate) {
    if (typeof predicate !== 'function') {
      throw new TypeError('queryReleases requires a predicate function');
    }

    return Array.from(this.registry.values())
      .filter(predicate)
      .map((release) => this._clone(release));
  }

  searchReleases(text = '') {
    const needle = String(text).toLowerCase();

    return this.listReleases().filter((release) => {
      return [
        release.id,
        release.name,
        release.description,
        release.type,
        release.category,
        release.domain,
        release.classification,
        release.version,
        release.status
      ].some((value) => String(value || '').toLowerCase().includes(needle));
    });
  }

  createSession(releaseId, metadata = {}) {
    const release = this._get(releaseId);
    const session = Object.freeze({
      id: metadata.id || this.idGenerator(),
      releaseId,
      tenantId: release.tenantId,
      status: metadata.status || 'open',
      ordering: metadata.ordering || [],
      serialization: metadata.serialization || {},
      context: metadata.context || {},
      openedAt: this._now(),
      openedBy: metadata.openedBy || this.executionContext.actor || 'system'
    });

    this.sessions.set(session.id, session);
    this._emit('release.session.created', session);

    return this._clone(session);
  }

  closeSession(sessionId, metadata = {}) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Release session not found: ${sessionId}`);
    }

    const closed = Object.freeze({
      ...session,
      status: metadata.status || 'closed',
      closedAt: this._now(),
      closedBy: metadata.closedBy || this.executionContext.actor || 'system',
      closureMetadata: metadata
    });

    this.sessions.set(sessionId, closed);
    this._emit('release.session.closed', closed);

    return this._clone(closed);
  }

  validateRelease(id) {
    const release = this._get(id);
    const result = {
      releaseId: id,
      valid: true,
      errors: [],
      checkedAt: this._now()
    };

    try {
      this._validateRelease(release);
    } catch (error) {
      result.valid = false;
      result.errors.push(error.message);
      this.metrics.validationFailures += 1;
    }

    this._emit('release.validated', result);

    return result;
  }

  verifyCompatibility(id, target = {}) {
    const release = this._get(id);
    const result = {
      releaseId: id,
      target,
      compatible: true,
      reasons: [],
      checkedAt: this._now()
    };

    if (target.minVersion && this._compareSemVer(release.version, target.minVersion) < 0) {
      result.compatible = false;
      result.reasons.push(`Release version ${release.version} is lower than required ${target.minVersion}`);
    }

    if (target.maxVersion && this._compareSemVer(release.version, target.maxVersion) > 0) {
      result.compatible = false;
      result.reasons.push(`Release version ${release.version} is higher than allowed ${target.maxVersion}`);
    }

    this._emit('release.compatibility.checked', result);

    return result;
  }

  exportRelease(id) {
    const release = this._get(id);
    const payload = {
      schema: 'inteliora.ai-knowledge.release.v1',
      exportedAt: this._now(),
      tenantId: release.tenantId,
      release: this._clone(release),
      history: this.getHistory(id)
    };

    this.metrics.exported += 1;
    this._emit('release.exported', payload);

    return JSON.stringify(payload);
  }

  importRelease(serialized) {
    const payload = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;

    if (!payload || payload.schema !== 'inteliora.ai-knowledge.release.v1' || !payload.release) {
      throw new Error('Invalid release import payload');
    }

    const release = this._normalizeRelease({
      ...payload.release,
      importedAt: this._now(),
      updatedAt: this._now()
    });

    this._validateRelease(release);

    this.registry.set(release.id, Object.freeze(release));
    this.history.set(release.id, payload.history || [this._historyEntry('imported', release)]);
    this.catalog.set(release.id, this._catalogEntry(release));

    this.metrics.imported += 1;
    this._emit('release.imported', release);

    return this._clone(release);
  }

  getHistory(id) {
    this._get(id);
    return this._clone(this.history.get(id) || []);
  }

  getCatalog() {
    return Array.from(this.catalog.values()).map((entry) => this._clone(entry));
  }

  getInventory() {
    return {
      tenantId: this.tenantId,
      total: this.registry.size,
      byStatus: this._groupBy('status'),
      byType: this._groupBy('type'),
      byCategory: this._groupBy('category'),
      byDomain: this._groupBy('domain'),
      generatedAt: this._now()
    };
  }

  getMetrics() {
    return {
      ...this.metrics,
      registrySize: this.registry.size,
      sessions: this.sessions.size,
      generatedAt: this._now()
    };
  }

  getReport() {
    return {
      inventory: this.getInventory(),
      metrics: this.getMetrics(),
      trends: this.getTrends(),
      generatedAt: this._now()
    };
  }

  getTrends() {
    const releases = Array.from(this.registry.values());

    return {
      totalReleases: releases.length,
      approvedRatio: this._ratio(releases, 'status', 'approved'),
      rejectedRatio: this._ratio(releases, 'status', 'rejected'),
      archivedRatio: this._ratio(releases, 'status', 'archived'),
      latestUpdatedAt: releases
        .map((release) => release.updatedAt)
        .sort()
        .reverse()[0] || null
    };
  }

  serialize() {
    return JSON.stringify({
      schema: 'inteliora.ai-knowledge.release-manager.v1',
      tenantId: this.tenantId,
      registry: Array.from(this.registry.values()),
      history: Array.from(this.history.entries()),
      sessions: Array.from(this.sessions.values()),
      metrics: this.metrics,
      serializedAt: this._now()
    });
  }

  static deserialize(serialized, dependencies = {}) {
    const payload = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;

    if (!payload || payload.schema !== 'inteliora.ai-knowledge.release-manager.v1') {
      throw new Error('Invalid release manager serialization payload');
    }

    const manager = new AIKnowledgeReleaseManager({
      ...dependencies,
      tenantId: payload.tenantId
    });

    payload.registry.forEach((release) => {
      manager.registry.set(release.id, Object.freeze(release));
      manager.catalog.set(release.id, manager._catalogEntry(release));
    });

    payload.history.forEach(([id, entries]) => {
      manager.history.set(id, entries);
    });

    payload.sessions.forEach((session) => {
      manager.sessions.set(session.id, Object.freeze(session));
    });

    manager.metrics = { ...manager.metrics, ...payload.metrics };

    return manager;
  }

  _normalizeRelease(release) {
    return {
      ...release,
      taxonomy: Array.isArray(release.taxonomy) ? release.taxonomy : [],
      artifacts: Array.isArray(release.artifacts) ? release.artifacts : [],
      formats: Array.isArray(release.formats) ? release.formats : [],
      dependencies: Array.isArray(release.dependencies) ? release.dependencies : [],
      relationships: Array.isArray(release.relationships) ? release.relationships : [],
      rules: Array.isArray(release.rules) ? release.rules : [],
      windows: Array.isArray(release.windows) ? release.windows : [],
      approvals: Array.isArray(release.approvals) ? release.approvals : [],
      reviews: Array.isArray(release.reviews) ? release.reviews : []
    };
  }

  _validateRelease(release) {
    const required = ['id', 'tenantId', 'name', 'type', 'category', 'domain', 'status', 'version'];

    for (const field of required) {
      if (!release[field]) {
        throw new Error(`Invalid release metadata: missing ${field}`);
      }
    }

    if (!this._isValidSemVer(release.version)) {
      throw new Error(`Invalid semantic version: ${release.version}`);
    }

    if (!['draft', 'scheduled', 'approved', 'rejected', 'frozen', 'archived'].includes(release.status)) {
      throw new Error(`Invalid release status: ${release.status}`);
    }

    return true;
  }

  _assertUnique(id) {
    if (this.registry.has(id)) {
      throw new Error(`Release already exists: ${id}`);
    }
  }

  _get(id) {
    const release = this.registry.get(id);
    if (!release) {
      throw new Error(`Release not found: ${id}`);
    }
    return release;
  }

  _appendHistory(id, action, release, details = {}) {
    const entries = this.history.get(id) || [];
    entries.push(this._historyEntry(action, release, details));
    this.history.set(id, entries);
  }

  _historyEntry(action, release, details = {}) {
    return {
      action,
      releaseId: release.id,
      version: release.version,
      status: release.status,
      actor: this.executionContext.actor || 'system',
      timestamp: this._now(),
      details
    };
  }

  _catalogEntry(release) {
    return Object.freeze({
      id: release.id,
      tenantId: release.tenantId,
      name: release.name,
      type: release.type,
      category: release.category,
      domain: release.domain,
      classification: release.classification,
      status: release.status,
      version: release.version,
      updatedAt: release.updatedAt
    });
  }

  _matches(release, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(release[key]);
      return release[key] === value;
    });
  }

  _groupBy(field) {
    return Array.from(this.registry.values()).reduce((acc, release) => {
      const key = release[field] || 'undefined';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  _ratio(items, field, value) {
    if (!items.length) return 0;
    return items.filter((item) => item[field] === value).length / items.length;
  }

  _parseSemVer(version) {
    const [, major, minor, patch, label] = String(version).match(/^(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?$/) || [];
    if (major === undefined) {
      throw new Error(`Invalid semantic version: ${version}`);
    }

    return {
      major: Number(major),
      minor: Number(minor),
      patch: Number(patch),
      label: label || null
    };
  }

  _isValidSemVer(version) {
    return /^(\d+)\.(\d+)\.(\d+)(?:-[\w.-]+)?$/.test(String(version));
  }

  _compareSemVer(a, b) {
    const av = this._parseSemVer(a);
    const bv = this._parseSemVer(b);

    for (const key of ['major', 'minor', 'patch']) {
      if (av[key] > bv[key]) return 1;
      if (av[key] < bv[key]) return -1;
    }

    return 0;
  }

  _emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, payload);
    }

    if (this.logger && typeof this.logger.debug === 'function') {
      this.logger.debug(`[AIKnowledgeReleaseManager] ${eventName}`, {
        tenantId: this.tenantId,
        releaseId: payload && payload.id ? payload.id : payload && payload.releaseId
      });
    }
  }

  _now() {
    return this.clock().toISOString();
  }

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
}

module.exports = AIKnowledgeReleaseManager;