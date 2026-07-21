import { FILTER_OPERATORS } from './FilterWidget.types';

export function normalizeString(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function isEmptyValue(value) {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}

export function deepClone(value) {
  return JSON.parse(JSON.stringify(value ?? null));
}

export function debounce(fn, delay = 300) {
  let timer = null;

  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
}

export function getValueByPath(record, path) {
  if (!path) return undefined;

  return String(path)
    .split('.')
    .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), record);
}

export function compareValues(sourceValue, operator, filterValue) {
  const source = sourceValue;
  const target = filterValue;

  switch (operator) {
    case FILTER_OPERATORS.EQ:
      return source === target;

    case FILTER_OPERATORS.NEQ:
      return source !== target;

    case FILTER_OPERATORS.CONTAINS:
      return normalizeString(source).includes(normalizeString(target));

    case FILTER_OPERATORS.STARTS_WITH:
      return normalizeString(source).startsWith(normalizeString(target));

    case FILTER_OPERATORS.ENDS_WITH:
      return normalizeString(source).endsWith(normalizeString(target));

    case FILTER_OPERATORS.GT:
      return Number(source) > Number(target);

    case FILTER_OPERATORS.GTE:
      return Number(source) >= Number(target);

    case FILTER_OPERATORS.LT:
      return Number(source) < Number(target);

    case FILTER_OPERATORS.LTE:
      return Number(source) <= Number(target);

    case FILTER_OPERATORS.BETWEEN:
      if (!Array.isArray(target)) return false;
      return Number(source) >= Number(target[0]) && Number(source) <= Number(target[1]);

    case FILTER_OPERATORS.IN:
      return Array.isArray(target) && target.includes(source);

    case FILTER_OPERATORS.NOT_IN:
      return Array.isArray(target) && !target.includes(source);

    case FILTER_OPERATORS.EMPTY:
      return isEmptyValue(source);

    case FILTER_OPERATORS.NOT_EMPTY:
      return !isEmptyValue(source);

    default:
      return true;
  }
}

export function countActiveFilters(filters) {
  return Object.values(filters || {}).filter((entry) => !isEmptyValue(entry?.value)).length;
}

export function createFilterChip(schemaItem, filterState) {
  if (!schemaItem || !filterState || isEmptyValue(filterState.value)) return null;

  return {
    id: schemaItem.id,
    label: schemaItem.label || schemaItem.id,
    operator: filterState.operator,
    value: filterState.value,
  };
}