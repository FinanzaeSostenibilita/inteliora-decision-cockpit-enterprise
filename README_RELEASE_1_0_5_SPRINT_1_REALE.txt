Inteliora® Enterprise 1.0.5 - Sprint 1 Fix Reale

Intervento reale eseguito sul codice sorgente della baseline ufficiale.

File modificati:
- src/components/layout/DashboardLayoutEngine.jsx
- src/styles/dashboard-layout-engine.css
- src/styles/enterprise.css

Modifiche incluse:
1. Toolbar dashboard riorganizzata per gruppi logici:
   - Workspace
   - Dashboard
   - Governance
   - AI
   - Layout pagina
2. Pulsante + Aggiungi widget sempre disponibile nella toolbar layout.
3. Catalogo widget mantenuto come drawer laterale destro, non popup fullscreen.
4. Catalogo widget con ricerca, categorie, nome widget, descrizione, chi lo utilizza, dati utilizzati e pulsante Inserisci.
5. Topbar stabilizzata con griglia responsive per ridurre sovrapposizioni tra ricerca globale, contesto pagina e azioni.
6. Build Vite rigenerata nella cartella dist.

Test eseguiti:
- npm install: OK
- npm run build: OK

Note:
- node_modules escluso dallo ZIP.
- vite.config.js mantiene base './'.
- Dopo estrazione eseguire npm install e npm run dev.
