# Inteliora® Decision Cockpit Enterprise 2.0

# 06 --- DEVELOPMENT GUIDELINES

**Versione:** 2.0\
**Aggiornamento:** Luglio 2026

------------------------------------------------------------------------

# Scopo

Definire le regole operative ufficiali per lo sviluppo della
piattaforma.

Queste linee guida devono essere seguite per ogni nuovo sprint,
componente o refactoring.

------------------------------------------------------------------------

# Principi

-   Stabilità prima delle nuove funzionalità.
-   Un solo file definitivo per intervento.
-   Nessuna duplicazione di codice.
-   Componenti riutilizzabili.
-   Design System prima della personalizzazione.

------------------------------------------------------------------------

# Workflow di sviluppo

Per ogni attività:

1.  Audit del file esistente.
2.  Analisi delle criticità.
3.  Decisione:
    -   mantenere
    -   rifinire
    -   riscrivere
4.  Implementazione completa.
5.  Test:
    -   `npm run dev`
    -   `npm run build`

------------------------------------------------------------------------

# Regole React

-   Un componente = un file.
-   Preferire `React.memo` quando opportuno.
-   Utilizzare `useMemo` e `useCallback` per evitare ricalcoli inutili.
-   Nessuna logica di business nelle pagine.

------------------------------------------------------------------------

# Regole CSS

## Legacy

I file storici sono congelati.

Correzioni solo per bug critici.

## Nuovi stili

Ogni nuovo stile deve essere inserito nei layer modulari previsti dal
Design System.

------------------------------------------------------------------------

# Gestione dati

-   Nessun accesso diretto a `companies.js`.
-   Tutti i dati passano da Repository → Services → Adapter → Hook.

------------------------------------------------------------------------

# Naming

Componenti: - PascalCase

Hook: - useNomeHook

File CSS: - enterprise-\*.css

------------------------------------------------------------------------

# Controllo qualità

Prima di ogni commit verificare:

-   nessun errore console;
-   nessuna pagina bianca;
-   layout responsive;
-   build completata.

------------------------------------------------------------------------

# Pubblicazione

Checklist minima:

-   `npm install`
-   `npm run dev`
-   `npm run build`
-   verifica cartella `dist`
-   controllo `vite.config.js`
-   test hosting statico

------------------------------------------------------------------------

# Documentazione

Ogni modifica significativa deve essere riportata:

-   nel ChangeLog;
-   nelle Release Notes;
-   nella Roadmap, se impatta gli sprint futuri.

------------------------------------------------------------------------

# Obiettivo

Mantenere Inteliora® coerente, stabile e facilmente estendibile nel
tempo.

**End of document**
