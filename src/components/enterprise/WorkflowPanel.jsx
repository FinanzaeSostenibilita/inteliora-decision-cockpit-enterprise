import SectionHeader from './SectionHeader';
export default function WorkflowPanel({ title, subtitle, steps = [] }) {
  return <section className="enterprise-section">
    <SectionHeader kicker="Workflow" title={title} subtitle={subtitle} />
    <div className="enterprise-workflow">{steps.map((step, index) => <div className="enterprise-workflow-step" key={step.title || step}>
      <b>{index + 1}</b><span>{step.title || step}</span>{step.caption && <small>{step.caption}</small>}
    </div>)}</div>
  </section>;
}
