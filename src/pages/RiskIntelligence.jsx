import { useMemo, useState } from "react";
import Panel from "../components/ui/Panel";
import KpiCard from "../components/ui/KpiCard";
import Badge from "../components/ui/Badge";
import HeatMap from "../components/charts/HeatMap";
import LineChart from "../components/charts/LineChart";
import DonutChart from "../components/charts/DonutChart";
import DataTable from "../components/ui/DataTable";
import { compactMoney } from "../utils/format";
import PaymentAgingPanel from "../components/intelligence/PaymentAgingPanel";
import { getRiskData } from "../data/useEnterpriseData";
import EnterpriseModuleLayout from "../components/layout/EnterpriseModuleLayout";

const tabs = [
  { id: "overview", label: "Command Center" },
  { id: "credit", label: "Rischio Credito" },
  { id: "esg", label: "Rischio ESG" },
  { id: "supply", label: "Supply Chain" },
  { id: "negative", label: "Early Warning" },
  { id: "scenario", label: "Scenario Simulator" },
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
  Math.max(min, Math.min(max, safeNumber(value)));

const riskTone = (value) => {
  const score = safeNumber(value);
  if (score >= 75) return "red";
  if (score >= 60) return "orange";
  if (score >= 40) return "blue";
  return "green";
};

const priorityTone = (priority) => {
  if (["Alta", "Immediata", "Critica"].includes(priority)) return "red";
  if (["Media", "Entro 7 giorni"].includes(priority)) return "orange";
  return "blue";
};

function normalizeCompany(company, riskData) {
  const source = company ?? riskData?.risks?.[0] ?? {};

  const risk = clamp(
    source.risk ?? source.riskScore ?? riskData?.kpis?.averageRisk ?? 55
  );
  const revenue = safeNumber(
    source.revenue ?? source.exposure ?? riskData?.kpis?.totalExposure ?? 0
  );
  const esg = clamp(source.esg ?? source.esgScore ?? 62);
  const dpo = safeNumber(source.dpo ?? source.paymentDays ?? 96);
  const score = clamp(source.score ?? Math.max(35, 100 - risk));

  return {
    ...source,
    id: source.id ?? "demo-risk-company",
    name: source.name ?? "Azienda demo",
    sector: source.sector ?? "Corporate",
    region: source.region ?? source.territory ?? "Italia",
    risk,
    revenue,
    esg,
    dpo,
    score,
    creditRisk: clamp(source.creditRisk ?? risk + 4),
    supplyRisk: clamp(source.supplyRisk ?? risk * 0.95),
    operationalRisk: clamp(source.operationalRisk ?? risk * 0.9),
    reputationalRisk: clamp(source.reputationalRisk ?? risk * 0.82),
    yearly:
      source.yearly ??
      months.map((month, index) => ({
        year: month,
        revenue: Math.round(revenue * (0.78 + index * 0.018)),
      })),
    actions:
      source.actions ??
      riskData?.suggestedActions?.map((action) => action.description) ?? [
        "Attivare watchlist automatica su clienti e fornitori critici.",
        "Verificare esposizione, scoring e soglie di rischio.",
        "Generare report sintetico per CFO, Risk Manager e Direzione Generale.",
      ],
  };
}

function getEnterpriseRiskIndex(company) {
  return clamp(
    company.creditRisk * 0.32 +
      Math.max(20, 100 - company.esg) * 0.18 +
      company.supplyRisk * 0.2 +
      company.operationalRisk * 0.16 +
      company.reputationalRisk * 0.14
  );
}

function DecisionPanel({ title, subtitle, actions, children }) {
  return (
    <div className="grid two">
      <Panel title={title} subtitle={subtitle}>
        {children}
      </Panel>
      <Panel title="Decisioni consigliate AI">
        <div className="ai-box">
          {actions.map((action) => (
            <span key={action}>{action}</span>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export default function RiskIntelligence({ company }) {
  const riskData = useMemo(() => getRiskData(), []);
  const selectedCompany = useMemo(
    () => normalizeCompany(company, riskData),
    [company, riskData]
  );
  const [activeTab, setActiveTab] = useState("overview");

  const enterpriseRiskIndex = useMemo(
    () => getEnterpriseRiskIndex(selectedCompany),
    [selectedCompany]
  );

  const monitoredExposure = useMemo(
    () => selectedCompany.revenue * 0.31 || riskData?.kpis?.totalExposure || 0,
    [selectedCompany, riskData]
  );

  const trend = useMemo(
    () =>
      selectedCompany.yearly.map((y, i) => ({
        year: y.year,
        risk: clamp(
          enterpriseRiskIndex + (selectedCompany.yearly.length - i - 1) * 1.4
        ),
        credit: clamp(selectedCompany.creditRisk + i * 0.4),
        supply: clamp(selectedCompany.supplyRisk + i * 0.35),
      })),
    [selectedCompany, enterpriseRiskIndex]
  );

  const executiveSummary = useMemo(() => {
    const level =
      enterpriseRiskIndex >= 75
        ? "critico"
        : enterpriseRiskIndex >= 60
          ? "da monitorare"
          : "presidiato";

    return [
      `Risk profile ${level}: indice enterprise pari a ${Math.round(
        enterpriseRiskIndex
      )}/100.`,
      `Esposizione monitorata stimata pari a ${compactMoney(monitoredExposure)}.`,
      `Rischio credito ${Math.round(selectedCompany.creditRisk)}/100 e DPO indicativo ${selectedCompany.dpo} giorni.`,
      `Supply chain risk ${Math.round(
        selectedCompany.supplyRisk
      )}/100 con priorità su fornitori critici e concentrazione.`,
    ];
  }, [enterpriseRiskIndex, monitoredExposure, selectedCompany]);

  const aiPriorities = useMemo(
    () => [
      {
        priority: enterpriseRiskIndex >= 70 ? "Immediata" : "Entro 7 giorni",
        area: "Credito",
        action: "Rivedere plafond e scoring delle controparti con rischio superiore a 65/100.",
      },
      {
        priority: selectedCompany.supplyRisk >= 60 ? "Alta" : "Media",
        area: "Supply Chain",
        action: "Attivare piano dual sourcing sui fornitori con impatto operativo elevato.",
      },
      {
        priority: selectedCompany.esg < 60 ? "Alta" : "Media",
        area: "ESG",
        action: "Verificare certificazioni, policy ambientali e documentazione ESG disponibile.",
      },
      {
        priority: selectedCompany.dpo > 120 ? "Alta" : "Entro 30 giorni",
        area: "Pagamenti",
        action: "Analizzare aging, scaduto e condizioni di pagamento per cluster critici.",
      },
    ],
    [enterpriseRiskIndex, selectedCompany]
  );

  const emerging = useMemo(
    () => [
      {
        risk: "Aumento insolvenze clienti",
        area: "Credito",
        impact: "Alto",
        probability: "Alta",
      },
      {
        risk: "Ritardi supply chain",
        area: "Supply Chain",
        impact: "Medio",
        probability: "Alta",
      },
      {
        risk: "Marginalità in riduzione",
        area: "Finanziario",
        impact: "Medio",
        probability: "Media",
      },
      {
        risk: "ESG compliance gap",
        area: "ESG",
        impact: "Medio",
        probability: "Media",
      },
    ],
    []
  );

  const creditRows = useMemo(
    () => [
      {
        kpi: "Credit score",
        value: `${Math.round(selectedCompany.creditRisk)}/100`,
        status: selectedCompany.creditRisk >= 70 ? "Alto" : "Medio",
        note: "Rischio coerente con score aziendale, settore e dinamica pagamenti.",
      },
      {
        kpi: "Esposizione stimata",
        value: compactMoney(monitoredExposure),
        status: monitoredExposure > 1500000 ? "Alta" : "Media",
        note: "Monitorare top clienti, concentrazione e scaduto commerciale.",
      },
      {
        kpi: "DPO indicativo",
        value: `${selectedCompany.dpo || 96} gg`,
        status: (selectedCompany.dpo || 96) > 120 ? "Alto" : "Medio",
        note: "Verificare condizioni di pagamento e aging per cluster.",
      },
      {
        kpi: "Watchlist clienti",
        value: "18 posizioni",
        status: "Medio",
        note: "Attivare alert automatici su clienti critici e deterioramento rating.",
      },
    ],
    [selectedCompany, monitoredExposure]
  );

  const esgRows = useMemo(
    () => [
      {
        kpi: "ESG risk",
        value: `${Math.max(20, 100 - selectedCompany.esg)}/100`,
        status: selectedCompany.esg < 55 ? "Alto" : "Medio",
        note: "Gap su dati ambientali, reporting e supply chain.",
      },
      {
        kpi: "Compliance normativa",
        value: "68/100",
        status: "Medio",
        note: "Rafforzare tracciabilità documentale e governance ESG.",
      },
      {
        kpi: "Controversie ESG",
        value: "2 segnali",
        status: "Basso",
        note: "Nessun evento bloccante nella base dati dimostrativa.",
      },
      {
        kpi: "Reporting ESG",
        value: selectedCompany.esg > 60 ? "Presente" : "Da verificare",
        status: selectedCompany.esg > 60 ? "Basso" : "Medio",
        note: "Possibile approfondimento su bilancio sostenibilità e certificazioni.",
      },
    ],
    [selectedCompany]
  );

  const supplyRows = useMemo(
    () => [
      {
        kpi: "Fornitori critici",
        value: "18",
        status: "Alto",
        note: "Due fornitori impattano continuità operativa e tempi di consegna.",
      },
      {
        kpi: "Concentrazione top 10",
        value: "42%",
        status: "Medio",
        note: "Ridurre dipendenza da cluster di fornitura critici.",
      },
      {
        kpi: "Rischio geografico",
        value: "3 aree",
        status: "Medio",
        note: "Presidio su logistica, tempi di consegna e aree esposte.",
      },
      {
        kpi: "ESG supply",
        value: `${Math.max(45, selectedCompany.esg - 6)}/100`,
        status: "Medio",
        note: "Inserire clausole ESG e monitoraggio periodico nei nuovi contratti.",
      },
    ],
    [selectedCompany]
  );

  const negativeRows = useMemo(
    () => [
      {
        date: "12/06/2026",
        event: "Pregiudizievole su controparte collegata",
        severity: "Alta",
        decision: "Escalation Credit Manager",
      },
      {
        date: "10/06/2026",
        event: "Peggioramento rating cliente chiave",
        severity: "Media",
        decision: "Revisione plafond",
      },
      {
        date: "08/06/2026",
        event: "News reputazionale negativa",
        severity: "Alta",
        decision: "Monitoraggio legale e media",
      },
      {
        date: "05/06/2026",
        event: "Ritardo fornitore strategico",
        severity: "Media",
        decision: "Piano dual sourcing",
      },
    ],
    []
  );

  const scenarioRows = useMemo(
    () => [
      {
        scenario: "Aumento DSO +15 giorni",
        impact: "+8 punti rischio credito",
        priority: "Alta",
        action: "Rivedere termini pagamento e soglie fido.",
      },
      {
        scenario: "Default fornitore strategico",
        impact: "+11 punti supply risk",
        priority: "Critica",
        action: "Attivare fornitore alternativo e piano continuità.",
      },
      {
        scenario: "Downgrade rating cliente top",
        impact: "+6 punti rischio complessivo",
        priority: "Alta",
        action: "Aggiornare plafond e policy incasso.",
      },
      {
        scenario: "Gap documentale ESG",
        impact: "+5 punti rischio compliance",
        priority: "Media",
        action: "Completare dossier ESG e certificazioni.",
      },
    ],
    []
  );

  const portfolioRanking = useMemo(
    () => [
      {
        name: "Cliente Alpha",
        area: "Credito",
        score: 82,
        action: "Revisione plafond",
      },
      {
        name: "Fornitore Beta",
        area: "Supply",
        score: 78,
        action: "Dual sourcing",
      },
      {
        name: "Cliente Gamma",
        area: "Pagamenti",
        score: 73,
        action: "Recupero scaduto",
      },
      {
        name: "Partner Delta",
        area: "ESG",
        score: 66,
        action: "Dossier ESG",
      },
    ],
    []
  );

  return (
    <EnterpriseModuleLayout
      title="Risk Intelligence Command Center"
      subtitle="Monitoraggio integrato dei rischi aziendali, credito, supply chain, ESG, reputazione ed early warning operativo."
      company={selectedCompany}
      toolbarRight={
        <div className="enterprise-module-actions">
          <button type="button">Aggiorna rischi</button>
          <button type="button">Comitato rischi</button>
          <button type="button">Export report</button>
        </div>
      }
      contentClassName="risk-intelligence-page enterprise-risk-intelligence"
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

      <div className="kpi-row seven">
        <KpiCard
          icon="⬡"
          label="Enterprise Risk Index"
          value={`${Math.round(enterpriseRiskIndex)}/100`}
          tone={riskTone(enterpriseRiskIndex)}
          onClick={() => setActiveTab("overview")}
        />
        <KpiCard
          icon="CR"
          label="Credito"
          value={`${Math.round(selectedCompany.creditRisk)}/100`}
          tone={riskTone(selectedCompany.creditRisk)}
          onClick={() => setActiveTab("credit")}
        />
        <KpiCard
          icon="ESG"
          label="ESG Risk"
          value={`${Math.max(20, 100 - selectedCompany.esg)}/100`}
          tone={selectedCompany.esg < 55 ? "red" : "green"}
          onClick={() => setActiveTab("esg")}
        />
        <KpiCard
          icon="REP"
          label="Reputazionale"
          value={`${Math.round(selectedCompany.reputationalRisk)}/100`}
          tone={riskTone(selectedCompany.reputationalRisk)}
        />
        <KpiCard
          icon="OPS"
          label="Operativo"
          value={`${Math.round(selectedCompany.operationalRisk)}/100`}
          tone={riskTone(selectedCompany.operationalRisk)}
        />
        <KpiCard
          icon="SC"
          label="Supply Chain"
          value={`${Math.round(selectedCompany.supplyRisk)}/100`}
          tone={riskTone(selectedCompany.supplyRisk)}
          onClick={() => setActiveTab("supply")}
        />
        <KpiCard
          icon="EV"
          label="Early Warning"
          value="4 alert"
          tone="red"
          onClick={() => setActiveTab("negative")}
        />
      </div>

      {activeTab === "overview" && (
        <>
          <div className="grid three">
            <Panel title="Executive Risk Summary">
              <div className="ai-box">
                {executiveSummary.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </Panel>

            <Panel title="AI Risk Priorities">
              <DataTable
                columns={[
                  {
                    key: "priority",
                    label: "Priorità",
                    render: (row) => (
                      <Badge tone={priorityTone(row.priority)}>{row.priority}</Badge>
                    ),
                  },
                  { key: "area", label: "Area" },
                  { key: "action", label: "Azione" },
                ]}
                rows={aiPriorities}
              />
            </Panel>

            <Panel title="Trend rischio enterprise">
              <LineChart
                data={trend}
                series={[
                  { key: "risk", label: "Enterprise Risk" },
                  { key: "credit", label: "Credito" },
                  { key: "supply", label: "Supply" },
                ]}
                height={230}
              />
            </Panel>
          </div>

          <div className="grid four">
            <Panel title="Heat map dei rischi">
              <HeatMap />
            </Panel>

            <Panel title="Distribuzione rischi per area">
              <DonutChart
                center={Math.round(enterpriseRiskIndex)}
                items={[
                  { label: "Credito", value: selectedCompany.creditRisk },
                  { label: "ESG", value: Math.max(20, 100 - selectedCompany.esg) },
                  { label: "Operativo", value: selectedCompany.operationalRisk },
                  { label: "Supply", value: selectedCompany.supplyRisk },
                  { label: "Reputazione", value: selectedCompany.reputationalRisk },
                ]}
              />
            </Panel>

            <Panel title="Top rischi emergenti">
              <DataTable
                columns={[
                  { key: "risk", label: "Rischio" },
                  { key: "area", label: "Area" },
                  {
                    key: "impact",
                    label: "Impatto",
                    render: (row) => (
                      <Badge tone={row.impact === "Alto" ? "red" : "orange"}>
                        {row.impact}
                      </Badge>
                    ),
                  },
                  { key: "probability", label: "Prob." },
                ]}
                rows={emerging}
              />
            </Panel>

            <Panel title="Risk Portfolio Ranking">
              <DataTable
                columns={[
                  { key: "name", label: "Controparte" },
                  { key: "area", label: "Area" },
                  {
                    key: "score",
                    label: "Score",
                    render: (row) => (
                      <Badge tone={riskTone(row.score)}>{row.score}/100</Badge>
                    ),
                  },
                  { key: "action", label: "Azione" },
                ]}
                rows={portfolioRanking}
              />
            </Panel>
          </div>

          <div className="grid two">
            <Panel title="Eventi negativi recenti">
              <ul className="alerts">
                <li>
                  Procedura concorsuale fornitore strategico <Badge tone="red">ALTO</Badge>
                </li>
                <li>
                  Segnalazione pregiudizievole <Badge tone="orange">MEDIO</Badge>
                </li>
                <li>
                  Ritardo pagamenti reiterato <Badge tone="orange">MEDIO</Badge>
                </li>
                <li>
                  Sanzione ESG fornitore <Badge tone="green">BASSO</Badge>
                </li>
              </ul>
            </Panel>

            <Panel title="Azioni mitigative AI">
              <div className="ai-box">
                {selectedCompany.actions.map((action) => (
                  <span key={action}>{action}</span>
                ))}
                <span>
                  Impostare watchlist automatica su clienti, fornitori, eventi negativi e variazioni societarie.
                </span>
              </div>
            </Panel>
          </div>
        </>
      )}

      {activeTab === "credit" && (
        <>
          <DecisionPanel
            title="Analisi rischio credito"
            subtitle="Indicatori per CFO e Credit Manager"
            actions={[
              "Rivedere affidamenti su clienti con score inferiore a 60/100.",
              "Attivare alert automatici su ritardi, protesti, rating e variazioni governance.",
              "Segmentare portafoglio clienti per esposizione, marginalità e probabilità di incasso.",
            ]}
          >
            <DataTable
              columns={[
                { key: "kpi", label: "Indicatore" },
                { key: "value", label: "Valore" },
                {
                  key: "status",
                  label: "Rischio",
                  render: (row) => (
                    <Badge tone={row.status === "Alta" || row.status === "Alto" ? "red" : "orange"}>
                      {row.status}
                    </Badge>
                  ),
                },
                { key: "note", label: "Lettura manageriale" },
              ]}
              rows={creditRows}
            />
          </DecisionPanel>
          <PaymentAgingPanel company={selectedCompany} />
        </>
      )}

      {activeTab === "esg" && (
        <DecisionPanel
          title="Analisi rischio ESG"
          subtitle="Compliance, reputazione e sostenibilità della filiera"
          actions={[
            "Verificare presenza di bilancio ESG, certificazioni e policy ambientali.",
            "Integrare KPI ESG nei processi procurement e credit assessment.",
            "Creare dossier ESG sintetico per CdA, banche e stakeholder esterni.",
          ]}
        >
          <DataTable
            columns={[
              { key: "kpi", label: "Indicatore" },
              { key: "value", label: "Valore" },
              {
                key: "status",
                label: "Presidio",
                render: (row) => (
                  <Badge tone={row.status === "Alto" ? "red" : row.status === "Basso" ? "green" : "orange"}>
                    {row.status}
                  </Badge>
                ),
              },
              { key: "note", label: "Decisione" },
            ]}
            rows={esgRows}
          />
        </DecisionPanel>
      )}

      {activeTab === "supply" && (
        <DecisionPanel
          title="Analisi rischio supply chain"
          subtitle="Continuità operativa, concentrazione e fornitori critici"
          actions={[
            "Attivare dual sourcing sui fornitori ad alta criticità.",
            "Ridurre la concentrazione della spesa sui primi fornitori.",
            "Monitorare geografia, ritardi logistici, rating e sostenibilità dei fornitori.",
          ]}
        >
          <DataTable
            columns={[
              { key: "kpi", label: "Indicatore" },
              { key: "value", label: "Valore" },
              {
                key: "status",
                label: "Priorità",
                render: (row) => (
                  <Badge tone={row.status === "Alto" ? "red" : "orange"}>{row.status}</Badge>
                ),
              },
              { key: "note", label: "Azione" },
            ]}
            rows={supplyRows}
          />
        </DecisionPanel>
      )}

      {activeTab === "negative" && (
        <DecisionPanel
          title="Eventi negativi e early warning"
          subtitle="Segnali che richiedono decisione immediata"
          actions={[
            "Portare gli eventi ad alta severità in comitato rischi.",
            "Aggiornare scoring e plafond delle controparti impattate.",
            "Generare report sintetico per CEO/CFO con impatto economico e azioni.",
          ]}
        >
          <DataTable
            columns={[
              { key: "date", label: "Data" },
              { key: "event", label: "Evento" },
              {
                key: "severity",
                label: "Severità",
                render: (row) => (
                  <Badge tone={row.severity === "Alta" ? "red" : "orange"}>{row.severity}</Badge>
                ),
              },
              { key: "decision", label: "Decisione" },
            ]}
            rows={negativeRows}
          />
        </DecisionPanel>
      )}

      {activeTab === "scenario" && (
        <div className="grid two">
          <Panel title="Scenario Simulator" subtitle="Impatto manageriale simulato su rischio enterprise">
            <DataTable
              columns={[
                { key: "scenario", label: "Scenario" },
                { key: "impact", label: "Impatto" },
                {
                  key: "priority",
                  label: "Priorità",
                  render: (row) => (
                    <Badge tone={priorityTone(row.priority)}>{row.priority}</Badge>
                  ),
                },
                { key: "action", label: "Azione" },
              ]}
              rows={scenarioRows}
            />
          </Panel>

          <Panel title="AI Decision Engine">
            <div className="ai-box">
              <span>
                Scenario più critico: default fornitore strategico con impatto diretto su continuità operativa.
              </span>
              <span>
                Seconda priorità: deterioramento del credito cliente con impatto su fido, incasso e capitale circolante.
              </span>
              <span>
                Azione consigliata: collegare scenario analysis a watchlist, comitato rischi e reporting CFO.
              </span>
              <span>
                Output suggerito: report sintetico con rischio, impatto economico, owner e scadenza decisionale.
              </span>
            </div>
          </Panel>
        </div>
      )}
    </EnterpriseModuleLayout>
  );
}
