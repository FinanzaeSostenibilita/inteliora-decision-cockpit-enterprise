export function EnterprisePropertyInspector({ state }) {
  const selectedCount = state.selection.selectedWidgetIds.length;

  return (
    <aside className="enterprise-designer-inspector">
      <div className="enterprise-designer-panel-header">
        <span>Property Inspector</span>
        <small>{selectedCount} selected</small>
      </div>

      <div className="enterprise-designer-inspector__content">
        {selectedCount === 0 ? (
          <p>No widget selected.</p>
        ) : (
          <p>Widget properties will appear here.</p>
        )}
      </div>
    </aside>
  );
}