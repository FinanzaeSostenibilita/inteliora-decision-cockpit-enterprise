import { useMemo, useState } from "react";
import Panel from "../components/ui/Panel";
import KpiCard from "../components/ui/KpiCard";
import Badge from "../components/ui/Badge";
import DataTable from "../components/ui/DataTable";
import LineChart from "../components/charts/LineChart";
import { compactMoney } from "../utils/format";
import { getAiAdvisorData } from "../data/useEnterpriseData";
import EnterpriseModuleLayout from "../components/layout/EnterpriseModuleLayout";

const aiTabs = [
  { id: "new", label: "Nuova Analisi" },
  { id: "company", label: "Analizza Azienda" },
  { id: "compare", label: "Confronta Aziende" },
  { id: "emerging", label: "Rischi Emergenti" },
  { id: "reports", label: "Report Automatici" },
];

const promptLibrary = [
  {
    id: "early",
    label: "Early Warning Radar",
    prompt:
      "Analizza il portafoglio e identifica i clienti con rischio crescente, scaduto rilevante e peggioramento score.",
  },
  {
    id: "cash",
    label: "Cash Flow Predictor",
    prompt:
      "Prevedi gli incassi dei prossimi 90 giorni e segnala gli impatti su cash flow e DSO.",
  },
  {
    id: "churn",
    label: "Churn Predictor",
    prompt:
      "Individua i clienti con maggiore probabilità di churn e suggerisci azioni commerciali.",
  },
  {
    id: "policy",
    label: "Credit Policy What If",
    prompt:
      "Simula aumento fido e riduzione termini di pagamento sui clienti a rischio medio.",
  },
  {
    id: "board",
    label: "Board Report",
    prompt: "Genera un report direzionale sintetico per CFO e Credit Manager.",
  },
];

const techStack = [
  {
    name: "AI Credit Copilot",
    value:
      "Prompt guidati, risposta operativa e piano d’azione calcolato sul dataset clienti",
    tone: "blue",
  },
  {
    name: "Predictive Risk Engine",
    value:
      "Early warning, probability of deterioration, churn e cash-flow forecast",
    tone: "orange",
  },
  {
    name: "Data Quality & Confidence",
    value:
      "Completezza fonti, coerenza dati, audit confidence e explainability",
    tone: "green",
  },
  {
    name: "Decision Workflow Agent",
    value:
      "Task, documenti, verbali, approvazioni e follow-up automatici",
    tone: "purple",
  },
  {
    name: "RAG Enterprise Ready",
    value:
      "Predisposto per retrieval su documenti, CRM, ERP e provider esterni via backend sicuro",
    tone: "cyan",
  },
];

const money = (v) => compactMoney(Number(v || 0));
const n = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
const companyName = (c) => c?.name || c?.companyName || "Azienda demo";
const riskValue = (c) => n(c?.risk, Math.max(20, 100 - n(c?.score, 60)));
const scoreValue = (c) => n(c?.score, Math.max(20, 100 - riskValue(c)));
const exposureValue = (c) =>
  n(c?.exposure, n(c?.creditLimit, n(c?.revenue, 0) * 0.035) * 0.7);
const overdueValue = (c) =>
  n(c?.overdue, exposureValue(c) * (riskValue(c) / 100) * 0.08);
const dsoValue = (c) => n(c?.dso, 35 + riskValue(c) * 0.65);
const expectedLossValue = (c) =>
  n(c?.expectedLoss, exposureValue(c) * (riskValue(c) / 100) * 0.06);

const hasNegativeEvents = (c) =>
  Boolean(
    c?.negativeEvents ||
      c?.protests ||
      c?.alert ||
      c?.alerts?.length ||
      c?.state === "Bloccato"
  );

function riskTone(v) {
  if (v >= 70) return "red";
  if (v >= 55) return "orange";
  return "green";
}

function statusLabel(c) {
  const risk = riskValue(c);
  if (c?.state === "Bloccato" || risk >= 72) return "Critico";
  if (c?.state === "Sospeso" || risk >= 55) return "Monitorare";
  return "Regolare";
}

function confidenceFromData(c) {
  const quality = [
    c?.score,
    c?.risk,
    c?.revenue,
    c?.creditLimit,
    c?.region,
    c?.segment || c?.sector,
    c?.rating,
  ].filter(Boolean).length;

  const base = 82 + quality * 2 - (hasNegativeEvents(c) ? 3 : 0);
  return Math.max(78, Math.min(98, Math.round(base)));
}

function getEarlyWarningCompanies(companies) {
  return [...companies]
    .map((c) => ({
      ...c,
      aiPriority:
        riskValue(c) * 1.15 +
        overdueValue(c) / 18000 +
        dsoValue(c) / 2 -
        scoreValue(c) * 0.35 +
        (hasNegativeEvents(c) ? 12 : 0),
    }))
    .sort((a, b) => b.aiPriority - a.aiPriority)
    .slice(0, 8);
}

function getChurnCompanies(companies) {
  return [...companies]
    .map((c) => ({
      ...c,
      churnProbability: Math.min(
        94,
        Math.max(
          8,
          n(
            c.churn,
            riskValue(c) * 0.62 +
              dsoValue(c) * 0.18 +
              overdueValue(c) / 25000
          )
        )
      ),
    }))
    .sort((a, b) => b.churnProbability - a.churnProbability)
    .slice(0, 8);
}

function getCashStressCompanies(companies) {
  return [...companies]
    .map((c) => ({
      ...c,
      cashPressure:
        overdueValue(c) + exposureValue(c) * (dsoValue(c) / 365) * 0.22,
    }))
    .sort((a, b) => b.cashPressure - a.cashPressure)
    .slice(0, 8);
}

function datasetSummary(companies) {
  const totalExposure = companies.reduce((s, c) => s + exposureValue(c), 0);
  const totalOverdue = companies.reduce((s, c) => s + overdueValue(c), 0);
  const totalExpectedLoss = companies.reduce((s, c) => s + expectedLossValue(c), 0);
  const critical = companies.filter(
    (c) => riskValue(c) >= 70 || c.state === "Bloccato"
  );
  const watch = companies.filter(
    (c) => riskValue(c) >= 55 || scoreValue(c) < 60 || overdueValue(c) > 50000
  );
  const avgScore = Math.round(
    companies.reduce((s, c) => s + scoreValue(c), 0) / Math.max(1, companies.length)
  );
  const avgDso = Math.round(
    companies.reduce((s, c) => s + dsoValue(c), 0) / Math.max(1, companies.length)
  );

  return {
    totalExposure,
    totalOverdue,
    totalExpectedLoss,
    critical,
    watch,
    avgScore,
    avgDso,
  };
}

function exportText(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
}

function printableReport(title, company, rows, portfolio) {
  const htmlRows = rows
    .map(
      (r) =>
        `<tr><td>${r.azienda || r.area || r.item || r.report || ""}</td><td>${
          r.score || r.value || r.kpi || r.content || ""
        }</td><td>${
          r.rischio || r.scaduto || r.delta || r.frequency || ""
        }</td><td>${r.azione || r.action || r.nextStep || r.owner || ""}</td></tr>`
    )
    .join("");

  const win = window.open("", "_blank");
  if (!win) return;

  win.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body{font-family:Segoe UI,Arial,sans-serif;padding:32px;color:#061b4d}
          h1{color:#006BFF}
          .box{background:#f4f8ff;border:1px solid #d9e6f7;border-radius:14px;padding:14px;margin:12px 0}
          table{width:100%;border-collapse:collapse;margin-top:20px}
          td,th{border:1px solid #d9e6f7;padding:10px;text-align:left}
          th{background:#edf5ff}
        </style>
      </head>
      <body>
        <h1>Inteliora® AI Credit Advisor</h1>
        <div class="box">
          <b>${title}</b><br/>
          Azienda focus: ${companyName(company)}<br/>
          Portafoglio analizzato: ${portfolio.length} anagrafiche<br/>
          Confidence demo: ${confidenceFromData(company)}%<br/>
          Nota: decisione finale demandata al Credit Manager.
        </div>
        <table>
          <thead>
            <tr><th>Elemento</th><th>Valore</th><th>Segnale</th><th>Azione</th></tr>
          </thead>
          <tbody>${htmlRows}</tbody>
        </table>
        <script>setTimeout(()=>window.print(),500)</script>
      </body>
    </html>
  `);

  win.document.close();
}

function responseFor(mode, company, companies, scenario, query = "") {
  const summary = datasetSummary(companies);
  const early = getEarlyWarningCompanies(companies);
  const churn = getChurnCompanies(companies);
  const cash = getCashStressCompanies(companies);
  const selected = companyName(company);
  const conf = confidenceFromData(company);

  if (mode === "early") {
    return `Early Warning Radar completato su ${
      companies.length
    } anagrafiche. Clienti prioritari: ${early
      .slice(0, 5)
      .map((c) => companyName(c))
      .join(", ")}. Scaduto aggregato rilevato: ${money(
      summary.totalOverdue
    )}. Azione consigliata: watchlist rafforzata, revisione fidi e richiesta documenti sui profili con rischio >70/100. Confidence ${conf}%.`;
  }

  if (mode === "cash") {
    const incasso90 = Math.max(
      0,
      summary.totalExposure * (0.34 + scenario.incassi / 300) -
        summary.totalOverdue * 0.4
    );

    return `Cash Flow Predictor aggiornato. Incassi attesi 90 giorni: ${money(
      incasso90
    )}. DSO medio portafoglio: ${
      summary.avgDso
    } giorni. Maggiore pressione di cassa su: ${cash
      .slice(0, 4)
      .map((c) => companyName(c))
      .join(", ")}. Scenario ${scenario.stress}, incassi ${
      scenario.incassi > 0 ? "+" : ""
    }${scenario.incassi}%.`;
  }

  if (mode === "churn") {
    return `Churn Predictor completato. Clienti con maggiore probabilità di perdita relazione: ${churn
      .slice(0, 5)
      .map((c) => `${companyName(c)} (${Math.round(c.churnProbability)}%)`)
      .join(
        ", "
      )}. Azione: retention commerciale, revisione condizioni, contatto CFO e proposta cross-selling sui clienti con score >65.`;
  }

  if (mode === "policy") {
    const newExposure = exposureValue(company) * (1 + scenario.fido / 100);
    const adjustedRisk = Math.min(
      98,
      Math.max(
        5,
        riskValue(company) +
          scenario.fido * 0.18 -
          scenario.incassi * 0.08 +
          (scenario.stress === "stress" ? 8 : scenario.stress === "growth" ? -5 : 0)
      )
    );

    const decision =
      adjustedRisk >= 70
        ? "semaforo rosso: bloccare nuove esposizioni o richiedere garanzie"
        : adjustedRisk >= 55
          ? "semaforo giallo: approfondire con documenti e soglia temporanea"
          : "semaforo verde: mantenere o sviluppare fido controllato";

    return `Credit Policy What If su ${selected}: fido ${
      scenario.fido > 0 ? "+" : ""
    }${scenario.fido}%, esposizione simulata ${money(
      newExposure
    )}, rischio simulato ${Math.round(
      adjustedRisk
    )}/100. Decisione proposta: ${decision}. Confidence ${conf}%.`;
  }

  if (mode === "board") {
    return `Board Report generato sul dataset completo: ${
      companies.length
    } clienti, esposizione ${money(summary.totalExposure)}, scaduto ${money(
      summary.totalOverdue
    )}, expected loss ${money(summary.totalExpectedLoss)}, ${
      summary.critical.length
    } clienti critici e ${
      summary.watch.length
    } clienti in watchlist potenziale. Priorità: riduzione affidamenti critici, collection sui ritardi e sviluppo dei clienti low-risk/high-value.`;
  }

  if (mode === "compare") {
    const best = [...companies].sort((a, b) => scoreValue(b) - scoreValue(a))[0];

    return `Confronto dinamico: ${selected} confrontata con benchmark migliore ${companyName(
      best
    )}. Differenziale score ${
      scoreValue(company) - scoreValue(best)
    } punti, rischio ${Math.round(riskValue(company))}/100 vs ${Math.round(
      riskValue(best)
    )}/100. La tabella evidenzia azioni di sviluppo o mitigazione.`;
  }

  if (mode === "rag") {
    return `RAG Enterprise demo: risposta predisposta per fonti documentali, CRM, ERP e provider esterni. Query: “${
      query || "analisi credito"
    }”. Fonti simulate: dataset clienti, report provider, aging, credit policy, scheda credito. Confidence ${conf}%. In produzione il retrieval avverrebbe via backend sicuro con OpenAI Responses API.`;
  }

  return `Analisi AI completata su ${selected}. Score ${scoreValue(
    company
  )}/100, rischio ${Math.round(riskValue(company))}/100, esposizione ${money(
    exposureValue(company)
  )}, scaduto ${money(overdueValue(company))}, DSO ${Math.round(
    dsoValue(company)
  )} giorni. Azione: ${
    riskValue(company) >= 60
      ? "richiedere documenti, attivare watchlist e rivedere fido"
      : "mantenere monitoraggio e valutare sviluppo controllato"
  }. Confidence ${conf}%.`;
}

function rowsFor(mode, company, companies, scenario) {
  if (mode === "early") {
    return getEarlyWarningCompanies(companies).map((c) => ({
      id: c.id,
      azienda: companyName(c),
      score: `${scoreValue(c)}/100`,
      rischio: `${Math.round(riskValue(c))}/100`,
      esposizione: money(exposureValue(c)),
      scaduto: money(overdueValue(c)),
      dso: `${Math.round(dsoValue(c))} gg`,
      azione:
        riskValue(c) >= 70
          ? "Blocca / garanzie / documenti"
          : "Monitoraggio rafforzato",
    }));
  }

  if (mode === "cash") {
    return getCashStressCompanies(companies).map((c) => ({
      id: c.id,
      item: companyName(c),
      kpi: `DSO ${Math.round(dsoValue(c))} gg`,
      delta: `Scaduto ${money(overdueValue(c))}`,
      nextStep: "Aggiorna aging, sollecito e forecast incassi",
    }));
  }

  if (mode === "churn") {
    return getChurnCompanies(companies).map((c) => ({
      id: c.id,
      item: companyName(c),
      kpi: `${Math.round(c.churnProbability)}% churn`,
      delta: `Rischio ${Math.round(riskValue(c))}/100`,
      nextStep:
        c.churnProbability > 65
          ? "Visita commerciale + retention plan"
          : "Monitoraggio relazione",
    }));
  }

  if (mode === "policy") {
    const adjustedRisk = Math.min(
      98,
      Math.max(
        5,
        riskValue(company) +
          scenario.fido * 0.18 -
          scenario.incassi * 0.08 +
          (scenario.stress === "stress" ? 8 : scenario.stress === "growth" ? -5 : 0)
      )
    );

    return [
      {
        area: "Fido simulato",
        value: `${scenario.fido > 0 ? "+" : ""}${scenario.fido}%`,
        insight: `Nuova esposizione ${money(
          exposureValue(company) * (1 + scenario.fido / 100)
        )}`,
        action: adjustedRisk >= 70 ? "Bloccare incremento" : "Valutare approvazione controllata",
      },
      {
        area: "Rischio simulato",
        value: `${Math.round(adjustedRisk)}/100`,
        insight:
          scenario.stress === "stress"
            ? "Scenario stress applicato"
            : "Scenario operativo ordinario",
        action: adjustedRisk >= 55 ? "Approfondimento Credit Manager" : "Semaforo verde",
      },
      {
        area: "Documenti",
        value: riskValue(company) >= 60 ? "Richiesti" : "Non critici",
        insight: "CR, bilancino, aging e business plan",
        action: "Apri workflow documentale",
      },
      {
        area: "Decisione",
        value: adjustedRisk >= 70 ? "Rosso" : adjustedRisk >= 55 ? "Giallo" : "Verde",
        insight: "Credit policy dinamica",
        action: "Genera verbale decisionale",
      },
    ];
  }

  if (mode === "board") {
    const summary = datasetSummary(companies);

    return [
      {
        report: "Executive summary",
        content: `${companies.length} clienti analizzati`,
        frequency: "Mensile",
        owner: "CFO / Credit Manager",
      },
      {
        report: "Esposizione totale",
        content: money(summary.totalExposure),
        frequency: "Settimanale",
        owner: "Credit Office",
      },
      {
        report: "Scaduto totale",
        content: money(summary.totalOverdue),
        frequency: "Giornaliera",
        owner: "Collection",
      },
      {
        report: "Clienti critici",
        content: `${summary.critical.length}`,
        frequency: "Continuo",
        owner: "Risk Manager",
      },
      {
        report: "Expected loss",
        content: money(summary.totalExpectedLoss),
        frequency: "Mensile",
        owner: "CFO",
      },
    ];
  }

  if (mode === "compare") {
    const peer =
      [...companies]
        .filter((c) => c.id !== company.id)
        .sort(
          (a, b) =>
            Math.abs(scoreValue(a) - scoreValue(company)) -
            Math.abs(scoreValue(b) - scoreValue(company))
        )[0] || companies[0];

    return [company, peer].map((c) => ({
      id: c.id,
      azienda: companyName(c),
      score: `${scoreValue(c)}/100`,
      rischio: `${Math.round(riskValue(c))}/100`,
      esposizione: money(exposureValue(c)),
      scaduto: money(overdueValue(c)),
      dso: `${Math.round(dsoValue(c))} gg`,
      azione: riskValue(c) >= 60 ? "Mitigazione rischio" : "Sviluppo controllato",
    }));
  }

  if (mode === "company") {
    return [
      {
        area: "Scorecard 360",
        value: `${scoreValue(company)}/100`,
        insight: "Rating operativo, benchmark e affidabilità",
        action: scoreValue(company) >= 70 ? "Sviluppare relazione" : "Approfondire istruttoria",
      },
      {
        area: "Rischio credito",
        value: `${Math.round(riskValue(company))}/100`,
        insight: "Probabilità deterioramento e segnali early warning",
        action: riskValue(company) >= 60 ? "Attivare monitoraggio" : "Mantenere policy",
      },
      {
        area: "Cash flow",
        value: money((company.revenue || 0) * 0.08),
        insight: "Stima incassi e capitale circolante",
        action: "Aggiornare aging e forecast",
      },
      {
        area: "Documenti",
        value: riskValue(company) >= 60 ? "3 mancanti" : "Completi",
        insight: "Bilancino, CR, aging, business plan",
        action: riskValue(company) >= 60 ? "Richiedi documenti" : "Archivia fascicolo",
      },
    ];
  }

  return getEarlyWarningCompanies(companies).map((c) => ({
    id: c.id,
    azienda: companyName(c),
    score: `${scoreValue(c)}/100`,
    rischio: `${Math.round(riskValue(c))}/100`,
    esposizione: money(exposureValue(c)),
    scaduto: money(overdueValue(c)),
    dso: `${Math.round(dsoValue(c))} gg`,
    azione:
      riskValue(c) >= 70
        ? "Blocca nuove esposizioni e richiedi garanzie"
        : riskValue(c) >= 55
          ? "Monitoraggio rafforzato e documenti"
          : "Sviluppo controllato",
  }));
}

export default function AiAdvisor({ company, companies, setPage, setSelectedId }) {
  const aiAdvisorData = useMemo(() => getAiAdvisorData(), []);

  const adapterCompanies = useMemo(() => {
    return (aiAdvisorData.companyLinks ?? []).map((item) => ({
      ...item,
      companyName: item.name,
      segment: item.sector,
      exposure: Number(item.exposure ?? item.revenue ?? 0) * 0.035,
      creditLimit: Number(item.creditLimit ?? item.revenue ?? 0) * 0.05,
      overdue: Number(item.overdue ?? 0),
      dso: Number(item.dso ?? 45 + Number(item.risk ?? 50) * 0.35),
    }));
  }, [aiAdvisorData]);

  const advisorCompanies = useMemo(() => {
    if (Array.isArray(companies) && companies.length) return companies;
    if (adapterCompanies.length) return adapterCompanies;
    return company ? [company] : [];
  }, [companies, adapterCompanies, company]);

  const [tab, setTab] = useState("new");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("early");
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    company?.id || advisorCompanies[0]?.id
  );
  const [compareCompanyId, setCompareCompanyId] = useState(
    advisorCompanies[1]?.id || advisorCompanies[0]?.id
  );
  const [watchlist, setWatchlist] = useState([]);
  const [modal, setModal] = useState(null);
  const [messages, setMessages] = useState([
    {
      who: "ai",
      text:
        "Sono Inteliora® AI Credit Advisor. Analizzo il dataset clienti completo, genero early warning, cash flow forecast, churn, what-if di credit policy, report direzionali e workflow operativi.",
    },
  ]);
  const [activityLog, setActivityLog] = useState([
    "AI Advisor inizializzato",
    "Dataset clienti locale collegato",
    "Motore demo data-driven pronto",
  ]);
  const [scenario, setScenario] = useState({
    fido: 10,
    incassi: 15,
    stress: "base",
  });
  const [lastAction, setLastAction] = useState(
    "Console AI pronta. Ogni pulsante aggiorna risposta, KPI, tabella, grafico e registro attività."
  );
  const [aiMode, setAiMode] = useState("demo");
  const [activeArchitectureNode, setActiveArchitectureNode] =
    useState("AI Credit Agent");

  const selectedCompany = useMemo(
    () =>
      advisorCompanies.find((c) => c.id === selectedCompanyId) ||
      company ||
      advisorCompanies[0] ||
      {},
    [advisorCompanies, selectedCompanyId, company]
  );

  const summary = useMemo(
    () => datasetSummary(advisorCompanies),
    [advisorCompanies]
  );

  const rows = useMemo(
    () => rowsFor(mode, selectedCompany, advisorCompanies, scenario),
    [mode, selectedCompany, advisorCompanies, scenario]
  );

  const confidence = confidenceFromData(selectedCompany);

  const forecast = useMemo(() => {
    const baseRisk = riskValue(selectedCompany);
    const baseCash = Math.max(1, exposureValue(selectedCompany) * 0.18);
    const stressFactor =
      scenario.stress === "stress" ? 0.78 : scenario.stress === "growth" ? 1.22 : 1;

    return ["Mese 1", "Mese 2", "Mese 3", "Mese 4", "Mese 5", "Mese 6"].map(
      (m, i) => ({
        year: m,
        best: Math.round(
          baseCash * (1 + scenario.incassi / 100) * (1 + i * 0.045) * 1.12
        ),
        base: Math.round(
          baseCash * (1 + scenario.incassi / 220) * (1 + i * 0.025) * stressFactor
        ),
        stress: Math.round(
          baseCash *
            (0.82 - i * 0.025) *
            (1 - baseRisk / 420) *
            (scenario.stress === "stress" ? 0.86 : 1)
        ),
      })
    );
  }, [selectedCompany, scenario]);

  const addLog = (text) => setActivityLog((prev) => [text, ...prev].slice(0, 12));
  const pushAi = (text) =>
    setMessages((prev) => [...prev, { who: "ai", text }].slice(-8));

  const runMode = (nextMode, customQuery = "") => {
    setMode(nextMode);
    const response = responseFor(
      nextMode,
      selectedCompany,
      advisorCompanies,
      scenario,
      customQuery
    );
    pushAi(response);

    const label =
      promptLibrary.find((p) => p.id === nextMode)?.label ||
      aiTabs.find((t) => t.id === nextMode)?.label ||
      nextMode;

    addLog(`${label}: analisi data-driven completata su ${advisorCompanies.length} anagrafiche`);
    setLastAction(
      `${label} eseguito. Output, tabella, grafico e registro aggiornati sul dataset demo completo.`
    );
  };

  const runTab = (id) => {
    setTab(id);

    if (id === "new") {
      setMode("early");
      setMessages([
        {
          who: "ai",
          text:
            "Nuova analisi avviata. Seleziona azienda, portafoglio, rischio emergente o report automatico.",
        },
      ]);
      addLog("Nuova analisi AI avviata");
      setLastAction("Nuova analisi inizializzata.");
      return;
    }

    if (id === "company") runMode("company");
    if (id === "compare") runMode("compare");
    if (id === "emerging") runMode("early");
    if (id === "reports") runMode("board");
  };

  const ask = () => {
    const q = query.trim();
    const normalized = q.toLowerCase();

    const inferred =
      normalized.includes("cash") || normalized.includes("incass")
        ? "cash"
        : normalized.includes("churn") ||
            normalized.includes("perdere") ||
            normalized.includes("abbandono")
          ? "churn"
          : normalized.includes("fido") ||
              normalized.includes("policy") ||
              normalized.includes("semaforo")
            ? "policy"
            : normalized.includes("report") ||
                normalized.includes("board") ||
                normalized.includes("cda")
              ? "board"
              : normalized.includes("rag") ||
                  normalized.includes("document") ||
                  normalized.includes("provider")
                ? "rag"
                : "early";

    setMessages((prev) => [
      ...prev,
      { who: "user", text: q || "Analizza portafoglio e clienti da presidiare" },
    ]);
    setQuery("");
    runMode(inferred, q);
  };

  const navigateTo = (page, label) => {
    setSelectedId?.(selectedCompany.id);
    setPage?.(page);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 60);
    addLog(`${label} aperto per ${companyName(selectedCompany)}`);
  };

  const exportPlan = () => {
    const response = responseFor(mode, selectedCompany, advisorCompanies, scenario, query);

    addLog(`Piano AI esportato per ${companyName(selectedCompany)}`);

    exportText(
      `Inteliora_AI_Piano_${companyName(selectedCompany).replace(/[^a-z0-9]/gi, "_")}.txt`,
      [
        "Inteliora® AI Credit Advisor - Piano operativo data-driven",
        `Azienda focus: ${companyName(selectedCompany)}`,
        `Score: ${scoreValue(selectedCompany)}/100`,
        `Rischio: ${Math.round(riskValue(selectedCompany))}/100`,
        `Esposizione: ${money(exposureValue(selectedCompany))}`,
        `Scaduto: ${money(overdueValue(selectedCompany))}`,
        `DSO: ${Math.round(dsoValue(selectedCompany))} giorni`,
        `Confidence demo: ${confidence}%`,
        "",
        "Risposta AI:",
        response,
        "",
        "Fonti demo utilizzate:",
        "- Dataset clienti Inteliora®",
        "- Anagrafiche e report provider caricati",
        "- Aging, fido, scaduto, score, rischio, DSO",
        "- Regole Credit Policy demo",
        "",
        "Nota: in produzione OpenAI Responses API e RAG Enterprise devono essere esposti tramite backend sicuro. Nessuna chiave API nel frontend.",
      ].join("\n")
    );
  };

  const action = (type) => {
    if (type === "scorecard") return navigateTo("scorecard", "Scorecard 360");
    if (type === "creditfile") return navigateTo("customercredit", "Scheda credito");

    if (type === "watchlist") {
      setWatchlist((prev) =>
        prev.includes(selectedCompany.id) ? prev : [...prev, selectedCompany.id]
      );
      addLog(`${companyName(selectedCompany)} aggiunta a watchlist AI`);
      setModal({
        title: "Watchlist aggiornata",
        text: `${companyName(
          selectedCompany
        )} è stata inserita nella watchlist. Verranno monitorati rischio, scaduto, DSO, governance e variazioni score.`,
        actions: ["Apri Alert & Monitoring", "Continua"],
      });
    }

    if (type === "workflow") {
      addLog(`Workflow AI attivato per ${companyName(selectedCompany)}`);
      setModal({
        title: "Workflow AI attivato",
        text:
          "Creato workflow demo: richiesta documenti, aggiornamento provider esterno, validazione Credit Manager, verbale decisionale e monitoraggio continuo.",
        actions: ["Apri scheda credito", "Genera verbale"],
      });
    }
  };

  const columns =
    mode === "company" || mode === "policy"
      ? [
          { key: "area", label: "Area" },
          { key: "value", label: "Valore" },
          { key: "insight", label: "Insight AI" },
          { key: "action", label: "Azione" },
        ]
      : mode === "cash" || mode === "churn"
        ? [
            { key: "item", label: "Cliente" },
            { key: "kpi", label: "KPI" },
            { key: "delta", label: "Segnale" },
            { key: "nextStep", label: "Prossimo passo" },
          ]
        : mode === "board"
          ? [
              { key: "report", label: "Report" },
              { key: "content", label: "Contenuto" },
              { key: "frequency", label: "Frequenza" },
              { key: "owner", label: "Owner" },
            ]
          : [
              { key: "azienda", label: "Azienda" },
              { key: "score", label: "Score" },
              { key: "rischio", label: "Rischio" },
              { key: "esposizione", label: "Esposizione" },
              { key: "scaduto", label: "Scaduto" },
              { key: "dso", label: "DSO" },
              { key: "azione", label: "Azione AI" },
            ];

  return (
    <EnterpriseModuleLayout
      title="AI Credit Advisor"
      subtitle="Console AI enterprise per credito, early warning, cash flow, churn, credit policy e board reporting."
      company={selectedCompany}
      contentClassName="advisor-page-v101 advisor-page-v105 enterprise-ai-advisor"
      toolbarRight={
        <div className="enterprise-module-actions">
          <button type="button" onClick={exportPlan}>
            Esporta piano AI
          </button>
          <button
            type="button"
            onClick={() =>
              printableReport("AI Credit Advisor Report", selectedCompany, rows, advisorCompanies)
            }
          >
            Report stampabile
          </button>
        </div>
      }
    >
      <div className="ai-hero-v101 ai-agent-hero-v105">
        <div>
          <span className="ai-pill-v101">Inteliora® AI Agent Ready</span>
          <h1>AI CREDIT ADVISOR</h1>
          <p>
            Console AI data-driven per credito, clienti, collection e reportistica.
            Ogni pulsante legge il dataset demo completo, aggiorna KPI, tabella,
            grafico, registro attività e workflow.
          </p>
        </div>

        <button
          className="ai-confidence-v101 ai-confidence-button"
          type="button"
          onClick={() =>
            setModal({
              title: `Confidence score ${confidence}%`,
              text:
                "Confidence demo calcolata su completezza dati, coerenza fonti, score, rischio, esposizione, scaduto e tracciabilità. La decisione finale resta al Credit Manager.",
              actions: ["Apri audit dati", "Chiudi"],
            })
          }
        >
          <strong>{confidence}%</strong>
          <span>confidence demo</span>
          <em>Audit qualità dati</em>
        </button>
      </div>

      <div className="tabs ai-tabs-v101">
        {aiTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? "active" : ""}
            onClick={() => runTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="ai-status-banner-v102">
        <strong>Ultima azione AI</strong>
        <span>{lastAction}</span>
      </div>

      <div className="kpi-row advisor-clickable-kpis">
        <KpiCard
          icon="AI"
          label="Anagrafiche analizzate"
          value={advisorCompanies.length}
          trend="dataset demo completo"
          onClick={() => runTab("new")}
        />
        <KpiCard
          icon="EW"
          label="Watchlist AI"
          value={summary.watch.length}
          tone="orange"
          onClick={() => runMode("early")}
        />
        <KpiCard
          icon="€"
          label="Scaduto aggregato"
          value={money(summary.totalOverdue)}
          tone="red"
          onClick={() => runMode("cash")}
        />
        <KpiCard
          icon="EL"
          label="Expected loss"
          value={money(summary.totalExpectedLoss)}
          tone="purple"
          onClick={() => runMode("board")}
        />
        <KpiCard
          icon="ACC"
          label="Score medio"
          value={`${summary.avgScore}/100`}
          tone="cyan"
          onClick={() => runMode("compare")}
        />
      </div>

      <div className="ai-grid-v101">
        <Panel title="AI Credit Copilot" subtitle="Scegli un prompt o scrivi una domanda operativa">
          <div className="ai-selector-row-v105">
            <label>
              Azienda focus
              <select
                value={selectedCompanyId}
                onChange={(e) => {
                  setSelectedCompanyId(e.target.value);
                  setSelectedId?.(e.target.value);
                  addLog(
                    `Azienda focus aggiornata: ${companyName(
                      advisorCompanies.find((c) => c.id === e.target.value)
                    )}`
                  );
                }}
              >
                {advisorCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {companyName(c)}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Confronto
              <select
                value={compareCompanyId}
                onChange={(e) => setCompareCompanyId(e.target.value)}
              >
                {advisorCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {companyName(c)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="prompt-grid-v101">
            {promptLibrary.map((p) => (
              <button
                key={p.id}
                type="button"
                className={mode === p.id ? "selected-prompt-v102" : ""}
                onClick={() => {
                  setMessages((prev) => [...prev, { who: "user", text: p.prompt }]);
                  runMode(p.id);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="chat-v101">
            {messages.map((m, i) => (
              <div key={i} className={`msg-v101 ${m.who}`}>
                {m.text}
              </div>
            ))}
          </div>

          <div className="askbar-v101">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && ask()}
              placeholder="Esempio: quali clienti devo bloccare o inserire in watchlist?"
            />
            <button type="button" onClick={ask}>
              Analizza
            </button>
          </div>
        </Panel>

        <Panel title="Motori AI attivi" subtitle="Tecnologie simulate integrate nel decision cockpit">
          <div className="tech-stack-v101">
            {techStack.map((t) => (
              <button
                key={t.name}
                type="button"
                className={`tech-card-v101 ${t.tone}`}
                onClick={() => {
                  addLog(`${t.name} consultato`);
                  setModal({
                    title: t.name,
                    text: `${t.value}. In demo aggiorna output e workflow; in produzione richiede backend sicuro, audit log e gestione permessi.`,
                    actions: ["Attiva demo", "Chiudi"],
                  });
                }}
              >
                <strong>{t.name}</strong>
                <span>{t.value}</span>
              </button>
            ))}
          </div>

          <div className="inline-actions report-actions">
            <button type="button" onClick={() => action("scorecard")}>
              Apri Scorecard 360
            </button>
            <button type="button" onClick={() => action("creditfile")}>
              Apri scheda credito
            </button>
            <button type="button" onClick={() => action("watchlist")}>
              Aggiungi a watchlist
            </button>
            <button type="button" onClick={exportPlan}>
              Esporta piano AI
            </button>
          </div>
        </Panel>
      </div>

      <div className="grid two advisor-wow-v85">
        <Panel title="What If predittivo" subtitle="Simula fido, incassi e scenario di stress">
          <div className="whatif-grid">
            <label>
              <span>Fido</span>
              <input
                type="range"
                min="-30"
                max="40"
                value={scenario.fido}
                onChange={(e) =>
                  setScenario({ ...scenario, fido: Number(e.target.value) })
                }
              />
              <b>
                {scenario.fido > 0 ? "+" : ""}
                {scenario.fido}%
              </b>
            </label>

            <label>
              <span>Incassi</span>
              <input
                type="range"
                min="-20"
                max="40"
                value={scenario.incassi}
                onChange={(e) =>
                  setScenario({ ...scenario, incassi: Number(e.target.value) })
                }
              />
              <b>
                {scenario.incassi > 0 ? "+" : ""}
                {scenario.incassi}%
              </b>
            </label>

            <label>
              <span>Scenario</span>
              <select
                value={scenario.stress}
                onChange={(e) => setScenario({ ...scenario, stress: e.target.value })}
              >
                <option value="base">Base</option>
                <option value="stress">Stress</option>
                <option value="growth">Sviluppo</option>
              </select>
            </label>
          </div>

          <div className="inline-actions report-actions">
            <button type="button" onClick={() => runMode("policy")}>
              Simula Credit Policy
            </button>
            <button type="button" onClick={() => runMode("cash")}>
              Aggiorna cash flow
            </button>
            <button
              type="button"
              onClick={() => {
                runMode("board");
                addLog("Scenario AI consolidato per report direzionale");
              }}
            >
              Genera scenario AI
            </button>
          </div>

          <LineChart
            data={forecast}
            series={[
              { key: "best", label: "Scenario migliorativo" },
              { key: "base", label: "Scenario base" },
              { key: "stress", label: "Scenario stress" },
            ]}
            height={300}
          />
        </Panel>

        <Panel title="Registro attività AI" subtitle="Ogni click produce una traccia operativa demo">
          <ul className="activity-log-v101">
            {activityLog.map((a, i) => (
              <li key={i}>✓ {a}</li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid two advisor-wow-v85 advisor-data-v105">
        <Panel title="Tabella operativa AI" subtitle="Output aggiornato in base al pulsante selezionato">
          <DataTable
            columns={columns}
            rows={rows}
            onRowClick={(row) => {
              const id = row.id;
              if (id) {
                setSelectedCompanyId(id);
                setSelectedId?.(id);
                addLog(`Riga selezionata: ${row.azienda || row.item}`);
              }
            }}
          />

          <div className="inline-actions report-actions">
            <button
              type="button"
              onClick={() =>
                printableReport(
                  "AI Credit Advisor Report",
                  selectedCompany,
                  rows,
                  advisorCompanies
                )
              }
            >
              Apri PDF stampabile
            </button>
            <button type="button" onClick={exportPlan}>
              Esporta piano d’azione TXT
            </button>
            <button type="button" onClick={() => action("workflow")}>
              Attiva workflow AI
            </button>
          </div>
        </Panel>

        <Panel title="AI Agent Architecture" subtitle="Demo locale + predisposizione OpenAI API e RAG Enterprise">
          <div className="ai-mode-toggle-v105">
            <button
              type="button"
              className={aiMode === "demo" ? "active" : ""}
              onClick={() => {
                setAiMode("demo");
                setActiveArchitectureNode("Motore locale simulato");
                addLog("Modalità Demo attivata");
              }}
            >
              Modalità Demo
            </button>

            <button
              type="button"
              className={aiMode === "enterprise" ? "active" : ""}
              onClick={() => {
                setAiMode("enterprise");
                setActiveArchitectureNode("OpenAI Responses API");
                addLog("Modalità Enterprise visualizzata");
              }}
            >
              Enterprise Ready
            </button>
          </div>

          <div className="architecture-flow-v105 architecture-flow-interactive">
            {[
              "ERP",
              "CRM",
              "Provider esterni",
              "Documenti PDF",
              "Data Fabric",
              "Backend sicuro",
              "OpenAI Responses API",
              "AI Credit Agent",
            ].map((item) => (
              <button
                type="button"
                key={item}
                className={activeArchitectureNode === item ? "active" : ""}
                onClick={() => {
                  setActiveArchitectureNode(item);
                  addLog(`Nodo architettura selezionato: ${item}`);
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="rag-panel-v105 architecture-detail-panel">
            <h4>{activeArchitectureNode}</h4>
            <p>
              {aiMode === "demo"
                ? `In modalità demo il nodo ${activeArchitectureNode} è simulato sul dataset locale: nessuna API esterna, pubblicazione compatibile con hosting statico e risposta immediata.`
                : `In modalità enterprise il nodo ${activeArchitectureNode} viene orchestrato tramite backend sicuro, audit log, autorizzazioni RBAC, RAG documentale e OpenAI Responses API.`}
            </p>

            <ul>
              <li>
                Stato:{" "}
                {aiMode === "demo"
                  ? "Simulato e attivo nella demo"
                  : "Enterprise ready da configurare"}
              </li>
              <li>Fonti: documenti, CRM, ERP, provider, bilanci, aging.</li>
              <li>
                Governance: supervisione umana del Credit Manager e tracciabilità
                delle decisioni.
              </li>
            </ul>

            <div className="architecture-actions">
              <button
                type="button"
                onClick={() => {
                  addLog(`Test connessione ${activeArchitectureNode}`);
                  setLastAction(
                    `Test connessione ${activeArchitectureNode}: esito positivo in modalità ${aiMode}.`
                  );
                }}
              >
                Test connessione
              </button>

              <button type="button" onClick={() => runMode("rag")}>
                Simula insight
              </button>

              <button type="button" onClick={() => setPage?.("platformconfig")}>
                Apri governance AI
              </button>

              <button
                type="button"
                onClick={() =>
                  exportText(
                    "inteliora-ai-agent-architecture.txt",
                    `Nodo: ${activeArchitectureNode}\nModalità: ${aiMode}\nStato: ${
                      aiMode === "demo" ? "Simulato" : "Enterprise ready"
                    }`
                  )
                }
              >
                Esporta schema
              </button>
            </div>
          </div>
        </Panel>
      </div>

      <Panel
        title="Explainable AI & RAG Enterprise"
        subtitle="Fonti utilizzate, confidence score, citazioni interne e motivazione della decisione"
      >
        <div className="explain-grid-v105">
          <article>
            <strong>Fonti utilizzate</strong>
            <span>
              Dataset clienti · Report provider · Aging · Credit policy · Scheda credito
            </span>
          </article>

          <article>
            <strong>Motivazione AI</strong>
            <span>
              Score {scoreValue(selectedCompany)}/100, rischio{" "}
              {Math.round(riskValue(selectedCompany))}/100, scaduto{" "}
              {money(overdueValue(selectedCompany))}, DSO{" "}
              {Math.round(dsoValue(selectedCompany))} giorni.
            </span>
          </article>

          <article>
            <strong>Confidence</strong>
            <span>
              {confidence}% demo, calcolata su completezza e coerenza dati.
              Decisione finale al Credit Manager.
            </span>
          </article>

          <article>
            <strong>Prossima azione</strong>
            <span>
              {riskValue(selectedCompany) >= 60
                ? "Richiedere documenti, watchlist e revisione fido."
                : "Sviluppo controllato e monitoraggio ordinario."}
            </span>
          </article>
        </div>
      </Panel>

      {modal && (
        <div className="advisor-modal-backdrop-v101" onClick={() => setModal(null)}>
          <div className="advisor-modal-v101" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" type="button" onClick={() => setModal(null)}>
              ×
            </button>

            <h2>{modal.title}</h2>
            <p>{modal.text}</p>

            <div className="inline-actions">
              {(modal.actions || ["Chiudi"]).map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => {
                    if (a.includes("Alert")) setPage?.("alerts");
                    if (a.includes("scheda")) setPage?.("customercredit");
                    if (a.includes("verbale")) {
                      printableReport(
                        "Verbale AI Credit Committee",
                        selectedCompany,
                        rows,
                        advisorCompanies
                      );
                    }
                    setModal(null);
                  }}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </EnterpriseModuleLayout>
  );
}