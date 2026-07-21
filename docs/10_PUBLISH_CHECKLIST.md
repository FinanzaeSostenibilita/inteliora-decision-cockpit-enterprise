# Inteliora® Decision Cockpit Enterprise 2.0

# 10 --- PUBLISH CHECKLIST

**Versione documento:** 2.0\
**Aggiornamento:** Luglio 2026

------------------------------------------------------------------------

# Scopo

Questa checklist definisce le verifiche obbligatorie prima di ogni
pubblicazione della piattaforma.

------------------------------------------------------------------------

# 1. Verifica progetto

-   [ ] Nessun errore in console.
-   [ ] Nessuna pagina bianca.
-   [ ] Tutti i moduli apribili.
-   [ ] Routing corretto.

------------------------------------------------------------------------

# 2. Build

Eseguire:

``` bash
npm install
npm run dev
npm run build
```

Verificare:

-   [ ] Build completata.
-   [ ] Cartella `dist` generata.
-   [ ] Nessun warning bloccante.

------------------------------------------------------------------------

# 3. Hosting

Verificare:

-   [ ] `vite.config.js` con `base: './'`
-   [ ] Compatibilità hosting statico.
-   [ ] Percorsi asset corretti.
-   [ ] Logo e immagini caricati.

------------------------------------------------------------------------

# 4. Layout

Controllare:

-   [ ] Sidebar
-   [ ] Topbar
-   [ ] Dashboard
-   [ ] Responsive desktop
-   [ ] Responsive tablet
-   [ ] Responsive mobile

------------------------------------------------------------------------

# 5. Funzionalità

Verificare:

-   [ ] Executive Cockpit
-   [ ] Customer Intelligence
-   [ ] Risk Intelligence
-   [ ] Scorecard 360
-   [ ] Digital Twin
-   [ ] ESG Cockpit
-   [ ] AI Advisor

------------------------------------------------------------------------

# 6. Data Layer

-   [ ] Repository operativo.
-   [ ] Adapter funzionanti.
-   [ ] Hook `useEnterpriseData` operativo.
-   [ ] Nessun accesso diretto al dataset.

------------------------------------------------------------------------

# 7. Design System

-   [ ] Coerenza colori.
-   [ ] Tipografia uniforme.
-   [ ] Componenti riutilizzati.
-   [ ] Nessuna nuova regola nei CSS legacy.

------------------------------------------------------------------------

# 8. Performance

-   [ ] Nessun rendering anomalo.
-   [ ] Componenti memoizzati dove previsto.
-   [ ] Tempi di caricamento accettabili.

------------------------------------------------------------------------

# 9. Documentazione

Aggiornare se necessario:

-   ChangeLog
-   Release Notes
-   Roadmap

------------------------------------------------------------------------

# 10. Approvazione finale

Prima della pubblicazione confermare:

-   [ ] Test completati.
-   [ ] Build verificata.
-   [ ] Hosting verificato.
-   [ ] Demo pronta.

------------------------------------------------------------------------

# Esito

☐ APPROVATO

☐ DA CORREGGERE

------------------------------------------------------------------------

**End of document**
