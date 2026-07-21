/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * EnterpriseLayoutOptimizer
 * ------------------------------------------------------------
 * Orchestratore enterprise-grade per analisi, ottimizzazione,
 * recovery, template matching e responsive layout.
 *
 * Modulo indipendente.
 */

import LayoutAnalyzer from "./analyzer/LayoutAnalyzer";
import LayoutMetrics from "./analyzer/LayoutMetrics";
import LayoutScoreEngine from "./analyzer/LayoutScoreEngine";

import GapOptimizer from "./optimizers/GapOptimizer";
import AlignmentOptimizer from "./optimizers/AlignmentOptimizer";
import SizeOptimizer from "./optimizers/SizeOptimizer";
import BalanceOptimizer from "./optimizers/BalanceOptimizer";
import WhiteSpaceOptimizer from "./optimizers/WhiteSpaceOptimizer";

import CollisionRecoveryEngine from "./recovery/CollisionRecoveryEngine";

import DashboardTemplateEngine from "./templates/DashboardTemplateEngine";
import ResponsiveLayoutEngine from "./responsive/ResponsiveLayoutEngine";

class EnterpriseLayoutOptimizer {
  constructor(config = {}) {
    this.config = {
      enabled: true,
      autoRecover: true,
      autoScore: true,
      autoResponsive: true,
      autoTemplateMatch: true,
      preserveWidgetIdentity: true,
      optimizationMode: "balanced",
      minScoreThreshold: 75,
      maxOptimizationPasses: 3,
      ...config,
    };

    this.analyzer = new LayoutAnalyzer(this.config);
    this.metrics = new LayoutMetrics(this.config);
    this.scoreEngine = new LayoutScoreEngine(this.config);

    this.optimizers = {
      gap: new GapOptimizer(this.config),
      alignment: new AlignmentOptimizer(this.config),
      size: new SizeOptimizer(this.config),
      balance: new BalanceOptimizer(this.config),
      whitespace: new WhiteSpaceOptimizer(this.config),
    };

    this.recoveryEngine = new CollisionRecoveryEngine(this.config);
    this.templateEngine = new DashboardTemplateEngine(this.config);
    this.responsiveEngine = new ResponsiveLayoutEngine(this.config);

    this.pipeline = [
      "collisionRecovery",
      "gap",
      "alignment",
      "size",
      "balance",
      "whitespace",
      "responsive",
      "template",
      "score",
    ];
  }

  optimize(input = {}) {
    if (!this.config.enabled) {
      return this.createResult(input, input.widgets || [], {
        skipped: true,
        reason: "Layout optimizer disabled",
      });
    }

    const context = this.normalizeInput(input);
    let widgets = this.cloneWidgets(context.widgets);

    const initialAnalysis = this.analyze({
      ...context,
      widgets,
    });

    const result = {
      success: true,
      changed: false,
      widgets,
      initialAnalysis,
      finalAnalysis: null,
      score: null,
      template: null,
      responsive: null,
      recovery: null,
      optimizations: [],
      warnings: [],
      errors: [],
      metadata: {
        optimizer: "EnterpriseLayoutOptimizer",
        version: "1.0.0",
        mode: this.config.optimizationMode,
        passes: 0,
        timestamp: new Date().toISOString(),
      },
    };

    try {
      for (let pass = 1; pass <= this.config.maxOptimizationPasses; pass += 1) {
        result.metadata.passes = pass;

        const beforePass = JSON.stringify(widgets);

        widgets = this.executePipeline(widgets, context, result);

        const afterPass = JSON.stringify(widgets);

        if (beforePass === afterPass) {
          break;
        }

        result.changed = true;
      }

      result.widgets = widgets;

      result.finalAnalysis = this.analyze({
        ...context,
        widgets,
      });

      if (this.config.autoScore) {
        result.score = this.score({
          ...context,
          widgets,
          analysis: result.finalAnalysis,
        });
      }

      result.success = result.errors.length === 0;

      return result;
    } catch (error) {
      result.success = false;
      result.errors.push(this.normalizeError(error));

      return result;
    }
  }

  executePipeline(widgets, context, result) {
    let currentWidgets = this.cloneWidgets(widgets);

    this.pipeline.forEach((stage) => {
      switch (stage) {
        case "collisionRecovery":
          currentWidgets = this.runCollisionRecovery(
            currentWidgets,
            context,
            result
          );
          break;

        case "gap":
          currentWidgets = this.runOptimizer(
            "gap",
            currentWidgets,
            context,
            result
          );
          break;

        case "alignment":
          currentWidgets = this.runOptimizer(
            "alignment",
            currentWidgets,
            context,
            result
          );
          break;

        case "size":
          currentWidgets = this.runOptimizer(
            "size",
            currentWidgets,
            context,
            result
          );
          break;

        case "balance":
          currentWidgets = this.runOptimizer(
            "balance",
            currentWidgets,
            context,
            result
          );
          break;

        case "whitespace":
          currentWidgets = this.runOptimizer(
            "whitespace",
            currentWidgets,
            context,
            result
          );
          break;

        case "responsive":
          currentWidgets = this.runResponsiveEngine(
            currentWidgets,
            context,
            result
          );
          break;

        case "template":
          currentWidgets = this.runTemplateEngine(
            currentWidgets,
            context,
            result
          );
          break;

        case "score":
          this.runScoreCheckpoint(currentWidgets, context, result);
          break;

        default:
          result.warnings.push(`Unknown optimization stage: ${stage}`);
      }
    });

    return currentWidgets;
  }

  analyze(input = {}) {
    const context = this.normalizeInput(input);

    const analysis = this.analyzer.analyze(context);
    const metrics = this.metrics.calculate(context);

    return {
      analysis,
      metrics,
      timestamp: new Date().toISOString(),
    };
  }

  score(input = {}) {
    const context = this.normalizeInput(input);

    return this.scoreEngine.score(context);
  }

  runCollisionRecovery(widgets, context, result) {
    if (!this.config.autoRecover) {
      return widgets;
    }

    const recoveryResult = this.recoveryEngine.recover({
      ...context,
      widgets,
    });

    if (!recoveryResult) {
      return widgets;
    }

    result.recovery = recoveryResult;

    if (recoveryResult.warnings?.length) {
      result.warnings.push(...recoveryResult.warnings);
    }

    if (recoveryResult.errors?.length) {
      result.errors.push(...recoveryResult.errors);
    }

    if (Array.isArray(recoveryResult.widgets)) {
      result.optimizations.push({
        stage: "collisionRecovery",
        changed: recoveryResult.changed === true,
      });

      return recoveryResult.widgets;
    }

    return widgets;
  }

  runOptimizer(name, widgets, context, result) {
    const optimizer = this.optimizers[name];

    if (!optimizer || typeof optimizer.optimize !== "function") {
      result.warnings.push(`Optimizer not available: ${name}`);
      return widgets;
    }

    const optimizerResult = optimizer.optimize({
      ...context,
      widgets,
    });

    if (!optimizerResult) {
      return widgets;
    }

    result.optimizations.push({
      stage: name,
      changed: optimizerResult.changed === true,
      details: optimizerResult.details || null,
    });

    if (optimizerResult.warnings?.length) {
      result.warnings.push(...optimizerResult.warnings);
    }

    if (optimizerResult.errors?.length) {
      result.errors.push(...optimizerResult.errors);
    }

    return Array.isArray(optimizerResult.widgets)
      ? optimizerResult.widgets
      : widgets;
  }

  runResponsiveEngine(widgets, context, result) {
    if (!this.config.autoResponsive) {
      return widgets;
    }

    const responsiveResult = this.responsiveEngine.optimize({
      ...context,
      widgets,
    });

    if (!responsiveResult) {
      return widgets;
    }

    result.responsive = responsiveResult;

    result.optimizations.push({
      stage: "responsive",
      changed: responsiveResult.changed === true,
      breakpoint: responsiveResult.breakpoint || null,
    });

    if (responsiveResult.warnings?.length) {
      result.warnings.push(...responsiveResult.warnings);
    }

    if (responsiveResult.errors?.length) {
      result.errors.push(...responsiveResult.errors);
    }

    return Array.isArray(responsiveResult.widgets)
      ? responsiveResult.widgets
      : widgets;
  }

  runTemplateEngine(widgets, context, result) {
    if (!this.config.autoTemplateMatch) {
      return widgets;
    }

    const templateResult = this.templateEngine.match({
      ...context,
      widgets,
    });

    if (!templateResult) {
      return widgets;
    }

    result.template = templateResult;

    result.optimizations.push({
      stage: "template",
      changed: templateResult.changed === true,
      templateId: templateResult.templateId || null,
      confidence: templateResult.confidence || null,
    });

    if (templateResult.warnings?.length) {
      result.warnings.push(...templateResult.warnings);
    }

    if (templateResult.errors?.length) {
      result.errors.push(...templateResult.errors);
    }

    return Array.isArray(templateResult.widgets)
      ? templateResult.widgets
      : widgets;
  }

  runScoreCheckpoint(widgets, context, result) {
    if (!this.config.autoScore) {
      return;
    }

    const score = this.score({
      ...context,
      widgets,
    });

    result.score = score;

    if (
      typeof score?.total === "number" &&
      score.total < this.config.minScoreThreshold
    ) {
      result.warnings.push(
        `Layout score below threshold: ${score.total}/${this.config.minScoreThreshold}`
      );
    }
  }

  createResult(input, widgets, metadata = {}) {
    return {
      success: true,
      changed: false,
      widgets,
      initialAnalysis: null,
      finalAnalysis: null,
      score: null,
      template: null,
      responsive: null,
      recovery: null,
      optimizations: [],
      warnings: [],
      errors: [],
      metadata: {
        optimizer: "EnterpriseLayoutOptimizer",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        ...metadata,
      },
      input,
    };
  }

  normalizeInput(input = {}) {
    return {
      widgets: Array.isArray(input.widgets) ? input.widgets : [],
      container: input.container || {},
      viewport: input.viewport || {},
      grid: input.grid || {},
      constraints: input.constraints || {},
      template: input.template || null,
      breakpoint: input.breakpoint || null,
      metadata: input.metadata || {},
      options: {
        ...this.config,
        ...(input.options || {}),
      },
    };
  }

  cloneWidgets(widgets = []) {
    return widgets.map((widget) => ({
      ...widget,
      position: widget.position ? { ...widget.position } : undefined,
      size: widget.size ? { ...widget.size } : undefined,
      constraints: widget.constraints ? { ...widget.constraints } : undefined,
      metadata: widget.metadata ? { ...widget.metadata } : undefined,
    }));
  }

  normalizeError(error) {
    return {
      message: error?.message || "Unknown layout optimizer error",
      stack: error?.stack || null,
      timestamp: new Date().toISOString(),
    };
  }

  setPipeline(pipeline = []) {
    if (!Array.isArray(pipeline)) {
      return;
    }

    this.pipeline = pipeline;
  }

  setConfig(config = {}) {
    this.config = {
      ...this.config,
      ...config,
    };
  }

  getConfig() {
    return { ...this.config };
  }

  getPipeline() {
    return [...this.pipeline];
  }
}

export default EnterpriseLayoutOptimizer;