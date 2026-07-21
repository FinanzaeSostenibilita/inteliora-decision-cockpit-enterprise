export function EnterpriseWidgetPalette({ state }) {
  return (
    <aside className="enterprise-designer-palette">
      <div className="enterprise-designer-panel-header">
        <span>Widget Palette</span>
        <small>{state.palette.category}</small>
      </div>

      <div className="enterprise-designer-palette__list">
        <div className="enterprise-designer-palette__item">KPI Widget</div>
        <div className="enterprise-designer-palette__item">Table Widget</div>
        <div className="enterprise-designer-palette__item">Chart Widget</div>
        <div className="enterprise-designer-palette__item">Insight Widget</div>
        <div className="enterprise-designer-palette__item">Alert Widget</div>
        <div className="enterprise-designer-palette__item">Matrix Widget</div>
        <div className="enterprise-designer-palette__item">Timeline Widget</div>
        <div className="enterprise-designer-palette__item">Gauge Widget</div>
      </div>
    </aside>
  );
}