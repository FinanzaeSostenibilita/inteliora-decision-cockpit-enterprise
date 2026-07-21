# Inteliora® Decision Cockpit Enterprise 2.0

# 05 --- DATA ENGINE

**Versione:** 2.0\
**Aggiornamento:** Luglio 2026

------------------------------------------------------------------------

# Obiettivo

Descrivere il funzionamento del motore dati Enterprise che alimenta
l'intera piattaforma Inteliora®.

------------------------------------------------------------------------

# Principio fondamentale

Esiste **una sola fonte dati**.

    master/companies.js

Tutti i moduli leggono i dati esclusivamente attraverso il Core
Enterprise Framework.

------------------------------------------------------------------------

# Architettura

``` text
Master Dataset
      │
      ▼
companyRepository
      │
      ▼
Enterprise Services
      │
      ▼
Adapters
      │
      ▼
useEnterpriseData
      │
      ▼
React Pages
```

------------------------------------------------------------------------

# Master Dataset

Percorso:

    src/data/master/companies.js

Contiene le anagrafiche demo e rappresenta la Single Source of Truth.

------------------------------------------------------------------------

# Repository

File:

-   companyRepository.js
-   repositoryHelpers.js

Responsabilità:

-   lettura dataset
-   normalizzazione
-   accesso unificato ai dati

Il repository non contiene logica UI.

------------------------------------------------------------------------

# Enterprise Services

## statisticsEngine

Calcola KPI aggregati.

## searchEngine

Gestisce la ricerca full-text.

## companyFilters

Applica filtri.

## companyAggregations

Calcola aggregazioni.

------------------------------------------------------------------------

# Adapter Layer

Ogni pagina possiede un adapter dedicato.

Esempi:

-   executiveAdapter
-   customerAdapter
-   riskAdapter
-   scorecardAdapter
-   digitalTwinAdapter
-   aiAdvisorAdapter

Responsabilità:

-   trasformare il repository nel formato richiesto dalla UI
-   nessun rendering
-   nessuna logica React

------------------------------------------------------------------------

# Hook

    useEnterpriseData()

È l'unico punto di accesso ai dati da parte dei componenti React.

------------------------------------------------------------------------

# Flusso dati

``` text
companies.js
      │
Repository
      │
Services
      │
Adapter
      │
Hook
      │
Componenti React
```

------------------------------------------------------------------------

# Regole

-   Nessun componente React legge direttamente il dataset.
-   Nessuna pagina richiama il repository.
-   Tutto passa dagli adapter.
-   Gli adapter non devono contenere JSX.

------------------------------------------------------------------------

# Performance

Utilizzare quando opportuno:

-   React.memo
-   useMemo
-   useCallback

Evitare duplicazioni del dataset.

------------------------------------------------------------------------

# Estensioni future

Il Data Engine è predisposto per:

-   API REST
-   ERP
-   CRM
-   Open Data
-   Data Warehouse
-   Provider esterni
-   AI Knowledge Base

senza modificare i moduli React.

------------------------------------------------------------------------

# Obiettivo finale

Rendere il motore dati indipendente dalla UI e facilmente estendibile a
sorgenti dati reali.

**End of document**
