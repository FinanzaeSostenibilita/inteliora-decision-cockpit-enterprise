/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceMetadataEngine.js
 */

export class DataSourceMetadataEngine {
  constructor({
    repository,
    lineageEngine = null,
    telemetry = null,
    eventBus = null,
    validators = [],
    classifiers = [],
    enrichers = [],
    indexers = [],
    synchronizers = [],
    governancePolicies = [],
    clock = () => new Date()
  } = {}) {
    if (!repository) {
      throw new Error("DataSourceMetadataEngine requires a metadata repository");
    }

    this.repository = repository;
    this.lineageEngine = lineageEngine;
    this.telemetry = telemetry;
    this.eventBus = eventBus;
    this.validators = Object.freeze([...validators]);
    this.classifiers = Object.freeze([...classifiers]);
    this.enrichers = Object.freeze([...enrichers]);
    this.indexers = Object.freeze([...indexers]);
    this.synchronizers = Object.freeze([...synchronizers]);
    this.governancePolicies = Object.freeze([...governancePolicies]);
    this.clock = clock;

    Object.freeze(this);
  }

  async registerMetadata(input, executionContext = {}) {
    const context = this.#freezeContext(executionContext);
    const timestamp = this.clock().toISOString();

    const metadata = this.#freezeMetadata({
      id: input.id,
      sourceId: input.sourceId,
      entityName: input.entityName,
      version: input.version || "1.0.0",
      technical: input.technical || {},
      business: input.business || {},
      operational: input.operational || {},
      semantic: input.semantic || {},
      schema: input.schema || {},
      dictionary: input.dictionary || {},
      glossary: input.glossary || {},
      tags: input.tags || [],
      classifications: input.classifications || [],
      lineage: input.lineage || {},
      quality: input.quality || {},
      provenance: {
        createdAt: timestamp,
        createdBy: context.actor || "system",
        origin: input.origin || "metadata-engine",
        correlationId: context.correlationId || null
      },
      lifecycle: {
        status: input.status || "active",
        createdAt: timestamp,
        updatedAt: timestamp
      }
    });

    await this.#validate(metadata, context);
    const classified = await this.#classify(metadata, context);
    const enriched = await this.#enrich(classified, context);
    await this.#applyGovernance(enriched, context);

    const saved = await this.repository.save(enriched, context);

    await this.#index(saved, context);
    await this.#sync(saved, context);
    await this.#integrateLineage(saved, context);

    this.#emit("metadata.registered", saved, context);
    this.#metric("metadata_registered", { sourceId: saved.sourceId });

    return saved;
  }

  async getMetadata(metadataId, executionContext = {}) {
    const context = this.#freezeContext(executionContext);
    const metadata = await this.repository.getById(metadataId, context);

    if (!metadata) {
      throw new Error(`Metadata not found: ${metadataId}`);
    }

    this.#metric("metadata_read", { metadataId });
    return this.#freezeMetadata(metadata);
  }

  async updateMetadata(metadataId, patch, executionContext = {}) {
    const context = this.#freezeContext(executionContext);
    const current = await this.getMetadata(metadataId, context);

    const timestamp = this.clock().toISOString();

    const evolved = this.#freezeMetadata({
      ...current,
      ...patch,
      id: current.id,
      sourceId: current.sourceId,
      version: this.#nextVersion(current.version),
      provenance: {
        ...current.provenance,
        updatedBy: context.actor || "system",
        updatedAt: timestamp,
        previousVersion: current.version,
        correlationId: context.correlationId || null
      },
      lifecycle: {
        ...current.lifecycle,
        updatedAt: timestamp
      }
    });

    await this.#validate(evolved, context);
    const classified = await this.#classify(evolved, context);
    const enriched = await this.#enrich(classified, context);
    await this.#applyGovernance(enriched, context);

    const saved = await this.repository.saveVersion(metadataId, enriched, context);

    await this.#index(saved, context);
    await this.#sync(saved, context);
    await this.#integrateLineage(saved, context);

    this.#emit("metadata.updated", saved, context);
    this.#metric("metadata_updated", { metadataId, version: saved.version });

    return saved;
  }

  async evolveSchema(metadataId, schemaEvolution, executionContext = {}) {
    const context = this.#freezeContext(executionContext);
    const current = await this.getMetadata(metadataId, context);

    const evolvedSchema = this.#freezeMetadata({
      ...current.schema,
      evolution: [
        ...(current.schema?.evolution || []),
        {
          ...schemaEvolution,
          appliedAt: this.clock().toISOString(),
          appliedBy: context.actor || "system"
        }
      ],
      current: schemaEvolution.targetSchema || current.schema?.current || {}
    });

    return this.updateMetadata(metadataId, { schema: evolvedSchema }, context);
  }

  async searchMetadata(query, executionContext = {}) {
    const context = this.#freezeContext(executionContext);

    const result = await this.repository.search(
      {
        text: query.text || "",
        sourceId: query.sourceId || null,
        tags: query.tags || [],
        classifications: query.classifications || [],
        businessTerms: query.businessTerms || [],
        schemaFields: query.schemaFields || [],
        status: query.status || "active",
        limit: query.limit || 50,
        offset: query.offset || 0
      },
      context
    );

    this.#metric("metadata_search", { text: query.text || "" });

    return Object.freeze({
      items: Object.freeze((result.items || []).map(item => this.#freezeMetadata(item))),
      total: result.total || 0,
      limit: query.limit || 50,
      offset: query.offset || 0
    });
  }

  async discoverMetadata(discoveryRequest, executionContext = {}) {
    const context = this.#freezeContext(executionContext);

    const discovered = await this.repository.discover(
      {
        sourceId: discoveryRequest.sourceId,
        strategy: discoveryRequest.strategy || "schema-first",
        includeOperationalSignals: discoveryRequest.includeOperationalSignals !== false,
        includeProfiling: discoveryRequest.includeProfiling !== false
      },
      context
    );

    const immutable = Object.freeze(
      discovered.map(item => this.#freezeMetadata(item))
    );

    this.#emit("metadata.discovered", { sourceId: discoveryRequest.sourceId, count: immutable.length }, context);
    this.#metric("metadata_discovered", { sourceId: discoveryRequest.sourceId, count: immutable.length });

    return immutable;
  }

  async validateConsistency(metadataId, executionContext = {}) {
    const context = this.#freezeContext(executionContext);
    const metadata = await this.getMetadata(metadataId, context);

    const issues = [];

    if (!metadata.technical || Object.keys(metadata.technical).length === 0) {
      issues.push("Missing technical metadata");
    }

    if (!metadata.business || Object.keys(metadata.business).length === 0) {
      issues.push("Missing business metadata");
    }

    if (!metadata.schema || Object.keys(metadata.schema).length === 0) {
      issues.push("Missing schema metadata");
    }

    if (metadata.glossary?.terms && !Array.isArray(metadata.glossary.terms)) {
      issues.push("Glossary terms must be an array");
    }

    const result = Object.freeze({
      metadataId,
      valid: issues.length === 0,
      issues: Object.freeze(issues),
      checkedAt: this.clock().toISOString()
    });

    this.#emit("metadata.consistency.checked", result, context);
    this.#metric("metadata_consistency_checked", { metadataId, valid: result.valid });

    return result;
  }

  async profileMetadata(metadataId, executionContext = {}) {
    const context = this.#freezeContext(executionContext);
    const metadata = await this.getMetadata(metadataId, context);

    const profile = Object.freeze({
      metadataId,
      sourceId: metadata.sourceId,
      fieldCount: Object.keys(metadata.schema?.fields || {}).length,
      tagCount: metadata.tags?.length || 0,
      classificationCount: metadata.classifications?.length || 0,
      hasBusinessGlossary: Boolean(metadata.glossary && Object.keys(metadata.glossary).length),
      hasLineage: Boolean(metadata.lineage && Object.keys(metadata.lineage).length),
      qualityScore: metadata.quality?.score ?? null,
      profiledAt: this.clock().toISOString()
    });

    this.#emit("metadata.profiled", profile, context);
    this.#metric("metadata_profiled", { metadataId });

    return profile;
  }

  async retireMetadata(metadataId, executionContext = {}) {
    const context = this.#freezeContext(executionContext);

    return this.updateMetadata(
      metadataId,
      {
        lifecycle: {
          status: "retired",
          retiredAt: this.clock().toISOString(),
          retiredBy: context.actor || "system"
        }
      },
      context
    );
  }

  async #validate(metadata, context) {
    for (const validator of this.validators) {
      const result = await validator.validate(metadata, context);
      if (result !== true) {
        throw new Error(`Metadata validation failed: ${result}`);
      }
    }
  }

  async #classify(metadata, context) {
    let current = metadata;

    for (const classifier of this.classifiers) {
      current = this.#freezeMetadata(await classifier.classify(current, context));
    }

    return current;
  }

  async #enrich(metadata, context) {
    let current = metadata;

    for (const enricher of this.enrichers) {
      current = this.#freezeMetadata(await enricher.enrich(current, context));
    }

    return current;
  }

  async #index(metadata, context) {
    for (const indexer of this.indexers) {
      await indexer.index(metadata, context);
    }
  }

  async #sync(metadata, context) {
    for (const synchronizer of this.synchronizers) {
      await synchronizer.sync(metadata, context);
    }
  }

  async #applyGovernance(metadata, context) {
    for (const policy of this.governancePolicies) {
      const result = await policy.evaluate(metadata, context);
      if (result !== true) {
        throw new Error(`Metadata governance policy rejected operation: ${result}`);
      }
    }
  }

  async #integrateLineage(metadata, context) {
    if (!this.lineageEngine || typeof this.lineageEngine.registerMetadataLineage !== "function") {
      return;
    }

    await this.lineageEngine.registerMetadataLineage(
      {
        metadataId: metadata.id,
        sourceId: metadata.sourceId,
        entityName: metadata.entityName,
        schema: metadata.schema,
        lineage: metadata.lineage,
        version: metadata.version
      },
      context
    );
  }

  #nextVersion(version) {
    const parts = String(version || "1.0.0").split(".").map(Number);
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;

    return `${major}.${minor}.${patch}`;
  }

  #freezeContext(context) {
    return this.#deepFreeze({
      ...context,
      timestamp: context.timestamp || this.clock().toISOString()
    });
  }

  #freezeMetadata(metadata) {
    if (!metadata.id) {
      throw new Error("Metadata requires id");
    }

    if (!metadata.sourceId) {
      throw new Error("Metadata requires sourceId");
    }

    if (!metadata.entityName) {
      throw new Error("Metadata requires entityName");
    }

    return this.#deepFreeze(metadata);
  }

  #deepFreeze(value) {
    if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
      return value;
    }

    Object.getOwnPropertyNames(value).forEach(property => {
      this.#deepFreeze(value[property]);
    });

    return Object.freeze(value);
  }

  #emit(eventName, payload, context) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, Object.freeze({ payload, context }));
    }
  }

  #metric(name, labels = {}) {
    if (this.telemetry && typeof this.telemetry.increment === "function") {
      this.telemetry.increment(name, labels);
    }
  }
}

export default DataSourceMetadataEngine;