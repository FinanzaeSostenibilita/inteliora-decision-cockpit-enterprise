// ImageWidget.jsx
import React, { memo, useCallback, useMemo, useState } from "react";
import "./ImageWidget.css";

import {
  IMAGE_WIDGET_DEFAULTS,
  normalizeImageWidgetConfig,
  validateImageWidgetConfig,
} from "./ImageWidget.schema";

import {
  resolveImageSource,
  resolveImageBindings,
  resolveImageState,
  resolveImageAccessibility,
} from "./ImageWidget.bindings";

import { EnterpriseImageRenderer } from "./ImageWidget.renderer";

import {
  copyTextToClipboard,
  downloadImageAsset,
  emitImageWidgetEvent,
  resolveConditionalClassName,
  resolveConditionalStyle,
} from "./ImageWidget.utils";

const ImageWidget = memo(function ImageWidget({
  id,
  widgetId,
  config = {},
  data = {},
  kpi = {},
  runtime = {},
  locale = "it-IT",
  readonly = false,
  disabled = false,
  selected = false,
  engines = {},
  onEvent,
  className = "",
  style = {},
}) {
  const resolvedId = id || widgetId;

  const normalizedConfig = useMemo(
    () => normalizeImageWidgetConfig({ ...IMAGE_WIDGET_DEFAULTS, ...config }),
    [config]
  );

  const validation = useMemo(
    () => validateImageWidgetConfig(normalizedConfig),
    [normalizedConfig]
  );

  const bindings = useMemo(
    () =>
      resolveImageBindings({
        config: normalizedConfig,
        data,
        kpi,
        runtime,
        locale,
      }),
    [normalizedConfig, data, kpi, runtime, locale]
  );

  const imageSource = useMemo(
    () =>
      resolveImageSource({
        config: normalizedConfig,
        bindings,
        data,
        kpi,
        runtime,
      }),
    [normalizedConfig, bindings, data, kpi, runtime]
  );

  const state = useMemo(
    () =>
      resolveImageState({
        config: normalizedConfig,
        imageSource,
        validation,
        readonly,
        disabled,
        selected,
      }),
    [normalizedConfig, imageSource, validation, readonly, disabled, selected]
  );

  const accessibility = useMemo(
    () =>
      resolveImageAccessibility({
        config: normalizedConfig,
        bindings,
        imageSource,
        state,
      }),
    [normalizedConfig, bindings, imageSource, state]
  );

  const conditionalClassName = useMemo(
    () =>
      resolveConditionalClassName({
        conditions: normalizedConfig.conditions,
        data,
        kpi,
        runtime,
      }),
    [normalizedConfig.conditions, data, kpi, runtime]
  );

  const conditionalStyle = useMemo(
    () =>
      resolveConditionalStyle({
        conditions: normalizedConfig.conditions,
        data,
        kpi,
        runtime,
      }),
    [normalizedConfig.conditions, data, kpi, runtime]
  );

  const [runtimeStatus, setRuntimeStatus] = useState({
    loading: normalizedConfig.loading === "lazy",
    loaded: false,
    failed: false,
  });

  const emit = useCallback(
    (type, payload = {}) => {
      emitImageWidgetEvent({
        type,
        widgetId: resolvedId,
        payload,
        engines,
        runtime,
        onEvent,
      });
    },
    [resolvedId, engines, runtime, onEvent]
  );

  const handleLoad = useCallback(() => {
    setRuntimeStatus({ loading: false, loaded: true, failed: false });
    emit("image:load", { source: imageSource });
  }, [emit, imageSource]);

  const handleError = useCallback(() => {
    setRuntimeStatus({ loading: false, loaded: false, failed: true });
    emit("image:error", { source: imageSource });
  }, [emit, imageSource]);

  const handleClick = useCallback(() => {
    if (state.disabled || state.readonly) return;

    engines?.history?.record?.({
      type: "IMAGE_WIDGET_SELECTED",
      widgetId: resolvedId,
      payload: { source: imageSource },
    });

    emit("image:select", { source: imageSource });
  }, [state.disabled, state.readonly, engines, resolvedId, imageSource, emit]);

  const handleCopyUrl = useCallback(async () => {
    if (!imageSource?.src || state.disabled) return;

    await copyTextToClipboard(imageSource.src, engines?.clipboard);

    engines?.history?.record?.({
      type: "IMAGE_WIDGET_COPY_URL",
      widgetId: resolvedId,
      payload: { src: imageSource.src },
    });

    emit("image:copy-url", { src: imageSource.src });
  }, [imageSource, state.disabled, engines, resolvedId, emit]);

  const handleDownload = useCallback(async () => {
    if (!imageSource?.src || state.disabled) return;

    await downloadImageAsset({
      src: imageSource.src,
      filename: normalizedConfig.actions.downloadFilename,
    });

    engines?.history?.record?.({
      type: "IMAGE_WIDGET_DOWNLOAD",
      widgetId: resolvedId,
      payload: { src: imageSource.src },
    });

    emit("image:download", { src: imageSource.src });
  }, [imageSource, state.disabled, normalizedConfig.actions.downloadFilename, engines, resolvedId, emit]);

  const rootClassName = [
    "idc-image-widget",
    `idc-image-widget--${normalizedConfig.variant}`,
    `idc-image-widget--${state.status}`,
    selected ? "is-selected" : "",
    readonly ? "is-readonly" : "",
    disabled ? "is-disabled" : "",
    runtimeStatus.loading ? "is-loading" : "",
    runtimeStatus.failed ? "has-error" : "",
    conditionalClassName,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const rootStyle = {
    ...normalizedConfig.layoutStyle,
    ...style,
    ...conditionalStyle,
  };

  return (
    <section
      id={resolvedId}
      className={rootClassName}
      style={rootStyle}
      data-widget-type="ImageWidget"
      data-widget-id={resolvedId}
      aria-disabled={state.disabled}
      aria-readonly={state.readonly}
    >
      {bindings.title && (
        <header className="idc-image-widget__header">
          <div className="idc-image-widget__title">{bindings.title}</div>
          {normalizedConfig.badge?.enabled && (
            <span className={`idc-image-widget__badge ${normalizedConfig.badge.className || ""}`}>
              {bindings.badge || normalizedConfig.badge.label}
            </span>
          )}
        </header>
      )}

      <EnterpriseImageRenderer
        config={normalizedConfig}
        source={imageSource}
        state={state}
        runtimeStatus={runtimeStatus}
        accessibility={accessibility}
        onLoad={handleLoad}
        onError={handleError}
        onClick={handleClick}
      />

      {(bindings.caption || normalizedConfig.actions.copyUrl || normalizedConfig.actions.download) && (
        <footer className="idc-image-widget__footer">
          {bindings.caption && (
            <div className="idc-image-widget__caption">{bindings.caption}</div>
          )}

          <div className="idc-image-widget__actions">
            {normalizedConfig.actions.copyUrl && (
              <button
                type="button"
                className="idc-image-widget__action"
                onClick={handleCopyUrl}
                disabled={state.disabled || !imageSource?.src}
              >
                Copia URL
              </button>
            )}

            {normalizedConfig.actions.download && (
              <button
                type="button"
                className="idc-image-widget__action"
                onClick={handleDownload}
                disabled={state.disabled || !imageSource?.src}
              >
                Scarica
              </button>
            )}
          </div>
        </footer>
      )}
    </section>
  );
});

export default ImageWidget;