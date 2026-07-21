/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeQualityManager.js
 *
 * Responsibility:
 * Central Quality Engine for Knowledge Objects and Knowledge Structures.
 *
 * Boundaries:
 * - No AI logic
 * - No LLM
 * - No prompt
 * - No RAG
 * - No embeddings
 * - No retrieval
 * - No semantic search
 * - No ontology reasoning
 * - No schema validation
 * - No mapping
 * - No data transformation
 * - No object mutation
 */

class AIKnowledgeQualityManager {
  constructor(dependencies = {}) {
    this.registry = dependencies.registry || null;
    this.metadataManager = dependencies.metadataManager || null;
    this.configurationManager = dependencies.configurationManager || null;
    this.policyManager = dependencies.policyManager || null;
    this.governanceManager = dependencies.governanceManager || null;
    this.complianceManager = dependencies.complianceManager || null;
    this.securityManager = dependencies.securityManager || null;
    this.privacyManager = dependencies.privacyManager || null;
    this.auditManager = dependencies.auditManager || null;
    this.monitoringManager = dependencies.monitoringManager || null;
    this.observabilityManager = dependencies.observabilityManager || null;
    this.eventBus = dependencies.eventBus || null;
    this.logger = dependencies.logger || console;

    this.version = "1.0.0";
    this.managerName = "AIKnowledgeQualityManager";

    this.defaultConfiguration = Object.freeze({
      enabled: true,
      cacheEnabled: true,
      historyEnabled: true,
      maxHistoryEntries: 1000,
      freshnessReferenceDate: null,
      defaultThresholds: Object.freeze({
        excellent: 0.9,
        good: 0.75,
        acceptable: 0.6,
        poor: 0.4
      }),
      defaultWeights: Object.freeze({
        completeness: 0.16,
        accuracy: 0.12,
        consistency: 0.12,
        integrity: 0.12,
        freshness: 0.1,
        timeliness: 0.08,
        validity: 0.1,
        uniqueness: 0.08,
        coverage: 0.08,
        metadata: 0.04
      })
    });

    this.configuration = Object.freeze({
      ...this.defaultConfiguration,
      ...(dependencies.configuration || {})
    });

    this.qualityProfiles = new Map();
    this.qualityRules = new Map();
    this.qualityPolicies = new Map();
    this.qualityRegistry = new Map();
    this.qualitySessions = new Map();
    this.qualityHistory = [];
    this.qualityCache = new Map();
    this.eventListeners = new Map();

    this._operationLock = Promise.resolve();

    this._registerDefaultQualityProfile();
    this._emitLifecycleEvent("initialized", {
      manager: this.managerName,
      version: this.version
    });
  }

  registerQualityProfile(profileId, profileDefinition = {}) {
    this._assertString(profileId, "profileId");

    const profile = Object.freeze({
      id: profileId,
      name: profileDefinition.name || profileId,
      description: profileDefinition.description || "",
      weights: Object.freeze({
        ...this.configuration.defaultWeights,
        ...(profileDefinition.weights || {})
      }),
      thresholds: Object.freeze({
        ...this.configuration.defaultThresholds,
        ...(profileDefinition.thresholds || {})
      }),
      requiredFields: Object.freeze([...(profileDefinition.requiredFields || [])]),
      expectedFields: Object.freeze([...(profileDefinition.expectedFields || [])]),
      referenceFields: Object.freeze([...(profileDefinition.referenceFields || [])]),
      uniqueFields: Object.freeze([...(profileDefinition.uniqueFields || [])]),
      coverageFields: Object.freeze([...(profileDefinition.coverageFields || [])]),
      freshnessFields: Object.freeze([...(profileDefinition.freshnessFields || [])]),
      timelinessFields: Object.freeze([...(profileDefinition.timelinessFields || [])]),
      accuracyRules: Object.freeze([...(profileDefinition.accuracyRules || [])]),
      consistencyRules: Object.freeze([...(profileDefinition.consistencyRules || [])]),
      integrityRules: Object.freeze([...(profileDefinition.integrityRules || [])]),
      validityRules: Object.freeze([...(profileDefinition.validityRules || [])]),
      metadata: Object.freeze({
        createdAt: this._now(),
        version: profileDefinition.version || "1.0.0",
        tenantId: profileDefinition.tenantId || null,
        scope: profileDefinition.scope || "global"
      })
    });

    this.qualityProfiles.set(profileId, profile);
    this._emitQualityEvent("quality.profile.registered", { profileId });

    return profile;
  }

  registerQualityRule(ruleId, ruleDefinition = {}) {
    this._assertString(ruleId, "ruleId");

    if (typeof ruleDefinition.evaluate !== "function") {
      throw new TypeError("Quality rule must expose an evaluate function.");
    }

    const rule = Object.freeze({
      id: ruleId,
      dimension: ruleDefinition.dimension || "custom",
      severity: ruleDefinition.severity || "medium",
      description: ruleDefinition.description || "",
      evaluate: ruleDefinition.evaluate,
      metadata: Object.freeze({
        createdAt: this._now(),
        version: ruleDefinition.version || "1.0.0",
        tenantId: ruleDefinition.tenantId || null
      })
    });

    this.qualityRules.set(ruleId, rule);
    this._emitQualityEvent("quality.rule.registered", { ruleId });

    return rule;
  }

  registerQualityPolicy(policyId, policyDefinition = {}) {
    this._assertString(policyId, "policyId");

    const policy = Object.freeze({
      id: policyId,
      enabled: policyDefinition.enabled !== false,
      profileId: policyDefinition.profileId || "default",
      thresholds: Object.freeze({
        ...this.configuration.defaultThresholds,
        ...(policyDefinition.thresholds || {})
      }),
      metadata: Object.freeze({
        createdAt: this._now(),
        version: policyDefinition.version || "1.0.0",
        tenantId: policyDefinition.tenantId || null
      })
    });

    this.qualityPolicies.set(policyId, policy);
    this._emitQualityEvent("quality.policy.registered", { policyId });

    return policy;
  }

  async assessKnowledgeObject(knowledgeObject, context = {}) {
    return this._withLock(async () => {
      this._assertObject(knowledgeObject, "knowledgeObject");

      const session = this._createSession("object", context);
      const profile = this._resolveProfile(context.profileId);
      const cacheKey = this._buildCacheKey("object", knowledgeObject, context, profile);

      if (this.configuration.cacheEnabled && this.qualityCache.has(cacheKey)) {
        return this.qualityCache.get(cacheKey);
      }

      await this._runGovernanceHooks("beforeAssessment", knowledgeObject, context);

      const snapshot = this._immutableSnapshot(knowledgeObject);
      const dimensions = this._assessDimensions(snapshot, profile, context);

      const result = this._buildQualityResult({
        targetType: "knowledgeObject",
        targetId: this._resolveObjectId(snapshot),
        session,
        profile,
        dimensions,
        context
      });

      this._recordResult(result);

      if (this.configuration.cacheEnabled) {
        this.qualityCache.set(cacheKey, result);
      }

      await this._runGovernanceHooks("afterAssessment", result, context);
      this._emitQualityEvent("quality.object.assessed", result.summary);

      return result;
    });
  }

  async assessKnowledgeStructure(knowledgeStructure, context = {}) {
    return this._withLock(async () => {
      this._assertObject(knowledgeStructure, "knowledgeStructure");

      const session = this._createSession("structure", context);
      const profile = this._resolveProfile(context.profileId);
      const items = this._extractStructureItems(knowledgeStructure);

      const itemResults = [];
      for (const item of items) {
        const itemSnapshot = this._immutableSnapshot(item);
        const dimensions = this._assessDimensions(itemSnapshot, profile, context);
        itemResults.push(
          this._buildQualityResult({
            targetType: "knowledgeStructureItem",
            targetId: this._resolveObjectId(itemSnapshot),
            session,
            profile,
            dimensions,
            context
          })
        );
      }

      const aggregate = this._aggregateStructureResults({
        structure: this._immutableSnapshot(knowledgeStructure),
        itemResults,
        session,
        profile,
        context
      });

      this._recordResult(aggregate);
      this._emitQualityEvent("quality.structure.assessed", aggregate.summary);

      return aggregate;
    });
  }

  async assessBatch(knowledgeObjects = [], context = {}) {
    if (!Array.isArray(knowledgeObjects)) {
      throw new TypeError("knowledgeObjects must be an array.");
    }

    const results = [];
    for (const knowledgeObject of knowledgeObjects) {
      results.push(await this.assessKnowledgeObject(knowledgeObject, context));
    }

    return this._aggregateBatchResults(results, context);
  }

  getQualitySummary(targetId = null) {
    const entries = targetId
      ? this.qualityHistory.filter((entry) => entry.targetId === targetId)
      : this.qualityHistory;

    return Object.freeze({
      generatedAt: this._now(),
      totalAssessments: entries.length,
      averageScore: this._average(entries.map((entry) => entry.score)),
      latestStatus: entries.length ? entries[entries.length - 1].status : "unavailable",
      latestScore: entries.length ? entries[entries.length - 1].score : null
    });
  }

  getQualityHistory(targetId = null) {
    const entries = targetId
      ? this.qualityHistory.filter((entry) => entry.targetId === targetId)
      : this.qualityHistory;

    return Object.freeze(entries.map((entry) => Object.freeze({ ...entry })));
  }

  getQualityStatistics() {
    const scores = this.qualityHistory.map((entry) => entry.score);

    return Object.freeze({
      generatedAt: this._now(),
      assessments: this.qualityHistory.length,
      averageScore: this._average(scores),
      minScore: scores.length ? Math.min(...scores) : null,
      maxScore: scores.length ? Math.max(...scores) : null,
      statusDistribution: this._statusDistribution(this.qualityHistory)
    });
  }

  getQualityReport(targetId = null) {
    const history = this.getQualityHistory(targetId);
    const summary = this.getQualitySummary(targetId);

    return Object.freeze({
      reportId: this._generateId("quality-report"),
      generatedAt: this._now(),
      manager: this.managerName,
      version: this.version,
      targetId,
      summary,
      history
    });
  }

  queryQualityResults(predicate) {
    if (typeof predicate !== "function") {
      throw new TypeError("predicate must be a function.");
    }

    return Object.freeze(
      this.qualityHistory.filter(predicate).map((entry) => Object.freeze({ ...entry }))
    );
  }

  clearQualityCache() {
    const size = this.qualityCache.size;
    this.qualityCache.clear();
    this._emitQualityEvent("quality.cache.cleared", { entriesRemoved: size });
    return size;
  }

  exportSerializableState() {
    return Object.freeze({
      manager: this.managerName,
      version: this.version,
      exportedAt: this._now(),
      configuration: this.configuration,
      profiles: Array.from(this.qualityProfiles.values()),
      policies: Array.from(this.qualityPolicies.values()),
      history: this.getQualityHistory()
    });
  }

  on(eventName, listener) {
    this._assertString(eventName, "eventName");

    if (typeof listener !== "function") {
      throw new TypeError("listener must be a function.");
    }

    if (!this.eventListeners.has(eventName)) {
      this.eventListeners.set(eventName, new Set());
    }

    this.eventListeners.get(eventName).add(listener);

    return () => {
      this.eventListeners.get(eventName)?.delete(listener);
    };
  }

  _assessDimensions(object, profile, context) {
    return Object.freeze({
      completeness: this._assessCompleteness(object, profile),
      accuracy: this._assessRuleDimension(object, profile.accuracyRules, "accuracy", context),
      consistency: this._assessRuleDimension(object, profile.consistencyRules, "consistency", context),
      integrity: this._assessRuleDimension(object, profile.integrityRules, "integrity", context),
      freshness: this._assessFreshness(object, profile, context),
      timeliness: this._assessTimeliness(object, profile, context),
      validity: this._assessRuleDimension(object, profile.validityRules, "validity", context),
      uniqueness: this._assessUniqueness(object, profile),
      coverage: this._assessCoverage(object, profile),
      metadata: this._assessMetadataQuality(object)
    });
  }

  _assessCompleteness(object, profile) {
    const fields = profile.requiredFields.length
      ? profile.requiredFields
      : Object.keys(object);

    const total = fields.length;
    if (!total) return this._dimensionResult(1, "No required fields configured.");

    const present = fields.filter((field) => this._hasMeaningfulValue(this._getPath(object, field)));
    return this._dimensionResult(present.length / total, `${present.length}/${total} required fields complete.`);
  }

  _assessFreshness(object, profile, context) {
    const referenceDate = new Date(
      context.referenceDate ||
        this.configuration.freshnessReferenceDate ||
        this._now()
    );

    const fields = profile.freshnessFields.length
      ? profile.freshnessFields
      : ["updatedAt", "modifiedAt", "lastUpdatedAt", "metadata.updatedAt"];

    const dates = fields
      .map((field) => this._getPath(object, field))
      .filter(Boolean)
      .map((value) => new Date(value))
      .filter((date) => !Number.isNaN(date.getTime()));

    if (!dates.length) {
      return this._dimensionResult(0.5, "No freshness timestamp available.");
    }

    const latest = new Date(Math.max(...dates.map((date) => date.getTime())));
    const ageDays = Math.max(0, (referenceDate.getTime() - latest.getTime()) / 86400000);
    const maxAgeDays = Number(context.maxFreshnessAgeDays || 365);
    const score = Math.max(0, 1 - ageDays / maxAgeDays);

    return this._dimensionResult(score, `Latest timestamp age: ${Math.round(ageDays)} days.`);
  }

  _assessTimeliness(object, profile, context) {
    const fields = profile.timelinessFields.length
      ? profile.timelinessFields
      : ["createdAt", "updatedAt", "metadata.createdAt", "metadata.updatedAt"];

    const available = fields.filter((field) => this._getPath(object, field));
    if (!fields.length) return this._dimensionResult(1, "No timeliness fields configured.");

    const score = available.length / fields.length;
    return this._dimensionResult(score, `${available.length}/${fields.length} timeliness indicators available.`);
  }

  _assessUniqueness(object, profile) {
    const fields = profile.uniqueFields || [];
    if (!fields.length) return this._dimensionResult(1, "No uniqueness fields configured.");

    const values = fields
      .map((field) => this._getPath(object, field))
      .filter((value) => value !== undefined && value !== null);

    const uniqueValues = new Set(values.map((value) => JSON.stringify(value)));
    const score = values.length ? uniqueValues.size / values.length : 0;

    return this._dimensionResult(score, `${uniqueValues.size}/${values.length} unique indicators.`);
  }

  _assessCoverage(object, profile) {
    const fields = profile.coverageFields.length
      ? profile.coverageFields
      : profile.expectedFields;

    if (!fields.length) return this._dimensionResult(1, "No coverage fields configured.");

    const covered = fields.filter((field) => this._hasMeaningfulValue(this._getPath(object, field)));
    return this._dimensionResult(covered.length / fields.length, `${covered.length}/${fields.length} coverage fields available.`);
  }

  _assessMetadataQuality(object) {
    const metadata = object.metadata && typeof object.metadata === "object"
      ? object.metadata
      : {};

    const indicators = ["id", "version", "createdAt", "updatedAt", "source", "owner", "tenantId"];
    const present = indicators.filter((field) => this._hasMeaningfulValue(metadata[field] || object[field]));

    return this._dimensionResult(present.length / indicators.length, `${present.length}/${indicators.length} metadata indicators available.`);
  }

  _assessRuleDimension(object, ruleIds, dimension, context) {
    if (!ruleIds || !ruleIds.length) {
      return this._dimensionResult(1, `No ${dimension} quality rules configured.`);
    }

    const results = [];

    for (const ruleId of ruleIds) {
      const rule = this.qualityRules.get(ruleId);
      if (!rule) {
        results.push(0);
        continue;
      }

      const outcome = rule.evaluate(this._immutableSnapshot(object), Object.freeze({ ...context }));
      const score = typeof outcome === "number" ? outcome : outcome?.score;
      results.push(this._normalizeScore(score));
    }

    return this._dimensionResult(
      this._average(results),
      `${results.length}/${ruleIds.length} ${dimension} quality rules evaluated.`
    );
  }

  _buildQualityResult({ targetType, targetId, session, profile, dimensions, context }) {
    const weightedScore = this._calculateWeightedScore(dimensions, profile.weights);
    const status = this._resolveStatus(weightedScore, profile.thresholds);

    return Object.freeze({
      resultId: this._generateId("quality-result"),
      targetType,
      targetId,
      sessionId: session.id,
      profileId: profile.id,
      generatedAt: this._now(),
      score: weightedScore,
      status,
      dimensions,
      summary: Object.freeze({
        targetId,
        targetType,
        score: weightedScore,
        status,
        profileId: profile.id,
        tenantId: context.tenantId || null
      }),
      metrics: Object.freeze({
        dimensionsEvaluated: Object.keys(dimensions).length,
        thresholdExcellent: profile.thresholds.excellent,
        thresholdGood: profile.thresholds.good,
        thresholdAcceptable: profile.thresholds.acceptable,
        thresholdPoor: profile.thresholds.poor
      }),
      auditMetadata: Object.freeze({
        manager: this.managerName,
        version: this.version,
        executionContextId: context.executionContextId || null,
        decisionContextId: context.decisionContextId || null,
        tenantId: context.tenantId || null
      })
    });
  }

  _aggregateStructureResults({ structure, itemResults, session, profile, context }) {
    const scores = itemResults.map((result) => result.score);
    const score = this._average(scores);
    const status = this._resolveStatus(score, profile.thresholds);

    return Object.freeze({
      resultId: this._generateId("quality-structure-result"),
      targetType: "knowledgeStructure",
      targetId: this._resolveObjectId(structure),
      sessionId: session.id,
      profileId: profile.id,
      generatedAt: this._now(),
      score,
      status,
      itemCount: itemResults.length,
      itemResults,
      summary: Object.freeze({
        targetId: this._resolveObjectId(structure),
        targetType: "knowledgeStructure",
        score,
        status,
        itemCount: itemResults.length,
        tenantId: context.tenantId || null
      }),
      auditMetadata: Object.freeze({
        manager: this.managerName,
        version: this.version,
        executionContextId: context.executionContextId || null,
        decisionContextId: context.decisionContextId || null,
        tenantId: context.tenantId || null
      })
    });
  }

  _aggregateBatchResults(results, context) {
    const score = this._average(results.map((result) => result.score));

    return Object.freeze({
      resultId: this._generateId("quality-batch-result"),
      targetType: "knowledgeBatch",
      generatedAt: this._now(),
      itemCount: results.length,
      score,
      status: this._resolveStatus(score, this.configuration.defaultThresholds),
      results,
      auditMetadata: Object.freeze({
        manager: this.managerName,
        version: this.version,
        executionContextId: context.executionContextId || null,
        decisionContextId: context.decisionContextId || null,
        tenantId: context.tenantId || null
      })
    });
  }

  _calculateWeightedScore(dimensions, weights) {
    let weighted = 0;
    let totalWeight = 0;

    for (const [dimension, result] of Object.entries(dimensions)) {
      const weight = Number(weights[dimension] || 0);
      weighted += this._normalizeScore(result.score) * weight;
      totalWeight += weight;
    }

    return totalWeight ? this._round(weighted / totalWeight) : 0;
  }

  _resolveStatus(score, thresholds) {
    if (score >= thresholds.excellent) return "excellent";
    if (score >= thresholds.good) return "good";
    if (score >= thresholds.acceptable) return "acceptable";
    if (score >= thresholds.poor) return "poor";
    return "critical";
  }

  _recordResult(result) {
    if (!this.configuration.historyEnabled) return;

    const entry = Object.freeze({
      resultId: result.resultId,
      targetId: result.targetId,
      targetType: result.targetType,
      score: result.score,
      status: result.status,
      profileId: result.profileId,
      generatedAt: result.generatedAt
    });

    this.qualityHistory.push(entry);

    while (this.qualityHistory.length > this.configuration.maxHistoryEntries) {
      this.qualityHistory.shift();
    }
  }

  _createSession(type, context) {
    const session = Object.freeze({
      id: this._generateId("quality-session"),
      type,
      startedAt: this._now(),
      tenantId: context.tenantId || null,
      executionContextId: context.executionContextId || null,
      decisionContextId: context.decisionContextId || null
    });

    this.qualitySessions.set(session.id, session);
    return session;
  }

  _resolveProfile(profileId = "default") {
    const profile = this.qualityProfiles.get(profileId) || this.qualityProfiles.get("default");

    if (!profile) {
      throw new Error("No quality profile available.");
    }

    return profile;
  }

  _registerDefaultQualityProfile() {
    this.registerQualityProfile("default", {
      name: "Default Knowledge Quality Profile",
      description: "Default enterprise quality profile for Knowledge Objects.",
      requiredFields: ["id"],
      expectedFields: ["id", "type", "metadata"],
      freshnessFields: ["updatedAt", "metadata.updatedAt"],
      timelinessFields: ["createdAt", "updatedAt", "metadata.createdAt", "metadata.updatedAt"],
      coverageFields: ["id", "type", "metadata"],
      uniqueFields: ["id"]
    });
  }

  async _runGovernanceHooks(phase, payload, context) {
    const hookPayload = Object.freeze({
      phase,
      manager: this.managerName,
      payload,
      context: Object.freeze({ ...context }),
      timestamp: this._now()
    });

    await this._safeHook(this.governanceManager, "handleKnowledgeQualityHook", hookPayload);
    await this._safeHook(this.complianceManager, "handleKnowledgeQualityHook", hookPayload);
    await this._safeHook(this.securityManager, "handleKnowledgeQualityHook", hookPayload);
    await this._safeHook(this.privacyManager, "handleKnowledgeQualityHook", hookPayload);
    await this._safeHook(this.auditManager, "handleKnowledgeQualityHook", hookPayload);
  }

  async _safeHook(manager, method, payload) {
    if (manager && typeof manager[method] === "function") {
      await manager[method](payload);
    }
  }

  _emitLifecycleEvent(event, payload) {
    this._emitQualityEvent(`quality.lifecycle.${event}`, payload);
  }

  _emitQualityEvent(eventName, payload) {
    const event = Object.freeze({
      eventId: this._generateId("quality-event"),
      eventName,
      manager: this.managerName,
      version: this.version,
      timestamp: this._now(),
      payload: Object.freeze({ ...payload })
    });

    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, event);
    }

    const listeners = this.eventListeners.get(eventName);
    if (listeners) {
      for (const listener of listeners) {
        listener(event);
      }
    }

    if (this.observabilityManager && typeof this.observabilityManager.recordEvent === "function") {
      this.observabilityManager.recordEvent(event);
    }

    if (this.monitoringManager && typeof this.monitoringManager.recordMetric === "function") {
      this.monitoringManager.recordMetric("knowledge.quality.event", 1, {
        eventName,
        manager: this.managerName
      });
    }
  }

  _extractStructureItems(structure) {
    if (Array.isArray(structure)) return structure;
    if (Array.isArray(structure.items)) return structure.items;
    if (Array.isArray(structure.objects)) return structure.objects;
    if (Array.isArray(structure.nodes)) return structure.nodes;
    return [structure];
  }

  _buildCacheKey(type, object, context, profile) {
    return JSON.stringify({
      type,
      targetId: this._resolveObjectId(object),
      profileId: profile.id,
      tenantId: context.tenantId || null,
      version: object.version || object.metadata?.version || null,
      updatedAt: object.updatedAt || object.metadata?.updatedAt || null
    });
  }

  _resolveObjectId(object) {
    return (
      object.id ||
      object.knowledgeId ||
      object.key ||
      object.metadata?.id ||
      this._stableHash(object)
    );
  }

  _dimensionResult(score, message) {
    return Object.freeze({
      score: this._normalizeScore(score),
      message,
      assessedAt: this._now()
    });
  }

  _normalizeScore(score) {
    const value = Number(score);
    if (!Number.isFinite(value)) return 0;
    return this._round(Math.min(1, Math.max(0, value)));
  }

  _average(values) {
    const clean = values.filter((value) => Number.isFinite(Number(value))).map(Number);
    if (!clean.length) return 0;
    return this._round(clean.reduce((sum, value) => sum + value, 0) / clean.length);
  }

  _statusDistribution(entries) {
    return entries.reduce((acc, entry) => {
      acc[entry.status] = (acc[entry.status] || 0) + 1;
      return acc;
    }, {});
  }

  _hasMeaningfulValue(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  }

  _getPath(object, path) {
    return String(path)
      .split(".")
      .reduce((current, key) => {
        if (current === null || current === undefined) return undefined;
        return current[key];
      }, object);
  }

  _immutableSnapshot(value) {
    return Object.freeze(this._deepClone(value));
  }

  _deepClone(value) {
    if (value === null || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map((item) => this._deepClone(item));

    return Object.keys(value).reduce((acc, key) => {
      const current = value[key];
      if (typeof current !== "function") {
        acc[key] = this._deepClone(current);
      }
      return acc;
    }, {});
  }

  _stableHash(value) {
    const serialized = JSON.stringify(value, Object.keys(value).sort());
    let hash = 0;

    for (let i = 0; i < serialized.length; i += 1) {
      hash = (hash << 5) - hash + serialized.charCodeAt(i);
      hash |= 0;
    }

    return `knowledge-${Math.abs(hash)}`;
  }

  _round(value) {
    return Math.round(value * 10000) / 10000;
  }

  _now() {
    return new Date().toISOString();
  }

  _generateId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  _assertString(value, name) {
    if (typeof value !== "string" || !value.trim()) {
      throw new TypeError(`${name} must be a non-empty string.`);
    }
  }

  _assertObject(value, name) {
    if (!value || typeof value !== "object") {
      throw new TypeError(`${name} must be an object.`);
    }
  }

  async _withLock(operation) {
    const run = this._operationLock.then(operation, operation);
    this._operationLock = run.catch(() => undefined);
    return run;
  }
}

export default AIKnowledgeQualityManager;