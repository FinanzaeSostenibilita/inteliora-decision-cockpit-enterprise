const money = value => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(value || 0));
const pct = value => `${Math.round(Number(value || 0) * 10) / 10}%`;

function top(list = [], limit = 4) {
  return [...list].slice(0, limit);
}

export function buildEnterpriseIntelligence(businessModel, decisionEngine) {
  const model = businessModel || { modules: {}, lists: {}, entities: [] };
  const engine = decisionEngine || { alerts: [], recommendations: [], criticalRisks: [], commercialOpportunities: [], fundingOpportunities: [], supplierRisks: [] };
  const executive = model.modules?.executive || {};
  const credit = model.modules?.credit || {};
  const finance = model.modules?.finance || {};
  const esg = model.modules?.esg || {};
  const customer = model.modules?.customer || {};
  const supplier = model.modules?.supplier || {};

  const brief = [
    {
      id: 'risk-brief',
      label: 'Early warning',
      value: top(engine.criticalRisks, 10).length,
      tone: top(engine.criticalRisks, 10).length > 4 ? 'danger' : 'warning',
      text: 'Controparti con deterioramento da presidiare con revisione fido, collection o escalation CFO.',
      targetPage: 'risk'
    },
    {
      id: 'opportunity-brief',
      label: 'Opportunità commerciali',
      value: top(engine.commercialOpportunities, 10).length,
      tone: 'success',
      text: 'Clienti con potenziale di up-selling, cross-selling o ampliamento rapporto a rischio contenuto.',
      targetPage: 'customer'
    },
    {
      id: 'cash-brief',
      label: 'Cash flow protetto',
      value: money(credit.overdue),
      tone: Number(credit.overdue || 0) > Number(credit.exposure || 1) * 0.08 ? 'danger' : 'warning',
      text: 'Scaduto da monitorare per proteggere incassi, DSO e continuità del capitale circolante.',
      targetPage: 'collection'
    },
    {
      id: 'esg-brief',
      label: 'ESG & supplier risk',
      value: Number(esg.esgGap || 0),
      tone: Number(esg.esgGap || 0) > 4 ? 'warning' : 'success',
      text: 'Gap ESG e fornitori critici da includere in monitoraggio procurement e sostenibilità.',
      targetPage: 'esg'
    }
  ];

  const decisionTimeline = [
    {
      time: '08:45',
      phase: 'AI Brief generato',
      owner: 'AI Decision Center',
      description: `Executive score ${decisionEngine?.intelligenceScore || 0}/100 con ${brief[0].value} early warning e ${brief[1].value} opportunità operative.`,
      status: 'Completato'
    },
    {
      time: '09:10',
      phase: 'Priorità credito',
      owner: 'Credit Manager',
      description: `Scaduto ${money(credit.overdue)} su esposizione ${money(credit.exposure)}. Richiesta verifica aging e policy fido.`,
      status: 'In corso'
    },
    {
      time: '09:35',
      phase: 'Opportunità commerciali',
      owner: 'Sales Director',
      description: `Pipeline AI ${money(customer.pipeline)} con clienti ad alto potenziale e rischio controllato.`,
      status: 'Da assegnare'
    },
    {
      time: '10:05',
      phase: 'Finance readiness',
      owner: 'CFO',
      description: `Bankability media ${Number(finance.bankability || 0)}/100 e readiness private debt da validare su cluster selezionati.`,
      status: 'Monitor'
    },
    {
      time: '10:40',
      phase: 'Board pack',
      owner: 'CEO / Board',
      description: 'Sintesi esecutiva pronta per comitato direzionale con rischi, opportunità e azioni raccomandate.',
      status: 'Pronto'
    }
  ];

  const intelligenceTiles = [
    { label: 'Ricavi monitorati', value: money(executive.revenue), detail: `${executive.entities || model.entities?.length || 0} aziende`, tone: 'blue' },
    { label: 'Marginalità media', value: pct(executive.margin), detail: 'EBITDA / ricavi aggregati', tone: 'green' },
    { label: 'Bankability', value: `${Number(finance.bankability || 0)}/100`, detail: 'Corporate finance readiness', tone: 'gold' },
    { label: 'Supplier risk', value: supplier.criticalSuppliers || 0, detail: 'fornitori critici', tone: 'orange' }
  ];

  const actionStreams = [
    { title: 'Rischi da mitigare', items: top(engine.criticalRisks, 4).map(item => `${item.entity?.name || 'Controparte'} · score rischio ${item.decisionScore}/100`), targetPage: 'risk' },
    { title: 'Opportunità da attivare', items: top(engine.commercialOpportunities, 4).map(item => `${item.entity?.name || 'Cliente'} · potenziale ${item.decisionScore}/100`), targetPage: 'customer' },
    { title: 'Finance opportunities', items: top(engine.fundingOpportunities, 4).map(item => `${item.entity?.name || 'Azienda'} · readiness ${item.decisionScore}/100`), targetPage: 'financial' },
    { title: 'Supplier monitoring', items: top(engine.supplierRisks, 4).map(item => `${item.entity?.name || 'Fornitore'} · priority ${item.decisionScore}/100`), targetPage: 'supplier' }
  ];

  return {
    version: 'RC3.ENTERPRISE_INTELLIGENCE.1',
    executiveBrief: `Brief operativo: ${brief[0].value} early warning, ${brief[1].value} opportunità commerciali, scaduto ${money(credit.overdue)} e score AI ${decisionEngine?.intelligenceScore || 0}/100. Priorità a credito, cash flow e opportunità a basso rischio.`,
    brief,
    decisionTimeline,
    intelligenceTiles,
    actionStreams
  };
}
