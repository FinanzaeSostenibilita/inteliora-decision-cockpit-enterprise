export default function SectionHeader({ kicker, title, subtitle, action }) {
  return <header className="enterprise-section-header">
    <div>
      {kicker && <div className="enterprise-section-kicker">{kicker}</div>}
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {action}
  </header>;
}
