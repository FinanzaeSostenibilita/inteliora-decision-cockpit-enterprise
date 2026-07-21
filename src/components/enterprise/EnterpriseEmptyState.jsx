import React from "react";

/**
 * EnterpriseEmptyState
 *
 * Stato vuoto riutilizzabile per widget, tabelle, dashboard, moduli e sezioni.
 * Componente UX puro: non accede a dati, servizi, repository o adapter.
 */
export default function EnterpriseEmptyState({
  icon = "∅",
  eyebrow,
  title = "Nessun dato disponibile",
  description = "Non sono presenti informazioni da visualizzare in questa sezione.",
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
  align = "center",
  className = "",
}) {
  const alignmentClass =
    align === "left"
      ? "enterprise-empty-state--left"
      : align === "right"
      ? "enterprise-empty-state--right"
      : "enterprise-empty-state--center";

  return (
    <div
      className={[
        "enterprise-empty-state",
        compact ? "enterprise-empty-state--compact" : "",
        alignmentClass,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="status"
      aria-live="polite"
    >
      {icon && <div className="enterprise-empty-state__icon">{icon}</div>}

      <div className="enterprise-empty-state__content">
        {eyebrow && (
          <div className="enterprise-empty-state__eyebrow">{eyebrow}</div>
        )}

        {title && <h3 className="enterprise-empty-state__title">{title}</h3>}

        {description && (
          <p className="enterprise-empty-state__description">{description}</p>
        )}
      </div>

      {(actionLabel || secondaryActionLabel) && (
        <div className="enterprise-empty-state__actions">
          {actionLabel && typeof onAction === "function" && (
            <button
              type="button"
              className="enterprise-empty-state__button enterprise-empty-state__button--primary"
              onClick={onAction}
            >
              {actionLabel}
            </button>
          )}

          {secondaryActionLabel && typeof onSecondaryAction === "function" && (
            <button
              type="button"
              className="enterprise-empty-state__button enterprise-empty-state__button--secondary"
              onClick={onSecondaryAction}
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}