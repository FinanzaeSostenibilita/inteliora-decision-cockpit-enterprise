import { useMemo, useRef, useState } from 'react';
import Panel from '../components/ui/Panel';
import KpiCard from '../components/ui/KpiCard';
import Badge from '../components/ui/Badge';
import DataTable from '../components/ui/DataTable';

const tabs = [
  { id: 'active', label: 'Alert attivi' },
  { id: 'critical', label: 'Critici' },
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'resolved', label: 'Risolti mese' },
  { id: 'sla', label: 'SLA medio' }
];

const monitoringRules = [
  { category: 'Governance', items: ['Variazioni societarie', 'Cambio amministratori', 'Modifica soci', 'Cambio assetto proprietario', 'Nuove partecipazioni', 'Fusioni e acquisizioni'] },
  { category: 'Rischio finanziario', items: ['Peggioramento rating', 'Riduzione limite credito', 'Aumento indebitamento', 'Deterioramento DSCR', 'Diminuzione EBITDA', 'Incremento scaduto'] },
  { category: 'Compliance', items: ['Eventi negativi e pregiudizievoli', 'Procedure concorsuali', 'Protesti', 'Pregiudizievoli', 'Contenziosi legali', 'Sanzioni', 'Antiriciclaggio'] },
  { category: 'ESG', items: ['Controversie ESG', 'Incidenti ambientali', 'Sicurezza lavoro', 'Violazioni etiche'] },
  { category: 'Commerciale', items: ['Rischio clienti e fornitori', 'Riduzione fatturato', 'Calo ordini', 'Churn predictor', 'Perdita clienti chiave'] },
  { category: 'News & Media', items: ['News reputazionali', 'Social sentiment', 'Stampa locale', 'Web & Media Intelligence'] }
];

function defaultMonitoringState() {
  const active = new Set([
    'Variazioni societarie', 'Eventi negativi e pregiudizievoli', 'Rischio clienti e fornitori', 'News reputazionali',
    'Cambio amministratori', 'Peggioramento rating', 'Riduzione limite credito', 'Incremento scaduto',
    'Procedure concorsuali', 'Protesti', 'Churn predictor', 'Riduzione fatturato'
  ]);
  return Object.fromEntries(monitoringRules.flatMap(group => group.items.map(item => [item, active.has(item)])));
}

function MonitoringRulesPanel() {
  const [rules, setRules] = useState(defaultMonitoringState);
  const [saved, setSaved] = useState(false);
  const total = Object.keys(rules).length;
  const active = Object.values(rules).filter(Boolean).length;
  const toggle = (item) => {
    setSaved(false);
    setRules(prev => ({ ...prev, [item]: !prev[item] }));
  };
  const setAll = (value) => {
    setSaved(false);
    setRules(Object.fromEntries(Object.keys(rules).map(item => [item, value])));
  };

  return <div className="monitoring-rules-v87">
    <div className="monitoring-summary-v87">
      <div>
        <small>Totale monitoraggi attivi</small>
        <strong>{active}/{total}</strong>
        <span>{active >= 18 ? 'Copertura ampia' : active >= 10 ? 'Copertura standard' : 'Copertura ridotta'}</span>
      </div>
      <p>Configura quali segnali devono alimentare alert, watchlist automatica, priorità operative e SLA. Gli switch sono simulati ma persistono durante la sessione.</p>
    </div>

    <div className="monitoring-actions-v87">
      <button type="button" onClick={() => setAll(true)}>Attiva tutti</button>
      <button type="button" onClick={() => setAll(false)}>Disattiva tutti</button>
      <button type="button" className="primary" onClick={() => setSaved(true)}>Salva policy</button>
    </div>

    {saved && <div className="policy-saved-v87">Policy salvata: le regole selezionate alimentano monitoraggio automatico, watchlist e notifiche operative.</div>}

    <div className="monitoring-groups-v87">
      {monitoringRules.map(group => <section key={group.category}>
        <h4>{group.category}</h4>
        {group.items.map(item => <button
          key={item}
          type="button"
          className={`switch-row-v87 ${rules[item] ? 'on' : 'off'}`}
          onClick={() => toggle(item)}
          aria-pressed={rules[item]}
        >
          <span>{item}</span>
          <i><b>{rules[item] ? 'ON' : 'OFF'}</b></i>
        </button>)}
      </section>)}
    </div>
  </div>;
}

export default function AlertsMonitoring({ company, companies = [] }) {
  const [activeTab, setActiveTab] = useState('active');
  const listRef = useRef(null);
  const selectKpi = (tab) => {
    setActiveTab(tab);
    window.setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };
  const rows = [
    { date: '12/06/2026', type: 'Variazione assetto societario', area: 'Governance', severity: 'Medio', decision: 'Verifica poteri e deleghe' },
    { date: '10/06/2026', type: 'Nuova segnalazione pregiudizievole', area: 'Legal', severity: 'Alto', decision: 'Escalation immediata' },
    { date: '08/06/2026', type: 'Peggioramento rating cliente chiave', area: 'Credito', severity: 'Medio', decision: 'Rivedere plafond' },
    { date: '05/06/2026', type: 'News reputazionale negativa', area: 'Reputazione', severity: 'Alto', decision: 'Monitor media/legal' }
  ];
  const watchlist = [
    { entity: 'Cliente strategico A', reason: 'Rischio credito crescente', priority: 'Alta', action: 'Aggiornare score' },
    { entity: 'Fornitore critico B', reason: 'Continuità operativa', priority: 'Alta', action: 'Dual sourcing' },
    { entity: 'Area ESG', reason: 'Documenti incompleti', priority: 'Media', action: 'Richiedere evidenze' },
    { entity: 'Governance', reason: 'Variazione cariche', priority: 'Media', action: 'Verifica visura' }
  ];
  const resolved = [
    { item: 'Alert pagamento cliente', owner: 'Credit Manager', time: '2h 10m', result: 'Risolto' },
    { item: 'Scadenza certificazione', owner: 'ESG Manager', time: '6h 25m', result: 'Aggiornato' },
    { item: 'News reputazionale', owner: 'Compliance', time: '3h 40m', result: 'Archiviato' }
  ];

  const baseCompanies = companies.length ? companies : [company].filter(Boolean);
  const companyRows = useMemo(() => baseCompanies.slice(0, activeTab === 'watchlist' ? 8 : 6).map((c, index) => ({
    id: c.id || index,
    azienda: c.name,
    regione: c.region || 'Italia',
    score: `${c.score || 65}/100`,
    evento: activeTab === 'critical' ? 'Evento critico / pregiudizievole da verificare' : activeTab === 'watchlist' ? 'Watchlist automatica portafoglio' : activeTab === 'resolved' ? 'Alert gestito nel mese' : activeTab === 'sla' ? 'SLA operativo monitorato' : 'Alert attivo su rating, pagamenti o governance',
    owner: activeTab === 'critical' ? 'Compliance + Credit Manager' : activeTab === 'watchlist' ? 'Risk Intelligence' : 'Credit Manager',
    priorita: activeTab === 'critical' ? 'Alta' : index < 2 ? 'Alta' : 'Media'
  })), [baseCompanies, activeTab]);

  const companyColumns = [
    { key: 'azienda', label: 'Azienda' },
    { key: 'regione', label: 'Regione' },
    { key: 'score', label: 'Score' },
    { key: 'evento', label: 'Evento / razionale' },
    { key: 'owner', label: 'Owner' },
    { key: 'priorita', label: 'Priorità', render: r => <Badge tone={r.priorita === 'Alta' ? 'red' : 'orange'}>{r.priorita}</Badge> }
  ];

  return <div className="page">
    <h1>ALERT & MONITORAGGIO</h1>
    <p>Early warning automatico su variazioni, eventi negativi, rating, clienti, fornitori e governance.</p>

    <div className="kpi-row monitoring-kpis-v87">
      <KpiCard icon="🔔" label="Alert attivi" value="34" tone="orange" onClick={() => selectKpi('active')} />
      <KpiCard icon="⚠" label="Critici" value="6" tone="red" onClick={() => selectKpi('critical')} />
      <KpiCard icon="WL" label="Watchlist" value="128" tone="blue" onClick={() => selectKpi('watchlist')} />
      <KpiCard icon="✓" label="Risolti mese" value="22" tone="green" onClick={() => selectKpi('resolved')} />
      <KpiCard icon="SLA" label="SLA medio" value="4h 20m" tone="cyan" onClick={() => selectKpi('sla')} />
    </div>

    <div className="grid two monitoring-main-v87">
      <Panel title="Regole di monitoraggio" subtitle="Switch ON/OFF configurabili per scegliere quali segnali attivare nel cockpit">
        <MonitoringRulesPanel />
      </Panel>

      {activeTab === 'active' && <Panel title={`Alert recenti - ${company?.name || 'Portafoglio'}`}>
        <DataTable columns={[{ key: 'date', label: 'Data' }, { key: 'type', label: 'Evento' }, { key: 'area', label: 'Area' }, { key: 'severity', label: 'Severità', render: r => <Badge tone={r.severity === 'Alto' ? 'red' : 'orange'}>{r.severity}</Badge> }, { key: 'decision', label: 'Decisione' }]} rows={rows} />
      </Panel>}

      {activeTab === 'critical' && <Panel title="Alert critici">
        <DataTable columns={[{ key: 'date', label: 'Data' }, { key: 'type', label: 'Evento' }, { key: 'area', label: 'Area' }, { key: 'decision', label: 'Decisione' }]} rows={rows.filter(r => r.severity === 'Alto')} />
      </Panel>}

      {activeTab === 'watchlist' && <Panel title="Watchlist automatica">
        <DataTable columns={[{ key: 'entity', label: 'Entità' }, { key: 'reason', label: 'Motivo' }, { key: 'priority', label: 'Priorità', render: r => <Badge tone={r.priority === 'Alta' ? 'red' : 'orange'}>{r.priority}</Badge> }, { key: 'action', label: 'Azione' }]} rows={watchlist} />
      </Panel>}

      {activeTab === 'resolved' && <Panel title="Alert risolti nel mese">
        <DataTable columns={[{ key: 'item', label: 'Alert' }, { key: 'owner', label: 'Owner' }, { key: 'time', label: 'Tempo' }, { key: 'result', label: 'Esito' }]} rows={resolved} />
      </Panel>}

      {activeTab === 'sla' && <Panel title="SLA e qualità del monitoraggio">
        <ul className="progress-list"><li><span>Tempo medio presa in carico</span><b>42m</b></li><li><span>Tempo medio risoluzione</span><b>4h 20m</b></li><li><span>Alert entro SLA</span><b>91%</b></li><li><span>Falsi positivi stimati</span><b>7%</b></li></ul>
      </Panel>}
    </div>

    <div ref={listRef} className="alerts-list-anchor-v113">
    <Panel title={`Elenco operativo - ${tabs.find(t => t.id === activeTab)?.label || 'Alert'}`} subtitle="Elenco dinamico delle aziende coinvolte dal KPI selezionato">
      <DataTable columns={companyColumns} rows={companyRows} />
    </Panel>
    </div>
  </div>;
}
