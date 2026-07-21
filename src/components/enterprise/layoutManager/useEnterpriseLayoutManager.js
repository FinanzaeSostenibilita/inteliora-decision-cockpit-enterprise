import { useCallback, useMemo, useState } from "react";
import EnterpriseLayoutController from "./EnterpriseLayoutController";

export const useEnterpriseLayoutManager = ({
  scope = "default",
  defaultLayout = [],
} = {}) => {
  const controller = useMemo(
    () =>
      new EnterpriseLayoutController({
        scope,
        defaultLayout,
      }),
    [scope, defaultLayout]
  );

  const [layout, setLayoutState] = useState(() => controller.getLayout());

  const setLayout = useCallback(
    (nextLayout = []) => {
      const updatedLayout = controller.setLayout(nextLayout);
      setLayoutState(updatedLayout);
      return updatedLayout;
    },
    [controller]
  );

  const updateItem = useCallback(
    (widgetId, updates = {}) => {
      const updatedLayout = controller.updateItem(widgetId, updates);
      setLayoutState(updatedLayout);
      return updatedLayout;
    },
    [controller]
  );

  const saveLayout = useCallback(() => {
    return controller.save();
  }, [controller]);

  const restoreLayout = useCallback(() => {
    const restoredLayout = controller.restore();
    setLayoutState(restoredLayout);
    return restoredLayout;
  }, [controller]);

  const resetLayout = useCallback(() => {
    const reset = controller.reset();
    setLayoutState(reset);
    return reset;
  }, [controller]);

  return {
    layout,
    setLayout,
    updateItem,
    saveLayout,
    restoreLayout,
    resetLayout,
  };
};

export default useEnterpriseLayoutManager;