// MapWidget.types.js
export const MAP_TYPES = Object.freeze({
  STATIC: "static",
  INTERACTIVE: "interactive",
  VECTOR: "vector",
  TILE: "tile",
  SATELLITE: "satellite",
  HEAT: "heat",
  CLUSTER: "cluster",
});

export const MAP_LAYER_TYPES = Object.freeze({
  BASE: "base",
  TILE: "tile",
  VECTOR: "vector",
  SATELLITE: "satellite",
  WMS: "wms",
  GEOJSON: "geojson",
  OVERLAY: "overlay",
  HEAT: "heat",
});

export const MAP_MARKER_TYPES = Object.freeze({
  SUPPLIER: "supplier",
  CUSTOMER: "customer",
  BRANCH: "branch",
  SALES_TERRITORY: "sales-territory",
  RISK: "risk",
  CREDIT: "credit",
  ESG: "esg",
  FINANCIAL: "financial",
  INDUSTRY: "industry",
});

export const MARKER_STATUS = Object.freeze({
  DEFAULT: "default",
  SUCCESS: "success",
  WARNING: "warning",
  RISK: "risk",
});