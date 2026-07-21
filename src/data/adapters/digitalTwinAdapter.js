import * as companyRepository from "../core/companyRepository";
import * as companyFilters from "../services/companyFilters";

const safeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const safeArray = (value) => (Array.isArray(value) ? value : []);

const round = (value, decimals = 1) => {
  const multiplier = 10 ** decimals;
  return Math.round(safeNumber(value) * multiplier) / multiplier;
};

const getRepositoryCompanies = () => {
  if (typeof companyRepository.getAllCompanies === "function") {
    return safeArray(companyRepository.getAllCompanies());
  }

  if (typeof companyRepository.getCompanies === "function") {
    return safeArray(companyRepository.getCompanies());
  }

  if (Array.isArray(companyRepository.companies)) {
    return companyRepository.companies;
  }

  return [];
};

const getCompanyName = (company) =>
  company?.name ??
  company?.ragioneSociale ??
  company?.companyName ??
  company?.denominazione ??
  "Azienda demo";

const getCompanySector = (company) =>
  company?.sector ??
  company?.industry ??
  company?.atecoDescription ??
  company?.anagrafica?.settore ??
  "Non classificato";

const getRevenue = (company) =>
  safeNumber(
    company?.revenue ??
      company?.fatturato ??
      company?.financials?.revenue ??
      company?.financials?.fatturato
  );

const getRisk = (company) =>
  safeNumber(
    company?.riskScore ??
      company?.risk?.score ??
      company?.risk?.value ??
      company?.scorecard?.riskScore
  );

const getScore = (company) =>
  safeNumber(
    company?.score ??
      company?.ratingScore ??
      company?.scorecard?.score ??
      company?.risk?.score
  );

const getEsg = (company) =>
  safeNumber(
    company?.esgScore ??
      company?.esg?.score ??
      company?.scorecard?.esgScore
  );

const getCompanyStatus = (company) => {
  const risk = getRisk(company);
  if (risk >= 75) return "Critico";
  if (risk >= 55) return "Monitoraggio";
  return "Affidabile";
};

const normalizeEntity = (entity, fallbackType = "entity", index = 0) => {
  if (typeof entity === "string") {
    return {
      id: `${fallbackType}-${index}`,
      name: entity,
      type: fallbackType,
    };
  }

  return {
    id: entity?.id ?? `${fallbackType}-${index}`,
    name: entity?.name ?? entity?.label ?? entity?.ragioneSociale ?? `${fallbackType} ${index + 1}`,
    type: entity?.type ?? fallbackType,
    role: entity?.role ?? entity?.qualifica ?? null,
    value: safeNumber(entity?.value ?? entity?.amount ?? entity?.revenue),
    risk: safeNumber(entity?.risk ?? entity?.riskScore),
    meta: entity ?? {},
  };
};

const getShareholders = (company) =>
  safeArray(company?.shareholders ?? company?.soci ?? company?.ownership?.shareholders);

const getDirectors = (company) =>
  safeArray(company?.directors ?? company?.amministratori ?? company?.governance?.directors);

const getSubsidiaries = (company) =>
  safeArray(company?.subsidiaries ?? company?.partecipate ?? company?.ownership?.subsidiaries);

const getCustomers = (company) =>
  safeArray(company?.customers ?? company?.clienti ?? company?.commercial?.customers);

const getSuppliers = (company) =>
  safeArray(company?.suppliers ?? company?.fornitori ?? company?.procurement?.suppliers);

const getBanks = (company) =>
  safeArray(company?.banks ?? company?.banche ?? company?.credit?.banks);

const getNegativeEvents = (company) =>
  safeArray(company?.negativeEvents ?? company?.risk?.negativeEvents ?? company?.events);

const getRelationships = (company) =>
  safeArray(company?.relationships ?? company?.relations ?? company?.network?.relationships);

const buildNode = ({
  id,
  label,
  type,
  group,
  size = 1,
  risk = 0,
  score = 0,
  value = 0,
  icon = "circle",
  details = {},
}) => ({
  id,
  label,
  type,
  group,
  size,
  risk,
  score,
  value,
  icon,
  status: risk >= 75 ? "critical" : risk >= 55 ? "warning" : "safe",
  details,
});

const buildEdge = ({
  id,
  source,
  target,
  type,
  label,
  strength = 1,
  value = 0,
  risk = 0,
}) => ({
  id,
  source,
  target,
  type,
  label,
  strength,
  value,
  risk,
  status: risk >= 75 ? "critical" : risk >= 55 ? "warning" : "safe",
});

const buildDigitalTwinForCompany = (company) => {
  const companyId = company?.id ?? "company-root";
  const rootId = `company-${companyId}`;

  const nodes = [
    buildNode({
      id: rootId,
      label: getCompanyName(company),
      type: "company",
      group: "Azienda",
      size: 4,
      risk: getRisk(company),
      score: getScore(company),
      value: getRevenue(company),
      icon: "building",
      details: {
        sector: getCompanySector(company),
        revenue: getRevenue(company),
        score: getScore(company),
        risk: getRisk(company),
        esg: getEsg(company),
        status: getCompanyStatus(company),
      },
    }),
  ];

  const edges = [];

  const addEntities = (entities, config) => {
    entities.forEach((entity, index) => {
      const normalized = normalizeEntity(entity, config.type, index);
      const nodeId = `${config.type}-${companyId}-${normalized.id}`;

      nodes.push(
        buildNode({
          id: nodeId,
          label: normalized.name,
          type: config.type,
          group: config.group,
          size: config.size,
          risk: normalized.risk,
          value: normalized.value,
          icon: config.icon,
          details: {
            role: normalized.role,
            value: normalized.value,
            risk: normalized.risk,
            ...normalized.meta,
          },
        })
      );

      edges.push(
        buildEdge({
          id: `${rootId}-${nodeId}`,
          source: rootId,
          target: nodeId,
          type: config.edgeType,
          label: config.edgeLabel,
          strength: config.strength,
          value: normalized.value,
          risk: normalized.risk,
        })
      );
    });
  };

  addEntities(getShareholders(company), {
    type: "shareholder",
    group: "Soci",
    icon: "users",
    size: 2,
    edgeType: "ownership",
    edgeLabel: "Partecipazione",
    strength: 3,
  });

  addEntities(getDirectors(company), {
    type: "director",
    group: "Governance",
    icon: "user",
    size: 2,
    edgeType: "governance",
    edgeLabel: "Carica",
    strength: 2,
  });

  addEntities(getSubsidiaries(company), {
    type: "subsidiary",
    group: "Partecipazioni",
    icon: "network",
    size: 2,
    edgeType: "equity",
    edgeLabel: "Partecipata",
    strength: 3,
  });

  addEntities(getCustomers(company), {
    type: "customer",
    group: "Clienti",
    icon: "briefcase",
    size: 2,
    edgeType: "commercial",
    edgeLabel: "Cliente",
    strength: 2,
  });

  addEntities(getSuppliers(company), {
    type: "supplier",
    group: "Fornitori",
    icon: "truck",
    size: 2,
    edgeType: "supply",
    edgeLabel: "Fornitore",
    strength: 2,
  });

  addEntities(getBanks(company), {
    type: "bank",
    group: "Banche",
    icon: "bank",
    size: 2,
    edgeType: "financial",
    edgeLabel: "Relazione finanziaria",
    strength: 2,
  });

  addEntities(getNegativeEvents(company), {
    type: "negative-event",
    group: "Eventi negativi",
    icon: "alert",
    size: 2,
    edgeType: "risk-event",
    edgeLabel: "Evento negativo",
    strength: 4,
  });

  getRelationships(company).forEach((relationship, index) => {
    const source = relationship?.source ? String(relationship.source) : rootId;
    const target = relationship?.target ? String(relationship.target) : rootId;

    edges.push(
      buildEdge({
        id: relationship?.id ?? `custom-relation-${companyId}-${index}`,
        source,
        target,
        type: relationship?.type ?? "custom",
        label: relationship?.label ?? "Relazione",
        strength: safeNumber(relationship?.strength, 1),
        value: safeNumber(relationship?.value),
        risk: safeNumber(relationship?.risk),
      })
    );
  });

  return {
    companyId,
    rootId,
    company: {
      id: companyId,
      name: getCompanyName(company),
      sector: getCompanySector(company),
      revenue: getRevenue(company),
      score: getScore(company),
      risk: getRisk(company),
      esg: getEsg(company),
      status: getCompanyStatus(company),
    },
    nodes,
    edges,
  };
};

const buildLegend = () => [
  { type: "company", label: "Azienda", color: "#006BFF", icon: "building" },
  { type: "shareholder", label: "Soci", color: "#9B5CFF", icon: "users" },
  { type: "director", label: "Amministratori", color: "#00A3FF", icon: "user" },
  { type: "subsidiary", label: "Partecipate", color: "#35D06F", icon: "network" },
  { type: "customer", label: "Clienti", color: "#F4B000", icon: "briefcase" },
  { type: "supplier", label: "Fornitori", color: "#FF8A00", icon: "truck" },
  { type: "bank", label: "Banche", color: "#C9A45C", icon: "bank" },
  { type: "negative-event", label: "Eventi negativi", color: "#FF3B30", icon: "alert" },
];

const buildKpis = (twins) => {
  const nodes = twins.flatMap((item) => item.nodes);
  const edges = twins.flatMap((item) => item.edges);

  return {
    companies: twins.length,
    nodes: nodes.length,
    relationships: edges.length,
    riskNodes: nodes.filter((node) => node.status === "critical").length,
    warningNodes: nodes.filter((node) => node.status === "warning").length,
    averageRisk: round(
      twins.reduce((total, item) => total + safeNumber(item.company.risk), 0) /
        Math.max(twins.length, 1),
      1
    ),
  };
};

const buildSelectedTwin = (twins) => twins[0] ?? null;

const buildNodeDetails = (selectedTwin) => {
  if (!selectedTwin) return null;

  const rootNode = selectedTwin.nodes.find((node) => node.id === selectedTwin.rootId);

  return {
    selectedNodeId: selectedTwin.rootId,
    node: rootNode ?? null,
    connectedNodes: selectedTwin.nodes.filter((node) =>
      selectedTwin.edges.some(
        (edge) =>
          edge.source === selectedTwin.rootId && edge.target === node.id
      )
    ),
    relationships: selectedTwin.edges.filter((edge) => edge.source === selectedTwin.rootId),
  };
};

const buildAiInsights = (kpis) => [
  {
    type: "network",
    title: "Mappa relazionale",
    message: `${kpis.nodes} nodi e ${kpis.relationships} relazioni rilevate nel digital twin.`,
    priority: "high",
  },
  {
    type: "risk",
    title: "Nodi critici",
    message:
      kpis.riskNodes > 0
        ? `${kpis.riskNodes} nodi critici richiedono verifica relazionale.`
        : "Nessun nodo critico rilevato nella rete analizzata.",
    priority: kpis.riskNodes > 0 ? "critical" : "medium",
  },
  {
    type: "governance",
    title: "Governance e connessioni",
    message: "La vista twin consente analisi integrata di soci, amministratori, clienti, fornitori e banche.",
    priority: "medium",
  },
];

const buildSuggestedActions = (kpis) => [
  {
    label: "Analizza nodo centrale",
    description: "Apri dettaglio azienda e relazioni dirette con soci, governance e controparti.",
    priority: "high",
  },
  {
    label: "Verifica nodi critici",
    description: `${kpis.riskNodes} nodi con severità critica da validare.`,
    priority: kpis.riskNodes > 0 ? "critical" : "medium",
  },
  {
    label: "Esporta mappa relazionale",
    description: "Genera board view del corporate digital twin per analisi direzionale.",
    priority: "medium",
  },
];

export const getDigitalTwinAdapterData = () => {
  const companies = getRepositoryCompanies();

  const filteredCompanies =
    typeof companyFilters.filterActiveCompanies === "function"
      ? companyFilters.filterActiveCompanies(companies)
      : companies;

  const twins = filteredCompanies.map(buildDigitalTwinForCompany);
  const selectedTwin = buildSelectedTwin(twins);
  const kpis = buildKpis(twins);

  return {
    meta: {
      module: "Company Digital Twin",
      source: "master/companies.js",
      generatedAt: new Date().toISOString(),
      records: filteredCompanies.length,
    },
    kpis,
    selectedTwin,
    nodeDetails: buildNodeDetails(selectedTwin),
    twins,
    legend: buildLegend(),
    aiInsights: buildAiInsights(kpis),
    suggestedActions: buildSuggestedActions(kpis),
  };
};

export const digitalTwinAdapter = {
  getDigitalTwinAdapterData,
};

export default digitalTwinAdapter;