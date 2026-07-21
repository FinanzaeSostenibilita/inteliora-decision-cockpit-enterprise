import { useEffect, useMemo, useRef, useState } from "react";
import Panel from "../components/ui/Panel";
import Badge from "../components/ui/Badge";
import DonutChart from "../components/charts/DonutChart";
import GaugeChart from "../components/charts/GaugeChart";
import { compactMoney } from "../utils/format";
import { printCompanyReport } from "../utils/exporters";
import ReportIntelligenceModal from "../components/intelligence/ReportIntelligenceModal";
import PaymentAgingPanel from "../components/intelligence/PaymentAgingPanel";
import CustomerCreditFile from "../components/intelligence/CustomerCreditFile";
import EnterpriseModuleLayout from "../components/layout/EnterpriseModuleLayout";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  LayersControl,
  ZoomControl,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

const ICONS = {
  shareholders: "👥",
  executives: "🧑‍💼",
  participations: "▧",
  interests: "🔗",
  branches: "📍",
  auditors: "✓",
  alerts: "⚠",
  company: "▥",
  group: "▦",
  banks: "🏛",
};

const COLOR = {
  shareholders: "#35D06F",
  executives: "#18B9C9",
  participations: "#F4B000",
  interests: "#9B5CFF",
  branches: "#006BFF",
  auditors: "#00A3FF",
  alerts: "#FF3B30",
  group: "#5BC236",
  banks: "#F4B000",
};

const VIEWS = [
  { id: "relations", label: "Vista Relazioni" },
  { id: "map", label: "Vista Mappa" },
  { id: "hierarchy", label: "Vista Gerarchica" },
  { id: "timeline", label: "Timeline Eventi" },
  { id: "risk", label: "Analisi di Rischio" },
];

const normalizeCompany = (company = {}) => ({
  id: company.id ?? "digital-twin-demo",
  name: company.name ?? "Azienda demo",
  vat: company.vat ?? company.piva ?? company.taxCode ?? "P.IVA demo",
  sector: company.sector ?? company.segment ?? "Corporate",
  region: company.region ?? "Italia",
  score: Number(company.score ?? 65),
  risk: Number(company.risk ?? 48),
  esg: Number(company.esg ?? 62),
  revenue: Number(company.revenue ?? 0),
  cash: Number(company.cash ?? 0),
  shareholders: company.shareholders ?? [],
  executives: company.executives ?? [],
  governance: company.governance ?? [],
  branches: company.branches ?? [],
  participations: company.participations,
  networkInterests: company.networkInterests,
  banks: company.banks,
  ...company,
});

function relationNodes(company) {
  const shareholders = company.shareholders || [];
  const executives =
    company.executives ||
    company.governance?.map((g) => ({ name: g, role: "Governance" })) ||
    [];

  const auditors = executives.filter((e) =>
    /REVISIONE|SINDACO|REVISORE/i.test(e.role || "")
  );

  const directors = executives.filter(
    (e) => !/REVISIONE|SINDACO|REVISORE/i.test(e.role || "")
  );

  const participationItems = company.participations || [
    {
      name: "Partecipazione demo industriale",
      role: "Collegamento societario simulato",
      quota: 18,
    },
    {
      name: "Vehicle immobiliare collegato",
      role: "Asset societario / sede operativa",
      quota: 12,
    },
  ];

  const interestItems = company.networkInterests || [
    {
      name: "Amministratore comune nel portafoglio monitorato",
      role: "Interlocking directorates demo",
    },
    {
      name: "Socio ricorrente su aziende correlate",
      role: "Interesse societario simulato",
    },
    {
      name: "Revisore condiviso con altra società monitorata",
      role: "Relazione professionale rilevata",
    },
  ];

  const hasRealBanks = Array.isArray(company.banks) && company.banks.length > 0;

  const base = [
    {
      id: "shareholders",
      label: "Soci",
      count: shareholders.length || 2,
      items: shareholders,
      color: COLOR.shareholders,
      icon: ICONS.shareholders,
      x: -285,
      y: -135,
      type: "Relazione societaria",
      decision:
        "Verificare concentrazione proprietaria, continuità decisionale e presenza di soci industriali o holding.",
    },
    {
      id: "executives",
      label: "Amministratori",
      count: directors.length || company.governance?.length || 2,
      items: directors,
      color: COLOR.executives,
      icon: ICONS.executives,
      x: 0,
      y: -178,
      type: "Organi sociali",
      decision:
        "Mappare deleghe, ruoli apicali e stabilità del management per valutare qualità della governance.",
    },
    {
      id: "group",
      label: "Holding / gruppo",
      count:
        shareholders.filter((s) =>
          /SRL|S\.P\.A|SPA|GROUP|HOLDING|AB/i.test(s.name || "")
        ).length || 1,
      items: shareholders.filter((s) =>
        /SRL|S\.P\.A|SPA|GROUP|HOLDING|AB/i.test(s.name || "")
      ),
      color: COLOR.group,
      icon: ICONS.group,
      x: 272,
      y: -130,
      type: "Assetto proprietario",
      decision:
        "Analizzare perimetro di gruppo, dipendenze infragruppo e rischio trasferimento valore.",
    },
    {
      id: "participations",
      label: "Partecipazioni",
      count: participationItems.length,
      items: participationItems,
      color: COLOR.participations,
      icon: ICONS.participations,
      x: 305,
      y: 38,
      type: "Partecipazioni e asset societari",
      decision:
        "Evidenziare partecipazioni e collegamenti che possono modificare il rischio aggregato di gruppo.",
    },
    {
      id: "interests",
      label: "Interessenze rilevate",
      count: interestItems.length,
      items: interestItems,
      color: COLOR.interests,
      icon: ICONS.interests,
      x: -310,
      y: 42,
      type: "Corporate network intelligence",
      decision:
        "Individuare amministratori comuni, soci ricorrenti, revisori condivisi e gruppi economici impliciti.",
    },
    {
      id: "branches",
      label: "Sedi operative",
      count: company.branches?.length || 1,
      items: (company.branches || []).map((b) => ({
        name: b,
        role: "Sede secondaria",
      })),
      color: COLOR.branches,
      icon: ICONS.branches,
      x: -235,
      y: 176,
      type: "Presenza territoriale",
      decision:
        "Valutare copertura geografica, prossimità ai mercati e aree di presidio operativo.",
    },
    {
      id: "auditors",
      label: "Revisori / Sindaci",
      count: auditors.length || 1,
      items: auditors,
      color: COLOR.auditors,
      icon: ICONS.auditors,
      x: 245,
      y: 178,
      type: "Controllo societario",
      decision:
        "Verificare presidi di controllo, regolarità amministrativa, reporting e compliance.",
    },
    {
      id: "alerts",
      label: "Eventi & alert",
      count: company.risk > 65 ? 3 : 2,
      items: [
        {
          name: "Monitoraggio scoring",
          role: company.risk > 65 ? "Priorità alta" : "Priorità media",
        },
        {
          name: "Working capital",
          role: "Verifica cicli incasso/pagamento",
        },
      ],
      color: COLOR.alerts,
      icon: ICONS.alerts,
      x: -70,
      y: 235,
      type: "Early warning",
      decision:
        "Attivare watchlist su score, reputazione, eventi negativi, pagamenti e segnali di deterioramento.",
    },
  ];

  if (hasRealBanks) {
    base.push({
      id: "banks",
      label: "Banche",
      count: company.banks.length,
      items: company.banks.map((b) => ({
        name: b,
        role: "Dato reale da ERP/Tesoreria/Centrale Rischi",
      })),
      color: COLOR.banks,
      icon: ICONS.banks,
      x: 0,
      y: 190,
      type: "Relazione finanziaria reale",
      decision:
        "Nodo visualizzato solo se il dato è disponibile da sistemi interni, tesoreria o Centrale Rischi.",
    });
  }

  return base;
}

function NodeDetail({ node, company, onOpenReport }) {
  if (!node) {
    return (
      <div className="detail-box">
        <h2>{company.name}</h2>
        <p>
          Seleziona un nodo del Digital Twin per visualizzare relazioni,
          ownership, esponenti, esposizione e priorità operative.
        </p>
        <button className="primary" onClick={() => printCompanyReport(company)}>
          Genera analisi dettagliata PDF
        </button>
      </div>
    );
  }

  return (
    <div className="detail-box">
      <Badge tone="blue">{node.count} relazioni</Badge>
      <h2 style={{ color: node.color }}>{node.label}</h2>
      <p>
        <b>{node.type}</b> collegata a {company.name}. Impatto stimato su
        scoring, rischio e decisioni operative.
      </p>

      <div className="decision-callout">
        <strong>Decision insight</strong>
        <span>{node.decision}</span>
      </div>

      <div className="relation-list">
        {(node.items || []).slice(0, 6).map((it, i) => (
          <div key={i}>
            <strong>{it.name}</strong>
            <span>
              {it.role || it.type || ""}
              {it.quota ? ` · ${it.quota}%` : ""}
            </span>
          </div>
        ))}
      </div>

      <button className="primary" onClick={() => printCompanyReport(company)}>
        Apri analisi dettagliata PDF
      </button>
      <button className="secondary" onClick={onOpenReport}>
        Apri PDF aziendale originale
      </button>
    </div>
  );
}

function RelationsView({ company, nodes, active, setFocus, onOpenReport, totals }) {
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const frameRef = useRef(null);
  const pendingPointRef = useRef(null);

  const [draggingId, setDraggingId] = useState(null);
  const [expandedNode, setExpandedNode] = useState(null);

  const basePositions = useMemo(
    () => ({
      core: { x: 0, y: 0 },
      ...Object.fromEntries(nodes.map((n) => [n.id, { x: n.x, y: n.y }])),
    }),
    [nodes]
  );

  const [positions, setPositions] = useState(basePositions);

  const GRAPH_BOUNDS = { x: 382, y: 258 };
  const CHILD_BOUNDS = { x: 346, y: 232 };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const clampPoint = (point, bounds = GRAPH_BOUNDS) => ({
    x: clamp(point.x, -bounds.x, bounds.x),
    y: clamp(point.y, -bounds.y, bounds.y),
  });

  useEffect(() => {
    setPositions(basePositions);
    setExpandedNode(null);
  }, [company?.vat, basePositions]);

  useEffect(
    () => () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    },
    []
  );

  const getSvgPoint = (event) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };

    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;

    const matrix = svg.getScreenCTM();
    return matrix ? pt.matrixTransform(matrix.inverse()) : { x: 0, y: 0 };
  };

  const handlePointerDown = (event, item) => {
    event.preventDefault();
    event.stopPropagation();

    const point = getSvgPoint(event);
    const current = positions[item.id] || { x: item.x || 0, y: item.y || 0 };

    dragRef.current = {
      id: item.id,
      startX: point.x,
      startY: point.y,
      offsetX: point.x - current.x,
      offsetY: point.y - current.y,
      moved: false,
      kind: item.kind || "node",
    };

    pendingPointRef.current = point;
    setDraggingId(item.id);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const applyPendingDrag = () => {
    frameRef.current = null;

    const drag = dragRef.current;
    const point = pendingPointRef.current;

    if (!drag || !point) return;

    const bounds =
      drag.id === "core"
        ? { x: 150, y: 95 }
        : drag.kind === "child"
          ? CHILD_BOUNDS
          : GRAPH_BOUNDS;

    const bounded = clampPoint(
      { x: point.x - drag.offsetX, y: point.y - drag.offsetY },
      bounds
    );

    setPositions((prev) => {
      const currentPrev = prev[drag.id] || { x: 0, y: 0 };
      const deltaX = bounded.x - currentPrev.x;
      const deltaY = bounded.y - currentPrev.y;

      if (Math.abs(deltaX) < 0.2 && Math.abs(deltaY) < 0.2) return prev;

      const next = { ...prev, [drag.id]: { x: bounded.x, y: bounded.y } };

      if (drag.id === "core") {
        nodes.forEach((n) => {
          const p = next[n.id] || { x: n.x, y: n.y };
          next[n.id] = clampPoint(
            { x: p.x + deltaX, y: p.y + deltaY },
            GRAPH_BOUNDS
          );
        });

        Object.keys(next)
          .filter((key) => key.includes("-child-"))
          .forEach((key) => {
            next[key] = clampPoint(
              { x: next[key].x + deltaX, y: next[key].y + deltaY },
              CHILD_BOUNDS
            );
          });
      } else if (expandedNode === drag.id) {
        Object.keys(next)
          .filter((key) => key.startsWith(`${drag.id}-child-`))
          .forEach((key) => {
            next[key] = clampPoint(
              { x: next[key].x + deltaX, y: next[key].y + deltaY },
              CHILD_BOUNDS
            );
          });
      }

      return next;
    });
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current) return;

    event.preventDefault();

    const point = getSvgPoint(event);
    const dx = point.x - dragRef.current.startX;
    const dy = point.y - dragRef.current.startY;

    if (Math.abs(dx) + Math.abs(dy) > 3) dragRef.current.moved = true;

    pendingPointRef.current = point;

    if (!frameRef.current) {
      frameRef.current = requestAnimationFrame(applyPendingDrag);
    }
  };

  const handlePointerUp = (event, item) => {
    event.preventDefault();
    event.stopPropagation();

    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      applyPendingDrag();
    }

    const drag = dragRef.current;
    dragRef.current = null;
    pendingPointRef.current = null;
    setDraggingId(null);

    event.currentTarget.releasePointerCapture?.(event.pointerId);

    if (!drag?.moved) {
      if (item.id === "core") {
        setFocus(null);
        return;
      }

      if (item.parentId) {
        const parent = nodes.find((n) => n.id === item.parentId);
        if (parent) setFocus(parent);
        return;
      }

      setFocus(item);
      setExpandedNode((prev) => (prev === item.id ? null : item.id));
    }
  };

  const resetLayout = () => {
    setPositions(basePositions);
    setExpandedNode(null);
    setFocus(null);
  };

  const corePos = positions.core || { x: 0, y: 0 };
  const expanded = nodes.find((n) => n.id === expandedNode);
  const expandedPos = expanded
    ? positions[expanded.id] || { x: expanded.x, y: expanded.y }
    : null;

  const visibleChildren = expanded
    ? (expanded.items || []).slice(0, Math.max(2, Math.min(8, expanded.count || 4)))
    : [];

  const dynamicViewBox = expanded ? "-475 -330 950 660" : "-420 -285 840 590";

  const explodedItems = expanded
    ? visibleChildren.map((item, i) => {
        const count = Math.max(1, visibleChildren.length);
        const spread = count > 5 ? 260 : 220;
        const startAngle = expandedPos.x < -180 ? -70 : expandedPos.x > 180 ? 110 : -110;
        const angle =
          (startAngle + i * (spread / Math.max(1, count - 1))) * Math.PI / 180;
        const radius = count > 5 ? 72 + (i % 3) * 12 : 84 + (i % 3) * 14;

        const fallback = clampPoint(
          {
            x: expandedPos.x + Math.cos(angle) * radius,
            y: expandedPos.y + Math.sin(angle) * radius,
          },
          CHILD_BOUNDS
        );

        const id = `${expanded.id}-child-${i}`;
        const pos = positions[id] ? clampPoint(positions[id], CHILD_BOUNDS) : fallback;

        const nearRight = pos.x > 260;
        const nearLeft = pos.x < -260;

        const labelSide = nearRight ? -1 : nearLeft ? 1 : pos.x >= expandedPos.x ? 1 : -1;

        return {
          id,
          parentId: expanded.id,
          item,
          x: pos.x,
          y: pos.y,
          labelSide,
          color:
            i % 3 === 0
              ? expanded.color
              : i % 3 === 1
                ? COLOR.executives
                : COLOR.participations,
          icon:
            expanded.id === "participations"
              ? "▧"
              : expanded.id === "shareholders"
                ? "👥"
                : expanded.id === "executives"
                  ? "🧑‍💼"
                  : expanded.id === "alerts"
                    ? "⚠"
                    : "🔎",
        };
      })
    : [];

  return (
    <div className="digital-layout radial-v3">
      <Panel
        title="Ecosistema relazionale dinamico"
        subtitle="Ragnatela interattiva: trascina azienda, nodi e sotto-nodi. Clicca ogni nodo per esploderlo."
      >
        <div className="twin-actions">
          <button className="secondary" onClick={resetLayout}>
            Reset layout grafo
          </button>
          <span>
            Drag & drop attivo su azienda centrale, nodi e sotto-nodi.
          </span>
        </div>

        <div className="twin twin-dark">
          <svg
            ref={svgRef}
            className={draggingId ? "graph-dragging" : ""}
            viewBox={dynamicViewBox}
            role="img"
            aria-label="Company digital twin radiale interattivo"
          >
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="center">
                <stop offset="0" stopColor="#103A6B" />
                <stop offset="1" stopColor="#03111F" />
              </radialGradient>
            </defs>

            {[85, 145, 205, 265].map((r) => (
              <circle key={r} cx={corePos.x} cy={corePos.y} r={r} className="orbit" />
            ))}

            {nodes.map((n) => {
              const pos = positions[n.id] || { x: n.x, y: n.y };
              const isExploded = expandedNode === n.id;

              return (
                <g
                  key={n.id}
                  className={`radial-node draggable-node ${
                    active?.id === n.id ? "selected" : ""
                  } ${isExploded ? "exploded" : ""}`}
                  onPointerDown={(e) => handlePointerDown(e, n)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={(e) => handlePointerUp(e, n)}
                  onPointerCancel={(e) => handlePointerUp(e, n)}
                >
                  <path
                    d={`M${corePos.x} ${corePos.y} C ${
                      corePos.x + (pos.x - corePos.x) * 0.25
                    } ${corePos.y + (pos.y - corePos.y) * 0.45}, ${
                      corePos.x + (pos.x - corePos.x) * 0.68
                    } ${corePos.y + (pos.y - corePos.y) * 0.78}, ${pos.x} ${pos.y}`}
                    stroke={n.color}
                    className={n.id === "alerts" || n.id === "auditors" ? "dash" : ""}
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isExploded ? 52 : 44}
                    fill="#041B32"
                    stroke={n.color}
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isExploded ? 37 : 31}
                    fill="#071A2E"
                    stroke="rgba(255,255,255,.18)"
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 8}
                    textAnchor="middle"
                    fontSize="24"
                    className="no-select"
                  >
                    {n.icon}
                  </text>
                  <text
                    x={pos.x + (pos.x > 20 ? 58 : pos.x < -20 ? -58 : 0)}
                    y={pos.y - 10}
                    textAnchor={pos.x > 20 ? "start" : pos.x < -20 ? "end" : "middle"}
                    className="node-label no-select"
                  >
                    {n.label}
                  </text>
                  <text
                    x={pos.x + (pos.x > 20 ? 58 : pos.x < -20 ? -58 : 0)}
                    y={pos.y + 17}
                    textAnchor={pos.x > 20 ? "start" : pos.x < -20 ? "end" : "middle"}
                    className="node-count no-select"
                  >
                    {n.count}
                  </text>
                </g>
              );
            })}

            {explodedItems.map((child, i) => (
              <g
                key={child.id}
                className="exploded-interest-node draggable-child-node"
                onPointerDown={(e) => handlePointerDown(e, { ...child, kind: "child" })}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => handlePointerUp(e, child)}
                onPointerCancel={(e) => handlePointerUp(e, child)}
              >
                <path
                  d={`M${expandedPos.x} ${expandedPos.y} C ${
                    (expandedPos.x + child.x) / 2
                  } ${expandedPos.y - 42}, ${(expandedPos.x + child.x) / 2} ${
                    child.y + 24
                  }, ${child.x} ${child.y}`}
                  stroke={child.color}
                />
                <circle cx={child.x} cy={child.y} r="24" fill="#061B31" stroke={child.color} />
                <text x={child.x} y={child.y + 7} textAnchor="middle" fontSize="17">
                  {child.icon}
                </text>
                <text
                  x={child.x + child.labelSide * 32}
                  y={child.y - 5}
                  textAnchor={child.labelSide > 0 ? "start" : "end"}
                  className="child-label"
                >
                  {child.item.name || `Elemento ${i + 1}`}
                </text>
                <text
                  x={child.x + child.labelSide * 32}
                  y={child.y + 13}
                  textAnchor={child.labelSide > 0 ? "start" : "end"}
                  className="child-role"
                >
                  {child.item.role || child.item.type || "Relazione rilevata"}
                </text>
              </g>
            ))}

            <g
              className="company-core draggable-company is-draggable"
              filter="url(#glow)"
              onPointerDown={(e) =>
                handlePointerDown(e, { id: "core", x: corePos.x, y: corePos.y })
              }
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => handlePointerUp(e, { id: "core" })}
              onPointerCancel={(e) => handlePointerUp(e, { id: "core" })}
            >
              <circle cx={corePos.x} cy={corePos.y} r="102" fill="url(#center)" stroke="#006BFF" />
              <circle
                cx={corePos.x}
                cy={corePos.y}
                r="84"
                fill="none"
                stroke="#00A3FF"
                opacity=".55"
              />
              <text x={corePos.x} y={corePos.y - 34} textAnchor="middle" fontSize="34">
                🏢
              </text>
              <text x={corePos.x} y={corePos.y - 2} textAnchor="middle" className="core-name">
                {company.name.split(" ").slice(0, 2).join(" ")}
              </text>
              <text x={corePos.x} y={corePos.y + 25} textAnchor="middle" className="core-sub">
                {company.vat}
              </text>
              <text x={corePos.x} y={corePos.y + 51} textAnchor="middle" className="core-status">
                ● Attiva
              </text>
            </g>
          </svg>
        </div>

        <div className="legend horizontal">
          <span><b style={{ background: COLOR.shareholders }} /> Societarie</span>
          <span><b style={{ background: COLOR.executives }} /> Persone</span>
          <span><b style={{ background: COLOR.participations }} /> Partecipazioni</span>
          <span><b style={{ background: COLOR.interests }} /> Interessenze</span>
          <span><b style={{ background: COLOR.alerts }} /> Rischio</span>
        </div>
      </Panel>

      <aside className="right-rail">
        <Panel title="Dettagli entità">
          <NodeDetail node={active} company={company} onOpenReport={onOpenReport} />
        </Panel>

        <Panel title="Sintesi relazioni">
          <DonutChart center={String(totals.reduce((s, x) => s + x.value, 0))} items={totals} />
        </Panel>

        <Panel title="Legenda relazioni">
          <div className="legend vertical">
            <span><b style={{ background: COLOR.shareholders }} /> Relazione proprietaria</span>
            <span><b style={{ background: COLOR.executives }} /> Governance / cariche</span>
            <span><b style={{ background: COLOR.participations }} /> Partecipazioni</span>
            <span><b style={{ background: COLOR.interests }} /> Interessi rilevati</span>
            <span><b style={{ background: COLOR.alerts }} /> Alert / rischio</span>
          </div>
        </Panel>
      </aside>
    </div>
  );
}

function MapView({ company }) {
  const [selectedArea, setSelectedArea] = useState("Lombardia");
  const [expanded, setExpanded] = useState(false);
  const [layer, setLayer] = useState("all");
  const [role, setRole] = useState("CFO");
  const [registryOpen, setRegistryOpen] = useState(true);

  const areas = useMemo(
    () => [
    {
      area: "Lombardia",
      companyName: company.name,
      vat: company.vat,
      sector: company.sector,
      type: "Presidio principale",
      category: "clienti",
      score: 82,
      lat: 45.4642,
      lng: 9.19,
      clients: 34,
      suppliers: 9,
      opportunities: 18,
      overdueValue: 118000,
      exposure: 780000,
      dso: 54,
      esgRisk: 42,
      note: "Area core da presidiare con controllo incassi, clienti strategici e continuità operativa.",
    },
    {
      area: "Veneto",
      companyName: "Veneto Industrial Automation S.p.A.",
      vat: "IT04988230281",
      sector: "Automazione industriale e impianti",
      type: "Supply chain",
      category: "fornitori",
      score: 77,
      lat: 45.4384,
      lng: 12.3271,
      clients: 18,
      suppliers: 21,
      opportunities: 8,
      overdueValue: 62000,
      exposure: 420000,
      dso: 49,
      esgRisk: 51,
      note: "Presidio fornitori strategici, continuità logistica e alternative di approvvigionamento.",
    },
    {
      area: "Emilia-Romagna",
      companyName: "Emilia Food Packaging S.p.A.",
      vat: "IT03844511204",
      sector: "Packaging alimentare",
      type: "Opportunità commerciale",
      category: "opportunita",
      score: 73,
      lat: 44.4949,
      lng: 11.3426,
      clients: 21,
      suppliers: 13,
      opportunities: 26,
      overdueValue: 44000,
      exposure: 360000,
      dso: 57,
      esgRisk: 38,
      note: "Cluster B2B con opportunità commerciali e rischio incassi sotto controllo.",
    },
    {
      area: "Lazio",
      companyName: "Centro Servizi Corporate S.r.l.",
      vat: "IT07833121009",
      sector: "Servizi B2B corporate",
      type: "Monitoraggio credito",
      category: "rischi",
      score: 63,
      lat: 41.9028,
      lng: 12.4964,
      clients: 12,
      suppliers: 6,
      opportunities: 10,
      overdueValue: 91000,
      exposure: 310000,
      dso: 78,
      esgRisk: 58,
      note: "Area da presidiare per concentrazione clienti e aging pagamenti.",
    },
    {
      area: "Campania",
      companyName: "COLONNELLI 2 PUNTOZERO S.R.L.",
      vat: "02113150672",
      sector: "Pelletteria e articoli da viaggio",
      type: "Alert credito",
      category: "insoluti",
      score: 58,
      lat: 40.8518,
      lng: 14.2681,
      clients: 9,
      suppliers: 7,
      opportunities: 6,
      overdueValue: 132000,
      exposure: 290000,
      dso: 96,
      esgRisk: 64,
      note: "Attivare controllo credito, solleciti mirati e verifica blocco nuove esposizioni.",
    },
  ],
    [company.name, company.vat, company.sector]
  );

  const roleViews = useMemo(
    () => ({
      CEO: "Focus su concentrazione portafoglio, crescita selettiva, EBITDA at risk e priorità board-level.",
      CFO: "Focus su esposizione, scaduto, DSO, Cash Flow at Risk e policy di affidamento.",
      "Credit Manager": "Focus su insoluti, aging >90 giorni, blocco ordini e collection graduate.",
      "Direttore Commerciale": "Focus su opportunità, clienti premium, sviluppo export e crescita controllata.",
    }),
    []
  );

  const filteredAreas = useMemo(
    () =>
      areas.filter(
        (a) => layer === "all" || a.category === layer || (layer === "esg" && a.esgRisk > 48)
      ),
    [areas, layer]
  );

  const selected = useMemo(
    () => areas.find((a) => a.area === selectedArea) || areas[0],
    [areas, selectedArea]
  );

  const markerColor = (category) =>
    ({
      clienti: "#35D06F",
      fornitori: "#9B5CFF",
      rischi: "#FF8A00",
      insoluti: "#FF3B30",
      esg: "#00A3FF",
      opportunita: "#F4B000",
    })[category] || "#006BFF";

  const heatColor = (a) =>
    a.overdueValue > 100000 || a.dso > 85
      ? "#FF3B30"
      : a.overdueValue > 55000 || a.dso > 68
        ? "#FF8A00"
        : "#00A3FF";

  const euro = (v) =>
    new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(v);

  const totals = useMemo(
    () => ({
      clienti: filteredAreas.reduce((s, a) => s + a.clients, 0),
      fornitori: filteredAreas.reduce((s, a) => s + a.suppliers, 0),
      scaduto: filteredAreas.reduce((s, a) => s + a.overdueValue, 0),
      esposizione: filteredAreas.reduce((s, a) => s + a.exposure, 0),
    }),
    [filteredAreas]
  );

  const layerButtons = useMemo(
    () => [
    ["all", "Tutti"],
    ["clienti", "Clienti"],
    ["fornitori", "Fornitori"],
    ["rischi", "Rischi"],
    ["insoluti", "Insoluti"],
    ["opportunita", "Opportunità"],
    ["esg", "ESG"],
  ],
    []
  );

  const MapCanvas = ({ large = false }) => (
    <div className={`leaflet-enterprise-shell v50 ${large ? "large" : ""}`}>
      <MapContainer
        center={[44.8, 10.9]}
        zoom={large ? 6 : 5}
        minZoom={3}
        maxZoom={10}
        scrollWheelZoom
        zoomControl={false}
        className="leaflet-enterprise-map"
      >
        <ZoomControl position="topright" />
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Enterprise light map">
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="OpenStreetMap standard">
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>
        </LayersControl>

        {(layer === "all" || layer === "rischi" || layer === "insoluti" || layer === "esg") &&
          filteredAreas.map((a) => (
            <CircleMarker
              key={`heat-${a.area}`}
              center={[a.lat, a.lng]}
              radius={Math.max(22, Math.min(52, a.overdueValue / 3500))}
              pathOptions={{
                color: heatColor(a),
                weight: 1,
                fillColor: heatColor(a),
                fillOpacity: 0.16,
                opacity: 0.28,
              }}
            />
          ))}

        {filteredAreas.map((a) => (
          <CircleMarker
            key={a.area}
            center={[a.lat, a.lng]}
            radius={selectedArea === a.area ? 14 : 11}
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: markerColor(a.category),
              fillOpacity: 0.97,
            }}
            eventHandlers={{
              click: () => {
                setSelectedArea(a.area);
                setRegistryOpen(true);
              },
            }}
          >
            <Tooltip
              direction="top"
              offset={[0, -12]}
              permanent={false}
              sticky
              className="inteliora-map-tooltip v50-company-tooltip"
            >
              <div className="map-company-card-mini">
                <b>{a.companyName}</b>
                <span>{a.sector}</span>
                <span>{a.area} · {a.vat}</span>
                <span>Score {a.score}/100 · Scaduto {euro(a.overdueValue)}</span>
              </div>
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>

      <div className="geo-risk-legend leaflet-legend v50-legend">
        <span><b className="low" />Clienti</span>
        <span><b className="medium" />Fornitori</span>
        <span><b className="high" />Rischio credito</span>
        <span><b className="very-high" />Insoluti</span>
        <span><b className="nd" />ESG</span>
      </div>
    </div>
  );

  return (
    <div className="twin-view v50-map-view">
      <div className="grid two map-executive-grid">
        <Panel
          title="Geographic Intelligence Map™"
          subtitle="Mappa OpenStreetMap con layer, marker territoriali e heatmap rischio/scaduto."
        >
          <div className="europe-map-toolbar geo-toolbar v50-toolbar">
            <button onClick={() => setExpanded(true)}>⛶ Ingrandisci mappa</button>
            <span>Area selezionata: <b>{selected.area}</b></span>
          </div>

          <div className="map-layer-switcher">
            {layerButtons.map(([id, label]) => (
              <button
                key={id}
                className={layer === id ? "active" : ""}
                onClick={() => setLayer(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <MapCanvas />
        </Panel>

        <Panel
          title="Decision Cockpit geografico"
          subtitle="Filtro per CEO, CFO, Credit Manager e Direzione Commerciale"
        >
          <div className="role-switcher">
            {Object.keys(roleViews).map((r) => (
              <button key={r} className={role === r ? "active" : ""} onClick={() => setRole(r)}>
                {r}
              </button>
            ))}
          </div>

          <div className="geo-kpi-strip">
            <div><b>{totals.clienti}</b><span>Clienti</span></div>
            <div><b>{totals.fornitori}</b><span>Fornitori</span></div>
            <div><b>{euro(totals.scaduto)}</b><span>Scaduto</span></div>
            <div><b>{euro(totals.esposizione)}</b><span>Esposizione</span></div>
          </div>

          <div className="decision-callout strong">
            <strong>Vista {role}</strong>
            <span>{roleViews[role]}</span>
          </div>

          {registryOpen && (
            <div className="map-company-registry">
              <div>
                <span>Anagrafica azienda</span>
                <button onClick={() => setRegistryOpen(false)}>×</button>
              </div>

              <h3>{selected.companyName}</h3>
              <p>{selected.sector}</p>

              <dl>
                <dt>Area</dt><dd>{selected.area}</dd>
                <dt>P.IVA</dt><dd>{selected.vat}</dd>
                <dt>Tipologia</dt><dd>{selected.type}</dd>
                <dt>Score territoriale</dt><dd>{selected.score}/100</dd>
                <dt>Scaduto area</dt><dd>{euro(selected.overdueValue)}</dd>
                <dt>Esposizione area</dt><dd>{euro(selected.exposure)}</dd>
                <dt>DSO</dt><dd>{selected.dso} giorni</dd>
              </dl>

              <button
                className="primary"
                onClick={() =>
                  printCompanyReport({
                    ...company,
                    name: selected.companyName,
                    sector: selected.sector,
                    vat: selected.vat,
                  })
                }
              >
                Apri anagrafica / dossier azienda
              </button>
            </div>
          )}

          <div className="opportunity-list executive-list v50-zone-list">
            {filteredAreas
              .slice()
              .sort((a, b) => b.overdueValue - a.overdueValue)
              .map((r) => (
                <div
                  key={r.area}
                  className={selectedArea === r.area ? "selected-zone" : ""}
                  onClick={() => {
                    setSelectedArea(r.area);
                    setRegistryOpen(true);
                  }}
                >
                  <strong>{r.area}</strong>
                  <Badge
                    tone={
                      r.score > 75
                        ? "green"
                        : r.score > 65
                          ? "blue"
                          : r.score > 58
                            ? "orange"
                            : "red"
                    }
                  >
                    {r.type}
                  </Badge>
                  <p>{r.note}</p>
                  <i><em style={{ width: `${r.score}%` }} /></i>
                  <small>
                    Scaduto {euro(r.overdueValue)} · DSO {r.dso} gg · Opportunità{" "}
                    {r.opportunities}
                  </small>
                </div>
              ))}
          </div>
        </Panel>
      </div>

      <PaymentAgingPanel company={company} />

      {expanded && (
        <div className="geo-map-modal" onClick={() => setExpanded(false)}>
          <div className="geo-map-modal-inner leaflet-modal" onClick={(e) => e.stopPropagation()}>
            <button className="geo-map-close" onClick={() => setExpanded(false)}>
              ×
            </button>
            <h2>Geographic Intelligence Map™</h2>
            <p>
              Vista espansa con mappa reale OpenStreetMap, zoom, pan, layer territoriali,
              marker e heatmap rischio/scaduto.
            </p>
            <div className="map-layer-switcher modal-switcher">
              {layerButtons.map(([id, label]) => (
                <button
                  key={id}
                  className={layer === id ? "active" : ""}
                  onClick={() => setLayer(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <MapCanvas large />
          </div>
        </div>
      )}
    </div>
  );
}

function HierarchyView({ company, nodes }) {
  const shareholders = nodes.find((n) => n.id === "shareholders")?.items || [];
  const directors = nodes.find((n) => n.id === "executives")?.items || [];
  const interests = nodes.find((n) => n.id === "interests")?.items || [];
  const participations = nodes.find((n) => n.id === "participations")?.items || [];

  return (
    <div className="grid two twin-view">
      <Panel title="Vista Gerarchica" subtitle="Assetto proprietario, governance e interessenze societarie">
        <div className="org-tree">
          <div className="org-node root">
            <b>{company.name}</b>
            <span>{company.sector}</span>
          </div>

          <div className="org-branches">
            <div className="org-col">
              <h4>Soci / Proprietà</h4>
              {(shareholders.length
                ? shareholders
                : [{ name: "Assetto proprietario demo", role: "Socio rilevante" }]
              ).slice(0, 4).map((x, i) => (
                <div className="org-node" key={i}>
                  {x.name}
                  <span>{x.role || "Partecipazione"}</span>
                </div>
              ))}
            </div>

            <div className="org-col">
              <h4>Governance</h4>
              {(directors.length
                ? directors
                : [{ name: "Organo amministrativo", role: "Management" }]
              ).slice(0, 4).map((x, i) => (
                <div className="org-node" key={i}>
                  {x.name}
                  <span>{x.role || "Ruolo societario"}</span>
                </div>
              ))}
            </div>

            <div className="org-col">
              <h4>Interessenze</h4>
              {(interests.length ? interests : participations).slice(0, 4).map((x, i) => (
                <div className="org-node" key={i}>
                  {x.name}
                  <span>{x.role || "Connessione rilevata"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Lettura manageriale">
        <ul className="decision-list">
          <li>Verificare se la governance è concentrata su poche figure chiave.</li>
          <li>Identificare dipendenze da holding, soci industriali o gruppi economici impliciti.</li>
          <li>Creare una watchlist su cambi cariche, deleghe e assetti.</li>
          <li>Usare la gerarchia per decisioni CFO, risk e credit management.</li>
        </ul>

        <div className="decision-callout">
          <strong>Output per Credit Manager</strong>
          <span>
            La struttura evidenzia chi controlla, chi gestisce e quali interessenze possono
            modificare il profilo di rischio.
          </span>
        </div>
      </Panel>
    </div>
  );
}

function TimelineView({ company }) {
  const events = useMemo(
    () => [
    {
      date: "T-90 giorni",
      title: "Aggiornamento score aziendale",
      impact: "Verificare coerenza tra trend economico e rischio commerciale.",
      tone: "blue",
    },
    {
      date: "T-60 giorni",
      title: "Controllo working capital",
      impact: `Liquidità osservata: ${compactMoney(company.cash || 0)}. Monitorare incassi e pagamenti.`,
      tone: "orange",
    },
    {
      date: "T-30 giorni",
      title: "Analisi relazioni societarie",
      impact: "Possibili interessenze e connessioni indirette da presidiare.",
      tone: "purple",
    },
    {
      date: "Oggi",
      title: "Early Warning Radar",
      impact:
        company.risk > 65
          ? "Priorità alta: attivare controllo reputazionale e legale."
          : "Priorità media: monitoraggio ordinario con alert automatici.",
      tone: company.risk > 65 ? "red" : "green",
    },
    {
      date: "Prossimi 30 giorni",
      title: "Piano decisionale",
      impact: "Aggiornare report direzionale e assegnare owner per commerciale, risk, ESG e procurement.",
      tone: "blue",
    },
  ],
    [company.cash, company.risk]
  );

  return (
    <div className="grid two twin-view">
      <Panel title="Timeline Eventi" subtitle="Sequenza decisionale degli eventi rilevanti">
        <div className="executive-timeline">
          {events.map((e, i) => (
            <div className={`time-item ${e.tone}`} key={i}>
              <b>{e.date}</b>
              <strong>{e.title}</strong>
              <span>{e.impact}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Priorità conseguenti">
        <ul className="decision-list">
          <li>Aggiornare il fascicolo aziendale prima di decisioni commerciali o creditizie.</li>
          <li>Collegare ogni evento a un owner operativo.</li>
          <li>Separare eventi informativi da eventi che modificano rischio o continuità operativa.</li>
          <li>Generare un board memo sintetico con azioni e scadenze.</li>
        </ul>
      </Panel>
    </div>
  );
}

function RiskView({ company, nodes }) {
  const concentration = Math.min(92, Math.max(38, Math.round((company.risk || 50) + 12)));
  const networkRisk = Math.min(
    88,
    Math.max(34, Math.round((nodes.find((n) => n.id === "interests")?.count || 3) * 12 + (company.risk || 50) * 0.35))
  );
  const governanceRisk = Math.min(82, Math.max(30, 100 - (company.score || 55)));
  const reputationRisk = company.risk > 65 ? 76 : 44;

  const rows = useMemo(
    () => [
    {
      area: "Concentrazione societaria",
      score: concentration,
      action: "Mappare soci ricorrenti, amministratori comuni e gruppi economici impliciti.",
    },
    {
      area: "Interessenze critiche",
      score: networkRisk,
      action: "Verificare relazioni incrociate, cariche comuni e potenziali rischi reputazionali.",
    },
    {
      area: "Governance",
      score: governanceRisk,
      action: "Monitorare assetti, cariche e deleghe operative.",
    },
    {
      area: "Reputazione e legal",
      score: reputationRisk,
      action: "Attivare controllo eventi negativi e segnali reputazionali.",
    },
  ],
    [concentration, networkRisk, governanceRisk, reputationRisk]
  );

  return (
    <div className="grid two twin-view">
      <Panel title="Analisi di Rischio Decisionale" subtitle="Rischi per CEO, CFO e Credit Manager">
        <div className="risk-board">
          {rows.map((r, i) => (
            <div key={i}>
              <div>
                <strong>{r.area}</strong>
                <Badge tone={r.score > 70 ? "red" : r.score > 55 ? "orange" : "green"}>
                  {r.score}/100
                </Badge>
              </div>
              <i><em style={{ width: `${r.score}%` }} /></i>
              <p>{r.action}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Risk Intelligence Output">
        <div className="gauge-grid">
          <GaugeChart value={company.risk || 50} label="Risk Score" />
          <GaugeChart value={company.score || 55} label="Score Azienda" />
          <GaugeChart value={100 - (company.risk || 50)} label="Stabilità" />
        </div>

        <div className="decision-callout">
          <strong>Decisione consigliata</strong>
          <span>
            {company.risk > 65
              ? "Richiedere approfondimento prima di nuove esposizioni commerciali o creditizie."
              : "Profilo gestibile: mantenere monitoraggio automatico su governance, interessenze ed eventi negativi."}
          </span>
        </div>

        <ul className="decision-list">
          <li>Impostare soglie di alert automatico su score e pagamenti.</li>
          <li>Collegare governance, ownership e network societario in un’unica watchlist.</li>
          <li>Preparare report direzionale board-level.</li>
        </ul>
      </Panel>
    </div>
  );
}

export default function DigitalTwin({ company, setPage }) {
  const activeCompany = useMemo(() => normalizeCompany(company), [company]);

  const [focus, setFocus] = useState(null);
  const [activeView, setActiveView] = useState("relations");
  const [showReport, setShowReport] = useState(false);
  const [portfolioCustomer, setPortfolioCustomer] = useState(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("inteliora-selected-portfolio-customer");
      const parsed = raw ? JSON.parse(raw) : null;
      setPortfolioCustomer(parsed);
      if (parsed) setActiveView("creditfile");
    } catch (_) {
      setPortfolioCustomer(null);
    }
  }, [activeCompany?.id]);

  const nodes = useMemo(() => relationNodes(activeCompany), [activeCompany]);
  const active = focus || nodes[0];

  const totals = useMemo(() => {
    const getCount = (id) => nodes.find((n) => n.id === id)?.count || 0;

    return [
      { label: "Soci", value: getCount("shareholders") },
      { label: "Amministratori", value: getCount("executives") },
      { label: "Holding", value: getCount("group") },
      { label: "Partecipazioni", value: getCount("participations") },
      { label: "Interessenze", value: getCount("interests") },
      { label: "Sedi", value: getCount("branches") },
      { label: "Alert", value: getCount("alerts") },
    ].filter((x) => x.value > 0);
  }, [nodes]);

  return (
    <EnterpriseModuleLayout
      title="Company Digital Twin"
      subtitle="Digital twin enterprise per relazioni societarie, governance, mappa geografica, rischio e decision support."
      company={activeCompany}
      contentClassName="digital-twin-page enterprise-digital-twin"
      toolbarRight={
        <div className="enterprise-module-actions">
          <button type="button" onClick={() => printCompanyReport(activeCompany)}>
            Export dossier
          </button>
          <button type="button" onClick={() => setShowReport(true)}>
            Report originale
          </button>
        </div>
      }
    >
      {portfolioCustomer && (
        <div className="portfolio-context-banner">
          <div>
            <span>Cliente selezionato da Portfolio Executive</span>
            <strong>{portfolioCustomer.name}</strong>
            <p>
              P.IVA {portfolioCustomer.vat} · {portfolioCustomer.segment} · Stato{" "}
              {portfolioCustomer.state} · Esposizione{" "}
              {compactMoney(portfolioCustomer.exposure)} · DSO {portfolioCustomer.dso} gg
            </p>
          </div>

          <div className="portfolio-context-actions">
            <button onClick={() => setPage?.("customercredit")}>Customer Credit</button>
            <button onClick={() => setPage?.("creditpolicy")}>Credit Policy</button>
            <button onClick={() => setPage?.("collection")}>Collection</button>
          </div>
        </div>
      )}

      <div className="enterprise-module-tabs twin-tabs">
        <button
          type="button"
          className={activeView === "creditfile" ? "active" : ""}
          onClick={() => setActiveView("creditfile")}
        >
          Credito Cliente
        </button>

        {VIEWS.map((view) => (
          <button
            key={view.id}
            type="button"
            className={activeView === view.id ? "active" : ""}
            onClick={() => setActiveView(view.id)}
          >
            {view.label}
          </button>
        ))}
      </div>

      {activeView === "creditfile" && (
        <CustomerCreditFile customer={portfolioCustomer} company={activeCompany} setPage={setPage} />
      )}

      {activeView === "relations" && (
        <RelationsView
          company={activeCompany}
          nodes={nodes}
          active={active}
          setFocus={setFocus}
          onOpenReport={() => setShowReport(true)}
          totals={totals}
        />
      )}

      {activeView === "map" && <MapView company={activeCompany} />}
      {activeView === "hierarchy" && <HierarchyView company={activeCompany} nodes={nodes} />}
      {activeView === "timeline" && <TimelineView company={activeCompany} />}
      {activeView === "risk" && <RiskView company={activeCompany} nodes={nodes} />}

      {showReport && (
        <ReportIntelligenceModal
          open={showReport}
          onClose={() => setShowReport(false)}
          company={activeCompany}
        />
      )}
    </EnterpriseModuleLayout>
  );
}