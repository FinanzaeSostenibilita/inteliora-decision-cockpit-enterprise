/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6+ — Enterprise Designer History Module
 *
 * EnterpriseMacroCommand
 * ------------------------------------------------------------
 * Command composito enterprise-grade per raggruppare più comandi
 * atomici in una singola operazione undo/redo.
 *
 * Responsabilità:
 * - Eseguire una sequenza ordinata di comandi
 * - Annullare la sequenza in ordine inverso
 * - Rieseguire la sequenza in ordine originale
 * - Gestire rollback automatico in caso di errore
 * - Supportare metadata, audit trail e serializzazione sicura
 *
 * Non modifica:
 * - Core Enterprise
 * - Repository
 * - Adapter
 * - Data Engine
 * - Search Engine
 * - Business Logic
 * - Architettura esistente
 */

export default class EnterpriseMacroCommand {
  constructor(options = {}) {
    this.id = options.id || EnterpriseMacroCommand.generateId();
    this.type = options.type || 'macro';
    this.name = options.name || 'Enterprise Macro Command';
    this.description = options.description || '';

    this.commands = Array.isArray(options.commands)
      ? [...options.commands]
      : [];

    this.metadata = {
      createdAt: options.createdAt || new Date().toISOString(),
      createdBy: options.createdBy || null,
      source: options.source || 'designer',
      scope: options.scope || 'workspace',
      tags: Array.isArray(options.tags) ? [...options.tags] : [],
      ...options.metadata,
    };

    this.state = {
      executed: false,
      undone: false,
      failed: false,
      rolledBack: false,
      executionStartedAt: null,
      executionCompletedAt: null,
      undoStartedAt: null,
      undoCompletedAt: null,
      lastError: null,
    };

    this.options = {
      stopOnError: options.stopOnError !== false,
      rollbackOnError: options.rollbackOnError !== false,
      allowEmpty: options.allowEmpty === true,
      validateBeforeExecute: options.validateBeforeExecute !== false,
      ...options.options,
    };
  }

  static generateId() {
    return `macro_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  addCommand(command) {
    this.assertMutable();

    if (!this.isValidCommand(command)) {
      throw new Error('EnterpriseMacroCommand.addCommand: invalid command.');
    }

    this.commands.push(command);
    return this;
  }

  addCommands(commands = []) {
    this.assertMutable();

    if (!Array.isArray(commands)) {
      throw new Error('EnterpriseMacroCommand.addCommands: commands must be an array.');
    }

    commands.forEach((command) => this.addCommand(command));
    return this;
  }

  removeCommand(commandId) {
    this.assertMutable();

    const initialLength = this.commands.length;

    this.commands = this.commands.filter((command) => {
      return this.getCommandId(command) !== commandId;
    });

    return initialLength !== this.commands.length;
  }

  clearCommands() {
    this.assertMutable();
    this.commands = [];
    return this;
  }

  async execute(context = {}) {
    this.validate();

    this.state.executionStartedAt = new Date().toISOString();
    this.state.failed = false;
    this.state.lastError = null;

    const executedCommands = [];

    try {
      for (const command of this.commands) {
        await this.executeCommand(command, context);
        executedCommands.push(command);
      }

      this.state.executed = true;
      this.state.undone = false;
      this.state.rolledBack = false;
      this.state.executionCompletedAt = new Date().toISOString();

      return this.createResult('execute', true);
    } catch (error) {
      this.state.failed = true;
      this.state.lastError = this.normalizeError(error);

      if (this.options.rollbackOnError && executedCommands.length > 0) {
        await this.rollbackExecutedCommands(executedCommands, context);
      }

      if (this.options.stopOnError) {
        throw error;
      }

      return this.createResult('execute', false, error);
    }
  }

  async undo(context = {}) {
    if (!this.state.executed) {
      return this.createResult('undo', true, null, {
        skipped: true,
        reason: 'Command was not executed.',
      });
    }

    this.state.undoStartedAt = new Date().toISOString();
    this.state.failed = false;
    this.state.lastError = null;

    const reversedCommands = [...this.commands].reverse();

    try {
      for (const command of reversedCommands) {
        await this.undoCommand(command, context);
      }

      this.state.undone = true;
      this.state.executed = false;
      this.state.undoCompletedAt = new Date().toISOString();

      return this.createResult('undo', true);
    } catch (error) {
      this.state.failed = true;
      this.state.lastError = this.normalizeError(error);

      if (this.options.stopOnError) {
        throw error;
      }

      return this.createResult('undo', false, error);
    }
  }

  async redo(context = {}) {
    return this.execute(context);
  }

  async executeCommand(command, context) {
    if (!command || typeof command.execute !== 'function') {
      throw new Error('EnterpriseMacroCommand: command does not implement execute().');
    }

    return command.execute(context);
  }

  async undoCommand(command, context) {
    if (!command || typeof command.undo !== 'function') {
      throw new Error('EnterpriseMacroCommand: command does not implement undo().');
    }

    return command.undo(context);
  }

  async rollbackExecutedCommands(executedCommands, context) {
    const rollbackErrors = [];

    for (const command of [...executedCommands].reverse()) {
      try {
        if (command && typeof command.undo === 'function') {
          await command.undo(context);
        }
      } catch (error) {
        rollbackErrors.push(this.normalizeError(error));
      }
    }

    this.state.rolledBack = true;

    if (rollbackErrors.length > 0) {
      this.state.lastError = {
        message: 'Rollback completed with errors.',
        rollbackErrors,
      };
    }
  }

  validate() {
    if (!this.options.allowEmpty && this.commands.length === 0) {
      throw new Error('EnterpriseMacroCommand.validate: macro command cannot be empty.');
    }

    if (this.options.validateBeforeExecute) {
      this.commands.forEach((command, index) => {
        if (!this.isValidCommand(command)) {
          throw new Error(
            `EnterpriseMacroCommand.validate: invalid command at index ${index}.`
          );
        }
      });
    }

    return true;
  }

  isValidCommand(command) {
    return (
      command &&
      typeof command.execute === 'function' &&
      typeof command.undo === 'function'
    );
  }

  assertMutable() {
    if (this.state.executed && !this.state.undone) {
      throw new Error(
        'EnterpriseMacroCommand: cannot mutate commands after execution unless undone.'
      );
    }
  }

  getCommandId(command) {
    return command?.id || command?.commandId || null;
  }

  canExecute() {
    return this.options.allowEmpty || this.commands.length > 0;
  }

  canUndo() {
    return this.state.executed === true;
  }

  canRedo() {
    return this.state.undone === true;
  }

  size() {
    return this.commands.length;
  }

  isEmpty() {
    return this.commands.length === 0;
  }

  getCommands() {
    return [...this.commands];
  }

  getMetadata() {
    return { ...this.metadata };
  }

  setMetadata(metadata = {}) {
    this.metadata = {
      ...this.metadata,
      ...metadata,
      updatedAt: new Date().toISOString(),
    };

    return this;
  }

  createResult(action, success, error = null, extra = {}) {
    return {
      macroCommandId: this.id,
      type: this.type,
      name: this.name,
      action,
      success,
      commandCount: this.commands.length,
      state: { ...this.state },
      metadata: { ...this.metadata },
      error: error ? this.normalizeError(error) : null,
      ...extra,
    };
  }

  normalizeError(error) {
    if (!error) return null;

    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    if (typeof error === 'string') {
      return {
        name: 'Error',
        message: error,
      };
    }

    return {
      name: error.name || 'Error',
      message: error.message || 'Unknown enterprise macro command error.',
      details: error,
    };
  }

  toJSON() {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      description: this.description,
      metadata: { ...this.metadata },
      state: { ...this.state },
      options: { ...this.options },
      commandCount: this.commands.length,
      commands: this.commands.map((command) => {
        if (command && typeof command.toJSON === 'function') {
          return command.toJSON();
        }

        return {
          id: this.getCommandId(command),
          type: command?.type || command?.constructor?.name || 'unknown',
          serializable: false,
        };
      }),
    };
  }

  clone() {
    return new EnterpriseMacroCommand({
      id: EnterpriseMacroCommand.generateId(),
      type: this.type,
      name: this.name,
      description: this.description,
      commands: [...this.commands],
      metadata: {
        ...this.metadata,
        clonedFrom: this.id,
        clonedAt: new Date().toISOString(),
      },
      options: { ...this.options },
    });
  }

  static fromCommands(commands = [], options = {}) {
    return new EnterpriseMacroCommand({
      ...options,
      commands,
    });
  }
}