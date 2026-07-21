import EnterpriseWidgetShell from "../base/EnterpriseWidgetShell";
import EnterpriseLoadingState from "../EnterpriseLoadingState";
import EnterpriseEmptyState from "../EnterpriseEmptyState";

export default function EnterpriseTimelineWidget({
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
            className={`enterprise-timeline-widget ${className}`}
        >
            {loading ? (
                <EnterpriseLoadingState />
            ) : empty ? (
                <EnterpriseEmptyState />
            ) : (
                children
            )}
        </EnterpriseWidgetShell>
    );
}