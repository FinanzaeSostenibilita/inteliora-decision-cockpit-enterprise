/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * File:
 * src/components/enterprise/designer/engine/layout/templates/DashboardTemplateEngine.js
 *
 * Enterprise-grade dashboard template engine.
 */

export default class DashboardTemplateEngine {
  constructor(options = {}) {
    this.options = {
      defaultContainerWidth: 1440,
      defaultContainerHeight: 900,
      defaultGap: 24,
      defaultPadding: 24,
      minWidgetWidth: 160,
      minWidgetHeight: 120,
      ...options,
    };

    this.templates = new Map();
    this.registerDefaultTemplates();
  }

  registerDefaultTemplates() {
    this.registerTemplate('executive_overview', this.createExecutiveOverviewTemplate());
    this.registerTemplate('financial_dashboard', this.createFinancialDashboardTemplate());
    this.registerTemplate('sales_dashboard', this.createSalesDashboardTemplate());
    this.registerTemplate('risk_dashboard', this.createRiskDashboardTemplate());
    this.registerTemplate('operations_dashboard', this.createOperationsDashboardTemplate());
    this.registerTemplate('kpi_scorecard', this.createKpiScorecardTemplate());
    this.registerTemplate('analytical_grid', this.createAnalyticalGridTemplate());
    this.registerTemplate('monitoring_dashboard', this.createMonitoringDashboardTemplate());
  }

  registerTemplate(templateId, templateDefinition) {
    if (!templateId || typeof templateId !== 'string') {
      throw new Error('DashboardTemplateEngine: templateId non valido.');
    }

    if (!templateDefinition || typeof templateDefinition !== 'object') {
      throw new Error(`DashboardTemplateEngine: templateDefinition non valida per "${templateId}".`);
    }

    this.templates.set(templateId, {
      id: templateId,
      ...templateDefinition,
      registeredAt: new Date().toISOString(),
    });

    return this;
  }

  unregisterTemplate(templateId) {
    this.templates.delete(templateId);
    return this;
  }

  hasTemplate(templateId) {
    return this.templates.has(templateId);
  }

  getTemplate(templateId) {
    return this.templates.get(templateId) || null;
  }

  getAvailableTemplates() {
    return Array.from(this.templates.values()).map((template) => ({
      id: template.id,
      name: template.name,
      description: template.description,
      category: template.category,
      layoutType: template.layoutType,
      slots: template.slots?.length || 0,
    }));
  }

  applyTemplate(templateId, widgets = [], container = {}, options = {}) {
    const template = this.getTemplate(templateId);

    if (!template) {
      throw new Error(`DashboardTemplateEngine: template "${templateId}" non registrato.`);
    }

    const normalizedContainer = this.normalizeContainer(container);
    const normalizedWidgets = this.normalizeWidgets(widgets);
    const templateOptions = {
      preserveWidgetIds: true,
      allowOverflow: false,
      fillEmptySlots: false,
      ...options,
    };

    const slots = this.computeTemplateSlots(template, normalizedContainer);
    const assignedWidgets = this.assignWidgetsToSlots(normalizedWidgets, slots, template, templateOptions);

    return {
      templateId,
      templateName: template.name,
      layoutType: template.layoutType,
      container: normalizedContainer,
      widgets: assignedWidgets,
      slots,
      metadata: {
        generatedAt: new Date().toISOString(),
        widgetCount: assignedWidgets.length,
        slotCount: slots.length,
        emptySlots: Math.max(slots.length - assignedWidgets.length, 0),
      },
    };
  }

  previewTemplate(templateId, container = {}, options = {}) {
    const template = this.getTemplate(templateId);

    if (!template) {
      throw new Error(`DashboardTemplateEngine: template "${templateId}" non registrato.`);
    }

    const normalizedContainer = this.normalizeContainer(container);
    const slots = this.computeTemplateSlots(template, normalizedContainer);

    const previewWidgets = slots.map((slot, index) => ({
      id: `preview-${templateId}-${index + 1}`,
      type: slot.preferredType || 'widget',
      title: slot.label || `Widget ${index + 1}`,
      x: slot.x,
      y: slot.y,
      width: slot.width,
      height: slot.height,
      templateSlotId: slot.id,
      locked: Boolean(options.locked),
      preview: true,
    }));

    return {
      templateId,
      templateName: template.name,
      container: normalizedContainer,
      widgets: previewWidgets,
      slots,
    };
  }

  computeTemplateSlots(template, container) {
    const padding = template.padding ?? this.options.defaultPadding;
    const gap = template.gap ?? this.options.defaultGap;

    const availableWidth = Math.max(container.width - padding * 2, 1);
    const availableHeight = Math.max(container.height - padding * 2, 1);

    return template.slots.map((slot, index) => {
      const x = padding + this.resolveDimension(slot.x, availableWidth, gap);
      const y = padding + this.resolveDimension(slot.y, availableHeight, gap);
      const width = this.resolveDimension(slot.width, availableWidth, gap);
      const height = this.resolveDimension(slot.height, availableHeight, gap);

      return {
        id: slot.id || `slot-${index + 1}`,
        label: slot.label || `Slot ${index + 1}`,
        role: slot.role || 'content',
        preferredType: slot.preferredType || null,
        priority: slot.priority ?? index + 1,
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(Math.round(width), this.options.minWidgetWidth),
        height: Math.max(Math.round(height), this.options.minWidgetHeight),
        constraints: {
          resizable: slot.resizable !== false,
          movable: slot.movable !== false,
          required: Boolean(slot.required),
          ...slot.constraints,
        },
      };
    });
  }

  assignWidgetsToSlots(widgets, slots, template, options) {
    const sortedWidgets = [...widgets].sort((a, b) => {
      const aPriority = a.priority ?? 999;
      const bPriority = b.priority ?? 999;
      return aPriority - bPriority;
    });

    const sortedSlots = [...slots].sort((a, b) => a.priority - b.priority);
    const assigned = [];

    sortedSlots.forEach((slot, index) => {
      const widget = sortedWidgets[index];

      if (!widget && !options.fillEmptySlots) {
        return;
      }

      const sourceWidget = widget || this.createEmptyWidget(slot, template);

      assigned.push({
        ...sourceWidget,
        id: options.preserveWidgetIds && sourceWidget.id ? sourceWidget.id : `${template.id}-widget-${index + 1}`,
        x: slot.x,
        y: slot.y,
        width: slot.width,
        height: slot.height,
        templateSlotId: slot.id,
        templateRole: slot.role,
        constraints: {
          ...(sourceWidget.constraints || {}),
          ...(slot.constraints || {}),
        },
      });
    });

    if (!options.allowOverflow) {
      return assigned;
    }

    const overflowWidgets = sortedWidgets.slice(sortedSlots.length).map((widget, index) => ({
      ...widget,
      x: this.options.defaultPadding,
      y: template.overflowStartY || this.options.defaultPadding + index * (this.options.minWidgetHeight + this.options.defaultGap),
      width: widget.width || this.options.minWidgetWidth,
      height: widget.height || this.options.minWidgetHeight,
      templateOverflow: true,
    }));

    return [...assigned, ...overflowWidgets];
  }

  createEmptyWidget(slot, template) {
    return {
      id: `${template.id}-${slot.id}-empty`,
      type: slot.preferredType || 'placeholder',
      title: slot.label || 'Empty Widget',
      data: null,
      placeholder: true,
    };
  }

  normalizeContainer(container = {}) {
    return {
      id: container.id || 'dashboard-container',
      width: Number(container.width) || this.options.defaultContainerWidth,
      height: Number(container.height) || this.options.defaultContainerHeight,
      padding: Number(container.padding) || this.options.defaultPadding,
    };
  }

  normalizeWidgets(widgets = []) {
    if (!Array.isArray(widgets)) {
      return [];
    }

    return widgets.map((widget, index) => ({
      id: widget.id || `widget-${index + 1}`,
      type: widget.type || 'widget',
      title: widget.title || widget.name || `Widget ${index + 1}`,
      x: Number(widget.x) || 0,
      y: Number(widget.y) || 0,
      width: Number(widget.width) || this.options.minWidgetWidth,
      height: Number(widget.height) || this.options.minWidgetHeight,
      priority: widget.priority ?? index + 1,
      ...widget,
    }));
  }

  resolveDimension(value, base, gap = 0) {
    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'string') {
      if (value.endsWith('%')) {
        return (parseFloat(value) / 100) * base;
      }

      if (value.includes('gap')) {
        const numeric = parseFloat(value) || 0;
        return numeric * gap;
      }

      const parsed = parseFloat(value);
      if (!Number.isNaN(parsed)) {
        return parsed;
      }
    }

    return 0;
  }

  createExecutiveOverviewTemplate() {
    return {
      name: 'Executive Overview',
      description: 'Dashboard direzionale con KPI principali, grafici strategici e sezione insight.',
      category: 'executive',
      layoutType: 'strategic',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'kpi-1', label: 'KPI Primario', role: 'kpi', preferredType: 'kpi', x: '0%', y: '0%', width: '23.5%', height: 140, priority: 1 },
        { id: 'kpi-2', label: 'KPI Secondario', role: 'kpi', preferredType: 'kpi', x: '25.5%', y: '0%', width: '23.5%', height: 140, priority: 2 },
        { id: 'kpi-3', label: 'KPI Terziario', role: 'kpi', preferredType: 'kpi', x: '51%', y: '0%', width: '23.5%', height: 140, priority: 3 },
        { id: 'kpi-4', label: 'KPI Quaternario', role: 'kpi', preferredType: 'kpi', x: '76.5%', y: '0%', width: '23.5%', height: 140, priority: 4 },
        { id: 'main-chart', label: 'Grafico Principale', role: 'primary-chart', preferredType: 'chart', x: '0%', y: 164, width: '66%', height: 420, priority: 5 },
        { id: 'side-insights', label: 'Insight Direzionali', role: 'insights', preferredType: 'insight-list', x: '68%', y: 164, width: '32%', height: 420, priority: 6 },
        { id: 'bottom-table', label: 'Tabella Analitica', role: 'table', preferredType: 'table', x: '0%', y: 608, width: '100%', height: 240, priority: 7 },
      ],
    };
  }

  createFinancialDashboardTemplate() {
    return {
      name: 'Financial Dashboard',
      description: 'Dashboard finanziaria con KPI economico-patrimoniali, trend e dettaglio tabellare.',
      category: 'finance',
      layoutType: 'financial',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'revenue', label: 'Ricavi', role: 'kpi', preferredType: 'kpi', x: '0%', y: '0%', width: '32%', height: 140, priority: 1 },
        { id: 'ebitda', label: 'EBITDA', role: 'kpi', preferredType: 'kpi', x: '34%', y: '0%', width: '32%', height: 140, priority: 2 },
        { id: 'net-income', label: 'Utile Netto', role: 'kpi', preferredType: 'kpi', x: '68%', y: '0%', width: '32%', height: 140, priority: 3 },
        { id: 'trend-chart', label: 'Trend Economico', role: 'chart', preferredType: 'line-chart', x: '0%', y: 164, width: '58%', height: 360, priority: 4 },
        { id: 'ratio-chart', label: 'Indici Finanziari', role: 'chart', preferredType: 'bar-chart', x: '60%', y: 164, width: '40%', height: 360, priority: 5 },
        { id: 'financial-table', label: 'Dettaglio Bilancio', role: 'table', preferredType: 'table', x: '0%', y: 548, width: '100%', height: 300, priority: 6 },
      ],
    };
  }

  createSalesDashboardTemplate() {
    return {
      name: 'Sales Dashboard',
      description: 'Dashboard commerciale con pipeline, andamento vendite e segmentazione clienti.',
      category: 'sales',
      layoutType: 'commercial',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'sales-kpi', label: 'Vendite', role: 'kpi', preferredType: 'kpi', x: '0%', y: '0%', width: '24%', height: 140, priority: 1 },
        { id: 'pipeline-kpi', label: 'Pipeline', role: 'kpi', preferredType: 'kpi', x: '25.5%', y: '0%', width: '24%', height: 140, priority: 2 },
        { id: 'conversion-kpi', label: 'Conversione', role: 'kpi', preferredType: 'kpi', x: '51%', y: '0%', width: '24%', height: 140, priority: 3 },
        { id: 'customer-kpi', label: 'Clienti', role: 'kpi', preferredType: 'kpi', x: '76.5%', y: '0%', width: '23.5%', height: 140, priority: 4 },
        { id: 'sales-trend', label: 'Trend Vendite', role: 'chart', preferredType: 'line-chart', x: '0%', y: 164, width: '65%', height: 380, priority: 5 },
        { id: 'sales-funnel', label: 'Funnel Commerciale', role: 'chart', preferredType: 'funnel', x: '67%', y: 164, width: '33%', height: 380, priority: 6 },
        { id: 'customer-segments', label: 'Segmenti Clienti', role: 'chart', preferredType: 'pie-chart', x: '0%', y: 568, width: '40%', height: 280, priority: 7 },
        { id: 'top-opportunities', label: 'Opportunità', role: 'table', preferredType: 'table', x: '42%', y: 568, width: '58%', height: 280, priority: 8 },
      ],
    };
  }

  createRiskDashboardTemplate() {
    return {
      name: 'Risk Dashboard',
      description: 'Dashboard rischio con score, alert, distribuzioni e dettaglio esposizioni.',
      category: 'risk',
      layoutType: 'risk-control',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'risk-score', label: 'Risk Score', role: 'score', preferredType: 'scorecard', x: '0%', y: '0%', width: '32%', height: 180, priority: 1 },
        { id: 'alert-panel', label: 'Alert', role: 'alerts', preferredType: 'alert-list', x: '34%', y: '0%', width: '32%', height: 180, priority: 2 },
        { id: 'exposure-kpi', label: 'Esposizione', role: 'kpi', preferredType: 'kpi', x: '68%', y: '0%', width: '32%', height: 180, priority: 3 },
        { id: 'risk-distribution', label: 'Distribuzione Rischio', role: 'chart', preferredType: 'bar-chart', x: '0%', y: 204, width: '50%', height: 360, priority: 4 },
        { id: 'risk-map', label: 'Mappa Rischio', role: 'matrix', preferredType: 'heatmap', x: '52%', y: 204, width: '48%', height: 360, priority: 5 },
        { id: 'risk-table', label: 'Dettaglio Controparti', role: 'table', preferredType: 'table', x: '0%', y: 588, width: '100%', height: 260, priority: 6 },
      ],
    };
  }

  createOperationsDashboardTemplate() {
    return {
      name: 'Operations Dashboard',
      description: 'Dashboard operativa con monitoraggio processi, performance e anomalie.',
      category: 'operations',
      layoutType: 'operational',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'process-status', label: 'Stato Processi', role: 'status', preferredType: 'status-grid', x: '0%', y: '0%', width: '40%', height: 240, priority: 1 },
        { id: 'performance-chart', label: 'Performance Operativa', role: 'chart', preferredType: 'line-chart', x: '42%', y: '0%', width: '58%', height: 240, priority: 2 },
        { id: 'throughput', label: 'Throughput', role: 'kpi', preferredType: 'kpi', x: '0%', y: 264, width: '24%', height: 140, priority: 3 },
        { id: 'latency', label: 'Latenza', role: 'kpi', preferredType: 'kpi', x: '25.5%', y: 264, width: '24%', height: 140, priority: 4 },
        { id: 'errors', label: 'Errori', role: 'kpi', preferredType: 'kpi', x: '51%', y: 264, width: '24%', height: 140, priority: 5 },
        { id: 'sla', label: 'SLA', role: 'kpi', preferredType: 'kpi', x: '76.5%', y: 264, width: '23.5%', height: 140, priority: 6 },
        { id: 'operations-table', label: 'Log Operativo', role: 'table', preferredType: 'table', x: '0%', y: 428, width: '100%', height: 420, priority: 7 },
      ],
    };
  }

  createKpiScorecardTemplate() {
    return {
      name: 'KPI Scorecard',
      description: 'Template compatto per scorecard KPI multi-area.',
      category: 'kpi',
      layoutType: 'scorecard',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'score-1', label: 'Score 1', role: 'kpi', preferredType: 'scorecard', x: '0%', y: '0%', width: '32%', height: 180, priority: 1 },
        { id: 'score-2', label: 'Score 2', role: 'kpi', preferredType: 'scorecard', x: '34%', y: '0%', width: '32%', height: 180, priority: 2 },
        { id: 'score-3', label: 'Score 3', role: 'kpi', preferredType: 'scorecard', x: '68%', y: '0%', width: '32%', height: 180, priority: 3 },
        { id: 'score-4', label: 'Score 4', role: 'kpi', preferredType: 'scorecard', x: '0%', y: 204, width: '32%', height: 180, priority: 4 },
        { id: 'score-5', label: 'Score 5', role: 'kpi', preferredType: 'scorecard', x: '34%', y: 204, width: '32%', height: 180, priority: 5 },
        { id: 'score-6', label: 'Score 6', role: 'kpi', preferredType: 'scorecard', x: '68%', y: 204, width: '32%', height: 180, priority: 6 },
        { id: 'score-detail', label: 'Dettaglio Score', role: 'table', preferredType: 'table', x: '0%', y: 408, width: '100%', height: 440, priority: 7 },
      ],
    };
  }

  createAnalyticalGridTemplate() {
    return {
      name: 'Analytical Grid',
      description: 'Template analitico ad alta densità con grafici e tabella centrale.',
      category: 'analytics',
      layoutType: 'grid',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'left-chart-1', label: 'Analisi 1', role: 'chart', preferredType: 'chart', x: '0%', y: '0%', width: '32%', height: 260, priority: 1 },
        { id: 'center-chart-1', label: 'Analisi 2', role: 'chart', preferredType: 'chart', x: '34%', y: '0%', width: '32%', height: 260, priority: 2 },
        { id: 'right-chart-1', label: 'Analisi 3', role: 'chart', preferredType: 'chart', x: '68%', y: '0%', width: '32%', height: 260, priority: 3 },
        { id: 'main-grid', label: 'Griglia Analitica', role: 'table', preferredType: 'data-grid', x: '0%', y: 284, width: '100%', height: 360, priority: 4 },
        { id: 'bottom-chart-1', label: 'Approfondimento 1', role: 'chart', preferredType: 'chart', x: '0%', y: 668, width: '49%', height: 180, priority: 5 },
        { id: 'bottom-chart-2', label: 'Approfondimento 2', role: 'chart', preferredType: 'chart', x: '51%', y: 668, width: '49%', height: 180, priority: 6 },
      ],
    };
  }

  createMonitoringDashboardTemplate() {
    return {
      name: 'Monitoring Dashboard',
      description: 'Template per monitoraggio continuo con alert, timeline e stato operativo.',
      category: 'monitoring',
      layoutType: 'real-time',
      padding: 24,
      gap: 24,
      slots: [
        { id: 'status-header', label: 'Stato Generale', role: 'status', preferredType: 'status-banner', x: '0%', y: '0%', width: '100%', height: 120, priority: 1 },
        { id: 'live-chart', label: 'Monitoraggio Live', role: 'chart', preferredType: 'line-chart', x: '0%', y: 144, width: '64%', height: 360, priority: 2 },
        { id: 'alert-feed', label: 'Feed Alert', role: 'alerts', preferredType: 'alert-feed', x: '66%', y: 144, width: '34%', height: 360, priority: 3 },
        { id: 'timeline', label: 'Timeline Eventi', role: 'timeline', preferredType: 'timeline', x: '0%', y: 528, width: '45%', height: 320, priority: 4 },
        { id: 'monitoring-table', label: 'Dettaglio Monitoraggio', role: 'table', preferredType: 'table', x: '47%', y: 528, width: '53%', height: 320, priority: 5 },
      ],
    };
  }
}