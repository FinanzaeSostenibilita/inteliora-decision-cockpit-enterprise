import React from "react";

const EnterpriseWidgetFooter = ({
    children,
    meta,
    actions
}) => {
    if (!children && !meta && !actions) {
        return null;
    }

    return (
        <footer className="enterprise-widget-footer">
            <div className="enterprise-widget-footer__meta">
                {meta || children}
            </div>

            {actions && (
                <div className="enterprise-widget-footer__actions">
                    {actions}
                </div>
            )}
        </footer>
    );
};

export default EnterpriseWidgetFooter;