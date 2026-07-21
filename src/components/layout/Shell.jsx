import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Drawer from '../ui/Drawer';
import LayoutCustomizer from './LayoutCustomizer';
import DashboardLayoutEngine from './DashboardLayoutEngine';
import CommandCenter from './CommandCenter';
import QuickActions from './QuickActions';
import AiCopilotDock from './AiCopilotDock';
import { useEffect, useState } from 'react';
import { exportCompany, exportPortfolio, printCompanyReport } from '../../utils/exporters';

export default function Shell({ page, setPage, companies, selectedId, setSelectedId, company, children, onLogout }) {
  const [drawer, setDrawer] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const cleanAdmin = page === 'platformconfig';

  const handleExport = () => {
    if (page === 'executive') return exportPortfolio(companies);
    exportCompany(company);
    exportPortfolio(companies);
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      const key = String(event.key || '').toLowerCase();

      if ((event.ctrlKey || event.metaKey) && (key === 'k' || key === 'f')) {
        event.preventDefault();
        setCommandOpen(true);
      }

      if (event.key === 'Escape') {
        setCommandOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="shell">
      <Sidebar page={page} setPage={setPage} company={company} onProfile={() => setPage('digital')} />

      <main className={cleanAdmin ? 'clean-admin-main' : ''}>
        {!cleanAdmin && (
          <Topbar
            page={page}
            setPage={setPage}
            companies={companies}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
            onExport={handleExport}
            onReport={() => printCompanyReport(company)}
            onLogout={onLogout}
            onCommandOpen={() => setCommandOpen(true)}
          />
        )}

        {!cleanAdmin && <DashboardLayoutEngine page={page} />}

        {!cleanAdmin && (
          <div className="journey-strip">
            <button data-tour-target="newcustomer" onClick={() => setPage('newcustomer')} className={page === 'newcustomer' ? 'active' : ''}>
              1. Nuovo cliente
            </button>
            <button data-tour-target="portfolio" onClick={() => setPage('portfolio')} className={page === 'portfolio' || page === 'geo' || page === 'customer' || page === 'customercredit' || page === 'collection' ? 'active' : ''}>
              2. Portafoglio clienti
            </button>
            <button data-tour-target="digital" onClick={() => setPage('digital')} className={page === 'digital' ? 'active' : ''}>
              3. Analisi azienda
            </button>
            <button data-tour-target="advisor" onClick={() => setPage('advisor')} className={page === 'advisor' ? 'active' : ''}>
              4. AI Credit Advisor
            </button>
            <button data-tour-target="reports" onClick={() => setPage('reports')} className={page === 'reports' ? 'active' : ''}>
              5. Esporta report
            </button>
          </div>
        )}

        {cleanAdmin && <LayoutCustomizer page={page} />}

        {children}
      </main>

      {!cleanAdmin && <CommandCenter open={commandOpen} onClose={() => setCommandOpen(false)} setPage={setPage} companies={companies} />}
      {!cleanAdmin && <QuickActions setPage={setPage} />}
      {!cleanAdmin && <AiCopilotDock page={page} company={company} setPage={setPage} />}
      {drawer && <Drawer company={company} onClose={() => setDrawer(false)} />}
    </div>
  );
}