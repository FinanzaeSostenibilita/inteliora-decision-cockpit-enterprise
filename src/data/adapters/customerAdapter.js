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

const getCompanyRevenue = (company) =>
  safeNumber(
    company?.revenue ??
      company?.fatturato ??
      company?.financials?.revenue ??
      company?.financials?.fatturato ??
      company?.kpi?.revenue
  );

const getCompanyOrders = (company) =>
  safeNumber(
    company?.orders ??
      company?.customer?.orders ??
      company?.commercial?.orders ??
      company?.sales?.orders
  );

const getCompanyDpo = (company) =>
  safeNumber(
    company?.dpo ??
      company?.paymentDays ??
      company?.financials?.dpo ??
      company?.customer?.dpo ??
      company?.commercial?.dpo
  );

const getCompanyRetention = (company) =>
  safeNumber(
    company?.retention ??
      company?.customer?.retention ??
      company?.commercial?.retention ??
      company?.sales?.retention,
    0
  );

const getCompanyPotential = (company) =>
  safeNumber(
    company?.commercialPotential ??
      company?.potential ??
      company?.customer?.potential ??
      company?.commercial?.potential ??
      company?.scorecard?.commercialPotential,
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

const getCompanyScore = (company) =>
  safeNumber(
    company?.score ??
      company?.ratingScore ??
      company?.scorecard?.score ??
      company?.risk?.score,
    0
  );

const getCompanySegment = (company) => {
  const segment =
    company?.segment ??
    company?.customer?.segment ??
    company?.commercial?.segment ??
    company?.sales?.segment;

  if (segment) return segment;

  const revenue = getCompanyRevenue(company);
  const risk = getCompanyRisk(company);
  const potential = getCompanyPotential(company);

  if (revenue >= 40000000 && risk <= 35) return "Strategico";
  if (potential >= 75 && risk <= 55) return "Sviluppo";
  if (risk > 65) return "Da monitorare";
  return "Core";
};

const getCompanyAlerts = (company) => {
  const alerts = company?.alerts ?? company?.customer?.alerts ?? company?.commercial?.alerts;
  return safeArray(alerts);
};

const getCustomerStatus = (company) => {
  const explicitStatus =
    company?.customerStatus ??
    company?.customer?.status ??
    company?.commercial?.status;

  if (explicitStatus) return explicitStatus;

  const risk = getCompanyRisk(company);
  const retention = getCompanyRetention(company);

  if (risk >= 70) return "Critico";
  if (risk >= 55 || retention < 65) return "Da monitorare";
  return "Sano";
};

const buildKpis = (companies) => {
  const revenues = companies.map(getCompanyRevenue);
  const totalRevenue = sum(revenues);
  const activeCustomers = companies.length;
  const orders = sum(companies.map(getCompanyOrders));
  const avgDpo = round(average(companies.map(getCompanyDpo).filter((value) => value > 0)), 1);
  const avgRetention = round(
    average(companies.map(getCompanyRetention).filter((value) => value > 0)),
    1
  );
  const avgPotential = round(
    average(companies.map(getCompanyPotential).filter((value) => value > 0)),
    1
  );

  const healthyCustomers = companies.filter((company) => getCustomerStatus(company) === "Sano").length;
  const monitoredCustomers = companies.filter(
    (company) => getCustomerStatus(company) === "Da monitorare"
  ).length;
  const criticalCustomers = companies.filter(
    (company) => getCustomerStatus(company) === "Critico"
  ).length;

  return {
    activeCustomers,
    totalRevenue,
    portfolioValue: totalRevenue,
    orders,
    averageDpo: avgDpo,
    retention: avgRetention,
    commercialPotential: avgPotential,
    healthyCustomers,
    monitoredCustomers,
    criticalCustomers,
    alerts: companies.flatMap(getCompanyAlerts).length,
  };
};

const buildCustomerTable = (companies) =>
  companies.map((company) => ({
    id: company.id,
    name: getCompanyName(company),
    sector: getCompanySector(company),
    segment: getCompanySegment(company),
    revenue: getCompanyRevenue(company),
    orders: getCompanyOrders(company),
    dpo: getCompanyDpo(company),
    retention: getCompanyRetention(company),
    potential: getCompanyPotential(company),
    risk: getCompanyRisk(company),
    score: getCompanyScore(company),
    status: getCustomerStatus(company),
    alerts: getCompanyAlerts(company).length,
  }));

const buildValueRiskMatrix = (companies) =>
  companies.map((company) => ({
    id: company.id,
    name: getCompanyName(company),
    x: getCompanyRisk(company),
    y: getCompanyRevenue(company),
    value: getCompanyPotential(company),
    risk: getCompanyRisk(company),
    revenue: getCompanyRevenue(company),
    segment: getCompanySegment(company),
    status: getCustomerStatus(company),
  }));

const buildSegmentation = (companies) => {
  const segmentMap = new Map();

  companies.forEach((company) => {
    const segment = getCompanySegment(company);
    const current = segmentMap.get(segment) ?? {
      label: segment,
      value: 0,
      revenue: 0,
      customers: 0,
    };

    segmentMap.set(segment, {
      ...current,
      value: current.value + 1,
      revenue: current.revenue + getCompanyRevenue(company),
      customers: current.customers + 1,
    });
  });

  return Array.from(segmentMap.values()).sort((a, b) => b.revenue - a.revenue);
};

const buildTopCustomers = (companies) =>
  [...companies]
    .sort((a, b) => getCompanyRevenue(b) - getCompanyRevenue(a))
    .slice(0, 10)
    .map((company) => ({
      id: company.id,
      name: getCompanyName(company),
      sector: getCompanySector(company),
      revenue: getCompanyRevenue(company),
      potential: getCompanyPotential(company),
      risk: getCompanyRisk(company),
      retention: getCompanyRetention(company),
      status: getCustomerStatus(company),
    }));

const buildAtRiskCustomers = (companies) =>
  [...companies]
    .filter((company) => getCustomerStatus(company) !== "Sano" || getCompanyRisk(company) >= 55)
    .sort((a, b) => getCompanyRisk(b) - getCompanyRisk(a))
    .slice(0, 10)
    .map((company) => ({
      id: company.id,
      name: getCompanyName(company),
      sector: getCompanySector(company),
      revenue: getCompanyRevenue(company),
      risk: getCompanyRisk(company),
      dpo: getCompanyDpo(company),
      retention: getCompanyRetention(company),
      alerts: getCompanyAlerts(company).length,
      status: getCustomerStatus(company),
    }));

const buildOpportunityCustomers = (companies) =>
  [...companies]
    .filter((company) => getCompanyPotential(company) >= 65 && getCompanyRisk(company) <= 60)
    .sort((a, b) => getCompanyPotential(b) - getCompanyPotential(a))
    .slice(0, 10)
    .map((company) => ({
      id: company.id,
      name: getCompanyName(company),
      sector: getCompanySector(company),
      revenue: getCompanyRevenue(company),
      potential: getCompanyPotential(company),
      risk: getCompanyRisk(company),
      suggestedAction:
        getCompanyPotential(company) >= 80
          ? "Up-selling prioritario"
          : "Cross-selling commerciale",
    }));

const buildTrend = (companies) => {
  const firstCompanyWithTrend = companies.find(
    (company) =>
      Array.isArray(company?.customerTrend12m) ||
      Array.isArray(company?.trends?.customer) ||
      Array.isArray(company?.sales?.trend12m)
  );

  const sourceTrend =
    firstCompanyWithTrend?.customerTrend12m ??
    firstCompanyWithTrend?.trends?.customer ??
    firstCompanyWithTrend?.sales?.trend12m;

  if (Array.isArray(sourceTrend) && sourceTrend.length > 0) {
    return sourceTrend.map((item, index) => ({
      label: item?.label ?? item?.month ?? `M${index + 1}`,
      revenue: safeNumber(item?.revenue ?? item?.value),
      orders: safeNumber(item?.orders),
      retention: safeNumber(item?.retention),
      dpo: safeNumber(item?.dpo),
    }));
  }

  const totalRevenue = sum(companies.map(getCompanyRevenue));
  const totalOrders = sum(companies.map(getCompanyOrders));
  const avgRetention = average(companies.map(getCompanyRetention).filter((value) => value > 0));
  const avgDpo = average(companies.map(getCompanyDpo).filter((value) => value > 0));

  return ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"].map(
    (month, index) => {
      const factor = 0.86 + index * 0.014;
      return {
        label: month,
        revenue: round(totalRevenue * factor, 0),
        orders: round(totalOrders * factor, 0),
        retention: round(avgRetention + Math.sin(index / 2) * 1.5, 1),
        dpo: round(avgDpo + Math.cos(index / 2) * 2, 1),
      };
    }
  );
};

const buildAiInsights = (kpis) => [
  {
    type: "customer",
    title: "Portafoglio clienti",
    message: `${kpis.activeCustomers} clienti attivi con valore aggregato pari a ${round(
      kpis.portfolioValue / 1000000,
      1
    )}M€.`,
    priority: "high",
  },
  {
    type: "risk",
    title: "Clienti da monitorare",
    message: `${kpis.monitoredCustomers + kpis.criticalCustomers} clienti richiedono monitoraggio commerciale o creditizio.`,
    priority: kpis.criticalCustomers > 0 ? "critical" : "medium",
  },
  {
    type: "opportunity",
    title: "Potenziale commerciale",
    message: `Potenziale medio pari a ${kpis.commercialPotential}/100 con retention media ${kpis.retention}%.`,
    priority: "medium",
  },
];

const buildSuggestedActions = (kpis) => [
  {
    label: "Apri Customer Value Matrix",
    description: "Analizza clienti per valore, rischio, retention e potenziale commerciale.",
    priority: "high",
  },
  {
    label: "Piano clienti a rischio",
    description: `${kpis.monitoredCustomers + kpis.criticalCustomers} clienti da gestire con azioni di retention e controllo esposizione.`,
    priority: kpis.criticalCustomers > 0 ? "critical" : "medium",
  },
  {
    label: "Campagna up-selling",
    description: "Attiva proposta commerciale sui clienti con alto potenziale e rischio sostenibile.",
    priority: "medium",
  },
];

export const getCustomerAdapterData = () => {
  const companies = getRepositoryCompanies();

  const filteredCompanies =
    typeof companyFilters.filterActiveCompanies === "function"
      ? companyFilters.filterActiveCompanies(companies)
      : companies;

  const kpis =
    typeof companyAggregations.getCustomerKpis === "function"
      ? companyAggregations.getCustomerKpis(filteredCompanies)
      : buildKpis(filteredCompanies);

  return {
    meta: {
      module: "Customer Intelligence",
      source: "master/companies.js",
      generatedAt: new Date().toISOString(),
      records: filteredCompanies.length,
    },
    kpis,
    customers: buildCustomerTable(filteredCompanies),
    valueRiskMatrix: buildValueRiskMatrix(filteredCompanies),
    segmentation: buildSegmentation(filteredCompanies),
    topCustomers: buildTopCustomers(filteredCompanies),
    atRiskCustomers: buildAtRiskCustomers(filteredCompanies),
    opportunityCustomers: buildOpportunityCustomers(filteredCompanies),
    trend12m: buildTrend(filteredCompanies),
    aiInsights: buildAiInsights(kpis),
    suggestedActions: buildSuggestedActions(kpis),
  };
};

export const customerAdapter = {
  getCustomerAdapterData,
};

export default customerAdapter;