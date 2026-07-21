Inteliora® Decision Cockpit Enterprise - Milestone 3
Business Modules Integration

Contenuto release:
- Unified Business Model centralizzato in src/data/businessModel.js.
- Arricchimento anagrafiche con metriche operative condivise: esposizione, scaduto, DSO, retention, potenziale commerciale, bankability score, private debt readiness, ESG gap e priorità AI.
- Moduli Executive, Credit, Customer, Supplier, Finance, ESG, Geo e AI alimentati dallo stesso modello dati.
- Nuovo pannello Unified Business Model in home per mostrare copertura dati e coerenza cross-module.
- Passaggio del businessModel a tutte le pagine tramite App props, predisposto per sostituire progressivamente calcoli locali residui.
- Compatibilità Vite mantenuta con base './'.

Test richiesti:
1. npm install
2. npm run dev
3. npm run build

Nota tecnica:
La Milestone 3 introduce il modello dati unico senza rimuovere i calcoli locali esistenti, così da evitare regressioni o pagina bianca. La sostituzione completa dei calcoli duplicati nei singoli moduli può essere completata nella Milestone 4 di stabilizzazione.
