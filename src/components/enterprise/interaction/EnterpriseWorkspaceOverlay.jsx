import React from "react";
import "./EnterpriseWorkspaceOverlay.css";

export default function EnterpriseWorkspaceOverlay({
    selectionBox,
    editMode = false,
    children
}) {
    return (
        <div
            className={
                editMode
                    ? "enterprise-workspace-overlay edit-mode"
                    : "enterprise-workspace-overlay"
            }
        >
            {children}

            {selectionBox && (
                <div
                    className="enterprise-selection-box"
                    style={{
                        left: selectionBox.x,
                        top: selectionBox.y,
                        width: selectionBox.width,
                        height: selectionBox.height
                    }}
                />
            )}
        </div>
    );
}