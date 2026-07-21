import EnterpriseKPIWidget from "./EnterpriseKPIWidget";
import EnterpriseTableWidget from "./EnterpriseTableWidget";
import EnterpriseChartWidget from "./EnterpriseChartWidget";
import EnterpriseInsightWidget from "./EnterpriseInsightWidget";
import EnterpriseAlertWidget from "./EnterpriseAlertWidget";
import EnterpriseMatrixWidget from "./EnterpriseMatrixWidget";
import EnterpriseTimelineWidget from "./EnterpriseTimelineWidget";
import EnterpriseMapWidget from "./EnterpriseMapWidget";
import EnterpriseEntityCard from "./EnterpriseEntityCard";
import EnterpriseGaugeWidget from "./EnterpriseGaugeWidget";
import EnterpriseActionWidget from "./EnterpriseActionWidget";

export const ENTERPRISE_WIDGET_TYPES = {
  KPI: "kpi",
  TABLE: "table",
  CHART: "chart",
  INSIGHT: "insight",
  ALERT: "alert",
  MATRIX: "matrix",
  TIMELINE: "timeline",
  MAP: "map",
  ENTITY_CARD: "entityCard",
  GAUGE: "gauge",
  ACTION: "action",
};

const registry = {
  [ENTERPRISE_WIDGET_TYPES.KPI]: {
    component: EnterpriseKPIWidget,
    metadata: {
      id: "kpi",
      title: "KPI Widget",
      category: "analytics",
      icon: "activity",
      size: "medium",
      minWidth: 3,
      maxWidth: 6,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: ["refresh", "export"],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.TABLE]: {
    component: EnterpriseTableWidget,
    metadata: {
      id: "table",
      title: "Table Widget",
      category: "analytics",
      icon: "table",
      size: "large",
      minWidth: 4,
      maxWidth: 12,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: ["refresh", "export", "filter"],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.CHART]: {
    component: EnterpriseChartWidget,
    metadata: {
      id: "chart",
      title: "Chart Widget",
      category: "analytics",
      icon: "chart",
      size: "large",
      minWidth: 4,
      maxWidth: 12,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: ["refresh", "export"],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.INSIGHT]: {
    component: EnterpriseInsightWidget,
    metadata: {
      id: "insight",
      title: "Insight",
      category: "ai",
      icon: "sparkles",
      size: "medium",
      minWidth: 3,
      maxWidth: 6,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: ["refresh"],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.ALERT]: {
    component: EnterpriseAlertWidget,
    metadata: {
      id: "alert",
      title: "Alert",
      category: "monitoring",
      icon: "alert-triangle",
      size: "medium",
      minWidth: 3,
      maxWidth: 6,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: ["acknowledge"],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.MATRIX]: {
    component: EnterpriseMatrixWidget,
    metadata: {
      id: "matrix",
      title: "Matrix",
      category: "analytics",
      icon: "grid",
      size: "large",
      minWidth: 6,
      maxWidth: 12,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: [],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.TIMELINE]: {
    component: EnterpriseTimelineWidget,
    metadata: {
      id: "timeline",
      title: "Timeline",
      category: "planning",
      icon: "clock",
      size: "large",
      minWidth: 6,
      maxWidth: 12,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: [],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.MAP]: {
    component: EnterpriseMapWidget,
    metadata: {
      id: "map",
      title: "Map",
      category: "geo",
      icon: "map",
      size: "large",
      minWidth: 6,
      maxWidth: 12,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: [],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.ENTITY_CARD]: {
    component: EnterpriseEntityCard,
    metadata: {
      id: "entityCard",
      title: "Entity Card",
      category: "masterdata",
      icon: "building",
      size: "medium",
      minWidth: 3,
      maxWidth: 6,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: [],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.GAUGE]: {
    component: EnterpriseGaugeWidget,
    metadata: {
      id: "gauge",
      title: "Gauge",
      category: "analytics",
      icon: "gauge",
      size: "medium",
      minWidth: 3,
      maxWidth: 6,
      resizable: true,
      draggable: true,
      permissions: [],
      toolbarActions: [],
    },
  },

  [ENTERPRISE_WIDGET_TYPES.ACTION]: {
    component: EnterpriseActionWidget,
    metadata: {
      id: "action",
      title: "Action",
      category: "workflow",
      icon: "play",
      size: "medium",
      minWidth: 3,
      maxWidth: 6,
      resizable: false,
      draggable: true,
      permissions: [],
      toolbarActions: [],
    },
  },
};

export function resolveEnterpriseWidget(type) {
  return registry[type]?.component || null;
}

export function getWidgetMetadata(type) {
  return registry[type]?.metadata || null;
}

export function getAllWidgets() {
  return Object.entries(registry).map(([type, value]) => ({
    type,
    component: value.component,
    metadata: value.metadata,
  }));
}

export function getWidgetsByCategory(category) {
  return getAllWidgets().filter(
    (widget) => widget.metadata.category === category
  );
}

export const EnterpriseWidgetRegistry = registry;