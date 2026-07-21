export function safeInvoke(fn, ...args) {
  if (typeof fn !== "function") return undefined;
  return fn(...args);
}

export function resolveBindingValue(source, data = {}, runtime = {}) {
  if (typeof source === "function") {
    return source({ data, runtime });
  }

  if (typeof source === "string" && source.startsWith("$")) {
    const path = source.slice(1).split(".");
    return path.reduce((acc, key) => (acc == null ? undefined : acc[key]), {
      data,
      runtime,
      ...data,
    });
  }

  return source;
}

export function formatCardValue(value, format = "auto") {
  if (value === null || value === undefined) return "";

  if (format === "currency") {
    return new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 2,
    }).format(Number(value));
  }

  if (format === "percent") {
    return `${Number(value).toLocaleString("it-IT", { maximumFractionDigits: 2 })}%`;
  }

  if (format === "number") {
    return Number(value).toLocaleString("it-IT");
  }

  if (format === "date") {
    return new Intl.DateTimeFormat("it-IT").format(new Date(value));
  }

  return String(value);
}

export function resolveTrendDirection(delta) {
  const value = Number(delta);
  if (Number.isNaN(value) || value === 0) return "neutral";
  return value > 0 ? "up" : "down";
}

export function resolveConditionalRules(conditions = [], bindings = {}, data = {}, runtime = {}) {
  return conditions.reduce(
    (acc, rule) => {
      const actual = resolveBindingValue(rule.source, { ...data, bindings }, runtime);
      const passed = evaluateCondition(actual, rule.operator, rule.value);

      if (!passed) return acc;

      return {
        ...acc,
        hidden: rule.hidden ?? acc.hidden,
        severity: rule.severity ?? acc.severity,
        style: { ...acc.style, ...(rule.style || {}) },
      };
    },
    { hidden: false, severity: null, style: {} }
  );
}

function evaluateCondition(actual, operator, expected) {
  switch (operator) {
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
      return String(actual ?? "").includes(String(expected));
    case "empty":
      return actual === null || actual === undefined || actual === "";
    case "notEmpty":
      return actual !== null && actual !== undefined && actual !== "";
    default:
      return false;
  }
}

export function buildCardClassName(styles, options) {
  const classes = [
    styles.card,
    styles[`type_${options.type}`],
    styles[`mode_${options.mode}`],
    styles[`state_${options.state}`],
    styles[`severity_${options.severity}`],
  ];

  if (options.compact) classes.push(styles.compact);
  if (options.expanded) classes.push(styles.expanded);
  if (options.customClassName) classes.push(options.customClassName);

  return classes.filter(Boolean).join(" ");
}