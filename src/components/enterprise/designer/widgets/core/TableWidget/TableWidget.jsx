// TableWidget.jsx
import React, { memo, useMemo } from "react";
import styles from "./TableWidget.module.css";
import { useTableWidget } from "./useTableWidget";
import {
  formatCellValue,
  getConditionalClassName,
  getPinnedStyle,
  renderAggregationValue,
} from "./tableUtils";

/**
 * Inteliora® Enterprise Table Widget.
 * Production-ready data table component with sorting, filtering, grouping,
 * editing, selection, pagination, virtualization, persistence, runtime events,
 * clipboard support, export hooks and integration-engine compatibility.
 */
function TableWidget({
  id,
  widgetId,
  title = "Table",
  description,
  columns = [],
  rows = [],
  config = {},
  runtime,
  persistence,
  history,
  clipboard,
  integration,
  layout,
  onEvent,
  onChange,
  onDrillDown,
  onDrillThrough,
  onCrossFilter,
  onExport,
}) {
  const tableId = widgetId || id || "inteliora-table-widget";

  const table = useTableWidget({
    tableId,
    columns,
    rows,
    config,
    runtime,
    persistence,
    history,
    clipboard,
    integration,
    layout,
    onEvent,
    onChange,
    onDrillDown,
    onDrillThrough,
    onCrossFilter,
    onExport,
  });

  const {
    visibleColumns,
    visibleRows,
    selectedRows,
    selectedCell,
    editingCell,
    editingRow,
    groupState,
    aggregationState,
    paginationState,
    searchState,
    sortState,
    filterState,
    columnState,
    viewportState,
    tableRef,
    bodyRef,
    actions,
  } = table;

  const tableStyle = useMemo(
    () => ({
      "--table-row-height": `${viewportState.rowHeight}px`,
      "--table-header-height": `${viewportState.headerHeight}px`,
    }),
    [viewportState.rowHeight, viewportState.headerHeight]
  );

  return (
    <section
      ref={tableRef}
      className={styles.tableWidget}
      style={tableStyle}
      data-widget-id={tableId}
      role="region"
      aria-label={title}
    >
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{title}</h3>
          {description && <p className={styles.description}>{description}</p>}
        </div>

        <div className={styles.toolbar}>
          <input
            className={styles.searchInput}
            value={searchState.globalSearch}
            onChange={(event) => actions.setGlobalSearch(event.target.value)}
            placeholder="Search table"
            aria-label="Global table search"
          />

          <button className={styles.toolbarButton} onClick={actions.copySelection}>
            Copy
          </button>

          <button className={styles.toolbarButton} onClick={actions.exportVisibleData}>
            Export
          </button>

          <button className={styles.toolbarButton} onClick={actions.resetView}>
            Reset
          </button>
        </div>
      </header>

      <div className={styles.metaBar}>
        <span>{visibleRows.length} rows</span>
        <span>{visibleColumns.length} columns</span>
        <span>{selectedRows.size} selected</span>
        {sortState.length > 0 && <span>{sortState.length} sort rule(s)</span>}
        {filterState.length > 0 && <span>{filterState.length} filter rule(s)</span>}
      </div>

      <div className={styles.tableShell}>
        <div className={styles.tableViewport} ref={bodyRef} onScroll={actions.handleScroll}>
          <table className={styles.table} role="grid" aria-rowcount={visibleRows.length}>
            <thead className={styles.thead}>
              <tr>
                {config.selection !== false && (
                  <th className={styles.selectionHeader}>
                    <input
                      type="checkbox"
                      checked={selectedRows.size > 0 && selectedRows.size === visibleRows.length}
                      onChange={actions.toggleAllRows}
                      aria-label="Select all rows"
                    />
                  </th>
                )}

                {visibleColumns.map((column, columnIndex) => (
                  <th
                    key={column.key}
                    className={styles.th}
                    style={{
                      width: columnState.widths[column.key] || column.width || 160,
                      ...getPinnedStyle(column, columnState),
                    }}
                    draggable={column.reorderable !== false}
                    onDragStart={(event) => actions.startColumnDrag(event, column.key)}
                    onDragOver={actions.allowColumnDrop}
                    onDrop={(event) => actions.dropColumn(event, column.key)}
                    scope="col"
                  >
                    <div className={styles.columnHeader}>
                      <button
                        className={styles.sortButton}
                        onClick={(event) => actions.toggleSort(column.key, event.shiftKey)}
                        disabled={column.sortable === false}
                      >
                        {column.label || column.key}
                        <span className={styles.sortIndicator}>
                          {actions.getSortIndicator(column.key)}
                        </span>
                      </button>

                      <div className={styles.columnActions}>
                        <button onClick={() => actions.pinColumn(column.key, "left")}>Pin L</button>
                        <button onClick={() => actions.pinColumn(column.key, "right")}>Pin R</button>
                        <button onClick={() => actions.clearPin(column.key)}>Unpin</button>
                      </div>

                      <span
                        className={styles.resizeHandle}
                        onMouseDown={(event) => actions.startResize(event, column.key)}
                        role="separator"
                        aria-orientation="vertical"
                      />
                    </div>

                    {column.searchable !== false && (
                      <input
                        className={styles.columnSearch}
                        value={searchState.columnSearch[column.key] || ""}
                        onChange={(event) =>
                          actions.setColumnSearch(column.key, event.target.value)
                        }
                        placeholder="Search"
                        aria-label={`Search ${column.label || column.key}`}
                      />
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody
              className={styles.tbody}
              style={{
                transform: `translateY(${viewportState.offsetY}px)`,
              }}
            >
              {visibleRows.map((row, rowIndex) => {
                const rowKey = actions.getRowKey(row, rowIndex);
                const isSelected = selectedRows.has(rowKey);
                const isEditing = editingRow === rowKey;

                return (
                  <React.Fragment key={rowKey}>
                    {row.__group && (
                      <tr className={styles.groupRow}>
                        <td colSpan={visibleColumns.length + 1}>
                          <button onClick={() => actions.toggleGroup(row.groupKey)}>
                            {groupState.expandedGroups.has(row.groupKey) ? "−" : "+"}
                          </button>
                          <strong>{row.groupLabel}</strong>
                          <span>{row.childrenCount} rows</span>
                        </td>
                      </tr>
                    )}

                    {!row.__group && (
                      <tr
                        className={`${styles.tr} ${isSelected ? styles.selectedRow : ""}`}
                        aria-selected={isSelected}
                      >
                        {config.selection !== false && (
                          <td className={styles.selectionCell}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(event) =>
                                actions.toggleRowSelection(rowKey, event.shiftKey)
                              }
                              aria-label={`Select row ${rowIndex + 1}`}
                            />
                          </td>
                        )}

                        {visibleColumns.map((column, columnIndex) => {
                          const cellKey = `${rowKey}:${column.key}`;
                          const isCellSelected = selectedCell === cellKey;
                          const isCellEditing = editingCell === cellKey;
                          const value = row[column.key];
                          const validation = actions.validateCell(column, value, row);

                          return (
                            <td
                              key={column.key}
                              className={[
                                styles.td,
                                isCellSelected ? styles.selectedCell : "",
                                !validation.valid ? styles.invalidCell : "",
                                getConditionalClassName(column, value, row, styles),
                              ].join(" ")}
                              style={{
                                width: columnState.widths[column.key] || column.width || 160,
                                ...getPinnedStyle(column, columnState),
                              }}
                              onClick={() => actions.selectCell(rowKey, column.key)}
                              onDoubleClick={() => actions.startCellEdit(rowKey, column.key)}
                              role="gridcell"
                            >
                              {isCellEditing || isEditing ? (
                                <input
                                  className={styles.cellEditor}
                                  value={actions.getEditingValue(rowKey, column.key, value)}
                                  onChange={(event) =>
                                    actions.setEditingValue(
                                      rowKey,
                                      column.key,
                                      event.target.value
                                    )
                                  }
                                  onBlur={() => actions.commitCellEdit(rowKey, column.key)}
                                  onKeyDown={(event) =>
                                    actions.handleEditorKeyDown(event, rowKey, column.key)
                                  }
                                  autoFocus
                                />
                              ) : (
                                <CellRenderer
                                  column={column}
                                  value={value}
                                  row={row}
                                  rowKey={rowKey}
                                  actions={actions}
                                />
                              )}

                              {!validation.valid && (
                                <span className={styles.validationMessage}>
                                  {validation.message}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    )}

                    {actions.isMasterDetailOpen(rowKey) && (
                      <tr className={styles.detailRow}>
                        <td colSpan={visibleColumns.length + 1}>
                          <pre>{JSON.stringify(row, null, 2)}</pre>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>

            {aggregationState.enabled && (
              <tfoot className={styles.tfoot}>
                <tr>
                  {config.selection !== false && <td />}
                  {visibleColumns.map((column) => (
                    <td key={column.key}>
                      {renderAggregationValue(column, aggregationState.values[column.key])}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {paginationState.enabled && (
        <footer className={styles.pagination}>
          <button onClick={actions.previousPage} disabled={paginationState.page <= 1}>
            Previous
          </button>
          <span>
            Page {paginationState.page} / {paginationState.totalPages}
          </span>
          <button
            onClick={actions.nextPage}
            disabled={paginationState.page >= paginationState.totalPages}
          >
            Next
          </button>
        </footer>
      )}
    </section>
  );
}

function CellRenderer({ column, value, row, rowKey, actions }) {
  if (column.type === "badge") {
    return <span className={styles.badge}>{formatCellValue(value, column)}</span>;
  }

  if (column.type === "kpi") {
    return <strong className={styles.kpiCell}>{formatCellValue(value, column)}</strong>;
  }

  if (column.type === "sparkline" && Array.isArray(value)) {
    const points = value.join(",");
    return <span className={styles.sparkline} title={points}>{points}</span>;
  }

  if (column.type === "actions") {
    return (
      <div className={styles.actionCell}>
        <button onClick={() => actions.drillDown(row)}>Drill Down</button>
        <button onClick={() => actions.drillThrough(row)}>Drill Through</button>
        <button onClick={() => actions.toggleMasterDetail(rowKey)}>Detail</button>
      </div>
    );
  }

  return <span>{formatCellValue(value, column)}</span>;
}

export default memo(TableWidget);