import { useEffect } from 'react';
import IconButton from './IconButton';

export default function Modal({ open, title, subtitle, icon, children, footer, onClose, size = 'lg', className = '' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="int-modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}>
      <section className={`int-modal int-modal-${size} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="int-modal-header">
          <div className="int-modal-title-block">
            {icon ? <span className="int-modal-icon">{icon}</span> : null}
            <div>
              <h2>{title}</h2>
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
          </div>
          <IconButton icon="close" label="Chiudi" onClick={onClose} />
        </header>
        <div className="int-modal-body">{children}</div>
        {footer ? <footer className="int-modal-footer">{footer}</footer> : null}
      </section>
    </div>
  );
}
