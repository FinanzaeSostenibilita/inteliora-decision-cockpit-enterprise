import React from "react";

const EnterpriseWidgetHeader = ({
    eyebrow,
    title,
    subtitle,
    badge,
    status = "neutral",
    actions,
    draggable = false
}) => {
    return (
        <header className="enterprise-widget-header">
            <div className="enterprise-widget-header__left">
                {draggable && (
                    <span className="enterprise-widget-drag-handle" aria-hidden="true">
                        ⋮⋮
                    </span>
                )}

                <div className="enterprise-widget-header__text">
                    {eyebrow && (
                        <div className="enterprise-widget-eyebrow">
                            {eyebrow}
                        </div>
                    )}

                    {title && (
                        <h3 className="enterprise-widget-title">
                            {title}
                        </h3>
                    )}

                    {subtitle && (
                        <p className="enterprise-widget-subtitle">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>

            <div className="enterprise-widget-header__right">
                {badge && (
                    <span className={`enterprise-widget-badge enterprise-widget-badge--${status}`}>
                        {badge}
                    </span>
                )}

                {actions && (
                    <div className="enterprise-widget-actions">
                        {actions}
                    </div>
                )}
            </div>
        </header>
    );
};

export default EnterpriseWidgetHeader;