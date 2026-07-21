import { resolveEnterpriseWidget } from "./EnterpriseWidgetRegistry";
import EnterpriseEmptyState from "../EnterpriseEmptyState";

export default function EnterpriseWidgetRenderer({
  widget,
  className = "",
}) {
  if (!widget || !widget.type) {
    return <EnterpriseEmptyState />;
  }

  const WidgetComponent = resolveEnterpriseWidget(widget.type);

  if (!WidgetComponent) {
    return <EnterpriseEmptyState />;
  }

  const {
    type,
    id,
    props = {},
    layout,
    className: widgetClassName = "",
  } = widget;

  return (
    <div
      className={`enterprise-widget-renderer ${className} ${widgetClassName}`}
      data-widget-id={id}
      data-widget-type={type}
      data-widget-layout={layout ? JSON.stringify(layout) : undefined}
    >
      <WidgetComponent {...props} />
    </div>
  );
}