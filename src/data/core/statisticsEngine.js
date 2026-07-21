// src/data/core/statisticsEngine.js

const toNumber = (value, fallback = 0) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const normalized = value.replace(/[^\d,-.]/g, "").replace(",", ".");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
};

const safeArray = (items) => (Array.isArray(items) ? items : []);

const round = (value, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round((toNumber(value) + Number.EPSILON) * factor) / factor;
};

const sumBy = (items, selector) =>
  safeArray(items).reduce((total, item) => total + toNumber(selector(item)), 0);

const avgBy = (items, selector) => {
  const list = safeArray(items);
  if (!list.length) return 0;
  return round(sumBy(list, selector) / list.length);
};

const minBy = (items, selector) => {
  const values = safeArray(items).map(selector).map(toNumber);
  return values.length ? Math.min(...values) : 0;
};

const maxBy = (items, selector) => {
  const values = safeArray(items).map(selector).map(toNumber);
  return values.length ? Math.max(...values) : 0;
};

const medianBy = (items, selector) => {
  const values = safeArray(items)
    .map(selector)
    .map(toNumber)
    .sort((a, b) => a - b);

  if (!values.length) return 0;

  const mid = Math.floor(values.length / 2);

  return values.length % 2
    ? values[mid]
    : round((values[mid - 1] + values[mid]) / 2);
};

const countBy = (items, selector) =>
  safeArray(items).reduce((acc, item) => {
    const key = selector(item) || "Non classificato";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

const distributionBy = (items, selector) => {
  const list = safeArray(items);
  const counts = countBy(list, selector);
  const total = list.length || 1;

  return Object.entries(counts).map(([label, count]) => ({
    label,
    count,
    percentage: round((count / total) * 100),
  }));
};

const topBy = (items, selector, limit = 5, direction = "desc") => {
  const sorted = [...safeArray(items)].sort((a, b) => {
    const av = toNumber(selector(a));
    const bv = toNumber(selector(b));
    return direction === "asc" ? av - bv : bv - av;
  });

  return sorted.slice(0, limit);
};

const getLatestValue = (company, key) => {
  if (!company) return 0;

  if (company.latest?.[key] !== undefined) return toNumber(company.latest[key]);
  if (company.financials?.latest?.[key] !== undefined) {
    return toNumber(company.financials.latest[key]);
  }

  const yearly = company.financials?.years || company.years || [];
  if (Array.isArray(yearly) && yearly.length) {
    const sorted = [...yearly].sort((a, b) => toNumber(b.year) - toNumber(a.year));
    return toNumber(sorted[0]?.[key]);
  }

  return toNumber(company[key]);
};

const getTrendSeries = (company, key) => {
  const source =
    company?.trends?.[key] ||
    company?.trend?.[key] ||
    company?.financials?.trend?.[key] ||
    [];

  if (Array.isArray(source)) {
    return source.map((item, index) => ({
      label: item.label || item.month || item.year || `P${index + 1}`,
      value: toNumber(item.value ?? item[key]),
    }));
  }

  return [];
};

const calculateGrowth = (series) => {
  const values = safeArray(series).map((item) => toNumber(item.value ?? item));
  if (values.length < 2) return 0;

  const first = values[0];
  const last = values[values.length - 1];

  if (first === 0) return 0;

  return round(((last - first) / Math.abs(first)) * 100);
};

const riskClassFromScore = (score) => {
  const value = toNumber(score);

  if (value >= 80) return "Basso";
  if (value >= 65) return "Medio-basso";
  if (value >= 50) return "Medio";
  if (value >= 35) return "Medio-alto";
  return "Alto";
};

const ratingClassFromScore = (score) => {
  const value = toNumber(score);

  if (value >= 90) return "AAA";
  if (value >= 80) return "AA";
  if (value >= 70) return "A";
  if (value >= 60) return "BBB";
  if (value >= 50) return "BB";
  if (value >= 40) return "B";
  return "CCC";
};

const normalizeScore = (value, min = 0, max = 100) => {
  const numeric = toNumber(value);
  if (max === min) return 0;
  return round(((numeric - min) / (max - min)) * 100);
};

const buildPortfolioStats = (companies = []) => {
  const list = safeArray(companies);

  return {
    totalCompanies: list.length,

    revenue: {
      total: round(sumBy(list, (c) => getLatestValue(c, "revenue"))),
      average: avgBy(list, (c) => getLatestValue(c, "revenue")),
      median: medianBy(list, (c) => getLatestValue(c, "revenue")),
      max: maxBy(list, (c) => getLatestValue(c, "revenue")),
      min: minBy(list, (c) => getLatestValue(c, "revenue")),
    },

    ebitda: {
      total: round(sumBy(list, (c) => getLatestValue(c, "ebitda"))),
      average: avgBy(list, (c) => getLatestValue(c, "ebitda")),
      marginAverage: avgBy(list, (c) => {
        const revenue = getLatestValue(c, "revenue");
        const ebitda = getLatestValue(c, "ebitda");
        return revenue ? (ebitda / revenue) * 100 : 0;
      }),
    },

    exposure: {
      total: round(sumBy(list, (c) => getLatestValue(c, "exposure"))),
      average: avgBy(list, (c) => getLatestValue(c, "exposure")),
      max: maxBy(list, (c) => getLatestValue(c, "exposure")),
    },

    scores: {
      average: avgBy(list, (c) => getLatestValue(c, "score")),
      riskAverage: avgBy(list, (c) => getLatestValue(c, "riskScore")),
      esgAverage: avgBy(list, (c) => getLatestValue(c, "esgScore")),
      reputationAverage: avgBy(list, (c) => getLatestValue(c, "reputationScore")),
    },

    distributions: {
      bySector: distributionBy(list, (c) => c.sector || c.industry),
      byRegion: distributionBy(list, (c) => c.region || c.area),
      byRiskClass: distributionBy(list, (c) =>
        c.riskClass || riskClassFromScore(getLatestValue(c, "riskScore"))
      ),
      byRating: distributionBy(list, (c) =>
        c.rating || ratingClassFromScore(getLatestValue(c, "score"))
      ),
    },
  };
};

const buildTrendAggregate = (companies = [], key = "revenue") => {
  const list = safeArray(companies);
  const map = new Map();

  list.forEach((company) => {
    getTrendSeries(company, key).forEach((point) => {
      const current = map.get(point.label) || 0;
      map.set(point.label, current + toNumber(point.value));
    });
  });

  return [...map.entries()].map(([label, value]) => ({
    label,
    value: round(value),
  }));
};

const buildRanking = (companies = [], key = "revenue", limit = 10, direction = "desc") =>
  topBy(companies, (company) => getLatestValue(company, key), limit, direction);

const buildRiskSummary = (companies = []) => {
  const list = safeArray(companies);

  const critical = list.filter((company) => {
    const score = getLatestValue(company, "riskScore");
    const riskClass = company.riskClass || riskClassFromScore(score);
    return ["Alto", "Medio-alto"].includes(riskClass);
  });

  return {
    total: list.length,
    criticalCount: critical.length,
    criticalPercentage: list.length ? round((critical.length / list.length) * 100) : 0,
    averageRiskScore: avgBy(list, (c) => getLatestValue(c, "riskScore")),
    totalExposure: round(sumBy(list, (c) => getLatestValue(c, "exposure"))),
    criticalExposure: round(sumBy(critical, (c) => getLatestValue(c, "exposure"))),
  };
};

export const statisticsEngine = {
  toNumber,
  round,
  sumBy,
  avgBy,
  minBy,
  maxBy,
  medianBy,
  countBy,
  distributionBy,
  topBy,
  getLatestValue,
  getTrendSeries,
  calculateGrowth,
  normalizeScore,
  riskClassFromScore,
  ratingClassFromScore,
  buildPortfolioStats,
  buildTrendAggregate,
  buildRanking,
  buildRiskSummary,
};

export default statisticsEngine;