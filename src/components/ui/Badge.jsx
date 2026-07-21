import { memo } from 'react';

const TONE_ALIASES = {
  blue: 'info',
  primary: 'info',
  cyan: 'info',
  green: 'success',
  success: 'success',
  yellow: 'warning',
  orange: 'warning',
  warning: 'warning',
  red: 'danger',
  danger: 'danger',
  purple: 'ai',
  violet: 'ai',
  ai: 'ai',
  neutral: 'neutral',
  muted: 'neutral',
  gray: 'neutral',
};

function Badge({
  tone = 'blue',
  size = 'md',
  variant = 'soft',
  dot = false,
  icon = null,
  children,
  className = '',
  title,
  ...props
}) {
  const normalizedTone = TONE_ALIASES[tone] || tone || 'neutral';
  const normalizedSize = ['sm', 'md', 'lg'].includes(size) ? size : 'md';
  const normalizedVariant = ['soft', 'solid', 'outline'].includes(variant) ? variant : 'soft';

  const classes = [
    'badge',
    tone,
    'int-badge',
    `int-badge-${normalizedTone}`,
    `int-badge-${normalizedSize}`,
    `int-badge-${normalizedVariant}`,
    dot ? 'int-badge-with-dot' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <span className={classes} title={title} {...props}>
      {dot ? <i className="int-badge-dot" aria-hidden="true" /> : null}
      {icon ? <span className="int-badge-icon" aria-hidden="true">{icon}</span> : null}
      <span className="int-badge-label">{children}</span>
    </span>
  );
}

export default memo(Badge);
