/**
 * Inteliora® Enterprise Runtime
 * Enterprise Widget Event Bus
 *
 * Comunicazione widget ↔ widget
 * completamente indipendente dal Dashboard Engine.
 */

class EnterpriseWidgetEvents {

    constructor() {
        this.listeners = new Map();
    }

    on(eventName, callback) {

        if (!this.listeners.has(eventName)) {
            this.listeners.set(eventName, new Set());
        }

        this.listeners.get(eventName).add(callback);

        return () => this.off(eventName, callback);

    }

    off(eventName, callback) {

        if (!this.listeners.has(eventName))
            return;

        this.listeners.get(eventName).delete(callback);

        if (this.listeners.get(eventName).size === 0)
            this.listeners.delete(eventName);

    }

    emit(eventName, payload = {}) {

        const callbacks = this.listeners.get(eventName);

        if (!callbacks)
            return;

        callbacks.forEach(callback => {

            try {

                callback(payload);

            }
            catch (err) {

                console.error(
                    `[EnterpriseWidgetEvents] ${eventName}`,
                    err
                );

            }

        });

    }

    once(eventName, callback) {

        const unsubscribe = this.on(eventName, (payload) => {

            callback(payload);

            unsubscribe();

        });

    }

    clear(eventName) {

        if (eventName)
            this.listeners.delete(eventName);
        else
            this.listeners.clear();

    }

    listenerCount(eventName) {

        return this.listeners.get(eventName)?.size ?? 0;

    }

    eventNames() {

        return [...this.listeners.keys()];

    }

}

const enterpriseWidgetEvents = new EnterpriseWidgetEvents();

export default enterpriseWidgetEvents;