/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Scoring Engines - Enterprise Normalization Engine
 *
 * File:
 * src/components/enterprise/scoring/core/ScoringEngineNormalizationEngine.js
 */

export class ScoringEngineNormalizationEngine {
  constructor({
    configurationManager,
    auditManager,
    telemetryManager,
    monitoringManager,
    diagnosticsManager,
    healthManager,
    governanceManager,
    lineageManager,
    logger
  } = {}) {
    this.configurationManager = configurationManager || null;
    this.auditManager = auditManager || null;
    this.telemetryManager = telemetryManager || null;
    this.monitoringManager = monitoringManager || null;
    this.diagnosticsManager = diagnosticsManager || null;
    this.healthManager = healthManager || null;
    this.governanceManager = governanceManager || null;
    this.lineageManager = lineageManager || null;
    this.logger = logger || console;

    this.profiles = new Map();
    this.rules = new Map();
    this.strategies = new Map();
    this.extensions = new Map();

    this.initialized = false;
    this.locked = false;

    this.registerDefaultStrategies();
  }

  initialize() {
    if (this.initialized) return this;

    this.initialized = true;
    this.emitHealth("NORMALIZATION_ENGINE_INITIALIZED");

    return this;
  }

  registerProfile(profile) {
    this.assertUnlocked();
    this.validateProfile(profile);

    this.profiles.set(profile.id, Object.freeze({
      ...profile,
      createdAt: profile.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));

    this.emitAudit("NORMALIZATION_PROFILE_REGISTERED", { profileId: profile.id });

    return this;
  }

  getProfile(profileId) {
    return this.profiles.get(profileId) || null;
  }

  registerRule(rule) {
    this.assertUnlocked();
    this.validateRule(rule);

    this.rules.set(rule.id, Object.freeze({
      ...rule,
      createdAt: rule.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));

    this.emitAudit("NORMALIZATION_RULE_REGISTERED", { ruleId: rule.id });

    return this;
  }

  registerStrategy(name, strategy) {
    this.assertUnlocked();

    if (!name || typeof name !== "string") {
      throw new Error("Normalization strategy name must be a non-empty string.");
    }

    if (typeof strategy !== "function") {
      throw new Error(`Normalization strategy "${name}" must be a function.`);
    }

    this.strategies.set(name, strategy);

    this.emitAudit("NORMALIZATION_STRATEGY_REGISTERED", { strategy: name });

    return this;
  }

  registerExtension(name, extension) {
    this.assertUnlocked();

    if (!name || typeof name !== "string") {
      throw new Error("Extension name must be a non-empty string.");
    }

    if (!extension || typeof extension !== "object") {
      throw new Error(`Extension "${name}" must be an object.`);
    }

    this.extensions.set(name, Object.freeze(extension));

    this.emitAudit("NORMALIZATION_EXTENSION_REGISTERED", { extension: name });

    return this;
  }

  normalize(input, options = {}) {
    this.ensureInitialized();

    const startedAt = performance.now?.() || Date.now();

    const context = this.createContext(input, options);
    const profile = this.resolveProfile(context);
    const values = this.extractValues(input);

    this.applyGovernance(context, profile);

    const normalizedValues = values.map((value, index) => {
      const itemContext = {
        ...context,
        index,
        rawValue: value,
        value,
        values
      };

      return this.normalizeValue(value, values, profile, itemContext);
    });

    const result = this.createResult({
      input,
      values,
      normalizedValues,
      profile,
      context,
      startedAt
    });

    this.emitTelemetry("NORMALIZATION_COMPLETED", {
      profileId: profile.id,
      count: normalizedValues.length,
      durationMs: result.metadata.durationMs
    });

    this.emitAudit("SCORING_NORMALIZATION_COMPLETED", {
      profileId: profile.id,
      source: context.source,
      provider: context.provider,
      model: context.model
    });

    this.emitLineage(result);

    return result;
  }

  normalizeBatch(batch, options = {}) {
    if (!Array.isArray(batch)) {
      throw new Error("Batch normalization input must be an array.");
    }

    return batch.map((item, index) =>
      this.normalize(item, {
        ...options,
        batch: true,
        batchIndex: index
      })
    );
  }

  normalizeStream(chunk, options = {}) {
    return this.normalize(chunk, {
      ...options,
      streaming: true,
      runtime: true
    });
  }

  calibrate(input, options = {}) {
    const normalized = this.normalize(input, options);
    const profile = normalized.profile;

    const calibration = profile.calibration || {};
    const calibratedScores = normalized.scores.map(score => {
      let calibrated = score.normalized;

      if (typeof calibration.intercept === "number") {
        calibrated += calibration.intercept;
      }

      if (typeof calibration.slope === "number") {
        calibrated *= calibration.slope;
      }

      calibrated = this.clamp(
        calibrated,
        calibration.min ?? profile.outputRange?.min ?? 0,
        calibration.max ?? profile.outputRange?.max ?? 1
      );

      return {
        ...score,
        calibrated
      };
    });

    return {
      ...normalized,
      scores: calibratedScores,
      metadata: {
        ...normalized.metadata,
        calibrated: true,
        calibration
      }
    };
  }

  normalizeValue(value, values, profile, context) {
    if (!Number.isFinite(value)) {
      return this.handleInvalidValue(value, profile, context);
    }

    let current = value;

    for (const step of profile.pipeline) {
      const strategy = this.strategies.get(step.strategy);

      if (!strategy) {
        throw new Error(`Normalization strategy "${step.strategy}" is not registered.`);
      }

      current = strategy({
        value: current,
        values,
        options: step.options || {},
        profile,
        context,
        engine: this
      });

      if (!Number.isFinite(current)) {
        current = this.handleInvalidValue(current, profile, context);
      }
    }

    return this.scale(current, profile.outputRange || { min: 0, max: 1 });
  }

  registerDefaultStrategies() {
    this.registerStrategy("minMax", ({ value, values, options }) => {
      const min = options.min ?? Math.min(...values);
      const max = options.max ?? Math.max(...values);

      if (max === min) return 0.5;

      return (value - min) / (max - min);
    });

    this.registerStrategy("zScore", ({ value, values }) => {
      const mean = this.mean(values);
      const deviation = this.standardDeviation(values, mean);

      if (deviation === 0) return 0;

      return (value - mean) / deviation;
    });

    this.registerStrategy("robust", ({ value, values }) => {
      const median = this.percentile(values, 50);
      const q1 = this.percentile(values, 25);
      const q3 = this.percentile(values, 75);
      const iqr = q3 - q1;

      if (iqr === 0) return 0;

      return (value - median) / iqr;
    });

    this.registerStrategy("percentile", ({ value, values }) => {
      const sorted = [...values].sort((a, b) => a - b);
      const below = sorted.filter(v => v <= value).length;

      return below / sorted.length;
    });

    this.registerStrategy("logarithmic", ({ value, options }) => {
      const base = options.base || Math.E;
      const offset = options.offset ?? 1;

      if (value + offset <= 0) return 0;

      return Math.log(value + offset) / Math.log(base);
    });

    this.registerStrategy("nonlinear", ({ value, options }) => {
      const exponent = options.exponent ?? 2;
      const direction = options.direction || "positive";

      const transformed = Math.pow(Math.abs(value), exponent);

      return direction === "negative" ? -transformed : transformed;
    });

    this.registerStrategy("confidence", ({ value, options }) => {
      const confidence = this.clamp(options.confidence ?? 1, 0, 1);
      const baseline = options.baseline ?? 0.5;

      return value * confidence + baseline * (1 - confidence);
    });

    this.registerStrategy("probability", ({ value }) => {
      return 1 / (1 + Math.exp(-value));
    });

    this.registerStrategy("weighted", ({ value, options }) => {
      const weight = options.weight ?? 1;
      const bias = options.bias ?? 0;

      return value * weight + bias;
    });

    this.registerStrategy("standardize", ({ value, options }) => {
      const min = options.min ?? 0;
      const max = options.max ?? 100;

      return this.clamp((value - min) / (max - min), 0, 1);
    });

    this.registerStrategy("invert", ({ value }) => {
      return 1 - value;
    });

    this.registerStrategy("clamp", ({ value, options }) => {
      return this.clamp(value, options.min ?? 0, options.max ?? 1);
    });
  }

  resolveProfile(context) {
    if (context.profileId) {
      const profile = this.getProfile(context.profileId);

      if (!profile) {
        throw new Error(`Normalization profile "${context.profileId}" not found.`);
      }

      return profile;
    }

    const domainProfile = [...this.profiles.values()].find(profile =>
      profile.domain === context.domain &&
      (!profile.provider || profile.provider === context.provider) &&
      (!profile.model || profile.model === context.model)
    );

    if (domainProfile) return domainProfile;

    return this.defaultProfile(context);
  }

  defaultProfile(context = {}) {
    return Object.freeze({
      id: "default-enterprise-normalization-profile",
      name: "Default Enterprise Normalization Profile",
      domain: context.domain || "generic",
      pipeline: [
        {
          strategy: "minMax",
          options: {}
        },
        {
          strategy: "clamp",
          options: { min: 0, max: 1 }
        }
      ],
      outputRange: {
        min: 0,
        max: 1
      },
      invalidValuePolicy: "neutral",
      metadata: {
        enterprise: true,
        runtime: true,
        crossProvider: true,
        crossModel: true,
        aiReady: true,
        mlReady: true,
        predictiveReady: true,
        creditReady: true,
        esgReady: true,
        riskReady: true,
        supplierReady: true,
        customerReady: true
      }
    });
  }

  extractValues(input) {
    if (Array.isArray(input)) {
      return input.map(this.extractNumericValue);
    }

    if (typeof input === "number") {
      return [input];
    }

    if (input && Array.isArray(input.scores)) {
      return input.scores.map(this.extractNumericValue);
    }

    if (input && typeof input.score === "number") {
      return [input.score];
    }

    throw new Error("Normalization input must be a number, score object, scores array, or numeric array.");
  }

  extractNumericValue(item) {
    if (typeof item === "number") return item;

    if (item && typeof item.score === "number") return item.score;
    if (item && typeof item.value === "number") return item.value;
    if (item && typeof item.rawScore === "number") return item.rawScore;

    throw new Error("Unable to extract numeric score value.");
  }

  createContext(input, options) {
    return Object.freeze({
      requestId: options.requestId || crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      profileId: options.profileId || input?.profileId || null,
      tenantId: options.tenantId || input?.tenantId || null,
      provider: options.provider || input?.provider || null,
      model: options.model || input?.model || null,
      source: options.source || input?.source || "runtime",
      domain: options.domain || input?.domain || "generic",
      scoringType: options.scoringType || input?.scoringType || "enterprise",
      batch: Boolean(options.batch),
      streaming: Boolean(options.streaming),
      runtime: options.runtime !== false,
      timestamp: new Date().toISOString()
    });
  }

  createResult({ input, values, normalizedValues, profile, context, startedAt }) {
    const durationMs = (performance.now?.() || Date.now()) - startedAt;

    return Object.freeze({
      requestId: context.requestId,
      profile,
      context,
      scores: normalizedValues.map((normalized, index) => ({
        index,
        raw: values[index],
        normalized,
        scale: profile.outputRange || { min: 0, max: 1 }
      })),
      metadata: Object.freeze({
        engine: "ScoringEngineNormalizationEngine",
        domain: context.domain,
        scoringType: context.scoringType,
        count: normalizedValues.length,
        durationMs,
        generatedAt: new Date().toISOString(),
        inputType: Array.isArray(input) ? "array" : typeof input,
        lineageEnabled: Boolean(this.lineageManager),
        auditEnabled: Boolean(this.auditManager),
        telemetryEnabled: Boolean(this.telemetryManager),
        governanceEnabled: Boolean(this.governanceManager)
      })
    });
  }

  scale(value, range) {
    const min = range.min ?? 0;
    const max = range.max ?? 1;

    return this.clamp(value, min, max);
  }

  handleInvalidValue(value, profile, context) {
    const policy = profile.invalidValuePolicy || "neutral";

    this.emitDiagnostics("NORMALIZATION_INVALID_VALUE", {
      value,
      policy,
      requestId: context.requestId
    });

    if (policy === "zero") return 0;
    if (policy === "one") return 1;
    if (policy === "error") {
      throw new Error(`Invalid normalized value detected: ${value}`);
    }

    return 0.5;
  }

  applyGovernance(context, profile) {
    if (!this.governanceManager?.validateNormalization) return true;

    const validation = this.governanceManager.validateNormalization({
      context,
      profile
    });

    if (validation === false || validation?.allowed === false) {
      throw new Error("Normalization blocked by governance policy.");
    }

    return true;
  }

  mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  standardDeviation(values, mean = this.mean(values)) {
    const variance = values.reduce((sum, value) => {
      return sum + Math.pow(value - mean, 2);
    }, 0) / values.length;

    return Math.sqrt(variance);
  }

  percentile(values, percentile) {
    const sorted = [...values].sort((a, b) => a - b);

    if (!sorted.length) return 0;

    const index = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);

    if (lower === upper) return sorted[lower];

    return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
  }

  clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  validateProfile(profile) {
    if (!profile || typeof profile !== "object") {
      throw new Error("Normalization profile must be an object.");
    }

    if (!profile.id || typeof profile.id !== "string") {
      throw new Error("Normalization profile requires a valid id.");
    }

    if (!Array.isArray(profile.pipeline) || profile.pipeline.length === 0) {
      throw new Error("Normalization profile requires a non-empty pipeline.");
    }

    for (const step of profile.pipeline) {
      if (!step.strategy || typeof step.strategy !== "string") {
        throw new Error(`Normalization profile "${profile.id}" contains an invalid pipeline step.`);
      }
    }
  }

  validateRule(rule) {
    if (!rule || typeof rule !== "object") {
      throw new Error("Normalization rule must be an object.");
    }

    if (!rule.id || typeof rule.id !== "string") {
      throw new Error("Normalization rule requires a valid id.");
    }

    if (!rule.condition || typeof rule.condition !== "function") {
      throw new Error(`Normalization rule "${rule.id}" requires a condition function.`);
    }

    if (!rule.apply || typeof rule.apply !== "function") {
      throw new Error(`Normalization rule "${rule.id}" requires an apply function.`);
    }
  }

  lock() {
    this.locked = true;
    return this;
  }

  unlock() {
    this.locked = false;
    return this;
  }

  assertUnlocked() {
    if (this.locked) {
      throw new Error("Normalization engine registry is locked.");
    }
  }

  ensureInitialized() {
    if (!this.initialized) {
      this.initialize();
    }
  }

  emitAudit(event, payload = {}) {
    this.auditManager?.record?.({
      event,
      payload,
      timestamp: new Date().toISOString()
    });
  }

  emitTelemetry(event, payload = {}) {
    this.telemetryManager?.track?.({
      event,
      payload,
      timestamp: new Date().toISOString()
    });
  }

  emitDiagnostics(event, payload = {}) {
    this.diagnosticsManager?.report?.({
      event,
      payload,
      timestamp: new Date().toISOString()
    });
  }

  emitHealth(event, payload = {}) {
    this.healthManager?.signal?.({
      event,
      payload,
      timestamp: new Date().toISOString()
    });
  }

  emitLineage(result) {
    this.lineageManager?.record?.({
      type: "SCORING_NORMALIZATION",
      requestId: result.requestId,
      profileId: result.profile.id,
      context: result.context,
      metadata: result.metadata,
      timestamp: new Date().toISOString()
    });
  }

  getDiagnostics() {
    return Object.freeze({
      initialized: this.initialized,
      locked: this.locked,
      profiles: this.profiles.size,
      rules: this.rules.size,
      strategies: this.strategies.size,
      extensions: this.extensions.size
    });
  }
}

export default ScoringEngineNormalizationEngine;