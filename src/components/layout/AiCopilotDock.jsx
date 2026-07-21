import { memo, useMemo, useState } from 'react';

function AiCopilotDock({ page, company, setPage }) {
  const [open, setOpen] = useState(false);
  const suggestions = useMemo(() => {
    const name = company?.name || 'azienda selezionata';
    return [
      `Spiega i principali segnali di rischio per ${name}`,
      'Genera una dashboard credito clienti',
      'Prepara una sintesi executive per il CdA',
      'Suggerisci i widget migliori per questa vista',
    ];
  }, [company]);

  return <aside className={`ai-copilot-dock ${open ? 'open' : ''}`} aria-label="AI Copilot Inteliora">
    <button type="button" className="ai-dock-toggle" onClick={() => setOpen(value => !value)}>
      <span>AI</span>
      <b>Copilot</b>
    </button>
    {open && <div className="ai-dock-panel">
      <header>
        <div><small>INTELIORA® AI COPILOT</small><strong>Decision Assistant</strong></div>
        <button type="button" onClick={() => setOpen(false)}>×</button>
      </header>
      <div className="ai-dock-context">
        <span>Contesto corrente</span>
        <b>{page}</b>
        <em>{company?.name}</em>
      </div>
      <div className="ai-dock-message">
        Ho già letto il contesto della vista. Posso trasformare KPI, alert e dati aziendali in azioni operative, dashboard o sintesi direzionali.
      </div>
      <div className="ai-dock-suggestions">
        {suggestions.map(item => <button key={item} type="button" onClick={() => setPage('advisor')}>{item}</button>)}
      </div>
      <footer>
        <button type="button" onClick={() => setPage('marketplace')}>Apri Widget Marketplace</button>
        <button type="button" onClick={() => setPage('reports')}>Genera report</button>
      </footer>
    </div>}
  </aside>;
}

export default memo(AiCopilotDock);
