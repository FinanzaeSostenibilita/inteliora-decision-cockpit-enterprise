// useTableWidget.js
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  aggregateRows,
  applyColumnSearch,
  applyFilters,
  applyGlobalSearch,
  buildGroupedRows,
  buildPivotRows,
  buildTreeRows,
  compareValues,
  normalizeColumns,
  normalizeRows,
  paginateRows,
  reorderArray,
  validateValue,
} from "./tableUtils";

/**
 * Enterprise state engine for Inteliora® TableWidget.
 */
export function useTableWidget({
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
}) {
  const tableRef = useRef(null);
  const bodyRef = useRef(null);

  const persistedState = persistence?.loadWidgetState?.(tableId) || {};

  const [sortState, setSortState] = useState(persistedState.sortState || []);
  const [filterState, setFilterState] = useState(persistedState.filterState || []);
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [selectedCell, setSelectedCell] = useState(null);
  const [editingCell, setEditingCell] = useState(null);
  const [editingRow, setEditingRow] = useState(null);
  const [editingValues, setEditingValues] = useState({});
  const [masterDetailRows, setMasterDetailRows] = useState(new Set());

  const [searchState, setSearchState] = useState({
    globalSearch: persistedState.globalSearch || "",
    columnSearch: persistedState.columnSearch || {},
  });

  const [columnState, setColumnState] = useState({
    order: persistedState.columnOrder || columns.map((column) => column.key || column.field),
    widths: persistedState.columnWidths || {},
    pinnedLeft: persistedState.pinnedLeft || [],
    pinnedRight: persistedState.pinnedRight || [],
  });

  const [groupState, setGroupState] = useState({
    groupBy: config.groupBy || [],
    expandedGroups: new Set(persistedState.expandedGroups || []),
  });

  const [paginationState, setPaginationState] = useState({
    enabled: config.pagination !== false,
    page: persistedState.page || 1,
    pageSize: config.pageSize || 50,
    totalPages: 1,
  });

  const [viewportState, setViewportState] = useState({
    rowHeight: config.rowHeight || 42,
    headerHeight: config.headerHeight || 64,
    offsetY: 0,
    startIndex: 0,
    endIndex: config.pageSize || 50,
  });

  const normalizedColumns = useMemo(
    () => normalizeColumns(columns, columnState.order),
    [columns, columnState.order]
  );

  const normalizedRows = useMemo(() => normalizeRows(rows, config.rowKey), [rows, config.rowKey]);

  const processedRows = useMemo(() => {
    let output = normalizedRows;

    output = applyGlobalSearch(output, normalizedColumns, searchState.globalSearch);
    output = applyColumnSearch(output, searchState.columnSearch);
    output = applyFilters(output, filterState);

    if (sortState.length > 0) {
      output = [...output].sort((a, b) => {
        for (const sort of sortState) {
          const result = compareValues(a[sort.key], b[sort.key], sort.direction);
          if (result !== 0) return result;
        }
        return 0;
      });
    }

    if (config.treeData) {
      output = buildTreeRows(output, config.treeParentKey, config.treeIdKey);
    }

    if (config.groupBy?.length) {
      output = buildGroupedRows(output, config.groupBy, groupState.expandedGroups);
    }

    if (config.pivotMode) {
      output = buildPivotRows(output, config.pivot);
    }

    return output;
  }, [
    normalizedRows,
    normalizedColumns,
    searchState,
    filterState,
    sortState,
    config.treeData,
    config.treeParentKey,
    config.treeIdKey,
    config.groupBy,
    config.pivotMode,
    config.pivot,
    groupState.expandedGroups,
  ]);

  const paginatedRows = useMemo(() => {
    if (!paginationState.enabled) return processedRows;
    return paginateRows(processedRows, paginationState.page, paginationState.pageSize);
  }, [processedRows, paginationState]);

  const visibleRows = useMemo(() => {
    if (!config.virtualizedRows) return paginatedRows;
    return paginatedRows.slice(viewportState.startIndex, viewportState.endIndex);
  }, [paginatedRows, config.virtualizedRows, viewportState.startIndex, viewportState.endIndex]);

  const visibleColumns = useMemo(() => {
    const filtered = normalizedColumns.filter((column) => column.hidden !== true);
    if (!config.virtualizedColumns) return filtered;
    return filtered;
  }, [normalizedColumns, config.virtualizedColumns]);

  const aggregationState = useMemo(
    () => ({
      enabled: Boolean(config.aggregations),
      values: aggregateRows(processedRows, visibleColumns, config.aggregations),
    }),
    [processedRows, visibleColumns, config.aggregations]
  );

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(processedRows.length / paginationState.pageSize));
    setPaginationState((current) => ({
      ...current,
      totalPages,
      page: Math.min(current.page, totalPages),
    }));
  }, [processedRows.length, paginationState.pageSize]);

  useEffect(() => {
    const state = {
      sortState,
      filterState,
      globalSearch: searchState.globalSearch,
      columnSearch: searchState.columnSearch,
      columnOrder: columnState.order,
      columnWidths: columnState.widths,
      pinnedLeft: columnState.pinnedLeft,
      pinnedRight: columnState.pinnedRight,
      page: paginationState.page,
      expandedGroups: [...groupState.expandedGroups],
    };

    persistence?.saveWidgetState?.(tableId, state);
  }, [
    tableId,
    sortState,
    filterState,
    searchState,
    columnState,
    paginationState.page,
    groupState.expandedGroups,
    persistence,
  ]);

  useEffect(() => {
    runtime?.registerWidget?.(tableId, {
      type: "TableWidget",
      capabilities: [
        "sorting",
        "filtering",
        "editing",
        "selection",
        "pagination",
        "virtualization",
        "export",
        "drillDown",
        "crossFiltering",
      ],
    });

    return () => runtime?.unregisterWidget?.(tableId);
  }, [runtime, tableId]);

  const emit = useCallback(
    (type, payload = {}) => {
      const event = {
        widgetId: tableId,
        type,
        payload,
        timestamp: new Date().toISOString(),
      };

      runtime?.emit?.(event);
      onEvent?.(event);
    },
    [runtime, onEvent, tableId]
  );

  const actions = {
    getRowKey: useCallback(
      (row, index) => row.__rowKey || row[config.rowKey] || row.id || `${tableId}-row-${index}`,
      [config.rowKey, tableId]
    ),

    toggleSort: useCallback(
      (key, multi) => {
        setSortState((current) => {
          const existing = current.find((item) => item.key === key);
          let next;

          if (!existing) {
            next = multi ? [...current, { key, direction: "asc" }] : [{ key, direction: "asc" }];
          } else if (existing.direction === "asc") {
            next = current.map((item) =>
              item.key === key ? { ...item, direction: "desc" } : item
            );
          } else {
            next = current.filter((item) => item.key !== key);
          }

          history?.record?.(tableId, "table.sort.changed", { before: current, after: next });
          emit("table.sort.changed", { sortState: next });
          return next;
        });
      },
      [history, tableId, emit]
    ),

    getSortIndicator: useCallback(
      (key) => {
        const sort = sortState.find((item) => item.key === key);
        if (!sort) return "";
        return sort.direction === "asc" ? "↑" : "↓";
      },
      [sortState]
    ),

    setGlobalSearch: useCallback((value) => {
      setSearchState((current) => ({ ...current, globalSearch: value }));
      setPaginationState((current) => ({ ...current, page: 1 }));
    }, []),

    setColumnSearch: useCallback((key, value) => {
      setSearchState((current) => ({
        ...current,
        columnSearch: { ...current.columnSearch, [key]: value },
      }));
      setPaginationState((current) => ({ ...current, page: 1 }));
    }, []),

    toggleRowSelection: useCallback((rowKey, multi) => {
      setSelectedRows((current) => {
        const next = new Set(multi ? current : []);
        if (next.has(rowKey)) next.delete(rowKey);
        else next.add(rowKey);
        return next;
      });
    }, []),

    toggleAllRows: useCallback(() => {
      setSelectedRows((current) => {
        if (current.size === visibleRows.length) return new Set();
        return new Set(visibleRows.map((row, index) => actions.getRowKey(row, index)));
      });
    }, [visibleRows]),

    selectCell: useCallback((rowKey, columnKey) => {
      setSelectedCell(`${rowKey}:${columnKey}`);
    }, []),

    startCellEdit: useCallback(
      (rowKey, columnKey) => {
        if (config.editable === false) return;
        setEditingCell(`${rowKey}:${columnKey}`);
      },
      [config.editable]
    ),

    getEditingValue: useCallback(
      (rowKey, columnKey, fallback) => {
        const key = `${rowKey}:${columnKey}`;
        return editingValues[key] ?? fallback ?? "";
      },
      [editingValues]
    ),

    setEditingValue: useCallback((rowKey, columnKey, value) => {
      const key = `${rowKey}:${columnKey}`;
      setEditingValues((current) => ({ ...current, [key]: value }));
    }, []),

    commitCellEdit: useCallback(
      (rowKey, columnKey) => {
        const key = `${rowKey}:${columnKey}`;
        const value = editingValues[key];

        if (value === undefined) {
          setEditingCell(null);
          return;
        }

        const nextRows = normalizedRows.map((row, index) => {
          const currentKey = row.__rowKey || row[config.rowKey] || row.id || `${tableId}-row-${index}`;
          return currentKey === rowKey ? { ...row, [columnKey]: value } : row;
        });

        history?.record?.(tableId, "table.cell.edited", { rowKey, columnKey, value });
        emit("table.cell.edited", { rowKey, columnKey, value });
        onChange?.(nextRows);

        setEditingCell(null);
      },
      [editingValues, normalizedRows, config.rowKey, tableId, history, emit, onChange]
    ),

    handleEditorKeyDown: useCallback(
      (event, rowKey, columnKey) => {
        if (event.key === "Enter") actions.commitCellEdit(rowKey, columnKey);
        if (event.key === "Escape") setEditingCell(null);
      },
      []
    ),

    validateCell: useCallback((column, value, row) => validateValue(column, value, row), []),

    startResize: useCallback((event, columnKey) => {
      const startX = event.clientX;

      const onMove = (moveEvent) => {
        const delta = moveEvent.clientX - startX;
        setColumnState((current) => ({
          ...current,
          widths: {
            ...current.widths,
            [columnKey]: Math.max(72, (current.widths[columnKey] || 160) + delta),
          },
        }));
      };

      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      };

      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    }, []),

    startColumnDrag: useCallback((event, columnKey) => {
      event.dataTransfer.setData("text/plain", columnKey);
    }, []),

    allowColumnDrop: useCallback((event) => event.preventDefault(), []),

    dropColumn: useCallback((event, targetKey) => {
      event.preventDefault();
      const sourceKey = event.dataTransfer.getData("text/plain");

      setColumnState((current) => ({
        ...current,
        order: reorderArray(current.order, sourceKey, targetKey),
      }));
    }, []),

    pinColumn: useCallback((columnKey, side) => {
      setColumnState((current) => ({
        ...current,
        pinnedLeft:
          side === "left"
            ? [...new Set([...current.pinnedLeft, columnKey])]
            : current.pinnedLeft.filter((key) => key !== columnKey),
        pinnedRight:
          side === "right"
            ? [...new Set([...current.pinnedRight, columnKey])]
            : current.pinnedRight.filter((key) => key !== columnKey),
      }));
    }, []),

    clearPin: useCallback((columnKey) => {
      setColumnState((current) => ({
        ...current,
        pinnedLeft: current.pinnedLeft.filter((key) => key !== columnKey),
        pinnedRight: current.pinnedRight.filter((key) => key !== columnKey),
      }));
    }, []),

    toggleGroup: useCallback((groupKey) => {
      setGroupState((current) => {
        const next = new Set(current.expandedGroups);
        if (next.has(groupKey)) next.delete(groupKey);
        else next.add(groupKey);
        return { ...current, expandedGroups: next };
      });
    }, []),

    previousPage: useCallback(() => {
      setPaginationState((current) => ({ ...current, page: Math.max(1, current.page - 1) }));
    }, []),

    nextPage: useCallback(() => {
      setPaginationState((current) => ({
        ...current,
        page: Math.min(current.totalPages, current.page + 1),
      }));
    }, []),

    handleScroll: useCallback(
      (event) => {
        if (!config.virtualizedRows) return;

        const scrollTop = event.currentTarget.scrollTop;
        const startIndex = Math.floor(scrollTop / viewportState.rowHeight);
        const visibleCount = Math.ceil(event.currentTarget.clientHeight / viewportState.rowHeight);

        setViewportState((current) => ({
          ...current,
          offsetY: startIndex * current.rowHeight,
          startIndex,
          endIndex: startIndex + visibleCount + 8,
        }));

        if (config.infiniteScroll && event.currentTarget.scrollHeight - scrollTop < 900) {
          integration?.requestMoreRows?.({ tableId });
          emit("table.infiniteScroll.thresholdReached");
        }
      },
      [config.virtualizedRows, config.infiniteScroll, viewportState.rowHeight, integration, tableId, emit]
    ),

    copySelection: useCallback(() => {
      const selected = normalizedRows.filter((row, index) =>
        selectedRows.has(actions.getRowKey(row, index))
      );
      clipboard?.write?.(selected);
      emit("table.selection.copied", { count: selected.length });
    }, [normalizedRows, selectedRows, clipboard, emit]),

    exportVisibleData: useCallback(() => {
      const payload = {
        columns: visibleColumns,
        rows: processedRows,
        generatedAt: new Date().toISOString(),
      };

      onExport?.(payload);
      emit("table.export.requested", payload);
    }, [visibleColumns, processedRows, onExport, emit]),

    resetView: useCallback(() => {
      setSortState([]);
      setFilterState([]);
      setSelectedRows(new Set());
      setSelectedCell(null);
      setSearchState({ globalSearch: "", columnSearch: {} });
      setColumnState({
        order: columns.map((column) => column.key || column.field),
        widths: {},
        pinnedLeft: [],
        pinnedRight: [],
      });
      setPaginationState((current) => ({ ...current, page: 1 }));
      emit("table.view.reset");
    }, [columns, emit]),

    drillDown: useCallback(
      (row) => {
        onDrillDown?.(row);
        emit("table.drillDown", { row });
      },
      [onDrillDown, emit]
    ),

    drillThrough: useCallback(
      (row) => {
        onDrillThrough?.(row);
        emit("table.drillThrough", { row });
      },
      [onDrillThrough, emit]
    ),

    crossFilter: useCallback(
      (criteria) => {
        onCrossFilter?.(criteria);
        emit("table.crossFilter", { criteria });
      },
      [onCrossFilter, emit]
    ),

    toggleMasterDetail: useCallback((rowKey) => {
      setMasterDetailRows((current) => {
        const next = new Set(current);
        if (next.has(rowKey)) next.delete(rowKey);
        else next.add(rowKey);
        return next;
      });
    }, []),

    isMasterDetailOpen: useCallback(
      (rowKey) => masterDetailRows.has(rowKey),
      [masterDetailRows]
    ),
  };

  return {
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
  };
}