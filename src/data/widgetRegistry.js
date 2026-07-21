export const WIDGET_REGISTRY = [
  { id:'early-warning-radar', icon:'⚠', title:'Early Warning Radar', category:'Risk Intelligence', description:'Monitora segnali di deterioramento su score, scaduto, eventi negativi, variazioni societarie e rischio reputazionale.', users:'Credit Manager • CFO • Risk Manager', data:'Bilanci • Aging • Eventi negativi • Open data', benefit:'Anticipa insolvenze e priorità di presidio.', badge:'Consigliato', defaultSize:'wide' },
  { id:'ai-opportunity-finder', icon:'✦', title:'AI Opportunity Finder', category:'Customer Intelligence', description:'Individua clienti solidi con alta propensione a cross-selling, up-selling, aumento fido o nuova finanza.', users:'CEO • Direttore Commerciale • CFO', data:'CRM • ERP • Score • Storico ordini', benefit:'Trasforma i dati del portafoglio in pipeline commerciale.', badge:'AI', defaultSize:'wide' },
  { id:'cash-flow-predictor', icon:'€', title:'Predictive Cash Flow', category:'CFO Decision Cockpit', description:'Stima incassi attesi, scaduto probabile e cash flow at risk sui prossimi cicli operativi.', users:'CFO • Tesoreria • Credit Manager', data:'Scadenziario • Aging • ERP • Incassi storici', benefit:'Migliora pianificazione finanziaria e liquidità.', badge:'Premium', defaultSize:'wide' },
  { id:'supplier-risk-radar', icon:'◇', title:'Supplier Risk Radar', category:'Supplier Intelligence', description:'Valuta concentrazione fornitori, rischio operativo, ritardi, dipendenza territoriale ed esposizione ESG.', users:'Procurement • COO • Risk Manager', data:'Fornitori • Contratti • ESG • Business information', benefit:'Riduce vulnerabilità della supply chain.', badge:'Nuovo', defaultSize:'normal' },
  { id:'geo-territory-intelligence', icon:'◎', title:'Geo Territory Intelligence', category:'Geo Intelligence', description:'Legge concentrazioni territoriali, cluster commerciali, esposizioni per provincia e opportunità per area geografica.', users:'CEO • Commerciale • Risk Manager', data:'CRM • Province • Settori • Score territoriali', benefit:'Supporta decisioni su aree, rete vendita e presidio rischio.', badge:'Disponibile', defaultSize:'wide' },
  { id:'board-report-generator', icon:'▣', title:'Board Report Generator', category:'Executive Cockpit', description:'Genera una sintesi direzionale con KPI, alert, rischi, azioni prioritarie e raccomandazioni AI.', users:'CEO • CFO • CdA', data:'KPI • Score • Rischi • AI Advisor', benefit:'Accelera reportistica manageriale e comitati credito.', badge:'Executive', defaultSize:'full' },
  { id:'portfolio-risk-heatmap', icon:'▦', title:'Portfolio Risk Heatmap', category:'Risk Intelligence', description:'Visualizza esposizione e severità del rischio su clienti, settori, aree e classi rating.', users:'CFO • Credit Manager • Risk Manager', data:'Fidi • Esposizioni • Rating • Scaduto', benefit:'Prioritizza le azioni di mitigazione sul portafoglio.', badge:'Risk', defaultSize:'wide' },
  { id:'customer-value-matrix', icon:'◌', title:'Customer Value Matrix', category:'Customer Intelligence', description:'Confronta valore commerciale, rischio, retention e potenziale di sviluppo per cliente.', users:'Direzione Commerciale • Credit Manager • CEO', data:'CRM • Ricavi • Margini • Score', benefit:'Allinea sviluppo commerciale e presidio credito.', badge:'Consigliato', defaultSize:'wide' },
  { id:'dso-aging-monitor', icon:'⏱', title:'DSO & Aging Monitor', category:'Credit Intelligence', description:'Controlla DSO, scaduto per fasce, incassi attesi e criticità di collection.', users:'Credit Manager • CFO • Tesoreria', data:'ERP • Scadenziario • Incassi • Fatture', benefit:'Riduce capitale circolante assorbito dai clienti.', badge:'Credit', defaultSize:'wide' },
  { id:'credit-limit-advisor', icon:'⬡', title:'Credit Limit Advisor', category:'Credit Intelligence', description:'Suggerisce revisione fidi, blocchi, sospensioni o ampliamenti in base al profilo cliente.', users:'Credit Manager • CFO • Commerciale', data:'Score • Fidi • Ordini • Scaduto', benefit:'Rende più controllata la gestione del credito commerciale.', badge:'AI', defaultSize:'normal' },
  { id:'bankability-score', icon:'◆', title:'Bankability Score', category:'CFO Decision Cockpit', description:'Valuta la bancabilità aziendale aggregando PFN, EBITDA, DSCR, liquidità e rating.', users:'CFO • CEO • Advisor', data:'Bilanci • Centrale Rischi • KPI finanziari', benefit:'Prepara dossier più solidi per banche e investitori.', badge:'Finance', defaultSize:'normal' },
  { id:'private-debt-readiness', icon:'⬢', title:'Private Debt Readiness', category:'CFO Decision Cockpit', description:'Simula l’idoneità preliminare a operazioni di private debt, mini-bond e finanza strutturata.', users:'CFO • CEO • Advisor', data:'EBITDA • PFN • Rating • Trend', benefit:'Individua aziende finanziabili e gap da colmare.', badge:'Premium', defaultSize:'normal' },
  { id:'esg-gap-detector', icon:'♻', title:'ESG Gap Detector', category:'ESG Intelligence', description:'Evidenzia gap ESG, criticità ambientali, sociali e di governance rispetto al benchmark.', users:'ESG Manager • CFO • Procurement', data:'Questionari • Open data • Supplier data', benefit:'Supporta rating ESG, audit e piani di miglioramento.', badge:'ESG', defaultSize:'wide' },
  { id:'supplier-concentration', icon:'⇄', title:'Supplier Concentration Monitor', category:'Supplier Intelligence', description:'Misura dipendenza da fornitori critici, territori, filiere e categorie merceologiche.', users:'Procurement • COO • Risk Manager', data:'Ordini • Contratti • Fornitori • ESG', benefit:'Riduce concentrazioni operative e rischi di continuità.', badge:'Operations', defaultSize:'normal' },
  { id:'legal-reputation-monitor', icon:'§', title:'Legal & Reputation Monitor', category:'Risk Intelligence', description:'Monitora eventi legali, reputazionali, pregiudizievoli e segnali pubblici rilevanti.', users:'Risk Manager • Compliance • CEO', data:'Eventi negativi • News • Open data', benefit:'Presidia impatti reputazionali e compliance.', badge:'Alert', defaultSize:'normal' },
  { id:'mcc-eligibility-simulator', icon:'M', title:'MCC Eligibility Simulator', category:'CFO Decision Cockpit', description:'Simula la compatibilità preliminare con garanzia MCC e operazioni chirografarie PMI.', users:'CFO • Advisor • Credit Manager', data:'Bilanci • KPI • Dimensione impresa', benefit:'Accelera pre-fattibilità finanziaria e documentale.', badge:'Finance', defaultSize:'normal' },
  { id:'sales-territory-potential', icon:'⌖', title:'Territory Sales Potential', category:'Geo Intelligence', description:'Incrocia portafoglio, potenziale commerciale, settori e aree geografiche prioritarie.', users:'Direzione Commerciale • CEO', data:'CRM • Aree • Settori • Opportunità', benefit:'Guida rete vendita e priorità territoriali.', badge:'Sales', defaultSize:'wide' },
  { id:'ai-action-plan', icon:'↯', title:'AI Action Plan', category:'AI Advisor', description:'Genera un piano operativo con azioni, priorità, owner e scadenze per la dashboard corrente.', users:'CEO • CFO • Manager di funzione', data:'KPI • Alert • Insight • Workflow', benefit:'Trasforma insight in azioni eseguibili.', badge:'AI', defaultSize:'full' }
];

export const DASHBOARD_TEMPLATES = [
  { id:'ceo-strategic', name:'CEO Strategic Cockpit', audience:'CEO • CdA', description:'Vista direzionale su performance, rischi, opportunità e reportistica board.', widgets:['board-report-generator','early-warning-radar','ai-opportunity-finder','geo-territory-intelligence','portfolio-risk-heatmap','ai-action-plan'] },
  { id:'cfo-decision', name:'CFO Decision Cockpit', audience:'CFO • Tesoreria', description:'Liquidità, cash flow, bancabilità, DSO, scaduto e finanza strutturata.', widgets:['cash-flow-predictor','dso-aging-monitor','bankability-score','private-debt-readiness','mcc-eligibility-simulator','board-report-generator'] },
  { id:'credit-manager', name:'Credit Manager Dashboard', audience:'Credit Manager', description:'Fidi, aging, early warning, watchlist e azioni di mitigazione credito.', widgets:['early-warning-radar','dso-aging-monitor','credit-limit-advisor','portfolio-risk-heatmap','legal-reputation-monitor','customer-value-matrix'] },
  { id:'sales-director', name:'Sales & Customer Intelligence', audience:'Direzione Commerciale', description:'Portafoglio clienti, opportunità, churn, cross-selling e potenziale territoriale.', widgets:['ai-opportunity-finder','customer-value-matrix','sales-territory-potential','geo-territory-intelligence','credit-limit-advisor'] },
  { id:'procurement-esg', name:'Procurement & ESG Cockpit', audience:'Procurement • ESG Manager', description:'Rischio fornitori, concentrazione supply chain e gap ESG.', widgets:['supplier-risk-radar','supplier-concentration','esg-gap-detector','legal-reputation-monitor','geo-territory-intelligence'] }
];

export function findWidgetById(id) {
  return WIDGET_REGISTRY.find(widget => widget.id === id);
}

export const DASHBOARD_MARKETPLACE = [
  {
    id: 'board-executive-room',
    name: 'Board Executive Room',
    segment: 'CEO • CdA • Direzione Generale',
    category: 'Executive',
    level: 'Premium',
    description: 'Dashboard direzionale per comitati, board meeting e sintesi periodica su performance, rischi, opportunità e decisioni prioritarie.',
    outcomes: ['Sintesi CdA immediata', 'Priorità operative AI', 'Controllo rischio portafoglio'],
    widgets: ['board-report-generator','early-warning-radar','portfolio-risk-heatmap','ai-opportunity-finder','geo-territory-intelligence','ai-action-plan']
  },
  {
    id: 'cfo-liquidity-war-room',
    name: 'CFO Liquidity War Room',
    segment: 'CFO • Tesoreria • Advisor',
    category: 'Finance',
    level: 'Enterprise',
    description: 'Cockpit finanziario per cash flow, DSO, bancabilità, simulazioni MCC e readiness per operazioni di finanza strutturata.',
    outcomes: ['Cash flow predittivo', 'Controllo capitale circolante', 'Pre-fattibilità finanziaria'],
    widgets: ['cash-flow-predictor','dso-aging-monitor','bankability-score','private-debt-readiness','mcc-eligibility-simulator','board-report-generator','ai-action-plan']
  },
  {
    id: 'credit-risk-command-center',
    name: 'Credit Risk Command Center',
    segment: 'Credit Manager • Risk Manager • CFO',
    category: 'Credit',
    level: 'Consigliato',
    description: 'Dashboard operativa per monitorare scaduto, fidi, early warning, eventi legali e clienti da presidiare.',
    outcomes: ['Riduzione insoluti', 'Priorità collection', 'Revisione fidi guidata'],
    widgets: ['early-warning-radar','dso-aging-monitor','credit-limit-advisor','portfolio-risk-heatmap','legal-reputation-monitor','customer-value-matrix','ai-action-plan']
  },
  {
    id: 'sales-growth-intelligence',
    name: 'Sales Growth Intelligence',
    segment: 'Direzione Commerciale • CEO',
    category: 'Sales',
    level: 'Growth',
    description: 'Dashboard per cross-selling, up-selling, potenziale territoriale, clienti ad alto valore e sviluppo portafoglio.',
    outcomes: ['Pipeline commerciale qualificata', 'Priorità per rete vendita', 'Valore-rischio cliente'],
    widgets: ['ai-opportunity-finder','customer-value-matrix','sales-territory-potential','geo-territory-intelligence','credit-limit-advisor','ai-action-plan']
  },
  {
    id: 'supplier-esg-control-tower',
    name: 'Supplier ESG Control Tower',
    segment: 'Procurement • ESG Manager • COO',
    category: 'ESG & Supply Chain',
    level: 'ESG',
    description: 'Control tower per rischio fornitori, concentrazione supply chain, gap ESG e monitoraggio reputazionale.',
    outcomes: ['Riduzione dipendenze critiche', 'Presidio ESG fornitori', 'Continuità operativa'],
    widgets: ['supplier-risk-radar','supplier-concentration','esg-gap-detector','legal-reputation-monitor','geo-territory-intelligence','ai-action-plan']
  },
  {
    id: 'geo-portfolio-intelligence',
    name: 'Geo Portfolio Intelligence',
    segment: 'CEO • Commerciale • Risk Manager',
    category: 'Geo Intelligence',
    level: 'Territory',
    description: 'Dashboard per analizzare cluster territoriali, province, concentrazione rischio e potenziale commerciale per area.',
    outcomes: ['Cluster territoriali leggibili', 'Rischio per area', 'Azioni commerciali localizzate'],
    widgets: ['geo-territory-intelligence','sales-territory-potential','portfolio-risk-heatmap','customer-value-matrix','early-warning-radar']
  }
];
