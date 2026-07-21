// KPIWidget.jsx

import React from "react";
import styles from "./KPIWidget.module.css";

import { useKPIWidget } from "./useKPIWidget";
import { KPIWidgetHeader } from "./KPIWidgetHeader";
import { KPIWidgetBody } from "./KPIWidgetBody";
import { KPIWidgetTrend } from "./KPIWidgetTrend";
import { KPIWidgetStatus } from "./KPIWidgetStatus";
import { KPIWidgetSkeleton } from "./KPIWidgetSkeleton";
import { KPIWidgetErrorBoundary } from "./KPIWidgetErrorBoundary";
import { KPI_WIDGET_SIZE, KPI_WIDGET_VARIANT } from "./KPIWidget.constants";

export function KPIWidget(props) {
  return (
    <KPIWidgetErrorBoundary widgetId={props?.id}>
      <KPIWidgetContent {...props} />
    </KPIWidgetErrorBoundary>
  );
}

function KPIWidgetContent({
  id,
  title,
  subtitle,
  value,
  previousValue,
  targetValue,
  unit,
  formatter,
  trend,
  status,
  variant = KPI_WIDGET_VARIANT.DEFAULT,
  size = KPI_WIDGET_SIZE.MEDIUM,
  loading = false,
  disabled = false,
  locked = false,
  selected = false,
  interactive = true,
  metadata = {},
  thresholds = {},
  actions = [],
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
  className = "",
  style,
}) {
  const widget = useKPIWidget({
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
  });

  if (loading) {
    return <KPIWidgetSkeleton size={size} className={className} style={style} />;
  }

  return (
    <section
      id={id}
      className={[
        styles.widget,
        styles[`variant_${variant}`],
        styles[`size_${size}`],
        selected ? styles.selected : "",
        disabled ? styles.disabled : "",
        locked ? styles.locked : "",
        interactive ? styles.interactive : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="group"
      aria-label={title || "KPI Widget"}
      data-widget-type="kpi"
      data-widget-id={id}
      data-status={widget.computedStatus}
      onClick={interactive && !disabled ? widget.handleSelect : undefined}
    >
      <KPIWidgetHeader
        title={title}
        subtitle={subtitle}
        actions={actions}
        locked={locked}
        disabled={disabled}
        onAction={widget.handleAction}
        onRefresh={widget.handleRefresh}
      />

      <KPIWidgetBody
        value={widget.formattedValue}
        rawValue={value}
        unit={unit}
        progress={widget.progress}
        targetValue={targetValue}
        formattedTargetValue={widget.formattedTargetValue}
      />

      <footer className={styles.footer}>
        <KPIWidgetTrend
          trend={widget.computedTrend}
          delta={widget.delta}
          deltaPercentage={widget.deltaPercentage}
        />

        <KPIWidgetStatus
          status={widget.computedStatus}
          label={widget.statusLabel}
        />
      </footer>
    </section>
  );
}

export default KPIWidget;