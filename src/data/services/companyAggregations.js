// src/data/services/companyAggregations.js
// Service layer per aggregazioni enterprise sulle aziende.
// Non accede direttamente al dataset e non dipende da React.

import statisticsEngine from "../core/statisticsEngine";

const safeArray = (items) => (Array.isArray(items) ? items : []);

const toNumber = (value, fallback = 0) =>
  statisticsEngine.toNumber(value, fallback);

const round = (value, decimals = 2) =>
  statisticsEngine.round(value, decimals);

const getLatestValue = (company, key) =>
  statisticsEngine.getLatestValue(company, key);

const getValue = (company, path) => {
  if (!company || !path) return undefined;

  return path.split(".").reduce((current, key) => {
    if (current && Object.prototype.hasOwnProperty.call(current, key)) {
      return current[key];
    }
    return undefined;
  }, company);
};

const getRevenue = (company) =>
  getLatestValue(company, "revenue") ||
  toNumber(company?.financial?.revenue) ||
  toNumber(company?.financials?.revenue);

const getEbitda = (company) =>
  getLatestValue(company, "ebitda") ||
  toNumber(company?.financial?.ebitda) ||
  toNumber(company?.financials?.ebitda);

const getExposure = (company) =>
  getLatestValue(company, "exposure") ||
  toNumber(company?.risk?.exposure) ||
  toNumber(company?.customer?.exposure) ||
  toNumber(company?.exposure);

const getScore = (company) =>
  getLatestValue(company, "score") ||
  toNumber(company?.scorecard?.score) ||
  toNumber(company?.score);

const getRiskScore = (company) =>
  getLatestValue(company, "riskScore") ||
  toNumber(company?.risk?.score) ||
  toNumber(company?.riskScore);

const getEsgScore = (company) =>
  getLatestValue(company, "esgScore") ||
  toNumber(company?.esg?.score) ||
  toNumber(company?.esgScore);

const getRating = (company) =>
  company?.scorecard?.rating ||
  company?.rating ||
  statisticsEngine.ratingClassFromScore(getScore(company));

const getRiskClass = (company) =>
  company?.risk?.severity ||
  company?.riskClass ||
  statisticsEngine.riskClassFromScore(getRiskScore(company));

const aggregateTotals = (companies = []) => {
  const list = safeArray(companies);

  return {
    companies: list.length,
    revenue: round(statisticsEngine.sumBy(list, getRevenue)),
    ebitda: round(statisticsEngine.sumBy(list, getEbitda)),
    exposure: round(statisticsEngine.sumBy(list, getExposure)),
    averageScore: statisticsEngine.avgBy(list, getScore),
    averageRiskScore: statisticsEngine.avgBy(list, getRiskScore),
    averageEsgScore: statisticsEngine.avgBy(list, getEsgScore),
    averageEbitdaMargin: statisticsEngine.avgBy(list, (company) => {
      const revenue = getRevenue(company);
      const ebitda = getEbitda(company);
      return revenue ? (ebitda / revenue) * 100 : 0;
    }),
  };
};

const aggregateByField = (companies = [], field, valueGetter = null) => {
  const groups = safeArray(companies).reduce((acc, company) => {
    const key =
      valueGetter?.(company) ||
      getValue(company, field) ||
      "Non classificato";

    if (!acc[key]) acc[key] = [];
    acc[key].push(company);

    return acc;
  }, {});

  return Object.entries(groups)
    .map(([label, items]) => ({
      label,
      count: items.length,
      revenue: round(statisticsEngine.sumBy(items, getRevenue)),
      ebitda: round(statisticsEngine.sumBy(items, getEbitda)),
      exposure: round(statisticsEngine.sumBy(items, getExposure)),
      averageScore: statisticsEngine.avgBy(items, getScore),
      averageRiskScore: statisticsEngine.avgBy(items, getRiskScore),
      percentage: companies.length
        ? round((items.length / companies.length) * 100)
        : 0,
    }))
    .sort((a, b) => b.count - a.count);
};

const aggregateBySector = (companies = []) =>
  aggregateByField(companies, "sector", (company) => company.sector || company.industry);

const aggregateByRegion = (companies = []) =>
  aggregateByField(companies, "region", (company) => company.region || company.territory);

const aggregateByRating = (companies = []) =>
  aggregateByField(companies, "rating", getRating);

const aggregateByRiskClass = (companies = []) =>
  aggregateByField(companies, "riskClass", getRiskClass);

const buildRevenueDistribution = (companies = []) =>
  aggregateBySector(companies).map((item) => ({
    label: item.label,
    value: item.revenue,
    percentage: item.percentage,
  }));

const buildExposureDistribution = (companies = []) =>
  aggregateByRiskClass(companies).map((item) => ({
    label: item.label,
    value: item.exposure,
    count: item.count,
  }));

const buildScoreDistribution = (companies = []) =>
  aggregateByRating(companies).map((item) => ({
    label: item.label,
    value: item.count,
    averageScore: item.averageScore,
  }));

const buildRiskHeatmapData = (companies = []) =>
  safeArray(companies).map((company) => ({
    id: company.id,
    name: company.name,
    sector: company.sector || company.industry,
    probability: round(getRiskScore(company)),
    impact: round(getExposure(company)),
    severity: getRiskClass(company),
    score: getScore(company),
  }));

const buildValueRiskMatrix = (companies = []) =>
  safeArray(companies).map((company) => ({
    id: company.id,
    name: company.name,
    sector: company.sector || company.industry,
    value: round(getRevenue(company)),
    risk: round(getRiskScore(company)),
    exposure: round(getExposure(company)),
    score: round(getScore(company)),
    rating: getRating(company),
    riskClass: getRiskClass(company),
  }));

const buildTopCompanies = (
  companies = [],
  key = "revenue",
  limit = 10,
  direction = "desc"
) => {
  const getterMap = {
    revenue: getRevenue,
    ebitda: getEbitda,
    exposure: getExposure,
    score: getScore,
    riskScore: getRiskScore,
    esgScore: getEsgScore,
  };

  const getter = getterMap[key] || ((company) => getLatestValue(company, key));

  return statisticsEngine
    .topBy(companies, getter, limit, direction)
    .map((company) => ({
      id: company.id,
      name: company.name,
      sector: company.sector || company.industry,
      region: company.region || company.territory,
      value: round(getter(company)),
      rating: getRating(company),
      riskClass: getRiskClass(company),
    }));
};

const buildPortfolioOverview = (companies = []) => {
  const list = safeArray(companies);
  const totals = aggregateTotals(list);

  return {
    ...totals,
    sectors: aggregateBySector(list),
    regions: aggregateByRegion(list),
    ratings: aggregateByRating(list),
    riskClasses: aggregateByRiskClass(list),
    topRevenue: buildTopCompanies(list, "revenue", 5),
    topExposure: buildTopCompanies(list, "exposure", 5),
    criticalCompanies: buildTopCompanies(list, "riskScore", 5),
  };
};

const buildChartData = (companies = []) => ({
  revenueDistribution: buildRevenueDistribution(companies),
  exposureDistribution: buildExposureDistribution(companies),
  scoreDistribution: buildScoreDistribution(companies),
  riskHeatmap: buildRiskHeatmapData(companies),
  valueRiskMatrix: buildValueRiskMatrix(companies),
});

export const companyAggregations = {
  getRevenue,
  getEbitda,
  getExposure,
  getScore,
  getRiskScore,
  getEsgScore,
  getRating,
  getRiskClass,
  aggregateTotals,
  aggregateByField,
  aggregateBySector,
  aggregateByRegion,
  aggregateByRating,
  aggregateByRiskClass,
  buildRevenueDistribution,
  buildExposureDistribution,
  buildScoreDistribution,
  buildRiskHeatmapData,
  buildValueRiskMatrix,
  buildTopCompanies,
  buildPortfolioOverview,
  buildChartData,
};

export default companyAggregations;