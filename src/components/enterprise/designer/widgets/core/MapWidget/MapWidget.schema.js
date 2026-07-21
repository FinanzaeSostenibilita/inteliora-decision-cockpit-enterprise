// MapWidget.schema.js
export const MAP_WIDGET_SCHEMA_VERSION = "2.0.0";

export const defaultMapWidgetSchema = {
  version: MAP_WIDGET_SCHEMA_VERSION,
  title: "Enterprise Map",
  description: "",
  ariaLabel: "Enterprise interactive map",
  mapType: "interactive",
  projection: "EPSG:4326",
  loading: false,

  view: {
    center: { lat: 41.9028, lng: 12.4964 },
    zoom: 6,
    minZoom: 2,
    maxZoom: 18,
    bounds: null,
  },

  providers: {
    tile: "enterprise-tile-provider",
    satellite: "enterprise-satellite-provider",
    vector: "enterprise-vector-provider",
    wms: "enterprise-wms-provider",
  },

  controls: {
    zoom: true,
    pan: true,
    bounds: true,
    fitToData: true,
    fitZoom: 8,
  },

  layers: [],
  markers: [],
  markerGrouping: {
    enabled: true,
    strategy: "type",
  },

  legend: {
    enabled: true,
    items: [],
  },

  emptyState: {
    enabled: true,
  },

  clipboard: {
    copyCoordinates: true,
  },

  export: {
    enabled: true,
    format: "snapshot-json",
  },

  labels: {
    loading: "Caricamento mappa...",
    emptyTitle: "Nessun dato geografico disponibile",
    emptyDescription: "La mappa non contiene marker o layer visualizzabili.",
    errorTitle: "Errore mappa",
    fitToData: "Adatta ai dati",
    exportSnapshot: "Esporta snapshot",
    copyCoordinates: "Copia coordinate",
    coordinatesCopied: "Coordinate copiate",
    layers: "Layer",
  },
};