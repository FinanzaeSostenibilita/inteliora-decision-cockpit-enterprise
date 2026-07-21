// ImageWidget.utils.js
export function getPathValue(source, path) {
  if (!source || !path || typeof path !== "string") return undefined;

  return path
    .replace(/\[(\w+)\]/g, ".$1")
    .split(".")
    .filter(Boolean)
    .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), source);
}

export function interpolateText(template, context) {
  if (typeof template !== "string") return template;

  return template.replace(/\{\{\s*([^}]+)\s*\}\}/g, (_, expression) => {
    const value = getPathValue(context, expression.trim());
    return value === undefined || value === null ? "" : String(value);
  });
}

export async function copyTextToClipboard(value, clipboardEngine) {
  if (clipboardEngine?.copy) {
    return clipboardEngine.copy(value);
  }

  if (navigator?.clipboard?.writeText) {
    return navigator.clipboard.writeText(value);
  }

  const element = document.createElement("textarea");
  element.value = value;
  element.setAttribute("readonly", "");
  element.style.position = "absolute";
  element.style.left = "-9999px";
  document.body.appendChild(element);
  element.select();
  document.execCommand("copy");
  document.body.removeChild(element);
}

export async function downloadImageAsset({ src, filename }) {
  const response = await fetch(src);
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(objectUrl);
}

export function emitImageWidgetEvent({ type, widgetId, payload, engines, runtime, onEvent }) {
  const event = {
    type,
    widgetId,
    payload,
    runtime,
    timestamp: new Date().toISOString(),
  };

  engines?.runtime?.emit?.(type, event);
  engines?.persistence?.touch?.(widgetId, event);
  onEvent?.(event);

  return event;
}

export function resolveConditionalClassName({ conditions = [], data, kpi, runtime }) {
  return conditions
    .filter((condition) => evaluateCondition(condition, { data, kpi, runtime }))
    .map((condition) => condition.className)
    .filter(Boolean)
    .join(" ");
}

export function resolveConditionalStyle({ conditions = [], data, kpi, runtime }) {
  return conditions
    .filter((condition) => evaluateCondition(condition, { data, kpi, runtime }))
    .reduce((acc, condition) => ({ ...acc, ...(condition.style || {}) }), {});
}

function evaluateCondition(condition, context) {
  if (!condition) return false;

  if (typeof condition.when === "function") {
    return Boolean(condition.when(context));
  }

  const actual = getPathValue(context, condition.path);
  const expected = condition.value;

  switch (condition.operator) {
    case "eq":
      return actual === expected;
    case "neq":
      return actual !== expected;
    case "gt":
      return Number(actual) > Number(expected);
    case "gte":
      return Number(actual) >= Number(expected);
    case "lt":
      return Number(actual) < Number(expected);
    case "lte":
      return Number(actual) <= Number(expected);
    case "includes":
      return String(actual || "").includes(String(expected || ""));
    case "exists":
      return actual !== undefined && actual !== null && actual !== "";
    default:
      return Boolean(actual);
  }
}