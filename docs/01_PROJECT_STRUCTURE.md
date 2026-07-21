# Inteliora® Decision Cockpit Enterprise 2.0

# 01 --- PROJECT STRUCTURE

**Versione documento:** 2.0\
**Ultimo aggiornamento:** Luglio 2026

------------------------------------------------------------------------

# Obiettivo

Questo documento descrive la struttura ufficiale del progetto Inteliora®
Decision Cockpit Enterprise.

Da questo momento rappresenta il riferimento principale per qualsiasi
evoluzione della piattaforma.

------------------------------------------------------------------------

# Filosofia del progetto

Inteliora® è una piattaforma SaaS Enterprise AI-Native dedicata a:

-   Corporate Intelligence
-   Customer Intelligence
-   Supplier Intelligence
-   ESG Intelligence
-   Risk Intelligence
-   Decision Support
-   AI Advisor
-   Early Warning
-   Monitoring
-   Scorecard
-   Portfolio Management

------------------------------------------------------------------------

# Struttura del progetto

``` text
Root
├── docs/
├── public/
├── src/
├── package.json
├── vite.config.js
└── README.md
```

## Struttura `src`

``` text
src/
├── app/
├── components/
│   ├── layout/
│   ├── ui/
│   ├── charts/
│   └── intelligence/
├── data/
│   ├── master/
│   ├── core/
│   ├── services/
│   └── adapters/
├── pages/
├── styles/
├── utils/
├── App.jsx
└── main.jsx
```

------------------------------------------------------------------------

# Data Layer

## master

Contiene il dataset principale (`companies.js`). Non modificare
direttamente.

## core

Repository, motore statistico, ricerca e helper.

## services

Filtri e aggregazioni.

## adapters

Adattano il repository ai moduli React.

## Hook

`useEnterpriseData.js` è l'unico punto di accesso ai dati.

------------------------------------------------------------------------

# Moduli principali

-   Executive Cockpit
-   Customer Intelligence
-   Risk Intelligence
-   Scorecard 360
-   Digital Twin
-   ESG Cockpit
-   AI Advisor

------------------------------------------------------------------------

# Componenti Master

-   Shell
-   Sidebar
-   Topbar
-   EnterpriseSurface
-   DashboardLayoutEngine
-   CommandCenter

Questi componenti costituiscono la base della piattaforma.

------------------------------------------------------------------------

# Design System

## CSS legacy (congelati)

-   enterprise.css
-   enterprise-surface.css
-   enterprise-theme-layer.css

Non aggiungere nuove regole salvo correzioni di bug.

## Nuovi CSS modulari

-   enterprise-navigation.css
-   enterprise-widgets.css
-   enterprise-kpi.css
-   enterprise-table.css
-   enterprise-charts.css
-   enterprise-motion.css
-   enterprise-responsive.css

------------------------------------------------------------------------

# Regole di sviluppo

Per ogni intervento:

1.  Audit
2.  Analisi criticità
3.  Decisione
4.  Implementazione
5.  Test (`npm run dev`)
6.  Build (`npm run build`)

------------------------------------------------------------------------

# Compatibilità

-   React
-   Vite
-   `base: './'`
-   Hosting statico
-   Aruba
-   Register

------------------------------------------------------------------------

# Obiettivo finale

Realizzare una piattaforma enterprise comparabile, per qualità percepita
e UX, ai principali prodotti SaaS B2B del mercato.

------------------------------------------------------------------------

**End of document**
