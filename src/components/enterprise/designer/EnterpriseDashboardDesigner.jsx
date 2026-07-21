import { useMemo, useState } from "react";

import "./EnterpriseDesigner.css";

import { createEnterpriseDesignerInitialState } from "./EnterpriseDesignerState";

import { EnterpriseDesignerCanvas } from "./EnterpriseDesignerCanvas";
import { EnterpriseWidgetPalette } from "./EnterpriseWidgetPalette";
import { EnterprisePropertyInspector } from "./EnterprisePropertyInspector";
import { EnterpriseDesignerToolbar } from "./EnterpriseDesignerToolbar";

export default function EnterpriseDashboardDesigner({
  initialState,
  className = "",
}) {
  const initialDesignerState = useMemo(
    () => initialState || createEnterpriseDesignerInitialState(),
    [initialState]
  );

  const [designerState, setDesignerState] = useState(initialDesignerState);

  return (
    <div className={`enterprise-designer ${className}`}>
      <EnterpriseDesignerToolbar
        state={designerState}
        setState={setDesignerState}
      />

      <div className="enterprise-designer-body">
        <EnterpriseWidgetPalette
          state={designerState}
          setState={setDesignerState}
        />

        <EnterpriseDesignerCanvas
          state={designerState}
          setState={setDesignerState}
        />

        <EnterprisePropertyInspector
          state={designerState}
          setState={setDesignerState}
        />
      </div>
    </div>
  );
}