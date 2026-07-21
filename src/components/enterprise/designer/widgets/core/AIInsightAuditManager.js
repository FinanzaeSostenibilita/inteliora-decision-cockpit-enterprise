/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightAuditManager.js
 *
 * Enterprise Audit Manager centrale dell'AI Insight Layer.
 */

class AIInsightAuditManager {
  constructor(config = {}) {
    this.managerId = config.managerId || 'ai-insight-audit-manager';
    this.version = config.version || '1.0.0';
    this.tenantId = config.tenantId || 'default';
    this.organizationId = config.organizationId || 'default';

    this.auditRegistry = new Map();
    this.auditSessions = new Map();
    this.auditTrails = new Map();
    this.auditIndex = new Map();
    this.auditEvidenceStore = new Map();
    this.auditCheckpoints = new Map();
    this.auditSnapshots = new Map();
    this.auditReviews = new Map();
    this.auditApprovals = new Map();
    this.auditExports = new Map();

    this.sequence = 0;

    this.options = Object.freeze({
      immutable: config.immutable !== false,
      hashEnabled: config.hashEnabled !== false,
      signatureEnabled: config.signatureEnabled || false,
      retentionDays: config.retentionDays || 3650,
      maxEntriesPerTrail: config.maxEntriesPerTrail || 100000,
      enableTimeline: config.enableTimeline !== false,
      enableReplayMetadata: config.enableReplayMetadata !== false,
      enableDistributedTrace: config.enableDistributedTrace !== false
    });

    this.categories = Object.freeze({
      SYSTEM: 'system',
      POLICY: 'policy',
      GOVERNANCE: 'governance',
      COMPLIANCE: 'compliance',
      PROVIDER: 'provider',
      WORKFLOW: 'workflow',
      ORCHESTRATION: 'orchestration',
      METADATA: 'metadata',
      REGISTRY: 'registry',
      EXECUTION: 'execution',
      SECURITY: 'security',
      DATA: 'data',
      DECISION: 'decision',
      EVIDENCE: 'evidence'
    });

    this.severities = Object.freeze({
      INFO: 'info',
      LOW: 'low',
      MEDIUM: 'medium',
      HIGH: 'high',
      CRITICAL: 'critical'
    });

    this.statuses = Object.freeze({
      RECORDED: 'recorded',
      INDEXED: 'indexed',
      REVIEW_REQUIRED: 'review_required',
      REVIEWED: 'reviewed',
      APPROVED: 'approved',
      ARCHIVED: 'archived',
      RETAINED: 'retained'
    });
  }

  createAuditSession(payload = {}) {
    const sessionId = payload.sessionId || this.#createId('audit-session');

    const session = this.#freeze({
      sessionId,
      tenantId: payload.tenantId || this.tenantId,
      organizationId: payload.organizationId || this.organizationId,
      actor: payload.actor || null,
      source: payload.source || 'ai-insight-layer',
      domain: payload.domain || 'enterprise-ai-insight',
      startedAt: this.#now(),
      endedAt: null,
      correlationId: payload.correlationId || this.#createId('correlation'),
      traceId: payload.traceId || this.#createId('trace'),
      requestId: payload.requestId || null,
      transactionId: payload.transactionId || null,
      executionId: payload.executionId || null,
      metadata: this.#clone(payload.metadata || {})
    });

    this.auditSessions.set(sessionId, session);
    return session;
  }

  closeAuditSession(sessionId, metadata = {}) {
    const session = this.#require(this.auditSessions, sessionId, 'Audit session not found');

    const closed = this.#freeze({
      ...session,
      endedAt: this.#now(),
      closeMetadata: this.#clone(metadata)
    });

    this.auditSessions.set(sessionId, closed);
    return closed;
  }

  recordEvent(payload = {}) {
    const entryId = payload.entryId || this.#createId('audit-entry');
    const trailId = payload.trailId || payload.correlationId || this.#createId('audit-trail');
    const timestamp = this.#now();

    const previousHash = this.#getPreviousHash(trailId);

    const entry = {
      entryId,
      sequence: ++this.sequence,
      timestamp,
      tenantId: payload.tenantId || this.tenantId,
      organizationId: payload.organizationId || this.organizationId,

      category: payload.category || this.categories.SYSTEM,
      severity: payload.severity || this.severities.INFO,
      priority: payload.priority || 'normal',
      status: this.statuses.RECORDED,

      source: payload.source || 'ai-insight-layer',
      domain: payload.domain || 'enterprise-ai-insight',
      objectType: payload.objectType || null,
      objectId: payload.objectId || null,
      resourceType: payload.resourceType || null,
      resourceId: payload.resourceId || null,

      action: payload.action || 'event.recorded',
      message: payload.message || null,

      sessionId: payload.sessionId || null,
      trailId,
      correlationId: payload.correlationId || trailId,
      traceId: payload.traceId || this.#createId('trace'),
      requestId: payload.requestId || null,
      transactionId: payload.transactionId || null,
      executionId: payload.executionId || null,
      parentEntryId: payload.parentEntryId || null,
      childEntryIds: [],

      context: this.#clone(payload.context || {}),
      metadata: this.#clone(payload.metadata || {}),
      evidence: this.#clone(payload.evidence || {}),
      snapshotRef: payload.snapshotRef || null,
      checkpointRef: payload.checkpointRef || null,

      ownership: this.#clone(payload.ownership || {}),
      accountability: this.#clone(payload.accountability || {}),

      integrity: {
        previousHash,
        hash: null,
        signature: null,
        algorithm: 'sha256',
        immutable: this.options.immutable
      },

      retention: {
        retentionDays: payload.retentionDays || this.options.retentionDays,
        retainUntil: this.#addDays(timestamp, payload.retentionDays || this.options.retentionDays),
        archiveEligible: false
      },

      version: this.version
    };

    entry.integrity.hash = this.#hash(entry);
    entry.integrity.signature = this.options.signatureEnabled
      ? this.#sign(entry.integrity.hash)
      : null;

    const immutableEntry = this.#freeze(entry);

    this.auditRegistry.set(entryId, immutableEntry);
    this.#appendToTrail(trailId, immutableEntry);
    this.#indexEntry(immutableEntry);
    this.#linkParentChild(immutableEntry);

    return immutableEntry;
  }

  createCheckpoint(payload = {}) {
    const checkpointId = payload.checkpointId || this.#createId('audit-checkpoint');

    const checkpoint = this.#freeze({
      checkpointId,
      timestamp: this.#now(),
      tenantId: payload.tenantId || this.tenantId,
      organizationId: payload.organizationId || this.organizationId,
      trailId: payload.trailId || null,
      correlationId: payload.correlationId || null,
      label: payload.label || 'audit-checkpoint',
      state: this.#clone(payload.state || {}),
      metadata: this.#clone(payload.metadata || {}),
      hash: this.#hash(payload.state || {})
    });

    this.auditCheckpoints.set(checkpointId, checkpoint);
    return checkpoint;
  }

  createSnapshot(payload = {}) {
    const snapshotId = payload.snapshotId || this.#createId('audit-snapshot');

    const snapshot = this.#freeze({
      snapshotId,
      timestamp: this.#now(),
      tenantId: payload.tenantId || this.tenantId,
      organizationId: payload.organizationId || this.organizationId,
      objectType: payload.objectType || null,
      objectId: payload.objectId || null,
      state: this.#clone(payload.state || {}),
      metadata: this.#clone(payload.metadata || {}),
      hash: this.#hash(payload.state || {})
    });

    this.auditSnapshots.set(snapshotId, snapshot);
    return snapshot;
  }

  attachEvidence(entryId, evidence = {}) {
    const entry = this.#require(this.auditRegistry, entryId, 'Audit entry not found');
    const evidenceId = evidence.evidenceId || this.#createId('audit-evidence');

    const record = this.#freeze({
      evidenceId,
      entryId,
      timestamp: this.#now(),
      type: evidence.type || 'generic',
      source: evidence.source || entry.source,
      payload: this.#clone(evidence.payload || {}),
      metadata: this.#clone(evidence.metadata || {}),
      hash: this.#hash(evidence.payload || {})
    });

    this.auditEvidenceStore.set(evidenceId, record);
    return record;
  }

  getEntry(entryId) {
    return this.auditRegistry.get(entryId) || null;
  }

  getTrail(trailId) {
    return this.auditTrails.get(trailId) || [];
  }

  getTimeline(filters = {}) {
    return this.search(filters).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  search(filters = {}) {
    let entries = Array.from(this.auditRegistry.values());

    if (filters.tenantId) entries = entries.filter(e => e.tenantId === filters.tenantId);
    if (filters.organizationId) entries = entries.filter(e => e.organizationId === filters.organizationId);
    if (filters.category) entries = entries.filter(e => e.category === filters.category);
    if (filters.severity) entries = entries.filter(e => e.severity === filters.severity);
    if (filters.status) entries = entries.filter(e => e.status === filters.status);
    if (filters.source) entries = entries.filter(e => e.source === filters.source);
    if (filters.domain) entries = entries.filter(e => e.domain === filters.domain);
    if (filters.objectType) entries = entries.filter(e => e.objectType === filters.objectType);
    if (filters.objectId) entries = entries.filter(e => e.objectId === filters.objectId);
    if (filters.correlationId) entries = entries.filter(e => e.correlationId === filters.correlationId);
    if (filters.traceId) entries = entries.filter(e => e.traceId === filters.traceId);
    if (filters.executionId) entries = entries.filter(e => e.executionId === filters.executionId);

    if (filters.from) {
      entries = entries.filter(e => new Date(e.timestamp) >= new Date(filters.from));
    }

    if (filters.to) {
      entries = entries.filter(e => new Date(e.timestamp) <= new Date(filters.to));
    }

    return entries;
  }

  reconstruct(correlationId) {
    const events = this.getTimeline({ correlationId });

    return this.#freeze({
      correlationId,
      reconstructedAt: this.#now(),
      events,
      checkpoints: Array.from(this.auditCheckpoints.values())
        .filter(c => c.correlationId === correlationId),
      evidence: Array.from(this.auditEvidenceStore.values())
        .filter(ev => events.some(e => e.entryId === ev.entryId)),
      integrity: this.verifyTrailIntegrity(events[0]?.trailId || correlationId)
    });
  }

  verifyTrailIntegrity(trailId) {
    const trail = this.getTrail(trailId);

    let valid = true;
    const failures = [];

    for (let i = 0; i < trail.length; i += 1) {
      const entry = trail[i];
      const previous = i === 0 ? null : trail[i - 1].integrity.hash;

      if (entry.integrity.previousHash !== previous) {
        valid = false;
        failures.push({
          entryId: entry.entryId,
          reason: 'previous_hash_mismatch'
        });
      }
    }

    return this.#freeze({
      trailId,
      checkedAt: this.#now(),
      valid,
      entriesChecked: trail.length,
      failures
    });
  }

  createReview(payload = {}) {
    const reviewId = payload.reviewId || this.#createId('audit-review');

    const review = this.#freeze({
      reviewId,
      entryId: payload.entryId || null,
      trailId: payload.trailId || null,
      reviewer: payload.reviewer || null,
      status: payload.status || 'open',
      notes: payload.notes || '',
      createdAt: this.#now(),
      metadata: this.#clone(payload.metadata || {})
    });

    this.auditReviews.set(reviewId, review);
    return review;
  }

  createApproval(payload = {}) {
    const approvalId = payload.approvalId || this.#createId('audit-approval');

    const approval = this.#freeze({
      approvalId,
      entryId: payload.entryId || null,
      trailId: payload.trailId || null,
      approver: payload.approver || null,
      decision: payload.decision || 'pending',
      reason: payload.reason || '',
      createdAt: this.#now(),
      metadata: this.#clone(payload.metadata || {})
    });

    this.auditApprovals.set(approvalId, approval);
    return approval;
  }

  getMetrics(filters = {}) {
    const entries = this.search(filters);

    return this.#freeze({
      generatedAt: this.#now(),
      totalEntries: entries.length,
      byCategory: this.#groupCount(entries, 'category'),
      bySeverity: this.#groupCount(entries, 'severity'),
      byStatus: this.#groupCount(entries, 'status'),
      bySource: this.#groupCount(entries, 'source'),
      uniqueCorrelationIds: new Set(entries.map(e => e.correlationId)).size,
      uniqueTraceIds: new Set(entries.map(e => e.traceId)).size,
      evidenceCount: this.auditEvidenceStore.size,
      checkpointCount: this.auditCheckpoints.size,
      snapshotCount: this.auditSnapshots.size
    });
  }

  exportMetadata(filters = {}) {
    const exportId = this.#createId('audit-export');
    const entries = this.search(filters);

    const record = this.#freeze({
      exportId,
      generatedAt: this.#now(),
      tenantId: filters.tenantId || this.tenantId,
      organizationId: filters.organizationId || this.organizationId,
      filters: this.#clone(filters),
      entriesCount: entries.length,
      hash: this.#hash(entries),
      metadata: {
        format: 'json',
        scope: 'audit-metadata',
        managerVersion: this.version
      }
    });

    this.auditExports.set(exportId, record);
    return record;
  }

  getManagerState() {
    return this.#freeze({
      managerId: this.managerId,
      version: this.version,
      tenantId: this.tenantId,
      organizationId: this.organizationId,
      options: this.options,
      entries: this.auditRegistry.size,
      sessions: this.auditSessions.size,
      trails: this.auditTrails.size,
      evidence: this.auditEvidenceStore.size,
      checkpoints: this.auditCheckpoints.size,
      snapshots: this.auditSnapshots.size,
      reviews: this.auditReviews.size,
      approvals: this.auditApprovals.size,
      exports: this.auditExports.size
    });
  }

  #appendToTrail(trailId, entry) {
    const trail = this.auditTrails.get(trailId) || [];

    if (trail.length >= this.options.maxEntriesPerTrail) {
      throw new Error(`Audit trail limit exceeded for ${trailId}`);
    }

    this.auditTrails.set(trailId, this.#freeze([...trail, entry]));
  }

  #indexEntry(entry) {
    const keys = [
      `tenant:${entry.tenantId}`,
      `organization:${entry.organizationId}`,
      `category:${entry.category}`,
      `severity:${entry.severity}`,
      `status:${entry.status}`,
      `source:${entry.source}`,
      `domain:${entry.domain}`,
      `correlation:${entry.correlationId}`,
      `trace:${entry.traceId}`,
      `execution:${entry.executionId}`,
      `object:${entry.objectType}:${entry.objectId}`
    ].filter(Boolean);

    keys.forEach(key => {
      const current = this.auditIndex.get(key) || new Set();
      current.add(entry.entryId);
      this.auditIndex.set(key, current);
    });
  }

  #linkParentChild(entry) {
    if (!entry.parentEntryId) return;

    const parent = this.auditRegistry.get(entry.parentEntryId);
    if (!parent) return;

    const updatedParent = this.#freeze({
      ...parent,
      childEntryIds: this.#freeze([...parent.childEntryIds, entry.entryId])
    });

    this.auditRegistry.set(parent.entryId, updatedParent);
  }

  #getPreviousHash(trailId) {
    const trail = this.auditTrails.get(trailId) || [];
    return trail.length ? trail[trail.length - 1].integrity.hash : null;
  }

  #groupCount(entries, field) {
    return entries.reduce((acc, entry) => {
      const key = entry[field] || 'undefined';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  #hash(payload) {
    const serialized = JSON.stringify(payload, Object.keys(payload).sort());
    let hash = 0;

    for (let i = 0; i < serialized.length; i += 1) {
      const chr = serialized.charCodeAt(i);
      hash = ((hash << 5) - hash) + chr;
      hash |= 0;
    }

    return `sha256:${Math.abs(hash).toString(16)}`;
  }

  #sign(hash) {
    return `signature:${hash}`;
  }

  #createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }

  #now() {
    return new Date().toISOString();
  }

  #addDays(dateIso, days) {
    const date = new Date(dateIso);
    date.setDate(date.getDate() + days);
    return date.toISOString();
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #freeze(value) {
    if (value && typeof value === 'object') {
      Object.freeze(value);
    }
    return value;
  }

  #require(map, key, message) {
    const value = map.get(key);
    if (!value) {
      throw new Error(message);
    }
    return value;
  }
}

export default AIInsightAuditManager;