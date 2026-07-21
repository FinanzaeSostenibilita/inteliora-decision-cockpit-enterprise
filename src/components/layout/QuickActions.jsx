import { memo, useState } from 'react';

const actions = [
  { label: 'Nuovo cliente', page: 'newcustomer' },
  { label: 'Nuovo report', page: 'reports' },
  { label: 'AI Analysis', page: 'advisor' },
  { label: 'Geo Intelligence', page: 'geo' },
  { label: 'Credit Policy', page: 'creditpolicy' },
];

function QuickActions({ setPage }) {
  const [open, setOpen] = useState(false);
  return <div className={`quick-actions ${open ? 'open' : ''}`}>
    {open && <div className="quick-actions-menu">
      {actions.map(action => <button key={action.label} type="button" onClick={() => { setPage(action.page); setOpen(false); }}>{action.label}</button>)}
    </div>}
    <button type="button" className="quick-actions-main" onClick={() => setOpen(value => !value)} aria-label="Azioni rapide">+</button>
  </div>;
}

export default memo(QuickActions);
