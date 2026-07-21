import { useMemo, useState, useEffect } from "react";
import Panel from "../components/ui/Panel";
import KpiCard from "../components/ui/KpiCard";
import Badge from "../components/ui/Badge";
import GaugeChart from "../components/charts/GaugeChart";
import RadarChart from "../components/charts/RadarChart";
import LineChart from "../components/charts/LineChart";
import DonutChart from "../components/charts/DonutChart";
import DataTable from "../components/ui/DataTable";
import {
  compactMoney,
  pct,
  ratio,
  scoreTone,
  riskTone,
  trendPct,
} from "../utils/format";
import { getScorecardData } from "../data/useEnterpriseData";
import EnterpriseModuleLayout from "../components/layout/EnterpriseModuleLayout";

const tabs = [
  { id: "overview", label: "Executive 360°" },
  { id: "financial", label: "Financial Score" },
  { id: "risk", label: "Risk Score" },
  { id: "commercial", label: "Commercial Score" },
  { id: "esg", label: "ESG Score" },
  { id: "decision", label: "Decision Support" },
];

const safeRatio = (a, b) => (!b ? null : a / b);
const clamp = (value) => Math.max(0, Math.min(100, Math.round(value || 0)));
const moneyTrendLabel = (value) => `${value >= 0 ? "+" : ""}${pct(value)}`;

const normalizeScorecardCompany = (source) => {
  const company = source ?? {};
  const score = clamp(company.score ?? company.gauge?.value ?? 65);
  const risk = clamp(company.risk ?? company.kpis?.riskScore ?? 100 - score);
  const esg = clamp(company.esg ?? company.kpis?.esgScore ?? 62);
  const revenue = Number(company.revenue ?? 0);
  const ebitda = Number(company.ebitda ?? revenue * 0.085);
  const profit = Number(company.profit ?? Math.round(ebitda * 0.42));

  const yearly =
    company.yearly ??
    company.trend12m?.slice(-3).map((item, index) => ({
      year: item.label ?? 2022 + index,
      revenue: Math.round(revenue * (0.88 + index * 0.06)),
      ebitda: Math.round(ebitda * (0.88 + index * 0.06)),
      profit: Math.round(profit * (0.88 + index * 0.06)),
    })) ??
    [2022, 2023, 2024].map((year, index) => {
      const factor = [0.86, 0.94, 1][index];
      return {
        year,
        revenue: Math.round(revenue * factor),
        ebitda: Math.round(ebitda * factor),
        profit: Math.round(profit * factor),
      };
    });

  return {
    ...company,
    name: company.name ?? "Azienda demo",
    vat: company.vat ?? "P.IVA demo",
    sector: company.sector ?? company.segment ?? "Corporate",
    region: company.region ?? "Italia",
    rating:
      company.rating ??
      company.ratingClass ??
      (score >= 80 ? "A" : score >= 65 ? "B" : score >= 55 ? "C" : "D"),
    score,
    risk,
    esg,
    revenue,
    ebitda,
    profit,
    pfn: Number(company.pfn ?? revenue * 0.12),
    cash: Number(company.cash ?? revenue * 0.045),
    employees: Number(company.employees ?? 95),
    customerConcentration: clamp(company.customerConcentration ?? 42),
    supplierRisk: clamp(company.supplierRisk ?? 46),
    opportunityScore: clamp(company.opportunityScore ?? score + 8),
    yearly,
  };
};

function SectionTitle({ eyebrow, title, text }) {
  return (
    <div className="score-section-title">
      <span>{eyebrow}</span>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

function MiniBar({ label, value, tone = "blue" }) {
  return (
    <div className="mini-bar">
      <div>
        <span>{label}</span>
        <b>{clamp(value)}/100</b>
      </div>
      <i>
        <em className={`tone-${tone}`} style={{ width: `${clamp(value)}%` }} />
      </i>
    </div>
  );
}

function ScorecardCompanyContext({ company }) {
  return (
    <Panel
      title={`Anagrafica cliente analizzato · ${company.name}`}
      subtitle="Contesto sincronizzato con il Core Enterprise"
    >
      <div className="scorecard-context-v106">
        <div>
          <span>Ragione sociale</span>
          <strong>{company.name}</strong>
        </div>
        <div>
          <span>P.IVA</span>
          <strong>{company.vat}</strong>
        </div>
        <div>
          <span>Settore</span>
          <strong>{company.sector}</strong>
        </div>
        <div>
          <span>Regione</span>
          <strong>{company.region}</strong>
        </div>
        <div>
          <span>Rating</span>
          <strong>{company.rating}</strong>
        </div>
        <div>
          <span>Classe rischio</span>
          <strong>
            {company.risk >= 65 ? "Alta" : company.risk >= 50 ? "Media" : "Bassa"}
          </strong>
        </div>
      </div>
    </Panel>
  );
}

function OverviewTab({ company, rows, values, trend }) {
  return (
    <>
      <div className="score-row">
        {rows.map((row) => (
          <Panel key={row.area} className="score-card" title={row.area}>
            <GaugeChart value={row.azienda} label="/100" tone={scoreTone(row.azienda)} />
            <Badge tone={scoreTone(row.azienda)}>
              {row.azienda >= 80
                ? "Eccellente"
                : row.azienda >= 70
                  ? "Molto buono"
                  : row.azienda >= 55
                    ? "Buono"
                    : "Da monitorare"}
            </Badge>
          </Panel>
        ))}
      </div>

      <div className="grid three">
        <Panel title="Radar Performance 360°">
          <RadarChart values={values} />
        </Panel>

        <Panel title="Benchmark vs settore">
          <DataTable
            columns={[
              { key: "area", label: "Area" },
              { key: "azienda", label: "Azienda" },
              { key: "settore", label: "Media settore" },
              { key: "quartile", label: "Top quartile" },
            ]}
            rows={rows}
          />
        </Panel>

        <Panel title="Trend score complessivo">
          <LineChart data={trend} series={[{ key: "score", label: "Score" }]} height={240} />
        </Panel>
      </div>

      <div className="grid four">
        <Panel title="Posizionamento competitivo">
          <DonutChart
            center={company.score}
            items={[
              { label: "Top performer", value: 18 },
              { label: "Sopra media", value: 24 },
              { label: "Media", value: 40 },
              { label: "Sotto media", value: 18 },
            ]}
          />
        </Panel>

        <Panel title="Highlights chiave">
          <div className="ai-box">
            <span>Score complessivo pari a {company.score}/100.</span>
            <span>
              Profilo finanziario da leggere con PFN, cassa e marginalità aggiornata.
            </span>
            <span>
              Presidio ESG{" "}
              {company.esg >= 70
                ? "superiore alla media settoriale"
                : "da rafforzare con evidenze documentali"}.
            </span>
          </div>
        </Panel>

        <Panel title="Aree di miglioramento">
          <ul className="alerts">
            <li>
              Working capital <Badge tone="red">ALTO</Badge>
            </li>
            <li>
              Diversificazione clienti <Badge tone="orange">MEDIO</Badge>
            </li>
            <li>
              Reporting ESG <Badge tone="orange">MEDIO</Badge>
            </li>
          </ul>
        </Panel>

        <Panel title="Priorità direzionali">
          <ul className="progress-list">
            <li>
              <span>Score improvement</span>
              <b>{clamp(company.score + 8)}%</b>
            </li>
            <li>
              <span>Risk control</span>
              <b>{clamp(100 - company.risk)}%</b>
            </li>
            <li>
              <span>ESG readiness</span>
              <b>{company.esg}%</b>
            </li>
          </ul>
        </Panel>
      </div>
    </>
  );
}

function FinancialPerformanceTab({ company, metrics }) {
  const chartData = useMemo(
    () =>
      company.yearly.map((y) => ({
        year: y.year,
        revenue: Math.round((y.revenue || 0) / 1000000),
        ebitda: Math.round((y.ebitda || 0) / 1000000),
        profit: Math.round((y.profit || 0) / 100000) / 10,
      })),
    [company.yearly]
  );

  const strength = useMemo(
    () =>
      clamp(
        company.score * 0.45 +
          metrics.ebitdaMargin * 2.4 +
          (metrics.pfnEbitda !== null && metrics.pfnEbitda < 3 ? 18 : 6)
      ),
    [company.score, metrics.ebitdaMargin, metrics.pfnEbitda]
  );

  const benchmarkRows = useMemo(
    () => [
      {
        indicatore: "EBITDA Margin",
        azienda: pct(metrics.ebitdaMargin),
        benchmark: "8,5%",
        esito: metrics.ebitdaMargin >= 8.5 ? "Sopra media" : "Da migliorare",
      },
      {
        indicatore: "Crescita ricavi",
        azienda: moneyTrendLabel(metrics.revenueTrend),
        benchmark: "4,0%",
        esito: metrics.revenueTrend >= 4 ? "Sopra media" : "Moderata",
      },
      {
        indicatore: "PFN / EBITDA",
        azienda: ratio(metrics.pfnEbitda),
        benchmark: "3,0x",
        esito:
          metrics.pfnEbitda !== null && metrics.pfnEbitda <= 3
            ? "Equilibrata"
            : "Da monitorare",
      },
      {
        indicatore: "Cash / Ricavi",
        azienda: pct(metrics.cashRevenue),
        benchmark: "5,0%",
        esito: metrics.cashRevenue >= 5 ? "Adeguata" : "Limitata",
      },
    ],
    [metrics.cashRevenue, metrics.ebitdaMargin, metrics.pfnEbitda, metrics.revenueTrend]
  );

  return (
    <>
      <SectionTitle
        eyebrow="Financial Intelligence"
        title={`Financial Score · ${company.name}`}
        text="Analisi di crescita, marginalità, liquidità, PFN e solidità operativa."
      />

      <div className="kpi-row seven financial-kpis">
        <KpiCard label="Ricavi" value={compactMoney(company.revenue)} trend={`${moneyTrendLabel(metrics.revenueTrend)} YoY`} tone="blue" />
        <KpiCard label="EBITDA" value={compactMoney(company.ebitda)} trend={`${pct(metrics.ebitdaMargin)} margin`} tone="green" />
        <KpiCard label="Margine EBITDA" value={pct(metrics.ebitdaMargin)} trend="su ricavi" tone="cyan" />
        <KpiCard label="Utile netto" value={compactMoney(company.profit)} trend={`${moneyTrendLabel(metrics.profitTrend)} YoY`} tone="purple" />
        <KpiCard label="PFN" value={compactMoney(company.pfn)} trend={`PFN/EBITDA ${ratio(metrics.pfnEbitda)}`} tone={metrics.pfnEbitda !== null && metrics.pfnEbitda <= 3 ? "green" : "orange"} />
        <KpiCard label="Liquidità" value={compactMoney(company.cash)} trend={`${pct(metrics.cashRevenue)} su ricavi`} tone="orange" />
        <KpiCard label="Financial Strength" value={`${strength}/100`} trend="score proprietario" tone={scoreTone(strength)} />
      </div>

      <div className="grid three">
        <Panel title="Trend economico storico">
          <LineChart
            data={chartData}
            series={[
              { key: "revenue", label: "Ricavi M€" },
              { key: "ebitda", label: "EBITDA M€" },
              { key: "profit", label: "Utile M€" },
            ]}
            height={260}
          />
        </Panel>

        <Panel title="Financial Strength Gauge">
          <GaugeChart value={strength} label="/100" tone={scoreTone(strength)} />
        </Panel>

        <Panel title="Benchmark finanziario">
          <DataTable
            columns={[
              { key: "indicatore", label: "Indicatore" },
              { key: "azienda", label: "Azienda" },
              { key: "benchmark", label: "Benchmark" },
              { key: "esito", label: "Esito" },
            ]}
            rows={benchmarkRows}
          />
        </Panel>
      </div>
    </>
  );
}

function RiskComplianceTab({ company, metrics }) {
  const riskItems = useMemo(
    () => [
      { area: "Finanziario", value: clamp(company.risk + (metrics.ebitdaMargin < 5 ? 10 : -6)) },
      { area: "Commerciale", value: clamp(48 + Math.abs(metrics.revenueTrend)) },
      { area: "Operativo", value: clamp(45 + (company.employees > 100 ? 8 : 0)) },
      { area: "Reputazionale", value: clamp(38 + (company.score < 55 ? 14 : 0)) },
      { area: "Compliance", value: clamp(32 + (company.rating === "D" ? 18 : 0)) },
    ],
    [company.employees, company.rating, company.risk, company.score, metrics.ebitdaMargin, metrics.revenueTrend]
  );

  const alertRows = useMemo(
    () => [
      { alert: "Variazione score aziendale", severita: company.score < 55 ? "Alta" : "Media", presidio: "Early Warning" },
      { alert: "Monitoraggio eventi negativi", severita: company.risk >= 65 ? "Alta" : "Bassa", presidio: "Legal Monitor" },
      { alert: "Concentrazione clienti/fornitori", severita: "Media", presidio: "Portfolio Risk" },
      { alert: "Aggiornamento dati camerali e governance", severita: "Media", presidio: "Compliance" },
    ],
    [company.risk, company.score]
  );

  const trendRisk = useMemo(
    () =>
      company.yearly.map((y, i) => ({
        year: y.year,
        risk: clamp(company.risk + (company.yearly.length - i - 1) * 2 - (metrics.revenueTrend > 0 ? 3 : 0)),
      })),
    [company.risk, company.yearly, metrics.revenueTrend]
  );

  return (
    <>
      <SectionTitle
        eyebrow="Risk Intelligence"
        title={`Risk Score · ${company.name}`}
        text="Monitoraggio rischi finanziari, commerciali, legali, reputazionali e compliance."
      />

      <div className="kpi-row six">
        <KpiCard label="Risk Score" value={`${company.risk}/100`} trend={company.risk >= 65 ? "critico" : "monitorato"} tone={riskTone(company.risk)} />
        <KpiCard label="Rating" value={company.rating} trend="classe interna" tone={scoreTone(company.score)} />
        <KpiCard label="Alert critici" value={company.risk >= 65 ? "3" : "1"} trend="ultimi 30 gg" tone={company.risk >= 65 ? "red" : "orange"} />
        <KpiCard label="Compliance" value={`${clamp(100 - company.risk + 22)}/100`} trend="presidio" tone="blue" />
        <KpiCard label="Reputazione" value={`${clamp(company.score + 12)}/100`} trend="monitor web" tone="purple" />
        <KpiCard label="Watchlist" value={company.risk >= 60 ? "ON" : "OFF"} trend="automatico" tone={company.risk >= 60 ? "red" : "green"} />
      </div>

      <div className="grid three">
        <Panel title="Risk Heat Map">
          <div className="risk-heat-grid">
            {riskItems.map((item) => (
              <div key={item.area} className={`risk-tile ${riskTone(item.value)}`}>
                <b>{item.value}</b>
                <span>{item.area}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Trend rischio">
          <LineChart data={trendRisk} series={[{ key: "risk", label: "Risk score" }]} height={250} />
        </Panel>

        <Panel title="Alert prioritari">
          <DataTable
            columns={[
              { key: "alert", label: "Alert" },
              { key: "severita", label: "Severità" },
              { key: "presidio", label: "Presidio" },
            ]}
            rows={alertRows}
          />
        </Panel>
      </div>
    </>
  );
}

function CommercialTab({ company }) {
  const commercialScore = useMemo(
    () =>
      clamp(
        company.opportunityScore * 0.45 +
          (100 - company.customerConcentration) * 0.3 +
          company.score * 0.25
      ),
    [company.customerConcentration, company.opportunityScore, company.score]
  );

  const rows = useMemo(
    () => [
      { area: "Customer value", score: commercialScore, azione: "Identificare clienti ad alto margine e cross-selling." },
      { area: "Concentrazione clienti", score: clamp(100 - company.customerConcentration), azione: "Ridurre dipendenza da top clienti." },
      { area: "Opportunity score", score: company.opportunityScore, azione: "Prioritizzare campagne commerciali." },
      { area: "Market fit", score: clamp(company.score + 6), azione: "Rafforzare segmenti più profittevoli." },
    ],
    [commercialScore, company.customerConcentration, company.opportunityScore, company.score]
  );

  return (
    <>
      <SectionTitle
        eyebrow="Commercial Intelligence"
        title={`Commercial Score · ${company.name}`}
        text="Score commerciale su opportunità, concentrazione, market fit e priorità operative."
      />

      <div className="kpi-row four">
        <KpiCard label="Commercial Score" value={`${commercialScore}/100`} trend="priorità commerciale" tone={scoreTone(commercialScore)} />
        <KpiCard label="Opportunity" value={`${company.opportunityScore}/100`} trend="cross-selling" tone={scoreTone(company.opportunityScore)} />
        <KpiCard label="Customer concentration" value={`${company.customerConcentration}/100`} trend="rischio concentrazione" tone={riskTone(company.customerConcentration)} />
        <KpiCard label="Market fit" value={`${clamp(company.score + 6)}/100`} trend="posizionamento" tone="blue" />
      </div>

      <div className="grid three">
        <Panel title="Commercial Gauge">
          <GaugeChart value={commercialScore} label="/100" tone={scoreTone(commercialScore)} />
        </Panel>

        <Panel title="Commercial Score Breakdown">
          {rows.map((row) => (
            <MiniBar key={row.area} label={row.area} value={row.score} tone="blue" />
          ))}
        </Panel>

        <Panel title="Azioni commerciali suggerite">
          <DataTable
            columns={[
              { key: "area", label: "Area" },
              { key: "score", label: "Score" },
              { key: "azione", label: "Azione" },
            ]}
            rows={rows}
          />
        </Panel>
      </div>
    </>
  );
}

function ESGTab({ company }) {
  const certifications = useMemo(
    () =>
      company.esg >= 75
        ? ["ISO 9001", "ISO 14001", "ISO 45001", "Società Benefit"]
        : company.esg >= 65
          ? ["ISO 9001", "ISO 14001"]
          : ["ISO 9001", "Certificazioni da verificare"],
    [company.esg]
  );

  const esgRows = useMemo(
    () => [
      { area: "Environment", score: clamp(company.esg - 4), evidenza: "Energia, emissioni, rifiuti" },
      { area: "Social", score: clamp(company.esg + 2), evidenza: "Dipendenti, sicurezza, supply chain" },
      { area: "Governance", score: clamp(company.esg + 8), evidenza: "Organi sociali, compliance, policy" },
    ],
    [company.esg]
  );

  return (
    <>
      <SectionTitle
        eyebrow="ESG Intelligence"
        title={`ESG Score · ${company.name}`}
        text="Pannello ESG sintetico con gap detector, certificazioni e segnali documentali."
      />

      <div className="kpi-row six">
        <KpiCard label="ESG Score" value={`${company.esg}/100`} trend="score demo" tone={scoreTone(company.esg)} />
        <KpiCard label="Environment" value={`${esgRows[0].score}/100`} trend="E" tone="green" />
        <KpiCard label="Social" value={`${esgRows[1].score}/100`} trend="S" tone="cyan" />
        <KpiCard label="Governance" value={`${esgRows[2].score}/100`} trend="G" tone="blue" />
        <KpiCard label="Certificazioni" value={certifications.length} trend="rilevate/demo" tone="purple" />
        <KpiCard label="ESG Readiness" value={company.esg >= 70 ? "Good" : "Gap"} trend="board reporting" tone={company.esg >= 70 ? "green" : "orange"} />
      </div>

      <div className="grid three">
        <Panel title="ESG Gap Detector">
          {esgRows.map((row) => (
            <MiniBar
              key={row.area}
              label={row.area}
              value={row.score}
              tone={row.area === "Environment" ? "green" : row.area === "Social" ? "cyan" : "blue"}
            />
          ))}
        </Panel>

        <Panel title="Certificazioni e segnali ESG">
          <div className="cert-grid">
            {certifications.map((cert) => (
              <span key={cert}>{cert}</span>
            ))}
          </div>
        </Panel>

        <Panel title="Radar ESG">
          <RadarChart
            values={[
              esgRows[0].score,
              esgRows[1].score,
              esgRows[2].score,
              clamp(company.score),
              clamp(100 - company.risk),
              clamp(company.esg + 5),
            ]}
          />
        </Panel>
      </div>
    </>
  );
}

function DecisionSupportTab({ company, metrics }) {
  const recommendations = useMemo(
    () => [
      { area: "Commerciale", priority: "Alta", action: "Incrementare cross-selling sui clienti ad alto potenziale." },
      { area: "Risk", priority: company.risk >= 55 ? "Alta" : "Media", action: "Ridurre concentrazione del rischio commerciale." },
      { area: "Procurement", priority: "Media", action: "Diversificare fornitori strategici e critici." },
      { area: "ESG", priority: company.esg < 70 ? "Alta" : "Media", action: "Formalizzare KPI ESG e reporting di sostenibilità." },
      { area: "Operations", priority: "Alta", action: "Implementare early warning automatici." },
      { area: "Governance", priority: "Media", action: "Rafforzare compliance e aggiornamento dati societari." },
    ],
    [company.esg, company.risk]
  );

  const decisionScore = useMemo(
    () =>
      clamp(
        company.score * 0.35 +
          (100 - company.risk) * 0.25 +
          company.esg * 0.2 +
          Math.max(0, metrics.ebitdaMargin) * 1.1
      ),
    [company.esg, company.risk, company.score, metrics.ebitdaMargin]
  );

  return (
    <>
      <SectionTitle
        eyebrow="AI Decision Support"
        title={`Decision Support · ${company.name}`}
        text="Priorità direzionali e raccomandazioni operative basate sulla scorecard integrata."
      />

      <div className="kpi-row six">
        <KpiCard label="Decision Score" value={`${decisionScore}/100`} trend="AI priority" tone={scoreTone(decisionScore)} />
        <KpiCard label="Priorità alte" value={recommendations.filter((r) => r.priority === "Alta").length} trend="azioni" tone="red" />
        <KpiCard label="Customer Focus" value="High" trend="cross-selling" tone="blue" />
        <KpiCard label="Risk Control" value={company.risk >= 55 ? "ON" : "Monitor"} trend="early warning" tone={company.risk >= 55 ? "orange" : "green"} />
        <KpiCard label="ESG Presidio" value={company.esg >= 70 ? "Good" : "Gap"} trend="sostenibilità" tone={company.esg >= 70 ? "green" : "orange"} />
        <KpiCard label="Data Quality" value="82/100" trend="demo" tone="purple" />
      </div>

      <div className="grid three">
        <Panel title="AI Decision Gauge">
          <GaugeChart value={decisionScore} label="/100" tone={scoreTone(decisionScore)} />
        </Panel>

        <Panel title="Raccomandazioni operative">
          <DataTable
            columns={[
              { key: "area", label: "Area" },
              {
                key: "priority",
                label: "Priorità",
                render: (row) => (
                  <Badge tone={row.priority === "Alta" ? "red" : "orange"}>
                    {row.priority}
                  </Badge>
                ),
              },
              { key: "action", label: "Azione" },
            ]}
            rows={recommendations}
          />
        </Panel>

        <Panel title="Sintesi direzionale">
          <div className="ai-box">
            <span>Score integrato pari a {decisionScore}/100.</span>
            <span>
              Priorità: rischio commerciale, working capital, ESG readiness e monitoraggio
              continuativo.
            </span>
            <span>
              Azione consigliata: trasformare la scorecard in workflow operativo per area
              aziendale.
            </span>
          </div>
        </Panel>
      </div>
    </>
  );
}

export default function Scorecard360({ company }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [portfolioCustomer, setPortfolioCustomer] = useState(null);

  const scorecardData = useMemo(() => getScorecardData(), []);

  useEffect(() => {
    try {
      const target = sessionStorage.getItem("inteliora-opened-from-matrix");
      const raw = sessionStorage.getItem("inteliora-selected-portfolio-customer");

      if ((target === "scorecard" || raw) && raw) {
        setPortfolioCustomer(JSON.parse(raw));
      }
    } catch (_) {
      setPortfolioCustomer(null);
    }
  }, []);

  const activeCompany = useMemo(() => {
    if (portfolioCustomer) {
      return normalizeScorecardCompany({
        ...portfolioCustomer,
        score: portfolioCustomer.score,
        risk: portfolioCustomer.risk,
        esg: portfolioCustomer.esg,
        revenue: portfolioCustomer.revenue,
        ebitda: Math.round(
          (portfolioCustomer.revenue || 0) * ((portfolioCustomer.margin || 8) / 100)
        ),
        sector: portfolioCustomer.segment,
      });
    }

    return normalizeScorecardCompany(
      company ?? scorecardData.selectedCompany ?? scorecardData.scorecards?.[0]
    );
  }, [portfolioCustomer, company, scorecardData]);

  const metrics = useMemo(() => {
    const ebitdaMargin = safeRatio(activeCompany.ebitda, activeCompany.revenue) * 100 || 0;
    const pfnEbitda = activeCompany.ebitda ? activeCompany.pfn / activeCompany.ebitda : null;
    const cashRevenue = safeRatio(activeCompany.cash, activeCompany.revenue) * 100 || 0;

    return {
      ebitdaMargin,
      pfnEbitda,
      cashRevenue,
      revenueTrend: trendPct(activeCompany.yearly, "revenue"),
      profitTrend: trendPct(activeCompany.yearly, "profit"),
    };
  }, [activeCompany]);

  const { values, trend, rows } = useMemo(() => {
    const values = [
      activeCompany.score,
      Math.max(45, 100 - activeCompany.risk),
      activeCompany.esg,
      activeCompany.opportunityScore,
      clamp(100 - activeCompany.supplierRisk),
      clamp(activeCompany.score + 4),
    ];

    const trend = activeCompany.yearly.map((year, index) => ({
      year: year.year,
      score: Math.max(
        30,
        activeCompany.score - (activeCompany.yearly.length - index - 1) * 3
      ),
    }));

    const rows = [
      "Performance finanziaria",
      "Risk & Compliance",
      "ESG & Sostenibilità",
      "Commerciale",
      "Procurement",
      "Innovazione & Crescita",
    ].map((area, index) => ({
      area,
      azienda: values[index],
      settore: 62 + (index % 3),
      quartile: 84 + (index % 5),
    }));

    return { values, trend, rows };
  }, [activeCompany]);

  return (
    <EnterpriseModuleLayout
      title="Executive Scorecard 360°"
      subtitle="Scorecard enterprise integrata per performance, rischio, ESG, commerciale e decision support."
      company={activeCompany}
      contentClassName="scorecard-page enterprise-scorecard-360"
    >
      <ScorecardCompanyContext company={activeCompany} />

      <div
        className="enterprise-module-tabs scorecard-tabs"
        role="tablist"
        aria-label="Scorecard 360 sections"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => setActiveTab(tab.id)}
            aria-selected={activeTab === tab.id}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <OverviewTab company={activeCompany} rows={rows} values={values} trend={trend} />
      )}

      {activeTab === "financial" && (
        <FinancialPerformanceTab company={activeCompany} metrics={metrics} />
      )}

      {activeTab === "risk" && (
        <RiskComplianceTab company={activeCompany} metrics={metrics} />
      )}

      {activeTab === "commercial" && <CommercialTab company={activeCompany} />}

      {activeTab === "esg" && <ESGTab company={activeCompany} />}

      {activeTab === "decision" && (
        <DecisionSupportTab company={activeCompany} metrics={metrics} />
      )}
    </EnterpriseModuleLayout>
  );
}