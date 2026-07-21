export class ScoringEngineOptimizationEngine {
  constructor(dependencies = {}) {
    this.dependencies = Object.freeze({ ...dependencies });

    this.optimizations = new Map();
    this.policies = new Map();
    this.strategies = new Map();
    this.rules = new Map();
    this.plans = new Map();
    this.history = [];
    this.statistics = new Map();
    this.extensions = new Map();

    this.state = "initialized";
    this.version = 1;
    this.lock = Promise.resolve();
  }

  async executeExclusive(operation) {
    const current = this.lock.then(operation, operation);
    this.lock = current.catch(() => undefined);
    return current;
  }

  registerOptimization(definition) {
    this.assertDefinition(definition, "optimization");
    this.optimizations.set(definition.id, {
      ...definition,
      status: "registered",
      version: 1,
      createdAt: new Date().toISOString()
    });
    return this.optimizations.get(definition.id);
  }

  registerPolicy(policy) {
    this.assertDefinition(policy, "policy");
    this.policies.set(policy.id, Object.freeze({ ...policy }));
    return this.policies.get(policy.id);
  }

  registerStrategy(strategy) {
    this.assertDefinition(strategy, "strategy");
    if (typeof strategy.execute !== "function") {
      throw new TypeError("Optimization strategy requires an execute function.");
    }
    this.strategies.set(strategy.id, strategy);
    return strategy;
  }

  registerRule(rule) {
    this.assertDefinition(rule, "rule");
    if (typeof rule.evaluate !== "function") {
      throw new TypeError("Optimization rule requires an evaluate function.");
    }
    this.rules.set(rule.id, rule);
    return rule;
  }

  createPlan(planRequest) {
    this.assertObject(planRequest, "planRequest");

    const id = planRequest.id || this.createId("optimization-plan");
    const applicableRules = this.evaluateRules(planRequest);
    const rankedStrategies = this.rankStrategies(planRequest, applicableRules);

    const plan = {
      id,
      target: planRequest.target,
      scope: planRequest.scope || "global",
      mode: planRequest.mode || "adaptive",
      priority: planRequest.priority || "normal",
      rules: applicableRules,
      strategies: rankedStrategies,
      rollbackEnabled: planRequest.rollbackEnabled !== false,
      validationEnabled: planRequest.validationEnabled !== false,
      createdAt: new Date().toISOString(),
      version: 1,
      status: "planned"
    };

    this.plans.set(id, plan);
    this.recordHistory("plan.created", plan);
    return plan;
  }

  async executePlan(planId, context = {}) {
    return this.executeExclusive(async () => {
      const plan = this.getPlan(planId);
      const startedAt = Date.now();

      this.updatePlanStatus(planId, "running");

      const execution = {
        planId,
        status: "completed",
        results: [],
        errors: [],
        startedAt: new Date(startedAt).toISOString()
      };

      try {
        for (const strategyRef of plan.strategies) {
          const strategy = this.strategies.get(strategyRef.id);
          if (!strategy) continue;

          const result = await strategy.execute({
            plan,
            context,
            dependencies: this.dependencies
          });

          execution.results.push({
            strategyId: strategy.id,
            result,
            completedAt: new Date().toISOString()
          });
        }

        if (plan.validationEnabled) {
          this.validateExecution(plan, execution);
        }

        execution.completedAt = new Date().toISOString();
        execution.durationMs = Date.now() - startedAt;

        this.updateStatistics(plan, execution);
        this.updatePlanStatus(planId, "completed");
        this.recordHistory("plan.executed", execution);

        return execution;
      } catch (error) {
        execution.status = "failed";
        execution.errors.push(this.serializeError(error));
        execution.completedAt = new Date().toISOString();
        execution.durationMs = Date.now() - startedAt;

        this.updatePlanStatus(planId, "failed");
        this.recordHistory("plan.failed", execution);

        if (plan.rollbackEnabled) {
          await this.rollbackPlan(planId, context);
        }

        throw error;
      }
    });
  }

  async optimize(request) {
    const plan = this.createPlan(request);
    return this.executePlan(plan.id, request.context || {});
  }

  async optimizeIncremental(target, context = {}) {
    return this.optimize({ target, context, mode: "incremental", priority: "high" });
  }

  async optimizeBatch(targets, context = {}) {
    if (!Array.isArray(targets)) {
      throw new TypeError("Batch optimization requires an array of targets.");
    }

    const results = [];
    for (const target of targets) {
      results.push(await this.optimize({ target, context, mode: "batch" }));
    }
    return results;
  }

  async optimizeRealtime(target, context = {}) {
    return this.optimize({ target, context, mode: "real-time", priority: "critical" });
  }

  async rollbackPlan(planId, context = {}) {
    const plan = this.getPlan(planId);

    const rollbackResults = [];
    for (const strategyRef of [...plan.strategies].reverse()) {
      const strategy = this.strategies.get(strategyRef.id);
      if (strategy && typeof strategy.rollback === "function") {
        rollbackResults.push(await strategy.rollback({ plan, context, dependencies: this.dependencies }));
      }
    }

    this.updatePlanStatus(planId, "rolled-back");
    this.recordHistory("plan.rollback", { planId, rollbackResults });

    return rollbackResults;
  }

  simulate(planRequest) {
    const plan = this.createPlan({
      ...planRequest,
      id: planRequest.id || this.createId("simulation-plan")
    });

    const score = this.scorePlan(plan);

    return {
      plan,
      score,
      ranking: plan.strategies,
      simulatedAt: new Date().toISOString()
    };
  }

  recommend(context = {}) {
    const recommendations = [];

    for (const optimization of this.optimizations.values()) {
      const score = this.scoreOptimization(optimization, context);
      recommendations.push({
        optimizationId: optimization.id,
        score,
        rank: 0,
        reason: optimization.description || optimization.type || "enterprise optimization candidate"
      });
    }

    recommendations.sort((a, b) => b.score - a.score);
    recommendations.forEach((item, index) => {
      item.rank = index + 1;
    });

    return recommendations;
  }

  profile(key, metrics) {
    this.assertObject(metrics, "metrics");

    const profile = {
      key,
      metrics,
      analyzedAt: new Date().toISOString(),
      recommendations: this.recommend(metrics)
    };

    this.statistics.set(key, profile);
    this.recordHistory("performance.profiled", profile);

    return profile;
  }

  registerExtension(name, extension) {
    if (!name || typeof name !== "string") {
      throw new TypeError("Extension name must be a non-empty string.");
    }
    if (!extension || typeof extension !== "object") {
      throw new TypeError("Extension must be an object.");
    }

    this.extensions.set(name, Object.freeze({ ...extension }));
    return this.extensions.get(name);
  }

  getExtension(name) {
    return this.extensions.get(name) || null;
  }

  getPlan(planId) {
    const plan = this.plans.get(planId);
    if (!plan) {
      throw new Error(`Optimization plan not found: ${planId}`);
    }
    return plan;
  }

  updatePlanStatus(planId, status) {
    const plan = this.getPlan(planId);
    const updated = {
      ...plan,
      status,
      updatedAt: new Date().toISOString(),
      version: plan.version + 1
    };
    this.plans.set(planId, updated);
    return updated;
  }

  evaluateRules(request) {
    const applicable = [];

    for (const rule of this.rules.values()) {
      const evaluation = rule.evaluate(request);
      if (evaluation === true || evaluation?.applicable === true) {
        applicable.push({
          id: rule.id,
          weight: evaluation.weight || rule.weight || 1,
          category: rule.category || "general"
        });
      }
    }

    return applicable;
  }

  rankStrategies(request, rules) {
    const ranked = [];

    for (const strategy of this.strategies.values()) {
      const baseScore = Number(strategy.priority || 1);
      const ruleScore = rules.reduce((sum, rule) => sum + Number(rule.weight || 0), 0);
      const modeScore = strategy.mode === request.mode ? 5 : 0;

      ranked.push({
        id: strategy.id,
        score: baseScore + ruleScore + modeScore,
        type: strategy.type || "general"
      });
    }

    return ranked.sort((a, b) => b.score - a.score);
  }

  scorePlan(plan) {
    const strategyScore = plan.strategies.reduce((sum, strategy) => sum + strategy.score, 0);
    const ruleScore = plan.rules.reduce((sum, rule) => sum + rule.weight, 0);
    return strategyScore + ruleScore;
  }

  scoreOptimization(optimization, context) {
    const priority = Number(optimization.priority || 1);
    const cost = Number(context.cost || optimization.cost || 0);
    const impact = Number(optimization.impact || context.impact || 1);
    const risk = Number(optimization.risk || context.risk || 0);

    return Math.max(0, priority + impact * 10 - cost - risk);
  }

  validateExecution(plan, execution) {
    if (!execution.results.length && plan.strategies.length > 0) {
      throw new Error(`Optimization validation failed for plan ${plan.id}.`);
    }
    return true;
  }

  updateStatistics(plan, execution) {
    this.statistics.set(plan.id, {
      planId: plan.id,
      mode: plan.mode,
      status: execution.status,
      durationMs: execution.durationMs,
      strategyCount: plan.strategies.length,
      resultCount: execution.results.length,
      updatedAt: new Date().toISOString()
    });
  }

  recordHistory(event, payload) {
    this.history.push({
      event,
      payload,
      timestamp: new Date().toISOString(),
      engineVersion: this.version
    });
  }

  getHistory() {
    return [...this.history];
  }

  getStatistics() {
    return Array.from(this.statistics.values());
  }

  createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  serializeError(error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack
    };
  }

  assertDefinition(value, label) {
    this.assertObject(value, label);
    if (!value.id || typeof value.id !== "string") {
      throw new TypeError(`${label} requires a non-empty string id.`);
    }
  }

  assertObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${label} must be an object.`);
    }
  }
}

export default ScoringEngineOptimizationEngine;