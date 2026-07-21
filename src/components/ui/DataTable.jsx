import EnterpriseDataTable from './EnterpriseDataTable';

export default function DataTable({ columns, rows, onRowClick, title, subtitle, pageSize, exportName }) {
  return <EnterpriseDataTable columns={columns} rows={rows} onRowClick={onRowClick} title={title} subtitle={subtitle} pageSize={pageSize} exportName={exportName} />;
}
