/**
 * ============================================================
 * Inteliora® Enterprise 2.0
 * Core Enterprise Framework
 *
 * repositoryHelpers.js
 * Utility condivise per repository, services e adapters.
 * ============================================================
 */

export const STATUS_META = {
  Healthy: {
    label: "Healthy",
    color: "#35D06F",
    severity: 1,
  },
  Watch: {
    label: "Watch",
    color: "#FF8A00",
    severity: 2,
  },
  Critical: {
    label: "Critical",
    color: "#FF3B30",
    severity: 3,
  },
  Blocked: {
    label: "Blocked",
    color: "#5B6475",
    severity: 4,
  },
};

export const RISK_CLASS_META = {
  Low: {
    label: "Low",
    color: "#35D06F",
    severity: 1,
  },
  Medium: {
    label: "Medium",
    color: "#FF8A00",
    severity: 2,
  },
  High: {
    label: "High",
    color: "#FF3B30",
    severity: 3,
  },
  Critical: {
    label: "Critical",
    color: "#5B6475",
    severity: 4,
  },
};

export function toArray(value) {
  return Array.isArray(value) ? value : [];
}

export function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function toText(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

export function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, toNumber(value)));
}

export function average(values = []) {
  const numbers = values.map((value) => toNumber(value)).filter(Number.isFinite);
  if (!numbers.length) return 0;

  return Math.round(
    numbers.reduce((sum, value) => sum + value, 0) / numbers.length
  );
}

export function sum(values = []) {
  return values.reduce((total, value) => total + toNumber(value), 0);
}

export function formatCurrency(value) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(toNumber(value));
}

export function formatNumber(value) {
  return new Intl.NumberFormat("it-IT").format(toNumber(value));
}

export function formatPercent(value) {
  return `${toNumber(value).toFixed(1).replace(".", ",")}%`;
}

export function getStatusMeta(status) {
  return STATUS_META[status] || STATUS_META.Watch;
}

export function getRiskClass(risk) {
  const value = toNumber(risk);

  if (value >= 85) return "Critical";
  if (value >= 70) return "High";
  if (value >= 40) return "Medium";
  return "Low";
}

export function getRiskClassMeta(riskClass) {
  return RISK_CLASS_META[riskClass] || RISK_CLASS_META.Medium;
}

export function getExpectedLoss(company) {
  const exposure = toNumber(company?.exposure);
  const risk = toNumber(company?.risk);
  const lgd = company?.status === "Blocked" ? 0.72 : 0.45;

  return Math.round(exposure * (risk / 100) * lgd);
}

export function getAgeing90(company) {
  return toNumber(company?.ageing?.days90);
}

export function normalizeSearchText(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

export function includesSearch(value, query) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  return normalizeSearchText(value).includes(normalizedQuery);
}

export function sortByNumber(items = [], selector, direction = "desc") {
  const multiplier = direction === "asc" ? 1 : -1;

  return [...items].sort((a, b) => {
    const valueA = toNumber(
      typeof selector === "function" ? selector(a) : a?.[selector]
    );
    const valueB = toNumber(
      typeof selector === "function" ? selector(b) : b?.[selector]
    );

    return (valueA - valueB) * multiplier;
  });
}

export function groupBy(items = [], selector) {
  return items.reduce((groups, item) => {
    const key =
      typeof selector === "function" ? selector(item) : item?.[selector];

    const groupKey = key || "Non classificato";

    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }

    groups[groupKey].push(item);
    return groups;
  }, {});
}