import { companiesEnriched as companies } from './companies';
import { generatePaymentAging } from './paymentAging';

const regions = ['Lombardia', 'Veneto', 'Emilia-Romagna', 'Lazio', 'Campania', 'Piemonte', 'Toscana', 'Puglia', 'Marche', 'Umbria'];
const commercialOwners = ['Area Nord Ovest', 'Area Nord Est', 'Direzione Commerciale', 'Key Account Centro', 'Area Sud'];

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function round(value, step = 1000) { return Math.round(value / step) * step; }

function externalMatch(index) {
  return companies[index % companies.length];
}

function buildPaydex(customer, external) {
  const punctuality = clamp(customer.reliability, 0, 100);
  const dsoComponent = clamp(100 - Math.max(0, customer.avgDelay) * 0.85, 0, 100);
  const externalScore = Number(external?.score || 55);
  const eventComponent = Number(external?.risk || 55) > 68 || customer.over180 > 0 ? 35 : Number(external?.risk || 55) > 58 ? 62 : 86;
  const trendComponent = customer.maxAging > 90 ? 45 : customer.profile === 'Puntuale' ? 92 : 70;
  return Math.round(punctuality * 0.35 + dsoComponent * 0.20 + externalScore * 0.20 + eventComponent * 0.15 + trendComponent * 0.10);
}

function creditSemaphore({ paydex, external, overdueRatio, over180 }) {
  if (over180 > 0 || paydex < 42 || Number(external?.score || 55) < 42) return { label: 'Rosso', title: 'Blocco / garanzie', tone: 'red' };
  if (paydex < 65 || overdueRatio > 0.22 || Number(external?.risk || 55) > 62) return { label: 'Giallo', title: 'Autorizzazione credit', tone: 'orange' };
  return { label: 'Verde', title: 'Affidamento operativo', tone: 'green' };
}

function recommendation({ customer, external, paydex, expectedLoss, limit, semaphore }) {
  if (semaphore.tone === 'red') {
    return {
      decision: 'Non incrementare esposizione senza garanzie o pagamento anticipato.',
      actions: [
        'Bloccare nuove forniture non garantite oltre la soglia approvata.',
        'Attivare piano di rientro sullo scaduto e diffida stragiudiziale se >180 giorni.',
        'Rivalutare il limite cliente dopo aggiornamento Report Aziende e verifica incassi.'
      ]
    };
  }
  if (semaphore.tone === 'orange') {
    return {
      decision: 'Procedere solo con autorizzazione Credit Manager e condizioni controllate.',
      actions: [
        'Ridurre termini di pagamento o richiedere anticipo parziale.',
        'Impostare alert settimanale su scaduto, DSO e variazioni score esterno.',
        'Collegare la decisione commerciale al margine cliente e alla probabilità di incasso.'
      ]
    };
  }
  return {
    decision: 'Cliente compatibile con sviluppo commerciale selettivo.',
    actions: [
      'Mantenere fido operativo e monitoraggio mensile automatico.',
      'Valutare cross-selling su linee a maggiore marginalità.',
      'Confermare condizioni standard, evitando incremento eccessivo di concentrazione.'
    ]
  };
}

export function buildCustomerCreditPortfolio(company) {
  const aging = generatePaymentAging(company);
  const customers = aging.customers.map((customer, index) => {
    const external = externalMatch(index + (company?.score || 0));
    const turnover12m = round(Math.max(customer.totalExposure * (2.4 + index * 0.18), Number(company?.revenue || 0) * (0.012 + index * 0.002)), 1000);
    const overdueRatio = customer.overdue / Math.max(1, customer.totalExposure);
    const paydex = buildPaydex(customer, external);
    const pd = clamp((100 - paydex) / 100 * 0.34 + Number(external?.risk || 55) / 100 * 0.16 + (customer.over180 > 0 ? 0.18 : 0), 0.02, 0.72);
    const lgd = clamp(0.32 + overdueRatio * 0.35 + (customer.over180 > 0 ? 0.18 : 0), 0.25, 0.82);
    const expectedLoss = Math.round(customer.totalExposure * pd * lgd);
    const cashFlowAtRisk = Math.round(customer.overdue * pd + customer.totalExposure * 0.08);
    const recommendedLimit = round(clamp((external?.creditLimit || customer.totalExposure) * (paydex / 100) - expectedLoss * 0.65, 2000, Math.max(5000, customer.totalExposure * 1.35)), 1000);
    const semaphore = creditSemaphore({ paydex, external, overdueRatio, over180: customer.over180 });
    const ai = recommendation({ customer, external, paydex, expectedLoss, limit: recommendedLimit, semaphore });
    return {
      ...customer,
      id: `cci-${index}`,
      region: regions[index % regions.length],
      owner: commercialOwners[index % commercialOwners.length],
      turnover12m,
      externalCompany: external,
      externalScore: external?.score || 55,
      externalRating: external?.rating || 'C',
      externalRisk: external?.risk || 55,
      externalEvents: Number(external?.risk || 55) > 68 ? 'Eventi negativi / rischio alto' : Number(external?.score || 55) < 55 ? 'Score debole' : 'Nessun evento bloccante',
      overdueRatio,
      paydex,
      pd,
      lgd,
      expectedLoss,
      cashFlowAtRisk,
      recommendedLimit,
      semaphore,
      ai
    };
  });
  const totals = {
    turnover12m: customers.reduce((sum, item) => sum + item.turnover12m, 0),
    exposure: customers.reduce((sum, item) => sum + item.totalExposure, 0),
    overdue: customers.reduce((sum, item) => sum + item.overdue, 0),
    dueSoon: aging.totals.dueSoon,
    expectedLoss: customers.reduce((sum, item) => sum + item.expectedLoss, 0),
    cashFlowAtRisk: customers.reduce((sum, item) => sum + item.cashFlowAtRisk, 0),
    avgDso: Math.round(customers.reduce((sum, item) => sum + item.avgDelay, 0) / Math.max(1, customers.length)),
    avgPaydex: Math.round(customers.reduce((sum, item) => sum + item.paydex, 0) / Math.max(1, customers.length)),
    deteriorated: customers.filter((item) => item.semaphore.tone === 'red' || item.maxAging > 90).length,
    blocked: customers.filter((item) => item.semaphore.tone === 'red').length,
    invoices36m: aging.totals.invoices36m
  };
  const executiveInsight = totals.blocked > 0
    ? 'Il portafoglio clienti presenta posizioni da bloccare o garantire: priorità a protezione cash flow, riduzione esposizione e azioni di recupero graduate.'
    : totals.deteriorated > 2
      ? 'Il portafoglio richiede una credit policy più selettiva: alcune posizioni commercialmente rilevanti mostrano deterioramento incassi e score esterno non coerente.'
      : 'Portafoglio complessivamente gestibile: l’incrocio tra dati ERP e Report Aziende supporta sviluppo commerciale controllato e monitoraggio automatico.';
  return { aging, customers, totals, executiveInsight };
}

export const creditPolicyRules = [
  { rule: 'Paydex < 40', action: 'Blocco ordine o richiesta garanzie', owner: 'Credit Manager', severity: 'Alta' },
  { rule: 'Scaduto >90 giorni', action: 'Piano di rientro e sospensione incremento fido', owner: 'CFO / Credit Manager', severity: 'Alta' },
  { rule: 'Score Report Aziende <45', action: 'Autorizzazione direzionale obbligatoria', owner: 'Direzione Amm.va', severity: 'Alta' },
  { rule: 'Expected Loss >5% esposizione', action: 'Riduzione limite cliente e termini più brevi', owner: 'CFO', severity: 'Media' },
  { rule: 'Cliente verde + margine elevato', action: 'Sviluppo commerciale selettivo', owner: 'Direzione Commerciale', severity: 'Opportunità' }
];
