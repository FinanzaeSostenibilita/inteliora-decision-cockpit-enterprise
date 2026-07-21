Inteliora® Enterprise 1.0.5 - Sprint 2 Reale

Intervento eseguito su codice React/Vite esistente senza modificare architettura, routing o dataset.

File modificati/aggiunti:
- src/App.jsx
  Import del nuovo foglio stile finale di polish Sprint 2.
- src/styles/enterprise-ux-polish-sprint2.css
  Nuovo layer CSS finale per contrasto, KPI, tabelle, pulsanti e layout light.

Correzioni incluse:
- testo blu scuro su pannelli/sfondi bianchi;
- leggibilità Delibera nuovo cliente, Audit log, Email automatiche, API box, tabelle e form;
- KPI con label non tagliate e valori più leggibili;
- tabelle con header dark enterprise e righe bianche leggibili;
- pulsanti e action row con wrapping controllato;
- riduzione sovrapposizioni nella scheda Prima fornitura e suggerimenti cliente;
- preview email con testo scuro e contenuto dentro il campo.

Test:
- npm install
- npm run build

Compatibilità:
- Vite con base './' invariato.
- Nessuna nuova libreria.
- node_modules escluso dallo ZIP finale.
