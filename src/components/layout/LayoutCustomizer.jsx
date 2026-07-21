import { useCallback, useEffect, useMemo, useState } from 'react';

const defaultCatalog = [
  { id:'executive-header', label:'Header executive', description:'Titolo, stato pagina e azioni principali' },
  { id:'kpi-overview', label:'KPI overview', description:'Indicatori sintetici della pagina' },
  { id:'ai-decision', label:'AI Decision Support', description:'Sintesi, criticità, opportunità e azioni suggerite' },
  { id:'activity-log', label:'Registro attività', description:'Azioni operative e audit trail' }
];

const pageCatalogs = {
  portfolio: [
    { id:'analytics', label:'Analisi portafoglio', description:'Simulatore esposizione, concentrazione e trend deterioramento' },
    { id:'kpis', label:'KPI portfolio', description:'Clienti attivi, esposizione, scaduto, expected loss e stato credito' },
    { id:'drilldown', label:'Drill-down attivo', description:'Contesto del filtro KPI selezionato e numero aziende visualizzate' },
    { id:'search', label:'Ricerca portafoglio clienti', description:'Filtri, suggerimenti live e reset ricerca' },
    { id:'list', label:'Elenco aziende', description:'Tabella operativa clienti filtrati' },
    { id:'customer', label:'Scheda cliente selezionato', description:'Anagrafica, fido, stato credito e azioni operative' },
    { id:'ai', label:'AI Decision Support', description:'Insight e azioni consigliate sul cliente selezionato' },
    { id:'matrix', label:'Matrice Valore × Rischio', description:'Analisi strategica di portafoglio' },
    { id:'log', label:'Registro attività operative', description:'Task, richieste documentali, watchlist e delibere simulate' },
    { id:'secondary', label:'Distribuzione e stato portafoglio', description:'Grafici riepilogativi secondari' }
  ],
  alerts: [
    { id:'alert-kpis', label:'KPI alert', description:'Alert attivi, critici, watchlist, risolti e SLA' },
    { id:'alert-list', label:'Elenco alert', description:'Registro operativo degli alert' },
    { id:'alert-ai', label:'AI Decision Support', description:'Priorità e azioni suggerite' }
  ],
  platformconfig: [
    { id:'governance-status', label:'Governance status', description:'Workflow, policy, SLA e compliance score' },
    { id:'onboarding', label:'Customer onboarding governance', description:'Regole di ingaggio nuovi clienti' },
    { id:'portfolio-governance', label:'Credit & Portfolio Governance', description:'Soglie, watchlist, early warning e blocchi' },
    { id:'collection', label:'Collection Strategy Manager', description:'Aging, solleciti, escalation e piani di rientro' },
    { id:'audit', label:'Audit & Change Log', description:'Tracciabilità modifiche e ripristino configurazioni' }
  ]
};

const pageLabels = {
  home:'Home guidata',
  executive:'Executive Dashboard',
  portfolio:'Portfolio Executive',
  geo:'Geo Intelligence V51',
  search:'Ricerca aziende',
  digital:'Company Digital Twin',
  scorecard:'Executive Scorecard 360°',
  risk:'Risk Intelligence',
  customer:'Customer Intelligence',
  supplier:'Supplier Intelligence',
  esg:'ESG Cockpit',
  financial:'CFO Decision Cockpit',
  advisor:'AI Credit Advisor',
  alerts:'Alert & Monitoraggio',
  newcustomer:'New Customer Approval',
  customercredit:'Customer Credit Intelligence',
  creditpolicy:'Credit Policy',
  reports:'Export & Report',
  collection:'Collection Intelligence',
  administration:'Administration',
  platformconfig:'Configurazione Piattaforma'
};

function safeParse(key, fallback = []) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return Array.isArray(value) ? value : fallback;
  } catch (_) {
    return fallback;
  }
}

function readHidden(page) {
  return safeParse(`inteliora-hidden-widgets-${page}`, []);
}


function inferWidgetCategory(label = '') {
  const value = label.toLowerCase();
  if (/ai|advisor|copilot|decision/.test(value)) return 'AI';
  if (/portfolio|clienti|customer|kpi|drill|ricerca|matrix|matrice|analytics|intelligence/.test(value)) return 'PORTFOLIO';
  if (/risk|rischio|alert|monitor|watchlist|sla|early|warning/.test(value)) return 'RISK';
  if (/collection|aging|recupero|sollecito|rientro|legale/.test(value)) return 'COLLECTION';
  if (/governance|policy|config|audit|security|ruoli|workflow|approvativo|delibera/.test(value)) return 'GOVERNANCE';
  if (/report|export|excel|pdf/.test(value)) return 'REPORTING';
  if (/geo|territory|mappa|heatmap/.test(value)) return 'GEO';
  return 'OPERATIVO';
}

function describeWidget(label = '', pageLabel = 'pagina') {
  const l = label.toLowerCase();
  const category = inferWidgetCategory(label);
  const base = {
    description: `Sezione configurabile del percorso ${pageLabel}: consente di consultare, aggiornare e governare le informazioni operative collegate a ${label}.`,
    benefit: 'Permette di adattare il workspace al ruolo dell’utente, riducendo rumore informativo e tempi di analisi.',
    users: 'CEO · CFO · Credit Manager'
  };
  if (/scheda prima fornitura|prima fornitura/.test(l)) return { category, description:'Raccoglie partita IVA, importo richiesto, termini di pagamento, regola selezionata e destinatari del workflow per l’apertura della prima fornitura.', benefit:'Standardizza la richiesta commerciale e rende immediata la verifica di condizioni, limiti e policy autorizzative.', users:'Commerciale · Credit Manager · CFO' };
  if (/workflow|approvativo/.test(l)) return { category, description:'Mostra le fasi autorizzative, gli owner, lo stato delle approvazioni e le prossime azioni richieste.', benefit:'Garantisce tracciabilità, responsabilità chiare e controllo del processo decisionale.', users:'Credit Manager · CFO · CEO' };
  if (/attività/.test(l)) return { category, description:'Elenca le attività operative generate dalla piattaforma: richieste documentali, revisioni fido, escalation e follow-up commerciali.', benefit:'Centralizza il lavoro dei team e consente di presidiare scadenze, priorità e responsabilità.', users:'Credit Manager · Commerciale · Collection Specialist' };
  if (/richiesta informazione|commerciale/.test(l)) return { category, description:'Raccoglie le informazioni iniziali fornite dal commerciale per avviare onboarding, istruttoria o revisione cliente.', benefit:'Riduce passaggi manuali e rende omogeneo il processo di raccolta dati.', users:'Commerciale · Credit Manager' };
  if (/report aziende|provider|banca dati/.test(l)) return { category, description:'Integra dati esterni su score, eventi negativi, assetto societario, dati economico-finanziari e profilo di rischio.', benefit:'Supporta la decisione creditizia combinando dati interni, fonti esterne e policy aziendali.', users:'Credit Manager · Risk Manager · CFO' };
  if (/kpi/.test(l)) return { category, description:'Riepiloga gli indicatori principali del modulo: volumi, esposizione, rischio, stato operativo e trend.', benefit:'Consente di capire subito dove concentrare l’attenzione e attivare il drill-down operativo.', users:'CEO · CFO · Credit Manager' };
  if (/ricerca|search/.test(l)) return { category, description:'Permette di filtrare rapidamente clienti, aziende, alert o attività per ragione sociale, stato, rischio, settore e area geografica.', benefit:'Velocizza l’accesso alle informazioni riducendo lo scroll e la ricerca manuale.', users:'Tutti gli utenti operativi' };
  if (/ai|advisor|decision/.test(l)) return { category, description:'Genera sintesi, criticità, opportunità e azioni suggerite sui dati della pagina o del cliente selezionato.', benefit:'Accelera il processo decisionale e rende più coerenti le azioni operative.', users:'CEO · CFO · Credit Manager' };
  if (/alert|monitor|watchlist|sla/.test(l)) return { category, description:'Mostra eventi da presidiare, priorità, scadenze SLA e clienti o fornitori in monitoraggio rafforzato.', benefit:'Aiuta a intervenire prima che il rischio si trasformi in perdita o blocco operativo.', users:'Risk Manager · Credit Manager · CFO' };
  if (/collection|aging|recupero|rientro/.test(l)) return { category, description:'Gestisce scaduto, aging, piani di rientro, solleciti, escalation e priorità di recupero.', benefit:'Migliora il presidio degli incassi e riduce i tempi di recupero crediti.', users:'Collection Specialist · Credit Manager · CFO' };
  if (/policy|fido|credito|governance|config/.test(l)) return { category, description:'Configura soglie, regole, policy, workflow approvativi e automatismi di controllo.', benefit:'Rende la piattaforma aderente alle regole interne del cliente e riduce discrezionalità operative.', users:'Administrator · Credit Manager · CFO' };
  if (/geo|territory|mappa|heatmap/.test(l)) return { category, description:'Visualizza distribuzione geografica, concentrazioni territoriali, aree a rischio e opportunità commerciali.', benefit:'Supporta decisioni su territorio, portafoglio e presidio delle esposizioni.', users:'CEO · CFO · Direzione Commerciale' };
  if (/report|export/.test(l)) return { category, description:'Produce report, esportazioni e documenti direzionali a supporto di comitati, board e audit.', benefit:'Riduce tempi di preparazione documentale e migliora la tracciabilità informativa.', users:'CFO · Credit Manager · Board' };
  return { category, ...base };
}


function getWidgetPreviewVisual(widget = {}) {
  const category = (widget.category || inferWidgetCategory(widget.label || '') || 'OPERATIVO').toUpperCase();
  const label = `${widget.label || ''} ${widget.description || ''}`.toLowerCase();
  const visualMap = {
    AI: { icon: 'AI', label: 'AI Insight', bars: [86, 68, 78] },
    PORTFOLIO: { icon: '▦', label: 'Portfolio', bars: [72, 92, 58] },
    RISK: { icon: '!', label: 'Risk', bars: [54, 84, 42] },
    COLLECTION: { icon: '€', label: 'Collection', bars: [92, 48, 66] },
    GOVERNANCE: { icon: '✓', label: 'Governance', bars: [64, 76, 88] },
    REPORTING: { icon: 'PDF', label: 'Report', bars: [74, 52, 86] },
    GEO: { icon: '⌖', label: 'Geo', bars: [46, 88, 62] },
    OPERATIVO: { icon: '▣', label: 'Widget', bars: [62, 78, 52] }
  };
  let visual = visualMap[category] || visualMap.OPERATIVO;
  if (/table|tabella|elenco|list/.test(label)) visual = { icon: '▤', label: 'Table', bars: [92, 92, 92] };
  if (/kpi|score|metric|indicator/.test(label)) visual = { icon: 'KPI', label: 'KPI', bars: [78, 58, 94] };
  if (/chart|grafico|trend|analisi|analytics/.test(label)) visual = { icon: '⌁', label: 'Chart', bars: [42, 72, 96] };
  if (/alert|monitor|watchlist/.test(label)) visual = { icon: '!', label: 'Alert', bars: [86, 64, 44] };
  if (/report|export|pdf|excel/.test(label)) visual = visualMap.REPORTING;
  return { ...visual, category };
}

function getPageRoot() {
  return document.querySelector('main .page') || document.querySelector('main .enterprise-page-shell');
}

function getTitle(el, index) {
  const explicit = el.getAttribute('data-global-widget-label');
  if (explicit) return explicit;
  const directTitle = el.querySelector(':scope > h1,:scope > h2,:scope > h3,:scope > .panel-title,:scope > .enterprise-section-header h2,:scope > header h1,:scope > header h2,:scope > header h3')?.textContent?.trim();
  const fallbackTitle = el.querySelector('h1,h2,h3,.panel-title,strong,.eyebrow')?.textContent?.trim();
  const title = directTitle || fallbackTitle;
  return title ? title.replace(/\s+/g, ' ').slice(0, 72) : `Sezione ${index + 1}`;
}


function isStructuralLayoutContainer(el) {
  if (!el) return false;
  const className = String(el.className || '');
  const tag = el.tagName?.toLowerCase?.() || '';
  const hasPanelChildren = el.querySelector(':scope > .panel, :scope > section, :scope > article, :scope > .enterprise-card, :scope > .enterprise-panel, :scope > .dashboard-card');
  const structuralClass = /(\bgrid\b|grid-2|grid\s*two|legacy-request-grid|legacy-api-grid|legacy-provider-kpis|restored-provider-layout|restored-info-grid|approval-final-grid|approval-condition-grid|approval-workflow-board|generated-activity-list|clickable-strip|kpi-row|kpi-grid|layout|row|columns|inline-actions|report-actions|mini-action-row)/i.test(className);
  if (structuralClass) return true;
  if ((tag === 'div' || tag === 'main') && hasPanelChildren && !/(panel|card|section-shell|page-section|widget)/i.test(className)) return true;
  return false;
}

function isLayoutChrome(el) {
  return Boolean(
    el.closest('.layout-customizer-wrap,.widget-modal,.journey-strip,.topbar,.sidebar,.advisor-modal-backdrop-v101') ||
    el.classList.contains('layout-customizer-wrap') ||
    el.classList.contains('widget-modal') ||
    el.classList.contains('journey-strip') ||
    el.classList.contains('global-widget-handle')
  );
}

function isEligibleWidget(el) {
  if (!el || !el.tagName || isLayoutChrome(el) || isStructuralLayoutContainer(el)) return false;
  if (el.hasAttribute('data-no-global-drag')) return false;
  if (el.querySelector(':scope > .global-widget-handle')) return true;
  const tag = el.tagName.toLowerCase();
  const className = String(el.className || '');
  const text = el.textContent?.replace(/\s+/g, ' ').trim() || '';
  if (text.length < 8) return false;
  if (isEmptyWidgetShell(el)) return false;
  const sectionLikeTag = ['section', 'article', 'main'].includes(tag);
  const sectionLikeClass = /(panel|card|section|workspace|grid|row|kpi|table|chart|alert|workflow|policy|governance|portfolio|customer|scorecard|monitoring|report|advisor|ai-|cci-|credit|collection|approval|simulation|audit|config|context|insight|timeline|summary|list|matrix|analytics|hero)/i.test(className);
  const directPageChild = el.parentElement?.matches('main .page, main .enterprise-page-shell');
  return sectionLikeTag || sectionLikeClass || directPageChild;
}


function getMeaningfulContentText(el) {
  if (!el) return '';
  const clone = el.cloneNode(true);
  clone.querySelectorAll('.global-widget-handle,.portfolio-widget-handle,script,style').forEach(node => node.remove());
  const firstTitle = clone.querySelector('h1,h2,h3,.panel-title,.enterprise-section-header h2,header h1,header h2,header h3');
  if (firstTitle) firstTitle.remove();
  return clone.textContent?.replace(/\s+/g, ' ').trim() || '';
}

function hasVisualOrInteractiveContent(el) {
  if (!el) return false;
  const selectors = [
    'table','thead','tbody','tr','canvas','svg','img','input','select','textarea','button:not(.global-widget-handle button)',
    '.kpi-card','.enterprise-kpi-card','.data-table','.chart','.chart-panel','.badge','.pill','.status-badge',
    '.workflow-card','.approval-card','.config-card','.governance-card','.customer-card','.ai-box','.alert-card'
  ];
  return selectors.some(selector => el.querySelector(selector));
}

function isEmptyWidgetShell(el) {
  if (!el) return true;
  if (el.hasAttribute('data-allow-empty-widget')) return false;
  const text = getMeaningfulContentText(el);
  if (text.length >= 24) return false;
  if (hasVisualOrInteractiveContent(el) && text.length >= 3) return false;
  const children = [...el.children].filter(child => !child.classList?.contains('global-widget-handle') && !child.classList?.contains('portfolio-widget-handle'));
  const visibleChildren = children.filter(child => {
    const style = window.getComputedStyle(child);
    const childText = child.textContent?.replace(/\s+/g, ' ').trim() || '';
    return style.display !== 'none' && style.visibility !== 'hidden' && (childText.length > 8 || child.querySelector('table,svg,canvas,img,input,select,textarea,button'));
  });
  return visibleChildren.length === 0;
}

function stripGlobalHandle(el) {
  if (!el) return;
  el.querySelector(':scope > .global-widget-handle')?.remove();
  el.removeAttribute('draggable');
  el.classList.remove('global-draggable-widget','dragging','drag-over');
  delete el.dataset.globalWidgetId;
  delete el.dataset.globalWidgetLabel;
}

function uniqueByElement(items) {
  const seen = new Set();
  return items.filter(el => {
    if (!el || seen.has(el)) return false;
    seen.add(el);
    return true;
  });
}

function getSectionCandidates(root) {
  if (!root) return [];
  const selectors = [
    ':scope > section', ':scope > article', ':scope > div',
    'section', 'article',
    '.panel', '.card', '.enterprise-panel', '.enterprise-card', '.dashboard-card', '.module-card',
    '.kpi-row', '.kpi-grid', '.grid', '.grid-2', '.grid.two', '.data-table', '.table-card',
    '.ai-box', '.ai-note', '.ai-grid-v101', '.ai-status-banner-v102', '.ai-hero-v101', '.advisor-wow-v85',
    '.portfolio-context-card-v107', '.client-credit-kpis', '.focused', '.ai-credit-verdict',
    '.monitoring-summary-v87', '.monitoring-groups-v87', '.monitoring-main-v87', '.alerts-list-anchor-v113',
    '.policy-action-panel', '.policy-document-box', '.policy-timeline', '.credit-policy-report-box',
    '.collection-ladder', '.collection-forecast-grid', '.risk-stack', '.sollecito-sequence',
    '.workflow-card', '.approval-card', '.approval-form-grid', '.governance-card', '.config-card',
    '.insight-panel', '.workflow-panel', '.action-center', '.section-shell', '.page-section'
  ];
  return uniqueByElement(selectors.flatMap(sel => [...root.querySelectorAll(sel)])).filter(el => el !== root && isEligibleWidget(el));
}

function safeCssId(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'section';
}

function readOrders(page) {
  try {
    const value = JSON.parse(localStorage.getItem(`inteliora-global-widget-orders-${page}`) || 'null');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (_) { return {}; }
}

function writeOrders(page, root) {
  if (!root) return;
  const orders = {};
  const parents = new Set([...root.querySelectorAll('[data-global-widget-id]')].map(el => el.parentElement).filter(Boolean));
  parents.add(root);
  parents.forEach((parent, index) => {
    if (!parent.dataset.globalWidgetContainerId) parent.dataset.globalWidgetContainerId = parent === root ? 'page-root' : `container-${index}`;
    const ids = [...parent.children].filter(child => child.dataset?.globalWidgetId).map(child => child.dataset.globalWidgetId);
    if (ids.length) orders[parent.dataset.globalWidgetContainerId] = ids;
  });
  try { localStorage.setItem(`inteliora-global-widget-orders-${page}`, JSON.stringify(orders)); } catch (_) {}
}
export default function LayoutCustomizer({ page }) {
  const catalog = useMemo(() => pageCatalogs[page] || defaultCatalog, [page]);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(() => readHidden(page));
  const [toast, setToast] = useState('');
  const [discoveredWidgets, setDiscoveredWidgets] = useState([]);
  const [widgetSearch, setWidgetSearch] = useState('');
  const [widgetFilter, setWidgetFilter] = useState('TUTTI');
  const label = pageLabels[page] || 'Pagina corrente';
  const isManagedPage = page === 'portfolio';

  useEffect(() => {
    const version = '113-enterprise-widget-catalog';
    try {
      if (localStorage.getItem('inteliora-layout-engine-version') !== version) {
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith('inteliora-hidden-widgets-') || key.startsWith('inteliora-global-widget-order') || key.startsWith('inteliora-widget-order-')) {
            localStorage.removeItem(key);
          }
        });
        localStorage.setItem('inteliora-layout-engine-version', version);
      }
    } catch (_) {}
  }, []);

  const notify = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }, []);

  const publish = useCallback((nextHidden = hidden) => {
    try { localStorage.setItem(`inteliora-hidden-widgets-${page}`, JSON.stringify(nextHidden)); } catch (_) {}
    window.dispatchEvent(new CustomEvent('inteliora-layout-change', { detail: { page, hiddenWidgets: nextHidden } }));
  }, [hidden, page]);

  useEffect(() => {
    setHidden(readHidden(page));
    setOpen(false);
    setDiscoveredWidgets([]);
    setWidgetSearch('');
    setWidgetFilter('TUTTI');
  }, [page]);

  const applyVisibility = useCallback((nextHidden = hidden) => {
    const root = getPageRoot();
    if (!root) return;
    root.querySelectorAll('[data-global-widget-id]').forEach(el => {
      el.style.display = nextHidden.includes(el.dataset.globalWidgetId) ? 'none' : '';
    });
  }, [hidden]);

  const discoverWidgets = useCallback(() => {
    const pageRoot = getPageRoot();
    if (!pageRoot) return [];

    if (isManagedPage) {
      pageRoot.querySelectorAll('[data-global-widget-id], .global-draggable-widget').forEach(stripGlobalHandle);
      setDiscoveredWidgets([]);
      return [];
    }

    pageRoot.querySelectorAll('[data-global-widget-id], .global-draggable-widget').forEach(el => {
      if (isEmptyWidgetShell(el) || isStructuralLayoutContainer(el)) stripGlobalHandle(el);
    });

    const widgets = getSectionCandidates(pageRoot).filter(el => !isEmptyWidgetShell(el));
    const savedOrders = readOrders(page);
    pageRoot.dataset.globalWidgetContainerId = 'page-root';

    widgets.forEach((el, index) => {
      const label = getTitle(el, index);
      if (!el.dataset.globalWidgetId) el.dataset.globalWidgetId = `${page}-${safeCssId(label)}-${index}`;
      el.dataset.globalWidgetLabel = label;
      if (!el.dataset.globalOriginalIndex) el.dataset.globalOriginalIndex = String(index);
      if (el.parentElement && !el.parentElement.dataset.globalWidgetContainerId) {
        el.parentElement.dataset.globalWidgetContainerId = el.parentElement === pageRoot ? 'page-root' : `${page}-container-${index}`;
      }
      el.setAttribute('draggable', 'true');
      el.classList.add('global-draggable-widget');
      if (!el.querySelector(':scope > .global-widget-handle')) {
        const handle = document.createElement('div');
        handle.className = 'portfolio-widget-handle global-widget-handle';
        handle.setAttribute('aria-label', 'Trascina sezione');
        handle.innerHTML = `<span>⋮⋮</span><strong>${label}</strong><em>trascina</em>`;
        el.insertBefore(handle, el.firstChild);
      } else {
        const strong = el.querySelector(':scope > .global-widget-handle strong');
        if (strong) strong.textContent = label;
      }
    });

    Object.entries(savedOrders).forEach(([containerId, ids]) => {
      const parent = containerId === 'page-root' ? pageRoot : pageRoot.querySelector(`[data-global-widget-container-id="${containerId}"]`);
      if (!parent || !Array.isArray(ids)) return;
      ids.forEach(id => {
        const node = [...parent.children].find(child => child.dataset?.globalWidgetId === id);
        if (node) parent.appendChild(node);
      });
    });

    const ordered = getSectionCandidates(pageRoot).filter(el => {
      const empty = isEmptyWidgetShell(el);
      if (empty) stripGlobalHandle(el);
      return !empty;
    });
    ordered.forEach(el => { el.style.display = hidden.includes(el.dataset.globalWidgetId) ? 'none' : ''; });

    const widgetList = ordered.map((el, index) => {
      const labelText = el.dataset.globalWidgetLabel || getTitle(el, index);
      return {
        id: el.dataset.globalWidgetId,
        label: labelText,
        ...describeWidget(labelText, label)
      };
    });
    setDiscoveredWidgets(widgetList);
    return widgetList;
  }, [hidden, page, isManagedPage]);

  const toggleWidget = (id) => {
    const next = hidden.includes(id) ? hidden.filter(item => item !== id) : [...hidden, id];
    setHidden(next);
    publish(next);
    if (!isManagedPage) applyVisibility(next);
  };

  const setAllWidgetsVisible = () => {
    setHidden([]);
    publish([]);
    applyVisibility([]);
    notify('Tutti i widget sono attivi');
  };

  const setAllWidgetsHidden = () => {
    const ids = modalCatalog.map(widget => widget.id);
    setHidden(ids);
    publish(ids);
    applyVisibility(ids);
    notify('Widget disattivati');
  };

  const resetLayout = () => {
    const root = getPageRoot();
    setHidden([]);
    try {
      localStorage.removeItem(`inteliora-hidden-widgets-${page}`);
      localStorage.removeItem(`inteliora-widget-order-${page}`);
      localStorage.removeItem(`inteliora-global-widget-order-${page}`);
      localStorage.removeItem(`inteliora-global-widget-orders-${page}`);
    } catch (_) {}
    if (root) {
      [...root.querySelectorAll('[data-global-widget-id]')]
        .sort((a, b) => Number(a.dataset.globalOriginalIndex || 0) - Number(b.dataset.globalOriginalIndex || 0))
        .forEach(node => { node.style.display = ''; if (node.parentElement) node.parentElement.appendChild(node); });
    }
    window.dispatchEvent(new CustomEvent('inteliora-layout-change', { detail: { page, hiddenWidgets: [], reset: true } }));
    window.setTimeout(discoverWidgets, 80);
    notify('Layout ripristinato');
  };

  const saveLayout = () => {
    publish(hidden);
    const root = getPageRoot();
    writeOrders(page, root);
    notify('Layout salvato');
  };

  useEffect(() => {
    let dragId = null;
    let timer = null;
    let observer = null;

    if (isManagedPage) {
      discoverWidgets();
      return undefined;
    }

    const autoScrollDuringDrag = (clientY) => {
      const threshold = 96;
      const maxSpeed = 30;
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      if (clientY < threshold) {
        const speed = Math.max(10, Math.round((threshold - clientY) / threshold * maxSpeed));
        window.scrollBy({ top: -speed, behavior: 'auto' });
        return;
      }
      if (clientY > viewportHeight - threshold) {
        const speed = Math.max(10, Math.round((clientY - (viewportHeight - threshold)) / threshold * maxSpeed));
        window.scrollBy({ top: speed, behavior: 'auto' });
      }
    };

    const scheduleDiscover = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(discoverWidgets, 120);
    };

    const onDragStart = (event) => {
      const widget = event.target.closest?.('[data-global-widget-id]');
      if (!widget || !getPageRoot()?.contains(widget)) return;
      dragId = widget.dataset.globalWidgetId;
      widget.classList.add('dragging');
      try { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', dragId); } catch (_) {}
    };

    const onDragOver = (event) => {
      if (dragId) autoScrollDuringDrag(event.clientY);
      const target = event.target.closest?.('[data-global-widget-id]');
      if (!target || !dragId || target.dataset.globalWidgetId === dragId || !getPageRoot()?.contains(target)) return;
      event.preventDefault();
      target.classList.add('drag-over');
    };

    const onDragLeave = (event) => event.target.closest?.('[data-global-widget-id]')?.classList.remove('drag-over');

    const onDrop = (event) => {
      const root = getPageRoot();
      const target = event.target.closest?.('[data-global-widget-id]');
      const dragged = dragId && root?.querySelector(`[data-global-widget-id="${dragId}"]`);
      if (!root || !target || !dragged || target === dragged || !root.contains(target)) return;
      event.preventDefault();
      const targetParent = target.parentElement;
      const draggedParent = dragged.parentElement;
      if (!targetParent || !draggedParent || targetParent !== draggedParent) return;
      const nodes = [...targetParent.children].filter(child => child.dataset?.globalWidgetId);
      const targetIndex = nodes.indexOf(target);
      const draggedIndex = nodes.indexOf(dragged);
      if (draggedIndex < targetIndex) target.after(dragged); else target.before(dragged);
      root.querySelectorAll('.drag-over,.dragging').forEach(el => el.classList.remove('drag-over', 'dragging'));
      writeOrders(page, root);
      discoverWidgets();
      notify('Sezione riposizionata');
    };

    const onDragEnd = () => {
      document.querySelectorAll('.drag-over,.dragging').forEach(el => el.classList.remove('drag-over', 'dragging'));
      dragId = null;
    };

    scheduleDiscover();
    const root = getPageRoot();
    if (root) {
      getSectionCandidates(root).forEach((el, index) => { if (!el.dataset.globalOriginalIndex) el.dataset.globalOriginalIndex = String(index); });
      observer = new MutationObserver(scheduleDiscover);
      observer.observe(root, { childList: true, subtree: true });
    }

    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('dragover', onDragOver);
    document.addEventListener('dragleave', onDragLeave);
    document.addEventListener('drop', onDrop);
    document.addEventListener('dragend', onDragEnd);
    window.addEventListener('resize', scheduleDiscover);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('dragover', onDragOver);
      document.removeEventListener('dragleave', onDragLeave);
      document.removeEventListener('drop', onDrop);
      document.removeEventListener('dragend', onDragEnd);
      window.removeEventListener('resize', scheduleDiscover);
    };
  }, [discoverWidgets, hidden, notify, page, isManagedPage]);

  const modalCatalog = discoveredWidgets.length ? discoveredWidgets : catalog.map(widget => ({ ...widget, ...describeWidget(widget.label, label) }));
  const categories = ['TUTTI', 'ATTIVI', 'DISATTIVATI', ...Array.from(new Set(modalCatalog.map(widget => widget.category || inferWidgetCategory(widget.label))))];
  const filteredCatalog = modalCatalog.filter(widget => {
    const active = !hidden.includes(widget.id);
    const matchesSearch = !widgetSearch.trim() || `${widget.label} ${widget.description} ${widget.benefit} ${widget.users}`.toLowerCase().includes(widgetSearch.trim().toLowerCase());
    const matchesFilter = widgetFilter === 'TUTTI' || (widgetFilter === 'ATTIVI' && active) || (widgetFilter === 'DISATTIVATI' && !active) || widget.category === widgetFilter;
    return matchesSearch && matchesFilter;
  });

  return <div className="layout-customizer-wrap global-layout-engine" aria-label="Personalizzazione layout pagina">
    <div className="layout-customizer-bar">
      <span className="layout-engine-label">Layout pagina</span>
      <button type="button" onClick={resetLayout}>↻ Ripristina</button>
      <button type="button" className="outline" onClick={() => { discoverWidgets(); setOpen(true); }}>＋ Aggiungi widget</button>
      <button type="button" className="primary" onClick={saveLayout}>Salva</button>
    </div>
    {toast && <div className="layout-customizer-toast">{toast}</div>}
    {open && <div className="widget-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
      <aside className="widget-modal widget-modal-side" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="widget-modal-close" onClick={() => setOpen(false)}>×</button>
        <div className="add-widget-header">
          <h3>Aggiungi widget</h3>
        </div>
        <div className="add-widget-search-row">
          <input value={widgetSearch} onChange={event => setWidgetSearch(event.target.value)} placeholder="Cerca widget..." />
          <button type="button" aria-label="Cerca widget">⌕</button>
          <strong>{filteredCatalog.length} widget</strong>
        </div>
        <div className="add-widget-filters">
          {categories.map(category => <button key={category} type="button" className={widgetFilter === category ? 'active' : ''} onClick={() => setWidgetFilter(category)}>{category}</button>)}
        </div>
        <div className="add-widget-bulk-actions">
          <button type="button" onClick={setAllWidgetsVisible}>Attiva tutti</button>
          <button type="button" onClick={setAllWidgetsHidden}>Disattiva tutti</button>
        </div>
        <div className="widget-catalog-list enterprise-widget-catalog-list add-widget-list">
          {filteredCatalog.map(widget => {
            const active = !hidden.includes(widget.id);
            return <article key={widget.id} className={active ? 'active' : ''}>
              <button type="button" className={`widget-thumb widget-thumb-${getWidgetPreviewVisual(widget).category.toLowerCase()}`} onClick={() => toggleWidget(widget.id)} aria-label={active ? 'Nascondi widget' : 'Aggiungi widget'}>
                <span className="widget-preview-active">{active ? '✓' : '+'}</span>
                <span className="widget-preview-icon">{getWidgetPreviewVisual(widget).icon}</span>
                <span className="widget-preview-label">{getWidgetPreviewVisual(widget).label}</span>
                <i style={{ width: `${getWidgetPreviewVisual(widget).bars[0]}%` }} />
                <i style={{ width: `${getWidgetPreviewVisual(widget).bars[1]}%` }} />
                <i style={{ width: `${getWidgetPreviewVisual(widget).bars[2]}%` }} />
              </button>
              <div className="widget-card-body">
                <div className="widget-card-head">
                  <strong>{widget.label}</strong>
                  <em>{widget.category || inferWidgetCategory(widget.label)}</em>
                </div>
                <p>{widget.description}</p>
                <small>{widget.users}</small>
              </div>
              <button type="button" className={active ? 'widget-status active' : 'widget-status'} onClick={() => toggleWidget(widget.id)}>{active ? '✓ Attivo' : '+ Accessori'}</button>
            </article>;
          })}
          {!filteredCatalog.length && <div className="widget-empty-state">Nessun widget trovato con i filtri selezionati.</div>}
        </div>
        <div className="widget-modal-actions add-widget-actions">
          <button type="button" onClick={resetLayout}>Ripristina default</button>
          <button type="button" className="primary" onClick={() => { saveLayout(); setOpen(false); }}>Applica e salva</button>
        </div>
      </aside>
    </div>}
  </div>;
}
