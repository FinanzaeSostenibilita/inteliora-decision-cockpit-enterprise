import EnterpriseWidgetShell from "../base/EnterpriseWidgetShell";
import EnterpriseLoadingState from "../EnterpriseLoadingState";
import EnterpriseEmptyState from "../EnterpriseEmptyState";

export default function EnterpriseInsightWidget({
  title,
  subtitle,
  icon,
  insight,
  description,
  severity = "neutral",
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
      className={`enterprise-insight-widget enterprise-insight-widget--${severity} ${className}`}
    >
      {loading ? (
        <EnterpriseLoadingState />
      ) : empty || !insight ? (
        <EnterpriseEmptyState />
      ) : (
        <div className="enterprise-insight-widget__content">
          <strong>{insight}</strong>
          {description && <p>{description}</p>}
        </div>
      )}
    </EnterpriseWidgetShell>
  );
}