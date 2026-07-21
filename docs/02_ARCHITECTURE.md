# Inteliora® Decision Cockpit Enterprise 2.0

# 02 --- ARCHITECTURE

**Versione:** 2.0\
**Aggiornamento:** Luglio 2026

------------------------------------------------------------------------

# Visione architetturale

Inteliora® adotta un'architettura modulare a livelli per separare dati,
logica, presentazione e UX.

``` text
Presentation Layer
    │
    ▼
Layout Layer
    │
    ▼
Feature Modules
    │
    ▼
Adapters
    │
    ▼
Enterprise Data Services
    │
    ▼
Repository
    │
    ▼
Master Dataset
```

------------------------------------------------------------------------

# Livelli

## 1. Presentation Layer

Contiene pagine React (`src/pages`) e componenti UI. Nessuna logica di
business.

## 2. Layout Layer

Componenti condivisi: - Shell - Sidebar - Topbar -
DashboardLayoutEngine - EnterpriseSurface

Gestiscono esclusivamente layout e navigazione.

## 3. Feature Modules

Ogni modulo è indipendente:

-   Executive Cockpit
-   Customer Intelligence
-   Risk Intelligence
-   Scorecard 360
-   Digital Twin
-   ESG Cockpit
-   AI Advisor

Ogni modulo utilizza solo il proprio adapter.

## 4. Adapter Layer

Trasforma i dati del repository nel formato richiesto dalla pagina.

    Repository
       ↓
    Adapter
       ↓
    React Page

Gli adapter non devono contenere codice UI.

## 5. Enterprise Services

Servizi condivisi: - companyFilters - companyAggregations -
statisticsEngine - searchEngine

Sono riutilizzabili da tutti i moduli.

## 6. Repository Layer

`companyRepository.js` rappresenta l'unico accesso al dataset.

Nessun componente React legge direttamente `companies.js`.

## 7. Master Dataset

`src/data/master/companies.js`

Fonte dati unica della demo.

------------------------------------------------------------------------

# Flusso dati

``` text
companies.js
      │
companyRepository
      │
Services
      │
Adapter
      │
useEnterpriseData
      │
React Page
      │
Enterprise Components
```

------------------------------------------------------------------------

# Design System

La UI è separata dalla logica.

-   React → comportamento
-   CSS → aspetto
-   SVG → visualizzazione dati

------------------------------------------------------------------------

# Principi architetturali

-   Single Source of Truth
-   Componenti riutilizzabili
-   Nessuna duplicazione della logica
-   Nessun accesso diretto ai dati dal layer UI
-   Separazione fra business logic e presentazione
-   Compatibilità Vite + hosting statico

------------------------------------------------------------------------

# Componenti congelati

Non modificare salvo bug critici:

-   Repository
-   Adapter
-   useEnterpriseData
-   EnterpriseSurface
-   Shell

------------------------------------------------------------------------

# Evoluzione prevista

## Sprint A

Stabilizzazione.

## Sprint B

Enterprise Design System.

## Sprint C

Enterprise UX.

## Sprint D

Visual Analytics.

## Sprint E

AI Decision Platform.

------------------------------------------------------------------------

**End of document**
