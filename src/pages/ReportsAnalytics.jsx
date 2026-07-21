import { useMemo, useState } from 'react';
import Panel from '../components/ui/Panel';
import KpiCard from '../components/ui/KpiCard';
import Badge from '../components/ui/Badge';
import DataTable from '../components/ui/DataTable';
import { exportCompany, exportPortfolio, printCompanyReport } from '../utils/exporters';

function reportRows(companies, type) {
  return (companies || []).slice(0, type === 'export' ? 12 : 10).map((company, index) => ({
    id: `${type}-${index}`,
    azienda: company.name,
    settore: company.sector || 'Corporate',
    rating: company.rating || company.scoreClass || 'B+',
    score: `${company.score || 68}/100`,
    documento: type === 'generated' ? 'Company Intelligence Report' : type === 'export' ? 'Export portfolio CSV/XLS' : type === 'board' ? 'Board Report PDF' : type === 'plans' ? 'Piano azione AI' : 'Data quality check',
    stato: <Badge tone={index % 4 === 0 ? 'orange' : 'green'}>{index % 4 === 0 ? 'Da validare' : 'Pronto'}</Badge>
  }));
}

const cards = [
  ['generated', '▤', 'Report generati', '74', 'blue'],
  ['export', '⇩', 'Export mese', '128', 'cyan'],
  ['board', 'PDF', 'Board report', '12', 'purple'],
  ['plans', 'AI', 'Piani AI', '36', 'green'],
  ['quality', '✓', 'Completezza dati', '92%', 'orange']
];

export default function ReportsAnalytics({ company, companies }) {
  const [active, setActive] = useState('generated');
  const rows = useMemo(() => reportRows(companies, active), [companies, active]);
  const activeCard = cards.find(card => card[0] === active) || cards[0];

  return <div className="page reports-page-v513">
    <h1>REPORT & ANALYTICS</h1>
    <p>Export direzionali, documentazione aziendale, board report e piano d'azione AI.</p>

    <div className="kpi-row reports-clickable-kpis">
      {cards.map(([id, icon, label, value, tone]) => <KpiCard key={id} icon={icon} label={label} value={value} tone={tone} onClick={() => setActive(id)} />)}
    </div>

    <Panel title={`${activeCard[2]} - elenco aziende`} subtitle="Clicca sui pulsanti KPI per cambiare lista operativa e documentazione disponibile">
      <DataTable columns={[
        { key: 'azienda', label: 'Azienda' },
        { key: 'settore', label: 'Settore' },
        { key: 'rating', label: 'Rating' },
        { key: 'score', label: 'Score' },
        { key: 'documento', label: 'Documento' },
        { key: 'stato', label: 'Stato' }
      ]} rows={rows} />
      <div className="report-actions inline-actions">
        <button onClick={() => exportCompany(company)}>Scarica scheda azienda Excel/CSV</button>
        <button onClick={() => exportPortfolio(companies)}>Scarica portfolio aziende Excel/CSV</button>
        <button onClick={() => printCompanyReport(company)}>Genera report PDF stampabile</button>
      </div>
    </Panel>

    <div className="grid three">
      <Panel title="Documentazione scaricabile">
        <div className="report-actions">
          <button onClick={() => exportCompany(company)}>Scarica scheda azienda Excel/CSV</button>
          <button onClick={() => exportPortfolio(companies)}>Scarica portfolio aziende Excel/CSV</button>
          <button onClick={() => printCompanyReport(company)}>Genera report PDF stampabile</button>
        </div>
      </Panel>
      <Panel title="Board Report Generator">
        <div className="ai-box"><span>Executive summary aziendale</span><span>Trend KPI economico-finanziari</span><span>Rischi e alert principali</span><span>Azioni operative AI</span></div>
        <Badge tone="green">Pronto per comitato direzionale</Badge>
      </Panel>
      <Panel title="Data room demo">
        <ul className="alerts"><li>Visura camerale <Badge tone="blue">Demo</Badge></li><li>Bilanci e indici <Badge tone="blue">Demo</Badge></li><li>Scorecard 360° <Badge tone="green">Disponibile</Badge></li><li>Risk report <Badge tone="orange">Aggiornato</Badge></li></ul>
      </Panel>
    </div>
  </div>;
}
