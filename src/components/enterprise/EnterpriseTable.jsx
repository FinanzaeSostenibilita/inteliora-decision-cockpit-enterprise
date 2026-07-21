import React from "react";
import EnterpriseEmptyState from "./EnterpriseEmptyState";
import EnterpriseLoadingState from "./EnterpriseLoadingState";

/**
 * EnterpriseTable
 *
 * Tabella Enterprise riutilizzabile.
 * Componente UX puro: riceve columns e rows già preparati dal chiamante.
 */
export default function EnterpriseTable({
  columns = [],
  rows = [],
  loading = false,
  emptyTitle = "Nessun dato disponibile",
  emptyDescription = "Non sono presenti righe da visualizzare.",
  getRowKey,
  onRowClick,
  compact = false,
  striped = false,
  bordered = false,
  className = "",
}) {
  const hasColumns = Array.isArray(columns) && columns.length > 0;
  const hasRows = Array.isArray(rows) && rows.length > 0;

  const resolveRowKey = (row, index) => {
    if (typeof getRowKey === "function") return getRowKey(row, index);
    return row?.id || row?.key || `enterprise-table-row-${index}`;
  };

  const renderCell = (column, row, rowIndex) => {
    if (typeof column.render === "function") {
      return column.render(row, rowIndex);
    }

    return row?.[column.key] ?? "—";
  };

  if (loading) {
    return (
      <EnterpriseLoadingState
        variant="table"
        title="Caricamento tabella"
        description="Stiamo recuperando le informazioni da visualizzare."
        rows={5}
        compact={compact}
      />
    );
  }

  if (!hasColumns || !hasRows) {
    return (
      <EnterpriseEmptyState
        title={emptyTitle}
        description={emptyDescription}
        compact={compact}
      />
    );
  }

  return (
    <div
      className={[
        "enterprise-table",
        compact ? "enterprise-table--compact" : "",
        striped ? "enterprise-table--striped" : "",
        bordered ? "enterprise-table--bordered" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="enterprise-table__scroll">
        <table className="enterprise-table__table">
          <thead className="enterprise-table__head">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={[
                    "enterprise-table__th",
                    column.align ? `enterprise-table__cell--${column.align}` : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={column.width ? { width: column.width } : undefined}
                  scope="col"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="enterprise-table__body">
            {rows.map((row, rowIndex) => {
              const clickable = typeof onRowClick === "function";

              return (
                <tr
                  key={resolveRowKey(row, rowIndex)}
                  className={[
                    "enterprise-table__tr",
                    clickable ? "enterprise-table__tr--clickable" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={clickable ? () => onRowClick(row, rowIndex) : undefined}
                >
                  {columns.map((column) => (
                    <td
                      key={`${resolveRowKey(row, rowIndex)}-${column.key}`}
                      className={[
                        "enterprise-table__td",
                        column.align
                          ? `enterprise-table__cell--${column.align}`
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {renderCell(column, row, rowIndex)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}