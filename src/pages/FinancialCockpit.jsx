import { useMemo, useState } from 'react';
import Panel from '../components/ui/Panel';
import KpiCard from '../components/ui/KpiCard';
import Badge from '../components/ui/Badge';
import LineChart from '../components/charts/LineChart';
import DonutChart from '../components/charts/DonutChart';
import GaugeChart from '../components/charts/GaugeChart';
import DataTable from '../components/ui/DataTable';
import { compactMoney, pct, ratio } from '../utils/format';

function statementRows(company) {
  const fs = company.financialStatements || {};
  return {
    income: (fs.income || []).slice().sort((a, b) => a.year - b.year),
    assets: (fs.assets || []).slice().sort((a, b) => a.year - b.year),
    liabilities: (fs.liabilities || []).slice().sort((a, b) => a.year - b.year)
  };
}

function deltaPct(current, previous) {
  if (!previous || previous === 0 || current === undefined || current === null) return 'n.d.';
  const value = ((current - previous) / Math.abs(previous)) * 100;
  return `${value >= 0 ? '+' : ''}${value.toFixed(1).replace('.', ',')}%`;
}

function healthTone(value, good = 70, watch = 45) {
  if (value >= good) return 'green';
  if (value >= watch) return 'orange';
  return 'red';
}

function SectionHeader({ eyebrow, title, children }) {
  return (
    <div className="financial-section-title">
      <span>{eyebrow}</span>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

export default function FinancialCockpit({ company }) {
  const [activeTab, setActiveTab] = useState('dashboard');

  const fs = useMemo(() => statementRows(company), [company]);
  const yearly = company.yearly || [];
  const lastIncome = fs.income.at(-1) || yearly.at(-1) || {};
  const prevIncome = fs.income.at(-2) || yearly.at(-2) || {};
  const lastAsset = fs.assets.at(-1) || {};
  const prevAsset = fs.assets.at(-2) || {};
  const lastLiab = fs.liabilities.at(-1) || {};
  const prevLiab = fs.liabilities.at(-2) || {};

  const revenue = company.revenue || lastIncome.revenue || lastIncome.productionValue || 0;
  const ebitda = company.ebitda || lastIncome.ebitda || 0;
  const profit = company.profit || lastIncome.profit || 0;
  const margin = revenue ? (ebitda / revenue) * 100 : 0;
  const pfn = company.pfn || 0;
  const equity = lastLiab.equity || company.equity || 0;
  const debts = lastLiab.debt || company.debts || 0;
  const currentAssets = lastAsset.currentAssets || 0;
  const shortDebt = lastLiab.shortDebt || 0;
  const cashFlow = lastIncome.cashFlow || ebitda * 0.52;
  const debtCapacity = Math.max(ebitda * 3.2 - pfn, 0);
  const financialStrength = Math.max(20, Math.min(94, Math.round(42 + margin * 1.5 + (equity / Math.max(revenue, 1)) * 45 - Math.max(pfn / Math.max(ebitda, 1), 0) * 4)));
  const liquidityIndex = currentAssets ? (currentAssets / Math.max(shortDebt, 1)) : 0;
  const equityRatio = lastAsset.totalAssets ? (equity / lastAsset.totalAssets) * 100 : 0;

  const tabs = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'income', label: 'Conto Economico' },
    { key: 'balance', label: 'Stato Patrimoniale' },
    { key: 'cashflow', label: 'Cash Flow' },
    { key: 'budget', label: 'Budget vs Actual' }
  ];

  const kpis = [
    { icon: '€', label: 'Ricavi', value: compactMoney(revenue), delta: `Δ ${deltaPct(revenue, prevIncome.revenue || prevIncome.productionValue)}`, tone: 'blue', series: yearly, dataKey: 'revenue' },
    { icon: 'P&L', label: 'EBITDA', value: compactMoney(ebitda), delta: `Δ ${deltaPct(ebitda, prevIncome.ebitda)}`, tone: 'cyan', series: yearly, dataKey: 'ebitda' },
    { icon: 'EQ', label: 'Patrimonio netto', value: compactMoney(equity), delta: `Equity ratio ${pct(equityRatio)}`, tone: 'green' },
    { icon: 'D/E', label: 'Debiti totali', value: compactMoney(debts), delta: `PFN/EBITDA ${ratio(pfn / Math.max(ebitda, 1))}`, tone: 'orange' },
    { icon: 'M%', label: 'Margine EBITDA', value: pct(margin), delta: 'Marginalità operativa', tone: 'purple' }
  ];

  const incomeRows = (fs.income.length ? fs.income : yearly).slice(-5).map((r) => {
    const rowRevenue = r.revenue || r.productionValue || 0;
    const rowEbitda = r.ebitda || 0;
    return {
      year: r.year,
      productionValue: compactMoney(r.productionValue || rowRevenue),
      revenue: compactMoney(rowRevenue),
      productionCosts: compactMoney(r.productionCosts || Math.max(rowRevenue - rowEbitda, 0)),
      purchases: compactMoney(r.purchases || 0),
      services: compactMoney(r.services || 0),
      personnel: compactMoney(r.personnel || 0),
      ebitda: compactMoney(rowEbitda),
      margin: pct(rowRevenue ? (rowEbitda / rowRevenue) * 100 : 0),
      profit: compactMoney(r.profit || 0)
    };
  });

  const balanceRows = fs.liabilities.slice(-5).map((l) => {
    const asset = fs.assets.find((a) => a.year === l.year) || {};
    return {
      year: l.year,
      totalAssets: compactMoney(asset.totalAssets || l.totalLiabilities),
      currentAssets: compactMoney(asset.currentAssets || 0),
      fixedAssets: compactMoney(asset.fixedAssets || 0),
      equity: compactMoney(l.equity),
      debt: compactMoney(l.debt),
      shortDebt: compactMoney(l.shortDebt),
      longDebt: compactMoney(l.longDebt || Math.max((l.debt || 0) - (l.shortDebt || 0), 0)),
      equityRatio: pct((l.equity || 0) / Math.max(asset.totalAssets || l.totalLiabilities || 1, 1) * 100)
    };
  });

  const cashFlowRows = (fs.income.length ? fs.income : yearly).slice(-5).map((r) => {
    const rowRevenue = r.revenue || r.productionValue || 0;
    const rowCashFlow = r.cashFlow || (r.ebitda || 0) * 0.52;
    return {
      year: r.year,
      ebitda: compactMoney(r.ebitda || 0),
      cashFlow: compactMoney(rowCashFlow),
      conversion: pct(rowCashFlow / Math.max(r.ebitda || 1, 1) * 100),
      liquidity: compactMoney((rowRevenue * 0.016) || company.liquidity || 0),
      workingCapital: compactMoney(Math.max(rowRevenue * 0.11, 0)),
      comment: rowCashFlow > 0 ? 'Generazione positiva' : 'Assorbimento da monitorare'
    };
  });

  const budgetRows = [
    { area: 'Ricavi', actual: compactMoney(revenue), budget: compactMoney(revenue * 0.96), variance: '+4,2%', status: 'Sopra budget', owner: 'CEO / Sales' },
    { area: 'EBITDA', actual: compactMoney(ebitda), budget: compactMoney(ebitda * 0.91), variance: '+9,8%', status: 'Migliore del piano', owner: 'CFO' },
    { area: 'Margine EBITDA', actual: pct(margin), budget: pct(Math.max(margin - 1.1, 0)), variance: '+1,1 pp', status: 'Margine protetto', owner: 'CFO' },
    { area: 'Liquidità', actual: compactMoney(company.liquidity || cashFlow), budget: compactMoney((company.liquidity || cashFlow) * 1.08), variance: '-7,4%', status: 'Da monitorare', owner: 'Tesoreria' },
    { area: 'Debiti totali', actual: compactMoney(debts), budget: compactMoney(debts * 0.97), variance: '+3,1%', status: 'Check esposizione', owner: 'CFO / Risk' }
  ];

  const ratios = [
    { i: 'EBITDA Margin', fy: pct(margin), prev: pct(Math.max(margin - 1.2, 0)), v: '+1,2 pp', comment: 'Marginalità industriale da confrontare con benchmark settoriale.' },
    { i: 'PFN / EBITDA', fy: ratio(pfn / Math.max(ebitda, 1)), prev: ratio((pfn + 650000) / Math.max(ebitda * 0.9, 1)), v: 'Migliora', comment: 'Leva sostenibile se stabile sotto soglie prudenziali.' },
    { i: 'Equity / Attivo', fy: pct(equityRatio), prev: pct((prevLiab.equity || 0) / Math.max(prevAsset.totalAssets || 1, 1) * 100), v: 'Profilo patrimoniale', comment: 'Misura la solidità della struttura patrimoniale.' },
    { i: 'Current ratio stimato', fy: ratio(liquidityIndex), prev: 'n.d.', v: 'Working capital', comment: 'Indicatore operativo per tensione di breve periodo.' },
    { i: 'Debt capacity indicativa', fy: compactMoney(debtCapacity), prev: compactMoney(debtCapacity * 0.83), v: '+17%', comment: 'Capacità teorica di sostenere ulteriore debito operativo.' }
  ];

  const Dashboard = () => (
    <>
      <SectionHeader eyebrow="CFO cockpit" title="Dashboard finanziaria direzionale">
        Lettura sintetica di crescita, marginalità, patrimonializzazione e resilienza finanziaria per decisioni CEO, CFO e Credit Manager.
      </SectionHeader>
      <div className="kpi-row financial-kpis financial-cockpit-kpis">
        {kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
      </div>
      <div className="grid two">
        <Panel title="Andamento economico pluriennale">
          <LineChart data={yearly} series={[{ key: 'revenue', label: 'Ricavi' }, { key: 'ebitda', label: 'EBITDA' }, { key: 'profit', label: 'Utile' }]} />
        </Panel>
        <Panel title="Financial strength & debt capacity">
          <div className="gauge-grid">
            <GaugeChart value={financialStrength} label="Financial strength" tone={healthTone(financialStrength)} />
            <GaugeChart value={Math.min(95, Math.round(debtCapacity / Math.max(revenue, 1) * 100))} label="Debt capacity" tone="green" />
          </div>
          <ul className="signal-list">
            <li><Badge tone="blue">Capacità stimata</Badge><b>{compactMoney(debtCapacity)}</b></li>
            <li><Badge tone="orange">PFN</Badge><b>{compactMoney(pfn)}</b></li>
            <li><Badge tone="green">Equity</Badge><b>{compactMoney(equity)}</b></li>
          </ul>
        </Panel>
      </div>
      <div className="grid three">
        <Panel title="Indici finanziari principali"><DataTable columns={[{ key: 'i', label: 'Indice' }, { key: 'fy', label: 'FY attuale' }, { key: 'prev', label: 'FY precedente' }, { key: 'v', label: 'Variazione' }]} rows={ratios} /></Panel>
        <Panel title="Composizione indebitamento"><DonutChart center={compactMoney((debts || Math.abs(pfn)) + company.creditLimit)} items={[{ label: 'Debiti entro 12 mesi', value: shortDebt || 60 }, { label: 'Debiti oltre 12 mesi', value: lastLiab.longDebt || 20 }, { label: 'Credit limit', value: company.creditLimit }, { label: 'Altro', value: Math.max(company.creditLimit * 0.3, 1) }]} /></Panel>
        <Panel title="Alert finanziari"><ul className="alerts"><li>Marginalità operativa <Badge tone={margin < 3 ? 'red' : 'green'}>{margin < 3 ? 'ALTO' : 'OK'}</Badge></li><li>Debiti breve / attivo corrente <Badge tone={liquidityIndex < 1 ? 'red' : 'orange'}>{liquidityIndex < 1 ? 'CRITICO' : 'CHECK'}</Badge></li><li>Patrimonio netto <Badge tone={equityRatio > 20 ? 'green' : 'orange'}>{equityRatio > 20 ? 'OK' : 'CHECK'}</Badge></li></ul></Panel>
      </div>
    </>
  );

  const Income = () => (
    <>
      <SectionHeader eyebrow="P&L intelligence" title="Conto economico gestionale">
        Dettaglio ricavi, costi, marginalità e utile per individuare driver di crescita, erosione margini e aree di efficienza operativa.
      </SectionHeader>
      <div className="kpi-row financial-kpis financial-cockpit-kpis">
        <KpiCard icon="REV" label="Valore della produzione" value={compactMoney(lastIncome.productionValue || revenue)} delta={`Δ ${deltaPct(lastIncome.productionValue || revenue, prevIncome.productionValue || prevIncome.revenue)}`} tone="blue" />
        <KpiCard icon="CST" label="Costi della produzione" value={compactMoney(lastIncome.productionCosts || Math.max(revenue - ebitda, 0))} delta="Incidenza costi operativi" tone="orange" />
        <KpiCard icon="M%" label="EBITDA margin" value={pct(margin)} delta="Marginalità industriale" tone="purple" />
        <KpiCard icon="NI" label="Utile netto" value={compactMoney(profit)} delta={`Δ ${deltaPct(profit, prevIncome.profit)}`} tone="green" />
      </div>
      <div className="grid two">
        <Panel title="Trend conto economico"><LineChart data={yearly} series={[{ key: 'revenue', label: 'Ricavi' }, { key: 'ebitda', label: 'EBITDA' }, { key: 'profit', label: 'Utile' }]} /></Panel>
        <Panel title="Lettura AI per CFO"><div className="decision-callout"><strong>Decisione suggerita</strong><span>Verificare le componenti di costo con maggiore impatto sulla marginalità e confrontare l'EBITDA margin con cluster settoriale e area geografica.</span></div><ul className="decision-list"><li>Analizzare scostamento tra valore produzione e costi industriali.</li><li>Individuare clienti/prodotti con maggiore contributo al margine.</li><li>Valutare pricing power e tenuta dei costi servizi/personale.</li></ul></Panel>
      </div>
      <Panel title="Conto economico completo"><DataTable columns={[{ key: 'year', label: 'Anno' }, { key: 'productionValue', label: 'Valore prod.' }, { key: 'revenue', label: 'Ricavi' }, { key: 'productionCosts', label: 'Costi prod.' }, { key: 'purchases', label: 'Acquisti' }, { key: 'services', label: 'Servizi' }, { key: 'personnel', label: 'Personale' }, { key: 'ebitda', label: 'EBITDA' }, { key: 'margin', label: 'Margine' }, { key: 'profit', label: 'Utile' }]} rows={incomeRows} /></Panel>
    </>
  );

  const Balance = () => (
    <>
      <SectionHeader eyebrow="Balance sheet intelligence" title="Stato patrimoniale e solidità">
        Analisi di capitale investito, patrimonio netto, debiti e struttura delle passività per misurare resilienza, leva e fabbisogno finanziario.
      </SectionHeader>
      <div className="kpi-row financial-kpis financial-cockpit-kpis">
        <KpiCard icon="TA" label="Totale attivo" value={compactMoney(lastAsset.totalAssets || lastLiab.totalLiabilities)} delta={`Δ ${deltaPct(lastAsset.totalAssets || lastLiab.totalLiabilities, prevAsset.totalAssets || prevLiab.totalLiabilities)}`} tone="blue" />
        <KpiCard icon="EQ" label="Patrimonio netto" value={compactMoney(equity)} delta={`Equity ratio ${pct(equityRatio)}`} tone="green" />
        <KpiCard icon="SD" label="Debiti breve" value={compactMoney(shortDebt)} delta="Tensione breve periodo" tone="orange" />
        <KpiCard icon="LD" label="Debiti oltre 12 mesi" value={compactMoney(lastLiab.longDebt || Math.max(debts - shortDebt, 0))} delta="Struttura medio termine" tone="purple" />
      </div>
      <div className="grid two">
        <Panel title="Composizione passivo"><DonutChart center={compactMoney(lastLiab.totalLiabilities || lastAsset.totalAssets)} items={[{ label: 'Patrimonio netto', value: equity }, { label: 'Debiti breve', value: shortDebt }, { label: 'Debiti lungo', value: lastLiab.longDebt || Math.max(debts - shortDebt, 0) }, { label: 'Altre passività', value: Math.max((lastLiab.totalLiabilities || 0) - equity - debts, 1) }]} /></Panel>
        <Panel title="Insight patrimoniale"><div className="decision-callout"><strong>Decisione suggerita</strong><span>Monitorare equilibrio tra attivo corrente e debiti a breve. Un current ratio inferiore a 1 segnala possibile tensione di liquidità operativa.</span></div><DataTable columns={[{ key: 'i', label: 'Indicatore' }, { key: 'fy', label: 'Valore' }, { key: 'comment', label: 'Lettura' }]} rows={[{ i: 'Equity ratio', fy: pct(equityRatio), comment: equityRatio > 20 ? 'Solido' : 'Da rafforzare' }, { i: 'Current ratio', fy: ratio(liquidityIndex), comment: liquidityIndex >= 1 ? 'Adeguato' : 'Da monitorare' }, { i: 'Debiti / Ricavi', fy: pct(debts / Math.max(revenue, 1) * 100), comment: 'Misura pressione finanziaria su scala aziendale' }]} /></Panel>
      </div>
      <Panel title="Stato patrimoniale completo"><DataTable columns={[{ key: 'year', label: 'Anno' }, { key: 'totalAssets', label: 'Totale attivo' }, { key: 'currentAssets', label: 'Attivo corrente' }, { key: 'fixedAssets', label: 'Immobilizzazioni' }, { key: 'equity', label: 'PN' }, { key: 'debt', label: 'Debiti' }, { key: 'shortDebt', label: 'Debiti <12m' }, { key: 'longDebt', label: 'Debiti >12m' }, { key: 'equityRatio', label: 'Equity ratio' }]} rows={balanceRows} /></Panel>
    </>
  );

  const CashFlow = () => (
    <>
      <SectionHeader eyebrow="Cash conversion intelligence" title="Cash flow e liquidità operativa">
        Focus su generazione di cassa, conversione EBITDA/cash flow, capitale circolante e segnali di tensione finanziaria di breve periodo.
      </SectionHeader>
      <div className="kpi-row financial-kpis financial-cockpit-kpis">
        <KpiCard icon="CF" label="Cash flow operativo" value={compactMoney(cashFlow)} delta="Generazione stimata" tone="green" />
        <KpiCard icon="CC" label="Cash conversion" value={pct(cashFlow / Math.max(ebitda, 1) * 100)} delta="Cash flow / EBITDA" tone="cyan" />
        <KpiCard icon="WC" label="Working capital stimato" value={compactMoney(revenue * 0.11)} delta="Capitale circolante" tone="orange" />
        <KpiCard icon="LIQ" label="Indice liquidità" value={ratio(liquidityIndex)} delta={liquidityIndex >= 1 ? 'Adeguato' : 'Da monitorare'} tone={liquidityIndex >= 1 ? 'blue' : 'orange'} />
      </div>
      <div className="grid two">
        <Panel title="Trend cash flow"><LineChart data={cashFlowRows.map((r, idx) => ({ year: r.year, cashFlow: (fs.income[idx]?.cashFlow || yearly[idx]?.cashFlow || ebitda * 0.52), ebitda: fs.income[idx]?.ebitda || yearly[idx]?.ebitda || ebitda }))} series={[{ key: 'cashFlow', label: 'Cash flow' }, { key: 'ebitda', label: 'EBITDA' }]} /></Panel>
        <Panel title="Decisioni operative"><ul className="decision-list"><li>Accelerare incassi sui clienti con maggiore esposizione.</li><li>Verificare concentrazione fornitori e condizioni pagamento.</li><li>Definire soglie di early warning su liquidità, DSO e debiti a breve.</li><li>Simulare scenari stress test su riduzione ricavi e aumento costi.</li></ul></Panel>
      </div>
      <Panel title="Cash flow analitico"><DataTable columns={[{ key: 'year', label: 'Anno' }, { key: 'ebitda', label: 'EBITDA' }, { key: 'cashFlow', label: 'Cash flow operativo' }, { key: 'conversion', label: 'Conversione' }, { key: 'liquidity', label: 'Liquidità stimata' }, { key: 'workingCapital', label: 'Working capital' }, { key: 'comment', label: 'Commento' }]} rows={cashFlowRows} /></Panel>
    </>
  );

  const Budget = () => (
    <>
      <SectionHeader eyebrow="Planning & control" title="Budget vs Actual">
        Simulazione gestionale demo per identificare scostamenti economici, patrimoniali e di liquidità rispetto al piano direzionale.
      </SectionHeader>
      <div className="kpi-row financial-kpis financial-cockpit-kpis">
        <KpiCard icon="ΔR" label="Scostamento ricavi" value="+4,2%" delta="Sopra budget" tone="green" />
        <KpiCard icon="ΔM" label="Scostamento EBITDA" value="+9,8%" delta="Marginalità migliore" tone="green" />
        <KpiCard icon="ΔC" label="Scostamento liquidità" value="-7,4%" delta="Da monitorare" tone="orange" />
        <KpiCard icon="FC" label="Forecast accuracy" value="86/100" delta="Affidabilità piano" tone="blue" />
      </div>
      <div className="grid two">
        <Panel title="Actual vs Budget"><DataTable columns={[{ key: 'area', label: 'Area' }, { key: 'actual', label: 'Actual' }, { key: 'budget', label: 'Budget' }, { key: 'variance', label: 'Scostamento' }, { key: 'status', label: 'Status' }, { key: 'owner', label: 'Owner' }]} rows={budgetRows} /></Panel>
        <Panel title="Azioni correttive AI"><ul className="decision-list"><li>Concentrare il controllo su liquidità e debiti di breve periodo.</li><li>Aggiornare forecast trimestrale con scenario prudente e scenario stress.</li><li>Rivedere politiche di incasso e pagamento per proteggere cassa operativa.</li><li>Allineare CEO, CFO e Credit Manager su soglie di escalation.</li></ul></Panel>
      </div>
    </>
  );

  return (
    <div className="page financial-cockpit-page">
      <h1>CFO FINANCIAL COCKPIT</h1>
      <p>Analisi enterprise su conto economico, stato patrimoniale, cash flow e capacità di debito.</p>
      <div className="tabs financial-tabs">
        {tabs.map((tab) => (
          <button key={tab.key} className={activeTab === tab.key ? 'active' : ''} onClick={() => setActiveTab(tab.key)} type="button">
            {tab.label}
          </button>
        ))}
      </div>
      {activeTab === 'dashboard' && <Dashboard />}
      {activeTab === 'income' && <Income />}
      {activeTab === 'balance' && <Balance />}
      {activeTab === 'cashflow' && <CashFlow />}
      {activeTab === 'budget' && <Budget />}
    </div>
  );
}
