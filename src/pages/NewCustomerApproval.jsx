import { useMemo, useState } from 'react';
import Panel from '../components/ui/Panel';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';

const eur = (v) => new Intl.NumberFormat('it-IT', { style:'currency', currency:'EUR', maximumFractionDigits:0 }).format(v || 0);

const prospects = [
  {
    id:'prospect-1',
    name:'Mira Plast S.r.l.',
    vat:'IT09233170961',
    sector:'Packaging plastico',
    region:'Lombardia',
    creditState:'Attivo',
    dso:54,
    amount:42000,
    terms:'60 gg DF',
    providerScore:74,
    rating:'B',
    events:'Assenti',
    internalExperience:'Nessuna esperienza interna',
    requestedBy:'Marco Ferri · Sales Area Nord',
    outcome:'Approvato',
    owner:'Credit Manager'
  },
  {
    id:'prospect-2',
    name:'Nord Mechanics S.p.A.',
    vat:'IT04488130280',
    sector:'Meccanica',
    region:'Veneto',
    creditState:'Sospeso',
    dso:78,
    amount:125000,
    terms:'90 gg DF',
    providerScore:69,
    rating:'B',
    events:'Assenti',
    internalExperience:'Lead commerciale nuovo',
    requestedBy:'Laura De Santis · Sales Director',
    outcome:'Approvato con garanzie',
    owner:'CFO'
  },
  {
    id:'prospect-3',
    name:'Alfa Contract S.r.l.',
    vat:'IT01544780988',
    sector:'Contract edilizia',
    region:'Emilia Romagna',
    creditState:'Bloccato',
    dso:96,
    amount:85000,
    terms:'90 gg DF',
    providerScore:48,
    rating:'C',
    events:'Alert marginalità',
    internalExperience:'Non presente',
    requestedBy:'Andrea Lodi · Key Account',
    outcome:'Respinto',
    owner:'Direzione'
  }
];

const baseDocuments = [
  { id:'visura', name:'Visura camerale aggiornata', owner:'Back office', status:'complete' },
  { id:'bilancio', name:'Bilancio ultimo esercizio / situazione aggiornata', owner:'Cliente', status:'complete' },
  { id:'id', name:'Documento identità legale rappresentante', owner:'Cliente', status:'pending' },
  { id:'iban', name:'Coordinate bancarie / IBAN fatturazione', owner:'Amministrazione', status:'complete' },
  { id:'aml', name:'Modulo AML / KYC', owner:'Compliance', status:'pending' },
  { id:'referenze', name:'Referenze commerciali / condizioni di fornitura', owner:'Sales', status:'missing' }
];

const statusLabel = {
  complete:'Completo',
  pending:'In attesa',
  missing:'Mancante'
};

const statusTone = {
  complete:'green',
  pending:'orange',
  missing:'red'
};

function evaluate(prospect, amount, terms, documents){
  const days = Number(String(terms).match(/\d+/)?.[0] || 60);
  const score = Number(prospect.providerScore || 55);
  const amountRisk = amount > 100000 ? 12 : amount > 50000 ? 6 : 0;
  const termRisk = days >= 90 ? 12 : days >= 60 ? 6 : 0;
  const missingDocs = documents.filter(d => d.status !== 'complete').length;
  const documentPenalty = missingDocs >= 3 ? 10 : missingDocs >= 1 ? 5 : 0;
  const decisionScore = Math.max(0, Math.min(100, score - amountRisk - termRisk - documentPenalty));
  const suspended = documents.some(d => d.status === 'missing');
  const outcome = suspended
    ? 'DELIBERA SOSPESA'
    : decisionScore >= 68
      ? 'APPROVATO'
      : decisionScore >= 50
        ? 'APPROVATO CON GARANZIE'
        : 'RESPINTO';
  const tone = outcome === 'APPROVATO' ? 'green' : outcome === 'APPROVATO CON GARANZIE' || outcome === 'DELIBERA SOSPESA' ? 'orange' : 'red';
  const owner = amount > 100000 || outcome !== 'APPROVATO' ? 'CFO / Direzione' : 'Credit Manager';
  const approvedLimit = outcome === 'APPROVATO'
    ? amount
    : outcome === 'APPROVATO CON GARANZIE'
      ? Math.round(amount * 0.75)
      : outcome === 'DELIBERA SOSPESA'
        ? 0
        : 0;
  const conditions = outcome === 'APPROVATO'
    ? ['Fido iniziale entro importo richiesto', 'Monitoraggio prime tre scadenze', 'Revisione automatica a 90 giorni']
    : outcome === 'APPROVATO CON GARANZIE'
      ? ['Anticipo 30%', 'Saldo massimo 60 gg', 'Garanzia o delibera CFO']
      : outcome === 'DELIBERA SOSPESA'
        ? ['Completare documentazione', 'Sospendere apertura posizione', 'Nuova valutazione dopo integrazione']
        : ['Non aprire nuova esposizione', 'Richiedere pagamento anticipato', 'Rivalutazione dopo nuovi dati'];
  return { decisionScore, outcome, tone, owner, approvedLimit, conditions, missingDocs };
}

const sanitizePdfText = (value) => String(value || '').replace(/[()\\]/g, ' ');
const demoReportPathFor = (entity) => {
  const name = String(entity?.name || '').toUpperCase();
  if (name.includes('BALLAN')) return './reports/Report_BALLAN_S_P_A__2026-06-25.pdf';
  if (name.includes('COLONNELLI')) return './reports/Report_COLONNELLI_2_PUNTOZERO_S_R_L__2026-06-23.pdf';
  if (name.includes('FALCO')) return './reports/Report_FALCO_S_R_L__2026-06-25.pdf';
  if (name.includes('TAGINA')) return './reports/Report_TAGINA_S_P_A__2026-06-25.pdf';
  if (name.includes('OTTO')) return './reports/Report_OTTO_BOCK_SOLUZIONI_ORTOPEDICHE_S_R_L__2026-06-25.pdf';
  if (name.includes('COMPLAST')) return './reports/Report_COMPLAST_ITALIA_S_R_L__2026-06-25.pdf';
  if (name.includes('CIMSA')) return './reports/Report_CIMSA_ADRIATICO_S_R_L__2026-06-25.pdf';
  if (name.includes('INGEGNERIA')) return './reports/Report_INGEGNERIA___SOFTWARE_INDUSTRIALE_S_P_A__2026-06-25.pdf';
  return './reports/Report_COLONNELLI_2_PUNTOZERO_S_R_L__2026-06-23.pdf';
};
const createSimplePdf = ({ title, lines }) => {
  const safeTitle = sanitizePdfText(title);
  const safeLines = (lines || []).map(sanitizePdfText).slice(0, 18);
  const content = ['BT', '/F1 18 Tf', '50 790 Td', `(${safeTitle}) Tj`, '/F1 11 Tf', '0 -30 Td', ...safeLines.flatMap(line => [`(${line}) Tj`, '0 -18 Td']), 'ET'].join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    `5 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach(obj => { offsets.push(pdf.length); pdf += obj + '\n'; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach(off => { pdf += String(off).padStart(10, '0') + ' 00000 n \n'; });
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
};

export default function NewCustomerApproval(){
  const [selectedId,setSelectedId] = useState(prospects[0].id);
  const [companyName,setCompanyName] = useState(prospects[0].name);
  const [vat,setVat] = useState(prospects[0].vat);
  const [creditState,setCreditState] = useState(prospects[0].creditState || 'Attivo');
  const [dso,setDso] = useState(prospects[0].dso || 60);
  const [amount,setAmount] = useState(prospects[0].amount);
  const [terms,setTerms] = useState(prospects[0].terms);
  const [salesOwner,setSalesOwner] = useState('Marco Ferri · Sales Area Nord');
  const [salesNotes,setSalesNotes] = useState('Prima fornitura richiesta dal commerciale: apertura posizione con monitoraggio iniziale e verifica condizioni di pagamento.');
  const [providerRequested,setProviderRequested] = useState(false);
  const [activeStep,setActiveStep] = useState('request');
  const [documents,setDocuments] = useState(baseDocuments);
  const [approvalStage,setApprovalStage] = useState('credit');
  const [toast,setToast] = useState('');
  const [generatedActivities,setGeneratedActivities] = useState([]);
  const [emailDraft,setEmailDraft] = useState(null);
  const [approvalEmailNotice,setApprovalEmailNotice] = useState(null);
  const [apiPurchase,setApiPurchase] = useState(null);
  const [finalOutput,setFinalOutput] = useState(null);
  const selected = prospects.find(p=>p.id===selectedId) || prospects[0];
  const customerSuggestions = useMemo(() => {
    const term = companyName.trim().toLowerCase();
    if (term.length < 2) return [];
    return prospects.filter(p => `${p.name} ${p.vat} ${p.sector} ${p.region}`.toLowerCase().includes(term)).slice(0, 6);
  }, [companyName]);
  const selectProspect = (prospect) => {
    setSelectedId(prospect.id);
    setCompanyName(prospect.name);
    setVat(prospect.vat);
    setAmount(prospect.amount);
    setTerms(prospect.terms);
    setCreditState(prospect.creditState || 'Attivo');
    setDso(prospect.dso || 60);
    setToast(`Anagrafica selezionata: ${prospect.name}. Stato, DSO e fido richiesto aggiornati.`);
  };
  const requestedEntity = { ...selected, name: companyName || selected.name, vat: vat || selected.vat, requestedBy: salesOwner || selected.requestedBy, creditState, dso: Number(dso) || 0 };
  const decision = useMemo(()=>evaluate(requestedEntity, Number(amount), terms, documents),[requestedEntity,amount,terms,documents]);

  const steps = [
    {id:'request',label:'1. Request',text:'Prima fornitura, P.IVA, importo e condizioni pagamento'},
    {id:'registry',label:'2. Anagrafica',text:'Verifica ragione sociale, P.IVA, settore e coerenza richiesta'},
    {id:'info',label:'3. Information Request',text:'Richiesta documentale, checklist, upload e completezza'},
    {id:'provider',label:'4. Provider',text:'Simulazione Report Aziende: score, rating, eventi, limite credito'},
    {id:'policy',label:'5. Policy',text:'Regole autorizzative automatiche per soglia e rischio'},
    {id:'workflow',label:'6. Workflow',text:'Sales, Credit Manager, CFO, CEO opzionale e audit'},
    {id:'final',label:'7. Delibera',text:'Esito finale, condizioni, email e salvataggio audit log'}
  ];

  const updateDocument = (id, status) => {
    setDocuments(prev => prev.map(d => d.id === id ? {...d, status} : d));
  };

  const completeAll = () => {
    setDocuments(prev => prev.map(d => ({...d, status:'complete'})));
    setToast('Checklist documentale completata: la pratica può proseguire alla fase provider e policy.');
  };

  const openExternalProvider = () => {
    const requestId = `RA-SANDBOX-${String(Date.now()).slice(-6)}`;
    setProviderRequested(true);
    setActiveStep('provider');
    setApiPurchase({
      id: requestId,
      company: requestedEntity.name,
      vat: requestedEntity.vat,
      delivery: 'Risposta demo disponibile in 2 minuti',
      cost: '19 €',
      service: 'Consultazione provider sandbox',
      status: 'Simulazione richiesta informazioni',
      endpoint: 'API Report Aziende® / demo sandbox',
      center: 'CREDIT-ONBOARDING'
    });
    addDemoActivity('api', 'Richiesta informazioni provider simulata', `ID ${requestId}: nessun PDF aperto. La richiesta è stata registrata come chiamata API sandbox per ${requestedEntity.name}.`, 'Credit Office');
    setFinalOutput({
      type:'api',
      title:'Richiesta informazioni simulata',
      status:requestId,
      text:`Consultazione provider registrata per ${requestedEntity.name}. Endpoint sandbox, centro di costo CREDIT-ONBOARDING, consegna simulata 2 minuti.`,
      action:'Audit log aggiornato'
    });
    setToast(`Richiesta provider simulata: ${requestId}. Nessun PDF aperto.`);
  };

  const generateProviderScorePdf = (requestId) => {
    const amountText = eur(Number(amount));
    const suggestedLimit = eur(Math.round(Number(amount || 0) * 1.8));
    const blob = createSimplePdf({
      title: `Inteliora - Report dati + score - ${requestedEntity.name}`,
      lines: [
        `Provider esterno: Report Aziende demo`,
        `ID richiesta: ${requestId}`,
        `Ragione sociale: ${requestedEntity.name}`,
        `P.IVA / CF: ${requestedEntity.vat}`,
        `Importo prima fornitura: ${amountText}`,
        `Stato credito: ${creditState}`,
        `DSO: ${dso} giorni`,
        `Termini pagamento: ${terms}`,
        `Score provider: ${selected.providerScore}/100`,
        `Rating: ${selected.rating}`,
        `Rischio: ${Math.max(0,100 - selected.providerScore)}/100`,
        `Fido indicativo provider: ${suggestedLimit}`,
        `Eventi negativi: ${selected.events}`,
        `Esperienza interna: ${selected.internalExperience}`,
        `Esito workflow: ${decision.outcome}`,
        `Owner: ${decision.owner}`,
        `Audit: richiesta generata da Inteliora Credit Platform`
      ]
    });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  };

  const requestProviderData = () => {
    const requestId = `RA-2026-${String(Date.now()).slice(-6)}`;
    const requestPayload = {
      id: requestId,
      company: companyName || selected.name,
      vat: vat || selected.vat,
      delivery: 'Risposta demo disponibile in 2 minuti',
      cost: '19 €',
      service: 'Informazione Commerciale Completa + Score',
      status: 'Richiesta API simulata inviata',
      endpoint: 'API Report Aziende® / demo sandbox',
      center: 'CREDIT-ONBOARDING'
    };
    setProviderRequested(true);
    setActiveStep('provider');
    setApiPurchase(requestPayload);
    addDemoActivity('api', 'Richiesta API simulata inviata', `ID ${requestId}: acquisizione informazioni commerciali avviata per ${requestPayload.company} / ${requestPayload.vat}. Nessun PDF aperto: evento registrato nel workflow.`, 'Sistema Inteliora®');
    setFinalOutput({
      type:'api',
      title:'Richiesta informazioni inviata',
      status:requestId,
      text:`Servizio ${requestPayload.service} richiesto su ${requestPayload.company}. Centro di costo ${requestPayload.center}. Consegna simulata: ${requestPayload.delivery}.`,
      action:'Workflow provider aggiornato'
    });
    setToast(`Richiesta API simulata inviata: ${requestId}. Nessun PDF aperto; richiesta registrata in audit log.`);
  };

  const addDemoActivity = (type, title, description, owner = 'Credit Manager') => {
    const item = {
      id: `${Date.now()}-${type}`,
      time: new Date().toLocaleTimeString('it-IT', { hour:'2-digit', minute:'2-digit' }),
      type,
      title,
      description,
      owner,
      status: type === 'reject' ? 'Respinto' : type === 'email' ? 'Bozza generata' : 'Creato'
    };
    setGeneratedActivities(prev => [item, ...prev].slice(0, 8));
    setToast(`${title}: attività generata e registrata nell’audit log demo.`);
    return item;
  };

  const handleDocumentRequest = () => {
    setActiveStep('info');
    setEmailDraft({
      subject: `${requestedEntity.name} – Richiesta documentazione per apertura rapporto`,
      body: `Gentili Signori,\n\nper completare la valutazione della prima fornitura pari a ${eur(Number(amount))}, chiediamo di trasmettere visura aggiornata, ultimi bilanci, referenze commerciali e coordinate bancarie.\n\nLa documentazione sarà utilizzata esclusivamente per il workflow credito.\n\nCordiali saluti,\nInteliora® Credit Office`
    });
    addDemoActivity('email', 'Email richiesta documentale generata', `Bozza inviata al workflow per ${requestedEntity.name}: visura, bilanci, referenze, coordinate bancarie e documenti AML/KYC.`, 'Back office Crediti');
  };

  const handleChecklist = () => {
    setActiveStep('info');
    addDemoActivity('checklist', 'Checklist documentale generata', `Checklist operativa collegata alla pratica ${requestedEntity.name}; documenti mancanti evidenziati per owner e SLA.`, 'Sistema Inteliora®');
  };

  const handleUploadSimulation = () => {
    setDocuments(prev => prev.map((d, index) => index < 2 ? {...d, status:'complete'} : d));
    setActiveStep('info');
    addDemoActivity('upload', 'Upload documenti simulato', `Caricati documenti demo e associati alla pratica ${requestedEntity.name}; visura e bilancio marcati come completi.`, 'Back office Crediti');
  };

  const handleApprovalAction = (action) => {
    const amountText = eur(Number(amount));
    if(action === 'send-credit') {
      setApprovalStage('credit');
      const subject = `Richiesta approvazione ordine - ${requestedEntity.name} - ${amountText}`;
      setApprovalEmailNotice({
        recipients: 'credit.manager@azienda-demo.it',
        subject,
        company: requestedEntity.name,
        amount: amountText
      });
      setEmailDraft({
        subject,
        body: `Gentile Credit Manager,\n\nsi richiede approvazione per apertura nuovo cliente ${requestedEntity.name}.\nImporto prima fornitura: ${amountText}.\nTermini pagamento: ${terms}.\nEsito preliminare: ${decision.outcome}.\n\nCordiali saluti,\nSales Office`
      });
      addDemoActivity('workflow', 'Email approvazione generata', `${requestedEntity.name} · richiesta ${amountText} · termini ${terms}. Destinatari: credit.manager@azienda-demo.it.`, 'Sales / Credit Office');
      setToast(`Email di approvazione generata per ${requestedEntity.name}: destinatari credit.manager@azienda-demo.it.`);
    }
    if(action === 'guarantees') {
      setApprovalStage('credit');
      addDemoActivity('guarantee', 'Richiesta garanzie attivata', `Condizioni proposte: anticipo 30%, saldo 60 gg e monitoraggio prime scadenze.`, 'Credit Manager');
    }
    if(action === 'cfo') {
      setApprovalStage('cfo');
      addDemoActivity('escalation', 'Escalation CFO creata', `Motivo: importo ${amountText}, score ${decision.decisionScore}/100, esito ${decision.outcome}.`, 'CFO');
    }
    if(action === 'email') {
      const subject = `${requestedEntity.name} – Esito valutazione apertura credito`;
      const body = `Gentili Signori,\n\nin merito alla richiesta di prima fornitura pari a ${amountText} con termini ${terms}, comunichiamo che la pratica risulta: ${decision.outcome}.\n\nLimite approvato: ${eur(decision.approvedLimit)}.\nCondizioni: ${decision.conditions.join('; ')}.\n\nCordiali saluti,\nCredit Office Inteliora®`;
      setEmailDraft({subject, body});
      addDemoActivity('email', 'Email esito generata', subject, 'Sales / Credit Office');
    }
  };



  const handleFinalAction = (action) => {
    const amountText = eur(Number(amount));
    if(action === 'pdf') {
      addDemoActivity('document', 'Delibera PDF generata', `Documento delibera per ${requestedEntity.name}: esito ${decision.outcome}, limite ${eur(decision.approvedLimit)}, richiesta ${amountText}.`, decision.owner);
      setFinalOutput({
        type:'pdf',
        title:'Delibera PDF generata',
        status:'Documento pronto',
        text:`La delibera credito per ${requestedEntity.name} è stata generata con esito ${decision.outcome}, limite approvato ${eur(decision.approvedLimit)} e condizioni operative salvate.`,
        action:'Download simulato / archiviazione pratica'
      });
      setToast('Delibera PDF generata e allegata alla pratica demo.');
      setActiveStep('final');
    }
    if(action === 'audit') {
      addDemoActivity('audit', 'Audit log salvato', `Tracciatura completa salvata: richiesta, provider, documenti, policy, workflow e delibera finale.`, 'Sistema Inteliora®');
      setFinalOutput({
        type:'audit',
        title:'Audit log salvato',
        status:'Tracciatura completata',
        text:'Sono stati salvati evento richiesta, esito provider, checklist documentale, decisione Credit Manager/CFO e delibera finale.',
        action:'Registro audit aggiornato'
      });
      setToast('Audit log salvato: nuova riga inserita nel registro tracciabilità.');
      setActiveStep('workflow');
    }
    if(action === 'practice') {
      addDemoActivity('case', 'Pratica credito aperta', `Pratica creata per ${requestedEntity.name} con owner ${decision.owner} e stato ${decision.outcome}.`, decision.owner);
      setFinalOutput({
        type:'case',
        title:'Pratica credito aperta',
        status:'CASE-' + String(Date.now()).slice(-6),
        text:`Pratica creata per ${requestedEntity.name}. Owner: ${decision.owner}. Stato: ${decision.outcome}. Prossima azione: verifica condizioni e comunicazione al commerciale.`,
        action:'Vai alla pratica / assegna owner'
      });
      setToast('Pratica credito aperta con owner e prossima azione operativa.');
      setApprovalStage('final');
      setActiveStep('final');
    }
    if(action === 'email-pack') {
      const subject = `${requestedEntity.name} – Comunicazione workflow credito / documentazione`;
      const body = `Gentili Signori,\n\nabbiamo aggiornato la pratica relativa alla richiesta di prima fornitura pari a ${amountText}.\n\nStato pratica: ${decision.outcome}.\nLimite approvato: ${eur(decision.approvedLimit)}.\nCondizioni operative: ${decision.conditions.join('; ')}.\n\nEventuali integrazioni documentali saranno richieste dal Credit Office.\n\nCordiali saluti,\nInteliora® Credit Office`;
      setEmailDraft({ subject, body });
      addDemoActivity('email', 'Pacchetto email workflow generato', subject, 'Credit Office / Back office');
      setFinalOutput({
        type:'email',
        title:'Email automatica generata',
        status:'Bozza pronta',
        text:`Bozza email preparata per comunicare stato pratica, documentazione richiesta, esito ${decision.outcome} e condizioni operative.`,
        action:'Apri bozza / invia simulazione'
      });
      setToast('Email automatica generata e disponibile nella preview.');
    }
  };

  const selectDemoProspect = (id) => {
    const p = prospects.find(x => x.id === id) || prospects[0];
    setSelectedId(p.id);
    setCompanyName(p.name);
    setVat(p.vat);
    setAmount(p.amount);
    setTerms(p.terms);
    setSalesOwner(p.requestedBy);
    setSalesNotes(`Richiesta commerciale per prima fornitura su ${p.sector}. Note: verificare coerenza fido, termini di pagamento e documentazione prima della delibera.`);
    setDocuments(baseDocuments);
    setProviderRequested(false);
    setApiPurchase(null);
    setApprovalEmailNotice(null);
    setEmailDraft(null);
    setFinalOutput(null);
    setGeneratedActivities([]);
    setToast('');
  };

  const workflow = [
    { id:'sales', role:'Sales Area', user:requestedEntity.requestedBy, status:'Approvato', text:`Richiesta nuova fornitura ${eur(Number(amount))} con termini ${terms}.`, action:'Invia a Credit Manager' },
    { id:'credit', role:'Credit Manager', user:'Giulia Rinaldi', status:approvalStage === 'sales' ? 'In attesa' : 'In valutazione', text:'Valuta score, provider esterno, documenti, policy e condizioni.', action:'Approva / Garanzie / Respingi' },
    { id:'cfo', role:'CFO Approval', user:'Marco Ferri', status:Number(amount) > 100000 || decision.outcome !== 'APPROVATO' ? 'Richiesto' : 'Non necessario', text:'Escalation automatica per soglie, rischio o deroga policy.', action:'Delibera CFO' },
    { id:'final', role:'Delibera finale', user:decision.owner, status:decision.outcome, text:`Limite approvato ${eur(decision.approvedLimit)} · ${decision.conditions[0]}.`, action:'Genera delibera' }
  ];

  const auditRows = [
    {date:'25/06/26 09:18', user:requestedEntity.requestedBy.split('·')[0].trim(), action:'Inserimento richiesta commerciale', result:'OK'},
    {date:'25/06/26 09:24', user:'Sistema Inteliora®', action:'Verifica anagrafica e P.IVA', result:'OK'},
    {date:'25/06/26 09:31', user:'Back office', action:'Invio richiesta documentale', result:decision.missingDocs ? 'In attesa' : 'OK'},
    {date:'25/06/26 10:05', user:'Giulia Rinaldi', action:decision.outcome === 'DELIBERA SOSPESA' ? 'Sospensione per documenti mancanti' : 'Valutazione Credit Manager', result:decision.outcome},
    {date:'25/06/26 10:16', user:decision.owner, action:'Workflow approvativo', result:decision.owner.includes('CFO') ? 'Escalation' : 'Completato'}
  ];

  return <div className="page new-customer-page restored-new-customer-page">
    <h1>NEW CUSTOMER APPROVAL WORKFLOW</h1>
    <p>Onboarding nuovi clienti, verifica automatica Report Aziende, esperienze di pagamento interne, scoring Inteliora® e workflow autorizzativo configurabile.</p>

    <div className="restored-provider-layout">
      <Panel title="Scheda prima fornitura" subtitle="Dati inseriti dal commerciale per apertura nuovo cliente">
        <div className="legacy-request-grid">
          <label className="span-two customer-suggest-field">Seleziona cliente / anagrafica
            <input value={companyName} onChange={e=>setCompanyName(e.target.value)} placeholder="Inizia a scrivere ragione sociale o P.IVA..." />
            {customerSuggestions.length > 0 && <div className="approval-customer-suggestions">
              {customerSuggestions.map(item => <button key={item.id} type="button" onClick={() => selectProspect(item)}>
                <strong>{item.name}</strong><span>{item.vat} · {item.sector} · {item.region}</span>
              </button>)}
            </div>}
          </label>
          <label>Partita IVA / Codice fiscale
            <input value={vat} onChange={e=>setVat(e.target.value)} placeholder="Inserisci P.IVA o codice fiscale" />
          </label>
          <label>Stato credito
            <select value={creditState} onChange={e=>setCreditState(e.target.value)}>
              <option>Attivo</option><option>Sospeso</option><option>Bloccato</option>
            </select>
          </label>
          <label>DSO
            <input type="number" min="0" max="180" value={dso} onChange={e=>setDso(e.target.value)} placeholder="DSO giorni" />
          </label>
          <label>Nuovo fido / prima fornitura
            <input value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Importo richiesto" />
          </label>
          <label>Termini pagamento concordati
            <select value={terms} onChange={e=>setTerms(e.target.value)}>
              <option>30 gg DF</option><option>60 gg DF</option><option>90 gg DF</option><option>Anticipo 30% + saldo 60 gg</option>
            </select>
          </label>
          <label>Regola selezionata
            <select value={activeStep} onChange={e=>setActiveStep(e.target.value)}>
              <option value="request">Evasione automatica</option>
              <option value="policy">Blocco / revisione Credit Manager</option>
              <option value="workflow">Escalation CFO</option>
              <option value="final">Delibera direzione</option>
            </select>
          </label>
          <label className="span-two">Email approvatore / destinatari workflow
            <input value="credit.manager@azienda-demo.it" readOnly />
          </label>
          <label className="span-two legacy-notes">Note del commerciale
            <textarea value={salesNotes} onChange={e=>setSalesNotes(e.target.value)} placeholder="Note del commerciale di riferimento" />
          </label>
        </div>
        <div className={`legacy-decision-alert ${decision.tone}`}>
          <span>!</span>
          <div>
            <strong>{decision.outcome === 'APPROVATO' ? 'APPROVAZIONE AUTOMATICA' : decision.outcome === 'APPROVATO CON GARANZIE' ? 'APPROVAZIONE CON GARANZIE' : 'BLOCCO / REVISIONE CREDIT MANAGER'}</strong>
            <p>Il sistema attiva il percorso approvativo in funzione di importo, rischio, condizioni di pagamento ed esperienze di incasso.</p>
          </div>
        </div>
        <div className="legacy-approval-request">
          <div>
            <strong>Invio richiesta approvazione</strong>
            <p>Genera una email precompilata al responsabile previsto dalla regola approvativa. I destinatari sono configurabili dal cliente per ciascuna soglia.</p>
          </div>
          <button onClick={()=>handleApprovalAction('send-credit')}>✉ Invia email approvazione</button>
        </div>
        {approvalEmailNotice && <div className="approval-generated-box">
          <strong>✓ Email di approvazione generata</strong>
          <p>Audit demo: destinatari <b>{approvalEmailNotice.recipients}</b> · oggetto “{approvalEmailNotice.subject}”.</p>
        </div>}
      </Panel>

      <Panel title="Risultato banca dati Report Aziende" subtitle="Output simulato del provider esterno per apertura posizione">
        <div className="legacy-provider-result">
          <strong>{requestedEntity.name}</strong>
          <span>{selected.region} · {selected.sector} · Stato {creditState} · DSO {dso} gg</span>
          <div className="legacy-provider-kpis">
            <div><small>Score</small><b>{providerRequested ? selected.providerScore : selected.providerScore}/100</b></div>
            <div><small>Rating</small><b>{selected.rating}</b></div>
            <div><small>Rischio</small><b>{Math.max(0,100 - selected.providerScore)}/100</b></div>
            <div><small>Fido indicativo</small><b>{eur(Math.round(Number(amount || 0) * 1.8))}</b></div>
          </div>
          <div className="legacy-ai-note">{selected.providerScore >= 70 ? 'Profilo positivo: apertura posizione possibile con monitoraggio prime scadenze.' : 'Score contenuto: richiesta revisione Credit Manager e condizioni prudenziali.'}</div>
          <div className="report-actions inline-actions provider-actions">
            <button onClick={requestProviderData}>Richiedi dati + score</button>
            <button onClick={openExternalProvider}>Simula richiesta provider</button>
          </div>
        </div>
      </Panel>
    </div>

    <div className="legacy-api-card">
      <div className="api-badge">API</div>
      <div className="legacy-api-content">
        <strong>Richiesta informazione commerciale</strong>
        <p>Inserendo P.IVA/CF la piattaforma simula l'acquisto del servizio via API Report Aziende, registra audit, centro di costo e risposta di consegna.</p>
        <div className="legacy-api-grid">
          <label>Servizio da acquistare
            <select><option>Informazione Commerciale Completa + Score</option><option>Informazione Commerciale Base</option><option>Monitoraggio eventi + score</option></select>
          </label>
          <label>Centro di costo
            <input value="CREDIT-ONBOARDING" readOnly />
          </label>
          <label className="span-two">Endpoint API configurabile dal cliente
            <input value="https://api.reportaziende.it/v1/commercial-info/demo" readOnly />
          </label>
          <label className="span-two">Email ufficio acquisti/credito per audit
            <input value="ufficio.crediti@azienda-demo.it" readOnly />
          </label>
        </div>
        <button onClick={requestProviderData}>⚡ Richiedi informazione commerciale via API</button>
        {apiPurchase && <div className="api-purchase-box">
          <strong>✓ ACQUISTO SERVIZIO SIMULATO</strong>
          <p>Ordine informazione commerciale registrato per {apiPurchase.company} - {apiPurchase.vat}</p>
          <div className="api-purchase-grid">
            <div><small>ID richiesta</small><b>{apiPurchase.id}</b></div>
            <div><small>Consegna stimata</small><b>{apiPurchase.delivery}</b></div>
            <div><small>Costo stimato</small><b>{apiPurchase.cost}</b></div>
          </div>
        </div>}
      </div>
    </div>

    {toast && <div className="email-audit-note restored-toast">{toast}</div>}

    <div className="grid two restored-info-grid">
      <Panel title="Information Request" subtitle="Richiesta documentale automatica prima della delibera">
        <div className="document-request-hero">
          <strong>Richiesta informazioni al nuovo cliente</strong>
          <p>Visura camerale, bilanci, coordinate bancarie, referenze commerciali, documenti AML/KYC, condizioni di pagamento e documentazione integrativa.</p>
          <div className="report-actions inline-actions">
            <button onClick={handleDocumentRequest}>Invia richiesta documentale</button>
            <button onClick={handleChecklist}>Genera checklist</button>
            <button onClick={handleUploadSimulation}>Carica documenti</button>
            <button onClick={completeAll}>Documentazione completa</button>
          </div>
        </div>
        <DataTable columns={[
          {key:'name',label:'Documento'},
          {key:'owner',label:'Owner'},
          {key:'statusView',label:'Stato'},
          {key:'actions',label:'Azioni'}
        ]} rows={documents.map(d=>({
          ...d,
          statusView:<Badge tone={statusTone[d.status]}>{statusLabel[d.status]}</Badge>,
          actions:<div className="mini-action-row"><button onClick={()=>updateDocument(d.id,'complete')}>OK</button><button onClick={()=>updateDocument(d.id,'pending')}>Attesa</button><button onClick={()=>updateDocument(d.id,'missing')}>Mancante</button></div>
        }))}/>
      </Panel>

      <Panel title="Workflow approvativo" subtitle="Sales, Credit Manager, CFO e audit trail">
        <div className="approval-workflow-board compact-workflow-board">
          {workflow.map((w,index)=><button key={w.id} onClick={()=>setApprovalStage(w.id)} className={`approval-workflow-card ${approvalStage===w.id?'active':''}`}>
            <span>{index+1}</span>
            <strong>{w.role}</strong>
            <em>{w.user}</em>
            <Badge tone={w.status === 'Approvato' || w.status === 'APPROVATO' ? 'green' : w.status === 'RESPINTO' ? 'red' : 'orange'}>{w.status}</Badge>
            <p>{w.text}</p>
            <b>{w.action}</b>
          </button>)}
        </div>
        <div className="approval-manager-actions">
          <button onClick={()=>handleApprovalAction('send-credit')}>Invia a Credit Manager</button>
          <button onClick={()=>handleApprovalAction('guarantees')}>Richiedi garanzie</button>
          <button onClick={()=>handleApprovalAction('cfo')}>Escalation CFO</button>
          <button onClick={()=>handleApprovalAction('email')}>Genera email esito</button>
        </div>
      </Panel>
    </div>

    <div className="grid two">
      <Panel title="Delibera nuovo cliente" subtitle="Esito automatico con owner, condizioni e documenti">
        <div className={`approval-verdict ${decision.tone}`}>
          <span>Score decisionale</span><strong>{decision.decisionScore}/100</strong><Badge tone={decision.tone}>{decision.outcome}</Badge>
        </div>
        <div className="decision-callout"><strong>Approvatore</strong><span>{decision.owner}</span></div>
        <div className="approval-final-grid">
          <div><span>Importo richiesto</span><b>{eur(Number(amount))}</b></div>
          <div><span>Limite approvato</span><b>{eur(decision.approvedLimit)}</b></div>
          <div><span>Stato credito</span><b>{creditState}</b></div>
          <div><span>DSO</span><b>{dso} gg</b></div>
          <div><span>Termini</span><b>{terms}</b></div>
          <div><span>Documenti incompleti</span><b>{decision.missingDocs}</b></div>
        </div>
        <div className="approval-condition-grid">{decision.conditions.map(c=><div key={c}>✓ {c}</div>)}</div>
        <div className="report-actions inline-actions"><button onClick={()=>handleFinalAction('pdf')}>Genera delibera PDF</button><button onClick={()=>handleFinalAction('audit')}>Salva audit log</button><button onClick={()=>handleFinalAction('practice')}>Apri pratica</button></div>
        {finalOutput && <div className={`operative-output-card ${finalOutput.type}`}>
          <span>{finalOutput.status}</span>
          <strong>{finalOutput.title}</strong>
          <p>{finalOutput.text}</p>
          <b>{finalOutput.action}</b>
        </div>}
      </Panel>
      <Panel title="Audit log & email automatiche" subtitle="Tracciabilità del workflow approvativo">
        <DataTable columns={[
          {key:'date',label:'Data'}, {key:'user',label:'Utente'}, {key:'action',label:'Azione'}, {key:'result',label:'Esito'}
        ]} rows={[...generatedActivities.map(a=>({date:`25/06/26 ${a.time}`, user:a.owner, action:a.title, result:a.status})), ...auditRows]}/>
        <div className="approval-email-box compact-email-box">
          <div><strong>Email automatiche</strong><p>Richiesta documenti, approvazione, richiesta garanzie o rifiuto con motivazione.</p></div>
          <button onClick={()=>handleFinalAction('email-pack')}>Genera email</button>
        </div>
        {emailDraft && <div className="email-draft-preview">
          <strong>Bozza email esito</strong>
          <span>{emailDraft.subject}</span>
          <pre>{emailDraft.body}</pre>
        </div>}
      </Panel>
    </div>

    <Panel title="Attività generate dalla demo" subtitle="Task, stato workflow e traccia audit visibile">
      {generatedActivities.length === 0 ? <div className="empty-activity-state">Nessuna attività generata. Clicca sui pulsanti operativi per simulare il workflow.</div> :
        <div className="generated-activity-list">
          {generatedActivities.map(a => <div key={a.id} className={`generated-activity-item ${a.type}`}>
            <span>{a.time}</span>
            <strong>{a.title}</strong>
            <p>{a.description}</p>
            <b>{a.owner} · {a.status}</b>
          </div>)}
        </div>
      }
    </Panel>
  </div>
}
