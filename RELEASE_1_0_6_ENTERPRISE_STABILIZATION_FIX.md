# Inteliora® Enterprise 1.0.6 – Enterprise Stabilization Fix

## File modificati
- `src/App.jsx`
- `src/styles/enterprise-stabilization-106.css` nuovo
- `src/pages/NewCustomerApproval.jsx`

## Correzioni incluse
- Topbar Enterprise stabilizzata con tre aree logiche: workspace/pagina, ricerca globale, azioni rapide.
- Toolbar dashboard ordinata in gruppi: Workspace, Dashboard, Governance, AI, Layout pagina.
- Catalogo widget corretto come drawer laterale destro con ricerca, categorie, nome widget, descrizione, destinatari, dati utilizzati e pulsante `+ Inserisci`.
- Correzione globale del contrasto su sfondi bianchi: pannelli, KPI, tabelle, audit log, delibera nuovo cliente, email automatiche.
- KPI e card credito resi più leggibili, con overflow controllato.
- Tabelle con header blu scuro e testo blu leggibile.
- Scheda prima fornitura: dropdown suggerimenti, campi e API grid stabilizzati per evitare sovrapposizioni.
- `Richiedi informazione commerciale via API` e `Simula richiesta provider` non aprono PDF: registrano richiesta API sandbox, attività, output operativo e toast.
- Email automatiche e preview con testo contenuto nel campo.

## Test
- `npm install` completato.
- `npm run build` completato con Vite.

## Note pubblicazione
- `vite.config.js` mantiene `base: './'`.
- `node_modules` escluso dallo ZIP.
- Dopo estrazione: `npm install`, `npm run dev`, `npm run build`.
