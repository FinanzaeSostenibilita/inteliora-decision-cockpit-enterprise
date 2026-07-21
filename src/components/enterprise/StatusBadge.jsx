export default function StatusBadge({ children, tone = 'ok' }) {
  const cls = tone === 'warning' ? 'warning' : tone === 'danger' ? 'danger' : '';
  return <span className={`enterprise-status-badge ${cls}`}>{children}</span>;
}
