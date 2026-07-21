// src/data/core/searchEngine.js
// Motore di ricerca enterprise puro.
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
  const parsed = Number(String(value).replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const getNestedValue = (item, path) => {
  if (!item || !path) return undefined;

  return path.split(".").reduce((current, key) => {
    if (current && Object.prototype.hasOwnProperty.call(current, key)) {
      return current[key];
    }
    return undefined;
  }, item);
};

const getCompanySearchText = (company) => {
  const fields = [
    company?.id,
    company?.name,
    company?.vat,
    company?.sector,
    company?.industry,
    company?.territory,
    company?.region,
    company?.province,
    company?.legalForm,
    company?.owner,
    company?.status,
    company?.scorecard?.rating,
    company?.risk?.severity,
    company?.risk?.category,
  ];

  return normalizeText(fields.filter(Boolean).join(" "));
};

const matchesQuery = (company, query) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const searchText = getCompanySearchText(company);

  return tokens.every((token) => searchText.includes(token));
};

const scoreMatch = (company, query) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return 0;

  const name = normalizeText(company?.name);
  const vat = normalizeText(company?.vat);
  const sector = normalizeText(company?.sector);
  const territory = normalizeText(company?.territory || company?.region);
  const searchText = getCompanySearchText(company);

  let score = 0;

  if (name === normalizedQuery) score += 100;
  if (name.startsWith(normalizedQuery)) score += 60;
  if (name.includes(normalizedQuery)) score += 40;
  if (vat.includes(normalizedQuery)) score += 35;
  if (sector.includes(normalizedQuery)) score += 20;
  if (territory.includes(normalizedQuery)) score += 15;
  if (searchText.includes(normalizedQuery)) score += 10;

  normalizedQuery.split(/\s+/).forEach((token) => {
    if (name.includes(token)) score += 8;
    if (searchText.includes(token)) score += 3;
  });

  return score;
};

const applyFilters = (companies = [], filters = {}) => {
  const list = safeArray(companies);

  return list.filter((company) => {
    const sector = filters.sector;
    const territory = filters.territory || filters.region;
    const status = filters.status;
    const rating = filters.rating;
    const riskSeverity = filters.riskSeverity;
    const minRevenue = filters.minRevenue;
    const maxRevenue = filters.maxRevenue;
    const minScore = filters.minScore;
    const maxScore = filters.maxScore;

    const companySector = company?.sector || company?.industry;
    const companyTerritory = company?.territory || company?.region;
    const companyRating = company?.scorecard?.rating || company?.rating;
    const companyRiskSeverity = company?.risk?.severity || company?.riskClass;
    const revenue = toNumber(company?.financial?.revenue ?? company?.financials?.revenue);
    const score = toNumber(company?.scorecard?.score ?? company?.score);

    if (sector && companySector !== sector) return false;
    if (territory && companyTerritory !== territory) return false;
    if (status && company?.status !== status) return false;
    if (rating && companyRating !== rating) return false;
    if (riskSeverity && companyRiskSeverity !== riskSeverity) return false;
    if (minRevenue !== undefined && revenue < toNumber(minRevenue)) return false;
    if (maxRevenue !== undefined && revenue > toNumber(maxRevenue)) return false;
    if (minScore !== undefined && score < toNumber(minScore)) return false;
    if (maxScore !== undefined && score > toNumber(maxScore)) return false;

    return true;
  });
};

const sortCompanies = (companies = [], sortBy = "name", direction = "asc") => {
  const multiplier = direction === "desc" ? -1 : 1;

  return [...safeArray(companies)].sort((a, b) => {
    const av = getNestedValue(a, sortBy) ?? a?.[sortBy];
    const bv = getNestedValue(b, sortBy) ?? b?.[sortBy];

    const aNumber = toNumber(av, null);
    const bNumber = toNumber(bv, null);

    if (aNumber !== null && bNumber !== null) {
      return (aNumber - bNumber) * multiplier;
    }

    return String(av ?? "").localeCompare(String(bv ?? ""), "it") * multiplier;
  });
};

const searchCompanies = (companies = [], options = {}) => {
  const {
    query = "",
    filters = {},
    sortBy = null,
    direction = "asc",
    limit = null,
  } = options;

  let results = safeArray(companies)
    .filter((company) => matchesQuery(company, query))
    .map((company) => ({
      ...company,
      _searchScore: scoreMatch(company, query),
    }));

  results = applyFilters(results, filters);

  if (sortBy) {
    results = sortCompanies(results, sortBy, direction);
  } else if (query) {
    results = results.sort((a, b) => b._searchScore - a._searchScore);
  }

  if (Number.isFinite(limit) && limit > 0) {
    results = results.slice(0, limit);
  }

  return results;
};

const buildAutocomplete = (companies = [], query = "", limit = 8) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [];

  return searchCompanies(companies, { query, limit })
    .map((company) => ({
      id: company.id,
      label: company.name,
      subtitle: [
        company.sector,
        company.territory || company.region,
        company.scorecard?.rating,
      ]
        .filter(Boolean)
        .join(" · "),
      status: company.status,
      riskSeverity: company.risk?.severity,
      score: company.scorecard?.score ?? company.score,
    }))
    .slice(0, limit);
};

const getUniqueOptions = (companies = [], field) => {
  const values = safeArray(companies)
    .map((company) => getNestedValue(company, field) ?? company?.[field])
    .filter(Boolean);

  return [...new Set(values)].sort((a, b) =>
    String(a).localeCompare(String(b), "it")
  );
};

const buildSearchFacets = (companies = []) => ({
  sectors: getUniqueOptions(companies, "sector"),
  territories: getUniqueOptions(companies, "territory"),
  regions: getUniqueOptions(companies, "region"),
  statuses: getUniqueOptions(companies, "status"),
  ratings: getUniqueOptions(companies, "scorecard.rating"),
  riskSeverities: getUniqueOptions(companies, "risk.severity"),
});

const highlightMatch = (text = "", query = "") => {
  const normalizedQuery = normalizeText(query);
  const originalText = String(text);

  if (!normalizedQuery) {
    return [{ text: originalText, match: false }];
  }

  const normalizedText = normalizeText(originalText);
  const index = normalizedText.indexOf(normalizedQuery);

  if (index === -1) {
    return [{ text: originalText, match: false }];
  }

  return [
    { text: originalText.slice(0, index), match: false },
    {
      text: originalText.slice(index, index + normalizedQuery.length),
      match: true,
    },
    { text: originalText.slice(index + normalizedQuery.length), match: false },
  ].filter((part) => part.text);
};

export const searchEngine = {
  normalizeText,
  getNestedValue,
  getCompanySearchText,
  matchesQuery,
  scoreMatch,
  applyFilters,
  sortCompanies,
  searchCompanies,
  buildAutocomplete,
  getUniqueOptions,
  buildSearchFacets,
  highlightMatch,
};

export default searchEngine;