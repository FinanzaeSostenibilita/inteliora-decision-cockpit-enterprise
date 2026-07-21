# Inteliora® Decision Cockpit Enterprise 2.0

# 03 --- DESIGN SYSTEM

**Versione:** 2.0\
**Aggiornamento:** Luglio 2026

------------------------------------------------------------------------

# Obiettivo

Definire un linguaggio visivo unico e coerente per tutta la piattaforma.

Il Design System deve garantire uniformità tra tutti i moduli e ridurre
la necessità di CSS specifico per singola pagina.

------------------------------------------------------------------------

# Principi

-   Coerenza visiva
-   Modularità
-   Riuso dei componenti
-   Accessibilità
-   Performance
-   Responsive by design

------------------------------------------------------------------------

# Palette ufficiale

  Ruolo              Colore
  ------------------ -----------
  Background         `#03111F`
  Surface            `#071A2E`
  Surface Elevata    `#09233D`
  Blu Inteliora      `#006BFF`
  Azzurro            `#00A3FF`
  Oro                `#F4B000`
  Verde              `#35D06F`
  Rosso              `#FF3B30`
  Arancione          `#FF8A00`
  Viola AI           `#9B5CFF`
  Testo Primario     `#FFFFFF`
  Testo Secondario   `#AEBBD0`

------------------------------------------------------------------------

# Tipografia

-   Font: Inter
-   Titoli: 700--900
-   Testo: 400--500
-   Numeri KPI: 800--900

------------------------------------------------------------------------

# Componenti fondamentali

## Layout

-   Shell
-   Sidebar
-   Topbar
-   Workspace

## Surface

-   EnterpriseSurface
-   Panel
-   Card
-   Widget

## Dati

-   KpiCard
-   DataTable
-   AlertCard
-   AI Insight

## Visualizzazioni

-   Line Chart
-   Donut
-   Gauge
-   Radar
-   Heat Map
-   Bubble
-   Geo Map

------------------------------------------------------------------------

# Spaziature

-   XS: 4 px
-   S: 8 px
-   M: 16 px
-   L: 24 px
-   XL: 32 px
-   XXL: 48 px

------------------------------------------------------------------------

# Border Radius

-   Small: 10 px
-   Medium: 14 px
-   Large: 18 px
-   XL: 24 px

------------------------------------------------------------------------

# Ombre

-   Light: pannelli standard
-   Medium: widget
-   Heavy: modali e drawer

------------------------------------------------------------------------

# Stati

## Success

Verde

## Warning

Arancione

## Error

Rosso

## Information

Blu

## AI

Viola

------------------------------------------------------------------------

# CSS Strategy

## Legacy (congelati)

-   enterprise.css
-   enterprise-surface.css
-   enterprise-theme-layer.css

## Nuovi layer

-   enterprise-navigation.css
-   enterprise-widgets.css
-   enterprise-kpi.css
-   enterprise-table.css
-   enterprise-charts.css
-   enterprise-motion.css
-   enterprise-responsive.css

------------------------------------------------------------------------

# Regole

-   Nessun !important salvo casi eccezionali.
-   Nessuna duplicazione di componenti.
-   Ogni nuovo componente deve usare i design token.
-   Prima modificare il Design System, poi le singole pagine.

------------------------------------------------------------------------

# Obiettivo finale

Un'interfaccia coerente, riconoscibile e comparabile ai principali
prodotti SaaS enterprise.

**End of document**
