/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * ScoringEngineSearchEngine.js
 *
 * Enterprise Search Engine centrale per gli Scoring Engines.
 */

export class ScoringEngineSearchEngine {
  constructor(dependencies = {}) {
    this.registry = dependencies.registry;
    this.catalogEngine = dependencies.catalogEngine;
    this.metadataEngine = dependencies.metadataEngine;
    this.lineageEngine = dependencies.lineageEngine;
    this.dependencyGraphEngine = dependencies.dependencyGraphEngine;
    this.queryEngine = dependencies.queryEngine;
    this.cache = dependencies.cache;
    this.audit = dependencies.audit;
    this.telemetry = dependencies.telemetry;
    this.monitoring = dependencies.monitoring;
    this.compliance = dependencies.compliance;
    this.governance = dependencies.governance;
    this.logger = dependencies.logger || console;

    this.searchProviders = new Map();
    this.searchTemplates = new Map();
    this.preparedSearches = new Map();
    this.indexes = new Map();
    this.extensions = new Map();
    this.metrics = new Map();

    this.lifecycleState = 'initialized';
    this.createdAt = new Date().toISOString();

    Object.freeze(this.createdAt);
  }

  initialize() {
    this.lifecycleState = 'active';
    this._emitTelemetry('search.engine.initialized', {
      createdAt: this.createdAt
    });
    return this._buildResult(true, 'Search engine initialized');
  }

  shutdown() {
    this.lifecycleState = 'shutdown';
    this.searchProviders.clear();
    this.searchTemplates.clear();
    this.preparedSearches.clear();
    this.indexes.clear();
    this.extensions.clear();

    this._emitTelemetry('search.engine.shutdown', {});
    return this._buildResult(true, 'Search engine shutdown completed');
  }

  registerProvider(name, provider) {
    this._assertActive();
    this._assertNonEmptyString(name, 'Provider name is required');

    if (!provider || typeof provider.search !== 'function') {
      throw new Error(`Search provider "${name}" must expose a search(context) function`);
    }

    this.searchProviders.set(name, Object.freeze({ name, provider }));
    this._audit('search.provider.registered', { name });

    return this._buildResult(true, `Search provider "${name}" registered`);
  }

  unregisterProvider(name) {
    this._assertActive();
    this.searchProviders.delete(name);
    this._audit('search.provider.unregistered', { name });

    return this._buildResult(true, `Search provider "${name}" unregistered`);
  }

  registerTemplate(name, template) {
    this._assertActive();
    this._assertNonEmptyString(name, 'Template name is required');

    if (!template || typeof template !== 'object') {
      throw new Error(`Search template "${name}" must be an object`);
    }

    this.searchTemplates.set(name, Object.freeze({ ...template }));
    this._audit('search.template.registered', { name });

    return this._buildResult(true, `Search template "${name}" registered`);
  }

  prepareSearch(name, definition) {
    this._assertActive();
    this._assertNonEmptyString(name, 'Prepared search name is required');

    const normalized = this._normalizeSearch(definition);
    const validation = this._validateSearch(normalized);

    if (!validation.valid) {
      throw new Error(`Invalid prepared search "${name}": ${validation.errors.join('; ')}`);
    }

    const plan = this._createExecutionPlan(normalized);
    this.preparedSearches.set(name, Object.freeze({ definition: normalized, plan }));

    this._audit('search.prepared.registered', { name });

    return this._buildResult(true, `Prepared search "${name}" registered`, { plan });
  }

  executePreparedSearch(name, parameters = {}, options = {}) {
    this._assertActive();

    const prepared = this.preparedSearches.get(name);
    if (!prepared) {
      throw new Error(`Prepared search "${name}" not found`);
    }

    const boundDefinition = this._bindParameters(prepared.definition, parameters);
    return this.search(boundDefinition, options);
  }

  search(definition = {}, options = {}) {
    this._assertActive();

    const startedAt = performance.now();

    const parsed = this._parseSearch(definition);
    const normalized = this._normalizeSearch(parsed);
    const validation = this._validateSearch(normalized);

    if (!validation.valid) {
      return this._buildResult(false, 'Search validation failed', {
        errors: validation.errors
      });
    }

    const cacheKey = this._createCacheKey(normalized, options);
    const cached = this._readCache(cacheKey);

    if (cached) {
      this._collectMetrics('cacheHit', startedAt);
      return cached;
    }

    const optimized = this._optimizeSearch(normalized);
    const plan = this._createExecutionPlan(optimized);
    const context = this._createExecutionContext(optimized, plan, options);

    this._applyGovernance(context);
    this._applyCompliance(context);

    const rawResults = this._executePlan(context);
    const projected = this._projectResults(rawResults, context);
    const ranked = this._rankResults(projected, context);
    const filtered = this._applyFacetsAndFilters(ranked, context);
    const sorted = this._sortResults(filtered, context);
    const paginated = this._paginate(sorted, context);

    const response = this._buildSearchResponse({
      context,
      plan,
      results: paginated,
      total: filtered.length,
      elapsedMs: performance.now() - startedAt
    });

    this._writeCache(cacheKey, response, context);
    this._collectMetrics('searchExecuted', startedAt);
    this._audit('search.executed', {
      query: context.query,
      mode: context.mode,
      total: response.total,
      elapsedMs: response.elapsedMs
    });

    return response;
  }

  autocomplete(input, options = {}) {
    this._assertActive();

    const value = String(input || '').trim().toLowerCase();
    if (!value) {
      return this._buildResult(true, 'Autocomplete completed', { suggestions: [] });
    }

    const suggestions = [];

    for (const templateName of this.searchTemplates.keys()) {
      if (templateName.toLowerCase().startsWith(value)) {
        suggestions.push({ type: 'template', value: templateName });
      }
    }

    for (const providerName of this.searchProviders.keys()) {
      if (providerName.toLowerCase().startsWith(value)) {
        suggestions.push({ type: 'provider', value: providerName });
      }
    }

    const max = Number.isInteger(options.limit) ? options.limit : 10;

    return this._buildResult(true, 'Autocomplete completed', {
      suggestions: suggestions.slice(0, max)
    });
  }

  suggest(definition = {}, options = {}) {
    const normalized = this._normalizeSearch(definition);
    const terms = this._expandQuery(normalized.query || '');

    return this._buildResult(true, 'Search suggestions generated', {
      suggestions: terms.slice(0, options.limit || 10)
    });
  }

  registerIndex(name, indexDefinition) {
    this._assertActive();
    this._assertNonEmptyString(name, 'Index name is required');

    const index = Object.freeze({
      name,
      fields: Array.isArray(indexDefinition.fields) ? [...indexDefinition.fields] : [],
      source: indexDefinition.source || 'default',
      strategy: indexDefinition.strategy || 'standard',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    this.indexes.set(name, index);
    this._audit('search.index.registered', { name });

    return this._buildResult(true, `Search index "${name}" registered`, { index });
  }

  invalidateCache(criteria = {}) {
    if (!this.cache || typeof this.cache.invalidate !== 'function') {
      return this._buildResult(true, 'No cache adapter configured');
    }

    this.cache.invalidate(criteria);
    this._audit('search.cache.invalidated', criteria);

    return this._buildResult(true, 'Search cache invalidated');
  }

  registerExtension(name, extension) {
    this._assertActive();
    this._assertNonEmptyString(name, 'Extension name is required');

    if (!extension || typeof extension !== 'object') {
      throw new Error(`Extension "${name}" must be an object`);
    }

    this.extensions.set(name, Object.freeze(extension));
    this._audit('search.extension.registered', { name });

    return this._buildResult(true, `Extension "${name}" registered`);
  }

  health() {
    const providers = [...this.searchProviders.keys()];
    const indexes = [...this.indexes.keys()];

    return this._buildResult(true, 'Search engine health analysis completed', {
      lifecycleState: this.lifecycleState,
      providers,
      indexes,
      templates: [...this.searchTemplates.keys()],
      preparedSearches: [...this.preparedSearches.keys()],
      extensions: [...this.extensions.keys()],
      metrics: Object.fromEntries(this.metrics)
    });
  }

  statistics() {
    return this._buildResult(true, 'Search statistics collected', {
      metrics: Object.fromEntries(this.metrics),
      providers: this.searchProviders.size,
      indexes: this.indexes.size,
      templates: this.searchTemplates.size,
      preparedSearches: this.preparedSearches.size
    });
  }

  _parseSearch(definition) {
    if (typeof definition === 'string') {
      return { query: definition };
    }

    if (!definition || typeof definition !== 'object') {
      return {};
    }

    if (definition.template) {
      const template = this.searchTemplates.get(definition.template);
      if (!template) {
        throw new Error(`Search template "${definition.template}" not found`);
      }

      return {
        ...template,
        ...definition,
        filters: {
          ...(template.filters || {}),
          ...(definition.filters || {})
        }
      };
    }

    return { ...definition };
  }

  _normalizeSearch(definition) {
    const mode = definition.mode || 'hybrid';

    return {
      id: definition.id || this._createId(),
      query: String(definition.query || '').trim(),
      mode,
      sources: this._normalizeArray(definition.sources, ['catalog', 'metadata']),
      providers: this._normalizeArray(definition.providers, []),
      filters: definition.filters || {},
      facets: this._normalizeArray(definition.facets, []),
      projection: this._normalizeArray(definition.projection, []),
      sort: this._normalizeArray(definition.sort, []),
      pagination: {
        page: Math.max(1, Number(definition.pagination?.page || 1)),
        pageSize: Math.min(500, Math.max(1, Number(definition.pagination?.pageSize || 25)))
      },
      ranking: {
        strategy: definition.ranking?.strategy || 'relevance',
        weights: definition.ranking?.weights || {}
      },
      recursive: Boolean(definition.recursive),
      graph: Boolean(definition.graph),
      federated: Boolean(definition.federated),
      distributed: Boolean(definition.distributed),
      hierarchical: Boolean(definition.hierarchical),
      dependencyAware: Boolean(definition.dependencyAware),
      lineageAware: Boolean(definition.lineageAware),
      semantic: Boolean(definition.semantic || mode === 'semantic' || mode === 'hybrid'),
      fullText: Boolean(definition.fullText || mode === 'fullText' || mode === 'hybrid'),
      metadata: Boolean(definition.metadata || mode === 'metadata' || mode === 'hybrid'),
      parameters: definition.parameters || {},
      context: definition.context || {}
    };
  }

  _validateSearch(search) {
    const errors = [];

    if (!search.query && Object.keys(search.filters).length === 0) {
      errors.push('A query or at least one filter is required');
    }

    if (!Array.isArray(search.sources) || search.sources.length === 0) {
      errors.push('At least one source is required');
    }

    if (!['fullText', 'metadata', 'catalog', 'lineage', 'dependency', 'semantic', 'hybrid', 'graph', 'federated'].includes(search.mode)) {
      errors.push(`Unsupported search mode "${search.mode}"`);
    }

    if (search.pagination.pageSize > 500) {
      errors.push('Page size cannot exceed 500');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  _optimizeSearch(search) {
    const expandedQuery = this._expandQuery(search.query);

    return {
      ...search,
      expandedQuery,
      executionHints: {
        useIndexes: this.indexes.size > 0,
        useProviders: search.providers.length > 0 || this.searchProviders.size > 0,
        useGraph: search.graph || search.dependencyAware || search.lineageAware,
        useFederation: search.federated || search.distributed,
        useSemantic: search.semantic
      }
    };
  }

  _createExecutionPlan(search) {
    const stages = [];

    stages.push({ name: 'validation', strategy: 'strict' });
    stages.push({ name: 'normalization', strategy: 'deterministic' });

    if (search.fullText) {
      stages.push({ name: 'fullTextSearch', strategy: 'indexed-text' });
    }

    if (search.metadata) {
      stages.push({ name: 'metadataSearch', strategy: 'metadata-scan' });
    }

    if (search.sources.includes('catalog')) {
      stages.push({ name: 'catalogSearch', strategy: 'catalog-query' });
    }

    if (search.lineageAware || search.sources.includes('lineage')) {
      stages.push({ name: 'lineageSearch', strategy: 'lineage-traversal' });
    }

    if (search.dependencyAware || search.sources.includes('dependency')) {
      stages.push({ name: 'dependencySearch', strategy: 'dependency-graph-traversal' });
    }

    if (search.graph) {
      stages.push({ name: 'graphSearch', strategy: 'graph-expansion' });
    }

    if (search.federated || search.distributed) {
      stages.push({ name: 'providerSearch', strategy: 'federated-provider-execution' });
    }

    stages.push({ name: 'ranking', strategy: search.ranking.strategy });
    stages.push({ name: 'projection', strategy: 'field-projection' });
    stages.push({ name: 'pagination', strategy: 'bounded-window' });

    return Object.freeze({
      id: this._createId(),
      mode: search.mode,
      stages,
      createdAt: new Date().toISOString()
    });
  }

  _createExecutionContext(search, plan, options) {
    return Object.freeze({
      searchId: search.id,
      query: search.query,
      expandedQuery: search.expandedQuery,
      mode: search.mode,
      sources: search.sources,
      providers: search.providers,
      filters: search.filters,
      facets: search.facets,
      projection: search.projection,
      sort: search.sort,
      pagination: search.pagination,
      ranking: search.ranking,
      recursive: search.recursive,
      graph: search.graph,
      federated: search.federated,
      distributed: search.distributed,
      hierarchical: search.hierarchical,
      dependencyAware: search.dependencyAware,
      lineageAware: search.lineageAware,
      plan,
      options,
      executionStartedAt: new Date().toISOString()
    });
  }

  _executePlan(context) {
    const results = [];

    if (context.sources.includes('catalog')) {
      results.push(...this._searchCatalog(context));
    }

    if (context.sources.includes('metadata')) {
      results.push(...this._searchMetadata(context));
    }

    if (context.lineageAware || context.sources.includes('lineage')) {
      results.push(...this._searchLineage(context));
    }

    if (context.dependencyAware || context.sources.includes('dependency')) {
      results.push(...this._searchDependencies(context));
    }

    if (context.federated || context.distributed || context.providers.length > 0) {
      results.push(...this._searchProviders(context));
    }

    return this._deduplicate(results);
  }

  _searchCatalog(context) {
    if (!this.catalogEngine || typeof this.catalogEngine.search !== 'function') {
      return [];
    }

    return this._safeArray(this.catalogEngine.search({
      query: context.query,
      filters: context.filters,
      projection: context.projection
    })).map(item => this._decorateResult(item, 'catalog', context));
  }

  _searchMetadata(context) {
    if (!this.metadataEngine || typeof this.metadataEngine.search !== 'function') {
      return [];
    }

    return this._safeArray(this.metadataEngine.search({
      query: context.query,
      filters: context.filters
    })).map(item => this._decorateResult(item, 'metadata', context));
  }

  _searchLineage(context) {
    if (!this.lineageEngine || typeof this.lineageEngine.search !== 'function') {
      return [];
    }

    return this._safeArray(this.lineageEngine.search({
      query: context.query,
      recursive: context.recursive
    })).map(item => this._decorateResult(item, 'lineage', context));
  }

  _searchDependencies(context) {
    if (!this.dependencyGraphEngine || typeof this.dependencyGraphEngine.search !== 'function') {
      return [];
    }

    return this._safeArray(this.dependencyGraphEngine.search({
      query: context.query,
      graph: context.graph,
      recursive: context.recursive
    })).map(item => this._decorateResult(item, 'dependency', context));
  }

  _searchProviders(context) {
    const providerNames = context.providers.length
      ? context.providers
      : [...this.searchProviders.keys()];

    const results = [];

    for (const name of providerNames) {
      const record = this.searchProviders.get(name);
      if (!record) continue;

      const providerResults = record.provider.search(context);
      results.push(
        ...this._safeArray(providerResults).map(item =>
          this._decorateResult(item, `provider:${name}`, context)
        )
      );
    }

    return results;
  }

  _decorateResult(item, source, context) {
    const payload = item && typeof item === 'object' ? item : { value: item };

    return {
      id: payload.id || payload.key || this._createStableResultId(payload, source),
      source,
      title: payload.title || payload.name || payload.id || source,
      payload,
      score: this._calculateBaseScore(payload, context),
      matchedAt: new Date().toISOString()
    };
  }

  _calculateBaseScore(payload, context) {
    const query = context.query.toLowerCase();
    const haystack = JSON.stringify(payload).toLowerCase();

    if (!query) return 0.5;

    let score = 0;

    if (haystack.includes(query)) score += 0.6;

    for (const term of context.expandedQuery || []) {
      if (haystack.includes(term.toLowerCase())) score += 0.1;
    }

    if (payload.priority) score += Number(payload.priority) * 0.05;
    if (payload.relevance) score += Number(payload.relevance) * 0.1;

    return Math.min(1, Number(score.toFixed(4)));
  }

  _rankResults(results, context) {
    const weights = context.ranking.weights || {};

    return [...results]
      .map(result => ({
        ...result,
        relevanceScore: this._calculateRelevance(result, context, weights)
      }))
      .sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  _calculateRelevance(result, context, weights) {
    const sourceWeight = weights[result.source] || 1;
    const base = result.score || 0;
    const freshness = result.payload?.updatedAt ? 0.05 : 0;
    const governanceBoost = result.payload?.certified ? 0.1 : 0;

    return Number(((base + freshness + governanceBoost) * sourceWeight).toFixed(6));
  }

  _applyFacetsAndFilters(results, context) {
    return results.filter(result => {
      for (const [field, expected] of Object.entries(context.filters || {})) {
        const actual = this._getNestedValue(result.payload, field);

        if (Array.isArray(expected)) {
          if (!expected.includes(actual)) return false;
        } else if (expected !== actual) {
          return false;
        }
      }

      return true;
    });
  }

  _projectResults(results, context) {
    if (!context.projection.length) {
      return results;
    }

    return results.map(result => {
      const projectedPayload = {};

      for (const field of context.projection) {
        projectedPayload[field] = this._getNestedValue(result.payload, field);
      }

      return {
        ...result,
        payload: projectedPayload
      };
    });
  }

  _sortResults(results, context) {
    if (!context.sort.length) {
      return results;
    }

    const sorted = [...results];

    sorted.sort((a, b) => {
      for (const rule of context.sort) {
        const field = typeof rule === 'string' ? rule : rule.field;
        const direction = typeof rule === 'string' ? 'asc' : rule.direction || 'asc';

        const av = this._getNestedValue(a.payload, field);
        const bv = this._getNestedValue(b.payload, field);

        if (av === bv) continue;

        const comparison = av > bv ? 1 : -1;
        return direction === 'desc' ? -comparison : comparison;
      }

      return 0;
    });

    return sorted;
  }

  _paginate(results, context) {
    const { page, pageSize } = context.pagination;
    const start = (page - 1) * pageSize;
    return results.slice(start, start + pageSize);
  }

  _buildSearchResponse({ context, plan, results, total, elapsedMs }) {
    return {
      success: true,
      message: 'Search executed successfully',
      searchId: context.searchId,
      mode: context.mode,
      total,
      page: context.pagination.page,
      pageSize: context.pagination.pageSize,
      elapsedMs: Number(elapsedMs.toFixed(3)),
      plan,
      results,
      diagnostics: {
        sources: context.sources,
        providers: context.providers,
        ranking: context.ranking.strategy,
        dependencyAware: context.dependencyAware,
        lineageAware: context.lineageAware,
        federated: context.federated,
        distributed: context.distributed
      }
    };
  }

  _bindParameters(definition, parameters) {
    const serialized = JSON.stringify(definition);
    const bound = serialized.replace(/\{\{([^}]+)}}/g, (_, key) => {
      const cleanKey = key.trim();
      if (!(cleanKey in parameters)) {
        throw new Error(`Missing search parameter "${cleanKey}"`);
      }
      return String(parameters[cleanKey]);
    });

    return JSON.parse(bound);
  }

  _expandQuery(query) {
    const baseTerms = String(query || '')
      .split(/\s+/)
      .map(term => term.trim())
      .filter(Boolean);

    const expanded = new Set(baseTerms);

    for (const term of baseTerms) {
      expanded.add(term.toLowerCase());
      expanded.add(term.toUpperCase());
    }

    return [...expanded];
  }

  _deduplicate(results) {
    const map = new Map();

    for (const result of results) {
      const existing = map.get(result.id);

      if (!existing || result.score > existing.score) {
        map.set(result.id, result);
      }
    }

    return [...map.values()];
  }

  _createCacheKey(search, options) {
    return `scoring-search:${this._hash(JSON.stringify({ search, options }))}`;
  }

  _readCache(key) {
    if (!this.cache || typeof this.cache.get !== 'function') return null;
    return this.cache.get(key);
  }

  _writeCache(key, value, context) {
    if (!this.cache || typeof this.cache.set !== 'function') return;

    const ttl = context.options?.cacheTtlMs || 300000;
    this.cache.set(key, value, ttl);
  }

  _applyGovernance(context) {
    if (this.governance && typeof this.governance.validateSearch === 'function') {
      this.governance.validateSearch(context);
    }
  }

  _applyCompliance(context) {
    if (this.compliance && typeof this.compliance.validateSearch === 'function') {
      this.compliance.validateSearch(context);
    }
  }

  _collectMetrics(metric, startedAt) {
    const current = this.metrics.get(metric) || { count: 0, lastElapsedMs: 0 };
    this.metrics.set(metric, {
      count: current.count + 1,
      lastElapsedMs: Number((performance.now() - startedAt).toFixed(3)),
      updatedAt: new Date().toISOString()
    });

    if (this.monitoring && typeof this.monitoring.record === 'function') {
      this.monitoring.record(metric, this.metrics.get(metric));
    }
  }

  _audit(event, payload) {
    if (this.audit && typeof this.audit.record === 'function') {
      this.audit.record(event, payload);
    }
  }

  _emitTelemetry(event, payload) {
    if (this.telemetry && typeof this.telemetry.emit === 'function') {
      this.telemetry.emit(event, payload);
    }
  }

  _assertActive() {
    if (this.lifecycleState !== 'active' && this.lifecycleState !== 'initialized') {
      throw new Error(`Search engine is not active. Current state: ${this.lifecycleState}`);
    }
  }

  _assertNonEmptyString(value, message) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(message);
    }
  }

  _normalizeArray(value, fallback) {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (typeof value === 'string' && value.trim()) return [value.trim()];
    return fallback;
  }

  _safeArray(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (Array.isArray(value.results)) return value.results;
    return [value];
  }

  _getNestedValue(object, path) {
    return String(path)
      .split('.')
      .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), object);
  }

  _createStableResultId(payload, source) {
    return `${source}:${this._hash(JSON.stringify(payload))}`;
  }

  _createId() {
    return `search_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }

  _hash(value) {
    let hash = 0;
    const input = String(value);

    for (let i = 0; i < input.length; i += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(i);
      hash |= 0;
    }

    return Math.abs(hash).toString(36);
  }

  _buildResult(success, message, data = {}) {
    return {
      success,
      message,
      ...data
    };
  }
}

export default ScoringEngineSearchEngine;