// KPIWidget.utils.js

import {
  KPI_STATUS,
  KPI_STATUS_LABEL,
  KPI_TREND,
} from "./KPIWidget.constants";

export function toNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function calculateDelta(value, previousValue) {
  const current = toNumber(value);
  const previous = toNumber(previousValue);

  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;

  return current - previous;
}

export function calculateDeltaPercentage(value, previousValue) {
  const current = toNumber(value);
  const previous = toNumber(previousValue);

  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null;
  }

  return ((current - previous) / Math.abs(previous)) * 100;
}

export function calculateProgress(value, targetValue) {
  const current = toNumber(value);
  const target = toNumber(targetValue);

  if (!Number.isFinite(current) || !Number.isFinite(target) || target === 0) {
    return null;
  }

  return (current / target) * 100;
}

export function resolveKPITrend(delta) {
  if (!Number.isFinite(delta)) return KPI_TREND.STABLE;
  if (delta > 0) return KPI_TREND.UP;
  if (delta < 0) return KPI_TREND.DOWN;
  return KPI_TREND.STABLE;
}

export function resolveKPIStatus(value, thresholds = {}) {
  const current = toNumber(value);

  if (!Number.isFinite(current)) return KPI_STATUS.UNKNOWN;

  const {
    criticalBelow,
    warningBelow,
    successAbove,
    criticalAbove,
    warningAbove,
  } = thresholds;

  if (Number.isFinite(criticalBelow) && current < criticalBelow) {
    return KPI_STATUS.CRITICAL;
  }

  if (Number.isFinite(warningBelow) && current < warningBelow) {
    return KPI_STATUS.WARNING;
  }

  if (Number.isFinite(criticalAbove) && current > criticalAbove) {
    return KPI_STATUS.CRITICAL;
  }

  if (Number.isFinite(warningAbove) && current > warningAbove) {
    return KPI_STATUS.WARNING;
  }

  if (Number.isFinite(successAbove) && current >= successAbove) {
    return KPI_STATUS.SUCCESS;
  }

  return KPI_STATUS.NEUTRAL;
}

export function resolveStatusLabel(status) {
  return KPI_STATUS_LABEL[status] || KPI_STATUS_LABEL.unknown;
}

export function formatKPIValue(value, { unit, formatter } = {}) {
  if (typeof formatter === "function") {
    return formatter(value, { unit });
  }

  const numericValue = toNumber(value);

  if (Number.isFinite(numericValue)) {
    return new Intl.NumberFormat("it-IT", {
      maximumFractionDigits: 2,
    }).format(numericValue);
  }

  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value);
}