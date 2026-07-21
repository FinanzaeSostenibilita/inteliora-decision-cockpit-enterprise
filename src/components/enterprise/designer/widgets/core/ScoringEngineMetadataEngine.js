/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * ScoringEngineMetadataEngine.js
 */

export default class ScoringEngineMetadataEngine {
  constructor({
    lineageEngine = null,
    dependencyGraphEngine = null,
    orchestrationEngine = null,
    pipelineEngine = null,
    executionGraphEngine = null,
    telemetry = null,
    auditLogger = null,
    governanceManager = null,
    complianceManager = null,
    cacheProvider = null,
    clock = () => new Date()
  } = {}) {
    this.lineageEngine = lineageEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.orchestrationEngine = orchestrationEngine;
    this.pipelineEngine = pipelineEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.telemetry = telemetry;
    this.auditLogger = auditLogger;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.cacheProvider = cacheProvider;
    this.clock = clock;

    this.metadataRegistry = new Map();
    this.schemaRegistry = new Map();
    this.versionRegistry = new Map();
    this.snapshotRegistry = new Map();
    this.checkpointRegistry = new Map();
    this.historyRegistry = new Map();
    this.tagIndex = new Map();
    this.classificationIndex = new Map();
    this.ownerIndex = new Map();
    this.searchIndex = new Map();
    this.extensionRegistry = new Map();

    this.mutex = Promise.resolve();
  }

  async lock(operation) {
    const previous = this.mutex;
    let release;
    this.mutex = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }

  now() {
    return this.clock().toISOString();
  }

  generateId(prefix = "metadata") {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }

  assertString(value, field) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`${field} must be a non-empty string`);
    }
  }

  assertObject(value, field) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${field} must be an object`);
    }
  }

  async registerSchema(schemaId, schemaDefinition, options = {}) {
    this.assertString(schemaId, "schemaId");
    this.assertObject(schemaDefinition, "schemaDefinition");

    return this.lock(async () => {
      const schema = {
        id: schemaId,
        definition: structuredClone(schemaDefinition),
        version: options.version || "1.0.0",
        status: options.status || "active",
        owner: options.owner || "system",
        createdAt: this.now(),
        updatedAt: this.now()
      };

      this.schemaRegistry.set(schemaId, schema);
      await this.emitAudit("SCHEMA_REGISTERED", { schemaId });

      return structuredClone(schema);
    });
  }

  async registerMetadata(metadataId, metadata, options = {}) {
    this.assertString(metadataId, "metadataId");
    this.assertObject(metadata, "metadata");

    return this.lock(async () => {
      const schemaId = options.schemaId || metadata.schemaId || null;

      if (schemaId && this.schemaRegistry.has(schemaId)) {
        this.validateAgainstSchema(metadata, this.schemaRegistry.get(schemaId).definition);
      }

      const normalized = this.normalizeMetadata(metadata);

      const record = {
        id: metadataId,
        schemaId,
        version: options.version || "1.0.0",
        status: options.status || "active",
        metadata: normalized,
        tags: new Set(options.tags || metadata.tags || []),
        classification: options.classification || metadata.classification || "unclassified",
        owner: options.owner || metadata.owner || "system",
        provenance: options.provenance || metadata.provenance || {},
        quality: this.evaluateQuality(normalized),
        integrityHash: this.hash(normalized),
        createdAt: this.now(),
        updatedAt: this.now()
      };

      this.metadataRegistry.set(metadataId, record);
      this.appendVersion(metadataId, record);
      this.appendHistory(metadataId, "REGISTERED", record);
      this.rebuildIndexesFor(metadataId, record);

      await this.integrateMetadata(record);
      await this.emitAudit("METADATA_REGISTERED", { metadataId });

      return this.publicRecord(record);
    });
  }

  async updateMetadata(metadataId, patch, options = {}) {
    this.assertString(metadataId, "metadataId");
    this.assertObject(patch, "patch");

    return this.lock(async () => {
      const current = this.getInternal(metadataId);
      const evolved = {
        ...current,
        metadata: this.normalizeMetadata({
          ...current.metadata,
          ...patch
        }),
        version: options.version || this.incrementVersion(current.version),
        updatedAt: this.now()
      };

      if (current.schemaId && this.schemaRegistry.has(current.schemaId)) {
        this.validateAgainstSchema(evolved.metadata, this.schemaRegistry.get(current.schemaId).definition);
      }

      evolved.quality = this.evaluateQuality(evolved.metadata);
      evolved.integrityHash = this.hash(evolved.metadata);

      this.metadataRegistry.set(metadataId, evolved);
      this.appendVersion(metadataId, evolved);
      this.appendHistory(metadataId, "UPDATED", evolved);
      this.rebuildIndexesFor(metadataId, evolved);

      await this.integrateMetadata(evolved);
      await this.emitAudit("METADATA_UPDATED", { metadataId });

      return this.publicRecord(evolved);
    });
  }

  async evolveMetadata(metadataId, transformation, options = {}) {
    if (typeof transformation !== "function") {
      throw new Error("transformation must be a function");
    }

    const current = this.getMetadata(metadataId);
    const transformed = await transformation(structuredClone(current.metadata));

    return this.updateMetadata(metadataId, transformed, {
      version: options.version || this.incrementVersion(current.version)
    });
  }

  async inheritMetadata(childId, parentId, overrides = {}) {
    this.assertString(childId, "childId");
    this.assertString(parentId, "parentId");

    const parent = this.getMetadata(parentId);

    return this.registerMetadata(
      childId,
      {
        ...structuredClone(parent.metadata),
        ...overrides,
        inheritedFrom: parentId
      },
      {
        schemaId: parent.schemaId,
        owner: parent.owner,
        classification: parent.classification,
        tags: [...parent.tags]
      }
    );
  }

  async propagateMetadata(sourceId, targetIds = []) {
    this.assertString(sourceId, "sourceId");

    const source = this.getMetadata(sourceId);
    const results = [];

    for (const targetId of targetIds) {
      results.push(
        await this.updateMetadata(targetId, {
          propagatedFrom: sourceId,
          propagatedAt: this.now(),
          inheritedMetadata: source.metadata
        })
      );
    }

    return results;
  }

  async synchronizeMetadata(metadataId, externalMetadata) {
    return this.updateMetadata(metadataId, {
      ...externalMetadata,
      synchronizedAt: this.now()
    });
  }

  async enrichMetadata(metadataId, enrichment) {
    return this.updateMetadata(metadataId, {
      enrichment: {
        ...(this.getMetadata(metadataId).metadata.enrichment || {}),
        ...enrichment
      },
      enrichedAt: this.now()
    });
  }

  aggregateMetadata(metadataIds = []) {
    const records = metadataIds.map(id => this.getMetadata(id));

    return {
      count: records.length,
      owners: [...new Set(records.map(r => r.owner))],
      classifications: [...new Set(records.map(r => r.classification))],
      tags: [...new Set(records.flatMap(r => r.tags))],
      averageQuality:
        records.reduce((sum, r) => sum + r.quality.score, 0) / Math.max(records.length, 1),
      generatedAt: this.now()
    };
  }

  serializeMetadata(metadataId) {
    return JSON.stringify(this.getMetadata(metadataId));
  }

  deserializeMetadata(payload) {
    const parsed = JSON.parse(payload);
    this.assertObject(parsed, "payload");
    return parsed;
  }

  getMetadata(metadataId) {
    return this.publicRecord(this.getInternal(metadataId));
  }

  getInternal(metadataId) {
    if (!this.metadataRegistry.has(metadataId)) {
      throw new Error(`Metadata not found: ${metadataId}`);
    }

    return this.metadataRegistry.get(metadataId);
  }

  queryMetadata(predicate) {
    if (typeof predicate !== "function") {
      throw new Error("predicate must be a function");
    }

    return [...this.metadataRegistry.values()]
      .filter(record => predicate(this.publicRecord(record)))
      .map(record => this.publicRecord(record));
  }

  searchMetadata(term) {
    this.assertString(term, "term");

    const normalized = term.toLowerCase();
    const ids = this.searchIndex.get(normalized) || new Set();

    return [...ids].map(id => this.getMetadata(id));
  }

  findByTag(tag) {
    return [...(this.tagIndex.get(tag) || [])].map(id => this.getMetadata(id));
  }

  findByClassification(classification) {
    return [...(this.classificationIndex.get(classification) || [])].map(id => this.getMetadata(id));
  }

  findByOwner(owner) {
    return [...(this.ownerIndex.get(owner) || [])].map(id => this.getMetadata(id));
  }

  createSnapshot(metadataId) {
    const record = this.getInternal(metadataId);
    const snapshotId = this.generateId("snapshot");

    const snapshot = {
      id: snapshotId,
      metadataId,
      record: structuredClone(this.publicRecord(record)),
      createdAt: this.now()
    };

    this.snapshotRegistry.set(snapshotId, snapshot);
    this.appendHistory(metadataId, "SNAPSHOT_CREATED", snapshot);

    return structuredClone(snapshot);
  }

  createCheckpoint(metadataId, label = "checkpoint") {
    const checkpointId = this.generateId("checkpoint");

    const checkpoint = {
      id: checkpointId,
      label,
      metadataId,
      snapshot: this.createSnapshot(metadataId),
      createdAt: this.now()
    };

    this.checkpointRegistry.set(checkpointId, checkpoint);
    this.appendHistory(metadataId, "CHECKPOINT_CREATED", checkpoint);

    return structuredClone(checkpoint);
  }

  reconstructMetadata(metadataId, version = null) {
    const versions = this.versionRegistry.get(metadataId) || [];

    if (version === null) {
      return this.getMetadata(metadataId);
    }

    const found = versions.find(entry => entry.version === version);

    if (!found) {
      throw new Error(`Version not found for ${metadataId}: ${version}`);
    }

    return structuredClone(found.record);
  }

  getHistory(metadataId) {
    return structuredClone(this.historyRegistry.get(metadataId) || []);
  }

  getTimeline(metadataId) {
    return this.getHistory(metadataId).map(entry => ({
      action: entry.action,
      timestamp: entry.timestamp
    }));
  }

  getCatalog() {
    return [...this.metadataRegistry.values()].map(record => ({
      id: record.id,
      schemaId: record.schemaId,
      version: record.version,
      status: record.status,
      owner: record.owner,
      classification: record.classification,
      tags: [...record.tags],
      quality: record.quality,
      updatedAt: record.updatedAt
    }));
  }

  discoverMetadata(criteria = {}) {
    return this.queryMetadata(record => {
      if (criteria.owner && record.owner !== criteria.owner) return false;
      if (criteria.classification && record.classification !== criteria.classification) return false;
      if (criteria.tag && !record.tags.includes(criteria.tag)) return false;
      if (criteria.schemaId && record.schemaId !== criteria.schemaId) return false;
      return true;
    });
  }

  analyzeHealth(metadataId) {
    const record = this.getInternal(metadataId);
    const diagnostics = this.runDiagnostics(record);

    return {
      metadataId,
      status: diagnostics.errors.length === 0 ? "healthy" : "degraded",
      diagnostics,
      quality: record.quality,
      integrityValid: record.integrityHash === this.hash(record.metadata),
      analyzedAt: this.now()
    };
  }

  runDiagnostics(record) {
    const errors = [];
    const warnings = [];

    if (!record.owner) warnings.push("Missing owner");
    if (!record.classification) warnings.push("Missing classification");
    if (!record.schemaId) warnings.push("Missing schema");
    if (record.quality.score < 0.75) warnings.push("Metadata quality below enterprise threshold");
    if (record.integrityHash !== this.hash(record.metadata)) errors.push("Integrity hash mismatch");

    return { errors, warnings };
  }

  registerExtension(name, handler) {
    this.assertString(name, "name");

    if (typeof handler !== "function") {
      throw new Error("Extension handler must be a function");
    }

    this.extensionRegistry.set(name, handler);

    return {
      name,
      registeredAt: this.now()
    };
  }

  async executeExtension(name, context = {}) {
    if (!this.extensionRegistry.has(name)) {
      throw new Error(`Extension not registered: ${name}`);
    }

    return this.extensionRegistry.get(name)({
      context,
      engine: this
    });
  }

  normalizeMetadata(metadata) {
    const normalized = structuredClone(metadata);

    normalized.normalizedAt = this.now();

    return Object.fromEntries(
      Object.entries(normalized).sort(([a], [b]) => a.localeCompare(b))
    );
  }

  validateAgainstSchema(metadata, schema) {
    if (!schema.fields || typeof schema.fields !== "object") {
      throw new Error("Schema must contain a fields object");
    }

    for (const [field, rule] of Object.entries(schema.fields)) {
      const value = metadata[field];

      if (rule.required && (value === undefined || value === null || value === "")) {
        throw new Error(`Missing required metadata field: ${field}`);
      }

      if (value !== undefined && rule.type && typeof value !== rule.type) {
        throw new Error(`Invalid type for ${field}: expected ${rule.type}`);
      }
    }

    return true;
  }

  evaluateQuality(metadata) {
    const keys = Object.keys(metadata);
    const filled = keys.filter(key => metadata[key] !== null && metadata[key] !== undefined && metadata[key] !== "");

    const completeness = keys.length === 0 ? 1 : filled.length / keys.length;
    const consistency = this.hasDuplicateSemanticValues(metadata) ? 0.8 : 1;
    const score = Number(((completeness * 0.7) + (consistency * 0.3)).toFixed(4));

    return {
      score,
      completeness,
      consistency,
      evaluatedAt: this.now()
    };
  }

  hasDuplicateSemanticValues(metadata) {
    const values = Object.values(metadata)
      .filter(value => typeof value === "string")
      .map(value => value.trim().toLowerCase());

    return new Set(values).size !== values.length;
  }

  appendVersion(metadataId, record) {
    if (!this.versionRegistry.has(metadataId)) {
      this.versionRegistry.set(metadataId, []);
    }

    this.versionRegistry.get(metadataId).push({
      version: record.version,
      record: this.publicRecord(record),
      createdAt: this.now()
    });
  }

  appendHistory(metadataId, action, payload) {
    if (!this.historyRegistry.has(metadataId)) {
      this.historyRegistry.set(metadataId, []);
    }

    this.historyRegistry.get(metadataId).push({
      action,
      payload: structuredClone(payload),
      timestamp: this.now()
    });
  }

  rebuildIndexesFor(metadataId, record) {
    this.removeFromIndexes(metadataId);

    for (const tag of record.tags) {
      if (!this.tagIndex.has(tag)) this.tagIndex.set(tag, new Set());
      this.tagIndex.get(tag).add(metadataId);
    }

    if (!this.classificationIndex.has(record.classification)) {
      this.classificationIndex.set(record.classification, new Set());
    }

    this.classificationIndex.get(record.classification).add(metadataId);

    if (!this.ownerIndex.has(record.owner)) {
      this.ownerIndex.set(record.owner, new Set());
    }

    this.ownerIndex.get(record.owner).add(metadataId);

    const searchable = JSON.stringify(record).toLowerCase().split(/[^a-z0-9_@.-]+/i);

    for (const token of searchable.filter(Boolean)) {
      if (!this.searchIndex.has(token)) this.searchIndex.set(token, new Set());
      this.searchIndex.get(token).add(metadataId);
    }
  }

  removeFromIndexes(metadataId) {
    for (const index of [this.tagIndex, this.classificationIndex, this.ownerIndex, this.searchIndex]) {
      for (const ids of index.values()) {
        ids.delete(metadataId);
      }
    }
  }

  incrementVersion(version) {
    const parts = String(version).split(".").map(Number);

    while (parts.length < 3) {
      parts.push(0);
    }

    parts[2] += 1;

    return parts.join(".");
  }

  hash(value) {
    const input = JSON.stringify(value);
    let hash = 0;

    for (let i = 0; i < input.length; i += 1) {
      hash = ((hash << 5) - hash) + input.charCodeAt(i);
      hash |= 0;
    }

    return `h_${Math.abs(hash)}`;
  }

  publicRecord(record) {
    return {
      ...record,
      tags: [...record.tags],
      metadata: structuredClone(record.metadata),
      provenance: structuredClone(record.provenance),
      quality: structuredClone(record.quality)
    };
  }

  async integrateMetadata(record) {
    if (this.lineageEngine?.registerMetadataNode) {
      await this.lineageEngine.registerMetadataNode(record.id, this.publicRecord(record));
    }

    if (this.dependencyGraphEngine?.syncMetadataNode) {
      await this.dependencyGraphEngine.syncMetadataNode(record.id, this.publicRecord(record));
    }

    if (this.orchestrationEngine?.notifyMetadataChange) {
      await this.orchestrationEngine.notifyMetadataChange(this.publicRecord(record));
    }

    if (this.pipelineEngine?.refreshMetadataContext) {
      await this.pipelineEngine.refreshMetadataContext(this.publicRecord(record));
    }

    if (this.executionGraphEngine?.attachMetadata) {
      await this.executionGraphEngine.attachMetadata(record.id, this.publicRecord(record));
    }

    if (this.cacheProvider?.set) {
      await this.cacheProvider.set(`scoring:metadata:${record.id}`, this.publicRecord(record));
    }

    if (this.telemetry?.track) {
      await this.telemetry.track("scoring.metadata.integrated", {
        metadataId: record.id,
        version: record.version
      });
    }

    if (this.governanceManager?.validateMetadata) {
      await this.governanceManager.validateMetadata(this.publicRecord(record));
    }

    if (this.complianceManager?.validateMetadata) {
      await this.complianceManager.validateMetadata(this.publicRecord(record));
    }
  }

  async emitAudit(action, payload) {
    if (this.auditLogger?.log) {
      await this.auditLogger.log({
        scope: "ScoringEngineMetadataEngine",
        action,
        payload,
        timestamp: this.now()
      });
    }
  }
}