import { memo, useEffect, useMemo, useRef, useState } from 'react';

const DEFAULT_COMMANDS = [
  { id: 'home', label: 'Apri Home guidata', group: 'Navigazione', hint: 'Percorsi operativi Inteliora®', action: 'home' },
  { id: 'executive', label: 'Apri Executive Dashboard', group: 'Dashboard', hint: 'KPI aggregati, alert, AI insight', action: 'executive' },
  { id: 'portfolio', label: 'Apri Portfolio Executive', group: 'Credit', hint: 'Portafoglio, fidi, DSO, aging', action: 'portfolio' },
  { id: 'geo', label: 'Apri Geo Intelligence V51', group: 'Geo', hint: 'Mappa territoriale e cluster aziende', action: 'geo' },
  { id: 'customercredit', label: 'Apri Customer Credit Intelligence', group: 'Credit', hint: 'Scaduto, esposizione e policy clienti', action: 'customercredit' },
  { id: 'collection', label: 'Apri Collection Intelligence', group: 'Operations', hint: 'Priorità recupero e cash recovery forecast', action: 'collection' },
  { id: 'digital', label: 'Apri Company Digital Twin', group: 'Anagrafiche', hint: 'Grafo aziendale, soci, cariche e relazioni', action: 'digital' },
  { id: 'risk', label: 'Apri Risk Intelligence', group: 'Risk', hint: 'Early warning, heat map e alert', action: 'risk' },
  { id: 'advisor', label: 'Apri AI Credit Advisor', group: 'AI', hint: 'Console AI per piani d’azione e analisi', action: 'advisor' },
  { id: 'reports', label: 'Apri Report & Analytics', group: 'Report', hint: 'Export, dossier, board pack', action: 'reports' },
  { id: 'marketplace', label: 'Apri Widget Marketplace', group: 'Marketplace', hint: 'Catalogo widget, template e dashboard designer', action: 'marketplace' },
  { id: 'newcustomer', label: 'Nuovo cliente', group: 'Workflow', hint: 'Workflow guidato richiesta e approvazione', action: 'newcustomer' },
  { id: 'creditpolicy', label: 'Credit Policy & Fidi', group: 'Policy', hint: 'Semaforo dinamico, limiti e delibere', action: 'creditpolicy' },
  { id: 'administration', label: 'Administration', group: 'Governance', hint: 'Utenti, ruoli, provider, audit log', action: 'administration' },
  { id: 'platformconfig', label: 'Platform Configuration', group: 'Governance', hint: 'Configura provider, moduli e workflow', action: 'platformconfig' },
];

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function CommandCenter({ open, onClose, setPage, companies = [] }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const companyCommands = useMemo(() => companies.slice(0, 30).map(company => ({
    id: `company-${company.id}`,
    label: company.name,
    group: 'Aziende',
    hint: `${company.city || 'Italia'} · ${company.sector || 'Settore'} · Score ${company.score || '-'} /100`,
    action: 'digital',
    companyId: company.id,
  })), [companies]);

  const commands = useMemo(() => [...DEFAULT_COMMANDS, ...companyCommands], [companyCommands]);

  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return commands.slice(0, 18);
    return commands
      .filter(command => normalize(`${command.label} ${command.group} ${command.hint}`).includes(q))
      .slice(0, 24);
  }, [commands, query]);

  useEffect(() => {
    if (!open) return undefined;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = event => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex(index => Math.min(index + 1, Math.max(filtered.length - 1, 0)));
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex(index => Math.max(index - 1, 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, filtered.length]);

  useEffect(() => setActiveIndex(0), [query]);

  if (!open) return null;

  const run = command => {
    if (!command) return;
    if (command.action) setPage(command.action);
    onClose();
  };

  return <div className="command-backdrop enterprise-modal-backdrop" onMouseDown={onClose}>
    <section className="command-center-modal" role="dialog" aria-modal="true" aria-label="Command Center" onMouseDown={event => event.stopPropagation()}>
      <header className="command-center-header">
        <div>
          <small>COMMAND CENTER</small>
          <strong>Ricerca qualsiasi funzione Inteliora®</strong>
        </div>
        <kbd>Ctrl K</kbd>
      </header>
      <div className="command-search-row">
        <span aria-hidden="true">⌕</span>
        <input
          ref={inputRef}
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') run(filtered[activeIndex]);
          }}
          placeholder="Cerca dashboard, aziende, workflow, report, AI Advisor..."
        />
      </div>
      <div className="command-results">
        {filtered.map((command, index) => <button
          key={command.id}
          type="button"
          className={index === activeIndex ? 'active' : ''}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => run(command)}
        >
          <span>{command.group}</span>
          <b>{command.label}</b>
          <em>{command.hint}</em>
        </button>)}
        {!filtered.length && <div className="command-empty">Nessun risultato trovato. Prova con “credito”, “AI”, “report” o il nome azienda.</div>}
      </div>
      <footer className="command-footer"><span>↑ ↓ naviga</span><span>Invio apre</span><span>Esc chiude</span></footer>
    </section>
  </div>;
}

export default memo(CommandCenter);
