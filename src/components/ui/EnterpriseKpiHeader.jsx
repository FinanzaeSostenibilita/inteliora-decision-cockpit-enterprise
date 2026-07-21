import { memo } from 'react';

function EnterpriseKpiHeader({
  label,
  value,
  delta,
  deltaType = 'neutral',
  helper,
  icon,
  benchmark,
}) {
  return (
    <div className="enterprise-kpi-header">
      <div className="enterprise-kpi-header-top">
        <div>
          <span className="enterprise-kpi-label">
            {label}
          </span>

          <strong className="enterprise-kpi-value">
            {value}
          </strong>
        </div>

        {icon && (
          <span className="enterprise-kpi-icon" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>

      <div className="enterprise-kpi-footer">
        {delta && (
          <span className={`enterprise-kpi-delta ${deltaType}`}>
            {delta}
          </span>
        )}

        {benchmark && (
          <span className="enterprise-kpi-benchmark">
            {benchmark}
          </span>
        )}
      </div>

      {helper && (
        <p className="enterprise-kpi-helper">
          {helper}
        </p>
      )}
    </div>
  );
}

export default memo(EnterpriseKpiHeader);