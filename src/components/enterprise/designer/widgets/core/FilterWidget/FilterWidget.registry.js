import { FILTER_OPERATORS, FILTER_TYPES } from './FilterWidget.types';

export class EnterpriseFilterRegistry {
  constructor() {
    this.filters = new Map();
    this.registerDefaults();
  }

  register(type, definition) {
    if (!type || !definition) {
      throw new Error('Filter registration requires type and definition.');
    }

    this.filters.set(type, Object.freeze({ type, ...definition }));
    return this;
  }

  get(type) {
    return this.filters.get(type);
  }

  has(type) {
    return this.filters.has(type);
  }

  list() {
    return Array.from(this.filters.values());
  }

  registerDefaults() {
    this.register(FILTER_TYPES.TEXT, {
      defaultOperator: FILTER_OPERATORS.CONTAINS,
      operators: [
        FILTER_OPERATORS.CONTAINS,
        FILTER_OPERATORS.EQ,
        FILTER_OPERATORS.STARTS_WITH,
        FILTER_OPERATORS.ENDS_WITH,
        FILTER_OPERATORS.EMPTY,
        FILTER_OPERATORS.NOT_EMPTY,
      ],
    });

    this.register(FILTER_TYPES.SEARCH, {
      defaultOperator: FILTER_OPERATORS.CONTAINS,
      operators: [FILTER_OPERATORS.CONTAINS],
    });

    this.register(FILTER_TYPES.NUMBER, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [
        FILTER_OPERATORS.EQ,
        FILTER_OPERATORS.GT,
        FILTER_OPERATORS.GTE,
        FILTER_OPERATORS.LT,
        FILTER_OPERATORS.LTE,
        FILTER_OPERATORS.BETWEEN,
      ],
    });

    this.register(FILTER_TYPES.CURRENCY, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [
        FILTER_OPERATORS.EQ,
        FILTER_OPERATORS.GT,
        FILTER_OPERATORS.GTE,
        FILTER_OPERATORS.LT,
        FILTER_OPERATORS.LTE,
        FILTER_OPERATORS.BETWEEN,
      ],
    });

    this.register(FILTER_TYPES.PERCENTAGE, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [
        FILTER_OPERATORS.EQ,
        FILTER_OPERATORS.GT,
        FILTER_OPERATORS.GTE,
        FILTER_OPERATORS.LT,
        FILTER_OPERATORS.LTE,
        FILTER_OPERATORS.BETWEEN,
      ],
    });

    this.register(FILTER_TYPES.DATE, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [
        FILTER_OPERATORS.EQ,
        FILTER_OPERATORS.GT,
        FILTER_OPERATORS.GTE,
        FILTER_OPERATORS.LT,
        FILTER_OPERATORS.LTE,
      ],
    });

    this.register(FILTER_TYPES.DATE_RANGE, {
      defaultOperator: FILTER_OPERATORS.BETWEEN,
      operators: [FILTER_OPERATORS.BETWEEN],
    });

    this.register(FILTER_TYPES.SELECT, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [FILTER_OPERATORS.EQ, FILTER_OPERATORS.NEQ],
    });

    this.register(FILTER_TYPES.MULTI_SELECT, {
      defaultOperator: FILTER_OPERATORS.IN,
      operators: [FILTER_OPERATORS.IN, FILTER_OPERATORS.NOT_IN],
    });

    this.register(FILTER_TYPES.CHECKBOX, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [FILTER_OPERATORS.EQ],
    });

    this.register(FILTER_TYPES.RADIO, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [FILTER_OPERATORS.EQ],
    });

    this.register(FILTER_TYPES.SWITCH, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [FILTER_OPERATORS.EQ],
    });

    this.register(FILTER_TYPES.RANGE, {
      defaultOperator: FILTER_OPERATORS.BETWEEN,
      operators: [FILTER_OPERATORS.BETWEEN],
    });

    this.register(FILTER_TYPES.SLIDER, {
      defaultOperator: FILTER_OPERATORS.EQ,
      operators: [FILTER_OPERATORS.EQ, FILTER_OPERATORS.GTE, FILTER_OPERATORS.LTE],
    });

    this.register(FILTER_TYPES.TAG, {
      defaultOperator: FILTER_OPERATORS.IN,
      operators: [FILTER_OPERATORS.IN],
    });
  }
}

export const filterRegistry = new EnterpriseFilterRegistry();