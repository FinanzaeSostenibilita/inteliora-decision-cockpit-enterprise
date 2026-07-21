import { LOGIC_OPERATORS } from './FilterWidget.types';
import {
  compareValues,
  countActiveFilters,
  createFilterChip,
  deepClone,
  getValueByPath,
  isEmptyValue,
} from './FilterWidget.utils';

export class EnterpriseFilterEngine {
  constructor(schema = [], options = {}) {
    this.schema = schema;
    this.logic = options.logic || LOGIC_OPERATORS.AND;
  }

  createInitialState(defaultFilters = {}) {
    return this.schema.reduce((acc, filter) => {
      const defaultValue = defaultFilters[filter.id] ?? filter.defaultValue ?? '';

      acc[filter.id] = {
        id: filter.id,
        field: filter.field || filter.id,
        type: filter.type,
        operator: filter.operator,
        value: defaultValue,
        dirty: false,
        enabled: filter.enabled !== false,
      };

      return acc;
    }, {});
  }

  updateFilter(state, filterId, patch) {
    const nextState = deepClone(state);

    if (!nextState[filterId]) {
      throw new Error(`Unknown filter "${filterId}".`);
    }

    nextState[filterId] = {
      ...nextState[filterId],
      ...patch,
      dirty: true,
    };

    return nextState;
  }

  resetFilters(defaultState) {
    return deepClone(defaultState);
  }

  clearFilters(state) {
    const nextState = deepClone(state);

    Object.keys(nextState).forEach((key) => {
      nextState[key].value = '';
      nextState[key].dirty = true;
    });

    return nextState;
  }

  getActiveFilters(state) {
    return Object.values(state || {}).filter(
      (filter) => filter.enabled !== false && !isEmptyValue(filter.value)
    );
  }

  getDirtyState(state) {
    return Object.values(state || {}).some((filter) => filter.dirty === true);
  }

  getActiveCount(state) {
    return countActiveFilters(state);
  }

  getChips(state) {
    return this.schema
      .map((item) => createFilterChip(item, state[item.id]))
      .filter(Boolean);
  }

  applyToDataset(dataset = [], state = {}, logic = this.logic) {
    const activeFilters = this.getActiveFilters(state);

    if (activeFilters.length === 0) return dataset;

    return dataset.filter((record) => {
      const results = activeFilters.map((filter) => {
        const value = getValueByPath(record, filter.field);
        return compareValues(value, filter.operator, filter.value);
      });

      return logic === LOGIC_OPERATORS.OR
        ? results.some(Boolean)
        : results.every(Boolean);
    });
  }
}