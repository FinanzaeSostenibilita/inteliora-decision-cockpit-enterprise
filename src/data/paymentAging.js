const customerNames = [
  'Alfa Retail S.r.l.',
  'Beta Industries S.p.A.',
  'Gamma Distribuzione S.r.l.',
  'Delta Contract S.p.A.',
  'Epsilon Service S.r.l.',
  'Zeta Manufacturing S.p.A.',
  'Kappa Logistics S.r.l.',
  'Lambda Energia S.p.A.',
  'Omega Components S.r.l.',
  'Sigma Trading S.p.A.'
];

function hashText(text = '') {
  return String(text).split('').reduce((acc, char) => ((acc * 31) + char.charCodeAt(0)) >>> 0, 7);
}

function random(seed) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function bucket(days) {
  if (days <= 0) return 'A scadere';
  if (days <= 30) return '1-30 gg';
  if (days <= 60) return '31-60 gg';
  if (days <= 90) return '61-90 gg';
  if (days <= 180) return '91-180 gg';
  return '>180 gg';
}

function paymentProfile(index, companyRisk, rnd) {
  const lateBase = Math.min(0.72, Math.max(0.12, companyRisk / 125));
  if (index % 5 === 0) return { label: 'Critico', lateProbability: lateBase + 0.18, avgDelay: 92 + Math.round(rnd() * 130) };
  if (index % 3 === 0) return { label: 'Irregolare', lateProbability: lateBase + 0.08, avgDelay: 38 + Math.round(rnd() * 70) };
  if (index % 2 === 0) return { label: 'Regolare con ritardi', lateProbability: lateBase, avgDelay: 18 + Math.round(rnd() * 42) };
  return { label: 'Puntuale', lateProbability: Math.max(0.04, lateBase - 0.2), avgDelay: Math.round(rnd() * 12) };
}

function collectionStage({ over180, maxAging, overdue, totalExposure }) {
  const overdueRatio = overdue / Math.max(1, totalExposure);
  if (over180 > 0) return { stage: 'Escalation legale', tone: 'red' };
  if (maxAging > 90) return { stage: 'Piano rientro', tone: 'orange' };
  if (maxAging > 30 || overdueRatio > 0.25) return { stage: 'Sollecito strutturato', tone: 'blue' };
  return { stage: 'Monitoraggio', tone: 'green' };
}

function recoveryModel({ maxAging, overdue, totalExposure, over180, reliability, companyScore, companyRisk, seniorityYears }) {
  const overdueRatio = overdue / Math.max(1, totalExposure);
  const scoreEffect = Math.max(-18, Math.min(18, (Number(companyScore || 55) - 55) * 0.42));
  const riskPenalty = Math.max(0, (Number(companyRisk || 55) - 50) * 0.25);
  const seniorityBonus = Math.min(10, seniorityYears * 0.55);
  const agingPenalty = maxAging > 180 ? 30 : maxAging > 120 ? 22 : maxAging > 90 ? 15 : maxAging > 60 ? 9 : maxAging > 30 ? 4 : 0;
  const exposurePenalty = overdueRatio * 18;
  const recoveryProbability = Math.round(Math.max(12, Math.min(96, reliability + scoreEffect + seniorityBonus - agingPenalty - exposurePenalty - riskPenalty)));
  const legalProbability = Math.round(Math.max(4, Math.min(92, (over180 > 0 ? 52 : 8) + (maxAging / 6) + overdueRatio * 26 + riskPenalty - seniorityBonus)));
  const estimatedRecoveryDays = Math.round(Math.max(15, Math.min(240, 25 + maxAging * 0.42 + overdueRatio * 75 + (100 - recoveryProbability) * 0.85)));
  const collectionPriority = Math.round(Math.max(1, Math.min(100, (100 - recoveryProbability) * 0.45 + legalProbability * 0.35 + overdueRatio * 35 + (over180 > 0 ? 18 : 0))));
  return { recoveryProbability, legalProbability, estimatedRecoveryDays, collectionPriority };
}

function nextBestAction({ over180, maxAging, overdue, totalExposure, recoveryProbability, legalProbability }) {
  const overdueRatio = overdue / Math.max(1, totalExposure);
  if (over180 > 0 && legalProbability >= 55) return 'Inviare diffida stragiudiziale entro 5 giorni; se non viene accettato un piano di rientro scritto, preparare fascicolo per azione giudiziale.';
  if (over180 > 0) return 'Aprire escalation credit: diffida bonaria rafforzata, piano di rientro vincolante e sospensione nuove forniture non garantite.';
  if (maxAging > 90) return 'Bloccare aumento esposizione, richiedere piano di rientro firmato e aggiornare affidamento cliente.';
  if (maxAging > 30 || overdueRatio > 0.25) return 'Attivare sollecito strutturato, reminder automatici e controllo settimanale dello scaduto.';
  if (recoveryProbability > 75) return 'Mantenere condizioni standard, reminder preventivi e proposta commerciale selettiva.';
  return 'Monitoraggio mensile con revisione termini di pagamento e soglia di esposizione.';
}

function integratedReading({ company, customer, overdueRatio }) {
  const rating = company?.rating || 'n.d.';
  const score = company?.score ?? 'n.d.';
  const risk = company?.risk ?? 'n.d.';
  if (customer.over180 > 0) return `Il comportamento interno di pagamento è incompatibile con condizioni commerciali aperte. Score ufficiale ${score}/100, rating ${rating}, rischio ${risk}/100: priorità a recupero, protezione esposizione e decisione legale graduata.`;
  if (overdueRatio > 0.25 || customer.maxAging > 90) return `Il profilo richiede presidio Credit Manager: dati ufficiali e aging interno suggeriscono revisione plafond, piano di rientro e controllo settimanale.`;
  if (customer.profile === 'Puntuale') return `Cliente con comportamento regolare: dati interni coerenti con mantenimento relazione e sviluppo selettivo, senza incremento non controllato dell'esposizione.`;
  return `Cliente da monitorare: l'AI suggerisce integrazione tra score ufficiale, storico incassi e soglie di affidamento per evitare deterioramento progressivo.`;
}

function buildCollectionAdvisor({ customers, totals, company }) {
  const weightedRecovery = Math.round(customers.reduce((sum, customer) => sum + customer.recoveryProbability * customer.totalExposure, 0) / Math.max(1, customers.reduce((sum, customer) => sum + customer.totalExposure, 0)));
  const weightedLegal = Math.round(customers.reduce((sum, customer) => sum + customer.legalProbability * customer.overdue, 0) / Math.max(1, customers.reduce((sum, customer) => sum + customer.overdue, 0)));
  const avgRecoveryDays = Math.round(customers.reduce((sum, customer) => sum + customer.estimatedRecoveryDays * customer.overdue, 0) / Math.max(1, customers.reduce((sum, customer) => sum + customer.overdue, 0)));
  const overdueRatio = totals.overdue / Math.max(1, totals.open);
  const collectionScore = Math.round(Math.max(1, Math.min(100, weightedRecovery - overdueRatio * 18 - totals.criticalCustomers * 2 + (Number(company?.score || 55) - 55) * 0.18)));
  const priorityLevel = totals.over180 > 0 ? 'Alta' : totals.overdue > totals.open * 0.25 ? 'Media-Alta' : 'Ordinaria';
  const priorityTone = priorityLevel === 'Alta' ? 'red' : priorityLevel === 'Media-Alta' ? 'orange' : 'green';
  const estimatedCollectionTime = `${Math.max(15, avgRecoveryDays - 12)}-${avgRecoveryDays + 18} gg`;
  const portfolioReading = totals.over180 > 0
    ? 'Portafoglio con posizioni deteriorate: serve escalation controllata.'
    : totals.overdue > totals.open * 0.25
      ? 'Scaduto significativo: rafforzare credit governance e piani di rientro.'
      : 'Portafoglio gestibile con monitoraggio predittivo.';
  const strategy = totals.over180 > 0
    ? 'Segmentare subito i clienti con insoluti oltre 180 giorni, inviare diffida stragiudiziale, sospendere nuove esposizioni non garantite e predisporre valutazione giudiziale solo sui casi senza piano di rientro sostenibile.'
    : totals.overdue > totals.open * 0.25
      ? 'Avviare campagna di sollecito strutturato, piani di rientro per scaduti 90-180 giorni e revisione dei plafond sui clienti con probabilità di recupero inferiore al 55%.'
      : 'Mantenere reminder preventivi, scoring mensile e sviluppo commerciale solo sui clienti puntuali o con recovery probability superiore al 75%.';
  const actions = [
    { title: 'CEO', text: 'Valutare esposizione commerciale complessiva, concentrazione clienti e rischio reputazionale prima di nuove politiche di crescita.' },
    { title: 'CFO', text: 'Aggiornare cash forecast, DSO atteso, copertura fabbisogno e impatto degli incassi stimati sui flussi di cassa.' },
    { title: 'Credit Manager', text: 'Applicare workflow differenziato: reminder, sollecito, piano rientro, diffida, legale. Ogni passaggio è guidato da aging, score e probabilità recupero.' }
  ];
  return { collectionScore, recoveryProbability: weightedRecovery, legalProbability: weightedLegal, estimatedCollectionTime, priorityLevel, priorityTone, portfolioReading, strategy, actions };
}

export function generatePaymentAging(company) {
  const seed = hashText(company?.id || company?.name || 'inteliora');
  const rnd = random(seed);
  const today = new Date('2026-06-23T12:00:00');
  const annualRevenue = Math.max(1200000, Number(company?.revenue || 10000000));
  const risk = Number(company?.risk || 55);
  const companyScore = Number(company?.score || 55);

  const customers = customerNames.map((name, index) => {
    const profile = paymentProfile(index, risk, rnd);
    const exposureWeight = 0.035 + rnd() * 0.075;
    const monthlyBase = annualRevenue * exposureWeight / 12;
    const seniorityYears = Math.max(1, Math.round(1 + rnd() * 16));
    const invoices = Array.from({ length: 36 }, (_, monthIndex) => {
      const issueDate = addDays(today, -((35 - monthIndex) * 30 + Math.round(rnd() * 7)));
      const dueDays = [30, 45, 60, 90][Math.floor(rnd() * 4)];
      const dueDate = addDays(issueDate, dueDays);
      const amount = Math.round(monthlyBase * (0.62 + rnd() * 1.05) / 100) * 100;
      const daysPastDue = Math.ceil((today - dueDate) / 86400000);
      const isRecent = monthIndex >= 28;
      const late = rnd() < profile.lateProbability;
      const severe = profile.label === 'Critico' && rnd() > 0.48;
      const unpaid = daysPastDue > 0 && (isRecent || late || severe) && rnd() > 0.34;
      const paidDelay = late ? Math.max(1, Math.round(profile.avgDelay * (0.4 + rnd() * 1.25))) : Math.round(rnd() * 8);
      return {
        id: `${index + 1}-${monthIndex + 1}`,
        customer: name,
        issueDate: issueDate.toISOString().slice(0, 10),
        dueDate: dueDate.toISOString().slice(0, 10),
        amount,
        status: unpaid ? 'Insoluto' : daysPastDue > 0 ? 'Pagata' : 'A scadere',
        daysPastDue: unpaid ? Math.max(0, daysPastDue) : 0,
        paidDelay: unpaid ? null : paidDelay,
        bucket: unpaid ? bucket(daysPastDue) : daysPastDue <= 0 ? 'A scadere' : 'Incassata'
      };
    });

    const openInvoices = invoices.filter((invoice) => invoice.status !== 'Pagata');
    const overdueInvoices = openInvoices.filter((invoice) => invoice.daysPastDue > 0);
    const totalExposure = openInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
    const overdue = overdueInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
    const over180 = overdueInvoices.filter((invoice) => invoice.daysPastDue > 180).reduce((sum, invoice) => sum + invoice.amount, 0);
    const avgDelay = Math.round(invoices.filter((invoice) => invoice.paidDelay !== null).reduce((sum, invoice) => sum + invoice.paidDelay, 0) / Math.max(1, invoices.filter((invoice) => invoice.paidDelay !== null).length));
    const maxAging = overdueInvoices.reduce((max, invoice) => Math.max(max, invoice.daysPastDue), 0);
    const reliability = Math.max(12, Math.min(98, 100 - avgDelay - (overdue / Math.max(1, totalExposure)) * 38 - (over180 > 0 ? 18 : 0)));
    const stage = collectionStage({ over180, maxAging, overdue, totalExposure });
    const model = recoveryModel({ maxAging, overdue, totalExposure, over180, reliability, companyScore, companyRisk: risk, seniorityYears });
    const overdueRatio = overdue / Math.max(1, totalExposure);
    const customer = { name, profile: profile.label, invoices, seniorityYears, totalExposure, overdue, over180, avgDelay, maxAging, reliability: Math.round(reliability), collectionStage: stage.stage, collectionTone: stage.tone, ...model };
    customer.nextBestAction = nextBestAction(customer);
    customer.integratedReading = integratedReading({ company, customer, overdueRatio });
    customer.action = customer.nextBestAction;
    return customer;
  });

  const invoices = customers.flatMap((customer) => customer.invoices);
  const open = invoices.filter((invoice) => invoice.status !== 'Pagata');
  const overdueInvoices = open.filter((invoice) => invoice.daysPastDue > 0);
  const totals = {
    invoices36m: invoices.length,
    issued36m: invoices.reduce((sum, invoice) => sum + invoice.amount, 0),
    open: open.reduce((sum, invoice) => sum + invoice.amount, 0),
    overdue: overdueInvoices.reduce((sum, invoice) => sum + invoice.amount, 0),
    dueSoon: open.filter((invoice) => invoice.daysPastDue <= 0).reduce((sum, invoice) => sum + invoice.amount, 0),
    over180: overdueInvoices.filter((invoice) => invoice.daysPastDue > 180).reduce((sum, invoice) => sum + invoice.amount, 0),
    unpaidCount: overdueInvoices.length,
    criticalCustomers: customers.filter((customer) => customer.over180 > 0 || customer.maxAging > 90).length,
    punctualCustomers: customers.filter((customer) => customer.profile === 'Puntuale' && customer.overdue === 0).length
  };

  const buckets = ['A scadere', '1-30 gg', '31-60 gg', '61-90 gg', '91-180 gg', '>180 gg'].map((label) => ({
    label,
    value: open.filter((invoice) => invoice.bucket === label).reduce((sum, invoice) => sum + invoice.amount, 0)
  }));

  const riskIndex = Math.min(100, Math.round((totals.overdue / Math.max(1, totals.open)) * 65 + totals.criticalCustomers * 7 + (totals.over180 > 0 ? 18 : 0)));
  const aiDecision = totals.over180 > 0
    ? 'Presenza di insoluti oltre 180 giorni: attivare immediatamente escalation credit, diffida stragiudiziale e valutazione legale della posizione cliente.'
    : totals.overdue > totals.open * 0.25
      ? 'Scaduto rilevante: sospendere incrementi di esposizione, chiedere piano di rientro e aggiornare plafond commerciali.'
      : 'Portafoglio incassi gestibile: mantenere monitoraggio automatico, reminder preventivi e scoring cliente mensile.';

  const collectionAdvisor = buildCollectionAdvisor({ customers, totals, company });

  return { customers, invoices, totals, buckets, riskIndex, aiDecision, collectionAdvisor };
}
