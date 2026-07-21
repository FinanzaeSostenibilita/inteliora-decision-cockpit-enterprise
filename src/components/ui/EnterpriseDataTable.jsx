import React, { memo, useCallback, useMemo, useState } from 'react';

export function safeCellValue(value) {
  if (value === null || value === undefined) return '';
  if (React.isValidElement(value)) return value;
  if (['string', 'number'].includes(typeof value)) return value;
  if (typeof value === 'boolean') return value ? 'Sì' : 'No';
  if (Array.isArray(value)) return value.map((item) => safeCellValue(item)).filter(Boolean).join(', ');
  if (typeof value === 'object') return value.label || value.name || value.title || value.value || '';
  return String(value);
}

function getColumnValue(row, column) {
  if (!row || !column) return '';
  if (typeof column.accessor === 'function') return column.accessor(row);
  if (typeof column.accessor === 'string') return column.accessor.split('.').reduce((current, key) => (current == null ? '' : current[key]), row);
  if (typeof column.key === 'string') return row[column.key];
  return '';
}

function normalizeColumns(columns = []) {
  return columns.map((column, index) => typeof column === 'string'
    ? { key: column, label: column, accessor: column, sortable: true, align: 'left' }
    : { key: column.key || column.accessor || `column-${index}`, label: column.label || column.header || column.title || column.key || `Colonna ${index + 1}`, accessor: column.accessor || column.key, align: column.align || 'left', width: column.width, render: column.render, sortable: column.sortable !== false, className: column.className || '' });
}

function rowId(row, index, rowKey) {
  if (typeof rowKey === 'function') return rowKey(row, index);
  if (typeof rowKey === 'string' && row?.[rowKey]) return row[rowKey];
  return row?.id || row?.customerId || row?.code || row?.vat || `row-${index}`;
}

const EnterpriseDataTable = memo(function EnterpriseDataTable({ columns = [], data = [], rows, rowKey = 'id', title, subtitle, emptyLabel = 'Nessun dato disponibile', searchable = false, searchPlaceholder = 'Cerca...', compact = false, maxHeight, onRowClick, initialSortKey, initialSortDirection = 'asc', className = '' }) {
  const tableRows = Array.isArray(rows) ? rows : Array.isArray(data) ? data : [];
  const normalizedColumns = useMemo(() => normalizeColumns(columns), [columns]);
  const [search, setSearch] = useState('');
  const [sortState, setSortState] = useState({ key: initialSortKey || null, direction: initialSortDirection === 'desc' ? 'desc' : 'asc' });

  const handleSort = useCallback((column) => {
    if (!column.sortable) return;
    setSortState((current) => current.key === column.key ? { key: column.key, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { key: column.key, direction: 'asc' });
  }, []);

  const visibleRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    let output = tableRows;
    if (searchable && normalizedSearch) {
      output = output.filter((row) => normalizedColumns.some((column) => {
        const cell = safeCellValue(getColumnValue(row, column));
        return !React.isValidElement(cell) && String(cell).toLowerCase().includes(normalizedSearch);
      }));
    }
    if (sortState.key) {
      const sortColumn = normalizedColumns.find((column) => column.key === sortState.key);
      if (sortColumn) {
        output = [...output].sort((a, b) => {
          const rawA = getColumnValue(a, sortColumn);
          const rawB = getColumnValue(b, sortColumn);
          const valueA = safeCellValue(rawA);
          const valueB = safeCellValue(rawB);
          if (React.isValidElement(valueA) || React.isValidElement(valueB)) return 0;
          const numberA = typeof rawA === 'number' ? rawA : Number(String(valueA).replace(/[^\d,.-]/g, '').replace(',', '.'));
          const numberB = typeof rawB === 'number' ? rawB : Number(String(valueB).replace(/[^\d,.-]/g, '').replace(',', '.'));
          if (!Number.isNaN(numberA) && !Number.isNaN(numberB)) return sortState.direction === 'asc' ? numberA - numberB : numberB - numberA;
          return sortState.direction === 'asc' ? String(valueA).localeCompare(String(valueB), 'it') : String(valueB).localeCompare(String(valueA), 'it');
        });
      }
    }
    return output;
  }, [tableRows, normalizedColumns, searchable, search, sortState]);

  return (
    <section className={['enterprise-data-table', compact ? 'is-compact' : '', onRowClick ? 'is-clickable' : '', className].filter(Boolean).join(' ')}>
      {(title || subtitle || searchable) && <div className="enterprise-data-table__header"><div>{title && <h3>{title}</h3>}{subtitle && <p>{subtitle}</p>}</div>{searchable && <label className="enterprise-data-table__search"><span>Cerca</span><input type="search" value={search} placeholder={searchPlaceholder} onChange={(event) => setSearch(event.target.value)} /></label>}</div>}
      <div className="enterprise-data-table__scroll" style={maxHeight ? { maxHeight } : undefined}>
        <table><thead><tr>{normalizedColumns.map((column) => <th key={String(column.key)} style={{ width: column.width, textAlign: column.align }}><button type="button" className={column.sortable ? 'is-sortable' : ''} onClick={() => handleSort(column)} disabled={!column.sortable}><span>{column.label}</span>{sortState.key === column.key && <em>{sortState.direction === 'asc' ? '▲' : '▼'}</em>}</button></th>)}</tr></thead><tbody>{visibleRows.length === 0 ? <tr><td colSpan={normalizedColumns.length || 1} className="enterprise-data-table__empty">{emptyLabel}</td></tr> : visibleRows.map((row, rowIndex) => <tr key={rowId(row, rowIndex, rowKey)} onClick={onRowClick ? () => onRowClick(row) : undefined}>{normalizedColumns.map((column) => { const rawValue = getColumnValue(row, column); const renderedValue = typeof column.render === 'function' ? column.render(rawValue, row, rowIndex) : safeCellValue(rawValue); return <td key={String(column.key)} className={column.className} style={{ textAlign: column.align }}>{safeCellValue(renderedValue)}</td>; })}</tr>)}</tbody></table>
      </div>
    </section>
  );
});

export default EnterpriseDataTable;
