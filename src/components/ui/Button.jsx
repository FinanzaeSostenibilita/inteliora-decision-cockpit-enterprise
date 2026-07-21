import { forwardRef, memo } from 'react';
import Icon from './Icon';

const VARIANT_ALIASES = {
  default: 'secondary',
  secondary: 'secondary',
  primary: 'primary',
  ghost: 'ghost',
  danger: 'danger',
  warning: 'warning',
  success: 'success',
  ai: 'ai',
  subtle: 'ghost',
};

const SIZE_ICON = {
  sm: 15,
  md: 17,
  lg: 19,
};

const Button = forwardRef(function Button({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  rightIcon,
  loading = false,
  active = false,
  fullWidth = false,
  className = '',
  type = 'button',
  disabled,
  ariaLabel,
  ...props
}, ref) {
  const normalizedVariant = VARIANT_ALIASES[variant] || variant || 'secondary';
  const normalizedSize = ['sm', 'md', 'lg'].includes(size) ? size : 'md';
  const iconSize = SIZE_ICON[normalizedSize] || SIZE_ICON.md;
  const isDisabled = Boolean(disabled || loading);

  const classes = [
    'int-button',
    `int-button-${normalizedVariant}`,
    `int-button-${normalizedSize}`,
    active ? 'int-button-active' : '',
    loading ? 'int-button-loading' : '',
    fullWidth ? 'int-button-full' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      {...props}
    >
      {loading ? <span className="int-button-spinner" aria-hidden="true" /> : null}
      {!loading && icon ? <Icon name={icon} size={iconSize} /> : null}
      {children !== undefined && children !== null ? <span className="int-button-label">{children}</span> : null}
      {!loading && rightIcon ? <Icon name={rightIcon} size={iconSize} /> : null}
    </button>
  );
});

export default memo(Button);
