Inteliora® Decision Cockpit Enterprise — Milestone 2
Enterprise UI Framework

Interventi principali:
- introdotta libreria UI centrale in src/components/ui;
- aggiunti Button, IconButton, Icon SVG nativo, Modal, Toolbar, EmptyState, Skeleton;
- introdotta EnterpriseDataTable con ricerca, sorting, paginazione ed export CSV;
- rifattorizzati Panel, KpiCard e DataTable per usare il nuovo framework visivo;
- rafforzato Design System dark enterprise con modali centrate, card, KPI, tabelle e pulsanti coerenti;
- aggiornata topbar con icone SVG native, eliminando simboli/emoji distorti;
- mantenuto vite.config.js con base './'.

Test eseguiti:
- npm install
- npm run build

Note:
La Milestone 2 costruisce la base UI condivisa. Le pagine legacy possono continuare a funzionare, ma i nuovi sviluppi dovranno usare esclusivamente i componenti in src/components/ui.
