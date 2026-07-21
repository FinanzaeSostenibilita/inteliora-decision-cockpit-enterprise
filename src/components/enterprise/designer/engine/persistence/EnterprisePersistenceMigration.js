/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Enterprise Persistence Migration
 *
 * Path:
 * src/components/enterprise/designer/engine/persistence/EnterprisePersistenceMigration.js
 */

const DEFAULT_MIGRATION_OPTIONS = Object.freeze({
  strict: true,
  deterministic: true,
  immutable: true,
  autoResolveConflicts: false,
  validateBefore: true,
  validateAfter: true,
  createCheckpoints: true,
  allowRollback: true,
  dryRun: false,
  maxPipelineDepth: 100,
  logger: null,
});

const MIGRATION_STATUS = Object.freeze({
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  ROLLED_BACK: 'rolled_back',
  SKIPPED: 'skipped',
});

const MIGRATION_SCOPE = Object.freeze({
  SCHEMA: 'schema',
  WORKSPACE: 'workspace',
  LAYOUT: 'layout',
  WIDGET: 'widget',
  FULL: 'full',
});

const MIGRATION_DIRECTION = Object.freeze({
  FORWARD: 'forward',
  ROLLBACK: 'rollback',
});

function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;

  Object.freeze(value);

  Object.keys(value).forEach((key) => {
    if (value[key] && typeof value[key] === 'object') {
      deepFreeze(value[key]);
    }
  });

  return value;
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeVersion(version) {
  if (version === null || version === undefined) return '0.0.0';
  return String(version).trim();
}

function compareVersions(a, b) {
  const pa = normalizeVersion(a).split('.').map((x) => Number.parseInt(x, 10) || 0);
  const pb = normalizeVersion(b).split('.').map((x) => Number.parseInt(x, 10) || 0);
  const len = Math.max(pa.length, pb.length);

  for (let i = 0; i < len; i += 1) {
    const av = pa[i] || 0;
    const bv = pb[i] || 0;
    if (av > bv) return 1;
    if (av < bv) return -1;
  }

  return 0;
}

function createMigrationId(fromVersion, toVersion, scope = MIGRATION_SCOPE.FULL) {
  return `${scope}:${normalizeVersion(fromVersion)}->${normalizeVersion(toVersion)}`;
}

class EnterpriseMigrationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EnterpriseMigrationError';
    this.details = details;
    this.timestamp = nowIso();
  }
}

class EnterprisePersistenceMigration {
  constructor(dependencies = {}, options = {}) {
    this.options = Object.freeze({
      ...DEFAULT_MIGRATION_OPTIONS,
      ...options,
    });

    this.engine = dependencies.engine || null;
    this.adapter = dependencies.adapter || null;
    this.store = dependencies.store || null;
    this.serializer = dependencies.serializer || null;
    this.validator = dependencies.validator || null;
    this.recovery = dependencies.recovery || null;
    this.versionManager = dependencies.versionManager || null;

    this.registry = new Map();
    this.graph = new Map();
    this.rollbackRegistry = new Map();
    this.hooks = {
      beforeMigration: new Set(),
      afterMigration: new Set(),
      beforeStep: new Set(),
      afterStep: new Set(),
      onError: new Set(),
      onRollback: new Set(),
    };

    this.transactions = new Map();
    this.checkpoints = new Map();
    this.reports = [];
    this.statistics = this.#createEmptyStatistics();

    this.logger = this.options.logger;
  }

  registerMigration(definition) {
    const migration = this.#normalizeMigrationDefinition(definition);
    const id = migration.id;

    if (this.registry.has(id)) {
      throw new EnterpriseMigrationError(`Migration already registered: ${id}`, { id });
    }

    this.registry.set(id, deepFreeze(migration));
    this.#addGraphEdge(migration.fromVersion, migration.toVersion, id);

    if (migration.rollback) {
      this.rollbackRegistry.set(id, migration.rollback);
    }

    this.#log('info', 'Migration registered', {
      id,
      fromVersion: migration.fromVersion,
      toVersion: migration.toVersion,
      scope: migration.scope,
    });

    return id;
  }

  registerMigrations(definitions = []) {
    return definitions.map((definition) => this.registerMigration(definition));
  }

  unregisterMigration(id) {
    const migration = this.registry.get(id);
    if (!migration) return false;

    this.registry.delete(id);
    this.rollbackRegistry.delete(id);
    this.#removeGraphEdge(migration.fromVersion, migration.toVersion, id);

    this.#log('info', 'Migration unregistered', { id });

    return true;
  }

  addHook(name, fn) {
    if (!this.hooks[name]) {
      throw new EnterpriseMigrationError(`Unknown migration hook: ${name}`);
    }

    if (typeof fn !== 'function') {
      throw new EnterpriseMigrationError(`Migration hook must be a function: ${name}`);
    }

    this.hooks[name].add(fn);

    return () => this.hooks[name].delete(fn);
  }

  planMigration(fromVersion, toVersion, criteria = {}) {
    const source = normalizeVersion(fromVersion);
    const target = normalizeVersion(toVersion);

    if (source === target) {
      return deepFreeze({
        id: `plan:${source}->${target}`,
        fromVersion: source,
        toVersion: target,
        direction: MIGRATION_DIRECTION.FORWARD,
        steps: [],
        conflicts: [],
        dependencies: [],
        deterministic: true,
        createdAt: nowIso(),
      });
    }

    const direction =
      compareVersions(source, target) <= 0
        ? MIGRATION_DIRECTION.FORWARD
        : MIGRATION_DIRECTION.ROLLBACK;

    const steps =
      direction === MIGRATION_DIRECTION.FORWARD
        ? this.#findForwardPath(source, target, criteria)
        : this.#findRollbackPath(source, target, criteria);

    const dependencies = this.#resolveDependencies(steps);
    const conflicts = this.#detectConflicts(steps);

    if (conflicts.length && !this.options.autoResolveConflicts && !criteria.autoResolveConflicts) {
      throw new EnterpriseMigrationError('Migration conflicts detected', {
        fromVersion: source,
        toVersion: target,
        conflicts,
      });
    }

    const resolvedSteps = conflicts.length
      ? this.#resolveConflicts(steps, conflicts, criteria)
      : steps;

    return deepFreeze({
      id: `plan:${source}->${target}`,
      fromVersion: source,
      toVersion: target,
      direction,
      steps: resolvedSteps,
      conflicts,
      dependencies,
      deterministic: this.#isDeterministicPipeline(resolvedSteps),
      createdAt: nowIso(),
      strategy: this.#selectStrategy(source, target, resolvedSteps, criteria),
    });
  }

  async migrate(payload, targetVersion, options = {}) {
    const executionOptions = Object.freeze({
      ...this.options,
      ...options,
    });

    const transaction = this.#createTransaction(payload, targetVersion, executionOptions);

    try {
      this.transactions.set(transaction.id, transaction);

      const sourcePayload = executionOptions.immutable ? deepClone(payload) : payload;
      const sourceVersion = this.#getPayloadVersion(sourcePayload);
      const destinationVersion = normalizeVersion(targetVersion);
      const plan = this.planMigration(sourceVersion, destinationVersion, executionOptions);

      await this.#runHooks('beforeMigration', {
        transaction,
        plan,
        payload: sourcePayload,
      });

      if (executionOptions.validateBefore) {
        await this.#validatePayload(sourcePayload, {
          phase: 'before',
          version: sourceVersion,
          transaction,
        });
      }

      const report = this.#createReport(transaction, plan);
      let currentPayload = executionOptions.immutable ? deepClone(sourcePayload) : sourcePayload;

      if (executionOptions.createCheckpoints) {
        this.#createCheckpoint(transaction.id, 'initial', currentPayload, sourceVersion);
      }

      for (const step of plan.steps) {
        currentPayload = await this.#executeStep({
          step,
          payload: currentPayload,
          transaction,
          report,
          options: executionOptions,
        });
      }

      currentPayload = this.#setPayloadVersion(currentPayload, destinationVersion);

      if (executionOptions.validateAfter) {
        await this.#validatePayload(currentPayload, {
          phase: 'after',
          version: destinationVersion,
          transaction,
        });
      }

      report.status = executionOptions.dryRun
        ? MIGRATION_STATUS.SKIPPED
        : MIGRATION_STATUS.COMPLETED;
      report.completedAt = nowIso();
      report.durationMs = Date.now() - transaction.startedAtEpoch;
      report.outputVersion = destinationVersion;

      transaction.status = report.status;
      transaction.completedAt = report.completedAt;

      this.#updateStatistics(report);
      this.reports.push(deepFreeze(deepClone(report)));

      await this.#runHooks('afterMigration', {
        transaction,
        plan,
        payload: currentPayload,
        report,
      });

      this.#log('info', 'Migration completed', {
        transactionId: transaction.id,
        fromVersion: sourceVersion,
        toVersion: destinationVersion,
        steps: plan.steps.length,
        dryRun: executionOptions.dryRun,
      });

      return deepFreeze({
        payload: executionOptions.immutable ? deepClone(currentPayload) : currentPayload,
        report: deepClone(report),
        plan: deepClone(plan),
        transaction: deepClone(transaction),
      });
    } catch (error) {
      transaction.status = MIGRATION_STATUS.FAILED;
      transaction.error = this.#serializeError(error);
      transaction.failedAt = nowIso();

      await this.#runHooks('onError', {
        transaction,
        error,
      });

      this.#log('error', 'Migration failed', {
        transactionId: transaction.id,
        error: transaction.error,
      });

      if (executionOptions.allowRollback) {
        try {
          const rollbackResult = await this.rollback(transaction.id, executionOptions);
          throw new EnterpriseMigrationError('Migration failed and rollback executed', {
            originalError: this.#serializeError(error),
            rollback: rollbackResult.report,
          });
        } catch (rollbackError) {
          throw new EnterpriseMigrationError('Migration failed and rollback failed', {
            originalError: this.#serializeError(error),
            rollbackError: this.#serializeError(rollbackError),
          });
        }
      }

      throw error;
    }
  }

  async rollback(transactionId, options = {}) {
    const executionOptions = Object.freeze({
      ...this.options,
      ...options,
    });

    const transaction = this.transactions.get(transactionId);

    if (!transaction) {
      throw new EnterpriseMigrationError(`Unknown migration transaction: ${transactionId}`);
    }

    const checkpoints = this.checkpoints.get(transactionId) || [];
    const initialCheckpoint = checkpoints.find((checkpoint) => checkpoint.name === 'initial');

    if (!initialCheckpoint) {
      throw new EnterpriseMigrationError('Rollback checkpoint not found', { transactionId });
    }

    const rollbackReport = {
      id: `rollback:${transactionId}`,
      transactionId,
      status: MIGRATION_STATUS.RUNNING,
      startedAt: nowIso(),
      completedAt: null,
      durationMs: 0,
      steps: [],
      restoredVersion: initialCheckpoint.version,
      errors: [],
    };

    try {
      await this.#runHooks('onRollback', {
        transaction,
        checkpoint: initialCheckpoint,
      });

      const restoredPayload = deepClone(initialCheckpoint.payload);

      rollbackReport.status = MIGRATION_STATUS.ROLLED_BACK;
      rollbackReport.completedAt = nowIso();
      rollbackReport.durationMs =
        new Date(rollbackReport.completedAt).getTime() -
        new Date(rollbackReport.startedAt).getTime();

      transaction.status = MIGRATION_STATUS.ROLLED_BACK;
      transaction.rolledBackAt = rollbackReport.completedAt;

      this.#log('warn', 'Migration rolled back', {
        transactionId,
        restoredVersion: initialCheckpoint.version,
      });

      return deepFreeze({
        payload: restoredPayload,
        report: rollbackReport,
      });
    } catch (error) {
      rollbackReport.status = MIGRATION_STATUS.FAILED;
      rollbackReport.errors.push(this.#serializeError(error));

      throw new EnterpriseMigrationError('Rollback execution failed', {
        transactionId,
        error: this.#serializeError(error),
      });
    }
  }

  getRegisteredMigrations() {
    return Array.from(this.registry.values()).map((migration) => deepClone(migration));
  }

  getMigrationGraph() {
    const graph = {};

    for (const [version, edges] of this.graph.entries()) {
      graph[version] = Array.from(edges.values()).map((edge) => deepClone(edge));
    }

    return deepFreeze(graph);
  }

  getReports() {
    return this.reports.map((report) => deepClone(report));
  }

  getStatistics() {
    return deepClone(this.statistics);
  }

  clearReports() {
    this.reports = [];
  }

  reset() {
    this.registry.clear();
    this.graph.clear();
    this.rollbackRegistry.clear();
    this.transactions.clear();
    this.checkpoints.clear();
    this.reports = [];
    this.statistics = this.#createEmptyStatistics();
  }

  #normalizeMigrationDefinition(definition) {
    if (!definition || typeof definition !== 'object') {
      throw new EnterpriseMigrationError('Invalid migration definition');
    }

    const fromVersion = normalizeVersion(definition.fromVersion);
    const toVersion = normalizeVersion(definition.toVersion);
    const scope = definition.scope || MIGRATION_SCOPE.FULL;
    const id = definition.id || createMigrationId(fromVersion, toVersion, scope);

    if (fromVersion === toVersion) {
      throw new EnterpriseMigrationError('Migration source and target versions cannot be equal', {
        fromVersion,
        toVersion,
      });
    }

    if (typeof definition.up !== 'function' && typeof definition.migrate !== 'function') {
      throw new EnterpriseMigrationError('Migration definition requires an up or migrate function', {
        id,
      });
    }

    return {
      id,
      name: definition.name || id,
      description: definition.description || '',
      fromVersion,
      toVersion,
      scope,
      dependencies: Array.isArray(definition.dependencies)
        ? [...definition.dependencies].sort()
        : [],
      conflictsWith: Array.isArray(definition.conflictsWith)
        ? [...definition.conflictsWith].sort()
        : [],
      deterministic: definition.deterministic !== false,
      metadata: deepClone(definition.metadata || {}),
      up: definition.up || definition.migrate,
      rollback: definition.rollback || definition.down || null,
      validate: definition.validate || null,
      createdAt: definition.createdAt || nowIso(),
    };
  }

  #addGraphEdge(fromVersion, toVersion, migrationId) {
    const source = normalizeVersion(fromVersion);
    const target = normalizeVersion(toVersion);

    if (!this.graph.has(source)) {
      this.graph.set(source, new Map());
    }

    this.graph.get(source).set(target, {
      fromVersion: source,
      toVersion: target,
      migrationId,
    });
  }

  #removeGraphEdge(fromVersion, toVersion, migrationId) {
    const source = normalizeVersion(fromVersion);
    const target = normalizeVersion(toVersion);
    const edges = this.graph.get(source);

    if (!edges) return;

    const edge = edges.get(target);

    if (edge && edge.migrationId === migrationId) {
      edges.delete(target);
    }

    if (!edges.size) {
      this.graph.delete(source);
    }
  }

  #findForwardPath(fromVersion, toVersion, criteria = {}) {
    return this.#findPath(fromVersion, toVersion, criteria).map((edge) => {
      const migration = this.registry.get(edge.migrationId);

      if (!migration) {
        throw new EnterpriseMigrationError('Migration graph references missing migration', edge);
      }

      return migration;
    });
  }

  #findRollbackPath(fromVersion, toVersion, criteria = {}) {
    const forwardPath = this.#findPath(toVersion, fromVersion, criteria).reverse();

    return forwardPath.map((edge) => {
      const migration = this.registry.get(edge.migrationId);

      if (!migration || !migration.rollback) {
        throw new EnterpriseMigrationError('Rollback migration unavailable', {
          migrationId: edge.migrationId,
        });
      }

      return {
        ...migration,
        id: `rollback:${migration.id}`,
        fromVersion: migration.toVersion,
        toVersion: migration.fromVersion,
        up: migration.rollback,
        rollback: migration.up,
        direction: MIGRATION_DIRECTION.ROLLBACK,
      };
    });
  }

  #findPath(fromVersion, toVersion, criteria = {}) {
    const source = normalizeVersion(fromVersion);
    const target = normalizeVersion(toVersion);

    const queue = [{ version: source, path: [] }];
    const visited = new Set([source]);

    while (queue.length) {
      const current = queue.shift();

      if (current.path.length > this.options.maxPipelineDepth) {
        throw new EnterpriseMigrationError('Migration pipeline depth exceeded', {
          maxPipelineDepth: this.options.maxPipelineDepth,
        });
      }

      const edges = this.graph.get(current.version);
      if (!edges) continue;

      const sortedEdges = Array.from(edges.values()).sort((a, b) =>
        a.toVersion.localeCompare(b.toVersion, undefined, { numeric: true })
      );

      for (const edge of sortedEdges) {
        if (criteria.scope) {
          const migration = this.registry.get(edge.migrationId);
          if (migration && migration.scope !== criteria.scope && migration.scope !== MIGRATION_SCOPE.FULL) {
            continue;
          }
        }

        const nextPath = [...current.path, edge];

        if (edge.toVersion === target) {
          return nextPath;
        }

        if (!visited.has(edge.toVersion)) {
          visited.add(edge.toVersion);
          queue.push({
            version: edge.toVersion,
            path: nextPath,
          });
        }
      }
    }

    throw new EnterpriseMigrationError('No migration path found', {
      fromVersion: source,
      toVersion: target,
    });
  }

  #resolveDependencies(steps) {
    const ids = new Set(steps.map((step) => step.id));
    const dependencies = [];

    for (const step of steps) {
      for (const dependency of step.dependencies || []) {
        dependencies.push({
          migrationId: step.id,
          dependency,
          satisfied: ids.has(dependency),
        });

        if (!ids.has(dependency)) {
          throw new EnterpriseMigrationError('Unsatisfied migration dependency', {
            migrationId: step.id,
            dependency,
          });
        }
      }
    }

    return dependencies;
  }

  #detectConflicts(steps) {
    const ids = new Set(steps.map((step) => step.id));
    const conflicts = [];

    for (const step of steps) {
      for (const conflictId of step.conflictsWith || []) {
        if (ids.has(conflictId)) {
          conflicts.push({
            migrationId: step.id,
            conflictsWith: conflictId,
          });
        }
      }
    }

    return conflicts;
  }

  #resolveConflicts(steps, conflicts) {
    const conflictedIds = new Set(conflicts.map((conflict) => conflict.conflictsWith));

    return steps.filter((step) => !conflictedIds.has(step.id));
  }

  #isDeterministicPipeline(steps) {
    return steps.every((step) => step.deterministic !== false);
  }

  #selectStrategy(fromVersion, toVersion, steps, criteria = {}) {
    if (criteria.strategy) return criteria.strategy;

    if (!steps.length) return 'noop';

    const distance = Math.abs(compareVersions(fromVersion, toVersion));

    if (steps.length === 1) return 'direct';
    if (distance <= 1) return 'linear';

    return 'graph-planned';
  }

  #createTransaction(payload, targetVersion, options) {
    const sourceVersion = this.#getPayloadVersion(payload);
    const id = `migration:${sourceVersion}->${normalizeVersion(targetVersion)}:${Date.now()}:${Math.random()
      .toString(36)
      .slice(2)}`;

    return {
      id,
      status: MIGRATION_STATUS.RUNNING,
      sourceVersion,
      targetVersion: normalizeVersion(targetVersion),
      startedAt: nowIso(),
      startedAtEpoch: Date.now(),
      completedAt: null,
      failedAt: null,
      rolledBackAt: null,
      dryRun: Boolean(options.dryRun),
      metadata: {
        immutable: Boolean(options.immutable),
        deterministic: Boolean(options.deterministic),
        validateBefore: Boolean(options.validateBefore),
        validateAfter: Boolean(options.validateAfter),
      },
    };
  }

  #createReport(transaction, plan) {
    return {
      id: `report:${transaction.id}`,
      transactionId: transaction.id,
      status: MIGRATION_STATUS.RUNNING,
      sourceVersion: transaction.sourceVersion,
      targetVersion: transaction.targetVersion,
      outputVersion: null,
      startedAt: nowIso(),
      completedAt: null,
      durationMs: 0,
      direction: plan.direction,
      strategy: plan.strategy,
      deterministic: plan.deterministic,
      steps: [],
      conflicts: deepClone(plan.conflicts),
      dependencies: deepClone(plan.dependencies),
      checkpoints: [],
      errors: [],
      warnings: [],
      metadata: {
        plannedSteps: plan.steps.length,
      },
    };
  }

  async #executeStep({ step, payload, transaction, report, options }) {
    const stepStartedAt = Date.now();

    await this.#runHooks('beforeStep', {
      step,
      transaction,
      payload,
    });

    const inputPayload = options.immutable ? deepClone(payload) : payload;

    if (options.createCheckpoints) {
      this.#createCheckpoint(transaction.id, `before:${step.id}`, inputPayload, step.fromVersion);
      report.checkpoints.push(`before:${step.id}`);
    }

    try {
      let outputPayload = inputPayload;

      if (!options.dryRun) {
        outputPayload = await step.up(inputPayload, {
          transaction: deepClone(transaction),
          migration: deepClone(step),
          dependencies: this.#getDependencyContext(),
          scope: step.scope,
        });
      }

      if (!outputPayload || typeof outputPayload !== 'object') {
        throw new EnterpriseMigrationError('Migration step returned invalid payload', {
          migrationId: step.id,
        });
      }

      outputPayload = this.#setPayloadVersion(outputPayload, step.toVersion);

      if (typeof step.validate === 'function') {
        const validationResult = await step.validate(outputPayload, {
          transaction: deepClone(transaction),
          migration: deepClone(step),
        });

        if (validationResult === false) {
          throw new EnterpriseMigrationError('Migration step validation failed', {
            migrationId: step.id,
          });
        }
      }

      const stepReport = {
        id: step.id,
        name: step.name,
        scope: step.scope,
        fromVersion: step.fromVersion,
        toVersion: step.toVersion,
        status: options.dryRun ? MIGRATION_STATUS.SKIPPED : MIGRATION_STATUS.COMPLETED,
        durationMs: Date.now() - stepStartedAt,
        deterministic: step.deterministic,
        metadata: deepClone(step.metadata || {}),
      };

      report.steps.push(stepReport);

      await this.#runHooks('afterStep', {
        step,
        transaction,
        payload: outputPayload,
        stepReport,
      });

      this.#log('info', 'Migration step completed', {
        transactionId: transaction.id,
        migrationId: step.id,
        fromVersion: step.fromVersion,
        toVersion: step.toVersion,
      });

      return options.immutable ? deepClone(outputPayload) : outputPayload;
    } catch (error) {
      const serializedError = this.#serializeError(error);

      report.steps.push({
        id: step.id,
        name: step.name,
        scope: step.scope,
        fromVersion: step.fromVersion,
        toVersion: step.toVersion,
        status: MIGRATION_STATUS.FAILED,
        durationMs: Date.now() - stepStartedAt,
        error: serializedError,
      });

      report.errors.push(serializedError);

      throw error;
    }
  }

  #createCheckpoint(transactionId, name, payload, version) {
    if (!this.checkpoints.has(transactionId)) {
      this.checkpoints.set(transactionId, []);
    }

    const checkpoint = {
      id: `checkpoint:${transactionId}:${name}:${Date.now()}`,
      transactionId,
      name,
      version: normalizeVersion(version),
      createdAt: nowIso(),
      payload: deepClone(payload),
    };

    this.checkpoints.get(transactionId).push(deepFreeze(checkpoint));

    if (this.recovery && typeof this.recovery.createCheckpoint === 'function') {
      try {
        this.recovery.createCheckpoint(checkpoint);
      } catch (error) {
        this.#log('warn', 'Recovery checkpoint integration failed', {
          transactionId,
          checkpoint: name,
          error: this.#serializeError(error),
        });
      }
    }

    return checkpoint.id;
  }

  async #validatePayload(payload, context) {
    if (!this.validator) return true;

    if (typeof this.validator.validate === 'function') {
      const result = await this.validator.validate(payload, context);

      if (result === false || result?.valid === false) {
        throw new EnterpriseMigrationError('Persistence validation failed', {
          context,
          result,
        });
      }

      return true;
    }

    if (typeof this.validator.validateWorkspace === 'function') {
      const result = await this.validator.validateWorkspace(payload, context);

      if (result === false || result?.valid === false) {
        throw new EnterpriseMigrationError('Workspace validation failed', {
          context,
          result,
        });
      }
    }

    return true;
  }

  async #runHooks(name, context) {
    const hooks = this.hooks[name];

    if (!hooks || !hooks.size) return;

    for (const hook of hooks) {
      await hook(deepClone(context));
    }
  }

  #getPayloadVersion(payload) {
    if (!payload || typeof payload !== 'object') return '0.0.0';

    if (this.versionManager && typeof this.versionManager.getVersion === 'function') {
      const version = this.versionManager.getVersion(payload);
      if (version) return normalizeVersion(version);
    }

    return normalizeVersion(
      payload.version ||
        payload.schemaVersion ||
        payload.persistenceVersion ||
        payload.metadata?.version ||
        payload.metadata?.schemaVersion ||
        '0.0.0'
    );
  }

  #setPayloadVersion(payload, version) {
    const cloned = this.options.immutable ? deepClone(payload) : payload;
    const normalizedVersion = normalizeVersion(version);

    if (!cloned.metadata || typeof cloned.metadata !== 'object') {
      cloned.metadata = {};
    }

    cloned.version = normalizedVersion;
    cloned.schemaVersion = normalizedVersion;
    cloned.persistenceVersion = normalizedVersion;
    cloned.metadata.version = normalizedVersion;
    cloned.metadata.schemaVersion = normalizedVersion;
    cloned.metadata.migratedAt = nowIso();

    if (this.versionManager && typeof this.versionManager.applyVersion === 'function') {
      return this.versionManager.applyVersion(cloned, normalizedVersion);
    }

    return cloned;
  }

  #getDependencyContext() {
    return {
      engine: this.engine,
      adapter: this.adapter,
      store: this.store,
      serializer: this.serializer,
      validator: this.validator,
      recovery: this.recovery,
      versionManager: this.versionManager,
    };
  }

  #createEmptyStatistics() {
    return {
      totalExecutions: 0,
      completedExecutions: 0,
      failedExecutions: 0,
      rolledBackExecutions: 0,
      skippedExecutions: 0,
      totalSteps: 0,
      averageDurationMs: 0,
      lastExecutionAt: null,
      byVersion: {},
      byScope: {},
    };
  }

  #updateStatistics(report) {
    const stats = this.statistics;

    stats.totalExecutions += 1;
    stats.lastExecutionAt = report.completedAt || nowIso();

    if (report.status === MIGRATION_STATUS.COMPLETED) stats.completedExecutions += 1;
    if (report.status === MIGRATION_STATUS.FAILED) stats.failedExecutions += 1;
    if (report.status === MIGRATION_STATUS.ROLLED_BACK) stats.rolledBackExecutions += 1;
    if (report.status === MIGRATION_STATUS.SKIPPED) stats.skippedExecutions += 1;

    stats.totalSteps += report.steps.length;

    stats.averageDurationMs =
      ((stats.averageDurationMs * (stats.totalExecutions - 1)) + report.durationMs) /
      stats.totalExecutions;

    const versionKey = `${report.sourceVersion}->${report.targetVersion}`;

    if (!stats.byVersion[versionKey]) {
      stats.byVersion[versionKey] = {
        executions: 0,
        completed: 0,
        failed: 0,
      };
    }

    stats.byVersion[versionKey].executions += 1;

    if (report.status === MIGRATION_STATUS.COMPLETED) {
      stats.byVersion[versionKey].completed += 1;
    }

    if (report.status === MIGRATION_STATUS.FAILED) {
      stats.byVersion[versionKey].failed += 1;
    }

    for (const step of report.steps) {
      if (!stats.byScope[step.scope]) {
        stats.byScope[step.scope] = {
          steps: 0,
          completed: 0,
          failed: 0,
        };
      }

      stats.byScope[step.scope].steps += 1;

      if (step.status === MIGRATION_STATUS.COMPLETED) {
        stats.byScope[step.scope].completed += 1;
      }

      if (step.status === MIGRATION_STATUS.FAILED) {
        stats.byScope[step.scope].failed += 1;
      }
    }
  }

  #serializeError(error) {
    if (!error) {
      return {
        name: 'UnknownError',
        message: 'Unknown error',
      };
    }

    return {
      name: error.name || 'Error',
      message: error.message || String(error),
      stack: error.stack || null,
      details: error.details || null,
      timestamp: nowIso(),
    };
  }

  #log(level, message, context = {}) {
    const payload = {
      level,
      message,
      context,
      timestamp: nowIso(),
      source: 'EnterprisePersistenceMigration',
    };

    if (this.logger && typeof this.logger[level] === 'function') {
      this.logger[level](message, payload);
      return;
    }

    if (this.logger && typeof this.logger.log === 'function') {
      this.logger.log(payload);
      return;
    }

    if (level === 'error') {
      console.error(`[EnterprisePersistenceMigration] ${message}`, context);
    } else if (level === 'warn') {
      console.warn(`[EnterprisePersistenceMigration] ${message}`, context);
    }
  }
}

EnterprisePersistenceMigration.MIGRATION_STATUS = MIGRATION_STATUS;
EnterprisePersistenceMigration.MIGRATION_SCOPE = MIGRATION_SCOPE;
EnterprisePersistenceMigration.MIGRATION_DIRECTION = MIGRATION_DIRECTION;
EnterprisePersistenceMigration.EnterpriseMigrationError = EnterpriseMigrationError;

export {
  EnterprisePersistenceMigration,
  EnterpriseMigrationError,
  MIGRATION_STATUS,
  MIGRATION_SCOPE,
  MIGRATION_DIRECTION,
};

export default EnterprisePersistenceMigration;