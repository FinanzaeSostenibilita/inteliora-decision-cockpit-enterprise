import React from "react";

/**
 * EnterpriseLoadingState
 *
 * Stato di caricamento riutilizzabile per widget, tabelle, grafici e sezioni.
 * Componente UX puro: non accede a dati, servizi, repository o adapter.
 */
export default function EnterpriseLoadingState({
  title = "Caricamento in corso",
  description = "Stiamo preparando le informazioni richieste.",
  variant = "default",
  rows = 4,
  compact = false,
  className = "",
}) {
  const safeRows = Math.max(1, Math.min(Number(rows) || 4, 12));

  return (
    <div
      className={[
        "enterprise-loading-state",
        `enterprise-loading-state--${variant}`,
        compact ? "enterprise-loading-state--compact" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="enterprise-loading-state__header">
        <div className="enterprise-loading-state__spinner" aria-hidden="true" />

        <div className="enterprise-loading-state__copy">
          {title && <h3 className="enterprise-loading-state__title">{title}</h3>}

          {description && (
            <p className="enterprise-loading-state__description">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="enterprise-loading-state__skeleton" aria-hidden="true">
        {Array.from({ length: safeRows }).map((_, index) => (
          <div
            key={`enterprise-loading-row-${index}`}
            className="enterprise-loading-state__row"
          >
            <span className="enterprise-loading-state__bar enterprise-loading-state__bar--wide" />
            <span className="enterprise-loading-state__bar enterprise-loading-state__bar--medium" />
            <span className="enterprise-loading-state__bar enterprise-loading-state__bar--short" />
          </div>
        ))}
      </div>
    </div>
  );
}