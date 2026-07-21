import { useMemo, useState } from 'react';
import Panel from '../ui/Panel';
import Badge from '../ui/Badge';
import DataTable from '../ui/DataTable';
import BarChart from '../charts/BarChart';
import GaugeChart from '../charts/GaugeChart';
import { compactMoney } from '../../utils/format';

const fmtDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};
const addDays = (value, days) => {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) {
    return new Date();
  }

  date.setDate(date.getDate() + Number(days || 0));
  return date;
};
function statusTone(status) {
  if (status === 'Pagata') return 'green';
  if (status === 'A scadere') return 'blue';
  if (status === 'Scaduta') return 'orange';
  return 'red';
}

function riskTone(customer) {
  if (!customer) return 'orange';
  const overdueRatio = customer.overdue / Math.max(1, customer.exposure || 1);
  if (customer.state === 'Bloccato' || customer.dso >= 95 || overdueRatio > 0.25) return 'red';
  if (customer.state === 'Sospeso' || customer.dso >= 70 || overdueRatio > 0.15) return 'orange';
  return 'green';
}

function riskLabel(tone) {
  return tone === 'green' ? 'Profilo positivo' : tone === 'orange' ? 'Presidio richiesto' : 'Rischio critico';
}

function makeInvoices(customer) {
  const exposure = customer?.exposure || 0;
  const overdue = customer?.overdue || 0;
  const dueSoon = customer?.dueSoon || 0;
  const paidBase = Math.max(18000, Math.round((customer?.revenue || 0) / 80));
  const nameCode = String(customer?.id || 'cli').slice(0, 3).toUpperCase();
  const today = '2026-06-25';
  return [
    { id: `${nameCode}-260184`, number: 'FT-2026-0184', issueDate: '2026-06-10', dueDate: addDays(today, 24), amount: Math.round(dueSoon * 0.36), status: 'A scadere', days: -24, action: 'Monitora incasso' },
    { id: `${nameCode}-260171`, number: 'FT-2026-0171', issueDate: '2026-05-28', dueDate: addDays(today, 9), amount: Math.round(dueSoon * 0.31), status: 'A scadere', days: -9, action: 'Promemoria preventivo' },
    { id: `${nameCode}-260151`, number: 'FT-2026-0151', issueDate: '2026-05-08', dueDate: addDays(today, -12), amount: Math.round(overdue * 0.35), status: 'Scaduta', days: 12, action: 'Sollecito soft' },
    { id: `${nameCode}-260132`, number: 'FT-2026-0132', issueDate: '2026-04-14', dueDate: addDays(today, -37), amount: Math.round(overdue * 0.28), status: 'Scaduta', days: 37, action: 'Sollecito formale' },
    { id: `${nameCode}-260118`, number: 'FT-2026-0118', issueDate: '2026-03-22', dueDate: addDays(today, -76), amount: Math.round(overdue * 0.22), status: overdue > 0 ? 'Scaduta' : 'Pagata', days: overdue > 0 ? 76 : 0, action: overdue > 0 ? 'Piano di rientro' : 'OK' },
    { id: `${nameCode}-260097`, number: 'FT-2026-0097', issueDate: '2026-02-18', dueDate: '2026-04-18', paidDate: '2026-04-21', amount: paidBase, status: 'Pagata', days: 3, action: 'Incassata' },
    { id: `${nameCode}-260066`, number: 'FT-2026-0066', issueDate: '2026-01-20', dueDate: '2026-03-20', paidDate: '2026-03-29', amount: Math.round(paidBase * 0.86), status: 'Pagata', days: 9, action: 'Incassata' },
    { id: `${nameCode}-250241`, number: 'FT-2025-0241', issueDate: '2025-12-05', dueDate: '2026-02-03', paidDate: '2026-02-12', amount: Math.round(paidBase * 1.12), status: 'Pagata', days: 9, action: 'Incassata' }
  ].filter(row => row.amount > 0);
}

function makeAging(customer) {
  const overdue = customer?.overdue || 0;
  const dueSoon = customer?.dueSoon || 0;
  return [
    { label: 'A scadere', value: dueSoon },
    { label: '0-30 gg', value: Math.round(overdue * 0.44) },
    { label: '31-60 gg', value: Math.round(overdue * 0.30) },
    { label: '61-90 gg', value: Math.round(overdue * 0.18) },
    { label: '>90 gg', value: Math.round(overdue * 0.08) }
  ];
}

function providerScore(customer, company) {
  const base = company?.score || 62;
  const penalty = customer?.state === 'Bloccato' ? 18 : customer?.state === 'Sospeso' ? 9 : 0;
  return Math.max(22, Math.min(91, base - penalty));
}

export default function CustomerCreditFile({ customer, company, setPage }) {
  const [invoiceFilter, setInvoiceFilter] = useState('Tutte');
  const [review, setReview] = useState('3 mesi');
  const [status, setStatus] = useState(customer?.state || 'Attivo');
  const [creditLimit, setCreditLimit] = useState(customer?.creditLimit || 0);
  const [activities, setActivities] = useState([]);
  const [toast, setToast] = useState('');
  const invoices = useMemo(() => makeInvoices(customer), [customer]);
  const aging = useMemo(() => makeAging(customer), [customer]);
  if (!customer) return <Panel title="Credito cliente attivo" subtitle="Seleziona un cliente dal Portfolio Executive per visualizzare fatture, aging e azioni credito."><div className="empty-activity-state">Nessun cliente attivo selezionato dal portafoglio.</div></Panel>;

  const tone = riskTone({ ...customer, state: status });
  const score = providerScore(customer, company);
  const usage = Math.round((customer.exposure / Math.max(1, creditLimit)) * 100);
  const relationshipAge = Math.max(1, Math.round((customer.revenue || 1) / 1450000));
  const filteredInvoices = invoices.filter(row => invoiceFilter === 'Tutte' || row.status === invoiceFilter);
  const addActivity = (type, title, detail) => {
    const item = { id: Date.now(), type, title, detail, time: new Date().toLocaleString('it-IT', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' }) };
    setActivities(prev => [item, ...prev].slice(0, 8));
    setToast(title);
    window.clearTimeout(window.__intelioraCreditToast);
    window.__intelioraCreditToast = window.setTimeout(() => setToast(''), 2400);
  };
  const action = (kind) => {
    if (kind === 'block') { setStatus('Bloccato'); addActivity('block', 'Cliente bloccato', 'Nuove forniture sospese e task inviato a Sales/Credit Manager.'); }
    if (kind === 'suspend') { setStatus('Sospeso'); addActivity('suspend', 'Cliente sospeso', 'Nuove esposizioni consentite solo previa autorizzazione Credit Manager.'); }
    if (kind === 'increase') { setCreditLimit(v => Math.round(v * 1.1)); addActivity('increase', 'Fido aumentato +10%', 'Delibera demo registrata, audit log aggiornato e memo credito generato.'); }
    if (kind === 'decrease') { setCreditLimit(v => Math.round(v * 0.85)); addActivity('decrease', 'Fido ridotto -15%', 'Nuovo limite applicato in policy credito e notificato a Sales.'); }
    if (kind === 'guarantee') addActivity('guarantee', 'Garanzie richieste', 'Richiesto anticipo, garanzia o delibera amministrativa prima di nuove forniture.');
    if (kind === 'collection') addActivity('collection', 'Collection avviata', 'Piano di recupero aperto con priorità in base ad aging e expected loss.');
    if (kind === 'plan') addActivity('plan', 'Piano di rientro creato', 'Rateizzazione demo generata su scaduto e task assegnato al Credit Manager.');
    if (kind === 'memo') addActivity('memo', 'Memo credito generato', 'Sintesi operativa pronta per Comitato Crediti e CFO.');
    if (kind === 'watchlist') addActivity('watchlist', 'Cliente aggiunto a watchlist', 'Monitoraggio automatico attivato su DSO, scaduto, score provider e variazioni anagrafiche.');
    if (kind === 'documents') addActivity('documents', 'Richiesta documenti inviata', 'Email demo inviata: bilancino, aging aggiornato, CR, referenze e condizioni di pagamento.');
    if (kind === 'audit') addActivity('audit', 'Audit log aggiornato', 'Evento operativo registrato con owner, motivazione e prossima azione.');
    if (kind === 'email') addActivity('email', 'Email automatica generata', 'Bozza sollecito / revisione fido pronta per invio da Credit Office.');
  };
  const scheduleReview = () => addActivity('review', `Revisione posizione tra ${review}`, `Task creato per Credit Manager: riesame fido, scaduto, DSO e rating provider.`);

  return <section className="customer-credit-file">
    {toast && <div className="demo-toast">✓ {toast}</div>}
    <div className="credit-file-header">
      <div>
        <span className="eyebrow">Customer Credit File™</span>
        <h2>{customer.name}</h2>
        <p>P.IVA {customer.vat || '90000000000'} · {customer.segment} · cliente attivo da {relationshipAge} anni · stato credito: <Badge tone={status === 'Attivo' ? 'green' : status === 'Sospeso' ? 'orange' : 'red'}>{status}</Badge></p>
      </div>
      <div className={`credit-risk-pill ${tone}`}>
        <strong>{riskLabel(tone)}</strong>
        <span>Provider score {score}/100 · DSO {customer.dso} gg</span>
      </div>
    </div>

    <div className="credit-file-kpis">
      <div><span>Fido attuale</span><strong>{compactMoney(creditLimit)}</strong></div>
      <div><span>Fido utilizzato</span><strong>{usage}%</strong></div>
      <div><span>Esposizione aperta</span><strong>{compactMoney(customer.exposure)}</strong></div>
      <div><span>Scaduto</span><strong>{compactMoney(customer.overdue)}</strong></div>
      <div><span>A scadere 30/60</span><strong>{compactMoney(customer.dueSoon)}</strong></div>
      <div><span>DSO</span><strong>{customer.dso} gg</strong></div>
      <div><span>Expected loss</span><strong>{compactMoney(customer.expectedLoss)}</strong></div>
      <div><span>Margine</span><strong>{customer.margin.toFixed(1).replace('.', ',')}%</strong></div>
    </div>

    <div className="grid two credit-file-grid">
      <Panel title="Aging pagamenti" subtitle="Fatture a scadere e scadute per fascia temporale">
        <BarChart data={aging} height={230} />
      </Panel>
      <Panel title="Rischiosità provider esterno" subtitle="Score, rating e limite credito ricevuti da Report Aziende®">
        <div className="provider-credit-box">
          <GaugeChart value={score} label="Score provider" />
          <div>
            <div><span>Provider</span><strong>Report Aziende®</strong></div>
            <div><span>Rating</span><strong>{score >= 75 ? 'A' : score >= 60 ? 'B' : score >= 45 ? 'C' : 'D'}</strong></div>
            <div><span>Limite credito provider</span><strong>{compactMoney(Math.round((company?.creditLimit || creditLimit) * 1.1))}</strong></div>
            <div><span>Eventi negativi</span><strong>{company?.hasProtests ? 'Presenti' : 'Assenti'}</strong></div>
            <div><span>Pregiudizievoli</span><strong>{company?.hasPrejudicials ? 'Presenti' : 'Assenti'}</strong></div>
          </div>
        </div>
      </Panel>
    </div>

    <Panel title="Elenco fatture cliente" subtitle="Fatture pagate, aperte, a scadere e scadute con azione operativa suggerita">
      <div className="invoice-filter-tabs">
        {['Tutte','A scadere','Scaduta','Pagata'].map(item => <button key={item} className={invoiceFilter===item?'active':''} onClick={()=>setInvoiceFilter(item)}>{item}</button>)}
      </div>
      <DataTable columns={[
        { key:'number', label:'Fattura' },
        { key:'issueDate', label:'Data', render:r=>fmtDate(r.issueDate) },
        { key:'dueDate', label:'Scadenza', render:r=>fmtDate(r.dueDate) },
        { key:'amount', label:'Importo', render:r=>compactMoney(r.amount) },
        { key:'status', label:'Stato', render:r=><Badge tone={statusTone(r.status)}>{r.status}</Badge> },
        { key:'days', label:'Giorni', render:r=>r.status==='A scadere' ? `${Math.abs(r.days)} gg alla scadenza` : r.status==='Pagata' ? `${r.days} gg` : `+${r.days} gg` },
        { key:'action', label:'Azione' }
      ]} rows={filteredInvoices} />
    </Panel>

    <div className="grid two credit-file-grid">
      <Panel title="Azioni operative credito" subtitle="Decisioni demo con audit log, task e aggiornamento stato cliente">
        <div className="credit-file-actions">
          <button onClick={()=>action('block')}>Blocca cliente</button>
          <button onClick={()=>action('suspend')}>Sospendi nuove forniture</button>
          <button onClick={()=>action('increase')}>Aumenta fido +10%</button>
          <button onClick={()=>action('decrease')}>Riduci fido -15%</button>
          <button onClick={()=>action('guarantee')}>Richiedi garanzie</button>
          <button onClick={()=>action('collection')}>Avvia collection</button>
          <button onClick={()=>action('plan')}>Piano di rientro</button>
          <button onClick={()=>action('memo')}>Genera memo credito</button>
          <button onClick={()=>action('watchlist')}>Aggiungi a watchlist</button>
          <button onClick={()=>action('documents')}>Richiedi documenti</button>
          <button onClick={()=>action('audit')}>Salva audit log</button>
          <button onClick={()=>action('email')}>Genera email</button>
        </div>
      </Panel>
      <Panel title="Revisione posizione" subtitle="Programmazione riesame fido, scaduto, DSO e rating provider">
        <div className="review-scheduler">
          <label>Rivedi posizione tra<select value={review} onChange={e=>setReview(e.target.value)}><option>1 mese</option><option>3 mesi</option><option>6 mesi</option><option>12 mesi</option></select></label>
          <button onClick={scheduleReview}>Programma revisione</button>
          <p>La revisione crea un task per Credit Manager e aggiorna audit log e watchlist cliente.</p>
        </div>
      </Panel>
    </div>

    <Panel title="Timeline attività credito" subtitle="Azioni generate nella demo e storico eventi cliente">
      <div className="credit-timeline">
        {activities.length === 0 && <div className="empty-activity-state">Nessuna nuova attività. Usa i pulsanti operativi per generare task, audit log e decisioni credito.</div>}
        {activities.map(item => <div key={item.id} className={`credit-timeline-item ${item.type}`}><span>{item.time}</span><strong>{item.title}</strong><p>{item.detail}</p></div>)}
        <div className="credit-timeline-item"><span>12/06/26 09:40</span><strong>Aggiornamento provider Report Aziende®</strong><p>Score, rating, eventi negativi e limite credito aggiornati automaticamente.</p></div>
        <div className="credit-timeline-item"><span>08/06/26 15:22</span><strong>Sollecito pagamento inviato</strong><p>Workflow collection attivato su fatture con aging superiore alla policy.</p></div>
      </div>
    </Panel>
  </section>;
}
