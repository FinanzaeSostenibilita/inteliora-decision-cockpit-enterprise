import React, { useMemo, useState } from 'react';
import { geoEnterpriseData, formatEuro } from '../../data/enterpriseData';
import '../../styles/decision-role-dashboard.css';

const roles = {
  ceo: { label: 'CEO Cockpit', kpis: ['Crescita ricavi', 'Rischio portafoglio', 'Opportunità AI', 'Early warning'], focus: 'Sintesi strategica su crescita, concentrazione clienti, rischio e priorità direzionali.', action: 'Board action: riallocare budget commerciale verso clienti a basso rischio e alto potenziale.' },
  cfo: { label: 'CFO Cockpit', kpis: ['Cash Flow at Risk', 'Scaduto totale', 'Expected Loss', 'Incassi attesi'], focus: 'Vista finanziaria su liquidità, incassi, perdite attese e stress del capitale circolante.', action: 'CFO action: aggiornare forecast incassi e attivare piano di recupero sulle posizioni >60 giorni.' },
  credit: { label: 'Credit Manager Cockpit', kpis: ['Aging', 'Paydex', 'Fido operativo', 'Collection priority'], focus: 'Prioritizzazione operativa di fidi, incassi, blocchi ordine e richieste di informazioni commerciali.', action: 'Credit action: revisione fido immediata sulle controparti con Paydex <60 o rating esterno <55.' }
};
const actionLabels = { plan: 'Piano d’azione', board: 'Memo board', workflow: 'Workflow approvativo' };

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
function printDoc(title, body) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<html><head><title>${title}</title><style>body{font-family:Segoe UI,Arial,sans-serif;color:#07194A;padding:34px;line-height:1.5}h1{color:#006BFF}.box{border:1px solid #dbe6f6;border-radius:16px;padding:18px;background:#f8fbff;margin:16px 0}li{margin:8px 0}</style></head><body>${body}<script>setTimeout(()=>window.print(),350)</script></body></html>`);
  w.document.close();
}

export default function DecisionRoleDashboard() {
  const [role, setRole] = useState('cfo');
  const [action, setAction] = useState('plan');
  const totals = useMemo(() => geoEnterpriseData.reduce((a, i) => ({ overdue: a.overdue + i.overdue, expectedLoss: a.expectedLoss + i.expectedLoss, cashFlowAtRisk: a.cashFlowAtRisk + i.cashFlowAtRisk, revenue: a.revenue + i.revenue, highRisk: a.highRisk + (i.internalRisk >= 65 ? 1 : 0) }), { overdue: 0, expectedLoss: 0, cashFlowAtRisk: 0, revenue: 0, highRisk: 0 }), []);
  const cfg = roles[role];
  const priority = useMemo(() => [...geoEnterpriseData].sort((a, b) => b.internalRisk - a.internalRisk).slice(0, 4), []);
  const docTitle = `${actionLabels[action]} - ${cfg.label}`;
  const docText = `INTELIORA® EXECUTIVE DECISION COCKPIT\n${docTitle}\n\nRuolo: ${cfg.label}\nFocus: ${cfg.focus}\n\nKPI:\n- Portafoglio monitorato: ${formatEuro(totals.revenue)}\n- Scaduto totale: ${formatEuro(totals.overdue)}\n- Cash Flow at Risk: ${formatEuro(totals.cashFlowAtRisk)}\n- Expected Loss: ${formatEuro(totals.expectedLoss)}\n- Aree critiche: ${totals.highRisk}\n\nDecision Support:\n${cfg.action}\n\nPriorità operative:\n${priority.map((item, i) => `${i + 1}. ${item.name} - ${item.city} - rischio ${item.internalRisk}/100 - scaduto ${formatEuro(item.overdue)}`).join('\n')}`;
  const docHtml = `<h1>Inteliora® Executive Decision Cockpit</h1><h2>${docTitle}</h2><div class="box"><p><b>Focus:</b> ${cfg.focus}</p><p><b>Decision Support:</b> ${cfg.action}</p></div><h2>KPI</h2><ul><li>Portafoglio monitorato: ${formatEuro(totals.revenue)}</li><li>Scaduto totale: ${formatEuro(totals.overdue)}</li><li>Cash Flow at Risk: ${formatEuro(totals.cashFlowAtRisk)}</li><li>Expected Loss: ${formatEuro(totals.expectedLoss)}</li></ul><h2>Priorità operative</h2><ol>${priority.map(item => `<li>${item.name} · ${item.city} · rischio ${item.internalRisk}/100 · scaduto ${formatEuro(item.overdue)}</li>`).join('')}</ol>`;

  return <section className="role-shell">
    <div className="role-head"><div><p className="eyebrow">Operational Cockpit V51</p><h2>Dashboard CFO / Credit Manager / CEO</h2><span>{cfg.focus}</span></div><div className="role-tabs">{Object.entries(roles).map(([key, r]) => <button key={key} onClick={() => setRole(key)} className={role === key ? 'active' : ''}>{r.label}</button>)}</div></div>
    <div className="role-kpi-grid"><div><span>Portafoglio monitorato</span><strong>{formatEuro(totals.revenue)}</strong></div><div><span>Scaduto totale</span><strong>{formatEuro(totals.overdue)}</strong></div><div><span>Cash Flow at Risk</span><strong>{formatEuro(totals.cashFlowAtRisk)}</strong></div><div><span>Expected Loss</span><strong>{formatEuro(totals.expectedLoss)}</strong></div><div><span>Aree critiche</span><strong>{totals.highRisk}</strong></div></div>
    <div className="role-grid"><div className="role-card"><h3>Priorità operative</h3>{priority.map(item => <div className="priority-row" key={item.id}><div><strong>{item.name}</strong><span>{item.city} · Paydex {item.paydex}/100 · Rating {item.externalRating}/100</span></div><b>{item.internalRisk}/100</b></div>)}</div><div className="role-card ai"><h3>AI Decision Support</h3><p>{cfg.action}</p><ul>{cfg.kpis.map(k => <li key={k}>✓ {k}</li>)}</ul><div className="role-actions"><button onClick={() => setAction('plan')}>Genera piano d'azione</button><button onClick={() => setAction('board')}>Esporta memo board</button><button onClick={() => setAction('workflow')}>Apri workflow approvativo</button></div><div className="role-action-output"><h4>{docTitle}</h4><p>{action === 'workflow' ? 'Workflow creato con step approvativi, owner, SLA e trigger automatici di escalation.' : action === 'board' ? 'Memo board pronto con KPI, rischi, priorità e decisioni raccomandate.' : 'Piano operativo generato con priorità, owner e azioni su fido, incassi e sviluppo commerciale.'}</p><div className="role-actions"><button onClick={() => downloadText(`${docTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`, docText)}>Scarica documento</button><button onClick={() => printDoc(docTitle, docHtml)}>Apri PDF stampabile</button></div></div></div></div>
  </section>;
}
