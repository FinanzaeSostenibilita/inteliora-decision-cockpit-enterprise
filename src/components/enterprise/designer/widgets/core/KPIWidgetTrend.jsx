// KPIWidgetTrend.jsx

import React from "react";
import styles from "./KPIWidget.module.css";
import { KPI_TREND } from "./KPIWidget.constants";

export function KPIWidgetTrend({ trend, delta, deltaPercentage }) {
  const label =
    trend === KPI_TREND.UP
      ? "In crescita"
      : trend === KPI_TREND.DOWN
        ? "In calo"
        : "Stabile";

  const symbol =
    trend === KPI_TREND.UP ? "▲" : trend === KPI_TREND.DOWN ? "▼" : "■";

  return (
    <div className={[styles.trend, styles[`trend_${trend}`]].join(" ")}>
      <span className={styles.trendIcon}>{symbol}</span>
      <span>{label}</span>

      {Number.isFinite(deltaPercentage) ? (
        <strong>{deltaPercentage.toFixed(2)}%</strong>
      ) : Number.isFinite(delta) ? (
        <strong>{delta}</strong>
      ) : null}
    </div>
  );
}