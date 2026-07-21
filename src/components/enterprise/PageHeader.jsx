import StatusBadge from './StatusBadge';

export default function PageHeader({ eyebrow, title, subtitle, meta = [], actions = [] }) {
  return <section className="enterprise-page-header">
    <div>
      {eyebrow && <span className="enterprise-eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
      {!!meta.length && <div className="enterprise-header-meta">
        {meta.map((item) => <StatusBadge key={item.label || item} tone={item.tone}>{item.label || item}</StatusBadge>)}
      </div>}
    </div>
    {!!actions.length && <div className="enterprise-header-actions">
      {actions.map((action) => <button key={action.label} type="button" className={action.primary ? 'primary' : ''} onClick={action.onClick}>{action.label}</button>)}
    </div>}
  </section>;
}
