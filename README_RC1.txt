Inteliora® Decision Cockpit Enterprise — RC1 Production Readiness

Base: Milestone 4 AI Decision Intelligence
Release: 1.0.0-rc1

Cosa contiene RC1
- Stabilizzazione architetturale della shell React.
- Lazy routing e Suspense fallback per ridurre carico iniziale.
- Enterprise Error Boundary per evitare pagina bianca in caso di errore modulo.
- Pannello RC1 Enterprise Production Readiness nella home guidata.
- Quality gate visibili: npm install, build, base ./, login, navigation shell, dashboard engine, design system, business model, AI decision engine.
- Nuovo CSS rc1-production-readiness.css con loader, readiness panel e platform guard.
- Mantenuti Dashboard Engine, Widget Engine, Workspace, Marketplace, AI Workspace, Business Model e AI Decision Engine.

File principali aggiunti/modificati
- src/App.jsx
- src/components/layout/EnterpriseErrorBoundary.jsx
- src/components/enterprise/ProductionReadinessPanel.jsx
- src/data/productionReadiness.js
- src/styles/rc1-production-readiness.css
- src/pages/GuidedHome.jsx
- package.json

Test eseguiti
- npm install: OK
- npm run build: OK
- vite.config.js mantiene base './'

Note
- npm audit segnala ancora 1 vulnerabilità moderate e 1 high ereditate dalle dipendenze.
- Non è stato eseguito npm audit fix --force per evitare breaking change.

Istruzioni
1. Estrarre lo ZIP.
2. Aprire la cartella in VS Code.
3. Eseguire npm install.
4. Eseguire npm run dev.
5. Login demo: Inteliora2026.
6. Per pubblicazione: npm run build e caricare il contenuto della cartella dist nella sottocartella hosting.
