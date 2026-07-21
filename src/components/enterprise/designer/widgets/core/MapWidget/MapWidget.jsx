// MapWidget.jsx
import React, { useMemo, useState, useCallback, useEffect, useRef } from "react";
import styles from "./MapWidget.module.css";
import {
  normalizeMapSchema,
  resolveInitialView,
  computeBounds,
  formatCoordinates,
  createSnapshotPayload,
} from "./MapWidget.utils";
import {
  resolveMarkerCollection,
  groupMarkers,
  getMarkerStatusClass,
} from "./MapWidget.markers";
import {
  resolveLayerCollection,
  getVisibleLayers,
  toggleLayerVisibility,
} from "./MapWidget.layers";
import {
  bindMapData,
  bindRuntimeMarkers,
  bindKpiMarkers,
} from "./MapWidget.bindings";

export default function MapWidget({
  id,
  schema = {},
  data = {},
  runtime = {},
  kpis = {},
  locale = "it-IT",
  readonly = false,
  disabled = false,
  selected = false,
  engines = {},
  onEvent,
}) {
  const containerRef = useRef(null);

  const normalizedSchema = useMemo(
    () => normalizeMapSchema(schema),
    [schema]
  );

  const boundData = useMemo(
    () => bindMapData(normalizedSchema, data, runtime),
    [normalizedSchema, data, runtime]
  );

  const markers = useMemo(() => {
    const baseMarkers = resolveMarkerCollection(normalizedSchema, boundData);
    const runtimeMarkers = bindRuntimeMarkers(normalizedSchema, runtime);
    const kpiMarkers = bindKpiMarkers(normalizedSchema, kpis);
    return [...baseMarkers, ...runtimeMarkers, ...kpiMarkers];
  }, [normalizedSchema, boundData, runtime, kpis]);

  const [view, setView] = useState(() =>
    resolveInitialView(normalizedSchema, markers)
  );

  const [layers, setLayers] = useState(() =>
    resolveLayerCollection(normalizedSchema)
  );

  const [activeMarkerId, setActiveMarkerId] = useState(null);
  const [hoverMarkerId, setHoverMarkerId] = useState(null);
  const [copiedCoordinates, setCopiedCoordinates] = useState(null);
  const [error, setError] = useState(null);

  const visibleLayers = useMemo(() => getVisibleLayers(layers), [layers]);

  const markerGroups = useMemo(
    () => groupMarkers(markers, normalizedSchema.markerGrouping),
    [markers, normalizedSchema.markerGrouping]
  );

  const bounds = useMemo(() => computeBounds(markers), [markers]);

  useEffect(() => {
    engines?.persistence?.saveWidgetState?.(id, {
      view,
      layers,
      activeMarkerId,
    });
  }, [id, view, layers, activeMarkerId, engines]);

  const emit = useCallback(
    (type, payload = {}) => {
      const event = {
        widgetId: id,
        widgetType: "MapWidget",
        type,
        timestamp: new Date().toISOString(),
        payload,
      };

      onEvent?.(event);
      engines?.runtime?.dispatch?.(event);
      engines?.history?.record?.(event);
    },
    [id, onEvent, engines]
  );

  const handleMarkerSelect = useCallback(
    marker => {
      if (disabled || readonly) return;

      setActiveMarkerId(marker.id);

      emit("map.marker.select", {
        markerId: marker.id,
        coordinates: marker.coordinates,
        payload: marker.payload,
      });
    },
    [disabled, readonly, emit]
  );

  const handleLayerToggle = useCallback(
    layerId => {
      if (disabled || readonly) return;

      setLayers(current => {
        const next = toggleLayerVisibility(current, layerId);

        emit("map.layer.toggle", {
          layerId,
          visible: next.find(layer => layer.id === layerId)?.visible,
        });

        return next;
      });
    },
    [disabled, readonly, emit]
  );

  const handleFitToData = useCallback(() => {
    if (!bounds) return;

    setView(current => ({
      ...current,
      bounds,
      zoom: normalizedSchema.controls.fitZoom,
    }));

    emit("map.fitToData", { bounds });
  }, [bounds, normalizedSchema, emit]);

  const handleCopyCoordinates = useCallback(
    marker => {
      const formatted = formatCoordinates(marker.coordinates, locale);
      navigator.clipboard?.writeText(formatted);
      setCopiedCoordinates(formatted);

      engines?.clipboard?.write?.({
        type: "coordinates",
        value: formatted,
        widgetId: id,
      });

      emit("map.coordinates.copy", {
        markerId: marker.id,
        coordinates: marker.coordinates,
      });
    },
    [locale, engines, id, emit]
  );

  const handleExportSnapshot = useCallback(() => {
    try {
      const snapshot = createSnapshotPayload({
        id,
        schema: normalizedSchema,
        view,
        layers: visibleLayers,
        markers,
      });

      engines?.integration?.export?.(snapshot);
      emit("map.snapshot.export", snapshot);
    } catch (snapshotError) {
      setError(snapshotError.message);
      emit("map.error", { message: snapshotError.message });
    }
  }, [id, normalizedSchema, view, visibleLayers, markers, engines, emit]);

  if (error) {
    return (
      <section className={styles.errorState} role="alert">
        <strong>{normalizedSchema.labels.errorTitle}</strong>
        <span>{error}</span>
      </section>
    );
  }

  if (normalizedSchema.loading) {
    return (
      <section className={styles.loadingState} aria-busy="true">
        {normalizedSchema.labels.loading}
      </section>
    );
  }

  if (!markers.length && normalizedSchema.emptyState.enabled) {
    return (
      <section className={styles.emptyState}>
        <strong>{normalizedSchema.labels.emptyTitle}</strong>
        <span>{normalizedSchema.labels.emptyDescription}</span>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      className={[
        styles.mapWidget,
        selected ? styles.selected : "",
        disabled ? styles.disabled : "",
        readonly ? styles.readonly : "",
      ].join(" ")}
      data-widget-id={id}
      data-map-type={normalizedSchema.mapType}
      aria-label={normalizedSchema.ariaLabel}
    >
      <header className={styles.header}>
        <div>
          <h3>{normalizedSchema.title}</h3>
          {normalizedSchema.description && (
            <p>{normalizedSchema.description}</p>
          )}
        </div>

        <div className={styles.actions}>
          {normalizedSchema.controls.fitToData && (
            <button type="button" onClick={handleFitToData}>
              {normalizedSchema.labels.fitToData}
            </button>
          )}

          {normalizedSchema.export.enabled && (
            <button type="button" onClick={handleExportSnapshot}>
              {normalizedSchema.labels.exportSnapshot}
            </button>
          )}
        </div>
      </header>

      <div className={styles.body}>
        {normalizedSchema.legend.enabled && (
          <aside className={styles.legend}>
            <strong>{normalizedSchema.labels.layers}</strong>

            {layers.map(layer => (
              <label key={layer.id} className={styles.layerToggle}>
                <input
                  type="checkbox"
                  checked={layer.visible}
                  disabled={disabled || readonly || !layer.toggleable}
                  onChange={() => handleLayerToggle(layer.id)}
                />
                <span>{layer.label}</span>
              </label>
            ))}

            {normalizedSchema.legend.items.map(item => (
              <div key={item.id} className={styles.legendItem}>
                <span className={styles.legendBadge} />
                <span>{item.label}</span>
              </div>
            ))}
          </aside>
        )}

        <main className={styles.mapCanvas}>
          <div className={styles.mapSurface}>
            {visibleLayers.map(layer => (
              <div
                key={layer.id}
                className={styles.layer}
                data-layer-type={layer.type}
                data-layer-provider={layer.provider}
                style={{ zIndex: layer.zIndex }}
              >
                {layer.label}
              </div>
            ))}

            {markerGroups.map(group => (
              <div key={group.id} className={styles.markerGroup}>
                {group.markers.map(marker => (
                  <button
                    key={marker.id}
                    type="button"
                    className={[
                      styles.marker,
                      getMarkerStatusClass(marker, styles),
                      activeMarkerId === marker.id ? styles.markerActive : "",
                      hoverMarkerId === marker.id ? styles.markerHover : "",
                    ].join(" ")}
                    style={{
                      left: `${marker.position.x}%`,
                      top: `${marker.position.y}%`,
                    }}
                    disabled={disabled}
                    title={marker.tooltip}
                    aria-label={marker.ariaLabel}
                    onMouseEnter={() => setHoverMarkerId(marker.id)}
                    onMouseLeave={() => setHoverMarkerId(null)}
                    onClick={() => handleMarkerSelect(marker)}
                  >
                    <span className={styles.markerIcon}>
                      {marker.icon || "●"}
                    </span>

                    {marker.badge && (
                      <span className={styles.markerBadge}>
                        {marker.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ))}

            {activeMarkerId && (
              <div className={styles.popup}>
                {markers
                  .filter(marker => marker.id === activeMarkerId)
                  .map(marker => (
                    <article key={marker.id}>
                      <strong>{marker.label}</strong>
                      <span>{marker.description}</span>
                      <small>
                        {formatCoordinates(marker.coordinates, locale)}
                      </small>

                      {normalizedSchema.clipboard.copyCoordinates && (
                        <button
                          type="button"
                          onClick={() => handleCopyCoordinates(marker)}
                        >
                          {normalizedSchema.labels.copyCoordinates}
                        </button>
                      )}
                    </article>
                  ))}
              </div>
            )}

            {copiedCoordinates && (
              <div className={styles.toast}>
                {normalizedSchema.labels.coordinatesCopied}:{" "}
                {copiedCoordinates}
              </div>
            )}
          </div>
        </main>
      </div>
    </section>
  );
}