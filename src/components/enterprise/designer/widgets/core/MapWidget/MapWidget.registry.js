// MapWidget.registry.js
import MapWidget from "./MapWidget";
import { defaultMapWidgetSchema } from "./MapWidget.schema";

export const MapWidgetRegistryEntry = {
  type: "MapWidget",
  family: "core",
  label: "Map Widget",
  description:
    "Enterprise geographic widget for static, interactive, vector, tile, satellite, heat, cluster, risk, ESG, credit and financial maps.",
  component: MapWidget,
  schema: defaultMapWidgetSchema,
  capabilities: [
    "static-maps",
    "interactive-maps",
    "vector-maps",
    "tile-maps",
    "satellite-maps",
    "heat-maps",
    "cluster-maps",
    "geojson",
    "wms",
    "marker-management",
    "layer-management",
    "runtime-binding",
    "kpi-binding",
    "data-binding",
    "snapshot-export",
    "clipboard",
    "history",
    "persistence",
    "accessibility",
  ],
  engines: [
    "RuntimeEngine",
    "PersistenceEngine",
    "IntegrationEngine",
    "LayoutEngine",
    "HistoryEngine",
    "ClipboardEngine",
  ],
};

export default MapWidgetRegistryEntry;