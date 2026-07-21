import { memo } from 'react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

function CommercialWowHero({ decisionEngine, businessModel, setPage }) {
  const score = decisionEngine?.intelligenceScore || 0;
  const modules = businessModel?.modules || {};
  return <section className="m4-wow-hero" aria-label="AI executive overview">
    <div className="m4-wow-content">
      <div className="m4-wow-eyebrow">Inteliora® AI Decision Engine</div>
      <h1>Buongiorno Roberto, il cockpit decisionale è pronto.</h1>
      <p>{decisionEngine?.executiveSummary}</p>
      <div className="m4-wow-actions">
        <Button variant="primary" onClick={() => setPage('advisor')}>Apri AI Advisor</Button>
        <Button onClick={() => setPage('reports')}>Genera Board Report</Button>
        <Button variant="ghost" onClick={() => setPage('portfolio')}>Vai al portafoglio</Button>
      </div>
    </div>
    <div className="m4-score-card">
      <span>Executive Score</span>
      <strong>{score}<small>/100</small></strong>
      <div className="m4-score-track"><i style={{ width: `${Math.min(100, score)}%` }} /></div>
      <div className="m4-score-meta">
        <Badge tone={score >= 80 ? 'success' : 'warning'}>{score >= 80 ? 'Ottimizzato' : 'Da presidiare'}</Badge>
        <em>{modules?.executive?.entities || 0} aziende monitorate</em>
      </div>
    </div>
  </section>;
}

export default memo(CommercialWowHero);
