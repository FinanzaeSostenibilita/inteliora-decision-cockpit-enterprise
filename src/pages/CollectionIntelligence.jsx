import { useMemo, useState } from 'react';
import KpiCard from '../components/ui/KpiCard';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import DataTable from '../components/ui/DataTable';
import BarChart from '../components/charts/BarChart';
import LineChart from '../components/charts/LineChart';
import { buildCustomerCreditPortfolio } from '../data/customerCreditData';
import { compactMoney } from '../utils/format';

function eur(value) {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value || 0);
}

function statusTone(item) {
  if (item.over180 > 0 || item.semaphore.tone === 'red') return 'red';
  if (item.maxAging > 60 || item.semaphore.tone === 'orange') return 'orange';
  return 'green';
}

function CollectionTimeline({ selected }) {
  const steps = [
    { label: '0-30 gg', action: 'Reminder automatico e contatto amministrativo', owner: 'Back office' },
    { label: '31-60 gg', action: 'Sollecito commerciale e blocco incremento esposizione', owner: 'Sales + Credit' },
    { label: '61-90 gg', action: 'Sollecito formale, revisione fido e richiesta piano rientro', owner: 'Credit Manager' },
    { label: '91-180 gg', action: 'Piano di rientro scritto e autorizzazione nuove forniture', owner: 'CFO' },
    { label: '>180 gg', action: 'Diffida stragiudiziale e valutazione azione legale', owner: 'Legal / Collection' },
  ];
  return <div className="collection-ladder">
    {steps.map(step => <span key={step.label} className={selected?.maxAging?.toString().includes(step.label) ? 'active' : ''}>
      <b>{step.label}</b>{step.action}<em>{step.owner}</em>
    </span>)}
  </div>;
}

export default function CollectionIntelligence({ company }) {
  const portfolio = useMemo(() => buildCustomerCreditPortfolio(company), [company]);
  const watchlist = portfolio.customers
    .slice()
    .sort((a, b) => (b.overdue + b.expectedLoss) - (a.overdue + a.expectedLoss));
  const [selectedId, setSelectedId] = useState(watchlist[0]?.id);
  const selected = watchlist.find(item => item.id === selectedId) || watchlist[0];
  const rows = watchlist.map(item => ({
    id: item.id,
    cliente: item.name,
    area: item.owner,
    esposizione: eur(item.totalExposure),
    scaduto: eur(item.overdue),
    aging: `${item.maxAging} gg`,
    paydex: `${item.paydex}/100`,
    perdita: eur(item.expectedLoss),
    azione: <Badge tone={statusTone(item)}>{item.semaphore.tone === 'red' ? 'Blocco / rientro' : item.semaphore.tone === 'orange' ? 'Sollecito prioritario' : 'Monitoraggio'}</Badge>
  }));
  const chart = watchlist.slice(0, 8).map(item => ({ label: item.name.replace(' S.r.l.', '').replace(' S.p.A.', ''), value: item.overdue }));
  const overdue30 = watchlist.reduce((sum, item) => sum + (item.maxAging > 30 ? item.overdue : 0), 0);
  const overdue90 = watchlist.reduce((sum, item) => sum + (item.maxAging > 90 ? item.overdue : 0), 0);
  const creditUsed = Math.round((portfolio.totals.exposure / Math.max(1, portfolio.totals.turnover12m)) * 100);
  const dpo = Math.round(48 + (portfolio.totals.avgDso || 45) * 0.38);
  const agingDynamic = [
    { label:'0-30', value: Math.round(portfolio.totals.dueSoon * .42) },
    { label:'31-60', value: Math.round(portfolio.totals.overdue * .38) },
    { label:'61-90', value: Math.round(portfolio.totals.overdue * .27) },
    { label:'91-180', value: Math.round(portfolio.totals.overdue * .22) },
    { label:'>180', value: Math.round(portfolio.totals.overdue * .13) }
  ];
  const cashCollectionForecast = ['Mese 1','Mese 2','Mese 3','Mese 4','Mese 5','Mese 6'].map((month, i) => ({ year:month, incassi: Math.round((portfolio.totals.dueSoon * .28 + portfolio.totals.overdue * .16) * (1 + i * .035)), recuperi: Math.round(portfolio.totals.overdue * (.18 + i * .045)) }));

  const downloadPlan = () => {
    const lines = [
      'Inteliora® Collection Intelligence - Piano operativo',
      `Azienda monitorata: ${company.name}`,
      '',
      ...watchlist.slice(0, 10).map(item => `${item.name}; scaduto ${eur(item.overdue)}; aging max ${item.maxAging} gg; azione ${item.ai.decision}`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `collection-plan-${company.name.replace(/[^a-z0-9]/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  return <main className="page centered-page cci-page cci-page-v51">
    <h1>COLLECTION INTELLIGENCE™</h1>
    <p>Workflow operativo per recupero crediti, priorità collection, scaduto, aging, expected loss e azioni automatiche per Credit Manager, CFO e rete commerciale.</p>

    <div className="kpi-grid cci-kpis cci-kpis-horizontal operational-kpis-v85">
      <KpiCard icon="!" label="Scaduto totale" value={compactMoney(portfolio.totals.overdue)} trend="fatture oltre scadenza" tone="orange" />
      <KpiCard icon="30" label="Scaduto >30 gg" value={compactMoney(overdue30)} trend="aging operativo" tone="orange" />
      <KpiCard icon="90" label="Scaduto >90 gg" value={compactMoney(overdue90)} trend="priorità critica" tone="red" />
      <KpiCard icon="DSO" label="DSO" value={`${portfolio.totals.avgDso} gg`} trend="incasso medio" tone="purple" />
      <KpiCard icon="DPO" label="DPO" value={`${dpo} gg`} trend="stima fornitori" tone="cyan" />
      <KpiCard icon="BL" label="Clienti bloccati" value={portfolio.totals.blocked} trend="stop operativo" tone="red" />
      <KpiCard icon="%" label="Fido utilizzato" value={`${creditUsed}%`} trend="exposure / turnover" tone="blue" />
    </div>

    <div className="grid-2">
      <Panel title="Scaduto per cliente" subtitle="Top posizioni da gestire con priorità operativa">
        <BarChart data={chart} height={280} />
      </Panel>
      <Panel title="Playbook collection" subtitle="Percorso standard configurabile per bucket di aging">
        <CollectionTimeline selected={selected} />
        <button className="primary-action" onClick={downloadPlan}>Scarica piano collection</button>
      </Panel>
    </div>

    <div className="grid-2 operational-charts-v85">
      <Panel title="Aging dinamico" subtitle="Bucket di scaduto e incassi attesi"><BarChart data={agingDynamic} height={260} /></Panel>
      <Panel title="Trend incassi e forecast cash collection" subtitle="Recuperi mensili e previsione cash collection"><LineChart data={cashCollectionForecast} series={[{ key:'incassi', label:'Incassi attesi' }, { key:'recuperi', label:'Recuperi stimati' }]} height={260} /></Panel>
    </div>

    <Panel title="Watchlist collection" subtitle="Clicca su un cliente per aprire azioni, owner e piano di rientro suggerito">
      <DataTable columns={[{ key: 'cliente', label: 'Cliente' }, { key: 'area', label: 'Owner' }, { key: 'esposizione', label: 'Esposizione' }, { key: 'scaduto', label: 'Scaduto' }, { key: 'aging', label: 'Aging max' }, { key: 'paydex', label: 'Paydex' }, { key: 'perdita', label: 'Expected Loss' }, { key: 'azione', label: 'Azione' }]} rows={rows} onRowClick={(row) => setSelectedId(row.id)} />
    </Panel>

    {selected && <div className="grid-2">
      <Panel title={`Piano di rientro - ${selected.name}`} subtitle="Decisione operativa generata dall’incrocio tra ERP, aging e dati Report Aziende">
        <div className="ai-credit-verdict">
          <b>{selected.semaphore.title}</b>
          <p>{selected.ai.decision}</p>
          <ul>{selected.ai.actions.map(action => <li key={action}>{action}</li>)}</ul>
        </div>
        <div className="collection-forecast-grid">
          <div><span>Probabilità incasso</span><b>{Math.max(12, Math.min(92, 100 - Math.round(selected.pd * 100)))}%</b></div>
          <div><span>Cash recovery 30 gg</span><b>{compactMoney(selected.overdue * .32)}</b></div>
          <div><span>Cash recovery 60 gg</span><b>{compactMoney(selected.overdue * .58)}</b></div>
          <div><span>Priorità legale</span><b>{selected.over180 > 0 || selected.semaphore.tone === 'red' ? 'Alta' : selected.maxAging > 90 ? 'Media' : 'Bassa'}</b></div>
        </div>
      </Panel>
      <Panel title="Azioni immediate" subtitle="Owner, frequenza e controllo automatico">
        <div className="risk-stack">
          <div className={`risk-line ${statusTone(selected)}`}><b>Blocco incremento fido</b><span>{selected.semaphore.tone === 'red' ? 'Obbligatorio' : 'Valutare'}</span><em>Owner Credit Manager</em></div>
          <div className="risk-line orange"><b>Sollecito operativo</b><span>Entro 48 ore</span><em>Owner amministrazione clienti</em></div>
          <div className="risk-line green"><b>Monitoraggio incassi</b><span>Settimanale</span><em>Alert automatico Inteliora®</em></div>
        </div>
      </Panel>
    </div>}

    {selected && <div className="grid-2">
      <Panel title="Sequenza solleciti automatici" subtitle="Template operativo configurabile per aging, importo e profilo cliente">
        <div className="sollecito-sequence">
          <div><b>Giorno 1</b><span>Email amministrativa con dettaglio partite aperte</span><em>Auto</em></div>
          <div><b>Giorno 3</b><span>Follow-up telefonico e reminder commerciale</span><em>Sales</em></div>
          <div><b>Giorno 7</b><span>Sollecito formale e proposta piano rientro</span><em>Credit</em></div>
          <div><b>Giorno 15</b><span>Escalation CFO / blocco forniture non garantite</span><em>CFO</em></div>
          <div><b>Giorno 30</b><span>Diffida stragiudiziale se mancato riscontro</span><em>Legal</em></div>
        </div>
      </Panel>
      <Panel title="Cash recovery forecast" subtitle="Previsione incasso basata su Paydex, aging, expected loss e profilo esterno">
        <div className="ai-box strong"><span>Scenario base: recupero stimato {compactMoney(selected.overdue * .58)} entro 60 giorni con piano di rientro scritto.</span><span>Scenario stress: proteggere {compactMoney(selected.cashFlowAtRisk)} di cash flow tramite blocco incremento fido e garanzie.</span><span>Prossima azione consigliata: {selected.over180 > 0 ? 'escalation legale soft' : 'sollecito formale con owner credit manager'}.</span></div>
      </Panel>
    </div>}
  </main>;
}
