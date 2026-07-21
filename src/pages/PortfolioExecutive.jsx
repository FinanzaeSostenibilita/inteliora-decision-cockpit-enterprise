import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import Panel from '../components/ui/Panel';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';
import BarChart from '../components/charts/BarChart';
import LineChart from '../components/charts/LineChart';
import DonutChart from '../components/charts/DonutChart';
import EnterpriseGeoMap from '../components/charts/EnterpriseGeoMap';
import DecisionRoleDashboard from '../components/intelligence/DecisionRoleDashboard';
import { portfolioCustomers, portfolioTotals } from '../data/customerPortfolio';

const eur = (v) => new Intl.NumberFormat('it-IT', { style:'currency', currency:'EUR', maximumFractionDigits:0 }).format(v || 0);
const compact = (v) => {
  if (Math.abs(v) >= 1000000) return `€ ${(v/1000000).toFixed(2).replace('.', ',')} M`;
  if (Math.abs(v) >= 1000) return `€ ${(v/1000).toFixed(0).replace('.', ',')} K`;
  return eur(v);
};

const regionsBySegment = {
  Retail: 'Lombardia', Manifattura: 'Veneto', Logistica: 'Emilia Romagna', Contract: 'Lazio', Meccanica: 'Piemonte',
  Trading: 'Campania', Food: 'Emilia Romagna', Energia: 'Lombardia', Tecnologia: 'Lazio', Edilizia: 'Toscana',
  Chimica: 'Lombardia', 'Servizi B2B': 'Lazio', Packaging: 'Veneto', Healthcare: 'Emilia Romagna', Trasporti: 'Veneto'
};
const demoVat = (customer, index = 0) => String(90000000000 + (index + 1) * 13791).padStart(11, '0');
const customerRegion = (customer) => regionsBySegment[customer.segment] || 'Italia';
const normalize = (value) => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const readable = (value) => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function statusTone(state){ return state === 'Attivo' ? 'green' : state === 'Sospeso' ? 'orange' : 'red'; }
function riskClass(customer){
  const tone = policyTone(customer);
  return tone === 'green' ? 'Basso' : tone === 'orange' ? 'Medio' : 'Alto';
}
function policyTone(customer){
  if (!customer) return 'orange';
  if (customer.state === 'Bloccato' || customer.dso >= 95 || customer.overdue / Math.max(1, customer.exposure) > 0.25) return 'red';
  if (customer.state === 'Sospeso' || customer.dso >= 70 || customer.churn >= 45) return 'orange';
  return 'green';
}
function policyLabel(tone){ return tone === 'green' ? 'Fido espandibile' : tone === 'orange' ? 'Presidio / garanzie' : 'Blocco nuove esposizioni'; }
function policyAction(tone){ return tone === 'green' ? 'Aumenta fido +10% / +20%' : tone === 'orange' ? 'Mantieni fido, riduci termini o richiedi garanzie' : 'Blocca nuove forniture e attiva piano rientro'; }
function rowsFor(metric, customers){
  if(metric === 'active') return customers;
  if(metric === 'exposure') return [...customers].sort((a,b)=>b.exposure-a.exposure).slice(0,20);
  if(metric === 'overdue') return [...customers].sort((a,b)=>b.overdue-a.overdue).filter(c=>c.overdue>0);
  if(metric === 'dueSoon') return [...customers].sort((a,b)=>b.dueSoon-a.dueSoon).filter(c=>c.dueSoon>0);
  if(metric === 'expectedLoss') return [...customers].sort((a,b)=>b.expectedLoss-a.expectedLoss).slice(0,20);
  if(metric === 'margin') return [...customers].sort((a,b)=>a.margin-b.margin).slice(0,20);
  if(metric === 'suspended') return customers.filter(c=>c.state==='Sospeso');
  if(metric === 'blocked') return customers.filter(c=>c.state==='Bloccato');
  return customers;
}

const metricMetaMap = {
  active:{title:'Clienti attivi', subtitle:'Elenco clienti esistenti gestiti da ERP/CRM e policy credito'},
  exposure:{title:'Esposizione commerciale', subtitle:'Fatture aperte, utilizzo fido e rischio concentrazione per cliente'},
  overdue:{title:'Scaduto stimato', subtitle:'Aging incassi e priorità operative di recupero'},
  dueSoon:{title:'A scadere 30/60 gg', subtitle:'Incassi attesi e potenziale pressione sul cash flow'},
  expectedLoss:{title:'Expected loss', subtitle:'Perdita attesa stimata su esposizione aperta'},
  margin:{title:'Margine EBITDA', subtitle:'Clienti a minore marginalità da presidiare'},
  suspended:{title:'Clienti sospesi', subtitle:'Clienti da riattivare solo con condizioni, garanzie o delibera'},
  blocked:{title:'Clienti bloccati', subtitle:'Clienti con stop nuove esposizioni e workflow di rientro'}
};



function PortfolioRiskMatrix({ customers, selectedCustomer, onSelect, onOpen, onAction }) {
  const [hovered, setHovered] = useState(null);
  const scrollToCustomerPanel = () => {
    window.setTimeout(() => {
      const panel = document.querySelector('[data-selected-customer-panel="true"]');
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  };
  const maxExposure = Math.max(1, ...customers.map(c => c.exposure || 0));
  const maxRevenue = Math.max(1, ...customers.map(c => c.revenue || 0));
  const shownCustomers = customers.slice(0, 40);
  const bubbleData = shownCustomers.map((customer, index) => {
    const overdueRatio = customer.overdue / Math.max(1, customer.exposure);
    const pd = Math.min(24, Math.max(1.2, 1.8 + (customer.dso || 0) * 0.065 + overdueRatio * 42 + (customer.state === 'Bloccato' ? 8 : customer.state === 'Sospeso' ? 4 : 0)));
    const valueIndex = Math.min(94, Math.max(8, 8 + (customer.exposure / maxExposure) * 86));
    const riskIndex = Math.min(92, Math.max(10, 10 + pd * 3.2 + (customer.state === 'Bloccato' ? 10 : 0)));
    const size = Math.min(34, Math.max(14, 14 + Math.sqrt((customer.exposure || 0) / maxExposure) * 20));
    return { customer, index, pd, valueIndex, riskIndex, size };
  });
  const active = hovered || selectedCustomer || bubbleData[0]?.customer;
  const activeTone = policyTone(active);
  return <div className="matrix-layout-v87 matrix-layout-v89">
    <div className="matrix-left-v87">
      <div className="matrix-guide-v87">
        <strong>Come si usa</strong>
        <span>Ogni bolla è un cliente. La posizione orizzontale indica il valore/esposizione, quella verticale il rischio. La dimensione cresce con l’esposizione commerciale. Passa sopra per il dettaglio, clicca per aprire l’anagrafica operativa.</span>
      </div>
      <div className="matrix-legend-v87" aria-label="Legenda matrice valore rischio">
        <span><i className="dot green"/>Cliente sano</span>
        <span><i className="dot orange"/>Da monitorare</span>
        <span><i className="dot red"/>Critico</span>
        <span><i className="dot black"/>Bloccato</span>
      </div>
      <div className="customer-matrix-v87" role="application" aria-label="Matrice interattiva Valore per Rischio">
        <div className="matrix-line-v87 vertical" />
        <div className="matrix-line-v87 horizontal" />
        <div className="matrix-zone-v87 high-risk"><b>⚠ PRIORITÀ CREDIT MANAGER</b><span>Valore alto / rischio alto</span></div>
        <div className="matrix-zone-v87 opportunities"><b>⭐ CLIENTI PREMIUM</b><span>Valore alto / rischio basso</span></div>
        <div className="matrix-zone-v87 reduce"><b>⚙ RAZIONALIZZAZIONE</b><span>Valore basso / rischio alto</span></div>
        <div className="matrix-zone-v87 stable"><b>✓ CLIENTI STABILI</b><span>Valore basso / rischio basso</span></div>
        <span className="matrix-axis-v87 x">VALORE / ESPOSIZIONE CLIENTE →</span>
        <span className="matrix-axis-v87 y">RISCHIO OPERATIVO ↑</span>
        {bubbleData.map(({ customer, index, pd, valueIndex, riskIndex, size }) => {
          const tone = customer.state === 'Bloccato' ? 'black' : policyTone(customer);
          const selected = selectedCustomer?.id === customer.id;
          return <button
            key={customer.id || index}
            type="button"
            className={`matrix-bubble-v87 ${tone} ${selected ? 'selected' : ''}`}
            style={{ left: `${valueIndex}%`, bottom: `${riskIndex}%`, width: size, height: size }}
            onMouseEnter={() => setHovered(customer)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(customer)}
            onBlur={() => setHovered(null)}
            onClick={() => {
              onSelect(customer);
              scrollToCustomerPanel();
            }}
            onDoubleClick={() => onOpen(customer, 'digital')}
            aria-label={`Apri anagrafica ${customer.name}`}
          >
            <span className="bubble-short-label-v87">{String(customer.name || '').split(' ')[0]}</span>
            <span className="bubble-tooltip-v87">
              <b>{customer.name}</b>
              <span>Esposizione: {compact(customer.exposure)}</span>
              <span>Rating: {customer.score || customer.rating || 65}/100</span>
              <span>Scaduto: {compact(customer.overdue)}</span>
              <span>Classe: {tone === 'green' ? 'Sano' : tone === 'orange' ? 'Monitoraggio' : tone === 'red' ? 'Critico' : 'Bloccato'}</span>
              <span>Probabilità default: {pd.toFixed(1).replace('.', ',')}%</span>
            </span>
          </button>;
        })}
      </div>
    </div>
    <aside data-selected-customer-panel="true" className={`matrix-client-panel-v87 matrix-client-panel-v89 ${activeTone}`}>
      <div className="panel-head-v87">
        <small>Cliente selezionato</small>
        <h3>{active?.name || 'Seleziona una bolla'}</h3>
        <p>{active?.segment || 'Portafoglio'} · {active ? customerRegion(active) : 'Italia'} · <b>{activeTone === 'green' ? 'Sano' : activeTone === 'orange' ? 'Monitoraggio' : 'Critico'}</b></p>
      </div>
      {active && <>
        <div className="matrix-client-kpis-v87">
          <div><span>Esposizione</span><strong>{compact(active.exposure)}</strong></div>
          <div><span>Fido</span><strong>{compact(active.creditLimit)}</strong></div>
          <div><span>Scaduto</span><strong>{compact(active.overdue)}</strong></div>
          <div><span>DSO</span><strong>{active.dso} gg</strong></div>
          <div><span>Expected loss</span><strong>{compact(active.expectedLoss)}</strong></div>
          <div><span>Churn</span><strong>{active.churn}%</strong></div>
        </div>
        <div className="client-hub-sections-v87 client-hub-sections-v89">
          <button type="button" onClick={() => onOpen(active, 'digital')}><b>Company Digital Twin</b><span>Assetto cliente, collegamenti, territorio, settore e segnali esterni da verificare.</span><em>Apri Digital Twin →</em></button>
          <button type="button" onClick={() => onOpen(active, 'scorecard')}><b>Scorecard 360</b><span>Rating operativo, rischio credito, marginalità, retention e potenziale commerciale.</span><em>Apri scorecard →</em></button>
          <button type="button" onClick={() => onOpen(active, 'customercredit')}><b>Scheda credito cliente</b><span>{policyAction(activeTone)}</span><em>Apri scheda credito →</em></button>
        </div>
        <div className="client-action-bar-v87">
          <button type="button" onClick={() => onOpen(active, 'customercredit')}>Apri Anagrafica</button>
          <button type="button" onClick={() => onOpen(active, 'scorecard')}>Apri Scorecard</button>
          <button type="button" onClick={() => onAction(active, 'watchlist')}>Aggiungi a watchlist</button>
          <button type="button" onClick={() => onAction(active, 'activity')}>Crea attività</button>
          <button type="button" onClick={() => onAction(active, 'guarantee')}>Richiedi documenti</button>
        </div>
        <p className="matrix-note-v87">Click singolo sulla bolla = seleziona il cliente e scorre automaticamente alla scheda sotto il grafico. Doppio click = apre l’anagrafica. I pulsanti sotto portano direttamente alle aree operative.</p>
      </>}
    </aside>
  </div>;
}

function ExposureSimulator({ customers }) {
  const [delta, setDelta] = useState(10);
  const [policy, setPolicy] = useState('balanced');
  const base = customers.reduce((sum, item) => sum + item.exposure, 0);
  const overdue = customers.reduce((sum, item) => sum + item.overdue, 0);
  const factor = policy === 'strict' ? 0.55 : policy === 'growth' ? 1.35 : 1;
  const simulatedExposure = Math.round(base * (1 + delta / 100) * factor);
  const simulatedLoss = Math.round(overdue * (0.17 + Math.max(0, delta) / 300) * factor);
  return <div className="exposure-simulator">
    <div className="simulator-controls">
      <label><span>Variazione fidi</span><input type="range" min="-30" max="40" value={delta} onChange={e => setDelta(Number(e.target.value))} /><b>{delta > 0 ? '+' : ''}{delta}%</b></label>
      <label><span>Policy</span><select value={policy} onChange={e => setPolicy(e.target.value)}><option value="strict">Prudente</option><option value="balanced">Bilanciata</option><option value="growth">Sviluppo</option></select></label>
    </div>
    <div className="simulator-output"><div><span>Esposizione simulata</span><strong>{compact(simulatedExposure)}</strong></div><div><span>Expected loss simulata</span><strong>{compact(simulatedLoss)}</strong></div><div><span>Decisione AI</span><strong>{policy === 'strict' ? 'Riduci rischio' : policy === 'growth' ? 'Crescita selettiva' : 'Mantieni presidio'}</strong></div></div>
  </div>;
}

function DeteriorationTrend({ customers }) {
  const months = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu'];
  const blocked = customers.filter(c => c.state === 'Bloccato').length;
  const suspended = customers.filter(c => c.state === 'Sospeso').length;
  const data = months.map((month, i) => ({ year: month, deteriorati: Math.max(1, Math.round((blocked + suspended) * (0.62 + i * 0.075))), scaduto: Math.round(customers.reduce((s,c)=>s+c.overdue,0) * (0.70 + i * 0.06)) }));
  return <LineChart data={data} series={[{ key:'deteriorati', label:'Clienti deteriorati' }, { key:'scaduto', label:'Scaduto' }]} height={230} />;
}



function PortfolioCustomerTable({ rows, columns, filters, onFilterChange, onRowClick }) {
  const renderFilter = (column) => {
    if (column.filterable === false) return null;
    const value = filters[column.key] || '';
    if (column.filterType === 'select') {
      return <select
        value={value}
        onChange={(event) => onFilterChange(column.key, event.target.value)}
        aria-label={`Filtra ${column.label}`}
      >
        <option value="">Tutti</option>
        {(column.options || []).map(option => <option key={option} value={option}>{option}</option>)}
      </select>;
    }
    if (column.filterType === 'sort') {
      return <select
        value={value}
        onChange={(event) => onFilterChange(column.key, event.target.value)}
        aria-label={`Ordina ${column.label}`}
      >
        <option value="">Ordina</option>
        <option value="desc">Dal più grande</option>
        <option value="asc">Dal più piccolo</option>
      </select>;
    }
    return <input
      value={value}
      onChange={(event) => onFilterChange(column.key, event.target.value)}
      placeholder="Filtra"
      aria-label={`Filtra ${column.label}`}
    />;
  };

  return <div className="portfolio-table-control">
    <div className="portfolio-table-wrap">
      <table className="portfolio-filterable-table">
        <thead>
          <tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}</tr>
          <tr className="portfolio-table-filters">
            {columns.map(c => <th key={`${c.key}-filter`}>{renderFilter(c)}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => <tr key={row.id || i} onClick={() => onRowClick?.(row)} className={onRowClick ? 'clickable' : ''}>
            {columns.map(c => <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>;
}

function OperationalModal({ mode, customer, onClose, onConfirm }) {
  const [priority, setPriority] = useState('Alta');
  const [owner, setOwner] = useState('Credit Manager');
  const [dueDate, setDueDate] = useState('2026-07-10');
  const [notes, setNotes] = useState('Verifica posizione cliente e aggiornamento condizioni operative.');
  const [docs, setDocs] = useState({ bilancio:true, cr:true, aging:true, situazione:true, businessPlan:false, garanzie:true, esg:false });
  if (!mode || !customer) return null;
  const isDocs = mode === 'documents';
  const selectedDocs = Object.entries(docs).filter(([, value]) => value).map(([key]) => key);
  const labels = {
    bilancio:'Bilancio / situazione aggiornata', cr:'Centrale Rischi', aging:'Aging clienti e fornitori', situazione:'Situazione contabile infrannuale', businessPlan:'Business plan / forecast', garanzie:'Garanzie o piano rientro', esg:'Documentazione ESG'
  };
  return <div className="operational-modal-backdrop-v90" role="dialog" aria-modal="true">
    <div className="operational-modal-v90">
      <button className="modal-close-v90" type="button" onClick={onClose}>×</button>
      <small>{isDocs ? 'Richiesta documenti' : 'Nuova attività operativa'}</small>
      <h3>{customer.name}</h3>
      <p>{isDocs ? 'Seleziona la documentazione da richiedere e genera una richiesta tracciata.' : 'Crea una task assegnata al team credito, commerciale o collection.'}</p>
      {isDocs ? <div className="document-checklist-v90">
        {Object.entries(labels).map(([key, label]) => <label key={key} className={docs[key] ? 'checked' : ''}>
          <input type="checkbox" checked={docs[key]} onChange={() => setDocs(prev => ({ ...prev, [key]: !prev[key] }))}/>
          <span>{label}</span>
        </label>)}
      </div> : <div className="activity-form-v90">
        <label><span>Tipo attività</span><select value={notes} onChange={event=>setNotes(event.target.value)}><option>Verifica posizione cliente e aggiornamento condizioni operative.</option><option>Call CFO per piano rientro e nuove condizioni.</option><option>Escalation Credit Committee.</option><option>Allineamento commerciale su fido e ordini aperti.</option></select></label>
        <label><span>Priorità</span><select value={priority} onChange={event=>setPriority(event.target.value)}><option>Alta</option><option>Media</option><option>Bassa</option></select></label>
        <label><span>Responsabile</span><select value={owner} onChange={event=>setOwner(event.target.value)}><option>Credit Manager</option><option>Collection Specialist</option><option>Direzione Commerciale</option><option>CFO Office</option></select></label>
        <label><span>Scadenza</span><input type="date" value={dueDate} onChange={event=>setDueDate(event.target.value)} /></label>
      </div>}
      <div className="modal-actions-v90">
        <button type="button" onClick={onClose}>Annulla</button>
        <button type="button" className="primary" onClick={() => onConfirm(isDocs ? { docs:selectedDocs.map(key=>labels[key]) } : { priority, owner, dueDate, notes })}>{isDocs ? 'Invia richiesta' : 'Salva attività'}</button>
      </div>
    </div>
  </div>;
}

function CustomerCreditSheet({ customer, setPage, onAction, onOpen }) {
  if (!customer) return null;
  const tone = policyTone(customer);
  const utilization = Math.min(100, Math.round((customer.exposure / Math.max(1, customer.creditLimit)) * 100));
  const overdueRatio = Math.round((customer.overdue / Math.max(1, customer.exposure)) * 100);
  const actionButtons = tone === 'green'
    ? ['Aumenta fido +10%', 'Aumenta fido +20%', 'Proponi cross-selling', 'Approva nuove forniture']
    : tone === 'orange'
      ? ['Richiedi garanzie', 'Riduci termini a 30 gg', 'Invia alert Sales', 'Rivedi fido']
      : ['Blocca nuove esposizioni', 'Piano di rientro', 'Escalation legale', 'Stop ordini'];

  return <Panel title={`Scheda credito cliente · ${customer.name}`} subtitle="Anagrafica operativa selezionata dal portafoglio: decisioni, fido, collection, policy e attività commerciali">
    <div className={`portfolio-client-sheet ${tone}`}>
      <div className="client-sheet-hero">
        <div>
          <span className="eyebrow">Cliente esistente</span>
          <h2>{customer.name}</h2>
          <p>{customer.segment} · {customerRegion(customer)} · Stato: <Badge tone={statusTone(customer.state)}>{customer.state}</Badge> · {customer.statusReason}</p>
        </div>
        <div className={`mini-semaphore ${tone}`} aria-label={`Semaforo ${tone}`}><span/><span/><span/></div>
      </div>

      <div className="client-credit-kpis">
        <div><span>P.IVA demo</span><strong>{demoVat(customer, portfolioCustomers.findIndex(c => c.id === customer.id))}</strong></div>
        <div><span>Ricavi 12M</span><strong>{compact(customer.revenue)}</strong></div>
        <div><span>Fido attuale</span><strong>{compact(customer.creditLimit)}</strong></div>
        <div><span>Esposizione</span><strong>{compact(customer.exposure)}</strong></div>
        <div><span>Utilizzo fido</span><strong>{utilization}%</strong></div>
        <div><span>Scaduto</span><strong>{compact(customer.overdue)}</strong></div>
        <div><span>DSO</span><strong>{customer.dso} gg</strong></div>
        <div><span>Expected loss</span><strong>{compact(customer.expectedLoss)}</strong></div>
      </div>

      <div className="client-credit-decision-grid">
        <div className="decision-card primary-decision"><span>Decisione AI Credit Policy</span><strong>{policyLabel(tone)}</strong><p>{policyAction(tone)}</p><button type="button" onClick={() => onAction(customer, tone === 'red' ? 'block' : 'approve')}>{policyAction(tone)}</button></div>
        <div className="decision-card"><span>Incidenza scaduto</span><strong>{overdueRatio}%</strong><p>{overdueRatio > 20 ? 'Priorità alta: presidiare aging e incassi.' : 'Profilo sotto controllo rispetto all’esposizione.'}</p><button type="button" onClick={() => onAction(customer, overdueRatio > 20 ? 'activity' : 'watchlist')}>{overdueRatio > 20 ? 'Crea presidio aging' : 'Monitora incassi'}</button></div>
        <div className="decision-card"><span>Churn / retention</span><strong>{customer.churn}%</strong><p>Cross-selling: {customer.crossSell}. Azione suggerita: {customer.action}.</p><button type="button" onClick={() => onAction(customer, 'activity')}>Crea azione commerciale</button></div>
      </div>

      <div className="credit-action-toolbar">
        <button onClick={()=>onOpen(customer, 'customercredit')}>Apri Anagrafica</button>
        <button onClick={()=>onOpen(customer, 'scorecard')}>Apri Scorecard</button>
        <button onClick={()=>onAction(customer, 'watchlist')}>Aggiungi Watchlist</button>
        <button onClick={()=>onAction(customer, 'guarantee')}>Richiedi Documenti</button>
        <button onClick={()=>onAction(customer, 'activity')}>Crea Attività</button>
        {tone === 'red' && <button onClick={()=>onAction(customer, 'block')}>Blocca Cliente</button>}
        {tone !== 'red' && <button onClick={()=>onAction(customer, 'approve')}>Avvia Revisione Fido</button>}
      </div>
    </div>
  </Panel>;
}

export default function PortfolioExecutive({ setPage, setSelectedId, companies = [] }){
  const initialMetric = typeof sessionStorage !== 'undefined' ? (sessionStorage.getItem('inteliora-portfolio-metric') || 'active') : 'active';
  const [metric,setMetric] = useState(metricMetaMap[initialMetric] ? initialMetric : 'active');
  const [selectedCustomer,setSelectedCustomer] = useState(rowsFor(metricMetaMap[initialMetric] ? initialMetric : 'active', portfolioCustomers)[0] || portfolioCustomers[0]);
  const [query, setQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('Tutti');
  const [regionFilter, setRegionFilter] = useState('Tutte');
  const [stateFilter, setStateFilter] = useState('Tutti');
  const [riskFilter, setRiskFilter] = useState('Tutte');
  const [portfolioView, setPortfolioView] = useState('executive');
  const [actionFeedback, setActionFeedback] = useState(null);
  const [operationModal, setOperationModal] = useState(null);
  const [watchlistIds, setWatchlistIds] = useState(() => { try { return JSON.parse(sessionStorage.getItem('inteliora-watchlist-customers') || '[]'); } catch (_) { return []; } });
  const [activityLog, setActivityLog] = useState([]);
  const defaultWidgetOrder = useMemo(() => ['kpis','analytics','drilldown','search','list','customer','ai','matrix','log','secondary'], []);
  const [widgetOrder, setWidgetOrder] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('inteliora-widget-order-portfolio') || '[]');
      return saved.length ? saved : ['kpis','analytics','drilldown','search','list','customer','ai','matrix','log','secondary'];
    } catch (_) {
      return ['kpis','analytics','drilldown','search','list','customer','ai','matrix','log','secondary'];
    }
  });
  const [hiddenWidgets, setHiddenWidgets] = useState(() => {
    try { return JSON.parse(localStorage.getItem('inteliora-hidden-widgets-portfolio') || '[]'); } catch (_) { return []; }
  });
  const [draggedWidget, setDraggedWidget] = useState(null);
  const [tablePage, setTablePage] = useState(0);
  const [tableFilters, setTableFilters] = useState({});
  const listRef = useRef(null);
  const selectedPanelRef = useRef(null);

  const scrollToList = useCallback(() => {
    window.setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 90);
  }, []);

  const scrollToSelectedPanel = useCallback(() => {
    window.setTimeout(() => selectedPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 90);
  }, []);

  const selectCustomer = useCallback((customer, options = {}) => {
    if (!customer) return;
    setSelectedCustomer(customer);
    try { sessionStorage.setItem('inteliora-selected-portfolio-customer', JSON.stringify(customer)); } catch (_) {}
    if (options.scroll === 'list') scrollToList();
    if (options.scroll === 'selected') scrollToSelectedPanel();
  }, [scrollToList, scrollToSelectedPanel]);

  const totals = useMemo(()=>portfolioTotals(portfolioCustomers),[]);
  const segmentsList = useMemo(()=>['Tutti', ...Array.from(new Set(portfolioCustomers.map(c => c.segment))).sort()],[]);
  const regionsList = useMemo(()=>['Tutte', ...Array.from(new Set(portfolioCustomers.map(customerRegion))).sort()],[]);
  const statesList = ['Tutti', 'Attivo', 'Sospeso', 'Bloccato'];
  const risksList = ['Tutte', 'Basso', 'Medio', 'Alto'];

  const searchableCustomers = useMemo(() => portfolioCustomers.map((customer, index) => {
    const linkedCompany = companies[index % Math.max(1, companies.length)] || {};
    return {
      ...customer,
      vat: demoVat(customer, index),
      region: customerRegion(customer),
      risk: riskClass(customer),
      linkedCompanyId: linkedCompany.id,
      linkedCompanyName: linkedCompany.name,
      linkedCompanyVat: linkedCompany.vat
    };
  }), [companies]);

  const openCustomerAnalysis = (customer, target = 'digital') => {
    if (!customer) return;
    const qName = normalize(customer.name);
    const qVat = normalize(customer.vat);
    const matchedCompany = companies.find(item => normalize(item.vat) === qVat || normalize(item.name) === qName)
      || companies.find(item => normalize(item.name).includes(qName) || qName.includes(normalize(item.name)))
      || companies.find(item => item.id === customer.linkedCompanyId)
      || companies[0];
    if (matchedCompany?.id && setSelectedId) setSelectedId(matchedCompany.id);
    try {
      sessionStorage.setItem('inteliora-selected-portfolio-customer', JSON.stringify(customer));
      sessionStorage.setItem('inteliora-opened-from-matrix', target);
    } catch (_) {}
    setPage(target);
  };

  const runCustomerAction = (customer, action, payload = null) => {
    if (!customer) return;
    setSelectedCustomer(customer);
    if (action === 'watchlist') {
      setWatchlistIds(prev => {
        const next = prev.includes(customer.id) ? prev : [...prev, customer.id];
        try { sessionStorage.setItem('inteliora-watchlist-customers', JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setActivityLog(prev => [{ type:'Watchlist', customer:customer.name, when:new Date().toLocaleString('it-IT'), note:'Cliente inserito nella watchlist automatica.' }, ...prev].slice(0,8));
      setActionFeedback(`✓ ${customer.name} aggiunto alla watchlist. Il cliente sarà visibile in Alert & Monitoraggio.`);
    } else if (action === 'activity') {
      setOperationModal({ mode:'activity', customer });
      return;
    } else if (action === 'guarantee') {
      setOperationModal({ mode:'documents', customer });
      return;
    } else if (action === 'block') {
      setActivityLog(prev => [{ type:'Blocco', customer:customer.name, when:new Date().toLocaleString('it-IT'), note:'Blocco nuove esposizioni registrato in Credit Policy.' }, ...prev].slice(0,8));
      setActionFeedback(`⛔ Blocco nuove esposizioni registrato per ${customer.name}.`);
    } else if (action === 'approve') {
      setActivityLog(prev => [{ type:'Approvazione', customer:customer.name, when:new Date().toLocaleString('it-IT'), note:'Delibera positiva simulata: fido riattivato o ampliato.' }, ...prev].slice(0,8));
      setActionFeedback(`✓ Delibera positiva simulata per ${customer.name}. Semaforo operativo aggiornato.`);
    } else if (action === 'confirm-activity') {
      setActivityLog(prev => [{ type:'Attività', customer:customer.name, when:new Date().toLocaleString('it-IT'), note:`${payload?.notes || 'Task operativa'} · ${payload?.owner || 'Credit Manager'} · priorità ${payload?.priority || 'Media'} · scadenza ${payload?.dueDate || 'N/D'}` }, ...prev].slice(0,8));
      setOperationModal(null);
      setActionFeedback(`✓ Attività creata per ${customer.name} e inviata all’Operational Cockpit.`);
    } else if (action === 'confirm-documents') {
      setActivityLog(prev => [{ type:'Documenti', customer:customer.name, when:new Date().toLocaleString('it-IT'), note:`Richiesti: ${(payload?.docs || []).join(', ') || 'documentazione standard'}.` }, ...prev].slice(0,8));
      setOperationModal(null);
      setActionFeedback(`✓ Richiesta documenti inviata per ${customer.name}.`);
    } else {
      setActionFeedback(`✓ Azione registrata per ${customer.name}.`);
    }
    window.setTimeout(() => setActionFeedback(null), 5200);
  };

  const filteredCustomers = useMemo(() => {
    const q = normalize(query);
    return searchableCustomers.filter(customer => {
      const nameText = readable(customer.name);
      const textMatch = !readable(query) || [customer.name, customer.segment, customer.region, customer.state, customer.risk, customer.statusReason, customer.action, customer.linkedCompanyName, customer.linkedCompanyVat].some(value => readable(value).includes(readable(query)));
      const codeMatch = !q || [customer.vat, customer.linkedCompanyVat].some(value => normalize(value).includes(q));
      const matchQuery = !q || textMatch || codeMatch || nameText.includes(readable(query));
      const matchSegment = segmentFilter === 'Tutti' || customer.segment === segmentFilter;
      const matchRegion = regionFilter === 'Tutte' || customer.region === regionFilter;
      const matchState = stateFilter === 'Tutti' || customer.state === stateFilter;
      const matchRisk = riskFilter === 'Tutte' || customer.risk === riskFilter;
      return matchQuery && matchSegment && matchRegion && matchState && matchRisk;
    });
  }, [query, segmentFilter, regionFilter, stateFilter, riskFilter, searchableCustomers]);

  const tableRows = useMemo(()=>rowsFor(metric, filteredCustomers),[metric, filteredCustomers]);
  const actionOptions = useMemo(() => Array.from(new Set(tableRows.map(row => row.action).filter(Boolean))).sort(), [tableRows]);
  const tableColumns = useMemo(() => [
    {key:'name',label:'Cliente'},
    {key:'vat',label:'P.IVA'},
    {key:'segment',label:'Settore'},
    {key:'region',label:'Regione'},
    {key:'revenue',label:'Ricavi',render:r=>compact(r.revenue),filterType:'sort'},
    {key:'creditLimit',label:'Fido',render:r=>compact(r.creditLimit),filterType:'sort'},
    {key:'exposure',label:'Esposizione',render:r=>compact(r.exposure),filterType:'sort'},
    {key:'overdue',label:'Scaduto',render:r=>compact(r.overdue),filterType:'sort'},
    {key:'dueSoon',label:'A scadere',render:r=>compact(r.dueSoon),filterType:'sort'},
    {key:'expectedLoss',label:'Expected loss',render:r=>compact(r.expectedLoss),filterType:'sort'},
    {key:'dso',label:'DSO',render:r=>`${r.dso} gg`,filterType:'sort'},
    {key:'risk',label:'Rischio',filterType:'select',options:['Basso','Medio','Alto']},
    {key:'state',label:'Stato',render:r=><Badge tone={statusTone(r.state)}>{r.state}</Badge>,filterType:'select',options:['Attivo','Sospeso','Bloccato']},
    {key:'action',label:'Azione suggerita',filterType:'select',options:actionOptions}
  ], [actionOptions]);
  const filteredTableRows = useMemo(() => {
    const numericKeys = ['revenue','creditLimit','exposure','overdue','dueSoon','expectedLoss','dso'];
    const entries = Object.entries(tableFilters).filter(([, value]) => String(value || '').trim());
    const sortEntry = entries.find(([key, value]) => numericKeys.includes(key) && ['asc','desc'].includes(value));
    const filterEntries = entries.filter(([key, value]) => !(numericKeys.includes(key) && ['asc','desc'].includes(value)));
    const filtered = filterEntries.length
      ? tableRows.filter(row => filterEntries.every(([key, value]) => {
        const raw = numericKeys.includes(key) ? compact(row[key]) : row[key];
        return readable(raw).includes(readable(value));
      }))
      : tableRows;
    if (!sortEntry) return filtered;
    const [sortKey, direction] = sortEntry;
    return [...filtered].sort((a, b) => {
      const delta = Number(a[sortKey] || 0) - Number(b[sortKey] || 0);
      return direction === 'asc' ? delta : -delta;
    });
  }, [tableRows, tableFilters]);
  const rowsPerPage = 15;
  const pageCount = Math.max(1, Math.ceil(filteredTableRows.length / rowsPerPage));
  const safePage = Math.min(tablePage, pageCount - 1);
  const paginatedTableRows = filteredTableRows.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);
  useEffect(() => { setTablePage(0); }, [metric, query, segmentFilter, regionFilter, stateFilter, riskFilter, tableFilters]);
  const searchSuggestions = useMemo(() => {
    const q = readable(query);
    if (!q || q.length < 2) return [];
    return filteredCustomers
      .filter(customer => readable(customer.name).includes(q) || normalize(customer.vat).includes(normalize(query)))
      .slice(0, 6);
  }, [filteredCustomers, query]);
  const metricMeta = metricMetaMap[metric];
  const segments = Object.values(filteredCustomers.reduce((acc,c)=>{acc[c.segment]=acc[c.segment]||{label:c.segment,value:0};acc[c.segment].value+=c.exposure;return acc;},{})).sort((a,b)=>b.value-a.value).slice(0,8);
  const stateItems = [
    {label:'Attivi',value:filteredCustomers.filter(c=>c.state==='Attivo').length,color:'#35D06F'},
    {label:'Sospesi',value:filteredCustomers.filter(c=>c.state==='Sospeso').length,color:'#FF8A00'},
    {label:'Bloccati',value:filteredCustomers.filter(c=>c.state==='Bloccato').length,color:'#FF3B30'}
  ];

  useEffect(() => {
    const storedMetric = sessionStorage.getItem('inteliora-portfolio-metric');
    if (storedMetric && metricMetaMap[storedMetric]) {
      setMetric(storedMetric);
      const first = rowsFor(storedMetric, portfolioCustomers)[0];
      if (first) selectCustomer(first);
      sessionStorage.removeItem('inteliora-portfolio-metric');
    }
  }, []);

  useEffect(() => {
    if (tableRows.length && (!selectedCustomer || !tableRows.some(item => item.id === selectedCustomer.id))) {
      selectCustomer(tableRows[0]);
    }
  }, [tableRows, selectedCustomer, selectCustomer]);

  useEffect(() => {
    const readLayout = () => {
      try {
        const hidden = JSON.parse(localStorage.getItem('inteliora-hidden-widgets-portfolio') || '[]');
        const order = JSON.parse(localStorage.getItem('inteliora-widget-order-portfolio') || '[]');
        setHiddenWidgets(Array.isArray(hidden) ? hidden : []);
        setWidgetOrder(order.length ? order : defaultWidgetOrder);
      } catch (_) {}
    };
    const handler = (event) => { if (!event.detail || event.detail.page === 'portfolio') readLayout(); };
    window.addEventListener('inteliora-layout-change', handler);
    window.addEventListener('storage', readLayout);
    return () => {
      window.removeEventListener('inteliora-layout-change', handler);
      window.removeEventListener('storage', readLayout);
    };
  }, [defaultWidgetOrder]);

  const autoScrollDuringLocalDrag = (clientY) => {
    const threshold = 96;
    const maxSpeed = 34;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    if (clientY < threshold) {
      const speed = Math.max(12, Math.round((threshold - clientY) / threshold * maxSpeed));
      window.scrollBy({ top: -speed, behavior: 'auto' });
    } else if (clientY > viewportHeight - threshold) {
      const speed = Math.max(12, Math.round((clientY - (viewportHeight - threshold)) / threshold * maxSpeed));
      window.scrollBy({ top: speed, behavior: 'auto' });
    }
  };

  const moveWidget = (targetWidget) => {
    if (!draggedWidget || draggedWidget === targetWidget) return;
    setWidgetOrder(prev => {
      const current = prev.filter(item => item !== draggedWidget);
      const targetIndex = current.indexOf(targetWidget);
      current.splice(targetIndex < 0 ? current.length : targetIndex, 0, draggedWidget);
      try { localStorage.setItem('inteliora-widget-order-portfolio', JSON.stringify(current)); } catch (_) {}
      window.dispatchEvent(new CustomEvent('inteliora-layout-change', { detail: { page:'portfolio', order: current } }));
      return current;
    });
    setDraggedWidget(null);
  };

  const selectMetric = (key) => {
    setMetric(key);
    const first = rowsFor(key, filteredCustomers)[0];
    if (first) selectCustomer(first, { scroll: 'list' });
    else scrollToList();
  };
  const resetFilters = () => {
    setQuery('');
    setSegmentFilter('Tutti');
    setRegionFilter('Tutte');
    setStateFilter('Tutti');
    setRiskFilter('Tutte');
  };

  return <div className="page portfolio-executive-page centered-operational-page">
    <h1>PORTFOLIO EXECUTIVE</h1>
    <p>Console operativa per clienti già acquisiti. Cerca per ragione sociale, P.IVA, settore o stato credito; clicca su ogni KPI per aprire l’elenco aziende filtrato e attivare le azioni operative.</p>
    <div className="tabs portfolio-view-tabs" data-no-global-drag="true">
      <button className={portfolioView === 'executive' ? 'active' : ''} onClick={()=>setPortfolioView('executive')}>Portfolio Executive</button>
      <button className={portfolioView === 'geo' ? 'active geo-tab' : 'geo-tab'} onClick={()=>setPortfolioView('geo')}>🌍 Geo Intelligence V51</button>
      <button onClick={()=>setPage('customercredit')}>Customer Credit Intelligence</button>
      <button onClick={()=>setPage('creditpolicy')}>Credit Policy</button>
      <button onClick={()=>setPage('collection')}>Collection</button>
    </div>

    {portfolioView === 'geo' && <>
      <EnterpriseGeoMap />
      <DecisionRoleDashboard />
    </>}

    {portfolioView === 'executive' && <>
    {(() => {
      const widgetLabels = {
        analytics:'Analisi portafoglio', kpis:'KPI portfolio', drilldown:'Drill-down attivo', search:'Ricerca portafoglio clienti', list:'Elenco aziende', customer:'Scheda cliente selezionato', ai:'AI Decision Support', matrix:'Matrice valore rischio', log:'Registro attività', secondary:'Distribuzione e stato portafoglio'
      };
      const widget = (id, content) => hiddenWidgets.includes(id) ? null : <section
        key={id}
        className="portfolio-widget-shell"
        data-no-global-drag="true"
        data-portfolio-widget-id={id}
        draggable
        onDragStart={(event) => { setDraggedWidget(id); event.currentTarget.classList.add('dragging'); }}
        onDragEnd={(event) => { event.currentTarget.classList.remove('dragging'); document.querySelectorAll('.portfolio-widget-shell.drag-over').forEach(el => el.classList.remove('drag-over')); }}
        onDragOver={(event) => { event.preventDefault(); autoScrollDuringLocalDrag(event.clientY); event.currentTarget.classList.add('drag-over'); }}
        onDragLeave={(event) => event.currentTarget.classList.remove('drag-over')}
        onDrop={(event) => { event.currentTarget.classList.remove('drag-over'); moveWidget(id); }}
        aria-label={`Widget ${widgetLabels[id] || id}`}
      >
        <div className="portfolio-widget-handle" title="Trascina per riposizionare il widget"><span>⋮⋮</span><strong>{widgetLabels[id]}</strong><em>trascina</em></div>
        {content}
      </section>;
      const widgets = {
        analytics: widget('analytics', <div className="grid three portfolio-enhancement-grid">
          <Panel title="Simulatore esposizione portafoglio" subtitle="What-if su incremento/riduzione fidi e impatto expected loss">
            <ExposureSimulator customers={filteredCustomers} />
          </Panel>
          <Panel title="Concentrazione per settore" subtitle="Esposizione aggregata per segmento commerciale"><BarChart data={segments}/></Panel>
          <Panel title="Trend deterioramento clienti" subtitle="Andamento stimato di scaduto e clienti deteriorati"><DeteriorationTrend customers={filteredCustomers}/></Panel>
        </div>),
        kpis: widget('kpis', <div className="portfolio-command-strip clickable-strip">
          <button onClick={()=>selectMetric('active')} className={metric==='active'?'active':''}><span>Clienti attivi</span><strong>{totals.activeCount}</strong></button>
          <button onClick={()=>selectMetric('exposure')} className={metric==='exposure'?'active':''}><span>Esposizione commerciale</span><strong>{compact(totals.exposure)}</strong></button>
          <button onClick={()=>selectMetric('overdue')} className={metric==='overdue'?'active':''}><span>Scaduto stimato</span><strong>{compact(totals.overdue)}</strong></button>
          <button onClick={()=>selectMetric('dueSoon')} className={metric==='dueSoon'?'active':''}><span>A scadere 30/60 gg</span><strong>{compact(totals.dueSoon)}</strong></button>
          <button onClick={()=>selectMetric('expectedLoss')} className={metric==='expectedLoss'?'active':''}><span>Expected loss</span><strong>{compact(totals.expectedLoss)}</strong></button>
          <button onClick={()=>selectMetric('margin')} className={metric==='margin'?'active':''}><span>Margine EBITDA</span><strong>{totals.margin.toFixed(1).replace('.', ',')}%</strong></button>
          <button onClick={()=>selectMetric('suspended')} className={metric==='suspended'?'active':''}><span>Clienti sospesi</span><strong>{totals.suspendedCount}</strong></button>
          <button onClick={()=>selectMetric('blocked')} className={metric==='blocked'?'active':''}><span>Clienti bloccati</span><strong>{totals.blockedCount}</strong></button>
        </div>),
        drilldown: widget('drilldown', <div className="portfolio-drilldown-header">
          <div><span>Drill-down attivo</span><strong>{metricMeta.title}</strong><p>{metricMeta.subtitle}</p></div>
          <div className="portfolio-drilldown-count">{tableRows.length}<small>aziende visualizzate</small></div>
        </div>),
        search: widget('search', <Panel title="Ricerca portafoglio clienti" subtitle="Filtro live su clienti attivi, sospesi, bloccati, esposizione, scaduto, settore, regione e classe di rischio">
          <div className="portfolio-search-bar">
            <label className="portfolio-search-main">
              <span>Ragione sociale / P.IVA / settore</span>
              <input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Cerca cliente per ragione sociale, P.IVA, settore, regione..." />
            </label>
            <label><span>Settore</span><select value={segmentFilter} onChange={(event)=>setSegmentFilter(event.target.value)}>{segmentsList.map(item=><option key={item}>{item}</option>)}</select></label>
            <label><span>Regione</span><select value={regionFilter} onChange={(event)=>setRegionFilter(event.target.value)}>{regionsList.map(item=><option key={item}>{item}</option>)}</select></label>
            <label><span>Stato credito</span><select value={stateFilter} onChange={(event)=>setStateFilter(event.target.value)}>{statesList.map(item=><option key={item}>{item}</option>)}</select></label>
            <label><span>Rischio</span><select value={riskFilter} onChange={(event)=>setRiskFilter(event.target.value)}>{risksList.map(item=><option key={item}>{item}</option>)}</select></label>
            <button type="button" onClick={resetFilters}>Reset filtri</button>
          </div>
          <div className="portfolio-search-summary">
            <strong>{filteredCustomers.length}</strong> clienti trovati su {portfolioCustomers.length} · elenco e KPI drill-down aggiornati in tempo reale.
          </div>
          {searchSuggestions.length > 0 && <div className="portfolio-search-suggestions-v106" aria-label="Denominazioni suggerite">
            <span>Denominazioni suggerite</span>
            <div>
              {searchSuggestions.map(customer => <button key={customer.id} type="button" onClick={() => selectCustomer(customer, { scroll: 'selected' })}>
                <strong>{customer.name}</strong>
                <em>{customer.segment} · {customer.region} · {customer.state}</em>
              </button>)}
            </div>
          </div>}
        </Panel>),
        list: widget('list', <div ref={listRef} className="portfolio-list-anchor-v106">
          <Panel title={`Elenco aziende · ${metricMeta.title}`} subtitle="Clicca su una riga per selezionare il cliente e aggiornare scheda, scorecard e AI Decision Support; usa i pulsanti operativi per aprire i moduli dedicati">
            <div className="portfolio-table-toolbar">
              <span><b>{filteredTableRows.length}</b> aziende filtrate · mostra {safePage * rowsPerPage + 1}-{Math.min((safePage + 1) * rowsPerPage, filteredTableRows.length)} di {filteredTableRows.length}</span>
              <div className="portfolio-table-pager">
                <button type="button" disabled={safePage === 0} onClick={() => setTablePage(page => Math.max(0, page - 1))}>←</button>
                <strong>{safePage + 1} / {pageCount}</strong>
                <button type="button" disabled={safePage >= pageCount - 1} onClick={() => setTablePage(page => Math.min(pageCount - 1, page + 1))}>→</button>
              </div>
            </div>
            <PortfolioCustomerTable columns={tableColumns} rows={paginatedTableRows} filters={tableFilters} onFilterChange={(key, value) => setTableFilters(prev => ({ ...prev, [key]: value }))} onRowClick={(customer) => selectCustomer(customer, { scroll: 'selected' })}/>
          </Panel>
        </div>),
        customer: widget('customer', <div ref={selectedPanelRef}><CustomerCreditSheet customer={selectedCustomer} setPage={setPage} onAction={runCustomerAction} onOpen={openCustomerAnalysis}/></div>),
        ai: widget('ai', <Panel title={`AI Decision Support · ${selectedCustomer?.name || 'Cliente selezionato'}`} subtitle="Sintesi unica delle criticità, opportunità e prossime azioni operative sul cliente selezionato">
          <div className="ai-decision-support-v106">
            <div><span>Sintesi</span><strong>{selectedCustomer?.name}</strong><p>{selectedCustomer?.segment} · {customerRegion(selectedCustomer)} · stato {selectedCustomer?.state}. Esposizione {compact(selectedCustomer?.exposure)}, scaduto {compact(selectedCustomer?.overdue)}.</p></div>
            <div><span>Criticità</span><strong>{policyLabel(policyTone(selectedCustomer))}</strong><p>{selectedCustomer?.statusReason || 'Profilo da monitorare con dati interni ed esterni aggiornati.'}</p></div>
            <div><span>Opportunità</span><strong>{selectedCustomer?.crossSell || 'Sviluppo selettivo'}</strong><p>Marginalità {selectedCustomer?.margin}% e churn {selectedCustomer?.churn}%. Azione consigliata: {selectedCustomer?.action}.</p></div>
            <div className="ai-actions"><span>Azioni suggerite</span><button type="button" onClick={() => runCustomerAction(selectedCustomer, 'activity')}>Crea attività</button><button type="button" onClick={() => runCustomerAction(selectedCustomer, 'guarantee')}>Richiedi documenti</button><button type="button" onClick={() => runCustomerAction(selectedCustomer, 'watchlist')}>Aggiungi Watchlist</button></div>
          </div>
        </Panel>),
        matrix: widget('matrix', <Panel title="Analisi strategica portafoglio · Matrice Valore × Rischio" subtitle="Mappa avanzata per priorità commerciali, creditizie e monitoraggio: click seleziona, doppio click apre l’anagrafica">
          {actionFeedback && <div className="portfolio-action-toast-v89">{actionFeedback}</div>}
          <PortfolioRiskMatrix customers={filteredCustomers} selectedCustomer={selectedCustomer} onSelect={(customer) => selectCustomer(customer, { scroll: 'selected' })} onOpen={openCustomerAnalysis} onAction={runCustomerAction} />
        </Panel>),
        log: widget('log', <Panel title="Registro attività operative" subtitle="Azioni simulate create dalla matrice e dalla scheda credito: watchlist, richieste documentali, task e delibere">
          <div className="activity-log-v90">
            {activityLog.length === 0 ? <p>Nessuna attività ancora registrata. Usa i pulsanti operativi del cliente selezionato per creare task, richieste documenti o aggiornare la watchlist.</p> : activityLog.map((item, index) => <div key={index}>
              <strong>{item.type}</strong><span>{item.customer} · {item.when}</span><p>{item.note}</p>
            </div>)}
          </div>
        </Panel>),
        secondary: widget('secondary', <div className="grid two"><Panel title="Distribuzione esposizione per segmento"><BarChart data={segments}/></Panel><Panel title="Stato portafoglio"><DonutChart center={String(filteredCustomers.length)} items={stateItems}/></Panel></div>)
      };
      return <>{widgetOrder.map(id => widgets[id]).filter(Boolean)}</>;
    })()}

    {actionFeedback && <div className="portfolio-action-toast-v89 portfolio-action-toast-sticky-v107">{actionFeedback}</div>}
    <OperationalModal mode={operationModal?.mode} customer={operationModal?.customer} onClose={() => setOperationModal(null)} onConfirm={(payload) => runCustomerAction(operationModal?.customer, operationModal?.mode === 'documents' ? 'confirm-documents' : 'confirm-activity', payload)} />
    </>}
  </div>
}
