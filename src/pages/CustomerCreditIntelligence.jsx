import { useEffect, useMemo, useState } from 'react';
import KpiCard from '../components/ui/KpiCard';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import DataTable from '../components/ui/DataTable';
import BarChart from '../components/charts/BarChart';
import { buildCustomerCreditPortfolio, creditPolicyRules } from '../data/customerCreditData';
import { compactMoney } from '../utils/format';

const tabs = [
  ['overview', 'Executive Overview'],
  ['erp', 'Dati interni ERP'],
  ['external', 'Incrocio Report Aziende'],
  ['collection', 'Collection Advisor'],
  ['committee', 'AI Credit Committee']
];

function eur(value) { return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value || 0); }
function pct(value) { return `${((Number(value) || 0) * 100).toFixed(1).replace('.', ',')}%`; }
function tone(value) { return value === 'red' ? 'red' : value === 'orange' ? 'orange' : 'green'; }

function PortfolioCustomerContext({ customer }) {
  if (!customer) return null;
  const overdueRatio = Math.round((Number(customer.overdue || 0) / Math.max(1, Number(customer.exposure || 0))) * 100);
  const stateTone = customer.state === 'Attivo' ? 'green' : customer.state === 'Sospeso' ? 'orange' : 'red';
  return <Panel title={`Anagrafica cliente selezionato · ${customer.name}`} subtitle="Cliente aperto da Portfolio Executive: dati, esposizione e azioni sempre coerenti con la posizione analizzata">
    <div className="portfolio-context-card-v107">
      <div>
        <span className="eyebrow">Cliente da Portfolio Executive</span>
        <h2>{customer.name}</h2>
        <p>{customer.segment} · {customer.region || 'Italia'} · Stato: <Badge tone={stateTone}>{customer.state}</Badge> · {customer.statusReason}</p>
      </div>
      <div className="client-credit-kpis">
        <div><span>Ricavi 12M</span><strong>{eur(customer.revenue)}</strong></div>
        <div><span>Fido attuale</span><strong>{eur(customer.creditLimit)}</strong></div>
        <div><span>Esposizione</span><strong>{eur(customer.exposure)}</strong></div>
        <div><span>Scaduto</span><strong>{eur(customer.overdue)}</strong></div>
        <div><span>Incidenza scaduto</span><strong>{overdueRatio}%</strong></div>
        <div><span>Expected Loss</span><strong>{eur(customer.expectedLoss)}</strong></div>
        <div><span>DSO</span><strong>{customer.dso} gg</strong></div>
        <div><span>Churn</span><strong>{customer.churn}%</strong></div>
      </div>
      <div className="ai-note strong">Azione suggerita: {customer.action}. Questa anagrafica è stata aperta dal pulsante “Apri Anagrafica” e mantiene la denominazione del cliente selezionato in Portfolio Executive.</div>
    </div>
  </Panel>;
}


function PortfolioFocusedCreditFile({ customer }) {
  if (!customer) return null;
  const overdueRatio = Math.round((Number(customer.overdue || 0) / Math.max(1, Number(customer.exposure || 0))) * 100);
  const stateTone = customer.state === 'Attivo' ? 'green' : customer.state === 'Sospeso' ? 'orange' : 'red';
  const utilization = Math.min(100, Math.round((Number(customer.exposure || 0) / Math.max(1, Number(customer.creditLimit || 0))) * 100));
  const policyDecision = stateTone === 'green' ? 'Cliente regolare: mantenere condizioni attuali e valutare sviluppo selettivo.' : stateTone === 'orange' ? 'Presidio rafforzato: richiedere garanzie, ridurre termini e monitorare aging.' : 'Blocco nuove forniture: attivare piano di rientro ed escalation.';
  const actions = stateTone === 'green'
    ? ['Conferma fido attuale', 'Aggiorna monitoraggio trimestrale', 'Valuta cross-selling mirato']
    : stateTone === 'orange'
      ? ['Richiedi garanzie', 'Crea presidio aging', 'Piano di rientro commerciale']
      : ['Blocca nuove esposizioni', 'Escalation Credit Manager', 'Piano rientro formale'];
  const rows = [
    { area:'Identificazione', dato:'Ragione sociale', valore:customer.name },
    { area:'Identificazione', dato:'P.IVA demo', valore:customer.vat || '90000013791' },
    { area:'Profilo', dato:'Settore', valore:customer.segment || 'N/D' },
    { area:'Profilo', dato:'Regione', valore:customer.region || 'Italia' },
    { area:'Credito', dato:'Stato cliente', valore:customer.state || 'N/D' },
    { area:'Credito', dato:'Motivazione stato', valore:customer.statusReason || 'N/D' },
    { area:'Finanziario', dato:'Ricavi 12M', valore:eur(customer.revenue) },
    { area:'Finanziario', dato:'Fido attuale', valore:eur(customer.creditLimit) },
    { area:'Rischio', dato:'Esposizione', valore:eur(customer.exposure) },
    { area:'Rischio', dato:'Scaduto', valore:eur(customer.overdue) },
    { area:'Rischio', dato:'Incidenza scaduto', valore:`${overdueRatio}%` },
    { area:'Rischio', dato:'Expected Loss', valore:eur(customer.expectedLoss) },
    { area:'Comportamento', dato:'DSO', valore:`${customer.dso || 0} gg` },
    { area:'Comportamento', dato:'Churn', valore:`${customer.churn || 0}%` }
  ];
  return <main className="page centered-page cci-page focused-customer-file-v113">
    <h1>SCHEDA CREDITO CLIENTE · {customer.name}</h1>
    <p>Anagrafica operativa del cliente selezionato dal portafoglio. Questa vista mostra solo dati e decisioni riferiti alla singola posizione, senza KPI macro o analisi duplicate del portafoglio.</p>

    <Panel title={`Anagrafica operativa · ${customer.name}`} subtitle="Identificazione, stato credito, esposizione e principali indicatori gestionali">
      <div className="portfolio-context-card-v107 focused">
        <div>
          <span className="eyebrow">Cliente selezionato</span>
          <h2>{customer.name}</h2>
          <p>{customer.segment} · {customer.region || 'Italia'} · Stato: <Badge tone={stateTone}>{customer.state}</Badge> · {customer.statusReason}</p>
        </div>
        <div className="client-credit-kpis">
          <div><span>P.IVA demo</span><strong>{customer.vat || '90000013791'}</strong></div>
          <div><span>Ricavi 12M</span><strong>{eur(customer.revenue)}</strong></div>
          <div><span>Fido attuale</span><strong>{eur(customer.creditLimit)}</strong></div>
          <div><span>Utilizzo fido</span><strong>{utilization}%</strong></div>
          <div><span>Esposizione</span><strong>{eur(customer.exposure)}</strong></div>
          <div><span>Scaduto</span><strong>{eur(customer.overdue)}</strong></div>
          <div><span>Expected Loss</span><strong>{eur(customer.expectedLoss)}</strong></div>
          <div><span>DSO</span><strong>{customer.dso} gg</strong></div>
        </div>
      </div>
    </Panel>

    <div className="grid three focused-customer-actions">
      <Panel title="Decisione Credit Policy" subtitle="Esito applicazione regole sul cliente selezionato">
        <div className="focused-decision"><strong>{policyDecision}</strong><p>Azione suggerita: {customer.action || 'Aggiornare condizioni operative'}.</p></div>
      </Panel>
      <Panel title="Incidenza scaduto" subtitle="Priorità collection sulla posizione cliente">
        <div className="focused-decision"><strong>{overdueRatio}%</strong><p>{overdueRatio > 20 ? 'Priorità alta: presidiare aging e incassi.' : 'Profilo sotto soglia critica.'}</p></div>
      </Panel>
      <Panel title="Churn / retention" subtitle="Presidio commerciale e marginalità">
        <div className="focused-decision"><strong>{customer.churn}%</strong><p>Cross-selling: {customer.crossSell || 'Da valutare'} · Marginalità {customer.margin || 0}%.</p></div>
      </Panel>
    </div>

    <Panel title="Dettaglio anagrafico e credito" subtitle="Scheda dati puntuale della singola azienda selezionata">
      <DataTable columns={[{key:'area',label:'Area'},{key:'dato',label:'Dato'},{key:'valore',label:'Valore'}]} rows={rows.map((r,i)=>({id:i,...r}))}/>
    </Panel>

    <Panel title={`AI Decision Support · ${customer.name}`} subtitle="Sintesi unica per decisione, presidio e prossime attività">
      <div className="ai-decision-support-v106">
        <div><span>Sintesi</span><strong>{customer.name}</strong><p>Esposizione {eur(customer.exposure)}, scaduto {eur(customer.overdue)}, fido {eur(customer.creditLimit)}.</p></div>
        <div><span>Criticità</span><strong>{customer.state}</strong><p>{customer.statusReason || 'Nessuna criticità rilevante oltre soglia.'}</p></div>
        <div><span>Opportunità</span><strong>{customer.crossSell || 'Sviluppo selettivo'}</strong><p>Valutare condizioni commerciali coerenti con rischio e marginalità.</p></div>
        <div className="ai-actions"><span>Azioni suggerite</span>{actions.map(a=><button type="button" key={a}>{a}</button>)}</div>
      </div>
    </Panel>
  </main>;
}

function PaymentBucketChart({ buckets }) {
  const max = Math.max(...buckets.map(item => item.value), 1);
  return <div className="aging-bars">
    {buckets.map((item, index) => <div className="aging-bar-item" key={item.label}>
      <div className="aging-bar-head"><b>{item.label}</b><span>{eur(item.value)}</span></div>
      <div className="aging-bar-track"><i className={`bucket-${index}`} style={{ width: `${Math.max(4, item.value / max * 100)}%` }} /></div>
    </div>)}
  </div>;
}

function CustomerDetail({ customer }) {
  const invoices = customer.invoices.slice().reverse().slice(0, 12).map(invoice => ({
    id: invoice.id,
    numero: `FT-${invoice.id.padStart(5, '0')}`,
    emissione: invoice.issueDate,
    scadenza: invoice.dueDate,
    importo: eur(invoice.amount),
    stato: invoice.status,
    aging: invoice.status === 'Insoluto' ? `${invoice.daysPastDue} gg` : invoice.bucket,
    bucket: invoice.bucket
  }));
  return <div className="cci-detail-stack">
    <Panel title={`Scheda integrata cliente - ${customer.name}`} subtitle="Vista unificata tra dati interni ERP e dati esterni Report Aziende">
      <div className="cci-integrated-grid">
        <div className="cci-scorebox">
          <span>Semaforo affidamento</span>
          <strong className={`cci-${tone(customer.semaphore.tone)}`}>{customer.semaphore.title}</strong>
          <em>Paydex Inteliora® {customer.paydex}/100 · Score esterno {customer.externalScore}/100</em>
        </div>
        <div><b>Fatturato 12 mesi</b><strong>{eur(customer.turnover12m)}</strong><small>dato interno ERP/CRM demo</small></div>
        <div><b>Esposizione aperta</b><strong>{eur(customer.totalExposure)}</strong><small>fatture aperte e a scadere</small></div>
        <div><b>Scaduto</b><strong>{eur(customer.overdue)}</strong><small>{Math.round(customer.overdueRatio * 100)}% dell’esposizione</small></div>
        <div><b>A scadere</b><strong>{eur(Math.max(0, customer.totalExposure - customer.overdue))}</strong><small>incassi futuri attesi</small></div>
        <div><b>Expected Loss</b><strong>{eur(customer.expectedLoss)}</strong><small>PD {pct(customer.pd)} · LGD {pct(customer.lgd)}</small></div>
      </div>
    </Panel>
    <div className="grid-2">
      <Panel title="AI Credit Recommendation™" subtitle="Raccomandazione operativa per CFO, CEO, Credit Manager e Direzione Commerciale">
        <div className="ai-credit-verdict">
          <b>{customer.ai.decision}</b>
          <ul>{customer.ai.actions.map(action => <li key={action}>{action}</li>)}</ul>
        </div>
      </Panel>
      <Panel title="Report Aziende - dati esterni" subtitle="Simulazione interrogazione business information esterna">
        <div className="external-profile-card">
          <b>{customer.externalCompany.name}</b>
          <span>Rating {customer.externalRating} · Score {customer.externalScore}/100 · Rischio {customer.externalRisk}/100</span>
          <p>{customer.externalEvents}</p>
          <em>{customer.externalCompany.insight}</em>
        </div>
      </Panel>
    </div>
    <Panel title="Ledger fatture ultimi 36 mesi" subtitle="Esempio delle ultime fatture con emissione, scadenza, stato e aging">
      <DataTable columns={[{key:'numero',label:'Fattura'},{key:'emissione',label:'Emissione'},{key:'scadenza',label:'Scadenza'},{key:'importo',label:'Importo'},{key:'stato',label:'Stato'},{key:'aging',label:'Aging'}]} rows={invoices}/>
    </Panel>
  </div>;
}

function MetricInsight({ metric, portfolio }) {
  const data = {
    turnover: ['Fatturato clienti 12M', compactMoney(portfolio.totals.turnover12m), 'Dato interno ERP/CRM: identifica i clienti che generano ricavi ricorrenti e consente di misurare concentrazione, retention e rischio churn.'],
    exposure: ['Esposizione aperta', compactMoney(portfolio.totals.exposure), 'Totale fatture aperte: misura il capitale circolante commerciale ancora da incassare e la pressione sul cash flow.'],
    overdue: ['Scaduto totale', compactMoney(portfolio.totals.overdue), 'Aging incassi: priorità collection su bucket 61-90, 91-180 e >180 giorni con escalation differenziata.'],
    dueSoon: ['A scadere', compactMoney(portfolio.totals.dueSoon), 'Incassi futuri attesi: base per forecast di tesoreria e Cash Flow at Risk operativo.'],
    paydex: ['Paydex medio', `${portfolio.totals.avgPaydex}/100`, 'Esperienze di pagamento interne: sintetizza puntualità, ritardi medi e storico insoluti a 36 mesi.'],
    expectedLoss: ['Expected Loss', compactMoney(portfolio.totals.expectedLoss), 'Calcolo demo PD × LGD × EAD: aiuta a prioritizzare revisione fidi e accantonamenti gestionali.'],
    cfar: ['Cash Flow at Risk', compactMoney(portfolio.totals.cashFlowAtRisk), 'Stima dell’impatto potenziale degli incassi a rischio sul ciclo di cassa aziendale.'],
    deteriorated: ['Clienti deteriorati', portfolio.totals.deteriorated, 'Clienti in watchlist: richiedono policy approvativa, blocco extra-fido o piano di rientro.']
  }[metric];
  if(!data) return null;
  return <Panel title={data[0]} subtitle="Analisi interattiva KPI selezionato" className="cci-metric-panel">
    <div className="cci-metric-reading"><strong>{data[1]}</strong><p>{data[2]}</p><span>Azioni suggerite: aggiornare scadenziario, interrogare Report Aziende, verificare fido interno e generare memo per comitato credito.</span></div>
  </Panel>;
}

function CommitteeReportModal({ customer, company, onClose }) {
  if(!customer) return null;
  const today = new Date().toLocaleDateString('it-IT');
  const text = `VERBALE AI CREDIT COMMITTEE - ${customer.name}\nData: ${today}\nSocietà analizzata: ${customer.name}\nAzienda portafoglio: ${company?.name || 'Inteliora Demo'}\n\nDecisione proposta: ${customer.semaphore.title}\nLimite cliente AI: ${eur(customer.recommendedLimit)}\nTermini suggeriti: ${customer.semaphore.tone === 'red' ? 'Pagamento anticipato / garanzie' : customer.semaphore.tone === 'orange' ? '30 gg DF con monitoraggio rafforzato' : '60 gg DF FM'}\n\nKPI principali:\n- Fatturato 12 mesi: ${eur(customer.turnover12m)}\n- Esposizione aperta: ${eur(customer.totalExposure)}\n- Scaduto: ${eur(customer.overdue)}\n- Paydex Inteliora: ${customer.paydex}/100\n- Score Report Aziende: ${customer.externalScore}/100\n- Expected Loss: ${eur(customer.expectedLoss)}\n- Cash Flow at Risk: ${eur(customer.cashFlowAtRisk)}\n\nLettura integrata:\n${customer.integratedReading}\n\nAzioni deliberate:\n${customer.ai.actions.map((a,i)=>`${i+1}. ${a}`).join('\n')}\n\nNota: documento generato in ambiente demo Inteliora Decision Cockpit Enterprise.`;
  const download = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `verbale-ai-credit-committee-${customer.id}.txt`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
  };
  const print = () => {
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>Verbale Credit Committee</title><style>body{font-family:Segoe UI,Arial,sans-serif;color:#07194A;padding:32px;line-height:1.45}h1{color:#006BFF}.box{border:1px solid #dbe5f4;border-radius:16px;padding:18px;background:#f8fbff;margin:14px 0}pre{white-space:pre-wrap;font-family:inherit}</style></head><body><h1>Inteliora® AI Credit Committee</h1><div class="box"><pre>${text.replace(/[&<>]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</pre></div><script>setTimeout(()=>window.print(),400)</script></body></html>`);
    w.document.close();
  };
  return <div className="cci-modal-backdrop" onClick={onClose}>
    <div className="cci-modal" onClick={e=>e.stopPropagation()}>
      <button className="cci-modal-close" onClick={onClose}>×</button>
      <p className="eyebrow">AI Credit Committee</p>
      <h2>Verbale generato</h2>
      <pre>{text}</pre>
      <div className="cci-modal-actions"><button className="primary-action" onClick={download}>Scarica TXT</button><button className="primary-action ghost" onClick={print}>Stampa / salva PDF</button></div>
    </div>
  </div>;
}

export default function CustomerCreditIntelligence({ company }) {
  const [active, setActive] = useState('overview');
  const [metric, setMetric] = useState('turnover');
  const [showReport, setShowReport] = useState(false);
  const portfolio = useMemo(() => buildCustomerCreditPortfolio(company), [company]);
  const [selectedId, setSelectedId] = useState(portfolio.customers[0]?.id);
  const selected = portfolio.customers.find(item => item.id === selectedId) || portfolio.customers[0];
  const [portfolioCustomer, setPortfolioCustomer] = useState(null);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('inteliora-selected-portfolio-customer');
      setPortfolioCustomer(raw ? JSON.parse(raw) : null);
    } catch (_) {
      setPortfolioCustomer(null);
    }
  }, []);
  const rows = portfolio.customers.map(item => ({
    id: item.id,
    cliente: item.name,
    area: item.owner,
    fatturato: eur(item.turnover12m),
    esposizione: eur(item.totalExposure),
    scaduto: eur(item.overdue),
    dso: `${item.avgDelay} gg`,
    paydex: `${item.paydex}/100`,
    esterno: `${item.externalScore}/100`,
    semaforo: <Badge tone={item.semaphore.tone === 'red' ? 'red' : item.semaphore.tone === 'orange' ? 'orange' : 'green'}>{item.semaphore.title}</Badge>
  }));
  const topExposure = portfolio.customers.slice().sort((a,b)=>b.totalExposure-a.totalExposure).slice(0,8).map(item => ({ label: item.name.replace(' S.r.l.','').replace(' S.p.A.',''), value: item.totalExposure }));
  const riskHeat = portfolio.customers.slice().sort((a,b)=>b.expectedLoss-a.expectedLoss).slice(0,8);

  const handleTab = (id) => { setActive(id); };
  const handleMetric = (id, tab='overview') => { setMetric(id); setActive(tab); };

  if (portfolioCustomer) return <PortfolioFocusedCreditFile customer={portfolioCustomer} />;

  return <main className="page centered-page cci-page cci-page-v51">
    <h1>CUSTOMER CREDIT INTELLIGENCE™</h1>
    <p>Integrazione dati interni aziendali, fatturato clienti, scaduto, a scadere, aging pagamenti e dati esterni Report Aziende per decisioni operative di CEO, CFO, Direzione Commerciale e Credit Manager.</p>

    <PortfolioCustomerContext customer={portfolioCustomer} />

    <div className="tabs cci-tabs-v51">{tabs.map(([id,label]) => <button key={id} className={active===id?'active':''} onClick={()=>handleTab(id)}>{label}</button>)}</div>

    <div className="kpi-grid cci-kpis cci-kpis-horizontal">
      <KpiCard icon="€" label="Fatturato clienti 12M" value={compactMoney(portfolio.totals.turnover12m)} trend="dato interno ERP" tone="blue" onClick={()=>handleMetric('turnover','erp')} />
      <KpiCard icon="◷" label="Esposizione aperta" value={compactMoney(portfolio.totals.exposure)} trend="fatture aperte" tone="cyan" onClick={()=>handleMetric('exposure','erp')} />
      <KpiCard icon="!" label="Scaduto totale" value={compactMoney(portfolio.totals.overdue)} trend="aging incassi" tone="orange" onClick={()=>handleMetric('overdue','collection')} />
      <KpiCard icon="⌛" label="A scadere" value={compactMoney(portfolio.totals.dueSoon)} trend="incassi attesi" tone="green" onClick={()=>handleMetric('dueSoon','erp')} />
      <KpiCard icon="◇" label="Paydex medio" value={`${portfolio.totals.avgPaydex}/100`} trend="esperienze pagamento" tone="purple" onClick={()=>handleMetric('paydex','external')} />
      <KpiCard icon="Σ" label="Expected Loss" value={compactMoney(portfolio.totals.expectedLoss)} trend="PD × LGD × EAD" tone="red" onClick={()=>handleMetric('expectedLoss','committee')} />
      <KpiCard icon="≈" label="Cash Flow at Risk" value={compactMoney(portfolio.totals.cashFlowAtRisk)} trend="impatto incassi" tone="orange" onClick={()=>handleMetric('cfar','committee')} />
      <KpiCard icon="⚑" label="Clienti deteriorati" value={portfolio.totals.deteriorated} trend="watchlist credit" tone="red" onClick={()=>handleMetric('deteriorated','collection')} />
    </div>

    <MetricInsight metric={metric} portfolio={portfolio}/>

    {active === 'overview' && <>
      <div className="grid-2">
        <Panel title="Portfolio Intelligence" subtitle="Top esposizioni aperte e concentrazione rischio clienti"><BarChart data={topExposure} height={280}/></Panel>
        <Panel title="Aging automatico" subtitle="Bucket derivati da fatture, scadenze, pagamenti e insoluti"><PaymentBucketChart buckets={portfolio.aging.buckets}/><div className="ai-note strong">{portfolio.executiveInsight}</div></Panel>
      </div>
      <Panel title="Customer Credit Matrix" subtitle="Clicca su un cliente per aprire la scheda integrata ERP + Report Aziende">
        <DataTable columns={[{key:'cliente',label:'Cliente'},{key:'fatturato',label:'Fatturato 12M'},{key:'esposizione',label:'Esposizione'},{key:'scaduto',label:'Scaduto'},{key:'dso',label:'DSO/Ritardo'},{key:'paydex',label:'Paydex'},{key:'esterno',label:'Score esterno'},{key:'semaforo',label:'Semaforo'}]} rows={rows} onRowClick={(row)=>setSelectedId(row.id)}/>
      </Panel>
      {selected && <CustomerDetail customer={selected}/>} 
    </>}

    {active === 'erp' && <div className="grid-2">
      <Panel title="Dati interni ERP" subtitle="Fatturato clienti 12M, esposizione aperta, scaduto, a scadere e storico incassi">
        <div className="import-connectors">{['CSV / Excel', 'SAP', 'Microsoft Dynamics', 'TeamSystem', 'Zucchetti', 'Oracle ERP'].map(item => <button key={item}>Importa {item}</button>)}</div>
        <div className="ai-note">Campi minimi: cliente, P.IVA, fatturato, fatture emesse, scadenze, incassi, scaduto, a scadere, insoluti, fido interno e area commerciale.</div>
      </Panel>
      <Panel title="Dati interni normalizzati" subtitle="Output automatico post-import">
        <div className="cci-integrated-grid small"><div><b>Fatture 36 mesi</b><strong>{portfolio.totals.invoices36m}</strong></div><div><b>DSO medio</b><strong>{portfolio.totals.avgDso} gg</strong></div><div><b>Clienti in watchlist</b><strong>{portfolio.totals.deteriorated}</strong></div><div><b>Bloccati/garanzie</b><strong>{portfolio.totals.blocked}</strong></div></div>
      </Panel>
    </div>}

    {active === 'external' && <div className="grid-2">
      <Panel title="Incrocio dati interni + Report Aziende" subtitle="Confronto tra comportamento pagamenti e scoring ufficiale esterno"><DataTable columns={[{key:'cliente',label:'Cliente'},{key:'paydex',label:'Paydex interno'},{key:'esterno',label:'Score Report Aziende'},{key:'scaduto',label:'Scaduto'},{key:'semaforo',label:'Decisione'}]} rows={rows} onRowClick={(row)=>setSelectedId(row.id)}/></Panel>
      <Panel title="Rischio integrato" subtitle="Expected Loss più alto per priorità credit committee"><div className="risk-stack">{riskHeat.map(item => <div key={item.id} className={`risk-line ${item.semaphore.tone}`} onClick={()=>setSelectedId(item.id)}><b>{item.name}</b><span>EL {eur(item.expectedLoss)}</span><em>Paydex {item.paydex}/100 · Score esterno {item.externalScore}/100</em></div>)}</div></Panel>
    </div>}

    {active === 'collection' && <div className="grid-2">
      <Panel title="Collection Advisor™" subtitle="Regole operative per scaduto e insoluti"><div className="collection-ladder"><span><b>0-30 gg</b>Reminder automatico e contatto amministrativo</span><span><b>31-60 gg</b>Sollecito commerciale + blocco incremento esposizione</span><span><b>61-90 gg</b>Sollecito formale e revisione fido</span><span><b>91-180 gg</b>Piano di rientro scritto e autorizzazione nuove forniture</span><span><b>&gt;180 gg</b>Diffida stragiudiziale / valutazione giudiziale su dati esterni</span></div></Panel>
      <Panel title="Azioni prioritarie" subtitle="Generate dall’incrocio dati interni, Report Aziende e storico pagamento">{selected && <div className="ai-credit-verdict"><b>{selected.name}</b><p>{selected.ai.decision}</p><ul>{selected.ai.actions.map(action => <li key={action}>{action}</li>)}</ul></div>}</Panel>
    </div>}

    {active === 'committee' && <div className="grid-2">
      <Panel title="AI Credit Committee™" subtitle="Sintesi decisionale per comitato credito">
        {selected && <div className="committee-output"><h3>{selected.name}</h3><p>Decisione proposta: <b>{selected.semaphore.title}</b></p><p>Limite cliente AI: <b>{eur(selected.recommendedLimit)}</b></p><p>Termini suggeriti: <b>{selected.semaphore.tone === 'red' ? 'Pagamento anticipato / garanzie' : selected.semaphore.tone === 'orange' ? '30 gg DF con monitoraggio' : '60 gg DF FM'}</b></p><p>Expected Loss: <b>{eur(selected.expectedLoss)}</b> · Cash Flow at Risk: <b>{eur(selected.cashFlowAtRisk)}</b></p><div className="ai-note strong">{selected.integratedReading}</div><button className="primary-action" onClick={()=>setShowReport(true)}>Genera verbale AI Credit Committee</button></div>}
      </Panel>
      <Panel title="Policy rules configurabili" subtitle="Regole modificabili dal cliente"><DataTable columns={[{key:'rule',label:'Regola'},{key:'action',label:'Azione'},{key:'owner',label:'Owner'},{key:'severity',label:'Priorità'}]} rows={creditPolicyRules.map((r,i)=>({id:i,...r}))}/></Panel>
    </div>}

    {showReport && <CommitteeReportModal customer={selected} company={company} onClose={()=>setShowReport(false)}/>} 
  </main>;
}
