import { useMemo, useState } from 'react';
import { getReportInsight } from '../../data/reportInsights';

export default function ReportIntelligenceModal({ open, onClose, company }) {
  const [search, setSearch] = useState('');
  const [plan, setPlan] = useState(null);
  const insight = useMemo(() => getReportInsight(company), [company]);

  if (!open || !company) return null;

  const pdfUrl = company.report || company.reportUrl || '';
  const filteredAi = insight.ai.filter(x => x.toLowerCase().includes(search.toLowerCase()) || !search.trim());
  const filteredActions = insight.actions.filter(x => x.toLowerCase().includes(search.toLowerCase()) || !search.trim());

  const generateActionPlan = () => {
    setPlan({
      title: `Piano d'azione AI · ${company.name}`,
      steps: insight.actions,
      priorities: [
        'Priorità 1 · rischio finanziario e working capital',
        'Priorità 2 · marginalità e sostenibilità EBITDA',
        'Priorità 3 · governance, soci, esponenti e continuità operativa'
      ]
    });
  };

  const exportBoardReport = () => {
    const content = `INTELIORA® BOARD REPORT\n\nAzienda: ${company.name}\nArea: ${company.region || '-'}\nScore: ${company.score}/100\n\nKPI AUTOMATICI\n${insight.kpi.map(k => `${k[0]}: ${k[1]}`).join('\n')}\n\nINSIGHT AI\n${insight.ai.map(x => `- ${x}`).join('\n')}\n\nPIANO D'AZIONE\n${insight.actions.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\nDocumento generato automaticamente da Inteliora® Decision Cockpit Enterprise.`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${company.name.replaceAll(' ', '_')}_Board_Report_Inteliora.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pdf-intel-overlay">
      <div className="pdf-intel-modal">
        <aside className="pdf-intel-sidebar">
          <button className="pdf-close" onClick={onClose} aria-label="Chiudi">×</button>
          <img src="./assets/inteliora-logo-enterprise.png" alt="Inteliora" className="pdf-logo" />
          <h2>{company.name}</h2>
          <p>Financial Intelligence Report · PDF Viewer</p>

          <div className="pdf-search">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cerca insight, KPI, azioni..." />
          </div>

          <div className="pdf-section">
            <h3>KPI automatici</h3>
            {insight.kpi.map((item, index) => <div className="pdf-kpi" key={index}><span>{item[0]}</span><strong>{item[1]}</strong></div>)}
          </div>

          <div className="pdf-section">
            <h3>Insight AI dal report</h3>
            {filteredAi.map((x, i) => <div className="pdf-ai" key={i}>{x}</div>)}
          </div>

          {plan && <div className="pdf-section plan-box"><h3>{plan.title}</h3>{plan.priorities.map((p,i)=><div className="pdf-ai" key={i}>{p}</div>)}</div>}

          <button className="pdf-primary" onClick={generateActionPlan}>Genera Piano d’Azione AI</button>
          <button className="pdf-secondary" onClick={exportBoardReport}>Esporta Board Report</button>
          <a className="pdf-download" href={pdfUrl} download>Scarica PDF originale</a>
        </aside>
        <main className="pdf-viewer">
          {pdfUrl ? <iframe src={`${pdfUrl}${search ? `#search=${encodeURIComponent(search)}` : ''}`} title={company.name} /> : <div className="pdf-empty">Nessun PDF collegato a questa azienda.</div>}
        </main>
      </div>
    </div>
  );
}
