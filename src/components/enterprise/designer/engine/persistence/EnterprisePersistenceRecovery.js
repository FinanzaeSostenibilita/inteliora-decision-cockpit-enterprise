/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Recovery Engine
 *
 * File:
 * src/components/enterprise/designer/engine/persistence/EnterprisePersistenceRecovery.js
 */

export const ENTERPRISE_RECOVERY_VERSION = '2.0.0';

export const RecoverySeverity = Object.freeze({
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
});

export const RecoveryStatus = Object.freeze({
  IDLE: 'idle',
  PLANNING: 'planning',
  RUNNING: 'running',
  VALIDATING: 'validating',
  COMPLETED: 'completed',
  PARTIAL: 'partial',
  FAILED: 'failed',
  ROLLED_BACK: 'rolled_back',
});

export const RecoveryStrategyType = Object.freeze({
  CRASH: 'crash_recovery',
  INTERRUPTED_TRANSACTION: 'interrupted_transaction_recovery',
  CHECKPOINT: 'checkpoint_recovery',
  ROLLBACK: 'rollback_recovery',
  FORWARD: 'forward_recovery',
  STATE_RECONSTRUCTION: 'state_reconstruction',
  WORKSPACE_RECONSTRUCTION: 'workspace_reconstruction',
  CORRUPTION_REPAIR: 'corruption_repair',
});

const DEFAULT_OPTIONS = Object.freeze({
  strict: false,
  deterministic: true,
  immutable: true,
  validateBeforeRecovery: true,
  validateAfterRecovery: true,
  verifyRecovery: true,
  allowMigration: true,
  allowPartialRecovery: true,
  allowForwardRecovery: true,
  allowRollbackRecovery: true,
  maxReportEvents: 500,
  logger: null,
});

const deepClone = value => {
  if (value === null || typeof value !== 'object') return value;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

const deepFreeze = value => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;

  Object.freeze(value);

  Object.getOwnPropertyNames(value).forEach(key => {
    const child = value[key];
    if (child && typeof child === 'object') deepFreeze(child);
  });

  return value;
};

const now = () => new Date().toISOString();

const stableStringify = value => {
  const normalize = input => {
    if (Array.isArray(input)) return input.map(normalize);

    if (input && typeof input === 'object') {
      return Object.keys(input)
        .sort()
        .reduce((acc, key) => {
          acc[key] = normalize(input[key]);
          return acc;
        }, {});
    }

    return input;
  };

  return JSON.stringify(normalize(value));
};

const createHash = value => {
  const text = typeof value === 'string' ? value : stableStringify(value);
  let hash = 2166136261;

  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }

  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
};

class EnterpriseRecoveryReport {
  constructor(context) {
    this.id = context.recoveryId;
    this.status = RecoveryStatus.IDLE;
    this.startedAt = context.startedAt;
    this.completedAt = null;
    this.durationMs = 0;
    this.strategy = null;
    this.sourceVersion = context.sourceVersion || null;
    this.targetVersion = context.targetVersion || null;
    this.events = [];
    this.errors = [];
    this.warnings = [];
    this.statistics = {
      recoveredEntities: 0,
      repairedEntities: 0,
      discardedEntities: 0,
      reconstructedWorkspaces: 0,
      reconstructedLayouts: 0,
      reconstructedWidgets: 0,
      reconstructedConnections: 0,
      reconstructedMetadata: 0,
      reconstructedSettings: 0,
      checkpointsEvaluated: 0,
      transactionsEvaluated: 0,
      validationRuns: 0,
      verificationRuns: 0,
      migrationsApplied: 0,
    };
    this.performance = {
      planningMs: 0,
      executionMs: 0,
      validationMs: 0,
      verificationMs: 0,
      totalMs: 0,
    };
    this.hashes = {
      input: null,
      output: null,
      plan: null,
    };
  }

  setStatus(status) {
    this.status = status;
  }

  addEvent(type, message, details = {}, severity = RecoverySeverity.INFO) {
    const entry = {
      timestamp: now(),
      type,
      severity,
      message,
      details,
    };

    this.events.push(entry);

    if (severity === RecoverySeverity.ERROR || severity === RecoverySeverity.CRITICAL) {
      this.errors.push(entry);
    }

    if (severity === RecoverySeverity.WARNING) {
      this.warnings.push(entry);
    }

    return entry;
  }

  increment(key, amount = 1) {
    this.statistics[key] = (this.statistics[key] || 0) + amount;
  }

  finish(status) {
    this.status = status;
    this.completedAt = now();
    this.durationMs = Date.parse(this.completedAt) - Date.parse(this.startedAt);
    this.performance.totalMs = this.durationMs;
  }

  toJSON(maxEvents = 500) {
    return {
      id: this.id,
      status: this.status,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      durationMs: this.durationMs,
      strategy: this.strategy,
      sourceVersion: this.sourceVersion,
      targetVersion: this.targetVersion,
      events: this.events.slice(-maxEvents),
      errors: this.errors,
      warnings: this.warnings,
      statistics: this.statistics,
      performance: this.performance,
      hashes: this.hashes,
    };
  }
}

export class EnterprisePersistenceRecovery {
  constructor(dependencies = {}, options = {}) {
    this.options = Object.freeze({ ...DEFAULT_OPTIONS, ...options });

    this.engine = dependencies.engine || null;
    this.adapter = dependencies.adapter || null;
    this.store = dependencies.store || null;
    this.serializer = dependencies.serializer || null;
    this.validator = dependencies.validator || null;
    this.migration = dependencies.migration || null;
    this.compatibility = dependencies.compatibility || null;
    this.logger = dependencies.logger || this.options.logger || null;

    this.status = RecoveryStatus.IDLE;
    this.hooks = {
      beforeRecovery: new Set(),
      afterRecovery: new Set(),
      beforeStrategy: new Set(),
      afterStrategy: new Set(),
      beforeValidation: new Set(),
      afterValidation: new Set(),
      onError: new Set(),
      onReport: new Set(),
    };

    this.strategyRegistry = new Map();
    this.registerDefaultStrategies();
  }

  registerDefaultStrategies() {
    this.registerStrategy(RecoveryStrategyType.CRASH, this.crashRecoveryStrategy.bind(this));
    this.registerStrategy(
      RecoveryStrategyType.INTERRUPTED_TRANSACTION,
      this.interruptedTransactionRecoveryStrategy.bind(this),
    );
    this.registerStrategy(RecoveryStrategyType.CHECKPOINT, this.checkpointRecoveryStrategy.bind(this));
    this.registerStrategy(RecoveryStrategyType.ROLLBACK, this.rollbackRecoveryStrategy.bind(this));
    this.registerStrategy(RecoveryStrategyType.FORWARD, this.forwardRecoveryStrategy.bind(this));
    this.registerStrategy(
      RecoveryStrategyType.STATE_RECONSTRUCTION,
      this.stateReconstructionStrategy.bind(this),
    );
    this.registerStrategy(
      RecoveryStrategyType.WORKSPACE_RECONSTRUCTION,
      this.workspaceReconstructionStrategy.bind(this),
    );
    this.registerStrategy(
      RecoveryStrategyType.CORRUPTION_REPAIR,
      this.corruptionRepairStrategy.bind(this),
    );
  }

  registerStrategy(type, executor, metadata = {}) {
    if (!type || typeof executor !== 'function') {
      throw new TypeError('Recovery strategy requires a type and an executor function.');
    }

    this.strategyRegistry.set(type, {
      type,
      executor,
      metadata: Object.freeze({ ...metadata }),
      registeredAt: now(),
    });

    return this;
  }

  on(hookName, callback) {
    if (!this.hooks[hookName]) {
      throw new Error(`Unknown recovery hook: ${hookName}`);
    }

    if (typeof callback !== 'function') {
      throw new TypeError('Recovery hook callback must be a function.');
    }

    this.hooks[hookName].add(callback);

    return () => this.hooks[hookName].delete(callback);
  }

  async recover(input, recoveryOptions = {}) {
    const options = Object.freeze({ ...this.options, ...recoveryOptions });
    const context = this.createRecoveryContext(input, options);
    const report = new EnterpriseRecoveryReport(context);

    this.status = RecoveryStatus.PLANNING;
    report.setStatus(RecoveryStatus.PLANNING);
    report.hashes.input = createHash(input);

    try {
      await this.runHooks('beforeRecovery', context, report);

      const planningStart = performance.now();
      const plan = await this.createRecoveryPlan(input, context, report);
      report.performance.planningMs = Math.round(performance.now() - planningStart);
      report.hashes.plan = createHash(plan);
      report.strategy = plan.primaryStrategy;

      this.status = RecoveryStatus.RUNNING;
      report.setStatus(RecoveryStatus.RUNNING);

      let recoveredState = await this.executePlan(plan, input, context, report);

      if (options.allowMigration) {
        recoveredState = await this.applyMigrationIfRequired(recoveredState, context, report);
      }

      recoveredState = await this.validateAndVerify(recoveredState, context, report);

      const finalState = options.immutable ? deepFreeze(deepClone(recoveredState)) : recoveredState;

      report.hashes.output = createHash(finalState);
      report.finish(RecoveryStatus.COMPLETED);

      this.status = RecoveryStatus.COMPLETED;

      await this.runHooks('afterRecovery', context, report, finalState);
      await this.runHooks('onReport', context, report, finalState);

      this.log('info', 'Persistence recovery completed.', {
        recoveryId: context.recoveryId,
        strategy: report.strategy,
        durationMs: report.durationMs,
      });

      return {
        ok: true,
        status: RecoveryStatus.COMPLETED,
        state: finalState,
        report: report.toJSON(options.maxReportEvents),
      };
    } catch (error) {
      this.status = RecoveryStatus.FAILED;
      report.addEvent(
        'recovery_failed',
        error.message || 'Recovery failed.',
        { stack: error.stack },
        RecoverySeverity.CRITICAL,
      );
      report.finish(RecoveryStatus.FAILED);

      await this.runHooks('onError', context, report, error).catch(() => null);
      await this.runHooks('onReport', context, report, null).catch(() => null);

      this.log('error', 'Persistence recovery failed.', {
        recoveryId: context.recoveryId,
        error: error.message,
      });

      if (options.strict) throw error;

      return {
        ok: false,
        status: RecoveryStatus.FAILED,
        state: null,
        report: report.toJSON(options.maxReportEvents),
        error,
      };
    }
  }

  createRecoveryContext(input, options) {
    const sourceVersion =
      input?.version ||
      input?.metadata?.version ||
      input?.workspace?.version ||
      input?.persistence?.version ||
      null;

    const targetVersion =
      options.targetVersion ||
      this.migration?.currentVersion ||
      this.migration?.version ||
      sourceVersion ||
      ENTERPRISE_RECOVERY_VERSION;

    return {
      recoveryId: `recovery-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      startedAt: now(),
      sourceVersion,
      targetVersion,
      options,
      dependencies: {
        hasEngine: Boolean(this.engine),
        hasAdapter: Boolean(this.adapter),
        hasStore: Boolean(this.store),
        hasSerializer: Boolean(this.serializer),
        hasValidator: Boolean(this.validator),
        hasMigration: Boolean(this.migration),
        hasCompatibility: Boolean(this.compatibility),
      },
      transaction: {
        id: `recovery-tx-${Date.now()}`,
        startedAt: now(),
        committed: false,
        rolledBack: false,
      },
    };
  }

  async createRecoveryPlan(input, context, report) {
    const corruption = this.detectCorruption(input);
    const interruptedTransactions = this.extractInterruptedTransactions(input);
    const checkpoints = this.extractCheckpoints(input);
    const crashMarkers = this.extractCrashMarkers(input);

    report.addEvent('corruption_detection_completed', 'Corruption scan completed.', corruption);
    report.increment('transactionsEvaluated', interruptedTransactions.length);
    report.increment('checkpointsEvaluated', checkpoints.length);

    const strategies = [];

    if (corruption.isCorrupted) strategies.push(RecoveryStrategyType.CORRUPTION_REPAIR);
    if (crashMarkers.length) strategies.push(RecoveryStrategyType.CRASH);
    if (interruptedTransactions.length) {
      strategies.push(RecoveryStrategyType.INTERRUPTED_TRANSACTION);
    }
    if (checkpoints.length) strategies.push(RecoveryStrategyType.CHECKPOINT);

    if (context.options.allowRollbackRecovery) strategies.push(RecoveryStrategyType.ROLLBACK);
    if (context.options.allowForwardRecovery) strategies.push(RecoveryStrategyType.FORWARD);

    strategies.push(RecoveryStrategyType.STATE_RECONSTRUCTION);
    strategies.push(RecoveryStrategyType.WORKSPACE_RECONSTRUCTION);

    const uniqueStrategies = [...new Set(strategies)].filter(type => this.strategyRegistry.has(type));

    return {
      id: `plan-${context.recoveryId}`,
      createdAt: now(),
      primaryStrategy: uniqueStrategies[0] || RecoveryStrategyType.STATE_RECONSTRUCTION,
      strategies: uniqueStrategies,
      corruption,
      interruptedTransactions,
      checkpoints,
      crashMarkers,
      deterministic: context.options.deterministic,
      targetVersion: context.targetVersion,
    };
  }

  async executePlan(plan, input, context, report) {
    const executionStart = performance.now();
    let state = context.options.immutable ? deepClone(input) : input;

    for (const strategyType of plan.strategies) {
      const strategy = this.strategyRegistry.get(strategyType);

      await this.runHooks('beforeStrategy', context, report, {
        strategy: strategyType,
        state,
      });

      report.addEvent('strategy_started', `Recovery strategy started: ${strategyType}`, {
        strategy: strategyType,
      });

      const result = await strategy.executor(state, plan, context, report);

      if (result?.state) {
        state = context.options.immutable ? deepClone(result.state) : result.state;
      }

      report.addEvent('strategy_completed', `Recovery strategy completed: ${strategyType}`, {
        strategy: strategyType,
        changed: Boolean(result?.changed),
      });

      await this.runHooks('afterStrategy', context, report, {
        strategy: strategyType,
        state,
        result,
      });
    }

    report.performance.executionMs = Math.round(performance.now() - executionStart);

    return state;
  }

  async crashRecoveryStrategy(state, plan, context, report) {
    const nextState = this.ensureBaseState(state);

    nextState.metadata.recovery = {
      ...(nextState.metadata.recovery || {}),
      recoveredFromCrash: true,
      crashMarkers: plan.crashMarkers,
      recoveredAt: now(),
    };

    report.increment('recoveredEntities');

    return { changed: true, state: nextState };
  }

  async interruptedTransactionRecoveryStrategy(state, plan, context, report) {
    const nextState = this.ensureBaseState(state);
    const transactions = plan.interruptedTransactions;

    nextState.persistence.transactions = (nextState.persistence.transactions || []).map(tx => {
      if (!transactions.some(item => item.id === tx.id)) return tx;

      return {
        ...tx,
        status: tx.rollbackAvailable ? 'rolled_back' : 'reconstructed',
        recoveredAt: now(),
      };
    });

    report.increment('repairedEntities', transactions.length);

    return { changed: transactions.length > 0, state: nextState };
  }

  async checkpointRecoveryStrategy(state, plan, context, report) {
    const latestCheckpoint = this.selectLatestValidCheckpoint(plan.checkpoints);

    if (!latestCheckpoint?.state) {
      return { changed: false, state };
    }

    const checkpointState = this.ensureBaseState(latestCheckpoint.state);

    checkpointState.metadata.recovery = {
      ...(checkpointState.metadata.recovery || {}),
      checkpointId: latestCheckpoint.id,
      checkpointRecoveredAt: now(),
    };

    report.increment('recoveredEntities');
    report.addEvent('checkpoint_selected', 'Valid checkpoint selected for recovery.', {
      checkpointId: latestCheckpoint.id,
      timestamp: latestCheckpoint.timestamp,
    });

    return { changed: true, state: checkpointState };
  }

  async rollbackRecoveryStrategy(state, plan, context, report) {
    const nextState = this.ensureBaseState(state);

    const rollbackPoint =
      nextState.persistence?.rollbackPoint ||
      nextState.history?.rollbackPoint ||
      nextState.metadata?.rollbackPoint ||
      null;

    if (!rollbackPoint?.state) {
      return { changed: false, state: nextState };
    }

    const rollbackState = this.ensureBaseState(rollbackPoint.state);

    rollbackState.metadata.recovery = {
      ...(rollbackState.metadata.recovery || {}),
      rollbackRecoveredAt: now(),
      rollbackPointId: rollbackPoint.id || null,
    };

    report.increment('recoveredEntities');

    return { changed: true, state: rollbackState };
  }

  async forwardRecoveryStrategy(state, plan, context, report) {
    const nextState = this.ensureBaseState(state);
    const forwardLog = nextState.persistence?.forwardLog || nextState.forwardLog || [];

    if (!Array.isArray(forwardLog) || !forwardLog.length) {
      return { changed: false, state: nextState };
    }

    let reconstructed = nextState;

    for (const entry of forwardLog) {
      reconstructed = this.applyForwardLogEntry(reconstructed, entry);
      report.increment('repairedEntities');
    }

    reconstructed.metadata.recovery = {
      ...(reconstructed.metadata.recovery || {}),
      forwardRecoveredAt: now(),
      forwardEntriesApplied: forwardLog.length,
    };

    return { changed: true, state: reconstructed };
  }

  async stateReconstructionStrategy(state, plan, context, report) {
    const nextState = this.ensureBaseState(state);

    nextState.workspace = this.reconstructWorkspace(nextState.workspace, report);
    nextState.layout = this.reconstructLayout(nextState.layout, nextState.workspace, report);
    nextState.widgets = this.reconstructWidgets(nextState.widgets, nextState.workspace, report);
    nextState.connections = this.reconstructConnections(nextState.connections, nextState.widgets, report);
    nextState.metadata = this.reconstructMetadata(nextState.metadata, context, report);
    nextState.settings = this.reconstructSettings(nextState.settings, report);

    report.increment('recoveredEntities');

    return { changed: true, state: nextState };
  }

  async workspaceReconstructionStrategy(state, plan, context, report) {
    const nextState = this.ensureBaseState(state);

    nextState.workspace = this.reconstructWorkspace(nextState.workspace, report);
    nextState.layout = this.reconstructLayout(nextState.layout, nextState.workspace, report);
    nextState.widgets = this.reconstructWidgets(nextState.widgets, nextState.workspace, report);
    nextState.connections = this.reconstructConnections(nextState.connections, nextState.widgets, report);

    return { changed: true, state: nextState };
  }

  async corruptionRepairStrategy(state, plan, context, report) {
    const nextState = this.ensureBaseState(state);

    if (plan.corruption.paths.length) {
      for (const path of plan.corruption.paths) {
        this.repairPath(nextState, path, report);
      }
    }

    nextState.metadata.recovery = {
      ...(nextState.metadata.recovery || {}),
      corruptionRepairedAt: now(),
      corruptionPaths: plan.corruption.paths,
    };

    return { changed: plan.corruption.paths.length > 0, state: nextState };
  }

  ensureBaseState(state) {
    const base = state && typeof state === 'object' ? deepClone(state) : {};

    return {
      version: base.version || base.metadata?.version || ENTERPRISE_RECOVERY_VERSION,
      workspace: base.workspace || {},
      layout: base.layout || {},
      widgets: Array.isArray(base.widgets) ? base.widgets : [],
      connections: Array.isArray(base.connections) ? base.connections : [],
      metadata: base.metadata || {},
      settings: base.settings || {},
      persistence: base.persistence || {},
      ...base,
    };
  }

  reconstructWorkspace(workspace, report) {
    const reconstructed = {
      id: workspace?.id || `workspace-${Date.now()}`,
      name: workspace?.name || 'Recovered Workspace',
      type: workspace?.type || 'enterprise-decision-cockpit',
      version: workspace?.version || ENTERPRISE_RECOVERY_VERSION,
      createdAt: workspace?.createdAt || now(),
      updatedAt: now(),
      status: 'recovered',
      ...workspace,
    };

    report.increment('reconstructedWorkspaces');

    return reconstructed;
  }

  reconstructLayout(layout, workspace, report) {
    const reconstructed = {
      id: layout?.id || `layout-${workspace?.id || Date.now()}`,
      workspaceId: layout?.workspaceId || workspace?.id || null,
      mode: layout?.mode || 'absolute',
      grid: layout?.grid || { columns: 12, rowHeight: 24, gap: 12 },
      breakpoints: layout?.breakpoints || {},
      items: Array.isArray(layout?.items) ? layout.items : [],
      updatedAt: now(),
      ...layout,
    };

    report.increment('reconstructedLayouts');

    return reconstructed;
  }

  reconstructWidgets(widgets, workspace, report) {
    const source = Array.isArray(widgets) ? widgets : [];

    const reconstructed = source
      .filter(widget => widget && typeof widget === 'object')
      .map((widget, index) => ({
        id: widget.id || `widget-${index + 1}`,
        workspaceId: widget.workspaceId || workspace?.id || null,
        type: widget.type || 'unknown',
        title: widget.title || `Recovered Widget ${index + 1}`,
        props: widget.props || {},
        data: widget.data || null,
        layout: widget.layout || {
          x: 0,
          y: index * 4,
          w: 4,
          h: 4,
        },
        metadata: {
          ...(widget.metadata || {}),
          recovered: true,
          recoveredAt: now(),
        },
        ...widget,
      }));

    report.increment('reconstructedWidgets', reconstructed.length);

    return reconstructed;
  }

  reconstructConnections(connections, widgets, report) {
    const source = Array.isArray(connections) ? connections : [];
    const widgetIds = new Set((widgets || []).map(widget => widget.id));

    const reconstructed = source
      .filter(connection => connection && typeof connection === 'object')
      .filter(connection => {
        const valid =
          !connection.sourceWidgetId ||
          !connection.targetWidgetId ||
          (widgetIds.has(connection.sourceWidgetId) && widgetIds.has(connection.targetWidgetId));

        if (!valid) report.increment('discardedEntities');

        return valid;
      })
      .map((connection, index) => ({
        id: connection.id || `connection-${index + 1}`,
        type: connection.type || 'data',
        sourceWidgetId: connection.sourceWidgetId || null,
        targetWidgetId: connection.targetWidgetId || null,
        mapping: connection.mapping || {},
        metadata: {
          ...(connection.metadata || {}),
          recovered: true,
          recoveredAt: now(),
        },
        ...connection,
      }));

    report.increment('reconstructedConnections', reconstructed.length);

    return reconstructed;
  }

  reconstructMetadata(metadata, context, report) {
    const reconstructed = {
      version: metadata?.version || context.targetVersion || ENTERPRISE_RECOVERY_VERSION,
      createdAt: metadata?.createdAt || now(),
      updatedAt: now(),
      recovered: true,
      recoveredAt: now(),
      recoveryEngineVersion: ENTERPRISE_RECOVERY_VERSION,
      ...metadata,
    };

    report.increment('reconstructedMetadata');

    return reconstructed;
  }

  reconstructSettings(settings, report) {
    const reconstructed = {
      autosave: true,
      deterministicPersistence: true,
      recoveryEnabled: true,
      ...settings,
      recoveredAt: now(),
    };

    report.increment('reconstructedSettings');

    return reconstructed;
  }

  detectCorruption(input) {
    const paths = [];
    const issues = [];

    const inspect = (value, path = '$') => {
      if (value === undefined) {
        paths.push(path);
        issues.push({ path, reason: 'undefined_value' });
        return;
      }

      if (typeof value === 'number' && Number.isNaN(value)) {
        paths.push(path);
        issues.push({ path, reason: 'nan_value' });
        return;
      }

      if (!value || typeof value !== 'object') return;

      if (Object.prototype.hasOwnProperty.call(value, '__proto__')) {
        paths.push(path);
        issues.push({ path, reason: 'prototype_pollution_key' });
      }

      if (Object.prototype.hasOwnProperty.call(value, 'constructor')) {
        paths.push(path);
        issues.push({ path, reason: 'constructor_key' });
      }

      for (const key of Object.keys(value)) {
        inspect(value[key], `${path}.${key}`);
      }
    };

    try {
      inspect(input);
      stableStringify(input);
    } catch (error) {
      paths.push('$');
      issues.push({ path: '$', reason: 'serialization_failure', message: error.message });
    }

    return {
      isCorrupted: issues.length > 0,
      paths: [...new Set(paths)],
      issues,
      checkedAt: now(),
    };
  }

  extractInterruptedTransactions(input) {
    const transactions =
      input?.persistence?.transactions ||
      input?.transactions ||
      input?.metadata?.transactions ||
      [];

    if (!Array.isArray(transactions)) return [];

    return transactions.filter(tx => {
      return tx && ['running', 'pending', 'committing', 'prepared'].includes(tx.status);
    });
  }

  extractCheckpoints(input) {
    const checkpoints =
      input?.persistence?.checkpoints ||
      input?.checkpoints ||
      input?.metadata?.checkpoints ||
      [];

    if (!Array.isArray(checkpoints)) return [];

    return checkpoints
      .filter(checkpoint => checkpoint && checkpoint.state)
      .sort((a, b) => {
        const left = Date.parse(a.timestamp || a.createdAt || 0);
        const right = Date.parse(b.timestamp || b.createdAt || 0);
        return right - left;
      });
  }

  extractCrashMarkers(input) {
    const markers =
      input?.persistence?.crashMarkers ||
      input?.crashMarkers ||
      input?.metadata?.crashMarkers ||
      [];

    return Array.isArray(markers) ? markers : [];
  }

  selectLatestValidCheckpoint(checkpoints) {
    return checkpoints.find(checkpoint => {
      const corruption = this.detectCorruption(checkpoint.state);
      return !corruption.isCorrupted;
    });
  }

  applyForwardLogEntry(state, entry) {
    const nextState = deepClone(state);

    if (!entry || typeof entry !== 'object') return nextState;

    if (entry.type === 'set' && entry.path) {
      this.setByPath(nextState, entry.path, entry.value);
    }

    if (entry.type === 'merge' && entry.path) {
      const current = this.getByPath(nextState, entry.path);
      this.setByPath(nextState, entry.path, {
        ...(current && typeof current === 'object' ? current : {}),
        ...(entry.value && typeof entry.value === 'object' ? entry.value : {}),
      });
    }

    if (entry.type === 'remove' && entry.path) {
      this.deleteByPath(nextState, entry.path);
    }

    return nextState;
  }

  repairPath(state, path, report) {
    if (!path || path === '$') return;

    const cleanPath = path.replace(/^\$\./, '');

    if (
      cleanPath.endsWith('__proto__') ||
      cleanPath.endsWith('constructor') ||
      cleanPath.includes('.__proto__') ||
      cleanPath.includes('.constructor')
    ) {
      this.deleteByPath(state, cleanPath);
      report.increment('repairedEntities');
      return;
    }

    const value = this.getByPath(state, cleanPath);

    if (value === undefined || (typeof value === 'number' && Number.isNaN(value))) {
      this.deleteByPath(state, cleanPath);
      report.increment('repairedEntities');
    }
  }

  async applyMigrationIfRequired(state, context, report) {
    if (!this.migration) return state;

    const currentVersion = state?.version || state?.metadata?.version || context.sourceVersion;
    const targetVersion = context.targetVersion;

    if (!currentVersion || !targetVersion || currentVersion === targetVersion) return state;

    if (typeof this.migration.migrate === 'function') {
      const migrated = await this.migration.migrate(state, {
        fromVersion: currentVersion,
        toVersion: targetVersion,
        recovery: true,
      });

      report.increment('migrationsApplied');
      report.addEvent('migration_applied', 'Recovery migration applied.', {
        fromVersion: currentVersion,
        toVersion: targetVersion,
      });

      return migrated?.state || migrated || state;
    }

    return state;
  }

  async validateAndVerify(state, context, report) {
    let nextState = state;

    if (context.options.validateAfterRecovery && this.validator) {
      await this.runHooks('beforeValidation', context, report, nextState);

      const validationStart = performance.now();
      const validationResult = await this.validateState(nextState);
      report.performance.validationMs = Math.round(performance.now() - validationStart);
      report.increment('validationRuns');

      await this.runHooks('afterValidation', context, report, validationResult);

      if (!validationResult.valid) {
        report.addEvent(
          'validation_failed',
          'Recovered state failed validation.',
          validationResult,
          RecoverySeverity.ERROR,
        );

        if (context.options.strict || !context.options.allowPartialRecovery) {
          throw new Error('Recovered state failed validation.');
        }

        nextState = this.repairValidationIssues(nextState, validationResult, report);
      }
    }

    if (context.options.verifyRecovery) {
      const verificationStart = performance.now();
      const verified = this.verifyRecovery(nextState, report);
      report.performance.verificationMs = Math.round(performance.now() - verificationStart);
      report.increment('verificationRuns');

      if (!verified.ok) {
        report.addEvent(
          'verification_failed',
          'Recovered state failed verification.',
          verified,
          RecoverySeverity.ERROR,
        );

        if (context.options.strict) {
          throw new Error('Recovered state failed verification.');
        }
      }
    }

    return nextState;
  }

  async validateState(state) {
    if (!this.validator) return { valid: true, errors: [] };

    if (typeof this.validator.validate === 'function') {
      return this.validator.validate(state);
    }

    if (typeof this.validator.validateWorkspace === 'function') {
      return this.validator.validateWorkspace(state);
    }

    return { valid: true, errors: [] };
  }

  repairValidationIssues(state, validationResult, report) {
    const nextState = this.ensureBaseState(state);
    const errors = validationResult?.errors || validationResult?.issues || [];

    for (const error of errors) {
      const path = error.path || error.instancePath || error.dataPath;
      if (path) this.repairPath(nextState, String(path).replace(/^\//, '').replace(/\//g, '.'), report);
    }

    return nextState;
  }

  verifyRecovery(state, report) {
    const corruption = this.detectCorruption(state);
    const hasWorkspace = Boolean(state?.workspace && typeof state.workspace === 'object');
    const hasLayout = Boolean(state?.layout && typeof state.layout === 'object');
    const hasWidgets = Array.isArray(state?.widgets);
    const hasConnections = Array.isArray(state?.connections);
    const hasMetadata = Boolean(state?.metadata && typeof state.metadata === 'object');
    const hasSettings = Boolean(state?.settings && typeof state.settings === 'object');

    const ok =
      !corruption.isCorrupted &&
      hasWorkspace &&
      hasLayout &&
      hasWidgets &&
      hasConnections &&
      hasMetadata &&
      hasSettings;

    report.addEvent('recovery_verification_completed', 'Recovery verification completed.', {
      ok,
      hasWorkspace,
      hasLayout,
      hasWidgets,
      hasConnections,
      hasMetadata,
      hasSettings,
      corruption,
    });

    return {
      ok,
      corruption,
      checks: {
        hasWorkspace,
        hasLayout,
        hasWidgets,
        hasConnections,
        hasMetadata,
        hasSettings,
      },
    };
  }

  getByPath(target, path) {
    return String(path)
      .split('.')
      .filter(Boolean)
      .reduce((acc, key) => (acc && typeof acc === 'object' ? acc[key] : undefined), target);
  }

  setByPath(target, path, value) {
    const keys = String(path).split('.').filter(Boolean);
    let cursor = target;

    keys.slice(0, -1).forEach(key => {
      if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = {};
      cursor = cursor[key];
    });

    cursor[keys[keys.length - 1]] = value;
  }

  deleteByPath(target, path) {
    const keys = String(path).split('.').filter(Boolean);
    let cursor = target;

    keys.slice(0, -1).forEach(key => {
      if (!cursor[key] || typeof cursor[key] !== 'object') return;
      cursor = cursor[key];
    });

    delete cursor[keys[keys.length - 1]];
  }

  async runHooks(hookName, ...args) {
    const hooks = this.hooks[hookName];

    if (!hooks || !hooks.size) return;

    for (const hook of hooks) {
      await hook(...args);
    }
  }

  log(level, message, payload = {}) {
    if (!this.logger) return;

    if (typeof this.logger[level] === 'function') {
      this.logger[level](message, payload);
      return;
    }

    if (typeof this.logger.log === 'function') {
      this.logger.log(level, message, payload);
    }
  }

  getStatus() {
    return {
      status: this.status,
      version: ENTERPRISE_RECOVERY_VERSION,
      registeredStrategies: [...this.strategyRegistry.keys()],
      hooks: Object.keys(this.hooks).reduce((acc, key) => {
        acc[key] = this.hooks[key].size;
        return acc;
      }, {}),
    };
  }
}

export default EnterprisePersistenceRecovery;