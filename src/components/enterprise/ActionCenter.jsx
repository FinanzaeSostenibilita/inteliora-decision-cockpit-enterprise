export default function ActionCenter({ actions = [] }) {
  return <div className="enterprise-action-center">{actions.map((action) => <button key={action.label} type="button" className={action.primary ? 'primary' : ''} onClick={action.onClick}>{action.label}</button>)}</div>;
}
