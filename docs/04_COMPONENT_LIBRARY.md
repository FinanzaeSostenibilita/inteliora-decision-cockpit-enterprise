# Inteliora® Decision Cockpit Enterprise 2.0

# 04 --- COMPONENT LIBRARY

**Versione:** 2.0\
**Aggiornamento:** Luglio 2026

------------------------------------------------------------------------

# Scopo

Questo documento definisce i componenti React riutilizzabili della
piattaforma, il loro ruolo e le regole di utilizzo.

------------------------------------------------------------------------

# Layout

## Shell

Contenitore principale dell'applicazione.

**Responsabilità** - Orchestrazione layout - Apertura modali globali -
Integrazione Sidebar e Topbar

------------------------------------------------------------------------

## Sidebar

Responsabile della navigazione principale.

Non deve contenere logica di business.

------------------------------------------------------------------------

## Topbar

Responsabile del contesto corrente.

Funzioni: - ricerca - notifiche - AI - selezione workspace

------------------------------------------------------------------------

# Surface

## EnterpriseSurface

Componente base da cui derivano:

-   Panel
-   Card
-   Widget
-   AI Box
-   Table Container

------------------------------------------------------------------------

## Panel

Contenitore standard per informazioni.

Varianti: - standard - hero - ai - compact

------------------------------------------------------------------------

# KPI

## EnterpriseKpiCard

Visualizzazione KPI uniforme.

Campi tipici:

-   titolo
-   valore
-   trend
-   icona
-   stato

------------------------------------------------------------------------

# Tabelle

## DataTable

Caratteristiche:

-   responsive
-   ordinabile
-   filtrabile
-   esportabile

------------------------------------------------------------------------

# Visualizzazioni

Componenti SVG:

-   LineChart
-   DonutChart
-   RadarChart
-   GaugeChart
-   HeatMap
-   BubbleChart
-   Sparkline
-   GeoMap

------------------------------------------------------------------------

# AI

## AiInsightBox

Visualizza:

-   insight
-   raccomandazioni
-   azioni

Mai utilizzare per logica applicativa.

------------------------------------------------------------------------

# Regole

Ogni componente deve:

-   essere riutilizzabile
-   avere responsabilità singola
-   evitare accesso diretto ai dati
-   ricevere dati via props
-   supportare memoizzazione quando utile

------------------------------------------------------------------------

# Convenzioni

-   Un componente = un file
-   Nessuna duplicazione
-   CSS separato quando necessario
-   Nomi descrittivi
-   Compatibilità Vite

------------------------------------------------------------------------

# Stato attuale

## Stabili

-   Shell
-   EnterpriseSurface
-   ExecutiveCockpit
-   CustomerIntelligence
-   RiskIntelligence
-   Scorecard360
-   DigitalTwin
-   ESGCockpit
-   AiAdvisor

## Da evolvere

-   Sidebar
-   Topbar
-   DashboardLayoutEngine
-   Widget Catalog
-   Command Center

------------------------------------------------------------------------

# Obiettivo

Costruire una libreria di componenti enterprise coerente e
riutilizzabile su tutta la piattaforma.

**End of document**
