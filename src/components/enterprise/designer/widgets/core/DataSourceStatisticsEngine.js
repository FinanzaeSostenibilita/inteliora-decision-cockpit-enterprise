'use strict';

const crypto = require('crypto');

class DataSourceStatisticsEngine {
  constructor(dependencies = {}) {
    this.queryEngine = dependencies.queryEngine || null;
    this.pipelineEngine = dependencies.pipelineEngine || null;
    this.executionGraphEngine = dependencies.executionGraphEngine || null;
    this.dependencyGraphEngine = dependencies.dependencyGraphEngine || null;
    this.lineageEngine = dependencies.lineageEngine || null;
    this.metadataEngine = dependencies.metadataEngine || null;
    this.catalogEngine = dependencies.catalogEngine || null;
    this.persistenceEngine = dependencies.persistenceEngine || null;
    this.auditEngine = dependencies.auditEngine || null;
    this.governanceEngine = dependencies.governanceEngine || null;
    this.telemetryEngine = dependencies.telemetryEngine || null;
    this.tracingEngine = dependencies.tracingEngine || null;
    this.clock = dependencies.clock || (() => new Date());

    this.plugins = new Map();
    this.cache = new Map();
    this.versions = new Map();
    this.refreshPolicies = new Map();

    this.defaultSampleSize = dependencies.defaultSampleSize || 10000;
    this.defaultHistogramBuckets = dependencies.defaultHistogramBuckets || 20;
    this.cacheTtlMs = dependencies.cacheTtlMs || 300000;
  }

  registerPlugin(name, plugin) {
    this.#assertString(name, 'plugin name');
    this.#assertObject(plugin, 'plugin');

    if (this.plugins.has(name)) {
      throw new Error(`Statistics plugin already registered: ${name}`);
    }

    this.plugins.set(name, Object.freeze({ ...plugin }));
    return this;
  }

  setRefreshPolicy(scopeKey, policy) {
    this.#assertString(scopeKey, 'scopeKey');
    this.#assertObject(policy, 'policy');

    const normalized = Object.freeze({
      ttlMs: Number.isFinite(policy.ttlMs) ? policy.ttlMs : this.cacheTtlMs,
      incremental: policy.incremental !== false,
      sampleSize: Number.isFinite(policy.sampleSize) ? policy.sampleSize : this.defaultSampleSize,
      histogramBuckets: Number.isFinite(policy.histogramBuckets)
        ? policy.histogramBuckets
        : this.defaultHistogramBuckets
    });

    this.refreshPolicies.set(scopeKey, normalized);
    return normalized;
  }

  async collectStatistics(request = {}) {
    const context = this.#createExecutionContext(request);
    await this.#runGovernanceHook('beforeCollectStatistics', context);
    this.#trace('statistics.collection.start', context);

    const cacheKey = this.#buildCacheKey(context);

    const cached = this.#readCache(cacheKey);
    if (cached && !context.forceRefresh) {
      this.#metric('statistics.cache.hit', 1, context);
      return cached;
    }

    this.#metric('statistics.cache.miss', 1, context);

    const dataset = await this.#resolveDataset(context);
    const sample = this.#sampleDataset(dataset, context);

    const statistics = this.#deepFreeze({
      id: this.#stableHash({
        scope: context.scope,
        sourceId: context.sourceId,
        datasetId: context.datasetId,
        tableId: context.tableId,
        versionSeed: this.clock().toISOString()
      }),
      scope: context.scope,
      sourceId: context.sourceId,
      datasetId: context.datasetId,
      tableId: context.tableId,
      createdAt: this.clock().toISOString(),
      version: this.#nextVersion(context),
      rowCount: dataset.length,
      sampledRowCount: sample.length,
      sampling: this.#buildSamplingStatistics(dataset, sample, context),
      source: await this.#buildSourceStatistics(context),
      dataset: this.#buildDatasetStatistics(dataset, sample),
      table: this.#buildTableStatistics(dataset, sample),
      columns: this.#buildColumnStatistics(sample),
      correlations: this.#buildCorrelationStatistics(sample),
      skew: this.#detectSkew(sample),
      histograms: this.#buildHistograms(sample, context),
      frequencyDistributions: this.#buildFrequencyDistributions(sample),
      density: this.#buildDensityStatistics(sample),
      optimizer: this.#buildOptimizerStatistics(sample, dataset, context),
      lineage: await this.#resolveLineage(context),
      dependencies: await this.#resolveDependencies(context),
      metadata: await this.#resolveMetadata(context),
      catalog: await this.#resolveCatalog(context),
      audit: this.#buildAuditEnvelope(context)
    });

    await this.#persistStatistics(statistics, context);
    this.#writeCache(cacheKey, statistics);
    await this.#runPluginHook('afterCollectStatistics', statistics, context);
    await this.#runAudit('STATISTICS_COLLECTED', statistics, context);

    this.#trace('statistics.collection.completed', context);
    return statistics;
  }

  async updateStatisticsIncrementally(previousStatistics, changeSet, request = {}) {
    this.#assertObject(previousStatistics, 'previousStatistics');
    this.#assertObject(changeSet, 'changeSet');

    const context = this.#createExecutionContext({
      ...request,
      scope: previousStatistics.scope,
      sourceId: previousStatistics.sourceId,
      datasetId: previousStatistics.datasetId,
      tableId: previousStatistics.tableId
    });

    await this.#runGovernanceHook('beforeIncrementalStatisticsUpdate', context);

    const inserted = Array.isArray(changeSet.inserted) ? changeSet.inserted : [];
    const updated = Array.isArray(changeSet.updated) ? changeSet.updated : [];
    const deleted = Array.isArray(changeSet.deleted) ? changeSet.deleted : [];

    const deltaRows = inserted.length + updated.length - deleted.length;
    const nextRowCount = Math.max(0, previousStatistics.rowCount + deltaRows);

    const deltaDataset = inserted.concat(updated);
    const deltaColumnStats = this.#buildColumnStatistics(deltaDataset);

    const merged = this.#deepFreeze({
      ...previousStatistics,
      id: this.#stableHash({
        previous: previousStatistics.id,
        changeSet: this.#stableHash(changeSet),
        timestamp: this.clock().toISOString()
      }),
      createdAt: this.clock().toISOString(),
      version: this.#nextVersion(context),
      rowCount: nextRowCount,
      columns: this.#mergeColumnStatistics(previousStatistics.columns || {}, deltaColumnStats, nextRowCount),
      incremental: Object.freeze({
        inserted: inserted.length,
        updated: updated.length,
        deleted: deleted.length,
        appliedAt: this.clock().toISOString()
      })
    });

    await this.#persistStatistics(merged, context);
    this.#invalidateStatistics(context);
    await this.#runAudit('STATISTICS_INCREMENTALLY_UPDATED', merged, context);

    return merged;
  }

  estimatePredicateSelectivity(statistics, predicate) {
    this.#assertObject(statistics, 'statistics');
    this.#assertObject(predicate, 'predicate');

    const column = statistics.columns?.[predicate.column];
    if (!column) return 0.5;

    if (predicate.operator === 'IS NULL') return column.nullRatio;
    if (predicate.operator === 'IS NOT NULL') return 1 - column.nullRatio;

    if (predicate.operator === '=') {
      return column.distinctCount > 0 ? 1 / column.distinctCount : 0.5;
    }

    if (['>', '>=', '<', '<='].includes(predicate.operator)) {
      return this.#estimateRangeSelectivity(statistics, predicate);
    }

    if (predicate.operator === 'IN' && Array.isArray(predicate.value)) {
      return Math.min(1, predicate.value.length / Math.max(column.distinctCount, 1));
    }

    return 0.5;
  }

  estimateJoinSelectivity(leftStatistics, rightStatistics, join) {
    this.#assertObject(leftStatistics, 'leftStatistics');
    this.#assertObject(rightStatistics, 'rightStatistics');
    this.#assertObject(join, 'join');

    const leftColumn = leftStatistics.columns?.[join.leftColumn];
    const rightColumn = rightStatistics.columns?.[join.rightColumn];

    if (!leftColumn || !rightColumn) return 0.1;

    const maxDistinct = Math.max(leftColumn.distinctCount || 1, rightColumn.distinctCount || 1);
    const nullPenalty = (1 - leftColumn.nullRatio) * (1 - rightColumn.nullRatio);

    return Math.min(1, nullPenalty / maxDistinct);
  }

  invalidate(scope = {}) {
    const context = this.#createExecutionContext(scope);
    return this.#invalidateStatistics(context);
  }

  getCachedStatistics(request = {}) {
    const context = this.#createExecutionContext(request);
    return this.#readCache(this.#buildCacheKey(context));
  }

  async refreshStatistics(request = {}) {
    return this.collectStatistics({
      ...request,
      forceRefresh: true
    });
  }

  async getOptimizerStatistics(request = {}) {
    const statistics = await this.collectStatistics(request);
    return statistics.optimizer;
  }

  async getCostModelSupport(request = {}) {
    const statistics = await this.collectStatistics(request);

    return this.#deepFreeze({
      rowCount: statistics.rowCount,
      sampledRowCount: statistics.sampledRowCount,
      columns: statistics.columns,
      histograms: statistics.histograms,
      density: statistics.density,
      skew: statistics.skew,
      correlations: statistics.correlations,
      selectivity: {
        predicate: predicate => this.estimatePredicateSelectivity(statistics, predicate)
      }
    });
  }

  #createExecutionContext(request) {
    const context = {
      scope: request.scope || 'dataset',
      sourceId: request.sourceId || null,
      datasetId: request.datasetId || null,
      tableId: request.tableId || null,
      query: request.query || null,
      data: Array.isArray(request.data) ? request.data : null,
      forceRefresh: request.forceRefresh === true,
      sampleSize: Number.isFinite(request.sampleSize) ? request.sampleSize : this.defaultSampleSize,
      histogramBuckets: Number.isFinite(request.histogramBuckets)
        ? request.histogramBuckets
        : this.defaultHistogramBuckets,
      requestedAt: this.clock().toISOString(),
      correlationId: request.correlationId || crypto.randomUUID(),
      actor: request.actor || 'system'
    };

    return this.#deepFreeze(context);
  }

  async #resolveDataset(context) {
    if (context.data) return context.data.map(row => Object.freeze({ ...row }));

    if (this.queryEngine && typeof this.queryEngine.execute === 'function') {
      const result = await this.queryEngine.execute({
        sourceId: context.sourceId,
        datasetId: context.datasetId,
        tableId: context.tableId,
        query: context.query
      });

      if (Array.isArray(result)) return result;
      if (Array.isArray(result?.rows)) return result.rows;
    }

    return [];
  }

  #sampleDataset(dataset, context) {
    if (dataset.length <= context.sampleSize) return dataset.slice();

    const sample = [];
    const step = dataset.length / context.sampleSize;

    for (let index = 0; index < context.sampleSize; index += 1) {
      sample.push(dataset[Math.floor(index * step)]);
    }

    return sample;
  }

  #buildSamplingStatistics(dataset, sample, context) {
    return Object.freeze({
      strategy: dataset.length <= context.sampleSize ? 'full' : 'deterministic-systematic',
      requestedSampleSize: context.sampleSize,
      actualSampleSize: sample.length,
      populationSize: dataset.length,
      samplingRatio: dataset.length === 0 ? 0 : sample.length / dataset.length
    });
  }

  async #buildSourceStatistics(context) {
    return Object.freeze({
      sourceId: context.sourceId,
      available: Boolean(context.sourceId),
      collectedAt: this.clock().toISOString()
    });
  }

  #buildDatasetStatistics(dataset, sample) {
    return Object.freeze({
      rowCount: dataset.length,
      sampledRowCount: sample.length,
      columnCount: this.#getColumns(sample).length,
      estimatedSizeBytes: this.#estimateSizeBytes(dataset)
    });
  }

  #buildTableStatistics(dataset, sample) {
    return Object.freeze({
      rowCount: dataset.length,
      sampledRowCount: sample.length,
      empty: dataset.length === 0,
      columns: this.#getColumns(sample)
    });
  }

  #buildColumnStatistics(rows) {
    const columns = this.#getColumns(rows);
    const output = {};

    for (const column of columns) {
      const values = rows.map(row => row[column]);
      const nonNullValues = values.filter(value => value !== null && value !== undefined);
      const distinctValues = new Set(nonNullValues.map(value => this.#normalizeValue(value)));

      output[column] = Object.freeze({
        column,
        type: this.#inferType(nonNullValues),
        rowCount: rows.length,
        nullCount: values.length - nonNullValues.length,
        nullRatio: rows.length === 0 ? 0 : (values.length - nonNullValues.length) / rows.length,
        distinctCount: distinctValues.size,
        distinctRatio: rows.length === 0 ? 0 : distinctValues.size / rows.length,
        min: this.#min(nonNullValues),
        max: this.#max(nonNullValues),
        average: this.#average(nonNullValues),
        cardinality: this.#estimateCardinality(nonNullValues, rows.length),
        density: distinctValues.size === 0 ? 0 : nonNullValues.length / distinctValues.size,
        selectivityBaseline: distinctValues.size === 0 ? 1 : 1 / distinctValues.size
      });
    }

    return Object.freeze(output);
  }

  #buildHistograms(rows, context) {
    const columns = this.#getColumns(rows);
    const histograms = {};

    for (const column of columns) {
      const values = rows
        .map(row => row[column])
        .filter(value => value !== null && value !== undefined);

      histograms[column] = Object.freeze({
        column,
        buckets: this.#createHistogramBuckets(values, context.histogramBuckets)
      });
    }

    return Object.freeze(histograms);
  }

  #buildFrequencyDistributions(rows) {
    const columns = this.#getColumns(rows);
    const distributions = {};

    for (const column of columns) {
      const map = new Map();

      for (const row of rows) {
        const key = this.#normalizeValue(row[column]);
        map.set(key, (map.get(key) || 0) + 1);
      }

      const values = [...map.entries()]
        .map(([value, count]) => Object.freeze({
          value,
          count,
          ratio: rows.length === 0 ? 0 : count / rows.length
        }))
        .sort((a, b) => b.count - a.count);

      distributions[column] = Object.freeze(values);
    }

    return Object.freeze(distributions);
  }

  #buildDensityStatistics(rows) {
    const columns = this.#buildColumnStatistics(rows);
    const density = {};

    for (const [column, stats] of Object.entries(columns)) {
      density[column] = Object.freeze({
        column,
        density: stats.density,
        selectivityBaseline: stats.selectivityBaseline,
        nullRatio: stats.nullRatio
      });
    }

    return Object.freeze(density);
  }

  #buildCorrelationStatistics(rows) {
    const numericColumns = this.#getColumns(rows).filter(column => {
      return rows.some(row => typeof row[column] === 'number' && Number.isFinite(row[column]));
    });

    const correlations = {};

    for (let i = 0; i < numericColumns.length; i += 1) {
      for (let j = i + 1; j < numericColumns.length; j += 1) {
        const left = numericColumns[i];
        const right = numericColumns[j];

        correlations[`${left}:${right}`] = Object.freeze({
          left,
          right,
          coefficient: this.#pearson(
            rows.map(row => row[left]),
            rows.map(row => row[right])
          )
        });
      }
    }

    return Object.freeze(correlations);
  }

  #detectSkew(rows) {
    const distributions = this.#buildFrequencyDistributions(rows);
    const result = {};

    for (const [column, values] of Object.entries(distributions)) {
      const top = values[0];

      result[column] = Object.freeze({
        column,
        skewed: top ? top.ratio >= 0.5 : false,
        dominantValue: top ? top.value : null,
        dominantRatio: top ? top.ratio : 0
      });
    }

    return Object.freeze(result);
  }

  #buildOptimizerStatistics(sample, dataset, context) {
    return Object.freeze({
      rowCount: dataset.length,
      sampleRowCount: sample.length,
      estimatedRowWidthBytes: sample.length === 0 ? 0 : this.#estimateSizeBytes(sample) / sample.length,
      histogramBuckets: context.histogramBuckets,
      supportsPredicateSelectivity: true,
      supportsJoinSelectivity: true,
      supportsAdaptiveExecution: true,
      supportsCostModel: true
    });
  }

  #mergeColumnStatistics(previous, delta, nextRowCount) {
    const merged = {};

    for (const column of new Set([...Object.keys(previous), ...Object.keys(delta)])) {
      const oldStats = previous[column] || {};
      const deltaStats = delta[column] || {};

      merged[column] = Object.freeze({
        ...oldStats,
        column,
        rowCount: nextRowCount,
        nullCount: (oldStats.nullCount || 0) + (deltaStats.nullCount || 0),
        distinctCount: Math.max(oldStats.distinctCount || 0, deltaStats.distinctCount || 0),
        nullRatio: nextRowCount === 0
          ? 0
          : ((oldStats.nullCount || 0) + (deltaStats.nullCount || 0)) / nextRowCount,
        min: this.#safeMin(oldStats.min, deltaStats.min),
        max: this.#safeMax(oldStats.max, deltaStats.max),
        cardinality: Math.max(oldStats.cardinality || 0, deltaStats.cardinality || 0)
      });
    }

    return Object.freeze(merged);
  }

  #estimateRangeSelectivity(statistics, predicate) {
    const histogram = statistics.histograms?.[predicate.column];
    if (!histogram || !Array.isArray(histogram.buckets) || histogram.buckets.length === 0) {
      return 0.33;
    }

    const matching = histogram.buckets.filter(bucket => {
      if (predicate.operator === '>') return bucket.max > predicate.value;
      if (predicate.operator === '>=') return bucket.max >= predicate.value;
      if (predicate.operator === '<') return bucket.min < predicate.value;
      if (predicate.operator === '<=') return bucket.min <= predicate.value;
      return false;
    });

    const total = histogram.buckets.reduce((sum, bucket) => sum + bucket.count, 0);
    const selected = matching.reduce((sum, bucket) => sum + bucket.count, 0);

    return total === 0 ? 0.33 : selected / total;
  }

  async #resolveLineage(context) {
    if (!this.lineageEngine?.getLineage) return null;
    return this.lineageEngine.getLineage(context);
  }

  async #resolveDependencies(context) {
    if (!this.dependencyGraphEngine?.getDependencies) return null;
    return this.dependencyGraphEngine.getDependencies(context);
  }

  async #resolveMetadata(context) {
    if (!this.metadataEngine?.getMetadata) return null;
    return this.metadataEngine.getMetadata(context);
  }

  async #resolveCatalog(context) {
    if (!this.catalogEngine?.getEntry) return null;
    return this.catalogEngine.getEntry(context);
  }

  async #persistStatistics(statistics, context) {
    if (!this.persistenceEngine?.saveStatistics) return null;
    return this.persistenceEngine.saveStatistics(statistics, context);
  }

  #buildAuditEnvelope(context) {
    return Object.freeze({
      actor: context.actor,
      correlationId: context.correlationId,
      timestamp: this.clock().toISOString()
    });
  }

  async #runAudit(action, statistics, context) {
    if (!this.auditEngine?.record) return null;

    return this.auditEngine.record({
      action,
      entity: 'DataSourceStatistics',
      entityId: statistics.id,
      actor: context.actor,
      correlationId: context.correlationId,
      timestamp: this.clock().toISOString()
    });
  }

  async #runGovernanceHook(name, context) {
    if (!this.governanceEngine?.executeHook) return null;
    return this.governanceEngine.executeHook(name, context);
  }

  async #runPluginHook(name, statistics, context) {
    for (const plugin of this.plugins.values()) {
      if (typeof plugin[name] === 'function') {
        await plugin[name](statistics, context);
      }
    }
  }

  #trace(event, context) {
    if (this.tracingEngine?.trace) {
      this.tracingEngine.trace(event, {
        correlationId: context.correlationId,
        sourceId: context.sourceId,
        datasetId: context.datasetId,
        tableId: context.tableId
      });
    }
  }

  #metric(name, value, context) {
    if (this.telemetryEngine?.recordMetric) {
      this.telemetryEngine.recordMetric(name, value, {
        correlationId: context.correlationId,
        sourceId: context.sourceId,
        datasetId: context.datasetId,
        tableId: context.tableId
      });
    }
  }

  #buildCacheKey(context) {
    return this.#stableHash({
      scope: context.scope,
      sourceId: context.sourceId,
      datasetId: context.datasetId,
      tableId: context.tableId,
      query: context.query,
      sampleSize: context.sampleSize,
      histogramBuckets: context.histogramBuckets
    });
  }

  #readCache(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.createdAt > this.cacheTtlMs) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  #writeCache(key, value) {
    this.cache.set(key, Object.freeze({
      createdAt: Date.now(),
      value
    }));
  }

  #invalidateStatistics(context) {
    let removed = 0;

    for (const key of this.cache.keys()) {
      const hit = this.cache.get(key);

      if (
        hit?.value?.sourceId === context.sourceId ||
        hit?.value?.datasetId === context.datasetId ||
        hit?.value?.tableId === context.tableId
      ) {
        this.cache.delete(key);
        removed += 1;
      }
    }

    return removed;
  }

  #nextVersion(context) {
    const key = `${context.scope}:${context.sourceId}:${context.datasetId}:${context.tableId}`;
    const next = (this.versions.get(key) || 0) + 1;
    this.versions.set(key, next);
    return next;
  }

  #getColumns(rows) {
    const columns = new Set();

    for (const row of rows) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        Object.keys(row).forEach(column => columns.add(column));
      }
    }

    return [...columns].sort();
  }

  #inferType(values) {
    if (values.length === 0) return 'unknown';
    if (values.every(value => typeof value === 'number')) return 'number';
    if (values.every(value => typeof value === 'boolean')) return 'boolean';
    if (values.every(value => value instanceof Date || !Number.isNaN(Date.parse(value)))) return 'date';
    return 'string';
  }

  #createHistogramBuckets(values, bucketCount) {
    const numeric = values
      .filter(value => typeof value === 'number' && Number.isFinite(value))
      .sort((a, b) => a - b);

    if (numeric.length === 0) return [];

    const min = numeric[0];
    const max = numeric[numeric.length - 1];

    if (min === max) {
      return [Object.freeze({ min, max, count: numeric.length })];
    }

    const width = (max - min) / bucketCount;
    const buckets = Array.from({ length: bucketCount }, (_, index) => ({
      min: min + index * width,
      max: index === bucketCount - 1 ? max : min + (index + 1) * width,
      count: 0
    }));

    for (const value of numeric) {
      const index = Math.min(bucketCount - 1, Math.floor((value - min) / width));
      buckets[index].count += 1;
    }

    return Object.freeze(buckets.map(bucket => Object.freeze(bucket)));
  }

  #estimateCardinality(values, totalRows) {
    const distinct = new Set(values.map(value => this.#normalizeValue(value))).size;
    const sampleRatio = totalRows === 0 ? 1 : values.length / totalRows;

    return Math.ceil(distinct / Math.max(sampleRatio, 0.0001));
  }

  #estimateSizeBytes(value) {
    return Buffer.byteLength(JSON.stringify(value || []), 'utf8');
  }

  #pearson(left, right) {
    const pairs = left
      .map((value, index) => [value, right[index]])
      .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));

    if (pairs.length < 2) return 0;

    const leftAvg = pairs.reduce((sum, pair) => sum + pair[0], 0) / pairs.length;
    const rightAvg = pairs.reduce((sum, pair) => sum + pair[1], 0) / pairs.length;

    let numerator = 0;
    let leftDenominator = 0;
    let rightDenominator = 0;

    for (const [a, b] of pairs) {
      numerator += (a - leftAvg) * (b - rightAvg);
      leftDenominator += (a - leftAvg) ** 2;
      rightDenominator += (b - rightAvg) ** 2;
    }

    const denominator = Math.sqrt(leftDenominator * rightDenominator);
    return denominator === 0 ? 0 : numerator / denominator;
  }

  #average(values) {
    const numeric = values.filter(value => typeof value === 'number' && Number.isFinite(value));
    return numeric.length === 0 ? null : numeric.reduce((sum, value) => sum + value, 0) / numeric.length;
  }

  #min(values) {
    if (values.length === 0) return null;
    const sorted = values.slice().sort((a, b) => (a > b ? 1 : -1));
    return sorted[0];
  }

  #max(values) {
    if (values.length === 0) return null;
    const sorted = values.slice().sort((a, b) => (a > b ? 1 : -1));
    return sorted[sorted.length - 1];
  }

  #safeMin(a, b) {
    if (a === null || a === undefined) return b ?? null;
    if (b === null || b === undefined) return a ?? null;
    return a < b ? a : b;
  }

  #safeMax(a, b) {
    if (a === null || a === undefined) return b ?? null;
    if (b === null || b === undefined) return a ?? null;
    return a > b ? a : b;
  }

  #normalizeValue(value) {
    if (value === null) return '__NULL__';
    if (value === undefined) return '__UNDEFINED__';
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'object') return this.#stableHash(value);
    return String(value);
  }

  #stableHash(value) {
    return crypto
      .createHash('sha256')
      .update(JSON.stringify(value, Object.keys(value || {}).sort()))
      .digest('hex');
  }

  #deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;

    Object.freeze(value);

    for (const key of Object.keys(value)) {
      this.#deepFreeze(value[key]);
    }

    return value;
  }

  #assertString(value, label) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new TypeError(`${label} must be a non-empty string`);
    }
  }

  #assertObject(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object`);
    }
  }
}

module.exports = DataSourceStatisticsEngine;