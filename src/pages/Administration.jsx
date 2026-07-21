import { useMemo, useState, useCallback } from 'react';
import Panel from '../components/ui/Panel';
import KpiCard from '../components/ui/KpiCard';
import Badge from '../components/ui/Badge';
import DataTable from '../components/ui/DataTable';

const MODULE_OPTIONS = ['Core', 'Credit', 'Collection', 'Report', 'Administration', 'AI Advisor', 'Customer Intelligence', 'New Customer'];
const STATUS_OPTIONS = ['Attivo', 'Limitato', 'Sospeso', 'Bloccato'];
const ROLE_OPTIONS = ['Credit Manager', 'CFO', 'Sales Director', 'Back Office', 'CEO', 'Collection Manager', 'Tenant Admin'];
const PROFILE_OPTIONS = ['Approver', 'Executive', 'Commerciale', 'Operator', 'Admin', 'Viewer'];
const SLA_OPTIONS = ['Immediato', '4 ore', '1 giorno', '2 giorni', '3 giorni'];
const OWNER_OPTIONS = ['Sistema', 'Area Manager', 'Credit Manager', 'CFO', 'CEO', 'Board'];
const ESCALATION_OPTIONS = ['Nessuna', 'Credit Manager', 'CFO', 'CEO', 'Board', 'Comitato Rischi'];

const defaultUsers = [
  { id: 'u1', name: 'Giulia Rinaldi', role: 'Credit Manager', profile: 'Approver', modules: ['Credit', 'Collection', 'Report'], last: 'Oggi 09:42', status: 'Attivo' },
  { id: 'u2', name: 'Marco Ferri', role: 'CFO', profile: 'Executive', modules: ['Core', 'Credit', 'Administration'], last: 'Ieri 18:11', status: 'Attivo' },
  { id: 'u3', name: 'Laura De Santis', role: 'Sales Director', profile: 'Commerciale', modules: ['New Customer', 'Customer Intelligence'], last: '2 giorni fa', status: 'Attivo' },
  { id: 'u4', name: 'Andrea Conti', role: 'Back Office', profile: 'Operator', modules: ['Collection', 'Report'], last: 'Oggi 08:15', status: 'Limitato' },
];

const thresholds = [
  { area: 'Evasione automatica', rule: 'Score ≥ 70, assenza eventi, importo ≤ €2.000', owner: 'Sistema', level: 'Auto' },
  { area: 'Area Manager', rule: '€2.001 - €5.000 o primo ordine con score ≥ 60', owner: 'Area Manager', level: 'Media' },
  { area: 'Direzione Commerciale', rule: '€5.001 - €10.000 o DSO cliente > 75 giorni', owner: 'Sales Director', level: 'Alta' },
  { area: 'Direzione Amm.va / CFO', rule: '> €10.000, score < 55, evento negativo o scaduto > 90 giorni', owner: 'CFO / Credit Manager', level: 'Critica' },
];

const providers = [
  { provider: 'Report Aziende', scope: 'Anagrafica, score, rating, eventi negativi, bilanci', mode: 'API REST / Demo', status: 'Connesso' },
  { provider: 'ERP Cliente', scope: 'Fatture, DSO, aging, incassi, esposizione commerciale', mode: 'Data feed CSV/API', status: 'Demo' },
  { provider: 'CRM Cliente', scope: 'Pipeline, lead, opportunità, owner commerciale', mode: 'Connector', status: 'Configurabile' },
  { provider: 'Tesoreria', scope: 'Incassi, scadenze, flussi previsionali', mode: 'Upload protetto', status: 'Opzionale' },
];

const audit = [
  { time: '10:12', event: 'Policy credito aggiornata', user: 'Marco Ferri', result: 'Versione 3.2 pubblicata' },
  { time: '09:47', event: 'Nuovo cliente valutato', user: 'Giulia Rinaldi', result: 'Autorizzazione Credit Manager' },
  { time: '09:21', event: 'API Report Aziende interrogata', user: 'Sistema', result: 'Score e limite credito aggiornati' },
  { time: '08:52', event: 'Export collection generato', user: 'Andrea Conti', result: 'Piano operativo scaricato' },
  { time: 'Ieri', event: 'Ruolo utente modificato', user: 'Admin tenant', result: 'Sales Director abilitato su Customer Intelligence' },
];

const defaultWorkflow = [
  { id: 'wf1', level: 'Auto approval', amount: '≤ €20K', condition: 'Score ≥ 72 · no eventi', owner: 'Sistema', sla: 'Immediato', approver: 'Policy Engine', escalation: 'Nessuna', action: 'Approva' },
  { id: 'wf2', level: 'Area Manager', amount: '€20K - €50K', condition: 'Score ≥ 62', owner: 'Area Manager', sla: '4 ore', approver: 'Sales Director', escalation: 'Credit Manager', action: 'Valuta' },
  { id: 'wf3', level: 'Credit Manager', amount: '€50K - €150K', condition: 'Score ≥ 55', owner: 'Credit Manager', sla: '1 giorno', approver: 'CFO', escalation: 'CFO', action: 'Approva fido' },
  { id: 'wf4', level: 'CFO / Board', amount: '> €150K', condition: 'Score < 55 o evento negativo', owner: 'CFO', sla: '2 giorni', approver: 'Board', escalation: 'Comitato Rischi', action: 'Delibera' },
];

function statusTone(status) {
  if (status === 'Attivo') return 'green';
  if (status === 'Limitato') return 'orange';
  return 'red';
}

function UserDrawer({ user, onClose, onSave, onDelete, onDuplicate }) {
  const [draft, setDraft] = useState(user);
  const toggleModule = useCallback((module) => {
    setDraft(prev => ({
      ...prev,
      modules: prev.modules.includes(module)
        ? prev.modules.filter(item => item !== module)
        : [...prev.modules, module],
    }));
  }, []);

  return <div className="admin-drawer-backdrop" role="presentation" onMouseDown={onClose}>
    <aside className="admin-config-drawer" role="dialog" aria-modal="true" aria-label="Configurazione utente" onMouseDown={e => e.stopPropagation()}>
      <header>
        <div>
          <span>RBAC configuration</span>
          <h2>{draft.id ? 'Modifica utente' : 'Aggiungi utente'}</h2>
        </div>
        <button type="button" className="drawer-close" onClick={onClose}>×</button>
      </header>

      <div className="drawer-form-grid">
        <label><span>Nome utente</span><input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <label><span>Ruolo</span><select value={draft.role} onChange={e => setDraft({ ...draft, role: e.target.value })}>{ROLE_OPTIONS.map(item => <option key={item}>{item}</option>)}</select></label>
        <label><span>Profilo</span><select value={draft.profile} onChange={e => setDraft({ ...draft, profile: e.target.value })}>{PROFILE_OPTIONS.map(item => <option key={item}>{item}</option>)}</select></label>
        <label><span>Stato</span><select value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value })}>{STATUS_OPTIONS.map(item => <option key={item}>{item}</option>)}</select></label>
      </div>

      <section className="drawer-module-section">
        <h3>Moduli abilitati</h3>
        <div className="drawer-module-grid">
          {MODULE_OPTIONS.map(module => <label key={module} className={draft.modules.includes(module) ? 'checked' : ''}>
            <input type="checkbox" checked={draft.modules.includes(module)} onChange={() => toggleModule(module)} />
            <span>{module}</span>
          </label>)}
        </div>
      </section>

      <div className="drawer-action-row">
        <button type="button" className="primary" onClick={() => onSave({ ...draft, name: draft.name.trim() || 'Nuovo utente' })}>Salva modifiche</button>
        {draft.id && <button type="button" className="secondary" onClick={() => onDuplicate(draft)}>Duplica</button>}
        {draft.id && <button type="button" className="danger" onClick={() => onDelete(draft.id)}>Elimina</button>}
      </div>
    </aside>
  </div>;
}

function UsersRolesWidget({ users, setUsers }) {
  const [drawerUser, setDrawerUser] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2200);
  }, []);

  const addUser = () => setDrawerUser({ id: '', name: '', role: 'Credit Manager', profile: 'Approver', modules: ['Credit'], last: 'Mai', status: 'Attivo' });
  const saveUser = (user) => {
    if (user.id) {
      setUsers(prev => prev.map(item => item.id === user.id ? user : item));
      showToast('Utente aggiornato');
    } else {
      setUsers(prev => [{ ...user, id: `u${Date.now()}`, last: 'Creato ora' }, ...prev]);
      showToast('Nuovo utente aggiunto');
    }
    setDrawerUser(null);
  };
  const deleteUser = (id) => {
    setUsers(prev => prev.filter(item => item.id !== id));
    setDrawerUser(null);
    showToast('Utente eliminato');
  };
  const duplicateUser = (user) => {
    setUsers(prev => [{ ...user, id: `u${Date.now()}`, name: `${user.name} Copy`, status: 'Limitato', last: 'Creato ora' }, ...prev]);
    setDrawerUser(null);
    showToast('Utente duplicato');
  };

  const columns = [
    { key: 'name', label: 'Utente' },
    { key: 'role', label: 'Ruolo' },
    { key: 'profile', label: 'Profilo' },
    { key: 'modules', label: 'Moduli', render: r => <span className="module-pill-list">{r.modules.map(item => <em key={item}>{item}</em>)}</span> },
    { key: 'status', label: 'Stato', render: r => <select className={`status-select ${statusTone(r.status)}`} value={r.status} onChange={(e) => setUsers(prev => prev.map(item => item.id === r.id ? { ...item, status: e.target.value } : item))}>{STATUS_OPTIONS.map(item => <option key={item}>{item}</option>)}</select> },
    { key: 'actions', label: 'Azioni', render: r => <button type="button" className="mini-action" onClick={(e) => { e.stopPropagation(); setDrawerUser(r); }}>Modifica</button> },
  ];

  return <>
    <Panel title="Utenti e ruoli" subtitle="RBAC configurabile per tenant cliente" className="admin-users-widget" action={<div className="panel-button-row"><button type="button" onClick={addUser}>+ Aggiungi</button><button type="button" onClick={() => setDrawerUser(users[0])}>Configura</button></div>}>
      {toast && <div className="admin-inline-toast">{toast}</div>}
      <DataTable columns={columns} rows={users} onRowClick={setDrawerUser} />
    </Panel>
    {drawerUser && <UserDrawer user={drawerUser} onClose={() => setDrawerUser(null)} onSave={saveUser} onDelete={deleteUser} onDuplicate={duplicateUser} />}
  </>;
}

function WorkflowApprovalWidget({ workflow, setWorkflow }) {
  const updateRow = (id, field, value) => setWorkflow(prev => prev.map(row => row.id === id ? { ...row, [field]: value } : row));
  const addWorkflow = () => setWorkflow(prev => [...prev, { id: `wf${Date.now()}`, level: 'Nuovo livello', amount: 'Da definire', condition: 'Score / rischio', owner: 'Credit Manager', sla: '1 giorno', approver: 'CFO', escalation: 'CFO', action: 'Valuta' }]);
  const removeWorkflow = (id) => setWorkflow(prev => prev.filter(row => row.id !== id));

  return <Panel title="Workflow approvativi" subtitle="Soglie, owner, SLA ed escalation leggibili e modificabili" className="workflow-approval-widget" action={<button type="button" className="mini-action" onClick={addWorkflow}>+ Livello</button>}>
    <div className="workflow-step-strip">
      {workflow.map((row, idx) => <div key={row.id} className="workflow-step-card">
        <span>{idx + 1}</span><strong>{row.level}</strong><em>{row.amount}</em><small>{row.sla}</small>
      </div>)}
    </div>
    <div className="workflow-editor-table">
      <div className="workflow-head"><span>Livello</span><span>Importo</span><span>Condizione</span><span>Owner</span><span>SLA</span><span>Approver</span><span>Escalation</span><span>Azione</span></div>
      {workflow.map(row => <div className="workflow-row" key={row.id}>
        <input value={row.level} onChange={e => updateRow(row.id, 'level', e.target.value)} />
        <input value={row.amount} onChange={e => updateRow(row.id, 'amount', e.target.value)} />
        <input value={row.condition} onChange={e => updateRow(row.id, 'condition', e.target.value)} />
        <select value={row.owner} onChange={e => updateRow(row.id, 'owner', e.target.value)}>{OWNER_OPTIONS.map(item => <option key={item}>{item}</option>)}</select>
        <select value={row.sla} onChange={e => updateRow(row.id, 'sla', e.target.value)}>{SLA_OPTIONS.map(item => <option key={item}>{item}</option>)}</select>
        <select value={row.approver} onChange={e => updateRow(row.id, 'approver', e.target.value)}>{OWNER_OPTIONS.map(item => <option key={item}>{item}</option>)}</select>
        <select value={row.escalation} onChange={e => updateRow(row.id, 'escalation', e.target.value)}>{ESCALATION_OPTIONS.map(item => <option key={item}>{item}</option>)}</select>
        <div className="workflow-actions-cell"><input value={row.action} onChange={e => updateRow(row.id, 'action', e.target.value)} /><button type="button" onClick={() => removeWorkflow(row.id)}>×</button></div>
      </div>)}
    </div>
  </Panel>;
}

export default function Administration() {
  const [brand, setBrand] = useState('Inteliora® Credit Platform');
  const [users, setUsers] = useState(defaultUsers);
  const [workflow, setWorkflow] = useState(defaultWorkflow);
  const apiKey = useMemo(() => 'inteliora_demo_' + Math.random().toString(36).slice(2, 10).toUpperCase(), []);

  return <main className="page centered-page admin-page admin-v1137">
    <h1>ADMINISTRATION</h1>
    <p>Console tenant per utenti, ruoli, permessi, soglie credito, provider dati, audit log, API key demo, workflow approvativi e branding cliente.</p>

    <div className="kpi-row four">
      <KpiCard icon="USR" label="Utenti configurati" value={users.length} trend="profili e permessi modificabili" tone="blue" />
      <KpiCard icon="RBAC" label="Ruoli & permessi" value="6" trend="CEO, CFO, Credit, Sales" tone="cyan" />
      <KpiCard icon="API" label="Provider dati" value="4" trend="1 connesso, 3 demo" tone="green" />
      <KpiCard icon="LOG" label="Audit eventi" value="248" trend="ultimi 30 giorni" tone="orange" />
    </div>

    <div className="grid two admin-main-grid">
      <UsersRolesWidget users={users} setUsers={setUsers} />
      <Panel title="Permessi moduli" subtitle="Attivazione selettiva per cliente e ruolo">
        <div className="admin-permission-grid">
          {['Core Platform','Credit Workflow','Customer Credit','Collection','AI Credit Advisor','Administration'].map((m,i)=><div key={m}><b>{m}</b><span>{i<4?'Abilitato tenant demo':'Solo admin'}</span><em>{['CEO/CFO/Credit','Credit/Sales','Sales/Credit','Credit/Back Office','Executive users','Tenant admin'][i]}</em></div>)}
        </div>
      </Panel>
    </div>

    <WorkflowApprovalWidget workflow={workflow} setWorkflow={setWorkflow} />

    <div className="grid two">
      <Panel title="Soglie credito e autorizzazioni" subtitle="Regole modificabili senza cambiare codice">
        <DataTable columns={[{key:'area',label:'Livello'},{key:'rule',label:'Regola'},{key:'owner',label:'Owner'},{key:'level',label:'Priorità',render:r=><Badge tone={r.level==='Critica'?'red':r.level==='Alta'?'orange':r.level==='Media'?'blue':'green'}>{r.level}</Badge>}]} rows={thresholds}/>
      </Panel>
      <Panel title="Configurazione provider dati" subtitle="Dati esterni e interni separati per fonte e finalità">
        <DataTable columns={[{key:'provider',label:'Provider'},{key:'scope',label:'Dati'},{key:'mode',label:'Modalità'},{key:'status',label:'Stato',render:r=><Badge tone={r.status==='Connesso'?'green':r.status==='Demo'?'blue':'orange'}>{r.status}</Badge>}]} rows={providers}/>
      </Panel>
    </div>

    <div className="grid two">
      <Panel title="API key demo & integrazioni" subtitle="Ambiente simulato per demo commerciale">
        <div className="api-key-box"><span>Demo API Key</span><strong>{apiKey}</strong><button className="secondary" onClick={()=>navigator.clipboard?.writeText(apiKey)}>Copia key</button></div>
        <div className="decision-callout"><strong>Sicurezza</strong><span>In produzione: OAuth2, RBAC, audit log immutabile, segregazione tenant, cifratura a riposo e in transito, GDPR by design.</span></div>
      </Panel>
      <Panel title="Branding cliente" subtitle="Personalizzazione tenant demo">
        <label className="admin-label">Nome piattaforma cliente</label>
        <input className="admin-input" value={brand} onChange={e=>setBrand(e.target.value)} />
        <div className="tenant-preview"><b>{brand}</b><span>Dark enterprise theme · Logo cliente · Palette personalizzabile · Moduli attivabili</span></div>
      </Panel>
    </div>

    <Panel title="Audit log" subtitle="Eventi tenant e tracciabilità delle decisioni">
      <DataTable columns={[{key:'time',label:'Ora'},{key:'event',label:'Evento'},{key:'user',label:'Utente'},{key:'result',label:'Esito'}]} rows={audit}/>
    </Panel>
  </main>;
}
