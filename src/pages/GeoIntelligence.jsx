import { useMemo, useState } from 'react';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import BarChart from '../components/charts/BarChart';
import EnterpriseGeoMap from '../components/charts/EnterpriseGeoMap';
import DecisionRoleDashboard from '../components/intelligence/DecisionRoleDashboard';
import { portfolioCustomers } from '../data/customerPortfolio';

const compact = (v) => {
  if (Math.abs(v) >= 1000000) return `€ ${(v / 1000000).toFixed(1).replace('.', ',')} M`;
  if (Math.abs(v) >= 1000) return `€ ${(v / 1000).toFixed(0).replace('.', ',')} K`;
  return `€ ${Number(v || 0).toLocaleString('it-IT')}`;
};

function regionTone(risk) {
  return risk >= 70 ? 'red' : risk >= 55 ? 'orange' : 'green';
}

function customerTone(customer) {
  if (customer.state === 'Bloccato') return 'red';
  if (customer.state === 'Sospeso') return 'orange';
  return 'green';
}

function computeRegionRows(customers) {
  return Object.values(customers.reduce((acc, customer) => {
    const key = customer.region || 'Italia';
    if (!acc[key]) {
      acc[key] = {
        region: key,
        revenue: 0,
        exposure: 0,
        overdue: 0,
        customers: 0,
        blocked: 0,
        suspended: 0,
        scoreSum: 0,
        items: []
      };
    }
    acc[key].revenue += Number(customer.revenue || 0);
    acc[key].exposure += Number(customer.exposure || 0);
    acc[key].overdue += Number(customer.overdue || 0);
    acc[key].customers += 1;
    acc[key].blocked += customer.state === 'Bloccato' ? 1 : 0;
    acc[key].suspended += customer.state === 'Sospeso' ? 1 : 0;
    acc[key].scoreSum += Number(customer.score || 68);
    acc[key].items.push(customer);
    return acc;
  }, {})).map(item => ({
    ...item,
    avgScore: Math.round(item.scoreSum / Math.max(1, item.customers)),
    risk: Math.round((item.overdue / Math.max(1, item.exposure)) * 100 + item.blocked * 12 + item.suspended * 6)
  })).sort((a, b) => b.customers - a.customers || b.revenue - a.revenue);
}

export default function GeoIntelligence() {
  const regions = useMemo(() => computeRegionRows(portfolioCustomers), []);
  const [selectedRegion, setSelectedRegion] = useState(regions[0]?.region || 'Lombardia');
  const activeRegion = regions.find(r => r.region === selectedRegion) || regions[0];
  const chartRevenue = regions.map(r => ({ label: r.region, value: r.revenue })).slice(0, 10);
  const chartRisk = regions.map(r => ({ label: r.region, value: r.risk })).slice(0, 10);

  return <div className="page geo-intelligence-page centered-operational-page">
    <h1>GEO INTELLIGENCE V51</h1>
    <p>Modulo territoriale per concentrazione fatturato, rischio per regione, eventi negativi territoriali e benchmark regionale.</p>

    <div className="geo-control-bar v92-geo-summary">
      <strong>{portfolioCustomers.length} clienti nel portafoglio</strong>
      <span>{regions.length} regioni presidiate</span>
      <span>Esposizione totale {compact(portfolioCustomers.reduce((s, c) => s + Number(c.exposure || 0), 0))}</span>
      <span>Scaduto totale {compact(portfolioCustomers.reduce((s, c) => s + Number(c.overdue || 0), 0))}</span>
    </div>

    <Panel title="Mappa Italia interattiva" subtitle="Vista geografica dell’intero portafoglio. Passa sui marker per il tooltip e clicca sui marker per aprire il dettaglio cliente.">
      <EnterpriseGeoMap />
    </Panel>

    <Panel title="Benchmark regionale" subtitle="Clicca su una regione per vedere l’elenco completo delle aziende e i relativi dati operativi.">
      <div className="v92-region-benchmark">
        {regions.map(region => <button
          key={region.region}
          type="button"
          className={region.region === selectedRegion ? 'active' : ''}
          onClick={() => setSelectedRegion(region.region)}
          aria-label={`Apri aziende in ${region.region}`}
        >
          <span>
            <b>{region.region}</b>
            <em>{region.customers} clienti</em>
          </span>
          <span><small>Fatturato</small><strong>{compact(region.revenue)}</strong></span>
          <span><small>Esposizione</small><strong>{compact(region.exposure)}</strong></span>
          <span><small>Scaduto</small><strong>{compact(region.overdue)}</strong></span>
          <Badge tone={regionTone(region.risk)}>{region.risk}/100</Badge>
        </button>)}
      </div>

      {activeRegion && <div className="v92-region-detail">
        <div className="v92-region-detail-head">
          <div>
            <p className="eyebrow">Aziende nella regione selezionata</p>
            <h3>{activeRegion.region} · {activeRegion.customers} aziende</h3>
          </div>
          <div className="v92-region-totals">
            <span>Fatturato <b>{compact(activeRegion.revenue)}</b></span>
            <span>Esposizione <b>{compact(activeRegion.exposure)}</b></span>
            <span>Scaduto <b>{compact(activeRegion.overdue)}</b></span>
          </div>
        </div>
        <div className="v92-company-region-list">
          {activeRegion.items
            .slice()
            .sort((a, b) => Number(b.exposure || 0) - Number(a.exposure || 0))
            .map(customer => <article key={customer.id} className={`v92-company-row ${customerTone(customer)}`}>
              <div>
                <b>{customer.name}</b>
                <span>{customer.segment} · {customer.state}</span>
              </div>
              <div><small>Fatturato</small><strong>{compact(customer.revenue)}</strong></div>
              <div><small>Esposizione</small><strong>{compact(customer.exposure)}</strong></div>
              <div><small>Fido</small><strong>{compact(customer.creditLimit)}</strong></div>
              <div><small>Scaduto</small><strong>{compact(customer.overdue)}</strong></div>
              <div><small>Score</small><strong>{customer.score || 68}/100</strong></div>
              <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Vedi in mappa</button>
            </article>)}
        </div>
      </div>}
    </Panel>

    <div className="grid two">
      <Panel title="Concentrazione fatturato per regione"><BarChart data={chartRevenue} /></Panel>
      <Panel title="Rischio territoriale"><BarChart data={chartRisk} /></Panel>
    </div>

    <Panel title="Eventi negativi territoriali" subtitle="Segnali sintetici derivati da clienti bloccati, sospesi e aging">
      <div className="geo-alert-grid">
        {regions.map(r => <button key={r.region} onClick={() => setSelectedRegion(r.region)}>
          <span>{r.region}</span>
          <strong>{r.blocked + r.suspended}</strong>
          <em>eventi / watchlist</em>
        </button>)}
      </div>
    </Panel>
    <DecisionRoleDashboard />
  </div>;
}
