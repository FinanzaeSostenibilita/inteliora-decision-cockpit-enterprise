const STATUS_META = {
  Healthy: { label: 'Healthy', color: '#35D06F', severity: 1 },
  Watch: { label: 'Watch', color: '#FF8A00', severity: 2 },
  Critical: { label: 'Critical', color: '#FF3B30', severity: 3 },
  Blocked: { label: 'Blocked', color: '#5B6475', severity: 4 },
};

const seedCustomers = [
  ['CUS-001','Alfa Meccanica Industriale S.p.A.','Meccanica','Lombardia','Bergamo','Marta De Matteo','Healthy',86,14,48,42600000,14.8,890000,82,94],
  ['CUS-002','Nordest Packaging S.r.l.','Manifattura','Veneto','Padova','Valeria Russo','Watch',68,38,76,18700000,8.7,640000,74,81],
  ['CUS-003','Tirreno Food Service S.p.A.','Alimentare','Campania','Salerno','Luca Ferri','Healthy',81,20,52,51100000,11.2,980000,88,91],
  ['CUS-004','Etruria Energy Solutions S.r.l.','Energia','Toscana','Pisa','Giulia Romano','Critical',47,72,118,23400000,4.9,720000,58,63],
  ['CUS-005','Adriatica Logistica Integrata S.r.l.','Logistica','Emilia-Romagna','Ravenna','Andrea Vitale','Watch',61,49,83,29800000,6.6,560000,69,77],
  ['CUS-006','Blue Retail Group S.p.A.','Retail','Lombardia','Milano','Elena Costa','Healthy',78,26,57,64800000,9.4,1450000,84,89],
  ['CUS-007','Centro Chimica Applicata S.r.l.','Chimica','Lombardia','Brescia','Valeria Russo','Critical',43,79,126,15900000,3.8,410000,44,58],
  ['CUS-008','NovaTech Systems S.r.l.','Tecnologia','Campania','Napoli','Luca Ferri','Healthy',89,11,41,22100000,18.6,520000,91,96],
  ['CUS-009','Sannio Edil Contract S.r.l.','Edilizia','Campania','Benevento','Giulia Romano','Watch',58,54,91,17400000,7.1,390000,67,72],
  ['CUS-010','Green Valley Agrofood S.p.A.','Alimentare','Campania','Avellino','Andrea Vitale','Healthy',83,18,50,53800000,12.3,1100000,86,92],
  ['CUS-011','Ionio Marine Logistics S.r.l.','Logistica','Puglia','Bari','Elena Costa','Critical',45,74,132,26300000,4.4,680000,52,61],
  ['CUS-012','Futura Servizi Integrati S.r.l.','Servizi B2B','Lazio','Roma','Marta De Matteo','Healthy',76,29,62,14200000,10.1,340000,79,87],
  ['CUS-013','Ligure Componenti Navali S.p.A.','Manifattura','Liguria','Genova','Valeria Russo','Watch',64,45,82,33700000,8.1,760000,75,79],
  ['CUS-014','Dolomiti Precision Tools S.r.l.','Meccanica','Trentino-Alto Adige','Bolzano','Luca Ferri','Healthy',91,9,39,28600000,19.4,670000,89,97],
  ['CUS-015','Mediterranea Costruzioni S.r.l.','Edilizia','Campania','Napoli','Giulia Romano','Blocked',31,91,178,12100000,1.8,530000,35,39],
  ['CUS-016','Aurelia Pharma Supply S.r.l.','Chimica','Lazio','Latina','Andrea Vitale','Healthy',80,22,54,39100000,13.2,840000,81,90],
  ['CUS-017','Riviera Tech Retail S.p.A.','Retail','Liguria','Savona','Elena Costa','Watch',60,51,88,45900000,5.7,990000,71,73],
  ['CUS-018','Padana Impianti Industriali S.r.l.','Meccanica','Veneto','Vicenza','Marta De Matteo','Healthy',84,17,46,31800000,15.1,710000,85,93],
  ['CUS-019','Sicula Energia Distribuzione S.r.l.','Energia','Sicilia','Catania','Valeria Russo','Critical',49,70,121,36600000,4.2,870000,59,60],
  ['CUS-020','Brianza Arredi Contract S.p.A.','Manifattura','Lombardia','Monza Brianza','Luca Ferri','Healthy',79,24,59,27400000,10.9,620000,80,88],
  ['CUS-021','Umbra Servizi Digitali S.r.l.','Tecnologia','Umbria','Perugia','Giulia Romano','Healthy',82,19,45,11800000,16.3,290000,83,92],
  ['CUS-022','Marche Fashion Retail S.r.l.','Retail','Marche','Ancona','Andrea Vitale','Watch',57,56,96,15300000,5.1,360000,66,69],
  ['CUS-023','Calabria Biofood S.r.l.','Alimentare','Calabria','Catanzaro','Elena Costa','Watch',63,46,84,12900000,7.4,310000,72,76],
  ['CUS-024','Piemonte Automation S.p.A.','Tecnologia','Piemonte','Torino','Marta De Matteo','Healthy',88,12,43,48200000,17.1,1040000,90,95],
  ['CUS-025','Sarda Impianti Energia S.r.l.','Energia','Sardegna','Cagliari','Valeria Russo','Blocked',28,94,191,9600000,1.2,470000,31,34],
  ['CUS-026','Abruzzo Metal Works S.r.l.','Manifattura','Abruzzo','Chieti','Luca Ferri','Healthy',74,31,61,16700000,9.8,390000,76,84],
  ['CUS-027','Friuli Cold Chain S.r.l.','Logistica','Friuli-Venezia Giulia','Udine','Giulia Romano','Healthy',77,27,58,24100000,10.4,540000,78,88],
  ['CUS-028','Molise Engineering Services S.r.l.','Servizi B2B','Molise','Campobasso','Andrea Vitale','Watch',55,59,99,8800000,4.8,210000,62,68],
  ['CUS-029','Lucania Food Ingredients S.r.l.','Alimentare','Basilicata','Potenza','Elena Costa','Healthy',75,30,60,13600000,9.2,330000,77,85],
  ['CUS-030','Lazio Facility Management S.p.A.','Servizi B2B','Lazio','Roma','Marta De Matteo','Critical',46,76,137,52200000,3.9,1250000,55,57],
  ['CUS-031','Vesuvio Plast Components S.r.l.','Manifattura','Campania','Salerno','Valeria Russo','Healthy',72,34,64,20100000,8.9,430000,73,82],
  ['CUS-032','Torino Mobility Parts S.p.A.','Meccanica','Piemonte','Torino','Luca Ferri','Watch',62,48,87,61200000,6.3,1360000,79,78],
  ['CUS-033','Romagna Bakery Industry S.r.l.','Alimentare','Emilia-Romagna','Forlì-Cesena','Giulia Romano','Healthy',85,16,49,34800000,13.7,760000,87,93],
  ['CUS-034','Milano Cloud Services S.r.l.','Tecnologia','Lombardia','Milano','Andrea Vitale','Healthy',90,10,38,29300000,21.2,610000,94,98],
  ['CUS-035','Apulia Building Materials S.r.l.','Edilizia','Puglia','Lecce','Elena Costa','Critical',44,77,129,18400000,3.6,500000,49,54],
  ['CUS-036','Veneta Cosmetics Lab S.r.l.','Chimica','Veneto','Treviso','Marta De Matteo','Healthy',87,13,44,25900000,16.5,590000,88,94],
  ['CUS-037','Campania Medical Devices S.p.A.','Tecnologia','Campania','Napoli','Valeria Russo','Healthy',84,18,53,44100000,14.6,960000,86,91],
  ['CUS-038','Emilia Industrial Cleaning S.r.l.','Servizi B2B','Emilia-Romagna','Bologna','Luca Ferri','Watch',59,53,93,20600000,5.6,480000,64,70],
  ['CUS-039','Alto Tirreno Nautica S.r.l.','Manifattura','Toscana','Livorno','Giulia Romano','Critical',50,68,116,14700000,4.5,370000,57,59],
  ['CUS-040','Italia Data Governance S.p.A.','Tecnologia','Lombardia','Milano','Andrea Vitale','Healthy',92,8,36,57300000,22.4,1180000,96,98],
];

const recommendations = {
  Healthy: ['AI Opportunity Finder', 'ESG Gap Detector', 'Board Report Generator'],
  Watch: ['Early Warning Radar', 'Predictive Cash Flow', 'Customer Value Matrix'],
  Critical: ['Early Warning Radar', 'Legal & Reputation Monitor', 'Collection Plan'],
  Blocked: ['Legal & Reputation Monitor', 'Recovery Workflow', 'Credit Block'],
};

const makeDsoTrend = (dso, status) => {
  const start = status === 'Healthy' ? dso + 8 : dso - 24;
  return Array.from({ length: 7 }, (_, index) => Math.round(start + ((dso - start) / 6) * index));
};

const makeAgeing = (status) => {
  if (status === 'Healthy') return { current: 72, days30: 19, days60: 7, days90: 2 };
  if (status === 'Watch') return { current: 44, days30: 29, days60: 18, days90: 9 };
  if (status === 'Critical') return { current: 29, days30: 22, days60: 20, days90: 29 };
  return { current: 13, days30: 15, days60: 21, days90: 51 };
};

export const customerEnterpriseDataset = seedCustomers.map((row, index) => {
  const [id, name, sector, territory, province, owner, status, score, risk, dso, revenue, margin, exposure, potential, retention] = row;
  const ageing = makeAgeing(status);
  const dsoTarget = status === 'Healthy' ? 58 : status === 'Watch' ? 64 : 70;
  return {
    id,
    name,
    vat: `IT${String(10000000000 + index * 77391).slice(0, 11)}`,
    sector,
    territory,
    province,
    owner,
    status,
    score,
    risk,
    dso,
    dsoTarget,
    benchmarkDso: dsoTarget + 7,
    ageing,
    revenue,
    margin,
    exposure,
    creditLimit: Math.round(exposure * (status === 'Healthy' ? 1.45 : status === 'Watch' ? 1.15 : 0.92)),
    retention,
    potential,
    crossSelling: recommendations[status],
    aiPriority: status === 'Blocked' ? 'Blocco' : status === 'Critical' ? 'Critica' : potential >= 80 ? 'Alta' : 'Media',
    digitalTwin: `DT-${name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/-$/,'')}`,
    scorecard: `SC-${name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/-$/,'')}`,
    coordinates: { x: Math.max(6, Math.min(94, potential)), y: Math.max(6, Math.min(94, risk)) },
    dsoTrend: makeDsoTrend(dso, status),
    timeline: [
      status === 'Healthy' ? 'Incassi regolari e DSO sotto controllo' : 'DSO sopra target e ageing da presidiare',
      `Esposizione attuale ${Math.round(exposure / 1000)}K su limite operativo`,
      `Potenziale commerciale ${potential}/100 con retention ${retention}%`,
    ],
    aiInsight: status === 'Healthy'
      ? 'Cliente sano con potenziale commerciale interessante. Priorità su cross-selling, ESG intelligence e sviluppo account.'
      : status === 'Watch'
        ? 'Cliente da monitorare: il valore commerciale resta interessante ma DSO e ageing richiedono presidio operativo.'
        : status === 'Critical'
          ? 'Cliente critico: ridurre extra-plafond, attivare piano di rientro e monitoraggio early warning.'
          : 'Cliente da bloccare: nuove forniture solo con pagamento anticipato o garanzia dedicata.',
    actions: status === 'Healthy'
      ? ['Proporre cross-selling AI', 'Valutare aumento plafond', 'Pianificare business review']
      : status === 'Watch'
        ? ['Attivare alert ageing 60+', 'Rivedere condizioni pagamento', 'Monitorare DSO settimanale']
        : status === 'Critical'
          ? ['Bloccare extra-plafond', 'Richiedere piano rientro', 'Escalation Credit Manager']
          : ['Bloccare nuovi ordini', 'Richiedere saldo scaduto', 'Passare a collection legale'],
  };
});

export const customerStatusMeta = STATUS_META;

export const customerMatrixQuadrants = [
  { id: 'growth', title: 'High Value / Low Risk', subtitle: 'Clienti sani da sviluppare', color: '#35D06F' },
  { id: 'monitor', title: 'High Value / High Risk', subtitle: 'Clienti strategici da presidiare', color: '#FF8A00' },
  { id: 'nurture', title: 'Low Value / Low Risk', subtitle: 'Clienti stabili da coltivare', color: '#00A3FF' },
  { id: 'containment', title: 'Low Value / High Risk', subtitle: 'Clienti critici da contenere', color: '#FF3B30' },
];

export const customerEnterpriseSummary = {
  totalCustomers: customerEnterpriseDataset.length,
  healthy: customerEnterpriseDataset.filter((customer) => customer.status === 'Healthy').length,
  watch: customerEnterpriseDataset.filter((customer) => customer.status === 'Watch').length,
  critical: customerEnterpriseDataset.filter((customer) => customer.status === 'Critical').length,
  blocked: customerEnterpriseDataset.filter((customer) => customer.status === 'Blocked').length,
  averageScore: Math.round(customerEnterpriseDataset.reduce((sum, customer) => sum + customer.score, 0) / customerEnterpriseDataset.length),
  averageRisk: Math.round(customerEnterpriseDataset.reduce((sum, customer) => sum + customer.risk, 0) / customerEnterpriseDataset.length),
  averageDso: Math.round(customerEnterpriseDataset.reduce((sum, customer) => sum + customer.dso, 0) / customerEnterpriseDataset.length),
  totalExposure: customerEnterpriseDataset.reduce((sum, customer) => sum + customer.exposure, 0),
};

export function formatCustomerCurrency(value) {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value || 0);
}

export function formatCustomerNumber(value) {
  return new Intl.NumberFormat('it-IT').format(value || 0);
}

export function getCustomerStatusMeta(status) {
  return customerStatusMeta[status] || customerStatusMeta.Watch;
}

export function getCustomerById(customerId) {
  return customerEnterpriseDataset.find((customer) => customer.id === customerId) || null;
}

export function getCustomerMatrixPosition(customer) {
  return { x: customer?.coordinates?.x ?? customer?.potential ?? 50, y: customer?.coordinates?.y ?? customer?.risk ?? 50 };
}

export default customerEnterpriseDataset;
