import {
  setActiveTool,
  setDesignerMode,
  setGridEnabled,
  setGuidelinesVisible,
  setZoom,
} from "./EnterpriseDesignerActions";

import {
  ENTERPRISE_DESIGNER_MODES,
  ENTERPRISE_DESIGNER_TOOLS,
} from "./EnterpriseDesignerConfig";

export function EnterpriseDesignerToolbar({ state, setState }) {
  const updateZoom = (direction) => {
    setState((current) => {
      const nextZoom =
        direction === "in"
          ? Math.min(current.canvas.zoom + 0.1, 1.5)
          : Math.max(current.canvas.zoom - 0.1, 0.5);

      return setZoom(current, Number(nextZoom.toFixed(2)));
    });
  };

  return (
    <div className="enterprise-designer-toolbar">
      <div className="enterprise-designer-toolbar__group">
        <button onClick={() => setState((s) => setDesignerMode(s, ENTERPRISE_DESIGNER_MODES.DESIGN))}>
          Design
        </button>
        <button onClick={() => setState((s) => setDesignerMode(s, ENTERPRISE_DESIGNER_MODES.PREVIEW))}>
          Preview
        </button>
      </div>

      <div className="enterprise-designer-toolbar__group">
        <button onClick={() => setState((s) => setActiveTool(s, ENTERPRISE_DESIGNER_TOOLS.SELECT))}>
          Select
        </button>
        <button onClick={() => setState((s) => setActiveTool(s, ENTERPRISE_DESIGNER_TOOLS.MOVE))}>
          Move
        </button>
      </div>

      <div className="enterprise-designer-toolbar__group">
        <button onClick={() => updateZoom("out")}>−</button>
        <span>{Math.round(state.canvas.zoom * 100)}%</span>
        <button onClick={() => updateZoom("in")}>+</button>
      </div>

      <div className="enterprise-designer-toolbar__group">
        <button onClick={() => setState((s) => setGridEnabled(s, !s.grid.enabled))}>
          Grid
        </button>
        <button onClick={() => setState((s) => setGuidelinesVisible(s, !s.guidelines.visible))}>
          Guides
        </button>
      </div>
    </div>
  );
}