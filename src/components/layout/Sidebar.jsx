import { memo, useMemo, useState } from 'react';
import { moduleGroups } from '../../data/modules';
import { compactMoney } from '../../utils/format';

function Sidebar({ page, setPage, company, onProfile }) {
  const initialOpen = useMemo(() => {
    return moduleGroups.reduce((acc, group) => {
      acc[group.id] = true;
      return acc;
    }, {});
  }, []);

  const [openGroups, setOpenGroups] = useState(initialOpen);

  const activeGroup = useMemo(() => {
    return moduleGroups.find(group =>
      group.items.some(item => item.page === page)
    )?.id;
  }, [page]);

  const toggleGroup = groupId => {
    setOpenGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  return (
    <aside className="sidebar modular-sidebar">
      <div className="sidebar-brand enterprise-brand">
        <img
  src="/assets/inteliora-logo-enterprise.png"
  alt="Inteliora®"
  className="sidebar-logo-enterprise"
/>

        <strong className="enterprise-brand-title">
          INTELIORA® CREDIT
        </strong>

        <span className="enterprise-brand-subtitle">
          Credit &amp; Customer Intelligence
        </span>
      </div>

      <div className="menu-title">PERCORSI OPERATIVI</div>

      <nav className="module-nav">
        {moduleGroups.map(group => {
          const isOpen = openGroups[group.id];
          const isActiveGroup = activeGroup === group.id;

          return (
            <div
              key={group.id}
              className={`module-group ${isActiveGroup ? 'active-group' : ''}`}
            >
              <button
                type="button"
                className="module-group-toggle"
                onClick={() => toggleGroup(group.id)}
              >
                <span className={`module-caret ${isOpen ? 'open' : ''}`}>
                  ▸
                </span>

                <b>{group.label}</b>

                <em>{group.items.length}</em>
              </button>

              {isOpen && (
                <div className="module-items">
                  {group.items.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      className={page === item.page ? 'active' : ''}
                      onClick={() => setPage(item.page)}
                      disabled={!item.enabled}
                    >
                      <span>{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {company && (
        <div className="selected-card compact-selected-card">
          <small>AZIENDA SELEZIONATA</small>
          <b>{company.name}</b>
          <span>
            {company.city || 'Italia'} · {company.sector || 'Settore demo'}
          </span>

          <div className="selected-card-metrics">
            <strong>{compactMoney(company.revenue || 0)}</strong>
            <em>Score {company.score || 'N/D'}/100</em>
          </div>

          <button type="button" onClick={onProfile}>
            Apri Digital Twin
          </button>
        </div>
      )}

      <footer>
        Inteliora® Enterprise Demo · v2.0
      </footer>
    </aside>
  );
}

export default memo(Sidebar);