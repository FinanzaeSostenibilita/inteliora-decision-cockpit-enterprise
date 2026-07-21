import { memo, useMemo } from 'react';
import Panel from '../ui/Panel';
import Badge from '../ui/Badge';
import { rc1KnownNotes, rc1QualityGates, rc1ReadinessChecks, rc1ReadinessSummary } from '../../data/productionReadiness';

function ProductionReadinessPanel() {
  const completed = useMemo(() => rc1QualityGates.filter(([, status]) => status === 'OK').length, []);
  return <Panel title="RC1 Enterprise Production Readiness" subtitle="Controllo di stabilizzazione prima della Release Candidate commerciale Inteliora® Enterprise 1.0">
    <div className="rc1-readiness-hero">
      <div>
        <span className="rc1-eyebrow">{rc1ReadinessSummary.release} · {rc1ReadinessSummary.baseline}</span>
        <h3>{rc1ReadinessSummary.title}</h3>
        <p>{rc1ReadinessSummary.buildTarget}</p>
        <div className="rc1-badges">
          <Badge tone="success">{rc1ReadinessSummary.status}</Badge>
          <Badge tone="info">{completed}/{rc1QualityGates.length} quality gate OK</Badge>
        </div>
      </div>
      <div className="rc1-score-ring" aria-label={`Readiness score ${rc1ReadinessSummary.score} su 100`}>
        <strong>{rc1ReadinessSummary.score}</strong>
        <span>/100</span>
      </div>
    </div>

    <div className="rc1-readiness-grid">
      {rc1ReadinessChecks.map((item) => <article key={item.area} className="rc1-readiness-card">
        <div className="rc1-card-head">
          <strong>{item.area}</strong>
          <Badge tone={item.score >= 95 ? 'success' : 'info'}>{item.status}</Badge>
        </div>
        <div className="rc1-progress"><i style={{ width: `${item.score}%` }} /></div>
        <p>{item.evidence}</p>
        <small>{item.owner}</small>
      </article>)}
    </div>

    <div className="rc1-gates-grid">
      <div className="rc1-gates-box">
        <h4>Quality gate RC1</h4>
        <div className="rc1-gates-list">
          {rc1QualityGates.map(([gate, status, note]) => <div key={gate} className="rc1-gate-row">
            <span>{gate}</span>
            <Badge tone="success">{status}</Badge>
            <em>{note}</em>
          </div>)}
        </div>
      </div>
      <div className="rc1-gates-box">
        <h4>Note controllate</h4>
        <ul className="rc1-note-list">
          {rc1KnownNotes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      </div>
    </div>
  </Panel>;
}

export default memo(ProductionReadinessPanel);
