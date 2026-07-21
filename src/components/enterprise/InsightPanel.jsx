import SectionHeader from './SectionHeader';
export default function InsightPanel({ title = 'Insight operativo', subtitle, children }) {
  return <section className="enterprise-section enterprise-insight-panel">
    <SectionHeader kicker="Enterprise Insight" title={title} subtitle={subtitle} />
    {children}
  </section>;
}
