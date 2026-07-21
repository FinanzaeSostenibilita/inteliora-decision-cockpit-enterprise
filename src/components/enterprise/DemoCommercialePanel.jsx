import { memo } from 'react';
import Panel from '../ui/Panel';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { rc2DatasetReadiness, rc2DemoSummary, rc2StorySteps } from '../../data/demoCommerciale';

function DemoCommercialePanel({ setPage }) {
  return <Panel
    className="rc2-demo-panel"
    title="RC2 Demo Commerciale Enterprise"
    subtitle="Percorso narrativo guidato per presentare Inteliora® a clienti corporate, banche, SGR, advisor e direzioni aziendali."
    action={<Badge tone="success">{rc2DemoSummary.status}</Badge>}
  >
    <div className="rc2-demo-hero">
      <div>
        <span className="rc2-eyebrow">{rc2DemoSummary.release} · {rc2DemoSummary.dataset}</span>
        <h3>{rc2DemoSummary.title}</h3>
        <p>{rc2DemoSummary.narrative}</p>
      </div>
      <div className="rc2-demo-score">
        <strong>{rc2DemoSummary.score}</strong>
        <span>/100</span>
        <small>Demo readiness</small>
      </div>
    </div>

    <div className="rc2-story-grid">
      {rc2StorySteps.map((step, index) => <article className="rc2-story-card" key={step.id}>
        <div className="rc2-story-head">
          <span>{String(index + 1).padStart(2, '0')}</span>
          <Badge tone={index < 2 ? 'blue' : index < 4 ? 'info' : 'purple'}>{step.audience}</Badge>
        </div>
        <h4>{step.title}</h4>
        <p>{step.objective}</p>
        <small>{step.value}</small>
        <div className="rc2-kpi-tags">
          {step.kpis.map((kpi) => <i key={kpi}>{kpi}</i>)}
        </div>
        <Button size="sm" variant={index === 0 ? 'primary' : 'secondary'} onClick={() => setPage(step.page)}>Apri modulo</Button>
      </article>)}
    </div>

    <div className="rc2-readiness-strip">
      {rc2DatasetReadiness.map(([label, value, description]) => <div key={label} className="rc2-readiness-item">
        <strong>{value}</strong>
        <span>{label}</span>
        <small>{description}</small>
      </div>)}
    </div>
  </Panel>;
}

export default memo(DemoCommercialePanel);
