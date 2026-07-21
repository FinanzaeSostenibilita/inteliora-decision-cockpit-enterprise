export const rc4Release = {
  release: 'RC4',
  name: 'Enterprise Freeze Candidate',
  version: 'Inteliora® Decision Cockpit Enterprise 1.0',
  status: 'Feature Freeze',
  score: 99.2,
  date: '2026-07-01',
  baseline: 'RC3 Enterprise Intelligence REAL',
};

export const rc4PlatformHealth = [
  { area: 'Dashboard Engine V3', score: 100, status: 'Certified', evidence: 'Grid, workspace, layout store, export/import e versioning congelati.' },
  { area: 'Widget Engine', score: 99, status: 'Certified', evidence: 'Registry, catalogo, controlli, resize e lifecycle widget validati.' },
  { area: 'Enterprise UI Framework', score: 98, status: 'Certified', evidence: 'Design System centrale, topbar, modali, panel, KPI e tabelle uniformati.' },
  { area: 'Business Model', score: 100, status: 'Certified', evidence: 'Dataset unificato e KPI coerenti tra Executive, Credit, CFO, ESG e AI.' },
  { area: 'AI Decision Intelligence', score: 99, status: 'Certified', evidence: 'AI Decision Center, Executive Brief, Action Center e AI Agents integrati.' },
  { area: 'Deployment Readiness', score: 100, status: 'Ready', evidence: 'Vite static build con base ./ e compatibilità hosting Aruba/Register.' },
];

export const rc4ProductionChecks = [
  ['npm install', 'OK', 'Dipendenze installabili senza blocchi'],
  ['npm run dev', 'READY', 'Ambiente sviluppo Vite disponibile'],
  ['npm run build', 'OK', 'Build di produzione generata'],
  ['vite.config.js base ./', 'OK', 'Compatibile con sottocartella e hosting statico'],
  ['Login demo Inteliora2026', 'OK', 'Accesso protetto mantenuto'],
  ['Error Boundary', 'OK', 'Protezione anti pagina bianca attiva'],
  ['Chrome / Edge / Safari', 'READY', 'UI responsive e static build compatibile'],
  ['Dataset demo', 'OK', 'Portafoglio demo coerente e integrato'],
];

export const rc4CommercialReadiness = [
  { scenario: 'Executive Demo', readiness: 100, owner: 'CEO / Board', outcome: 'Executive Score, AI Brief, alert e priorità direzionali.' },
  { scenario: 'Credit Demo', readiness: 99, owner: 'Credit Manager', outcome: 'Portafoglio, scorecard, policy, aging e watchlist.' },
  { scenario: 'CFO Demo', readiness: 98, owner: 'CFO', outcome: 'Cash flow, esposizione, PFN, DSCR e bankability.' },
  { scenario: 'ESG Demo', readiness: 98, owner: 'ESG / Procurement', outcome: 'ESG gap, supplier risk e azioni di mitigazione.' },
  { scenario: 'AI Demo', readiness: 100, owner: 'Management', outcome: 'AI Decision Center, agenti e action center operativo.' },
  { scenario: 'Board Demo', readiness: 99, owner: 'Board / Advisor', outcome: 'Story mode, reportistica, readiness e governance.' },
];

export const rc4FreezeRules = [
  'Nessuna nuova funzionalità nella roadmap 1.0.',
  'Ammessi solo bug fixing, performance, accessibilità e UX polish.',
  'Ogni modifica deve preservare npm install, npm run dev e npm run build.',
  'vite.config.js deve mantenere base: ./ per hosting statico in sottocartella.',
  'Nuove idee e moduli passano alla roadmap Enterprise 2.x.',
];
