import React from "react";
import "./EnterpriseSelectionRenderer.css";

export default function EnterpriseSelectionRenderer({
    selected = false,
    active = false,
    focused = false,
    editMode = false,
    children
}) {

    const classes = [
        "enterprise-selection-renderer",
        selected ? "selected" : "",
        active ? "active" : "",
        focused ? "focused" : "",
        editMode ? "edit-mode" : ""
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={classes}>

            {children}

            {editMode && selected && (
                <>
                    <span className="resize-handle tl" />
                    <span className="resize-handle tr" />
                    <span className="resize-handle bl" />
                    <span className="resize-handle br" />
                </>
            )}

        </div>
    );
}