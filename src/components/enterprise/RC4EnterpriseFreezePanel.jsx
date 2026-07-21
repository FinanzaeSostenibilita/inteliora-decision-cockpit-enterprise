import { memo, useMemo } from 'react';
import Panel from '../ui/Panel';
import Badge from '../ui/Badge';
import { rc4CommercialReadiness, rc4FreezeRules, rc4PlatformHealth, rc4ProductionChecks, rc4Release } from '../../data/rc4EnterpriseFreeze';

function ScoreGauge({ score }) {
  return <div className="rc4-score-gauge" aria-label={`Platform score ${score} su 100`}>
    <strong>{score}</strong>
    <span>/100</span>
    <em>Enterprise Score</em>
  </div>;
}

function RC4EnterpriseFreezePanel() {
  const avg = useMemo(() => Math.round(rc4PlatformHealth.reduce((sum, item) => sum + item.score, 0) / rc4PlatformHealth.length), []);
  return <div className="rc4-freeze-shell">
    <Panel title="RC4 Enterprise Freeze Candidate" subtitle="Feature freeze ufficiale della roadmap Inteliora® Decision Cockpit Enterprise 1.0" className="rc4-freeze-panel">
      <div className="rc4-hero">
        <div>
          <span className="rc4-eyebrow">{rc4Release.release} · {rc4Release.name}</span>
          <h2>{rc4Release.version}</h2>
          <p>La piattaforma entra in fase di congelamento funzionale: architettura, dashboard engine, business model, AI intelligence e readiness commerciale sono certificati per la successiva RCE.</p>
          <div className="rc4-badge-row">
            <Badge tone="success">{rc4Release.status}</Badge>
            <Badge tone="info">Baseline {rc4Release.baseline}</Badge>
            <Badge tone="blue">Platform health {avg}%</Badge>
          </div>
        </div>
        <ScoreGauge score={rc4Release.score} />
      </div>

      <div className="rc4-health-grid">
        {rc4PlatformHealth.map((item) => <article key={item.area} className="rc4-health-card">
          <div className="rc4-health-head"><strong>{item.area}</strong><Badge tone={item.score >= 99 ? 'success' : 'info'}>{item.status}</Badge></div>
          <div className="rc4-progress"><i style={{ width: `${item.score}%` }} /></div>
          <p>{item.evidence}</p>
          <small>{item.score}% readiness</small>
        </article>)}
      </div>
    </Panel>

    <div className="rc4-grid-two">
      <Panel title="Production Validation" subtitle="Checklist tecnica finale prima della RCE" className="rc4-validation-panel">
        <div className="rc4-check-list">
          {rc4ProductionChecks.map(([check, status, note]) => <div key={check} className="rc4-check-row">
            <span>{check}</span><Badge tone="success">{status}</Badge><em>{note}</em>
          </div>)}
        </div>
      </Panel>

      <Panel title="Feature Freeze Rules" subtitle="Regole di governance dopo RC4" className="rc4-freeze-rules">
        <ul>
          {rc4FreezeRules.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </Panel>
    </div>

    <Panel title="Commercial Readiness" subtitle="Scenari demo certificati per CEO, CFO, Credit, ESG, AI e Board" className="rc4-commercial-panel">
      <div className="rc4-commercial-grid">
        {rc4CommercialReadiness.map((item) => <article key={item.scenario} className="rc4-commercial-card">
          <div><strong>{item.scenario}</strong><Badge tone="success">READY</Badge></div>
          <div className="rc4-progress"><i style={{ width: `${item.readiness}%` }} /></div>
          <p>{item.outcome}</p>
          <small>{item.owner} · {item.readiness}%</small>
        </article>)}
      </div>
    </Panel>
  </div>;
}

export default memo(RC4EnterpriseFreezePanel);
