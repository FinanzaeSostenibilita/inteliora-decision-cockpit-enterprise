// MapWidget.utils.js
import { defaultMapWidgetSchema } from "./MapWidget.schema";

export function normalizeMapSchema(schema = {}) {
  return {
    ...defaultMapWidgetSchema,
    ...schema,
    view: {
      ...defaultMapWidgetSchema.view,
      ...schema.view,
    },
    controls: {
      ...defaultMapWidgetSchema.controls,
      ...schema.controls,
    },
    legend: {
      ...defaultMapWidgetSchema.legend,
      ...schema.legend,
    },
    clipboard: {
      ...defaultMapWidgetSchema.clipboard,
      ...schema.clipboard,
    },
    export: {
      ...defaultMapWidgetSchema.export,
      ...schema.export,
    },
    labels: {
      ...defaultMapWidgetSchema.labels,
      ...schema.labels,
    },
  };
}

export function resolveInitialView(schema, markers) {
  if (schema.view?.bounds) {
    return schema.view;
  }

  const bounds = computeBounds(markers);

  return {
    ...schema.view,
    bounds,
  };
}

export function computeBounds(markers = []) {
  const validMarkers = markers.filter(
    marker =>
      Number.isFinite(marker?.coordinates?.lat) &&
      Number.isFinite(marker?.coordinates?.lng)
  );

  if (!validMarkers.length) return null;

  const latitudes = validMarkers.map(marker => marker.coordinates.lat);
  const longitudes = validMarkers.map(marker => marker.coordinates.lng);

  return {
    north: Math.max(...latitudes),
    south: Math.min(...latitudes),
    east: Math.max(...longitudes),
    west: Math.min(...longitudes),
  };
}

export function projectCoordinatesToCanvas(coordinates, bounds) {
  if (!bounds) {
    return { x: 50, y: 50 };
  }

  const lngRange = bounds.east - bounds.west || 1;
  const latRange = bounds.north - bounds.south || 1;

  return {
    x: ((coordinates.lng - bounds.west) / lngRange) * 100,
    y: 100 - ((coordinates.lat - bounds.south) / latRange) * 100,
  };
}

export function formatCoordinates(coordinates, locale = "it-IT") {
  const formatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 4,
    maximumFractionDigits: 6,
  });

  return `${formatter.format(coordinates.lat)}, ${formatter.format(
    coordinates.lng
  )}`;
}

export function createSnapshotPayload({ id, schema, view, layers, markers }) {
  return {
    type: "MapWidgetSnapshot",
    widgetId: id,
    schemaVersion: schema.version,
    generatedAt: new Date().toISOString(),
    mapType: schema.mapType,
    projection: schema.projection,
    view,
    layers,
    markers,
  };
}