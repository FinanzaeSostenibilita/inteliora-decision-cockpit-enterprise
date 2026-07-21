import { useMemo, useState, useCallback } from 'react';
import Panel from '../components/ui/Panel';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';
import { portfolioCustomers } from '../data/customerPortfolio';

const eur = (v) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v || 0);
const now = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

function toneMeta(tone) {
  if (tone === 'green') return { label: 'Verde', decision: 'Aumenta fido', action: 'Cliente riattivabile/sviluppabile: esposizione autorizzata con presidio ordinario.' };
  if (tone === 'orange') return { label: 'Giallo', decision: 'Approfondisci / documenti', action: 'Anagrafica riattivabile solo con documentazione integrativa, garanzie o delibera Credit Manager.' };
  return { label: 'Rosso', decision: 'Blocca / garanzie', action: 'Blocco nuove esposizioni o garanzie prima di proseguire.' };
}

function policy(customer, requested, manualTone) {
  if (manualTone) {
    const meta = toneMeta(manualTone);
    return { tone: manualTone, ...meta, increase: manualTone === 'green', manual: true };
  }
  const utilization = requested / Math.max(1, customer.creditLimit);
  const stress = customer.dso > 80 || customer.overdue > customer.exposure * 0.22 || customer.state === 'Bloccato';
  const positive = customer.state === 'Attivo' && customer.dso <= 55 && customer.overdue < customer.exposure * 0.12 && customer.margin >= 6;
  if (positive && utilization <= 1.25) return { tone: 'green', label: 'Verde', decision: 'Aumenta fido', action: 'Cliente positivo: aumento fido selettivo consentito.', increase: true };
  if (stress || utilization > 1.45) return { tone: 'red', label: 'Rosso', decision: 'Blocca / garanzie', action: 'Blocco nuove esposizioni o garanzie prima di proseguire.', increase: false };
  return { tone: 'orange', label: 'Giallo', decision: 'Mantieni / autorizza', action: 'Richiedere approvazione e mantenere fido controllato.', increase: false };
}

function nextStatusFromTone(tone) {
  if (tone === 'green') return 'Attivo';
  if (tone === 'orange') return 'Sospeso in verifica';
  return 'Bloccato';
}

export default function CreditPolicyDesigner() {
  const [selectedId, setSelectedId] = useState(portfolioCustomers[0].id);
  const [customerSearch, setCustomerSearch] = useState(portfolioCustomers[0].name);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const customer = portfolioCustomers.find((c) => c.id === selectedId) || portfolioCustomers[0];
  const [requested, setRequested] = useState(customer.creditLimit);
  const [manualToneByCustomer, setManualToneByCustomer] = useState({});
  const [caseStatusByCustomer, setCaseStatusByCustomer] = useState({});
  const [activityByCustomer, setActivityByCustomer] = useState({});
  const [documentRequest, setDocumentRequest] = useState('Bilancio aggiornato, situazione contabile, aging clienti/fornitori, centrale rischi e piano incassi.');
  const [showDecision, setShowDecision] = useState(false);

  const manualTone = manualToneByCustomer[selectedId];
  const result = useMemo(() => policy(customer, Number(requested), manualTone), [customer, requested, manualTone]);
  const increased10 = Math.round(customer.creditLimit * 1.1);
  const increased20 = Math.round(customer.creditLimit * 1.2);
  const currentStatus = caseStatusByCustomer[selectedId] || customer.state;
  const activities = activityByCustomer[selectedId] || [];
  const customerSuggestions = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    if (!query) return portfolioCustomers.slice(0, 8);
    return portfolioCustomers
      .filter((c) => `${c.name} ${c.vat || ''} ${c.sector || ''} ${c.region || ''} ${caseStatusByCustomer[c.id] || c.state}`.toLowerCase().includes(query))
      .slice(0, 8);
  }, [customerSearch, caseStatusByCustomer]);

  const addActivity = useCallback((title, description, tone = result.tone) => {
    setActivityByCustomer((prev) => ({
      ...prev,
      [selectedId]: [
        { time: now(), title, description, tone },
        ...(prev[selectedId] || [])
      ].slice(0, 8)
    }));
    setShowDecision(true);
  }, [selectedId, result.tone]);

  const applyDecision = useCallback((tone, title, description, newRequested) => {
    setManualToneByCustomer((prev) => ({ ...prev, [selectedId]: tone }));
    setCaseStatusByCustomer((prev) => ({ ...prev, [selectedId]: nextStatusFromTone(tone) }));
    if (typeof newRequested === 'number') setRequested(newRequested);
    addActivity(title, description, tone);
  }, [selectedId, addActivity]);

  const resetCustomer = (id) => {
    const c = portfolioCustomers.find((x) => x.id === id) || portfolioCustomers[0];
    setSelectedId(id);
    setCustomerSearch(c.name);
    setShowCustomerSuggestions(false);
    setRequested(c.creditLimit);
    setShowDecision(false);
  };

  const rows = [
    { k: 'Stato cliente', v: currentStatus },
    { k: 'Fido attuale', v: eur(customer.creditLimit) },
    { k: 'Esposizione', v: eur(customer.exposure) },
    { k: 'Scaduto', v: eur(customer.overdue) },
    { k: 'Utilizzo fido', v: `${Math.round((customer.exposure / Math.max(1, customer.creditLimit)) * 100)}%` },
    { k: 'DSO', v: `${customer.dso} gg` },
    { k: 'Margine EBITDA cliente', v: `${customer.margin.toFixed(1).replace('.', ',')}%` },
    { k: 'Richiesta / nuovo fido', v: eur(Number(requested)) }
  ];

  const decisionText = `DELIBERA CREDIT POLICY - ${customer.name}\n\nSemaforo finale: ${result.label}\nDecisione: ${result.decision}\nStato anagrafica: ${currentStatus}\nFido attuale: ${eur(customer.creditLimit)}\nNuovo fido/richiesta: ${eur(Number(requested))}\nEsposizione: ${eur(customer.exposure)}\nScaduto: ${eur(customer.overdue)}\nDSO: ${customer.dso} gg\n\nMotivazione AI: ${result.action}\n\nDocumentazione richiesta: ${documentRequest}\n\nUltime attività:\n${activities.map((a, i) => `${i + 1}. ${a.time} - ${a.title}: ${a.description}`).join('\n') || 'Nessuna attività manuale registrata.'}`;

  return <div className="page credit-policy-page centered-operational-page">
    <h1>CREDIT POLICY</h1>
    <p>Policy applicata ai clienti già acquisiti: semaforo dinamico su fido, esposizione, scaduto, DSO e marginalità. Il Credit Manager può bloccare, approfondire o riattivare l’anagrafica.</p>

    <Panel title="Selezione cliente e richiesta fido" subtitle="Il semaforo cambia in tempo reale; le azioni operative aggiornano stato, policy e verbale">
      <div className="approval-form-grid credit-policy-smart-grid">
        <label className="credit-policy-customer-search">Cliente
          <input
            value={customerSearch}
            onChange={(e) => { setCustomerSearch(e.target.value); setShowCustomerSuggestions(true); }}
            onFocus={() => setShowCustomerSuggestions(true)}
            placeholder="Cerca cliente per ragione sociale, P.IVA, settore o stato..."
          />
          {showCustomerSuggestions && <div className="credit-policy-suggestions">
            {customerSuggestions.map((c) => <button key={c.id} type="button" onClick={() => resetCustomer(c.id)}>
              <strong>{c.name}</strong>
              <span>{c.region} · {c.sector} · {caseStatusByCustomer[c.id] || c.state} · DSO {c.dso} gg</span>
            </button>)}
            {!customerSuggestions.length && <em>Nessuna azienda trovata</em>}
          </div>}
        </label>
        <label>Stato
          <div className={`credit-policy-readonly-field status ${String(currentStatus).toLowerCase().replace(/\s+/g,'-')}`}>{currentStatus}</div>
        </label>
        <label>DSO
          <div className="credit-policy-readonly-field">{customer.dso} gg</div>
        </label>
        <label>Nuovo fido / richiesta<input value={requested} onChange={(e) => { setRequested(e.target.value); setManualToneByCustomer((prev) => ({ ...prev, [selectedId]: undefined })); }} /></label>
        <label>Azione rapida<select onChange={(e) => { if (e.target.value === '10') setRequested(increased10); if (e.target.value === '20') setRequested(increased20); if (e.target.value === 'reduce') setRequested(Math.round(customer.creditLimit * 0.75)); setManualToneByCustomer((prev) => ({ ...prev, [selectedId]: undefined })); }} defaultValue=""><option value="">Seleziona</option><option value="10">Aumenta +10%</option><option value="20">Aumenta +20%</option><option value="reduce">Riduci -25%</option></select></label>
      </div>
    </Panel>

    <div className="grid two credit-policy-grid-v88">
      <Panel title="Semaforo affidamento" subtitle="Verde: riattiva/aumenta · Giallo: approfondisci · Rosso: blocco/garanzie">
        <div className={`policy-semaphore ${result.tone}`}><span/><span/><span/></div>
        <div className="approval-verdict"><Badge tone={result.tone}>Semaforo {result.label}</Badge><strong>{result.decision}</strong><p>{result.action}</p>{result.manual && <em>Decisione manuale applicata dal Credit Manager</em>}</div>

        <div className="policy-action-panel">
          <h3>Azioni operative Credit Manager</h3>
          <div className="policy-action-grid">
            <button onClick={() => applyDecision('green', 'Anagrafica riattivata', 'Cliente sbloccato: semaforo verde, fido operativo e monitoraggio ordinario.', Number(requested))}>Sblocca anagrafica → Verde</button>
            <button onClick={() => applyDecision('orange', 'Approfondimento richiesto', `Semaforo giallo: richiesta documentale attivata. Documenti: ${documentRequest}`, Math.min(Number(requested), customer.creditLimit))}>Richiedi documenti → Giallo</button>
            <button onClick={() => applyDecision('orange', 'Garanzie richieste', 'Autorizzazione subordinata a garanzie, anticipo o piano di rientro firmato.', Math.min(Number(requested), customer.creditLimit))}>Richiedi garanzie</button>
            <button onClick={() => applyDecision('orange', 'Fido ridotto', 'Fido ridotto del 25% e monitoraggio rafforzato su prossime scadenze.', Math.round(customer.creditLimit * 0.75))}>Riduci fido -25%</button>
            <button onClick={() => applyDecision('red', 'Nuove esposizioni bloccate', 'Blocco nuove forniture non garantite; escalation al Credit Manager.', Math.min(Number(requested), customer.creditLimit))}>Blocca nuove esposizioni</button>
            <button onClick={() => addActivity('Delibera generata', 'Verbale credit policy preparato per approvazione interna.', result.tone)}>Genera delibera</button>
          </div>
        </div>
      </Panel>

      <Panel title="Parametri policy"><DataTable columns={[{ key: 'k', label: 'Parametro' }, { key: 'v', label: 'Valore' }]} rows={rows} />
        <div className="policy-document-box">
          <strong>Documentazione aggiuntiva per riattivazione controllata</strong>
          <textarea value={documentRequest} onChange={(e) => setDocumentRequest(e.target.value)} />
        </div>
      </Panel>
    </div>

    <div className="grid two credit-policy-grid-v88">
      <Panel title="Stato anagrafica e attività" subtitle="Registro operativo visibile al Credit Manager">
        <div className={`policy-status-card ${result.tone}`}>
          <span>Stato operativo</span>
          <strong>{currentStatus}</strong>
          <p>{result.tone === 'green' ? 'Anagrafica operativa e fido utilizzabile.' : result.tone === 'orange' ? 'Anagrafica in verifica: serve documentazione/garanzie.' : 'Anagrafica bloccata: nessuna nuova esposizione non autorizzata.'}</p>
        </div>
        <div className="policy-timeline">
          {activities.length === 0 ? <p>Nessuna attività manuale registrata. Usa i pulsanti operativi per aggiornare l’anagrafica.</p> : activities.map((item, index) => <div key={`${item.time}-${index}`} className={`policy-timeline-item ${item.tone}`}><b>{item.time} · {item.title}</b><span>{item.description}</span></div>)}
        </div>
      </Panel>

      <Panel title="Verbale / output decisionale" subtitle="Si aggiorna quando il Credit Manager esegue un’azione">
        {showDecision ? <div className="credit-policy-report-box"><pre>{decisionText}</pre><div className="report-actions inline-actions"><button onClick={() => navigator.clipboard?.writeText(decisionText)}>Copia verbale</button><button onClick={() => addActivity('Policy salvata', 'Decisione salvata in demo e disponibile per report.', result.tone)}>Salva policy</button></div></div> : <div className="policy-empty-state"><strong>Seleziona un’azione</strong><p>La piattaforma genererà automaticamente verbale, stato anagrafica e tracciamento attività.</p></div>}
      </Panel>
    </div>
  </div>;
}
