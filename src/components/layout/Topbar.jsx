import { memo, useState } from 'react';
import NotificationCenter from './NotificationCenter';
import CommandSearchTrigger from './CommandSearchTrigger';
import Icon from '../ui/Icon';

function Topbar({
  onExport,
  onReport,
  onLogout,
  page,
  setPage,
  onCommandOpen,

  notificationCount = 12,
  notificationLabel = 'nuove',

  alertCount = 5,
  alertLabel = 'prioritari',
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const isExecutive = page === 'executive' || page === 'portfolio';
  const showPdf = ['digital', 'reports', 'newcustomer', 'creditpolicy'].includes(page);

  return (
    <>
      <header className="topbar enterprise-topbar-v11323 inteliora-clean-topbar">
        <div className="topbar-left-zone inteliora-clean-topbar-left">
          <button
            type="button"
            className="topbar-brand-chip"
            onClick={() => setPage('home')}
            aria-label="Apri home Inteliora"
          >
            <span className="brand-glyph" aria-hidden="true"><Icon name="dashboard" size={17} /></span>
            <b>Inteliora®</b>
          </button>
        </div>

        <CommandSearchTrigger onOpen={onCommandOpen} />

        <div className="top-actions enterprise-actions-v11323 inteliora-clean-actions">
          <button type="button" className="topbar-action-button excel-action" onClick={onExport}>
            {isExecutive ? 'Portfolio Excel' : 'Excel'}
          </button>

          {showPdf && (
            <button type="button" className="topbar-action-button" onClick={onReport}>
              PDF
            </button>
          )}

          <button
            type="button"
            className="topbar-status-button"
            onClick={() => setNotificationsOpen(true)}
            title="Apri centro notifiche"
          >
            <span className="topbar-status-icon" aria-hidden="true"><Icon name="alert" size={17} /></span>
            <span className="topbar-status-text">
  <strong>Notifiche</strong>
  <em>{notificationCount} {notificationLabel}</em>
</span>
<b className="topbar-status-badge">
  {notificationCount}
</b>
          </button>

          <button
            type="button"
            className="topbar-status-button warning"
            onClick={() => setPage('alerts')}
            title="Apri Alert & Monitoring"
          >
            <span className="topbar-status-icon" aria-hidden="true"><Icon name="risk" size={17} /></span>
            <span className="topbar-status-text">
  <strong>Alert Monitoraggio</strong>
  <em>{alertCount} {alertLabel}</em>
</span>
<b className="topbar-status-badge">
  {alertCount}
</b>
          </button>

          <button type="button" className="ai-chip" onClick={() => setPage('advisor')}>AI Advisor</button>
          <span className="avatar" title="Profilo utente">ID</span>
          <button type="button" className="topbar-action-button" onClick={onLogout}>Esci</button>
        </div>
      </header>

      <NotificationCenter open={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    </>
  );
}

export default memo(Topbar);
