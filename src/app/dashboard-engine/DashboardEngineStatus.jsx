import { memo } from 'react';
import { DASHBOARD_ENGINE_VERSION, getGridMetrics } from './LayoutStore';

function DashboardEngineStatus({ grid = [], editMode = false }) {
  const metrics = getGridMetrics(grid);
  return (
    <span className={`dashboard-grid-status dashboard-grid-status-v3 ${editMode ? 'active' : ''}`} title="Dashboard Engine v3">
      Engine v3 · {metrics.widgets} widget · densità {metrics.density}%
    </span>
  );
}

export { DASHBOARD_ENGINE_VERSION };
export default memo(DashboardEngineStatus);
