import SectionHeader from './SectionHeader';
export default function AiDecisionPanel({ summary, risks = [], opportunities = [], actions = [] }) {
  return <section className="enterprise-section enterprise-ai-panel">
    <SectionHeader kicker="AI Decision Support" title="Sintesi unica delle decisioni operative" subtitle="Un solo layer AI, coerente in tutta la piattaforma: sintesi, criticità, opportunità e azioni suggerite." />
    <div className="enterprise-ai-grid">
      <article className="enterprise-ai-item"><b>Sintesi</b><p>{summary}</p></article>
      <article className="enterprise-ai-item"><b>Criticità</b><p>{risks.join(' · ')}</p></article>
      <article className="enterprise-ai-item"><b>Opportunità</b><p>{opportunities.join(' · ')}</p></article>
      <article className="enterprise-ai-item"><b>Azioni suggerite</b><p>{actions.join(' · ')}</p></article>
    </div>
  </section>;
}
