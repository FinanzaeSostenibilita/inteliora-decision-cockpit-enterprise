import { memo } from 'react';

function EnterpriseWidgetHeader({
  eyebrow,
  title,
  subtitle,
  icon,
  badge,
  status,
  actions,
  compact = false,
}) {
  return (
    <div className={`enterprise-widget-header ${compact ? 'compact' : ''}`}>
      <div className="enterprise-widget-header-main">
        <div className="enterprise-widget-title-row">
          {icon && (
            <span className="enterprise-widget-icon" aria-hidden="true">
              {icon}
            </span>
          )}

          <div>
            {eyebrow && (
              <span className="enterprise-widget-eyebrow">
                {eyebrow}
              </span>
            )}

            <h3>{title}</h3>
          </div>

          {badge && (
            <span className="enterprise-widget-badge">
              {badge}
            </span>
          )}

          {status && (
            <span className={`enterprise-widget-status ${status.type || 'neutral'}`}>
              <i />
              {status.label}
            </span>
          )}
        </div>

        {subtitle && (
          <p>{subtitle}</p>
        )}
      </div>

      {actions && (
        <div className="enterprise-widget-actions">
          {actions}
        </div>
      )}
    </div>
  );
}

export default memo(EnterpriseWidgetHeader);