import React from "react";
import EnterpriseWidgetHeader from "./EnterpriseWidgetHeader";
import EnterpriseWidgetToolbar from "./EnterpriseWidgetToolbar";
import EnterpriseWidgetFooter from "./EnterpriseWidgetFooter";

const EnterpriseWidgetShell = ({
    eyebrow,
    title,
    subtitle,
    badge,
    status = "neutral",
    density = "default",
    className = "",
    headerActions,
    toolbarFilters,
    toolbarActions,
    timestamp,
    footer,
    footerMeta,
    footerActions,
    draggable = false,
    resizable = false,
    children
}) => {
    return (
        <section
            className={[
                "enterprise-widget-shell",
                `enterprise-widget-shell--${status}`,
                `enterprise-widget-shell--density-${density}`,
                resizable ? "enterprise-widget-shell--resizable" : "",
                className
            ].filter(Boolean).join(" ")}
        >
            <EnterpriseWidgetHeader
                eyebrow={eyebrow}
                title={title}
                subtitle={subtitle}
                badge={badge}
                status={status}
                actions={headerActions}
                draggable={draggable}
            />

            <EnterpriseWidgetToolbar
                filters={toolbarFilters}
                actions={toolbarActions}
                timestamp={timestamp}
                density={density}
            />

            <div className="enterprise-widget-shell__body">
                {children}
            </div>

            <EnterpriseWidgetFooter
                meta={footerMeta}
                actions={footerActions}
            >
                {footer}
            </EnterpriseWidgetFooter>

            {resizable && (
                <span className="enterprise-widget-resize-handle" aria-hidden="true" />
            )}
        </section>
    );
};

export default EnterpriseWidgetShell;