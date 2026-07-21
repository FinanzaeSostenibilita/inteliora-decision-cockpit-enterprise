import { memo, useEffect, useMemo, useRef } from 'react';

const fallbackNotifications = [
  {
    type: 'Early Warning',
    title: '5 clienti con esposizione in aumento',
    body: 'Priorità su aging 60+ e nuova revisione fido.',
    tone: 'red',
  },
  {
    type: 'AI Insight',
    title: 'Opportunity Finder aggiornato',
    body: '3 clienti con potenziale cross-selling elevato.',
    tone: 'blue',
  },
  {
    type: 'Workflow',
    title: '2 pratiche in attesa CFO',
    body: 'Serve approvazione su limiti e condizioni.',
    tone: 'orange',
  },
  {
    type: 'ESG',
    title: 'Supplier ESG Gap rilevato',
    body: 'Aggiornare documentazione su 4 fornitori critici.',
    tone: 'green',
  },
];

function NotificationCenter({ open, onClose, items = fallbackNotifications }) {
  const panelRef = useRef(null);

  const notifications = useMemo(() => {
    return Array.isArray(items) && items.length > 0 ? items : fallbackNotifications;
  }, [items]);

  useEffect(() => {
    if (!open) return undefined;

    const previousActiveElement = document.activeElement;

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    panelRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousActiveElement?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="notification-backdrop" onMouseDown={onClose}>
      <aside
        ref={panelRef}
        className="notification-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-center-title"
        tabIndex={-1}
        onMouseDown={event => event.stopPropagation()}
      >
        <header>
          <div>
            <small>CENTRO NOTIFICHE</small>
            <strong id="notification-center-title">Alert, AI insight e workflow</strong>
          </div>

          <button type="button" onClick={onClose} aria-label="Chiudi centro notifiche">
            ×
          </button>
        </header>

        <div className="notification-list">
          {notifications.map(item => (
            <article
              key={`${item.type}-${item.title}`}
              className={`notification-card ${item.tone || 'blue'}`}
            >
              <span>{item.type}</span>
              <b>{item.title}</b>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </aside>
    </div>
  );
}

export default memo(NotificationCenter);