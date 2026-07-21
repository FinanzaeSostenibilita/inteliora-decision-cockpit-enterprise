/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6+
 * Enterprise Command Engine
 *
 * Motore enterprise-grade per:
 * - Command Pattern
 * - Execute / Undo / Redo
 * - Macro commands
 * - Batch commands
 * - Composite commands
 * - Async commands
 * - Queue
 * - Retry
 * - Rollback
 * - Validation
 * - Hooks
 * - History integration
 * - Event dispatching
 * - Telemetry
 */

export default class EnterpriseCommandEngine {
  constructor(options = {}) {
    this.historyEngine = options.historyEngine || null;
    this.context = options.context || {};

    this.commands = new Map();
    this.queue = [];
    this.executing = false;

    this.undoStack = [];
    this.redoStack = [];

    this.maxStackSize = options.maxStackSize || 100;
    this.maxRetries = options.maxRetries || 2;
    this.enableHistory = options.enableHistory !== false;
    this.enableTelemetry = options.enableTelemetry !== false;
    this.enableRollback = options.enableRollback !== false;
    this.enableQueue = options.enableQueue !== false;

    this.beforeExecuteHooks = [];
    this.afterExecuteHooks = [];
    this.beforeUndoHooks = [];
    this.afterUndoHooks = [];
    this.errorHooks = [];

    this.listeners = new Map();

    this.telemetry = {
      executed: 0,
      undone: 0,
      redone: 0,
      failed: 0,
      retried: 0,
      rolledBack: 0,
      queued: 0,
      lastCommand: null,
      lastError: null
    };
  }

  register(name, definition = {}) {
    if (!name || typeof name !== "string") {
      throw new Error("EnterpriseCommandEngine.register requires a valid command name.");
    }

    if (!definition.execute || typeof definition.execute !== "function") {
      throw new Error(`Command "${name}" requires an execute function.`);
    }

    const commandDefinition = {
      name,
      execute: definition.execute,
      undo: definition.undo || null,
      redo: definition.redo || null,
      validate: definition.validate || null,
      rollback: definition.rollback || null,
      canUndo: definition.canUndo !== false,
      async: Boolean(definition.async),
      queueable: definition.queueable !== false,
      retryable: definition.retryable !== false,
      compactable: Boolean(definition.compactable),
      metadata: definition.metadata || {}
    };

    this.commands.set(name, commandDefinition);
    this.emit("command:registered", commandDefinition);

    return commandDefinition;
  }

  unregister(name) {
    const command = this.commands.get(name);
    this.commands.delete(name);
    this.emit("command:unregistered", { name, command });
    return command;
  }

  has(name) {
    return this.commands.has(name);
  }

  async execute(name, payload = {}, options = {}) {
    const definition = this.commands.get(name);

    if (!definition) {
      throw new Error(`Command "${name}" is not registered.`);
    }

    if (this.enableQueue && options.queue === true && definition.queueable) {
      return this.enqueue(name, payload, options);
    }

    return this.executeDefinition(definition, payload, options);
  }

  async executeDefinition(definition, payload = {}, options = {}) {
    const commandInstance = this.createCommandInstance(definition, payload, options);

    try {
      await this.runHooks(this.beforeExecuteHooks, commandInstance);

      this.validateCommand(commandInstance);

      const beforeState = this.getStateSnapshot();

      const result = await this.executeWithRetry(commandInstance);

      commandInstance.result = result;
      commandInstance.afterState = this.getStateSnapshot();
      commandInstance.beforeState = beforeState;
      commandInstance.executedAt = Date.now();
      commandInstance.status = "executed";

      if (definition.canUndo) {
        this.pushUndo(commandInstance);
        this.redoStack = [];
      }

      if (this.enableHistory && this.historyEngine && commandInstance.afterState) {
        this.historyEngine.capture(commandInstance.afterState, {
          action: commandInstance.name,
          commandId: commandInstance.id,
          compactable: definition.compactable,
          ...commandInstance.metadata
        });
      }

      this.telemetry.executed++;
      this.telemetry.lastCommand = commandInstance.name;

      await this.runHooks(this.afterExecuteHooks, commandInstance);

      this.emit("command:executed", commandInstance);

      return result;
    } catch (error) {
      commandInstance.status = "failed";
      commandInstance.error = error;

      this.telemetry.failed++;
      this.telemetry.lastError = error;

      await this.handleError(commandInstance, error);

      throw error;
    }
  }

  async undo(options = {}) {
    if (!this.canUndo()) return null;

    const commandInstance = this.undoStack.pop();

    try {
      await this.runHooks(this.beforeUndoHooks, commandInstance);

      let result = null;

      if (commandInstance.definition.undo) {
        result = await commandInstance.definition.undo({
          payload: commandInstance.payload,
          result: commandInstance.result,
          context: this.context,
          command: commandInstance,
          engine: this
        });
      } else if (commandInstance.beforeState) {
        result = this.restoreState(commandInstance.beforeState);
      }

      commandInstance.status = "undone";
      commandInstance.undoneAt = Date.now();

      this.pushRedo(commandInstance);

      if (this.enableHistory && this.historyEngine) {
        const state = this.getStateSnapshot();

        if (state) {
          this.historyEngine.capture(state, {
            action: `undo:${commandInstance.name}`,
            commandId: commandInstance.id
          });
        }
      }

      this.telemetry.undone++;

      await this.runHooks(this.afterUndoHooks, commandInstance);

      this.emit("command:undone", commandInstance);

      return result;
    } catch (error) {
      this.telemetry.failed++;
      this.telemetry.lastError = error;
      await this.handleError(commandInstance, error);
      throw error;
    }
  }

  async redo(options = {}) {
    if (!this.canRedo()) return null;

    const commandInstance = this.redoStack.pop();

    try {
      let result = null;

      if (commandInstance.definition.redo) {
        result = await commandInstance.definition.redo({
          payload: commandInstance.payload,
          result: commandInstance.result,
          context: this.context,
          command: commandInstance,
          engine: this
        });
      } else {
        result = await commandInstance.definition.execute({
          payload: commandInstance.payload,
          context: this.context,
          command: commandInstance,
          engine: this
        });
      }

      commandInstance.status = "redone";
      commandInstance.redoneAt = Date.now();

      this.pushUndo(commandInstance);

      if (this.enableHistory && this.historyEngine) {
        const state = this.getStateSnapshot();

        if (state) {
          this.historyEngine.capture(state, {
            action: `redo:${commandInstance.name}`,
            commandId: commandInstance.id
          });
        }
      }

      this.telemetry.redone++;
      this.emit("command:redone", commandInstance);

      return result;
    } catch (error) {
      this.telemetry.failed++;
      this.telemetry.lastError = error;
      await this.handleError(commandInstance, error);
      throw error;
    }
  }

  async executeMacro(label, commandList = [], options = {}) {
    if (!Array.isArray(commandList)) {
      throw new Error("executeMacro requires an array of commands.");
    }

    const macro = {
      id: this.generateId("macro"),
      name: label || "MacroCommand",
      type: "macro",
      commands: [],
      payload: commandList,
      metadata: options.metadata || {},
      status: "pending",
      createdAt: Date.now()
    };

    const results = [];

    try {
      if (this.historyEngine && this.historyEngine.beginTransaction) {
        this.historyEngine.beginTransaction(label || "MacroCommand", {
          macroId: macro.id
        });
      }

      for (const item of commandList) {
        const result = await this.execute(item.name, item.payload || {}, {
          ...item.options,
          skipMacroStack: true
        });

        results.push(result);
        macro.commands.push({
          name: item.name,
          payload: item.payload || {},
          result
        });
      }

      if (this.historyEngine && this.historyEngine.commitTransaction) {
        this.historyEngine.commitTransaction({
          macroId: macro.id,
          action: label || "MacroCommand"
        });
      }

      macro.status = "executed";
      macro.result = results;

      if (options.canUndo !== false) {
        this.pushUndo(macro);
        this.redoStack = [];
      }

      this.emit("macro:executed", macro);

      return results;
    } catch (error) {
      macro.status = "failed";
      macro.error = error;

      if (this.historyEngine && this.historyEngine.rollbackTransaction) {
        this.historyEngine.rollbackTransaction();
      }

      if (this.enableRollback) {
        await this.rollbackMacro(macro);
      }

      await this.handleError(macro, error);

      throw error;
    }
  }

  async executeBatch(commandList = [], options = {}) {
    return this.executeMacro(options.label || "BatchCommand", commandList, {
      ...options,
      metadata: {
        ...(options.metadata || {}),
        batch: true
      }
    });
  }

  async enqueue(name, payload = {}, options = {}) {
    const item = {
      id: this.generateId("queued"),
      name,
      payload,
      options,
      createdAt: Date.now()
    };

    this.queue.push(item);
    this.telemetry.queued++;

    this.emit("command:queued", item);

    if (!this.executing) {
      this.processQueue();
    }

    return item;
  }

  async processQueue() {
    if (this.executing) return;

    this.executing = true;

    while (this.queue.length > 0) {
      const item = this.queue.shift();

      try {
        await this.execute(item.name, item.payload, {
          ...item.options,
          queue: false
        });

        this.emit("queue:item:completed", item);
      } catch (error) {
        item.error = error;
        this.emit("queue:item:failed", item);
        await this.runHooks(this.errorHooks, item, error);
      }
    }

    this.executing = false;
    this.emit("queue:drained", {});
  }

  clearQueue() {
    const cleared = [...this.queue];
    this.queue = [];
    this.emit("queue:cleared", { cleared });
    return cleared;
  }

  async executeWithRetry(commandInstance) {
    let attempt = 0;
    let lastError = null;

    const retryLimit = commandInstance.options.maxRetries ?? this.maxRetries;

    while (attempt <= retryLimit) {
      try {
        commandInstance.attempt = attempt + 1;

        return await commandInstance.definition.execute({
          payload: commandInstance.payload,
          context: this.context,
          command: commandInstance,
          engine: this
        });
      } catch (error) {
        lastError = error;

        if (
          !commandInstance.definition.retryable ||
          attempt >= retryLimit
        ) {
          throw error;
        }

        attempt++;
        this.telemetry.retried++;
        this.emit("command:retry", {
          command: commandInstance,
          attempt,
          error
        });
      }
    }

    throw lastError;
  }

  async rollback(commandInstance) {
    if (!commandInstance) return null;

    if (commandInstance.definition && commandInstance.definition.rollback) {
      const result = await commandInstance.definition.rollback({
        payload: commandInstance.payload,
        result: commandInstance.result,
        context: this.context,
        command: commandInstance,
        engine: this
      });

      this.telemetry.rolledBack++;
      this.emit("command:rolledback", commandInstance);

      return result;
    }

    if (commandInstance.beforeState) {
      const result = this.restoreState(commandInstance.beforeState);
      this.telemetry.rolledBack++;
      this.emit("command:rolledback", commandInstance);
      return result;
    }

    return null;
  }

  async rollbackMacro(macro) {
    if (!macro || !Array.isArray(macro.commands)) return null;

    const reversed = [...macro.commands].reverse();

    for (const item of reversed) {
      const definition = this.commands.get(item.name);

      if (!definition || !definition.undo) continue;

      await definition.undo({
        payload: item.payload,
        result: item.result,
        context: this.context,
        command: item,
        engine: this
      });
    }

    this.telemetry.rolledBack++;
    this.emit("macro:rolledback", macro);

    return macro;
  }

  validateCommand(commandInstance) {
    const definition = commandInstance.definition;

    if (definition.validate && typeof definition.validate === "function") {
      const result = definition.validate({
        payload: commandInstance.payload,
        context: this.context,
        command: commandInstance,
        engine: this
      });

      if (result === false) {
        throw new Error(`Command "${commandInstance.name}" validation failed.`);
      }

      if (result && result.valid === false) {
        throw new Error(result.message || `Command "${commandInstance.name}" validation failed.`);
      }
    }

    return true;
  }

  createCommandInstance(definition, payload = {}, options = {}) {
    return {
      id: this.generateId("command"),
      name: definition.name,
      type: "command",
      definition,
      payload,
      options,
      metadata: {
        ...definition.metadata,
        ...(options.metadata || {})
      },
      status: "pending",
      result: null,
      error: null,
      attempt: 0,
      createdAt: Date.now(),
      executedAt: null,
      undoneAt: null,
      redoneAt: null,
      beforeState: null,
      afterState: null
    };
  }

  pushUndo(commandInstance) {
    this.undoStack.push(commandInstance);

    if (this.undoStack.length > this.maxStackSize) {
      this.undoStack.shift();
    }
  }

  pushRedo(commandInstance) {
    this.redoStack.push(commandInstance);

    if (this.redoStack.length > this.maxStackSize) {
      this.redoStack.shift();
    }
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  clearHistory() {
    this.undoStack = [];
    this.redoStack = [];
    this.emit("history:cleared", {});
  }

  setContext(context = {}) {
    this.context = {
      ...this.context,
      ...context
    };

    this.emit("context:updated", this.context);
  }

  getContext() {
    return this.context;
  }

  setHistoryEngine(historyEngine) {
    this.historyEngine = historyEngine;
  }

  getStateSnapshot() {
    if (this.context && typeof this.context.getState === "function") {
      return this.clone(this.context.getState());
    }

    if (this.context && this.context.state) {
      return this.clone(this.context.state);
    }

    return null;
  }

  restoreState(state) {
    if (!state) return null;

    const cloned = this.clone(state);

    if (this.context && typeof this.context.setState === "function") {
      this.context.setState(cloned);
      return cloned;
    }

    if (this.context) {
      this.context.state = cloned;
      return cloned;
    }

    return cloned;
  }

  onBeforeExecute(callback) {
    return this.addHook(this.beforeExecuteHooks, callback);
  }

  onAfterExecute(callback) {
    return this.addHook(this.afterExecuteHooks, callback);
  }

  onBeforeUndo(callback) {
    return this.addHook(this.beforeUndoHooks, callback);
  }

  onAfterUndo(callback) {
    return this.addHook(this.afterUndoHooks, callback);
  }

  onError(callback) {
    return this.addHook(this.errorHooks, callback);
  }

  addHook(collection, callback) {
    if (typeof callback !== "function") {
      throw new Error("Hook must be a function.");
    }

    collection.push(callback);

    return () => {
      const index = collection.indexOf(callback);
      if (index >= 0) collection.splice(index, 1);
    };
  }

  async runHooks(collection, payload, error = null) {
    for (const hook of collection) {
      await hook(payload, error, this);
    }
  }

  async handleError(commandInstance, error) {
    await this.runHooks(this.errorHooks, commandInstance, error);

    if (this.enableRollback && commandInstance.status === "failed") {
      try {
        await this.rollback(commandInstance);
      } catch (rollbackError) {
        this.telemetry.lastError = rollbackError;
        this.emit("command:rollback:failed", {
          command: commandInstance,
          error: rollbackError
        });
      }
    }

    this.emit("command:failed", {
      command: commandInstance,
      error
    });
  }

  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    return () => {
      this.off(eventName, callback);
    };
  }

  off(eventName, callback) {
    if (!this.listeners.has(eventName)) return;

    this.listeners.get(eventName).delete(callback);

    if (this.listeners.get(eventName).size === 0) {
      this.listeners.delete(eventName);
    }
  }

  emit(eventName, payload) {
    if (!this.listeners.has(eventName)) return;

    for (const callback of this.listeners.get(eventName)) {
      try {
        callback(payload, this);
      } catch (error) {
        this.telemetry.lastError = error;
      }
    }
  }

  getRegisteredCommands() {
    return Array.from(this.commands.values()).map((command) => ({
      name: command.name,
      canUndo: command.canUndo,
      async: command.async,
      queueable: command.queueable,
      retryable: command.retryable,
      compactable: command.compactable,
      metadata: command.metadata
    }));
  }

  getQueueInfo() {
    return {
      size: this.queue.length,
      executing: this.executing,
      items: this.queue.map((item) => ({
        id: item.id,
        name: item.name,
        createdAt: item.createdAt
      }))
    };
  }

  getHistoryInfo() {
    return {
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      lastUndoCommand: this.undoStack.length
        ? this.undoStack[this.undoStack.length - 1].name
        : null,
      lastRedoCommand: this.redoStack.length
        ? this.redoStack[this.redoStack.length - 1].name
        : null
    };
  }

  getTelemetry() {
    return {
      ...this.telemetry
    };
  }

  resetTelemetry() {
    this.telemetry = {
      executed: 0,
      undone: 0,
      redone: 0,
      failed: 0,
      retried: 0,
      rolledBack: 0,
      queued: 0,
      lastCommand: null,
      lastError: null
    };
  }

  destroy() {
    this.commands.clear();
    this.queue = [];
    this.undoStack = [];
    this.redoStack = [];
    this.beforeExecuteHooks = [];
    this.afterExecuteHooks = [];
    this.beforeUndoHooks = [];
    this.afterUndoHooks = [];
    this.errorHooks = [];
    this.listeners.clear();
    this.historyEngine = null;
    this.context = {};
  }

  clone(value) {
    if (value === null || value === undefined) return value;

    if (typeof structuredClone === "function") {
      try {
        return structuredClone(value);
      } catch (error) {
        return JSON.parse(JSON.stringify(value));
      }
    }

    return JSON.parse(JSON.stringify(value));
  }

  generateId(prefix = "id") {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}