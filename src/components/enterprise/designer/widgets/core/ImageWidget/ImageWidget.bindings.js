// ImageWidget.bindings.js
import { getPathValue, interpolateText } from "./ImageWidget.utils";

export function resolveImageBindings({ config, data, kpi, runtime, locale }) {
  const context = { data, kpi, runtime, locale };

  return {
    title: resolveBinding(config.bindings.title, context, config.title),
    caption: resolveBinding(config.bindings.caption, context, config.caption),
    alt: resolveBinding(config.bindings.alt, context, config.alt),
    badge: resolveBinding(config.bindings.badge, context, config.badge?.label),
    kpi: resolveBinding(config.bindings.kpi, context, null),
    runtime: resolveBinding(config.bindings.runtime, context, null),
  };
}

export function resolveImageSource({ config, bindings, data, kpi, runtime }) {
  const context = { data, kpi, runtime, bindings };

  let src = config.src;

  if (config.type === "data-bound") {
    src = getPathValue(data, config.bindings.src);
  }

  if (config.type === "runtime-bound") {
    src = getPathValue(runtime, config.bindings.runtime || config.bindings.src);
  }

  if (config.type === "kpi-bound") {
    src = getPathValue(kpi, config.bindings.kpi || config.bindings.src);
  }

  if (config.type === "dynamic") {
    src = interpolateText(config.src, context);
  }

  if (config.type === "base64" && src && !src.startsWith("data:image")) {
    src = `data:image/png;base64,${src}`;
  }

  return {
    src: src || config.placeholderSrc || config.fallbackSrc || "",
    fallbackSrc: config.fallbackSrc,
    placeholderSrc: config.placeholderSrc,
    srcSet: config.srcSet,
    sizes: config.sizes,
    sourceType: config.type,
  };
}

export function resolveImageState({
  config,
  imageSource,
  validation,
  readonly,
  disabled,
  selected,
}) {
  if (!validation.valid) {
    return {
      status: "error",
      readonly,
      disabled,
      selected,
      errors: validation.errors,
    };
  }

  if (disabled) {
    return {
      status: "disabled",
      readonly,
      disabled,
      selected,
      errors: [],
    };
  }

  if (!imageSource?.src) {
    return {
      status: "empty",
      readonly,
      disabled,
      selected,
      errors: [],
    };
  }

  return {
    status: selected ? "selected" : "ready",
    readonly,
    disabled,
    selected,
    errors: [],
  };
}

export function resolveImageAccessibility({ config, bindings, imageSource, state }) {
  return {
    alt:
      bindings.alt ||
      config.alt ||
      bindings.title ||
      config.title ||
      imageSource?.sourceType ||
      "Inteliora image widget",
    title: bindings.title || config.title || "",
    ariaDisabled: state.disabled,
    ariaReadonly: state.readonly,
  };
}

function resolveBinding(binding, context, fallback) {
  if (!binding) return fallback;

  if (typeof binding === "function") {
    return binding(context);
  }

  if (typeof binding === "string") {
    const value = getPathValue(context, binding);
    return value ?? interpolateText(binding, context) ?? fallback;
  }

  return fallback;
}