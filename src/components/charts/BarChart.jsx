export default function BarChart({ data = [], height = 210 }) {
  const max = Math.max(...data.map(item => Number(item.value) || 0), 1);
  return <div className="bar-chart" style={{ minHeight: height }}>
    {data.map(item => {
      const width = Math.max(5, Math.round(((Number(item.value) || 0) / max) * 100));
      return <div className="bar-row" key={item.label}>
        <span>{item.label}</span>
        <div className="bar-track"><i style={{ width: `${width}%` }} /></div>
        <strong>{new Intl.NumberFormat('it-IT', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(item.value) || 0)}</strong>
      </div>;
    })}
  </div>;
}
