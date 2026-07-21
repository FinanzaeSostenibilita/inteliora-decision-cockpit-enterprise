import * as companyRepository from "../core/companyRepository";
import * as companyFilters from "../services/companyFilters";
import * as companyAggregations from "../services/companyAggregations";

const safeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const safeArray = (value) => (Array.isArray(value) ? value : []);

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

const getCompanyRevenue = (company) =>
  safeNumber(
    company?.revenue ??
      company?.fatturato ??
      company?.financials?.revenue ??
      company?.financials?.fatturato ??
      company?.kpi?.revenue
  );

const getCompanyEbitda = (company) =>
  safeNumber(
    company?.ebitda ??
      company?.financials?.ebitda ??
      company?.kpi?.ebitda
  );

const getCompanyCashFlow = (company) =>
  safeNumber(
    company?.cashFlow ??
      company?.cashflow ??
      company?.financials?.cashFlow ??
      company?.financials?.cashflow ??
      company?.kpi?.cashFlow
  );

const getCompanyScore = (company) =>
  safeNumber(
    company?.score ??
      company?.ratingScore ??
      company?.scorecard?.score ??
      company?.risk?.score ??
      company?.kpi?.score,
    0
  );

const getCompanyRisk = (company) =>
  safeNumber(
    company?.riskScore ??
      company?.risk?.score ??
      company?.risk?.value ??
      company?.scorecard?.riskScore,
    0
  );

const getCompanyEsg = (company) =>
  safeNumber(
    company?.esgScore ??
      company?.esg?.score ??
      company?.scorecard?.esgScore,
    0
  );

const getCompanyAlerts = (company) => {
  const alerts = company?.alerts ?? company?.risk?.alerts ?? company?.earlyWarnings;
  return safeArray(alerts);
};

const getCompanySector = (company) =>
  company?.sector ??
  company?.industry ??
  company?.atecoDescription ??
  company?.anagrafica?.settore ??
  "Non classificato";

const getCompanyRegion = (company) =>
  company?.region ??
  company?.area ??
  company?.province ??
  company?.location?.region ??
  company?.anagrafica?.regione ??
  "Italia";

const getCompanyStatus = (company) =>
  company?.status ??
  company?.risk?.status ??
  company?.ratingClass ??
  company?.scorecard?.class ??
  "Monitoraggio";

const average = (items) => {
  if (!items.length) return 0;
  return items.reduce((sum, item) => sum + safeNumber(item), 0) / items.length;
};

const sum = (items) => items.reduce((total, item) => total + safeNumber(item), 0);

const round = (value, decimals = 1) => {
  const multiplier = 10 ** decimals;
  return Math.round(safeNumber(value) * multiplier) / multiplier;
};

const buildKpis = (companies) => {
  const revenues = companies.map(getCompanyRevenue);
  const ebitdas = companies.map(getCompanyEbitda);
  const cashFlows = companies.map(getCompanyCashFlow);
  const scores = companies.map(getCompanyScore).filter((value) => value > 0);
  const risks = companies.map(getCompanyRisk).filter((value) => value > 0);
  const esgScores = companies.map(getCompanyEsg).filter((value) => value > 0);
  const alerts = companies.flatMap(getCompanyAlerts);

  const totalRevenue = sum(revenues);
  const totalEbitda = sum(ebitdas);
  const totalCashFlow = sum(cashFlows);

  return {
    companies: companies.length,
    totalRevenue,
    totalEbitda,
    totalCashFlow,
    ebitdaMargin: totalRevenue > 0 ? round((totalEbitda / totalRevenue) * 100, 1) : 0,
    averageScore: round(average(scores), 1),
    averageRisk: round(average(risks), 1),
    averageEsg: round(average(esgScores), 1),
    criticalAlerts: alerts.filter((alert) => {
      const severity = String(alert?.severity ?? alert?.level ?? "").toLowerCase();
      return severity.includes("high") || severity.includes("critical") || severity.includes("critico");
    }).length,
    totalAlerts: alerts.length,
  };
};

const buildRevenueDistribution = (companies) => {
  const sectorMap = new Map();

  companies.forEach((company) => {
    const sector = getCompanySector(company);
    const revenue = getCompanyRevenue(company);
    sectorMap.set(sector, safeNumber(sectorMap.get(sector)) + revenue);
  });

  return Array.from(sectorMap.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
};

const buildGeoDistribution = (companies) => {
  const regionMap = new Map();

  companies.forEach((company) => {
    const region = getCompanyRegion(company);
    regionMap.set(region, safeNumber(regionMap.get(region)) + 1);
  });

  return Array.from(regionMap.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
};

const buildRiskDistribution = (companies) => {
  const statusMap = new Map();

  companies.forEach((company) => {
    const status = getCompanyStatus(company);
    statusMap.set(status, safeNumber(statusMap.get(status)) + 1);
  });

  return Array.from(statusMap.entries()).map(([label, value]) => ({
    label,
    value,
  }));
};

const buildTopCompanies = (companies) =>
  [...companies]
    .sort((a, b) => getCompanyRevenue(b) - getCompanyRevenue(a))
    .slice(0, 8)
    .map((company) => ({
      id: company.id,
      name: company.name ?? company.ragioneSociale ?? company.companyName ?? "Azienda demo",
      sector: getCompanySector(company),
      revenue: getCompanyRevenue(company),
      ebitda: getCompanyEbitda(company),
      score: getCompanyScore(company),
      risk: getCompanyRisk(company),
      status: getCompanyStatus(company),
      alerts: getCompanyAlerts(company).length,
    }));

const buildTrend = (companies) => {
  const firstCompanyWithTrend = companies.find(
    (company) =>
      Array.isArray(company?.trend12m) ||
      Array.isArray(company?.trends?.revenue) ||
      Array.isArray(company?.financials?.trend12m)
  );

  const sourceTrend =
    firstCompanyWithTrend?.trend12m ??
    firstCompanyWithTrend?.trends?.revenue ??
    firstCompanyWithTrend?.financials?.trend12m;

  if (Array.isArray(sourceTrend) && sourceTrend.length > 0) {
    return sourceTrend.map((item, index) => ({
      label: item?.label ?? item?.month ?? `M${index + 1}`,
      revenue: safeNumber(item?.revenue ?? item?.value),
      ebitda: safeNumber(item?.ebitda),
      risk: safeNumber(item?.risk),
    }));
  }

  const totalRevenue = sum(companies.map(getCompanyRevenue));
  const totalEbitda = sum(companies.map(getCompanyEbitda));
  const avgRisk = average(companies.map(getCompanyRisk).filter((value) => value > 0));

  return ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"].map(
    (month, index) => {
      const factor = 0.82 + index * 0.018;
      return {
        label: month,
        revenue: round(totalRevenue * factor, 0),
        ebitda: round(totalEbitda * factor, 0),
        risk: round(avgRisk + Math.sin(index / 2) * 2, 1),
      };
    }
  );
};

const buildAiInsights = (kpis) => [
  {
    type: "executive",
    title: "Performance aggregata",
    message: `Portafoglio composto da ${kpis.companies} aziende con EBITDA margin medio del ${kpis.ebitdaMargin}%.`,
    priority: "high",
  },
  {
    type: "risk",
    title: "Early warning",
    message:
      kpis.criticalAlerts > 0
        ? `${kpis.criticalAlerts} alert critici richiedono revisione prioritaria.`
        : "Nessun alert critico rilevato sul campione analizzato.",
    priority: kpis.criticalAlerts > 0 ? "critical" : "medium",
  },
  {
    type: "score",
    title: "Score medio",
    message: `Score medio portafoglio pari a ${kpis.averageScore}/100 con rischio medio ${kpis.averageRisk}.`,
    priority: "medium",
  },
];

const buildSuggestedActions = (kpis) => [
  {
    label: "Apri board report",
    description: "Genera sintesi executive per CEO/CFO con KPI, trend, rischi e azioni.",
    priority: "high",
  },
  {
    label: "Verifica alert critici",
    description: `${kpis.criticalAlerts} alert da validare nel radar early warning.`,
    priority: kpis.criticalAlerts > 0 ? "critical" : "medium",
  },
  {
    label: "Analizza segmenti ricavi",
    description: "Confronta concentrazione settoriale, marginalità e rischio operativo.",
    priority: "medium",
  },
];

export const getExecutiveAdapterData = () => {
  const companies = getRepositoryCompanies();

  const filteredCompanies =
    typeof companyFilters.filterActiveCompanies === "function"
      ? companyFilters.filterActiveCompanies(companies)
      : companies;

  const kpis =
    typeof companyAggregations.getExecutiveKpis === "function"
      ? companyAggregations.getExecutiveKpis(filteredCompanies)
      : buildKpis(filteredCompanies);

  return {
    meta: {
      module: "Executive Cockpit",
      source: "master/companies.js",
      generatedAt: new Date().toISOString(),
      records: filteredCompanies.length,
    },
    kpis,
    trend12m: buildTrend(filteredCompanies),
    revenueDistribution: buildRevenueDistribution(filteredCompanies),
    geoDistribution: buildGeoDistribution(filteredCompanies),
    riskDistribution: buildRiskDistribution(filteredCompanies),
    topCompanies: buildTopCompanies(filteredCompanies),
    aiInsights: buildAiInsights(kpis),
    suggestedActions: buildSuggestedActions(kpis),
  };
};

export const executiveAdapter = {
  getExecutiveAdapterData,
};

export default executiveAdapter;