// MapWidget.layers.js
import { MAP_LAYER_TYPES } from "./MapWidget.types";

export function resolveLayerCollection(schema) {
  const baseLayer = {
    id: "base",
    label: "Base Map",
    type: MAP_LAYER_TYPES.BASE,
    provider: schema.providers.tile,
    visible: true,
    toggleable: false,
    zIndex: 1,
  };

  return [baseLayer, ...(schema.layers || [])].map((layer, index) => ({
    id: layer.id || `layer-${index}`,
    label: layer.label || layer.id || `Layer ${index + 1}`,
    type: layer.type || MAP_LAYER_TYPES.OVERLAY,
    provider: layer.provider || "enterprise-provider",
    visible: layer.visible !== false,
    toggleable: layer.toggleable !== false,
    zIndex: layer.zIndex ?? index + 2,
    source: layer.source || null,
    opacity: layer.opacity ?? 1,
    metadata: layer.metadata || {},
  }));
}

export function getVisibleLayers(layers = []) {
  return layers.filter(layer => layer.visible);
}

export function toggleLayerVisibility(layers = [], layerId) {
  return layers.map(layer =>
    layer.id === layerId && layer.toggleable
      ? { ...layer, visible: !layer.visible }
      : layer
  );
}