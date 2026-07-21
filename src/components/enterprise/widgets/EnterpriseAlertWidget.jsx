import EnterpriseWidgetShell from "../base/EnterpriseWidgetShell";
import EnterpriseLoadingState from "../EnterpriseLoadingState";
import EnterpriseEmptyState from "../EnterpriseEmptyState";

export default function EnterpriseAlertWidget({
  title,
  subtitle,
  icon,
  alerts = [],
  actions,
  footer,
  loading = false,
  empty = false,
  className = "",
}) {
  const isEmpty = empty || alerts.length === 0;

  return (
    <EnterpriseWidgetShell
      title={title}
      subtitle={subtitle}
      icon={icon}
      actions={actions}
      footer={footer}
      className={`enterprise-alert-widget ${className}`}
    >
      {loading ? (
        <EnterpriseLoadingState />
      ) : isEmpty ? (
        <EnterpriseEmptyState />
      ) : (
        <div className="enterprise-alert-widget__list">
          {alerts.map((alert, index) => (
            <div
              key={alert.id || index}
              className={`enterprise-alert-widget__item enterprise-alert-widget__item--${
                alert.severity || "neutral"
              }`}
            >
              <strong>{alert.title}</strong>
              {alert.description && <p>{alert.description}</p>}
            </div>
          ))}
        </div>
      )}
    </EnterpriseWidgetShell>
  );
}