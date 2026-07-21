import { useEffect, useMemo, useState } from "react";
import { EnterpriseWorkspaceInteractionManager } from "./EnterpriseWorkspaceInteractionManager";

export function useEnterpriseWorkspace(options = {}) {
    const manager = useMemo(
        () => new EnterpriseWorkspaceInteractionManager(options),
        []
    );

    const [workspace, setWorkspace] = useState(manager.getState());

    useEffect(() => {
        const unsubscribe = manager.subscribe(setWorkspace);

        setWorkspace(manager.getState());

        return unsubscribe;
    }, [manager]);

    return {
        manager,

        workspace,

        widgets: workspace.widgets,
        selectedWidgetIds: workspace.selectedWidgetIds,
        activeWidgetId: workspace.activeWidgetId,
        focusedWidgetId: workspace.focusedWidgetId,
        selectionBox: workspace.selectionBox,
        editMode: workspace.editMode,

        registerWidget: manager.registerWidget.bind(manager),
        unregisterWidget: manager.unregisterWidget.bind(manager),

        setEditMode: manager.setEditMode.bind(manager),
        toggleEditMode: manager.toggleEditMode.bind(manager),

        setActiveWidget: manager.setActiveWidget.bind(manager),
        focusWidget: manager.focusWidget.bind(manager),

        selectWidget: manager.selectWidget.bind(manager),
        deselectWidget: manager.deselectWidget.bind(manager),
        clearSelection: manager.clearSelection.bind(manager),
        selectAll: manager.selectAll.bind(manager),

        setSelectionBox: manager.setSelectionBox.bind(manager),
        clearSelectionBox: manager.clearSelectionBox.bind(manager),

        moveFocus: manager.moveFocus.bind(manager),
        handleKeyboardEvent: manager.handleKeyboardEvent.bind(manager),

        getState: manager.getState.bind(manager),
    };
}

export default useEnterpriseWorkspace;