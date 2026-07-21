// KPIWidgetStatus.jsx

import React from "react";
import styles from "./KPIWidget.module.css";

export function KPIWidgetStatus({ status, label }) {
  return (
    <div className={[styles.status, styles[`status_${status}`]].join(" ")}>
      <span className={styles.statusDot} />
      <span>{label}</span>
    </div>
  );
}