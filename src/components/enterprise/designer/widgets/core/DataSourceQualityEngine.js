/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer - Core
 *
 * File: DataSourceQualityEngine.js
 */

export class DataSourceQualityEngine {
  constructor({
    queryEngine,
    pipelineEngine,
    executionGraphEngine,
    dependencyGraphEngine,
    lineageEngine,
    metadataEngine,
    catalogEngine,
    statisticsEngine,
    telemetryProvider,
    auditProvider,
    governanceProvider,
    persistenceProvider,
    cacheProvider,
    clock = () => new Date()
  } = {}) {
    this.queryEngine = queryEngine;
    this.pipelineEngine = pipelineEngine;
    this.executionGraphEngine = executionGraphEngine;
    this.dependencyGraphEngine = dependencyGraphEngine;
    this.lineageEngine = lineageEngine;
    this.metadataEngine = metadataEngine;
    this.catalogEngine = catalogEngine;
    this.statisticsEngine = statisticsEngine;
    this.telemetryProvider = telemetryProvider;
    this.auditProvider = auditProvider;
    this.governanceProvider = governanceProvider;
    this.persistenceProvider = persistenceProvider;
    this.cacheProvider = cacheProvider;
    this.clock = clock;

    this.rules = new Map();
    this.plugins = new Map();
    this.qualityVersions = new Map();
    this.localCache = new Map();

    this.dimensions = Object.freeze({
      COMPLETENESS: 'completeness',
      ACCURACY: 'accuracy',
      CONSISTENCY: 'consistency',
      UNIQUENESS: 'uniqueness',
      VALIDITY: 'validity',
      INTEGRITY: 'integrity',
      ANOMALY: 'anomaly'
    });
  }

  registerRule(rule) {
    this.#assertRule(rule);

    if (this.rules.has(rule.id)) {
      throw new Error(`Quality rule already registered: ${rule.id}`);
    }

    this.rules.set(rule.id, Object.freeze({ ...rule }));
    return this;
  }

  unregisterRule(ruleId) {
    this.rules.delete(ruleId);
    return this;
  }

  registerPlugin(plugin) {
    if (!plugin || typeof plugin.id !== 'string' || typeof plugin.execute !== 'function') {
      throw new Error('Invalid quality plugin');
    }

    this.plugins.set(plugin.id, Object.freeze({ ...plugin }));
    return this;
  }

  async assess(dataSourceId, options = {}) {
    const context = this.#createExecutionContext(dataSourceId, options);

    await this.#beforeAssessment(context);

    const cached = await this.#getCached(context);
    if (cached && !context.forceRefresh) {
      return cached;
    }

    const dataset = await this.#loadDataset(context);
    const metadata = await this.#loadMetadata(context);
    const statistics = await this.#loadStatistics(context);
    const lineage = await this.#loadLineage(context);
    const dependencies = await this.#loadDependencies(context);
    const catalogEntry = await this.#loadCatalogEntry(context);

    const profile = this.#profileDataset(dataset, metadata, statistics);
    const ruleResults = await this.#executeRules({
      context,
      dataset,
      metadata,
      statistics,
      lineage,
      dependencies,
      catalogEntry,
      profile
    });

    const dimensionScores = this.#calculateDimensionScores(ruleResults, profile);
    const globalScore = this.#calculateGlobalScore(dimensionScores);
    const kpis = this.#buildQualityKpis(ruleResults, profile, dimensionScores, globalScore);

    const result = Object.freeze({
      assessmentId: context.assessmentId,
      dataSourceId,
      version: this.#nextVersion(dataSourceId),
      evaluatedAt: context.startedAt,
      executionContext: context,
      profile,
      rules: Object.freeze(ruleResults),
      dimensions: Object.freeze(dimensionScores),
      score: globalScore,
      kpis: Object.freeze(kpis),
      lineage: Object.freeze(lineage || {}),
      dependencies: Object.freeze(dependencies || {}),
      metadata: Object.freeze(metadata || {}),
      catalog: Object.freeze(catalogEntry || {}),
      status: this.#resolveStatus(globalScore),
      fingerprint: this.#fingerprint({
        dataSourceId,
        profile,
        dimensionScores,
        globalScore
      })
    });

    await this.#persist(result, context);
    await this.#cache(context, result);
    await this.#afterAssessment(result, context);

    return result;
  }

  async evaluateIncremental(dataSourceId, delta, options = {}) {
    const baseContext = this.#createExecutionContext(dataSourceId, {
      ...options,
      incremental: true
    });

    if (!delta || typeof delta !== 'object') {
      throw new Error('Incremental quality evaluation requires a delta object');
    }

    const previous = await this.#loadPreviousResult(dataSourceId);
    const deltaDataset = this.#normalizeDataset(delta.records || []);

    const deltaAssessment = await this.assess(dataSourceId, {
      ...options,
      datasetOverride: deltaDataset,
      forceRefresh: true,
      incremental: true,
      parentAssessmentId: previous?.assessmentId || null
    });

    return Object.freeze({
      ...deltaAssessment,
      incremental: true,
      previousAssessmentId: previous?.assessmentId || null,
      deltaSummary: Object.freeze({
        inserted: Number(delta.inserted || 0),
        updated: Number(delta.updated || 0),
        deleted: Number(delta.deleted || 0),
        recordsEvaluated: deltaDataset.length
      }),
      executionContext: baseContext
    });
  }

  async refresh(dataSourceId, options = {}) {
    await this.invalidate(dataSourceId);
    return this.assess(dataSourceId, {
      ...options,
      forceRefresh: true
    });
  }

  async invalidate(dataSourceId) {
    const prefix = `quality:${dataSourceId}:`;

    for (const key of this.localCache.keys()) {
      if (key.startsWith(prefix)) {
        this.localCache.delete(key);
      }
    }

    if (this.cacheProvider?.invalidateByPrefix) {
      await this.cacheProvider.invalidateByPrefix(prefix);
    }

    return true;
  }

  getRegisteredRules() {
    return Object.freeze(Array.from(this.rules.values()));
  }

  getRegisteredPlugins() {
    return Object.freeze(Array.from(this.plugins.values()));
  }

  #assertRule(rule) {
    if (!rule || typeof rule !== 'object') {
      throw new Error('Quality rule must be an object');
    }

    if (!rule.id || typeof rule.id !== 'string') {
      throw new Error('Quality rule requires a string id');
    }

    if (!rule.dimension || typeof rule.dimension !== 'string') {
      throw new Error(`Quality rule ${rule.id} requires a dimension`);
    }

    if (typeof rule.evaluate !== 'function') {
      throw new Error(`Quality rule ${rule.id} requires an evaluate function`);
    }
  }

  #createExecutionContext(dataSourceId, options) {
    if (!dataSourceId || typeof dataSourceId !== 'string') {
      throw new Error('DataSourceQualityEngine requires a valid dataSourceId');
    }

    return Object.freeze({
      assessmentId: this.#uuid(),
      dataSourceId,
      startedAt: this.clock().toISOString(),
      forceRefresh: Boolean(options.forceRefresh),
      incremental: Boolean(options.incremental),
      parentAssessmentId: options.parentAssessmentId || null,
      datasetOverride: options.datasetOverride || null,
      ruleFilter: Object.freeze([...(options.ruleFilter || [])]),
      dimensions: Object.freeze([...(options.dimensions || [])]),
      actor: options.actor || 'system',
      correlationId: options.correlationId || this.#uuid(),
      traceId: options.traceId || this.#uuid()
    });
  }

  async #beforeAssessment(context) {
    await this.governanceProvider?.beforeDataQualityAssessment?.(context);
    await this.auditProvider?.record?.({
      type: 'DATA_QUALITY_ASSESSMENT_STARTED',
      context
    });
    this.telemetryProvider?.trace?.('data_quality.assessment.started', context);
  }

  async #afterAssessment(result, context) {
    await this.auditProvider?.record?.({
      type: 'DATA_QUALITY_ASSESSMENT_COMPLETED',
      context,
      result: {
        assessmentId: result.assessmentId,
        dataSourceId: result.dataSourceId,
        score: result.score,
        status: result.status,
        version: result.version
      }
    });

    this.telemetryProvider?.trace?.('data_quality.assessment.completed', {
      assessmentId: result.assessmentId,
      dataSourceId: result.dataSourceId,
      score: result.score,
      status: result.status,
      traceId: context.traceId
    });
  }

  async #loadDataset(context) {
    if (context.datasetOverride) {
      return this.#normalizeDataset(context.datasetOverride);
    }

    if (!this.queryEngine?.execute) {
      throw new Error('DataSourceQualityEngine requires DataSourceQueryEngine.execute');
    }

    const result = await this.queryEngine.execute(context.dataSourceId, {
      purpose: 'DATA_QUALITY_ASSESSMENT',
      immutable: true,
      correlationId: context.correlationId
    });

    return this.#normalizeDataset(result?.records || result || []);
  }

  async #loadMetadata(context) {
    return this.metadataEngine?.getMetadata
      ? await this.metadataEngine.getMetadata(context.dataSourceId)
      : {};
  }

  async #loadStatistics(context) {
    return this.statisticsEngine?.getStatistics
      ? await this.statisticsEngine.getStatistics(context.dataSourceId)
      : {};
  }

  async #loadLineage(context) {
    return this.lineageEngine?.getLineage
      ? await this.lineageEngine.getLineage(context.dataSourceId)
      : {};
  }

  async #loadDependencies(context) {
    return this.dependencyGraphEngine?.getDependencies
      ? await this.dependencyGraphEngine.getDependencies(context.dataSourceId)
      : {};
  }

  async #loadCatalogEntry(context) {
    return this.catalogEngine?.getEntry
      ? await this.catalogEngine.getEntry(context.dataSourceId)
      : {};
  }

  #normalizeDataset(records) {
    if (!Array.isArray(records)) {
      throw new Error('Dataset must be an array of records');
    }

    return Object.freeze(
      records.map((record) =>
        Object.freeze({
          ...(record || {})
        })
      )
    );
  }

  #profileDataset(dataset, metadata, statistics) {
    const totalRecords = dataset.length;
    const fields = this.#resolveFields(dataset, metadata);
    const fieldProfiles = {};

    for (const field of fields) {
      const values = dataset.map((row) => row[field]);
      const missing = values.filter(this.#isMissing).length;
      const unique = new Set(values.map((value) => this.#stableValue(value))).size;

      fieldProfiles[field] = Object.freeze({
        field,
        totalRecords,
        missing,
        missingRatio: totalRecords === 0 ? 0 : missing / totalRecords,
        completenessRatio: totalRecords === 0 ? 1 : (totalRecords - missing) / totalRecords,
        unique,
        uniquenessRatio: totalRecords === 0 ? 1 : unique / totalRecords,
        typeDistribution: Object.freeze(this.#typeDistribution(values)),
        numericProfile: Object.freeze(this.#numericProfile(values))
      });
    }

    return Object.freeze({
      totalRecords,
      totalFields: fields.length,
      fields: Object.freeze(fields),
      fieldProfiles: Object.freeze(fieldProfiles),
      statistics: Object.freeze(statistics || {})
    });
  }

  #resolveFields(dataset, metadata) {
    const metadataFields = metadata?.fields;

    if (Array.isArray(metadataFields) && metadataFields.length > 0) {
      return Object.freeze(metadataFields.map((field) => field.name || field));
    }

    const fieldSet = new Set();

    for (const row of dataset) {
      Object.keys(row || {}).forEach((key) => fieldSet.add(key));
    }

    return Object.freeze(Array.from(fieldSet));
  }

  async #executeRules(payload) {
    const activeRules = this.#selectRules(payload.context);
    const results = [];

    for (const rule of activeRules) {
      const startedAt = this.clock().toISOString();

      try {
        const output = await rule.evaluate(Object.freeze({ ...payload }));

        results.push(
          Object.freeze({
            ruleId: rule.id,
            dimension: rule.dimension,
            severity: rule.severity || 'medium',
            passed: Boolean(output?.passed),
            score: this.#normalizeScore(output?.score),
            message: output?.message || '',
            details: Object.freeze(output?.details || {}),
            startedAt,
            completedAt: this.clock().toISOString()
          })
        );
      } catch (error) {
        results.push(
          Object.freeze({
            ruleId: rule.id,
            dimension: rule.dimension,
            severity: rule.severity || 'high',
            passed: false,
            score: 0,
            message: error.message,
            details: Object.freeze({ errorName: error.name }),
            startedAt,
            completedAt: this.clock().toISOString()
          })
        );
      }
    }

    const pluginResults = await this.#executePlugins(payload);
    return Object.freeze([...results, ...pluginResults]);
  }

  #selectRules(context) {
    let selected = Array.from(this.rules.values());

    if (context.ruleFilter.length > 0) {
      const allowed = new Set(context.ruleFilter);
      selected = selected.filter((rule) => allowed.has(rule.id));
    }

    if (context.dimensions.length > 0) {
      const dimensions = new Set(context.dimensions);
      selected = selected.filter((rule) => dimensions.has(rule.dimension));
    }

    return selected;
  }

  async #executePlugins(payload) {
    const results = [];

    for (const plugin of this.plugins.values()) {
      const output = await plugin.execute(Object.freeze({ ...payload }));

      if (Array.isArray(output)) {
        results.push(...output.map((item) => Object.freeze({ ...item })));
      } else if (output) {
        results.push(Object.freeze({ ...output }));
      }
    }

    return results;
  }

  #calculateDimensionScores(ruleResults, profile) {
    const dimensions = Object.values(this.dimensions);
    const scores = {};

    for (const dimension of dimensions) {
      const related = ruleResults.filter((rule) => rule.dimension === dimension);

      if (related.length === 0) {
        scores[dimension] = this.#fallbackDimensionScore(dimension, profile);
        continue;
      }

      scores[dimension] = this.#average(related.map((rule) => rule.score));
    }

    return Object.freeze(scores);
  }

  #fallbackDimensionScore(dimension, profile) {
    if (dimension === this.dimensions.COMPLETENESS) {
      const ratios = Object.values(profile.fieldProfiles).map((field) => field.completenessRatio);
      return this.#normalizeScore(this.#average(ratios) * 100);
    }

    if (dimension === this.dimensions.UNIQUENESS) {
      const ratios = Object.values(profile.fieldProfiles).map((field) => field.uniquenessRatio);
      return this.#normalizeScore(this.#average(ratios) * 100);
    }

    return 100;
  }

  #calculateGlobalScore(dimensionScores) {
    return this.#normalizeScore(this.#average(Object.values(dimensionScores)));
  }

  #buildQualityKpis(ruleResults, profile, dimensionScores, globalScore) {
    const failedRules = ruleResults.filter((rule) => !rule.passed);

    return {
      globalQualityScore: globalScore,
      totalRecords: profile.totalRecords,
      totalFields: profile.totalFields,
      evaluatedRules: ruleResults.length,
      passedRules: ruleResults.length - failedRules.length,
      failedRules: failedRules.length,
      criticalFailures: failedRules.filter((rule) => rule.severity === 'critical').length,
      completenessScore: dimensionScores[this.dimensions.COMPLETENESS],
      accuracyScore: dimensionScores[this.dimensions.ACCURACY],
      consistencyScore: dimensionScores[this.dimensions.CONSISTENCY],
      uniquenessScore: dimensionScores[this.dimensions.UNIQUENESS],
      validityScore: dimensionScores[this.dimensions.VALIDITY],
      integrityScore: dimensionScores[this.dimensions.INTEGRITY],
      anomalyScore: dimensionScores[this.dimensions.ANOMALY]
    };
  }

  #resolveStatus(score) {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'warning';
    return 'critical';
  }

  async #persist(result, context) {
    this.qualityVersions.set(result.dataSourceId, result.version);

    if (this.persistenceProvider?.saveQualityAssessment) {
      await this.persistenceProvider.saveQualityAssessment(result, context);
    }
  }

  async #loadPreviousResult(dataSourceId) {
    if (this.persistenceProvider?.getLatestQualityAssessment) {
      return this.persistenceProvider.getLatestQualityAssessment(dataSourceId);
    }

    return null;
  }

  async #getCached(context) {
    const key = this.#cacheKey(context);

    if (this.cacheProvider?.get) {
      const external = await this.cacheProvider.get(key);
      if (external) return external;
    }

    return this.localCache.get(key) || null;
  }

  async #cache(context, result) {
    const key = this.#cacheKey(context);
    this.localCache.set(key, result);

    if (this.cacheProvider?.set) {
      await this.cacheProvider.set(key, result);
    }
  }

  #cacheKey(context) {
    return `quality:${context.dataSourceId}:${context.incremental}:${context.ruleFilter.join(',')}:${context.dimensions.join(',')}`;
  }

  #nextVersion(dataSourceId) {
    const current = this.qualityVersions.get(dataSourceId) || 0;
    const next = current + 1;
    this.qualityVersions.set(dataSourceId, next);
    return next;
  }

  #isMissing(value) {
    return value === null || value === undefined || value === '';
  }

  #typeDistribution(values) {
    return values.reduce((acc, value) => {
      const type = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
  }

  #numericProfile(values) {
    const numeric = values.filter((value) => typeof value === 'number' && Number.isFinite(value));

    if (numeric.length === 0) {
      return {
        count: 0,
        min: null,
        max: null,
        average: null,
        outliers: 0
      };
    }

    const average = this.#average(numeric);
    const variance = this.#average(numeric.map((value) => Math.pow(value - average, 2)));
    const standardDeviation = Math.sqrt(variance);
    const outliers = numeric.filter((value) => Math.abs(value - average) > standardDeviation * 3).length;

    return {
      count: numeric.length,
      min: Math.min(...numeric),
      max: Math.max(...numeric),
      average,
      standardDeviation,
      outliers
    };
  }

  #average(values) {
    if (!values.length) return 100;
    return values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length;
  }

  #normalizeScore(score) {
    const value = Number(score);
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(100, value));
  }

  #stableValue(value) {
    if (value === undefined) return '__undefined__';
    if (value === null) return '__null__';

    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  #fingerprint(payload) {
    const source = JSON.stringify(payload);
    let hash = 0;

    for (let index = 0; index < source.length; index += 1) {
      hash = (hash << 5) - hash + source.charCodeAt(index);
      hash |= 0;
    }

    return `dq_${Math.abs(hash)}`;
  }

  #uuid() {
    return `dq_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export default DataSourceQualityEngine;