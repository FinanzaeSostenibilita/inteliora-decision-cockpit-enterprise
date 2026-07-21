export default function Toolbar({ title, subtitle, actions, children }) {
  return <div className="int-toolbar"><div><strong>{title}</strong>{subtitle ? <span>{subtitle}</span> : null}</div>{children}<div className="int-toolbar-actions">{actions}</div></div>;
}
