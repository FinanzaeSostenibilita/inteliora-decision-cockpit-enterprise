export const FILTER_WIDGET_VERSION = '2.0.0';

export const FILTER_MODES = Object.freeze({
  INLINE: 'inline',
  SIDEBAR: 'sidebar',
  TOOLBAR: 'toolbar',
  PANEL: 'panel',
});

export const FILTER_TYPES = Object.freeze({
  TEXT: 'text',
  NUMBER: 'number',
  CURRENCY: 'currency',
  PERCENTAGE: 'percentage',
  DATE: 'date',
  DATE_RANGE: 'dateRange',
  SELECT: 'select',
  MULTI_SELECT: 'multiSelect',
  CHECKBOX: 'checkbox',
  RADIO: 'radio',
  SWITCH: 'switch',
  RANGE: 'range',
  SLIDER: 'slider',
  SEARCH: 'search',
  TAG: 'tag',
});

export const FILTER_OPERATORS = Object.freeze({
  EQ: 'eq',
  NEQ: 'neq',
  CONTAINS: 'contains',
  STARTS_WITH: 'startsWith',
  ENDS_WITH: 'endsWith',
  GT: 'gt',
  GTE: 'gte',
  LT: 'lt',
  LTE: 'lte',
  BETWEEN: 'between',
  IN: 'in',
  NOT_IN: 'notIn',
  EMPTY: 'empty',
  NOT_EMPTY: 'notEmpty',
});

export const LOGIC_OPERATORS = Object.freeze({
  AND: 'and',
  OR: 'or',
});