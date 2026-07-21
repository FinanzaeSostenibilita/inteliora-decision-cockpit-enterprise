// KPIWidgetSkeleton.jsx

import React from "react";
import styles from "./KPIWidget.module.css";

export function KPIWidgetSkeleton({ size = "medium", className = "", style }) {
  return (
    <section
      className={[
        styles.widget,
        styles.skeleton,
        styles[`size_${size}`],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      aria-busy="true"
      aria-label="Caricamento KPI"
    >
      <div className={styles.skeletonHeader} />
      <div className={styles.skeletonValue} />
      <div className={styles.skeletonFooter} />
    </section>
  );
}