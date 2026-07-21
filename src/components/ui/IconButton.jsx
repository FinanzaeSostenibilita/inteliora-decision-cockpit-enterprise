import Icon from './Icon';

export default function IconButton({ icon, label, variant = 'ghost', size = 'md', className = '', ...props }) {
  return (
    <button type="button" className={`int-icon-button int-icon-button-${variant} int-icon-button-${size} ${className}`} aria-label={label} title={label} {...props}>
      <Icon name={icon} size={size === 'sm' ? 15 : 18} />
    </button>
  );
}
