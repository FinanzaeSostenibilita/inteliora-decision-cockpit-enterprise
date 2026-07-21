/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - EnterprisePersistenceTransaction.js
 */

const TRANSACTION_STATUS = Object.freeze({
  IDLE: "idle",
  ACTIVE: "active",
  PREPARING: "preparing",
  COMMITTING: "committing",
  COMMITTED: "committed",
  ROLLING_BACK: "rolling_back",
  ROLLED_BACK: "rolled_back",
  FAILED: "failed",
  TIMEOUT: "timeout",
  DEADLOCK: "deadlock",
});

const ISOLATION_LEVELS = Object.freeze({
  READ_UNCOMMITTED: "read_uncommitted",
  READ_COMMITTED: "read_committed",
  REPEATABLE_READ: "repeatable_read",
  SERIALIZABLE: "serializable",
});

const LOCK_MODES = Object.freeze({
  NONE: "none",
  SHARED: "shared",
  EXCLUSIVE: "exclusive",
  OPTIMISTIC: "optimistic",
});

const DEFAULT_OPTIONS = Object.freeze({
  namespace: "inteliora.persistence.transaction",
  defaultIsolationLevel: ISOLATION_LEVELS.READ_COMMITTED,
  defaultTimeoutMs: 30000,
  maxRetries: 3,
  retryBaseDelayMs: 75,
  retryMaxDelayMs: 1500,
  enableWriteAheadLog: true,
  enableSnapshots: true,
  enableBackups: true,
  enableAudit: true,
  enableIntegrity: true,
  enableChecksum: true,
  enableValidation: true,
  enableDeadlockDetection: true,
  enablePessimisticLocking: true,
  enableOptimisticLocking: true,
  recoverySafeCommit: true,
  queueConcurrency: 1,
  lockTimeoutMs: 10000,
  staleTransactionMs: 120000,
});

function now() {
  return Date.now();
}

function createId(prefix = "tx") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function deepClone(value) {
  if (value === undefined || value === null) return value;

  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch (_) {}
  }

  return JSON.parse(JSON.stringify(value));
}

function safeError(error) {
  return {
    name: error?.name || "Error",
    message: error?.message || String(error),
    stack: error?.stack,
    code: error?.code,
  };
}

export default class EnterprisePersistenceTransaction {
  constructor(dependencies = {}, options = {}) {
    this.options = {
      ...DEFAULT_OPTIONS,
      ...options,
    };

    this.engine = dependencies.engine || dependencies.persistenceEngine || null;
    this.adapter = dependencies.adapter || null;
    this.store = dependencies.store || null;
    this.serializer = dependencies.serializer || null;
    this.validator = dependencies.validator || null;
    this.recovery = dependencies.recovery || null;
    this.versionManager = dependencies.versionManager || null;
    this.migration = dependencies.migration || null;
    this.backup = dependencies.backup || null;
    this.compression = dependencies.compression || null;
    this.encryption = dependencies.encryption || null;
    this.integrity = dependencies.integrity || null;
    this.checksum = dependencies.checksum || null;
    this.exporter = dependencies.exporter || null;
    this.importer = dependencies.importer || null;
    this.audit = dependencies.audit || null;
    this.snapshot = dependencies.snapshot || null;
    this.logger = dependencies.logger || console;
    this.metrics = dependencies.metrics || null;

    this.registry = new Map();
    this.lockTable = new Map();
    this.waitGraph = new Map();
    this.queue = [];
    this.activeQueueWorkers = 0;
    this.hooks = new Map();

    this.writeAheadLog = [];
    this.sequence = 0;

    this.metricsState = {
      created: 0,
      active: 0,
      committed: 0,
      rolledBack: 0,
      failed: 0,
      retried: 0,
      timedOut: 0,
      deadlocks: 0,
      savepoints: 0,
      locksAcquired: 0,
      locksReleased: 0,
      walEntries: 0,
      averageCommitMs: 0,
      averageRollbackMs: 0,
    };
  }

  async begin(payload = {}, options = {}) {
    const parent = options.parentTransactionId
      ? this.registry.get(options.parentTransactionId)
      : null;

    if (options.parentTransactionId && !parent) {
      throw new Error(`Parent transaction not found: ${options.parentTransactionId}`);
    }

    const transaction = {
      id: options.id || createId("tx"),
      parentId: parent?.id || null,
      rootId: parent?.rootId || parent?.id || null,
      status: TRANSACTION_STATUS.ACTIVE,
      isolationLevel: options.isolationLevel || this.options.defaultIsolationLevel,
      lockMode: options.lockMode || LOCK_MODES.OPTIMISTIC,
      createdAt: now(),
      startedAt: now(),
      updatedAt: now(),
      timeoutMs: options.timeoutMs || this.options.defaultTimeoutMs,
      retryCount: 0,
      maxRetries: options.maxRetries ?? this.options.maxRetries,
      payload: deepClone(payload),
      context: deepClone(options.context || {}),
      operations: [],
      rollbackPlan: [],
      commitPlan: [],
      savepoints: [],
      locks: new Set(),
      optimisticVersions: new Map(),
      snapshots: [],
      backups: [],
      wal: [],
      metadata: {
        source: options.source || "persistence",
        actor: options.actor || null,
        correlationId: options.correlationId || createId("corr"),
        complianceTags: Array.isArray(options.complianceTags)
          ? [...options.complianceTags]
          : [],
      },
      timers: {
        timeout: null,
      },
      result: null,
      error: null,
    };

    transaction.rootId = transaction.rootId || transaction.id;

    this.registry.set(transaction.id, transaction);
    this.metricsState.created += 1;
    this.metricsState.active += 1;

    transaction.timers.timeout = this.createTimeout(transaction);

    await this.appendWal(transaction, "BEGIN", {
      transactionId: transaction.id,
      parentId: transaction.parentId,
      isolationLevel: transaction.isolationLevel,
    });

    await this.auditEvent("transaction.begin", transaction);
    await this.runHooks("begin", transaction);

    return this.publicTransaction(transaction);
  }

  async commit(transactionId, options = {}) {
    const transaction = this.requireTransaction(transactionId);

    if (transaction.status !== TRANSACTION_STATUS.ACTIVE) {
      throw new Error(`Transaction ${transactionId} is not active`);
    }

    const started = now();

    try {
      transaction.status = TRANSACTION_STATUS.PREPARING;
      transaction.updatedAt = now();

      await this.runHooks("beforeCommit", transaction);
      await this.appendWal(transaction, "PREPARE_COMMIT", { transactionId });

      transaction.commitPlan = await this.buildCommitPlan(transaction, options);

      if (this.options.enableValidation) {
        await this.validateTransaction(transaction);
      }

      if (this.options.enableOptimisticLocking) {
        await this.verifyOptimisticLocks(transaction);
      }

      if (this.options.enableIntegrity) {
        await this.verifyIntegrity(transaction);
      }

      if (this.options.enableChecksum) {
        await this.verifyChecksum(transaction);
      }

      if (this.options.enableSnapshots) {
        await this.captureSnapshot(transaction, "pre_commit");
      }

      if (this.options.enableBackups) {
        await this.createBackup(transaction, "pre_commit");
      }

      transaction.status = TRANSACTION_STATUS.COMMITTING;
      transaction.updatedAt = now();

      await this.appendWal(transaction, "COMMIT_START", { transactionId });

      for (const step of transaction.commitPlan) {
        await this.executeCommitStep(transaction, step);
      }

      await this.appendWal(transaction, "COMMIT_DONE", { transactionId });

      transaction.status = TRANSACTION_STATUS.COMMITTED;
      transaction.result = {
        transactionId,
        committedAt: now(),
        operations: transaction.operations.length,
      };

      this.clearTimeout(transaction);
      await this.releaseLocks(transaction);

      this.metricsState.active = Math.max(0, this.metricsState.active - 1);
      this.metricsState.committed += 1;
      this.updateAverage("averageCommitMs", now() - started, this.metricsState.committed);

      await this.auditEvent("transaction.commit", transaction);
      await this.runHooks("afterCommit", transaction);

      return deepClone(transaction.result);
    } catch (error) {
      transaction.error = safeError(error);
      transaction.status = TRANSACTION_STATUS.FAILED;
      this.metricsState.failed += 1;

      await this.appendWal(transaction, "COMMIT_FAILED", {
        transactionId,
        error: transaction.error,
      });

      await this.auditEvent("transaction.commit.failed", transaction, {
        error: transaction.error,
      });

      if (options.rollbackOnFailure !== false) {
        await this.rollback(transactionId, {
          reason: "commit_failure",
          cause: transaction.error,
        });
      }

      throw error;
    }
  }

  async rollback(transactionId, options = {}) {
    const transaction = this.requireTransaction(transactionId);
    const started = now();

    if (
      transaction.status === TRANSACTION_STATUS.COMMITTED ||
      transaction.status === TRANSACTION_STATUS.ROLLED_BACK
    ) {
      return {
        transactionId,
        status: transaction.status,
        skipped: true,
      };
    }

    try {
      transaction.status = TRANSACTION_STATUS.ROLLING_BACK;
      transaction.updatedAt = now();

      await this.runHooks("beforeRollback", transaction);
      await this.appendWal(transaction, "ROLLBACK_START", {
        transactionId,
        reason: options.reason || "manual",
      });

      const rollbackPlan =
        options.toSavepointId
          ? await this.buildRollbackToSavepointPlan(transaction, options.toSavepointId)
          : await this.buildRollbackPlan(transaction);

      for (const step of rollbackPlan) {
        await this.executeRollbackStep(transaction, step);
      }

      await this.appendWal(transaction, "ROLLBACK_DONE", {
        transactionId,
        toSavepointId: options.toSavepointId || null,
      });

      transaction.status = TRANSACTION_STATUS.ROLLED_BACK;
      transaction.result = {
        transactionId,
        rolledBackAt: now(),
        reason: options.reason || "manual",
      };

      this.clearTimeout(transaction);
      await this.releaseLocks(transaction);

      this.metricsState.active = Math.max(0, this.metricsState.active - 1);
      this.metricsState.rolledBack += 1;
      this.updateAverage(
        "averageRollbackMs",
        now() - started,
        this.metricsState.rolledBack
      );

      await this.auditEvent("transaction.rollback", transaction, {
        reason: options.reason || "manual",
      });

      await this.runHooks("afterRollback", transaction);

      return deepClone(transaction.result);
    } catch (error) {
      transaction.error = safeError(error);
      transaction.status = TRANSACTION_STATUS.FAILED;
      this.metricsState.failed += 1;

      await this.appendWal(transaction, "ROLLBACK_FAILED", {
        transactionId,
        error: transaction.error,
      });

      await this.auditEvent("transaction.rollback.failed", transaction, {
        error: transaction.error,
      });

      throw error;
    }
  }

  async savepoint(transactionId, name = null, metadata = {}) {
    const transaction = this.requireActiveTransaction(transactionId);

    const savepoint = {
      id: createId("sp"),
      name: name || `savepoint_${transaction.savepoints.length + 1}`,
      createdAt: now(),
      operationIndex: transaction.operations.length,
      rollbackIndex: transaction.rollbackPlan.length,
      locks: [...transaction.locks],
      metadata: deepClone(metadata),
    };

    transaction.savepoints.push(savepoint);
    this.metricsState.savepoints += 1;

    await this.appendWal(transaction, "SAVEPOINT", {
      transactionId,
      savepointId: savepoint.id,
      name: savepoint.name,
    });

    await this.auditEvent("transaction.savepoint", transaction, {
      savepointId: savepoint.id,
      name: savepoint.name,
    });

    return deepClone(savepoint);
  }

  async rollbackToSavepoint(transactionId, savepointIdOrName) {
    return this.rollback(transactionId, {
      toSavepointId: savepointIdOrName,
      reason: "savepoint_rollback",
    });
  }

  async execute(transactionId, operation, options = {}) {
    const transaction = this.requireActiveTransaction(transactionId);

    const normalized = this.normalizeOperation(operation, options);

    await this.acquireOperationLocks(transaction, normalized);

    if (this.options.enableOptimisticLocking) {
      await this.recordOptimisticVersion(transaction, normalized);
    }

    await this.appendWal(transaction, "OPERATION_STAGE", {
      transactionId,
      operationId: normalized.id,
      type: normalized.type,
      target: normalized.target,
    });

    transaction.operations.push(normalized);

    if (normalized.rollback) {
      transaction.rollbackPlan.push({
        id: createId("rb"),
        operationId: normalized.id,
        type: normalized.type,
        target: normalized.target,
        handler: normalized.rollback,
        payload: deepClone(normalized.before ?? normalized.payload),
        createdAt: now(),
      });
    }

    await this.auditEvent("transaction.operation.stage", transaction, {
      operationId: normalized.id,
      type: normalized.type,
    });

    return deepClone(normalized);
  }

  async runInTransaction(handler, options = {}) {
    const tx = await this.begin(options.payload || {}, options);

    try {
      const result = await this.withRetry(
        () => handler(tx, this),
        options.retry || {}
      );

      await this.commit(tx.id, options.commit || {});
      return result;
    } catch (error) {
      await this.rollback(tx.id, {
        reason: "run_in_transaction_error",
        cause: safeError(error),
      });
      throw error;
    }
  }

  enqueue(handler, options = {}) {
    return new Promise((resolve, reject) => {
      this.queue.push({
        id: createId("queue"),
        handler,
        options,
        resolve,
        reject,
        createdAt: now(),
      });

      this.processQueue();
    });
  }

  async processQueue() {
    while (
      this.queue.length > 0 &&
      this.activeQueueWorkers < this.options.queueConcurrency
    ) {
      const item = this.queue.shift();
      this.activeQueueWorkers += 1;

      Promise.resolve()
        .then(() => this.runInTransaction(item.handler, item.options))
        .then(item.resolve)
        .catch(item.reject)
        .finally(() => {
          this.activeQueueWorkers = Math.max(0, this.activeQueueWorkers - 1);
          this.processQueue();
        });
    }
  }

  async acquireLock(transactionId, resource, mode = LOCK_MODES.EXCLUSIVE, options = {}) {
    const transaction = this.requireActiveTransaction(transactionId);
    return this.acquireResourceLock(transaction, resource, mode, options);
  }

  async releaseLock(transactionId, resource) {
    const transaction = this.requireTransaction(transactionId);

    const lock = this.lockTable.get(resource);
    if (!lock) return false;

    lock.holders.delete(transaction.id);
    transaction.locks.delete(resource);

    if (lock.holders.size === 0) {
      this.lockTable.delete(resource);
    }

    this.metricsState.locksReleased += 1;

    await this.auditEvent("transaction.lock.release", transaction, {
      resource,
    });

    return true;
  }

  async recover(options = {}) {
    const recovered = [];

    if (this.recovery?.recoverTransactions) {
      const externalRecovered = await this.recovery.recoverTransactions({
        wal: deepClone(this.writeAheadLog),
        registry: this.exportRegistry(),
        options,
      });

      if (Array.isArray(externalRecovered)) {
        recovered.push(...externalRecovered);
      }
    }

    for (const transaction of this.registry.values()) {
      const age = now() - transaction.updatedAt;

      if (
        transaction.status === TRANSACTION_STATUS.COMMITTING ||
        transaction.status === TRANSACTION_STATUS.PREPARING ||
        age > this.options.staleTransactionMs
      ) {
        await this.rollback(transaction.id, {
          reason: "crash_recovery",
        });

        recovered.push({
          transactionId: transaction.id,
          action: "rollback",
        });
      }
    }

    await this.auditEvent("transaction.recovery", null, {
      recovered,
    });

    return recovered;
  }

  detectDeadlocks() {
    const visited = new Set();
    const stack = new Set();
    const cycles = [];

    const visit = (node, path) => {
      if (stack.has(node)) {
        const cycleStart = path.indexOf(node);
        cycles.push(path.slice(cycleStart));
        return;
      }

      if (visited.has(node)) return;

      visited.add(node);
      stack.add(node);

      const edges = this.waitGraph.get(node) || new Set();
      for (const next of edges) {
        visit(next, [...path, next]);
      }

      stack.delete(node);
    };

    for (const node of this.waitGraph.keys()) {
      visit(node, [node]);
    }

    return cycles;
  }

  async resolveDeadlocks() {
    const cycles = this.detectDeadlocks();

    for (const cycle of cycles) {
      const victimId = cycle[cycle.length - 1];
      const victim = this.registry.get(victimId);

      if (victim && victim.status === TRANSACTION_STATUS.ACTIVE) {
        victim.status = TRANSACTION_STATUS.DEADLOCK;
        this.metricsState.deadlocks += 1;

        await this.auditEvent("transaction.deadlock", victim, {
          cycle,
        });

        await this.rollback(victim.id, {
          reason: "deadlock_victim",
        });
      }
    }

    return cycles;
  }

  registerHook(name, handler) {
    if (!this.hooks.has(name)) {
      this.hooks.set(name, new Set());
    }

    this.hooks.get(name).add(handler);

    return () => {
      this.hooks.get(name)?.delete(handler);
    };
  }

  getTransaction(transactionId) {
    const transaction = this.registry.get(transactionId);
    return transaction ? this.publicTransaction(transaction) : null;
  }

  listTransactions(filter = {}) {
    return [...this.registry.values()]
      .filter((tx) => {
        if (filter.status && tx.status !== filter.status) return false;
        if (filter.parentId && tx.parentId !== filter.parentId) return false;
        if (filter.rootId && tx.rootId !== filter.rootId) return false;
        return true;
      })
      .map((tx) => this.publicTransaction(tx));
  }

  getMetrics() {
    return deepClone({
      ...this.metricsState,
      registrySize: this.registry.size,
      lockCount: this.lockTable.size,
      queueDepth: this.queue.length,
      walSize: this.writeAheadLog.length,
    });
  }

  exportRegistry() {
    return this.listTransactions();
  }

  async appendWal(transaction, action, data = {}) {
    if (!this.options.enableWriteAheadLog) return null;

    const entry = {
      id: createId("wal"),
      sequence: ++this.sequence,
      transactionId: transaction?.id || data.transactionId || null,
      action,
      data: deepClone(data),
      timestamp: now(),
    };

    this.writeAheadLog.push(entry);

    if (transaction) {
      transaction.wal.push(entry);
    }

    this.metricsState.walEntries += 1;

    if (this.store?.appendWal) {
      await this.store.appendWal(entry);
    } else if (this.adapter?.appendWal) {
      await this.adapter.appendWal(entry);
    } else if (this.engine?.appendWal) {
      await this.engine.appendWal(entry);
    }

    return entry;
  }

  async buildCommitPlan(transaction) {
    return transaction.operations.map((operation, index) => ({
      id: createId("commit_step"),
      index,
      operationId: operation.id,
      type: operation.type,
      target: operation.target,
      handler: operation.commit || operation.handler,
      payload: deepClone(operation.payload),
      createdAt: now(),
    }));
  }

  async buildRollbackPlan(transaction) {
    return [...transaction.rollbackPlan].reverse();
  }

  async buildRollbackToSavepointPlan(transaction, savepointIdOrName) {
    const savepoint = transaction.savepoints.find(
      (sp) => sp.id === savepointIdOrName || sp.name === savepointIdOrName
    );

    if (!savepoint) {
      throw new Error(`Savepoint not found: ${savepointIdOrName}`);
    }

    transaction.operations = transaction.operations.slice(0, savepoint.operationIndex);

    return transaction.rollbackPlan
      .slice(savepoint.rollbackIndex)
      .reverse();
  }

  async executeCommitStep(transaction, step) {
    await this.appendWal(transaction, "COMMIT_STEP_START", {
      stepId: step.id,
      operationId: step.operationId,
    });

    if (typeof step.handler === "function") {
      await step.handler({
        transaction: this.publicTransaction(transaction),
        step: deepClone(step),
        dependencies: this.getDependencies(),
      });
    } else {
      await this.applyDefaultOperation(step);
    }

    await this.appendWal(transaction, "COMMIT_STEP_DONE", {
      stepId: step.id,
      operationId: step.operationId,
    });
  }

  async executeRollbackStep(transaction, step) {
    await this.appendWal(transaction, "ROLLBACK_STEP_START", {
      stepId: step.id,
      operationId: step.operationId,
    });

    if (typeof step.handler === "function") {
      await step.handler({
        transaction: this.publicTransaction(transaction),
        step: deepClone(step),
        dependencies: this.getDependencies(),
      });
    }

    await this.appendWal(transaction, "ROLLBACK_STEP_DONE", {
      stepId: step.id,
      operationId: step.operationId,
    });
  }

  async applyDefaultOperation(step) {
    const target = step.target;
    const payload = step.payload;

    if (!target) return;

    if (this.store?.set && (step.type === "set" || step.type === "write")) {
      await this.store.set(target, payload);
      return;
    }

    if (this.adapter?.write && (step.type === "set" || step.type === "write")) {
      await this.adapter.write(target, payload);
      return;
    }

    if (this.engine?.persist && (step.type === "set" || step.type === "write")) {
      await this.engine.persist(target, payload);
      return;
    }

    if (this.store?.delete && step.type === "delete") {
      await this.store.delete(target);
      return;
    }

    if (this.adapter?.delete && step.type === "delete") {
      await this.adapter.delete(target);
    }
  }

  normalizeOperation(operation, options = {}) {
    if (!operation || typeof operation !== "object") {
      throw new Error("Invalid transaction operation");
    }

    return {
      id: operation.id || createId("op"),
      type: operation.type || options.type || "write",
      target: operation.target || options.target || null,
      payload: deepClone(operation.payload),
      before: deepClone(operation.before),
      after: deepClone(operation.after),
      handler: operation.handler || operation.commit || null,
      commit: operation.commit || operation.handler || null,
      rollback: operation.rollback || null,
      locks: Array.isArray(operation.locks)
        ? operation.locks
        : operation.target
          ? [operation.target]
          : [],
      lockMode: operation.lockMode || options.lockMode || LOCK_MODES.EXCLUSIVE,
      version: operation.version ?? options.version,
      metadata: deepClone(operation.metadata || {}),
      createdAt: now(),
    };
  }

  async acquireOperationLocks(transaction, operation) {
    if (!this.options.enablePessimisticLocking) return;

    if (
      transaction.lockMode === LOCK_MODES.NONE ||
      operation.lockMode === LOCK_MODES.NONE ||
      operation.lockMode === LOCK_MODES.OPTIMISTIC
    ) {
      return;
    }

    for (const resource of operation.locks) {
      await this.acquireResourceLock(transaction, resource, operation.lockMode);
    }
  }

  async acquireResourceLock(
    transaction,
    resource,
    mode = LOCK_MODES.EXCLUSIVE,
    options = {}
  ) {
    const timeoutMs = options.timeoutMs || this.options.lockTimeoutMs;
    const started = now();

    while (true) {
      const current = this.lockTable.get(resource);

      if (!current || this.isLockCompatible(current, transaction.id, mode)) {
        const lock = current || {
          resource,
          mode,
          holders: new Set(),
          createdAt: now(),
        };

        lock.mode =
          lock.mode === LOCK_MODES.EXCLUSIVE || mode === LOCK_MODES.EXCLUSIVE
            ? LOCK_MODES.EXCLUSIVE
            : LOCK_MODES.SHARED;

        lock.holders.add(transaction.id);

        this.lockTable.set(resource, lock);
        transaction.locks.add(resource);
        this.waitGraph.delete(transaction.id);

        this.metricsState.locksAcquired += 1;

        await this.auditEvent("transaction.lock.acquire", transaction, {
          resource,
          mode,
        });

        return true;
      }

      this.waitGraph.set(transaction.id, new Set(current.holders));

      if (this.options.enableDeadlockDetection) {
        const cycles = this.detectDeadlocks();
        if (cycles.length > 0) {
          await this.resolveDeadlocks();
          throw new Error(`Deadlock detected while locking resource: ${resource}`);
        }
      }

      if (now() - started > timeoutMs) {
        throw new Error(`Lock timeout for resource: ${resource}`);
      }

      await sleep(25);
    }
  }

  isLockCompatible(lock, transactionId, requestedMode) {
    if (lock.holders.has(transactionId)) return true;
    if (lock.mode === LOCK_MODES.SHARED && requestedMode === LOCK_MODES.SHARED) {
      return true;
    }
    return false;
  }

  async releaseLocks(transaction) {
    for (const resource of [...transaction.locks]) {
      const lock = this.lockTable.get(resource);
      if (!lock) continue;

      lock.holders.delete(transaction.id);

      if (lock.holders.size === 0) {
        this.lockTable.delete(resource);
      }

      transaction.locks.delete(resource);
      this.metricsState.locksReleased += 1;
    }

    this.waitGraph.delete(transaction.id);
  }

  async recordOptimisticVersion(transaction, operation) {
    if (!operation.target) return;

    let version = operation.version;

    if (version === undefined && this.versionManager?.getVersion) {
      version = await this.versionManager.getVersion(operation.target);
    } else if (version === undefined && this.store?.getVersion) {
      version = await this.store.getVersion(operation.target);
    }

    if (version !== undefined) {
      transaction.optimisticVersions.set(operation.target, version);
    }
  }

  async verifyOptimisticLocks(transaction) {
    for (const [target, expectedVersion] of transaction.optimisticVersions.entries()) {
      let currentVersion;

      if (this.versionManager?.getVersion) {
        currentVersion = await this.versionManager.getVersion(target);
      } else if (this.store?.getVersion) {
        currentVersion = await this.store.getVersion(target);
      }

      if (
        currentVersion !== undefined &&
        expectedVersion !== undefined &&
        currentVersion !== expectedVersion
      ) {
        throw new Error(
          `Optimistic lock conflict on ${target}: expected ${expectedVersion}, got ${currentVersion}`
        );
      }
    }
  }

  async validateTransaction(transaction) {
    if (this.validator?.validateTransaction) {
      const result = await this.validator.validateTransaction(
        this.publicTransaction(transaction)
      );

      if (result === false || result?.valid === false) {
        throw new Error(result?.message || "Transaction validation failed");
      }
    }
  }

  async verifyIntegrity(transaction) {
    if (this.integrity?.verifyTransaction) {
      const result = await this.integrity.verifyTransaction(
        this.publicTransaction(transaction)
      );

      if (result === false || result?.valid === false) {
        throw new Error(result?.message || "Transaction integrity verification failed");
      }
    }
  }

  async verifyChecksum(transaction) {
    if (this.checksum?.verifyTransaction) {
      const result = await this.checksum.verifyTransaction(
        this.publicTransaction(transaction)
      );

      if (result === false || result?.valid === false) {
        throw new Error(result?.message || "Transaction checksum verification failed");
      }
    }
  }

  async captureSnapshot(transaction, stage) {
    if (!this.snapshot) return null;

    const payload = {
      transaction: this.publicTransaction(transaction),
      stage,
      timestamp: now(),
    };

    let result = null;

    if (this.snapshot.createTransactionSnapshot) {
      result = await this.snapshot.createTransactionSnapshot(payload);
    } else if (this.snapshot.createSnapshot) {
      result = await this.snapshot.createSnapshot(payload);
    }

    if (result) {
      transaction.snapshots.push(result);
    }

    return result;
  }

  async createBackup(transaction, stage) {
    if (!this.backup) return null;

    const payload = {
      transaction: this.publicTransaction(transaction),
      stage,
      timestamp: now(),
    };

    let result = null;

    if (this.backup.createTransactionBackup) {
      result = await this.backup.createTransactionBackup(payload);
    } else if (this.backup.createBackup) {
      result = await this.backup.createBackup(payload);
    }

    if (result) {
      transaction.backups.push(result);
    }

    return result;
  }

  async withRetry(fn, options = {}) {
    const maxRetries = options.maxRetries ?? this.options.maxRetries;
    let attempt = 0;

    while (true) {
      try {
        return await fn(attempt);
      } catch (error) {
        if (attempt >= maxRetries || !this.isRetryableError(error)) {
          throw error;
        }

        attempt += 1;
        this.metricsState.retried += 1;

        const delay = Math.min(
          this.options.retryMaxDelayMs,
          this.options.retryBaseDelayMs * 2 ** (attempt - 1)
        );

        await sleep(delay);
      }
    }
  }

  isRetryableError(error) {
    const message = String(error?.message || error).toLowerCase();
    return (
      message.includes("timeout") ||
      message.includes("deadlock") ||
      message.includes("conflict") ||
      message.includes("temporar") ||
      error?.retryable === true
    );
  }

  createTimeout(transaction) {
    if (!transaction.timeoutMs || transaction.timeoutMs <= 0) return null;

    return setTimeout(async () => {
      if (transaction.status === TRANSACTION_STATUS.ACTIVE) {
        transaction.status = TRANSACTION_STATUS.TIMEOUT;
        transaction.error = {
          name: "TransactionTimeoutError",
          message: `Transaction timeout after ${transaction.timeoutMs}ms`,
        };

        this.metricsState.timedOut += 1;

        await this.auditEvent("transaction.timeout", transaction);

        try {
          await this.rollback(transaction.id, {
            reason: "timeout",
          });
        } catch (error) {
          this.log("error", "Transaction timeout rollback failed", {
            transactionId: transaction.id,
            error: safeError(error),
          });
        }
      }
    }, transaction.timeoutMs);
  }

  clearTimeout(transaction) {
    if (transaction.timers?.timeout) {
      clearTimeout(transaction.timers.timeout);
      transaction.timers.timeout = null;
    }
  }

  async auditEvent(event, transaction = null, extra = {}) {
    const payload = {
      event,
      transactionId: transaction?.id || null,
      parentId: transaction?.parentId || null,
      rootId: transaction?.rootId || null,
      status: transaction?.status || null,
      timestamp: now(),
      metadata: transaction?.metadata ? deepClone(transaction.metadata) : {},
      ...deepClone(extra),
    };

    if (this.options.enableAudit && this.audit?.record) {
      await this.audit.record(payload);
    } else if (this.options.enableAudit && this.audit?.log) {
      await this.audit.log(payload);
    }

    this.emitMetric(event, payload);
    this.log("debug", event, payload);
  }

  async runHooks(name, transaction, extra = {}) {
    const handlers = this.hooks.get(name);
    if (!handlers) return;

    for (const handler of handlers) {
      await handler({
        transaction: this.publicTransaction(transaction),
        manager: this,
        dependencies: this.getDependencies(),
        ...extra,
      });
    }
  }

  emitMetric(name, payload) {
    if (this.metrics?.increment) {
      this.metrics.increment(name, 1, payload);
    } else if (this.metrics?.record) {
      this.metrics.record(name, payload);
    }
  }

  updateAverage(key, value, count) {
    const previous = this.metricsState[key] || 0;
    this.metricsState[key] = previous + (value - previous) / Math.max(1, count);
  }

  log(level, message, data = {}) {
    const logger = this.logger || console;
    const fn = logger[level] || logger.log || (() => {});
    fn.call(logger, `[EnterprisePersistenceTransaction] ${message}`, data);
  }

  requireTransaction(transactionId) {
    const transaction = this.registry.get(transactionId);

    if (!transaction) {
      throw new Error(`Transaction not found: ${transactionId}`);
    }

    return transaction;
  }

  requireActiveTransaction(transactionId) {
    const transaction = this.requireTransaction(transactionId);

    if (transaction.status !== TRANSACTION_STATUS.ACTIVE) {
      throw new Error(
        `Transaction ${transactionId} is not active. Current status: ${transaction.status}`
      );
    }

    return transaction;
  }

  publicTransaction(transaction) {
    return {
      id: transaction.id,
      parentId: transaction.parentId,
      rootId: transaction.rootId,
      status: transaction.status,
      isolationLevel: transaction.isolationLevel,
      lockMode: transaction.lockMode,
      createdAt: transaction.createdAt,
      startedAt: transaction.startedAt,
      updatedAt: transaction.updatedAt,
      timeoutMs: transaction.timeoutMs,
      retryCount: transaction.retryCount,
      maxRetries: transaction.maxRetries,
      operationCount: transaction.operations.length,
      rollbackStepCount: transaction.rollbackPlan.length,
      commitStepCount: transaction.commitPlan.length,
      savepointCount: transaction.savepoints.length,
      locks: [...transaction.locks],
      snapshots: deepClone(transaction.snapshots),
      backups: deepClone(transaction.backups),
      metadata: deepClone(transaction.metadata),
      result: deepClone(transaction.result),
      error: deepClone(transaction.error),
    };
  }

  getDependencies() {
    return {
      engine: this.engine,
      adapter: this.adapter,
      store: this.store,
      serializer: this.serializer,
      validator: this.validator,
      recovery: this.recovery,
      versionManager: this.versionManager,
      migration: this.migration,
      backup: this.backup,
      compression: this.compression,
      encryption: this.encryption,
      integrity: this.integrity,
      checksum: this.checksum,
      exporter: this.exporter,
      importer: this.importer,
      audit: this.audit,
      snapshot: this.snapshot,
      logger: this.logger,
      metrics: this.metrics,
    };
  }

  static get TRANSACTION_STATUS() {
    return TRANSACTION_STATUS;
  }

  static get ISOLATION_LEVELS() {
    return ISOLATION_LEVELS;
  }

  static get LOCK_MODES() {
    return LOCK_MODES;
  }
}

export {
  TRANSACTION_STATUS,
  ISOLATION_LEVELS,
  LOCK_MODES,
};