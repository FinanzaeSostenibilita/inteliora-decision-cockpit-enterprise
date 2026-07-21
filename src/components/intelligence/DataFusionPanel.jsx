import React, { useMemo, useState } from 'react';
import { geoEnterpriseData, formatEuro } from '../../data/enterpriseData';
import '../../styles/data-fusion.css';

const getFusionScore = (item) => Math.max(0, Math.round(item.paydex * .35 + item.externalRating * .35 - item.internalRisk * .3 + 35));
const getDecision = (score) => score >= 75 ? { label: 'Espandi', cls: 'good' } : score >= 55 ? { label: 'Monitora', cls: 'watch' } : { label: 'Riduci rischio', cls: 'bad' };

function safeName(value) { return String(value || 'documento').toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, ''); }
function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
function openPrintable(title, html) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<html><head><title>${title}</title><style>body{font-family:Segoe UI,Arial,sans-serif;color:#07194A;padding:34px;line-height:1.5}h1{color:#006BFF}h2{margin-top:22px}.box{border:1px solid #dbe6f6;border-radius:16px;padding:18px;background:#f8fbff;margin:14px 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.kpi{border:1px solid #dbe6f6;border-radius:14px;padding:14px;background:#fff}.kpi b{display:block;color:#5a6c8a;font-size:12px;text-transform:uppercase}.kpi strong{font-size:22px}</style></head><body>${html}<script>setTimeout(()=>window.print(),350)</script></body></html>`);
  w.document.close();
}

function buildAction(type, selected) {
  if (!selected) return null;
  const suggestedLimit = Math.max(50000, Math.round((selected.revenue * 0.08 - selected.expectedLoss) / 1000) * 1000);
  if (type === 'limit') {
    return {
      title: `Revisione fido - ${selected.name}`,
      cta: 'Scarica documento revisione fido',
      body: `Fido operativo suggerito: ${formatEuro(suggestedLimit)}. Scaduto attuale ${formatEuro(selected.overdue)}, a scadere ${formatEuro(selected.due)}, rating esterno ${selected.externalRating}/100, Paydex ${selected.paydex}/100. Azione: ${selected.internalRisk >= 65 ? 'ridurre esposizione e richiedere garanzia/anticipo.' : selected.internalRisk >= 40 ? 'mantenere fido con revisione quindicinale.' : 'possibile incremento selettivo se marginalità confermata.'}`,
      bullets: ['Verifica fido interno e plafond assicurativo', 'Aggiorna condizioni commerciali', 'Allinea CFO, Credit Manager e Direzione Commerciale']
    };
  }
  if (type === 'collection') {
    return {
      title: `Piano incassi - ${selected.name}`,
      cta: 'Scarica piano incassi',
      body: `Priorità collection su ${formatEuro(selected.overdue)} di scaduto. Cash Flow at Risk stimato ${formatEuro(selected.cashFlowAtRisk)}. Recupero suggerito: contatto amministrativo immediato, escalation commerciale entro 5 giorni e piano di rientro se oltre 60 giorni.`,
      bullets: ['Reminder amministrativo entro 24 ore', 'Sollecito commerciale entro 5 giorni', 'Blocco extra-fido se mancato riscontro']
    };
  }
  return {
    title: `Memo CFO - ${selected.name}`,
    cta: 'Scarica memo CFO',
    body: `Memo direzionale: esposizione complessiva ${formatEuro(selected.overdue + selected.due)}, Expected Loss ${formatEuro(selected.expectedLoss)}, rischio interno ${selected.internalRisk}/100. Raccomandazione: ${getDecision(getFusionScore(selected)).label}.`,
    bullets: ['Impatto su working capital e forecast incassi', 'Decisione su fido e termini pagamento', 'Presidio segnali esterni Report Aziende']
  };
}

function ActionDocument({ action, selected }) {
  if (!action || !selected) return null;
  const text = `INTELIORA® DECISION COCKPIT ENTERPRISE\n${action.title}\n\nAzienda: ${selected.name}\nRegione: ${selected.region}\nTipologia: ${selected.type}\nFatturato: ${formatEuro(selected.revenue)}\nScaduto: ${formatEuro(selected.overdue)}\nA scadere: ${formatEuro(selected.due)}\nPaydex Inteliora: ${selected.paydex}/100\nRating esterno: ${selected.externalRating}/100\nExpected Loss: ${formatEuro(selected.expectedLoss)}\nCash Flow at Risk: ${formatEuro(selected.cashFlowAtRisk)}\n\nSintesi:\n${action.body}\n\nAzioni operative:\n${action.bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}\n\nDocumento generato in ambiente demo Inteliora®.`;
  const print = () => openPrintable(action.title, `<h1>Inteliora®</h1><h2>${action.title}</h2><div class="grid"><div class="kpi"><b>Scaduto</b><strong>${formatEuro(selected.overdue)}</strong></div><div class="kpi"><b>A scadere</b><strong>${formatEuro(selected.due)}</strong></div><div class="kpi"><b>Expected Loss</b><strong>${formatEuro(selected.expectedLoss)}</strong></div><div class="kpi"><b>Cash Flow at Risk</b><strong>${formatEuro(selected.cashFlowAtRisk)}</strong></div></div><div class="box"><p>${action.body}</p></div><h2>Azioni operative</h2><ul>${action.bullets.map(b => `<li>${b}</li>`).join('')}</ul>`);
  return <div className="fusion-action-document">
    <h4>{action.title}</h4>
    <p>{action.body}</p>
    <ul>{action.bullets.map(item => <li key={item}>{item}</li>)}</ul>
    <div className="fusion-actions">
      <button onClick={() => downloadText(`${safeName(action.title)}.txt`, text)}>{action.cta}</button>
      <button onClick={print}>Apri PDF stampabile</button>
    </div>
  </div>;
}

export default function DataFusionPanel() {
  const [selectedId, setSelectedId] = useState(geoEnterpriseData[0]?.id);
  const [actionType, setActionType] = useState('limit');
  const selected = geoEnterpriseData.find((item) => item.id === selectedId) || geoEnterpriseData[0];

  const rows = useMemo(() => geoEnterpriseData.map((item) => {
    const fusionScore = getFusionScore(item);
    return { ...item, fusionScore, decision: getDecision(fusionScore) };
  }), []);

  const selectedScore = getFusionScore(selected);
  const selectedDecision = getDecision(selectedScore);
  const action = buildAction(actionType, selected);

  return <section className="fusion-shell">
    <div className="fusion-header">
      <div>
        <p className="eyebrow">Data Fusion Engine V51</p>
        <h2>ERP interno + Report Aziende esterno</h2>
        <span>Vista unica per CFO, Credit Manager e CEO: vendite, aging, esposizione, rating esterno, Paydex, expected loss e decisione AI.</span>
      </div>
      <div className={`fusion-score ${selectedDecision.cls}`}><strong>{selectedScore}</strong><span>Inteliora® Fusion Score</span></div>
    </div>

    <div className="fusion-grid">
      <div className="fusion-table-card">
        <div className="fusion-table-head"><span>Azienda</span><span>Scaduto</span><span>Paydex</span><span>Rating</span><span>Score</span><span>Azione</span></div>
        {rows.map((row) => <button key={row.id} className={`fusion-row ${selectedId === row.id ? 'active' : ''}`} onClick={() => setSelectedId(row.id)}>
          <span><strong>{row.name}</strong><small>{row.city} · {row.type}</small></span><span>{formatEuro(row.overdue)}</span><span>{row.paydex}/100</span><span>{row.externalRating}/100</span><span>{row.fusionScore}</span><span className={`decision-pill ${row.decision.cls}`}>{row.decision.label}</span>
        </button>)}
      </div>

      <aside className="fusion-detail">
        <p className="eyebrow">Operational View</p>
        <h3>{selected.name}</h3>
        <div className="fusion-metrics"><div><span>Fatturato ERP</span><strong>{formatEuro(selected.revenue)}</strong></div><div><span>Scaduto ERP</span><strong>{formatEuro(selected.overdue)}</strong></div><div><span>A scadere ERP</span><strong>{formatEuro(selected.due)}</strong></div><div><span>Expected Loss</span><strong>{formatEuro(selected.expectedLoss)}</strong></div><div><span>Cash Flow at Risk</span><strong>{formatEuro(selected.cashFlowAtRisk)}</strong></div><div><span>Rischio interno</span><strong>{selected.internalRisk}/100</strong></div></div>
        <div className="fusion-ai-box"><strong>AI Decision Support</strong><p>Decisione suggerita: <b>{selectedDecision.label}</b>. Il modello confronta performance commerciale interna, puntualità pagamenti, esposizione aperta, rating esterno e segnali negativi.</p></div>
        <div className="fusion-actions"><button onClick={() => setActionType('limit')}>Rivedi fido</button><button onClick={() => setActionType('collection')}>Apri piano incassi</button><button onClick={() => setActionType('memo')}>Genera memo CFO</button></div>
        <ActionDocument action={action} selected={selected} />
      </aside>
    </div>
  </section>;
}
