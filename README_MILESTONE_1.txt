Inteliora® Decision Cockpit Enterprise — Milestone 1
Dashboard Engine Definitivo V3

Base di partenza: V113.24 AI Workspace & Autonomous Intelligence.

Interventi eseguiti:
- introdotta struttura src/app/dashboard-engine;
- aggiunto LayoutStore centralizzato per snapshot, normalizzazione griglia e metriche layout;
- aggiunto DashboardEngineStatus memoizzato;
- export layout aggiornato con engineVersion M1-Dashboard-Engine-V3;
- predisposizione SDK per evoluzioni widget/backend;
- migliorato exclude selector per evitare controlli su command center/notifiche;
- mantenuti drag & drop, resize, cestino, workspace, versioning, marketplace, AI Workspace e AI Copilot;
- vite.config.js non modificato: base './'.

Test eseguiti:
- npm install: OK
- npm run build: OK

Nota sicurezza npm:
- npm audit segnala 1 vulnerabilità moderate e 1 high nelle dipendenze correnti. Non ho eseguito npm audit fix --force per non introdurre breaking change automatici.

Test manuale consigliato:
1. npm install
2. npm run dev
3. login con Inteliora2026
4. aprire Executive Cockpit
5. cliccare Modifica
6. verificare drag widget, resize, cestino, Aggiungi widget, export layout
7. verificare che il badge mostri Engine v3
