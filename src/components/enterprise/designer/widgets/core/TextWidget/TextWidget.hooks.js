import { useMemo, useCallback } from "react";
import { createTextWidgetSchema, TEXT_WIDGET_STATES } from "./TextWidget.schema";
import {
  buildClassName,
  formatTextValue,
  getPathValue,
  resolveConditionalStyle,
  shouldRender,
} from "./TextWidget.utils";

export function useEnterpriseTextWidget(props = {}) {
  const schema = useMemo(() => createTextWidgetSchema(props), [props]);

  const context = useMemo(
    () => ({
      data: props.data || {},
      runtime: props.runtime || {},
      kpi: props.kpi || {},
      state: props.state || {},
      widget: schema,
    }),
    [props.data, props.runtime, props.kpi, props.state, schema]
  );

  const visible = useMemo(
    () => shouldRender(schema.conditionalRendering, context),
    [schema.conditionalRendering, context]
  );

  const rawValue = useMemo(() => {
    if (!visible) return "";

    if (schema.localization?.enabled && props.localization?.translate) {
      return props.localization.translate(
        schema.localization.key,
        schema.localization.namespace,
        schema.localization.fallback
      );
    }

    if (schema.runtimeBinding?.enabled) {
      return getPathValue(
        props.runtime,
        schema.runtimeBinding.key,
        schema.runtimeBinding.fallback
      );
    }

    if (schema.kpiBinding?.enabled) {
      return getPathValue(
        props.kpi,
        schema.kpiBinding.metric || schema.kpiBinding.kpiId,
        schema.kpiBinding.fallback
      );
    }

    if (schema.binding?.enabled) {
      const bound = getPathValue(
        props.data,
        schema.binding.path,
        schema.binding.fallback
      );

      return typeof schema.binding.transform === "function"
        ? schema.binding.transform(bound, context)
        : bound;
    }

    return schema.value ?? schema.defaultValue ?? "";
  }, [visible, schema, props.localization, props.runtime, props.kpi, props.data, context]);

  const formattedValue = useMemo(() => {
    const formatted = formatTextValue(rawValue, schema.formatting);
    return `${schema.prefix || ""}${formatted}${schema.suffix || ""}`;
  }, [rawValue, schema.formatting, schema.prefix, schema.suffix]);

  const state = useMemo(() => {
    if (schema.disabled) return TEXT_WIDGET_STATES.DISABLED;
    if (schema.readonly) return TEXT_WIDGET_STATES.READONLY;
    if (props.error) return TEXT_WIDGET_STATES.ERROR;
    if (props.loading) return TEXT_WIDGET_STATES.LOADING;
    if (!formattedValue) return TEXT_WIDGET_STATES.EMPTY;
    if (props.selected) return TEXT_WIDGET_STATES.SELECTED;
    return TEXT_WIDGET_STATES.DEFAULT;
  }, [schema.disabled, schema.readonly, props.error, props.loading, props.selected, formattedValue]);

  const displayedValue = useMemo(() => {
    if (state === TEXT_WIDGET_STATES.LOADING) return schema.states.loadingText;
    if (state === TEXT_WIDGET_STATES.ERROR) return schema.states.errorText;
    if (state === TEXT_WIDGET_STATES.EMPTY) return schema.states.emptyText;
    return formattedValue;
  }, [state, schema.states, formattedValue]);

  const conditionalStyle = useMemo(
    () => resolveConditionalStyle(schema.conditionalStyling, context),
    [schema.conditionalStyling, context]
  );

  const style = useMemo(
    () => ({
      textAlign: schema.style.align,
      fontWeight: schema.style.fontWeight,
      fontSize: schema.style.fontSize,
      color: schema.style.color,
      backgroundColor: schema.style.backgroundColor,
      WebkitLineClamp: schema.truncate && schema.maxLines ? schema.maxLines : undefined,
      ...conditionalStyle,
      ...(props.style || {}),
    }),
    [schema.style, schema.truncate, schema.maxLines, conditionalStyle, props.style]
  );

  const copyToClipboard = useCallback(() => {
    if (!schema.allowCopy || !navigator?.clipboard) return;

    navigator.clipboard.writeText(String(displayedValue));

    props.clipboardEngine?.copy?.({
      widgetId: schema.id,
      type: "text",
      value: displayedValue,
    });

    schema.events.onCopy?.(displayedValue);
  }, [schema, displayedValue, props.clipboardEngine]);

  const emit = useCallback(
    (name, event) => {
      props.runtimeEngine?.emit?.(`TextWidget.${name}`, {
        widgetId: schema.id,
        value: displayedValue,
        event,
      });

      props.historyEngine?.record?.({
        widgetId: schema.id,
        action: name,
        value: displayedValue,
        timestamp: Date.now(),
      });

      schema.events[name]?.(event, displayedValue);
    },
    [props.runtimeEngine, props.historyEngine, schema, displayedValue]
  );

  const events = {
    onClick: (event) => {
      copyToClipboard();
      emit("onClick", event);
    },
    onDoubleClick: (event) => emit("onDoubleClick", event),
    onMouseEnter: (event) => emit("onMouseEnter", event),
    onMouseLeave: (event) => emit("onMouseLeave", event),
    onFocus: (event) => emit("onFocus", event),
    onBlur: (event) => emit("onBlur", event),
  };

  return {
    id: schema.id,
    domId: schema.id ? `text-widget-${schema.id}` : undefined,
    schema,
    context,
    visible,
    value: displayedValue,
    rawValue,
    variant: schema.variant,
    mode: schema.mode,
    textType: schema.textType,
    markdown: schema.markdown,
    htmlSafe: schema.htmlSafe,
    icon: schema.icon,
    badge: schema.badge,
    statusIndicator: schema.statusIndicator,
    truncate: schema.truncate,
    multiline: schema.multiline,
    maxLines: schema.maxLines,
    disabled: schema.disabled,
    readonly: schema.readonly,
    selected: props.selected,
    state,
    role: schema.accessibility.role,
    ariaLabel: schema.accessibility.ariaLabel || String(displayedValue),
    tabIndex: schema.accessibility.focusable ? 0 : undefined,
    style,
    events,
    className: buildClassName([
      "idc-text-widget",
      `idc-text-widget--${schema.variant}`,
      `idc-text-widget--${schema.mode}`,
      `idc-text-widget--${state}`,
      schema.truncate && "idc-text-widget--truncate",
      !schema.multiline && "idc-text-widget--singleline",
      schema.allowCopy && "idc-text-widget--copyable",
      props.className,
    ]),
  };
}