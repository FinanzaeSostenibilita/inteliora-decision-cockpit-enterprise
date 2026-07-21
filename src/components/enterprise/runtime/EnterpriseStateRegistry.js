/**
 * Inteliora® Enterprise Runtime
 * EnterpriseStateRegistry
 *
 * Registro centralizzato dello stato visuale dei widget.
 * Separato dal Layout Manager e dalla Business Logic.
 */

class EnterpriseStateRegistry {

    constructor() {
        this.registry = new Map();
    }

    register(widgetId, initialState = {}) {

        if (!widgetId) return;

        if (!this.registry.has(widgetId)) {

            this.registry.set(widgetId, {
                visible: true,
                loading: false,
                minimized: false,
                maximized: false,
                fullscreen: false,
                disabled: false,
                selected: false,
                ...initialState
            });

        }

        return this.registry.get(widgetId);
    }

    setState(widgetId, partialState = {}) {

        const current =
            this.registry.get(widgetId) || this.register(widgetId);

        const nextState = {
            ...current,
            ...partialState
        };

        this.registry.set(widgetId, nextState);

        return nextState;
    }

    getState(widgetId) {

        return this.registry.get(widgetId) || null;

    }

    has(widgetId) {

        return this.registry.has(widgetId);

    }

    remove(widgetId) {

        this.registry.delete(widgetId);

    }

    clear() {

        this.registry.clear();

    }

    getAll() {

        return Array.from(this.registry.entries()).map(
            ([widgetId, state]) => ({
                widgetId,
                ...state
            })
        );

    }

    toggle(widgetId, property) {

        const current =
            this.registry.get(widgetId) || this.register(widgetId);

        if (!(property in current))
            return current;

        const updated = {
            ...current,
            [property]: !current[property]
        };

        this.registry.set(widgetId, updated);

        return updated;
    }

}

const enterpriseStateRegistry =
    new EnterpriseStateRegistry();

export default enterpriseStateRegistry;