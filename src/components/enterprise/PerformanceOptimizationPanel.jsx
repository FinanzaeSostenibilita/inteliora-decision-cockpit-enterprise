import { memo } from 'react';
import Panel from '../ui/Panel';

const checks = [
  ['Lazy routing', 'Predisposto', 'Moduli caricabili progressivamente nella roadmap backend'],
  ['Memoizzazione', 'Attiva', 'KPI, topbar, AI panel e dataset calcolati con memo'],
  ['SVG lightweight', 'Attiva', 'Grafici React + SVG senza librerie pesanti aggiuntive'],
  ['Local cache', 'Attiva', 'Layout, workspace e configurazioni salvati lato browser'],
  ['Build statico', 'Compatibile', 'Vite con base ./ per Aruba/Register e sottocartella']
];

function PerformanceOptimizationPanel() {
  return <Panel title="Enterprise Performance Readiness" subtitle="Checklist tecnica per stabilizzazione, demo commerciale e pubblicazione statica">
    <div className="m4-performance-grid">
      {checks.map(([label, status, text]) => <div key={label} className="m4-performance-card">
        <strong>{label}</strong>
        <span>{status}</span>
        <p>{text}</p>
      </div>)}
    </div>
  </Panel>;
}

export default memo(PerformanceOptimizationPanel);
