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

const clamp = (value, min = 0, max = 100) =>
  Math.max(min, Math.min(max, safeNumber(value)));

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

const getCompanyRegion = (company) =>
  company?.region ??
  company?.area ??
  company?.location?.region ??
  company?.anagrafica?.regione ??
  "Italia";

const getRevenue = (company) =>
  safeNumber(
    company?.revenue ??
      company?.fatturato ??
      company?.financials?.revenue ??
      company?.financials?.fatturato
  );

const getEbitda = (company) =>
  safeNumber(company?.ebitda ?? company?.financials?.ebitda);

const getScore = (company) =>
  clamp(
    company?.score ??
      company?.ratingScore ??
      company?.scorecard?.score ??
      company?.risk?.score,
    0,
    100
  );

const getRisk = (company) =>
  clamp(
    company?.riskScore ??
      company?.risk?.score ??
      company?.risk?.value ??
      company?.scorecard?.riskScore,
    0,
    100
  );

const getEsg = (company) =>
  clamp(
    company?.esgScore ??
      company?.esg?.score ??
      company?.scorecard?.esgScore,
    0,
    100
  );

const getReputation = (company) =>
  clamp(
    company?.reputationScore ??
      company?.reputation?.score ??
      company?.scorecard?.reputationScore,
    0,
    100
  );

const getLegalRisk = (company) =>
  clamp(
    company?.legalRisk ??
      company?.legal?.risk ??
      company?.scorecard?.legalRisk,
    0,
    100
  );

const getCommercialPotential = (company) =>
  clamp(
    company?.commercialPotential ??
      company?.potential ??
      company?.customer?.potential ??
      company?.scorecard?.commercialPotential,
    0,
    100
  );

const getFinancialStrength = (company) => {
  const explicit =
    company?.financialStrength ??
    company?.financials?.strength ??
    company?.scorecard?.financialStrength;

  if (explicit !== undefined && explicit !== null) return clamp(explicit);

  const revenue = getRevenue(company);
  const ebitda = getEbitda(company);
  const margin = revenue > 0 ? (ebitda / revenue) * 100 : 0;

  return clamp(50 + margin * 3);
};

const getRatingClass = (score) => {
  const value = safeNumber(score);

  if (value >= 85) return "A";
  if (value >= 75) return "B+";
  if (value >= 65) return "B";
  if (value >= 55) return "C+";
  if (value >= 45) return "C";
  return "D";
};

const buildScoreBreakdown = (company) => {
  const financial = getFinancialStrength(company);
  const risk = 100 - getRisk(company);
  const esg = getEsg(company);
  const reputation = getReputation(company);
  const legal = 100 - getLegalRisk(company);
  const commercial = getCommercialPotential(company);

  return [
    { label: "Solidità finanziaria", value: round(financial, 1), weight: 30 },
    { label: "Rischio credito", value: round(risk, 1), weight: 25 },
    { label: "ESG", value: round(esg, 1), weight: 15 },
    { label: "Reputazione", value: round(reputation, 1), weight: 10 },
    { label: "Rischio legale", value: round(legal, 1), weight: 10 },
    { label: "Potenziale commerciale", value: round(commercial, 1), weight: 10 },
  ];
};

const calculateCompositeScore = (company) => {
  const explicitScore = getScore(company);
  if (explicitScore > 0) return explicitScore;

  const breakdown = buildScoreBreakdown(company);

  return round(
    breakdown.reduce((total, item) => total + item.value * (item.weight / 100), 0),
    1
  );
};

const buildGauge = (company) => {
  const score = calculateCompositeScore(company);

  return {
    value: score,
    max: 100,
    ratingClass: getRatingClass(score),
    label: "Score 360°",
    status:
      score >= 75
        ? "Affidabile"
        : score >= 60
          ? "Monitoraggio"
          : "Critico",
  };
};

const buildRadarBenchmark = (company) => {
  const companyValues = {
    financial: getFinancialStrength(company),
    risk: 100 - getRisk(company),
    esg: getEsg(company),
    reputation: getReputation(company),
    legal: 100 - getLegalRisk(company),
    commercial: getCommercialPotential(company),
  };

  return [
    {
      axis: "Finanza",
      company: round(companyValues.financial, 1),
      benchmark: 68,
    },
    {
      axis: "Rischio",
      company: round(companyValues.risk, 1),
      benchmark: 64,
    },
    {
      axis: "ESG",
      company: round(companyValues.esg, 1),
      benchmark: 61,
    },
    {
      axis: "Reputazione",
      company: round(companyValues.reputation, 1),
      benchmark: 66,
    },
    {
      axis: "Legale",
      company: round(companyValues.legal, 1),
      benchmark: 70,
    },
    {
      axis: "Commerciale",
      company: round(companyValues.commercial, 1),
      benchmark: 63,
    },
  ];
};

const buildTrend = (company) => {
  const sourceTrend =
    company?.scoreTrend12m ??
    company?.scorecard?.trend12m ??
    company?.trends?.score;

  if (Array.isArray(sourceTrend) && sourceTrend.length > 0) {
    return sourceTrend.map((item, index) => ({
      label: item?.label ?? item?.month ?? `M${index + 1}`,
      score: safeNumber(item?.score ?? item?.value),
      risk: safeNumber(item?.risk ?? getRisk(company)),
      esg: safeNumber(item?.esg ?? getEsg(company)),
    }));
  }

  const baseScore = calculateCompositeScore(company);
  const baseRisk = getRisk(company);
  const baseEsg = getEsg(company);

  return ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"].map(
    (month, index) => ({
      label: month,
      score: round(baseScore - 3 + index * 0.45 + Math.sin(index / 2), 1),
      risk: round(baseRisk + Math.cos(index / 2) * 1.8, 1),
      esg: round(baseEsg - 1.5 + index * 0.25, 1),
    })
  );
};

const buildCompanyScorecard = (company) => {
  const score = calculateCompositeScore(company);

  return {
    id: company.id,
    name: getCompanyName(company),
    sector: getCompanySector(company),
    region: getCompanyRegion(company),
    revenue: getRevenue(company),
    ebitda: getEbitda(company),
    score,
    ratingClass: getRatingClass(score),
    gauge: buildGauge(company),
    breakdown: buildScoreBreakdown(company),
    radarBenchmark: buildRadarBenchmark(company),
    trend12m: buildTrend(company),
    kpis: {
      financialStrength: round(getFinancialStrength(company), 1),
      riskScore: round(getRisk(company), 1),
      esgScore: round(getEsg(company), 1),
      reputationScore: round(getReputation(company), 1),
      legalRisk: round(getLegalRisk(company), 1),
      commercialPotential: round(getCommercialPotential(company), 1),
    },
  };
};

const buildKpis = (companies) => {
  const scorecards = companies.map(buildCompanyScorecard);
  const scores = scorecards.map((item) => item.score);

  return {
    monitoredCompanies: companies.length,
    averageScore: round(average(scores), 1),
    topScore: round(Math.max(...scores, 0), 1),
    weakScorecards: scorecards.filter((item) => item.score < 55).length,
    investmentGrade: scorecards.filter((item) => item.score >= 75).length,
    averageEsg: round(average(companies.map(getEsg).filter((value) => value > 0)), 1),
    averageRisk: round(average(companies.map(getRisk).filter((value) => value > 0)), 1),
    averageCommercialPotential: round(
      average(companies.map(getCommercialPotential).filter((value) => value > 0)),
      1
    ),
  };
};

const buildScoreDistribution = (scorecards) => {
  const buckets = [
    { label: "A", min: 85, max: 100, value: 0 },
    { label: "B+", min: 75, max: 84.99, value: 0 },
    { label: "B", min: 65, max: 74.99, value: 0 },
    { label: "C+", min: 55, max: 64.99, value: 0 },
    { label: "C", min: 45, max: 54.99, value: 0 },
    { label: "D", min: 0, max: 44.99, value: 0 },
  ];

  scorecards.forEach((item) => {
    const bucket = buckets.find(
      (entry) => item.score >= entry.min && item.score <= entry.max
    );

    if (bucket) bucket.value += 1;
  });

  return buckets;
};

const buildScorecardTable = (companies) =>
  companies
    .map(buildCompanyScorecard)
    .sort((a, b) => b.score - a.score);

const buildSelectedCompany = (scorecards) => {
  if (!scorecards.length) return null;

  return scorecards[0];
};

const buildAiInsights = (kpis) => [
  {
    type: "scorecard",
    title: "Score medio portafoglio",
    message: `Score medio pari a ${kpis.averageScore}/100 su ${kpis.monitoredCompanies} aziende analizzate.`,
    priority: "high",
  },
  {
    type: "rating",
    title: "Classe investment grade",
    message: `${kpis.investmentGrade} aziende superano la soglia score 75/100.`,
    priority: "medium",
  },
  {
    type: "weakness",
    title: "Scorecard deboli",
    message:
      kpis.weakScorecards > 0
        ? `${kpis.weakScorecards} scorecard richiedono azioni correttive prioritarie.`
        : "Nessuna scorecard sotto soglia critica.",
    priority: kpis.weakScorecards > 0 ? "critical" : "medium",
  },
];

const buildSuggestedActions = (kpis) => [
  {
    label: "Apri dettaglio scorecard",
    description: "Analizza breakdown score, KPI e benchmark radar della singola azienda.",
    priority: "high",
  },
  {
    label: "Verifica score deboli",
    description: `${kpis.weakScorecards} aziende sotto soglia da monitorare.`,
    priority: kpis.weakScorecards > 0 ? "critical" : "medium",
  },
  {
    label: "Aggiorna benchmark settoriale",
    description: "Confronta solidità finanziaria, ESG, reputazione e potenziale commerciale.",
    priority: "medium",
  },
];

export const getScorecardAdapterData = () => {
  const companies = getRepositoryCompanies();

  const filteredCompanies =
    typeof companyFilters.filterActiveCompanies === "function"
      ? companyFilters.filterActiveCompanies(companies)
      : companies;

  const kpis =
    typeof companyAggregations.getScorecardKpis === "function"
      ? companyAggregations.getScorecardKpis(filteredCompanies)
      : buildKpis(filteredCompanies);

  const scorecards = buildScorecardTable(filteredCompanies);

  return {
    meta: {
      module: "Scorecard 360",
      source: "master/companies.js",
      generatedAt: new Date().toISOString(),
      records: filteredCompanies.length,
    },
    kpis,
    selectedCompany: buildSelectedCompany(scorecards),
    scorecards,
    scoreDistribution: buildScoreDistribution(scorecards),
    aiInsights: buildAiInsights(kpis),
    suggestedActions: buildSuggestedActions(kpis),
  };
};

export const scorecardAdapter = {
  getScorecardAdapterData,
};

export default scorecardAdapter;