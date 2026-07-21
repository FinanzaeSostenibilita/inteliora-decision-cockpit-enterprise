// tableUtils.js
export function normalizeColumns(columns, order) {
  const byKey = new Map(
    columns.map((column) => [
      column.key || column.field,
      { ...column, key: column.key || column.field },
    ])
  );

  return order
    .filter((key) => byKey.has(key))
    .map((key) => byKey.get(key))
    .concat([...byKey.values()].filter((column) => !order.includes(column.key)));
}

export function normalizeRows(rows, rowKey) {
  return rows.map((row, index) => ({
    ...row,
    __rowKey: row[rowKey] || row.id || `row-${index}`,
  }));
}

export function compareValues(a, b, direction = "asc") {
  const multiplier = direction === "asc" ? 1 : -1;

  if (a === b) return 0;
  if (a === null || a === undefined) return -1 * multiplier;
  if (b === null || b === undefined) return 1 * multiplier;

  if (typeof a === "number" && typeof b === "number") {
    return (a - b) * multiplier;
  }

  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: "base",
  }) * multiplier;
}

export function applyGlobalSearch(rows, columns, query) {
  if (!query) return rows;
  const normalized = query.toLowerCase();

  return rows.filter((row) =>
    columns.some((column) =>
      String(row[column.key] ?? "")
        .toLowerCase()
        .includes(normalized)
    )
  );
}

export function applyColumnSearch(rows, columnSearch) {
  return rows.filter((row) =>
    Object.entries(columnSearch).every(([key, query]) => {
      if (!query) return true;
      return String(row[key] ?? "").toLowerCase().includes(String(query).toLowerCase());
    })
  );
}

export function applyFilters(rows, filters) {
  if (!filters?.length) return rows;

  return rows.filter((row) =>
    filters.every((filter) => {
      const value = row[filter.key];

      switch (filter.operator) {
        case "eq":
          return value === filter.value;
        case "neq":
          return value !== filter.value;
        case "gt":
          return Number(value) > Number(filter.value);
        case "gte":
          return Number(value) >= Number(filter.value);
        case "lt":
          return Number(value) < Number(filter.value);
        case "lte":
          return Number(value) <= Number(filter.value);
        case "contains":
          return String(value ?? "").toLowerCase().includes(String(filter.value).toLowerCase());
        case "between":
          return Number(value) >= Number(filter.min) && Number(value) <= Number(filter.max);
        case "in":
          return Array.isArray(filter.values) && filter.values.includes(value);
        default:
          return true;
      }
    })
  );
}

export function paginateRows(rows, page, pageSize) {
  const start = (page - 1) * pageSize;
  return rows.slice(start, start + pageSize);
}

export function reorderArray(order, sourceKey, targetKey) {
  const next = [...order];
  const sourceIndex = next.indexOf(sourceKey);
  const targetIndex = next.indexOf(targetKey);

  if (sourceIndex < 0 || targetIndex < 0) return order;

  const [item] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, item);

  return next;
}

export function validateValue(column, value, row) {
  if (!column.validation) return { valid: true };

  const rules = Array.isArray(column.validation) ? column.validation : [column.validation];

  for (const rule of rules) {
    if (rule.required && (value === null || value === undefined || value === "")) {
      return { valid: false, message: rule.message || "Required value" };
    }

    if (rule.type === "number" && Number.isNaN(Number(value))) {
      return { valid: false, message: rule.message || "Numeric value required" };
    }

    if (rule.min !== undefined && Number(value) < Number(rule.min)) {
      return { valid: false, message: rule.message || `Minimum value is ${rule.min}` };
    }

    if (rule.max !== undefined && Number(value) > Number(rule.max)) {
      return { valid: false, message: rule.message || `Maximum value is ${rule.max}` };
    }

    if (typeof rule.validate === "function" && !rule.validate(value, row)) {
      return { valid: false, message: rule.message || "Invalid value" };
    }
  }

  return { valid: true };
}

export function aggregateRows(rows, columns, aggregations) {
  if (!aggregations) return {};

  return columns.reduce((acc, column) => {
    const mode = aggregations[column.key];
    const values = rows.map((row) => Number(row[column.key])).filter(Number.isFinite);

    if (!mode || values.length === 0) return acc;

    if (mode === "sum") acc[column.key] = values.reduce((a, b) => a + b, 0);
    if (mode === "avg") acc[column.key] = values.reduce((a, b) => a + b, 0) / values.length;
    if (mode === "min") acc[column.key] = Math.min(...values);
    if (mode === "max") acc[column.key] = Math.max(...values);
    if (mode === "count") acc[column.key] = rows.length;

    return acc;
  }, {});
}

export function buildGroupedRows(rows, groupBy, expandedGroups) {
  const [groupKey] = groupBy;
  if (!groupKey) return rows;

  const groups = rows.reduce((acc, row) => {
    const value = row[groupKey] ?? "Unassigned";
    if (!acc.has(value)) acc.set(value, []);
    acc.get(value).push(row);
    return acc;
  }, new Map());

  const output = [];

  for (const [value, children] of groups.entries()) {
    const key = `${groupKey}:${value}`;

    output.push({
      __group: true,
      groupKey: key,
      groupLabel: `${groupKey}: ${value}`,
      childrenCount: children.length,
    });

    if (expandedGroups.has(key)) output.push(...children);
  }

  return output;
}

export function buildTreeRows(rows, parentKey = "parentId", idKey = "id") {
  const byParent = rows.reduce((acc, row) => {
    const parent = row[parentKey] || null;
    if (!acc.has(parent)) acc.set(parent, []);
    acc.get(parent).push(row);
    return acc;
  }, new Map());

  const output = [];

  function visit(parent, depth) {
    const children = byParent.get(parent) || [];
    for (const child of children) {
      output.push({ ...child, __treeDepth: depth });
      visit(child[idKey], depth + 1);
    }
  }

  visit(null, 0);
  return output;
}

export function buildPivotRows(rows, pivot = {}) {
  const rowKey = pivot.rowKey;
  const columnKey = pivot.columnKey;
  const valueKey = pivot.valueKey;

  if (!rowKey || !columnKey || !valueKey) return rows;

  const map = new Map();

  for (const row of rows) {
    const key = row[rowKey];
    if (!map.has(key)) map.set(key, { [rowKey]: key });
    map.get(key)[row[columnKey]] = row[valueKey];
  }

  return [...map.values()];
}

export function formatCellValue(value, column) {
  if (value === null || value === undefined) return "";

  if (column.formatter && typeof column.formatter === "function") {
    return column.formatter(value);
  }

  if (column.format === "currency") {
    return new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: column.currency || "EUR",
    }).format(Number(value));
  }

  if (column.format === "percent") {
    return `${Number(value).toFixed(column.decimals ?? 2)}%`;
  }

  if (column.format === "number") {
    return new Intl.NumberFormat("it-IT").format(Number(value));
  }

  if (column.format === "date") {
    return new Intl.DateTimeFormat("it-IT").format(new Date(value));
  }

  return String(value);
}

export function renderAggregationValue(column, value) {
  if (value === undefined || value === null) return "";
  return formatCellValue(value, column);
}

export function getConditionalClassName(column, value, row, styles) {
  if (!column.conditionalFormatting) return "";

  const rule = column.conditionalFormatting.find((item) => item.when(value, row));
  if (!rule) return "";

  if (rule.tone === "positive") return styles.positiveCell;
  if (rule.tone === "negative") return styles.negativeCell;
  if (rule.tone === "warning") return styles.warningCell;

  return "";
}

export function getPinnedStyle(column, columnState) {
  if (columnState.pinnedLeft.includes(column.key)) {
    return {
      position: "sticky",
      left: 0,
      zIndex: 3,
    };
  }

  if (columnState.pinnedRight.includes(column.key)) {
    return {
      position: "sticky",
      right: 0,
      zIndex: 3,
    };
  }

  return {};
}