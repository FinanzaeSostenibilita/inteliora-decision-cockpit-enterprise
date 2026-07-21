import { useMemo, useState } from "react";
import Panel from "../components/ui/Panel";
import Badge from "../components/ui/Badge";
import LineChart from "../components/charts/LineChart";
import DonutChart from "../components/charts/DonutChart";
import RadarChart from "../components/charts/RadarChart";
import GaugeChart from "../components/charts/GaugeChart";
import DataTable from "../components/ui/DataTable";
import { getScorecardData } from "../data/useEnterpriseData";
import EnterpriseModuleLayout from "../components/layout/EnterpriseModuleLayout";

const tabs = [
  { id: "overview", label: "Executive Overview" },
  { id: "portfolio", label: "Portafoglio" },
  { id: "risk", label: "Rischio" },
  { id: "opportunities", label: "Opportunità" },
  { id: "actions", label: "Azioni" },
];

const months = [
  "Gen",
  "Feb",
  "Mar",
  "Apr",
  "Mag",
  "Giu",
  "Lug",
  "Ago",
  "Set",
  "Ott",
  "Nov",
  "Dic",
];

const safeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const clamp = (value, min = 0, max = 100) =>
  Math.max(min, Math.min(max, safeNumber(value, min)));

const formatCurrency = (value) => {
  const number = safeNumber(value, 0);
  if (number >= 1000000000) return `€${(number / 1000000000).toFixed(1)}B`;
  if (number >= 1000000) return `€${(number / 1000000).toFixed(1)}M`;
  if (number >= 1000) return `€${(number / 1000).toFixed(1)}K`;
  return `€${number.toFixed(0)}`;
};

const toneFromScore = (score) => {
  const value = safeNumber(score);
  if (value >= 75) return "green";
  if (value >= 60) return "blue";
  if (value >= 45) return "orange";
  return "red";
};

const normalizeCompany = (company, scorecardData) => {
  const source =
    company ?? scorecardData?.selectedCompany ?? scorecardData?.scorecards?.[0] ?? {};

  const score = clamp(source.score ?? source.gauge?.value ?? source.kpis?.score ?? 68);
  const risk = clamp(source.risk ?? source.kpis?.riskScore ?? 100 - score);
  const esg = clamp(source.esg ?? source.esgScore ?? source.kpis?.esgScore ?? 62);
  const revenue = safeNumber(source.revenue ?? source.turnover ?? 24500000, 24500000);
  const ebitda = safeNumber(source.ebitda ?? source.kpis?.ebitda ?? revenue * 0.11, revenue * 0.11);
  const pfn = safeNumber(source.pfn ?? source.netDebt ?? revenue * 0.18, revenue * 0.18);

  return {
    ...source,
    id: source.id ?? "demo-executive-company",
    name: source.name ?? "Azienda demo",
    sector: source.sector ?? "Corporate",
    region: source.region ?? "Italia",
    score,
    risk,
    esg,
    revenue,
    ebitda,
    pfn,
    growth: safeNumber(source.growth ?? source.kpis?.growth ?? 8.4, 8.4),
    margin: safeNumber(source.margin ?? source.kpis?.margin ?? (ebitda / Math.max(revenue, 1)) * 100, 11),
    liquidity: clamp(source.liquidity ?? source.kpis?.liquidity ?? 72),
    dataQuality: clamp(source.dataQuality ?? source.kpis?.dataQuality ?? 84),
  };
};

const buildPortfolioRows = (scorecardData, activeCompany) => {
  const rows = scorecardData?.scorecards;
  if (Array.isArray(rows) && rows.length > 0) {
    return rows.slice(0, 8).map((item, index) => {
      const score = clamp(item.score ?? item.gauge?.value ?? item.kpis?.score ?? 60 + index * 3);
      const risk = clamp(item.risk ?? item.kpis?.riskScore ?? 100 - score);
      const esg = clamp(item.esg ?? item.esgScore ?? item.kpis?.esgScore ?? 55 + index * 2);

      return {
        name: item.name ?? `Azienda ${index + 1}`,
        sector: item.sector ?? "Corporate",
        revenue: formatCurrency(item.revenue ?? 12000000 + index * 1800000),
        score,
        risk,
        esg,
        status: score >= 70 && risk <= 35 ? "Solida" : score >= 55 ? "Monitorare" : "Critica",
      };
    });
  }

  return [
    {
      name: activeCompany.name,
      sector: activeCompany.sector,
      revenue: formatCurrency(activeCompany.revenue),
      score: activeCompany.score,
      risk: activeCompany.risk,
      esg: activeCompany.esg,
      status: activeCompany.score >= 70 ? "Solida" : "Monitorare",
    },
    {
      name: "Clienti strategici Nord",
      sector: "Industria",
      revenue: "€18.4M",
      score: 74,
      risk: 28,
      esg: 66,
      status: "Solida",
    },
    {
      name: "Fornitori critici",
      sector: "Supply Chain",
      revenue: "€9.8M",
      score: 57,
      risk: 48,
      esg: 59,
      status: "Monitorare",
    },
    {
      name: "Cluster PMI crescita",
      sector: "Servizi",
      revenue: "€14.2M",
      score: 69,
      risk: 34,
      esg: 61,
      status: "Solida",
    },
  ];
};

function ExecutiveMetricCard({ icon, label, value, tone, trend, target, insight, points }) {
  return (
    <article className={`executive-premium-kpi executive-premium-kpi--${tone}`}>
      <div className="executive-premium-kpi__top">
        <span className="executive-premium-kpi__icon">{icon}</span>
        <Badge tone={tone}>{trend}</Badge>
      </div>
      <div className="executive-premium-kpi__body">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <div className="executive-premium-kpi__sparkline" aria-hidden="true">
        {points.map((point, index) => (
          <i key={`${label}-${index}`} style={{ height: `${Math.max(12, point)}%` }} />
        ))}
      </div>
      <div className="executive-premium-kpi__footer">
        <span>{target}</span>
        <small>{insight}</small>
      </div>
    </article>
  );
}

function DecisionHero({ activeCompany, executiveScore }) {
  const riskCoverage = clamp(100 - activeCompany.risk);
  const debtRatio = activeCompany.pfn / Math.max(activeCompany.ebitda, 1);

  return (
    <section className="executive-visual-hero">
      <div className="executive-visual-hero__content">
        <div className="executive-visual-hero__eyebrow">
          <Badge tone="blue">Inteliora® Enterprise Command Center</Badge>
          <span>Board intelligence · Live portfolio view</span>
        </div>
        <h2>{activeCompany.name}</h2>
        <p>
          Vista direzionale integrata su solidità finanziaria, rischio, ESG, liquidità,
          qualità dati e priorità operative per CEO, CFO, Credit Manager e Board.
        </p>
        <div className="executive-visual-hero__facts">
          <span>{activeCompany.sector}</span>
          <span>{activeCompany.region}</span>
          <span>PFN/EBITDA {debtRatio.toFixed(1)}x</span>
          <span>Risk coverage {riskCoverage}/100</span>
        </div>
      </div>

      <div className="executive-visual-hero__score">
        <span>Executive Score</span>
        <strong>{executiveScore}<small>/100</small></strong>
        <div className="executive-visual-hero__track">
          <i style={{ width: `${executiveScore}%` }} />
        </div>
        <p>
          Profilo {executiveScore >= 75 ? "premium" : executiveScore >= 60 ? "solido" : "da presidiare"},
          con focus prioritario su rischio, liquidità e qualità informativa.
        </p>
      </div>
    </section>
  );
}


function EnterpriseVisualStyles() {
  return (
    <style>{`
      .executive-visual-excellence{
        --executive-bg:#f7f9fc;
        --executive-surface:#ffffff;
        --executive-border:rgba(15,23,42,.10);
        --executive-text:#0f172a;
        --executive-muted:#64748b;
        --executive-blue:#2563eb;
        --executive-green:#16a34a;
        --executive-orange:#f59e0b;
        --executive-red:#dc2626;
      }

      .executive-visual-hero{
        display:grid;
        grid-template-columns:minmax(0,1.55fr) minmax(280px,.45fr);
        gap:20px;
        padding:24px;
        margin-bottom:20px;
        border:1px solid var(--executive-border);
        border-radius:28px;
        background:
          radial-gradient(circle at 12% 18%,rgba(37,99,235,.16),transparent 30%),
          linear-gradient(135deg,#ffffff 0%,#f8fbff 44%,#eef5ff 100%);
        box-shadow:0 22px 60px rgba(15,23,42,.08);
        overflow:hidden;
      }

      .executive-visual-hero__eyebrow,
      .executive-visual-hero__facts,
      .executive-premium-kpi__top,
      .executive-premium-kpi__footer{
        display:flex;
        align-items:center;
        gap:10px;
        flex-wrap:wrap;
      }

      .executive-visual-hero__eyebrow span,
      .executive-visual-hero__facts span,
      .executive-premium-kpi__body span,
      .executive-premium-kpi__footer span,
      .executive-premium-kpi__footer small,
      .executive-insight-stack span{
        color:var(--executive-muted);
        font-size:12px;
        font-weight:700;
        letter-spacing:.02em;
      }

      .executive-visual-hero h2{
        margin:16px 0 8px;
        color:var(--executive-text);
        font-size:34px;
        line-height:1.05;
        letter-spacing:-.04em;
      }

      .executive-visual-hero p{
        max-width:860px;
        margin:0;
        color:#475569;
        font-size:15px;
        line-height:1.7;
      }

      .executive-visual-hero__facts{
        margin-top:18px;
      }

      .executive-visual-hero__facts span{
        padding:8px 11px;
        border:1px solid rgba(37,99,235,.12);
        border-radius:999px;
        background:rgba(255,255,255,.75);
      }

      .executive-visual-hero__score{
        padding:20px;
        border:1px solid rgba(37,99,235,.14);
        border-radius:24px;
        background:rgba(255,255,255,.78);
        box-shadow:inset 0 1px 0 rgba(255,255,255,.8);
      }

      .executive-visual-hero__score>span{
        display:block;
        color:var(--executive-muted);
        font-size:12px;
        font-weight:800;
        text-transform:uppercase;
        letter-spacing:.08em;
      }

      .executive-visual-hero__score strong{
        display:block;
        margin-top:8px;
        color:var(--executive-text);
        font-size:52px;
        line-height:1;
        letter-spacing:-.06em;
      }

      .executive-visual-hero__score small{
        margin-left:4px;
        color:var(--executive-muted);
        font-size:18px;
        letter-spacing:0;
      }

      .executive-visual-hero__track{
        height:10px;
        margin:16px 0;
        border-radius:999px;
        background:#e2e8f0;
        overflow:hidden;
      }

      .executive-visual-hero__track i{
        display:block;
        height:100%;
        border-radius:inherit;
        background:linear-gradient(90deg,#2563eb,#22c55e);
      }

      .executive-tabs-premium{
        margin-bottom:18px;
      }

      .executive-premium-kpi-grid{
        display:grid;
        grid-template-columns:repeat(6,minmax(0,1fr));
        gap:14px;
        margin-bottom:20px;
      }

      .executive-premium-kpi{
        position:relative;
        min-height:190px;
        padding:16px;
        border:1px solid var(--executive-border);
        border-radius:24px;
        background:linear-gradient(180deg,#ffffff 0%,#f8fafc 100%);
        box-shadow:0 16px 42px rgba(15,23,42,.06);
        overflow:hidden;
      }

      .executive-premium-kpi:before{
        content:"";
        position:absolute;
        inset:0 0 auto;
        height:4px;
        background:var(--executive-blue);
      }

      .executive-premium-kpi--green:before{background:var(--executive-green);}
      .executive-premium-kpi--orange:before{background:var(--executive-orange);}
      .executive-premium-kpi--red:before{background:var(--executive-red);}
      .executive-premium-kpi--blue:before{background:var(--executive-blue);}

      .executive-premium-kpi__top{
        justify-content:space-between;
      }

      .executive-premium-kpi__icon{
        display:grid;
        width:34px;
        height:34px;
        place-items:center;
        border-radius:13px;
        color:#1e293b;
        background:#eef4ff;
        font-size:15px;
        font-weight:900;
      }

      .executive-premium-kpi__body{
        margin-top:16px;
      }

      .executive-premium-kpi__body strong{
        display:block;
        margin-top:5px;
        color:var(--executive-text);
        font-size:25px;
        line-height:1;
        letter-spacing:-.04em;
      }

      .executive-premium-kpi__sparkline{
        display:flex;
        align-items:end;
        gap:5px;
        height:38px;
        margin:18px 0 14px;
      }

      .executive-premium-kpi__sparkline i{
        flex:1;
        min-width:4px;
        border-radius:999px 999px 4px 4px;
        background:linear-gradient(180deg,rgba(37,99,235,.9),rgba(37,99,235,.22));
      }

      .executive-premium-kpi--green .executive-premium-kpi__sparkline i{background:linear-gradient(180deg,rgba(22,163,74,.9),rgba(22,163,74,.2));}
      .executive-premium-kpi--orange .executive-premium-kpi__sparkline i{background:linear-gradient(180deg,rgba(245,158,11,.9),rgba(245,158,11,.2));}
      .executive-premium-kpi--red .executive-premium-kpi__sparkline i{background:linear-gradient(180deg,rgba(220,38,38,.9),rgba(220,38,38,.2));}

      .executive-premium-kpi__footer{
        justify-content:space-between;
        padding-top:10px;
        border-top:1px solid rgba(15,23,42,.08);
      }

      .executive-insight-stack,
      .executive-priority-list{
        display:grid;
        gap:12px;
      }

      .executive-insight-stack div,
      .executive-priority-list div{
        padding:13px;
        border:1px solid rgba(15,23,42,.08);
        border-radius:18px;
        background:linear-gradient(180deg,#ffffff,#f8fafc);
      }

      .executive-insight-stack strong{
        display:block;
        margin:4px 0 6px;
        color:var(--executive-text);
        font-size:14px;
      }

      .executive-insight-stack p{
        margin:0;
        color:#64748b;
        font-size:12px;
        line-height:1.55;
      }

      .executive-priority-list div{
        display:flex;
        gap:10px;
        align-items:flex-start;
      }

      .executive-priority-list span:last-child{
        color:#334155;
        font-size:13px;
        line-height:1.45;
      }

      @media (max-width:1200px){
        .executive-premium-kpi-grid{grid-template-columns:repeat(3,minmax(0,1fr));}
      }

      @media (max-width:900px){
        .executive-visual-hero{grid-template-columns:1fr;}
        .executive-premium-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
      }

      @media (max-width:640px){
        .executive-visual-hero{padding:18px;border-radius:22px;}
        .executive-visual-hero h2{font-size:27px;}
        .executive-premium-kpi-grid{grid-template-columns:1fr;}
      }
    `}</style>
  );
}

function InsightStack({ activeCompany, executiveScore }) {
  return (
    <div className="executive-insight-stack">
      <div>
        <span>AI Board Signal</span>
        <strong>{executiveScore >= 70 ? "Accelerare su crescita selettiva" : "Rafforzare presidio operativo"}</strong>
        <p>
          La combinazione tra score, rischio, ESG e qualità dati suggerisce una gestione
          direzionale focalizzata su cluster ad alto valore e monitoraggio esposizioni.
        </p>
      </div>
      <div>
        <span>Risk posture</span>
        <strong>{activeCompany.risk <= 35 ? "Presidiata" : "Monitoraggio attivo"}</strong>
        <p>
          Priorità su limiti operativi, PFN/EBITDA, scaduto, supply chain e alert di portafoglio.
        </p>
      </div>
      <div>
        <span>Enterprise readiness</span>
        <strong>{activeCompany.dataQuality >= 75 ? "Data room evoluta" : "Data quality da rafforzare"}</strong>
        <p>
          Qualità informativa, ESG e scorecard integrate migliorano board reporting e decisioni.
        </p>
      </div>
    </div>
  );
}

export default function ExecutiveCockpit({ company }) {
  const [activeTab, setActiveTab] = useState("overview");

  const scorecardData = useMemo(() => getScorecardData(), []);

  const activeCompany = useMemo(
    () => normalizeCompany(company, scorecardData),
    [company, scorecardData]
  );

  const portfolioRows = useMemo(
    () => buildPortfolioRows(scorecardData, activeCompany),
    [scorecardData, activeCompany]
  );

  const executiveScore = useMemo(() => {
    const financialWeight = activeCompany.score * 0.35;
    const riskWeight = (100 - activeCompany.risk) * 0.25;
    const esgWeight = activeCompany.esg * 0.2;
    const liquidityWeight = activeCompany.liquidity * 0.1;
    const dataWeight = activeCompany.dataQuality * 0.1;
    return clamp(financialWeight + riskWeight + esgWeight + liquidityWeight + dataWeight);
  }, [activeCompany]);

  const trend = useMemo(
    () =>
      months.map((month, index) => ({
        year: month,
        score: clamp(executiveScore - 5 + index * 0.9),
        revenue: clamp(58 + index * 2.4),
        risk: clamp(activeCompany.risk + 3 - index * 0.7),
        esg: clamp(activeCompany.esg - 4 + index * 0.65),
      })),
    [executiveScore, activeCompany]
  );

  const radarValues = useMemo(
    () => [
      activeCompany.score,
      100 - activeCompany.risk,
      activeCompany.esg,
      activeCompany.liquidity,
      clamp(activeCompany.margin * 6),
      activeCompany.dataQuality,
    ],
    [activeCompany]
  );

  const premiumKpis = useMemo(
    () => [
      {
        icon: "◆",
        label: "Executive Score",
        value: `${executiveScore}/100`,
        tone: toneFromScore(executiveScore),
        trend: executiveScore >= 70 ? "+4.2%" : "+1.1%",
        target: "Target board ≥75",
        insight: executiveScore >= 75 ? "Premium" : "In progress",
        points: [42, 48, 52, 58, 62, 68, executiveScore],
      },
      {
        icon: "€",
        label: "Ricavi",
        value: formatCurrency(activeCompany.revenue),
        tone: "blue",
        trend: `+${activeCompany.growth.toFixed(1)}%`,
        target: "Growth trajectory",
        insight: "Performance",
        points: [35, 41, 46, 52, 59, 63, 72],
      },
      {
        icon: "%",
        label: "EBITDA Margin",
        value: `${activeCompany.margin.toFixed(1)}%`,
        tone: activeCompany.margin >= 8 ? "green" : "orange",
        trend: activeCompany.margin >= 8 ? "Solido" : "Watch",
        target: "Target ≥8%",
        insight: "Marginalità",
        points: [38, 42, 47, 51, 56, 61, clamp(activeCompany.margin * 6)],
      },
      {
        icon: "!",
        label: "Risk Index",
        value: `${activeCompany.risk}/100`,
        tone: activeCompany.risk <= 35 ? "green" : activeCompany.risk <= 55 ? "orange" : "red",
        trend: activeCompany.risk <= 35 ? "Low" : "Monitor",
        target: "Target ≤35",
        insight: "Rischio",
        points: [64, 59, 55, 52, 48, 43, 100 - activeCompany.risk],
      },
      {
        icon: "E",
        label: "ESG Score",
        value: `${activeCompany.esg}/100`,
        tone: toneFromScore(activeCompany.esg),
        trend: activeCompany.esg >= 65 ? "+2.8%" : "Roadmap",
        target: "Target ≥70",
        insight: "Sostenibilità",
        points: [41, 45, 49, 55, 58, 62, activeCompany.esg],
      },
      {
        icon: "D",
        label: "Data Quality",
        value: `${activeCompany.dataQuality}/100`,
        tone: toneFromScore(activeCompany.dataQuality),
        trend: activeCompany.dataQuality >= 80 ? "High" : "Improve",
        target: "Target ≥85",
        insight: "Affidabilità dati",
        points: [50, 56, 61, 66, 72, 78, activeCompany.dataQuality],
      },
    ],
    [activeCompany, executiveScore]
  );

  const riskRows = [
    {
      area: "Credito e controparte",
      status: activeCompany.risk <= 35 ? "Presidiato" : "Monitorare",
      exposure: formatCurrency(activeCompany.revenue * 0.22),
      priority: activeCompany.risk <= 35 ? "Media" : "Alta",
      action: "Aggiornare scorecard clienti e limiti operativi",
    },
    {
      area: "Liquidità e PFN",
      status: activeCompany.pfn / Math.max(activeCompany.ebitda, 1) <= 3 ? "Presidiato" : "Monitorare",
      exposure: formatCurrency(activeCompany.pfn),
      priority: activeCompany.pfn / Math.max(activeCompany.ebitda, 1) <= 3 ? "Media" : "Alta",
      action: "Verificare covenant, DSCR e fabbisogno 12 mesi",
    },
    {
      area: "Supply chain",
      status: "Monitorare",
      exposure: formatCurrency(activeCompany.revenue * 0.18),
      priority: "Media",
      action: "Mappare fornitori critici e alternative operative",
    },
    {
      area: "ESG e compliance",
      status: activeCompany.esg >= 65 ? "Presidiato" : "Monitorare",
      exposure: "Qualitativa",
      priority: activeCompany.esg >= 65 ? "Media" : "Alta",
      action: "Integrare report ESG e tracciabilità documentale",
    },
  ];

  const opportunityRows = [
    {
      opportunity: "Finanza m/l termine",
      impact: "Alto",
      readiness: activeCompany.score >= 65 ? "Alta" : "Media",
      action: "Preparare data room e simulazione sostenibilità debito",
    },
    {
      opportunity: "Ottimizzazione fornitori informativi",
      impact: "Medio",
      readiness: "Alta",
      action: "Analizzare saving potenziale e copertura dati",
    },
    {
      opportunity: "Scorecard clienti e fornitori",
      impact: "Alto",
      readiness: "Alta",
      action: "Estendere scoring automatico ai cluster critici",
    },
    {
      opportunity: "ESG board reporting",
      impact: "Medio",
      readiness: activeCompany.esg >= 65 ? "Alta" : "Media",
      action: "Costruire report trimestrale per CdA e stakeholder",
    },
  ];

  const actionRows = [
    {
      action: "Validare executive score con dati aggiornati",
      owner: "CFO / Risk",
      deadline: "7 giorni",
      priority: "Alta",
    },
    {
      action: "Aggiornare cluster clienti da monitorare",
      owner: "Credit Manager",
      deadline: "14 giorni",
      priority: "Alta",
    },
    {
      action: "Produrre board report sintetico",
      owner: "Direzione",
      deadline: "30 giorni",
      priority: "Media",
    },
    {
      action: "Integrare ESG e supply chain nel cockpit",
      owner: "Sustainability / Procurement",
      deadline: "45 giorni",
      priority: "Media",
    },
  ];

  return (
    <EnterpriseModuleLayout
      title="Executive Cockpit"
      subtitle="Vista direzionale enterprise su performance, rischio, ESG, portafoglio e priorità operative per il board."
      company={activeCompany}
      toolbarRight={
        <div className="enterprise-module-actions executive-toolbar-actions">
          <button type="button">Aggiorna dati</button>
          <button type="button">Board Report</button>
          <button type="button">Export PDF</button>
        </div>
      }
      contentClassName="executive-cockpit enterprise-executive-cockpit executive-visual-excellence"
    >
      <EnterpriseVisualStyles />
      <DecisionHero activeCompany={activeCompany} executiveScore={executiveScore} />

      <div className="enterprise-module-tabs executive-tabs-premium">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => setActiveTab(tab.id)}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="executive-premium-kpi-grid">
        {premiumKpis.map((kpi) => (
          <ExecutiveMetricCard key={kpi.label} {...kpi} />
        ))}
      </div>

      {activeTab === "overview" && (
        <>
          <div className="grid three executive-visual-grid">
            <Panel title={`Executive Profile · ${activeCompany.name}`}>
              <GaugeChart
                value={executiveScore}
                label="/100"
                tone={toneFromScore(executiveScore)}
              />
            </Panel>

            <Panel title="Board Radar">
              <RadarChart values={radarValues} />
            </Panel>

            <Panel title="Trend direzionale 12 mesi">
              <LineChart
                data={trend}
                series={[
                  { key: "score", label: "Executive Score" },
                  { key: "revenue", label: "Performance" },
                  { key: "esg", label: "ESG" },
                ]}
                height={240}
              />
            </Panel>
          </div>

          <div className="grid three executive-visual-grid">
            <Panel title="Composizione score">
              <DonutChart
                center={executiveScore}
                items={[
                  { label: "Financial", value: activeCompany.score },
                  { label: "Risk", value: 100 - activeCompany.risk },
                  { label: "ESG", value: activeCompany.esg },
                  { label: "Liquidity", value: activeCompany.liquidity },
                ]}
              />
            </Panel>

            <Panel title="Executive Insight">
              <InsightStack activeCompany={activeCompany} executiveScore={executiveScore} />
            </Panel>

            <Panel title="Priorità board">
              <div className="executive-priority-list">
                <div>
                  <Badge tone="orange">Alta</Badge>
                  <span>Consolidare executive score e trend mensile.</span>
                </div>
                <div>
                  <Badge tone="blue">Board</Badge>
                  <span>Validare portafoglio clienti/fornitori critici.</span>
                </div>
                <div>
                  <Badge tone="green">Ready</Badge>
                  <span>Attivare board report finanziario, risk ed ESG.</span>
                </div>
              </div>
            </Panel>
          </div>
        </>
      )}

      {activeTab === "portfolio" && (
        <Panel title="Portafoglio enterprise">
          <DataTable
            columns={[
              { key: "name", label: "Nome" },
              { key: "sector", label: "Settore" },
              { key: "revenue", label: "Ricavi" },
              { key: "score", label: "Score" },
              { key: "risk", label: "Rischio" },
              { key: "esg", label: "ESG" },
              {
                key: "status",
                label: "Status",
                render: (r) => (
                  <Badge
                    tone={
                      r.status === "Solida"
                        ? "green"
                        : r.status === "Monitorare"
                          ? "orange"
                          : "red"
                    }
                  >
                    {r.status}
                  </Badge>
                ),
              },
            ]}
            rows={portfolioRows}
          />
        </Panel>
      )}

      {activeTab === "risk" && (
        <Panel title="Enterprise Risk Monitor">
          <DataTable
            columns={[
              { key: "area", label: "Area" },
              {
                key: "status",
                label: "Status",
                render: (r) => (
                  <Badge tone={r.status === "Presidiato" ? "green" : "orange"}>
                    {r.status}
                  </Badge>
                ),
              },
              { key: "exposure", label: "Esposizione" },
              {
                key: "priority",
                label: "Priorità",
                render: (r) => (
                  <Badge tone={r.priority === "Alta" ? "orange" : "blue"}>
                    {r.priority}
                  </Badge>
                ),
              },
              { key: "action", label: "Azione" },
            ]}
            rows={riskRows}
          />
        </Panel>
      )}

      {activeTab === "opportunities" && (
        <Panel title="Opportunità enterprise">
          <DataTable
            columns={[
              { key: "opportunity", label: "Opportunità" },
              {
                key: "impact",
                label: "Impatto",
                render: (r) => (
                  <Badge tone={r.impact === "Alto" ? "green" : "blue"}>
                    {r.impact}
                  </Badge>
                ),
              },
              { key: "readiness", label: "Readiness" },
              { key: "action", label: "Azione suggerita" },
            ]}
            rows={opportunityRows}
          />
        </Panel>
      )}

      {activeTab === "actions" && (
        <Panel title="Action plan direzionale">
          <DataTable
            columns={[
              { key: "action", label: "Azione" },
              { key: "owner", label: "Owner" },
              { key: "deadline", label: "Scadenza" },
              {
                key: "priority",
                label: "Priorità",
                render: (r) => (
                  <Badge tone={r.priority === "Alta" ? "orange" : "blue"}>
                    {r.priority}
                  </Badge>
                ),
              },
            ]}
            rows={actionRows}
          />
        </Panel>
      )}
    </EnterpriseModuleLayout>
  );
}
