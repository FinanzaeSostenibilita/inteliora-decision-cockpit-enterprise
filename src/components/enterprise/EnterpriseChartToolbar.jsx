import React from "react";

export default function EnterpriseChartToolbar({
  title = "Chart",
  subtitle = "",
  period = "",
  view = "",
  actions = [],
  filters = [],
  onFilterChange,
  className = "",
}) {
  return (
    <div className={`enterprise-chart-toolbar ${className}`.trim()}>
      <div className="enterprise-chart-toolbar__main">
        <div>
          <h3 className="enterprise-chart-toolbar__title">{title}</h3>

          {(subtitle || period || view) && (
            <div className="enterprise-chart-toolbar__meta">
              {subtitle && <span>{subtitle}</span>}
              {period && <span>{period}</span>}
              {view && <span>{view}</span>}
            </div>
          )}
        </div>
      </div>

      {(filters.length > 0 || actions.length > 0) && (
        <div className="enterprise-chart-toolbar__controls">
          {filters.length > 0 && (
            <div className="enterprise-chart-toolbar__filters">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  className={`enterprise-chart-toolbar__filter ${
                    filter.active ? "is-active" : ""
                  }`}
                  onClick={() => onFilterChange?.(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          )}

          {actions.length > 0 && (
            <div className="enterprise-chart-toolbar__actions">
              {actions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className="enterprise-chart-toolbar__action"
                  onClick={action.onClick}
                  disabled={action.disabled}
                  title={action.title || action.label}
                >
                  {action.icon && (
                    <span className="enterprise-chart-toolbar__action-icon">
                      {action.icon}
                    </span>
                  )}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}