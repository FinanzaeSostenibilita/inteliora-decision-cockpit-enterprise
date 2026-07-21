const clamp = (value, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : min));
const sum = (rows, selector) => rows.reduce((total, row) => total + Number(selector(row) || 0), 0);
const avg = (rows, selector) => rows.length ? sum(rows, selector) / rows.length : 0;
const weightedAvg = (rows, valueSelector, weightSelector) => {
  const weight = sum(rows, weightSelector);
  if (!weight) return Math.round(avg(rows, valueSelector));
  return Math.round(rows.reduce((total, row) => total + Number(valueSelector(row) || 0) * Number(weightSelector(row) || 0), 0) / weight);
};

function latestYearValue(company, key) {
  const yearly = Array.isArray(company.yearly) ? company.yearly : [];
  const latest = yearly.slice().sort((a, b) => Number(b.year || 0) - Number(a.year || 0))[0] || {};
  return Number(company[key] ?? latest[key] ?? 0);
}

function inferStatus(company) {
  const score = Number(company.score || 0);
  const risk = Number(company.risk || 0);
  if (score < 45 || risk >= 72) return 'blocked';
  if (score < 58 || risk >= 64) return 'watch';
  return 'active';
}

function inferSegment(company) {
  const revenue = Number(company.revenue || 0);
  if (revenue >= 50000000) return 'Large Corporate';
  if (revenue >= 20000000) return 'Mid Corporate';
  if (revenue >= 10000000) return 'Corporate PMI';
  return 'SME';
}

function buildOperationalMetrics(company) {
  const revenue = latestYearValue(company, 'revenue');
  const ebitda = latestYearValue(company, 'ebitda');
  const score = clamp(company.score || 60, 0, 100);
  const risk = clamp(company.risk || 55, 0, 100);
  const esg = clamp(company.esg || 62, 0, 100);
  const creditLimit = Number(company.creditLimit || revenue * 0.035 || 0);
  const exposure = Math.round(creditLimit * clamp(risk / 100 + 0.35, 0.55, 1.18));
  const overdue = Math.round(creditLimit * clamp((risk - 34) / 210, 0.025, 0.22));
  const dueSoon = Math.round(exposure * 0.36);
  const expectedLoss = Math.round(creditLimit * clamp(((100 - score) / 100) * 0.18 + (risk / 100) * 0.04, 0.015, 0.18));
  const dso = Math.round(clamp(38 + risk * 0.42 - score * 0.12, 32, 92));
  const retention = Math.round(clamp(96 - risk * 0.34 + score * 0.08, 55, 98));
  const commercialPotential = Math.round(clamp(30 + score * 0.35 + esg * 0.12 + Math.min(revenue / 1000000, 60) * 0.32 - risk * 0.18, 18, 96));
  const bankabilityScore = Math.round(clamp(score * 0.45 + (100 - risk) * 0.24 + Math.min((ebitda / Math.max(revenue, 1)) * 100, 25) * 1.1 + esg * 0.12, 10, 96));
  const privateDebtReadiness = Math.round(clamp(bankabilityScore + (revenue >= 20000000 ? 8 : -6) + (ebitda >= 1500000 ? 6 : -7), 8, 96));
  return { revenue, ebitda, score, risk, esg, creditLimit, exposure, overdue, dueSoon, expectedLoss, dso, retention, commercialPotential, bankabilityScore, privateDebtReadiness };
}

export function enrichBusinessEntity(company) {
  const metrics = buildOperationalMetrics(company);
  return {
    ...company,
    ...metrics,
    status: company.status || inferStatus({ ...company, ...metrics }),
    segment: company.segment || inferSegment({ ...company, ...metrics }),
    aiPriority: metrics.risk >= 70 || metrics.score < 50 ? 'Mitigazione rischio' : metrics.commercialPotential >= 72 ? 'Sviluppo commerciale' : 'Monitoraggio ordinario',
    moduleFlags: {
      executive: true,
      credit: metrics.creditLimit > 0 || metrics.overdue > 0,
      customer: metrics.commercialPotential >= 45,
      supplier: String(company.type || '').toLowerCase().includes('fornitore'),
      cfo: metrics.revenue > 0 || metrics.ebitda !== 0,
      esg: metrics.esg > 0,
      geo: Boolean(company.region || company.city),
      ai: true
    }
  };
}

function buildTrend(entities) {
  const years = [...new Set(entities.flatMap(entity => (entity.yearly || []).map(item => item.year)))].sort((a, b) => a - b).slice(-6);
  return years.map((year, index) => {
    const rows = entities.map(entity => (entity.yearly || []).find(item => item.year === year)).filter(Boolean);
    return {
      year,
      revenue: sum(rows, row => row.revenue),
      ebitda: sum(rows, row => row.ebitda),
      profit: sum(rows, row => row.profit),
      exposure: Math.round(sum(entities, entity => entity.exposure) * clamp(0.82 + index * 0.045, 0.78, 1.12)),
      expectedLoss: Math.round(sum(entities, entity => entity.expectedLoss) * clamp(0.76 + index * 0.052, 0.72, 1.10))
    };
  });
}

function aggregateBy(entities, key, valueKey = 'revenue', limit = 8) {
  const grouped = entities.reduce((acc, entity) => {
    const label = entity[key] || 'N/D';
    acc[label] = acc[label] || { label, value: 0, count: 0, exposure: 0, risk: 0 };
    acc[label].value += Number(entity[valueKey] || 0);
    acc[label].exposure += Number(entity.exposure || 0);
    acc[label].risk += Number(entity.risk || 0);
    acc[label].count += 1;
    return acc;
  }, {});
  return Object.values(grouped)
    .map(item => ({ ...item, avgRisk: Math.round(item.risk / Math.max(1, item.count)) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function buildUnifiedBusinessModel(companies = []) {
  const entities = companies.map(enrichBusinessEntity);
  const active = entities.filter(entity => entity.status !== 'inactive');
  const revenue = sum(active, entity => entity.revenue);
  const ebitda = sum(active, entity => entity.ebitda);
  const exposure = sum(active, entity => entity.exposure);
  const overdue = sum(active, entity => entity.overdue);
  const dueSoon = sum(active, entity => entity.dueSoon);
  const expectedLoss = sum(active, entity => entity.expectedLoss);
  const creditLimit = sum(active, entity => entity.creditLimit);
  const avgScore = weightedAvg(active, entity => entity.score, entity => entity.revenue || 1);
  const avgRisk = weightedAvg(active, entity => entity.risk, entity => entity.revenue || 1);
  const avgEsg = weightedAvg(active, entity => entity.esg, entity => entity.revenue || 1);
  const avgDso = Math.round(avg(active, entity => entity.dso));
  const retention = Math.round(avg(active, entity => entity.retention));
  const watchlist = active.filter(entity => entity.status === 'watch' || entity.status === 'blocked').sort((a, b) => b.risk - a.risk || a.score - b.score);
  const opportunities = active.filter(entity => entity.commercialPotential >= 72 && entity.risk < 64).sort((a, b) => b.commercialPotential - a.commercialPotential);
  const suppliers = active.filter(entity => entity.moduleFlags.supplier);
  const customers = active.filter(entity => !entity.moduleFlags.supplier);
  const financeReady = active.filter(entity => entity.privateDebtReadiness >= 68).sort((a, b) => b.privateDebtReadiness - a.privateDebtReadiness);

  return {
    version: 'M3.UNIFIED_BUSINESS_MODEL.1',
    generatedAt: new Date().toISOString(),
    entities,
    modules: {
      executive: { revenue, ebitda, margin: revenue ? ebitda / revenue * 100 : 0, avgScore, avgRisk, avgEsg, entities: active.length },
      credit: { creditLimit, exposure, overdue, dueSoon, expectedLoss, avgDso, watchlist: watchlist.length },
      customer: { customers: customers.length, retention, opportunities: opportunities.length, pipeline: Math.round(sum(opportunities, entity => entity.revenue) * 0.018) },
      supplier: { suppliers: suppliers.length, supplierRisk: Math.round(avg(suppliers, entity => entity.risk)) || Math.round(avgRisk * 0.88), criticalSuppliers: suppliers.filter(entity => entity.risk >= 64).length },
      finance: { bankability: Math.round(avg(active, entity => entity.bankabilityScore)), privateDebtReady: financeReady.length, capacity: Math.round(Math.max(0, ebitda * 3.1 - sum(active, entity => Math.max(entity.pfn || 0, 0)))) },
      esg: { avgEsg, esgGap: active.filter(entity => entity.esg < 62).length, strongProfiles: active.filter(entity => entity.esg >= 75).length },
      geo: { regions: new Set(active.map(entity => entity.region).filter(Boolean)).size, cities: new Set(active.map(entity => entity.city).filter(Boolean)).size },
      ai: { recommendations: watchlist.length + opportunities.length + financeReady.length, riskActions: watchlist.slice(0, 5), opportunityActions: opportunities.slice(0, 5) }
    },
    dimensions: {
      sectors: aggregateBy(active, 'sector', 'revenue', 10),
      regions: aggregateBy(active, 'region', 'revenue', 10),
      segments: aggregateBy(active, 'segment', 'revenue', 8),
      ratings: aggregateBy(active, 'rating', 'revenue', 8)
    },
    trend: buildTrend(active),
    lists: { watchlist, opportunities, financeReady, customers, suppliers }
  };
}

export function getModuleDataset(model, moduleName) {
  const source = model || buildUnifiedBusinessModel([]);
  switch (moduleName) {
    case 'credit':
      return source.lists.customers.map(entity => ({ id: entity.id, name: entity.name, score: entity.score, risk: entity.risk, dso: entity.dso, exposure: entity.exposure, overdue: entity.overdue, status: entity.status }));
    case 'customer':
      return source.lists.customers.map(entity => ({ id: entity.id, name: entity.name, revenue: entity.revenue, retention: entity.retention, potential: entity.commercialPotential, segment: entity.segment, risk: entity.risk }));
    case 'supplier':
      return source.lists.suppliers.map(entity => ({ id: entity.id, name: entity.name, sector: entity.sector, risk: entity.risk, esg: entity.esg, region: entity.region }));
    case 'finance':
      return source.entities.map(entity => ({ id: entity.id, name: entity.name, revenue: entity.revenue, ebitda: entity.ebitda, bankability: entity.bankabilityScore, privateDebtReadiness: entity.privateDebtReadiness }));
    case 'esg':
      return source.entities.map(entity => ({ id: entity.id, name: entity.name, esg: entity.esg, sector: entity.sector, region: entity.region, gap: Math.max(0, 70 - entity.esg) }));
    default:
      return source.entities;
  }
}
