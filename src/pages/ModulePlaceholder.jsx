import Panel from '../components/ui/Panel';
import KpiCard from '../components/ui/KpiCard';

const content = {
  collection: {
    title: 'Collection Intelligence',
    subtitle: 'Priorità di incasso, aging, promesse di pagamento e azioni operative sulla rete commerciale.',
    kpis: [['Scaduto critico','€ 1,8M','-9% vs mese'],['Clienti prioritari','42','12 high touch'],['Promise to pay','68%','stabile'],['DSO previsto','73 gg','-4 gg']],
    actions: ['Attivare reminder automatico su cluster 60-90 giorni', 'Assegnare task alla rete sui clienti con score collection >75', 'Preparare escalation legale soft per 8 posizioni critiche'],
  },
  treasury: {
    title: 'Treasury Cockpit', subtitle: 'Liquidità, linee bancarie, utilizzi, affidamenti e covenant monitoring.',
    kpis: [['Cash disponibile','€ 6,4M','+12%'],['Utilizzo linee','62%','soglia 75%'],['Covenant OK','94%','2 warning'],['Costo medio debito','4,8%','-20 bps']],
    actions: ['Rinegoziare due linee autoliquidanti', 'Concentrare liquidità su banche con pricing migliore', 'Verificare capienza MCC per nuove operazioni'],
  },
  cashflow: {
    title: 'Cash Flow Forecast', subtitle: 'Previsione cassa 13 settimane, incassi, pagamenti e scenario stress.',
    kpis: [['Cash runway','19 sett.','base case'],['Gap stress','€ 740k','settimana 8'],['Incassi attesi','€ 4,9M','13 settimane'],['Pagamenti critici','€ 2,1M','fornitori A']],
    actions: ['Anticipare incassi top 10 clienti', 'Posticipare pagamenti non strategici', 'Simulare factoring pro-soluto su crediti selezionati'],
  },
  banking: {
    title: 'Banking Relationship', subtitle: 'Mappa banche, pricing, utilizzi, rating interno e opportunità di funding.',
    kpis: [['Banche attive','7','3 core'],['Affidamenti','€ 18,2M','€ 6,9M liberi'],['Pricing saving','€ 210k','potenziale annuo'],['Rating bancabilità','78/100','positivo']],
    actions: ['Preparare data room bancaria', 'Ridurre concentrazione su due istituti', 'Valutare club deal per capex 2026'],
  },
  strategy: {
    title: 'Executive Strategy', subtitle: 'Cruscotto strategico per CEO: crescita, rischi, opportunità e priorità esecutive.',
    kpis: [['Growth score','82/100','alto'],['Rischi strategici','6','2 critici'],['Opportunità AI','€ 5,7M','pipeline'],['Execution index','74%','in miglioramento']],
    actions: ['Priorità su clienti industriali premium', 'Presidio su mercato Centro-Nord', 'Avviare board review mensile su KPI early warning'],
  },
  board: {
    title: 'Board Dashboard', subtitle: 'Vista sintetica per CdA: performance, rischi, capitale circolante e decisioni.',
    kpis: [['EBITDA trend','+8,4%','YoY'],['Risk exposure','€ 3,2M','controllato'],['Working capital','€ 9,1M','da ottimizzare'],['Decisioni aperte','11','4 urgenti']],
    actions: ['Approvare policy credito aggiornata', 'Validare piano supplier risk', 'Richiedere report investitori trimestrale'],
  },
  territory: {
    title: 'Territory Intelligence', subtitle: 'Analisi geografica di clienti, fornitori, rischio e potenziale commerciale.',
    kpis: [['Aree prioritarie','5','Lombardia, Veneto'],['Potenziale','€ 11,4M','pipeline'],['Rischio area','31/100','medio-basso'],['Coverage rete','78%','da estendere']],
    actions: ['Aprire campagne su cluster Nord-Est', 'Rafforzare presidio Emilia-Romagna', 'Monitorare insoluti area Centro'],
  },
  competitive: {
    title: 'Competitive Intelligence', subtitle: 'Benchmark competitor, posizionamento settoriale, segnali mercato e pricing.',
    kpis: [['Quota stimata','7,8%','+0,6 pp'],['Competitor watch','18','4 alert'],['Pricing gap','-3,2%','opportunità'],['Reputazione','81/100','alta']],
    actions: ['Aggiornare pricing su segmento premium', 'Monitorare tre competitor in crescita', 'Preparare dossier M&A light'],
  },
  supplierrisk: {
    title: 'Supplier Risk Radar', subtitle: 'Rischio fornitore, dipendenza, continuità operativa e alternative supply.',
    kpis: [['Fornitori critici','14','3 high risk'],['Dipendenza top 5','46%','da ridurre'],['ESG supplier','71/100','medio'],['Alternative pronte','22','validate']],
    actions: ['Qualificare fornitori alternativi', 'Rinegoziare SLA critici', 'Inserire watchlist su eventi negativi'],
  },
  esggap: {
    title: 'ESG Gap Detector', subtitle: 'Gap ESG, rating, rischio reputazionale, policy mancanti e piano di miglioramento.',
    kpis: [['ESG score','74/100','+5 pt'],['Gap critici','6','2 urgenti'],['Policy mancanti','4','priorità S'],['Readiness CSRD','68%','in progresso']],
    actions: ['Completare policy supply chain', 'Raccogliere KPI emissioni Scope 3', 'Predisporre audit documentale ESG'],
  },
  administration: {
    title: 'Administration', subtitle: 'Configurazione cliente, moduli abilitati, ruoli, permessi, audit log e branding.',
    kpis: [['Moduli attivi','7/7','demo full'],['Utenti demo','12','4 admin'],['Audit eventi','248','30 giorni'],['SLA demo','99,9%','target']],
    actions: ['Configurare profilo cliente modulare', 'Abilitare ruoli CFO/CEO/Credit/ESG', 'Personalizzare logo e palette su tenant'],
  },
};

export default function ModulePlaceholder({ type = 'administration' }) {
  const page = content[type] || content.administration;
  return <div className="page module-placeholder-page">
    <h1>{page.title}</h1>
    <p>{page.subtitle}</p>
    <div className="kpi-row four">
      {page.kpis.map(([label,value,trend], index)=><KpiCard key={label} label={label} value={value} trend={trend} tone={['blue','cyan','green','orange'][index%4]} />)}
    </div>
    <div className="grid two">
      <Panel title="AI Insight operativo" subtitle="Modulo configurabile per tenant cliente">
        <div className="ai-box">
          <span>Modulo predisposto nella nuova architettura Enterprise. La pagina è stabile e già collegata alla sidebar; può essere arricchita progressivamente senza rischio di pagina bianca.</span>
          <p>La logica modulare consente di attivare solo i blocchi richiesti dal cliente: credito, CFO, CEO, ESG/supply chain, AI Advisor e Administration.</p>
        </div>
      </Panel>
      <Panel title="Azioni consigliate" subtitle="Workflow operativo">
        <ul className="alerts">{page.actions.map(action=><li key={action}><span>{action}</span><b className="badge blue">Action</b></li>)}</ul>
      </Panel>
    </div>
  </div>
}
