export const companyStatusMeta = {
  Healthy: { label: "Healthy", color: "#35D06F", severity: 1 },
  Watch: { label: "Watch", color: "#FF8A00", severity: 2 },
  Critical: { label: "Critical", color: "#FF3B30", severity: 3 },
  Blocked: { label: "Blocked", color: "#5B6475", severity: 4 },
};

export const enterpriseCompanies = [
  {
    id: "CMP-001",
    name: "Alfa Meccanica Industriale S.p.A.",
    vat: "IT03845120961",
    legalForm: "S.p.A.",
    sector: "Meccanica",
    territory: "Lombardia",
    province: "Bergamo",
    owner: "Marta De Matteo",
    status: "Healthy",
    financial: { revenue: 42600000, ebitda: 6100000, ebitdaMargin: 14.3, netProfit: 1850000, cash: 2200000, pfnEbitda: 1.8, roi: 11.6, trend12m: [39, 40, 41, 41, 42, 43, 43, 44, 44, 45, 46, 47] },
    customer: { score: 86, dso: 48, dsoTarget: 55, benchmarkDso: 61, ageing: { current: 72, days30: 18, days60: 7, days90: 3 }, margin: 14.8, exposure: 890000, creditLimit: 1200000, retention: 94, potential: 82, crossSelling: ["Supplier Risk Radar", "ESG Gap Detector", "Bankability Score"], aiPriority: "Alta", matrix: { x: 78, y: 18 }, dsoTrend: [56, 54, 53, 51, 50, 49, 48] },
    risk: { score: 14, probability: 12, impact: 38, severity: "Low", category: "Credit", exposure: 890000, expectedLoss: 42720, heatmap: { x: 12, y: 38 }, alerts: ["Nessun evento negativo"], mitigation: ["Confermare plafond", "Monitoraggio trimestrale"] },
    scorecard: { score: 86, rating: "A-", financial: 84, esg: 78, reputation: 82, legal: 88, commercial: 85 },
    esg: { score: 78, environment: 74, social: 81, governance: 79, gap: "Medium" },
    digitalTwin: { id: "DT-ALFA-MECCANICA", nodes: { shareholders: 3, directors: 5, subsidiaries: 2, banks: 4, suppliers: 18, customers: 32 }, riskLinks: 1 },
    ai: { insight: "Cliente solido con puntualità superiore al benchmark e opportunità ESG/supplier monitoring.", actions: ["Proporre estensione plafond", "Attivare analisi ESG light", "Inserire in watchlist commerciale premium"] },
    timeline: ["Nuovo ordine quadro da €420K", "DSO in miglioramento", "Nessun evento negativo"]
  },
  {
    id: "CMP-002", name: "Nordest Packaging S.r.l.", vat: "IT04277140288", legalForm: "S.r.l.", sector: "Manifattura", territory: "Veneto", province: "Padova", owner: "Valeria Russo", status: "Watch",
    financial: { revenue: 18700000, ebitda: 1640000, ebitdaMargin: 8.8, netProfit: 420000, cash: 690000, pfnEbitda: 2.9, roi: 6.2, trend12m: [18,18,19,19,19,20,20,20,21,21,21,22] },
    customer: { score: 68, dso: 76, dsoTarget: 60, benchmarkDso: 64, ageing: { current: 51, days30: 27, days60: 14, days90: 8 }, margin: 8.7, exposure: 640000, creditLimit: 780000, retention: 81, potential: 74, crossSelling: ["Early Warning Radar", "Customer Value Matrix"], aiPriority: "Media", matrix: { x: 65, y: 42 }, dsoTrend: [63,66,68,71,73,75,76] },
    risk: { score: 38, probability: 36, impact: 54, severity: "Medium", category: "Credit", exposure: 640000, expectedLoss: 82944, heatmap: { x: 36, y: 54 }, alerts: ["DSO sopra target", "Ageing 60+ in aumento"], mitigation: ["Ridurre extra-fido", "Reminder collection"] },
    scorecard: { score: 68, rating: "BBB", financial: 65, esg: 62, reputation: 70, legal: 76, commercial: 74 }, esg: { score: 62, environment: 60, social: 65, governance: 61, gap: "High" }, digitalTwin: { id: "DT-NORDEST-PACKAGING", nodes: { shareholders: 2, directors: 3, subsidiaries: 0, banks: 3, suppliers: 14, customers: 22 }, riskLinks: 2 },
    ai: { insight: "Profilo commerciale valido ma con deterioramento del DSO.", actions: ["Rivedere termini pagamento", "Monitorare ageing 60+", "Aggiornare scorecard"] }, timeline: ["Aumento ageing", "Margine stabile", "Richiesta revisione condizioni"]
  }
];

const sectors = ["Alimentare", "Energia", "Edilizia", "Servizi B2B", "Tecnologia", "Retail", "Chimica", "Logistica", "Meccanica", "Manifattura"];
const territories = ["Campania", "Toscana", "Emilia-Romagna", "Lombardia", "Piemonte", "Lazio", "Puglia", "Sicilia", "Marche", "Veneto", "Liguria", "Abruzzo", "Umbria", "Calabria", "Sardegna"];
const owners = ["Marta De Matteo", "Valeria Russo", "Luca Ferri", "Giulia Romano", "Andrea Vitale", "Elena Costa"];
const baseNames = [
  "Tirreno Food Service S.p.A.", "Etruria Energy Solutions S.r.l.", "Adriatica Logistica Integrata S.r.l.", "Blue Retail Group S.p.A.",
  "Centro Chimica Applicata S.r.l.", "NovaTech Systems S.r.l.", "Sannio Edil Contract S.r.l.", "Green Valley Agrofood S.p.A.",
  "Ionio Marine Logistics S.r.l.", "Futura Servizi Integrati S.r.l.", "Ligure Componenti Navali S.p.A.", "Dolomiti Precision Tools S.r.l.",
  "Mediterranea Costruzioni S.r.l.", "Aurelia Pharma Supply S.r.l.", "Riviera Tech Retail S.p.A.", "Padana Impianti Industriali S.r.l.",
  "Sicula Energia Distribuzione S.r.l.", "Brianza Arredi Contract S.p.A.", "Umbra Servizi Digitali S.r.l.", "Marche Fashion Retail S.r.l.",
  "Calabria Biofood S.r.l.", "Piemonte Automation S.p.A.", "Sarda Impianti Energia S.r.l.", "Abruzzo Metal Works S.r.l.",
  "Friuli Cold Chain S.r.l.", "Molise Engineering Services S.r.l.", "Lucania Food Ingredients S.r.l.", "Lazio Facility Management S.p.A.",
  "Vesuvio Plast Components S.r.l.", "Torino Mobility Parts S.p.A.", "Romagna Bakery Industry S.r.l.", "Milano Cloud Services S.r.l.",
  "Apulia Building Materials S.r.l.", "Veneta Cosmetics Lab S.r.l.", "Campania Medical Devices S.p.A.", "Emilia Industrial Cleaning S.r.l.",
  "Alto Tirreno Nautica S.r.l.", "Italia Data Governance S.p.A."
];

function buildCompany(index, name) {
  const n = index + 3;
  const status = n % 13 === 0 ? "Blocked" : n % 5 === 0 ? "Critical" : n % 3 === 0 ? "Watch" : "Healthy";
  const riskScore = status === "Healthy" ? 10 + (n % 22) : status === "Watch" ? 38 + (n % 22) : status === "Critical" ? 68 + (n % 12) : 90 + (n % 7);
  const score = Math.max(24, 96 - riskScore + (n % 8));
  const dso = status === "Healthy" ? 38 + (n % 26) : status === "Watch" ? 76 + (n % 25) : status === "Critical" ? 112 + (n % 28) : 168 + (n % 28);
  const exposure = 210000 + n * 37000;
  const revenue = 8500000 + n * 1300000;
  const sector = sectors[n % sectors.length];
  const territory = territories[n % territories.length];
  return {
    id: `CMP-${String(n).padStart(3, "0")}`,
    name,
    vat: `IT${String(10000000000 + n * 73421).slice(0, 11)}`,
    legalForm: name.includes("S.p.A") ? "S.p.A." : "S.r.l.",
    sector,
    territory,
    province: territory,
    owner: owners[n % owners.length],
    status,
    financial: {
      revenue,
      ebitda: Math.round(revenue * (status === "Healthy" ? 0.145 : status === "Watch" ? 0.082 : status === "Critical" ? 0.045 : 0.018)),
      ebitdaMargin: status === "Healthy" ? 14.5 : status === "Watch" ? 8.2 : status === "Critical" ? 4.5 : 1.8,
      netProfit: Math.round(revenue * (status === "Healthy" ? 0.043 : status === "Watch" ? 0.019 : status === "Critical" ? 0.006 : -0.012)),
      cash: Math.round(revenue * (status === "Healthy" ? 0.055 : status === "Watch" ? 0.028 : status === "Critical" ? 0.014 : 0.006)),
      pfnEbitda: status === "Healthy" ? 1.4 + (n % 8) / 10 : status === "Watch" ? 2.7 + (n % 12) / 10 : status === "Critical" ? 4.2 + (n % 10) / 10 : 6.1 + (n % 10) / 10,
      roi: status === "Healthy" ? 10 + (n % 8) : status === "Watch" ? 5 + (n % 4) : status === "Critical" ? 2 + (n % 3) : 0,
      trend12m: Array.from({ length: 12 }, (_, i) => Math.round(revenue / 1000000 * (0.86 + i * 0.016)))
    },
    customer: {
      score, dso, dsoTarget: 60 + (n % 12), benchmarkDso: 66 + (n % 10),
      ageing: status === "Healthy" ? { current: 70, days30: 20, days60: 7, days90: 3 } : status === "Watch" ? { current: 45, days30: 29, days60: 17, days90: 9 } : status === "Critical" ? { current: 30, days30: 21, days60: 20, days90: 29 } : { current: 12, days30: 14, days60: 20, days90: 54 },
      margin: status === "Healthy" ? 12 + (n % 8) : status === "Watch" ? 6 + (n % 4) : status === "Critical" ? 3 + (n % 3) : 1.2,
      exposure, creditLimit: Math.round(exposure * (status === "Healthy" ? 1.55 : status === "Watch" ? 1.18 : status === "Critical" ? 0.95 : 0.65)),
      retention: status === "Healthy" ? 88 + (n % 10) : status === "Watch" ? 68 + (n % 12) : status === "Critical" ? 52 + (n % 9) : 34 + (n % 6),
      potential: status === "Healthy" ? 76 + (n % 20) : status === "Watch" ? 62 + (n % 18) : status === "Critical" ? 48 + (n % 12) : 30 + (n % 8),
      crossSelling: status === "Healthy" ? ["AI Opportunity Finder", "ESG Gap Detector", "Supplier Risk Radar"] : ["Early Warning Radar", "Predictive Cash Flow", "Legal & Reputation Monitor"],
      aiPriority: status === "Blocked" ? "Blocco" : status === "Critical" ? "Critica" : status === "Healthy" ? "Alta" : "Media",
      matrix: { x: status === "Healthy" ? 72 + (n % 24) : status === "Watch" ? 52 + (n % 22) : status === "Critical" ? 35 + (n % 18) : 10 + (n % 12), y: riskScore },
      dsoTrend: Array.from({ length: 7 }, (_, i) => Math.round(dso + (3 - i) * (status === "Healthy" ? 1 : -2)))
    },
    risk: {
      score: riskScore,
      probability: Math.min(96, riskScore + (n % 7) - 3),
      impact: status === "Healthy" ? 25 + (n % 28) : status === "Watch" ? 45 + (n % 26) : status === "Critical" ? 68 + (n % 20) : 88 + (n % 10),
      severity: status === "Healthy" ? "Low" : status === "Watch" ? "Medium" : status === "Critical" ? "High" : "Extreme",
      category: ["Credit", "Operational", "Supplier", "ESG", "Legal", "Reputation"][n % 6],
      exposure,
      expectedLoss: Math.round(exposure * (riskScore / 100) * 0.32),
      heatmap: { x: Math.min(96, riskScore), y: status === "Blocked" ? 92 : status === "Critical" ? 78 : status === "Watch" ? 58 : 34 },
      alerts: status === "Healthy" ? ["Nessun alert critico"] : ["DSO sopra target", "Ageing 60+ in aumento", "Esposizione da presidiare"],
      mitigation: status === "Healthy" ? ["Monitoraggio ordinario", "Conferma condizioni"] : status === "Watch" ? ["Limitare extra-fido", "Alert ageing"] : ["Blocco extra-plafond", "Piano di rientro", "Escalation Credit Manager"]
    },
    scorecard: { score, rating: score >= 85 ? "A" : score >= 75 ? "BBB" : score >= 60 ? "BB" : score >= 45 ? "B" : "CCC", financial: score - 2, esg: 55 + (n % 35), reputation: score + 1, legal: status === "Blocked" ? 38 : score, commercial: Math.max(30, score + 4) },
    esg: { score: 55 + (n % 38), environment: 50 + (n % 40), social: 52 + (n % 36), governance: 54 + (n % 34), gap: status === "Healthy" ? "Medium" : "High" },
    digitalTwin: { id: `DT-${name.replace(/[^A-Z0-9]/gi, "-").toUpperCase().slice(0, 28)}`, nodes: { shareholders: 1 + (n % 4), directors: 2 + (n % 5), subsidiaries: n % 3, banks: 2 + (n % 4), suppliers: 8 + (n % 24), customers: 14 + (n % 36) }, riskLinks: status === "Healthy" ? n % 2 : 2 + (n % 5) },
    ai: { insight: status === "Healthy" ? "Cliente sano con buon potenziale di sviluppo commerciale e rischio contenuto." : status === "Watch" ? "Cliente da monitorare per peggioramento degli incassi e rischio medio." : status === "Critical" ? "Cliente critico: necessaria mitigazione immediata dell'esposizione." : "Cliente bloccato: nuove operazioni solo con pagamento anticipato o garanzia.", actions: status === "Healthy" ? ["Proporre cross-selling", "Confermare plafond", "Aggiornare scorecard"] : status === "Watch" ? ["Monitorare DSO", "Rivedere termini", "Attivare reminder"] : ["Bloccare extra-plafond", "Richiedere piano rientro", "Escalation direzione crediti"] },
    timeline: status === "Healthy" ? ["Incassi regolari", "Ordini stabili", "Nessun evento negativo"] : ["DSO in aumento", "Ageing da presidiare", "Alert operativo attivo"]
  };
}

export const masterCompanies = [
  ...enterpriseCompanies,
  ...baseNames.map((name, index) => buildCompany(index, name)),
];

export function getCompanyById(companyId) {
  return masterCompanies.find((company) => company.id === companyId) || null;
}

export function formatEnterpriseCurrency(value) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value || 0);
}

export function getCompanyStatusMeta(status) {
  return companyStatusMeta[status] || companyStatusMeta.Watch;
}

export default masterCompanies;
