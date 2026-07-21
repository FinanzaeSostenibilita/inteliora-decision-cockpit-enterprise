# Inteliora® Dashboard Engine — Milestone 1

Questa milestone consolida il motore dashboard in una struttura riutilizzabile e predisposta per backend.

## Obiettivi completati

- Persistenza layout per pagina e dashboard.
- Normalizzazione griglia `x / y / w / h`.
- Snapshot esportabili con versione engine.
- Metriche layout: widget, righe, area occupata, densità.
- Base SDK per futuri widget e dashboard template.

## File principali

- `src/components/layout/DashboardLayoutEngine.jsx`
- `src/app/dashboard-engine/LayoutStore.js`
- `src/app/dashboard-engine/DashboardEngineStatus.jsx`
- `src/data/widgetRegistry.js`

## Compatibilità

- React + Vite.
- Nessuna libreria aggiunta.
- `vite.config.js` mantiene `base: './'`.
