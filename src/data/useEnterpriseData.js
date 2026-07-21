import {
  getExecutiveAdapterData,
  getCustomerAdapterData,
  getRiskAdapterData,
  getScorecardAdapterData,
  getDigitalTwinAdapterData,
  getAiAdvisorAdapterData,
} from "./adapters";

const safeCall = (callback, fallback) => {
  try {
    return callback();
  } catch (error) {
    console.error("[Inteliora Enterprise Data Error]", error);
    return fallback;
  }
};

const emptyModule = (moduleName) => ({
  meta: {
    module: moduleName,
    source: "fallback",
    generatedAt: new Date().toISOString(),
    records: 0,
  },
  kpis: {},
  aiInsights: [],
  suggestedActions: [],
});

export const getEnterpriseData = () => ({
  executive: safeCall(
    getExecutiveAdapterData,
    emptyModule("Executive Cockpit")
  ),
  customer: safeCall(
    getCustomerAdapterData,
    emptyModule("Customer Intelligence")
  ),
  risk: safeCall(
    getRiskAdapterData,
    emptyModule("Risk Intelligence")
  ),
  scorecard: safeCall(
    getScorecardAdapterData,
    emptyModule("Scorecard 360")
  ),
  digitalTwin: safeCall(
    getDigitalTwinAdapterData,
    emptyModule("Company Digital Twin")
  ),
  aiAdvisor: safeCall(
    getAiAdvisorAdapterData,
    emptyModule("AI Advisor")
  ),
});

export const getExecutiveData = () =>
  safeCall(getExecutiveAdapterData, emptyModule("Executive Cockpit"));

export const getCustomerData = () =>
  safeCall(getCustomerAdapterData, emptyModule("Customer Intelligence"));

export const getRiskData = () =>
  safeCall(getRiskAdapterData, emptyModule("Risk Intelligence"));

export const getScorecardData = () =>
  safeCall(getScorecardAdapterData, emptyModule("Scorecard 360"));

export const getDigitalTwinData = () =>
  safeCall(getDigitalTwinAdapterData, emptyModule("Company Digital Twin"));

export const getAiAdvisorData = () =>
  safeCall(getAiAdvisorAdapterData, emptyModule("AI Advisor"));

export default getEnterpriseData;