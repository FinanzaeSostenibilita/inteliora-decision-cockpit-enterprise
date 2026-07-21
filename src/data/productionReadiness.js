export const rc1ReadinessSummary = {
  release: 'RC1',
  title: 'Enterprise Production Readiness',
  score: 94,
  status: 'Release Candidate stabile',
  baseline: 'Milestone 4 AI Decision Intelligence',
  buildTarget: 'Vite static hosting · base ./ · Aruba/Register ready',
};

export const rc1ReadinessChecks = [
  {
    area: 'Architettura UI',
    status: 'Consolidata',
    score: 96,
    evidence: 'Design System centrale, componenti riutilizzabili e layout enterprise condiviso.',
    owner: 'Principal React Engineer',
  },
  {
    area: 'Dashboard Engine',
    status: 'Stabile',
    score: 95,
    evidence: 'Workspace, widget registry, drag, resize, versioning e layout store centralizzati.',
    owner: 'Dashboard Architect',
  },
  {
    area: 'Performance',
    status: 'Ottimizzata',
    score: 91,
    evidence: 'Code splitting Vite, lazy routing, chunk dati/grafici e memoizzazione sui componenti core.',
    owner: 'React Performance Lead',
  },
  {
    area: 'Static Deploy',
    status: 'Compatibile',
    score: 98,
    evidence: 'vite.config.js mantiene base ./; build compatibile con pubblicazione in sottocartella.',
    owner: 'Cloud Architect',
  },
  {
    area: 'UX Governance',
    status: 'Presidiata',
    score: 93,
    evidence: 'Command Center, modali centrate, notification center, quick actions e shell coerente.',
    owner: 'Microsoft-level UX Designer',
  },
  {
    area: 'AI Decision Layer',
    status: 'Demo ready',
    score: 92,
    evidence: 'AI Decision Engine, agenti ruolo, action center e executive briefing disponibili.',
    owner: 'AI Product Engineer',
  },
];

export const rc1QualityGates = [
  ['npm install', 'OK', 'Dipendenze installabili senza modifiche manuali.'],
  ['npm run build', 'OK', 'Build Vite completata e cartella dist generata.'],
  ['base ./', 'OK', 'Configurazione mantenuta per hosting statico e sottocartella.'],
  ['Login demo', 'OK', 'Password demo Inteliora2026 e localStorage operativo.'],
  ['Navigation shell', 'OK', 'Sidebar, Topbar, Command Center e hash routing disponibili.'],
  ['Dashboard Engine', 'OK', 'Layout engine e workspace preservati dalla Milestone 1.'],
  ['Design System', 'OK', 'Componenti UI centralizzati dalla Milestone 2.'],
  ['Business Model', 'OK', 'Dataset unico e KPI condivisi dalla Milestone 3.'],
  ['AI Decision Engine', 'OK', 'Layer decisionale centrale dalla Milestone 4.'],
];

export const rc1KnownNotes = [
  'npm audit segnala 1 vulnerabilità moderate e 1 high ereditate dalle dipendenze; non è stato applicato --force per evitare breaking change.',
  'Le funzioni AI sono simulate ma strutturate come layer prodotto, pronte per collegamento backend/API.',
  'Il salvataggio dashboard resta localStorage, con modello già predisposto per persistenza server-side.',
];
