import React from "react";
import EnterpriseWidgetRenderer from "./EnterpriseWidgetRenderer";
import { sortEnterpriseWidgets } from "../layout/EnterpriseDashboardLayout";
import "./EnterpriseDashboard.css";

const normalizeWidgets = (widgets = []) => {
  if (!Array.isArray(widgets)) return [];

  return widgets
    .filter(Boolean)
    .filter((widget) => widget.id && widget.type)
    .map((widget, index) => ({
      order: index,
      size: "medium",
      visible: true,
      permissions: [],
      toolbarActions: [],
      ...widget,
    }));
};

const getWidgetClassName = (widget) => {
  const size = widget.size || "medium";
  const span = widget.layout?.span || size;

  return [
    "enterprise-dashboard-widget",
    `enterprise-dashboard-widget--${span}`,
    widget.className || "",
  ]
    .filter(Boolean)
    .join(" ");
};

export default function EnterpriseDashboardEngine({
  widgets = [],
  context = {},
  permissions = [],
  onWidgetAction,
}) {
  const normalizedWidgets = sortEnterpriseWidgets(normalizeWidgets(widgets));

  const visibleWidgets = normalizedWidgets.filter((widget) => {
    if (widget.visible === false) return false;

    if (!widget.permissions || widget.permissions.length === 0) {
      return true;
    }

    return widget.permissions.some((permission) =>
      permissions.includes(permission)
    );
  });

  return (
    <section className="enterprise-dashboard-engine">
      <div className="enterprise-dashboard-grid">
        {visibleWidgets.map((widget) => (
          <div
  key={widget.id}
  className={getWidgetClassName(widget)}
  data-widget-id={widget.id}
  data-widget-type={widget.type}
  data-draggable={widget.layout?.draggable === true}
  data-resizable={widget.layout?.resizable === true}
  data-layout-policy={widget.layout?.policy || "flexible"}
>
            <EnterpriseWidgetRenderer
              widget={widget}
              context={context}
              onAction={onWidgetAction}
            />
          </div>
        ))}
      </div>
    </section>
  );
}