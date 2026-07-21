/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgePrivacyManager.js
 *
 * Enterprise manager dedicated exclusively to centralized Privacy governance
 * for the Knowledge Layer.
 *
 * No AI logic.
 * No inference.
 * No retrieval.
 * No embeddings.
 * No RAG.
 * No provider execution.
 */

class AIKnowledgePrivacyManager {
  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    eventBus = null,
    logger = console,
    clock = () => new Date(),
    initialRegistry = null,
    configuration = {}
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });
    this.eventBus = eventBus;
    this.logger = logger;
    this.clock = clock;

    this.configuration = Object.freeze({
      strictValidation: true,
      enableAuditTrail: true,
      enableStatistics: true,
      enableSnapshots: true,
      defaultPrivacyLevel: 'internal',
      defaultLifecycleStatus: 'draft',
      maxSnapshotHistory: 100,
      ...configuration
    });

    this.registry = new Map();
    this.snapshots = [];
    this.events = [];
    this.auditTrail = [];

    this.statistics = {
      created: 0,
      updated: 0,
      deleted: 0,
      restored: 0,
      imported: 0,
      exported: 0,
      validated: 0,
      validationFailures: 0,
      incidents: 0,
      exceptions: 0,
      consentsRegistered: 0,
      consentsRevoked: 0
    };

    if (initialRegistry) {
      this.importRegistry(initialRegistry, {
        source: 'constructor',
        replace: true
      });
    }
  }

  createPrivacyRecord(payload = {}, context = {}) {
    const record = this.#normalizePrivacyRecord(payload, context);
    this.#assertValidRecord(record);

    if (this.registry.has(record.id)) {
      throw new Error(`Privacy record already exists: ${record.id}`);
    }

    this.registry.set(record.id, Object.freeze(record));
    this.statistics.created += 1;

    this.#audit('privacy.record.created', record.id, record, context);
    this.#emit('privacy.record.created', { record });

    return record;
  }

  updatePrivacyRecord(id, patch = {}, context = {}) {
    this.#assertId(id);

    const current = this.registry.get(id);
    if (!current) {
      throw new Error(`Privacy record not found: ${id}`);
    }

    const updated = this.#normalizePrivacyRecord(
      {
        ...current,
        ...patch,
        metadata: {
          ...current.metadata,
          ...(patch.metadata || {})
        },
        gdpr: {
          ...current.gdpr,
          ...(patch.gdpr || {})
        },
        consent: {
          ...current.consent,
          ...(patch.consent || {})
        },
        lifecycle: {
          ...current.lifecycle,
          ...(patch.lifecycle || {})
        },
        version: this.#nextVersion(current.version)
      },
      context
    );

    this.#assertValidRecord(updated);

    this.registry.set(id, Object.freeze(updated));
    this.statistics.updated += 1;

    this.#audit('privacy.record.updated', id, updated, context);
    this.#emit('privacy.record.updated', { previous: current, record: updated });

    return updated;
  }

  deletePrivacyRecord(id, context = {}) {
    this.#assertId(id);

    const current = this.registry.get(id);
    if (!current) {
      throw new Error(`Privacy record not found: ${id}`);
    }

    this.registry.delete(id);
    this.statistics.deleted += 1;

    this.#audit('privacy.record.deleted', id, current, context);
    this.#emit('privacy.record.deleted', { record: current });

    return current;
  }

  getPrivacyRecord(id) {
    this.#assertId(id);
    return this.registry.get(id) || null;
  }

  hasPrivacyRecord(id) {
    this.#assertId(id);
    return this.registry.has(id);
  }

  listPrivacyRecords(filter = {}) {
    return Array.from(this.registry.values()).filter((record) =>
      this.#matchesFilter(record, filter)
    );
  }

  searchPrivacyRecords(query = {}) {
    return this.listPrivacyRecords(query);
  }

  queryPrivacyRecords(predicate) {
    if (typeof predicate !== 'function') {
      throw new Error('queryPrivacyRecords requires a predicate function');
    }

    return Array.from(this.registry.values()).filter(predicate);
  }

  registerConsent(recordId, consentPayload = {}, context = {}) {
    const record = this.getPrivacyRecord(recordId);
    if (!record) {
      throw new Error(`Privacy record not found: ${recordId}`);
    }

    const consent = {
      id: consentPayload.id || this.#generateId('consent'),
      status: consentPayload.status || 'granted',
      version: consentPayload.version || '1.0.0',
      lawfulBasis: consentPayload.lawfulBasis || record.gdpr.lawfulBasis,
      purpose: consentPayload.purpose || record.gdpr.purpose,
      dataSubject: consentPayload.dataSubject || record.gdpr.dataSubject,
      grantedAt: consentPayload.grantedAt || this.#now(),
      revokedAt: consentPayload.revokedAt || null,
      expiresAt: consentPayload.expiresAt || null,
      evidence: consentPayload.evidence || {},
      metadata: consentPayload.metadata || {}
    };

    const updated = this.updatePrivacyRecord(
      recordId,
      {
        consent: {
          ...record.consent,
          history: [...record.consent.history, consent],
          current: consent
        }
      },
      context
    );

    this.statistics.consentsRegistered += 1;
    this.#emit('privacy.consent.registered', { record: updated, consent });

    return consent;
  }

  revokeConsent(recordId, reason = 'revoked', context = {}) {
    const record = this.getPrivacyRecord(recordId);
    if (!record) {
      throw new Error(`Privacy record not found: ${recordId}`);
    }

    const currentConsent = record.consent.current;
    if (!currentConsent) {
      throw new Error(`No active consent found for record: ${recordId}`);
    }

    const revokedConsent = {
      ...currentConsent,
      status: 'revoked',
      revokedAt: this.#now(),
      revocationReason: reason,
      version: this.#nextVersion(currentConsent.version)
    };

    const updated = this.updatePrivacyRecord(
      recordId,
      {
        consent: {
          ...record.consent,
          current: revokedConsent,
          history: [...record.consent.history, revokedConsent]
        }
      },
      context
    );

    this.statistics.consentsRevoked += 1;
    this.#emit('privacy.consent.revoked', {
      record: updated,
      consent: revokedConsent
    });

    return revokedConsent;
  }

  validatePrivacyRecord(idOrRecord) {
    const record =
      typeof idOrRecord === 'string'
        ? this.getPrivacyRecord(idOrRecord)
        : idOrRecord;

    if (!record) {
      throw new Error('Privacy record not found for validation');
    }

    const errors = [];

    if (!record.id) errors.push('Missing privacy record id');
    if (!record.domain) errors.push('Missing privacy domain');
    if (!record.category) errors.push('Missing privacy category');
    if (!record.classification) errors.push('Missing privacy classification');
    if (!record.privacyLevel) errors.push('Missing privacy level');
    if (!record.gdpr.lawfulBasis) errors.push('Missing GDPR lawful basis');
    if (!record.gdpr.purpose) errors.push('Missing GDPR purpose');
    if (!record.lifecycle.status) errors.push('Missing lifecycle status');
    if (!record.retention.policy) errors.push('Missing retention policy');

    const result = {
      valid: errors.length === 0,
      errors,
      validatedAt: this.#now()
    };

    this.statistics.validated += 1;
    if (!result.valid) {
      this.statistics.validationFailures += 1;
    }

    this.#emit('privacy.record.validated', { record, result });

    return result;
  }

  createSnapshot(label = 'privacy-snapshot', context = {}) {
    const snapshot = Object.freeze({
      id: this.#generateId('privacy_snapshot'),
      label,
      tenantId: this.tenantId,
      createdAt: this.#now(),
      records: this.serializeRegistry(),
      statistics: { ...this.statistics },
      context: this.#buildContext(context)
    });

    this.snapshots.push(snapshot);

    if (this.snapshots.length > this.configuration.maxSnapshotHistory) {
      this.snapshots.shift();
    }

    this.#audit('privacy.snapshot.created', snapshot.id, snapshot, context);
    this.#emit('privacy.snapshot.created', { snapshot });

    return snapshot;
  }

  restoreSnapshot(snapshotId, context = {}) {
    const snapshot = this.snapshots.find((item) => item.id === snapshotId);
    if (!snapshot) {
      throw new Error(`Privacy snapshot not found: ${snapshotId}`);
    }

    this.importRegistry(snapshot.records, {
      source: 'snapshot.restore',
      replace: true,
      context
    });

    this.statistics.restored += 1;

    this.#audit('privacy.snapshot.restored', snapshotId, snapshot, context);
    this.#emit('privacy.snapshot.restored', { snapshot });

    return snapshot;
  }

  serializeRegistry() {
    return {
      tenantId: this.tenantId,
      exportedAt: this.#now(),
      records: Array.from(this.registry.values())
    };
  }

  exportRegistry() {
    this.statistics.exported += 1;

    const payload = this.serializeRegistry();

    this.#emit('privacy.registry.exported', {
      tenantId: this.tenantId,
      count: payload.records.length
    });

    return payload;
  }

  importRegistry(payload, options = {}) {
    const {
      replace = false,
      source = 'manual.import',
      context = {}
    } = options;

    if (!payload || !Array.isArray(payload.records)) {
      throw new Error('Invalid privacy registry import payload');
    }

    if (replace) {
      this.registry.clear();
    }

    payload.records.forEach((record) => {
      const normalized = this.#normalizePrivacyRecord(record, context);
      this.#assertValidRecord(normalized);
      this.registry.set(normalized.id, Object.freeze(normalized));
    });

    this.statistics.imported += payload.records.length;

    this.#audit('privacy.registry.imported', source, payload, context);
    this.#emit('privacy.registry.imported', {
      source,
      count: payload.records.length,
      replace
    });

    return {
      imported: payload.records.length,
      replace
    };
  }

  registerIncident(recordId, incident = {}, context = {}) {
    const record = this.getPrivacyRecord(recordId);
    if (!record) {
      throw new Error(`Privacy record not found: ${recordId}`);
    }

    const normalizedIncident = {
      id: incident.id || this.#generateId('privacy_incident'),
      severity: incident.severity || 'medium',
      status: incident.status || 'open',
      description: incident.description || '',
      detectedAt: incident.detectedAt || this.#now(),
      resolvedAt: incident.resolvedAt || null,
      metadata: incident.metadata || {}
    };

    const updated = this.updatePrivacyRecord(
      recordId,
      {
        incidents: [...record.incidents, normalizedIncident]
      },
      context
    );

    this.statistics.incidents += 1;

    this.#emit('privacy.incident.registered', {
      record: updated,
      incident: normalizedIncident
    });

    return normalizedIncident;
  }

  registerException(recordId, exception = {}, context = {}) {
    const record = this.getPrivacyRecord(recordId);
    if (!record) {
      throw new Error(`Privacy record not found: ${recordId}`);
    }

    const normalizedException = {
      id: exception.id || this.#generateId('privacy_exception'),
      status: exception.status || 'active',
      reason: exception.reason || '',
      approvedBy: exception.approvedBy || null,
      approvedAt: exception.approvedAt || null,
      expiresAt: exception.expiresAt || null,
      metadata: exception.metadata || {}
    };

    const updated = this.updatePrivacyRecord(
      recordId,
      {
        exceptions: [...record.exceptions, normalizedException]
      },
      context
    );

    this.statistics.exceptions += 1;

    this.#emit('privacy.exception.registered', {
      record: updated,
      exception: normalizedException
    });

    return normalizedException;
  }

  getStatistics() {
    return Object.freeze({
      ...this.statistics,
      totalRecords: this.registry.size,
      totalSnapshots: this.snapshots.length,
      totalEvents: this.events.length,
      totalAuditEntries: this.auditTrail.length
    });
  }

  getAuditTrail(filter = {}) {
    return this.auditTrail.filter((entry) => this.#matchesFilter(entry, filter));
  }

  getEvents(filter = {}) {
    return this.events.filter((entry) => this.#matchesFilter(entry, filter));
  }

  clearEvents() {
    this.events = [];
  }

  getSDK() {
    return Object.freeze({
      create: this.createPrivacyRecord.bind(this),
      update: this.updatePrivacyRecord.bind(this),
      delete: this.deletePrivacyRecord.bind(this),
      get: this.getPrivacyRecord.bind(this),
      list: this.listPrivacyRecords.bind(this),
      search: this.searchPrivacyRecords.bind(this),
      query: this.queryPrivacyRecords.bind(this),
      validate: this.validatePrivacyRecord.bind(this),
      registerConsent: this.registerConsent.bind(this),
      revokeConsent: this.revokeConsent.bind(this),
      registerIncident: this.registerIncident.bind(this),
      registerException: this.registerException.bind(this),
      snapshot: this.createSnapshot.bind(this),
      restore: this.restoreSnapshot.bind(this),
      export: this.exportRegistry.bind(this),
      import: this.importRegistry.bind(this),
      statistics: this.getStatistics.bind(this)
    });
  }

  #normalizePrivacyRecord(payload, context) {
    const now = this.#now();

    return {
      id: payload.id || this.#generateId('privacy'),
      tenantId: payload.tenantId || this.tenantId,

      domain: payload.domain || 'knowledge',
      category: payload.category || 'general',
      classification: payload.classification || 'personal-data',
      taxonomy: payload.taxonomy || [],
      privacyLevel: payload.privacyLevel || this.configuration.defaultPrivacyLevel,

      scope: payload.scope || {
        knowledgeLayer: true,
        executionContext: this.executionContext,
        decisionContext: this.decisionContext
      },

      version: payload.version || '1.0.0',

      lifecycle: {
        status:
          payload.lifecycle?.status ||
          payload.status ||
          this.configuration.defaultLifecycleStatus,
        createdAt: payload.lifecycle?.createdAt || payload.createdAt || now,
        updatedAt: now,
        effectiveFrom: payload.lifecycle?.effectiveFrom || now,
        effectiveTo: payload.lifecycle?.effectiveTo || null,
        retiredAt: payload.lifecycle?.retiredAt || null
      },

      metadata: {
        name: payload.metadata?.name || payload.name || null,
        description: payload.metadata?.description || payload.description || '',
        owner: payload.metadata?.owner || payload.owner || null,
        steward: payload.metadata?.steward || payload.steward || null,
        tags: payload.metadata?.tags || payload.tags || [],
        source: payload.metadata?.source || payload.source || null,
        ...payload.metadata
      },

      gdpr: {
        lawfulBasis: payload.gdpr?.lawfulBasis || payload.lawfulBasis || null,
        purpose: payload.gdpr?.purpose || payload.purpose || null,
        dataSubject: payload.gdpr?.dataSubject || payload.dataSubject || null,
        specialCategoryData:
          payload.gdpr?.specialCategoryData ||
          payload.specialCategoryData ||
          false,
        processingActivity:
          payload.gdpr?.processingActivity ||
          payload.processingActivity ||
          null,
        dataController:
          payload.gdpr?.dataController || payload.dataController || null,
        dataProcessor:
          payload.gdpr?.dataProcessor || payload.dataProcessor || null,
        dataProtectionOfficer:
          payload.gdpr?.dataProtectionOfficer ||
          payload.dataProtectionOfficer ||
          null,
        notices: payload.gdpr?.notices || payload.notices || [],
        dpia: payload.gdpr?.dpia || payload.dpia || null,
        rights: {
          access: true,
          rectification: true,
          erasure: true,
          restriction: true,
          portability: true,
          objection: true,
          ...(payload.gdpr?.rights || payload.rights || {})
        }
      },

      consent: {
        required: payload.consent?.required || false,
        current: payload.consent?.current || null,
        history: payload.consent?.history || []
      },

      processing: {
        collection: payload.processing?.collection || payload.collection || {},
        usage: payload.processing?.usage || payload.usage || {},
        sharing: payload.processing?.sharing || payload.sharing || {},
        transfer: payload.processing?.transfer || payload.transfer || {},
        crossBorderTransfer:
          payload.processing?.crossBorderTransfer ||
          payload.crossBorderTransfer ||
          {},
        residency:
          payload.processing?.residency || payload.dataResidency || {}
      },

      retention: {
        policy: payload.retention?.policy || payload.retentionPolicy || null,
        period: payload.retention?.period || payload.retentionPeriod || null,
        deletion:
          payload.retention?.deletion || payload.deletionMetadata || null
      },

      controls: {
        pseudonymization:
          payload.controls?.pseudonymization ||
          payload.pseudonymization ||
          false,
        anonymization:
          payload.controls?.anonymization ||
          payload.anonymization ||
          false,
        minimization:
          payload.controls?.minimization ||
          payload.minimization ||
          false,
        monitoring:
          payload.controls?.monitoring ||
          payload.monitoring ||
          {},
        auditHooks:
          payload.controls?.auditHooks || payload.auditHooks || [],
        governanceHooks:
          payload.controls?.governanceHooks || payload.governanceHooks || [],
        complianceHooks:
          payload.controls?.complianceHooks || payload.complianceHooks || []
      },

      policies: payload.policies || [],
      rules: payload.rules || [],
      incidents: payload.incidents || [],
      exceptions: payload.exceptions || [],

      context: this.#buildContext(context)
    };
  }

  #assertValidRecord(record) {
    if (!this.configuration.strictValidation) return;

    const result = this.validatePrivacyRecord(record);
    if (!result.valid) {
      throw new Error(`Invalid privacy record: ${result.errors.join('; ')}`);
    }
  }

  #matchesFilter(object, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null) return true;

      const actual = key.split('.').reduce((target, segment) => {
        if (!target) return undefined;
        return target[segment];
      }, object);

      if (Array.isArray(value)) return value.includes(actual);
      if (typeof value === 'function') return value(actual, object);

      return actual === value;
    });
  }

  #audit(action, targetId, payload, context) {
    if (!this.configuration.enableAuditTrail) return;

    const entry = Object.freeze({
      id: this.#generateId('privacy_audit'),
      action,
      targetId,
      tenantId: this.tenantId,
      timestamp: this.#now(),
      payload,
      context: this.#buildContext(context)
    });

    this.auditTrail.push(entry);
  }

  #emit(type, payload = {}) {
    const event = Object.freeze({
      id: this.#generateId('privacy_event'),
      type,
      tenantId: this.tenantId,
      timestamp: this.#now(),
      payload
    });

    this.events.push(event);

    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, event);
    }
  }

  #buildContext(context = {}) {
    return Object.freeze({
      tenantId: this.tenantId,
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      ...context
    });
  }

  #assertId(id) {
    if (!id || typeof id !== 'string') {
      throw new Error('A valid string id is required');
    }
  }

  #generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #now() {
    return this.clock().toISOString();
  }

  #nextVersion(version = '1.0.0') {
    const parts = String(version).split('.').map((item) => Number(item));
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;

    return `${major}.${minor}.${patch}`;
  }
}

export default AIKnowledgePrivacyManager;