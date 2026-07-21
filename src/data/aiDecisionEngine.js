const clamp = (value, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : min));
const money = value => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(value || 0));

function rankEntities(entities = [], scoreFn) {
  return [...entities]
    .map(entity => ({ entity, decisionScore: Math.round(clamp(scoreFn(entity), 0, 100)) }))
    .sort((a, b) => b.decisionScore - a.decisionScore)
    .slice(0, 6);
}

export function buildAiDecisionEngine(businessModel) {
  const model = businessModel || { modules: {}, lists: {}, entities: [], dimensions: {} };
  const entities = model.entities || [];
  const credit = model.modules?.credit || {};
  const executive = model.modules?.executive || {};
  const finance = model.modules?.finance || {};
  const esg = model.modules?.esg || {};
  const customer = model.modules?.customer || {};
  const supplier = model.modules?.supplier || {};
  const watchlist = model.lists?.watchlist || [];
  const opportunities = model.lists?.opportunities || [];
  const financeReady = model.lists?.financeReady || [];
  const suppliers = model.lists?.suppliers || [];
  const avgRisk = Number(executive.avgRisk || 0);
  const avgScore = Number(executive.avgScore || 0);
  const avgEsg = Number(executive.avgEsg || 0);
  const overdueRatio = Number(credit.exposure || 0) ? Number(credit.overdue || 0) / Number(credit.exposure || 1) : 0;
  const margin = Number(executive.margin || 0);
  const intelligenceScore = Math.round(clamp(
    48 + avgScore * 0.18 + (100 - avgRisk) * 0.16 + avgEsg * 0.12 + margin * 0.8 - overdueRatio * 120,
    35,
    96
  ));

  const criticalRisks = rankEntities(watchlist, entity =>
    Number(entity.risk || 0) * 0.58 + (100 - Number(entity.score || 0)) * 0.30 + Number(entity.overdue || 0) / Math.max(1, Number(entity.exposure || 1)) * 22
  );
  const commercialOpportunities = rankEntities(opportunities, entity =>
    Number(entity.commercialPotential || 0) * 0.52 + Number(entity.score || 0) * 0.24 + (100 - Number(entity.risk || 0)) * 0.14
  );
  const fundingOpportunities = rankEntities(financeReady, entity =>
    Number(entity.privateDebtReadiness || 0) * 0.58 + Number(entity.bankabilityScore || 0) * 0.24 + Math.min(Number(entity.ebitda || 0) / 100000, 20)
  );
  const supplierRisks = rankEntities(suppliers, entity =>
    Number(entity.risk || 0) * 0.56 + (100 - Number(entity.esg || 0)) * 0.24 + Math.min(Number(entity.revenue || 0) / 2000000, 18)
  );

  const recommendations = [
    {
      id: 'credit-watchlist',
      priority: criticalRisks.length > 4 ? 'Alta' : 'Media',
      title: 'Attivare presidio creditizio sulle posizioni prioritarie',
      description: `${criticalRisks.length} controparti richiedono revisione fido, condizioni di pagamento o escalation CFO.`,
      owner: 'Credit Manager',
      action: 'Apri Risk Intelligence',
      targetPage: 'risk'
    },
    {
      id: 'cash-flow',
      priority: overdueRatio > 0.08 ? 'Alta' : 'Media',
      title: 'Proteggere il cash flow dei prossimi 90 giorni',
      description: `Scaduto stimato ${money(credit.overdue)} su esposizione ${money(credit.exposure)}. Priorità a collection e piani di rientro.`,
      owner: 'CFO',
      action: 'Apri Collection',
      targetPage: 'collection'
    },
    {
      id: 'commercial-growth',
      priority: commercialOpportunities.length > 5 ? 'Alta' : 'Media',
      title: 'Sfruttare opportunità commerciali a basso rischio',
      description: `${commercialOpportunities.length} clienti mostrano potenziale per cross-selling, up-selling o revisione positiva del fido.`,
      owner: 'Direzione Commerciale',
      action: 'Apri Customer Intelligence',
      targetPage: 'customer'
    },
    {
      id: 'funding',
      priority: fundingOpportunities.length > 3 ? 'Alta' : 'Bassa',
      title: 'Valutare operazioni corporate finance e private debt',
      description: `${fundingOpportunities.length} aziende presentano profilo compatibile con bankability score elevato e readiness finanziaria.`,
      owner: 'CFO / Advisor',
      action: 'Apri CFO Cockpit',
      targetPage: 'financial'
    },
    {
      id: 'esg-supply',
      priority: Number(esg.esgGap || 0) > 5 || Number(supplier.criticalSuppliers || 0) > 2 ? 'Media' : 'Bassa',
      title: 'Rafforzare presidio ESG e supplier risk',
      description: `${Number(esg.esgGap || 0)} gap ESG e ${Number(supplier.criticalSuppliers || 0)} fornitori critici da monitorare.`,
      owner: 'ESG / Procurement',
      action: 'Apri ESG Cockpit',
      targetPage: 'esg'
    }
  ];

  const alerts = [
    { label: 'Rischio credito', value: criticalRisks.length, tone: criticalRisks.length > 4 ? 'danger' : 'warning' },
    { label: 'Scaduto', value: money(credit.overdue), tone: overdueRatio > 0.08 ? 'danger' : 'warning' },
    { label: 'ESG gap', value: Number(esg.esgGap || 0), tone: Number(esg.esgGap || 0) > 4 ? 'warning' : 'success' },
    { label: 'Opportunità', value: commercialOpportunities.length + fundingOpportunities.length, tone: 'success' }
  ];

  const agents = [
    { name: 'Credit Agent', status: 'Attivo', insight: `${criticalRisks.length} controparti in priorità`, targetPage: 'risk' },
    { name: 'CFO Agent', status: 'Attivo', insight: `Bankability media ${Number(finance.bankability || 0)}/100`, targetPage: 'financial' },
    { name: 'Commercial Agent', status: 'Attivo', insight: `Pipeline AI ${money(customer.pipeline)}`, targetPage: 'customer' },
    { name: 'ESG Agent', status: 'Attivo', insight: `Score ESG ${avgEsg}/100`, targetPage: 'esg' },
    { name: 'Supplier Agent', status: 'Monitor', insight: `${supplierRisks.length} fornitori sotto osservazione`, targetPage: 'supplier' }
  ];

  return {
    version: 'M4.AI_DECISION_ENGINE.1',
    intelligenceScore,
    executiveSummary: `Inteliora® rileva un profilo complessivo ${intelligenceScore >= 82 ? 'solido' : intelligenceScore >= 68 ? 'presidiato' : 'da rafforzare'}: score medio ${avgScore}/100, rischio medio ${avgRisk}/100, scaduto ${money(credit.overdue)} e ${commercialOpportunities.length} opportunità commerciali prioritarie.`,
    alerts,
    recommendations,
    agents,
    criticalRisks,
    commercialOpportunities,
    fundingOpportunities,
    supplierRisks,
    nextBestActions: recommendations.slice().sort((a, b) => ({ Alta: 3, Media: 2, Bassa: 1 }[b.priority] - { Alta: 3, Media: 2, Bassa: 1 }[a.priority])).slice(0, 3)
  };
}
