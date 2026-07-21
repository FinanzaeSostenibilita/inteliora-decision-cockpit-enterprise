export default function EnterpriseKpiCard({ icon, label, value, trend, tone = 'ok', onClick }) {
  return <button type="button" className={`enterprise-kpi-card ${tone}`} onClick={onClick}>
    <div className="kpi-card-top">
      <span className="enterprise-kpi-icon">{icon}</span>
      {trend && <em className="enterprise-kpi-trend">{trend}</em>}
    </div>
    <small>{label}</small>
    <strong>{value}</strong>
  </button>;
}
