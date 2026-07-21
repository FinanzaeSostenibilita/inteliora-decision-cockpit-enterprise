import React from "react";

/**
 * EnterpriseTableHeader
 *
 * Header UX riutilizzabile per sezioni tabellari Enterprise.
 * Componente puro: non accede a dati, servizi o Core.
 */
export default function EnterpriseTableHeader({
  eyebrow,
  title = "Tabella dati",
  description,
  meta,
  stats = [],
  actions,
  compact = false,
  className = "",
}) {
  const hasStats = Array.isArray(stats) && stats.length > 0;

  return (
    <div
      className={[
        "enterprise-table-header",
        compact ? "enterprise-table-header--compact" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="enterprise-table-header__main">
        <div className="enterprise-table-header__copy">
          {eyebrow && (
            <div className="enterprise-table-header__eyebrow">{eyebrow}</div>
          )}

          <div className="enterprise-table-header__title-row">
            {title && <h2 className="enterprise-table-header__title">{title}</h2>}
            {meta && <span className="enterprise-table-header__meta">{meta}</span>}
          </div>

          {description && (
            <p className="enterprise-table-header__description">{description}</p>
          )}
        </div>

        {actions && (
          <div className="enterprise-table-header__actions">{actions}</div>
        )}
      </div>

      {hasStats && (
        <div className="enterprise-table-header__stats">
          {stats.map((stat, index) => (
            <div
              key={stat.key || stat.label || `enterprise-table-header-stat-${index}`}
              className="enterprise-table-header__stat"
            >
              <span className="enterprise-table-header__stat-label">
                {stat.label}
              </span>
              <strong className="enterprise-table-header__stat-value">
                {stat.value}
              </strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}