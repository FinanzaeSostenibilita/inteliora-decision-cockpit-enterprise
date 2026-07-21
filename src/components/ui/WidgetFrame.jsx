import { memo, useMemo } from "react";

import EnterpriseSurface from "./EnterpriseSurface";
import Badge from "./Badge";
import Button from "./Button";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

const STATUS_TONE = {
  neutral: "neutral",
  info: "blue",
  success: "green",
  warning: "orange",
  danger: "red",
  ai: "purple",
};

function WidgetFrame({
  title,
  subtitle,
  eyebrow,
  icon,
  children,
  footer,
  status = "neutral",
  statusLabel,
  tone = "default",
  density = "standard",
  elevation = "medium",
  radius = "lg",
  ai = false,
  loading = false,
  interactive = false,
  selected = false,
  disabled = false,
  actions = null,
  toolbar = null,
  onRefresh,
  onExport,
  onExpand,
  className = "",
  contentClassName = "",
}) {
  const normalizedStatus = STATUS_TONE[status] ? status : "neutral";
  const resolvedTone = ai ? "purple" : tone;
  const resolvedVariant = ai ? "ai" : "widget";

  const defaultActions = useMemo(() => {
    const items = [];

    if (onRefresh) {
      items.push(
        <Button key="refresh" variant="ghost" size="sm" icon="refresh" onClick={onRefresh}>
          Aggiorna
        </Button>
      );
    }

    if (onExport) {
      items.push(
        <Button key="export" variant="ghost" size="sm" icon="export" onClick={onExport}>
          Export
        </Button>
      );
    }

    if (onExpand) {
      items.push(
        <Button key="expand" variant="ghost" size="sm" icon="external" onClick={onExpand}>
          Apri
        </Button>
      );
    }

    return items;
  }, [onRefresh, onExport, onExpand]);

  const widgetActions = (
    <div className="int-widget-frame__action-row">
      {statusLabel ? (
        <Badge
          tone={STATUS_TONE[normalizedStatus]}
          size="sm"
          variant="soft"
          dot={normalizedStatus !== "neutral"}
        >
          {statusLabel}
        </Badge>
      ) : null}

      {toolbar}

      {defaultActions}

      {actions}
    </div>
  );

  return (
    <EnterpriseSurface
      variant={resolvedVariant}
      tone={resolvedTone}
      density={density}
      elevation={elevation}
      radius={radius}
      interactive={interactive}
      selected={selected}
      disabled={disabled}
      loading={loading}
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      icon={icon}
      actions={widgetActions}
      footer={footer}
      className={cx(
        "int-widget-frame",
        `int-widget-frame--status-${normalizedStatus}`,
        ai ? "int-widget-frame--ai" : "",
        className
      )}
      headerClassName="int-widget-frame__header"
      contentClassName={cx("int-widget-frame__content", contentClassName)}
      footerClassName="int-widget-frame__footer"
      data-widget-status={normalizedStatus}
      data-widget-ai={ai ? "true" : "false"}
    >
      {children}
    </EnterpriseSurface>
  );
}

export default memo(WidgetFrame);
