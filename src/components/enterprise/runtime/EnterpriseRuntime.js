import enterpriseWidgetLifecycleManager from "./EnterpriseWidgetLifecycleManager";
import enterpriseWidgetEvents from "./EnterpriseWidgetEvents";
import enterpriseRefreshEngine from "./EnterpriseRefreshEngine";
import enterpriseStateRegistry from "./EnterpriseStateRegistry";

const EnterpriseRuntime = Object.freeze({

    lifecycle: enterpriseWidgetLifecycleManager,

    events: enterpriseWidgetEvents,

    refresh: enterpriseRefreshEngine,

    state: enterpriseStateRegistry

});

export default EnterpriseRuntime;