// KPIWidgetBody.jsx

import React from "react";
import styles from "./KPIWidget.module.css";

export function KPIWidgetBody({
  value,
  unit,
  progress,
  targetValue,
  formattedTargetValue,
}) {
  return (
    <main className={styles.body}>
      <div className={styles.valueRow}>
        <span className={styles.value}>{value}</span>
        {unit ? <span className={styles.unit}>{unit}</span> : null}
      </div>

      {Number.isFinite(progress) ? (
        <div className={styles.progressWrapper}>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressBar}
              style={{ width: `${Math.max(0, Math.min(progress, 100))}%` }}
            />
          </div>

          {targetValue !== undefined && targetValue !== null ? (
            <span className={styles.target}>
              Target: {formattedTargetValue}
            </span>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}