// ImageWidget.registry.js
import ImageWidget from "./ImageWidget";
import { IMAGE_WIDGET_TYPES, IMAGE_WIDGET_DEFAULTS } from "./ImageWidget.schema";

export const ImageWidgetRegistryEntry = Object.freeze({
  type: "ImageWidget",
  name: "Enterprise Image Widget",
  category: "core",
  version: "2.0.0",
  component: ImageWidget,
  supportedImageTypes: Object.values(IMAGE_WIDGET_TYPES),
  defaultConfig: IMAGE_WIDGET_DEFAULTS,
  capabilities: Object.freeze([
    "static-image",
    "dynamic-image",
    "remote-image",
    "base64-image",
    "asset-image",
    "data-binding",
    "runtime-binding",
    "kpi-binding",
    "conditional-rendering",
    "conditional-styling",
    "lazy-loading",
    "responsive-rendering",
    "accessibility",
    "clipboard",
    "download",
    "runtime-events",
    "history-integration",
    "persistence-integration",
    "layout-engine-support",
    "integration-engine-support",
  ]),
});

export function registerImageWidget(registry) {
  if (!registry?.register) return ImageWidgetRegistryEntry;

  registry.register(ImageWidgetRegistryEntry.type, ImageWidgetRegistryEntry);
  return ImageWidgetRegistryEntry;
}