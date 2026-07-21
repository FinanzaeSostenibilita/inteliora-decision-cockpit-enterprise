// KPIWidget.types.js

export const KPIWidgetContract = Object.freeze({
  type: "KPIWidget",
  version: "2.0.0",
  category: "core",
  capabilities: [
    "runtime-events",
    "history-aware",
    "layout-aware",
    "integration-ready",
    "persistence-ready",
    "clipboard-compatible",
    "threshold-evaluation",
    "trend-analysis",
  ],
  props: {
    id: "string",
    title: "string",
    subtitle: "string",
    value: "number|string",
    previousValue: "number|string",
    targetValue: "number|string",
    unit: "string",
    formatter: "function",
    trend: "up|down|stable",
    status: "success|warning|critical|neutral|unknown",
    thresholds: "object",
    actions: "array",
  },
});