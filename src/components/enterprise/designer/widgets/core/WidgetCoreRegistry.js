import KPIWidget from './KPIWidget';
import ChartWidget from './ChartWidget';
import TableWidget from './TableWidget';
import FormWidget from './FormWidget';
import FilterWidget from './FilterWidget';
import CardWidget from './CardWidget';
import TextWidget from './TextWidget';
import ImageWidget from './ImageWidget';
import VideoWidget from './VideoWidget';
import MapWidget from './MapWidget';

export const WIDGET_TYPES = Object.freeze({
  KPI: 'kpi',
  CHART: 'chart',
  TABLE: 'table',
  FORM: 'form',
  FILTER: 'filter',
  CARD: 'card',
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  MAP: 'map',
});

const createWidgetDefinition = ({
  type,
  name,
  label,
  description,
  category,
  component,
  surfaces,
  capabilities,
  defaultSize,
  minSize,
  defaultProps = {},
  dataRequirements = {},
  aiContext = {},
}) =>
  Object.freeze({
    type,
    name,
    label,
    description,
    category,
    component,
    metadata: Object.freeze({
      surfaces: Object.freeze(surfaces),
      capabilities: Object.freeze(capabilities),
      defaultSize: Object.freeze(defaultSize),
      minSize: Object.freeze(minSize),
      defaultProps: Object.freeze(defaultProps),
      dataRequirements: Object.freeze(dataRequirements),
      aiContext: Object.freeze(aiContext),
    }),
  });

const WidgetDefinitions = Object.freeze({
  [WIDGET_TYPES.KPI]: createWidgetDefinition({
    type: WIDGET_TYPES.KPI,
    name: 'KPIWidget',
    label: 'KPI Widget',
    description: 'Enterprise KPI indicator for numeric, financial, operational and scoring metrics.',
    category: 'analytics',
    component: KPIWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template', 'ai-insight'],
    capabilities: ['metric', 'trend', 'threshold', 'comparison', 'status'],
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 1 },
    dataRequirements: { acceptsDataset: true, acceptsMetric: true },
    aiContext: { semanticRole: 'metric-summary', priority: 'high' },
  }),

  [WIDGET_TYPES.CHART]: createWidgetDefinition({
    type: WIDGET_TYPES.CHART,
    name: 'ChartWidget',
    label: 'Chart Widget',
    description: 'Enterprise chart visualization for structured datasets and analytical dashboards.',
    category: 'analytics',
    component: ChartWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template', 'ai-insight'],
    capabilities: ['visualization', 'series', 'aggregation', 'comparison', 'trend'],
    defaultSize: { w: 6, h: 4 },
    minSize: { w: 3, h: 2 },
    dataRequirements: { acceptsDataset: true, acceptsSeries: true },
    aiContext: { semanticRole: 'data-visualization', priority: 'high' },
  }),

  [WIDGET_TYPES.TABLE]: createWidgetDefinition({
    type: WIDGET_TYPES.TABLE,
    name: 'TableWidget',
    label: 'Table Widget',
    description: 'Enterprise table component for records, lists, datasets and operational drill-downs.',
    category: 'data',
    component: TableWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template', 'ai-insight'],
    capabilities: ['rows', 'columns', 'sorting', 'filtering', 'pagination'],
    defaultSize: { w: 8, h: 5 },
    minSize: { w: 4, h: 3 },
    dataRequirements: { acceptsDataset: true, acceptsRecords: true },
    aiContext: { semanticRole: 'structured-data', priority: 'high' },
  }),

  [WIDGET_TYPES.FORM]: createWidgetDefinition({
    type: WIDGET_TYPES.FORM,
    name: 'FormWidget',
    label: 'Form Widget',
    description: 'Enterprise form component for user input, workflow initiation and structured submissions.',
    category: 'interaction',
    component: FormWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template'],
    capabilities: ['input', 'validation', 'submission', 'workflow-trigger'],
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 3, h: 3 },
    dataRequirements: { acceptsSchema: true },
    aiContext: { semanticRole: 'user-input', priority: 'medium' },
  }),

  [WIDGET_TYPES.FILTER]: createWidgetDefinition({
    type: WIDGET_TYPES.FILTER,
    name: 'FilterWidget',
    label: 'Filter Widget',
    description: 'Enterprise filtering component for dashboard segmentation and contextual data control.',
    category: 'control',
    component: FilterWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template'],
    capabilities: ['filtering', 'selection', 'state-sync', 'dashboard-control'],
    defaultSize: { w: 4, h: 2 },
    minSize: { w: 2, h: 1 },
    dataRequirements: { acceptsOptions: true },
    aiContext: { semanticRole: 'context-control', priority: 'medium' },
  }),

  [WIDGET_TYPES.CARD]: createWidgetDefinition({
    type: WIDGET_TYPES.CARD,
    name: 'CardWidget',
    label: 'Card Widget',
    description: 'Enterprise card component for compact information blocks and contextual summaries.',
    category: 'content',
    component: CardWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template', 'ai-insight'],
    capabilities: ['summary', 'content-block', 'status', 'action'],
    defaultSize: { w: 4, h: 3 },
    minSize: { w: 2, h: 2 },
    dataRequirements: { acceptsContent: true },
    aiContext: { semanticRole: 'summary-card', priority: 'medium' },
  }),

  [WIDGET_TYPES.TEXT]: createWidgetDefinition({
    type: WIDGET_TYPES.TEXT,
    name: 'TextWidget',
    label: 'Text Widget',
    description: 'Enterprise text component for notes, descriptions, annotations and dashboard narratives.',
    category: 'content',
    component: TextWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template', 'ai-insight'],
    capabilities: ['text', 'rich-content', 'annotation', 'narrative'],
    defaultSize: { w: 4, h: 2 },
    minSize: { w: 2, h: 1 },
    dataRequirements: { acceptsContent: true },
    aiContext: { semanticRole: 'narrative-text', priority: 'medium' },
  }),

  [WIDGET_TYPES.IMAGE]: createWidgetDefinition({
    type: WIDGET_TYPES.IMAGE,
    name: 'ImageWidget',
    label: 'Image Widget',
    description: 'Enterprise image component for visual assets, diagrams, logos and contextual media.',
    category: 'media',
    component: ImageWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template'],
    capabilities: ['image', 'media', 'asset', 'visual-context'],
    defaultSize: { w: 5, h: 4 },
    minSize: { w: 2, h: 2 },
    dataRequirements: { acceptsAsset: true },
    aiContext: { semanticRole: 'visual-asset', priority: 'low' },
  }),

  [WIDGET_TYPES.VIDEO]: createWidgetDefinition({
    type: WIDGET_TYPES.VIDEO,
    name: 'VideoWidget',
    label: 'Video Widget',
    description: 'Enterprise video component for embedded media, explanations and presentation content.',
    category: 'media',
    component: VideoWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template'],
    capabilities: ['video', 'embed', 'media-playback'],
    defaultSize: { w: 6, h: 4 },
    minSize: { w: 3, h: 2 },
    dataRequirements: { acceptsAsset: true, acceptsEmbed: true },
    aiContext: { semanticRole: 'video-content', priority: 'low' },
  }),

  [WIDGET_TYPES.MAP]: createWidgetDefinition({
    type: WIDGET_TYPES.MAP,
    name: 'MapWidget',
    label: 'Map Widget',
    description: 'Enterprise map component for geospatial analysis, territorial data and location intelligence.',
    category: 'geo',
    component: MapWidget,
    surfaces: ['designer', 'runtime', 'dashboard', 'template', 'ai-insight'],
    capabilities: ['map', 'geo-data', 'markers', 'territorial-analysis'],
    defaultSize: { w: 6, h: 5 },
    minSize: { w: 3, h: 3 },
    dataRequirements: { acceptsGeoData: true, acceptsDataset: true },
    aiContext: { semanticRole: 'geo-intelligence', priority: 'medium' },
  }),
});

const WidgetCoreRegistry = Object.freeze({
  getAll() {
    return Object.values(WidgetDefinitions);
  },

  getMap() {
    return WidgetDefinitions;
  },

  getTypes() {
    return Object.keys(WidgetDefinitions);
  },

  get(type) {
    return WidgetDefinitions[type] || null;
  },

  has(type) {
    return Boolean(WidgetDefinitions[type]);
  },

  getComponent(type) {
    return WidgetDefinitions[type]?.component || null;
  },

  getMetadata(type) {
    return WidgetDefinitions[type]?.metadata || null;
  },

  getByCategory(category) {
    return Object.values(WidgetDefinitions).filter(
      widget => widget.category === category
    );
  },

  getBySurface(surface) {
    return Object.values(WidgetDefinitions).filter(widget =>
      widget.metadata.surfaces.includes(surface)
    );
  },

  getByCapability(capability) {
    return Object.values(WidgetDefinitions).filter(widget =>
      widget.metadata.capabilities.includes(capability)
    );
  },

  resolve(type) {
    const widget = WidgetDefinitions[type];

    if (!widget) {
      throw new Error(`Widget type "${type}" is not registered in WidgetCoreRegistry.`);
    }

    return widget;
  },

  resolveComponent(type) {
    const widget = this.resolve(type);
    return widget.component;
  },
});

export { WidgetDefinitions };
export default WidgetCoreRegistry;