import { useEffect, useMemo, useState } from 'react';
import Badge from '../ui/Badge';

const tourSteps = [
  { id:'home', page:'home', selector:'[data-tour-target="home-hero"]', label:'Home guidata', title:'1. Avvio della demo guidata', text:'Questa è la porta di ingresso alla piattaforma. Da qui il tour accompagna l’utente nelle funzioni principali, senza oscurare la schermata.', bullets:['Percorso guidato e progressivo','Piattaforma sempre visibile','Popup vicino alla funzione spiegata'], action:'Clicca Avanti: il tour si sposta sulla prima funzione operativa.' },
  { id:'newcustomer-button', page:'home', selector:'[data-tour-target="newcustomer"]', label:'Nuovo cliente', title:'2. Acquisizione nuovo cliente', text:'Da questo pulsante si avvia la valutazione di un nuovo cliente: richiesta fido, dati anagrafici, scoring, semaforo credito e workflow autorizzativo.', bullets:['Valutazione iniziale del rischio','Simulazione fido richiesto','Decisione coerente con la credit policy'], action:'Ora apriamo la pagina Nuovo cliente.' },
  { id:'newcustomer-page', page:'newcustomer', selector:'.new-customer-page, .page', label:'Onboarding cliente', title:'3. Onboarding e pre-valutazione', text:'Qui il Credit Manager raccoglie la richiesta commerciale e la trasforma in una pratica credito gestibile: importo richiesto, segmento, rischio, documenti e semaforo.', bullets:['Istruttoria più veloce','Riduzione attività manuali','Pratica pronta per approvazione'], action:'La demo mostra come nasce una pratica credito.' },
  { id:'provider', page:'newcustomer', selector:'.new-customer-page .panel, .new-customer-page, .page', label:'Provider esterno', title:'4. Richiesta informazioni da provider esterno', text:'La piattaforma simula la richiesta dati verso provider esterni per arricchire l’anagrafica con bilanci, rating, governance, eventi negativi, protesti, pregiudizievoli, ESG e partecipazioni.', bullets:['Dati interni + dati esterni in un’unica vista','Scorecard aggiornata automaticamente','Meno copia/incolla e più controllo'], action:'Il dato esterno entra direttamente nel processo decisionale.' },
  { id:'approval', page:'newcustomer', selector:'.approval-workflow, .new-customer-page, .page', label:'Workflow approvativo', title:'5. Workflow approvazione pratica', text:'La pratica segue stati chiari: bozza, istruttoria, richiesta provider, score generato, documenti, invio al Credit Manager, approvazione, approvazione con condizioni o respinta.', bullets:['Stati e responsabilità tracciati','Audit trail decisionale','Verbale automatico di delibera'], action:'Il processo diventa misurabile e difendibile.' },
  { id:'portfolio-button', page:'home', selector:'[data-tour-target="portfolio"]', label:'Portafoglio clienti', title:'6. Portafoglio clienti', text:'Questo pulsante apre la vista aggregata dei clienti già acquisiti: esposizione, scaduto, fidi, clienti sospesi/bloccati, expected loss e priorità operative.', bullets:['Vista direzionale del rischio','Controllo capitale circolante','Priorità per Credit Manager'], action:'Ora passiamo alla sala controllo del portafoglio.' },
  { id:'portfolio-page', page:'portfolio', selector:'.portfolio-executive-page, .page', label:'Portfolio Executive', title:'7. Analisi portafoglio clienti', text:'Qui si analizza la salute del portafoglio: KPI, clienti critici, concentrazioni, trend di deterioramento, scaduti e opportunità commerciali.', bullets:['Capire dove intervenire','Identificare clienti da sviluppare o bloccare','Ridurre rischio e perdite attese'], action:'Questa è la dashboard principale del Credit Manager.' },
  { id:'matrix', page:'portfolio', selector:'.customer-matrix-v87, .matrix-layout-v87, .portfolio-executive-page', label:'Matrice valore × rischio', title:'8. Matrice Valore × Rischio', text:'Le bolle rappresentano i clienti: il colore indica lo stato, la dimensione l’esposizione. Il click seleziona il cliente e apre anagrafica, scorecard, scheda credito e attività operative.', bullets:['Priorità Credit Manager','Top opportunities','Clienti da monitorare o bloccare'], action:'Il grafico diventa un piano d’azione.' },
  { id:'geo', page:'geo', selector:'.geo-intelligence-page, [data-tour-target="sidebar-geo"], .page', label:'Geo Intelligence', title:'9. Geo Intelligence V51', text:'La mappa mostra tutto il portafoglio per territorio: regioni presidiate, esposizione, scaduto, rischio medio, benchmark regionale e aziende della regione selezionata.', bullets:['Concentrazione geografica del rischio','Benchmark territoriale','Click su regione per vedere aziende e dati'], action:'Utile per direzione credito, rete commerciale e territorio.' },
  { id:'digital-button', page:'home', selector:'[data-tour-target="digital"]', label:'Analisi azienda', title:'10. Analisi azienda', text:'Questo pulsante porta alla scheda puntuale dell’impresa: Digital Twin, Scorecard 360, scheda credito, governance, soci, amministratori, partecipazioni ed eventi rilevanti.', bullets:['Vista unica dell’anagrafica','Relazioni societarie e governance','Score e azioni credito'], action:'Ora entriamo nell’anagrafica aziendale.' },
  { id:'digital-page', page:'digital', selector:'.digital-layout, .digital-twin, .page', label:'Company Digital Twin', title:'11. Company Digital Twin + Scorecard 360', text:'Il Digital Twin collega società, gruppo, soci, amministratori, partecipazioni, eventi negativi, dati economici, ESG e relazioni operative.', bullets:['Capire chi c’è dietro l’azienda','Vedere collegamenti e rischi correlati','Passare dall’analisi alla decisione'], action:'La scheda azienda diventa un fascicolo operativo.' },
  { id:'credit-policy', page:'creditpolicy', selector:'[data-tour-target="sidebar-creditpolicy"], .credit-policy-page, .page', label:'Credit Policy', title:'12. Credit Policy e semaforo affidamento', text:'Qui il Credit Manager applica le regole: aumenta fido, mantiene, richiede garanzie, blocca o sblocca anagrafiche con motivazione tracciata.', bullets:['Decisioni standardizzate','Semaforo verde/giallo/rosso','Registro decisionale automatico'], action:'La policy riduce discrezionalità e rende le decisioni difendibili.' },
  { id:'alerts', page:'alerts', selector:'[data-tour-target="sidebar-alerts"], .page', label:'Alert & Monitoring', title:'13. Alert & Monitoraggio', text:'Il monitoraggio continuo utilizza regole ON/OFF: variazioni societarie, eventi negativi, protesti, pregiudizievoli, rating, ESG, news reputazionali e incremento scaduto.', bullets:['Early warning automatico','Watchlist operativa','Interventi prima del deterioramento'], action:'È il radar che protegge il portafoglio.' },
  { id:'collection', page:'collection', selector:'[data-tour-target="sidebar-collection"], .collection-page, .cci-page, .page', label:'Collection', title:'14. Collection Intelligence', text:'Questa area gestisce recupero crediti: aging, DSO, scaduto oltre 30/90 giorni, priorità collection, solleciti, piani di rientro e forecast incassi.', bullets:['Riduzione DSO','Priorità di recupero chiare','Miglioramento cash flow'], action:'Dall’analisi si passa al recupero operativo.' },
  { id:'advisor-button', page:'home', selector:'[data-tour-target="advisor"]', label:'AI Credit Advisor', title:'15. AI Credit Advisor', text:'L’AI Advisor data-driven legge il dataset clienti, calcola early warning, cash flow, churn, credit policy what-if, report automatici e azioni operative.', bullets:['Pulsanti dinamici collegati ai dati','Grafico e tabella aggiornati','Registro attività e piani AI'], action:'È il copilota decisionale del team credito.' },
  { id:'advisor-page', page:'advisor', selector:'[data-tour-target="ai-advisor-page"], .advisor-page-v105, .page', label:'AI Agent & RAG', title:'16. AI Agent Architecture e RAG Enterprise', text:'Questa sezione mostra la predisposizione enterprise: modalità Demo locale, modalità OpenAI API tramite backend sicuro, retrieval su documenti, CRM, ERP e provider esterni.', bullets:['Nessuna API key nel frontend','Fonti e confidence score','Explainable AI con supervisione Credit Manager'], action:'Mostra come Inteliora può evolvere da demo statica a piattaforma AI-native reale.' },
  { id:'reports-button', page:'home', selector:'[data-tour-target="reports"]', label:'Export & Report', title:'17. Export, report e verbali', text:'Il percorso si chiude con reportistica: Excel, PDF, board report, verbali credit committee, piani d’azione e documenti condivisibili.', bullets:['Report direzionali','Verbali e tracciabilità','Condivisione con comitato credito'], action:'La piattaforma chiude il ciclo: analisi → decisione → report.' }
];

function clearTourState(){
  document.querySelectorAll('.tour-focus-v98').forEach(el => {
    el.classList.remove('tour-focus-v98');
    el.removeAttribute('data-tour-active-label');
  });
}

function getTarget(selector){
  if (!selector) return null;
  const selectors = selector.split(',').map(s => s.trim()).filter(Boolean);
  for (const item of selectors) {
    const el = document.querySelector(item);
    if (el) return el;
  }
  return document.querySelector('.page') || document.querySelector('main') || document.body;
}

function positionPopup(target){
  const margin = 18;
  const width = Math.min(480, window.innerWidth - margin * 2);
  const estimatedHeight = Math.min(430, window.innerHeight - 110);
  const topBarSafe = 86;
  const defaultPos = {
    top: Math.max(topBarSafe, Math.round(window.innerHeight - estimatedHeight - margin)),
    left: Math.max(margin, Math.round((window.innerWidth - width) / 2)),
    placement:'bottom'
  };
  if (!target || target === document.body) return defaultPos;

  const rect = target.getBoundingClientRect();
  const gap = 18;
  let placement = 'right';
  let left = rect.right + gap;
  let top = rect.top + Math.min(12, Math.max(0, rect.height / 4));

  const hasRightSpace = left + width <= window.innerWidth - margin;
  const hasLeftSpace = rect.left - width - gap >= margin;

  if (!hasRightSpace && hasLeftSpace) {
    placement = 'left';
    left = rect.left - width - gap;
  } else if (!hasRightSpace && !hasLeftSpace) {
    placement = 'bottom';
    left = Math.min(Math.max(margin, rect.left), window.innerWidth - width - margin);
    top = rect.bottom + gap;
  }

  if (top + estimatedHeight > window.innerHeight - margin) {
    top = window.innerHeight - estimatedHeight - margin;
  }
  if (top < topBarSafe) top = topBarSafe;
  if (left < margin) left = margin;
  if (left + width > window.innerWidth - margin) left = window.innerWidth - width - margin;

  return { top: Math.round(top), left: Math.round(left), placement };
}

function TourPopup({ step, index, total, position, onNext, onPrev, onStop }){
  return <aside className={`tour-popup-v98 ${position.placement}`} style={{ top: position.top, left: position.left }} aria-live="polite">
    <div className="tour-popup-head-v98">
      <Badge tone="blue">Step {index + 1} di {total}</Badge>
      <strong>{step.label}</strong>
      <button type="button" onClick={onStop} aria-label="Chiudi tour">×</button>
    </div>
    <h2>{step.title}</h2>
    <p>{step.text}</p>
    <ul>{step.bullets.map(item => <li key={item}>{item}</li>)}</ul>
    <div className="tour-action-v98">✓ {step.action}</div>
    <div className="tour-progress-v98"><span style={{width:`${((index+1)/total)*100}%`}} /></div>
    <div className="tour-actions-v98">
      <button type="button" className="ghost" onClick={onPrev} disabled={index===0}>Indietro</button>
      <button type="button" className="secondary" onClick={onStop}>Termina tour</button>
      <button type="button" className="primary" onClick={onNext}>{index === total - 1 ? 'Fine tour' : 'Avanti →'}</button>
    </div>
  </aside>;
}

export default function PlatformTour({ runId, setPage }){
  const [tourIndex, setTourIndex] = useState(null);
  const [popupPosition, setPopupPosition] = useState({top:120,left:420,placement:'right'});
  const activeStep = useMemo(() => tourIndex === null ? null : tourSteps[tourIndex], [tourIndex]);

  useEffect(() => {
    if (runId > 0) setTourIndex(0);
  }, [runId]);

  useEffect(() => {
    if (!activeStep) {
      clearTourState();
      return undefined;
    }

    setPage(activeStep.page);
    const timers = [];
    timers.push(window.setTimeout(() => {
      clearTourState();
      const target = getTarget(activeStep.selector);
      if (target) {
        target.classList.add('tour-focus-v98');
        target.setAttribute('data-tour-active-label', activeStep.label);
        target.scrollIntoView({ behavior:'smooth', block:'center', inline:'nearest' });
      }
    }, 520));
    timers.push(window.setTimeout(() => {
      const target = getTarget(activeStep.selector);
      setPopupPosition(positionPopup(target));
    }, 980));
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [activeStep, setPage]);

  useEffect(() => {
    if (!activeStep) return undefined;
    const onMove = () => setPopupPosition(positionPopup(getTarget(activeStep.selector)));
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [activeStep]);

  if (!activeStep) return null;

  const stopTour = () => {
    clearTourState();
    setTourIndex(null);
    setPage('home');
    window.setTimeout(() => window.scrollTo({top:0, behavior:'smooth'}), 80);
  };
  const nextTour = () => {
    if (tourIndex >= tourSteps.length - 1) return stopTour();
    setTourIndex(i => (i ?? 0) + 1);
  };
  const prevTour = () => setTourIndex(i => Math.max(0, (i ?? 0) - 1));

  return <TourPopup step={activeStep} index={tourIndex} total={tourSteps.length} position={popupPosition} onNext={nextTour} onPrev={prevTour} onStop={stopTour} />;
}
