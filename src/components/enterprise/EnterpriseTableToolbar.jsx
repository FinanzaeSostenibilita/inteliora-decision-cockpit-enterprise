import React from "react";

/**
 * EnterpriseTableToolbar
 *
 * Toolbar UX controllata per tabelle Enterprise.
 * Non filtra dati internamente: espone solo eventi al componente chiamante.
 */
export default function EnterpriseTableToolbar({
  searchValue = "",
  searchPlaceholder = "Cerca nella tabella...",
  onSearchChange,
  filters = [],
  activeFilter,
  onFilterChange,
  density = "normal",
  onDensityChange,
  onReset,
  actions,
  compact = false,
  className = "",
}) {
  const hasFilters = Array.isArray(filters) && filters.length > 0;
  const hasDensityControl = typeof onDensityChange === "function";
  const hasReset = typeof onReset === "function";

  return (
    <div
      className={[
        "enterprise-table-toolbar",
        compact ? "enterprise-table-toolbar--compact" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="enterprise-table-toolbar__left">
        {typeof onSearchChange === "function" && (
          <div className="enterprise-table-toolbar__search">
            <span
              className="enterprise-table-toolbar__search-icon"
              aria-hidden="true"
            >
              ⌕
            </span>

            <input
              type="search"
              className="enterprise-table-toolbar__search-input"
              value={searchValue}
              placeholder={searchPlaceholder}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </div>
        )}

        {hasFilters && (
          <div className="enterprise-table-toolbar__filters">
            {filters.map((filter) => {
              const isActive = activeFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  className={[
                    "enterprise-table-toolbar__filter",
                    isActive ? "enterprise-table-toolbar__filter--active" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() =>
                    typeof onFilterChange === "function" &&
                    onFilterChange(filter.value)
                  }
                >
                  {filter.label}

                  {filter.count !== undefined && (
                    <span className="enterprise-table-toolbar__filter-count">
                      {filter.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="enterprise-table-toolbar__right">
        {hasDensityControl && (
          <div
            className="enterprise-table-toolbar__density"
            aria-label="Densità tabella"
          >
            <button
              type="button"
              className={[
                "enterprise-table-toolbar__density-button",
                density === "normal"
                  ? "enterprise-table-toolbar__density-button--active"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onDensityChange("normal")}
            >
              Normale
            </button>

            <button
              type="button"
              className={[
                "enterprise-table-toolbar__density-button",
                density === "compact"
                  ? "enterprise-table-toolbar__density-button--active"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onDensityChange("compact")}
            >
              Compatta
            </button>
          </div>
        )}

        {hasReset && (
          <button
            type="button"
            className="enterprise-table-toolbar__reset"
            onClick={onReset}
          >
            Reset
          </button>
        )}

        {actions && (
          <div className="enterprise-table-toolbar__actions">{actions}</div>
        )}
      </div>
    </div>
  );
}