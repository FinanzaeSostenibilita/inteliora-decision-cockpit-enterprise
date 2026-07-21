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

const getRevenue = (company) =>
  safeNumber(
    company?.revenue ??
      company?.fatturato ??
      company?.financials?.revenue ??
      company?.financials?.fatturato
  );

const getEbitda = (company) =>
  safeNumber(company?.ebitda ?? company?.financials?.ebitda);

const getRisk = (company) =>
  safeNumber(
    company?.riskScore ??
      company?.risk?.score ??
      company?.risk?.value ??
      company?.scorecard?.riskScore
  );

const getScore = (company) =>
  safeNumber(
    company?.score ??
      company?.ratingScore ??
      company?.scorecard?.score ??
      company?.risk?.score
  );

const getEsg = (company) =>
  safeNumber(
    company?.esgScore ??
      company?.esg?.score ??
      company?.scorecard?.esgScore
  );

const getPotential = (company) =>
  safeNumber(
    company?.commercialPotential ??
      company?.potential ??
      company?.customer?.potential ??
      company?.scorecard?.commercialPotential
  );

const getAlerts = (company) =>
  safeArray(company?.alerts ?? company?.risk?.alerts ?? company?.earlyWarnings);

const buildKpis = (companies) => {
  const revenues = companies.map(getRevenue);
  const ebitdas = companies.map(getEbitda);
  const risks = companies.map(getRisk).filter((value) => value > 0);
  const scores = companies.map(getScore).filter((value) => value > 0);
  const esgScores = companies.map(getEsg).filter((value) => value > 0);
  const potentials = companies.map(getPotential).filter((value) => value > 0);
  const alerts = companies.flatMap(getAlerts);

  const totalRevenue = sum(revenues);
  const totalEbitda = sum(ebitdas);

  return {
    companies: companies.length,
    totalRevenue,
    totalEbitda,
    ebitdaMargin: totalRevenue > 0 ? round((totalEbitda / totalRevenue) * 100, 1) : 0,
    averageRisk: round(average(risks), 1),
    averageScore: round(average(scores), 1),
    averageEsg: round(average(esgScores), 1),
    averagePotential: round(average(potentials), 1),
    criticalCompanies: companies.filter((company) => getRisk(company) >= 75).length,
    opportunityCompanies: companies.filter(
      (company) => getPotential(company) >= 70 && getRisk(company) <= 60
    ).length,
    alerts: alerts.length,
  };
};

const buildSuggestedPrompts = () => [
  {
    id: "portfolio-risk",
    title: "Analizza il rischio del portafoglio",
    prompt:
      "Analizza il portafoglio aziende, evidenzia rischi critici, esposizioni e priorità operative.",
    category: "Risk Intelligence",
  },
  {
    id: "customer-opportunity",
    title: "Trova opportunità commerciali",
    prompt:
      "Individua clienti con alto potenziale commerciale, rischio sostenibile e azioni di up-selling.",
    category: "Customer Intelligence",
  },
  {
    id: "board-report",
    title: "Prepara sintesi per CdA",
    prompt:
      "Genera una sintesi executive per CdA con KPI, alert, trend e decisioni consigliate.",
    category: "Executive Cockpit",
  },
  {
    id: "scorecard-gap",
    title: "Valuta gap scorecard",
    prompt:
      "Analizza scorecard 360, gap ESG, reputazione, rischio legale e solidità finanziaria.",
    category: "Scorecard 360",
  },
  {
    id: "supplier-risk",
    title: "Simula Supplier Risk Radar",
    prompt:
      "Identifica fornitori o controparti con segnali di deterioramento e impatto operativo.",
    category: "Early Warning",
  },
  {
    id: "cash-flow",
    title: "Prevedi impatto cash flow",
    prompt:
      "Stima impatto di rischio clienti, DPO e marginalità sul cash flow previsionale.",
    category: "Predictive Finance",
  },
];

const buildCompanyLinks = (companies) =>
  companies.slice(0, 12).map((company) => ({
    id: company.id,
    name: getCompanyName(company),
    sector: getCompanySector(company),
    score: getScore(company),
    risk: getRisk(company),
    revenue: getRevenue(company),
    targetModule:
      getRisk(company) >= 65
        ? "Risk Intelligence"
        : getPotential(company) >= 70
          ? "Customer Intelligence"
          : "Scorecard 360",
  }));

const buildAdvisorResponses = (companies, kpis) => {
  const criticalCompanies = companies
    .filter((company) => getRisk(company) >= 65)
    .sort((a, b) => getRisk(b) - getRisk(a))
    .slice(0, 5);

  const opportunityCompanies = companies
    .filter((company) => getPotential(company) >= 70 && getRisk(company) <= 60)
    .sort((a, b) => getPotential(b) - getPotential(a))
    .slice(0, 5);

  return [
    {
      id: "response-risk",
      promptId: "portfolio-risk",
      title: "Analisi rischio portafoglio",
      summary: `Il portafoglio mostra rischio medio pari a ${kpis.averageRisk}/100, con ${kpis.criticalCompanies} aziende in area critica e ${kpis.alerts} alert complessivi.`,
      confidence: 92,
      tables: [
        {
          title: "Prime posizioni per rischio",
          columns: ["Azienda", "Settore", "Rischio", "Score"],
          rows: criticalCompanies.map((company) => [
            getCompanyName(company),
            getCompanySector(company),
            getRisk(company),
            getScore(company),
          ]),
        },
      ],
      recommendations: [
        "Validare le posizioni con rischio superiore a 65/100.",
        "Aprire escalation sulle aziende con alert critici.",
        "Incrociare rischio credito, eventi negativi e trend economico-finanziario.",
      ],
    },
    {
      id: "response-opportunity",
      promptId: "customer-opportunity",
      title: "AI Opportunity Finder",
      summary: `${kpis.opportunityCompanies} aziende presentano alto potenziale commerciale e rischio sostenibile. Priorità su up-selling, cross-selling e aumento share of wallet.`,
      confidence: 88,
      tables: [
        {
          title: "Opportunità commerciali prioritarie",
          columns: ["Azienda", "Settore", "Potenziale", "Rischio"],
          rows: opportunityCompanies.map((company) => [
            getCompanyName(company),
            getCompanySector(company),
            getPotential(company),
            getRisk(company),
          ]),
        },
      ],
      recommendations: [
        "Attivare campagna commerciale sui clienti con potenziale superiore a 70/100.",
        "Segmentare offerte per settore e marginalità.",
        "Evitare incremento esposizione su clienti con rischio superiore a 60/100.",
      ],
    },
    {
      id: "response-board",
      promptId: "board-report",
      title: "Executive Board Brief",
      summary: `Il portafoglio aggrega ${kpis.companies} aziende, ricavi complessivi pari a ${round(
        kpis.totalRevenue / 1000000,
        1
      )}M€ ed EBITDA margin medio del ${kpis.ebitdaMargin}%.`,
      confidence: 90,
      tables: [
        {
          title: "KPI executive",
          columns: ["Indicatore", "Valore"],
          rows: [
            ["Aziende monitorate", kpis.companies],
            ["Score medio", kpis.averageScore],
            ["Rischio medio", kpis.averageRisk],
            ["ESG medio", kpis.averageEsg],
            ["Alert", kpis.alerts],
          ],
        },
      ],
      recommendations: [
        "Concentrare il CdA su rischio, marginalità e opportunità commerciali.",
        "Preparare board report mensile con trend e azioni.",
        "Collegare alert ad owner interni e scadenze operative.",
      ],
    },
  ];
};

const buildActionPlans = (kpis) => [
  {
    id: "risk-mitigation-plan",
    title: "Piano mitigazione rischio",
    owner: "Risk Manager",
    priority: kpis.criticalCompanies > 0 ? "critical" : "high",
    steps: [
      "Classificare aziende sopra soglia rischio 65/100.",
      "Verificare alert, eventi negativi ed esposizione economica.",
      "Definire azioni: riduzione esposizione, revisione termini, watchlist.",
      "Aggiornare board report con stato avanzamento.",
    ],
  },
  {
    id: "commercial-growth-plan",
    title: "Piano opportunità commerciali",
    owner: "Direzione Commerciale",
    priority: "high",
    steps: [
      "Selezionare aziende con potenziale commerciale superiore a 70/100.",
      "Separare clienti sani, da monitorare e critici.",
      "Attivare campagne up-selling e cross-selling.",
      "Misurare conversione e incremento portafoglio.",
    ],
  },
  {
    id: "data-quality-plan",
    title: "Piano qualità dati",
    owner: "Data Owner",
    priority: "medium",
    steps: [
      "Verificare completezza campi score, ESG, rischio e potenziale.",
      "Normalizzare anagrafiche, settori e relazioni.",
      "Collegare dati interni CRM/ERP con fonti esterne.",
      "Aggiornare indicatori e regole di scoring.",
    ],
  },
];

const buildExports = () => [
  {
    id: "board-report-html",
    label: "Board Report HTML",
    format: "HTML",
    description: "Report executive con KPI, insight AI, alert e azioni operative.",
  },
  {
    id: "risk-watchlist-csv",
    label: "Risk Watchlist CSV",
    format: "CSV",
    description: "Elenco aziende da monitorare con rischio, score e alert.",
  },
  {
    id: "customer-opportunities-csv",
    label: "Customer Opportunities CSV",
    format: "CSV",
    description: "Lista opportunità commerciali con potenziale e priorità.",
  },
  {
    id: "advisor-summary-txt",
    label: "AI Advisor Summary TXT",
    format: "TXT",
    description: "Sintesi testuale pronta per condivisione interna.",
  },
];

const buildConversation = (responses) => [
  {
    id: "assistant-welcome",
    role: "assistant",
    content:
      "Benvenuto in Inteliora® AI Advisor. Posso analizzare rischio, clienti, scorecard, alert e opportunità operative del portafoglio.",
    timestamp: new Date().toISOString(),
  },
  {
    id: "user-demo",
    role: "user",
    content: "Prepara una sintesi executive con rischi e opportunità prioritarie.",
    timestamp: new Date().toISOString(),
  },
  {
    id: "assistant-demo",
    role: "assistant",
    content: responses[2]?.summary ?? "Sintesi executive generata sul portafoglio demo.",
    timestamp: new Date().toISOString(),
  },
];

const buildAiInsights = (kpis) => [
  {
    type: "advisor",
    title: "AI Decision Support",
    message: `AI Advisor ha individuato ${kpis.criticalCompanies} criticità e ${kpis.opportunityCompanies} opportunità commerciali.`,
    priority: "high",
  },
  {
    type: "portfolio",
    title: "Portafoglio analizzato",
    message: `${kpis.companies} aziende monitorate con score medio ${kpis.averageScore}/100.`,
    priority: "medium",
  },
  {
    type: "automation",
    title: "Azioni operative",
    message: "Sono disponibili piani d'azione per rischio, crescita commerciale e qualità dati.",
    priority: "medium",
  },
];

const buildSuggestedActions = (kpis) => [
  {
    label: "Genera Board Report",
    description: "Crea sintesi executive con KPI, rischi, opportunità e piano d'azione.",
    priority: "high",
  },
  {
    label: "Crea Watchlist Automatica",
    description: `${kpis.criticalCompanies} aziende da inserire in monitoraggio prioritario.`,
    priority: kpis.criticalCompanies > 0 ? "critical" : "medium",
  },
  {
    label: "Avvia Opportunity Finder",
    description: `${kpis.opportunityCompanies} aziende con potenziale commerciale elevato.`,
    priority: "medium",
  },
];

export const getAiAdvisorAdapterData = () => {
  const companies = getRepositoryCompanies();

  const filteredCompanies =
    typeof companyFilters.filterActiveCompanies === "function"
      ? companyFilters.filterActiveCompanies(companies)
      : companies;

  const kpis =
    typeof companyAggregations.getAiAdvisorKpis === "function"
      ? companyAggregations.getAiAdvisorKpis(filteredCompanies)
      : buildKpis(filteredCompanies);

  const responses = buildAdvisorResponses(filteredCompanies, kpis);

  return {
    meta: {
      module: "AI Advisor",
      source: "master/companies.js",
      generatedAt: new Date().toISOString(),
      records: filteredCompanies.length,
    },
    kpis,
    suggestedPrompts: buildSuggestedPrompts(),
    conversation: buildConversation(responses),
    advisorResponses: responses,
    actionPlans: buildActionPlans(kpis),
    exports: buildExports(),
    companyLinks: buildCompanyLinks(filteredCompanies),
    aiInsights: buildAiInsights(kpis),
    suggestedActions: buildSuggestedActions(kpis),
  };
};

export const aiAdvisorAdapter = {
  getAiAdvisorAdapterData,
};

export default aiAdvisorAdapter;