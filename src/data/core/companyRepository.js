import companiesSource from "../master/companies";

const toArray = (value) => (Array.isArray(value) ? value : []);

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const toText = (value, fallback = "") =>
  typeof value === "string" ? value : fallback;

const normalizeAgeing = (ageing = {}) => ({
  current: toNumber(ageing.current),
  days30: toNumber(ageing.days30),
  days60: toNumber(ageing.days60),
  days90: toNumber(ageing.days90),
});

const normalizeCompany = (company = {}, index = 0) => {
  const customer = company.customer || {};
  const riskData = company.riskData || company.riskProfile || {};
  const scorecard = company.scorecard || {};
  const ai = company.ai || {};

  const status = company.status || customer.status || "Watch";
  const score = toNumber(company.score ?? customer.score ?? scorecard.score, 50);
  const risk = toNumber(company.risk ?? riskData.risk ?? riskData.score, 50);
  const exposure = toNumber(company.exposure ?? customer.exposure ?? riskData.exposure, 0);
  const dso = toNumber(company.dso ?? customer.dso, 0);
  const ageing = normalizeAgeing(company.ageing || customer.ageing);

  return {
    ...company,

    id: company.id || `COMP-${String(index + 1).padStart(3, "0")}`,
    name: company.name || company.ragioneSociale || company.companyName || `Azienda ${index + 1}`,
    vat: company.vat || company.partitaIva || company.piva || "",
    sector: company.sector || company.settore || "Non classificato",
    region: company.region || company.territory || company.regione || "Italia",
    territory: company.territory || company.region || company.regione || "Italia",
    province: company.province || company.provincia || "",
    owner: company.owner || "Inteliora Team",

    status,
    score,
    risk,
    dso,
    ageing,
    exposure,

    revenue: toNumber(company.revenue ?? company.fatturato),
    margin: toNumber(company.margin ?? customer.margin),
    potential: toNumber(company.potential ?? customer.potential, score),
    retention: toNumber(company.retention ?? customer.retention),
    creditLimit: toNumber(company.creditLimit ?? customer.creditLimit),

    customer: {
      ...customer,
      status,
      score,
      dso,
      ageing,
      exposure,
    },

    riskData: {
      ...riskData,
      risk,
      exposure,
    },

    scorecard,
    digitalTwin: company.digitalTwin || {},
    esg: company.esg || {},
    supplier: company.supplier || {},
    reputation: company.reputation || {},
    ai,

    timeline: toArray(company.timeline),
    actions: toArray(company.actions),
    crossSelling: toArray(company.crossSelling || ai.crossSelling),
  };
};

const companies = toArray(companiesSource).map(normalizeCompany);

const companyRepository = {
  getAll() {
    return companies;
  },

  getById(id) {
    return companies.find((company) => company.id === id) || null;
  },

  search(query) {
    if (!query) return companies;

    const value = String(query).trim().toLowerCase();
    if (!value) return companies;

    return companies.filter((company) =>
      [
        company.name,
        company.vat,
        company.sector,
        company.region,
        company.territory,
        company.province,
        company.owner,
        company.status,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(value))
    );
  },

  getByStatus(status) {
    if (!status || status === "All") return companies;
    return companies.filter((company) => company.status === status);
  },

  getBySector(sector) {
    return companies.filter((company) => company.sector === sector);
  },

  getByRegion(region) {
    return companies.filter(
      (company) => company.region === region || company.territory === region
    );
  },

  getByOwner(owner) {
    return companies.filter((company) => company.owner === owner);
  },

  getHealthy() {
    return companies.filter((company) => company.status === "Healthy");
  },

  getWatch() {
    return companies.filter((company) => company.status === "Watch");
  },

  getCritical() {
    return companies.filter((company) => company.status === "Critical");
  },

  getBlocked() {
    return companies.filter((company) => company.status === "Blocked");
  },

  getLowRisk() {
    return companies.filter((company) => company.risk < 40);
  },

  getMediumRisk() {
    return companies.filter((company) => company.risk >= 40 && company.risk < 70);
  },

  getHighRisk() {
    return companies.filter((company) => company.risk >= 70);
  },

  getCustomerKpis() {
    const totalExposure = companies.reduce((sum, company) => sum + company.exposure, 0);

    return {
      totalCustomers: companies.length,
      healthy: this.getHealthy().length,
      watch: this.getWatch().length,
      critical: this.getCritical().length,
      blocked: this.getBlocked().length,
      averageScore: Math.round(
        companies.reduce((sum, company) => sum + company.score, 0) / companies.length
      ),
      averageRisk: Math.round(
        companies.reduce((sum, company) => sum + company.risk, 0) / companies.length
      ),
      averageDso: Math.round(
        companies.reduce((sum, company) => sum + company.dso, 0) / companies.length
      ),
      totalExposure,
    };
  },

  getRiskKpis() {
    const expectedLoss = companies.reduce((sum, company) => {
      const lgd = company.status === "Blocked" ? 0.72 : 0.45;
      return sum + company.exposure * (company.risk / 100) * lgd;
    }, 0);

    return {
      totalCompanies: companies.length,
      lowRisk: this.getLowRisk().length,
      mediumRisk: this.getMediumRisk().length,
      highRisk: this.getHighRisk().length,
      critical: this.getCritical().length + this.getBlocked().length,
      averageRisk: Math.round(
        companies.reduce((sum, company) => sum + company.risk, 0) / companies.length
      ),
      totalExposure: companies.reduce((sum, company) => sum + company.exposure, 0),
      expectedLoss: Math.round(expectedLoss),
    };
  },

  getExecutiveKpis() {
    return {
      companies: companies.length,
      customer: this.getCustomerKpis(),
      risk: this.getRiskKpis(),
    };
  },
};

export default companyRepository;
export { companies };