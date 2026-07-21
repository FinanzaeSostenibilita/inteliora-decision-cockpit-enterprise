// useKPIWidget.js

import { useCallback, useMemo } from "react";
import {
  calculateDelta,
  calculateDeltaPercentage,
  calculateProgress,
  formatKPIValue,
  resolveKPIStatus,
  resolveKPITrend,
  resolveStatusLabel,
} from "./KPIWidget.utils";

export function useKPIWidget({
  id,
  value,
  previousValue,
  targetValue,
  unit,
  formatter,
  trend,
  status,
  thresholds,
  metadata,
  runtimeContext,
  persistenceContext,
  integrationContext,
  layoutContext,
  historyContext,
  clipboardContext,
  onSelect,
  onAction,
  onRefresh,
  onError,
}) {
  const delta = useMemo(
    () => calculateDelta(value, previousValue),
    [value, previousValue],
  );

  const deltaPercentage = useMemo(
    () => calculateDeltaPercentage(value, previousValue),
    [value, previousValue],
  );

  const progress = useMemo(
    () => calculateProgress(value, targetValue),
    [value, targetValue],
  );

  const computedTrend = useMemo(
    () => trend || resolveKPITrend(delta),
    [trend, delta],
  );

  const computedStatus = useMemo(
    () => status || resolveKPIStatus(value, thresholds),
    [status, value, thresholds],
  );

  const formattedValue = useMemo(
    () => formatKPIValue(value, { unit, formatter }),
    [value, unit, formatter],
  );

  const formattedTargetValue = useMemo(
    () => formatKPIValue(targetValue, { unit, formatter }),
    [targetValue, unit, formatter],
  );

  const statusLabel = useMemo(
    () => resolveStatusLabel(computedStatus),
    [computedStatus],
  );

  const emitRuntimeEvent = useCallback(
    (eventName, payload = {}) => {
      runtimeContext?.events?.emit?.(eventName, {
        widgetId: id,
        widgetType: "KPIWidget",
        timestamp: new Date().toISOString(),
        metadata,
        ...payload,
      });
    },
    [runtimeContext, id, metadata],
  );

  const handleSelect = useCallback(() => {
    emitRuntimeEvent("widget:kpi:select", { value });
    historyContext?.record?.({
      type: "WIDGET_SELECT",
      widgetId: id,
      widgetType: "KPIWidget",
    });
    onSelect?.({ id, value, metadata });
  }, [emitRuntimeEvent, historyContext, id, value, metadata, onSelect]);

  const handleAction = useCallback(
    (action) => {
      emitRuntimeEvent("widget:kpi:action", { actionId: action.id });
      onAction?.({ id, action, value, metadata });
    },
    [emitRuntimeEvent, id, value, metadata, onAction],
  );

  const handleRefresh = useCallback(async () => {
    try {
      emitRuntimeEvent("widget:kpi:refresh:start");

      const result = await onRefresh?.({
        id,
        integrationContext,
        persistenceContext,
        layoutContext,
        clipboardContext,
      });

      emitRuntimeEvent("widget:kpi:refresh:success");

      return result;
    } catch (error) {
      emitRuntimeEvent("widget:kpi:refresh:error", {
        message: error?.message,
      });

      onError?.({
        id,
        error,
        phase: "refresh",
      });

      return null;
    }
  }, [
    emitRuntimeEvent,
    id,
    integrationContext,
    persistenceContext,
    layoutContext,
    clipboardContext,
    onRefresh,
    onError,
  ]);

  return {
    delta,
    deltaPercentage,
    progress,
    computedTrend,
    computedStatus,
    formattedValue,
    formattedTargetValue,
    statusLabel,
    handleSelect,
    handleAction,
    handleRefresh,
  };
}