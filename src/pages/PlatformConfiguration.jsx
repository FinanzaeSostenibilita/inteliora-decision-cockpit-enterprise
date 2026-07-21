import { useMemo, useState, useCallback } from 'react';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import KpiCard from '../components/ui/KpiCard';

const OWNER_OPTIONS = ['Sistema / Policy Engine', 'Back Office Crediti', 'Credit Manager', 'Sales Director', 'CFO Committee', 'Collection Team', 'Legal'];
const SLA_OPTIONS = ['Immediato', '4 ore', '1 giorno', '2 giorni', '5 giorni'];
const ACTION_OPTIONS = ['Approva automaticamente', 'Richiedi documenti', 'Avvia revisione fido', 'Aggiungi a watchlist', 'Blocca nuove forniture', 'Attiva piano rientro', 'Escalation CFO'];

const initialOnboardingRules = [
  { id: 'onb-1', label: 'Onboarding automatico basso rischio', enabled: true, threshold: 72, limit: 20000, owner: 'Sistema / Policy Engine', sla: 'Immediato', action: 'Approva automaticamente', impact: 'Riduce i tempi di approvazione sui clienti affidabili.' },
  { id: 'onb-2', label: 'Documenti obbligatori nuovi clienti', enabled: true, threshold: 60, limit: 50000, owner: 'Back Office Crediti', sla: '1 giorno', action: 'Richiedi documenti', impact: 'Blocca pratiche incomplete prima della prima fornitura.' },
  { id: 'onb-3', label: 'Escalation pratiche critiche', enabled: true, threshold: 55, limit: 100000, owner: 'CFO Committee', sla: '2 giorni', action: 'Escalation CFO', impact: 'Porta le eccezioni al livello autorizzativo corretto.' },
];

const initialPortfolioRules = [
  { id: 'por-1', label: 'Watchlist automatica deterioramento', enabled: true, threshold: 75, limit: 15, owner: 'Credit Manager', sla: '4 ore', action: 'Aggiungi a watchlist', impact: 'Evidenzia clienti con DSO, scaduto o score in peggioramento.' },
  { id: 'por-2', label: 'Blocco nuove esposizioni', enabled: true, threshold: 90, limit: 25000, owner: 'Credit Manager', sla: 'Immediato', action: 'Blocca nuove forniture', impact: 'Riduce il rischio incrementale su clienti sospesi o deteriorati.' },
  { id: 'por-3', label: 'Revisione fido periodica', enabled: true, threshold: 30, limit: 150000, owner: 'Sales Director', sla: '5 giorni', action: 'Avvia revisione fido', impact: 'Mantiene fidi coerenti con valore, marginalità e rischio cliente.' },
];

const initialCollectionRules = [
  { id: 'col-1', label: 'Sollecito automatico aging', enabled: true, threshold: 30, limit: 5000, owner: 'Collection Team', sla: '1 giorno', action: 'Richiedi documenti', impact: 'Attiva solleciti strutturati sui bucket 30/60/90 giorni.' },
  { id: 'col-2', label: 'Piano di rientro guidato', enabled: true, threshold: 75, limit: 25000, owner: 'Credit Manager', sla: '2 giorni', action: 'Attiva piano rientro', impact: 'Crea attività, owner e scadenze su esposizioni deteriorate.' },
  { id: 'col-3', label: 'Escalation legale o CFO', enabled: false, threshold: 120, limit: 50000, owner: 'Legal', sla: '2 giorni', action: 'Escalation CFO', impact: 'Porta al comitato i casi oltre soglia o con piano non rispettato.' },
];

function downloadText(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function Toggle({ active, onClick }) {
  return <button type="button" className={`config-toggle ${active ? 'on' : ''}`} onClick={onClick} aria-pressed={active}>
    <span />{active ? 'ON' : 'OFF'}
  </button>;
}

function RuleCard({ rule, onToggle, onUpdate, onTest }) {
  return <article className={`config-rule-card interactive ${rule.enabled ? 'enabled' : 'disabled'}`}>
    <div className="config-rule-head">
      <div>
        <strong>{rule.label}</strong>
        <p>{rule.impact}</p>
      </div>
      <Toggle active={rule.enabled} onClick={onToggle} />
    </div>

    <div className="config-editor-grid">
      <label>
        <span>Soglia</span>
        <input type="number" value={rule.threshold} onChange={(e) => onUpdate({ threshold: Number(e.target.value) })} />
      </label>
      <label>
        <span>Importo limite €</span>
        <input type="number" value={rule.limit} step="5000" onChange={(e) => onUpdate({ limit: Number(e.target.value) })} />
      </label>
      <label>
        <span>Owner</span>
        <select value={rule.owner} onChange={(e) => onUpdate({ owner: e.target.value })}>
          {OWNER_OPTIONS.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label>
        <span>SLA</span>
        <select value={rule.sla} onChange={(e) => onUpdate({ sla: e.target.value })}>
          {SLA_OPTIONS.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="wide">
        <span>Azione automatica</span>
        <select value={rule.action} onChange={(e) => onUpdate({ action: e.target.value })}>
          {ACTION_OPTIONS.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>
    </div>

    <div className="config-rule-actions">
      <button type="button" onClick={onTest}>Testa regola</button>
      <button type="button" onClick={() => onUpdate({ enabled: true })}>Attiva</button>
      <button type="button" onClick={() => onUpdate({ enabled: false })}>Disattiva</button>
    </div>
  </article>;
}

function ConfigSection({ title, subtitle, rules, setRules, accent, onTest }) {
  const updateRule = useCallback((id, patch) => {
    setRules(prev => prev.map(item => item.id === id ? { ...item, ...patch } : item));
  }, [setRules]);

  return <Panel title={title} subtitle={subtitle}>
    <div className={`config-section-strip ${accent}`} />
    <div className="config-rule-list">
      {rules.map(rule => <RuleCard
        key={rule.id}
        rule={rule}
        onToggle={() => updateRule(rule.id, { enabled: !rule.enabled })}
        onUpdate={(patch) => updateRule(rule.id, patch)}
        onTest={() => onTest(rule, title)}
      />)}
    </div>
  </Panel>;
}

function ApprovalMatrix({ matrix, setMatrix, pushAudit }) {
  const updateRow = (idx, field, value) => {
    setMatrix(prev => prev.map((row, i) => i === idx ? { ...row, [field]: value } : row));
    pushAudit(`Workflow approvativo aggiornato: ${matrix[idx].level}`);
  };

  const addLevel = () => {
    setMatrix(prev => [...prev, { level: 'Nuovo livello', amount: 'Da definire', condition: 'Score / rischio', owner: 'Credit Manager', sla: '1 giorno' }]);
    pushAudit('Nuovo livello workflow aggiunto');
  };

  const removeLevel = (idx) => {
    setMatrix(prev => prev.filter((_, i) => i !== idx));
    pushAudit('Livello workflow rimosso');
  };

  return <Panel title="Workflow approvativi" subtitle="Soglie, owner e SLA configurabili con layout leggibile" className="workflow-approval-widget" action={<button type="button" className="mini-action" onClick={addLevel}>+ Livello</button>}>
    <div className="workflow-step-strip">
      {matrix.map((row, idx) => <div key={`${row.level}-${idx}`} className="workflow-step-card">
        <span>{idx + 1}</span><strong>{row.level}</strong><em>{row.amount}</em><small>{row.sla}</small>
      </div>)}
    </div>
    <div className="workflow-editor-table compact">
      <div className="workflow-head"><span>Livello</span><span>Importo</span><span>Condizione</span><span>Owner</span><span>SLA</span><span>Azione</span></div>
      {matrix.map((row, idx) => <div className="workflow-row" key={`${row.level}-${idx}`}>
        <input value={row.level} onChange={(e) => updateRow(idx, 'level', e.target.value)} />
        <input value={row.amount} onChange={(e) => updateRow(idx, 'amount', e.target.value)} />
        <input value={row.condition} onChange={(e) => updateRow(idx, 'condition', e.target.value)} />
        <select value={row.owner} onChange={(e) => updateRow(idx, 'owner', e.target.value)}>{OWNER_OPTIONS.map(item => <option key={item}>{item}</option>)}</select>
        <select value={row.sla} onChange={(e) => updateRow(idx, 'sla', e.target.value)}>{SLA_OPTIONS.map(item => <option key={item}>{item}</option>)}</select>
        <button type="button" className="mini-action danger-mini" onClick={() => removeLevel(idx)}>Rimuovi</button>
      </div>)}
    </div>
  </Panel>;
}

export default function PlatformConfiguration({ company }) {
  const [onboarding, setOnboarding] = useState(initialOnboardingRules);
  const [portfolio, setPortfolio] = useState(initialPortfolioRules);
  const [collection, setCollection] = useState(initialCollectionRules);
  const [matrix, setMatrix] = useState([
    { level: 'Auto approval', amount: '≤ €20K', condition: 'Score ≥ 72', owner: 'Sistema / Policy Engine', sla: 'Immediato' },
    { level: 'Area Manager', amount: '€20K - €50K', condition: 'Score ≥ 62', owner: 'Sales Director', sla: '4 ore' },
    { level: 'Credit Manager', amount: '€50K - €150K', condition: 'Score ≥ 55', owner: 'Credit Manager', sla: '1 giorno' },
    { level: 'CFO Committee', amount: '> €150K', condition: 'Score < 55 / evento negativo', owner: 'CFO Committee', sla: '2 giorni' },
  ]);
  const [toast, setToast] = useState('');
  const [simulation, setSimulation] = useState(null);
  const [audit, setAudit] = useState(['Configurazione V109 caricata', 'Audit trail attivo']);

  const allRules = useMemo(() => [...onboarding, ...portfolio, ...collection], [onboarding, portfolio, collection]);
  const activeRules = useMemo(() => allRules.filter(r => r.enabled).length, [allRules]);
  const riskCoverage = Math.round((activeRules / Math.max(1, allRules.length)) * 100);
  const totalRules = allRules.length;

  const pushAudit = useCallback((message) => {
    const time = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    setAudit(prev => [`${time} · ${message}`, ...prev].slice(0, 7));
  }, []);

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
  }, []);

  const save = () => {
    pushAudit('Configurazione salvata');
    showToast('Configurazione salvata · regole aggiornate per il tenant demo');
  };

  const apply = () => {
    pushAudit('Regole applicate a onboarding, portafoglio e collection');
    showToast('Regole applicate · workflow e policy operativi aggiornati');
  };

  const testRule = (rule, area) => {
    const result = rule.enabled
      ? `${area}: ${rule.action} · Owner ${rule.owner} · SLA ${rule.sla}`
      : `${area}: regola disattiva, nessuna azione automatica.`;
    setSimulation({ title: rule.label, result, threshold: rule.threshold, limit: rule.limit });
    pushAudit(`Test regola: ${rule.label}`);
  };

  const simulateImpact = () => {
    setSimulation({
      title: `Scenario cliente · ${company?.name || 'Cliente demo'}`,
      result: `Con ${activeRules} regole attive, il sistema genera watchlist, documenti obbligatori, blocco nuove forniture o piano di rientro in base alle soglie impostate.`,
      threshold: riskCoverage,
      limit: company?.creditLimit || 0,
    });
    pushAudit('Simulazione impatto eseguita');
    showToast('Simulazione completata · anteprima aggiornata');
  };

  const exportGovernance = () => {
    const content = [
      'Inteliora® - Governance configuration demo',
      `Cliente esempio: ${company?.name || 'n/d'}`,
      `Regole attive: ${activeRules}/${totalRules}`,
      '',
      ...allRules.map(r => `${r.enabled ? 'ON' : 'OFF'} | ${r.label} | soglia ${r.threshold} | limite ${r.limit} | owner ${r.owner} | SLA ${r.sla} | azione ${r.action}`),
    ].join('\n');
    downloadText('inteliora-governance-configuration-demo.txt', content);
    pushAudit('Governance report esportato');
  };

  const restore = () => {
    setOnboarding(initialOnboardingRules);
    setPortfolio(initialPortfolioRules);
    setCollection(initialCollectionRules);
    setSimulation(null);
    pushAudit('Ripristinata configurazione standard');
    showToast('Configurazione standard ripristinata');
  };

  return <main className="page centered-page platform-config-page platform-config-clean">
    <section className="config-hero compact">
      <div>
        <Badge tone="blue">Administration · Configurazione Piattaforma</Badge>
        <h1>Console unica di governo operativo</h1>
        <p>Da qui il cliente configura regole di ingaggio, workflow approvativi, portafoglio clienti e collection. Ogni funzione è modificabile, testabile, applicabile e tracciata in audit log.</p>
      </div>
      <div className="config-hero-actions">
        <button className="primary" onClick={save}>Salva configurazione</button>
        <button className="secondary" onClick={simulateImpact}>Simula impatto</button>
        <button className="secondary" onClick={apply}>Applica regole</button>
      </div>
    </section>

    {toast && <div className="config-toast">{toast}</div>}

    <div className="kpi-row four">
      <KpiCard icon="RULE" label="Regole attive" value={`${activeRules}/${totalRules}`} trend="motore policy configurato" tone="blue" />
      <KpiCard icon="FLOW" label="Workflow" value={matrix.length} trend="livelli approvativi" tone="cyan" />
      <KpiCard icon="COV" label="Copertura rischio" value={`${riskCoverage}%`} trend="regole abilitate" tone="green" />
      <KpiCard icon="LOG" label="Audit trail" value="ON" trend={`${audit.length} eventi recenti`} tone="orange" />
    </div>

    <div className="config-navigation-note">
      <strong>Come si usa</strong>
      <span>Modifica soglie, owner, SLA e azioni automatiche. Poi usa “Testa regola”, “Simula impatto” e “Applica regole” per mostrare in demo cosa può fare il cliente.</span>
    </div>

    <div className="grid three config-grid-main">
      <ConfigSection title="Nuovi clienti" subtitle="Onboarding, documenti, scoring e approvazione iniziale" rules={onboarding} setRules={setOnboarding} accent="blue" onTest={testRule} />
      <ConfigSection title="Portafoglio clienti" subtitle="Fidi, watchlist, esposizioni, blocco e deterioramento" rules={portfolio} setRules={setPortfolio} accent="gold" onTest={testRule} />
      <ConfigSection title="Collection" subtitle="Aging, solleciti, piani di rientro ed escalation" rules={collection} setRules={setCollection} accent="red" onTest={testRule} />
    </div>

    <div className="grid two config-lower-grid">
      <ApprovalMatrix matrix={matrix} setMatrix={setMatrix} pushAudit={pushAudit} />
      <Panel title="Anteprima operativa" subtitle={`Esempio applicato al cliente selezionato: ${company?.name || 'cliente demo'}`}>
        <div className="config-simulation-box">
          {simulation ? <>
            <strong>{simulation.title}</strong>
            <p>{simulation.result}</p>
            <div className="config-simulation-metrics">
              <span><b>Soglia</b>{simulation.threshold}</span>
              <span><b>Limite</b>{Number(simulation.limit || 0).toLocaleString('it-IT')} €</span>
            </div>
          </> : <>
            <strong>Nessuna simulazione eseguita</strong>
            <p>Clicca su “Testa regola” o “Simula impatto” per visualizzare l'effetto operativo delle configurazioni.</p>
          </>}
        </div>
        <div className="config-impact-box compact">
          <div><b>Nuovo ordine</b><span>Controllo automatico fido e documenti.</span></div>
          <div><b>Watchlist</b><span>Attivazione su DSO, score e scaduto.</span></div>
          <div><b>Collection</b><span>Owner, SLA e piano di rientro.</span></div>
          <div><b>Audit</b><span>Versione regola e log decisionale.</span></div>
        </div>
      </Panel>
    </div>

    <div className="grid two config-lower-grid">
      <Panel title="Audit log configurazione" subtitle="Tracciabilità delle modifiche effettuate in demo">
        <div className="config-audit-list">
          {audit.map((item, idx) => <span key={`${item}-${idx}`}>{item}</span>)}
        </div>
      </Panel>
      <Panel title="Azioni amministrative" subtitle="Un unico punto di governo per evitare doppioni e configurazioni disperse">
        <div className="config-action-row vertical">
          <button className="primary" onClick={apply}>Applica regole al tenant</button>
          <button className="secondary" onClick={exportGovernance}>Esporta governance report</button>
          <button className="secondary" onClick={restore}>Ripristina versione standard</button>
        </div>
      </Panel>
    </div>
  </main>;
}
