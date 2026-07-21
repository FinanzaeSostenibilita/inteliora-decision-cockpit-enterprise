import React, { useCallback, useMemo, useState } from "react";

import EnterpriseModuleLayout from "../components/layout/EnterpriseModuleLayout";
import Panel from "../components/ui/Panel";
import KpiCard from "../components/ui/KpiCard";
import Badge from "../components/ui/Badge";
import DataTable from "../components/ui/DataTable";
import DonutChart from "../components/charts/DonutChart";
import RadarChart from "../components/charts/RadarChart";

import { getCustomerData } from "../data/useEnterpriseData";

import {
  getCustomerStatusMeta,
  formatCustomerCurrency,
} from "../data/customerEnterpriseDataset";

import {
  CustomerKpiStrip,
  CustomerMatrix,
  CustomerCard360,
  DsoTrendChart,
  CrossSellingAiTable,
  CustomerPortfolioAlerts,
} from "../components/intelligence/CustomerEnterpriseWidgets";

const statusFilters = ["All", "Healthy", "Watch", "Critical", "Blocked"];

const safeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const clamp = (value, min = 0, max = 100) =>
  Math.max(min, Math.min(max, safeNumber(value)));

const average = (values) => {
  const validValues = values.map((value) => safeNumber(value, null)).filter(Number.isFinite);
  if (!validValues.length) return 0;
  return validValues.reduce((sum, value) => sum + value, 0) / validValues.length;
};

const toneFromScore = (score) => {
  const value = safeNumber(score);
  if (value >= 75) return "green";
  if (value >= 60) return "blue";
  if (value >= 45) return "orange";
  return "red";
};

const toneFromStatus = (status) => {
  if (["Healthy", "Stabile", "Buono"].includes(status)) return "green";
  if (["Watch", "Da monitorare", "Medio"].includes(status)) return "orange";
  if (["Critical", "Critico", "Blocked", "Bloccato"].includes(status)) return "red";
  return "blue";
};

const getCustomerExposure = (customer) =>
  safeNumber(customer?.exposure ?? customer?.revenue ?? customer?.turnover ?? 0);

const getCustomerPotential = (customer) =>
  clamp(customer?.potential ?? customer?.opportunityScore ?? customer?.commercialPotential ?? 0);

const getCustomerRisk = (customer) =>
  clamp(customer?.risk ?? customer?.riskScore ?? customer?.creditRisk ?? 100 - getCustomerPotential(customer));

const getCustomerDso = (customer) =>
  safeNumber(customer?.dso ?? customer?.paymentDays ?? customer?.daysSalesOutstanding ?? 60);

const getCustomerMargin = (customer) =>
  safeNumber(customer?.margin ?? customer?.grossMargin ?? customer?.marginScore ?? 0);

const getCustomerHealth = (customer) => {
  const potential = getCustomerPotential(customer);
  const risk = getCustomerRisk(customer);
  const dso = getCustomerDso(customer);
  const margin = getCustomerMargin(customer);

  const dsoScore = clamp(100 - Math.max(0, dso - 30) * 1.2);
  const riskScore = clamp(100 - risk);
  const marginScore = margin > 0 && margin <= 1 ? clamp(margin * 100) : clamp(margin || 60);

  const statusPenalty =
    customer?.status === "Blocked"
      ? 35
      : customer?.status === "Critical" || customer?.status === "Critico"
        ? 25
        : customer?.status === "Watch" || customer?.status === "Da monitorare"
          ? 10
          : 0;

  return Math.round(
    clamp(average([potential, riskScore, dsoScore, marginScore]) - statusPenalty)
  );
};

const buildCustomerTimeline = (customer) => {
  if (!customer) return [];

  const name = customer.name ?? "Cliente";
  const status = customer.status ?? "Healthy";
  const dso = getCustomerDso(customer);
  const potential = getCustomerPotential(customer);
  const exposure = getCustomerExposure(customer);

  return [
    {
      period: "T-90",
      event: "Aggiornamento profilo cliente",
      detail: `${name}: consolidamento anagrafica, settore e territorio operativo.`,
      priority: "Media",
    },
    {
      period: "T-60",
      event: "Analisi esposizione",
      detail: `Exposure monitorata pari a ${formatCustomerCurrency(exposure)}.`,
      priority: exposure > 0 ? "Alta" : "Media",
    },
    {
      period: "T-30",
      event: "Verifica comportamento pagamenti",
      detail: `DSO stimato a ${Math.round(dso)} giorni.`,
      priority: dso > 75 ? "Alta" : dso > 55 ? "Media" : "Bassa",
    },
    {
      period: "Oggi",
      event: "Decisione operativa",
      detail:
        status === "Healthy"
          ? `Cliente stabile con potenziale commerciale ${potential}/100.`
          : `Cliente in stato ${status}: richiesto presidio commerciale e creditizio.`,
      priority: ["Critical", "Blocked", "Critico"].includes(status) ? "Alta" : "Media",
    },
  ];
};

const buildActionLabel = (customer) => {
  const status = customer?.status ?? "Healthy";
  const potential = getCustomerPotential(customer);
  const dso = getCustomerDso(customer);

  if (["Blocked", "Critical", "Critico"].includes(status)) {
    return "Rivedere esposizione, condizioni commerciali e piano di rientro.";
  }

  if (["Watch", "Da monitorare"].includes(status) || dso > 75) {
    return "Attivare controllo pagamenti e aggiornare limite operativo.";
  }

  if (potential >= 75) {
    return "Pianificare azione cross-selling e sviluppo commerciale.";
  }

  return "Mantenere presidio ordinario e aggiornare scoring periodico.";
};

const MetricTile = ({ icon, label, value, detail, tone = "blue" }) => (
  <article className={`enterprise-visual-metric enterprise-visual-metric--${tone}`}>
    <div className="enterprise-visual-metric__icon" aria-hidden="true">
      {icon}
    </div>
    <div className="enterprise-visual-metric__body">
      <span>{label}</span>
      <strong>{value}</strong>
      <em>{detail}</em>
    </div>
  </article>
);

const InsightRail = ({ items }) => (
  <div className="enterprise-insight-rail">
    {items.map((item, index) => (
      <div key={item} className="enterprise-insight-rail__item">
        <span>{String(index + 1).padStart(2, "0")}</span>
        <p>{item}</p>
      </div>
    ))}
  </div>
);

export default function CustomerIntelligence() {
  const enterpriseData = useMemo(() => getCustomerData(), []);

  const customers = useMemo(() => enterpriseData.customers ?? [], [enterpriseData]);

  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const selectedCustomer = useMemo(() => {
    if (!customers.length) return null;
    return customers.find((customer) => customer.id === selectedCustomerId) ?? customers[0];
  }, [customers, selectedCustomerId]);

  const filteredCustomers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchSearch =
        !normalizedSearch ||
        [
          customer.name,
          customer.sector,
          customer.territory,
          customer.owner,
          customer.province,
          customer.segment,
          customer.status,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(normalizedSearch)
        );

      const matchStatus = statusFilter === "All" || customer.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [customers, searchTerm, statusFilter]);

  const handleSelectCustomer = useCallback((customer) => {
    setSelectedCustomerId(customer.id);
  }, []);

  const portfolioMetrics = useMemo(() => {
    const totalExposure = customers.reduce(
      (sum, customer) => sum + getCustomerExposure(customer),
      0
    );

    const healthyCustomers = customers.filter((customer) => customer.status === "Healthy");
    const watchlistCustomers = customers.filter((customer) =>
      ["Watch", "Critical", "Blocked", "Da monitorare", "Critico"].includes(customer.status)
    );

    const averageDso = Math.round(average(customers.map(getCustomerDso)) || 0);
    const averageHealth = Math.round(average(customers.map(getCustomerHealth)) || 0);
    const averagePotential = Math.round(average(customers.map(getCustomerPotential)) || 0);

    const opportunityCustomers =
      enterpriseData.opportunityCustomers ??
      customers.filter((customer) => getCustomerPotential(customer) >= 70);

    return {
      totalCustomers: customers.length,
      healthyCustomers: healthyCustomers.length,
      watchlistCustomers: watchlistCustomers.length,
      totalExposure,
      averageDso,
      averageHealth,
      averagePotential,
      opportunityCustomers: opportunityCustomers.length,
    };
  }, [customers, enterpriseData]);

  const customerSegments = useMemo(
    () => [
      {
        label: "Portafoglio attivo",
        value: portfolioMetrics.totalCustomers,
        detail: "anagrafiche customer enterprise",
      },
      {
        label: "Exposure totale",
        value: formatCustomerCurrency(portfolioMetrics.totalExposure),
        detail: "credito commerciale monitorato",
      },
      {
        label: "AI opportunities",
        value: portfolioMetrics.opportunityCustomers,
        detail: "clienti prioritari per sviluppo",
      },
      {
        label: "Watchlist",
        value: portfolioMetrics.watchlistCustomers,
        detail: "clienti da monitorare",
      },
    ],
    [portfolioMetrics]
  );

  const executiveSummary = useMemo(() => {
    if (!customers.length) {
      return [
        "Portafoglio non disponibile.",
        "Caricare dataset clienti per attivare scoring, segmentazione e priorità operative.",
      ];
    }

    const summaryTone =
      portfolioMetrics.averageHealth >= 75
        ? "Portfolio stabile con buona qualità complessiva."
        : portfolioMetrics.averageHealth >= 60
          ? "Portfolio bilanciato, con alcune posizioni da presidiare."
          : "Portfolio fragile: priorità a credito, incassi e revisione esposizioni.";

    return [
      summaryTone,
      `${portfolioMetrics.healthyCustomers} clienti healthy, ${portfolioMetrics.watchlistCustomers} in watchlist operativa.`,
      `DSO medio ${portfolioMetrics.averageDso} giorni, health index medio ${portfolioMetrics.averageHealth}/100.`,
      `${portfolioMetrics.opportunityCustomers} clienti presentano potenziale commerciale prioritario.`,
    ];
  }, [customers.length, portfolioMetrics]);

  const operationalPriorities = useMemo(() => {
    return [...customers]
      .sort((a, b) => {
        const aPriority =
          getCustomerRisk(a) + getCustomerDso(a) + getCustomerExposure(a) / 100000 - getCustomerHealth(a);
        const bPriority =
          getCustomerRisk(b) + getCustomerDso(b) + getCustomerExposure(b) / 100000 - getCustomerHealth(b);
        return bPriority - aPriority;
      })
      .slice(0, 5)
      .map((customer) => ({
        customer: customer.name,
        status: customer.status ?? "Healthy",
        owner: customer.owner ?? "N/D",
        dso: `${Math.round(getCustomerDso(customer))} gg`,
        action: buildActionLabel(customer),
      }));
  }, [customers]);

  const opportunityRanking = useMemo(() => {
    return [...customers]
      .sort((a, b) => getCustomerPotential(b) - getCustomerPotential(a))
      .slice(0, 6)
      .map((customer, index) => ({
        rank: index + 1,
        customer: customer.name,
        segment: customer.segment ?? customer.sector ?? "Corporate",
        potential: `${getCustomerPotential(customer)}/100`,
        exposure: formatCustomerCurrency(getCustomerExposure(customer)),
        health: `${getCustomerHealth(customer)}/100`,
      }));
  }, [customers]);

  const territoryHeatmap = useMemo(() => {
    const grouped = customers.reduce((acc, customer) => {
      const key = customer.territory ?? customer.region ?? customer.area ?? "Non classificato";
      if (!acc[key]) {
        acc[key] = {
          territory: key,
          customers: 0,
          exposure: 0,
          riskValues: [],
          potentialValues: [],
        };
      }

      acc[key].customers += 1;
      acc[key].exposure += getCustomerExposure(customer);
      acc[key].riskValues.push(getCustomerRisk(customer));
      acc[key].potentialValues.push(getCustomerPotential(customer));
      return acc;
    }, {});

    return Object.values(grouped)
      .map((item) => ({
        territory: item.territory,
        customers: item.customers,
        exposure: formatCustomerCurrency(item.exposure),
        risk: `${Math.round(average(item.riskValues))}/100`,
        potential: `${Math.round(average(item.potentialValues))}/100`,
      }))
      .sort((a, b) => b.customers - a.customers)
      .slice(0, 6);
  }, [customers]);

  const selectedCustomerHealth = useMemo(
    () => getCustomerHealth(selectedCustomer),
    [selectedCustomer]
  );

  const selectedCustomerTimeline = useMemo(
    () => buildCustomerTimeline(selectedCustomer),
    [selectedCustomer]
  );

  const radarValues = useMemo(
    () => [
      portfolioMetrics.averageHealth,
      portfolioMetrics.averagePotential,
      clamp(100 - portfolioMetrics.averageDso),
      clamp(100 - portfolioMetrics.watchlistCustomers * 10),
      clamp(portfolioMetrics.healthyCustomers * 15),
      clamp(portfolioMetrics.opportunityCustomers * 12),
    ],
    [portfolioMetrics]
  );

  const heroInsights = useMemo(
    () => [
      `Health medio ${portfolioMetrics.averageHealth}/100`,
      `DSO medio ${portfolioMetrics.averageDso} giorni`,
      `${portfolioMetrics.opportunityCustomers} opportunità AI prioritarie`,
    ],
    [portfolioMetrics]
  );

  return (
    <EnterpriseModuleLayout
      title="Customer Intelligence"
      subtitle="Customer Decision Cockpit per portafoglio clienti, rischio credito, DSO, potenziale commerciale, cross-selling AI e Customer 360 operativo."
      company={selectedCustomer}
      toolbarFilters={
        <>
          <div className="customer-search-box enterprise-search-control">
            <span>Search</span>
            <input
              type="search"
              placeholder="Cerca cliente, settore, territorio o owner..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="customer-filter-pills enterprise-filter-pills">
            {statusFilters.map((status) => {
              const meta = status === "All" ? null : getCustomerStatusMeta(status);

              return (
                <button
                  key={status}
                  type="button"
                  className={statusFilter === status ? "is-active" : ""}
                  onClick={() => setStatusFilter(status)}
                >
                  {meta && <i style={{ background: meta.color }} />}
                  {status === "All" ? "Tutti" : status}
                </button>
              );
            })}
          </div>
        </>
      }
      toolbarRight={
        <div className="enterprise-module-actions enterprise-module-actions--premium">
          <button type="button">Crea piano d’azione</button>
          <button type="button">Esporta portafoglio</button>
          <button type="button">Aggiorna scoring</button>
        </div>
      }
      contentClassName="customer-intelligence-page enterprise-customer-intelligence enterprise-visual-excellence"
    >
      <section className="enterprise-visual-hero enterprise-visual-hero--customer">
        <div className="enterprise-visual-hero__content">
          <span className="enterprise-visual-kicker">Customer Intelligence · Enterprise Visual Excellence</span>
          <h2>Customer portfolio command center</h2>
          <p>
            Vista executive su qualità del portafoglio, rischio credito, DSO,
            potenziale commerciale e next best action per cliente.
          </p>
          <InsightRail items={heroInsights} />
        </div>

        <div className="enterprise-visual-hero__scorecard">
          <span>Portfolio Health</span>
          <strong>{portfolioMetrics.averageHealth}/100</strong>
          <em>{selectedCustomer?.name ?? "Portfolio enterprise"}</em>
          <div className="enterprise-scoreline" aria-hidden="true">
            <i style={{ width: `${clamp(portfolioMetrics.averageHealth)}%` }} />
          </div>
        </div>
      </section>

      <CustomerKpiStrip />

      <section className="customer-segment-grid enterprise-visual-metrics-grid">
        {customerSegments.map((segment, index) => (
          <MetricTile
            key={segment.label}
            icon={["◈", "€", "AI", "⚑"][index]}
            label={segment.label}
            value={segment.value}
            detail={segment.detail}
            tone={["blue", "green", "violet", "orange"][index]}
          />
        ))}
      </section>

      <section className="grid three enterprise-visual-panel-grid">
        <Panel title="Executive Summary AI">
          <div className="ai-box enterprise-ai-briefing">
            {executiveSummary.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </Panel>

        <Panel title="Customer Health Index">
          <div className="kpi-row two enterprise-kpi-row-premium">
            <KpiCard
              label="Portfolio Health"
              value={`${portfolioMetrics.averageHealth}/100`}
              tone={toneFromScore(portfolioMetrics.averageHealth)}
            />
            <KpiCard
              label="DSO Medio"
              value={`${portfolioMetrics.averageDso} gg`}
              tone={portfolioMetrics.averageDso <= 60 ? "green" : "orange"}
            />
          </div>
          <RadarChart values={radarValues} />
        </Panel>

        <Panel title="Customer AI Insights">
          <div className="ai-box enterprise-ai-briefing enterprise-ai-briefing--selected">
            <span>
              Cliente selezionato: {selectedCustomer?.name ?? "Nessun cliente selezionato"}.
            </span>
            <span>Health index cliente: {selectedCustomerHealth}/100.</span>
            <span>{buildActionLabel(selectedCustomer)}</span>
          </div>
        </Panel>
      </section>

      <section className="customer-main-grid enterprise-workbench-grid">
        <div className="customer-main-left enterprise-workbench-primary">
          <CustomerMatrix
            customers={filteredCustomers}
            selectedCustomerId={selectedCustomer?.id ?? selectedCustomerId}
            onSelectCustomer={handleSelectCustomer}
          />
        </div>

        <div className="customer-main-right enterprise-workbench-aside">
          <CustomerCard360 customer={selectedCustomer} />
        </div>
      </section>

      <section className="grid two enterprise-visual-panel-grid">
        <Panel title="Priorità operative">
          <DataTable
            columns={[
              { key: "customer", label: "Cliente" },
              {
                key: "status",
                label: "Status",
                render: (row) => <Badge tone={toneFromStatus(row.status)}>{row.status}</Badge>,
              },
              { key: "owner", label: "Owner" },
              { key: "dso", label: "DSO" },
              { key: "action", label: "Azione" },
            ]}
            rows={operationalPriorities}
          />
        </Panel>

        <Panel title="AI Opportunity Ranking">
          <DataTable
            columns={[
              { key: "rank", label: "#" },
              { key: "customer", label: "Cliente" },
              { key: "segment", label: "Segmento" },
              { key: "potential", label: "Potenziale" },
              { key: "health", label: "Health" },
              { key: "exposure", label: "Exposure" },
            ]}
            rows={opportunityRanking}
          />
        </Panel>
      </section>

      <section className="customer-secondary-grid enterprise-visual-panel-grid">
        <DsoTrendChart customer={selectedCustomer} />
        <CustomerPortfolioAlerts
          customers={customers}
          onSelectCustomer={handleSelectCustomer}
        />
      </section>

      <section className="grid two enterprise-visual-panel-grid">
        <Panel title="Portfolio Heatmap territoriale">
          <DataTable
            columns={[
              { key: "territory", label: "Territorio" },
              { key: "customers", label: "Clienti" },
              { key: "exposure", label: "Exposure" },
              { key: "risk", label: "Risk" },
              { key: "potential", label: "Potenziale" },
            ]}
            rows={territoryHeatmap}
          />
        </Panel>

        <Panel title="Timeline cliente">
          <DataTable
            columns={[
              { key: "period", label: "Periodo" },
              { key: "event", label: "Evento" },
              { key: "detail", label: "Dettaglio" },
              {
                key: "priority",
                label: "Priorità",
                render: (row) => (
                  <Badge tone={row.priority === "Alta" ? "orange" : "blue"}>
                    {row.priority}
                  </Badge>
                ),
              },
            ]}
            rows={selectedCustomerTimeline}
          />
        </Panel>
      </section>

      <section className="grid three enterprise-visual-panel-grid">
        <Panel title="Distribuzione portafoglio">
          <DonutChart
            center={portfolioMetrics.totalCustomers}
            items={[
              { label: "Healthy", value: portfolioMetrics.healthyCustomers },
              { label: "Watchlist", value: portfolioMetrics.watchlistCustomers },
              {
                label: "Opportunità",
                value: portfolioMetrics.opportunityCustomers,
              },
            ]}
          />
        </Panel>

        <Panel title="Credit & Sales Balance">
          <div className="ai-box enterprise-ai-briefing">
            <span>
              Bilanciare incremento ricavi e presidio credito sui clienti con DSO superiore alla media.
            </span>
            <span>
              Priorità commerciale ai clienti con potential score elevato e health index superiore a 65/100.
            </span>
            <span>
              Le posizioni critiche devono essere gestite prima di nuove azioni di upselling.
            </span>
          </div>
        </Panel>

        <Panel title="Next Best Actions">
          <div className="ai-box enterprise-ai-briefing enterprise-action-stack">
            <span>1. Aggiornare scoring sui clienti in watchlist.</span>
            <span>2. Assegnare owner alle opportunità commerciali prioritarie.</span>
            <span>3. Verificare limiti di esposizione e condizioni di pagamento.</span>
          </div>
        </Panel>
      </section>

      <div className="enterprise-visual-table-shell">
        <CrossSellingAiTable
          customers={customers}
          onSelectCustomer={handleSelectCustomer}
        />
      </div>
    </EnterpriseModuleLayout>
  );
}
