// MapWidget.bindings.js
export function bindMapData(schema, data, runtime) {
  const sourceKey = schema.dataSource || "default";

  return {
    ...data,
    sourceKey,
    runtimeContext: runtime?.context || {},
  };
}

export function bindRuntimeMarkers(schema, runtime) {
  const runtimeBindings = schema.runtimeBindings || [];

  return runtimeBindings.flatMap(binding => {
    const value = runtime?.[binding.source];

    if (!Array.isArray(value)) return [];

    return value.map((item, index) => ({
      id: `runtime-${binding.source}-${index}`,
      type: binding.type || "runtime",
      label: item[binding.labelField] || item.name || "Runtime marker",
      coordinates: {
        lat: Number(item[binding.latField || "lat"]),
        lng: Number(item[binding.lngField || "lng"]),
      },
      status: item.status,
      payload: item,
    }));
  });
}

export function bindKpiMarkers(schema, kpis) {
  const kpiBindings = schema.kpiBindings || [];

  return kpiBindings
    .map(binding => {
      const kpi = kpis?.[binding.kpiId];

      if (!kpi || !kpi.coordinates) return null;

      return {
        id: `kpi-${binding.kpiId}`,
        type: binding.type || "kpi",
        label: binding.label || kpi.label || binding.kpiId,
        description: kpi.description || "",
        coordinates: kpi.coordinates,
        status: kpi.status,
        badge: kpi.value,
        payload: kpi,
      };
    })
    .filter(Boolean);
}