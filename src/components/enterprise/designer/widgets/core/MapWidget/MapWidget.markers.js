// MapWidget.markers.js
import { MARKER_STATUS } from "./MapWidget.types";
import { computeBounds, projectCoordinatesToCanvas } from "./MapWidget.utils";

export function resolveMarkerCollection(schema, data) {
  const rawMarkers = [
    ...(schema.markers || []),
    ...(Array.isArray(data?.markers) ? data.markers : []),
  ];

  const bounds = computeBounds(rawMarkers);

  return rawMarkers
    .filter(marker => marker?.coordinates)
    .map((marker, index) => {
      const coordinates = {
        lat: Number(marker.coordinates.lat),
        lng: Number(marker.coordinates.lng),
      };

      return {
        id: marker.id || `marker-${index}`,
        type: marker.type || "default",
        label: marker.label || marker.name || `Marker ${index + 1}`,
        description: marker.description || "",
        coordinates,
        position: projectCoordinatesToCanvas(coordinates, bounds),
        status: marker.status || MARKER_STATUS.DEFAULT,
        tooltip: marker.tooltip || marker.label || marker.name || "",
        ariaLabel:
          marker.ariaLabel ||
          `Marker ${marker.label || marker.name || index + 1}`,
        badge: marker.badge || null,
        icon: marker.icon || null,
        payload: marker.payload || marker,
      };
    });
}

export function groupMarkers(markers = [], grouping = {}) {
  if (!grouping.enabled) {
    return [{ id: "all", markers }];
  }

  const key = grouping.strategy || "type";
  const groups = markers.reduce((acc, marker) => {
    const groupId = marker[key] || "default";
    acc[groupId] = acc[groupId] || [];
    acc[groupId].push(marker);
    return acc;
  }, {});

  return Object.entries(groups).map(([id, groupedMarkers]) => ({
    id,
    markers: groupedMarkers,
  }));
}

export function getMarkerStatusClass(marker, styles) {
  if (marker.status === MARKER_STATUS.RISK) return styles.statusRisk;
  if (marker.status === MARKER_STATUS.WARNING) return styles.statusWarning;
  if (marker.status === MARKER_STATUS.SUCCESS) return styles.statusSuccess;
  return "";
}