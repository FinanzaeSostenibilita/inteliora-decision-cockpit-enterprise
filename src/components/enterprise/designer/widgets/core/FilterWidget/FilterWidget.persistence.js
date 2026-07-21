export class EnterpriseFilterPersistence {
  constructor(storageKey, persistenceEngine = null) {
    this.storageKey = storageKey;
    this.persistenceEngine = persistenceEngine;
  }

  save(state) {
    const payload = {
      state,
      savedAt: new Date().toISOString(),
    };

    if (this.persistenceEngine?.save) {
      return this.persistenceEngine.save(this.storageKey, payload);
    }

    localStorage.setItem(this.storageKey, JSON.stringify(payload));
    return payload;
  }

  load() {
    if (this.persistenceEngine?.load) {
      return this.persistenceEngine.load(this.storageKey);
    }

    const raw = localStorage.getItem(this.storageKey);
    return raw ? JSON.parse(raw) : null;
  }

  remove() {
    if (this.persistenceEngine?.remove) {
      return this.persistenceEngine.remove(this.storageKey);
    }

    localStorage.removeItem(this.storageKey);
    return true;
  }
}