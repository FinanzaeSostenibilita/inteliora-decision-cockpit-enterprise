import companyRepository from "../core/companyRepository";

/**
 * ============================================================
 * Inteliora® Risk Intelligence V5
 * Risk Enterprise Dataset Adapter
 *
 * Legge dalla Single Source of Truth:
 * src/data/master/companies.js
 *
 * Espone dati già pronti per:
 * - KPI rischio
 * - Heat map probabilità/impatto
 * - Early warning
 * - Risk table
 * - AI mitigation plan
 * ============================================================
 */

const companies = companyRepository.getAll();

const formatCurrency = (value) =>
  new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const getRiskClass = (risk) => {
  if (risk >= 85) return "Blocked";
  if (risk >= 70) return "Critical";
  if (risk >= 40) return "Watch";
  return "Healthy";
};

const getSeverity = (probability, impact) => {
  const value = Math.round((probability * impact) / 100);

  if (value >= 75) return "Critical";
  if (value >= 50) return "High";
  if (value >= 30) return "Medium";
  return "Low";
};

const getRiskCategory = (company) => {
  if (company.esg?.score < 55) return "ESG Risk";
  if (company.customer?.dso > 100) return "Credit Risk";
  if (company.supplier?.risk > 70) return "Supplier Risk";
  if (company.reputation?.score < 55) return "Reputation Risk";
  return "Operational Risk";
};

const getExpectedLoss = (company) => {
  const exposure = company.exposure || 0;
  const probability = company.risk || 0;
  const lossGivenDefault = company.status === "Blocked" ? 0.72 : 0.45;

  return Math.round(exposure * (probability / 100) * lossGivenDefault);
};

export const riskCompanies = companies.map((company) => {
  const probability = company.risk || 0;
  const impact = Math.min(
    100,
    Math.round(((company.exposure || 0) / 2000000) * 100)
  );

  const expectedLoss = getExpectedLoss(company);
  const riskClass = getRiskClass(company.risk);
  const severity = getSeverity(probability, impact);

  return {
    id: company.id,
    name: company.name,
    sector: company.sector,
    region: company.region,
    province: company.province,
    owner: company.owner,

    score: company.score,
    risk: company.risk,
    riskClass,
    status: company.status,

    probability,
    impact,
    severity,
    category: getRiskCategory(company),

    exposure: company.exposure,
    expectedLoss,

    dso: company.customer?.dso || company.dso || 0,
    ageing90: company.customer?.ageing?.days90 || company.ageing?.days90 || 0,

    digitalTwin: company.digitalTwin,
    scorecard: company.scorecard,

    matrix: {
      x: impact,
      y: probability,
    },

    aiPriority:
      riskClass === "Blocked"
        ? "Blocco"
        : riskClass === "Critical"
          ? "Critica"
          : riskClass === "Watch"
            ? "Media"
            : "Ordinaria",

    aiInsight:
      company.ai?.riskInsight ||
      company.aiInsight ||
      `Profilo ${riskClass}: esposizione pari a ${formatCurrency(
        company.exposure
      )}, rischio ${company.risk}/100 e perdita attesa stimata pari a ${formatCurrency(
        expectedLoss
      )}.`,

    mitigationPlan:
      company.ai?.mitigationPlan ||
      company.actions || [
        riskClass === "Healthy"
          ? "Mantenere monitoraggio ordinario"
          : "Attivare presidio rischio dedicato",
        riskClass === "Critical" || riskClass === "Blocked"
          ? "Bloccare extra-plafond e richiedere piano di rientro"
          : "Monitorare ageing e scoring mensile",
        "Aggiornare Digital Twin e Scorecard 360",
      ],

    timeline:
      company.timeline || [
        "Aggiornamento score rischio",
        "Verifica esposizione e ageing",
        "Ricalcolo perdita attesa",
      ],
  };
});

export const riskKpis = {
  totalCompanies: riskCompanies.length,
  healthy: riskCompanies.filter((item) => item.riskClass === "Healthy").length,
  watch: riskCompanies.filter((item) => item.riskClass === "Watch").length,
  critical: riskCompanies.filter((item) => item.riskClass === "Critical").length,
  blocked: riskCompanies.filter((item) => item.riskClass === "Blocked").length,
  averageRisk: Math.round(
    riskCompanies.reduce((sum, item) => sum + item.risk, 0) / riskCompanies.length
  ),
  totalExposure: riskCompanies.reduce((sum, item) => sum + item.exposure, 0),
  expectedLoss: riskCompanies.reduce((sum, item) => sum + item.expectedLoss, 0),
};

export const riskHeatmap = riskCompanies.map((company) => ({
  id: company.id,
  label: company.name,
  x: company.impact,
  y: company.probability,
  value: company.expectedLoss,
  severity: company.severity,
  status: company.riskClass,
  category: company.category,
}));

export const riskCategories = [
  "Credit Risk",
  "Supplier Risk",
  "ESG Risk",
  "Reputation Risk",
  "Operational Risk",
].map((category) => ({
  label: category,
  value: riskCompanies.filter((company) => company.category === category).length,
}));

export const riskAlerts = riskCompanies
  .filter(
    (company) =>
      company.riskClass === "Critical" ||
      company.riskClass === "Blocked" ||
      company.expectedLoss > 300000
  )
  .sort((a, b) => b.expectedLoss - a.expectedLoss)
  .slice(0, 8)
  .map((company) => ({
    id: company.id,
    title: company.name,
    severity: company.riskClass,
    description: `${company.category} · rischio ${company.risk}/100 · perdita attesa ${formatCurrency(
      company.expectedLoss
    )}`,
    action:
      company.riskClass === "Blocked"
        ? "Blocco operativo e collection legale"
        : "Escalation Risk Manager e piano mitigazione",
  }));

export const riskTrend = [
  { label: "Gen", value: 41 },
  { label: "Feb", value: 43 },
  { label: "Mar", value: 46 },
  { label: "Apr", value: 48 },
  { label: "Mag", value: 47 },
  { label: "Giu", value: riskKpis.averageRisk },
];

export const riskEnterpriseDataset = {
  companies: riskCompanies,
  kpis: riskKpis,
  heatmap: riskHeatmap,
  categories: riskCategories,
  alerts: riskAlerts,
  trend: riskTrend,

  getById(id) {
    return riskCompanies.find((company) => company.id === id) || null;
  },

  getCritical() {
    return riskCompanies.filter(
      (company) =>
        company.riskClass === "Critical" || company.riskClass === "Blocked"
    );
  },

  getByCategory(category) {
    return riskCompanies.filter((company) => company.category === category);
  },
};

export default riskEnterpriseDataset;