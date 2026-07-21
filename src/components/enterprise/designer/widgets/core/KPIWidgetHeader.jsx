// KPIWidgetHeader.jsx

import React from "react";
import styles from "./KPIWidget.module.css";

export function KPIWidgetHeader({
  title,
  subtitle,
  actions = [],
  locked = false,
  disabled = false,
  onAction,
  onRefresh,
}) {
  return (
    <header className={styles.header}>
      <div className={styles.titleGroup}>
        <h3 className={styles.title}>{title}</h3>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </div>

      <div className={styles.actions}>
        {onRefresh ? (
          <button
            type="button"
            className={styles.actionButton}
            onClick={(event) => {
              event.stopPropagation();
              onRefresh();
            }}
            disabled={disabled || locked}
            aria-label="Aggiorna KPI"
          >
            ↻
          </button>
        ) : null}

        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={styles.actionButton}
            onClick={(event) => {
              event.stopPropagation();
              onAction(action);
            }}
            disabled={disabled || locked || action.disabled}
            aria-label={action.label}
            title={action.label}
          >
            {action.icon || action.label}
          </button>
        ))}
      </div>
    </header>
  );
}