import { clearSelection } from "./EnterpriseDesignerActions";

export function EnterpriseDesignerCanvas({ state, setState }) {
  const handleCanvasClick = () => {
    setState((current) => clearSelection(current));
  };

  return (
    <main className="enterprise-designer-canvas-wrap">
      <div
        className={[
          "enterprise-designer-canvas",
          state.grid.enabled ? "enterprise-designer-canvas--grid" : "",
        ].join(" ")}
        style={{
          width: state.canvas.width,
          minHeight: state.canvas.height,
          transform: `scale(${state.canvas.zoom})`,
        }}
        onClick={handleCanvasClick}
      >
        <div className="enterprise-designer-canvas__empty">
          <strong>Enterprise Designer Canvas</strong>
          <span>Layout editing framework ready</span>
        </div>
      </div>
    </main>
  );
}