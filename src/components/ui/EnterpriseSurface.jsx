import { forwardRef, memo, useCallback, useMemo, useState } from 'react';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

const VALID_VARIANTS = new Set([
  'panel',
  'widget',
  'hero',
  'kpi',
  'ai',
  'table',
  'timeline',
  'card',
  'flat',
]);

const VALID_TONES = new Set([
  'default',
  'primary',
  'info',
  'success',
  'warning',
  'danger',
  'gold',
  'purple',
  'neutral',
]);

const VALID_DENSITIES = new Set(['compact', 'standard', 'comfortable']);
const VALID_ELEVATIONS = new Set(['flat', 'low', 'medium', 'high']);
const VALID_RADIUS = new Set(['sm', 'md', 'lg', 'xl']);
const VALID_STATUS = new Set(['none', 'neutral', 'info', 'success', 'warning', 'danger']);

function normalizeOption(value, validOptions, fallback) {
  return validOptions.has(value) ? value : fallback;
}

function EnterpriseSurfaceSkeleton({ rows = 3 }) {
  const safeRows = Number.isFinite(rows) ? Math.max(1, Math.min(rows, 8)) : 3;
  return (
    <div className="enterprise-surface__skeleton int-surface__skeleton" aria-hidden="true">
      {Array.from({ length: safeRows }).map((_, index) => (
        <span key={index} />
      ))}
    </div>
  );
}

const EnterpriseSurface = memo(forwardRef(function EnterpriseSurface(
  {
    as: Component = 'section',
    variant = 'panel',
    tone = 'default',
    density = 'standard',
    elevation = 'medium',
    radius = 'lg',
    status = 'none',
    ai = false,
    interactive = false,
    selected = false,
    loading = false,
    disabled = false,
    skeleton = false,
    skeletonRows = 3,
    collapsible = false,
    defaultCollapsed = false,
    collapsed: controlledCollapsed,
    onCollapseChange,
    collapseLabel = 'Comprimi pannello',
    expandLabel = 'Espandi pannello',
    title,
    subtitle,
    eyebrow,
    icon,
    actions,
    toolbar,
    footer,
    children,
    className = '',
    headerClassName = '',
    titleBlockClassName = '',
    contentClassName = '',
    footerClassName = '',
    hideHeader = false,
    bodyAs: BodyComponent = 'div',
    ...rest
  },
  ref
) {
  const resolvedVariant = normalizeOption(ai ? 'ai' : variant, VALID_VARIANTS, 'panel');
  const resolvedTone = normalizeOption(tone, VALID_TONES, 'default');
  const resolvedDensity = normalizeOption(density, VALID_DENSITIES, 'standard');
  const resolvedElevation = normalizeOption(elevation, VALID_ELEVATIONS, 'medium');
  const resolvedRadius = normalizeOption(radius, VALID_RADIUS, 'lg');
  const resolvedStatus = normalizeOption(status, VALID_STATUS, 'none');
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
  const isControlled = typeof controlledCollapsed === 'boolean';
  const isCollapsed = collapsible ? (isControlled ? controlledCollapsed : internalCollapsed) : false;
  const hasStatus = resolvedStatus !== 'none';
  const hasHeader = !hideHeader && Boolean(title || subtitle || eyebrow || icon || actions || toolbar || collapsible || hasStatus || ai);
  const showSkeleton = Boolean(loading && skeleton);

  const toggleCollapsed = useCallback(() => {
    if (!collapsible || disabled) return;
    const nextValue = !isCollapsed;
    if (!isControlled) setInternalCollapsed(nextValue);
    if (onCollapseChange) onCollapseChange(nextValue);
  }, [collapsible, disabled, isCollapsed, isControlled, onCollapseChange]);

  const surfaceClassName = useMemo(() => cx(
    'enterprise-surface',
    'int-surface',
    `enterprise-surface--${resolvedVariant}`,
    `int-surface--${resolvedVariant}`,
    `enterprise-surface--tone-${resolvedTone}`,
    `int-surface--tone-${resolvedTone}`,
    `enterprise-surface--density-${resolvedDensity}`,
    `int-surface--density-${resolvedDensity}`,
    `enterprise-surface--elevation-${resolvedElevation}`,
    `int-surface--elevation-${resolvedElevation}`,
    `enterprise-surface--radius-${resolvedRadius}`,
    `int-surface--radius-${resolvedRadius}`,
    hasStatus && `enterprise-surface--status-${resolvedStatus}`,
    hasStatus && `int-surface--status-${resolvedStatus}`,
    ai && 'enterprise-surface--ai-mode int-surface--ai-mode',
    interactive && 'enterprise-surface--interactive int-surface--interactive',
    selected && 'enterprise-surface--selected int-surface--selected',
    loading && 'enterprise-surface--loading int-surface--loading',
    disabled && 'enterprise-surface--disabled int-surface--disabled',
    collapsible && 'enterprise-surface--collapsible int-surface--collapsible',
    isCollapsed && 'enterprise-surface--collapsed int-surface--collapsed',
    className
  ), [
    resolvedVariant,
    resolvedTone,
    resolvedDensity,
    resolvedElevation,
    resolvedRadius,
    resolvedStatus,
    hasStatus,
    ai,
    interactive,
    selected,
    loading,
    disabled,
    collapsible,
    isCollapsed,
    className,
  ]);

  return (
    <Component
      ref={ref}
      className={surfaceClassName}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      data-surface-variant={resolvedVariant}
      data-surface-tone={resolvedTone}
      data-surface-density={resolvedDensity}
      data-surface-elevation={resolvedElevation}
      data-surface-status={resolvedStatus}
      data-surface-ai={ai ? 'true' : undefined}
      {...rest}
    >
      {hasStatus ? <span className="enterprise-surface__accent int-surface__accent" aria-hidden="true" /> : null}

      {hasHeader ? (
        <header className={cx('enterprise-surface__header', 'int-surface__header', headerClassName)}>
          <div className={cx('enterprise-surface__title-block', 'int-surface__title-block', titleBlockClassName)}>
            {icon ? <span className="enterprise-surface__icon int-surface__icon" aria-hidden="true">{icon}</span> : null}
            <div className="enterprise-surface__copy int-surface__copy">
              {(eyebrow || ai) ? (
                <span className="enterprise-surface__eyebrow int-surface__eyebrow">
                  {eyebrow || 'AI Decision Intelligence'}
                </span>
              ) : null}
              {title ? <h3>{title}</h3> : null}
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
          </div>

          <div className="enterprise-surface__actions int-surface__actions">
            {hasStatus ? (
              <span className={cx('enterprise-surface__status-pill', 'int-surface__status-pill', `int-surface__status-pill--${resolvedStatus}`)}>
                {resolvedStatus}
              </span>
            ) : null}
            {actions}
            {toolbar}
            {collapsible ? (
              <button
                type="button"
                className="enterprise-surface__collapse-button int-surface__collapse-button"
                onClick={toggleCollapsed}
                aria-expanded={!isCollapsed}
                aria-label={isCollapsed ? expandLabel : collapseLabel}
                disabled={disabled}
              >
                <span aria-hidden="true">{isCollapsed ? '＋' : '−'}</span>
              </button>
            ) : null}
          </div>
        </header>
      ) : null}

      {!isCollapsed ? (
        <BodyComponent className={cx('enterprise-surface__body', 'int-surface__body', contentClassName)}>
          {loading ? <span className="int-surface__loading-bar" aria-hidden="true" /> : null}
          {showSkeleton ? <EnterpriseSurfaceSkeleton rows={skeletonRows} /> : children}
        </BodyComponent>
      ) : null}

      {footer && !isCollapsed ? <footer className={cx('enterprise-surface__footer', 'int-surface__footer', footerClassName)}>{footer}</footer> : null}
    </Component>
  );
}));

export default EnterpriseSurface;
