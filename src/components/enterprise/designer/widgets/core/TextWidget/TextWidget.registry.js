import {
  TEXT_WIDGET_TYPES,
  TEXT_WIDGET_VARIANTS,
  TEXT_WIDGET_MODES,
} from "./TextWidget.schema";

export const TextWidgetRegistry = Object.freeze({
  widget: "TextWidget",
  category: "core",
  enterprise: true,
  version: "2.0.0",

  supportedTypes: Object.values(TEXT_WIDGET_TYPES),
  supportedVariants: Object.values(TEXT_WIDGET_VARIANTS),
  supportedModes: Object.values(TEXT_WIDGET_MODES),

  capabilities: Object.freeze({
    staticText: true,
    dynamicText: true,
    richText: true,
    markdownText: true,
    htmlSafeText: true,
    kpiText: true,
    metricText: true,
    statusText: true,
    alertText: true,
    insightText: true,
    financialText: true,
    esgText: true,
    riskText: true,
    creditText: true,
    supplierText: true,
    customerText: true,
    industryText: true,
    customRenderer: true,
    conditionalRendering: true,
    conditionalStyling: true,
    dataBinding: true,
    runtimeBinding: true,
    kpiBinding: true,
    localization: true,
    formatting: true,
    clipboard: true,
    accessibility: true,
    responsive: true,
    highPerformanceRendering: true,
  }),

  engines: Object.freeze({
    runtime: "Runtime Engine",
    persistence: "Persistence Engine",
    history: "History Engine",
    clipboard: "Clipboard Engine",
    layout: "Layout Engine",
    integration: "Integration Engine",
  }),
});

export function registerTextWidget(registry) {
  if (!registry || typeof registry.register !== "function") return false;

  registry.register("TextWidget", {
    component: "TextWidget",
    metadata: TextWidgetRegistry,
  });

  return true;
}