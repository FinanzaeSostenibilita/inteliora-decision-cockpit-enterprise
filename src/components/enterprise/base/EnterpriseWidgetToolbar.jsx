import React from "react";

const EnterpriseWidgetToolbar = ({
    filters,
    actions,
    timestamp,
    density = "default"
}) => {
    if (!filters && !actions && !timestamp) {
        return null;
    }

    return (
        <div className={`enterprise-widget-toolbar enterprise-widget-toolbar--${density}`}>
            <div className="enterprise-widget-toolbar__filters">
                {filters}
            </div>

            <div className="enterprise-widget-toolbar__actions">
                {timestamp && (
                    <span className="enterprise-widget-timestamp">
                        {timestamp}
                    </span>
                )}

                {actions}
            </div>
        </div>
    );
};

export default EnterpriseWidgetToolbar;