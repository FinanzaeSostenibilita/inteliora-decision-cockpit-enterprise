import EnterpriseWidgetShell from "../base/EnterpriseWidgetShell";
import EnterpriseTable from "../EnterpriseTable";
import EnterpriseTableHeader from "../EnterpriseTableHeader";
import EnterpriseTableToolbar from "../EnterpriseTableToolbar";
import EnterpriseLoadingState from "../EnterpriseLoadingState";
import EnterpriseEmptyState from "../EnterpriseEmptyState";

export default function EnterpriseTableWidget({
  title,
  subtitle,
  icon,
  columns = [],
  rows = [],
  header,
  toolbar,
  actions,
  footer,
  loading = false,
  empty = false,
  className = "",
}) {
  const isEmpty = empty || rows.length === 0;

  return (
    <EnterpriseWidgetShell
      title={title}
      subtitle={subtitle}
      icon={icon}
      actions={actions}
      footer={footer}
      className={`enterprise-table-widget ${className}`}
    >
      {header && <EnterpriseTableHeader {...header} />}

      {toolbar && <EnterpriseTableToolbar {...toolbar} />}

      {loading ? (
        <EnterpriseLoadingState />
      ) : isEmpty ? (
        <EnterpriseEmptyState />
      ) : (
        <EnterpriseTable columns={columns} rows={rows} />
      )}
    </EnterpriseWidgetShell>
  );
}