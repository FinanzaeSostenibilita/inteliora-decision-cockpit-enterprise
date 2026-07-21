import EnterpriseWidgetShell from "../base/EnterpriseWidgetShell";
import EnterpriseKpiCard from "../EnterpriseKpiCard";
import EnterpriseLoadingState from "../EnterpriseLoadingState";
import EnterpriseEmptyState from "../EnterpriseEmptyState";

export default function EnterpriseKPIWidget({
  title,
  subtitle,
  icon,
  value,
  label,
  trend,
  variant = "default",
  loading = false,
  empty = false,
  actions,
  footer,
  className = "",
}) {
  return (
    <EnterpriseWidgetShell
      title={title}
      subtitle={subtitle}
      icon={icon}
      actions={actions}
      footer={footer}
      className={`enterprise-kpi-widget ${className}`}
    >
      {loading ? (
        <EnterpriseLoadingState />
      ) : empty ? (
        <EnterpriseEmptyState />
      ) : (
        <EnterpriseKpiCard
          value={value}
          label={label}
          trend={trend}
          variant={variant}
        />
      )}
    </EnterpriseWidgetShell>
  );
}