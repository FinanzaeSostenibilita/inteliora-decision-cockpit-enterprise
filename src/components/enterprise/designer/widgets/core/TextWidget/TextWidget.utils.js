export function getPathValue(source, path, fallback = null) {
  if (!source || !path) return fallback;

  return String(path)
    .split(".")
    .reduce((acc, key) => {
      if (acc && Object.prototype.hasOwnProperty.call(acc, key)) {
        return acc[key];
      }

      return fallback;
    }, source);
}

export function sanitizeHtml(value) {
  if (value === null || value === undefined) return "";

  const html = String(value);

  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .replace(/on\w+='[^']*'/gi, "")
    .replace(/javascript:/gi, "");
}

export function formatTextValue(value, formatting = {}) {
  if (value === null || value === undefined || value === "") return "";

  const locale = formatting.locale || "it-IT";

  switch (formatting.type) {
    case "number":
      return new Intl.NumberFormat(locale, {
        minimumFractionDigits: formatting.minimumFractionDigits ?? undefined,
        maximumFractionDigits: formatting.maximumFractionDigits ?? undefined,
      }).format(Number(value));

    case "currency":
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: formatting.currency || "EUR",
        minimumFractionDigits: formatting.minimumFractionDigits ?? undefined,
        maximumFractionDigits: formatting.maximumFractionDigits ?? undefined,
      }).format(Number(value));

    case "percent":
      return new Intl.NumberFormat(locale, {
        style: "percent",
        minimumFractionDigits: formatting.minimumFractionDigits ?? 0,
        maximumFractionDigits: formatting.maximumFractionDigits ?? 2,
      }).format(Number(value));

    case "date":
      return new Intl.DateTimeFormat(locale, {
        dateStyle: formatting.dateStyle || "medium",
        timeStyle: formatting.timeStyle || undefined,
      }).format(new Date(value));

    default:
      return String(value);
  }
}

export function evaluateCondition(condition, context = {}) {
  if (!condition || !condition.path || !condition.operator) return true;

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
    case "contains":
      return String(actual).includes(String(expected));
    case "exists":
      return actual !== null && actual !== undefined;
    default:
      return true;
  }
}

export function resolveConditionalStyle(rules = [], context = {}) {
  return rules.reduce((acc, rule) => {
    if (evaluateCondition(rule.condition, context)) {
      return { ...acc, ...(rule.style || {}) };
    }

    return acc;
  }, {});
}

export function shouldRender(rules = [], context = {}) {
  if (!Array.isArray(rules) || rules.length === 0) return true;
  return rules.every((rule) => evaluateCondition(rule, context));
}

export function buildClassName(parts) {
  return parts.filter(Boolean).join(" ");
}