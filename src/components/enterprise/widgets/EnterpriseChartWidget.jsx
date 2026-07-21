import EnterpriseWidgetShell from "../base/EnterpriseWidgetShell";
import EnterpriseLoadingState from "../EnterpriseLoadingState";
import EnterpriseEmptyState from "../EnterpriseEmptyState";

export default function EnterpriseChartWidget({
  title,
  subtitle,
  icon,
  children,
  actions,
  footer,
  loading = false,
  empty = false,
  className = "",
}) {
  return (
    <EnterpriseWidgetShell
      title={title}
      subtitle={subtitle}
      icon={icon}
      actions={actions}
      footer={footer}
      className={`enterprise-chart-widget ${className}`}
    >
      {loading ? (
        <EnterpriseLoadingState />
      ) : empty || !children ? (
        <EnterpriseEmptyState />
      ) : (
        <div className="enterprise-chart-widget__body">{children}</div>
      )}
    </EnterpriseWidgetShell>
  );
}