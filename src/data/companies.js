import * as masterDataset from './master/companies.js';

const sourceCompanies =
  masterDataset.companies ||
  masterDataset.companiesEnriched ||
  masterDataset.default ||
  [];

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const normalizeCompany = (company = {}, index = 0) => {
  const ageing = company.ageing || company.customer?.ageing || {};

  return {
    ...company,

    id: company.id || `company-${index + 1}`,
    name: company.name || company.companyName || company.ragioneSociale || `Azienda ${index + 1}`,
    sector: company.sector || company.atecoDescription || company.industry || 'Settore demo',
    territory: company.territory || company.region || company.province || 'Italia',
    city: company.city || company.comune || 'Italia',
    province: company.province || company.siglaProvincia || '',

    revenue: toNumber(company.revenue ?? company.fatturato ?? company.sales, 0),
    ebitda: toNumber(company.ebitda, 0),
    ebit: toNumber(company.ebit, 0),
    profit: toNumber(company.profit ?? company.utile, 0),
    cash: toNumber(company.cash ?? company.liquidity ?? company.liquidita, 0),

    score: toNumber(company.score ?? company.ratingScore, 65),
    risk: toNumber(company.risk ?? company.riskScore, 35),
    esg: toNumber(company.esg ?? company.esgScore, 60),
    dso: toNumber(company.dso ?? company.customer?.dso, 70),
    dpo: toNumber(company.dpo ?? company.customer?.dpo, 75),
    exposure: toNumber(company.exposure ?? company.customer?.exposure, 0),
    margin: toNumber(company.margin ?? company.ebitdaMargin, 0),
    potential: toNumber(company.potential ?? company.commercialPotential, 60),

    status:
      company.status ||
      (toNumber(company.risk ?? company.riskScore, 35) > 75
        ? 'Critical'
        : toNumber(company.risk ?? company.riskScore, 35) > 55
          ? 'Watch'
          : 'Healthy'),

    ageing: {
      days30: toNumber(ageing.days30 ?? company.days30, 0),
      days60: toNumber(ageing.days60 ?? company.days60, 0),
      days90: toNumber(ageing.days90 ?? company.days90, 0),
    },

    timeline: Array.isArray(company.timeline) ? company.timeline : [],
    actions: Array.isArray(company.actions) ? company.actions : [],
    alerts: Array.isArray(company.alerts) ? company.alerts : [],
    aiInsight: company.aiInsight || company.insight || 'Profilo aziendale monitorato dal motore Inteliora®.',
    digitalTwin: company.digitalTwin || company.name || company.companyName || 'Digital Twin demo',
    scorecard: company.scorecard || `Score ${toNumber(company.score ?? company.ratingScore, 65)}/100`,
  };
};

export const companiesEnriched = sourceCompanies.map(normalizeCompany);

export const companies = companiesEnriched;

export const activeCompanies = companiesEnriched;

export const companiesDataset = companiesEnriched;

export default companiesEnriched;