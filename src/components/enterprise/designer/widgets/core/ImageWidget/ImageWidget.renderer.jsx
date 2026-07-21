// ImageWidget.renderer.jsx
import React from "react";

export function EnterpriseImageRenderer({
  config,
  source,
  state,
  runtimeStatus,
  accessibility,
  onLoad,
  onError,
  onClick,
}) {
  const hasRenderableSource = Boolean(source?.src);

  if (state.status === "error") {
    return (
      <div className="idc-image-widget__state idc-image-widget__state--error">
        {config.states.errorLabel}
      </div>
    );
  }

  if (!hasRenderableSource) {
    return (
      <div className="idc-image-widget__state idc-image-widget__state--empty">
        {config.states.emptyLabel}
      </div>
    );
  }

  const imageStyle = {
    aspectRatio: config.visual.aspectRatio,
    objectFit: config.visual.objectFit,
    objectPosition: config.visual.objectPosition,
    borderRadius: config.visual.rounded,
    border: config.visual.border,
    boxShadow: config.visual.shadow,
  };

  return (
    <div
      className="idc-image-widget__frame"
      style={{ aspectRatio: config.visual.aspectRatio }}
      onClick={onClick}
      role={config.interaction.selectable ? "button" : "figure"}
      tabIndex={config.interaction.selectable && !state.disabled ? 0 : undefined}
    >
      {runtimeStatus.loading && (
        <div className="idc-image-widget__state idc-image-widget__state--loading">
          {config.states.loadingLabel}
        </div>
      )}

      <img
        className="idc-image-widget__image"
        src={source.src}
        srcSet={source.srcSet}
        sizes={source.sizes}
        alt={accessibility.alt}
        title={accessibility.title}
        loading={config.loading}
        decoding={config.performance.decoding}
        fetchPriority={config.performance.fetchPriority}
        referrerPolicy={config.security.referrerPolicy}
        crossOrigin={config.security.crossOrigin}
        style={imageStyle}
        onLoad={onLoad}
        onError={onError}
        draggable={config.interaction.draggable}
      />

      {config.overlay?.enabled && (
        <div className={`idc-image-widget__overlay ${config.overlay.className || ""}`}>
          {config.overlay.label}
        </div>
      )}

      {config.icon?.enabled && (
        <div className={`idc-image-widget__icon ${config.icon.className || ""}`}>
          {config.icon.value}
        </div>
      )}

      {config.statusIndicator?.enabled && (
        <span
          className={`idc-image-widget__indicator idc-image-widget__indicator--${state.status}`}
          aria-label={state.status}
        />
      )}
    </div>
  );
}