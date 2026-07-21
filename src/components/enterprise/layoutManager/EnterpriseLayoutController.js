import EnterpriseLayoutManager from "./EnterpriseLayoutManager";

import {
  saveEnterpriseLayout,
  loadEnterpriseLayout,
  resetEnterpriseLayout,
} from "./EnterpriseLayoutStorage";

/**
 * EnterpriseLayoutController
 * Sprint I.7
 *
 * Coordina Layout Manager e Storage.
 * Non modifica Dashboard Engine, cockpit o business logic.
 */

export class EnterpriseLayoutController {
  constructor({ scope = "default", defaultLayout = [] } = {}) {
    this.scope = scope;
    this.defaultLayout = defaultLayout;

    const storedLayout = loadEnterpriseLayout(scope);
    this.manager = new EnterpriseLayoutManager(storedLayout || defaultLayout);
  }

  getLayout() {
    return this.manager.getLayout();
  }

  setLayout(nextLayout = []) {
    return this.manager.setLayout(nextLayout);
  }

  updateItem(widgetId, updates = {}) {
    return this.manager.updateItem(widgetId, updates);
  }

  save() {
    return saveEnterpriseLayout(this.scope, this.getLayout());
  }

  restore() {
    const storedLayout = loadEnterpriseLayout(this.scope);

    if (!storedLayout) {
      return this.manager.resetLayout(this.defaultLayout);
    }

    return this.manager.setLayout(storedLayout);
  }

  reset() {
    resetEnterpriseLayout(this.scope);
    return this.manager.resetLayout(this.defaultLayout);
  }

  serialize() {
    return this.manager.serialize();
  }
}

export default EnterpriseLayoutController;