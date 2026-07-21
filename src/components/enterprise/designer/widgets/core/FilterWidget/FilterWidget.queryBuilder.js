import { LOGIC_OPERATORS } from './FilterWidget.types';
import { isEmptyValue } from './FilterWidget.utils';

export class EnterpriseFilterQueryBuilder {
  static buildApiQuery(state = {}, options = {}) {
    const logic = options.logic || LOGIC_OPERATORS.AND;

    const conditions = Object.values(state)
      .filter((filter) => filter.enabled !== false && !isEmptyValue(filter.value))
      .map((filter) => ({
        field: filter.field,
        operator: filter.operator,
        value: filter.value,
        type: filter.type,
      }));

    return {
      logic,
      conditions,
      pagination: options.pagination || null,
      sorting: options.sorting || null,
      generatedAt: new Date().toISOString(),
    };
  }

  static buildQueryString(state = {}) {
    const params = new URLSearchParams();

    Object.values(state)
      .filter((filter) => filter.enabled !== false && !isEmptyValue(filter.value))
      .forEach((filter) => {
        params.set(`${filter.field}__${filter.operator}`, JSON.stringify(filter.value));
      });

    return params.toString();
  }
}