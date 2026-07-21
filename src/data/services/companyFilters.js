// src/data/services/companyFilters.js
// Service layer per filtri enterprise sulle aziende.
// Non accede direttamente al dataset e non dipende da React.

const safeArray = (items) => (Array.isArray(items) ? items : []);

const normalizeText = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const toNumber = (value, fallback = 0) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^\d,-.]/g, "").replace(",", "."));
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
};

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
  toNumber(
    company?.financial?.revenue ??
      company?.financials?.revenue ??
      company?.financials?.latest?.revenue ??
      company?.latest?.revenue
  );

const getEbitda = (company) =>
  toNumber(
    company?.financial?.ebitda ??
      company?.financials?.ebitda ??
      company?.financials?.latest?.ebitda ??
      company?.latest?.ebitda
  );

const getExposure = (company) =>
  toNumber(
    company?.customer?.exposure ??
      company?.risk?.exposure ??
      company?.financial?.exposure ??
      company?.exposure
  );

const getScore = (company) =>
  toNumber(company?.scorecard?.score ?? company?.score ?? company?.ratingScore);

const getRiskScore = (company) =>
  toNumber(company?.risk?.score ?? company?.riskScore);

const matchesText = (company, query = "") => {
  const q = normalizeText(query);
  if (!q) return true;

  const searchable = [
    company?.id,
    company?.name,
    company?.vat,
    company?.sector,
    company?.industry,
    company?.territory,
    company?.region,
    company?.province,
    company?.status,
    company?.scorecard?.rating,
    company?.risk?.severity,
    company?.risk?.category,
  ]
    .filter(Boolean)
    .map(normalizeText)
    .join(" ");

  return q.split(/\s+/).every((token) => searchable.includes(token));
};

const filterByText = (companies = [], query = "") =>
  safeArray(companies).filter((company) => matchesText(company, query));

const filterBySector = (companies = [], sector) => {
  if (!sector) return safeArray(companies);

  return safeArray(companies).filter(
    (company) => (company.sector || company.industry) === sector
  );
};

const filterByTerritory = (companies = [], territory) => {
  if (!territory) return safeArray(companies);

  return safeArray(companies).filter(
    (company) => (company.territory || company.region) === territory
  );
};

const filterByStatus = (companies = [], status) => {
  if (!status) return safeArray(companies);

  return safeArray(companies).filter((company) => company.status === status);
};

const filterByRating = (companies = [], rating) => {
  if (!rating) return safeArray(companies);

  return safeArray(companies).filter(
    (company) => (company.scorecard?.rating || company.rating) === rating
  );
};

const filterByRiskSeverity = (companies = [], severity) => {
  if (!severity) return safeArray(companies);

  return safeArray(companies).filter(
    (company) => (company.risk?.severity || company.riskClass) === severity
  );
};

const filterByRevenueRange = (companies = [], minRevenue, maxRevenue) =>
  safeArray(companies).filter((company) => {
    const revenue = getRevenue(company);

    if (minRevenue !== undefined && minRevenue !== null) {
      if (revenue < toNumber(minRevenue)) return false;
    }

    if (maxRevenue !== undefined && maxRevenue !== null) {
      if (revenue > toNumber(maxRevenue)) return false;
    }

    return true;
  });

const filterByScoreRange = (companies = [], minScore, maxScore) =>
  safeArray(companies).filter((company) => {
    const score = getScore(company);

    if (minScore !== undefined && minScore !== null) {
      if (score < toNumber(minScore)) return false;
    }

    if (maxScore !== undefined && maxScore !== null) {
      if (score > toNumber(maxScore)) return false;
    }

    return true;
  });

const filterByExposureRange = (companies = [], minExposure, maxExposure) =>
  safeArray(companies).filter((company) => {
    const exposure = getExposure(company);

    if (minExposure !== undefined && minExposure !== null) {
      if (exposure < toNumber(minExposure)) return false;
    }

    if (maxExposure !== undefined && maxExposure !== null) {
      if (exposure > toNumber(maxExposure)) return false;
    }

    return true;
  });

const filterCriticalCompanies = (companies = []) =>
  safeArray(companies).filter((company) => {
    const severity = company?.risk?.severity || company?.riskClass;
    const status = company?.status;
    const riskScore = getRiskScore(company);

    return (
      severity === "High" ||
      severity === "Critical" ||
      severity === "Alto" ||
      severity === "Critico" ||
      status === "Critical" ||
      status === "Blocked" ||
      riskScore >= 70
    );
  });

const filterHealthyCompanies = (companies = []) =>
  safeArray(companies).filter((company) => {
    const status = company?.status;
    const riskScore = getRiskScore(company);
    const score = getScore(company);

    return status === "Healthy" || (score >= 75 && riskScore <= 35);
  });

const applyCompanyFilters = (companies = [], filters = {}) => {
  let result = safeArray(companies);

  result = filterByText(result, filters.query);
  result = filterBySector(result, filters.sector);
  result = filterByTerritory(result, filters.territory || filters.region);
  result = filterByStatus(result, filters.status);
  result = filterByRating(result, filters.rating);
  result = filterByRiskSeverity(result, filters.riskSeverity);

  result = filterByRevenueRange(
    result,
    filters.minRevenue,
    filters.maxRevenue
  );

  result = filterByScoreRange(result, filters.minScore, filters.maxScore);

  result = filterByExposureRange(
    result,
    filters.minExposure,
    filters.maxExposure
  );

  return result;
};

export const companyFilters = {
  normalizeText,
  toNumber,
  getValue,
  getRevenue,
  getEbitda,
  getExposure,
  getScore,
  getRiskScore,
  matchesText,
  filterByText,
  filterBySector,
  filterByTerritory,
  filterByStatus,
  filterByRating,
  filterByRiskSeverity,
  filterByRevenueRange,
  filterByScoreRange,
  filterByExposureRange,
  filterCriticalCompanies,
  filterHealthyCompanies,
  applyCompanyFilters,
};

export default companyFilters;