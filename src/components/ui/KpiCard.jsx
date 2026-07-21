import { memo, useMemo } from 'react';
import { trendPct } from '../../utils/format';
import Sparkline from '../charts/Sparkline';
import EnterpriseSurface from './EnterpriseSurface';
import Icon from './Icon';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

function resolveTrend(delta, series, dataKey) {
  const hasSeries = Array.isArray(series) && series.length > 1;
  if (delta !== undefined && delta !== null) return delta;
  if (!hasSeries) return null;
  return trendPct(series, dataKey);
}

function resolveTrendClass(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'neutral';
  return Number(value) >= 0 ? 'up' : 'down';
}

function resolveTrendText(trend, computed) {
  if (trend) return trend;
  if (computed === null || computed === undefined || Number.isNaN(Number(computed))) return '';
  return `${Number(computed) >= 0 ? '+' : '-'}${Math.abs(Number(computed)).toFixed(1).replace('.', ',')}%`;
}

function resolveSurfaceTone(tone) {
  const toneMap = {
    blue: 'primary',
    cyan: 'info',
    info: 'info',
    green: 'success',
    success: 'success',
    red: 'danger',
    danger: 'danger',
    orange: 'warning',
    warning: 'warning',
    gold: 'gold',
    purple: 'purple',
    violet: 'purple',
    neutral: 'neutral',
    default: 'default',
  };

  return toneMap[tone] || 'default';
}

function shouldRenderNativeIcon(icon) {
  if (typeof icon !== 'string') return false;
  const trimmed = icon.trim();
  if (!trimmed) return false;
  return trimmed.length <= 2 || /^[^a-zA-Z0-9]+$/.test(trimmed);
}

const KpiCard = memo(function KpiCard({
  icon = 'chart',
  label,
  value,
  delta,
  trend,
  series = [],
  dataKey = 'value',
  tone = 'blue',
  status = 'none',
  target,
  insight,
  onClick,
  compact = false,
  loading = false,
  skeleton = false,
  skeletonRows = 3,
  selected = false,
  disabled = false,
  className = '',
  ...rest
}) {
  const hasSeries = Array.isArray(series) && series.length > 1;

  const computed = useMemo(
    () => resolveTrend(delta, series, dataKey),
    [delta, series, dataKey]
  );

  const trendText = useMemo(
    () => resolveTrendText(trend, computed),
    [trend, computed]
  );

  const trendClass = resolveTrendClass(computed);
  const surfaceTone = resolveSurfaceTone(tone);
  const normalizedStatus = status === 'auto'
    ? trendClass === 'up'
      ? 'success'
      : trendClass === 'down'
        ? 'danger'
        : 'neutral'
    : status;

  const renderedIcon = shouldRenderNativeIcon(icon)
    ? <span className="int-kpi-icon-glyph">{icon}</span>
    : typeof icon === 'string'
      ? <Icon name={icon} size={16} />
      : icon;

  return (
    <EnterpriseSurface
      as="button"
      type="button"
      variant="kpi"
      tone={surfaceTone}
      status={normalizedStatus}
      density={compact ? 'compact' : 'standard'}
      elevation="medium"
      radius="lg"
      interactive={Boolean(onClick) && !disabled}
      selected={selected}
      loading={loading}
      disabled={disabled}
      skeleton={skeleton}
      skeletonRows={skeletonRows}
      hideHeader
      onClick={disabled ? undefined : onClick}
      aria-label={label ? `${label}: ${value}` : undefined}
      className={cx('kpi-card int-kpi-card int-kpi-card-v3', `tone-${tone}`, compact && 'compact', className)}
      contentClassName="kpi-card-content int-kpi-card-content int-kpi-card-content-v3"
      {...rest}
    >
      <div className="int-kpi-top">
        <span className="kpi-icon int-kpi-icon" aria-hidden="true">
          {renderedIcon}
        </span>

        {trendText ? (
          <em className={`int-kpi-trend ${trendClass}`}>
            {trendText}
          </em>
        ) : null}
      </div>

      <div className="kpi-body int-kpi-body">
        {label ? <span className="int-kpi-label">{label}</span> : null}
        <strong className="int-kpi-value">{value}</strong>
        {target ? <small className="int-kpi-target">Target: {target}</small> : null}
      </div>

      {hasSeries || insight ? (
        <div className="int-kpi-bottom">
          {hasSeries ? <Sparkline data={series} dataKey={dataKey} /> : null}
          {insight ? <p className="int-kpi-insight">{insight}</p> : null}
        </div>
      ) : null}
    </EnterpriseSurface>
  );
});

export default KpiCard;
