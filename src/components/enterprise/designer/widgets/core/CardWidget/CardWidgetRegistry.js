import { CARD_TYPES, resolveCardSchema } from "./CardWidgetSchema";

class EnterpriseCardRegistry {
  constructor() {
    this.renderers = new Map();
    this.schemas = new Map();
  }

  register(type, definition) {
    if (!type || !definition) {
      throw new Error("CardRegistry.register requires type and definition.");
    }

    this.renderers.set(type, definition.renderer || null);
    this.schemas.set(type, definition.schema || resolveCardSchema(type));

    return this;
  }

  unregister(type) {
    this.renderers.delete(type);
    this.schemas.delete(type);
    return this;
  }

  getRenderer(type) {
    return this.renderers.get(type) || this.renderers.get(CARD_TYPES.CUSTOM) || null;
  }

  getSchema(type) {
    return this.schemas.get(type) || resolveCardSchema(type);
  }

  has(type) {
    return this.schemas.has(type) || Object.values(CARD_TYPES).includes(type);
  }

  list() {
    return Array.from(
      new Set([...Object.values(CARD_TYPES), ...this.schemas.keys()])
    );
  }

  clearCustom() {
    this.renderers.clear();
    this.schemas.clear();
    return this;
  }
}

export const CardWidgetRegistry = new EnterpriseCardRegistry();
export default CardWidgetRegistry;