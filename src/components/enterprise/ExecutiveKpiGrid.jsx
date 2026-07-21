import EnterpriseKpiCard from './EnterpriseKpiCard';
export default function ExecutiveKpiGrid({ items = [] }) {
  return <div className="enterprise-kpi-grid">{items.map((item) => <EnterpriseKpiCard key={item.label} {...item} />)}</div>;
}
