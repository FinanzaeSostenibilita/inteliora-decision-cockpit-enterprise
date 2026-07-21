/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIInsightMetadataManager.js
 *
 * Enterprise Metadata Manager for AI Insights.
 */

class AIInsightMetadataManager {
  constructor(options = {}) {
    this.logger = options.logger || console;
    this.telemetry = options.telemetry || null;
    this.clock = options.clock || (() => new Date());
    this.idGenerator = options.idGenerator || (() => crypto.randomUUID());

    this.metadataStore = new Map();
    this.snapshots = new Map();
    this.cache = new Map();

    this.indexes = {
      byTenant: new Map(),
      byNamespace: new Map(),
      byDomain: new Map(),
      byLifecycle: new Map(),
      bySeverity: new Map(),
      byImportance: new Map(),
      byConfidence: new Map(),
      byTags: new Map(),
      byLabels: new Map(),
      byBusinessKey: new Map(),
      byOwner: new Map(),
      bySource: new Map(),
      byInsightType: new Map()
    };

    this.extensions = new Map();
    this.lockQueue = Promise.resolve();

    this.requiredFields = [
      "insightId",
      "tenantId",
      "namespace",
      "domain",
      "businessKey"
    ];
  }

  async withLock(operation) {
    const previous = this.lockQueue;
    let release;
    this.lockQueue = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }

  async createMetadata(input = {}) {
    return this.withLock(async () => {
      const normalized = this.normalizeMetadata(input);
      this.validateMetadata(normalized);

      if (this.metadataStore.has(normalized.insightId)) {
        throw new Error(`Metadata already exists for insightId: ${normalized.insightId}`);
      }

      const enriched = this.enrichMetadata(normalized, "created");

      this.metadataStore.set(enriched.insightId, enriched);
      this.rebuildIndexes();
      this.invalidateCache(enriched.insightId);
      this.emitTelemetry("metadata.created", enriched);

      return this.clone(enriched);
    });
  }

  async updateMetadata(insightId, patch = {}) {
    return this.withLock(async () => {
      const current = this.metadataStore.get(insightId);

      if (!current) {
        throw new Error(`Metadata not found for insightId: ${insightId}`);
      }

      const merged = this.deepMerge(current, patch);
      const normalized = this.normalizeMetadata(merged);
      this.validateMetadata(normalized);

      const enriched = this.enrichMetadata(normalized, "updated");

      enriched.version.number = current.version.number + 1;
      enriched.version.previousVersion = current.version.id;
      enriched.version.id = this.idGenerator();

      this.metadataStore.set(insightId, enriched);
      this.rebuildIndexes();
      this.invalidateCache(insightId);
      this.emitTelemetry("metadata.updated", enriched);

      return this.clone(enriched);
    });
  }

  async getMetadata(insightId) {
    const cached = this.cache.get(insightId);

    if (cached) {
      return this.clone(cached);
    }

    const metadata = this.metadataStore.get(insightId);

    if (!metadata) {
      return null;
    }

    this.cache.set(insightId, metadata);
    return this.clone(metadata);
  }

  async deleteMetadata(insightId) {
    return this.withLock(async () => {
      const metadata = this.metadataStore.get(insightId);

      if (!metadata) {
        return false;
      }

      this.metadataStore.delete(insightId);
      this.snapshots.delete(insightId);
      this.invalidateCache(insightId);
      this.rebuildIndexes();
      this.emitTelemetry("metadata.deleted", metadata);

      return true;
    });
  }

  normalizeMetadata(input) {
    const now = this.clock().toISOString();

    const base = {
      id: input.id || this.idGenerator(),
      insightId: input.insightId,
      tenantId: input.tenantId,
      namespace: input.namespace || "default",
      domain: input.domain || "general",
      insightType: input.insightType || "generic",
      businessKey: input.businessKey,

      classification: {
        category: input.classification?.category || "unclassified",
        subCategory: input.classification?.subCategory || null,
        domains: this.unique(input.classification?.domains || [input.domain || "general"]),
        labels: this.unique(input.classification?.labels || []),
        tags: this.unique(input.classification?.tags || [])
      },

      business: {
        unit: input.business?.unit || null,
        process: input.business?.process || null,
        function: input.business?.function || null,
        objective: input.business?.objective || null,
        decisionArea: input.business?.decisionArea || null
      },

      financial: {
        revenueImpact: input.financial?.revenueImpact ?? null,
        costImpact: input.financial?.costImpact ?? null,
        marginImpact: input.financial?.marginImpact ?? null,
        cashFlowImpact: input.financial?.cashFlowImpact ?? null,
        exposureAmount: input.financial?.exposureAmount ?? null,
        currency: input.financial?.currency || "EUR"
      },

      credit: {
        rating: input.credit?.rating || null,
        score: input.credit?.score ?? null,
        probabilityOfDefault: input.credit?.probabilityOfDefault ?? null,
        lossGivenDefault: input.credit?.lossGivenDefault ?? null,
        exposureAtDefault: input.credit?.exposureAtDefault ?? null,
        creditLimit: input.credit?.creditLimit ?? null
      },

      esg: {
        pillar: input.esg?.pillar || null,
        metric: input.esg?.metric || null,
        score: input.esg?.score ?? null,
        complianceImpact: input.esg?.complianceImpact || null
      },

      customer: {
        customerId: input.customer?.customerId || null,
        segment: input.customer?.segment || null,
        lifetimeValue: input.customer?.lifetimeValue ?? null,
        churnRisk: input.customer?.churnRisk ?? null
      },

      supplier: {
        supplierId: input.supplier?.supplierId || null,
        criticality: input.supplier?.criticality || null,
        dependencyLevel: input.supplier?.dependencyLevel || null,
        disruptionRisk: input.supplier?.disruptionRisk ?? null
      },

      portfolio: {
        portfolioId: input.portfolio?.portfolioId || null,
        exposure: input.portfolio?.exposure ?? null,
        concentration: input.portfolio?.concentration ?? null,
        diversification: input.portfolio?.diversification ?? null
      },

      operational: {
        processId: input.operational?.processId || null,
        slaImpact: input.operational?.slaImpact || null,
        bottleneck: input.operational?.bottleneck || null,
        efficiencyImpact: input.operational?.efficiencyImpact ?? null
      },

      risk: {
        riskType: input.risk?.riskType || null,
        severity: input.risk?.severity || input.severity || "medium",
        likelihood: input.risk?.likelihood ?? null,
        impact: input.risk?.impact ?? null,
        residualRisk: input.risk?.residualRisk ?? null
      },

      compliance: {
        framework: input.compliance?.framework || null,
        regulation: input.compliance?.regulation || null,
        obligation: input.compliance?.obligation || null,
        breachRisk: input.compliance?.breachRisk ?? null
      },

      kpi: {
        name: input.kpi?.name || null,
        value: input.kpi?.value ?? null,
        unit: input.kpi?.unit || null,
        threshold: input.kpi?.threshold ?? null,
        variance: input.kpi?.variance ?? null
      },

      trend: {
        direction: input.trend?.direction || null,
        magnitude: input.trend?.magnitude ?? null,
        period: input.trend?.period || null
      },

      pattern: {
        patternId: input.pattern?.patternId || null,
        frequency: input.pattern?.frequency ?? null,
        recurrence: input.pattern?.recurrence || null
      },

      forecast: {
        horizon: input.forecast?.horizon || null,
        predictedValue: input.forecast?.predictedValue ?? null,
        confidenceInterval: input.forecast?.confidenceInterval || null
      },

      scenario: {
        scenarioId: input.scenario?.scenarioId || null,
        scenarioName: input.scenario?.scenarioName || null,
        assumptions: input.scenario?.assumptions || []
      },

      recommendation: {
        recommendationId: input.recommendation?.recommendationId || null,
        action: input.recommendation?.action || null,
        priority: input.recommendation?.priority || null,
        expectedBenefit: input.recommendation?.expectedBenefit || null
      },

      executive: {
        summary: input.executive?.summary || null,
        audience: input.executive?.audience || "executive",
        boardRelevant: Boolean(input.executive?.boardRelevant)
      },

      decision: {
        decisionId: input.decision?.decisionId || null,
        decisionType: input.decision?.decisionType || null,
        decisionOwner: input.decision?.decisionOwner || null,
        decisionDeadline: input.decision?.decisionDeadline || null
      },

      rootCause: {
        causeId: input.rootCause?.causeId || null,
        causeType: input.rootCause?.causeType || null,
        confidence: input.rootCause?.confidence ?? null
      },

      source: {
        sourceId: input.source?.sourceId || null,
        system: input.source?.system || null,
        connector: input.source?.connector || null,
        dataset: input.source?.dataset || null,
        recordId: input.source?.recordId || null
      },

      evidence: {
        evidenceIds: this.unique(input.evidence?.evidenceIds || []),
        evidenceCount: input.evidence?.evidenceCount ?? 0,
        evidenceStrength: input.evidence?.evidenceStrength || null
      },

      context: {
        locale: input.context?.locale || "it-IT",
        timezone: input.context?.timezone || "Europe/Rome",
        executionContext: input.context?.executionContext || null,
        dashboardId: input.context?.dashboardId || null
      },

      traceability: {
        correlationId: input.traceability?.correlationId || this.idGenerator(),
        causationId: input.traceability?.causationId || null,
        lineageId: input.traceability?.lineageId || null,
        generatedBy: input.traceability?.generatedBy || "AIInsightMetadataManager"
      },

      ownership: {
        ownerId: input.ownership?.ownerId || null,
        ownerName: input.ownership?.ownerName || null,
        stewardId: input.ownership?.stewardId || null,
        accountableTeam: input.ownership?.accountableTeam || null
      },

      lifecycle: {
        status: input.lifecycle?.status || "active",
        createdAt: input.lifecycle?.createdAt || now,
        updatedAt: now,
        expiresAt: input.lifecycle?.expiresAt || null,
        archivedAt: input.lifecycle?.archivedAt || null
      },

      version: {
        id: input.version?.id || this.idGenerator(),
        number: input.version?.number || 1,
        previousVersion: input.version?.previousVersion || null
      },

      audit: {
        createdBy: input.audit?.createdBy || "system",
        updatedBy: input.audit?.updatedBy || "system",
        changeReason: input.audit?.changeReason || null,
        auditTrail: input.audit?.auditTrail || []
      },

      quality: {
        completeness: input.quality?.completeness ?? null,
        consistency: input.quality?.consistency ?? null,
        accuracy: input.quality?.accuracy ?? null,
        freshness: input.quality?.freshness ?? null
      },

      confidence: {
        score: input.confidence?.score ?? input.confidenceScore ?? null,
        level: input.confidence?.level || this.classifyConfidence(input.confidence?.score ?? input.confidenceScore)
      },

      severity: input.severity || input.risk?.severity || "medium",
      importance: input.importance || "normal",

      search: {
        keywords: this.unique(input.search?.keywords || []),
        searchableText: input.search?.searchableText || ""
      },

      extensions: input.extensions || {}
    };

    base.audit.auditTrail = [
      ...base.audit.auditTrail,
      {
        at: now,
        action: input.id ? "normalized" : "created",
        actor: base.audit.updatedBy,
        manager: "AIInsightMetadataManager"
      }
    ];

    base.search.searchableText = this.buildSearchableText(base);

    return base;
  }

  validateMetadata(metadata) {
    for (const field of this.requiredFields) {
      if (!metadata[field]) {
        throw new Error(`Invalid metadata: missing required field "${field}"`);
      }
    }

    const allowedSeverity = ["low", "medium", "high", "critical"];
    const allowedImportance = ["low", "normal", "high", "strategic"];
    const allowedLifecycle = ["draft", "active", "review", "archived", "expired", "deleted"];

    if (!allowedSeverity.includes(metadata.severity)) {
      throw new Error(`Invalid severity: ${metadata.severity}`);
    }

    if (!allowedImportance.includes(metadata.importance)) {
      throw new Error(`Invalid importance: ${metadata.importance}`);
    }

    if (!allowedLifecycle.includes(metadata.lifecycle.status)) {
      throw new Error(`Invalid lifecycle status: ${metadata.lifecycle.status}`);
    }

    if (
      metadata.confidence.score !== null &&
      (metadata.confidence.score < 0 || metadata.confidence.score > 1)
    ) {
      throw new Error("Invalid confidence score: must be between 0 and 1");
    }

    return true;
  }

  enrichMetadata(metadata, action) {
    const now = this.clock().toISOString();

    const enriched = this.clone(metadata);

    enriched.lifecycle.updatedAt = now;
    enriched.audit.auditTrail.push({
      at: now,
      action,
      actor: enriched.audit.updatedBy,
      correlationId: enriched.traceability.correlationId
    });

    enriched.quality.completeness = this.calculateCompleteness(enriched);
    enriched.confidence.level = this.classifyConfidence(enriched.confidence.score);

    return enriched;
  }

  classifyMetadata(insightId) {
    const metadata = this.metadataStore.get(insightId);

    if (!metadata) {
      throw new Error(`Metadata not found for insightId: ${insightId}`);
    }

    return {
      insightId,
      tenantId: metadata.tenantId,
      namespace: metadata.namespace,
      domain: metadata.domain,
      insightType: metadata.insightType,
      category: metadata.classification.category,
      severity: metadata.severity,
      importance: metadata.importance,
      confidence: metadata.confidence.level,
      lifecycle: metadata.lifecycle.status
    };
  }

  searchMetadata(criteria = {}) {
    let results = Array.from(this.metadataStore.values());

    if (criteria.tenantId) {
      results = this.filterByIndex(results, this.indexes.byTenant, criteria.tenantId);
    }

    if (criteria.namespace) {
      results = this.filterByIndex(results, this.indexes.byNamespace, criteria.namespace);
    }

    if (criteria.domain) {
      results = this.filterByIndex(results, this.indexes.byDomain, criteria.domain);
    }

    if (criteria.lifecycle) {
      results = this.filterByIndex(results, this.indexes.byLifecycle, criteria.lifecycle);
    }

    if (criteria.severity) {
      results = this.filterByIndex(results, this.indexes.bySeverity, criteria.severity);
    }

    if (criteria.importance) {
      results = this.filterByIndex(results, this.indexes.byImportance, criteria.importance);
    }

    if (criteria.ownerId) {
      results = this.filterByIndex(results, this.indexes.byOwner, criteria.ownerId);
    }

    if (criteria.businessKey) {
      results = this.filterByIndex(results, this.indexes.byBusinessKey, criteria.businessKey);
    }

    if (criteria.tag) {
      results = this.filterByIndex(results, this.indexes.byTags, criteria.tag);
    }

    if (criteria.label) {
      results = this.filterByIndex(results, this.indexes.byLabels, criteria.label);
    }

    if (criteria.query) {
      const query = criteria.query.toLowerCase();
      results = results.filter(item =>
        item.search.searchableText.toLowerCase().includes(query)
      );
    }

    return results.map(item => this.clone(item));
  }

  async addTags(insightId, tags = []) {
    const current = await this.getMetadata(insightId);

    if (!current) {
      throw new Error(`Metadata not found for insightId: ${insightId}`);
    }

    return this.updateMetadata(insightId, {
      classification: {
        tags: this.unique([...current.classification.tags, ...tags])
      }
    });
  }

  async addLabels(insightId, labels = []) {
    const current = await this.getMetadata(insightId);

    if (!current) {
      throw new Error(`Metadata not found for insightId: ${insightId}`);
    }

    return this.updateMetadata(insightId, {
      classification: {
        labels: this.unique([...current.classification.labels, ...labels])
      }
    });
  }

  async createSnapshot(insightId, reason = "manual") {
    return this.withLock(async () => {
      const metadata = this.metadataStore.get(insightId);

      if (!metadata) {
        throw new Error(`Metadata not found for insightId: ${insightId}`);
      }

      const snapshot = {
        snapshotId: this.idGenerator(),
        insightId,
        reason,
        createdAt: this.clock().toISOString(),
        metadata: this.clone(metadata)
      };

      if (!this.snapshots.has(insightId)) {
        this.snapshots.set(insightId, []);
      }

      this.snapshots.get(insightId).push(snapshot);

      this.emitTelemetry("metadata.snapshot.created", snapshot);

      return this.clone(snapshot);
    });
  }

  async restoreSnapshot(insightId, snapshotId) {
    return this.withLock(async () => {
      const snapshots = this.snapshots.get(insightId) || [];
      const snapshot = snapshots.find(item => item.snapshotId === snapshotId);

      if (!snapshot) {
        throw new Error(`Snapshot not found: ${snapshotId}`);
      }

      const restored = this.enrichMetadata(snapshot.metadata, "restored");

      this.metadataStore.set(insightId, restored);
      this.rebuildIndexes();
      this.invalidateCache(insightId);
      this.emitTelemetry("metadata.snapshot.restored", restored);

      return this.clone(restored);
    });
  }

  exportMetadata(criteria = {}) {
    return {
      exportedAt: this.clock().toISOString(),
      count: this.searchMetadata(criteria).length,
      records: this.searchMetadata(criteria)
    };
  }

  async importMetadata(payload = {}) {
    if (!Array.isArray(payload.records)) {
      throw new Error("Invalid import payload: records must be an array");
    }

    const imported = [];

    for (const record of payload.records) {
      const existing = this.metadataStore.get(record.insightId);

      if (existing) {
        imported.push(await this.updateMetadata(record.insightId, record));
      } else {
        imported.push(await this.createMetadata(record));
      }
    }

    return {
      importedAt: this.clock().toISOString(),
      count: imported.length,
      records: imported
    };
  }

  getStatistics() {
    return {
      total: this.metadataStore.size,
      byTenant: this.mapSizes(this.indexes.byTenant),
      byNamespace: this.mapSizes(this.indexes.byNamespace),
      byDomain: this.mapSizes(this.indexes.byDomain),
      byLifecycle: this.mapSizes(this.indexes.byLifecycle),
      bySeverity: this.mapSizes(this.indexes.bySeverity),
      byImportance: this.mapSizes(this.indexes.byImportance),
      byInsightType: this.mapSizes(this.indexes.byInsightType),
      snapshots: Array.from(this.snapshots.values()).reduce((sum, list) => sum + list.length, 0),
      cacheSize: this.cache.size
    };
  }

  getHealth() {
    const total = this.metadataStore.size;
    const invalidRecords = [];

    for (const metadata of this.metadataStore.values()) {
      try {
        this.validateMetadata(metadata);
      } catch (error) {
        invalidRecords.push({
          insightId: metadata.insightId,
          error: error.message
        });
      }
    }

    return {
      status: invalidRecords.length === 0 ? "healthy" : "degraded",
      checkedAt: this.clock().toISOString(),
      totalRecords: total,
      invalidRecords,
      cacheSize: this.cache.size,
      indexStatus: "rebuilt"
    };
  }

  registerExtension(name, extension) {
    if (!name || typeof name !== "string") {
      throw new Error("Extension name is required");
    }

    if (!extension || typeof extension !== "object") {
      throw new Error("Extension must be an object");
    }

    this.extensions.set(name, extension);

    return {
      name,
      registeredAt: this.clock().toISOString()
    };
  }

  getDashboardMetadata(criteria = {}) {
    return this.searchMetadata(criteria).map(item => ({
      insightId: item.insightId,
      tenantId: item.tenantId,
      namespace: item.namespace,
      domain: item.domain,
      category: item.classification.category,
      severity: item.severity,
      importance: item.importance,
      confidence: item.confidence,
      lifecycle: item.lifecycle,
      kpi: item.kpi,
      executive: item.executive,
      decision: item.decision
    }));
  }

  getReportingMetadata(criteria = {}) {
    return {
      generatedAt: this.clock().toISOString(),
      statistics: this.getStatistics(),
      records: this.searchMetadata(criteria)
    };
  }

  getMonitoringMetadata() {
    return {
      health: this.getHealth(),
      statistics: this.getStatistics(),
      telemetryEnabled: Boolean(this.telemetry),
      loggingEnabled: Boolean(this.logger)
    };
  }

  rebuildIndexes() {
    Object.keys(this.indexes).forEach(key => {
      this.indexes[key] = new Map();
    });

    for (const metadata of this.metadataStore.values()) {
      this.addToIndex(this.indexes.byTenant, metadata.tenantId, metadata);
      this.addToIndex(this.indexes.byNamespace, metadata.namespace, metadata);
      this.addToIndex(this.indexes.byDomain, metadata.domain, metadata);
      this.addToIndex(this.indexes.byLifecycle, metadata.lifecycle.status, metadata);
      this.addToIndex(this.indexes.bySeverity, metadata.severity, metadata);
      this.addToIndex(this.indexes.byImportance, metadata.importance, metadata);
      this.addToIndex(this.indexes.byConfidence, metadata.confidence.level, metadata);
      this.addToIndex(this.indexes.byBusinessKey, metadata.businessKey, metadata);
      this.addToIndex(this.indexes.byOwner, metadata.ownership.ownerId, metadata);
      this.addToIndex(this.indexes.bySource, metadata.source.sourceId, metadata);
      this.addToIndex(this.indexes.byInsightType, metadata.insightType, metadata);

      metadata.classification.tags.forEach(tag => {
        this.addToIndex(this.indexes.byTags, tag, metadata);
      });

      metadata.classification.labels.forEach(label => {
        this.addToIndex(this.indexes.byLabels, label, metadata);
      });
    }
  }

  addToIndex(index, key, metadata) {
    if (!key) return;

    if (!index.has(key)) {
      index.set(key, new Set());
    }

    index.get(key).add(metadata.insightId);
  }

  filterByIndex(results, index, key) {
    const ids = index.get(key);

    if (!ids) {
      return [];
    }

    return results.filter(item => ids.has(item.insightId));
  }

  invalidateCache(insightId) {
    if (insightId) {
      this.cache.delete(insightId);
    } else {
      this.cache.clear();
    }
  }

  calculateCompleteness(metadata) {
    const flat = this.flatten(metadata);
    const values = Object.values(flat);
    const filled = values.filter(value => value !== null && value !== undefined && value !== "").length;

    if (values.length === 0) {
      return 0;
    }

    return Number((filled / values.length).toFixed(4));
  }

  classifyConfidence(score) {
    if (score === null || score === undefined) return "unknown";
    if (score >= 0.85) return "high";
    if (score >= 0.6) return "medium";
    return "low";
  }

  buildSearchableText(metadata) {
    return [
      metadata.insightId,
      metadata.tenantId,
      metadata.namespace,
      metadata.domain,
      metadata.insightType,
      metadata.businessKey,
      metadata.classification.category,
      metadata.classification.subCategory,
      ...metadata.classification.tags,
      ...metadata.classification.labels,
      metadata.business.unit,
      metadata.business.process,
      metadata.business.function,
      metadata.business.objective,
      metadata.executive.summary,
      metadata.recommendation.action,
      metadata.decision.decisionType,
      metadata.source.system,
      metadata.source.dataset
    ]
      .filter(Boolean)
      .join(" ");
  }

  deepMerge(target, source) {
    const output = this.clone(target);

    for (const key of Object.keys(source || {})) {
      if (
        source[key] &&
        typeof source[key] === "object" &&
        !Array.isArray(source[key]) &&
        !(source[key] instanceof Date)
      ) {
        output[key] = this.deepMerge(output[key] || {}, source[key]);
      } else {
        output[key] = source[key];
      }
    }

    return output;
  }

  flatten(object, prefix = "", result = {}) {
    for (const [key, value] of Object.entries(object || {})) {
      const nextKey = prefix ? `${prefix}.${key}` : key;

      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        !(value instanceof Date)
      ) {
        this.flatten(value, nextKey, result);
      } else {
        result[nextKey] = value;
      }
    }

    return result;
  }

  unique(values) {
    return Array.from(new Set((values || []).filter(Boolean)));
  }

  mapSizes(map) {
    return Object.fromEntries(
      Array.from(map.entries()).map(([key, value]) => [key, value.size])
    );
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  emitTelemetry(eventName, payload) {
    if (this.telemetry && typeof this.telemetry.emit === "function") {
      this.telemetry.emit(eventName, payload);
    }

    if (this.logger && typeof this.logger.info === "function") {
      this.logger.info(`[AIInsightMetadataManager] ${eventName}`, {
        insightId: payload?.insightId,
        tenantId: payload?.tenantId
      });
    }
  }
}

export default AIInsightMetadataManager;