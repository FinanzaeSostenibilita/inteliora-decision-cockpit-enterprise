import React, { memo, useMemo } from 'react';
import WidgetCoreRegistry from './WidgetCoreRegistry';

const DefaultWidgetFallback = ({ type, error }) => (
  <div
    role="alert"
    style={{
      width: '100%',
      height: '100%',
      minHeight: 120,
      border: '1px solid #e5e7eb',
      borderRadius: 12,
      padding: 16,
      background: '#fff',
      color: '#111827',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 6,
    }}
  >
    <strong>Widget non disponibile</strong>
    <span>Tipo widget: {type || 'non definito'}</span>
    {error ? <small>{error}</small> : null}
  </div>
);

const normalizeWidgetConfig = widget => {
  if (!widget || typeof widget !== 'object') {
    return {
      type: null,
      props: {},
      data: null,
      state: {},
      bindings: {},
      permissions: {},
      runtimeContext: {},
    };
  }

  return {
    type: widget.type || null,
    props: widget.props || {},
    data: widget.data || null,
    state: widget.state || {},
    bindings: widget.bindings || {},
    permissions: widget.permissions || {},
    runtimeContext: widget.runtimeContext || {},
  };
};

const WidgetRenderer = ({
  widget,
  type,
  props = {},
  data = null,
  state = {},
  bindings = {},
  permissions = {},
  runtimeContext = {},
  designerContext = null,
  dashboardContext = null,
  templateContext = null,
  aiContext = null,
  fallback: FallbackComponent = DefaultWidgetFallback,
  onWidgetEvent,
  onWidgetError,
}) => {
  const normalizedWidget = useMemo(
    () => normalizeWidgetConfig(widget),
    [widget]
  );

  const resolvedType = type || normalizedWidget.type;

  const widgetDefinition = useMemo(() => {
    if (!resolvedType) return null;
    return WidgetCoreRegistry.get(resolvedType);
  }, [resolvedType]);

  const WidgetComponent = widgetDefinition?.component || null;

  const resolvedProps = useMemo(
    () => ({
      ...widgetDefinition?.metadata?.defaultProps,
      ...normalizedWidget.props,
      ...props,
    }),
    [widgetDefinition, normalizedWidget.props, props]
  );

  const rendererPayload = useMemo(
    () => ({
      type: resolvedType,
      definition: widgetDefinition,
      metadata: widgetDefinition?.metadata || null,
      data: data ?? normalizedWidget.data,
      state: {
        ...normalizedWidget.state,
        ...state,
      },
      bindings: {
        ...normalizedWidget.bindings,
        ...bindings,
      },
      permissions: {
        ...normalizedWidget.permissions,
        ...permissions,
      },
      runtimeContext: {
        ...normalizedWidget.runtimeContext,
        ...runtimeContext,
      },
      designerContext,
      dashboardContext,
      templateContext,
      aiContext,
      onWidgetEvent,
      onWidgetError,
    }),
    [
      resolvedType,
      widgetDefinition,
      data,
      normalizedWidget.data,
      normalizedWidget.state,
      state,
      normalizedWidget.bindings,
      bindings,
      normalizedWidget.permissions,
      permissions,
      normalizedWidget.runtimeContext,
      runtimeContext,
      designerContext,
      dashboardContext,
      templateContext,
      aiContext,
      onWidgetEvent,
      onWidgetError,
    ]
  );

  if (!resolvedType) {
    return (
      <FallbackComponent
        type={null}
        error="Missing widget type."
      />
    );
  }

  if (!WidgetComponent) {
    return (
      <FallbackComponent
        type={resolvedType}
        error={`Widget type "${resolvedType}" is not registered.`}
      />
    );
  }

  try {
    return (
      <WidgetComponent
        {...resolvedProps}
        widget={widget}
        widgetType={resolvedType}
        widgetDefinition={widgetDefinition}
        widgetMetadata={widgetDefinition.metadata}
        widgetData={rendererPayload.data}
        widgetState={rendererPayload.state}
        widgetBindings={rendererPayload.bindings}
        widgetPermissions={rendererPayload.permissions}
        runtimeContext={rendererPayload.runtimeContext}
        designerContext={designerContext}
        dashboardContext={dashboardContext}
        templateContext={templateContext}
        aiContext={aiContext}
        onWidgetEvent={onWidgetEvent}
        onWidgetError={onWidgetError}
      />
    );
  } catch (error) {
    if (typeof onWidgetError === 'function') {
      onWidgetError({
        type: resolvedType,
        error,
        widget,
        definition: widgetDefinition,
      });
    }

    return (
      <FallbackComponent
        type={resolvedType}
        error={error?.message || 'Unexpected widget rendering error.'}
      />
    );
  }
};

export default memo(WidgetRenderer);