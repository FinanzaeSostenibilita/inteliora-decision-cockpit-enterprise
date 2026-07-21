import { useMemo } from 'react';
import PageHeader from '../components/enterprise/PageHeader';
import ExecutiveKpiGrid from '../components/enterprise/ExecutiveKpiGrid';
import SectionHeader from '../components/enterprise/SectionHeader';
import WorkflowPanel from '../components/enterprise/WorkflowPanel';
import AiDecisionPanel from '../components/enterprise/AiDecisionPanel';
import { compactMoney } from '../utils/format';
import UnifiedBusinessModelPanel from '../components/enterprise/UnifiedBusinessModelPanel';
import CommercialWowHero from '../components/enterprise/CommercialWowHero';
import AiDecisionEnginePanel from '../components/enterprise/AiDecisionEnginePanel';
import PerformanceOptimizationPanel from '../components/enterprise/PerformanceOptimizationPanel';
import ProductionReadinessPanel from '../components/enterprise/ProductionReadinessPanel';
import DemoCommercialePanel from '../components/enterprise/DemoCommercialePanel';
import { buildAiDecisionEngine } from '../data/aiDecisionEngine';
import { buildEnterpriseIntelligence } from '../data/enterpriseIntelligence';
import EnterpriseIntelligencePanel from '../components/enterprise/EnterpriseIntelligencePanel';
import RC4EnterpriseFreezePanel from '../components/enterprise/RC4EnterpriseFreezePanel';

function aggregate(companies){
  const active = companies.filter(c => c.status !== 'inactive');
  const revenue = active.reduce((s,c)=>s+Number(c.revenue||0),0);
  const exposure = active.reduce((s,c)=>s+Number(c.creditLimit||0),0);
  const avgScore = Math.round(active.reduce((s,c)=>s+Number(c.score||0),0)/Math.max(1,active.length));
  const watch = active.filter(c => Number(c.score||0)<58 || Number(c.risk||0)>68).length;
  const regions = new Set(active.map(c => c.region).filter(Boolean)).size;
  return {active,revenue,exposure,avgScore,watch,regions};
}

const modules = [
  ['Portfolio Executive','KPI, matrice rischio, Geo Intelligence, watchlist, esposizione e scaduto.','portfolio'],
  ['New Customer Approval','Onboarding, provider esterno, scoring e workflow approvativo.','newcustomer'],
  ['Company Digital Twin','Relazioni societarie, banche, soci, fornitori, clienti ed eventi negativi.','digital'],
  ['Credit Policy Designer','Regole fido, garanzie, blocchi, escalation e verbale decisionale.','creditpolicy'],
  ['Collection Intelligence','Aging, DSO, piani di rientro, recupero crediti e forecast incassi.','collection'],
  ['AI Credit Advisor','Early warning, churn, cash flow predictor, what-if e report automatici.','advisor'],
  ['Enterprise Governance','Policy, workflow, AI governance, ruoli, audit log e configurazioni tenant.','platformconfig'],
  ['Export & Board Report','Report PDF, analytics direzionali e documenti per comitati credito.','reports']
];

const activities = [
  ['09:12','Policy portfolio aggiornata','Watchlist automatica attiva su score < 58','Attivo'],
  ['10:04','Nuova pratica cliente','Workflow Credit Manager richiesto','In review'],
  ['11:35','Early warning generato','Aging 60/90 gg sopra soglia su 3 clienti','Alta priorità'],
  ['12:10','Report direzionale pronto','Board pack credito aggiornato','Completato']
];

export default function GuidedHome({ companies, businessModel, setPage, onStartTour }){
  const data = useMemo(()=>aggregate(companies),[companies]);
  const decisionEngine = useMemo(()=>buildAiDecisionEngine(businessModel),[businessModel]);
  const enterpriseIntelligence = useMemo(() => buildEnterpriseIntelligence(businessModel, decisionEngine), [businessModel, decisionEngine]);
  const kpis = [
    { icon:'CLI', label:'Clienti attivi demo', value:data.active.length, trend:'Portafoglio monitorato', onClick:()=>setPage('portfolio') },
    { icon:'€', label:'Ricavi aggregati', value:compactMoney(data.revenue), trend:`${data.regions} regioni`, onClick:()=>setPage('executive') },
    { icon:'EXP', label:'Credit limit aggregato', value:compactMoney(data.exposure), trend:'Limiti attivi', onClick:()=>setPage('portfolio') },
    { icon:'⚑', label:'Watchlist', value:data.watch, trend:`Score medio ${data.avgScore}/100`, tone:'warning', onClick:()=>setPage('alerts') }
  ];

  return <main className="guided-home-page v112-enterprise-home">
    <div className="enterprise-page-shell">
      <PageHeader
        eyebrow="Inteliora® Enterprise Experience"
        title="Decision Cockpit guidato per credito, portafoglio e governance"
        subtitle="Una piattaforma AI-native per rendere semplice il lavoro di Credit Manager, CFO, CEO e team commerciali: ogni modulo guida l'utente da dato, rischio e insight fino all'azione operativa."
        meta={[{label:'Ambiente demo operativo'}, {label:'RC4 Enterprise Freeze'}, {label:'Feature Freeze attivo'}]}
        actions={[{label:'Avvia demo guidata', primary:true, onClick:onStartTour}, {label:'Esplora Portfolio', onClick:()=>setPage('portfolio')}, {label:'Apri Governance', onClick:()=>setPage('platformconfig')}]} />

      <CommercialWowHero decisionEngine={decisionEngine} businessModel={businessModel} setPage={setPage} />

      <ExecutiveKpiGrid items={kpis} />

      <AiDecisionEnginePanel decisionEngine={decisionEngine} setPage={setPage} />

      <EnterpriseIntelligencePanel intelligence={enterpriseIntelligence} setPage={setPage} />

      <RC4EnterpriseFreezePanel />

      {businessModel && <UnifiedBusinessModelPanel businessModel={businessModel} setPage={setPage} />}

      <PerformanceOptimizationPanel />

      <ProductionReadinessPanel />

      <DemoCommercialePanel setPage={setPage} />

      <section className="enterprise-section">
        <SectionHeader kicker="Quick actions" title="Percorsi immediati per la demo commerciale" subtitle="Ogni card è interattiva e porta direttamente al modulo corretto, evitando passaggi inutili e doppioni." />
        <div className="home-actions-grid">
          {modules.map(([title, desc, page]) => <button key={title} type="button" className="home-action" onClick={()=>setPage(page)}>
            <b>{title}</b><span>{desc}</span>
          </button>)}
        </div>
      </section>

      <WorkflowPanel
        title="Workflow end-to-end del ciclo credito"
        subtitle="Dal nuovo cliente alla reportistica direzionale, con controlli e azioni sempre disponibili in massimo due click."
        steps={[
          {title:'Ricerca azienda',caption:'anagrafica e provider'},
          {title:'Scorecard',caption:'rating, fido e ESG'},
          {title:'Policy credito',caption:'regole e approvazioni'},
          {title:'Monitoraggio',caption:'alert e watchlist'},
          {title:'Collection',caption:'aging e recupero'},
          {title:'Board report',caption:'export direzionale'}
        ]} />

      <section className="enterprise-section">
        <SectionHeader kicker="Platform status" title="Attività recenti e controllo operativo" subtitle="La home mostra subito ciò che richiede attenzione, senza sovraccaricare l'utente con informazioni ridondanti." />
        <div className="activity-list">
          {activities.map(([time,title,desc,status]) => <div className="activity-row" key={title}>
            <time>{time}</time><div><strong>{title}</strong><br/><small>{desc}</small></div><span className="enterprise-status-badge warning">{status}</span>
          </div>)}
        </div>
      </section>

      <AiDecisionPanel
        summary="Il portafoglio demo è presidiato, con focus prioritario su watchlist, aging e blocco automatico delle esposizioni critiche."
        risks={[`${data.watch} clienti in watchlist`, 'scaduto e churn da presidiare', 'policy da verificare sulle nuove pratiche']}
        opportunities={['workflow configurabili', 'AI Advisor già collegato ai moduli', 'reportistica pronta per comitati credito']}
        actions={['Apri Portfolio Executive', 'Simula policy credito', 'Genera board report']}
      />
    </div>
  </main>;
}
