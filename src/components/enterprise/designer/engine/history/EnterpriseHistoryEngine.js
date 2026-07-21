/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6+
 * Enterprise History Engine
 *
 * Gestione enterprise-grade di:
 * - Undo
 * - Redo
 * - Snapshot immutabili
 * - Batch transaction
 * - History compaction
 * - Dirty state
 * - State restore sicuro
 */

export default class EnterpriseHistoryEngine {
  constructor(options = {}) {
    this.maxHistorySize = options.maxHistorySize || 100;
    this.enableCompression = options.enableCompression !== false;
    this.enableTransactions = options.enableTransactions !== false;

    this.undoStack = [];
    this.redoStack = [];

    this.currentTransaction = null;
    this.lastSavedSnapshotId = null;

    this.snapshotCounter = 0;
  }

  capture(state, metadata = {}) {
    if (!state) return null;

    const snapshot = this.createSnapshot(state, metadata);

    if (this.currentTransaction) {
      this.currentTransaction.snapshots.push(snapshot);
      return snapshot;
    }

    this.pushUndo(snapshot);
    this.redoStack = [];

    return snapshot;
  }

  beginTransaction(label = "Transaction", metadata = {}) {
    if (!this.enableTransactions) return null;

    if (this.currentTransaction) {
      return this.currentTransaction;
    }

    this.currentTransaction = {
      id: this.generateId(),
      label,
      metadata,
      snapshots: [],
      createdAt: Date.now()
    };

    return this.currentTransaction;
  }

  commitTransaction(metadata = {}) {
    if (!this.currentTransaction) return null;

    const transaction = this.currentTransaction;
    this.currentTransaction = null;

    if (!transaction.snapshots.length) return null;

    const firstSnapshot = transaction.snapshots[0];
    const lastSnapshot = transaction.snapshots[transaction.snapshots.length - 1];

    const committedSnapshot = {
      ...lastSnapshot,
      id: this.generateId(),
      type: "transaction",
      label: transaction.label,
      metadata: {
        ...transaction.metadata,
        ...metadata,
        transactionId: transaction.id,
        snapshotsCount: transaction.snapshots.length,
        fromSnapshotId: firstSnapshot.id,
        toSnapshotId: lastSnapshot.id
      },
      createdAt: Date.now()
    };

    this.pushUndo(committedSnapshot);
    this.redoStack = [];

    return committedSnapshot;
  }

  rollbackTransaction() {
    if (!this.currentTransaction) return null;

    const transaction = this.currentTransaction;
    this.currentTransaction = null;

    if (!transaction.snapshots.length) return null;

    return transaction.snapshots[0];
  }

  undo(currentState = null) {
    if (!this.canUndo()) return null;

    const snapshot = this.undoStack.pop();

    if (currentState) {
      this.redoStack.push(this.createSnapshot(currentState, {
        action: "redo-point",
        source: "undo"
      }));
    } else {
      this.redoStack.push(snapshot);
    }

    return this.cloneState(snapshot.state);
  }

  redo(currentState = null) {
    if (!this.canRedo()) return null;

    const snapshot = this.redoStack.pop();

    if (currentState) {
      this.pushUndo(this.createSnapshot(currentState, {
        action: "undo-point",
        source: "redo"
      }));
    } else {
      this.pushUndo(snapshot);
    }

    return this.cloneState(snapshot.state);
  }

  markSaved() {
    const latest = this.getLatestSnapshot();

    if (!latest) {
      this.lastSavedSnapshotId = null;
      return null;
    }

    this.lastSavedSnapshotId = latest.id;
    return latest.id;
  }

  isDirty() {
    const latest = this.getLatestSnapshot();

    if (!latest && !this.lastSavedSnapshotId) return false;
    if (!latest && this.lastSavedSnapshotId) return true;

    return latest.id !== this.lastSavedSnapshotId;
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.currentTransaction = null;
    this.lastSavedSnapshotId = null;
  }

  reset(state = null, metadata = {}) {
    this.clear();

    if (!state) return null;

    const snapshot = this.capture(state, {
      ...metadata,
      action: "reset"
    });

    this.markSaved();

    return snapshot;
  }

  getLatestSnapshot() {
    if (!this.undoStack.length) return null;
    return this.undoStack[this.undoStack.length - 1];
  }

  getHistoryInfo() {
    return {
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      isDirty: this.isDirty(),
      transactionActive: Boolean(this.currentTransaction),
      maxHistorySize: this.maxHistorySize,
      lastSavedSnapshotId: this.lastSavedSnapshotId
    };
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  pushUndo(snapshot) {
    if (!snapshot) return;

    this.undoStack.push(snapshot);

    if (this.undoStack.length > this.maxHistorySize) {
      this.undoStack.shift();
    }

    if (this.enableCompression) {
      this.compactHistory();
    }
  }

  compactHistory() {
    if (this.undoStack.length < 3) return;

    const compacted = [];

    for (let i = 0; i < this.undoStack.length; i++) {
      const current = this.undoStack[i];
      const previous = compacted[compacted.length - 1];

      if (
        previous &&
        previous.metadata &&
        current.metadata &&
        previous.metadata.action === current.metadata.action &&
        previous.metadata.widgetId === current.metadata.widgetId &&
        current.metadata.compactable === true
      ) {
        compacted[compacted.length - 1] = current;
      } else {
        compacted.push(current);
      }
    }

    this.undoStack = compacted;
  }

  createSnapshot(state, metadata = {}) {
    return {
      id: this.generateId(),
      index: ++this.snapshotCounter,
      state: this.cloneState(state),
      metadata: {
        action: metadata.action || "snapshot",
        source: metadata.source || "designer",
        widgetId: metadata.widgetId || null,
        compactable: Boolean(metadata.compactable),
        ...metadata
      },
      createdAt: Date.now()
    };
  }

  cloneState(state) {
    if (state === null || state === undefined) return state;

    if (typeof structuredClone === "function") {
      try {
        return structuredClone(state);
      } catch (error) {
        return JSON.parse(JSON.stringify(state));
      }
    }

    return JSON.parse(JSON.stringify(state));
  }

  generateId() {
    return `history_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}