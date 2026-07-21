/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceCatalogEngine.js
 *
 * Enterprise engine responsible for immutable data catalog management,
 * indexing, search, discovery, ownership, stewardship, glossary integration,
 * lifecycle, certification, governance hooks, lineage/dependency integration,
 * telemetry, validation, and event emission.
 */

export class DataSourceCatalogEngine {
  constructor({
    metadataEngine,
    lineageEngine,
    dependencyGraphEngine,
    executionGraphEngine,
    pipelineEngine,
    repository,
    eventBus,
    telemetry,
    logger,
    validators = [],
    enrichers = [],
    classifiers = [],
    searchProviders = [],
    glossaryProvider = null,
    governanceProvider = null,
    approvalProvider = null,
    clock = () => new Date()
  } = {}) {
    this.metadataEngine = metadataEngine;
    this.lineageEngine = lineageEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.pipelineEngine = pipelineEngine;

    this.repository = repository || new InMemoryCatalogRepository();
    this.eventBus = eventBus || new CatalogEventBus();
    this.telemetry = telemetry || new CatalogTelemetry();
    this.logger = logger || console;

    this.validators = [...validators];
    this.enrichers = [...enrichers];
    this.classifiers = [...classifiers];
    this.searchProviders = [...searchProviders];

    this.glossaryProvider = glossaryProvider;
    this.governanceProvider = governanceProvider;
    this.approvalProvider = approvalProvider;
    this.clock = clock;
  }

  async registerAsset(assetInput, context = {}) {
    const executionContext = immutableExecutionContext(context);
    const now = this.clock().toISOString();

    const baseAsset = normalizeAsset(assetInput, now);
    await this.#validateAsset(baseAsset, executionContext);

    const enrichedAsset = await this.#enrichAsset(baseAsset, executionContext);
    const classifiedAsset = await this.#classifyAsset(enrichedAsset, executionContext);
    const integratedAsset = await this.#integrateMetadata(classifiedAsset, executionContext);
    const relationshipAwareAsset = await this.#integrateRelationships(integratedAsset, executionContext);

    const finalAsset = deepFreeze({
      ...relationshipAwareAsset,
      catalog: {
        ...relationshipAwareAsset.catalog,
        registeredAt: relationshipAwareAsset.catalog?.registeredAt || now,
        updatedAt: now,
        version: relationshipAwareAsset.catalog?.version || 1,
        provenance: appendProvenance(
          relationshipAwareAsset.catalog?.provenance,
          'asset.registered',
          executionContext,
          now
        )
      }
    });

    await this.repository.save(finalAsset);
    await this.repository.index(finalAsset);

    await this.#emit('catalog.asset.registered', {
      assetId: finalAsset.id,
      assetType: finalAsset.type,
      version: finalAsset.catalog.version
    }, executionContext);

    this.telemetry.increment('catalog.assets.registered');
    return finalAsset;
  }

  async updateAsset(assetId, patch, context = {}) {
    const executionContext = immutableExecutionContext(context);
    const existing = await this.#requireAsset(assetId);
    const now = this.clock().toISOString();

    const merged = deepFreeze({
      ...existing,
      ...patch,
      id: existing.id,
      catalog: {
        ...existing.catalog,
        ...(patch.catalog || {}),
        version: Number(existing.catalog?.version || 1) + 1,
        updatedAt: now,
        provenance: appendProvenance(
          existing.catalog?.provenance,
          'asset.updated',
          executionContext,
          now
        )
      }
    });

    await this.#validateAsset(merged, executionContext);

    const enriched = await this.#enrichAsset(merged, executionContext);
    const classified = await this.#classifyAsset(enriched, executionContext);

    await this.repository.save(classified);
    await this.repository.index(classified);

    await this.#emit('catalog.asset.updated', {
      assetId,
      version: classified.catalog.version
    }, executionContext);

    this.telemetry.increment('catalog.assets.updated');
    return classified;
  }

  async getAsset(assetId) {
    return this.#requireAsset(assetId);
  }

  async removeAsset(assetId, context = {}) {
    const executionContext = immutableExecutionContext(context);
    const existing = await this.#requireAsset(assetId);
    const now = this.clock().toISOString();

    const retired = deepFreeze({
      ...existing,
      lifecycle: {
        ...(existing.lifecycle || {}),
        status: 'retired',
        retiredAt: now
      },
      catalog: {
        ...existing.catalog,
        version: Number(existing.catalog?.version || 1) + 1,
        updatedAt: now,
        provenance: appendProvenance(
          existing.catalog?.provenance,
          'asset.retired',
          executionContext,
          now
        )
      }
    });

    await this.repository.save(retired);
    await this.repository.index(retired);

    await this.#emit('catalog.asset.retired', { assetId }, executionContext);
    this.telemetry.increment('catalog.assets.retired');

    return retired;
  }

  async search(query = {}, context = {}) {
    const executionContext = immutableExecutionContext(context);
    const normalizedQuery = deepFreeze({
      text: query.text || '',
      facets: query.facets || {},
      semantic: Boolean(query.semantic),
      limit: query.limit || 50,
      offset: query.offset || 0,
      sort: query.sort || 'relevance'
    });

    const repositoryResults = await this.repository.search(normalizedQuery);

    const providerResults = [];
    for (const provider of this.searchProviders) {
      if (typeof provider.search === 'function') {
        providerResults.push(...await provider.search(normalizedQuery, executionContext));
      }
    }

    const results = deduplicateById([...repositoryResults, ...providerResults]);

    await this.#emit('catalog.search.executed', {
      query: normalizedQuery,
      resultCount: results.length
    }, executionContext);

    this.telemetry.increment('catalog.search.executed');

    return deepFreeze({
      query: normalizedQuery,
      results,
      total: results.length
    });
  }

  async discoverAssets(discoveryInput = {}, context = {}) {
    const executionContext = immutableExecutionContext(context);
    const discovered = [];

    if (this.metadataEngine?.discoverAssets) {
      discovered.push(...await this.metadataEngine.discoverAssets(discoveryInput, executionContext));
    }

    if (this.pipelineEngine?.discoverAssets) {
      discovered.push(...await this.pipelineEngine.discoverAssets(discoveryInput, executionContext));
    }

    const registered = [];
    for (const asset of discovered) {
      registered.push(await this.registerAsset(asset, executionContext));
    }

    await this.#emit('catalog.discovery.completed', {
      discoveredCount: discovered.length,
      registeredCount: registered.length
    }, executionContext);

    this.telemetry.increment('catalog.discovery.completed');

    return deepFreeze(registered);
  }

  async synchronizeMetadata(assetId, context = {}) {
    const executionContext = immutableExecutionContext(context);
    const asset = await this.#requireAsset(assetId);

    if (!this.metadataEngine?.getMetadata) {
      return asset;
    }

    const metadata = await this.metadataEngine.getMetadata(assetId, executionContext);
    return this.updateAsset(assetId, {
      metadata: {
        ...(asset.metadata || {}),
        ...(metadata || {})
      }
    }, executionContext);
  }

  async certifyAsset(assetId, certification = {}, context = {}) {
    const executionContext = immutableExecutionContext(context);

    if (this.approvalProvider?.requestCertification) {
      await this.approvalProvider.requestCertification(assetId, certification, executionContext);
    }

    return this.updateAsset(assetId, {
      certification: {
        status: certification.status || 'certified',
        certifiedBy: certification.certifiedBy || executionContext.actor || 'system',
        certifiedAt: this.clock().toISOString(),
        notes: certification.notes || null
      }
    }, executionContext);
  }

  async assignOwnership(assetId, ownership = {}, context = {}) {
    return this.updateAsset(assetId, {
      ownership: {
        owner: ownership.owner,
        steward: ownership.steward,
        domain: ownership.domain,
        businessUnit: ownership.businessUnit,
        accountabilityModel: ownership.accountabilityModel || 'data-owner-steward'
      }
    }, context);
  }

  async tagAsset(assetId, tags = [], context = {}) {
    const asset = await this.#requireAsset(assetId);
    const mergedTags = [...new Set([...(asset.tags || []), ...tags])];

    return this.updateAsset(assetId, { tags: mergedTags }, context);
  }

  async classifyAsset(assetId, classifications = [], context = {}) {
    const asset = await this.#requireAsset(assetId);
    const merged = deduplicateClassifications([
      ...(asset.classifications || []),
      ...classifications
    ]);

    return this.updateAsset(assetId, { classifications: merged }, context);
  }

  async validateConsistency(context = {}) {
    const executionContext = immutableExecutionContext(context);
    const assets = await this.repository.list();

    const issues = [];

    for (const asset of assets) {
      if (!asset.id) issues.push({ severity: 'critical', assetId: null, message: 'Missing asset id' });
      if (!asset.type) issues.push({ severity: 'high', assetId: asset.id, message: 'Missing asset type' });
      if (!asset.catalog?.version) issues.push({ severity: 'medium', assetId: asset.id, message: 'Missing catalog version' });

      if (asset.relationships?.dependencies) {
        for (const dependencyId of asset.relationships.dependencies) {
          const dependency = await this.repository.findById(dependencyId);
          if (!dependency) {
            issues.push({
              severity: 'high',
              assetId: asset.id,
              message: `Missing dependency asset ${dependencyId}`
            });
          }
        }
      }
    }

    await this.#emit('catalog.consistency.validated', {
      assetCount: assets.length,
      issueCount: issues.length
    }, executionContext);

    return deepFreeze({
      valid: issues.length === 0,
      issues
    });
  }

  async metrics() {
    const assets = await this.repository.list();

    const byType = {};
    const byLifecycle = {};
    const certified = assets.filter(asset => asset.certification?.status === 'certified').length;

    for (const asset of assets) {
      byType[asset.type] = (byType[asset.type] || 0) + 1;
      const status = asset.lifecycle?.status || 'active';
      byLifecycle[status] = (byLifecycle[status] || 0) + 1;
    }

    return deepFreeze({
      totalAssets: assets.length,
      certifiedAssets: certified,
      byType,
      byLifecycle,
      telemetry: this.telemetry.snapshot()
    });
  }

  async #validateAsset(asset, context) {
    assertString(asset.id, 'Asset id is required');
    assertString(asset.name, 'Asset name is required');
    assertString(asset.type, 'Asset type is required');

    for (const validator of this.validators) {
      if (typeof validator.validate === 'function') {
        const result = await validator.validate(asset, context);
        if (result === false) {
          throw new CatalogValidationError(`Asset validation failed for ${asset.id}`);
        }
        if (result?.valid === false) {
          throw new CatalogValidationError(result.message || `Asset validation failed for ${asset.id}`);
        }
      }
    }

    if (this.governanceProvider?.validateAsset) {
      const governanceResult = await this.governanceProvider.validateAsset(asset, context);
      if (governanceResult?.valid === false) {
        throw new CatalogValidationError(governanceResult.message || `Governance validation failed for ${asset.id}`);
      }
    }
  }

  async #enrichAsset(asset, context) {
    let current = asset;

    if (this.glossaryProvider?.enrichAsset) {
      current = {
        ...current,
        glossary: await this.glossaryProvider.enrichAsset(current, context)
      };
    }

    for (const enricher of this.enrichers) {
      if (typeof enricher.enrich === 'function') {
        current = await enricher.enrich(current, context);
      }
    }

    return deepFreeze(current);
  }

  async #classifyAsset(asset, context) {
    let classifications = [...(asset.classifications || [])];

    for (const classifier of this.classifiers) {
      if (typeof classifier.classify === 'function') {
        const result = await classifier.classify(asset, context);
        if (Array.isArray(result)) classifications.push(...result);
      }
    }

    return deepFreeze({
      ...asset,
      classifications: deduplicateClassifications(classifications)
    });
  }

  async #integrateMetadata(asset, context) {
    if (!this.metadataEngine?.getMetadata) return asset;

    const metadata = await this.metadataEngine.getMetadata(asset.id, context);

    return deepFreeze({
      ...asset,
      metadata: {
        ...(asset.metadata || {}),
        ...(metadata || {})
      }
    });
  }

  async #integrateRelationships(asset, context) {
    const relationships = {
      ...(asset.relationships || {})
    };

    if (this.dependencyGraphEngine?.getDependencies) {
      relationships.dependencies = await this.dependencyGraphEngine.getDependencies(asset.id, context);
    }

    if (this.lineageEngine?.getLineage) {
      relationships.lineage = await this.lineageEngine.getLineage(asset.id, context);
    }

    if (this.executionGraphEngine?.getExecutionReferences) {
      relationships.executionReferences = await this.executionGraphEngine.getExecutionReferences(asset.id, context);
    }

    return deepFreeze({
      ...asset,
      relationships
    });
  }

  async #requireAsset(assetId) {
    const asset = await this.repository.findById(assetId);
    if (!asset) {
      throw new CatalogNotFoundError(`Catalog asset not found: ${assetId}`);
    }
    return asset;
  }

  async #emit(type, payload, context) {
    await this.eventBus.emit(type, deepFreeze({
      type,
      payload,
      context,
      emittedAt: this.clock().toISOString()
    }));
  }
}

class InMemoryCatalogRepository {
  constructor() {
    this.assets = new Map();
    this.indexes = new Map();
    this.lock = Promise.resolve();
  }

  async save(asset) {
    return this.#withLock(async () => {
      this.assets.set(asset.id, deepFreeze(asset));
      return asset;
    });
  }

  async findById(assetId) {
    return this.assets.get(assetId) || null;
  }

  async list() {
    return deepFreeze([...this.assets.values()]);
  }

  async index(asset) {
    return this.#withLock(async () => {
      const tokens = tokenize([
        asset.id,
        asset.name,
        asset.type,
        asset.description,
        ...(asset.tags || []),
        ...(asset.classifications || []).map(item => item.name || item.code || '')
      ].join(' '));

      for (const token of tokens) {
        if (!this.indexes.has(token)) this.indexes.set(token, new Set());
        this.indexes.get(token).add(asset.id);
      }
    });
  }

  async search(query) {
    const allAssets = [...this.assets.values()];

    let results = allAssets;

    if (query.text) {
      const tokens = tokenize(query.text);
      const matchingIds = new Set();

      for (const token of tokens) {
        const ids = this.indexes.get(token);
        if (ids) {
          for (const id of ids) matchingIds.add(id);
        }
      }

      results = results.filter(asset => matchingIds.has(asset.id));
    }

    if (query.facets && Object.keys(query.facets).length > 0) {
      results = results.filter(asset => matchesFacets(asset, query.facets));
    }

    return deepFreeze(results.slice(query.offset, query.offset + query.limit));
  }

  async #withLock(operation) {
    const next = this.lock.then(operation, operation);
    this.lock = next.catch(() => {});
    return next;
  }
}

class CatalogEventBus {
  constructor() {
    this.handlers = new Map();
  }

  on(type, handler) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type).add(handler);

    return () => this.handlers.get(type)?.delete(handler);
  }

  async emit(type, event) {
    const handlers = this.handlers.get(type) || new Set();
    for (const handler of handlers) {
      await handler(event);
    }
  }
}

class CatalogTelemetry {
  constructor() {
    this.counters = new Map();
  }

  increment(metric, value = 1) {
    this.counters.set(metric, (this.counters.get(metric) || 0) + value);
  }

  snapshot() {
    return Object.fromEntries(this.counters.entries());
  }
}

export class CatalogValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CatalogValidationError';
  }
}

export class CatalogNotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CatalogNotFoundError';
  }
}

function normalizeAsset(input, now) {
  const id = input.id || createStableAssetId(input);

  return deepFreeze({
    id,
    name: input.name,
    type: input.type,
    description: input.description || '',
    domain: input.domain || null,
    source: input.source || null,
    schema: input.schema || null,
    metadata: input.metadata || {},
    relationships: input.relationships || {},
    ownership: input.ownership || {},
    lifecycle: input.lifecycle || { status: 'active' },
    quality: input.quality || {},
    profiling: input.profiling || {},
    popularity: input.popularity || { score: 0 },
    usage: input.usage || { reads: 0, writes: 0, lastAccessedAt: null },
    tags: input.tags || [],
    classifications: input.classifications || [],
    certification: input.certification || { status: 'uncertified' },
    glossary: input.glossary || null,
    catalog: {
      ...(input.catalog || {}),
      registeredAt: input.catalog?.registeredAt || now,
      updatedAt: input.catalog?.updatedAt || now,
      version: input.catalog?.version || 1,
      immutable: true
    }
  });
}

function immutableExecutionContext(context = {}) {
  return deepFreeze({
    actor: context.actor || 'system',
    tenantId: context.tenantId || 'default',
    correlationId: context.correlationId || createCorrelationId(),
    permissions: context.permissions || [],
    requestId: context.requestId || null,
    metadata: context.metadata || {}
  });
}

function appendProvenance(existing = [], action, context, timestamp) {
  return deepFreeze([
    ...existing,
    {
      action,
      actor: context.actor,
      tenantId: context.tenantId,
      correlationId: context.correlationId,
      timestamp
    }
  ]);
}

function assertString(value, message) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new CatalogValidationError(message);
  }
}

function tokenize(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[^a-z0-9À-ÿ_.-]+/gi)
    .map(token => token.trim())
    .filter(Boolean);
}

function matchesFacets(asset, facets) {
  return Object.entries(facets).every(([key, expected]) => {
    const actual = getPath(asset, key);
    if (Array.isArray(expected)) return expected.includes(actual);
    return actual === expected;
  });
}

function getPath(object, path) {
  return String(path)
    .split('.')
    .reduce((current, part) => current?.[part], object);
}

function deduplicateById(items) {
  return deepFreeze([...new Map(items.map(item => [item.id, item])).values()]);
}

function deduplicateClassifications(items) {
  const key = item => item.code || item.name || JSON.stringify(item);
  return deepFreeze([...new Map(items.map(item => [key(item), item])).values()]);
}

function createStableAssetId(input) {
  const base = `${input.type || 'asset'}:${input.name || 'unnamed'}:${input.source?.id || input.source || ''}`;
  return `asset_${hashString(base)}`;
}

function createCorrelationId() {
  return `corr_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function hashString(value) {
  let hash = 0;
  const text = String(value);

  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i);
    hash |= 0;
  }

  return Math.abs(hash).toString(36);
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }

  Object.freeze(value);

  for (const key of Object.keys(value)) {
    deepFreeze(value[key]);
  }

  return value;
}

export default DataSourceCatalogEngine;