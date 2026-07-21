import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  FILTER_MODES,
  FILTER_OPERATORS,
  FILTER_TYPES,
  LOGIC_OPERATORS,
} from './FilterWidget.types';

import { filterRegistry } from './FilterWidget.registry';
import { EnterpriseFilterEngine } from './FilterWidget.engine';
import { EnterpriseFilterPersistence } from './FilterWidget.persistence';
import { EnterpriseFilterQueryBuilder } from './FilterWidget.queryBuilder';
import { debounce, isEmptyValue } from './FilterWidget.utils';

import './FilterWidget.css';

function FilterInput({ filter, value, onChange }) {
  const common = {
    id: filter.id,
    'aria-label': filter.label,
    disabled: filter.disabled,
  };

  switch (filter.type) {
    case FILTER_TYPES.TEXT:
    case FILTER_TYPES.SEARCH:
      return (
        <input
          {...common}
          type={filter.type === FILTER_TYPES.SEARCH ? 'search' : 'text'}
          value={value || ''}
          placeholder={filter.placeholder || ''}
          onChange={(event) => onChange(event.target.value)}
        />
      );

    case FILTER_TYPES.NUMBER:
    case FILTER_TYPES.CURRENCY:
    case FILTER_TYPES.PERCENTAGE:
    case FILTER_TYPES.SLIDER:
      return (
        <input
          {...common}
          type="number"
          min={filter.min}
          max={filter.max}
          step={filter.step || 1}
          value={value || ''}
          onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
        />
      );

    case FILTER_TYPES.DATE:
      return (
        <input
          {...common}
          type="date"
          value={value || ''}
          onChange={(event) => onChange(event.target.value)}
        />
      );

    case FILTER_TYPES.DATE_RANGE:
    case FILTER_TYPES.RANGE:
      return (
        <div className="ifw-range">
          <input
            {...common}
            type={filter.type === FILTER_TYPES.DATE_RANGE ? 'date' : 'number'}
            value={Array.isArray(value) ? value[0] || '' : ''}
            onChange={(event) => onChange([event.target.value, Array.isArray(value) ? value[1] : ''])}
          />
          <input
            {...common}
            type={filter.type === FILTER_TYPES.DATE_RANGE ? 'date' : 'number'}
            value={Array.isArray(value) ? value[1] || '' : ''}
            onChange={(event) => onChange([Array.isArray(value) ? value[0] : '', event.target.value])}
          />
        </div>
      );

    case FILTER_TYPES.SELECT:
    case FILTER_TYPES.RADIO:
      return (
        <select
          {...common}
          value={value || ''}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Tutti</option>
          {(filter.options || []).map((option) => (
            <option key={String(option.value)} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );

    case FILTER_TYPES.MULTI_SELECT:
    case FILTER_TYPES.TAG:
      return (
        <select
          {...common}
          multiple
          value={Array.isArray(value) ? value : []}
          onChange={(event) =>
            onChange(Array.from(event.target.selectedOptions).map((option) => option.value))
          }
        >
          {(filter.options || []).map((option) => (
            <option key={String(option.value)} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );

    case FILTER_TYPES.CHECKBOX:
    case FILTER_TYPES.SWITCH:
      return (
        <input
          {...common}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
      );

    default:
      return (
        <input
          {...common}
          type="text"
          value={value || ''}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }
}

function FilterField({ filter, state, onUpdate }) {
  const registryDefinition = filterRegistry.get(filter.type);
  const operators = filter.operators || registryDefinition?.operators || [FILTER_OPERATORS.EQ];

  return (
    <div className="ifw-field" data-filter-type={filter.type}>
      <label htmlFor={filter.id}>{filter.label}</label>

      {operators.length > 1 && (
        <select
          aria-label={`Operatore ${filter.label}`}
          value={state.operator}
          onChange={(event) => onUpdate(filter.id, { operator: event.target.value })}
        >
          {operators.map((operator) => (
            <option key={operator} value={operator}>
              {operator}
            </option>
          ))}
        </select>
      )}

      <FilterInput
        filter={filter}
        value={state.value}
        onChange={(value) => onUpdate(filter.id, { value })}
      />

      {filter.description && <small>{filter.description}</small>}
    </div>
  );
}

const MemoFilterField = memo(FilterField);

export default function FilterWidget({
  id = 'enterprise-filter-widget',
  title = 'Filtri',
  schema = [],
  dataset = [],
  mode = FILTER_MODES.PANEL,
  logic = LOGIC_OPERATORS.AND,
  defaultFilters = {},
  savedViews = [],
  autoApply = false,
  debounceMs = 300,
  collapsible = true,
  defaultCollapsed = false,
  persistenceKey,
  runtimeEngine,
  persistenceEngine,
  historyEngine,
  clipboardEngine,
  layoutEngine,
  integrationEngine,
  onApply,
  onChange,
  onFilteredData,
  onRuntimeEvent,
}) {
  const engine = useMemo(
    () => new EnterpriseFilterEngine(schema, { logic }),
    [schema, logic]
  );

  const defaultState = useMemo(
    () => engine.createInitialState(defaultFilters),
    [engine, defaultFilters]
  );

  const [filterState, setFilterState] = useState(defaultState);
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [selectedView, setSelectedView] = useState('');

  const persistence = useMemo(
    () =>
      new EnterpriseFilterPersistence(
        persistenceKey || `inteliora.filterWidget.${id}`,
        persistenceEngine
      ),
    [id, persistenceKey, persistenceEngine]
  );

  const debouncedApplyRef = useRef(null);

  const emitRuntimeEvent = useCallback(
    (name, payload = {}) => {
      const event = {
        widgetId: id,
        name,
        payload,
        timestamp: new Date().toISOString(),
      };

      runtimeEngine?.emit?.(name, event);
      onRuntimeEvent?.(event);
    },
    [id, runtimeEngine, onRuntimeEvent]
  );

  const applyFilters = useCallback(
    (state = filterState) => {
      const filteredData = engine.applyToDataset(dataset, state, logic);
      const apiQuery = EnterpriseFilterQueryBuilder.buildApiQuery(state, { logic });
      const queryString = EnterpriseFilterQueryBuilder.buildQueryString(state);

      const payload = {
        state,
        filteredData,
        apiQuery,
        queryString,
        activeCount: engine.getActiveCount(state),
        chips: engine.getChips(state),
        dirty: engine.getDirtyState(state),
      };

      integrationEngine?.dispatch?.('filters.apply', payload);
      historyEngine?.record?.('FILTER_APPLY', payload);

      onFilteredData?.(filteredData);
      onApply?.(payload);
      emitRuntimeEvent('filterWidget.apply', payload);

      return payload;
    },
    [
      filterState,
      engine,
      dataset,
      logic,
      integrationEngine,
      historyEngine,
      onFilteredData,
      onApply,
      emitRuntimeEvent,
    ]
  );

  useEffect(() => {
    debouncedApplyRef.current = debounce((state) => {
      applyFilters(state);
    }, debounceMs);
  }, [applyFilters, debounceMs]);

  useEffect(() => {
    const loaded = persistence.load();

    if (loaded?.state) {
      setFilterState(loaded.state);
      emitRuntimeEvent('filterWidget.persistence.load', loaded);
    }
  }, [persistence, emitRuntimeEvent]);

  const updateFilter = useCallback(
    (filterId, patch) => {
      const nextState = engine.updateFilter(filterState, filterId, patch);

      setFilterState(nextState);
      persistence.save(nextState);
      onChange?.(nextState);
      emitRuntimeEvent('filterWidget.change', { filterId, patch, state: nextState });

      if (autoApply) {
        debouncedApplyRef.current?.(nextState);
      }
    },
    [engine, filterState, persistence, onChange, autoApply, emitRuntimeEvent]
  );

  const resetFilters = useCallback(() => {
    setFilterState(defaultState);
    persistence.save(defaultState);
    historyEngine?.record?.('FILTER_RESET', defaultState);
    emitRuntimeEvent('filterWidget.reset', defaultState);

    if (autoApply) applyFilters(defaultState);
  }, [defaultState, persistence, historyEngine, emitRuntimeEvent, autoApply, applyFilters]);

  const clearFilters = useCallback(() => {
    const nextState = engine.clearFilters(filterState);

    setFilterState(nextState);
    persistence.save(nextState);
    historyEngine?.record?.('FILTER_CLEAR', nextState);
    emitRuntimeEvent('filterWidget.clear', nextState);

    if (autoApply) applyFilters(nextState);
  }, [engine, filterState, persistence, historyEngine, emitRuntimeEvent, autoApply, applyFilters]);

  const copyFilters = useCallback(() => {
    const payload = {
      type: 'INTELIORA_FILTER_WIDGET_STATE',
      widgetId: id,
      state: filterState,
    };

    clipboardEngine?.copy?.(payload);
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    emitRuntimeEvent('filterWidget.clipboard.copy', payload);
  }, [id, filterState, clipboardEngine, emitRuntimeEvent]);

  const activeCount = engine.getActiveCount(filterState);
  const chips = engine.getChips(filterState);
  const dirty = engine.getDirtyState(filterState);

  const visibleSchema = useMemo(
    () =>
      schema.filter((filter) => {
        if (!filter.condition) return true;
        return filter.condition(filterState);
      }),
    [schema, filterState]
  );

  const applySavedView = useCallback(
    (viewId) => {
      const view = savedViews.find((item) => item.id === viewId);

      if (!view) return;

      setSelectedView(viewId);
      setFilterState(view.state);
      persistence.save(view.state);
      emitRuntimeEvent('filterWidget.savedView.apply', view);

      if (autoApply) applyFilters(view.state);
    },
    [savedViews, persistence, emitRuntimeEvent, autoApply, applyFilters]
  );

  const rootClassName = [
    'ifw-root',
    `ifw-mode-${mode}`,
    collapsed ? 'ifw-collapsed' : '',
    dirty ? 'ifw-dirty' : '',
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    layoutEngine?.registerWidget?.({
      id,
      type: 'FilterWidget',
      mode,
      activeCount,
    });
  }, [layoutEngine, id, mode, activeCount]);

  return (
    <section className={rootClassName} aria-label={title} data-widget-id={id}>
      <header className="ifw-header">
        <div>
          <h3>{title}</h3>
          <span aria-live="polite">{activeCount} filtri attivi</span>
        </div>

        <div className="ifw-actions">
          {savedViews.length > 0 && (
            <select
              aria-label="Viste filtro salvate"
              value={selectedView}
              onChange={(event) => applySavedView(event.target.value)}
            >
              <option value="">Viste salvate</option>
              {savedViews.map((view) => (
                <option key={view.id} value={view.id}>
                  {view.name}
                </option>
              ))}
            </select>
          )}

          {collapsible && (
            <button type="button" onClick={() => setCollapsed((value) => !value)}>
              {collapsed ? 'Espandi' : 'Comprimi'}
            </button>
          )}
        </div>
      </header>

      {!collapsed && (
        <>
          <div className="ifw-body">
            {visibleSchema.map((filter) => (
              <MemoFilterField
                key={filter.id}
                filter={filter}
                state={filterState[filter.id]}
                onUpdate={updateFilter}
              />
            ))}
          </div>

          {chips.length > 0 && (
            <div className="ifw-chips" aria-label="Filtri attivi">
              {chips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => updateFilter(chip.id, { value: '' })}
                >
                  {chip.label}: {Array.isArray(chip.value) ? chip.value.join(', ') : String(chip.value)}
                  <span aria-hidden="true"> ×</span>
                </button>
              ))}
            </div>
          )}

          <footer className="ifw-footer">
            <button type="button" onClick={() => applyFilters()}>
              Applica filtri
            </button>

            <button type="button" onClick={resetFilters}>
              Reset
            </button>

            <button type="button" onClick={clearFilters}>
              Cancella
            </button>

            <button type="button" onClick={copyFilters}>
              Copia stato
            </button>
          </footer>
        </>
      )}
    </section>
  );
}