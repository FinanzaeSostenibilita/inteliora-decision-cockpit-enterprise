import { useMemo } from "react";

import {
    enterpriseWidgetLifecycleManager,
    enterpriseWidgetEvents,
    enterpriseRefreshEngine,
    enterpriseStateRegistry,
    useEnterpriseWidgetContext
} from "./index";

/**
 * Inteliora® Enterprise Runtime
 *
 * Hook unificato del Runtime Enterprise.
 * Espone tutti i servizi del Runtime tramite una singola API.
 */

export default function useEnterpriseWidgetRuntime() {

    const context = useEnterpriseWidgetContext();

    return useMemo(() => ({

        lifecycle: enterpriseWidgetLifecycleManager,

        events: enterpriseWidgetEvents,

        refresh: enterpriseRefreshEngine,

        stateRegistry: enterpriseStateRegistry,

        context

    }), [context]);

}