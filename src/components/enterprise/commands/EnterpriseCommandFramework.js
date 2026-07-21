/**
 * Inteliora® Enterprise Command Framework
 *
 * Gestione centralizzata dei comandi:
 * - Execute
 * - Undo
 * - Redo
 * - History
 * - Transactions
 *
 * Framework indipendente.
 */

export default class EnterpriseCommandFramework {

    constructor() {

        this.undoStack = [];
        this.redoStack = [];
        this.transaction = null;

    }

    execute(command) {

        if (!command || typeof command.execute !== "function") {
            return;
        }

        command.execute();

        if (this.transaction) {

            this.transaction.push(command);

        } else {

            this.undoStack.push(command);
            this.redoStack = [];

        }

    }

    undo() {

        const command = this.undoStack.pop();

        if (!command) return;

        if (typeof command.undo === "function") {

            command.undo();

        }

        this.redoStack.push(command);

    }

    redo() {

        const command = this.redoStack.pop();

        if (!command) return;

        if (typeof command.execute === "function") {

            command.execute();

        }

        this.undoStack.push(command);

    }

    beginTransaction() {

        this.transaction = [];

    }

    commitTransaction() {

        if (!this.transaction) return;

        const commands = [...this.transaction];

        this.undoStack.push({

            execute() {

                commands.forEach(c => c.execute());

            },

            undo() {

                [...commands]
                    .reverse()
                    .forEach(c => {

                        if (c.undo) {

                            c.undo();

                        }

                    });

            }

        });

        this.transaction = null;
        this.redoStack = [];

    }

    rollbackTransaction() {

        if (!this.transaction) return;

        [...this.transaction]
            .reverse()
            .forEach(command => {

                if (command.undo) {

                    command.undo();

                }

            });

        this.transaction = null;

    }

    clearHistory() {

        this.undoStack = [];
        this.redoStack = [];

    }

    getUndoCount() {

        return this.undoStack.length;

    }

    getRedoCount() {

        return this.redoStack.length;

    }

    canUndo() {

        return this.undoStack.length > 0;

    }

    canRedo() {

        return this.redoStack.length > 0;

    }

}