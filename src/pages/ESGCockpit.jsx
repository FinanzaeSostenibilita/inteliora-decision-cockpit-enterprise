import { useMemo, useState } from "react";
import Panel from "../components/ui/Panel";
import KpiCard from "../components/ui/KpiCard";
import Badge from "../components/ui/Badge";
import LineChart from "../components/charts/LineChart";
import DonutChart from "../components/charts/DonutChart";
import RadarChart from "../components/charts/RadarChart";
import GaugeChart from "../components/charts/GaugeChart";
import DataTable from "../components/ui/DataTable";
import { getScorecardData } from "../data/useEnterpriseData";
import EnterpriseModuleLayout from "../components/layout/EnterpriseModuleLayout";

const tabs = [
  { id: "overview", label: "Executive ESG" },
  { id: "environment", label: "Environment" },
  { id: "social", label: "Social" },
  { id: "governance", label: "Governance" },
  { id: "materiality", label: "Materialità" },
  { id: "certifications", label: "Certificazioni" },
];

const months = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];

const safeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const clamp = (value, min = 0, max = 100) =>
  Math.max(min, Math.min(max, safeNumber(value)));

const toneFromScore = (score) => {
  const value = safeNumber(score);
  if (value >= 75) return "green";
  if (value >= 60) return "blue";
  if (value >= 45) return "orange";
  return "red";
};

const riskTone = (value) => {
  if (value <= 25) return "green";
  if (value <= 45) return "blue";
  if (value <= 65) return "orange";
  return "red";
};

const normalizeCompany = (company, scorecardData) => {
  const source =
    company ?? scorecardData?.selectedCompany ?? scorecardData?.scorecards?.[0] ?? {};

  const esg = clamp(source.esg ?? source.esgScore ?? source.kpis?.esgScore ?? 62);
  const score = clamp(source.score ?? source.gauge?.value ?? 65);
  const risk = clamp(source.risk ?? source.kpis?.riskScore ?? 100 - score);

  return {
    ...source,
    id: source.id ?? "demo-esg-company",
    name: source.name ?? "Azienda demo",
    sector: source.sector ?? "Corporate",
    region: source.region ?? "Italia",
    esg,
    score,
    risk,
    revenue: safeNumber(source.revenue, 0),
    environment: clamp(source.environment ?? source.esgEnvironment ?? esg - 5),
    social: clamp(source.social ?? source.esgSocial ?? esg + 1),
    governance: clamp(source.governance ?? source.esgGovernance ?? esg + 6),
  };
};

export default function ESGCockpit({ company }) {
  const [activeTab, setActiveTab] = useState("overview");

  const scorecardData = useMemo(() => getScorecardData(), []);

  const activeCompany = useMemo(
    () => normalizeCompany(company, scorecardData),
    [company, scorecardData]
  );

  const esgRisk = clamp(100 - activeCompany.esg);
  const dataQuality = clamp(
    (activeCompany.environment + activeCompany.social + activeCompany.governance) / 3 + 8
  );

  const complianceReadiness = clamp(
    activeCompany.governance * 0.45 +
      activeCompany.environment * 0.25 +
      activeCompany.social * 0.2 +
      dataQuality * 0.1
  );

  const transitionReadiness = clamp(
    activeCompany.environment * 0.5 +
      activeCompany.governance * 0.25 +
      activeCompany.score * 0.25
  );

  const trend = useMemo(
    () =>
      months.map((month, index) => ({
        year: month,
        esg: clamp(activeCompany.esg - 5 + index * 0.8),
        environment: clamp(activeCompany.environment - 4 + index * 0.7),
        social: clamp(activeCompany.social - 3 + index * 0.55),
        governance: clamp(activeCompany.governance - 2 + index * 0.4),
      })),
    [activeCompany]
  );

  const radarValues = useMemo(
    () => [
      activeCompany.environment,
      activeCompany.social,
      activeCompany.governance,
      complianceReadiness,
      transitionReadiness,
      dataQuality,
    ],
    [activeCompany, complianceReadiness, transitionReadiness, dataQuality]
  );

  const executiveActions = useMemo(() => [
    {
      area: "Reporting ESG",
      priority: "Alta",
      impact: "Board visibility",
      action: "Creare un ESG board report trimestrale con KPI ambientali, sociali e governance.",
    },
    {
      area: "Supply Chain",
      priority: "Alta",
      impact: "Risk reduction",
      action: "Integrare criteri ESG nella valutazione fornitori e nel procurement.",
    },
    {
      area: "Data Quality",
      priority: "Media",
      impact: "Decision support",
      action: "Consolidare fonti informative, baseline e documentazione verificabile.",
    },
    {
      area: "Compliance",
      priority: "Media",
      impact: "Audit readiness",
      action: "Aggiornare policy, audit trail e responsabilità interne.",
    },
  ], []);

  const environmentRows = useMemo(() => [
    {
      kpi: "Emissioni Scope 1-2",
      value: "Da consolidare",
      status: "Medio",
      action: "Definire baseline emissiva e target annuali.",
    },
    {
      kpi: "Energia rinnovabile",
      value: "38%",
      status: "Buono",
      action: "Aumentare quota energia green e tracciabilità.",
    },
    {
      kpi: "Gestione rifiuti",
      value: "Presidiata",
      status: "Buono",
      action: "Integrare metriche di recupero e riciclo.",
    },
    {
      kpi: "Water management",
      value: "Da verificare",
      status: "Medio",
      action: "Mappare consumi idrici e aree critiche.",
    },
  ], []);

  const socialRows = useMemo(() => [
    {
      kpi: "Salute e sicurezza",
      value: "Presidio attivo",
      status: "Buono",
      action: "Rafforzare audit, formazione e near miss reporting.",
    },
    {
      kpi: "Formazione dipendenti",
      value: "24h medie",
      status: "Medio",
      action: "Aumentare ore su competenze digitali e compliance.",
    },
    {
      kpi: "Diversity & inclusion",
      value: "Da strutturare",
      status: "Medio",
      action: "Definire policy, KPI e monitoraggio annuale.",
    },
    {
      kpi: "Supply chain sociale",
      value: "Monitoraggio parziale",
      status: "Medio",
      action: "Integrare criteri ESG nei fornitori critici.",
    },
  ], []);

  const governanceRows = useMemo(() => [
    {
      kpi: "Compliance",
      value: "Adeguata",
      status: "Buono",
      action: "Aggiornare policy e audit trail.",
    },
    {
      kpi: "Codice etico",
      value: "Presente",
      status: "Buono",
      action: "Verificare aggiornamento annuale.",
    },
    {
      kpi: "Risk management",
      value: "In evoluzione",
      status: "Medio",
      action: "Collegare ESG risk alla scorecard aziendale.",
    },
    {
      kpi: "Reporting",
      value: "Da rafforzare",
      status: "Medio",
      action: "Creare report ESG direzionale periodico.",
    },
  ], []);

  const materialityRows = useMemo(() => [
    {
      topic: "Climate transition",
      relevance: "Alta",
      businessImpact: "Costi energia, compliance, accesso a finanza sostenibile",
    },
    {
      topic: "Human capital",
      relevance: "Media",
      businessImpact: "Retention, produttività, sicurezza operativa",
    },
    {
      topic: "Responsible supply chain",
      relevance: "Alta",
      businessImpact: "Procurement risk, continuità operativa, reputazione",
    },
    {
      topic: "Governance & compliance",
      relevance: "Alta",
      businessImpact: "Audit readiness, presidio rischi, qualità decisionale",
    },
  ], []);

  const certificationRows = useMemo(() => [
    {
      certification: "ISO 9001",
      status: "Presente / demo",
      priority: "Media",
    },
    {
      certification: "ISO 14001",
      status: activeCompany.esg >= 65 ? "Probabile / demo" : "Da verificare",
      priority: "Alta",
    },
    {
      certification: "ISO 45001",
      status: "Da verificare",
      priority: "Media",
    },
    {
      certification: "Report ESG",
      status: activeCompany.esg >= 70 ? "Probabile / demo" : "Non validato",
      priority: "Alta",
    },
    {
      certification: "Carbon baseline",
      status: activeCompany.environment >= 70 ? "Parziale / demo" : "Da costruire",
      priority: "Alta",
    },
  ], [activeCompany.environment, activeCompany.esg]);

  return (
    <EnterpriseModuleLayout
      title="ESG Cockpit"
      subtitle="Cockpit ESG enterprise per priorità decisionali, rischi, materialità, certificazioni e piano di miglioramento."
      company={activeCompany}
      toolbarRight={
        <div className="enterprise-module-actions">
          <button type="button">Aggiorna ESG</button>
          <button type="button">Board Report</button>
          <button type="button">Export PDF</button>
        </div>
      }
      contentClassName="esg-cockpit enterprise-esg-cockpit"
    >
      <div className="enterprise-module-tabs">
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

      <div className="kpi-row six">
        <KpiCard label="ESG Score" value={`${activeCompany.esg}/100`} tone={toneFromScore(activeCompany.esg)} />
        <KpiCard label="Environment" value={`${activeCompany.environment}/100`} tone={toneFromScore(activeCompany.environment)} />
        <KpiCard label="Social" value={`${activeCompany.social}/100`} tone={toneFromScore(activeCompany.social)} />
        <KpiCard label="Governance" value={`${activeCompany.governance}/100`} tone={toneFromScore(activeCompany.governance)} />
        <KpiCard label="ESG Risk" value={`${esgRisk}/100`} tone={riskTone(esgRisk)} />
        <KpiCard label="Data Quality" value={`${dataQuality}/100`} tone={toneFromScore(dataQuality)} />
      </div>

      {activeTab === "overview" && (
        <>
          <div className="grid three">
            <Panel title={`ESG Executive Profile · ${activeCompany.name}`}>
              <GaugeChart value={activeCompany.esg} label="/100" tone={toneFromScore(activeCompany.esg)} />
            </Panel>

            <Panel title="ESG Radar Enterprise">
              <RadarChart values={radarValues} />
            </Panel>

            <Panel title="Trend ESG 12 mesi">
              <LineChart
                data={trend}
                series={[
                  { key: "esg", label: "ESG" },
                  { key: "environment", label: "Environment" },
                  { key: "social", label: "Social" },
                  { key: "governance", label: "Governance" },
                ]}
                height={240}
              />
            </Panel>
          </div>

          <div className="grid three">
            <Panel title="Distribuzione ESG">
              <DonutChart
                center={activeCompany.esg}
                items={[
                  { label: "Environment", value: activeCompany.environment },
                  { label: "Social", value: activeCompany.social },
                  { label: "Governance", value: activeCompany.governance },
                ]}
              />
            </Panel>

            <Panel title="Enterprise Readiness">
              <div className="ai-box">
                <span>Compliance readiness: {complianceReadiness}/100</span>
                <span>Transition readiness: {transitionReadiness}/100</span>
                <span>Data quality ESG: {dataQuality}/100</span>
              </div>
            </Panel>

            <Panel title="Sintesi AI ESG">
              <div className="ai-box">
                <span>Priorità: rafforzare reporting ESG e supply chain sostenibile.</span>
                <span>Rischio: medio, concentrato su baseline ambientale e documentazione.</span>
                <span>Opportunità: integrare ESG score in procurement, credit risk e board reporting.</span>
              </div>
            </Panel>
          </div>

          <Panel title="Action Plan ESG Enterprise">
            <DataTable
              columns={[
                { key: "area", label: "Area" },
                {
                  key: "priority",
                  label: "Priorità",
                  render: (r) => (
                    <Badge tone={r.priority === "Alta" ? "orange" : "blue"}>{r.priority}</Badge>
                  ),
                },
                { key: "impact", label: "Impatto" },
                { key: "action", label: "Azione raccomandata" },
              ]}
              rows={executiveActions}
            />
          </Panel>
        </>
      )}

      {activeTab === "environment" && (
        <Panel title="Environment Intelligence">
          <DataTable
            columns={[
              { key: "kpi", label: "KPI" },
              { key: "value", label: "Valore" },
              {
                key: "status",
                label: "Status",
                render: (r) => (
                  <Badge tone={r.status === "Buono" ? "green" : "orange"}>{r.status}</Badge>
                ),
              },
              { key: "action", label: "Azione" },
            ]}
            rows={environmentRows}
          />
        </Panel>
      )}

      {activeTab === "social" && (
        <Panel title="Social Intelligence">
          <DataTable
            columns={[
              { key: "kpi", label: "KPI" },
              { key: "value", label: "Valore" },
              {
                key: "status",
                label: "Status",
                render: (r) => (
                  <Badge tone={r.status === "Buono" ? "green" : "orange"}>{r.status}</Badge>
                ),
              },
              { key: "action", label: "Azione" },
            ]}
            rows={socialRows}
          />
        </Panel>
      )}

      {activeTab === "governance" && (
        <Panel title="Governance Intelligence">
          <DataTable
            columns={[
              { key: "kpi", label: "KPI" },
              { key: "value", label: "Valore" },
              {
                key: "status",
                label: "Status",
                render: (r) => (
                  <Badge tone={r.status === "Buono" ? "green" : "orange"}>{r.status}</Badge>
                ),
              },
              { key: "action", label: "Azione" },
            ]}
            rows={governanceRows}
          />
        </Panel>
      )}

      {activeTab === "materiality" && (
        <div className="grid two">
          <Panel title="Matrice di materialità ESG">
            <DataTable
              columns={[
                { key: "topic", label: "Tema materiale" },
                {
                  key: "relevance",
                  label: "Rilevanza",
                  render: (r) => (
                    <Badge tone={r.relevance === "Alta" ? "orange" : "blue"}>{r.relevance}</Badge>
                  ),
                },
                { key: "businessImpact", label: "Impatto business" },
              ]}
              rows={materialityRows}
            />
          </Panel>

          <Panel title="SDG Impact Mapping">
            <DonutChart
              center="SDG"
              items={[
                { label: "SDG 8", value: 28 },
                { label: "SDG 9", value: 24 },
                { label: "SDG 12", value: 22 },
                { label: "SDG 13", value: 18 },
              ]}
            />
          </Panel>
        </div>
      )}

      {activeTab === "certifications" && (
        <Panel title="Certificazioni e documentazione ESG">
          <DataTable
            columns={[
              { key: "certification", label: "Certificazione / evidenza" },
              { key: "status", label: "Stato" },
              {
                key: "priority",
                label: "Priorità",
                render: (r) => (
                  <Badge tone={r.priority === "Alta" ? "orange" : "blue"}>{r.priority}</Badge>
                ),
              },
            ]}
            rows={certificationRows}
          />
        </Panel>
      )}
    </EnterpriseModuleLayout>
  );
}