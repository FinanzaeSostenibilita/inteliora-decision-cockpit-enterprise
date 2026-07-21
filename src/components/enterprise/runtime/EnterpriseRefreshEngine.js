/**
 * Inteliora® Enterprise Runtime
 * EnterpriseRefreshEngine
 *
 * Gestisce il refresh selettivo dei widget senza
 * coinvolgere l'intera Dashboard.
 */

class EnterpriseRefreshEngine {

    constructor() {

        this.refreshCallbacks = new Map();

    }

    register(widgetId, callback) {

        if (!widgetId || typeof callback !== "function")
            return;

        this.refreshCallbacks.set(widgetId, callback);

    }

    unregister(widgetId) {

        this.refreshCallbacks.delete(widgetId);

    }

    refresh(widgetId, payload = {}) {

        const callback = this.refreshCallbacks.get(widgetId);

        if (!callback)
            return false;

        callback(payload);

        return true;

    }

    refreshMany(widgetIds = [], payload = {}) {

        widgetIds.forEach(id => {

            this.refresh(id, payload);

        });

    }

    refreshAll(payload = {}) {

        this.refreshCallbacks.forEach(callback => {

            callback(payload);

        });

    }

    has(widgetId) {

        return this.refreshCallbacks.has(widgetId);

    }

    count() {

        return this.refreshCallbacks.size;

    }

    clear() {

        this.refreshCallbacks.clear();

    }

}

const enterpriseRefreshEngine =
    new EnterpriseRefreshEngine();

export default enterpriseRefreshEngine;