// KPIWidget.constants.js

export const KPI_WIDGET_TYPE = "KPIWidget";

export const KPI_WIDGET_SIZE = Object.freeze({
  SMALL: "small",
  MEDIUM: "medium",
  LARGE: "large",
});

export const KPI_WIDGET_VARIANT = Object.freeze({
  DEFAULT: "default",
  COMPACT: "compact",
  EXECUTIVE: "executive",
  FINANCIAL: "financial",
  RISK: "risk",
  ESG: "esg",
});

export const KPI_TREND = Object.freeze({
  UP: "up",
  DOWN: "down",
  STABLE: "stable",
});

export const KPI_STATUS = Object.freeze({
  SUCCESS: "success",
  WARNING: "warning",
  CRITICAL: "critical",
  NEUTRAL: "neutral",
  UNKNOWN: "unknown",
});

export const KPI_STATUS_LABEL = Object.freeze({
  success: "In linea",
  warning: "Attenzione",
  critical: "Critico",
  neutral: "Neutro",
  unknown: "Non disponibile",
});