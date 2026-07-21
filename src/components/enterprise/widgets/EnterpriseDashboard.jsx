import React from "react";
import EnterpriseDashboardEngine from "./EnterpriseDashboardEngine";

const EnterpriseDashboard = ({
    widgets = [],
    columns = 12,
    gap = 20,
    title,
    subtitle,
    actions,
    className = ""
}) => {
    return (
        <section
            className={[
                "enterprise-dashboard",
                className
            ].filter(Boolean).join(" ")}
        >
            {(title || subtitle || actions) && (
                <header className="enterprise-dashboard-header">
                    <div>
                        {title && (
                            <h2 className="enterprise-dashboard-title">
                                {title}
                            </h2>
                        )}

                        {subtitle && (
                            <p className="enterprise-dashboard-subtitle">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {actions && (
                        <div className="enterprise-dashboard-actions">
                            {actions}
                        </div>
                    )}
                </header>
            )}

            <EnterpriseDashboardEngine
                widgets={widgets}
                columns={columns}
                gap={gap}
            />
        </section>
    );
};

export default EnterpriseDashboard;