/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Decision Layer
 * AIDecisionMetadataManager.js
 *
 * Enterprise Metadata Manager for Decision Objects.
 *
 * Scope:
 * - Metadata repository
 * - Metadata schema validation
 * - Versioning
 * - History
 * - Snapshots
 * - Indexing
 * - Search/query APIs
 * - Lineage/provenance
 * - Integrity/quality/completeness
 * - Import/export
 * - Serialization
 *
 * This module does NOT execute decisions, orchestration, workflows,
 * simulations, optimizations, approvals, policies, governance, compliance or audit.
 */

export class AIDecisionMetadataManager {
  constructor(config = {}) {
    this.config = Object.freeze({
      strictValidation: true,
      enableHistory: true,
      enableSnapshots: true,
      enableIndexing: true,
      enableCache: true,
      maxHistoryPerObject: 100,
      defaultTenant: "default",
      ...config
    });

    this.repository = new Map();
    this.schemas = new Map();
    this.history = new Map();
    this.snapshots = new Map();
    this.indexes = {
      byTenant: new Map(),
      byType: new Map(),
      byCategory: new Map(),
      byStatus: new Map(),
      byOwner: new Map(),
      byTag: new Map(),
      byLabel: new Map(),
      byClassification: new Map(),
      byDependency: new Map(),
      byReference: new Map()
    };

    this.cache = new Map();
    this.statistics = {
      created: 0,
      updated: 0,
      deleted: 0,
      validated: 0,
      failedValidations: 0,
      imported: 0,
      exported: 0,
      snapshots: 0
    };

    this._registerDefaultSchemas();
  }

  registerSchema(schemaName, schemaDefinition) {
    this._assertString(schemaName, "schemaName");
    this._assertObject(schemaDefinition, "schemaDefinition");

    this.schemas.set(schemaName, Object.freeze({
      name: schemaName,
      definition: schemaDefinition,
      registeredAt: this._now(),
      version: schemaDefinition.version || "1.0.0"
    }));

    return this.getSchema(schemaName);
  }

  getSchema(schemaName) {
    return this.schemas.get(schemaName) || null;
  }

  createMetadata(decisionObjectId, metadata = {}) {
    this._assertString(decisionObjectId, "decisionObjectId");
    this._assertObject(metadata, "metadata");

    if (this.repository.has(decisionObjectId)) {
      throw new Error(`Metadata already exists for Decision Object: ${decisionObjectId}`);
    }

    const normalized = this._normalizeMetadata(decisionObjectId, metadata, 1);
    this.validateMetadata(normalized);

    this.repository.set(decisionObjectId, normalized);
    this._indexMetadata(normalized);
    this._recordHistory(decisionObjectId, "CREATE", null, normalized);
    this._invalidateCache(decisionObjectId);

    this.statistics.created += 1;

    return this.getMetadata(decisionObjectId);
  }

  updateMetadata(decisionObjectId, patch = {}) {
    this._assertString(decisionObjectId, "decisionObjectId");
    this._assertObject(patch, "patch");

    const current = this.repository.get(decisionObjectId);

    if (!current) {
      throw new Error(`Metadata not found for Decision Object: ${decisionObjectId}`);
    }

    const next = this._normalizeMetadata(
      decisionObjectId,
      {
        ...current,
        ...patch,
        attributes: {
          ...(current.attributes || {}),
          ...(patch.attributes || {})
        },
        properties: {
          ...(current.properties || {}),
          ...(patch.properties || {})
        },
        context: {
          ...(current.context || {}),
          ...(patch.context || {})
        }
      },
      current.version + 1
    );

    this.validateMetadata(next);

    this._deindexMetadata(current);
    this.repository.set(decisionObjectId, next);
    this._indexMetadata(next);
    this._recordHistory(decisionObjectId, "UPDATE", current, next);
    this._invalidateCache(decisionObjectId);

    this.statistics.updated += 1;

    return this.getMetadata(decisionObjectId);
  }

  deleteMetadata(decisionObjectId) {
    this._assertString(decisionObjectId, "decisionObjectId");

    const current = this.repository.get(decisionObjectId);

    if (!current) {
      return false;
    }

    this._deindexMetadata(current);
    this.repository.delete(decisionObjectId);
    this.cache.delete(decisionObjectId);
    this._recordHistory(decisionObjectId, "DELETE", current, null);

    this.statistics.deleted += 1;

    return true;
  }

  getMetadata(decisionObjectId) {
    this._assertString(decisionObjectId, "decisionObjectId");

    if (this.config.enableCache && this.cache.has(decisionObjectId)) {
      return this._clone(this.cache.get(decisionObjectId));
    }

    const metadata = this.repository.get(decisionObjectId) || null;

    if (metadata && this.config.enableCache) {
      this.cache.set(decisionObjectId, this._clone(metadata));
    }

    return metadata ? this._clone(metadata) : null;
  }

  hasMetadata(decisionObjectId) {
    return this.repository.has(decisionObjectId);
  }

  validateMetadata(metadata) {
    this._assertObject(metadata, "metadata");

    const requiredFields = [
      "id",
      "tenant",
      "type",
      "category",
      "status",
      "classification",
      "owner",
      "version",
      "createdAt",
      "updatedAt",
      "properties",
      "attributes",
      "tags",
      "labels",
      "context",
      "relationships",
      "dependencies",
      "references",
      "provenance",
      "lineage",
      "security",
      "privacy",
      "lifecycle",
      "quality"
    ];

    const missing = requiredFields.filter((field) => metadata[field] === undefined || metadata[field] === null);

    if (missing.length > 0) {
      this.statistics.failedValidations += 1;
      throw new Error(`Invalid metadata. Missing fields: ${missing.join(", ")}`);
    }

    if (!Array.isArray(metadata.tags)) throw new Error("Invalid metadata.tags: expected array");
    if (!Array.isArray(metadata.labels)) throw new Error("Invalid metadata.labels: expected array");
    if (!Array.isArray(metadata.dependencies)) throw new Error("Invalid metadata.dependencies: expected array");
    if (!Array.isArray(metadata.references)) throw new Error("Invalid metadata.references: expected array");
    if (!Array.isArray(metadata.relationships)) throw new Error("Invalid metadata.relationships: expected array");

    this._validateQuality(metadata);
    this.statistics.validated += 1;

    return true;
  }

  createSnapshot(decisionObjectId, reason = "manual") {
    this._assertString(decisionObjectId, "decisionObjectId");

    const metadata = this.repository.get(decisionObjectId);

    if (!metadata) {
      throw new Error(`Cannot snapshot missing metadata: ${decisionObjectId}`);
    }

    const snapshot = Object.freeze({
      snapshotId: this._generateId("metadata_snapshot"),
      decisionObjectId,
      version: metadata.version,
      reason,
      createdAt: this._now(),
      metadata: this._clone(metadata)
    });

    if (!this.snapshots.has(decisionObjectId)) {
      this.snapshots.set(decisionObjectId, []);
    }

    this.snapshots.get(decisionObjectId).push(snapshot);
    this.statistics.snapshots += 1;

    return this._clone(snapshot);
  }

  getSnapshots(decisionObjectId) {
    return this._clone(this.snapshots.get(decisionObjectId) || []);
  }

  getHistory(decisionObjectId) {
    return this._clone(this.history.get(decisionObjectId) || []);
  }

  query(criteria = {}) {
    this._assertObject(criteria, "criteria");

    let results = Array.from(this.repository.values());

    if (criteria.tenant) results = results.filter((m) => m.tenant === criteria.tenant);
    if (criteria.type) results = results.filter((m) => m.type === criteria.type);
    if (criteria.category) results = results.filter((m) => m.category === criteria.category);
    if (criteria.status) results = results.filter((m) => m.status === criteria.status);
    if (criteria.owner) results = results.filter((m) => m.owner === criteria.owner);
    if (criteria.classification) results = results.filter((m) => m.classification === criteria.classification);

    if (criteria.tags?.length) {
      results = results.filter((m) => criteria.tags.every((tag) => m.tags.includes(tag)));
    }

    if (criteria.labels?.length) {
      results = results.filter((m) => criteria.labels.every((label) => m.labels.includes(label)));
    }

    if (criteria.dependency) {
      results = results.filter((m) => m.dependencies.includes(criteria.dependency));
    }

    if (criteria.reference) {
      results = results.filter((m) => m.references.includes(criteria.reference));
    }

    return this._clone(results);
  }

  search(text) {
    this._assertString(text, "text");

    const needle = text.toLowerCase();

    return this._clone(
      Array.from(this.repository.values()).filter((metadata) => {
        const haystack = [
          metadata.id,
          metadata.type,
          metadata.category,
          metadata.status,
          metadata.classification,
          metadata.owner,
          ...metadata.tags,
          ...metadata.labels,
          JSON.stringify(metadata.properties),
          JSON.stringify(metadata.attributes),
          JSON.stringify(metadata.context)
        ]
          .join(" ")
          .toLowerCase();

        return haystack.includes(needle);
      })
    );
  }

  getStatistics() {
    return this._clone({
      ...this.statistics,
      totalMetadataObjects: this.repository.size,
      totalSchemas: this.schemas.size,
      totalSnapshots: Array.from(this.snapshots.values()).reduce((sum, list) => sum + list.length, 0),
      indexes: Object.fromEntries(
        Object.entries(this.indexes).map(([name, index]) => [name, index.size])
      )
    });
  }

  exportMetadata(format = "json") {
    if (format !== "json") {
      throw new Error(`Unsupported export format: ${format}`);
    }

    this.statistics.exported += 1;

    return JSON.stringify({
      exportedAt: this._now(),
      version: "1.0.0",
      metadata: Array.from(this.repository.values()),
      schemas: Array.from(this.schemas.values())
    });
  }

  importMetadata(serializedPayload) {
    this._assertString(serializedPayload, "serializedPayload");

    const payload = JSON.parse(serializedPayload);

    if (!Array.isArray(payload.metadata)) {
      throw new Error("Invalid import payload: metadata must be an array");
    }

    const imported = [];

    for (const metadata of payload.metadata) {
      this.validateMetadata(metadata);

      if (this.repository.has(metadata.id)) {
        this.updateMetadata(metadata.id, metadata);
      } else {
        this.repository.set(metadata.id, metadata);
        this._indexMetadata(metadata);
        this._recordHistory(metadata.id, "IMPORT", null, metadata);
      }

      imported.push(metadata.id);
    }

    this.statistics.imported += imported.length;

    return {
      importedCount: imported.length,
      importedIds: imported
    };
  }

  clearCache() {
    this.cache.clear();
    return true;
  }

  rebuildIndexes() {
    Object.keys(this.indexes).forEach((key) => {
      this.indexes[key] = new Map();
    });

    for (const metadata of this.repository.values()) {
      this._indexMetadata(metadata);
    }

    return true;
  }

  computeCompleteness(decisionObjectId) {
    const metadata = this.getMetadata(decisionObjectId);

    if (!metadata) {
      throw new Error(`Metadata not found: ${decisionObjectId}`);
    }

    const fields = Object.keys(metadata);
    const completed = fields.filter((field) => {
      const value = metadata[field];
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === "object" && value !== null) return Object.keys(value).length > 0;
      return value !== undefined && value !== null && value !== "";
    });

    return Number((completed.length / fields.length).toFixed(4));
  }

  _normalizeMetadata(decisionObjectId, metadata, version) {
    const now = this._now();
    const existing = this.repository.get(decisionObjectId);

    return Object.freeze({
      id: decisionObjectId,
      tenant: metadata.tenant || existing?.tenant || this.config.defaultTenant,
      type: metadata.type || existing?.type || "decision-object",
      category: metadata.category || existing?.category || "general",
      status: metadata.status || existing?.status || "active",
      classification: metadata.classification || existing?.classification || "internal",
      owner: metadata.owner || existing?.owner || "system",
      version,
      createdAt: existing?.createdAt || metadata.createdAt || now,
      updatedAt: now,
      properties: metadata.properties || {},
      attributes: metadata.attributes || {},
      tags: Array.from(new Set(metadata.tags || [])),
      labels: Array.from(new Set(metadata.labels || [])),
      context: metadata.context || {},
      relationships: metadata.relationships || [],
      dependencies: metadata.dependencies || [],
      references: metadata.references || [],
      provenance: metadata.provenance || {
        source: "internal",
        capturedAt: now,
        capturedBy: metadata.owner || "system"
      },
      lineage: metadata.lineage || {
        origin: decisionObjectId,
        parents: [],
        children: [],
        transformations: []
      },
      security: metadata.security || {
        accessLevel: "restricted",
        roles: [],
        permissions: []
      },
      privacy: metadata.privacy || {
        containsPersonalData: false,
        retentionPolicy: "standard",
        anonymizationRequired: false
      },
      lifecycle: metadata.lifecycle || {
        state: "active",
        validFrom: now,
        validTo: null,
        archivedAt: null
      },
      quality: {
        completeness: metadata.quality?.completeness ?? 1,
        consistency: metadata.quality?.consistency ?? 1,
        integrity: metadata.quality?.integrity ?? 1,
        lastCheckedAt: now
      }
    });
  }

  _indexMetadata(metadata) {
    if (!this.config.enableIndexing) return;

    this._addToIndex(this.indexes.byTenant, metadata.tenant, metadata.id);
    this._addToIndex(this.indexes.byType, metadata.type, metadata.id);
    this._addToIndex(this.indexes.byCategory, metadata.category, metadata.id);
    this._addToIndex(this.indexes.byStatus, metadata.status, metadata.id);
    this._addToIndex(this.indexes.byOwner, metadata.owner, metadata.id);
    this._addToIndex(this.indexes.byClassification, metadata.classification, metadata.id);

    metadata.tags.forEach((tag) => this._addToIndex(this.indexes.byTag, tag, metadata.id));
    metadata.labels.forEach((label) => this._addToIndex(this.indexes.byLabel, label, metadata.id));
    metadata.dependencies.forEach((dependency) => this._addToIndex(this.indexes.byDependency, dependency, metadata.id));
    metadata.references.forEach((reference) => this._addToIndex(this.indexes.byReference, reference, metadata.id));
  }

  _deindexMetadata(metadata) {
    if (!this.config.enableIndexing) return;

    this._removeFromIndex(this.indexes.byTenant, metadata.tenant, metadata.id);
    this._removeFromIndex(this.indexes.byType, metadata.type, metadata.id);
    this._removeFromIndex(this.indexes.byCategory, metadata.category, metadata.id);
    this._removeFromIndex(this.indexes.byStatus, metadata.status, metadata.id);
    this._removeFromIndex(this.indexes.byOwner, metadata.owner, metadata.id);
    this._removeFromIndex(this.indexes.byClassification, metadata.classification, metadata.id);

    metadata.tags.forEach((tag) => this._removeFromIndex(this.indexes.byTag, tag, metadata.id));
    metadata.labels.forEach((label) => this._removeFromIndex(this.indexes.byLabel, label, metadata.id));
    metadata.dependencies.forEach((dependency) => this._removeFromIndex(this.indexes.byDependency, dependency, metadata.id));
    metadata.references.forEach((reference) => this._removeFromIndex(this.indexes.byReference, reference, metadata.id));
  }

  _addToIndex(index, key, id) {
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(id);
  }

  _removeFromIndex(index, key, id) {
    if (!index.has(key)) return;
    index.get(key).delete(id);
    if (index.get(key).size === 0) index.delete(key);
  }

  _recordHistory(decisionObjectId, action, previousValue, nextValue) {
    if (!this.config.enableHistory) return;

    if (!this.history.has(decisionObjectId)) {
      this.history.set(decisionObjectId, []);
    }

    const entries = this.history.get(decisionObjectId);

    entries.push(Object.freeze({
      historyId: this._generateId("metadata_history"),
      decisionObjectId,
      action,
      timestamp: this._now(),
      previousValue: this._clone(previousValue),
      nextValue: this._clone(nextValue)
    }));

    if (entries.length > this.config.maxHistoryPerObject) {
      entries.shift();
    }
  }

  _validateQuality(metadata) {
    const quality = metadata.quality || {};

    ["completeness", "consistency", "integrity"].forEach((key) => {
      const value = quality[key];

      if (typeof value !== "number" || value < 0 || value > 1) {
        throw new Error(`Invalid metadata quality value: ${key} must be between 0 and 1`);
      }
    });
  }

  _registerDefaultSchemas() {
    this.registerSchema("enterprise-decision-metadata", {
      version: "1.0.0",
      required: [
        "id",
        "tenant",
        "type",
        "category",
        "status",
        "classification",
        "owner",
        "version"
      ],
      qualityRange: [0, 1]
    });
  }

  _invalidateCache(decisionObjectId) {
    this.cache.delete(decisionObjectId);
  }

  _assertString(value, name) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`${name} must be a non-empty string`);
    }
  }

  _assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${name} must be an object`);
    }
  }

  _clone(value) {
    if (value === null || value === undefined) return value;
    return JSON.parse(JSON.stringify(value));
  }

  _now() {
    return new Date().toISOString();
  }

  _generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default AIDecisionMetadataManager;