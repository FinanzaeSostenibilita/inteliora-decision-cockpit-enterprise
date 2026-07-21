import { useEffect, useMemo, useRef, useState } from 'react';
import { DASHBOARD_MARKETPLACE, DASHBOARD_TEMPLATES, WIDGET_REGISTRY, findWidgetById } from '../../data/widgetRegistry';
import DashboardEngineStatus from '../../app/dashboard-engine/DashboardEngineStatus';
import { createGridSnapshot } from '../../app/dashboard-engine/LayoutStore';
import '../../styles/dashboard-layout-engine.css';

const WIDGET_SELECTOR = [
  '.kpi-card',
  '.enterprise-kpi-card',
  '.panel',
  '.chart-panel',
  '.data-table',
  '.alert-card',
  '.insight-panel',
  '.action-center',
  '.workflow-panel',
  '.customer-credit-file',
  '.data-fusion-panel',
  '.decision-role-dashboard',
  '.payment-aging-panel',
  '.board-report-list',
  '.portfolio-command-strip',
  '.wow-command-card',
  '.admin-card',
  '.configuration-card',
  '.report-card'
].join(',');

const EXCLUDE_SELECTOR = '.sidebar, .topbar, .journey-strip, .tabs, .layout-customizer, .dashboard-engine-toolbar, .widget-catalog-modal, .widget-catalog-backdrop, .dashboard-widget-control, .dashboard-placeholder, .command-center-modal, .notification-panel';

const CATALOG_WIDGETS = WIDGET_REGISTRY;

function safeKey(page, suffix) {
  return `inteliora-dashboard-engine:${page || 'home'}:${suffix}`;
}


const DEFAULT_DASHBOARD_SEEDS = [
  { id: 'executive-default', name: 'Executive Dashboard', icon: '▦', category: 'Executive', role: 'CEO / CFO', template: 'Default', createdBy: 'Inteliora®', shared: false },
  { id: 'credit-default', name: 'Credit Dashboard', icon: '◆', category: 'Credit', role: 'Credit Manager', template: 'Credit Manager', createdBy: 'Inteliora®', shared: false },
  { id: 'risk-default', name: 'Risk Dashboard', icon: '⚠', category: 'Risk', role: 'Risk Manager', template: 'Risk Intelligence', createdBy: 'Inteliora®', shared: false },
  { id: 'board-default', name: 'Board Dashboard', icon: '★', category: 'Board', role: 'CdA / Direzione', template: 'Board', createdBy: 'Inteliora®', shared: true }
];

function workspaceKey(page) {
  return `inteliora-dashboard-workspace:${page || 'home'}`;
}

function activeDashboardKey(page) {
  return `inteliora-dashboard-workspace:${page || 'home'}:active`;
}

function normalizeDashboards(items) {
  const source = Array.isArray(items) && items.length ? items : DEFAULT_DASHBOARD_SEEDS;
  return source.map((item, index) => ({
    id: item.id || `dashboard-${index + 1}`,
    name: item.name || `Dashboard ${index + 1}`,
    icon: item.icon || '▦',
    category: item.category || 'Personal',
    role: item.role || 'Utente dashboard',
    template: item.template || 'Personalizzato',
    createdBy: item.createdBy || 'Inteliora®',
    shared: Boolean(item.shared),
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || new Date().toISOString()
  }));
}

function countDashboardWidgets(page, dashboardId) {
  const namespace = `${page || 'home'}:${dashboardId}`;
  const synthetic = readJson(safeKey(namespace, 'synthetic'), []);
  const order = readJson(safeKey(namespace, 'order'), []);
  const hidden = readJson(safeKey(namespace, 'hidden'), []);
  return Math.max(0, new Set([...synthetic.map(id => `synthetic-${id}`), ...order]).size - hidden.length);
}

function getWidgetTitle(element) {
  const heading = element.querySelector('h2,h3,h4,strong,b,.panel-title,.kpi-label');
  const label = heading?.textContent?.trim();
  if (label) return label.slice(0, 80);
  const aria = element.getAttribute('aria-label');
  if (aria) return aria.slice(0, 80);
  return element.dataset.widgetTitle || 'Widget dashboard';
}

function getStableId(element, index, page) {
  if (element.dataset.dashboardWidgetId) return element.dataset.dashboardWidgetId;
  const title = getWidgetTitle(element).toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 48) || 'widget';
  const id = `${page || 'page'}-${title}-${index}`;
  element.dataset.dashboardWidgetId = id;
  return id;
}

function readJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || '') || fallback; } catch (_) { return fallback; }
}

function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
}

function createSyntheticWidget(widget) {
  const article = document.createElement('section');
  article.className = 'panel dashboard-synthetic-widget';
  article.dataset.dashboardSynthetic = '1';
  article.dataset.dashboardWidgetId = `synthetic-${widget.id}`;
  article.dataset.widgetTitle = widget.title;
  article.innerHTML = `
    <div class="synthetic-widget-head"><span>${widget.icon}</span><div><h3>${widget.title}</h3><small>${widget.category}</small></div></div>
    <p>${widget.description}</p>
    <div class="synthetic-widget-meta"><b>Utilizzatori</b><span>${widget.users}</span></div>
    <div class="synthetic-widget-meta"><b>Dati</b><span>${widget.data}</span></div>
    <div class="synthetic-widget-benefit">${widget.benefit}</div>
  `;
  return article;
}

export default function DashboardLayoutEngine({ page }) {
  const [editMode, setEditMode] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tutti');
  const [templateOpen, setTemplateOpen] = useState(false);
  const [aiBuilderOpen, setAiBuilderOpen] = useState(false);
  const [marketplaceOpen, setMarketplaceOpen] = useState(false);
  const [marketplaceCategory, setMarketplaceCategory] = useState('Tutti');
  const [aiPrompt, setAiPrompt] = useState('Voglio una dashboard per monitorare il rischio clienti, DSO, fidi e azioni prioritarie.');
  const [aiRole, setAiRole] = useState('Credit Manager');
  const [toast, setToast] = useState('');
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [sharingOpen, setSharingOpen] = useState(false);
  const [versioningOpen, setVersioningOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [aiWorkspaceOpen, setAiWorkspaceOpen] = useState(false);
  const [copilotPrompt, setCopilotPrompt] = useState('Prepara una dashboard per il comitato credito con rischio clienti, DSO, fidi, watchlist e azioni prioritarie.');
  const [copilotRole, setCopilotRole] = useState('Credit Manager');
  const [copilotObjective, setCopilotObjective] = useState('Rischio clienti e early warning');
  const [versioningTick, setVersioningTick] = useState(0);
  const [sharingVersion, setSharingVersion] = useState(0);
  const [dashboardVersion, setDashboardVersion] = useState(0);
  const [currentDashboardId, setCurrentDashboardId] = useState(() => {
    try { return localStorage.getItem(activeDashboardKey(page)) || 'executive-default'; } catch (_) { return 'executive-default'; }
  });
  const importInputRef = useRef(null);

  const dashboards = useMemo(() => {
    const saved = readJson(workspaceKey(page), null);
    return normalizeDashboards(saved);
  }, [page, dashboardVersion]);

  const currentDashboard = useMemo(() => dashboards.find(item => item.id === currentDashboardId) || dashboards[0], [dashboards, currentDashboardId]);

  const storage = useMemo(() => {
    const namespace = `${page || 'home'}:${currentDashboard?.id || 'executive-default'}`;
    return {
      hidden: safeKey(namespace, 'hidden'),
      order: safeKey(namespace, 'order'),
      synthetic: safeKey(namespace, 'synthetic'),
      sizes: safeKey(namespace, 'sizes'),
      profile: safeKey(namespace, 'profile'),
      grid: safeKey(namespace, 'grid'),
      sharing: safeKey(namespace, 'sharing'),
      versions: safeKey(namespace, 'versions')
    };
  }, [page, currentDashboard?.id]);

  useEffect(() => {
    if (!dashboards.some(item => item.id === currentDashboardId)) {
      const fallback = dashboards[0]?.id || 'executive-default';
      setCurrentDashboardId(fallback);
      try { localStorage.setItem(activeDashboardKey(page), fallback); } catch (_) {}
    }
  }, [dashboards, currentDashboardId, page]);

  useEffect(() => {
    try {
      const saved = readJson(workspaceKey(page), null);
      if (!Array.isArray(saved) || !saved.length) writeJson(workspaceKey(page), normalizeDashboards(DEFAULT_DASHBOARD_SEEDS));
      const active = localStorage.getItem(activeDashboardKey(page)) || normalizeDashboards(DEFAULT_DASHBOARD_SEEDS)[0].id;
      setCurrentDashboardId(active);
    } catch (_) {}
  }, [page]);

  useEffect(() => {
    setEditMode(false);
    setCatalogOpen(false);
    setQuery('');
    setCategory('Tutti');
    setTemplateOpen(false);
    setAiBuilderOpen(false);
    setMarketplaceOpen(false);
    setWorkspaceOpen(false);
    setSharingOpen(false);
    setVersioningOpen(false);
    setCopilotOpen(false);
    setAiWorkspaceOpen(false);
    setMarketplaceCategory('Tutti');
  }, [page]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setCatalogOpen(false);
        setTemplateOpen(false);
        setAiBuilderOpen(false);
        setMarketplaceOpen(false);
        setWorkspaceOpen(false);
        setSharingOpen(false);
        setVersioningOpen(false);
        setCopilotOpen(false);
        setAiWorkspaceOpen(false);
        setEditMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const pageNode = document.querySelector('main .page');
    if (!pageNode) return undefined;

    const syntheticIds = readJson(storage.synthetic, []);
    syntheticIds.forEach((widgetId) => {
      if (pageNode.querySelector(`[data-dashboard-widget-id="synthetic-${widgetId}"]`)) return;
      const item = CATALOG_WIDGETS.find(widget => widget.id === widgetId);
      if (item) pageNode.appendChild(createSyntheticWidget(item));
    });

    const hidden = new Set(readJson(storage.hidden, []));
    const order = readJson(storage.order, []);
    const candidates = Array.from(pageNode.querySelectorAll(WIDGET_SELECTOR))
      .filter((node) => node instanceof HTMLElement)
      .filter((node) => !node.closest(EXCLUDE_SELECTOR))
      .filter((node) => !node.classList.contains('dashboard-engine-managed-child'));

    const sizes = readJson(storage.sizes, {});
    const applyWidgetSize = (node, size = 'normal') => {
      node.classList.remove('dashboard-widget-size-compact', 'dashboard-widget-size-normal', 'dashboard-widget-size-wide', 'dashboard-widget-size-full');
      const normalized = ['compact', 'normal', 'wide', 'full'].includes(size) ? size : 'normal';
      node.classList.add(`dashboard-widget-size-${normalized}`);
      node.dataset.dashboardWidgetSize = normalized;
    };

    candidates.forEach((node, index) => {
      const id = getStableId(node, index, page);
      node.classList.toggle('dashboard-editable-widget', editMode);
      node.classList.toggle('dashboard-hidden-widget', hidden.has(id));
      applyWidgetSize(node, sizes[id] || 'normal');
      if (hidden.has(id)) node.style.display = 'none';
      else node.style.removeProperty('display');
      node.draggable = editMode;
      node.dataset.dashboardWidgetTitle = getWidgetTitle(node);
    });

    if (order.length) {
      const byId = new Map(candidates.map(node => [node.dataset.dashboardWidgetId, node]));
      order.forEach(id => {
        const node = byId.get(id);
        if (node && node.parentElement) node.parentElement.appendChild(node);
      });
    }

    const cleanupControls = () => pageNode.querySelectorAll('.dashboard-widget-control').forEach(node => node.remove());
    cleanupControls();

    function saveCurrentOrder() {
      const ids = Array.from(pageNode.querySelectorAll('[data-dashboard-widget-id]'))
        .filter(node => !node.classList.contains('dashboard-widget-control'))
        .map(node => node.dataset.dashboardWidgetId)
        .filter(Boolean);
      writeJson(storage.order, ids);
    }

    if (!editMode) {
      candidates.forEach(node => { node.draggable = false; });
      return cleanupControls;
    }

    const sizeSequence = ['compact', 'normal', 'wide', 'full'];
    const gridColumnsBySize = { compact: 3, normal: 4, wide: 6, full: 12 };

    pageNode.classList.add('dashboard-grid-engine-v2');

    function visibleManagedNodes() {
      return Array.from(pageNode.querySelectorAll('[data-dashboard-widget-id]'))
        .filter(node => node instanceof HTMLElement)
        .filter(node => !node.classList.contains('dashboard-widget-control'))
        .filter(node => node.style.display !== 'none');
    }

    function saveGridProfile() {
      let cursorX = 0;
      let cursorY = 0;
      const grid = visibleManagedNodes().map((node) => {
        const size = node.dataset.dashboardWidgetSize || 'normal';
        const w = gridColumnsBySize[size] || 4;
        if (cursorX + w > 12) {
          cursorX = 0;
          cursorY += 1;
        }
        const item = {
          id: node.dataset.dashboardWidgetId,
          title: node.dataset.dashboardWidgetTitle || getWidgetTitle(node),
          x: cursorX,
          y: cursorY,
          w,
          h: size === 'compact' ? 2 : size === 'full' ? 4 : 3,
          size
        };
        node.dataset.dashboardGridX = String(item.x);
        node.dataset.dashboardGridY = String(item.y);
        node.dataset.dashboardGridW = String(item.w);
        node.dataset.dashboardGridH = String(item.h);
        cursorX += w;
        return item;
      });
      writeJson(storage.grid, grid);
    }

    const saveWidgetSize = (node, nextSize) => {
      const currentSizes = readJson(storage.sizes, {});
      currentSizes[node.dataset.dashboardWidgetId] = nextSize;
      writeJson(storage.sizes, currentSizes);
      node.classList.remove('dashboard-widget-size-compact', 'dashboard-widget-size-normal', 'dashboard-widget-size-wide', 'dashboard-widget-size-full');
      node.classList.add(`dashboard-widget-size-${nextSize}`);
      node.dataset.dashboardWidgetSize = nextSize;
      saveCurrentOrder();
      saveGridProfile();
      setVersion(v => v + 1);
    };

    const pointerDrag = { active: false, node: null, ghost: null, offsetX: 0, offsetY: 0, lastTarget: null };
    const pointerResize = { active: false, node: null, startX: 0, startY: 0, startSize: 'normal', preview: null, lastSize: 'normal' };

    function clearDropTargets() {
      pageNode.querySelectorAll('.dashboard-drop-target').forEach(node => node.classList.remove('dashboard-drop-target'));
    }

    function moveGhost(event) {
      if (!pointerDrag.active || !pointerDrag.ghost || !pointerDrag.node) return;
      pointerDrag.ghost.style.left = `${event.clientX - pointerDrag.offsetX}px`;
      pointerDrag.ghost.style.top = `${event.clientY - pointerDrag.offsetY}px`;
      pointerDrag.ghost.style.width = `${pointerDrag.node.getBoundingClientRect().width}px`;

      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('[data-dashboard-widget-id]');
      if (!target || target === pointerDrag.node || !(target instanceof HTMLElement) || target.style.display === 'none') return;
      if (!pageNode.contains(target)) return;

      clearDropTargets();
      target.classList.add('dashboard-drop-target');
      const rect = target.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2 || event.clientX > rect.left + rect.width * 0.62;
      target.parentElement?.insertBefore(pointerDrag.node, after ? target.nextSibling : target);
      pointerDrag.lastTarget = target;
    }

    function endPointerDrag() {
      if (!pointerDrag.active || !pointerDrag.node) return;
      pointerDrag.active = false;
      pointerDrag.node.style.removeProperty('visibility');
      pointerDrag.node.classList.remove('dashboard-dragging', 'dashboard-drag-ready');
      pointerDrag.ghost?.remove();
      pointerDrag.ghost = null;
      clearDropTargets();
      document.body.classList.remove('dashboard-pointer-drag-active');
      window.removeEventListener('pointermove', moveGhost);
      window.removeEventListener('pointerup', endPointerDrag);
      window.removeEventListener('pointercancel', endPointerDrag);
      saveCurrentOrder();
      saveGridProfile();
      setVersion(v => v + 1);
    }

    function startPointerDrag(event, node) {
      if (!node || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = node.getBoundingClientRect();
      pointerDrag.active = true;
      pointerDrag.node = node;
      pointerDrag.offsetX = event.clientX - rect.left;
      pointerDrag.offsetY = event.clientY - rect.top;
      pointerDrag.ghost = node.cloneNode(true);
      pointerDrag.ghost.classList.add('dashboard-drag-ghost');
      pointerDrag.ghost.querySelectorAll('.dashboard-widget-control').forEach(control => control.remove());
      pointerDrag.ghost.style.position = 'fixed';
      pointerDrag.ghost.style.left = `${rect.left}px`;
      pointerDrag.ghost.style.top = `${rect.top}px`;
      pointerDrag.ghost.style.width = `${rect.width}px`;
      pointerDrag.ghost.style.height = `${rect.height}px`;
      pointerDrag.ghost.style.zIndex = '1300';
      pointerDrag.ghost.style.pointerEvents = 'none';
      document.body.appendChild(pointerDrag.ghost);
      document.body.classList.add('dashboard-pointer-drag-active');
      node.classList.add('dashboard-dragging', 'dashboard-drag-ready');
      node.style.visibility = 'hidden';
      window.addEventListener('pointermove', moveGhost);
      window.addEventListener('pointerup', endPointerDrag);
      window.addEventListener('pointercancel', endPointerDrag);
    }


    function updateResizePreview(nextSize) {
      if (!pointerResize.node) return;
      pointerResize.node.classList.remove('dashboard-resize-preview-compact', 'dashboard-resize-preview-normal', 'dashboard-resize-preview-wide', 'dashboard-resize-preview-full');
      pointerResize.node.classList.add(`dashboard-resize-preview-${nextSize}`);
      pointerResize.node.dataset.dashboardResizePreview = nextSize;
      if (pointerResize.preview) pointerResize.preview.textContent = `Dimensione: ${nextSize}`;
    }

    function movePointerResize(event) {
      if (!pointerResize.active || !pointerResize.node) return;
      event.preventDefault();
      const startIndex = Math.max(0, sizeSequence.indexOf(pointerResize.startSize));
      const deltaX = event.clientX - pointerResize.startX;
      const deltaY = event.clientY - pointerResize.startY;
      const movement = deltaX + Math.max(0, deltaY * 0.35);
      const stepDelta = Math.max(-3, Math.min(3, Math.round(movement / 170)));
      const nextSize = sizeSequence[Math.max(0, Math.min(sizeSequence.length - 1, startIndex + stepDelta))];
      if (nextSize !== pointerResize.lastSize) {
        pointerResize.lastSize = nextSize;
        updateResizePreview(nextSize);
      }
    }

    function endPointerResize() {
      if (!pointerResize.active || !pointerResize.node) return;
      const node = pointerResize.node;
      const nextSize = pointerResize.lastSize || pointerResize.startSize || 'normal';
      pointerResize.active = false;
      pointerResize.node = null;
      pointerResize.preview?.remove();
      pointerResize.preview = null;
      node.classList.remove('dashboard-resizing-widget', 'dashboard-resize-preview-compact', 'dashboard-resize-preview-normal', 'dashboard-resize-preview-wide', 'dashboard-resize-preview-full');
      node.removeAttribute('data-dashboard-resize-preview');
      document.body.classList.remove('dashboard-pointer-resize-active');
      window.removeEventListener('pointermove', movePointerResize);
      window.removeEventListener('pointerup', endPointerResize);
      window.removeEventListener('pointercancel', endPointerResize);
      saveWidgetSize(node, nextSize);
    }

    function startPointerResize(event, node) {
      if (!node || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      pointerResize.active = true;
      pointerResize.node = node;
      pointerResize.startX = event.clientX;
      pointerResize.startY = event.clientY;
      pointerResize.startSize = node.dataset.dashboardWidgetSize || 'normal';
      pointerResize.lastSize = pointerResize.startSize;
      node.classList.add('dashboard-resizing-widget');
      updateResizePreview(pointerResize.startSize);
      const rect = node.getBoundingClientRect();
      const preview = document.createElement('div');
      preview.className = 'dashboard-resize-floating-preview';
      preview.textContent = `Dimensione: ${pointerResize.startSize}`;
      preview.style.left = `${Math.min(window.innerWidth - 190, Math.max(16, rect.right - 180))}px`;
      preview.style.top = `${Math.max(16, rect.bottom - 46)}px`;
      document.body.appendChild(preview);
      pointerResize.preview = preview;
      document.body.classList.add('dashboard-pointer-resize-active');
      window.addEventListener('pointermove', movePointerResize);
      window.addEventListener('pointerup', endPointerResize);
      window.addEventListener('pointercancel', endPointerResize);
    }

    const makeControls = (node) => {
      const bar = document.createElement('div');
      bar.className = 'dashboard-widget-control';
      bar.innerHTML = '<button class="dashboard-drag-handle" title="Sposta widget" aria-label="Sposta widget">↕</button><button class="dashboard-resize-minus" title="Riduci widget" aria-label="Riduci widget">−</button><button class="dashboard-resize-plus" title="Allarga widget" aria-label="Allarga widget">＋</button><button class="dashboard-trash-button" title="Rimuovi widget" aria-label="Rimuovi widget">×</button><button class="dashboard-resize-handle" title="Ridimensiona widget" aria-label="Ridimensiona widget">◢</button>';
      const handle = bar.querySelector('.dashboard-drag-handle');
      const trash = bar.querySelector('.dashboard-trash-button');
      const reduce = bar.querySelector('.dashboard-resize-minus');
      const enlarge = bar.querySelector('.dashboard-resize-plus');
      const resizeHandle = bar.querySelector('.dashboard-resize-handle');
      handle.addEventListener('pointerdown', (event) => startPointerDrag(event, node));
      resizeHandle.addEventListener('pointerdown', (event) => startPointerResize(event, node));
      reduce.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const currentIndex = Math.max(0, sizeSequence.indexOf(node.dataset.dashboardWidgetSize || 'normal'));
        saveWidgetSize(node, sizeSequence[Math.max(0, currentIndex - 1)]);
      });
      enlarge.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const currentIndex = Math.max(0, sizeSequence.indexOf(node.dataset.dashboardWidgetSize || 'normal'));
        saveWidgetSize(node, sizeSequence[Math.min(sizeSequence.length - 1, currentIndex + 1)]);
      });
      trash.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const currentHidden = new Set(readJson(storage.hidden, []));
        currentHidden.add(node.dataset.dashboardWidgetId);
        writeJson(storage.hidden, Array.from(currentHidden));
        node.style.display = 'none';
        node.classList.add('dashboard-hidden-widget');
        saveCurrentOrder();
        saveGridProfile();
        setVersion(v => v + 1);
      });
      node.appendChild(bar);
    };

    candidates.forEach(node => {
      node.draggable = false;
      if (node.style.display !== 'none') makeControls(node);
    });
    saveGridProfile();

    return () => {
      endPointerDrag();
      endPointerResize();
      cleanupControls();
      pageNode.classList.remove('dashboard-grid-engine-v2');
      candidates.forEach(node => {
        node.classList.remove('dashboard-editable-widget', 'dashboard-dragging', 'dashboard-drop-target', 'dashboard-drag-ready');
        node.draggable = false;
      });
    };
  }, [editMode, page, storage.hidden, storage.order, storage.synthetic, storage.sizes, storage.grid, version]);

  const hiddenWidgets = useMemo(() => {
    const pageNode = document.querySelector('main .page');
    const hidden = new Set(readJson(storage.hidden, []));
    if (!pageNode) return [];
    return Array.from(pageNode.querySelectorAll('[data-dashboard-widget-id]'))
      .filter(node => hidden.has(node.dataset.dashboardWidgetId))
      .map(node => ({ id: node.dataset.dashboardWidgetId, title: node.dataset.dashboardWidgetTitle || getWidgetTitle(node), description: 'Widget rimosso dalla dashboard corrente. Può essere ripristinato mantenendo la configurazione della pagina.', category: 'Widget nascosti', users: 'Utente dashboard', data: 'Layout locale', benefit: 'Ripristina rapidamente un elemento eliminato.', icon: '↺', badge: 'Rimosso' }));
  }, [storage.hidden, version, catalogOpen]);

  const categories = useMemo(() => ['Tutti', 'Widget nascosti', ...Array.from(new Set(CATALOG_WIDGETS.map(item => item.category)))], []);
  const visibleCatalog = useMemo(() => {
    const all = [...hiddenWidgets, ...CATALOG_WIDGETS];
    return all.filter(item => {
      const matchesCategory = category === 'Tutti' || item.category === category;
      const haystack = `${item.title} ${item.description} ${item.users} ${item.data} ${item.category}`.toLowerCase();
      return matchesCategory && haystack.includes(query.toLowerCase());
    });
  }, [category, hiddenWidgets, query]);


  const AI_ROLE_SUGGESTIONS = {
    'CEO': ['board-report-generator', 'early-warning-radar', 'ai-opportunity-finder', 'geo-territory-intelligence', 'portfolio-risk-heatmap', 'ai-action-plan'],
    'CFO': ['cash-flow-predictor', 'dso-aging-monitor', 'bankability-score', 'private-debt-readiness', 'mcc-eligibility-simulator', 'board-report-generator'],
    'Credit Manager': ['early-warning-radar', 'dso-aging-monitor', 'credit-limit-advisor', 'portfolio-risk-heatmap', 'legal-reputation-monitor', 'customer-value-matrix', 'ai-action-plan'],
    'Direzione Commerciale': ['ai-opportunity-finder', 'customer-value-matrix', 'sales-territory-potential', 'geo-territory-intelligence', 'credit-limit-advisor'],
    'Procurement / ESG': ['supplier-risk-radar', 'supplier-concentration', 'esg-gap-detector', 'legal-reputation-monitor', 'geo-territory-intelligence', 'ai-action-plan']
  };

  const AI_PROMPT_KEYWORDS = [
    { terms: ['rischio', 'risk', 'watchlist', 'alert', 'insolvenza'], widgets: ['early-warning-radar', 'portfolio-risk-heatmap', 'legal-reputation-monitor'] },
    { terms: ['credito', 'fido', 'fidi', 'aging', 'dso', 'scaduto', 'collection', 'incassi'], widgets: ['dso-aging-monitor', 'credit-limit-advisor', 'early-warning-radar'] },
    { terms: ['cash', 'liquidità', 'tesoreria', 'cash flow', 'pf n', 'pfn', 'finanza', 'mcc', 'private debt', 'bancabilità'], widgets: ['cash-flow-predictor', 'bankability-score', 'private-debt-readiness', 'mcc-eligibility-simulator'] },
    { terms: ['cliente', 'clienti', 'sales', 'commerciale', 'cross', 'up-selling', 'upselling', 'opportunità', 'churn'], widgets: ['ai-opportunity-finder', 'customer-value-matrix', 'sales-territory-potential'] },
    { terms: ['fornitore', 'fornitori', 'supply', 'procurement', 'filiera'], widgets: ['supplier-risk-radar', 'supplier-concentration'] },
    { terms: ['esg', 'sostenibilità', 'green', 'carbon', 'scope'], widgets: ['esg-gap-detector', 'supplier-risk-radar'] },
    { terms: ['geo', 'territorio', 'province', 'area', 'mappa', 'territoriale'], widgets: ['geo-territory-intelligence', 'sales-territory-potential'] },
    { terms: ['board', 'cda', 'report', 'comitato', 'direzionale'], widgets: ['board-report-generator', 'ai-action-plan'] }
  ];

  const buildAiWidgetPlan = () => {
    const normalizedPrompt = `${aiRole} ${aiPrompt}`.toLowerCase();
    const selected = new Set(AI_ROLE_SUGGESTIONS[aiRole] || AI_ROLE_SUGGESTIONS['Credit Manager']);
    AI_PROMPT_KEYWORDS.forEach(rule => {
      if (rule.terms.some(term => normalizedPrompt.includes(term))) rule.widgets.forEach(widgetId => selected.add(widgetId));
    });
    selected.add('ai-action-plan');
    return Array.from(selected).filter(widgetId => findWidgetById(widgetId)).slice(0, 9);
  };


  const COPILOT_OBJECTIVES = [
    'Rischio clienti e early warning',
    'Cash flow e bancabilità',
    'Sviluppo commerciale e cross-selling',
    'Procurement, fornitori ed ESG',
    'Board pack direzionale'
  ];

  const COPILOT_OBJECTIVE_WIDGETS = {
    'Rischio clienti e early warning': ['early-warning-radar', 'portfolio-risk-heatmap', 'dso-aging-monitor', 'credit-limit-advisor', 'legal-reputation-monitor', 'ai-action-plan'],
    'Cash flow e bancabilità': ['cash-flow-predictor', 'bankability-score', 'private-debt-readiness', 'mcc-eligibility-simulator', 'board-report-generator', 'ai-action-plan'],
    'Sviluppo commerciale e cross-selling': ['ai-opportunity-finder', 'customer-value-matrix', 'sales-territory-potential', 'geo-territory-intelligence', 'credit-limit-advisor', 'ai-action-plan'],
    'Procurement, fornitori ed ESG': ['supplier-risk-radar', 'supplier-concentration', 'esg-gap-detector', 'legal-reputation-monitor', 'geo-territory-intelligence', 'ai-action-plan'],
    'Board pack direzionale': ['board-report-generator', 'early-warning-radar', 'cash-flow-predictor', 'portfolio-risk-heatmap', 'ai-opportunity-finder', 'ai-action-plan']
  };

  const buildCopilotPlan = () => {
    const normalizedPrompt = `${copilotRole} ${copilotObjective} ${copilotPrompt}`.toLowerCase();
    const selected = new Set([...(COPILOT_OBJECTIVE_WIDGETS[copilotObjective] || []), ...(AI_ROLE_SUGGESTIONS[copilotRole] || [])]);
    AI_PROMPT_KEYWORDS.forEach(rule => {
      if (rule.terms.some(term => normalizedPrompt.includes(term))) rule.widgets.forEach(widgetId => selected.add(widgetId));
    });
    selected.add('ai-action-plan');
    const widgets = Array.from(selected).filter(widgetId => findWidgetById(widgetId)).slice(0, 10);
    const actions = [
      `Applicare dashboard per ${copilotRole} con ${widgets.length} widget prioritari`,
      'Salvare una versione prima della sostituzione del layout corrente',
      'Attivare modalità modifica per completare ordinamento e resize',
      'Preparare output esportabile per comitato o board pack'
    ];
    const rationale = widgets.map((widgetId, index) => {
      const widget = findWidgetById(widgetId);
      return widget ? `${index + 1}. ${widget.title}: ${widget.benefit}` : '';
    }).filter(Boolean);
    return { widgets, actions, rationale };
  };

  const applyCopilotDashboard = () => {
    saveDashboardVersion('Snapshot pre AI Copilot');
    const plan = buildCopilotPlan();
    const synthetic = new Set();
    const hidden = new Set(readJson(storage.hidden, []));
    const sizes = {};
    const nextOrder = [];

    plan.widgets.forEach((widgetId) => {
      const widget = findWidgetById(widgetId);
      if (!widget) return;
      synthetic.add(widgetId);
      hidden.delete(`synthetic-${widgetId}`);
      sizes[`synthetic-${widgetId}`] = widget.defaultSize || 'normal';
      nextOrder.push(`synthetic-${widgetId}`);
    });

    writeJson(storage.synthetic, Array.from(synthetic));
    writeJson(storage.hidden, Array.from(hidden));
    writeJson(storage.sizes, sizes);
    writeJson(storage.order, nextOrder);
    writeJson(storage.profile, { source: 'AI Copilot Dashboard', role: copilotRole, objective: copilotObjective, prompt: copilotPrompt, appliedAt: new Date().toISOString() });
    writeJson(storage.grid, []);
    setCopilotOpen(false);
    setCatalogOpen(false);
    setTemplateOpen(false);
    setAiBuilderOpen(false);
    setMarketplaceOpen(false);
    setEditMode(true);
    setVersion(v => v + 1);
    notify(`AI Copilot: dashboard generata per ${copilotRole}.`);
  };

  const applyAiDashboard = () => {
    const widgets = buildAiWidgetPlan();
    const synthetic = new Set(readJson(storage.synthetic, []));
    const hidden = new Set(readJson(storage.hidden, []));
    const sizes = readJson(storage.sizes, {});
    const nextOrder = [];

    widgets.forEach((widgetId) => {
      const widget = findWidgetById(widgetId);
      if (!widget) return;
      synthetic.add(widgetId);
      hidden.delete(`synthetic-${widgetId}`);
      sizes[`synthetic-${widgetId}`] = widget.defaultSize || 'normal';
      nextOrder.push(`synthetic-${widgetId}`);
    });

    const existingOrder = readJson(storage.order, []);
    existingOrder.forEach(id => { if (!nextOrder.includes(id)) nextOrder.push(id); });

    writeJson(storage.synthetic, Array.from(synthetic));
    writeJson(storage.hidden, Array.from(hidden));
    writeJson(storage.sizes, sizes);
    writeJson(storage.order, nextOrder);
    setAiBuilderOpen(false);
    setCatalogOpen(false);
    setTemplateOpen(false);
    setEditMode(true);
    setVersion(v => v + 1);
    notify(`AI Dashboard Builder: ${widgets.length} widget configurati per ${aiRole}.`);
  };



  const marketplaceCategories = useMemo(() => ['Tutti', ...Array.from(new Set(DASHBOARD_MARKETPLACE.map(item => item.category)))], []);
  const visibleMarketplace = useMemo(() => DASHBOARD_MARKETPLACE.filter(item => marketplaceCategory === 'Tutti' || item.category === marketplaceCategory), [marketplaceCategory]);

  const applyMarketplaceDashboard = (dashboard) => {
    if (!dashboard || !Array.isArray(dashboard.widgets)) return;
    const synthetic = new Set();
    const hidden = new Set(readJson(storage.hidden, []));
    const sizes = {};
    const nextOrder = [];

    dashboard.widgets.forEach((widgetId) => {
      const widget = findWidgetById(widgetId);
      if (!widget) return;
      synthetic.add(widgetId);
      hidden.delete(`synthetic-${widgetId}`);
      sizes[`synthetic-${widgetId}`] = widget.defaultSize || 'normal';
      nextOrder.push(`synthetic-${widgetId}`);
    });

    writeJson(storage.synthetic, Array.from(synthetic));
    writeJson(storage.hidden, Array.from(hidden));
    writeJson(storage.sizes, sizes);
    writeJson(storage.order, nextOrder);
    writeJson(storage.profile, { id: dashboard.id, name: dashboard.name, category: dashboard.category, appliedAt: new Date().toISOString() });
    writeJson(storage.grid, []);
    setMarketplaceOpen(false);
    setCatalogOpen(false);
    setTemplateOpen(false);
    setAiBuilderOpen(false);
    setEditMode(true);
    setVersion(v => v + 1);
    notify(`Dashboard Marketplace: ${dashboard.name} applicata.`);
  };

  const applyTemplate = (template) => {
    if (!template || !Array.isArray(template.widgets)) return;
    const synthetic = new Set(readJson(storage.synthetic, []));
    const hidden = new Set(readJson(storage.hidden, []));
    const sizes = readJson(storage.sizes, {});
    const order = readJson(storage.order, []);
    const nextOrder = [...order];

    template.widgets.forEach((widgetId) => {
      const widget = findWidgetById(widgetId);
      if (!widget) return;
      synthetic.add(widgetId);
      hidden.delete(`synthetic-${widgetId}`);
      sizes[`synthetic-${widgetId}`] = widget.defaultSize || 'normal';
      if (!nextOrder.includes(`synthetic-${widgetId}`)) nextOrder.push(`synthetic-${widgetId}`);
    });

    writeJson(storage.synthetic, Array.from(synthetic));
    writeJson(storage.hidden, Array.from(hidden));
    writeJson(storage.sizes, sizes);
    writeJson(storage.order, nextOrder);
    setTemplateOpen(false);
    setCatalogOpen(false);
    setEditMode(true);
    setVersion(v => v + 1);
    notify(`Template ${template.name} applicato.`);
  };

  const addWidget = (item) => {
    if (item.category === 'Widget nascosti') {
      const hidden = new Set(readJson(storage.hidden, []));
      hidden.delete(item.id);
      writeJson(storage.hidden, Array.from(hidden));
    } else {
      const synthetic = new Set(readJson(storage.synthetic, []));
      synthetic.add(item.id);
      writeJson(storage.synthetic, Array.from(synthetic));
    }
    setCatalogOpen(false);
    setEditMode(true);
    setVersion(v => v + 1);
  };

  const notify = (message) => {
    setToast(message);
    window.clearTimeout(window.__intelioraDashboardToastTimer);
    window.__intelioraDashboardToastTimer = window.setTimeout(() => setToast(''), 2600);
  };


  const persistDashboards = (nextDashboards) => {
    const normalized = normalizeDashboards(nextDashboards);
    writeJson(workspaceKey(page), normalized);
    setDashboardVersion(v => v + 1);
    return normalized;
  };

  const openDashboard = (dashboardId) => {
    setCurrentDashboardId(dashboardId);
    try { localStorage.setItem(activeDashboardKey(page), dashboardId); } catch (_) {}
    setWorkspaceOpen(false);
    setEditMode(false);
    setVersion(v => v + 1);
    notify('Dashboard aperta.');
  };

  const createDashboard = () => {
    const name = window.prompt('Nome nuova dashboard', 'Nuova Dashboard Inteliora®');
    if (!name) return;
    const id = `custom-${Date.now()}`;
    const next = persistDashboards([...dashboards, {
      id,
      name: name.trim(),
      icon: '＋',
      category: 'Personal',
      role: 'Utente dashboard',
      template: 'Vuota',
      createdBy: 'Utente demo',
      shared: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }]);
    openDashboard(next.find(item => item.id === id)?.id || id);
    setEditMode(true);
    notify('Nuova dashboard creata.');
  };

  const renameDashboard = (dashboardId) => {
    const dashboard = dashboards.find(item => item.id === dashboardId);
    if (!dashboard) return;
    const name = window.prompt('Rinomina dashboard', dashboard.name);
    if (!name) return;
    persistDashboards(dashboards.map(item => item.id === dashboardId ? { ...item, name: name.trim(), updatedAt: new Date().toISOString() } : item));
    notify('Dashboard rinominata.');
  };

  const duplicateDashboard = (dashboardId) => {
    const dashboard = dashboards.find(item => item.id === dashboardId);
    if (!dashboard) return;
    const id = `copy-${Date.now()}`;
    const sourceNamespace = `${page || 'home'}:${dashboardId}`;
    const targetNamespace = `${page || 'home'}:${id}`;
    ['hidden','order','synthetic','sizes','profile','grid','sharing','versions'].forEach(suffix => {
      const value = readJson(safeKey(sourceNamespace, suffix), suffix === 'sizes' ? {} : []);
      writeJson(safeKey(targetNamespace, suffix), value);
    });
    persistDashboards([...dashboards, { ...dashboard, id, name: `${dashboard.name} - copia`, icon: '⧉', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), shared: false }]);
    openDashboard(id);
    notify('Dashboard duplicata.');
  };

  const deleteDashboard = (dashboardId) => {
    if (dashboards.length <= 1) { notify('Deve rimanere almeno una dashboard.'); return; }
    const dashboard = dashboards.find(item => item.id === dashboardId);
    if (!dashboard || !window.confirm(`Eliminare la dashboard "${dashboard.name}"?`)) return;
    const next = persistDashboards(dashboards.filter(item => item.id !== dashboardId));
    ['hidden','order','synthetic','sizes','profile','grid','sharing','versions'].forEach(suffix => localStorage.removeItem(safeKey(`${page || 'home'}:${dashboardId}`, suffix)));
    if (currentDashboardId === dashboardId) openDashboard(next[0].id);
    notify('Dashboard eliminata.');
  };

  const saveDashboardMetadata = () => {
    persistDashboards(dashboards.map(item => item.id === currentDashboard?.id ? { ...item, updatedAt: new Date().toISOString() } : item));
    notify('Dashboard salvata nel workspace locale.');
  };

  const resetLayout = () => {
    if (!window.confirm('Vuoi ripristinare il layout della dashboard corrente? I widget aggiunti, nascosti, dimensioni e ordine salvati verranno rimossi.')) return;
    [storage.hidden, storage.order, storage.synthetic, storage.sizes, storage.profile, storage.grid, storage.sharing].forEach(key => localStorage.removeItem(key));
    setCatalogOpen(false);
    setEditMode(true);
    setVersion(v => v + 1);
    notify('Layout pagina ripristinato.');
  };

  const exportLayout = () => {
    const payload = {
      engine: 'Inteliora Dashboard Layout Engine',
      version: 'M1-Dashboard-Engine-V3',
      ...createGridSnapshot({
        page: page || 'home',
        dashboardId: currentDashboard?.id || 'executive-default',
        hidden: readJson(storage.hidden, []),
        order: readJson(storage.order, []),
        synthetic: readJson(storage.synthetic, []),
        sizes: readJson(storage.sizes, {}),
        grid: readJson(storage.grid, []),
        profile: readJson(storage.profile, {}),
        sharing: readJson(storage.sharing, {})
      })
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inteliora-layout-${page || 'dashboard'}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('Configurazione layout esportata.');
  };


  const DASHBOARD_SHARE_ROLES = [
    { id: 'ceo', label: 'CEO', description: 'Vista direzionale completa su KPI, rischi e decisioni prioritarie.' },
    { id: 'cfo', label: 'CFO', description: 'Accesso a cash flow, bancabilità, DSO, finanza e reportistica.' },
    { id: 'credit', label: 'Credit Manager', description: 'Presidio fidi, aging, early warning e collection.' },
    { id: 'sales', label: 'Direzione Commerciale', description: 'Sviluppo clienti, opportunità, territori e cross-selling.' },
    { id: 'risk', label: 'Risk Manager', description: 'Monitoraggio portafoglio, heatmap, alert e mitigazioni.' },
    { id: 'procurement', label: 'Procurement', description: 'Fornitori, supply chain, continuità operativa e concentrazioni.' },
    { id: 'esg', label: 'ESG Manager', description: 'Gap ESG, supplier ESG, audit e piani di miglioramento.' },
    { id: 'board', label: 'CdA / Board', description: 'Vista sintetica in sola lettura per comitati e board meeting.' }
  ];

  const defaultSharing = () => ({
    visibility: currentDashboard?.shared ? 'workspace' : 'private',
    owner: currentDashboard?.createdBy || 'Inteliora®',
    updatedAt: new Date().toISOString(),
    roles: {
      ceo: { enabled: true, permission: 'admin' },
      cfo: { enabled: true, permission: 'edit' },
      credit: { enabled: false, permission: 'view' },
      sales: { enabled: false, permission: 'view' },
      risk: { enabled: false, permission: 'view' },
      procurement: { enabled: false, permission: 'view' },
      esg: { enabled: false, permission: 'view' },
      board: { enabled: currentDashboard?.shared || false, permission: 'view' }
    }
  });

  const sharingConfig = useMemo(() => {
    const saved = readJson(storage.sharing, null);
    if (!saved || typeof saved !== 'object') return defaultSharing();
    return {
      ...defaultSharing(),
      ...saved,
      roles: { ...defaultSharing().roles, ...(saved.roles || {}) }
    };
  }, [storage.sharing, currentDashboard?.id, currentDashboard?.shared, sharingVersion]);

  const updateSharing = (nextConfig) => {
    const config = { ...nextConfig, updatedAt: new Date().toISOString() };
    writeJson(storage.sharing, config);
    persistDashboards(dashboards.map(item => item.id === currentDashboard?.id ? { ...item, shared: config.visibility !== 'private', updatedAt: new Date().toISOString() } : item));
    setSharingVersion(v => v + 1);
  };

  const setSharingVisibility = (visibility) => {
    updateSharing({ ...sharingConfig, visibility });
    notify(visibility === 'private' ? 'Dashboard impostata come privata.' : 'Dashboard condivisa nel workspace.');
  };

  const updateRolePermission = (roleId, patch) => {
    updateSharing({
      ...sharingConfig,
      roles: {
        ...sharingConfig.roles,
        [roleId]: { ...(sharingConfig.roles?.[roleId] || { enabled: false, permission: 'view' }), ...patch }
      }
    });
  };

  const enabledShareRoles = DASHBOARD_SHARE_ROLES.filter(role => sharingConfig.roles?.[role.id]?.enabled);


  const dashboardVersions = useMemo(() => {
    const items = readJson(storage.versions, []);
    return Array.isArray(items) ? items : [];
  }, [storage.versions, versioningTick, version]);

  const captureLayoutSnapshot = (label = 'Snapshot manuale') => ({
    id: `version-${Date.now()}`,
    label,
    createdAt: new Date().toISOString(),
    author: 'Utente demo',
    dashboardId: currentDashboard?.id || 'executive-default',
    dashboardName: currentDashboard?.name || 'Executive Dashboard',
    widgetCount: countDashboardWidgets(page, currentDashboard?.id || 'executive-default'),
    layout: {
      hidden: readJson(storage.hidden, []),
      order: readJson(storage.order, []),
      synthetic: readJson(storage.synthetic, []),
      sizes: readJson(storage.sizes, {}),
      grid: readJson(storage.grid, []),
      sharing: readJson(storage.sharing, {})
    }
  });

  const saveDashboardVersion = (label = 'Snapshot manuale') => {
    const snapshot = captureLayoutSnapshot(label);
    const current = readJson(storage.versions, []);
    const next = [snapshot, ...(Array.isArray(current) ? current : [])].slice(0, 25);
    writeJson(storage.versions, next);
    setVersioningTick(v => v + 1);
    persistDashboards(dashboards.map(item => item.id === currentDashboard?.id ? { ...item, updatedAt: new Date().toISOString() } : item));
    notify('Versione dashboard salvata.');
  };

  const restoreDashboardVersion = (snapshot) => {
    if (!snapshot?.layout) return;
    if (!window.confirm(`Ripristinare la versione "${snapshot.label}"? Il layout corrente verrà sostituito.`)) return;
    const layout = snapshot.layout;
    writeJson(storage.hidden, Array.isArray(layout.hidden) ? layout.hidden : []);
    writeJson(storage.order, Array.isArray(layout.order) ? layout.order : []);
    writeJson(storage.synthetic, Array.isArray(layout.synthetic) ? layout.synthetic : []);
    writeJson(storage.sizes, layout.sizes && typeof layout.sizes === 'object' ? layout.sizes : {});
    writeJson(storage.grid, Array.isArray(layout.grid) ? layout.grid : []);
    writeJson(storage.sharing, layout.sharing && typeof layout.sharing === 'object' ? layout.sharing : {});
    setVersion(v => v + 1);
    setVersioningTick(v => v + 1);
    setEditMode(true);
    notify('Versione dashboard ripristinata.');
  };

  const deleteDashboardVersion = (versionId) => {
    const next = dashboardVersions.filter(item => item.id !== versionId);
    writeJson(storage.versions, next);
    setVersioningTick(v => v + 1);
    notify('Versione rimossa dallo storico.');
  };

  const exportDashboardVersion = (snapshot) => {
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify({ engine: 'Inteliora Dashboard Versioning', version: 'V113.22', page: page || 'home', snapshot }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inteliora-dashboard-version-${snapshot.dashboardId || 'dashboard'}-${snapshot.id}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('Versione esportata.');
  };

  const importLayout = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      const layout = payload.layout || payload;
      if (!layout || typeof layout !== 'object') throw new Error('Formato non valido');
      writeJson(storage.hidden, Array.isArray(layout.hidden) ? layout.hidden : []);
      writeJson(storage.order, Array.isArray(layout.order) ? layout.order : []);
      writeJson(storage.synthetic, Array.isArray(layout.synthetic) ? layout.synthetic : []);
      writeJson(storage.sizes, layout.sizes && typeof layout.sizes === 'object' ? layout.sizes : {});
      writeJson(storage.grid, Array.isArray(layout.grid) ? layout.grid : []);
      writeJson(storage.sharing, layout.sharing && typeof layout.sharing === 'object' ? layout.sharing : {});
      setEditMode(true);
      setCatalogOpen(false);
      setMarketplaceOpen(false);
      setVersion(v => v + 1);
      notify('Configurazione layout importata.');
    } catch (_) {
      notify('File layout non valido.');
    }
  };


  const AI_WORKSPACE_RECOMMENDATIONS = [
    {
      id: 'add-early-warning',
      type: 'Widget consigliato',
      title: 'Aggiungi Early Warning Radar',
      description: 'Integra un presidio automatico su deterioramenti, eventi negativi e variazioni di rischio nel portafoglio.',
      impact: '+8 qualità dashboard',
      widgets: ['early-warning-radar'],
      roles: 'CEO • CFO • Credit Manager'
    },
    {
      id: 'add-cash-flow',
      type: 'Presidio finanziario',
      title: 'Inserisci Predictive Cash Flow',
      description: 'Aggiunge una vista predittiva su liquidità, incassi attesi e tensioni di cassa per anticipare decisioni CFO.',
      impact: '+6 copertura finance',
      widgets: ['cash-flow-predictor'],
      roles: 'CFO • CEO'
    },
    {
      id: 'add-board-pack',
      type: 'Reporting direzionale',
      title: 'Crea vista Board Report',
      description: 'Prepara un widget sintetico per comitati, board meeting e reportistica direzionale esportabile.',
      impact: '+5 executive readiness',
      widgets: ['board-report-generator'],
      roles: 'CEO • CdA • CFO'
    },
    {
      id: 'add-risk-heatmap',
      type: 'Risk intelligence',
      title: 'Aggiungi Portfolio Risk Heatmap',
      description: 'Visualizza concentrazioni di rischio per classe, settore e priorità di intervento operativo.',
      impact: '+7 risk coverage',
      widgets: ['portfolio-risk-heatmap'],
      roles: 'Risk Manager • Credit Manager'
    },
    {
      id: 'add-action-plan',
      type: 'AI Action Center',
      title: 'Attiva AI Action Plan',
      description: 'Genera azioni consigliate, priorità, owner e prossimi passi per trasformare gli insight in esecuzione.',
      impact: '+9 operatività',
      widgets: ['ai-action-plan'],
      roles: 'CEO • CFO • Credit • Commerciale'
    }
  ];

  const getCurrentLayoutMetrics = () => {
    const synthetic = readJson(storage.synthetic, []);
    const hidden = readJson(storage.hidden, []);
    const order = readJson(storage.order, []);
    const sizes = readJson(storage.sizes, {});
    const grid = readJson(storage.grid, []);
    const activeWidgets = new Set([...synthetic.map(id => `synthetic-${id}`), ...order]);
    hidden.forEach(id => activeWidgets.delete(id));
    const widgetCount = Math.max(activeWidgets.size, countDashboardWidgets(page, currentDashboard?.id || 'executive-default'));
    const aiCount = synthetic.filter(id => {
      const widget = findWidgetById(id);
      return widget && `${widget.title} ${widget.category} ${widget.description}`.toLowerCase().includes('ai');
    }).length;
    const wideCount = Object.values(sizes).filter(size => size === 'wide' || size === 'full').length;
    const quality = Math.max(54, Math.min(98, 62 + widgetCount * 3 + aiCount * 5 + wideCount * 2 + Math.min(grid.length, 8)));
    return { synthetic, hidden, order, sizes, grid, widgetCount, aiCount, wideCount, quality };
  };

  const aiWorkspaceMetrics = getCurrentLayoutMetrics();

  const addRecommendedWidgets = (widgetIds, message = 'Suggerimento AI applicato.') => {
    const synthetic = new Set(readJson(storage.synthetic, []));
    const hidden = new Set(readJson(storage.hidden, []));
    const sizes = readJson(storage.sizes, {});
    const nextOrder = readJson(storage.order, []);

    widgetIds.forEach(widgetId => {
      const widget = findWidgetById(widgetId);
      if (!widget) return;
      synthetic.add(widgetId);
      hidden.delete(`synthetic-${widgetId}`);
      sizes[`synthetic-${widgetId}`] = widget.defaultSize || 'normal';
      if (!nextOrder.includes(`synthetic-${widgetId}`)) nextOrder.push(`synthetic-${widgetId}`);
    });

    writeJson(storage.synthetic, Array.from(synthetic));
    writeJson(storage.hidden, Array.from(hidden));
    writeJson(storage.sizes, sizes);
    writeJson(storage.order, nextOrder);
    setEditMode(true);
    setVersion(v => v + 1);
    notify(message);
  };

  const optimizeDashboardWithAi = () => {
    const preferred = [
      'synthetic-board-report-generator',
      'synthetic-early-warning-radar',
      'synthetic-portfolio-risk-heatmap',
      'synthetic-cash-flow-predictor',
      'synthetic-bankability-score',
      'synthetic-ai-opportunity-finder',
      'synthetic-ai-action-plan'
    ];
    const current = readJson(storage.order, []);
    const synthetic = readJson(storage.synthetic, []).map(id => `synthetic-${id}`);
    const merged = Array.from(new Set([...preferred, ...current, ...synthetic]));
    const existingSynthetic = new Set(synthetic);
    const valid = merged.filter(id => !id.startsWith('synthetic-') || existingSynthetic.has(id));
    const sizes = readJson(storage.sizes, {});
    preferred.forEach((id, index) => {
      if (!valid.includes(id)) return;
      sizes[id] = index < 3 ? 'wide' : (sizes[id] || 'normal');
    });
    writeJson(storage.order, valid);
    writeJson(storage.sizes, sizes);
    writeJson(storage.profile, { source: 'AI Workspace Optimization', appliedAt: new Date().toISOString(), qualityBefore: aiWorkspaceMetrics.quality });
    setEditMode(true);
    setVersion(v => v + 1);
    notify('AI Workspace: layout ottimizzato e widget prioritari portati in alto.');
  };

  const createAutonomousDashboard = () => {
    saveDashboardVersion('Snapshot pre AI Workspace');
    const coreWidgets = ['board-report-generator', 'early-warning-radar', 'portfolio-risk-heatmap', 'cash-flow-predictor', 'ai-opportunity-finder', 'ai-action-plan'];
    addRecommendedWidgets(coreWidgets, 'AI Workspace: dashboard autonoma configurata.');
    writeJson(storage.profile, { source: 'AI Workspace Autonomous Intelligence', createdAt: new Date().toISOString(), objective: 'Presidio direzionale proattivo' });
    setAiWorkspaceOpen(false);
  };

  return <>
    <div className={`dashboard-engine-toolbar enterprise-dashboard-toolbar inteliora-dashboard-commandbar ${editMode ? 'editing' : ''}`}>
      <button type="button" className="dashboard-current-selector inteliora-dashboard-selector" onClick={() => setWorkspaceOpen(true)} title="Apri Dashboard Manager">
        <span className="dashboard-selector-icon" aria-hidden="true">{currentDashboard?.icon || '▦'}</span>
        <span className="dashboard-selector-copy">
          <strong>{currentDashboard?.name || 'Executive Dashboard'}</strong>
          <em>{currentDashboard?.role || 'CEO / CFO'}</em>
        </span>
        <span className="dashboard-selector-arrow" aria-hidden="true">⌄</span>
      </button>

      <div className="dashboard-command-actions" aria-label="Azioni dashboard">
        <button type="button" className="dashboard-add-widget primary" onClick={() => setCatalogOpen(true)}>+ Widget</button>
        <button type="button" className="dashboard-edit-toggle" onClick={() => setEditMode(value => !value)}>{editMode ? 'Fine modifica' : 'Modifica layout'}</button>
        <button type="button" className="dashboard-ai-workspace-button" onClick={() => setAiWorkspaceOpen(true)}>AI Workspace</button>
        <button type="button" className="dashboard-copilot-button" onClick={() => setCopilotOpen(true)}>Copilot</button>
        <button type="button" className="dashboard-share-button" onClick={() => setSharingOpen(true)}>Condividi</button>
        <button type="button" className="dashboard-save-button" onClick={saveDashboardMetadata}>Salva</button>
        <button type="button" className="dashboard-version-button" onClick={() => setVersioningOpen(true)}>Versioni</button>
      </div>

      {editMode && <div className="dashboard-toolbar-edit-panel" aria-label="Strumenti avanzati layout">
        <button type="button" className="dashboard-reset-layout" onClick={resetLayout}>↻ Ripristina</button>
        <button type="button" className="dashboard-new-button" onClick={createDashboard}>+ Nuova dashboard</button>
        <button type="button" className="dashboard-template-button" onClick={() => setTemplateOpen(true)}>Template</button>
        <button type="button" className="dashboard-ai-builder-button" onClick={() => setAiBuilderOpen(true)}>AI Builder</button>
        <button type="button" className="dashboard-marketplace-button" onClick={() => setMarketplaceOpen(true)}>Marketplace</button>
        <button type="button" className="dashboard-version-save" onClick={() => saveDashboardVersion('Versione manuale')}>Salva versione</button>
        <button type="button" className="dashboard-export-layout" onClick={exportLayout}>Esporta</button>
        <button type="button" className="dashboard-import-layout" onClick={() => importInputRef.current?.click()}>Importa</button>
        <DashboardEngineStatus grid={readJson(storage.grid, [])} editMode={editMode} />
      </div>}
      <input ref={importInputRef} type="file" accept="application/json,.json" className="dashboard-layout-file-input" onChange={importLayout} />
    </div>

    {toast && <div className="dashboard-engine-toast" role="status">{toast}</div>}


    {aiWorkspaceOpen && <div className="widget-catalog-backdrop ai-workspace-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAiWorkspaceOpen(false); }}>
      <section className="widget-catalog-modal ai-workspace-modal" role="dialog" aria-modal="true" aria-label="AI Workspace Autonomous Intelligence">
        <header className="widget-catalog-header ai-workspace-header">
          <div>
            <span>Inteliora® AI Workspace</span>
            <h2>Autonomous Intelligence Center</h2>
            <p>Analizza la dashboard corrente, misura la qualità decisionale e propone widget, layout e azioni operative da applicare con un clic.</p>
          </div>
          <button type="button" onClick={() => setAiWorkspaceOpen(false)} aria-label="Chiudi">×</button>
        </header>

        <div className="ai-workspace-body">
          <aside className="ai-workspace-score-panel">
            <div className="ai-workspace-score-ring" style={{ '--score': aiWorkspaceMetrics.quality }}>
              <strong>{aiWorkspaceMetrics.quality}</strong>
              <span>/100</span>
            </div>
            <h3>Dashboard Quality Score</h3>
            <p>Valuta copertura KPI, presenza AI, numero widget attivi, configurazione layout e readiness per board/reportistica.</p>
            <dl>
              <div><dt>Widget attivi</dt><dd>{aiWorkspaceMetrics.widgetCount}</dd></div>
              <div><dt>Widget AI</dt><dd>{aiWorkspaceMetrics.aiCount}</dd></div>
              <div><dt>Widget estesi</dt><dd>{aiWorkspaceMetrics.wideCount}</dd></div>
              <div><dt>Versioni</dt><dd>{dashboardVersions.length}</dd></div>
            </dl>
            <button type="button" onClick={optimizeDashboardWithAi}>Ottimizza layout con AI</button>
            <button type="button" className="secondary" onClick={createAutonomousDashboard}>Crea dashboard autonoma</button>
          </aside>

          <section className="ai-workspace-main-panel">
            <div className="ai-workspace-insight-card">
              <span>Insight operativo continuo</span>
              <h3>La dashboard può diventare più proattiva</h3>
              <p>Inteliora® consiglia di rafforzare early warning, cash flow e action plan per trasformare i KPI in decisioni assegnabili. Le proposte sono simulate localmente e predisposte per un futuro backend multi-tenant.</p>
            </div>

            <div className="ai-workspace-recommendation-grid">
              {AI_WORKSPACE_RECOMMENDATIONS.map(item => <article key={item.id} className="ai-workspace-recommendation-card">
                <div className="ai-workspace-recommendation-top">
                  <span>{item.type}</span>
                  <strong>{item.impact}</strong>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <small>Utilizzatori: {item.roles}</small>
                <div className="ai-workspace-widget-tags">
                  {item.widgets.map(widgetId => {
                    const widget = findWidgetById(widgetId);
                    return widget ? <em key={widgetId}>{widget.icon} {widget.title}</em> : null;
                  })}
                </div>
                <button type="button" onClick={() => addRecommendedWidgets(item.widgets, `AI Workspace: ${item.title} applicato.`)}>Applica suggerimento</button>
              </article>)}
            </div>
          </section>

          <aside className="ai-workspace-action-panel">
            <h3>AI Action Center</h3>
            <div className="ai-workspace-action-list">
              <article><b>1</b><div><strong>Salva una versione</strong><span>Consolida lo snapshot prima di ulteriori modifiche operative.</span></div></article>
              <article><b>2</b><div><strong>Attiva monitoraggio giornaliero</strong><span>Early warning su rating, DSO, esposizione e alert negativi.</span></div></article>
              <article><b>3</b><div><strong>Prepara Board Pack</strong><span>Genera una vista sintetica per CEO, CFO e comitato credito.</span></div></article>
              <article><b>4</b><div><strong>Rafforza copertura AI</strong><span>Aggiungi Action Plan e Opportunity Finder dove mancano.</span></div></article>
            </div>
            <button type="button" onClick={() => saveDashboardVersion('Snapshot AI Workspace')}>Salva snapshot AI</button>
          </aside>
        </div>
      </section>
    </div>}



    {copilotOpen && <div className="widget-catalog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCopilotOpen(false); }}>
      <section className="widget-catalog-modal dashboard-copilot-modal" role="dialog" aria-modal="true" aria-label="AI Copilot Dashboard">
        <header className="widget-catalog-header dashboard-copilot-header">
          <div>
            <span>Inteliora® AI Copilot Dashboard</span>
            <h2>Genera, spiega e applica una dashboard decisionale</h2>
            <p>Il Copilot interpreta ruolo, obiettivo e prompt operativo, seleziona i widget più coerenti, salva uno snapshot di sicurezza e prepara una dashboard modificabile.</p>
          </div>
          <button type="button" onClick={() => setCopilotOpen(false)} aria-label="Chiudi">×</button>
        </header>
        <div className="dashboard-copilot-body">
          <section className="dashboard-copilot-console">
            <label>
              Ruolo destinatario
              <select value={copilotRole} onChange={event => setCopilotRole(event.target.value)}>
                {Object.keys(AI_ROLE_SUGGESTIONS).map(role => <option key={role} value={role}>{role}</option>)}
              </select>
            </label>
            <label>
              Obiettivo operativo
              <select value={copilotObjective} onChange={event => setCopilotObjective(event.target.value)}>
                {COPILOT_OBJECTIVES.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Prompt Copilot
              <textarea value={copilotPrompt} onChange={event => setCopilotPrompt(event.target.value)} rows="8" placeholder="Esempio: voglio una dashboard CFO per cash flow, bancabilità, private debt readiness e board report." />
            </label>
            <div className="dashboard-copilot-chips">
              {[
                'Dashboard CFO per liquidità, PFN, DSCR e bancabilità',
                'Dashboard CEO per board pack e rischi prioritari',
                'Dashboard commerciale per clienti ad alto potenziale',
                'Dashboard ESG per fornitori critici e gap sostenibilità'
              ].map(example => <button key={example} type="button" onClick={() => setCopilotPrompt(example)}>{example}</button>)}
            </div>
            <button type="button" className="dashboard-copilot-apply" onClick={applyCopilotDashboard}>Genera e applica dashboard</button>
          </section>
          <aside className="dashboard-copilot-preview">
            <div className="dashboard-copilot-summary">
              <span>Preview piano AI</span>
              <strong>{buildCopilotPlan().widgets.length} widget selezionati</strong>
              <p>Prima dell'applicazione viene salvato uno snapshot automatico nello storico versioni.</p>
            </div>
            <div className="dashboard-copilot-plan-grid">
              {buildCopilotPlan().widgets.map((widgetId, index) => {
                const widget = findWidgetById(widgetId);
                return widget ? <article key={widgetId}>
                  <b>{index + 1}</b>
                  <div>
                    <h3>{widget.icon} {widget.title}</h3>
                    <p>{widget.description}</p>
                    <small>{widget.users}</small>
                  </div>
                  <em>{widget.defaultSize || 'normal'}</em>
                </article> : null;
              })}
            </div>
            <div className="dashboard-copilot-rationale">
              <h3>Motivazione sintetica</h3>
              {buildCopilotPlan().rationale.slice(0, 5).map(item => <p key={item}>{item}</p>)}
            </div>
            <div className="dashboard-copilot-actions">
              <h3>Azioni generate</h3>
              {buildCopilotPlan().actions.map(item => <span key={item}>{item}</span>)}
            </div>
          </aside>
        </div>
      </section>
    </div>}


    {workspaceOpen && <div className="widget-catalog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setWorkspaceOpen(false); }}>
      <section className="widget-catalog-modal dashboard-workspace-modal" role="dialog" aria-modal="true" aria-label="Dashboard Manager">
        <header className="widget-catalog-header dashboard-workspace-header">
          <div>
            <span>Inteliora® Workspace Manager</span>
            <h2>Dashboard Manager</h2>
            <p>Gestisci dashboard multiple per ruolo, area aziendale e scenario operativo. Ogni dashboard mantiene widget, ordine, dimensioni, visibilità e configurazione indipendenti.</p>
          </div>
          <button type="button" onClick={() => setWorkspaceOpen(false)} aria-label="Chiudi">×</button>
        </header>
        <div className="dashboard-workspace-commandbar">
          <button type="button" onClick={createDashboard}>+ Nuova dashboard</button>
          <button type="button" onClick={() => currentDashboard && duplicateDashboard(currentDashboard.id)}>Duplica corrente</button>
          <button type="button" onClick={() => currentDashboard && renameDashboard(currentDashboard.id)}>Rinomina corrente</button>
          <button type="button" onClick={saveDashboardMetadata}>Salva workspace</button>
        </div>
        <div className="dashboard-workspace-grid">
          {dashboards.map(item => <article key={item.id} className={`dashboard-workspace-card ${item.id === currentDashboard?.id ? 'active' : ''}`}>
            <div className="dashboard-workspace-card-top">
              <span className="dashboard-workspace-icon">{item.icon}</span>
              <div>
                <h3>{item.name}</h3>
                <small>{item.category} • {item.role}</small>
              </div>
              {item.shared && <em>Condivisa</em>}
            </div>
            <dl>
              <div><dt>Widget</dt><dd>{countDashboardWidgets(page, item.id)}</dd></div>
              <div><dt>Template</dt><dd>{item.template}</dd></div>
              <div><dt>Creatore</dt><dd>{item.createdBy}</dd></div>
              <div><dt>Ultima modifica</dt><dd>{new Date(item.updatedAt).toLocaleDateString('it-IT')}</dd></div>
            </dl>
            <div className="dashboard-workspace-actions">
              <button type="button" onClick={() => openDashboard(item.id)}>{item.id === currentDashboard?.id ? 'Aperta' : 'Apri'}</button>
              <button type="button" onClick={() => renameDashboard(item.id)}>Rinomina</button>
              <button type="button" onClick={() => duplicateDashboard(item.id)}>Duplica</button>
              <button type="button" onClick={() => { openDashboard(item.id); setSharingOpen(true); }}>Condividi</button>
              <button type="button" className="danger" onClick={() => deleteDashboard(item.id)}>Elimina</button>
            </div>
          </article>)}
        </div>
      </section>
    </div>}


    {versioningOpen && <div className="widget-catalog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setVersioningOpen(false); }}>
      <section className="widget-catalog-modal dashboard-versioning-modal" role="dialog" aria-modal="true" aria-label="Versioning dashboard">
        <header className="widget-catalog-header dashboard-versioning-header">
          <div>
            <span>Inteliora® Dashboard Versioning</span>
            <h2>Storico versioni</h2>
            <p>Salva snapshot del layout corrente, confronta le configurazioni principali e ripristina una versione precedente della dashboard senza perdere l'architettura del workspace.</p>
          </div>
          <button type="button" onClick={() => setVersioningOpen(false)} aria-label="Chiudi">×</button>
        </header>

        <div className="dashboard-versioning-command">
          <div>
            <strong>{currentDashboard?.icon || '▦'} {currentDashboard?.name || 'Executive Dashboard'}</strong>
            <span>{dashboardVersions.length} versioni salvate • limite locale 25 snapshot</span>
          </div>
          <button type="button" onClick={() => saveDashboardVersion('Snapshot manuale')}>+ Salva nuova versione</button>
        </div>

        <div className="dashboard-versioning-list">
          {dashboardVersions.map((item, index) => <article key={item.id} className="dashboard-version-card">
            <div className="dashboard-version-index">v{dashboardVersions.length - index}</div>
            <div className="dashboard-version-main">
              <h3>{item.label || 'Snapshot dashboard'}</h3>
              <p>{item.dashboardName} • {item.widgetCount || 0} widget • {new Date(item.createdAt).toLocaleString('it-IT')}</p>
              <dl>
                <div><dt>Autore</dt><dd>{item.author || 'Utente demo'}</dd></div>
                <div><dt>Widget aggiunti</dt><dd>{item.layout?.synthetic?.length || 0}</dd></div>
                <div><dt>Widget nascosti</dt><dd>{item.layout?.hidden?.length || 0}</dd></div>
                <div><dt>Griglia</dt><dd>{item.layout?.grid?.length || 0} elementi</dd></div>
              </dl>
            </div>
            <div className="dashboard-version-actions">
              <button type="button" onClick={() => restoreDashboardVersion(item)}>Ripristina</button>
              <button type="button" onClick={() => exportDashboardVersion(item)}>Esporta</button>
              <button type="button" className="danger" onClick={() => deleteDashboardVersion(item.id)}>Elimina</button>
            </div>
          </article>)}
          {!dashboardVersions.length && <div className="dashboard-version-empty">
            <h3>Nessuna versione salvata</h3>
            <p>Crea uno snapshot prima di modifiche importanti, applicazione marketplace, template o riconfigurazioni AI.</p>
            <button type="button" onClick={() => saveDashboardVersion('Prima versione')}>Crea prima versione</button>
          </div>}
        </div>
      </section>
    </div>}


    {sharingOpen && <div className="widget-catalog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSharingOpen(false); }}>
      <section className="widget-catalog-modal dashboard-sharing-modal" role="dialog" aria-modal="true" aria-label="Condivisione dashboard">
        <header className="widget-catalog-header dashboard-sharing-header">
          <div>
            <span>Inteliora® Dashboard Collaboration</span>
            <h2>Condividi dashboard</h2>
            <p>Definisci visibilità, ruoli e livello di accesso della dashboard corrente. La configurazione è salvata nel workspace locale ed è predisposta per un backend RBAC enterprise.</p>
          </div>
          <button type="button" onClick={() => setSharingOpen(false)} aria-label="Chiudi">×</button>
        </header>

        <div className="dashboard-sharing-summary">
          <div>
            <span>Dashboard</span>
            <strong>{currentDashboard?.icon || '▦'} {currentDashboard?.name || 'Executive Dashboard'}</strong>
            <small>{currentDashboard?.category || 'Executive'} • {currentDashboard?.role || 'Utente dashboard'}</small>
          </div>
          <div>
            <span>Visibilità</span>
            <div className="dashboard-sharing-visibility">
              <button type="button" className={sharingConfig.visibility === 'private' ? 'active' : ''} onClick={() => setSharingVisibility('private')}>Privata</button>
              <button type="button" className={sharingConfig.visibility === 'workspace' ? 'active' : ''} onClick={() => setSharingVisibility('workspace')}>Workspace</button>
              <button type="button" className={sharingConfig.visibility === 'board' ? 'active' : ''} onClick={() => setSharingVisibility('board')}>Board pack</button>
            </div>
          </div>
          <div>
            <span>Ruoli attivi</span>
            <strong>{enabledShareRoles.length}</strong>
            <small>{enabledShareRoles.map(role => role.label).join(' • ') || 'Nessun ruolo abilitato'}</small>
          </div>
        </div>

        <div className="dashboard-sharing-grid">
          {DASHBOARD_SHARE_ROLES.map(role => {
            const config = sharingConfig.roles?.[role.id] || { enabled: false, permission: 'view' };
            return <article key={role.id} className={`dashboard-sharing-role-card ${config.enabled ? 'enabled' : ''}`}>
              <div>
                <h3>{role.label}</h3>
                <p>{role.description}</p>
              </div>
              <label className="dashboard-sharing-toggle">
                <input type="checkbox" checked={Boolean(config.enabled)} onChange={(event) => updateRolePermission(role.id, { enabled: event.target.checked })} />
                <span>{config.enabled ? 'Abilitato' : 'Disabilitato'}</span>
              </label>
              <select value={config.permission || 'view'} onChange={(event) => updateRolePermission(role.id, { permission: event.target.value })} disabled={!config.enabled}>
                <option value="view">Sola lettura</option>
                <option value="comment">Commento</option>
                <option value="edit">Modifica</option>
                <option value="admin">Amministratore</option>
              </select>
            </article>;
          })}
        </div>

        <footer className="dashboard-sharing-footer">
          <div>
            <strong>Audit locale</strong>
            <span>Ultimo aggiornamento: {new Date(sharingConfig.updatedAt || Date.now()).toLocaleString('it-IT')}</span>
          </div>
          <button type="button" onClick={() => { saveDashboardMetadata(); setSharingOpen(false); notify('Configurazione condivisione salvata.'); }}>Salva condivisione</button>
        </footer>
      </section>
    </div>}

    {templateOpen && <div className="widget-catalog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setTemplateOpen(false); }}>
      <section className="widget-catalog-modal dashboard-template-modal" role="dialog" aria-modal="true" aria-label="Template dashboard">
        <header className="widget-catalog-header">
          <div>
            <span>Inteliora® Dashboard Templates</span>
            <h2>Template dashboard</h2>
            <p>Applica una dashboard preconfigurata per ruolo. I widget vengono aggiunti al layout corrente e restano modificabili, rimovibili e ridimensionabili.</p>
          </div>
          <button type="button" onClick={() => setTemplateOpen(false)} aria-label="Chiudi">×</button>
        </header>
        <div className="dashboard-template-grid">
          {DASHBOARD_TEMPLATES.map(template => <article key={template.id} className="dashboard-template-card">
            <div className="dashboard-template-card-head"><span>{template.widgets.length} widget</span><strong>{template.audience}</strong></div>
            <h3>{template.name}</h3>
            <p>{template.description}</p>
            <div className="dashboard-template-widget-list">
              {template.widgets.map(widgetId => {
                const widget = findWidgetById(widgetId);
                return widget ? <span key={widgetId}>{widget.title}</span> : null;
              })}
            </div>
            <button type="button" onClick={() => applyTemplate(template)}>Applica template</button>
          </article>)}
        </div>
      </section>
    </div>}

    {aiBuilderOpen && <div className="widget-catalog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAiBuilderOpen(false); }}>
      <section className="widget-catalog-modal dashboard-ai-builder-modal" role="dialog" aria-modal="true" aria-label="AI Dashboard Builder">
        <header className="widget-catalog-header dashboard-ai-builder-header">
          <div>
            <span>Inteliora® AI Dashboard Builder</span>
            <h2>Costruisci dashboard con AI</h2>
            <p>Descrivi obiettivo, ruolo e perimetro. Il builder seleziona widget, priorità e layout iniziale, poi potrai modificare tutto manualmente.</p>
          </div>
          <button type="button" onClick={() => setAiBuilderOpen(false)} aria-label="Chiudi">×</button>
        </header>
        <div className="dashboard-ai-builder-body">
          <section className="dashboard-ai-builder-form">
            <label>
              Ruolo principale
              <select value={aiRole} onChange={event => setAiRole(event.target.value)}>
                {Object.keys(AI_ROLE_SUGGESTIONS).map(role => <option key={role} value={role}>{role}</option>)}
              </select>
            </label>
            <label>
              Obiettivo dashboard
              <textarea value={aiPrompt} onChange={event => setAiPrompt(event.target.value)} rows="7" placeholder="Esempio: voglio monitorare rischio clienti, scaduto, fidi, DSO e azioni prioritarie per il comitato credito." />
            </label>
            <div className="dashboard-ai-prompt-chips">
              {[
                'Dashboard rischio clienti automotive',
                'Dashboard CFO cash flow e bancabilità',
                'Dashboard commerciale cross-selling e territorio',
                'Dashboard procurement ESG e fornitori critici'
              ].map(example => <button key={example} type="button" onClick={() => setAiPrompt(example)}>{example}</button>)}
            </div>
            <button type="button" className="dashboard-ai-generate" onClick={applyAiDashboard}>Genera dashboard</button>
          </section>
          <aside className="dashboard-ai-builder-preview">
            <div className="dashboard-ai-preview-title">
              <span>Preview AI</span>
              <strong>{buildAiWidgetPlan().length} widget suggeriti</strong>
            </div>
            <div className="dashboard-ai-widget-plan">
              {buildAiWidgetPlan().map((widgetId, index) => {
                const widget = findWidgetById(widgetId);
                return widget ? <article key={widgetId}>
                  <b>{index + 1}</b>
                  <div>
                    <h3>{widget.icon} {widget.title}</h3>
                    <p>{widget.description}</p>
                    <small>{widget.users}</small>
                  </div>
                  <em>{widget.defaultSize || 'normal'}</em>
                </article> : null;
              })}
            </div>
          </aside>
        </div>
      </section>
    </div>}



    {marketplaceOpen && <div className="widget-catalog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setMarketplaceOpen(false); }}>
      <section className="widget-catalog-modal dashboard-marketplace-modal" role="dialog" aria-modal="true" aria-label="Dashboard Marketplace">
        <header className="widget-catalog-header dashboard-marketplace-header">
          <div>
            <span>Inteliora® Dashboard Marketplace</span>
            <h2>Marketplace dashboard</h2>
            <p>Scegli una dashboard enterprise preconfigurata. L'applicazione sostituisce il layout corrente della pagina con un pacchetto coerente di widget, già ordinati e ridimensionabili.</p>
          </div>
          <button type="button" onClick={() => setMarketplaceOpen(false)} aria-label="Chiudi">×</button>
        </header>
        <div className="dashboard-marketplace-tabs">
          {marketplaceCategories.map(item => <button key={item} type="button" className={item === marketplaceCategory ? 'active' : ''} onClick={() => setMarketplaceCategory(item)}>{item}</button>)}
        </div>
        <div className="dashboard-marketplace-grid">
          {visibleMarketplace.map(item => <article key={item.id} className="dashboard-marketplace-card">
            <div className="dashboard-marketplace-card-top">
              <span>{item.category}</span>
              <strong>{item.level}</strong>
            </div>
            <h3>{item.name}</h3>
            <p>{item.description}</p>
            <div className="dashboard-marketplace-segment">Utilizzatori: <b>{item.segment}</b></div>
            <div className="dashboard-marketplace-outcomes">
              {item.outcomes.map(outcome => <span key={outcome}>{outcome}</span>)}
            </div>
            <div className="dashboard-marketplace-widget-preview">
              {item.widgets.map(widgetId => {
                const widget = findWidgetById(widgetId);
                return widget ? <em key={widgetId}>{widget.icon} {widget.title}</em> : null;
              })}
            </div>
            <button type="button" onClick={() => applyMarketplaceDashboard(item)}>Usa questa dashboard</button>
          </article>)}
        </div>
      </section>
    </div>}

    {catalogOpen && <div className="widget-catalog-backdrop widget-catalog-backdrop-right" onMouseDown={(event) => { if (event.target === event.currentTarget) setCatalogOpen(false); }}>
      <section className="widget-catalog-modal widget-catalog-modal-list" role="dialog" aria-modal="true" aria-label="Aggiungi widget">
        <header className="widget-catalog-header widget-catalog-header-simple">
          <div>
            <h2>Aggiungi widget</h2>
            <p>Catalogo operativo dei widget Inteliora®: scegli il componente, verifica cosa fa e per quale ruolo aziendale è consigliato.</p>
          </div>
          <button type="button" onClick={() => setCatalogOpen(false)} aria-label="Chiudi">×</button>
        </header>
        <div className="widget-catalog-searchbar">
          <label>
            <span>Cerca widget</span>
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cerca per nome, funzione, ruolo o dato..." autoFocus />
          </label>
          <strong>{visibleCatalog.length} widget</strong>
        </div>
        <div className="widget-category-tabs widget-category-tabs-list">
          {categories.map(item => <button key={item} className={item === category ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        <div className="widget-catalog-list">
          {visibleCatalog.map(item => <article key={`${item.category}-${item.id}`} className="widget-catalog-row">
            <div className="widget-row-preview" aria-hidden="true">
              <span>{item.icon}</span>
              <em>{item.category}</em>
            </div>
            <div className="widget-row-content">
              <div className="widget-row-titleline">
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
                <span className="widget-card-badge">{item.badge}</span>
              </div>
              <div className="widget-row-details">
                <div><b>Chi lo utilizza</b><span>{item.users}</span></div>
                <div><b>Dati utilizzati</b><span>{item.data}</span></div>
                <div><b>Perché inserirlo</b><span>{item.benefit}</span></div>
              </div>
            </div>
            <button type="button" className="widget-row-insert" onClick={() => addWidget(item)}>+ Inserisci</button>
          </article>)}
          {!visibleCatalog.length && <div className="widget-catalog-empty">Nessun widget trovato per i filtri selezionati.</div>}
        </div>
      </section>
    </div>}
  </>;
}
