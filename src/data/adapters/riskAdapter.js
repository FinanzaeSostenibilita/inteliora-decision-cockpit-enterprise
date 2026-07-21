import * as companyRepository from "../core/companyRepository";
import * as companyFilters from "../services/companyFilters";
import * as companyAggregations from "../services/companyAggregations";

const safeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const safeArray = (value) => (Array.isArray(value) ? value : []);

const round = (value, decimals = 1) => {
  const multiplier = 10 ** decimals;
  return Math.round(safeNumber(value) * multiplier) / multiplier;
};

const sum = (items) => items.reduce((total, item) => total + safeNumber(item), 0);

const average = (items) => {
  const validItems = items.filter((item) => Number.isFinite(Number(item)));
  if (!validItems.length) return 0;
  return sum(validItems) / validItems.length;
};

const getRepositoryCompanies = () => {
  if (typeof companyRepository.getAllCompanies === "function") {
    return safeArray(companyRepository.getAllCompanies());
  }

  if (typeof companyRepository.getCompanies === "function") {
    return safeArray(companyRepository.getCompanies());
  }

  if (Array.isArray(companyRepository.companies)) {
    return companyRepository.companies;
  }

  return [];
};

const getCompanyName = (company) =>
  company?.name ??
  company?.ragioneSociale ??
  company?.companyName ??
  company?.denominazione ??
  "Azienda demo";

const getCompanySector = (company) =>
  company?.sector ??
  company?.industry ??
  company?.atecoDescription ??
  company?.anagrafica?.settore ??
  "Non classificato";

const getCompanyRisk = (company) =>
  safeNumber(
    company?.riskScore ??
      company?.risk?.score ??
      company?.risk?.value ??
      company?.scorecard?.riskScore,
    0
  );

const getCompanyExposure = (company) =>
  safeNumber(
    company?.exposure ??
      company?.risk?.exposure ??
      company?.financials?.exposure ??
      company?.credit?.exposure
  );

const getEstimatedLoss = (company) =>
  safeNumber(
    company?.estimatedLoss ??
      company?.risk?.estimatedLoss ??
      company?.credit?.estimatedLoss,
    getCompanyExposure(company) * (getCompanyRisk(company) / 100) * 0.35
  );

const getProbability = (company) =>
  safeNumber(
    company?.probability ??
      company?.risk?.probability ??
      company?.risk?.pd,
    Math.min(100, getCompanyRisk(company))
  );

const getImpact = (company) =>
  safeNumber(
    company?.impact ??
      company?.risk?.impact,
    Math.min(100, getCompanyExposure(company) > 0 ? getCompanyExposure(company) / 100000 : getCompanyRisk(company))
  );

const getRiskType = (company) =>
  company?.riskType ??
  company?.risk?.type ??
  company?.risk?.category ??
  "Credito";

const getRiskStatus = (company) => {
  const explicitStatus =
    company?.riskStatus ??
    company?.risk?.status ??
    company?.status;

  if (explicitStatus) return explicitStatus;

  const risk = getCompanyRisk(company);

  if (risk >= 75) return "Critico";
  if (risk >= 55) return "Alto";
  if (risk >= 35) return "Medio";
  return "Basso";
};

const getSeverity = (company) => {
  const explicitSeverity =
    company?.severity ??
    company?.risk?.severity;

  if (explicitSeverity) return explicitSeverity;

  const risk = getCompanyRisk(company);

  if (risk >= 75) return "critical";
  if (risk >= 55) return "high";
  if (risk >= 35) return "medium";
  return "low";
};

const getCompanyAlerts = (company) => {
  const alerts =
    company?.alerts ??
    company?.risk?.alerts ??
    company?.earlyWarnings ??
    company?.events;

  return safeArray(alerts);
};

const getNegativeEvents = (company) => {
  const events =
    company?.negativeEvents ??
    company?.risk?.negativeEvents ??
    company?.events ??
    company?.pregiudizievoli;

  return safeArray(events);
};

const buildKpis = (companies) => {
  const risks = companies.map(getCompanyRisk).filter((value) => value > 0);
  const exposures = companies.map(getCompanyExposure);
  const losses = companies.map(getEstimatedLoss);
  const alerts = companies.flatMap(getCompanyAlerts);
  const negativeEvents = companies.flatMap(getNegativeEvents);

  const criticalRisks = companies.filter((company) => getCompanyRisk(company) >= 75).length;
  const highRisks = companies.filter((company) => getCompanyRisk(company) >= 55).length;

  return {
    monitoredCompanies: companies.length,
    averageRisk: round(average(risks), 1),
    criticalRisks,
    highRisks,
    totalExposure: sum(exposures),
    estimatedLoss: round(sum(losses), 0),
    reportedEvents: negativeEvents.length,
    alerts: alerts.length,
    riskCoverage: companies.length > 0 ? 100 : 0,
  };
};

const buildRiskTable = (companies) =>
  companies
    .map((company) => ({
      id: company.id,
      name: getCompanyName(company),
      sector: getCompanySector(company),
      risk: getCompanyRisk(company),
      probability: getProbability(company),
      impact: getImpact(company),
      exposure: getCompanyExposure(company),
      estimatedLoss: round(getEstimatedLoss(company), 0),
      type: getRiskType(company),
      status: getRiskStatus(company),
      severity: getSeverity(company),
      alerts: getCompanyAlerts(company).length,
      negativeEvents: getNegativeEvents(company).length,
    }))
    .sort((a, b) => b.risk - a.risk);

const buildHeatMap = (companies) =>
  companies.map((company) => ({
    id: company.id,
    name: getCompanyName(company),
    x: Math.max(1, Math.min(5, Math.ceil(getProbability(company) / 20))),
    y: Math.max(1, Math.min(5, Math.ceil(getImpact(company) / 20))),
    probability: getProbability(company),
    impact: getImpact(company),
    value: getCompanyRisk(company),
    exposure: getCompanyExposure(company),
    severity: getSeverity(company),
  }));

const buildRiskByType = (companies) => {
  const typeMap = new Map();

  companies.forEach((company) => {
    const type = getRiskType(company);
    const current = typeMap.get(type) ?? {
      label: type,
      value: 0,
      exposure: 0,
      estimatedLoss: 0,
    };

    typeMap.set(type, {
      label: type,
      value: current.value + 1,
      exposure: current.exposure + getCompanyExposure(company),
      estimatedLoss: current.estimatedLoss + getEstimatedLoss(company),
    });
  });

  return Array.from(typeMap.values()).sort((a, b) => b.exposure - a.exposure);
};

const buildRiskBySeverity = (companies) => {
  const severityMap = new Map();

  companies.forEach((company) => {
    const severity = getSeverity(company);
    severityMap.set(severity, safeNumber(severityMap.get(severity)) + 1);
  });

  return Array.from(severityMap.entries()).map(([label, value]) => ({
    label,
    value,
  }));
};

const buildTopExposures = (companies) =>
  [...companies]
    .sort((a, b) => getCompanyExposure(b) - getCompanyExposure(a))
    .slice(0, 10)
    .map((company) => ({
      id: company.id,
      name: getCompanyName(company),
      sector: getCompanySector(company),
      exposure: getCompanyExposure(company),
      risk: getCompanyRisk(company),
      estimatedLoss: round(getEstimatedLoss(company), 0),
      status: getRiskStatus(company),
    }));

const buildCriticalAlerts = (companies) =>
  companies
    .flatMap((company) =>
      getCompanyAlerts(company).map((alert, index) => ({
        id: `${company.id ?? getCompanyName(company)}-${index}`,
        companyId: company.id,
        companyName: getCompanyName(company),
        title: alert?.title ?? alert?.label ?? "Alert rischio",
        description: alert?.description ?? alert?.message ?? "Evento da verificare",
        severity: alert?.severity ?? alert?.level ?? getSeverity(company),
        type: alert?.type ?? getRiskType(company),
        date: alert?.date ?? null,
        risk: getCompanyRisk(company),
      }))
    )
    .sort((a, b) => safeNumber(b.risk) - safeNumber(a.risk))
    .slice(0, 12);

const buildTrend = (companies) => {
  const firstCompanyWithTrend = companies.find(
    (company) =>
      Array.isArray(company?.riskTrend12m) ||
      Array.isArray(company?.trends?.risk) ||
      Array.isArray(company?.risk?.trend12m)
  );

  const sourceTrend =
    firstCompanyWithTrend?.riskTrend12m ??
    firstCompanyWithTrend?.trends?.risk ??
    firstCompanyWithTrend?.risk?.trend12m;

  if (Array.isArray(sourceTrend) && sourceTrend.length > 0) {
    return sourceTrend.map((item, index) => ({
      label: item?.label ?? item?.month ?? `M${index + 1}`,
      risk: safeNumber(item?.risk ?? item?.value),
      exposure: safeNumber(item?.exposure),
      alerts: safeNumber(item?.alerts),
    }));
  }

  const avgRisk = average(companies.map(getCompanyRisk).filter((value) => value > 0));
  const totalExposure = sum(companies.map(getCompanyExposure));
  const totalAlerts = companies.flatMap(getCompanyAlerts).length;

  return ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"].map(
    (month, index) => ({
      label: month,
      risk: round(avgRisk + Math.sin(index / 2) * 2.4, 1),
      exposure: round(totalExposure * (0.84 + index * 0.016), 0),
      alerts: Math.max(0, Math.round(totalAlerts * (0.65 + index * 0.035))),
    })
  );
};

const buildScenario = (kpis) => ({
  title: "Scenario macro simulato",
  description:
    "Stress test demo su incremento tassi, pressione liquidità e deterioramento tempi di pagamento.",
  assumptions: [
    "Aumento rischio medio +5 punti",
    "Incremento esposizione deteriorata +8%",
    "Riduzione marginalità operativa -3%",
  ],
  estimatedImpact: {
    stressedRisk: round(kpis.averageRisk + 5, 1),
    stressedLoss: round(kpis.estimatedLoss * 1.08, 0),
    priority: kpis.criticalRisks > 0 ? "critical" : "high",
  },
});

const buildAiInsights = (kpis) => [
  {
    type: "risk",
    title: "Rischio medio portafoglio",
    message: `Rischio medio pari a ${kpis.averageRisk}/100 su ${kpis.monitoredCompanies} aziende monitorate.`,
    priority: "high",
  },
  {
    type: "exposure",
    title: "Esposizione aggregata",
    message: `Esposizione complessiva pari a ${round(kpis.totalExposure / 1000000, 1)}M€ con perdita stimata di ${round(
      kpis.estimatedLoss / 1000000,
      1
    )}M€.`,
    priority: "medium",
  },
  {
    type: "early-warning",
    title: "Early warning",
    message:
      kpis.criticalRisks > 0
        ? `${kpis.criticalRisks} posizioni critiche richiedono escalation operativa.`
        : "Nessuna posizione critica oltre soglia massima nel campione analizzato.",
    priority: kpis.criticalRisks > 0 ? "critical" : "medium",
  },
];

const buildSuggestedActions = (kpis) => [
  {
    label: "Apri Risk Heat Map",
    description: "Valuta concentrazione per probabilità, impatto ed esposizione.",
    priority: "high",
  },
  {
    label: "Escalation posizioni critiche",
    description: `${kpis.criticalRisks} aziende sopra soglia critica da verificare.`,
    priority: kpis.criticalRisks > 0 ? "critical" : "medium",
  },
  {
    label: "Aggiorna scenario macro",
    description: "Simula impatto su rischio, perdite attese e priorità mitigative.",
    priority: "medium",
  },
];

export const getRiskAdapterData = () => {
  const companies = getRepositoryCompanies();

  const filteredCompanies =
    typeof companyFilters.filterActiveCompanies === "function"
      ? companyFilters.filterActiveCompanies(companies)
      : companies;

  const kpis =
    typeof companyAggregations.getRiskKpis === "function"
      ? companyAggregations.getRiskKpis(filteredCompanies)
      : buildKpis(filteredCompanies);

  return {
    meta: {
      module: "Risk Intelligence",
      source: "master/companies.js",
      generatedAt: new Date().toISOString(),
      records: filteredCompanies.length,
    },
    kpis,
    risks: buildRiskTable(filteredCompanies),
    heatMap: buildHeatMap(filteredCompanies),
    riskByType: buildRiskByType(filteredCompanies),
    riskBySeverity: buildRiskBySeverity(filteredCompanies),
    topExposures: buildTopExposures(filteredCompanies),
    criticalAlerts: buildCriticalAlerts(filteredCompanies),
    trend12m: buildTrend(filteredCompanies),
    scenario: buildScenario(kpis),
    aiInsights: buildAiInsights(kpis),
    suggestedActions: buildSuggestedActions(kpis),
  };
};

export const riskAdapter = {
  getRiskAdapterData,
};

export default riskAdapter;