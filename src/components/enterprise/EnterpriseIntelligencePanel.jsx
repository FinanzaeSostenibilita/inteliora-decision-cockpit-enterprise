import { memo } from 'react';
import Panel from '../ui/Panel';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

function EnterpriseIntelligencePanel({ intelligence, setPage }) {
  if (!intelligence) return null;
  return <section className="rc3-intelligence-shell" aria-label="AI Decision Center RC3">
    <Panel title="AI Decision Center" subtitle="Brief operativo automatico con rischi, opportunità, cash flow, ESG e priorità di management" className="rc3-decision-center">
      <div className="rc3-brief-hero">
        <div>
          <span className="rc3-eyebrow">Executive Brief automatico</span>
          <h2>Inteliora® ha sintetizzato le priorità decisionali della giornata.</h2>
          <p>{intelligence.executiveBrief}</p>
        </div>
        <Button variant="primary" onClick={() => setPage('reports')}>Genera Board Report</Button>
      </div>
      <div className="rc3-brief-grid">
        {intelligence.brief.map(item => <button key={item.id} type="button" className={`rc3-brief-card ${item.tone}`} onClick={() => setPage(item.targetPage)}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <small>{item.text}</small>
        </button>)}
      </div>
    </Panel>

    <div className="rc3-grid-two">
      <Panel title="Decision Timeline" subtitle="Storico operativo delle decisioni e delle attività generate dal cockpit">
        <div className="rc3-timeline">
          {intelligence.decisionTimeline.map(item => <article key={`${item.time}-${item.phase}`} className="rc3-timeline-row">
            <time>{item.time}</time>
            <div>
              <strong>{item.phase}</strong>
              <p>{item.description}</p>
              <small>{item.owner}</small>
            </div>
            <Badge tone={item.status === 'Completato' || item.status === 'Pronto' ? 'success' : item.status === 'In corso' ? 'warning' : 'blue'}>{item.status}</Badge>
          </article>)}
        </div>
      </Panel>

      <Panel title="Enterprise Intelligence Metrics" subtitle="Indicatori sintetici per valutare maturità del portafoglio, finanza, ESG e supply chain">
        <div className="rc3-metric-grid">
          {intelligence.intelligenceTiles.map(tile => <div key={tile.label} className={`rc3-metric-card ${tile.tone}`}>
            <span>{tile.label}</span>
            <strong>{tile.value}</strong>
            <small>{tile.detail}</small>
          </div>)}
        </div>
        <div className="rc3-action-streams">
          {intelligence.actionStreams.map(stream => <button key={stream.title} type="button" onClick={() => setPage(stream.targetPage)} className="rc3-stream-card">
            <b>{stream.title}</b>
            {(stream.items.length ? stream.items : ['Nessuna priorità critica rilevata']).slice(0, 3).map(item => <span key={item}>{item}</span>)}
          </button>)}
        </div>
      </Panel>
    </div>
  </section>;
}

export default memo(EnterpriseIntelligencePanel);
